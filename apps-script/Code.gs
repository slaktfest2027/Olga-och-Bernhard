/**
 * Släktfest 2027: receives answers from the web page and writes them to this
 * Google Sheet.
 *
 * This file is pasted into the sheet's own script editor (Extensions, then
 * Apps Script) and deployed as a web app. README.md has the steps.
 *
 * Sheet "Svar": one row per person, so the list can be sorted and counted.
 * Sheet "Summering": totals, rewritten after every answer.
 */

var SHEET_ANSWERS = 'Svar';
var SHEET_SUMMARY = 'Summering';
var HEADERS = ['Tidpunkt', 'Svar', 'Namn', 'Ålder', 'Specialkost', 'Anmäld av', 'Svars-id'];
var COMING = 'Kommer';
var NOT_COMING = 'Kommer inte';
// The organisers' rule: from your 12th birthday you count as an adult.
var AGE_LABELS = { 'adult': '12 år eller äldre', 'child': 'Barn under 12 år' };
// What the page sent before the age limit was settled. Still accepted, so
// this script can be redeployed before the new page is published.
var OLD_AGE_KEYS = { '13plus': 'adult', 'upto12': 'child' };
var MAX_PERSONS = 20;
var MAX_NAME = 120;
var MAX_DIET = 200;

/** Run once by hand after pasting the code. Creates the two sheets. */
function setup() {
  getAnswersSheet_();
  updateSummary();
}

/** Adds a small menu to the sheet, for after rows have been edited by hand. */
function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('Släktfest')
    .addItem('Uppdatera summeringen', 'updateSummary')
    .addToUi();
}

/** Opening the web app address in a browser shows that it is alive. */
function doGet() {
  return json_({ ok: true, message: 'Släktfest 2027: svarstjänsten är igång.' });
}

/** The web page posts one answer here as JSON. */
function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000);
    var data = JSON.parse(e.postData.contents);
    var rows = buildRows(data, new Date());
    var sheet = getAnswersSheet_();
    removeAnswer_(sheet, rows[0][6]);
    sheet.getRange(sheet.getLastRow() + 1, 1, rows.length, HEADERS.length).setValues(rows);
    updateSummary();
    return json_({ ok: true });
  } catch (err) {
    return json_({ ok: false, error: String((err && err.message) || err) });
  } finally {
    if (lock.hasLock()) lock.releaseLock();
  }
}

/**
 * Checks one answer and turns it into sheet rows. Throws if it is not a
 * well-formed answer. No Google services in here, so it can be tested alone.
 */
function buildRows(data, now) {
  if (!data || typeof data !== 'object') throw new Error('Tomt svar.');
  var id = String(data.id || '');
  if (!/^[A-Za-z0-9-]{8,64}$/.test(id)) throw new Error('Ogiltigt svars-id.');
  if (typeof data.attending !== 'boolean') throw new Error('Svar saknas.');
  if (!Array.isArray(data.persons) || !data.persons.length) throw new Error('Inga namn.');
  if (data.persons.length > MAX_PERSONS) throw new Error('För många personer.');

  var rows = [];
  var first = '';
  for (var i = 0; i < data.persons.length; i++) {
    var person = data.persons[i] || {};
    var name = text_(person.name, MAX_NAME);
    if (!name) throw new Error('Namn saknas.');
    var age = OLD_AGE_KEYS.hasOwnProperty(person.age) ? OLD_AGE_KEYS[person.age] : person.age;
    if (!AGE_LABELS.hasOwnProperty(age)) throw new Error('Ogiltig ålder.');
    if (i === 0) first = name;
    rows.push([
      now,
      data.attending ? COMING : NOT_COMING,
      name,
      data.attending ? AGE_LABELS[age] : '',
      data.attending ? text_(person.diet, MAX_DIET) : '',
      first,
      id
    ]);
  }
  return rows;
}

/** Rewrites the "Summering" sheet from what is in "Svar" right now. */
function updateSummary() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var values = getAnswersSheet_().getDataRange().getValues().slice(1);
  var summary = summarise(values);

  var sheet = ss.getSheetByName(SHEET_SUMMARY) || ss.insertSheet(SHEET_SUMMARY);
  var out = [
    ['Släktfest 2027: summering', ''],
    ['', ''],
    ['Kommer, vuxna (12 år eller äldre)', summary.adults],
    ['Kommer, barn under 12 år', summary.children],
    ['Kommer, totalt', summary.adults + summary.children],
    ['', ''],
    ['Antal svar: kommer', summary.yesAnswers],
    ['Antal svar: kommer inte', summary.noAnswers],
    ['', ''],
    ['Uppdaterad', new Date()],
    ['', ''],
    ['Specialkost', 'Önskemål']
  ].concat(summary.diets);

  sheet.clearContents();
  sheet.getRange(1, 1, out.length, 2).setValues(out);
  sheet.getRange(1, 1).setFontWeight('bold');
  sheet.getRange(12, 1, 1, 2).setFontWeight('bold');
  sheet.setColumnWidth(1, 260);
  sheet.setColumnWidth(2, 420);
}

/** Counts rows from the "Svar" sheet. No Google services in here either. */
function summarise(values) {
  var result = { adults: 0, children: 0, yesAnswers: 0, noAnswers: 0, diets: [] };
  var seen = {};
  for (var i = 0; i < values.length; i++) {
    var row = values[i];
    if (!row[2]) continue; // a row someone has emptied by hand
    var coming = row[1] === COMING;
    if (coming) {
      if (row[3] === AGE_LABELS.child) result.children += 1; else result.adults += 1;
      if (row[4]) result.diets.push([row[2], row[4]]);
    }
    var id = row[6] || ('rad-' + i);
    if (!seen[id]) {
      seen[id] = true;
      if (coming) result.yesAnswers += 1; else result.noAnswers += 1;
    }
  }
  return result;
}

function getAnswersSheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(SHEET_ANSWERS);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_ANSWERS, 0);
  }
  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]).setFontWeight('bold');
    sheet.setFrozenRows(1);
    sheet.setColumnWidth(1, 150);
    sheet.setColumnWidth(3, 220);
    sheet.setColumnWidth(4, 150);
    sheet.setColumnWidth(5, 320);
    sheet.setColumnWidth(6, 220);
  }
  return sheet;
}

/** Removes an earlier answer with the same id, so a changed answer replaces it. */
function removeAnswer_(sheet, id) {
  var last = sheet.getLastRow();
  if (last < 2) return;
  var ids = sheet.getRange(2, 7, last - 1, 1).getValues();
  for (var i = ids.length - 1; i >= 0; i--) {
    if (ids[i][0] === id) sheet.deleteRow(i + 2);
  }
}

/** Trims, shortens, and stops text from being read as a formula by the sheet. */
function text_(value, max) {
  var text = String(value == null ? '' : value).replace(/\s+/g, ' ').replace(/^ | $/g, '').slice(0, max);
  return /^[=+\-@]/.test(text) ? "'" + text : text;
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
