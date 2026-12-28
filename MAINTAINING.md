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
- When replacing an old example with actual calendar announcements, use `samplePageOnly: true` only if a **public** sample bookmark must keep working. It still builds a page with the sample warning, but stays out of lists. It is not private. The flag requires an undated sample with no `googleUid`; remove it before linking or confirming an entry. Never suppress a real meeting by matching titles.
- A group can be absent from the directory and still be named in a calendar entry, including its title and description. Keep both retired group examples neutral and off the agenda. Check permission for calendar announcements separately, including imported descriptions. The old paths still exist, and their slugs remain in the sitemap.
- Markdown stays active with or without Google. Static category links work without JavaScript. Calendar exports require a confirmed public date; the aggregate link/file appears only when there is a confirmed upcoming public occurrence.

## For the office

- Put **[TCC]** at the start of a Community Center event title so it appears on the Community Center events page. Leave it off church services, even if they’re held at the Community Center.
- If an event contains anything personal, open it in Google Calendar and set **Visibility** to **Private**. Keep rentals, funerals, and weddings on a **separate private calendar** instead of adding them to the public one.
- Give every service a start time, and set realistic end times. Don’t mark a service “All day” just because the time isn’t known yet. When you learn the time, update the calendar entry.

## Google Calendar (maintainer)

- To keep an event off the website and hide its details from the public calendar, open the event in Google Calendar and set Visibility to Private.
- The importer skips events with a blank title, a title that is exactly `Busy` (case-insensitive), or a `PRIVATE` or `CONFIDENTIAL` classification. No marker overrides this. Update or remove any independently published Markdown copy too; changing Google visibility cannot take down that copy when the feed is unavailable.
- Keep private rentals, names, phone numbers, private ceremonies and internal business on a **separate private calendar**. The raw Google calendar and web link are both public; this site cannot make Google entries private.
- The importer normally publishes only the title, dates/times, all-day flag and public location. A standalone `#public-details` in the title or description opts that description in. Use it only after reviewing the whole description. `#public` overrides a denylisted **title**, not private/confidential status or cancellations. Add `[TCC]` or `#tcc` to show a record on the Community Center side. Untagged Google events go to Church, even if their location is the Community Center. Keywords affect category filters only. Markers are case-insensitive, separated by spaces, and stripped from displayed text. The title denylist is editable in `src/data/site.json` under `calendar.denylist`.
- The calendar hides exact matches from `calendar.hideAllDayTitles` only when Google marks the event all-day. A timed holiday entry still appears. Date-only services and worship display **Time to be announced** and keep a date-only calendar download; add the verified time in Google Calendar when known. `calendar.locationAliases` standardizes matching address fragments for display without changing the event’s side. Each alias is `{ display, confirmed }`: until the office confirms an address, keep `confirmed: false` and `display` a bare venue name (no street number or city) — pages then append “(address being confirmed)” and ICS LOCATION stays the bare venue. `check-facts` enforces this. Duplicate imports with the same displayed title, start, and normalized location keep the lowest stable occurrence ID. Fix duplicates at the source.
- To enrich a Google series, add `googleUid: "the-exact-ICS-UID"` to one approved public Markdown event. Its public summary, confirmed room and confirmed entrance can enrich every occurrence. Do not commit private or unapproved content. Keep `dateConfirmed: false` and omit dates unless Markdown is intentionally an independent fallback. A separately confirmed Markdown event can still work when the feed has no matching occurrences, unless Google explicitly redacted that UID.
- The public preview already has approval for its current calendar. The deploy workflow has `GCAL_LIVE_APPROVED` set to `true` and checks the `GCAL_ICS_URL` repository variable against `calendar.icsUrl` in `src/data/site.json`. This is a public source, never a private calendar link. Keep live import off in fixture tests. For an authorized rollback, set the checked-in gate to `false`, deploy and verify the Markdown-only result. A replacement source needs a fresh privacy review and approval before use.

## Photo handoff

