import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { calculateOrderPricing, DEPOSIT_TIERS } from "@/lib/checkout";
import {
  EMAIL_ADDRESSES,
  EMAIL_DNS_RECORDS,
  EMAIL_DOMAIN,
  EMAIL_ROLLOUT_STEPS,
  SENDING_SUBDOMAIN,
} from "@/lib/email-plan";
import { providers } from "@/lib/server/config";
import { shop } from "@/lib/site";
import s from "./checkout-details.module.css";
import { DepositSimulator } from "./DepositSimulator";

export const metadata: Metadata = {
  title: "Checkout, Deposits, Tax & Operations Guide — Thuringer Meats",
  description:
    "Complete checkout architecture handbook for Thuringer Meats: flat order deposits, split Arlington Heights Illinois sales tax, counter weighing, email setup plan, risk recovery, and legal disclosures.",
};

const MIXED_EXAMPLE = calculateOrderPricing(
  [
    { id: "steaks-ribeye-delmonico-spencer", name: "Ribeye (Delmonico/Spencer)", qty: 2 },
    { id: "sausages-smoked-thuringer", name: "Smoked Thuringer", qty: 2 },
    { id: "rubs-house-steak-rub", name: "House Steak Rub", qty: 1 },
  ],
  { paymentFlow: "flat_deposit" },
);

const PERCENT_COMPARISON = [
  { order: "$65.00", pct25: "$16.25", flat: "$20.00" },
  { order: "$123.96", pct25: "$30.99", flat: "$40.00" },
  { order: "$216.48", pct25: "$54.12", flat: "$75.00" },
  { order: "$432.80", pct25: "$108.20", flat: "$100.00" },
];

const WALKTHROUGH_STEPS = [
  {
    num: "01",
    title: "Browse & Build Cut List",
    href: "/order",
    body: "Shoppers browse 13 counter departments, see live prices per lb or piece, add thickness/trim notes, or tap 'Please Restock' on seasonal cuts.",
  },
  {
    num: "02",
    title: "Checkout & Flat Deposit",
    href: "/order/complete",
    body: "Pick a 30-min pickup window (2h prep buffer) or Mon–Thu delivery slot. Server recalculates split IL tax and applies a clean flat deposit ($10–$100) or $0 Pay at Counter.",
  },
  {
    num: "03",
    title: "Order Success QR & Tracker",
    href: "/order/success?orderNumber=TM-1043",
    body: "Customer gets a Kraft Scale Ticket, scannable Counter Pickup QR Pass, deposit credit confirmation, and a live 4-stage tracker (Received → Cutting → Ready → Picked Up).",
  },
  {
    num: "04",
    title: "Weigh & Subtract Credit at Counter",
    href: "/admin?tab=counter",
    body: "Staff scan 12-digit Hobart/CAS scale labels, add any impulse counter items, and the POS automatically subtracts the flat deposit credit to show exact balance due.",
  },
  {
    num: "05",
    title: "1-Click Past Order Reorder",
    href: "/account",
    body: "Completed tickets save to the customer's Thuringer Meats account so returning shoppers see 'Order Again / Your Past Favorites' at the top of /order.",
  },
];

const WHAT_IF_ROWS: [string, string, string, string, string, string, string][] = [
  [
    "Shop Wi-Fi drops mid-rush",
    "Admin counter banner shows offline / retry",
    "Take phone or walk-in cash/card on backup terminal",
    "Switch tablet to cellular hotspot; queued tickets sync automatically on reconnect",
    "Counter Lead",
    "< 2 min",
    "Zero",
  ],
  [
    "Weighed cut is heavier than estimated",
    "Counter screen flags variance vs. estimate",
    "Customer never pays above +5% (max +$15) cap without verbal OK",
    "Call customer if specialty roast is notably larger, or honor the capped balance",
    "Butcher",
    "Instant",
    "Zero",
  ],
  [
    "Customer doesn't show up for pickup",
    "Ticket stays Ready past closing (5pm / 4pm Sat)",
    "Automated courtesy reminder + counter phone call",
    "Hold cut in cold case 24h; flat deposit covers custom-trimming cost if abandoned",
    "Manager",
    "Next morning",
    "Zero",
  ],
  [
    "Item sells out before cutting starts",
    "Inventory hits 0 in /admin/inventory",
    "Card flips to 'Out of Stock · Please Restock' automatically",
    "Offer closest prime substitute by phone or remove line; deposit stays 100% applied",
    "Counter Lead",
    "< 5 min",
    "Zero",
  ],
  [
    "Stripe API key not configured yet",
    "Status badge shows 'Stripe Preview Mode'",
    "Orders still complete with preview deposit credit or $0 Pay at Counter",
    "Add STRIPE_SECRET_KEY in .env.local and redeploy; zero code changes required",
    "Owner / Dev",
    "5 min",
    "Zero",
  ],
  [
    "Delivery van runs behind window",
    "Delivery Van Schedule tab tracks stops",
    "Call/SMS customer using saved contact preference (Call Me / Email Me)",
    "Update ETA via /admin?tab=deliveries; insulated Thermo King van keeps meat at 34°F",
    "Driver / Lead",
    "10 min",
    "Zero",
  ],
  [
    "Staff member leaves the shop",
    "Owner opens /admin?tab=staff",
    "Zero customer disruption",
    "Revoke 4-digit Counter PIN immediately, disable Admin access, suspend Workspace mailbox",
    "Owner",
    "< 1 min",
    "Zero",
  ],
];

