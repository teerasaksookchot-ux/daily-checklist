/**
 * Daily Checklist — cloud sync backend (Google Apps Script).
 *
 * What it stores (in a Drive folder "Daily Checklist" that this script creates):
 *   checklist-data.json  — the app's data (tasks, journal, mood, schedule)
 *   coach.json           — messages from your Claude coach
 *   coach-profile.md     — Claude's running notes about you (continuity between runs)
 *
 * Security model
 *   - Drive permission is "drive.file": the script can only see files IT created,
 *     never the rest of your Drive (see appsscript.json).
 *   - Two separate keys, kept in Script Properties (never in this file):
 *       SECRET        — the app's key: full sync (read + write your data).
 *       COACH_SECRET  — Claude's key: read your data, write ONLY coach messages + profile.
 *                       A leaked coach key can't change or delete your data.
 *   - Request size limits, input validation, keys compared in constant time.
 *   - If a key may have leaked: run rotateSecret() or rotateCoachSecret(),
 *     then put the new key where it's used. The old key stops working at once.
 *
 * Setup (once):
 *   1. Run setup() from the editor and allow access. Copy both keys from the log.
 *   2. Deploy > New deployment > Web app: Execute as "Me", Who has access "Anyone".
 *   3. Paste the web app URL + SECRET into the app (⚙︎ > Cloud sync).
 *   4. Give the URL + COACH_SECRET to the Claude scheduled task (as a secret, not in the prompt).
 *
 * API (POST, body = JSON sent as text/plain):
 *   {secret, state?, wake?}                           app sync  → {ok, state, coach, wake?}
 *       wake: true = you replied to the coach; start a coach run now (see wakeCoach_)
 *   {coachSecret, action:'coach_get', days?}          Claude    → {ok, state, coach, profile}
 *   {coachSecret, action:'coach_post', message}       Claude    → {ok, count}
 *       message = {date:'YYYY-MM-DD', kind:'daily'|'weekly'|'note', title, body}
 *   {coachSecret, action:'profile_set', profile}      Claude    → {ok}
 */

const FOLDER_NAME = 'Daily Checklist';
const FILES = {
  data:    {name: 'checklist-data.json', mime: 'application/json'},
  coach:   {name: 'coach.json',          mime: 'application/json'},
  profile: {name: 'coach-profile.md',    mime: 'text/markdown'},
};
const LIMITS = {
  body: 5 * 1024 * 1024,   // whole request: 5 MB (years of journal fit well under this)
  title: 200,
  msgBody: 20000,          // one coach message
  profile: 100000,         // coach-profile.md
  keepMessages: 200,       // older coach messages are dropped
};
const DRIVE = 'https://www.googleapis.com/drive/v3/files';
const UPLOAD = 'https://www.googleapis.com/upload/drive/v3/files';

/* ---------- run these from the editor ---------- */

function setup() {
  const props = PropertiesService.getScriptProperties();
  if (!props.getProperty('SECRET')) props.setProperty('SECRET', newKey_());
  if (!props.getProperty('COACH_SECRET')) props.setProperty('COACH_SECRET', newKey_());
  const folderId = folderId_();
  if (!readText_('coach')) writeText_('coach', JSON.stringify({updated: null, messages: []}, null, 1));
  if (readText_('profile') === null) writeText_('profile', '# About me (kept by my Claude coach)\n');
  Logger.log('Folder: https://drive.google.com/drive/folders/' + folderId);
  Logger.log('APP KEY (paste into the app ⚙︎): ' + props.getProperty('SECRET'));
  Logger.log('COACH KEY (for the Claude scheduled task): ' + props.getProperty('COACH_SECRET'));
}

/** New app key. Paste it into the app on every device afterwards. */
function rotateSecret() {
  const k = newKey_();
  PropertiesService.getScriptProperties().setProperty('SECRET', k);
  Logger.log('NEW APP KEY: ' + k);
}

