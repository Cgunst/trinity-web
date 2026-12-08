# Hermes Agent Prompt — Trinity Website Prototype (Phase 1–2)

> **Archived Phase 1–2 prompt (2026-12-04).** Superseded 2026-12-05 in part: the Google Calendar feed is now live (`docs/DECISIONS.md` rows 25 and c27eabe; deploy workflow gate `GCAL_LIVE_APPROVED`), and the project is in Phase 3+. `MAINTAINING.md` and `docs/DECISIONS.md` are the current mechanics sources; "Google Calendar import is deferred" below no longer applies.

> Copy everything below the line into Hermes. Attach or place `TCC-Website-Plan.md` in the repo root as `docs/PLAN.md` first — it is the source of truth.

---

You are building a new website prototype for **Trinity Ev. Lutheran Church (WELS)** and the **Trinity Community Center (TCC)** in the Town of Herman / Hartford, Wisconsin. The full plan is in `docs/PLAN.md` — read it completely before starting and follow it. Where this prompt and the plan disagree, this prompt wins.

## Mode of work

- Work autonomously in long turns. Don't stop for confirmation between steps; make reasonable decisions, record them in `docs/DECISIONS.md`, and keep going.
- Only stop and ask me if: (a) something would require a secret/credential, (b) you'd need to touch DNS or any production domain, or (c) you'd publish theological/doctrinal statements beyond what's provided (use placeholders instead).
- Commit in logical, well-described chunks. Push to `main`; GitHub Actions deploys.
- At the end, give me a report written as a prompt I can paste back into you for the next phase.

## Repository & hosting

