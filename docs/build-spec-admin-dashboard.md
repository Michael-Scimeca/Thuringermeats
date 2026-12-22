# Build spec: Butcher-counter admin dashboard (every feature)

Paste this whole document into a new project and ask for it to be built in phases (section 0.3).
It describes **what** the staff console does: screens, actions, rules, data and acceptance checks. It does not
depend on any existing codebase. Replace the values in `{curly braces}` with the business's own.

It pairs with the companion spec *Customer accounts, online ordering, emails and admin back office*, which covers
customer sign-up, checkout and the email list. This one goes deep on the staff side.

---

## 0. Before you build

### 0.1 The business this fits
A shop that sells by weight (butcher, deli, fish market) with **two locations** (`{STORE_A}`, `{STORE_B}`).
Customers order online for pickup, pay a deposit, and the final price is set when items are weighed at the counter.
Staff run everything from a tablet or counter PC: weighing, charging, walk-in sales, stock, food-safety logs.

### 0.2 Suggested stack (swap freely)
| Need | Suggested | Must be able to... |
|---|---|---|
| App | Next.js (App Router) + TypeScript | server routes + server-rendered pages |
| Auth | Auth.js with JWT sessions | custom credential checks (username + PIN) |
| Data | Sanity, Postgres or Supabase | documents with references, transactions |
| Payments | Stripe (saved cards, Checkout links, Terminal, Invoices) | charge a saved card off-session, card-present readers |
| Email / SMS | Resend + Bird or Twilio | send HTML email, send texts |
| Scale | Web Serial / WebHID in Chrome or Edge | read a USB counter scale |

### 0.3 Build order
1. Access: sign-in, staff PIN lock, roles, audit log (section 1).
2. Console shell: header, store switcher, tab bar, offline mode (section 2).
3. Pickup & Pay + Weigh-and-charge panel (sections 3–4).
4. Walk-In point of sale (section 5).
5. Live Orders board and no-shows (section 6).
6. Customers and Restock Requests (sections 7–8).
7. Close-Out & Schedule (section 9).
8. Inventory workspace (section 10).
9. Admin tools tabs (section 11).
10. Paper Mode and safety (section 12).
Run the acceptance checks at the end of each section.

### 0.4 Settings
`{SHOP_NAME}`, `{SHOP_PHONE}`, `{OWNER_NAME}`, `{OWNER_EMAIL}`, `{TIME_ZONE}`, `{STORE_A}` / `{STORE_B}` (name,
address, maps link, hours), `{GROCERY_TAX_RATE}` and `{GENERAL_TAX_RATE}`, `{LIVE_DOMAIN}`.
Secrets only in environment variables: auth secret, database write token, Stripe keys, email key, SMS keys,
`STAFF_PIN_PEPPER` (PIN hash key), invite-token secret.

---

## 1. Access, roles and audit

### 1.1 Pages
| Page | Purpose |
|---|---|
| `/admin/login` | staff sign-in |
| `/admin-dashboard` | redirects to `/admin-dashboard/{username}` for the signed-in person |
| `/admin-dashboard/{username}` | the console (also reachable at `/admin`) |
| `/admin/signup` | new employee sign-up |
| `/admin/inventory` | inventory workspace |
| `/admin/paper-mode` | printable outage sheet |
All are `noindex`. Every page and every admin API checks the session **on the server**. Not signed in or not
admin → `/admin/login`.

### 1.2 Sign-in screen
- One form: **"Staff Username or Admin Email"** + **"Staff PIN (4–6 digits) or Password"**.
- "Forgot password?" swaps the form for an email box that sends a reset link, then shows "Check your email".
- Links: "New employee? Sign up →" and "← Back to website".
- Optional dev/preview shortcut ("God Mode") that lets any credentials in as owner: **only** on localhost and
  preview hosts, **never** on `{LIVE_DOMAIN}`, every use logged.

### 1.3 Counter PIN lock (who is working right now)
After the device is signed in, the console shows a full-screen **PIN pad** ("Counter Staff PIN": digits 0–9,
Clear, backspace, "Unlock Counter"). The person's PIN decides whose name goes on every action.
- **Switch Employee** button in the header brings the pad back for the next person.
- **10-minute idle lock**: no taps for 10 minutes → pad comes back.
- **Guessing protection**: 8 wrong PINs from one network within 30 minutes → locked 5 min, then 15, then 60.
  Store the counter **in the database** so it survives server restarts; a correct PIN clears it. If the database
  is unreachable, fail open so the counter can still clock in.
