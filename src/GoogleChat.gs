/**
 * Google Chat notifications.
 *
 * notifyNewLead() posts a Cards v2 card to the team space with:
 *   - the contact info (enriched if Apollo returned anything)
 *   - the original form message
 *   - a ChatGPT-ready prompt for crafting a LinkedIn outreach reply
 *   - quick links to HubSpot and the Sheet
 *
 * notifyError() posts a plain-text message tagged [ERROR] so failures show up
 * in the same channel the team already watches.
 */
const GoogleChat = {
  notifyNewLead(d) {
    const card = this._buildLeadCard(d);
    this._send({ cardsV2: [card] });
  },

  notifyError(err, payload) {
    const safePayload = payload ? JSON.stringify(payload).slice(0, 500) : '-';
    this._send({
      text: '[ERROR] Webhook failure\n*Error:* ' + String(err) +
            '\n*Email:* ' + ((payload && payload.email) || '-') +
            '\n*Payload:* ' + safePayload
    });
  },

  _buildLeadCard(d) {
    const ts = Date.now();
    const subtitleParts = [];
    if (d.company) subtitleParts.push(d.company);
    if (d.title)   subtitleParts.push(d.title);
    const subtitle = subtitleParts.join(' - ') || 'New lead';

    const chatgptPrompt = this._buildChatGPTPrompt(d);

    const personWidgets = [
      { decoratedText: { topLabel: 'Name',    text: d.name    || '-' } },
      { decoratedText: { topLabel: 'Email',   text: d.email   || '-' } },
      { decoratedText: { topLabel: 'Company', text: d.company || '-' } },
      { decoratedText: { topLabel: 'Title',   text: d.title   || '-' } },
      { decoratedText: { topLabel: 'Phone',   text: d.phone   || '-' } }
    ];
    if (d.linkedin) {
      personWidgets.push({
        decoratedText: {
          topLabel: 'LinkedIn',
          text: d.linkedin,
          button: { text: 'Open', onClick: { openLink: { url: d.linkedin } } }
        }
      });
    } else {
      personWidgets.push({ decoratedText: { topLabel: 'LinkedIn', text: '-' } });
    }

    const sections = [
      { header: 'Contact Info', widgets: personWidgets }
    ];

    if (d.originalMessage) {
      sections.push({
        header: 'Original Form Message',
        widgets: [{ textParagraph: { text: d.originalMessage } }]
      });
    }

    sections.push({
      header: 'Ready-to-Paste ChatGPT Prompt',
      widgets: [
        { textParagraph: { text: 'Paste the text below into ChatGPT, take the reply, and send it via LinkedIn:' } },
        { textParagraph: { text: '<font color="#0B3D91">' + this._escapeHtml(chatgptPrompt) + '</font>' } }
      ]
    });

    const quickButtons = [];
    if (d.hubspotId) {
      quickButtons.push({
        text: 'Open in HubSpot',
        onClick: { openLink: { url: 'https://app.hubspot.com/contacts/' + Config.hubspotPortalId() + '/contact/' + d.hubspotId } }
      });
    }
    quickButtons.push({
      text: 'Open in Sheets',
      onClick: { openLink: { url: 'https://docs.google.com/spreadsheets/d/' + Config.sheetId() + '/edit' } }
    });
    sections.push({
      header: 'Quick Links',
      widgets: [{ buttonList: { buttons: quickButtons } }]
    });

    return {
      cardId: 'lead-' + ts,
      card: {
        header: {
          title:     'New Lead Received',
          subtitle:  subtitle,
          imageUrl:  'https://www.gstatic.com/images/icons/material/system/2x/person_white_48dp.png',
          imageType: 'CIRCLE'
        },
        sections: sections
      }
    };
  },

  _buildChatGPTPrompt(d) {
    return [
      'The person below submitted our contact form. Write them a LinkedIn connection request message.',
      '',
      'RULES:',
      '- Maximum 300 characters',
      '- Personal and warm, but professional',
      '- No sales pitch — lead with a relevant insight or shared context first',
      '- Default language: English. If the name/company suggests another language, match it.',
      '- If the person\'s company or role does not match our ICP, reply with: "this lead does not match our ICP"',
      '',
      'ICP (Ideal Customer Profile):',
      Config.icpDesc(),
      '',
      'LEAD INFO:',
      '- Name: '         + (d.name            || '-'),
      '- Email: '        + (d.email           || '-'),
      '- Company: '      + (d.company         || '-'),
      '- Title: '        + (d.title           || '-'),
      '- LinkedIn: '     + (d.linkedin        || '-'),
      '- Form message: "' + (d.originalMessage || '-') + '"'
    ].join('\n');
  },

  _escapeHtml(s) {
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  },

  _send(body) {
    const res = UrlFetchApp.fetch(Config.chatWebhookUrl(), {
      method: 'post',
      contentType: 'application/json',
      payload: JSON.stringify(body),
      muteHttpExceptions: true
    });
    const code = res.getResponseCode();
    if (code < 200 || code >= 300) {
      console.warn('Chat webhook HTTP ' + code + ': ' + res.getContentText().slice(0, 300));
    }
  }
};
