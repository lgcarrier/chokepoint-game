# First-Person Animation Inspector

Run `npm run inspector` from the game directory. Open [the local inspector](http://127.0.0.1:8768/inspector.html). If `npm start` is already running with the latest build, use that link directly. Rebuild with `npm run build` after editing game code or artwork, then reload. The local server reads the inspector controls from source and game assets from `dist/`.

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

The inspector reads the roster and the same view keys and manifests as the game. It includes 24 firearms per operator, knife, grenades, seven shield pairings, practice and team C4, available defuse variants and scope levels. The alternate Spec-Ops defuse sheet is labeled separately. The VIP has no defuse sheet. Worn armor has no hand animation. Selecting the defusal kit opens a kit animation where one exists. NVG toggles the night vision overlay. Empty grenade hands after release are intentional. World pickups and airborne projectiles are outside this first-person catalog.

Both the inspector and the local player's [gear controller](../engine/sprites/gear.js) use [the first-person renderer](../engine/sprites/gear-renderer.js) for projection, anchor offsets, barrel alignment, dual weapons, sprite layers and objective displays. The inspector samples clips directly, at their authored durations where available, with fixed aim phases, a representative objective timer and neutral lighting. It uses a stationary camera without scene-dependent impacts, movement bob or live controller interruptions. Check those interactions separately in Proving Grounds. Network spectator framing has its own renderer.

## Verification

Run `npm test` for catalog coverage against the on-disk sheets, silhouette detection and review storage. With the local server running and Chrome and Playwright installed, run the following commands.

- `npm run test:inspector` checks the controls and compares two full-size silhouettes with the actual player pressing **T** in Proving Grounds. Screenshots go to `output/playwright/inspector/`.
- `npm run test:inspector:all` loads each view and draws all frames at 384 × 216. This catches missing assets, invalid frames and unexpected fully transparent animations. It does not evaluate artistic quality or certify that every frame is free of clipping.