const RISKS_RANKED: [string, string, string, string, string, string][] = [
  [
    "01",
    "Browser cart price tampering",
    "High",
    "Cart lives in localStorage where tech-savvy users could inspect or edit values",
    "POST /api/orders & /api/checkout/deposit ignore browser totals and recompute every price, tax bucket, and deposit from lib/checkout.ts",
    "Protected",
  ],
  [
    "02",
    "Wrong Illinois sales tax rate on mixed baskets",
    "High",
    "Cook County taxes groceries (2.25%) very differently from rubs/prepared food (10.00%) and gift certificates (0%)",
    "classifyTaxBucket() splits every item automatically; Close-Out & Tax tab separates grocery vs. general taxable sales",
    "Protected",
  ],
  [
    "03",
    "Counter math errors during Saturday rush",
    "Medium",
    "Percentage deposits leave odd-cent credits ($30.99, $54.12) that slow down checkout",
    "Flat whole-dollar deposit tiers ($10 / $20 / $40 / $75 / $100) auto-subtracted in Pickup & Pay Counter",
    "Protected",
  ],
  [
    "04",
    "No-shows on custom-cut holiday roasts",
    "Medium",
    "Trimmed standing rib roasts & turduckens cannot be easily resold if abandoned",
    "Flat Order Deposit ($40–$100) commits the order while remaining 100% refundable until cutting begins",
    "Protected",
  ],
  [
    "05",
    "Order confirmation emails landing in spam",
    "Medium",
    "Sending automated site mail from the same root domain as staff Gmail hurts deliverability",
    "Separate Resend sending subdomain (mail.thuringermeats.com) + SPF, DKIM, and DMARC rollout to p=reject",
    "Planned (DNS)",
  ],
  [
    "06",
    "Shared counter tablet left unlocked",
    "Low",
    "Multiple staff use the same counter screen behind the butcher block",
    "4-digit Counter Staff PIN lock (Owner vs. Employee roles) logs every action to the Staff Audit trail",
    "Active",
  ],
];

const DISCLOSURES = [
  {
    title: "Exact final price is set on our certified Hobart scale",
    body: "Hand-cut steaks, roasts, and sausages vary slightly by weight. Checkout shows an accurate estimate based on average portion weight, and exact pricing is finalized when your cuts are weighed before pickup.",
  },
  {
    title: "Flat Order Deposit is 100% applied — never a fee",
    body: "Your $10 / $20 / $40 / $75 / $100 Order Deposit is credited dollar-for-dollar toward your final weighed ticket. You may cancel for a full refund at any point before our butchers begin cutting your order.",
  },
  {
    title: "Maximum price protection (+5% cap, max +$15)",
    body: "We cap natural cutting variance at +5% of the estimated subtotal (and never more than +$15 across the entire order) unless you explicitly request extra items or a larger roast weight.",
  },
  {
    title: "Split Illinois sales tax disclosure",
    body: "Checkout estimates Arlington Heights / Cook County tax at 2.25% for groceries, 10.00% for seasoning rubs, hot prepared food, catering, and merchandise, and 0% for gift certificates. Final tax is calculated on the weighed ticket.",
  },
  {
    title: "2-hour same-day prep & Mon–Thu delivery notice",
    body: "Same-day counter pickup requires 2 hours' prep lead time (cutoff 3:00 PM Mon–Fri, 2:00 PM Sat). Local refrigerated van delivery runs Monday–Thursday with at least 1 day advance notice and $50–$100 zone minimums.",
  },
  {
    title: "Privacy, SMS/email opt-in & Illinois PIPA security",
    body: "Customer phone numbers and emails are used strictly for order updates unless you explicitly subscribe to the Weekly Butcher Dispatch (one-click unsubscribe honored within 10 business days). Staff enforce role-based access and never forward customer data to personal accounts.",
  },
];

