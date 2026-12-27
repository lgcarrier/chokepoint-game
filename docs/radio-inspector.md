# Radio Inspector

Run `npm run inspector:radio` in the game checkout, then open [Radio Inspector](http://127.0.0.1:8768/radio-inspector.html). If the local server is already running, follow **Radio** from the animation or sound inspector. Keep using the same browser profile, address and port for access to saved decisions.

## Listen and compare

Select a message, then click a recording to play it. The four rows show the expected in-game captions for OPS and MRC in English and Québec French. The library follows the Z, X and C radio menus. It also includes the alternate acknowledgement, round starts, grenade warning, objective calls and round results. Pings reuse existing recordings.

**Original** plays the isolated recording. **In-game radio** adds the same leading and trailing static, filters and saturation as the game before the voice volume control. Switching while playing restarts the line. Both previews share one review. The link button copies the selected recording and preview mode.

Search by caption, name, filename, shortcut or note. French searches accept unaccented letters. Combine the language, team, category and status filters to narrow the list. For example, pick **Français (Québec)**, **OPS** and **Unreviewed** to hear the remaining French OPS lines.

| Batch | Plays once from the beginning |
| --- | --- |
| This message | The matching versions of the selected line |
| This voice | The current team and language across matching messages |
| All results | Every recording matching the filters |

## Review

| Key | Action |
| --- | --- |
| Space, L, B | Play or pause, loop, start or stop a batch |
| ←, → | Play the previous or next recording |
| ↑, ↓ | Play the previous or next message, keeping the same voice when available |
| P, D | Pass this recording or flag a defect with notes |
| Shift + P | Pass and play the next unreviewed recording |
| N | Play the next unreviewed recording without changing a decision |
| /, Esc | Focus search or leave the control and stop playback |

Playback alone leaves decisions unchanged. Click the review status to edit notes or clear a decision. The radio checklist stores one decision per message, language and team in this browser. Replacing a WAV under the same ID retains the existing decision. Use **Checklist → Export JSON** to back up radio reviews. Import replaces only matching entries, and rejects sound and animation backups. These decisions never edit audio files or the game manifest.

## Verification

The local server serves the shared listening page at `/radio-inspector.html`. The [catalog](../engine/audio/inspector-radio-catalog.js) reads the [game radio manifest](../engine/radio.js). Run `npm run build` after changing game code or recordings. Run `node --test tests/radio-inspector.mjs tests/inspector-review.mjs` for coverage and storage checks, then `npm run test:inspector:radio` against a running local server for playback, navigation, batch order and review checks.
