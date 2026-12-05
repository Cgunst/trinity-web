# Public photo assets

Only approved, consented photos may be published here. Never include member or child names/photos, pantry or counseling client identifiers, evacuation maps, or private notes. The [image dependency assessment](../../../docs/PHOTO-DEPENDENCIES.md) clears only Cody’s own approved JPEG/PNG phone photos on the verified lockfile.

Set `PHOTOS_INBOX` to the approved private directory outside Git and use `npm run photos:import -- <file> <slug>`. The importer sanitizes and orients the image before writing, keeps real alpha as PNG, otherwise writes JPEG, and refuses collisions. Convert HEIC/HEIF before intake. Never upload photos in GitHub’s web UI or stage a raw original. Add meaningful alt text for the actual image before connecting its slug.

The pre-commit hook **checks staged bytes** and never re-stages or rewrites a photo. A failed check means stop and repair the local asset before staging again. CI checks only; it cannot remove raw originals from public Git history. See [Maintaining](../../../MAINTAINING.md) and [floor-plan intake](../../../docs/FLOORPLAN-HOWTO.md).
