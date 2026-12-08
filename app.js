(() => {
'use strict';
const KEY = 'dailyChecklist.v1';
const TKEY = 'dailyChecklist.timer';
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];

/* ================= constants ================= */
const CATS = {
  exercise:{label:'Exercise', color:'#e07a3f'},
  english:{label:'English', color:'#3d7dd8'},
  chinese:{label:'Chinese', color:'#d64545'},
  speaking:{label:'Speaking', color:'#8a5cd1'},
  think:{label:'CT / EQ', color:'#1f9e8f'},
  project:{label:'Project', color:'#6b7b8a'},
  review:{label:'Review', color:'#b08a2e'},
  rest:{label:'Rest', color:'#7fa35a'},
  other:{label:'Other', color:'#8b8f8c'}
};
/* Thai government holidays (source: Cabinet/BOT lists via calendar.kapook.com, checked 2026-12-01).
   2570 (2027) list was still awaiting final Cabinet approval at that time. Add next year here. */
const HOLIDAYS = {
  '2026-12-05': "Father's Day", '2026-12-07': "Father's Day (substitute)", '2026-12-10': 'Constitution Day',
  '2026-12-16': 'Special holiday (royal cremation)', '2026-12-31': "New Year's Eve",
  '2027-01-01': "New Year's Day", '2027-02-21': 'Makha Bucha', '2027-02-22': 'Makha Bucha (substitute)',
  '2027-04-06': 'Chakri Day', '2027-04-13': 'Songkran', '2027-04-14': 'Songkran', '2027-04-15': 'Songkran',
  '2027-05-04': 'Coronation Day', '2027-05-20': 'Visakha Bucha', '2027-06-03': "Queen Suthida's Birthday",
  '2027-07-18': 'Asarnha Bucha', '2027-07-19': 'Buddhist Lent Day', '2027-07-20': 'Asarnha Bucha (substitute)',
  '2027-07-28': "King's Birthday", '2027-08-12': "Mother's Day", '2027-10-13': 'King Bhumibol Memorial Day',
  '2027-10-23': 'Chulalongkorn Day', '2027-10-25': 'Chulalongkorn Day (substitute)',
  '2027-12-05': "Father's Day", '2027-12-06': "Father's Day (substitute)", '2027-12-10': 'Constitution Day',
  '2027-12-31': "New Year's Eve"
};
const GOAL_CATS = ['exercise','english','chinese','speaking','think','project','review'];
const DEFAULT_GOALS = {exercise:3, english:2, chinese:2, speaking:1, think:1, project:0, review:0};
const MOODS = [
  {v:1, e:'😞', l:'Awful', c:'#d9534f'},
  {v:2, e:'🙁', l:'Not great', c:'#e8a33d'},
  {v:3, e:'😐', l:'Okay', c:'#a3a39b'},
  {v:4, e:'🙂', l:'Good', c:'#7cbf6e'},
  {v:5, e:'😄', l:'Great', c:'#2f8a5f'}
];
const ENERGY = [{v: 1, l: 'Low'}, {v: 2, l: 'OK'}, {v: 3, l: 'High'}];
const T = (title, cat, min, timer, subs) => ({title, cat, min: min || '', timer: timer || 0, subs: subs || []});
const CN_SUBS = ['Review vocab (recall before looking) 5 min', 'Review sentences / grammar 5 min', 'Write sentences with reviewed words 5 min'];
const SPEAK_SUBS = ['Pick a topic from your journal', 'Record yourself 1–3 min (no reading)', 'Listen back and note what to improve', 'Say it again'];
const DEFAULTS = {
  1:[T('Exercise','exercise','Brisk walk / stretch 10 min'), T('Write English journal','english','Write 2–3 sentences'), T('Read journal aloud','english','Read once')],
  2:[T('University project 60–90 min','project','Work 25 min',25), T('Chinese 15 min','chinese','Review vocab 5 min',15,CN_SUBS)],
  3:[T('Exercise','exercise','Brisk walk / stretch 10 min'), T('Chinese 15 min','chinese','Review vocab 5 min',15,CN_SUBS)],
  4:[T('University project 60–90 min','project','Work 25 min',25), T('Speaking practice 10–15 min','speaking','Retell a journal entry for 1 min',10,SPEAK_SUBS)],
  5:[T('Chinese 15 min','chinese','Review vocab 5 min',15,CN_SUBS), T('Critical thinking or EQ 10 min','think','Answer 1 question or log 1 emotional moment',10)],
  6:[T('Basic boxing class','exercise','Practice basics at home 10 min'), T('Write English journal','english','Write 2–3 sentences'), T('Read journal aloud','english','Read once')],
  0:[T('Rest and recover','rest',''), T('Weekly check-in','review','Review weekly summary and stats'), T('Check project + plan next week','project','Write down 3 tasks for next week')]
};
const MMIT_SUBS = ['Round 1 (~50 min)', 'Round 2 (~50 min)', 'Round 3 (~50 min, if you can)'];
const J_EN = () => T('English journal + read aloud','english','Write 2–3 sentences');
const J_CN = () => T('Chinese journal 3–5 sentences + read aloud','chinese','Write 1–2 sentences',0,
  ['Use at least 3 newly reviewed words', 'Read aloud, watch your tones']);
const EXERCISE = () => T('Exercise','exercise','Brisk walk / stretch 10 min');
const MMIT = () => T('MMIT project 2–3 hrs','project','Do one 25-min round',0,MMIT_SUBS);
const CN15 = () => T('Chinese 15 min','chinese','Flashcards 5 min',15,CN_SUBS);
const PRESETS = [{
  id: 'dec-2026-v3',
  replaces: ['dec-2026', 'dec-2026-v2'],
  updateNote: 'Revised: journal every day, with a set language per day',
  until: '2026-12-31',
  title: 'December plan: MMIT project first',
  points: [
    'Exercise Mon / Wed / Sat (Sat = boxing)',
    'MMIT project Tue / Thu / Fri after work, 2–3 hrs',
    'Journal every day: Chinese on Wed + Fri (same days as Chinese review) · English on other days',
    'Sat: record yourself retelling your journal without reading · Sun: note the week\'s common mistakes',
    'Adds events: TOEIC practice test 6 Dec · register 13 Dec · MMIT due 31 Dec · TOEIC exam ~27 Feb'
  ],
  templates: {
    1:[EXERCISE(), J_EN()],
    2:[MMIT(), J_EN()],
    3:[EXERCISE(), CN15(), J_CN()],
    4:[MMIT(), J_EN()],
    5:[MMIT(), CN15(), J_CN()],
    6:[T('Basic boxing class','exercise','Practice basics at home 10 min'),
       T('English journal + read aloud + record','english','Write 2–3 sentences',0,
         ['Write journal', 'Read aloud', 'Record a 1–3 min retelling without reading, then listen back'])],
    0:[T('Rest and recover','rest',''),
       T('English journal: week recap + read aloud','english','Write 2–3 sentences'),
       T('Weekly check-in','review','Review weekly summary and stats',0,
         ['Review weekly summary and stats', 'Reread the week\'s journal, note 3 common mistakes', 'Check MMIT progress + plan next week'])]
  },
  goals: {exercise: 3, english: 5, chinese: 2, speaking: 0, think: 0, project: 3, review: 0},
  deadlines: [
    {title: 'TOEIC practice test (baseline score, ~2 hrs)', date: '2026-12-06', color: 'yellow'},
    {title: 'Check dates + register for late-Feb TOEIC', date: '2026-12-13', color: 'yellow'},
    {title: 'Submit MMIT project', date: '2026-12-31', color: 'red'},
    {title: 'Start full TOEIC prep', date: '2027-01-04', color: 'green'},
    {title: 'TOEIC exam (adjust to booked date)', date: '2027-02-27', color: 'red'}
  ]
}];
const DL_COLORS = {
  red:{l:'Important', c:'#d64545', rank:3},
  yellow:{l:'Medium', c:'#e0a526', rank:2},
  green:{l:'Relaxed', c:'#3a9a5f', rank:1}
};
const TR_TH_EN = {
  'Critical Thinking หรือ EQ 10 นาที': "Critical thinking or EQ 10 min",
  'ตอบคำถาม 1 ข้อ หรือบันทึกอารมณ์ 1 เหตุการณ์': "Answer 1 question or log 1 emotional moment",
  'ทวนคำศัพท์ (นึกก่อนเปิดดู) 5 นาที': "Review vocab (recall before looking) 5 min",
  'ทวนประโยค / ไวยากรณ์ 5 นาที': "Review sentences / grammar 5 min",
  'แต่งประโยคด้วยคำที่ทวน 5 นาที': "Write sentences with reviewed words 5 min",
  'เลือกหัวข้อจาก Journal': "Pick a topic from your journal",
  'อัดเสียงเล่า 1–3 นาที (ไม่อ่านตาม)': "Record yourself 1–3 min (no reading)",
  'ฟังแล้วจดจุดที่จะปรับ': "Listen back and note what to improve",
  'พูดใหม่อีกรอบ': "Say it again",
  'เดินเร็ว / ยืดเหยียด 10 นาที': "Brisk walk / stretch 10 min",
  'เขียน English Journal': "Write English journal",
  'อ่าน Journal ออกเสียง': "Read journal aloud",
  'โปรเจกต์มหาวิทยาลัย 60–90 นาที': "University project 60–90 min",
  'ภาษาจีน 15 นาที': "Chinese 15 min",
  'ทบทวนคำศัพท์ 5 นาที': "Review vocab 5 min",
  'ฝึกพูด 10–15 นาที': "Speaking practice 10–15 min",
  'เล่าเรื่องจาก Journal 1 นาที': "Retell a journal entry for 1 min",
  'ฝึกท่าพื้นฐานที่บ้าน 10 นาที': "Practice basics at home 10 min",
  'เรียนมวยพื้นฐาน': "Basic boxing class",
  'พักผ่อน ฟื้นฟูร่างกาย': "Rest and recover",
  'เช็กอินประจำสัปดาห์': "Weekly check-in",
  'ดูสรุปสัปดาห์และหน้าสถิติ': "Review weekly summary and stats",
  'ตรวจโปรเจกต์ + วางแผนสัปดาห์หน้า': "Check project + plan next week",
  'จดงาน 3 อย่างของสัปดาห์หน้า': "Write down 3 tasks for next week",
  'รอบ 1 (~50 นาที)': "Round 1 (~50 min)",
  'รอบ 2 (~50 นาที)': "Round 2 (~50 min)",
  'รอบ 3 (~50 นาที ถ้าไหว)': "Round 3 (~50 min, if you can)",
  'Journal อังกฤษ + อ่านออกเสียง + อัดเสียง': "English journal + read aloud + record",
  'Journal อังกฤษ: สรุปสัปดาห์ + อ่านออกเสียง': "English journal: week recap + read aloud",
  'Journal อังกฤษ + อ่านออกเสียง': "English journal + read aloud",
  'Journal จีน 3–5 ประโยค + อ่านออกเสียง': "Chinese journal 3–5 sentences + read aloud",
  'ใช้คำที่เพิ่งทวนอย่างน้อย 3 คำ': "Use at least 3 newly reviewed words",
  'อ่านออกเสียง ระวังวรรณยุกต์': "Read aloud, watch your tones",
  'โปรเจกต์ MMIT 2–3 ชม.': "MMIT project 2–3 hrs",
  'ทำ 1 รอบ 25 นาที': "Do one 25-min round",
  'ทวนแฟลชการ์ด 5 นาที': "Flashcards 5 min",
  'อัดเสียงเล่าโดยไม่อ่านตาม 1–3 นาที แล้วฟังกลับ': "Record a 1–3 min retelling without reading, then listen back",
  'อ่าน Journal ทั้งสัปดาห์ จดคำ/ประโยคที่ผิดบ่อย 3 ข้อ': "Reread the week's journal, note 3 common mistakes",
  'เช็กความคืบหน้า MMIT + วางแผนสัปดาห์หน้า': "Check MMIT progress + plan next week",
  'ทำข้อสอบ TOEIC ฉบับฝึก (วัดคะแนนตั้งต้น ~2 ชม.)': "TOEIC practice test (baseline score, ~2 hrs)",
  'เช็กรอบสอบ + สมัครสอบ TOEIC รอบปลาย ก.พ.': "Check dates + register for late-Feb TOEIC",
  'ส่งโปรเจกต์ MMIT': "Submit MMIT project",
  'เริ่มเตรียม TOEIC เต็มที่': "Start full TOEIC prep",
  'สอบ TOEIC (แก้วันตามรอบที่จองได้)': "TOEIC exam (adjust to booked date)",
  'เขียน 2–3 ประโยค': "Write 2–3 sentences",
  'เขียน 1–2 ประโยค': "Write 1–2 sentences",
  'เขียน Journal': "Write journal",
  'อ่านออกเสียง': "Read aloud",
  'ออกกำลังกาย': "Exercise",
  'อ่าน 1 รอบ': "Read once",
  'ทำ 25 นาที': "Work 25 min"
};
const WEEK_ORDER = [1,2,3,4,5,6,0];
const DOW_SHORT = {1:'Mon',2:'Tue',3:'Wed',4:'Thu',5:'Fri',6:'Sat',0:'Sun'};
const DOW_LONG = {1:'Monday',2:'Tuesday',3:'Wednesday',4:'Thursday',5:'Friday',6:'Saturday',0:'Sunday'};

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
const LOC = 'en-GB';
const fmtShort = k => fromKey(k).toLocaleDateString(LOC, {day: 'numeric', month: 'short'});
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
  if (!s.en){ // one-time: translate built-in Thai task text saved by older versions
    const tr = x => (typeof x === 'string' && TR_TH_EN[x]) || x;
    const fixT = t => { if (!t) return; t.title = tr(t.title); t.min = tr(t.min); if (Array.isArray(t.subs)) t.subs = t.subs.map(tr); };
    Object.values(s.templates || {}).forEach(l => (l || []).forEach(fixT));
    (s.flex || []).forEach(fixT);
    Object.values(s.days || {}).forEach(d => ((d && d.tasks) || []).forEach(fixT));
    (s.deadlines || []).forEach(x => { x.title = tr(x.title); });
    s.en = true;
  }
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
  if (!s.life || typeof s.life !== 'object') s.life = {birth: '', years: 80, mode: 'tasks'};
  if (!(s.life.years >= 50 && s.life.years <= 110)) s.life.years = 80;
  if (s.life.mode !== 'mood') s.life.mode = 'tasks';
  if (!Array.isArray(s.flex)) s.flex = [];
  if (!Array.isArray(s.projects)){
    const goalOf = re => { const x = (s.deadlines || []).find(y => re.test(y.title || '')); return x ? {date: x.date, title: x.title} : null; };
    s.projects = [
      {id: uid(), name: 'English (TOEIC)', cats: ['english', 'speaking'], goal: goalOf(/TOEIC exam/i)},
      {id: uid(), name: 'Chinese', cats: ['chinese'], goal: null},
      {id: uid(), name: 'University (MMIT)', cats: ['project'], goal: goalOf(/MMIT/i)}
    ];
  }
  s.projects = s.projects.filter(x => x && typeof x.name === 'string' && Array.isArray(x.cats));
  s.projects.forEach(x => { x.cats = x.cats.filter(c => CATS[c]); if (!x.goal || !/^\d{4}-\d{2}-\d{2}$/.test(x.goal.date || '')) x.goal = null; });
  if (!s.presets || typeof s.presets !== 'object') s.presets = {};
  if (!s.plans || typeof s.plans !== 'object') s.plans = {};
  if (!Array.isArray(s.replies)) s.replies = [];
  if (!s.planUndo || typeof s.planUndo !== 'object') s.planUndo = {};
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

/* ---- change stamps (used to merge devices: newest day / newest settings win) ---- */
let snap = null;
const metaJSON = s => { const {days, metaU, syncedAt, ...rest} = s; return JSON.stringify(rest); };
const dayJSON = d => { const {u, ...rest} = d; return JSON.stringify(rest); };
function stamp(mark){
  const now = Date.now(); const days = {};
  Object.entries(state.days).forEach(([k, d]) => {
    days[k] = dayJSON(d);
    if (mark && snap && snap.days[k] !== days[k]) d.u = now;
  });
  const meta = metaJSON(state);
  if (mark && snap && snap.meta !== meta) state.metaU = now;
  snap = {days, meta};
}
stamp(false);

function writeLocal(){
  let ok = true;
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { ok = false; }
  $('#warn').hidden = ok;
}
function save(){
  stamp(true);
  writeLocal();
  scheduleSync();
}

/* merge two saved states: each day and the settings block keep whichever side changed last */
function mergeStates(a, b){
  if (!a || !a.days) return b;
  if (!b || !b.days) return a;
  const pick = (x, y, ux, uy) => ux > uy ? x : uy > ux ? y : (JSON.stringify(y).length >= JSON.stringify(x).length ? y : x);
  const meta = pick(a, b, a.metaU || 0, b.metaU || 0);
  const out = {};
  Object.keys(meta).forEach(k => { if (k !== 'days') out[k] = meta[k]; });
  out.days = {};
  new Set([...Object.keys(a.days), ...Object.keys(b.days)]).forEach(k => {
    const x = a.days[k], y = b.days[k];
    out.days[k] = !x ? y : !y ? x : pick(x, y, x.u || 0, y.u || 0);
  });
  return out;
}

/* ---- cloud sync (Google Apps Script) ---- */
const SKEY = 'dailyChecklist.sync';
const CKEY = 'dailyChecklist.coach';
const readLS = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };
const writeLS = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
let sync = readLS(SKEY) || {};
let coach = readLS(CKEY);
let syncing = false, syncAgain = false, syncTimer = null, syncErr = '';
const syncOn = () => !!(sync.url && sync.secret);
function scheduleSync(ms){
  if (!syncOn()) return;
  clearTimeout(syncTimer);
  syncTimer = setTimeout(doSync, ms == null ? 2500 : ms);
}
async function doSync(){
  if (!syncOn()) return;
  if (syncing){ syncAgain = true; return; }
  if (navigator.onLine === false){ syncErr = 'Offline — will sync when you\'re back online'; renderSyncStatus(); return; }
  syncing = true; renderSyncStatus();
  const sent = JSON.stringify(state);
  const wake = wakeNext;
  try {
    const res = await fetch(sync.url, {method: 'POST', body: JSON.stringify({secret: sync.secret, state: JSON.parse(sent), wake: !!wake})});
    const data = await res.json();
    if (!data || !data.ok) throw new Error((data && data.error) || 'error');
    if (wake){
      wakeNext = false; wakeState[wake] = data.wake === 'sent' ? 'sent' : 'later';
      if (view === 'coach') renderCoach();
      // the coach usually answers within a few minutes: check back a few times
      if (data.wake === 'sent') [60, 120, 180, 300].forEach(s => setTimeout(() => scheduleSync(0), s * 1000));
    }
    if (data.state && valid(data.state)){
      const changedSince = JSON.stringify(state) !== sent;
      const before = JSON.stringify(state);
      state = migrate(mergeStates(data.state, JSON.parse(JSON.stringify(state))));
      stamp(false); writeLocal();
      if (JSON.stringify(state) !== before) renderAll();
      if (changedSince) syncAgain = true;
    }
    if ('coach' in data){ coach = data.coach || null; writeLS(CKEY, coach); applyCoachPlans(); renderCoachBits(); }
    sync.last = Date.now(); syncErr = ''; writeLS(SKEY, sync);
  } catch (e) {
    syncErr = {unauthorized: 'Wrong secret key — check it in ⚙︎', too_large: 'Data too large to sync (over 5 MB) — export a backup'}[e.message] || 'Sync failed — will retry';
  } finally {
    syncing = false; renderSyncStatus();
    if (syncAgain){ syncAgain = false; scheduleSync(1500); }
  }
}
function renderSyncStatus(){
  const st = !syncOn() ? 'Not connected — data stays on this device only.'
    : syncing ? 'Syncing…'
    : syncErr ? syncErr
    : sync.last ? `Synced · ${new Date(sync.last).toLocaleString(LOC, {weekday: 'short', hour: '2-digit', minute: '2-digit'})}`
    : 'Connected';
  $('#syncStatus').textContent = st;
  $('#syncHint').textContent = syncOn()
    ? (syncErr ? '⚠︎ ' + syncErr : '')
    : '';
  $('#syncHint').hidden = !$('#syncHint').textContent;
}
window.addEventListener('online', () => scheduleSync(300));
setInterval(() => { if (document.visibilityState === 'visible') scheduleSync(0); }, 5 * 60 * 1000);

