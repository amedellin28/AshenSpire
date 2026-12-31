'use strict';
// Verify mobile navigation and help UI against the real engine and renderer.
// Responsive geometry is also checked in browser QA at compact and typical phone widths.
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../dist');
const mount={innerHTML:'',querySelector(){return null},querySelectorAll(){return []},addEventListener(){}};
const document={body:mount,querySelector(sel){return sel==='#app'?mount:null},querySelectorAll(){return []},addEventListener(){}};
const window={scrollY:0,scrollTo(){},addEventListener(){}};
const storage={getItem(key){return key.includes('audio')?'{"music":false,"sfx":false}':null},setItem(){}};
const context=vm.createContext({console,Math,Date,JSON,document,window,localStorage:storage,Audio:class{constructor(src){this.src=src}addEventListener(){}pause(){}play(){return Promise.resolve()}},setTimeout,clearTimeout,setInterval,clearInterval,requestAnimationFrame:f=>f(),matchMedia:()=>({matches:true})});
for(const name of ['content.js','world-expansion.js','room-expansion.js','loot-expansion.js','engine.js'])vm.runInContext(fs.readFileSync(path.join(root,name),'utf8'),context);
const source=fs.readFileSync(path.join(root,'ui.js'),'utf8').replace('  render({top:true});\n})();','  globalThis.UI_TEST={engine,gameScreen,handle,tooltip,dialogHTML,mobileNavigation};\n})();');
vm.runInContext(source,context);const UI=context.UI_TEST,C=context.SPIRE_CONTENT,E=UI.engine;
E.newRun({name:'Mobile QA',race:'Human',class:'Cleric',background:Object.keys(C.backgrounds)[0],base:[15,14,13,12,10,8]});
const initial=JSON.stringify(E.run),meta=JSON.stringify(E.meta);
UI.handle('continue');
assert(mount.innerHTML.includes('data-mobile-pane="encounter"'));
for(const pane of ['character','expedition','encounter']){
  UI.handle('mobile-pane:'+pane);
  assert(mount.innerHTML.includes('data-mobile-pane="'+pane+'"'));
  assert.match(mount.innerHTML,new RegExp('data-ui="mobile-pane:'+pane+'" aria-pressed="true"'));
  for(const cls of ['character-column','main-column','expedition-column'])assert(mount.innerHTML.includes('class="'+cls+'"'));
}
assert.equal(JSON.stringify(E.run),initial);assert.equal(JSON.stringify(E.meta),meta);
UI.handle('mobile-controls');assert(mount.innerHTML.includes('mobile-controls-open'));assert(mount.innerHTML.includes('aria-expanded="true" aria-controls="run-controls"'));
UI.handle('mobile-controls');assert(!mount.innerHTML.includes('mobile-controls-open'));assert(mount.innerHTML.includes('aria-expanded="false" aria-controls="run-controls"'));
const help=UI.tooltip('Resolve','Mental stamina & magical power.');
assert(help.includes('data-ui="help"'));assert(help.includes('data-help-detail="Mental stamina &amp; magical power."'));assert.equal((help.match(/role="tooltip"/g)||[]).length,1);assert(!help.includes(' title='));
UI.handle('help',{dataset:{helpLabel:'Resolve',helpDetail:'Mental stamina & magical power.'}});
assert(mount.innerHTML.includes('role="dialog"'));assert(mount.innerHTML.includes('class="help-explanation">Mental stamina &amp; magical power.'));assert(mount.innerHTML.includes('data-ui="close"'));
UI.handle('close');assert(!mount.innerHTML.includes('class="help-explanation"'));assert.equal(JSON.stringify(E.run),initial);
const css=fs.readFileSync(path.join(root,'style.css'),'utf8'),mobile=css.slice(css.indexOf('/* v0.11'));
assert(mobile.includes('@media(max-width:760px)'));
assert.match(mobile,/\.mobile-nav,\.inspect-close\{display:none\}/);
assert.match(mobile,/\.door-grid,\.combat \.action-list[^\{]*\{display:grid;grid-template-columns:minmax\(0,1fr\)/);
assert(mobile.includes('env(safe-area-inset-bottom,0px)'));assert(mobile.includes('100dvh'));
assert(mobile.includes('.feedback-controls{position:sticky'));
assert(mobile.includes('.item-inspector.pinned .inspect-close{display:block'));
console.log('PASS Mobile view navigation, compact controls, tap-to-read help, layout safeguards, and save preservation');
