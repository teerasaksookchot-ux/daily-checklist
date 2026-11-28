/**
 * Daily Checklist — cloud sync backend (Google Apps Script).
 *
 * Stores the app's data as "checklist-data.json" in a Drive folder named "Daily Checklist",
 * and returns the coach messages Claude writes to "coach.json".
 *
 * Setup (once):
 *   1. Run setup() from the editor and allow access. Copy the secret key from the log.
 *   2. Deploy > New deployment > Web app: Execute as "Me", Who has access "Anyone".
 *   3. Paste the web app URL + secret key into the app (⚙︎ > Cloud sync).
 * The secret is kept in Script Properties, never in this file.
 */

const FOLDER_NAME = 'Daily Checklist';
const DATA_FILE = 'checklist-data.json';
const COACH_FILE = 'coach.json';

function setup() {
  const props = PropertiesService.getScriptProperties();
  let secret = props.getProperty('SECRET');
  if (!secret) {
    secret = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '').slice(0, 8);
    props.setProperty('SECRET', secret);
  }
  const folder = folder_();
  if (!findFile_(COACH_FILE, folder)) {
    folder.createFile(COACH_FILE, JSON.stringify({updated: null, messages: []}, null, 1), 'application/json');
  }
  Logger.log('Folder: ' + folder.getUrl());
  Logger.log('YOUR SECRET KEY (paste into the app): ' + secret);
}

function doGet() {
  return out_({ok: true, app: 'daily-checklist', hint: 'Sync endpoint is working. The app talks to it with POST.'});
}

function doPost(e) {
  let req;
  try { req = JSON.parse(e.postData.contents); } catch (err) { return out_({ok: false, error: 'bad_request'}); }
  const secret = PropertiesService.getScriptProperties().getProperty('SECRET');
  if (!secret || !req || req.secret !== secret) return out_({ok: false, error: 'unauthorized'});

  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const folder = folder_();
    const dataFile = findFile_(DATA_FILE, folder);
    const stored = dataFile ? readJson_(dataFile) : null;
    let merged = stored;
    if (req.state && req.state.days) {
      merged = mergeStates_(stored, req.state);
      merged.syncedAt = new Date().toISOString();
      const text = JSON.stringify(merged);
      if (dataFile) dataFile.setContent(text);
      else folder.createFile(DATA_FILE, text, 'application/json');
    }
    // coach.json may be (re)created by Claude anywhere in Drive — use the newest one.
    const coachFile = findFile_(COACH_FILE, null);
    return out_({ok: true, state: merged, coach: coachFile ? readJson_(coachFile) : null});
  } finally {
    lock.releaseLock();
  }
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

function folder_() {
  const it = DriveApp.getFoldersByName(FOLDER_NAME);
  return it.hasNext() ? it.next() : DriveApp.createFolder(FOLDER_NAME);
}

function findFile_(name, folder) {
  const it = folder ? folder.getFilesByName(name) : DriveApp.getFilesByName(name);
  let best = null;
  while (it.hasNext()) {
    const f = it.next();
    if (f.isTrashed()) continue;
    if (!best || f.getLastUpdated() > best.getLastUpdated()) best = f;
  }
  return best;
}

function readJson_(file) {
  try { return JSON.parse(file.getBlob().getDataAsString('UTF-8')); } catch (err) { return null; }
}

function out_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
