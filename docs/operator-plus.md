# Cold Front and GI-7 operator trials

The regular game now uses [C++++ for all eight operators](operator-art.md). The paired tools below preserve the original Cold Front and GI-7 studies. Use the [installed lineup](http://127.0.0.1:8768/operator-inspector.html?operator=navtac&item=kestrel_m4&action=run&direction=1&lineup=1&play=1) to compare all uniforms at the same point in the stride.

## C+++ and C++++ in motion

Start with the [Cold Front crouch walk](http://127.0.0.1:8774/operator-inspector.html?motion=1&operator=cold_front&item=moretti_twin_40&action=crouchWalk&direction=1) or the [GI-7 run](http://127.0.0.1:8774/operator-inspector.html?motion=1&operator=gi_7&item=kestrel_m4_suppressed&action=run&direction=2). C+++ is on the left. C++++ is on the right. In the inspector, pause with **Space** and step with the arrows. **Compare in game** opens the same frame in Frimas. In the [split game view](http://127.0.0.1:8774/?motion=1&operator=gi_7&item=kestrel_m4_suppressed&clip=run&dir=2), use **F8** to play or pause and **½×** to slow both sides. For ordinary match movement, [spectate GI-7](http://127.0.0.1:8774/match?art=cpppp&operator=gi_7) or [play with the new animations](http://127.0.0.1:8774/play?art=cpppp).

[C++++](../tools/operators/motion-art.mjs) keeps the C+++ uniforms, shoulders, weapon grips and frame timing. Watch the boot pivot over the toe during a walk, the moment both boots lift during a run, and the knee bend on landing. Hip movement leads the chest and free arms. Breathing lifts the shoulders while both feet stay planted. Weapon handling and hit reactions follow the stride. Objective poses and falls are shared. Match physics and hitboxes are unchanged.

Prepare both C+++ sets below first. Generate the local trial in `output/whole-operators/cpppp/roster/` and audit it against C+++.

```sh
npm run operators:cpppp
npm run operators:cpppp -- --skin=gi_7
npm run audit:operators:cpppp
npm run audit:operators:cpppp -- --skin=gi_7
npm run compare:operators:plus
```

With the server running, use `npm run test:operators:motion` in another terminal. The motion pages index only the base tiles they reuse, so each page still uses 16-bit references. The 40 MiB cache target allows one oversized page. The largest C++++ supplement decodes to 49 MiB for Cold Front with the SAW-249. Measure single-version matches before expanding the trial.

## C++ and C+++ side by side

Open [Cold Front in the inspector](http://127.0.0.1:8774/operator-inspector.html?anatomy=1&operator=cold_front&item=unarmed&action=idle&direction=0) or [GI-7 in the inspector](http://127.0.0.1:8774/operator-inspector.html?anatomy=1&operator=gi_7&item=unarmed&action=idle&direction=0). Select **Compare in game** to bring the current pose into Frimas. The [front view](http://127.0.0.1:8774/?anatomy=1&operator=cold_front&dir=0&frame=1) shows the shoulder shape. The [SAW-249 side view](http://127.0.0.1:8774/?anatomy=1&operator=gi_7&item=arden_saw249&clip=crouchWalk&dir=2&frame=2) shows the support elbow.

C++ is on the left and C+++ on the right. Both cameras follow the same position at the same game tick. **F8** toggles playback, **+ 1** steps, and **½×** slows both sides. **F7** switches between individual versions. Select **Compare** to see both again. For ordinary bot movement, open [the C+++ spectator](http://127.0.0.1:8774/match?art=cppp&operator=gi_7) or [play a match](http://127.0.0.1:8774/play?art=cppp). Those matches load one version for both pilot operators. All other characters keep their installed sheets.

GI-7 uses the C++ pose and boot treatment with its own tactical gloves, knee guards and pack. [C+++](../tools/operators/anatomy.mjs) raises the shoulder sockets, shapes the upper sleeve per uniform and lets the neck follow the chest. The support shoulder comes forward with a long gun. If necessary, the weapon slides back along its axis with both hands to preserve elbow flexion. The gait, timing, foot contacts and painted landings remain shared.

The local trial requires the original base manifests for both uniforms in `output/whole-operators/original/roster/`, their base WebPs, Node dependencies and libwebp tools. With Cold Front C+ prepared as below, skip any existing validated C++ bakes and generate the missing sets.

```sh
npm run operators:cpp
npm run operators:cpp -- --skin=gi_7
npm run operators:cppp
npm run operators:cppp -- --skin=gi_7
npm run audit:operators:cppp
npm run audit:operators:cppp -- --skin=gi_7
npm run compare:operators:plus
```

Only complete pairs appear after a reload. The bakes stay under `output/whole-operators/cpp/roster/` and `output/whole-operators/cppp/roster/`. Run `npm run test:operators:anatomy` in a second terminal with all 40 pairs per operator. The split view renders two cameras and loads both sets of selected sprites, so use the single-version match for performance measurements.

## Cold Front C, C+ and D8

Open the [same-camera comparison](http://127.0.0.1:8774/?dir=1), [live spectator](http://127.0.0.1:8774/match) or [first-person match](http://127.0.0.1:8774/play) on the development machine. All three run Frimas 5v5 with seed 18. The normal game and the other seven operators keep their installed artwork.

## Prepare locally

Use the project's Node dependencies and libwebp command-line tools. The original Cold Front manifest in `output/whole-operators/original/roster/` and its original base WebP supply the two whole-body landing frames. Keep the local [C preview](operator-art.md#tailored-preview) and [D8 paintings](operator-d8.md) for the baselines. Rebuilding the game does not generate them.

```sh
node tools/operators/batch.mjs --tailored cold_front
npm run operators:plus
npm run audit:operators:plus
npm run compare:operators:plus
```

Skip the C and C+ preparation commands if the validated sheets already exist in `output/whole-operators/c/roster/` and `output/whole-operators/plus/roster/`. To iterate on the two reference weapons, append `-- moretti_twin_40 kestrel_m4_suppressed` to the C+ bake and audit commands. Reload the page after a bake. The server binds to localhost on port 8774. The trial scripts and generated files stay outside the static release.

## Compare the same animation

- **F7** cycles the available versions. **F8** holds the pose. Use **+ 1** to step or **½×** to slow the animation. Drag to orbit and scroll to zoom. Camera and simulation tick stay fixed when switching versions.
- The [Moretti Twin .40](http://127.0.0.1:8774/?dir=1) and [suppressed Kestrel M4](http://127.0.0.1:8774/?dir=1&item=kestrel_m4_suppressed) support all three versions for the eight-frame level crouch walk. Try the [fall](http://127.0.0.1:8774/?clip=death&dir=1) for the shared unarmed ending. A disabled version has no matching artwork.
- C and C+ cover all 40 Cold Front loadouts and eight horizontal directions. C+ adds [top](http://127.0.0.1:8774/?elevation=top) and [bottom](http://127.0.0.1:8774/?elevation=bottom) views. The two vertical drawings per pose rotate continuously with heading. Forced underside inspection lifts the preview above the street. The match actor and collision volumes stay in place.
- D8 uses the two painted crouch walks, including the intermediate ±45° views, and the painted level fall. Default density is 1×. Add `detail=1` to view the 2× reference.
- For real movement, [watch C](http://127.0.0.1:8774/match?art=c), [watch C+](http://127.0.0.1:8774/match?art=plus) or [watch D8](http://127.0.0.1:8774/match?art=d8). Live C and D8 use installed art when a drawing is unavailable. The D8 overlay reports coverage. C+ loads vertical art at steep angles. The spectator starts on Cold Front and can change target.

## C++ boot comparison

Start with the [side walk](http://127.0.0.1:8774/?boots=1&dir=2), [run](http://127.0.0.1:8774/?boots=1&clip=run&dir=2) or [rear crouch walk](http://127.0.0.1:8774/?boots=1&clip=crouchWalk&dir=4). Press **F8** to pause as the back heel rises, **F7** to flip between C+ and C++, and **+ 1** to advance both by one pose. In the full comparison, selecting C++ also pairs it with C+ until you select C or D8. The live [spectator](http://127.0.0.1:8774/match?art=cpp) and [first-person](http://127.0.0.1:8774/play?art=cpp) links select C++ for Cold Front.

The C++ bake brings the trouser cuff down over the top of each boot. It recesses the upper leather as the heel rotates and leaves the toe, sole and crossing feet at their normal depth. Each pose still renders as one sprite. The gait, hitboxes and fall are shared with C+.

After preparing C+ above, run `npm run operators:cpp` and `npm run audit:operators:cpp`. The C++ files live in `output/whole-operators/cpp/roster/`. The audit compares timing, equipment anchors and the lower silhouette edge of every level frame with C+. Reload the comparison after baking. With the server running, `npm run test:operators:plus -- --cpp` also checks the paired controls, angles, live spectator and player view.

## How C+ works

Cold Front uses C's gait and landing poses, with a forward hood, altered shoulder and elbow reach, cloth compression, glove contact, jacket and boot changes. The bake resolves the entire 3D pose and draws each view as a single character. The engine still sees an animated sprite.

The essential sheet holds all movement, firing and stationary actions. Moving and airborne hit and reload cells initially reference a matching stationary stance and action stage. A second page supplies the missing unique tiles. In live play the first shot, hit or reload starts a background request for that item's second page. A character who takes a hit before the page arrives can briefly lose the stride during the reaction. The controlled study requests the page only on selecting a moving or airborne hit or reload. The decoded supplementary images share a 40 MiB budget. This limit excludes the base sheets, the vertical views, JavaScript objects and the game. The audit verifies tile addresses, fallback stages and decoded silhouette connectivity.

## Measure

With the comparison server running, close other graphics-heavy tasks and run the checks sequentially.

```sh
npm run test:operators:plus
npm run benchmark:operators:plus
npm run benchmark:operators:live
```

The tests use local Chrome through Playwright. The memory sampler uses macOS `ps` with process IDs reported by that dedicated browser. Output goes to `output/playwright/operator-plus/`.

- `benchmark.md` and `benchmark.json` cover three cold and three warm navigations per version. The game pauses at tick 370 while one Cold Front loops in the real scene. Each trial loads only its selected comparison art. The harness verifies the mesh source, all eight ticks, camera, quality and HTTP cache state. The active source atlas describes the selected loadout, while browser process RSS includes the surrounding game and can double count shared pages.
- `live.md` and `live.json` sample C and C+ during the first eight seconds of active bot movement after each round's preparation. D8 lacks the routine movement and equipment artwork needed for this comparison. Inspect each run's gear and focus coverage before comparing medians.
- These are local trials on one machine. The browser's refresh cap can hide differences in GPU headroom. Local response times do not establish wide-area download time or mobile performance.
