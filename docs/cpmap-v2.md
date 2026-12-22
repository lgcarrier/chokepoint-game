# Multilevel maps · cpmap/2

[Furnace](../maps/official/furnace/furnace.cpmap) is the pilot map for V2. Play its bomb defusal mission from the official catalog or install the same file under **Additional maps**. The official catalog still contains 20 maps and 65 variants. Only the browser that installed the copy shows an extra local map.

## Choose a kit

The `kit` field determines the file structure and available missions. Both the industrial and landscape kits support 5v5 bomb defusal. A district map can pair hostage rescue with a solo mission.

- **`industrial/1`** suits maps built from simple volumes. The game generates the materials. The file size limit is 512 KiB.
- **[`landscape/1`](landscape.md)** bundles meshes, textures, and a custom loading screen in one file up to 48 MiB. Define visible geometry and collision triangles separately.
- **[`district/1`](district.md)** supports bomb defusal, hostage rescue, or a solo mission with three relays. One file up to 96 MiB contains the artwork, scenery, and objectives.
- **[`harbor/1`](harbor.md)** offers a solo mission and a practice course at a port. The package size limit is 32 MiB.

To play, drop the `.cpmap` file into [Additional maps](http://127.0.0.1:8768/#mods), confirm the installation, and select **Play**. Each browser keeps a separate library for the address and port you use.

## Try and edit a copy of Furnace

1. Run `npm start` and open [Additional maps](http://127.0.0.1:8768/#mods).
2. Drop in `maps/official/furnace/furnace.cpmap`. Click **Install**, then **Play**. The copy uses the ID `mod-furnace`. The official map keeps the ID `furnace`.
3. To create your own map, copy the file outside the repository and change `id`, `names`, `version`, and `author`. Choose any filename. The game accepts IDs such as `mod-my-factory`.
4. Check the copy with `npm run check:map -- /path/to/my-factory.cpmap` before installing it. Play on both teams and watch the bots. File validation alone cannot verify the final rendering or every match situation.

An exact copy of Furnace keeps its artwork and loading sequence. For an edited file, the `industrial/1` kit displays a generated floor plan and a generic loading sequence. Replays check both IDs and file hashes. Even a change in JSON whitespace produces a different hash.

## The `industrial/1` data format

The file contains a single UTF-8 JSON object up to 512 KiB. All keys are required, and the reader validates them at every level. Coordinates are in meters, with Y pointing up and Z pointing south. Write a position as `[x,y,z]` and a volume as `[xMin,yMin,zMin,xMax,yMax,zMax]`. Rotations are in radians. Packages cannot supply code, asset paths, URLs, or shaders.

| Field | Purpose |
| --- | --- |
| `format`, `id`, `version`, `author`, `names`, `description` | Use `cpmap/2` and the same metadata conventions as [V1](mods.md). |
| `world` | Set the world limits with `min` and `max`. List `bounds` in X min, X max, Z min, Z max order. Supply two pairs of points in `shadow` for shadow bounds. Maximum dimensions are 80 × 64 × 80 m. |
| `kit`, `seed` | Use `industrial/1` and an unsigned 32-bit integer. The engine generates textures, normals, materials, sky, and surface finishes. |
| `brushes` | An ordered list of 1 to 256 volumes. Each box contains `min`, `max`, `material`, and `castShadow`. Rendering, crate support, collision detection, and navigation all use these volumes. The sum of their footprints cannot exceed 24,000 m². |
| `sourceBrushes` | Set to `null` for a typical map. Furnace retains the 72 volumes from its original draft for inspection with `source=1`. Normal play uses the 74 corrected volumes, including 25 steps. The draft is for diagnostics only. |
| `environment` | Sun direction, color, and intensity, four sky and fog colors, and numeric rendering parameters. This first kit uses dry ground. |
| `art` | `equipment`, `signs`, and `skyline`. Each section accepts `null`. Keep purely visual details separate from solid volumes. |
| `audio` | Up to 16 sound sources in `emitters`, each with a position, range, and gain. The kit offers a breakable radio and a hum. Up to 32 zones in `floorOverrides` change footstep sounds by elevation. |
| `playerStart`, `zones`, `vantage`, `shots` | Starting position, horizontal sectors, vantage points, and 1 to 64 named views. Each view lists the camera position followed by its target. Their order defines the cinematic camera path. |
| `spawns`, `buyZones` | Five spawn points and one buy volume for each team, `OPS` and `MRC`. |
| `variants` | One `defusal` mission with two sites, `A` and `B`. Each site has a `zone` volume and 1 to 16 positions in `posts`. The first position is the planting target and must lie inside the volume. The others are defensive positions. |

The eight materials are `concreteWall`, `concreteFloor`, `industrialBrick`, `sheetMetal`, `metalGrate`, `steelCrate`, `hazardFloor`, and `darkSteel`. See [format.js](../maps/community/v2/format.js) and [art.js](../maps/community/v2/art.js) for field limits.

The route check looks for supporting surfaces and connections between levels using a height of 1.80 m, a radius of 0.32 m, and a step height of 0.42 m. The simulation then builds its own navigation graph and checks mission positions.

Both the industrial and landscape kits support bomb defusal. Neither includes moving doors or ladders. For hostage rescue in a single-level courtyard, use the [V1 format](mods.md).

## Rebuild the official package

[furnace.mjs](../tools/furnace.mjs) and [furnace-art.mjs](../tools/furnace-art.mjs) describe the scene using the reference volumes. The original Furnace modules remain in the source tree for comparison. The build copies only `furnace.cpmap` into this map’s official directory and checks its identity, bounds, variants, and hash. Other maps keep their own modules.

Run `npm run pack:furnace -- --check` to verify reproducibility without writing files. After intentionally editing the source definitions, run `npm run pack:furnace` to regenerate the JSON and update its hash in the registry. A content change removes explicit compatibility with older replays that lack a hash. Rerun the checks before allowing compatibility again.

## Compare two versions

Use the previous build `65f60dcad55648e4bc8c` as the reference. On the migration machine, `npm run serve:furnace-reference` serves the local copy in `.cache/furnace-reference/` on port 9450. Git excludes this copy, reports, and screenshots. On another machine, serve a saved copy of the previous build separately and adjust `CHOKEPOINT_REFERENCE`.

With Chrome and the test dependencies installed, start V2 with `npm start`. Run the following commands in a second terminal.

```sh
export CHOKEPOINT_REFERENCE=http://127.0.0.1:9450/
export CHOKEPOINT_URL=http://127.0.0.1:8768/
export CHOKEPOINT_CPU_CANVAS=1
npm test
npm run test:recordings
for mode in official installed; do
  unset CHOKEPOINT_INSTALL
  if [ "$mode" = installed ]; then
    export CHOKEPOINT_INSTALL=maps/official/furnace/furnace.cpmap
  fi
  CHOKEPOINT_REPORT=output/furnace/$mode npm run test:furnace:gameplay
  npm run test:furnace:fpv
  for q in low medium high ultra; do
    CHOKEPOINT_QUALITY=$q CHOKEPOINT_VISUAL_OUT=output/furnace/$mode/$q npm run test:furnace:visual
  done
done
unset CHOKEPOINT_INSTALL
```

- The visual test checks ten camera angles at 1,920 × 1,080 and compares geometry, textures, materials, lights, views, and rendering settings. `CHOKEPOINT_CPU_CANVAS=1` makes Canvas 2D texture painting consistent. The world still uses WebGL. With Chrome’s native settings, two texture pixels on the A sign can vary between identical loads. Unset this variable to inspect native behavior. `CHOKEPOINT_SANITY=1` compares the reference against itself.
- The first-person test checks ten frames, including one shot from each team. It compares the world, the Vintage arms and weapons, and the composite image separately. The test fixes the random sequence and excludes menus and HUD text.
- The gameplay test follows two 5v5 matches for one round each. It compares events, all ten players’ states at 4 Hz, collisions, surface sounds, 50 paths, crossings in both directions, and four scripted C4 outcomes.
- The replay test also checks that V2 can play a match recorded on the reference build. The `npm run test:browser` suite covers the launcher, both map formats, replays, and startup for all 65 missions.

These checks cover the sampled scenes and situations. Before moving on to another map, inspect the views and play a match at each site.
