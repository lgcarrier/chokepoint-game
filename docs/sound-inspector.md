# Sound Inspector

Run `npm run inspector:sounds` in the game directory and open [Sound Inspector](http://127.0.0.1:8768/sound-inspector.html). An up-to-date `npm start` or `npm run inspector` also serves both inspectors. Use **Sounds** and **Animations** in the header to switch between them. The local server reads the tools from source and the game assets from `dist/`. Rebuild and refresh after editing game code or audio. Neither inspector ships in the public build.

## Review a batch

1. Filter by item category and review status. Search for an item, effect, identifier, filename or note. For example, search for **suppressed shot** and choose **Rifle** to isolate those takes.
2. Click a numbered take to play it. Click the waveform to seek or use **Loop** to check a short transient. Playback starts at 35% volume. Changing speed also changes pitch.
3. Choose **This effect**, **This item** or **All results** and press **Play batch**. Playback starts with the first matching take in that scope and stops after one pass. Switching takes, reviewing, opening a dialog, pressing Escape or hiding the page stops the batch. Listening alone never changes a decision.
4. Use **Pass** or **Flag defect** for the selected take. Click its status to add notes, edit a decision or clear the review. **Shift + P** passes and plays the next unreviewed take within your filters. **Next unreviewed** skips the current one and wraps around.
5. Open **Checklist** to see totals, search all takes, revisit flagged notes or back up reviews. **Export JSON** includes all saved decisions and notes for the current catalog. **Import** validates the entire file before replacing matching entries. Other decisions stay intact.

Decisions stay in the current browser profile, address and port. Export before switching profiles or ports. Sound and animation checklists are independent. Reviews follow the bank, item, effect and take number across rebuilds. If you replace the audio at the same ID, revisit the decision. The link button copies the selected take without notes or playback settings.

| Key | Action |
| --- | --- |
| Space | Play or pause |
| ← / → | Play previous or next matching take |
| ↑ / ↓ | Play the first matching take of the previous or next effect |
| L | Toggle looping |
| B / Escape | Toggle batch playback / stop |
| P / D | Pass / flag a defect |
| Shift + P | Pass and play next unreviewed |
| N | Play next unreviewed |
| / | Focus library search |
| ? | Keyboard shortcuts |

## What you hear

The inspector reads the [weapon, handling and impact banks](../engine/audio/banks.js) and calls the game's [procedural sound generator](../engine/audio/sound.js). Each original cut or synthesized variant has one checklist entry, even when several items share it. For example, grenade handling includes the common pin, throw and bounce sounds. **NVG & shield** contains their shared switch sound. Shield sidearms use their respective firearm sounds.

- **Firearms** cover all 24 guns. The Moretti 12G uses five synthesized reports. The Moretti Auto-12 has both the finished shots and the separate port and slide recordings.
- **Equipment** includes the knife, grenades, shield, night vision, C4, defusal kit, armor and inventory effects.
- **Impacts** includes bullet and player hits, case splash and isolated ricochet tails.
- **Backups** includes the alternate reload bank at native pitch, shared original gunshots, handling effects and case bounces.

These are isolated mono previews before gameplay volume, distance, spatial filtering and dynamic effects such as flashbang ear ringing. Check those interactions in a match. The waveform displays the sample amplitude without normalizing quiet takes. A failed download stops the batch. Select the take again to retry.

## Item artwork

The library and selected take use the [buy menu’s icon renderer](../assets/hud/items/interface.js) and [illustrations](../assets/hud/items/buy_atlas.png). The preview shows the suppressor on suppressed shots and attachment sounds. Shared groups without a single item use a waveform symbol in the library.

Vintage also has a separate set of flat [world sprites](../assets/vintage/props/). Some preserve the perspective of earlier 3D renders. The game still uses these images for [dropped items](../engine/match.js), [thrown equipment](../engine/combat/equipment.js) and [operators missing a particular held pose](../engine/sprites/actors.js). The sound inspector does not load them.

## Verification

Run `npm test` for manifest coverage, sample boundaries, synthesized variants, Auto-12 mixing parity and review storage. With the development server running, use `npm run test:inspector:sounds` for Chrome playback, full catalog decoding, keyboard and batch controls, backup import, error recovery, responsive layouts and links between inspectors. Set `CHOKEPOINT_URL` when using a different port. Screenshots go to `output/playwright/sound-inspector/`.