- PINs are stored as keyed HMAC-SHA256 hashes (pepper in env). Two staff can't share a PIN.
- The clocked-in person's face photo and name show in the header.
- Pre-warm the PIN lookup when the pad opens so the 4th digit unlocks instantly (cache active hashes ~60 s).

### 1.4 Admin session
- Admin sessions expire after one shift (8 hours). When it expires mid-task, show an overlay **"Admin Session
  Expired — sign in again before weighing cuts or charging cards"** with a "Sign In Again →" button.

### 1.5 Roles
| Action | owner | manager | butcher | cashier |
|---|---|---|---|---|
| Work the queue, weigh, mark stages | ✓ | ✓ | ✓ | ✓ |
| Charge balance, walk-in sales, card reader | ✓ | ✓ | ✓ | ✓ |
| Counter customer lookup (by phone/name) | ✓ | ✓ | ✓ (no email shown) | ✓ (no email shown) |
| Full customer directory + CSV export | ✓ | ✓ | | |
| Refunds, voids, mark no-show | ✓ | ✓ | | |
| Dispute evidence packet | ✓ | ✓ | | |
| Staff photos, invites | ✓ | ✓ | | |
| Download all data (full backup) | ✓ | | | |
Enforce on the **server** using the clocked-in PIN role, and return a clear message, for example
"Manager or Owner PIN required for refunds & voids (current operator: Sam, cashier)".

