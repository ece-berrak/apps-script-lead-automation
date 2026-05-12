# Integrating your form with the webhook

After you've deployed the Apps Script web app you got a URL like:

```
https://script.google.com/macros/s/AKfycb…/exec
```

This is the only endpoint your form needs to talk to. The handler accepts a POST whose body is a JSON object with these fields:

```json
{
  "name":    "Jane Doe",
  "email":   "jane@example.com",
  "company": "Acme Inc.",
  "phone":   "+1 555 000 0000",
  "message": "Optional free-text"
}
```

Only `email` is strictly required; everything else is optional. The handler returns:

```json
{ "success": true, "leadEmail": "jane@example.com" }
```

> **CORS gotcha (important for browser-side integrations).** Apps Script web apps don't reliably answer CORS preflight requests. Send your POST with `Content-Type: text/plain;charset=utf-8` to skip preflight; the body stays a JSON string and `doPost()` still parses it via `JSON.parse(e.postData.contents)`. Server-side integrations (curl, Node, PHP) don't need this — preflight is a browser-only thing.

---

## Vanilla HTML / JavaScript

See [`examples/frontend-snippet.html`](../examples/frontend-snippet.html). The pattern:

```html
<script>
  const LEAD_WEBHOOK = 'https://script.google.com/macros/s/REPLACE_ME/exec';

  document.querySelector('form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.currentTarget).entries());

    fetch(LEAD_WEBHOOK, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(data),
    }).catch(err => console.warn('Lead webhook failed:', err));

    // ...your existing success UI / email send here.
  });
</script>
```

## React (or any SPA)

```jsx
const LEAD_WEBHOOK = 'https://script.google.com/macros/s/REPLACE_ME/exec';

async function handleSubmit(formData) {
  // Fire-and-forget — never block the user-facing success state on this.
  fetch(LEAD_WEBHOOK, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(formData),
  }).catch(err => console.warn('Lead webhook failed:', err));

  // ...your existing handler logic here.
}
```

---

## WordPress

The right approach depends on which form plugin you use. All of these run **server-side** (PHP on your WordPress host), so the CORS workaround doesn't apply — you can use `Content-Type: application/json` normally.

### Gravity Forms (free, no add-on needed)

In your theme's `functions.php` (or in a site-specific plugin), add:

```php
add_action( 'gform_after_submission', 'send_to_lead_automation', 10, 2 );
function send_to_lead_automation( $entry, $form ) {
    // Adjust to your form ID(s). Comment out the next line to apply to all forms.
    if ( (int) $form['id'] !== 1 ) return;

    $payload = array(
        'name'    => rgar( $entry, '1' )  ?: '',  // map to your field IDs
        'email'   => rgar( $entry, '2' )  ?: '',
        'company' => rgar( $entry, '3' )  ?: '',
        'phone'   => rgar( $entry, '4' )  ?: '',
        'message' => rgar( $entry, '5' )  ?: '',
    );

    wp_remote_post( 'https://script.google.com/macros/s/REPLACE_ME/exec', array(
        'method'   => 'POST',
        'timeout'  => 5,
        'blocking' => false, // fire-and-forget — don't block the form submission
        'headers'  => array( 'Content-Type' => 'application/json' ),
        'body'     => wp_json_encode( $payload ),
    ) );
}
```

To find your field IDs: in the Gravity Forms editor → open a field → the ID is in the right-hand panel.

### Gravity Forms (with the paid Webhooks add-on)

If you already own the Webhooks add-on, no code:

1. Form → **Settings → Webhooks → Add New**
2. **Request URL:** your Apps Script `/exec` URL
3. **Request Method:** POST
4. **Request Format:** JSON
5. **Request Body:** "Select Fields", then map: `name`, `email`, `company`, `phone`, `message` → the matching form fields

### WPForms (free, no add-on needed)

