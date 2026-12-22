# District maps · district/1

This kit supports team missions in bomb defusal and hostage rescue. A rescue map can include one or two solo missions. You can also offer a standalone solo mission. Install the map under **Additional maps** to access all variants in the package. Only team rounds support replays.

## File contents

A single UTF-8 JSON file up to 96 MiB contains the data and images. Set `format` to `cpmap/2` and `kit` to `district/1`. Give the `id` a `mod-` prefix. Include `names`, `version`, `author`, and `description`. Supply names and descriptions in French and English. The examples in [tests/district.mjs](../tests/district.mjs) illustrate the package structure and limits.

## Hostage rescue in a district

- Begin `variants` with `{"id":"hostage","group":"hostage"}`. The optional `standard` variant belongs to the `solo` group and includes its French and English names.
- `terrain` describes collisions, surfaces, indoor areas, spawn points, hostages, the rescue zone, and interactive objects. For solo play, it also supplies the three relays in order, the robot zones, and the extraction point. Set `robots` to the solo sprite sheets or to `null` if there is no solo mission.
- `world`, `climate`, `sun`, and `colors` define the world bounds and lighting. This configuration uses the `limestone` profile.
- `graphics` contains the scene, backdrop, and detail trees, along with materials, textures, and meshes. Concatenate the binary arrays, compress them with gzip, and encode the result in base64. List the uncompressed sizes in `sizes`, up to 256 MiB in total. Materials select built-in effects by index. Material order determines how overlapping surfaces render. A surface can specify a material for capturing indoor reflections.

## Alpine terrain and two solo missions

The `alpine` climate combines a `hostage` rescue mission with two `solo` variants named `restored` and `remaster`. Provide translations for both names and set the second solo mission’s saturation in `soloSaturation`. The first entry in `editions` serves the rescue mission and the second solo mission. The second entry serves the restored solo mission. Each edition contains `graphics`, `sun`, `colors`, and `weather`. The engine validates both on import. Uncompressed data must fit within 256 MiB per edition and 352 MiB in total.

List the collision surfaces in traversal order. Set `terrain.baseCount` to the number of surfaces to include in the restored version. The other variants use the full list. Each scene must contain three `relay_node` groups, each with a `relay_dynamic` child, as well as groups for doors and breakable objects and four movable lights. The local reflection probe is optional. The [terrain example](../tests/rural-fixture.js) and [import tests](../tests/district.mjs) show how these elements fit together.

## Hostage rescue in snow

The `loft` climate uses a single `hostage` variant. In `terrain`, specify the spawn points, convex cells for the buy and rescue zones, hostages, breakable objects, and ladders. The first ground layer can use the `snow` footstep sound. For each sliding door, specify its displacement, speed, closing delay, and control volumes. Name the corresponding scene groups with the object IDs.

List light fixture positions in `weather.fixtures`. The engine selects the fixtures closest to the camera or player. The scene root must contain two to four point lights, depending on the number of fixtures. See the [profile tests](../tests/loft-weather.mjs) and [mission example](../tests/loft-fixture.js).

## Port with hostage rescue and a solo mission

The `terminal` climate uses two variants, `hostage` and `standard`. They share terrain, rain, port scenery, patrol zones, and cameras. Relays appear during the solo mission. The `weather` block describes ground triangles, shelters, puddles, and basin boundaries. The game computes normals from the triangles.

List one to eight cameras in `monitors.feeds`. Each camera has a name, a position, and an orientation expressed as a unit quaternion. Several monitors can share one camera. In base materials, texture index −4 refers to the first camera, −5 to the second, and so on. The feeds show the live scene. The engine renders the foreground, frames the reflections, and computes spotlight shadows. The eight status panel images cover all combinations of the three relays.

See the [terrain tests](../tests/quay.mjs) and the [camera and rain tests](../tests/terminal-weather.mjs).

## Bomb defusal with two editions

With the `sandstone` climate, a package can provide an `editions` array alongside `variants`. Both variants use `defusal` as their group and objective. Give each a distinct name in French and English. The first ID is `defusal` and the second is `remaster`. Both editions share the terrain and loading artwork. Each defines its own `sun`, `colors`, `weather`, and `graphics` fields.

The game validates both scenes on import. At launch, it decompresses only the scene selected for play. The 256 MiB uncompressed limit applies to both scenes combined. The menu offers time of day and sandstorm controls. Both editions must include the scene groups for the crates defined in the terrain. See the [terrain tests](../tests/desert.mjs) and [lighting tests](../tests/arid-weather.mjs).

