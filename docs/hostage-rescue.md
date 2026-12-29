# Hostage rescue

## Aurora

Choose **Aurora → Hostage Rescue** in Solo or multiplayer. Find both researchers at the southern snowcat pad. The heated trench leads to Mid below the skybridge. Continue north to the bunker to complete the rescue. The [station plan](aurora.md#reading-the-layout) shows the ramps and tunnel junction.

## Caldera

In Solo or multiplayer, choose **Caldera → Hostage Rescue**. Both hostages start in Village Square. Escort them south to the marked zone at Harbor Landing. The [route plan](caldera.md) shows where the stairs lead into and out of the vault.

## Monsoon

Choose **Monsoon → Hostage Rescue** in Solo or multiplayer. Both guests start in the spa bungalows at B. Take the [staff laundry route](monsoon-plan.svg) below the lagoon or cross the garden and promenade to reach the arrival pier. Escort both guests into the marked zone.

## Medina

In Solo or multiplayer, choose **Medina → Hostage Rescue**. Spec-Ops start at the south gate. Reach the riad in the north, recruit both hostages and return to the marked area by the gate. The [district plan](medina-plan.svg) shows the elevated bridge and the cellar route.

## Frimas and Sugar Shack

Choose **Hostage Rescue** in Solo or the multiplayer lobby. Each map has four hostages per round.

| Map | Where to find them | Where to escort them |
| --- | --- | --- |
| Frimas | Two at the Bastion and two in the ballroom | The vans at Le P’tit Grelot |
| Sugar Shack | All four in the dining hall | The vans at the south entrance to the grove |

Both maps rotate through Silver Fox, L’Acériculteur, Hank, Bubba, Le Violoneux, La Guide de Québec, Ginette, Hockey Player, Le Carnavalier and Heidi. A rare guest can take one of the four places. In multiplayer, everyone in the room sees the same cast, including spectators and players who reconnect.

## Recruiting and escorting

Hold **E** for 0.6 seconds to recruit a hostage, including one who is kneeling. An approaching Spec Ops player makes the hostage stop pacing. During the hold, the hostage turns toward the rescuer and stands up. An interrupted hold gives no reward.

Waiting hostages look around, kneel and take short steps within 44 cm of their waiting spot. Each follows a separate, seeded schedule. If their escort dies, they wait where they lost the escort. A second pickup preserves the original one-time reward.

Followers leave 84 cm between their centers on the same floor. A trailing hostage shortens their stride behind a slower one. At a merge they can step aside, and they give their own operator priority when the operator doubles back. Each hostage has to enter the rescue zone to score.

On maps with a 4.9 m/s escort speed, normal running now reaches 5.39 m/s. Hostages match a nearby operator's slower walk or crouch. Between 2 and 4 m behind the operator, they accelerate to catch up, up to the faster of their normal run and the operator's current weapon speed. Terrain modifiers still apply.

## Crossfire in Solo and multiplayer

One near miss makes a hostage duck. Sustained fire can split the group. The same simulation handles Solo, the Node.js match server and the multiplayer browser host. In multiplayer the host decides which hostage is in reach and sends each player the result.

| What the hostage experiences | Response | What Spec Ops does |
| --- | --- | --- |
| Distant gunfire, a round stopped by a wall, or the escort firing away from the group | Stay with the escort. | Keep moving. |
| A round passes within 1 m or hits nearby on the exposed side of cover | Flinch and duck briefly. Keep following if the path is clear. | Slow down to keep the group close. |
| A hit, a nearby damaging blast, or two separate near misses in 2 seconds | Move at most 2 m to reachable cover that blocks the incoming fire. Kneel in place if there is no safer route. | See which hostage took cover and guard the route back. |
| The danger subsides and the escort is still close | Rejoin automatically after 2 quiet seconds. | No extra input. |
| The escort moves more than 6 m away and stays out of sight for 3 seconds while the hostage is taking cover | Stay crouched and show a persistent **H!** marker. | Any Spec Ops player or teammate bot can return and hold **E** for 0.6 seconds to reassure them. |

For example, if three people make it through a doorway and the fourth ducks behind a pillar, the HUD shows **Escorting 3 · 1 in cover**. Waiting at the doorway lets the last person rejoin. Pushing ahead risks leaving someone behind. Keep their marker visible alongside extraction until a teammate reaches them.

### Recovery rules

- A shotgun volley counts once. Only the exposed parts of the shot path count, including verified penetration exits. Sounds and blocked movement alone cannot trigger panic.
- Hostages reserve separate cover positions. A wall, closed door, drop or route across the incoming fire can rule out a spot. If no nearby spot works they kneel in place.
- A teammate can reassure other panicked hostages from the same escort group with the same hold, if each is in range and visible. Letting go, losing sight or moving away resets the hold. Reassurance gives two seconds of protection from another stop. Damage still applies, and the pickup reward is paid only once.
- The nearest available Spec-Ops bot can return, even while escorting another hostage. A bot waits for a follower taking cover. A civilian already inside extraction scores immediately.

### Verification

Run `node --test tests/hostage-*.mjs tests/frimas-rescue.mjs tests/frontenac-rescue.mjs` in the game checkout. The checks include timed shot paths, cover and spacing, interrupted holds, bot routing around a wall, multiplayer controller changes and four-person extractions on both maps. Run `npm run test:rescue` in the matching server checkout to check both maps with two Chrome clients.
