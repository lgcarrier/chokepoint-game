# Yokocho

The north shrine overlooks a district of late-night arcades and karaoke rooms. The shortest surface route between the two sites goes through Shrine Alley. Two flights from the subway reach different ends of the glass arcade at Mid. Listen for a change in footfalls before turning your back on either stairwell.

![Yokocho floor plan showing both levels and all fourteen connections](yokocho-plan.svg)

## Play

Run `npm start` from the project root. Choose **Yokocho** in the launcher. The map opens at midnight in a rainstorm. Coastal wind, light snow and a snowstorm are also available. Choose a preset or set any hour from 00 to 23. Time and weather apply to all four activities.

| Activity | Starting position | Goal |
| --- | --- | --- |
| Bomb Defusal | Spec-Ops at Shrine Alley, Mercs at Taxi Stand | Plant or defend the ground floor at either site. |
| Hostage Rescue | Spec-Ops at Taxi Stand, Mercs at Shrine Alley | Bring two people from each venue to the taxi stand. |
| Midnight Quarter · Le quartier de minuit | Spec-Ops on Shotengai Bridge | Defend B against a split through Torii Alley and the basement. |
| Last Token · Le dernier jeton | Mercs at Taxi Stand | Carry the C4 through the subway and take A while teammates push Lantern Street. |

Move with **WASD** and aim with the mouse. Press **B** to buy, **Shift** to walk quietly, **Ctrl** to crouch and **Space** to jump. Hold **E** to plant, defuse or escort. See the [player manual](player-manual.md) for combat and team controls.

## Multiplayer and loading screen

