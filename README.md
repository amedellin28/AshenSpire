# The Ashen Spire
An original D&D-inspired turn-based roguelite, independent of The Long Night campaign.

**v0.6** adds distinct class and ancestry mechanics, more varied rooms, player-paced results, and action-specific audio. v0.5 extended new expeditions to 36 shifting floors across three twelve-floor acts. Choose combat, discoveries, rest and treasure, defeat three milestone guardians, and unlock the Ascendant challenge. Legacy ten- and fifteen-floor saves retain their original campaign lengths if imported into their original save namespace. Create your own character and build around relics, equipment and allies. Run and permanent unlocks stay local to the browser. The release and test builds use separate storage namespaces.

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
node scripts/test-game.cjs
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

## v0.6 — Paths & identities (test build)

- New trapped passages, ancient shrines, runic forges, traveler camps and unstable rifts add new decisions alongside the existing combat, rest, merchant, event and treasure rooms. Six original panoramic illustrations distinguish the new categories and vault.
- Eight classes have additional tactical identities, and all sixteen ancestries have gameplay traits. Clerics have self-healing, including outside combat. The new mechanics also apply to imported legacy campaigns without changing their total floor counts.
- Dice still animate automatically, but every result waits for the player to choose Next action or Continue. Skip sequence and Escape are still available when the player chooses to use them.
- Party and ancestry details are inspectable; custom help tooltips no longer compete with browser-native title tooltips.
- Twelve new original action sound effects cover blades, blunt weapons, bows, daggers, multiple spell schools, healing and enemy attacks. The Animation Lab includes individual previews, and the SFX toggle applies to them.
- This build uses the isolated test save namespace. The production branch and its saves remain separate.

Run the engine and UI regression checks before merging:

```sh
node scripts/test-game.cjs
node scripts/test-classes-v6.cjs
node scripts/test-rooms-v6.cjs
node scripts/test-assets-v6.cjs
node scripts/test-ui-v6.cjs
```