### 1.6 Employee sign-up (`/admin/signup`)
Three steps shown as a progress bar: **1 Staff Info → 2 Email & SMS → 3 PIN Emailed**.
1. Full name, username, email, mobile, role (Butcher / Cashier), primary location (`{STORE_A}`, `{STORE_B}`,
   Both). Needs either a **signed invite link** (7-day token created by an owner/manager; page says "Manager
   invite link detected — no manager PIN needed") or an **Owner/Manager approval PIN** typed in.
2. A 6-digit code is emailed **and** a separate 6-digit code is texted; both must be entered. "Edit email/phone
   or resend codes" link.
3. "Staff account created" — a private 4-digit PIN is emailed. Button to the login page.

### 1.7 Audit log
One immutable record per sensitive action: **time, staff member, role, action, target, details**. Logged:
sign-ins, PIN switches, lockouts, stage changes, weight saves and overrides, charges, pay links, refunds, voids,
no-shows, staff added/removed, photo changes, exports, backups, settings changes. Writing a log entry never throws.

### Acceptance checks
- [ ] A cashier PIN gets a 403 on refund, no-show, customer export and backup.
- [ ] 8 wrong PINs lock the counter; the lock survives a server restart.
- [ ] 10 minutes idle brings the PIN pad back.
- [ ] Every money action shows the right person in the audit log.

---

## 2. Console shell

### 2.1 Header
- Shop name + "Admin Console", "Signed in as {name}", subtitle "Live Butcher Block Queue & Store Operations".
- **System health pill**: checks the database and Stripe; green "Database & Stripe OK", red if either fails.
- Buttons: **📦 Inventory** (opens the inventory workspace), **👤 Switch Employee**, **🖨️ Paper Mode Sheet**.
- **Store switcher**: `{STORE_A}` / `{STORE_B}`. Every daily tab filters to the chosen store; the primary tabs
  change color per store so staff always know which store they are in.

### 2.2 Tab bar
**Daily work** (big primary buttons first): Pickup & Pay, Walk-In, Live Orders, Customers, Restock Requests
(with a count badge of pending requests), Close-Out & Schedule.
**Admin tools**: Print & Sizes, Product Identity, Google SEO, Staff & Audit, Safety & Alerts, Emails, SMS,
Subscribers & Outreach, 💾 Download All Data.
The last-used tab is remembered. Heavy admin-tool tabs load lazily with a "Loading…" placeholder.

### 2.3 Offline mode
- The console pings a health endpoint every 60 s.
- When the internet drops: red banner "Store internet offline — cached counter queue active". Today's tickets are
  cached on the device so staff can still view them and print scale slips; new sales go to Paper Mode and are
  entered later (section 5.6).

### Acceptance checks
- [ ] Switching store filters Pickup & Pay, Walk-In, Live Orders and Close-Out.
- [ ] Pulling the network shows the offline banner and the cached queue.

---

## 3. Pickup & Pay tab

The default tab. Today's pickups for the selected store.

- **Search** by phone (full or last 4 digits), name, email or order number.
- **Filter**: Open / ⚠️ Payment Failed (count) / All.
- Each ticket shows: order number, customer, pickup time, payment type badge (**💳 Card Saved on File** or
  **🏪 Pay at Counter**), **🚗 Curbside Arrived** flag when the customer checked in from the car, order note, and
  for the owner "Finished by {staff}".
- Tapping a ticket opens the **Weigh & Charge panel** (section 4).
- A **Walk-In** shortcut opens the point of sale (section 5) without leaving the tab.

---

## 4. Weigh & Charge panel (one order)

### 4.1 Getting weights
Any mix of these, per line item:
- **Connected scale**: "🔌 USB / Serial Scale" or "⚖️ USB HID Scale" (Chrome/Edge desktop). While a live scale is
  connected, manual typing is locked ("unlock to type manually").
- **Barcode sticker**: scan a Hobart/CAS 12/13-digit label (keyboard wedge + Enter) or use **Camera Scan**. Choose
  whether the label embeds a **$ price** or an **lb weight**, pick the target cut, "Apply Scan".
- **Manual entry** with an on-screen number pad; a **reason is required** (e.g. "Scale offline", "pre-cut pack").
- **Multiple packages per line** (+ Pkg) and **"Apply default packaging tares"**.
- Lines show recently weighed items first.

### 4.2 Editing the ticket
- **+ Add** counter add-ons: by category, by searching the full catalog, or an "Other item" with a fixed price.
- Change quantities or remove items while the order is still open.
- **🔪 Butcher note** on the ticket.
- Short weight: if a line is more than 10% under what was ordered, staff must tick "Confirm short weight is
  intentional" before saving.

### 4.3 Stage buttons
- **🔪 Start Cutting** → moves the order to stage 2.
- **⚖️ Weigh when customer gets here · Mark Ready** → saves weights and moves to stage 3. Moving to Ready sends the
  **Order Ready email and text** automatically.

### 4.4 Settling payment
- **Server-side cap**: the final charge can never exceed the maximum the customer agreed to at checkout (estimated
  weights +5% per weighed cut, plus tax). The server recomputes it; the browser never sends a trusted amount.
- **Charge card on file** for the balance (or refund part of the deposit if the final total is lower).
- **Split tender**: record cash or gift-card collected now; the rest goes to the card.
- **Paid at counter**: mark paid by cash/card at the register instead (no online charge).
- A settled order can't be charged twice (409 "already settled").
- **Saved card declined / needs 3D Secure** → order becomes *Payment Failed* and staff can **send a pay link**:
  a hosted Stripe Checkout link for the balance, texted and emailed. Any older link is expired first, and all links
  are expired once the order is settled.
- Test mode (localhost + test keys only): a picker forces Approved / Declined / Insufficient funds / Expired /
  Needs 3D Secure so every failure path can be seen.

### 4.5 Refunds and voids (owner/manager)
**Void**, **Full refund** or **Partial refund** (dollar amount) with an optional reason. Refunds the balance charge
first, then the deposit; releases any uncaptured hold. Sends the Refund email + text. Logged.

### 4.6 Printing
- **🖨️ Print scale receipt**: itemized receipt with net weight, price/lb, tax by rate, deposit/credit applied,
  final balance.
- **Package labels**: packed date, sell-by date, unit price, total, ingredients, "Contains" allergens, and the right
  safe-handling block (raw meat, or hot/ready-to-eat: keep above 140°F or chill below 40°F within 2 h, reheat to
  165°F).
- **📑 Export dispute packet** (owner/manager): see 11.10.

### Acceptance checks
- [ ] A charge above the customer's agreed max is refused by the server.
- [ ] A declined card flips the order to Payment Failed and a pay link can be sent.
- [ ] Paying a pay link after the order is settled is impossible.
- [ ] Manual weight without a reason can't be saved.

---

## 5. Walk-In point of sale

### 5.1 Customer & store
Optional phone and name. Typing a phone shows **matching customers**; picking one links the sale to their profile
and shows "Repeat counter guest", **past notes**, and **Usual cuts (1-tap add)** with **↻ Reorder**. Optional
"SMS specials opt-in" checkbox.

### 5.2 Search, scan & scale
Tap any item to add it, search the catalog, scan a scale barcode ($ or lb label, or camera), or weigh live on the
USB scale. Multiple packages per item, **Weigh all together**, an inline number pad, and an "Other item (fixed
price)" line.

