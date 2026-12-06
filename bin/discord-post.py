#!/usr/bin/env python3
"""Plaats een Markdown-bestand als reeks berichten in een Discord-kanaal van de MHBO-server.

Gebruik: discord-post.py <kanaalnaam> <bestand.md> [--pin] [--guild <id>]
Token komt uit ~/.config/jkc/discord.env (DISCORD_TOKEN=...). Splitst op alinea's, max 1900 tekens per bericht.
"""
import json
import os
import sys
import time
import urllib.request

API = "https://discord.com/api/v10"
GUILD = "1545407815127011388"


def load_token() -> str:
    tok = os.environ.get("DISCORD_TOKEN")
    if not tok:
        path = os.path.expanduser("~/.config/jkc/discord.env")
        with open(path) as fh:
            for line in fh:
                if line.startswith("DISCORD_TOKEN="):
                    tok = line.split("=", 1)[1].strip()
    if not tok:
        sys.exit("DISCORD_TOKEN ontbreekt")
    return tok


def api(method, path, body=None, token=None):
    hdr = {
        "Authorization": "Bot " + token,
        "Content-Type": "application/json",
        "User-Agent": "DiscordBot (https://jkc.media, 1.0) claudebot",
    }
    for _ in range(6):
        req = urllib.request.Request(
            API + path,
            method=method,
            data=json.dumps(body).encode() if body is not None else None,
            headers=hdr,
        )
        try:
            with urllib.request.urlopen(req) as r:
                d = r.read()
                return json.loads(d) if d else None
        except urllib.error.HTTPError as e:
            b = e.read().decode()
            if e.code == 429:
                time.sleep(json.loads(b).get("retry_after", 1) + 0.3)
                continue
            sys.exit(f"FOUT {method} {path} {e.code} {b[:200]}")


def chunks(text: str, limit: int = 1900):
    out, cur = [], ""
    for para in text.split("\n\n"):
        para = para.strip("\n")
        if not para:
            continue
        if len(para) > limit:  # lange alinea: op regels splitsen
            for line in para.split("\n"):
                if len(cur) + len(line) + 1 > limit:
                    out.append(cur)
                    cur = ""
                cur += line + "\n"
            continue
        if len(cur) + len(para) + 2 > limit:
            out.append(cur)
            cur = ""
        cur += para + "\n\n"
    if cur.strip():
        out.append(cur)
    return [c.rstrip() for c in out]


def main():
    args = sys.argv[1:]
    pin = "--pin" in args
    guild = GUILD
    if "--guild" in args:
        guild = args[args.index("--guild") + 1]
    pos = [a for a in args if not a.startswith("--") and a != guild]
    if len(pos) != 2:
        sys.exit(__doc__)
    chan_name, path = pos
    token = load_token()
    channels = api("GET", f"/guilds/{guild}/channels", token=token)
    chan = next((c for c in channels if c["name"] == chan_name and c["type"] == 0), None)
    if not chan:
        sys.exit(f"kanaal {chan_name} niet gevonden")
    text = open(path, encoding="utf-8").read()
    first = None
    for i, part in enumerate(chunks(text)):
        m = api("POST", f"/channels/{chan['id']}/messages", {"content": part}, token=token)
        if i == 0:
            first = m
        time.sleep(0.4)
    if pin and first:
        api("PUT", f"/channels/{chan['id']}/pins/{first['id']}", token=token)
    print(f"{chan_name}: {i + 1} bericht(en) geplaatst" + (", eerste gepind" if pin else ""))


if __name__ == "__main__":
    main()
