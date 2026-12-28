# Ruelle

## Design and reference

The supplied Plateau cutaway (`Gemini_Generated_Image_1d6624841fbb1d53.jpeg`, draft 1.0.0) sets the visual target. Its open ceilings reveal rooms for review. In the game, the shop, flat, sky corridor and underground passage have real ceilings. The flat has an open well looking down on B. The south intersection and its two vans face the tree-lined northern plaza. Defenders start north in Bomb Defusal. In Hostage Rescue the teams trade ends so the two shopkeepers must cross the street to safety. The two one-round missions use A and begin on opposite sides.

The blockout uses metres, +Y up and +Z south. The 100 m square, 3.4 m upper storey, −3.5 m cellar and site centres (20,36) and (78,30) come from the written draft. Street widths, corners, stair radii and the atrium are authored. The bridge extends west to x36 to meet the gallery, since x44 would leave an 8 m gap. A separate iron stair at Mid and one at B implement the two approaches in the text. South reaches Mid through the cellar. A retaining wall across the street exit screens the two spawns. The passage tests follow the drawing independently of the navigation graph.

- North to A through the triplex gap, to Mid through the alley mouth and to the northeast street, then through the delivery door to B.
- Mid to A at the yard gate and up the spiral to the apartment. Continue west to A over the gallery or east down the inside stairs.
- South to the west lane and through the driveway to A. South to the basement and back out at Mid or the east service stairs. South to the east street, then to B via the storefront or to the upper flat via the iron stair.

Target desktop WebGL, 1920 × 1080 High, 60 Hz frame budget. Use native standing/crouching bodies, buying, weapons, combat and objectives. Check legibility at eye level in clear late afternoon and night rain. Preserve the silhouette of the iron scrollwork, red and ochre brick, sage trim, wooden balconies, autumn foliage and red-striped storefront. Reuse the game's procedural materials and models. No textures taken from the drawing.

## Playing Ruelle

From **All maps → Ruelle**, choose **Clear skies** or **Rainstorm**, then the default autumn afternoon, a preset or a custom hour (00–23). The settings carry through to all four activities and to **Replay**.

- **Bomb Defusal** has two ground-level sites. Use the wooden gallery for a crossfire on A and the upstairs opening for a view of B. The shop stair and the Mid stair lead to separate upper rooms.
- **Hostage Rescue** starts Spec-Ops at the vans. Lead both shopkeepers out of the dépanneur to the south intersection.
- **Plateau Sweep** starts the defender in the furnished passage over the alley. Protect A.
- **Back-Alley Split** starts the attacker at the south intersection with the C4. Follow the basement to the left stair and turn into the yard.

