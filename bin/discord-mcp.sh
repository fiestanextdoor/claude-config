#!/bin/sh
# Start de Discord MCP-server (barryyip0625/mcp-discord) met het bot-token uit ~/.config/jkc/discord.env
# Bestand bevat één regel: DISCORD_TOKEN=...   (chmod 600, staat niet in git of in de Claude-config)
ENV_FILE="$HOME/.config/jkc/discord.env"
if [ -f "$ENV_FILE" ]; then
  set -a; . "$ENV_FILE"; set +a
fi
if [ -z "$DISCORD_TOKEN" ]; then
  echo "discord-mcp: DISCORD_TOKEN ontbreekt; zet hem in $ENV_FILE" >&2
  exit 1
fi
exec npx -y mcp-discord@1.3.4
