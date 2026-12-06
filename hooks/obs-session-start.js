#!/usr/bin/env node
/**
 * obs-session-start.js — SessionStart hook
 * Prints compact vault and memory pointers at the start of each session.
 * Full vault indexes and memory bodies stay available through explicit commands.
 * Silent fail on all errors — never blocks Claude.
 */

const fs = require('fs');
const path = require('path');
const os = require('os');

const HOME = os.homedir();
const PROJECTS_DIR = path.join(HOME, '.claude', 'projects');
// Derived, not hardcoded: this file ships in the obsidian plugin.
const GLOBAL_KEY = HOME.replace(/[^a-zA-Z0-9]+/g, '-');
const GLOBAL_MEMORY_DIR = path.join(PROJECTS_DIR, GLOBAL_KEY, 'memory');
const R = require('./resolve');
// Resolve a vault's index path, or null if that vault isn't registered.
// Vaults come and go across machines (mc/youtube may be absent); a missing
// one must skip its block, never crash the hook at module-load time.
function vaultIndexPath(id) {
  const v = R.vault(id);
  return v ? path.join(v.root, v.index) : null;
}

/**
 * Sanitize a path to a Claude project key.
 * Replicates Claude Code's internal path sanitization:
 * - Replace each run of non-alphanumeric chars with a single '-'
 * - Keep the leading '-' (paths start with '/', which becomes '-')
 */
function sanitizePath(p) {
  return p.replace(/[^a-zA-Z0-9]+/g, '-');
}

/**
 * Read a file, return content string or null on error.
 */
function readFileSafe(filePath) {
  try {
    return fs.readFileSync(filePath, 'utf8');
  } catch (_) {
    return null;
  }
}

/**
 * Read a memory index file from a directory.
 */
function readMemoryIndex(dir) {
  const content = readFileSafe(path.join(dir, 'MEMORY.md'));
  return content ? { name: 'MEMORY.md', content } : null;
}

/**
 * Resolve the single vault whose context can be loaded on demand.
 */
function resolveSessionVault(cwd) {
  const direct = R.resolveCwd(cwd);
  if (direct && !direct.miss) {
    const v = R.vault(direct.vaultId);
    if (v) {
      return {
        id: direct.vaultId,
        name: v.name,
        command: `/obs:load ${v.aliases && v.aliases[0] ? v.aliases[0] : direct.vaultId}`,
      };
    }
  }

  const vaults = R.listVaults();
  const cwdResolved = path.resolve(cwd);
  for (const v of vaults) {
    const root = path.resolve(v.root);
    const rel = path.relative(root, cwdResolved);
    if (rel === '' || (rel && !rel.startsWith('..') && !path.isAbsolute(rel))) {
      return {
        id: v.id,
        name: v.name,
        command: `/obs:load ${v.aliases && v.aliases[0] ? v.aliases[0] : v.id}`,
      };
    }
  }

  return null;
}

/**
 * Walk up directory segments to find the deepest matching project memory dir.
 * Tries longest match first (most specific project).
 */
function findProjectMemoryDir(cwd) {
  // Generate all prefix paths from cwd (longest first)
  const parts = cwd.split(path.sep).filter(Boolean);
  const candidates = [];
  for (let i = parts.length; i >= 1; i--) {
    const prefix = path.sep + parts.slice(0, i).join(path.sep);
    candidates.push(prefix);
  }

  for (const candidate of candidates) {
    const key = sanitizePath(candidate);
    // Skip global memory dir — that's always loaded separately
    if (key === GLOBAL_KEY) continue;
    const memDir = path.join(PROJECTS_DIR, key, 'memory');
    try {
      fs.readdirSync(memDir);
      return { key, memDir };
    } catch (_) {
      // Not found, try shorter path
    }
  }
  return null;
}

// ANSI color codes (terminal only — harmless in Claude's context window)
const C = {
  purple: '\x1b[38;5;135m',
  cyan:   '\x1b[36m',
  dim:    '\x1b[2m',
  bold:   '\x1b[1m',
  reset:  '\x1b[0m',
};

/**
 * Strip ANSI escape codes from a string to measure its visible length.
 */