- Repo: `Cgunst/trinity-web` (create if it doesn't exist; public).
- Deploy: GitHub Pages via GitHub Actions (official `withastro/action` + `actions/deploy-pages`). Live URL: `https://cgunst.github.io/trinity-web/`.
- Astro `site` = `https://cgunst.github.io`, `base` = `/trinity-web/`. **Every internal link and asset must respect `base`** (use `import.meta.env.BASE_URL` or a helper) so we can switch to `/` at custom-domain cutover with a one-line change. Document this in `MAINTAINING.md`.
- No secrets in the repo. Form endpoints are placeholders: `[[TODO: form endpoint]]`.

## Stack

- **Astro** (latest stable), static output, Markdown/MDX content collections with typed schemas (`src/content/config.ts`).
- Plain CSS with custom properties (design tokens in `src/styles/tokens.css`). No Tailwind, no UI framework. Vanilla JS or Astro islands only where needed (map, calendar filters, live-stream check).
- Self-hosted fonts: **Atkinson Hyperlegible** (body/UI) and **Source Serif 4** or **Literata** (headings) via `@fontsource`.
- Everything core must work with JavaScript disabled.

## Content collections

- `events` — title, start, end, allDay, category (`worship | bible-study | community | market | groups`), room (ref to `rooms`), entrance, summary, body, featured, outreachNote (optional "From Trinity" invitation), public (bool).
- `rooms` — id, name, roomNumber, building, capacity, features[], photo, mapId (matches SVG element id), accessible (bool), description.
- `tenants` — name, description, website, contact, room, listed (bool — only render if true).
- `pages` — standard Markdown pages.
- `site` settings in `src/data/site.json`: church name, addresses, phone `262-525-1853`, email `info@trinityhartfordwi.org`, Facebook `facebook.com/trinityhartford`, YouTube `@TrinityHuilsburg`, service times, seasonal banner (text, link, startDate, endDate).

Seed content (mark anything unconfirmed with `[[TODO: confirm …]]` and list it in `CONTENT-TODO.md`):
- Address: W691 County Rd S, Hartford, WI 53027. TCC address: `[[TODO: confirm TCC address / same campus?]]`.
- Sunday worship 8:00 AM and 10:00 AM; Bible class 9:00 AM and 11:00 AM (confirm). Saturday chapel service at TCC: `[[TODO: confirm]]`.
- Pastor Michael Gorte — mgorte@trinityhartfordwi.org; use the bio from the current site (rewrite lightly, keep facts).
- History: founded May 23, 1852; school building purchased mid-2016 and opened as Trinity Community Center; new community room dedication mid-January 2027. Do not write "over 150 years" — compute years from 1852.
- TCC users: Town of Herman Board (monthly), Herman Hornets 4-H, community pantry, a counseling practice, Power Graphics, Gradient Securities — all `listed: false` until permission is confirmed; render a "Directory coming soon" state.
- Amenities: gym, professional kitchen, playground, great room, cafeteria, meeting rooms, chapel, new ~50×50 ft community room with 98" display and surround sound.
- Sample events (clearly marked as samples): Advent midweek, Christmas Eve/Day, Community Room Dedication (mid-Jan 2027, `[[TODO: date]]`), Annual Meeting, a Bible study, 4-H meeting, Town Board meeting, Farmers Market (summer, recurring).

## Pages to build (see plan §5)

`/`, `/visit/`, `/worship/`, `/worship/watch/`, `/about/`, `/about/pastor/`, `/about/beliefs/`, `/connect/`, `/give/`, `/events/`, `/events/[slug]/`, `/community-center/`, `/community-center/spaces/`, `/community-center/spaces/[room]/`, `/community-center/rent/`, `/community-center/map/`, `/community-center/directory/`, `/community-center/market/`, `/community-center/pantry/`, `/community-center/wifi/`, `/contact/`, `/privacy/`, `404`.

Header nav (max 6): Visit · Worship · Events · Community Center · About · **Give** (button). Phone number always visible and tap-to-call on mobile.

## Feature requirements

1. **Two-door homepage:** split hero — "Worship with us" (church) / "Gather with us" (TCC); "This Week" strip of the next 3–5 public events; service-times block in large type with "Plan a Visit" and "Watch Online"; pastor welcome placeholder; seasonal banner that auto-hides outside its date range (handle at build time and in client JS).
2. **Events:** list view default grouped by date; optional month view; category filter (progressive enhancement — all events render without JS); each event page shows When · Where (room link + "Show on map") · Which door · Parking; "Add to calendar" via generated `.ics` per event (build-time endpoint) and a Google Calendar link. Also generate a full `/events.ics` feed. Past events drop off automatically.
3. **Public calendar:** use approved Markdown events only. Keep the nightly rebuild for aging events. Google Calendar import is deferred; do not configure a feed.
4. **Wayfinding map (`/community-center/map/`):** inline SVG floor plan placeholder (simple, clearly labeled blocks for rooms, corridors, the two road-facing main entrances, two rear doors, accessible entrance, restrooms, parking) with element ids matching `rooms.mapId`. Click/keyboard-select a room → info panel (name, capacity, features, photo, link). Toggleable layers: entrances, accessible route, restrooms, parking, water fountains. Deep link `?room=<id>` highlights and focuses that room. A plain HTML table of all rooms sits below the map for screen-reader and no-JS users. Structure the SVG so I can replace it later with a traced real floor plan without code changes — document how in `MAINTAINING.md`.
5. **Worship/livestream:** `youtube-nocookie.com` embed of the channel's live/latest video (use the channel's uploads embed or a configurable video ID in `site.json`; no API keys). Links to WELS devotions and *Forward in Christ*.
6. **Plan a Visit:** FAQ with native `<details>/<summary>` (what to wear, length, kids, nursery/parents' space, parking & which door, accessibility, Bible class open to all, Lord's Supper note `[[TODO: pastor-written]]`). Optional "Let us know you're coming" form.
7. **Forms** (visit, rental inquiry, prayer/ask-the-pastor, contact, mailing list): accessible labels, honeypot field, `action="[[TODO: form endpoint]]"`, success/failure messaging. Prayer form clearly states it goes only to the pastor.
8. **Community Center tone:** welcoming to everyone, member or not. State plainly it's hosted by Trinity Ev. Lutheran Church. Include a gentle "From Trinity" invitation block (next service, upcoming Bible study, seasonal invite) on TCC pages and community events — warm, brief, never preachy.
9. **Give:** button → `/give/` with `[[TODO: online giving link]]`, mail address, and a note about designated gifts for TCC projects linking to `https://cgunst.github.io/tcc-projects/`.
10. **Guest Wi-Fi page:** placeholder terms-of-use and mailing-list signup (to be shared with the captive portal).