/* ---- coach messages (written by Claude into Google Drive) ---- */
const KIND = {daily: 'Daily plan', weekly: 'Weekly review', note: 'Note'};
function coachMsgs(){
  const m = coach && Array.isArray(coach.messages) ? coach.messages.filter(x => x && (x.title || x.body)) : [];
  return m.slice().sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')) || String(b.at || '').localeCompare(String(a.at || '')));
}
function fmtBody(text){
  const lines = String(text || '').replace(PLAN_RE, '').replace(ASK_RE, '').split('\n');
  let html = '', list = false;
  const inline = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
  lines.forEach(raw => {
    const l = raw.trim();
    const li = /^[-•*]\s+/.test(l);
    const tr = /^~\s*/.test(l); // "~ ..." = Thai translation of the line above, shown muted under it
    if (tr){
      const t = `<span class="tr">${inline(l.replace(/^~\s*/, ''))}</span>`;
      if (/<\/(li|p)>$/.test(html)) html = html.replace(/<\/(li|p)>$/, `<br>${t}</$1>`);
      else html += `<p>${t}</p>`;
      return;
    }
    if (list && !li){ html += '</ul>'; list = false; }
    if (!l) return;
    if (li){ if (!list){ html += '<ul>'; list = true; } html += `<li>${inline(l.replace(/^[-•*]\s+/, ''))}</li>`; }
    else if (/^#{1,4}\s+/.test(l)) html += `<h4>${inline(l.replace(/^#{1,4}\s+/, ''))}</h4>`;
    else html += `<p>${inline(l)}</p>`;
  });
  if (list) html += '</ul>';
  return html;
}
/* A coach message can carry a plan: <!--plan {"id","title","match","task","days":{"YYYY-MM-DD":{"title","subs":[]} | {"remove":true}},"deadlines":[{"replace","title","date","color"}]} -->
   Each plan is applied once per account (state.plans[id]); it fills that day's matching task's subtasks and never touches ticked tasks. */
const PLAN_RE = /<!--plan\s*([\s\S]*?)-->/g;
/* A coach message that asks the user something carries <!--ask {"id":"ask-..."} --> and gets a reply box. */
const ASK_RE = /<!--ask\s*([\s\S]*?)-->/g;
function askId(m){
  let id = null;
  String((m && m.body) || '').replace(ASK_RE, (_, j) => { try { const a = JSON.parse(j); if (a && typeof a.id === 'string') id = a.id.slice(0, 80); } catch (e) {} return ''; });
  return id;
}
function coachPlans(){
  const out = [];
  // oldest first, so a newer plan wins over an older one
  (coach && Array.isArray(coach.messages) ? coach.messages : []).filter(Boolean).slice()
    .sort((x, y) => String(x.at || '').localeCompare(String(y.at || ''))).forEach(m => {
    String((m && m.body) || '').replace(PLAN_RE, (_, j) => {
      try { const p = JSON.parse(j); if (p && typeof p.id === 'string' && ((p.days && typeof p.days === 'object') || Array.isArray(p.ops))) out.push(p); } catch (e) {}
      return '';
    });
  });
  return out;
}
/* General schedule edits from Claude: <!--plan {"id":"...","ops":[...]} --> (see coach/COACH.md, "Schedule changes").
   Never touches a ticked task; history older than 7 days is left alone. */
const KEY_RE = /^\d{4}-\d{2}-\d{2}$/;
function applyOps(ops){
  const t = todayKey(), oldest = keyOf(addDays(fromKey(t), -7));
  const okDate = k => typeof k === 'string' && KEY_RE.test(k) && k >= oldest;
  const str = (v, n) => String(v == null ? '' : v).slice(0, n || 200);
  const finder = m => { const q = str(m).toLowerCase(); return x => !!q && String(x.title || '').toLowerCase().includes(q); };
  const mkTask = o => ({id: uid(), title: str(o.title), when: str(o.when, 120), cat: CATS[o.cat] ? o.cat : 'other', min: str(o.min),
    timer: Math.max(0, Math.min(180, Number(o.timer) || 0)), subs: Array.isArray(o.subs) ? o.subs.map(x => str(x)).slice(0, 12) : []});
  const patch = (x, o) => {
    if (o.title) x.title = str(o.title);
    if (o.when != null) x.when = str(o.when, 120);
    if (CATS[o.cat]) x.cat = o.cat;
    if (o.min != null) x.min = str(o.min);
    if (Array.isArray(o.subs)) x.subs = o.subs.map(y => str(y)).slice(0, 12);
  };
  const addTo = (k, task) => { const d = editDay(k); if (!d.tasks.some(x => x.title === task.title)) d.tasks.push(task); };
  const takeFrom = (k, m) => { // remove an unticked matching task; returns it
    const d = state.days[k] ? state.days[k] : (peekDay(k).tasks.some(finder(m)) ? editDay(k) : null);
    const x = d && d.tasks.find(y => finder(m)(y) && !d.status[y.id]);
    if (!x) return null;
    d.tasks = d.tasks.filter(y => y !== x); delete d.sub[x.id];
    return x;
  };
  const futureSame = wd => Object.keys(state.days).filter(k => k >= t && fromKey(k).getDay() === wd);
  ops.slice(0, 60).forEach(o => {
    if (!o || typeof o !== 'object') return;
    const wd = Number(o.weekday), wdOk = Number.isInteger(wd) && wd >= 0 && wd <= 6;
    switch (o.op){
      case 'add': if (okDate(o.date) && o.title) addTo(o.date, mkTask(o)); break;
      case 'remove': if (okDate(o.date)) takeFrom(o.date, o.match); break;
      case 'move': {
        if (!okDate(o.from) || !okDate(o.to)) break;
        const x = takeFrom(o.from, o.match);
        if (x){ const y = {...x, id: uid()}; patch(y, o); addTo(o.to, y); }
        break;
      }
      case 'edit': {
        if (!okDate(o.date)) break;
        const d = state.days[o.date] ? state.days[o.date] : (peekDay(o.date).tasks.some(finder(o.match)) ? editDay(o.date) : null);
        const x = d && d.tasks.find(y => finder(o.match)(y) && !d.status[y.id]);
        if (x){ patch(x, o); if (Array.isArray(o.subs)) delete d.sub[x.id]; }
        break;
      }
      case 'template_add': {
        if (!wdOk || !o.title) break;
        const task = mkTask(o);
        if (!state.templates[wd].some(x => x.title === task.title)) state.templates[wd].push(task);
        futureSame(wd).forEach(k => addTo(k, {...task}));
        break;
      }
      case 'template_remove': {
        if (!wdOk) break;
        state.templates[wd] = state.templates[wd].filter(x => !finder(o.match)(x));
        futureSame(wd).forEach(k => takeFrom(k, o.match));
        break;
      }
      case 'template_edit': {
        if (!wdOk) break;
        state.templates[wd].filter(finder(o.match)).forEach(x => patch(x, o));
        futureSame(wd).forEach(k => { const d = state.days[k]; d.tasks.filter(y => finder(o.match)(y) && !d.status[y.id]).forEach(y => patch(y, o)); });
        break;
      }
      case 'event_add':
        if (o.title && typeof o.date === 'string' && KEY_RE.test(o.date))
          state.deadlines.push({id: uid(), title: str(o.title), date: o.date, color: DL_COLORS[o.color] ? o.color : 'yellow', done: false});
        break;
      case 'event_edit': {
        const x = state.deadlines.find(y => !y.done && finder(o.match)(y)); if (!x) break;
        if (o.title) x.title = str(o.title);
        if (typeof o.date === 'string' && KEY_RE.test(o.date)) x.date = o.date;
        if (DL_COLORS[o.color]) x.color = o.color;
        break;
      }
      case 'event_done': { const x = state.deadlines.find(y => !y.done && finder(o.match)(y)); if (x) x.done = true; break; }
      case 'event_remove': { const x = state.deadlines.find(y => !y.done && finder(o.match)(y)); if (x) state.deadlines = state.deadlines.filter(y => y !== x); break; }
    }
  });
}
/* Undo a coach plan: before applying one, remember the task lists, weekdays and events it changes
   (state.planUndo[id]); undoing puts those back, keeps your ticks, and marks the plan 'undone'. */
function planSnapshot(){
  const t = todayKey(), from = keyOf(addDays(fromKey(t), -7)), days = {};
  for (let i = -7; i <= 60; i++){ const k = keyOf(addDays(fromKey(t), i)); days[k] = JSON.stringify((state.days[k] || peekDay(k)).tasks); }
  Object.keys(state.days).forEach(k => { if (k >= from && !(k in days)) days[k] = JSON.stringify(state.days[k].tasks); });
  return {days, tpl: JSON.stringify(state.templates), dl: JSON.stringify(state.deadlines)};
}
function planDiff(pre){
  const u = {at: new Date().toISOString(), days: {}};
  Object.keys(pre.days).forEach(k => { const d = state.days[k]; if (d && JSON.stringify(d.tasks) !== pre.days[k]) u.days[k] = JSON.parse(pre.days[k]); });
  if (JSON.stringify(state.templates) !== pre.tpl) u.tpl = JSON.parse(pre.tpl);
  if (JSON.stringify(state.deadlines) !== pre.dl){
    const before = JSON.parse(pre.dl), ids = new Set(before.map(x => x.id));
    u.dl = {added: state.deadlines.filter(x => !ids.has(x.id)).map(x => x.id),
      before: before.filter(x => JSON.stringify(x) !== JSON.stringify(state.deadlines.find(y => y.id === x.id)))};
  }
  return Object.keys(u.days).length || u.tpl || u.dl ? u : null;
}
function undoPlan(id){
  const u = state.planUndo && state.planUndo[id]; if (!u) return;
  commit('Coach changes undone', () => {
    Object.entries(u.days).forEach(([k, tasks]) => {
      const d = editDay(k); d.tasks = tasks;
      const ids = new Set(tasks.map(x => x.id));
      Object.keys(d.status).forEach(x => { if (!ids.has(x)) delete d.status[x]; });
      Object.keys(d.sub).forEach(x => { if (!ids.has(x)) delete d.sub[x]; });
    });
    if (u.tpl) state.templates = u.tpl;
    if (u.dl){
      state.deadlines = state.deadlines.filter(x => !u.dl.added.includes(x.id));
      u.dl.before.forEach(x => { const i = state.deadlines.findIndex(y => y.id === x.id); if (i >= 0) state.deadlines[i] = x; else state.deadlines.push(x); });
    }
    state.plans[id] = 'undone'; delete state.planUndo[id];
  });
}
const planIds = m => { const ids = []; String((m && m.body) || '').replace(PLAN_RE, (_, j) => { try { const p = JSON.parse(j); if (p && typeof p.id === 'string') ids.push(p.id); } catch (e) {} return ''; }); return ids; };
function undoBtn(m){
  const ids = planIds(m);
  if (ids.some(id => state.planUndo && state.planUndo[id])) return `<button class="btn small" data-undo="${esc(ids.join(' '))}" style="margin-top:8px">Undo these changes</button>`;
  return ids.some(id => state.plans[id] === 'undone') ? '<p class="hint">Changes undone</p>' : '';
}
function applyCoachPlans(){
  const todo = coachPlans().filter(p => !state.plans[p.id]);
  if (!todo.length) return;
  commit(null, () => { // no Undo toast: each plan has its own "Undo these changes" button in Coach
    todo.forEach(p => {
      if (Array.isArray(p.ops)){
        const pre = planSnapshot();
        applyOps(p.ops); state.plans[p.id] = 'applied';
        const u = planDiff(pre);
        if (u){
          state.planUndo[p.id] = u;
          const keep = Object.entries(state.planUndo).sort((a, b) => String(b[1].at).localeCompare(String(a[1].at))).slice(0, 10);
          state.planUndo = Object.fromEntries(keep);
        }
        return;
      }
      const match = t => String(t.title || '').toLowerCase().includes(String(p.match || 'MMIT').toLowerCase());
      Object.entries(p.days).forEach(([k, v]) => {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(k) || !v) return;
        if (v.remove){ // take the matching task off that day (unless already ticked)
          const d = state.days[k] ? state.days[k] : (peekDay(k).tasks.some(match) ? editDay(k) : null);
          const t = d && d.tasks.find(match);
          if (t && !d.status[t.id]){ d.tasks = d.tasks.filter(x => x !== t); delete d.sub[t.id]; }
          return;
        }
        if (!Array.isArray(v.subs)) return;
        const d = editDay(k);
        let t = d.tasks.find(match);
        if (!t){ t = {id: uid(), ...T(String(p.task || 'MMIT project'), 'project')}; d.tasks.push(t); }
        if (d.status[t.id]) return; // already ticked that day: leave it alone
        t.subs = v.subs.map(x => String(x).slice(0, 200)).slice(0, 12);
        if (v.title) t.title = String(v.title).slice(0, 200);
        delete d.sub[t.id];
      });
      (Array.isArray(p.deadlines) ? p.deadlines : []).forEach(x => {
        if (!x || !/^\d{4}-\d{2}-\d{2}$/.test(x.date) || !x.title) return;
        const color = DL_COLORS[x.color] ? x.color : 'red';
        const old = state.deadlines.find(y => !y.done && (y.title === x.replace || y.title === x.title));
        if (old) Object.assign(old, {title: String(x.title), date: x.date, color});
        else state.deadlines.push({id: uid(), title: String(x.title), date: x.date, color, done: false});
      });
      state.plans[p.id] = 'applied';
    });
  });
}
const msgKey = m => `${m.date || ''}|${m.at || ''}|${m.title || ''}`;
function updateCoachDot(){
  const msgs = coachMsgs();
  $('#coachDot').hidden = !msgs.length || sync.seen === msgKey(msgs[0]) || view === 'coach';
}
function renderCoachBits(){
  updateCoachDot();
  if (view === 'coach') renderCoach();
  if (view === 'today') renderCoachToday();
}
function renderCoachToday(){
  const el = $('#coachToday');
  const m = coachMsgs().find(x => x.date === todayKey() && x.kind === 'daily') || coachMsgs().find(x => x.date === todayKey() && x.kind === 'weekly');
  el.hidden = !m || selected !== todayKey();
  if (el.hidden) return;
  el.innerHTML = `<div class="sechead"><h3>☀︎ ${esc(m.title || KIND[m.kind] || 'From your coach')}</h3></div>
    <div class="coachbody clamp">${fmtBody(m.body)}</div>
    <button class="btn small" data-go="coach">Read in Coach</button>`;
}
$('#coachToday').addEventListener('click', e => { if (e.target.closest('[data-go]')) setView('coach'); });
/* Coach tab: Plan (daily / weekly summaries) and Chat (notes, questions and your messages) */
let coachTab = 'plan';
const fmtDate = m => m.date && /^\d{4}-\d{2}-\d{2}$/.test(m.date) ? fromKey(m.date).toLocaleDateString(LOC, {weekday: 'short', day: 'numeric', month: 'short'}) : '';
const fmtTime = at => { const d = new Date(at); return isNaN(d) ? '' : d.toLocaleString(LOC, {weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'}); };
function askLines(m){ // the question just before the ask marker: its English line and the ~ Thai line under it
  const b = String((m && m.body) || ''); const i = b.search(/<!--ask/); if (i < 0) return '';
  const lines = b.slice(0, i).replace(PLAN_RE, '').split('\n').map(x => x.trim()).filter(Boolean);
  const out = [];
  while (lines.length && out.length < 3){ const l = lines.pop(); out.unshift(l); if (!/^~/.test(l)) break; }
  return out.join('\n');
}
function chatItems(){
  const fromCoach = coachMsgs().filter(m => m.kind === 'note' || askId(m)).map(m => ({who: 'coach', at: m.at || m.date || '', m}));
  const mine = (state.replies || []).map(r => ({who: 'me', at: r.at || '', r}));
  return fromCoach.concat(mine).sort((a, b) => String(a.at).localeCompare(String(b.at))).slice(-40);
}
function pendingAsk(chat){ // the newest coach question you haven't answered yet
  const last = chat[chat.length - 1];
  return last && last.who === 'coach' ? askId(last.m) : null;
}
function renderCoach(){
  const msgs = coachMsgs();
  if (msgs.length){ sync.seen = msgKey(msgs[0]); writeLS(SKEY, sync); $('#coachDot').hidden = true; }
  if (!syncOn()){
    $('#coachList').innerHTML = `<section class="card"><h3>Your coach</h3><div class="stack" style="margin-top:10px"><button class="btn primary" data-open="settings">Set up cloud sync</button></div></section>`;
    return;
  }
  const chat = chatItems();
  const lastCoach = chat.filter(x => x.who === 'coach').pop();
  if (coachTab === 'chat' && lastCoach && sync.seenChat !== msgKey(lastCoach.m)){ sync.seenChat = msgKey(lastCoach.m); writeLS(SKEY, sync); }
  const chatNew = lastCoach && sync.seenChat !== msgKey(lastCoach.m);
  const seg = `<div class="coachseg"><div class="seg" role="radiogroup" aria-label="Coach view">
    <button role="radio" data-ct="plan" aria-checked="${coachTab === 'plan'}">Plan</button>
    <button role="radio" data-ct="chat" aria-checked="${coachTab === 'chat'}">Chat${chatNew ? '<span class="segdot" aria-label="new"></span>' : ''}</button></div></div>`;
  // keep the cursor in the message box when a sync re-renders the page
  const focused = document.activeElement && document.activeElement.id === 'chatText';
  $('#coachList').innerHTML = seg + (coachTab === 'chat' ? chatHTML(chat) : planHTML(msgs.filter(m => m.kind !== 'note'), pendingAsk(chat)));
  if (focused){ const t = $('#chatText'); t.focus(); t.setSelectionRange(t.value.length, t.value.length); }
}
function planHTML(msgs, pend){
  if (!msgs.length) return `<section class="card"><h3>Your coach</h3><p class="hint">No messages yet · next plan at 6:00</p></section>`;
  // one full card: the newest day's daily plan (falls back to the newest message); everything else folds
  const first = msgs.find(m => m.date === msgs[0].date && m.kind === 'daily') || msgs[0];
  const older = msgs.filter(m => m !== first).slice(0, 40);
  return [first].map(m => `
    <section class="card coachmsg ${m.kind === 'weekly' ? 'weekly' : ''}">
      <div class="cm-meta"><span class="badge ok">${esc(KIND[m.kind] || 'Note')}</span><span>${fmtDate(m)}</span></div>
      ${m.title ? `<h3>${esc(m.title)}</h3>` : ''}
      <div class="coachbody">${fmtBody(m.body)}</div>
      ${undoBtn(m)}
      ${pend && pend === askId(m) ? '<button class="btn small primary" data-ct="chat" style="margin-top:10px">Answer in Chat</button>' : ''}
    </section>`).join('') + (older.length ? `
    <section class="card coachold"><h3>Earlier</h3><ul class="nlist">${older.map(m => {
      const k = msgKey(m), open = openCoach.has(k);
      return `<li class="nitem${open ? ' open' : ''}">
        <button class="nhead" data-cm="${esc(k)}" aria-expanded="${open}">
          <span class="nd">${fmtDate(m)}</span>
          <span class="nm">${esc(KIND[m.kind] || 'Note')}<b class="chev" aria-hidden="true">›</b></span>
          <span class="np">${esc(m.title || '')}</span>
        </button>
        ${open ? `<div class="coachbody cmbody">${fmtBody(m.body)}</div>` : ''}
      </li>`;
    }).join('')}</ul></section>` : '');
}
const openCoach = new Set();
/* your messages: saved in state.replies (synced); the sync asks the server to wake the coach right away */
let chatDraft = '', wakeNext = false, wakeState = {};
function chatHTML(chat){
  const log = chat.map(x => x.who === 'me'
    ? `<div class="bub me"><p>${esc(x.r.text)}</p><span class="bt">${fmtTime(x.r.at)}</span></div>`
    : x.m.kind === 'note'
    ? `<div class="bub coach">${x.m.title ? `<b class="btitle">${esc(x.m.title)}</b>` : ''}<div class="coachbody">${fmtBody(x.m.body)}</div>${undoBtn(x.m)}<span class="bt">${fmtTime(x.at)}</span></div>`
    : `<div class="bub coach"><div class="coachbody">${fmtBody(askLines(x.m))}</div><span class="bt">${esc(KIND[x.m.kind] || '')} · ${fmtDate(x.m)}</span></div>`).join('');
  const last = chat[chat.length - 1];
  const w = last && last.who === 'me' ? wakeState[last.r.id] : null;
  const st = !last || last.who !== 'me' ? ''
    : w === 'pending' ? 'Sending…'
    : w === 'sent' ? 'Sent ✓ · your coach replies in a few minutes'
    : 'Sent ✓ · your coach reads it at 6:00';
  return `<section class="card chat">
    <div class="chatlog">${log}</div>
    ${st ? `<p class="hint chatst">${st}</p>` : ''}
    <form class="reply" id="chatForm" autocomplete="off">
      <textarea id="chatText" rows="2" placeholder="Message your coach…" aria-label="Message your coach">${esc(chatDraft)}</textarea>
      <button class="btn primary small" type="submit">Send</button></form>
  </section>`;
}
$('#coachList').addEventListener('input', e => { if (e.target.id === 'chatText') chatDraft = e.target.value; });
$('#coachList').addEventListener('submit', e => {
  if (e.target.id !== 'chatForm') return;
  e.preventDefault();
  const text = $('#chatText').value.trim();
  if (!text) return;
  chatDraft = '';
  const id = uid();
  wakeState[id] = 'pending'; wakeNext = id;
  commit(null, () => {
    state.replies.push({id, ask: pendingAsk(chatItems()), at: new Date().toISOString(), text: text.slice(0, 2000)});
    state.replies = state.replies.slice(-60);
  });
  renderCoach(); scheduleSync(0);
});
$('#coachList').addEventListener('click', e => {
  if (e.target.closest('[data-open]')) return $('#openSettings').click();
  const ub = e.target.closest('[data-undo]');
  if (ub){ ub.dataset.undo.split(' ').forEach(undoPlan); renderCoach(); return; }
  const t = e.target.closest('[data-ct]');
  if (t){ coachTab = t.dataset.ct; renderCoach(); if (coachTab === 'chat') window.scrollTo(0, document.body.scrollHeight); return; }
  const b = e.target.closest('[data-cm]'); if (!b) return;
  const k = b.dataset.cm; openCoach.has(k) ? openCoach.delete(k) : openCoach.add(k); renderCoach();
});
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
  ['today','projects','stats','notes','coach'].forEach(n => { $('#view-' + n).hidden = n !== v; });
  $$('.tab').forEach(b => b.setAttribute('aria-current', b.dataset.view === v ? 'page' : 'false'));
  $('#viewTitle').textContent = {today: 'Daily Checklist', projects: 'Projects', stats: 'Stats', notes: 'Journal', coach: 'Coach'}[v];
  window.scrollTo(0, 0);
  renderAll();
}
$$('.tab').forEach(b => b.onclick = () => setView(b.dataset.view));

/* ================= render: today ================= */
function renderCalendar(){
  const y = calMonth.getFullYear(), m = calMonth.getMonth();
  $('#monthLabel').textContent = calMonth.toLocaleDateString(LOC, {month: 'long', year: 'numeric'});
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
    if (HOLIDAYS[k]) cls.push('hol');
    let label = `${d} ${calMonth.toLocaleDateString(LOC, {month: 'long'})}`;
    if (pr) label += `, ${pr.done} of ${pr.total} done`;
    if (mood) label += `, mood ${MOODS[mood - 1].l}`;
    if (dlTop[k]) label += `, event (${DL_COLORS[dlTop[k]].l})`;
    if (HOLIDAYS[k]) label += `, holiday: ${HOLIDAYS[k]}`;
    const marks = (mood ? `<i style="background:${MOODS[mood - 1].c}"></i>` : '') + (dlTop[k] ? `<i class="dl" style="background:${DL_COLORS[dlTop[k]].c}"></i>` : '');
    html += `<button class="${cls.join(' ')}" data-k="${k}" style="--p:${p}" aria-label="${esc(label)}"><span class="ring"><span>${d}</span></span><span class="marks">${marks}</span></button>`;
  }
  $('#grid').innerHTML = html;
}

function countdown(date){
  const n = dayDiff(todayKey(), date);
  if (n < 0) return {t: `${-n}d overdue`, cls: 'over'};
  if (n === 0) return {t: 'Today', cls: 'near'};
  if (n === 1) return {t: 'Tomorrow', cls: 'near'};
  return {t: `in ${n} days`, cls: n <= 3 ? 'near' : ''};
}
let dlAll = false;
const DL_DAYS = 7;
function renderDeadlines(){
  const all = state.deadlines.filter(x => !x.done).sort((a, b) => a.date.localeCompare(b.date) || DL_COLORS[b.color].rank - DL_COLORS[a.color].rank);
  const t = todayKey();
  let list = all.filter(x => dayDiff(t, x.date) <= DL_DAYS);
  if (!list.length && all.length) list = all.slice(0, 1);
  const later = all.length - list.length;
  if (dlAll) list = all;
  const more = later ? `<li class="dlmore"><button class="btn small" id="dlMore">${dlAll ? 'Show less' : `+${later} later`}</button></li>` : '';
  $('#dlList').innerHTML = (list.length ? list.map(x => {
    const c = countdown(x.date); const col = DL_COLORS[x.color];
    return `<li class="dlitem" data-id="${esc(x.id)}" style="--dc:${col.c}">
      <button class="check" data-act="dldone" aria-label="Done: ${esc(x.title)}"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></button>
      <button class="t" data-act="dledit" aria-label="Edit ${esc(x.title)}"><div>${esc(x.title)}</div>
        <span class="when">${fromKey(x.date).toLocaleDateString(LOC, {weekday: 'short', day: 'numeric', month: 'short'})} · <span class="imp"><i class="cdot"></i>${col.l}</span></span></button>
      <span class="cd ${c.cls}">${c.t}</span>
      <button class="act" data-act="dldel" aria-label="Delete ${esc(x.title)}">×</button></li>`;
  }).join('') : '<li class="empty">No events yet</li>') + more;
}

function taskHTML(t, st, kind, extra){
  const c = catOf(t.cat);
  const d = peekDay(selected);
  const subsDone = (kind === 'fixed' && d.sub[t.id]) || [];
  const minBtn = t.min
    ? `<button class="minbtn" data-act="min">${st === 'min' ? '↺ Undo “minimum”' : 'Minimum: ' + esc(t.min)}</button>` : '';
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
      ${t.when ? `<div class="when">↪ ${esc(t.when)}</div>` : ''}
      <div class="meta"><span class="chip"><i style="background:${c.color}"></i>${c.label}</span>
        ${t.timer ? `<span class="chip">⏱ ${t.timer} min</span>` : ''}
        ${extra || ''}
        ${st === 'min' ? '<span class="badge">Minimum done</span>' : ''}</div>
      ${subs}${minBtn}
    </div>
    ${t.timer ? `<button class="act play" data-act="timer" aria-label="Timer ${t.timer} min">▶</button>` : ''}
    <button class="act" data-act="edit" aria-label="Edit ${esc(t.title)}">✎</button>
  </li>`;
}

function relLabel(k){
  return {0: 'Today', [-1]: 'Yesterday', 1: 'Tomorrow'}[dayDiff(todayKey(), k)] || '';
}

function renderDay(){
  const date = fromKey(selected);
  const d = peekDay(selected);
  $('#dayTitle').textContent = date.toLocaleDateString(LOC, {weekday: 'long', day: 'numeric', month: 'long'});
  const rel = relLabel(selected);
  $('#relDay').hidden = !rel; $('#relDay').textContent = rel;
  $('#holDay').hidden = !HOLIDAYS[selected]; $('#holDay').textContent = HOLIDAYS[selected] || '';

  // events on this day: the same items as Upcoming events, shown here too (not counted in progress)
  const evs = state.deadlines.filter(x => x.date === selected).sort((a, b) => DL_COLORS[b.color].rank - DL_COLORS[a.color].rank);
  $('#dayEvents').innerHTML = evs.map(x => `<li class="task evt ${x.done ? 'full' : ''}" data-ev="${esc(x.id)}" style="--dc:${DL_COLORS[x.color].c}">
      <button class="check" data-act="evdone" aria-pressed="${!!x.done}" aria-label="Done: ${esc(x.title)}"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></button>
      <div class="body"><div class="title">${esc(x.title)}</div><span class="evtag"><i class="cdot"></i>Event · ${DL_COLORS[x.color].l}</span></div></li>`).join('');
  // fixed tasks
  $('#tasks').innerHTML = d.tasks.length || evs.length
    ? d.tasks.map(t => taskHTML(t, d.status[t.id], 'fixed')).join('')
    : '<li class="emptymsg">No scheduled tasks for this day</li>';

  // flexible habits
  const show = [], met = [];
  state.flex.forEach(f => {
    const st = d.flex && d.flex[f.id];
    const n = flexWeekCount(f.id, selected);
    if (st || n < f.perWeek) show.push({f, st, n}); else met.push(f);
  });
  $('#flexWrap').hidden = !state.flex.length;
  $('#flexList').innerHTML = show.map(({f, st, n}) =>
    taskHTML(f, st, 'flex', `<span class="badge ${n >= f.perWeek ? 'ok' : ''}">This week ${n}/${f.perWeek}</span>`)).join('');
  $('#flexDone').hidden = !met.length;
  $('#flexDone').textContent = met.length ? 'Weekly target met ✓ ' + met.map(f => f.title).join(', ') : '';

  const flexDone = flexDoneIds(d).length;
  const done = d.tasks.filter(t => d.status[t.id]).length + flexDone;
  const total = d.tasks.length + flexDone;
  $('#dayCount').textContent = `${done}/${total}`;
  $('#dayBar').style.width = (total ? done / total * 100 : 0) + '%';

  $('#moods').innerHTML = MOODS.map(m =>
    `<button role="radio" aria-checked="${d.mood === m.v}" data-v="${m.v}" aria-label="${m.l}" title="${m.l}">${m.e}</button>`).join('');
  $('#energy').innerHTML = '<span>Energy</span>' + ENERGY.map(x =>
    `<button role="radio" aria-checked="${d.energy === x.v}" data-v="${x.v}">${x.l}</button>`).join('');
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
      <div class="meter" role="img" aria-label="${n} of ${g}"><div style="width:${Math.min(n / g, 1) * 100}%"></div></div>
      <b>${n}/${g}${met ? ' ✓' : ''}</b></div>`;
  }).join('') : '<p class="hint">No goals set yet. Set them in ⚙︎</p>';
  const nActive = active.filter(Boolean).length;
  $('#activeDots').innerHTML = `<span>Did at least one thing: <b>${nActive}/7</b> days</span>` +
    keys.map((k, i) => `<i class="${active[i] ? 'on' : ''}" title="${DOW_SHORT[WEEK_ORDER[i]]}"></i>`).join('');
}

