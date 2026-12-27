# Appendix A — Weapons and equipment

[Player manual](player-manual.md) · [Sortable data (CSV)](weapon-reference.csv) · [Buy keys](player-manual.md#weapons) · [Proving Grounds](player-manual.md#proving-grounds)

| I want to… | Look up |
|---|---|
| Check which rules apply to bots | [Players and bots](#players-and-bots) |
| Pick a weapon for a short or long sightline | [Strengths and sights](#strengths-and-sights) |
| Check what right-click and T do | [Zoom and crosshairs](#zoom-and-crosshairs) · [Suppressors and bursts](#suppressors-and-bursts) |
| Plan a purchase or a switch | [Ammunition and reloads](#ammunition-and-reloads) · [Rate of fire and movement](#rate-of-fire-and-movement) |
| Compare damage and time to eliminate a player | [Damage by distance](#damage-by-distance) · [Hits to eliminate](#hits-to-eliminate) · [One-hit ranges](#one-hit-ranges) |
| Work out damage through armor or a wall | [Ballistics](#ballistics) · [Hit zones and armor](#hit-zones-and-armor) · [Blast protection](#blast-protection) · [Cover penetration](#cover-penetration) |
| Compare movement, follow-up shots and recovery | [Running with the knife](#running-with-the-knife) · [Spread and recoil](#spread-and-recoil) · [Follow-up shots](#follow-up-shots) · [Accuracy recovery](#accuracy-recovery) |
| Check an item or a timer | [Equipment](#equipment) · [Knife and shield](#knife-and-shield) · [Grenades](#grenades) · [C4 and defusal](#c4-and-defusal) |

These figures cover solo rounds and Frimas multiplayer. Chokepoint and Legacy Rules share the same ballistics and armor calculations. Controls and screen indicators describe the player’s view. Training exceptions are marked separately. A frame, simulation tick or network delay can affect when you see a result.

## Players and bots

| Situation | What to expect in solo and Frimas |
|---|---|
| Two shooters fire the same gun | Shots start at eye level. The same rules determine spread, recoil, damage at the first body contact, armor and penetration. Bots still have to spot, aim and decide when to fire. The listed RPM is a ceiling. |
| A bot fires near cover | A bot needs a clear sightline to acquire a target. A fired bullet can still pass through thin cover, for example if spread sends it through the edge of a crate. Smoke blocks sight but lets bullets through. |
| A bot picks up your gun | A fitted suppressor keeps its damage, range, spread and sound effects. Bots use standard fire on the Volk and Rafale. Spectators see the spread for that mode. If you recover the gun, your burst setting is still there. |
| A bot closes to knife range | Bots can stab at close range and slash farther out. The first body surface determines reach. The same [hit, miss and backstab rules](#knife-and-shield) apply to both sides. |
| Someone throws a grenade | Pin time, launch physics, fuse and recovery follow the [grenade rules](#grenades). A bot can cancel before release if cover or a nearby teammate makes the throw unsafe. |

**Weapon changes.** Bots in both modes and players in Frimas normally wait 0.32 s after a live weapon change. The previous shot’s recovery can last longer. In solo, your own guns keep [individual firing timers](#rate-of-fire-and-movement).

**Timing in solo play.** Pausing the game or hiding the tab stops the action clock. If a frame takes longer than 50 ms, the game advances weapon and equipment timers in smaller steps. A Kestrel suppressor still takes 2 s at 15 FPS. After a long stall, the game processes at most 250 ms of combat per frame to limit shots fired while the screen was frozen. The round clock continues to count all active play time.

## Strengths and sights

Use **close** for roughly 0–10 m, **mid** for 10–25 m and **long** for 25 m and beyond. These are suggested engagements based on damage, handling and sights. See [ballistics](#ballistics) for the actual range limits.

**Hip crosshair** means the normal on-screen aiming mark with the weapon drawn and the HUD visible. **ADS** means holding right-click to aim down sights. Each number in **Scope steps** is one selectable magnification above the normal 1× view. A dash means the feature is unavailable.

<!-- selection -->

| Weapon | Suggested range | Hip crosshair | ADS | Scope steps | T | Strength and trade-off |
| --- | --- | --- | --- | --- | --- | --- |
| Volk 9x19 | Close | Yes | 1.55× · Front post | — | Burst | 20 rounds and repeatable bursts. Single shots lose damage quickly. |
| R&H .45 Covert | Close | Yes | 1.55× · Front post | — | Suppressor | Tight first shot and an optional suppressor. Only 12 rounds. |
| Kron P-28 | Close–mid | Yes | 1.55× · Front post | — | — | More damage through a vest than the Covert at 25 m. Crouching halves first-shot spread. |
| Falcon .50 | Close–mid | Yes | 1.55× · Front post | — | — | Only pistol that can shoot through cover. Seven shots per magazine. |
| Moretti Twin .40 | Close | Yes | 1.55× · Green dot | — | — | Fastest pistol cycle and 30 rounds. Allow 4.5 s to reload. |
| Arden 5.7 | Close–mid | Yes | 1.55× · Front post | — | — | Best damage retention in semi-auto among pistols. Low base damage. |
| Moretti 12G | Close | Yes | 1.55× · Front post | — | — | Nine pellets and a tighter pattern. A miss costs 0.875 s. |
| Moretti Auto-12 | Close | Yes | 1.55× · Front post | — | — | Four shells per second and fast top-ups. Six pellets per shell. |
| M-10 Micro | Close | Yes | 1.55× · Front post | — | — | High damage at 857 RPM. A full vest cuts chest damage by more than half. |
| Bauer S-9 | Close | Yes | 1.55× · Green dot | — | — | Lowest SMG price and fastest SMG reload. Low damage per hit. |
| R&H Sub-5 | Close–mid | Yes | 1.55× · Front post | — | — | No initial ground spread and light recoil. Shares ammo with the Volk. |
| R&H U-45 | Close–mid | Yes | 1.55× · Front post | — | — | Highest base damage among SMGs. Slower cycle and only 25 rounds. |
| Arden R90 | Close–mid | Yes | 1.55× · Front post | — | — | Fastest cycle, 50 rounds and strong armor performance. Slower than other SMGs on foot. |
| Sentinel 5.56 | Mid–long | Yes | 1.55× · Front post | — | — | 35 rounds and high damage retention at the lowest rifle price. |
| Rafale 5.56 | Mid | Yes | 1.55× · Front post | — | Burst | Burst mode tightens the first shot and raises its damage. Small magazine. |
| KZ-47 | Mid–long | Yes | 1.55× · Front post | — | — | Lethal through a helmet at nearly 69 m. Strong upward kick. |
| Kestrel M4 | Mid–long | Yes | 1.55× · Front post | — | Suppressor | Tight opening shot. Remove the suppressor for more damage past 18.8 m. |
| Kron 552 | Mid–long | Yes | 1.55× · Green dot | 1.93× | Zoom in ADS | High opening damage with an optic. Zoom slows movement and fire. |
| Bauer A-77 | Mid–long | Yes | 1.55× · Green dot | 1.93× | Zoom in ADS | Keeps full running speed with the optic engaged. Zoom slows fire. |
| Bauer Recon | Long | Yes | No | 2.76× / 7.63× | Cycle scope | Fastest run with a gun. A crouched, stationary scoped shot has zero spread. |
| Apex .338 | Long | Yes | No | 2.76× / 11.48× | Cycle scope | One chest hit through a vest at 100 m. Longest delay between shots. |
| R&H 308 Auto | Long | Yes | No | 2.76× / 7.63× | Cycle scope | 80 base damage and rapid follow-ups. Scope in to tighten the opening shot. |
| Kron 550 DMR | Mid–long | Yes | No | 2.76× / 7.63× | Cycle scope | Tight scoped opening shot. Pause about 0.95 s to repeat it. A vest takes three chest hits at 10 m. |
| Arden SAW-249 | Mid | Yes | 1.55× · Front post | — | — | 100 rounds for sustained fire. Longest reload in the armory. |

<!-- /selection -->

## Zoom and crosshairs

All 24 guns show a center dot and four bars at the hip, including unscoped snipers. The dot marks the aim line. The bars open as [spread](#spread-and-recoil) increases and close as accuracy recovers. The weapon sights take over once the gun is more than 65% raised. An active scope replaces the hip crosshair.

In solo and Frimas, first-person spectators see the reticle for the operator and item they are watching.

| Item or action | What you see at the center of the screen |
|---|---|
| Firearm at the hip | A dot and four bars. The gap reflects stance, movement, fire mode and recent shots. In Frimas, the server supplies the spread estimate. |
| Ballistic Shield with a pistol | The pistol’s crosshair, including the effect of the Covert’s suppressor. Lower the shield to fire. |
| Combat Knife, alone or with a shield | A fixed 2 × 2 px dot. Use it to line up a strike. It stays the same size at any distance. |
| Frag, stun or smoke grenade | Four fixed marks surround an open center. Each mark starts 6 px from center and measures 5 px long by 2 px thick. Line up a landmark in the opening. Your aim angle and movement affect the [throw arc](#grenades). |
| C4 drawn, planting or defusing | No reticle. Follow the objective prompt and progress bar. Starting a defuse also cancels scope zoom. Carrying C4 or a kit leaves the reticle of your drawn weapon in place. |

**Reading firearm spread.** The distance from center to each bar includes 4 px of padding. The game projects spread onto the current view, rounds to half a screen pixel and limits the gap to 4–70 px. At 1080 px high with the default view, a stationary KZ-47 starts at 8 px and opens to 28.5 px under sustained fire. The bars are a guide. A shot can land anywhere within the weapon’s spread pattern.

**Aiming down sights.** Place the target just above the tip of the front post. Four weapons use a green dot instead. On the Bauer S-9 and Moretti Twin .40, put the dot on the target. On the Bauer A-77 and Kron 552, the dot sits inside the open optic until you zoom. The zoomed reticle has four green bars with a clear center.

**Reading the zoom.** A number beside the sight shows how large a target appears relative to your normal field of view. The table uses the default 74° setting. **Look speed** is the fraction of your normal turn for the same input.

<!-- sights -->

| View | How to enter it | Vertical field of view | Image size | Look speed |
| --- | --- | ---: | ---: | ---: |
| Normal | Draw a gun | 74° | 1× | 100% |
| ADS | Hold right-click on any of the 20 non-snipers | 52° | 1.55× | 60% |
| Bauer A-77 or Kron 552 optic | Hold right-click, then press T when the sights are up | 42.65° | 1.93× | 48% |
| All four snipers, first step | Tap right-click or T once | 30.54° | 2.76× | 53.3% |
| Bauer Recon, R&H 308 Auto or Kron 550 DMR, second step | Tap again | 11.28° | 7.63× | 20% |
| Apex .338, second step | Tap again | 7.51° | 11.48× | 13.3% |

<!-- /sights -->

- **Ordinary sights** take 0.18 s to raise or lower fully. ADS alone leaves bullet spread and running speed unchanged.
- **Bauer A-77 and Kron 552** have one optical step beyond ADS. The green reticle keeps the edges of the screen open. T works once the aim animation reaches 95%. Look speed drops from 60% to about 48% so a small correction near the center moves the target about the same distance on screen. Press T again to return to ADS or release right-click to lower the gun. Zoom changes the interval between shots from 82.5 to 135 ms (727 to 444 RPM).
- **Snipers** skip ordinary ADS. Cycle through the first step, second step and normal view. Both zoom levels use the same scoped accuracy and a circular overlay. In solo, the visual transition takes 0.16 s to raise and 0.12 s to lower. In first-person spectator view, a scoped bot uses the first step.
- **Bolt actions** leave the scope after firing. The Apex .338 returns to the selected step when the next shot is ready at 1.45 s, the Recon at 1.25 s. Hold fire for repeated scoped shots. Changing zoom during the cycle overrides the automatic return. Reloading or switching weapons cancels it. The two auto snipers stay scoped between shots.
- **Solo touch controls.** Tap **AIM** to toggle ordinary sights. On a sniper, each tap advances one step. With the A-77 or Kron 552, tap **Zoom** once the sights are up. The same button reads **Burst** or **Silencer** on weapons with those options. Hold **AIM** to stab with the knife or prime a grenade. Release to throw. Tap **AIM** to raise or lower the shield.

**Custom field of view.** Divide the tangent of half your normal vertical angle by the tangent of half the aimed vertical angle. For example, raising the normal view from 74° to 86° changes the A-77’s readout from 1.93× to 2.39×. The scope angles of 55°, 40°, 15° and 10° use a 4∶3 horizontal frame. The table converts them to vertical angles before comparing them.

## Suppressors and bursts

Press **T** to change a supported mode. Allow 0.30 s between accepted mode inputs, including zoom steps. In solo you can prepare during the opening freeze with menus closed. In multiplayer, wait for live play.

| Weapon | Attach | Remove | Base damage, off → on | Retained per 12.7 m | Shot sound | Standing spread at 10 m |
|---|---:|---:|---:|---:|---:|---:|
| R&H .45 Covert | 3 s | 3 s | 34 → 30 | 79% both | 34 → 18 m | 8 → 12 cm |
| Kestrel M4 | 2 s | 2 s | 32 → 33 | 97% → 95% | 46 → 18 m | 4 → 5 cm |

Only these two guns accept a suppressor. It comes with the gun, initially detached. You cannot fire, reload or aim during the change. Switching away cancels an unfinished change. The Kestrel gains a point of base damage with the suppressor but loses damage faster. The two curves cross at **18.76 m**.

| Weapon | Default | Three shot times from trigger press | Base damage | Retained per 12.7 m | Next burst | Sustained RPM |
|---|---|---|---|---|---:|---:|
| Volk 9x19 | Semi-auto | 0 / 100 / 200 ms | 25 / 25 / 25 | 75% / 90% / 90% | 0.50 s | 360 |
| Rafale 5.56 | Automatic | 0 / 50 / 150 ms | 34 / 30 / 30 | 96% throughout | 0.55 s | 327 |

The burst toggle is immediate. Tap once for up to three rounds or hold for repeated bursts. Only the first shot adds recoil. The Volk’s follow-ups each have 50 cm of spread at 10 m. The Rafale reuses its first shot’s spread for both follow-ups. Each round gets a separate random offset.

## Ammunition and reloads

Press **2** for a pistol or **1** for a primary. Either team can use a recovered gun. **Sold to** only limits buying. Prices are in match dollars. A new gun comes loaded. **Reserve** is the maximum you can carry outside the gun.

**Low at** gives the first round count that triggers the low-ammo warning. It is 20% of capacity rounded down, with a minimum of one round. For example, the SAW-249 shows all 100 rounds in training and warns at 20. During a reload the HUD shows **Reloading**. With a shield, check the name and ammunition of the companion pistol. **Shield raised** means you must lower it before firing or reloading.

<!-- supply -->

| Weapon | Sold to | Price | Ammo pool | Pack / cost | Loaded | Low at | Reserve | Reload (s) |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Volk 9x19 | Both | $400 | 9mm Parabellum | 30 / $20 | 20 | 4 | 120 | 2.2 |
| R&H .45 Covert | Both | $500 | .45 ACP | 12 / $25 | 12 | 2 | 100 | 2.7 |
| Kron P-28 | Both | $600 | .357 Kron | 13 / $50 | 13 | 2 | 52 | 2.7 |
| Falcon .50 | Both | $650 | .50 AE | 7 / $40 | 7 | 1 | 35 | 2.2 |
| Moretti Twin .40 | Mercs | $800 | .40 S&W | 30 / $20 | 30 | 6 | 120 | 4.5 |
| Arden 5.7 | Spec-Ops | $750 | 5.7mm | 50 / $50 | 20 | 4 | 100 | 2.7 |
| Moretti 12G | Both | $1,700 | 12-gauge buckshot | 8 / $65 | 8 | 1 | 32 | 4.15 |
| Moretti Auto-12 | Both | $3,000 | 12-gauge buckshot | 8 / $65 | 7 | 1 | 32 | 2.65 |
| M-10 Micro | Mercs | $1,400 | .45 ACP | 12 / $25 | 30 | 6 | 100 | 3.15 |
| Bauer S-9 | Spec-Ops | $1,250 | 9mm Parabellum | 30 / $20 | 30 | 6 | 120 | 2.12 |
| R&H Sub-5 | Both | $1,500 | 9mm Parabellum | 30 / $20 | 30 | 6 | 120 | 2.63 |
| R&H U-45 | Both | $1,700 | .45 ACP | 12 / $25 | 25 | 5 | 100 | 3.5 |
| Arden R90 | Both | $2,350 | 5.7mm | 50 / $50 | 50 | 10 | 100 | 3.4 |
| Sentinel 5.56 | Mercs | $2,000 | 5.56 NATO | 30 / $60 | 35 | 7 | 90 | 2.45 |
| Rafale 5.56 | Spec-Ops | $2,250 | 5.56 NATO | 30 / $60 | 25 | 5 | 90 | 3.3 |
| KZ-47 | Mercs | $2,500 | 7.62 NATO | 30 / $80 | 30 | 6 | 90 | 2.45 |
| Kestrel M4 | Spec-Ops | $3,100 | 5.56 NATO | 30 / $60 | 30 | 6 | 90 | 3.05 |
| Kron 552 | Mercs | $3,500 | 5.56 NATO | 30 / $60 | 30 | 6 | 90 | 3 |
| Bauer A-77 | Spec-Ops | $3,500 | 5.56 NATO | 30 / $60 | 30 | 6 | 90 | 3.3 |
| Bauer Recon | Both | $2,750 | 7.62 NATO | 30 / $80 | 10 | 2 | 90 | 2 |
| Apex .338 | Both | $4,750 | .338 Lapua Magnum | 10 / $125 | 10 | 2 | 30 | 2.5 |
| R&H 308 Auto | Mercs | $5,000 | 7.62 NATO | 30 / $80 | 20 | 4 | 90 | 3.5 |
| Kron 550 DMR | Spec-Ops | $4,200 | 5.56 NATO | 30 / $60 | 30 | 6 | 90 | 3.35 |
| Arden SAW-249 | Both | $5,750 | 5.56 NATO (box) | 30 / $60 | 100 | 20 | 200 | 4.7 |

<!-- /supply -->

- **Shared pools.** Identical ammo names draw from the same reserve. The Volk, S-9 and Sub-5 share 9mm Parabellum. The SAW’s boxed ammunition has its own pool. Starting pistols include two spare magazines, 24 rounds for Spec-Ops or 40 for Mercs.
- **Moretti Twin .40.** The pair uses its own .40 S&W reserve. Spending your initial $800 on the Twin gives you 30 rounds loaded and no spare .40 rounds. Your 40 starting 9mm rounds remain available for a compatible gun. Each $20 pack adds up to 30 .40 rounds, with a 120-round reserve limit.
- **Pack purchases.** Comma buys one primary pack and period buys one pistol pack. B → 6 or B → 7 fills the corresponding reserve within budget. You pay the full pack price even when only a few rounds fit.
- **Magazine reloads.** Press R. Rounds transfer when the timer ends. Pulling the trigger on an empty gun schedules a reload after 0.32 s if you have reserve ammo.
- **Shell reloads.** Both shotguns start with 0.55 s of preparation. Add 0.45 s per shell on the 12G or 0.30 s on the Auto-12. The first shell arrives at 1.00 or 0.85 s. Fire to interrupt once you have a shell loaded. The table gives the time from empty to full.

## Rate of fire and movement

**Tap** requires a fresh press for each shot. **Hold** repeats at the weapon’s cycle, even on the 12G and bolt actions. RPM is the theoretical maximum rounds per minute before reloads, rounded to the nearest whole round. Use the [mode tables](#suppressors-and-bursts) for burst fire and [zoom rules](#zoom-and-crosshairs) for scoped rifle rates.

<!-- handling -->

| Weapon | Trigger | Cycle (ms) | RPM | Run (m/s) | Scoped (m/s) | Shot sound (m) |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Volk 9x19 | Tap | 150 | 400 | 6.35 | — | 34 |
| R&H .45 Covert | Tap | 150 | 400 | 6.35 | — | 34 |
| Kron P-28 | Tap | 150 | 400 | 6.35 | — | 34 |
| Falcon .50 | Tap | 225 | 267 | 6.35 | — | 45 |
| Moretti Twin .40 | Tap | 75 | 800 | 6.35 | — | 34 |
| Arden 5.7 | Tap | 150 | 400 | 6.35 | — | 34 |
| Moretti 12G | Hold | 875 | 69 | 5.842 | — | 38 |
| Moretti Auto-12 | Hold | 250 | 240 | 6.096 | — | 38 |
| M-10 Micro | Hold | 70 | 857 | 6.35 | — | 34 |
| Bauer S-9 | Hold | 70 | 857 | 6.35 | — | 34 |
| R&H Sub-5 | Hold | 75 | 800 | 6.35 | — | 34 |
| R&H U-45 | Hold | 100 | 600 | 6.35 | — | 34 |
| Arden R90 | Hold | 66 | 909 | 6.223 | — | 36 |
| Sentinel 5.56 | Hold | 87.5 | 686 | 6.096 | — | 46 |
| Rafale 5.56 | Hold | 82.5 | 727 | 6.096 | — | 46 |
| KZ-47 | Hold | 95.5 | 628 | 5.6134 | — | 48 |
| Kestrel M4 | Hold | 87.5 | 686 | 5.842 | — | 46 |
| Kron 552 | Hold | 82.5 | 727 | 5.969 | 5.08 | 46 |
| Bauer A-77 | Hold | 82.5 | 727 | 6.096 | 6.096 | 46 |
| Bauer Recon | Hold | 1250 | 48 | 6.604 | 5.588 | 51 |
| Apex .338 | Hold | 1450 | 41 | 5.334 | 3.81 | 55 |
| R&H 308 Auto | Hold | 250 | 240 | 5.334 | 3.81 | 51 |
| Kron 550 DMR | Hold | 250 | 240 | 5.334 | 3.81 | 51 |
| Arden SAW-249 | Hold | 100 | 600 | 5.588 | — | 50 |

<!-- /handling -->

Run speeds are level-ground targets. Walking multiplies speed by 0.52, crouching by 0.333, and both modifiers can apply together. Shot sound is the nominal radius of the gunshot cue used for hearing. Other sounds, such as a nearby impact, can still give you away.

- **Switching in solo.** Each gun keeps its own firing interval while holstered. Fire the Apex, switch to a loaded pistol and you can use the pistol as soon as it is ready. Return to the Apex 0.30 s after that first shot and you still have 1.15 s to wait. A pistol keeps the same timer with or without a shield. An item can be usable before its draw animation ends.
- **Tapping in solo.** A quick press and release between frames counts as a tap. A tap exactly at the end of the firing interval counts. A tap before the gun is ready expires, so press again to fire.
- **Switching in multiplayer.** A live weapon change normally takes 0.32 s before you can act. The previous shot’s cooldown can last longer.

### Running with the knife

Press **3** to draw the Combat Knife for the fastest run in solo and Frimas multiplayer. Players and bots reach **6.86 m/s**, about **8% faster** than with a pistol. The speed bonus applies only while the knife is selected. A knife paired with a drawn [Ballistic Shield](#knife-and-shield) uses the shield’s speed.

The comparison starts from rest on level ground with the weapon already drawn. Times include acceleration at 60 ticks per second and exclude weapon changes. All six pistols match the Covert. The Bauer Recon is unscoped.

<!-- knife-movement -->

| Weapon drawn | Run (m/s) | Walk (m/s) | Crouch (m/s) | 30 m from rest | Time saved with knife |
| --- | ---: | ---: | ---: | ---: | ---: |
| Combat Knife | 6.86 | 3.5672 | 2.2844 | 4.47 s | — |
| Bauer Recon | 6.604 | 3.4341 | 2.1991 | 4.63 s | 0.17 s |
| R&H .45 Covert | 6.35 | 3.302 | 2.1145 | 4.82 s | 0.35 s |
| Kestrel M4 | 5.842 | 3.0378 | 1.9454 | 5.22 s | 0.75 s |
| KZ-47 | 5.6134 | 2.919 | 1.8693 | 5.43 s | 0.97 s |
| Apex .338 | 5.334 | 2.7737 | 1.7762 | 5.70 s | 1.23 s |

<!-- /knife-movement -->

On a clear route, draw your gun again before you reach a corner. In Frimas, the 0.32 s draw delay can take up most of the time you saved over a pistol on a 30 m run.

## Damage by distance

Read each cell as **unarmored / full vest**, in HP lost to one direct chest hit. For shotguns the figures are **per pellet**. For bursts they are **per bullet**. A dash means the target is beyond the shot’s limit. Zoom changes where shots land or how quickly you can fire, while damage per hit stays the same.

<!-- damage -->

| Weapon and mode | 10 m | 25 m | 50 m | 100 m |
| --- | ---: | ---: | ---: | ---: |
| Volk 9x19 | 19.93 / 10.46 | 14.19 / 7.45 | 8.05 / 4.23 | 2.60 / 1.36 |
| Volk 9x19 · burst 1 | 19.93 / 10.46 | 14.19 / 7.45 | 8.05 / 4.23 | 2.60 / 1.36 |
| Volk 9x19 · burst 2–3 | 23.01 / 12.08 | 20.32 / 10.67 | 16.51 / 8.67 | 10.91 / 5.73 |
| R&H .45 Covert | 28.24 / 14.12 | 21.38 / 10.69 | 13.44 / 6.72 | 5.31 / 2.66 |
| R&H .45 Covert · suppressed | 24.92 / 12.46 | 18.86 / 9.43 | 11.86 / 5.93 | 4.69 / 2.34 |
| Kron P-28 | 26.84 / 16.78 | 20.62 / 12.89 | 13.29 / 8.31 | 5.52 / 3.45 |
| Falcon .50 | 45.74 / 34.31 | 35.67 / 26.75 | 23.56 / 17.67 | 10.28 / 7.71 |
| Moretti Twin .40 | 28.70 / 15.07 | 20.43 / 10.73 | 11.60 / 6.09 | 3.74 / 1.96 |
| Arden 5.7 | 18.17 / 13.62 | 15.72 / 11.79 | 12.36 / 9.27 | 7.64 / 5.73 |
| Moretti 12G | 17.38 / 8.69 | 13.44 / 6.72 | 6.88 / 3.44 | — |
| Moretti Auto-12 | 17.42 / 8.71 | 13.54 / 6.77 | 7.08 / 3.54 | — |
| M-10 Micro | 24.80 / 11.78 | 19.62 / 9.32 | 13.28 / 6.31 | 6.08 / 2.89 |
| Bauer S-9 | 17.60 / 8.80 | 14.52 / 7.26 | 10.55 / 5.27 | 5.56 / 2.78 |
| R&H Sub-5 | 22.66 / 11.33 | 18.45 / 9.22 | 13.09 / 6.54 | 6.59 / 3.29 |
| R&H U-45 | 25.66 / 12.83 | 20.30 / 10.15 | 13.73 / 6.87 | 6.29 / 3.14 |
| Arden R90 | 19.07 / 14.31 | 16.51 / 12.38 | 12.98 / 9.74 | 8.03 / 6.02 |
| Sentinel 5.56 | 29.53 / 22.88 | 28.83 / 22.34 | 27.71 / 21.47 | 25.59 / 19.83 |
| Rafale 5.56 | 29.05 / 20.34 | 27.68 / 19.38 | 25.55 / 17.88 | 21.75 / 15.23 |
| Rafale 5.56 · burst 1 | 32.92 / 23.05 | 31.37 / 21.96 | 28.95 / 20.27 | 24.65 / 17.26 |
| Rafale 5.56 · burst 2–3 | 29.05 / 20.34 | 27.68 / 19.38 | 25.55 / 17.88 | 21.75 / 15.23 |
| KZ-47 | 35.43 / 27.46 | 34.60 / 26.81 | 33.25 / 25.77 | 30.71 / 23.80 |
| Kestrel M4 | 31.24 / 21.87 | 30.14 / 21.10 | 28.38 / 19.87 | 25.18 / 17.62 |
| Kestrel M4 · suppressed | 31.69 / 22.19 | 29.83 / 20.88 | 26.97 / 18.88 | 22.03 / 15.42 |
| Kron 552 | 31.83 / 22.28 | 30.14 / 21.10 | 27.53 / 19.27 | 22.96 / 16.08 |
| Bauer A-77 | 30.99 / 21.69 | 29.53 / 20.67 | 27.25 / 19.07 | 23.20 / 16.24 |
| Bauer Recon | 73.82 / 62.74 | 72.08 / 61.26 | 69.27 / 58.88 | 63.97 / 54.37 |
| Apex .338 | 114.09 / 111.24 | 112.75 / 109.93 | 110.54 / 107.78 | 106.25 / 103.59 |
| R&H 308 Auto | 78.74 / 64.96 | 76.88 / 63.43 | 73.88 / 60.95 | 68.23 / 56.29 |
| Kron 550 DMR | 68.90 / 49.95 | 67.27 / 48.77 | 64.65 / 46.87 | 59.71 / 43.29 |
| Arden SAW-249 | 31.24 / 23.43 | 30.14 / 22.60 | 28.38 / 21.29 | 25.18 / 18.88 |

<!-- /damage -->

At 25 m a **KZ-47** chest hit takes 34.60 HP without armor or 26.81 HP through a full vest. Three bare chest hits or four protected chest hits take down a 100 HP opponent. The game keeps fractions even if the HUD rounds them.

### Hits to eliminate

Each pair gives **bare / full vest** chest hits needed against 100 HP in the default firing mode. Count individual pellets for the two shotguns. The last column is the shortest time from the first shot to the lethal shot against a vest at 25 m. It assumes perfect aim, maximum cadence, no cover and every pellet landing on the chest. In a match, spread makes that last assumption especially unlikely at range.

<!-- hits -->

| Weapon | 10 m | 25 m | 50 m | Earliest at 25 m vs vest (ms) |
| --- | ---: | ---: | ---: | ---: |
| Volk 9x19 | 6 / 10 | 8 / 14 | 13 / 24 | 1950 |
| R&H .45 Covert | 4 / 8 | 5 / 10 | 8 / 15 | 1350 |
| Kron P-28 | 4 / 6 | 5 / 8 | 8 / 13 | 1050 |
| Falcon .50 | 3 / 3 | 3 / 4 | 5 / 6 | 675 |
| Moretti Twin .40 | 4 / 7 | 5 / 10 | 9 / 17 | 675 |
| Arden 5.7 | 6 / 8 | 7 / 9 | 9 / 11 | 1200 |
| Moretti 12G | 6 / 12 | 8 / 15 | 15 / 30 | 875 |
| Moretti Auto-12 | 6 / 12 | 8 / 15 | 15 / 29 | 500 |
| M-10 Micro | 5 / 9 | 6 / 11 | 8 / 16 | 700 |
| Bauer S-9 | 6 / 12 | 7 / 14 | 10 / 19 | 910 |
| R&H Sub-5 | 5 / 9 | 6 / 11 | 8 / 16 | 750 |
| R&H U-45 | 4 / 8 | 5 / 10 | 8 / 15 | 900 |
| Arden R90 | 6 / 7 | 7 / 9 | 8 / 11 | 528 |
| Sentinel 5.56 | 4 / 5 | 4 / 5 | 4 / 5 | 350 |
| Rafale 5.56 | 4 / 5 | 4 / 6 | 4 / 6 | 412.5 |
| KZ-47 | 3 / 4 | 3 / 4 | 4 / 4 | 286.5 |
| Kestrel M4 | 4 / 5 | 4 / 5 | 4 / 6 | 350 |
| Kron 552 | 4 / 5 | 4 / 5 | 4 / 6 | 330 |
| Bauer A-77 | 4 / 5 | 4 / 5 | 4 / 6 | 330 |
| Bauer Recon | 2 / 2 | 2 / 2 | 2 / 2 | 1250 |
| Apex .338 | 1 / 1 | 1 / 1 | 1 / 1 | 0 |
| R&H 308 Auto | 2 / 2 | 2 / 2 | 2 / 2 | 250 |
| Kron 550 DMR | 2 / 3 | 2 / 3 | 2 / 3 | 500 |
| Arden SAW-249 | 4 / 5 | 4 / 5 | 4 / 5 | 400 |

<!-- /hits -->

The Kron 550 DMR illustrates why fractions matter. Two protected hits at 10 m deal just under 100 HP combined, so a third hit is needed.

### One-hit ranges

These are approximate maximum distances for a single bullet against **100 HP**, with no cover. Helmet and vest columns assume 100 armor. The figures assume the bullet lands in the named zone. They do not predict the chance of hitting it.

<!-- lethal -->

| Weapon and mode | Bare head (m) | Helmet (m) | Bare chest (m) | Vest (m) |
| --- | ---: | ---: | ---: | ---: |
| R&H .45 Covert | 16.57 | — | — | — |
| R&H .45 Covert · suppressed | 9.82 | — | — | — |
| Kron P-28 | 14.05 | — | — | — |
| Falcon .50 | 46.41 | 29.08 | — | — |
| Moretti Twin .40 | 16.10 | — | — | — |
| M-10 Micro | 9.50 | — | — | — |
| R&H Sub-5 | 2.86 | — | — | — |
| R&H U-45 | 11.67 | — | — | — |
| Sentinel 5.56 | 114.61 | — | — | — |
| Rafale 5.56 | 56.72 | — | — | — |
| Rafale 5.56 · burst 1 | 95.66 | — | — | — |
| Rafale 5.56 · burst 2–3 | 56.72 | — | — | — |
| KZ-47 | Full range | 68.99 | — | — |
| Kestrel M4 | 102.93 | — | — | — |
| Kestrel M4 · suppressed | 68.74 | — | — | — |
| Kron 552 | 76.58 | — | — | — |
| Bauer A-77 | 76.80 | — | — | — |
| Bauer Recon | Full range | Full range | — | — |
| Apex .338 | Full range | Full range | 176.61 | 144.62 |
| R&H 308 Auto | Full range | Full range | — | — |
| Kron 550 DMR | Full range | Full range | — | — |
| Arden SAW-249 | 102.93 | — | — | — |

<!-- /lethal -->

A dash means the hit cannot eliminate a player at any positive distance. Every Volk bullet, in either mode, reaches 100 bare-head damage only at zero distance. The other single-projectile guns omitted from the table fall short even at zero distance. Shotgun pellets resolve separately. At 10 m the 12G needs six bare chest pellets from its nine, while the Auto-12 needs all six.

## Ballistics

Shots resolve instantly along a line from the player’s eye. There is no bullet flight time, drop or wind correction. A shotgun fires multiple independent lines. Each stops at the first body it reaches. Smoke obscures the view but lets shots pass.

<!-- ballistics -->

| Weapon | Base × pellets | Max (m) | Retained / 12.7 m | HP through armor | Exits | Entry (m) | Power |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Volk 9x19 | 25 × 1 | 208.0768 | 75% | 52.5% | 0 | — | — |
| R&H .45 Covert | 34 × 1 | 104.0384 | 79% | 50% | 0 | — | — |
| Kron P-28 | 32 × 1 | 104.0384 | 80% | 62.5% | 0 | — | — |
| Falcon .50 | 54 × 1 | 104.0384 | 81% | 75% | 1 | 25.4 | 30 |
| Moretti Twin .40 | 36 × 1 | 208.0768 | 75% | 52.5% | 0 | — | — |
| Arden 5.7 | 20 × 1 | 104.0384 | 88.5% | 75% | 0 | — | — |
| Moretti 12G | 20 × 9 | 76.2 | Linear | 50% | 0 | — | — |
| Moretti Auto-12 | 20 × 6 | 77.4192 | Linear | 50% | 0 | — | — |
| M-10 Micro | 29 × 1 | 208.0768 | 82% | 47.5% | 0 | — | — |
| Bauer S-9 | 20 × 1 | 208.0768 | 85% | 50% | 0 | — | — |
| R&H Sub-5 | 26 × 1 | 208.0768 | 84% | 50% | 0 | — | — |
| R&H U-45 | 30 × 1 | 208.0768 | 82% | 50% | 0 | — | — |
| Arden R90 | 21 × 1 | 208.0768 | 88.5% | 75% | 0 | — | — |
| Sentinel 5.56 | 30 × 1 | 208.0768 | 98% | 77.5% | 1 | 101.6 | 35 |
| Rafale 5.56 | 30 × 1 | 208.0768 | 96% | 70% | 1 | 101.6 | 35 |
| KZ-47 | 36 × 1 | 208.0768 | 98% | 77.5% | 1 | 127 | 39 |
| Kestrel M4 | 32 × 1 | 208.0768 | 97% | 70% | 1 | 101.6 | 35 |
| Kron 552 | 33 × 1 | 208.0768 | 95.5% | 70% | 1 | 101.6 | 35 |
| Bauer A-77 | 32 × 1 | 208.0768 | 96% | 70% | 1 | 101.6 | 35 |
| Bauer Recon | 75 × 1 | 208.0768 | 98% | 85% | 2 | 127 | 39 |
| Apex .338 | 115 × 1 | 208.0768 | 99% | 97.5% | 2 | 203.2 | 45 |
| R&H 308 Auto | 80 × 1 | 208.0768 | 98% | 82.5% | 2 | 127 | 39 |
| Kron 550 DMR | 70 × 1 | 208.0768 | 98% | 72.5% | 1 | 101.6 | 35 |
| Arden SAW-249 | 32 × 1 | 208.0768 | 97% | 75% | 1 | 101.6 | 35 |

<!-- /ballistics -->

**Base × pellets** gives damage per projectile and how many leave the gun. **Max** is the trace limit. **Retained** is the fraction of damage left after each 12.7 m. **HP through armor** is the fraction of damage that reaches health on a protected hit while enough armor remains. A larger percentage favors the shooter. The last three columns apply to [cover](#cover-penetration).

| Projectile | Damage at distance d in metres, before cover, hit zone and armor |
|---|---|
| Bullet | `base × retention^(d / 12.7)` using the retained percentage as a fraction, e.g. 0.98 for 98% |
| Shotgun pellet | Base × (1 − d / max range) |
| Beyond the listed maximum | Zero |

### Hit zones and armor

| Zone | Standing centre | Crouched centre | Depth | Damage | Protection |
|---|---:|---:|---:|---:|---|
| Head | 1.48–1.8288 m | 0.91–1.26 m | 0.36 m | 4× | Helmet with armor remaining |
| Chest | 1.02–1.48 m | 0.64–0.91 m | 0.58 m | 1× | Vest |
| Stomach | 0.72–1.02 m | 0.43–0.64 m | 0.50 m | 1.25× | Vest |
| Legs | 0.04–0.72 m | 0.04–0.43 m | 0.46 m | 0.75× | None |

Heights are measured from the feet along the centre of a standard operator. The first volume the shot intersects determines the hit. Shoulder and arm hits count as chest hits. The outer part of a tucked knee counts as a leg hit, even beside the abdomen. The VIP's raised hands use chest damage.

The eight operator skins share the same collision profile in solo and multiplayer. Seven horizontal bands follow the sprite's eight viewing directions. For example, standing operators span 68 cm across the shoulders and 82 cm across the arms from the front. From the side, the head reaches 30 cm forward and 12 cm back when standing, or 29 cm forward and 12 cm back when crouched. The VIP has separate standing and crouched profiles. Hostages have their own sizes and poses. These shapes approximate the body throughout movement. Weapons and bags have no dedicated damage volume.

The multiplayer host records orientation as well as position and posture for lag compensation. A steady shooter’s eyes are **1.68 m** above the feet when standing and **0.762 m** when crouched. The view eases between those heights as you change stance. The separate 0.9144 m movement hull still controls clearance under low obstacles.

For a protected hit, multiply the damage after distance, cover and hit zone by the weapon’s armor percentage. The vest spends **one armor point for every two HP prevented**. If you have only 3 armor left, the vest can save at most 6 HP on that hit. A helmet uses the same pool. The hit that spends the last point still benefits from protection. At zero armor you lose the helmet. Buying a vest alone restores torso protection only.

### Blast protection

Frag grenades and C4 use the same rule for players and bots, including in training. First work out [frag damage](#grenades) or [C4 damage](#c4-and-defusal) at your distance. A vest saves **up to half** that damage, with each armor point saving **2 HP**. A helmet adds no blast protection.

**HP lost** = raw damage − min(raw damage ÷ 2, armor × 2). The game keeps fractional HP and armor.

For a blast dealing **80 raw damage**, 19 armor saves 38 HP. The twentieth point saves another 2 HP. Any armor above 20 carries over to the next hit.

<!-- blast-armor -->

| Armor before | HP saved | HP lost | Armor spent | Armor left |
| ---: | ---: | ---: | ---: | ---: |
| 0 | 0 | 80 | 0 | 0 |
| 10 | 20 | 60 | 10 | 0 |
| 18 | 36 | 44 | 18 | 0 |
| 19 | 38 | 42 | 19 | 0 |
| 20 | 40 | 40 | 20 | 0 |
| 21 | 40 | 40 | 20 | 1 |
| 100 | 40 | 40 | 20 | 80 |

<!-- /blast-armor -->

### Cover penetration

**Exits** counts how many solid obstacles a shot can pass through before hitting a player. **Entry** is the maximum cumulative distance at which it can enter another obstacle. Each exit needs a clear path out through the material. When two solid meshes share a face, entering the second solid at that face blocks the exit. Even a powerful gun stops if the wall is too thick.

<!-- materials -->

| Material | Power retained | Damage retained | Max thickness for a Kestrel M4 |
| --- | ---: | ---: | ---: |
| Metal | 15% | 20% | 12.70 cm |
| Concrete | 25% | 50% | 20.32 cm |
| Grate | 50% | 40% | 43.18 cm |
| Vent | 50% | 45% | 43.18 cm |
| Tile | 65% | 30% | 55.88 cm |
| Computer | 40% | 45% | 35.56 cm |
| Wood | 100% | 60% | 88.90 cm |
| Other | 100% | 50% | 88.90 cm |

<!-- /materials -->

1. Multiply the current power by the material’s power fraction and round down. Each remaining unit allows 2.54 cm of travel through that surface along the shot line. Angled shots have farther to travel.
2. After a successful exit, keep the reduced power and multiply damage by the material’s damage fraction. Apply both reductions again at a second obstacle.
3. At each entry, halve the remaining range, then subtract the thickness crossed. Include that thickness in the total distance for damage falloff and the next entry check.

## Spread and recoil

These are **first shots after drawing a fresh weapon**. The four spread columns give the maximum offset in **centimetres at 10 m**, to either side or up and down from the aim point. Run means full speed on the ground. Air means off the ground. Up and side show the first standing recoil in degrees after the shot. Side gives the maximum sideways kick. The two auto snipers can kick anywhere from −0.75° to +0.75°.

<!-- spread -->

| Weapon and mode | Stand | Crouch | Run | Air | Up (°) | Side (°) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Volk 9x19 | 10 | 7.5 | 16.5 | 100 | 2 | 0 |
| Volk 9x19 · burst 1 | 30 | 9.5 | 18.5 | 120 | 2 | 0 |
| R&H .45 Covert | 8 | 6.4 | 18 | 96 | 2 | 0 |
| R&H .45 Covert · suppressed | 12 | 10 | 20 | 104 | 2 | 0 |
| Kron P-28 | 15 | 7.5 | 25.5 | 150 | 2 | 0 |
| Falcon .50 | 13 | 11.5 | 25 | 150 | 2 | 0 |
| Moretti Twin .40 | 12 | 9.6 | 21 | 156 | 2 | 0 |
| Arden 5.7 | 12 | 6 | 20.4 | 120 | 2 | 0 |
| Moretti 12G | 67.5 | 67.5 | 67.5 | 67.5 | 4–6 | 0 |
| Moretti Auto-12 | 72.5 | 72.5 | 72.5 | 72.5 | 3–5 | 0 |
| M-10 Micro | 4.5 | 4.5 | 4.5 | 56.25 | 0.775 | 0.425 |
| Bauer S-9 | 6 | 6 | 6 | 50 | 0.725 | 0.375 |
| R&H Sub-5 | 0 | 0 | 0 | 40 | 0.25 | 0.175 |
| R&H U-45 | 0 | 0 | 0 | 48 | 0.275 | 0.2 |
| Arden R90 | 9 | 9 | 23 | 60 | 0.3 | 0.225 |
| Sentinel 5.56 | 7.5 | 7.5 | 54 | 100 | 0.65 | 0.35 |
| Rafale 5.56 | 14 | 14 | 54 | 100 | 0.625 | 0.375 |
| Rafale 5.56 · burst 1 | 4 | 4 | 44 | 90 | 0.625 | 0.375 |
| KZ-47 | 5.5 | 5.5 | 54 | 120 | 1 | 0.375 |
| Kestrel M4 | 4 | 4 | 49 | 115 | 0.65 | 0.35 |
| Kestrel M4 · suppressed | 5 | 5 | 49 | 115 | 0.65 | 0.35 |
| Kron 552 | 4 | 4 | 50 | 125 | 0.625 | 0.375 |
| Bauer A-77 | 4 | 4 | 49 | 115 | 0.625 | 0.375 |
| Bauer Recon | 32 | 25 | 100 | 225 | 2 | 0 |
| Bauer Recon · scoped | 7 | 0 | 75 | 200 | 2 | 0 |
| Apex .338 | 81 | 80 | 330 | 930 | 2 | 0 |
| Apex .338 · scoped | 1 | 0 | 250 | 850 | 2 | 0 |
| R&H 308 Auto | 26.1 | 25.7 | 28 | 34 | 0.75–1.75 | 0.75 |
| R&H 308 Auto · scoped | 1.1 | 0.7 | 3 | 9 | 0.75–1.75 | 0.75 |
| Kron 550 DMR | 26 | 25.8 | 175 | 34 | 0.75–1.25 | 0.75 |
| Kron 550 DMR · scoped | 1 | 0.8 | 150 | 9 | 0.75–1.25 | 0.75 |
| Arden SAW-249 | 6 | 6 | 64 | 145 | 0.8 | 0.35 |

<!-- /spread -->

Multiply an offset by 2.5 for 25 m or 5 for 50 m. A standing Kestrel M4 starts at 4 cm per axis at 10 m, or 20 cm at 50 m. The game adds two independent uniform samples from 0 to 1 per axis and subtracts one, so hits cluster toward the center. Shotguns also reject samples outside a circle. A zero means the first shot follows the aim line exactly.

- **Auto snipers.** Firing the R&H 308 Auto or Kron 550 DMR without the scope adds 25 cm per axis at 10 m, even after a long pause. On a stationary, standing R&H 308 Auto, either zoom step tightens the opening shot from 26.1 cm to 1.1 cm.
- **Jump shots.** The R&H Sub-5 and U-45 can open with zero spread on the ground, even while running. In the air their minimum offsets at 10 m are 40 cm and 48 cm respectively. Releasing the trigger or reloading in midair still leaves that minimum in effect.

### Follow-up shots

Compare **standing spread in cm at 10 m** at the fastest regular cadence. Start with a fresh gun, hold fire or tap each pistol shot, and keep the snipers scoped whenever possible. These offsets are relative to the current aim line. Recoil moves that line between shots. Shotguns keep their fixed pellet spread, and [three-round bursts](#suppressors-and-bursts) have separate rules. The Falcon needs a reload before shot 10.

**Reset after 5** is a separate test. Fire five shots at the listed cadence, release immediately and stay still. The last column gives the time until the next shot has the same spread as shot 1, rounded up to the next whole millisecond. Zero means spread stays constant. You still have to wait for the [firing interval](#rate-of-fire-and-movement), and the sights may still be moving from recoil.

<!-- series -->

| Weapon and mode | Shot 1 | Shot 2 | Shot 3 | Shot 5 | Shot 10 | Reset after 5 (ms) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Volk 9x19 | 10 | 10 | 14.81 | 24.44 | 40 | 1025 |
| R&H .45 Covert | 8 | 8 | 12.12 | 20.38 | 40 | 900 |
| R&H .45 Covert · suppressed | 12 | 12 | 18.19 | 30.56 | 60 | 900 |
| Kron P-28 | 15 | 15 | 22.87 | 38.62 | 60 | 1025 |
| Falcon .50 | 13 | 13 | 20.96 | 36.89 | — | 1100 |
| Moretti Twin .40 | 12 | 12 | 18.88 | 32.62 | 45 | 1325 |
| Arden 5.7 | 12 | 12 | 16.69 | 26.06 | 41.25 | 775 |
| M-10 Micro | 4.5 | 18.15 | 19.2 | 27.6 | 49.5 | 490 |
| Bauer S-9 | 6 | 16.65 | 17.7 | 26.1 | 42 | 490 |
| R&H Sub-5 | 0 | 18.18 | 18.73 | 20.91 | 30 | 490 |
| R&H U-45 | 0 | 20.19 | 20.76 | 23.05 | 35.43 | 490 |
| Arden R90 | 9 | 20.51 | 21.28 | 24.36 | 41.08 | 490 |
| Sentinel 5.56 | 7.5 | 13.31 | 14.62 | 25.12 | 46.88 | 490 |
| Rafale 5.56 | 14 | 16.09 | 16.74 | 21.95 | 30 | 490 |
| KZ-47 | 5.5 | 9.76 | 10.72 | 18.42 | 34.38 | 490 |
| Kestrel M4 | 4 | 6.09 | 6.73 | 11.82 | 20 | 490 |
| Kestrel M4 · suppressed | 5 | 7.61 | 8.41 | 14.77 | 25 | 490 |
| Kron 552 | 4 | 6.09 | 6.73 | 11.82 | 20 | 490 |
| Bauer A-77 | 4 | 6.09 | 6.74 | 11.95 | 20 | 490 |
| Bauer Recon · scoped | 7 | 7 | 7 | 7 | 7 | 0 |
| Apex .338 · scoped | 1 | 1 | 1 | 1 | 1 | 0 |
| R&H 308 Auto · scoped | 1.1 | 20.63 | 20.63 | 20.63 | 20.63 | 1434 |
| Kron 550 DMR · scoped | 1 | 13.12 | 13.12 | 13.12 | 13.12 | 943 |
| Arden SAW-249 | 6 | 12.17 | 13.37 | 22.97 | 27 | 490 |

<!-- /series -->

### Accuracy recovery

- **Automatic rifles, SMGs and the SAW.** Release the trigger to start recovery. The first step comes after 400 ms, followed by one step every 22.5 ms. Each step removes one shot from the spread calculation, up to 15 shots to recover. Allow 490 ms after five shots, 647.5 ms after twelve, or 715 ms after fifteen or more. The first shot you take after the pause uses the recovered spread. For example, after twelve shots the Kestrel M4 goes from 20 cm back to 4 cm at 10 m.
- **Pistols.** Rapid taps build up a penalty. Release the trigger and leave a longer gap between shots to regain precision. The required pause depends on the pistol and how fast you fired. The table shows the five-shot example.
- **Auto snipers.** The time since the last shot determines the spread of the shot you are about to take. A stationary, scoped Kron 550 DMR opens at 1 cm per axis at 10 m. Shoot again after 0.25 s and that grows to about 13.1 cm. Wait at least 943 ms between shots for opening precision. The R&H 308 Auto needs 1,434 ms.

**After a reload**, use the opening spread for your current stance and fire mode. Standing at 10 m, the M-10 Micro opens at 4.5 cm per axis, the Bauer A-77 at 4 cm and the Rafale at 14 cm in automatic mode or 4 cm in burst mode. A jumping M-10 still opens at 56.25 cm.

**Drawing a replacement** starts a fresh shot sequence, even if the new gun is the same model. Handing control of a Frimas teammate between a player and a bot preserves that teammate’s shot history. [Firing delays](#rate-of-fire-and-movement) still apply.

**Recoil** moves the view after the shot. The remaining kick decays at 10°/s plus half the current angular displacement per second. Moving and jumping can change the kick independently of spread. Airborne, the 12G kicks up 8–11° and the Auto-12 kicks up 7–10°.

## Equipment

Open **O** or **B → 8** for [equipment buy keys](player-manual.md#equipment). Max is the carry limit per player. Equipment has no ADS or scope. See [Zoom and crosshairs](#zoom-and-crosshairs) for each reticle. **N/A** means the item has no independent aiming view.

<!-- equipment -->

| Item | Sold or issued to | Price | Max | Draw or use | Hip crosshair | Use and limits |
| --- | --- | --- | --- | --- | --- | --- |
| Combat Knife | Both | Issued | 1 | 3 | Dot only | Run at 6.86 m/s with the knife drawn. Slash for reach or stab for damage. A stab from behind triples base damage. |
| Ballistic Shield | Spec-Ops | $2,200 | 1 | 1 | Dynamic with pistol, dot only with knife | Solo only. Right-click to raise or lower. The pose takes ⅓ s. Lower to attack. |
| Frag Grenade | Both | $300 | 1 | 4 | Four fixed marks | Cover blocks the blast if it shields a point 0.80 m above the feet (0.40 m crouched). |
| Stun Grenade | Both | $200 | 2 | 4 | Four fixed marks | Turn away to reduce exposure. Bots lose sight above 50% opacity. Blind kill credit applies above 8%. |
| Smoke Grenade | Both | $300 | 1 | 4 | Four fixed marks | Screens a crossing for 21 s. Bullets pass through. |
| Ballistic Vest | Both | $650 | 1 | Passive | N/A | Restores armor to 100. Protects chest and stomach. |
| Vest + Helmet | Both | $1,000 | 1 | Passive | N/A | Adds head protection while armor remains. |
| NVG | Both | $1,250 | 1 | N | N/A | Solo only. Toggle night vision without putting your weapon away. |
| C4 | Mercs | Issued | 1 | 5 or E | None | Bomb defusal. Plant in 3 s. Standard fuse 35 s, Legacy 45 s. |
| Defusal Kit | Spec-Ops | $200 | 1 | E | N/A | Bomb defusal. Cuts defuse time from 10 s to 5 s. No reticle while defusing. |

<!-- /equipment -->

**Armor shopping.** Players and bots pay the same prices. A helmet costs $350 if your vest is full. If you still have a helmet, $650 restores damaged armor. Once armor reaches zero the full set costs $1,000 again. The shop blocks duplicate purchases of intact armor.

**Defusal Kit.** The kit activates automatically. Pressing 5 with the kit shows its prompt and leaves your current item equipped. The reticle disappears during a defuse, with or without a kit.

**Built-in tools.** Night vision has no battery timer. On the [Hybrid radar](player-manual.md#radar-and-hud), Spec-Ops can press U during play for a sweep from their current position. The ring travels at 38 m/s out to 68 m and lasts about 1.79 s. The radar retains a last known contact for 2 s. Online, the sweep can only show positions available to the client.

### Knife and shield

For running, walking and crouching speeds, see [Running with the knife](#running-with-the-knife).

<!-- knife -->

| Combat Knife attack | Control | Reach | Base damage | Recovery on hit | Recovery on miss |
| --- | --- | ---: | ---: | ---: | ---: |
| Opening slash or more than 0.8 s since the last slash | Left-click | 1.2192 m | 20 | 0.40 s | 0.35 s |
| Repeat slash | Left-click | 1.2192 m | 15 | 0.40 s | 0.35 s |
| Stab | Right-click | 0.8128 m | 65 | 1.10 s | 1.00 s |
| Stab from behind | Right-click | 0.8128 m | 195 | 1.10 s | 1.00 s |

<!-- /knife -->

Aim directly at the target. Solid walls stop the attack. A miss counts toward the repeat-slash window. Switching away and back keeps the recovery time and slash history. For a backstab, your attack and the target’s facing direction must point within about 36.9° of each other horizontally. Knife hits use head (4×) or body (1×). Protected hits pass 85% of the damage to health. In solo, allow 0.15 s after selecting the knife before attacking.

| Ballistic Shield | What changes |
|---|---|
| Draw with 1 | Takes the primary slot. Pair it with the knife or a single pistol. The Moretti Twin .40 is incompatible. |
| Right-click | Changes the block state immediately. The pose takes one third of a second in either direction. Wait for it to finish before toggling again, firing or reloading. |
| Raised | Run at 4.572 m/s. Blocks incoming frontal shots across a 0.92 × 1.30 m rectangle, centered 1.05 m above your feet and 0.45 m ahead. Flanks, exposed body parts and blasts remain dangerous. |
| Lowered | Run at 6.35 m/s. Left-click for a single pistol shot or a slash. R uses the pistol’s usual reload time. The Covert keeps its suppressor setting. There is no burst, stab or ordinary ADS with the shield drawn. |

### Grenades

Press **4** to cycle frag → stun → smoke. Hold left-click to pull the pin, then release to throw. A quick tap still waits for the **0.98 s** pin pull. The **1.50 s** fuse starts at launch, however long you hold. Allow **0.77 s** for recovery before firing, reloading or throwing again. Changing weapons cannot shorten that delay.

At 60 ticks per second, a quick throw takes **59 ticks** from pin to release and **47 more ticks** until a shot is possible. If you take over a bot before release, the grenade stays in its inventory. After release, the grenade stays in flight and you inherit the remaining recovery time.

**Early throws in solo.** Once the grenade is equipped, either mouse button works. A new tap or hold during the first **0.15 s** starts the pin pull as soon as that delay ends. A tap throws automatically after the pin pull. Keep holding to choose the release time. A button held over from the previous weapon does nothing. Switching away, pausing or losing focus cancels a pending throw.

| Item | Reach and timing | Effect |
|---|---|---|
| Frag Grenade | 8.89 m blast radius | Up to 100 damage. A solid obstruction between blast and target stops it. You can hurt yourself. |
| Stun Grenade | 38.10 m radius, clear line to the eyes | Up to 2.67 s at peak brightness followed by up to 12 s of fading. Affects the thrower too. |
| Smoke Grenade | 3 m radius, 1.2 s to expand, 21 s total | Once the fuse expires, waits until within 0.12 m of the ground and moving below 1 m/s. Cloud center is 0.85 m above the canister. Sight checks use the inner 92% of its growing radius. |

**Throw arc.** Level aim launches the canister 10° upward at 15.24 m/s. Aim changes launch speed up to 19.05 m/s before adding your own velocity. Gravity is 10.16 m/s². Bounces reverse 45% of the speed perpendicular to the surface. Floor bounces retain 76% of horizontal speed. Use H at Proving Grounds to preview the arc.

**Frag damage.** Multiply 100 by (1 − distance / 8.89) inside the radius. For every player and bot, measure the straight line from the blast to **0.80 m above the feet when standing** or **0.40 m when crouched**. The game checks stance at detonation. Solid cover crossing that line stops the damage, even if you can see the blast over it. Apply [blast protection](#blast-protection) to the remaining damage. At 4 m, a clear blast costs about **55.01 HP bare or 27.50 HP with full armor**.

**Flash exposure.** A clear path to the eyes, distance and view direction determine brightness. Looking up or down matters. Overlapping flashes use the brightest current effect. You can still fire while flashed.

- **Above 50% opacity**, bots lose visual targeting and automatic spotting stops. As the flash fades past that threshold, bots can see targets again.
- **Above 8% opacity**, a kill can still count as a blind kill. A faint flash at 20 m can qualify for this credit without interrupting a bot’s aim.

Each row gives the time above the indicated threshold.

<!-- flash -->

| Distance to flash | Effect | Looking at it | Side-on | Looking away |
| --- | --- | ---: | ---: | ---: |
| 10 m | Sight blocked (>50%) | 5.79 s | 0 s | 0 s |
| 10 m | Blind kill credit (>8%) | 10.83 s | 5.19 s | 0.26 s |
| 20 m | Sight blocked (>50%) | 0 s | 0 s | 0 s |
| 20 m | Blind kill credit (>8%) | 5.16 s | 2.33 s | 0 s |

<!-- /flash -->

### C4 and defusal

| Setting | Plant | Fuse | Defuse / with kit | Blast radius | Peak damage |
|---|---:|---:|---:|---:|---:|
| Chokepoint rounds and Frimas multiplayer | 3 s | 35 s | 10 / 5 s | 20 m | 500 |
| Legacy Rules | 3 s | 45 s | 10 / 5 s | 20 m | 500 |
| Proving Grounds practice drill | 3 s | 45 s | 10 / 5 s | 44.45 m | 500 |

- **Plant.** One Merc starts with the C4. At a valid site, stop and hold E to draw and plant it, or hold fire with it drawn. The plant timer begins when the device is ready. With the C4 drawn, press G or Backspace to drop it. Mercs can recover C4 and Spec-Ops can recover kits within 1.6 m with a clear path.
- **Defuse.** Stay within 0.8 m horizontally, keep a clear view and aim within 60° of the device. Hold E without moving. Releasing or moving resets progress. A tie with the fuse goes to the explosion.
- **Match blast.** C4 affects both teams through cover. Damage falls linearly from 500 to zero at 20 m, measured in 3D from the device to the player’s feet. At 15 m, the blast deals 125 raw damage. With [full armor](#blast-protection) you lose 62.5 HP and 31.25 armor. At 100 HP the lethal radius is about 16 m without armor or 12 m with 100 armor.
- **Practice only.** In the Retake Pit drill, hold fire on the marked floor to plant. Hold E within 2.4 m in clear sight to defuse. You start with a kit. The practice blast uses the larger radius above and the frag armor rule. A team match on Proving Grounds uses match rules.

## Using the data

The [CSV](weapon-reference.csv) puts the figures in one table. Filter **Mode** to **Standard** for one row per item. Extra rows cover suppressors, bursts, scoped handling, knife attacks and C4 rules. Blank numeric cells indicate an inapplicable value or an out-of-range shot.

- Scope columns list the available steps. Use **Scoped** rows for changes to speed, cadence and spread.
- Burst cycle and RPM assume repeated three-round bursts. Gun damage is per projectile. The two damage ratios use fractions (0.75 means 75%). Chest hit counts and ideal times cover **Standard** mode, with individual pellets counted for shotguns.
- **Standard** for the knife means opening slash. Equipment recovery is measured after a hit or throw. **Action** covers the named interaction, such as pulling the pin, raising the shield or planting.

[Back to the player manual](player-manual.md) · [Try the drills](player-manual.md#proving-grounds) · [Back to strengths and sights](#strengths-and-sights)
