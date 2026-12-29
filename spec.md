# Shinobi Way: game spec

A turn-based 2D ninja RPG for the browser, in the spirit of the Facebook-era ninja RPGs. All names, characters and art are original.

**This file is the source of truth.** If code and spec disagree, the code is wrong. To change a rule, change it here first, then in `src/data/balance.json` or `src/game/`, then in the tests.

## 1. Architecture

| Layer | Path | May import | Rule |
|---|---|---|---|
| Data | `src/data/*.json` | nothing | All content and every tunable number. |
| Rules | `src/game/` | data | Pure TypeScript. No React, DOM, timers or `Math.random`. |
| Save | `src/state/save.ts` | data, rules | The only file that touches `localStorage`. |
| UI | `src/App.tsx`, `src/battle/`, `src/village/`, `src/ui/`, `src/sprites/` | all of the above | Displays results. Never calculates damage, chances or costs. |

- Adding a jutsu, weapon, outfit, enemy or mission must need only a JSON edit.
- Percentages in JSON are whole points: `25` means 25%.
- Ids are `snake_case` and permanent, because saves refer to them.
- `tests/data.test.ts` checks that every id reference resolves.

## 2. Stats

`L` is level. `fire`, `water`, `wind`, `lightning` and `earth` are allocated affinity points.

| Player stat | Formula |
|---|---|
| Max HP | `(200 + 30(L-1) + outfit.hp) × (1 + 1.5·earth/100)`, rounded |
| Max CP | `100 + 10(L-1) + 8·water + outfit.cp` |
| Attack | `20 + 3(L-1) + weapon.attack` |
| Defense | `outfit.defense` |
| Agility | `20 + (L-1) + floor(wind/4) + weapon.agility + outfit.agility`, minimum 1 |
| Crit % | `5 + lightning + weapon.crit` |
| Dodge % | `5 + 0.5·wind + outfit.dodge` |
| Damage bonus % | `1.5·fire`, on all direct hits |
| Jutsu bonus % | `1.5·water`, on jutsu only |
| Crit bonus % | `2·lightning`, added to the crit multiplier |

Enemies list their stats at their base level in `enemies.json` and have no affinity points. An enemy can be fought above its base level, never below. Each extra level adds 40 HP, 10 CP, 4 Attack and 1 Agility.

## 3. Turn order

Each fighter has a turn gauge that starts at 0 and fills by its Agility every tick. A turn costs 1000.

1. `ticks = max(0, min over fighters of ceil((1000 - gauge) / agility))`
2. Every fighter gains `ticks × agility`.
3. The fighter with the highest gauge acts. Ties go to higher Agility, then to the player.
4. The acting fighter loses 1000 and keeps the remainder.

Order is deterministic, so the UI can show upcoming turns. A fighter with 1.5× the Agility gets 1.5× the turns.

## 4. A turn

1. Advance the gauge and pick the actor (section 3).
2. Reduce each of the actor's cooldowns by 1.
3. Resolve the actor's statuses in this order: burn, bleed, drain. Each applies, then loses 1 turn, and expires at 0.
4. If the actor is at 0 HP, the battle ends.
5. If the actor is stunned, remove the stun, grant Stun Ward and end the turn.
6. The actor picks one action. It resolves in full.
7. If the target is at 0 HP, the battle ends.

### Actions

| Action | CP | Effect |
|---|---|---|
| Attack | 0 | Power 100, no element. May apply the weapon's status. |
| Jutsu | `jutsu.cp` | `jutsu.power`, with the jutsu's element if it has one. May apply its status. A player can bring up to 4. |
| Charge Chakra | 0 | Restores 60% of max CP (rounded) and removes Chakra Drain. |

Cooldown `n` means the jutsu is unavailable for the user's next `n` turns. Stunned turns count. CP is spent and the cooldown starts even if the jutsu is dodged.

## 5. Resolving a hit

Random rolls happen in this fixed order. Each roll is drawn only if it is reached.

1. **Dodge.** `chance = clamp(def.dodge + 0.5 × (def.agility - atk.agility), 0, 40)`. Stunned fighters have 0. A dodge ends the hit.
2. **Crit.** `chance = clamp(atk.crit, 0, 50)`. Multiplier `1.5 + critBonus/100`.
3. **Variance.** Uniform from 0.90 to 1.10.
4. **Damage.** Multiply everything, round once, minimum 1:

```
damage = attack × power/100
       × (1 + (damageBonus + jutsuBonus + affinityBonus)/100)
       × matchup × crit × variance
       × 100 / (100 + defense)
affinityBonus = 2 × attacker's points in the jutsu's element (0 if it has none)
jutsuBonus and affinityBonus are 0 for Attack
```