/* ================= render: stats ================= */
/* habits: week view + overall totals (only counts what was done) */
let habitWeek = null, ovMode = 'month';
const habitCats = () => GOAL_CATS.filter(c => state.goals[c] > 0);
const catDot = c => `<i style="display:inline-block;width:8px;height:8px;border-radius:50%;background:${catOf(c).color};margin-right:6px"></i>`;
function renderHabitWeek(){
  const cur = weekKeys(todayKey())[0];
  if (!habitWeek || habitWeek > cur) habitWeek = cur;
  const keys = weekKeys(habitWeek); const first = firstDay();
  $('#hwLabel').textContent = habitWeek === cur ? `This week · ${fmtShort(keys[0])} – ${fmtShort(keys[6])}` : `${fmtShort(keys[0])} – ${fmtShort(keys[6])}`;
  $('#hwNext').disabled = habitWeek >= cur;
  $('#hwPrev').disabled = !first || keys[0] <= first;
  const cats = habitCats();
  $('#hwList').innerHTML = cats.length ? cats.map(c => {
    const on = keys.map(k => catsDone(k).has(c)); const n = on.filter(Boolean).length; const g = state.goals[c];
    return `<div class="hw"><span>${catDot(c)}${catOf(c).label}</span>
      <span class="dots">${on.map(x => `<i class="${x ? 'on' : ''}"></i>`).join('')}</span>
      <b class="${n >= g ? 'up' : ''}">${n}/${g}${n >= g ? ' ✓' : ''}</b></div>`;
  }).join('') : '<p class="hint">No data yet</p>';
}
$('#hwPrev').onclick = () => { habitWeek = keyOf(addDays(fromKey(habitWeek), -7)); renderHabitWeek(); };
$('#hwNext').onclick = () => { habitWeek = keyOf(addDays(fromKey(habitWeek), 7)); renderHabitWeek(); };

