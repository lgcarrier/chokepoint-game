# Chokepoint player manual

[Gameplay](#gameplay) · [Operators](#operators) · [Controls](#controls) · [Radar](#radar-and-hud) · [Buying](#buying) · [Weapons](#weapons) · [Equipment](#equipment) · [Radio commands](#radio-commands) · [Proving Grounds](#proving-grounds)

[Start the game locally](../README.md#play-locally), then open the [main menu](http://127.0.0.1:8768/). This guide uses the English menu names. Change the language under **Options → Language**.

| I want to… | Choose |
|---|---|
| Try the controls and every weapon | **Learn to Play → Enter training grounds** |
| Play a full 5v5 match | **Play Solo** → mode → map → side → **Enter match** |
| Play 1v1 or choose uneven teams | Choose a map and side → **Custom match** → select both team sizes → **Apply** |
| Play a single round with a briefing | **Extras → Solo missions** → mission → **Enter match** |
| Watch both teams play | **Play Solo** → mode → map → **Spectate → Watch match** |

For a guided start, try [your first round on Frimas](../README.md#your-first-round).

## Gameplay

In a standard match, you play alongside four bots against five bots. Each round starts with six seconds to buy gear and give orders before anyone moves. You have **one life per round**. If you die, you can [watch your teammates](#spectating) until the next round.

The first team to win **16 rounds** wins the match. After round 15, you switch sides and keep your score. A 15–15 finish is a draw. At the end, press **R** to play again or choose **Change map**.

Choose **Match rules** on the mode’s map list before opening a map. The game remembers your choice for each mode.

| Mode | Chokepoint | Legacy Rules | Who wins if time runs out? |
|---|---|---|---|
| Bomb defusal | 1:45 | 5:00 | Spec-Ops if the Mercs haven’t planted the C4 |
| C4 countdown after planting | 35 seconds | 45 seconds | Mercs if the C4 detonates |
| Hostage rescue | 3:00 | 5:00 | Mercs |
| VIP Escort | 3:00 | 5:00 | Mercs |

Eliminating the other team also wins the round, with one crucial exception. **Once the C4 is planted, Spec-Ops must defuse it even if every Merc is dead.**

### Custom matches

Select a map and side, then open **Custom match** before deploying. The first number counts Spec-Ops and the second counts Mercs. Your operator counts toward your side. For example, **2v5** on Spec-Ops gives you one teammate against five opponents. As a spectator, all seven operators are bots. Both **Scripted** and **ML (V3-B)** work with custom teams.

Choose what happens **After elimination**.

| Setting | How to play |
|---|---|
| **Spectate** (default) | Follow surviving teammates until the round ends. |
| **Choose teammate** | Follow an ally, then press **Y** or tap **Take control**. |
| **Automatic** | After a short delay you take over a surviving ally. |

A takeover keeps the ally’s position, health, armor, money, ammunition and equipment. You can take over again while another teammate lives and the round is still active. A reload, plant or defuse in progress needs to be restarted. Each operator keeps their own scoreboard row. If recording is enabled, each life gets its own clip. You return to your original operator next round.

**Apply** saves the choices for this match. **Reset → Apply** restores 5v5 and Spectate. Replaying the last match restores its setup. A fresh map selection starts with the default lineup. Both squads change sides together at halftime. Briefed solo missions keep their assigned side and end after one round.

### Bomb defusal

**Mercs** start with one randomly chosen C4 carrier. Hold **Tab** to find the C4 badge on your team. If a teammate carries it, cover them. If they drop it, follow the pink square and move close to recover it. Press **E** if prompted.

As the carrier, enter **A** or **B** and look for the plant prompt. Stop moving and hold **E** to draw the C4 and plant it. Planting takes 3 seconds once the device is ready. The fuse replaces the round clock. Keep Spec-Ops away from the device until it explodes.

**Spec-Ops** defend both sites. After a plant, check the site name below the radar and listen for beeps. Get close, face the device and hold **E** for **10 seconds**, or **5 seconds** with a Defusal Kit. Moving or releasing **E** resets progress. If a teammate is already defusing, cover them.

### Hostage rescue

**Spec-Ops** must bring every hostage into a rescue zone. Face a hostage at close range and hold **E** for 0.6 seconds. Repeat for each person you want to lead. Check the **Escorting** count, then walk far enough into the zone for the last hostage to cross. If an escort dies, another teammate can recruit the stranded hostages.

**Mercs** guard the hostages and block the rescue routes. Friendly fire is off, but either side can hurt hostages. Each point of hostage damage costs $20, with an additional $2,500 penalty for a kill. If a hostage dies, Spec-Ops can still win by eliminating the Mercs.

### VIP Escort

**Spec-Ops** lead the VIP to an extraction vehicle. The VIP follows you automatically and changes escorts if you die. Check the briefing for the exits on this map. Stay at the vehicle until the VIP crosses the boundary.

Choose **Play as VIP** to control the VIP yourself. Stay with your escort and enter the marked exit. **Mercs** win by killing the VIP or preventing extraction until time runs out.

### Solo missions

The 32 official solo missions each last one round. The briefing assigns your side and may change where you start or which sites you can use. You still have teammates, a buy menu and team radio. For example, in **Meltdown Retake** on Isotope, you start live play with a kit and the bomb already ticking at B.

## Operators

Choose a side, then click one of the four operators below the team buttons. The selected operator holds a Kestrel M4 for Spec-Ops or a KZ-47 for Mercs. The rifle is a preview only. You still start with your team's usual equipment.

In solo play, press **Esc** to change operators in the pause menu. The game remembers a choice for each side. Your uniform changes your appearance, including the hands and sleeves you see. All four operators on a side share its weapons, movement and health.

![Spec-Ops, Mercs and the VIP in roster order](../assets/vintage/ui/portraits.png)

| Portraits from left to right | Operators | Starting pistol |
|---|---|---|
| Spec-Ops (OPS) · 1–4 | GI-7, Sonder-9, C-Squadron, NAVTAC | R&H .45 Covert |
| Mercs (MRC) · 5–8 | Jackal Crew, Red Cell, Free Rifles, Cold Front | Volk 9x19 |
| VIP · 9 | The person being escorted | R&H .45 Covert when you play as VIP |

Choose **Play as VIP** to see the VIP lineup. There’s currently one VIP, selected automatically. Your Spec-Ops and Mercs choices stay saved separately. You can try all nine appearances at Proving Grounds.

## Controls

| Action | Keyboard and mouse |
|---|---|
| Move and look | **W A S D** and mouse |
| Walk quietly, crouch or jump | Hold **Shift** to walk, hold **Ctrl** to crouch, press **Space** to jump |
| Fire and reload | Left-click to fire, **R** to reload |
| Aim or change weapon mode | Hold right-click to aim, tap it to cycle sniper zoom. **T** changes [weapon modes](#weapon-modes). |
| Switch firearms | **1–9** or **0** by [weapon group](#weapons) |
| Draw knife or cycle gear | **V** for the knife, **Q** to cycle equipment, **N** for night vision |
| Interact | **E** to pick up, hold **E** to plant, defuse or escort |
| Drop | **G** with a gun, shield or C4 equipped |
| Buy | **B** for the shop, **O** for equipment |
| Use team radio | **Z**, **X** or **C**, then a [command number](#radio-commands) |
| Check the match | Hold **Tab** for scores or **Alt** for a wider radar view |
| Pause | **Esc** or **P**. Choose **Resume** to recapture the mouse. |

On a **touchscreen**, move with your left thumb and look with your right. Use **FIRE**, **AIM**, **RLD** and **JUMP** on screen. Hold **USE** for objectives and tap **B Buy** to shop.

With a **standard gamepad**, use the sticks to move and look, the left trigger to aim and the right trigger to fire. **A** jumps, **B** crouches, **X** reloads and **Y** interacts.

### Spectating

Press **Space** for the next player or **Shift + Space** for the previous one. **V** switches cameras, **I** toggles stats and **H** hides or shows the display. Hold **Tab** for a quick look at team stats. After dying you can follow surviving teammates in first or third person. If you entered as a spectator, select **Both teams** to unlock **Ghost**. Fly with **W A S D**, rise with **E** and descend with **Q**.

On a touchscreen, tap the arrows or pick a player by name. Use the stats button to open or close the team tables. In Ghost, drag the movement stick, swipe to look and use the up and down buttons to change altitude.

### Performance monitor

Pause with **P** or **Esc**, open **Options**, turn on **Performance monitor** and resume. The panel shows FPS, the resolution being rendered and the 95th and 99th percentile frame times. For example, a p95 of 20 ms means 95% of the sampled frames took at most 20 ms. A stall is a gap of at least 100 ms. Update time includes the bot work. Render time measures CPU work to submit a frame.

Pause again and use **Options → Save local report** to download the last 10 seconds of play as JSON. The monitor starts off, stays local to the tab and excludes time spent paused or hidden.

## Radar and HUD

![Spec-Ops defending Frimas with site A on the right, site B on the left and 1:39 remaining](images/frimas-hud.jpg)

In this first round on Frimas, **Defend A + B** is your current task. The gold markers show A is 32 m to the right and B is 47 m to the left. The score and clock sit at the top. At bottom left, **Kit** confirms you can defuse in 5 seconds. **$300 · B Buy** means you can still shop. At bottom right, **12 / 24** means 12 rounds loaded and 24 in reserve.

Press **M** to switch between **Hybrid** and **Retro** radar. Hybrid shows terrain and enemy contacts. While playing Spec-Ops, press **U** on Hybrid radar after the round starts to sweep for nearby enemies.

| Hybrid radar mark | Meaning |
|---|---|
| White center, green dots | You and your teammates. Chevrons show who is above or below you. |
| Orange pulse | A teammate using the radio |
| Fading × | Where a teammate died |
| Red dot, fading ? | An enemy spotted by your team or drone, then their last known position for 2 seconds |
| Blue dots for Spec-Ops | Hostages or the VIP |
| Pink marker for Mercs | C4 carrier, or a pulsing square for dropped or planted C4 |

## Buying

You start each half with **$800**, a Combat Knife, your side’s loaded pistol and two spare magazines. Buy in your team’s spawn zone while **B Buy** is visible. The 90-second window includes the opening freeze and closes early if the bomb is planted or the round ends.

Press **B** and click an item or enter its numbers in sequence. For example, **B → 8 → 1** buys a Ballistic Vest for $650. Press **0** or **B** to close the shop. **Esc** backs out of a category.

| Keys | Purchase |
|---|---|
| **B** then a category | **1** Pistols · **2** Shotguns · **3** SMGs · **4** Rifles · **5** Machine guns |
| **B → 6** or **B → 7** | Fill reserves as far as your budget allows. **6** buys primary ammo and **7** buys pistol ammo. |
| Comma **,** or period **.** | Comma buys one pack for your primary weapon. Period buys one pack for your pistol. |
| **O** or **B → 8** | Open [Equipment](#equipment) |
| **F1** or **F2** | Auto-buy within your budget or try to re-buy your previous loadout |

New guns come loaded. Check the reserve before leaving spawn, since extra ammo costs money. Guns that use the same ammo type share a reserve. For example, the Volk 9x19 and R&H Sub-5 draw from the same supply.

You can carry one primary weapon and one pistol. Buying a replacement drops the old weapon. To take a fallen player’s gun, free the slot with **G**, then walk over the gun or press **E** beside it. You can pick up weapons sold to the other side.

Health returns to 100 each round. Survivors keep their gear. After a death you get the starting loadout again. Kills, objectives and round results earn cash, and consecutive losses increase the losing team’s payout. Unspent money carries over up to $16,000. Halftime resets cash and equipment.

## Weapons

The **buy** columns give the key sequence for each team. A dash means that side can only get the gun from a pickup. **Loaded** shows how many rounds the gun holds. With menus closed, press the **draw** key to select a gun you carry. Press it again to cycle that group at Proving Grounds.

For example, Spec-Ops buy the Kestrel M4 with **B → 4 → 3**. After switching to a pistol, press **1** to draw the rifle again.

| Draw | Weapon | Price | Loaded | Spec-Ops buy | Mercs buy |
|---|---|---:|---:|---|---|
| 1 · Rifles | Kestrel M4 | $3,100 | 30 | B 4 3 | — |
| 1 · Rifles | KZ-47 | $2,500 | 30 | — | B 4 2 |
| 1 · Rifles | Sentinel 5.56 | $2,000 | 35 | — | B 4 1 |
| 1 · Rifles | Rafale 5.56 | $2,250 | 25 | B 4 1 | — |
| 2 · Sidearms | R&H .45 Covert | $500 | 12 | B 1 2 | B 1 2 |
| 2 · Sidearms | Volk 9x19 | $400 | 20 | B 1 1 | B 1 1 |
| 2 · Sidearms | Kron P-28 | $600 | 13 | B 1 3 | B 1 3 |
| 3 · Heavy pistols | Falcon .50 | $650 | 7 | B 1 4 | B 1 4 |
| 3 · Heavy pistols | Arden 5.7 | $750 | 20 | B 1 5 | — |
| 3 · Heavy pistols | Moretti Twin .40 | $800 | 30 | — | B 1 5 |
| 4 · SMGs | R&H Sub-5 | $1,500 | 30 | B 3 2 | B 3 2 |
| 4 · SMGs | Bauer S-9 | $1,250 | 30 | B 3 1 | — |
| 4 · SMGs | M-10 Micro | $1,400 | 30 | — | B 3 1 |
| 5 · PDWs | Arden R90 | $2,350 | 50 | B 3 4 | B 3 4 |
| 5 · PDWs | R&H U-45 | $1,700 | 25 | B 3 3 | B 3 3 |
| 6 · Scoped rifles | Bauer A-77 | $3,500 | 30 | B 4 4 | — |
| 6 · Scoped rifles | Kron 552 | $3,500 | 30 | — | B 4 4 |
| 7 · Shotguns | Moretti 12G | $1,700 | 8 | B 2 1 | B 2 1 |
| 7 · Shotguns | Moretti Auto-12 | $3,000 | 7 | B 2 2 | B 2 2 |
| 8 · Bolt actions | Apex .338 | $4,750 | 10 | B 4 6 | B 4 5 |
| 8 · Bolt actions | Bauer Recon | $2,750 | 10 | B 4 2 | B 4 3 |
| 9 · Auto snipers | R&H 308 Auto | $5,000 | 20 | — | B 4 6 |
| 9 · Auto snipers | Kron 550 DMR | $4,200 | 30 | B 4 5 | — |
| 0 · Machine gun | Arden SAW-249 | $5,750 | 100 | B 5 1 | B 5 1 |

### Weapon modes

Tap left-click for each pistol shot in normal mode. With an automatic weapon, try short bursts and pause between them to let the recoil settle. Hold right-click to aim with most guns.

| Weapon | Special control |
|---|---|
| R&H .45 Covert, Kestrel M4 | **T** attaches or removes the suppressor. Allow 3 seconds for the pistol or 2 for the rifle. |
| Volk 9x19, Rafale 5.56 | **T** toggles three-round bursts. Look for **Burst** beside your ammo. |
| Bauer A-77, Kron 552 | Hold right-click until fully aimed, then press **T** to zoom. Release right-click to return to normal. |
| Bolt actions and auto snipers | Tap right-click or **T** to cycle through two zoom levels and normal view. |

## Equipment

In a match, press **O** and then the listed number to buy gear. Use **Q** to cycle through the knife, grenades, C4 and shield you carry. Use a firearm’s number key to put the equipment away.

| Buy | Item | Price | How to use it |
|---|---|---:|---|
| O 1 | Ballistic Vest | $650 | Restores armor to 100. |
| O 2 | Vest + Helmet | $1,000 | Adds head protection. A helmet alone costs $350 with a full vest. Replacing damaged armor costs $650 if you still have the helmet. |
| O 3 | Stun Grenade | $200 | Carry two. The flash can blind you too. Turn away or get behind cover. |
| O 4 | Frag Grenade | $300 | Carry one. Blast damage falls with distance. Solid cover helps. |
| O 5 | Smoke Grenade | $300 | Carry one. Smoke blocks sight for 21 seconds. Use it to cross a gap or screen a defuse. |
| O 6 | NVG | $1,250 | Press **N** to toggle night vision. |
| O 7 | Defusal Kit | $200 | Spec-Ops in Bomb defusal. Automatically halves defuse time. Walk over a dropped kit to recover it. |
| O 8 | Ballistic Shield | $2,200 | Spec-Ops only. Takes the primary slot. Right-click to raise or lower it. Lower it to attack or reload. Works with a knife or single pistol. |

To **throw a grenade**, select it with **Q**, hold either mouse button to pull the pin and release to throw. The 1.5-second fuse starts when the grenade leaves your hand. Try **H** at [Proving Grounds](#proving-grounds) to see the arc.

Press **V** to draw the **Combat Knife**. Left-click for a quick slash with longer reach. Right-click for a stronger, shorter stab. A stab from behind does triple damage.

If you carry the **C4**, use **Q** to select it and **G** to drop it for a teammate. At a valid plant spot, holding **E** handles both drawing and planting.

## Radio commands

While alive in a team round, press **Z**, **X** or **C**, then the number of the call. For example, **Z → 5** asks one teammate to follow you. Switch menus with another letter, or cancel with **0** or **Esc**. On touch, tap **Radio**, a tab and a call.

You can call during the opening freeze, live play and the C4 countdown. Close the shop and release **Tab**, **Ctrl** and **Alt** first.

| Number | Z · Team | X · Group | C · Reports |
|---|---|---|---|
| 1 | Watch my back | Push ahead | Acknowledge |
| 2 | Lead the way | Pull back | Hostile in sight |
| 3 | **Hold here** | Keep close | **Send help** |
| 4 | **Rally here** | Take posts and wait | No hostiles here |
| 5 | **Behind me** | Push through | At my post |
| 6 | Under fire | Request status | Check in |
| 7 | — | — | Blast warning |
| 8 | — | — | Say no |
| 9 | — | — | Hostile out |

Only the four **bold** calls direct bot movement. The others send voice lines with captions. The spoken wording can vary by team.

| Order | Who responds and what they do |
|---|---|
| **Z → 3** Hold here | The nearest available bot holds its own position. |
| **Z → 4** Rally here | All available bots regroup around you and follow as you move. |
| **Z → 5** Behind me | The nearest available bot follows you. |
| **C → 3** Send help | The nearest available bot comes to you, then resumes its duties on arrival. |

Objective duties take priority. A bot carrying the C4 or leading hostages may be unavailable. Orders end if you die or the bot takes on a priority task. You’ll also hear automatic calls about enemies, grenades and objectives.

## Proving Grounds

Choose **Learn to Play** on the main menu. For a team round, choose **Custom match · Bomb defusal** on the range title screen. Fight for the marked circle on the Retake Pit floor. Both teams can have one to five operators. For the original drills, enter training as usual.

In the Armory, press **1–9** or **0** to try any firearm. Press **B** for free gear, use the arrow keys to choose an item and press **Enter** to equip it. Press **E** at the rack to restock.

| Gate | Drill |
|---|---|
| 01 · Ballistics | Compare hits at 10, 25 and 50 m. Try moving, then stop and shoot again. |
| 02 · CQB course | Cross the entrance to start the timer. Take the northwest stairs and finish upstairs. Hitting a teal X adds 5 seconds. |
| 03 · Utility village | Land smoke on both the Alley and Bridge pads. Press **H** to preview the throw. |
| 04 · Retake pit | Open **B**, select C4 and hold fire on the marked floor to plant. The practice fuse lasts 45 seconds. Hold **E** near the device to defuse. You start with a kit. Toggle it in the gear menu to compare times or press **O** to add sentries. |
| 05 · Acoustic canyon | Walk across different surfaces and watch how far your footsteps carry. |

Practice has its own shortcuts. **X** and **Shift + X** cycle through guns. **Y** toggles unlimited reserve ammo and **M** toggles unlimited grenades. Both start on. **U** resets the current drill at gates 01, 02, 03 and 05.

---

[Back to the manual](#chokepoint-player-manual) · [Choose how bots play](../README.md#bots-and-machine-learning) · [Record rounds](../README.md#record-rounds-and-train-a-model) · [Install community maps](../README.md#install-and-play)
