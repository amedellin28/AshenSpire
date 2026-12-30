'use strict';
// Expanded ascent: deterministic structural, saved-campaign and complete-playthrough coverage.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const dist=path.resolve(__dirname,'../dist'),ctx=vm.createContext({console,Math,Date,JSON,structuredClone});
for(const f of ['content.js','world-expansion.js','room-expansion.js','loot-expansion.js','engine.js'])vm.runInContext(fs.readFileSync(path.join(dist,f),'utf8'),ctx,{filename:f});
const C=ctx.SPIRE_CONTENT,E=ctx.SpireEngine,copy=o=>JSON.parse(JSON.stringify(o)),runKey='ashen-spire-test-run-v1',metaKey='ashen-spire-test-meta-v1';
class Storage {constructor(){this.data=new Map()} getItem(k){return this.data.get(k)??null} setItem(k,v){this.data.set(k,String(v))} snapshot(){return JSON.stringify([...this.data.entries()].sort())}}
const gates=[12,24,36,48,60],bossIds=C.acts.map(a=>a.boss);
function fresh(seed=9765){const store=new Storage(),e=new E(store);e.newRun({name:'QA Pathfinder',race:'Human',class:'Fighter',background:'Delver',base:[15,14,13,12,10,8],seed});return {e,store}}
function action(e,id){const op=e.getView().options.find(o=>o.id===id&&!o.disabled);assert(op,'unavailable '+id+' at '+e.run.phase+' on floor '+e.run.floor);return e.act(id)}
function winCombat(e){
  let n=0;
  while(e.run.phase==='combat'&&n++<100){e.devRefill();e.devRoll(20);action(e,e.getView().options.some(o=>o.id==='special'&&!o.disabled)?'special':'attack')}
  assert.notEqual(e.run.phase,'combat','combat did not end');
}
let count=0;
function test(name,f){f();count++;console.log('PASS '+name)}
test('60 unique floor names, artwork and five contiguous acts',()=>{
  assert.equal(C.floors.length,60);assert.equal(C.acts.length,5);
  assert.equal(new Set(C.floors.map(f=>f.name)).size,60);
  for(let i=0;i<5;i++){assert.equal(C.acts[i].start,12*i+1);assert.equal(C.acts[i].end,gates[i]);assert.equal(C.enemies[bossIds[i]].kind,'boss')}
  const images=[...C.floors.slice(36).map(f=>f.art),...Object.values(C.enemies).filter(f=>f.expandedOnly).map(f=>f.art)];
  assert.equal(images.length,60);assert.equal(new Set(images).size,60);
  const hashes=new Set(images.map(p=>{const data=fs.readFileSync(path.join(dist,p));assert(data.length>1000,p);assert.equal(data.toString('ascii',8,12),'WEBP');return crypto.createHash('sha256').update(data).digest('hex')}));
  assert.equal(hashes.size,60,'new maps/enemies must use distinct art');
});
test('Two original late-act encounter pools obey depth and every boss escalates',()=>{
  const {e}=fresh(),foes=Object.entries(C.enemies).filter(([,f])=>f.expandedOnly);
  assert.equal(foes.length,36);
  const seen=new Set();
  for(let floor=37;floor<=59;floor++){
    if(gates.includes(floor))continue;
    for(const kind of ['combat','elite'])for(let n=0;n<32;n++){
      const id=e._enemy(kind,floor),f=C.enemies[id];
      assert(f.expandedOnly&&floor>=f.minFloor&&floor<=f.maxFloor,'incorrect pool at '+floor+' '+id);
      assert.equal(f.kind,kind==='combat'?'normal':'elite');
      const p=e._enemyStats(id,floor);assert(p.hp>0&&p.ac>0&&p.attack>0&&p.die>0);
      seen.add(id);
    }
  }
  assert.equal(seen.size,18);
  const bosses=gates.map((floor,i)=>e._enemyStats(bossIds[i],floor));for(let i=1;i<5;i++){assert(bosses[i].hp>bosses[i-1].hp);assert(bosses[i].ac>=bosses[i-1].ac);assert(bosses[i].attack>=bosses[i-1].attack)}
  e.run.difficulty='ascendant';for(let i=0;i<5;i++){const q=e._enemyStats(bossIds[i],gates[i]);assert.equal(q.hp,Math.ceil(bosses[i].hp*1.2));assert.equal(q.ac,bosses[i].ac+1);assert.equal(q.attack,bosses[i].attack+1)}
});
test('New bosses have correct named intent predictions and enraged patterns',()=>{
  const {e}=fresh();e.enterDev();
  for(const floor of [48,60]){
    const id=bossIds[gates.indexOf(floor)];e.devJump(floor,'boss',id);const b=e.run.combat,foe=C.enemies[id];
    assert.equal(b.id,id);
    for(const enraged of [false,true]){
      b.hp=enraged?Math.floor(b.maxHP*.4):b.maxHP;
      for(let turn=1;turn<=5;turn++){
        b.turn=turn;e._intent();
        const intent=e.getView().intent;
        if(foe.intentNames[intent.key])assert(intent.title.includes(foe.intentNames[intent.key]),intent.title);else assert(intent.title);
        assert.equal(intent.enraged,enraged);assert(intent.summary&&intent.guardText&&intent.targetText);
        if(intent.key==='dread'){assert(intent.resolveDrain>0&&intent.corruptionGain>0);assert(intent.guardPrediction.resolveLoss<=intent.prediction.resolveLoss)}
        else if(['strike','heavy'].includes(intent.key)){assert(intent.damageMax>=intent.damageMin&&intent.guardDamageMax<=intent.damageMax);}else assert(intent.summary);
      }
    }
  }
});
test('Imported 10/15-floor fixtures retain finale; existing 36-floor save remains unchanged',()=>{
  for(const [file,len] of [['legacy-v03.json',10],['legacy-v04.json',15],[null,36]]){
    const {store}=fresh();
    let r,m;
    if(file){const fixture=JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures',file),'utf8'));r=fixture.run;m=fixture.meta}
    else{const e=new E(store);e.run.maxFloor=36;e.run.floor=35;e.run.level=12;e._route();r=copy(e.run);m=copy(e.meta)}
    store.setItem(runKey,JSON.stringify(r));store.setItem(metaKey,JSON.stringify(m));
    const e=new E(store);assert(e.run);assert.equal(e.run.maxFloor,len);
    assert.deepEqual(copy(e._milestones()),len===10?[5,10]:len===15?[5,10,15]:[12,24,36]);
    for(let floor=1;floor<len;floor++)for(const kind of ['combat','elite'])assert(!C.enemies[e._enemy(kind,floor)].expandedOnly);
    assert.equal(e._enemy('boss',len),'sovereign');
    for(const [id,p] of Object.entries(C.relics))if(p.expandedOnly)assert.equal(e._eligibleItem(p),false,id);
    assert(!e._perkOptions().some(o=>o.id==='perk-executioner'));
    const saved=store.snapshot();e.enterDev();e.devJump(len,'boss');assert.equal(e.run.combat.id,'sovereign');winCombat(e);assert.equal(e.run.phase,'victory');e.exitDev();
    assert.equal(e.run.maxFloor,len);assert.equal(store.snapshot(),saved);
    e.enterDev();e.devJump(60,'boss','hollow-emperor');assert.equal(e.run.maxFloor,60);assert.equal(e.run.combat.id,'hollow-emperor');e.exitDev();assert.equal(e.run.maxFloor,len);assert.equal(store.snapshot(),saved);
  }
});
test('Long-campaign guardian preparation is stronger without altering original 36-floor tuning',()=>{
  const {e}=fresh();
  const expectedOld=[{hp:98,ac:16,attack:9,die:8},{hp:184,ac:18,attack:12,die:10},{hp:295,ac:20,attack:15,die:10}];
  const expanded=gates.slice(0,3).map((f,i)=>copy(e._enemyStats(bossIds[i],f)));
  e.run.maxFloor=36;
  const original=gates.slice(0,3).map((f,i)=>copy(e._enemyStats(bossIds[i],f)));
  assert.deepEqual(original,expectedOld);
  assert.deepEqual(expanded.map(x=>x.hp),[87,174,315]);
  e.enterDev();e.devJump(11,'rest');e.devSet({hp:1,potions:0});let max=e.run.maxHP;
  assert(e.getView().options.find(o=>o.id==='rest-heal').description.includes('28%'));
  action(e,'rest-heal');assert.equal(e.run.hp,1+Math.ceil(max*.28));assert.equal(e.run.potions,0);
  e.run.maxFloor=60;e.devJump(11,'rest');e.devSet({hp:1,potions:0});max=e.run.maxHP;
  assert(e.getView().options.find(o=>o.id==='rest-heal').description.includes('38%'));
  action(e,'rest-heal');assert.equal(e.run.hp,1+Math.ceil(max*.38));assert.equal(e.run.potions,1);
});
test('Expanded class identity boosts match their numeric effects, with old rules intact',()=>{
  const {e}=fresh();e.enterDev();
  for(const cls of ['Ranger','Cleric','Bard','Rogue']){
    e.newRun({name:cls,race:'Human',class:cls,background:'Delver',seed:488});
    e.devJump(11,'combat');const s=e.run.combat.classState;
    if(cls==='Ranger'){
      const before=e._classProfile('attack').damage;s.mark=true;assert.equal(e._classProfile('attack').damage-before,6);
      assert(e.getView().classCombat.status[0].description.includes('+6 damage'));e.run.maxFloor=36;
      assert.equal(e._classProfile('attack').damage-before,4);
    }else if(cls==='Bard'){
      const before=e._classProfile('attack').damage;s.anthem=true;assert.equal(e._classProfile('attack').damage-before,3);
      assert(e.getView().classCombat.status[0].description.includes('+3 damage'));e.run.maxFloor=36;
      assert.equal(e._classProfile('attack').damage-before,1);
    }else if(cls==='Cleric'){
      assert.equal(e._clericHitHeal(),6);const heal=e._cureAmount();e.run.maxFloor=36;
      assert.equal(e._clericHitHeal(),4);assert(heal>e._cureAmount());
    }else{
      s.exposed=true;e.devRoll(1);const result=action(e,'signature').result;
      assert.equal(result.playerAction.roll,1);assert(result.playerAction.story.includes('evade retaliation'));
    }
    e.run.maxFloor=60;
  }
});
test('New mastery options unlock by level and are unavailable on old campaigns',()=>{
  const {e}=fresh();
  for(const level of [3,11,12,16]){e.run.level=level;const opts=e._perkOptions();assert.equal(opts.filter(o=>['perk-executioner','perk-bond','perk-purification','perk-medicine'].includes(o.id)).length,level>=12?4:0)}
  const old=e._draughtBonus();e.run.pendingPerks=1;e._route();action(e,'perk-medicine');assert.equal(e._draughtBonus(),old+3);
  e.run.maxFloor=36;assert(!e._perkOptions().some(o=>o.id==='perk-medicine'));
});
test('Play all 60 floors from beginning through all five bosses in real route sequence',()=>{
  const {e,store}=fresh(82297),snapshot=store.snapshot();e.enterDev();
  let visits=0,previous=0,steps=0;
  while(!['defeat','victory'].includes(e.run.phase)&&steps++<2500){
    const v=e.getView(),r=e.run,opts=v.options.filter(o=>!o.disabled);assert(opts.length,'no legal choices at floor '+r.floor+' '+v.phase);
    let id;
    e.devRefill();e.devSet({gold:999,potions:5});
    if(v.phase==='route'){
      const d=r.doors.find(d=>d.kind==='boss')||r.doors.find(d=>d.kind==='combat')||r.doors[0];
      assert(d);assert.equal(d.floor,previous+1);assert.equal(v.campaign.act,Math.ceil(d.floor/12));assert.equal(v.campaign.endFloor,gates[v.campaign.act-1]);
      if(gates.includes(d.floor)){assert.equal(r.doors.length,1);assert.equal(d.enemy,r.gateBosses[d.floor])}
      id=d.id;previous=d.floor;visits++;
    }else if(v.phase==='combat'){winCombat(e);assert.notEqual(e.run.phase,'defeat');if(gates.includes(r.floor)&&r.floor!==60)assert.equal(e.run.phase,'reward');continue}
    else if(v.phase==='merchant')id='continue';
    else if(v.phase==='levelup')id=opts.find(o=>o.id==='perk-precision')?.id||opts[0].id;
    else if(v.phase==='event'){e.devRoll('pass');id=opts.find(o=>o.id==='event-0')?.id||opts[0].id}
    else if(v.phase==='reward'||v.phase==='treasure')id=opts.find(o=>o.item?.kind==='weapon')?.id||opts.find(o=>o.item?.kind==='relic')?.id||opts[0].id;
    else id=opts[0].id;
    action(e,id);
  }
  assert.equal(e.run.phase,'victory');assert.equal(visits,60);assert.equal(e.run.path.length,60);assert.deepEqual(copy(e.run.defeatedBosses),gates.map(f=>e.run.gateBosses[f]));assert.equal(e.run.level,16);
  // The sandbox completion is never written to normal progression.
  assert.equal(store.snapshot(),snapshot);e.exitDev();assert.equal(e.run.floor,0);assert.equal(store.snapshot(),snapshot);
});
test('Live 36/48 milestones keep climbing; 60-floor finale grants progression only once',()=>{
  const {e,store}=fresh();
  for(const floor of [36,48,60]){
    e.run.floor=floor-1;e._route();assert.equal(e.run.phase,'route');
    const d=e.run.doors[0];assert.equal(d.kind,'boss');action(e,d.id);e.run.combat.hp=1;e._die=n=>n;
    action(e,'attack');assert.equal(e.run.phase,floor===60?'victory':'reward');
    if(floor!==60){assert.equal(e.meta.wins,0);assert(!e.run.finalized);while(e.run.phase!=='route'){action(e,e.getView().options.find(o=>!o.disabled).id)}}
  }
  assert.equal(e.meta.wins,1);assert.equal(e.meta.campaignWins,1);assert(e.meta.ascendantUnlocked);assert.equal(e.meta.bestFloor,60);assert(e.run.finalized);
  const reloaded=new E(store);assert.equal(reloaded.run.phase,'victory');assert.equal(reloaded.meta.wins,1);assert.equal(reloaded.meta.essence,e.meta.essence);
});
console.log(count+' expanded world tests passed.');
