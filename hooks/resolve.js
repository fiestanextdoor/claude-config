#!/usr/bin/env node
/**
 * resolve.js — the single source of vault routing logic. Zero dependencies.
 *
 * Reads hooks/vaults.json (the registry). Owns ALL routing: ordered first-match
 * cwd resolution, fuzzy folder fallback, fuzzy name search across vaults, and
 * schema dispatch on saveStyle (dated-daily | append-section) and loadStyle
 * (folder-md | kanban-note | index-only).
 *
 * Two kinds of consumer, zero duplication:
 *   1. JS hooks  -> const R = require('./resolve');  (no subprocess)
 *   2. Markdown commands -> ~/.claude/bin/vaultctl <subcmd> ...  (prints JSON)
 *
 * The registry references vaults by short id; the root path lives once per vault.
 */

const fs = require('fs');
const path = require('path');

const REG = JSON.parse(fs.readFileSync(path.join(__dirname, 'vaults.json'), 'utf8'));
const VAULTS = REG.vaults;
const DEFAULT = REG.defaultVault || 'jkc';

const norm = (s) => String(s).toLowerCase().replace(/[^a-z0-9]/g, '');
const today = () => new Date().toISOString().slice(0, 10);
const vault = (id) => VAULTS[id] || null;
const listVaults = () => Object.entries(VAULTS).map(([id, v]) => ({
  id, name: v.name, root: v.root, aliases: v.aliases || [],
  saveStyle: v.saveStyle, loadStyle: v.loadStyle, index: v.index,
  rootFile: v.rootFile || '_project.md', logDir: v.logDir || null, inbox: v.inbox,
  projectGlobs: v.projectGlobs || v.noteGlobs || []
}));

// --- last-load session state --------------------------------------------------
// /obs:load resolves a project but the cwd (often ~) carries no project segment,
// so /obs:save used to miss and land in the inbox. Persist the last loaded
// project; saveTarget consults it on a cwd miss. TTL keeps stale state from a
// days-old session from hijacking an unrelated save.
//
// KEYED PER SESSION since 2026-08-11. The state used to be one global object,
// so with two concurrent sessions the last /obs:load in EITHER session owned
// routing for BOTH — that is how OMO trace lines landed in the ZND log and an
// OMO /obs:save fell back to sirius-website. The key is the PID of the nearest
// ancestor process named "claude": stable for the whole session, shared by the
// Bash tool and the PostToolUse hooks (both are descendants), and distinct per
// concurrent session. No CLAUDE_SESSION_ID env exists in Bash, hence the walk.
const LAST_LOAD = path.join(__dirname, '.obs-last-load.json');
const LAST_LOAD_TTL_MS = 12 * 3600 * 1000;

function sessionKey() {
  if (process.env.OBS_SESSION_KEY) return process.env.OBS_SESSION_KEY; // tests/override
  try {
    const cp = require('child_process');
    const out = cp.execFileSync('ps', ['-axo', 'pid=,ppid=,comm='], { encoding: 'utf8', timeout: 5000 });
    const tree = {};
    for (const line of out.split('\n')) {
      const m = line.trim().match(/^(\d+)\s+(\d+)\s+(.*)$/);
      if (m) tree[m[1]] = { ppid: m[2], comm: m[3].trim() };
    }
    // Hermes TUI has no "claude" ancestor: key on its ui-tui node process
    // instead. The statusline widget runs inside it and the tool shell
    // descends from it, so both resolve to the same per-terminal key.
    const hermes = new Set();
    const args = cp.execFileSync('ps', ['-axo', 'pid=,args='], { encoding: 'utf8', timeout: 5000 });
    for (const line of args.split('\n')) {
      const m = line.trim().match(/^(\d+)\s+(.*)$/);
      if (m && m[2].includes('ui-tui/dist/entry')) hermes.add(m[1]);
    }
    let pid = String(process.pid);
    for (let i = 0; i < 20 && tree[pid]; i++) {
      if (path.basename(tree[pid].comm) === 'claude') return 'pid-' + pid;
      if (hermes.has(pid)) return 'hermes-' + pid;
      pid = tree[pid].ppid;
      if (pid === '0' || pid === '1') break;
    }
  } catch { /* fall through */ }
  return 'global'; // walk failed: degrade to the old shared behavior
}

