# Operator Inspector

The [Cold Front trial](operator-plus.md) compares C, C+ and D8 in the same Frimas scene. Start `npm run compare:operators:plus` and open **Cold Front Pilot → C / C+ / D8 in game** for the selected weapon and direction.

For whole-body repaints, see the [D8 production guide](operator-d8.md). Run `npm run studio:operators` and choose **D8 Studio** in the operator header to open the same frame. The [painted gallery](http://127.0.0.1:8773/?gallery=1) groups available paintings by operator and action.

Run `npm run inspector:operators` and open the [Operator Inspector](http://127.0.0.1:8768/operator-inspector.html). If the local server is already running with the new routes, use **Operators** from Animations, Sounds or Radio. The inspector reads the Vintage art from the local game build. Rebuild after changing source art. The release build excludes the inspector and its review data.

## Inspect the installed C++++ roster

Open the [eight-operator run](http://127.0.0.1:8768/operator-inspector.html?operator=navtac&item=kestrel_m4&action=run&frame=3&direction=1&lineup=1&play=1). Every operator holds the same item at the same instant. Use **Space** to pause and **←** or **→** to step, then choose a character to inspect the pose from all eight directions. **Lineup** opens paused by default. A link with `play=1` starts playback automatically unless reduced motion is enabled.

The **Level**, **Top** and **Bottom** selector keeps the current item, clip, heading and frame. **Lineup** carries that elevation back to all eight uniforms. Try the [overhead crouch walk](http://127.0.0.1:8768/operator-inspector.html?operator=red_cell&item=moretti_twin_40&action=crouchWalk&direction=3&frame=4&elevation=top&lineup=1) and the [jump from below](http://127.0.0.1:8768/operator-inspector.html?operator=jackal_crew&item=kestrel_m4&action=jump&direction=2&frame=2&elevation=bottom).

The inspector waits for the extra motion artwork before showing a moving hit or reload. Hover over the footer for the source files. A moving reload at eye level uses tiles from the ordinary and `.motion.webp` sheets. The vertical sheets already include the whole animation. The separate comparison dialogs below still use the original two study operators.

## Compare C+++ and C++++ animation

Select **C++++ Motion** for [Cold Front](http://127.0.0.1:8768/operator-inspector.html?motion=1&operator=cold_front) or [GI-7](http://127.0.0.1:8768/operator-inspector.html?motion=1&operator=gi_7). The left panel shows C+++ and the right shows C++++. The walk links start playback in sync unless reduced motion is enabled. Add `&frame=1` to open paused. Both versions share the same scale, ground line and playback speed.

Use **0.5×** to inspect foot contact during a [side view run](http://127.0.0.1:8768/operator-inspector.html?motion=1&operator=gi_7&item=kestrel_m4_suppressed&action=run&direction=2). Pause with **Space**, then use **←** and **→** to check a [crouch walk](http://127.0.0.1:8768/operator-inspector.html?motion=1&operator=cold_front&item=moretti_twin_40&action=crouchWalk&direction=1&frame=3). Switch between **Anatomy** and **Motion** in the dialog to keep the same pose. **Compare in game** brings the selected operator, equipment, frame and angle into Frimas on the local [comparison server](operator-plus.md).

## Compare C++ and C+++ anatomy

Choose [Cold Front](http://127.0.0.1:8768/operator-inspector.html?anatomy=1&operator=cold_front&item=unarmed) or [GI-7](http://127.0.0.1:8768/operator-inspector.html?anatomy=1&operator=gi_7&item=unarmed) and open **C+++ Anatomy**. Both sides use the same frame, camera direction, zoom and ground line. The dialog lists loadouts with both versions baked locally. See the [local trial guide](operator-plus.md) for preparation.

Use **Space** for playback, **←** and **→** to step, or **1–8** to change direction. Switch elevation to inspect top and bottom views. Drag to pan both sprites and double-click to recenter them. The chain button copies the selected frame. **Compare in game** opens the same pose on the separate `npm run compare:operators:plus` server at port 8774. Closing the comparison restores your inspector selection and leaves review flags unchanged.

## Compare the sprites in a match

Run `npm run compare:operators` on the machine with the pre-upgrade backup at `output/whole-operators/original/`. Open the [spectator comparison](http://127.0.0.1:8769/) or [play in first person](http://127.0.0.1:8769/play) and choose Deploy. The separate local server keeps the archive and test controls out of the release.

The spectator link freezes a 5v5 Frontenac match at the opening move with Cold Front selected. **A** shows the original sprites and **B** shows the whole-body sprites. Click either button or press **F7** to switch while moving or frozen. **F8** freezes or resumes play. The backtick key and Shift + backtick also work. **+ 1** advances one 60 Hz simulation step. Drag to orbit, scroll to zoom, press Space for the next operator or H for the spectator HUD.

Both sets of sprites follow one simulation. The camera, first-person weapon, map and gameplay stay the same during a switch. This mode keeps both sets in memory and updates both every tick, so measure performance in the regular game. To verify the comparison on a running server, use `node tests/operator-ab.cjs`.

### Compare C in a match

Run `npm run compare:operators:c` with the same original backup and the [C preview sheets](operator-art.md#tailored-preview). Open [Fall](http://127.0.0.1:8770/?pose=death), [Crouch walk](http://127.0.0.1:8770/?pose=crouchWalk), [Run](http://127.0.0.1:8770/?pose=run) or [first-person play](http://127.0.0.1:8770/play). **F7** compares **B Whole body** with **C Tailored**. To compare the original instead, open [A and C](http://127.0.0.1:8770/?baseline=a&pose=death).

In third person, pick a movement and gear to preview on the selected operator while the round stays frozen. The fall uses empty hands and holds the landing before looping. **+ 1** pauses the loop and advances one sprite frame. Change movement to restart playback. **Match pose** returns to the real match frame. **F8** clears the preview and resumes play. These previews leave equipment, health and hit detection alone.

Missing C sheets use B. **C Using B** identifies a fallback on the selected operator. In first person, a count shows how many actors are using B. Run `node tests/operator-c.cjs` against the running server to check playback, swaps and returning to play.

### Compare D in a frozen scene

Run `npm run compare:operators:d` with the original backup, the two Cold Front C loadouts and the local D study under `output/whole-operators/d/`. The [side-by-side studio](http://127.0.0.1:8772/studio.html) compares A, B or C with the projected 3D guide and each full-body repaint. The same page works offline as `output/whole-operators/d/index.html`.

In Frontenac, try the [Moretti Twin .40](http://127.0.0.1:8772/), the [suppressed Kestrel M4 at 2× detail](http://127.0.0.1:8772/?item=kestrel_m4_suppressed&detail=1) or the [original A comparison](http://127.0.0.1:8772/?baseline=a). **F7** swaps the art and **F8** pauses or restarts the crouch walk. **+ 1** advances one painted key. Drag to orbit and scroll to zoom. The scene stays frozen. The selector changes only the painting on Cold Front.

D uses four whole paintings per angle and weapon. Each painting lasts two game frames. The 2× option samples the source paintings at twice the pixel density with the same ground anchor and world size. Run `node tests/operator-d.cjs` and `node tests/operator-d.cjs --detail` against the server to verify both sets of 64 frames.

### Compare four and eight frames in D

With the same server and the local study in `output/whole-operators/d8/`, open [Moretti Twin .40](http://127.0.0.1:8772/?baseline=d4&detail=1) or [suppressed Kestrel M4](http://127.0.0.1:8772/?baseline=d4&detail=1&item=kestrel_m4_suppressed). The preview starts on D8. Drag to orbit Cold Front and scroll to zoom. **F7** switches between D4 and D8 at the same point in the stride. **F8** pauses playback. Use **+ 1** to advance one tick or **½×** to watch in slow motion.

At full speed both loops last 0.8 seconds. D4 holds each original painting for two ticks. D8 uses the same paintings on ticks 1, 3, 5 and 7 and adds a whole-body painting on 2, 4, 6 and 8. Pause on an even tick to see the difference. The [side-by-side viewer](http://127.0.0.1:8772/stride.html) also works offline as `output/whole-operators/d8/index.html`. Run `node tests/operator-d8.cjs` to check both densities, every weapon, view and tick against the PNGs.

### Inspect Cold Front from above and below

Use [Auto](http://127.0.0.1:8772/?baseline=d4&detail=1&elevation=auto) to change paintings by dragging vertically. The 2× comparison opens in Auto. The standard density opens at Level. Pick [Top](http://127.0.0.1:8772/?baseline=d4&detail=1&elevation=top), [Above](http://127.0.0.1:8772/?baseline=d4&detail=1&elevation=above), [Below](http://127.0.0.1:8772/?baseline=d4&detail=1&elevation=below) or [Bottom](http://127.0.0.1:8772/?baseline=d4&detail=1&elevation=bottom) to hold a particular view. Drag horizontally to rotate. The lower angles raise the preview and aim the camera up so the street stays below the lens. The player in the simulation stays on the ground.

The local `output/whole-operators/elevations/` folder supplies 288 additional paintings at each density. Views at ±45° have eight directions. The vertical views each rotate a complete drawing per weapon and tick about the torso. Run `node tests/operator-elevations.cjs` against the same server to verify these images, the camera and automatic transitions.

## A first review

1. Open the [frag grenade lineup](http://127.0.0.1:8768/operator-inspector.html?operator=red_cell&item=frag_grenade&action=idle&frame=1&direction=0&lineup=1). Compare the eight front views. Change the angle and step a frame to see whether a hidden item becomes visible. Select Red Cell to open that frame.
2. In **Views**, compare the expected item pictured in the header with the painted silhouette, grip, muzzle and support hand. Check both profiles before flagging a missing item. Occlusion from the rear and an empty hand after a throw can be intentional. For a first-person reference, follow **Animations**.
3. Change Idle to Prime and step through both hands. Use **Lineup** to check the same moment for the other operators. A missing matching pose or frame is labeled explicitly. The lineup URL retains the frame and direction.
4. Double-click a direction for **Detail**. Set **1× native** to judge the original pixels. Zoom and drag to inspect the fingers, wrist, shoulders and seams. **Crisp** removes smoothing during enlargement. The magnifier shows a 4× nearest-neighbor sample. Switch between light and dark backgrounds to spot halos.
5. **Flag** the selected direction and frame with an issue type or a note. **Pass** marks that view individually. **Pass & next** marks only the remaining unreviewed directions in the grid, preserves existing flags and advances through frames, poses and items for this operator.

## Reading the preview

The roster supplies eight combat operators, 34 held states including suppressed and unarmed variants, and a separate **Base poses** entry. Six additional shield pairings bring the total to 40 held choices per operator. The eight level directions use individual drawings. Each vertical camera rotates one drawing per frame through the same eight headings as in the game. Review counts include all 24 displayed views per pose. The VIP, hostages and NPCs retain their own level sheets.

- **Full body** in the operator header identifies the new sheets. Each frame includes the entire pose at its authored height. Check the eight steps of **Walk**, **Run** and **Crouch walk** as well as **Jump** and **Crouch jump**. The game controls airborne height separately.
- For actions combined with movement, the footer shows the action stage and step. For example, **Walk reload** frames 1–8 show the first reload stage through a full stride. Frame 9 starts the second stage at step 1. Compare frames eight apart to hold the stride constant while checking the hands. Airborne actions have four steps per stage. **Jump reload** starts its second stage at frame 5.
- **Shield pairs** shows the standard Kron P28 and six other choices. The buy reference combines both items. Select **Raised** or a raised movement pose to check shield coverage. **Animations** opens the matching first-person pair. The shield and its companion share one review entry per angle and frame.
- Older builds can show **Painted** for item-specific art or **Separate prop** for a neutral operator with a pickup drawn over the hands. The footer distinguishes **Full body** from **Upper body + legs**. Compare **Walk · original** with **Walk** to inspect the original sheet and the assembled movement. **Game height** previews the vertical adjustment on applicable legacy poses.
- Pixel dimensions describe the actor crop before display scaling. Hover over the footer for file paths and cell coordinates. The PNG button saves the selected unscaled sprite in a transparent cell. The chain button copies a local frame link.

The inspector uses the game’s atlas loader. Playback loops through every frame in sheet order at the clip rate. In a match, distance, stance, action timing, scene lighting and separate world objects such as the planted charge can change what appears on screen.

## Cold Front pilot

Select **Cold Front Pilot** or open the [Moretti Twin .40](http://127.0.0.1:8768/operator-inspector.html?pilot=1&operator=cold_front&item=moretti_twin_40&action=crouchWalk&frame=1&direction=1) or [suppressed Kestrel M4](http://127.0.0.1:8768/operator-inspector.html?pilot=1&operator=cold_front&item=kestrel_m4_suppressed&action=crouchWalk&frame=5&direction=1) comparison. The buy-menu thumbnail links to the matching first-person idle view.

**Original** on the left preserves the pre-upgrade crouch walk captured at game height. **Pilot** on the right shows the first whole-body experiment. Both panes use fixed snapshots so the comparison stays the same when the game art changes. The four paired keys sample frames 1, 3, 5 and 7 at half the original frame rate to preserve the loop duration. Both panes share a foot line, zoom and pan. Press Space to play, use the arrow keys to step, or select 1–3 for front, front left and left. Double-click to recenter. The link button copies the paused pair.

The local server exposes 24 pairs of PNGs under `operator-pilot/`, with the original frames in `original/`. Each filename gives the zero-based direction and one-based game frame. The game build excludes this folder. The comparison is read-only and keeps existing reviews separate.

## Review data

**Reviews** stores decisions in this browser for the current origin and art revision. Open any record to return to its operator, item, action, frame and direction. **Export JSON** saves all records for the current revision and includes local links for flags. **Import JSON** accepts only files for that revision. It adds missing reviews and lets an incoming flag replace a pass. Existing flags and notes win conflicts.

The installed C++++ revision (`whole-v2`) starts a fresh checklist. Level, top and bottom views retain separate flags. The inspector leaves pre-upgrade decisions under `chokepoint.operator-inspector.v1` and the first whole-body checklist under `chokepoint.operator-inspector.v1.whole-v1`. If those records are present, **Export original reviews** and **Export whole-v1 reviews** save them separately. Each versioned roster appends its `artRevision` to the storage key and JSON format. Within a revision, recheck affected frames after editing art because reviews stay attached to their frame coordinates.

| Keys | Action |
| --- | --- |
| Space, ←, → | Play or pause, step backward or forward |
| 1–8, C | Select a direction, open Lineup |
| Enter, G | Open Detail, return to Views |
| J / K, [ / ] | Change item, change pose |
| M, P | Toggle magnifier, toggle Crisp |
| F, A, Shift+A | Flag, pass, pass remaining directions and advance |
| ? | Open keyboard shortcuts |

## Verification

With the local server running, use `npm run test:inspector:operators` for the browser workflow. Append `-- --all` to render every authored frame across the eight level directions and both vertical cameras and check for blank previews. Add `--captures` to save screenshots in `output/playwright/operator-inspector/`. These checks leave visual judgments about weapon identity, hand placement and sharpness to the reviewer.
