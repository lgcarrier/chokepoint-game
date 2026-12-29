# Chokepoint

**[Play solo](https://chokepoint.aidaredevils.chatgpt.site/)** · **[Play multiplayer](https://chokepoint-multiplayer.aidaredevils.chatgpt.site/)** · [Player manual](docs/player-manual.md)

Chokepoint is a tactical first-person shooter for the browser, available in English and French. It pairs 3D environments with animated 2D operators, weapons and equipment.

- **Solo** offers 31 combat maps, 58 single-round missions and the Proving Grounds practice course. Play a standard 5v5 match against bots or [customize the teams](docs/player-manual.md#custom-matches) and take over a surviving teammate after elimination.
- **Multiplayer** supports all 31 official combat maps in the matching game and server builds. Select **Bomb Defusal** for 30 maps or **[Hostage Rescue](docs/hostage-rescue.md)** for 25. The [player manual](docs/player-manual.md#multiplayer-maps) lists the maps that support one mode. Choose **Co-op**, **Versus** or **Custom teams** with one to five players per side. Select **Create private match**, send each guest a separate invitation and keep the host tab open.

[Play locally](#play-locally) · [Match server](https://github.com/lgcarrier/chokepoint-game-server) · [Bot training](https://github.com/lgcarrier/chokepoint-game-ml) · [Community maps](#community-maps-mods) · [Test a change](#test-a-change)

## Play locally

Use Node.js 22 or later and a browser with WebGL 2. If you've already cloned the game, run `npm start` from its root.

```sh
git clone https://github.com/lgcarrier/chokepoint-game.git
cd chokepoint-game
npm start
```

Open the [local main menu](http://127.0.0.1:8768/) or [play Bomb Defusal on Frimas](http://127.0.0.1:8768/chokepoint.html?map=frontenac&variant=defusal). To change the port, set `PORT` when you start the server, as in `PORT=9441 npm start`. The browser stores installed maps and replays for the address you use, including the port.

You can build and play the game without downloading dependencies. Run `npm run build` after changing source files. It replaces the contents of `dist/` with a new static site. To serve the latest build, run `npm run serve`.

For the optimized solo release, use `npm run build:solo` with FFmpeg and its `libopus` encoder installed, then `npm run serve`. This packs sound effects and radio calls by language. The original WAVs remain available for browsers that cannot decode Opus. Both builds bundle the opening sprite descriptions. See [solo validation](docs/solo-validation.md#loading-and-frame-times) for the browser checks.

For two players and eight scripted bots on a local server, follow the [multiplayer setup guide](https://github.com/lgcarrier/chokepoint-game-server#run-a-match). Solo play requires no match server.

## Your first round

Choose **Learn to Play** to try every weapon for free at Proving Grounds. To jump into a match, choose **Play Solo → Bomb defusal → Frimas**.

**Spec-Ops** defend bomb sites, rescue hostages or escort a VIP. **Mercs** plant the C4, guard the hostages or intercept the VIP. Each operator has one life per round. In a full match, the first team to win 16 rounds wins. A 15–15 finish is a draw.

1. Choose **Spec-Ops**, click one of the four operators below the team buttons and select **Enter match**.
2. At spawn, press **O** then **7** to buy a Defusal Kit. Press **O** then **5** for a Smoke Grenade. You have $300 left and a loaded pistol.
3. Press **Z** then **5** to ask a teammate to follow you. Move with **W A S D**, aim with the mouse and left-click to fire. Follow the **A** or **B** marker to defend a site.
4. To block a sightline, press **Q** until you see **Smoke**, hold the left mouse button to prepare the throw and release it. Press **2** to draw your pistol again.
5. If the Mercs plant the bomb, check the site below the radar and follow the beeps. Get close, face the C4 and hold **E** without moving until the progress bar fills. Your kit cuts the time from 10 seconds to 5.

The **[player manual](docs/player-manual.md)** covers [gameplay](docs/player-manual.md#gameplay), [controls](docs/player-manual.md#controls), [operators](docs/player-manual.md#operators), [weapons](docs/player-manual.md#weapons), [equipment](docs/player-manual.md#equipment) and [radio commands](docs/player-manual.md#radio-commands).

[Appendix A — Weapons and equipment](docs/weapon-reference.md) compares every gun’s damage by distance, spread, recoil, sights and firing modes. It also lists equipment effects and timings. [Download the data as CSV](docs/weapon-reference.csv).

## Why I built Chokepoint

As a teenager, I played Valve’s [Counter-Strike 1.6](https://store.steampowered.com/app/10/CounterStrike/). Years later, [Felix Rieseberg](https://claude.ai/u/felix) shared [Saltline](https://claude.ai/artifact/BGY1SztrAYcJQHSsnHHGmp), a first-person shooter that runs in a browser. His demo inspired me to build a game that captured what I loved about those Counter-Strike matches.

I adapted parts of [Saltline’s engine, procedural scenery and sound synthesis](THIRD_PARTY_NOTICES.md#saltline) for Chokepoint. The project has since grown to include a [multiplayer server](https://github.com/lgcarrier/chokepoint-game-server) and [bot training tools](https://github.com/lgcarrier/chokepoint-game-ml). As new frontier large language models (LLMs) become available, I plan to integrate more tech demos into Chokepoint to see how far these models can go when their work has to fit into an existing game.

## Bots and machine learning

In a standard solo 5v5 match, four bots fight alongside you and five play against you. They use sight, sounds and reports from teammates to decide where to look for opponents. A bot can remember a dangerous doorway across rounds, peek from cover or flank while a teammate covers the approach. This memory stays within the match. Playing never retrains the model.

Choose **Options → Next team match → Bot control** in the solo launcher to set the default for both teams. During a match, press **Esc** and select **Bots** to switch for that match only. Multiplayer rooms use scripted bots regardless of this preference.

| Bot control | What happens in a firefight |
|---|---|
| **ML (V3-B)** · default | A small neural network helps the bot move, aim and time its shots when it sees an opponent. The game still decides whether the bot can fire. |
| **Scripted** | The tactical scripts control every movement, aim adjustment and shot. |

Both settings use the same scripts to choose targets, plan routes and carry out objectives such as defusing a bomb or escorting a VIP. With the [local game running](#play-locally), compare Bomb Defusal on Frimas with [ML (V3-B)](http://127.0.0.1:8768/chokepoint.html?map=frontenac&variant=defusal&seed=18&bots=tactical&policy=ml) or [Scripted](http://127.0.0.1:8768/chokepoint.html?map=frontenac&variant=defusal&seed=18&bots=tactical&policy=scripted). Both links use the same starting seed and leave your preference unchanged.

### How V3-B works

The [bot controller](engine/bots/policy.js) runs the [V3-B model](assets/ml/bots-v3-b.json) locally in your browser 16 times per second. It uses the bot’s four most recent observations, including movement, ammunition, nearby obstacles and visible targets. If the model fails to load or run, the scripts take over.

V3-B learned by imitating actions recorded in simulated 5v5 matches. The original experiment used two Bomb Defusal maps and split 62 matches into 50 for training, six for validation and six for testing. Training emphasized successful retakes and defenses after a bomb plant.

### Record rounds and train a model

Under **Options → Recordings**, two independent settings are off by default. Both work in Bomb Defusal, Hostage Rescue and VIP Escort.

- **Record my rounds for bot training** saves your controls and game state for playback or export.
- **Record bot decisions** saves each bot’s observations and actions for export only.

Recordings stay in the browser profile and site where you played. Choose **View recordings → Export** there to save a copy before clearing site data. The official solo Site has a separate [gameplay statistics setting](docs/solo-analytics.md#player-controls) under **Options → Privacy**. Local builds do not submit statistics.

The [bot training repository](https://github.com/lgcarrier/chokepoint-game-ml) trains models offline with PyTorch from exported rounds or automated matches on official and [community maps](#community-maps-mods). Its Frimas pilot trains a candidate, evaluates it on an unseen match, exports it and checks that the browser reproduces the PyTorch predictions.

The pilot leaves V3-B in place. To judge playing strength, compare the candidate against V3-B across multiple maps, sides and seeds.

<details>
<summary>Run the Frimas pilot from the ML repository</summary>

Build the game with `npm run build`. With the two repositories side by side, follow the [ML setup instructions](https://github.com/lgcarrier/chokepoint-game-ml#set-up), then run this command from the ML repository with a fresh output directory.

```sh
npm run ml:pilot -- --map Frimas --variant defusal --out ml/runs/frimas-example
```

To try a community map, replace `--map Frimas` with `--package ../chokepoint-game/examples/kiln-gardens.cpmap` and choose a new output directory.

</details>

## Maps

The 32 official maps offer 117 variants, including 30 Bomb Defusal scenarios, 25 Hostage Rescue scenarios, 3 VIP Escort scenarios, 58 single-round missions and the Proving Grounds training course.

Under **Play Solo**, choose **[Single-round missions](docs/player-manual.md#single-round-missions)** for an assigned side and a short briefing. Pick a mission or play one at random. For a full match, choose Bomb Defusal, Hostage Rescue or VIP Escort and pick your side. The first team to win 16 rounds wins the match.

[Abyss](docs/abyss.md) takes you inside an aquarium after closing. Rescue the lab and restaurant staff through the rainforest, the shark tunnel or the maintenance passages under the tank.

[Aurora](docs/aurora.md) links a bright cryo lab to a geothermal plant under the northern lights. [Trace the routes](docs/aurora-plan.svg) across the skybridge and through the heated trench. Choose the hour and clear skies, a tropical storm, coastal rain, a heat wave, light snow or a snowstorm.

[Béton](docs/beton.md) links a rooftop birch garden to a two-storey duplex by a glass bridge. [Trace the routes](docs/beton-plan.svg) from the riverfront garage to the terraces, then choose a time of day and clear skies, rain, light snow or a snowstorm.

[Caldera](docs/caldera.md) climbs from a fishing harbor to a blue-domed chapel. Follow the [upper and lower routes](docs/caldera-plan.svg) to the wine cellar, or listen for footsteps in the vault beneath Mid. Choose maritime wind, a heat wave or coastal rain and set the hour.

[Ferry](docs/ferry.md) takes you across the St. Lawrence. Fight through the passenger lounge, cut below the car deck through the engine room or rescue the crew. Choose coastal wind, rain, light snow or a snowstorm and set the hour.

On [Frimas](http://127.0.0.1:8768/chokepoint.html?map=frontenac&variant=hostage), rescue two hostages at the Bastion and two in the ballroom. Escort them to the vans in Le P’tit Grelot. Frimas and Sugar Shack draw four different people each round from a shared cast of ten, with a rare surprise guest.

[Gorge](docs/gorge.md) links a riverside square and a hillside church by three bridges. Rescue two hostages, play Bomb Defusal or pick a side in two solo missions. Choose a time of day and clear skies or a tropical rainstorm.

[Line 42](docs/line42.md) connects a street entrance to a tiled mezzanine, a service tunnel and two trains you can cross on foot. Choose a time of day and clear skies or a rainstorm.

[Medina](docs/medina.md) puts A on the tannery roofs and B among the dye vats. [Plan a route](docs/medina-plan.svg) across the souk bridge or through the vaulted cellar. In Hostage Rescue, escort both captives from the riad to the south gate. Choose the hour and switch between coastal wind, coastal rain, a heat wave and a tropical storm.

[Monsoon](docs/monsoon.md) links the infinity pool and spa by two arched lagoon bridges. [Follow the service tunnels](docs/monsoon-plan.svg) beneath the resort and listen for footsteps as the rain gives way to dry concrete. Choose a time of day and tropical storm, coastal rain, heat wave or coastal wind.

[Ruelle](docs/ruelle.md) connects a Montréal triplex courtyard and a corner dépanneur by an alley, an apartment bridge and a cellar. Choose clear skies or a rainstorm, set the hour and [plan a route](docs/ruelle-plan.svg).

[Spillway](docs/spillway.md) features a hydroelectric dam, a two-level approach to the turbine hall, selectable rainstorms and time of day.

[Sugar Shack](docs/sugar-shack.md) puts the boiler barn and dining hall on opposite sides of a Québec maple grove. Cross the tractor yard or take one of three stairs into the root cellar. Choose clear skies, a rainstorm or a snowstorm and set the hour.

[Yokocho](docs/yokocho.md) starts at midnight in a rainstorm. Take the lantern alley to the two-storey arcade, cross the glass bridge or follow the subway to the karaoke bar. Choose the hour and switch to coastal wind, light snow or a snowstorm.

## Community maps (mods)

A map mod is a single `.cpmap` file. It describes the environment, spawn points and objectives. Some V2 formats also include custom loading screens. The game supplies the rules, bots and animations. Packages contain data only and cannot run scripts or load external assets.

### Install and play

1. Start the game with `npm start` and open [Additional maps](http://127.0.0.1:8768/#mods).
2. Drag [Kiln Gardens](examples/kiln-gardens.cpmap) from the repository’s `examples/` folder onto the drop zone, or use **Choose file**.
3. Review the author, version and available modes, then select **Install**.
4. Select **Play** and choose **Bomb Defusal** or **Hostage Rescue**. You can also find the map in [All maps](http://127.0.0.1:8768/#all) with a **Local** badge. Both modes support the same bot controls and recordings as official maps.

Return to **Additional maps** to **Disable**, **Enable** or **Remove** a map. Installing a file with the same map ID prompts you to **Replace** the previous version. Your browser stores the library in IndexedDB for the current profile, site and port. The official catalog and build stay unchanged.

**Keep the original file for each version you play.** A replay requires the exact package to be installed and enabled. Even a change in whitespace changes the file hash.

### Create and test a map

Copy Kiln Gardens or the multilevel [Loading Yard](examples/industrial.cpmap) example to a personal folder outside the repository. Give it a unique ID such as `mod-my-courtyard`, update the author, names and version, then move a block. Use the format guides below to choose terrain and mission types.

| Format | Terrain and modes | Maximum size |
|---|---|---|
| [V1](docs/mods.md) · [JSON schema](docs/mods.schema.json) | Single-level courtyard with Bomb Defusal or Hostage Rescue | 64 KiB |
| [V2 · `industrial/1`](docs/cpmap-v2.md) | Multilevel solids with Bomb Defusal | 512 KiB |
| [V2 · `landscape/1`](docs/landscape.md) | Meshes, triangle collisions and a custom loading screen for Bomb Defusal | 48 MiB |
| [V2 · `district/1`](docs/district.md) | Bomb Defusal, Hostage Rescue or solo missions with custom loading screens | 96 MiB |
| [V2 · `harbor/1`](docs/harbor.md) | Solo mission and practice course with custom loading screens | 32 MiB |

Run either example from the repository root, then substitute the path to your own file to validate your changes.

```sh
npm run check:map -- examples/kiln-gardens.cpmap
npm run check:map -- examples/industrial.cpmap
```

Install your file through **Additional maps**. For team modes, play on both sides and watch the bots as a spectator. Check that they can leave spawn, reach the objectives and use cover.

## Repository layout

| Path | Purpose |
|---|---|
| `index.html`, `launcher.js`, `registry.json` | Menu, settings and catalog of official variants |
| `chokepoint.html`, `engine/start.js` | Shared game page and handling of the `map` and `variant` parameters |
| `engine/`, `rendering/` | Simulation, controls, objectives, effects and rendering |
| `engine/bots/`, `assets/ml/` | Tactical decisions, navigation, combat, browser inference and the V3-B model |
| `assets/vintage/`, `engine/sprites/` | Final sprite sheets, poses, timing, anchor points and layer compositing |
| `maps/official/`, `maps/shared/` | Official scenes, world bounds and shared scenery components |
| `mods.js`, `map-library.js`, `maps/community/` | Package validation, local map library and community scene construction |
| `gameplay-format.js`, `gameplay-store.js`, `engine/gameplay.js` | Match recording, export and playback |
| `tools/`, `tests/` | Build tools, local server, map validation and automated checks |

The images and animation data are source files. To change an animation, edit the sprite sheets and their metadata together, keeping the layers aligned. The build copies these files unchanged. Scenery remains in 3D.

### Inspect first-person animations

Run `npm run inspector` and open the [First-Person Animation Inspector](http://127.0.0.1:8768/inspector.html). The same page is available with `npm start`. Pick an operator and item, step through the animation, and use **Guides** to locate possible cuts. Use [Comparison](http://127.0.0.1:8768/inspector.html?mode=comparison) to play the game build and the latest local art bake side by side. See the [review guide](docs/animation-inspector.md) for setup, keyboard controls and checklist backups. The inspector runs on the local development server and stays out of the static release.

### Inspect operator sprites

Run `npm run inspector:operators` or open the [Operator Inspector](http://127.0.0.1:8768/operator-inspector.html) on the running local server. Choose an operator, item and pose to compare eight directions and the views from above and below. The [C++++ lineup](http://127.0.0.1:8768/operator-inspector.html?operator=navtac&item=kestrel_m4&action=run&direction=1&lineup=1&play=1) shows the same action on all eight combat operators. See the [operator review guide](docs/operator-inspector.md) and [whole-body art workflow](docs/operator-art.md).

### Inspect weapon and equipment sounds

Run `npm run inspector:sounds` and open the [Sound Inspector](http://127.0.0.1:8768/sound-inspector.html). The animation inspector’s **Sounds** link opens the selected item. Click a take to hear it, or use **Play batch** to listen through an effect, an item or all filtered results. **Shift + P** passes one take and plays the next unreviewed one. **D** flags a defect with notes. See the [sound review guide](docs/sound-inspector.md) for coverage, playback and checklist backups. All inspectors share the local development server.

### Inspect radio messages

Run `npm run inspector:radio` or open the [Radio Inspector](http://127.0.0.1:8768/radio-inspector.html) on a running development server. Compare OPS and MRC recordings in English and Québec French, switch between **Original** and **In-game radio**, and play a batch by message, voice or filtered results. The [radio review guide](docs/radio-inspector.md) covers navigation and separate checklist backups.

## Test a change

After changing weapon or equipment rules, run `node tools/weapon-reference.mjs` to refresh the marked tables in [Appendix A](docs/weapon-reference.md) and the CSV. Use `node tools/weapon-reference.mjs --check` to check for stale data without rewriting files. Review the recommendations, control descriptions and HUD behavior separately.

`npm test` checks the official catalog, sprite data, replay identifiers and community map loader. Browser tests require Google Chrome and Playwright. Leave `npm start` running and open a second terminal in the repository root.

```sh
npm ci
npm test
npm run test:browser
```

The browser suite tests the launcher, map installation and replays, then starts all 117 variants. Use the map ID `frontenac` to test Bomb Defusal, Hostage Rescue and VIP Escort on Frimas. You can also save screenshots or test a different server.

```sh
npm run test:rounds
npm run test:missions -- frontenac/defusal frontenac/hostage frontenac/vip sugar-shack/hostage
CHOKEPOINT_SHOTS=output/screenshots npm run test:missions -- proving-grounds
CHOKEPOINT_URL=http://127.0.0.1:9441/ npm run test:mods
```

The additional `npm run test:rounds` suite simulates a full 5v5 round on Chasm, Frimas and Rig 09. It checks movement, scoring and the return to play in round two. The tests use temporary browser profiles. A successful launch confirms that the scene loads and the first frames are playable. Play a full round to assess movement, objectives and team behavior.

Use the [solo validation guide](docs/solo-validation.md) to check custom teams and takeovers, compare Scripted and V3-B on every official map, and inspect movement stalls, round results and timing.

Run `npm run simulate:frimas` for a complete ten-bot Bomb Defusal match in Node. Run `npm run test:frimas:humans` to exercise co-op and opposing human seats with generated test inputs and eight scripted bots. The [Frimas simulation guide](docs/frimas-headless.md) covers the controller API, fixed clock, browser references and multiplayer readiness checks.

For multiplayer checks, see [private rooms on Sites](docs/frimas-headless.md#phase-9-private-rooms-on-sites), [local multiplayer setup](docs/frimas-headless.md#phase-3-local-multiplayer), [prediction and latency tests](docs/frimas-headless.md#phase-4-prediction-and-lag-compensation), [the optional Node tunnel](docs/frimas-headless.md#phase-6-internet-matches) and [spectating](docs/frimas-headless.md#spectating-a-private-match).

The [regression baseline](docs/pre-saltline-rewrite-v1.md) records the tested game, server and ML versions. The [Saltline dependency inventory](docs/saltline-inventory.md) traces code shared with the original demo.

## Distribution

The local server serves only `dist/`. The build excludes development dependencies, screenshots, examples and personal map packages. Review the [credits and provenance notes](THIRD_PARTY_NOTICES.md) before distributing any files.

## License

Copyright © 2026 Louis-Guillaume Carrier-Bédard. All rights reserved. See [LICENSE](LICENSE) for the terms that apply to original Chokepoint material. Third-party components retain their own licenses.
