# Content TODO tracker

Every `[[TODO]]` and `[[PHOTO]]` in the site, grouped by who must supply it. Update this file (and remove resolved items) as content arrives. Searchable source: `grep -rn "\[\[TODO\|\[\[PHOTO" src/ docs/`.

## Decisions needed from council (before Phase 4 review / cutover)

| # | Decision | Notes | Owner |
|---|---|---|---|
| 1 | Naming: "Huilsburg" vs "Hartford" across site, and the YouTube handle @TrinityHuilsburg — keep, change, or both-with-redirect | Plan §2 note; affects every page's name usage and the YouTube link | Council |
| 2 | Photo & consent policy: what we may photograph/publish; rules for minors; pantry/counseling areas off-limits | Needed before the photo walk produces real images | Council |
| 3 | Tenant directory approvals: which groups agree to be listed, with what contact info | Each tenant's permission required; currently all unlisted | Council / each tenant |
| 4 | Rental policy: what we may publish (rules, rates?), and who receives inquiry form messages | /community-center/rent/ shows the form; endpoint pending too | Property Use Committee |
| 5 | Domain & Wix account ownership: who owns trinityhartfordwi.org registration and the Wix subscription, and who can authorize the Phase 5 cutover | Email (info@/mgorte@) must keep working — MX records checked before DNS changes (docs/CUTOVER.md) | Council / treasurer |
| 6 | Final website approval: who signs off before the noindex preview flips to the live site | Plan §10 question 1 | Council (+ Pastor for doctrinal pages) |

## Pastor Gorte (doctrinal/theological — Hermes is not allowed to write these)

- [ ] "What we believe" page copy (`src/content/pages/beliefs.md`)
- [ ] "What to expect in a Lutheran (WELS) service" explainer (`/worship/`)
- [ ] Lord's Supper practice note (FAQ on `/visit/`)
- [ ] "What to expect" first-visit description (`/visit/`)
- [ ] Kids/Sunday school details in FAQ (`/visit/`)
- [ ] Whether Saturday chapel service at TCC is still held, and times (`site.json`-adjacent copy, `/worship/`, chapel room)
- [ ] Pastor Gorte: confirm Sunday worship (8:00 &amp; 10:00 AM) and Bible class (9:00 &amp; 11:00 AM), plus who should attend and first-visit guidance. These times come from Trinity’s current official website (`https://www.trinityhartfordwi.org/`), as supplied by Cody. The shared service-times block labels them as being confirmed; they are not calendar entries or structured data.
- [ ] Current Bible study topics and groups (`/connect/`)
- [ ] Pastor bio rewrite (keep facts, add start year) (`/about/pastor/`)
- [ ] Pastor welcome text/video for homepage
- [ ] Chapel room use/schedule statement

## Church office

- [ ] Confirm Christmas Eve/Day service times
- [ ] Confirm Advent/Lent midweek service schedule
- [ ] Confirm annual meeting date
- [ ] Office hours (`/contact/`)
- [ ] Confirm nursery/parents' space availability (`/visit/`)
- [ ] Confirm building accessibility details (entrances, restrooms, hearing assist) (`/visit/`)
- [ ] Pantry hours, stocking, most-needed items, donation process
- [ ] Farmers market season dates, hours, vendor list
- [ ] 4-H meeting schedule; Town of Herman Board meeting dates
- [ ] Guest Wi-Fi terms text (mirror of captive portal) (`src/content/pages/wifi-terms.md`)
- [ ] Approve privacy/photo policy text (`src/content/pages/privacy.md`)
- [ ] Website approval workflow (council/elders/committee) — final theological say = Pastor

## Treasurer / finance

- [ ] Online giving provider + link (`/give/`)

## Property Use Committee

- [ ] Rental policy, rates, insurance requirements, approval process, response time (`/community-center/rent/`)
- [ ] Kitchen use policy
- [ ] Room numbers and confirmed capacities (all rooms)

## Cody (volunteer IT/AV)

- [ ] Floor plan source (school drawings / fire-evacuation maps / trace from photos) → replace placeholder SVG
- [ ] Confirm TCC street address (same campus as church?) (site.json, `/community-center/`, JSON-LD)
- [ ] Logo vector files + brand colors → re-derive design token palette (noted in tokens.css)
- [ ] Live-stream video ID or preferred YouTube embed method (site.json, `/worship/watch/`)
- [ ] Approve Formspree and verify recipients and privacy policy for the five general form slots before enabling any. Keep the separate prayer slot disabled until Pastor Gorte and Cody verify an approved pastor-only flow; no general inbox fallback.
- [ ] Keep Markdown as the published calendar source; separately approve any future provider and integration test plan.
- [ ] Season banner final wording/link (site.json)

