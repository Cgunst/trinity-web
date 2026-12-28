# Floor plan intake — private reference, public schematic

## Collect privately

On site, confirm the public room name and number, posted capacity, public amenities, accessible routes, restrooms, entrances and parking. Record who verified each fact. Photograph evacuation maps only as private reference; store originals and notes in approved private local storage, never in this repository, any branch, a GitHub upload, `public/`, or the website photo inbox. Never record or publish member/child/client identifiers. Avoid any non-public area, internal system details, or information unnecessary for ordinary visitors.

## Check the directory without a drawing

The spaces page and map preview use the same room records. The list is alphabetical, not spatial. Without JavaScript the links go to details with a phone number and a draft email. With JavaScript, selecting a name reveals the inquiry under it. A link such as `?room=great-room#listed-great-room` selects only a matching record. Neither a selection nor a draft reserves space. Keep room names labeled as drafts until approved. In print, keep names and confirmation status but omit interactive controls.

Use a separate test copy for the illustration check. Make a synthetic SVG containing one inert group per public `mapId` and no building layout. Run the fact check, build and link checks, serve that output locally and run `TRINITY_TEST_TRACE=1 node --test tests/map-browser.mjs`. Confirm the asset is an external image and the directory still works. Do not include the test image in the publishable tree.

## Review the public derivative

Before publishing, have Cody review the finished public schematic and compare its visitor-facing details on site. Include only approved public rooms and visitor-facing details. Do not reproduce the evacuation map, staff/key-only spaces, security systems, emergency equipment or sensitive route details. Omit unconfirmed facts and give clear text-based visitor instructions separately. The current map is explicitly non-navigational; it has no preview door/parking/amenity toggles. The HTML list remains useful without JavaScript.

If a reviewed decorative schematic is approved, export it to `src/assets/floorplan.svg` as plain geometry. It is loaded as an inert image, not inlined into the page. In room frontmatter set a unique bare `mapId` (e.g. `great-room`); the optional schematic uses one `<g id="room-great-room">` for that room. The interactive room list and `?room=great-room` also use the bare ID. Do not include scripts, links, embedded images, metadata, private comments, XML processing instructions, duplicate IDs or orphan `room-*` nodes. Keep the simple allowed geometry and text elements only. Run `npm run facts`, static build/link gates, and map browser regression with a synthetic trace before enabling any accepted derivative.
