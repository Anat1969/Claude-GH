#!/usr/bin/env node
// שער הקלטה ותמלול (ענת, 02.11.2026 ושוב 14.12.2026: "תמיד אבל תמיד, היכן שאתה מציע לי לכתוב, תאפשר הקלטה ותמלול").
// הכלל נשבר פעמיים, ולכן הוא בדיקה ולא רק שורה: ליד כל שדה כתיבה גלוי חייב להיות כפתור הקלטה.
// שימוש: node tools/voice-check.cjs <כתובת> [נתיב נוסף] [נתיב נוסף]
//   דוגמה: node tools/voice-check.cjs http://localhost:4173 '#/p/la/5' '#/table/2'
// נכשל (קוד יציאה 1) אם נמצא שדה כתיבה בלי כפתור הקלטה לידו. שדה חיפוש, סיסמה או מספר אינו שדה כתיבה.
const { chromium } = require('playwright');

const [base, ...routes] = process.argv.slice(2);
if (!base) { console.error('חסרה כתובת. שימוש: node tools/voice-check.cjs <כתובת> [נתיבים]'); process.exit(2); }
const pages = [base, ...routes.map((r) => (/^https?:/.test(r) ? r : base.replace(/[#/]*$/, '/') + r.replace(/^\//, '')))];

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  let fields = 0;
  const bad = [];
  for (const url of pages) {
    await page.goto(url, { waitUntil: 'networkidle' }).catch(() => {});
    if (page.url() !== url) await page.goto(url, { waitUntil: 'networkidle' }).catch(() => {});
    await page.waitForTimeout(600);
    const res = await page.evaluate(() => {
      const VOICE = /הקלט|להקליט|מקליט|תמלול|מיקרופון|voice|mic|dictat|record/i;
      const isVoice = (b) => VOICE.test([b.textContent, b.getAttribute('aria-label'), b.title, b.className, b.tagName].join(' '));
      const shown = (el) => { const r = el.getBoundingClientRect(); return r.width > 40 && r.height > 20 && getComputedStyle(el).visibility !== 'hidden'; };
      const writing = [...document.querySelectorAll('textarea, [contenteditable="true"], input[type="text"], input:not([type])')]
        .filter(shown)
        .filter((el) => el.tagName !== 'INPUT' || !/search|חיפוש|חפש/i.test([el.type, el.name, el.placeholder, el.getAttribute('role'), el.getAttribute('aria-label')].join(' ')));
      const out = [];
      for (const el of writing) {
        let box = el, ok = false;
        for (let i = 0; i < 4 && box.parentElement && !ok; i++) {
          box = box.parentElement;
          ok = [...box.querySelectorAll('button, [role="button"], voice-input, voice-button')].some(isVoice);
        }
        out.push({ ok, what: (el.getAttribute('placeholder') || el.getAttribute('aria-label') || el.tagName).slice(0, 50) });
      }
      return out;
    });
    fields += res.length;
    for (const r of res) if (!r.ok) bad.push(`${url}: "${r.what}"`);
  }
  await browser.close();
  if (bad.length) {
    console.error(`נכשל: ${bad.length} שדות כתיבה בלי כפתור הקלטה:`);
    for (const b of bad) console.error('  - ' + b);
    process.exit(1);
  }
  console.log(`עבר: ${fields} שדות כתיבה ב-${pages.length} דפים, ולכולם כפתור הקלטה.` + (fields ? '' : ' שים לב: לא נמצא אף שדה. ודא שהנתיבים נכונים.'));
})();
