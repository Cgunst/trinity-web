# Content TODO tracker

Every `[[TODO]]` and `[[PHOTO]]` in the site, grouped by who must supply it. Update this file (and remove resolved items) as content arrives. Searchable source: `grep -rn "\[\[TODO\|\[\[PHOTO" src/ docs/`.

## Decisions needed from council (before Phase 4 review / cutover)

| # | Decision | Notes | Owner |
|---|---|---|---|
| 1 | Naming: "Huilsburg" vs "Hartford" across site, and the YouTube handle @TrinityHuilsburg — keep, change, or both-with-redirect | Plan §2 note; affects every page's name usage and the YouTube link | Council |
| 2 | Photo & consent policy: what we may photograph/publish; rules for minors; pantry/counseling areas off-limits | Needed before the photo walk produces real images | Council |
| 3 | Tenant directory approvals: which groups agree to be listed, with what contact info | Each tenant's permission required; currently all unlisted | Council / each tenant |
| 4 | Rental policy: what we may publish (rules, rates?), and who receives inquiry form messages | /community-center/rent/ shows an “Online form coming soon” notice (no live form until the office approves an endpoint) | Property Use Committee |
| 5 | Domain & Wix account ownership: who owns trinityhartfordwi.org registration and the Wix subscription, and who can authorize the Phase 5 cutover | Email (info@/mgorte@) must keep working — MX records checked before DNS changes (docs/CUTOVER.md) | Council / treasurer |
| 6 | Final website approval: who signs off before the noindex preview flips to the live site | Plan §10 question 1 | Council (+ Pastor for doctrinal pages) |

## Pastor Gorte (doctrinal/theological — Hermes is not allowed to write these)

- [ ] "What we believe" page copy (`src/content/pages/beliefs.md`)
- [ ] "What to expect in a Lutheran (WELS) service" explainer (`/worship/`)
- [ ] Lord's Supper practice note (FAQ on `/visit/`)
- [ ] "What to expect" first-visit description (`/visit/`)
- [ ] Kids/Sunday school details in FAQ (`/visit/`)
- [ ] Whether Saturday chapel service at TCC is still held, and times (`site.json`-adjacent copy, `/worship/`, chapel room)
- [ ] Pastor Gorte: confirm Sunday worship (8:00 &amp; 10:00 AM) and Bible class (9:00 &amp; 11:00 AM), plus who should attend and first-visit guidance. These times come from Trinity’s current official website (`https://www.trinityhartfordwi.org/`), as supplied by Cody. The shared service-times block labels them “From our current website — being confirmed”; they are not calendar entries or structured data.
- [ ] Current Bible study topics and groups (`/connect/`)
- [ ] Pastor bio rewrite (keep facts, add start year) (`/about/pastor/`)
- [ ] Pastor welcome text/video for homepage
- [ ] Chapel room use/schedule statement

## Church office

- [ ] Pastor / office: the Google Calendar lists the Community Center at **6409 Co Rd P, Mayville, WI 53050** and **10:00 AM Sunday worship** there. Confirm both with the office before listing them as verified venue or service-time information. Keep the existing `[[TODO: confirm TCC address / same campus?]]` and do not assign service-time locations until verified.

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

