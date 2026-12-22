# Build spec: Customer accounts, online ordering, emails and admin back office

Paste this whole document into a new project and ask for it to be built in phases (section 0.3).
It describes **what** to build: requirements, data, screens, emails and acceptance checks. It does not
depend on any existing codebase. Replace the values in `{curly braces}` with the business's own.

---

## 0. Before you build

### 0.1 The business this fits

A local shop that sells by weight (butcher, deli, fish market, cheese shop) with one or more pickup locations.
Customers order online for pickup, pay a deposit by card, and the final price is set when items are weighed.
Staff work from a tablet at the counter.

### 0.2 Suggested stack (swap freely)

| Need | Suggested | Any equivalent works if it can... |
|---|---|---|
| App | Next.js (App Router) + TypeScript | server routes + server-rendered pages |
| Auth | Auth.js (NextAuth) with JWT sessions | email/password, OAuth, custom credential checks |
| Data | Sanity, Postgres, or Supabase | store documents with references, run transactions |
| Payments | Stripe (Payment Element, Customers, saved cards, Terminal) | charge a deposit now, save the card, charge again later |
| Email | Resend (SendGrid fallback) | send HTML + plain text from your domain |
| SMS | Bird or Twilio | send texts, receive STOP replies by webhook |
| Hosting | Netlify or Vercel | run scheduled jobs |

### 0.3 Build order

1. Data models (section 1) and the email/SMS senders (section 6.1).
2. Customer accounts (section 2).
3. Profile and settings (section 3).
4. Ordering, checkout and payment (section 4).
5. Order confirmation page and status tracking (section 4.6–4.7).
6. Admin sign-in, roles and audit log (section 5.1–5.4).
7. Admin console tabs (section 5.5).
8. Scheduled jobs (section 7).
Run the acceptance checks at the end of each section before moving on.

### 0.4 Settings the app needs

`{SHOP_NAME}`, `{SHOP_PHONE}`, `{REPLY_TO_EMAIL}`, `{FROM_EMAIL}`, `{OWNER_ALERT_PHONE}`, `{OWNER_EMAIL}`,
`{TIME_ZONE}` (for example America/Chicago), list of `{STORES}` each with name, address, phone, pickup hours.
Secrets in environment variables only: auth secret, OAuth client IDs/secrets, database token, payment keys and
webhook secret, email key, SMS keys, PIN salt, cron secret. Never commit them.

---

## 1. Data models

### Customer
| Field | Notes |
|---|---|
| id, createdAt | |
| email | unique, stored lowercase |
| passwordHash | bcrypt (or argon2). Empty for social-only accounts |
| name, username | username unique, `a-z 0-9 _ -`, max 30 |
| phone, phoneNormalized | 10 digits; `phoneVerifiedAt` set only after a texted code |
| address, birthday, preferredPickupTime, bio, favoriteCut | optional profile |
| avatar | image URL or one of a set of default illustrations, picked at random on sign-up |
| emailVerified | bool |
| verifyToken (hashed), verifyTokenExpiry | 24 h |
| resetToken (hashed), resetTokenExpiry | 1 h |
| autoSignInToken (hashed), autoSignInExpiry | 2 min, single use |
| isAdmin | bool, **never settable by the customer** |
| newsletter, marketingEmailOptOut, smsMarketingOptIn | consent flags with timestamps |
| stripeCustomerId | |
| loyalty | stamp count, rewards (optional) |

### Staff member
| Field | Notes |
|---|---|
| name, username (unique), email, phone, photo | |
| role | `owner`, `manager`, `butcher`, `cashier` |
| store | which location (or all) |
| pinHash | salted hash of a 4–6 digit PIN |
| active | bool; inactive staff can't sign in |

### Order
| Field | Notes |
|---|---|
| orderNumber | short, human readable, unique |
| customer | reference, or guest name/email/phone |
| store, pickupDate, pickupSlot, curbside | |
| items[] | product id, name, unit (`each` / `lb`), quantity or requested weight, estimated price, **weighedWeight**, **finalPrice**, cut notes, tax category |
| estimatedSubtotal, estimatedTax, tip, promoCode, discount, giftCardApplied | |
| deposit | amount, payment id, status |
| maxChargeConsent | the most the customer agreed to pay, the exact consent text, timestamp, IP |
| finalTotal, finalTax | set after weighing |
| balancePayment | status: `succeeded`, `failed`, `refunded`, `counter`, `nothing_due`, `needs_counter`; payment id |
| refunds[] | amount, reason, staff member, time |
| status | see 4.7 |
| source | `online`, `walk_in`, `phone`, `paper_ticket` |
| notes, createdAt, readyAt, completedAt | |

