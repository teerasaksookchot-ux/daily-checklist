(() => {
'use strict';
const KEY = 'dailyChecklist.v1';
const TKEY = 'dailyChecklist.timer';
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];

/* ================= constants ================= */
const CATS = {
  exercise:{label:'ออกกำลังกาย', color:'#e07a3f'},
  english:{label:'อังกฤษ', color:'#3d7dd8'},
  chinese:{label:'จีน', color:'#d64545'},
  speaking:{label:'ฝึกพูด', color:'#8a5cd1'},
  think:{label:'CT / EQ', color:'#1f9e8f'},
  project:{label:'โปรเจกต์', color:'#6b7b8a'},
  review:{label:'ทบทวน', color:'#b08a2e'},
  rest:{label:'พัก', color:'#7fa35a'},
  other:{label:'อื่น ๆ', color:'#8b8f8c'}
};
const GOAL_CATS = ['exercise','english','chinese','speaking','think','project','review'];
const DEFAULT_GOALS = {exercise:3, english:2, chinese:2, speaking:1, think:1, project:0, review:0};
const MOODS = [
  {v:1, e:'😞', l:'แย่', c:'#d9534f'},
  {v:2, e:'🙁', l:'ไม่ค่อยดี', c:'#e8a33d'},
  {v:3, e:'😐', l:'เฉย ๆ', c:'#a3a39b'},
  {v:4, e:'🙂', l:'ดี', c:'#7cbf6e'},
  {v:5, e:'😄', l:'ดีมาก', c:'#2f8a5f'}
];
const T = (title, cat, min, timer, subs) => ({title, cat, min: min || '', timer: timer || 0, subs: subs || []});
const CN_SUBS = ['ทวนคำศัพท์ (นึกก่อนเปิดดู) 5 นาที', 'ทวนประโยค / ไวยากรณ์ 5 นาที', 'แต่งประโยคด้วยคำที่ทวน 5 นาที'];
const SPEAK_SUBS = ['เลือกหัวข้อจาก Journal', 'อัดเสียงเล่า 1–3 นาที (ไม่อ่านตาม)', 'ฟังแล้วจดจุดที่จะปรับ', 'พูดใหม่อีกรอบ'];
const DEFAULTS = {
  1:[T('ออกกำลังกาย','exercise','เดินเร็ว / ยืดเหยียด 10 นาที'), T('เขียน English Journal','english','เขียน 2–3 ประโยค'), T('อ่าน Journal ออกเสียง','english','อ่าน 1 รอบ')],
  2:[T('โปรเจกต์มหาวิทยาลัย 60–90 นาที','project','ทำ 25 นาที',25), T('ภาษาจีน 15 นาที','chinese','ทบทวนคำศัพท์ 5 นาที',15,CN_SUBS)],
  3:[T('ออกกำลังกาย','exercise','เดินเร็ว / ยืดเหยียด 10 นาที'), T('ภาษาจีน 15 นาที','chinese','ทบทวนคำศัพท์ 5 นาที',15,CN_SUBS)],
  4:[T('โปรเจกต์มหาวิทยาลัย 60–90 นาที','project','ทำ 25 นาที',25), T('ฝึกพูด 10–15 นาที','speaking','เล่าเรื่องจาก Journal 1 นาที',10,SPEAK_SUBS)],
  5:[T('ภาษาจีน 15 นาที','chinese','ทบทวนคำศัพท์ 5 นาที',15,CN_SUBS), T('Critical Thinking หรือ EQ 10 นาที','think','ตอบคำถาม 1 ข้อ หรือบันทึกอารมณ์ 1 เหตุการณ์',10)],
  6:[T('เรียนมวยพื้นฐาน','exercise','ฝึกท่าพื้นฐานที่บ้าน 10 นาที'), T('เขียน English Journal','english','เขียน 2–3 ประโยค'), T('อ่าน Journal ออกเสียง','english','อ่าน 1 รอบ')],
  0:[T('พักผ่อน ฟื้นฟูร่างกาย','rest',''), T('เช็กอินประจำสัปดาห์','review','ดูสรุปสัปดาห์และหน้าสถิติ'), T('ตรวจโปรเจกต์ + วางแผนสัปดาห์หน้า','project','จดงาน 3 อย่างของสัปดาห์หน้า')]
};
const MMIT_SUBS = ['รอบ 1 (~50 นาที)', 'รอบ 2 (~50 นาที)', 'รอบ 3 (~50 นาที ถ้าไหว)'];
const J_EN = () => T('Journal อังกฤษ + อ่านออกเสียง','english','เขียน 2–3 ประโยค');
const J_CN = () => T('Journal จีน 3–5 ประโยค + อ่านออกเสียง','chinese','เขียน 1–2 ประโยค',0,
  ['ใช้คำที่เพิ่งทวนอย่างน้อย 3 คำ', 'อ่านออกเสียง ระวังวรรณยุกต์']);
const EXERCISE = () => T('ออกกำลังกาย','exercise','เดินเร็ว / ยืดเหยียด 10 นาที');
const MMIT = () => T('โปรเจกต์ MMIT 2–3 ชม.','project','ทำ 1 รอบ 25 นาที',0,MMIT_SUBS);
const CN15 = () => T('ภาษาจีน 15 นาที','chinese','ทวนแฟลชการ์ด 5 นาที',15,CN_SUBS);
const PRESETS = [{
  id: 'dec-2026-v3',
  replaces: ['dec-2026', 'dec-2026-v2'],
  updateNote: 'ฉบับแก้: Journal ทุกวัน กำหนดภาษาให้แต่ละวัน',
  until: '2026-12-31',
  title: 'แผนธันวาคม: โปรเจกต์ MMIT มาก่อน',
  points: [
    'ออกกำลังกาย จันทร์ / พุธ / เสาร์ (เสาร์ = มวย)',
    'โปรเจกต์ MMIT อังคาร / พฤหัส / ศุกร์ หลังเลิกงาน 2–3 ชม.',
    'Journal ทุกวัน: จีน พุธ + ศุกร์ (วันเดียวกับที่ทวนจีน) · อังกฤษ วันอื่น',
    'เสาร์: อัดเสียงเล่า Journal โดยไม่อ่านตาม · อาทิตย์: จดคำที่ผิดบ่อยของสัปดาห์',
    'เพิ่มกำหนดการ: ข้อสอบ TOEIC ฉบับฝึก 6 ธ.ค. · สมัครสอบ 13 ธ.ค. · ส่ง MMIT 31 ธ.ค. · สอบ TOEIC ~27 ก.พ.'
  ],
  templates: {
    1:[EXERCISE(), J_EN()],
    2:[MMIT(), J_EN()],
    3:[EXERCISE(), CN15(), J_CN()],
    4:[MMIT(), J_EN()],
    5:[MMIT(), CN15(), J_CN()],
    6:[T('เรียนมวยพื้นฐาน','exercise','ฝึกท่าพื้นฐานที่บ้าน 10 นาที'),
       T('Journal อังกฤษ + อ่านออกเสียง + อัดเสียง','english','เขียน 2–3 ประโยค',0,
         ['เขียน Journal', 'อ่านออกเสียง', 'อัดเสียงเล่าโดยไม่อ่านตาม 1–3 นาที แล้วฟังกลับ'])],
    0:[T('พักผ่อน ฟื้นฟูร่างกาย','rest',''),
       T('Journal อังกฤษ: สรุปสัปดาห์ + อ่านออกเสียง','english','เขียน 2–3 ประโยค'),
       T('เช็กอินประจำสัปดาห์','review','ดูสรุปสัปดาห์และหน้าสถิติ',0,
         ['ดูสรุปสัปดาห์และหน้าสถิติ', 'อ่าน Journal ทั้งสัปดาห์ จดคำ/ประโยคที่ผิดบ่อย 3 ข้อ', 'เช็กความคืบหน้า MMIT + วางแผนสัปดาห์หน้า'])]
  },
  goals: {exercise: 3, english: 5, chinese: 2, speaking: 0, think: 0, project: 3, review: 0},
  deadlines: [
    {title: 'ทำข้อสอบ TOEIC ฉบับฝึก (วัดคะแนนตั้งต้น ~2 ชม.)', date: '2026-12-06', color: 'yellow'},
    {title: 'เช็กรอบสอบ + สมัครสอบ TOEIC รอบปลาย ก.พ.', date: '2026-12-13', color: 'yellow'},
    {title: 'ส่งโปรเจกต์ MMIT', date: '2026-12-31', color: 'red'},
    {title: 'เริ่มเตรียม TOEIC เต็มที่', date: '2027-01-04', color: 'green'},
    {title: 'สอบ TOEIC (แก้วันตามรอบที่จองได้)', date: '2027-02-27', color: 'red'}
  ]
}];
const DL_COLORS = {
  red:{l:'สำคัญมาก', c:'#d64545', rank:3},
  yellow:{l:'ปานกลาง', c:'#e0a526', rank:2},
  green:{l:'สบาย ๆ', c:'#3a9a5f', rank:1}
};
const WEEK_ORDER = [1,2,3,4,5,6,0];
const DOW_SHORT = {1:'จ',2:'อ',3:'พ',4:'พฤ',5:'ศ',6:'ส',0:'อา'};
const DOW_LONG = {1:'จันทร์',2:'อังคาร',3:'พุธ',4:'พฤหัสบดี',5:'ศุกร์',6:'เสาร์',0:'อาทิตย์'};

/* ================= helpers ================= */
const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad = n => String(n).padStart(2, '0');
const keyOf = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const fromKey = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const todayKey = () => keyOf(new Date());
const clone = o => JSON.parse(JSON.stringify(o));
const dayDiff = (a, b) => Math.round((fromKey(b) - fromKey(a)) / 86400000);
const fmtShort = k => fromKey(k).toLocaleDateString('th-TH', {day: 'numeric', month: 'short'});
const weekKeys = k => { const d = fromKey(k); const mon = addDays(d, -((d.getDay() + 6) % 7)); return [0,1,2,3,4,5,6].map(i => keyOf(addDays(mon, i))); };
const catOf = c => CATS[c] || CATS.other;

/* ================= state ================= */
function defaultTemplates(){
  const o = {};
  for (let d = 0; d < 7; d++) o[d] = DEFAULTS[d].map(t => ({id: uid(), ...clone(t)}));
  return o;
}
function valid(s){
  return s && typeof s === 'object' && s.templates && s.days && typeof s.days === 'object' &&
    [0,1,2,3,4,5,6].every(d => Array.isArray(s.templates[d]));
}
function migrate(s){
  const extras = {};
  Object.values(DEFAULTS).flat().forEach(t => { extras[t.title] = t; });
  const fix = t => {
    const ex = extras[t.title];
    if (!Array.isArray(t.subs)) t.subs = ex ? ex.subs.slice() : [];
    if (typeof t.timer !== 'number') t.timer = ex ? ex.timer : 0;
    if (!CATS[t.cat]) t.cat = 'other';
    if (t.min == null) t.min = '';
  };
  if (!s.goals || typeof s.goals !== 'object') s.goals = {...DEFAULT_GOALS};
  GOAL_CATS.forEach(c => { if (typeof s.goals[c] !== 'number') s.goals[c] = DEFAULT_GOALS[c]; });
  if (!Array.isArray(s.flex)) s.flex = [];
  if (!s.presets || typeof s.presets !== 'object') s.presets = {};
  if (!Array.isArray(s.deadlines)) s.deadlines = [];
  s.deadlines.forEach(x => { if (!DL_COLORS[x.color]) x.color = 'red'; });
  Object.values(s.templates).forEach(l => l.forEach(fix));
  s.flex.forEach(f => { fix(f); if (!(f.perWeek >= 1)) f.perWeek = 3; });
  Object.values(s.days).forEach(d => {
    if (!Array.isArray(d.tasks)) d.tasks = [];
    d.tasks.forEach(fix);
    d.status = d.status || {}; d.flex = d.flex || {}; d.sub = d.sub || {};
  });
  s.v = 2;
  return s;
}
function load(){
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) { const s = JSON.parse(raw); if (valid(s)) return migrate(s); }
  } catch (e) {}
  return migrate({v: 2, templates: defaultTemplates(), days: {}});
}
let state = load();
function save(){
  let ok = true;
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { ok = false; }
  $('#warn').hidden = ok;
}
try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (e) {}