```php
add_action( 'wpforms_process_complete', 'send_wpforms_to_lead_automation', 10, 4 );
function send_wpforms_to_lead_automation( $fields, $entry, $form_data, $entry_id ) {
    if ( (int) $form_data['id'] !== 123 ) return;  // your form ID

    // Each WPForms field is an array: ['name' => 'Email', 'value' => '...', 'id' => 5, ...]
    $by_label = array();
    foreach ( $fields as $f ) {
        $by_label[ strtolower( $f['name'] ) ] = $f['value'];
    }

    $payload = array(
        'name'    => $by_label['name']    ?? '',
        'email'   => $by_label['email']   ?? '',
        'company' => $by_label['company'] ?? '',
        'phone'   => $by_label['phone']   ?? '',
        'message' => $by_label['message'] ?? '',
    );

    wp_remote_post( 'https://script.google.com/macros/s/REPLACE_ME/exec', array(
        'method'   => 'POST',
        'timeout'  => 5,
        'blocking' => false,
        'headers'  => array( 'Content-Type' => 'application/json' ),
        'body'     => wp_json_encode( $payload ),
    ) );
}
```

### Elementor Forms (no code)

1. Edit the form → right-hand panel → **Actions After Submit** → add **Webhook**
2. **Webhook URL:** your Apps Script `/exec` URL
3. Ensure your form fields' **ID** matches the payload keys (`name`, `email`, `company`, `phone`, `message`) — set each in the field's Advanced tab → ID.

### Contact Form 7

CF7 doesn't natively serialize to JSON, so use a small PHP hook:

```php
add_action( 'wpcf7_mail_sent', 'send_cf7_to_lead_automation' );
function send_cf7_to_lead_automation( $contact_form ) {
    $submission = WPCF7_Submission::get_instance();
    if ( ! $submission ) return;
    $data = $submission->get_posted_data();

    $payload = array(
        'name'    => $data['your-name']    ?? '',
        'email'   => $data['your-email']   ?? '',
        'company' => $data['your-company'] ?? '',
        'phone'   => $data['your-phone']   ?? '',
        'message' => $data['your-message'] ?? '',
    );

    wp_remote_post( 'https://script.google.com/macros/s/REPLACE_ME/exec', array(
        'method'   => 'POST',
        'timeout'  => 5,
        'blocking' => false,
        'headers'  => array( 'Content-Type' => 'application/json' ),
        'body'     => wp_json_encode( $payload ),
    ) );
}
```

The keys (`your-name`, `your-email`, etc.) come from the `name="…"` attribute of your CF7 form tags.

---

## Webflow

Webflow's native form doesn't support custom webhooks directly. Two options:

**Option A: Webflow Logic (paid plan)** — visual canvas, drop in an HTTP Request block pointing to your `/exec` URL, map form fields to JSON body.

**Option B: Zapier / Make as a free relay** — Webflow has native Zapier and Make integrations. Trigger on "New Form Submission", action "Webhook POST" to your `/exec` URL with the JSON body.

---

## Tally

1. Form → **Integrations → Webhooks → Connect**
2. **URL:** your Apps Script `/exec` URL
3. Tally posts a JSON body keyed by the field labels — make sure your fields are labelled `name`, `email`, `company`, `phone`, `message` (or transform via Tally Logic / a Make scenario).

## Typeform

1. **Connect → Webhooks → Add a webhook**
2. **URL:** your Apps Script `/exec` URL

Typeform's payload shape is nested (`form_response.answers[]`), so unless you only need the raw event, you'll want a Make/Zapier middle step to reshape into `{name, email, …}`.

---

## Server-side (curl, Node, Python, PHP)

Useful for testing the webhook directly, or for backend integrations that don't go through a browser form.

**curl:**

```bash
curl -X POST 'https://script.google.com/macros/s/REPLACE_ME/exec' \
  -H 'Content-Type: application/json' \
  -d '{"name":"Test User","email":"test@example.com","company":"Test Co","message":"hello"}'
```

**Node.js (built-in fetch, 18+):**

```js
await fetch('https://script.google.com/macros/s/REPLACE_ME/exec', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ name, email, company, phone, message }),
});
```

**Python (requests):**

```python
import requests, json
requests.post(
    'https://script.google.com/macros/s/REPLACE_ME/exec',
    headers={'Content-Type': 'application/json'},
    data=json.dumps({'name': name, 'email': email, 'company': company,
                     'phone': phone, 'message': message}),
)
```

---

## Where the lead lands

Regardless of how you wire the form, every accepted payload produces:

1. A row in your Google Sheet (`Inbound Web Form` tab).
2. A HubSpot contact, with a note if `message` is non-empty.
3. A Google Chat card in your notifications space.

Check the Apps Script editor → **Executions** to debug — every `doPost` call shows up there with full logs and timing.
