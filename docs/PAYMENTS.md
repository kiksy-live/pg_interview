# Paid full access

The app sells one plan: **₹4,999, one-time, every feature, tied to a student account**.
There is no subscription and no renewal. Two ways to collect it:

- **Manual Paytm/UPI + Google Sheet (recommended for this project).** You take the
  payment in Paytm, write the student's email and `Paid` in the subscription sheet,
  and the account unlocks automatically. No gateway keys, no Paytm merchant account
  integration.
- **Razorpay Checkout (optional).** A card/UPI checkout that verifies and unlocks
  itself. Used instead when Razorpay keys are configured.

The gate only exists when one of these is **configured**. A deployment with no keys
and no sheet is completely free — nobody can be locked out of their own app by a
missing secret.

## What the student sees

- `/pricing` — the plan, what is included, and the payment steps.
- Signed in, unpaid → every page (except `/login` and `/pricing`) redirects to
  `/pricing?next=…`. After unlocking they land back where they wanted.
- Guest → `/pricing` asks them to sign in first, because a plan belongs to an account.
- Paid → the top-bar account menu shows **Full access** and **Plan & receipt**.
- The plan state is part of the public profile, so it survives refresh, restart and
  sign-in on another device.

## Manual mode: Paytm/UPI + Google Sheet

### The flow

```
student                        app                         Google Sheet
   │  sign up with email         │                              │
   ├────────────────────────────►│                              │
   │  pay ₹4,999 in Paytm/UPI    │                              │
   │  (note: account email)      │                              │
   │                             │                              │
   │                        admin marks the row Paid ──────────►│
   │                             │◄──── service account reads ───┤
   │  opens the app / clicks     │                              │
   │  "I've paid — check access" │                              │
   ├────────────────────────────►│  matches email → grants      │
   │  full access                │                              │
   │◄────────────────────────────┤                              │
```

### Sheet requirements

The first tab (or the tab named by `GOOGLE_SHEET_TAB`) must have a header row.
Column names are matched case- and punctuation-insensitively, so these all work:
`Email`, `E-mail ID`, `Student Email`, `Login ID`; `Status`, `Payment Status`,
`Subscription`; `Amount`, `Paid Amount`; `Paid On`, `Date`; `Transaction ID`,
`UTR`, `Reference`.

Minimum: an **Email** column plus a **Status** column or an **Amount** column.

| Email | Status | Amount | Paid On | Transaction ID |
| --- | --- | --- | --- | --- |
| student@example.com | Paid | 4999 | 2026-12-10 | UPI123456 |
| other@example.com | Pending | | | |

- Paid statuses: `paid`, `active`, `yes`, `true`, `success`, `completed`,
  `subscribed`, `received`, `verified`, `1`.
- Not paid: `unpaid`, `pending`, `failed`, `cancelled`, `expired`, `refunded`,
  `revoked`, `inactive`, `0`.
- If the status cell is empty but the amount is at least ₹4,999, the row counts as paid.
- Matching is by the **account email** (lower-cased). Use the same email the student
  registered with. An email with no account is reported as *paid without account* by
  the admin sync; create the account (or fix the typo) and sync again.
- Passwords or other columns are ignored — never put passwords in the sheet.

### One-time Google setup (5 minutes)

1. **Enable the Sheets API** in the service account's project:
   <https://console.developers.google.com/apis/api/sheets.googleapis.com/overview?project=755839142861>
   → **Enable**.
2. **Share the spreadsheet** with the service account as **Viewer**:
   `ais-gemini-key-40d3f8151bc7498@755839142861.iam.gserviceaccount.com`
   (Share → add people → paste that address).
3. Put the spreadsheet id in `GOOGLE_SHEET_ID` and the service-account JSON in
   `GOOGLE_SERVICE_ACCOUNT_JSON` (Render) or `GOOGLE_SERVICE_ACCOUNT_FILE`
   (local, e.g. `secrets/google-service-account.json`).
4. Set `SHEET_ADMIN_SECRET` to a long random string and `PAYMENTS_MODE=sheet`
   (or `auto`). Redeploy.
5. Check the server log for `payments_configured` with `"mode":"sheet"`.

If the sheet is private and not shared, or the API is disabled, the log says
`sheet_snapshot_failed` with Google's reason and the pricing page tells the student
the check could not run. No one is granted access by accident.

### When you mark someone paid

Edit the sheet and set the status to `Paid`. Then either:

- **Wait for the hourly check** — the server re-reads the sheet every 60 minutes
  and unlocks every paid account on its own, even if the student never opens the
  app; or
