/**
 * Apollo.io people-match enrichment.
 * Returns { title, linkedin, phone, company } — any missing fields come back as ''.
 *
 * Auth (401/403) and other HTTP errors are swallowed silently and an empty
 * object is returned, because enrichment is a nice-to-have. The contact form
 * pipeline must continue to log the lead even if Apollo is down or unpaid.
 */
const Apollo = {
  enrichByEmail(email) {
    const url = 'https://api.apollo.io/api/v1/people/match';
    let res;
    try {
      res = UrlFetchApp.fetch(url, {
        method: 'post',
        contentType: 'application/json',
        headers: {
          'X-Api-Key': Config.apolloKey(),
          'Accept': 'application/json'
        },
        payload: JSON.stringify({ email: email }),
        muteHttpExceptions: true
      });
    } catch (netErr) {
      console.warn('Apollo network error:', netErr);
      return {};
    }

    const code = res.getResponseCode();
    const body = res.getContentText();

    if (code === 401 || code === 403) {
      console.warn('Apollo auth/forbidden (' + code + '), skipping enrichment.');
      return {};
    }
    if (code < 200 || code >= 300) {
      console.warn('Apollo HTTP ' + code + ': ' + body.slice(0, 300));
      return {};
    }

    let data;
    try { data = JSON.parse(body); }
    catch (parseErr) {
      console.warn('Apollo JSON parse error:', parseErr);
      return {};
    }

    const p = data.person || {};
    const org = p.organization || {};
    const firstPhone = (p.phone_numbers && p.phone_numbers[0]) || {};

    return {
      title:    p.title           || '',
      linkedin: p.linkedin_url    || '',
      phone:    firstPhone.sanitized_number || '',
      company:  org.name          || ''
    };
  }
};
