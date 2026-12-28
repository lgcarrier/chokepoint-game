# Operator Inspector

Run `npm run inspector:operators` and open the [Operator Inspector](http://127.0.0.1:8768/operator-inspector.html). If the local server is already running with the new routes, use **Operators** from Animations, Sounds or Radio. The inspector reads the Vintage art from the local game build. Rebuild after changing source art. The release build excludes the inspector and its review data.

## A first review

1. Open the [frag grenade lineup](http://127.0.0.1:8768/operator-inspector.html?operator=red_cell&item=frag_grenade&action=idle&frame=1&direction=0&lineup=1). Compare the eight front views. Change the angle and step a frame to see whether a hidden item becomes visible. Select Red Cell to open that frame.
2. In **Views**, compare the expected item pictured in the header with the painted silhouette, grip, muzzle and support hand. Check both profiles before flagging a missing item. Occlusion from the rear and an empty hand after a throw can be intentional. For a first-person reference, follow **Animations**.
3. Change Idle to Prime and step through both hands. Use **Lineup** to check the same moment for the other operators. A missing matching pose or frame is labeled explicitly. The lineup URL retains the frame and direction.
4. Double-click a direction for **Detail**. Set **1× native** to judge the original pixels. Zoom and drag to inspect the fingers, wrist, shoulders and seams. **Crisp** removes smoothing during enlargement. The magnifier shows a 4× nearest-neighbor sample. Switch between light and dark backgrounds to spot halos.
5. **Flag** the selected direction and frame with an issue type or a note. **Pass** marks that view individually. **Pass & next** marks only the remaining unreviewed directions in the grid, preserves existing flags and advances through frames, poses and items for this operator.

## Reading the preview

The roster supplies eight combat operators, 34 held states including suppressed and unarmed variants, and a separate **Base poses** entry. The VIP, hostages and NPCs have their own base sheets. These are the current build’s eight horizontal camera directions. The experimental elevation artwork and a simulated jump sequence are outside this review.

- **Painted** means the roster has an item-specific sheet. The label says nothing about whether the painting shows the correct item.
- **Separate prop** means a neutral operator and a pickup sprite are drawn together. The inspector approximates the game's prop position and draw order. Check questionable occlusion in a match.
- **Full body** and **Upper body + legs** describe the selected frame. Compare **Walk · original** with **Walk**, **Run** and **Crouch walk** to isolate problems in the painted sheet or in the assembled movement. The loops can have different lengths. **Game height** previews the vertical adjustment on applicable poses.
- Pixel dimensions describe the actor crop before display scaling. Hover over the footer for file paths and cell coordinates. The PNG button saves the selected unscaled sprite in a transparent cell. The chain button copies a local frame link.

The inspector uses the game’s atlas and movement compositor. Playback loops at the clip rate. In a match, distance, stance, action timing, scene lighting and separate world objects such as the planted charge can change what appears on screen.

## Review data

**Reviews** stores decisions in this browser for the current origin. Open any record to return to its operator, item, action, frame and direction. **Export JSON** saves all records and includes local links for flags. **Import JSON** adds missing reviews and lets an incoming flag replace a pass. Existing flags and notes win conflicts. Recheck affected frames after changing art, since decisions stay attached to their frame coordinates.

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

With the local server running, use `npm run test:inspector:operators` for the browser workflow. Append `-- --all` to render every available frame and direction and check for blank previews. Add `--captures` to save screenshots in `output/playwright/operator-inspector/`. These checks leave visual judgments about weapon identity, hand placement and sharpness to the reviewer.