/* ---- undo ---- */
let undoSnap = null, toastTimer = null;
function commit(label, fn){
  const before = JSON.stringify(state);
  fn();
  save();
  renderAll();
  if (label) showToast(label, before);
}
function showToast(label, before){
  undoSnap = before;
  $('#toastMsg').textContent = label;
  $('#toast').hidden = false; document.body.classList.add('has-toast');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(hideToast, 6000);
}
function hideToast(){ $('#toast').hidden = true; document.body.classList.remove('has-toast'); undoSnap = null; }
$('#undoBtn').onclick = () => {
  if (!undoSnap) return;
  state = migrate(JSON.parse(undoSnap));
  save(); hideToast(); renderAll();
  if (!$('#settings').hidden) renderSettings();
};

/* ================= day data ================= */
function peekDay(k){
  return state.days[k] || {tasks: clone(state.templates[fromKey(k).getDay()]), status: {}, flex: {}, sub: {}, note: '', reflect: '', mood: 0};
}
function editDay(k){
  if (!state.days[k]) state.days[k] = peekDay(k);
  return state.days[k];
}
function flexDoneIds(d){ return Object.keys(d.flex || {}).filter(id => state.flex.some(f => f.id === id)); }
function progress(k){
  const d = state.days[k];
  if (!d) return null;
  const fixedDone = d.tasks.filter(t => d.status[t.id]).length;
  const flexDone = flexDoneIds(d).length;
  const total = d.tasks.length + flexDone;
  if (!total) return null;
  return {done: fixedDone + flexDone, total};
}
function catsDone(k){
  const d = state.days[k]; const s = new Set();
  if (!d) return s;
  d.tasks.forEach(t => { if (d.status[t.id]) s.add(t.cat); });
  state.flex.forEach(f => { if (d.flex && d.flex[f.id]) s.add(f.cat); });
  return s;
}
const flexWeekCount = (id, k) => weekKeys(k).filter(x => state.days[x] && state.days[x].flex && state.days[x].flex[id]).length;
const firstDay = () => Object.keys(state.days).sort()[0] || null;

/* ================= view state ================= */
let view = 'today';
let selected = todayKey();
let calMonth = (() => { const t = new Date(); return new Date(t.getFullYear(), t.getMonth(), 1); })();
let statMonth = new Date(calMonth);
let tplDay = new Date().getDay();
let barSel = null;

function setView(v){
  view = v;
  ['today','stats','notes'].forEach(n => { $('#view-' + n).hidden = n !== v; });
  $$('.tab').forEach(b => b.setAttribute('aria-current', b.dataset.view === v ? 'page' : 'false'));
  $('#viewTitle').textContent = {today: 'เช็กลิสต์ประจำวัน', stats: 'สถิติ', notes: 'บันทึกย้อนหลัง'}[v];
  window.scrollTo(0, 0);
  renderAll();
}
$$('.tab').forEach(b => b.onclick = () => setView(b.dataset.view));

