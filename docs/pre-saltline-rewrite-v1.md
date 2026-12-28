# Chokepoint regression baseline

24 December 2026 UTC · [Dependency inventory](saltline-inventory.md) · [Frimas simulation](frimas-headless.md) · [Solo checks](solo-validation.md)

Use the annotated tag `pre-saltline-rewrite-v1` in **all three repositories together**. The game and server already include the multiplayer work from `codex/frimas-headless-simulation` and `codex/frimas-netcode`. The game tag precedes the Furnace comparison update (`ca120ee`), inventory tools and this record. Those follow-up changes leave the game runtime untouched.

| Repository | Tagged commit | What is pinned |
|---|---|---|
| [Game](https://github.com/lgcarrier/chokepoint-game/tree/pre-saltline-rewrite-v1) | `c56d09060135b1054d33b6ca732de48a8eda7045` | Static build `6aa098da1825bc42f101`, solo, Frimas client, shared simulation and V3-B |
| [Server](https://github.com/lgcarrier/chokepoint-game-server/tree/pre-saltline-rewrite-v1) | `89c163c4cbe6b43b826799c1a7afcd993e1256f2` | Protocol 7, both analytics modules in the Frimas export, deterministic RTC retry deadline test |
| [ML](https://github.com/lgcarrier/chokepoint-game-ml/tree/pre-saltline-rewrite-v1) | `58a76eb6ae317599c5c53ecf9f02c420fc29e9d3` | Recording validation for optional team sizes and takeover settings |

## What to preserve

- **Solo** passed 251 game tests, 65 mission launches, 65 custom lineup and takeover cases with movement and firing, and 131 catalog checks across 20 official maps without warnings. Seed 18 covered 64 combat missions and one practice scrimmage with both scripted and V3-B bots, plus a separate practice check. One seed is a regression sample and cannot establish balance. Four scripted 5v5 scenarios advanced into round two. The separate pointer-lock case, operator selection, spectator, practice, performance controls, launcher, mods, analytics and replay suites also passed.
- **Frimas** reproduced all 33 Chrome opening traces and both seed-18 matches in the [existing fixture](../tests/fixtures/frimas-rounds.json), including equipment. The fixture records an earlier build ID. All cases, match hashes and the Chrome version agree. Scripted finished OPS 16–6 in 74,919 ticks. V3-B finished MRC 16–13 in 98,613 ticks. The [six 1080p views](pre-saltline-rewrite-v1/visual.json) matched earlier world and weapon-layer hashes. The two simulated human seats completed co-op and versus matches with a handoff and return in each.
- **Rendering** averaged [58.90 FPS](pre-saltline-rewrite-v1/timing.json) over 1,767 frames on an Apple M1 Max. The isolated Chrome run followed OPS-1 on Frimas at 1920 × 1080 High with dynamic resolution off. After five seconds of warm-up, the 30-second sample measured 16.7 ms at p95 and 16.8 ms at p99. This is a comparison point for one machine and camera.
- **Runtime caveat** applies to strict V3-B parity. Node 25.6.0 reproduced all 30 scripted openings and the scripted full match. It reproduced ML seeds 1 and 2 and diverged from Chrome 159 on seed 18. Use Chrome for the ML reference and scripted bots for the initial server comparison. Keep this known exception explicit until the [encoder and runtime sensitivity](frimas-headless.md#runtime-sensitivity-of-v3-b) is resolved.
- **Furnace** matched the local pre-migration build `65f60dcad55648e4bc8c` on gameplay, ten first-person views and ten scene views at 1920 × 1080 High. All 20,736,000 scene pixels agreed. The original visual harness stopped on the new render-scale statistic. The updated test derives the missing V1 value from the buffer and viewport, checks V2 explicitly and passed both V1 versus V2 and the V1 self-comparison. The legacy V1 build is a separate local fixture.
- **ML** passed eight Node and 29 Python tests, including a separate Apple GPU rerun of the initially skipped case. All three generated snapshots matched the game. Short Frimas and Furnace clips recorded with automated controls played back in fresh profiles. The ML validator accepted both and the converter produced 20 and 19 rows respectively. The separate ML map sweep captured and converted ten bot tracks for each of the 32 official 5v5 variants, totaling 5,120 rows. These samples were excluded from training.

## Multiplayer

The Node server passed 84 tests with two workers. The browser host and relay passed 107 tests. The Worker loaded build `6aa098da1825bc42f101` on protocol 7. A fresh Frimas export was checked against its manifest, with 2,140 paths in 76 objects. This is a separate export from the archived multiplayer Site's 2,136-file game directory.

The local Chrome runs covered co-op and versus, invitation renewal, room isolation, hiding enemy contacts, bot handoff, reclaiming a seat, round transitions, HTTPS and WebSocket reconnects. The local TLS proxy also exercised QR joining, a mobile spectator viewport and revocation. Two OPS seats passed aiming, suppressor and stance checks. Both modes passed spectator and HUD checks, including a separate versus scoreboard test into round two. The latency checks included the 50, 100 and 200 ms profiles and an injected 100 ms stall. Ten automated participants plus a spectator exercised direct, mixed and relay paths. The hybrid check included injected request failures. The lobby profile rendered the host and connected nine additional transport clients. All ran on one computer.

The delayed hybrid profile recovered through 146 injected failures and acknowledged 16,151 commands without a stall. In the relay-only stress profile, the slowest link reached a p95 input delay of **819 ms** with 40 ms of simulated one-way delay and 10 ms of jitter. Treat that as a responsiveness issue to measure again on separate machines before making any public performance claim.

In an isolated server simulation, each mode advanced 108,000 ticks over 1,800 simulated seconds. All 60 disconnects resulted in bot handoffs and successful seat recovery. The p99 cost of a turn, including input and serialization, was 1.91 ms over 26 co-op rounds and 2.38 ms over 23 versus rounds. Each mode had two individual turns over the 16.67 ms budget. These timings exclude transport and rendering.

All 23 selected server checks passed on their final attempts. Seven needed reruns under lighter load. The first server simulation exceeded the p99 budget in both modes. The archive retains the initial failures alongside the successful retries with reduced concurrency. Compare timings with the same number of jobs.

## Reproduce the comparison

Start with adjacent game, server and ML checkouts. Use a clean directory to avoid overwriting ongoing work. From the game checkout, the following creates three isolated working trees. The tags retain the historical source. The recordings, screenshots and Sites backups remain in a separate local archive.

```sh
base=$(mktemp -d)
for repo in chokepoint-game chokepoint-game-server chokepoint-game-ml
do
  git -C "../$repo" worktree add --detach "$base/$repo" pre-saltline-rewrite-v1
done
(cd "$base/chokepoint-game" && npm ci && npm run build && npm test)
(cd "$base/chokepoint-game-server" && npm ci && node --test --test-concurrency=2 test/*.test.mjs)
(cd "$base/chokepoint-game-server" && node --test sites-browser/*.test.mjs sites-relay/*.test.mjs)
(cd "$base/chokepoint-game-ml" && node ml/dataset/sync.cjs --check ../chokepoint-game)
```

Use the ML environment described in its README for `npm test` and `npm run test:maps -- --game ../chokepoint-game`. The game QA used Node 25.6.0, Playwright 1.66.1 and Chrome 159.0.8154.113 on Apple silicon. To compare a future version, build it and run `npm run serve`. From a second terminal in that checkout run the following. Keep the frozen output directory separate.

```sh
export CHOKEPOINT_URL=http://127.0.0.1:8768/
out=$(mktemp -d)
npm run test:browser
npm run test:rounds
CHOKEPOINT_JOBS=3 npm run test:solo:lineups
node tools/solo-validation.mjs --jobs 3 --report "$out/solo.json"
npm run test:frimas:humans
node tools/frimas-reference.cjs --out "$out"
node tools/frimas-reference.cjs --match --seeds 18 --ml-seeds 18 --out "$out"
node tools/frimas-parity.mjs --baseline "$out" > "$out/fingerprints.json"
node -e 'const a=require(process.argv[1]),b=require("./tests/fixtures/frimas-rounds.json"); require("node:assert/strict").deepEqual([a.cases,a.matches],[b.cases,b.matches])' "$out/fingerprints.json"
node tools/frimas-parity.mjs --compare "$out"
node tools/frimas-parity.mjs --match --compare "$out"
node tools/frimas-reference.cjs --visual --compare docs/pre-saltline-rewrite-v1 --out "$out"
node tools/frimas-reference.cjs --timing --out "$out"
```

Run the timing capture by itself. For the optional V1 comparison, use the [Furnace instructions and test harness from commit `ca120ee`](https://github.com/lgcarrier/chokepoint-game/blob/ca120ee1c004954fd46551322569094536501b83/docs/cpmap-v2.md). Use the paired game build for server `sites-browser/build.mjs`, `sites-browser/test.mjs`, `tools/browser.mjs --round --reconnect`, `tools/private.mjs`, `tools/latency.mjs` and `tools/soak.mjs`. Run the soak separately. Exact loopback preview settings and additional profiles are recorded in the local archive.

## Rollback and scope

The private archive lives at `output/pre-saltline-rewrite-v1/` on the machine that ran QA. The 379 archived files total 2,382,168,198 bytes. Verify the SHA-256 digest of `SHA256SUMS` against `8a586afdc1a7023ecef5ec0fd661533cde90128815d92f3da4b26f14f4e233b9`, then run `shasum -a 256 -c SHA256SUMS` there before restoring. Read its `README.md` and `server/README.md` for the capture layout. The tags restore source. The ignored archive contains the built game, recordings, traces, screenshots and two separate local Sites snapshots.

| Local Site | Source commit | Game build |
|---|---|---|
| Solo | `e0ff61f23c5bf303201fd6033d04796d5bec1d4d` | `e386f85ac138f5fc3cfd` |
| Multiplayer | `91727c870796b4b9cf74fcfb2156ef305809a8f7` | `30350f85beb0b0894490` |

Keep each Site's source and distribution paired. The multiplayer package has a separate game tree. These are local snapshots only. Production state, hosted objects, remote databases and secrets were outside the capture. No deployment or visibility change was made. Physical devices, remote Internet play, the optional extended Sites test matrix, private robot missions and human playtests remain unverified.
