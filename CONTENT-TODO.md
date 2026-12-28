# Content TODO tracker

Track missing information by owner, including `[[TODO]]` and `[[PHOTO]]` markers in the source. Check this list even if there is no marker on the public page. Removing an editorial note is not approval of the missing fact.

## Decisions before review or cutover

These are suggested routes for discussion, pending Cody’s confirmation. The congregation’s voters and elders retain final authority over teaching and property. A suggestion is not approval.

| # | Question | What to check | Suggested route |
|---|---|---|---|
| 1 | Use Huilsburg, Hartford, or both? | Include the existing YouTube handle and any proposed redirects. | suggested: council |
| 2 | Which photos may appear? | Confirm consent and the policy on minors. Keep pantry and counseling areas private. | suggested: elders/voters |
| 3 | Who wants a directory listing? | Each group must explicitly agree to its public details. All are currently unlisted. | suggested: council |
| 4 | Which rental terms may be published, and who handles inquiries? | Ask the Property Use Committee. Current links open an unsent draft, not a reservation or live form. | suggested: elders/voters |
| 5 | Who owns the domain and Wix account? | Verify authority with the treasurer. Preserve mail service. See [cutover](docs/CUTOVER.md); no launch is authorized here. | suggested: council |
| 6 | Who signs off before removing the preview notice? | Identify the reviewers and record the pastor’s approval of doctrinal text. | suggested: elders/voters |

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

- [ ] Check the office number on a printed visit sheet, a single event, the full calendar and the market page with its buttons hidden. Compare times and venues to the current office schedule before distributing copies. A printed snapshot cannot reflect later changes.
- [ ] Follow **Worship times and locations** from the Center homepage and calendar. Compare the meeting place for each service with the office schedule, including any changes of building.

- [ ] Pastor / office: verify which building hosts **each service on each date**, including holiday and combined services. The feed shows different venues for the same hour on different Sundays. Do not assign one recurring time to the Center or use its unverified street address for directions. Keep `[[TODO: confirm TCC address / same campus?]]` open.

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
- [ ] Record the website review process. The pastor supplies or approves doctrinal wording; the voters and elders retain final authority.

## Treasurer / finance

- [ ] Online giving provider + link (`/give/`)

## Property Use Committee

- [ ] Rental policy, rates, insurance requirements, approval process, response time (`/community-center/rent/`)
- [ ] Kitchen use policy
- [ ] Room numbers, public room names, features and posted capacities (all rooms)
- [ ] Verify each room’s accessibility and approaches on site. Keep `accessible` absent while `accessibleConfirmed` is false. The map list is not a route guide.

## Cody (volunteer IT/AV)

- [ ] Try the new date return, print control and footer link on a real phone and with a screen reader. Check the office printer’s Letter margins and make sure the type is readable. Follow the [visitor walkthrough](docs/REVIEW-CHECKLIST.md).
- [ ] Check both homepages on a desktop with text enlarged to 200%. Confirm that keyboard focus stays visible as the navigation wraps.

- [ ] At cutover: set up redirects for the old Wix URLs (`/calender`, `/services`, `/new-meet-our-pastor`, `/about-us`, `/trinity-community-center`) — see docs/CUTOVER.md. (Relocated here from the 404 page on 2026-12-12 so visitors don't see a developer note; the 404 keeps visitor-facing copy only.)
- [ ] Review an optional, public-only schematic following [floor plan intake](docs/FLOORPLAN-HOWTO.md). Private drawings, pictures and evacuation materials stay outside this repository.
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
- [ ] [[PHOTO: Photos of each room]] (great room, community room, cafeteria, kitchen, gym, chapel, meeting rooms, playground; keep the private shot list outside the repository)
- [ ] [[PHOTO: Photo of the farmers market, with vendor consent]] (/community-center/market/)
- [ ] [[PHOTO: Photo from a previous community event, with consent]] (optional future use, not an active slot)

### Optional homepage photo slots

- [ ] `/`: [[PHOTO: Church exterior (`church-exterior`)]]; [[PHOTO: Sanctuary (`sanctuary`)]]; [[PHOTO: Worship (`worship-gathering`, consent rules apply)]]; [[PHOTO: Bible class (`bible-class`)]]; [[PHOTO: Fellowship (`fellowship`)]]; [[PHOTO: Historic church (`church-history`)]]; [[PHOTO: Pastor welcome (`pastor-gorte`)]]
- [ ] `/community-center/`: [[PHOTO: Center exterior (`tcc-exterior`)]]; [[PHOTO: Community room (`community-room`)]]; [[PHOTO: Gym (`gym`)]]; [[PHOTO: Farmers market (`farmers-market`)]]; [[PHOTO: Kitchen/setup (`kitchen`)]]. The five panes use original artwork while photos are absent. Check the crop and approve the alternative text for each use. No identifying images of pantry visitors, counseling clients or private renters.

## Copy needing approval ([[TODO: approve copy]])

The earlier slogans and sample invitations below are **not** approved. They are retained as editing history, not instructions to put them back. The preview now uses task labels instead. Check practical claims and obtain sign-off before adding any suggested wording. Pastor-owned topics stay with the pastor regardless of the table.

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

- [ ] Office: verify the times **and meeting places** on the public calendar for each service, including services held at the Center. Check holiday entries with no start time. Review the dated lists on Plan a Visit and Worship alongside the regular schedule. Do not infer an address from the calendar name. Try a later date with a different venue or a combined service. A missing entry is not proof of cancellation.
- [ ] Office: check entries marked **Location not listed**, especially Bible classes. Add only verified public venues to the source calendar. A missing venue is not permission to publish a private address.

- Church samples for Christmas Eve, Christmas Day, Advent midweek, Sunday Bible study, and Lent midweek are retired (`public: false`). Google Calendar is the source for these listings; the reviewed feed showed Christmas Eve/Day and Bible Class, but no Advent or Lent midweek occurrences in the review window. Add those in Google once confirmed; do not restore sample dates.
- [ ] Office: check the dated “Annual Meeting” entry in the public calendar, including who should see it. The older “Trinity Annual Meeting” example is a bookmark only, not another listing. Do not assume titles identify the same event. Keep private business off the public calendar.
- [ ] The two old group meeting links are neutral examples, not announcements. Get permission for the exact public details from each group before adding a listing or announcement. Keep these bookmarks generic. Replace the market and Community Room Dedication samples only when confirmed public entries exist. For Google entries intended for the Community Center events page, put `[TCC]` in the event title. The dedication date remains `[[TODO: date]]`. The banner links to that tentative detail page, not a confirmed calendar entry.
