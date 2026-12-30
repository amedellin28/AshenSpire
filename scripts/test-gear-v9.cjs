/* Real engine integration checks for rank-based equipment progression and reward variety. */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const context=vm.createContext({console,structuredClone});
for(const file of ['content.js','world-expansion.js','room-expansion.js','loot-expansion.js','engine.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist',file),'utf8'),context,{filename:file});
const C=context.SPIRE_CONTENT,E=context.SpireEngine;
const store=()=>({data:new Map(),getItem(k){return this.data.get(k)||null},setItem(k,v){this.data.set(k,v)}});
const copy=v=>JSON.parse(JSON.stringify(v));
const start=(cls='Fighter',seed=733)=>{const s=store(),e=new E(s);e.newRun({class:cls,race:'Human',seed});return {e,s}};
const check=(label,fn)=>{fn();console.log('PASS  '+label)};
const forge=(e,floor=20,id='forge-ember-anvil')=>{const door=e._door('forge',floor,0);door.eventId=id;e._enterRoom(door);assert.equal(e.run.eventId,id);return e.getView()};
const chooseItem=(v,slot)=>v.options.find(o=>o.item?.slot===slot);
const stat=(i,label)=>i.stats.find(s=>s.label===label)?.value;
const comparison=(i,label)=>i.compare.find(s=>s.label===label)?.value;
check('Starter weapon can be tempered repeatedly; actual hit and damage, previews, cost and acquisition agree',()=>{
  const {e}=start(),r=e.run,hit=e._attackBonus(),damage=e._dmgBonus();r.gold=2000;
  let prevCost=0;
  for(let n=1;n<=7;n++){
    const v=forge(e,20+n),o=chooseItem(v,'weapon'),gold=r.gold,cost=r.room.forgeOffers.weapon.price;
    assert(cost>prevCost);prevCost=cost;
    assert(!o.disabled);assert.equal(o.item.enhancementRank,n);assert.equal(o.item.enhancement,true);assert(o.item.name.endsWith(' +'+n));assert.equal(o.item.id,'starter-fighter');
    assert.equal(comparison(o.item,'Damage bonus change'),'+2');assert.equal(comparison(o.item,'Hit bonus change'),n%3===0?'+1':'+0');
    const next=e.act(o.id);assert.equal(r.gearRanks.weapon,n);assert.equal(r.equipment.weapon,null);assert.equal(r.gold,gold-cost);assert.equal(next.result.title,'EQUIPMENT ENHANCED');
    assert.equal(next.result.acquired[0].enhancement,true);assert.equal(next.result.acquired[0].enhancementRank,n);assert.equal(next.items.weapon.name,o.item.name);
    assert.equal(e._dmgBonus()-damage,2*n);assert.equal(e._attackBonus()-hit,Math.floor(n/3));
    e.act(o.id);assert.equal(r.gearRanks.weapon,n);assert.equal(r.gold,gold-cost);
  }
});
check('Legendary and rare pieces retain their exact artwork and special attributes as ranks rise and transfer on swap',()=>{
  for(const cls of Object.keys(C.classes)){
    const {e}=start(cls),r=e.run;r.floor=60;r.gold=2000;
    const eligible=Object.entries(C.equipment).filter(([,d])=>e._eligibleItem(d));
    for(const slot of ['weapon','armor']){
      const [id,g]=eligible.find(([,d])=>d.slot===slot&&d.classOnly===cls&&d.rarity==='Legendary');
      assert(e._equip(id));const v=forge(e,56,'forge-ember-anvil'),o=chooseItem(v,slot);assert.equal(o.item.id,id);assert.equal(o.item.art,g.art);assert.equal(o.item.name,g.name+' +1');
      assert.equal(o.item.rarity,g.rarity);assert.equal(o.item.classPower,g.classPower);assert.equal(o.item.classUses,g.classUses);assert.equal(o.item.tacticCost,g.tacticCost);
      e.act(o.id);assert.equal(r.equipment[slot],id);assert.equal(r.gearRanks[slot],1);
      const [newId,newGear]=eligible.find(([k,d])=>k!==id&&d.slot===slot&&d.classOnly===cls&&d.rarity==='Rare');
      assert(e._equip(newId));assert.equal(r.gearRanks[slot],1);assert.equal(e._itemInfo(slot,newId).name,newGear.name+' +1');
    }
  }
});
check('Armor rank alternates +AC and physical damage reduction; reduction applies to real enemy attacks',()=>{
  const {e}=start(),r=e.run;r.gold=2000;
  const baseAC=r.ac;
  for(let n=1;n<=4;n++){
    const o=chooseItem(forge(e,8+n),'armor');assert.equal(o.item.enhancementRank,n);
    assert.equal(stat(o.item,'Total armor class'),String(baseAC+Math.ceil(n/2)));assert.equal(stat(o.item,'Attack damage reduction'),String(Math.floor(n/2)));
    assert.equal(comparison(o.item,'Damage reduction change'),n%2===0?'+1':'+0');
    e.act(o.id);assert.equal(r.ac,baseAC+Math.ceil(n/2));assert.equal(e._mitigate(10,'strike',false),10-Math.floor(n/2));
  }
  e._enterRoom(e._door('combat',10,0));r.combat.intentKey='strike';r.combat.intentProfile={...r.combat.intentProfile,key:'strike'};e._die=n=>n;
  const b=r.combat,p=e._enemyPlan(),raw=b.die+p.bonus+Math.ceil(b.die/2);r.hp=r.maxHP=500;
  const action=e._enemyTurn(false);assert.equal(action.damage,raw-2);assert.equal(r.hp,500-raw+2);
});
check('Gold and resolve forges remain affordable only when funded; high ranks never disappear and options survive reload',()=>{
  const {e,s}=start(),r=e.run;r.gold=0;r.gearRanks={weapon:12,armor:16};
  let v=forge(e,42,'forge-ember-anvil');assert(v.options.filter(o=>o.item).every(o=>o.disabled));e.act('event-0');assert.equal(r.gearRanks.weapon,12);
  r.gold=2000;v=e.getView();e.save();assert.deepEqual(copy(new E(s).getView().options),copy(v.options));assert.equal(new E(s).run.rng,r.rng);
  let next=e.act('event-0');assert.equal(next.items.weapon.enhancementRank,13);
  v=forge(e,18,'forge-glasswright');r.resolve=0;assert(e.getView().options.filter(o=>o.item).every(o=>o.disabled));e.act('event-1');assert.equal(r.gearRanks.armor,16);
  r.resolve=r.maxResolve;const cost=r.room.forgeOffers.armor.resolvePrice,old=r.resolve;
  const o=chooseItem(e.getView(),'armor');assert(!o.disabled);next=e.act(o.id);assert.equal(r.resolve,old-cost);assert.equal(r.gearRanks.armor,17);assert(next.items.armor.name.endsWith(' +17'));
  e.save();const reloaded=new E(s);assert.equal(reloaded.run.gearRanks.weapon,13);assert.equal(reloaded.run.gearRanks.armor,17);assert.equal(reloaded.getView().items.armor.name,next.items.armor.name);
});
check('Migrating old campaign forge stock does not reset existing items, RNG or resources',()=>{
  const {e,s}=start(),r=e.run;r.floor=20;r.gold=65;const [id]=Object.entries(C.equipment).find(([,d])=>e._eligibleItem(d)&&d.slot==='weapon'&&d.minFloor<=20);assert(e._equip(id));forge(e,20);
  delete r.gearRanks;delete r.recentGearOffers;r.room.forgeOffers={weapon:{id,price:22}};const oldRng=r.rng;e.save();
  const reloaded=new E(s),v=reloaded.getView();assert.equal(reloaded.run.rng,oldRng);assert.equal(reloaded.run.gold,65);assert.equal(reloaded.run.equipment.weapon,id);assert.equal(reloaded.run.gearRanks.weapon,0);assert.equal(chooseItem(v,'weapon').item.enhancementRank,1);
});
check('Elite and boss drops offer varied eligible weapon/armor, quality tier, relic and genuine temper choices',()=>{
  for(const cls of Object.keys(C.classes)){
    const {e,s}=start(cls),r=e.run;r.floor=45;
    const slots={weapon:new Set(),armor:new Set()};
    for(let round=0;round<16;round++){
      e._prepareReward('elite');const v=e.getView();
      assert(v.options.some(o=>o.item?.kind==='relic'));assert.equal(v.options.filter(o=>o.item?.enhancement).length,1);
      const gear=v.options.filter(o=>o.id.startsWith('reward-gear-'));
      assert.equal(gear.length,2);assert.notEqual(gear[0].item.slot,gear[1].item.slot);
      for(const o of gear){const i=o.item,d=C.equipment[i.id];assert(e._eligibleItem(d));assert((d.minFloor||1)<=r.floor);assert(!Object.values(r.equipment).includes(i.id));assert(d.elitePreferred||/rare|legendary/i.test(d.rarity));slots[i.slot].add(i.id);}
      // Keep the first chosen piece equipped and ensure no identical reward appears on following rolls.
      if(round===0){e._equip(gear[0].item.id);assert(!e.getView().options.some(o=>o.id===gear[0].id));}
      assert.deepEqual(copy(e.getView().options),copy(e.getView().options));
    }
    assert(slots.weapon.size>=3,`${cls} weapon variety`);assert(slots.armor.size>=2,`${cls} armor variety`);
    e._prepareReward('boss');assert.equal(e.getView().options.filter(o=>o.item?.enhancement).length,2);
    e.save();assert.deepEqual(copy(new E(s).getView().options),copy(e.getView().options));
  }
});
check('Free elite tempering is a true and single pick, not extra loot or an unaffordable trade',()=>{
  const {e}=start(),r=e.run;r.floor=20;r.gold=0;
  e._prepareReward('elite');const o=e.getView().options.find(o=>o.item?.enhancement),slot=o.item.slot,previous=e._gearRank(slot);
  const next=e.act(o.id);assert.equal(r.gold,0);assert.equal(e._gearRank(slot),previous+1);assert.equal(next.result.title,'EQUIPMENT TEMPERED');assert(next.result.acquired.some(x=>x.enhancement&&x.slot===slot));assert(r.phase==='route'||r.phase==='levelup');
  e.act(o.id);assert.equal(e._gearRank(slot),previous+1);
});
check('10-, 15-, and 36-floor campaigns still use the original replacement forge and no rank rewards or effects',()=>{
  for(const length of [10,15,36]){
    const {e}=start(),r=e.run;r.maxFloor=length;r.floor=8;r.gold=999;r.gearRanks={weapon:9,armor:9};assert.equal(e._gearRank('weapon'),0);assert.equal(e._gearRank('armor'),0);
    const v=forge(e,8);assert(!v.options.some(o=>o.item?.enhancement));assert(v.options.some(o=>o.item&&C.equipment[o.item.id]));
    e._prepareReward('elite');assert(!e.getView().options.some(o=>o.item?.enhancement));
  }
});
console.log('8 v9 equipment progression groups passed.');