function readLastLoadMap() {
  try {
    const all = JSON.parse(fs.readFileSync(LAST_LOAD, 'utf8'));
    // legacy single-object format ({vaultId,...} at top level) predates the
    // per-session map and may belong to ANY session — ignore it.
    if (all && typeof all === 'object' && !all.vaultId) return all;
  } catch { }
  return {};
}
function writeLastLoad(p) {
  try {
    const map = readLastLoadMap();
    map[sessionKey()] = { vaultId: p.vaultId, path: p.path, project: p.project, at: Date.now() };
    for (const k of Object.keys(map)) {
      if (!map[k] || !map[k].at || Date.now() - map[k].at > LAST_LOAD_TTL_MS) delete map[k];
    }
    fs.writeFileSync(LAST_LOAD, JSON.stringify(map, null, 2) + '\n');
  } catch { /* state is best-effort; routing still works without it */ }
}
function readLastLoad() {
  const s = readLastLoadMap()[sessionKey()];
  if (s && VAULTS[s.vaultId] && Date.now() - s.at < LAST_LOAD_TTL_MS) return s;
  return null; // never fall back to another session's entry — that WAS the bug
}

// --- cwd -> {vaultId, root, path, saveStyle} | {miss:true} --------------------
function resolveCwd(cwd) {
  const lc = cwd.toLowerCase();                 // macOS paths are case-insensitive
  for (const m of REG.cwdMatches) {
    if (lc.includes(m.match.toLowerCase())) {
      const v = VAULTS[m.vault];
      return { vaultId: m.vault, root: v.root, path: m.path, name: m.name, saveStyle: v.saveStyle };
    }
  }
  const fz = fuzzyCwd(cwd);
  return fz || { miss: true };
}

// Fuzzy fallback: exact normalized path-segment match against directory names
// in each folder-md vault's project globs (no substrings, so "JKC" alone can't
// claim every JKC project). Mirrors the original obs-autosave fuzzyMatch, now
// spanning every folder-md vault instead of only the primary one.
function fuzzyCwd(cwd) {
  const segs = cwd.split(path.sep).filter(Boolean).map(norm);
  for (const [id, v] of Object.entries(VAULTS)) {
    if (v.loadStyle !== 'folder-md') continue;
    for (const g of (v.projectGlobs || [])) {
      const parent = g.replace(/\/\*$/, '');
      let folders;
      try {
        folders = fs.readdirSync(path.join(v.root, parent))
          .filter(f => { try { return fs.statSync(path.join(v.root, parent, f)).isDirectory(); } catch { return false; } });
      } catch { continue; }
      for (const f of folders) {
        if (segs.includes(norm(f))) {
          return { vaultId: id, root: v.root, path: `${parent}/${f}`, saveStyle: v.saveStyle, fuzzy: true };
        }
      }
    }
  }
  return null;
}

// --- /obs:save target ---------------------------------------------------------
function saveTarget(cwd, opts = {}) {
  let r;
  if (opts.vault) {
    const v = VAULTS[opts.vault];
    if (!v) return { error: `unknown vault: ${opts.vault}` };
    r = { vaultId: opts.vault, root: v.root, path: opts.project || v.inbox, saveStyle: v.saveStyle };
  } else {
    r = resolveCwd(cwd);
    if (opts.project) {
      // --project alone is ambiguous on a miss (which vault?). Require --vault
      // rather than silently fabricating the path under the default vault.
      if (r.miss) return { error: '--project requires --vault when the cwd matches no vault' };
      r.path = opts.project;
    }
  }
  if (r.miss) {
    const ll = readLastLoad();
    if (ll) {
      const lv = VAULTS[ll.vaultId];
      r = { vaultId: ll.vaultId, root: lv.root, path: ll.path, saveStyle: lv.saveStyle, viaLastLoad: ll.project || ll.path };
    }
  }
  if (r.miss) {
    const fb = REG.fallbackInbox, v = VAULTS[fb.vault];
    return {
      miss: true, vaultId: fb.vault, vaultName: v.name, root: v.root, path: fb.path,
      saveStyle: 'dated-daily', file: path.join(v.root, fb.path, today() + '.md'),
      displayPath: `${v.name}/${fb.path}/${today()}.md`,
      warn: `no project matched cwd — saved to ${v.name}/${fb.path}. Re-run with --vault <id> to redirect.`
    };
  }
  const v = VAULTS[r.vaultId];
  const out = { vaultId: r.vaultId, vaultName: v.name, root: r.root, path: r.path, saveStyle: r.saveStyle };
  if (r.viaLastLoad) out.viaLastLoad = r.viaLastLoad;
  if (r.saveStyle === 'append-section' && r.path.endsWith('.md')) {
    // Kanban vault with a specific note matched: append to that note. NEVER
    // create a dated file (it would surface a phantom idea in a lifecycle column).
    out.note = path.join(r.root, r.path);
    out.displayPath = `${v.name}/${r.path}`;
  } else {
    // dated-daily, or an append-section vault with only a folder/inbox (no
    // specific note): write a dated file there instead of appending to a dir.
    out.saveStyle = 'dated-daily';
    out.file = path.join(r.root, r.path, today() + '.md');
    out.displayPath = `${v.name}/${r.path}/${today()}.md`;
  }
  return out;
}

