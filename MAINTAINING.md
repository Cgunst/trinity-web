# Maintaining Trinity’s public preview

This repository, Git history, and Pages preview are public. The preview is marked noindex; it is **not private**. Volunteers can give approved facts and photos to Cody without editing the site. Cody or a designated maintainer makes and verifies changes. Don’t put unpublished schedules, names/photos of members or children, any pantry/counseling client identifiers, or private facility/reference materials in this repo, even in a branch or a disabled item.

## Public events (Markdown only)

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

- Replace all example values with approved values before creating a real entry. Categories: `worship`, `bible-study`, `community`, `market`, `groups`.
- Timed events require ISO date/time with an explicit offset or `Z` (Chicago generally `-06:00` in standard time and `-05:00` in daylight time). For an all-day event set `allDay: true` and quote civil dates (`"YYYY-MM-DD"`); the optional end is the first date **not** included. Omit unknown ends rather than inventing one.
- Sample events use `sample: true`, `dateConfirmed: false`, no `start`/`end`, and may have a clearly qualified `dateLabel`. Never use a sample as a real announcement. `public: false` suppresses site output; it is **not** permission to commit a real private item. Keep private event details outside the repo.
- Public Markdown is the only source in this release. Don’t set `GCAL_ICS_URL`. Static category links work without JavaScript. Calendar links and exports require a confirmed date; the subscription link is omitted until there is a confirmed public item to export.

## Photo handoff

1. Give Cody approved, consented building or event photos privately. Do not include photos of members, children, pantry/counseling clients, identifying material, or any evacuation maps/reference notes. Do not upload photos in GitHub’s web UI, including pull requests.
2. The maintainer sets `PHOTOS_INBOX` to a private directory outside the repository, then uses `npm run photos:import -- chapel.jpg chapel` (filename then slug). Use a new slug unless a replacement was specifically approved. Convert HEIC/HEIF to JPEG first and still pass the conversion through intake. Check the crop, orientation, color, alpha, and people/signage before staging. Leave originals outside the repo.
3. Supply meaningful alt text describing what the photo contributes to that page; never use template/placeholder text as actual alt. The maintainer connects the slug and alt to the slot and verifies the responsive rendered image. The pre-commit hook checks staged bytes, never changes them. Never bypass it or push a raw original for CI to clean. Metadata verification is not consent or approval, and an image can identify someone without EXIF.
4. Before real photo intake, the maintainer must resolve or explicitly assess the Sharp/libvips/libheif and Astro image-optimization advisories against the approved input formats and build environment. The static live preview does not run an image endpoint, but intake and builds decode images locally. Until then use only isolated synthetic regression fixtures.

## Forms, tenants, rooms and content

- Five general slots (`visit-form`, `rental-form`, `contact-form`, `mailing-list-form`, `vendor-form`) support approved `https://formspree.io/f/<id>` endpoints. All remain off until the office approves the service, verifies destinations and approves the privacy/retention wording. No secrets or test messages in this repo. For general inquiries only; do not solicit sensitive material. The separate prayer slot is intentionally disabled even with a generic endpoint. A future pastor-only process requires explicit routing verification and approval by Pastor Gorte and Cody, never the general inbox.
- Only list groups that have explicitly agreed to the exact public details. Never publish their private data or any client info even if a listing is off. Before publishing room name, number, features, accessibility or posted limits, get specific on-site confirmation. See [floor-plan intake](docs/FLOORPLAN-HOWTO.md).
- Pending visitor information goes in `CONTENT-TODO.md` with an owner. Confirmed service times are wired through `src/components/ServiceTimes.astro`, not repeated as unaudited copy. Doctrine and liturgy must be pasted verbatim from Pastor Gorte’s writing/approval or shown as TODOs. Use `src/data/site.json` for shared contacts, preview and seasonal display settings; dates control banner display, not confirmation of an event. When JavaScript is available, a fresh page load also hides an out-of-window banner; an already-open or JS-disabled page may require a reload/new build.

## Maintainer verification and publication

Run `npm run check`, `npm test`, `npm run facts`, `npm run exif`, and both production-mode (`SITE_PREVIEW=false`) and normal preview builds with link checking. `node scripts/check-links.mjs --dist dist --preview` additionally validates preview markup for the exact normal artifact. Follow Quality for pa11y, print and Lighthouse. Use [review checklist](docs/REVIEW-CHECKLIST.md) for human QA; high automated scores do not prove accessibility. Inspect outgoing changes and privacy before publishing. The Pages deploy runs only after quality checks and its own artifact verification. See [cutover](docs/CUTOVER.md) for future, separately approved steps; do not act on that checklist now.