5. **Status.** If the target is still standing, roll the status chance.

**Matchup.** Fire beats Wind beats Lightning beats Earth beats Water beats Fire. Strong is ×1.25, weak is ×0.8, otherwise ×1. Attack and jutsu with no element are always ×1.

**Worked example** (also a unit test). A level 1 player with a Training Kunai has 24 Attack and casts Ember Fan (power 220) at a Road Bandit (Wind, 10 Defense). With no crit and variance 1.0: `24 × 2.2 × 1.25 × 100/110 = 60`, so **60** damage.

## 6. Status effects

| Status | Turns | Effect at the start of the victim's turn |
|---|---|---|
| Burn | 3 | Lose 4% of max HP |
| Bleed | 2 | Lose 30% of the damage of the hit that caused it |
| Chakra Drain | 3 | Lose 10% of max CP |
| Stun | 1 | Skip the turn; no dodging until then |

- Amounts are fixed when applied, rounded, minimum 1. They ignore defense, crit and matchup.
- Statuses do not stack. Reapplying resets the duration and keeps the larger amount.
- **Stun Ward:** after losing a turn to stun, a fighter is immune to stun until it completes an action.

## 7. Enemy AI

Each decision uses the battle's random generator.

1. List jutsu that are off cooldown and affordable.
2. If the list is not empty, roll `ai.jutsuChance`. On success, cast a random one from the list.
3. Otherwise, if the enemy has jutsu but cannot afford its cheapest, roll `ai.chargeChance`. On success, charge.
4. Otherwise, attack.

## 8. Randomness

One seeded generator (mulberry32) lives inside the battle state. The same seed and the same inputs always give the same battle.

## 9. Battle state machine

```
turnStart ─┬─> playerInput ─┐
           ├─> enemyInput ──┼─> (act) ─┬─> turnStart
           ├─> turnStart (stunned)     └─> won | lost
           └─> won | lost (burn or bleed)
```

`beginTurn(state)` and `act(state, action)` each return a new state and a list of events. Each event carries a snapshot of both fighters. The UI plays the events in order, and accepts input only in `playerInput` once playback is finished.

## 10. Progression (Milestone 2)

- XP to go from `L` to `L+1`: `40L + 10L²`. Extra XP carries over. Level cap: 20, the Genin cap in section 15.
- Each level grants 2 affinity points.
- An enemy is worth its reward, plus 50% of it for each level it is fought above its base.
- Rewards come from missions. They are paid once, when the last fight is won. Losing or leaving pays nothing and costs nothing.
- Points can be spent at any time and refunded for free. Changes apply from the next battle.
- Sparring in the Training Yard is for testing a build: any enemy, at the player's level or its base level, whichever is higher. It pays nothing.
- A modal reports each result: XP, gold, any level-up with its stat gains, and unspent points.
- HP and CP are full at the start of every battle.

## 11. Village (Milestone 3)

- **Opening screen:** the player picks a name (1 to 14 characters), hair, hair colour, skin tone and first element. The element sets the starter jutsu and cannot be changed later.
- **Village:** the hub. It links to the four places below. Each has its own address: `#village`, `#missions`, `#shop`, `#academy`, `#training`.
- **Mission Board:** fight a mission's enemies in order, each at the level the mission sets. Between fights the player recovers 40% of max HP and max CP, statuses and turn gauges clear, and cooldowns carry over. The payout is the mission's reward plus each enemy's. Missions can be repeated.
- **Shop:** sells weapons and outfits. Needs `levelReq` and `price`. Buying equips. No selling.
- **Academy:** teaches jutsu by `levelReq` and `price`. Genin can study their own element and techniques with no element. A second element comes with the Chunin Exam (section 15). Up to 4 jutsu are equipped, and always at least 1. Changes are free.
- **Training Yard:** affinity points, stats and sparring.

## 12. Save data

`localStorage` key `shinobi-way.save`, JSON, with a `version` number, now 2. Version 1 saves keep level, gold and points, and see the opening screen once. Loading fills missing fields from defaults and replaces unknown ids. If spent and unspent points do not add up to `2(L-1)`, all points are refunded. The old key `lantern-shinobi.save` is read when the new one is empty. If storage is unavailable, the game runs without saving. Any change to the shape raises `version` and adds a migration.

## 13. Sprites

A fighter is drawn from layers, back to front: `scarf → body → outfit → head → face → hair → weapon arm`. Each layer is one component in `src/sprites/`, chosen by the `sprite` fields in the data. All art uses a 200×240 box with the feet at y=228, facing right; the renderer mirrors enemies. Swapping in PNG art means replacing a layer with an `<image>` on that same box.

Poses are CSS transforms on the whole fighter or its weapon arm: `idle, attack, cast, charge, hurt, dodge, stunned, ko, win`.

