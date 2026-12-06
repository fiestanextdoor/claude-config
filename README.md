# claude-config

Persoonlijke Claude Code-configuratie van Joep, bron is de Mac (`~/.claude`).

## Inhoud

| Pad | Wat |
|-----|-----|
| `CLAUDE.md` | Globale instructies |
| `rules/` | Regels (git, review, workflow, enz.) |
| `skills/` | Eigen skills (zonder `synced/` en zonder `bunny-magic-containers`, die komt via de plugin `jkc-web`) |
| `hooks/` | Hook-scripts (Node) |
| `bin/` | Hulpscripts (vaultctl, discord), zonder `teamvault` |
| `jkc/`, `statusline.sh` | Statusregel (bash en python, Mac) |
| `settings.json` | Instellingen, ingeschakelde plugins en marketplaces |

Deze repo is openbaar. Niet in deze repo: JKC-interne onderdelen, geheugen (`projects/*/memory`), sessies, geschiedenis, plugin-cache, MCP-servers en tokens (`~/.claude.json`, `~/.config/jkc/*.env`).

## Ophalen op Windows

```powershell
gh repo clone fiestanextdoor/claude-config "$env:USERPROFILE\claude-config"
```

Instructie voor Claude op Windows, voer dit uit vanuit de gekloonde map:

1. Kopieer `CLAUDE.md`, `rules/`, `skills/`, `hooks/` en `bin/` naar `%USERPROFILE%\.claude\`. Overschrijf geen bestaand bestand zonder het eerst te vergelijken.
2. Voeg `settings.json` samen met de bestaande `%USERPROFILE%\.claude\settings.json`, niet blind overschrijven. Neem in elk geval `enabledPlugins`, `extraKnownMarketplaces`, `skillOverrides` en `pluginConfigs` over. De plugins installeren zichzelf daarna vanuit de marketplaces.
3. Vervang in de overgenomen `hooks`-commando's `/Users/joep/.claude` door het Windows-pad. Laat `statusLine` weg, of herschrijf hem: `statusline.sh` is bash en werkt alleen met Git Bash of WSL.
4. `hooks/vaults.json` bevat Mac-paden naar de Obsidian-kluizen. Pas die aan, of laat de drie `obs-*` en `sync-memory-to-vault` hooks weg als de kluizen niet op deze pc staan.
5. De marketplace `jkc-team` (JKCMedia/jkc-claude-config) is privé: `gh auth login` moet toegang hebben tot de JKCMedia-organisatie.

## Bijwerken

Op de Mac, vanuit `~/Developer/claude-config`:

```bash
rsync -a --exclude synced --exclude bunny-magic-containers --exclude teamvault \
  --exclude '.bak-*' --exclude __pycache__ --exclude .DS_Store \
  ~/.claude/{CLAUDE.md,rules,skills,hooks,bin,jkc,statusline.sh,settings.json} . \
  && git add -A && git commit -m "chore: sync config" && git push
```

Op Windows: `git pull` en stap 1 tot en met 3 herhalen.
