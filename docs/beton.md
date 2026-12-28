# Béton

[Route plan](beton-plan.svg) · [Bomb Defusal](http://127.0.0.1:8768/chokepoint.html?map=beton&variant=defusal) · [Hostage Rescue](http://127.0.0.1:8768/chokepoint.html?map=beton&variant=hostage)

Béton takes place in an interlocking concrete housing complex on the St. Lawrence, inspired by Montréal’s Habitat 67. Start the game with `npm start`. Under **All maps → Béton**, choose clear skies, a rainstorm, light snow or a snowstorm. Keep the default late afternoon sun, pick dawn, midday, dusk or night, or set a specific hour.

## Playing the map

- **Spec-Ops** start at the northern elevators. Take the west gallery to A or enter B from the northeast pedestrian street. The central stairs lead down to the court. The glazed passage beside them stays at bridge height.
- **Mercs** start at the river. Run west past the vans and climb the terraced stairs for A. From the intermediate landing you can turn east and join the court. The driveway ramp takes you down to the garage. Turn left for the court or follow the signs east and climb to B.
- **A** is the roof garden. The birch planters and ribbed skylights break up the view from the stair landing. Wood cases give less protection than concrete.
- **B** has two floors. The mezzanine overlooks the red circle on the lower floor. Only the lower floor accepts a plant.
- **Hostage Rescue** reverses the starts. Spec-Ops escort both residents from the duplex back to the quay.
- **[Modular Lockdown](http://127.0.0.1:8768/chokepoint.html?map=beton&variant=beton_skybridge_watch)** starts a defender on the glass bridge. **[Expo Breach](http://127.0.0.1:8768/chokepoint.html?map=beton&variant=beton_garage_breach)** puts the player in charge of the C4 for a B attack. The east approach and loft are tactical choices. The mission checks the plant site without forcing the player through checkpoints.

## Layout and movement

The supplied cutaway looks north from the river. The playable layout keeps the west garden, eastern duplex, elevator plaza, three glass crossings, sunken court and parking approach in their relative positions. The garage lid and duplex roof come off only for the inspection view. Unseen stairs, landings, wall thicknesses and partitions are inferred. The stair from the court to the skybridge supports the garage split in the draft. A fourth glazed passage connects the plaza directly to the bridge so defenders can reach Mid on time. The court also remains traversable underneath.

The footprint fits inside 100 × 100 m. Heights use the quay as zero. The garage is at −3.5 m, the courtyard at +3.5 m, both sites and the plaza at +7.5 m, and the loft at +11 m. World +Y is up and +Z is south. The scenery and shadow bounds extend past the playable perimeter. Stair treads follow continuous collision slopes. The glass bridge has a 4 m deck within the wider Mid zone.

The game uses its regular movement controller and equipment speeds. At 60 Hz the knife speed is 6.86 m/s, the OPS M4 runs at 5.842 m/s and the Mercs’ KZ-47 at 5.613 m/s. The table gives the fastest successful standing starts with a knife across the tested routes, without buying, enemy contact or jump shortcuts. Times are in seconds.

| Destination from first spawn | OPS draft | OPS measured | Mercs draft | Mercs measured |
|---|---:|---:|---:|---:|
| A centre | 5.20 | 5.02 | 13.60 | 13.13 |
| B centre | 7.30 | 7.63 | 13.80 | 13.35 |
| Garden stair exit | 7.80 | 7.32 | 9.40 | 9.13 |
| Glass bridge centre | 4.30 | 4.30 | 8.50 | 8.38 |
| East stair exit | 7.30 | 7.45 | 9.80 | 9.85 |

A to B measured 11.90 s against 12.40 s. The route from the garage through the court and over the bridge to A measured 12.28 s against 12.70 s. Both are within the draft’s 0.60 s allowance. The OPS route distance ratio to A and B is 0.659. Timings are between marked positions. A player can start planting before reaching a site centre.

The tactical opening assigns two defenders to each site and one to the bridge. Attacking options split between west and court for A, downstairs and loft for B, or the bridge and east stairs for B. Combat, utility, dropped charges and retakes follow the shared AI.

## HD landmarks

The four missions share the same scenery. The HD pass preserves the floor elevations, collision, cover, spawns, objectives and acoustic zones.

- **Garden and terraces.** Look for the zinc fittings on the ribbed skylights. The light wells turn amber after dark. Cedar planters, seasonal flowers and a mix of shades, reading lamps and planted balconies distinguish the stacked apartments.
- **Elevators and glass passages.** A brass and teal star marks the elevator plaza. Follow the cedar handrails under the timber ceiling fins. Bronze floor borders stop at the openings to the stairs and adjoining passages.
- **Lower court.** A stepped ceramic mural follows the stair wall. Its sun, apartment blocks and river waves face the approach from the garage.
- **Duplex.** The walnut stair leads up to a strip-wood mezzanine. The globe chandelier hangs over the living room, near a record console and built-in shelving. The red B on the end of the counter is visible over the bench from the entrance.
- **Garage and quay.** Numbered stalls, service cabinets, ductwork, wheel marks and drain grates lead out to Quai 67. From the railing, look toward the bridge for a moored tug with tyre fenders and a red wheelhouse roof.

## Materials and sound

The scene builds on the industrial finishes, Basilique cases and seasonal weather, Marquee vans, harbour containers and Bastion water. A seeded 1024 × 1024 aggregate texture gives the concrete, paving and terrazzo different grain, relief and sheen. The vertical concrete shows formwork joints, tie holes and runoff. The exterior surfaces use the roof mask for snow and rain. Custom 2048 px atlases cover apartment glazing, ceramic artwork and signs. All 134 playable wall sections share a dark 0.35 m kickplate batch, including sloped returns. Extra strips mark the loft and exposed slab bases.

The acoustic model samples the supporting surface so the bridge and underpass differ at the same map coordinates. Running ranges are 18 m on asphalt, 19 m on concrete, 21 m in the garden, 25 m on the glass crossings, 27 m on stairs and 28 m in the garage. Walking suppresses steps. The glass passage adds short reflections and the garage adds a longer echo. Reflections and the distant horn do not create additional AI cues.

## Reproducing the checks

Run the first command from the repository root. The browser checks use Chrome and a local game server started in another terminal with `npm start`. Set `CHOKEPOINT_URL` for a custom port.

```sh
node --test tests/beton.mjs tests/beton-timings.mjs tests/beton-tactics.mjs tests/catalog.mjs
node tests/missions.cjs beton
node tests/beton-play.cjs
MEASURE=1 node tests/beton-browser.cjs
```

The route tests traverse every link in both directions, check the loft separately and sample overhead clearance. The navigation graph has 6,804 nodes in one connected component. The lowest overhead clearance sampled along these runs was 2.36 m. All 25 opposing spawn pairs were out of sight.

The keyboard tests run short one-on-one matches with a 60 Hz simulation clock and sparse rendering. They exercise both plants, escort both residents, reach the bridge during Modular Lockdown and visit the loft before planting downstairs during Expo Breach. They check purchases, the next round and replay settings.

The browser checks inspect daylight, night rain, daytime rain, light snow and a snowstorm. They check shelter, moving precipitation, finite geometry, wall trim, the HD materials and removal of the pendant with the roof in the cutaway. The clear HD scene reports 272,252 triangles in 61 map batches. The winter version uses 271,830 triangles. The optional 15 s measurement runs a live ten-player match from the quay at native 1920 × 1080 on High with dynamic resolution off.

In back-to-back one-minute 5v5 rainstorm matches in Chrome 159 on an Apple M1 Max at native 1080p High, the original averaged 57.4 FPS and HD averaged 51.4 FPS. The 95th percentile frame time rose from 23.8 to 32.1 ms. Both runs used the same input script and seed, though the fights and viewpoints differed. A three-minute HD run with other rendering jobs active averaged 49.7 FPS and showed occasional stalls. A separate 30 s run with adaptive resolution averaged 59.0 FPS and reached 1536 × 864 internally. Physical phones, human team balance and live listening remain unverified.
