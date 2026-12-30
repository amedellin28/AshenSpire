'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),vm=require('node:vm');
const dist=path.resolve(__dirname,'../dist'),ctx=vm.createContext({console,Math,Date,JSON,structuredClone});
for(const f of ['content.js','world-expansion.js','room-expansion.js','loot-expansion.js','engine.js'])vm.runInContext(fs.readFileSync(path.join(dist,f),'utf8'),ctx,{filename:f});
const C=ctx.SPIRE_CONTENT,E=ctx.SpireEngine,copy=x=>JSON.parse(JSON.stringify(x)),key='ashen-spire-test-run-v1';
class Storage{constructor(){this.s=new Map()}getItem(k){return this.s.get(k)||null}setItem(k,v){this.s.set(k,String(v))}}
function fresh(seed=19){const store=new Storage(),e=new E(store);e.newRun({seed,name:'Variety QA',race:'Human',class:'Fighter',background:'Delver',base:[16,14,15,12,10,8]});return {e,store}}
let tests=0;function test(name,fn){fn();tests++;console.log('PASS '+name)}
const artHashes=new Set();
test('15 guardians, 20 new creatures including 10 alternate guardians, and 16 original NPC scenes',()=>{
  const enemies=Object.entries(C.enemies).filter(([,e])=>/enemy-v10-/.test(e.art)),events=C.events.filter(e=>e.id.startsWith('v10-'));
  assert.equal(enemies.length,20);assert.equal(events.length,16);assert.equal(enemies.filter(([,e])=>e.kind==='boss').length,10);
  const allBosses=C.acts.flatMap(a=>a.bossPool);assert.equal(new Set(allBosses).size,15);
  for(const a of C.acts){assert.equal(a.bossPool.length,3);for(const id of a.bossPool){const e=C.enemies[id];assert.equal(e.kind,'boss');assert.equal(e.minFloor,a.end);assert(e.tactics.length>=4);}}
  for(const obj of [...enemies.map(([,x])=>x),...events]){const b=fs.readFileSync(path.join(dist,obj.art));assert(b.length>10000);assert.equal(b.subarray(8,12).toString(),'WEBP');artHashes.add(crypto.createHash('sha256').update(b).digest('hex'));}
  assert.equal(artHashes.size,36);assert.equal(new Set(events.map(e=>e.npc.name)).size,16);
});
test('Seeded boss pools are independently varied, persistent, and have no preview/actual discrepancy',()=>{
  const seen=C.acts.map(()=>new Set()),lineups=new Set();
  for(let seed=0;seed<180;seed++){
    const {e,store}=fresh(seed),plan=copy(e.run.gateBosses);lineups.add(JSON.stringify(plan));
    C.acts.forEach((a,i)=>{const id=plan[a.end];assert(a.bossPool.includes(id));seen[i].add(id);assert.equal(e._enemy('boss',a.end),id);});
    assert.deepEqual(copy(new E(store).run.gateBosses),plan);assert.deepEqual(copy(fresh(seed).e.run.gateBosses),plan);
    if(seed<15){e.enterDev();for(const a of C.acts){e.devJump(a.end,'route');const d=e.run.doors[0],id=plan[a.end];assert.equal(d.enemy,id);assert.equal(e.run.doors.length,1);const preview=copy(d.enemyPreview);e.act(d.id);assert.equal(e.run.combat.id,id);assert.equal(e.run.combat.maxHP,preview.hp);assert.equal(e.run.combat.ac,preview.ac);}}
  }
  assert(seen.every(x=>x.size===3));assert(lineups.size>90);console.log('      '+lineups.size+' distinct boss lineups across 180 seeds');
});
test('Migrated 60-floor saves retain revealed and defeated guardians while legacy campaigns retain canonical gates',()=>{
  const {e,store}=fresh(7);const r=copy(e.run);
  delete r.gateBosses;delete r.recentEncounterOffers;r.floor=23;r.path=[{floor:12,kind:'boss',enemy:'gravewarden',label:'The Gravewarden'}];r.defeatedBosses=['gravewarden'];r.doors=[{floor:24,kind:'boss',enemy:'astral-architect',id:'door-24-0',label:C.enemies['astral-architect'].name}];store.setItem(key,JSON.stringify(r));
  const loaded=new E(store);assert.equal(loaded.run.gateBosses[12],'gravewarden');assert.equal(loaded.run.gateBosses[24],'astral-architect');assert.equal(loaded.run.rng,r.rng);assert.deepEqual(copy(loaded.run.doors),r.doors);
  for(const max of [10,15,36]){loaded.run.maxFloor=max;assert.equal(loaded._enemy('boss',max),'sovereign');for(let i=1;i<=max;i++)assert(!C.enemies[loaded._enemy('combat',i)].expandedOnly);}
});
test('Every new regional NPC scene can be visited, every choice resolves and checks have both outcomes',()=>{
  const scenes=C.events.filter(e=>e.id.startsWith('v10-'));let visits=0;
  for(const e of scenes) for(let i=0;i<e.options.length;i++)for(const force of e.options[i].stat?['pass','fail']:['pass']){
    const {e:g}=fresh(93);g.enterDev();g.devJump(e.minFloor,e.roomKind,e.id);assert.equal(g.run.eventId,e.id);assert.equal(g.getView().art,e.art);g.devSet({gold:1000,potions:20,hp:g.run.maxHP,resolve:g.run.maxResolve,corruption:20});
    const option=g.getView().options.find(o=>o.id==='event-'+i);assert(option&&!option.disabled,e.id+' option '+i);
    g.devRoll(force);const result=g.act(option.id).result;assert(result.story&&result.title);if(e.options[i].stat)assert.equal(result.passed,force==='pass');visits++;
  }
  console.log('      '+visits+' paths exercised');
});
test('New room and monster content appears naturally and recent repeated offers are avoided when alternatives exist',()=>{
  const {e}=fresh(66);const monsters=new Set(),scenes=new Set(),cross=new Set();
  for(let seed=0;seed<100;seed++){e.newRun({seed,name:'Scan',race:'Human',class:'Fighter',background:'Delver'});for(let floor=1;floor<=60;floor++){
    e.run.floor=floor-1;e.run.pendingPerks=0;e.run.pendingFeats=[];e._route();const doors=e.run.doors;
    for(const d of doors){if(d.eventId)scenes.add(d.eventId);if(d.enemy)monsters.add(d.enemy);}
    if(doors.length===3&&doors.every(d=>['combat','elite'].includes(d.kind)))cross.add(floor%12);
    const first=doors.find(d=>d.eventId)||doors[0];if(first)e.run.path.push({floor,kind:first.kind,enemy:first.enemy,eventId:first.eventId,label:first.label});
  }}
  assert(C.events.filter(x=>x.id.startsWith('v10-')).every(x=>scenes.has(x.id)));assert(Object.keys(C.enemies).filter(id=>/enemy-v10-/.test(C.enemies[id].art)).every(id=>monsters.has(id)));assert(cross.size>=5);
  e.newRun({seed:4});const pool=['boneguard','cavern-mite','ash-rat-pack'];e.run.path=[{floor:3,enemy:'boneguard'}];e.run.recentEncounterOffers=[{floor:4,id:'cavern-mite'}];assert.deepEqual(copy(e._freshEncounter(pool,'enemy',5)),['ash-rat-pack']);
});
const keys=['ward','rally','mend','weaken','expose','poison','summon'];
function setup(){const {e,store}=fresh(123);e.enterDev();e.devJump(24,'boss','vial-empress');e.devRefill();return {e,store,b:e.run.combat}}
function force(e,key){let b=e.run.combat;b.intentKey=key;b.intentProfile={...b.intentProfile,key};return e._enemyTurn(false)}
test('Each special intent is a real non-roll effect and buffs/debuffs expire correctly',()=>{
  for(const k of keys){const {e,b}=setup();b.hp=Math.floor(b.maxHP*.7);const before={hp:b.hp,ac:b.ac,hit:e._attackBonus(),damage:e._dmgBonus(),heroAC:e._heroAC()};b.intentKey=k;b.intentProfile={...b.intentProfile,key:k};
    const state=JSON.stringify(e.run),v=e.getView();assert.equal(v.intent.key,k);assert(v.intent.title&&v.intent.summary);assert.equal(JSON.stringify(e.run),state);
    const a=e._enemyTurn(false);assert(a.roll===undefined);assert(['buff','debuff','summon'].includes(a.tone));
    if(k==='ward')assert.equal(b.ac,before.ac+2);
    if(k==='rally'){assert(e._tacticActive('rally'));assert(b.intentProfile.attack>=b.attack+2||b.intentProfile.key==='mend');}
    if(k==='mend')assert.equal(b.hp,before.hp+a.healed);
    if(k==='weaken'){assert.equal(e._attackBonus(),before.hit-2);assert.equal(e._dmgBonus(),before.damage-2);}
    if(k==='expose')assert.equal(e._heroAC(),before.heroAC-2);
    if(k==='poison'){assert(e._tacticActive('poison'));const hp=e.run.hp;e._die=()=>1;const hit=force(e,'strike');assert(hit.secondaryDamage.some(x=>x.name==='Poison'));assert.equal(e.run.hp,hp-(2+1));}
    if(k==='summon')assert(b.add?.hp>0&&a.summonName===b.add.name);
    if(['ward','rally','weaken','expose','poison'].includes(k)){b.turn+=3;e._intent();assert(!e._tacticActive(k));if(k==='ward')assert.equal(b.ac,before.ac);if(k==='weaken')assert.equal(e._attackBonus(),before.hit);if(k==='expose')assert.equal(e._heroAC(),before.heroAC);}
  }
});
test('Guard shortens curses; an active reinforcement attacks on later turns, is targetable and can be killed',()=>{
  const {e,b}=setup();b.intentKey='weaken';b.intentProfile={...b.intentProfile,key:'weaken'};e._enemyTurn(true);assert.equal(e.getView().enemyConditions.find(x=>x.key==='weaken').rounds,1);
  const a=force(e,'summon');assert(!a.secondaryDamage?.some(x=>x.name===b.add.name));const name=b.add.name,hp=e.run.hp;
  e._die=()=>1;const attack=force(e,'strike');assert(attack.secondaryDamage.some(x=>x.name===name));assert(e.run.hp<hp);b.add.hp=1;
  assert(e.getView().options.some(o=>o.id==='strike-add'&&!o.disabled));e.devRoll(20);const v=e.act('strike-add');assert.equal(v.result.playerAction.title,'REINFORCEMENT DEFEATED');assert.equal(b.add,null);assert(!v.result.enemyAction?.secondaryDamage?.some(x=>x.name===name));assert(!v.options.some(o=>o.id==='strike-add'));
});
test('Tactical combat state and advertised intents persist through real save/reload',()=>{
  const {e,store}=fresh(44);e.run.floor=11;e._route();e.act(e.run.doors[0].id);force(e,'ward');force(e,'summon');const snapshot=copy(e.run.combat);e.save();const loaded=new E(store);assert.deepEqual(copy(loaded.run.combat),snapshot);assert.deepEqual(copy(loaded.getView().intent),copy(e.getView().intent));assert(loaded.getView().options.some(o=>o.id==='strike-add'));
});
console.log(tests+' v0.10 variety/tactics regression groups passed.');
