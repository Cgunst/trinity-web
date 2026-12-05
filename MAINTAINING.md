# Maintaining trinity-web

Everything below is Markdown-file editing — no framework knowledge required. After editing, run `npm run build` and commit; GitHub Actions deploys on push to `main`.

## Add an event

Create `src/content/events/<slug>.md` (the slug becomes the URL):

```yaml
---
title: "Potluck Supper"
category: community        # worship | bible-study | community | market | groups
start: "2027-03-14T17:00:00-05:00"
end: "2027-03-14T19:00:00-05:00"
allDay: false
room: great-room           # optional: slug of a room in src/content/rooms/
entrance: Main road-facing entrance
summary: "One-sentence description shown on cards."
featured: true             # optional: may appear on the homepage
public: true               # private rentals are NEVER published
---
Body text shown on the event page.
```

The `.ics` download, Google Calendar link, homepage "This week" strip, and `/events.ics` feed all update automatically. Past events drop off automatically at build; the nightly rebuild handles that without a content change.

## Add a photo

Photos live in `src/assets/photos/`. Pages reference them by SLUG (no
extension — jpg/png/webp/avif are all found automatically; the build fails if
two files share one slug):
`<PhotoPlaceholder photo="chapel" alt="..." caption="..." />`

1. Take the photo (phone is fine). Put the original in the intake inbox:
   `/home/hermes/wo/trinity-photos-inbox/` (outside the repo). **Never upload
   photos through the GitHub website** — the web editor skips the pre-commit
   hook, so a dirty file lands in public git history before CI can stop it.
   Always use the inbox and `npm run photos:import` (or git on your machine).
2. Import it: `npm run photos:import -- chapel.jpg chapel`
   (inbox file → slug). The script strips EXIF/GPS, auto-orients
   (Orientation=6 phone photos come out physically portrait), converts to
   sRGB, re-encodes JPEG at quality 90 (mozjpeg), names it `chapel.jpg`,
   and writes it into `src/assets/photos/`. Originals stay in the inbox,
   untouched and never committed. No-arg `npm run photos:import` imports
   everything in the inbox using file names as slugs.
