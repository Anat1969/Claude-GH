// שכבה שנייה של "האפיון כממשק": דף רכיבים (מפה, תלת־ממד, היררכיה, טבלה) ודף מאמרים.
// הכול נגזר מאותו מקור חי שהאפליקציה קוראת: allSections() מתוך app.js.
{
const { $, $$, esc, inl, toast, ago, SB, SBH, allSections } = CGH;
const X = (window.CGHX = { focus: 'all', article: 0, render });
const I = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const IC = {
  all: '<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/>',
  map: '<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14"/>',
  sat: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
  depth: '<path d="M2 19l6-10 4 6 3-4 7 8zM16 6l1.5-2L19 6"/>',
  d3: '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9zM12 12l8-4.5M12 12v9M12 12L4 7.5"/>',
  tree: '<rect x="9" y="3" width="6" height="4"/><rect x="3" y="17" width="6" height="4"/><rect x="15" y="17" width="6" height="4"/><path d="M12 7v5M6 17v-5h12v5"/>',
  table: '<rect x="3" y="4" width="18" height="16"/><path d="M3 9h18M3 14h18M9 4v16"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>',
  reset: '<path d="M4 12a8 8 0 1 0 2.5-5.8M4 4v5h5"/>',
  rot: '<path d="M20 12a8 8 0 1 1-3-6.2M20 4v5h-5"/>', pan: '<path d="M12 3v18M3 12h18M12 3l-3 3M12 3l3 3M12 21l-3-3M12 21l3-3M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3"/>',
  top: '<rect x="5" y="5" width="14" height="14"/><path d="M12 9v6M9 12h6"/>', front: '<path d="M4 20V8h6v12M10 20V4h10v16M2 20h20"/>', iso: '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/>',
  prev: '<path d="M9 6l6 6-6 6"/>', next: '<path d="M15 6l-6 6 6 6"/>', up: '<path d="M6 15l6-6 6 6"/>', down: '<path d="M6 9l6 6 6-6"/>', back: '<path d="M9 14l-5-5 5-5M4 9h10a6 6 0 0 1 0 12h-3"/>',
  cross: '<path d="M4 6h16M4 18h16M3 12h18M8 3v18M16 3v18" stroke-dasharray="0"/>', micro: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/>', macro: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3v18"/>',
  print: '<path d="M7 8V3h10v5M7 17H4V9h16v8h-3M7 14h10v7H7z"/>', dl: '<path d="M12 3v12M7 10l5 5 5-5M4 20h16"/>'
};
const chip = (attr, icon, label, on, extra = '') => `<button type="button" class="chip ${extra}" ${attr} aria-pressed="${on}" title="${label}">${icon ? I(IC[icon]) : ''}<span>${label}</span></button>`;
const FILES = [['CLAUDE.md', 'CLAUDE.md', '#33332f'], ['rules/language.md', 'שפה וטון', '#2c5d8f'], ['rules/narrative.md', 'נרטיב ותוכן', '#24735a'], ['rules/schemas.md', 'סכמות', '#a8701c'], ['rules/ux.md', 'חוויית משתמש', '#99405c'], ['rules/design.md', 'עיצוב', '#5b4a9e']];
const fileOf = (p) => FILES.find((f) => f[0] === p) || [p, p, '#8b8a85'];
const lines = (s) => s.items.filter((x) => (x.kind === 'b' || x.kind === 'n' || x.kind === 'p') && x.text);
const dateOf = (t) => { let best = 0; String(t).replace(/(\d{1,2})\.(\d{1,2})\.(\d{4})/g, (m, d, mo, y) => { const v = +new Date(+y, +mo - 1, +d); if (v > best) best = v; }); return best; };
const fmtD = (v) => (v ? new Date(v).toLocaleDateString('he-IL', { day: '2-digit', month: '2-digit', year: 'numeric' }).replace(/\//g, '.') : '');
let SEC = [], secSig = '';
function data() {
  const all = allSections(); const sig = all.length + ':' + all.reduce((a, s) => a + s.items.length, 0);
  if (sig === secSig) return SEC; secSig = sig;
  SEC = all.map((s) => { const L = lines(s), txt = L.map((x) => x.text).join(' '); return { key: s.key, file: s.file, title: s.title || s.h || fileOf(s.file)[1], ins: s.ins || '', L, n: L.length, chars: txt.length, last: dateOf(s.h + ' ' + txt) }; }).filter((s) => s.n);
  const newest = Math.max(0, ...SEC.map((s) => s.last));
  SEC.forEach((s) => { s.fresh = s.L.filter((x) => { const d = dateOf(x.text); return d && newest - d < 30 * 864e5; }).length; });
  return SEC;
}

/* ================= רכיבים ================= */
const PT = [['all', 'all', 'הכול'], ['map', 'map', 'מפה'], ['d3', 'd3', 'תלת־ממד'], ['tree', 'tree', 'היררכיה'], ['table', 'table', 'טבלה']];
function renderParts() {
  if (!PT.some((p) => p[0] === X.focus)) X.focus = 'all';
  $('#ptFocus').innerHTML = PT.map(([k, ic, l]) => chip(`data-pf="${k}"`, ic, l, X.focus === k, k === 'all' ? 'all' : '')).join('');
  $('#ptGrid').classList.toggle('solo', X.focus !== 'all');
  $$('#ptGrid .pt').forEach((a) => a.classList.toggle('on', a.dataset.pt === X.focus));
  const S = data();
  $('#ptTitle').textContent = `ארבעה כלי ניווט, על ${S.length} הסעיפים שלך`;
  const show = (k) => X.focus === 'all' || X.focus === k;
  if (show('map')) mapInit();
  if (show('d3')) d3Init();
  if (show('tree')) trRender();
  if (show('table')) tbRender();
}
document.addEventListener('click', (e) => { const b = e.target.closest('[data-pf]'); if (!b) return; X.focus = b.dataset.pf; history.replaceState(null, '', X.focus === 'all' ? '#parts' : '#parts-' + X.focus); renderParts(); setTimeout(() => { map && map.invalidateSize(); d3Size(); }, 60); });

/* ---- מפה: גרפי, לוויין, עומק ---- */
let map = null, mapLayer = null, mapKind = 'graphic', mapLoading = null;
const HOME = [31.8014, 34.6435, 13];
const TILES = {
  graphic: ['https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' }, 'גרפי: רחובות, שמות ושימושים. עונה על "איך מגיעים".'],
  sat: ['https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', { maxZoom: 19, attribution: 'Esri, Maxar, Earthstar Geographics' }, 'לוויין: מה שקיים בשטח. עונה על "מה יש שם באמת".'],
  depth: ['https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png', { maxZoom: 17, attribution: '© OpenTopoMap (CC BY-SA), © OpenStreetMap' }, 'עומק: תבליט וקווי גובה. עונה על "איך האדמה בנויה".']
};
function mapTools() {
  $('#mapTools').innerHTML = chip('data-ml="graphic"', 'map', 'גרפי', mapKind === 'graphic') + chip('data-ml="sat"', 'sat', 'לוויין', mapKind === 'sat') + chip('data-ml="depth"', 'depth', 'עומק', mapKind === 'depth') +
    '<span class="sep"></span>' + chip('data-mz="1"', 'plus', 'התקרבות', false, 'icon') + chip('data-mz="-1"', 'minus', 'התרחקות', false, 'icon') + chip('data-mz="0"', 'reset', 'איפוס', false, 'icon');
  $$('#mapTools .icon span').forEach((s) => s.remove());
  $('#mapNote').innerHTML = `<b>${TILES[mapKind][2].split(':')[0]}:</b>${esc(TILES[mapKind][2].split(':').slice(1).join(':'))} המפה: אשדוד <span class="lat">Ashdod</span>. גלגלת מקרבת, גרירה מזיזה. מקור האריחים: ${esc(TILES[mapKind][1].attribution)}.`;
}
function mapSet(k) { mapKind = k; if (map) { if (mapLayer) map.removeLayer(mapLayer); mapLayer = L.tileLayer(TILES[k][0], TILES[k][1]).addTo(map); if (map.getZoom() > TILES[k][1].maxZoom) map.setZoom(TILES[k][1].maxZoom); } mapTools(); }
function mapInit() {
  mapTools();
  if (map) { setTimeout(() => map.invalidateSize(), 50); return; }
  if (!mapLoading) mapLoading = new Promise((ok, no) => {
    const c = document.createElement('link'); c.rel = 'stylesheet'; c.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css'; document.head.append(c);
    const s = document.createElement('script'); s.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js'; s.onload = ok; s.onerror = no; document.head.append(s);
  });
  mapLoading.then(() => {
    if (map) return;
    map = L.map('mapBox', { zoomControl: false, scrollWheelZoom: true }).setView([HOME[0], HOME[1]], HOME[2]);
    L.control.scale({ imperial: false, position: 'bottomleft' }).addTo(map);
    mapSet(mapKind);
  }, () => { $('#mapBox').innerHTML = '<div class="empty">המפה לא נטענה. בודקים את החיבור לרשת, ומרעננים.</div>'; });
}
document.addEventListener('click', (e) => {
  const l = e.target.closest('[data-ml]'), z = e.target.closest('[data-mz]');
  if (l) mapSet(l.dataset.ml);
  if (z && map) { const v = +z.dataset.mz; v ? map.setZoom(map.getZoom() + v) : map.setView([HOME[0], HOME[1]], HOME[2]); }
});

/* ---- תלת־ממד: עיר הכללים. X = קובץ, Z = סעיף, Y = ההיבט שנבחר ---- */
const ASPECTS = { n: ['כמות כללים', 'כללים'], chars: ['אורך הטקסט', 'תווים'], fresh: ['חדשים ב-30 יום', 'כללים חדשים'] };
const VIEWSET = { iso: [-0.75, 0.6], top: [0, 1.5607], front: [0, 0.02], side: [-1.5607, 0.02] };
let cam = { yaw: -0.75, pitch: 0.6, zoom: 1, px: 0, py: 0 }, aspect = 'n', d3Mode = 'rot', d3Pick = null, d3Hover = null, d3Boxes = [], d3Ready = false;
function d3Tools() {
  $('#d3Tools').innerHTML = Object.entries(ASPECTS).map(([k, v]) => chip(`data-da="${k}"`, '', v[0], aspect === k)).join('') + '<span class="sep"></span>' +
    chip('data-dm="rot"', 'rot', 'סיבוב', d3Mode === 'rot') + chip('data-dm="pan"', 'pan', 'הזזה', d3Mode === 'pan') + '<span class="sep"></span>' +
    chip('data-dv="iso"', 'iso', 'איזומטרי', false) + chip('data-dv="top"', 'top', 'מבט על', false) + chip('data-dv="front"', 'front', 'חזית', false) + '<span class="sep"></span>' +
    chip('data-dz="1.25"', 'plus', 'התקרבות', false, 'icon') + chip('data-dz="0.8"', 'minus', 'התרחקות', false, 'icon') + chip('data-dz="0"', 'reset', 'איפוס', false, 'icon');
  $$('#d3Tools .icon span').forEach((s) => s.remove());
  $('#d3Leg').innerHTML = FILES.map((f) => `<button type="button" class="chip" data-dp="${f[0]}" aria-pressed="${d3Pick === f[0]}"><i style="background:${f[2]}"></i>${f[1]}</button>`).join('') + `<span class="src" style="align-self:center">צבע: הקובץ. גובה: ${ASPECTS[aspect][0]}. לחיצה על בניין פותחת את הסעיף. גרירה ${d3Mode === 'rot' ? 'מסובבת' : 'מזיזה'}, גלגלת מקרבת, Shift עם גרירה מזיזה.</span>`;
}
function d3Size() { const c = $('#d3'); if (!c || !c.clientWidth) return; const r = devicePixelRatio || 1; c.width = c.clientWidth * r; c.height = c.clientHeight * r; d3Draw(); }
const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16); const f = (v) => Math.max(0, Math.min(255, Math.round(v * k + (k > 1 ? (k - 1) * 60 : 0)))); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; };
function d3Draw() {
  const c = $('#d3'); if (!c || !c.width) return;
  const g = c.getContext('2d'), r = devicePixelRatio || 1, W = c.width / r, H = c.height / r, S = data();
  g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, W, H);
  const cols = FILES.map((f) => S.filter((s) => s.file === f[0])), NX = FILES.length, NZ = Math.max(1, ...cols.map((x) => x.length));
  const vmax = Math.max(1, ...S.map((s) => s[aspect])), HY = 7, base = Math.min(W / (NX + NZ * 0.75 + 4), H / 15) * cam.zoom;
  const cy = Math.cos(cam.yaw), sy = Math.sin(cam.yaw), cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
  const P = (x, y, z) => { const x1 = x * cy + z * sy, z1 = -x * sy + z * cy, y2 = y * cp - z1 * sp, z2 = y * sp + z1 * cp; return [W / 2 + cam.px + x1 * base, H * 0.62 + cam.py - y2 * base, z2]; };
  const ox = -NX * 1.5 / 2, oz = -NZ * 0.75 / 2;
  // רצפה ורשת
  g.lineWidth = 1; g.strokeStyle = '#d9d8d2';
  for (let i = 0; i <= NX; i++) { const a = P(ox + i * 1.5, 0, oz), b = P(ox + i * 1.5, 0, oz + NZ * 0.75); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); }
  for (let j = 0; j <= NZ; j += 2) { const a = P(ox, 0, oz + j * 0.75), b = P(ox + NX * 1.5, 0, oz + j * 0.75); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); }
  // בניינים, מהרחוק לקרוב
  const boxes = [];
  cols.forEach((col, i) => col.forEach((s, j) => { const x0 = ox + i * 1.5 + 0.25, z0 = oz + j * 0.75 + 0.1, h = Math.max(0.06, s[aspect] / vmax * HY); boxes.push({ s, f: FILES[i], x0, x1: x0 + 1, z0, z1: z0 + 0.55, h, d: P(x0 + 0.5, h / 2, z0 + 0.27)[2] }); }));
  boxes.sort((a, b) => a.d - b.d);
  const face = (pts, fill, alpha) => { g.globalAlpha = alpha; g.fillStyle = fill; g.beginPath(); pts.forEach((p, k) => (k ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); g.fill(); g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 0.6; g.stroke(); g.globalAlpha = 1; };
  d3Boxes = [];
  for (const b of boxes) {
    const { x0, x1, z0, z1, h } = b, col = b.f[2], dim = (d3Pick && d3Pick !== b.f[0]) ? 0.16 : 1, hot = d3Hover === b.s.key;
    const v = { a: P(x0, 0, z0), b: P(x1, 0, z0), c: P(x1, 0, z1), d: P(x0, 0, z1), e: P(x0, h, z0), f: P(x1, h, z0), g: P(x1, h, z1), h: P(x0, h, z1) };
    const F = [[[v.e, v.f, v.g, v.h], [0, 1, 0], 1.18], [[v.a, v.b, v.f, v.e], [0, 0, -1], 0.8], [[v.d, v.c, v.g, v.h], [0, 0, 1], 0.8], [[v.b, v.c, v.g, v.f], [1, 0, 0], 0.62], [[v.a, v.d, v.h, v.e], [-1, 0, 0], 0.62]];
    const polys = [];
    for (const [pts, n, k] of F) { const nz = (-n[0] * sy + n[2] * cy) * cp + n[1] * sp; if (nz > 0.001) { face(pts, shade(hot ? '#7a1f2b' : col, k), dim); polys.push(pts); } }
    d3Boxes.push({ s: b.s, polys, top: v.g });
  }
  // מערכת צירים: X קובץ, Y ההיבט, Z סעיף
  const O = P(ox, 0, oz), ax = [[P(ox + NX * 1.5 + 0.8, 0, oz), 'X · קובץ'], [P(ox, HY + 0.8, oz), 'Y · ' + ASPECTS[aspect][1]], [P(ox, 0, oz + NZ * 0.75 + 0.8), 'Z · סעיף']];
  g.font = '500 12px "IBM Plex Mono", monospace'; g.fillStyle = '#4b4b47'; g.strokeStyle = '#4b4b47'; g.lineWidth = 1.4;
  ax.forEach(([p, t]) => { g.beginPath(); g.moveTo(O[0], O[1]); g.lineTo(p[0], p[1]); g.stroke(); const a = Math.atan2(p[1] - O[1], p[0] - O[0]); g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(p[0] - 8 * Math.cos(a - 0.4), p[1] - 8 * Math.sin(a - 0.4)); g.lineTo(p[0] - 8 * Math.cos(a + 0.4), p[1] - 8 * Math.sin(a + 0.4)); g.closePath(); g.fill(); g.textAlign = p[0] < O[0] ? 'right' : 'left'; g.direction = 'rtl'; g.fillText(t, p[0] + (p[0] < O[0] ? -8 : 8), p[1] - 6); });
  for (let k = 1; k <= 2; k++) { const p = P(ox, HY * k / 2, oz); g.fillStyle = '#8b8a85'; g.textAlign = 'right'; g.direction = 'ltr'; g.fillText(Math.round(vmax * k / 2).toLocaleString('he'), p[0] - 6, p[1] + 4); g.fillRect(p[0] - 3, p[1], 6, 1); }
  // גיזמו: כיוון המצלמה
  const G = (x, y, z) => { const x1 = x * cy + z * sy, z1 = -x * sy + z * cy; return [38 + x1 * 22, H - 38 - (y * cp - z1 * sp) * 22]; };
  [['X', [1, 0, 0], '#b8322a'], ['Y', [0, 1, 0], '#1f7a4b'], ['Z', [0, 0, 1], '#2c5d8f']].forEach(([t, d, col]) => { const p = G(...d), o = G(0, 0, 0); g.strokeStyle = col; g.fillStyle = col; g.lineWidth = 2; g.beginPath(); g.moveTo(o[0], o[1]); g.lineTo(p[0], p[1]); g.stroke(); g.textAlign = 'center'; g.fillText(t, p[0] + (p[0] - o[0]) * 0.3, p[1] + (p[1] - o[1]) * 0.3 + 4); });
}
const inPoly = (pts, x, y) => { let ins = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const a = pts[i], b = pts[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) ins = !ins; } return ins; };
const d3At = (x, y) => { for (let i = d3Boxes.length - 1; i >= 0; i--) if (d3Boxes[i].polys.some((p) => inPoly(p, x, y))) return d3Boxes[i]; return null; };
function d3Init() {
  d3Tools();
  const c = $('#d3');
  if (!d3Ready) {
    d3Ready = true;
    let drag = null, moved = 0; const pts = new Map(); let pinch = 0;
    c.addEventListener('pointerdown', (e) => { c.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); drag = { x: e.clientX, y: e.clientY, pan: d3Mode === 'pan' || e.shiftKey || e.button === 2 }; moved = 0; pinch = 0; });
    c.addEventListener('pointermove', (e) => {
      const r = c.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      if (pts.has(e.pointerId)) pts.set(e.pointerId, [e.clientX, e.clientY]);
      if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) cam.zoom = Math.max(0.4, Math.min(5, cam.zoom * d / pinch)); pinch = d; d3Draw(); return; }
      if (drag) { const dx = e.clientX - drag.x, dy = e.clientY - drag.y; moved += Math.abs(dx) + Math.abs(dy); drag.x = e.clientX; drag.y = e.clientY;
        if (drag.pan) { cam.px += dx; cam.py += dy; } else { cam.yaw += dx * 0.008; cam.pitch = Math.max(0.02, Math.min(1.5607, cam.pitch + dy * 0.008)); }
        $('#d3Tip').hidden = true; d3Draw(); return; }
      const hit = d3At(x, y), tip = $('#d3Tip'), k = hit ? hit.s.key : null;
      if (k !== d3Hover) { d3Hover = k; d3Draw(); }
      c.style.cursor = hit ? 'pointer' : '';
      if (hit) { const s = hit.s; tip.hidden = false; tip.innerHTML = `${esc(fileOf(s.file)[1])} · ${esc(s.title)}<br><b>${s[aspect].toLocaleString('he')}</b> ${ASPECTS[aspect][1]}${s.last ? ` · עדכון ${fmtD(s.last)}` : ''}`; tip.style.left = Math.min(x + 14, r.width - 250) + 'px'; tip.style.top = Math.max(4, y - 50) + 'px'; } else tip.hidden = true;
    });
    const end = (e) => { pts.delete(e.pointerId); if (drag && moved < 5 && e.type === 'pointerup') { const r = c.getBoundingClientRect(), hit = d3At(e.clientX - r.left, e.clientY - r.top); if (hit) location.hash = 'rule-' + hit.s.key; } drag = null; };
    c.addEventListener('pointerup', end); c.addEventListener('pointercancel', end);
    c.addEventListener('pointerleave', () => { if (!drag) { d3Hover = null; $('#d3Tip').hidden = true; d3Draw(); } });
    c.addEventListener('contextmenu', (e) => e.preventDefault());
    c.addEventListener('wheel', (e) => { e.preventDefault(); cam.zoom = Math.max(0.4, Math.min(5, cam.zoom * (e.deltaY < 0 ? 1.1 : 0.9))); d3Draw(); }, { passive: false });
    c.addEventListener('keydown', (e) => { const k = { ArrowLeft: [-0.1, 0], ArrowRight: [0.1, 0], ArrowUp: [0, 0.08], ArrowDown: [0, -0.08] }[e.key]; if (k) { e.preventDefault(); cam.yaw += k[0]; cam.pitch = Math.max(0.02, Math.min(1.5607, cam.pitch + k[1])); d3Draw(); } if (e.key === '+' || e.key === '=') { cam.zoom *= 1.15; d3Draw(); } if (e.key === '-') { cam.zoom *= 0.87; d3Draw(); } });
    new ResizeObserver(d3Size).observe(c);
  }
  const S = data(), top = S.slice().sort((a, b) => b[aspect] - a[aspect])[0];
  if (top) $('#d3Ins').textContent = `הבניין הגבוה: ${top.title}, ${top[aspect].toLocaleString('he')} ${ASPECTS[aspect][1]}`;
  d3Size();
}
function d3Fly(to) { const from = { ...cam }, t0 = performance.now(), still = matchMedia('(prefers-reduced-motion:reduce)').matches; const step = (t) => { const k = still ? 1 : Math.min(1, (t - t0) / 450), e = 1 - Math.pow(1 - k, 3); for (const p in to) cam[p] = from[p] + (to[p] - from[p]) * e; d3Draw(); if (k < 1) requestAnimationFrame(step); }; requestAnimationFrame(step); }
document.addEventListener('click', (e) => {
  const a = e.target.closest('[data-da]'), m = e.target.closest('[data-dm]'), v = e.target.closest('[data-dv]'), z = e.target.closest('[data-dz]'), p = e.target.closest('[data-dp]');
  if (a) { aspect = a.dataset.da; d3Init(); }
  if (m) { d3Mode = m.dataset.dm; d3Tools(); }
  if (v) d3Fly({ yaw: VIEWSET[v.dataset.dv][0], pitch: VIEWSET[v.dataset.dv][1] });
  if (z) { const k = +z.dataset.dz; k ? d3Fly({ zoom: Math.max(0.4, Math.min(5, cam.zoom * k)) }) : d3Fly({ yaw: -0.75, pitch: 0.6, zoom: 1, px: 0, py: 0 }); }
  if (p) { d3Pick = d3Pick === p.dataset.dp ? null : p.dataset.dp; d3Tools(); d3Draw(); }
});

