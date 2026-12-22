# Harbor environments · harbor/1

A single UTF-8 JSON file up to 32 MiB contains two solo variants. In the mission, players disable three relays and then extract by boat. Practice includes a course and a shooting range. Replays are available only for team matches.

## Build a map

Use the [test fixture](../tests/harbor.mjs) as a reference for data types and check the limits in the [reader](../maps/community/v2/harbor-format.js). Include the common `cpmap/2` fields, an ID starting with `mod-`, and names and descriptions in French and English. List the `original` and `practice` variants in that order, both in the `solo` group.

- `world` sets the terrain bounds, shadow volumes, and water and ground elevations.
- `yard.pieces` lists scenery elements in build order. Define each paint before the elements that reference it. Keep collision volumes separate from purely visual scenery. The three `relay_node` objects correspond to the three objectives in declaration order.
- `yard` also describes the start, exit, zones, cover, sound sources, messages, and camera paths. `robots` provides the sprite sheets. `training` contains the course and shooting range data.
- `port` describes the animated backdrop. `apron` supplies wet surface and weather settings. The engine handles rendering and behavior.
- `presentation` contains the embedded base64 thumbnail, poster, and foreground strip, along with objective captions and loading screen settings. Use the dimensions and IDs accepted by the [artwork validator](../maps/community/v2/presentation.js).

Check the package with `npm run check:map -- /path/to/map.cpmap`, then drop it into **Additional maps**. After installation, reload the page and try both variants. Changing the title or ID should leave the terrain and game rules unchanged.
