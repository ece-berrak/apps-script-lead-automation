/**
 * Per-module test functions, intended to be run from the Apps Script editor.
 * Pick the function name from the toolbar dropdown and click Run.
 *
 * Suggested run order on first setup:
 *   testConfig -> testSheets -> testGoogleChat -> testApollo -> testHubSpot -> testFullFlow
 */

function testConfig() {
  console.log('SHEET_ID:',          Config.sheetId());
  console.log('CHAT_URL set:',     !!Config.chatWebhookUrl());
  console.log('APOLLO_KEY set:',   !!Config.apolloKey());
  console.log('HUBSPOT_TOKEN set:',!!Config.hubspotToken());
  console.log('PORTAL_ID:',         Config.hubspotPortalId());
  console.log('ICP set:',          !!Config.icpDesc());
}

function testApollo() {
  const result = Apollo.enrichByEmail('tim@apple.com');
  console.log('Apollo result:', JSON.stringify(result, null, 2));
}

function testSheets() {
  const fake = {
    name: 'Test User',
    email: 'test+sheets@example.com',
    company: 'Test Co',
    title: 'CEO',
    linkedin: 'https://linkedin.com/in/test',
    phone: '+1 555 000 0000',
    originalMessage: 'Sheets test message.',
    source: 'Form',
    createdAt: new Date()
  };
  const row = SheetLog.appendLead(fake);
  console.log('Appended row:', row);
  SheetLog.updateHubspotId(row, 'fake-hs-id-123');
  console.log('HubSpot ID backfilled.');
}

function testHubSpot() {
  const fake = {
    name: 'Test User',
    email: 'test+hs+' + Date.now() + '@example.com',
    company: 'Test Co',
    title: 'Founder',
    phone: '+1 555 111 2233'
  };
  const id = HubSpot.createContact(fake);
  console.log('HubSpot contact id:', id);
  if (id) {
    HubSpot.addNote(id, 'Test note created at ' + new Date().toISOString());
    console.log('Note attached.');
  }
}

function testGoogleChat() {
  GoogleChat.notifyNewLead({
    name: 'Test User',
    email: 'test@example.com',
    company: 'Test Co',
    title: 'CEO',
    linkedin: 'https://linkedin.com/in/test',
    phone: '+1 555 000 0000',
    originalMessage: 'This is a Google Chat notification test.',
    hubspotId: '0'
  });
  console.log('Chat notification sent.');
}

function testFullFlow() {
  const fakeEvent = {
    postData: {
      contents: JSON.stringify({
        name: 'Test User',
        email: 'test+flow+' + Date.now() + '@example.com',
        company: 'Test Co',
        message: 'End-to-end test from testFullFlow().'
      })
    }
  };
  const res = doPost(fakeEvent);
  console.log('doPost response:', res.getContent());
}
