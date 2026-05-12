/**
 * Sheet logger. Named `SheetLog` (not `Sheets`) to avoid colliding with the
 * Apps Script Advanced Sheets Service, which also occupies the `Sheets` global
 * when enabled.
 *
 * Sheet schema (row 1 header, in order):
 *   Timestamp | Source | Name | Email | Company | Title | LinkedIn | Phone |
 *   Original_Message | Status | HubSpot_ID | Notes
 */
const SheetLog = {
  _sheet() {
    const ss = SpreadsheetApp.openById(Config.sheetId());
    const sh = ss.getSheetByName(Config.SHEET_TAB);
    if (!sh) throw new Error('Sheet tab not found: ' + Config.SHEET_TAB);
    return sh;
  },

  appendLead(d) {
    const sh = this._sheet();
    sh.appendRow([
      d.createdAt,        // 1  Timestamp
      'Form',             // 2  Source
      d.name,             // 3  Name
      d.email,            // 4  Email
      d.company,          // 5  Company
      d.title,            // 6  Title
      d.linkedin,         // 7  LinkedIn
      d.phone,            // 8  Phone
      d.originalMessage,  // 9  Original_Message
      'New',              // 10 Status
      '',                 // 11 HubSpot_ID  (filled in by updateHubspotId)
      ''                  // 12 Notes       (reserved for manual sales notes)
    ]);
    return sh.getLastRow();
  },

  updateHubspotId(rowNumber, hubspotId) {
    this._sheet()
      .getRange(rowNumber, Config.HUBSPOT_ID_COLUMN)
      .setValue(hubspotId);
  }
};
