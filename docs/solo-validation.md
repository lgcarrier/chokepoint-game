# Checking offline play

For controls and setup, see [Custom matches](player-manual.md#custom-matches). To test the game, install the development dependencies with `npm ci`, use a local Chrome installation and run `npm start`. Keep the same build running through each sweep. Run the checks below from a second terminal in the game repository. Set `CHOKEPOINT_URL` if the local preview uses a different port.

## Which check to run

| Command | Coverage |
|---|---|
| `npm test` | All 25 opening lineups across three modes and three perspectives, halftime, objectives, purchases, invalid input, collision, frame statistics and existing unit tests |
| `CHOKEPOINT_JOBS=3 npm run test:missions` | Every registered mission at default size, the original practice range, advancing frames, active weapon art and rendering |
| `CHOKEPOINT_JOBS=3 npm run test:solo:lineups` | Every team scenario and the Retake Pit, alternating manual and automatic takeovers, including movement, firing and return to the original player |
| `npm run test:solo:spectator` | Desktop keyboard and emulated touch, viewing permissions, stats, Ghost and takeover |
| `npm run test:solo:replay` | French phone layout, 1v1, reset, last match, separate recordings for two lives in 2v1, export, import and playback |
| `npm run test:solo:proving` | Training, asymmetric play and a complete bot round in the Retake Pit |
| `npm run test:solo:performance` | Live monitor, French and English labels, resize and local JSON reports |
| `npm run test:solo:all` | Bot rounds throughout the official catalog and an inventory check on the practice range |
| `npm run test:frimas:parity` and `npm run test:frimas:parity -- --match` | Deterministic headless Frimas traces against stored browser references |

The lineup test forces the initial elimination and the round deadline. The player must use a teammate and regain control of the original operator on a new round or redeployment. Parallel test pages use the browser's drag fallback to avoid competing for pointer lock. Use `CHOKEPOINT_JOBS=1 npm run test:solo:lineups -- chasm` to exercise mouse capture separately.

## Loading and frame times

Use `npm run build:solo` and `npm run serve` for these checks. Running `npm start` rebuilds the game with standalone WAVs.

- Run `node tests/solo-combat-loading.cjs` against a packed build for a cold 5v5 opening with audio, a knife draw, a pistol switch, movement, fire and reload. It reports wall-clock frame times by phase and fails on asset requests that start or carry over into combat, or automatic graphics preset changes during combat. Set `REPORT=output/playwright/frontenac.json` for raw samples. For a deployed build set `CHOKEPOINT_URL` and use `EXPECTED_BUILD` with the identifier from `dist/engine/start.js` to catch stale releases. Repeat with `MAP=canopy VARIANT=hostage TEAM=MRC`. Use `CADENCE=30` to introduce slow animation callbacks for a separate stress check.
- Run `node tests/gear-preload-browser.cjs` to check all 16 full-body combinations and 24 first-person gun views before Deploy. The test disables HTTP caching, buys smoke, switches weapons and picks up a dropped pistol without a new artwork request.
- Run `node tests/round-readiness.cjs` to hold a second-round bitmap decode across a late purchase. The test checks that the clock stays frozen past the old cutoff and live swaps make no requests.
- Run `node tests/audio-packs-browser.cjs` to check the packed clips against the original durations and levels at 44.1 and 48 kHz.
- Time a 5v5 opening on Frimas and Canopy with the performance monitor enabled. Include the transition from countdown to live play and the first knife draw. Record the longest frame and stalls alongside FPS. Compare fresh profiles and repeat visits separately. Private windows may evict large sheets sooner.
- For high-DPI checks, use a 1920 × 1080 viewport at 2× device scale. Under sustained slowdown, both the scene and full-screen effects should shrink. The HUD and camera framing should stay fixed. Remove the slowdown and allow the resolution to recover. Use `dynres=0` for a fixed-resolution comparison.

On a fresh Frimas load, the default uniform adds about 101 MB of compressed art to the opening assets. Both clients prepare 16 public operator and weapon combinations and 24 first-person firearms. The percentage represents engine milestones and completed sets, including cache hits. Network transfer and time remaining vary. Data Saver skips the optional preload. Browser storage can be evicted. In memory, compressed operator images have a 60 MiB limit and first-person images have a 64 MiB limit. On devices reporting 4 GB of RAM or less these limits are 12 and 32 MiB respectively. Decoded artwork has a separate working set.

Solo uses the results screen to stage likely equipment, then confirms actual purchases during the buy period. The final tick waits for required assets, including holstered guns, carried items and visible operator sheets. Failed preparation retries every three seconds. Play and replay clocks never accumulate wall time waiting for assets. Multiplayer waits for the current revision from each connected participating seat, with a 30-second grace period after the countdown. A bot covers a timed-out seat until the next round. The player keeps their seat. Readiness excludes hidden enemy information.

During combat the game uses the current roster's decoded weapon sheets. Missing combinations use the operator's base pose with the pickup illustration. Moving hits and reloads can use the stationary action frame, and steep views tilt the sprite when the vertical view isn't resident. Dedicated spectators still stream extra animation pages. Dynamic resolution remains active during fights. Automatic preset changes that rebuild shaders and shadow targets wait for a break in play.

## Reading a bot run

The catalog has 58 regular team scenarios, 58 single-round missions and one practice range. The side assigned to the player in a mission stays fixed. Neutral observation lets two bot squads play the same objective. The Retake Pit scrimmage reuses Proving Grounds and has a distinct test key. The default run pairs Scripted with V3-B for each of the 117 team scenarios, including the scrimmage. A separate check equips and reloads 24 weapons and checks 10 equipment items in training. Together these make 235 checks.

```sh
npm run test:solo:all -- --jobs 4 --report output/solo-validation/all.json
npm run test:solo:all -- --filter bayou/hostage --jobs 1 --seed 18 --rounds 3 --report output/solo-validation/bayou.json
npm run test:solo:all -- --filter frontenac/defusal,rig09/hostage --ops 2 --mrc 5 --seed 29 --report output/solo-validation/uneven.json
npm run test:solo:all -- --scrimmage --report output/solo-validation/pit.json
```

The default report is `output/solo-validation/report.json`. Check `summary.failed`, `summary.builds` and `summary.warnings` first. A missing result, invalid score, failed model, browser error or changed build fails the run. Each mission plays once per controller by default, with seed 18 and standard rules. A regular match can run up to 15 consecutive rounds. Authored single-round missions always end after one.

- **Objectives.** The report separates plants and rescued hostages from how the round ended. A planted bomb can still lead to an elimination win. Check the individual event counts when comparing routes.
- **Movement.** Look at each round’s role, state, position, intended destination and route failures for movement stalls. The counters allow intentional waits and the first 0.8 seconds of a stall. A warning means at least four stalled bot-seconds in a round, or at least one second and 5% of requested movement. A warning calls for a replay of that seed and inspection of the terrain.
- **Timings.** Each sample measures a browser simulation step at a fixed 60 Hz, with drawing skipped between checkpoints. Use one worker on an idle machine for comparisons. Use the in-game [performance monitor](player-manual.md#performance-monitor) for rendered frame times.
- **Balance.** Compare both controllers over multiple seeds with the same squad sizes, map and rules. One seed verifies that the match runs and scores. It cannot establish which team or controller is stronger.

For Bayou’s west boardwalk, use `--filter bayou/hostage --seed 18` with 5v5. The regression at the sloped cypress rail let OPS-4 step over a collision gap and fall onto a bank more than two metres below. The regression test in `tests/solo-validation-bayou.mjs` checks four crossing points with both player and bot collision capsules.
