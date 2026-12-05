# Floor plan intake — private reference, public schematic

## Collect privately

On site, confirm the public room name and number, posted capacity, public amenities, accessible routes, restrooms, entrances and parking. Record who verified each fact. Photograph evacuation maps only as private reference; store originals and notes in approved private local storage, never in this repository, any branch, a GitHub upload, `public/`, or the website photo inbox. Never record or publish member/child/client identifiers. Avoid any non-public area, internal system details, or information unnecessary for ordinary visitors.

## Review the public derivative

Before publishing, have Cody review the finished public schematic and compare its visitor-facing details on site. Include only approved public rooms and visitor-facing details. Do not reproduce the evacuation map, staff/key-only spaces, security systems, emergency equipment or sensitive route details. Omit unconfirmed facts and give clear text-based visitor instructions separately. The current map is explicitly non-navigational; it has no preview door/parking/amenity toggles. The HTML list remains useful without JavaScript.

If a reviewed decorative schematic is approved, export it to `src/assets/floorplan.svg` as plain geometry. It is loaded as an inert image, not inlined into the page. In room frontmatter set a unique bare `mapId` (e.g. `great-room`); the optional schematic uses one `<g id="room-great-room">` for that room. The interactive room list and `?room=great-room` also use the bare ID. Do not include scripts, links, embedded images, metadata, private comments, XML processing instructions, duplicate IDs or orphan `room-*` nodes. Keep the simple allowed geometry and text elements only. Run `npm run facts`, static build/link gates, and map browser regression with a synthetic trace before enabling any accepted derivative.
