'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),dist=path.join(root,'dist');
const code=n=>fs.readFileSync(path.join(dist,n),'utf8');
const context=vm.createContext({console,Math,Date,JSON,structuredClone});
vm.runInContext(code('content.js'),context,{filename:'content.js'});
vm.runInContext(code('engine.js'),context,{filename:'engine.js'});
const C=context.SPIRE_CONTENT,E=context.SpireEngine;
const clone=o=>JSON.parse(JSON.stringify(o));
class Storage {
 constructor(){this.data=new Map()}
 getItem(k){return this.data.get(k)??null}
 setItem(k,v){this.data.set(k,String(v))}
 removeItem(k){this.data.delete(k)}
 snapshot(){return JSON.stringify([...this.data.entries()].sort())}
}
const hunter={name:'QA Hunter',race:'Human',class:'Fighter',background:Object.keys(C.backgrounds)[0],base:[15,14,13,12,10,8],abilityMethod:'array'};
let passed=0,failed=0;
function test(label,f){try{f();passed++;console.log('PASS  '+label)}catch(e){failed++;console.error('FAIL  '+label+' — '+e.message)}}
function fresh(extra={}){const store=new Storage(),e=new E(store);e.newRun({...hunter,...extra});return {e,store}}
function action(e,predicate){const v=e.getView(),op=v.options.find(o=>!o.disabled&&predicate(o));assert(op,'no matching action in '+v.phase+': '+v.options.map(x=>x.id+' '+x.label).join(', '));e.act(op.id);return e.getView()}
test('Content includes all promised core build choices and original dungeon pools',()=>{
 assert.equal(Object.keys(C.races).length,16);assert.equal(Object.keys(C.classes).length,8);
 assert(Object.keys(C.relics).length>=14);assert(Object.keys(C.equipment).length>=4);
 assert(Object.keys(C.pets).length>=5);assert(Object.keys(C.companions).length>=4);
 assert(C.events.length>=8);assert(Object.values(C.enemies).filter(x=>x.kind==='normal').length>=6);
 assert(Object.values(C.enemies).filter(x=>x.kind==='elite').length>=3);
 assert(C.enemies.gravewarden?.kind==='boss'&&C.enemies.sovereign?.kind==='boss');
 for(const r of Object.values(C.races))assert.equal(r.bonus.length,6)
});
test('Every content artwork reference exists; portraits/monsters/rooms are actual images',()=>{
 const assets=new Set(['art/spire.webp']);
 function collect(x){if(!x||typeof x!=='object')return;for(const [k,v] of Object.entries(x)){if(k==='art'&&typeof v==='string')assets.add(v);else collect(v)}}
 collect(C);for(const a of assets){assert(fs.existsSync(path.join(dist,a)),'missing '+a);assert(fs.statSync(path.join(dist,a)).size>100,'empty '+a)}
 assert(assets.size>=20,'insufficient referenced art');
});
test('Both standalone and GitHub Pages entry points resolve all scripts/styles in order',()=>{
 const h=code('index.html'),r=fs.readFileSync(path.join(root,'index.html'),'utf8');
 assert(r.includes('<base href="./dist/">'));for(const source of [h,r]){const paths=[...source.matchAll(/(?:src|href)="([^"]+\?v=\d+)"/g)].map(m=>m[1].split('?')[0]);assert.deepEqual(paths,['style.css','content.js','engine.js','ui.js']);for(const f of paths)assert(fs.existsSync(path.join(dist,f)),f)}
 for(const f of ['music/explore.mp3','music/combat.mp3','sfx/select.mp3','sfx/roll.mp3','sfx/success.mp3','sfx/failure.mp3','fonts/nightwatch-pixel.woff'])assert(fs.statSync(path.join(dist,f)).size>100)
});
test('All sixteen races and eight classes can start a valid expedition',()=>{
 for(const race of Object.keys(C.races))for(const cls of Object.keys(C.classes)){const {e}=fresh({race,class:cls});assert(e.run.hp>0);assert(e.run.maxHP>=e.run.hp);assert.equal(e.run.stats.length,6);assert.equal(e.getView().phase,'route')}
});
test('View is read-only, options are legal, save loads in a new engine',()=>{
 const {e,store}=fresh();const snap=JSON.stringify(e.run),a=clone(e.getView()),b=clone(e.getView());assert.deepEqual(a,b);assert.equal(JSON.stringify(e.run),snap);e.act('no-such-option');assert.equal(JSON.stringify(e.run),snap);e.save();const restored=new E(store);assert.equal(restored.run.name,hunter.name);assert.equal(restored.run.floor,0);assert(restored.getView().options.length>=2)
});
test('Developer sandbox cannot alter normal saved run/meta',()=>{
 const {e,store}=fresh();e.save();const old=store.snapshot(),oldRun=JSON.stringify(e.run),oldMeta=JSON.stringify(e.meta);e.enterDev();assert(e.devMode);e.devSet({gold:999,resolve:0,potions:8});e.devGiveRelic(Object.keys(C.relics)[0]);e.devJump(3,'combat');e.devRoll(20);e.save();assert.equal(store.snapshot(),old);e.exitDev();assert(!e.devMode);assert.equal(JSON.stringify(e.run),oldRun);assert.equal(JSON.stringify(e.meta),oldMeta);assert.equal(store.snapshot(),old)
});
test('Seeded routes are stable across saves but vary between expeditions',()=>{
 const previews=new Set();
 for(let seed=1;seed<=30;seed++){
  const {e,store}=fresh({seed});e.act(e.getView().options.find(o=>o.id.startsWith('door-')&&o.label.toLowerCase().includes('treasure'))?.id||e.run.doors.find(d=>d.kind==='treasure').id);
  action(e,o=>o.id==='reward-supplies');const doors=clone(e.run.doors);assert.deepEqual(clone(new E(store).run.doors),doors);
  previews.add(doors.map(d=>d.kind+':'+d.label).join('|'));
 }
 assert(previews.size>=5,'routes did not vary');
});
test('Forced nat 1 and nat 20 report actual dice and damage',()=>{
 const {e}=fresh({startingRelic:'ember-charm'});e.enterDev();e.devJump(1,'combat');let hp=e.run.combat.hp;
 e.devRoll(1);let v=action(e,o=>o.id==='attack');assert.equal(v.result.roll,1);assert.equal(v.result.tone,'failure');assert.equal(e.run.combat.hp,hp);
 e.devRefill();e.devRoll(20);v=action(e,o=>o.id==='attack');assert.equal(v.result.roll,20);assert(['critical','victory'].includes(v.result.tone));assert(!e.run.combat||e.run.combat.hp<hp);assert.equal(v.result.total,v.result.roll+v.result.modifier);
});
test('Every room type can be tested on every floor without losing the normal save',()=>{
 const {e,store}=fresh();const original=store.snapshot();e.enterDev();
 for(let floor=1;floor<=10;floor++)for(const kind of ['combat','elite','boss','event','merchant','rest','treasure']){
  const view=e.devJump(floor,kind);assert.equal(e.run.floor,floor);assert(view.options.some(o=>!o.disabled),floor+' '+kind+' no legal choices');assert.equal(store.snapshot(),original);
 }
 e.exitDev();assert.equal(store.snapshot(),original);
});
test('A complete sandbox climb reaches both milestone bosses and the final victory',()=>{
 const {e,store}=fresh({seed:1984});const snapshot=store.snapshot();e.enterDev();const bosses=new Set(),floors=new Set();
 for(let n=0;n<300;n++){
  const v=e.getView();floors.add(e.run.floor);
  if(v.phase==='victory')break;
  assert.notEqual(v.phase,'defeat');
  if(v.phase==='route'){action(e,o=>o.id.startsWith('door-'))}
  else if(v.phase==='combat'){if(e.run.combat.kind==='boss')bosses.add(e.run.combat.id);e.devRefill();e.devRoll(20);action(e,o=>o.id==='special'||o.id==='attack')}
  else if(v.phase==='reward'||v.phase==='treasure')action(e,o=>o.id.startsWith('reward-relic-')||o.id==='reward-supplies');
  else if(v.phase==='event'){e.devRoll('pass');action(e,o=>o.id.startsWith('event-'))}
  else if(v.phase==='merchant'||v.phase==='rest')action(e,o=>o.id==='continue');
  else assert.fail('Unexpected phase '+v.phase);
 }
 assert.equal(e.run.phase,'victory');assert.deepEqual([...bosses],['gravewarden','sovereign']);assert.equal(floors.size,11);assert.equal(store.snapshot(),snapshot);
 e.exitDev();assert.equal(e.run.floor,0);
});
test('A real expedition defeat persists meta once; unlocks aren’t changed by a reload',()=>{
 const {e,store}=fresh({seed:24});const old=e.meta.runs;e.abandon();assert.equal(e.run.phase,'defeat');assert.equal(e.meta.runs,old+1);const snapshot=store.snapshot();
 e.abandon();e.save();assert.equal(store.snapshot(),snapshot);const restore=new E(store);assert.equal(restore.meta.runs,old+1);assert.equal(restore.run.phase,'defeat');
});
console.log('\n'+passed+' passed, '+failed+' failed');process.exitCode=failed?1:0;
