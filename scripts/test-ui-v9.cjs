'use strict';
// Exercise the real scene and equipment renderers without loading a browser
// or writing to a persistent expedition. Order assertions check DOM order.
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../dist');
const element={addEventListener(){},querySelector(){return null}};
const document={...element,body:element};
const context=vm.createContext({console,Math,Date,JSON,document,window:{addEventListener(){}},localStorage:{getItem(){return null},setItem(){}},Audio:class{constructor(src){this.src=src}addEventListener(){}pause(){}play(){return Promise.resolve()}},setTimeout,clearTimeout,setInterval,clearInterval,matchMedia:()=>({matches:false})});
for(const name of ['content.js','world-expansion.js','room-expansion.js','loot-expansion.js','engine.js'])vm.runInContext(fs.readFileSync(path.join(root,name),'utf8'),context);
let source=fs.readFileSync(path.join(root,'ui.js'),'utf8').replace('  render({top:true});\n})();','  globalThis.UI_TEST={engine,center,gearList,itemInfoHTML,actionCard,acquisitionHTML};\n})();');
vm.runInContext(source,context);const UI=context.UI_TEST,C=context.SPIRE_CONTENT,E=UI.engine;
assert(UI);
E.newRun({name:'Narrative tester',race:'Human',class:'Fighter',background:Object.keys(C.backgrounds)[0],base:[15,14,13,12,10,8]});
E.enterDev();
const esc=value=>String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const before=(html,a,b)=>{assert(html.indexOf(a)>=0,`Missing ${a}`);assert(html.indexOf(b)>=0,`Missing ${b}`);assert(html.indexOf(a)<html.indexOf(b),`Expected ${a} before ${b}`);};
for(const kind of ['route','combat','elite','boss','event','forge','rest','merchant','treasure','reward']){
  const view=E.devJump(kind==='boss'?12:8,kind),html=UI.center(view);
  assert(view.story,'Expected story on '+kind);
  assert.equal((html.match(/class="scene-narrative"/g)||[]).length,1);
  before(html,'class="scene-heading"','class="scene-narrative"');
  before(html,esc(view.story),'class="scene-art-board');
  before(html,esc(view.story),'id="room-actions"');
  assert.equal(html.split(esc(view.story)).length-1,1,'Narrative should appear exactly once: '+kind);
  if(view.phase==='combat'){
    before(html,esc(view.story),'NEXT ENEMY ACTION');
    before(html,'NEXT ENEMY ACTION','id="room-actions"');
  }
}
// Terminal narrative is visible before art and the run summary, not beneath it.
E.abandon();const terminal=E.getView(),terminalHTML=UI.center(terminal);
before(terminalHTML,esc(terminal.story),'class="scene-art-board');
before(terminalHTML,esc(terminal.story),'class="expedition-summary');

