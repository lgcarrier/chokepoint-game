# First-Person Animation Inspector

Run `npm run inspector` from the game directory. Open [the local inspector](http://127.0.0.1:8768/inspector.html). If `npm start` is already running with the latest build, use that link directly. Rebuild with `npm run build` after editing game code or artwork, then reload. The local server reads the inspector controls from source and game assets from `dist/`.

## Compare a local art bake

The mode selector keeps the current operator, item, animation, frame, aspect ratio, background and overlays. Start with [the Covert suppressor comparison on frame 2](http://127.0.0.1:8768/inspector.html?mode=comparison&operator=c_squadron&item=rh_45_covert&action=attach&frame=2&guides=1).

| Mode | What you see | Review checklist |
| --- | --- | --- |
| **Production** | The game build in `dist/`. This default works without an art checkout. | Existing game reviews |
| **Candidate** | The latest local art bake at full preview size, with its own animation timing. | Current bake |
| **Comparison** | Production on the left and candidate on the right, or stacked when that gives the images more space. | Current bake |

Both panes use the game renderer. Play, scrub, step, change speed or switch operators to update them together. Comparison uses the candidate clock and normally matches frames by index. A timing difference appears under the item selector. Inspect each mode separately if a clip is missing or the frame counts differ outside the objective comparisons below.

All nine operators use painted C4 planting views. Practice mode is available to everyone and match planting is restricted to MRC. Bake `--item c4` to compare all nine views. To compare against the original art, bake `--original --item c4 --item practice`. For OPS and VIP the shared practice drawing has one idle frame and 20 planting frames. Comparison matches these by elapsed time to the six idle frames and 17 planting frames in the game. Use Production to see the draw, both cancellations and hand release missing from the shared drawing.

All nine operators can defuse in Proving Grounds. Only OPS can defuse in a match. Inspect [the pliers closing](http://127.0.0.1:8768/inspector.html?operator=red_cell&item=defuse&action=kit_full&frame=7) or [the VIP without a kit](http://127.0.0.1:8768/inspector.html?operator=vip&item=defuse&action=nokit_full&frame=11). Both the five-second kit action and the ten-second manual action have separate cancellation and finish clips.

Bake `--item defuse-c4` for the current views. To compare the original views, bake `--original --item defuse-c4 --item defuse`. Comparison matches the original OPS and MRC actions by elapsed time when their timings differ. Original MRC sheets appear once under Defuse C4. The VIP has no original defuse sheet.

**Guides** marks potential cuts independently in each pane. The warning button shows flagged frame counts for each source and jumps to the next suspect frame on either side. The filmstrip shows candidate thumbnails. Hover over a flagged thumbnail to see which source triggered it. The pin tool remains available in the two single-view modes.

### Load a new candidate

1. Keep the private `chokepoint-game-art` checkout beside `chokepoint-game`. For a different location, start the inspector with `CHOKEPOINT_ART_ROOT="/path/to/chokepoint-game-art" npm run inspector`. Use the repository root.
2. Run the offline bake in the art checkout. For example, to review the Covert and both tactical shield variants together, use the following command there.

   ```sh
   .venv/bin/python tools/fpv.py bake --jobs 3 \
     --item rh_45_covert \
     --item ballistic_shield_rh_45_covert \
     --item ballistic_shield_rh_45_covert_suppressed
   ```

3. Wait for the bake to finish. A deliberate change will differ from the pinned release and the baker will exit with a difference report. The inspector accepts changed outputs. It excludes failed jobs and items omitted from the latest `build/bake/report.json`, even if their earlier files remain on disk.
4. Choose **Candidate** or **Comparison** and click **Reload candidate** after each new bake. The short build identifier and view count appear under the item selector. If the selected item is unavailable, choose an included item or bake it again. To restore full coverage, run the bake without `--item`.

The local server reads only recognized first-person files from `build/bake/assets/vintage/`. It never promotes a candidate into the game. The private sources, report and inspector stay out of the static release. A copied frame link includes the viewing mode and resolves against the recipient's current local bake. It contains no artwork or checkout path.

Candidate and Comparison share one checklist per bake revision. A new report starts a fresh review, even when the artwork looks identical. Export the current checklist before rebaking if you want a portable record. Imports must match the selected build.

## Find a cut

1. Open [C-Squadron with the R&H .45 Covert, attachment frame 2](http://127.0.0.1:8768/inspector.html?operator=c_squadron&item=rh_45_covert&action=attach&frame=2&ratio=16:9&guides=1). At 1920 × 1080 the left sleeve ends abruptly at x = 514.
2. Select a contrasting solid background. The multicolor swatch opens the custom color picker. Playback uses the same viewport throughout the clip. The dark gutters around it are outside the game screen.
3. Use **Guides** to see the HUD rectangle in purple, the trimmed sprite bounds in teal, a center mark and possible straight cuts in orange. **Possible cut** cycles through marked frames. The scan uses the transparent layer before overlays or background color, so changing colors leaves the results unchanged.
4. Pin a frame with **B**. Choose another uniform to compare it at the same frame when available. You can also change the weapon, animation or aspect ratio. The frozen reference keeps its original color, overlays and aspect ratio. Press **B** again to remove it.
5. Use **Flag defect** to save a note, the current frame and aspect ratio. Mark the clip **Pass** when satisfied. Click its review status to edit or clear a decision. The inspector never marks a clip as passed automatically.

A long, sharp horizontal or vertical edge on the outer silhouette may be intentional, especially on shields. Short, diagonal, soft or partly hidden cuts can go undetected. Check the animation by eye at normal speed and in slow motion.

## Review a batch

**Checklist** searches across operators, items, action names, identifiers and notes. Filter by status, then select an entry to open it. **Next unreviewed** walks the whole catalog and wraps around. Each operator, item variant and action has one review. A new decision replaces the previous decision for that combination. The review is shared across aspect ratios.

Reviews stay in this browser profile for this address and port. **Export JSON** saves a backup. **Import** merges a backup, replacing matching entries after validation. The link button copies the current pose and display options without including notes or a pinned reference. A recipient needs the same local build.

| Key | Action |
| --- | --- |
| Space | Play or pause |
| ← / → | Previous or next frame |
| ↑ / ↓ | Previous or next animation |
| L | Loop |
| B | Pin or unpin the current frame |
| G | Show or hide guides |
| F | Focus the preview |
| P / D | Pass or flag a defect |
| N | Next unreviewed animation |
| ? | Keyboard shortcuts |

## Coverage and rendering

The weapon selector uses the same [buy-menu artwork](../assets/hud/items/buy_atlas.png) as the [sound inspector](sound-inspector.md). Suppressed clips and suppressor attachment or removal show the fitted suppressor. Shield combinations use the shield icon, and defusing uses the kit icon. The preview and filmstrip still show the actual first-person frames.

The inspector reads the roster and the same view keys and manifests as the game. It includes 24 firearms per operator, knife, grenades, seven shield pairings, practice and team C4, available defuse variants and scope levels. Production also lists the eight earlier OPS and MRC defuse sheets under Defuse C4 (alternate). Worn armor has no hand animation. Selecting the defusal kit opens the full kit animation. NVG toggles the night vision overlay. Empty grenade hands after release are intentional. World pickups and airborne projectiles are outside this first-person catalog.

Both the inspector and the local player's [gear controller](../engine/sprites/gear.js) use [the first-person renderer](../engine/sprites/gear-renderer.js) for projection, anchor offsets, barrel alignment, dual weapons, sprite layers and objective displays. The inspector samples clips directly, at their authored durations where available, with fixed aim phases, a representative objective timer and neutral lighting. It uses a stationary camera without scene-dependent impacts, movement bob or live controller interruptions. Check those interactions separately in Proving Grounds. Network spectator framing has its own renderer.

## Verification

Run `npm test` for catalog coverage against the on-disk sheets, silhouette detection and review storage. With the local server running and Chrome and Playwright installed, run the following commands.

- `npm run test:inspector` checks the controls and compares two full-size silhouettes with the actual player pressing **T** in Proving Grounds. Screenshots go to `output/playwright/inspector/`.
- `npm run test:inspector:all` loads each view and draws all frames at 384 × 216. This catches missing assets, invalid frames and unexpected fully transparent animations. It does not evaluate artistic quality or certify that every frame is free of clipping.
- `npm run test:inspector:all -- --candidate` runs the same coverage check against a complete local bake.
- `npm run test:inspector:candidate` tests source switching, synchronized playback, reloads, special layers and recovery from a missing checkout. Run this against the matching Phase 1 bake. The test simulates a changed pose in the browser without editing either checkout.
