# Frimas headless simulation

This pilot runs the official `frontenac/defusal` mission in Node with five Spec-Ops and five Mercs. Each seat can be driven by a human input frame or a Tactical bot. The match uses the Chokepoint rules and a fixed 60 Hz clock. Offline controls, preferences and Vintage rendering stay in the browser. The [private match pilot](#phase-5-private-frimas-matches) supports co-op and versus with eight scripted bots. Public lobbies, matchmaking and account integration remain future work.

## Run a match

Use Node 22 or later from the game root. The simulation reads the game sources directly and needs no web server, browser or installation of training tools.

```sh
npm run simulate:frimas
npm run simulate:frimas -- --seed 1 --rounds 1
npm run simulate:frimas -- --humans OPS-0,MRC-1 --inputs examples/frimas-inputs.json --rounds 1
npm run test:frimas:humans
npm run simulate:frimas -- --seed 18 --policy ml --realtime
npm run test:frimas:parity
npm run test:frimas:parity -- --match
```

- The default runs seed 18, scripted bots, as fast as possible until match end. The optional round limit stops at the requested round end or an earlier match end. Seeds range from 1 to 4294967295.
- Real time uses a monotonic clock. Catch-up yields after five ticks and never stretches a step. A CPU stall still delays simulation. The JSON report separates setup, elapsed and simulated time, tick costs, late steps and the final score. Tick cost excludes the sleep between steps.
- The ML option is for bot-only reference tests. It checks the packaged V3-B weights against both the model manifest and the browser pin. It fails on missing or mismatched weights. The browser retains its existing fallback and recording behavior.
- The parity commands check all 30 scripted openings or the complete scripted seed-18 match against compact browser fingerprints in `tests/fixtures/frimas-rounds.json`. Use `--policy ml` or `--policy all` to include the stricter runtime-sensitive V3-B comparison described below.

## Phase 2 human controllers

Pass the trusted host a list of starting seats. Use `['OPS-0','OPS-1']` for two defenders with three allies against five bots, or `['OPS-0','MRC-1']` for one human and four bots per side. Two Mercs also work. The remaining seats always use scripted Tactical AI. The first buy pass runs after assigning the humans, so each starts with $800 and the team pistol.

```js
import { createNodeMatch } from './tools/frimas-headless.mjs';

const game = createNodeMatch({seed:18, humans:['OPS-0','MRC-1']});
game.step({'OPS-0':{buy:'defusal_kit'}, 'MRC-1':{buy:'smoke_grenade'}});
while (game.state.phase === 'freeze') game.step();
game.step({'OPS-0':{forward:1, yaw:0}, 'MRC-1':{right:1, yaw:Math.PI}});
game.setController('MRC-1', 'bot');
for (let i=0; i<60; i++) game.step();
game.setController('MRC-1', 'human');
```

`step(commands)` advances exactly one tick. Supply one plain input object per controlled seat. A missing input releases the buttons and brakes movement while retaining view direction. The CLI accepts the same data in a JSON object indexed by one-based tick numbers, as in [the input example](../examples/frimas-inputs.json). The example plays a short sequence at the start of a round. The two-match test generates movement, purchases, fire and reload commands throughout play.

| Field | Accepted input and effect |
| --- | --- |
| `forward`, `right` | Signed axes from −1 to 1. Diagonals are normalized. At yaw 0, forward is +Z and right is −X. |
| `yaw`, `pitch` | Absolute angles in radians. Yaw ranges from −π to π with positive turns toward +X. Pitch ranges from −π/2 to π/2 with positive angles upward. |
| `walk`, `crouch`, `jump` | Boolean movement controls. Jump requires a new press and ground contact. Hold crouch in flight to tuck and land crouched. Release before landing to stand if there is headroom. |
| `weapon`, `fire`, `ads`, `secondary`, `reload` | Select an owned firearm, `combat_knife`, a carried grenade or `c4` as the carrier. The buttons are booleans. Hold `ads` to aim down sights. Use `secondary` for a weapon mode, sniper zoom or knife stab. The server controls firing, penetration, recoil, reloads and mode changes. |
| `buy` | One item ID, `primammo`, `secammo`, `autobuy` or `rebuy`. The match checks team, inventory, funds, time and buy zone. |
| `fillReserve` | Optional boolean with `buy` set to `primammo` or `secammo`. Menu purchases set it to `true` to fill the reserve up to the player’s budget in one refundable transaction. Omit it or set it to `false` to buy a single pack. |
| `refund` | Send the purchased item ID once. The host checks the receipt, remaining gear, buy time and zone before returning cash. |
| `radio` | Send one [radio menu ID](../engine/simulation/radio.js) or `ping`. The host resolves the target and sender position. Commands and pings share a 2.5-second cooldown per sender. |
| `grenade` | Supply `frag_grenade`, `stun_grenade` or `smoke_grenade` to prime. Keep supplying the ID to hold. Omit it to release once the pin action completes. Launch uses the actor's eye, view and velocity. |
| `drop`, `interact` | Drop `'weapon'` or `'bomb'` explicitly. Hold the boolean interact button to plant or defuse, or press it to recover a drop. Placement, facing, distance, movement and timing are computed by the simulation. |

Only the host may choose the seat. The simulation rejects invalid input fields, non-finite or out-of-range controls and commands for bots before any state advances. A future network adapter should validate each sender separately and discard malformed commands before assembling a frame so an invalid packet cannot stall the room. Never serialize the full simulation state to a player.

Call `setController(id, 'bot')` on disconnect and `setController(id, 'human')` on an authorized return, between steps. The same player keeps position, velocity, inventory, cooldown, reload, money, health, deaths, score and C4 ownership. A change clears pending input, priming, aim modes and active objective progress. An unthrown grenade stays in inventory. A released grenade stays in flight and its owner keeps the remaining recovery time. A dead player remains dead until the next round. A returning bot replans from its current position. Seat IDs survive halftime, so read the actor's current `team` for buy and objective rules. A missing command alone does not signal a disconnect.

The pilot uses a 0.32-second draw lock. Clients predict the 0.18-second sight raise locally. Ordinary sights leave the shot rules unchanged. The Bauer A-77 and Kron 552 require at least 95% aim to enable their optics and release them when aim ends. Older clients that omit `ads` retain direct secondary toggles. The server reports `aiming` and the suppressor deadline `silencerUntil` to the owner and authorized observers. Camera shake, bob and the rendered viewmodel stay local. The host reconstructs fall duration from vertical velocity when taking over an airborne bot. The browser retains its native player controller and all offline equipment. Headless shield purchases are unavailable.

## Where the clock and state live

`engine/simulation/frimas.js` exposes `createFrimasSimulation({seed, humans, model, onEquipment})`. The Node adapter in `tools/frimas-headless.mjs` loads optional weights and exposes `createNodeMatch({seed, humans, policy, onEquipment})`. Each instance owns its state, world, navigation caches, equipment, AI, sensor histories and round clock. The existing shared rule definitions still use the game's CZ namespace. The engine uses the vendored Three.js vector math without creating a renderer.

Each `step()` validates the frame, updates active equipment, moves all humans, resolves their actions in roster order and advances the match. It then resets round state if needed, separates actors, applies planter movement and records the resulting stance and operator animation frame. Passing the fixed interval as active time preserves the browser rule that a newly discovered interaction begins accruing progress on the following frame. Calling `step()` after match end leaves the clock stopped.

| Responsibility | Shared code |
| --- | --- |
| Round flow, buying, rewards, side swap and bomb resolution | `engine/rules/{simulation,buy,demolition}.js` |
| Headless seat ownership, movement, weapons and interaction | `engine/simulation/human-{controllers,movement,combat}.js` |
| World bounds, collision, layered navigation and plant surfaces | `engine/simulation/{collision,defusal}.js`, `engine/physics.js`, `maps/official/frontenac/frontenac-gameplay.js` |
| Bot movement, senses, radio admission and policy decisions | `engine/simulation/{round-bots,radio,hearing,sounds,clearance}.js`, `engine/bots/` |
| Damage, armor, shot volumes, grenade motion, smoke and flash | `engine/simulation/{round,hit-volumes,equipment,flashbang}.js`, `engine/combat/{firearms,knife,timing}.js` |

The headless host has direct access to every position and decision. Treat that state as private to the server. The offline host still controls rendering, audio playback, menus, browser visibility, cameras, practice and recordings. No legacy, ML training or private map repository is needed to run this pilot.

### Checking C++++ hit zones

Run `npm run inspector:operators` and toggle **Hitboxes** in Views, Detail or Lineup. The overlay follows the displayed frame. In a match, playing seats use the base frames for moving reloads and hit reactions and tilt the level drawing beyond 69°. This keeps shot resolution independent of optional artwork loading. The host records the animation row for lag compensation. All eight uniforms use the same [damage zones](weapon-reference.md#hit-zones-and-armor) for a given pose.

After editing the rig or clips, run `node tools/operators/hit-frames.mjs` to regenerate `engine/simulation/operator-data.js`. The following checks leave the data unchanged. The atlas audit needs `dwebp` on the command path. Append a loadout ID such as `kestrel_m4` to the last command for a shorter scan.

```sh
node tools/operators/hit-frames.mjs --check
node --test tests/operator-state.mjs tests/operator-hitboxes.mjs tests/operator-angles.mjs
node tools/operators/hit-audit.mjs
```

Read the `combat` row for playing seats. The initial fit covered 669,376 live views. Of the projected hittable pixels, 0.90% fell over transparent artwork, compared with 19.76% before fitting. For the head alone the figures were 1.70% and 25.26%. These percentages describe silhouette alignment. A held item can obscure the body, and cosmetic details can extend outside a hit zone. The `level`, `top` and `bottom` rows measure the fully loaded artwork available to observers.

## Phase 3 local multiplayer

The multiplayer simulation shares the official Solo layout, collision and round builders. The room selects its own map and objective. `engine/simulation/multiplayer-maps.js` lists supported combinations for the host and spectator. The server compares them with the built registry before accepting players. Older links default to Frimas and Bomb Defusal. Marquee requires an explicit `variant=hostage`.

Run `node --test tests/multiplayer-maps.mjs tests/frimas-rescue.mjs tests/multiplayer-movement.mjs` to check catalog parity, both bombsites on every defusal map, human and bot rescue seats, hostage extraction and Bayou water recovery. The objective drills stage operators at the interaction points and use the round clock for planting, defusing and escorting. Bayou uses movement inputs from spawn and checks prediction after reconciliation.

The separate `chokepoint-game-server` checkout imports the built `dist/engine/simulation/frimas.js` module and serves browser assets from the same build. Rebuild this game before restarting the server. The default sibling layout works without extra configuration.

```sh
npm run build
cd ../chokepoint-game-server
npm ci
npm start
```

Open the [local lobby](http://127.0.0.1:8769/) and choose a mission, map and teams. For a quick test with two tabs, open [Marquee rescue](http://127.0.0.1:8769/coop?map=marquee&variant=hostage) or [Dry Dock defusal](http://127.0.0.1:8769/versus?map=dry-dock) in both tabs. Hold Tab for team statistics or F4 for controls. The server assigns seats before the first buy period and starts the clock once both clients join. The normal offline launcher never connects to this server.

The host calls `game.validateInput(id,input)` per sender before queuing a command. The complete frame is also validated by `step`. The host uses `game.eyeHeight(id)` to send the actual eye height, including changes when crouching or landing. The browser's `useSnapshotView()` hook in `engine/match.js` requires a manual spectator on a supported map and mission on loopback or a private HTTPS page marked by the match server. It routes server poses, combat events and drops through the Vintage renderer without advancing a local match. The server checkout owns the WebSocket and room code. Multiplayer uses the game’s buy menu with server snapshots and validates purchase commands on the host.

For human seats the renderer uses the server's `crouching` flag to select the Vintage pose. The continuously eased eye height can still be rising after the body stands. The client keeps `networkHuman` separate from the offline controller's `human` flag, so a bot taking over the same seat resumes its own stance animation. Run `npm run test:stance` in the server checkout to check both players' views of grounded and airborne poses.

Run `npm test` and `npm run test:browser -- --round --reconnect` in the server checkout for two-client verification. A disconnect transfers the actor to a bot. The original tab can reconnect for 30 seconds even when both players have left. This pilot sends both clients all ten player poses for rendering. It needs visibility filtering before testing with untrusted clients.

## Phase 4 prediction and lag compensation

The local browser predicts the controlled player's movement at 60 Hz. The server sends a 20 Hz snapshot with the last applied input sequence and a private movement checkpoint for that player. `game.movementState(id)` supplies the velocity, jump edge, crouch, eye smoothing, last safe position and landing state needed to continue the same motion.

`createMovementPrediction(physics)` in `engine/simulation/prediction.js` uses the existing movement controller and the rendered map's collision world. Reset it with the owner's snapshot and the roster, then call `step(input)` once per pending command. The server repository's `public/reconciliation.js` discards acknowledged commands, replays the rest and smooths small corrections only on screen. Other human blockers and the equipped item use the most recent snapshot. A new round, death or reconnection clears prediction. Replaying a jump or fall cannot deal damage, play sounds, spend money or fire another shot.

The server opts into hit history with `createFrimasSimulation({humans, maxRewindTicks:15})`. The default history size is zero. Only the trusted host supplies `step(commands, viewTicks)`, where each value in the second argument is an absolute, possibly fractional tick for that shooter's view. The server measures round-trip time, bounds each requested tick and caps compensation at 250 ms. An unavailable historical frame falls back to the live shot path. The fixed-size history interpolates position and yaw. For animated bodies it takes the nearest recorded frame, so a shot between ticks still sees one complete pose. Only the selected operator row travels with a visible player. The host keeps the animation clock and resolves the fitted silhouette independently of the client’s skin and texture cache. Current world cover, shooter position, ammo, armor and deaths remain authoritative. Only human firearm traces use historical targets. Bot attacks, knives and grenades keep their normal timing.

To reproduce the browser tests, rebuild this game with `npm run build`, then run the following commands in the server checkout.

```sh
npm test
npm run test:latency
npm run test:latency -- --stall 100
```

Both clients play versus with eight scripted bots. The harness introduces 50, 100 and 200 ms round trips with up to 8 ms jitter each way while preserving WebSocket ordering. The final command also holds back movement release for 100 ms. It measures local camera response, acknowledgement, movement corrections, convergence after stopping, agreement on shared snapshots and bounded shot rewind. Run `npm test` here for deterministic movement and moving-target tests.

## Phase 5 private Frimas matches

Start the sibling server using the [local setup](#phase-3-local-multiplayer) and open [Private matches](http://127.0.0.1:8769/). The offline launcher stays independent. The match server supplies the English and French setup screen, invitation controls and socket client.

1. Choose **Co-op** to play together on OPS against five bots, or **Versus** to play on opposite teams with four bots each. Choose **Create private match**.
2. Choose **Open guest window** for another local player or **Copy link** for a second browser on this device. Treat the link as a secret. It admits one guest for up to five minutes. **New link** invalidates the previous one. Waiting rooms expire after ten minutes.
3. The first freeze starts once both players connect. Keep the tab open to reconnect automatically or reload it within 30 seconds of a detected disconnect. A bot plays the same actor until it is reclaimed. Reconnecting restores the current match state, including any changes while the bot was playing. Closing the tab can lose the credential.
4. After the guest's reservation expires, the host can press **I** and invite a replacement. The host can also end the match from that menu. If the host does not return, the guest can keep playing against or alongside the bot. Host rights stay with the original host.

The default invitation works only on this computer. The game checks for an explicit private page marker over HTTPS. A query string on the deployed offline site cannot start the network client. For an internet guest, use the separate invitation endpoint below.

From the server checkout run `npm test`, `npm run test:private` and `npm run test:private:tls`. The browser tests use Chrome. The TLS check also needs OpenSSL and uses a temporary certificate on loopback. The local `/coop` and `/versus` addresses remain separate shared rooms for regression tests.

## Phase 6 internet matches

Build the game and install server dependencies as in [local setup](#phase-3-local-multiplayer). The host also needs [cloudflared](https://developers.cloudflare.com/cloudflare-one/networks/connectors/cloudflare-tunnel/downloads/). In the server checkout run `npm run internet`. Wait until the terminal reports that the [local host launcher](http://127.0.0.1:8769/) is ready. A new address can take a couple of minutes to resolve.

1. Choose **Co-op** or **Versus**, then **Create private match**. Keep this computer awake and the server running.
2. Select **Copy link** and send the complete HTTPS link privately. The first person to click **Join match** with that link gets the guest seat. A link preview alone does not claim it. Use **New link** to revoke an unused link or a pending download.
3. Your friend opens the link in a desktop browser with WebGL 2 and clicks **Join match**. The guest needs no server installation. Allow time for the game download. The simulation starts when both clients are connected. The same 30-second reservation applies once an active player disconnects.
4. Press **I** for the host menu. End the match to revoke access. To stop the entire temporary host and tunnel use Ctrl+C in its terminal or `npm run internet:stop` from the server checkout. It also shuts down after two hours without a room. Restarting creates a new address and invalidates old links.

Once both players have joined, click inside the game to capture the mouse. Hold the **right mouse button** to aim down the sights and release to lower the weapon. With the Covert .45, press **T** to attach or remove the suppressor over three seconds. With a sniper rifle, tap the right button to cycle zoom. With a knife, use it to stab. Closing the buy menu restores mouse aim immediately. If the browser blocks capture, aim within the window or use the arrow keys to turn at the edge. Moving with WASD or pressing a mouse button retries capture while performing that action. On a shared computer, click the window you want to control. Hold **Tab** for both teams' scores, **Alt** for a larger radar or **F4** for controls. Press **M** to switch radar modes.

The [temporary Cloudflare tunnel](https://developers.cloudflare.com/tunnel/get-started/quick-tunnels/) forwards only the invitation listener. The host lobby stays on loopback. A guest exchanges a one-use link for a browser cookie before loading the Frimas resources or opening a secure WebSocket. This pilot assumes a trusted friend. It has no account verification, and default matches transmit all ten player poses. The server README covers the access checks and validation commands. Rebuild the local game after pulling the multiplayer fixes. The offline launcher and deployed Sites build require no changes.

### Spectating a private match

Spectating starts in first person, both after elimination and when joining through a spectator link. Press **V** to switch to third person, then drag to orbit and scroll to zoom. After elimination, **Space** follows the next surviving teammate and **Shift + Space** goes back. The camera automatically moves on if the selected teammate dies. If nobody survives, it waits for the next round. Click inside the game when your player returns.

To invite a separate viewer, select **Create spectator link** in the waiting room or open the host menu with **I**. For an internet match, the viewer can scan the QR code under **Spectator** with their phone camera, open the link and tap **Watch match**. **Copy link** shares the same single-use invitation. The code disappears on redemption, revocation or expiry after five minutes. Keep it out of public streams and screenshots. **Revoke access** disconnects the spectator independently of the two players.

On a phone, tap the arrows to change players and tap the scene to hide or restore the controls. In third person, drag to orbit. In **Free flight**, drag to look and hold **Forward** or **Back** to move. Tap **Scores** to open the scoreboard and tap again to dismiss it. A loopback-only match cannot be reached from a phone, so the local launcher only shows a link in that mode.

The invited viewer can see both teams live, including their equipment. Share the link only with someone you trust. With **Both teams** selected, choose **Free flight** and use **WASD** to move, **E** to rise and **Q** to descend. Drag to look around and scroll to adjust speed. Press **H** to hide or restore the HUD, hold **Tab** for scores or hold **F4** for controls.

The viewer has no player seat. Joining cannot start the round or replace a bot. The same 30-second reconnect window applies. Use different browser profiles to test both remote roles on one computer. In the server checkout, `npm run test:spectate` checks both player cameras and the viewer. Add `-- --mode coop` to exercise co-op.

## Phase 7 private match reliability

The [multiplayer match menu](player-manual.md#multiplayer-match-menu) opens with **Esc**. The client releases held input and keeps rendering incoming snapshots. **F3** opens options directly. The host can end a private room for everyone. A confirmed guest or spectator exit releases only that person's seat, so the host can invite a replacement immediately. A lost connection still starts a reservation.

Build the game and restart the companion host **between matches**. The server and match client check protocol 7 and the game build ID before assigning a seat. If a stale tab asks for an update, reload in the same tab to keep the session. An expired reservation still needs a new invitation. Avoid rebuilding in place while hosting. A server restart closes all rooms.

* **B** opens the [buy menu](player-manual.md#buying) and **O** goes straight to equipment. **P** remains a multiplayer shortcut for the same menu. Select by number, mouse or arrow keys and Enter. Right-click an item or repeat its number for a refund during buy time in your spawn zone. **B** or **0** closes the menu and restores mouse look.
* **F1** runs auto-buy and **F2** re-buys the previous loadout. In the menu, **6** and **7** fill primary and pistol reserves. Comma and period buy one pack at a time.
* **F6** shows client FPS, estimated round trip, server tick frequency, p99 step time over a rolling two-second window, time since the last snapshot, queued predictions and correction distance. The step budget at 60 Hz is 16.67 ms. A stalled browser can also raise snapshot age.
* **Versus → Limited visibility** filters each seat's data on the server. Existing optical tests check Frimas cover and smoke. Hidden enemies keep their scoreboard rows and lose their coordinates, gear and movement data. The drone cannot recover hidden positions. Bomb markers and some positional sounds are withheld without contact. After death, the seat gets the combined view of living teammates. Unrestricted viewer links and QR codes are disabled for that room. Use trusted versus or co-op for the separate spectator.

The renderer uses the existing Vintage artwork. Server updates drive knife and grenade motions, aimed damage feedback, weapon modes, shell reloads and movement sounds. The offline path continues to own its local inputs, clock and recording. No multiplayer socket, admission check or live server is required to launch a solo mission.

## Phase 8 hosting alongside solo

The [solo game](https://chokepoint.aidaredevils.chatgpt.site/) and [multiplayer launcher](https://chokepoint-multiplayer.aidaredevils.chatgpt.site/) are separate private ChatGPT Sites. The multiplayer Site handles access, serves the Frimas assets and uses D1 for short-lived connection messages. A dedicated Web Worker in the host tab runs the shared simulation at 60 Hz. The host can inspect match state, so play with trusted friends.

**Keep the host tab open and the device awake.** Reloading or closing the host tab ends the room. Browser suspension can interrupt play. The [standalone Node setup](#phase-3-local-multiplayer) and [temporary tunnel](#phase-6-internet-matches) are separate development options with their own reconnect rules.

## Phase 9 private rooms on Sites

1. Choose **Co-op** or **Versus**, enter an optional nickname and choose OPS to defend or MRC to attack. Select **Create private match**.
2. Send the single-use player link privately to a friend who has access to the multiplayer Site. It lasts up to five minutes. A spectator needs a separate link or QR code. **Limited visibility** in versus disables spectator invitations.
3. Confirm both teams and select **Ready** on both devices. Changing sides moves both players together in co-op and swaps them in versus. A side change clears both votes. Withdrawing a vote or disconnecting cancels the three-second countdown.
4. If the guest disconnects, a bot takes over. The guest can rejoin from the same browser tab and profile within 90 seconds of the detected disconnect. After that, the host can press **I** and invite a replacement. A long host outage can also expire the relay session.
5. After a completed match, both players can choose **Play again** within ten minutes to keep the same room and teams. Ending the room manually closes it for everyone.

Press **F6** to check the connection, round-trip time, jitter and simulation rate. The default tries a direct WebRTC connection, falls back to the Sites relay and retries the direct path. Direct connections can reveal network addresses to other participants. The host can choose **Connection options → Sites relay only** before creating a room to avoid direct connections. This can increase latency.

The companion checkout's `sites-browser/README.md` covers the browser Worker, relay and integration tests. The game checkout supplies the shared simulation and Vintage presentation. Its solo launcher remains independent.

## Phase 10 connection checks

The multiplayer host can select **Keep screen awake while hosting** in the private room or the **I** menu on supported devices. This request pauses when the tab is hidden. Keep the device awake and leave the original host tab open. Closing or reloading it still ends the match.

* Press **F6** during play. The guest's **Input ACK** shows the median and 95th percentile time from sampling a command to seeing a host snapshot that covers it. This includes simulation and snapshot time. It can exceed the transport round trip. The host's own commands take a local path.
* On **Direct**, missed probes count unanswered test messages. On **Sites**, relay errors count failed exchanges. Both counters cover the last 30 seconds. They do not measure physical packet loss. The connection indicator also reacts to jitter and stale snapshots.
* A high-latency player can predict up to 48 movement commands. The host still resolves shots, damage, equipment and objectives. The 15-tick maximum rewind and the offline game rules are unchanged.

For a field test, play on separate networks, first in automatic mode and then with **Sites relay only**. Note the guest's F6 readings during movement and shooting. Interrupt the guest connection for 15 seconds. Check for a bot in the original seat and the same player's return. Use a separate spectator invitation on a phone to check free flight and switching teams. Keep invite URLs and QR codes out of screenshots and bug reports.

## Phase 11 private team sizes

Choose **Custom teams** on the multiplayer Site. Set the number of defenders (OPS) and attackers (MRC) independently from one to five. These are starting rosters. With 1v5 the sides change at halftime, and the same six operators continue playing. The host takes the first seat on the chosen side. Share a different one-use link with each other player, who also needs access to the multiplayer Site.

Leave **Fill open seats with bots** off for an all-human start. With it enabled, everyone present must confirm readiness and scripted bots take the other seats. A guest can join during play. In either mode, a disconnected guest gets a bot substitute and 90 seconds to reclaim the original seat. The host's browser still runs the match. Keep it open and awake.

The headless API accepts `createFrimasSimulation({teamSizes:{OPS:2,MRC:5},humans:['OPS-0','MRC-4']})`. Only seven actors spawn in this example. Seats are zero-based within the starting team. The original actor ID follows the player across halftime. The two-player presets retain their ten-actor roster. Omitting `teamSizes` keeps the offline reference behaviour.

Run `node --test tests/frimas-team-sizes.mjs` for all 25 combinations, simultaneous movement and fire, halftime, invalid seats and controller handoffs. The server repository contains the browser checks in `sites-browser/phase11.mjs` and `sites-browser/phase11-ui.mjs`.

## Phase 12 hosting a ten-player match

1. Choose **Custom teams**, set both sides to five and leave bot fill off. Give each guest Site access before sharing their own single-use link. **Next seat** helps you work through the nine invitations. Copying a link does not reserve the seat.
2. Check the two team lists and connection readings. Players can choose any open, unreserved seat. The host can also swap two players. A move clears readiness and cancels the countdown. The connection check is advisory, so players using the Sites relay can still join.
3. Keep the host tab open. Use **F6** for local input latency and **I** as host to see the simulation rate, upload and each guest's route. **Reopen seat** lets the host end a disconnected guest's 90-second reservation early. Confirm only when you intend to invite a replacement.
4. For an internet trial, play a complete match across several networks. Check a guest returning in the same tab, the other eight guests continuing through the interruption, halftime and a rematch. Compare the guests' F6 input readings with the host's **Save report** download before starting again. The download measures connection round trips and omits names and links.

The server checkout's `sites-browser/phase12.mjs` exercises ten automated players and a spectator on loopback. The rendered host and lobby checks are in `sites-browser/phase12-lobby.mjs` and `sites-browser/phase12-ui.mjs`. These tests cannot determine which home networks will support Direct. This phase changes multiplayer transport and the private lobby only. The solo simulation, renderer and assets are unchanged.

## Phase 13 playing across networks

On different home networks, the host can open **Connection options → Internet Direct** before creating a match. Each guest can independently open **Internet Direct** in the waiting room and enable address discovery on their device. It starts off. A link cannot enable it. Allowing discovery shares that device's public IP and port with [Cloudflare STUN](https://developers.cloudflare.com/realtime/turn/). The game, invitations and fallback relay stay on ChatGPT Sites. Keep the host tab open and awake.

Wait for the lobby to show each guest's route. Some routers still require **Sites relay**. If the host selects **Sites relay only** at setup, the room skips Direct and discovery for everyone. Switching discovery off in the lobby affects future attempts and preserves any established Direct connection.

During play a guest can press **F6**, then **Shift + F6** to save `frimas-input.json`. The file separates Direct and Sites timings, stalls and late inputs. It resets on a new connection or rematch. The host can save the complementary report from **I → Match health**. Both downloads stay local. For a field trial, compare a full private 5v5 match with another on the same networks using relay only. Check actual input delays as well as the simulation rate.

## Phase 14 choosing a host for Frimas

In a private **Custom teams** lobby, open **Compare hosts → Test my connection** before pressing **Ready**. Ask the other potential hosts to run the same check. Each device sends four empty requests and 128 KiB of random test data to the private multiplayer Site. Only the current host receives the comparison. Each result expires after two minutes or when that player leaves.

The suggestion uses delay, variation and measured upload to Sites. For a full 5v5 the estimate allows 4 Mbit/s of upload, including some room for bursts and a spectator. The test includes the HTTP round trip. It cannot predict every Direct path or how well a device will run the simulation. Choose someone who can keep the game open and the device awake. To switch hosts, have the new host create a fresh room and send new invitations.

If a guest is using Sites, **Internet Direct → Retry Direct** can try again without changing discovery consent. Sites continues carrying play during recovery. The control is unavailable in relay-only rooms. On a guest, **F6** shows queued input time, HTTP duration and time spent handling the exchange inside Sites when available. HTTP already includes the Sites duration. Compare the end-to-end input p95, stalls and late inputs when deciding which connection feels better.

These changes apply to the private browser transport. Solo and the Frimas renderer use the existing game build.

## Phase 15 checking a 5v5 before and during play

In **Custom teams**, let everyone join, then open **Compare hosts**. Run the test on the host and at least one volunteer. Give the lobby a few seconds to observe the connections. The host sees how many guests have stable Direct links and how many consistently need Sites. A suggestion to try another host uses their upload test and the available connections to the current host. It cannot establish how that volunteer would connect to the other guests. Start a new room to test that choice.

During setup the game continues using Sites until the Direct gameplay channel works in both directions. Relay guests who hold an angle still receive frequent updates. The connection adapts to HTTP delay and variation. A guest on a slower route may still see a substantial input delay.

Guests can choose to share input delay and connection counts in the lobby. During play, press **F6**, then **F8** with the meter visible to toggle sharing. It starts off and resets on reconnect or rematch. On the host, **I → Match health** shows each guest's route, round trip and jitter alongside any shared input p95, recent report age and counters. A missing reading means the host has no current sample. A guest can stop sharing at any time. Readings expire after 6.5 seconds without an update. The host can save a local copy while they are visible.

For a field test, use ten players across at least three networks. Try a full 30-minute session, include a reconnect, and compare a repeat on Sites relay only. Record the worst guest's input p95 by route, one-second stalls, expired inputs, host tick rate and upload. Keep the host tab open. Each player needs access to the private multiplayer Site and their own invitation. Solo remains on its separate Site.

## Reproduce the offline reference

The [current reference](../tests/fixtures/frimas-rounds.json) was captured in Chrome 159 from build `229a9fcd0e978c349123` with [C++++ pose-based hit zones](weapon-reference.md#hit-zones-and-armor). Of the 30 scripted openings, 15 ended by elimination, 11 by defusal and four by explosion. Seed 1 covers a knife run, the first shot at tick 1,137 and an interrupted B defuse. Seed 4 interrupts four plants at A. Seed 3 completes a fresh plant after an interruption. Seeds 7 and 22 cover the five- and ten-second B defuses. Seed 9 restarts a defuse with a kit at A. Seed 21 covers the full 35-second fuse.

The directional update exposed a difference at tick 81,986 of the scripted match. Both runtimes missed the player and hit the same stone wall at 56.226 m. The wall shares a face with another solid. Rounding changed which of the two opposing faces the penetration check returned. The check now gives the entering face priority at coincident intersections. In Chrome this changed three shot distances in the scripted match and six in the V3-B match. Damage, snapshots, equipment and round results were identical with and without this tie-break.

In the previous reference, build `ccda19522c70220c4a20` added one $20 ammunition purchase compared with build `7f1da2d3e6226e46a27c` at tick 67,321 when OPS-1 replaced the Volk with the [Moretti Twin .40](weapon-reference.md#ammunition-and-reloads). The full V3-B match also changed ammunition purchases, cash balances and three [Sub-5 and U-45 shots](weapon-reference.md#spread-and-recoil). Both Chrome matches retained the same round results, end ticks and equipment events.

The historical results below used commit `31c1fa5`, build `9398e27f1fc05ba9939b`.

To compare two builds, run `npm start` in a separate checkout of the reference revision. From this working tree, after installing the browser test dependencies, point the capture tool at the reference server. The default URL is `http://127.0.0.1:8768/`. Set `CHOKEPOINT_URL` for another port. The default browser is installed Chrome. The optional `CHROME_EXECUTABLE` selects a specific local binary.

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

## Phase 0 and 1 results

Chrome 159.0.8154.113 on Apple M1 Max compared the frozen game with build `9b5fe3b6059c34dacaea`. All 33 opening rounds matched across 107,298 simulated ticks, 7,337 journal events and 1,902 snapshots. Scripted seeds 1 through 30 produced 18 eliminations, nine defuses and three explosions. V3-B used seeds 1, 2 and 18.

| Full seed-18 match | Winner | Rounds | Ticks | Journal events | Equipment events | Snapshots |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Scripted | OPS 16–6 | 22 | 74,919 | 4,358 | 502 | 1,335 |
| V3-B | MRC 16–13 | 29 | 98,613 | 5,714 | 597 | 1,757 |

Both browser matches reproduced the original event streams and halftime exactly. Six seed-1 first-person views at spawn, approach, boardwalk, first shot, ballroom and planting matched byte for byte at 1920×1080 High. The tool also checks the scene and Vintage weapon layers separately. A five-second warm-up followed by a 30-second foreground sample measured 59.24 FPS before and 59.10 FPS after. Frame times at p95 were 16.8 and 16.7 ms respectively. These measurements cover one machine and selected scenes. They do not establish physical mobile performance, listening quality or human playability.

`npm test` includes isolated rooms, both sites, stance-dependent shot volumes, economy, interrupted planting, stationary defuse, an exact fuse tie, layered hearing, grenades, smoke, flash, V3-B inference and collision. The browser suite exercised launcher localization, community map handling, recording and replay, and all 65 official missions. After sharing the Frimas ground material lookup, all four Frimas missions and the four round-transition cases were rerun. A pre-existing downward ray near the top of a crate at X 23, Z 26.55 can still reject placement against its cap. Floor planting and defusing passed at both sites. This branch retains the original collision behavior.

### Runtime sensitivity of V3-B

With C++++ hit zones, Node 25.6.0 and Chrome 159.0.8154.113 matched on all 30 scripted openings and the complete seed-18 match, including 397 equipment events. Spec-Ops won 16–8 in 73,966 ticks. Human multiplayer seats use this scripted policy.

The optional V3-B opening 2 matched across runtimes. Openings 1 and 18 and the full V3-B match diverged in Node 25.6.0. At tick 1,326 of opening 1 a shot measures 23.733 m in Node and 23.732 m in Chrome. Running the headless simulation in the same Chrome runtime reproduced both openings and the full match, including all 310 equipment events. Spec-Ops won 16–9 in 88,227 ticks.

#### Before the C++++ pose update

With directional hit zones, Node 25.6.0 and Chrome 159.0.8154.113 agreed on all 30 scripted openings and the full scripted match used for multiplayer checks. The Mercs won 16–11 after 89,003 ticks. All 462 equipment events agreed.

For the optional V3-B policy, opening 2 matched and openings 1 and 18 differed. Chrome ended the full seed-18 match in a 16–14 Mercs win after 99,646 ticks. Node 25.6.0 ended it in a 16–7 Spec-Ops win after 73,646 ticks. A separate check with Node `27.0.0-alpha.0.4.0` matched all 33 Chrome openings and both matches including equipment. The game does not require this prerelease.

#### Before the directional hit zone update

With the updated crouched hit zones, Node 25.6.0 and Chrome 159.0.8154.113 agreed on all 30 scripted openings, all three V3-B openings and the full scripted match, including equipment events. The Mercs won the scripted match 16–4 after 66,363 ticks. The optional full V3-B match still diverges. For seed 18, Chrome ended in a 15–15 tie after 99,212 ticks and Node ended in a 16–13 Mercs win after 98,731 ticks.

#### Before the crouched hit zone update

Node 25.6.0 and Chrome 159.0.8154.113 agreed on all 30 scripted openings and the complete scripted match, including equipment events. Spec-Ops won 16–5 after 70,761 ticks. Frimas matches with human seats use these scripted bots.

The optional V3-B comparisons use the same strict checks. Openings 2 and 18 matched. Opening 1 differed in one event at tick 1,344. Node recorded a shot distance of 12.595 m and Chrome recorded 12.596 m. All 68 snapshots and the Mercs’ win at tick 3,881 agreed.

The full V3-B match for seed 18 first differed at tick 23,212. Round outcomes agreed through round 17. Chrome ended in a 15–15 tie after 95,772 ticks. Node ended in a 16–7 Spec-Ops win after 74,112 ticks.

#### Earlier reference

Node 25.6.0 reproduced every scripted opening and the full scripted match against the Chrome 159 reference. The optional V3-B check for seed 18 is sensitive to the JavaScript runtime.

- A separate compatibility check with Node `27.0.0-alpha.0.4.0` reproduced all 33 opening traces and both complete Chrome 159 matches, including equipment. This prerelease is only a test observation. The game has no dependency on it.
- Node 25.6.0 and Chrome 147.0.7727.15 both finished V3-B seed 18 in 91,014 ticks with MRC winning 16–11. All 27 round outcomes and end ticks agreed. Thirteen journal records and twelve snapshots differed in the first round, with a maximum sampled position difference of 4 mm per axis. The frozen Chrome 141 and 147 opening traces agreed. Chrome 159 and Node 25 differ enough to change later rounds.
- At tick 1321 two samples of the same target produce an apparent time difference near 1.8e-15 seconds in the existing observation encoder. Dividing a small coordinate difference by this interval amplifies runtime rounding into a different target velocity. Zeroing that velocity experimentally recovered the opening round but changed later behavior. The branch leaves the offline encoder, training contract and weights unchanged. Strict ML comparison intentionally reports a mismatch on affected runtimes.

Use scripted Tactical bots as the initial authoritative baseline. Pin and retest a production runtime before enabling V3-B online. Any encoder change needs a coordinated training and gameplay evaluation. A client must never need to re-simulate a bot to establish an authoritative outcome.

## Phase 2 results

The seed-18 test generated per-tick commands for two seats in Node 25.6.0. Each match started with eight scripted bots. The second player handed control to a ninth bot for 120 live ticks in round one, then reclaimed the same actor. Both matches reached halftime, swapped sides and stopped at match end. Repeated runs produced the same scores and tick counts.

| Starting seats | Bot split at start (OPS/MRC) | Rounds | Ticks | Final score (OPS–MRC) |
| --- | ---: | ---: | ---: | ---: |
| Co-op `OPS-0`, `OPS-1` | 3/5 | 17 | 70,225 | 16–1 |
| Opposing `OPS-0`, `MRC-1` | 4/4 | 25 | 118,610 | 16–9 |

The test confirmed movement and gunfire from each human seat. On Apple M1 Max, the accelerated runs spent 0.516 ms per step at p95 in co-op and 0.482 ms in opposing play. Two co-op steps exceeded the 16.67 ms budget, with a maximum of 18.663 ms. No opposing step exceeded the budget. These measurements cover `game.step()` in a single room and exclude input generation, transport and rendering.

These commands exercise the controller API without live players. They give no evidence of game balance or network responsiveness. The separate loopback test below observed 60 steps during a one-second disconnect. The replacement bot moved 5.76 m, the session reclaimed `OPS-0`, and another 60 steps ran after the last client left.

All 151 automated tests passed, including 26 for the human controllers, movement and combat. Node matched all 30 scripted opening traces and the full scripted match from the frozen browser reference. Chrome matched all 33 offline openings, both complete offline matches and their 1,099 equipment events. All 65 official missions launched and four round-transition scenarios passed.

After the final headless-only edits, build `42c9659da6c43e90233f` repeated the scripted seed-1 opening and matched all six frozen 1920×1080 High/Vintage views byte for byte. A 30-second sample in Chrome 159 on Apple M1 Max averaged 59.04 FPS with a 16.7 ms p95 frame time. The frozen reference measured 59.24 FPS and 16.8 ms on the same machine.

## Phase 3 results

Two independent Chrome contexts joined each mode in turn on loopback. Both purchased equipment, moved, turned and fired through keyboard events. Each camera followed its assigned seat with the correct first-person weapon and eight scripted bots. Compared snapshots had identical poses for all ten actors at the same tick. The spectator simulation counters remained at zero.

In the longer co-op check both clients received a smoke throw and detonation, then entered round two with MRC leading 1–0 and both controlled players alive. In versus, interrupting one socket activated a ninth bot and the browser automatically reclaimed `MRC-1`. The socket tests also verified continued simulation with both clients absent, token rotation, command expiry, malformed input rejection and room disposal eligibility.

Offline regression checks on build `8e9d77ae02e573a0ddf4` passed all 151 game tests, 65 mission launches, recording and replay, and four round transitions. The full scripted and V3-B browser matches reproduced the frozen traces and equipment events over 74,919 and 98,613 ticks respectively. All six 1080p Vintage views matched byte for byte. Only the offline regression run used V3-B.

These Phase 3 runs used automated inputs on one machine. The Phase 3 client interpolated received poses and turned the camera immediately. Phase 4 adds prediction, reconciliation and lag compensation. Real internet tests and human playtesting remain open.

## Phase 4 results

The final delay runs used Chrome 159.0.8154.113 and two local browser contexts at 960×540 with eight scripted bots. Each range spans the two clients in one trial at that configured round trip. The first visible movement and first frame acknowledging that command are measured from keydown. The configured delays exclude browser, scheduling and snapshot overhead.

| Simulated round trip | First visible movement | First acknowledged frame | Compared snapshots |
| --- | ---: | ---: | ---: |
| 50 ms | 19.1–19.4 ms | 119.9–164.6 ms | 17 |
| 100 ms | 11.4–15.1 ms | 165.7–177.6 ms | 18 |
| 200 ms | 11.9–17.2 ms | 249.5–260.2 ms | 18 |

With an additional 100 ms delay on key release, all six client trials needed a correction. The largest sampled physics adjustment was 31.75 cm. The corrected camera offset decays with a 45 ms time constant. A 35 cm snap threshold proved too low for cumulative corrections during a delayed stop. With the final 75 cm threshold there were no hard snaps in either run. All 110 matched-tick comparisons agreed on score and actor poses. After braking, the reported final physics error was zero and horizontal camera error was at most 0.06 cm. These are small local samples, not guarantees for remote connections.

The browser reported a bounded historical shot for each seat and profile. A separate controlled Frimas test moved a target across the firing line by 42.5 cm in nine ticks. The 150 ms delayed shot missed with current poses or expired history and hit with valid history. World cover blocked a historical shot and the current armor absorbed damage. The game tests also verify that replay cannot apply fall damage and a held jump cannot trigger twice.

All 162 game tests and 10 server tests passed. The two-browser smoke throw, co-op round transition and automatic versus reconnection passed. The offline regression run covered 65 missions, four round transitions, recording and replay. The final build `83a852a1b7164c9efcbb` matched the frozen scripted and V3-B browser matches, including their equipment events, and reproduced all six 1080p Vintage views byte for byte.

## Phase 5 results

All 17 server tests passed. They exercised separate private rooms in the same mode, simultaneous claims of one invitation, guest permission checks, expired credentials, replacement, cancellation and a running clock with both clients absent. In a separate versus run the server advanced 1,800 ticks over the default 30-second reservation, refused an early replacement and admitted a new guest into MRC-1 after expiry.

Chrome passed both modes in separate browser contexts. The host could reload or reopen the link in its own tab without consuming the invitation. The guest could reload, retry while the previous socket was still connected and return after a simulated cached-page restore. A third browser could not reuse the invitation. A loopback HTTPS and WSS run tested replacement after a shortened reservation. These checks cover automated clients on one machine. Human play over the internet remains untested.

Game build `dbb466211eed39cb2c7d` passed 162 game tests, all 65 mission launches, recording and replay, and four round transitions. All 30 Node scripted openings and the full scripted match matched the original reference. In Chrome the complete seed-18 scripted and V3-B matches matched the original event and state comparisons at 74,919 and 98,613 ticks respectively. All six 1080p Vintage images were byte-identical to the reference.

## Phase 6 results

Both co-op and versus passed through a temporary Cloudflare Quick Tunnel. The host used the loopback launcher. A second Chrome context used the internet hostname with normal DNS, HTTPS certificate checks and WSS. Both players moved and fired with eight scripted bots. A guest socket drop triggered bot takeover and reconnection to the original seat. A third browser failed to reuse the invitation or retrieve the engine. Closing the room revoked the guest's access. A local TLS run also checked guest page reloads.

The first tunnel startup timed out during DNS propagation. The launcher now waits for the HTTPS entry resource before announcing readiness. Both live browser contexts used the same Mac. These runs do not measure performance across separate households or prove sustained availability.

The initial internet pilot used game build `dbb466211eed39cb2c7d`. All 24 server tests and 162 game tests passed. The offline run covered 65 missions, four transitions, recording and replay. The 30 scripted Node openings and full scripted match matched their baseline. Both complete browser matches (scripted and V3-B) and all six 1080p Vintage reference images matched.

After the HUD, spectator, aiming and stance fixes, game build `7554997cc0502d56eb5e` passed 168 game tests and the companion server passed 34 tests. All 30 scripted Frimas openings and the full 74,919-tick match again matched the Chromium reference. Two co-op browsers also checked aimed shots with and without the suppressor and each player's view of the other's crouch, release and both jump landings through the tunnel. The spectator QR check used a mobile browser profile. A physical phone and players on separate networks remain to be tested.

## Phase 7 results

The final game build is `961e93dd9e9e75aa91be` with protocol 7. The shared pricing and inventory rules were the last game change. The game suite passed 175 tests and the companion suite passed 48. All 30 scripted openings and the complete 74,919-tick scripted match matched the original Chromium traces after the pricing change.

* The offline browser sweep on `ac6737eca5ad20144b6e` before pricing extraction passed the launcher, 65 mission launches on 20 maps, four round transitions and three recording, export, import and replay cases. On both that build and the final build, all six 1920×1080 Vintage views matched the reference PNGs byte for byte.
* Headless tests exercised 24 firearms and the three grenade types, knife and reload presentation, mode cues, controller changes and damage during aim. Both buyers paid $350 to add a helmet to a full vest. Chrome checked the guest’s discounted offer after buying the vest and the host’s pistol purchase. Two Spec Ops browsers exercised ADS, suppressor transitions, crouch and release, and both midair landing poses. After elimination both cameras followed teammates and returned to the player. The neutral viewer could fly, reload and be revoked.
* Restricted versus covered English and French scoreboards, hidden poses and weapon data, a complete drone sweep without hidden coordinates, blocked spectator invitations, diagnostics, host reload and room closure. A stale page stopped before opening a WebSocket. A rejected handshake preserved a valid invitation and a reserved player’s token.
* Both trusted modes used a loopback TLS gateway with separate browser profiles, invitation replay denial, WSS disconnect, bot replacement, reconnect and revocation. The QR image was decoded in memory. The phone profile exercised touch controls and free flight.

### Network checks

The six deterministic room tests used both modes at 50, 100 and 200 ms round trip with ±8 ms jitter per direction. They held the release for 100 ms, blocked later outgoing controls for 400 ms and held inbound state for 650 ms. Stale controls expired. Prediction stopped at 32 pending inputs and resumed without a hard snap. Both cameras settled within 2 cm of their authoritative poses.

The two Chrome 159.0.8154.113 clients ran a separate WebSocket delay test with the same jitter and a 100 ms release stall. Pairs show OPS-0 / MRC-1 for each measurement. Both cameras moved before the corresponding command was acknowledged. No hard snap occurred.

| Target RTT | First visible motion (ms) | First acknowledged frame (ms) | Largest sampled correction (cm) | Settled camera error (cm) |
| --- | ---: | ---: | ---: | ---: |
| 50 ms | 11.9 / 16.4 | 91.9 / 145.7 | 31.75 / 31.75 | 0 / 0.02 |
| 100 ms | 10.9 / 14.2 | 144.6 / 147.4 | 31.75 / 31.75 | 0.04 / 0.02 |
| 200 ms | 9 / 12.1 | 258.9 / 261.9 | 31.75 / 31.75 | 0.06 / 0.06 |

### Endurance and hosting budget

Node v25.6.0 ran one accelerated room at a time on the development Mac with the browser benchmarks stopped. Each mode covered 30 simulated minutes at 60 Hz. On each of 60 three-second outages the other client observed a bot and the returning player reclaimed their seat. The simulation continued through all 216,000 ticks. Turn times include input processing, simulation, optional visibility checks and JSON sends. The test excludes live sockets and TLS. The frame budget for the simulation is 16.67 ms.

| Mode | Rounds entered | p50 (ms) | p95 (ms) | p99 (ms) | Max (ms) | Over budget | JSON to both clients (GB/h) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Trusted co-op | 26 | 0.271 | 0.716 | 1.94 | 27.37 | 3 / 108,000 | 0.94 |
| Limited versus | 23 | 0.416 | 1.091 | 2.423 | 25.836 | 3 / 108,000 | 0.60 |

A separate run on the same Mac while browser QA was active recorded 93 over-budget turns and a maximum of 176.63 ms. That test used the build immediately before pricing extraction. It demonstrates that a good p99 can coexist with visible stalls. It does not establish the cause of an individual slow tick or prove capacity on a dedicated server.

Reproduce from the game checkout with `npm test`, `npm run test:frimas:parity` and `npm run test:frimas:parity -- --match`. Serve the built game for the [browser checks](#reproduce-the-offline-reference). From the sibling server checkout run `npm test`, `npm run test:phase7`, `npm run test:aim`, `npm run test:stance`, `npm run test:spectate -- --mode coop`, `npm run test:internet` and `npm run test:latency -- --stall 100`. Run `npm run test:soak` separately after stopping browser benchmarks. It writes `output/soak-both-1800.json`. The latency report is in `output/latency-stall.json`.

For the next private trial, use separate networks and a physical phone. Keep a room active through a complete match. Check the audible direction of shots and the bomb, smoke reveals, the drone, spectator transitions, reconnects, background tabs and round changes. Compare F6 readings on both clients. Real packet loss, sustained wide-area performance, mobile GPU load and multi-room capacity are still unmeasured.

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

The probe opens an ephemeral loopback port and runs seed 1 from live tick 600. The client takes seat `OPS-0` on join. The host generates movement while connected. A disconnect assigns a scripted bot to the same actor during a five-second reservation. The probe checks that the replacement moves, that reconnecting restores the original seat and session with a rotated token, and that play continues after a voluntary leave with no clients or reservations. Explicit disposal stops the clock and closes the listener. No player inputs or game state cross the socket in this test.

### Sites preflight

The authenticated private launcher and Frimas HTML responses were available and had no restrictive `connect-src` or `default-src` directive. In an isolated browser, the retrieved HTML and applicable policy headers were served under the original origin, with external resources blocked. Both pages could exchange a test message with a local TLS WebSocket echo using a pinned test certificate and a local-network grant. No game data or credentials were sent to the echo server.

This preflight left a deployed external WSS endpoint, DNS and certificate path, invited account access, ticket validation and production origin enforcement untested. It did not confirm incoming WebSockets or Durable Objects on Sites. The [current private rooms](#phase-9-private-rooms-on-sites) use the browser host and Sites relay.
