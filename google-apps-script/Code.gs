/**
 * Saves RSVPs from the wedding website into this Google Sheet.
 * One row per person. Setup instructions are in README.md, step 2.
 */
const SHEET_NAME = 'RSVPs';

// Answers given for each person.
const PER_PERSON = ['name', 'coming', 'dietary'];
// Contact details, repeated on every row of the same reply.
const CONTACT = ['email', 'phone'];
// Answers given once per reply, saved only on its first row so nothing is counted twice.
const FIRST_ROW_ONLY = ['access_needs', 'song', 'message'];

const COLUMNS = ['submitted_at', 'submission_id', 'person_number']
  .concat(PER_PERSON, CONTACT, FIRST_ROW_ONLY);
const MAX_PEOPLE = 12;

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    const reply = JSON.parse(e.postData.contents);
    if (reply.website) return respond({ ok: true }); // spam robot: ignore it

    const people = reply.people;
    if (!reply.submission_id || !Array.isArray(people) || !people.length || people.length > MAX_PEOPLE) {
      throw new Error('Incomplete reply');
    }
    people.forEach(function (p) {
      if (!clean('name', p.name) || (p.coming !== 'Yes' && p.coming !== 'No')) throw new Error('Incomplete reply');
    });

    lock.waitLock(30000); // two guests replying at once must not overwrite each other
    const sheet = getSheet();
    const header = getHeader(sheet);
    const id = clean('submission_id', reply.submission_id);
    if (alreadySaved(sheet, header, id)) return respond({ ok: true });

    const now = Utilities.formatDate(new Date(), SpreadsheetApp.getActiveSpreadsheet().getSpreadsheetTimeZone(), 'yyyy-MM-dd HH:mm:ss');
    const rows = people.map(function (person, i) {
      const record = { submitted_at: now, submission_id: id, person_number: String(i + 1) };
      PER_PERSON.forEach(function (k) { record[k] = clean(k, person[k]); });
      CONTACT.forEach(function (k) { record[k] = clean(k, reply[k]); });
      if (i === 0) FIRST_ROW_ONLY.forEach(function (k) { record[k] = clean(k, reply[k]); });
      // The leading apostrophe tells Sheets to keep the value as plain text. It is not shown or exported.
      return header.map(function (k) { return record[k] ? "'" + record[k] : ''; });
    });
    sheet.getRange(sheet.getLastRow() + 1, 1, rows.length, header.length).setValues(rows);
    SpreadsheetApp.flush();
    return respond({ ok: true });
  } catch (err) {
    console.error(err);
    return respond({ ok: false, error: String(err.message || err) });
  } finally {
    lock.releaseLock();
  }
}

// Open the web app link in a browser to see this message.
function doGet() {
  return ContentService.createTextOutput('The RSVP form is connected and ready.');
}

function getSheet() {
  const book = SpreadsheetApp.getActiveSpreadsheet();
  return book.getSheetByName(SHEET_NAME) || book.insertSheet(SHEET_NAME);
}

// Reads the headings in row 1, adding any that are missing. You can reorder
// the columns or add your own (a table number, say) without breaking this.
function getHeader(sheet) {
  const width = sheet.getLastColumn();
  const header = width ? sheet.getRange(1, 1, 1, width).getValues()[0].map(String) : [];
  const missing = COLUMNS.filter(function (c) { return header.indexOf(c) === -1; });
  if (missing.length) {
    sheet.getRange(1, width + 1, 1, missing.length).setValues([missing]).setFontWeight('bold');
    sheet.setFrozenRows(1);
  }
  return header.concat(missing);
}

function alreadySaved(sheet, header, id) {
  const last = sheet.getLastRow();
  if (last < 2) return false;
  return sheet.getRange(2, header.indexOf('submission_id') + 1, last - 1, 1).getValues()
    .some(function (row) { return String(row[0]) === id; });
}

// Tidies an answer, and removes leading symbols that a spreadsheet could run as a formula.
function clean(key, value) {
  const text = String(value === undefined || value === null ? '' : value).slice(0, 1000).trim();
  if (key === 'phone') return text.replace(/[^\d+()\-.\s]/g, '').trim();
  return text.replace(/^[=+\-@\s]+/, '');
}

function respond(result) {
  return ContentService.createTextOutput(JSON.stringify(result)).setMimeType(ContentService.MimeType.JSON);
}