In the [match server](https://github.com/lgcarrier/chokepoint-game-server#run-a-match) lobby, select **Yokocho** and choose **Bomb Defusal** or **Hostage Rescue**. Midnight Quarter and Last Token are solo missions.

The team crosses a lantern bridge toward a karaoke bar. Dr. Nakamura follows Spec-Ops during a rescue. In Solo, choosing winter or a snowstorm replaces the rain with snow on the loading screen. Coastal wind clears the rain.

To customize the scene, edit `yokocho` and its two mission routes in [crossing.js](../crossing.js). The scene selects the poster, [walkway](../assets/launcher/loading/decks/yokocho.webp), uniforms, first team, civilian, weather, haze and bilingual landmarks. The neon sign and its reflection share an animation in [crossing.css](../crossing.css). Both game modes use the same artwork.

## Routes from the concept

The drawing shows the streets and the exposed underground rooms together. The playable version puts solid floors between them. North is toward decreasing Z. Each number on the plan identifies a two-way link checked with the player controller.

| Links | Route | What to watch |
| --- | --- | --- |
| 1, 2 | Shrine Alley → Fire Stairs → Retro Arcade | The exterior steel stairs reach the east balcony. Follow the north gallery to the interior stairs. A rear door below the balcony also reaches the arcade floor. |
| 3 | Shrine Alley → Shotengai Bridge | A vending bank breaks up the north approach. The barrel-vaulted glass canopy shelters the crossing. |
| 4, 5 | Shrine Alley → Torii Alley → Karaoke Hall | Pass the gate, turn around the delivery wall and clear the booths on entry. |
| 6, 7 | Shotengai Bridge → Torii Alley or Fire Stairs | The two crosswalk exits let attackers split either site. |
| 8, 9 | Taxi Stand → Lantern Street → Retro Arcade | Turn between the two shop fronts and enter below the gallery. The vending corner breaks up the long sightline. |
| 10, 11 | Taxi Stand → Subway Junction → Shotengai Bridge | The west stairs are faster. The longer east return runs directly under the bridge before doubling back. |
| 12 | Subway Junction → Service Basement | A tiled corridor joins the two lower lanes without exposing players on the street. |
| 13, 14 | Taxi Stand → Service Basement → Karaoke Hall | Descend behind the taxis, round the storerooms and climb into B opposite the booth row. |

The 100 m concept uses native Chokepoint metres and movement. The street is at 0 m, both sites are at +0.5 m, the gallery is at +4 m and the lower routes are at −3.2 m. The arcade and karaoke ceilings are at +7.5 m and +6.5 m. The canopy rises to +6 m. The subway extends north to Z 40 to pass beneath the bridge. The taxi concourse reaches both flanks and Lantern Street narrows to a 14 m frontage before cover. The A plant area extends one metre farther north than the sketch. Standing on the balcony above it cannot start a plant or defuse.

## Cover, sound and materials

- Look for the koi banners above the bridge to find Mid. The checkerboard floor and illuminated cabinets mark A. The fan-pattern carpet and backlit bar mark B. In the subway, yellow tactile strips lead between the stairways and tiled junction.
- The rain leaves a wet edge under the canopy and around parked cars. Close to the player, raindrops make small rings on the pavement. They freeze when paused and are disabled on Low or with reduced motion enabled.
- A Kestrel M4 can punch through a 0.74 m cabinet shell or a 0.18 m booth divider. The game uses actual material thickness and weapon penetration for the draft’s Tier 2 cover. Concrete pillars, steel vending machines and the taxis stop the tested shot.
- Movement sound follows the floor under each actor. The bridge and subway can share the same X and Z coordinates and sound different. Walking suppresses step events. Running affects the player mix and bot hearing.
- The district shares Kowloon’s surface materials and neon lighting, Ruelle’s print details, Nightshift’s sedans, Marquee’s delivery van and the Basilique weather system. Yokocho generates its storefronts, festival prints, arcade graphics, lounge graphics and station posters locally. The festival artwork shares one 2048 × 2048 texture across banners, menus, vending machines and vehicle details.
- A dark 0.35 m kickplate follows all 110 wall runs, including the slopes. Seven additional upper-level and stair sections share the same draw call. The booth trim shares the lounge materials.
- The default defence sends two operators to A, one to Mid and two to B. The attack can split three west and two upstairs, rush the basement or split three through Torii Alley and two through the basement. Grenades follow normal bot decisions.

| Surface | Running sound radius |
| --- | ---: |
| Rain on exposed asphalt | 16 m |
| Dry or covered asphalt | 20 m |
| Snow or karaoke carpet | 18 m |
| Arcade floor | 22 m |
| Fire stairs or service concrete | 27 m |
| Subway tile | 28 m |

## Validation and balance

Run `node --test tests/yokocho.mjs`. The route fixtures are specified independently of the map’s bot links. They check both directions, at least 2.1 m of clearance, the two additional paths, five spawns per team, buy zones, no direct opposing spawn sightline, connected navigation, floor-specific objectives, penetration and hearing. Browser checks against a running package use `node tests/launcher.cjs` and `node tests/missions.cjs yokocho kowloon`.

These are controller runs from rest at 60 Hz with a knife. The reference routes pass through the numbered waypoints. A player who cuts the corners or bypasses a site centre can arrive earlier. Times are in seconds.

| Destination | Draft OPS / Mercs | Waypoint OPS / Mercs | Additional direct runs |
| --- | --- | --- | --- |
| A centre | 5.2 / 13.4 | 5.58 / 13.28 | OPS 4.52 |
| B centre | 7.3 / 13.5 | 7.67 / 13.55 | OPS 5.97 |
| Mid | 4.2 / 8.0 | 4.18 / 8.38 | |
| Lantern Corner | 7.9 / 9.3 | 9.67 / 9.22 | OPS 8.23 |
| Basement exit | 7.3 / 9.6 | 10.62 / 10.63 | OPS 8.28, Mercs 9.95 |
| A to B | 12.5 / — | 12.47 / — | OPS 9.87 |
| Subway to A | — / 12.6 | — / 12.68 | |

Three waypoint approaches exceed the draft’s half-second tolerance. The direct west run and the direct Mercs basement run close two of those gaps. The direct Spec-Ops basement approach is still 0.98 s long. The Spec-Ops A/B arrival ratio is 0.73 via the waypoints and 0.76 on the direct runs. **The rear doorway allows a faster rotation than the 11.5 s design minimum.** The direct A-to-B test takes 9.87 s with a knife and 11.48 s with a Kestrel M4. That trade-off keeps the ground floor accessible for retakes and rescues. Human teams should test early pressure on the basement stairs and how quickly defenders can switch sites.
