'use strict';
// Controlled DOM/time harness. Exercise the real UI functions without a browser install.
// No files, saved expeditions or audio playback are changed by this test.
const assert=require('node:assert/strict'),vm=require('vm'),fs=require('fs');
const root=require('node:path').resolve(__dirname,'../dist')+'/';
let doc,played=[],timers=new Map(),clock=0,tid=0,done=0;
class Element{
 constructor(){this.nodes=new Map();this.className='';this.textContent='';this.innerHTML='';this.disabled=false;this.style={setProperty(){}};this.classList={add:()=>{},remove:()=>{}};this.isConnected=true;}
 querySelector(sel){if(!this.nodes.has(sel))this.nodes.set(sel,new Element());return this.nodes.get(sel)}
 addEventListener(){} setAttribute(){} removeAttribute(){} insertAdjacentHTML(){}
 focus(){doc.activeElement=this}
 append(el){this.last=el}
 remove(){this.removed=true}
}
doc=new Element();doc.body=new Element();doc.activeElement=doc.body;doc.createElement=()=>new Element();
const storage={getItem(){return null},setItem(){}};
const setTimer=(fn,ms,repeat=false)=>{const id=++tid;timers.set(id,{fn,when:clock+ms,interval:repeat?ms:0});return id};
function advance(ms){let end=clock+ms;while(true){let next=[...timers.entries()].filter(([id,x])=>x.when<=end).sort((a,b)=>a[1].when-b[1].when)[0];if(!next)break;const [id,x]=next;clock=x.when;if(x.interval)x.when+=x.interval;else timers.delete(id);x.fn();}clock=end;}
const context=vm.createContext({console,Math,Date,JSON,document:doc,window:{addEventListener(){}},localStorage:storage,Audio:class{constructor(src){this.src=src}addEventListener(){}play(){played.push(this.src);return Promise.resolve()}pause(){}},matchMedia:()=>({matches:false}),setTimeout:setTimer,clearTimeout:id=>timers.delete(id),setInterval:(fn,ms)=>setTimer(fn,ms,true),clearInterval:id=>timers.delete(id)});
for(const n of ['content.js','world-expansion.js','room-expansion.js','loot-expansion.js','engine.js']) vm.runInContext(fs.readFileSync(root+n,'utf8'),context);
const source=fs.readFileSync(root+'ui.js','utf8').replace('  render({top:true});\n})();','  globalThis.UI_TEST={showFeedback,meter,partyCard,itemSpecs,classResourcePanel,originStep,adventurer,actionCard,doorCard,engine,center,intentHTML,outcomePanel,progressMeter,progressionPanel,levelUpBanner,perkCard,atlasRegions,atlasEntries,atlasScreen,actsFor,maxFloorOf,handle,items:()=>itemSpecs,enableAudio:()=>{audioStarted=true}};\n})();');
vm.runInContext(source,context);
const UI=context.UI_TEST;assert(UI);UI.enableAudio();
const player={name:'Player',class:'Wizard',hp:30,max:40},enemy={name:'Enemy',hp:40,max:45};
const ctx={combat:true,player,enemy,actors:{},action:'signature',sfx:'fire'};
const result={tone:'success',playerAction:{tone:'success',title:'Fire blast',roll:14,modifier:6,total:20,target:15,targetLabel:'AC',damage:9,sfx:'fire',story:'Hit',changes:[{label:'Enemy HP',value:'−9'}]},enemyAction:{tone:'hit',title:'Enemy strikes',roll:15,modifier:4,total:19,targetAC:15,target:'Player',actor:'Enemy',damage:5,sfx:'blunt',changes:[{label:'HP',value:'−5'}]}};
UI.showFeedback(result,true,()=>done++,ctx);
let o=doc.body.last,card=o.querySelector('.feedback-card'),heading=o.querySelector('#feedback-title'),next=o.querySelector('#feedback-close');
assert.equal(card.className,'feedback-card pending');assert(next.disabled);
assert(!played.some(x=>x?.includes('attack-fire')));
advance(560);assert.equal(heading.textContent,'Fire blast');assert(!next.disabled);assert(played.some(x=>x?.includes('attack-fire')));
advance(15000);assert.equal(heading.textContent,'Fire blast');assert.equal(done,0);assert.equal(next.textContent,'Next action');
next.onclick();assert.equal(card.className,'feedback-card pending');assert(next.disabled);advance(560);assert.equal(heading.textContent,'Enemy strikes');assert(played.some(x=>x?.includes('attack-blunt')));advance(15000);assert.equal(done,0);next.onclick();assert.equal(done,1);assert(o.removed);
UI.showFeedback({tone:'success',title:'Read the shrine',story:'Manual result'},false,()=>done++,{...ctx,combat:false,phase:'event'});o=doc.body.last;advance(110);assert.equal(o.querySelector('#feedback-title').textContent,'Read the shrine');advance(5000);assert.equal(done,1);o.querySelector('#feedback-skip').onclick();assert.equal(done,2);
const meter=UI.meter('Health','hp',5,30,'health');assert(!meter.includes(' title='));assert.equal((meter.match(/role="tooltip"/g)||[]).length,1);
const C=context.SPIRE_CONTENT,E=UI.engine;E.newRun({name:'Tester',race:'Dragonkin',class:'Cleric',background:Object.keys(C.backgrounds)[0],base:[15,14,13,12,10,8],abilityMethod:'array'});
E.run.pet=Object.keys(C.pets)[0];E.run.petHp=C.pets[E.run.pet].hp;E.run.companions=[Object.keys(C.companions)[0]];E.run.companionHp={[E.run.companions[0]]:C.companions[E.run.companions[0]].hp};
const v=E.getView(),html=UI.adventurer(v.run,v.items,v.perks,v.raceTrait,v.progression);assert(html.includes('item-inspect-trigger'));assert(html.includes('Ember Breath'));
const allyItems=[...UI.items().values()].filter(x=>['Pet','Companion'].includes(x.kind));assert.equal(allyItems.length,2);assert(allyItems.every(x=>x.stats.some(s=>s.label==='Attack roll')&&x.stats.some(s=>s.label==='Damage on hit')&&x.desc.includes('Fights automatically')));
for(const cue of ['sword','blunt','bow','dagger','fire','arcane','radiant','shadow','nature','thunder','heal','enemy'])assert(fs.statSync(root+'sfx/attack-'+cue+'.mp3').size>100);
E.enterDev();E.devJump(4,'combat');
const combat=E.getView();
const classPanel=UI.classResourcePanel(combat);
assert(classPanel.includes('Cure Wounds'));assert(!classPanel.includes(' title='));
const signature=combat.options.find(o=>o.id==='signature'),racial=combat.options.find(o=>o.id==='racial');
assert(signature&&racial);assert(UI.actionCard(signature).includes('class-action-signature'));assert(UI.actionCard(racial).includes('race-action'));
const creation=UI.originStep();assert(creation.includes('Adaptable'));assert(creation.includes('trait-preview'));
assert.equal(UI.maxFloorOf(null),60);assert.equal(UI.actsFor(null).length,5);
assert.equal(UI.actsFor({maxFloor:36}).length,3);assert.equal(UI.actsFor({maxFloor:15}).length,3);assert.equal(UI.actsFor({maxFloor:10}).length,2);
assert(UI.atlasScreen().includes('Atlas &amp; codex'));assert(UI.atlasRegions().includes('The Drowned Reliquary'));assert(UI.atlasRegions().includes('Floor 1')||UI.atlasRegions().includes('FLOOR 1'));
console.log('PASS expanded atlas: five regions, old campaign lengths, functional codex rendering');
console.log('PASS: two-stage manual roll+enemy progression (15s each), neutral roll until exact SFX reveal, skip and manual no-roll shrine, single meter help, real pet/companion item metadata, creation ancestry, combat signature/racial rendering, all 12 SFX assets');


