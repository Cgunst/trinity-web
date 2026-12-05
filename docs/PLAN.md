---
title: Trinity Ev. Lutheran Church & Trinity Community Center — Website Reimagining Plan
author: Cody Gunst (volunteer IT/AV manager)
status: Draft v0.1 — for review by Pastor Gorte, council/elders, Property Use Committee
created: 2026-12-04
build: Hermes Agent
prototype host: GitHub Pages (Cgunst/trinity-web → cgunst.github.io/trinity-web)
production target: www.trinityhartfordwi.org (currently Wix)
---

# Trinity Website Reimagining — Planning Document

## 1. Why we're doing this

The current site (Wix) is a thin brochure. It does not do the jobs people come to a church or community center website to do: find out *when*, *where*, *what to expect*, and *who to contact*. The new Trinity Community Center (TCC) — and the mid-January 2027 dedication of the new community room — is the right moment to fix it.

**Goals**

1. **Communicate clearly** — service times, events, and contacts are obvious within 5 seconds on any device.
2. **Wayfinding** — a first-time visitor knows which building, which door, where to park, and which room before they leave home.
3. **Two front doors, one site** — the *church* path speaks plainly as a WELS congregation; the *community center* path is welcoming to everyone, member or not.
4. **Gentle outreach** — every community-center touchpoint has a low-pressure, natural invitation into church life (worship, Bible study, Christmas/Easter, pastor contact).
5. **Easy for older visitors** — big type, high contrast, no clutter, phone number always one tap away.
6. **Easy to maintain** — content lives in plain Markdown files so Hermes (or a non-technical volunteer later) can update events and pages without touching code.

**Non-goals (for v1)**

- No member login, member directory, or online database.
- No online room-booking engine with payments (inquiry form only).
- No replacing the church's giving provider or YouTube channel — we link/embed what exists.

---

## 2. Audit of the current site (trinityhartfordwi.org)

| Area | Current state | Fix in new site |
|---|---|---|
| Platform | Wix; leftover template metadata (`og:site_name` "huilsburg", Skype toolbar tag, generic keywords) | Static site, clean metadata, Open Graph images per page |
| Navigation | Home, About Us, Trinity Community Center, Calendar, Online Worship, Meet Our Pastor, "more" | Task-based nav (see §5) |
| Homepage | Mission statement, empty "Trinity Community Center" heading, "Empower Growth" image, service times, two identical "Get Directions To" links | Dual-path hero, "This week" strip, plan-a-visit, wayfinding |
| Calendar | `/calender` (misspelled) — **no events at all** | Live, filterable calendar with add-to-calendar |
| Online Worship | Link to YouTube `@TrinityHuilsburg`; no schedule, no embed | Embedded latest/live service + schedule |
| Community Center page | History blurb (purchased mid-2016), "many rooms, gym, professional kitchen, playground"; Town of Herman Board and Herman Hornets 4-H; "contact us" to rent | Full TCC section: spaces, tenants, events, rentals, building map |
| About | 1852 founding history; says "over 150 years" (now 174); "geological history" (should be genealogical); **no mention of WELS** | Updated history, WELS affiliation, beliefs page reviewed by Pastor |
| Pastor | Good bio of Pastor Michael Gorte | Keep, add photo + "Ask the pastor" contact |
| Accessibility | Missing alt text, filename as logo alt, non-descriptive link text, Wix "Use tab to navigate" text visible | WCAG 2.2 AA target |
| Footer | "Trinity Ev.l Lutheran Church", "Hartford and Mayville" with one address | Correct name, both addresses if applicable, hours |
| Giving | None | "Give" in header (link to existing provider) |

> **Note on "Huilsburg":** the automated review flags "huilsburg" as an error, but Huilsburg is the real local place name. We should *decide* how we use it (e.g., "Trinity Lutheran — Huilsburg" vs. "Hartford") and apply it consistently across site, YouTube handle, and Facebook.

---

## 3. What we liked in the reference sites (not to copy)

| Site | Take-away |
|---|---|
| **Peace Hartford** (peacehartford.org) | Warm, conversational tone; "Plan a Visit" as the repeated primary action; quick-menu cards; core-values blocks (Grow/Share/Connect/Serve); kids-are-welcome reassurance; embedded YouTube sermons |
| **Christ Alone** (christalonewels.org) | Clear "I'm New" path; card grid of entry points; prayer-request form; member testimonials; embedded map; WELS affiliation shown proudly; daily devotion / *Forward in Christ* links; skip link and scroll-to-top |
| **Salem** (salemwels.net) | Radical simplicity: two clearly labeled doors (church vs. school). We borrow the *two-door* idea for Church vs. Community Center |