function renderOverall(){
  $$('#ovMode button').forEach(b => b.setAttribute('aria-checked', String(b.dataset.m === ovMode)));
  const first = firstDay(); const tk = todayKey();
  if (!first){ $('#ovSub').textContent = ''; $('#ovList').innerHTML = '<p class="hint">No data yet</p>'; return; }
  let from = first, to = tk, ms = '', me = '9999';
  if (ovMode === 'month'){
    const y = statMonth.getFullYear(), m = statMonth.getMonth();
    ms = keyOf(new Date(y, m, 1)); me = keyOf(new Date(y, m + 1, 0));
    from = ms > first ? ms : first; to = me < tk ? me : tk;
  }
  $('#ovSub').textContent = ovMode === 'month'
    ? statMonth.toLocaleDateString(LOC, {month: 'long', year: 'numeric'})
    : `Since ${fmtShort(first)}`;
  const days = []; for (let k = from; k <= to; k = keyOf(addDays(fromKey(k), 1))) days.push(k);
  // a week belongs to the month of its Thursday; a first week that started mid-week is skipped
  const mondays = [];
  for (let wk = weekKeys(first)[0]; wk <= tk; wk = keyOf(addDays(fromKey(wk), 7))){
    const thu = keyOf(addDays(fromKey(wk), 3));
    if (wk >= first && thu >= ms && thu <= me) mondays.push(wk);
  }
  const cats = habitCats();
  $('#ovList').innerHTML = from > to || !cats.length ? '<p class="hint">No data yet</p>' : cats.map(c => {
    const d = days.filter(k => catsDone(k).has(c)).length;
    const w = mondays.filter(mk => weekKeys(mk).filter(k => catsDone(k).has(c)).length >= state.goals[c]).length;
    return `<div class="ov"><span>${catDot(c)}${catOf(c).label}</span><span><b>${d}</b> ${d === 1 ? 'day' : 'days'}</span><span><b>${w}</b> ${w === 1 ? 'week' : 'weeks'} on goal</span></div>`;
  }).join('');
}
$('#ovMode').addEventListener('click', e => { const b = e.target.closest('[data-m]'); if (!b) return; ovMode = b.dataset.m; renderOverall(); });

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

