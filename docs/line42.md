# Line 42 · Ligne 42

Run `npm start` from the game directory and open **All maps → Line 42**. Clear skies at dusk are the default. Choose Rainstorm and one of the time presets or select any hour from 00:00 through 23:00. The launcher remembers those settings for this map.

[Defusal](http://127.0.0.1:8768/chokepoint.html?map=line42&variant=defusal) · [Rescue](http://127.0.0.1:8768/chokepoint.html?map=line42&variant=hostage) · [Last Train Out](http://127.0.0.1:8768/chokepoint.html?map=line42&variant=line42_platform_hold) · [Subterranean Line](http://127.0.0.1:8768/chokepoint.html?map=line42&variant=line42_turnstile_breach&layer=rainstorm&hour=22)

Use **WASD** to move, the **mouse** to aim, **B** to buy, **3** to draw the knife and **E** to interact. Hold **E** to plant or defuse. In Rescue, bring the four staff members from the locker hall and ticket hall to Transit Control. Last Train Out starts the Spec-Ops player on the footbridge. Subterranean Line starts the Mercs player in the street with the C4. Both solo missions use B only.

## Station plan

![Plan of the two station levels and the street with all twelve numbered passages](line42-plan.svg)

The supplied cutaway (`Gemini_Generated_Image_367df6f1bf5d32b1.jpeg`) established the room order and the draft supplied the elevations. The station uses metres, with north at the top and south along positive Z. The grid covers 100 × 100 m. Buildings continue past the playable street.

- **01–04** · The pavilion stairs descend 4 m and arrive beside the ticket booth on the unpaid side. Turn toward the kiosks and use any of the three open lanes. From there, turn west and round the north end of the locker bank for A, descend the escalators for the west platform or take the east arch.
- **05–06** · The east stairs now extend 4.8 m into the platform hall and end just before the footbridge. Mid opens onto the west landing. The stepped parapet gives the right escalator a diagonal view of the landing while screening the rest of the platform.
- **07–09** · West stairs drop 4.5 m from A. The 3.4 m service tube runs just south of the escalator landing, keeping the flank separate from Mid. Round the short dividing wall at the foot of the stairs to enter the tube. On the platform, go around the glazed shelter to plant at B. The route through the lockers and Mid remains open for retakes.
- **10–12** · Transit Control extends north to the west stairwell. Spec Ops start near the blast door, with a choice of the stairs, the service tunnel or the southern transfer route. Mercs start on the street behind the two vans.
- **Across the tracks** · Both 22 m trains are stationary. Three pairs of open doors line up at Z = 54, 61 and 68 m. The carriage floor sits 0.36 m above the platform so a standing player can step through. The bridge is 3.3 m above the platform. Its stairs, the bridge deck and the two carriage floors have independent navigation surfaces.

The platform roof is at −1 m to leave space for the bridge lights. The booth and fare gates are static cover. Escalators use fixed treads over continuous collision slopes. The doors stay open. The game uses its standard material, bullet and grenade rules. The draft's custom penetration tiers and guaranteed smoke coverage were not added. Bot openings split through lockers and the tube, through Mid and the two rail crossings, or through the back of Control. The normal objective coordinator takes over for a plant, recovery or retake.

## Art and sound

### HD station details

The upgrade keeps the station plan, collision, objective locations and all four variants intact. The street has lit storefronts, wrought-iron balconies, a clock tower and detailed Marquee vans. Shared industrial surfaces and Nightshift ceiling, deck and wood finishes tie the station to the other maps.

Below the pavilion, follow the illuminated green readers into the paid concourse. The Les Forges mural marks the escalator landing. The amber service tunnel and blue-green dispatch panels distinguish the two lower approaches. The trains have modelled cabs, couplers and rooftop fans, with hand straps, route charts and moulded seats inside. The platform clocks use the selected hour. The graphics on the kiosks and dispatch panels are static.

[Finishes](../maps/official/line42/finishes.js) generates 1024 × 1024 glazed tile and terrazzo textures with matching normals, occlusion and roughness. Brass outlines the dark floor inlays. The light field follows the slope of each stair and the platform beneath the bridge. A 2048 × 4096 atlas carries wayfinding signs. [Station graphics](../maps/official/line42/graphics.js) packs the original murals, travel posters and instrument panels into a separate atlas.

Dark 0.35 m kickplates follow the wall footprints and each tread. The instanced trim shares one batch with other small trim pieces. The glazed pavilion and station roofs mask rain. Local traffic, ventilation, ballast, machinery and water cues use the existing spatial mixer. Running steps have effective radii of 18 m on asphalt, 20 m in Control, 26 m on tile, 28 m on the escalators and bridge, 25 m in the cars and 29 m in the tube. Walking is silent.

## Route checks and timing

[Movement tests](../tests/line42.mjs) drive the native standing controller across the 12 connections in both directions without jumping, crouching or teleporting. The tests also cross the three escalator lanes, both cars through all three door pairs, and the footbridge both ways. They check the separate floors under the bridge, usable plant surfaces, buy zones, hostage paths, spawn visibility and sightlines down Mid.

All **6,529 navigation nodes** belong to one connected component. Across the 24 portal runs the lowest sampled clearance was **2.15 m**. The teams cannot see each other at spawn. An escort regression also tests the edge of the first open fare lane, where a hostage previously caught on a reader.

The [HD checks](../tests/line42-hd.mjs) verify the material channels, the lighting heights and 72 sightlines through the visible platform geometry. These cover each carriage aisle, the open door pairs, the bridge and both flights of stairs at three lateral offsets and three heights.

### Arrival and rotation times

Times are seconds from rest after the freeze period, with no other actors or combat. The game still uses its standard movement rules. Knives run at 6.86 m/s, the Kestrel M4 at 5.84 m/s and the KZ-47 at 5.61 m/s. Each run uses the native standing controller at 60 Hz.

The original survey followed fixed waypoints through room centres. For a fair comparison, both versions below use the same navigation search, including paths found from the opposite direction. The controller tries several cornering distances and records its quickest completed run. The reported paths are achievable examples. A human may find a shorter line. A and B use the marked plant goals, the A portal uses the threshold, Mid uses the lower landing and east uses the foot of the stairs.

| Route from first spawn unless stated | Draft | Before, knife | Now, knife | Now, rifle |
| --- | ---: | ---: | ---: | ---: |
| Spec Ops to A | 5.20 | 7.00 | 5.33 | 6.20 |
| Spec Ops to B | 7.30 | 6.03 | 7.35 | 8.57 |
| Mercs to A | 13.40 | 7.78 | 13.00 | 15.93 |
| Mercs to B | 13.60 | 9.72 | 13.18 | 16.03 |
| A to B through the tube | 12.50 | 9.52 | 12.65 | 14.68 |
| A to B through the fare hall and Mid | 12.50 | 9.35 | 13.20 | 15.38 |
| A to B through Control | 12.50 | 13.40 | 12.52 | 14.70 |
| West platform entrance to A through the tube | 12.60 | 10.32 | 11.78 | 14.17 |
| Spec Ops to the A portal | 7.80 | 7.18 | 8.60 | 10.13 |
| Mercs to the A portal | 9.30 | 6.12 | 9.20 | 11.27 |
| Spec Ops to Mid | 4.40 | 9.28 | 8.25 | 9.55 |
| Mercs to Mid | 8.40 | 6.93 | 9.02 | 11.07 |
| Spec Ops to the east stairs | 7.30 | 11.02 | 10.20 | 11.80 |
| Mercs to the east stairs | 9.60 | 10.87 | 12.10 | 14.67 |

### Variation across the five team starts

| Route with knife | Earliest | Median | Latest |
| --- | ---: | ---: | ---: |
| Spec Ops to A | 5.33 | 5.42 | 5.55 |
| Spec Ops to B | 7.17 | 7.25 | 7.38 |
| Mercs to A | 12.62 | 12.80 | 13.00 |
| Mercs to B | 12.80 | 13.02 | 13.18 |

All four primary site arrivals are within half a second of the proposed times. The other Mercs slots can reach the objectives earlier. Across the five Spec Ops starts the A/B route length ratio is **0.738–0.782**, within the proposed 0.65–0.80 range. The measured goal-to-goal rotations exceed 11.5 seconds. A player leaving the near edge of a site can get across sooner.

**Trade-offs.** Keeping the two lower approaches separate leaves Spec Ops with a long trip to Mid and the far stairs. The Mercs run to the east stairs is also slower than the draft. The shorter east flight approach only partly offsets the extra distance from the vans and the turn at the gates. The timing tests do not establish human win rates.

## Reproduce the checks

Use the normal local server from `npm start` for the browser checks. Set `CHOKEPOINT_URL` for another port.

```sh
node --test tests/line42.mjs tests/line42-hd.mjs tests/catalog.mjs
node tests/launcher.cjs
node tests/missions.cjs line42
node tests/line42-browser.cjs
```

The last check inspects the actual trim instance transforms, follows launcher links for four lighting and weather combinations, probes exposed and sheltered locations, then writes screenshots and frame times to `output/line42/weather/`. Its two 12-second samples include ten players and exclude setup and image capture. They measure the street view on the test hardware. They do not predict frame times throughout the map or on other devices.
