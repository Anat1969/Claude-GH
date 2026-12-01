#!/usr/bin/env node
// בדיקת הסקילים בחשבון claude.ai מול הריפו (ענת, 01.12.2026: "כל מה שאתה יכול לעשות לבד תעשה").
// הכשל שהוביל לכלי: שמונה סקילי בנייה ישנים נשארו פעילים בחשבון וסתרו את הכללים,
// ושני סקילים של ענת בחשבון היו ישנים מהריפו, כי סקיל בחשבון מתעדכן רק בהעלאה ידנית.
//
// קורא את הסקילים שהחשבון מסנכרן לסשן (/root/.claude/skills/synced). קריאה בלבד.
// 1. סקיל שפרש (docs/account-skills.md, "פורשים") ועדיין מותקן.
// 2. סקיל טוען שלנו (account-skill/<name>) שהעותק בחשבון שונה מהריפו: צריך להעלות zip.
// 3. ניסוח שהוחלף (docs/retired-rules.json) בתוך סקיל מותקן.
// רץ ב-SessionStart של Claude-GH. בלי סקילים מסונכרנים (מחשב מקומי): שותק.
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join } from 'node:path';

const root = new URL('..', import.meta.url).pathname;
const base = '/root/.claude/skills/synced';
if (!existsSync(base)) process.exit(0);
const dirs = readdirSync(base).map(d => join(base, d)).filter(d => !d.split('/').pop().startsWith('.') && statSync(d).isDirectory());
const installed = new Map();
for (const d of dirs) for (const s of readdirSync(d)) {
  const f = join(d, s, 'SKILL.md');
  if (existsSync(f)) installed.set(s, f);
}
if (!installed.size) process.exit(0);

const doc = readFileSync(join(root, 'docs/account-skills.md'), 'utf8');
const retiredBlock = doc.split('## פורשים')[1]?.split('\n## ')[0] || '';
const retired = [...retiredBlock.matchAll(/^\| `([\w-]+)`/gm)].map(m => m[1]);

const out = [];
const still = retired.filter(s => installed.has(s));
if (still.length) out.push(`- **${still.length} סקילים שפרשו עדיין מותקנים:** ${still.join(', ')}. ענת מוחקת אותם בהגדרות, תחת Skills (הוראות: docs/account-skills.md).`);

const norm = t => t.replace(/\r/g, '').trim();
for (const s of readdirSync(join(root, 'account-skill'))) {
  const repo = join(root, 'account-skill', s, 'SKILL.md');
  if (!existsSync(repo) || !installed.has(s)) continue;
  if (norm(readFileSync(repo, 'utf8')) !== norm(readFileSync(installed.get(s), 'utf8')))
    out.push(`- **${s} בחשבון ישן מהריפו.** להעלות: https://github.com/Anat1969/Claude-GH/raw/main/account-skill/${s}.zip`);
}

const rules = JSON.parse(readFileSync(join(root, 'docs/retired-rules.json'), 'utf8'));
const NEG = /(^|[\s(])אין |מחליף|הוחלף|~~|בוטל|אף פעם לא|לא חלה/;
for (const [s, f] of installed) {
  if (still.includes(s)) continue;
  const lines = readFileSync(f, 'utf8').split('\n');
  const hits = new Set();
  for (const r of rules) {
    const re = new RegExp(r.pattern);
    if (lines.some(l => re.test(l) && !NEG.test(l))) hits.add(r.old);
  }
  if (hits.size) out.push(`- **${s}** מכיל כלל שהוחלף: ${[...hits].join('; ')}.`);
}

if (!out.length) { console.log(`סקילים בחשבון: ${installed.size} נבדקו, אין סקיל שהתיישן.`); process.exit(0); }
console.log(`סקילים בחשבון: ${installed.size} נבדקו, מעותק שנשמר כשהשיחה נפתחה. אם ענת שינתה משהו בחשבון אחרי כן, בודקים שוב ב-ListSkills לפני שמציגים. להציג לענת בראש השיחה, פעם אחת:`);
console.log(out.join('\n'));
