# Frimas headless simulation

This pilot runs the official `frontenac/defusal` mission in Node with five Spec-Ops bots and five Mercs. It uses the Chokepoint rules, Tactical AI and a fixed 60 Hz clock. It leaves the offline launcher, player controls, bot preferences and Vintage rendering in the browser. There are no human network seats, matchmaking services or public endpoints.

## Run a match

Use Node 22 or later from the game root. The simulation reads the game sources directly and needs no web server, browser or installation of training tools.

```sh
npm run simulate:frimas
npm run simulate:frimas -- --seed 1 --rounds 1
npm run simulate:frimas -- --seed 18 --policy ml --realtime
npm run test:frimas:parity
npm run test:frimas:parity -- --match
```

- The default runs seed 18, scripted bots, as fast as possible until match end. The optional round limit stops at the requested round end or an earlier match end. Seeds range from 1 to 4294967295.
- Real time uses a monotonic clock. Catch-up yields after five ticks and never stretches a step. A CPU stall still delays simulation. The JSON report separates setup, elapsed and simulated time, tick costs, late steps and the final score. Tick cost excludes the sleep between steps.
- The ML option checks the packaged V3-B weights against both the model manifest and the browser pin. It fails on missing or mismatched weights. The browser retains its existing fallback and recording behavior.
- The parity commands check all 30 scripted openings or the complete scripted seed-18 match against compact browser fingerprints in `tests/fixtures/frimas-rounds.json`. Use `--policy ml` or `--policy all` to include the stricter runtime-sensitive V3-B comparison described below.

## Where the clock and state live

`engine/simulation/frimas.js` exposes `createFrimasSimulation({seed, model, onEquipment})`. The Node adapter in `tools/frimas-headless.mjs` loads optional weights and exposes `createNodeMatch({seed, policy})`. Each instance owns its state, world, navigation caches, equipment, AI, sensor histories and round clock. The existing shared rule definitions still use the game's CZ namespace. The engine uses the vendored Three.js vector math without creating a renderer.

Each `step()` updates active equipment, advances the match one frame, resets round state when needed, updates animated hit volumes, separates actors and applies planter movement. Passing the fixed interval as active time preserves the browser rule that a newly discovered interaction begins accruing progress on the following frame. Calling `step()` after match end leaves the clock stopped.

| Responsibility | Shared code |
| --- | --- |
| Round flow, buying, rewards, side swap and bomb resolution | `engine/rules/{simulation,buy,demolition}.js` |
| World bounds, collision, layered navigation and plant surfaces | `engine/simulation/{collision,defusal}.js`, `engine/physics.js`, `maps/official/frontenac/frontenac-gameplay.js` |
| Bot movement, senses, radio admission and policy decisions | `engine/simulation/{round-bots,radio,hearing,sounds,clearance}.js`, `engine/bots/` |
| Damage, armor, shot volumes, grenade motion, smoke and flash | `engine/simulation/{round,hit-volumes,equipment,flashbang}.js`, `engine/combat/firearms.js` |

The headless host has direct access to every position and decision. Treat that state as private to the future server. Clients will need filtered snapshots and validated commands. The offline host still controls rendering, audio playback, menus, browser visibility, cameras, practice and recordings. No legacy, ML training or private map repository is needed to run this pilot.

## Reproduce the offline reference

Capture from the original game first. The reference for this branch came from commit `31c1fa5`, build `9398e27f1fc05ba9939b`. In a separate directory with that revision, run `npm start`. From this working tree, after installing the browser test dependencies, point the capture tool at the original server. The default URL is `http://127.0.0.1:8768/`. Set `CHOKEPOINT_URL` for another port. The default browser is installed Chrome. The optional `CHROME_EXECUTABLE` selects a specific local binary.

```sh
ref=output/playwright/frimas/reference
node tools/frimas-reference.cjs --out "$ref"
node tools/frimas-reference.cjs --match --seeds 18 --ml-seeds 18 --out "$ref"
node tools/frimas-reference.cjs --visual --timing --out "$ref"
node tools/frimas-parity.mjs --baseline "$ref"
```

The last command prints compact reference fingerprints for review. Keep the full traces and images under ignored output. Avoid regenerating expected values from the candidate. Stop the reference server and run `npm start` for the candidate. Use the same browser and hardware for both builds. Measure frame timing separately when other tests have finished.

```sh
node tools/frimas-reference.cjs --compare "$ref"
node tools/frimas-reference.cjs --match --seeds 18 --ml-seeds 18 --compare "$ref"
node tools/frimas-reference.cjs --visual --compare "$ref"
node tools/frimas-reference.cjs --timing
node tools/frimas-parity.mjs --compare "$ref"
node tools/frimas-parity.mjs --match --compare "$ref"
```

The browser harness advances the existing spectator one tick at a time. It consumes the rotating match journal on every step, records equipment events separately for full matches, and samples player state once a second and on phase changes. Positions, directions, distances, damage, health and armor are rounded to three decimal places. Event order, tick numbers, player IDs, buying, weapon selection, ammo, scores and objectives must agree. Snapshots exclude presentation state. Matching these traces does not prove equality of every internal field on every tick.

## Results

Chrome 159.0.8154.113 on Apple M1 Max compared the frozen game with build `9b5fe3b6059c34dacaea`. All 33 opening rounds matched across 107,298 simulated ticks, 7,337 journal events and 1,902 snapshots. Scripted seeds 1 through 30 produced 18 eliminations, nine defuses and three explosions. V3-B used seeds 1, 2 and 18.

