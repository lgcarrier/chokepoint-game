# Ferry

[Deck plan](ferry-plan.svg) · [Cutaway](../assets/launcher/vintage-maps/ferry.jpg)

Choose **All maps → Ferry**. Select Coastal wind, Rainstorm, Winter · Light snow or Snowstorm, then choose a time preset or any hour of the day. The normal view looks out across the St. Lawrence under a late afternoon sky.

- **Bomb Defusal** starts Spec-Ops on the elevated bow bridge and Mercenaries on the stern apron. Five positions on each side support a full 5v5 round.
- **Hostage Rescue** puts Spec-Ops at the stern. Bring four people back from the vehicle deck. The engine room gives the group a covered way back to the apron.
- **St. Lawrence Crossing** gives Spec-Ops one round to defend B. Watch for movement on the forward engine stairs.
- **Aft Boarding** starts the Mercenary player with the C4. Reach B through the engine room as the rest of the team approaches by the car ramp.

Use **WASD** and the mouse to move and look. Press **B** to buy gear and **5** to draw the C4. Hold **E** to plant, defuse or escort. See [all controls](player-manual.md#controls).

## Reading the ship

The supplied passenger ferry cutaway and Traverse draft guide the shape of the decks. Ferry appears in the launcher under the ID `ferry`. Traverse is the vessel name on the wheelhouse. The review cutaway removes the saloon roof and sections of the starboard hull. In a match these surfaces block shots, rain and snow. The [four aligned floor plans](ferry-plan.svg) trace the playable floors, plant areas and cover directly from the layout. A matching number marks each end of a stair.

| Deck | Height | Routes |
| --- | --- | --- |
| 03 · Bridge | +7.6 m | Stairs 1, 2 and 3 lead to A Short, the funnel atrium and starboard respectively. |
| 02 · Passengers | +3.8 m | Take stair 4 from the stern along A Long to the lounge door. Two forward doors meet A Short and the atrium on either side of the café counter. Stair 5 leads to the central landing. At starboard, turn back down stair 6 to the parked sedans. |
| 01 · Vehicles | 0 m | The boarding ramp leads through the aft hatch junction to the garage arch. The central landing connects the atrium to the port bulkhead into B and to stair 8. The white box truck screens the forward exit from the engine room. |
| 00 · Engine room | −3.5 m | Stair 7 comes down from the boarding lane. Pass between the generators and take stair 8 to Mid or stair 9 directly to B. |

Coordinates are in metres, with +X toward the bow and +Z starboard. The 110 m hull sits in a 48 m survey strip. The car deck has 3.5 m under its structural slab to fit the 3.8 m deck interval. The vehicle ramp meets the apron at grade. The engine room has 3.2 m of headroom. Stair treads use the game's continuous walking ramps. The native player has a 0.32 m radius, a 1.83 m standing hull and a 1.68 m eye height.

## Ferry HD

From the stern, look back at the wake and the lighthouse before climbing to the port promenade. Numbered launches hang from their davits above the rail. A teal stripe, brass fittings, hooded lights and a compass rose carry the ship's colours through to the wheelhouse. From the chart table, watch the river traffic pass the wharf and village. The water uses a moving height and light profile of each bank for broken reflections. Distant scenery repeats along the channel.

At A, warm light picks out oak, woven upholstery, laid tables and illustrated Québec travel posters in the café. Down at B, follow the paired tyre marks past the service vehicles to the numbered bays. Look above the garage doors for ventilation runs and down the forward stairs for the generator fittings. Cooler lamps light the maintenance passages.

Close up, the painted bulkheads have recessed seams, metal washers and streaks of runoff. The steel tread has a brushed border and inset plugs. The deck material combines foot and tyre wear with the weather system's roof mask. Light pools and contact shadows use a separate channel for each deck so the café lamps do not light the garage below.

## Construction and play

Ferry adds local finishes to Dry Dock and Rig 09 steel, enamel and grating, Line 42 terrazzo, and industrial wood. Props draw on the existing vehicle and inventory libraries. The backdrop uses Bastion water detail. The weather system uses Basilique lighting and an Isotope roof mask to keep the floors under the lounge and bridge dry.

All 55 structural wall sections and sills have a dark 0.35 m kickplate. It replaces the bottom of each face. The wall returns, railings and stair edges share two material batches across the permanent geometry and removable cutaway sections. The HD ship uses 91 static batches and 280,691 triangles, up from 76 and 224,433. Both versions have 112 prop placements. The live frame also draws the sky, river, combatants, effects and HUD.

The new trim and small fittings are decorative. The HD pass keeps the original collision and bullet volumes, nine stair ramps, six openings, spawns and objectives. The geometry test checks 36 clearances, including the grade of each flight. It uses fitted boxes for catalogue crates and bollards and omits the espresso machine. The browser tests load the actual props.

Running on exterior steel, tile, vehicle plate, stairs and engine grating gives hearing radii of 22, 21, 25, 28 and 29 m. Walking stays silent. Existing ambience supplies the wake, wind, engine machinery and creaking rigging. The opening defense posts two at A, one at Mid and two at B. Attackers can split three on the promenade and two below, rush the garage or split between the ramp and the engine room. The game's combat AI chooses when to use grenades.

## Route validation

The movement checks cover all 14 links in both directions with the normal player controller. They reached the intended deck on all 28 runs. Minimum measured headroom on those routes was 2.72 m. Both spawns reached all 5,912 navigation nodes. None of the 900 sampled spawn sightlines connected. Separate checks cover the floor above and below the sites, C4 placement, buy zones, sound radii and the four-person rescue.

The table shows seconds from rest at 60 simulation ticks per second, starting in the first slot with no opposition. Each number is the fastest completed sample from two path directions and three turn tolerances. The endpoint is the site centre, door centre or named landmark. Knife speed is 6.86 m/s. The Spec-Ops rifle moves at 5.84 m/s and the Mercenary rifle at 5.61 m/s.

| Route | Draft | Knife | Rifle |
| --- | ---: | ---: | ---: |
| Spec-Ops to A | 5.2 | 5.17 | 6.03 |
| Spec-Ops to B | 7.3 | 7.48 | 8.67 |
| Spec-Ops to promenade door | 7.8 | 6.05 | 7.07 |
| Spec-Ops to atrium | 4.2 | 2.63 | 3.05 |
| Spec-Ops to garage arch | 7.3 | 8.75 | 10.08 |
| Mercenaries to A | 13.5 | 10.70 | 12.97 |
| Mercenaries to B | 13.6 | 10.50 | 12.78 |
| Mercenaries to promenade door | 9.3 | 9.53 | 11.50 |
| Mercenaries to atrium | 8.3 | 11.07 | 13.08 |
| Mercenaries to garage arch | 9.6 | 8.08 | 9.83 |
| A to B | 12.4 | 11.77 | 13.42 |
| Engine room to A | 12.6 | 9.70 | 11.48 |

Three of twelve knife timings fit the draft tolerances. The Spec-Ops distance ratio of 0.695 and shortest sampled rotation of 11.70 s meet the specified limits. With knives, the Mercenaries reach A and B about three seconds earlier than drafted. At the garage arch they arrive about 0.7 s before Spec-Ops. These are useful first engagements to check in human play. The layout keeps the direct ramp, nearby lounge door and native movement speeds.

## HD play and rendering checks

The local HD review used build `59bc731c630432fad1cb` and compared 26 fixed cameras against `1d6c018fa54dad892719`. Both builds produced the same serialized layout, including the café furniture that provides cover. The checks used Vintage at 1920 × 1080 High, a field of view of 71° and fixed exposure for the comparisons. The silent 23.87 s tour uses a staged camera, including the opening cutaway. Its recording resolves each camera pose before capture to keep the lettering sharp in motion.

All four missions loaded. The keyboard runs planted at A in coastal wind and at B in rain. The opposing bot defused both bombs. All four hostages made it back in light snow. St. Lawrence Crossing ended by elimination in a snowstorm, and Aft Boarding ended in a defuse. All ten bots moved during three seeded 5v5 spectator rounds. Both sites saw plants and there were no reported route failures. The original timing differences in the table above remain.

The four HD weather checks below ran one after another in headless Chrome 159 on an Apple M1 Max. Each sampled ten seconds of live play after the freeze, with a stationary player at spawn and nine active bots. Audio was enabled. The drawing buffer and internal resolution stayed at 1920 × 1080 High. All four checks found complete trim on all 55 walls and passed the deck exposure probes.

| Weather | Game hour | FPS | 95th percentile | Worst frame |
| --- | --- | ---: | ---: | ---: |
| Coastal wind | Default | 59.99 | 18.5 ms | 22.4 ms |
| Rainstorm | 22:00 | 60.01 | 18.4 ms | 26.1 ms |
| Light snow | 12:00 | 60.00 | 18.7 ms | 23.4 ms |
| Snowstorm | 06:00 | 60.00 | 18.4 ms | 23.8 ms |

In consecutive three-minute 5v5 runs with normal controls at fixed 1080p High, the original averaged 60.00 FPS and HD averaged 59.99 FPS. Their 95th-percentile frame times were 18.9 ms and 18.8 ms respectively. The longest HD frame took 51.6 ms while spectating. The input logic was the same, but the live rounds differed. The player travelled 613 m on the original and 385 m on HD. An earlier HD run with higher system load covered 725 m and averaged 56.58 FPS with a 124.1 ms peak. These measurements include later round transitions and exclude video capture and initial loading.

## Original play and rendering checks

Both plants and defuses completed in the keyboard tests. All four followers reached the stern via the engine room. Both solo matches ended after one round. Over three seeded 5v5 spectator rounds, both sites saw a plant and both teams won at least once. All ten bots moved, with brief stalls accounting for up to 2.6% of requested movement time in one round. This sample cannot establish competitive balance.

The following figures come from ten seconds per preset in headless Chrome on an Apple M1 Max. High quality ran at 1920 × 1080 with adaptive resolution off, one stationary player at spawn and nine active bots. The frame times include normal animation and gameplay after the freeze period. Each preset also passed indoor and outdoor precipitation probes and checks on 55 complete kickplates. The final footstep and bot fallback changes were checked separately with all four weather settings and gameplay runs.

| Weather | Game hour | FPS | 95th percentile | Worst frame |
| --- | --- | ---: | ---: | ---: |
| Coastal wind | Default | 60.01 | 18.4 ms | 23.0 ms |
| Rainstorm | 22:00 | 60.00 | 18.0 ms | 21.9 ms |
| Light snow | 12:00 | 60.01 | 18.2 ms | 22.7 ms |
| Snowstorm | 06:00 | 59.98 | 18.3 ms | 25.5 ms |

These measurements exclude loading and camera travel. Physical mobile hardware, human playtesting and a listening review remain unverified.

## Reproduce

Run the local packaged build with `npm start` and use a second terminal for the browser tests. Set `CHOKEPOINT_URL` if the server uses a different port. Browser output goes under `output/ferry`. Run `node tests/ferry-timings.mjs --strict-targets` to treat the remaining draft timing discrepancies as test failures.

```sh
node --test tests/ferry.mjs tests/ferry-timings.mjs tests/ferry-hd.mjs tests/catalog.mjs
node tests/missions.cjs ferry rig09/defusal
node tests/ferry-play.cjs
node tests/ferry-browser.cjs
```

The keyboard checks use one player on each side, a 60 Hz manual clock and sparse rendering. They exercise the launcher, shop, plant and defuse, rescue, and the end of both solo rounds. The spectator check runs three seeded 5v5 rounds. The separate live rendering test runs a normal player and nine bots at fixed 1920 × 1080 High, then checks the rendered trim vertices, precipitation masks and six views in each weather preset.
