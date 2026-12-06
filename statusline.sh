#!/bin/bash
# ~/.claude/statusline.sh — Multi-line statusline for Claude Code

DIM='\033[2m'
BOLD='\033[1m'
RESET='\033[0m'
GREEN='\033[32m'
YELLOW='\033[33m'
ORANGE='\033[38;5;208m'
CYAN='\033[36m'
BLUE='\033[34m'
WHITE='\033[97m'
SEP="${DIM} │ ${RESET}"

cache_get() {
  local f="/tmp/claude-sl-${1}.cache"
  if [ -f "$f" ]; then
    local mtime=$(python3 -c "import os; print(int(os.path.getmtime('$f')))" 2>/dev/null || echo 0)
    local age=$(( $(date +%s) - mtime ))
    [ "$age" -lt "$2" ] && cat "$f"
  fi
}
cache_set() { printf "%s" "$2" > "/tmp/claude-sl-${1}.cache"; }

INPUT=$(cat)
TMPFILE=$(mktemp /tmp/claude-status-XXXXXX)
printf "%s" "$INPUT" > "$TMPFILE"

parse() {
  python3 - "$TMPFILE" "$1" <<'PYEOF'
import sys, json
try:
    with open(sys.argv[1]) as f:
        data = json.load(f)
    keys = sys.argv[2].split('.')
    val = data
    for k in keys:
        if isinstance(val, dict) and k in val:
            val = val[k]
        else:
            val = None
            break
    print('' if val is None else str(val))
except:
    print('')
PYEOF
}

MODEL_RAW=$(parse "model.display_name")
CWD=$(parse "cwd")
USED_RAW=$(parse "context_window.used_percentage")
CTX_SIZE=$(parse "context_window.context_window_size")
rm -f "$TMPFILE"

[ -z "$CWD" ] && CWD="$(pwd)"
DIRNAME=$(basename "$CWD")
MODEL="${MODEL_RAW#Claude }"
[ -z "$MODEL" ] && MODEL="Unknown"

