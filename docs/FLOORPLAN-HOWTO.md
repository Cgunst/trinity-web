# Floor plan intake — how to get me a real building map

This is what I (Cody) collect on site so the placeholder floor plan on
/community-center/map/ can be replaced with a real one. A phone camera and a
walk through the building is all it takes.

## Where the source material lives (NOT in this repo)

Evacuation-map photos and walkthrough notes are **reference material — they do
NOT go into this public repo.** Keep them in:

- your private repo (`Cgunst/hermes-skills` or lab-docs, private), or
- local storage on your machine.

Hermes reads them from there. Only the finished `src/assets/floorplan.svg`
gets committed — traced by Hermes from your reference material, containing:
rooms with numbers, corridors, exits, and the accessible route. **No metadata,
and no fire-equipment detail beyond exits and accessible routes.**

## Step 1 — Photograph the posted fire-evacuation maps

There should be a framed fire-evacuation map near each entrance (required in
schools — this building was one). Photograph every one of them, straight on,
with the flash on if the light is bad. Each map shows:

- every room with its room number
- corridors and stairways
- the marked exits and fire extinguisher locations

Save them to your private location as `evac-<entrance-name>.jpg`
(e.g. `evac-main.jpg`, `evac-rear-north.jpg`) — **do not commit them here.**
If you ever do commit a photo from your phone, run `npm run exif:strip` first
(or let the pre-commit hook do it) so GPS/device data is gone; CI fails the
build on any image that still carries EXIF.

## Step 2 — Walk the building and write down the room list

For each room on the evacuation map (or at least the ones we'll publish):

1. **Room number** as posted (e.g. "105", "Gym").
2. **What it's actually called now** (e.g. "Great Room", "Chapel") — the old
   school names and our current names may differ.
3. **Posted occupancy limit** if there's a sign by the door (a number like
   "49 persons max"). We publish capacity ONLY from posted limits — write the
   exact number.
4. **Features you can see**: kitchen? sink? whiteboard? bleachers?
5. **Which door it's near**, and whether someone in a wheelchair can reach it.
6. Restrooms and drinking fountains / bottle fillers (location only).
7. The two road-facing main entrances, the two rear doors, and which one is
   the accessible entrance (push-button door opener? ramp?).

## Step 3 — Mark up one map (or just describe it)

Send me either:
- a marked-up evacuation-map photo (circle the accessible entrance, restrooms,
  fountains) — kept in your private location, or
- a plain-language description ("main entrance is the middle doors on the
  south side; accessible entrance is the west door by the ramp").

## Step 4 — Hand-off

Keep the photos and notes in your private location (private repo or local
storage) and tell Hermes where they are. Hermes traces them into
`src/assets/floorplan.svg` using the existing `room-<mapId>` id convention and
commits **only that SVG**. The build verifies every room in
`src/content/rooms/` has a matching block in the SVG (and no orphan ids), so
the map, room pages, and event pages stay in sync automatically.
