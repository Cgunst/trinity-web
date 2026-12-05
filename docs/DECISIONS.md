# Decisions log

| # | Decision | Why | Date |
|---|---|---|---|
| 1 | Astro 5, static output, content collections in `src/content.config.ts` (content-layer API) | Work order stack choice; typed schemas validate content at build | 2026-12-04 |
| 2 | Styling: plain CSS custom properties in `src/styles/tokens.css`; fonts self-hosted via @fontsource (Atkinson Hyperlegible + Literata); no Tailwind | Work order mandates no frameworks, no external font CDN | 2026-12-04 |
| 3 | Base path `/trinity-web/`, `site https://cgunst.github.io`; all internal links via a single `withBase()` helper in `src/lib/site.ts` | GitHub Pages project hosting; one-line switch at custom-domain cutover | 2026-12-04 |
| 4 | Google Calendar merge implemented as a separate `gcalEvents` collection merged with Markdown events at query time (`getAllEvents()` in `src/lib/events.ts`) rather than a single fused loader | Astro's content-layer glob loader can't be composed inline cleanly with a second async source; query-time merge gives identical UX. Loader code lives inline in `src/content.config.ts` because the content config runs in an isolated Vite context where sibling imports don't resolve | 2026-12-04 |
| 5 | ICS per event generated as build endpoints (`/events/<slug>.ics`) plus a full `/events.ics` feed; times serialized as UTC from America/Chicago inputs | Static hosting, works everywhere, no client JS needed | 2026-12-04 |
| 6 | Event category filters are plain links (`/events/?category=x`) rendered server-side — no client filtering JS | Works without JavaScript (work-order requirement); Lighthouse-friendly | 2026-12-04 |
| 7 | Floor plan is a placeholder inline SVG with `room-<mapId>` element ids, layer groups, and a plain HTML room table below | Keyboard/screen-reader accessible, deep-linkable, and the SVG can be replaced by a traced plan without code changes (MAINTAINING.md) | 2026-12-04 |
| 8 | Homepage seasonal banner hidden at build time AND by client-side date check | Stale deployments never show expired banners | 2026-12-04 |
| 9 | YouTube embed uses `youtube-nocookie.com` channel-uploads embed with a configurable video id in `site.json` (no API keys) | Work order requirement; exact embed method needs confirmation from AV setup | 2026-12-04 |
| 10 | Forms are static shells: honeypot field + `action="[[TODO: form endpoint]]"` + no-JS fallback pointing to phone/email; prayer form states it goes only to the pastor | GitHub Pages has no backend; endpoint choice pending (guardrail: no secrets in repo) | 2026-12-04 |
| 11 | All tenants seeded `listed: false` with a "Directory coming soon" state | Privacy guardrail: publish nothing without each group's permission | 2026-12-04 |
| 12 | All doctrinal/theological/communion content rendered as `[[TODO: pastor-written / pastor-approved]]` placeholders; only factual history (1852, 2016, 2027) written, dates marked for confirmation | Work-order doctrinal guardrail | 2026-12-04 |
| 13 | Years since founding computed (`current year − 1852`, = 174 in 2026), never "over 150 years" | Explicit work-order correction of the old site's error | 2026-12-04 |
| 14 | Nightly rebuild Action at 08:00 UTC | Keeps past events dropped and seasonal banner accurate without manual rebuilds | 2026-12-04 |
| 15 | CI quality gate: `astro check`, local link checker (`scripts/check-links.mjs`, verifies base path), Lighthouse CI thresholds (A≥95, P≥90, SEO≥95, BP≥95) on the 4 key pages, pa11y-ci WCAG2AA on all pages | Work-order quality gates | 2026-12-04 |
