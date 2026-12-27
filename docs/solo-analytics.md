# Solo analytics

## Player controls

Open **Options → Privacy → Share my solo gameplay statistics** on the [official solo Site](https://chokepoint.aidaredevils.chatgpt.site/). In French, use **Options → Confidentialité → Partager mes statistiques de jeu en solo**. Sharing is on by default for eligible launcher visits and solo games, including visits without signing in. Only signed-in players can send detailed gameplay reports. Uncheck the box to stop both kinds of sharing. This removes the local visitor key and cancels pending work across tabs. Previously received data ages out on the server. Clearing site data restores the default.

Sharing covers the initial menu on an official solo map and the decision to play, spectate or leave. Spectators and people in the menu never submit gameplay reports. The static build, local servers, private and community maps, multiplayer, automation, replays, bot training and debug runs (including observer tools) are ineligible. Builds and visual tests can run offline. The release contains no analytics SDK or third-party collector.

## Audience and live games

The owner dashboard shows site-wide counts above the gameplay filters, even when there are no round reports. Today, 7 days and 30 days cover UTC dates including today. Live and map menu counts refresh every 15 seconds while visible. Use Refresh to reload the period audience and gameplay reports. The JSON download includes the audience, a separately timestamped live snapshot, map menu outcomes and filtered gameplay rows. Live and menu data are null when unavailable.

| Metric | How it is counted |
| --- | --- |
| Unique visitors | Distinct sharing browsers seen in the launcher or eligible solo games during the selected period. |
| Visits | Visits that began during the period. Reloads, extra tabs and map changes within 30 minutes of the last activity continue a visit, even across midnight. |
| Returning visitors | Distinct browsers that started another visit in the period after at least 30 minutes without activity. The prior visit can precede the selected period. |
| Unique players | Distinct browsers with active solo gameplay in the period, including practice. |
| Live games | Active game pages that checked in within the last 60 seconds, including map menus and spectator-only matches. Pausing, ending a round or leaving sends an immediate stop when possible. |
| In map menu | Distinct browsers at the ready screen before deployment. Selecting a team or Spectate keeps the page here until the match starts. |
| Live players | Distinct browsers playing or practicing. Watching a teammate after elimination still counts as playing. |
| Live spectators | Distinct browsers that entered a match as a spectator. Watching alone leaves both live and unique player counts unchanged. |
| Live maps | Active official maps ranked by live players, then games. Each browser counts once per role on each map and once per role across the site. Bots are excluded. |

The Worker validates the official map ID and clears the live role and map on a stop signal. The same game page changes role as it goes from menu to player or spectator. A game opened before map reporting was added may appear as **Unknown map** until the page reloads. The owner response and JSON download include only per-map totals in `liveMaps`, alongside the overall live totals. Both use the same snapshot and refresh together, regardless of the period and gameplay filters.

These are estimates. A person can use multiple browsers, and several people can share one. Clearing storage, opting out or reaching the 30-day key expiry breaks continuity. Counts start with the audience release. Earlier round aggregates cannot identify visits or concurrency.

The browser creates a random 256-bit key with a fixed 30-day expiry and sends it only to the same-origin `/api/analytics/visit` endpoint. Direct visits to settings, admin, mods and recordings are excluded. The Worker hashes the key and records one row per browser per UTC date in `solo_visitors`. These rows contain the last activity time, a visit count, and flags for return and play. They have no account, map or round reference. Period totals deduplicate across days.

Game pages receive a separate in-memory token for `/api/analytics/pulse`. A ready, visible menu sends the first signal. Visible menus and gameplay send updates every 20 seconds, with an immediate update on the first frame after deployment. Sequence numbers prevent delayed messages from undoing a pause. These endpoints require same-origin requests and bounded JSON with a separate limit of 240 new pages per rolling minute. They never grant access to admin data or signed-in reports.

### Map menus

Use **Map menus → Breakdown by map** for the selected period. Each page that reaches the ready menu counts once, including a reload or a direct link. The launcher, clicks during loading and failed loads do not count. Each entry belongs to the UTC day the menu opened. The five outcomes add up to **Menus loaded**.

| Outcome | Meaning |
| --- | --- |
| Played | The first start was as a player, including practice. |
| Spectated | The first start was as a spectator. Later rounds and **Play again** leave the first outcome intact. |
| Pending | The page has yet to report a start or exit and last checked in less than 30 minutes ago. A hidden tab can leave the live list while still pending. |
| Left before start | The browser reported leaving the menu before deployment, including Change map, navigation or a reload. This measures a page exit. It cannot establish why someone left. |
| Signal lost | No start or exit was received and the last check-in was at least 30 minutes ago. This estimate can change if the page returns before its token expires. |

Page state in `solo_presence` includes the initial map, entry date and first outcome for up to two hours of inactivity. After that gap, a new token starts a separate session. On the next visit or full dashboard read the Worker folds expired entries into daily map totals in `solo_map_entries` and removes the page rows in one transaction. The daily counts contain no visitor or account identifiers. Aggregates and visitor days cover 30 UTC dates. The owner API exposes per-map counts in `mapEntries`. Earlier versions did not report the ready menu, so their outcomes cannot be reconstructed.

## S5 · Round collection

- `analytics.js` gates the official origin, launch parameters and consent. A page holds its reporting token and a short bounded queue in memory. Network errors drop reports without interrupting a match. Play and navigation never wait for analytics.
- `engine/analytics.js` listens for round transitions, objectives, handoffs, practice drills and equipment use. It reuses the frame timestamp and human combat counters. It sends one summary at the end of a round or practice run, including interrupted play lasting at least a second. Pauses are excluded. Browsers may discard requests on exit.
- The Worker accepts signed-in, same-origin JSON POSTs on `/api/analytics/session` and `/api/analytics`. It checks the Origin header, fetch metadata, request size, shape, official mission catalog, item IDs and bounded counters. A session is bound to the authenticated Sites subject by hashing a fresh random token with that subject. The server stores only the digest, timing and anti-replay state. Tokens expire after two hours. Limits are 120 new sessions per rolling minute on the Site, 512 sequence numbers per token and one accepted upload per token per second.
- One D1 batch admits a sequence number once and increments daily and per-item totals transactionally. A fresh server receipt ties each write to its successful admission. No event log, IP address, raw token, installation ID, account identity, URL, input, replay, paths, user strings or coordinates are stored in the two aggregate tables. D1 groups by UTC day, map, variant, mode, player side, team sizes, bot policy and takeover setting. Reads cover at most 30 UTC dates including today. Old buckets and expired session rows are removed at the next session issuance or first-page dashboard read.

## S6 · Owner access

Open [the dashboard](https://chokepoint.aidaredevils.chatgpt.site/admin) after signing in with the Site owner account. The hosted Worker relies on ChatGPT Sites dispatch for identity. Never expose this handler directly to a client that can set its own identity headers.

The Site owner email comes from the owner entry in Sites access settings and is configured as the server-only secret `ANALYTICS_OWNER_EMAIL`. The first matching signed-in visit to `/admin` pins a digest of the stable Site user ID in a separate table. Only that identity with the matching email can read the dashboard, its script and stylesheet, or `/api/admin/analytics`. A service access token alone has no browser identity. Missing configuration fails closed. Owner changes need a reviewed update to the secret and owner pin. Rotate deliberately with collection disabled and the Site private. Never log credentials, raw requests or identity headers.

The live endpoint `/api/admin/analytics/live` uses the same owner checks. The UI uses same-origin resources, a restrictive content security policy, no-store responses, explicit text rendering and a filtered JSON download. No browser or page key is returned to the dashboard. Restricted responses contain no report data. Treat downloaded summaries as private. Small groups may reflect a single person's results.

## S7 · Interpretation

- Starts count first-round and practice reports. Finished rounds exclude practice. Win rate uses completed team rounds, including the results of teammates after elimination. Practice completion means at least one drill finished. Repeating a drill after a reset adds another completion.
- Select a map to see its missions. Compare 1, 7 or 30 UTC days and filter by map, mode, side and bot policy. Proving Grounds practice and its team scrimmage are separate. Human counters follow control across a takeover and exclude the bot's previous combat history.
- Accuracy counts shots with at least one hit. Purchases include equipment. Mixed policy indicates a policy change during play. Stalled time sums all bots. FPS is the mean of per-report means, and a frame gap is at least 100 ms. Rates require five relevant samples, accuracy requires 20 shots. A dash indicates unavailable or insufficient data.
- Reports are best-effort and client-supplied. Players can opt out. Use trends for playtesting. Do not use them to establish player identity, rank players, award progress, detect cheating or draw conclusions about unreported sessions.

## Release and checks

Run `npm run build:solo` and `npm test` from the game checkout with Node 22.13+ and built-in SQLite. Run `node tests/analytics-preference.cjs` to check the default and persistent opt-out across tabs. Run `node tests/analytics-dashboard.cjs` for the bilingual, mobile, live polling and access checks. With the built game served locally, run `CHOKEPOINT_URL=http://127.0.0.1:8768/ node --test tests/analytics-capture.mjs` for the Chrome handoff and practice cases.

The separate Sites checkout imports only the verified game build, server sources and migrations through `node scripts/import-solo.mjs /path/to/chokepoint-game`. Keep `game/`, `BUCKET`, `DB`, project ID and audience intact. The dashboard and Worker stay outside public game files. For a schema change run `npm ci --prefix analytics`, edit `analytics/db/schema.ts`, then run `npm --prefix analytics run db:generate`. Review new SQL and metadata. Preserve all previously applied migrations.

Build the Site with `bash scripts/build.sh "$objects"` using a fresh temporary pack directory. Run `node scripts/validate-artifact.mjs` and `node scripts/check-release.mjs "$objects"`. For the full isolated browser test, run this from the game checkout with the paths set to that build.

```sh
CHOKEPOINT_SOLO_WORKER="$site/dist/server/index.js" \
CHOKEPOINT_ASSET_PACKS="$objects" node --test tests/analytics-worker.mjs
```

This test intercepts the official origin in DNS-disabled Chrome and uses a disposable in-memory SQLite database. It exercises authorization, consent, public visits, menu entry and exit, spectator and player starts, real Frimas gameplay, a teammate handoff, submission and dashboard retrieval. Keep fixture reports out of production. Use the Sites source helper and preserve the Site’s current audience. To pause collection without changing the game, set the Sites runtime variable `ANALYTICS_DISABLED` to `1` and redeploy.