// Activity-log target for the lightweight PostToolUse autosave (one-line entries).
// Always dated; append-section vaults redirect to their inbox so a kanban note
// is never polluted with activity spam.
function activityLog(cwd) {
  const t = saveTarget(cwd);
  const v = VAULTS[t.vaultId];
  const dir = t.saveStyle === 'append-section'
    ? path.join(t.root, v.inbox)
    : path.join(t.root, t.path);
  const project = t.name || (t.miss ? 'Inbox' : path.basename(t.path));
  return { file: path.join(dir, today() + '.md'), project, isInbox: !!t.miss || /inbox/i.test(t.path || ''), cwd };
}

// --- /obs:load name resolution ------------------------------------------------
function vaultByAlias(token) {
  const t = norm(token);
  for (const [id, v] of Object.entries(VAULTS)) {
    if (norm(id) === t || norm(v.name) === t || (v.aliases || []).some(a => norm(a) === t)) return id;
  }
  return null;
}
// Word-aware match: token must equal/prefix a whole word of the project name
// or its parent path (so "fontys" finds School/Fontys/* and "omo" matches
// "JKC OMO" but NOT the mid-word "...Automotive..."), or prefix the full name.
function nameMatches(token, base, parent) {
  const nt = norm(token);
  if (!nt) return false;
  const words = `${parent} ${base}`.split(/[^A-Za-z0-9]+/).filter(Boolean).map(norm);
  const tokWords = token.split(/[^A-Za-z0-9]+/).filter(Boolean).map(norm);
  if (tokWords.length > 1) {
    // multi-word query (e.g. "simple gospel"): every word must match a name
    // word, in any order. Substring is safe here, false hits need every word.
    return tokWords.every(tw => words.some(w => w === tw || w.startsWith(tw)));
  }
  // single word: whole-word equal/prefix (so "omo" hits "JKC OMO" but not
  // mid-word "...Automotive..."), or the full name starts with the token.
  if (words.some(w => w === nt || w.startsWith(nt))) return true;
  if (norm(base).startsWith(nt)) return true;
  // acronym (e.g. "tsg" -> The Simple Gospel)
  const acr = base.split(/[^A-Za-z0-9]+/).filter(Boolean).map(w => w[0].toLowerCase()).join('');
  return acr.length >= 2 && acr === nt;
}
function findProjects(token, vaultFilter) {
  const out = [];
  for (const [id, v] of Object.entries(VAULTS)) {
    if (vaultFilter && id !== vaultFilter) continue;
    const globs = v.projectGlobs || v.noteGlobs || [];
    for (const g of globs) {
      const isNote = g.endsWith('.md');
      const parent = g.replace(/\/\*(\.md)?$/, '').replace(/\/\*$/, '');
      let entries;
      try { entries = fs.readdirSync(path.join(v.root, parent)); } catch { continue; }
      for (const e of entries) {
        const full = path.join(v.root, parent, e);
        let isDir = false; try { isDir = fs.statSync(full).isDirectory(); } catch { continue; }
        if (isNote ? !e.endsWith('.md') : !isDir) continue;
        const base = e.replace(/\.md$/, '');
        if (nameMatches(token, base, parent)) {
          out.push({ vaultId: id, vaultName: v.name, loadStyle: v.loadStyle, rootFile: v.rootFile || '_project.md', project: base, path: `${parent}/${e}`, dir: full });
        }
      }
    }
  }
  return out;
}
function vaultPlan(id) {
  const v = VAULTS[id];
  return { kind: 'vault', vault: id, vaultName: v.name, root: v.root, loadStyle: v.loadStyle, indexPath: path.join(v.root, v.index) };
}
function resolveName(token, opts = {}) {
  if (!token || !token.trim()) {
    return { kind: 'menu', vaults: listVaults().map(v => ({ id: v.id, name: v.name, indexPath: path.join(v.root, v.index) })) };
  }
  const valias = vaultByAlias(token);
  const projects = findProjects(token, opts.vault);
  if (opts.project) {                                   // forced project search
    if (projects.length === 1) return { kind: 'project', ...projects[0] };
    if (projects.length === 0) return { kind: 'none', token };
    return { kind: 'ambiguous', candidates: projects };
  }
  if (valias) return vaultPlan(valias);                 // vault-id token wins ties
  if (projects.length === 1) return { kind: 'project', ...projects[0] };
  if (projects.length === 0) return { kind: 'none', token };
  return { kind: 'ambiguous', candidates: projects };
}

