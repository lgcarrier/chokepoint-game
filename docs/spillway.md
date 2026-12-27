# Spillway

[Play Bomb Defusal](http://127.0.0.1:8768/chokepoint.html?map=spillway&variant=defusal) · [Hostage Rescue](http://127.0.0.1:8768/chokepoint.html?map=spillway&variant=hostage) · [High Water](http://127.0.0.1:8768/chokepoint.html?map=spillway&variant=spillway_penstock_watch) · [Grid Down](http://127.0.0.1:8768/chokepoint.html?map=spillway&variant=spillway_powerhouse_breach)

Run `npm start` in the game checkout. Select **Spillway** (**Déversoir** in French) in **All maps**. Choose clear skies or a rainstorm and keep the authored morning, pick a preset or select any hour from 00 to 23. All four activities inherit those settings.

WASD moves, the mouse aims, B buys and 3 equips the knife. As the Mercs' carrier, press 5 and hold E in a marked plant area. As Spec-Ops, hold E to defuse. In Hostage Rescue, use E to recruit the four workers at the lower apron and lead them to the control station. High Water starts a Spec-Ops defender on the bridge. Grid Down gives the Mercs player the C4. Both solo missions target B.

## Reference and route contract

The supplied perspective mockup looks north from above the apron. Its landmarks and the draft 1.0.0 connections define the layout. Dimensions are in world metres, Y up and +Z south. The 110 m square contains the playable structures. The reservoir, canyon and discharge extend beyond it.

| Origin | Destinations and distinguishing passages |
| --- | --- |
| North control station +14 | Crest through the security gate, east cliff via the tunnel mouth |
| Crest +14 | A via the short grade, service bridge via dam-face stairs |
| East cliff | B via the north door |
| Service bridge +4 | B via the raised west door and catwalk |
| Lower apron −8 | West road via the bend, approach via the tailrace steps |
| West access road | A via the south gate, bridge via a level junction at +4 |
| South approach | Gallery via the bulkhead |
| Gallery −2 | Bridge via west inspection stairs, B via the lower door under the catwalk |

A is at +12 and B at 0. The mockup exposes the inside of B for illustration. A safety screen marks the collision ceiling at +12. The barrel vault above it reaches +16.5 and keeps rain out of all six crane bays. The gallery moves north to sit underneath the service bridge, with the inspection flight on its downstream edge. The crest, switchyard and powerhouse use the draft's cardinal arrangement. The east staircase ends at the north hall door to keep its full rise outside the generators. Curves are faceted with shared rendering and collision profiles. The two mission starts use the same round rules as other official solo scenarios.

## Construction

The crest is straight. The west approach and service bridge bend in short sections. The cliff tunnel, inspection stairs and east catwalk use continuous sloped collision under the visible treads. The map opts into swept contact on inclined triangles so a jump up either steep approach lands even when the incline rises faster than the player. The railings have player guards over the drop. The horizontal bars and parapets stop shots at their modeled heights.

The canyon combines Whiteout granite with Chasm relief, talus slopes and clusters of spruce. Three independent curtains of water follow the curved weirs into the tailrace. The concrete dividers follow the same profile. The water shader uses Bastion wave detail and a shoreline mask to place foam against the banks. Reflections and spray are approximations.

The observation room projects over the service entrance. At B the end windows, zinc roof and gantry rails follow the span of the turbine hall. The arched roof also supplies the triangles used for rain cover. Painted vans use Marquee geometry. The industrial materials, Isotope concrete and deck finishes and Basilique lighting support both sites.

The floor shading uses separate contact maps for the upper and lower decks. Wheel wear follows the road, while mineral streaks and water stains follow the concrete faces. The 0.35 m kickplates follow each wall edge, including returns, grades and a second landing at the stacked B entrance. All 472 runs on 117 wall segments share one dark concrete batch.

The tactical opening assigns two defenders to each site and one to the bridge. Mercs can split three west and two via the crest, rush the gallery or attack B through both entrances. The existing AI controls utility, contact responses and replanning. Footfalls use the game's existing sound families and adjust hearing range by surface.

## HD visual pass

Start at the control station and follow the service bridge to B. The station clock and winged lightning emblem on the turbine hall frame the two ends of this route. The teal enamel, brass trim, unit numbers and bilingual signs tie the buildings, service vans and equipment together. Each of the three gates has a hoist, guide rails and its own number. The water and spray share one animation clock.

In the turbine hall, 24 high windows face both the exterior and the interior. The game projects the window grid onto a 28 m floor chart at load time, using the selected sun angle. The generators, consoles, stairs and catwalk mask the projected light. Rain softens it and darkness removes it. The sealed floor uses an approximate reflection. The glass retains the original wall collision and bullet behavior.

The cliff tunnel carries lit wall panels and cable trays down the grade. At the lower entrance, colored pipes continue from the penstock gallery toward B. Rescue rings and chevrons mark the two staggered turns up from the apron. The inspection stair opening interrupts the bridge markings. A support that used to show through the lower ramp now ends inside the slab.

Layered spruce, amber birches and exposed rock follow the reservoir banks. A shared texture atlas supplies the younger trees. The game generates the new artwork from geometry, procedural textures and existing Chokepoint materials. The launcher image is an in-engine capture from above the downstream steps, with the camera at (33.925, 17.015, 77.015) looking toward (48.477, 5.508, 32.508), Vintage High, 57° field of view, seed 1972 and the default morning.

## Movement and timing

The map uses the game's movement settings. Standing and crouched hull heights are 1.8288 and 0.9144 m, with eyes at 1.68 and 0.762 m. Radius is 0.32 m, step height 0.42 m and jump height 1.143 m. Gravity is 20.32 m/s². Ground and air acceleration are 34 and 9 m/s². The collision solver accepts upward normals with Y at least 0.65.

These samples start at rest in the first regular spawn slot with the knife at 6.86 m/s. They use the live capsule solver at 120 Hz without combat or freeze time. Each cell gives measured seconds followed by the draft target in parentheses. Site times end at the plant boundary, bridge times at the near end of the deck.

| Destination | Spec-Ops | Mercs |
| --- | ---: | ---: |
| A | 5.58 (5.4) | 11.63 (13.8) |
| B | 9.06 (7.4) | 11.19 (13.5) |
| West junction | 10.28 (7.9) | 9.10 (9.4) |
| Bridge | 4.71 (4.6) | 10.03 (8.4) |
| Lower B door | 12.38 (7.4) | 9.82 (9.6) |
| A to B via bridge and catwalk | 16.93 (12.6) | — |
| Gallery to A | — | 10.66 (12.9) |

Several routes exceed the draft's half-second tolerance. The northern B route has to reach the cliff entrance east of X 87, descend to Z 34 and then reach the plant area at Z 42. Even without acceleration the horizontal distance from the first Spec-Ops start takes over 8.2 seconds. Retaining the north station, the tunnel and the two B entries takes priority over the timing targets. The measured Spec-Ops A/B time ratio is 0.62 at the plant boundaries and 0.74 on representative routes to the site goals. The center-to-center rotation over the crest took 19.38 seconds. These samples do not establish the fastest possible routes.

## Validation

Run `node --test tests/spillway-hd.mjs tests/spillway.mjs tests/catalog.mjs` for the map and catalog checks. The HD tests check the gate plates, openings, service fittings, window alignment, light projection, foliage and water animation. They use a canvas stub. Review the rendered materials, motion and lighting in the game.

The route tests check the ten callouts, all 13 links in both directions, 2.1 m sampled headroom, stacked decks, rain cover across the vaulted roof, uphill jumps, objective support, graph connectivity and 900 opposing spawn sightlines. The independent waypoint traces cannot detour around a blocked doorway. The tested navigation raster had 6,843 reachable nodes in one component and 367 additional layers.

With the game running, use `node tests/missions.cjs spillway` for all four starts. Run `node tests/spillway-browser.cjs A 18` and repeat with `B`, `watch` and `rescue` for input-driven scenarios. These checks use a fixed 60 Hz clock, one opponent and normal keyboard and mouse actions. The planting checks follow the round to resolution and allow the defender to defuse. For neutral 5v5 checks, run `node tools/solo-validation.mjs --filter spillway --rounds 4 --seed 41` and repeat with seed 18.

### Local HD review

The HD build `20e515a17c683567cc99` retains the layout, collision definitions, scene entry point and round definitions from `63cbbb2576a4c834e3f8`. The review pairs 23 camera angles at 1920 × 1080 with the same lenses, seed and exposure. The silent Defusal tour uses nine staged camera moves with operators and first-person gear hidden.

All four missions loaded at High. In fixed-clock 1v1 tests, the carrier planted at both sites in separate rounds and the defender defused both times. The player defended B in High Water and brought all four workers back to the control station in Hostage Rescue. The script reads positions to steer and uses the game's controls for actions.

In real-time Grid Down at 1280 × 720 High, the first recorded attempt missed the apron turn. The second reached B and ended in a defuse, then the test waited for an automatic restart. Grid Down ends after one round. On the third run, the player planted at B, died, saw the defender defuse, selected Mercs under **Play again** and moved from spawn with restored health. Audio samples included the change in footfalls on the gallery deck, the planted bomb and gunfire.

The weather checks covered the default time and all 24 hours in both clear and rainy conditions. Eight views at morning and midnight showed the exposed bridge and covered gallery. Replay restored clear morning and the 23:00 storm.

After warmup, a three-minute 5v5 Defusal run on an Apple M1 Max in Chrome 159 averaged **59.99 FPS**. High stayed at 1920 × 1080, DPR 1 and render scale 1, with clear skies and no recording. The sample spans four rounds, including combat, time spent spectating and round transitions. The slowest full second delivered 59 frames. Median, 95th and 99th percentile frame times were 16.7, 18.4 and 21.0 ms. Three frames exceeded 33.4 ms. Two took 41.3 and 36.5 ms during play, and one took 59.7 ms while spectating. No mobile hardware or human balance tests were performed.

Shorter 15-second runs sampled the same starting route and seed on both builds. The original averaged 55.67 FPS at fixed resolution and 58.73 FPS with adaptive resolution. The HD build averaged 59.93 and 59.81 FPS respectively, with adaptive scale dropping to 70%. Background load and bot encounters varied between runs, so these samples cannot isolate the cost of the new artwork.
