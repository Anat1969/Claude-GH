// תור הכללים מהאפליקציה "האפיון כממשק" (ענת, 04.12.2026: "אני יכולה להוסיף ולשנות הנחיות גם בה,
// והיא תעדכן את המסמכים שלי אונליין").
// האפליקציה שומרת כל שינוי בטבלה cgh_rule_queue ב-Supabase, בלי התחברות ובלי מפתח סודי.
// הסקריפט הזה רץ ב-Action כל 10 דקות: קורא את מה שממתין, מכניס לקובץ הנכון, מריץ את בדיקת הסתירות,
// ודוחף ל-main. כך הכלל נטען בכל שיחה חדשה, והאפליקציה קוראת אותו מהמקור.
//
// שימוש: node tools/rule-queue.mjs          (מכניס, מקמט ודוחף)
//        node tools/rule-queue.mjs --dry    (מראה מה היה קורה, בלי לכתוב)
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { execSync } from 'node:child_process';

const SB = 'https://ktqmwpbzcnzkhjskqisy.supabase.co';
const KEY = 'sb_publishable_IkreG7naPa1h-d4kGp1gpA_sLU4tg5q'; // מפתח ציבורי: קריאה ופונקציות במסד בלבד
const DRY = process.argv.includes('--dry');
// --no-push: מכניס לקבצים ולא מקמט, למצב שבו Claude מכניס מתוך שיחה דרך ענף ו-PR. מדפיס את המזהים.
const NOPUSH = process.argv.includes('--no-push');
const H = { apikey: KEY, Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' };
const FILE_OK = /^(CLAUDE\.md|rules\/[a-z]+\.md|\.claude\/skills\/[a-z0-9-]+\/SKILL\.md|account-skill\/[a-z0-9-]+\/SKILL\.md)$/;
const PREFIX = /^(\s*(?:[-*]|\d+\.)\s+)/;
const TAG = 'האפיון כממשק';

const date = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Jerusalem', day: '2-digit', month: '2-digit', year: 'numeric' })
  .format(new Date()).replace(/\//g, '.');

async function rpc(name, body) {
  const r = await fetch(`${SB}/rest/v1/rpc/${name}`, { method: 'POST', headers: H, body: JSON.stringify(body) });
  if (!r.ok) throw new Error(`${name}: ${r.status} ${await r.text()}`);
}
const mark = (id, status, result, sha = null) =>
  DRY ? console.log('mark', id, status, result) : rpc('cgh_mark', { p_id: id, p_status: status, p_result: result, p_sha: sha });

function sectionRange(lines, section) {
  if (!section) return null;
  const want = section.trim();
  const start = lines.findIndex((l) => /^#{2,3}\s/.test(l) && l.replace(/^#+\s*/, '').trim().startsWith(want));
  if (start < 0) return null;
  const level = lines[start].match(/^#+/)[0].length;
  let end = lines.length;
  for (let i = start + 1; i < lines.length; i++) {
    const m = lines[i].match(/^(#+)\s/);
    if (m && m[1].length <= level) { end = i; break; }
  }
  return [start, end];
}

function apply(row) {
  const file = row.file;
  if (!FILE_OK.test(file) || !existsSync(file)) return { err: `הקובץ ${file} לא קיים או לא מורשה` };
  const text = readFileSync(file, 'utf8');
  const lines = text.split('\n');
  const clean = (s) => (s || '').replace(/\s+$/, '');

  if (row.kind === 'add') {
    const body = row.new_text.trim().replace(/^[-*]\s+/, '');
    if (text.includes(body)) return { same: true, msg: 'הכלל כבר קיים בקובץ' };
    const line = `- ${body} (${date}, ${TAG})`;
    let at;
    const range = sectionRange(lines, row.section);
    if (range) {
      at = range[1];
      while (at > range[0] + 1 && lines[at - 1].trim() === '') at--;
    } else if (row.section) {
      return { err: `לא נמצא הסעיף "${row.section}" ב-${file}` };
    } else {
      const retired = lines.findIndex((l) => /^##\s+הוחלף/.test(l));
      at = retired > 0 ? retired : lines.length;
      while (at > 0 && lines[at - 1].trim() === '') at--;
    }
    lines.splice(at, 0, line);
    return { text: lines.join('\n'), msg: `נוסף ל-${file}${row.section ? `, "${row.section}"` : ''}: ${body}` };
  }

  const old = clean(row.old_text);
  const hits = lines.reduce((a, l, i) => (clean(l) === old ? a.concat(i) : a), []);
  if (hits.length !== 1) return { err: hits.length ? 'הנוסח הקודם מופיע יותר מפעם אחת' : 'הנוסח הקודם כבר השתנה בקובץ. רענני ונסי שוב' };
  const i = hits[0];
  if (row.kind === 'delete') {
    lines.splice(i, 1);
    return { text: lines.join('\n'), msg: `נמחק מ-${file}: ${old.trim().slice(0, 80)}` };
  }
  const pre = (lines[i].match(PREFIX) || ['', ''])[1] || (lines[i].match(/^\s*/)[0]);
  const body = row.new_text.trim().replace(/^[-*]\s+/, '');
  lines[i] = `${pre}${body} (עודכן ${date}, ${TAG})`;
  return { text: lines.join('\n'), msg: `עודכן ב-${file}: ${body}` };
}

const r = await fetch(`${SB}/rest/v1/cgh_rule_queue?status=eq.pending&order=id.asc&limit=50`, { headers: H });
if (!r.ok) { console.error('קריאת התור נכשלה', r.status); process.exit(1); }
const rows = await r.json();
if (!rows.length) { console.log('התור ריק'); process.exit(0); }

const done = [];
for (const row of rows) {
  const res = apply(row);
  if (res.err) { await mark(row.id, 'failed', res.err); continue; }
  if (res.same) { await mark(row.id, 'applied', res.msg); continue; }
  const before = readFileSync(row.file, 'utf8');
  writeFileSync(row.file, res.text);
  try {
    execSync('node tools/conflict-check.mjs', { stdio: 'pipe' });
    done.push({ row, msg: res.msg });
    console.log('OK', res.msg);
  } catch (e) {
    writeFileSync(row.file, before);
    const out = String(e.stdout || e.message).split('\n').filter(Boolean).slice(-2).join(' ');
    await mark(row.id, 'failed', `בדיקת הסתירות חסמה: ${out}`.slice(0, 480));
  }
}

if (!done.length) process.exit(0);
if (DRY) { execSync('git checkout -- .'); console.log('dry: לא נכתב'); process.exit(0); }

try { execSync('node tools/context-map.mjs instructions', { stdio: 'inherit' }); } catch { /* המפה תיבנה בפעם הבאה */ }
if (NOPUSH) { console.log('IDS', JSON.stringify(done.map((d) => ({ id: d.row.id, msg: d.msg })))); process.exit(0); }
execSync('git config user.name "rule-queue" && git config user.email "actions@users.noreply.github.com"');
execSync('git add -A CLAUDE.md rules .claude/skills account-skill context');
const msg = `כללים מהאפליקציה האפיון כממשק: ${done.length} שינויים\n\n${done.map((d) => `- ${d.msg}`).join('\n')}`;
writeFileSync('/tmp/rule-queue-msg.txt', msg);
execSync('git commit -F /tmp/rule-queue-msg.txt');
let pushed = false;
for (let t = 0; t < 3 && !pushed; t++) {
  try { execSync('git pull --rebase -q origin main && git push -q origin HEAD:main'); pushed = true; } catch { /* ננסה שוב */ }
}
if (!pushed) { console.error('הדחיפה נכשלה. השורות נשארות ממתינות לריצה הבאה'); process.exit(1); }
const sha = execSync('git rev-parse HEAD').toString().trim();
for (const d of done) await mark(d.row.id, 'applied', d.msg, sha);
console.log('נדחף', sha);