## Bomb defusal and a solo mission in an arid setting

With the `sandstone` climate, declare one `defusal` variant and one `standard` variant in the `solo` group. Omit the `editions` array. Both missions offer time of day and sandstorm controls. They share the scenery, indoor volumes, and shelters. Use the `terrain.ledge` coordinates and the `teamDetail` mesh to reserve a planting surface for team play. The zero-based mesh index counts direct children of the root present at startup, excluding late additions.

The solo mission uses `soloSaturation`, three relays, robot sprite atlases, and an extraction zone. For a `cirrus` sky, supply each lamp’s initial power and range in `weather.initial` before the lighting update. See the tests for [both missions](../tests/oasis.mjs) and the [package](../tests/district.mjs).

## Bomb defusal in a village

Choose the `clay` climate to combine industrial terrain with ceramic and masonry materials. Use `weather.sources`, `weather.color`, `weather.power`, `weather.radius`, and `weather.fade` to configure local lighting. Place four point lights at the scene root. The game adjusts their intensity based on distance to nearby fixtures and updates the selection as the camera moves. The [test terrain](../tests/factory-fixture.js) illustrates spherical buy zones and localized ambient sounds.

## Freight yard

The `rail` climate combines industrial terrain, depot lighting, and proximity-based sound cues. The `jet` and `wren` triggers each specify a position, a volume, a delay, and a repeat interval. Materials use a surface mask and a `clearance` value per vertex. The loading screen can use the `train` signal.

The `terrain.connector` crossing links two areas separated by a ledge. Place `upper` and `lower` on two reachable surfaces at the same X coordinate, with a height difference of 0.42 to 1 m and a horizontal gap of 0.5 to 2.2 m. Set `lanes` to define one to four jump positions spaced 1.5 m apart along the X axis. Bots follow the game’s collision rules. Obstacles marked `triggerOnly` open only when the bomb explodes at the associated site. See the [navigation tests](../tests/rail.mjs) and [ambience tests](../tests/rail-weather.mjs).

## Bomb defusal in a factory

The single variant `{"id":"defusal","group":"defusal"}` selects bomb defusal rules and the industrial material profile. Set `climate` to `harbour` or `overcast`. For `harbour`, supply `peaks` and `lamps` in place of `robots`. Each of the three mountain layers uses angles and heights. Four movable lights illuminate the fixtures nearest the camera or player. An empty list of sources leaves these lights off.

The terrain includes both sites, both teams’ spawn points, buy zones, and walkable surfaces. Doors and breakable objects reference named scene groups. Hazard zones and ladders use separate volumes. Set the lower world boundary below the lowest playable level. Fall recovery triggers six meters below that boundary.

See the [synthetic package](../tests/facility.mjs) and [terrain constraints](../maps/community/v2/factory-terrain.js). In the game, test both starting areas, doors from both sides, damage, and replay playback.

The `overcast` profile simulates a cloudy sky. Its `lamps` entries are rows of `[x, y, z, red, green, blue, intensity]`. You can exclude a decorative surface from the rays that measure light reaching characters. Doors can pivot, and buy zones can be spherical.

## Standalone solo mission

Declare a single variant `{"id":"standard","group":"solo","names":{"fr":"Mission solo","en":"Solo mission"}}` and set `climate` to `sandstone`. Each of the three relays has a `relay_node` group with a `relay_dynamic` child. The terrain supplies patrol positions, the extraction zone, sounds, and water volumes. Buttons specify which elevator to call. A door can remain locked or slide automatically. See the [validator](../maps/community/v2/canyon-terrain.js).

Place the halos in one scene group with four point lights. The engine uses the positions and colors of the four closest halos. For animated grass, `leafFlex` holds the weight of each vertex and `leafBreeze` holds the local direction of each instance.

## Custom loading screens

Supply base64 image bytes in `presentation` without a prefix. Keep the framing and dimensions expected by the [reader](../maps/community/v2/presentation.js). Provide a JPEG thumbnail in `cover` and a separate 1,672 × 941 WebP background in `poster`. The WebP foreground strip in `deck` measures 1,672 × 310 pixels. The optional WebP sprite sheet in `follower` measures 1,840 × 220 pixels. For solo play, `relays` holds three bilingual captions. You can specify the final destination in `exit`.

Character and effect IDs select animations built into the game. Files cannot include scripts or image URLs. To check a map, run `npm run check:map -- /path/to/map.cpmap`, install it in a test profile, and launch every variant. Test each team, solo play, and quality changes separately.
