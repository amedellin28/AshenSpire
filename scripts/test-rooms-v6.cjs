'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const ctx=vm.createContext({console,Math,Date,JSON,structuredClone});
for(const file of ['content.js','world-expansion.js','room-expansion.js','loot-expansion.js','engine.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist',file),'utf8'),ctx,{filename:file});
const C=ctx.SPIRE_CONTENT,E=ctx.SpireEngine,copy=o=>JSON.parse(JSON.stringify(o)),typed=['trap','shrine','forge','camp','rift'],events=['event',...typed];
const hero={name:'Room QA',race:'Human',class:'Fighter',background:Object.keys(C.backgrounds)[0],base:[15,14,13,12,10,8]};
class Store {
 constructor(){this.data=new Map()}
 getItem(k){return this.data.get(k)??null}
 setItem(k,v){this.data.set(k,String(v))}
 removeItem(k){this.data.delete(k)}
 snapshot(){return JSON.stringify([...this.data])}
}
function newGame(seed=42,climb=36,extra={}) {
 const store=new Store(),e=new E(store);e.newRun({...hero,seed,...extra});
 if(climb!==e.run.maxFloor){e.run.maxFloor=climb;e.run.floor=0;e.run.path=[];e._route();e.save();}
 return {e,store};
}
function devEvent(e,id,floor=8){
 const event=C.events.find(x=>x.id===id);assert(event);
 e.devJump(floor,'route');
 // Exact variant for mechanical testing without changing the real random route.
 e._enterRoom({...e._door(event.roomKind||'event',floor,0),eventId:id,label:event.title,art:event.art});
 assert.equal(e.run.eventId,id);assert.equal(e.getView().title,event.title);
}
let passed=0,failed=0;
function test(name,body) {try{body();console.log('PASS '+name);passed++}catch(err){console.error('FAIL '+name+'\n'+err.stack);failed++}}
test('New room types have two distinct original stories and corresponding artwork',()=>{
 for(const kind of typed){
   const variants=C.events.filter(e=>e.roomKind===kind&&!e.expandedOnly);
   assert.equal(variants.length,2);
   assert(variants.every(e=>e.preview&&e.story.length>100&&e.options.length>=3));
   assert.notEqual(variants[0].story,variants[1].story);
   const art=path.join(__dirname,'../dist',C.roomTypes[kind].art);
   const bytes=fs.readFileSync(art);assert.equal(bytes.subarray(8,12).toString(),'WEBP');assert(bytes.length>10000);
 }
});
test('600 seeded climbs: vault/cache cooldown, no repeated optional types, and all original milestone gates',()=>{
 const allSeen=new Set(),variants=new Set();
 for(const maxFloor of [10,15,36])for(let seed=1;seed<=200;seed++){
   const {e}=newGame(seed,maxFloor);
   const bosses=[];
   for(let floor=1;floor<=maxFloor;floor++){
     const r=e.run,doors=r.doors;
     assert(doors.length===1||doors.length===3,'door count: '+floor);
     assert(doors.every(d=>d.floor===floor));
     if(r.path.slice(-2).some(p=>e._vaultRoom(p)))assert(doors.every(d=>!e._vaultRoom(d)),'vault offered during cooldown, '+seed+' '+floor);
     if(doors.some(d=>d.kind==='treasure'))assert.equal(doors.filter(d=>e._vaultRoom(d)).length,1,'two vault options on a floor');
     const last=r.path.at(-1)?.kind,prev=r.path.at(-2)?.kind;
     if(last===prev&&last&&!['combat','elite','boss'].includes(last))assert(doors.every(d=>d.kind!==last),'third consecutive '+last);
     if(e._milestones().includes(floor)){
       assert.equal(doors.length,1);assert.equal(doors[0].kind,'boss');bosses.push(doors[0].enemy);
     }else{
       assert.equal(doors.length,3);assert(doors.some(d=>d.kind==='combat'||d.kind==='elite'));
       if(!(maxFloor===36&&[7,10].includes((floor-1)%12+1))){
         assert.equal(new Set(doors.map(d=>d.kind)).size,3,'duplicate room roles');
       }
       if(e._milestones().includes(floor+1)){
         assert(doors.some(d=>['rest','shrine','camp','merchant'].includes(d.kind)),'no pre-boss preparation');
       }
     }
     for(const d of doors){allSeen.add(d.kind);if(d.eventId)variants.add(d.eventId)}
     // Adversarial choice: deliberately take any vault, then a repeated kind where possible.
     const d=doors.find(x=>e._vaultRoom(x))||doors.find(x=>x.kind===last)||doors[(seed+floor)%doors.length];
     e._enterRoom(d);
     if(d.eventId){assert.equal(r.eventId,d.eventId);assert.equal(r.path.at(-1).eventId,d.eventId);assert.equal(e.getView().art,d.art)}
     if(floor<maxFloor)e._route();
   }
   assert.deepEqual(bosses,maxFloor===10?['gravewarden','sovereign']:['gravewarden','astral-architect','sovereign']);
 }
 assert(typed.every(k=>allSeen.has(k)));
 for(const kind of typed)assert(C.events.filter(e=>e.roomKind===kind&&!e.expandedOnly).every(e=>variants.has(e.id)));
});
test('Seeded previews and exact event selection stay stable through normal saves',()=>{
 for(let seed=1;seed<=25;seed++){
   const {e,store}=newGame(seed),same=newGame(seed).e;
   assert.deepEqual(copy(e.run.doors),copy(same.run.doors));
   const door=e.run.doors.find(d=>d.kind==='event'),expected=copy(door);
   const resumed=new E(store);assert.deepEqual(copy(resumed.run.doors.find(d=>d.id===door.id)),expected);
   resumed.act(door.id);
   const saved=new E(store),v=saved.getView();
   assert.equal(saved.run.eventId,expected.eventId);
   assert.equal(v.title,expected.label);assert.equal(v.art,expected.art);
   assert.equal(saved.run.path.at(-1).eventId,expected.eventId);
   const snapshot=JSON.stringify(saved.run);assert.deepEqual(copy(saved.getView()),copy(saved.getView()));
   assert.equal(JSON.stringify(saved.run),snapshot);
 }
});
test('All new event types dev-jump on every floor without altering real saves',()=>{
 const {e,store}=newGame();e.save();const before=store.snapshot();e.enterDev();
 for(let floor=1;floor<=36;floor++)for(const kind of typed){
   const v=e.devJump(floor,kind);assert.equal(e.run.room.kind,kind);assert.equal(e.run.floor,floor);assert.equal(v.phase,'event');
   assert(v.options.some(o=>!o.disabled));assert.equal(v.art,C.roomTypes[kind].art);assert.equal(store.snapshot(),before);
 }
 e.exitDev();assert.equal(store.snapshot(),before);
});
test('Trap forced success/failure and safe detour apply advertised costs and outcomes',()=>{
 const {e}=newGame();e.enterDev();devEvent(e,'trap-counterweight',4);
 let r=e.run,hp=r.hp,gold=r.gold,potions=r.potions,xp=r.xp;
 e.devRoll('pass');let view=e.act('event-0');assert.equal(view.result.passed,true);assert.equal(r.gold,gold+10);assert.equal(r.potions,potions+1);assert.equal(r.xp,xp+15);assert.equal(r.hp,hp);
 devEvent(e,'trap-counterweight',4);e.devRoll('fail');view=e.act('event-0');assert.equal(view.result.passed,false);assert.equal(r.hp,hp-7);assert.equal(r.gold,gold+10);
 devEvent(e,'trap-counterweight',4);r.potions=0;assert(e.getView().options[2].disabled);e.act('event-2');assert.equal(r.phase,'event');
 e.act('event-3');assert.equal(r.gold,gold+10);assert.equal(r.hp,hp-7);
});
test('Shrines heal percentage HP, spend resources, cleanse corruption and cannot consume fatal blood price',()=>{
 const {e}=newGame();e.enterDev();devEvent(e,'shrine-amber-oath',4);
 const r=e.run;r.hp=12;r.corruption=20;r.gold=20;
 const maxHP=r.maxHP;e.act('event-0');
 assert.equal(r.hp,Math.min(maxHP,12+Math.ceil(maxHP*.22)));
 assert.equal(r.gold,12);assert.equal(r.corruption,12);
 devEvent(e,'shrine-amber-oath',4);r.hp=4;assert(e.getView().options[1].disabled);
 e.act('event-1');assert.equal(r.hp,4);
 devEvent(e,'shrine-star-font',8);e._pet('hound');e._companion('scout');r.petHp=1;r.companionHp.scout=1;r.hp=5;r.resolve=8;
 e.act('event-0');assert.equal(r.resolve,6);assert.equal(r.petHp,7);assert.equal(r.companionHp.scout,7);assert.equal(r.hp,Math.min(r.maxHP,5+Math.ceil(r.maxHP*.3)));
});
test('Forge previews exact eligible genuine upgrades, persists stock, charges once, and forbids unaffordable trades',()=>{
 for(const cls of Object.keys(C.classes)){
   const {e,store}=newGame(13,36,{class:cls});e.run.gold=200;devEvent(e,'forge-ember-anvil',15);e.save();
   const r=e.run,option=e.getView().options.find(o=>o.item);assert(option&&option.item.compare);
   const slot=option.item.slot,id=option.item.id,cost=r.room.forgeOffers[slot].price;
   assert(e._forgeUpgrade(slot,id));assert.equal(option.item.art,C.equipment[id].art);
   assert.deepEqual(copy(new E(store).getView().options),copy(e.getView().options));
   const gold=r.gold;e.act(option.id);assert.equal(r.equipment[slot],id);assert.equal(r.gold,gold-cost);
   assert.equal(r.outcome.title,'EQUIPMENT REFORGED');assert(r.outcome.acquired.some(x=>x.id===id));
   e.act(option.id);assert.equal(r.gold,gold-cost);
   devEvent(e,'forge-ember-anvil',15);r.gold=0;
   for(const o of e.getView().options.filter(k=>k.id==='event-0'||k.id==='event-1'))assert(o.disabled);
   devEvent(e,'forge-glasswright',15);r.resolve=4;
   assert(e.getView().options.slice(0,2).every(o=>o.disabled));
   r.resolve=10;const trade=e.getView().options.find(o=>o.item&&!o.disabled);
   assert(trade);e.act(trade.id);assert.equal(r.resolve,5);assert.equal(r.equipment[trade.item.slot],trade.item.id);
 }
});
test('Camp recruitment and healing use real pet/companion stats; rift trade avoids fatal HP spend',()=>{
 const {e}=newGame();e.enterDev();const r=e.run;
 devEvent(e,'camp-travelers-rest',6);e.devRoll('pass');e.act('event-1');assert(r.companions.includes('scout'));assert.equal(r.companionHp.scout,C.companions.scout.hp);
 devEvent(e,'camp-lantern-dogs',6);e.devRoll('pass');e.act('event-0');assert.equal(r.pet,'hound');assert.equal(r.petHp,C.pets.hound.hp);
 devEvent(e,'camp-travelers-rest',6);r.petHp=1;r.companionHp.scout=1;r.hp=3;r.gold=10;
 e.act('event-0');assert.equal(r.gold,3);assert.equal(r.petHp,9);assert.equal(r.companionHp.scout,9);assert.equal(r.hp,3+Math.ceil(r.maxHP*.15));
 devEvent(e,'rift-whispering-mirror',8);r.hp=8;assert(e.getView().options[0].disabled);e.act('event-0');assert.equal(r.hp,8);
 r.hp=15;r.corruption=0;const relics=r.relics.length;e.act('event-0');assert.equal(r.hp,7);assert.equal(r.corruption,5);assert.equal(r.relics.length,relics+1);
});
console.log('\n'+passed+' passed, '+failed+' failed');process.exitCode=failed?1:0;
