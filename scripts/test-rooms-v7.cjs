/* Verify every new encounter, including its narrative, art, option outcomes and costs. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const dist=path.join(__dirname,'../dist'),context=vm.createContext({console,structuredClone});
for(const f of ['content.js','world-expansion.js','room-expansion.js','loot-expansion.js','engine.js'])
 vm.runInContext(fs.readFileSync(path.join(dist,f),'utf8'),context,{filename:f});
const C=context.SPIRE_CONTENT,E=context.SpireEngine,encounters=C.events.filter(x=>x.id.startsWith('v7-'));
const copy=o=>JSON.parse(JSON.stringify(o)),clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
const storage=()=>({data:new Map(),getItem(k){return this.data.get(k)??null},setItem(k,v){this.data.set(k,String(v))},removeItem(k){this.data.delete(k)}});
function start(seed=42){
 const store=storage(),e=new E(store);e.newRun({name:'Room QA',class:'Fighter',race:'Human',background:Object.keys(C.backgrounds)[0],base:[15,14,13,12,10,8],seed});return {e,store};
}
function jump(e,event,floor=event.minFloor){
 e.devJump(floor,'route');
 e._enterRoom({...e._door(event.roomKind,floor,0),eventId:event.id,label:event.title,art:event.art});
 const view=e.getView();assert.equal(e.run.eventId,event.id);assert.equal(view.title,event.title);assert.equal(view.art,event.art);
 return view;
}
function check(name,fn){fn();console.log('PASS  '+name)}
check('27 distinct original encounter images and four described choices per scene',()=>{
 assert.equal(encounters.length,27);
 const hashes=new Set(),ids=new Set();
 for(const event of encounters){
   assert(event.expandedOnly&&event.minFloor>1&&event.maxFloor<60&&event.minFloor<=event.maxFloor,event.id);
   assert(event.preview.length>50&&event.story.length>180,event.id);
   assert(!ids.has(event.id));ids.add(event.id);assert.equal(event.options.length,4);
   assert.deepEqual(Object.keys(event.options[3].effect),['story'],'safe refusal '+event.id);
   for(const o of event.options){assert(o.label&&o.description);if(o.stat){assert(C.stats.includes(o.stat)&&o.dc>=12&&o.dc<=17);assert(o.success.story&&o.failure.story)}else if(!o.forgeSlot)assert(o.effect.story)}
   const art=fs.readFileSync(path.join(dist,event.art));assert(art.length>10000);assert.equal(art.subarray(0,4).toString(),'RIFF');assert.equal(art.subarray(8,12).toString(),'WEBP');
   const hash=crypto.createHash('sha256').update(art).digest('hex');assert(!hashes.has(hash),'duplicate art '+event.id);hashes.add(hash);
 }
 assert.equal(encounters.filter(event=>event.npc).length,21);
 for(const k of ['library','alchemy','trial'])assert(C.roomTypes[k]&&encounters.filter(event=>event.roomKind===k).length>=5);
});
check('All 108 choices execute, including both results of each skill check, with exact effects',()=>{
 let outcomes=0;
 for(const event of encounters)for(const [index,raw] of event.options.entries())for(const result of raw.stat?['pass','fail']:['direct']){
   const {e}=start();e.enterDev();jump(e,event);
   const r=e.run;r.hp=r.maxHP-4;r.resolve=5;r.gold=999;r.potions=6;r.corruption=40;
   // Keep injured allies in the party to exercise shared healing and replacement.
   e._pet('hound');e._companion('scout');r.petHp=1;r.companionHp.scout=1;
   const o=e._eventOption(raw),option=e.getView().options[index],where=event.id+' option '+index+' '+result;
   if(raw.forgeSlot&&!o.item)continue; // The forge intentionally refuses unavailable upgrades.
   assert(!option.disabled,where+' was unexpectedly disabled');assert.equal(option.roll,!!raw.stat,where);
   const before=copy(r),eff=raw.stat?(result==='pass'?o.success:o.failure):o.effect;
   if(raw.stat)e.devRoll(result);
   const view=e.act(option.id),actual=r.outcome;
   assert(actual&&r.phase!=='event',where+' did not resolve');
   assert.equal(actual.story,eff.story,where);
   if(raw.stat)assert.equal(actual.passed,result==='pass',where);
   const acquired=C.relics[r.relics.find(x=>!before.relics.includes(x))],relicHP=acquired?.effect==='maxHP'?acquired.value:0,relicPotions=acquired?.effect==='startPotion'?acquired.value:0;
   const eventMaxHP=before.maxHP+(eff.maxHP||0),maxHP=eventMaxHP+relicHP,maxResolve=before.maxResolve+(eff.maxResolve||0),limitHP=n=>clamp(n,0,eventMaxHP);
   let hp=limitHP(before.hp+(eff.maxHP||0));hp=limitHP(hp+(eff.hp||0));hp=limitHP(hp+Math.ceil(eventMaxHP*(eff.hpPercent||0)/100))+relicHP;
   const resolve=clamp(clamp(before.resolve+(eff.maxResolve||0),0,maxResolve)+(eff.resolve||0),0,maxResolve);
   assert.equal(r.maxHP,maxHP,where+' max HP');assert.equal(r.hp,hp,where+' HP');
   assert.equal(r.maxResolve,maxResolve,where+' max Resolve');assert.equal(r.resolve,resolve,where+' Resolve');
   assert.equal(r.xp,before.xp+(eff.xp||0),where+' XP');
   assert.equal(r.corruption,clamp(before.corruption+(eff.corruption||0),0,100),where+' corruption');
   assert.equal(r.potions,before.potions+(eff.potions||0)+relicPotions,where+' draughts');
   if(!eff.relic)assert.equal(r.gold,before.gold+(eff.gold||0),where+' gold');
   else assert(r.relics.length===before.relics.length+1&&r.gold===before.gold+(eff.gold||0)||r.relics.length===before.relics.length&&r.gold===before.gold+(eff.gold||0)+8,where+' relic acquisition');
   const stats=before.stats.slice();if(eff.statBoost)stats[C.stats.indexOf(eff.statBoost.stat)]+=eff.statBoost.amount;
   assert.deepEqual(copy(r.stats),stats,where+' stats');
   if(eff.pet){assert.equal(r.pet,eff.pet,where);assert.equal(r.petHp,C.pets[eff.pet].hp,where)}
   else assert.equal(r.petHp,Math.min(C.pets.hound.hp,1+(eff.healAllies||0)),where+' pet healing');
   if(eff.companion){assert(r.companions.includes(eff.companion),where);assert.equal(r.companionHp[eff.companion],C.companions[eff.companion].hp,where)}
   assert.equal(r.companionHp.scout,Math.min(C.companions.scout.hp,1+(eff.healAllies||0)),where+' companion healing');
   if(eff.gear)assert.equal(r.equipment[C.equipment[eff.gear].slot],eff.gear,where+' gear');
   assert.equal(r.roomsCleared,before.roomsCleared+1,where+' cleared count');
   outcomes++;
 }
 console.log('      '+outcomes+' resolved paths');
 assert(outcomes>125);
});
check('All 11 new recruits are reachable only after their loot depth, and filled slots refuse extra recruits',()=>{
 const pets=new Set(),companions=new Set();
 for(const event of encounters)for(const [index,o] of event.options.entries()){
   const pet=o.success?.pet,ally=o.success?.companion;if(!pet&&!ally)continue;
   const id=pet||ally,d=pet?C.pets[id]:C.companions[id];assert(d&&d.expandedOnly&&d.minFloor<=event.minFloor,id);
   (pet?pets:companions).add(id);
   const {e}=start();e.enterDev();jump(e,event);
   if(ally){assert(e._companion('scout'));assert(e._companion(Object.keys(C.companions).find(id=>id!=='scout'&&!C.companions[id].expandedOnly)));assert(e.getView().options[index].disabled,id+' allowed third companion')}
   else {e._pet('hound');e.devRoll('pass');e.act('event-'+index);assert.equal(e.run.pet,id);}
 }
 assert.equal(pets.size,5);assert.equal(companions.size,6);
});
check('Every deterministic price and training cap disables unaffordable or ineffective choices',()=>{
 for(const event of encounters)for(const [index,o] of event.options.entries()){
   const eff=o.effect||o.success||{},requirements=[];
   if(eff.gold<0)requirements.push(r=>r.gold=-eff.gold-1);
   if(eff.potions<0)requirements.push(r=>r.potions=-eff.potions-1);
   if(eff.resolve<0)requirements.push(r=>r.resolve=-eff.resolve-1);
   if(o.safeHP)requirements.push(r=>r.hp=o.safeHP);
   if(eff.statBoost)requirements.push(r=>r.stats[C.stats.indexOf(eff.statBoost.stat)]=20);
   if(eff.maxResolve)requirements.push(r=>r.resolveTraining=4);
   for(const set of requirements){
     const {e}=start();e.enterDev();jump(e,event);const r=e.run;r.gold=999;r.potions=8;r.resolve=r.maxResolve;set(r);
     assert(e.getView().options[index].disabled,event.id+' option '+index);const before=copy(r);e.act('event-'+index);assert.deepEqual(copy(r),before,event.id+' mutated state after disabled action');
   }
 }
});
check('Seeded 60-floor natural routes expose all encounter variants; no event exceeds its depth',()=>{
 const seen=new Set(),kinds=new Set();
 for(let seed=1;seed<=100;seed++){
   const {e}=start(seed);
   for(let floor=1;floor<=60;floor++){
     const r=e.run,doors=r.doors;
     assert.equal(doors[0].floor,floor);
     for(const d of doors){
       const event=encounters.find(x=>x.id===d.eventId);
       if(event){assert(floor>=event.minFloor&&floor<=event.maxFloor,event.id+' @ '+floor);assert.equal(d.art,event.art);seen.add(event.id);kinds.add(d.kind)}
     }
     const chosen=doors.find(d=>encounters.some(x=>x.id===d.eventId&&!r.path.some(p=>p.eventId===x.id)))||doors[(seed+floor)%doors.length];
     e._enterRoom(chosen);if(chosen.eventId)assert.equal(r.eventId,chosen.eventId);
     if(floor<60)e._route();
   }
 }
 assert.equal(seen.size,encounters.length,'Missing '+encounters.filter(x=>!seen.has(x.id)).map(x=>x.id).join(', '));
 assert(['library','alchemy','trial'].every(k=>kinds.has(k)));
});
check('Forced encounter visits and roll outcomes do not mutate the player save',()=>{
 const {e,store}=start();e.save();const before=JSON.stringify([...store.data]);
 e.enterDev();
 for(const kind of ['library','alchemy','trial'])for(const floor of [2,13,25,37,49,59]){
   const v=e.devJump(floor,kind);assert.equal(v.phase,'event');assert(v.options.some(o=>!o.disabled));assert.equal(e.run.room.kind,kind);
   e.act(v.options.at(-1).id);assert.equal(JSON.stringify([...store.data]),before);
 }
 e.exitDev();assert.equal(JSON.stringify([...store.data]),before);
});
console.log('All expanded room tests passed.');