/* ================= life in weeks ================= */
// One box = one week. Each row = one year of age (52 boxes, starting on that year's birthday).
// Before the first day logged in the app: one calm color. From then on: real colors (tasks % or mood).
const TASK_SHADES = ['#cfe9d3', '#97d1a3', '#56ae70', '#2c7f4b'];
const DAY_MS = 86400000;
let lifeSel = null, lifeYearsLive = null;
const bdayAt = (b, age) => new Date(b.getFullYear() + age, b.getMonth(), b.getDate());
function lifeBox(b, age, w){
  const start = addDays(bdayAt(b, age), w * 7);
  const end = w === 51 ? bdayAt(b, age + 1) : addDays(start, 7); // last box runs to the next birthday
  return {start, end};
}
function lifeWeekData(start, end){
  let done = 0, total = 0, logged = 0; const moods = [];
  for (let d = start; d < end; d = addDays(d, 1)){
    const k = keyOf(d), day = state.days[k];
    if (!day) continue;
    const p = progress(k), wrote = (day.note && day.note.trim()) || day.mood;
    if (!(p && p.done) && !wrote) continue;
    logged++;
    if (p){ done += p.done; total += p.total; }
    if (day.mood) moods.push(day.mood);
  }
  return {logged, pct: total ? done / total : null, mood: moods.length ? moods.reduce((a, c) => a + c, 0) / moods.length : null};
}
function lifeColor(data){
  if (state.life.mode === 'mood') return data.mood ? MOODS[Math.round(data.mood) - 1].c : null;
  if (data.pct == null) return data.logged ? TASK_SHADES[0] : null;
  return TASK_SHADES[Math.min(3, Math.floor(data.pct * 4))];
}
function lifeAppStart(){ // first day with anything logged
  const first = Object.keys(state.days).filter(k => { const d = state.days[k], p = progress(k); return (p && p.done) || (d.note && d.note.trim()) || d.mood; }).sort()[0];
  return fromKey(first || todayKey());
}
function renderLife(){
  const L = state.life;
  $$('#lifeMode button').forEach(b => b.setAttribute('aria-checked', String(b.dataset.m === L.mode)));
  const hasBirth = /^\d{4}-\d{2}-\d{2}$/.test(L.birth) && L.birth < todayKey();
  $('#lifeSetup').hidden = hasBirth; $('#lifeBody').hidden = !hasBirth; $('#lifeMode').hidden = !hasBirth;
  if (!hasBirth){ $('#lifeBirth').value = L.birth || ''; return; }

  const years = lifeYearsLive || L.years;
  const b = fromKey(L.birth), today = fromKey(todayKey());
  const appStart = lifeAppStart();
  const lived = Math.floor((today - b) / DAY_MS), left = Math.max(0, Math.round((bdayAt(b, years) - today) / DAY_MS));
  let age = today.getFullYear() - b.getFullYear(); if (bdayAt(b, age) > today) age--;

  $('#lifeYears').value = years; $('#lifeYearsVal').textContent = years;
  $('#lifeLeft').innerHTML = `<b>${Math.floor(left / 7).toLocaleString('en-US')}</b> weeks left <span>(= ${left.toLocaleString('en-US')} days)</span>`;
  $('#lifeSub').textContent = `Age ${age} · ${Math.floor(lived / 7).toLocaleString('en-US')} weeks lived · ${Math.min(100, Math.round(lived / (lived + left) * 100))}% of ${years} years`;

  let html = '', ages = '';
  for (let y = 0; y < years; y++){
    ages += `<span>${y % 10 === 0 ? y : ''}</span>`;
    for (let w = 0; w < 52; w++){
      const {start, end} = lifeBox(b, y, w);
      let cls = 'fut', style = '';
      if (start > today) cls = 'fut';
      else if (end > today) { cls = 'now'; const c = lifeColor(lifeWeekData(start, end)); if (c) style = `background:${c}`; }
      else if (end <= appStart) cls = 'past';
      else { const c = lifeColor(lifeWeekData(start, end)); cls = c ? 'real' : 'miss'; if (c) style = `background:${c}`; }
      const i = y * 52 + w;
      html += `<i class="${cls}${lifeSel === i ? ' sel' : ''}" data-i="${i}"${style ? ` style="${style}"` : ''}></i>`;
    }
  }
  $('#lifeGrid').innerHTML = html; $('#lifeAges').innerHTML = ages;
  // colors only: tasks = light → dark green, mood = the 5 mood colors
  $('#lifeLegend').innerHTML = (L.mode === 'mood' ? MOODS.map(m => m.c) : TASK_SHADES).map(c => `<i style="background:${c}"></i>`).join('');
  updateLifeTip();
}
function updateLifeTip(){
  $('#lifeTip').hidden = lifeSel == null || !state.life.birth;
  if ($('#lifeTip').hidden) return;
  const b = fromKey(state.life.birth), y = Math.floor(lifeSel / 52), w = lifeSel % 52;
  const {start, end} = lifeBox(b, y, w), today = fromKey(todayKey());
  const range = `${fmtShort(keyOf(start))} – ${fmtShort(keyOf(addDays(end, -1)))} ${addDays(end, -1).getFullYear()}`;
  let info;
  if (start > today) info = 'still ahead of you';
  else if (end <= lifeAppStart()) info = 'before you started the app';
  else { const d = lifeWeekData(start, end);
    info = d.logged ? [`${d.logged} ${d.logged === 1 ? 'day' : 'days'} logged`, d.pct != null ? `${Math.round(d.pct * 100)}% done` : '', d.mood ? `mood ${MOODS[Math.round(d.mood) - 1].e} ${d.mood.toFixed(1)}` : ''].filter(Boolean).join(' · ')
      : 'nothing logged in the app'; }
  $('#lifeTip').textContent = `Age ${y}, week ${w + 1} · ${range} · ${info}`;
}
$('#lifeGrid').addEventListener('click', e => {
  const c = e.target.closest('[data-i]'); if (!c) return;
  const i = +c.dataset.i; const old = $('#lifeGrid .sel'); if (old) old.classList.remove('sel');
  lifeSel = lifeSel === i ? null : i; if (lifeSel != null) c.classList.add('sel');
  updateLifeTip();
});
$('#lifeMode').addEventListener('click', e => {
  const b = e.target.closest('[data-m]'); if (!b || b.dataset.m === state.life.mode) return;
  commit(null, () => { state.life.mode = b.dataset.m; });
});
$('#lifeYears').addEventListener('input', e => { lifeYearsLive = +e.target.value; renderLife(); });
$('#lifeYears').addEventListener('change', e => { const v = +e.target.value; lifeYearsLive = null; commit(null, () => { state.life.years = v; }); });
$('#lifeSave').onclick = () => {
  const v = $('#lifeBirth').value;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v) || v >= todayKey()) { $('#lifeBirth').focus(); return; }
  commit('Birthday saved', () => { state.life.birth = v; });
};
$('#lifeEdit').onclick = () => { $('#lifeSetup').hidden = false; $('#lifeBody').hidden = true; $('#lifeBirth').value = state.life.birth; };