3. Write real alt text (what a person who can't see it needs to know) and
   pass it in the `alt` prop of that page's PhotoPlaceholder — **the build
   fails if a photo file exists without alt text**.
4. Commit. The site renders a responsive AVIF/WebP `<Picture>` automatically;
   if the file doesn't exist yet, the neutral placeholder shows instead.
5. EXIF safety: **CI fails the build** (`strip-exif.mjs --check`, in both the
   quality gate and the deploy workflow) if any committed image still carries
   EXIF (GPS location, device info) — CI never strips, because the original
   would remain in git history. A **pre-commit hook** (simple-git-hooks,
   installed via `npm install`) strips staged images and re-stages them on
   your machine before they're ever committed. Manual fallback:
   `npm run exif:strip` (strip) or `npm run exif` (check only).
   HEIC/HEIF files are rejected outright — convert iPhone photos to JPEG.
   `tests/exif.test.ts` proves the fixture-with-GPS → check-fails →
   strip-passes cycle.

## Switch the forms on (Formspree / Basin)

The site has five forms: `visit-form`, `rent-form`, `prayer-form`,
`contact-form`, `newsletter`. While unconfigured, each renders an accessible
"Online form coming soon — call/email" notice (no dead submit button).

1. Create a free account at [formspree.io](https://formspree.io) (or
   [basin.io](https://usebasin.com)) and make one form per id above, named
   e.g. "trinity-web visit-form".
2. For **prayer-form**: in the form service, set the delivery/destination
   email to **mgorte@trinityhartfordwi.org ONLY** — the prayer form must go
   only to the pastor, never to a general inbox. State that on the form too.
3. For each form, copy the endpoint URL (looks like
   `https://formspree.io/f/xxxxxxx`) and paste it into `src/data/site.json`:

   ```json
   "forms": {
     "visit-form": "https://formspree.io/f/xxxxxxx",
     "rent-form": "https://formspree.io/f/yyyyyyy",
     "prayer-form": "https://formspree.io/f/zzzzzzz",
     "contact-form": "https://formspree.io/f/wwwwwww",
     "newsletter": "https://formspree.io/f/vvvvvvv"
   }
   ```

4. Endpoints must be `https://` — the build's unit tests prove a form renders
   live only with an https endpoint (tests/forms.test.ts).
5. Commit. Each form flips from the notice to the real form automatically.
6. Anti-spam: the honeypot field (`company`) is already in every live form;
   also enable Formspree/Basin's spam filter. No CAPTCHA (accessibility).

## Add a room

Create `src/content/rooms/<id>.md`:

```yaml
---
id: fellowship-hall        # must match the filename
name: Fellowship Hall
capacity: 80
features: [Projector, Tables]
mapId: room-fellowship-hall  # must match the SVG element id if it appears on the map
accessible: true
description: A bright hall next to the kitchen.
---
```

## Add a tenant / building user

Create `src/content/tenants/<name>.md`. **Only render if `listed: true`** — never set it true without that group's explicit permission. Tenant pages never include client-identifying information (counseling, pantry).

## Add a page

Either create a simple `src/pages/<name>.astro` copying the pattern of an existing page, or add `src/content/pages/<file>.md` and render it like `src/pages/privacy.astro` does.

## Change the seasonal banner

Edit `seasonalBanner` in `src/data/site.json` (`text`, `link`, `startDate`, `endDate`). The banner auto-hides both at build time and in the browser once the end date passes — stale builds are safe.

## Swap in the traced floor-plan SVG (see also docs/FLOORPLAN-HOWTO.md)

`src/components/FloorPlan.astro` contains a placeholder plan. To replace it with a real traced drawing:

1. Keep the wrapper `<div id="floorplan">` and the `<script>` block at the bottom untouched.
2. Give each room `<g id="room-<mapId>" role="button" tabindex="0" aria-label="Room name" data-room="<mapId>">…</g>`.
3. Keep layer groups as `<g class="layer" data-layer="entrances|accessible|accessible-route|restrooms|parking|water">…</g>`.
4. Update `rooms.mapId` values if room ids change.

The info panel, layer toggles, `?room=` deep links, and the no-JS room table all key off those ids.

## Switch the base path for the custom domain

One line in `astro.config.mjs`: `base: '/'` (keep `site` as the new domain). All internal links go through the `withBase()` helper (`src/lib/site.ts`), so nothing else changes. Exception: Markdown bodies may contain full `https://cgunst.github.io/trinity-web/...` URLs — search `src/content/` for those and update them at cutover.

## Google Calendar events (optional)

Set the repository **variable** `GCAL_ICS_URL` to the calendar's public ICS URL. At build, those events merge into `/events/` (keyword-mapped categories, tagged "[from Google Calendar]"). Markdown events always take priority for featured pages. Set it in *Settings → Secrets and variables → Actions → Variables*, or uncomment the step in `deploy.yml`.

## Browser-based CMS (future)

The plan is [Pages CMS](https://pagescms.org/) or [Decap CMS](https://decapcms.org/) pointed at this repo: both edit the same Markdown collections (`events`, `rooms`, `tenants`, `pages`). Setup sketch: add an `admin/index.html` (Decap) or connect the repo in Pages CMS, define collections matching the schemas in `src/content.config.ts`, and gate access to repo collaborators. Keep Markdown as the source of truth — the CMS only edits files.

## Where things live

| Thing | Location |
|---|---|
| Site-wide settings | `src/data/site.json` |
| Design tokens | `src/styles/tokens.css` |
| Events / rooms / tenants / pages | `src/content/<collection>/` |
| Pages | `src/pages/` |
| ICS generation | `src/lib/ics.ts`, endpoints `src/pages/events/[slug].ics.ts`, `src/pages/events.ics.ts` |
| Outstanding content | `CONTENT-TODO.md` |
