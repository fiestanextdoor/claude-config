#!/usr/bin/env python3
"""JKC team-statusline voor Claude Code — Claude-quota, Codex-quota, Cursor-model, context, git.

Leest de sessie-JSON op stdin (zie https://code.claude.com/docs/en/statusline) en print
6 regels. Bewust een enkel proces: de statusline rendert bij elk bericht, dus we spawnen
niet 12 subshells per render zoals een bash-variant doet.

Standaard geen netwerkcalls en geen credential-toegang. De Claude-quota komt uit het
stdin-veld `rate_limits` dat Claude Code zelf meelevert (Pro/Max, na het eerste antwoord).

Config (optioneel) in ~/.claude/jkc/statusline.json — alles hieronder is de default:

    {
      "codex": true,       Codex-quotum uit je nieuwste lokale Codex-sessielog
      "cursor": true,      actief Cursor-model
      "version": true,     Claude Code-versie
      "counts": false,     aantal skills + hooks
      "sessions": false,   Cursor-sessies in de laatste 24 uur
      "place": false,      stad + land (via ipinfo.io) en de klok
      "weather": false     temperatuur (via wttr.in), zet `place` ook aan
    }

`place` en `weather` doen een netwerkcall (gecached: 60 resp. 15 minuten). Bewust uit
by default: een statusline rendert bij elk bericht, en niet iedereen wil zijn locatie
naar een derde partij sturen. Zet ze aan als je het dashboard wil.
"""

import json
import os
import subprocess
import sys
import time
from datetime import datetime
from pathlib import Path

HOME = Path.home()
CACHE_DIR = Path(f"/tmp/jkc-statusline-{os.getuid()}")

RESET, DIM, BOLD = "\033[0m", "\033[2m", "\033[1m"
GREEN, YELLOW, ORANGE, RED = "\033[32m", "\033[33m", "\033[38;5;208m", "\033[5;31m"
CYAN, BLUE, WHITE = "\033[36m", "\033[34m", "\033[97m"
SEP = f"{DIM} │ {RESET}"
DASH = f"{DIM}—{RESET}"


# ── helpers ──────────────────────────────────────────────────────────────────
def cache_get(key, max_age):
    f = CACHE_DIR / f"{key}.cache"
    try:
        if time.time() - f.stat().st_mtime < max_age:
            return f.read_text()
    except OSError:
        pass
    return None


def cache_set(key, value):
    try:
        CACHE_DIR.mkdir(mode=0o700, parents=True, exist_ok=True)
        (CACHE_DIR / f"{key}.cache").write_text(value)
    except OSError:
        pass


def dig(data, path, default=None):
    cur = data
    for key in path.split("."):
        if not isinstance(cur, dict) or key not in cur:
            return default
        cur = cur[key]
    return cur if cur is not None else default


def heat(pct):
    """pct is 0..1"""
    if pct < 0.50:
        return GREEN
    if pct < 0.75:
        return YELLOW
    if pct < 0.90:
        return ORANGE
    return RED


def bar(pct, width=10):
    filled = min(width, round(pct * width))
    return "█" * filled + "░" * (width - filled)


def meter(pct, width=10):
    """pct is 0..1 → gekleurde balk + percentage"""
    return f"{heat(pct)}{bar(pct, width)}{RESET} {WHITE}{round(pct * 100)}%{RESET}"


def run(cmd, cwd=None, timeout=2):
    try:
        out = subprocess.run(
            cmd, cwd=cwd, capture_output=True, text=True, timeout=timeout
        )
        return out.stdout.strip() if out.returncode == 0 else ""
    except (OSError, subprocess.SubprocessError):
        return ""


def tail_bytes(path, size=262_144):
    """Laatste `size` bytes van een bestand — rollout-logs worden megabytes groot."""
    with open(path, "rb") as fh:
        fh.seek(0, os.SEEK_END)
        fh.seek(max(0, fh.tell() - size))
        return fh.read().decode("utf-8", "replace")


def load_config():
    cfg = {
        "codex": True,
        "cursor": True,
        "version": True,
        "counts": False,
        "sessions": False,
        "place": False,
        "weather": False,
    }
    try:
        cfg.update(json.loads((HOME / ".claude/jkc/statusline.json").read_text()))
    except (OSError, ValueError):
        pass
    return cfg


# ── Claude-quota (uit stdin, geen netwerkcall) ────────────────────────────────
def claude_usage(data):
    rl = dig(data, "rate_limits", {}) or {}
    if not isinstance(rl, dict):
        return DASH
    parts = []
    for label, key, fmt in (
        ("Session", "five_hour", "short"),
        ("Weekly", "seven_day", "long"),
    ):
        window = rl.get(key) or {}
        if not isinstance(window, dict):
            continue
        # Alles hieronder is vreemde invoer: een schemawijziging of een proxy die de
        # velden zelf verzint. Die regel mag ontbreken, hij mag de statusline niet slopen.
        try:
            pct = float(window["used_percentage"]) / 100
        except (KeyError, TypeError, ValueError):
            continue
        when = ""
        try:
            secs = max(0, int(window["resets_at"]) - int(time.time()))
            if fmt == "short":
                when = f"{secs // 60}m" if secs < 3600 else f"{secs // 3600}h {secs % 3600 // 60}m"
            else:
                when = datetime.fromtimestamp(int(window["resets_at"])).strftime("%a %H:%M")
            when = f" {DIM}(reset {when}){RESET}"
        except (KeyError, TypeError, ValueError, OSError, OverflowError):
            when = ""
        parts.append(f"{label}: {meter(pct)}{when}")
    if not parts:
        return f"{DASH} {DIM}(geen abonnement-quota in deze sessie){RESET}"
    return SEP.join(parts)


