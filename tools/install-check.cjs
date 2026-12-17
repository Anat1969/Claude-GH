// בדיקת התקנה: manifest, אייקונים 192/512, תג אייקון, רישום sw, ו-Page.getInstallabilityErrors ריק.
// הרצה: BASE_URL=http://localhost:4173 node tools/install-check.cjs
// נולד אחרי שאפליקציית הנחיות אשדוד יצאה בלי אייקון, למרות שהכלל קיים (17.12.2026).
const { chromium } = require('playwright');
const BASE = process.env.BASE_URL || 'http://localhost:4173';
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const errs = [];
  await page.goto(BASE, { waitUntil: 'networkidle' });
  const href = (sel) => page.evaluate((s) => document.querySelector(s)?.href || null, sel);
  const manifestUrl = await href('link[rel=manifest]');
  const icon = await page.evaluate(() => document.querySelector('link[rel=icon]')?.getAttribute('href'));
  if (!manifestUrl) errs.push('אין link rel=manifest');
  if (!icon || icon === 'data:,') errs.push('אין אייקון בדף (link rel=icon ריק)');
  if (!(await page.evaluate(() => !!document.querySelector('meta[name=theme-color]')))) errs.push('אין theme-color');
  if (manifestUrl) {
    const m = await (await page.request.get(manifestUrl)).json();
    for (const k of ['name', 'short_name', 'start_url', 'display', 'icons']) if (!m[k]) errs.push(`ב-manifest חסר ${k}`);
    if (m.lang !== 'he' || m.dir !== 'rtl') errs.push('manifest: lang/dir צריכים להיות he/rtl');
    const sizes = (m.icons || []).map((i) => i.sizes);
    for (const s of ['192x192', '512x512']) if (!sizes.includes(s)) errs.push(`ב-manifest חסר אייקון ${s}`);
    for (const i of m.icons || []) { const r = await page.request.get(new URL(i.src, manifestUrl).href); if (!r.ok()) errs.push(`האייקון ${i.src} לא נטען`); }
  }
  const reg = await page.evaluate(async () => (await navigator.serviceWorker?.getRegistrations())?.length || 0);
  if (!reg) errs.push('אין service worker רשום');
  const cdp = await page.context().newCDPSession(page);
  const r = await cdp.send('Page.getInstallabilityErrors');
  for (const e of r.installabilityErrors) errs.push(`Chrome: ${e.errorId}`);
  await browser.close();
  console.log(errs.length ? `התקנה נכשלה:\n  ${errs.join('\n  ')}` : 'התקנה: תקין');
  process.exit(errs.length ? 1 : 0);
})();
