# Saltline dependency inventory

**Phase 1 · Engineering record · 24 December 2026 UTC**

[Baseline and reproduction](pre-saltline-rewrite-v1.md) · [File register](saltline-inventory.csv) · [Function locations](saltline-functions.csv) · [Origin and acknowledgements](../THIRD_PARTY_NOTICES.md)

Start with the smoke canister's visible puffs in Frimas. Preserve the event interface and seed, compare the same view and confirm identical damage and round traces. The highest-risk shared boundary is the collision solver. Keep it stable until solo, host and prediction can be checked together.

## Scope

The reference is the local `saltline-remix/original.html`, SHA-256 `f7081ef7b2fde5880e3c58184c720b2aa3b9115efe58ff71b48f6820d4f16f90`. The later remix repository contains substantial Chokepoint work of its own. Matching that later repository alone does not establish original Saltline provenance.

| Baseline tag `pre-saltline-rewrite-v1` | Commit | Tracked files | JS, TS and HTML paths | JS files meeting the thresholds |
|---|---|---:|---:|---:|
| Game | `c56d090` | 2,962 | 522 | 11 |
| Server | `89c163c` | 110 | 98 | 0 |
| ML | `58a76eb` | 38 | 13 | 0 |

The register has **30 files**. Eleven have JavaScript matches, seven more contain matching shader blocks, one has matching CSS and one has shared markup. Six more use a related material interface and four matched only the embedded library region. The last ten warrant review before changing them. A matching selector, shader primitive or interface name alone is weak evidence.

**How to read the counts.** There are 588 matching function bodies and 66 further candidates after normalizing identifiers. Nested functions account for some of those hits. Counting only the outermost matched functions yields 459 non-overlapping regions. The 961 matching token spans overlap the functions and each other. Do not add them. Use this pinned comparison for future measurements. Earlier estimates used different criteria.

The function table gives the target position and the candidate ranges in the original. A blank name means the scanner did not identify a name. Group these inspection points by feature or interface before replacing anything. The material, CSS and markup matches have their own positions in the file register and the generated `regions.csv`.

## Runtime paths

