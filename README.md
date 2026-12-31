# The Ashen Spire
An original D&D-inspired turn-based roguelite, independent of The Long Night campaign.

**v0.11 — Mobile readability** improves the phone interface without changing encounter rules.

**v0.10 — Guardians of the Shifting Spire** adds randomized guardian pools, diverse regional NPCs and monster tactics to the 60-floor campaign.

**v0.9 — Arms of the Spire** expands the 60-floor expedition with repeatable equipment tempering, a deeper class-exclusive loot pool, new illustrated relics, and more rewarding elite victories. Narrative comes first in each encounter. Four original victory cues celebrate skirmishes, elites, guardians, and the summit while separate persistent Music and SFX sliders control loudness. Existing save lengths and earned progress are preserved; game progress and permanent unlocks remain local to the browser.

## Play locally
No dependencies or build step. From the repository root:

```sh
python -m http.server 8000
```

Open http://localhost:8000. The root entry also supports GitHub Pages' branch deployment: choose the desired branch and /(root) as the publishing source. Keep the production Pages source on main while testing the experimental branch. A static host can publish the root or dist directory.

## Development
- dist/content.js — game content, creatures, relics, events
- dist/engine.js — procedural expedition, D20 combat, effects, persistence
- dist/ui.js — character creation, interface, effects and developer tools
- dist/style.css — original dark fantasy pixel-art interface
- dist/art/ — artwork
- dist/music and dist/sfx — original reusable audio assets
- scripts/test-game.cjs — dependency-free automated regression tests

Developer tools create an isolated sandbox; experimental changes never affect the real expedition or unlocks.

Run the regression suite with Node.js 18 or newer:

```sh
for test in scripts/test*.cjs; do node "$test"; done
```

The initial release contains 16 races, 8 classes, 20 relics, 12 branching narrative encounters, five recruitable pets, four companions, and bosses on floors 5 and 10. It is an original D&D-inspired rules adaptation, rather than a complete implementation of tabletop D&D. Balancing and encounter variety remain areas for ongoing playtesting.

## v0.2 — Atmosphere & combat

- Ten floor-specific panoramic pixel-art environments alongside uncropped encounter illustrations and an enlarged artwork view.
- Separate original Ashen Spire exploration, upper-floor, battle and boss tracks, plus dedicated enemy hit/miss/dread sound cues.
- A more dangerous climb and staged, explicit player and enemy turn feedback. Combat results retain their actual dice and resource changes rather than presenting random cosmetic numbers.
- Existing browser saves and developer sandbox remain supported. For the rebalanced experience, start a fresh expedition.

## v0.3 — Readable combat & distinctive loot

- Item-specific original pixel artwork for relics, equipment, starting weapons, armor and consumables.
- Inspect item artwork and gameplay effects in reward, merchant and inventory views.
- Clearly telegraphed enemy actions with hit modifiers, damage ranges, dread effects, and guard guidance before committing to a turn.
- Dice suspense: outcome-specific colors and effects are held until the roll is revealed.
- Clearer selection and acquisition feedback, with the selected reward identified immediately.

## v0.4 — The complete ascent

New expeditions now span three acts, each ending in a guardian:

| Act | Floors | Milestone |
| --- | --- | --- |
| The Buried Bastion | 1–5 | The Gravewarden |
| The Gilded Mechanism | 6–10 | The Astral Architect |
| The Hollow Crown | 11–15 | The Cinder Sovereign |

- 20 distinct enemies, 21 branching narrative encounters, 28 relics, 10 equipment upgrades, plus the existing classes, races, pets, summons and companions.
- Six in-run specialization paths with rank caps, meaningful gear comparisons and level-up choices after selecting combat spoils.
- Room danger and reward previews, an act-based route tracker and an expedition summary. Non-final guardian victories restore some resources.
- Beating the fifteen-floor campaign unlocks Ascendant difficulty for future expeditions. Depth milestones continue to unlock starter relics. Existing ten-floor saves remain ten-floor runs; start a fresh expedition for the new campaign.
- Five original new panoramic environments, distinct new encounter and item artwork, and two original soundtrack cues for the final act and final boss.
- The isolated developer sandbox can jump to all fifteen floors, test perks, force rolls and inspect items without mutating the real save.

### Balance playtesting

```sh
node scripts/test-game.cjs
node scripts/simulate-game.cjs 30
```

The second command runs 30 deterministic expeditions per class (240 total) against an automated heuristic. It uses actual RNG and no developer cheats and is a repeatable signal for tuning, not a prediction of player win rates. Real-world playtesting and subsequent balancing are expected.


## v0.5 — The extended climb

| Act | Floors | Guardian |
| --- | --- | --- |
| The Buried Bastion | 1–12 | The Gravewarden |
| The Gilded Mechanism | 13–24 | The Astral Architect |
| The Hollow Crown | 25–36 | The Cinder Sovereign |