/* ================= render: today ================= */
function renderCalendar(){
  const y = calMonth.getFullYear(), m = calMonth.getMonth();
  $('#monthLabel').textContent = calMonth.toLocaleDateString('th-TH', {month: 'long', year: 'numeric'});
  const offset = (new Date(y, m, 1).getDay() + 6) % 7;
  const dim = new Date(y, m + 1, 0).getDate();
  const tk = todayKey();
  const dlTop = {};
  state.deadlines.filter(x => !x.done).forEach(x => {
    const cur = dlTop[x.date];
    if (!cur || DL_COLORS[x.color].rank > DL_COLORS[cur].rank) dlTop[x.date] = x.color;
  });
  let html = '';
  for (let i = 0; i < offset; i++) html += '<div class="cell empty"></div>';
  for (let d = 1; d <= dim; d++){
    const k = keyOf(new Date(y, m, d));
    const pr = progress(k);
    const p = pr ? Math.round(pr.done / pr.total * 100) : 0;
    const mood = state.days[k] && state.days[k].mood;
    const cls = ['cell'];
    if (k === tk) cls.push('today');
    if (k === selected) cls.push('sel');
    if (pr && pr.done === pr.total) cls.push('full');
    if (k > tk) cls.push('future');
    let label = `${d} ${calMonth.toLocaleDateString('th-TH', {month: 'long'})}`;
    if (pr) label += ` ทำแล้ว ${pr.done} จาก ${pr.total}`;
    if (mood) label += ` อารมณ์${MOODS[mood - 1].l}`;
    if (dlTop[k]) label += ` มีกำหนดการ (${DL_COLORS[dlTop[k]].l})`;
    const marks = (mood ? `<i style="background:${MOODS[mood - 1].c}"></i>` : '') + (dlTop[k] ? `<i class="dl" style="background:${DL_COLORS[dlTop[k]].c}"></i>` : '');
    html += `<button class="${cls.join(' ')}" data-k="${k}" style="--p:${p}" aria-label="${esc(label)}"><span class="ring"><span>${d}</span></span><span class="marks">${marks}</span></button>`;
  }
  $('#grid').innerHTML = html;
}

function countdown(date){
  const n = dayDiff(todayKey(), date);
  if (n < 0) return {t: `เลยมา ${-n} วัน`, cls: 'over'};
  if (n === 0) return {t: 'วันนี้', cls: 'near'};
  if (n === 1) return {t: 'พรุ่งนี้', cls: 'near'};
  return {t: `อีก ${n} วัน`, cls: n <= 3 ? 'near' : ''};
}
function renderDeadlines(){
  const list = state.deadlines.filter(x => !x.done).sort((a, b) => a.date.localeCompare(b.date) || DL_COLORS[b.color].rank - DL_COLORS[a.color].rank);
  $('#dlList').innerHTML = list.length ? list.map(x => {
    const c = countdown(x.date); const col = DL_COLORS[x.color];
    return `<li class="dlitem" data-id="${esc(x.id)}" style="--dc:${col.c}">
      <button class="check" data-act="dldone" aria-label="เสร็จแล้ว: ${esc(x.title)}"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></button>
      <button class="t" data-act="dledit" aria-label="แก้ไข ${esc(x.title)}"><div>${esc(x.title)}</div>
        <span class="when">${fromKey(x.date).toLocaleDateString('th-TH', {weekday: 'short', day: 'numeric', month: 'short'})} · <span class="imp"><i class="cdot"></i>${col.l}</span></span></button>
      <span class="cd ${c.cls}">${c.t}</span>
      <button class="act" data-act="dldel" aria-label="ลบ ${esc(x.title)}">×</button></li>`;
  }).join('') : '<li class="empty">ยังไม่มีกำหนดการ กด “+ เพิ่ม” เพื่อใส่วันสอบ วันส่งงาน หรือนัดหมาย</li>';
}

function taskHTML(t, st, kind, extra){
  const c = catOf(t.cat);
  const d = peekDay(selected);
  const subsDone = (kind === 'fixed' && d.sub[t.id]) || [];
  const minBtn = t.min
    ? `<button class="minbtn" data-act="min">${st === 'min' ? '↺ ยกเลิก “ขั้นต่ำ”' : 'ขั้นต่ำ: ' + esc(t.min)}</button>` : '';
  const subs = (kind === 'fixed' && t.subs.length)
    ? `<ul class="subs">${t.subs.map((s, i) => {
        const on = subsDone.includes(i);
        return `<li><button class="subchk ${on ? 'on' : ''}" data-act="sub" data-i="${i}" aria-pressed="${on}"><b>✓</b><span>${esc(s)}</span></button></li>`;
      }).join('')}</ul>` : '';
  return `<li class="task ${st || ''}" data-id="${esc(t.id)}" data-kind="${kind}">
    ${kind === 'fixed' ? '<span class="handle" aria-hidden="true">⠿</span>' : ''}
    <button class="check" data-act="toggle" aria-pressed="${st ? 'true' : 'false'}" aria-label="${esc(t.title)}">
      <svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></button>
    <div class="body">
      <div class="title">${esc(t.title)}</div>
      <div class="meta"><span class="chip"><i style="background:${c.color}"></i>${c.label}</span>
        ${t.timer ? `<span class="chip">⏱ ${t.timer} นาที</span>` : ''}
        ${extra || ''}
        ${st === 'min' ? '<span class="badge">ทำขั้นต่ำแล้ว</span>' : ''}</div>
      ${subs}${minBtn}
    </div>
    ${t.timer ? `<button class="act play" data-act="timer" aria-label="จับเวลา ${t.timer} นาที">▶</button>` : ''}
    <button class="act" data-act="edit" aria-label="แก้ไข ${esc(t.title)}">✎</button>
  </li>`;
}

function relLabel(k){
  return {0: 'วันนี้', [-1]: 'เมื่อวาน', 1: 'พรุ่งนี้'}[dayDiff(todayKey(), k)] || '';
}

function renderDay(){
  const date = fromKey(selected);
  const d = peekDay(selected);
  $('#dayTitle').textContent = date.toLocaleDateString('th-TH', {weekday: 'long', day: 'numeric', month: 'long'});
  const rel = relLabel(selected);
  $('#relDay').hidden = !rel; $('#relDay').textContent = rel;

  // fixed tasks
  $('#tasks').innerHTML = d.tasks.length
    ? d.tasks.map(t => taskHTML(t, d.status[t.id], 'fixed')).join('')
    : '<li class="emptymsg">ไม่มีรายการประจำวันนี้</li>';

  // flexible habits
  const show = [], met = [];
  state.flex.forEach(f => {
    const st = d.flex && d.flex[f.id];
    const n = flexWeekCount(f.id, selected);
    if (st || n < f.perWeek) show.push({f, st, n}); else met.push(f);
  });
  $('#flexWrap').hidden = !state.flex.length;
  $('#flexList').innerHTML = show.map(({f, st, n}) =>
    taskHTML(f, st, 'flex', `<span class="badge ${n >= f.perWeek ? 'ok' : ''}">สัปดาห์นี้ ${n}/${f.perWeek}</span>`)).join('');
  $('#flexDone').hidden = !met.length;
  $('#flexDone').textContent = met.length ? 'ครบเป้าสัปดาห์นี้แล้ว ✓ ' + met.map(f => f.title).join(', ') : '';

  const flexDone = flexDoneIds(d).length;
  const done = d.tasks.filter(t => d.status[t.id]).length + flexDone;
  const total = d.tasks.length + flexDone;
  $('#dayCount').textContent = `${done}/${total}`;
  $('#dayBar').style.width = (total ? done / total * 100 : 0) + '%';

  $('#moods').innerHTML = MOODS.map(m =>
    `<button role="radio" aria-checked="${d.mood === m.v}" data-v="${m.v}" aria-label="${m.l}" title="${m.l}">${m.e}</button>`).join('');
  if (document.activeElement !== $('#note')) $('#note').value = d.note || '';
  $('#reflectWrap').hidden = date.getDay() !== 0;
  if (document.activeElement !== $('#reflect')) $('#reflect').value = d.reflect || '';
}