**What we avoid from them:** redundant menus, placeholder `#` links, auto-rotating sliders, stale event cards, separate disconnected sites.

---

## 4. Audiences & what each needs

| Audience | Top questions | Primary path |
|---|---|---|
| **Members (often 50+)** | When is worship / Bible class? Is it livestreamed? What's happening this week? Who do I call? | Home → This Week / Worship / Calendar |
| **First-time church visitors** | What's a WELS service like? What do I wear? Is it OK to bring kids? Where do I park/enter? | Home → Plan a Visit |
| **Community members (non-members)** | What's at the community center? When is the farmers market? Can I rent a room? Where's the pantry? | Home → Community Center |
| **Tenants & groups** (Town of Herman Board, Herman Hornets 4-H, counseling practice, Power Graphics, Gradient Securities, pantry) | Where's our room? Building hours? Wi-Fi? Who's the building contact? | Community Center → Directory / Building Map |
| **Renters / event hosts** | What spaces, what capacity, kitchen? Cost? Availability? | Community Center → Rent a Space |
| **Donors & committee** | What projects are planned? How do I give? | Link to cgunst.github.io/tcc-projects (later: /projects) |
| **Online worshippers / shut-ins** | Where's the livestream? Past sermons? Devotions? | Worship → Watch Online |

---

## 5. Information architecture (sitemap)

Two branded halves sharing one header, footer, calendar, and map.

```
/                         Home — two-door hero (Church | Community Center), This Week, Plan a Visit
/visit/                   Plan a Visit / I'm New — what to expect, parking & entrance, kids, FAQ
/worship/                 Service times, Bible class, Saturday chapel service (if active), livestream embed
/worship/watch/           Latest service + archive (YouTube)
/about/                   History (1852–today), WELS affiliation, what we believe (pastor-approved)
/about/pastor/            Pastor Gorte bio + contact
/about/beliefs/           Plain-language beliefs; links to wels.net
/connect/                 Bible studies, groups, volunteer, prayer request
/give/                    Giving options (online provider, mail, in person)
/events/                  Unified calendar — filter: Worship · Community · Market · Groups · Rentals-public
/events/<slug>/           Event detail: when, where (room + map pin), add-to-calendar, contact

/community-center/        TCC home — neutral, welcoming; "What's here", upcoming community events
/community-center/spaces/ Rooms & amenities (great room, new community room, cafeteria/kitchen, gym, meeting rooms, playground)
/community-center/rent/   Rental info + inquiry form
/community-center/map/    Interactive building map & wayfinding
/community-center/directory/ Who's in the building (with each tenant's permission)
/community-center/market/ Summer farmers market — dates, vendors, vendor application
/community-center/pantry/ Community pantry — hours, how to get help, how to donate
/community-center/wifi/   Guest Wi-Fi terms of use (mirrors the captive-portal page)

/projects/                (later) TCC IT/AV projects page migrated from tcc-projects
/contact/                 Phone, email, addresses, map, office hours, contact form
/privacy/                 Privacy & photo policy
```

**Header nav (max 6 items):** Visit · Worship · Events · Community Center · About · **Give** (button)
**Always visible:** phone number (tap-to-call on mobile), "Watch Live" when a stream is active.

---

## 6. Key features

### 6.1 Two-door homepage
- Hero split: **"Worship with us"** (Trinity Ev. Lutheran Church) and **"Gather with us"** (Trinity Community Center). Each door is a large card with photo, one sentence, and one button.
- **This Week strip** directly under the hero: next 3–5 events pulled from the calendar (date, time, place).
- Service-times block (big type) with "Plan a Visit" and "Watch Online".
- Short welcome from Pastor Gorte (video or photo + 2 sentences).
- Farmers market / seasonal banner slot (editable from one Markdown file; auto-hides after an end date).