- All 36 floors have distinct panoramic pixel-art scenery; 21 new environments fill out the climb. Enemy difficulty, room pools and late rewards progress across the extended campaign.
- Each of the eight classes has a primary ability and a tactical technique with distinct combat effects. Class-exclusive reward pools contain three items per class, with 24 new illustrated icons.
- Animation Lab: open it from the title screen or developer tools to preview attack, miss, critical, damage/healing, enemy and ally actions, summoning, acquisition and other effects without changing your expedition.
- Regular combat reveals the actual die outcome before applying outcome-specific feedback. The animated HP/resolve display follows the real results and the combat log remains available.
- The test build uses separate browser save and audio preference keys; main restores existing production saves in their original 10- or 15-floor campaigns, and new runs use 36 floors.
- The balance sample used 256 unforced seeded expeditions: 123 wins (48.0%), zero stalled runs. Simulation results are not human win-rate predictions; Rogue in particular needs ongoing playtesting.

- Original class-and-race-specific character portraits for all 128 combinations, shared between creation, the character panel, and combat feedback.

## v0.6 — Paths & identities

- New trapped passages, ancient shrines, runic forges, traveler camps and unstable rifts add new decisions alongside the existing combat, rest, merchant, event and treasure rooms. Six original panoramic illustrations distinguish the new categories and vault.
- Eight classes have additional tactical identities, and all sixteen ancestries have gameplay traits. Clerics have self-healing, including outside combat. The new mechanics also apply to imported legacy campaigns without changing their total floor counts.
- Dice still animate automatically, but every result waits for the player to choose Next action or Continue. Skip sequence and Escape are still available when the player chooses to use them.
- Party and ancestry details are inspectable; custom help tooltips no longer compete with browser-native title tooltips.
- Twelve new original action sound effects cover blades, blunt weapons, bows, daggers, multiple spell schools, healing and enemy attacks. The Animation Lab includes individual previews, and the SFX toggle applies to them.
- The original v0.6 test build used an isolated save namespace. These improvements are now incorporated in the v0.7 production release; existing production saves are retained.

Run the engine and UI regression checks before merging:

```sh
node scripts/test-game.cjs
node scripts/test-classes-v6.cjs
node scripts/test-rooms-v6.cjs
node scripts/test-assets-v6.cjs
node scripts/test-ui-v6.cjs
```


## v0.7 — The Starless Ascent

| Act | Floors | Guardian |
| --- | --- | --- |
| The Buried Bastion | 1–12 | The Gravewarden |
| The Gilded Mechanism | 13–24 | The Astral Architect |
| The Hollow Crown | 25–36 | The Cinder Sovereign |
| The Drowned Reliquary | 37–48 | The Salt Leviathan |
| The Starless Citadel | 49–60 | The Hollow Emperor |

- 24 new illustrated floor panoramas, 16 new creatures (including two guardians), three original soundtrack cues, and expanded enemy intentions.
- 27 new branching encounters, 21 named NPCs, and three room types (library, alchemy lab, and trial). New encounters include recruitment, trades, checks and meaningful resource decisions.
- 24 additional illustrated relics, 16 class-specific equipment upgrades, five new pets, and six new companions; new effects interact with character abilities.
- Level cap 16 for the 60-floor ascent, with four new late-game specializations, improved class tuning, and preparation refuges before guardian gates.
- Searchable Atlas & Codex: browse 60 floors, the bestiary, encounters, relics, equipment and allies. Floor images can be enlarged.
- The developer sandbox supports all 60 floors and new room types. New content is intended for new 60-floor runs; legacy campaigns retain their original content and guardian balance.
- Automated balance sample: 20 victories across 64 seeded expeditions (31.3%), zero progression stalls. Class performance varies and needs human playtesting; this simulation is not a measured human win rate.

Run all regression tests:

```sh
for test in scripts/test*.cjs; do node "$test"; done
node scripts/simulate-game.cjs 8
```


## v0.8 — Heroic Milestones

- Every level increases maximum HP and restores some health; each third modern level adds attack/damage, ally proficiency, and improved draughts. The XP bar shows the next level and upcoming milestone.
- In the 60-floor expedition, each of the eight classes gains three automatic, distinct ability improvements at levels 5, 9 and 13 (24 class talents total). Examples include Fighter Second Wind, Cleric Channel Divinity, Wizard Arcane Recovery and Rogue Uncanny Evasion.
- At levels 4, 8, 12 and 16, choose one of nine one-time feats: Tough, Mental Reserve, Skill Expert, Fortune’s Favor, Defensive Duelist, Field Medic, Tactical Adept, Inspiring Leader or Ability Improvement. Feats remain active for that expedition and are separate from ordinary specializations.
- Level-up screens list the actual earned benefits, show feat and specialization choices separately, and celebrate each acquisition with a manual result reveal. Character creation shows class progression. Developer tools can jump directly to a feat choice.
- Updated 60-floor saves retain earned perks, XP, equipment, and routes; earned milestone feat choices are queued after the current room (or immediately at a route screen). Older 10/15/36-floor campaigns retain their original mechanics and lengths.
- The enemy telegraph now shows only the planned action; actual dice math and outcomes remain in the action result and log.
- Thirteen original instrumental tracks (96–120 seconds, over 22 minutes total) cover exploration, sanctuary, merchant, mysteries, treasure, physical and magical enemies, elites, and guardians. Existing soundtrack cues remain in rotating contextual playlists. 1.8-second room crossfades and 4-second playlist overlaps avoid hard cuts. Audio preferences and the mute toggle are preserved.
- Late 60-floor guardians have been tuned to account for character power growth. The final seeded simulation produced 26/64 victories (40.6%), with no stalls; all 31 summit attempts reached level 16 and chose the final feat before entering the final gate. These are automated heuristics, not human playtest win rates.