## 14. Milestones

| | Scope | Status |
|---|---|---|
| 1 | Battle sandbox: two placeholder sprites, HP/CP bars, state machine, three actions | **Done** |
| 2 | XP, levels, affinity points, victory and defeat modal | **Done** |
| 3 | Village hub: Mission Board, Shop, Academy, ninja creation | **Done** |
| 4 | Final sprites, hit-stop, screen shake, floating damage numbers, sound | Next |
| 5 | Party battles: up to 3 against 3, with target selection | |
| 6 | Ranks: Chunin Exam, second element, Grade B missions, levels 20 to 40 | |
| 7 | Hunting House and Blacksmith, pets, daily tasks | |
| 8 | Jounin Exam and Talents, levels 40 to 60 | |
| 9 | Special Jounin Exam, second Talent, Sage Mode, levels 60 to 80 | |
| 10 | Online: accounts, arena, clans, leaderboards, seasonal events | |

Milestones 5 to 10 are outlined in section 15. Each needs its own detailed rules in this file before any code.

### Balance targets

For a level 1 player with only a starter jutsu, over many seeded battles, checked by `npm run balance`:

- Against the Road Bandit, mixing all three actions wins at least 5 points more often than never charging, which beats only attacking.
- Good play wins over 90% against the Straw Sentinel, 60 to 85% against the Road Bandit, and under 15% against Gorou Redhorn.
- An even fight lasts 6 to 14 player turns.

For a level 10 player with starting gear against ordinary enemies at level 10:

- Putting every point in any one affinity wins at least 8 points more often than leaving them unspent.
- The best and worst single affinities are within 20 points of each other.
- Putting every point in the player's own element wins 75 to 95%.

For the Genin career, checked by `tests/career.test.ts` with a bot that buys upgrades and plays the hardest mission it can:

- Reaching level 20 takes 60 to 170 missions with every element.
- A well-equipped player at a mission's level wins it 55 to 95% of the time, averaged over the five elements.

## 15. Long-term progression (Milestones 5 to 10)

There is no linear cutscene story. The main quest is a ladder of rank exams. Between exams the player loops through fights, upgrades and side modes to prepare for the next gate.

### Rank ladder

| Rank | Levels | Exam to leave it | Passing unlocks |
|---|---|---|---|
| Genin | 1 to 20 | Chunin Exam, at level 20 | Cap 40, second element, Grade B missions, Pet Shop |
| Chunin | 20 to 40 | Jounin Exam, at level 40 | Cap 60, first Talent, Grade A missions |
| Jounin | 40 to 60 | Special Jounin Exam, at level 60 | Cap 80, second Talent |
| Special Jounin | 60 to 80 | None | Endgame: Sage Mode, boss materials, leaderboards |

At the cap, XP stops until the exam is passed. A failed stage can be retried at no cost, and cleared stages stay cleared. All Genin missions are Grade C.

### Exams

| Exam | Stages |
|---|---|
| Chunin | Written test, scroll hunt, team battle, final duel, promotion match |
| Jounin | Hand-seal memory game; solo tower of four fights ending against a copy of the player's own build; colour-code barrier puzzle; team battle where floor seals strengthen one element and weaken another; eight-headed serpent boss with two allies |
| Special Jounin | A war campaign mixing reflex and observation games with captain boss fights |

The tower's final fight copies the player's equipment as they enter it, so unequipping a strong weapon first is a legitimate trick.

### Side modes

| Mode | Purpose | Needs a server |
|---|---|---|
| Hunting House | Giant bosses that drop materials not sold in the Shop | No |
| Blacksmith | Forges weapons, outfits and back items from materials | No |
| Pet garden | Trains and evolves pets, which fight beside the player | No |
| Daily tasks and scratch cards | Short goals with free rewards | No, but the device clock can be cheated |
| Arena | Fights AI-controlled copies of other players' builds | Yes. Computer-made rivals first |
| Clans and clan wars | Donations, shared buildings, seasonal wars | Yes |
| Leaderboards and seasonal events | Rankings, limited bosses and cosmetics | Yes |

### What this changes in the current design

- **Battle state.** Rules now hold one `player` and one `enemy`. Milestone 5 turns each side into a list and adds a target to every action. It comes before the exams, pets and 2v2 missions, which all depend on it. Sections 3 to 6 already work for any number of fighters, except that ties need one more rule: party order.
- **New effects.** Healing and purify jutsu, and area attacks, need new rules in sections 4 to 6.
- **Second element.** The academy rule in section 11 and the save's single `element` both change with the Chunin Exam.
- **Names.** Bosses, Talents, factions and characters get original names. Ninja Saga's own names are not used.