### Supporting records
- **Product**: name, price per unit or per lb, average weight (for estimates), stock count, daily reset quantity,
  low-stock threshold, tax category, store availability, sold-out flag, photo.
- **Pickup capacity**: max orders per slot, max units per item per day.
- **Promo code**, **gift card** (code, balance, ledger; paid gift cards never expire).
- **Restock request**: customer, product, status (`pending`, `filled`).
- **Newsletter subscriber** (for people without accounts).
- **SMS opt-out**: phone, time, keyword.
- **Verification code**: purpose (`claim_orders`, `privacy`, `staff_signup`), phone/email, code hash, attempts, expiry.
- **Audit log entry**: who (staff name + role), action, target, details, time.
- **Settings**: SMS templates, holiday pre-order on/off and deposit, kitchen throttle.
- **Processed webhook events** (for de-duplication).

---

## 2. Customer accounts

### 2.1 Screens
- **Sign-in popup** that can open from anywhere (navbar, checkout, `?auth=login` in the URL) with three views:
  Sign in, Create account, Forgot password. Plus a full-page `/register` for links from emails and ads.
- `/verify-email` result page: success (signs in automatically), already verified, expired (offer resend), invalid.
- `/reset-password?token=…` page.

### 2.2 Sign up (email + password)
Requirements:
- Fields: email, password, phone (required); name, username, address (optional).
- Password: 8+ characters with upper case, lower case and a number. Show the rules live.
- Reject a duplicate email or a taken username with a clear message.
- Rate limit: 5 sign-ups per minute per IP, **stored in a shared store** (database or Redis), not server memory.
- Hash the password. Assign a random default avatar.
- Create the customer with `emailVerified: false` and a 24-hour verify token (store only its hash).
- Send the **Verify email** (6.2).
- Do **not** link past counter orders by phone here (anyone can type a neighbour's number). Linking is 3.3.

### 2.3 Verify email
- The link calls the server with the token. Invalid, expired and already-verified each go to their own result page.
- On success: set `emailVerified: true`, clear the token, create a single-use 2-minute auto sign-in token, send the
  **Welcome email** and a **welcome text** (if a phone is on file), redirect to the success page, which signs in with
  the token and then sends them to their dashboard.
- "Resend verification email" button on the expired page and in the dashboard banner.

### 2.4 Sign in
- Email + password. Generic error ("Email or password is incorrect"), never which part was wrong.
- **Require `emailVerified`** before sign-in, or allow sign-in but block checkout until verified. Pick one and
  show a banner with a resend link.
- Customer session: 30 days. Sign out button on the dashboard.

### 2.5 Social sign-in (Google, Apple, Facebook)
- Each provider is turned on only when its client ID and secret are set; hide buttons for providers that are off.
- First sign-in creates a customer (`emailVerified: true`, username from the email, random avatar) and sends the
  **Welcome email**. Later sign-ins match the existing customer by email.
- Ask for a phone number at first checkout if the account has none, and save it.

### 2.6 Forgot / reset password
- Forgot: always reply "If an account exists, we've sent a reset link." Save a 1-hour reset token (hash only) and
  send the **Password reset** email. Admin accounts can't be reset this way.
- Reset: **require a valid, unexpired token.** Never accept an email address alone. Apply the same password rules,
  clear the token, and sign out the customer's other sessions if possible. Send a short "your password was changed"
  email.

### Acceptance checks
- [ ] Sign up → email arrives → link signs you in → welcome email and text arrive.
- [ ] Expired verify link shows the expired page with a working resend.
- [ ] A reset request with no token, or a used/expired token, is refused.
- [ ] Forgot password gives the same answer for real and fake emails.
- [ ] A customer can't make themselves an admin through any profile endpoint.

---

## 3. Customer profile & settings

### 3.1 Dashboard `/dashboard`
Sections:
- Profile card: avatar (picker + upload), name, username, contact details, edit button.
- **Live order tracker** for any open order (same stages as 4.7).
- Order history with each order's status, final total and receipt; **Buy again** / reorder last purchase.
- Saved standing (repeat) orders, if offered.
- Restock alerts they asked for.
- Gift cards (balance, buy).
- Loyalty card (stamps, rewards), if offered.
- **Claim past counter orders** (3.3).
- Settings: newsletter on/off, marketing texts on/off, change password, delete account / download my data (3.4).
- Sign out.
If the signed-in user is an admin, `/dashboard` sends them to the admin console.

### 3.2 Editing the profile
- One endpoint, **whitelisted fields only**: name, phone, address, avatar, birthday, preferred pickup time, bio,
  favourite cut, email, username, newsletter.
- Email and username changes are checked for format and duplicates. Changing email sets `emailVerified: false`
  and sends a new verify email.
- Avatar upload: images only, max 5 MB.
- After saving, refresh the session so the header shows the new name and avatar without signing out.

### 3.3 Claim past counter orders
Customer enters a phone → server texts a 6-digit code (10 minutes, limited resends, 5 wrong tries) → customer enters
it → server links every walk-in order with that phone to the account and saves `phoneVerifiedAt`.

### 3.4 Consent, unsubscribe and privacy
- Every marketing email has a **signed** unsubscribe link (email + HMAC token) so no one can unsubscribe someone
  else. One click sets `newsletter: false`, `marketingEmailOptOut: true`.
- SMS: an inbound webhook handles STOP, STOPALL, UNSUBSCRIBE, CANCEL, END, QUIT (opt out), START, UNSTOP, YES
  (opt back in) and HELP. The sender refuses to text an opted-out number. Marketing texts only between 8 AM and 9 PM
  local time.
- Privacy request page: verify phone or email by code, then **export** (JSON/CSV of their data) or **delete**
  (anonymize name, email, phone on orders; keep amounts for tax records).

### Acceptance checks
- [ ] Editing email forces re-verification.
- [ ] Claiming orders without the code links nothing.
- [ ] An unsubscribe link with a changed email or token is refused.
- [ ] After STOP, no text goes to that number until START.

---

## 4. Ordering

### 4.1 Flow
```
Menu + cart ─> Checkout (contact, store, pickup slot, payment choice, consent)
   ─> Server: validate + price + capacity + tax + deposit
        ├─ Pay in store ─> save order ─> confirmation email + text ─> Confirmation page
        └─ Card ─────────> payment form (deposit charged, card saved)
                             ─> Confirmation page (shows "confirming" until paid)
                             ─> Payment webhook ─> fulfill order (once)
```

### 4.2 Cart and menu
- Items sold **each** or **by weight**. By-weight items show "about $X" from the average weight, with a note that
  the final price is set on the scale.
- Sold-out items show a badge and can't be added; offer "tell me when it's back" (restock request).
- Cart is saved to the account when signed in (so it follows them across devices and powers abandoned-cart emails).

### 4.3 Checkout screen
- Contact: name plus email or phone (prefilled when signed in). Guests allowed.
- Store, pickup date and time slot (only open, non-full slots), curbside toggle, notes per item and for the order.
- Promo code and gift card fields.
- Optional tip.
- Payment choice: **card now (deposit)** or **pay in store** (if the shop allows it).
- Summary: estimated subtotal, estimated tax, discounts, gift card, tip, **deposit due today**, **estimated balance
  at pickup**, and **the most you'll be charged**.
- Consent checkbox for card orders (4.5), plus separate unticked boxes for marketing email and texts.

### 4.4 Server checks (never trust the browser)
- Same-origin check. Rate limit 20 checkouts per 10 minutes per IP (card-testing bots).
- Cart not empty, item count capped.
- **Look up every price on the server.** If any price changed since it was added, return a "prices changed" answer
  and show the new prices before charging anything.
- Capacity: orders per pickup slot and units per item per day. Full → clear message, pick another slot.
- Tax per item and per store (groceries vs prepared food vs drinks vs merchandise). It's an estimate; final tax is
  on the weighed total. Tax is worked out **before** gift cards (a gift card is a payment, not a discount).
- Validate promo code and gift card on the server.

### 4.5 Deposit, saved card and consent
- **Every card order pays a real deposit now and saves the card.** No authorization holds (they expire in 2–7
  days, before many pickups). The weighed balance is a **new charge** at pickup.
- Deposit tiers by estimated subtotal (example; make them a setting):

  | Estimated subtotal | Deposit |
  |---|---|
  | under $50 | $10 |
  | $50–$100 | $20 |
  | $100–$200 | $40 |
  | $200–$400 | $75 |
  | over $400 | $100 |

  Never more than the estimate. Holiday pre-orders can use their own deposit (setting, for example $50).
- **Weight buffer**: by-weight items may come in up to 5% heavier, capped at **+$15** over the estimate per order.
  The maximum = estimate + buffer + tax.
- Consent text the customer ticks (store it word for word on the order with time and IP):
  > I authorize {SHOP_NAME} to charge a ${deposit} deposit today and save my card. After my order is weighed, I
  > authorize one more charge for the final total plus tax, minus my deposit, on or after my pickup date — never
  > more than ${max} in total. Refund terms: {link}.
- Card form: an in-page payment form (Stripe Payment Element). Create a payment customer, then a payment for the
  deposit with "save card for later", or a setup-only flow if nothing is due today.
- Large carts: store the full item list in your database keyed by the payment ID (payment metadata is size-limited).

### 4.6 Order confirmation page `/order/success`
- Reads the payment ID from the URL and asks the server if the payment succeeded. Shows "confirming…" until it does,
  and a clear error with a phone number if it fails.
- Shows: order number, items with estimated prices, store and address, pickup time, deposit paid, estimated balance,
  maximum charge, a **pickup QR code** (order number), add to calendar, directions.
- **Live status**: polls the order status every 10 seconds and moves a progress bar: Placed → Cutting → Ready →
  Picked up.
- **Cancel** button while the order is Placed (before cutting). Cancelling refunds the deposit and restocks items.
  After cutting starts: "Call {SHOP_PHONE} to make changes."
- **"I'm here"** button for curbside.
- Sign-up prompt for guests ("save this order to an account").

### 4.7 Fulfillment and statuses
Fulfillment runs from the **payment webhook** and also from the confirmation page, whichever comes first, and
**exactly once** (the order insert is the lock; webhook event IDs are recorded and skipped if seen). Steps:
1. Save the order. 2. Lower stock in one transaction. 3. **Order confirmed** email. 4. **Order confirmed** text.
5. **New order** text to `{OWNER_ALERT_PHONE}`. 6. Mark the payment as handled.
If fulfillment fails, return an error so the payment provider retries. Refuse unsigned webhooks in production.

| Status | Meaning | Customer sees |
|---|---|---|
| `pending` | placed, pay in store | Placed |
| `paid` | deposit paid | Placed |
| `processing` | being cut | Cutting |
| `ready_paid` / `ready_pending` | weighed and ready (paid / balance due) | Ready |
| `completed` | picked up | Picked up |
| `payment_failed` | saved card declined for the balance | "Please complete payment" |
| `no_show` | not collected | — |
| `awaiting_payment` | walk-in waiting on the card reader | — |
| `cancelled` | cancelled | Cancelled |

Moving to Ready sends the **Order ready** email and text once (never twice).

### 4.8 Pickup and final charge (staff side)
- Staff enter each item's weight; the app works out final price, final tax and balance (final total − deposit).
- **Charge balance**: charge the saved card off-session. If the final total is below the deposit, refund the
  difference. Never charge more than the consented maximum. Send the **Final receipt** email.
- "Paid at counter" option records payment taken at the register instead.
- **Card declined / needs 3-D Secure**: create a hosted payment link for the balance, set `payment_failed`, text and
  email the link (**Complete payment** email).
- **Card present**: card readers per store (Stripe Terminal): list readers, send a charge, poll status, cancel.
- **Refunds**: void, full refund, partial refund with a reason → **Refund** email and text. Logged.
- **No-show**: owner only. Keep the deposit as store credit or waive it; return items to stock or write them off.

### Acceptance checks
- [ ] Editing a price in the browser doesn't change what's charged.
- [ ] A full slot can't be booked.
- [ ] The webhook arriving twice, or the page and webhook both firing, creates one order and one email.
- [ ] Final charge never goes above the consented maximum.
- [ ] Declined balance → pay link email and text → paying it completes the order.
- [ ] Cancel before cutting refunds the deposit; after cutting it's blocked.

---

## 5. Admin back office

### 5.1 Pages
| Page | Purpose |
|---|---|
| `/admin/login` | staff sign-in |
| `/admin` | console (redirects to `/admin/{username}` if you want per-person URLs) |
| `/admin/signup` | staff sign-up from an invite link |
| `/admin/inventory` | stock |
| `/admin/paper-mode` | printable paper tickets for when the site is down |

All `/admin*` pages and internal pages are protected **both** by a route guard and by a server check on each page
and API route. Not signed in or not admin → `/admin/login?callbackUrl=…`. Admin pages are `noindex`.

### 5.2 Staff sign-in
1. **Username + 4–6 digit PIN** (the main way on the counter tablet). PINs stored as salted hashes. 5 wrong PINs
   for a username from one network → locked 15 minutes. Store lockouts **in the database**, not memory.
2. **Owner / store manager email + password** from environment variables or as staff with passwords.
3. A customer marked `isAdmin` (manager).
- **Admin sessions expire after 8 hours** (one shift), even if the cookie lasts longer.
- **Switch operator**: inside the console, a PIN pad lets the next person take over so the audit log shows who did
  what. An optional master PIN is off unless its env var is set.
- Optional **dev/preview shortcut** ("God Mode") that signs in as owner: allowed **only** on localhost and preview
  hosts, **always off on the live domain**, can be switched off by env var, every use logged. No hard-coded
  passwords in source.

### 5.3 Roles
| Action | owner | manager | butcher | cashier |
|---|---|---|---|---|
| See and work orders, weigh, mark ready | ✓ | ✓ | ✓ | ✓ |
| Walk-in sales, charge balance, card reader | ✓ | ✓ | | ✓ |
| Customers list | ✓ | ✓ | view | view |
| Export customers CSV, download all data | ✓ | | | |
| Refunds, voids, no-shows | ✓ | | | |
| Staff, PINs, invites, audit log | ✓ | | | |
| Emails, SMS templates, newsletter, SEO, settings | ✓ | ✓ | | |
Adjust to taste, but enforce it on the **server**, not just by hiding buttons.

### 5.4 Staff setup and audit
- Owner/manager creates a signed **invite link**. New staff open `/admin/signup`, fill in details, get a code by
  email and text, confirm, then get the **Staff welcome + PIN** email.
- Owner can deactivate staff, reset PINs, upload photos.
- **Audit log** for every sign-in, lockout, status change, weight save, charge, refund, no-show, export and
  settings change: who, role, what, target, details, time.
- CSV exports neutralize formula injection (cells starting with `= + - @`, tab or CR).

### 5.5 Console tabs
Store switcher at the top (one tab per location).

**Daily work**
| Tab | Does |
|---|---|
| Pickup & Pay | today's pickups for the store: weigh, charge balance, failed cards, pay links, card reader, scan pickup QR |
| Walk-In | point-of-sale for counter sales by weight; enter paper tickets afterwards |
| Live Orders & Queue | board by stage (Placed, Cutting, Ready, Picked up, No-show) plus "running behind"; pickup slot load; kitchen throttle (pause or slow new orders); packing lists |
| Customers | search, order history, lifetime spend, VIP tiers, contact (owner/manager) |
| Restock Requests | open requests by product; "filled" sends the **Back in stock** email |
| Close Out | end of day: card vs cash, tax, deposits, refunds; print and email |

**Back office**
| Tab | Does |
|---|---|
| Inventory | stock counts, daily reset quantities, low-stock thresholds, photos, stock adjustments with reasons |
| Staff & Audit | 5.4 |
| Safety & Alerts | health checks: keys present, webhook working, master PIN on/off, low stock, failed jobs |
| Emails | preview every transactional email with sample data and send a test to yourself |
| SMS | edit the Order confirmed and Order ready text templates with `{name}`, `{orderNumber}`, `{storeName}`, `{storeAddress}`, `{pickupTime}`, `{total}`, `{paymentNote}` |
| Subscribers & Outreach | newsletter list, segments (for example "bought brisket in the last 90 days"), compose and send, unsubscribes |
| SEO | page titles and descriptions |
| Download all data | owner only, full backup file |
| Paper mode | printable fallback tickets |
Extras if needed: wholesale invoices (Net-15/30), dispute evidence packet for a chargeback (order, consent text,
pickup proof).

### Acceptance checks
- [ ] Every admin API refuses a non-admin, and owner-only APIs refuse a manager.
- [ ] 5 wrong PINs locks the username across all servers.
- [ ] An admin session stops working after 8 hours.
- [ ] Dev shortcut is impossible on the live domain.
- [ ] Every money action shows up in the audit log with the right person.

---

## 6. Emails and texts

### 6.1 Senders
- **Email**: one `sendEmail({ to, subject, html, text, unsubscribeUrl? })`. Primary provider with a fallback.
  From `{FROM_EMAIL}` (a sending subdomain with SPF, DKIM and DMARC set), reply-to `{REPLY_TO_EMAIL}`. Every email
  has HTML **and** plain text, the shop's address and phone in the footer, and a `List-Unsubscribe` header on
  marketing mail.
- **SMS**: one `sendSms(phone, body, { marketing? })`. Checks the opt-out list, enforces quiet hours for marketing,
  logs a dry run when no provider is configured. Every text ends with "Reply STOP to opt out".
- Send inside the request (awaited) on serverless hosts, or through a queue, so the function isn't killed mid-send.

### 6.2 Email list

| Email | Subject (example) | Sent when | Contents |
|---|---|---|---|
| Verify email | Confirm your email — {SHOP_NAME} | sign up / email change | button link (24 h) |
| Welcome | Welcome to {SHOP_NAME}, {first name} | verified, or first social sign-in | what the account gets them, order link |
| Password reset | Reset your password — {SHOP_NAME} | forgot password | button link (1 h), "ignore if not you" |
| Password changed | Your password was changed | reset done | "call us if this wasn't you" |
| Newsletter welcome | You're on the list | newsletter sign-up | what to expect, unsubscribe |
| Order confirmed | Order confirmed — {store} #{number} | order placed | items, estimates, deposit, balance, max charge, pickup time/place, QR, cancel link |
| Order ready | Your order #{number} is weighed and ready | status → Ready | final weights and prices, balance, pickup place |
| Final receipt | Final receipt — order #{number} ({total}) | balance charged | weights, prices, tax, deposit, card charged |
| Complete payment | Complete payment ({amount}) — order #{number} | saved card declined | pay link |
| Refund / cancel | Order #{number} cancelled & refunded / Partial refund issued | refund or void | amount, reason, timing |
| Back in stock | Back in stock: {item} | restock request filled | order link |
| Abandoned cart | Your cuts are still waiting in your cart | cart left 2–24 h, no order since, not emailed in 48 h | cart items, link |
| Staff code | Verify your staff email — code {code} | staff sign-up | code |
| Staff welcome | Welcome — your staff PIN | staff confirmed | PIN, how to sign in |
| Daily report (owner) | Daily report | daily | sales, tax, and any card payment with no matching order |
| Low stock (owner) | Low stock: {n} items | daily | items under threshold |

### 6.3 Text list
Welcome (on verify), order confirmed, order ready (both editable templates), new order (to the shop), claim/privacy/
staff codes, complete payment link, refund, no-show, back in stock.

---

## 7. Scheduled jobs

All protected by `Authorization: Bearer {CRON_SECRET}` (or a signed-in admin) and scheduled on the host you deploy to.

| Job | When | Does |
|---|---|---|
| Abandoned cart | hourly | 6.2 rule |
| Daily report | every morning | email owner; compare payments with orders |
| Stock reset + low stock | 6 AM | reset daily items, send low-stock digest |
| Guest data cleanup | monthly | 24 months after a guest sale, remove name and phone, keep amounts |
| Database backup | nightly | export to storage with object lock |
| Health check | every few minutes (external monitor) | `/api/health` returns 200 when database and payments answer |

---

## 8. Security rules (apply everywhere)

- Store only hashes of tokens, codes, PINs and passwords. Tokens are single use with short expiry.
- Reset and verify flows **require** the token. Never fall back to email alone.
- Whitelist fields on every write endpoint a customer can call.
- Rate limits and lockouts live in a shared store, not server memory.
- Every admin API checks the session and role on the server.
- No card data stored; keep only payment IDs.
- Webhooks: verify signatures, record event IDs, safe to receive twice.
- No hard-coded passwords or test logins in source.
- Customer-facing errors never reveal whether an email has an account.
