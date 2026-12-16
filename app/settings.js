// הגדרות: נושא שנמצא בחיפוש הוא גם מה שמשנים. הסרגל הראשי, הכפתורים שבתוך הלוגו, ושיחת הפיתוח של הריפו.
// נשמר בענן מיד (cgh_settings, דרך הפונקציה cgh_setting_set שבודקת כל שדה), והעותק במכשיר רק מציג מיד.
{
const { $, $$, esc, toast, SB, SBH, REPO, micBtn } = CGH;
const I = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const IC = {
  bar: '<rect x="3" y="4" width="18" height="16"/><path d="M3 9h18M7 6.5h4"/>',
  menu: '<rect x="4" y="4" width="16" height="16"/><path d="M8 9h8M8 12h8M8 15h5"/>',
  chat: '<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9h8M8 12h5"/>',
  up: '<path d="M6 15l6-6 6 6"/>', down: '<path d="M6 9l6 6 6-6"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>',
  eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>', off: '<path d="M3 3l18 18M10.6 5.2A10 10 0 0 1 12 5c6 0 10 7 10 7a17 17 0 0 1-3.2 3.9M6.3 6.3A17 17 0 0 0 2 12s4 7 10 7a10 10 0 0 0 4-.8"/>',
  open: '<path d="M14 4h6v6M20 4l-9 9M18 14v6H4V6h6"/>'
};
const SETS = [
  { id: 'bar', title: 'הסרגל הראשי', sub: 'אילו לשוניות מוצגות, ובאיזה סדר', word: 'סרגל', kw: ['סרגל ראשי', 'סרגל עליון', 'סרגל', 'ניווט', 'לשוניות', 'לשונית', 'תאריך העדכון', 'הגדרות'] },
  { id: 'menu', title: 'הכפתורים שבתוך הלוגו', sub: 'מה מוצג בתפריט A&I, וקישורים משלך', word: 'לוגו', kw: ['סרגל ראשי', 'סרגל', 'לוגו', 'כפתור הלוגו', 'כפתורים', 'תפריט', 'A&I', 'קישור', 'הגדרות'] },
  { id: 'chat', title: 'שיחת הפיתוח של הריפו', sub: 'לאן מוביל "שיחת הפיתוח" שבלוגו', word: 'שיחת הפיתוח', kw: ['שיחת הפיתוח', 'שיחה', 'פיתוח', 'ריפו', 'Claude', 'קישור', 'פרויקט המחקר', 'לוגו', 'הגדרות'] }
];
const BUILT = [['העתקת קישור', 'קישור למצב הנוכחי'], ['פתיחה בטלפון', 'קוד QR לעמוד הזה'], ['מדריך חי', 'מקליטים לחיצות ומשתפים קישור'], ['סרטון הדגמה', 'אורך ומהירות'], ['שיחת הפיתוח', 'השיחה של הריפו הזה'], ['פרויקט המחקר', 'מוצג כשיש לו קישור'], ['התקנת האפליקציה', 'דרך Chrome']];
const OWN = 'הגדרות הסרגל והלוגו';
const DEF = { menu: { hide: [], links: [], chat: '', research: '' }, bar: { hide: [], order: [], pulse: true } };
let CFG = JSON.parse(JSON.stringify(DEF)), APP = [], cur = 'bar';
try { const c = JSON.parse(localStorage.getItem('cgh-cfg') || 'null'); if (c) CFG = merge(c); } catch (e) { /* */ }
function merge(c) { return { menu: { ...DEF.menu, ...(c.menu || {}) }, bar: { ...DEF.bar, ...(c.bar || {}) } }; }
const okUrl = (u) => /^https:\/\/[^\s<>"]+$/.test(u);
const TABS = $$('.nav a').map((a) => ({ id: a.getAttribute('href').slice(1), el: a, name: a.querySelector('span').textContent, svg: a.querySelector('svg').innerHTML }));
function tabsInOrder() { const o = CFG.bar.order.filter((id) => TABS.some((t) => t.id === id)); return [...o, ...TABS.map((t) => t.id).filter((id) => !o.includes(id))].map((id) => TABS.find((t) => t.id === id)); }

/* ---------- מחילים על הסרגל ועל הלוגו שבראש הדף ---------- */
function apply() {
  const nav = $('.nav');
  tabsInOrder().forEach((t) => { nav.append(t.el); t.el.hidden = CFG.bar.hide.includes(t.id); });
  $('#pulse').hidden = CFG.bar.pulse === false;
  const menu = $('ai-menu'); if (!menu) return;
  const set = (a, v) => (v ? menu.setAttribute(a, v) : menu.removeAttribute(a));
  set('chat', okUrl(CFG.menu.chat) ? CFG.menu.chat : 'https://claude.ai/code');
  set('research', okUrl(CFG.menu.research) ? CFG.menu.research : '');
  if (menu.shadowRoot) { CGH.setMenu(); watchPanel(menu); }
}
// הכפתורים הקבועים של הרכיב המשותף מוסתרים כאן, באפליקציה הזו בלבד, בלי לשנות את הרכיב עצמו
function watchPanel(menu) {
  const p = menu.shadowRoot.querySelector('.panel'); if (!p) return;
  const prune = () => p.querySelectorAll('.item').forEach((el) => { const s = el.querySelector('span'); el.style.display = s && CFG.menu.hide.includes(s.textContent) ? 'none' : ''; });
  if (!p._cgh) { p._cgh = new MutationObserver(prune); p._cgh.observe(p, { childList: true, subtree: true }); }
  prune();
}
function menuItems(base) {
  APP = base.map((b) => b.label);
  return [...base, { label: OWN, onSelect: () => { location.hash = 'set-menu'; } }, ...CFG.menu.links.filter((l) => okUrl(l.url)).map((l) => ({ label: l.label, href: l.url }))];
}

/* ---------- שמירה: ענן מיד, ועותק במכשיר ---------- */
async function save(key, quiet) {
  try { localStorage.setItem('cgh-cfg', JSON.stringify(CFG)); } catch (e) { /* */ }
  apply(); draw();
  try {
    const r = await fetch(`${SB}/rest/v1/rpc/cgh_setting_set`, { method: 'POST', headers: SBH, body: JSON.stringify({ p_key: key, p_value: CFG[key] }) });
    if (!r.ok) { let m = 'השמירה בענן נכשלה'; try { m = (await r.json()).message || m; } catch (e) { /* */ } throw new Error(m); }
    const menu = $('ai-menu'); if (menu) menu.status = 'נשמר';
    if (!quiet) toast('נשמר בענן. חל בכל מכשיר');
  } catch (e) { toast(e.message + '. נשמר במכשיר הזה, וננסה שוב בשינוי הבא'); }
}
async function load() {
  try {
    const r = await fetch(`${SB}/rest/v1/cgh_settings?select=key,value`, { headers: SBH }); if (!r.ok) return;
    const c = {}; (await r.json()).forEach((x) => { c[x.key] = x.value; });
    CFG = merge(c); try { localStorage.setItem('cgh-cfg', JSON.stringify(CFG)); } catch (e) { /* */ }
    apply(); draw();
  } catch (e) { /* offline: העותק במכשיר */ }
}

/* ---------- חיפוש: הגדרה לפני שורה ---------- */
function search(q) {
  q = q.trim(); if (q.length < 2) return [];
  return SETS.filter((s) => s.title.includes(q) || s.kw.some((k) => k.includes(q) || (k.length > 3 && q.includes(k)))).map((s) => ({ set: s.id, title: s.title, sub: s.sub }));
}

/* ---------- הדף ---------- */
const tog = (attr, on, title) => `<button type="button" class="chip stog" ${attr} aria-pressed="${on}" title="${on ? 'מוצג. לחיצה מסתירה' : 'מוסתר. לחיצה מציגה'}: ${esc(title)}">${I(on ? IC.eye : IC.off)}<span>${on ? 'מוצג' : 'מוסתר'}</span></button>`;
const icb = (attr, icon, title, dis) => `<button type="button" class="chip sic" ${attr} title="${title}" aria-label="${title}" ${dis ? 'disabled' : ''}>${I(IC[icon])}</button>`;
function draw() {
  if (document.body.dataset.route !== 'settings') return;
  if (window.CGHSET && SETS.some((s) => s.id === window.CGHSET)) cur = window.CGHSET;
  const S = SETS.find((s) => s.id === cur);
  $('#setTitle').textContent = `משנים במקום שמחפשים: ${S.title}`;
  $('#setList').innerHTML = `<span class="lbl">נושאים שאפשר לשנות</span>` + SETS.map((s) => `<a class="srow" href="#set-${s.id}" ${s.id === cur ? 'aria-current="true"' : ''}>${I(IC[s.id])}<span><b>${s.title}</b><small>${s.sub}</small></span></a>`).join('');
  const rules = CGH.state().docs['CLAUDE.md'] ? CGH.searchAll(S.word).filter((r) => !r.set) : [];
  draw.rules = rules.slice(0, 6);
  $('#setRules').innerHTML = rules.length ? `<span class="lbl">הכללים של הנושא · ${rules.length} שורות עם "${esc(S.word)}"</span>` + draw.rules.map((r, i) => `<button type="button" class="srule" data-srule="${i}"><small>${esc(r.grp)} · ${esc(r.place)}</small>${esc(r.text.replace(/\*\*|==|`/g, '').slice(0, 110))}${r.text.length > 110 ? '…' : ''}</button>`).join('') + `<p class="note">לחיצה על כלל פותחת אותו בדף הכללים, ושם משנים את הנוסח.</p>` : '';
  $('#setMain').innerHTML = cur === 'bar' ? barHtml() : cur === 'menu' ? menuHtml() : chatHtml();
}
function barHtml() {
  const T = tabsInOrder(), shown = T.filter((t) => !CFG.bar.hide.includes(t.id)).length;
  return `<h2>${shown} לשוניות מוצגות מתוך ${T.length}</h2><p class="note">הסרגל שבראש הדף הוא התצוגה: כל שינוי נראה בו מיד. החיפוש והלוגו תמיד נשארים, כדי שתמיד תהיה דרך חזרה לכאן.</p>
  <div class="slist">${T.map((t, i) => { const on = !CFG.bar.hide.includes(t.id); return `<div class="sitem ${on ? '' : 'off'}"><span class="sico" style="--page:var(--p-${t.id})"><svg viewBox="0 0 24 24" aria-hidden="true">${t.svg}</svg></span><b>${esc(t.name)}</b><span class="sact">${icb(`data-mv="${t.id}:-1"`, 'up', 'מוקדם יותר בסרגל', i === 0)}${icb(`data-mv="${t.id}:1"`, 'down', 'מאוחר יותר בסרגל', i === T.length - 1)}${tog(`data-tab="${t.id}"`, on, t.name)}</span></div>`; }).join('')}
  <div class="sitem ${CFG.bar.pulse === false ? 'off' : ''}"><span class="sico"><span class="pulse"><i></i></span></span><b>מתי נקרא המקור</b><span class="sact">${tog('data-pulse', CFG.bar.pulse !== false, 'מתי נקרא המקור')}</span></div></div>
  <div class="srowb"><button type="button" class="btn" data-reset="bar">חזרה לסרגל המקורי</button></div>`;
}
function menuHtml() {
  const row = (label, hint, fixed, x) => { const on = !CFG.menu.hide.includes(label); return `<div class="sitem ${on ? '' : 'off'}"><b>${esc(label)}</b><small>${esc(hint)}</small><span class="sact">${x != null ? icb(`data-rmlink="${x}"`, 'x', 'הסרת הקישור') : fixed ? '<span class="note">קבוע</span>' : tog(`data-mi="${esc(label)}"`, on, label)}</span></div>`; };
  const L = CFG.menu.links;
  return `<h2>${APP.length + 1 + L.length + BUILT.length - CFG.menu.hide.length} כפתורים בתוך הלוגו</h2><p class="note">כפתור שמוסתר נעלם מהתפריט ולא נמחק. אפשר להחזיר אותו בכל רגע.</p>
  <div class="srowb"><button type="button" class="btn pri" data-openmenu>פתיחת הלוגו לבדיקה</button></div>
  <span class="lbl">עריכת האפליקציה</span><div class="slist">${APP.map((l) => row(l, 'פעולה של האפליקציה הזו')).join('')}${row(OWN, 'הדרך חזרה לדף הזה', true)}${L.map((l, i) => row(l.label, l.url.replace(/^https:\/\//, '').slice(0, 46), false, i)).join('')}</div>
  <div class="addbox slink"><span class="lbl">קישור חדש בתוך הלוגו</span><div class="sfields"><input type="text" id="lkName" maxlength="40" placeholder="שם הכפתור" aria-label="שם הכפתור">${micBtn()}<input type="url" id="lkUrl" dir="ltr" placeholder="https://" aria-label="כתובת הקישור"><button type="button" class="btn pri" data-addlink>הוספה</button></div></div>
  <span class="lbl">שיתוף ופיתוח · כפתורים קבועים בכל האפליקציות</span><div class="slist">${BUILT.map(([l, h]) => row(l, l === 'שיחת הפיתוח' ? (okUrl(CFG.menu.chat) ? 'השיחה של הריפו הזה' : 'עוד אין קישור לשיחה של הריפו') : h)).join('')}</div>
  <p class="note">"סרטון הדגמה" ו"התקנת האפליקציה" מופיעים רק כשיש סרטון, וכשהדפדפן מאפשר התקנה. את היעד של "שיחת הפיתוח" קובעים ב<a href="#set-chat">שיחת הפיתוח של הריפו</a>.</p>
  <div class="srowb"><button type="button" class="btn" data-reset="menu">הצגת כל הכפתורים</button></div>`;
}
function chatHtml() {
  const c = CFG.menu.chat, has = okUrl(c);
  return `<h2>${has ? 'הלוגו מוביל לשיחה של הריפו הזה' : 'עוד אין קישור לשיחה של הריפו הזה'}</h2>
  <div class="skv"><div><span class="lbl">האפליקציה</span><b>האפיון כממשק</b></div><div><span class="lbl">הריפו</span><b dir="ltr">${esc(REPO)}</b><small>תיקיית app/</small></div><div><span class="lbl">מצב</span><b class="${has ? 'sgood' : 'swarn'}">${has ? 'מחובר' : 'לא מחובר'}</b></div></div>
  <div class="addbox"><span class="lbl">קישור לשיחת הפיתוח של הריפו</span><div class="sfields"><input type="url" id="chUrl" dir="ltr" value="${esc(c)}" placeholder="https://claude.ai/code/session_..." aria-label="קישור לשיחת הפיתוח"><button type="button" class="btn pri" data-savechat>שמירה</button>${has ? `<a class="btn" href="${esc(c)}" target="_blank" rel="noopener">${I(IC.open)} פתיחת השיחה</a>` : ''}</div><p class="note">איך מוצאים את הקישור: פותחים את השיחה ב-claude.ai/code, מעתיקים את הכתובת משורת הכתובת של הדפדפן, ומדביקים כאן. מאותו רגע "שיחת הפיתוח" שבלוגו פותחת אותה.</p></div>
  <div class="addbox"><span class="lbl">קישור לפרויקט המחקר (לא חובה)</span><div class="sfields"><input type="url" id="rsUrl" dir="ltr" value="${esc(CFG.menu.research)}" placeholder="https://claude.ai/project/..." aria-label="קישור לפרויקט המחקר"><button type="button" class="btn" data-saveres>שמירה</button></div></div>
  <div class="addbox"><span class="lbl">שיחה חדשה על אותו ריפו</span><p>אין קישור רשמי שפותח שיחה חדשה עם ריפו שנבחר מראש (נבדק מול התיעוד ב-07.12.2026). לכן הכפתור מעתיק שורת פתיחה עם שם הריפו ופותח שיחה חדשה. שם בוחרים את <b>Claude-GH</b> ומדביקים. אחר כך מדביקים כאן את הקישור של השיחה החדשה.</p><div class="sfields"><button type="button" class="btn" data-newchat>העתקה ופתיחת שיחה חדשה</button><code id="setLine">האפיון כממשק: המשך פיתוח. ריפו ${esc(REPO)}, תיקיית app/. כתובת חיה: https://haifyun-kememshak.vercel.app</code></div></div>`;
}

document.addEventListener('click', (e) => {
  const q = (s) => e.target.closest(s); let b;
  if ((b = q('[data-srule]'))) { CGH.goRule(draw.rules[+b.dataset.srule]); return; }
  if (!q('#v-settings')) return;
  if ((b = q('[data-tab]'))) { const id = b.dataset.tab, h = CFG.bar.hide; if (h.includes(id)) CFG.bar.hide = h.filter((x) => x !== id); else { if (TABS.length - h.length <= 1) { toast('לשונית אחת לפחות נשארת בסרגל'); return; } h.push(id); } save('bar'); }
  else if ((b = q('[data-mv]'))) { const [id, d] = b.dataset.mv.split(':'), o = tabsInOrder().map((t) => t.id), i = o.indexOf(id), j = i + +d; if (j < 0 || j >= o.length) return; [o[i], o[j]] = [o[j], o[i]]; CFG.bar.order = o; save('bar', true); }
  else if (q('[data-pulse]')) { CFG.bar.pulse = CFG.bar.pulse === false; save('bar'); }
  else if ((b = q('[data-mi]'))) { const l = b.dataset.mi, h = CFG.menu.hide; CFG.menu.hide = h.includes(l) ? h.filter((x) => x !== l) : [...h, l]; save('menu'); }
  else if ((b = q('[data-rmlink]'))) { CFG.menu.links.splice(+b.dataset.rmlink, 1); save('menu'); }
  else if (q('[data-addlink]')) { const n = $('#lkName').value.trim(), u = $('#lkUrl').value.trim(); if (!n) { toast('חסר שם לכפתור'); $('#lkName').focus(); return; } if (!okUrl(u)) { toast('הכתובת צריכה להתחיל ב-https://'); $('#lkUrl').focus(); return; } if (CFG.menu.links.length >= 12) { toast('עד 12 קישורים בלוגו'); return; } CFG.menu.links.push({ label: n.slice(0, 40), url: u }); save('menu'); }
  else if (q('[data-savechat]')) { const u = $('#chUrl').value.trim(); if (u && !okUrl(u)) { toast('הקישור צריך להתחיל ב-https://'); return; } CFG.menu.chat = u; CFG.menu.hide = CFG.menu.hide.filter((x) => x !== 'שיחת הפיתוח'); save('menu'); }
  else if (q('[data-saveres]')) { const u = $('#rsUrl').value.trim(); if (u && !okUrl(u)) { toast('הקישור צריך להתחיל ב-https://'); return; } CFG.menu.research = u; save('menu'); }
  else if ((b = q('[data-reset]'))) { if (b.dataset.reset === 'bar') CFG.bar = { ...DEF.bar, hide: [], order: [] }; else CFG.menu.hide = []; save(b.dataset.reset); }
  else if (q('[data-openmenu]')) { const m = $('ai-menu'); if (m && m.openMenu) setTimeout(() => { m.openMenu(); m.scrollIntoView({ block: 'nearest' }); }, 0); }
  else if (q('[data-newchat]')) { const t = $('#setLine').textContent; (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => toast('שורת הפתיחה הועתקה. מדביקים בשיחה החדשה'), () => toast('ההעתקה נחסמה. מסמנים את השורה ומעתיקים')); window.open('https://claude.ai/code', '_blank', 'noopener'); }
});
document.addEventListener('keydown', (e) => { if (e.key !== 'Enter') return; const map = { lkName: '[data-addlink]', lkUrl: '[data-addlink]', chUrl: '[data-savechat]', rsUrl: '[data-saveres]' }; const s = map[e.target.id]; if (s) { e.preventDefault(); $(s).click(); } });

window.CGHS = { search, menuItems, render: (r) => { if (r === 'settings') draw(); } };
apply();
customElements.whenDefined('ai-menu').then(apply).catch(() => {});
draw();
load();
}