Use **WASD** and the mouse, **B** to buy, **Shift** to walk quietly, **3** for the knife, **5** for C4 and hold **E** to plant, defuse or escort. See the [full controls](player-manual.md#controls).

![Street, bridge and cellar routes on Ruelle](ruelle-plan.svg)

## Geometry and sound

Chokepoint uses a 0.32 m player radius, 1.829 m standing height and 1.68 m standing eye level. The route tests sample at least 2.1 m of headroom. Seven stair flights use their tread cross-sections to build continuous collision ramps. Ironwork encloses locked space below both half-turn stairs. The lower gallery is walkable. Uppermost balconies and buildings outside the perimeter are scenery. Rendered windows on closed residences stay solid. The bridge windows above the sill and the opening over B allow gunfire. The shop awning and shed roof overhangs shelter players from rain.

The construction kit reuses Basilique’s Québec street furniture, cases, trees and autumn weather, Marquee vans, Line 42’s floor tile, industrial asphalt and concrete, and Nocturne’s mesh batching. A single dark stone batch supplies 0.35 m baseboards to 98 wall volumes, including jamb returns and bands stepped along the stairs.

The surface under the player's feet sets the running cue and bot hearing distance. Asphalt carries 18 m, sidewalk concrete 19 m, store tile 21 m, wood 25 m, cellar concrete 27 m and iron 28 m. Cellar steps use short early reflections. Walking suppresses the running cue. The bots open with two defenders on each site and one in Mid. Attack plans split between the long lane and galleries, take the storefront and upper flat, or wrap through the cellar. Utility use remains with the game's bot logic.

## HD art and lighting

The cardinal mural marks the turn toward the dépanneur. The red awning, Québec grocery labels and hanging aisle signs lead through the shop to B. The triplexes around A have pressed tin cornices, stained glass, flower boxes and timber galleries. Follow the overhead wires past the iron stairs to Mid. The apartment has framed prints and a reading nook, the passage has inlaid floors and the boiler room has meters, pipe joints and service markings.

Ruelle generates the artwork locally. The 1024 × 1024 running-bond brick and two 512 × 1024 wood finishes share their joint patterns across colour, normal and packed surface maps. Separate 2048 × 2048 sheets hold the windows, storefront artwork and murals. A 2048 × 4096 atlas carries signs. The 512 × 1536 lighting texture stores lamp spill and contact shadows for the cellar, street and upper floor. In storms, the pavement shader uses roof heights to keep sheltered areas dry and approximates the awning reflection on wet patches from the camera angle.

The HD scene measured 418,338 triangles in 53 map meshes, up from 383,643 in 50. These counts exclude players, weapons and post-processing. The layout test fingerprints the original collision volumes, stairs, cover, objectives and other layout data so an art change that affects play is easy to spot.

## Travel times

Measured from rest at the first spawn with the native 60 Hz controller, knife drawn (6.86 m/s), without combat or buying. Each destination is a fixed point, using site centres for A and B. The route test tries paths generated from each end and keeps the fastest completed sprint. Other player routes can produce different times.

| Destination | Spec-Ops measured / draft (s) | Mercs measured / draft (s) |
| --- | ---: | ---: |
| A | 5.50 / 5.2 | 9.90 / 13.4 |
| B | 6.95 / 7.3 | 11.60 / 13.5 |
| West gate | 7.60 / 7.8 | 8.98 / 9.2 |
| Mid | 4.02 / 4.2 | 7.88 / 8.3 |
| Storefront | 7.12 / 7.3 | 9.55 / 9.5 |
| A to B | 12.12 / 12.5 | — |
| South via cellar and yard gate to A | — | 10.37 / 12.4 |

The Spec-Ops distance ratio is 0.798. Both directions between sites timed at 12.12 s. Three Mercs runs land outside the proposed tolerance. The draft places both the west gate and the store entrance about 14 m from their plant marks. Each straight run takes about two seconds with the knife. The open approaches and balcony sightlines in the drawing are retained. Going via the west gate takes 11.00 s to A. The cellar route takes 12.60 s with a KZ-47. Balance still needs human play.

## Reproducing the checks

Run the controller and timing tests in the project root. The optional strict mode reports the three differences above as failures.

```sh
node --test tests/ruelle.mjs tests/ruelle-hd.mjs tests/ruelle-timings.mjs tests/catalog.mjs
node tests/ruelle-timings.mjs --strict-targets
```

Start the packaged game with `npm start` and run these in a second terminal. Set `CHOKEPOINT_URL` if the server uses a different port. Use separate `CHOKEPOINT_SHOTS` directories to retain runs across builds.

```sh
node tests/ruelle-play.cjs
MEASURE=1 node tests/ruelle-browser.cjs clear rain midday night
CHOKEPOINT_SHOTS=output/ruelle/details DETAILS=1 node tests/ruelle-browser.cjs clear night
node tools/solo-validation.mjs --filter ruelle --jobs 1
```

The first script sends keyboard and mouse events with a fixed match clock and one active opponent. It checks both plants, hostage escort, next rounds, solo entries and replay settings. The browser checks capture 21 repeatable views per condition and check exposed and covered surfaces. The optional frame sample uses the live clock. `DETAILS=1` switches to 12 close-ups, so use a separate capture folder. The last command runs full teams under the scripted and ML bot policies.