CTX_FMT=$(python3 -c "
n = int('$CTX_SIZE') if '$CTX_SIZE' not in ('', 'None') else 0
print(f'{n//1000}K' if n >= 1000 else (str(n) if n else '?'))
" 2>/dev/null)
[ -z "$CTX_FMT" ] && CTX_FMT="?"

USAGE_CACHE=$(cache_get "usage" 300)
if [ -z "$USAGE_CACHE" ]; then
  OAUTH_TOKEN=$(security find-generic-password -a "$USER" -w -s "Claude Code-credentials" 2>/dev/null \
    | python3 -c "import json,sys; d=json.load(sys.stdin); print(d['claudeAiOauth']['accessToken'])" 2>/dev/null)
  if [ -n "$OAUTH_TOKEN" ]; then
    curl -sf --max-time 5 -D /tmp/claude-sl-rl.tmp "https://api.anthropic.com/v1/messages" \
      -X POST \
      -H "Authorization: Bearer $OAUTH_TOKEN" \
      -H "anthropic-version: 2023-06-01" \
      -H "anthropic-beta: oauth-2025-04-20" \
      -H "Content-Type: application/json" \
      -d '{"model":"claude-haiku-4-5-20251001","max_tokens":1,"messages":[{"role":"user","content":"hi"}]}' \
      > /dev/null 2>/dev/null
    if [ -f /tmp/claude-sl-rl.tmp ]; then
      H5_PCT=$(grep -i "^anthropic-ratelimit-unified-5h-utilization:" /tmp/claude-sl-rl.tmp | awk '{print $2}' | tr -d '\r')
      H5_RST=$(grep -i "^anthropic-ratelimit-unified-5h-reset:" /tmp/claude-sl-rl.tmp | awk '{print $2}' | tr -d '\r')
      D7_PCT=$(grep -i "^anthropic-ratelimit-unified-7d-utilization:" /tmp/claude-sl-rl.tmp | awk '{print $2}' | tr -d '\r')
      D7_RST=$(grep -i "^anthropic-ratelimit-unified-7d-reset:" /tmp/claude-sl-rl.tmp | awk '{print $2}' | tr -d '\r')
      rm -f /tmp/claude-sl-rl.tmp
      [ -n "$H5_PCT" ] && USAGE_CACHE="${H5_PCT} ${H5_RST:-0} ${D7_PCT:-0} ${D7_RST:-0}" && cache_set "usage" "$USAGE_CACHE"
    fi
  fi
fi

USAGE_DISPLAY=$(python3 -c "
import time
from datetime import datetime
parts = '$USAGE_CACHE'.split() if '$USAGE_CACHE' else []
if len(parts) < 4:
    print('—')
else:
    h5_pct = float(parts[0])
    h5_rst = int(parts[1])
    d7_pct = float(parts[2])
    d7_rst = int(parts[3])
    now    = int(time.time())
    def bar(pct, width=10):
        filled = min(width, round(pct * width))
        return '█' * filled + '░' * (width - filled)
    def color(pct):
        if pct < 0.50: return '\033[32m'
        if pct < 0.75: return '\033[33m'
        if pct < 0.90: return '\033[38;5;208m'
        return '\033[5;31m'
    reset = '\033[0m'; dim = '\033[2m'; white = '\033[97m'
    secs5 = max(0, h5_rst - now)
    rst5 = f'{secs5 // 60}m' if secs5 < 3600 else f'{secs5 // 3600}h {(secs5 % 3600) // 60}m'
    rst7 = datetime.fromtimestamp(d7_rst).strftime('%a %H:%M') if d7_rst else '?'
    c5 = color(h5_pct); c7 = color(d7_pct)
    b5 = bar(h5_pct);   b7 = bar(d7_pct)
    sep = f'{dim} │ {reset}'
    print(f'Session: {c5}{b5}{reset} {white}{round(h5_pct*100)}%{reset} {dim}(reset {rst5}){reset}{sep}Weekly: {c7}{b7}{reset} {white}{round(d7_pct*100)}%{reset} {dim}(reset {rst7}){reset}')
" 2>/dev/null)
[ -z "$USAGE_DISPLAY" ] && USAGE_DISPLAY="—"

LOC=$(cache_get "loc" 3600)
if [ -z "$LOC" ]; then
  LOC_JSON=$(curl -sf --max-time 2 ipinfo.io 2>/dev/null)
  if [ -n "$LOC_JSON" ]; then
    LOC=$(echo "$LOC_JSON" | python3 -c "
import json, sys
COUNTRIES = {'NL':'Netherlands','DE':'Germany','BE':'Belgium','FR':'France','GB':'UK','US':'USA','CA':'Canada','AU':'Australia','JP':'Japan','ES':'Spain','IT':'Italy','PL':'Poland','SE':'Sweden','NO':'Norway'}
d = json.load(sys.stdin)
cc = d.get('country', '?')
print(d.get('city', '?') + ', ' + COUNTRIES.get(cc, cc))
" 2>/dev/null)
  fi
  [ -z "$LOC" ] && LOC="Unknown"
  cache_set "loc" "$LOC"
fi

TIME_NOW=$(date +%H:%M)

WEATHER=$(cache_get "weather" 900)
if [ -z "$WEATHER" ]; then
  CITY=$(echo "$LOC" | cut -d',' -f1)
  CITY_ENC=$(python3 -c "import urllib.parse; print(urllib.parse.quote('$CITY'))" 2>/dev/null)
  WEATHER=$(curl -sf --max-time 3 "wttr.in/${CITY_ENC}?format=%t+%C&m" 2>/dev/null)
  [ -z "$WEATHER" ] && WEATHER="N/A"
  cache_set "weather" "$WEATHER"
fi

CC_VER=$(cache_get "ver" 86400)
if [ -z "$CC_VER" ]; then
  CC_VER=$(claude --version 2>/dev/null | grep -oE '[0-9]+\.[0-9]+\.[0-9]+' | head -1)
  [ -z "$CC_VER" ] && CC_VER="?"
  cache_set "ver" "$CC_VER"
fi

SKILLS_COUNT=$(cache_get "skills" 300)
if [ -z "$SKILLS_COUNT" ]; then
  LATEST_VER=$(ls ~/.claude/plugins/cache/claude-plugins-official/superpowers/ 2>/dev/null | sort -V | tail -1)
  if [ -n "$LATEST_VER" ]; then
    SKILLS_COUNT=$(ls ~/.claude/plugins/cache/claude-plugins-official/superpowers/${LATEST_VER}/skills/ 2>/dev/null | wc -l | tr -d ' ')
  else
    SKILLS_COUNT=$(ls ~/.claude/skills/ 2>/dev/null | wc -l | tr -d ' ')
  fi
  [ -z "$SKILLS_COUNT" ] && SKILLS_COUNT="0"
  cache_set "skills" "$SKILLS_COUNT"
fi

HOOKS_COUNT=$(python3 - <<'PYEOF'
import json, os
try:
    d = json.load(open(os.path.expanduser('~/.claude/settings.json')))
    hooks = d.get('hooks', {})
    count = 0
    for event, entries in hooks.items():
        if isinstance(entries, list):
            for entry in entries:
                if isinstance(entry, dict) and 'hooks' in entry:
                    count += len(entry['hooks'])
                else:
                    count += 1
    print(count)
except:
    print(0)
PYEOF
)
[ -z "$HOOKS_COUNT" ] && HOOKS_COUNT="0"

CTX_DISPLAY="${DIM}N/A${RESET}"
if [ -n "$USED_RAW" ] && [ "$USED_RAW" != "None" ] && [ "$USED_RAW" != "" ]; then
  CTX_DISPLAY=$(python3 -c "
used_raw = float('$USED_RAW')
used = round(used_raw)
filled = min(20, int(used_raw / 5))
empty = 20 - filled
bar = '█' * filled + '░' * empty
if used < 50:    color = '\033[32m'
elif used < 65:  color = '\033[33m'
elif used < 80:  color = '\033[38;5;208m'
else:            color = '\033[5;31m'
print(f'{color}{bar}\033[0m \033[97m{used}%\033[0m')
" 2>/dev/null)
fi

TODAY_DATA=$(python3 - <<'PYEOF'
import json, os
from datetime import date
today = str(date.today())
try:
    d = json.load(open(os.path.expanduser('~/.claude/stats-cache.json')))
    entry = next((a for a in d.get('dailyActivity', []) if a['date'] == today), None)
    if entry:
        print(f"{entry.get('sessionCount', 0)} {entry.get('messageCount', 0)} {entry.get('toolCallCount', 0)}")
    else:
        print('0 0 0')
except:
    print('0 0 0')
PYEOF
)
TODAY_SESSIONS=$(echo "$TODAY_DATA" | awk '{print $1}')
TODAY_MSGS=$(echo "$TODAY_DATA" | awk '{print $2}')
TODAY_TOOLS=$(echo "$TODAY_DATA" | awk '{print $3}')

GIT_BRANCH="—"; GIT_AGE="?"; GIT_NEW="0"
if git -C "$CWD" rev-parse --git-dir &>/dev/null 2>&1; then
  GIT_BRANCH=$(git -C "$CWD" symbolic-ref --short HEAD 2>/dev/null || git -C "$CWD" rev-parse --short HEAD 2>/dev/null)
  [ -z "$GIT_BRANCH" ] && GIT_BRANCH="—"
  FIRST_TS=$(git -C "$CWD" log --reverse --format="%ct" HEAD 2>/dev/null | head -1)
  [ -n "$FIRST_TS" ] && GIT_AGE=$(python3 -c "import time; print((int(time.time()) - $FIRST_TS) // 86400)" 2>/dev/null)
  GIT_NEW=$(git -C "$CWD" status --porcelain 2>/dev/null | grep -c "^??" || echo "0")
fi

AGENTS_COUNT=$(ls ~/.claude/agents/ 2>/dev/null | wc -l | tr -d ' ')
[ -z "$AGENTS_COUNT" ] && AGENTS_COUNT="0"

MCP_COUNT=$(python3 - "$CWD" <<'PYEOF'
import json, os, sys
count = 0
home = os.path.expanduser('~')
for path in [
    f'{home}/.claude/settings.json',
    f'{home}/.claude/settings.local.json',
    os.path.join(sys.argv[1], '.mcp.json'),
]:
    try:
        d = json.load(open(path))
        count += len(d.get('mcpServers', {}))
    except:
        pass
print(count)
PYEOF
)
[ -z "$MCP_COUNT" ] && MCP_COUNT="0"

TOKEN_DATA=$(python3 - <<'PYEOF'
import json, os, glob
from datetime import date, timedelta
today = str(date.today())
this_month = today[:7]
last_month = (date.today().replace(day=1) - timedelta(days=1)).strftime('%Y-%m')
def fmt(n):
    if n >= 1_000_000: return f'{n / 1e6:.1f}M'
    elif n >= 1000:    return f'{round(n / 1000)}K'
    return str(n) if n else '0'
def sum_toks(items):
    return sum(sum(x.get('tokensByModel', {}).values()) for x in items)
try:
    d = json.load(open(os.path.expanduser('~/.claude/stats-cache.json')))
    daily = d.get('dailyModelTokens', [])
    t = fmt(sum_toks([x for x in daily if x['date'] == today]))
    m = fmt(sum_toks([x for x in daily if x['date'].startswith(this_month)]))
    l = fmt(sum_toks([x for x in daily if x['date'].startswith(last_month)]))
    a = fmt(sum_toks(daily))
    print(f'{t} {m} {l} {a}')
except:
    print('0 0 0 0')
PYEOF
)
TOK_TODAY=$(echo "$TOKEN_DATA"  | awk '{print $1}')
TOK_MONTH=$(echo "$TOKEN_DATA"  | awk '{print $2}')
TOK_LASTMO=$(echo "$TOKEN_DATA" | awk '{print $3}')
TOK_TOTAL=$(echo "$TOKEN_DATA"  | awk '{print $4}')

L1="${DIM}— │ ${RESET}${GREEN}${BOLD}STATUSLINE${RESET}${DIM} │ ─────────────────────────────────────────────────────────${RESET}"
L2="${CYAN}LOC:${RESET} ${YELLOW}${LOC}${RESET}${SEP}${WHITE}${TIME_NOW}${RESET}${SEP}${YELLOW}${WEATHER}${RESET}"
L3="${CYAN}ENV:${RESET} ${ORANGE}${MODEL}${RESET} ${DIM}(${CTX_FMT})${RESET}${SEP}${CYAN}CC:${RESET} ${WHITE}${CC_VER}${RESET}${SEP}${BLUE}SK: ${SKILLS_COUNT}${RESET}${SEP}${BLUE}Hooks: ${HOOKS_COUNT}${RESET}"
L4="${CYAN}● USAGE:${RESET}   ${USAGE_DISPLAY}"
L5="${CYAN}● CONTEXT:${RESET} ${CTX_DISPLAY}"
L7="${YELLOW}◆ TODAY:${RESET} ${WHITE}${TODAY_SESSIONS}${RESET} sessions${SEP}${WHITE}${TODAY_MSGS}${RESET} msgs${SEP}${WHITE}${TODAY_TOOLS}${RESET} tools"
L9="${CYAN}◆ PWD:${RESET} ${YELLOW}${DIRNAME}${RESET}${SEP}${CYAN}Branch:${RESET} ${BLUE}${GIT_BRANCH}${RESET}${SEP}Age: ${WHITE}${GIT_AGE}d${RESET}${SEP}New: ${GREEN}${GIT_NEW}${RESET}"
L11="${GREEN}●${RESET} Skills: ${WHITE}${SKILLS_COUNT}${RESET}${SEP}${DIM}○${RESET} Agents: ${WHITE}${AGENTS_COUNT}${RESET}${SEP}${DIM}○${RESET} MCPs: ${WHITE}${MCP_COUNT}${RESET}"
L12="${BOLD}${YELLOW}TOKENS:${RESET} Today: ${WHITE}${TOK_TODAY}${RESET}${SEP}Month: ${WHITE}${TOK_MONTH}${RESET}${SEP}Last Mo: ${WHITE}${TOK_LASTMO}${RESET}${SEP}Total: ${WHITE}${TOK_TOTAL}${RESET}"
L13="${BOLD}${YELLOW}Costs:${RESET}  ${DIM}Not tracked on Pro plan${RESET}"

printf "%b\n" "$L1"
printf "%b\n" "$L2"
printf "%b\n" "$L3"
printf "%b\n" "$L4"
printf "\n"
printf "%b\n" "$L5"
printf "\n"
printf "%b\n" "$L7"
printf "\n"
printf "%b\n" "$L9"
printf "\n"
printf "%b\n" "$L11"
printf "%b\n" "$L12"
printf "%b\n" "$L13"