// Include exact data, signed comparisons (including lower-is-better costs),
// rank visibility and action labels instead of accidentally treating upgrades as replacements.
const weapon={id:'test-weapon',kind:'weapon',slot:'weapon',name:'Test Blade +4',rarity:'Rare',desc:'A tempered weapon.',enhancementRank:4,enhancement:true,stats:[{label:'Attack roll',value:'d20 +10'},{label:'Attack damage',value:'1d8 +14'},{label:'Forge rank',value:'+4'}],compare:[{label:'Currently equipped',value:'Test Blade +3'},{label:'Hit bonus change',value:'+1',tone:'gain'},{label:'Damage bonus change',value:'-1',tone:'loss'},{label:'Technique cost change',value:'−1',tone:'gain'},{label:'Forge rank',value:'+1',tone:'gain'},{label:'Unchanged',value:'+0'}]};
const card=UI.actionCard({id:'reward-enhance-weapon',label:'Temper weapon · Test Blade +4',description:weapon.desc,tag:'Enhancement · Weapon',item:weapon});
assert(card.includes('enhancement-choice')&&card.includes('Enhancement preview'));
assert(card.includes('Enhance to +4')&&card.includes('Enhancement rank 4'));
assert(card.includes('compare-gain">+1')&&card.includes('compare-loss">-1')&&card.includes('compare-gain">−1')&&card.includes('compare-neutral">+0'));
assert(card.includes('d20 +10')&&card.includes('1d8 +14'));
const forge=UI.actionCard({id:'event-0',label:'Temper weapon',description:weapon.desc,tag:'Forge · 20 Gold',item:weapon});
assert(forge.includes('Enhance to +4 · 20 Gold'));
const disabled=UI.actionCard({id:'event-0',label:'Temper weapon',description:weapon.desc,tag:'Forge · 20 Gold',item:weapon,disabled:true});
assert(disabled.includes('Unavailable · 20 Gold')&&disabled.includes('disabled'));
const inspect=UI.itemInfoHTML(weapon);
assert(inspect.includes('Enhancement rank 4')&&inspect.includes('Forge rank')&&inspect.includes('1d8 +14'));
const gear=UI.gearList({class:'Fighter',equipment:{}},{weapon});
assert(gear.includes('enhanced-gear')&&gear.includes('Enhancement rank 4')&&gear.includes('d20 +10')&&gear.includes('1d8 +14'));
const acquired=UI.acquisitionHTML([weapon]);
assert(acquired.includes('enhanced-acquisition')&&acquired.includes('Enhanced')&&acquired.includes('Enhancement rank 4')&&acquired.includes('d20 +10'));

// Integrate the actual reward/forge payloads. The selected offer and acquired
// item must show the same rank and actual rows, not a nominal replacement ID.
const reward=E.devJump(12,'reward');
const enhancement=reward.options.find(o=>o.item?.enhancement);
assert(enhancement,'Elite rewards offer a real forge enhancement');
const slot=enhancement.item.slot,rank=enhancement.item.enhancementRank;
assert(UI.center(reward).includes('Enhance to +'+rank));
const applied=E.act(enhancement.id),earned=applied.result.acquired.find(i=>i.enhancement&&i.slot===slot);
assert(earned,'The acquisition records the enhancement');
assert.equal(earned.enhancementRank,rank);
for(const row of enhancement.item.stats)assert(earned.stats.some(s=>s.label===row.label&&s.value===row.value),'Same stat at acquisition: '+row.label);
assert(UI.acquisitionHTML([earned]).includes('Enhancement rank '+rank));
assert(UI.gearList(applied.run,applied.items).includes('Enhancement rank '+rank));
E.devJump(13,'forge');E.devSet({gold:9999,resolve:9});
const forgeView=E.getView(),nextUpgrade=forgeView.options.find(o=>o.item?.enhancement&&o.item.slot===slot);
assert(nextUpgrade,'A previous enhancement never removes the next forge offer');
assert.equal(nextUpgrade.item.enhancementRank,rank+1);
assert(UI.center(forgeView).includes('Enhance to +'+(rank+1)+' · '));
assert(UI.actionCard(nextUpgrade).includes('compare-gain'));
let armorUpgrade=forgeView.options.find(o=>o.item?.enhancement&&o.item.slot==='armor');
assert(armorUpgrade.item.stats.some(row=>row.label==='Attack damage reduction'&&Number(row.value)>=0));
if(armorUpgrade.item.enhancementRank===1){
  E.act(armorUpgrade.id);E.devJump(14,'forge');E.devSet({gold:9999,resolve:9});
  armorUpgrade=E.getView().options.find(o=>o.item?.enhancement&&o.item.slot==='armor');
}
assert(armorUpgrade.item.enhancementRank>=2&&armorUpgrade.item.stats.some(row=>row.label==='Attack damage reduction'&&Number(row.value)>0));
assert(UI.actionCard(armorUpgrade).includes('Attack damage reduction'));
console.log('PASS v0.9 narrative first in 10 room types and terminal scene; actual reward enhancement, repeatable forge, accurate rank/damage, signed comparison and acquisition presentation');