function renderWeek(){
  const keys = weekKeys(selected);
  $('#weekRange').textContent = `${fmtShort(keys[0])} – ${fmtShort(keys[6])}`;
  const counts = {}; const active = [];
  keys.forEach(k => {
    const cats = catsDone(k);
    active.push(cats.size > 0);
    cats.forEach(c => { counts[c] = (counts[c] || 0) + 1; });
  });
  const goals = GOAL_CATS.filter(c => state.goals[c] > 0);
  $('#goals').innerHTML = goals.length ? goals.map(c => {
    const g = state.goals[c]; const n = counts[c] || 0; const met = n >= g;
    return `<div class="goal ${met ? 'met' : ''}"><span>${catOf(c).label}</span>
      <div class="meter" role="img" aria-label="${n} จาก ${g}"><div style="width:${Math.min(n / g, 1) * 100}%"></div></div>
      <b>${n}/${g}${met ? ' ✓' : ''}</b></div>`;
  }).join('') : '<p class="hint">ยังไม่ได้ตั้งเป้า ไปตั้งได้ที่ ⚙︎</p>';
  const nActive = active.filter(Boolean).length;
  $('#activeDots').innerHTML = `<span>ลงมือทำอย่างน้อย 1 อย่าง: <b>${nActive}/7</b> วัน</span>` +
    keys.map((k, i) => `<i class="${active[i] ? 'on' : ''}" title="${DOW_SHORT[WEEK_ORDER[i]]}"></i>`).join('');
}

/* ================= render: stats ================= */
function strength(cat){
  const goal = state.goals[cat] || 0; const first = firstDay();
  if (!goal || !first) return null;
  const curStart = weekKeys(todayKey())[0];
  let wk = weekKeys(first)[0]; let s = 0; const series = [];
  while (wk <= curStart){
    const n = weekKeys(wk).filter(k => catsDone(k).has(cat)).length;
    const ratio = Math.min(n / goal, 1);
    const partial = wk === curStart && ratio < 1;
    if (!partial) s = s * 0.65 + ratio * 0.35;
    series.push({ratio, partial});
    wk = keyOf(addDays(fromKey(wk), 7));
  }
  return {score: s, started: series.some(w => !w.partial), series: series.slice(-8)};
}

function monthKeys(monthDate, clipToToday){
  const y = monthDate.getFullYear(), m = monthDate.getMonth();
  const dim = new Date(y, m + 1, 0).getDate(); const tk = todayKey(); const first = firstDay();
  const out = [];
  for (let d = 1; d <= dim; d++){
    const k = keyOf(new Date(y, m, d));
    if (clipToToday && (k > tk || !first || k < first)) continue;
    out.push(k);
  }
  return out;
}

function renderStats(){
  $('#statMonthLabel').textContent = statMonth.toLocaleDateString('th-TH', {month: 'long', year: 'numeric'});
  const keys = monthKeys(statMonth, true);
  const allKeys = monthKeys(statMonth, false);
  const tk = todayKey();

  // tiles
  const pct = k => { const p = progress(k); return p ? p.done / p.total : 0; };
  const active = keys.filter(k => catsDone(k).size > 0).length;
  const avg = keys.length ? keys.reduce((a, k) => a + pct(k), 0) / keys.length : 0;
  const moods = keys.map(k => state.days[k] && state.days[k].mood).filter(Boolean);
  const moodAvg = moods.length ? moods.reduce((a, b) => a + b, 0) / moods.length : 0;
  $('#statTiles').innerHTML = `
    <div class="tile"><b>${active}<small style="font-size:14px;color:var(--muted)">/${keys.length}</small></b><span>วันที่ลงมือทำ</span></div>
    <div class="tile"><b>${Math.round(avg * 100)}%</b><span>ทำได้เฉลี่ยต่อวัน</span></div>
    <div class="tile"><b>${moodAvg ? MOODS[Math.round(moodAvg) - 1].e + ' ' + moodAvg.toFixed(1) : '–'}</b><span>อารมณ์เฉลี่ย</span></div>`;

  // daily bars
  $('#dayBars').innerHTML = allKeys.map(k => {
    const p = progress(k); const future = k > tk;
    const h = p ? Math.max(p.done / p.total * 100, p.done ? 4 : 0) : 0;
    return `<button class="${future ? 'future' : ''} ${p ? '' : 'nodata'} ${k === barSel ? 'on' : ''}" data-k="${k}" aria-label="${fmtShort(k)} ${p ? Math.round(p.done / p.total * 100) + '%' : 'ไม่มีข้อมูล'}"><i style="height:${h}%"></i></button>`;
  }).join('');
  $('#dayAxis').innerHTML = `<span>1</span><span>${Math.ceil(allKeys.length / 2)}</span><span>${allKeys.length}</span>`;
  updateBarTip();

  // strength
  const sc = GOAL_CATS.filter(c => state.goals[c] > 0).map(c => ({c, r: strength(c)})).filter(x => x.r);
  $('#strengthList').innerHTML = sc.length ? sc.map(({c, r}) => `
    <div class="str"><span><i style="display:inline-block;width:8px;height:8px;border-radius:50%;background:${catOf(c).color};margin-right:6px"></i>${catOf(c).label}</span>
      <b>${r.started ? Math.round(r.score * 100) + '%' : '–'}</b>
      <div class="spark" role="img" aria-label="สัดส่วนที่ทำได้ 8 สัปดาห์ล่าสุด">${r.series.map(w => `<i class="${w.partial ? 'partial' : ''}" style="height:${Math.max(w.ratio * 100, 8)}%"></i>`).join('')}</div>
    </div>`).join('') + (sc.some(x => !x.r.started) ? '<p class="hint">“–” = ยังไม่จบสัปดาห์แรก คะแนนจะเริ่มนับเมื่อจบสัปดาห์ หรือเมื่อทำครบเป้าของสัปดาห์นี้</p>' : '')
    : '<p class="hint">เริ่มติ๊กรายการก่อน แล้วคะแนนจะค่อย ๆ ขึ้นตามความสม่ำเสมอ</p>';

  // category table
  const prev = new Date(statMonth.getFullYear(), statMonth.getMonth() - 1, 1);
  const prevKeys = monthKeys(prev, true);
  const cnt = (ks, c) => ks.filter(k => catsDone(k).has(c)).length;
  const rows = Object.keys(CATS).filter(c => c !== 'rest').map(c => {
    const n = cnt(keys, c), pn = cnt(prevKeys, c);
    const goal = state.goals[c] || 0;
    if (!n && !pn && !goal) return '';
    const diff = n - pn;
    return `<tr><td>${catOf(c).label}</td><td>${n}</td><td>${goal || '–'}</td>
      <td>${pn} <span class="${diff > 0 ? 'up' : diff < 0 ? 'down' : ''}">${diff > 0 ? '▲' + diff : diff < 0 ? '▼' + -diff : ''}</span></td></tr>`;
  }).join('');
  $('#catTable').innerHTML = `<thead><tr><th>หมวด</th><th>เดือนนี้ (วัน)</th><th>เป้า/สัปดาห์</th><th>เดือนก่อน</th></tr></thead><tbody>${rows || '<tr><td colspan="4">ยังไม่มีข้อมูล</td></tr>'}</tbody>`;

  // mood insight
  const withMood = keys.filter(k => state.days[k] && state.days[k].mood);
  const good = withMood.filter(k => state.days[k].mood >= 4), low = withMood.filter(k => state.days[k].mood <= 2);
  const avgOf = ks => ks.length ? Math.round(ks.reduce((a, k) => a + pct(k), 0) / ks.length * 100) : null;
  if (withMood.length < 3){
    $('#moodInsight').innerHTML = `<p class="hint">บันทึกอารมณ์อย่างน้อย 3 วันในเดือนนี้ แล้วจะเห็นว่าอารมณ์กับการลงมือทำสัมพันธ์กันไหม (ตอนนี้ ${withMood.length} วัน)</p>`;
  } else {
    const g = avgOf(good), l = avgOf(low);
    $('#moodInsight').innerHTML = `
      <p class="insight">วันอารมณ์ดี 🙂😄 (${good.length} วัน): ทำได้เฉลี่ย <b>${g == null ? '–' : g + '%'}</b></p>
      <p class="insight">วันอารมณ์ไม่ดี 😞🙁 (${low.length} วัน): ทำได้เฉลี่ย <b>${l == null ? '–' : l + '%'}</b></p>
      <p class="hint">${g != null && l != null && g - l >= 20 ? 'วันที่อารมณ์ไม่ดีมักทำได้น้อยลง ลองใช้ “ขั้นต่ำ” ในวันแบบนั้น แทนการข้ามไปเลย' : 'เป็นข้อสังเกตจากข้อมูลของคุณเอง ไม่ใช่ข้อสรุปตายตัว'}</p>`;
  }
}
function updateBarTip(){
  if (!barSel || !monthKeys(statMonth, false).includes(barSel)){ $('#barTip').textContent = 'แตะแท่งเพื่อดูรายละเอียดของวันนั้น'; return; }
  const p = progress(barSel); const d = state.days[barSel];
  const mood = d && d.mood ? ' · ' + MOODS[d.mood - 1].e : '';
  $('#barTip').textContent = `${fromKey(barSel).toLocaleDateString('th-TH', {weekday: 'short', day: 'numeric', month: 'short'})} · ` +
    (p ? `${p.done}/${p.total} (${Math.round(p.done / p.total * 100)}%)` : 'ไม่ได้บันทึก') + mood;
}
$('#dayBars').addEventListener('click', e => {
  const b = e.target.closest('[data-k]'); if (!b) return;
  barSel = barSel === b.dataset.k ? null : b.dataset.k;
  $$('#dayBars button').forEach(x => x.classList.toggle('on', x.dataset.k === barSel));
  updateBarTip();
});
$('#statPrev').onclick = () => { statMonth = new Date(statMonth.getFullYear(), statMonth.getMonth() - 1, 1); renderStats(); };
$('#statNext').onclick = () => { statMonth = new Date(statMonth.getFullYear(), statMonth.getMonth() + 1, 1); renderStats(); };