# ── Codex-quota (uit de nieuwste rollout-log) ─────────────────────────────────
def codex_usage():
    cached = cache_get("codex", 120)
    if cached is not None:
        return cached

    sessions = HOME / ".codex/sessions"
    try:
        logs = sorted(
            sessions.glob("*/*/*/rollout-*.jsonl"),
            key=lambda p: p.stat().st_mtime,
            reverse=True,
        )
    except OSError:
        logs = []
    if not logs:
        return DASH

    display = DASH
    try:
        lines = tail_bytes(logs[0]).splitlines()
        for line in reversed(lines):
            if '"rate_limits"' not in line:
                continue
            event = json.loads(line)
            rl = dig(event, "payload.rate_limits", {}) or {}
            primary = rl.get("primary")
            if not isinstance(primary, dict) or "used_percent" not in primary:
                continue  # geen bruikbaar quotum in dit event: verder terugzoeken
            pct = float(primary["used_percent"]) / 100
            resets = primary.get("resets_at") or 0
            window_days = round((primary.get("window_minutes") or 0) / 1440)
            plan = rl.get("plan_type", "")
            when = datetime.fromtimestamp(resets).strftime("%a %d %b") if resets else "?"
            snap = str(event.get("timestamp", ""))[:10]
            stale = f" as of {snap}" if snap and snap != str(datetime.now().date()) else ""
            display = (
                f"{window_days}d: {meter(pct)} "
                f"{DIM}(reset {when}{', ' + plan + ' plan' if plan else ''}{stale}){RESET}"
            )
            break
    except (OSError, ValueError, TypeError, KeyError):
        display = DASH

    cache_set("codex", display)
    return display


# ── Cursor (model uit de CLI-config; Cursor heeft geen quota-API) ─────────────
def cursor_state():
    cached = cache_get("cursor", 300)
    if cached is not None:
        return cached

    display = DASH
    try:
        cfg = json.loads((HOME / ".cursor/cli-config.json").read_text())
        name = dig(cfg, "model.displayName", "")
        if name:
            display = f"{WHITE}{name}{RESET}{SEP}{DIM}geen quota-API{RESET}"
    except (OSError, ValueError):
        pass

    cache_set("cursor", display)
    return display


# ── opt-in extra's ────────────────────────────────────────────────────────────
COUNTRIES = {
    "NL": "Nederland", "BE": "België", "DE": "Duitsland", "FR": "Frankrijk",
    "GB": "UK", "US": "USA", "ES": "Spanje", "IT": "Italië", "PT": "Portugal",
    "AT": "Oostenrijk", "CH": "Zwitserland", "PL": "Polen", "SE": "Zweden",
}


def fetch(url, timeout=2):
    """Kale GET. Elke fout is een lege string: een statusline mag nooit blokkeren."""
    import urllib.request

    try:
        with urllib.request.urlopen(url, timeout=timeout) as resp:
            return resp.read().decode("utf-8", "replace").strip()
    except Exception:  # netwerk, DNS, timeout, TLS, HTTP-fout: allemaal hetzelfde gevolg
        return ""


def place():
    cached = cache_get("loc", 3600)
    if cached is not None:
        return cached
    loc = "Onbekend"
    raw = fetch("https://ipinfo.io/json")
    if raw:
        try:
            d = json.loads(raw)
            code = d.get("country", "?")
            loc = f"{d.get('city', '?')}, {COUNTRIES.get(code, code)}"
        except ValueError:
            pass
    cache_set("loc", loc)
    return loc


def weather(city):
    cached = cache_get("weather", 900)
    if cached is not None:
        return cached
    from urllib.parse import quote

    out = fetch(f"https://wttr.in/{quote(city)}?format=%t+%C&m", timeout=3) or "N/A"
    cache_set("weather", out)
    return out


def counts():
    """Aantal skills en hooks — puur informatief, dus alles mag stil falen."""
    cached = cache_get("counts", 300)
    if cached is not None:
        return cached

    skills = 0
    superpowers = HOME / ".claude/plugins/cache/claude-plugins-official/superpowers"
    try:
        versions = sorted(p for p in superpowers.iterdir() if p.is_dir())
        skills = len(list((versions[-1] / "skills").iterdir())) if versions else 0
    except OSError:
        pass
    if not skills:
        try:
            skills = len(list((HOME / ".claude/skills").iterdir()))
        except OSError:
            skills = 0

    hooks = 0
    try:
        settings = json.loads((HOME / ".claude/settings.json").read_text())
        for entries in (settings.get("hooks") or {}).values():
            for entry in entries if isinstance(entries, list) else []:
                hooks += len(entry.get("hooks", [])) if isinstance(entry, dict) else 1
    except (OSError, ValueError, AttributeError, TypeError):
        pass

    out = f"{BLUE}SK: {skills}{RESET}{SEP}{BLUE}Hooks: {hooks}{RESET}"
    cache_set("counts", out)
    return out