/** New coach key. Update it in the Claude scheduled task afterwards. */
function rotateCoachSecret() {
  const k = newKey_();
  PropertiesService.getScriptProperties().setProperty('COACH_SECRET', k);
  Logger.log('NEW COACH KEY: ' + k);
}

/** Delete all coach messages (editor only — not reachable from the web). The profile is kept. */
function clearCoachMessages() {
  writeText_('coach', JSON.stringify({updated: new Date().toISOString(), messages: []}, null, 1));
  Logger.log('All coach messages deleted.');
}

/* ---------- web app ---------- */

function doGet() {
  return out_({ok: true, app: 'daily-checklist'});
}

function doPost(e) {
  if (!e || !e.postData || !e.postData.contents) return out_({ok: false, error: 'bad_request'});
  if (e.postData.contents.length > LIMITS.body) return out_({ok: false, error: 'too_large'});
  let req;
  try { req = JSON.parse(e.postData.contents); } catch (err) { return out_({ok: false, error: 'bad_request'}); }
  if (!req || typeof req !== 'object') return out_({ok: false, error: 'bad_request'});

  const props = PropertiesService.getScriptProperties();
  const isApp = safeEq_(req.secret, props.getProperty('SECRET'));
  const isCoach = !isApp && safeEq_(req.coachSecret, props.getProperty('COACH_SECRET'));
  if (!isApp && !isCoach) return out_({ok: false, error: 'unauthorized'});

  const lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return out_({ok: false, error: 'busy'});
  try {
    if (isApp) return out_(appSync_(req));
    switch (req.action) {
      case 'coach_get':   return out_(coachGet_(req));
      case 'coach_post':  return out_(coachPost_(req));
      case 'profile_set': return out_(profileSet_(req));
      default:            return out_({ok: false, error: 'unknown_action'});
    }
  } catch (err) {
    console.error(err);
    return out_({ok: false, error: 'server_error'});
  } finally {
    lock.releaseLock();
  }
}

function appSync_(req) {
  let merged = readJson_('data');
  if (req.state !== undefined) {
    if (!validState_(req.state)) return {ok: false, error: 'bad_state'};
    merged = mergeStates_(merged, req.state);
    merged.syncedAt = new Date().toISOString();
    writeText_('data', JSON.stringify(merged));
  }
  const res = {ok: true, state: merged, coach: readJson_('coach')};
  if (req.wake === true) res.wake = wakeCoach_(); // after the save, so the coach sees the reply
  return res;
}

/* ---------- wake the coach when you reply in the app ----------
 * Script Properties (Project Settings > Script Properties), from the coach's API trigger on claude.ai:
 *   ROUTINE_URL    — the trigger's URL (https://api.anthropic.com/…/fire)
 *   ROUTINE_TOKEN  — its token (keep it secret; it can only start that one scheduled task)
 *   ROUTINE_BETA   — optional: the anthropic-beta header value shown with the trigger
 * Limits keep a leaked app key from burning your runs: one wake per minute, WAKE.perDay a day.
 */
const WAKE = {perDay: 8, gapMs: 60 * 1000, beta: 'experimental-cc-routine-2026-04-01',
  text: 'REPLY RUN: the user just replied to you in the app. Follow the section "Replies from the app" in coach/COACH.md. Do not post the daily message or the weekly review in this run.'};

