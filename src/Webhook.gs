/**
 * Public webhook endpoint. The website form POSTs a JSON payload here and the
 * handler fans the lead out to Sheets, HubSpot and Google Chat.
 *
 * Expected payload:
 *   { name, email, company?, message?, phone? }
 *
 * Design notes:
 * - Enrichment failures must never block the lead from being logged.
 * - Each integration runs in its own try/catch so a 4xx in HubSpot doesn't
 *   swallow the Chat notification (and vice versa).
 * - Any unhandled error is reported into the Chat space so it's visible to
 *   the same humans who watch the success notifications — not buried in logs.
 */
function doPost(e) {
  let payload = {};
  try {
    if (!e || !e.postData || !e.postData.contents) {
      throw new Error('Empty webhook payload.');
    }
    payload = JSON.parse(e.postData.contents);
    console.log('Incoming payload:', JSON.stringify(payload));

    const name    = (payload.name    || '').toString().trim();
    const email   = (payload.email   || '').toString().trim().toLowerCase();
    const company = (payload.company || '').toString().trim();
    const message = (payload.message || '').toString().trim();
    const phone   = (payload.phone   || '').toString().trim();

    if (!email) throw new Error('email is required.');

    // 1) Enrichment — best-effort, never blocks.
    let enrichment = {};
    try {
      enrichment = Apollo.enrichByEmail(email) || {};
      console.log('Apollo enrichment:', JSON.stringify(enrichment));
    } catch (enrichErr) {
      console.warn('Apollo enrichment failed, continuing:', enrichErr);
    }

    const allData = {
      name: name,
      email: email,
      company: company || enrichment.company || '',
      title: enrichment.title || '',
      linkedin: enrichment.linkedin || '',
      phone: phone || enrichment.phone || '',
      originalMessage: message,
      source: 'Form',
      createdAt: new Date()
    };

    // 2) Append to Sheet first — that way even if everything else fails, the
    //    lead is at least persisted somewhere visible.
    const rowNumber = SheetLog.appendLead(allData);
    console.log('Sheet row:', rowNumber);

    // 3) HubSpot contact create — isolated, so failures don't break Chat.
    let hubspotId = '';
    try {
      hubspotId = HubSpot.createContact(allData) || '';
      console.log('HubSpot contact id:', hubspotId);
    } catch (hsErr) {
      console.error('HubSpot createContact error:', hsErr);
      GoogleChat.notifyError(hsErr, payload);
    }

    // 4) Backfill HubSpot ID into the sheet so the row links to the contact.
    if (hubspotId) {
      SheetLog.updateHubspotId(rowNumber, hubspotId);
      if (allData.originalMessage) {
        try { HubSpot.addNote(hubspotId, allData.originalMessage); }
        catch (noteErr) { console.warn('HubSpot note failed:', noteErr); }
      }
    }

    allData.hubspotId = hubspotId;

    // 5) Notify the team.
    try { GoogleChat.notifyNewLead(allData); }
    catch (chatErr) { console.error('Chat notify error:', chatErr); }

    return _jsonResponse({ success: true, leadEmail: email });

  } catch (err) {
    console.error('doPost error:', err);
    try { GoogleChat.notifyError(err, payload); }
    catch (notifyErr) { console.error('Chat error notify also failed:', notifyErr); }
    return _jsonResponse({ success: false, error: String(err) });
  }
}

/** Health check — useful for `curl` after deploy. */
function doGet() {
  return _jsonResponse({ ok: true, service: 'lead-automation-webhook' });
}

function _jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