def cursor_sessions():
    """Cursor-chatmappen die in de laatste 24 uur zijn aangeraakt."""
    cached = cache_get("cursor_sessions", 300)
    if cached is not None:
        return cached
    cutoff = time.time() - 86_400
    try:
        n = sum(
            1
            for p in (HOME / ".cursor/chats").iterdir()
            if p.is_dir() and p.stat().st_mtime > cutoff
        )
    except OSError:
        n = 0
    out = f"{WHITE}{n}{RESET} sessies 24u"
    cache_set("cursor_sessions", out)
    return out


# ── context + git ─────────────────────────────────────────────────────────────
def context_bar(data):
    try:
        pct = float(dig(data, "context_window.used_percentage")) / 100
    except (TypeError, ValueError):
        return f"{DIM}N/A{RESET}"   # null vroeg in de sessie, of een raar schema
    return meter(pct, width=20)


def git_line(cwd):
    branch, age, new = DASH, "?", "0"
    if run(["git", "rev-parse", "--git-dir"], cwd=cwd):
        branch = run(["git", "symbolic-ref", "--short", "HEAD"], cwd=cwd) or run(
            ["git", "rev-parse", "--short", "HEAD"], cwd=cwd
        ) or DASH
        first = run(["git", "log", "--reverse", "--format=%ct", "HEAD"], cwd=cwd)
        first = first.split("\n", 1)[0] if first else ""
        if first.isdigit():
            age = str((int(time.time()) - int(first)) // 86400)
        status = run(["git", "status", "--porcelain"], cwd=cwd)
        new = str(sum(1 for line in status.splitlines() if line.startswith("??")))
    return (
        f"{CYAN}◆ PWD:{RESET} {YELLOW}{Path(cwd).name or cwd}{RESET}{SEP}"
        f"{CYAN}Branch:{RESET} {BLUE}{branch}{RESET}{SEP}"
        f"Age: {WHITE}{age}d{RESET}{SEP}New: {GREEN}{new}{RESET}"
    )


def cc_version():
    cached = cache_get("ver", 86_400)
    if cached is not None:
        return cached
    raw = run(["claude", "--version"], timeout=5)
    ver = raw.split()[0] if raw else "?"
    cache_set("ver", ver)
    return ver


# ── main ─────────────────────────────────────────────────────────────────────
def main():
    try:
        data = json.load(sys.stdin)
    except (ValueError, OSError):
        data = {}
    cfg = load_config()

    model = str(dig(data, "model.display_name", "Unknown")).removeprefix("Claude ")
    model_id = dig(data, "model.id", "")
    cwd = dig(data, "cwd") or dig(data, "workspace.current_dir") or os.getcwd()

    try:
        size = int(dig(data, "context_window.context_window_size") or 0)
    except (TypeError, ValueError):
        size = 0

    detail = ", ".join(
        bit for bit in (model_id, f"{size // 1000}K" if size >= 1000 else "") if bit
    )
    env = f"{CYAN}ENV:{RESET} {ORANGE}{model}{RESET}"
    if detail:
        env += f" {DIM}({detail}){RESET}"
    if cfg.get("version"):
        env += f"{SEP}{CYAN}CC:{RESET} {WHITE}{cc_version()}{RESET}"
    if cfg.get("counts"):
        env += f"{SEP}{counts()}"

    lines = [f"{DIM}— │ {RESET}{GREEN}{BOLD}JKC{RESET}{DIM} │ {'─' * 60}{RESET}"]
    if cfg.get("place"):
        here = place()
        row = f"{CYAN}LOC:{RESET} {YELLOW}{here}{RESET}{SEP}{WHITE}{time.strftime('%H:%M')}{RESET}"
        if cfg.get("weather"):
            row += f"{SEP}{YELLOW}{weather(here.split(',')[0])}{RESET}"
        lines.append(row)
    lines += [
        env,
        f"{CYAN}● CLAUDE:{RESET}  {claude_usage(data)}",
    ]
    if cfg.get("codex"):
        lines.append(f"{CYAN}● CODEX:{RESET}   {codex_usage()}")
    if cfg.get("cursor"):
        cursor_row = cursor_state()
        if cfg.get("sessions") and cursor_row != DASH:
            cursor_row += f"{SEP}{cursor_sessions()}"
        lines.append(f"{CYAN}● CURSOR:{RESET}  {cursor_row}")
    lines += [
        f"{CYAN}● CONTEXT:{RESET} {context_bar(data)}",
        git_line(cwd),
    ]
    print("\n".join(lines))


if __name__ == "__main__":
    main()
