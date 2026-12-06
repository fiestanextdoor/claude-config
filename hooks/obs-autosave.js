#!/usr/bin/env node
/**
 * obs-autosave.js — PostToolUse hook
 * Logs Claude tool activity to dated files in the Obsidian vault.
 * Debounces to every 5 qualifying tool calls to avoid log spam.
 * Silent fail on all errors — never blocks Claude.
 *
 * Routing is owned by resolve.js (reads vaults.json): ordered cwd match, then
 * a fuzzy match against existing vault project folders, then the JKC inbox.
 * append-section (kanban) vaults redirect here to their inbox. Never dropped.
 */

const fs = require('fs');
const path = require('path');
const os = require('os');

const R = require('./resolve');
const COUNTER_FILE = path.join(os.tmpdir(), 'obs-autosave-counter.json');
const DEBOUNCE_EVERY = 5;

const WATCHED_TOOLS = new Set(['Write', 'Edit', 'Bash']);

try {
  const data = fs.readFileSync('/dev/stdin', 'utf8');
  const input = JSON.parse(data || '{}');

  const toolName = input.tool_name || input.tool || '';
  const cwd = input.cwd || process.cwd();

  if (!WATCHED_TOOLS.has(toolName)) process.exit(0);

  // Debounce: increment counter, only proceed every N calls
  let counter = 0;
  try {
    const stored = JSON.parse(fs.readFileSync(COUNTER_FILE, 'utf8'));
    counter = (stored.count || 0) + 1;
  } catch (_) {
    counter = 1;
  }
  fs.writeFileSync(COUNTER_FILE, JSON.stringify({ count: counter }));
  if (counter % DEBOUNCE_EVERY !== 0) process.exit(0);

  // Resolve cwd -> activity log file (registry-driven, via resolve.js).
  // append-section vaults redirect to their inbox so kanban notes stay clean.
  const t = R.activityLog(cwd);
  const today = R.today();
  const logFile = t.file;
  const logDir = path.dirname(logFile);

  if (!fs.existsSync(logDir)) fs.mkdirSync(logDir, { recursive: true });

  const time = new Date().toTimeString().slice(0, 5);
  const projectName = t.project;
  let detail = '';
  if (toolName === 'Bash') {
    detail = (input.tool_input && input.tool_input.command)
      ? String(input.tool_input.command).slice(0, 80)
      : 'bash command';
  } else {
    detail = (input.tool_input && input.tool_input.file_path)
      ? path.basename(input.tool_input.file_path)
      : 'file operation';
  }

  if (!fs.existsSync(logFile)) {
    fs.writeFileSync(logFile, `# ${projectName} — ${today}\n\n`);
  }

  // Inbox entries record the cwd so they can be re-filed later
  const cwdNote = t.isInbox ? ` (cwd: ${cwd})` : '';
  const entry = `- ${time} [${projectName}] [${toolName}] ${detail}${cwdNote}\n`;
  fs.appendFileSync(logFile, entry);

} catch (_) {
  // Silent fail — never block Claude
}

process.exit(0);
