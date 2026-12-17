# Trinity church and community center website

Trinity Ev. Lutheran Church and Trinity Community Center in Wisconsin share one Astro site. Visitors can find the right calendar without sorting through the other organization’s events. Each calendar links to the other, and approved Markdown events remain available if the public Google Calendar feed fails.

**Status:** [Public preview](https://cgunst.github.io/trinity-web/), not a production cutover. The preview asks search engines not to index it, but anyone with the link can read it. Live deployment and feed availability are unverified in this repository review.

## Start here

- **Editors:** use the [content tracker](CONTENT-TODO.md) and [maintenance guide](MAINTAINING.md). Event, room, tenant and page records live in `src/content/`. Keep unpublished material out of the repository, including drafts. Doctrinal copy needs pastor approval.
- **Reviewers:** use the [documentation index](docs/README.md) for approval materials, design decisions and the review walkthrough.
- **Maintainers:** start with the local checks below. See the [full gate instructions](MAINTAINING.md#local-gate-quickstart) for browser and print tests.

## Run locally

Use Node.js 22 to match the workflow. `npm ci` installs the locked dependencies and sets up the repository’s Git hooks.

```bash
npm ci
npm run dev  # http://localhost:4321/trinity-web/
```

Stop the development server before previewing the built site:

```bash
npm run check
npm run facts
npm test
npm run exif
npm run build
node scripts/check-links.mjs --dist dist --preview
npm run preview
```

## How publication works

The [quality workflow](.github/workflows/quality.yml) tests a production-mode build, including accessibility, print and mobile performance. The [deployment workflow](.github/workflows/deploy.yml) runs on pushes to `main`, on a nightly schedule and by manual request. After quality checks pass, it builds the public preview from `main`, checks the preview in `dist/` and sends that same artifact to GitHub Pages. A passing production-mode test does not switch the live domain.
