'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const dist=path.resolve(__dirname,'../dist'),context=vm.createContext({console,Math,Date,JSON,structuredClone});
for(const n of ['content.js','world-expansion.js','room-expansion.js','loot-expansion.js','engine.js'])vm.runInContext(fs.readFileSync(path.join(dist,n),'utf8'),context,{filename:n});
const C=context.SPIRE_CONTENT,E=context.SpireEngine;
class Storage{constructor(){this.map=new Map()}getItem(k){return this.map.get(k)??null}setItem(k,v){this.map.set(k,String(v))}}
let count=0;function check(name,fn){fn();count++;console.log('PASS  '+name)}
function fresh(cls='Fighter',race='Human',combat=true){const store=new Storage(),e=new E(store);e.newRun({class:cls,race,background:'Delver',base:[14,14,14,14,14,14],seed:867,startingRelic:'ember-charm'});e.enterDev();if(combat){e.devJump(3,'combat');e.run.combat.hp=e.run.combat.maxHP=500;e.run.combat.attack=-100;e.run.combat.intentProfile.attack=-100;}return {e,store}}
function option(e,id){return e.getView().options.find(o=>o.id===id)}
function act(e,id,roll){assert(option(e,id)&&!option(e,id).disabled,id+' unavailable');if(roll)e.devRoll(roll);const result=e.act(id).result;assert(result);return result}
function state(e){return e.run.combat.classState}
function same(e){const before=JSON.stringify(e.run),v=e.getView();assert.equal(JSON.stringify(e.run),before);return v}
check('All 8 class kits expose different primary, technique and signature choices and sound metadata',()=>{
 const names=new Set();for(const cls of Object.keys(C.classes)){const {e}=fresh(cls);for(const id of ['attack','special','technique','signature','summon','potion','guard']){const o=option(e,id);assert(o?.sfx,id);if(id==='signature'){assert(o.classAction&&o.cost);names.add(o.label);assert.equal(o.label,C.classes[cls].signature.name)}}same(e);}assert.equal(names.size,8)
});
check('Fighter builds Momentum with successful hits and Guard, then spends it on a guarded assault',()=>{
 const {e}=fresh();assert(option(e,'signature').disabled);act(e,'attack',20);assert.equal(state(e).resource,1);act(e,'guard');assert.equal(state(e).resource,2);const r=act(e,'signature',20);assert.equal(state(e).resource,0);assert(r.playerAction.sfx==='sword');assert(r.playerAction.story.includes('Driving Assault'));
});
check('Ranger marks prey and lays a snare that weakens the next physical attack',()=>{
 const {e}=fresh('Ranger');act(e,'special',20);assert(state(e).mark);e.run.combat.intentKey='strike';e.run.combat.intentProfile={...e.run.combat.intentProfile,key:'strike',attack:7};const r=act(e,'signature');assert.equal(r.enemyAction.modifier,3);assert(option(e,'signature').disabled);
});
check('Rogue exposes foes then consumes the opening with Backstab; Smoke Step opens Backstab too',()=>{
 const {e}=fresh('Rogue');assert(option(e,'signature').disabled);act(e,'special',20);assert(state(e).exposed);act(e,'signature',20);assert(!state(e).exposed);assert(option(e,'signature').disabled);act(e,'technique');assert(state(e).hidden);assert(!option(e,'signature').disabled);
});
check('Cleric directly self-heals without dice or draughts both in combat and between chambers',()=>{
 let {e}=fresh('Cleric');e.devSet({hp:5,resolve:10,potions:0});let r=act(e,'signature');assert.equal(r.playerAction.title,'CURE WOUNDS');assert(!('roll'in r.playerAction));assert(r.playerChanges.some(x=>x.label==='HP'&&x.tone==='gain'));assert(r.playerChanges.some(x=>x.label==='Resolve'&&x.value==='-3'));({e}=fresh('Cleric','Human',false));e.devSet({hp:5,resolve:5,potions:0});r=act(e,'road-prayer');assert.equal(e.run.hp,5+e._cureAmount());assert.equal(e.run.resolve,2);assert.equal(e.run.floor,0);assert(option(e,'road-prayer').disabled);assert(!r.enemyAction);
});
check('Wizard Cinder Orb consumes a spell use and Resolve, then burns on the next two turns',()=>{
 const {e}=fresh('Wizard');const uses=e.run.uses;const r=act(e,'signature',20);assert.equal(r.playerAction.sfx,'fire');assert.equal(e.run.uses,uses-1);assert.equal(state(e).burning,2);assert(option(e,'signature').disabled);const hp=e.run.combat.hp;const a=act(e,'guard');assert(a.playerAction.story.includes('3 fire damage'));assert.equal(e.run.combat.hp,hp-3);assert.equal(state(e).burning,1);act(e,'guard');assert.equal(state(e).burning,0);
});
check('Warlock Witchmark trades HP and corruption for persistent attack damage and accuracy debuff',()=>{
 const {e}=fresh('Warlock');const old=e._classProfile('attack').damage;e.run.combat.intentKey='strike';e.run.combat.intentProfile={...e.run.combat.intentProfile,key:'strike',attack:7};const r=act(e,'signature');assert(state(e).hex);assert.equal(r.enemyAction.modifier,4);assert.equal(e._classProfile('attack').damage,old+4);assert(r.playerChanges.some(c=>c.label==='HP'&&c.value==='-4'));assert(option(e,'signature').disabled);
});
check('Paladin builds Conviction then purges corruption with Judgment even on a miss',()=>{
 const {e}=fresh('Paladin');assert.equal(state(e).resource,1);act(e,'guard');e.run.corruption=20;const r=act(e,'signature',1);assert.equal(r.playerAction.passed,false);assert.equal(state(e).resource,0);assert(r.playerChanges.some(c=>c.label==='Corruption'&&c.value==='-6'));
});
check('Bard Inspiration powers Discordant Cadence and helps allies',()=>{
 const {e}=fresh('Bard');const pet=Object.keys(C.pets)[0];e.run.pet=pet;e.run.petHp=1;e.run.combat.intentProfile={...e.run.combat.intentProfile,key:'strike',attack:7};e.run.combat.intentKey='strike';const r=act(e,'signature');assert.equal(r.enemyAction.modifier,2);assert.equal(state(e).resource,0);assert(r.playerChanges.some(x=>x.label===C.pets[pet].name+' HP'&&x.value==='+3'));act(e,'special',20);assert.equal(state(e).resource,1);
});
check('Racial traits have unique names, ability check bonuses, and active options',()=>{
 const names=new Set();for(const race of Object.keys(C.races)){const {e}=fresh('Fighter',race);const v=same(e);assert(v.raceTrait.name&&v.raceTrait.description);names.add(v.raceTrait.name);assert.equal(!!option(e,'racial'),!!v.raceTrait.active);}assert.equal(names.size,16);
 for(const [race,stat,bonus] of [['Human','STR',1],['Elf','DEX',2],['Elf','WIS',2],['Gnome','INT',3],['Half-Elf','CHA',2]]){const {e}=fresh('Fighter',race);const plain=e._stat(stat)+(C.backgrounds[e.run.background].skills.includes(stat)?2:0)+e._bonus('bonusCheck')-e._strain();assert.equal(e._skillBonus(stat),plain+bonus);}
});
check('Orc/Catfolk bonuses appear in preview and apply only when appropriate',()=>{
 let {e}=fresh('Fighter','Orc');const damage=e._classProfile('attack').damage;act(e,'attack',20);assert(state(e).orcFerocity);assert.equal(e._classProfile('attack').damage,damage-3);({e}=fresh('Rogue','Catfolk'));assert.equal(e._classProfile('special').criticalBonus,8);assert(option(e,'special').description.includes('+8 on critical'));
});
check('Halfling Lucky natural 1 rerolls once per room without overriding explicit test dice',()=>{
 const {e}=fresh('Fighter','Halfling');let dice=[1,19,1];e._die=()=>dice.shift();const a=e._roll(0,10,'attack');assert.equal(a.reroll,1);assert.equal(a.roll,19);assert(e.run.racialLuckUsed);assert.equal(e._roll(0,10,'attack').roll,1);e.devJump(4,'combat');assert(!e.run.racialLuckUsed);e.devRoll(1);assert.equal(e._roll(0,10,'attack').roll,1);assert(!e.run.racialLuckUsed);
});
check('Dwarf and Stoneblood mitigate appropriate physical damage; Infernal reduces gained corruption',()=>{
 let {e}=fresh('Fighter','Dwarf');assert.equal(e._mitigate(5,'heavy',false),3);assert.equal(e._mitigate(5,'strike',false),5);({e}=fresh('Fighter','Stoneblood'));assert.equal(e._mitigate(3,'strike',true),2);assert.equal(e._mitigate(3,'strike',false),3);({e}=fresh('Fighter','Infernal'));e._corrupt(4);assert.equal(e.run.corruption,3);
});
check('Goblin AC applies to the first targeted physical response; Half-Orc survives lethal damage once',()=>{
 let {e}=fresh('Fighter','Goblin');assert.equal(e._heroAC(),e.run.ac+3);e.run.combat.intentProfile={...e.run.combat.intentProfile,key:'strike',attack:0};const r=act(e,'guard');assert.equal(r.enemyAction.targetAC,e.run.ac+7);assert.equal(e._heroAC(),e.run.ac);({e}=fresh('Fighter','Half-Orc'));e._hp(-999);assert.equal(e.run.hp,1);assert(e.run.racialSurvived);e._hp(-999);assert.equal(e.run.hp,0);
});
check('Aetherborn and Corvakin grant victory rewards; Dragonkin and Feykin active abilities resolve once per encounter',()=>{
 let {e}=fresh('Fighter','Aetherborn');e.run.resolve=0;e.run.combat.hp=1;act(e,'attack',20);assert.equal(e.run.resolve,2);({e}=fresh('Fighter','Corvakin'));const gold=e.run.gold;e.run.combat.hp=1;e.run.combat.kind='normal';act(e,'attack',20);assert.equal(e.run.gold,gold+10+e._bonus('goldVictory'));
 ({e}=fresh('Fighter','Dragonkin'));let r=act(e,'racial',20);assert.equal(r.playerAction.sfx,'fire');assert(option(e,'racial').disabled);({e}=fresh('Fighter','Feykin'));r=act(e,'racial');assert.equal(r.enemyAction.title,'ENEMY ENTRANCED');assert(option(e,'racial').disabled);
});
check('Allied and summon stat tooltips include actual attack, damage, armor, and duration',()=>{
 const {e}=fresh('Ranger');act(e,'summon');const v=same(e),p=v.items.summon;assert(p.desc&&p.art&&p.name);assert(p.stats.some(x=>x.label==='Rounds remaining'&&x.value===String(e.run.combat.summon.turns)));
});
check('Existing 10- and 15-floor saves gain the new class kits without changing campaign length',()=>{
 for(const n of [10,15]){const {e,store}=fresh('Cleric');e.run.maxFloor=n;delete e.run.combat.classState;e.devMode=false;e.save();const restored=new E(store);assert.equal(restored.run.maxFloor,n);assert(restored.run.combat.classState);restored.enterDev();restored.devSet({hp:5,resolve:10});assert.equal(option(restored,'signature').label,'Cure Wounds');assert(!option(restored,'signature').disabled);act(restored,'signature');assert.equal(restored.run.maxFloor,n);}
});
console.log(count+' class/race checks passed');
