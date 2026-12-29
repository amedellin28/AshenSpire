/* Verify the expanded reward pools and the actual combat effects they advertise. */
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const crypto=require('node:crypto');
const dist=path.join(__dirname,'../dist');
const ctx=vm.createContext({console,structuredClone});
for(const file of ['content.js','world-expansion.js','room-expansion.js','loot-expansion.js','engine.js']){
  if(file==='room-expansion.js'&&!fs.existsSync(path.join(dist,file)))continue;
  vm.runInContext(fs.readFileSync(path.join(dist,file),'utf8'),ctx,{filename:file});
}
const C=ctx.SPIRE_CONTENT,E=ctx.SpireEngine;
const storage=()=>({data:new Map(),getItem(k){return this.data.get(k)??null},setItem(k,v){this.data.set(k,v)},removeItem(k){this.data.delete(k)}});
const start=(cls='Fighter',seed=108)=>{const e=new E(storage());e.newRun({name:'Loot tester',race:'Human',class:cls,base:[15,14,13,12,10,8],seed});return e};
const expanded=type=>Object.entries(C[type]).filter(([id,item])=>item.expandedOnly&&/^art\/(?:items\/v7-|ally-v7-)/.test(item.art));
function check(name,fn){fn();console.log('PASS  '+name)}
const count={relics:24,equipment:16,pets:5,companions:6};
check('51 distinct new items and allies have real, unique WebP artwork',()=>{
  const hashes=new Set();
  for(const type of Object.keys(count)){
    const list=expanded(type);
    assert.equal(list.length,count[type]);
    for(const [id,d] of list){
      assert(d.name&&d.desc&&Number.isFinite(d.minFloor),id);
      const b=fs.readFileSync(path.join(dist,d.art));
      assert(b.length>1000,id+' has nonempty art');
      assert.equal(b.slice(0,4).toString(),'RIFF');assert.equal(b.slice(8,12).toString(),'WEBP');
      const hash=crypto.createHash('sha256').update(b).digest('hex');assert(!hashes.has(hash),'duplicate art '+id);hashes.add(hash);
    }
  }
  assert.equal(hashes.size,51);
});
check('All eight classes have one new relic, one weapon and one armor; offers respect exclusivity',()=>{
  for(const cls of Object.keys(C.classes)){
    assert.equal(expanded('relics').filter(([,d])=>d.classOnly===cls).length,1);
    assert.equal(expanded('equipment').filter(([,d])=>d.classOnly===cls&&d.slot==='weapon').length,1);
    assert.equal(expanded('equipment').filter(([,d])=>d.classOnly===cls&&d.slot==='armor').length,1);
    const e=start(cls);e.run.floor=60;
    for(const [id,d] of expanded('relics'))assert.equal(e._relicOffer(200).includes(id),!d.classOnly||d.classOnly===cls,id);
    for(const [id,d] of expanded('equipment'))assert.equal(e._equipmentOffer(200).includes(id),d.classOnly===cls,id);
  }
});
check('Late artifacts, arms, pets and companions do not appear before their depth; 10/15/36 saves exclude expansion loot',()=>{
  const e=start();assert.equal(e.run.maxFloor,60);
  for(const floor of [1,4,7,8,14,15,24,36,37,39,40,48,49,60]){
    e.run.floor=floor;
    for(const id of e._relicOffer(200))assert(C.relics[id].minFloor===undefined||C.relics[id].minFloor<=floor);
    for(const id of e._equipmentOffer(200))assert(C.equipment[id].minFloor===undefined||C.equipment[id].minFloor<=floor);
    for(let trial=0;trial<8;trial++){
      e._shop();
      for(const item of e.run.shop.stock){
        const group={relic:'relics',gear:'equipment',pet:'pets',companion:'companions'}[item.kind],d=C[group][item.key];
        assert((d.minFloor||1)<=floor,item.key+' in shop on floor '+floor);
      }
    }
  }
  for(const length of [10,15,36]){
    e.run.maxFloor=length;e.run.floor=length;
    for(const type of Object.keys(count))for(const [id,d] of expanded(type)){
      assert(!e._eligibleItem(d),id+' eligible in '+length+'-floor save');
      assert(!e._atDepth(d,length),id+' depth eligible in '+length+'-floor save');
    }
    for(const id of e._relicOffer(200))assert(!C.relics[id].expandedOnly);
    for(const id of e._equipmentOffer(200))assert(!C.equipment[id].expandedOnly);
    for(let trial=0;trial<8;trial++){
      e._shop();
      for(const item of e.run.shop.stock)assert(!C[{relic:'relics',gear:'equipment',pet:'pets',companion:'companions'}[item.kind]][item.key].expandedOnly);
    }
  }
});
check('New gear applies actual weapon hit/damage, armor and ability stats; no foreign class can equip it',()=>{
  for(const cls of Object.keys(C.classes)){
    const e=start(cls);e.run.floor=60;
    const [[wid,w]]=expanded('equipment').filter(([,d])=>d.classOnly===cls&&d.slot==='weapon');
    const [[aid,a]]=expanded('equipment').filter(([,d])=>d.classOnly===cls&&d.slot==='armor');
    const hit=e._attackBonus(),damage=e._dmgBonus(),ac=e.run.ac,uses=e.run.maxUses,power=e._classBonus('classPower');
    assert(e._equip(wid));assert.equal(e._attackBonus()-hit,w.attack);assert.equal(e._dmgBonus()-damage,w.damage);
    assert(e._equip(aid));assert.equal(e.run.ac-ac,a.ac);assert.equal(e.run.maxUses-uses,(w.classUses||0)+(a.classUses||0));
    assert.equal(e._classBonus('classPower')-power,(w.classPower||0)+(a.classPower||0));
    const [foreign]=expanded('equipment').find(([,d])=>d.classOnly!==cls);
    assert(!e._equip(foreign));
  }
});
check('New critical-hit relics affect real attack preview and critical damage',()=>{
  const e=start('Rogue');e.enterDev();e.devJump(52,'combat');
  const base=e._classProfile('attack').criticalBonus;
  assert(e._addRelic('black-garnet'));assert(e._addRelic('silent-spur'));assert(e._addRelic('void-eye'));
  assert.equal(e._classProfile('attack').criticalBonus-base,17);
  const b=e.run.combat;b.hp=999;b.maxHP=999;e._die=n=>n;
  e.devRoll(20);const before=b.hp,p=e._classProfile('attack');
  e.act('attack');
  assert.equal(before-b.hp,p.damage+(p.die||0)+p.criticalBonus);
});
check('Summon and companion relic bonuses change actual damage and inspected stats',()=>{
  const e=start('Wizard');e.enterDev();e.devJump(42,'combat');const b=e.run.combat;b.hp=b.maxHP=999;
  assert(e._companion('ori-ashscribe'));assert(e._pet('lantern-eel'));
  const s=C.classes.Wizard.summon;b.summon={...s,hp:s.hp,maxHP:s.hp,ac:s.ac||12,turns:3};
  const companionDamage=()=>Number(e._itemInfo('companion','ori-ashscribe').stats.find(s=>s.label==='Damage on hit').value);
  const petDamage=()=>Number(e._itemInfo('pet','lantern-eel').stats.find(s=>s.label==='Damage on hit').value);
  const summonDamage=()=>Number(e._summonInfo().stats.find(s=>s.label==='Damage on hit').value);
  const cb=companionDamage(),sb=summonDamage(),pb=petDamage();
  assert(e._addRelic('captains-pennant'));assert(e._addRelic('deep-sea-horn'));assert(e._addRelic('quicksilver-orb'));
  assert.equal(companionDamage()-cb,2);assert.equal(summonDamage()-sb,9);assert.equal(petDamage(),pb);
  e._die=()=>20;
  const results=e._allies();
  for(const [name,damage] of [[C.companions['ori-ashscribe'].name,companionDamage()+2],[C.pets['lantern-eel'].name,petDamage()+2],[s.name,summonDamage()+2]])assert.equal(results.find(a=>a.actor===name).damage,damage);
});
check('Victory-healing and purification relics really restore allies and cleanse corruption',()=>{
  const e=start('Cleric');e.enterDev();e.devJump(41,'combat');e.run.corruption=28;
  assert(e._companion('nacre-kest'));assert(e._pet('tide-crab'));e.run.companionHp['nacre-kest']=10;e.run.petHp=10;
  assert(e._addRelic('menders-bell'));assert(e._addRelic('dawn-incense'));assert(e._addRelic('pilgrims-lamp'));
  e.run.combat.hp=1;e.devRoll(20);e.act('attack');
  assert.equal(e.run.corruption,21);assert.equal(e.run.companionHp['nacre-kest'],13);assert.equal(e.run.petHp,13);
});
check('New allies are recruitable and have honest tooltip stats, with the two-companion cap enforced',()=>{
  const e=start();e.enterDev();e.devJump(56,'combat');
  for(const [id,d] of expanded('pets')){
    assert(e._pet(id));assert.equal(e.run.petHp,d.hp);assert.equal(e.run.pet,id);
    const info=e._itemInfo('pet',id);assert.equal(info.name,d.name);assert.equal(info.stats.find(s=>s.label==='Maximum HP').value,String(d.hp));
  }
  for(const [id,d] of expanded('companions')){
    e.run.companions=[];e.run.companionHp={};assert(e._companion(id));assert.equal(e.run.companionHp[id],d.hp);
    const info=e._itemInfo('companion',id);assert.equal(info.stats.find(s=>s.label==='Armor class').value,String(d.ac));
  }
  e.run.companions=[];e.run.companionHp={};assert(e._companion('ysra-vell'));assert(e._companion('merek'));assert(!e._companion('tavia-moss'));assert.equal(e.run.companions.length,2);
});
console.log('8 v7 loot and party regression groups passed.');
