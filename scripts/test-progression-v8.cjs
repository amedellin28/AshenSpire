'use strict';
// Level progression uses real engine choices and persisted save records.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const context=vm.createContext({console,Math,Date,JSON,structuredClone});
for(const f of ['content.js','world-expansion.js','room-expansion.js','loot-expansion.js','engine.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist',f),'utf8'),context,{filename:f});
const C=context.SPIRE_CONTENT,E=context.SpireEngine,copy=x=>JSON.parse(JSON.stringify(x));
class Storage{constructor(){this.m=new Map()}getItem(k){return this.m.get(k)||null}setItem(k,v){this.m.set(k,String(v))}}
function fresh(cls='Fighter'){const store=new Storage(),e=new E(store);e.newRun({class:cls,race:'Human',base:[15,14,13,12,10,8],seed:24,startingRelic:'ember-charm'});return {e,store}}
function action(e,id){assert(e.getView().options.some(o=>o.id===id&&!o.disabled),id+' should be available');return e.act(id)}
function level(e,n){e._xp((n-3)*145-e.run.xp);assert.equal(e.run.level,n)}
function combat(cls,n){const {e}=fresh(cls);e.enterDev();level(e,n);e.run.pendingPerks=0;e.run.pendingFeats=[];e.run.floor=1;e._combat('sentry');e.run.combat.hp=e.run.combat.maxHP=999;return e}
function diffWithout(e,id,calc){const before=calc(),has=e._hasFeature;e._hasFeature=function(f){return f===id?false:has.call(e,f)};try{return before-calc()}finally{e._hasFeature=has}}
function chooseFeat(e,id){level(e,4);e._route();action(e,'perk-precision');assert.equal(e.getView().progression.pending.kind,'feat');action(e,'feat-'+id);assert(e._hasFeat(id));}
let passed=0;
function test(name,fn){fn();console.log('PASS '+name);passed++}

