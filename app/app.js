// האפיון כממשק: אפליקציה חיה.
// קריאה: בכל פתיחה, מ-Claude-GH עצמו, לפי ה-sha האחרון של main. אין עותק של ההנחיות באפליקציה.
// כתיבה: עריכה נשמרת מיד בתור בענן (cgh_rule_queue), ו-tools/rule-queue.mjs מכניס אותה לריפו כל 10 דקות.
{
const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
const REPO = 'Anat1969/Claude-GH';
const API = `https://api.github.com/repos/${REPO}`;
const RAW = (sha, p) => `https://raw.githubusercontent.com/${REPO}/${sha}/${p}`;
const SB = 'https://ktqmwpbzcnzkhjskqisy.supabase.co';
const SBK = 'sb_publishable_IkreG7naPa1h-d4kGp1gpA_sLU4tg5q';
const SBH = { apikey: SBK, Authorization: `Bearer ${SBK}`, 'Content-Type': 'application/json' };
const RULE_FILES = { 'rules/language.md': 'שפה וטון', 'rules/narrative.md': 'נרטיב ותוכן', 'rules/schemas.md': 'סכמות', 'rules/ux.md': 'חוויית משתמש', 'rules/design.md': 'עיצוב' };
const FALLBACK = ['CLAUDE.md', ...Object.keys(RULE_FILES), ...SK.filter((s) => s.id !== 'anat-standards').map((s) => `.claude/skills/${s.id}/SKILL.md`), 'account-skill/anat-standards/SKILL.md'];
const ic = (p) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// הבלטה אוטומטית: פרמטר בתחילת שורה (עד הנקודתיים) ומספרים מודגשים, ותאריך נשאר שקט.
const emph = (h) => { let skip = 0; return h.split(/(<[^>]+>)/).map((part) => {
  if (part[0] === '<') { if (/^<(code|a|b|mark)\b/.test(part)) skip++; else if (/^<\/(code|a|b|mark)>/.test(part)) skip--; return part; }
  return skip > 0 ? part : part.replace(/(\d{1,2}\.\d{1,2}\.\d{4})|(?<![\w#&;.\/-])(\d+(?:[.,:]\d+)*%?)(?![\w;])/g, (m, date, num) => (date ? `<span class="dt">${date}</span>` : `<b class="num">${num}</b>`));
}).join(''); };
const inl = (s) => emph(esc(s)
  .replace(/`([^`]+)`/g, '<code>$1</code>')
  .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
  .replace(/==(.+?)==/g, '<mark>$1</mark>')
  .replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>')
  .replace(/^([^:<>&]{2,34}):(?=\s)/, (m, a) => (a.trim().split(/\s+/).length <= 4 ? `<b class="prm">${a}:</b>` : m)));
const md = (s) => s.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/==(.+?)==/g, '<mark>$1</mark>');
const ago = (d) => {
  const m = Math.round((Date.now() - new Date(d)) / 60000);
  if (m < 1) return 'עכשיו'; if (m < 60) return `לפני ${m} דק'`;
  const h = Math.round(m / 60); if (h < 24) return `לפני ${h} שע'`;
  const dd = Math.round(h / 24); return dd === 1 ? 'אתמול' : `לפני ${dd} ימים`;
};
const toast = (t) => { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('on'), 2600); };

/* ---------- markdown parsing: every line keeps its raw text, so an edit can find it in the file ---------- */
function parseMd(txt) {
  const out = { front: {}, title: '', sections: [] };
  let lines = txt.replace(/\r/g, '').split('\n');
  if (lines[0] === '---') {
    const end = lines.indexOf('---', 1);
    lines.slice(1, end).forEach((l) => { const m = l.match(/^(\w+):\s*(.*)$/); if (m) out.front[m[1]] = m[2].replace(/^"|"$/g, ''); });
    lines = lines.slice(end + 1);
  }
  let cur = { h: 'פתיח', level: 2, items: [] }; out.sections.push(cur);
  let code = false, table = null;
  for (const raw of lines) {
    if (/^\s*```/.test(raw)) { code = !code; continue; }
    if (code) continue;
    if (/^\s*\|/.test(raw)) {
      if (/^\s*\|[\s:|-]+\|\s*$/.test(raw)) continue;
      const cells = raw.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
      if (!table) { table = { kind: 't', rows: [] }; cur.items.push(table); }
      table.rows.push(cells); continue;
    }
    table = null;
    let m;
    if ((m = raw.match(/^(#{1,4})\s+(.*)$/))) {
      const lv = m[1].length;
      if (lv === 1) { out.title = m[2]; continue; }
      if (lv === 2) { cur = { h: m[2].trim(), level: 2, items: [] }; out.sections.push(cur); continue; }
      cur.items.push({ kind: 'h', text: m[2].trim(), raw }); continue;
    }
    if ((m = raw.match(/^(\s*)([-*]|\d+\.)\s+(.*)$/))) {
      const depth = Math.min(2, Math.floor(m[1].length / 2));
      cur.items.push({ kind: /\d/.test(m[2]) ? 'n' : 'b', n: m[2], text: m[3], raw, depth }); continue;
    }
    if (raw.trim() && !/^\s*>/.test(raw) && !/^---+$/.test(raw.trim())) cur.items.push({ kind: 'p', text: raw.trim(), raw, depth: 0 });
    else if (/^\s*>/.test(raw)) cur.items.push({ kind: 'p', text: raw.replace(/^\s*>\s?/, ''), raw, depth: 0 });
  }
  out.sections = out.sections.filter((s) => s.items.length || s.h !== 'פתיח');
  return out;
}

/* ---------- state ---------- */
let S = { sha: null, commits: [], files: {}, docs: {}, queue: [], fresh: false, at: null };
let NEW = new Set(), RETIRED = [], SEEN = null;
try { SEEN = JSON.parse(localStorage.getItem('cgh-seen') || 'null'); } catch (e) { /* */ }
let route = 'cover', curDoc = null, curSkill = SK[0].id, skView = 'deck', rq = '';

function build() {
  S.docs = {};
  for (const [p, t] of Object.entries(S.files)) S.docs[p] = parseMd(t);
  NEW = new Set();
  if (SEEN && SEEN.files && SEEN.sha !== S.sha) for (const [p, t] of Object.entries(S.files)) {
    const old = new Set((SEEN.files[p] || '').split('\n').map((l) => l.trim()));
    t.split('\n').forEach((l) => { const x = l.trim(); if (x.length > 8 && !old.has(x) && /^([-*]|\d+\.)\s|^[^#|`]/.test(x)) NEW.add(p + '\n' + x); });
  }
}
const isNew = (file, raw) => NEW.has(file + '\n' + String(raw).trim());
function markSeen() { try { if (S.sha && S.fresh) localStorage.setItem('cgh-seen', JSON.stringify({ sha: S.sha, at: new Date().toISOString(), files: S.files })); } catch (e) { /* */ } }
addEventListener('pagehide', markSeen);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') markSeen(); });
const claude = () => S.docs['CLAUDE.md'];
function skillsLive() {
  const list = Object.keys(S.docs).filter((p) => /SKILL\.md$/.test(p)).map((p) => {
    const d = S.docs[p]; const id = p.split('/').slice(-2, -1)[0];
    return { id, path: p, doc: d, cur: SKI[id] };
  });
  const order = SK.map((s) => s.id);
  const seen = new Set();
  return list.sort((a, b) => (a.path.startsWith('.claude') ? -1 : 1) - (b.path.startsWith('.claude') ? -1 : 1))
    .filter((k) => (seen.has(k.id) ? false : seen.add(k.id))).sort((a, b) => (order.indexOf(a.id) + 1 || 99) - (order.indexOf(b.id) + 1 || 99));
}

/* all editable sections, CLAUDE.md first, then shared rules */
function allSections() {
  const out = [];
  const c = claude();
  if (c) c.sections.forEach((s, i) => {
    const m = s.h.match(/^(\d+[אבג]?)\.\s*(.*)$/);
    const n = m ? m[1] : (s.h.startsWith('יומן') ? 'יומן' : s.h.startsWith('למדנו') ? 'למדנו' : '');
    const title = m ? m[2].replace(/\s*\(.*\)\s*$/, '') : s.h;
    const cur = RULES.find((r) => r.n === n);
    out.push({ key: `c${i}`, file: 'CLAUDE.md', grp: 'CLAUDE.md', n, title: cur ? cur.t : title, h: s.h, ins: cur ? cur.i : firstLine(s), items: s.items });
  });
  for (const [p, name] of Object.entries(RULE_FILES)) {
    const d = S.docs[p]; if (!d) continue;
    d.sections.forEach((s, i) => out.push({ key: `${p.split('/')[1].replace('.md', '')}${i}`, file: p, grp: `כללים משותפים: ${name}`, n: '', title: s.h === 'פתיח' ? name : s.h.replace(/\s*\(.*\)\s*$/, ''), h: s.h === 'פתיח' ? '' : s.h, ins: firstLine(s), items: s.items }));
  }
  return out;
}
function firstLine(s) {
  const it = s.items.find((x) => x.text);
  if (!it) return '';
  const b = it.text.match(/\*\*(.+?)\*\*/);
  const t = (b ? b[1] : it.text).replace(/\*\*|==|`/g, '');
  return t.length > 70 ? t.slice(0, 68) + '…' : t;
}
const pendingFor = (file, h) => S.queue.filter((q) => q.status === 'pending' && q.file === file && (q.kind !== 'add' || (q.section || '') === (h || '')));

/* ---------- loading ---------- */
function setPulse(t, ok = true) { $('#pulseT').textContent = t; $('#pulse').classList.toggle('off', !ok); }
async function loadSource() {
  let paths = FALLBACK, sha = 'main', commits = [];
  try {
    const r = await fetch(`${API}/commits?per_page=12`);
    if (!r.ok) throw new Error(r.status);
    commits = await r.json(); sha = commits[0].sha;
    const t = await (await fetch(`${API}/git/trees/${sha}?recursive=1`)).json();
    const ok = /^(CLAUDE\.md|rules\/(language|narrative|schemas|ux|design)\.md|\.claude\/skills\/[a-z0-9-]+\/SKILL\.md|account-skill\/[a-z0-9-]+\/SKILL\.md)$/;
    paths = t.tree.map((x) => x.path).filter((p) => ok.test(p));
  } catch (e) { /* GitHub API limit: read main through raw */ }
  const files = {};
  await Promise.all(paths.map(async (p) => {
    try { const r = await fetch(RAW(sha, p)); if (r.ok) files[p] = await r.text(); } catch (e) { /* skip */ }
  }));
  try { const r = await fetch(RAW(sha, 'docs/retired-rules.json')); if (r.ok) RETIRED = await r.json(); } catch (e) { /* */ }
  if (!files['CLAUDE.md']) throw new Error('no source');
  S = { ...S, sha, commits, files, fresh: true, at: new Date().toISOString() };
  try { localStorage.setItem('cgh-src', JSON.stringify({ sha, commits, files, at: S.at })); } catch (e) { /* full */ }
}
async function loadQueue() {
  try {
    const r = await fetch(`${SB}/rest/v1/cgh_rule_queue?select=*&order=id.desc&limit=40`, { headers: SBH });
    if (r.ok) S.queue = await r.json();
  } catch (e) { /* offline */ }
}
async function refresh(quiet) {
  setPulse('קורא מהמקור…');
  try {
    await Promise.all([loadSource(), loadQueue()]);
    build(); render();
    setPulse(`חי · ${S.commits[0] ? ago(S.commits[0].commit.committer.date) : 'main'}`);
    if (!quiet) toast('נקרא מחדש מ-Claude-GH');
  } catch (e) {
    setPulse('המקור לא זמין, מוצג עותק אחרון', false);
  }
}

/* ---------- writing: the queue ---------- */
async function submit(kind, file, section, oldText, newText) {
  const r = await fetch(`${SB}/rest/v1/rpc/cgh_submit`, { method: 'POST', headers: SBH, body: JSON.stringify({ p_kind: kind, p_file: file, p_section: section || null, p_old: oldText || null, p_new: newText || null }) });
  if (!r.ok) { let m = 'השמירה נכשלה'; try { m = (await r.json()).message || m; } catch (e) { /* */ } throw new Error(m); }
  const menu = $('ai-menu'); if (menu) menu.status = 'נשמר';
  await loadQueue(); render();
  toast('נשמר בענן. נכנס עכשיו ל-Claude-GH, והדף יתעדכן לבד');
  kick(); watchQueue();
}
/* מבקש מהשרת להפעיל מיד את המשימה שמכניסה לריפו (אם הוגדר לה מפתח), ובודק כל 20 שניות עד שהכלל נכנס */
function kick() { fetch(`${SB}/functions/v1/cgh-apply`, { method: 'POST', headers: SBH, body: '{}' }).catch(() => {}); }
let watching = null;
function watchQueue() {
  if (watching) return;
  const before = new Set(S.queue.filter((q) => q.status === 'pending').map((q) => q.id));
  if (!before.size) return;
  watching = setInterval(async () => {
    await loadQueue();
    const nowDone = S.queue.filter((q) => before.has(q.id) && q.status !== 'pending');
    if (nowDone.length) {
      nowDone.forEach((q) => before.delete(q.id));
      await refresh(true);
      const ok = nowDone.filter((q) => q.status === 'applied').length;
      toast(ok ? `${ok === 1 ? 'הכלל נכנס' : ok + ' כללים נכנסו'} ל-Claude-GH, והדף התעדכן` : 'שינוי לא נכנס. הסיבה בדף "פתיחה"');
    } else render();
    if (!before.size) { clearInterval(watching); watching = null; }
  }, 20000);
}
async function cancel(id) {
  await fetch(`${SB}/rest/v1/rpc/cgh_cancel`, { method: 'POST', headers: SBH, body: JSON.stringify({ p_id: id }) });
  await loadQueue(); render(); toast('השינוי בוטל');
}

/* before saving: a rule that brings back a retired wording, or one that already exists */
const words = (t) => new Set(String(t).replace(/\*\*|==|`|\(.*?\)/g, ' ').split(/[^\u0590-\u05FFa-zA-Z0-9]+/).filter((w) => w.length > 2));
function precheck(text, oldRaw) {
  for (const r of RETIRED) { try { if (r.pattern && new RegExp(r.pattern).test(text)) return `הנוסח חוזר לכלל שהוחלף ב-${r.date}: "${r.old}". הכלל היום: ${r.now}.`; } catch (e) { /* */ } }
  const w = words(text); if (w.size < 4) return null;
  let best = null, score = 0;
  for (const [p, t] of Object.entries(S.files)) for (const l of t.split('\n')) {
    if (!/^\s*([-*]|\d+\.)\s/.test(l) || (oldRaw && l.trimEnd() === oldRaw.trimEnd())) continue;
    const v = words(l); if (v.size < 4) continue;
    let inter = 0; w.forEach((x) => v.has(x) && inter++);
    const j = inter / (w.size + v.size - inter);
    if (j > score) { score = j; best = { p, l }; }
  }
  return score >= 0.5 ? `כלל דומה כבר קיים ב-${best.p}: "${best.l.replace(/^\s*([-*]|\d+\.)\s+/, '').replace(/\*\*|==/g, '').slice(0, 160)}".` : null;
}
function guard(btn, box, text, oldRaw) {
  if (btn.dataset.force === '1') return true;
  const m = precheck(text, oldRaw); if (!m) return true;
  let n = box.querySelector('.warn'); if (!n) { n = document.createElement('p'); n.className = 'warn'; box.appendChild(n); }
  n.textContent = m + ' לשמור בכל זאת? לחיצה נוספת שומרת.';
  btn.dataset.force = '1'; btn.textContent = 'לשמור בכל זאת'; return false;
}