// v0.8: intent is a single, concise action telegraph while actual outcomes retain full details.
const mockIntent={key:'heavy',title:'Crushing sweep',attack:16,damageMin:20,damageMax:35,criticalMax:65,summary:'Unneeded summary',detail:'Unneeded detail',targetText:'Unneeded target',guardText:'Unneeded guard',enraged:true};
const intent=UI.intentHTML(combat.run.combat,mockIntent);
assert(intent.includes('Crushing sweep')&&intent.includes('NEXT ENEMY ACTION'));
for(const hidden of ['d20','To hit','Damage','Crit max','Unneeded','Guard:','ENRAGED','Resolve','20–35','65 HP'])assert(!intent.includes(hidden),'Intent should not show '+hidden);
const dread=UI.intentHTML(combat.run.combat,{key:'dread',title:'Abyssal chant',resolveDrain:3,corruptionGain:2,exhaustedDamage:8});
assert(dread.includes('Abyssal chant'));assert(!dread.includes('Resolve')&&!dread.includes('Corruption')&&!dread.includes('HP'));
const battle=UI.center(combat);
assert.equal((battle.match(/class="enemy-intent /g)||[]).length,1);
assert(!battle.includes('combat-plan-reminder')&&!battle.includes('Intent details'));
assert(battle.indexOf('NEXT ENEMY ACTION')<battle.indexOf('id="room-actions"'));
const recap=UI.outcomePanel(result);
assert(recap.includes('ENEMY RESPONSE')&&recap.includes('5 HP')&&recap.includes('VS AC'));

// Real engine integration: XP progress, class milestones and permanent feat choices.
assert(v.progression&&v.progression.nextLevelXP>v.progression.xp,'Initial experience progress exposed');
assert(html.includes('Experience toward next level')&&html.includes('XP remaining')&&html.includes('next-milestone')&&html.includes('Cleric progression'));
assert(html.includes('Upcoming class milestones')&&html.includes('Feats'));
assert(creation.includes('class milestones'));
const featView=E.devJump(5,'feat');
assert.equal(featView.phase,'levelup'); assert.equal(featView.progression.pending.kind,'feat');
const featOptions=featView.options.filter(o=>o.feat&&!o.disabled);
assert(featOptions.length>=2);
const featChoice=UI.perkCard(featOptions[0]);
assert(featChoice.includes('FEAT · Permanent for this run')&&!featChoice.includes('Rank '));
const featScreen=UI.center(featView);
assert(featScreen.includes('Choose your feat')&&featScreen.includes('FEAT MILESTONE'));
const featName=featOptions[0].feat.name;
E.act(featOptions[0].id);
const learned=E.getView();
assert(learned.progression.feats.some(f=>f.name===featName));
assert(UI.progressionPanel(learned.run,learned.progression).includes(featName));
const perkView=E.devJump(6,'levelup');
assert.equal(perkView.progression.pending.kind,'perk');
assert(UI.center(perkView).includes('Choose your specialization'));
assert(UI.perkCard(perkView.options.find(o=>o.perk&&!o.disabled)).includes('Rank '));
console.log('PASS v0.8: single name-only enemy telegraph and detailed actual outcomes; visible XP progress, class roadmap, feat selection and learned feats');

// Feats without HP changes still receive the deliberate, player-paced training reveal.
UI.showFeedback({tone:'success',title:'FEAT LEARNED',story:'Tactical Adept. Gain an additional use.',changes:[]},false,()=>done++,{...ctx,combat:false,phase:'levelup'});
o=doc.body.last;advance(110);assert.equal(o.querySelector('#feedback-title').textContent,'FEAT LEARNED');const doneBeforeFeat=done;advance(5000);assert.equal(done,doneBeforeFeat);o.querySelector('#feedback-close').onclick();assert.equal(done,doneBeforeFeat+1);
console.log('PASS feat choice celebrates passive talents and waits for manual confirmation');

// v0.9: victory stinger is withheld until the actual win stage is manually revealed.
const victory={tone:'victory',title:'ENCOUNTER WON',story:'The guardian falls.',changes:[],playerAction:{tone:'critical',title:'CRITICAL HIT',roll:20,modifier:6,total:26,target:15,targetLabel:'AC',damage:40,sfx:'sword',story:'Finishing blow',changes:[]}};
const victoryStart=played.length;const beforeVictoryDone=done;
UI.showFeedback(victory,true,()=>done++,{...ctx,victoryKind:'elite'});o=doc.body.last;next=o.querySelector('#feedback-close');heading=o.querySelector('#feedback-title');
advance(560);assert.equal(heading.textContent,'CRITICAL HIT');
assert(!played.slice(victoryStart).some(x=>x?.includes('victory-')));
advance(5000);assert.equal(done,beforeVictoryDone);
next.onclick();assert(!played.slice(victoryStart).some(x=>x?.includes('victory-')));
advance(110);assert.equal(heading.textContent,'ENCOUNTER WON');assert.equal(played.slice(victoryStart).filter(x=>x?.endsWith('victory-elite-v9.mp3')).length,1);
advance(10000);assert.equal(heading.textContent,'ENCOUNTER WON');assert.equal(done,beforeVictoryDone);assert.equal(played.slice(victoryStart).filter(x=>x?.endsWith('victory-elite-v9.mp3')).length,1);
next.onclick();assert.equal(done,beforeVictoryDone+1);
console.log('PASS v0.9: no victory-music spoiler, actual manual win window triggers one elite cue and stays open until Continue');