test('XP thresholds, HP growth, specialization and milestone choices are fully visible and persisted',()=>{
 const {e,store}=fresh(),p=e.getView().progression,hp=e.run.maxHP;
 assert.equal(p.levelStartXP,0);assert.equal(p.nextLevelXP,145);assert.equal(p.cap,16);assert.equal(p.nextMilestone.level,4);
 e._xp(144);assert.equal(e.run.level,3);e._xp(1);assert.equal(e.run.level,4);assert.equal(e.run.maxHP,hp+5);
 e._route();assert.equal(e.getView().progression.pending.kind,'perk');assert.deepEqual(copy(e.run.pendingFeats),[4]);
 action(e,'perk-precision');assert.equal(e.getView().progression.pending.kind,'feat');e.save();
 const restored=new E(store);assert.equal(restored.getView().progression.pending.level,4);
 const old=restored.run.maxHP;action(restored,'feat-tough');assert.equal(restored.run.maxHP,old+8);
 assert.equal(restored.getView().progression.feats[0].name,'Tough');assert.equal(restored.getView().phase,'route');
 const reloaded=new E(store);assert.equal(reloaded.run.maxHP,old+8);assert(reloaded._hasFeat('tough'));assert.equal(reloaded.run.perks.precision,1);
 // Multiple levels queue distinct milestones (no duplicates, even after reload).
 level(reloaded,16);reloaded._route();assert.equal(reloaded.getView().progression.nextLevelXP,null);
 assert.deepEqual(copy(reloaded.run.pendingFeats),[8,12,16]);for(let i=0;i<12&&reloaded.getView().progression.pending?.kind==='perk';i++)action(reloaded,reloaded.getView().options.find(o=>!o.disabled).id);
 assert.equal(reloaded.getView().progression.pending.kind,'feat');
 assert(reloaded.getView().options.find(o=>o.id==='feat-tough').disabled);
 for(const id of ['skill-expert','mental-reserve','field-medic'])action(reloaded,'feat-'+id);
 assert.equal(reloaded.run.featChoices.length,4);assert.deepEqual(copy(reloaded.run.featChoices.map(f=>f.level)),[4,8,12,16]);
 assert.equal(reloaded.getView().phase,'route');assert.equal(reloaded.run.pendingFeats.length,0);const xp=reloaded.run.xp;reloaded._xp(9999);assert.equal(reloaded.run.level,16);assert(reloaded.run.xp>xp);assert.equal(reloaded.run.pendingFeats.length,0);
});
test('Fighter Second Wind only once, Combat Superiority and Veteran’s Momentum work',()=>{
 const e=combat('Fighter',5);e.run.hp-=15;const hp=e.run.hp;e._forced=1;const first=e._classCombatAct('special');assert.equal(e.run.hp,hp+4);assert(first.guard);e._forced=1;e._classCombatAct('special');assert.equal(e.run.hp,hp+4);
 level(e,9);assert.equal(diffWithout(e,'combat-superiority',()=>e._classProfile('special').damage),3);assert.equal(diffWithout(e,'combat-superiority',()=>e._classProfile('signature').damage),3);
 level(e,13);e._combat('sentry');assert.equal(e._classResource().value,1);
});
test('Ranger Deadly Quarry and Volley Expert raise real power, Relentless Pursuit restores on victory',()=>{
 const e=combat('Ranger',5);e._classState().mark=true;assert.equal(diffWithout(e,'deadly-quarry',()=>e._classProfile('attack').damage),2);
 level(e,9);assert.equal(diffWithout(e,'volley-expert',()=>e._classProfile('technique').damage),5);
 level(e,13);e.run.hp-=20;e.run.resolve=0;const hp=e.run.hp;e._winCombat(e._result('success','WON','Victory.'));
 assert.equal(e.run.hp,hp+4+e._bonus('healVictory'));assert.equal(e.run.resolve,3+e._bonus('resolveVictory'));
});
test('Rogue Expert Backstab, Cunning Action and Uncanny Evasion affect damage, costs and mitigation',()=>{
 const e=combat('Rogue',5);assert.equal(diffWithout(e,'sneak-attack',()=>e._classProfile('signature').damage),5);
 level(e,9);assert.equal(e._tacticCost(),1);e.run.resolve=2;e._classCombatAct('technique');assert.equal(e.run.resolve,1);
 level(e,13);assert.equal(e._mitigate(10,'strike',true),8);assert.equal(e._mitigate(10,'strike',false),10);
});
test('Cleric Blessed Restoration, Channel Divinity and Radiant Bulwark actually change healing',()=>{
 const e=combat('Cleric',5);assert.equal(diffWithout(e,'blessed-restoration',()=>e._cureAmount()),4);assert.equal(e._clericHitHeal(),8);
 level(e,9);e.run.hp=1;e.run.resolve=2;assert(e.getView().options.find(o=>o.id==='signature'&&o.cost.resolve===2&&!o.disabled));e._cure();assert.equal(e.run.resolve,0);assert(e.run.hp>1);
 level(e,13);e.run.resolve=2;e.run.hp=1;const result=e._classCombatAct('signature');assert(result.guard);assert.equal(e.run.resolve,0);
 e.run.pendingPerks=0;e.run.pendingFeats=[];e._route();e.run.hp=1;e.run.resolve=2;assert(e.getView().options.find(o=>o.id==='road-prayer'&&o.cost.resolve===2&&!o.disabled));
});
test('Wizard Empowered Evocation, Arcane Recovery and Sustained Flame alter actual spell attacks',()=>{
 const e=combat('Wizard',5);assert.equal(diffWithout(e,'empowered-evocation',()=>e._classProfile('special').damage),3);
 level(e,9);assert.equal(e.run.maxUses,4);level(e,13);e.run.resolve=e.run.maxResolve;e._forced=20;e._classCombatAct('signature');assert.equal(e._classState().burning,3);const hp=e.run.combat.hp;
 const result=e._combatAct('guard');assert.equal(e.run.combat.hp,hp-4);assert.equal(e._classState().burning,2);assert.match(result.story,/4 fire damage/);
});
test('Warlock Hunger of the Pact, Eldritch Surge and Pact Mastery alter healing, hex and power rounds',()=>{
 const e=combat('Warlock',5);e.run.hp-=20;e._forced=20;const hp=e.run.hp;e._classCombatAct('special');assert.equal(e.run.hp,hp+9);
 level(e,9);const p=e._enemyPlan().attack,d=e._classProfile('attack').damage;e._classCombatAct('signature');assert.equal(e._enemyPlan().attack,p-4);assert.equal(e._classProfile('attack').damage,d+6);
 level(e,13);e.run.resolve=e.run.maxResolve;e._classCombatAct('technique');assert.equal(e._classState().pact,3);
});
test('Paladin Aura of Resolve, Improved Divine Smite and Unbroken Vow are mechanically active',()=>{
 const e=combat('Paladin',5);e.run.hp-=20;e._forced=20;const hp=e.run.hp;e._classCombatAct('special');assert.equal(e.run.hp,hp+9);
 level(e,9);assert.equal(diffWithout(e,'improved-smite',()=>e._classProfile('signature').damage),6);e._classState().resource=2;e.run.corruption=30;e._forced=1;e._classCombatAct('signature');assert.equal(e.run.corruption,22);
 level(e,13);e._combat('sentry');assert.equal(e._classResource().value,2);
});
test('Bard Song of Valor, Font of Inspiration and Beacon of Hope also affect allies',()=>{
 const e=combat('Bard',5),d=e._classProfile('attack').damage;e.run.resolve=e.run.maxResolve;e._classCombatAct('technique');assert.equal(e._classProfile('attack').damage,d+5);
 level(e,9);e._combat('sentry');assert.equal(e._classResource().value,2);
 level(e,13);const pet=Object.keys(C.pets)[0];e._pet(pet);e.run.petHp=1;const p=e._enemyPlan().attack;e._classCombatAct('signature');assert.equal(e._enemyPlan().attack,p-6);assert.equal(e.run.petHp,Math.min(7,C.pets[pet].hp));
});
test('All 24 class features have distinct copy and unlock exactly at level 5, 9 or 13',()=>{
 const names=new Set();for(const cls of Object.keys(C.classes)){const {e}=fresh(cls);const features=e.getView().progression.features;assert.deepEqual(copy(features.map(x=>x.level)),[5,9,13]);for(const f of features){assert(!f.unlocked);assert(f.description.length>20);names.add(f.name);level(e,f.level);assert(e.getView().progression.features.find(x=>x.id===f.id).unlocked);assert(e.getView().progression.levelBenefits.some(x=>x.includes(f.name)));}}
 assert.equal(names.size,24);
});
test('All selectable feat effects are real (skill checks, rerolls, guard, ability points, use/cost and healing)',()=>{
 for(const id of ['skill-expert','lucky','defensive-duelist','field-medic','tactical-adept','inspiring-leader','ability','mental-reserve']){
  const {e}=fresh();const initial={check:e._skillBonus('DEX'),guard:e._guardBonus(),heal:e._draughtBonus(),maxUses:e.run.maxUses,tactic:e._tacticCost(),stat:e.run.stats[0],resolve:e.run.maxResolve,ally:e._allyDamageBonus('pet'),pots:e.run.potions};chooseFeat(e,id);
  if(id==='skill-expert')assert.equal(e._skillBonus('DEX'),initial.check+2);
  if(id==='lucky'){const dice=[1,20,1];e._die=()=>dice.shift();const r=e._roll(0,10);assert.equal(r.reroll,1);assert.equal(r.roll,20);assert(e.run.featLuckUsed);assert.equal(e._roll(0,10).roll,1);e._route();assert(!e.run.featLuckUsed)}
  if(id==='defensive-duelist'){assert.equal(e._guardBonus(),initial.guard+2);assert.equal(e._mitigate(10,'strike',true),9)}
  if(id==='field-medic'){assert.equal(e._draughtBonus(),initial.heal+4);assert.equal(e.run.potions,initial.pots+1)}
  if(id==='tactical-adept'){assert.equal(e.run.maxUses,initial.maxUses+1);assert.equal(e._tacticCost(),initial.tactic-1)}
  if(id==='inspiring-leader')assert.equal(e._allyDamageBonus('pet'),initial.ally+2);
  if(id==='ability')assert.equal(e.run.stats[0],initial.stat+2);
  if(id==='mental-reserve')assert.equal(e.run.maxResolve,initial.resolve+3);
 }
});
test('Existing 60-floor saves gain earned feat choices once and preserve prior perks, doors and RNG',()=>{
 const {e,store}=fresh();level(e,8);e.run.pendingPerks=0;e.run.pendingFeats=[];e.run.perks.precision=2;e._route();
 const doors=copy(e.run.doors),rng=e.run.rng,hp=e.run.maxHP;
 for(const key of ['progressionVersion','featChoices','pendingFeats','featLuckUsed','levelBenefits'])delete e.run[key];e.save();
 const migrated=new E(store);assert.equal(migrated.run.level,8);assert.equal(migrated.run.perks.precision,2);assert.equal(migrated.run.maxHP,hp);
 assert.equal(migrated.getView().progression.pending.kind,'feat');assert.deepEqual(copy(migrated.run.pendingFeats),[4,8]);action(migrated,'feat-tough');
 const saved=new E(store);assert.deepEqual(copy(saved.run.pendingFeats),[8]);action(saved,'feat-field-medic');assert.equal(saved.getView().phase,'route');assert.deepEqual(copy(saved.run.doors),doors);assert.equal(saved.run.rng,rng);assert.equal(saved.run.perks.precision,2);assert.equal(saved.run.maxHP,hp+8);
 const again=new E(store);assert.equal(again.run.featChoices.length,2);assert.equal(again.run.pendingFeats.length,0);assert.equal(again.run.maxHP,hp+8);
});
test('Imported 10-, 15- and 36-floor saves remain on original progression or perk rules',()=>{
 for(const n of [10,15,36]){const {e,store}=fresh('Cleric');e.run.maxFloor=n;delete e.run.progressionVersion;delete e.run.pendingFeats;delete e.run.featChoices;e.run.level=8;e.run.xp=1000;e._route();e.save();const old=new E(store);assert.equal(old.run.maxFloor,n);assert.equal(old.getView().progression.features.length,0);assert.equal(old.getView().progression.feats.length,0);assert.equal(old._cureCost(),3);}
});
test('Developer feat preview can exercise all milestones without touching real progress',()=>{
 const {e,store}=fresh(),before=JSON.stringify([...store.m]);e.enterDev();
 for(let i=0;i<4;i++){const v=e.devJump(5,'feat');assert.equal(v.progression.pending.kind,'feat');action(e,v.options.find(o=>!o.disabled).id)}
 assert.equal(e.run.featChoices.length,4);e.exitDev();assert.equal(JSON.stringify([...store.m]),before);assert.equal(e.run.level,3);
});
console.log(passed+' progression regression groups passed.');
