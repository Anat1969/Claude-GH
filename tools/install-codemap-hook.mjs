#!/usr/bin/env node
// Installs the automatic code map in an app repo, at the level the repo needs.
// Deterministic, zero LLM tokens. Invisible: nothing in the app's screens changes.
//
//   node tools/install-codemap-hook.mjs <repoDir>     installs and prints the level
//   node tools/install-codemap-hook.mjs <repoDir> --dry   prints the level only
//
// Levels:
//   0  fewer than 20 code files AND fewer than 1,500 lines: nothing to install, reading the files is cheap.
//   1  20 code files or more, OR 1,500 lines or more (a few large HTML files cost as much as many small ones,
//      learned in targil2, 06.11.2026): SessionStart hook builds CODEMAP.md in every session;
//      CODEMAP.md goes to .gitignore, so it never causes a commit or a deploy.
//   2  more than 20,000 lines: level 1, plus a note that Graphify may pay off
//      (run on Anat's computer; see docs/token-economy.md, section 5).

import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';

const RAW = 'https://raw.githubusercontent.com/Anat1969/Claude-GH/main/tools/context-map.mjs';
const MARK = 'Anat1969/Claude-GH/main/tools/context-map.mjs';
export const HOOK_COMMAND =
  `f="\${TMPDIR:-/tmp}/anat-context-map.mjs"; curl -fsS -o "$f" ${RAW} && node "$f" code "\${CLAUDE_PROJECT_DIR:-.}" 2>/dev/null && echo "CODEMAP.md is ready in the repo root. Read it before opening source files. Report these numbers in the token-saving line at the end of the session."; exit 0`;

// סבב השדרוג (ענת, 25.11.2026: "כל שיחה שתיפתח עבור כל אפליקציה תתחיל בשדרוגים האלה"):
// hook שני, בכל רמה וגם ברמה 0, שמדפיס בתחילת כל שיחה את רשימת השדרוג מ-context/UPGRADE.md.
const UPGRADE_RAW = 'https://raw.githubusercontent.com/Anat1969/Claude-GH/main/context/UPGRADE.md';
const UPGRADE_MARK = 'Anat1969/Claude-GH/main/context/UPGRADE.md';
const HEALTH_RAW = 'https://raw.githubusercontent.com/Anat1969/Claude-GH/main/tools/repo-health.sh';
export const UPGRADE_COMMAND =
  `curl -fsS ${UPGRADE_RAW} 2>/dev/null || echo "סבב השדרוג: https://github.com/Anat1969/Claude-GH/blob/main/docs/upgrade-playbook.md"; ` +
  // בדיקת תשתית (26.11.2026): ענף ראשי main וענפים שלא מוזגו. נטען מ-Claude-GH, קריאה בלבד.
  `curl -fsS ${HEALTH_RAW} 2>/dev/null | bash -s -- "\${CLAUDE_PROJECT_DIR:-.}" 2>/dev/null; exit 0`;

// שער סוף הודעה (ענת, 01.12.2026: "תמיד תמזג ותפרוס", "בעברית בבקשה"): Stop hook בכל רמה, שנטען מ-Claude-GH.
// חוסם הודעה באנגלית, שינויים שלא נשמרו או נדחפו, וענף עם קומיטים שלא הגיעו ל-main. tools/stop-gate.sh.
const GATE_RAW = 'https://raw.githubusercontent.com/Anat1969/Claude-GH/main/tools/stop-gate.sh';
const GATE_MARK = 'Anat1969/Claude-GH/main/tools/stop-gate.sh';
export const GATE_COMMAND =
  `f="\${TMPDIR:-/tmp}/anat-stop-gate.sh"; curl -fsS -m 10 -o "$f" ${GATE_RAW} 2>/dev/null || exit 0; bash "$f"`;

