# Sugar Shack · Cabane à sucre

Open **All maps → Sugar Shack** in the local launcher. Choose **Clear**, **Rainstorm** or **Snowstorm**, then select the default March afternoon, a preset or a custom hour from 0 to 23. These controls apply to all four activities.

| Activity | Objective |
| --- | --- |
| Bomb Defusal | Defend or attack the boiler barn at A and the dining hall at B. |
| Hostage Rescue | Start as Spec Ops at the south vans. Escort four people from the dining hall back to the grove entrance. |
| Spring Thaw | Hold A as Spec Ops for one round. Listen for the stone stairs and check the double barn doors. |
| Sapline Breach | Carry the bomb as a Mercenary. Use the west grove or the cellar to take A. |

## Sugar Shack HD

From the vans, follow the blue sap lines west to the red doors of **A · Bouillerie**. The two working evaporators have copper fittings, pressure gauges and separate flagstone hearths. The track to the east passes the taffy counter and leads through teal doors to **B · Salle à manger**. Look for the winter prints, the menu and the place settings along the long tables. Underground, illuminated signs mark the three ways out of the reserve.

Use **WASD** to move, the mouse to aim and the left mouse button to fire. Press **B** to shop during the buy period. With the bomb, select **5** and hold **E** in the site. Defenders hold **E** at the planted bomb to defuse. In Rescue, face each staff member and use **E** to start the escort.

## Reading the mockup

North is toward decreasing Z. Coordinates are in metres on a 100 × 100 farm. The illustrated openings over the barns and cellar are cutaways. In a match both barns have solid roofs, and the centre of the yard is playable directly above the cellar. The cellar floor is 3.2 m below grade. The three stairwells have stone treads over continuous collision ramps.

| From | To | Passage |
| --- | --- | --- |
| North lodge yard | Boiler barn | 3.8 m side door |
| North lodge yard | Tractor yard | Open approach past the maple |
| North lodge yard | Lodge porch | 4 m gap in the rails |
| Lodge porch | Dining hall | 3.8 m double doors |
| Tractor yard | Boiler barn | 4 m side opening |
| Tractor yard | Dining hall | 4.2 m side opening |
| South grove entrance | Maple grove | Mud track west of the vans |
| Maple grove | Boiler barn | 4.4 m double doors past the two sheds |
| Maple grove | Root cellar | 3.2 m west stairs |
| South grove entrance | Root cellar | 3.4 m south stairs |
| Root cellar | Tractor yard | 3.4 m northeast stairs |
| South grove entrance | Taffy lane | Fenced track around the firewood |
| Taffy lane | Dining hall | Sheltered pavilion and 4.6 m entrance |

All 13 passages are tested in both directions with the standing controller, including 2.1 m headroom probes along each route. The navigation graph has 12,903 nodes, 526 stacked cells and one connected component. The tests check all ten starts against the nine zone anchors, the hostages, the rescue point and the upper yard. All 900 spawn visibility probes are obstructed, including crouched and shoulder-offset rays.

## Route timings

The test starts at the first spawn on each side and follows fixed waypoints to the painted site letter or yard anchor. It uses the normal acceleration, gravity and collision solver at 120 Hz. Chokepoint sets speed by weapon, with 6.86 m/s for the knife and 5.61 m/s for the KZ-47. Freeze time, opposition and buying are excluded.

| Route | Draft (s) | Knife (s) | KZ-47 (s) |
| --- | ---: | ---: | ---: |
| Spec Ops → A, tank aisle | 5.1 | 4.90 | 5.82 |
| Spec Ops → B, porch | 7.2 | 7.22 | 8.62 |
| Mercs → A, west sheds | 13.6 | 13.61 | 16.53 |
| Mercs → B, taffy lane | 13.4 | 13.17 | 15.92 |
| Spec Ops → Mid | 4.3 | 3.92 | 4.75 |
| Mercs → Mid, across the deck | 8.4 | 8.00 | 9.71 |
| Spec Ops → west sheds, through A | 7.8 | 8.94 | 10.73 |
| Mercs → west sheds | 9.3 | 9.47 | 11.50 |
| Spec Ops → pavilion entrance, through B | 7.2 | 9.72 | 11.51 |
| Mercs → pavilion entrance | 9.4 | 11.10 | 13.13 |
| Mercs → Mid, via the cellar | — | 10.33 | 12.18 |
| Mercs → A, via cellar and Mid | 12.5 | 14.11 | 16.78 |
| A → B, north of the yard fence | 12.2 | 11.95 | 14.12 |
| A → B, exposed gap at the shed | ≥11.5 | 9.68 | 11.54 |

The two Spec Ops site routes measure 31.7 m and 47.3 m in plan view, a ratio of 0.67. The exposed gap lets a player beat the proposed rotation minimum. Closing it would also close the direct approach from the northeast stairs to Mid. The cellar keeps players out of sight at the cost of a longer run and louder footsteps. The shortest possible lines, opening-duel fairness, number of smoke grenades needed and human team balance remain playtest questions.

## Cover and sound

The engine uses material and thickness to resolve each shot. The KZ-47 test stops at A’s stainless evaporator and penetrates B’s timber screen and picnic tabletop. Shots along the length of a table or through a deep stack of logs can stop earlier. The 0.35 m kickplates reuse the dark wood and stone material batches on all 43 wall segments. Trim on the inside of a stairwell follows the 20 treads.

| Contact | Run radius | Walk radius |
| --- | ---: | ---: |
| Spring mud | 20 m | 3 m |
| Crunching slush | 20 m | Silent |
| Packed gravel | 19 m | Silent |
| Porch and dining hall planks | 25 m | Silent |
| Boiler barn boards with room reflections | 26 m | Silent |
| Cellar stone with vault reflections | 28 m | Silent |

The mud and slush use the same track field as the terrain shader. Forest wind, meltwater, steam and the two wood fires are positional or ambient sound sources. Defenders open with two positions at A, one at Mid and two at B. Attackers can split grove and cellar, rush the pavilion, or pinch B through Mid. The common bot logic handles grenades, dropped bombs, plants and retakes.

## Implementation and checks

The [scene](../maps/official/sugar-shack/scene.js) uses [one layout](../maps/official/sugar-shack/layout.js) for art, collision and gameplay. The [pine finishes](../maps/official/sugar-shack/finishes.js) generate colour, normal and surface maps from the same knots and grain. Separate lighting masks keep the wooden floors and the cellar paving independent. The porch and taffy roofs end against the hall walls while the weather cover overlaps at the seams. The launcher photo uses the scene’s `card` camera at a 59° vertical field of view.

Sugar Shack reuses Nocturne’s materials, Bayou’s galvanized roofing, Gorge’s timber alignment, Marquee’s van body, Chasm’s batch builder and the Basilique and Isotope weather systems. The project’s multiplayer server has a separate map list.

Run `node --test tests/sugar-shack.mjs` for the movement, route timings, navigation, sightline, kickplate, audio, cover and tactics checks. With the game running on the standard local port after `npm start`, use the following commands.

```sh
node tests/missions.cjs sugar-shack
node tests/sugar-shack-browser.cjs
node tools/solo-validation.mjs --filter sugar-shack --jobs 2
```

The keyboard checks use a fixed clock and one opposing bot. They cover purchasing, plants from both lanes and the cellar, defuses, a four-person rescue, both solo missions and the launcher controls. The 5v5 runs exercise both bot policies. For an overhead inspection in a debug session, use `window.__sugarShack.cutaway(true)` and restore the roofs with `window.__sugarShack.cutaway(false)`. This only changes the presentation.
