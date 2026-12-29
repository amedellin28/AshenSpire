/* Verify v0.9 armament and relic metadata, actual effects and original art. */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const crypto = require('node:crypto');
const dist = path.join(__dirname, '../dist');
const ctx = vm.createContext({console, structuredClone});
for (const file of ['content.js', 'world-expansion.js', 'room-expansion.js', 'loot-expansion.js', 'engine.js'])
  vm.runInContext(fs.readFileSync(path.join(dist, file), 'utf8'), ctx, {filename:file});
const C = ctx.SPIRE_CONTENT, E = ctx.SpireEngine;
const storage = () => ({data:new Map(), getItem(k){return this.data.get(k) ?? null}, setItem(k,v){this.data.set(k,v)}, removeItem(k){this.data.delete(k)}});
const start = (cls='Fighter') => {
  const e = new E(storage());
  e.newRun({name:'Elite tester', race:'Human', class:cls, base:[15,14,13,12,10,8], seed:109});
  return e;
};
const gear = Object.entries(C.equipment).filter(([,d])=>d.v9);
const relics = Object.entries(C.relics).filter(([,d])=>d.v9);
function check(name, fn){fn();console.log('PASS  '+name)}

check('32 authentic, distinct elite loot images and depth-appropriate definitions',()=>{
  assert.equal(gear.length,24);
  assert.equal(relics.length,8);
  const hashes = new Set();
  for (const [id,d] of [...gear,...relics]){
    assert(d.expandedOnly && d.elitePreferred, id);
    assert(d.name && d.desc, id);
    assert(['Rare','Legendary'].includes(d.rarity), id);
    assert(d.minFloor>1 && d.minFloor<=36, id);
    assert.equal(d.art,'art/items/v9-'+id+'.webp');
    const b=fs.readFileSync(path.join(dist,d.art));
    assert(b.length>1000,id+' art file is nonempty');
    assert.equal(b.slice(0,4).toString(),'RIFF',id);
    assert.equal(b.slice(8,12).toString(),'WEBP',id);
    const hash=crypto.createHash('sha256').update(b).digest('hex');
    assert(!hashes.has(hash),id+' art must be unique');
    hashes.add(hash);
  }
});

check('Every class has two new weapon choices and one armor choice',()=>{
  const classes=Object.keys(C.classes);
  assert.equal(classes.length,8);
  for(const cls of classes){
    const available=gear.filter(([,d])=>d.classOnly===cls);
    const weapons=available.filter(([,d])=>d.slot==='weapon');
    const armor=available.filter(([,d])=>d.slot==='armor');
    assert.equal(weapons.length,2,cls);
    assert.equal(armor.length,1,cls);
    assert(weapons.some(([,d])=>d.minFloor<10),cls);
    assert(weapons.some(([,d])=>d.rarity==='Legendary'&&d.minFloor>=25),cls);
    const e=start(cls);
    for(const [id,d] of gear) assert.equal(e._eligibleItem(d),d.classOnly===cls,id);
  }
});

check('No expansion gear appears at the wrong depth or in legacy campaigns',()=>{
  const e=start();
  assert.equal(e.run.maxFloor,60);
  for(const [id,d] of [...gear,...relics]){
    assert(!e._atDepth(d,d.minFloor-1),id);
    assert(e._atDepth(d,d.minFloor),id);
  }
  for(const maxFloor of [10,15,36]){
    e.run.maxFloor=maxFloor;
    e.run.floor=maxFloor;
    for(const [id,d] of [...gear,...relics]){
      assert(!e._eligibleItem(d),id);
      assert(!e._atDepth(d,maxFloor),id);
    }
  }
});

check('New armaments modify real attack, damage, guard and class mechanics',()=>{
  for(const [id,d] of gear){
    const e=start(d.classOnly);
    e.run.floor=60;
    const before={hit:e._attackBonus(),damage:e._dmgBonus(),ac:e.run.ac,uses:e.run.maxUses,
      power:e._classBonus('classPower'),technique:e._classBonus('tacticCost'),cost:e._tacticCost()};
    assert(e._equip(id),id);
    assert.equal(e._attackBonus()-before.hit,d.attack||0,id);
    assert.equal(e._dmgBonus()-before.damage,d.damage||0,id);
    assert.equal(e.run.ac-before.ac,d.ac||0,id);
    assert.equal(e.run.maxUses-before.uses,d.classUses||0,id);
    assert.equal(e._classBonus('classPower')-before.power,d.classPower||0,id);
    assert.equal(e._classBonus('tacticCost')-before.technique,d.tacticCost||0,id);
    assert.equal(e._tacticCost(),Math.max(1,before.cost+(d.tacticCost||0)),id);
    const other=Object.keys(C.classes).find(cls=>cls!==d.classOnly);
    assert(!start(other)._equip(id),id);
  }
});

check('All eight relics strengthen real engine mechanics and cannot duplicate',()=>{
  const e=start();
  e.run.floor=60;
  for(const [id,d] of relics){
    const before=e._bonus(d.effect),guard=e._guardBonus(),check=e._skillBonus('WIS'),damage=e._dmgBonus();
    assert(e._addRelic(id),id);
    assert.equal(e._bonus(d.effect)-before,d.value,id);
    assert(!e._addRelic(id),id);
    assert.equal(e._guardBonus()-guard,d.effect==='bonusGuard'?d.value:0,id);
    assert.equal(e._skillBonus('WIS')-check,d.effect==='bonusCheck'?d.value:0,id);
    assert.equal(e._dmgBonus()-damage,d.effect==='bonusDamage'?d.value:0,id);
  }
});
console.log('5 v9 elite content regression groups passed.');
