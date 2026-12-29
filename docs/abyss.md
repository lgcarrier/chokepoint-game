# Abyss

An aquarium after closing. Pick up one staff member in the northwest lab and a second staff member in the northeast reef restaurant. Bring **both** through the ticket atrium's rescue area. A bright silhouette in the shark tunnel gives the defenders an early warning. To stay out of view, take the staff stairs just east of the tunnel entrance.

[Explore the ten zones and fifteen passages](abyss-survey.html) · [Player controls](player-manual.md#controls)

![Shark tunnel looking north from the atrium](../assets/launcher/vintage-maps/abyss.jpg)

## Play locally

Run `npm start` from the game directory, then choose **Play Solo → Hostage Rescue → Abyss**. The links below use the default local port. Move with WASD, aim with the mouse or arrow keys, walk with Shift and open the buy menu with B. Face each hostage at close range and hold E for 0.6 seconds. Wait for the escort to cross the marked area.

| Entry | Assignment |
|---|---|
| [Hostage Rescue](http://127.0.0.1:8768/chokepoint.html?map=abyss&variant=hostage) | Spec-Ops start at the ticket desk. Mercs start above the filter wells. Five starts per side. |
| [Bomb Defusal](http://127.0.0.1:8768/chokepoint.html?map=abyss&variant=defusal) | Starts and buy zones swap so Spec-Ops can defend A in the lab and B in the restaurant. Hold E to plant or defuse. |
| [After Hours](http://127.0.0.1:8768/chokepoint.html?map=abyss&variant=abyss_pipe_extract) | Single round as Spec-Ops. Approach the restaurant through maintenance, take the trench back, then recover the lab hostage. |
| [Deep Pressure](http://127.0.0.1:8768/chokepoint.html?map=abyss&variant=abyss_catwalk_lockdown) | Single round as a Merc. Watch the gallery stairs and cut off the escort. |

The solo briefings suggest routes. Normal victory conditions, including elimination, still apply. Retry resets both hostages. Mission names, objectives and briefings are available in English and Québec French. In-world signs use French.

## Multiplayer and loading screen

In the [match server](https://github.com/lgcarrier/chokepoint-game-server#run-a-match) lobby, select **Abyss** and choose **Hostage Rescue** or **Bomb Defusal**. After Hours and Deep Pressure are solo missions.

The loading screen follows the team through a glass gallery. A biologist follows Spec-Ops during a rescue. The Mercs bring the C4 to the restaurant in Bomb Defusal. The gallery uses rising bubbles indoors, independent of outdoor weather.

To customize the scene, edit `abyss` and its two mission routes in [crossing.js](../crossing.js). The scene selects the poster, [walkway](../assets/launcher/loading/decks/abyss.webp), uniforms, first team, civilian, weather, haze and bilingual landmarks. The swimming shark and door light are in [crossing.css](../crossing.css). Both game modes use the same artwork.

## Reading the plan

North is decreasing Z. Dimensions are in metres. The cutaway establishes which rooms meet, and the design coordinates fix the objectives. Select a passage in the [survey](abyss-survey.html) to see its route and measured opening. The inset separates the two floors under the tank.

- **West** connects the atrium to the rainforest and then to the lab. Two timber crossings climb past the falls from grade to +2.5 m.
- **Mid** runs from the atrium up to the acrylic vault at +0.5 m. A gallery at its north end leads up three stair flights to the lab walkway, central catwalk and restaurant service corridor.
- **Lower Mid** descends from the atrium to −2.8 m under the same stretch of glass. The trench opens east into maintenance. A dry stair shaft alongside the vault returns to the north end of the tunnel. This offset keeps the tank sealed and the return path usable by escorts.
- **East** takes the staff door down to the two pipe aisles at −1.5 m, then climbs to the restaurant at +2 m.
- **North** links the +3 m filtration deck to both service wings. The west airlock leads to the lab. The longer east route doubles back around the manifold before the kitchen. The two hostages are at X/Z (18, 22) and (82, 22). Extraction covers X 42–56 and Z 84–92 at grade.

The 100 m square is the design envelope. The central tank spans multiple rooms. The actual walkable tube is 6 m wide by 26 m long, with a 4 m portal on the atrium approach. The gallery, staggered catwalk and kitchen return take the place of overlapping rectangular room bounds. Doorways stay open. Collision follows solid furniture envelopes, sloped stair surfaces and the acrylic arch. Movement clips keep players on the bridges, with separate low rail hit surfaces. Cover and smoke use native game rules. Exact penetration tiers, two-player choke counts and single-smoke coverage are unverified.

## Visibility and sound

The central line runs from the vault to the atrium entrance. The filtration deck and stair head interrupt the line between spawns. Scripted Merc assignments put two guards on each wing and one in Mid. After a lab pickup, a restaurant guard heads to the falls. After a restaurant pickup, a lab guard heads to the trench. The central guard moves into the tunnel on either pickup.

Running footsteps use nominal ranges of 18 m on the bridges, 20 m on restaurant wood, 21 m on lab tile, 22 m in the atrium, 26 m in the tunnel, 27 m on wet concrete and 29 m on steel. Walking suppresses step events. Twelve positional ambience sources cover the falls, filters, tank, pipes and public spaces. Floor separation and occlusion affect what reaches the listener.

## Art and construction

[The level](../maps/official/abyss/) reuses Line 42 ceramic and terrazzo maps, Nightshift finishes, Marquee furniture, Sandstone palms, shared industrial materials, masonry and shipping crates. Bastion's wave field drives water detail. Abyss adds the curved vault, swimming sharks, rays and schools of fish, reef, falling water, whale skeleton, scientific equipment, plant machinery and custom wayfinding. Separate light fields cover the upper and lower routes.

The HD pass gives each route its own landmarks. A brass compass rose marks the atrium floor. Glazed fish scales and illuminated rings frame the walk through the reef. Orchids, ferns and spray follow the timber bridges to the west. On the east route, follow the enamel pipes and numbered gauges toward the restaurant. Small fittings share the collision of the surfaces beneath them. The route openings, sightline blockers and playable cover are unchanged.

Each solid wall gets a dark 0.35 m kickplate, including the returns at doors. Graded spans split at tread intervals. Two more strips cover exposed edges where the rainforest deck sits above the stream. The rendered level groups 357 pieces for 113 wall spans and those extra edges into one instanced mesh.

## Validation

Run `node --test tests/abyss.mjs` to drive the native controller at 60 Hz. Run `node tools/abyss-survey.mjs` to regenerate the interactive plan and check each opening against the solid geometry. With a local build running, use `node tests/missions.cjs abyss` and `node tools/solo-validation.mjs --filter abyss --jobs 1`.

The initial survey used gameplay build `84aa44e54dcd582f9b27` and layout `9157001dbcff`.

- All 15 openings match the planned widths. All 30 directional walks completed. Minimum sampled headroom was 2.61 m.
- All 6,172 navigation nodes were reachable in one component. All 900 standing and crouched sightline samples between opposing spawn groups were blocked.
- Timings below use the native knife speed of 6.86 m/s, standing eye height of 1.68 m, acceleration and collision. They exclude buy time. The controller tries both directions of path search and retains the fastest completed route. Human routing can vary.

| Destination | Merc target | Merc run | Spec-Ops target | Spec-Ops run |
|---|---:|---:|---:|---:|
| H1 lab, all five starts | 5.2 s | 4.77–5.08 s | 13.4 s | 13.00–13.43 s |
| H2 restaurant, all five starts | 7.3 s | 7.12–7.45 s | 13.5 s | 13.23–13.73 s |
| Upper waterfall bridge, first start | 7.9 s | 8.97 s | 9.3 s | 9.12 s |
| North mouth of tunnel, first start | 4.2 s | 4.67 s | 8.0 s | 8.23 s |
| Restaurant staff threshold, first start | 7.3 s | 8.60 s | 9.6 s | 11.33 s |

The Merc H1/H2 distance ratio ranged from 0.652 to 0.719. The H1 to H2 run took 12.08 s over 81.43 m. The upper bridge from the north and the east threshold from both sides exceeded the proposed half-second tolerance. The measured east route includes the staff detour and stairs.

Hostages follow on foot using the game's catch-up behavior with a 4.9 m/s base setting. A keyboard drill took 19.12 s from the lab pickup to rescue via Mid and 17.50 s from the restaurant through the trench. The lab return exceeded the proposed 14.6 s. These runs include braking and turning at doorways. Human balance and physical mobile play remain untested.