function installGateHook(dir) {
  const p = path.join(dir, '.claude', 'settings.json');
  const settings = fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : {};
  settings.hooks ??= {};
  settings.hooks.Stop ??= [];
  const present = JSON.stringify(settings.hooks.Stop).includes(GATE_MARK);
  if (!present) settings.hooks.Stop.push({ hooks: [{ type: 'command', command: GATE_COMMAND, timeout: 60 }] });
  // הרשאות קבועות (סעיף 8 ב-CLAUDE.md): ממזגים allow ו-ask מהקובץ של Claude-GH, בלי לדרוס
  const here = path.dirname(new URL(import.meta.url).pathname);
  const src = path.join(here, '..', '.claude', 'settings.json');
  if (fs.existsSync(src)) {
    const base = JSON.parse(fs.readFileSync(src, 'utf8')).permissions ?? {};
    settings.permissions ??= {};
    for (const k of ['allow', 'ask']) {
      const cur = settings.permissions[k] ?? [];
      settings.permissions[k] = [...cur, ...(base[k] ?? []).filter((x) => !cur.includes(x))];
    }
  }
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, JSON.stringify(settings, null, 2) + '\n');
  return present ? 'stop gate already installed' : 'stop gate installed';
}

const CODE_EXT = /\.(tsx?|jsx?|mjs|cjs|vue|svelte|py|sql|css|html)$/;
const SKIP = /(^|\/)(node_modules|dist|build|\.next|coverage|vendor|gh-pages)\//;

function measure(dir) {
  let files;
  try {
    files = execSync('git ls-files', { cwd: dir, encoding: 'utf8' }).split('\n').filter(Boolean);
  } catch {
    throw new Error(`${dir} is not a git repository`);
  }
  const code = files.filter((f) => CODE_EXT.test(f) && !SKIP.test(f));
  let lines = 0;
  for (const f of code) {
    const p = path.join(dir, f);
    if (fs.existsSync(p) && fs.statSync(p).size < 400_000) lines += fs.readFileSync(p, 'utf8').split('\n').length;
  }
  return { files: code.length, lines };
}

function levelOf({ files, lines }) {
  if (files < 20 && lines < 1_500) return 0;
  return lines > 20_000 ? 2 : 1;
}

function installUpgradeHook(dir) {
  const p = path.join(dir, '.claude', 'settings.json');
  const settings = fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : {};
  settings.hooks ??= {};
  settings.hooks.SessionStart ??= [];
  const present = JSON.stringify(settings.hooks.SessionStart).includes(UPGRADE_MARK);
  if (!present) settings.hooks.SessionStart.unshift({ hooks: [{ type: 'command', command: UPGRADE_COMMAND, timeout: 15 }] });
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, JSON.stringify(settings, null, 2) + '\n');
  return present ? 'upgrade hook already installed' : 'upgrade hook installed';
}

function installHook(dir) {
  const p = path.join(dir, '.claude', 'settings.json');
  const settings = fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : {};
  settings.hooks ??= {};
  settings.hooks.SessionStart ??= [];
  const present = JSON.stringify(settings.hooks.SessionStart).includes(MARK);
  if (!present) settings.hooks.SessionStart.push({ hooks: [{ type: 'command', command: HOOK_COMMAND, timeout: 30 }] });
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, JSON.stringify(settings, null, 2) + '\n');

  const gi = path.join(dir, '.gitignore');
  const text = fs.existsSync(gi) ? fs.readFileSync(gi, 'utf8') : '';
  if (!/^\/?CODEMAP\.md$/m.test(text)) fs.writeFileSync(gi, text + (text && !text.endsWith('\n') ? '\n' : '') + 'CODEMAP.md\n');
  return present ? 'already installed' : 'installed';
}

const [dir, flag] = process.argv.slice(2);
if (!dir) {
  console.log('usage: install-codemap-hook.mjs <repoDir> [--dry]');
  process.exit(2);
}
const m = measure(dir);
const level = levelOf(m);
let action = 'nothing to install';
if (level > 0 && flag !== '--dry') action = installHook(dir);
else if (level > 0) action = 'would install';
// סבב השדרוג נכנס בכל רמה
const upgrade = flag === '--dry' ? 'would install upgrade hook' : installUpgradeHook(dir);
action += `; ${upgrade}`;
const gate = flag === '--dry' ? 'would install stop gate' : installGateHook(dir);
action += `; ${gate}`;
const note = level === 2 ? '; consider Graphify (docs/token-economy.md, section 5)' : '';
console.log(`level ${level}: ${m.files} code files, ${m.lines} lines; ${action}${note}`);