/* ================= render: notes ================= */
function renderNotes(){
  const q = $('#search').value.trim();
  const ql = q.toLowerCase();
  const keys = Object.keys(state.days).filter(k => {
    const d = state.days[k];
    return (d.note && d.note.trim()) || (d.reflect && d.reflect.trim()) || d.mood;
  }).sort().reverse();
  const hits = keys.filter(k => !ql || ((state.days[k].note || '') + '\n' + (state.days[k].reflect || '')).toLowerCase().includes(ql));
  const re = q ? new RegExp(esc(q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi') : null;
  const hl = s => { const e = esc(s); return re ? e.replace(re, m => `<mark>${m}</mark>`) : e; };
  $('#notesCount').textContent = q ? `พบ ${hits.length} วัน จากทั้งหมด ${keys.length} วัน` : `บันทึกทั้งหมด ${keys.length} วัน · แตะเพื่อเปิดวันนั้น`;
  $('#notesList').innerHTML = hits.length ? hits.map(k => {
    const d = state.days[k];
    return `<li><button class="note" data-k="${k}">
      <div class="d"><span>${fromKey(k).toLocaleDateString('th-TH', {weekday: 'short', day: 'numeric', month: 'short', year: 'numeric'})}</span><span>${d.mood ? MOODS[d.mood - 1].e : ''}</span></div>
      ${d.note && d.note.trim() ? `<p>${hl(d.note)}</p>` : ''}
      ${d.reflect && d.reflect.trim() ? `<p class="r">เช็กอิน: ${hl(d.reflect)}</p>` : ''}
    </button></li>`;
  }).join('') : `<li class="card hint">${q ? 'ไม่พบคำนี้ในบันทึก' : 'ยังไม่มีบันทึก เขียนได้ที่ด้านล่างของหน้า “วันนี้”'}</li>`;
}
$('#search').addEventListener('input', renderNotes);
$('#notesList').addEventListener('click', e => {
  const b = e.target.closest('[data-k]'); if (!b) return;
  selected = b.dataset.k; const d = fromKey(selected); calMonth = new Date(d.getFullYear(), d.getMonth(), 1);
  setView('today');
});

/* ================= plan presets ================= */
function mergeDayWithTemplate(k){
  const d = editDay(k);
  const tpl = clone(state.templates[fromKey(k).getDay()]);
  const tplIds = new Set(tpl.map(t => t.id));
  const allTplIds = new Set(Object.values(state.templates).flat().map(t => t.id));
  const extras = d.tasks.filter(t => !tplIds.has(t.id) && (!allTplIds.has(t.id) || d.status[t.id]));
  d.tasks = tpl.concat(extras);
  Object.keys(d.status).forEach(id => { if (!d.tasks.some(t => t.id === id)) delete d.status[id]; });
}
function applyPreset(p){
  commit(`ใช้${p.title.split(':')[0]}แล้ว`, () => {
    const oldIds = new Set(Object.values(state.templates).flat().map(t => t.id));
    state.templates = {};
    for (let d = 0; d < 7; d++) state.templates[d] = p.templates[d].map(t => ({id: uid(), ...clone(t)}));
    Object.assign(state.goals, p.goals);
    p.deadlines.forEach(x => {
      if (!state.deadlines.some(y => y.title === x.title && !y.done)) state.deadlines.push({id: uid(), ...x, done: false});
    });
    // refresh today and future days that were saved from the old schedule; keep ticked items and one-off tasks
    const tk = todayKey();
    Object.keys(state.days).filter(k => k >= tk).forEach(k => {
      const d = state.days[k];
      const oldTicked = d.tasks.filter(t => oldIds.has(t.id) && d.status[t.id]).map(t => ({t, st: d.status[t.id], sub: d.sub[t.id]}));
      d.tasks = d.tasks.filter(t => !oldIds.has(t.id));
      mergeDayWithTemplate(k);
      // carry ticks over to the new task with the same name; keep the old task if there is no match
      oldTicked.forEach(({t, st, sub}) => {
        const n = d.tasks.find(x => x.title === t.title && !d.status[x.id]);
        if (n){ d.status[n.id] = st; if (sub) d.sub[n.id] = sub; }
        else { d.tasks.push(t); d.status[t.id] = st; if (sub) d.sub[t.id] = sub; }
      });
    });
    state.presets[p.id] = 'applied';
  });
}
function renderPresetBanner(){
  const tk = todayKey();
  const p = PRESETS.find(x => !state.presets[x.id] && tk <= x.until);
  const el = $('#presetBanner');
  el.hidden = !p;
  if (!p) return;
  const isUpdate = (p.replaces || []).some(id => state.presets[id] === 'applied');
  el.innerHTML = `<h3>${isUpdate ? 'อัปเดตแผน' : 'มีแผนใหม่'}: ${esc(p.title)}</h3>
    ${isUpdate ? `<p class="hint" style="margin-top:4px">${esc(p.updateNote)}</p>` : ''}
    <ul>${p.points.map(s => `<li>${esc(s)}</li>`).join('')}</ul>
    <p class="hint">จะแทนตารางประจำสัปดาห์เดิม รายการที่ติ๊กไปแล้วยังอยู่ และกด “เลิกทำ” ได้ถ้าเปลี่ยนใจ</p>
    <div class="stack" style="margin-top:10px"><button class="btn primary" data-preset="${p.id}" data-act="apply">ใช้แผนนี้</button>
    <button class="btn" data-preset="${p.id}" data-act="skip">ไม่ใช้</button></div>`;
}
function onPresetClick(e){
  const b = e.target.closest('[data-preset]'); if (!b) return;
  const p = PRESETS.find(x => x.id === b.dataset.preset); if (!p) return;
  if (b.dataset.act === 'skip') commit(null, () => { state.presets[p.id] = 'dismissed'; });
  else { applyPreset(p); if (!$('#settings').hidden) renderSettings(); }
}
$('#presetBanner').addEventListener('click', onPresetClick);
$('#presetList').addEventListener('click', onPresetClick);

function renderAll(){
  if (view === 'today'){ renderPresetBanner(); renderCalendar(); renderDeadlines(); renderDay(); renderWeek(); }
  else if (view === 'stats') renderStats();
  else renderNotes();
  renderPill();
}

/* ================= drag to reorder ================= */
function enableDrag(list, onDone){
  list.addEventListener('pointerdown', e => {
    const h = e.target.closest('.handle'); if (!h) return;
    const item = h.closest('[data-id]'); if (!item) return;
    e.preventDefault();
    try { h.setPointerCapture(e.pointerId); } catch (err) {}
    const grab = e.clientY - item.getBoundingClientRect().top;
    const startOrder = [...list.children].map(x => x.dataset.id).join();
    item.classList.add('dragging');
    const move = ev => {
      const y = ev.clientY;
      const sibs = [...list.children].filter(x => x !== item && x.dataset.id);
      let before = null;
      for (const s of sibs){ const r = s.getBoundingClientRect(); if (y < r.top + r.height / 2){ before = s; break; } }
      if (item.nextElementSibling !== before) list.insertBefore(item, before);
      item.style.transform = 'none';
      const nat = item.getBoundingClientRect().top;
      item.style.transform = `translateY(${y - grab - nat}px)`;
    };
    const up = () => {
      h.removeEventListener('pointermove', move); h.removeEventListener('pointerup', up); h.removeEventListener('pointercancel', up);
      item.classList.remove('dragging'); item.style.transform = '';
      const ids = [...list.children].map(x => x.dataset.id).filter(Boolean);
      if (ids.join() !== startOrder) onDone(ids);
    };
    h.addEventListener('pointermove', move); h.addEventListener('pointerup', up); h.addEventListener('pointercancel', up);
  });
}
const reorder = (arr, ids) => ids.map(id => arr.find(x => x.id === id)).filter(Boolean).concat(arr.filter(x => !ids.includes(x.id)));
enableDrag($('#tasks'), ids => commit('เรียงลำดับใหม่แล้ว', () => { const d = editDay(selected); d.tasks = reorder(d.tasks, ids); }));

/* ================= events: today ================= */
$('#grid').addEventListener('click', e => {
  const b = e.target.closest('.cell[data-k]'); if (!b) return;
  selected = b.dataset.k; renderAll();
});
$('#prevM').onclick = () => { calMonth = new Date(calMonth.getFullYear(), calMonth.getMonth() - 1, 1); renderCalendar(); };
$('#nextM').onclick = () => { calMonth = new Date(calMonth.getFullYear(), calMonth.getMonth() + 1, 1); renderCalendar(); };
$('#todayBtn').onclick = () => {
  const t = new Date(); selected = keyOf(t); calMonth = new Date(t.getFullYear(), t.getMonth(), 1);
  if (view !== 'today') setView('today'); else renderAll();
};

function onTaskClick(e){
  const btn = e.target.closest('[data-act]'); if (!btn) return;
  const li = btn.closest('.task'); const id = li.dataset.id; const kind = li.dataset.kind;
  const act = btn.dataset.act;
  const src = kind === 'flex' ? state.flex : peekDay(selected).tasks;
  const t = src.find(x => x.id === id); if (!t) return;
  if (act === 'edit') return openEditor(kind === 'flex' ? {scope: 'flex', id} : {scope: 'day', key: selected, id});
  if (act === 'timer') return startTimer(selected, t, kind === 'flex');
  commit(null, () => {
    const d = editDay(selected);
    const map = kind === 'flex' ? d.flex : d.status;
    const st = map[id];
    if (act === 'toggle'){
      if (st === 'full'){ delete map[id]; if (kind === 'fixed') d.sub[id] = []; }
      else { map[id] = 'full'; if (kind === 'fixed' && t.subs.length) d.sub[id] = t.subs.map((_, i) => i); }
    } else if (act === 'min'){
      if (st === 'min') delete map[id]; else map[id] = 'min';
    } else if (act === 'sub'){
      const i = Number(btn.dataset.i);
      const cur = new Set(d.sub[id] || []);
      cur.has(i) ? cur.delete(i) : cur.add(i);
      d.sub[id] = [...cur].filter(x => x < t.subs.length);
      if (d.sub[id].length === t.subs.length) d.status[id] = 'full';
      else if (d.status[id] === 'full') delete d.status[id];
    }
  });
}
$('#tasks').addEventListener('click', onTaskClick);
$('#flexList').addEventListener('click', onTaskClick);

$('#addCat').innerHTML = Object.entries(CATS).map(([k, c]) => `<option value="${k}" ${k === 'other' ? 'selected' : ''}>${c.label}</option>`).join('');
$('#addForm').addEventListener('submit', e => {
  e.preventDefault();
  const title = $('#addTitle').value.trim(); if (!title) return;
  commit(null, () => { editDay(selected).tasks.push({id: uid(), title, cat: $('#addCat').value, min: '', timer: 0, subs: []}); });
  $('#addTitle').value = '';
});

$('#moods').addEventListener('click', e => {
  const b = e.target.closest('[data-v]'); if (!b) return;
  const v = Number(b.dataset.v);
  commit(null, () => { const d = editDay(selected); d.mood = d.mood === v ? 0 : v; });
});

let textTimer;
function bindText(sel, field){
  const el = $(sel);
  el.addEventListener('input', () => {
    clearTimeout(textTimer);
    const k = selected, v = el.value;
    textTimer = setTimeout(() => { editDay(k)[field] = v; save(); }, 350);
  });
  el.addEventListener('blur', () => {
    clearTimeout(textTimer);
    if (el.value !== (peekDay(selected)[field] || '')){ editDay(selected)[field] = el.value; save(); }
  });
}
bindText('#note', 'note'); bindText('#reflect', 'reflect');

/* deadlines */
let dlEditId = null, dlColor = 'yellow';
function renderColorPick(){
  $('#dlColors').innerHTML = Object.entries(DL_COLORS).reverse().map(([k, v]) =>
    `<button type="button" role="radio" data-c="${k}" aria-checked="${k === dlColor}"><i style="background:${v.c}"></i>${v.l}</button>`).join('');
}
function openDlForm(x){
  dlEditId = x ? x.id : null;
  dlColor = x ? x.color : 'yellow';
  $('#dlTitle').value = x ? x.title : '';
  $('#dlDate').value = x ? x.date : selected;
  renderColorPick();
  $('#dlForm').hidden = false;
  if (!x) $('#dlTitle').focus();
}
function closeDlForm(){ $('#dlForm').hidden = true; dlEditId = null; }
$('#dlAddToggle').onclick = () => { if (!$('#dlForm').hidden && !dlEditId) closeDlForm(); else openDlForm(null); };
$('#dlCancel').onclick = closeDlForm;
$('#dlColors').addEventListener('click', e => {
  const b = e.target.closest('[data-c]'); if (!b) return;
  dlColor = b.dataset.c; renderColorPick();
});
$('#dlForm').addEventListener('submit', e => {
  e.preventDefault();
  const title = $('#dlTitle').value.trim(); const date = $('#dlDate').value;
  if (!title || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return;
  const id = dlEditId, color = dlColor;
  commit(id ? 'แก้ไขกำหนดการแล้ว' : null, () => {
    if (id){ const x = state.deadlines.find(y => y.id === id); if (x) Object.assign(x, {title, date, color}); }
    else state.deadlines.push({id: uid(), title, date, color, done: false});
  });
  closeDlForm();
});
$('#dlList').addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b) return;
  const id = b.closest('li').dataset.id; const x = state.deadlines.find(y => y.id === id); if (!x) return;
  if (b.dataset.act === 'dledit') return openDlForm(x);
  if (b.dataset.act === 'dldone') commit(`เสร็จแล้ว: ${x.title} 🎉`, () => { state.deadlines.find(y => y.id === id).done = true; });
  else commit(`ลบ “${x.title}” แล้ว`, () => { state.deadlines = state.deadlines.filter(y => y.id !== id); });
  if (dlEditId === id) closeDlForm();
});

