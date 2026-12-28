# D8 whole-body operator sprites

The [painted gallery](http://127.0.0.1:8773/?gallery=1) plays the available repaints. [All poses](http://127.0.0.1:8773/proof.html?skin=gi_7&item=kestrel_m4) shows every frame of a selected loadout from the front left as a 3D guide. Pick a frame to compare the installed sprite, guide and painting in the studio. The character remains a single sprite in game.

## Local review

Run `npm run studio:operators` for the studio and `npm run compare:operators:d` in a second terminal for the game. The existing Operator Inspector's **D8 Studio** link carries over the selected operator, loadout, clip, frame and direction. Run `npm run operators:d8:proof` to rebuild the contact sheets on another checkout. The tools use Node 22+, the project's npm dependencies, local Chrome and the WebP command-line tools.

| Review | What to check |
| --- | --- |
| [Eight-direction falls](http://127.0.0.1:8773/?skin=cold_front&item=unarmed&clip=death&dir=1&elevation=level&tick=4) | Switch operators while holding the last frame. Rotate through the foreshortened boots, back and crown. The feet and body should settle on the same plane. |
| [GI-7 walk](http://127.0.0.1:8773/?skin=gi_7&item=kestrel_m4&clip=walk&dir=2&elevation=level) | Compare hand contact and alternating footfalls against the guide. |
| [Shield walk](http://127.0.0.1:8773/?skin=sonder_9&item=ballistic_shield_falcon_50&clip=raisedWalk&dir=1&elevation=level) | Check that the shield stays on the left arm and hides the pistol when it should. |
| [Defusal kit](http://127.0.0.1:8773/?skin=c_squadron&item=defusal_kit&clip=objectiveStanding&dir=1&elevation=level) | Look at the two separate tools, their orientation and how the fingers close around each grip. |
| [Apex from above](http://127.0.0.1:8773/?skin=navtac&item=apex_338&clip=crouchWalk&dir=2&elevation=above) | Compare the barrel length and shoulder position during the weight transfer. |
| [Cold Front from below](http://127.0.0.1:8773/?skin=cold_front&item=moretti_twin_40&clip=crouchWalk&dir=0&elevation=bottom) | Rotate both pistols through a full turn. The vertical artwork stays right-handed. |

**Compare in game** opens the selected pose in a frozen match. Use F7 to switch between D8 and native artwork, F8 to play or pause, and +1 to step. The [live spectator](http://127.0.0.1:8772/?roster=1) and [first-person match](http://127.0.0.1:8772/play?roster=1) follow the game's real pose selection. A missing or loading painting uses the installed sprite. The studio labels pending 3D guides explicitly. A guide is never drawn in a match. The comparison leaves simulation, collision, damage, equipment and first-person art alone.

## Scope and first batch

The source of truth is [performanceFor](../tools/operators/clips.mjs) plus the installed roster. All eight combat operators support 34 held states and six additional shield pairs. NPCs and hostages have different performance sets. Each valid movement, stage, stance, raised state, companion and left-hand action keeps its actual timing. An 8-step walk has eight distinct drawings. A three-stage reload on that walk has 24 slots. A four-stage fall stays four stages and is shared across every weapon through the unarmed sheet.

For each of 63,848 distinct poses there are eight level, eight elevated and eight low cameras plus one top and one bottom view. The two vertical poses face up before rotation. This yields 1,660,048 unique paintings, grouped into 118,224 jobs. Identical recovery frames reference their matching gait pose. The gallery lists clips with only those recoveries separately. Pole rotation and the second output density never count as additional artworks.

The initial local set contains 784 paintings, including the previous 416 Cold Front crouch-walk paintings. The new batch covers 256 level fall frames across the roster plus seven 16-frame samples. Other elevations of the fall and most item-specific animations are pending. The Red Cell grenade throw remains a guide after the image service declined the sheet. The new paintings used the detailed installed costume references. Archived turnarounds were subsequently added for silhouette checks. AI-assisted drawings still vary slightly in straps, weapon details and foot contours between keys. Review at 1×, 2× and match distance before making any release decision.

## Make the next sheets

Generated files are local under `output/whole-operators/`. The studios and private artwork stay outside the release. Use `node tools/operators/references.mjs` to rebuild the buy-menu, first-person and current costume boards. With the preserved original roster, `node tools/operators/references.mjs --original-costumes` also extracts separate original turnaround boards. Keep reference files stable while their batches are in progress.

1. Run `npm run operators:d8 -- plan` to refresh `d8-roster/queue.tsv` and `summary.json`. The queue distinguishes pending guides, prepared guides, raw paintings, registered drafts, incomplete sheets and ready paintings.
2. In the studio, **Job sheet** gives the exact preparation command for a frame. For example, run `npm run operators:d8 -- prepare gi_7-kestrel_m4-run-level-1`. The shared rig solves both hands against the precise item geometry, then projects the entire body. The guide, camera, target bounds, key order, costume and item references and painting directions live in `d8-roster/sheets/<id>/`.
3. Paint the guide as a single figure per cell. Supply `guide.png` first, then the reference images in manifest order. Use `prompt.txt` with the selected painting tool. Preserve transparent margins, keep arms attached through folds, and respect the guide's near/far hands. Confirm the shield companion, suppressor, stock, magazines, tools and empty hand after release. A weapon hidden behind the body stays occluded. Save the completed grid as `paint.png`. Preparing a job makes no generation API request.
4. Run `npm run operators:d8 -- ingest --incoming` or `npm run operators:d8 -- ingest <id>`. This extracts intact silhouettes, registers them uniformly at both densities, and checks empty cells, detached objects, clipping, overlap and centroid drift. Inspect `d8-roster/drafts/<id>/review.png` against the guide and raw art. The overlap check measures 1× versus 2× consistency. It cannot certify weapon identity or motion quality.
5. Run `npm run operators:d8 -- preview <id>` for a reviewed batch. It rechecks the source and frame hashes and moves the entire draft into the local preview in one operation. Refresh the gallery and reload a match. To revise a sheet, preserve its current approved folder and source in a separate revision directory before preparing or registering it again. Nothing in this workflow installs production sprites.

### Parallel production

Use separate shards to split a filtered queue without assigning a sheet twice. Each invocation skips completed and already prepared jobs, with a default limit of 16 new sheets. The same command can resume after interruptions. The example prepares the first 32 outstanding level walk jobs on each of two lanes.

```sh
npm run operators:d8 -- batch --clip walk --elevation level --shard 1/2 --workers 3 --limit 32
npm run operators:d8 -- batch --clip walk --elevation level --shard 2/2 --workers 3 --limit 32
```

The same filters support `--skin` and `--item`. Keep batches small enough to review complete cycles. Prioritize one gameplay loop across all directions and the most visible equipment next. All 320 idle combinations have guide sheets at all five heights in this workspace. Other guides can be generated directly from the studio or prepared as sheets as needed.

### Validation and backup

- `npm run operators:d8:audit` checks reference mappings, atlas grids, aliases, hand and mesh transforms for every pose, and representative raster views. See `d8-roster/qa/coverage.json`.
- `npm run operators:d8:proof -- --resume` fills missing contact sheets. Omit `--resume` after modifying the rig. With the local servers running, `node tests/operator-d8-proof.cjs` decodes each contact-sheet tile and checks studio links. `node tests/operator-d8-studio.cjs` and `node tests/operator-roster.cjs` check studio and in-game behavior.
- `node tools/operators/d8/pack.mjs` writes and tests `d8-roster/d8-paintings.zip`. It contains both densities, a relative PNG index, source sheets for new paintings and their costume and item references. Extract into a clean `output/whole-operators/` directory. The prior Cold Front pilot is included as registered PNGs. Its earlier raw studies remain in the original project folders. The zip excludes the full guide cache, game code and unpainted jobs.