/* voice: record and transcribe into the field (he-IL) */
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
function micBtn() { return SR ? `<button class="btn mic" type="button" data-mic aria-pressed="false" aria-label="הקלטה ותמלול">${ic('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>')}</button>` : ''; }
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-mic]'); if (!b) return;
  const ta = b.closest('.ed,.addbox').querySelector('textarea,input[type=text]');
  if (b._rec) { b._rec.stop(); return; }
  const rec = new SR(); rec.lang = 'he-IL'; rec.interimResults = false;
  rec.onresult = (ev) => { ta.value = (ta.value ? ta.value + ' ' : '') + ev.results[0][0].transcript; ta.focus(); };
  rec.onend = () => { b._rec = null; b.setAttribute('aria-pressed', 'false'); };
  rec.onerror = () => toast('ההקלטה לא זמינה בדפדפן הזה');
  b._rec = rec; b.setAttribute('aria-pressed', 'true'); rec.start();
});

/* items renderer: click on a line to edit it */
function itemsHtml(items, file, h) {
  const pend = pendingFor(file, h);
  const rows = items.map((it, i) => {
    if (it.kind === 't') return `<div class="it t"><table>${it.rows.map((r) => `<tr>${r.map((c) => `<td>${inl(c)}</td>`).join('')}</tr>`).join('')}</table></div>`;
    if (it.kind === 'h') return `<div class="it h"><span class="tx">${inl(it.text)}</span></div>`;
    const q = pend.find((x) => x.kind !== 'add' && x.old_text && x.old_text.trimEnd() === it.raw.trimEnd());
    const body = q ? `<s>${inl(it.text)}</s>${q.kind === 'edit' ? `<br>${inl(q.new_text)}` : ''}<span class="tag">${q.kind === 'delete' ? 'ממתין למחיקה' : 'ממתין'}</span> <button class="lnk" data-cancel="${q.id}">ביטול</button>` : inl(it.text);
    const nw = !q && isNew(file, it.raw);
    return `<div class="it ${it.kind} d${it.depth || 0}${q ? ' pend' : ''}${nw ? ' new' : ''}" data-i="${i}" ${q ? '' : 'tabindex="0" title="לחיצה לעריכה"'}><span class="tx" data-n="${esc(it.n || '')} ">${body}${nw ? '<span class="tag nw">חדש</span>' : ''}</span></div>`;
  }).join('');
  const adds = pend.filter((x) => x.kind === 'add').map((x) => `<div class="it b pend"><span class="tx">${inl(x.new_text)}<span class="tag">ממתין</span> <button class="lnk" data-cancel="${x.id}">ביטול</button></span></div>`).join('');
  return `<div class="items" data-file="${esc(file)}" data-h="${esc(h || '')}">${rows}${adds}</div>
  <div class="addbox"><span class="lbl">כלל חדש בסעיף הזה</span><textarea data-add placeholder="שורה אחת בציווי. התאריך מתווסף לבד."></textarea><div class="row" style="display:flex;gap:8px">${micBtn()}<button class="btn pri" data-addgo>הוספה</button></div></div>`;
}
function bindItems(root, getItems) {
  root.querySelectorAll('.items').forEach((box) => {
    const file = box.dataset.file, h = box.dataset.h, items = getItems(file, h);
    box.addEventListener('click', (e) => {
      if (e.target.closest('a,button,textarea')) return;
      const el = e.target.closest('.it[data-i]'); if (!el || el.classList.contains('pend') || el.querySelector('.ed')) return;
      const it = items[+el.dataset.i]; if (!it || !it.raw) return;
      const prev = el.innerHTML;
      el.innerHTML = `<div class="ed"><textarea>${esc(it.text)}</textarea><div class="row">${micBtn()}<button class="btn pri" data-save>שמירה</button><button class="btn" data-x>ביטול</button><button class="btn" data-del style="color:var(--bad)">מחיקת הכלל</button></div></div>`;
      const ta = el.querySelector('textarea'); ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length);
      el.querySelector('[data-x]').onclick = (ev) => { ev.stopPropagation(); el.innerHTML = prev; };
      el.querySelector('[data-save]').onclick = async (ev) => {
        ev.stopPropagation(); const v = ta.value.replace(/\s*\n\s*/g, ' ').trim();
        if (!v || v === it.text) { el.innerHTML = prev; return; }
        if (!guard(ev.currentTarget, el.querySelector('.ed'), v, it.raw)) return;
        try { await submit('edit', file, h, it.raw, v); } catch (er) { toast(er.message); }
      };
      el.querySelector('[data-del]').onclick = async (ev) => {
        ev.stopPropagation();
        if (el.querySelector('[data-del]').dataset.sure !== '1') { el.querySelector('[data-del]').dataset.sure = '1'; el.querySelector('[data-del]').textContent = 'לאשר מחיקה?'; return; }
        try { await submit('delete', file, h, it.raw, null); } catch (er) { toast(er.message); }
      };
      ta.onkeydown = (ev) => { if (ev.key === 'Enter' && !ev.shiftKey) { ev.preventDefault(); el.querySelector('[data-save]').click(); } if (ev.key === 'Escape') el.innerHTML = prev; };
    });
    box.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.matches('.it[data-i]')) e.target.click(); });
    const add = box.nextElementSibling;
    add.querySelector('[data-addgo]').onclick = async () => {
      const ta = add.querySelector('textarea'); const v = ta.value.replace(/\s*\n\s*/g, ' ').trim();
      if (!v) { ta.focus(); return; }
      if (!guard(add.querySelector('[data-addgo]'), add, v, null)) return;
      try { await submit('add', file, h, null, v); ta.value = ''; const b = add.querySelector('[data-addgo]'); b.dataset.force = ''; b.textContent = 'הוספה'; add.querySelector('.warn')?.remove(); } catch (er) { toast(er.message); }
    };
  });
}
document.addEventListener('click', (e) => { const b = e.target.closest('[data-cancel]'); if (b) { e.stopPropagation(); cancel(+b.dataset.cancel); } });