| Full seed-18 match | Winner | Rounds | Ticks | Journal events | Equipment events | Snapshots |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Scripted | OPS 16–6 | 22 | 74,919 | 4,358 | 502 | 1,335 |
| V3-B | MRC 16–13 | 29 | 98,613 | 5,714 | 597 | 1,757 |

Both browser matches reproduced the original event streams and halftime exactly. Six seed-1 first-person views at spawn, approach, boardwalk, first shot, ballroom and planting matched byte for byte at 1920×1080 High. The tool also checks the scene and Vintage weapon layers separately. A five-second warm-up followed by a 30-second foreground sample measured 59.24 FPS before and 59.10 FPS after. Frame times at p95 were 16.8 and 16.7 ms respectively. These measurements cover one machine and selected scenes. They do not establish physical mobile performance, listening quality or human playability.

`npm test` includes isolated rooms, both sites, stance-dependent shot volumes, economy, interrupted planting, stationary defuse, an exact fuse tie, layered hearing, grenades, smoke, flash, V3-B inference and collision. The browser suite exercised launcher localization, community map handling, recording and replay, and all 65 official missions. After sharing the Frimas ground material lookup, all four Frimas missions and the four round-transition cases were rerun. A pre-existing downward ray near the top of a crate at X 23, Z 26.55 can still reject placement against its cap. Floor planting and defusing passed at both sites. This branch retains the original collision behavior.

### Runtime sensitivity of V3-B

Node 25.6.0 reproduced every scripted opening and the full scripted match against the Chrome 159 reference. The optional V3-B check for seed 18 is sensitive to the JavaScript runtime.

- A separate compatibility check with Node `27.0.0-alpha.0.4.0` reproduced all 33 opening traces and both complete Chrome 159 matches, including equipment. This prerelease is only a test observation. The game has no dependency on it.
- Node 25.6.0 and Chrome 147.0.7727.15 both finished V3-B seed 18 in 91,014 ticks with MRC winning 16–11. All 27 round outcomes and end ticks agreed. Thirteen journal records and twelve snapshots differed in the first round, with a maximum sampled position difference of 4 mm per axis. The frozen Chrome 141 and 147 opening traces agreed. Chrome 159 and Node 25 differ enough to change later rounds.
- At tick 1321 two samples of the same target produce an apparent time difference near 1.8e-15 seconds in the existing observation encoder. Dividing a small coordinate difference by this interval amplifies runtime rounding into a different target velocity. Zeroing that velocity experimentally recovered the opening round but changed later behavior. The branch leaves the offline encoder, training contract and weights unchanged. Strict ML comparison intentionally reports a mismatch on affected runtimes.

Use scripted Tactical bots as the initial authoritative baseline. Pin and retest a production runtime before enabling V3-B online. Any encoder change needs a coordinated training and gameplay evaluation. A client must never need to re-simulate a bot to establish an authoritative outcome.

## Timing and room lifecycle

One standalone Node 25.6.0 process on Apple M1 Max ran each accelerated match after browser QA stopped. These are measurements for one match at a time. The 60 Hz budget is 16.67 ms.

| Seed 18 | Setup | Wall time | Tick p50 | Tick p95 | Tick p99 | Max | Over budget | Final process RSS |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Scripted | 528 ms | 18.63 s | 0.186 ms | 0.660 ms | 1.979 ms | 20.521 ms | 1 / 74,919 | 397 MiB |
| V3-B SIMD | 531 ms | 29.08 s | 0.262 ms | 0.804 ms | 2.150 ms | 22.960 ms | 1 / 91,014 | 427 MiB |

RSS includes the Node process and its heap. Measuring the memory cost per additional room requires a separate concurrency test.

The real-time V3-B opening on seed 18 ran 2,777 steps in 46.287 seconds for 46.283 seconds of game time. It took 4.074 ms per step at p95 and 7.894 ms at p99. One step exceeded budget at 35.892 ms. Peak scheduler lag was 21.053 ms. Under concurrent browser QA the same round had 32 over-budget steps and 166 ms peak lag. Before sizing a server, measure cold setup, event-loop delay, garbage collection, retained memory after disposal and concurrent live matches on the target CPU. Include snapshot encoding and network overhead in that test.

### Optional Colyseus probe

Install the isolated dependencies only to repeat this experiment. The game and its regular tests do not import Colyseus.

```sh
npm install --prefix .cache/frimas-phase0/colyseus --no-save --no-package-lock --ignore-scripts --no-audit --no-fund @colyseus/core@0.18.30 @colyseus/ws-transport@0.18.5 @colyseus/sdk@0.18.10 @colyseus/schema@5.0.53
node tools/frimas-colyseus.mjs
```

The probe opens an ephemeral loopback port and runs scripted seed 1 from live tick 600. With automatic room disposal disabled, the server ran 60 simulation ticks in one second with a disconnected client and a five-second reservation. Ten bots moved. The client recovered the same session with a rotated token. After a voluntary leave with no reservation, the room ran another 60 ticks in one second and nine bots moved. Explicit disposal stopped the clock and closed the listener. This checks lifecycle behavior only. It sends no game state and does not assign any client to a player.

### Sites preflight

The authenticated private launcher and Frimas HTML responses were available and had no restrictive `connect-src` or `default-src` directive. In an isolated browser, the retrieved HTML and applicable policy headers were served under the original origin, with external resources blocked. Both pages could exchange a test message with a local TLS WebSocket echo using a pinned test certificate and a local-network grant. No game data or credentials were sent to the echo server.

This leaves a deployed external WSS endpoint, DNS and certificate path, invited account access, ticket validation and production origin enforcement untested. Incoming WebSockets and Durable Objects on Sites remain unconfirmed. No hosting setting was changed. An actual friend joining a private match still needs access to the private site, a short-lived seat ticket and an authoritative server that validates it.
