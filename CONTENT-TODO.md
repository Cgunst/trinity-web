# Content TODO tracker

Every `[[TODO]]` and `[[PHOTO]]` in the site, grouped by who must supply it. Update this file (and remove resolved items) as content arrives. Searchable source: `grep -rn "\[\[TODO\|\[\[PHOTO" src/ docs/`.

## Pastor Gorte (doctrinal/theological — Hermes is not allowed to write these)

- [ ] "What we believe" page copy (`src/content/pages/beliefs.md`)
- [ ] "What to expect in a Lutheran (WELS) service" explainer (`/worship/`)
- [ ] Lord's Supper practice note (FAQ on `/visit/`)
- [ ] "What to expect" first-visit description (`/visit/`)
- [ ] Kids/Sunday school details in FAQ (`/visit/`)
- [ ] Whether Saturday chapel service at TCC is still held, and times (`site.json`-adjacent copy, `/worship/`, chapel room)
- [ ] Confirm 9:00 & 11:00 AM Bible class times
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
- [ ] Form service choice (Formspree/Basin/etc.) → replace `[[TODO: form endpoint]]` in all 6 forms
- [ ] Add event endpoint wiring when chosen
- [ ] Season banner final wording/link (site.json)

## Each tenant (permission)

- [ ] Town of Herman Board — listing permission + meeting schedule
- [ ] Herman Hornets 4-H — listing permission + schedule
- [ ] Counseling practice — whether to be listed at all (name/contact/website only if opted in); never client info
- [ ] Power Graphics — what they do on site + permission
- [ ] Gradient Securities — what they do on site + permission
- [ ] Community pantry — permission + hours/process

## Photos (all need consent; no children without guardian consent; never pantry/counseling clients)

- [ ] [[PHOTO: Exterior photo of Trinity church showing the main entrance and parking]] (homepage)
- [ ] [[PHOTO: Photo of Pastor Michael Gorte]] (homepage, /about/pastor/)
- [ ] [[PHOTO: Interior photo of the sanctuary]] (/worship/)
- [ ] [[PHOTO: Historic photo of Trinity church]] (/about/)
- [ ] [[PHOTO: Exterior photo of Trinity Community Center main entrance]] (/community-center/)
- [ ] [[PHOTO: Photos of each room]] (great room, community room, cafeteria, kitchen, gym, chapel, meeting rooms, playground — shot list in spaces pages)
- [ ] [[PHOTO: Photo of the farmers market, with vendor consent]] (/community-center/market/)
- [ ] [[PHOTO: Photo from a previous community event, with consent]] (event detail template)

## Sample events to replace with the real calendar (Dec 2026 – Mar/Easter 2027)

- [ ] All events in `src/content/events/` are marked **sample** — replace/confirm with the office calendar, including the Community Room Dedication date ([[TODO: date]], mid-Jan 2027) and recurring farmers market dates
