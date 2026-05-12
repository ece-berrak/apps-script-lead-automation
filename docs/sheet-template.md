# Sheet template

Create a sheet named **`Inbound Web Form`** (or override `Config.SHEET_TAB`) and put these headers in row 1, in this exact order:

| # | Column            | Filled by                       | Notes                                  |
|---|-------------------|---------------------------------|----------------------------------------|
| 1 | Timestamp         | `Webhook.doPost`                | `new Date()`                           |
| 2 | Source            | `Webhook.doPost`                | Hard-coded `"Form"` for now            |
| 3 | Name              | Form payload                    |                                        |
| 4 | Email             | Form payload                    | Lowercased before write                |
| 5 | Company           | Form, falls back to Apollo      |                                        |
| 6 | Title             | Apollo                          |                                        |
| 7 | LinkedIn          | Apollo                          |                                        |
| 8 | Phone             | Form, falls back to Apollo      |                                        |
| 9 | Original_Message  | Form payload                    |                                        |
| 10 | Status           | `Webhook.doPost`                | Hard-coded `"New"` for now             |
| 11 | HubSpot_ID       | `SheetLog.updateHubspotId`      | Backfilled after contact create        |
| 12 | Notes            | Manual                          | Reserved for sales notes               |

Column index 11 must match `Config.HUBSPOT_ID_COLUMN`. If you move the column, update that constant.

## Suggested formatting
- Freeze row 1 (View → Freeze → 1 row).
- Column 4 (Email): wrap.
- Column 9 (Original_Message): wrap, max width ~600 px.
- Column 10 (Status): data validation = `New, Contacted, Qualified, Disqualified, Closed`.
