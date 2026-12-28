# The Ashen Spire
An original D&D-inspired turn-based roguelite, independent of The Long Night campaign.

Climb fifteen shifting floors across three acts, choose between combat, discoveries, rest and treasure, defeat three milestone guardians, and unlock the Ascendant challenge. Existing ten-floor expeditions can still finish their original campaign. Create your own character and build around relics, equipment and allies. Run and permanent unlocks are local to the browser, separate from The Long Night.

## Play locally
No dependencies or build step. From the repository root:

```sh
python -m http.server 8000
```

Open http://localhost:8000. The root entry also supports GitHub Pages' branch deployment: choose main and /(root) as the publishing source. A static host can publish the root or dist directory.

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
