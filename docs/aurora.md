# Aurora

Aurora is a polar research station with two ways across Mid. The glass bridge runs between the cryo lab and geothermal hall, four metres above the snow. In the courtyard, watch for silhouettes crossing the windows. In the pipe trench, listen for the louder footsteps on the steel grating.

Run `npm start`, then open [Bomb Defusal](http://127.0.0.1:8768/chokepoint.html?map=aurora&variant=defusal) or select **Aurora** in the [map library](http://127.0.0.1:8768/index.html#all). The map opens at polar midnight. Weather and time are independent. Pick clear skies, a tropical storm, coastal rain, a heat wave, light snow or a snowstorm. Use a preset or pick any hour from 00:00 through 23:00. The underlying snow and ice stay in place in all six settings.

Use **WASD** to move, the mouse to aim, **Shift** to walk quietly, **Ctrl** to crouch, **Space** to jump and **B** to buy equipment. Hold **E** to plant, defuse or recruit a hostage. The [player manual](player-manual.md#controls) covers the other controls.

| Activity | Assignment |
| --- | --- |
| [Bomb Defusal](http://127.0.0.1:8768/chokepoint.html?map=aurora&variant=defusal) | Plant at A among the lab partitions or at B between the generators and ice cores. Spec-Ops defend both. |
| [Hostage Rescue](http://127.0.0.1:8768/chokepoint.html?map=aurora&variant=hostage) | Bring both researchers from the southern snowcats to the north bunker. |
| [Solar Wind](http://127.0.0.1:8768/chokepoint.html?map=aurora&variant=aurora_skybridge_hold) | Start on the bridge as Spec-Ops. Stop the plant at B. |
| [Cryo Breach](http://127.0.0.1:8768/chokepoint.html?map=aurora&variant=aurora_blackout_breach) | Carry the C4 as a Merc. Follow the west beacons and breach A. |

## Multiplayer

In the [local multiplayer lobby](http://127.0.0.1:8769/), select **Aurora** and choose **Bomb Defusal** or **Hostage Rescue**. Choose Co-op or Versus and create a private match. The browser host also supports custom teams. Each guest needs a separate invitation. Spectators use the watch link.

Rooms open at polar midnight. The loading screen shows the station under the northern lights and follows the opening team’s assignment. In Rescue, follow the snowcat pad markers and bring both researchers to the north bunker. Solar Wind and Cryo Breach are Solo missions.

## Reading the layout

![Defusal plan with the two spawn areas, ten zones, sixteen numbered routes and a side view of the skybridge](aurora-plan.svg)

The [layout](../maps/official/aurora/layout.js) uses metres, with north toward decreasing Z. The plan shows the standard defusal starts. Routes 1–14 follow the supplied design. Routes 15 and 16 are additional low entrances.

| Routes | What connects |
| --- | --- |
| 1–5 | From the bunker and helipad, the west airlock leads to A, the east walkway to B and a separate snow ramp down to Mid. |
| 6–7 | Climb from A through a quarter-turn landing, cross the enclosed span at +4.5 m and descend into B. The courtyard stays open at +0.5 m. |
| 8–9 | From the expedition pad, follow the orange beacons and staggered freight containers to the south airlock of A. |
| 10–12 | Descend from the pad to the heated trench at −3.2 m. Continue up to Mid or take the lateral bulkhead east to the ice tunnel. This covered link comes from the written plan. |
| 13–14 | The garage ramp descends into the insulated tunnel. Turn north and climb 4.7 m to the ice-core racks at B. |
| 15–16 | Two short ramps connect the courtyard directly to the sites. They give the trench a flank into either building. Cargo blocks the straight shot from one low entrance to the other. |

The cutaways in the mockup have roofs in play. The helipad sits on the bunker roof as a landmark. The five northern players deploy on the snow apron. The west track uses two bends, and the east portal turns under the snow to meet the pad. These simplify the drawn curves and leave space for the native controller. Thin metal stair treads sit on continuous collision slopes. The dome and trussed hall use conservative flat collision ceilings. Their outer roof shapes also shelter players from precipitation.

The station reuses Dry Dock enamel, Isotope finishes, industrial surfaces, harbor containers, drums and timber crates. One dark trim material covers 420 wall faces and returns at 0.35 m. Each upper glass panel rests on its own trimmed sill. The bunker has a separate lower skirt.

## Aurora HD

The loading screen follows the squad across a snowy walkway to the airlock. The [skybridge backdrop](../assets/launcher/loading/posters/aurora.webp) changes with the selected hour and weather. The map opens at polar midnight by default. The two tower lights blink and the northern lights brighten and fade unless reduced motion is enabled. On a rescue run the route names the snowcat pad and then the north bunker.

From the courtyard, look for the blue A above the cryo airlock and the orange B above the geothermal entrance. The bridge carries those colours along the trusses. Inside the glass, the floor lights and overhead arrows lead to the two stair landings. The west road follows the snowcats’ tracks. At the expedition pad, the depth gauges flank the descent to the heated trench.

The lab has a glacier survey display, a suspended optical ring, refrigerated sample bays and instrument benches. The hall has an overhead crane, two yellow turbines and labelled ice cores. In the lower passages, the hot and return lines meet at flanged elbows. Pressure gauges mark the service link, and a backlit sign points around the ice tunnel bend.

The [snow and panel finishes](../maps/official/aurora/surfaces.js) bake colour, normals and packed surface properties at load time. The [tracks](../maps/official/aurora/tracks.js) are clipped to each floor plane. [Exterior panels](../maps/official/aurora/cladding.js) use a shared sheet for markings and sealed, opaque thermal windows. The bridge glazing remains transparent. The new light housings, cable runs, instruments, caps and snow lips are decorative and use the underlying assemblies’ collision. The playable floor, cover, damage surfaces, navigation and footstep rules remain in the original layout and gameplay modules.

## Traversal and timings

The [route checks](../tests/aurora.mjs) drive the game capsule in both directions at 60 and 120 Hz. They sample 2.1 m of clearance along each line, test both levels at the same coordinates under the span and check standing and crouching sightlines across all 25 opposing start pairs. All ten starts can reach the entire navigation graph.

The timing runs start from rest in the first player slot with the native 6.86 m/s knife speed. They use fixed paths at 120 Hz. The site targets are the marked A and B goals. The western race ends at the foot of the cargo ramp at (12.5, 52), the eastern race one metre south of the hall at (81, 43), and the Mid race in the courtyard at (50, 39). Both teams race to the same points. The plan-distance ratio of the north A and B approaches is 0.795.

| Destination | Spec-Ops draft | Spec-Ops measured | Mercs draft | Mercs measured |
| --- | ---: | ---: | ---: | ---: |
| Cryo dome A | 5.20 s | 5.47 s | 13.40 s | 13.39 s |
| Geothermal hall B | 7.30 s | 7.02 s | 13.50 s | 13.53 s |
| West ramp | 7.90 s | 8.36 s | 9.30 s | 9.38 s |
| Mid courtyard | 4.20 s | 3.80 s | 8.00 s | 7.52 s |
| Ice exit | 7.30 s | 7.80 s | 9.60 s | 9.96 s |
| A to B over the bridge | 9.20 s | 9.71 s | — | — |
| A to B via the bunker | 12.50 s | 12.48 s | — | — |

The table uses the draft's ±0.5 s arrival and ±0.6 s rotation tolerances. Cutting the inside turn on the bridge took 9.08 s forward and 9.09 s back. The two ground routes around the cargo took 9.26–9.32 s. These are repeatable runs, with no claim of a global minimum. Route choice matters. The original aisle-centre lines to the middle of the ice exit took 8.88 s and 11.50 s. To the southern end of the west cargo they took 10.08 s and 8.79 s. The tests retain these comparison lines.

Tactical openings assign two defenders at each site and one on the bridge. The Mercs can split west and Mid, rush the ice tunnel or split the tunnel and trench. Standard bot decisions handle utility and combat. Running sound ranges are 16 m on snow, 21 m in the lab, 24 m in the hall, 26 m in the tunnel, 28 m on the bridge and 29 m in the trench. Quiet walking suppresses steps. The game uses its own material and penetration rules.

## Repeating the checks

Run the browser checks against a running local build. Set `CHOKEPOINT_URL` for another port. The objective drills use keyboard and mouse input in seeded 1v1 matches with the QA clock. The bot sweep runs both controllers at 5v5. Neither measures human competitive balance.

```sh
node --test tests/aurora.mjs tests/aurora-weather.mjs tests/aurora-art.mjs
node tests/launcher.cjs
node tests/missions.cjs aurora
node tests/aurora-browser.cjs
node tools/solo-validation.mjs --filter aurora --jobs 2 --seed 18 --report output/aurora/bots.json
```