### 5.3 Ticket & payment
- **Server prices every line and works out tax** with the same engine as online checkout. The total the card
  reader collects is never a number typed in the browser.
- **Cash**: enter cash received or tap "Exact ✓"; shows "Give back from drawer: $X". Sale completes immediately.
- **Card / Tap**: the sale is saved as *awaiting payment*, sent to the store's **Stripe Terminal reader**, and the
  screen polls until approved. "Send to reader again", "Cancel card payment", "Cancel sale". Retrying reuses the
  same payment so one sale can never be charged twice. Minimum card sale $0.50.

### 5.4 Card reader setup
If a store has no reader: "No reader registered" → enter the registration code from the reader's screen and a
label → **Register reader** (tied to that store's Stripe Location). Test mode can create a simulated reader.

### 5.5 Receipt
After payment: "Hand back: $X change", **🖨 Print receipt** (items, subtotal, tax, total, paid by, change, "Refunds
with receipt"), **New sale**.

### 5.6 Paper ticket backfill
"Enter a paper ticket (system was down)": ticket number (e.g. A-0001), date and time, store, paid by (cash/card),
optional Stripe payment ID, item lines with prices from the scale label. Saved at the ticket's time, marked as a
paper ticket, **never charges a card**.

### Acceptance checks
- [ ] Changing a price in the browser does not change what the reader charges.
- [ ] A second "send to reader" does not create a second charge.
- [ ] A backfilled paper ticket shows in Close-Out on its original date.

---

## 6. Live Orders board

### 6.1 Stages
| Stage | Meaning |
|---|---|
| 1 · Order Placed | ticket verified, waiting for a butcher |
| 2 · Cutting (On the Block) | being cut, weighed and wrapped |
| 3 · Ready for Pickup | wrapped and waiting in the cold case |
| 4 · Picked Up | handed off; stays visible (green) 24 h, then archives to Inventory History |
| No-Show | not collected |
| Cancelled | |

### 6.2 Board
- Filter chips with live counts: **All, 🚨 Behind, 1 Placed, 2 Cutting, 3 Ready, 4 Picked Up, No-Show**.
- **Running behind**: orders past their pickup time show "+N min behind" and sort first; a stat card "Running Behind
  SLA" isolates them in one click.
- Search by order number, name or email; sort by stage (and other columns).
- Each order has a 4-step progress bar; tap a step to move the order.
- **Undo window**: a stage move waits 10 s ("Moving to Ready… Undo / Move Now") before it commits.
- Badges: VIP tier (section 7), "prior no-show" warning, where the customer came from.
- **Pickup window load** chart above the board: orders per pickup slot, marking slots that are Full and the busiest.
- Picked-up orders older than a day can be archived in bulk ("Expire 1 day → archive to Inventory History").

### 6.3 No-show modal (owner/manager to mark)
1. **Ping customer before closing**: one tap sends a final pickup reminder by SMS and email ("your order is wrapped
   and waiting in the cold case at {store}").
2. **Counter credit**: keep the deposit as credit (covers prep and perishable loss) or **waive / hold next day**.
3. **Inventory disposition**: **restock** (adds quantity back) or **spoilage / custom-cut loss** (can't go back in
   the case).
Optional staff note ("called twice, no answer"). Records who marked it.

### Acceptance checks
- [ ] Moving to Ready sends the ready email and text exactly once.
- [ ] Undo inside 10 s leaves the order where it was.
- [ ] A cashier can send a reminder but can't mark a no-show.

---

## 7. Customers tab (owner/manager)

- Search by name, email or phone. Paginated table with column groups: **Customer info**, **Account & activity**,
  **Spend & shop**, **Auth & marketing**, **Alerts & history**.
- Shows MEMBER vs GUEST, "✓ Password set", "✓ Google sign-in", newsletter opt-in, restock requests, no-shows.
- Includes people who only joined the email list (no account).
- **VIP tiers** by lifetime spend or order count:
  | Tier | Rule |
  |---|---|
  | ★ Gold Star VIP | ≥ $1,000 or ≥ 10 orders |
  | ★ Gold Star Regular | ≥ $400 or ≥ 4 orders |
  | ★ Valued Repeat | ≥ $150 or ≥ 2 orders |
  | New / First-time | otherwise |
- **Export CSV**; cells starting with `= + - @`, tab or CR are neutralized against formula injection.

---

## 8. Restock Requests tab

Table: date submitted, requested item, qty, store, customer contact, status. Actions: **✓ Fill & Notify** (sends the
Back-in-stock email) and **✕ Remove**. Tab badge shows the pending count.

---

## 9. Close-Out & Schedule tab

### 9.1 End-of-day report
Filters: date range and store. Shows:
- Sales tax collected, card settled, counter cash/split, refunds issued, total tax liability.
- Sales mapped to the state sales-tax return lines (grocery vs general rate).
- **End-of-day cash drawer count** with live **over/short** variance.
- **📥 Export accounting CSV** and **📒 QuickBooks / Xero journal** export.

### 9.2 Pick & pack sheet
- Every open cut grouped by item: total qty, estimated weight, which orders. Per store or both combined.
- **🖨️ Print pick sheet**.
- **Butcher analytics**: no-show rate, peak ordering hour, top cuts ordered, weight-variance report.

### 9.3 Pickup schedule controls (saved to site settings, used by checkout)
- **Kitchen load mode**: 🟢 Normal / Busy / Paused, with **Snooze 20 min**, **Snooze 40 min**, **Pause rest of day**,
  **Resume now**.
- Minimum pickup lead time (15 min … hours).
- Daily order cutoff (30 min … 3 h before close).
- Days-ahead booking window (7 … 21 days).
- Max orders per 15-min slot, max items per slot, "large order" item threshold.
- **Blackout dates**: date + name (e.g. Thanksgiving Day), "repeat yearly".
- **Item prep rules**: keyword (e.g. Prime Rib, Crown Roast) → required prep time (1–4 h); checkout won't offer
  slots sooner than that.
- **Holiday pre-order campaign**: name, order cutoff date, pickup window start/end, deposit.
- Checkout re-checks slot capacity **and per-item daily caps** on the server (e.g. "no more than 30 rib roasts on
  Dec 24") so two people can't take the last spot. Only placed orders count. Fails open if the database is down.

### Acceptance checks
- [ ] Drawer count shows the correct over/short against cash sales.
- [ ] Pausing the kitchen hides pickup slots at checkout until resume or snooze ends.
- [ ] A full slot can't be booked even if two checkouts race.

---

## 10. Inventory workspace (`/admin/inventory`)

Header stats: total products, in stock, low stock, out of stock, hidden cuts; stock-alert banner (dismissible).
Store filter (all / `{STORE_A}` / `{STORE_B}`). **⬇ Export CSV**, **Import CSV**, **Add product**, Refresh.

### 10.1 Tabs
| Tab | Does |
|---|---|
| **Online Allocation** (stock) | product grid: search, category filter, sort (category, name, stock, price); inline edit price and sale price; quantity with quick "restock to 5 / 10"; status (In stock, Low, Out, Pre-order, Seasonal); storefront flags (Hidden, Featured, New, Sale); track by each or by lb on hand + average lb per piece; **par alert** level; **6 AM daily reset** quantity; **max per order**; **auto-hide at 0**; description, ingredients, FDA Big-9 allergens; photo upload (≤ 8 MB); **Clone cut**; delete with confirm; set a whole category in or out of stock |
| **Ledger & Transfers** | stock adjustment (Set / Add / Remove) with a **required reason code** (Received, Made today, Count, Waste, Correction) and note; **store-to-store transfer** (deducts at origin, shows "Incoming" at destination, "✓ Receive"); **receive delivery** capturing supplier/farm, USDA establishment #, supplier lot #, pack date, pieces/lbs, unit cost; **stock-movement ledger** of every sale, receipt, count, waste, transfer and weight true-up (when, reason, change, new stock, who) |
| **Count & Waste** | **waste & shrink log** (trim/fat loss, spoilage, expired, dropped/damaged, staff meal/sampling) that deducts stock and logs $ loss; **cycle count sheet** with live expected vs counted variance in units and dollars |
| **Compliance Logs** | **raw beef grinding log** (USDA FSIS 9 CFR 320.1(b)(4)): batch, start time, source materials, supplying est. #s, supplier lot #s, carryover lot, grinder-cleaned time, operator; quick-fill from a received lot; **export 1-year CSV**. **Ready-to-eat date marking** (state food code, 7-day rule: prep day = Day 1, discard on Day 7) with quick stamp and "unmarked" status. **Temperature log** for cooler (≤ 41°F), dry-age room (33–39°F), freezer (≤ 0°F), hot case (≥ 135°F), PIN-signed with corrective-action notes |
| **Sales Analytics** | top sellers, sold counts and trend (steady / slow / no sales) over 30–90 days; "stagnant" list of in-stock items with zero sales in 30 days |
| **Purchases** | picked-up and archived orders with items and stock deducted, lifecycle status |
| **Activity** | stock deductions from the last 7 days |
Stock committed to open orders is counted so online availability doesn't oversell. Pending restock requests show
per product.

### Acceptance checks
- [ ] Every stock change writes a ledger row with reason and person.
- [ ] A transfer reduces origin stock immediately and destination only on receive.
- [ ] Grinding log exports a CSV covering the last 12 months.

---

## 11. Admin tools tabs

### 11.1 Staff & Audit
- **Add staff member & PIN**: name, username, role (owner/manager/butcher/cashier), 4–6 digit PIN. Rejects
  duplicate usernames and duplicate PINs. Remove (deactivate) staff. Upload face photo (JPG/PNG/WebP ≤ 3 MB,
  owner/manager). Create invite links.
- **Orders completed by staff**: order #, customer, store, total, completed at, who.
- **Audit log** table: time, staff member, action, target, details.
- **Download all data** (owner only): orders, customers, products, gift cards, staff (**no PIN hashes**), stock
  history and audit log as one timestamped JSON file. Each download is logged.

### 11.2 Safety & Alerts
- Live services status, last backup freshness, PIN & intrusion guard (recent failures/lockouts), sensitive actions
  in the last 7 days (refunds, voids, weight overrides, PIN changes, exports).
- **Domain check** via live RDAP: registrar, transfer lock on/off, links to registrar settings.
- **Continuity checklist** (ticked and saved): domain auto-renew on, code in a private repo, owner added as repo
  admin, shared password vault with emergency access, sealed break-glass recovery codes, vendor list filled in.
- **Owner alert email** setting.
- **Guest privacy clean-up** (24 months) and customer data requests: link to the customer data portal, export
  customers CSV.
- **Risk table** (risk → how it's prevented/detected → one-click action):
  data loss; leaked key; developer unavailable; internet out at one store; bug corrupts orders/stock/tax; bad
  deploy; admin hacked or PIN guessed; domain expiry/DNS hijack; payment outage or reader failure; hosting outage;
  database outage; deliberate deletion; ransomware on the counter PC; the only copy of the code on one laptop.
- Buttons: 💾 Download full backup, 🖨️ Print paper mode sheet, open full audit log.

### 11.3 Emails
Gallery of every automated email with a live preview and "Send a test to…" an address: Welcome, Verify email,
Reset password, Order confirmation, Order ready, Restock filled, Newsletter welcome, Refund/void receipt, Final
weighed receipt, Abandoned cart. "View all side-by-side" and "Full preview →".

### 11.4 SMS
Edit the two automatic texts, **Order confirmed** (sent at checkout) and **Order ready** (sent when staff tap
Ready). Placeholder chips (`{name}`, `{orderNumber}`, `{storeName}`, `{storeAddress}`, `{pickupTime}`, `{total}`,
`{paymentNote}`), live customer preview, **Reset defaults**, and **send a test** to a US mobile number.

### 11.5 Subscribers & Outreach
- **Email builder with real test send**: quick weekly templates (e.g. Tuesday counter drop, Wednesday lunch, Thursday
  weekend-grill push, VIP personal note), color theme per store, subject, inbox preview text, headline, body, button
  text and link (quick-link picker), optional **QR code** to a menu item, a **3-cut spotlight strip** (badge, title,
  description), urgency tip line, **auto-optimal send time** (Tue–Thu 10 AM local, scheduled within 72 h).
- Sending drops anyone who unsubscribed and gives each recipient their own unsubscribe link.
- **Order-history segments**: target buyers by what they actually bought (filter by cut, store, VIPs);
  unsubscribes excluded automatically.
- **Subscriber list**: search by name, email, phone, favorite cut; columns customer, email, phone, favorite cut,
  orders, joined; add test subscribers.
- **Google Business Profile "Order online" links** for each store, ready to paste.
- **Social studio**: post builder and brand kit for Instagram, Facebook, X.

### 11.6 Google SEO
Edit Google title, meta description, social share title and description, with a live Google result and Business
Profile preview. Saves structured data (JSON-LD) so search updates on the next crawl. Reset to defaults.

### 11.7 Print & Sizes studio
- **Print kit**: catalog of every printable item (labels, stickers, menus, recipe sheets) with search.
- **Sizes & scale**: set each item's finished size, shape (rectangle, rounded, circle/oval), printer notes, rotate,
  keep proportions; shows trim, bleed and 300 DPI pixel size; compares to everyday objects; **on-screen calibration**
  (hold a credit card to the screen and drag until it matches) for true actual-size preview. Sizes are shared with
  the whole team.
- **Print at size**: sheet, copies and crop marks, 1:1 print preview.

### 11.8 Product Identity
Brand and packaging hub: custom butcher wrapping paper (colorways), die-cut stickers and counter seals, rubber
stamps, full countertop packaging suite, brand colors, vector library, cut charts, press kit. Each asset can be
downloaded or sent to the print studio.

### 11.9 Download All Data
Same owner-only backup as 11.1, available as a top-level button.

### 11.10 Extras (API, add UI if needed)
- **Dispute evidence packet** (owner/manager): one order's card-on-file consent text, timestamp, IP and agreed max;
  deposit and balance settlement; every weighed package and tax; Stripe IDs, refunds; full staff audit trail.
- **Wholesale invoice**: create and email a Stripe Net-15 / Net-30 invoice (ACH or card) to a house account.

---

## 12. Paper Mode (`/admin/paper-mode`)

A one-page printable sheet ("keep one laminated behind each register"), with a print button:
- **Rule #1**: never write down or read out a full card number on paper.
- **Internet outage**: switch the tablet to a cellular hotspot; if that fails, weigh on the scale, stick the printed
  label on the wrap, write the ticket on a numbered duplicate pad, take cash or the backup reader.
- **Payment outage**: check the status page, take cash or the backup reader; when back, mark orders *Paid at
  counter* so holds void cleanly. Don't charge the card on file if they already paid.
- **Scanner/camera failure**: type the exact net weight from the scale display and match the sticker total.
- **When systems return**: enter each paper ticket (5.6), reconcile in Close-Out, owner downloads a backup.
- Blank log table: ticket #, customer name & phone, items & weights, total, entered ✓.
- Owner/manager contact and status-page links.

---

## 13. Data added by the admin side

| Record | Key fields |
|---|---|
| staffMember | name, username, role, store, active, photo, pinHash, createdAt |
| adminAuditLog | time, actor name, role, action, target, details |
| pinThrottle | network key, failures, lockCount, lockedUntil, lastFailureAt |
| order (extra fields) | stage, minutesBehind, weights per package, tares, manual-weight reasons, butcher note, completedBy, balancePayment (status, ids), payLink, refunds[], noShow {fee action, disposition, note, markedBy}, paperTicket flag, source (online / instore_pos) |
| stockLedger | product, store, change, new stock, reason code, note, who, time |
| stockTransfer | product, from, to, qty, note, status (in transit / received) |
| receivedLot | product, supplier, est #, lot #, pack date, qty/lbs, unit cost |
| wasteLog, countSheet | product, qty/lbs, reason, $ impact, expected vs counted |
| grindLog | batch, start, sources, est #s, lot #s, carryover, cleaned time, operator |
| rteDateMark | item, made-on date, discard date, who |
| coolerTempLog | unit, unit type, temp, time, notes, signed by |
| terminalReader | store, Stripe reader id, label |
| siteSettings (extra) | kitchen load, pause until, lead time, cutoff, booking window, slot limits, blackout dates, prep rules, holiday campaign, SMS templates, SEO fields, safety checklist, owner alert email |

---

## 14. Security rules for the console
- Every admin API checks the session **and** the clocked-in role on the server.
- Money amounts are always computed on the server; the browser never sends a trusted total.
- Charges are idempotent (reuse open payments, refuse already-settled orders, expire old pay links).
- PIN hashes are keyed, never exported, never logged.
- CSV exports neutralize formula injection.
- Dev shortcuts are impossible on the live domain.
- Staff and admin sessions can't place online customer orders (block unless an explicit local-only flag is set).
