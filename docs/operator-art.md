# Vintage operator art

The [D8 workflow](operator-d8.md) uses this rig to pose a whole character for a new illustration, including oblique and vertical cameras. The local D8 comparison is independent of the installed art described below.

The eight combat operators use C++++ whole-body sprites (roster revision `whole-v2`). Their source art lives in [tools/operators](../tools/operators). The game displays a single illustrated figure at a time. Only the authoring tools need the pose rig and 3D weapon geometry.

Open the [Operator Inspector](operator-inspector.md) to compare directions, step through poses and check the buy and first-person references. The Cold Front pilot preserves both sides of the original review. The production poses use the same art direction on a shared rig. The 24 concept paintings remain separate so switching angle, stride or equipment never switches illustration techniques mid-loop.

## What to edit

| If you see a problem with | Start here |
| --- | --- |
| Hood, face, fabric, webbing, or boot detail | [Painted sources](../tools/operators/paint/) and [texture extraction](../tools/operators/cloth.mjs) |
| Weight transfer, stance, jump, death or foot placement | [Motion keys](../tools/operators/motion-art.mjs), [shoulder fit](../tools/operators/anatomy.mjs), [base poses](../tools/operators/movement.mjs) and [landing crops](../tools/operators/paint/landings.json) |
| Which way a sleeve bends, fingers or cuffs | [Sleeve and boot fit](../tools/operators/plus-art.mjs), [cloth sweep](../tools/operators/tailoring.mjs) and [hand shapes and elbow solve](../tools/operators/hands.mjs) |
| Rifle length, trigger, grips, magazine or stock | [Firearms](../tools/operators/firearms.mjs) |
| Blade, grenades, shield, charge, reader or pliers | [Equipment](../tools/operators/equipment.mjs) |
| Where an item sits relative to the body, how the hands contact it, draw order | [Pose assembly](../tools/operators/operator.mjs) |
| Animation membership, event stages or nominal playback rate | [Clip definitions](../tools/operators/clips.mjs) |
| Pose selection during a match | [Actor state](../engine/sprites/actors.js) and [frame selection](../engine/sprites/operator-pose.js) |

Each AI-assisted costume sheet contains 16 isolated paintings. The first four show the head from front through rear three-quarter view. The second row holds the back of the head and three vest views. The third row holds upper sleeve, lower sleeve, thigh and shin. The last row holds the cargo pocket and front, side and back boots. Keep the parts apart on transparent backgrounds. The extractor rejects missing or overlapping slots.