/* ================= task editor ================= */
let edCtx = null;
function listFor(ctx, write){
  if (ctx.scope === 'day') return write ? editDay(ctx.key).tasks : peekDay(ctx.key).tasks;
  if (ctx.scope === 'tpl') return state.templates[ctx.dow];
  return state.flex;
}
$('#edCat').innerHTML = Object.entries(CATS).map(([k, c]) => `<option value="${k}">${c.label}</option>`).join('');
function openEditor(ctx){
  edCtx = ctx;
  const t = ctx.id ? listFor(ctx, false).find(x => x.id === ctx.id)
                   : {title: '', cat: ctx.scope === 'flex' ? 'exercise' : 'other', min: '', timer: 0, subs: [], perWeek: 3};
  if (!t) return;
  $('#edTitle').textContent = ctx.id ? 'แก้ไขรายการ' : (ctx.scope === 'flex' ? 'เพิ่มนิสัยแบบยืดหยุ่น' : 'เพิ่มรายการ');
  $('#edScope').textContent = ctx.scope === 'day'
    ? `แก้เฉพาะ${fromKey(ctx.key).toLocaleDateString('th-TH', {weekday: 'long', day: 'numeric', month: 'short'})} (ตารางประจำสัปดาห์ไม่เปลี่ยน — แก้ตารางได้ที่ ⚙︎)`
    : ctx.scope === 'tpl' ? `ตารางวัน${DOW_LONG[ctx.dow]} · มีผลกับวันที่ยังไม่เคยติ๊ก`
    : 'ขึ้นทุกวันจนกว่าจะครบเป้าของสัปดาห์';
  $('#edName').value = t.title;
  $('#edCat').value = t.cat;
  $('#edMin').value = t.min || '';
  $('#edTimer').value = t.timer || 0;
  $('#edSubs').value = (t.subs || []).join('\n');
  $('#edPerWeekWrap').hidden = ctx.scope !== 'flex';
  $('#edPerWeek').value = t.perWeek || 3;
  $('#edDelete').hidden = !ctx.id;
  $('#editor').hidden = false; lockScroll(true);
  if (!ctx.id) setTimeout(() => $('#edName').focus(), 50);
}
function closeEditor(){ $('#editor').hidden = true; edCtx = null; lockScroll(!$('#settings').hidden); }
$('#edCancel').onclick = closeEditor;
$('#editor').addEventListener('click', e => { if (e.target.id === 'editor') closeEditor(); });
$('#edForm').addEventListener('submit', e => {
  e.preventDefault();
  const ctx = edCtx; if (!ctx) return;
  const title = $('#edName').value.trim(); if (!title) return;
  const data = {
    title, cat: $('#edCat').value, min: $('#edMin').value.trim(),
    timer: Math.max(0, Math.min(180, parseInt($('#edTimer').value, 10) || 0)),
    subs: $('#edSubs').value.split('\n').map(s => s.trim()).filter(Boolean)
  };
  if (ctx.scope === 'flex') data.perWeek = Math.max(1, Math.min(7, parseInt($('#edPerWeek').value, 10) || 1));
  commit(ctx.id ? 'บันทึกการแก้ไขแล้ว' : 'เพิ่มรายการแล้ว', () => {
    const list = listFor(ctx, true);
    if (ctx.id){
      const t = list.find(x => x.id === ctx.id); if (t) Object.assign(t, data);
      if (ctx.scope === 'day'){ const d = editDay(ctx.key); if (d.sub[ctx.id]) d.sub[ctx.id] = d.sub[ctx.id].filter(i => i < data.subs.length); }
    } else list.push({id: uid(), ...data});
  });
  closeEditor();
  if (!$('#settings').hidden) renderSettings();
});
$('#edDelete').onclick = () => {
  const ctx = edCtx; if (!ctx || !ctx.id) return;
  const t = listFor(ctx, false).find(x => x.id === ctx.id); if (!t) return;
  commit(`ลบ “${t.title}” แล้ว`, () => {
    if (ctx.scope === 'day'){ const d = editDay(ctx.key); d.tasks = d.tasks.filter(x => x.id !== ctx.id); delete d.status[ctx.id]; delete d.sub[ctx.id]; }
    else if (ctx.scope === 'tpl') state.templates[ctx.dow] = state.templates[ctx.dow].filter(x => x.id !== ctx.id);
    else state.flex = state.flex.filter(x => x.id !== ctx.id);
  });
  closeEditor();
  if (!$('#settings').hidden) renderSettings();
};