function renderStats(){
  renderLife();
  $('#statMonthLabel').textContent = statMonth.toLocaleDateString(LOC, {month: 'long', year: 'numeric'});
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
    <div class="tile"><b>${active}<small style="font-size:14px;color:var(--muted)">/${keys.length}</small></b><span>Active days</span></div>
    <div class="tile"><b>${Math.round(avg * 100)}%</b><span>Avg. completion per day</span></div>
    <div class="tile"><b>${moodAvg ? MOODS[Math.round(moodAvg) - 1].e + ' ' + moodAvg.toFixed(1) : '–'}</b><span>Avg. mood</span></div>`;

  // daily bars
  $('#dayBars').innerHTML = allKeys.map(k => {
    const p = progress(k); const future = k > tk;
    const h = p ? Math.max(p.done / p.total * 100, p.done ? 4 : 0) : 0;
    return `<button class="${future ? 'future' : ''} ${p ? '' : 'nodata'} ${k === barSel ? 'on' : ''}" data-k="${k}" aria-label="${fmtShort(k)} ${p ? Math.round(p.done / p.total * 100) + '%' : 'no data'}"><i style="height:${h}%"></i></button>`;
  }).join('');
  $('#dayAxis').innerHTML = `<span>1</span><span>${Math.ceil(allKeys.length / 2)}</span><span>${allKeys.length}</span>`;
  updateBarTip();
  renderDayLine(allKeys);

  renderHabitWeek(); renderOverall();

  // mood insight
  // bar chart: average % of tasks done per mood level — only days that have both a mood and tasks
  const both = keys.filter(k => state.days[k] && state.days[k].mood && progress(k));
  if (both.length < 3){
    $('#moodInsight').innerHTML = `<p class="hint">${both.length}/3 days with mood + tasks</p>`;
  } else {
    // all five moods, best first; moods with no days show "–"
    const groups = MOODS.slice().reverse().map(m => {
      const ks = both.filter(k => state.days[k].mood === m.v);
      return {m, n: ks.length, avg: ks.length ? Math.round(ks.reduce((a, k) => a + pct(k), 0) / ks.length * 100) : 0};
    });
    const used = groups.filter(g => g.n);
    const best = used[0], worst = used[used.length - 1];
    const line = g => `${g.m.e} ${g.m.l} days: <b>${g.avg}%</b> done`;
    const label = used.map(g => `${g.m.l}: ${g.avg}% done (${g.n} ${g.n === 1 ? 'day' : 'days'})`).join('; ');
    $('#moodInsight').innerHTML = `
      <p class="msum">${used.length > 1 ? line(best) + ' · ' + line(worst) : line(best)}</p>
      <div class="mchart" role="img" aria-label="Average tasks done by mood. ${label}">
        <div class="mplot">${groups.map(g => g.n
          ? `<div class="mcol"><b style="bottom:${g.avg}%">${g.avg}%</b><i style="height:${Math.max(g.avg, 1.5)}%;background:${g.m.c}"></i></div>`
          : `<div class="mcol empty"><b style="bottom:0">–</b></div>`).join('')}</div>
        <div class="mx">${groups.map(g => `<span><em>${g.m.e}</em>${g.m.l}<br>${g.n}d</span>`).join('')}</div>
      </div>`;
  }
}
/* energy or mood as a line over the completion bars; no line through days that weren't logged */
let lineMode = readLS('dailyChecklist.line') || 'energy';
function renderDayLine(keys){
  $$('#lineMode button').forEach(b => b.setAttribute('aria-checked', String(b.dataset.m === lineMode)));
  const on = lineMode !== 'off';
  $('#barWrap').classList.toggle('withline', on);
  if (!on){ $('#lineOver').innerHTML = ''; $('#yLabels').innerHTML = ''; return; }
  const levels = lineMode === 'energy' ? ENERGY.map(x => x.l) : MOODS.map(m => m.e);
  const n = levels.length, y = v => 10 + (v - 1) / (n - 1) * 80; // % from the bottom
  const val = k => { const d = state.days[k]; const v = d && (lineMode === 'energy' ? d.energy : d.mood); return v >= 1 && v <= n ? v : 0; };
  const x = i => (i + .5) / keys.length * 100;
  const pts = keys.map((k, i) => ({i, v: val(k)}));
  let segs = '';
  pts.forEach((p, j) => { const q = pts[j + 1]; if (p.v && q && q.v) segs += `<line x1="${x(p.i)}" y1="${100 - y(p.v)}" x2="${x(q.i)}" y2="${100 - y(q.v)}"/>`; });
  const guides = levels.map((_, j) => `<line class="guide" x1="0" x2="100" y1="${100 - y(j + 1)}" y2="${100 - y(j + 1)}"/>`).join('');
  $('#lineOver').innerHTML = `<svg viewBox="0 0 100 100" preserveAspectRatio="none">${guides}${segs}</svg>` +
    pts.filter(p => p.v).map(p => `<i style="left:${x(p.i)}%;bottom:${y(p.v)}%"></i>`).join('');
  $('#yLabels').innerHTML = levels.map((l, j) => `<span style="bottom:${y(j + 1)}%">${l}</span>`).join('');
}
$('#lineMode').addEventListener('click', e => {
  const b = e.target.closest('[data-m]'); if (!b) return;
  lineMode = b.dataset.m; writeLS('dailyChecklist.line', lineMode);
  renderDayLine(monthKeys(statMonth, false));
});
function updateBarTip(){
  $('#barTip').hidden = !barSel || !monthKeys(statMonth, false).includes(barSel);
  if ($('#barTip').hidden) return;
  const p = progress(barSel); const d = state.days[barSel];
  const mood = (d && d.mood ? ' · ' + MOODS[d.mood - 1].e : '') + (d && d.energy ? ' · Energy ' + ENERGY[d.energy - 1].l : '');
  $('#barTip').textContent = `${fromKey(barSel).toLocaleDateString(LOC, {weekday: 'short', day: 'numeric', month: 'short'})} · ` +
    (p ? `${p.done}/${p.total} (${Math.round(p.done / p.total * 100)}%)` : 'not logged') + mood;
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
// Collapsed by default: a "Today" overview card, then one folded card per week.
const openWeeks = new Set(), openNotes = new Set();
const hasEntry = d => d && ((d.note && d.note.trim()) || (d.reflect && d.reflect.trim()) || d.mood);
const notePreview = d => ((d.note || '').trim() || (d.reflect || '').trim()).replace(/\s+/g, ' ');
const moodAvgOf = ks => { const m = ks.map(k => state.days[k].mood).filter(Boolean); return m.length ? m.reduce((a, b) => a + b, 0) / m.length : 0; };
function noteItem(k, hl, open, label){
  const d = state.days[k], p = progress(k);
  const meta = [d.mood ? MOODS[d.mood - 1].e : '', p && p.total ? `${p.done}/${p.total} done` : ''].filter(Boolean).join(' · ');
  const prev = notePreview(d);
  return `<li class="nitem${open ? ' open' : ''}">
    <button class="nhead" data-toggle="${k}" aria-expanded="${open}">
      <span class="nd">${label || fromKey(k).toLocaleDateString(LOC, {weekday: 'short', day: 'numeric', month: 'short'})}</span>
      <span class="nm">${meta}<b class="chev" aria-hidden="true">›</b></span>
      ${open ? '' : `<span class="np">${prev ? hl(prev) : 'Mood only — no journal'}</span>`}
    </button>
    ${open ? `<div class="nbody">
      ${d.note && d.note.trim() ? `<p>${hl(d.note)}</p>` : ''}
      ${d.reflect && d.reflect.trim() ? `<p class="r">Check-in: ${hl(d.reflect)}</p>` : ''}
      <button class="btn small" data-k="${k}">Open this day</button>
    </div>` : ''}
  </li>`;
}
function renderNotes(){
  const q = $('#search').value.trim();
  const ql = q.toLowerCase();
  const keys = Object.keys(state.days).filter(k => hasEntry(state.days[k])).sort().reverse();
  const match = k => ((state.days[k].note || '') + '\n' + (state.days[k].reflect || '')).toLowerCase().includes(ql);
  const hits = ql ? keys.filter(match) : keys;
  const re = q ? new RegExp(esc(q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi') : null;
  const hl = s => { const e = esc(s); return re ? e.replace(re, m => `<mark>${m}</mark>`) : e; };
  $('#notesCount').textContent = q ? `${hits.length} of ${keys.length} days match` : '';
  $('#notesCount').hidden = !q;

  const tk = todayKey(), thisMon = weekKeys(tk)[0], lastMon = weekKeys(keyOf(addDays(fromKey(tk), -7)))[0];
  let html = '';
  if (!q){
    const td = state.days[tk];
    html += `<section class="card jtoday"><div class="sechead"><h3>Today</h3><span class="hint">${fromKey(tk).toLocaleDateString(LOC, {weekday: 'long', day: 'numeric', month: 'short'})}</span></div>` +
      (hasEntry(td) ? `<ul class="nlist">${noteItem(tk, hl, openNotes.has(tk), 'Your journal')}</ul>`
        : `<p class="hint">No journal yet today.</p><button class="btn small" data-k="${tk}">Write today's journal</button>`) + `</section>`;
  }
  const weeks = {};
  hits.filter(k => q || k !== tk).forEach(k => { const w = weekKeys(k)[0]; (weeks[w] = weeks[w] || []).push(k); });
  html += Object.keys(weeks).sort().reverse().map(w => {
    const ks = weeks[w], open = !!q || openWeeks.has(w), wk = weekKeys(w), avg = moodAvgOf(ks);
    const label = w === thisMon ? 'This week' : w === lastMon ? 'Last week' : `${fmtShort(wk[0])} – ${fmtShort(wk[6])}`;
    const sub = (w === thisMon || w === lastMon ? `${fmtShort(wk[0])} – ${fmtShort(wk[6])} · ` : '') +
      `${ks.length} ${ks.length === 1 ? 'day' : 'days'}` + (avg ? ` · ${MOODS[Math.round(avg) - 1].e} ${avg.toFixed(1)}` : '');
    return `<section class="jweek${open ? ' open' : ''}">
      <button class="whead" data-week="${w}" aria-expanded="${open}"><span><b>${label}</b><span class="wm">${sub}</span></span><b class="chev" aria-hidden="true">›</b></button>
      ${open ? `<ul class="nlist">${ks.map(k => noteItem(k, hl, !!q || openNotes.has(k))).join('')}</ul>` : ''}
    </section>`;
  }).join('');
  if (!hits.length && (q || !keys.length)) html += `<p class="card hint">${q ? 'No journal entries match' : 'No entries yet. Write at the bottom of the “Today” page.'}</p>`;
  $('#notesList').innerHTML = html;
}
$('#search').addEventListener('input', renderNotes);
$('#notesList').addEventListener('click', e => {
  const t = e.target.closest('[data-toggle],[data-week],[data-k]'); if (!t) return;
  if (t.dataset.toggle){ const k = t.dataset.toggle; openNotes.has(k) ? openNotes.delete(k) : openNotes.add(k); renderNotes(); return; }
  if (t.dataset.week){ const w = t.dataset.week; openWeeks.has(w) ? openWeeks.delete(w) : openWeeks.add(w); renderNotes(); return; }
  selected = t.dataset.k; const d = fromKey(selected); calMonth = new Date(d.getFullYear(), d.getMonth(), 1);
  setView('today');
});

