# The Ashen Spire — implementation contract
Original D&D-inspired, branching 36-floor roguelite (12 floors per act), NOT a card battler, no story/names/locations from The Long Night. Keep old project untouched. Test branch browser local-storage namespace: ashen-spire-test-run-v1 and ashen-spire-test-meta-v1. The release build uses the original production keys ashen-spire-run-v1 and ashen-spire-meta-v1. HTML data-build="main" opts in to release; test/default uses isolated keys.

## Files
- dist/content.js: content designer only; classic script, globalThis.SPIRE_CONTENT = object.
- dist/engine.js: gameplay engineer only; classic script, globalThis.SpireEngine = class.
- dist/ui.js and dist/style.css: UI engineer only. Root provides index; coordinate with engine/content directly if adjustments.
- Lead owns assets, index, README, tests, deployment. Each agent may add temporary tests in /tmp but only edit assigned files.

## Data (SPIRE_CONTENT)
stats: ['STR','DEX','CON','INT','WIS','CHA']; labels array ['Strength',...].
races keyed by name -> {desc,bonus:[6]}; 16 races.
classes keyed by name -> {desc,hp,ac,stat:'STR' etc.,weapon,skill,damage (fixed special dmg),ability (description),summon:{name,hp,damage,art}}; eight original class archetypes.
backgrounds keyed by name -> {desc,skills:['DEX','WIS']}.
pets keyed by id -> {name,desc,hp,damage,ac,art}, 5; companions keyed by id -> {name,desc,hp,damage,ac,art}, 4 original names.
relics keyed by id -> {name,desc,rarity,effect,value,art?}; effects: 'healVictory' (hp), 'bonusAttack' (to hit), 'bonusDamage' (damage), 'bonusCheck' (modifier), 'goldVictory', 'resolveVictory', 'bonusGuard', 'summonTurns','petDamage','revive','startPotion','maxHP', 'reroll' (once per encounter), 'cursePower' (+damage,+corruption on win). Use 14+ meaningful original items.
equipment keyed by id -> {name,desc,slot:'weapon'|'armor',attack (optional),damage (optional),ac(optional),price}.
enemies keyed by id -> {name,desc,kind:'normal'|'elite'|'boss',minFloor,maxFloor,hp,ac,attack,die,art}. 6+ normal, 3 elites, three boss ids 'gravewarden','astral-architect','sovereign' at floors 12/24/36.
events array -> {id,title,story,art,options:[{label,description,stat? (if checked),dc?,success:{story,hp?,gold?,resolve?,corruption?,potions?,xp?,relic? (true=random),pet? (pet id),companion? (id)},failure:{same},effect:{same for no-roll}}]}; 8+ varied original events, safe exit option in each.
roomTypes keyed by type (combat,elite,event,merchant,rest,treasure,boss), {label,desc,art}.
Art strings relative e.g. 'art/crypts.webp'. Hero/cover 'art/spire.webp'.
## Engine
new SpireEngine(storage=localStorage), fields run (null or serializable), meta (serializable), devMode boolean; restore run from namespaced key automatically without changing title until UI chooses Continue.
newRun({name,race,class,background,base:[six integer scores],abilityMethod,startingRelic?}) -> run, phase route. base+races bonus and maxHP (class hp+3*CON mod), basic d20+stat mod+2 vs enemy AC, nat20 auto hit/nat1 auto miss. Skill checks d20+stat mod+2 if trained vs DC. Ensure safe boundaries and no dead ends.
getView() returns {phase,title,subtitle,story,art,options:[{id,label,description,tag,disabled}],result:null|{tone:'success'|'failure'|'critical'|'victory'|'choice',title,story,roll?,modifier?,total?,target?,targetLabel?,changes:[{label,value,tone}]},run,meta,devMode}.
run contract: {name,race,class,background,base,stats (final array),level,xp,hp,maxHP,ac,resolve,maxResolve,gold,potions,corruption,floor (0-36),maxFloor:36 (10/15 for legacy saves),phase,path:[{floor,kind,label}],doors:[{id,kind,label,desc,art}],relics:[id],equipment:{weapon:id or null,armor:id or null},pet:null|id,companions:[id],combat:null|{id,name,hp,maxHP,ac,turn,intent,summon?},log:[string],seed,outcome}. Add other engine-specific fields as needed. meta includes {runs,wins,essence,bestFloor,unlockedRelics:[id]} (or compatible refinements).
Route each depth has 2-3 different door choices; boss at 12, 24, and 36. All chambers resolve, route or end (boss 36 victory). Reward choices with relics/equipment. Standard D&D combat actions, guard, healing, class ability/summons, pet and recruit allies. Enemy telegraphs visible pre-action. XP + levels, gold shops/rests, corruption consequence. Victory/defeat meta progression: unlock different starting relic(s) through milestones, no automatic stat bonuses or endless grind.
act(optionId): execute exactly one legal view option; returns getView(); invalid/disabled does nothing. getView generates no RNG/mutations; option ids stable until action. Non-combat decisions need result, roll decisions must include accurate D20 math and actual resource changes. Provide logs and result story.
Public helpers: save(), abandon() (end run with earned essence once then meta persists), enterDev() (clone current or fresh sandbox), exitDev() (restore original run/meta), devJump(floor,kind) (set/spawn room directly, clamp 1-36; specify), devRoll(value) (normal null, 1..20 or 'pass'/'fail'), devRefill(), devSet({hp,resolve,gold,potions,corruption}), devGiveRelic(id). Fresh sandbox from title; no normal save mutation.
## UI
Title New expedition, Continue, Chronicle/Meta if desired, Dev tools. Character creation: race/class/background selections, name, four methods 4d6 drop low assign, manual, 27 point buy, standard array; starter relic selector eligible; default easy onboarding. Main expedition screen showing hero stats bars/hover explanations, floor progress & door choices, scene/creature art, combat intent, exact d20 check feedback (roll animation and outcome, distinct cues and text/chips, persistent actual outcome), equipment/relics/pets/companions, journal/log, dev tools, mute music/SFX independently. Keyboard/mobile usable. Rules/labels. No copied interface from other game. Full screen dark fantasy pixel typography and image-centric layout with unique title, tower setting and visual identity.
## Art assets
Generic user-owned assets copied: fonts/nightwatch-pixel.woff, music/explore.mp3, music/combat.mp3, sfx/select.mp3, sfx/roll.mp3,sfx/success.mp3,sfx/failure.mp3.
art/icons/{experience,gold,journal,lantern,pack,potion,relic,shield,weapon}.webp
art/{wolf,raven,fox,hound,lynx,iron-sentinel,spectral-stag,shadow-familiar,dawn-wisp,ember-elemental,bound-shade,oath-guardian,echo-spirit}.webp
Lead will generate new artwork mapped into art/spire.webp, crypts.webp, forge.webp, sanctuary.webp, bazaar.webp, treasure.webp, mystery.webp, gravewarden.webp, sovereign.webp, boneguard.webp, cavern-mite.webp, iron-wraith.webp, ash-hound.webp, sporeling.webp, flame-adept.webp, elite-revenant.webp, elite-stalker.webp, elite-construct.webp. Companion portraits art/mercenary.webp, scout.webp, healer.webp, scholar.webp. Lead may use permissible generic existing original assets as temporary fallback before new art; no old campaign scene text or character names.


## Test branch v0.5 addendum
- Each class has a distinct primary (special) and technique (technique), with classCombat view data, truthful costs and status descriptions; techniques cost resolve and are once per encounter.
- Class-exclusive gear and relic records use classOnly; reward and shop generation must filter eligible classes and floor availability. The effects classPower, classUses and tacticCost influence class attacks and resources.
- Old 10/15-floor saves may be imported to the test namespace and retain original route milestones.
- Animation Lab previews scripted combat and other cues without changing engine or saved state. Live UI resolves rolls before colors, HP loss, ally cues or outcomes.

- Character portraits: art/portraits/<class-key-lowercase>/<race-key-lowercase>.webp, covering 8 classes × 16 races. Player UI uses race/class-specific entries; pet/summon portraits remain distinct.
