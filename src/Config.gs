/**
 * Central config. All secrets are read from Script Properties at runtime so
 * nothing sensitive lives in source. Set these in
 *   Apps Script -> Project Settings -> Script Properties:
 *
 *   SHEET_ID                 Spreadsheet ID (or full URL; getter extracts ID)
 *   GOOGLE_CHAT_WEBHOOK_URL  Incoming-webhook URL of the Google Chat space
 *   APOLLO_API_KEY           Apollo.io API key (for people enrichment)
 *   HUBSPOT_TOKEN            HubSpot Private App token
 *   HUBSPOT_PORTAL_ID        HubSpot hub ID (numeric, used to build CRM links)
 *   ICP_DESCRIPTION          Free-text ICP definition, used in the ChatGPT prompt
 */
const Config = {
  _get(key, required = true) {
    const v = PropertiesService.getScriptProperties().getProperty(key);
    if (required && !v) {
      throw new Error('Missing Script Property: ' + key);
    }
    return v || '';
  },

  sheetId() {
    const raw = this._get('SHEET_ID').trim();
    // Tolerate a full URL — extract the ID between /spreadsheets/d/ and the next slash.
    const m = raw.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
    return m ? m[1] : raw;
  },

  chatWebhookUrl()  { return this._get('GOOGLE_CHAT_WEBHOOK_URL'); },
  apolloKey()       { return this._get('APOLLO_API_KEY'); },
  hubspotToken()    { return this._get('HUBSPOT_TOKEN'); },
  hubspotPortalId() { return this._get('HUBSPOT_PORTAL_ID'); },
  icpDesc()         { return this._get('ICP_DESCRIPTION'); },

  // Static config — safe to keep in source.
  SHEET_TAB:         'Inbound Web Form',
  HUBSPOT_ID_COLUMN: 11,
  TIMEZONE:          'Europe/Istanbul'
};