### 6.2 Wayfinding (headline feature)
- **Interactive building map** of the TCC (former school): accessible SVG floor plan built from a traced drawing of the building.
  - Clickable rooms → name, purpose, capacity, photo, who uses it.
  - Layers/toggles: entrances (main road-facing doors vs. rear doors), **accessible entrance**, restrooms, parking, drinking fountains/bottle fillers, kitchen, AED/first aid (if appropriate to publish).
  - Deep-linkable: `/community-center/map/?room=great-room` so every event page can say *"Where: Great Room — show me on the map."*
  - Keyboard and screen-reader accessible: every room also listed in a plain text table below the map.
- **Campus/site map**: church sanctuary vs. community center (if on separate sites), parking areas, which door to use for which event.
- **"Getting here"** with Google/Apple Maps links that name the destination ("Directions to Trinity Community Center"), and a printable one-page directions sheet.
- Every event and room page answers **Where · Which door · Where to park**.

### 6.3 Events calendar
- Source of truth options (decide in §10):
  - **A. Google Calendar** owned by the church office → site reads the public ICS/JSON at build time and on the client. Easiest for staff.
  - **B. Markdown files** in the repo (`src/content/events/*.md`) → easiest for Hermes, version-controlled.
  - Recommended: **A for recurring/office events + B for featured events** with rich pages.
- List view by default (older users prefer lists over grid calendars), with an optional month view.
- Filters: Worship · Bible Study · Community · Farmers Market · Groups.
- "Add to calendar" (.ics download + Google link) on every event.
- No private rentals published — only public events.

### 6.4 Worship & livestream
- Service times in large type; Bible class times; Saturday chapel service at TCC (confirm current status).
- Embedded YouTube: show the live stream when live, otherwise the latest service (YouTube channel `@TrinityHuilsburg`).
- Links: WELS daily devotions, *Forward in Christ*, Through My Bible in 3 Years.
- "What to expect in a Lutheran (WELS) service" short explainer, incl. a respectful, pastor-written note on the Lord's Supper practice.

