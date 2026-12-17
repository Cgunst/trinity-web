# Maintaining Trinity’s public preview

This repository, Git history, and Pages preview are public. The preview is marked noindex; it is **not private**. Volunteers can give approved facts and photos to Cody without editing the site. Cody or a designated maintainer makes and verifies changes. Don’t put unpublished schedules, names/photos of members or children, any pantry/counseling client identifiers, or private facility/reference materials in this repo, even in a branch or a disabled item.

## Public events (Markdown; Google is approval-gated)

Send the maintainer the approved title, category, date, time and time zone, **actual** end if known, and public description. Include entrance or room details only if verified. The maintainer creates `src/content/events/<slug>.md` using the example below as a format reference, not as real event content:

```yaml
---
title: "Synthetic public event — documentation example only"
category: community
public: true
dateConfirmed: true
start: "2027-03-14T17:00:00-05:00"
end: "2027-03-14T19:00:00-05:00"
summary: "Approved public description goes here."
---
```

- Replace all example values with approved values before creating a real entry. Markdown defaults to Church; set `brand: tcc` explicitly for the Community Center. Categories: `worship`, `bible-study`, `community`, `market`, `groups`.
- Timed events require ISO date/time with an explicit offset or `Z` (Chicago generally `-06:00` in standard time and `-05:00` in daylight time). For an all-day event set `allDay: true` and quote civil dates (`"YYYY-MM-DD"`); the optional end is the first date **not** included. Omit unknown ends rather than inventing one.
- Sample events use `sample: true`, `dateConfirmed: false`, no `start`/`end`, and may have a clearly qualified `dateLabel`. Never use a sample as a real announcement. `public: false` suppresses site output; it is **not** permission to commit a real private item. Keep private event details outside the repo.
- Markdown stays active with or without Google. Static category links work without JavaScript. Calendar exports require a confirmed public date; the aggregate link/file appears only when there is a confirmed upcoming public occurrence.

## For the office

- Put **[TCC]** at the start of a Community Center event title so it appears on the Community Center events page. Leave it off church services, even if they’re held at the Community Center.
- If an event contains anything personal, open it in Google Calendar and set **Visibility** to **Private**. Keep rentals, funerals, and weddings on a **separate private calendar** instead of adding them to the public one.
- Give every service a start time, and set realistic end times. Don’t mark a service “All day” just because the time isn’t known yet. When you learn the time, update the calendar entry.

## Google Calendar (maintainer)

- To keep an event off the website and hide its details from the public calendar, open the event in Google Calendar and set Visibility to Private.
- The importer skips events with a blank title, a title that is exactly `Busy` (case-insensitive), or a `PRIVATE` or `CONFIDENTIAL` classification. No marker overrides this. Update or remove any independently published Markdown copy too; changing Google visibility cannot take down that copy when the feed is unavailable.
- Keep private rentals, names, phone numbers, private ceremonies and internal business on a **separate private calendar**. The raw Google calendar and web link are both public; this site cannot make Google entries private. Ask Cody to review the private survey and report `calendar approved` before setting up publication.
- The importer normally publishes only the title, dates/times, all-day flag and public location. A standalone `#public-details` in the title or description opts that description in. Use it only after reviewing the whole description. `#public` overrides a denylisted **title**, not private/confidential status or cancellations. Add `[TCC]` or `#tcc` to show a record on the Community Center side. Untagged Google events go to Church, even if their location is the Community Center. Keywords affect category filters only. Markers are case-insensitive, separated by spaces, and stripped from displayed text. The title denylist is editable in `src/data/site.json` under `calendar.denylist`.
- The calendar hides exact matches from `calendar.hideAllDayTitles` only when Google marks the event all-day. A timed holiday entry still appears. Date-only services and worship display **Time to be announced** and keep a date-only calendar download; add the verified time in Google Calendar when known. `calendar.locationAliases` standardizes matching address fragments for display without changing the event’s side. Each alias is `{ display, confirmed }`: until the office confirms an address, keep `confirmed: false` and `display` a bare venue name (no street number or city) — pages then append “(address being confirmed)” and ICS LOCATION stays the bare venue. `check-facts` enforces this. Duplicate imports with the same displayed title, start, and normalized location keep the lowest stable occurrence ID. Fix duplicates at the source.
- To enrich a Google series, add `googleUid: "the-exact-ICS-UID"` to one approved public Markdown event. Its public summary, confirmed room and confirmed entrance can enrich every occurrence. Do not commit private or unapproved content. Keep `dateConfirmed: false` and omit dates unless Markdown is intentionally an independent fallback. A separately confirmed Markdown event can still work when the feed has no matching occurrences, unless Google explicitly redacted that UID.
- **After approval only:** `Cgunst/trinity-web` → **Settings** → **Secrets and variables** → **Actions** → **Variables** → **New repository variable**. Name: `GCAL_ICS_URL`. Value: `https://calendar.google.com/calendar/ical/trinity.lutheran.hartford%40gmail.com/public/basic.ics`. Select **Add variable**. Do not use a secret. The maintainer then changes `GCAL_LIVE_APPROVED` in `.github/workflows/deploy.yml` to `true` in a separately authorized deploy. The same workflow handles nightly refresh. Roll back by setting the checked-in gate back to `false` and deploying. Never enable the gate for fixture verification.

## Photo handoff