function wakeCoach_() {
  const props = PropertiesService.getScriptProperties();
  const url = props.getProperty('ROUTINE_URL'), token = props.getProperty('ROUTINE_TOKEN');
  if (!url || !token || !/^https:\/\/api\.anthropic\.com\//.test(url)) return 'not_configured';
  const today = Utilities.formatDate(new Date(), 'Asia/Bangkok', 'yyyy-MM-dd');
  let log = {};
  try { log = JSON.parse(props.getProperty('WAKE_LOG') || '{}'); } catch (err) {}
  const n = log.day === today ? (log.n || 0) : 0;
  if (n >= WAKE.perDay || Date.now() - (log.last || 0) < WAKE.gapMs) return 'limited';
  props.setProperty('WAKE_LOG', JSON.stringify({day: today, n: n + 1, last: Date.now()}));
  const r = UrlFetchApp.fetch(url, {
    method: 'post', contentType: 'application/json', muteHttpExceptions: true,
    headers: {Authorization: 'Bearer ' + token, 'anthropic-version': '2023-06-01', 'anthropic-beta': props.getProperty('ROUTINE_BETA') || WAKE.beta},
    payload: JSON.stringify({text: WAKE.text})
  });
  const code = r.getResponseCode();
  if (code >= 200 && code < 300) return 'sent';
  console.error('wake failed: ' + code + ' ' + r.getContentText().slice(0, 300));
  return 'error';
}

/** Run from the editor once after setting ROUTINE_URL / ROUTINE_TOKEN: starts one coach run and logs the result. */
function testWake() {
  PropertiesService.getScriptProperties().deleteProperty('WAKE_LOG');
  Logger.log('wake: ' + wakeCoach_());
}

function coachGet_(req) {
  const state = readJson_('data');
  const days = Number(req.days);
  if (state && state.days && days > 0 && days <= 3660) {
    const from = Utilities.formatDate(new Date(Date.now() - days * 86400000), 'Asia/Bangkok', 'yyyy-MM-dd');
    const kept = {};
    Object.keys(state.days).forEach(k => { if (k >= from) kept[k] = state.days[k]; });
    state.days = kept;
  }
  return {ok: true, state: state, coach: readJson_('coach'), profile: readText_('profile') || ''};
}

function coachPost_(req) {
  const m = req.message;
  if (!m || typeof m !== 'object') return {ok: false, error: 'bad_message'};
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(m.date || ''))) return {ok: false, error: 'bad_date'};
  if (['daily', 'weekly', 'note'].indexOf(m.kind) < 0) return {ok: false, error: 'bad_kind'};
  const title = String(m.title || '').slice(0, LIMITS.title);
  const body = String(m.body || '');
  if (!title && !body) return {ok: false, error: 'empty_message'};
  if (body.length > LIMITS.msgBody) return {ok: false, error: 'too_large'};

  const coach = readJson_('coach') || {};
  const list = Array.isArray(coach.messages) ? coach.messages : [];
  list.unshift({date: m.date, kind: m.kind, at: new Date().toISOString(), title: title, body: body});
  const doc = {updated: new Date().toISOString(), messages: list.slice(0, LIMITS.keepMessages)};
  writeText_('coach', JSON.stringify(doc, null, 1));
  return {ok: true, count: doc.messages.length};
}

function profileSet_(req) {
  if (typeof req.profile !== 'string' || !req.profile.trim()) return {ok: false, error: 'bad_profile'};
  if (req.profile.length > LIMITS.profile) return {ok: false, error: 'too_large'};
  writeText_('profile', req.profile);
  return {ok: true};
}

function validState_(s) {
  if (!s || typeof s !== 'object' || Array.isArray(s)) return false;
  if (!s.days || typeof s.days !== 'object' || Array.isArray(s.days)) return false;
  return Object.keys(s.days).every(k => /^\d{4}-\d{2}-\d{2}$/.test(k) && s.days[k] && typeof s.days[k] === 'object');
}

/* Same merge rule as the app: each day and the settings block keep whichever side changed last. */
function mergeStates_(a, b) {
  if (!a || !a.days) return b;
  if (!b || !b.days) return a;
  const pick = (x, y, ux, uy) => ux > uy ? x : uy > ux ? y : (JSON.stringify(y).length >= JSON.stringify(x).length ? y : x);
  const meta = pick(a, b, a.metaU || 0, b.metaU || 0);
  const out = {};
  Object.keys(meta).forEach(k => { if (k !== 'days') out[k] = meta[k]; });
  out.days = {};
  const keys = {};
  Object.keys(a.days).concat(Object.keys(b.days)).forEach(k => { keys[k] = true; });
  Object.keys(keys).forEach(k => {
    const x = a.days[k], y = b.days[k];
    out.days[k] = !x ? y : !y ? x : pick(x, y, x.u || 0, y.u || 0);
  });
  return out;
}