// --- memory-sync helpers (for sync-memory-to-vault.js) ------------------------
function syncTarget(claudeKey) {
  const e = REG.claudeKeys[claudeKey];
  if (!e) return inbox();
  const v = VAULTS[e.vault];
  return { root: v.root, path: e.path };
}
function globalRoute(file) {
  const e = REG.globalFileRoutes[file];
  if (!e) return null;
  const v = VAULTS[e.vault];
  return { root: v.root, path: e.path };
}
function inbox() {
  const fb = REG.fallbackInbox, v = VAULTS[fb.vault];
  return { root: v.root, path: fb.path };
}

module.exports = {
  vault, listVaults, resolveCwd, saveTarget, activityLog,
  resolveName, loadTarget: resolveName, findProjects,
  syncTarget, globalRoute, inbox, today
};

// --- CLI entry (invoked by ~/.claude/bin/vaultctl) ----------------------------
if (require.main === module) {
  const argv = process.argv.slice(2);
  const sub = argv[0];
  const opts = {};
  const pos = [];
  for (let i = 1; i < argv.length; i++) {
    if (argv[i] === '--vault') opts.vault = argv[++i];
    else if (argv[i] === '--project') opts.project = argv[++i];
    else if (argv[i] === '--inbox') opts.inbox = true;
    else if (argv[i] === '--remember') opts.remember = true;
    else pos.push(argv[i]);
  }
  // Agents (Hermes) sometimes quote the flag into the name: `find "znd --remember"`.
  // Pull flags out of the joined text too, so they never end up in the search term.
  let arg = pos.join(' ');
  if (/(^|\s)--remember(\s|$)/.test(arg)) { opts.remember = true; arg = arg.replace(/(^|\s)--remember(?=\s|$)/g, ' '); }
  const vm = arg.match(/(^|\s)--vault\s+(\S+)/);
  if (vm) { opts.vault = opts.vault || vm[2]; arg = arg.replace(vm[0], ' '); }
  arg = arg.trim();
  let out;
  switch (sub) {
    case 'resolve-cwd':
    case 'save-target': out = saveTarget(arg || process.cwd(), opts); break;
    case 'find':
    case 'load-target':
      out = resolveName(arg, opts);
      // Alleen onthouden als de aanroeper dat expliciet vraagt (/obs:load doet
      // dat met --remember). Een losse lookup -- "hoe heette dat project" of het
      // nalezen van een fix in een ANDER project -- mag het save-doel niet
      // kapen. Die fout is op 2026-07-31 gemaakt: tijdens een purewomb-sessie
      // werd `find easyfix` gebruikt om daar iets op te zoeken, en dat zette de
      // onthouden state op easyfix.
      if (opts.remember && out.kind === 'project') writeLastLoad(out);
      break;
    case 'clear-last-load':
      try { fs.unlinkSync(LAST_LOAD); } catch { }
      out = { cleared: true };
      break;
    case 'session-key':
      out = { sessionKey: sessionKey(), lastLoad: readLastLoad(), all: readLastLoadMap() };
      break;
    case 'list-vaults': out = { vaults: listVaults() }; break;
    case 'vault': out = vault(arg); break;
    case 'sync-target': out = syncTarget(arg); break;
    default: out = { error: `unknown subcommand: ${sub}` };
  }
  process.stdout.write(JSON.stringify(out, null, 2) + '\n');
}
