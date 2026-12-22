# Presenting a distance-based delivery area, fee schedule and delivery schedule (Thuringer Meats, 624 Arthur Ave, Arlington Heights)

Research note: Firecrawl was out of credits, so all research used WebSearch/WebFetch. Several Baymard guideline pages (#1944 date/time selector, #1955 time-slot availability, #2320 free shipping info in cart, #543 delivery date vs speed) are paywalled or showed placeholder text. Only their titles and public summaries were readable; their detailed recommendations are listed under Gaps.

## Q1. Do customers understand "miles from the shop," or do they need town names? What do major platforms suggest?

### Takeaway
Platforms define zones by radius *or* by postal code, but nothing customer-facing relies on miles alone. Google won't let a business show a radius at all and requires named cities or ZIP codes. Shopify decides eligibility from the customer's verified address. Recommendation: keep miles as the pricing rule, but lead with town names per tier plus an address/ZIP check. Treat the miles as secondary detail.

### Cited Findings
- Shopify Local Delivery lets a merchant define each zone by **radius** (up to 100 mi) **or** by **postal codes**, with up to 10 zones per location. Each zone has its own price and an optional minimum order. Up to 3 order-value rules per zone handle things like free delivery above $X. When zones overlap, "the customer is always charged the lowest applicable delivery price." — [Shopify Help Center: Local delivery](https://help.shopify.com/en/manual/fulfillment/setup/delivery-methods/local-delivery)
- Shopify offers local delivery at checkout only when the customer's address is **verified by Google** and falls within the radius or listed postal codes. The customer never has to work out the mileage. — [Shopify Help Center](https://help.shopify.com/en/manual/fulfillment/setup/delivery-methods/local-delivery)
- Google Business Profile: up to 20 service areas, entered as cities, postal codes or other areas. Google says you "can't set your service area as a radius distance around your business," and the overall area should be no more than about 2 hours' drive from the business. — [Google Business Profile Help: Manage service areas](https://support.google.com/business/answer/9157481)
- NN/g location-finder studies (4 rounds, 46 users, 28 desktop sites plus 28 mobile sites/apps): users happily chose from a plain list **as long as the distance from the search location was shown**. They cared about a map mainly on a detail page or when getting directions. In the earliest (2001) round, users completed only 57% of locator tasks easily. — [NN/g: Mobile maps & locations](https://www.nngroup.com/articles/mobile-maps-locations/); [NN/g: Store finders and locators](https://www.nngroup.com/articles/store-finders-and-locators/)
- DoorDash shows fees, and how much more to add to reach a minimum, at checkout before payment. It starts calculating fees once items are in the cart, so the customer never computes eligibility. — [DoorDash Help: What fees do I pay?](https://help.doordash.com/consumers/s/article/What-fees-do-I-pay?language=en_US); [DoorDash: Transparency & affordability](https://about.doordash.com/en-us/news/transparency-and-affordability)

### Approximate tiers by town (straight-line from 624 N Arthur Ave)
Method: I geocoded the shop with OpenStreetMap Nominatim (lat 42.07357, lon −87.96618, "624 North Arthur Avenue, Arlington Heights, 60005") and each town's OSM center point, then computed great-circle (straight-line) miles. These are **approximate town-center distances**. Large towns cross tier lines: parts of Arlington Heights are beyond 2 mi, and the near edges of Palatine, Des Plaines and Wheeling fall inside 5 mi. Driving distance will be longer. Data: [OpenStreetMap Nominatim](https://nominatim.openstreetmap.org/) (computed by researcher).

| Tier (fee) | Town centers in this band (approx. straight-line mi) |
|---|---|
| **Within 2 mi ($5, free over $150)** | Arlington Heights (0.9; most of the village, though the far north and south edges exceed 2 mi), Mount Prospect (1.6; north/central part) |
| **2–5 mi ($10)** | Prospect Heights (2.1), Rolling Meadows (2.5), Des Plaines (4.6), Palatine (4.7), Wheeling (4.9) |
| **5–10 mi ($15)** | Elk Grove Village (5.2), Buffalo Grove (5.6), Hoffman Estates (6.2), Schaumburg (6.6), Rosemont (7.2), Inverness (7.3), Long Grove (7.4), Riverwoods (7.4), Itasca (7.5), Wood Dale (7.6), Park Ridge (7.8), Glenview (7.9), Kildeer (7.9), Northbrook (8.1), Deer Park (8.4), Bensenville (8.4), Roselle (8.4), Niles (8.5), Lincolnshire (8.6), Golf (9.1), Deerfield (9.2), Schiller Park (9.5), Morton Grove (9.7), Northfield (9.7) |
| **Over 10 mi (special fee, $250+ order)** | Barrington (10.3), Lake Zurich (10.7), Hawthorn Woods (10.8), Franklin Park (10.9), Harwood Heights (11.0), Vernon Hills (11.3), Streamwood (11.4), Highland Park (11.4), Skokie (11.5), Glencoe (11.5), Wilmette (13.1), Mundelein (13.2), Lake Forest (14.3), Libertyville (14.5) |

Borderline towns within about 0.5 mi of a cutoff should be marked "depends on address": Prospect Heights, Rolling Meadows (2 mi line); Wheeling, Elk Grove Village, Palatine, Des Plaines (5 mi line); Barrington, Northfield, Morton Grove, Schiller Park (10 mi line).

### Inferences
- Customers think in town names and addresses, not mileage. A "Towns we deliver to" list grouped by tier, plus a ZIP/address check, matches how Google and Shopify frame service areas. Miles can stay in the fee table as the rule.
- Because towns cross tiers, the list should say "most of …" or "depends on address" and point to the checker (or a phone number) for the final answer.
- If the shop later moves to Shopify or a similar platform, postal-code zones would give exact fees per ZIP. Note that one ZIP can span tiers, as 60004/60005 do.

### Gaps
- I found no published survey that directly measures whether shoppers understand "miles from the store." The town-names conclusion rests on platform design choices and NN/g locator findings, not on a head-to-head test.
- Town lists are centroid-based. A precise per-ZIP or per-street tier assignment would need geocoding by address or ZIP polygon, which I did not do.

## Q2. Are radius maps useful or misleading (straight-line vs driving distance)? How should they be caveated?

### Takeaway
Concentric rings are a quick visual summary, but they measure straight-line distance, and real road distance is longer. That gap causes fee disputes at the edges of rings. Rings work as a secondary visual if they are labeled "straight-line, approximate," have a text equivalent (the town table), and the address check is the source of truth. On mobile, a large map above content gets in the way.

### Cited Findings
- Shopify's native radius is measured as the shortest direct (straight-line) distance. A merchant reported a customer about 10.6 road miles away being priced in a 5-mile zone. — [Shopify Community: Local delivery charges not calculating properly](https://community.shopify.com/t/local-delivery-charges-not-calculating-properly-based-on-delivery-radius/228171); [Shopify Community: How is the local delivery radius determined?](https://community.shopify.com/t/how-is-the-local-delivery-radius-determined/126887)
- DoorDash warns that straight-line distance may differ significantly from road distance because of geography. — [DoorDash Merchant Help: Delivery radius / delivery area](https://help.doordash.com/en-ca/merchants/article/what-is-a-delivery-radius-or-a-delivery-area-on-doordash)
- Slerp added driving-time/driving-distance zones partly so partners no longer had to explain "as the crow flies" versus actual travel distance, for example a customer 2 mi straight-line but 2.6 mi by road. — [Slerp](https://slerp.com/?p=49685)
- Birdchime offers both radius (straight-line) and driving-distance validation through the Google Routes API, but the mode applies store-wide. — [Birdchime Help: Local delivery driving-distance validation](https://help.birdchime.com/en/article/local-delivery-driving-distance-validation-1vdh0yr)
- A common planning heuristic adds roughly 15% to straight-line distance to estimate driving distance (circuity factor). — [ISM: How many stations are needed for 30-minute delivery?](https://www.ismworld.org/supply-management-news-and-reports/news-publications/inside-supply-management-magazine/blog/2025/2025-09/how-many-stations-are-needed-for-30-minute-delivery/)
- NN/g mobile study: users found it hard to scroll past a map placed above a results list and often panned the map by accident. They would have preferred the list, and NN/g suggests a "hide map" option. Dense map markers were too small to tap. — [NN/g: Mobile maps & locations](https://www.nngroup.com/articles/mobile-maps-locations/)
- Google Business Profile no longer allows a radius service area at all, only named areas. — [Google Business Profile Help](https://support.google.com/business/answer/9157481)

### Inferences
- Suggested caveat copy: "Rings show approximate straight-line distance from the shop. Your fee is based on your delivery address — enter it below to confirm." State clearly which measure the shop actually uses (straight-line or driving), since this is the main source of disputes.
- Use a static SVG/image of rings (cheap, fast, no API key) rather than an interactive embed on mobile. Keep it compact, below the fee table or in a collapsible "See map" section, so it doesn't block scrolling.
- Arthur Ave sits near the Arlington Heights / Mount Prospect line, so the 2-mile ring covers only part of each town. The map plus town list makes this visible, but the address check gives the final answer.

### Gaps
- I couldn't confirm which distance method Thuringer Meats actually uses to price deliveries. This needs to come from the owner.
- No controlled study was found comparing ring maps against lists for customer comprehension.

## Q3. What's the clearest visual for "Mon–Thu only, three 2-hour windows," and how should the cutoff/lead time be shown?

### Takeaway
Baymard's testing found that people misread available dates and times when the presentation was unclear. The best-performing designs used a clear date-then-time hierarchy and showed every option with its fee. For this small, fixed schedule, a 7-day week strip (Mon–Thu active, Fri–Sun visibly "no delivery" with text, not just greyed out) plus three time chips is likely clearest. Next to it, state the delivery date in plain words and give the cutoff as a concrete deadline.

### Cited Findings
- Baymard (time-booking interface research, 57 examples from a 344-site benchmark): participants "often struggled to understand the dates and times that were available" purely because of presentation, and some overlooked viable alternatives. The best-performing solution presents date and time slot options "in a clear visual hierarchy." Users need to see all available dates/times with any fee. — [Baymard: Time booking interface examples](https://www.baymard.com/ecommerce-design-examples/time-booking-interface)
- Baymard guideline #1944, "Designing the date and time selector," was first observed in Jan 2022 and last updated Oct 2026. Its full text is Premium-only. — [Baymard guideline 1944](https://baymard.com/guidelines/1944-designing-the-date-and-time-selector)
- Baymard recommends showing a **delivery date** rather than a speed ("2–3 business days"), because speeds make users work out business days, weekends and holidays themselves. 41% of benchmarked sites don't. — [Baymard: Shipping speed vs delivery date](https://baymard.com/blog/shipping-speed-vs-delivery-date); [Baymard guideline 543](https://baymard.com/guidelines/543-delivery-date-vs-delivery-speed)
- A secondary summary of Baymard's work reports that users read "Arrive by May 5th" as a promise, so dates must be accurate. — [Shift4Shop blog: Delivery date estimate](https://blog.shift4shop.com/delivery-date-estimate)
- A Baymard 2026 grocery article quotes a frustrated shopper who found no slots ("Oh, there's no time slots available…"). Empty or closed states need clear messaging. — [Baymard: Online grocery e-commerce UX 2026](https://baymard.com/research-articles/online-grocery-ecommerce-ux-2026)
- Ecwid: shorter windows help customers plan, but slot length (15 minutes to six hours) should match how accurate the merchant can actually be. — [Ecwid blog: Delivery time picker at checkout](https://www.ecwid.com/blog/delivery-time-picker-at-checkout.html)
- Scheduling plugins expose cutoff times for same-day/next-day slots and per-slot capacity limits. These are vendor features, not UX evidence. — [WooCommerce: Order Delivery Date & Time Slot Picker](https://woocommerce.com/document/order-delivery-date-and-time-slot-picker)
- Delivery-cutoff countdowns ("order within X hrs for next-day delivery") are widely sold as conversion boosters, but I found only vendor claims. GoodUI's pattern #62 documents tests (Lovehoney, De Nieuwe Zaak) whose effect sizes I couldn't read. A practitioner glossary warns that timers which keep resetting teach visitors to ignore them. — [GoodUI pattern #62](https://www.goodui.org/patterns/62); [CustomFit: Urgency](https://www.customfit.ai/conversion-glossary/urgency); [Shopify app: ShipTimer](https://apps.shopify.com/shiptimer-shipping-deadline-countdown-timer)

### Inferences
- **Week strip:** Mon Tue Wed Thu as filled "Delivery" chips, and Fri Sat Sun as outlined chips labelled "No delivery" (text plus icon, not colour alone; see Q5). Under it, three time chips: "11am–1pm · 1–3pm · 3–5pm." This puts the whole schedule on one line at both desktop and mobile widths (7 small columns, or wrap to 4+3).
- **Cutoff:** Use a concrete deadline rather than a relative rule, e.g. "Order by [time] the day before. Thursday is the last delivery day — order by Wednesday [time] for this week." Dynamic copy such as "Next available: Tue Dec 22, 11am–1pm" follows Baymard's date-not-speed finding. Avoid fake or resetting countdowns. A static "order by" line is honest and cheap.
- On the informational delivery page, the schedule should be a static display. The interactive picker belongs in checkout. Don't make the info-page chips look clickable unless they really are.

### Gaps
- The shop's actual order cutoff/lead time wasn't given in the brief ("order by X the day before" is a placeholder). The owner needs to confirm it.
- Baymard's detailed rules (#1944, #1955) on showing unavailable slots and mobile layouts are paywalled.
- I found no independent controlled study isolating the effect of delivery-cutoff countdowns.

## Q4. How should free-delivery thresholds and minimum orders be shown so they're understood and motivating?

### Takeaway
Extra costs that appear late are the top reason shoppers abandon checkout. Show the fee rules early (delivery page, product/cart areas) in plain sentences, not only in banners or behind asterisks. In the cart, show a live "$X more for free delivery" or "$X more to reach the $50 minimum" message. Progress bars are popular and plausible, but the evidence for them is vendor or anecdotal.

### Cited Findings
- Extra costs (shipping, tax, fees) are the No. 1 reason for checkout abandonment. Figures cited include 48% of US adults who abandoned (Baymard survey, Feb 2024, via eMarketer), and 39–40% in Baymard's own filtered figures. The denominators differ, so the numbers aren't directly comparable. — [eMarketer](https://www.emarketer.com/content/extra-costs-are-the-top-reason-consumers-abandon-online-carts); [Baymard: Cart abandonment rate statistics](https://baymard.com/blog/cart-abandonment-rate); [Baymard: Reduce cart abandonment](https://baymard.com/blog/reduce-cart-abandonment)
- Baymard recommends putting free-shipping information directly in the cart summary and surfacing total costs in the cart. — [Baymard: Reduce cart abandonment](https://baymard.com/blog/reduce-cart-abandonment); [Baymard guideline 2320 (title only visible)](https://baymard.com/guidelines/2320-free-shipping-information-in-the-cart)
- Baymard (2017): 64% of test users looked for shipping costs on the product page before adding to cart. 21% of US shoppers abandoned because they couldn't see the total cost up front. Without a cost estimate, users can't judge whether adding items to reach a free-shipping threshold is worth it. — [Baymard: Show shipping costs on product pages](https://baymard.com/blog/show-shipping-costs-on-product-pages)
- Baymard (2017): free shipping shown only in a site-wide banner or header is often missed (banner blindness). Up to 27% of users missed it at Crutchfield, and 32% of sites did this. Asterisks and "see details" links get missed, so conditions such as thresholds should be stated plainly. When the threshold isn't met, update the message dynamically, e.g. "Spend $35 more to qualify for free shipping." At Sears, 63% were misled by unqualified "Free Delivery" notices. — [Baymard: Avoid banners-only free shipping](https://baymard.com/blog/avoid-banners-only-free-shipping)
- DoorDash checkout "shows exactly how much more to add" to meet a store's minimum, and shows fees before payment. — [DoorDash Help: DashPass](https://help.doordash.com/en-us/consumers/article/what-is-dashpass); [DoorDash Help: What fees do I pay?](https://help.doordash.com/consumers/s/article/What-fees-do-I-pay?language=en_US)
- Shopify supports a per-zone minimum order (orders below it simply aren't offered delivery) and order-value rules such as free delivery above a threshold. — [Shopify Help Center](https://help.shopify.com/en/manual/fulfillment/setup/delivery-methods/local-delivery)
- Progress-bar evidence: an anecdotal developer write-up reports that a static threshold banner improved conversion only slightly, and a live progress bar came with larger carts and less abandonment. No controls or sample size are given. A practitioner guide warns that a threshold set too high can depress conversion and recommends A/B testing. — [DEV Community: gamified free-shipping bar](https://dev.to/nexuwp/how-i-built-a-gamified-free-291g); [Attribuly: Cart incentives](https://attribuly.com/blogs/how-to-ecommerce-cart-incentives-profit-safe/); [Personizely: Free shipping threshold](https://www.personizely.net/glossary/free-shipping-threshold)

### Inferences
- Thuringer's rules are layered: $50 minimum for all orders, free delivery over $150 only within 2 mi, and $250 minimum plus a special fee beyond 10 mi. These should appear as plain conditions in each fee-table row, not footnotes. Example rows: "Within 2 mi — $5 · **Free on orders $150+**"; "Over 10 mi — Call for fee · $250 minimum order."
- In the cart, use one context-aware message: below $50, "Add $X to reach the $50 delivery minimum"; inside 2 mi and $50–150, "Add $X for free delivery"; once qualified, "You've unlocked free delivery." The free-delivery bar only makes sense once the address/tier is known, so don't show "free over $150" to customers in the 5–10 mi tier.
- Keep the progress bar simple, with text carrying the meaning, which also covers accessibility. A plain dynamic sentence gets most of the benefit at almost no cost.

### Gaps
- I found no independent, controlled study quantifying the uplift of free-shipping progress bars over a plain text message.
- The size of the ">10 mi special fee" is unspecified. The page should say how it's quoted (call, or a quote at checkout).

## Q5 (supporting). Accessibility, mobile, and implementation cost/maintenance for a small shop

### Takeaway
Any map is non-text content and needs a real text equivalent. For a service-area map, the town-by-tier table is that equivalent, and the fee table must not rely on colour alone. The cheapest maintainable setup is: static fee table + town list + static ring image + simple ZIP lookup. A live address/driving-distance checker means API cost and upkeep, so it is only worth adding with real online checkout.

### Cited Findings
- WCAG 1.1.1 treats maps as non-text content needing a text alternative. For location/spatial data, guidance recommends structured text equivalents (tables/lists of locations, directions) and naming the area and key takeaways in alt text, not "map of locations." — [Maps accessibility best practices](https://mgifford.github.io/ACCESSIBILITY.md/examples/MAPS_ACCESSIBILITY_BEST_PRACTICES.html); [Mass.gov: GIS accessibility – alt text for maps](https://www.mass.gov/info-details/gis-accessibility-guidance-alternative-text-for-maps); [Wisconsin DOT map accessibility guidance](https://wisconsindot.gov/Documents/doing-bus/eng-consultants/cnslt-rsrces/tools/pi/map-accessiblity-guidance.pdf); [Library of Congress: accessible maps](https://ask.loc.gov/map-geography/faq/438425)
- Mass.gov's web-map checklist requires that map data also be available in an alternative format, such as a table. — [Mass.gov web map accessibility checklist](https://www.mass.gov/doc/web-map-accessibility-checklist/download)
- Exactly what an "equivalent purpose" text alternative for a map must contain is still debated in research. — [arXiv 2512.05310](https://arxiv.org/abs/2512.05310v2)
- WCAG 1.4.1: colour must not be the only way information is conveyed. Add shape or text. Failure F13 covers text alternatives that omit information conveyed by colour in an image, which applies directly to colour-coded rings. — [W3C Understanding SC 1.4.1](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html)
- Interactive maps: wrap them in a labelled region (e.g. "Service area map") and make sure keyboard users can skip them. — [BOIA: Interactive maps and accessibility](https://boia.org/blog/interactive-maps-and-accessibility-4-tips); [Maps accessibility best practices](https://mgifford.github.io/ACCESSIBILITY.md/examples/MAPS_ACCESSIBILITY_BEST_PRACTICES.html)
- Mobile: maps placed above lists block scrolling and cause accidental panning, and dense markers are too small to tap. — [NN/g: Mobile maps & locations](https://www.nngroup.com/articles/mobile-maps-locations/)
- Address-based driving-distance checks depend on mapping APIs, e.g. Birdchime uses the Google Routes API. Shopify's local delivery uses Google address verification. — [Birdchime Help](https://help.birdchime.com/en/article/local-delivery-driving-distance-validation-1vdh0yr); [Shopify Help Center](https://help.shopify.com/en/manual/fulfillment/setup/delivery-methods/local-delivery)

### Inferences — approach comparison for a small shop
| Approach | Clarity for customers | Accessibility | Mobile | Build / maintenance |
|---|---|---|---|---|
| Tiered fee table (miles + fee + conditions) | High for the rules; weak on "which tier am I?" | Native HTML table is good | Good as stacked cards or a 2-column table | Very low; edit only when prices change |
| Towns-per-tier list | High; matches how people think | Good (text) | Good (chips or comma lists) | Low; one-time compile, mark borderline towns |
| Concentric ring map (static SVG/image) | Medium; quick gestalt but misleading at edges | Needs alt text + table equivalent; don't rely on colour alone | OK if compact or collapsible | Low |
| Interactive embedded map (Google/Mapbox) | Medium | Harder (keyboard traps, markers) | NN/g found friction | Medium; API key, possible cost, upkeep |
| ZIP lookup (static ZIP→tier table in code) | High for most ZIPs; ambiguous for split ZIPs | Good (form + text result, announce it via aria-live) | Good | Low; ZIP list maintained in code |
| Address checker with geocoding/driving distance | Highest accuracy | Good if the result is text | Good | Medium–high; API cost, error handling, keeping it in sync with checkout pricing |
| Fee calculator (address + cart value → fee) | High, but duplicates checkout | Good | OK | Medium; must match checkout logic exactly |

- Recommended stack: fee table → towns by tier (with "depends on address" flags) → simple ZIP/town checker that returns tier, fee and minimum in text → optional collapsible static ring map with a straight-line caveat → week strip + time chips + concrete "order by" line → cart-level dynamic minimum/free-delivery message.

### Gaps
- I found no cost figures for Google Maps/Routes API usage at small-shop volumes in this session. Check current Google Maps Platform pricing if an address checker is considered.
- No source specifically tested ZIP checkers against address checkers for local delivery comprehension.