/* ---- היררכיה: קובץ, סעיף, כלל. הקודם, הבא, עולים, יורדים, וחזרה למסך הקודם ---- */
let tr = { d: 0, f: 0, s: 0, i: 0 }, trHist = [];
const LEVEL = ['קובץ', 'סעיף', 'כלל'];
function trCtx() { const S = data(), files = FILES.filter((f) => S.some((s) => s.file === f[0])), f = files[Math.min(tr.f, files.length - 1)], secs = S.filter((s) => s.file === f[0]), s = secs[Math.min(tr.s, secs.length - 1)], it = s.L[Math.min(tr.i, s.L.length - 1)]; return { files, f, secs, s, it, sib: [files, secs, s.L][tr.d], idx: [tr.f, tr.s, tr.i][tr.d] }; }
function trGo(next, keep) { if (!keep) trHist.push({ ...tr }); if (trHist.length > 40) trHist.shift(); tr = { ...tr, ...next }; trRender(); }
function trRender() {
  const c = trCtx(), key = ['f', 's', 'i'][tr.d];
  $('#trTools').innerHTML = `<button type="button" class="chip" data-tr="prev" ${c.idx <= 0 ? 'disabled' : ''} title="הקודם באותה רמה">${I(IC.prev)}<span>הקודם</span></button><button type="button" class="chip" data-tr="next" ${c.idx >= c.sib.length - 1 ? 'disabled' : ''} title="הבא באותה רמה"><span>הבא</span>${I(IC.next)}</button><span class="sep"></span><button type="button" class="chip" data-tr="up" ${tr.d === 0 ? 'disabled' : ''} title="עולים רמה">${I(IC.up)}<span>עולים</span></button><button type="button" class="chip" data-tr="down" ${tr.d === 2 ? 'disabled' : ''} title="יורדים רמה">${I(IC.down)}<span>יורדים</span></button><span class="sep"></span><button type="button" class="chip" data-tr="back" ${trHist.length ? '' : 'disabled'} title="חזרה למסך הקודם">${I(IC.back)}<span>${trHist.length ? 'חזרה אל: ' + esc(trName(trHist[trHist.length - 1]).slice(0, 22)) : 'חזרה'}</span></button>`;
  const sepI = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>`;
  const crumbs = [[0, c.f[1]], [1, c.s.title], [2, 'כלל ' + (tr.i + 1)]].filter(([d]) => d <= tr.d).map(([d, t]) => `<button type="button" data-trd="${d}" ${d === tr.d ? 'aria-current="true"' : ''}>${esc(String(t).slice(0, 34))}</button>`).join(sepI);
  let card = '';
  if (tr.d === 0) card = `<h3><span class="fdot" style="display:inline-block;width:11px;height:11px;background:${c.f[2]};margin-inline-end:8px"></span>${esc(c.f[1])}</h3><p class="src">${c.secs.length} סעיפים, ${c.secs.reduce((a, s) => a + s.n, 0)} כללים. יורדים לסעיף:</p><div class="trkids">${c.secs.slice(0, 9).map((s, j) => `<button type="button" data-trk="${j}"><span>${esc(s.title)}</span><span class="n">${s.n}</span></button>`).join('')}${c.secs.length > 9 ? `<span class="src">ועוד ${c.secs.length - 9}. "יורדים" ואז "הבא" עוברים על כולם.</span>` : ''}</div>`;
  else if (tr.d === 1) card = `<h3>${esc(c.s.title)}</h3>${c.s.ins ? `<p class="ins">${inl(c.s.ins)}</p>` : ''}<p class="src">${c.s.n} כללים בסעיף. יורדים לכלל:</p><div class="trkids">${c.s.L.slice(0, 6).map((x, j) => `<button type="button" data-trk="${j}"><span>${inl(x.text.slice(0, 90))}${x.text.length > 90 ? '…' : ''}</span><span class="n">${j + 1}</span></button>`).join('')}</div>`;
  else card = `<p style="font-size:17px;margin:0">${inl(c.it.text)}</p><p class="src" style="margin-top:10px"><a href="#rule-${c.s.key}">פתיחת הסעיף בדף הכללים, לעריכה</a></p>`;
  $('#trBody').innerHTML = `<div class="crumbs">${crumbs}</div><div class="trpos">${LEVEL[tr.d]} ${c.idx + 1}/${c.sib.length}${tr.d ? ' · ' + esc(tr.d === 1 ? c.f[1] : c.s.title) : ''}</div><div class="trcard" style="--page:${c.f[2]}">${card}</div><p class="src">מקלדת: חצים ימינה ושמאלה לקודם ולבא, למעלה ולמטה לרמה, Backspace לחזרה.</p>`;
  void key;
}
function trName(t) { const save = tr; tr = t; const c = trCtx(); tr = save; return [c.f[1], c.s.title, 'כלל ' + (t.i + 1)][t.d]; }
function trAct(a) {
  const c = trCtx();
  if (a === 'prev' && c.idx > 0) trGo(tr.d === 0 ? { f: tr.f - 1, s: 0, i: 0 } : tr.d === 1 ? { s: tr.s - 1, i: 0 } : { i: tr.i - 1 });
  if (a === 'next' && c.idx < c.sib.length - 1) trGo(tr.d === 0 ? { f: tr.f + 1, s: 0, i: 0 } : tr.d === 1 ? { s: tr.s + 1, i: 0 } : { i: tr.i + 1 });
  if (a === 'up' && tr.d > 0) trGo({ d: tr.d - 1 });
  if (a === 'down' && tr.d < 2) trGo({ d: tr.d + 1 });
  if (a === 'back' && trHist.length) { tr = trHist.pop(); trRender(); }
}
document.addEventListener('click', (e) => {
  const a = e.target.closest('[data-tr]'), d = e.target.closest('[data-trd]'), k = e.target.closest('[data-trk]');
  if (a && !a.disabled) trAct(a.dataset.tr);
  if (d && +d.dataset.trd !== tr.d) trGo({ d: +d.dataset.trd });
  if (k) trGo(tr.d === 0 ? { d: 1, s: +k.dataset.trk, i: 0 } : { d: 2, i: +k.dataset.trk });
});
$('#trBody').addEventListener('keydown', (e) => { const a = { ArrowRight: 'prev', ArrowLeft: 'next', ArrowUp: 'up', ArrowDown: 'down', Backspace: 'back' }[e.key]; if (a) { e.preventDefault(); trAct(a); $('#trBody').focus(); } });

/* ---- טבלה ממוינת ---- */
let tb = { col: 'n', dir: -1, all: false };
const TBC = [['file', 'קובץ', 't'], ['title', 'סעיף', 't'], ['n', 'כללים', 'n'], ['chars', 'תווים', 'n'], ['fresh', 'חדשים', 'n'], ['last', 'עדכון אחרון', 'n']];
function tbRender() {
  const S = data().slice(), col = TBC.find((c) => c[0] === tb.col);
  const val = (s) => (tb.col === 'file' ? fileOf(s.file)[1] : s[tb.col]);
  S.sort((a, b) => (col[2] === 't' ? String(val(a)).localeCompare(String(val(b)), 'he') : val(a) - val(b)) * tb.dir);
  const rows = tb.all ? S : S.slice(0, 10);
  $('#tbIns').textContent = `ממוין לפי ${col[1]}, ${col[2] === 't' ? (tb.dir > 0 ? 'מא׳ עד ת׳' : 'מת׳ עד א׳') : (tb.dir > 0 ? 'מקטן לגדול' : 'מגדול לקטן')}`;
  $('#tbBody').innerHTML = `<table class="sort"><thead><tr>${TBC.map(([k, l]) => `<th scope="col" aria-sort="${tb.col === k ? (tb.dir > 0 ? 'ascending' : 'descending') : 'none'}"><button type="button" data-tbc="${k}" title="מיון לפי ${l}">${l}<span class="arr"><i class="up"></i><i class="dn"></i></span></button></th>`).join('')}</tr></thead><tbody>${rows.map((s) => `<tr data-tbk="${s.key}"><td><span class="fdot" style="background:${fileOf(s.file)[2]}"></span>${esc(fileOf(s.file)[1])}</td><td>${esc(s.title)}</td><td class="n">${s.n}</td><td class="n">${s.chars.toLocaleString('he')}</td><td class="n">${s.fresh || ''}</td><td class="d">${fmtD(s.last)}</td></tr>`).join('')}</tbody></table>${S.length > 10 ? `<button type="button" class="btn tbmore" data-tball>${tb.all ? 'רק 10 הראשונים' : `כל ${S.length} הסעיפים`}</button>` : ''}<p class="src" style="margin-top:8px">חץ למעלה: מקטן לגדול. חץ למטה: מגדול לקטן. החץ הצבוע הוא המיון הפעיל. "חדשים": כללים עם תאריך מ-30 הימים האחרונים. לחיצה על שורה פותחת את הסעיף.</p>`;
}
document.addEventListener('click', (e) => {
  const c = e.target.closest('[data-tbc]'), r = e.target.closest('[data-tbk]');
  if (c) { const k = c.dataset.tbc; tb = k === tb.col ? { ...tb, dir: -tb.dir } : { ...tb, col: k, dir: TBC.find((x) => x[0] === k)[2] === 't' ? 1 : -1 }; tbRender(); }
  else if (e.target.closest('[data-tball]')) { tb.all = !tb.all; tbRender(); }
  else if (r) location.hash = 'rule-' + r.dataset.tbk;
});

/* ================= מאמרים ================= */
const CUT = { cross: ['חתך רוחבי', 'cross', 'נושא אחד, לרוחב כל הקבצים'], micro: ['מיקרו', 'micro', 'כלל אחד, לעומק'], macro: ['מאקרו', 'macro', 'המערכת כולה, ממעוף הציפור'] };
let ART = [], arLoaded = false, arCut = 'all', arNew = 'cross', arBusy = false;
async function arLoad() { try { const r = await fetch(`${SB}/rest/v1/cgh_articles?select=id,created_at,topic,data&order=created_at.desc&limit=60`, { headers: SBH }); if (r.ok) ART = await r.json(); } catch (e) { /* נשאר ריק */ } arLoaded = true; }
const arShown = () => ART.filter((a) => arCut === 'all' || a.data.cut === arCut);
function sheet(a) {
  const d = a.data, c = CUT[d.cut] || CUT.cross, art = d.art;
  return `<article class="a4" style="--c:var(--c-${esc(d.cut)})" data-aid="${a.id}">
  <div class="hero" ${art ? `style="background-image:url('${esc(art.url)}')" data-zoom="${esc(art.url)}" data-cap="${esc([art.title, art.creator, art.date].filter(Boolean).join(' · '))}" title="לחיצה מגדילה את היצירה"` : ''}><div><div class="kick"><i>${c[0]}</i><span>${fmtD(+new Date(a.created_at))}</span><span>האפיון כממשק</span></div><h2>${esc(d.title)}</h2></div></div>
  <div class="body">
    ${d.insight ? `<p class="insight"><mark>${esc(d.insight)}</mark></p>` : ''}
    ${d.lead ? `<p class="lead">${inl(d.lead)}</p>` : ''}
    <div class="cols">${(d.sections || []).map((s) => `<section><h3>${esc(s.h)}</h3><p>${inl(s.p)}</p></section>`).join('')}</div>
    ${d.quote ? `<blockquote>״${esc(d.quote.replace(/^[-*\s]+/, '').replace(/[*=`]/g, ''))}״<cite>מתוך הכללים, מילה במילה</cite></blockquote>` : ''}
    <div class="tail"><div>${d.city ? `<p class="city"><span class="lbl">דימוי מהעיר, לא עובדה</span>${esc(d.city)}</p>` : ''}${d.question ? `<p class="q"><span class="lbl">השאלה לבנייה הבאה</span>${esc(d.question)}</p>` : ''}</div>${(d.haiku || []).length === 3 ? `<p class="haiku">${d.haiku.map(esc).join('<br>')}</p>` : '<span></span>'}</div>
    <div class="foot"><span>מקורות: ${(d.sources || []).map(esc).join(' · ') || 'Claude-GH'}</span><span>${art ? `התמונה: <a href="${esc(art.link || art.url)}" target="_blank" rel="noopener">${esc((art.title || '').slice(0, 50))}</a>, ${esc(art.museum)}, ${esc(art.license)}` : ''} · נכתב ב-${d.engine === 'gemini' ? 'Gemini' : 'Claude'} מתוך הכללים</span></div>
  </div></article>`;
}
function fit(el) { let fs = parseFloat(getComputedStyle(el).fontSize), n = 0; const body = el.querySelector('.body'); while (body.scrollHeight > body.clientHeight + 1 && n++ < 30) { fs *= 0.965; el.style.fontSize = fs + 'px'; } }
function renderArticles() {
  $('#arCuts').innerHTML = chip('data-ac="all"', 'all', 'הכול', arCut === 'all', 'all') + Object.entries(CUT).map(([k, v]) => `<button type="button" class="chip" data-ac="${k}" aria-pressed="${arCut === k}" title="${v[2]}"><i class="cdot" style="background:var(--c-${k})"></i>${I(IC[v[1]])}<span>${v[0]}</span></button>`).join('');
  $('#arNewCut').innerHTML = Object.entries(CUT).map(([k, v]) => `<button type="button" class="chip" data-an="${k}" aria-pressed="${arNew === k}" title="${v[2]}"><i class="cdot" style="background:var(--c-${k})"></i><span>${v[0]}</span></button>`).join('');
  $('#arHint').textContent = `${CUT[arNew][0]}: ${CUT[arNew][2]}. הבינה כותבת רק מתוך שורות הכללים שנמצאו על הנושא, וציטוט נבדק מילה במילה.`;
  if (!arLoaded) { $('#arList').innerHTML = '<div class="empty">טוען מאמרים מהענן</div>'; arLoad().then(() => X.route === 'articles' && renderArticles()); return; }
  const L = arShown(); let cur = L.find((a) => a.id === X.article) || L[0];
  X.article = cur ? cur.id : 0;
  $('#arTitle').textContent = ART.length ? `${ART.length} מאמרים, כל אחד בעמוד אחד` : 'הכללים, כמאמר בעמוד אחד';
  $('#arList').innerHTML = L.length ? L.map((a) => `<button type="button" data-ar="${a.id}" style="--c:var(--c-${esc(a.data.cut)})" aria-current="${a.id === X.article}"><span class="t">${esc(a.data.title)}</span><span class="src">${(CUT[a.data.cut] || CUT.cross)[0]} · ${esc(a.topic)} · ${ago(a.created_at)}</span></button>`).join('') : `<div class="empty">${ART.length ? 'אין עדיין מאמר מהסוג הזה. אפשר ליצור אחד למטה.' : 'עוד אין מאמרים. כותבים נושא למטה, ולוחצים "יצירת מאמר".'}</div>`;
  const i = L.indexOf(cur);
  $('#arPager').innerHTML = cur ? `<button type="button" class="chip" data-arp="-1" ${i <= 0 ? 'disabled' : ''}>${I(IC.prev)}<span>הקודם</span></button><span class="pos">${i + 1}/${L.length} · ${arCut === 'all' ? 'כל המאמרים' : CUT[arCut][0]}</span><span style="display:flex;gap:6px"><button type="button" class="chip" data-arprint="${cur.id}" title="הדפסת המאמר הזה">${I(IC.print)}<span>הדפסה</span></button><button type="button" class="chip" data-arhide="${cur.id}" title="הסרת המאמר">הסרה</button><button type="button" class="chip" data-arp="1" ${i >= L.length - 1 ? 'disabled' : ''}><span>הבא</span>${I(IC.next)}</button></span>` : '';
  $('#arSheet').innerHTML = cur ? sheet(cur) : '';
  const el = $('#arSheet .a4'); if (el) { fit(el); document.fonts && document.fonts.ready.then(() => { el.style.fontSize = ''; fit(el); }); }
}
function context(topic, cut) {
  const S = data(), words = topic.split(/[\s,.;:!?"'()]+/).filter((w) => w.length > 1).map((w) => w.replace(/^[והבלמכש](?=.{3})/, ''));
  const score = (t) => words.reduce((a, w) => a + (t.includes(w) ? 1 : 0), 0);
  const tag = (s) => `[${fileOf(s.file)[1]} · ${s.title}]`;
  const hits = []; S.forEach((s) => s.L.forEach((x) => { const k = score(x.text) + (score(s.title) ? 0.5 : 0); if (k >= 1) hits.push({ s, x, k }); }));
  hits.sort((a, b) => b.k - a.k);
  let L = [];
  if (cut === 'micro') { const by = new Map(); hits.forEach((h) => by.set(h.s, (by.get(h.s) || 0) + h.k)); const best = [...by.entries()].sort((a, b) => b[1] - a[1])[0]; if (best) L = best[0].L.slice(0, 50).map((x) => ({ s: best[0], x })); }
  else if (cut === 'macro') { const head = S.map((s) => `${tag(s)} ${s.n} כללים. ${s.ins || ''}`).join('\n'); return { text: (head + '\n\n' + hits.slice(0, 22).map((h) => `${tag(h.s)} ${h.x.text}`).join('\n')).slice(0, 15500), sources: FILES.map((f) => f[1]), n: S.length }; }
  else L = hits.slice(0, 44);
  return { text: L.map((h) => `${tag(h.s)} ${h.x.text}`).join('\n').slice(0, 15500), sources: [...new Set(L.map((h) => `${fileOf(h.s.file)[1]} · ${h.s.title}`))].slice(0, 8), n: L.length };
}
async function arCreate(topic, cut) {
  if (arBusy) return; const ctx = context(topic, cut);
  if (ctx.n < 3) { toast('לא נמצאו מספיק כללים על הנושא הזה. מנסים מילה אחרת, או מאמר מאקרו'); return; }
  arBusy = true; $('#arForm').classList.add('busy'); $('#arGo').textContent = `כותב מתוך ${ctx.n} ${cut === 'macro' ? 'סעיפים' : 'כללים'}`;
  try {
    const r = await fetch(`${SB}/functions/v1/cgh-article`, { method: 'POST', headers: SBH, body: JSON.stringify({ topic, cut, context: ctx.text, sources: ctx.sources }) });
    const j = await r.json();
    if (!j.ok) throw new Error(j.reason === 'rate' ? 'נוצרו הרבה מאמרים בשעה האחרונה. מנסים שוב בעוד שעה' : /429|quota/.test(j.reason || '') ? 'מכסת הבינה החינמית נגמרה להיום. מנסים שוב מחר' : 'המאמר לא נוצר: ' + (j.reason || 'תקלה'));
    ART.unshift(j.article); X.article = j.article.id; arCut = 'all'; $('#arTopic').value = ''; toast('המאמר נוצר ונשמר בענן');
  } catch (e) { toast(e.message); }
  arBusy = false; $('#arForm').classList.remove('busy'); $('#arGo').textContent = 'יצירת מאמר'; renderArticles();
}
$('#arForm').addEventListener('submit', (e) => { e.preventDefault(); const t = $('#arTopic').value.trim() || (arNew === 'macro' ? 'המערכת כולה' : ''); if (t.length < 2) { toast('כותבים נושא למאמר'); $('#arTopic').focus(); return; } arCreate(t, arNew); });
function printSet(list) {
  const box = $('#arPrintAll'); box.innerHTML = list.map(sheet).join('');
  box.style.cssText = 'display:block;position:absolute;inset-inline-start:-9999px;top:0;width:210mm';
  box.querySelectorAll('.a4').forEach((el) => { el.style.cssText += ';width:210mm;height:297mm;max-width:none;font-size:14pt'; fit(el); });
  box.style.cssText = '';
  document.body.classList.add('print-articles');
  const done = () => { document.body.classList.remove('print-articles'); removeEventListener('afterprint', done); };
  addEventListener('afterprint', done); setTimeout(() => print(), 250);
}
async function download(list) {
  const css = await Promise.all(['style.css', 'extra.css'].map((f) => fetch(f).then((r) => r.text()))).catch(() => ['', '']);
  const html = `<!DOCTYPE html><html lang="he" dir="rtl"><head><meta charset="utf-8"><title>המאמרים של האפיון כממשק</title><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Assistant:wght@300;400;600&family=Chivo:wght@300;500&family=Frank+Ruhl+Libre:wght@400;500&family=IBM+Plex+Mono:wght@400;500&family=IBM+Plex+Sans+Hebrew:wght@300;500;600&display=swap"><style>${css.join('\n')}\nbody{background:#e6e5e0;margin:0;padding:16px;display:grid;gap:16px;justify-content:center}.a4{width:210mm;height:297mm;max-width:none;font-size:14pt}@media print{body{background:#fff;padding:0;gap:0}.a4{box-shadow:none;break-after:page}}</style></head><body>${list.map(sheet).join('')}</body></html>`;
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([html], { type: 'text/html' })); a.download = 'maamarim-haifyun-kememshak.html'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  toast('הקובץ ירד. פותחים אותו, ומדפיסים או שומרים כ-PDF');
}
document.addEventListener('click', async (e) => {
  const c = e.target.closest('[data-ac]'), n = e.target.closest('[data-an]'), a = e.target.closest('[data-ar]'), p = e.target.closest('[data-arp]'), h = e.target.closest('[data-arhide]'), pr = e.target.closest('[data-arprint]'), z = e.target.closest('[data-zoom]');
  if (c) { arCut = c.dataset.ac; renderArticles(); }
  if (n) { arNew = n.dataset.an; renderArticles(); }
  if (a) { X.article = +a.dataset.ar; history.replaceState(null, '', '#article-' + X.article); renderArticles(); if (innerWidth < 900) $('#arSheet').scrollIntoView({ behavior: 'smooth' }); }
  if (p && !p.disabled) { const L = arShown(), i = L.findIndex((x) => x.id === X.article) + +p.dataset.arp; if (L[i]) { X.article = L[i].id; history.replaceState(null, '', '#article-' + X.article); renderArticles(); } }
  if (pr) printSet(ART.filter((x) => x.id === +pr.dataset.arprint));
  if (h) { const id = +h.dataset.arhide; if (h.dataset.sure) { await fetch(`${SB}/rest/v1/rpc/cgh_article_hide`, { method: 'POST', headers: SBH, body: JSON.stringify({ p_id: id }) }); ART = ART.filter((x) => x.id !== id); X.article = 0; renderArticles(); toast('המאמר הוסר'); } else { h.dataset.sure = 1; h.textContent = 'לחיצה נוספת מסירה'; setTimeout(() => { if (h.isConnected) { delete h.dataset.sure; h.textContent = 'הסרה'; } }, 3500); } }
  if (e.target.closest('#arPrint')) { ART.length ? printSet(ART) : toast('עוד אין מאמרים להדפסה'); }
  if (e.target.closest('#arDown')) { ART.length ? download(ART) : toast('עוד אין מאמרים להורדה'); }
  if (z && !e.target.closest('#arPrintAll')) { const o = document.createElement('div'); o.className = 'zoom'; o.innerHTML = `<figure style="margin:0"><img src="${esc(z.dataset.zoom)}" alt=""><p>${esc(z.dataset.cap || '')}</p></figure>`; o.addEventListener('click', () => o.remove()); document.body.append(o); }
  else if (e.target.closest('.zoom')) e.target.closest('.zoom').remove();
});

function render(route) { X.route = route; if (route === 'parts') renderParts(); if (route === 'articles') renderArticles(); }
// הניתוב הראשון רץ לפני שהקובץ הזה נטען, ולכן קוראים כאן את הכתובת פעם אחת.
const h0 = location.hash.slice(1);
if (h0.startsWith('parts-')) X.focus = h0.slice(6);
if (h0.startsWith('article-')) X.article = +h0.slice(8);
const r0 = h0.startsWith('parts') ? 'parts' : h0.startsWith('article') ? 'articles' : '';
if (r0 && CGH.state().docs && CGH.state().docs['CLAUDE.md']) render(r0); else X.route = r0;
}