/* ---------- חיפוש בסרגל: כל השורות בכל הקבצים ---------- */
let HL = null;
/* כל מילות החיפוש צריכות להופיע בשורה, בכל סדר, וגם עם ה' הידיעה ("סרגל ראשי" מוצא "הסרגל הראשי") */
const qWords = (q) => q.trim().split(/\s+/).filter(Boolean).map((w) => (w.length > 3 && w[0] === 'ה' ? w.slice(1) : w));
function searchAll(q) {
  const W = qWords(q), hit = (t) => W.every((w) => t.includes(w));
  const out = window.CGHS ? CGHS.search(q) : [], secs = allSections();
  for (const s of secs) s.items.forEach((it) => { if (it.raw && hit(it.text || '')) out.push({ to: '#rule-' + s.key, place: (s.n ? s.n + '. ' : '') + s.title, grp: s.grp, file: s.file, h: s.h, raw: it.raw, text: it.text }); });
  for (const k of skillsLive()) k.doc.sections.forEach((sec) => sec.items.forEach((it) => { if (it.raw && hit(it.text || '')) out.push({ to: '#skill-' + k.id, place: (k.cur ? k.cur.he : k.id) + ' · ' + sec.h, grp: 'סקיל', file: k.path, h: sec.h === 'פתיח' ? '' : sec.h, raw: it.raw, text: it.text }); }));
  return out;
}
function snippet(t, q) {
  const c = t.replace(/\*\*|==|`/g, ''); if (!c.includes(q)) q = qWords(q).find((w) => c.includes(w)) || '';
  const i = Math.max(0, c.indexOf(q)), a = Math.max(0, i - 40);
  return esc((a ? '…' : '') + c.slice(a, i)) + '<mark>' + esc(q) + '</mark>' + esc(c.slice(i + q.length, i + q.length + 70)) + (c.length > i + q.length + 70 ? '…' : '');
}
const gq = $('#gq'), gres = $('#gres');
let gsel = 0, glist = [];
function drawSearch() {
  const q = gq.value.trim();
  if (q.length < 2 || !S.docs['CLAUDE.md']) { gres.hidden = true; return; }
  glist = searchAll(q); gsel = 0;
  gres.innerHTML = glist.length ? `<p class="gsum">${glist.filter((r) => r.set).length ? glist.filter((r) => r.set).length + ' הגדרות לשינוי, ו-' : ''}${glist.filter((r) => !r.set).length} שורות עם "${esc(q)}"${glist.length > 30 ? '. מוצגות 30 הראשונות' : ''}</p>` + glist.slice(0, 30).map((r, i) => r.set ? `<button class="gr gset" data-g="${i}" aria-selected="${i === 0}"><span class="gp">הגדרה · משנים כאן</span><span><b>${esc(r.title)}</b> ${esc(r.sub)}</span></button>` : `<button class="gr" data-g="${i}" aria-selected="${i === 0}"><span class="gp">${esc(r.grp)} · ${esc(r.place)}</span><span>${snippet(r.text, q)}</span></button>`).join('') : `<p class="gsum">אין שורה עם "${esc(q)}".</p>`;
  gres.hidden = false;
}
function goResult(i) {
  const r = glist[i]; if (!r) return;
  gres.hidden = true; gq.blur();
  if (r.set) { location.hash = 'set-' + r.set; return; }
  HL = r;
  if (location.hash === r.to) onHash(); else location.hash = r.to;
}
gq.addEventListener('input', drawSearch);
gq.addEventListener('focus', drawSearch);
gq.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { gq.value = ''; gres.hidden = true; }
  if (e.key === 'Enter') { e.preventDefault(); goResult(gsel); }
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); gsel = Math.max(0, Math.min(Math.min(glist.length, 30) - 1, gsel + (e.key === 'ArrowDown' ? 1 : -1))); $$('#gres .gr').forEach((b, j) => b.setAttribute('aria-selected', j === gsel)); }
});
gres.addEventListener('mousedown', (e) => { const b = e.target.closest('[data-g]'); if (b) { e.preventDefault(); goResult(+b.dataset.g); } });
document.addEventListener('click', (e) => { if (!e.target.closest('.gsearch')) gres.hidden = true; });
function applyHL() {
  if (!HL) return; const r = HL; HL = null;
  const box = [...document.querySelectorAll('.items')].find((b) => b.dataset.file === r.file && b.dataset.h === (r.h || ''));
  if (!box) return;
  const det = box.closest('details'); if (det) det.open = true;
  const items = r.file.endsWith('SKILL.md') ? (skillsLive().find((k) => k.path === r.file).doc.sections.find((x) => (x.h === 'פתיח' ? '' : x.h) === (r.h || '')) || { items: [] }).items : (allSections().find((x) => x.file === r.file && x.h === r.h) || { items: [] }).items;
  const idx = items.findIndex((x) => x.raw === r.raw);
  const el = box.querySelector(`.it[data-i="${idx}"]`); if (!el) return;
  setTimeout(() => { el.scrollIntoView({ block: 'center', behavior: 'smooth' }); el.classList.add('flash'); setTimeout(() => el.classList.remove('flash'), 2600); }, 80);
}

/* ---------- views ---------- */
const VIEWS = ['settings', 'cover', 'open', 'anatomy', 'rules', 'skills', 'inspire', 'parts', 'articles', 'sched', 'legend', 'grammar'];
function onHash() {
  let h = location.hash.slice(1) || 'cover';
  if (h.startsWith('skill-')) { curSkill = h.slice(6); skView = 'deck'; h = 'skills'; }
  if (h.startsWith('rule-')) { curDoc = h.slice(5); h = 'rules'; }
  if (h.startsWith('parts-')) { window.CGHX && (CGHX.focus = h.slice(6)); h = 'parts'; }
  if (h.startsWith('article-')) { window.CGHX && (CGHX.article = +h.slice(8)); h = 'articles'; }
  if (h.startsWith('grammar-')) { const n = +h.slice(8); if (window.CGHG && n >= 1 && n <= 7) { CGHG.q = n; CGHG.row = -1; } h = 'grammar'; }
  if (h.startsWith('set-')) { window.CGHSET = h.slice(4); h = 'settings'; }
  if (h === 'queue') { h = 'open'; setTimeout(() => $('#queue').scrollIntoView({ behavior: 'smooth' }), 50); }
  if (!VIEWS.includes(h)) h = 'cover';
  route = h; document.body.dataset.route = h;
  $$('section.view').forEach((v) => v.classList.toggle('on', v.id === 'v-' + h));
  $$('.nav a').forEach((a) => (a.getAttribute('href') === '#' + h ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
  render(); if (!location.hash.includes('queue')) window.scrollTo(0, 0);
}
addEventListener('hashchange', onHash);

function render() {
  if (!S.docs['CLAUDE.md']) return;
  if (route === 'cover') drawArt();
  if (route === 'open') renderOpen();
  if (route === 'rules') renderRules();
  if (route === 'skills') renderSkills();
  if (route === 'legend') renderLegend();
  if (route === 'inspire') renderInspire();
  if (route === 'sched') renderSched();
  if (window.CGHX) CGHX.render(route);
  if (window.CGHS) CGHS.render(route);
  if (window.CGHG) CGHG.render(route);
  applyHL();
  $('#footSrc').textContent = `המקור: github.com/${REPO} · גרסה ${String(S.sha || 'main').slice(0, 7)}`;
}

function drawArt() {
  const el = $('#art'); if (!el) return;
  // הנתונים: טבעת פנימית = שלבי העבודה (STAGES), טבעת חיצונית = הסקילים מהמקור החי,
  // קו = הסקיל מופעל בשלב הזה (MAT), צבע = משפחה, גודל = אורך הקובץ החי.
  const narrow = (el.clientWidth || innerWidth) < 560 || innerWidth < 700, W = narrow ? 940 : 760, C = W / 2, RI = narrow ? 120 : 112, RO = narrow ? 250 : 262, FS = narrow ? 25 : 14, FI = narrow ? 22 : 13;
  const famOrder = Object.keys(FAM);
  const sk = skillsLive().slice().sort((a, b) => famOrder.indexOf(a.cur ? a.cur.fam : 'tools') - famOrder.indexOf(b.cur ? b.cur.fam : 'tools'));
  const name = (k) => (k.cur ? k.cur.he : k.id);
  const stPos = STAGES.map((_, i) => { const a = -Math.PI / 2 + i * 2 * Math.PI / STAGES.length; return { a, x: C + RI * Math.cos(a), y: C + RI * Math.sin(a) }; });
  const load = STAGES.map((_, i) => sk.filter((k) => (MAT[k.id] || []).includes(i)).length);
  let rays = '', nodes = '', stg = '';
  stPos.forEach((p, i) => {
    const c = Math.cos(p.a), side = Math.abs(c) < 0.2 ? 'middle' : c > 0 ? 'start' : 'end', d = 14 + load[i];
    const lx = p.x + d * c, ly = p.y + (d + FI * 0.4) * Math.sin(p.a) + FI * 0.35;
    stg += `<g class="stage" data-st="${i}"><line x1="${C}" y1="${C}" x2="${p.x}" y2="${p.y}" stroke="#e6e5e0"/><circle cx="${p.x}" cy="${p.y}" r="${4 + load[i]}" fill="#1c1c1a"/><text x="${lx}" y="${ly}" text-anchor="${side}" font-family="IBM Plex Sans Hebrew" font-size="${FI}" font-weight="600" fill="#1c1c1a">${STAGES[i]}</text></g>`;
  });
  sk.forEach((k, i) => {
    const a = -Math.PI / 2 + (i + 0.5) * 2 * Math.PI / sk.length, x = C + RO * Math.cos(a), y = C + RO * Math.sin(a);
    const col = FAM[k.cur ? k.cur.fam : 'tools'].c, st = MAT[k.id] || [];
    const lines = S.files[k.path] ? S.files[k.path].split('\n').length : 40;
    st.forEach((j, n) => {
      const p = stPos[j], mr = (RI + RO) / 2, ma = (p.a + a) / 2 + (Math.abs(p.a - a) > Math.PI ? Math.PI : 0);
      rays += `<path class="ray" data-id="${k.id}" data-st="${j}" style="animation-delay:${i * 60 + n * 30}ms" d="M${p.x} ${p.y} Q${C + mr * 0.7 * Math.cos(ma)} ${C + mr * 0.7 * Math.sin(ma)} ${x} ${y}" fill="none" stroke="${col}" stroke-opacity=".5" stroke-width="1.4"/>`;
    });
    const right = Math.cos(a) >= 0, lx = C + (RO + 22) * Math.cos(a), ly = C + (RO + 22) * Math.sin(a);
    nodes += `<g class="node" data-id="${k.id}" tabindex="0" role="button" aria-label="${esc(name(k))}: מופעל ב-${st.length} שלבים"><circle cx="${x}" cy="${y}" r="${6 + Math.min(8, Math.sqrt(lines) / 2.6)}" fill="${col}"/><text x="${lx}" y="${ly + 4}" text-anchor="${right ? 'start' : 'end'}" font-family="IBM Plex Sans Hebrew" font-size="${FS}" fill="#1c1c1a">${esc(name(k))}</text></g>`;
  });
  const busy = load.indexOf(Math.max(...load)), wide = sk.filter((k) => k.id !== 'anat-standards').sort((a, b) => (MAT[b.id] || []).length - (MAT[a.id] || []).length)[0];
  // שורה שנכתבה עוברת דרך התור ומעירה שיחה: נקודה יוצאת מהמרכז, עוברת בשלב, ומגיעה לסקיל.
  let travel = '';
  if (!matchMedia('(prefers-reduced-motion:reduce)').matches) sk.forEach((k, i) => {
    const st = MAT[k.id] || []; if (!st.length) return;
    const a = -Math.PI / 2 + (i + 0.5) * 2 * Math.PI / sk.length, x = C + RO * Math.cos(a), y = C + RO * Math.sin(a), p = stPos[st[i % st.length]];
    const mr = (RI + RO) / 2, ma = (p.a + a) / 2 + (Math.abs(p.a - a) > Math.PI ? Math.PI : 0), dur = 5.5, bg = (i * 0.8).toFixed(1);
    const d = `M${C} ${C} L${p.x} ${p.y} Q${C + mr * 0.7 * Math.cos(ma)} ${C + mr * 0.7 * Math.sin(ma)} ${x} ${y}`;
    travel += `<circle r="${narrow ? 6 : 4}" fill="${FAM[k.cur ? k.cur.fam : 'tools'].c}" opacity="0"><animateMotion dur="${dur}s" begin="${bg}s" repeatCount="indefinite" path="${d}" calcMode="spline" keyTimes="0;1" keySplines=".4 0 .2 1"/><animate attributeName="opacity" values="0;1;1;0" keyTimes="0;.08;.9;1" dur="${dur}s" begin="${bg}s" repeatCount="indefinite"/></circle>`;
  });
  const wave = travel ? `<circle cx="${C}" cy="${C}" r="30" fill="none" stroke="#7a1f2b" stroke-width="1.5"><animate attributeName="r" values="30;${RI}" dur="4s" repeatCount="indefinite"/><animate attributeName="opacity" values=".55;0" dur="4s" repeatCount="indefinite"/></circle>` : '';
  const center = `${wave}<circle cx="${C}" cy="${C}" r="30" fill="#33332f"/><text x="${C}" y="${C + 4}" text-anchor="middle" font-family="IBM Plex Mono" font-size="${narrow ? 15 : 10}" fill="#fff">CLAUDE</text>`;
  const legFam = famOrder.filter((f) => sk.some((k) => (k.cur ? k.cur.fam : 'tools') === f)).map((f) => `<span><i style="background:${FAM[f].c}"></i>${FAM[f].he}</span>`).join('');
  el.innerHTML = `<figure class="artfig"><svg viewBox="0 0 ${W} ${W}" role="img" aria-label="מפת הסקילים: איזה סקיל מופעל באיזה שלב עבודה" style="direction:ltr;background:#fff">${rays}${stg}${travel}${nodes}${center}</svg>
  <figcaption><p class="ins"><mark>השלב הצפוף: ${STAGES[busy]}, ${load[busy]} סקילים</mark></p>
  <p class="src">במרכז CLAUDE.md, שממנו נטען הכול. בטבעת הפנימית ${STAGES.length} שלבי העבודה, וגודל הנקודה הוא מספר הסקילים בשלב. בטבעת החיצונית ${sk.length} הסקילים, וגודל הנקודה הוא אורך הקובץ החי. קו: הסקיל מופעל בשלב. נקודה נעה: כלל שיוצא מהמרכז ומגיע לסקיל. הטוען מחובר לכל השלבים${wide ? `, ואחריו ${esc(name(wide))} עם ${(MAT[wide.id] || []).length}` : ''}. לחיצה על סקיל פותחת את המצגת שלו.</p>
  <div class="artleg">${legFam}</div></figcaption></figure>
  <style>#art{display:flex;flex-direction:column;height:100%}#art .artfig{margin:0;display:flex;flex-direction:column;height:100%;min-height:0}#art svg{flex:1;min-height:0;width:100%;height:auto}#art .node{cursor:pointer}#art .node text{paint-order:stroke;stroke:#fff;stroke-width:4px}#art .stage text{paint-order:stroke;stroke:#fff;stroke-width:4px}
  #art svg.dim .ray{stroke-opacity:.07}#art svg.dim .ray.on{stroke-opacity:.95;stroke-width:2.4}#art svg.dim .node:not(.on){opacity:.3}#art svg.dim .stage:not(.on){opacity:.3}
  #art .ray{stroke-dasharray:520;stroke-dashoffset:520;animation:draw 1.6s ease-out forwards}@keyframes draw{to{stroke-dashoffset:0}}
  @media (prefers-reduced-motion:reduce){#art .ray{animation:none;stroke-dashoffset:0}}
  #art figcaption{padding:10px 4px 0}#art figcaption .ins{font-size:17px;margin:0 0 4px}#art .artleg{display:flex;flex-wrap:wrap;gap:6px 14px;margin-top:8px;font-size:14px}@media (max-width:700px){#art figcaption .src{display:none}#art .artleg{font-size:13px;gap:4px 10px}#art svg{min-height:300px}}#art .artleg i{display:inline-block;width:10px;height:10px;border-radius:50%;margin-inline-end:6px}</style>`;
  const svg = el.querySelector('svg');
  const hl = (pred) => { svg.classList.add('dim'); svg.querySelectorAll('.ray').forEach((r) => r.classList.toggle('on', pred(r.dataset.id, +r.dataset.st)));
    const on = [...svg.querySelectorAll('.ray.on')]; svg.querySelectorAll('.node').forEach((n) => n.classList.toggle('on', on.some((r) => r.dataset.id === n.dataset.id)));
    svg.querySelectorAll('.stage').forEach((n) => n.classList.toggle('on', on.some((r) => +r.dataset.st === +n.dataset.st))); };
  const off = () => svg.classList.remove('dim');
  el.querySelectorAll('.node').forEach((g) => {
    const id = g.dataset.id, go = () => { location.hash = 'skill-' + id; };
    g.addEventListener('mouseenter', () => hl((r) => r === id)); g.addEventListener('focus', () => hl((r) => r === id));
    g.addEventListener('mouseleave', off); g.addEventListener('blur', off);
    g.addEventListener('click', go); g.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
  });
  el.querySelectorAll('.stage').forEach((g) => { g.addEventListener('mouseenter', () => hl((_, s) => s === +g.dataset.st)); g.addEventListener('mouseleave', off); });
}

function renderOpen() {
  const c = claude(), secs = allSections(), sk = skillsLive();
  const numbered = c.sections.filter((s) => /^\d/.test(s.h)).length;
  const log = (c.sections.find((s) => s.h.startsWith('יומן')) || { items: [] }).items.filter((x) => x.kind === 'b' && !x.depth).length;
  const rulesN = secs.reduce((a, s) => a + s.items.filter((x) => x.kind === 'b' || x.kind === 'n').length, 0);
  const pend = S.queue.filter((q) => q.status === 'pending').length;
  $('#openTitle').textContent = `${rulesN.toLocaleString('he')} כללים, מסך אחד, חי`;
  let since = $('#since'); if (!since) { since = document.createElement('p'); since.id = 'since'; since.className = 'since'; $('#steps').before(since); }
  const nsec = secs.filter((x) => x.items.some((y) => y.raw && isNew(x.file, y.raw)));
  since.innerHTML = !SEEN ? 'זה הביקור הראשון במכשיר הזה. מהביקור הבא יסומן כאן כל כלל שנוסף או השתנה בינתיים, מכל שיחה.'
    : NEW.size ? `<mark>מאז הביקור הקודם (${ago(SEEN.at)}): ${NEW.size} שורות חדשות או ששונו</mark>${nsec.length ? `, ${nsec.length === 1 ? 'בסעיף אחד' : `ב-${nsec.length} סעיפים`}. <a href="#rule-${nsec[0].key}">לסעיף הראשון</a>` : ', בסקילים.'}`
    : `אין שינוי בהנחיות מאז הביקור הקודם (${ago(SEEN.at)}).`;
  let al = $('#alerts'); if (!al) { al = document.createElement('div'); al.id = 'alerts'; al.className = 'alerts'; since.after(al); }
  const fails = SCH.filter((x) => x.enabled && /נכשל/.test(x.last_status || '')), never = (GH || []).filter((w) => !w.last), red = (GH || []).filter((w) => w.last && w.last.conclusion && w.last.conclusion !== 'success' && w.last.conclusion !== 'skipped');
  const ghName = (w) => (GH_HE[(w.path.split('/').pop() || '').replace(/\.ya?ml$/, '')] || w.name).split(':')[0];
  const synced = SCH.reduce((m, x) => (x.updated_at > m ? x.updated_at : m), ''), stale = synced && Date.now() - new Date(synced) > 26 * 3600e3;
  const qfail = S.queue.filter((q) => q.status === 'failed' && Date.now() - new Date(q.created_at) < 14 * 864e5);
  al.innerHTML = [
    ...qfail.slice(0, 3).map((q) => `<a class="alert" href="#queue"><b>כלל מהאפליקציה לא נכנס לריפו:</b> ${esc((q.new_text || q.old_text || '').replace(/^\s*[-*]\s+/, '').slice(0, 70))}. ${esc(q.result || 'התנגשות עם שינוי אחר')}. אפשר לנסח מחדש ולשלוח שוב.</a>`),
    ...fails.map((x) => `<a class="alert" href="#sched"><b>משימה נכשלה:</b> ${esc(x.name)}. ${esc(x.last_status)}${x.last_run ? ', ' + ago(x.last_run) : ''}.</a>`),
    ...red.map((w) => `<a class="alert" href="#sched"><b>משימה בריפו נכשלה:</b> ${esc(ghName(w))}, ${ago(w.last.created_at)}.</a>`),
    ...(stale ? [`<a class="alert soft" href="#sched"><b>רשימת התזמונים לא התעדכנה</b> מאז ${ago(synced)}. משימת הסנכרון צריכה את החיבור Supabase (מוסיפים במסך המשימות ב-claude.ai).</a>`] : []),
    ...never.map((w) => `<a class="alert soft" href="#sched"><b>עוד לא רצה:</b> ${esc(ghName(w))}. עד שתרוץ, מה שתלוי בה ממתין.</a>`)
  ].join('');
  if (!scLoaded) loadSched().then(() => route === 'open' && renderOpen());
  $('#steps').innerHTML = [
    [numbered, 'סעיפים ב-CLAUDE.md', `ועוד ${Object.keys(RULE_FILES).length} קובצי כללים משותפים, שכל שיחה טוענת.`],
    [log, 'תיקונים ביומן', 'כל תיקון הוא הערה שלך שהפכה לכלל. כלל שנשבר פעמיים הופך לבדיקה.'],
    [sk.length, 'סקילים', pend ? `${pend} שינויים שלך ממתינים לכניסה לריפו.` : 'כל סקיל מופעל לבד לפי סוג המשימה. לכל אחד מצגת.']
  ].map(([n, l, d]) => `<div class="step"><span class="big">${n}</span><span class="ins">${l}</span><p>${d}</p></div>`).join('');
  $('#feed').innerHTML = S.commits.length ? S.commits.slice(0, 10).map((x) => `<a href="${esc(x.html_url)}" target="_blank" rel="noopener"><span class="ago">${ago(x.commit.committer.date)}</span><span>${esc(x.commit.message.split('\n')[0])}</span></a>`).join('') : '<p class="note">הרשימה לא זמינה כרגע (מגבלת קריאות של GitHub). התוכן עצמו נקרא מהמקור.</p>';
  const lbl = { pending: 'ממתין', applied: 'נכנס לריפו', failed: 'לא נכנס', canceled: 'בוטל' };
  const kind = { add: 'הוספה', edit: 'שינוי', delete: 'מחיקה' };
  $('#queue').innerHTML = S.queue.length ? S.queue.slice(0, 12).map((q) => `<div class="qrow"><span class="st ${q.status}">${lbl[q.status]}</span><span>${kind[q.kind]}: ${inl((q.new_text || q.old_text || '').replace(/^\s*[-*]\s+/, '').slice(0, 140))}<span class="src">${esc(q.file)}${q.section ? ' · ' + esc(q.section.slice(0, 40)) : ''} · ${ago(q.created_at)}${q.result && q.status === 'failed' ? ' · ' + esc(q.result) : ''}</span></span>${q.status === 'pending' ? `<button class="lnk" data-cancel="${q.id}">ביטול</button>` : q.sha ? `<a class="lnk" href="https://github.com/${REPO}/commit/${esc(q.sha)}" target="_blank" rel="noopener">בריפו</a>` : '<span></span>'}</div>`).join('') : '<div class="empty">עוד לא שינית כלל מכאן. בדף "הכללים", לחיצה על כל כלל פותחת אותו לעריכה.</div>';
  $('#pmap').innerHTML = [
    ['#anatomy', 'הממשק', 'שכל', 'מסך דוגמה עם 19 נעצים, ורשימת בדיקה למסך שלך.'],
    ['#rules', 'הכללים', 'שכל', 'כל CLAUDE.md והכללים המשותפים, לקריאה ולעריכה.'],
    ['#skills', 'הסקילים', 'שכל', `${sk.length} מצגות, והמקור החי של כל סקיל.`],
    ['#inspire', 'השראה', 'יצר', 'אתר, חיפוש או תמונה, שמזוקקים לכללים לאימוץ.'],
    ['#parts', 'רכיבים', 'שכל', 'מפה בשלוש שכבות, תלת־ממד עם צירים, ניווט בהיררכיה וטבלה ממוינת.'],
    ['#articles', 'מאמרים', 'יצר', 'מאמר A4 על כל נושא: חתך רוחבי, מיקרו ומאקרו. הדפסה ויצירה בלחיצה.'],
    ['#sched', 'תזמונים', 'אמון', 'מה רץ לבד, מתי, ומה קרה בריצה האחרונה.'],
    ['#legend', 'מקרא ומקורות', 'אמון', 'מה אומר כל צבע וכל סימן, ומאיפה זה נקרא.']
  ].map(([h, t, w, d]) => `<a href="${h}" style="--page:var(--p-${h.slice(1)})"><span class="pw">פונה אל ${w}</span><h3>${t}</h3><p class="src" style="font-size:15px;color:var(--ink2)">${d}</p></a>`).join('');
}

function renderRules() {
  const secs = allSections();
  const q = rq.trim();
  const match = (s) => !q || (s.title + ' ' + s.h + ' ' + s.items.map((x) => x.text || '').join(' ')).includes(q);
  const L = secs.filter(match);
  if (!curDoc || !secs.find((s) => s.key === curDoc)) curDoc = (L[0] || secs[0]).key;
  const groups = [...new Set(L.map((s) => s.grp))];
  $('#rulesTitle').textContent = `${secs.length} סעיפים, מהמקור`;
  $('#rlist').innerHTML = L.length ? groups.map((g) => `<div class="srcgrp"><span class="lbl">${esc(g)}</span>${L.filter((s) => s.grp === g).map((s) => {
    const p = pendingFor(s.file, s.h).length, nw = s.items.filter((x) => x.raw && isNew(s.file, x.raw)).length;
    return `<button class="rrow" data-k="${s.key}" aria-pressed="${s.key === curDoc}"><span class="rn">${esc(s.n)}</span><span>${esc(s.title)}${nw ? ` <span class="tag nw">${nw} חדש</span>` : ''}</span><span>${p ? `<span class="pend">${p}</span>` : `<span class="cnt">${s.items.filter((x) => x.kind === 'b' || x.kind === 'n').length}</span>`}</span></button>`;
  }).join('')}</div>`).join('') : `<div class="empty">אין סעיף עם "${esc(q)}".<br>נסי מילה אחרת.</div>`;
  const s = secs.find((x) => x.key === curDoc);
  $('#rdoc').innerHTML = `<div class="doc"><span class="lbl">${esc(s.grp)}${s.n ? ' · סעיף ' + esc(s.n) : ''}</span><h2>${esc(s.title)}</h2>${s.ins ? `<p class="ins"><mark>${esc(s.ins)}</mark></p>` : ''}<p class="note">לחיצה על שורה פותחת אותה לעריכה. Enter שומר, Esc מבטל.</p>${itemsHtml(s.items, s.file, s.h)}<span class="src">המקור: ${esc(s.file)}${s.h ? ', "' + esc(s.h) + '"' : ''}, גרסה ${String(S.sha).slice(0, 7)}.</span></div>`;
  bindItems($('#rdoc'), () => s.items);
}
$('#rlist').addEventListener('click', (e) => { const b = e.target.closest('[data-k]'); if (!b) return; curDoc = b.dataset.k; history.replaceState(null, '', '#rule-' + curDoc); renderRules(); if (innerWidth < 900) $('#rdoc').scrollIntoView({ behavior: 'smooth' }); });
$('#rq').addEventListener('input', (e) => { rq = e.target.value; renderRules(); });
$('#rqx').addEventListener('click', () => { rq = ''; $('#rq').value = ''; renderRules(); });

function liveSkill(k) {
  const d = k.doc, cur = k.cur;
  const desc = (d.front.description || '').replace(/^"|"$/g, '');
  const trig = desc.split(/להפעיל|Use when|Triggers? on/i)[1];
  const heads = d.sections.filter((s) => s.h !== 'פתיח').map((s) => s.h.replace(/^\d+[אב]?\.\s*/, '').replace(/\s*\(.*\)\s*$/, '').replace(/\s+[-—:].*$/, ''));
  return {
    he: cur ? cur.he : (d.title || k.id), fam: cur ? cur.fam : 'tools',
    one: cur ? cur.one : desc.split(/[.:]/)[0], what: cur ? cur.what : desc,
    when: cur ? cur.when : (trig ? trig.split(/,| או /).map((x) => x.trim()).filter((x) => x.length > 2).slice(0, 8) : []),
    not: cur ? cur.not : '', steps: heads, out: cur ? cur.out : [], lim: cur ? cur.lim : [], links: cur ? cur.links : []
  };
}
function renderSkills() {
  $$('[data-sv]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.sv === skView));
  const sk = skillsLive();
  $('#skTitle').textContent = `${sk.length} סקילים, מצגת לכל אחד`;
  if (!sk.find((x) => x.id === curSkill)) curSkill = sk[0].id;
  $('#sklist').innerHTML = Object.entries(FAM).map(([f, F]) => {
    const mine = sk.filter((k) => (k.cur ? k.cur.fam : 'tools') === f);
    return mine.length ? `<div class="fam"><span class="lbl" style="color:${F.c}">${ic(F.ic)}${F.he}</span><div class="sk">${mine.map((k) => `<button data-s="${k.id}" aria-pressed="${k.id === curSkill && skView === 'deck'}"><span>${esc(k.cur ? k.cur.he : k.id)}${k.cur ? '' : ' <span class="tag">חדש</span>'}</span><span class="lat">${k.id}</span></button>`).join('')}</div></div>` : '';
  }).join('');
  skView === 'map' ? renderMap(sk) : renderDeck(sk.find((x) => x.id === curSkill));
}
function renderDeck(k) {
  const s = liveSkill(k), F = FAM[s.fam], file = S.files[k.path] || '';
  const sl = [
    ['מה הוא', `<p class="one">${esc(s.one)}</p><p style="font-size:19px">${esc(s.what)}</p><span class="src">${file.split('\n').length} שורות בקובץ החי</span><div class="glance"><div><span class="lbl">מופעל כש</span><span class="n">${s.when.length}</span><span>${esc(s.when[0] || 'לפי התיאור')}</span></div><div><span class="lbl">סעיפים בסקיל</span><span class="n">${s.steps.length}</span><span>מתחיל ב: ${esc(s.steps[0] || '')}</span></div><div><span class="lbl">יוצא</span><span class="n">${s.out.length || '–'}</span><span>${esc(s.out[0] || 'ראו את המקור החי')}</span></div></div>`],
    ['מתי הוא מופעל', `<p class="ins" style="font-size:19px">מופעל לבד כש:</p><div class="trig">${s.when.map((w) => `<span>${esc(w)}</span>`).join('')}</div>${s.not ? `<p class="pb" style="padding:10px 14px">${esc(s.not)}</p>` : ''}`],
    ['איך הוא בנוי, מהמקור החי', `<div class="flow">${s.steps.slice(0, 9).map((x) => `<div>${esc(x)}</div>`).join('')}</div>${s.steps.length > 9 ? `<p class="note">ועוד ${s.steps.length - 9} סעיפים במקור החי, מתחת למצגת.</p>` : ''}`]
  ];
  if (s.out.length) sl.push(['מה יוצא ממנו', `<ol class="lst">${s.out.map((x) => `<li class="ps" style="padding:8px 12px;list-style-position:inside">${esc(x)}</li>`).join('')}</ol>`]);
  if (s.lim.length || s.links.length) sl.push(['גבולות וקשרים', `<ol class="lst">${s.lim.map((x) => `<li>${esc(x)}</li>`).join('')}</ol>${s.links.length ? `<span class="lbl">עובד יחד עם</span><div class="links">${s.links.filter((l) => SKI[l]).map((l) => `<button class="chip" data-s="${l}">${esc(SKI[l].he)}</button>`).join('')}</div>` : ''}`]);
  const secs = k.doc.sections;
  $('#skmain').innerHTML = `<div class="deck"><div class="deck-top" style="background:${F.c}">${ic(F.ic)}<div style="flex:1"><span class="lat">${F.he} · ${k.id}</span><h2>${esc(s.he)}</h2></div></div><div class="slides" id="slides" tabindex="0" aria-label="שקפים">${sl.map(([t, h], i) => `<div class="slide"><span class="k">${i + 1} · ${t}</span>${h}</div>`).join('')}</div><div class="deck-foot"><button class="btn" id="prev">הקודם</button><div class="dots" id="dots">${sl.map((_, i) => `<button aria-label="שקף ${i + 1}" data-i="${i}"></button>`).join('')}</div><span class="n" id="pos"></span><span class="src">${esc(s.he)}</span><button class="btn" id="next">הבא</button></div></div>
  <div class="livepanel"><h2>המקור החי</h2><p class="note">${esc(k.path)}, גרסה ${String(S.sha).slice(0, 7)}. לחיצה על שורה פותחת אותה לעריכה.${k.cur ? ' המצגת למעלה היא תקציר מ-04.12.2026, והמקור כאן גובר.' : ''}</p>
  ${secs.map((sec, i) => `<details class="sec" data-sec="${i}"><summary><span>${esc(sec.h)}</span><span class="cnt">${sec.items.filter((x) => x.kind === 'b' || x.kind === 'n').length}${pendingFor(k.path, sec.h === 'פתיח' ? '' : sec.h).length ? ' · ממתין' : ''}</span></summary><div class="inner">${itemsHtml(sec.items, k.path, sec.h === 'פתיח' ? '' : sec.h)}</div></details>`).join('')}</div>`;
  bindItems($('#skmain'), (f, h) => (secs.find((x) => (x.h === 'פתיח' ? '' : x.h) === h) || { items: [] }).items);
  const box = $('#slides'); let idx = 0, lock = 0;
  const mark = () => { $$('#dots button').forEach((d, i) => d.setAttribute('aria-current', i === idx)); $('#pos').textContent = `${idx + 1}/${sl.length}`; };
  const go = (i) => { idx = Math.max(0, Math.min(sl.length - 1, i)); lock = Date.now() + 700; box.children[idx].scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'start' }); mark(); };
  box.addEventListener('scroll', () => { if (Date.now() < lock) return; const i = Math.round(Math.abs(box.scrollLeft) / box.clientWidth); if (i !== idx) { idx = i; mark(); } }, { passive: true });
  $('#prev').onclick = () => go(idx - 1); $('#next').onclick = () => go(idx + 1);
  $('#dots').onclick = (e) => { const b = e.target.closest('[data-i]'); if (b) go(+b.dataset.i); };
  box.onkeydown = (e) => { if (e.key === 'ArrowLeft') { e.preventDefault(); go(idx + 1); } if (e.key === 'ArrowRight') { e.preventDefault(); go(idx - 1); } };
  mark();
}
function renderMap(sk) {
  $('#skmain').innerHTML = `<div class="deck" style="padding:20px"><p class="ins" style="font-size:19px;margin-bottom:6px"><mark>הטוען פועל בכל שלב, השאר לפי סוג המשימה</mark></p><p class="src" style="margin-bottom:14px">עיגול: הסקיל מופעל בשלב הזה. לחיצה על שם פותחת את המצגת.</p><div class="scroll"><table class="matrix"><thead><tr><th>סקיל</th>${STAGES.map((s) => `<th>${s}</th>`).join('')}</tr></thead><tbody>${sk.map((k) => `<tr><td><button data-s="${k.id}">${esc(k.cur ? k.cur.he : k.id)}</button></td>${STAGES.map((_, i) => `<td>${(MAT[k.id] || []).includes(i) ? `<span class="dot" style="background:${FAM[k.cur ? k.cur.fam : 'tools'].c}"></span>` : ''}</td>`).join('')}</tr>`).join('')}</tbody></table></div><p class="src" style="margin-top:12px">השלבים לפי מפת הניתוב בליבה (context/CORE.md). השיוך הוא הערכה מתוך תיאורי הסקילים. סקיל חדש מופיע בלי עיגולים עד שישויך.</p></div>`;
}
document.addEventListener('click', (e) => { const b = e.target.closest('[data-s]'); if (!b || route !== 'skills') return; curSkill = b.dataset.s; skView = 'deck'; history.replaceState(null, '', '#skill-' + curSkill); renderSkills(); if (innerWidth < 900) $('#skmain').scrollIntoView({ behavior: 'smooth' }); });
$$('[data-sv]').forEach((b) => b.addEventListener('click', () => { skView = b.dataset.sv; renderSkills(); }));

function renderLegend() {
  $('#leg').innerHTML = [
    ['צבעי משמעות', [['var(--bad)', 'בעיה'], ['var(--good)', 'פתרון, ונכנס לריפו'], ['var(--warn)', 'גבולי ברמזור'], ['var(--marker)', 'תובנה, ושינוי שממתין'], ['var(--bordo)', 'בורדו: כאן פועלים. הפעולה הראשית, הצעד הבא, ומה שאפשר לשנות'], ['var(--sel)', 'פחם: איפה אני עכשיו (נבחר)']]],
    ['משפחות הסקילים', Object.values(FAM).map((f) => [f.c, f.he])],
    ['חמישה גוונים של אפור', [['var(--g1)', 'פחם: נבחר, איפה אני עכשיו'], ['var(--g2)', 'גרפיט: טקסט משני'], ['var(--g3)', 'אבן: מקור, תווית, ומה שלא פעיל'], ['var(--g4)', 'ערפל: קו, הפרדה וריחוף'], ['var(--g5)', 'גיר: רקע של כפתור ושל כרטיס']]],
    ['צבע לכל דף', [['var(--p-open)', 'פתיחה (בורדו)'], ['var(--p-anatomy)', 'הממשק'], ['var(--p-rules)', 'הכללים'], ['var(--p-skills)', 'הסקילים'], ['var(--p-inspire)', 'השראה'], ['var(--p-parts)', 'רכיבים'], ['var(--p-articles)', 'מאמרים'], ['var(--p-sched)', 'תזמונים']]],
    ['ארבע רמות ידע', [['var(--good)', 'עובדה, עם מקור'], ['var(--warn)', 'פרשנות'], ['var(--gray)', 'השערה, וכתוב איך בודקים'], ['transparent', 'דמיון: מסגרת מקווקוות']]]
  ].map(([t, a]) => `<div class="box"><h3>${t}</h3>${a.map(([c, l]) => `<div class="lg"><span class="sw" style="background:${c};${c === 'transparent' ? 'border:2px dashed var(--gray)' : ''}"></span>${l}</div>`).join('')}</div>`).join('') +
  `<div class="box"><h3>סימנים</h3><div class="lg"><i class="pin" style="position:static">7</i>נעץ: כלל שמסומן על מסך הדוגמה</div><div class="lg"><span class="tag" style="margin:0">ממתין</span>שינוי שנשמר בענן ועוד לא נכנס לריפו</div><div class="lg"><span class="pulse"><i></i></span>נקודה ירוקה בסרגל: נקרא עכשיו מהמקור</div></div>` +
  `<div class="box" style="grid-column:1/-1"><h3>שיחת פיתוח חדשה על האפליקציה הזו</h3><p>אין היום קישור רשמי שפותח שיחת Claude Code עם ריפו שנבחר מראש (נבדק מול התיעוד ב-07.12.2026). לכן הכפתור מעתיק שורת פתיחה עם שם הריפו, ופותח שיחה חדשה. שם בוחרים את הריפו <b>Claude-GH</b> ומדביקים.</p><div class="row" style="display:flex;gap:10px;flex-wrap:wrap"><button class="btn pri" id="devChat">העתקה ופתיחת שיחה חדשה</button><code id="devLine" style="align-self:center">האפיון כממשק: המשך פיתוח. ריפו Anat1969/Claude-GH, תיקיית app/. כתובת חיה: https://haifyun-kememshak.vercel.app</code></div></div>` +
  `<div class="box" style="grid-column:1/-1"><h3>מקורות</h3><p>הכול נקרא בכל פתיחה מ-<a href="https://github.com/${REPO}" target="_blank" rel="noopener">github.com/${REPO}</a>: CLAUDE.md, rules/ ו-${skillsLive().length} קובצי SKILL.md. גרסה ${String(S.sha).slice(0, 7)}, נקראה ${S.at ? ago(S.at) : ''}.</p><p class="src">שורות התובנה, המצגות והנעצים הם תקציר שנכתב ב-04.12.2026. בכל סתירה, הקובץ במקור גובר, והכלל המאוחר בתאריך גובר על המוקדם.</p></div>`;
}

/* ---------- anatomy (static: the example screen) ---------- */
let done = {}; try { done = JSON.parse(localStorage.getItem('cmd-check') || '{}'); } catch (e) { /* */ }
const saveDone = () => { try { localStorage.setItem('cmd-check', JSON.stringify(done)); } catch (e) { /* */ } };
const BARS = [['הרצל', 62, 'good'], ['רוטשילד', 44, 'good'], ['העצמאות', 31, 'warn'], ["שד' ירושלים", 18, 'bad']];
$('#bars').innerHTML = BARS.map(([s, v, c]) => `<div class="brow"><span>${s}</span><span class="track"><span class="fill" style="width:${v}%;background:var(--${c})"></span><span style="position:absolute;inset-block:-3px;inset-inline-start:40%;border-inline-start:2px dashed var(--gray)"></span></span><span class="n">${v}%</span></div>`).join('');
$$('#mock [data-pin]').forEach((el) => { const p = document.createElement('i'); p.className = 'pin'; p.textContent = el.dataset.pin; p.setAttribute('aria-hidden', 'true'); el.prepend(p); });
function renderPins() {
  $('#pins').innerHTML = PINS.map((p, i) => `<div class="pi-it ${done[i + 1] ? 'ok' : ''}" id="pi${i + 1}"><button aria-expanded="false" data-p="${i + 1}"><span class="nb">${i + 1}</span><span>${p[0]}</span>${ic('<path d="M6 9l6 6 6-6"/>')}</button><div class="pi-body"><p>${p[1]}</p><div class="test"><span class="lbl">מבחן בעין</span><p>${p[2]}</p></div><label class="chk"><input type="checkbox" data-c="${i + 1}" ${done[i + 1] ? 'checked' : ''}>קיים במסך שלי</label><span class="src">${p[3]}</span></div></div>`).join('');
  const k = Object.values(done).filter(Boolean).length;
  $('#ptxt').textContent = k + '/' + PINS.length; $('#pfill').style.width = (k / PINS.length * 100) + '%';
}
function openPin(n, scroll) {
  $$('.pi-it').forEach((e) => { const o = e.id === 'pi' + n && !e.classList.contains('open'); e.classList.toggle('open', o); e.querySelector('button').setAttribute('aria-expanded', o); });
  $$('#mock [data-pin]').forEach((e) => e.classList.toggle('hl', e.dataset.pin == n && $('#pi' + n).classList.contains('open')));
  if (scroll) $('#pi' + n).scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}
$('#pins').addEventListener('click', (e) => { const b = e.target.closest('button[data-p]'); if (b) openPin(b.dataset.p); });
$('#pins').addEventListener('change', (e) => { const c = e.target.dataset.c; if (!c) return; done[c] = e.target.checked; saveDone(); renderPins(); openPin(c); });
$('#mock').addEventListener('click', (e) => { const p = e.target.closest('.pin'); if (p) { e.stopPropagation(); openPin(p.textContent, true); } });
renderPins();
$$('[data-dev]').forEach((b) => b.addEventListener('click', () => { $$('[data-dev]').forEach((x) => x.setAttribute('aria-pressed', x === b)); $('#mock').classList.toggle('mob', b.dataset.dev === 'mob'); setTimeout(drawGrid, 320); }));
function drawGrid() {
  const m = $('#mock'), g = $('#gov'), w = m.clientWidth, h = m.clientHeight;
  const L = (x, y, ww, hh) => `<i style="left:${x}px;top:${y}px;width:${ww}px;height:${hh}px"></i>`;
  g.innerHTML = L(w / 3, 0, 1, h) + L(2 * w / 3, 0, 1, h) + L(0, h / 3, w, 1) + L(0, 2 * h / 3, w, 1) + `<i style="left:${w * 0.618}px;top:0;width:2px;height:${h}px;background:rgba(201,133,10,.8)"></i>`;
}
$('#gridBtn').addEventListener('click', function () { const on = this.getAttribute('aria-pressed') !== 'true'; this.setAttribute('aria-pressed', on); $('#gov').classList.toggle('on', on); drawGrid(); });
new ResizeObserver(drawGrid).observe($('#mock'));

/* ---------- השראה: אתר, חיפוש או תמונה, שמזוקקים בשרת (cgh-scout) לרעיונות, וכל רעיון הוא כלל לאימוץ ---------- */
let inKind = 'url', INS = [], inLoaded = false, inPoll = null, inImg = null;
const IN_COPY = {
  url: ['כתובת האתר', 'https://', 'הדף נקרא בשרת, והבינה מזקקת אותו לפי השפה שלך.'],
  search: ['מה לחפש ברשת', 'למשל: ציר זמן אינטראקטיבי בעברית', 'חיפוש בגוגל דרך Gemini, עם קישורים למקורות. כשהמכסה החינמית נגמרה, יוצא זיקוק בלי חיפוש חי, ומסומן לאימות.'],
  image: ['כתובת תמונה או סיכה מפינטרסט', 'https://pin.it/…', 'הבינה קוראת את התמונה: לוח צבעים, טיפוגרפיה, קומפוזיציה, ומנסחת אותם ככללים.']
};
async function loadIns() {
  try { const r = await fetch(`${SB}/rest/v1/cgh_inspiration?select=*&order=id.desc&limit=30`, { headers: SBH }); if (r.ok) { INS = await r.json(); inLoaded = true; } } catch (e) { /* offline */ }
}
function setInKind(k) {
  inKind = k; $$('[data-ik]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.ik === k));
  const [l, ph, hint] = IN_COPY[k]; $('#inLbl').textContent = l; $('#inInput').placeholder = ph; $('#inHint').textContent = hint;
  $('#inInput').dir = k === 'search' ? 'rtl' : 'ltr'; $('#inUp').hidden = k !== 'image';
}
const host = (u) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch (e) { return u; } };
const today = () => new Date().toLocaleDateString('he-IL', { day: '2-digit', month: '2-digit', year: 'numeric' }).replace(/\//g, '.');
function inCard(x) {
  const r = x.result || {}, src = x.kind === 'search' ? `חיפוש: ${x.input}` : host(x.input);
  const kindHe = { url: 'אתר', search: 'חיפוש', image: 'תמונה' }[x.kind];
  if (x.status === 'pending' || x.status === 'working') return `<article class="incard wait"><span class="lbl">${kindHe} · ${esc(src)}</span><p class="ins">מזקק…</p><p class="note">זה לוקח בדרך כלל חצי דקה עד דקה.</p></article>`;
  if (x.status === 'error') return `<article class="incard"><span class="lbl">${kindHe} · ${esc(src)}</span><p class="warn">הזיקוק לא הצליח: ${esc(String(r.error || '').slice(0, 160))}</p><div class="row"><button class="btn" data-inretry="${x.id}">ניסיון נוסף</button><button class="lnk" data-inhide="${x.id}">הסרה</button></div></article>`;
  const img = r.image || x.image_url;
  const pal = (r.palette || []).filter((c) => /^#[0-9a-f]{3,8}$/i.test(c)).map((c) => `<span class="sw" style="background:${c}" title="${c}"></span>`).join('');
  const ideas = (r.ideas || []).map((d, i) => {
    const file = d.domain === 'ux' ? 'rules/ux.md' : 'rules/design.md';
    const adopted = S.queue.some((q) => q.new_text && q.new_text.includes(String(d.rule || '').slice(0, 40)));
    return `<li><b>${esc(d.idea)}</b><span class="why">${esc(d.why || '')}</span><span class="rule"><span class="lbl">${file === 'rules/ux.md' ? 'חוויה' : 'עיצוב'}</span>${esc(d.rule || '')}</span>
      ${adopted ? '<span class="st pending">נשלח לריפו</span>' : `<button class="btn" data-adopt="${x.id}:${i}">אימוץ ככלל</button>`}</li>`;
  }).join('');
  return `<article class="incard">${img ? `<div class="inimg"><img src="${esc(img)}" alt="" loading="lazy" referrerpolicy="no-referrer"></div>` : ''}
    <div class="inbody"><span class="lbl">${kindHe} · ${esc(src)} · ${ago(x.created_at)}</span>
    <h3 class="ins">${md(esc(r.title || ''))}</h3><p>${esc(r.summary || '')}</p>
    ${x.requirement ? `<p class="src">הדרישה: ${esc(x.requirement)}</p>` : ''}
    ${pal ? `<div class="pal">${pal}${S.queue.some((q) => (q.new_text || '').includes((r.palette || [])[0]) && (q.new_text || '').includes('לוח צבעים')) ? '<span class="st pending">הלוח נשלח לריפו</span>' : `<button class="lnk" data-adoptpal="${x.id}">אימוץ הלוח כצבעי DNA</button>`}</div>` : ''}
    ${r.typography || r.composition ? `<p class="src">${r.typography ? 'טיפוגרפיה: ' + esc(r.typography) + '. ' : ''}${r.composition ? 'קומפוזיציה: ' + esc(r.composition) : ''}</p>` : ''}
    <ol class="ideas">${ideas}</ol>
    ${r.nosearch ? '<p class="warn">בלי חיפוש חי: הדוגמאות מהזיכרון של המודל, ויש לאמת אותן לפני שמאמצים.</p>' : ''}
    <p class="src">${(r.sources || []).slice(0, 5).map((u) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(host(u))}</a>`).join(' · ')}${r.engine ? ` · זוקק ב-${r.engine === 'gemini' ? 'Gemini' : 'Claude'}` : ''} <button class="lnk" data-incmp="${x.id}" aria-pressed="${inCmp.includes(x.id)}">${inCmp.includes(x.id) ? 'בהשוואה' : 'להשוואה'}</button> <button class="lnk" data-inhide="${x.id}">הסרה</button></p></div></article>`;
}
/* השוואה בין שתי השראות: מחושבת בקוד, בלי מודל. דומה = כללים עם מילים משותפות וצבעים קרובים. שונה = כל השאר */
let inCmp = [];
const rgb = (h) => { h = h.replace('#', ''); if (h.length === 3) h = h.split('').map((c) => c + c).join(''); return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)); };
const near = (a, b) => { const x = rgb(a), y = rgb(b); return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]) < 60; };
function cmpHtml() {
  const [a, b] = inCmp.map((id) => INS.find((x) => x.id === id)).filter((x) => x && x.status === 'done');
  if (!a) return '';
  const nm = (x) => (x.kind === 'search' ? x.input.slice(0, 40) : host(x.input));
  if (!b) return `<div class="incmp"><span class="lbl">השוואה</span><p>נבחר: <b>${esc(nm(a))}</b>. בחרי השראה שנייה ב"להשוואה", ויוצג מה דומה ומה שונה. <button class="lnk" data-incmpx>ביטול</button></p></div>`;
  const ia = a.result.ideas || [], ib = b.result.ideas || [], pairs = [], usedB = new Set();
  ia.forEach((d, i) => { let best = -1, sc = 0; const w = words(d.rule + ' ' + d.idea);
    ib.forEach((e, j) => { if (usedB.has(j)) return; const v = words(e.rule + ' ' + e.idea); let n = 0; w.forEach((t) => v.has(t) && n++); const jac = n / (w.size + v.size - n || 1); if (jac > sc) { sc = jac; best = j; } });
    if (sc >= 0.18) { usedB.add(best); pairs.push([i, best]); } });
  const onlyA = ia.filter((_, i) => !pairs.some((p) => p[0] === i)), onlyB = ib.filter((_, j) => !usedB.has(j));
  const hex = (x) => (x.result.palette || []).filter((c) => /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(c));
  const pa = hex(a), pb = hex(b), shared = pa.filter((c) => pb.some((d) => near(c, d)));
  const sw = (l) => l.map((c) => `<span class="sw" style="background:${c}" title="${c}"></span>`).join('');
  const li = (l) => (l.length ? `<ul>${l.map((d) => `<li>${esc(d.rule || d.idea)}</li>`).join('')}</ul>` : '<p class="src">אין</p>');
  const total = ia.length + ib.length, same = pairs.length * 2;
  return `<div class="incmp"><span class="lbl">השוואה · מחושבת מהכללים ומהצבעים, בלי מודל</span>
    <h3 class="ins"><mark>${pairs.length ? `${pairs.length === 1 ? 'רעיון אחד חוזר' : pairs.length + ' רעיונות חוזרים'} בשני המקורות` : 'שני המקורות לא חופפים: כל אחד מביא רעיונות אחרים'}</mark></h3>
    <p class="src">${same} מתוך ${total} הכללים דומים. רעיון שחוזר בשני מקורות שלא קשורים הוא מועמד חזק יותר לאימוץ. זו הערכה לפי מילים משותפות, ולא שיפוט של תוכן.</p>
    <div class="cmpgrid"><div><span class="lbl">מה דומה</span>${pairs.length ? `<ul>${pairs.map(([i, j]) => `<li>${esc(ia[i].rule)}<span class="why">ובמקור השני: ${esc(ib[j].rule)}</span></li>`).join('')}</ul>` : '<p class="src">אין כלל דומה</p>'}${shared.length ? `<div class="pal">${sw(shared)}</div><p class="src">צבעים קרובים בשני המקורות</p>` : ''}</div>
    <div><span class="lbl">רק ב: ${esc(nm(a))}</span>${li(onlyA)}${pa.length ? `<div class="pal">${sw(pa)}</div>` : ''}</div>
    <div><span class="lbl">רק ב: ${esc(nm(b))}</span>${li(onlyB)}${pb.length ? `<div class="pal">${sw(pb)}</div>` : ''}</div></div>
    <button class="lnk" data-incmpx>סגירת ההשוואה</button></div>`;
}
function renderInspire() {
  $('#inMic').innerHTML = micBtn();
  const done = INS.filter((x) => x.status === 'done'), ideasN = done.reduce((a, x) => a + ((x.result || {}).ideas || []).length, 0);
  $('#inTitle').textContent = done.length ? `${done.length} מקורות, ${ideasN} רעיונות לאימוץ` : 'מה שראית בחוץ, ככלל שלך';
  $('#inList').innerHTML = INS.length ? cmpHtml() + INS.map(inCard).join('') : `<div class="empty">${inLoaded ? 'עוד אין השראות. מתחילים בטור: כתובת של אתר שאהבת, משהו לחפש, או תמונה.' : 'טוען…'}</div>`;
  if (!inLoaded) loadIns().then(() => route === 'inspire' && renderInspire());
  const busy = INS.some((x) => x.status === 'pending' || x.status === 'working');
  if (busy && !inPoll) inPoll = setInterval(async () => { await loadIns(); if (route === 'inspire') renderInspire(); if (!INS.some((x) => x.status === 'pending' || x.status === 'working')) { clearInterval(inPoll); inPoll = null; } }, 6000);
}
/* תמונה מהמכשיר: מוקטנת ל-1280 פיקסלים ב-JPEG לפני השליחה */
$('#inFile').addEventListener('change', async (e) => {
  const f = e.target.files[0]; if (!f) { inImg = null; return; }
  const bmp = await createImageBitmap(f), k = Math.min(1, 1280 / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height); inImg = c.toDataURL('image/jpeg', 0.85);
  $('#inFileName').textContent = f.name;
});
$$('[data-ik]').forEach((b) => b.addEventListener('click', () => setInKind(b.dataset.ik)));
/* קישור לפינטרסט או לקובץ תמונה שהודבק במצב "אתר" עובר לבד למצב "תמונה" */
$('#inInput').addEventListener('input', (e) => {
  const v = e.target.value.trim();
  if (inKind === 'url' && (/^https?:\/\/([a-z]+\.)?(pin\.it|pinterest\.[a-z.]+)\//i.test(v) || /\.(jpe?g|png|webp|gif|avif)(\?|$)/i.test(v))) { setInKind('image'); toast('זוהתה תמונה, עברתי למצב "תמונה"'); }
});
async function scout(id, image) {
  try { await fetch(`${SB}/functions/v1/cgh-scout`, { method: 'POST', headers: SBH, body: JSON.stringify({ id, image_b64: image || undefined }) }); } catch (e) { /* polled */ }
  await loadIns(); if (route === 'inspire') renderInspire();
}
$('#inForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  let input = $('#inInput').value.trim(); const need = $('#inNeed').value.trim();
  if (inKind === 'image' && !input && inImg) input = 'תמונה מהמכשיר';
  if (input.length < 2) { toast(inKind === 'search' ? 'כתבי מה לחפש' : 'הדביקי כתובת'); return; }
  if (inKind !== 'search' && !inImg && !/^https?:\/\//.test(input)) { toast('הכתובת צריכה להתחיל ב-https://'); return; }
  const r = await fetch(`${SB}/rest/v1/rpc/cgh_inspiration_submit`, { method: 'POST', headers: SBH, body: JSON.stringify({ p_kind: inKind, p_input: input, p_requirement: need || null, p_image_url: null }) });
  if (!r.ok) { toast('השליחה נכשלה. נסי שוב בעוד דקה'); return; }
  const id = await r.json(); const img = inKind === 'image' ? inImg : null;
  $('#inInput').value = ''; $('#inNeed').value = ''; inImg = null; $('#inFile').value = ''; $('#inFileName').textContent = '';
  const menu = $('ai-menu'); if (menu) menu.status = 'נשמר';
  await loadIns(); renderInspire(); toast('נשמר. מזקק עכשיו');
  scout(id, img);
});
$('#inList').addEventListener('click', async (e) => {
  const h = e.target.closest('[data-inhide]'), rt = e.target.closest('[data-inretry]'), ad = e.target.closest('[data-adopt]'), cm = e.target.closest('[data-incmp]');
  if (e.target.closest('[data-incmpx]')) { inCmp = []; renderInspire(); return; }
  if (cm) { const id = +cm.dataset.incmp; inCmp = inCmp.includes(id) ? inCmp.filter((x) => x !== id) : [...inCmp, id].slice(-2); renderInspire(); if (inCmp.length) $('#inList').scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
  if (h) { await fetch(`${SB}/rest/v1/rpc/cgh_inspiration_hide`, { method: 'POST', headers: SBH, body: JSON.stringify({ p_id: +h.dataset.inhide }) }); INS = INS.filter((x) => x.id !== +h.dataset.inhide); renderInspire(); toast('הוסר'); }
  if (rt) { const x = INS.find((y) => y.id === +rt.dataset.inretry); if (x) { x.status = 'working'; renderInspire(); scout(x.id); } }
  const ap = e.target.closest('[data-adoptpal]');
  if (ap) {
    const x = INS.find((y) => y.id === +ap.dataset.adoptpal), cols = (x.result.palette || []).filter((c) => /^#[0-9a-f]{3,8}$/i.test(c)).slice(0, 6);
    const line = `- לוח צבעים לשכבת ה-DNA של אפליקציה, לבחירה בתעודת ה-DNA: ${cols.join(', ')}. (${today()}, השראה: ${x.kind === 'search' ? 'חיפוש' : host(x.input)})`;
    ap.disabled = true;
    try { await submit('add', 'rules/design.md', null, null, line); renderInspire(); } catch (err) { ap.disabled = false; toast(err.message); }
    return;
  }
  if (ad) {
    const [id, i] = ad.dataset.adopt.split(':').map(Number), x = INS.find((y) => y.id === id), d = x.result.ideas[i];
    const file = d.domain === 'ux' ? 'rules/ux.md' : 'rules/design.md';
    const from = x.kind === 'search' ? `חיפוש: ${x.input.slice(0, 40)}` : x.kind === 'image' ? `תמונה, ${host(x.input)}` : host(x.input);
    const line = `- ${String(d.rule).replace(/\.$/, '')}. (${today()}, השראה: ${from})`;
    if (!guard(ad, ad.closest('li'), line)) return;
    ad.disabled = true;
    try { await submit('add', file, null, null, line); renderInspire(); } catch (err) { ad.disabled = false; toast(err.message); }
  }
});

/* ---------- תזמונים: תמונת מצב בענן (cgh_schedules) שמתעדכנת בסנכרון, ומשימות GitHub שנקראות חי ---------- */
let SCH = [], SREQ = [], GH = null, scFilter = 'on', scLoaded = false;
async function loadSched() {
  try {
    const [a, b] = await Promise.all([
      fetch(`${SB}/rest/v1/cgh_schedules?select=*&order=enabled.desc,next_run.asc.nullslast,name`, { headers: SBH }),
      fetch(`${SB}/rest/v1/cgh_schedule_requests?select=*&order=id.desc&limit=20`, { headers: SBH })
    ]);
    if (a.ok) SCH = await a.json(); if (b.ok) SREQ = await b.json(); scLoaded = true;
  } catch (e) { /* offline */ }
  if (!GH) {
    try {
      const [w, r] = await Promise.all([fetch(`${API}/actions/workflows`), fetch(`${API}/actions/runs?per_page=40`)]);
      const wf = w.ok ? (await w.json()).workflows || [] : [], runs = r.ok ? (await r.json()).workflow_runs || [] : [];
      GH = wf.filter((x) => x.state === 'active').map((x) => ({ ...x, last: runs.find((y) => y.workflow_id === x.id) }));
    } catch (e) { GH = []; }
  }
}
const GH_HE = { 'context-map': 'מפת ההקשר: נבנית מחדש אחרי כל שינוי בכללים', 'rule-queue': 'תור הכללים: מכניס לריפו עריכות מהאפליקציה, כל 10 דקות', 'delete-merged-branches': 'ניקוי ענפים שמוזגו' };
const until = (d) => { const m = Math.round((new Date(d) - Date.now()) / 60000); if (m < 0) return 'עבר'; if (m < 60) return `בעוד ${m} דק'`; const h = Math.round(m / 60); if (h < 24) return `בעוד ${h} שע'`; return `בעוד ${Math.round(h / 24)} ימים`; };
const fmt = (d) => new Date(d).toLocaleString('he-IL', { weekday: 'short', day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' });
function renderSched() {
  if (!scLoaded) { $('#scList').innerHTML = '<div class="empty">טוען…</div>'; loadSched().then(() => route === 'sched' && renderSched()); return; }
  const on = SCH.filter((x) => x.enabled), next = on.filter((x) => x.next_run).sort((a, b) => new Date(a.next_run) - new Date(b.next_run))[0];
  const failed = SCH.filter((x) => x.enabled && /נכשל/.test(x.last_status || ''));
  $('#scTitle').textContent = on.length === 1 ? `משימה פעילה אחת מתוך ${SCH.length}` : `${on.length} משימות פעילות מתוך ${SCH.length}`;
  const synced = SCH.reduce((m, x) => (x.updated_at > m ? x.updated_at : m), '');
  $('#scSince').innerHTML = `${next ? `<mark>הבאה: ${esc(next.name)}, ${until(next.next_run)}</mark>. ` : ''}${failed.length ? `<span class="bad">${failed.length === 1 ? 'משימה אחת נכשלה' : failed.length + ' משימות נכשלו'} בריצה האחרונה.</span> ` : ''}<span class="src">תמונת המצב עודכנה ${synced ? ago(synced) : '—'}.</span>`;
  $$('[data-sf]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.sf === scFilter));
  const L = SCH.filter((x) => scFilter === 'all' || (scFilter === 'on' ? x.enabled : !x.enabled));
  const pend = (id) => SREQ.filter((r) => r.schedule_id === id && r.status === 'pending');
  $('#scList').innerHTML = L.length ? L.map((x) => {
    const p = pend(x.id), bad = /נכשל/.test(x.last_status || '');
    return `<article class="scrow${x.enabled ? '' : ' off'}"><div class="scwhen"><span class="big">${x.enabled && x.next_run ? until(x.next_run).replace('בעוד ', '') : '—'}</span><span class="lbl">${x.enabled ? (x.next_run ? fmt(x.next_run) : 'בלי מועד') : 'מושהית'}</span></div>
      <div><h3>${esc(x.name)}</h3><p>${esc(x.purpose || '')}</p><p class="src">${esc(x.readable || 'חד־פעמית')}${x.last_run ? ` · ריצה אחרונה ${ago(x.last_run)}: <span class="${bad ? 'bad' : ''}">${esc(x.last_status || '')}</span>` : ''}</p>
      ${p.length ? `<p>${p.map((r) => `<span class="st pending">ממתין: ${{ pause: 'השהיה', resume: 'הפעלה', time: 'שעה חדשה ' + esc(r.value || ''), note: 'הערה' }[r.action]}</span> <button class="lnk" data-sccancel="${r.id}">ביטול</button>`).join(' ')}</p>` : ''}
      <div class="sced" hidden><input class="inp" placeholder="למשל: כל יום ב-08:30, או ראשון עד חמישי ב-07:00" aria-label="מועד חדש"><button class="btn pri" data-sctimego="${x.id}">שליחה</button></div></div>
      <div class="scact">${x.kind === 'claude' ? `<button class="btn" data-screq="${x.id}:${x.enabled ? 'pause' : 'resume'}">${x.enabled ? 'השהיה' : 'הפעלה'}</button><button class="btn" data-sctime="${x.id}">שינוי שעה</button>` : ''}</div></article>`;
  }).join('') : '<div class="empty">אין משימות בסינון הזה. "הכול" מציג את כולן.</div>';
  $('#scGh').innerHTML = (GH || []).map((w) => {
    const key = (w.path.split('/').pop() || '').replace(/\.ya?ml$/, ''), l = w.last, ok = l && l.conclusion === 'success';
    return `<a href="${esc(l ? l.html_url : w.html_url)}" target="_blank" rel="noopener"><span class="ago">${l ? ago(l.created_at) : 'לא רצה'}</span><span>${esc(GH_HE[key] || w.name)}${l ? ` <span class="st ${ok ? 'applied' : l.conclusion ? 'failed' : 'pending'}">${ok ? 'הצליח' : l.conclusion ? 'נכשל' : 'רץ'}</span>` : ''}</span></a>`;
  }).join('') || '<p class="note">לא נקרא כרגע (מגבלת קריאות של GitHub).</p>';
  const ACT = { pause: 'השהיה', resume: 'הפעלה', time: 'שעה חדשה', note: 'הערה' }, ST = { pending: 'ממתין', applied: 'בוצע', cancelled: 'בוטל', error: 'לא בוצע' };
  $('#scReq').innerHTML = SREQ.length ? SREQ.slice(0, 8).map((r) => { const t = SCH.find((x) => x.id === r.schedule_id); return `<div class="qrow"><span class="st ${r.status === 'applied' ? 'applied' : r.status === 'error' ? 'failed' : r.status === 'cancelled' ? 'canceled' : 'pending'}">${ST[r.status]}</span><span>${ACT[r.action]}${r.value ? ': ' + esc(r.value) : ''}<span class="src">${esc(t ? t.name : '')} · ${ago(r.created_at)}${r.note ? ' · ' + esc(r.note) : ''}</span></span><span></span></div>`; }).join('') : '<p class="note">עוד לא ביקשת שינוי.</p>';
}
async function schedReq(id, action, value) {
  const r = await fetch(`${SB}/rest/v1/rpc/cgh_schedule_request`, { method: 'POST', headers: SBH, body: JSON.stringify({ p_schedule: id, p_action: action, p_value: value || null }) });
  if (!r.ok) { toast('השליחה נכשלה'); return; }
  const menu = $('ai-menu'); if (menu) menu.status = 'נשמר';
  await loadSched(); renderSched(); toast('נשמר. ייכנס בסנכרון הבא');
}
$$('[data-sf]').forEach((b) => b.addEventListener('click', () => { scFilter = b.dataset.sf; renderSched(); }));
$('#v-sched').addEventListener('click', async (e) => {
  const q = e.target.closest('[data-screq]'), t = e.target.closest('[data-sctime]'), g = e.target.closest('[data-sctimego]'), c = e.target.closest('[data-sccancel]');
  if (q) { const [id, a] = q.dataset.screq.split(':'); schedReq(id, a); }
  if (t) { const box = t.closest('.scrow').querySelector('.sced'); box.hidden = !box.hidden; if (!box.hidden) box.querySelector('input').focus(); }
  if (g) { const v = g.previousElementSibling.value.trim(); if (v.length < 3) { toast('כתבי מתי'); return; } schedReq(g.dataset.sctimego, 'time', v); }
  if (c) { await fetch(`${SB}/rest/v1/rpc/cgh_schedule_cancel`, { method: 'POST', headers: SBH, body: JSON.stringify({ p_id: +c.dataset.sccancel }) }); await loadSched(); renderSched(); toast('הבקשה בוטלה'); }
});

/* ---------- logo menu ---------- */
function setMenu() {
  const menu = $('ai-menu'); if (!menu) return;
  const base = [
    { label: 'רענון מהמקור', onSelect: () => refresh() },
    { label: 'השינויים שלי מהאפליקציה', onSelect: () => { location.hash = 'queue'; } },
    { label: 'הצגה והסתרה של נעצים', onSelect: () => $('#mock').classList.toggle('hidepins') },
    { label: 'איפוס רשימת הבדיקה', onSelect: () => { done = {}; saveDone(); renderPins(); toast('רשימת הבדיקה אופסה'); } }
  ];
  menu.items = window.CGHS ? CGHS.menuItems(base) : base;
}
customElements.whenDefined('ai-menu').then(setMenu).catch(() => {});
addEventListener('cover-open', (e) => { if (e.detail && String(e.detail.href || '').startsWith('#')) { e.preventDefault && e.preventDefault(); } });

document.addEventListener('click', (e) => { if (!e.target.closest('#devChat')) return; const t = $('#devLine').textContent; (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => toast('שורת הפתיחה הועתקה. מדביקים בשיחה החדשה'), () => toast('ההעתקה נחסמה. מסמנים את השורה ומעתיקים')); window.open('https://claude.ai/code', '_blank', 'noopener'); });
window.CGH = { $, $$, esc, inl, ic, toast, ago, SB, SBH, REPO, allSections, skillsLive, RULE_FILES, micBtn, setMenu, searchAll, goRule: (r) => { HL = r; if (location.hash === r.to) onHash(); else location.hash = r.to; }, state: () => S };

/* ---------- start: show the last copy at once, then read the source ---------- */
try {
  const c = JSON.parse(localStorage.getItem('cgh-src') || 'null');
  if (c && c.files && c.files['CLAUDE.md']) { S = { ...S, ...c }; build(); setPulse(`עותק אחרון · ${ago(c.at)}`, false); }
} catch (e) { /* */ }
onHash();
refresh(true).then(() => watchQueue());
setInterval(() => { if (document.visibilityState === 'visible') refresh(true); }, 5 * 60 * 1000);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && S.at && Date.now() - new Date(S.at) > 60000) refresh(true); });
}
