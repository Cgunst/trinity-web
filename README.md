# Trinity-web — website prototype

Static website prototype for **Trinity Ev. Lutheran Church (WELS)** and the **Trinity Community Center** in Hartford / Town of Herman, Wisconsin. Built with [Astro](https://astro.build), plain CSS design tokens, and self-hosted fonts. Content lives in Markdown — no code changes needed for events, rooms, tenants, or pages.

- Prototype URL: https://cgunst.github.io/trinity-web/
- Planning doc: [`docs/PLAN.md`](docs/PLAN.md) · Archived work order: [`docs/WORK-ORDER.md`](docs/WORK-ORDER.md)
- Maintenance guide: [`MAINTAINING.md`](MAINTAINING.md) · Outstanding content: [`CONTENT-TODO.md`](CONTENT-TODO.md)
- Deployment decisions: [`docs/DECISIONS.md`](docs/DECISIONS.md) · Production cutover checklist: [`docs/CUTOVER.md`](docs/CUTOVER.md) (document only — do not execute)

## Run locally

```bash
npm install
npm run dev        # http://localhost:4321/trinity-web/
npm run build      # outputs dist/
npm run preview    # serve the built site
npm run check      # astro check (type checking)
npm run links      # verify internal links in dist/ (build first)
```

## Deploy

Push to `main` → GitHub Actions builds and deploys via `withastro/action` + `actions/deploy-pages` (`.github/workflows/deploy.yml`). A nightly rebuild keeps date-based behavior (event drop-off, seasonal banner) fresh. The quality gate (`.github/workflows/quality.yml`) runs `astro check`, an internal link checker, Lighthouse CI, and pa11y-ci.

The public preview builds with approved Markdown events and the enabled public Google Calendar feed. If the feed is unavailable, approved Markdown events remain. See the [maintenance guide](MAINTAINING.md) for feed handling and privacy rules.

## Principles

- Core information (times, addresses, events, contacts) works with JavaScript disabled.
- No doctrinal/theological copy without pastor approval — placeholders are marked `[[TODO: pastor-written / pastor-approved]]`.
- No photos or names of members, children, pantry clients, or counseling clients without explicit consent.
- No third-party trackers or cookies.
