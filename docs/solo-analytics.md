# Solo analytics · S5–S7

## Player controls

Open **Options → Privacy → Share my solo gameplay statistics** on the [official solo Site](https://chokepoint.aidaredevils.chatgpt.site/). In French, use **Options → Confidentialité → Partager mes statistiques de jeu en solo**. Sharing is on by default for eligible solo games on the official Site. Uncheck the box to opt out. The preference is local to this browser and origin. Clearing site data restores the default. Earlier versions removed the preference on opt-out, so they left no way to distinguish a previous opt-out from a first visit. Enabling it takes effect from the next deployment or round. Turning it off cancels pending work in open tabs. Existing aggregates cannot be separated by player.

The static build, local servers, private and community maps, multiplayer, spectators, automation, replays, bot training and debug runs are ineligible. Builds and visual tests can run offline. The release contains no analytics SDK or third-party collector.

## S5 · Collection

- `analytics.js` gates the official origin, launch parameters and consent. Only the preference persists locally. A page holds its token and a short bounded queue in memory. Network errors drop reports without interrupting a match. Play and navigation never wait for analytics.
- `engine/analytics.js` listens for round transitions, objectives, handoffs, practice drills and equipment use. It reuses the frame timestamp and human combat counters. It sends one summary at the end of a round or practice run, including interrupted play lasting at least a second. Pauses are excluded. Browsers may discard requests on exit.
- The Worker accepts signed-in, same-origin JSON POSTs on `/api/analytics/session` and `/api/analytics`. It checks the Origin header, fetch metadata, request size, shape, official mission catalog, item IDs and bounded counters. A session is bound to the authenticated Sites subject by hashing a fresh random token with that subject. The server stores only the digest, timing and anti-replay state. Tokens expire after two hours. Limits are 120 new sessions per rolling minute on the Site, 512 sequence numbers per token and one accepted upload per token per second.
- One D1 batch admits a sequence number once and increments daily and per-item totals transactionally. A fresh server receipt ties each write to its successful admission. No event log, IP address, raw token, installation ID, account identity, URL, input, replay, paths, user strings or coordinates are stored in the two aggregate tables. D1 groups by UTC day, map, variant, mode, player side, team sizes, bot policy and takeover setting. Reads cover at most 30 UTC dates including today. Old buckets and expired session rows are removed at the next session issuance or first-page dashboard read.

## S6 · Owner access

Open [the dashboard](https://chokepoint.aidaredevils.chatgpt.site/admin) after signing in with the Site owner account. The hosted Worker relies on ChatGPT Sites dispatch for identity. Never expose this handler directly to a client that can set its own identity headers.

The Site owner email comes from the owner entry in Sites access settings and is configured as the server-only secret `ANALYTICS_OWNER_EMAIL`. The first matching signed-in visit to `/admin` pins a digest of the stable Site user ID in a separate table. Only that identity with the matching email can read the dashboard, its script and stylesheet, or `/api/admin/analytics`. A service access token alone has no browser identity. Missing configuration fails closed. Owner changes need a reviewed update to the secret and owner pin. Rotate deliberately with collection disabled and the Site private. Never log credentials, raw requests or identity headers.

The UI uses same-origin resources, a restrictive content security policy, no-store responses, explicit text rendering and a filtered JSON download. Restricted responses contain no report data. Treat downloaded summaries as private. Small groups may reflect a single person's results. There is no unique-player metric or anonymity guarantee.

## S7 · Interpretation

- Starts count first-round and practice reports. Finished rounds exclude practice. Win rate uses completed team rounds, including the results of teammates after elimination. Practice completion means at least one drill finished. Repeating a drill after a reset adds another completion.
- Select a map to see its missions. Compare 1, 7 or 30 UTC days and filter by map, mode, side and bot policy. Proving Grounds practice and its team scrimmage are separate. Human counters follow control across a takeover and exclude the bot's previous combat history.
- Accuracy counts shots with at least one hit. Purchases include equipment. Mixed policy indicates a policy change during play. Stalled time sums all bots. FPS is the mean of per-report means, and a frame gap is at least 100 ms. Rates require five relevant samples, accuracy requires 20 shots. A dash indicates unavailable or insufficient data.
- Reports are best-effort and client-supplied. Players can opt out. Use trends for playtesting. Do not use them to establish player identity, rank players, award progress, detect cheating or draw conclusions about unreported sessions.

## Release and checks

Run `npm run build` and `npm test` from the game checkout with Node 22.13+ and built-in SQLite. Run `node tests/analytics-preference.cjs` to check the default and persistent opt-out across tabs. Run `node tests/analytics-dashboard.cjs` for the bilingual, mobile and access-state checks. With the built game served locally, run `CHOKEPOINT_URL=http://127.0.0.1:8768/ node --test tests/analytics-capture.mjs` for the Chrome handoff and practice cases.

The separate Sites checkout imports only the verified game build, server sources and migrations through `node scripts/import-solo.mjs /path/to/chokepoint-game`. Keep `game/`, `BUCKET`, `DB`, project ID and audience intact. The dashboard and Worker stay outside public game files. For a schema change run `npm ci --prefix analytics`, edit `analytics/db/schema.ts`, then run `npm --prefix analytics run db:generate`. Review new SQL and metadata. Preserve all previously applied migrations.

Build the Site with `bash scripts/build.sh "$objects"` using a fresh temporary pack directory. Run `node scripts/validate-artifact.mjs` and `node scripts/check-release.mjs "$objects"`. For the full isolated browser test, run this from the game checkout with the paths set to that build.

```sh
CHOKEPOINT_SOLO_WORKER="$site/dist/server/index.js" \
CHOKEPOINT_ASSET_PACKS="$objects" node --test tests/analytics-worker.mjs
```

This test intercepts the official origin in DNS-disabled Chrome and uses a disposable in-memory SQLite database. It exercises authorization, consent, real Frimas gameplay, a teammate handoff, submission and dashboard retrieval. Keep fixture reports out of production. Use the Sites source helper and private deployment workflow for a release. To pause collection without changing the game, set the Sites runtime variable `ANALYTICS_DISABLED` to `1` and redeploy.
