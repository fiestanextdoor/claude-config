/**
 * sync-memory-to-vault.js — SessionStart hook
 * Syncs ~/.claude/projects/<key>/memory/*.md into the Obsidian vault.
 *
 * Routing is owned by resolve.js (reads vaults.json, claudeKeys table). Unknown
 * keys route to the JKC inbox instead of deriving folder names from the key
 * (the old derivation created mangled folders like "Projects/ Users tutaitran wc26").
 * Directories are only created when there are actual files to write.
 */

const fs = require('fs');
const os = require('os');
const path = require('path');

const R = require('./resolve');

function sanitizePath(p) {
  return p.replace(/[^a-zA-Z0-9]+/g, '-');
}

// Derived, not hardcoded: this file ships in the obsidian plugin, so a
// literal /Users/tutaitran would break every teammate's memory sync silently.
const CLAUDE_PROJECTS = path.join(os.homedir(), '.claude', 'projects');
const GLOBAL_KEY = sanitizePath(os.homedir());

function findProjectKey(cwd) {
  const parts = cwd.split(path.sep).filter(Boolean);
  for (let i = parts.length; i >= 1; i--) {
    const prefix = path.sep + parts.slice(0, i).join(path.sep);
    const key = sanitizePath(prefix);
    if (key === GLOBAL_KEY) continue;
    const memoryDir = path.join(CLAUDE_PROJECTS, key, 'memory');
    if (fs.existsSync(memoryDir)) return key;
  }
  return null;
}

function readHookCwd() {
  try {
    const raw = fs.readFileSync('/dev/stdin', 'utf8');
    const input = JSON.parse(raw || '{}');
    return input.cwd || process.cwd();
  } catch {
    return process.cwd();
  }
}

function rootFileForTarget(root) {
  const vault = R.listVaults().find(v => path.resolve(v.root) === path.resolve(root));
  return vault ? vault.rootFile : '_project.md';
}

function writeWithBacklink(srcPath, destPath, projectVaultPath, rootFile = '_project.md') {
  const content = fs.readFileSync(srcPath, 'utf8');
  const rootNote = rootFile.replace(/\.md$/, '');
  const backlink = `up:: [[${projectVaultPath}/${rootNote}]]`;
  fs.writeFileSync(destPath, content.trimEnd() + '\n\n' + backlink + '\n', 'utf8');
}

// target = { root, path } from resolve.syncTarget (registry-driven; unknown
// keys resolve to the JKC inbox). useGlobalRoutes pulls per-file overrides
// (globalFileRoutes) for the single global-memory key.
function syncMemory(claudeKey, target, useGlobalRoutes = false) {
  const { root, path: vaultRelPath } = target;
  const memoryDir = path.join(CLAUDE_PROJECTS, claudeKey, 'memory');
  if (!fs.existsSync(memoryDir)) return;
  const files = fs.readdirSync(memoryDir).filter(f => f.endsWith('.md'));
  if (files.length === 0) return;

  const targetDir = path.join(root, vaultRelPath, 'Memory');
  const rootFile = rootFileForTarget(root);
  const isProjectSink = !vaultRelPath.startsWith('Context/');
  let targetDirCreated = false;

  for (const file of files) {
    const srcPath = path.join(memoryDir, file);
    const route = useGlobalRoutes ? R.globalRoute(file) : null;
    if (route) {
      // Routed files go only to their project folder, not the global sink
      // (writing both created duplicate Memory notes in two locations).
      const projectTarget = path.join(route.root, route.path, 'Memory');
      fs.mkdirSync(projectTarget, { recursive: true });
      const projectRootFile = rootFileForTarget(route.root);
      writeWithBacklink(srcPath, path.join(projectTarget, file), route.path, projectRootFile);
      continue;
    }
    if (!targetDirCreated) {
      fs.mkdirSync(targetDir, { recursive: true });
      targetDirCreated = true;
    }
    if (isProjectSink) {
      writeWithBacklink(srcPath, path.join(targetDir, file), vaultRelPath, rootFile);
    } else {
      fs.copyFileSync(srcPath, path.join(targetDir, file));
    }
  }
}

try {
  const cwd = readHookCwd();
  const keys = [GLOBAL_KEY, findProjectKey(cwd)].filter(Boolean);
  for (const key of keys) {
    try {
      syncMemory(key, R.syncTarget(key), key === GLOBAL_KEY);
    } catch {}
  }
} catch {}
