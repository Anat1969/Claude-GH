#!/usr/bin/env node
// בדיקת סתירות בהנחיות (ענת, 01.12.2026: "תבדוק את נושא הסתירות").
// הכשל שהוביל לכלי: "תמיד ממזגים" נכתב, אבל "רשימת אישור לפני מיזוג" נשארה פעילה בסקיל,
// ו-Claude חיכה לאישור. ענת כתבה "מזג ופרוס" יותר מ-20 פעמים ביום אחד.
//
// שני מבחנים:
// 1. כלל שהוחלף (docs/retired-rules.json) לא מופיע כפעיל באף קובץ הנחיות. חוסם.
// 2. שער שעוצר פעולה שכלל "תמיד" אומר לעשות לבד (מיזוג, פריסה): "לפני מיזוג... אישור". אזהרה.
//
// שימוש: node tools/conflict-check.mjs        (קוד יציאה 1 כשיש כלל שהוחלף ועדיין פעיל)
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, relative } from 'node:path';

const root = new URL('..', import.meta.url).pathname;
const registry = JSON.parse(readFileSync(join(root, 'docs/retired-rules.json'), 'utf8'));

// קובצי ההנחיות הפעילים: מה שכל שיחה טוענת.
const files = [
  'CLAUDE.md', 'context/CORE.md', 'account-skill/anat-standards/SKILL.md', '.claude/skills/anat-article-standards/SKILL.md', 'context/UPGRADE.md', 'docs/MASTER.md', 'docs/workflow.md',
  ...readdirSync(join(root, 'rules')).filter(f => f.endsWith('.md')).map(f => `rules/${f}`),
  ...readdirSync(join(root, '.claude/skills')).flatMap(d => {
    const dir = `.claude/skills/${d}`;
    return ['SKILL.md', 'DOCTRINE.md'].map(f => `${dir}/${f}`);
  }),
].filter(f => existsSync(join(root, f)));

// סעיפי היסטוריה: מתעדים מה הוחלף, ולכן מותר להזכיר בהם את הישן.
const HISTORY = /^#{1,4}\s*(יומן תיקונים|הוחלף|למדנו בבנייה|יומן|היסטוריה)/;
// שורה שמכריזה על ההחלפה עצמה, או ניסוח מחוק.
const REPLACING = /(^|[\s(])אין |מחליף|הוחלף|במקום ה?["״]|~~|לא עוד|בוטל|ביטלה|נפסל|פסלה|אף פעם לא|לא חלה/;

function activeLines(file) {
  const out = [];
  let inHistory = false;
  let level = 0;
  readFileSync(join(root, file), 'utf8').split('\n').forEach((line, i) => {
    const h = line.match(/^(#{1,4})\s/);
    if (h) {
      if (HISTORY.test(line)) { inHistory = true; level = h[1].length; }
      else if (inHistory && h[1].length <= level) inHistory = false;
    }
    if (!inHistory) out.push({ n: i + 1, line });
  });
  return out;
}

const errors = [];
const warnings = [];

for (const file of files) {
  const lines = activeLines(file);
  for (const r of registry) {
    const re = new RegExp(r.pattern);
    for (const { n, line } of lines) {
      if (re.test(line) && !REPLACING.test(line)) {
        errors.push(`${file}:${n}\n  הוחלף: ${r.old}\n  בתוקף: ${r.now} (${r.date})\n  בשורה: ${line.trim().slice(0, 160)}`);
      }
    }
  }
  // שער שעוצר פעולה אוטומטית.
  const gate = /לפני (ה)?(מיזוג|פריסה)[^.]*?(אישור|רשימת סימון|ממתינים|מחכים|שואלים)|(מחכים|ממתינים) ל?אישור[^.]*?(מיזוג|פריסה)/;
  for (const { n, line } of lines) {
    if (gate.test(line) && !REPLACING.test(line) && !/בלי (עצירה|לחכות|לשאול)|לא לפני|פרטיות|סוד|הרסני|מחיקה/.test(line)) {
      warnings.push(`${file}:${n}\n  שער שעוצר מיזוג או פריסה, מול "תמיד ממזגים ופורסים":\n  ${line.trim().slice(0, 160)}`);
    }
  }
}

console.log(`בדיקת סתירות: ${files.length} קובצי הנחיות, ${registry.length} כללים שהוחלפו.`);
if (warnings.length) {
  console.log(`\nאזהרות (${warnings.length}): לבדוק בעין אם השער מוצדק.`);
  warnings.forEach(w => console.log(`- ${w}`));
}
if (errors.length) {
  console.log(`\nסתירות (${errors.length}): כלל שהוחלף עדיין כתוב כפעיל. מוחקים או מנסחים מחדש לפי הכלל שבתוקף.`);
  errors.forEach(e => console.log(`- ${e}`));
  process.exit(1);
}
console.log('\nתקין: אין כלל שהוחלף שעדיין פעיל.');