/* ---------- Drive (drive.file scope: only files this script created) ---------- */

function api_(method, url, payload, contentType) {
  const opt = {method: method, headers: {Authorization: 'Bearer ' + ScriptApp.getOAuthToken()}, muteHttpExceptions: true};
  if (payload !== undefined) { opt.payload = payload; opt.contentType = contentType || 'application/json'; }
  const res = UrlFetchApp.fetch(url, opt);
  return {code: res.getResponseCode(), text: res.getContentText('UTF-8')};
}

function alive_(id) {
  if (!id) return false;
  const r = api_('get', DRIVE + '/' + encodeURIComponent(id) + '?fields=id,trashed');
  return r.code === 200 && !JSON.parse(r.text).trashed;
}

function folderId_() {
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty('FOLDER_ID');
  if (alive_(id)) return id;
  const r = api_('post', DRIVE + '?fields=id', JSON.stringify({name: FOLDER_NAME, mimeType: 'application/vnd.google-apps.folder'}));
  if (r.code !== 200) throw new Error('folder create failed: ' + r.code + ' ' + r.text);
  const newId = JSON.parse(r.text).id;
  props.setProperty('FOLDER_ID', newId);
  return newId;
}

function fileId_(key) {
  const id = PropertiesService.getScriptProperties().getProperty('FILE_' + key);
  return alive_(id) ? id : null;
}

function readText_(key) {
  const id = fileId_(key);
  if (!id) return null;
  const r = api_('get', DRIVE + '/' + encodeURIComponent(id) + '?alt=media');
  if (r.code !== 200) throw new Error('read failed: ' + r.code);
  return r.text;
}

function readJson_(key) {
  const t = readText_(key);
  if (t === null) return null;
  try { return JSON.parse(t); } catch (err) { return null; }
}

function writeText_(key, text) {
  const f = FILES[key];
  const id = fileId_(key);
  if (id) {
    const r = api_('patch', UPLOAD + '/' + encodeURIComponent(id) + '?uploadType=media', utf8_(text), f.mime + '; charset=UTF-8');
    if (r.code !== 200) throw new Error('write failed: ' + r.code + ' ' + r.text);
    return;
  }
  const boundary = 'b' + Utilities.getUuid().replace(/-/g, '');
  const meta = JSON.stringify({name: f.name, mimeType: f.mime, parents: [folderId_()]});
  const body = '--' + boundary + '\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n' + meta +
    '\r\n--' + boundary + '\r\nContent-Type: ' + f.mime + '; charset=UTF-8\r\n\r\n' + text +
    '\r\n--' + boundary + '--';
  const r = api_('post', UPLOAD + '?uploadType=multipart&fields=id', utf8_(body), 'multipart/related; boundary=' + boundary);
  if (r.code !== 200) throw new Error('create failed: ' + r.code + ' ' + r.text);
  PropertiesService.getScriptProperties().setProperty('FILE_' + key, JSON.parse(r.text).id);
}

/* ---------- helpers ---------- */

/** Text → UTF-8 bytes, so Thai / Chinese journal text is stored exactly. */
function utf8_(text) {
  return Utilities.newBlob('').setDataFromString(text, 'UTF-8').getBytes();
}

function newKey_() {
  // 256 random bits from two UUIDs (UUID v4 = 122 random bits each) → 64 hex chars
  return (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '');
}

/** Compare keys without leaking how many leading characters matched. */
function safeEq_(given, expected) {
  if (typeof given !== 'string' || typeof expected !== 'string' || !expected) return false;
  let diff = given.length ^ expected.length;
  for (let i = 0; i < expected.length; i++) diff |= (given.charCodeAt(i % (given.length || 1)) || 0) ^ expected.charCodeAt(i);
  return diff === 0;
}

function out_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