- [ ] At cutover: set up redirects for the old Wix URLs (`/calender`, `/services`, `/new-meet-our-pastor`, `/about-us`, `/trinity-community-center`) — see docs/CUTOVER.md. (Relocated here from the 404 page on 2026-12-12 so visitors don't see a developer note; the 404 keeps visitor-facing copy only.)
- [ ] Floor plan source (school drawings / fire-evacuation maps / trace from photos) → replace placeholder SVG
- [ ] Confirm TCC street address (same campus as church?) (site.json, `/community-center/`, JSON-LD)
- [ ] Logo vector files + brand colors → re-derive design token palette (noted in tokens.css)
- [ ] Live-stream video ID or preferred YouTube embed method (site.json, `/worship/watch/`)
- [ ] Approve Formspree and verify recipients and privacy policy for the five general form slots before enabling any. Keep the separate prayer slot disabled until Pastor Gorte and Cody verify an approved pastor-only flow; no general inbox fallback.
- [x] Public Google Calendar feed approved and enabled for the preview.
- [ ] Continue reviewing the public source for entries that should be private. Keep private events on a separate calendar; see [calendar maintenance](MAINTAINING.md#google-calendar-maintainer).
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

### Landing and cross-link photo slots

- [ ] `/`: [[PHOTO: Church exterior (`church-exterior`)]]; [[PHOTO: Sanctuary (`sanctuary`)]]; [[PHOTO: Worship (`worship-gathering`, consent rules apply)]]; [[PHOTO: Bible class (`bible-class`)]]; [[PHOTO: Fellowship (`fellowship`)]]; [[PHOTO: Historic church (`church-history`)]]; [[PHOTO: Pastor welcome (`pastor-gorte`)]]; [[PHOTO: Approved worship video thumbnail (`worship-thumbnail`)]]
- [ ] `/community-center/`: [[PHOTO: Center exterior (`tcc-exterior`)]]; [[PHOTO: Community room (`community-room`)]]; [[PHOTO: Gym (`gym`)]]; [[PHOTO: Farmers market (`farmers-market`)]]; [[PHOTO: Kitchen/setup (`kitchen`)]]. Exterior slots are repeated in the opposite landing's cross-link section. Approve photo + alt once per slug; use no pantry/counseling or private rental identifying photos.

## Copy needing approval ([[TODO: approve copy]])

Suggested wording invented during prototyping — edit or approve as-is. None of it is doctrine;
it's friendly-voice marketing copy that should get a human sign-off.

| Where | Copy | Approver |
|---|---|---|
| `/` hero | “Worship, learn, and gather with us in Hartford.” | Pastor / council |
| `/` pillar band | “Worship · Learn · Gather · Serve” | Pastor / council |
| `/` other-home section | “The Community Center is a gathering place for the Town of Herman and the Hartford area. Explore its rooms, rentals, and events.” | Committee |
| `/` closing band | “Join us Sunday” | Pastor |
| `/community-center/` hero | “A gathering place for the Town of Herman and the Hartford area.” (existing plan wording, new hero placement) | Committee |
| `/community-center/` pillar band | “Gather · Celebrate · Learn · Serve the community” | Committee |
| `/community-center/` other-home section | “Trinity Ev. Lutheran Church (WELS) hosts the Community Center. Visit the church website for worship times and first-visit information.” | Pastor / committee |
| `/community-center/` closing band | “Plan your event here” | Committee |
| From Trinity box (all TCC pages) | "...you're always welcome here, whatever brings you. If you're ever curious, you're equally welcome to worship with us..." | Pastor |
| Community Room Dedication | "This is a perfect day to see the building for the first time. Everyone from the Town of Herman and Hartford area is invited." | Pastor / committee |
| Farmers market events | "While you're here, see what else happens at the community center — you're always welcome at worship with us, too." | Pastor |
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

## Calendar follow-up

- Church samples for Christmas Eve, Christmas Day, Advent midweek, Sunday Bible study, and Lent midweek are retired (`public: false`). Google Calendar is the source for these listings; the reviewed feed showed Christmas Eve/Day and Bible Class, but no Advent or Lent midweek occurrences in the review window. Add those in Google once confirmed; do not restore sample dates.
- [ ] Confirm the Trinity Annual Meeting. Its Markdown sample remains because the reviewed feed had no matching announcement. Move private/internal business to a separate private calendar.
- [ ] Replace the 4-H, Town Board, farmers market, and Community Room Dedication samples only when confirmed public entries exist. For Google entries intended for the Community Center events page, put `[TCC]` in the event title. The dedication date remains `[[TODO: date]]`.
