# Gorge

Two hostages are in the hillside church. Spec-Ops start in the west square and bring them down to the sandy landing by the jetty. The Mercs start in the upper municipal courtyard. The three crossings sit at different heights, with a clear view along North Arch, rows of stalls in the covered market and a low approach under the corner store.

## Play locally

Run `npm start` and choose **All maps → Gorge**. The default is a clear afternoon with river mist. Select **Tropical rainstorm** and a time preset or any whole hour. The four entries in the map dialog inherit both settings.

- [Hostage Rescue](http://127.0.0.1:8768/chokepoint.html?map=gorge&variant=hostage) starts with five slots on each side. Approach each hostage, face them and hold **E** until they follow. Lead both onto the beach marked **E** on the plan.
- [Bomb Defusal](http://127.0.0.1:8768/chokepoint.html?map=gorge&variant=defusal) swaps the starts. Mercs attack the church courtyard (A) or the ground floor of the store (B). Use **5** for C4, then hold **E** at the site. Spec-Ops hold **E** to defuse.
- [Bell Tower Rescue](http://127.0.0.1:8768/chokepoint.html?map=gorge&variant=gorge_church_siege) and [Canyon Lockdown](http://127.0.0.1:8768/chokepoint.html?map=gorge&variant=gorge_high_ground_hold) are single rounds on Spec-Ops and Mercs respectively.

Use **WASD** to move, the mouse to look, **B** to buy at spawn and **3** to draw the knife. The covered bridge offers the most direct route into the alleys. The walk along the east bank lets you change from the market to the store without using the upper stairs.

![Gorge rescue plan showing the nine zones, crossings, starts, both hostages and the extraction landing](gorge-plan.svg)

## Layout against the mockup

The supplied south-bank view (`Gemini_Generated_Image_93c4e88f2ce87b79.jpeg`) establishes the relative positions of the nine zones. X increases east, Y up, Z south. The river runs toward the viewer at −5 m. The plan uses the collision footprints in [layout.js](../maps/official/gorge/layout.js). Labels show the elevation at a landing within each zone.

| Origin | Tested connections |
| --- | --- |
| West riverside square | North stair to the stepped town, east grade to the low footbridge |
| Stepped town | Upper switchback to North Arch, lower landing to the covered bridge |
| North Arch | West courtyard gate to the hillside church |
| Covered market | East stair to the alleys, separate riverside walk to the store |
| Low footbridge | Pier stair to the store |
| Corner store | Shop alley stairs to the residential terrace |
| East alleys | South steps to the church, gated stair to the municipal yard |
| Municipal yard | Short upper terrace to the church |

The first draft overlapped the church and the municipal yard. The yard now begins at X 78 with a 4 m connector to the church terrace. Both captives stand in the centre aisle at (65, 9.5, 9) and (67, 9.5, 12), clear of the pews. The extraction rectangle spans X 32.2–43.8 and Z 80.2–91.9, 1.5 m below the square. The stairs down to it are an additional route check. The market, church and shop have sheltered interiors. Other houses, upper balconies, boats and the river are scenery. Guardrails keep players on the banks and bridges.

The map uses the game's standing, crouching, jumping and weapon speeds. Each visible flight uses a continuous collision slope so the controller and followers can climb it. The timber stalls and pews use thin board colliders. The vehicle leaves clearance for low shots between the wheels. Defenders start with two church posts and one each at the arch, east alleys and store. The three outside posts move to the crossings when a hostage has a leader.

## Art and weather

The village uses the Nocturne material set, Chasm geometry batching, Cloister stonework and existing regional prop sets. Rock, canopy and palms draw on Whiteout, Bayou and Sandstone. The two falls feed a river using the Bastion water effect. The scene adds the church and belfry, three distinct spans, produce stalls, stilted shop, fishing boats and jetty. All 112 wall and parapet sections have 0.35 m kickplates. The 1,092 pieces, including the stair returns, share the dark stone batch.

The Basilique weather system and Isotope shelter map mask rain at the roofs. In the default afternoon light the fog starts at 45 m and ends at 160 m. Night brings up the lanterns and windows. The audio system places the falls, rapids, canvas and dock lines around the player. Running carries 17 m on the low bridge, 24 m on the timber deck and 26 m in the church.

### Gorge HD

The blue-green tiles link the river town’s three crossings. From North Arch, look for the clock and ribbed dome above the church gate. The market has painted trusses, pennants and produce stands. The low bridge leads to the signed grocer’s counter. A ceramic panorama marks the municipal yard. Below the bridges, rock shelves break up the falls and fishing nets and life rings mark the landing.

The map generates its own timber and octagonal tile materials in [finishes.js](../maps/official/gorge/finishes.js). Grain follows each board or brace. Normal, roughness and occlusion maps separate the pores and joints from the base colour. A height-aware texture records contact shadows and lantern pools so the bridge lighting stays on the correct level. At the shore, the same materials darken and become glossier near the waterline.

The floor builder partitions the deck into boards, joints and trim so there is only one walking surface to draw. The municipal lintel now has visible supports. Both changes keep the original collision surfaces. The artwork leaves the starts, sightline blockers, hostage locations, bomb sites and extraction rectangle in [layout.js](../maps/official/gorge/layout.js) unchanged.

## Opening times

Chrome keyboard runs used the first spawn on each side, seed 18, a knife, 1v1 and the standard 60 Hz test clock. Seconds start at the end of the freeze. Each crossing was measured near its midpoint. The church endpoint is inside the nave, and the store endpoint is inside the west entry. Starting at a different spawn or cutting corners can change these times.

| Destination | Spec-Ops draft | Measured | Mercs draft | Measured |
| --- | ---: | ---: | ---: | ---: |
| Church | 13.80 | **15.70** | 5.00 | 4.70 |
| North Arch | 9.20 | **11.55** | 7.20 | 7.15 |
| Covered market | 8.00 | 7.50 | 5.20 | **7.30** |
| Corner store | 9.00 | **7.75** | 7.60 | 7.35 |

Bold times exceed the draft's ±0.5 s tolerance. The high crossing retains the west switchback in the mockup. The east spawn reaches the market through the municipal gate.

The real-time keyboard run took **25.22 s** from recruiting the second hostage to extracting both, or 26.40 s from the first. The fixed-clock test took 25.32 s and 26.83 s respectively. The draft allows 16.5 ± 0.8 s. Even an idealised path from the first hostage through the west stair landing at Z 24 to the closest corner of the extraction zone covers at least 107 m horizontally. At the requested follower speed of 4.9 m/s that takes about 21.9 s via North Arch, before the turns. Meeting the draft time would require changing the route, objective placement or follower speed.

## HD verification

The local comparison uses `e32e9bd78eabe707013a` before and `37512f954872ab6dd79a` after, with the same engine and other maps. The 34 camera pairs use the hostage variant, Vintage, seed 1972, default daylight, fixed High and a 1920 × 1080 drawing buffer. The 20-view comparison and the silent tour use staged cameras with gameplay paused.

| Measurement | Before | Gorge HD |
| --- | ---: | ---: |
| Scene triangles | 758,880 | 454,332 |
| Scene meshes | 55 | 51 |
| Renderer textures at capture | 112 | 107 |
| Compiled programs at capture | 100 | 104 |
| 15 s fixed High rainstorm, average FPS | 59.98 | 59.56 |
| 15 s adaptive High rainstorm, average FPS | 59.85 | 59.85 |

The triangle count measures the level scene graph. Per-frame work depends on the view and effects. On an Apple M1 Max, a separate three-minute 5v5 Chrome rainstorm run at fixed 1080p High averaged **59.78 FPS** across play, spectating and round transitions. Median, 95th and 99th percentile frame times were 16.7, 19.7 and 23.3 ms. The slowest second was 51 FPS. Of 10,761 frames, 20 exceeded 33.4 ms, including a 101.8 ms hitch at round end. This measures one desktop setup. Physical mobile devices and human match balance remain untested.

All 518 automated tests passed, including the 27 focused Gorge and catalogue checks. These cover floor surfaces, wood grain orientation, contact shading, route clearance and shelter. Chrome loaded all four missions at High. The French launcher propagated the 24 hour choices. Clear and storm views at default time and 22:00 showed dry floors in the church, market and shop. Replay restored the selected storm and hour.

The real-time keyboard test took three attempts. The recorded run missed a turn in town. The next run reached the church, where the defender killed the player. A faster pickup at the pews brought both hostages to the dock, 25.18 s after the second one began following. Footsteps and outdoor ambience were audible in a game audio sample.

Fixed-clock 1v1 Chrome rounds also covered the combined workspace build `75699df5dd9d472420aa`. Its updated combat code exposed an ambiguous test message when the escort died on North Arch. The keyboard test now distinguishes elimination from a movement timeout, brakes briefly and releases **E** once each hostage follows. Both HD builds passed the revised test with the same opponent and seed. Spec-Ops rescued both hostages. Mercs planted at each site in separate rounds and the defenders defused both bombs.

## Earlier layout verification

The local review build is `36d009e64eca4a6fac1d`. The 1080p tour uses staged cameras with gameplay paused. The opening and objective checks use keyboard input, with no position, health or objective overrides. The standard package `201b99d0a6adf5252655` contains the same Gorge modules and passed the three fixed-clock objective runs again.

- The standing capsule passed the twelve connections in both directions and the dock stairs with 2.1 m headroom checks. The navigation graph has one component. All ten starts reach the objectives, and 900 standing, crouching and shoulder-offset sightline checks found no direct view between spawns.
- All four entries loaded. In three real-time 1v1 attempts, the defender stopped the first two at the church and on North Arch. Faster turns and shorter stops at the pews let the player escape with both hostages on the third run. In two fixed-clock rounds the player planted at A and B and bots defused both bombs. Eight bot-only rounds with Scripted and V3-B finished with zero route failures or stalled movement. Seven ended by elimination and one by detonation.
- Clear skies and tropical rain were checked at the default and all 24 hours. In-game captures confirmed moving rain on North Arch and sheltered floors in the church, market and store. The French and English launchers and a 390 px viewport were checked. Audio checks covered source levels, shelter attenuation, restart and a listening sample of steps and river ambience.
- On an Apple M1 Max in Chrome, a 15 s 5v5 rainstorm sample at fixed 1920 × 1080 High averaged 59.0 FPS. Median, 95th and 99th percentile frame times were 16.7, 19.4 and 27.2 ms. Adaptive High averaged 59.7 FPS and went as low as 1536 × 864. This sample covers a route toward the market. It does not establish performance on other devices or human match balance.

## Repeat the checks

Run `npm test` for geometry, objectives, materials, weather and shared regressions. With the local build running, use the following checks from the repository root.

```sh
node tests/launcher.cjs
node tests/missions.cjs gorge
node tests/gorge-browser.cjs
node tools/solo-validation.mjs --filter gorge --jobs 1 --report output/gorge/solo.json
```
