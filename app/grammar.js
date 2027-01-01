// דף "דקדוק": שבע השאלות שכל מסך עונה עליהן, וההערות של ענת שמהן נגזרו.
// החוקים נקראים מהמקור בכל פתיחה: .claude/skills/anat-design-language/GRAMMAR.md
// ההערות: grammar-data.js. המקרא, הפס והטבלה הם שלושה מבטים על אותן הערות, עם בחירה אחת.
{
const { $, $$, esc, inl, toast, REPO } = CGH;
const SRC = '.claude/skills/anat-design-language/GRAMMAR.md';
const I = (d) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const QI = [
  '<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/>',
  '<circle cx="8" cy="8" r="4.5"/><rect x="13" y="13" width="8" height="8"/>',
  '<path d="M6 4l12 7-5 1.5L11 18z"/>',
  '<circle cx="12" cy="12" r="9"/><path d="M15 9l-2 4-4 2 2-4z"/>',
  '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/>',
  '<rect x="8" y="2" width="8" height="20"/><circle cx="12" cy="7" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="12" cy="17" r="1.4"/>',
  '<circle cx="6" cy="6" r="3"/><circle cx="18" cy="6" r="3"/><circle cx="18" cy="18" r="3"/><path d="M9 6h6M18 9v6M8 8l8 8"/>',
  '<path d="M12 3l9 5-9 5-9-5zM3 13l9 5 9-5"/>'
];
const IC = { prev: '<path d="M9 6l6 6-6 6"/>', next: '<path d="M15 6l-6 6 6 6"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>', src: '<path d="M14 4h6v6M20 4l-9 9M18 14v6H4V6h6"/>' };
const REM = (window.GRAMMAR_REMARKS || []).map((r, i) => ({ i, d: r[0], app: r[1], q: r[2], t: r[3] }));
const fmt = (d) => d.slice(8) + '.' + d.slice(5, 7) + '.' + d.slice(0, 4);
const DEPTHS = [['essence', 'תמצית'], ['summary', 'סיכום'], ['detail', 'פירוט']];
const G = (window.CGHG = { q: 'all', depth: 'summary', row: -1, sort: 'd', dir: -1, find: '', render });
let LAW = null, loading = false, failed = false;

/* ---------- קריאת החוקים מהמקור ---------- */
function parse(md) {
  const out = { q: [], sees: [], over: [] }; let cur = null, sec = '', key = '';
  md.split('\n').forEach((ln) => {
    const h = ln.match(/^## (.+)$/);
    if (h) {
      const m = h[1].match(/^שאלה (\d)\. (.+)$/);
      cur = m ? { n: +m[1], name: m[2], f: {} } : null; if (cur) out.q[cur.n] = cur;
      sec = h[1]; key = ''; return;
    }
    if (cur) {
      const f = ln.match(/^- \*\*(.+?):\*\*\s*(.*)$/);
      if (f) { key = f[1]; cur.f[key] = f[2] ? [f[2]] : []; return; }
      const s = ln.match(/^ {2}- (.+)$/); if (s && key) cur.f[key].push(s[1]);
      return;
    }
    const t = ln.trim(); if (!t) return;
    if (sec === 'מה ענת רואה') out.sees.push(t);
    if (sec === 'שני חוקים שמעל השאלות') { const n = t.match(/^\d\. (.+)$/); if (n) out.over.push(n[1]); }
  });
  return out;
}
async function load() {
  if (LAW || loading) return; loading = true; failed = false;
  const sha = (CGH.state() && CGH.state().sha) || 'main';
  for (const ref of [sha, 'main']) {
    try { const r = await fetch(`https://raw.githubusercontent.com/${REPO}/${ref}/${SRC}`); if (r.ok) { LAW = parse(await r.text()); break; } } catch (e) { /* ננסה את main */ }
  }
  loading = false; failed = !LAW; if (G.on) render('grammar');
}

/* ---------- חישובים: כל מספר בדף נגזר מההערות ---------- */
const count = (q) => REM.filter((r) => r.q === q).length;
const firstOf = (q) => REM.filter((r) => r.q === q).sort((a, b) => a.d.localeCompare(b.d) || a.i - b.i)[0];
const weekOf = (d) => Math.floor((Date.parse(d) - Date.parse('2026-11-01')) / 6048e5);
const WEEKS = weekOf('2027-01-01') + 1;
const top = () => [1, 2, 3, 4, 5, 6, 7].map((q) => [q, count(q)]).sort((a, b) => b[1] - a[1])[0];
const byCode = (q) => LAW && LAW.q[q] && /^בקוד/.test((LAW.q[q].f['בדיקה'] || [''])[0]);
const qName = (q) => (q === 0 ? 'פחות, ומנומק' : LAW && LAW.q[q] ? LAW.q[q].name : 'שאלה ' + q);
function visible() {
  const f = G.find.trim();
  return REM.filter((r) => (G.q === 'all' || r.q === +G.q) && (!f || (r.t + ' ' + r.app).includes(f)));
}

/* ---------- המקרא: שורת כפתורים שחותכת את הפס ואת הטבלה ---------- */
function legend() {
  const b = (q, label, n) => `<button type="button" class="chip grq${q === 'all' ? ' all' : ''}" data-grq="${q}" style="--q:var(--q${q === 'all' ? 0 : q})" aria-pressed="${String(G.q) === String(q)}" title="${esc(label)}: ${n} הערות">${I(QI[q === 'all' ? 0 : q])}<span>${esc(label)}</span><b class="n">${n}</b></button>`;
  $('#grLeg').innerHTML = b('all', 'הכול', REM.length) + [1, 2, 3, 4, 5, 6, 7].map((q) => b(q, qName(q), count(q))).join('');
}

/* ---------- הפס: כל הערה היא ריבוע, שאלה בכל שורה, שבוע בכל טור ---------- */
function strip() {
  const rows = [1, 2, 3, 4, 5, 6, 7, 0], S = 15, GAP = 3, RH = 34, LEFT = 48, RIGHT = 190, TOP = 34;
  const per = Array.from({ length: WEEKS }, (_, w) => Math.max(2, ...rows.map((q) => REM.filter((r) => r.q === q && weekOf(r.d) === w).length)));
  const colW = per.map((n) => n * (S + GAP) + 10); const X = []; let acc = 0; colW.forEach((w, i) => { X[i] = acc; acc += w; });
  const W = LEFT + acc + RIGHT, H = TOP + rows.length * RH + 8, vis = new Set(visible().map((r) => r.i));
  const xr = (w) => W - RIGHT - X[w] - colW[w]; // מימין לשמאל: השבוע הראשון מימין
  let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="פס החזרה: כל הערה היא ריבוע, לפי שאלה ושבוע">`;
  const MON = { '11': 'נובמבר', '12': 'דצמבר', '01': 'ינואר' }; let last = '';
  for (let w = 0; w < WEEKS; w++) {
    const day = new Date(Date.parse('2026-11-01') + w * 6048e5).toISOString().slice(0, 10), m = day.slice(5, 7);
    s += `<line x1="${xr(w) + colW[w]}" y1="${TOP - 6}" x2="${xr(w) + colW[w]}" y2="${H - 8}" class="gwk"/>`;
    if (m !== last) { s += `<text x="${xr(w) + colW[w] - 4}" y="12" class="gmon">${MON[m]} ${day.slice(0, 4)}</text>`; last = m; }
    s += `<text x="${xr(w) + colW[w] - 4}" y="26" class="gday">${day.slice(8)}.${m}</text>`;
  }
  rows.forEach((q, ri) => {
    const y = TOP + ri * RH, on = G.q === 'all' || +G.q === q, first = firstOf(q);
    s += `<g class="grow${on ? '' : ' dim'}" style="--q:var(--q${q})"><line x1="${LEFT}" y1="${y + RH - 4}" x2="${W - RIGHT}" y2="${y + RH - 4}" class="gbase"/>`;
    s += `<g class="glab" data-grq="${q === 0 ? 'all' : q}" role="button" tabindex="0" aria-label="${esc(qName(q))}"><rect x="${W - RIGHT + 6}" y="${y + 2}" width="${RIGHT - 8}" height="${RH - 8}" class="ghit"/><text x="${W - 8}" y="${y + 20}">${esc(qName(q))}</text></g>`;
    s += `<text x="${LEFT - 8}" y="${y + 21}" class="gnum">${count(q)}</text>`;
    if (q) s += `<circle cx="10" cy="${y + 15}" r="4.5" class="${byCode(q) ? 'gok' : 'geye'}"><title>${byCode(q) ? 'נבדק בקוד לפני כל מסירה' : 'נבדק בעין בלבד'}</title></circle>`;
    for (let w = 0; w < WEEKS; w++) {
      REM.filter((r) => r.q === q && weekOf(r.d) === w).forEach((r, k) => {
        const x = xr(w) + colW[w] - 6 - (k + 1) * (S + GAP) + GAP;
        s += `<rect x="${x}" y="${y + 6}" width="${S}" height="${S}" class="gsq${r === first ? ' first' : ''}${G.row === r.i ? ' sel' : ''}${vis.has(r.i) ? '' : ' off'}" data-gri="${r.i}" role="button" tabindex="0"><title>${fmt(r.d)} · ${esc(r.app)}: ${esc(r.t)}</title></rect>`;
      });
    }
    s += '</g>';
  });
  $('#grStrip').innerHTML = s + '</svg>';
  const [tq, tn] = top(), wk = new Set(REM.filter((r) => r.q === tq).map((r) => weekOf(r.d))).size;
  $('#grIns').innerHTML = G.q === 'all'
    ? `הכי הרבה חזרה השאלה <b>${esc(qName(tq))}</b>: <b class="n">${tn}</b> הערות, ב-<b class="n">${wk}</b> מתוך <b class="n">${WEEKS}</b> שבועות`
    : `<b>${esc(qName(+G.q))}</b>: <b class="n">${count(+G.q)}</b> הערות, ו-<b class="n">${Math.max(0, count(+G.q) - 1)}</b> מהן אחרי שכבר נאמרה פעם אחת`;
}

/* ---------- הכרטיס: חוק אחד, בשלוש רמות עומק ---------- */
const SPEC = {
  1: `<span class="chip" style="color:var(--q1)">${I(QI[4])}<span>חיפוש</span></span><span class="chip" style="color:var(--q3)">${I(QI[3])}<span>ניווט</span></span><span class="chip" style="color:var(--q6)">${I(QI[6])}<span>קשרים</span></span>`,
  2: `<span class="gtxt">טקסט</span><span class="chip">כפתור תוכן</span><span class="gop" title="כפתור תפעול: הדפסה">${I('<path d="M7 8V3h10v5M7 17H4V9h16v8h-3M7 14h10v7H7z"/>')}<span>הדפסה</span></span>`,
  3: `<span class="gstep past">עברתי</span><span class="gstep now">אני כאן</span><span class="gstep nxt">הצעד הבא</span>`,
  4: `<span class="gfind">${I(QI[4])}<span>מילת מפתח</span>${I(IC.x)}</span><span class="gth">עמודה<span class="arr"><i class="up"></i><i class="dn"></i></span></span>`,
  5: `<span class="gval ok"><b class="n">82</b><i>טוב: מעל 70</i></span><span class="gval mid"><b class="n">55</b><i>גבולי: 40 עד 70</i></span><span class="gval bad"><b class="n">21</b><i>רע: מתחת ל-40</i></span>`,
  6: `<span class="src">הדוגמה היא הדף הזה: בחירה במקרא חותכת את הפס ואת הטבלה, וריבוע בפס מדליק את השורה שלו.</span>`,
  7: `<span class="src">הדוגמה היא שלושת הכפתורים שמתחת: תמצית, סיכום, פירוט.</span>`
};
function card() {
  if (!LAW) { $('#grCard').innerHTML = `<div class="empty">${failed ? 'החוקים לא נטענו מהמקור. <button type="button" class="btn pri" data-grretry>לנסות שוב</button>' : 'טוען את החוקים מהמקור'}</div>`; return; }
  const dp = `<div class="rail grdepth" role="group" aria-label="כמה עמוק">${DEPTHS.map(([k, l]) => `<button type="button" class="chip" data-grd="${k}" aria-pressed="${G.depth === k}">${l}</button>`).join('')}</div>`;
  const lvl = DEPTHS.findIndex((d) => d[0] === G.depth);
  if (G.q === 'all') {
    $('#grCard').innerHTML = `<span class="lbl">שני חוקים שמעל השאלות</span><h2>ערוץ אחד לכל שאלה</h2>
      <p class="ins"><mark>הערה חוזרת כשערוץ אחד עונה על שתי שאלות</mark></p>${dp}
      ${lvl >= 1 ? `<ol class="grover">${LAW.over.map((t) => `<li>${inl(t)}</li>`).join('')}</ol>` : ''}
      ${lvl >= 2 ? `<span class="lbl">מה ענת רואה</span><div class="grsee">${LAW.sees.map((t) => `<p>${inl(t)}</p>`).join('')}</div>` : ''}
      <p class="gnext"><button type="button" class="btn pri" data-grq="${top()[0]}">לשאלה שחזרה הכי הרבה${I(IC.next)}</button></p>`;
    return;
  }
  const q = +G.q, L = LAW.q[q], f = L.f, one = (k) => (f[k] || [''])[0], code = byCode(q), eye = /בעין/.test(one('בדיקה'));
  $('#grCard').innerHTML = `<div class="grhead" style="--q:var(--q${q})">
      <span class="lbl">שאלה <b class="n">${q}</b> מתוך <b class="n">7</b></span>
      <span class="grnav"><button type="button" class="gop nav" data-grq="${q > 1 ? q - 1 : 7}" title="השאלה הקודמת">${I(IC.prev)}</button><button type="button" class="gop nav" data-grq="${q < 7 ? q + 1 : 1}" title="השאלה הבאה">${I(IC.next)}</button></span>
    </div>
    <h2 style="color:var(--q${q})">${I(QI[q])}${esc(L.name)}</h2>
    <p class="ins"><mark>${inl(one('תמצית'))}</mark></p>
    <p class="grch"><span class="lbl">הערוץ</span>${inl(one('ערוץ'))}</p>
    <div class="grspec" aria-label="דוגמה חיה">${SPEC[q]}</div>
    <div class="grstat"><span class="gst ${code ? 'ok' : 'mid'}"><i></i>${code ? 'נבדק בקוד לפני כל מסירה' : 'נבדק בעין בלבד'}${code && eye ? ', וחלקו בעין' : ''}</span><span class="gst"><b class="n">${count(q)}</b> הערות, הראשונה ב-<b class="n">${fmt(firstOf(q).d)}</b></span></div>
    ${dp}
    ${lvl >= 1 ? `<ul class="grsum">${(f['סיכום'] || []).map((t) => `<li>${inl(t)}</li>`).join('')}</ul>` : ''}
    ${lvl >= 2 ? `<dl class="grdet"><dt>למה</dt><dd>${inl(one('למה'))}</dd><dt class="bad">אסור</dt><dd>${inl(one('אסור'))}</dd><dt>איך נבדק</dt><dd>${inl(one('בדיקה'))}</dd><dt>נגזר מ</dt><dd class="src">${inl(one('נגזר מ'))}</dd></dl>` : ''}`;
}

/* ---------- הטבלה: כל ההערות, ממוינות בלחיצה על כותרת ---------- */
const COLS = [['d', 'תאריך'], ['app', 'אפליקציה'], ['q', 'השאלה'], ['t', 'ההערה']];
function table() {
  const rows = visible().sort((a, b) => { const k = G.sort, v = k === 'q' ? a.q - b.q : String(a[k]).localeCompare(String(b[k]), 'he'); return (v || a.i - b.i) * G.dir; });
  const lab = COLS.find((c) => c[0] === G.sort)[1], how = G.sort === 'd' ? (G.dir < 0 ? 'מהחדש לישן' : 'מהישן לחדש') : G.sort === 'q' ? (G.dir > 0 ? 'מהראשונה לאחרונה' : 'מהאחרונה לראשונה') : (G.dir > 0 ? 'מא׳ עד ת׳' : 'מת׳ עד א׳');
  $('#grSort').innerHTML = `ממוין לפי <b>${lab}</b>, ${how} · <b class="n">${rows.length}</b> מתוך <b class="n">${REM.length}</b> הערות${G.q !== 'all' || G.find ? ' · <button type="button" class="gop nav" data-grreset>' + I(IC.x) + '<span>איפוס</span></button>' : ''}`;
  $('#grTb').innerHTML = rows.length ? `<table class="sort"><thead><tr>${COLS.map(([k, l]) => `<th scope="col" aria-sort="${G.sort === k ? (G.dir > 0 ? 'ascending' : 'descending') : 'none'}"><button type="button" data-grs="${k}" title="מיון לפי ${l}">${l}<span class="arr"><i class="up"></i><i class="dn"></i></span></button></th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr data-gri="${r.i}" class="${G.row === r.i ? 'sel' : ''}" style="--q:var(--q${r.q})"><td class="d n">${fmt(r.d)}</td><td>${esc(r.app)}</td><td class="gq">${I(QI[r.q])}<span>${esc(qName(r.q))}</span></td><td class="gt">${mark(r.t)}</td></tr>`).join('')}</tbody></table>`
    : `<div class="empty">אין הערה עם "${esc(G.find)}" ${G.q === 'all' ? '' : 'בשאלה הזו'}. <button type="button" class="btn pri" data-grreset>להציג את כל ההערות</button></div>`;
}
function mark(t) { const f = G.find.trim(); if (!f) return esc(t); return esc(t).split(esc(f)).join(`<mark>${esc(f)}</mark>`); }

/* ---------- בחירה אחת לכל המבטים ---------- */
function url() { history.replaceState(null, '', G.q === 'all' ? '#grammar' : '#grammar-' + G.q); }
function pick(q) { G.q = String(q) === 'all' ? 'all' : +q; G.row = -1; url(); draw(); }
function pickRow(i, from) {
  const r = REM[i]; if (!r) return; G.q = r.q === 0 ? 'all' : r.q; G.row = i; if (G.find && !(r.t + ' ' + r.app).includes(G.find)) { G.find = ''; $('#grQ').value = ''; }
  url(); draw();
  if (from === 'strip') { const tr = $(`#grTb tr[data-gri="${i}"]`); tr && tr.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); }
}
function draw() {
  const [tq] = top(), apps = new Set(REM.map((r) => r.app)).size;
  $('#grTitle').innerHTML = `<b class="n">${REM.length}</b> הערות חוזרות אל <b class="n">7</b> שאלות`;
  $('#grSub').innerHTML = `מ-<b class="n">${apps}</b> אפליקציות ושיחות, מ-<b class="n">${fmt(REM[0].d)}</b> עד <b class="n">${fmt(REM[REM.length - 1].d)}</b>. השאלה שחזרה הכי הרבה היא לא על כפתורים: <b>${esc(qName(tq))}</b>`;
  legend(); strip(); card(); table();
}
function render(route) { G.on = route === 'grammar'; if (!G.on) return; draw(); load(); }

document.addEventListener('click', (e) => {
  if (!G.on) return; const t = e.target;
  const q = t.closest('[data-grq]'); if (q) { const v = q.dataset.grq; pick(String(G.q) === v && v !== 'all' && q.closest('#grLeg,.glab') ? 'all' : v); if (q.closest('.gnext')) $('#grCard').scrollIntoView({ block: 'nearest' }); return; }
  const d = t.closest('[data-grd]'); if (d) { G.depth = d.dataset.grd; card(); return; }
  const s = t.closest('[data-grs]'); if (s) { const k = s.dataset.grs; if (G.sort === k) G.dir = -G.dir; else { G.sort = k; G.dir = k === 'd' ? -1 : 1; } table(); return; }
  const sq = t.closest('.gsq'); if (sq) { pickRow(+sq.dataset.gri, 'strip'); return; }
  const tr = t.closest('#grTb tr[data-gri]'); if (tr) { pickRow(+tr.dataset.gri, 'table'); return; }
  if (t.closest('[data-grreset]')) { G.find = ''; $('#grQ').value = ''; pick('all'); return; }
  if (t.closest('[data-grretry]')) { load(); card(); return; }
  if (t.closest('#grQx')) { G.find = ''; $('#grQ').value = ''; G.row = -1; strip(); table(); $('#grQ').focus(); return; }
  const m = t.closest('#grMic'); if (m) {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition; if (!SR) { toast('ההקלטה לא זמינה בדפדפן הזה. אפשר להכתיב מהמקלדת של המכשיר'); return; }
    if (m._rec) { m._rec.stop(); return; }
    const rec = new SR(); rec.lang = 'he-IL'; rec.onresult = (ev) => { $('#grQ').value = G.find = ev.results[0][0].transcript.replace(/[.?!]$/, ''); G.row = -1; strip(); table(); };
    rec.onend = () => { m._rec = null; m.setAttribute('aria-pressed', 'false'); }; rec.onerror = () => toast('ההקלטה לא הצליחה'); m._rec = rec; m.setAttribute('aria-pressed', 'true'); rec.start();
  }
});
document.addEventListener('input', (e) => { if (e.target.id === 'grQ') { G.find = e.target.value; G.row = -1; strip(); table(); } });
document.addEventListener('keydown', (e) => {
  if (!G.on) return; const t = e.target.closest && e.target.closest('.gsq,.glab');
  if (t && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); t.dispatchEvent(new MouseEvent('click', { bubbles: true })); }
});
// הניתוב הראשון רץ לפני שהקובץ הזה נטען, ולכן קוראים כאן את הכתובת פעם אחת.
const h0 = location.hash.slice(1);
if (h0.startsWith('grammar')) { const n = +h0.slice(8); if (n >= 1 && n <= 7) G.q = n; render('grammar'); }
}
