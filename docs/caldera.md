# Caldera

From the harbor, turn left for the cliff walk to A, go under the stone arch for the vault beneath Mid, or turn right for the tunnel to B. The blue dome marks the chapel. The three vaulted bays behind the wine courtyard mark B. If you hear hollow, lingering footsteps while holding the roof at Mid, someone is moving below you.

## Play locally

Run `npm start`, open [All maps](http://127.0.0.1:8768/index.html#all) and choose **Caldera**. The initial scene is a bright afternoon with **Maritime wind**. **Heat wave** adds warm haze and cicadas. **Coastal rain** wets the exposed stone while the two cellars stay sheltered. Select dawn, midday, dusk, night or any whole hour. The launcher remembers both choices for all four activities.

- [Bomb Defusal](http://127.0.0.1:8768/chokepoint.html?map=caldera&variant=defusal) starts Spec-Ops in the north square and Mercs on the south quay. Press **5** for C4 and hold **E** inside a site to plant. Spec-Ops hold **E** to defuse.
- [Hostage Rescue](http://127.0.0.1:8768/chokepoint.html?map=caldera&variant=hostage) reverses the starts. Face each of the two hostages in the north square and hold **E**. Lead them to the marked area on the harbor landing.
- [Blue Steps](http://127.0.0.1:8768/chokepoint.html?map=caldera&variant=caldera_rooftop_watch) starts you on the western rooftop above Mid. Defend the cellar at B as Spec-Ops.
- [Aegean Sweep](http://127.0.0.1:8768/chokepoint.html?map=caldera&variant=caldera_cliff_breach) gives you the bomb for a Mercs attack on A. Climb out of the vault, take the blue stairs and smoke the chapel parapet.

Move with **WASD**, look with the mouse, press **B** to buy at spawn and **3** to draw the knife.

## Multiplayer

In the [private match lobby](http://127.0.0.1:8769/), choose **Caldera** and either **Bomb Defusal** or **Hostage Rescue**. Choose **Co-op** to play together or **Versus** to face each other. The browser host also supports **Custom teams**. Invitations and spectator links carry the map and mission. Blue Steps and Aegean Sweep remain Solo missions.

Both players see the chapel and windmill while the match loads. The standard multiplayer start uses daylight and maritime wind. In Rescue, Spec-Ops escort two people from Village Square to Harbor Landing. The host shares their positions and appearance with both players and spectators.

## Loading screen

The team crosses a [tiled waterfront path](../assets/launcher/loading/decks/caldera.webp) below the chapel. The windmill turns faster in coastal rain and more slowly in the heat. Reduced motion keeps its sails still. The doorway brightens as the team approaches.

The launcher and game share the [Caldera scene](../crossing.js). Each load selects one of five chapel views. Night runs from 19:00 through 05:00. At 06:00 and 18:00 the scene uses twilight unless rain is selected. During the day it follows the weather. Rain streaks remain visible even at night.

The status line follows the selected objective in English or Québec French. Hostage Rescue leads from Village Square to Harbor Landing. Blue Steps points toward the wine cellar at B. Aegean Sweep leads to the chapel terrace at A.

## Routes against the mockup

![Caldera upper and lower routes, with numbered connections and a cross section through Mid](caldera-plan.svg)

The view in `caldera.jpeg` looks north from Harbor Landing toward Village Square, with the chapel on the left and the cellar on the right. The plan keeps that orientation. X increases east, Z south and Y upward, in metres. The drawing follows the [playable floors and cover](../maps/official/caldera/layout.js). The illustration cuts away the underground rooms. In play the roofs are solid, so the right panel shows the hidden passages separately.

| Links | From | Connections |
| --- | --- | --- |
| 1–3 | Village Square, +5 m | West portico to A Short, stairs from Short to Chapel Terrace at +6.5 m, central descent to Mid at +3 m |
| 4–5 | Village Square | East arcade to the cooperage, then through the gate to the wine courtyard at +3.5 m |
| 6–7 | Blue Steps at Mid | West flight to A Short, east flight to the cooperage |
| 8–9 | Harbor Landing, 0 m | West quay to the cliff bend at +3 m, then up to Chapel Terrace |
| 10–11 | Harbor arch | Down to the Lower Vault at −1.5 m, up to Mid by the west stair or the open east stairwell |
| 12 | Lower Vault | Cross passage beneath the vineyard to B Tunnels at −2.5 m |
| 13–14 | Harbor Landing | East gate to the tunnel, then a 6 m climb into the south edge of B |

The draft's overlapping zone rectangles became separate landings with open thresholds and cover at the turns. The west walk and east gallery widen at the bends. The 100 m square contains the playable village. The jetties, boats, vineyards, surrounding cliffs and house interiors are scenery. The plant footprints retain X 12–24, Z 22–34 at A and X 74–88, Z 20–32 at B. Three vaulted bays cover the north side of B. The courtyard is open. At X 48, Z 49 the roof is at +3 m, its underside at +2.4 m and the vault floor at −1.5 m.

The game uses its standard 0.32 m controller radius, 1.83 m standing height, 1.68 m eye height and 6.86 m/s knife speed. Visible steps run over continuous collision slopes. The cliff angle from A reaches the balustrade bend, the western high ground looks down the Mid flight and the B tunnel hides the courtyard until the climb. The chapel walls and limestone piers stop rifle fire. Casks and sandbags use two penetrable wood faces. The Apex .338 crosses both on a direct shot. The Volk 9×19 stops on the first.

Spec-Ops post two at each site and one above Mid. Mercs can split three on the cliff and two through Short, attack with five down the east gallery, or send three through Lower Mid and the cooperage while two emerge in the east. The regular bot logic handles contact, utility, recovery and retakes.

## Materials and sound

The HD pass gives each route a landmark. A compass rose set into the cobbles marks Harbor Landing. Look toward the water to see the fishing pier, the lighthouse and the villages along the rim. Follow the cobalt stairs with wave-patterned risers to the chapel with its blue dome, gold stars and glazed fanlight. At Mid, the sign on the pergola points toward the wine courtyard. The estate name sits above the central arch, with vines over the outer bays and branded oak casks below.

The [island materials](../maps/official/caldera/mineral.js) pair colour, surface relief and roughness for limewash, volcanic stone, ceramic tiles and woven sacks. The [harbor mosaic](../maps/official/caldera/inlay.js) uses concentric rings of small stones. Mortar joints follow the curve of the cellar vaults. Recessed stair lights pick out the descents at night. Separate height layers keep lamp pools and contact shadows on the correct floor. The shop awnings shelter the entrances in coastal rain.

The village uses Nocturne materials, Chasm geometry batching, Gorge timber, crates, planters and boats, Cloister plantings, Whiteout rock and Bastion waves. A 1024 × 1024 travertine texture gives the paving its worn edges. All 143 wall and parapet sections have a 0.35 m dark kickplate. The 1,302 strips include the stair returns and share the existing dark stone batch.

Running footsteps carry 19 m on harbor cobbles, 20 m on flagstone, 22 m on open stairs and 28 m in the vaults. Walking is quiet. The [footstep handler](../maps/official/caldera/gameplay.js) checks the floor beneath the person making the sound. Vault steps use a lower pitch and a damped echo on the same spatial source. A single step produces one AI hearing event. Wind and surf recede below the roof while drips and cellar air become louder.

## Opening times

Chrome keyboard runs used the first spawn on each side, a knife, seed 18, 1v1 and a fixed 60 Hz simulation clock. Each destination had a separate route. Times start at the end of freeze unless a different start is shown. These are successful runs with planned turns, so they do not establish the fastest possible time. Bold figures fall outside the draft tolerance of ±0.50 s for openings and ±0.60 s for the last two runs.

| Destination (X, Z) | Spec-Ops draft | Measured | Mercs draft | Measured |
| --- | ---: | ---: | ---: | ---: |
| Chapel A (17, 28) | 5.20 | 5.10 | 13.40 | 13.75 |
| Cellar B (81, 28) | 7.30 | 7.70 | 13.50 | 13.35 |
| Cliff bend (9, 59) | 7.90 | **9.95** | 9.30 | 9.25 |
| Mid (48, 44) | 4.20 | 4.60 | 8.00 | 8.45 |
| East exit (81, 38) | 7.30 | **8.65** | 9.60 | **11.90** |
| A to B via the square | 12.50 | 12.55 | — | — |
| Harbor arch (48, 84) to A via Lower Vault | — | — | 12.60 | 12.75 |

Mercs reached the cliff bend 0.70 s before Spec-Ops, reversing the draft's opening advantage. The straight line from the first Spec-Ops spawn to the bend already takes 8.40 s at full speed before accounting for the turn through Short. A Mercs run through the east gate travels at least 27 m east to reach X 76 at Z 84 or farther south, then at least 46 m north to the exit. That takes at least 10.64 s before acceleration and turns. The build keeps both approaches and the game's standard movement. These are useful angles to check in human playtests.

The planner returned 33.69 m and 50.64 m from the first Spec-Ops start to A and B, a ratio of 0.665. Its A-to-B path was 80.12 m, or 11.68 s at constant knife speed. The measured rotation includes turns and acceleration.

## Verification

Run `node --test tests/caldera*.mjs tests/gorge*.mjs` for layout, collision, shared art, tactics, sound and shelter. With the game served locally, run `node tests/missions.cjs caldera` to load all four activities and `node tests/caldera-browser.cjs` to play the three keyboard objective drills.

- All ten starts reach all ten zone anchors, both sites, both hostages and the rescue goal. The map has 6,194 navigation nodes in one component. The controller crossed all 14 links in both directions, including both alternatives for link 11. The tests sampled 2.1 m of head clearance on those lines and screened opposing spawns at standing, crouching and shoulder offsets.
- The English desktop and Québec French phone-sized launchers passed 696 link checks. The shelter test covers three weather choices at the authored afternoon and all 24 whole hours.
- In the HD build, the fixed-clock 1v1 keyboard drills brought both hostages to the harbor by 38.80 s. The player planted at A in 24.92 s and at B in 23.17 s. Defenders defused at 49.50 s and 46.00 s respectively.
- [Art tests](../tests/caldera-hd.mjs) check the material channels, alignment of the wave pattern on both stair axes, mortar spacing across curved vaults and placement of the mosaic. The HD pass keeps the original layout, collision, rounds and objective scripts.

### HD rendering checks

On an Apple M1 Max in Chrome 159, the same 15-second coastal rain route averaged 59.81 FPS before the upgrade and 60.01 FPS after it at fixed 1920 × 1080 High. Adaptive High averaged 59.47 FPS on the HD build and reduced the internal resolution to 1728 × 972. These short runs give a rough comparison on one shared machine.

With Maritime wind and fixed 1080p High, a three-minute 5v5 bot session on build `6a54c5d09e49bc3e9c71` averaged 52.48 FPS across active play, spectating and round transitions. Frame times reached 31.1 ms at the 95th percentile and 41.3 ms at the 99th percentile. The slowest second delivered 27 frames. The machine was under heavy load, so these measurements do not isolate the cost of the artwork. Physical phones and human team balance remain untested.

### Original playtest notes before the HD upgrade

- In real time a defender eliminated the knife runner on repeated attempts through A Short. Returning down the central stairs brought both hostages home in 37.42 s, including the approach. Use `CHOKEPOINT_LIVE=1 node tests/caldera-browser.cjs rescue 18` for this route. Bot contact and frame timing can change the result.
- The live B drill first caught the edges of the staggered cover in the east tunnel. Keeping the runner in the aisle between the crates and barrels led to a plant at 23.22 s and detonation at 58.22 s. Reproduce the route with `CHOKEPOINT_LIVE=1 node tests/caldera-browser.cjs B 20`.
- Scripted and V3-B bot teams played one 5v5 round per mode and policy. Both Defusal rounds reached a plant and both rescue rounds reached hostage follow. All four ended by elimination. No stalled movement or route failures were recorded.
- A 15-second coastal-rain sample in Chrome on an Apple M1 Max averaged 60.04 FPS at fixed 1920 × 1080 High with a 95th percentile frame time of 18.9 ms. Adaptive High averaged 59.90 FPS with a 19.5 ms 95th percentile and briefly dropped to 1728 × 972. This is a short local measurement. Physical mobile devices and human 5v5 balance remain untested.