- **Solo and the multiplayer client** load the game page, styles, renderer and controller. [Startup](../engine/start.js#L61) selects the scene dynamically. [Runtime](../engine/runtime.js#L1239) installs different components for team matches, practice and robot missions. Loading a module does not prove every branch runs.
- **Node and the browser host** both consume [the Frimas simulation](../engine/simulation/frimas.js#L19). Server `src/game.mjs:7–19` imports the game build. `sites-browser/build.mjs:22–32` bundles that same simulation into the host Worker. Of the 30 files, **only [collision.js](../engine/simulation/collision.js#L19)** is in its static import graph. Node and the browser host inherit that dependency even though their own source files have no substantial JS matches.
- **Prediction** receives browser physics at runtime in server `public/client.js:795–796`. [Human movement](../engine/simulation/human-movement.js#L101) calls the supplied capsule solver. This indirect dependency does not appear as a direct import by the prediction module.
- **Packaging** matters separately. The 2,140-file local Frimas export includes **21 of the 30** review files, including six of the eleven JavaScript candidates. Many shared kit definitions are distributed for validation even where the corresponding map never plays. Keep server `src/frimas-assets.mjs` and `tools/sites-assets.mjs` aligned with new paths. Validate the isolated export, bundle and guest page together.
- **ML** derives `guns.cjs`, `observations.cjs` and `validate.cjs` from the game arsenal, policy encoder and recording format in `ml/dataset/sync.cjs:33–50`. The production V3-B files match the later Chokepoint experiment at `saltline-remix@d9e4a190`. Preserve the observation layout, scales, action mapping, policy pin and replay schema. Re-evaluate a candidate before changing weights. Research data and vendored library notices remain separate provenance questions.

## Replacement boundaries

The locations below are examples from the full crosswalk. Treat the names as private review aids. For independent implementation, provide behavior specifications, interfaces and acceptance tests in a separate workspace without the old implementation or original source.

| Area | Evidence and dependencies | Acceptance before switching |
|---|---|---|
| Effects | [effects.js](../engine/effects.js#L736) has 61 exact bodies, particle shaders and pooled updates. [Runtime](../engine/runtime.js#L36) owns the renderer connection. | Capture a seeded muzzle event, impact, smoke and fade. Check depth at silhouettes, shot timing, effect cleanup, repeated rounds and unchanged visibility rules. |
| Sound | [synthesis.js](../engine/synthesis.js#L1327) has 78 exact bodies. [Audio scene](../engine/audio/scene.js#L2) requests the generated buffers. [Hearing](../engine/simulation/hearing.js) is a separate gameplay contract. | Inventory cue IDs, variants, durations, gains, spatial placement and missing-cue paths. Compare bot hearing and round events separately from listening checks. Keep independently sourced recordings separate. |
| HUD and boot | [game.css](../engine/game.css#L2) has 326 matching lines across three spans. The four-line [boot structure](../chokepoint.html#L15) is a weaker signal. Runtime also has HUD and menu functions. | Verify keyboard, pointer lock, touch, Québec French and English, safe areas, buy menu, reticle, spectator and reduced motion. Preserve IDs consumed by the launcher and tests until those callers move. |
| Harbor | [harbor.js](../engine/harbor.js#L890) feeds Isotope and Nightshift. [Harbor backdrop](../maps/community/v2/harbor-backdrop.js#L542) and [ground](../maps/community/v2/harbor-ground.js#L43) contain exact or normalized geometry and noise candidates. | Compare camera landmarks, registration, wet surface masks, reflections, material queries and footsteps. Include harbor and district kits. |
| World | [world.js](../engine/world.js#L643) has 332 exact bodies, 169 outermost regions and 57 direct importers including tests. It supplies sky, shadows, post-processing, surface generation, scenery and fixture helpers. | Split by service. Freeze dimensions, scene bounds, event ordering and material inputs. Compare fixed views at multiple hours, first-person overlay alignment, shadow contact, camera depth, texture lifetime and frame pacing. |
| Native controls and runtime | [player.js](../engine/player.js#L230) and [runtime.js](../engine/runtime.js#L921) contain 25 and 37 exact bodies. The solo player and multiplayer rendering paths differ. | Compare uncorrected positions, stance, camera, fire, reload and takeover with fixed inputs. [Replay](../engine/gameplay.js#L546) restores poses and can hide divergence. Record correction counts and shot errors alongside the images. |
| Robot missions | [solo.js](../engine/solo.js#L398) and [robots.js](../engine/robots.js#L541) contain wave, tour, flight, pose and wreck candidates. These are distinct from team bots. | Exercise a real private relay mission with live robot movement, wave progression, objective interaction, death, retry and extraction. The official catalog sweep alone cannot cover this path. |
| Shared physics | [collision.js](../engine/simulation/collision.js#L19) has four exact and eight normalized candidates. [Frimas world](../engine/simulation/frimas-world.js#L11) combines boxes and triangle physics. | Keep step height, bounds, surface flags, sweep order, ray hits and navigation costs stable. Compare independent solo, authoritative and predicted positions before reconciliation. Repeat stairs, corners, crouch jumps, moving hits, planted objectives and bot routes in both hosting modes. |

## Two paths that need manual review

**One shared visual effect.** The [smoke emitter](../engine/effects.js#L1870) is an exact body match. The [solo equipment adapter](../engine/combat/equipment.js#L319) and server `public/view.js:206–231` both request puffs from the same client interface. [Robot damage](../engine/robots.js#L527) also uses that interface. The [grenade simulation](../engine/simulation/equipment.js#L138) owns the cloud, sight obstruction and expiry. [Frimas](../engine/simulation/frimas.js#L146) uses smoke for network visibility. Keep the latter contracts, the canister pose, sound and the network messages unchanged.

For the first replacement, record the same release from outside, inside and across the cloud in solo and a private room. Check the view after reconnect and after round reset. Compare how long the far player is hidden, when bots regain sight, which actors the server sends and when the hiss stops. A matching event trace alone cannot verify what the player can see. The six baseline Frimas views do not specifically test smoke. The existing emitter uses cosmetic randomness, so record the inputs and camera in addition to the match seed.

**Port props.** Follow [the prop catalog](../engine/props/catalog.js#L346) through [the builder](../engine/props/build.js#L6) and [runtime registration](../engine/runtime.js#L1144) to [eight exact world helpers](../engine/world.js#L10175). The names travel through `window.portFixtures` and do not appear as imports in each map. [Dry Dock](../maps/official/dry-dock/drydock-level.js#L268) uses six of those recipes in [seven placements](../maps/official/dry-dock/drydock-placements.js#L25). They are the parts bin, power cabinet, hatch covers, rod bundle, scrap cage and two ground cables. The other two helpers draw a wheel chock and yard sign. Check [placement bounds](../maps/official/dry-dock/drydock-placements.js#L154), prop origins, cover and the existing cable walkover rule independently of the new meshes. The shared prop builder also handles other families. A call to the builder alone cannot establish a dependency on those eight recipes.

## Shader and generator review

The following groups live in `maps/community/v2/` unless otherwise specified.

| Evidence | Files | Disposition |
|---|---|---|
| Matching blocks from the game portion of the original | `alloy.js`, `mill.js`, `mineral.js`, `ochre.js`, `sand.js`, `sheltered.js`, `terminal.js` | Reimplement the shared material behavior once. Preserve numeric parameter slots, wetness, normal maps, shadow response and packaging compatibility. [Terminal](../maps/community/v2/terminal.js#L52) alone repeats related patches across many variants. |
| Interface markers | `district-format.js`, `district-scene.js`, `maps/shared/industrial-materials.js`, `maps/official/isotope/isotope-finishes.js`, `maps/official/isotope/isotope-materials.js`, `maps/official/nightshift/nightshift-port.js` | Trace uniform and metadata readers, writers and comments. Migrate the schema and validators together. The markers alone do not establish copied logic. |
| Library overlap only | `ceramic.js`, `dune.js`, `freight.js`, `studio.js` | Compare against independently obtained Three.js r180 sources and the generator output before deciding to replace. Preserve the bundled notices. |

**Prevent regeneration.** The private map checkout at `9852e03` has an upstream export path outside the three tagged repositories. `community/district/export.cjs:60–66` captures modified shaders, `compile.py:47–77` serializes patches, and `pack.py:18–26,46–54` can emit additional source from historical programs. Review generated `afternoon.js` as well as the files above even though it did not meet the span threshold. Repoint the generators at independent definitions before generating more packages. Repeat the scan on regenerated output and both distribution trees.

**Derived art.** The legacy `tools/art/bake-vintage-robots.cjs` renders rigs from the original. The private `community/district/robots.py` packages the atlas and ten sheets from the private base. Six of the thirteen local private packages contain all ten sheets byte for byte. The private archive lists them under `surfaces/private-robot-evidence.json`. Those sheets were not found in the tagged game assets. Keep the fixtures private and independently replace the art if that content is ever distributed. Preserve registration, elevations, directions and animation timing. The historic `tools/bake-port-props.cjs` also used the original game for previews. Check any retained previews alongside the prop recipes.

The 36 launcher map photographs are runtime captures. Re-capture affected views after replacing their scenery. A match against an asset in the later remix alone is insufficient to attribute Vintage art, recorded voices, external samples or other assets to the original demo. Retain the [separate asset and component review](../THIRD_PARTY_NOTICES.md) and [bilingual credits](../credits.js#L39). Acknowledgements are outside the code match counts. No private maps, datasets or original source are included in this report.

## Reproducing the inventory

Use adjacent game, server and ML checkouts with the baseline tag. Run the scripts from a checkout containing the review tools. They read each repository's tagged objects even if the current working trees differ. Provide a local copy of the original with the recorded digest. Node 25.6 and Python 3 were used. Acorn is an isolated review dependency.

```sh
npm install --prefix .cache/saltline-js/parser --ignore-scripts --no-audit --no-fund --no-package-lock --no-save acorn@8.16.0
node tools/saltline-js-inventory.mjs --test
python3 -B tools/test-saltline-surfaces.py
out=$(mktemp -d)
node tools/saltline-js-inventory.mjs --ref pre-saltline-rewrite-v1 --out "$out/js"
python3 tools/saltline-surfaces.py --ref pre-saltline-rewrite-v1 \
  --js-report "$out/js/summary.json" --frimas output/pre-saltline-rewrite-v1/server/frimas-files.txt --out "$out"
diff -u docs/saltline-inventory.csv "$out/register.csv"
diff -u docs/saltline-functions.csv "$out/js/functions.csv"
```

To recreate the Frimas path list without the local archive, use the paired working trees in the [baseline instructions](pre-saltline-rewrite-v1.md#reproduce-the-comparison). After building the tagged game, run the following with the same `base` and `out` shell variables. Substitute `"$out/frimas-files.txt"` for the `--frimas` value above.

```sh
node "$base/chokepoint-game-server/tools/sites-assets.mjs" "$out/fragment"
(cd "$out/fragment" && find . -type f | sed 's|^\./||' | LC_ALL=C sort) > "$out/frimas-files.txt"
```

Omit `--frimas` to leave the package column blank. For a future comparison, pass the same new tag or branch to both scanners and rebuild its fragment. The join checks all three commit IDs and the reference digest.

- `js/details.json` contains paths, function names, candidate origins and token ranges. Line and column numbers start at one. The end is exclusive and columns use UTF-16 units. `js/summary.json` separates short matches and names exclusions.
- `files.csv` accounts for every tagged file by blob ID. `regions.csv` has inclusive line coordinates in the target and original for surface matches. `surfaces.json` adds marker locations and the literal import graph. `register.csv` combines the signals. Blank surface locations can still have JavaScript findings.
- The JS scan strips type annotations and compares parsed function bodies. Exact syntax ignores formatting, comments and literal spelling. The minimum is 30 syntax nodes. A second comparison normalizes identifiers at 50 nodes while retaining static property names. It cannot resolve every binding. Token matches require at least 64 tokens. The pinned game code begins at line 4178, column 51307, after bundled helpers and Three.js. The two vendored Three.js files are excluded from the JS comparison.
- The complementary scan compares whitespace-stripped contiguous lines, with an anchor of 16 characters, at least three lines of eight characters or more and 100 characters total, lowered to 45 for markup. It groups the original stylesheet, boot markup, library and game separately. It also looks for material symbols. The graph includes explicit relative imports and the registry-driven scene selector. Runtime injection, string dispatch, generated outputs and browser globals require manual tracing.
- Counts are screening evidence. Generic helpers can match by chance. Large adaptations can evade both scans. Non-code assets are listed by Git identity and reviewed selectively. This comparison does not establish independent authorship or redistribution permission. See the [third-party notices](../THIRD_PARTY_NOTICES.md#saltline) for attribution and licensing information.
