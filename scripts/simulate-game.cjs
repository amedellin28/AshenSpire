'use strict';
// Seeded, unforced expeditions: a reproducible heuristic for balance tuning,
// not a model of human play or a guarantee of winning.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const context=vm.createContext({console,Math,Date,JSON,structuredClone});
for(const f of ['content.js','world-expansion.js','room-expansion.js','loot-expansion.js','engine.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist',f),'utf8'),context,{filename:f});
const C=context.SPIRE_CONTENT,E=context.SpireEngine,classes=Object.keys(C.classes),seeds=Math.max(1,Math.min(500,Number(process.argv[2])||30));
function scoresFor(cls){const i=C.stats.indexOf(C.classes[cls].stat),out=Array(6).fill(null);out[i]=15;out[2]=14;const remaining=[13,12,10,8];for(let j=0;j<6;j++)if(out[j]===null)out[j]=remaining.shift();return out}
function itemScore(o,r){
 const i=o.item;if(!i)return -8;
 if(i.kind==='weapon'||i.kind==='armor'){
  const g=C.equipment[i.id]||{},slot=i.slot,cur=C.equipment[r.equipment[slot]]||{};
  const rank=r.gearRanks?.[slot]||0,proposed=i.enhancementRank||0,rankValue=slot==='weapon'?((Math.floor(proposed/3)-Math.floor(rank/3))*9+(proposed-rank)*14):((Math.ceil(proposed/2)-Math.ceil(rank/2))*13+(Math.floor(proposed/2)-Math.floor(rank/2))*12);
  const classValue=((g.classPower||0)-(cur.classPower||0))*5+((g.classUses||0)-(cur.classUses||0))*15-((g.tacticCost||0)-(cur.tacticCost||0))*6;
  return classValue+rankValue+(slot==='armor'?((g.ac||0)-(cur.ac||0))*13:((g.attack||0)-(cur.attack||0))*9+((g.damage||0)-(cur.damage||0))*7);
 }
 if(i.kind==='relic'){
  const q=C.relics[i.id];const m={bonusAttack:10,bonusDamage:8,healVictory:6,revive:3,maxHP:1.6,bonusGuard:2,summonTurns:3,resolveVictory:4,reroll:18,petDamage:3,bonusCheck:3,startPotion:4,goldVictory:1,cursePower:1,classPower:7,classUses:16,tacticCost:-7};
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
  if(has('road-prayer')&&r.hp<=r.maxHP-10&&r.resolve>=5&&(r.hp<r.maxHP*.70||e._milestones().includes(r.floor+1)))return 'road-prayer';
  if(has('road-potion')&&r.hp<=r.maxHP-9&&(r.hp<r.maxHP*.7||e._milestones().includes(r.floor+1)))return 'road-potion';
  return best(o=>{if(!o.id.startsWith('door-'))return -999;const d=r.doors.find(x=>x.id===o.id),k=d.kind;
   if(k==='boss')return 100;
   if(k==='rest')return r.hp<r.maxHP*.65||r.resolve<4||r.corruption>=40?43:e._milestones().includes(r.floor+2)&&r.hp<r.maxHP*.86?35:6;
   if(k==='merchant')return r.gold>=24&&(!r.pet||r.companions.length<2||!r.equipment.armor||!r.equipment.weapon)?34:r.gold>=28?25:4;
   if(k==='treasure')return !r.equipment.armor||!r.equipment.weapon?27:19;
   if(k==='forge')return r.gold>=14&&(!r.equipment.weapon||!r.equipment.armor)?32:19;
   if(k==='camp')return !r.pet||r.companions.length<2?32:r.hp<r.maxHP*.75?27:18;
   if(k==='shrine')return r.hp<r.maxHP*.65||r.corruption>25||r.resolve<5?32:15;
   if(k==='trap')return r.hp<r.maxHP*.40?5:16;
   if(k==='library')return 31;
   if(k==='alchemy')return r.hp<r.maxHP*.70?33:21;
   if(k==='trial')return r.hp>r.maxHP*.75?26:9;
   if(k==='rift')return r.hp>r.maxHP*.75&&r.corruption<20?22:8;
   if(k==='combat')return r.hp<r.maxHP*.55?0:24;
   if(k==='elite')return r.hp>r.maxHP*.85&&(r.equipment.weapon||r.pet)?26:1;
   return 18;
  }).id;
 }
 if(v.phase==='combat'){
  const b=r.combat,p=v.intent,s=b.classState||{},squad=(r.pet&&r.petHp>0?1:0)+r.companions.filter(id=>r.companionHp[id]>0).length+(b.summon?1:0),hpGap=r.maxHP-r.hp,danger=p?.key==='heavy'||p?.key==='dread',boss=b.kind==='boss';
  // Read the same attack numbers a player sees, estimate the value of damage before spending a turn.
  const attackEstimate=id=>{
   const d=has(id)?.description||'',hit=d.match(/D20 ([+-]\d+) to hit/),fixed=d.match(/· (\d+) damage on hit/),dice=d.match(/1d(\d+) ([+-]\d+) damage on hit/);
   if(!hit)return 0;const chance=Math.max(.05,Math.min(.95,(21+Number(hit[1])-b.ac)/20));
   const amount=fixed?Number(fixed[1]):dice?(Number(dice[1])+1)/2+Number(dice[2]):0;
   return chance*Math.min(amount,b.hp)+.05*Math.min(5,Math.max(0,b.hp-amount));
  };
  if(has('potion')&&hpGap>=8&&(r.hp<=Math.max(13,p?.damageMax||0)||r.hp<r.maxHP*.33)&&b.hp>5)return 'potion';
  if(has('signature')){
   const chi=r.class,large=b.hp>25,veryLarge=b.hp>55;
   if(chi==='Cleric'&&hpGap>=Math.max(11,r.maxHP*.35)&&r.hp>Math.max(5,(p?.damageMax||0)/2)&&r.resolve>=4)return 'signature';
   if(chi==='Warlock'&&veryLarge&&!s.hex&&r.hp>r.maxHP*.7&&r.corruption<45)return 'signature';
   if(chi==='Fighter'&&(danger||!has('special'))&&attackEstimate('signature')>attackEstimate('attack'))return 'signature';
   if(chi==='Paladin'&&(r.corruption>=6||!has('special'))&&attackEstimate('signature')>=attackEstimate('attack'))return 'signature';
   if(chi==='Rogue'&&attackEstimate('signature')>=attackEstimate('special')-3)return 'signature';
   if(chi==='Wizard'&&large&&r.resolve>=4&&attackEstimate('signature')+5>=attackEstimate('special'))return 'signature';
   if(chi==='Ranger'&&danger&&p?.key!=='dread'&&large&&squad>=2&&r.hp<r.maxHP*.6)return 'signature';
   if(chi==='Bard'&&large&&squad>=2&&danger&&p?.key!=='dread'&&r.hp<r.maxHP*.6)return 'signature';
  }
  if(has('technique')){
   const chi=r.class,large=b.hp>25,veryLarge=b.hp>45;
   if(chi==='Ranger'&&s.mark&&attackEstimate('technique')>attackEstimate('special')+2)return 'technique';
   if(chi==='Cleric'&&hpGap>=Math.max(8,r.maxHP*.20)&&(large||r.hp<r.maxHP*.45))return 'technique';
   if(chi==='Paladin'&&large&&(r.corruption>=12||hpGap>=8))return 'technique';
   if(chi==='Wizard'&&large&&(danger||r.uses===0)&&r.uses<r.maxUses)return 'technique';
   if(chi==='Warlock'&&veryLarge&&r.corruption<40&&r.resolve>=4&&r.uses<r.maxUses&&danger)return 'technique';
   if(chi==='Fighter'&&large&&danger&&r.uses<1)return 'technique';
   if(chi==='Rogue'&&large&&danger&&r.uses<2)return 'technique';
   if(chi==='Bard'&&(veryLarge||large&&squad>=2))return 'technique';
  }
  if(has('summon')&&b.hp>(boss?45:35)&&r.resolve>=(boss?4:6)&&r.hp>Math.max(12,p?.damageMax||0)&&!b.summoned)return 'summon';
  if(has('guard')&&p?.key==='dread'&&r.resolve<=p.resolveDrain&&b.hp>18&&squad>=2&&attackEstimate('special')<10)return 'guard';
  if(has('special'))return 'special';
  return 'attack';
 }
 if(v.phase==='reward'||v.phase==='treasure')return best(o=>itemScore(o,r)).id;
 if(v.phase==='levelup'){
  if(v.progression?.pending?.kind==='feat'){
   const feats=['ability','defensive-duelist','tactical-adept','tough','inspiring-leader','field-medic','mental-reserve','lucky','skill-expert'];
   return best(o=>100-feats.indexOf(o.feat?.id)*10).id;
  }
  const prefs=r.class==='Wizard'||r.class==='Rogue'||r.class==='Warlock'?['precision','armor','fortitude','mastery','power','focus']:['precision','mastery','armor','power','fortitude','focus'];
  return best(o=>100-prefs.indexOf(o.perk?.id)*10).id;
 }
 if(v.phase==='merchant'){
  const o=best(o=>o.id==='continue'?0:o.id==='buy-heal'?r.hp<=r.maxHP-10?24:-1:o.id==='buy-potion'?r.potions<3?8:-1:itemScore(o,r)-2);
  return o.id;
 }
 if(v.phase==='rest')return r.hp<r.maxHP*.8?'rest-heal':r.resolve<5||r.corruption>=30?'rest-meditate':'rest-supplies';
 if(v.phase==='event')return best(o=>{const k=C.events.find(x=>x.id===r.eventId)?.options[Number(o.id.slice(6))];if(!k)return 1;if(k.forgeSlot)return o.item?itemScore(o,r)-3:0;const t=k.effect||k.success||{},q=k.failure||{};
  const score=x=>Math.min(r.maxHP-r.hp,(x.hp||0)+(x.hpPercent||0)*r.maxHP/100)*1.3+(x.gold||0)*.35+Math.min(r.maxResolve-r.resolve,x.resolve||0)*1.4-(x.corruption||0)*.8+(x.potions||0)*(r.potions<3?7:3)+(x.pet?(!r.pet?30:0):0)+(x.companion&&!r.companions.includes(x.companion)&&r.companions.length<2?30:0)+(x.relic?19:0)+(x.xp||0)*.1+(x.healAllies||0)*.5+(x.maxHP||0)*3+(x.maxResolve||0)*6+(x.statBoost?12:0);
  if(!k.stat)return score(t);const bonus=Math.floor((r.stats[C.stats.indexOf(k.stat)]-10)/2)+(C.backgrounds[r.background].skills.includes(k.stat)?2:0);const prob=Math.max(0,Math.min(1,(21-k.dc+bonus)/20));return score(t)*prob+score(q)*(1-prob)
 }).id;
 return opts[0]?.id;
}
let wins=0,runs=0,depthTotal=0,stalls=0,failuresByFloor={},summitAttempts=0,level16BeforeFinal=0,feat16BeforeFinal=0,levelAtFinal={};const byClass=[];
for(const cls of classes){let w=0,d=0;for(let seed=1;seed<=seeds;seed++){
 const e=new E({getItem(){return null},setItem(){}});e.newRun({name:'Simulation',race:'Human',class:cls,base:scoresFor(cls),background:Object.keys(C.backgrounds)[0],seed,startingRelic:'ember-charm'});
 for(let step=0;step<1200&&!['victory','defeat'].includes(e.run.phase);step++){const id=choose(e);if(!id){stalls++;break}if(e.run.phase==='route'&&e.run.floor===59&&id.startsWith('door-')){summitAttempts++;levelAtFinal[e.run.level]=(levelAtFinal[e.run.level]||0)+1;if(e.run.level===16)level16BeforeFinal++;if(e.run.featChoices?.some(f=>f.level===16))feat16BeforeFinal++;}if(process.env.TRACE_CLASS===cls&&seed===1&&e.run.phase==='route'&&e._milestones().includes(e.run.floor+1)&&!id.includes('potion'))console.error('BOSS',cls,e.run.floor+1,{level:e.run.level,hp:e.run.hp,maxHP:e.run.maxHP,AC:e.run.ac,attack:e._attackBonus(),damage:e._dmgBonus(),potions:e.run.potions,gold:e.run.gold,relics:e.run.relics,pets:e.run.pet,companions:e.run.companions,alliedhp:[e.run.petHp,e.run.companionHp],resolve:e.run.resolve,corruption:e.run.corruption});e.act(id)}
 if(e.run.phase==='victory')w++;else if(e.run.phase!=='defeat')stalls++;else failuresByFloor[e.run.floor]=(failuresByFloor[e.run.floor]||0)+1;
 d+=e.run.floor;
 }wins+=w;runs+=seeds;depthTotal+=d;byClass.push({class:cls,runs:seeds,wins:w,winRate:(100*w/seeds).toFixed(1)+'%',meanFloor:(d/seeds).toFixed(1)})
}
console.table(byClass);console.log(JSON.stringify({runs,wins,winRate:(100*wins/runs).toFixed(1)+'%',meanFloor:(depthTotal/runs).toFixed(1),stalls,failuresByFloor,summitAttempts,level16BeforeFinal,feat16BeforeFinal,levelAtFinal},null,2));process.exitCode=stalls?1:0;