## Design

- Warm, rural, rooted, clean. No stock photos — use neutral placeholder blocks with descriptive alt text and a `[[PHOTO: …]]` caption saying what photo belongs there.
- Tokens: one primary + one accent for the church, a related but distinct accent for TCC; warm neutrals. Body text contrast ≥ 7:1, all text ≥ 4.5:1. Put a placeholder palette in tokens and note `[[TODO: derive from logo]]`.
- Body 18–20px, line-height 1.6, measure ≤ 70ch. Large cards, generous spacing. No carousels. Respect `prefers-reduced-motion` and `prefers-color-scheme` (dark mode optional but must pass contrast).
- Print stylesheet: event pages, directions, service times print cleanly on one page.

## Quality gates (must pass before you report done)

- WCAG 2.2 AA: skip link, landmarks, heading order, visible focus, descriptive link text, 44px tap targets, alt text everywhere.
- Add CI: `astro check`, an HTML link checker (no broken internal links, base path respected), and Lighthouse CI on `/`, `/events/`, `/community-center/map/`, `/visit/` with thresholds Accessibility ≥ 95, Performance ≥ 90, SEO ≥ 95, Best Practices ≥ 95. Also run `pa11y-ci` or `axe` on all pages.
- Valid sitemap.xml, robots.txt, per-page `<title>`/meta description/Open Graph tags; JSON-LD `Church` (and `Place`/`CivicStructure` for TCC) structured data.
- Works with JS disabled (verify key pages).

## Documentation to produce

- `README.md` — what this is, how to run locally, how deploy works.
- `MAINTAINING.md` — how to add an event, room, tenant, page; how to change the seasonal banner; how to swap the floor-plan SVG; how to switch `base` for the custom domain; future Pages CMS/Decap setup notes.
- `CONTENT-TODO.md` — every `[[TODO]]` and `[[PHOTO]]` grouped by who must supply it (pastor, office, committee, Cody).
- `docs/DECISIONS.md` — decisions you made and why.
- `docs/CUTOVER.md` — checklist for moving `www.trinityhartfordwi.org` from Wix to GitHub Pages later: inventory MX/SPF/DKIM first (don't break `info@`/`mgorte@` email), CNAME, HTTPS enforcement, redirects for `/calender`, `/services`, `/new-meet-our-pastor`, `/about-us`, `/trinity-community-center`. **Do not execute — document only.**

## Guardrails

- **Never present invented dates, times, or copy as fact; unconfirmed = `[[TODO]]` or sample-badged.**
  Every sample event carries `sample: true` (visible "Sample event — date not confirmed" badge), and
  events with unconfirmed dates/times carry `dateConfirmed: false` — they get no `.ics` file and no
  Google Calendar link. Marketing taglines invented during prototyping carry `[[TODO: approve copy]]`.

- Do not write doctrinal statements, sermon content, or Lord's Supper policy — placeholders only for pastor review. You may link to wels.net.
- Do not publish names or photos of members, children, pantry clients, or counseling clients.
- Do not touch DNS, the Wix site, or any domain.
- No third-party trackers or cookies.

## Final report

When done, reply with: live URL, Lighthouse scores per page, what's complete vs. stubbed, top 10 content items blocking real launch, and a ready-to-paste prompt for **Phase 3 (real content + replacing the map with a traced floor plan)**.