## Each tenant (permission)

- [ ] Town of Herman Board — listing permission + meeting schedule
- [ ] Herman Hornets 4-H — listing permission + schedule
- [ ] Counseling practice — whether to be listed at all (name/contact/website only if opted in); never client info
- [ ] Power Graphics — what they do on site + permission
- [ ] Gradient Securities — what they do on site + permission
- [ ] Community pantry — permission + hours/process

## Photos (publish only approved, consented assets; no member or child names/photos, no pantry or counseling client identifiers)

- [ ] [[PHOTO: Exterior photo of Trinity church showing the main entrance and parking]] (homepage)
- [ ] [[PHOTO: Photo of Pastor Michael Gorte]] (homepage, /about/pastor/)
- [ ] [[PHOTO: Interior photo of the sanctuary]] (/worship/)
- [ ] [[PHOTO: Historic photo of Trinity church]] (/about/)
- [ ] [[PHOTO: Exterior photo of Trinity Community Center main entrance]] (/community-center/)
- [ ] [[PHOTO: Photos of each room]] (great room, community room, cafeteria, kitchen, gym, chapel, meeting rooms, playground — shot list in spaces pages)
- [ ] [[PHOTO: Photo of the farmers market, with vendor consent]] (/community-center/market/)
- [ ] [[PHOTO: Photo from a previous community event, with consent]] (event detail template)

## Copy needing approval ([[TODO: approve copy]])

Suggested wording invented during prototyping — edit or approve as-is. None of it is doctrine;
it's friendly-voice marketing copy that should get a human sign-off.

| Where | Copy | Approver |
|---|---|---|
| Homepage hero | "Two doors, one place." | Pastor / council |
| Homepage hero | "on this corner since May 23, 1852" (phrasing) | Pastor / council |
| Homepage church card | "Warm welcome, plain answers, kids welcome." | Pastor |
| Homepage TCC card | "a new community room for 2027" (phrasing) | Committee |
| From Trinity box (all TCC pages) | "...you're always welcome here, whatever brings you. If you're ever curious, you're equally welcome to worship with us..." | Pastor |
| Advent midweek event | "You're always welcome to join us for worship — no membership needed, just come as you are." | Pastor |
| Christmas Eve event | "Christmas Eve is a wonderful first service to visit — come a few minutes early and we'll help you find a seat." | Pastor |
| Community Room Dedication | "This is a perfect day to see the building for the first time. Everyone from the Town of Herman and Hartford area is invited." | Pastor / committee |
| Farmers market events | "While you're here, see what else happens at the community center — you're always welcome at worship with us, too." | Pastor |
| Bible study event | "Bible study is open to everyone, whether you've read the Bible or never opened it." | Pastor |
| Site meta description | Homepage `<meta>` description wording | Office |
| Visit FAQ | "You won't be singled out, asked to stand, or asked to give." | Pastor |
| Visit FAQ | "You'll see everything from jeans to dresses." | Pastor |
| Visit FAQ | "About an hour." (service length phrasing) | Pastor |
| Visit FAQ | "Yes — wiggles and all." (kids welcome phrasing) | Pastor |
| Give page | "Offering plates are passed during worship…" | Pastor / treasurer |
| Pantry page | "no questions asked" phrasing | Office / committee |
| Visit page | Which entrance/door visitors should use (replaced invented "main road-facing entrance") | Cody / office |
| Visit page | Parking location (replaced invented "lot off County Rd S") | Cody / office |
| Rooms | Real room names (former Meeting Room A/B and others) | Committee |
| Rooms | Capacities — only from posted occupancy limits (all invented numbers removed) | Committee |
| Rooms | Room features lists (all invented lists removed) | Committee |
| Events | Verify building, door, parking, time and description for each approved public event | Office |
| Worship/visit | Confirm normal service order, service details and approval of liturgical wording | Pastor |
| Pantry, market, rental, Wi-Fi | Confirm eligibility, location, hours, process, and approved policy text on each page | Office / committee / Cody |

Note: "A gathering place for the Town of Herman and the Hartford area" (TCC pages) comes from
docs/PLAN.md §6.6 and is not treated as invented.

## Sample events to replace with the real calendar (Dec 2026 – Mar/Easter 2027)

- [ ] All events in `src/content/events/` are marked **sample** — replace/confirm with the office calendar, including the Community Room Dedication date ([[TODO: date]], mid-Jan 2027) and recurring farmers market dates
