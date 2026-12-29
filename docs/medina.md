# Medina

Run `npm start` and choose **Play Solo → Medina**. The map opens on a warm afternoon with Coastal wind. Choose Tropical storm, Coastal rain or Heat wave independently of the time preset or a custom whole hour. The launcher shares Medina’s settings across all four activities.

| Local game | Objective |
| --- | --- |
| [Bomb Defusal](http://127.0.0.1:8768/chokepoint.html?map=medina&variant=defusal) | Mercs leave the south gate for the tannery roofs at A or the dye vats at B. Spec-Ops start in the north riad. |
| [Hostage Rescue](http://127.0.0.1:8768/chokepoint.html?map=medina&variant=hostage) | Teams switch ends. Recruit both hostages in the riad and bring them into the rescue zone by the south gate. |
| [Saffron & Stone](http://127.0.0.1:8768/chokepoint.html?map=medina&variant=medina_gallery_hold) | Start on the cedar gallery as Spec-Ops. Watch the cellar steps and the souk arch in a single round at B. |
| [Old Quarter](http://127.0.0.1:8768/chokepoint.html?map=medina&variant=medina_rooftop_sweep) | Carry the C4 as a Merc. Cross the souk bridge to A Short while teammates climb Spice Alley. Only A is active. |

Move with **WASD**, aim with the mouse, walk with **Shift**, crouch with **Ctrl** and jump with **Space**. Buy with **B**, draw the knife with **3** and hold **E** to plant, defuse or recruit. See the [player manual](player-manual.md#controls) for combat and equipment controls.

## Multiplayer

Choose **Medina** in the multiplayer lobby, then **Bomb Defusal** or **Hostage Rescue**. Create a private match and send each guest their own invitation. Invitations and spectator links carry the selected objective. Defusal opens on Spice Alley and Rescue opens at the riad fountain. Both use the map’s warm afternoon lighting.

With the local [match server](https://github.com/lgcarrier/chokepoint-game-server#run-a-match) running, open [Versus Defusal](http://127.0.0.1:8769/versus?map=medina) or [Co-op Rescue](http://127.0.0.1:8769/coop?map=medina&variant=hostage) in two browser windows. The two single-round missions remain Solo activities.

## Reading the mockup

The reference was `medina.jpeg` (SHA-256 `62f3169d85a6f820abe20b442f3f910fd441378296af8200caf200649e9fa700`) and the accompanying 1.0.0 plan. The illustration establishes landmark order and overlapping routes. The plan supplies hidden connections and heights. The playable geometry uses metres within a nominal 100 × 100 m district. East is +X, south is +Z and height is +Y, with the gate at zero. Exact widths, bends and stair runs are authored for Chokepoint.

The [district plan](medina-plan.svg) shows the street in sand, elevated approaches in ochre and lower passages in blue. The ten zones connect through the following passages. The numbers follow the original connection list and the independent [controller traces](../tests/medina.mjs). Each row describes a two-way route.

| Link | Passage | What to check in play |
| --- | --- | --- |
| 01 | Riad → A Short | Pass west of the fountain through the southwest arch at +2.5 m. |
| 02 | A Short → Tannery roofs | Take the west timber steps to the +4.5 m plant level. |
| 03 | Riad → Souk | Descend the central alley to the street at +1.5 m. |
| 04 | Riad → Cedar gallery | Exit east through the carved arch to the +2.5 m landing. |
| 05 | Cedar gallery → Dye vats | Take the lower turn south and enter the +1.5 m basin from the west. |
| 06 | Souk → A Short | Cross under the bridge, climb the east stair and return west along the +4.8 m deck. Descend to the short landing. |
| 07 | Souk → Dye vats | Pass east through the ground-level arch to B. |
| 08 | Medina Gate → Spice Alley | Exit west and turn north between the market stalls. |
| 09 | Spice Alley → Tannery roofs | Follow the dogleg and climb the exterior staircase to A. |
| 10 | Medina Gate → Bazaar | Take the middle arch and descend to −2 m. |
| 11 | Bazaar → Souk | Pass under the south edge of the square and turn west to the open stairwell. |
| 12 | Bazaar → Curing cellar | Take the covered drain east, descending another metre. |
| 13 | Medina Gate → Curing cellar | Take the east arch and descend to the cellar at −3 m. |
| 14 | Curing cellar → Dye vats | Turn north, climb the covered stairs and emerge at the south lip of B. |

**A+** climbs from the plant roof to the +6.8 m drying terrace. **B+** climbs from the north landing to the L-shaped cedar overlook at +4.8 m. These are two additional elevation checks. The A and B plant rectangles use the draft footprints of 12 × 12 m and 14 × 12 m respectively. The upper terrace and gallery sit outside the vertical plant limits.

The illustration cuts away the bazaar and cellar roofs. In play, the vaulted passages have solid ceilings. The souk street remains accessible beneath the bridge. The bazaar crosses under a different part of the same square. At B, the gallery roof shelters the deck and the walkway below, while the centre of the basin stays open to the weather.

## HD artwork

All four activities use the same art pass. The new details are generated in Medina’s map modules. The district plan, objective volumes, collision surfaces, navmesh inputs, cover, weather and round rules stay in their original modules.

- In the riad, follow the eight sides of the fountain into the surrounding [zellige paving](../maps/official/medina/ceramics.js). A continuous octagonal border replaces the centre of the existing floor finish. The upper arcade has carved spandrels, glazed eaves and a row of clerestory windows.
- [Architectural details](../maps/official/medina/architecture.js) follow the nine original collision chords at each gate. Carved doors, shutters, pier collars, brackets and exposed joists distinguish the souk bridge from the cedar gallery over B. The [inlay and lantern charts](../maps/official/medina/inlay.js) supply fired borders, cedar rosettes and pierced lamp panels. [Bougainvillea](../maps/official/medina/terraces.js) grows over the parapets and from balcony planters.
- At A, look for stretched hides, pegged fabric and pigment around the drying racks. At B, the stone courses, bevelled cap blocks and drips follow each vat. The [workshop](../maps/official/medina/atelier.js) also draws the woven spice baskets, citrus, kilims, glazed pottery, fountain jets and animated surface ripples.
- [Surface recipes](../maps/official/medina/surfaces.js) generate limewash, sett paving and earthen terraces with matched colour, normal, roughness and occlusion maps. The kiln bricks and rose plaster reuse texture storage with their own scale or offset. Workshop stains are confined to the corresponding support heights.
- Below the souk, blue ceramic bands mark the bazaar. A [grated channel and supply pipe](../maps/official/medina/waterworks.js) lead toward the curing cellar, where the drain splits into parallel runs. These are visual details on the original floor and walls. The grates do not create openings.

## Loading screen

The launcher and the game share [Medina’s loading scene](../crossing.js). Bomb Defusal opens on [Spice Alley](../assets/launcher/loading/posters/medina.webp), Hostage Rescue on the [riad fountain](../assets/launcher/loading/posters/medina-riad.webp), Saffron & Stone on the [dye vats](../assets/launcher/loading/posters/medina-gallery.webp) and Old Quarter on the [tannery roofs](../assets/launcher/loading/posters/medina-roofs.webp). During a rescue the route goes from the riad courtyard to the south gate.

Each activity selects one 1920 × 1080 background. Night covers 19:00 through 05:00. Otherwise rain takes precedence over twilight at 06:00 and 18:00, followed by heat or daylight. Rain also appears over the night view. The [lanterns](../assets/launcher/loading/medina-lantern.webp) over the [cedar walkway](../assets/launcher/loading/decks/medina.webp) swing farther in a storm and stay still when reduced motion is enabled. The squad advances with game loading progress.

With the game running locally, run `node tests/medina-loading.cjs` to check the scene in English and Québec French. Set `CHOKEPOINT_URL` if the build is served at a different address.

## Geometry, materials and sound

- [Layout](../maps/official/medina/layout.js) supplies the floor slabs, openings, starts, objective volumes and navigation geometry. [Stock](../maps/official/medina/stock.js) places cover and its collision shapes. Visible stair treads follow continuous collision grades. The perimeter uses player-only guards above selected low walls and rails so shots can still pass overhead.
- [Art](../maps/official/medina/art.js) uses Chasm’s material batches, Cloister’s masonry finishes, Gorge’s timber, crates and masonry builder, and Sandstone palms in the surrounding district. The 0.35 m dark stone kickplate follows wall faces, corners and stair treads in the shared stone batch.
- [Medina’s workshop](../maps/official/medina/atelier.js) adds stained vat rims, pigment pools, hides, glazed pots, the riad fountain and striped stalls. Two 2048-pixel-wide atlases carry fabric, clay and liquid details. [Ceramics](../maps/official/medina/ceramics.js) adds 1024² zellige and a 2048² stencil sheet. The contact and lantern textures separate three height bands. Distant roofs and towers are scenery. The faceted vat collision provides a solid top across the visually recessed dye.
- [Weather](../maps/official/medina/environment.js) uses Basilique’s lighting and Isotope’s shelter chart. The chart includes decks and stall canopies. Tropical storm uses the shared `rainstorm` identifier and delayed thunder. Coastal rain is a lighter shower. Try [B at midnight in the storm](http://127.0.0.1:8768/chokepoint.html?map=medina&variant=medina_gallery_hold&layer=rainstorm&hour=0).
- [Round logic](../maps/official/medina/gameplay.js) samples the support beneath each footstep. Running radii before occlusion are 19 m on cobble, 20 m on adobe, 21 m on mosaic or stone steps, 23 m on basin limestone, 27 m on cedar and 28 m under the vaults. Walking suppresses step cues. The fountain, market murmur and periodic timber creak are ambient sources.

With a full squad, two defenders open at each site and one at mid. Attackers split west and bridge for A, rush the cellar for B or split between the souk and cellar. Opening assignments yield to the normal planner on a failed route, objective interaction or late round. The game’s tactical AI chooses combat actions and grenade use.

## Timing targets

The draft gives the following targets in seconds. Use a ±0.5 s window for initial arrivals and ±0.6 s for the two longer transfers. These are design goals. A controller trace through one opening cannot establish a full-round arrival time or the fastest rotation.

| Destination | Spec-Ops | Mercs |
| --- | ---: | ---: |
| Tannery roofs | 5.2 | 13.4 |
| Dye vats | 7.3 | 13.5 |
| Spice Alley choke | 7.9 | 9.3 |
| Souk | 4.2 | 8.0 |
| Curing cellar exit | 7.3 | 9.6 |
| A → B rotation | 12.5 | — |
| Bazaar → A flank | — | 12.6 |

The draft also asks for a minimum 11.5 s rotation and a Spec-Ops A-to-B approach distance ratio of 0.65–0.80. Compare the same starting slot, loadout and finish criterion on both routes. Record entry into the plant volume separately from reaching its anchor. Start opening timers at live play and transfer timers at the stated origin.

Medina keeps [native movement](../engine/rules/simulation.js). Knife speed is 6.86 m/s and the KZ-47 runs at 5.6134 m/s. The capsule radius is 0.32 m. Standing and crouched heights are 1.8288 m and 0.9144 m, with eye heights of 1.68 m and 0.762 m. The step limit is 0.42 m. Gravity is 20.32 m/s², jump height is 1.143 m and acceleration is 34 m/s² on the ground and 9 m/s² in the air.

## Reproducing the checks

Run `node --test tests/medina*.mjs` from the game checkout.

- [Traversal](../tests/medina.mjs) drives the standing capsule from rest at 120 Hz in both directions along each described passage and the two upper approaches. It samples overhead clearance to 2.1 m, checks landing heights and probes stacked surfaces. Separate assertions cover buy zones, navigation connectivity from all ten starts, objective access and opposing spawn sightlines at two eye heights and three lateral offsets. The same file checks both ends of each kickplate, crouch jumps at A’s perimeter and the footstep radii that bots receive.
- [Rounds](../tests/medina-rounds.mjs) checks both mission openings, all five bot slots on each team, three attack plans, objective handoff and navigation from each hostage to the rescue zone. In Old Quarter, the local carrier assignment takes effect at the live round signal. The buy phase can show another carrier.
- [Weather and audio](../tests/medina-weather.mjs) checks launch settings, all hours, shelter at different elevations, shower strength, storm cues and reuse of the market ambience buffer. These tests inspect state and geometry. In-game listening, real device performance and human match balance require separate checks.
- [HD checks](../tests/medina-hd.mjs) verify the area and height of the courtyard mosaic, supported drain grates, lantern charts, unchanged layout data during architectural dressing and the material channels used for runoff and contact shading.
- In a loaded level, `window.__medina.shots` provides fixed views for the overview, approaches and interiors. `window.__medina.diagnostics()` reports geometry, navigation, trim and weather. For round checks, play both plant sites, escort both followers into the gate zone, and replay each single-site mission with the selected hour and weather.
