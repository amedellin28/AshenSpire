'use strict';
// Seeded, unforced expeditions: a reproducible heuristic for balance tuning,
// not a model of human play or a guarantee of winning.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const context=vm.createContext({console,Math,Date,JSON,structuredClone});
for(const f of ['content.js','engine.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist',f),'utf8'),context,{filename:f});
const C=context.SPIRE_CONTENT,E=context.SpireEngine,classes=Object.keys(C.classes),seeds=Math.max(1,Math.min(500,Number(process.argv[2])||30));
function scoresFor(cls){const i=C.stats.indexOf(C.classes[cls].stat),out=Array(6).fill(null);out[i]=15;out[2]=14;const remaining=[13,12,10,8];for(let j=0;j<6;j++)if(out[j]===null)out[j]=remaining.shift();return out}
function itemScore(o,r){
 const i=o.item;if(!i)return -8;
 if(i.kind==='weapon'||i.kind==='armor'){
  const g=C.equipment[i.id];if(!g)return -8;const cur=C.equipment[r.equipment[g.slot]]||{};
  return g.slot==='armor'?((g.ac||0)-(cur.ac||0))*13:((g.attack||0)-(cur.attack||0))*9+((g.damage||0)-(cur.damage||0))*7;
 }
 if(i.kind==='relic'){
  const q=C.relics[i.id];const m={bonusAttack:10,bonusDamage:8,healVictory:6,revive:3,maxHP:1.6,bonusGuard:2,summonTurns:3,resolveVictory:4,reroll:18,petDamage:3,bonusCheck:3,startPotion:4,goldVictory:1,cursePower:1};
  return (m[q.effect]||1)*(q.value||1);
 }
 if(i.kind==='pet'||i.kind==='companion')return (i.kind==='pet'&&r.pet?-5:32);
 if(i.id==='supplies'||i.id==='draught')return r.hp<r.maxHP*.65?15:r.potions<2?10:3;
 if(i.id==='gold')return 6;
 return -3;
}
function choose(e){
 const v=e.getView(),r=e.run,opts=v.options.filter(o=>!o.disabled),has=id=>opts.find(o=>o.id===id),best=f=>opts.reduce((a,b)=>!a||f(b)>f(a)?b:a,null);
 if(v.phase==='route'){
  if(has('road-potion')&&r.hp<=r.maxHP-9&&(r.hp<r.maxHP*.7||[5,10,15].includes(r.floor+1)))return 'road-potion';
  return best(o=>{if(!o.id.startsWith('door-'))return -999;const d=r.doors.find(x=>x.id===o.id),k=d.kind;
   if(k==='boss')return 100;
   if(k==='rest')return r.hp<r.maxHP*.65||r.resolve<4||r.corruption>=40?43:[4,9,14].includes(r.floor+1)&&r.hp<r.maxHP*.86?35:6;
   if(k==='merchant')return r.gold>=24&&(!r.pet||r.companions.length<2||!r.equipment.armor||!r.equipment.weapon)?34:r.gold>=34?22:4;
   if(k==='treasure')return !r.equipment.armor||!r.equipment.weapon?27:19;
   if(k==='combat')return r.hp<r.maxHP*.55?0:24;
   if(k==='elite')return r.hp>r.maxHP*.85&&(r.equipment.weapon||r.pet)?26:1;
   return 18;
  }).id;
 }
 if(v.phase==='combat'){
  const b=r.combat,p=v.intent;
  if(has('potion')&&r.hp<r.maxHP-8&&(r.hp<12||r.hp<r.maxHP*.35))return 'potion';
  if(has('summon')&&b.hp>(b.kind==='boss'?30:22)&&r.resolve>=(b.kind==='boss'?3:6)&&r.hp>10)return 'summon';
  if(has('guard')&&p?.key==='dread'&&r.resolve<=p.resolveDrain&&b.hp>15&&(r.pet||r.companions.length||b.summon))return 'guard';
  if(has('special'))return 'special';
  return 'attack';
 }
 if(v.phase==='reward'||v.phase==='treasure')return best(o=>itemScore(o,r)).id;
 if(v.phase==='levelup'){
  const prefs=r.class==='Wizard'||r.class==='Rogue'||r.class==='Warlock'?['precision','armor','fortitude','mastery','power','focus']:['precision','mastery','armor','power','fortitude','focus'];
  return best(o=>100-prefs.indexOf(o.perk?.id)*10).id;
 }
 if(v.phase==='merchant'){
  const o=best(o=>o.id==='continue'?0:o.id==='buy-heal'?r.hp<=r.maxHP-10?24:-1:o.id==='buy-potion'?r.potions<3?8:-1:itemScore(o,r)-2);
  return o.id;
 }
 if(v.phase==='rest')return r.hp<r.maxHP*.8?'rest-heal':r.resolve<5||r.corruption>=30?'rest-meditate':'rest-supplies';
 if(v.phase==='event')return best(o=>{const k=C.events.find(x=>x.id===r.eventId)?.options[Number(o.id.slice(6))];if(!k)return 1;const t=k.effect||k.success||{},q=k.failure||{};
  const score=x=>(x.hp||0)*1.3+(x.gold||0)*.35+(x.resolve||0)*1.4-(x.corruption||0)*.8+(x.potions||0)*7+(x.pet?(!r.pet?30:0):0)+(x.companion?30:0)+(x.relic?19:0)+(x.xp||0)*.1;
  if(!k.stat)return score(t);const bonus=Math.floor((r.stats[C.stats.indexOf(k.stat)]-10)/2)+(C.backgrounds[r.background].skills.includes(k.stat)?2:0);const prob=Math.max(0,Math.min(1,(21-k.dc+bonus)/20));return score(t)*prob+score(q)*(1-prob)
 }).id;
 return opts[0]?.id;
}
let wins=0,runs=0,depthTotal=0,stalls=0,failuresByFloor={};const byClass=[];
for(const cls of classes){let w=0,d=0;for(let seed=1;seed<=seeds;seed++){
 const e=new E({getItem(){return null},setItem(){}});e.newRun({name:'Simulation',race:'Human',class:cls,base:scoresFor(cls),background:Object.keys(C.backgrounds)[0],seed,startingRelic:'ember-charm'});
 for(let step=0;step<500&&!['victory','defeat'].includes(e.run.phase);step++){const id=choose(e);if(!id){stalls++;break}e.act(id)}
 if(e.run.phase==='victory')w++;else if(e.run.phase!=='defeat')stalls++;else failuresByFloor[e.run.floor]=(failuresByFloor[e.run.floor]||0)+1;
 d+=e.run.floor;
 }wins+=w;runs+=seeds;depthTotal+=d;byClass.push({class:cls,runs:seeds,wins:w,winRate:(100*w/seeds).toFixed(1)+'%',meanFloor:(d/seeds).toFixed(1)})
}
console.table(byClass);console.log(JSON.stringify({runs,wins,winRate:(100*wins/runs).toFixed(1)+'%',meanFloor:(depthTotal/runs).toFixed(1),stalls,failuresByFloor},null,2));process.exitCode=stalls?1:0;
