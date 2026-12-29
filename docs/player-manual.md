# Chokepoint player manual

[Gameplay](#gameplay) · [Operators](#operators) · [Controls](#controls) · [Radar](#radar-and-hud) · [Buying](#buying) · [Weapons](#weapons) · [Equipment](#equipment) · [Radio commands](#radio-commands) · [Proving Grounds](#proving-grounds)

[Start the game locally](../README.md#play-locally), then open the [main menu](http://127.0.0.1:8768/). This guide uses the English menu names. Change the language under **Options → Language**.

| I want to… | Choose |
|---|---|
| Try the controls and every weapon | **Learn to Play → Enter training grounds** |
| Compare damage, zoom, recoil and equipment timers | [Appendix A — Weapons and equipment](weapon-reference.md) · [Sortable data (CSV)](weapon-reference.csv) |
| Play a full 5v5 match | **Play Solo** → mode → map → side → **Enter match** |
| Play Bomb Defusal or Hostage Rescue online | **Play Multiplayer** → choose a mission, map and teams → **Create private match** |
| Play 1v1 or choose uneven teams | Choose a map and side → **Custom match** → select both team sizes → **Apply** |
| Play a single round with a briefing | **Play Solo → Single-round missions** → choose a mission → **Start mission** |
| Watch both teams play | **Play Solo** → mode → map → **Spectate → Watch match** |

For a guided start, try [your first round on Frimas](../README.md#your-first-round).

## Gameplay

In a standard solo match, you play alongside four bots against five bots. Each round starts with six seconds to buy gear and give orders before anyone moves. You have **one life per round**. If you die, you can [watch your teammates](#spectating) until the next round.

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

If shots pass close, hostages duck. Under sustained fire they seek cover. Stay nearby and they’ll follow again after two quiet seconds. If you go more than 6 m away and out of sight for three seconds, look for **H!**. Return, face the frightened hostage and hold **E** for 0.6 seconds. A nearby teammate or bot can also reassure them. One hold can bring back several members of the same group within sight and reach.

**Mercs** guard the hostages and block the rescue routes. Friendly fire is off, but either side can hurt hostages. Each point of hostage damage costs $20, with an additional $2,500 penalty for a kill. If a hostage dies, Spec-Ops can still win by eliminating the Mercs.

### VIP Escort

**Spec-Ops** lead the VIP to an extraction vehicle. The VIP follows you automatically and changes escorts if you die. Check the briefing for the exits on this map. Stay at the vehicle until the VIP crosses the boundary.

Choose **Play as VIP** to control the VIP yourself. Stay with your escort and enter the marked exit. **Mercs** win by killing the VIP or preventing extraction until time runs out.

### Single-round missions

Under **Play Solo**, choose **Single-round missions** for a quick round with an assigned side and objective. Browse 58 missions across 29 maps or choose **Play a random mission**. Search by map, mission, side or mode to narrow the choices. Random play picks from the visible results.

Each card shows your assignment. Open it to read the briefing, then choose **Start mission**. You still have teammates, a buy menu and team radio. A mission can change where you start or which sites you can use. In **Meltdown Retake** on Isotope, you start live play with a kit and the bomb already ticking at B.

After the round, **Retry mission** keeps your assignment. **Next mission** opens the next briefing in the full list, returning to the first after the last. **Change mission** takes you back to the list.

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
| Draw a weapon | **1** primary or shield, **2** any pistol, **3** knife. **V** also draws the knife in solo play. |
| Draw equipment | **4** cycles frag → stun (flash) → smoke. **5** draws the C4 if you carry it. |
| Switch items | Scroll the mouse wheel to cycle what you carry. **Q** returns to your last item. |
| Interact | **E** to pick up, hold **E** to plant, defuse or escort |
| Drop | **G** or **Backspace** with a gun, shield or C4 equipped. In multiplayer, **H** drops the C4 even with a gun drawn. |
| [Buy gear](#buying) | **B** opens the buy menu. **O** goes straight to equipment. **F1** auto-buys and **F2** re-buys. |
| Use team radio | **Z**, **X** or **C**, then a [command number](#radio-commands). Middle-click for a contextual ping. |
| Mute or restore team radio | Hold **Tab** and press **R** |
| Check the match | Hold **Tab** for scores or **Alt** for a wider radar view |
| Pause in solo play | **Esc** or **P** pauses. Press either key again or choose **Resume** to return straight to mouse aim. |
| Open the multiplayer menu | **Esc** or the **Menu** button. The match keeps running. |
| Multiplayer shortcuts | **F3** opens options, hold **F4** for controls or press **F6** for network stats. Hosts can also press **I** to manage the match. |

With the shop and radio menus closed, **1–5** select items you carry. Empty slots leave your current item in hand. The wheel skips empty slots. With a defusal kit, **5** shows the kit and its **E** prompt. You can keep your gun drawn until you start defusing.

### Multiplayer maps

Choose **Mission** first. The **Map** list shows every official combat map with that objective. If you switch missions, the lobby keeps your map when possible. Check the map name before creating the room. Guests and spectators follow the host's selection.

| Mission | Maps |
|---|---|
| Bomb Defusal and Hostage Rescue | 24 maps, including Frimas, Bayou, Canopy and Nocturne |
| Bomb Defusal only | Basilique, Chasm, Dry Dock, Isotope, Sandstone and Whiteout |
| Hostage Rescue only | Marquee |

In multiplayer, breakable panes on Dry Dock, Isotope, Nightshift and Switchback start open. The vent grille on Dry Dock and the sliding door on Isotope also stay open so everyone sees the same routes. Bayou returns you to your last safe footing if you fall into deep water.

VIP Escort, single-round missions and Proving Grounds remain available in Solo.

### Multiplayer match menu

Press **Esc** during a match, after elimination or while spectating. If the shop, radio or another panel is open, **Esc** backs out of that panel first. Choose **Back to match** or press **Esc** on the main menu to resume control. The clock and other players keep moving. Your character can still take damage.

**Options** lets you change graphics, mouse sensitivity, vertical inversion, volume, field of view, fullscreen where supported, weapon switching and radio bindings. **Controls** shows shortcuts for your current role. Toggle **Network stats** to show or hide the connection overlay during play.

| Your role | How to leave a private match |
|---|---|
| Guest | Confirm **Leave match**. A bot takes your place and the host can invite a replacement immediately. |
| Spectator | Confirm **Stop watching**. The host can invite another viewer. |
| Host | Confirm **End match** to disconnect everyone. Use **Manage match** to send invitations without ending the game. |

Choose **Stay** or press **Esc** to cancel. After leaving, you return to the multiplayer lobby. Guests using the invitation-only tunnel can close the tab on the departure screen. You need a fresh invitation to rejoin after leaving. An interrupted connection still gives you time to reconnect.

### Weapon switching and radio settings

Open **Options** on the main menu or pause a solo match and choose **Options**. In multiplayer, press **Esc → Options** or **F3**. Look for **Weapon switching & radio**.

- **Fast weapon switch** starts on. Turn it off for classic mode. Use **1–5** or the wheel to highlight an item, then left-click to equip it. That click won’t fire a shot.
- Assign a key to each grenade you want to draw directly. These shortcuts and **Q** work immediately in either mode.
- **Contextual ping** starts on the middle mouse button. Choose another key to move it or select **Unbound** to disable it.

Assigning a key replaces its previous shortcut. If you bind **G** to a grenade, use **Backspace** to drop your weapon. Choose **Restore defaults** to reset these controls.

### Touch and gamepad in solo play

On a **touchscreen**, move with your left thumb and look with your right. Use **FIRE**, **AIM**, **RLD** and **JUMP** on screen. Hold **USE** for objectives and tap **B Buy** to shop.

With a **standard gamepad**, use the sticks to move and look, the left trigger to aim and the right trigger to fire. Press and hold the left stick button (**L3**) to walk quietly. **A** jumps, **B** crouches, **X** reloads and **Y** interacts.

### Spectating

Spectating starts in first person. Press **V** to switch to third person. After elimination, you can follow surviving teammates. Press **Space** for the next player or **Shift + Space** for the previous one.

Press **I** to toggle stats or hold **Tab** for a quick look. Press **H** to hide or show the display. If you entered as a spectator, select **Both teams** to unlock **Ghost**. Fly with **W A S D**, rise with **E** and descend with **Q**.

On a touchscreen, tap the arrows or pick a player by name. Use the stats button to open or close the team tables. In Ghost, drag the movement stick, swipe to look and use the up and down buttons to change altitude.

### Performance monitor

In solo play, pause with **P** or **Esc**, open **Options**, turn on **Performance monitor** and resume. The panel shows FPS, the resolution being rendered and the 95th and 99th percentile frame times. For example, a p95 of 20 ms means 95% of the sampled frames took at most 20 ms. A stall is a gap of at least 100 ms. Update time includes the bot work. Render time measures CPU work to submit a frame.

Pause again and use **Options → Save local report** to download the last 10 seconds of play as JSON. The monitor starts off, stays local to the tab and excludes time spent paused or hidden.

## Radar and HUD

![Spec-Ops defending Frimas with site A on the right, site B on the left and 1:39 remaining](images/frimas-hud.jpg)

In this first round on Frimas, **Defend A + B** is your current task. The gold markers show A is 32 m to the right and B is 47 m to the left. The score and clock sit at the top. At bottom left, **Kit** confirms you can defuse in 5 seconds. **$300 · B Buy** means you can still shop. At bottom right, **12 / 24** means 12 rounds loaded and 24 in reserve.

The [aiming mark](weapon-reference.md#zoom-and-crosshairs) changes with the item in hand. The knife shows a single dot. Grenades show four short marks around an open center. When you draw the C4, plant or defuse, the reticle disappears. Follow the objective prompts and progress bar.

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

You start each half with **$800**, a Combat Knife, your side’s loaded pistol and two spare magazines. Buy in your team’s spawn zone. The 90-second window includes the opening freeze and closes early if the bomb is planted or the round ends.

Press **B** in solo or multiplayer. Check **Team economy** to see each teammate’s cash and primary weapon. Click a category and an item or enter their numbers in sequence. For example, **B → 8 → 1** buys a Ballistic Vest for $650. Highlight an item to preview your balance after buying or refunding it.

| Action | Keys |
|---|---|
| Open or close the buy menu | **B** |
| Open [Equipment](#equipment) | **O** or **B → 8** |
| Highlight a row | **↑** or **↓** |
| Open the highlighted category | **→** or **Enter** |
| Buy or refund the highlighted item | **Enter** |
| Return to the category list | **←**, **Backspace** or **Esc** |
| Close from any category and return to mouse look | **0** or **B** |
| Auto-buy within budget | **F1** with the shop open or closed |
| Re-buy the previous loadout | **F2** with the shop open or closed |

Closing the buy menu with **B** or **Esc** restores mouse aim immediately. If the browser blocks capture, you can still aim within the window. Moving with **W**, **A**, **S** or **D** or pressing a mouse button retries capture while performing that action. You can also turn with the arrow keys.

At the category list, **Esc** closes the menu. The weapon categories are **1** Pistols, **2** Shotguns, **3** SMGs, **4** Rifles and **5** Machine guns. Choose **6** for primary ammo or **7** for pistol ammo to fill the reserve as far as your budget allows. To buy just one pack, press comma **,** for primary ammo or period **.** for pistol ammo.

Multiplayer also accepts **P** for the buy menu. With menus closed, **N** re-buys your loadout, **7** buys a frag, **8** a stun grenade, **9** smoke and **0** a Defusal Kit.

### Refunds

While alive in your buy zone during buy time, look for a **+** amount beside an unused item you bought this round. Right-click the row or press its item number again to get the amount shown. For example, after buying the vest, press **1** again while still in Equipment to get your $650 back.

To buy a second stun grenade or another ammo pack, **left-click the row** while it still offers a purchase. Repeating the number refunds the previous purchase. You can also refund individual items from an auto-buy.

Firing or dropping a gun ends its refund eligibility. Refunding an unused gun includes eligible ammo bought for it. If it replaced a weapon that’s still on the ground, you get the old weapon back.

### Ammo, pickups and cash

New guns come loaded. Check the reserve before leaving spawn, since extra ammo costs money. Guns that use the same ammo type share a reserve. The Volk 9x19 and R&H Sub-5 share 9×19 mm rounds. The Moretti Twin .40 uses a separate .40 reserve. See [ammunition and reloads](weapon-reference.md#ammunition-and-reloads) for pack sizes and prices.

You can carry one primary weapon and one pistol. Buying a replacement drops the old weapon. To take a fallen player’s gun, free the slot with **G** or **Backspace**, then walk over the gun or press **E** beside it. You can pick up weapons sold to the other side.

Health returns to 100 each round. Survivors keep their gear. After a death you get the starting loadout again. Kills, objectives and round results earn cash, and consecutive losses increase the losing team’s payout. Unspent money carries over up to $16,000. Halftime resets cash and equipment.

## Weapons

For strengths, firing distances, ammunition and handling, see [Appendix A — Weapons and equipment](weapon-reference.md). The [sight guide](weapon-reference.md#zoom-and-crosshairs) lists crosshairs and zoom levels. See [Players and bots](weapon-reference.md#players-and-bots) for the combat rules they share in solo and multiplayer.

Open the shop with **B**, then enter the two numbers in your team’s **buy** column. A dash means that side can only get the gun from a pickup. **Loaded** shows how many rounds the gun holds. With menus closed, **1** draws your primary weapon and **2** draws your pistol, including heavy and dual pistols.

For example, Spec-Ops buy the Kestrel M4 with **B → 4 → 3**. Close the shop and try **2** to draw your pistol, then **Q** to return to the rifle.

| Draw | Weapon | Price | Loaded | Spec-Ops buy | Mercs buy |
|---|---|---:|---:|---|---|
| 1 · Rifles | Kestrel M4 | $3,100 | 30 | 4 → 3 | — |
| 1 · Rifles | KZ-47 | $2,500 | 30 | — | 4 → 2 |
| 1 · Rifles | Sentinel 5.56 | $2,000 | 35 | — | 4 → 1 |
| 1 · Rifles | Rafale 5.56 | $2,250 | 25 | 4 → 1 | — |
| 2 · Sidearms | R&H .45 Covert | $500 | 12 | 1 → 2 | 1 → 2 |
| 2 · Sidearms | Volk 9x19 | $400 | 20 | 1 → 1 | 1 → 1 |
| 2 · Sidearms | Kron P-28 | $600 | 13 | 1 → 3 | 1 → 3 |
| 2 · Heavy pistols | Falcon .50 | $650 | 7 | 1 → 4 | 1 → 4 |
| 2 · Heavy pistols | Arden 5.7 | $750 | 20 | 1 → 5 | — |
| 2 · Heavy pistols | Moretti Twin .40 | $800 | 30 | — | 1 → 5 |
| 1 · SMGs | R&H Sub-5 | $1,500 | 30 | 3 → 2 | 3 → 2 |
| 1 · SMGs | Bauer S-9 | $1,250 | 30 | 3 → 1 | — |
| 1 · SMGs | M-10 Micro | $1,400 | 30 | — | 3 → 1 |
| 1 · PDWs | Arden R90 | $2,350 | 50 | 3 → 4 | 3 → 4 |
| 1 · PDWs | R&H U-45 | $1,700 | 25 | 3 → 3 | 3 → 3 |
| 1 · Scoped rifles | Bauer A-77 | $3,500 | 30 | 4 → 4 | — |
| 1 · Scoped rifles | Kron 552 | $3,500 | 30 | — | 4 → 4 |
| 1 · Shotguns | Moretti 12G | $1,700 | 8 | 2 → 1 | 2 → 1 |
| 1 · Shotguns | Moretti Auto-12 | $3,000 | 7 | 2 → 2 | 2 → 2 |
| 1 · Bolt actions | Apex .338 | $4,750 | 10 | 4 → 6 | 4 → 5 |
| 1 · Bolt actions | Bauer Recon | $2,750 | 10 | 4 → 2 | 4 → 3 |
| 1 · Auto snipers | R&H 308 Auto | $5,000 | 20 | — | 4 → 6 |
| 1 · Auto snipers | Kron 550 DMR | $4,200 | 30 | 4 → 5 | — |
| 1 · Machine gun | Arden SAW-249 | $5,750 | 100 | 5 → 1 | 5 → 1 |

### Weapon modes

Tap left-click for each pistol shot in normal mode. With an automatic weapon, try short bursts and pause between them to let the recoil settle. Hold right-click to aim with most guns.

| Weapon | Special control |
|---|---|
| R&H .45 Covert, Kestrel M4 | **T** attaches or removes the suppressor. Allow 3 seconds for the pistol or 2 for the rifle. |
| Volk 9x19, Rafale 5.56 | **T** toggles three-round bursts. Look for **Burst** beside your ammo. |
| Bauer A-77, Kron 552 | Hold right-click until fully aimed, then press **T** to zoom. Release right-click to return to normal. |
| Bolt actions and auto snipers | Tap right-click or **T** to cycle through two zoom levels and normal view. |

The number beside a scope shows the magnification for your field of view. In solo touch play, tap **AIM** for sights or to cycle a sniper scope. Use **Zoom**, **Burst** or **Silencer** when offered. The [sight guide](weapon-reference.md#zoom-and-crosshairs) explains each reticle and look speed.

## Equipment

Draw the knife with **3** for the fastest run. [Appendix A](weapon-reference.md#running-with-the-knife) compares travel times over 30 m. The [equipment tables](weapon-reference.md#equipment) cover knife reach, shield coverage, grenade effects and C4 timings.

Open Equipment with **O** or **B → 8**. Press the listed number to buy the item. Close the menu before using the draw keys.

| Buy | Item | Price | How to use it |
|---|---|---:|---|
| 1 | Ballistic Vest | $650 | Restores armor to 100. |
| 2 | Vest + Helmet | $1,000 | Adds head protection. A helmet alone costs $350 with a full vest. Replacing damaged armor costs $650 if you still have the helmet. |
| 3 | Stun Grenade | $200 | Carry two. The flash can blind you too. Turn away or get behind cover. |
| 4 | Frag Grenade | $300 | Carry one. Blast damage falls with distance. Solid cover helps. |
| 5 | Smoke Grenade | $300 | Carry one. Smoke blocks sight for 21 seconds. Use it to cross a gap or screen a defuse. |
| 6 | NVG | $1,250 | Solo only. Press **N** to toggle night vision. |
| 7 | Defusal Kit | $200 | Spec-Ops in Bomb defusal. Walk over a dropped kit to recover it. Hold **E** at the bomb to use it automatically. Defusing takes 5 seconds with a kit and 10 without. |
| 8 | Ballistic Shield | $2,200 | Spec-Ops in solo play. Draw it with **1**. Right-click to raise or lower it. Lower it to attack or reload. Works with a knife or single pistol. |

To **throw a grenade**, tap **4** to cycle through frag, stun (flash) and smoke, skipping any you don’t carry. Hold left-click to pull the pin and release to throw. In solo play you can also use right-click. The 1.5-second fuse starts when the grenade leaves your hand. Try **H** at [Proving Grounds](#proving-grounds) to see the arc.

Press **3** to draw the **Combat Knife**. The original **V** shortcut also works in solo play. Left-click for a quick slash with longer reach. Right-click for a stronger, shorter stab. A stab from behind does triple damage.

If you carry the **C4**, press **5** to draw it and **G** or **Backspace** to drop it for a teammate. At a valid plant spot, hold **E** to plant even if your gun is out. With the C4 drawn, you can also hold fire to plant.

## Radio commands

While alive in a team round, press **Z**, **X** or **C**, then the number of the call. For example, **Z → 5** asks one teammate to follow you. Switch menus with another letter, or cancel with **0** or **Esc**. On touch in solo play, tap **Radio**, a tab and a call.

You can call during the opening freeze, live play and the C4 countdown. Close the shop and release **Tab**, **Ctrl** and **Alt** first. Each player has a **2.5-second cooldown** shared by calls and pings. Captions show the sender and, where available, the name of the area they were in when they sent the call.

**Middle-click** a visible enemy to report **Hostile in sight**. Aim at a bomb site, dropped or planted C4, hostage, friendly VIP or rescue zone to call **Push ahead**. A ping stays silent if you’re blinded or there’s no visible target.

To silence team voices and captions locally, hold **Tab** and press **R**. Repeat to restore them. You can still send orders while muted, and you’ll still hear objective and round announcements.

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

In the Armory, tap **1** repeatedly to cycle through primary weapons and the shield, or **2** to try every pistol. In classic mode, left-click to confirm your choice. Press **B** for free gear, use the arrow keys to choose an item and press **Enter** to equip it. Press **E** at the rack to restock.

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