1. Give Cody approved, consented building or event photos privately. Do not include photos of members, children, pantry/counseling clients, identifying material, or any evacuation maps/reference notes. Do not upload photos in GitHub’s web UI, including pull requests.
2. The maintainer sets `PHOTOS_INBOX` to a private directory outside the repository, then uses `npm run photos:import -- chapel.jpg chapel` (filename then slug). Use a new slug unless a replacement was specifically approved. Convert HEIC/HEIF to JPEG first and still pass the conversion through intake. Check the crop, orientation, color, alpha, and people/signage before staging. Leave originals outside the repo.
3. Supply meaningful alt text describing what the photo contributes to that page; never use template/placeholder text as actual alt. For existing landing slots, add approved plain-text alt in `src/assets/photos/<slug>.alt.txt`; for other slots, the maintainer connects the slug and alt to the slot and verifies the responsive rendered image. The pre-commit hook checks staged bytes, never changes them. Never bypass it or push a raw original for CI to clean. Metadata verification is not consent or approval, and an image can identify someone without EXIF.
4. The [image dependency assessment](docs/PHOTO-DEPENDENCIES.md) clears only Cody’s own approved, consented JPEG/PNG phone photos on the verified lockfile. No third-party inputs or raw HEIC/AVIF/SVG/TIFF. Reassess when dependencies, input scope or hosting change.

## Forms, tenants, rooms and content

- Five general slots (`visit-form`, `rental-form`, `contact-form`, `mailing-list-form`, `vendor-form`) support approved `https://formspree.io/f/<id>` endpoints. All remain off until the office approves the service, verifies destinations and approves the privacy/retention wording. No secrets or test messages in this repo. For general inquiries only; do not solicit sensitive material. The separate prayer slot is intentionally disabled even with a generic endpoint. A future pastor-only process requires explicit routing verification and approval by Pastor Gorte and Cody, never the general inbox.
- Only list groups that have explicitly agreed to the exact public details. Never publish their private data or any client info even if a listing is off. Before publishing room name, number, features, accessibility or posted limits, get specific on-site confirmation. See [floor-plan intake](docs/FLOORPLAN-HOWTO.md).
- Pending visitor information goes in `CONTENT-TODO.md` with an owner. Confirmed service times are wired through `src/components/ServiceTimes.astro`, not repeated as unaudited copy. Doctrine and liturgy must be pasted verbatim from Pastor Gorte’s writing/approval or shown as TODOs. Use `src/data/site.json` for shared contacts, preview and seasonal display settings; dates control banner display, not confirmation of an event. When JavaScript is available, a fresh page load also hides an out-of-window banner; an already-open or JS-disabled page may require a reload/new build.

## Local gate quickstart

```bash
npm ci
SITE_PREVIEW=false npm run check    # astro check
npm run facts                       # truthfulness gates (incl. banner/title/alias rules)
npm test                            # vitest suites
npm run exif                        # photo metadata check
SITE_PREVIEW=false npm run build && npm run links
npm run build && node scripts/check-links.mjs --dist dist --preview
# Browser gates (pa11y, print, Lighthouse) need a working Chromium:
#   CHROME_PATH     -> scripts/pa11y-config.mjs and Lighthouse
#   CHROMIUM_PATH   -> scripts/print-check.mjs and tests/*-browser.mjs (Playwright)
# On a fresh Debian 13 (trixie) container, install Chromium's system deps once:
#   apt-get install -y libcups2t64 libcairo2 libpango-1.0-0 libpangocairo-1.0-0 \
#     libnss3 libnspr4 libatk1.0-0 libatk-bridge2.0-0 libatspi2.0-0 \
#     libxcomposite1 libxdamage1 libxfixes3 libxrandr2 libgbm1 libxkbcommon0 \
#     libasound2 fonts-liberation fonts-dejavu-core
# (trixie has no plain libcups2 - use libcups2t64; the font packages are NOT
# optional: with zero system fonts Chromium crashes on any text page.)
# No Chrome/Chromium system package is installed here; CHROME_PATH points at
# Playwright's download: ~/.cache/ms-playwright/chromium-*/chrome-linux64/chrome.
# Node --test tests/map-browser.mjs
# tests/print-browser.mjs tests/landing-browser.mjs covers map/print/landing;
# `npx -y @lhci/cli@0.14.x autorun` runs the same mobile median-of-three gate as CI.
```

## Maintainer verification and publication

Run `npm run check`, `npm test`, `npm run facts`, `npm run exif`, and both production-mode (`SITE_PREVIEW=false`) and normal preview builds with link checking. `node scripts/check-links.mjs --dist dist --preview` additionally validates preview markup for the exact normal artifact. Follow Quality for pa11y, print and Lighthouse. Use [review checklist](docs/REVIEW-CHECKLIST.md) for human QA; high automated scores do not prove accessibility. Inspect outgoing changes and privacy before publishing. The Pages deploy runs only after quality checks and its own artifact verification. See [cutover](docs/CUTOVER.md) for future, separately approved steps; do not act on that checklist now.

### Homepage schedule check

Edit the schedule in `src/components/ServiceTimes.astro` only. At 390 × 844, check the initial view with notices open: the times, confirmation notice and visit buttons must clear the bottom bar. At 1440 pixels, keep the schedule in the Sunday section. Run `tests/landing-browser.mjs` against the served build after changing banners or header spacing.