/* ================= projects (read-only timeline per group of categories) ================= */
let projSel = null, projEdit = null;
const projOpenWeeks = new Set();
function projTasks(p, k){ // this project's tasks on day k -> [{title, st}]  st: 'full' | 'min' | ''
  const d = state.days[k] || (k >= todayKey() ? peekDay(k) : null);
  if (!d) return [];
  const out = d.tasks.filter(t => p.cats.includes(t.cat)).map(t => ({title: t.title, st: (d.status || {})[t.id] || ''}));
  state.flex.forEach(f => { if (p.cats.includes(f.cat) && d.flex && d.flex[f.id]) out.push({title: f.title, st: d.flex[f.id]}); });
  return out;
}
function projRange(p){
  const t = todayKey();
  const start = Object.keys(state.days).sort().find(k => state.days[k].tasks.some(x => p.cats.includes(x.cat))) || t;
  let end = p.goal ? p.goal.date : keyOf(addDays(fromKey(weekKeys(t)[6]), 7)); // no goal: through next week
  if (end < t) end = t;
  return {start: start < end ? start : end, end};
}
function projData(p){
  const t = todayKey(), {start, end} = projRange(p);
  // events that belong to this project: its goal, or a title sharing a word with the project name (e.g. "TOEIC")
  const words = p.name.toLowerCase().match(/[a-z0-9฀-๿一-鿿]{3,}/g) || [];
  const mine = x => (p.goal && x.date === p.goal.date && x.title === p.goal.title) || words.some(w => x.title.toLowerCase().includes(w));
  const days = [];
  let done = 0, missed = 0, ahead = 0;
  for (let k = start; k <= end; k = keyOf(addDays(fromKey(k), 1))){
    const tasks = projTasks(p, k);
    const events = state.deadlines.filter(x => x.date === k && !x.done && mine(x));
    tasks.forEach(x => { if (x.st) done++; else if (k < t) missed++; else ahead++; });
    days.push({k, tasks, events});
  }
  return {start, end, days, done, missed, ahead};
}
function projBar(r){
  const tot = r.done + r.missed + r.ahead || 1;
  return `<div class="pbar" aria-hidden="true"><i class="d" style="width:${r.done / tot * 100}%"></i><i class="m" style="width:${r.missed / tot * 100}%"></i></div>
    <div class="pnums"><span><i class="sw d"></i>${r.done} done</span><span><i class="sw m"></i>${r.missed} missed</span><span><i class="sw a"></i>${r.ahead} to go</span></div>`;
}
const projLeft = p => { if (!p.goal) return ''; const n = dayDiff(todayKey(), p.goal.date); return n > 0 ? `${n} days left` : n === 0 ? 'Goal day' : `${-n}d past goal`; };
const projDots = p => p.cats.map(c => `<i class="pdot" style="background:${catOf(c).color}"></i>`).join('');
function renderProjects(){
  const el = $('#projView');
  if (projEdit) return renderProjEdit(el);
  const p = state.projects.find(x => x.id === projSel);
  if (!p){
    projSel = null;
    el.innerHTML = state.projects.map(x => {
      const r = projData(x);
      return `<button class="card pcard" data-p="${esc(x.id)}">
        <span class="phead"><span class="pname">${projDots(x)}${esc(x.name)}</span><b class="chev" aria-hidden="true">›</b></span>
        <span class="pmeta">${x.goal ? `${projLeft(x)} · ${fromKey(x.goal.date).toLocaleDateString(LOC, {day: 'numeric', month: 'short', year: 'numeric'})}` : 'No goal date'}</span>
        ${projBar(r)}</button>`;
    }).join('') + `<button class="btn" data-pnew>+ New project</button>`;
    return;
  }
  const r = projData(p), t = todayKey();
  const weeks = [];
  r.days.forEach(d => { const w = weekKeys(d.k)[0]; let g = weeks[weeks.length - 1]; if (!g || g.w !== w){ g = {w, days: []}; weeks.push(g); } g.days.push(d); });
  const thisW = weekKeys(t)[0];
  const sym = (x, k) => x.st === 'min' ? '<b class="ps min">½</b>' : x.st ? '<b class="ps ok">✓</b>' : k < t ? '<b class="ps miss">✗</b>' : '<b class="ps todo">○</b>';
  el.innerHTML = `<section class="card">
      <div class="sechead"><button class="btn small" data-pback>‹ Projects</button><button class="btn small" data-pedit>Edit</button></div>
      <h2 class="ptitle">${projDots(p)}${esc(p.name)}</h2>
      <p class="pmeta">${p.goal ? `${projLeft(p)} · ${esc(p.goal.title || 'Goal')} · ${fromKey(p.goal.date).toLocaleDateString(LOC, {weekday: 'short', day: 'numeric', month: 'short'})}` : 'No goal date'}</p>
      ${projBar(r)}
    </section>` + weeks.map(g => {
      const open = projOpenWeeks.has(g.w) || (g.w === thisW && !projOpenWeeks.has('x' + g.w));
      const all = g.days.flatMap(d => d.tasks), past = g.w < thisW;
      const ok = all.filter(x => x.st).length, ev = g.days.some(d => d.events.length);
      const label = g.w === thisW ? 'This week' : 'Week of ' + fmtShort(g.w);
      const marks = g.days.flatMap(d => d.tasks.map(x => sym(x, d.k))).join('');
      return `<section class="jweek pweek${open ? ' open' : ''}">
        <button class="whead" data-pw="${g.w}" aria-expanded="${open}"><span>${label}${ev ? ' <i class="pev">◆</i>' : ''}<span class="wm pmarks">${all.length ? marks : '–'}</span></span>
          <span class="wm">${all.length ? (past || g.w === thisW ? `${ok}/${all.length}` : `${all.length} planned`) : ''}<b class="chev" aria-hidden="true">›</b></span></button>
        ${open ? `<ul class="nlist">${g.days.filter(d => d.tasks.length || d.events.length).map(d => `
          <li class="pday${d.k === t ? ' today' : ''}"><button data-k="${d.k}">
            <span class="pd">${fromKey(d.k).toLocaleDateString(LOC, {weekday: 'short', day: 'numeric'})}</span>
            <span class="pt">${d.tasks.map(x => `<span>${sym(x, d.k)}${esc(x.title)}</span>`).join('')}${d.events.map(x => `<span class="pevt"><i class="pev" style="color:${DL_COLORS[x.color].c}">◆</i> ${esc(x.title)}</span>`).join('')}</span>
          </button></li>`).join('') || '<li class="pday"><span class="pd" style="padding:9px 14px;display:block">–</span></li>'}</ul>` : ''}
      </section>`;
    }).join('');
}
function renderProjEdit(el){
  const p = projEdit;
  const evs = state.deadlines.filter(x => !x.done).sort((a, b) => a.date.localeCompare(b.date));
  const custom = p.goal && !evs.some(x => x.date === p.goal.date && x.title === p.goal.title);
  el.innerHTML = `<section class="card pedit">
    <h3>${state.projects.some(x => x.id === p.id) ? 'Edit project' : 'New project'}</h3>
    <input type="text" id="peName" value="${esc(p.name)}" placeholder="Name" aria-label="Project name">
    <div class="pcats" role="group" aria-label="Categories">${Object.entries(CATS).filter(([c]) => c !== 'other').map(([c, v]) =>
      `<button type="button" data-pc="${c}" aria-pressed="${p.cats.includes(c)}"><i style="background:${v.color}"></i>${esc(v.label)}</button>`).join('')}</div>
    <select id="peGoal" aria-label="Goal">
      <option value="">No goal date</option>
      ${evs.map(x => `<option value="${esc(x.id)}" ${p.goal && p.goal.date === x.date && p.goal.title === x.title ? 'selected' : ''}>${esc(x.title)} · ${fmtShort(x.date)}</option>`).join('')}
      ${custom ? `<option value="keep" selected>${esc(p.goal.title || 'Goal')} · ${fmtShort(p.goal.date)}</option>` : ''}
    </select>
    <div class="stack"><button class="btn primary" data-psave>Save</button><button class="btn" data-pcancel>Cancel</button>
      ${state.projects.some(x => x.id === p.id) ? '<button class="btn" data-pdel>Delete</button>' : ''}</div>
  </section>`;
}
$('#projView').addEventListener('click', e => {
  const b = e.target.closest('[data-p],[data-pnew],[data-pback],[data-pedit],[data-pw],[data-k],[data-pc],[data-psave],[data-pcancel],[data-pdel]');
  if (!b) return;
  const ds = b.dataset;
  if (ds.pc){ projEdit.name = $('#peName').value; const i = projEdit.cats.indexOf(ds.pc); i < 0 ? projEdit.cats.push(ds.pc) : projEdit.cats.splice(i, 1); return renderProjects(); }
  if ('psave' in ds){
    const name = $('#peName').value.trim(); if (!name || !projEdit.cats.length) return;
    const gv = $('#peGoal').value, ev = state.deadlines.find(x => x.id === gv);
    const goal = gv === 'keep' ? projEdit.goal : ev ? {date: ev.date, title: ev.title} : null;
    const x = {id: projEdit.id, name: name.slice(0, 80), cats: projEdit.cats.slice(), goal};
    projSel = x.id; projEdit = null;
    commit(null, () => { const i = state.projects.findIndex(y => y.id === x.id); if (i < 0) state.projects.push(x); else state.projects[i] = x; });
    return;
  }
  if ('pdel' in ds){ const id = projEdit.id, n = projEdit.name; projEdit = null; projSel = null; commit(`Deleted “${n}”`, () => { state.projects = state.projects.filter(y => y.id !== id); }); return; }
  if ('pcancel' in ds){ projEdit = null; return renderProjects(); }
  if ('pnew' in ds){ projEdit = {id: uid(), name: '', cats: [], goal: null}; return renderProjects(); }
  if ('pedit' in ds){ projEdit = clone(state.projects.find(x => x.id === projSel)); return renderProjects(); }
  if ('pback' in ds){ projSel = null; window.scrollTo(0, 0); return renderProjects(); }
  if (ds.p){ projSel = ds.p; window.scrollTo(0, 0); return renderProjects(); }
  if (ds.pw){
    const w = ds.pw, isThis = w === weekKeys(todayKey())[0];
    if (isThis) projOpenWeeks.has('x' + w) ? projOpenWeeks.delete('x' + w) : projOpenWeeks.add('x' + w);
    else projOpenWeeks.has(w) ? projOpenWeeks.delete(w) : projOpenWeeks.add(w);
    return renderProjects();
  }
  if (ds.k){ selected = ds.k; const d = fromKey(selected); calMonth = new Date(d.getFullYear(), d.getMonth(), 1); setView('today'); }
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
  commit(`Applied ${p.title.split(':')[0]}`, () => {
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
  el.innerHTML = `<h3>${isUpdate ? 'Plan update' : 'New plan'}: ${esc(p.title)}</h3>
    ${isUpdate ? `<p class="hint" style="margin-top:4px">${esc(p.updateNote)}</p>` : ''}
    <ul>${p.points.map(s => `<li>${esc(s)}</li>`).join('')}</ul>
    <div class="stack" style="margin-top:10px"><button class="btn primary" data-preset="${p.id}" data-act="apply">Use this plan</button>
    <button class="btn" data-preset="${p.id}" data-act="skip">Not now</button></div>`;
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
  if (view === 'today'){ renderPresetBanner(); renderCoachToday(); renderCalendar(); renderDeadlines(); renderDay(); renderWeek(); }
  else if (view === 'stats') renderStats();
  else if (view === 'coach') renderCoach();
  else if (view === 'projects') renderProjects();
  else renderNotes();
  updateCoachDot();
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
enableDrag($('#tasks'), ids => commit('Reordered', () => { const d = editDay(selected); d.tasks = reorder(d.tasks, ids); }));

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
$('#energy').addEventListener('click', e => {
  const b = e.target.closest('[data-v]'); if (!b) return;
  const v = Number(b.dataset.v);
  commit(null, () => { const d = editDay(selected); d.energy = d.energy === v ? 0 : v; });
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
  commit(id ? 'Event updated' : null, () => {
    if (id){ const x = state.deadlines.find(y => y.id === id); if (x) Object.assign(x, {title, date, color}); }
    else state.deadlines.push({id: uid(), title, date, color, done: false});
  });
  closeDlForm();
});
$('#dayEvents').addEventListener('click', e => {
  const b = e.target.closest('[data-act=evdone]'); if (!b) return;
  const id = b.closest('[data-ev]').dataset.ev; const x = state.deadlines.find(y => y.id === id); if (!x) return;
  commit(x.done ? null : `Done: ${x.title} 🎉`, () => { const y = state.deadlines.find(z => z.id === id); y.done = !y.done; });
});
$('#dlList').addEventListener('click', e => {
  if (e.target.closest('#dlMore')){ dlAll = !dlAll; return renderDeadlines(); }
  const b = e.target.closest('[data-act]'); if (!b) return;
  const id = b.closest('li').dataset.id; const x = state.deadlines.find(y => y.id === id); if (!x) return;
  if (b.dataset.act === 'dledit') return openDlForm(x);
  if (b.dataset.act === 'dldone') commit(`Done: ${x.title} 🎉`, () => { state.deadlines.find(y => y.id === id).done = true; });
  else commit(`Deleted “${x.title}”`, () => { state.deadlines = state.deadlines.filter(y => y.id !== id); });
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
  $('#edTitle').textContent = ctx.id ? 'Edit task' : (ctx.scope === 'flex' ? 'Add flexible habit' : 'Add task');
  $('#edScope').textContent = ctx.scope === 'day'
    ? `Only for ${fromKey(ctx.key).toLocaleDateString(LOC, {weekday: 'long', day: 'numeric', month: 'short'})} (weekly schedule unchanged — edit it in ⚙︎)`
    : ctx.scope === 'tpl' ? `${DOW_LONG[ctx.dow]} schedule · applies to days not yet ticked`
    : 'Shows every day until the weekly target is met';
  $('#edName').value = t.title;
  $('#edWhen').value = t.when || '';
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
    title, when: $('#edWhen').value.trim().slice(0, 120), cat: $('#edCat').value, min: $('#edMin').value.trim(),
    timer: Math.max(0, Math.min(180, parseInt($('#edTimer').value, 10) || 0)),
    subs: $('#edSubs').value.split('\n').map(s => s.trim()).filter(Boolean)
  };
  if (ctx.scope === 'flex') data.perWeek = Math.max(1, Math.min(7, parseInt($('#edPerWeek').value, 10) || 1));
  commit(ctx.id ? 'Saved' : 'Task added', () => {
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
  commit(`Deleted “${t.title}”`, () => {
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
      ${extra === 'flex' ? `<span class="chip">${t.perWeek}×/week</span>` : ''}
      ${t.timer ? `<span class="chip">⏱ ${t.timer}</span>` : ''}
      ${t.subs.length ? `<span class="chip">☑ ${t.subs.length} steps</span>` : ''}
      ${t.min ? '<span class="chip">has minimum</span>' : ''}</div></div>
    <button class="act" data-act="edit" aria-label="Edit ${esc(t.title)}">✎</button></li>`;
}
function renderSettings(){
  $('#tabs').innerHTML = WEEK_ORDER.map(d => `<button role="tab" data-d="${d}" aria-selected="${d === tplDay}">${DOW_SHORT[d]}</button>`).join('');
  const list = state.templates[tplDay];
  $('#tplList').innerHTML = list.length ? list.map(t => tplRow(t)).join('') : '<li class="hint">No tasks on this day yet</li>';
  $('#flexSetList').innerHTML = state.flex.length ? state.flex.map(t => tplRow(t, 'flex')).join('') : '<li class="hint">None yet</li>';
  $('#presetList').innerHTML = PRESETS.map(p => `<div class="tpl"><div class="body"><div class="title">${esc(p.title)}</div>
      <div class="meta"><span class="chip">${state.presets[p.id] === 'applied' ? 'In use ✓' : 'Not used'}</span></div></div>
      <button class="btn small" data-preset="${p.id}" data-act="apply">${state.presets[p.id] === 'applied' ? 'Re-apply' : 'Use this plan'}</button></div>`).join('');
  $('#goalSet').innerHTML = GOAL_CATS.map(c =>
    `<label><span>${catOf(c).label}</span><input type="number" min="0" max="7" inputmode="numeric" data-c="${c}" value="${state.goals[c] || 0}"></label>`).join('');
}
$('#openSettings').onclick = () => {
  tplDay = fromKey(selected).getDay(); renderSettings();
  $('#syncUrl').value = sync.url || ''; $('#syncSecret').value = sync.secret || ''; renderSyncStatus();
  $('#settings').hidden = false; lockScroll(true);
};
$('#syncSave').onclick = () => {
  const url = $('#syncUrl').value.trim(), secret = $('#syncSecret').value.trim();
  if (!/^https:\/\/script\.google(usercontent)?\.com\//.test(url)){ $('#syncStatus').textContent = 'That doesn\'t look like an Apps Script web app URL (it should start with https://script.google.com/)'; return; }
  if (!secret){ $('#syncStatus').textContent = 'Enter your secret key'; return; }
  sync.url = url; sync.secret = secret; syncErr = ''; writeLS(SKEY, sync);
  doSync();
};
$('#syncOff').onclick = () => {
  sync = {}; writeLS(SKEY, sync); syncErr = ''; renderSyncStatus(); renderAll();
};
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
enableDrag($('#tplList'), ids => { commit('Reordered', () => { state.templates[tplDay] = reorder(state.templates[tplDay], ids); }); renderSettings(); });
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
  commit(`Updated ${date.toLocaleDateString(LOC, {weekday: 'long', day: 'numeric', month: 'short'})} to match the schedule`, () => mergeDayWithTemplate(selected));
  closeSettings();
};
$('#resetTpl').onclick = () => {
  commit('Default schedule restored', () => { state.templates = defaultTemplates(); });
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
      commit(`Imported ${Object.keys(s.days).length} days`, () => { state = migrate(s); });
      closeSettings();
    } catch (err) { alert('This file is not a checklist backup.'); }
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
  if (timer && !confirm(`A timer for “${timer.title}” is running. Start a new one instead?`)) return;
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
    $('#tmTime').textContent = 'Done!';
    $('#tmProg').style.strokeDashoffset = 0;
    $('#tmHint').textContent = 'Time\'s up — ticked for you 🎉';
    $('#tmPause').textContent = 'Close'; $('#tmMin').hidden = true; $('#tmStop').hidden = true;
    return;
  }
  if (!timer){ if (!$('#timerSheet').hidden) closeTimer(); renderPill(); return; }
  const r = remaining();
  if (r <= 0 && timer.remain == null){ finishTimer(); return; }
  box.classList.remove('done');
  $('#tmTitle').textContent = timer.title;
  $('#tmTime').textContent = mmss(r);
  $('#tmProg').style.strokeDashoffset = 326.73 * (r / timer.dur);
  $('#tmHint').textContent = 'Keep the screen on to hear the alarm when time\'s up';
  $('#tmPause').textContent = timer.remain != null ? 'Resume' : 'Pause';
  $('#tmMin').hidden = false; $('#tmStop').hidden = false;
  renderPill();
}
function renderPill(){
  const show = !!timer && $('#timerSheet').hidden;
  $('#timerPill').hidden = !show;
  if (show) $('#timerPill').textContent = `⏱ ${mmss(remaining())}${timer.remain != null ? ' (paused)' : ''} · ${timer.title}`;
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
  scheduleSync(300);
});

applyCoachPlans();
renderAll();
renderSyncStatus();
if (timer) renderPill();
doSync();

if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')){
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
})();
