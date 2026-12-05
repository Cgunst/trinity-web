# Floor plan intake — how to get me a real building map

This is what I (Cody) need to collect so the placeholder floor plan on
/community-center/map/ can be replaced with a real one. No special tools
needed — a phone camera and a walk through the building.

## Step 1 — Photograph the posted fire-evacuation maps

There should be a framed fire-evacuation map near each entrance (required in
schools — this building was one). Photograph every one of them, straight on,
with the flash on if the light is bad. Each map shows:

- every room with its room number
- corridors and stairways
- the marked exits and fire extinguisher locations

Save them as `evac-<entrance-name>.jpg` (e.g. `evac-main.jpg`, `evac-rear-north.jpg`).

⚠️ Don't worry about EXIF/GPS in these photos — the repo's EXIF guard strips
it automatically before anything is published.

## Step 2 — Walk the building and write down the room list

For each room on the evacuation map (or at least the ones we'll publish):

1. **Room number** as posted (e.g. "105", "Gym").
2. **What it's actually called now** (e.g. "Great Room", "Chapel") — the old
   school names and our current names may differ.
3. **Posted occupancy limit** if there's a sign by the door (a number like
   "49 persons max"). We only publish capacity that comes from a posted limit.
4. **Features you can see**: kitchen? sink? whiteboard? bleachers?
5. **Which door it's near**, and whether someone in a wheelchair can reach it.
6. Restrooms and drinking fountains / bottle fillers (location only).
7. The two road-facing main entrances, the two rear doors, and which one is
   the accessible entrance (push-button door opener? ramp?).

## Step 3 — Mark up one map (or just describe it)

Send me either:
- a marked-up evacuation-map photo (circle the accessible entrance, restrooms,
  fountains), or
- a plain-language description ("main entrance is the middle doors on the
  south side; accessible entrance is the west door by the ramp").

## Step 4 — Hand-off

Drop the photos in the repo under `src/assets/photos/` (or just AirDrop/email
them to me and I'll do it) with the room list in any format — a photo of a
notebook page is fine. I'll trace it into `src/assets/floorplan.svg` using the
existing `room-<mapId>` id convention, and the room pages/map/permits stay in
sync automatically because the build checks that every content room has a
matching SVG block and vice versa.
