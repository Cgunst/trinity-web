# Cutover checklist — www.trinityhartfordwi.org from Wix to GitHub Pages

> **DOCUMENT ONLY. DO NOT EXECUTE without approval.** The checklist below records the agreed plan; DNS and domain actions are explicitly out of scope for Hermes.

## Before touching DNS

- [ ] Confirm who owns the `trinityhartfordwi.org` registration and where DNS is hosted (likely through Wix) — Cody + treasurer
- [ ] **Inventory email DNS records first**: MX, SPF, DKIM, DMARC for `info@trinityhartfordwi.org` and `mgorte@trinityhartfordwi.org`. Screenshot/export them. Email must keep working — only `www`/apex **web** records change.
- [ ] Confirm Wix subscription end date (avoid paying for months we don't need; avoid a hard cutover date that outlives the subscription)
- [ ] Council/pastor approval of site content is complete (Phase 4)

## Site changes in the repo (safe to prepare early)

- [ ] In `src/data/site.json`: flip `preview` from `true` to `false` — this removes the
      `<meta name="robots" content="noindex, nofollow">` tag and the "Preview — not yet the
      official Trinity website" banner on every page. Do this only at cutover, never before.
      Note: `public/robots.txt` is not honored at `cgunst.github.io/trinity-web` (only
      `cgunst.github.io/robots.txt` would count) — the meta tag is the real mechanism.
- [ ] In `.github/workflows/deploy.yml`, change the preview build and replace the `--preview`
      artifact assertion with a production assertion for the approved cutover. Keep link and artifact checks.
- [ ] In `astro.config.mjs`: set `site: 'https://www.trinityhartfordwi.org'` and `base: '/'`
- [ ] Search `src/content/` for hardcoded `https://cgunst.github.io/trinity-web/...` URLs and replace with root-relative paths
- [ ] Update `robots.txt` sitemap URL
- [ ] After explicit cutover approval, configure the custom domain in repository Pages settings and enable HTTPS when available. A `CNAME` file is ignored for a custom GitHub Actions Pages workflow.
- [ ] Verify every page in a local build at base `/`

## Redirects from old Wix URLs

GitHub Pages static compatibility pages can link or redirect in the browser, but do not emit HTTP 301 responses. If true 301 responses are required, separately approve an appropriate HTTP redirect service and verify the status codes. Until then, plan static compatibility pages with descriptive links:

- [ ] `/calender` (sic) → `/events/`
- [ ] `/services` → `/worship/`
- [ ] `/new-meet-our-pastor` → `/about/pastor/`
- [ ] `/about-us` → `/about/`
- [ ] `/trinity-community-center` → `/community-center/`

## DNS changes (the actual cutover)

- [ ] Point `www` CNAME → `cgunst.github.io` (keep proxied if behind Cloudflare)
- [ ] Apex `A` records → GitHub Pages IPs (185.199.108.153, 185.199.109.153, 185.199.110.153, 185.199.111.153) **only if** apex hosting is wanted; otherwise redirect apex → www at the DNS provider
- [ ] **Do not modify** MX/SPF/DKIM/DMARC records
- [ ] Wait for propagation; verify HTTPS enforced and email still delivers (send test to both addresses)

## After cutover

- [ ] Test old URLs redirect correctly
- [ ] Google Search Console: verify new property, submit sitemap
- [ ] Google Business Profile: update website URL
- [ ] Facebook page + YouTube channel descriptions: update website URL
- [ ] QR codes on TCC signage, market booth, Wi-Fi portal → update to production URLs
- [ ] Cancel Wix subscription after a week of stable serving
- [ ] Keep the cgunst.github.io prototype running until search results migrate

## Option: TCC on its own subdomain

A future `tcc.trinityhartfordwi.org` could serve a second GitHub Pages deployment (its own repo or a separate build output deployed to a second Pages site). It gets its own root URL and branding, but adds a second deployment, metadata, canonical/redirect work, and a coordinated release process. Alternatively, use a DNS-backed HTTP redirect service to send that hostname to the existing Community Center path. The redirect is simpler to maintain but changes the visitor's visible URL; a DNS record alone can't redirect to a URL path. The layout and `siteUrl(brand, path)` centralize the route boundary. Neither option is implemented or approved.
