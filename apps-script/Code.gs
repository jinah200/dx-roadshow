/**
 * DX Roadshow · live survey backend (Google Apps Script)
 * ------------------------------------------------------------
 * 1) Create a new Google Sheet → Extensions → Apps Script
 * 2) Replace all code with this file and save
 * 3) Deploy → New deployment → Type: Web app
 *      - Execute as: Me
 *      - Who has access: Anyone
 * 4) Paste the issued web app URL (ends in /exec) into
 *    SURVEY_ENDPOINT in assets/config.js
 *
 * Responses accumulate in the 'responses' sheet, and every
 * attendee's browser fetches the totals every few seconds.
 */

const SHEET_NAME = 'responses';
const CACHE_SEC = 3;          // results cache (seconds) — lightens load when many poll at once
const ADMIN_TOKEN = 'dx2026'; // reset password — change it if you use it

function sheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) {
    sh = ss.insertSheet(SHEET_NAME);
    sh.appendRow(['timestamp', 'session', 'clientId', 'q1', 'q2']);
    sh.setFrozenRows(1);
  }
  return sh;
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

/** GET ?action=results&session=xxx  → totals */
function doGet(e) {
  const p = (e && e.parameter) || {};
  const session = String(p.session || 'default').slice(0, 40);

  if (p.action === 'reset') {
    if (p.token !== ADMIN_TOKEN) return json_({ ok: false, error: 'invalid token' });
    const sh = sheet_();
    const values = sh.getDataRange().getValues();
    for (let i = values.length - 1; i >= 1; i--) {
      if (String(values[i][1]) === session) sh.deleteRow(i + 1);
    }
    CacheService.getScriptCache().remove('r_' + session);
    return json_({ ok: true, reset: session });
  }

  return json_(results_(session));
}

function results_(session) {
  const cache = CacheService.getScriptCache();
  const hit = cache.get('r_' + session);
  if (hit) return JSON.parse(hit);

  const values = sheet_().getDataRange().getValues();
  const latest = {}; // one response per clientId (the latest one wins)
  for (let i = 1; i < values.length; i++) {
    const r = values[i];
    if (String(r[1]) !== session) continue;
    latest[String(r[2])] = { q1: String(r[3]), q2: String(r[4]) };
  }
  const q1 = {}, q2 = {};
  let total = 0;
  Object.keys(latest).forEach(function (k) {
    total++;
    const a = latest[k];
    if (a.q1) q1[a.q1] = (q1[a.q1] || 0) + 1;
    if (a.q2) q2[a.q2] = (q2[a.q2] || 0) + 1;
  });
  const out = { ok: true, session: session, total: total, q1: q1, q2: q2, updatedAt: new Date().toISOString() };
  cache.put('r_' + session, JSON.stringify(out), CACHE_SEC);
  return out;
}

/** POST (text/plain JSON) {session, clientId, q1, q2} → save response */
function doPost(e) {
  let body = {};
  try { body = JSON.parse(e.postData.contents); } catch (err) { return json_({ ok: false, error: 'bad json' }); }
  const session = String(body.session || 'default').slice(0, 40);
  const clientId = String(body.clientId || '').slice(0, 60);
  const q1 = String(body.q1 || '').slice(0, 40);
  const q2 = String(body.q2 || '').slice(0, 40);
  if (!clientId || !q1) return json_({ ok: false, error: 'missing fields' });

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    sheet_().appendRow([new Date(), session, clientId, q1, q2]);
  } finally {
    lock.releaseLock();
  }
  CacheService.getScriptCache().remove('r_' + session);
  return json_(results_(session));
}