### 6.5 Plan a Visit
- Plain FAQ accordions: What should I wear? How long is the service? Are kids welcome? Is there a nursery/parents' space? Where do I park and which door? Is the building accessible? Do I have to be a member to attend Bible class?
- Optional "Let us know you're coming" form (name, email/phone, date, # of guests, questions). Goes to the church office email.

### 6.6 Community Center section (neutral tone)
- Leads with *community*: "A gathering place for the Town of Herman and the Hartford area."
- Clearly states it's **hosted by Trinity Ev. Lutheran Church** — honest, not hidden — with a friendly invitation block ("You're always welcome to worship with us, too") rather than sermon-style copy.
- Spaces & amenities with photos, capacity, features (new ~50 ft × 50 ft community room with 98" display and sound, kitchen, gym, playground).
- **Rent a Space** inquiry form: event type, date, expected headcount, spaces wanted, kitchen/AV needs, contact. Rates/policies published only once approved.
- Directory of building users (opt-in per tenant; no client-identifying info for the counseling practice — name, contact, and website only if they want it).
- Farmers market page with season dates, hours, vendor list, vendor sign-up.
- Pantry page: hours, what's available, how to donate, dignity-first language.
- Newsletter/mailing-list signup (same list as the planned guest Wi-Fi captive portal) — addresses the "guests come for the farmers market but not other events" problem.

### 6.7 Outreach touchpoints (evangelism, done gracefully)
- Each community event page has an optional "From Trinity" box: next worship time, an upcoming Bible study, or a seasonal invitation (Advent, Christmas Eve, Lent, Easter).
- Seasonal landing pages (e.g., `/christmas/`) promoted from the TCC side during the season.
- "Ask the pastor a question" / prayer request form — low barrier, confidential, goes only to the pastor.
- QR codes on TCC signage, the farmers market booth, and the guest Wi-Fi welcome page pointing to `/visit/` and `/events/`.

### 6.8 Giving
- Header "Give" button → `/give/` with online provider link (confirm which provider the church uses), mailing address, in-person options, and a designated-gift note for TCC projects.

---

## 7. Design direction

**Feel:** warm, rural, rooted (1852 heritage, farm country) but clean and current. Not "megachurch slick."

| Element | Direction |
|---|---|
| Type | **Atkinson Hyperlegible** (body/UI — designed for low-vision readability) + a warm serif for headings (e.g., Source Serif 4 or Literata). Self-hosted, no Google Fonts calls. |
| Base size | 18–20 px body, 1.6 line height, max ~70 characters per line |
| Color | Derived from the 2025 Trinity logo. One primary, one accent, warm neutrals. All text ≥ 4.5:1 contrast (aim 7:1 for body). Separate accent for the TCC sub-brand so the two doors feel related but distinct. |
| Imagery | Real photos of the building, rooms, chapel, market, and people **with consent**. No stock "worship hands" photos. Every image has real alt text. |
| Layout | Big cards, generous spacing, no auto-rotating carousels, no hamburger-only nav on desktop. |
| Motion | Minimal; respects `prefers-reduced-motion`. |
| Dark mode | Optional, follows system setting. |
| Print | Print stylesheet for directions, service times, and event pages (many older members print things). |

---

## 8. Accessibility & usability standards (acceptance criteria)

- WCAG 2.2 AA minimum; Lighthouse Accessibility ≥ 95, Performance ≥ 90 on mobile.
- Tap targets ≥ 44 × 44 px; phone numbers and addresses are tappable links.
- Skip link, logical heading order, visible focus rings, descriptive link text ("Directions to Trinity Community Center", never "click here").
- Forms: visible labels, clear errors, no CAPTCHA puzzles (use honeypot / service-side spam filtering).
- Works without JavaScript for all core info (times, addresses, events list); JS only enhances (map interactivity, filters, live embed).
- Tested on a phone at 200% text size and with a screen reader (NVDA or VoiceOver).

---

## 9. Technical approach

| Decision | Recommendation | Why |
|---|---|---|
| Generator | **Astro** (static output) with Markdown/MDX content collections | Content as Markdown = easy for Hermes and future volunteers; ships near-zero JS; great for interactive "islands" like the map |
| Alt option | Eleventy (11ty) | Simpler, also fine; pick one and stick with it |
| Styling | Plain CSS with custom properties (design tokens) | No framework lock-in; easy to theme TCC vs. church |
| Hosting (prototype) | **GitHub Pages** via GitHub Actions, repo `Cgunst/trinity-web` | Same workflow as tcc-projects |
| Base path | Configure Astro `base` for `/trinity-web/` now; switch to `/` at custom-domain cutover | Prevents broken links at cutover |
| Forms | Static-friendly service (Formspree, Basin, or a Google Form embed) → church office email | GitHub Pages has no backend |
| Calendar | Google Calendar public ICS parsed at build (scheduled Action rebuild nightly) + client-side refresh | Staff keep using Google Calendar |
| Livestream | YouTube embed (privacy-enhanced `youtube-nocookie.com`) | Already in use |
| Map | Hand-built inline SVG with room IDs + small vanilla JS/Astro island | Accessible, no third-party map lib for the floor plan |
| Analytics | None, or privacy-friendly (GoatCounter/Plausible/Cloudflare Web Analytics) — no cookie banner needed | Respect visitors; simpler |
| Secrets | None in repo. Form endpoints are public IDs only. | Public repo |
| Future CMS | Pages CMS or Decap CMS over the same repo so office staff can edit events/pages in a browser | Keeps Markdown as source of truth |

**Production cutover (later phase):** confirm who owns the `trinityhartfordwi.org` registration and DNS (likely through Wix), keep email (`info@`, `mgorte@`) working — **check MX records before touching DNS**, then point `www` to GitHub Pages (CNAME) with HTTPS enforced, and set redirects for old Wix URLs (`/calender`, `/services`, `/new-meet-our-pastor`, `/about-us`, `/trinity-community-center`).

---

## 10. Open questions & decisions needed

| # | Question | Owner |
|---|---|---|
| 1 | Who approves the website (council, elders, Property Use Committee, pastor)? Who has final say on theological content? | Cody → Pastor Gorte |
| 2 | Is TCC on the same campus as the church (W691 County Rd S) or a separate address? Confirm TCC street address. | Cody |
| 3 | Is the Saturday chapel service at TCC still held? Current times? Which services are livestreamed? | Pastor |
| 4 | What does "Hartford and Mayville" in the footer refer to (dual parish?) — keep or remove? | Pastor/office |
| 5 | Naming: "Huilsburg" vs. "Hartford" — and the YouTube handle `@TrinityHuilsburg` | Council |
| 6 | Calendar source: will the office maintain a Google Calendar? Who updates events? | Office |
| 7 | Online giving provider (if any) | Treasurer |
| 8 | Room rental policy, rates, insurance requirements, and who handles inquiries | Property Use Committee |
| 9 | Which tenants want to be listed publicly? | Each tenant |
| 10 | Photo/consent policy, especially for minors | Council |
| 11 | Domain/DNS ownership and Wix subscription end date | Cody + treasurer |
| 12 | Floor plan source — existing school drawings, fire-evacuation maps, or trace from photos? | Cody |
| 13 | Should the TCC eventually get its own domain/subdomain (e.g., `tcc.trinityhartfordwi.org`)? | Council |
| 14 | Logo files (vector/SVG) and any brand colors already in use | Office |

---

## 11. Content inventory & collection checklist

Content Hermes can **not** invent — must come from people:

- [ ] Current service and Bible class times (Sun 8:00 & 10:00 worship; 9:00 & 11:00 Bible class per current site — confirm)
- [ ] Pastor-approved "What we believe" and "What to expect" copy
- [ ] Updated history paragraph (1852 founding; 2016 purchase of the school; 2027 community room dedication)
- [ ] Logo (SVG/PNG), colors
- [ ] Photos: exterior (both entrances), chapel, sanctuary, great room, new community room, kitchen, gym, playground, farmers market, parking lot — with consent
- [ ] Floor plan / room list with names, room numbers, capacities
- [ ] Tenant list + permission + blurbs
- [ ] Farmers market season dates, hours, vendor info
- [ ] Pantry hours and process
- [ ] Rental policy and contact
- [ ] Giving link
- [ ] Event list for Dec 2026 – Mar 2027 (Advent, Christmas, dedication, annual meeting, Lent, Easter)
- [ ] Guest Wi-Fi terms text (shared with the captive-portal project)

Hermes should use clearly marked placeholders (`[[TODO: confirm …]]`) for anything not yet provided and keep a running `CONTENT-TODO.md`.

---

## 12. Phased roadmap

| Phase | Target | Deliverables |
|---|---|---|
| **0 — Plan** | Dec 2026 | This document; repo created; open questions sent to pastor/office |
| **1 — Prototype** | by late Dec 2026 | Astro site on GitHub Pages with full IA, design system, placeholder content, working calendar (Markdown), livestream embed, Plan a Visit, TCC section skeleton |
| **2 — Wayfinding** | early Jan 2027 | Interactive TCC building map, room pages, event→room linking, printable directions |
| **3 — Real content** | before mid-Jan 2027 dedication | Photos, pastor-approved copy, events through Easter, tenant directory, rental inquiry form, mailing-list signup; show it off at the dedication / annual meeting |
| **4 — Review & approval** | Jan–Feb 2027 | Walkthrough with pastor/council/committee; usability test with 3–5 older members and 2–3 non-members; fixes |
| **5 — Cutover** | after approval | DNS to GitHub Pages (email preserved), redirects from old Wix URLs, Wix cancelled, Google Search Console + Google Business Profile updated |
| **6 — Sustain** | ongoing | Browser-based editing (Pages CMS/Decap) for office; monthly content check; Hermes handles larger changes |

---

## 13. Success measures

- A first-time visitor can find service time, address, and which door to use in **under 30 seconds** (usability test).
- Calendar has events for at least the next 30 days, at all times.
- Lighthouse: Accessibility ≥ 95, Performance ≥ 90, SEO ≥ 95.
- Rental inquiries and "Plan a Visit" submissions arrive via the site (vs. zero today).
- Mailing-list growth from farmers market and guest Wi-Fi.
- Non-member attendance at TCC community events beyond the farmers market.

---

## 14. Risks

| Risk | Mitigation |
|---|---|
| Stale content (the #1 church-website failure) | Calendar from Google Calendar; seasonal banners auto-expire; named content owner; "last updated" dates |
| Theological wording errors | Pastor reviews every page under `/about/`, `/worship/`, `/visit/`, and all outreach copy before publish |
| Single-maintainer dependency (Cody) | Markdown content, README + `MAINTAINING.md`, browser CMS later, second admin on repo |
| Breaking church email during DNS change | Inventory MX/SPF/DKIM before cutover; change only `www`/apex web records |
| Privacy (photos of kids, counseling tenant clients, pantry users) | Photo consent policy; no identifying images at pantry or counseling entrance |
| Over-engineering for the audience | Every feature must work without JS; keep nav to 6 items; usability test with older members |
