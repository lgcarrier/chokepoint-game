# Additional maps · cpmap/1

For overlapping surfaces, stairs, and the Loading Yard example, see the [V2 guide](cpmap-v2.md).

Players can install a `.cpmap` file locally from the menu. The `cpmap/1` format describes an outdoor courtyard, its obstacles, and one or two missions. Chokepoint supplies the characters, animations, weapons, sounds, rendering, and game rules.

## Try a map

1. Open the game on `localhost`, `127.0.0.1`, or an HTTPS page. Select **Additional maps**.
2. Drag [kiln-gardens.cpmap](../examples/kiln-gardens.cpmap) onto the drop zone or click **Choose file**. Check the map name, listed author, version, and available modes.
3. Click **Install**, then **Play**. Try both **Bomb defusal** and **Hostage rescue**.
4. Return to **Additional maps** to disable or remove the map.

The game stores maps in IndexedDB for the current browser profile and the exact address where you opened the game. Switching ports or browsers, or clearing site data, can leave you with an empty library. Keep your own copy of each version. Once you confirm an update, it replaces the previous version. Replays require the exact file, including spaces and line breaks.

## Create an original map

Copy the example to a folder of your own. Open it in a text editor, give the map a new ID, and move a block. From the project root, run the validator with Node.js.

```sh
node tools/check-mod.mjs examples/kiln-gardens.cpmap
```

Replace the example path with the path to your new map. For editing assistance, associate the [JSON schema](mods.schema.json) with the `.cpmap` extension in your editor. The validator also checks text, geometry, and routes using the same reader as the game. You can then load your file from the menu without rebuilding the game or editing the official map registry.

## The cpmap/1 format

The file contains a single UTF-8 JSON object up to 64 KiB. All listed fields are required. The reader rejects unknown fields.

Coordinates are in meters on the horizontal XZ plane. Viewed from above, X increases to the right and Z increases downward. The courtyard center is `[0,0]` and the ground is at `Y = 0`. Write a point as `[x,z]` and a rectangle as `[xMin,zMin,xMax,zMax]`.

| Field | Contents |
|---|---|
| `format` | Always `"cpmap/1"`. |
| `id` | A stable ID of up to 48 characters. Start with `mod-`, followed by hyphen-separated groups of lowercase ASCII letters or digits. Include the creator’s name to reduce the chance of duplicate IDs. |
| `version` | Three numbers separated by periods, each one to four digits long, such as `"1.0.0"`. Update the version when the content changes. |
| `author`, `names`, `description` | Limit the author name to 60 characters, each title in `{"en":"Kiln Gardens","fr":"Jardins des fours"}` to 48 characters, and each description to 180 characters. The description can be a single string or an `en` and `fr` pair like the titles. Use single-line plain text starting with a letter or digit. |
| `size` | `[width,depth]`, two integers from 20 to 80. The engine adds the ground and all four perimeter walls. |
| `blocks` | 0 to 192 solid volumes, such as `{"area":[-2,-3,2,-1],"height":2.5,"material":"stone"}`. Each horizontal side must be at least 0.25 m long. Height ranges from 0.5 to 12 m. Choose from `stone`, `terracotta`, `zinc`, `wood`, and `steel`. The sum of all block footprints must stay within 70% of the courtyard area. |
| `spawns` | Two lists named `OPS` and `MRC`, each with five spawn points. |
| `buyZones` | One rectangle per team, using the same keys. Each side must be at least 2 m long. Each spawn point must lie at least 0.25 m inside its zone. The zones must be separate. |
| `variants` | A list containing one or both of the variants below. Include each mode at most once. |

### Bomb defusal

```json
{"id":"defusal","sites":{"A":[-21,-12,-13,-4],"B":[13,-12,21,-4]}}
```

Sites A and B are separate rectangles. Neither may overlap a buy zone. The center of each site is a navigation target. The engine marks the sites on the ground and calculates guard positions.

### Hostage rescue

```json
{"id":"hostage","hostages":[[-16,13],[-13,13],[13,13],[16,13]],"rescue":[-6,-25,6,-20]}
```

Place four to six hostages outside the rescue rectangle. Its center is the destination. The rescue zone may overlap the OPS buy zone.

### Routes and clearance

- Make each side of the bombsites and rescue zone at least 3 m long. Keep all zones at least 0.25 m from the perimeter walls.
- Limit the sum of the horizontal perimeters of all blocks to 3,200 m. Avoid overlapping blocks and surfaces that lie in exactly the same plane.
- Leave at least 1 m between starting positions and between each position and the perimeter walls. Keep spawn points, hostages, and objective centers more than 1 m from blocks.
- Connect all positions with clear paths. The reader checks connectivity on a 0.5 m grid with 0.65 m of clearance around blocks. Allow at least 2 m of corridor width for teams to pass one another.
- Play each mode, then watch both teams as a spectator. Check actual routes, sightlines, cover, and objectives.

## Limits and distribution

This first format supports rectangular blocks resting on the ground and the two missions described here. Stacked floors, moving doors, ladders, scripted objectives, and custom assets require additional engine features and an extended format. The reader rejects unknown extensions. A file cannot contain executable code, archives, or external asset references.

The game uses format validation and a SHA-256 hash to detect file changes. It does not verify the author’s identity. For a private demo, keep the file outside the repository and the directory served by the web server. Import the map into your own browser and share only the video. Anyone who receives the playable file also receives the map data.

## Reader tests

- `node tests/mods.mjs` checks the format, limits, error cases, single-mode variants, and objective conversion.
- `node tests/launcher.cjs` checks local map management through the menu.
- `node tests/mods-browser.cjs` assigns a new ID to the example, installs it through the French menu, and checks that the game rejects an invalid update. It opens both missions from the map details, checks the player’s view, and watches bot movement in spectator mode. The 70 test routes connect all ten spawn points to both bombsites, all four hostages, and the rescue zone.

Browser tests require Playwright and a running server. Set `CHOKEPOINT_URL` if the server address differs from `http://127.0.0.1:8768/`. The tests use a temporary browser profile and leave the maps in your regular profile untouched.
