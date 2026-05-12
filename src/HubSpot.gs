/**
 * HubSpot CRM integration.
 *
 * - createContact() returns the new contact id, or — on a 409 duplicate — the
 *   id of the existing contact found by email lookup. Either way, the caller
 *   gets a usable id without special-casing duplicates.
 * - addNote() attaches the original form message to the contact as a HubSpot
 *   note (associationTypeId 202 = Note-to-Contact).
 *
 * The "lead_source" custom property must exist on the portal; if not, create
 * it under Settings -> Properties -> Contact properties (internal name
 * `lead_source`, single-line text).
 */
const HubSpot = {
  createContact(d) {
    const url = 'https://api.hubapi.com/crm/v3/objects/contacts';
    const [firstname, ...rest] = (d.name || '').split(' ');
    const lastname = rest.join(' ');

    const res = UrlFetchApp.fetch(url, {
      method: 'post',
      contentType: 'application/json',
      headers: { 'Authorization': 'Bearer ' + Config.hubspotToken() },
      payload: JSON.stringify({
        properties: {
          email:          d.email,
          firstname:      firstname || '',
          lastname:       lastname  || '',
          company:        d.company || '',
          jobtitle:       d.title   || '',
          phone:          d.phone   || '',
          lead_source:    'Website Form',
          hs_lead_status: 'NEW'
        }
      }),
      muteHttpExceptions: true
    });

    const code = res.getResponseCode();
    const body = res.getContentText();

    if (code === 409) {
      console.log('HubSpot 409 (duplicate), looking up existing contact by email.');
      return this.findByEmail(d.email);
    }
    if (code < 200 || code >= 300) {
      throw new Error('HubSpot create HTTP ' + code + ': ' + body.slice(0, 300));
    }

    return (JSON.parse(body).id) || '';
  },

  findByEmail(email) {
    const url = 'https://api.hubapi.com/crm/v3/objects/contacts/search';
    const res = UrlFetchApp.fetch(url, {
      method: 'post',
      contentType: 'application/json',
      headers: { 'Authorization': 'Bearer ' + Config.hubspotToken() },
      payload: JSON.stringify({
        filterGroups: [{
          filters: [{ propertyName: 'email', operator: 'EQ', value: email }]
        }],
        limit: 1
      }),
      muteHttpExceptions: true
    });
    const code = res.getResponseCode();
    if (code < 200 || code >= 300) {
      console.warn('HubSpot search HTTP ' + code + ': ' + res.getContentText().slice(0, 300));
      return '';
    }
    const data = JSON.parse(res.getContentText());
    return (data.results && data.results[0]) ? data.results[0].id : '';
  },

  addNote(contactId, noteBody) {
    const url = 'https://api.hubapi.com/crm/v3/objects/notes';
    const res = UrlFetchApp.fetch(url, {
      method: 'post',
      contentType: 'application/json',
      headers: { 'Authorization': 'Bearer ' + Config.hubspotToken() },
      payload: JSON.stringify({
        properties: {
          hs_note_body: 'Form message: ' + noteBody,
          hs_timestamp: Date.now()
        },
        associations: [{
          to: { id: contactId },
          types: [{
            associationCategory: 'HUBSPOT_DEFINED',
            associationTypeId:   202  // Note -> Contact
          }]
        }]
      }),
      muteHttpExceptions: true
    });
    const code = res.getResponseCode();
    if (code < 200 || code >= 300) {
      throw new Error('HubSpot note HTTP ' + code + ': ' + res.getContentText().slice(0, 300));
    }
  }
};