If you repaint the side vest, measure the centre of its armhole on the cropped, unflipped panel. Set `armhole` in [motion-art.mjs](../tools/operators/motion-art.mjs) to the fractions across and down from the top left. At 90° and 270° the visible sleeve starts there while the rig still controls the elbow, wrist and weapon. Check [M4 run frame 2 from the left](http://127.0.0.1:8768/operator-inspector.html?operator=free_rifles&item=kestrel_m4&action=run&direction=2&frame=2&lineup=1) and [from the right](http://127.0.0.1:8768/operator-inspector.html?operator=free_rifles&item=kestrel_m4&action=run&direction=6&frame=2&lineup=1). The test in [operator-motion.mjs](../tests/operator-motion.mjs) checks that the sleeve hides the lining throughout the run.

Use the buy-menu silhouette and first-person idle or kit action as the weapon references. Run `node tools/operators/references.mjs` with local Chrome to rebuild contact sheets in `output/whole-operators/references/`. These are design references. The fitted geometry uses a consistent grip origin and remains the same object through all eight camera angles. This keeps the firing hand and off-hand distinct, including for the dual pistols and shield.

## Regenerate

Use the project's Node dependencies and the libwebp tools (`cwebp` and `dwebp`). The baker stages and audits pages in `output/whole-operators/cpppp/`. The installer requires a clean audit covering the exact JSON and WebP files being promoted. It saves the previous revision under `output/whole-operators/` before copying. The original painted landing images still live in `assets/vintage/roster/<skin>.webp`. Their crop coordinates are checked in with the painted sources so a clean checkout can regenerate the roster.

For one loadout on an installed C++++ roster, use the skin and item as separate filters when baking and one exact sheet name when installing.

```sh
npm run operators:roster -- cold_front moretti_twin_40
npm run install:operators:roster -- cold_front-moretti_twin_40
```

Omit the item to bake one uniform or omit the uniform to bake an item for both teams. Include suppressed and unsuppressed variants and any affected shield pairs. After a shared rig change, rebuild all eight operators. The audit command can also check an existing set without rebaking.

```sh
npm run operators:roster
npm run install:operators:roster -- --check
npm run install:operators:roster
node tools/operator-lineup.mjs
npm test
npm run inspector:operators
```

Regenerate the selection cards with Chrome after any change to their poses. In another terminal, run `npm run test:operators:roster`, `npm run test:inspector:operators` and `node tests/gear-preload-browser.cjs`. To repeat a full staged audit use `npm run audit:operators:roster`. Normal builds copy installed art and omit the authoring tools, retired combat locomotion layers and local experiments.

## Loading in a match

The opening roster uses each operator's unarmed and sidearm pages. Other loadouts follow the equipped item. A high or low camera requests one matching `.top` or `.bottom` page that rotates with heading. A moving or airborne reload or hit requests an extra `.motion` page. Until it arrives the actor keeps the matching stationary stance, item and action stage. A brief hit can end before the first request finishes.

The supplement references shared tiles on the base sheet through a compact lookup. The renderer composes the two sets of tiles into one whole-body drawing. Concurrent active reactions retain their pages. The cache targets 40 MiB for supplemental images and allows one oversized image. The base sheets and vertical images have separate lifetimes.

## Tailored preview

The local C study uses [continuous sleeves and trousers](../tools/operators/tailoring.mjs) and [revised weight transfer and foot motion](../tools/operators/motion-study.mjs). Each frame remains a single sprite. The first two fall poses are unarmed. The [landing and resting frames](../tools/operators/landing.mjs) use the original base artwork with the two side views corrected for Spec Ops.

The following commands stage the 11 preview loadouts for all eight operators in `output/whole-operators/c/roster/` and check their decoded silhouettes. The comparison against the original art requires the local archive under `output/whole-operators/original/`. The comparison server reads this directory directly. Reload the page after adding sheets.

```sh
node tools/operators/batch.mjs --tailored unarmed volk_9x19 rh_45_covert combat_knife moretti_twin_40 kz_47 kestrel_m4 kestrel_m4_suppressed frag_grenade c4 defusal_kit
node tools/operators/audit.mjs --tailored --all
npm run compare:operators:c
```

## Coverage and verification

There are 34 ordinary presentations, including two suppressed variants, an unarmed figure and the default shield with a Kron P28. Six additional shield pairings make 40 per operator. The game chooses the companion when the observer has that information. Worn purchases such as armor, helmets and night vision do not become separate hand-held items. VIP, civilian and hostage sprites use their existing assets.

Every pose uses eight horizontal cameras, a camera above and a camera below. Walk, run and crouch walk each have eight steps. The action stage selects a block of steps. The same stride phase selects a frame inside it. Airborne blocks have four keys for rise, apex, fall and landing. The simulation supplies the vertical motion. Recovery can use the exact ready pose. Planting uses reaching hands and the separate world charge. Death uses the empty-handed base to avoid drawing a second dropped weapon.

Art units are native pixels. Standing and crouched crowns sit about 208 and 143 pixels above the ground. The 384 × 256 transparent drawing cell represents 3.375 × 2.25 world units. Render at twice the native density, resolve depth and ink, then downsample with alpha coverage. The stored crop, ground pivot and crown anchor belong to the finished figure. The packer only reuses identical 16 × 16 pixel blocks within a sheet. Each map lists little-endian 16-bit tile indices in row order. Zero means transparent. The last pair in the crop gives the pixel inset inside the first tile. The game reconstructs each new crop at native resolution on the actor's canvas without a waist seam or stance-dependent scaling.

The alpha audit checks decoded images at the match alpha threshold. It reports empty figures, detached regions of 12 or more connected pixels, and misplaced ground contacts. The baker rejects artwork that touches the outer edge of the capture. Inspect findings before installing. Check both profiles and the front diagonals for grip, trigger, distortion and occlusion. Use the lineup to check consistency. These checks do not automatically pass or clear visual review records.