- **Do nothing else** — the next session restore or pricing-page poll uses a fresh
  sheet read once the 5-minute cache expires, and unlocks the account; or
- **Force it now** from the admin endpoint:

```bash
curl -X POST https://<api-origin>/api/payments/sheet/sync \
  -H "x-admin-secret: <SHEET_ADMIN_SECRET>"
```

The response counts paid rows, matched accounts, newly granted accounts, already
active accounts, and paid emails with no account. The student can also press
**I've paid — check access** on `/pricing`, which forces a fresh read for that
account (rate-limited).

### Background check every hour

In sheet mode the API runs a timer that reads the sheet and grants access without
any request from the student:

- Default interval: **60 minutes** (`SHEET_SYNC_INTERVAL_MINUTES`). Set `0` to
  turn the timer off.
- First run happens 30 seconds after boot (`SHEET_SYNC_STARTUP_DELAY_SECONDS`).
- It skips a run if the previous one is still going, and a Google error is logged
  as `sheet_sync_failed` without stopping the server; the next hour retries.
- Each successful run logs `sheet_sync_completed` with paid rows, matched accounts,
  newly granted accounts and paid emails that have no account.
- Granting is idempotent and never replaces a receipt, so running several API
  instances (or the admin sync) is safe. Each instance reads the sheet once per
  interval.
- On a host that sleeps idle services (Render's free plan, for example) the timer
  only runs while the service is awake. A student opening the app wakes it; the
  hourly check is a backstop, not a guarantee of exact timing.

Changing the row to `Paid` is therefore enough: the account is unlocked within the
hour even if the student is offline. A student who opens the app sooner gets it on
page load or with the check button.

### Revoking

By default the sheet **only grants**. Removing a row or changing it to `Unpaid`
does not take access away, so a typo cannot lock a paying student out.
Set `GOOGLE_SHEET_REVOKE_ON_UNPAID=true` if you want an explicit `Unpaid`,
`Cancelled`, `Expired`, `Refunded` or `Revoked` row to remove a **sheet-granted**
plan the next time that student's account is checked (page load, check button or
session restore). Razorpay purchases are never removed by the sheet.

### Paytm link / UPI ID

Optional `PAYTM_PAYMENT_LINK` (a paytm.me or UPI payment link) renders an
**Open Paytm payment** button. `PAYTM_UPI_ID` is shown for copy/paste. If neither
is set, the page asks the student to contact the administrator; `PAYMENT_SUPPORT_CONTACT`
(WhatsApp/email) is displayed when present.

## Razorpay mode (optional)

Used when `RAZORPAY_KEY_ID` + `RAZORPAY_KEY_SECRET` are set, or
`PAYMENTS_MODE=razorpay`. If both Razorpay keys and a sheet are configured, Razorpay
wins (`auto`); the sheet admin sync still grants manual rows.

```
browser                       API                         Razorpay
   │  POST /api/payments/order   │                            │
   ├────────────────────────────►│  create order (₹4,999)      │
   │                             ├───────────────────────────►│
   │  { orderId, keyId, amount } │                            │
   │◄────────────────────────────┤                            │
   │  open Checkout ─────────────────────────────────────────►│
   │                             │        student pays        │
   │  { order_id, payment_id, signature }                     │
   │◄─────────────────────────────────────────────────────────┤
   │  POST /api/payments/verify  │                            │
   ├────────────────────────────►│  verify HMAC signature      │
   │                             ├───────────────────────────►│  fetch payment
   │                             │◄───────────────────────────┤  captured?
   │                             │  grant lifetime access      │
   │  { access, student }        │                            │
   │◄────────────────────────────┤                            │
```

Access is granted only when the checkout signature matches
`HMAC_SHA256(order_id|payment_id, key_secret)` and the gateway confirms the payment
is `captured`, belongs to that order and is for at least the plan amount. The
webhook (`payment.captured`, `order.paid`) is a second, signature-checked path.

## Endpoints

| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/payments/config` | public | mode, price, public key / payment link — never a secret |
| `POST` | `/api/payments/order` | student | create a Razorpay order |
| `POST` | `/api/payments/verify` | student | verify checkout and grant access |
| `POST` | `/api/payments/refresh` | student | force a sheet read and say whether this account is paid |
| `POST` | `/api/payments/sheet/sync` | `x-admin-secret` | grant every paid row; returns a summary |
| `POST` | `/api/payments/demo-unlock` | student | demo mode only; free unlock |
| `POST` | `/api/payments/webhook` | Razorpay signature | second Razorpay unlock path |

`/api/auth/me` also applies the cached sheet snapshot on session restore, so a
newly paid student is unlocked on their next page load. In sheet mode the server
additionally runs the background sync every `SHEET_SYNC_INTERVAL_MINUTES` (60 by
default). Payment endpoints are rate-limited to 10 requests per minute per IP.

## Configuration

Set these on the API service (Render → Environment), never in the repository:

| Variable | Required | Meaning |
| --- | --- | --- |
| `GOOGLE_SHEET_ID` | for sheet mode | Spreadsheet id between `/d/` and `/edit` |
| `GOOGLE_SERVICE_ACCOUNT_JSON` | for sheet mode | Full service-account JSON (Render) |
| `GOOGLE_SERVICE_ACCOUNT_FILE` | local alternative | Path to the JSON key file |
| `GOOGLE_SHEET_TAB` | no | Tab name; first tab when empty |
| `GOOGLE_SHEET_RANGE` | no | Default `A1:Z2000` |
| `GOOGLE_SHEET_CACHE_SECONDS` | no | Default `300` |
| `GOOGLE_SHEET_REVOKE_ON_UNPAID` | no | Default `false` (grant-only) |
| `SHEET_SYNC_INTERVAL_MINUTES` | no | Hourly background check; default `60`, `0` disables |
| `SHEET_SYNC_STARTUP_DELAY_SECONDS` | no | Default `30` seconds before the first check |
| `SHEET_ADMIN_SECRET` | for admin sync | Protects `/api/payments/sheet/sync` |
| `PAYTM_PAYMENT_LINK` | no | Paytm/UPI payment link button |
| `PAYTM_UPI_ID` | no | UPI id shown on the plan page |
| `PAYMENT_SUPPORT_CONTACT` | no | WhatsApp/email shown for receipts |
| `PAYMENTS_MODE` | no | `auto`, `sheet`, `razorpay`, `demo`, `disabled` |
| `PAYMENTS_REQUIRED` | no | `true` (default) enforces the gate; `false` opens the app |
| `PAYMENT_PRICE_INR` | no | Defaults to `4999` |
| `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` | for Razorpay | Gateway keys |
| `RAZORPAY_WEBHOOK_SECRET` | no | Enables the Razorpay webhook |

`PAYMENTS_MODE=auto` chooses Razorpay keys → sheet → disabled, in that order.

## Storage

Access is stored on the student record (`Student.access`), alongside progress:

```json
{
  "plan": "lifetime",
  "purchasedAt": 1765420000000,
  "amountPaise": 499900,
  "currency": "INR",
  "provider": "sheet",
  "reference": "UPI123456"
}
```

For Postgres, `npm run db:push` adds the `access` column. With the JSON store the
record lives in `backend/data/students.json` — ephemeral on Render's free plan, so
use `DATABASE_URL` for paid accounts. The sheet remains the source of truth; run
the admin sync again after a lost store.

## Local development

```bash
# free app, no gate
PAYMENTS_MODE=disabled npm run dev

# manual sheet mode against the real spreadsheet
GOOGLE_SHEET_ID=... GOOGLE_SERVICE_ACCOUNT_FILE=secrets/google-service-account.json \
PAYMENTS_MODE=sheet SHEET_ADMIN_SECRET=dev-secret npm run dev

# demo unlock button, no gateway or sheet
PAYMENTS_MODE=demo npm run dev
```

The backend test suite includes `tests/sheets.test.mjs`, which runs the whole
order flow against a stub Google OAuth + Sheets server: paid, pending, amount-only,
late rows, admin sync, unmatched emails, revocation, and a sheet with no Email
column. No network and no real money are involved.

## Limits (stated plainly)

- **The gate is applied to the app UI.** Pages redirect and the entitlement is
  server-verified, but study content is bundled into the front end for offline use
  and the public content API is not token-gated. Someone who bypasses the UI can
  read the syllabus; they cannot get a paid account or use the plan state.
- **Manual mode depends on the sheet being correct.** Match the email exactly.
  The admin sync reports rows that have no account. Access is applied on the next
  app load, the check button, the admin sync, or the hourly background check
  (`SHEET_SYNC_INTERVAL_MINUTES`).
- **Refunds, invoices, GST and subscriptions are not implemented.** A refund is
  handled in Paytm; revoke the row only if you enabled `GOOGLE_SHEET_REVOKE_ON_UNPAID`.
- **One plan per account.** A second purchase attempt returns the existing plan.
- The spreadsheet id is not secret, but the **service-account private key is**.
  Keep it in Render env or the git-ignored `backend/secrets/` folder, and rotate
  it if it is ever pasted into a chat, ticket or commit.
