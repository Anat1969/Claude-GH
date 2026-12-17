// בדיקת חפיפות כללית: רכיב שעולה על רכיב, תוכן שגולש מהטור שלו, וגלילה לרוחב.
// הרצה: BASE_URL=http://localhost:4173 PATHS=/,/about node tools/overlap-check.cjs
// נולד באפליקציית הנחיות אשדוד (tests/overlap.cjs), 17.12.2026.
const { chromium } = require('playwright');
const BASE = process.env.BASE_URL || 'http://localhost:4173';
const PATHS = (process.env.PATHS || '/').split(',');
const SIZES = [[1920,1080],[1440,900],[1280,720],[1100,800],[910,800],[768,1024],[390,844]];
const COLUMNS = (process.env.COLUMNS || 'main,aside').split(',');

function scan(columns) {
  const res = [], de = document.documentElement;
  if (de.scrollWidth > de.clientWidth + 1) res.push(`גלילה לרוחב: ${de.scrollWidth} מול ${de.clientWidth}`);
  const name = (e) => `${e.tagName.toLowerCase()}[${(e.textContent || e.getAttribute('aria-label') || '').trim().slice(0, 14)}]`;
  const visible = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  const controls = [...document.querySelectorAll('header button, header a, header input, header img')].filter(visible);
  for (let i = 0; i < controls.length; i++) for (let j = i + 1; j < controls.length; j++) {
    const a = controls[i], c = controls[j];
    if (a.contains(c) || c.contains(a)) continue;
    const r = a.getBoundingClientRect(), q = c.getBoundingClientRect();
    if (Math.min(r.right, q.right) - Math.max(r.left, q.left) > 2 && Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top) > 2) res.push(`חפיפה בכותרת: ${name(a)} על ${name(c)}`);
  }
  for (const e of controls) { const r = e.getBoundingClientRect(); if (r.left < -1 || r.right > innerWidth + 1) res.push(`מחוץ למסך: ${name(e)}`); }
  for (const sel of columns) {
    const box = document.querySelector(sel); if (!box || !visible(box)) continue;
    const b = box.getBoundingClientRect(), seen = new Set();
    for (const e of box.querySelectorAll('*')) {
      if (e.closest('canvas, .visually-hidden')) continue;
      const r = e.getBoundingClientRect();
      if (!r.width || !r.height || r.bottom < 0 || r.top > innerHeight) continue;
      if (r.left < b.left - 2 || r.right > b.right + 2) { const k = `${e.tagName}.${String(e.className).slice(0, 24)}`; if (!seen.has(k)) { seen.add(k); res.push(`גלישה מהטור ${sel}: ${k}`); } }
    }
  }
  return res;
}
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  let failed = 0, passed = 0;
  for (const [w, h] of SIZES) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h } }), page = await ctx.newPage();
    for (const p of PATHS) {
      await page.goto(BASE + p, { waitUntil: 'networkidle' }).catch(() => {});
      await page.waitForTimeout(1000);
      const found = await page.evaluate(scan, COLUMNS);
      if (found.length) { failed++; console.log(`נכשל  ${w} ${p}\n  ${found.join('\n  ')}`); } else passed++;
    }
    await ctx.close();
  }
  await browser.close();
  console.log(`חפיפות: עברו ${passed}, נכשלו ${failed}`);
  process.exit(failed ? 1 : 0);
})();
