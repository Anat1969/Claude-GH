#!/usr/bin/env node
// שער דקדוק הממשק: שבע השאלות שכל מסך עונה עליהן (.claude/skills/anat-design-language/GRAMMAR.md).
// ענת, 01.01.2027: "אני מוצאת את עצמי חוזרת על אותן הערות". 85 הערות חזרו אל שבע שאלות, ולכן הן בדיקה ולא רק שורות.
// שימוש: node tools/ui-gate.cjs <כתובת> [נתיב] [נתיב]      דוגמה: node tools/ui-gate.cjs https://app.vercel.app '#open' '#rules'
// בודק בקוד את מה שאפשר למדוד. מה שנבדק רק בעין (רמזור נכון, קשר בין מבטים) מודפס כרשימה לצילום מסך.
// קוד יציאה 1 כשיש כישלון. UI_GATE_LOCAL=<תיקייה> מגיש קבצים מקומיים במקום raw.githubusercontent (לבדיקה לפני מיזוג).
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const [base, ...routes] = process.argv.slice(2);
if (!base) { console.error('חסרה כתובת. שימוש: node tools/ui-gate.cjs <כתובת> [נתיבים]'); process.exit(2); }
const pages = [base, ...routes.map((r) => (/^https?:/.test(r) ? r : base.replace(/#.*$/, '') + r))];
const LOCAL = process.env.UI_GATE_LOCAL;

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  if (LOCAL) await page.route('**/*', (r) => {
    const u = r.request().url(); if (u.startsWith(new URL(base).origin)) return r.continue();
    const m = u.match(/raw\.githubusercontent\.com\/[^/]+\/[^/]+\/[^/]+\/(.+)$/), f = m && path.join(LOCAL, decodeURIComponent(m[1]));
    return f && fs.existsSync(f) ? r.fulfill({ body: fs.readFileSync(f), contentType: 'text/plain; charset=utf-8' }) : r.abort();
  });
  const fails = [], warns = [], bars = [];
  for (const url of pages) {
    await page.goto(url, { waitUntil: 'load' }).catch(() => {});
    await page.waitForTimeout(1800);
    const r = await page.evaluate(() => {
      const F = [], W = [];
      const vis = (e) => { const b = e.getBoundingClientRect(), s = getComputedStyle(e); return b.width > 4 && b.height > 4 && s.visibility !== 'hidden' && s.display !== 'none' && +s.opacity > 0.05; };
      const rgb = (c) => { const m = (c || '').match(/[\d.]+/g); return m ? { r: +m[0], g: +m[1], b: +m[2], a: m[3] === undefined ? 1 : +m[3] } : { a: 0 }; };
      const name = (e) => (e.textContent.trim() || e.getAttribute('aria-label') || e.title || e.className || e.tagName).toString().replace(/\s+/g, ' ').slice(0, 32);
      const bar = document.querySelector('header, nav, [role=navigation], .top, .topbar');
      const nav = document.querySelector('nav, [role=navigation]');

      // 1. מה זה? אייקון לאפליקציה, ואייקון לכל לשונית
      if (!document.querySelector('link[rel~=icon], link[rel=apple-touch-icon]')) F.push('1 מה זה: אין אייקון לאפליקציה (link rel=icon)');
      if (nav) { const bare = [...nav.querySelectorAll('a')].filter((a) => vis(a) && !a.querySelector('svg, img')); if (bare.length) F.push(`1 מה זה: ${bare.length} לשוניות בלי אייקון: ${bare.slice(0, 3).map(name).join(' | ')}`); }

      // 2. אפשר ללחוץ? צורה ולא מילה. בלי שחור, בלי מסגרת, בלי הזזה בריחוף
      const btns = [...document.querySelectorAll('button, [role=button], a.btn, .btn, .chip')].filter(vis);
      let flat = [], black = [], framed = [];
      btns.forEach((b) => {
        const s = getComputedStyle(b), bg = rgb(s.backgroundColor), txt = b.textContent.trim();
        const hasBg = bg.a > 0.04, hasSh = s.boxShadow !== 'none', hasIcon = !!b.querySelector('svg, img');
        const inHead = b.closest('th'), native = b.closest('ai-menu, app-cover');
        if (native || b instanceof SVGElement) return; // סימן בתוך שרטוט נבדק בעין
        const glyph = txt && !/[\p{L}\p{N}]/u.test(txt); // סימן בודד כמו ✕ הוא אייקון
        if (txt && !glyph && !hasIcon && !hasBg && !hasSh && !inHead && s.textDecorationLine === 'none') flat.push(name(b));
        if (hasBg && bg.r < 14 && bg.g < 14 && bg.b < 14 && bg.a > 0.9) black.push(name(b));
        const bw = parseFloat(s.borderTopWidth), bc = rgb(s.borderTopColor);
        if (bw >= 1 && bc.a > 0.25 && s.borderTopStyle !== 'none' && hasBg) framed.push(name(b));
      });
      if (flat.length) F.push(`2 אפשר ללחוץ: ${flat.length} כפתורים שנראים כמו טקסט (בלי רקע, צל או אייקון): ${flat.slice(0, 4).join(' | ')}`);
      if (black.length) F.push(`2 אפשר ללחוץ: ${black.length} כפתורים בשחור מלא: ${black.slice(0, 4).join(' | ')}`);
      if (framed.length) W.push(`2 אפשר ללחוץ: ${framed.length} כפתורים עם קו מסגרת גלוי: ${framed.slice(0, 4).join(' | ')}`);
      let moved = [], blink = [];
      for (const sh of document.styleSheets) { let rules; try { rules = sh.cssRules; } catch (e) { continue; }
        for (const ru of rules) {
          if (ru.selectorText && /:hover/.test(ru.selectorText) && /translate|(^|[^-])top:|margin-top/.test((ru.style.transform || '') + (ru.style.top ? 'top:' : '') + (ru.style.marginTop ? 'margin-top' : ''))) moved.push(ru.selectorText.slice(0, 40));
          if (ru.selectorText && /btn|chip|button/.test(ru.selectorText) && !/busy|load|spin|wait/.test(ru.selectorText) && /infinite/.test(ru.style.animation || ru.style.animationIterationCount || '')) blink.push(ru.selectorText.slice(0, 40));
        } }
      if (moved.length) F.push(`2 אפשר ללחוץ: ריחוף שמזיז את הרכיב (ריצוד): ${moved.slice(0, 3).join(' | ')}`);
      if (blink.length) F.push(`2 אפשר ללחוץ: כפתור מהבהב בלי הפסקה: ${blink.slice(0, 3).join(' | ')}`);

      // 3. איפה אני, ומה הצעד הבא? מקום אחד מסומן, ובורדו רק על מה שפועלים בו
      if (nav) { const cur = nav.querySelectorAll('[aria-current]').length; if (cur > 1) F.push(`3 איפה אני: ${cur} לשוניות מסומנות כנוכחית`); if (cur === 0) W.push('3 איפה אני: אין לשונית מסומנת (תקין רק בכריכה)'); }
      const isBordo = (c) => c.a > 0.6 && c.r > 95 && c.r < 150 && c.g < 60 && c.b < 70;
      const deco = [...document.querySelectorAll('main *, section *')].filter((e) => vis(e) && e.children.length === 0 && e.textContent.trim().length > 12 && isBordo(rgb(getComputedStyle(e).color)) && !e.closest('a, button, [role=button], label, .lbl, summary, ai-menu'));
      if (deco.length) W.push(`3 הצעד הבא: בורדו על ${deco.length} קטעי טקסט שאינם פעולה: ${deco.slice(0, 2).map(name).join(' | ')}`);

      // 4. איך מגיעים? חיפוש בסרגל, ומיון בכל עמודה
      const inp = bar && [...(bar.closest('header') || bar.parentElement || bar).querySelectorAll('input')].find((i) => /search|חיפוש|חפש/i.test([i.type, i.placeholder, i.getAttribute('aria-label')].join(' ')));
      if (!inp) W.push('4 איך מגיעים: אין חיפוש בסרגל הראשי');
      const ths = [...document.querySelectorAll('table thead th')].filter(vis), dead = ths.filter((t) => t.textContent.trim() && !t.querySelector('button, [role=button], a') && !t.onclick && !t.hasAttribute('aria-sort'));
      if (dead.length) F.push(`4 איך מגיעים: ${dead.length} עמודות בלי מיון: ${dead.slice(0, 4).map(name).join(' | ')}`);

      // 7. למה, וכמה עמוק? כותרת אחת, ושורת "למה" בראש הדף
      const h1 = [...document.querySelectorAll('h1')].filter(vis);
      if (h1.length !== 1) W.push(`7 למה: ${h1.length} כותרות ראשיות גלויות בדף (צריך אחת)`);
      const box = bar ? bar.getBoundingClientRect() : null;
      return { F, W, bar: box ? [Math.round(box.height), Math.round(box.top), bar.querySelectorAll('a').length] : null, n: btns.length };
    });
    r.F.forEach((f) => fails.push(`${url.replace(base, '') || '/'}  ${f}`)); r.W.forEach((w) => warns.push(`${url.replace(base, '') || '/'}  ${w}`));
    bars.push([url, r.bar]);
  }
  // 3. הסרגל הראשי זהה בכל הדפים: אותו גובה, אותו מקום, אותם כפתורים
  const sig = bars.filter((b) => b[1]).map((b) => b[1].join(',')); if (new Set(sig).size > 1) fails.push(`3 איפה אני: הסרגל הראשי משתנה בין דפים (גובה, מקום, מספר כפתורים): ${bars.map((b) => (b[1] || []).join('/')).join('  ')}`);
  await browser.close();
  console.log(`שער דקדוק הממשק: ${pages.length} דפים`);
  fails.forEach((f) => console.log('נכשל  ' + f)); warns.forEach((w) => console.log('לבדוק ' + w));
  console.log('בעין, על צילום מסך: 5 טוב או רע (רמזור עם מספר וטווח, ורק למה שנמדד) · 6 מה קשור למה (בחירה במקרא משנה את כל המבטים) · 7 העיקר בולט והפירוט מתקפל');
  console.log(fails.length ? `נכשל: ${fails.length} כישלונות, ${warns.length} לבדיקה` : `עבר: 0 כישלונות, ${warns.length} לבדיקה`);
  process.exit(fails.length ? 1 : 0);
})();
