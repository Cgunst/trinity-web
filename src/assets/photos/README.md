# src/assets/photos/

Only **consented, publishable** photos belong here.

- No people unless the photo policy (docs/PLAN.md §photo consent, council
  approval pending) allows it — never children, pantry clients, or counseling
  clients.
- **One intake path:** put originals in `/home/hermes/wo/trinity-photos-inbox/` (outside the repo) and run `npm run photos:import -- <file> <slug>`. **Never upload photos through the GitHub website** — the web editor skips the pre-commit hook, so a dirty file lands in public git history before CI can stop it. Inbox originals are never committed.
- Name files clearly: `chapel.jpg`, `great-room.jpg`, `main-entrance.jpg`,
  `pastor-gorte.jpg`, `farmers-market.jpg`.
- Every photo must have real alt text in the page that shows it — the build
  fails otherwise.
- **EXIF:** run `npm run exif:strip` before committing any photo (the
  pre-commit hook does this automatically for staged images). CI runs
  `strip-exif.mjs --check` and **fails** the build if a committed image still
  carries GPS or device metadata — stripping never happens in CI, because the
  original would remain in git history.
- **HEIC/HEIF are rejected** (iPhone default format). Convert to JPEG first.
- Reference material (evacuation maps, walkthrough notes) does NOT go here —
  see docs/FLOORPLAN-HOWTO.md.