function visLen(s) {
  // eslint-disable-next-line no-control-regex
  return s.replace(/\x1b\[[0-9;]*m/g, '').length;
}

/**
 * Pad a (possibly ANSI-colored) string to a visible width using spaces.
 */
function padEnd(s, width) {
  const pad = width - visLen(s);
  return pad > 0 ? s + ' '.repeat(pad) : s;
}

/**
 * Detect GSD current phase from .planning/ROADMAP.md in cwd.
 * Returns a short phase string like "Phase 2 — Hero + About sections", or null.
 */
function detectGsdPhase(cwd) {
  try {
    const roadmap = path.join(cwd, '.planning', 'ROADMAP.md');
    const content = fs.readFileSync(roadmap, 'utf8');
    // Look for "**Current phase**" or "Current phase:" pattern
    const m = content.match(/\*?\*?[Cc]urrent\s+phase\*?\*?[:\s]+(.+)/);
    if (m) return m[1].replace(/\*\*/g, '').trim().slice(0, 50);
    // Fallback: find the first unchecked phase item like "- [ ] Phase N"
    const m2 = content.match(/[-*]\s+\[ \]\s+(Phase\s+\d+[^:\n]*)/i);
    if (m2) return m2[1].trim().slice(0, 50);
  } catch (_) { /* silent */ }
  return null;
}

try {
  // Read hook input from stdin
  const raw = fs.readFileSync('/dev/stdin', 'utf8');
  const input = JSON.parse(raw || '{}');
  const cwd = input.cwd || process.cwd();

  const BOX_WIDTH = 70; // total visible width including corners
  const INNER = BOX_WIDTH - 2; // width between │ characters

  // Project name: strip the common prefix from the key
  const project = findProjectMemoryDir(cwd);
  const projectName = project
    ? project.key.replace(/^-Users-[^-]+-Documents-/, '').replace(/-/g, '.') || project.key
    : null;

  // Formatted date: "Mon 16 Mar"
  const dateStr = new Date().toLocaleDateString('en-GB', {
    weekday: 'short', day: 'numeric', month: 'short',
  });

  // Header right side
  const rightParts = [projectName, dateStr].filter(Boolean);
  const rightText = rightParts.length ? rightParts.join(' · ') : '';

  // Header: "◆ VAULT + MEMORY" left, project+date right
  const leftLabel = `${C.purple}${C.bold}◆ VAULT + MEMORY${C.reset}`;
  const rightLabel = rightText ? `${C.dim}${rightText}${C.reset}` : '';
  const leftVis = visLen(leftLabel);
  const rightVis = visLen(rightLabel);
  // Dashes fill the gap: INNER - 2 spaces - leftVis - 2 spaces - rightVis
  const dashCount = INNER - 2 - leftVis - (rightVis > 0 ? 2 + rightVis : 0);
  const dashes = '─'.repeat(Math.max(dashCount, 1));
  const headerLine = rightVis > 0
    ? ` ${leftLabel} ${dashes} ${rightLabel} `
    : ` ${leftLabel} ${dashes} `;

  // Commands — 2-column for first 4, last one full-width
  const cmds = [
    ['/obs:load [name]',      'load context'],
    ['/obs:save',             'save session'],
    ['/obs:new-project',      'create entry'],
    ['/obs:daily',            'daily summary'],
    ['/obs:connect <a> <b>',  'find connections'],
  ];

  const colWidth = Math.floor((INNER - 4) / 2); // 2 cols, 2 padding each side
  function fmtCmd(cmd, desc) {
    return `${C.cyan}${cmd}${C.reset}  ${C.dim}${desc}${C.reset}`;
  }

  const cmdRows = [];
  // Pair up first 4 commands
  for (let i = 0; i < 4; i += 2) {
    const left  = fmtCmd(cmds[i][0], cmds[i][1]);
    const right = fmtCmd(cmds[i+1][0], cmds[i+1][1]);
    cmdRows.push(padEnd('  ' + left, 2 + colWidth) + '  ' + right);
  }
  // Last command full-width
  cmdRows.push('  ' + fmtCmd(cmds[4][0], cmds[4][1]));

  const lines = [];

  // Draw box (terminal — ANSI rendered; Claude context — plain Unicode box)
  lines.push(`╭${'─'.repeat(INNER)}╮`);
  lines.push(`│${headerLine.padEnd(INNER + (headerLine.length - visLen(headerLine)))}│`);
  lines.push(`│${' '.repeat(INNER)}│`);
  for (const row of cmdRows) {
    const padded = padEnd(row, INNER);
    lines.push(`│${padded}│`);
  }
  lines.push(`│${' '.repeat(INNER)}│`);
  lines.push(`╰${'─'.repeat(INNER)}╯`);

  // Status line (no box)
  const globalIndex = readMemoryIndex(GLOBAL_MEMORY_DIR);
  const projectIndex = project ? readMemoryIndex(project.memDir) : null;
  const memCount = [globalIndex, projectIndex].filter(Boolean).length;
  const gsdPhase = detectGsdPhase(cwd);

  const statusParts = [`${C.dim}◈ ${memCount} memory index${memCount !== 1 ? 'es' : ''} loaded${C.reset}`];
  if (gsdPhase) statusParts.push(`${C.dim}◈ GSD: ${gsdPhase}${C.reset}`);
  lines.push('  ' + statusParts.join('   '));
  lines.push('');
  lines.push('---');

  // Context pointer for the current cwd only. Deep context stays explicit.
  const sessionVault = resolveSessionVault(cwd);
  lines.push('## Context loading');
  if (sessionVault) {
    lines.push(`${sessionVault.name} detected. Run \`${sessionVault.command}\` when you need vault context.`);
  } else {
    lines.push('No vault context auto-loaded. Run `/obs:load` to see vaults, or `/obs:load <project>` for focused context.');
  }
  lines.push('');
  lines.push('---');

  // Global memory index pointer
  if (globalIndex) {
    lines.push(`Global memory index: ${path.join(GLOBAL_MEMORY_DIR, globalIndex.name)}`);
  }

  // Project memory index pointer
  if (project && projectIndex) {
    lines.push(`Project memory index: ${path.join(project.memDir, projectIndex.name)}`);
  }

  // Strip ANSI escape codes — Claude Code removes the ESC byte but leaves
  // the bracket sequences ([38;5;135m etc.) visible as garbage text.
  // The output goes into Claude's context window, not a real terminal.
  const output = lines.join('\n').replace(/\x1b\[[0-9;]*m/g, '');
  process.stdout.write(output + '\n');

} catch (_) {
  // Silent fail — never block Claude
}

process.exit(0);