1. Give Cody approved, consented building or event photos privately. Do not include photos of members, children, pantry/counseling clients, identifying material, or any evacuation maps/reference notes. Do not upload photos in GitHub’s web UI, including pull requests.
2. The maintainer sets `PHOTOS_INBOX` to a private directory outside the repository, then uses `npm run photos:import -- chapel.jpg chapel` (filename then slug). Use a new slug unless a replacement was specifically approved. Convert HEIC/HEIF to JPEG first and still pass the conversion through intake. Check the crop, orientation, color, alpha, and people/signage before staging. Leave originals outside the repo.
3. Supply meaningful alt text describing what the photo contributes to that page; never use template/placeholder text as actual alt. For existing landing slots, add approved plain-text alt in `src/assets/photos/<slug>.alt.txt`; for other slots, the maintainer connects the slug and alt to the slot and verifies the responsive rendered image. The pre-commit hook checks staged bytes, never changes them. Never bypass it or push a raw original for CI to clean. Metadata verification is not consent or approval, and an image can identify someone without EXIF.
4. The [image dependency assessment](docs/PHOTO-DEPENDENCIES.md) clears only Cody’s own approved, consented JPEG/PNG phone photos on the verified lockfile. No third-party inputs or raw HEIC/AVIF/SVG/TIFF. Reassess when dependencies, input scope or hosting change.

## Forms, tenants, rooms and content

- Five general slots (`visit-form`, `rental-form`, `contact-form`, `mailing-list-form`, `vendor-form`) support approved `https://formspree.io/f/<id>` endpoints. All remain off until the office approves the service, verifies destinations and approves the privacy/retention wording. No secrets or test messages in this repo. For general inquiries only; do not solicit sensitive material. The separate prayer slot is intentionally disabled even with a generic endpoint. A future pastor-only process requires explicit routing verification and approval by Pastor Gorte and Cody, never the general inbox.
- Only list groups that have explicitly agreed to the exact public details. Never publish their private data or any client info even if a listing is off. Before publishing room name, number, features, accessibility or posted limits, get specific on-site confirmation. See [floor-plan intake](docs/FLOORPLAN-HOWTO.md).
- Pending visitor information goes in `CONTENT-TODO.md` with an owner. Keep the schedule and its confirmation notice together in `src/components/ServiceTimes.astro`. Doctrine and liturgy require Pastor Gorte’s verbatim text or approval. Keep pending requests in the tracker and source comments, not on the public page. Use `src/data/site.json` for shared contacts, preview and seasonal display settings; dates control banner display, not confirmation of an event. When JavaScript is available, a fresh page load also hides an out-of-window banner; an already-open or JS-disabled page may require a reload/new build.

### Visitor tools

- Keep the office number, phone link and public email together in `src/data/site.json`. After a change, check both contact pages, both handouts, the footer and `trinity-office.vcf`. The file contains only an office label, organization, phone number and work email. Keep addresses and personal inboxes out of the card. Check the saved file on a phone before release.
- `src/lib/rental.ts` prepares a `mailto:` draft for the office. The rental page starts with a blank inquiry. Room pages and the enhanced map use the listed room name. The name must come from the public listing, never from the query string. Leave `forms` unchanged unless the separate approvals above are complete. Never submit a test to the office during a walkthrough.
- Keep `accessible` absent and `accessibleConfirmed: false` until a specific on-site review. To record a verified yes **or** no, set both `accessible` to the checked boolean and `accessibleConfirmed: true`. These data fields do not publish route instructions. Confirm directions separately and keep the Center address out of church contact exports.
- The homepages show upcoming confirmed dates on their own side only. Month links follow the Central date headings after filtering. They appear only when there is more than one destination, including the undated group. Confirm the sample notice and lack of downloadable dates on the dedication page. Retire the banner or update its link before removing that listing.
- `ServiceFinder.astro` links to **Where to meet** before the church map. Its shorter **Worship times and locations** link appears on the Center homepage and both general Center calendar routes, not category filters. Keep the two calendars separate.
- `ServiceLocations.astro` shows all upcoming church worship entries on the first two listed dates, grouped in Central time. Compare the venues for each service, especially on days with more than one. Check both `/visit/` and `/worship/` with and without an approved feed. The general Sunday schedule does not supply event locations or override the calendar.
- A dated event with neither a public venue nor a confirmed room name shows **Location not listed**. The detail page gives the office number. Correct the public calendar entry, not the page footer. If the importer withheld a location, check that it is suitable for publication before replacing it. Do not restore a private value or use the site address by default.
- **Find a later service date** only appears when further dates are listed. Its links jump to the chosen Central day in the church Worship calendar. Test a moved service, a date with more than one venue, and the empty list with scripts off. Do not derive a time or venue from another week.
- Test **Save** with a keyboard, with scripts off and on a phone. A single date downloads a separate `.ics` file. A date-only service saves as an all-day entry until a time is supplied. For the full feed, the download is a snapshot of both calendars. To receive updates, use your calendar application’s subscription option with the public feed link. Never send private event data to a calendar service.
- Pending photos are omitted or replaced by window artwork. See [design notes](docs/DESIGN.md). Include the `.alt.txt` file when a component does not supply approved alternative text. Test the narrow crop on each page using that slug. Do not publish copy from the tracker as a substitute for a photo.

