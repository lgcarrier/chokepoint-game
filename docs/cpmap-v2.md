# Multilevel maps · cpmap/2

[Loading Yard](../examples/industrial.cpmap) is a small bomb defusal map with a raised platform, stairs and two sites. Install it through **Additional maps** to try the industrial kit in your browser. It stays separate from the official catalog.

## Choose a kit

The `kit` field determines the file structure and available missions. Both the industrial and landscape kits support 5v5 bomb defusal. A district map can pair hostage rescue with a solo mission.

- **`industrial/1`** suits maps built from simple volumes. The game generates the materials. The file size limit is 512 KiB.
- **[`landscape/1`](landscape.md)** bundles meshes, textures, and a custom loading screen in one file up to 48 MiB. Define visible geometry and collision triangles separately.
- **[`district/1`](district.md)** supports bomb defusal, hostage rescue, or a solo mission with three relays. One file up to 96 MiB contains the artwork, scenery, and objectives.
- **[`harbor/1`](harbor.md)** offers a solo mission and a practice course at a port. The package size limit is 32 MiB.

To play, drop the `.cpmap` file into [Additional maps](http://127.0.0.1:8768/#mods), confirm the installation, and select **Play**. Each browser keeps a separate library for the address and port you use.

## Try and edit Loading Yard

1. Run `npm start` and open [Additional maps](http://127.0.0.1:8768/#mods).
2. Drop in `examples/industrial.cpmap`. Click **Install**, then **Play**. The map uses the ID `mod-loading-yard`.
3. To create your own map, copy the file outside the repository and change `id`, `names`, `version`, and `author`. Choose any filename. The game accepts IDs such as `mod-my-factory`.
4. Check the copy with `npm run check:map -- /path/to/my-factory.cpmap` before installing it. Play on both teams and watch the bots. File validation alone cannot verify the final rendering or every match situation.

The `industrial/1` kit displays a generated floor plan and a generic loading sequence. Replays check both IDs and file hashes. Even a change in JSON whitespace produces a different hash.

## The `industrial/1` data format

The file contains a single UTF-8 JSON object up to 512 KiB. All keys are required, and the reader validates them at every level. Coordinates are in meters, with Y pointing up and Z pointing south. Write a position as `[x,y,z]` and a volume as `[xMin,yMin,zMin,xMax,yMax,zMax]`. Rotations are in radians. Packages cannot supply code, asset paths, URLs, or shaders.

| Field | Purpose |
| --- | --- |
| `format`, `id`, `version`, `author`, `names`, `description` | Use `cpmap/2` and the same metadata conventions as [V1](mods.md). |
| `world` | Set the world limits with `min` and `max`. List `bounds` in X min, X max, Z min, Z max order. Supply two pairs of points in `shadow` for shadow bounds. Maximum dimensions are 80 × 64 × 80 m. |
| `kit`, `seed` | Use `industrial/1` and an unsigned 32-bit integer. The engine generates textures, normals, materials, sky, and surface finishes. |
| `brushes` | An ordered list of 1 to 256 volumes. Each box contains `min`, `max`, `material`, and `castShadow`. Rendering, crate support, collision detection, and navigation all use these volumes. The sum of their footprints cannot exceed 24,000 m². |
| `sourceBrushes` | Set to `null` for a typical map. To compare a draft against the playable layout, supply an alternate set of volumes and add `source=1` to the game URL. |
| `environment` | Sun direction, color, and intensity, four sky and fog colors, and numeric rendering parameters. This first kit uses dry ground. |
| `art` | `equipment`, `signs`, and `skyline`. Each section accepts `null`. Keep purely visual details separate from solid volumes. |
| `audio` | Up to 16 sound sources in `emitters`, each with a position, range, and gain. The kit offers a breakable radio and a hum. Up to 32 zones in `floorOverrides` change footstep sounds by elevation. |
| `playerStart`, `zones`, `vantage`, `shots` | Starting position, horizontal sectors, vantage points, and 1 to 64 named views. Each view lists the camera position followed by its target. Their order defines the cinematic camera path. |
| `spawns`, `buyZones` | Five spawn points and one buy volume for each team, `OPS` and `MRC`. |
| `variants` | One `defusal` mission with two sites, `A` and `B`. Each site has a `zone` volume and 1 to 16 positions in `posts`. The first position is the planting target and must lie inside the volume. The others are defensive positions. |

The eight materials are `concreteWall`, `concreteFloor`, `industrialBrick`, `sheetMetal`, `metalGrate`, `steelCrate`, `hazardFloor`, and `darkSteel`. See [format.js](../maps/community/v2/format.js) and [art.js](../maps/community/v2/art.js) for field limits.

The route check looks for supporting surfaces and connections between levels using a height of 1.80 m, a radius of 0.32 m, and a step height of 0.42 m. The simulation then builds its own navigation graph and checks mission positions.

Both the industrial and landscape kits support bomb defusal. Neither includes moving doors or ladders. For hostage rescue in a single-level courtyard, use the [V1 format](mods.md).

## Test the example

Run `npm run check:map -- examples/industrial.cpmap` to validate the file and its routes. With the game running locally, use `npm run test:mods` to check installation and gameplay and `npm run test:recordings` to verify playback and detection of changed or missing packages.
