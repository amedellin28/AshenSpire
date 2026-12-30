'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),dist=path.join(root,'dist');
const code=n=>fs.readFileSync(path.join(dist,n),'utf8');
const context=vm.createContext({console,Math,Date,JSON,structuredClone});
for(const f of ['content.js','world-expansion.js','room-expansion.js','loot-expansion.js','engine.js'])vm.runInContext(code(f),context,{filename:f});
const C=context.SPIRE_CONTENT,E=context.SpireEngine;
const clone=o=>JSON.parse(JSON.stringify(o));
class Storage {
 constructor(){this.data=new Map()}
 getItem(k){return this.data.get(k)??null}
 setItem(k,v){this.data.set(k,String(v))}
 removeItem(k){this.data.delete(k)}
 snapshot(){return JSON.stringify([...this.data.entries()].sort())}
}
const hunter={name:'QA Hunter',race:'Human',class:'Fighter',background:Object.keys(C.backgrounds)[0],base:[15,14,13,12,10,8],abilityMethod:'array'};
let passed=0,failed=0;
function test(label,f){try{f();passed++;console.log('PASS  '+label)}catch(e){failed++;console.error('FAIL  '+label+' — '+e.message)}}
function fresh(extra={}){const store=new Storage(),e=new E(store);e.newRun({...hunter,...extra});return {e,store}}
function action(e,predicate){const v=e.getView(),op=v.options.find(o=>!o.disabled&&predicate(o));assert(op,'no matching action in '+v.phase+': '+v.options.map(x=>x.id+' '+x.label).join(', '));e.act(op.id);return e.getView()}
test('Content includes all promised core build choices and original dungeon pools',()=>{
 assert.equal(Object.keys(C.races).length,16);assert.equal(Object.keys(C.classes).length,8);
 assert(Object.keys(C.relics).length>=35);assert(Object.keys(C.equipment).length>=18);
 assert(Object.keys(C.pets).length>=5);assert(Object.keys(C.companions).length>=4);
 assert(C.events.length>=18);assert(Object.values(C.enemies).filter(x=>x.kind==='normal').length>=10);
 assert(Object.values(C.enemies).filter(x=>x.kind==='elite').length>=5);
 assert(C.enemies.gravewarden?.kind==='boss'&&C.enemies.sovereign?.kind==='boss'&&C.enemies['astral-architect']?.kind==='boss');
 for(const r of Object.values(C.races))assert.equal(r.bonus.length,6)
});
test('Every content artwork reference exists; portraits/monsters/rooms are actual images',()=>{
 const assets=new Set(['art/spire.webp']);
 function collect(x){if(!x||typeof x!=='object')return;for(const [k,v] of Object.entries(x)){if(k==='art'&&typeof v==='string')assets.add(v);else collect(v)}}
 collect(C);for(const a of assets){assert(fs.existsSync(path.join(dist,a)),'missing '+a);assert(fs.statSync(path.join(dist,a)).size>100,'empty '+a)}
 assert(assets.size>=20,'insufficient referenced art');
});
test('Both standalone and GitHub Pages entry points resolve all scripts/styles in order',()=>{
 const h=code('index.html'),r=fs.readFileSync(path.join(root,'index.html'),'utf8');
 assert(r.includes('<base href="./dist/">'));for(const source of [h,r]){const paths=[...source.matchAll(/(?:src|href)="([^"]+\?v=\d+)"/g)].map(m=>m[1].split('?')[0]);assert.deepEqual(paths,['style.css','content.js','world-expansion.js','room-expansion.js','loot-expansion.js','engine.js','ui.js']);for(const f of paths)assert(fs.existsSync(path.join(dist,f)),f)}
 for(const f of ['music/explore.mp3','music/combat.mp3','sfx/select.mp3','sfx/roll.mp3','sfx/success.mp3','sfx/failure.mp3','fonts/nightwatch-pixel.woff'])assert(fs.statSync(path.join(dist,f)).size>100)
});
test('All sixteen races and eight classes can start a valid expedition',()=>{
 for(const race of Object.keys(C.races))for(const cls of Object.keys(C.classes)){const {e}=fresh({race,class:cls});assert(e.run.hp>0);assert(e.run.maxHP>=e.run.hp);assert.equal(e.run.stats.length,6);assert.equal(e.getView().phase,'route');assert.equal(e.run.maxFloor,60)}
});
test('View is read-only, options are legal, save loads in a new engine',()=>{
 const {e,store}=fresh();const snap=JSON.stringify(e.run),a=clone(e.getView()),b=clone(e.getView());assert.deepEqual(a,b);assert.equal(JSON.stringify(e.run),snap);e.act('no-such-option');assert.equal(JSON.stringify(e.run),snap);e.save();const restored=new E(store);assert.equal(restored.run.name,hunter.name);assert.equal(restored.run.floor,0);assert(restored.getView().options.length>=2)
});
test('Developer sandbox cannot alter normal saved run/meta',()=>{
 const {e,store}=fresh();e.save();const old=store.snapshot(),oldRun=JSON.stringify(e.run),oldMeta=JSON.stringify(e.meta);e.enterDev();assert(e.devMode);e.devSet({gold:999,resolve:0,potions:8});e.devGiveRelic(Object.keys(C.relics)[0]);e.devJump(3,'combat');e.devRoll(20);e.save();assert.equal(store.snapshot(),old);e.exitDev();assert(!e.devMode);assert.equal(JSON.stringify(e.run),oldRun);assert.equal(JSON.stringify(e.meta),oldMeta);assert.equal(store.snapshot(),old)
});
test('Seeded routes are stable across saves but vary between expeditions',()=>{
 const previews=new Set();
 for(let seed=1;seed<=30;seed++){
  const {e,store}=fresh({seed});e.act(e.getView().options.find(o=>o.id.startsWith('door-')&&o.label.toLowerCase().includes('treasure'))?.id||e.run.doors.find(d=>d.kind==='treasure').id);
  action(e,o=>o.id==='reward-supplies');const doors=clone(e.run.doors);assert.deepEqual(clone(new E(store).run.doors),doors);
  previews.add(doors.map(d=>d.kind+':'+d.label).join('|'));
 }
 assert(previews.size>=5,'routes did not vary');
});
test('Forced nat 1 and nat 20 report actual dice and damage',()=>{
 const {e}=fresh({startingRelic:'ember-charm'});e.enterDev();e.devJump(1,'combat');let hp=e.run.combat.hp;
 e.devRoll(1);let v=action(e,o=>o.id==='attack');assert.equal(v.result.roll,1);assert.equal(v.result.tone,'failure');assert.equal(e.run.combat.hp,hp);
 e.devRefill();e.devRoll(20);v=action(e,o=>o.id==='attack');assert.equal(v.result.roll,20);assert(['critical','victory'].includes(v.result.tone));assert(!e.run.combat||e.run.combat.hp<hp);assert.equal(v.result.total,v.result.roll+v.result.modifier);
});
test('Every room type can be tested on every floor without losing the normal save',()=>{
 const {e,store}=fresh();const original=store.snapshot();e.enterDev();
 for(let floor=1;floor<=60;floor++)for(const kind of ['combat','elite','boss','event','merchant','rest','treasure']){
  const view=e.devJump(floor,kind);assert.equal(e.run.floor,floor);assert(view.options.some(o=>!o.disabled),floor+' '+kind+' no legal choices');assert.equal(store.snapshot(),original);
 }
 e.exitDev();assert.equal(store.snapshot(),original);
});
test('A complete sixty-floor sandbox climb defeats all five bosses and reaches the ending',()=>{
 const {e,store}=fresh({seed:1984});const snapshot=store.snapshot();e.enterDev();const bosses=new Set(),floors=new Set();
 for(let n=0;n<1800;n++){
  const v=e.getView();floors.add(e.run.floor);
  if(v.phase==='victory')break;
  assert.notEqual(v.phase,'defeat');
  if(v.phase==='route'){action(e,o=>o.id.startsWith('door-'))}
  else if(v.phase==='combat'){if(e.run.combat.kind==='boss')bosses.add(e.run.combat.id);e.devRefill();e.devRoll(20);action(e,o=>o.id==='special'||o.id==='attack')}
  else if(v.phase==='reward'||v.phase==='treasure')action(e,o=>o.id.startsWith('reward-relic-')||o.id==='reward-supplies');
  else if(v.phase==='event'){e.devRoll('pass');action(e,o=>o.id.startsWith('event-'))}
  else if(v.phase==='levelup')action(e,o=>o.id.startsWith('perk-')||o.id.startsWith('feat-'));
  else if(v.phase==='merchant'||v.phase==='rest')action(e,o=>o.id==='continue');
  else assert.fail('Unexpected phase '+v.phase);
 }
 assert.equal(e.run.phase,'victory');assert.deepEqual([...bosses],Array.from(C.acts,a=>e.run.gateBosses[a.end]));assert.equal(floors.size,61);assert.equal(store.snapshot(),snapshot);
 e.exitDev();assert.equal(e.run.floor,0);
});
test('A real expedition defeat persists meta once; unlocks aren’t changed by a reload',()=>{
 const {e,store}=fresh({seed:24});const old=e.meta.runs;e.abandon();assert.equal(e.run.phase,'defeat');assert.equal(e.meta.runs,old+1);const snapshot=store.snapshot();
 e.abandon();e.save();assert.equal(store.snapshot(),snapshot);const restore=new E(store);assert.equal(restore.meta.runs,old+1);assert.equal(restore.run.phase,'defeat');
});
test('Each of sixty floors has a unique panorama and each soundtrack and enemy cue exists',()=>{
 const crypto=require('node:crypto'),hashes=new Set();
 assert.equal(C.floors.length,60);
 for(const f of C.floors){
  const file=path.join(dist,f.art);const b=fs.readFileSync(file);
  assert(b.length>10000);assert.equal(b.subarray(8,12).toString(),'WEBP');hashes.add(crypto.createHash('sha256').update(b).digest('hex'));
 }
 assert.equal(hashes.size,60);
 for(const f of ['music/spire-approach.mp3','music/spire-depths.mp3','music/spire-battle.mp3','music/spire-boss.mp3','music/hollow-crown.mp3','music/sovereign-final.mp3','sfx/enemy-hit.mp3','sfx/enemy-miss.mp3','sfx/enemy-dread.mp3'])assert(fs.statSync(path.join(dist,f)).size>10000,f);
});
test('Enemy attack feedback reports the actual target, D20 math, HP loss and guarded hits',()=>{
 const seen=new Set();
 for(let seed=1;seed<=100;seed++){
  const {e}=fresh({seed,startingRelic:'ember-charm'});e.enterDev();e.devJump(1,'combat');
  const before=e.run.hp;const v=action(e,o=>o.id==='guard');const a=v.result.enemyAction;
  assert(a&&v.result.playerAction&&Array.isArray(v.result.alliedActions));assert.equal(a.target,e.run.name);
  assert(a.roll>=1&&a.roll<=20);assert.equal(a.total,a.roll+a.modifier);assert.equal(a.targetAC,e.run.ac+4);
  assert.equal(a.damage,before-e.run.hp);assert(a.damage>=0);assert(a.title&&a.story&&a.actor);assert(Array.isArray(a.changes));seen.add(a.tone);
  if(a.damage>0)assert(a.changes.some(c=>c.label==='HP'&&Number(c.value)===-a.damage));
  if(a.roll===1)assert.equal(a.tone,'miss');
  if(a.roll===20)assert.equal(a.tone,'critical');
  if(a.roll!==20&&a.total<a.targetAC)assert.equal(a.damage,0);
 }
 assert(seen.has('miss')&&seen.has('guard')&&seen.has('critical'),'expected multiple real outcomes');
});
test('Dread pulse reports resource loss and no fictional attack roll',()=>{
 const {e}=fresh({seed:298});e.enterDev();e.devJump(12,'boss');
 action(e,o=>o.id==='guard'); e.devRefill();action(e,o=>o.id==='guard');e.devRefill();
 // Advance to the telegraphed dread attack, guarding and refreshing safely.
 for(let n=0;n<10&&e.run.combat.intentKey!=='dread';n++){action(e,o=>o.id==='guard');e.devRefill()}
 assert.equal(e.run.combat.intentKey,'dread');e.devSet({resolve:1});const before={hp:e.run.hp,resolve:e.run.resolve,corruption:e.run.corruption};
 const v=action(e,o=>o.id==='guard');const a=v.result.enemyAction;
 assert.equal(a.tone,'dread');assert.equal(a.roll,undefined);assert.equal(a.resolveLoss,before.resolve-e.run.resolve);assert.equal(a.corruptionGain,e.run.corruption-before.corruption);assert.equal(a.damage+(a.secondaryDamage||[]).reduce((n,x)=>n+x.damage,0),before.hp-e.run.hp);assert(a.resolveLoss>0&&a.corruptionGain>0);
});
test('A killing blow cannot trigger an enemy retaliation',()=>{
 const {e}=fresh({seed:92,startingRelic:'ember-charm'});e.enterDev();e.devJump(1,'combat');e.run.combat.hp=1;e.devRoll(20);const v=action(e,o=>o.id==='attack');
 assert.equal(v.result.enemyAction,null);assert.equal(v.result.playerAction.roll,20);assert.equal(v.phase,'reward');assert.equal(v.result.tone,'victory');
});
test('Enemy feedback persists intact when a normal combat save is reloaded',()=>{
 const {e,store}=fresh({seed:19});e.act(e.run.doors.find(d=>d.kind==='combat').id);const v=action(e,o=>o.id==='guard');
 assert(v.result.enemyAction&&v.result.playerAction);const restored=new E(store);
 assert.deepEqual(clone(restored.getView().result),clone(v.result));
});
test('Every relic, gear piece, starter weapon, armor and supply has distinct artwork',()=>{
 const ids=[...Object.keys(C.relics),...Object.keys(C.equipment),...Object.keys(C.classes).map(k=>'starter-'+k.toLowerCase()),'starter-armor','draught','supplies','gold'];
 const hashes=new Set(),crypto=require('node:crypto');
 for(const id of ids){
  const asset=C.relics[id]?.art||C.equipment[id]?.art||'art/items/'+id+'.webp';const b=fs.readFileSync(path.join(dist,asset));
  assert(b.length>500,id+' image too small');assert.equal(b.subarray(8,12).toString(),'WEBP',id);
  hashes.add(crypto.createHash('sha256').update(b).digest('hex'));
 }
 assert.equal(hashes.size,ids.length,'duplicate artwork');
});
test('The enemy telegraph is stable and matches the actual next action',()=>{
 const keys=new Set();
 for(const floor of [1,6,12,18,24,30,36]){
  const {e}=fresh({seed:100+floor,startingRelic:'ember-charm'});
  e.enterDev();e.devJump(floor,[12,24,36].includes(floor)?'boss':'combat');
  for(let turn=0;turn<7;turn++){
   e.devRefill();const state=JSON.stringify(e.run),v=e.getView(),p=clone(v.intent);
   assert(p&&p.key&&p.title&&p.summary&&p.guardText,'missing player-actionable intent');
   assert.deepEqual(clone(e.getView().intent),p);assert.equal(JSON.stringify(e.run),state);
   keys.add(p.key); const before={hp:e.run.hp,resolve:e.run.resolve,corruption:e.run.corruption};
   const a=action(e,o=>o.id==='guard').result.enemyAction;
   assert(a,'enemy must respond to guard');
   if(p.key==='dread'){
    assert.equal(a.tone,'dread');assert.equal(a.resolveLoss,Math.min(before.resolve,Math.ceil(p.resolveDrain/2)));
    assert.equal(a.corruptionGain,Math.min(100-before.corruption,Math.ceil(p.corruptionGain/2)));
   }else if(['strike','heavy'].includes(p.key)){
    assert.equal(a.modifier,p.attack);assert.equal(a.targetAC,p.guardAC);
    if(a.damage>0){assert(a.damage<=Math.ceil(p.criticalMax/2));assert(a.damage<=before.hp);}
   }else{assert(['buff','debuff','summon'].includes(a.tone));assert(a.roll===undefined);}
  }
 }
 assert(['dread','heavy','strike'].every(k=>keys.has(k)));assert(keys.size>=6);
});
test('Starter weapons and armor have truthful descriptions and individual art',()=>{
 for(const cls of Object.keys(C.classes)){
  const {e}=fresh({class:cls});const i=e.getView().items;
  assert(i.weapon.name&&i.weapon.desc&&i.weapon.stats.length>0);
  assert.equal(i.weapon.art,'art/items/starter-'+cls.toLowerCase()+'.webp');
  assert.equal(i.armor.art,'art/items/starter-armor.webp');
  assert(i.armor.stats.length>0&&i.draught.desc&&i.draught.art.endsWith('draught.webp'));
 }
});
test('Treasure and merchant selections identify exactly the received item and cannot double-purchase',()=>{
 const {e}=fresh({seed:500});e.enterDev();e.devJump(2,'treasure');
 let v=e.getView(),o=v.options.find(o=>o.id.startsWith('reward-gear-'));
 assert(o?.item?.art&&o.item.stats.length>0);
 let result=e.act(o.id).result;
 assert.equal(result.selection.id,o.id);assert(result.acquired.some(i=>i.id===o.item.id));
 assert(Object.values(e.run.equipment).includes(o.item.id));
 e.devJump(2,'merchant');e.devSet({gold:999});
 v=e.getView();o=v.options.find(o=>o.id.startsWith('buy-relic-'));
 assert(o&&!o.disabled&&o.item.art);result=e.act(o.id).result;
 assert.equal(result.selection.id,o.id);assert(result.acquired.some(i=>i.id===o.item.id));
 assert.equal(e.run.relics.filter(x=>x===o.item.id).length,1);
 const gold=e.run.gold;e.act(o.id);assert.equal(e.run.gold,gold);
 const potion=e.getView().options.find(o=>o.id==='buy-potion');assert(potion.item.art.endsWith('draught.webp'));
 result=e.act(potion.id).result;assert(result.acquired.some(i=>i.id==='draught'));
});
test('An existing combat save without a persisted intent profile remains playable',()=>{
 const {e,store}=fresh({seed:324});e.act(e.run.doors.find(d=>d.kind==='combat').id);
 delete e.run.combat.intentProfile;e.save();const restored=new E(store);
 const p=restored.getView().intent;
 assert(p&&p.summary&&p.guardText);const a=action(restored,o=>o.id==='guard').result.enemyAction;
 assert(a);if(p.key!=='dread')assert.equal(a.modifier,p.attack);
});
test('A real v0.3 save keeps its ten-floor finale and can still defeat the original Sovereign',()=>{
 const fixture=JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures','legacy-v03.json'),'utf8'));
 const store=new Storage();
 store.setItem('ashen-spire-test-run-v1', JSON.stringify(fixture.run));
 store.setItem('ashen-spire-test-meta-v1', JSON.stringify(fixture.meta));
 const e=new E(store);
 assert.equal(e.run.maxFloor,10);assert.equal(e.run.floor,9);assert.equal(e.getView().phase,'route');
 e.enterDev();action(e,o=>o.id.startsWith('door-'));assert.equal(e.run.combat.id,'sovereign');
 for(let n=0;n<50&&e.run.phase==='combat';n++){e.devRefill();e.devRoll(20);action(e,o=>o.id==='special'||o.id==='attack')}
 assert.equal(e.run.phase,'victory');assert.equal(e.run.floor,10);e.exitDev();
 assert.equal(e.run.maxFloor,10);assert.equal(e.run.floor,9);
});
test('New upper-floor encounters have floor-aware distinct boss and enemy pools',()=>{
 const {e}=fresh({seed:445});e.enterDev();
 const ids=new Set();
 for(let floor=25;floor<=35;floor++)for(let n=0;n<20;n++){
  const v=e.devJump(floor,'combat');ids.add(e.run.combat.id);
  assert.equal(v.phase,'combat');assert(e.run.combat.maxHP>0);
 }
 assert(ids.size>=4,'new upper act enemy pool is too small');
 for(const [floor,id] of [[12,'gravewarden'],[24,'astral-architect'],[36,'sovereign']]){
  e.devJump(floor,'boss',id);assert.equal(e.run.combat.id,id);
 }
});
test('Earned level-up specialization appears after loot and survives reload with correct combat stats',()=>{
 const {e,store}=fresh({seed:1205});e.act(e.run.doors.find(d=>d.kind==='combat').id);
 e.run.xp=144;e.run.combat.hp=1;
 for(let n=0;n<12&&e.run.phase==='combat';n++)action(e,o=>o.id==='special'||o.id==='attack');
 assert.equal(e.run.phase,'reward');assert(e.run.pendingPerks>=1);
 action(e,o=>o.id==='reward-supplies');assert.equal(e.run.phase,'levelup');
 const restored=new E(store),oldBonus=restored._attackBonus();assert.equal(restored.getView().phase,'levelup');
 const selected=action(restored,o=>o.id==='perk-precision');assert.equal(restored._attackBonus(),oldBonus+1);
 assert.equal(selected.run.perks.precision,1);assert(selected.perks.some(p=>p.id==='precision'&&p.rank===1));
 const reloaded=new E(store);assert.equal(reloaded._attackBonus(),oldBonus+1);
 assert.equal(reloaded.getView().items.weapon.stats.find(p=>p.label==='Attack roll').value,'d20 +'+(oldBonus+1));
});
test('Specialization rank limits and sandbox changes cannot affect real save',()=>{
 const {e,store}=fresh();const before=store.snapshot();e.enterDev();
 for(let n=0;n<2;n++){e.devJump(3,'levelup');const hp=e.run.maxHP;action(e,o=>o.id==='perk-fortitude');assert.equal(e.run.maxHP,hp+6);}
 e.devJump(3,'levelup');assert(e.getView().options.find(o=>o.id==='perk-fortitude').disabled);
 const hp=e.run.maxHP;e.act('perk-fortitude');assert.equal(e.run.maxHP,hp);assert.equal(e.run.phase,'levelup');
 action(e,o=>o.id==='perk-mastery');assert.equal(e.run.maxUses,3);
 e.exitDev();assert.equal(store.snapshot(),before);
});
test('Modern boss gates preview their real stats and adapt to chosen difficulty',()=>{
 const {e}=fresh();e.enterDev();
 for(const f of [12,24,36]){const v=e.devJump(f,'route'),door=v.options.find(o=>o.kind==='boss');assert(door?.enemyPreview);e.act(door.id);assert.equal(e.run.combat.hp,door.enemyPreview.hp);assert.equal(e.run.combat.ac,door.enemyPreview.ac);assert.equal(e.run.combat.attack,door.enemyPreview.attack)}
 e.exitDev();
});
test('Campaign victory records final guardian, unlocks Ascendant, and does not duplicate meta',()=>{
 const {e,store}=fresh({seed:992, difficulty:'ascendant'});assert.equal(e.run.difficulty,'normal','difficulty must be locked until victory');
 // Set up the last gate to test the real (non-dev) completion and persistence path.
 e.run.floor=59;e.run.defeatedBosses=['gravewarden','astral-architect','sovereign','salt-leviathan'];e._route();action(e,o=>o.kind==='boss');
 e.run.combat.hp=1;
 // This fixture isolates real completion persistence, not whether a level-3 hero wins a floor-60 fight.
 // Stub the fixture's dice only; normal non-dev save and achievement paths remain exercised.
 e._die=n=>n;
 for(let n=0;n<12&&e.run.phase==='combat';n++)action(e,o=>o.id==='special'||o.id==='attack');
 assert.equal(e.run.phase,'victory');assert.equal(e.meta.campaignWins,1);assert.equal(e.meta.ascendantUnlocked,true);
 assert.equal(e.getView().summary.bosses.length,5);assert.equal(e.getView().summary.ascendantUnlocked,true);
 const snap=store.snapshot(),restored=new E(store);assert.equal(restored.meta.campaignWins,1);assert.equal(store.snapshot(),snap);
 restored.newRun({...hunter,seed:992,difficulty:'ascendant'});assert.equal(restored.run.difficulty,'ascendant');
 restored.enterDev();restored.devJump(60,'boss');const hard=clone(restored.run.combat);restored.exitDev();
 const {e:base}=fresh({seed:992});base.enterDev();base.devJump(60,'boss');assert(hard.maxHP>base.run.combat.maxHP&&hard.attack>base.run.combat.attack);
});
test('A test-branch run cannot overwrite a live production save',()=>{
 const fixture=JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures','legacy-v04.json'),'utf8')),store=new Storage();
 const original=JSON.stringify(fixture.run),meta=JSON.stringify(fixture.meta);
 store.setItem('ashen-spire-run-v1',original);store.setItem('ashen-spire-meta-v1',meta);
 const e=new E(store);assert.equal(e.run,null);e.newRun(hunter);e.abandon();
 assert.equal(store.getItem('ashen-spire-run-v1'),original);assert.equal(store.getItem('ashen-spire-meta-v1'),meta);assert(store.getItem('ashen-spire-test-run-v1'));
});
test('Imported v0.4 save retains fifteen floors and original final guardian',()=>{
 const fixture=JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures','legacy-v04.json'),'utf8')),store=new Storage();
 store.setItem('ashen-spire-test-run-v1',JSON.stringify(fixture.run));store.setItem('ashen-spire-test-meta-v1',JSON.stringify(fixture.meta));
 const e=new E(store);assert.equal(e.run.maxFloor,15);assert.equal(e.run.floor,14);
 e.enterDev();action(e,o=>o.kind==='boss');assert.equal(e.run.combat.id,'sovereign');
 for(let n=0;n<200&&e.run.phase==='combat';n++){e.devRefill();e.devRoll(20);action(e,o=>o.id==='special'||o.id==='attack')}
 assert.equal(e.run.phase,'victory');assert.equal(e.run.floor,15);e.exitDev();assert.equal(e.run.maxFloor,15);
});
test('Every class has exclusive rewards, and no other class can receive those items from a reward or merchant',()=>{
 for(const cls of Object.keys(C.classes)){
  const found=new Set(),{e}=fresh({class:cls});e.enterDev();
  const own=[...Object.entries(C.relics),...Object.entries(C.equipment)].filter(([id,x])=>x.classOnly===cls&&!x.expandedOnly).map(([id])=>id);
  assert(own.length>=3,cls+' has too few class items');
  for(const floor of [6,12,18,24,30,35])for(let n=0;n<10;n++){
   for(const kind of ['reward','treasure','merchant']){
    const v=e.devJump(floor,kind);
    for(const o of v.options){if(!o.item?.id)continue;const data=C.relics[o.item.id]||C.equipment[o.item.id];if(!data)continue;
     assert(!data.classOnly||data.classOnly===cls,cls+' offered '+o.item.id+' intended for '+data.classOnly);
     if(data.classOnly)found.add(o.item.id);
     assert(!data.minFloor||data.minFloor<=floor,cls+' offered item too soon '+o.item.id)
    }
   }
  }
  for(const id of own)assert(found.has(id),cls+' exclusive item never offered: '+id);
 }
});
test('Every class has a different primary and technique with truthful costs',()=>{
 const labels=new Set();
 for(const cls of Object.keys(C.classes)){
  const {e}=fresh({class:cls});e.enterDev();const v=e.devJump(3,'combat');
  const special=v.options.find(o=>o.id==='special'),technique=v.options.find(o=>o.id==='technique');
  assert(special&&!special.disabled&&technique&&!technique.disabled,cls+' lacks both class actions');
  assert.notEqual(special.label,technique.label);
  labels.add(special.label);labels.add(technique.label);
  assert(special.classAction&&technique.classAction,cls+' has no class action metadata');
  const before=e.run.resolve,previousUses=e.run.uses;
  e.devRoll(20);const next=e.act('technique');
  assert(next.result&&next.result.playerAction,cls+' technique missing feedback');
  assert(next.run.uses<=next.run.maxUses);
  if(next.phase==='combat')assert(next.options.find(o=>o.id==='technique').disabled,cls+' technique can be spammed');
 }
 assert.equal(labels.size,16,'duplicate class action identity');
});
test('Boss statistics rise at each act milestone and preview the same encounter',()=>{
 const {e}=fresh({seed:120});e.enterDev();let previous;
 for(const floor of [12,24,36]){
  const v=e.devJump(floor,'route'),boss=v.options.find(o=>o.kind==='boss');assert(boss?.enemyPreview);
  const curr=boss.enemyPreview;
  if(previous){assert(curr.hp>previous.hp);assert(curr.attack>previous.attack);assert(curr.ac>=previous.ac)}
  e.act(boss.id);assert.equal(e.run.combat.hp,curr.hp);assert.equal(e.run.combat.attack,curr.attack);previous=curr;
 }
});
test('Class relic effects actually change damage, available uses and resolve costs',()=>{
 const {e}=fresh({class:'Wizard',seed:102});e.enterDev();e.devJump(23,'combat');
 const stats=()=>({damage:e._classProfile('special').damage,uses:e.run.maxUses});
 const before=stats();e.devGiveRelic('arcane-prism');assert.equal(stats().damage,before.damage+C.relics['arcane-prism'].value);
 e.devGiveRelic('grimoire-glass');assert.equal(stats().uses,before.uses+C.relics['grimoire-glass'].value);
 const {e:rogue}=fresh({class:'Rogue',seed:102});rogue.enterDev();rogue.devJump(23,'combat');
 const cost=rogue.getView().classCombat.techniqueCost;rogue.devGiveRelic('smoke-vial');
 assert.equal(rogue.getView().classCombat.techniqueCost,Math.max(1,cost+C.relics['smoke-vial'].value));
 const other=rogue.run.relics.slice();rogue.devGiveRelic('arcane-prism');assert.deepEqual(clone(rogue.run.relics),clone(other));
});
test('Main release reads old production saves while new expeditions use 60 floors',()=>{
 const prod=vm.createContext({console,Math,Date,JSON,structuredClone,SPIRE_TEST_BUILD:false});
 for(const f of ['content.js','world-expansion.js','room-expansion.js','loot-expansion.js','engine.js'])vm.runInContext(code(f),prod,{filename:f});
 const store=new Storage(),fixture=JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures','legacy-v04.json'),'utf8'));
 store.setItem('ashen-spire-run-v1',JSON.stringify(fixture.run));store.setItem('ashen-spire-meta-v1',JSON.stringify(fixture.meta));
 store.setItem('ashen-spire-test-run-v1','sentinel');
 const restored=new prod.SpireEngine(store);assert.equal(restored.run.maxFloor,15);assert.equal(restored.run.floor,14);
 restored.newRun(hunter);assert.equal(restored.run.maxFloor,60);assert.equal(store.getItem('ashen-spire-test-run-v1'),'sentinel');
 assert.equal(JSON.parse(store.getItem('ashen-spire-run-v1')).maxFloor,60);
});
test('All 128 race and class combinations have distinct real WebP character portraits',()=>{
 const hashes=new Set(),crypto=require('node:crypto');
 for(const cls of Object.keys(C.classes))for(const race of Object.keys(C.races)){
  const f=path.join(dist,'art','portraits',cls.toLowerCase(),race.toLowerCase()+'.webp');
  const bytes=fs.readFileSync(f);assert(bytes.length>1000,f+' unexpectedly empty');assert.equal(bytes.toString('ascii',8,12),'WEBP');
  hashes.add(crypto.createHash('sha256').update(bytes).digest('hex'));
 }
 assert.equal(hashes.size,128);
});
console.log('\n'+passed+' passed, '+failed+' failed');process.exitCode=failed?1:0;