/* ================= settings ================= */
function lockScroll(on){ document.body.style.overflow = on ? 'hidden' : ''; }
function tplRow(t, extra){
  const c = catOf(t.cat);
  return `<li class="tpl" data-id="${esc(t.id)}">
    ${extra === 'flex' ? '' : '<span class="handle" aria-hidden="true">⠿</span>'}
    <div class="body"><div class="title">${esc(t.title)}</div>
      <div class="meta"><span class="chip"><i style="background:${c.color}"></i>${c.label}</span>
      ${extra === 'flex' ? `<span class="chip">${t.perWeek} ครั้ง/สัปดาห์</span>` : ''}
      ${t.timer ? `<span class="chip">⏱ ${t.timer}</span>` : ''}
      ${t.subs.length ? `<span class="chip">☑ ${t.subs.length} ขั้น</span>` : ''}
      ${t.min ? '<span class="chip">มีขั้นต่ำ</span>' : ''}</div></div>
    <button class="act" data-act="edit" aria-label="แก้ไข ${esc(t.title)}">✎</button></li>`;
}
function renderSettings(){
  $('#tabs').innerHTML = WEEK_ORDER.map(d => `<button role="tab" data-d="${d}" aria-selected="${d === tplDay}">${DOW_SHORT[d]}</button>`).join('');
  const list = state.templates[tplDay];
  $('#tplList').innerHTML = list.length ? list.map(t => tplRow(t)).join('') : '<li class="hint">วันนี้ยังไม่มีรายการ</li>';
  $('#flexSetList').innerHTML = state.flex.length ? state.flex.map(t => tplRow(t, 'flex')).join('') : '<li class="hint">ยังไม่มี</li>';
  $('#presetList').innerHTML = PRESETS.map(p => `<div class="tpl"><div class="body"><div class="title">${esc(p.title)}</div>
      <div class="meta"><span class="chip">${state.presets[p.id] === 'applied' ? 'ใช้อยู่ ✓' : 'ยังไม่ได้ใช้'}</span></div></div>
      <button class="btn small" data-preset="${p.id}" data-act="apply">${state.presets[p.id] === 'applied' ? 'ใช้ใหม่' : 'ใช้แผนนี้'}</button></div>`).join('');
  $('#goalSet').innerHTML = GOAL_CATS.map(c =>
    `<label><span>${catOf(c).label}</span><input type="number" min="0" max="7" inputmode="numeric" data-c="${c}" value="${state.goals[c] || 0}"></label>`).join('');
}
$('#openSettings').onclick = () => { tplDay = fromKey(selected).getDay(); renderSettings(); $('#settings').hidden = false; lockScroll(true); };
function closeSettings(){ $('#settings').hidden = true; lockScroll(false); renderAll(); }
$('#closeSettings').onclick = closeSettings;
$('#settings').addEventListener('click', e => { if (e.target.id === 'settings') closeSettings(); });
$('#tabs').addEventListener('click', e => { const b = e.target.closest('[data-d]'); if (!b) return; tplDay = Number(b.dataset.d); renderSettings(); });
$('#tplList').addEventListener('click', e => {
  const b = e.target.closest('[data-act=edit]'); if (!b) return;
  openEditor({scope: 'tpl', dow: tplDay, id: b.closest('[data-id]').dataset.id});
});
$('#flexSetList').addEventListener('click', e => {
  const b = e.target.closest('[data-act=edit]'); if (!b) return;
  openEditor({scope: 'flex', id: b.closest('[data-id]').dataset.id});
});
enableDrag($('#tplList'), ids => { commit('เรียงลำดับใหม่แล้ว', () => { state.templates[tplDay] = reorder(state.templates[tplDay], ids); }); renderSettings(); });
$('#addTpl').onclick = () => openEditor({scope: 'tpl', dow: tplDay, id: null});
$('#addFlex').onclick = () => openEditor({scope: 'flex', id: null});
$('#goalSet').addEventListener('change', e => {
  const c = e.target.dataset.c; if (!c) return;
  const v = Math.max(0, Math.min(7, parseInt(e.target.value, 10) || 0));
  e.target.value = v;
  commit(null, () => { state.goals[c] = v; });
});
$('#applyTpl').onclick = () => {
  const date = fromKey(selected);
  commit(`อัปเดต${date.toLocaleDateString('th-TH', {weekday: 'long', day: 'numeric', month: 'short'})}ตามตารางแล้ว`, () => mergeDayWithTemplate(selected));
  closeSettings();
};
$('#resetTpl').onclick = () => {
  commit('คืนค่าตารางเริ่มต้นแล้ว', () => { state.templates = defaultTemplates(); });
  renderSettings();
};
$('#exportBtn').onclick = () => {
  const blob = new Blob([JSON.stringify(state, null, 1)], {type: 'application/json'});
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = `checklist-backup-${todayKey()}.json`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
};
$('#importBtn').onclick = () => $('#importFile').click();
$('#importFile').onchange = e => {
  const file = e.target.files[0]; if (!file) return;
  const r = new FileReader();
  r.onload = () => {
    try {
      const s = JSON.parse(r.result);
      if (!valid(s)) throw new Error('bad');
      commit(`นำเข้าข้อมูล ${Object.keys(s.days).length} วันแล้ว`, () => { state = migrate(s); });
      closeSettings();
    } catch (err) { alert('ไฟล์นี้ไม่ใช่ไฟล์สำรองของเช็กลิสต์'); }
    finally { e.target.value = ''; }
  };
  r.readAsText(file);
};

