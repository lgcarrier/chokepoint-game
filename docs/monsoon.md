# Monsoon

[Open the tactical plan](monsoon-plan.svg) to follow all fourteen routes across the resort and its service level.

Run `npm start` and choose **Play Solo → Monsoon**. Start a full match or choose a single-round mission. Select Tropical storm, Coastal rain, Coastal wind or Heat wave and use the time presets or any whole hour. A direct launch defaults to the tropical storm. The launcher remembers weather and hour independently for each map.

| Local game | Starting objective |
| --- | --- |
| [Bomb Defusal](http://127.0.0.1:8768/chokepoint.html?map=monsoon&variant=defusal) | The Mercs push north from the pier. Defend the A terrace or B spa from reception. |
| [Hostage Rescue](http://127.0.0.1:8768/chokepoint.html?map=monsoon&variant=hostage) | Teams switch ends. Bring two guests from the spa back to the pier. |
| [Eye of the Storm](http://127.0.0.1:8768/chokepoint.html?map=monsoon&variant=monsoon_service_intercept) | Spec-Ops starts in the lagoon cabana. Defend B and listen for a rush through the laundry. |
| [Squall Line](http://127.0.0.1:8768/chokepoint.html?map=monsoon&variant=monsoon_bungalow_sweep) | Carry the C4 as a Merc. Pick the west promenade or push through the bungalow screens. |

Move with **WASD**, aim with the mouse, walk with **Shift**, crouch with **Ctrl** and buy with **B**. Hold **E** to plant, defuse or recruit a hostage. See the [player manual](player-manual.md) for the full rules.

## Multiplayer

Choose **Monsoon** in the multiplayer lobby, then **Bomb Defusal** or **Hostage Rescue**. Create a Co-op or Versus room and share the invitation. Both players load the same tropical storm and see their team cross the lagoon walkway. Eye of the Storm and Squall Line remain Solo missions.

The spa doors stay open in multiplayer. The host and each player have the same sightline through the garden. During a rescue, lead both guests from the bungalows to the marked area at the arrival pier.

## What to listen for

| Surface | Running in tropical storm | Dry running |
| --- | ---: | ---: |
| Pier timber | 15 m | 21 m |
| Travertine | 16 m | 21 m |
| Bridge boards | 20 m | 24 m |
| Bungalow hardwood | 23 m | 23 m |
| Service concrete | 28 m | 28 m |

Walking is silent. The numbers are emission radii before occlusion and listener attenuation. Coastal rain partially masks exposed surfaces. The roof chart also controls rain, the surface sheen and the level of the weather bed. The cabana is dry between the two exposed arches. The service route uses two short reflections at 34 and 68 ms. The bots receive one cue per step.

## From the mockup to the game

Reference file `monsoon.jpeg`, SHA-256 `4df4797baaac78e4ef7f9cab25be578433ccaccfee5e4f0b4581258ff1e732dd`. The southeast view establishes the order of the landmarks. The accompanying plan supplies the hidden routes and nominal heights. Coordinates are metres, east is +X, south is +Z and height is +Y. The geometry, thresholds and shot angles are authored for Chokepoint.

* Reception at +2.5 m leads west through the covered bar approach to A at +3 m. The north garden turns around a stone screen on the way to automatic sliding glass doors at B. The screen slows the direct rotation. Five players can start at either end.
* At A, the weir faces the open sea. The lounge drops 0.51 m below the deck. The plant volume starts inland of the water. The south stairs descend to three promenade cabanas and the pier.
* Two timber arches rise 0.97 m over the +1.5 m lagoon deck. A narrow north–south stone causeway makes the central island reachable directly from reception and the arrival gate. The pool and surf stay outside the playable rails. Two staggered garden walls screen the spawns.
* At B, the mockup lifts the roof of the treatment rooms. The playable building has a continuous ceiling at +6.2 m. The 20 cm timber partitions and hollow supply cases admit penetrating shots. Stone counters, plinths and laundry carts supply hard cover.
* The pier apron extends west to the main flight. Three covered stairways meet the −2.5 m service floor. Its roof follows the grade to preserve 3.25 m of structural headroom. The tunnel passes under the south lip of the lagoon, returns to the east bridge landing and continues to the staff stairs at B. The service portal stays open. The spa doors move for operators and followers.
* The limits of the illustration are filled out with a planted coastline, islands, offshore swell and moored launches. The appearance of pool reflections uses a local height chart. Boats and beach furnishings are scenic. Stairs use continuous collision grades with individual rendered treads. The 0.35 m kickplate follows the treads and doorway returns in the existing dark stone batch.

## HD artwork

While Monsoon loads, the squad crosses a teak walkway beside the lagoon. Six 1920 × 1080 views of the resort reflect the weather and hour you picked. The lantern swings harder in a tropical storm, and rain can continue after dark. With reduced motion enabled, the artwork stays still while the loading percentage updates.

Look for the gold lotus in the teak at the arrival pier and again under the central pavilion. The lanterns on the arched bridges lead to the lagoon. The west route passes the open Laguna bar and the turquoise band around the infinity pool. The east route leads to the botanical panels and timber screens of the Samudra spa. Below the lagoon, cool strip lighting, labelled laundry carts and coloured pipe runs mark the service route.

The scene uses Chasm's static batches, Nocturne's masonry and timber, Gorge's crates, bottle cases and planted pots, Sandstone's palm crowns, Bayou vegetation and Bastion wave detail. Monsoon generates its own 1024² colour, normal and surface maps for the travertine, oiled teak and woven reed. A separate contact map keeps the shadows at the feet of objects on the deck and in the laundry on their respective floors. The water uses local approximations for reflections and the glow from the bridge lamps.

Carved eaves, door hardware, deck inlays, step lights, foliage and furnishings are rendered details. They add no new cover or collision surfaces. The original layout, spawn slots, navigation, material penetration rules and mission logic still apply.

From the crest of the east bridge, the centre of A is visible 40.27 m away. From the lagoon cabana, moving the aim toward the terrace stairs puts a timber post in the line of fire. At B, the wall at the top of the staff stairs hides the centre of the plant area while leaving a 10 m angle onto its east edge.

## Reproducing the checks

Run `node --test tests/monsoon*.mjs`. The fourteen passage polylines in [the traversal test](../tests/monsoon.mjs) were specified independently of bot pathfinding. Each is crossed in both directions with a standing capsule, gravity and acceleration. The tests also check 2.1 m of headroom, both storeys at the same coordinates, all opposing spawn pairs at two eye heights and three offsets per side, all ten starts against all zone anchors and objective points, and one connected navigation graph. The dynamic door has its own moving-capsule test. Separate tests cover the weather selector, shelter, team assignments, acoustic cues, follower navigation and projectile exits.

The [HD checks](../tests/monsoon-hd.mjs) compare the serialized layout with its pre-upgrade fingerprint and check the scale and colour space of the new finishes. They also cast rays against the batched architecture along the stairs, bridge arches, spa doorway and four sightlines so projecting trim can be caught even when the physics layout stays unchanged.

The controller uses a 0.32 m radius, 1.8288 m standing height, 1.68 m eye, 0.9144 m crouch, 0.42 m step limit and 20.32 m/s² gravity. The table times continuous 120 Hz controller runs from rest using the native 6.86 m/s knife speed, without combat, from the primary slots to the specified landmarks. The rifle column uses the KZ-47 at 5.6134 m/s. Timings end within 0.23 m of the anchor. The static passage tests use the clear door opening. The sampled rotations do not establish an absolute speedrun minimum.

| Route | Draft, s | Knife, s | KZ-47, s |
| --- | ---: | ---: | ---: |
| Reception → A | 5.2 | 5.32 | 6.36 |
| Reception → B | 7.3 | 7.08 | 8.38 |
| Pier → A via promenade | 13.4 | 12.92 | 15.53 |
| Pier → B via lagoon | 13.5 | 13.94 | 16.60 |
| Pier → B via laundry | 13.5 | 14.78 | 17.83 |
| Reception → palm stairs | 7.9 | 8.95 | 10.46 |
| Pier → palm stairs | 9.3 | 9.52 | 11.53 |
| Reception → central cabana | 4.2 | 5.03 | 6.10 |
| Pier → central cabana | 8.0 | 6.17 | 7.46 |
| Reception → staff stair head via B | 7.3 | 9.13 | 10.86 |
| Pier → staff stair head | 9.6 | 12.72 | 15.35 |
| A → B via reception | 12.5 | 12.22 | 14.56 |
| A → B via lagoon | — | 14.03 | 16.73 |
| Lower Mid → A | 12.6 | 12.92 | 15.56 |

The main site arrivals meet the half-second window using the west and lagoon approaches. The defender routes measure 34.85 m to A and 45.57 m to B in plan view, a ratio of 0.765. The cabana, defender approach to the palm stairs and both staff stair timings remain outside it. Keeping the separate pier and hotel service entrances and the eastern return preserves the paths through the mockup. The service approach includes the full five-metre ascent from the laundry to B.

For browser drills, start the local server and run `node tests/monsoon-browser.cjs`. These exercises use keyboard and mouse input, a controlled simulation clock, state observations for steering and one opposing bot. Full-squad bot runs and human balance testing answer different questions. The official adapter is for local play. The separate multiplayer server has its own map catalogue.
