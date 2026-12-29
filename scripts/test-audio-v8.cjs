'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'../dist');
let clock=0,tid=0;const timers=new Map();
function advance(ms){const end=clock+ms;while(true){const entry=[...timers.entries()].filter(([,t])=>t.when<=end).sort((a,b)=>a[1].when-b[1].when)[0];if(!entry)break;const [id,t]=entry;clock=t.when;t.when+=t.interval;t.fn();}clock=end;}
class AudioMock{
 constructor(src){this.src=src||'';this.paused=true;this.volume=1;this.currentTime=0;this.duration=96;this.error=null;this.listeners={};this.playCount=0;}
 addEventListener(name,fn){(this.listeners[name]??=[]).push(fn);}
 dispatch(name){for(const fn of this.listeners[name]||[])fn();}
 play(){this.paused=false;this.playCount++;return Promise.resolve();}
 pause(){this.paused=true;}load(){this.error=null;}
}
const saved=new Map();
const fakeElement={addEventListener(){},querySelector(){return fakeElement;},style:{setProperty(){}}};
const context=vm.createContext({console,Math,Date,JSON,Audio:AudioMock,document:{body:fakeElement,addEventListener(){},querySelector(){return fakeElement;}},window:{addEventListener(){}},localStorage:{getItem(k){return saved.get(k)||null;},setItem(k,v){saved.set(k,v);}},setInterval:(fn,interval)=>{let id=++tid;timers.set(id,{fn,interval,when:clock+interval});return id;},clearInterval:id=>timers.delete(id),setTimeout,clearTimeout});
for(const name of ['content.js','world-expansion.js','room-expansion.js','loot-expansion.js','engine.js'])vm.runInContext(fs.readFileSync(path.join(root,name),'utf8'),context);
const source=fs.readFileSync(path.join(root,'ui.js'),'utf8').replace('  render({top:true});\n})();','  globalThis.AUDIO_TEST={tracks,musicContext,startMusic,updateMusic,engine,volumeControls,setAudioVolume,startVictoryMusic,victoryKind,victoryFiles,victoryAudio,effects,sfx,enable:()=>{audioStarted=true;},screen:s=>{screen=s;},toggle:x=>{audioPref.music=x;updateMusic();},state:()=>({musicTrack,musicIndex,activeDeck,musicTransition,musicDecks,musicDuck,victoryPlaying})};\n})();');
vm.runInContext(source,context);
const A=context.AUDIO_TEST;assert(A);
const allMusicFiles=new Set(Object.values(A.tracks).flatMap(t=>[...t.files,t.fallback]));
for(const f of allMusicFiles){assert(fs.statSync(path.join(root,'music',f)).size>100000,'missing music: '+f);}
const newFiles=[...allMusicFiles].filter(x=>x.endsWith('-v8.mp3'));
assert.equal(newFiles.length,13);assert.equal(new Set(newFiles.map(f=>crypto.createHash('sha256').update(fs.readFileSync(path.join(root,'music',f))).digest('hex'))).size,13);
for(const file of newFiles){const b=fs.readFileSync(path.join(root,'music',file));assert(b.subarray(0,3).toString()==='ID3'||(b[0]===255&&(b[1]&224)===224));assert(b.length>=950000,'80kbps asset should last at least 95s');}
const room=kind=>({phase:'event',room:{kind},floor:6,maxFloor:60});const combat=(kind,id)=>({phase:'combat',combat:{kind,id},floor:11,maxFloor:60});
assert.equal(A.musicContext('game',{phase:'rest'}),'sanctuary');
assert.equal(A.musicContext('game',{phase:'merchant'}),'merchant');
assert.equal(A.musicContext('game',room('camp')),'sanctuary');assert.equal(A.musicContext('game',room('alchemy')),'merchant');assert.equal(A.musicContext('game',room('library')),'mystery');
assert.equal(A.musicContext('game',{phase:'treasure'}),'treasure');assert.equal(A.musicContext('game',{phase:'reward'}),'treasure');
assert.equal(A.musicContext('game',combat('normal','ash-hound')),'battle');assert.equal(A.musicContext('game',combat('normal','iron-wraith')),'arcane');assert.equal(A.musicContext('game',combat('elite','astral-colossus')),'elite');
for(const [id,expected] of Object.entries({'gravewarden':'boss','astral-architect':'architect','sovereign':'sovereign','salt-leviathan':'leviathan','hollow-emperor':'emperor'}))assert.equal(A.musicContext('game',combat('boss',id)),expected);
const flush=()=>new Promise(resolve=>setImmediate(resolve));
const deck=()=>A.state().musicDecks[A.state().activeDeck].audio;
const other=()=>A.state().musicDecks[1-A.state().activeDeck].audio;
(async()=>{
 A.enable();A.updateMusic();await flush();advance(1800);
 assert.equal(A.state().musicTrack,'approach');assert(deck().src.endsWith('exploration-v8.mp3'));assert(!deck().paused);assert.equal(deck().volume,.55);assert(other().paused);assert(other().src.endsWith('spire-approach.mp3'));
 const original=deck();const started=original.playCount;A.updateMusic();assert.equal(original.playCount,started,'redraw must not restart the soundtrack');
 original.currentTime=92;original.dispatch('timeupdate');await flush();assert(A.state().musicTransition);assert.equal(A.state().musicIndex,1);assert(!original.paused);assert(!deck().paused);advance(2000);assert(original.volume>0&&deck().volume>0);advance(2000);assert(original.paused);assert.equal(deck().volume,.55);assert(deck().src.endsWith('spire-approach.mp3'));
 A.startMusic('sanctuary');await flush();advance(900);assert(A.state().musicTransition&&!other().paused&&!deck().paused);assert(deck().src.endsWith('sanctuary-v8.mp3'));
 A.startMusic('arcane');await flush();advance(1800);assert.equal(A.state().musicTrack,'arcane');assert(other().paused);assert(!deck().paused);
 A.startMusic('elite');await flush();advance(500);A.toggle(false);assert(!A.state().musicTransition);assert(A.state().musicDecks.every(d=>d.audio.paused));advance(6000);assert(A.state().musicDecks.every(d=>d.audio.paused),'muting must cancel every crossfade');
 A.toggle(true);await flush();advance(1800);assert(!deck().paused);assert.equal(A.state().musicTrack,'approach');
 A.startMusic('boss');await flush();advance(1800);deck().error={code:4};deck().dispatch('error');await flush();assert(deck().src.endsWith('spire-boss.mp3'));
 const stingers=Object.values(A.victoryFiles);assert.equal(stingers.length,4);
 assert.equal(new Set(stingers.map(f=>crypto.createHash('sha256').update(fs.readFileSync(path.join(root,'music',f))).digest('hex'))).size,4);
 for(const f of stingers){const b=fs.readFileSync(path.join(root,'music',f));assert(b.length>40000);assert(b.subarray(0,3).toString()==='ID3'||(b[0]===255&&(b[1]&224)===224));}
 assert.equal(A.victoryKind({victoryKind:'elite'},{title:'ENCOUNTER WON'}),'elite');
 assert.equal(A.victoryKind({victoryKind:'boss'},{title:'MILESTONE BOSS DEFEATED'}),'boss');
 assert.equal(A.victoryKind({victoryKind:'boss'},{title:'SPIRE CONQUERED'}),'summit');
 A.startMusic('battle');await flush();advance(1800);
 A.setAudioVolume('volume',23);assert.equal(deck().volume,.23);
 A.setAudioVolume('sfxVolume',31);assert.equal(A.effects.success.volume,.62*.31);assert.equal(deck().volume,.23);
 assert(A.volumeControls().includes('23%')&&A.volumeControls().includes('31%'));
 const pref=[...saved.values()].map(x=>JSON.parse(x)).find(x=>x.sfxVolume===.31);assert.equal(pref.volume,.23);
 A.startMusic('elite');await flush();advance(850);A.setAudioVolume('volume',35);
 assert(Math.abs(Math.hypot(deck().volume,other().volume)-.35)<1e-8);
 advance(1000);assert.equal(deck().volume,.35);
 assert(A.startVictoryMusic('elite'));advance(210);assert(A.state().victoryPlaying);assert(A.victoryAudio.src.endsWith('victory-elite-v9.mp3'));
 assert(Math.abs(deck().volume-.35*.13)<1e-8);assert.equal(A.victoryAudio.volume,.35);
 A.setAudioVolume('volume',18);assert.equal(A.victoryAudio.volume,.18);assert(Math.abs(deck().volume-.18*.13)<1e-8);
 A.victoryAudio.dispatch('ended');await flush();advance(1800);assert(!A.state().victoryPlaying);assert.equal(deck().volume,.18);assert(A.victoryAudio.paused);
 assert(A.startVictoryMusic('summit'));A.toggle(false);assert(!A.state().victoryPlaying);assert(A.victoryAudio.paused);assert(A.state().musicDecks.every(d=>d.audio.paused));assert(!A.startVictoryMusic('normal'));
 A.toggle(true);await flush();advance(1800);A.setAudioVolume('volume',0);assert(!A.startVictoryMusic('normal'));A.setAudioVolume('sfxVolume',0);assert(Object.values(A.effects).every(a=>a.paused));assert.equal(deck().volume,0);
 console.log('PASS 4 distinct victory stingers, context choice, soundtrack ducking + restoration, independent persisted sliders, live crossfade adjustments, mute/zero behavior');
 console.log('PASS 13 original long tracks, room and enemy-family selection, five guardian playlists, smooth 4s loop and 1.8s context blends, no restarts, rapid changes, mute, fallback');
})().catch(e=>{console.error(e);process.exitCode=1});
