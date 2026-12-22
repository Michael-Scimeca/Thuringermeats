# UX and readability principles for a short service-information page (local butcher delivery terms)

Research note: Firecrawl was out of credits, so all sources were read with WebSearch and WebFetch. Each fact below was read on the cited page, except where it is marked as coming from a search-result summary.

## 1. What NN/g, GOV.UK, Baymard and readability research recommend for pages that state facts, fees, schedules and conditions

### Takeaway
People scan; they don't read. The best-supported structure is the "layer-cake": meaningful headings, each followed by short chunks, with the most important fact first (inverted pyramid). Use plain words, sentences of 25 words or fewer, paragraphs of 5 sentences or fewer, and bold used sparingly. Delivery cost and delivery speed are among the top reasons shoppers abandon a purchase, so fees and timing must be obvious, not buried.

### Cited Findings
- NN/g eyetracking names four text-scanning patterns. The F-pattern is the least effective and happens when there are no subheadings or bullets. The spotted pattern is when users pick out numbers, bold text and links. The **layer-cake pattern**, where users read headings and then the body under the heading they need, is "by far the most effective" way to scan. In the commitment pattern, motivated users read everything, and even then subheadings and chunking improve comprehension. "Most users will read very little from a wall of text." Kara Pernice, 25 Aug 2019 — [NN/g: Text Scanning Patterns](https://www.nngroup.com/articles/text-scanning-patterns-eyetracking/)
- In the same study, one user scanned directly to bulleted lists 8 more times after finding the first one. Bullets attract the eye — [NN/g: Text Scanning Patterns](https://www.nngroup.com/articles/text-scanning-patterns-eyetracking/)
- NN/g's design advice is: write meaningful subheadings, chunk content into short sections and bullets, use descriptive links, and put key information at the start of lines and the top of the page — [NN/g: Text Scanning Patterns](https://www.nngroup.com/articles/text-scanning-patterns-eyetracking/)
- Inverted pyramid: put the most important information, or the conclusion, first. The first sentence of every paragraph should carry its main point, because users don't read carefully online. This comes from a search-result summary of the article — [NN/g: Inverted Pyramid](https://www.nngroup.com/articles/inverted-pyramid/)
- GOV.UK says plain English is mandatory. Use short, common words ("buy", not "purchase"). Split sentences of more than 25 words. Paragraphs should have no more than 5 sentences. Use the active voice. Use "must" for requirements and "can" for options. Avoid negative contractions ("can't", "don't"), because users find them harder to read. Even highly literate users prefer plain English because they understand it faster — [GOV.UK: Clear language](https://guidance.publishing.service.gov.uk/writing-to-gov-uk-standards/writing-guidelines/clear-language/)
- Bullets work best when each item is short. For longer items, bold the lead word or phrase. Use bold and highlighting only for the most important points, keep highlighting to 30% or less of the text, and don't bold for tone, because that slows scanning. A visually distinct summary at the top, such as a bordered or shaded box with a descriptive heading, acts as a roadmap. Nov 2023 — [NN/g: 5 Formatting Techniques for Long-Form Content](https://www.nngroup.com/articles/formatting-long-form-content/)
- In Baymard's checkout-abandonment research, "extra costs too high (shipping, tax, fees)" is the top reason at 40%. "Delivery too slow" is 20%, and "total order cost not visible up front" is 12%. The page doesn't state the survey date or sample size — [Baymard: Cart Abandonment Rate](https://baymard.com/lists/cart-abandonment-rate)

### Inferences
- For a delivery page, open with a short summary block that answers the 3 to 4 questions every visitor has: where you deliver, what it costs, which days, and how to order. Put the details under clear headings below it, such as "Delivery fees", "Delivery days", "When we don't deliver" and "How to order".
- Headings should be statements or questions a customer would ask ("How much is delivery?"), not brand-y labels, because readers who scan this way read headings first.
- Write the rules as "We deliver Tuesday to Thursday", not "Deliveries are not available on Fridays and Saturdays". This front-loads the positive fact and avoids negative contractions. Then state the exception plainly.

### Gaps
- I couldn't confirm a dated (2018 or later) version of the NN/g inverted-pyramid article. The finding comes from the search summary, not a full read.
- I couldn't fetch Baymard's specific shipping-information pages; one is paywalled and showed only a headline. The only Baymard evidence here is the abandonment statistics.

## 2. When a table beats a list or cards, and how to design a short fee table for mobile

### Takeaway
Use a table only when users need to compare values across rows and columns, for example a fee for each zone or order size. Keep it to 2 or 3 columns so it fits a phone without horizontal scrolling. Give it a caption and header cells, and right-align the numbers. For one or two facts, a bulleted list or a key-value "stat" layout is simpler.

### Cited Findings
- GOV.UK says to use a table "to let users compare information in rows and columns" and never to use one for layout. Describe the table with a `<caption>`, as you would with a heading. Use header cells with a `scope` attribute. Right-align numeric columns so values are easier to compare — [GOV.UK Design System: Table](https://design-system.service.gov.uk/components/table/)
- For small screens, GOV.UK says to reduce the data or split it across tables. Shrinking text on small screens (`govuk-table--small-text-until-tablet`) is only for tables with a lot of data — [GOV.UK Design System: Table](https://design-system.service.gov.uk/components/table/)
- NN/g on mobile tables (Amy Schade, Sept 2017, older than the requested window but still the main reference):
  - Items must be "legible without requiring the user to zoom in". Number-heavy tables can carry more columns than wordy ones.
  - Horizontal scrolling is acceptable only if the overflow is obvious, such as a cut-off column.
  - Freeze the left label column when scrolling horizontally. Use sticky headers for tables taller than one screen.
  - Accordions can group attributes.
  - Use mobile constraints to cut non-essential columns, which helps all users.
  - The article does not cover stacked cards.
  — [NN/g: Mobile Tables](https://www.nngroup.com/articles/mobile-tables/)
- Short-term memory is limited, so group information into meaningful chunks. Bulleted or numbered lists are a primary chunking tool. Capacity estimates vary: Miller's roughly 7, versus about 3 to 5 in later work such as Cowan (2001). This is from a search-result summary — [NN/g: Chunking](https://www.nngroup.com/articles/chunking/)

### Inferences
- A butcher's fee schedule, such as a fee by distance or zone or a free-delivery threshold, is a natural 2-column table: "Area or order" and "Fee". Right-align the fee column, add a caption like "Delivery fees", and it fits a 375px phone with no scrolling.
- If the fee is flat (one value), don't use a table. A prominent line such as "Delivery: $X · Free over $Y" is faster to read.
- Cards suit 3 or 4 parallel, independent facts that aren't compared, such as "Days", "Area", "Minimum order" and "Cutoff time". Tables suit values that are compared.
- Keep the table as real HTML `<table>` markup, not a CSS grid of divs, to keep the semantics for screen readers.

### Gaps
- I found no 2018–2026 primary study that compares stacked cards with tables for comprehension on mobile.

## 3. Presenting restrictions and exceptions (no Fri/Sat delivery, holiday blackout weeks) so people notice them

### Takeaway
Restrictions must sit next to the fact they modify, in normal body-size text, inside the main content flow, and in a warning-style component that is used only once or twice. Fine print and ad-like colored boxes get skipped. "Inset" or soft callout styling is not strong enough for must-know rules.

### Cited Findings
- GOV.UK: use the warning text component "when you need to warn users about something important", such as the consequences of an action, or lack of action — [GOV.UK Design System: Warning text](https://design-system.service.gov.uk/components/warning-text/)
- GOV.UK: inset text (a soft indented callout) is not for very important information, because "some users do not notice inset text if it's used on complex pages." Use warning text for important content. Inset text "is less effective if it's overused" — [GOV.UK Design System: Inset text](https://design-system.service.gov.uk/components/inset-text/)
- NN/g banner blindness (Apr 2018): users ignore content that looks like an ad. That includes colored-background boxes, small rectangles inside text, fancy formatting, animation, text inside images, items in the top banner or right rail, and content next to ads. After one unhelpful glance at a zone, users avoid it (the "hot-potato" effect). Don't style important notices like promos — [NN/g: Banner Blindness Revisited](https://www.nngroup.com/articles/banner-blindness-old-and-new-findings/)
- The spotted scanning pattern picks up numbers, bold and capitalized words. Dates and day names in a restriction are therefore likely to be seen if they're visually prominent — [NN/g: Text Scanning Patterns](https://www.nngroup.com/articles/text-scanning-patterns-eyetracking/)
- "Total order cost not visible up front" is a 12% abandonment reason. Hidden surprises cost conversions — [Baymard: Cart Abandonment Rate](https://baymard.com/lists/cart-abandonment-rate)

### Inferences
- Put "No deliveries Friday or Saturday" directly in the "Delivery days" section, ideally as the visual inverse of the allowed days, for example a 7-day strip with the delivery days highlighted and Fri/Sat greyed and labeled. Don't put it in a footnote.
- Holiday blackout weeks are time-sensitive. Show one dated notice near the top only while it applies, such as "No deliveries Dec 22 – Jan 2", plus a permanent line in the rules section. Use a warning style (icon plus bold text), not a large colored banner that looks like a promo.
- Limit warning styling to 1 or 2 items per page. If every rule is highlighted, none stand out.
- Write the dates explicitly, such as "Dec 22 – Jan 2". "Holiday weeks" alone is vague.

### Gaps
- The FTC ".com Disclosures" guidance (March 2013) on "clear and conspicuous" (proximity, prominence, not buried behind links) is relevant, but the page I fetched contained only metadata. The PDF wasn't read, so no specific factors are cited.
- I found no quantitative study on how often fine-print restrictions are missed on small retail info pages.

## 4. Best practice for numbered step-by-step "How it works" sections

### Takeaway
Use a real ordered list, one action per step, starting each step with a verb. Keep it short (about 3 to 5 steps) and add a heading. Separate the steps visually.

### Cited Findings
- W3C cognitive-accessibility guidance recommends separating each step and using numbers or lists, because step-by-step instructions help people with language, processing or memory impairments. This is from a search-result summary — [W3C WAI: Separated instructions pattern](https://www.w3.org/WAI/WCAG2/supplemental/patterns/o3p09-separated-instructions)
- An ordered list suits step-by-step instructions, and lists of about 5 to 9 items are easiest to read. Split longer processes with subheadings. This is from a search-result summary — [University of Minnesota IT: Use proper lists](https://it.umn.edu/services-technologies/how-tos/digital-content-use-proper-lists)
- Working-memory capacity is about 3 to 5 chunks in more recent estimates. This is from a search-result summary — [NN/g: Chunking](https://www.nngroup.com/articles/chunking/)
- Users jump to bulleted and numbered lists when scanning — [NN/g: Text Scanning Patterns](https://www.nngroup.com/articles/text-scanning-patterns-eyetracking/)

### Inferences
- A delivery "How it works" could have 4 steps, for example: 1. Order online or by phone by [cutoff]. 2. Pick a delivery day (Tue–Thu). 3. We pack it cold. 4. Be home to receive it. Use `<ol>` markup, large numerals, a short bold step title, and one line of detail.
- Put the call to action ("Start your order") immediately after the last step, so the steps lead into the action.

### Gaps
- I found no 2018–2026 primary study specifically on the optimal number of steps in "how it works" sections.
- CTA placement: I found no primary source in this pass. The placement above is an inference from the scanning research.

## 5. Readability on dark (navy) backgrounds: contrast, font weight, line length

### Takeaway
Light-on-dark text is somewhat harder to read than dark-on-light for most people, especially at small sizes. On navy:
- Meet at least 4.5:1 contrast for body text, and aim for 7:1.
- Avoid thin or light font weights. Halation makes light text bloom, so use regular weight, not hairline or bold-heavy, with slightly looser tracking.
- Use ≥16px text and line-height of about 1.5.
- Keep lines to about 50–75 characters.

### Cited Findings
- WCAG 1.4.3 (AA) requires 4.5:1 for normal text and 3:1 for large text. Large text is ≥18pt (about 24px) or ≥14pt bold (about 18.5px). The ratios are thresholds, so 4.499 fails. 1.4.6 (AAA) requires 7:1. Thin or unusual fonts can render fainter than their color because of anti-aliasing, so W3C recommends thicker strokes or exceeding the minimum contrast — [W3C: Understanding SC 1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html)
- WCAG 1.4.8 (AAA) sets these limits, all because long, tight or justified text is hard to track:
  - Lines of 80 characters or fewer.
  - Line spacing of at least 1.5.
  - Paragraph spacing at least 1.5× the line spacing.
  - No justified text.
  — [W3C: Understanding SC 1.4.8](https://www.w3.org/WAI/WCAG22/Understanding/visual-presentation.html)
- Baymard recommends 50–75 characters per line. In its testing, users found long lines intimidating and skipped them, and lines over 100 characters cause fatigue. May 2022 — [Baymard: Line length readability](https://baymard.com/blog/line-length-readability)
- NN/g literature review (Feb 2020): light mode (positive polarity) generally gives better performance for normal-vision users. Piepenbrock et al. (2013) found the light-mode advantage grows as font size shrinks. Dobres et al. (2017) found no difference for glance reading by day, but light mode did better at night and for small text. Some users with cloudy ocular media (e.g., cataracts) read better in dark mode — [NN/g: Dark Mode vs. Light Mode](https://www.nngroup.com/articles/dark-mode/)
- Halation means light text on dark backgrounds looks bolder or bloated. Practitioners recommend a slightly lighter weight or grade and slightly looser letter-spacing, and avoiding ultra-thin strokes that "disappear". The evidence on effect size is mixed: Material's research found no significant gap at default grade. These are from search-result summaries — [Adobe Design: Keeping type consistent](https://adobe.design/ideas/keeping-type-consistent-in-changing-conditions); [CSS-Tricks](https://css-tricks.com/?p=306566); [Design Shack: Dark mode typography](https://designshack.net/articles/typography/dark-mode-typography); [Material: Readability research](https://material.io/blog/readability-research)

### Inferences
- On a navy page:
  - Body text should be off-white, such as #F2F2F2–#FFFFFF, which comfortably clears 7:1 against deep navy.
  - Avoid mid-grey secondary text below 4.5:1. Muted grey on navy is a common failure.
  - Keep accent colors such as gold or red for headings or large numerals, where the 3:1 limit applies, rather than small body text.
- Body size should be at least 16–18px, at weight 400, not 300, with line-height of about 1.5–1.6. Constrain the text column to about 60–70ch (`max-width: 65ch`).
- Because the light-mode advantage is largest for small text, the fine print is where a dark background hurts most. That's another reason not to put restrictions in small text. Consider a lighter panel (cream or white card) for the dense fee and rules block within the dark page.

### Gaps
- I found no study specific to navy backgrounds rather than black, nor a specific numeric weight or tracking adjustment for halation.

## 6. Mobile considerations (cross-cutting)

### Takeaway
On phones, the scanning and structure rules apply even more strongly. Use a single column, put the summary first, keep tables narrow enough to avoid horizontal scrolling, and make sure large decorative imagery doesn't push the key facts below the fold or get scrolled past as "ad-like".

### Cited Findings
- On mobile, large images or graphics can be mistaken for ads and scrolled past — [NN/g: Banner Blindness Revisited](https://www.nngroup.com/articles/banner-blindness-old-and-new-findings/)
- Mobile tables: the text must be legible without zooming, columns should be reduced to the essentials, and frozen labels and sticky headers help if scrolling is unavoidable — [NN/g: Mobile Tables](https://www.nngroup.com/articles/mobile-tables/)
- Reduce or split table data for small screens — [GOV.UK Design System: Table](https://design-system.service.gov.uk/components/table/)

### Inferences
- On phones, the summary (days, fee, area, cutoff) should be visible within the first screen, below a compact hero rather than a full-height one.
- Make the phone number a `tel:` link and keep the order CTA reachable, for example repeated after the steps and at the end.

### Gaps
- I found no 2018–2026 primary mobile-specific reading study beyond the NN/g sources above.