export default function CheckoutDetailsPage() {
  const stripeLive = providers.stripe;

  return (
    <div className={s.page}>
      <header className={s.hero}>
        <span className={s.crimsonRibbon}>★ CHECKOUT &amp; OPERATIONS HANDBOOK · ARLINGTON HEIGHTS</span>
        <h1 className="display-xl">How Checkout, Deposits, Tax &amp; Email Work</h1>
        <p className={`body-l ${s.lead}`}>
          Complete operational guide for {shop.name} ({shop.street}, {shop.city}). Every steak, roast, and homemade
          sausage is hand-cut to order and weighed live on our certified Hobart scale — here is how every step from
          online cart to counter settlement works.
        </p>
        <nav className={s.jumpPills} aria-label="Handbook sections">
          <a href="#walkthrough">00 · Walkthrough</a>
          <a href="#deposit">01 · Flat Deposit</a>
          <a href="#tax">02 · Split IL Tax</a>
          <a href="#prices">03 · Price Protection</a>
          <a href="#psychology">04 · Basket Math</a>
          <a href="#walk-in">05 · Counter POS</a>
          <a href="#recovery">06 · Cutoffs &amp; Restock</a>
          <a href="#email">07 · Email Setup</a>
          <a href="#what-if">08 · What If Table</a>
          <a href="#risks-ranked">09 · Risks Ranked</a>
          <a href="#legal">10 · Disclosures</a>
          <a href="#stripe">11 · Stripe Keys</a>
          <Link href="/order/complete">Try Live Checkout →</Link>
        </nav>
      </header>

      {/* 00 · END-TO-END ORDER WALKTHROUGH */}
      <section id="walkthrough" className={s.section} aria-labelledby="walkthrough-heading">
        <div className={s.secHead}>
          <span className={s.kicker}>00 · End-to-End Customer &amp; Butcher Flow</span>
          <h2 id="walkthrough-heading" className="display-l">From online order to kraft-wrapped pickup</h2>
          <p className={s.sub}>
            Every screen in the order lifecycle is live on this site — click any step below to jump straight into it.
          </p>
        </div>

        <div className={s.walkthroughGrid}>
          <ol className={s.walkthroughSteps}>
            {WALKTHROUGH_STEPS.map((st) => (
              <li key={st.num} className={s.walkthroughItem}>
                <span className={s.ledgerNum}>{st.num}</span>
                <div>
                  <Link href={st.href} className={s.walkthroughLink}>
                    <strong>{st.title}</strong> →
                  </Link>
                  <p className={s.body}>{st.body}</p>
                </div>
              </li>
            ))}
          </ol>

          <div className={s.walkthroughMedia}>
            <Image
              src="/identity/board-03-full-packaging-suite.jpg"
              alt="Thuringer Meats engraved butcher paper wrap, kraft carryout bag, seals and counter scale ticket"
              width={1200}
              height={675}
            />
            <div className={s.walkthroughCaption}>
              <span>THURINGER PACKAGING SUITE · BOARD 03</span>
              <Link href="/product-identity">Open Product Identity Hub →</Link>
            </div>
          </div>
        </div>
      </section>

      {/* 01 · HOW PAYMENT & FLAT DEPOSIT WORKS */}
      <section id="deposit" className={s.section} aria-labelledby="deposit-heading">
        <div className={s.secHead}>
          <span className={s.kicker}>01 · Order Deposit &amp; Counter Credit</span>
          <h2 id="deposit-heading" className="display-l">How payment works</h2>
          <p className={s.sub}>
            Meat sold by the pound cannot be priced to the penny until it is cut. Online orders collect a clean,
            whole-dollar <strong>Order Deposit ($10 / $20 / $40 / $75 / $100)</strong> applied 100% as credit on the
            pickup ticket — or shoppers can select <strong>Pay at Counter ($0 today)</strong>.
          </p>
        </div>

        <div className={s.twoCol}>
          <div className={s.tableWrap}>
            <table className={s.table}>
              <thead>
                <tr>
                  <th>Estimated Subtotal</th>
                  <th>Deposit Today</th>
                  <th>What Happens at Pickup</th>
                </tr>
              </thead>
              <tbody>
                {DEPOSIT_TIERS.map((row) => (
                  <tr key={row.id}>
                    <th>{row.range}</th>
                    <td className={s.amount}>${row.deposit}</td>
                    <td>{row.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <aside className={s.card}>
            <h3>Example Counter Ticket</h3>
            <dl className={s.exampleDl}>
              <div><dt>Estimated total</dt><dd>$123.96</dd></div>
              <div><dt>Deposit credit applied today</dt><dd className={s.amount}>$40.00</dd></div>
              <div><dt>Estimated balance at counter</dt><dd>$83.96</dd></div>
              <div><dt>Most you could pay (+5% cap)</dt><dd>$130.16</dd></div>
            </dl>
            <p className={s.note}>
              The maximum charge is the estimate plus a 5% weight allowance on hand-cut items, and never more than $15
              over the estimate for the entire order.
            </p>
          </aside>
        </div>

        <div className={s.compareGrid}>
          <article className={s.card} data-active="true">
            <div className={s.cardTop}>
              <h3>Option 1: Flat Order Deposit</h3>
              <span className={s.badgeActive}>Active Setup · Recommended</span>
            </div>
            <p className={s.body}>
              Clean whole-dollar credits (<strong>$10 / $20 / $40 / $75 / $100</strong>) labelled{" "}
              <strong>Order Deposit (Applied to Order)</strong>. Automatically saved on the ticket and subtracted in{" "}
              <Link href="/admin?tab=counter">Pickup &amp; Pay Counter</Link>.
            </p>
            <p className={s.mathCallout}>
              <strong>Counter math:</strong> Scale reads <strong>$126.40</strong> − <strong>$40.00</strong> credit ={" "}
              <strong>$86.40</strong> balance. Zero mental math during a Saturday rush.
            </p>
            <ul className={s.list}>
              <li>Fastest for counter staff — whole-dollar credit subtracted automatically on the POS screen.</li>
              <li>Drives larger baskets: shoppers inside a tier add sausages or sides with $0 extra due today.</li>
              <li>100% refundable until cutting begins; applied directly to the order (not a fee).</li>
            </ul>
          </article>

          <article className={s.card}>
            <div className={s.cardTop}>
              <h3>Option 2: Percentage Deposit (25%)</h3>
              <span className={s.badgeMuted}>Alternative · Large Catering Only</span>
            </div>
            <p className={s.body}>
              Takes a flat percentage of the estimated total. Useful for invoiced catering events over $1,500, but adds
              odd-cents friction for everyday butcher counter pickups.
            </p>
            <div className={s.tableWrap}>
              <table className={s.table}>
                <thead>
                  <tr>
                    <th>Est. Order</th>
                    <th>25% Deposit</th>
                    <th>Flat Credit (Opt. 1)</th>
                  </tr>
                </thead>
                <tbody>
                  {PERCENT_COMPARISON.map((r) => (
                    <tr key={r.order}>
                      <th>{r.order}</th>
                      <td>{r.pct25}</td>
                      <td className={s.amount}>{r.flat}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </article>
        </div>

        <DepositSimulator />
      </section>

      {/* 02 · SPLIT ILLINOIS SALES TAX */}
      <section id="tax" className={s.section} aria-labelledby="tax-heading">
        <div className={s.secHead}>
          <span className={s.kicker}>02 · Arlington Heights / Cook County Rates</span>
          <h2 id="tax-heading" className="display-l">How Illinois sales tax is added</h2>
          <p className={s.sub}>
            Illinois taxes groceries and prepared food / merchandise at very different rates. Our checkout engine
            automatically splits every line item into the right tax bucket before computing the estimate.
          </p>
        </div>

        <div className={s.twoCol}>
          <div className={s.tableWrap}>
            <table className={s.table}>
              <thead>
                <tr>
                  <th>Tax Bucket</th>
                  <th>Rate</th>
                  <th>Items Covered</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th>Groceries</th>
                  <td className={s.amount}>2.25%</td>
                  <td>Raw steaks, pork, poultry, seafood, homemade sausages, smoked meats, deli by the lb, cold salads &amp; sides.</td>
                </tr>
                <tr>
                  <th>Rubs, Hot Prepared &amp; Merch</th>
                  <td className={s.amount}>10.00%</td>
                  <td>Seasoning rubs, sauces, hot sandwiches/prepared foods, catering trays, and branded merchandise.</td>
                </tr>
                <tr>
                  <th>Gift Certificates</th>
                  <td className={s.amount}>0.00%</td>
                  <td>Non-taxable at purchase in Illinois; tax applies only when redeemed for goods.</td>
                </tr>
              </tbody>
            </table>
          </div>

          <aside className={s.card}>
            <h3>Live Mixed-Basket Example</h3>
            <dl className={s.exampleDl}>
              <div><dt>2× Ribeye + 2 lb Smoked Thuringer (Groceries)</dt><dd>${MIXED_EXAMPLE.groceryBase.toFixed(2)}</dd></div>
              <div><dt>1× House Steak Rub (Prepared / General)</dt><dd>${MIXED_EXAMPLE.generalBase.toFixed(2)}</dd></div>
              <div><dt>Grocery Tax (2.25%)</dt><dd>${MIXED_EXAMPLE.groceryTax.toFixed(2)}</dd></div>
              <div><dt>General / Rubs Tax (10.00%)</dt><dd>${MIXED_EXAMPLE.generalTax.toFixed(2)}</dd></div>
              <div><dt>Estimated Total</dt><dd className={s.amount}>${MIXED_EXAMPLE.estTotal.toFixed(2)}</dd></div>
              <div><dt>Flat Deposit Credit Applied</dt><dd className={s.greenVal}>−${MIXED_EXAMPLE.depositAmount.toFixed(2)}</dd></div>
            </dl>
          </aside>
        </div>
      </section>

      {/* 03 · HOW PRICES ARE PROTECTED (COLLAPSIBLE) */}
      <section id="prices" className={s.section} aria-labelledby="prices-heading">
        <details className={s.detailsCard}>
          <summary className={s.detailsSummary}>
            <div>
              <span className={s.kicker}>03 · Zero Browser Price Trust</span>
              <h2 id="prices-heading" className="display-m">How prices are protected</h2>
              <p className={s.sub}>
                A shopping cart lives in the customer&apos;s browser where it can be stale or edited. Checkout never
                trusts browser prices for money.
              </p>
            </div>
            <span className={s.summaryPill}>Details ▾</span>
          </summary>
          <div className={s.detailsBody}>
            <ul className={s.list}>
              <li><strong>Server catalog lookup:</strong> Both <code>POST /api/orders</code> and <code>POST /api/checkout/deposit</code> ignore client-sent dollar figures and look up every product ID in <code>lib/order.ts</code> + <code>lib/checkout.ts</code>.</li>
              <li><strong>Re-weighed server reconciliation:</strong> When staff scan Hobart scale barcodes or enter final weights in <code>/admin?tab=counter</code>, <code>PATCH /api/orders</code> recalculates split IL tax and subtracts the stored <code>depositAmount</code> automatically.</li>
              <li><strong>Scale variance ceiling:</strong> Orders include a transparent <code>+5%</code> (capped at <code>+$15</code>) maximum estimate so customers never face surprise charges.</li>
            </ul>
          </div>
        </details>
      </section>

      {/* 04 · CHECKOUT PSYCHOLOGY & BASKET LIFT */}
      <section id="psychology" className={s.section} aria-labelledby="psychology-heading">
        <details className={s.detailsCard}>
          <summary className={s.detailsSummary}>
            <div>
              <span className={s.kicker}>04 · Basket Size &amp; Counter Speed</span>
              <h2 id="psychology-heading" className="display-m">Why flat counter credits work better for a butcher shop</h2>
              <p className={s.sub}>
                Customers view a round $20 or $40 credit like loaded butcher-block credit rather than a fee, and staff
                never subtract fractional cents during a Saturday rush.
              </p>
            </div>
            <span className={s.summaryPill}>Details ▾</span>
          </summary>
          <div className={s.detailsBody}>
            <div className={s.compareGrid}>
              <div className={s.card}>
                <h3>For Shoppers</h3>
                <ul className={s.list}>
                  <li>No scary $150+ temporary card hold tying up a debit card before steaks are even cut.</li>
                  <li>Adding German potato salad, Landjaegers, or knackwurst inside the same tier costs <strong>$0 extra today</strong>.</li>
                  <li>100% refundable until cutting begins, with clear printed confirmation on the Kraft Scale Ticket.</li>
                </ul>
              </div>
              <div className={s.card}>
                <h3>For Counter Butchers</h3>
                <ul className={s.list}>
                  <li>Every ticket has a clean whole-dollar deduction (<code>-$10 / -$20 / -$40 / -$75 / -$100</code>).</li>
                  <li>Easy to add impulse case items at pickup via the expandable <strong>Add Butcher Shop Items</strong> drawer.</li>
                  <li>Works identically for Pickup, Mon–Thu Local Delivery, and Big Party/Holiday Orders.</li>
                </ul>
              </div>
            </div>
          </div>
        </details>
      </section>

      {/* 05 · WALK-IN POS & COUNTER WEIGHING */}
      <section id="walk-in" className={s.section} aria-labelledby="walk-in-heading">
        <details className={s.detailsCard}>
          <summary className={s.detailsSummary}>
            <div>
              <span className={s.kicker}>05 · Counter POS &amp; Hobart Scale Integration</span>
              <h2 id="walk-in-heading" className="display-m">Walk-in sales, barcode scanning &amp; pickup settlement</h2>
              <p className={s.sub}>
                Two dedicated counter tools live under <Link href="/admin?tab=counter">Orders &amp; Pickup Counter</Link>:
                Pickup &amp; Pay Counter for online orders, and 3-column Walk-In / Phone POS for counter sales.
              </p>
            </div>
            <span className={s.summaryPill}>Details ▾</span>
          </summary>
          <div className={s.detailsBody}>
            <ul className={s.list}>
              <li><strong>12/13-digit Hobart &amp; CAS barcode parser:</strong> Scan a printed counter scale sticker (prefix <code>2</code>) in either <code>$ Price Label</code> or <code>lb Weight Label</code> mode to populate the exact cut weight/price in one scan.</li>
              <li><strong>Automatic credit subtraction:</strong> When an order carries a flat deposit credit, the header displays <code>✓ $XX.XX Deposit Credit Loaded</code> and the settle button shows the exact remaining balance to collect.</li>
              <li><strong>Walk-In / Phone POS:</strong> 1-tap category tiles, quick cash tender bills + change calculator, and instant ticket logging into the daily Close-Out &amp; Tax totals.</li>
            </ul>
          </div>
        </details>
      </section>

      {/* 06 · CUTOFFS, RESTOCK & RECOVERY */}
      <section id="recovery" className={s.section} aria-labelledby="recovery-heading">
        <details className={s.detailsCard}>
          <summary className={s.detailsSummary}>
            <div>
              <span className={s.kicker}>06 · Protecting Meat Inventory &amp; Lead Times</span>
              <h2 id="recovery-heading" className="display-m">2-hour prep cutoffs, delivery rules &amp; restock alerts</h2>
              <p className={s.sub}>
                Built-in guardrails stop impossible same-day rushes, block holiday-week van bookings, and turn sold-out
                cuts into waitlists.
              </p>
            </div>
            <span className={s.summaryPill}>Details ▾</span>
          </summary>
          <div className={s.detailsBody}>
            <ul className={s.list}>
              <li><strong>Same-day pickup buffer:</strong> Automatically enforces a 2-hour butcher prep window (3:00 PM cutoff Mon–Fri, 2:00 PM Sat) and rolls cleanly to the next business day after cutoff or on Sundays.</li>
              <li><strong>Mon–Thu local delivery guardrails:</strong> Blocks Friday–Sunday, same-day delivery, and holiday weeks (Easter, 4th of July, Labor Day, Thanksgiving, Christmas), while enforcing $50–$100 zone minimums.</li>
              <li><strong>&ldquo;Please Restock&rdquo; waitlist:</strong> Any item at <code>0</code> stock in <Link href="/admin/inventory">/admin/inventory</Link> flips to <strong>Out of Stock · Please Restock</strong> on <Link href="/order">/order</Link> and feeds <Link href="/admin?tab=restock">Restock Requests</Link> for 1-click customer alerts.</li>
            </ul>
          </div>
        </details>
      </section>

      {/* 07 · HOW EMAIL WILL BE SET UP (SHARED FROM lib/email-plan.ts) */}
      <section id="email" className={s.section} aria-labelledby="email-heading">
        <div className={s.secHead}>
          <span className={s.kicker}>07 · Shop Email &amp; Deliverability Architecture</span>
          <h2 id="email-heading" className="display-l">How email will be set up</h2>
          <p className={s.sub}>
            This is the plan for Thuringer Meats&apos; email, from automated order confirmations on{" "}
            <code>{SENDING_SUBDOMAIN}</code> to every employee&apos;s inbox on <code>{EMAIL_DOMAIN}</code>. Also
            editable and testable inside <Link href="/admin?tab=emails">Admin Tools → Transactional Emails</Link>.
          </p>
        </div>

        <div className={s.tableWrap}>
          <table className={s.table}>
            <thead>
              <tr>
                <th>Address</th>
                <th>Purpose</th>
                <th>Where it is used on the site</th>
                <th>Routing</th>
              </tr>
            </thead>
            <tbody>
              {EMAIL_ADDRESSES.map((row) => (
                <tr key={row.address}>
                  <th>{row.address.split("@")[0]}@</th>
                  <td>{row.purpose}</td>
                  <td>{row.whereUsed}</td>
                  <td className={s.amount}>{row.mailboxType}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <ol className={s.ledgerList}>
          {EMAIL_ROLLOUT_STEPS.map((step) => (
            <li key={step.num} className={s.ledgerRow}>
              <span className={s.ledgerNum}>{step.num}</span>
              <h3 className={s.ledgerTitle}>{step.title}</h3>
              <p className={s.body}>{step.body}</p>
            </li>
          ))}
        </ol>

        <div className={s.tableWrap}>
          <table className={s.table}>
            <thead>
              <tr>
                <th>DNS Type</th>
                <th>Host</th>
                <th>Value</th>
                <th>Purpose</th>
              </tr>
            </thead>
            <tbody>
              {EMAIL_DNS_RECORDS.map((rec) => (
                <tr key={`${rec.type}-${rec.host}`}>
                  <th className={s.amount}>{rec.type}</th>
                  <td><code>{rec.host}</code></td>
                  <td><code>{rec.value}</code></td>
                  <td>{rec.purpose}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* 08 · WHAT IF DISASTER & RECOVERY TABLE */}
      <section id="what-if" className={s.section} aria-labelledby="what-if-heading">
        <details className={s.detailsCard}>
          <summary className={s.detailsSummary}>
            <div>
              <span className={s.kicker}>08 · Continuity &amp; Fallbacks</span>
              <h2 id="what-if-heading" className="display-m">&ldquo;What if&rdquo; table</h2>
              <p className={s.sub}>
                How fast the counter recovers and what customers see across {WHAT_IF_ROWS.length} real-world shop
                scenarios.
              </p>
            </div>
            <span className={s.summaryPill}>{WHAT_IF_ROWS.length} scenarios ▾</span>
          </summary>
          <div className={s.detailsBody}>
            <div className={s.tableWrap}>
              <table className={s.table}>
                <thead>
                  <tr>
                    <th>What if</th>
                    <th>How we notice</th>
                    <th>Customer fallback</th>
                    <th>Recovery steps</th>
                    <th>Who</th>
                    <th>Back in</th>
                    <th>Data lost</th>
                  </tr>
                </thead>
                <tbody>
                  {WHAT_IF_ROWS.map((row) => (
                    <tr key={row[0]}>
                      <th>{row[0]}</th>
                      <td>{row[1]}</td>
                      <td>{row[2]}</td>
                      <td>{row[3]}</td>
                      <td>{row[4]}</td>
                      <td className={s.amount}>{row[5]}</td>
                      <td className={s.greenVal}>{row[6]}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </details>
      </section>

      {/* 09 · RISKS RANKED */}
      <section id="risks-ranked" className={s.section} aria-labelledby="risks-ranked-heading">
        <details className={s.detailsCard}>
          <summary className={s.detailsSummary}>
            <div>
              <span className={s.kicker}>09 · Built-In Safeguards</span>
              <h2 id="risks-ranked-heading" className="display-m">What could go wrong, ranked</h2>
              <p className={s.sub}>
                Live monitoring and 1-click emergency toggles for these {RISKS_RANKED.length} scenarios live in{" "}
                <Link href="/admin?tab=safety">Admin Tools → Safety &amp; Alerts</Link>.
              </p>
            </div>
            <span className={s.summaryPill}>{RISKS_RANKED.length} risks ▾</span>
          </summary>
          <div className={s.detailsBody}>
            <div className={s.tableWrap}>
              <table className={s.table}>
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Scenario</th>
                    <th>Impact</th>
                    <th>Why</th>
                    <th>How it is solved</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {RISKS_RANKED.map((r) => (
                    <tr key={r[0]}>
                      <td className={s.amount}>{r[0]}</td>
                      <th>{r[1]}</th>
                      <td>{r[2]}</td>
                      <td>{r[3]}</td>
                      <td>{r[4]}</td>
                      <td className={s.greenVal}>{r[5]}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </details>
      </section>

      {/* 10 · LEGAL DISCLOSURES & CHECKOUT CONSENT WORDING */}
      <section id="legal" className={s.section} aria-labelledby="legal-heading">
        <details className={s.detailsCard}>
          <summary className={s.detailsSummary}>
            <div>
              <span className={s.kicker}>10 · Transparency &amp; Illinois Compliance</span>
              <h2 id="legal-heading" className="display-m">What the customer is told and agrees to</h2>
              <p className={s.sub}>
                All {DISCLOSURES.length} customer disclosures and exact consent wording stored alongside every ticket.
              </p>
            </div>
            <span className={s.summaryPill}>{DISCLOSURES.length} disclosures ▾</span>
          </summary>
          <div className={s.detailsBody}>
            <ol className={s.ledgerList}>
              {DISCLOSURES.map((d, idx) => (
                <li key={d.title} className={s.ledgerRow}>
                  <span className={s.ledgerNum}>{String(idx + 1).padStart(2, "0")}</span>
                  <h3 className={s.ledgerTitle}>{d.title}</h3>
                  <p className={s.body}>{d.body}</p>
                </li>
              ))}
            </ol>

            <div className={s.card}>
              <h3>Exact Checkout Consent Wording</h3>
              <p className={s.body}>
                <strong>Flat Order Deposit (example: $40 deposit, $130.16 maximum):</strong> &ldquo;I agree to pay a
                $40.00 Order Deposit today applied 100% to my Thuringer Meats ticket, and understand my final balance
                will be calculated from exact Hobart scale weights at pickup (capped at $130.16 unless I add items).
                Refundable until cutting begins.&rdquo;
              </p>
              <p className={s.body}>
                <strong>Pay at Counter ($0 today):</strong> &ldquo;I understand $0.00 is charged online today and my
                order will be trimmed, weighed, and settled in person at 624 Arthur Ave, Arlington Heights (or by phone
                for Mon–Thu local delivery).&rdquo;
              </p>
            </div>
          </div>
        </details>
      </section>

      {/* 11 · STRIPE API KEY READINESS */}
      <section id="stripe" className={s.section} aria-labelledby="stripe-heading">
        <div className={s.card}>
          <div className={s.cardTop}>
            <div>
              <span className={s.kicker}>11 · Payment Gateway Status</span>
              <h2 id="stripe-heading" className="display-m">Stripe API Key Integration</h2>
            </div>
            <span className={stripeLive ? s.badgeActive : s.badgeWarn}>
              {stripeLive ? "● Stripe Live Key Connected" : "● Stripe Preview Mode (Add API Key Later)"}
            </span>
          </div>
          <p className={s.body}>
            The entire deposit flow is already wired end-to-end via <code>lib/server/stripe.ts</code> and{" "}
            <code>/api/checkout/deposit</code>. Right now it runs in safe preview mode (<code>pi_preview_*</code>) so
            you can place orders, inspect the Counter Credit on <code>/order/success</code>, and subtract deposits in{" "}
            <code>/admin?tab=counter</code> immediately.
          </p>
          <div className={s.envBox}>
            <code>STRIPE_SECRET_KEY=sk_live_...</code>
            <code>NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_live_...</code>
            <code>STRIPE_WEBHOOK_SECRET=whsec_...</code>
          </div>
          <p className={s.note}>
            Once you add those keys to <code>.env.local</code> (or your production host), <code>createDepositPaymentIntent</code>{" "}
            automatically switches to live Stripe PaymentIntents with <code>setup_future_usage=off_session</code> so the
            card is saved for exact weighed balance settlement at pickup.
          </p>
        </div>
      </section>
    </div>
  );
}