## v0.9 — Arms of the Spire

- **Tempering:** Any equipped weapon or armor, including starting, rare, and legendary gear, can be upgraded again at subsequent runic forges. Weapon ranks add 2 damage per rank and 1 attack bonus every third rank; armor ranks add 1 AC on odd ranks and 1 physical damage reduction on even ranks. Stat previews, equipment tooltips and acquisition feedback reflect the actual new rank. Gold or Resolve costs increase with rank. Enhancement ranks belong to their equipment slots and transfer to newly equipped gear, so replacing gear never erases your investment. Ranks reset between expeditions.
- **Elite spoils:** Elite and guardian victories present curated, distinct weapon and armor options when available, prioritize class-exclusive and high-rarity depth-appropriate gear, avoid your equipped items, and reduce recent repeats. Choose a free tempering rank instead when offered, or another reward; only one spoil is claimable. New options include 16 weapons, 8 armor pieces and 8 relics, all with individual original pixel-art icons.
- **Narrative-first encounters:** Room descriptions appear immediately beneath the encounter heading, before artwork, intended enemy actions and choices. The single-action enemy telegraph remains intact.
- **Audio:** Four original short musical victory cues play once when the appropriate encounter-won stage is revealed, duck the background track briefly and restore it afterward. The Volume button offers independent persistent Music and SFX sliders from 0–100%, alongside existing mute switches. Sequences still wait for explicit player input.
- Existing 60-floor runs gain the new gear system and keep their earned items and progress. Legacy 10-, 15- and 36-floor campaigns retain their original loot and forge rules.
- Dedicated automated tests cover repeatable rank scaling, migration, free and paid enhancement, curated loot, all 32 new artwork assets, narrative order, actual manual victory reveals, persisted audio controls and soundtrack ducking.
- Late guardian pressure increases on floors 36, 48 and 60 while the new equipment ranks remain fully effective. The final seeded simulation produced 36/64 victories (56.3%), zero stalls, and all 39 summit attempts reached level 16 and selected the final feat. This is an automated heuristic, not measured human win rates; further hands-on balancing is encouraged.


## v0.10 — Guardians of the Shifting Spire

- Each of five acts draws one of three guardians independently from its seeded pool (15 guardians total, 10 new). Bosses are not revealed until the gate is reached. A seed is reproducible; existing revealed fights and defeated guardians are retained when upgrading saves.
- Ten additional regional normal or elite foes and sixteen branching encounters with named NPCs, each with its own original pixel-art illustration. Recent offers and previously visited content are deprioritized when alternatives are available; dangerous crossroads vary by act and seed. Encounter pools still respect region and depth.
- Seven additional enemy actions: fortification, empowerment, recovery, weakening, armor exposure, poison and summoning reinforcements. Statuses affect real combat math, expire naturally, and are readable in a compact panel. Guard shortens harmful conditions and mitigates secondary damage. Reinforcements have their own HP and can be directly attacked; only one is active at once, and a foe can summon at most two per fight. Reinforcements use matching creature-family art.
- Guardian-specific normal and enraged action sequences. The next enemy action stays concise, and the manual result sequence shows the real effect, including damage from poison or reinforcements separately.
- Developer sandbox: choose a floor, room type and specific enemy or NPC scene to test exact encounters without touching production progress.
- Existing 10-, 15- and 36-floor expeditions retain their original guardian lineups and combat rules. The expanded system applies to 60-floor expeditions.
- Dedicated tests cover 180 boss seeds (128 distinct lineups), 84 NPC choice outcomes, the natural encounter pools, all 36 original new art assets, status expiration, reinforcement targeting and migration.
- Automated balance sample: 42/64 victories (65.6%), zero stalls. Late guardians have slightly more stamina and damage to compensate for turns spent on tactical actions. This remains a small heuristic sample, not a human win rate; the overall balance is still subject to playtesting.

## v0.11 — Mobile readability

- Responsive phone layout at widths up to 760px, including single-column combat and reward choices, 16–17px encounter prose and action descriptions, clearer labels, larger touch controls, and safe-area spacing.
- Mobile-only bottom navigation switches between Encounter, Character (stats, progression, gear, companions) and Expedition (map, relics, log). Compact Controls menu keeps audio, save, atlas and sandbox controls available without filling the screen.
- Tap question marks for a readable explanation dialog; inspect equipped items, relics and allies with a closeable detail sheet. Desktop hover explanations remain available.
- Dice and action results use a scrollable mobile dialog with persistent manual Next action/Continue controls. The original desktop layout and saved expeditions remain intact.
- Browser QA exercised 320px, 390px, and 430px phone-width layouts and the desktop three-column layout. Actual iOS and Android hardware still need player testing.