/* ================= timer ================= */
let timer = null; let audioCtx = null; let timerDone = null;
try { const t = JSON.parse(localStorage.getItem(TKEY) || 'null'); if (t && t.end) timer = t; } catch (e) {}
function saveTimer(){ try { timer ? localStorage.setItem(TKEY, JSON.stringify(timer)) : localStorage.removeItem(TKEY); } catch (e) {} }
const remaining = () => timer ? (timer.remain != null ? timer.remain : timer.end - Date.now()) : 0;
const mmss = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${pad(Math.floor(s / 60))}:${pad(s % 60)}`; };
function ensureAudio(){
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
  } catch (e) {}
}
function beep(){
  if (!audioCtx) return;
  try {
    const t0 = audioCtx.currentTime;
    [0, 0.35, 0.7].forEach(off => {
      const o = audioCtx.createOscillator(), g = audioCtx.createGain();
      o.frequency.value = 880; o.connect(g); g.connect(audioCtx.destination);
      g.gain.setValueAtTime(0.0001, t0 + off); g.gain.exponentialRampToValueAtTime(0.4, t0 + off + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + off + 0.25);
      o.start(t0 + off); o.stop(t0 + off + 0.3);
    });
  } catch (e) {}
}
function startTimer(key, t, isFlex){
  if (timer && !confirm(`กำลังจับเวลา “${timer.title}” อยู่ เริ่มอันใหม่แทนไหม?`)) return;
  ensureAudio();
  const dur = t.timer * 60000;
  timer = {key, id: t.id, flex: isFlex, title: t.title, dur, end: Date.now() + dur, remain: null};
  timerDone = null; saveTimer(); openTimer();
}
function openTimer(){ $('#timerSheet').hidden = false; lockScroll(true); tick(); }
function closeTimer(){ $('#timerSheet').hidden = true; lockScroll(false); timerDone = null; renderPill(); }
function finishTimer(){
  const t = timer; timer = null; saveTimer();
  timerDone = t; beep();
  commit(null, () => {
    const d = editDay(t.key);
    if (t.flex){ if (state.flex.some(f => f.id === t.id)) d.flex[t.id] = 'full'; }
    else if (d.tasks.some(x => x.id === t.id)){
      d.status[t.id] = 'full';
      const task = d.tasks.find(x => x.id === t.id); if (task.subs.length) d.sub[t.id] = task.subs.map((_, i) => i);
    }
  });
  $('#timerSheet').hidden = false; lockScroll(true);
  tick();
}
function tick(){
  const box = $('.timerbox');
  if (timerDone){
    box.classList.add('done');
    $('#tmTitle').textContent = timerDone.title;
    $('#tmTime').textContent = 'ครบ!';
    $('#tmProg').style.strokeDashoffset = 0;
    $('#tmHint').textContent = 'ครบเวลาแล้ว ติ๊กให้อัตโนมัติ 🎉';
    $('#tmPause').textContent = 'ปิด'; $('#tmMin').hidden = true; $('#tmStop').hidden = true;
    return;
  }
  if (!timer){ if (!$('#timerSheet').hidden) closeTimer(); renderPill(); return; }
  const r = remaining();
  if (r <= 0 && timer.remain == null){ finishTimer(); return; }
  box.classList.remove('done');
  $('#tmTitle').textContent = timer.title;
  $('#tmTime').textContent = mmss(r);
  $('#tmProg').style.strokeDashoffset = 326.73 * (r / timer.dur);
  $('#tmHint').textContent = 'เปิดหน้าจอค้างไว้เพื่อให้มีเสียงเตือนตอนครบเวลา';
  $('#tmPause').textContent = timer.remain != null ? 'ทำต่อ' : 'หยุดชั่วคราว';
  $('#tmMin').hidden = false; $('#tmStop').hidden = false;
  renderPill();
}
function renderPill(){
  const show = !!timer && $('#timerSheet').hidden;
  $('#timerPill').hidden = !show;
  if (show) $('#timerPill').textContent = `⏱ ${mmss(remaining())}${timer.remain != null ? ' (พัก)' : ''} · ${timer.title}`;
}
$('#tmPause').onclick = () => {
  if (timerDone) return closeTimer();
  if (!timer) return;
  ensureAudio();
  if (timer.remain != null){ timer.end = Date.now() + timer.remain; timer.remain = null; }
  else timer.remain = remaining();
  saveTimer(); tick();
};
$('#tmMin').onclick = () => { $('#timerSheet').hidden = true; lockScroll(false); renderPill(); };
$('#tmStop').onclick = () => { timer = null; saveTimer(); closeTimer(); };
$('#timerPill').onclick = openTimer;
setInterval(() => { if (timer || timerDone) tick(); }, 500);

/* ================= day rollover ================= */
let lastToday = todayKey();
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible') return;
  const t = todayKey();
  if (t !== lastToday){
    if (selected === lastToday){ selected = t; const d = new Date(); calMonth = new Date(d.getFullYear(), d.getMonth(), 1); }
    lastToday = t;
  }
  if (timer) tick();
  renderAll();
});

renderAll();
if (timer) renderPill();

if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')){
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
})();