### Keeping a place on the calendar

Open a listing in the last month and use **Back to events on this date**. The event’s own calendar should open on its start day, with that date highlighted. This leads to the full day, not a category filter. Use the browser’s Back command to return to a filtered list. An old bookmark to an ended or undated event must still have a working calendar link, without a date fragment.

`isListedDate` uses the same build time for the agenda, the return link and the printable plan. A static page does not change when a meeting ends. Rebuild after a schedule correction. Do not use the browser’s local date to reclassify events.

### Checking printouts

Open a dated listing and choose **Print this event**. If the button is unavailable, use the browser’s Print command. On Letter paper, check the actual time, venue or missing-location note, office number and writing space. Do not add a default street address. Compare the print preview with the original event after a change. Long descriptions can take more than one sheet.

Check the whole calendar separately. Each date should stay with its listings when they fit. The phone number and any preview warning must survive even when the footer and buttons do not. Check the market and rental pages for a readable office email. Keep the type at least 12 points. Check both one-page visit handouts with scripts off.

Use `officePhoneLink` from `src/lib/site.ts` only for links that display `SITE.phone`. A link labeled only “Call” or a different phone number must not hide the printed office number. Check pages with and without an action row in print preview.

## Type and layout stability

`src/styles/fonts.css` uses the installed Fontsource files. Keep one rule per weight, style and language subset. When updating Fontsource, check the file names and `unicode-range` values against the corresponding `400.css`, `400-italic.css` and `700.css` files. Do not import those stock sheets in addition: their late swaps can move a button under a visitor's finger. Preload the main Latin faces in `BaseLayout.astro` and the italic heading only where it appears. The browser tests delay the real files one by one and check the room list and worship actions after first paint. Leave the paragraph in charge of row height in the Sunday schedule. Recheck mixed regular and bold text on a phone if changing either font.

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
# With the production-mode build served as in .github/workflows/quality.yml:
# node scripts/print-check.mjs
# node --test --test-concurrency=1 tests/map-browser.mjs tests/print-browser.mjs tests/landing-browser.mjs
# Stop the local server before Lighthouse. The optional synthetic trace check is separate.
# `npx -y @lhci/cli@0.14.x autorun` runs the same mobile median-of-three gate as CI.
```

## Maintainer verification and publication

Run `npm run check`, `npm test`, `npm run facts`, `npm run exif`, and both production-mode (`SITE_PREVIEW=false`) and normal preview builds with link checking. `node scripts/check-links.mjs --dist dist --preview` additionally validates preview markup for the exact normal artifact. Follow Quality for pa11y, print and Lighthouse. Use [review checklist](docs/REVIEW-CHECKLIST.md) for human QA; high automated scores do not prove accessibility. Inspect outgoing changes and privacy before publishing. The Pages deploy runs only after quality checks and its own artifact verification. See [cutover](docs/CUTOVER.md) for future, separately approved steps; do not act on that checklist now.

### Homepage schedule check

Edit the schedule in `src/components/ServiceTimes.astro` only. At 390 × 844, check the initial view with notices open: the times, confirmation notice and visit buttons must clear the bottom bar. At 1440 pixels, the same schedule appears once in the hero beside the window. Run `tests/landing-browser.mjs` against the served build after changing banners or header spacing.

Keep both the header and the navigation list free to wrap in `src/styles/chrome.css`. Increasing text size alone may not trigger the mobile menu. The desktop test doubles the text size on both homepages and tabs through the header into the page, with and without JavaScript.

### Text size on every page

With the build served as above, run `node --test --test-name-pattern="all pages fit|desktop header stays reachable" tests/landing-browser.mjs`. At 1,024 × 768, the two page checks double the text size with JavaScript on and off. They check for sideways scrolling before and after opening expandable sections. They read every HTML file in `dist`, including the not-found page and event details. A build without the calendar feed tests only the fallback pages.

For a different local build, set `TRINITY_TEST_DIST` to the directory passed to `scripts/serve-dist.mjs` and `TRINITY_TEST_BASE_URL` to its local address including the site path, without a trailing slash. The checks compare each page’s HTML with the local file. They do not compare stylesheets, scripts or fonts.
