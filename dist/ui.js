"use strict";
(function () {
  const C=globalThis.SPIRE_CONTENT;
  const testBuild=globalThis.SPIRE_TEST_BUILD!==false;
  const audioKey=testBuild?'ashen-spire-test-audio-v1':'ashen-spire-audio-v1';
  const engine=new globalThis.SpireEngine();
  const mount=document.querySelector('#app')||document.querySelector('main')||document.body;
  const statKeys=C.stats||['STR','DEX','CON','INT','WIS','CHA'];
  const statLabels=C.labels||['Strength','Dexterity','Constitution','Intelligence','Wisdom','Charisma'];
  const $=(selector,scope=document)=>scope.querySelector(selector);
  const esc=(value)=>String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
  const number=(val,fallback=0)=>Number.isFinite(Number(val))?Number(val):fallback;
  const bonus=(v)=>Math.floor((Number(v)-10)/2);
  const signed=(v)=>v>=0?'+'+v:String(v);
  const entries=(obj)=>Object.entries(obj||{});
  const first=(obj)=>Object.keys(obj||{})[0]||'';
  const art=(src,alt='',cls='')=>src?'<img class="'+esc(cls)+'" src="'+esc(src)+'" alt="'+esc(alt)+'" decoding="async">':'';
  const icon=(type,alt='')=>art('art/icons/'+type+'.webp',alt,'pixel-icon');
  // The combination is stable across character creation, combat and run saves.
  // Only known playable identities are accepted; old or malformed saves get the neutral shield.
  const portraitSlug=value=>String(value||'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
  function portraitPath(race,klass){
    return C.races?.[race]&&C.classes?.[klass]?'art/portraits/'+portraitSlug(klass)+'/'+portraitSlug(race)+'.webp':'art/icons/shield.webp';
  }
  function portraitAlt(race,klass,name=''){
    const identity=[race,klass].filter(Boolean).join(' ')||'Adventurer';
    return name?name+' — '+identity+' portrait':identity+' portrait';
  }
  function playerPortrait(race,klass,name='',cls='player-portrait'){
    return '<img class="'+esc(cls)+'" src="'+esc(portraitPath(race,klass))+'" alt="'+esc(portraitAlt(race,klass,name))+'" decoding="async" data-fallback="art/icons/shield.webp">';
  }
  function portraitButton(race,klass,name='',cls='character-avatar',role='player-portrait'){
    const title=portraitAlt(race,klass,name);
    return '<button type="button" class="'+esc(cls)+' player-portrait-button" data-ui="view-art" data-art-role="'+esc(role)+'" data-art-title="'+esc(title)+'" title="'+esc('Enlarge '+title)+'" aria-label="'+esc('Enlarge '+title)+'">'+playerPortrait(race,klass,name)+'</button>';
  }

  const btn=(action,label,cls='',attrs='')=>'<button type="button" class="'+esc(cls)+'" data-ui="'+esc(action)+'" '+attrs+'>'+label+'</button>';
  const option=(id,label,selected=false)=>'<option value="'+esc(id)+'"'+(selected?' selected':'')+'>'+esc(label)+'</option>';
  const RARITY=['common','uncommon','rare','legendary','cursed'];
  const rarityClass=(value)=>RARITY.includes(String(value).toLowerCase())?String(value).toLowerCase():'common';
  const titleFor=(id,collection)=>collection?.[id]?.name||id||'None';
  const activeRun=()=>engine.run&&!['victory','defeat'].includes(engine.run.phase);
  const baseArray=[15,14,13,12,10,8], pointCost={8:0,9:1,10:2,11:3,12:4,13:5,14:7,15:9};
  const defaultRelics=()=>entries(C.relics).filter(([_,r])=>r.starter).map(([id])=>id);
  const eligibleRelics=()=>[...new Set([...defaultRelics(),...(engine.meta?.unlockedRelics||[])])].filter(id=>C.relics?.[id]);
  const starterRelics=(cls)=>eligibleRelics().filter(id=>{const r=C.relics[id];return !(r.classOnly||r.class)||(r.classOnly||r.class)===cls;});
  // A 10-floor save remains its original expedition. New climbs use the full tower.
  const CAMPAIGN_MAX=C.floors?.length||60;
  const legacyFloorNames=['Gatehouse','Flooded Catacombs','Fungal Cistern','Iron Forge','Guardian Ossuary','Gilded Archive','Shattered Observatory','Ember Furnace','Void Stair','Sovereign Throne'];
  const extendedFloorNames=[...legacyFloorNames.slice(0,9),'Astral Crucible','Pale Gardens','Hollow Cathedral','Mirror Vault','Ashen Causeway','Sovereign Throne'];
  const fallbackActs=[{name:'The Buried Bastion',start:1,end:5,boss:'gravewarden'},{name:'The Gilded Mechanism',start:6,end:10,boss:'astral-architect'},{name:'The Hollow Crown',start:11,end:15,boss:'sovereign'}];
  function maxFloorOf(run){const n=number(run?.maxFloor,CAMPAIGN_MAX);return [10,15,36,CAMPAIGN_MAX].includes(n)?n:CAMPAIGN_MAX}
  function actsFor(run){
    const max=maxFloorOf(run),acts=max>=36?(C.acts||[]).filter(a=>a.end<=max):(C.legacyActs||fallbackActs);
    return max===10?[acts[0],{...acts[1],name:'The Upper Spire',boss:'sovereign'}]:acts;
  }
  function guardianLabel(run,act){
    if(maxFloorOf(run)!==CAMPAIGN_MAX||!act.bossPool)return C.enemies?.[act.boss]?.name||act.boss;
    const revealed=run?.path?.find(p=>p.floor===act.end&&p.enemy)?.enemy||run?.doors?.find(p=>p.floor===act.end&&p.kind==='boss')?.enemy;
    return revealed?(C.enemies?.[revealed]?.name||revealed):act.bossPool.length+' possible guardians';
  }
  function floorSpec(run,floor){
    const n=clamp(number(floor,1),1,maxFloorOf(run)),legacy=maxFloorOf(run)===10,idx=legacy&&n===10?14:n-1;
    const data=(maxFloorOf(run)>=36?C.floors:C.legacyFloors)?.[idx]||{};
    const baseArt=n===15||legacy&&n===10?'art/floor-10.webp':n===10?'art/floor-10-new.webp':'art/floor-'+String(n).padStart(2,'0')+'.webp';
    return {name:data.name||(legacy?legacyFloorNames[n-1]:extendedFloorNames[n-1])||('Floor '+n),desc:(maxFloorOf(run)===CAMPAIGN_MAX&&n%12===0?'The chamber seals the path onward. One of the realm’s guardians awaits beyond this gate.':maxFloorOf(run)>36?data.expandedDesc||data.desc:data.desc)||'',art:data.art||baseArt};
  }
  function campaignAct(run,floor){return actsFor(run).find(a=>floor>=a.start&&floor<=a.end)||actsFor(run)[0]}
  const perkIcons={precision:'weapon',power:'weapon',fortitude:'potion',armor:'shield',focus:'lantern',mastery:'experience'};
  const featIcons={tough:'shield','mental-reserve':'lantern','skill-expert':'journal',lucky:'relic','defensive-duelist':'weapon','field-medic':'potion','tactical-adept':'experience','inspiring-leader':'pack',ability:'experience'};
  function difficultyName(id){return id==='ascendant'?'Ascendant':'Standard'}

  let screen='title', liveView=null, step=0, dialog='', previousDevScreen='title', busy=false, renderToken=0, artViewer=null, helpViewer=null, mobilePane='encounter', mobileControlsOpen=false;
  const newDraft=()=>({name:'',race:first(C.races),class:first(C.classes),background:first(C.backgrounds),abilityMethod:'array',difficulty:'normal',starter:starterRelics(first(C.classes))[0]||'',arrayOrder:[...baseArray],manual:[12,12,12,12,12,12],buy:[8,8,8,8,8,8],rolls:[null,null,null,null,null,null],rollOrder:[]});
  let draft=newDraft();
  let labSpeed=1,labLast='',labReturn='title',atlasReturn='title',atlasTab='regions',atlasAct=0,atlasQuery='';
  const smallScreen=()=>typeof matchMedia==='function'&&matchMedia('(max-width: 760px)').matches;
  const itemSpecs=new Map();let hoverItem=null,itemPopover=null,itemPinned=false;
  // Audio stays independent of the engine and begins only on a real interaction.
  let audioPref={music:true,sfx:true,volume:.55,sfxVolume:1};
  try{audioPref={...audioPref,...JSON.parse(localStorage.getItem(audioKey)||'{}')}}catch{}
  audioPref.volume=clamp(number(audioPref.volume,.55),0,1);audioPref.sfxVolume=clamp(number(audioPref.sfxVolume,1),0,1);
  const effects={select:new Audio('sfx/select.mp3'),roll:new Audio('sfx/roll.mp3'),success:new Audio('sfx/success.mp3'),failure:new Audio('sfx/failure.mp3'),enemyHit:new Audio('sfx/enemy-hit.mp3'),enemyMiss:new Audio('sfx/enemy-miss.mp3'),enemyDread:new Audio('sfx/enemy-dread.mp3')};
  const attackCues=['sword','blunt','bow','dagger','fire','arcane','radiant','shadow','nature','thunder','heal','enemy'];
  for(const cue of attackCues){effects['attack-'+cue]=new Audio('sfx/attack-'+cue+'.mp3');effects['attack-'+cue].preload='none';}
  const effectFallback={enemyHit:'sfx/failure.mp3',enemyMiss:'sfx/select.mp3',enemyDread:'sfx/failure.mp3',...Object.fromEntries(attackCues.map(cue=>['attack-'+cue,cue==='enemy'?'sfx/enemy-hit.mp3':'sfx/success.mp3']))};
  // A weapon/spell cue belongs to the outcome reveal, not the pending roll.
  const actionCue=(cue,fallback)=>attackCues.includes(cue)?'attack-'+cue:fallback;
  const spellCues=['fire','arcane','radiant','shadow','nature','thunder'];
  for(const [name,path] of Object.entries(effectFallback))effects[name].addEventListener('error',()=>{if(!effects[name].src.endsWith('/'+path)){effects[name].src=path;effects[name].load();}});
  // Context playlists rotate instead of repeating a single short cue. The two
  // independent audio decks overlap both room transitions and playlist seams.
  const tracks={
    approach:{files:['exploration-v8.mp3','spire-approach.mp3'],title:'The Approach',fallback:'explore.mp3'},
    depths:{files:['spire-depths.mp3','exploration-v8.mp3'],title:'The Depths',fallback:'explore.mp3'},
    hollow:{files:['hollow-crown.mp3','upper-realms-v8.mp3'],title:'The Hollow Crown',fallback:'spire-depths.mp3'},
    drowned:{files:['drowned-reliquary.mp3','upper-realms-v8.mp3'],title:'The Drowned Reliquary',fallback:'spire-depths.mp3'},
    starless:{files:['upper-realms-v8.mp3','starless-citadel.mp3'],title:'The Starless Citadel',fallback:'hollow-crown.mp3'},
    sanctuary:{files:['sanctuary-v8.mp3','explore.mp3'],title:'Sanctuary',fallback:'explore.mp3'},
    merchant:{files:['merchant-v8.mp3'],title:'The Wandering Merchant',fallback:'explore.mp3'},
    mystery:{files:['mystery-v8.mp3','upper-realms-v8.mp3'],title:'Secrets of the Spire',fallback:'spire-depths.mp3'},
    treasure:{files:['treasure-v8.mp3'],title:'Relics of Wonder',fallback:'explore.mp3'},
    battle:{files:['battle-beasts-v8.mp3','spire-battle.mp3'],title:'Steel and Ash',fallback:'combat.mp3'},
    arcane:{files:['battle-arcane-v8.mp3','spire-battle.mp3'],title:'Arcane Threat',fallback:'combat.mp3'},
    elite:{files:['elite-v8.mp3','spire-battle.mp3'],title:'Elite Adversary',fallback:'combat.mp3'},
    boss:{files:['boss-v8.mp3','spire-boss.mp3'],title:'Guardian at the Gate',fallback:'spire-boss.mp3'},
    architect:{files:['architect-v8.mp3','boss-v8.mp3','spire-boss.mp3'],title:'The Astral Architect',fallback:'spire-boss.mp3'},
    sovereign:{files:['sovereign-final.mp3','boss-v8.mp3'],title:'The Cinder Sovereign',fallback:'spire-boss.mp3'},
    leviathan:{files:['leviathan-v8.mp3','boss-v8.mp3','spire-boss.mp3'],title:'The Salt Leviathan',fallback:'spire-boss.mp3'},
    emperor:{files:['summit-v8.mp3','emperor-final.mp3','boss-v8.mp3'],title:'The Hollow Emperor',fallback:'sovereign-final.mp3'}
  };
  const arcaneFoes=new Set(['iron-wraith','sporeling','flame-adept','prism-sentinel','pale-thorn','mirror-harrier','ash-seraph','hollow-pilgrim','anchor-wraith','drowned-cantor','void-scrivener','eclipse-monk','null-weaver']);
  const bossTracks={'gravewarden':'boss','astral-architect':'architect','sovereign':'sovereign','salt-leviathan':'leviathan','hollow-emperor':'emperor'};
  let audioStarted=false,musicTrack='',musicIndex=0,activeDeck=-1,musicTransition=null,fadeTimer=null;
  const victoryFiles={normal:'victory-skirmish-v9.mp3',elite:'victory-elite-v9.mp3',boss:'victory-guardian-v9.mp3',summit:'victory-summit-v9.mp3'};
  const victoryAudio=new Audio();victoryAudio.preload='none';victoryAudio.loop=false;
  let victoryPlaying=false,musicDuck=1,duckTimer=null,victoryToken=0;
  const musicDecks=[new Audio(),new Audio()].map(audio=>({audio,file:'',fallbackCount:0}));
  for(const deck of musicDecks){deck.audio.loop=false;deck.audio.preload='none';deck.audio.volume=0;}
  const saveAudio=()=>{try{localStorage.setItem(audioKey,JSON.stringify(audioPref))}catch{}};
  const effectVolume=name=>(name==='enemyHit'||name==='enemyDread' ? .76 : .62)*clamp(number(audioPref.sfxVolume,1),0,1);
  function sfx(name){if(!audioStarted||!audioPref.sfx||audioPref.sfxVolume<=0)return;const e=effects[name];if(!e)return;for(const a of Object.values(effects)){a.pause();try{a.currentTime=0}catch{}}e.volume=effectVolume(name);e.play().catch(()=>{});}
  function musicContext(currentScreen,r){
    if(currentScreen!=='game'||!r)return 'approach';
    if(r.phase==='combat'){
      if(r.combat?.kind==='boss')return bossTracks[r.combat.id]||['boss','architect','sovereign','leviathan','emperor'][clamp(Math.floor((number(r.floor,1)-1)/12),0,4)]||'boss';
      if(r.combat?.kind==='elite')return 'elite';
      return arcaneFoes.has(r.combat?.id)?'arcane':'battle';
    }
    if(r.phase==='rest'||r.phase==='event'&&['shrine','camp'].includes(r.room?.kind))return 'sanctuary';
    if(r.phase==='merchant'||r.phase==='event'&&['forge','alchemy'].includes(r.room?.kind))return 'merchant';
    if(r.phase==='reward'||r.phase==='treasure'||r.phase==='levelup'||r.phase==='victory')return 'treasure';
    if(r.phase==='event')return 'mystery';
    const floor=r.floor+(r.phase==='route'?1:0),act=campaignAct(r,floor),index=actsFor(r).findIndex(a=>a.start===act.start);
    return ['approach','depths','hollow','drowned','starless'][index]||'approach';
  }
  function selectTrack(){return musicContext(screen,engine.run);}
  const musicBase=()=>clamp(number(audioPref.volume,.55),0,1);
  const musicVolume=()=>musicBase()*musicDuck;
  const canPlayMusic=()=>audioStarted&&audioPref.music;
  function applyAudioLevels(){
    const t=musicTransition?.mix??1;
    musicDecks.forEach((d,i)=>{d.audio.volume=musicVolume()*(musicTransition?(i===musicTransition.to?Math.sin(t*Math.PI/2):i===musicTransition.from?Math.cos(t*Math.PI/2):0):(i===activeDeck?1:0));});
    victoryAudio.volume=musicBase();
    for(const [name,a] of Object.entries(effects))a.volume=effectVolume(name);
  }
  function rampDuck(target,ms=220){
    if(duckTimer!==null){clearInterval(duckTimer);duckTimer=null;}
    const from=musicDuck;if(!ms||from===target){musicDuck=target;applyAudioLevels();return;}
    let tick=0,steps=Math.ceil(ms/30);
    duckTimer=setInterval(()=>{musicDuck=from+(target-from)*Math.min(1,++tick/steps);applyAudioLevels();if(tick>=steps){clearInterval(duckTimer);duckTimer=null;}},30);
  }
  function stopVictoryMusic(restore=true){
    ++victoryToken;victoryPlaying=false;victoryAudio.pause();try{victoryAudio.currentTime=0}catch{}
    rampDuck(1,restore?500:0);
  }
  function victoryKind(context,result){
    if(result?.title==='SPIRE CONQUERED'||context?.victoryKind==='summit')return 'summit';
    if(result?.title==='MILESTONE BOSS DEFEATED'||context?.victoryKind==='boss')return 'boss';
    return context?.victoryKind==='elite'?'elite':'normal';
  }
  function startVictoryMusic(kind){
    if(!canPlayMusic()||musicBase()<=0)return false;
    stopVictoryMusic(false);const token=++victoryToken;victoryPlaying=true;
    victoryAudio.src='music/'+(victoryFiles[kind]||victoryFiles.normal);victoryAudio.volume=musicBase();rampDuck(.13,210);
    try{Promise.resolve(victoryAudio.play()).catch(()=>{if(token===victoryToken)stopVictoryMusic();});}catch{stopVictoryMusic();return false;}
    return true;
  }
  victoryAudio.addEventListener('ended',()=>{if(victoryPlaying){stopVictoryMusic();updateMusic();}});
  victoryAudio.addEventListener('error',()=>{if(victoryPlaying){stopVictoryMusic();updateMusic();}});
  function setAudioVolume(channel,value){
    if(!['volume','sfxVolume'].includes(channel))return;
    audioPref[channel]=clamp(number(value,0)/100,0,1);saveAudio();applyAudioLevels();
    if(channel==='sfxVolume'&&audioPref.sfxVolume===0)Object.values(effects).forEach(a=>a.pause());
  }
  function volumeControls(){
    const slider=(id,label,key,desc)=>'<label class="audio-volume-control" for="'+id+'"><span><strong>'+label+'</strong><output id="'+id+'-value" for="'+id+'">'+Math.round(audioPref[key]*100)+'%</output></span><input id="'+id+'" data-audio-volume="'+key+'" type="range" min="0" max="100" step="1" value="'+Math.round(audioPref[key]*100)+'" aria-label="'+label+'"><small>'+desc+'</small></label>';
    return '<div class="audio-volume-settings">'+slider('music-volume','Music volume','volume','Soundtrack and encounter victory music')+slider('sfx-volume','Sound effects volume','sfxVolume','Dice, attacks, spells and rewards')+'</div>';
  }
  function assignMusic(deck,file,preload='auto'){
    deck.audio.preload=preload;
    if(deck.file!==file||deck.audio.error){deck.file=file;deck.audio.src='music/'+file;deck.audio.load?.();}
    try{deck.audio.currentTime=0}catch{}
  }
  function prefetchMusic(){
    if(!canPlayMusic()||activeDeck<0||musicTransition)return;
    const spec=tracks[musicTrack],deck=musicDecks[1-activeDeck];
    deck.audio.pause();deck.audio.volume=0;
    assignMusic(deck,spec.files[(musicIndex+1)%spec.files.length]);
  }
  function settleMusic(prefetch=true){
    if(fadeTimer!==null){clearInterval(fadeTimer);fadeTimer=null;}
    musicTransition=null;
    musicDecks.forEach((d,i)=>{if(i!==activeDeck){d.audio.pause();d.audio.volume=0;}else d.audio.volume=musicVolume();});
    if(prefetch)prefetchMusic();
  }
  function playDeck(deck){try{return Promise.resolve(deck.audio.play());}catch(e){return Promise.reject(e);}}
  function musicError(deck){
    if(musicDecks[activeDeck]!==deck||!canPlayMusic())return;
    const spec=tracks[musicTrack];
    const fallback=deck.fallbackCount++===0?spec.fallback:spec.fallback==='combat.mp3'?'spire-battle.mp3':'explore.mp3';
    if(deck.fallbackCount>2||!fallback||deck.file===fallback){settleMusic(false);return;}
    settleMusic(false);assignMusic(deck,fallback);
    playDeck(deck).catch(()=>{if(deck.audio.error)musicError(deck);});
  }
  function startMusic(key,index=0,reason='context'){
    if(!canPlayMusic())return;
    if(musicTransition)settleMusic(false);
    const previous=activeDeck,old=previous>=0?musicDecks[previous]:null,spec=tracks[key],file=spec.files[index%spec.files.length];
    const next=previous<0?0:1-previous,deck=musicDecks[next];
    musicTrack=key;musicIndex=index%spec.files.length;activeDeck=next;
    deck.fallbackCount=0;assignMusic(deck,file);deck.audio.volume=0;
    const transition={from:previous,to:next,mix:0};musicTransition=transition;
    const fadeMs=reason==='loop'?4000:1800,steps=Math.ceil(fadeMs/50);
    playDeck(deck).then(()=>{
      if(musicTransition!==transition||!canPlayMusic())return;
      let tick=0;
      fadeTimer=setInterval(()=>{
        if(musicTransition!==transition||!canPlayMusic()){settleMusic(false);return;}
        const t=Math.min(1,++tick/steps);
        // Equal-power blend: no sudden loudness drop during the overlap.
        transition.mix=t;applyAudioLevels();
        if(t>=1)settleMusic();
      },50);
    }).catch(()=>{
      if(musicTransition!==transition)return;
      if(deck.audio.error)musicError(deck);
      else settleMusic(false);
    });
  }
  for(const deck of musicDecks){
    deck.audio.addEventListener('error',()=>musicError(deck));
    deck.audio.addEventListener('timeupdate',()=>{
      if(musicDecks[activeDeck]!==deck||musicTransition||!canPlayMusic()||victoryPlaying)return;
      const {duration,currentTime}=deck.audio;
      if(Number.isFinite(duration)&&duration>8&&duration-currentTime<=4.15&&currentTime>4)startMusic(musicTrack,musicIndex+1,'loop');
    });
    deck.audio.addEventListener('ended',()=>{
      if(musicDecks[activeDeck]===deck&&!musicTransition&&canPlayMusic()&&!victoryPlaying)startMusic(musicTrack,musicIndex+1,'loop');
    });
  }
  function updateMusic(){
    if(!canPlayMusic()){if(victoryPlaying||musicDuck!==1)stopVictoryMusic(false);settleMusic(false);for(const d of musicDecks)d.audio.pause();return;}
    const key=selectTrack();
    if(victoryPlaying&&key!=='treasure'&&key!==musicTrack)stopVictoryMusic(false);
    if(key!==musicTrack||activeDeck<0){startMusic(key);return;}
    const deck=musicDecks[activeDeck];
    if(!musicTransition){
      deck.audio.volume=musicVolume();
      if(deck.audio.paused&&!deck.audio.error)playDeck(deck).catch(()=>{});
    }
  }
  function wakeAudio(){if(!audioStarted){audioStarted=true;updateMusic()}}
  function settings(){return '<div class="audio-tools">'+btn('music',audioPref.music?'Music on':'Music off','utility '+(audioPref.music?'on':''),'aria-pressed="'+audioPref.music+'" title="'+esc('Soundtrack: '+tracks[selectTrack()].title)+'"')+btn('sfx',audioPref.sfx?'SFX on':'SFX off','utility '+(audioPref.sfx?'on':''),'aria-pressed="'+audioPref.sfx+'"')+btn('volume','Volume','utility','aria-label="Audio volume settings"')+'</div>';}
  function brand(){return '<div class="brand"><span class="brand-mark" aria-hidden="true">◆</span><span>ASHEN <b>SPIRE</b></span>'+(testBuild?'<span class="test-pill" title="Changes here are separate from the live game">TEST BUILD</span>':'')+'</div>';}
  function standardHeader(extra=''){return '<header class="site-header"><div class="header-inner">'+brand()+extra+'<nav class="header-actions" aria-label="Game controls">'+settings()+btn('dev','Dev tools','utility')+'</nav></div></header>';}
  function metaStats(meta=engine.meta||{}){return '<div class="meta-stats"><div><strong>'+number(meta.runs)+'</strong><span>Expeditions</span></div><div><strong>'+number(meta.wins)+'</strong><span>Victories</span></div><div><strong>'+number(meta.bestFloor)+'/'+CAMPAIGN_MAX+'</strong><span>Best floor</span></div><div><strong>'+number(meta.essence)+'</strong><span>Essence</span></div></div>';}
  function titleScreen(){
    const run=engine.run,meta=engine.meta||{};
    return '<div class="title-screen">'+standardHeader()+'<section class="title-hero">'+art('art/spire.webp','Ancient tower rising from a sea of ashes','title-backdrop')+'<div class="title-gradient"></div><div class="title-content"><div class="title-copy"><p class="kicker"><span></span> A DICE-DRIVEN ROGUELITE</p><h1>The Ashen<br><em>Spire</em></h1><p class="title-description">Sixty floors. Five guardians. Discover strange allies, ancient relics and impossible realms. No two ascents unfold alike.</p><div class="title-actions">'+btn('new','<span>Start expedition</span><span class="button-dot"></span>','primary large')+(run?btn('continue',activeRun()?'Continue expedition <small>Floor '+number(run.floor)+'/'+maxFloorOf(run)+' · '+esc(run.name)+'</small>':'View last expedition','secondary large'):'')+btn('chronicle','Chronicle & unlocks','text-button')+btn('atlas','Atlas & codex','secondary lab-entry')+btn('lab','Animation lab','secondary lab-entry')+'</div><div class="title-marks"><span>D20 COMBAT</span><span>5 ACTS</span><span>PERMADEATH</span></div></div></div></section><section class="title-footer"><div class="title-footer-text"><h2>Records in the ashes</h2><p>Every expedition adds to your legacy. Reach new milestones to unlock starting relics for future climbs.</p></div>'+metaStats(meta)+'</section>'+campaignPreview()+'</div>';
  }
  function campaignPreview(){const acts=actsFor(null);return '<section class="campaign-preview"><h2>Five realms to the summit</h2><div class="campaign-preview-grid">'+acts.map((act,i)=>{return '<article class="campaign-preview-card act-'+(i+1)+'">'+art(floorSpec(null,act.end).art,act.name,'campaign-preview-art')+'<div><small>ACT '+(i+1)+' · FLOORS '+act.start+'–'+act.end+'</small><h3>'+esc(act.name)+'</h3><p><span>Guardian:</span> '+esc(guardianLabel(null,act))+'</p></div></article>';}).join('')+'</div></section>';}
  function baseScores(){switch(draft.abilityMethod){case'manual':return draft.manual.slice();case'buy':return draft.buy.slice();case'roll':return draft.rollOrder.map(id=>draft.rolls[id]?.total??null).concat(Array(6).fill(null)).slice(0,6);default:return draft.arrayOrder.slice();}}
  function spent(){return draft.buy.reduce((sum,v)=>sum+(pointCost[v]??0),0)}
  function rollOne(i){const dice=Array.from({length:4},()=>1+Math.floor(Math.random()*6));const low=dice.indexOf(Math.min(...dice));draft.rolls[i]={dice,low,total:dice.reduce((a,b)=>a+b,0)-dice[low]};if(!draft.rollOrder.includes(i))draft.rollOrder.push(i);}
  function fillRolls(){for(let i=0;i<6;i++)if(!draft.rolls[i])rollOne(i);}
  function swap(arr,i,j){[arr[i],arr[j]]=[arr[j],arr[i]];}
  function validScores(){const base=baseScores();return base.length===6&&base.every(n=>Number.isInteger(n)&&n>=3&&n<=18)&&(draft.abilityMethod!=='buy'||spent()<=27);}
  function setError(text){const target=$('#creation-error');if(target){target.textContent=text;target.hidden=!text;target.setAttribute('role','alert')} }
  function stageTitle(){return '<div class="creation-steps" aria-label="Character creation progress">'+['Origin','Ability scores','Starting relic'].map((txt,i)=>'<span class="'+(i===step?'active':i<step?'done':'')+'"><i>'+((i<step)?'✓':i+1)+'</i>'+txt+'</span>').join('')+'</div>';}
  function selectedRace(){return C.races[draft.race]||{bonus:Array(6).fill(0),desc:''}}
  function selectedClass(){return C.classes[draft.class]||{}}
  function chStatValue(i){const r=baseScores()[i];return Number.isFinite(r)?r+number(selectedRace().bonus?.[i]):null;}
  const classDesc=(cl)=>[cl.desc,cl.ability].filter(Boolean).join(' ');
  function creationSummary(){
    const cl=selectedClass(),base=baseScores(),con=Number.isFinite(base[2])?bonus(base[2]+number(selectedRace().bonus?.[2])):0;
    return '<aside class="creation-summary panel"><div class="creation-preview">'+portraitButton(draft.race,draft.class,draft.name.trim(),'creation-portrait-button','creation-portrait')+'<div class="creation-preview-title"><span>EXPEDITIONER</span><h2>'+esc(draft.name.trim()||'Unnamed adventurer')+'</h2><p>'+esc(draft.race)+' · '+esc(draft.class)+'</p></div></div><div class="summary-block"><h3>Character profile</h3><div class="summary-row"><span>Armor class</span><strong>'+(number(cl.ac,10)+(['Ranger','Rogue','Wizard','Warlock','Bard'].includes(draft.class)?1:0))+'</strong></div><div class="summary-row"><span>Starting health</span><strong>'+Math.max(14,number(cl.hp)+3*con+(['Rogue','Wizard'].includes(draft.class)?3:0))+'</strong></div><div class="summary-row"><span>Weapon</span><strong>'+esc(cl.weapon||'')+'</strong></div><div class="summary-row"><span>Class ability</span><strong>'+esc(cl.skill||'')+'</strong></div><div class="summary-row"><span>Expedition</span><strong>'+difficultyName(draft.difficulty)+' · '+CAMPAIGN_MAX+' floors</strong></div><p class="muted small">'+esc(classDesc(cl))+'</p></div><div class="summary-block"><h3>Trained abilities</h3><div class="skill-tags">'+(C.backgrounds[draft.background]?.skills||[]).map(k=>'<span>'+esc(k)+' +2</span>').join('')+'</div></div><div class="summary-block"><h3>Ability scores</h3><div class="summary-stats">'+statKeys.map((k,i)=>'<div><span>'+esc(k)+'</span><strong>'+(chStatValue(i)??'—')+'</strong></div>').join('')+'</div></div></aside>';
  }
  function creationRoadmap(klass){
    const features=C.classFeatures?.[klass];if(!features)return '';
    const rows=Array.isArray(features)?features:Object.entries(features).map(([level,f])=>({...f,level:f.level||number(level)}));
    return rows.length?'<details class="creation-roadmap milestone-details"><summary>'+esc(klass)+' class milestones <span>Levels 5 / 9 / 13</span></summary><div class="milestone-list">'+milestoneRows(rows)+'</div><p class="small muted">Every class also chooses feats at levels 4, 8, 12 and 16.</p></details>':'';
  }
  function originStep(){const r=selectedRace(),cl=selectedClass(),bg=C.backgrounds[draft.background]||{};
    return '<div class="creation-card panel"><div class="section-heading"><div><p class="kicker">CHARACTER CREATION</p><h2>Choose your origin</h2></div></div><label class="field">Character name<input id="name-input" data-draft="name" value="'+esc(draft.name)+'" type="text" placeholder="Enter a name…" maxlength="32" autocomplete="off"></label><label class="field">Race<select data-draft="race">'+entries(C.races).map(([id])=>option(id,id,id===draft.race)).join('')+'</select></label><p class="choice-description">'+esc(r.desc)+'</p>'+traitHTML(r.trait)+'<div class="skill-tags">'+(r.bonus||[]).map((n,i)=>n?'<span>'+esc(statKeys[i])+' '+signed(n)+'</span>':'').join('')+'</div><h3 class="field-heading">Class</h3><div class="class-selector">'+entries(C.classes).map(([id,klass])=>btn('class:'+id,'<strong>'+esc(id)+'</strong><span>'+esc(klass.weapon||klass.stat)+'</span>','class-tile '+(id===draft.class?'selected':''),'aria-pressed="'+(id===draft.class)+'"')).join('')+'</div><div class="chosen-class">'+portraitButton(draft.race,draft.class,draft.name.trim(),'creation-inline-portrait','creation-inline-portrait')+'<div class="chosen-class-copy"><strong>'+esc(cl.skill||'')+'</strong><p>'+esc(classDesc(cl))+'</p>'+traitHTML(cl.signature)+' '+((cl.summon?.name)?'<span class="small muted">Summon: '+esc(cl.summon.name)+'</span>':'')+'</div></div>'+creationRoadmap(draft.class)+'<label class="field">Background<select data-draft="background">'+entries(C.backgrounds).map(([id])=>option(id,id,id===draft.background)).join('')+'</select></label><p class="choice-description">'+esc(bg.desc||'')+'</p><div class="skill-tags">'+(bg.skills||[]).map(k=>'<span>'+esc(k)+' trained</span>').join('')+'</div>'+creationNav('', 'Continue to ability scores')+'</div>';
  }
  const methods={roll:['Roll dice','Roll 4d6, drop the lowest die. Assign six results.'],manual:['Manual rolls','Enter six ability scores from your own dice.'],buy:['Point buy','Spend up to 27 points, with scores from 8 to 15.'],array:['Standard array','Assign the fixed scores 15, 14, 13, 12, 10, 8.']};
  function scoreControl(i){
    let value=baseScores()[i],method=draft.abilityMethod;
    if(method==='manual')return '<input data-manual="'+i+'" aria-label="'+esc(statLabels[i]+' base score')+'" type="number" min="3" max="18" value="'+esc(draft.manual[i]??'')+'">';
    if(method==='buy')return '<div class="point-control">'+btn('point:'+i+':-1','−','point-button','aria-label="Decrease '+esc(statLabels[i])+'"'+(value<=8?' disabled':''))+'<strong>'+value+'</strong>'+btn('point:'+i+':1','+','point-button','aria-label="Increase '+esc(statLabels[i])+'"'+(value>=15||spent()+(pointCost[value+1]-pointCost[value])>27?' disabled':''))+'</div>';
    if(method==='array')return '<select data-assign="array:'+i+'" aria-label="Assign '+esc(statLabels[i])+' standard score">'+draft.arrayOrder.map((n,j)=>option(j,n,j===i)).join('')+'</select>';
    if(draft.rollOrder.length===6)return '<select data-assign="roll:'+i+'" aria-label="Assign '+esc(statLabels[i])+' rolled score">'+draft.rollOrder.map((id,j)=>option(j,draft.rolls[id].total+' (roll '+(id+1)+')',j===i)).join('')+'</select>';
    return '<span class="unrolled">'+(value??'—')+'</span>';
  }
  function dicePanel(){if(draft.abilityMethod!=='roll')return '';
    const done=draft.rolls.filter(Boolean).length;
    return '<div class="roll-console"><div><strong>Roll your abilities</strong><p class="small muted">4d6, drop the lowest result. '+done+'/6 rolled.</p></div><div class="roll-console-actions">'+btn('roll-next',done===6?'All rolled':'Roll next','secondary',done===6?'disabled':'')+btn('roll-all',done===6?'Roll again':'Roll all','primary')+'</div><div class="rolled-dice">'+draft.rolls.map((r,i)=>'<div class="roll-chip">'+(r?'<span class="roll-chip-num">'+r.total+'</span><span class="faces">'+r.dice.map((n,j)=>'<i class="'+(j===r.low?'discarded':'')+'">'+n+'</i>').join('')+'</span>':'<span class="roll-chip-num dim">?</span><small>ROLL '+(i+1)+'</small>')+'</div>').join('')+'</div></div>';
  }
  function abilityStep(){
    return '<div class="creation-card panel"><div class="section-heading"><div><p class="kicker">ABILITY SCORES</p><h2>Build your strengths</h2></div></div><p class="muted">Choose your generation method. Racial bonuses are added after assigning the base scores.</p><div class="method-grid">'+entries(methods).map(([id,desc])=>btn('method:'+id,'<strong>'+esc(desc[0])+'</strong><span>'+esc(desc[1])+'</span>','method-tile '+(id===draft.abilityMethod?'selected':''),'aria-pressed="'+(id===draft.abilityMethod)+'"')).join('')+'</div>'+dicePanel()+(draft.abilityMethod==='buy'?'<div class="points-board"><span>Point budget</span><strong>'+spent()+' / 27 spent</strong><span>'+Math.max(0,27-spent())+' left</span></div>':'')+'<div class="score-grid">'+statKeys.map((k,i)=>{const total=chStatValue(i),raceBoost=number(selectedRace().bonus?.[i]);return '<div class="score-card"><div class="score-head"><strong>'+esc(k)+'</strong><span>'+esc(statLabels[i])+'</span></div><div class="score-value"><strong>'+(total??'—')+'</strong><span>'+(total===null?'—':signed(bonus(total)))+' MOD</span></div><label class="score-label">Base score'+scoreControl(i)+'</label><div class="score-note">Race: '+signed(raceBoost)+'</div></div>';}).join('')+'</div><p class="small muted">Your ability modifier is the rounded-down value of (score − 10) / 2. Trained skills gain +2 to their checks.</p>'+creationNav('Back','Choose starting relic')+'</div>';
  }
  function itemArt(item,cls='item-image'){const kind=item?.kind||item?.slot;const fallback='art/icons/'+(kind==='weapon'?'weapon':kind==='armor'?'shield':kind==='draught'?'potion':kind==='gold'?'gold':'relic')+'.webp';return '<img class="'+esc(cls)+'" src="'+esc(item?.art||fallback)+'" data-fallback="'+esc(fallback)+'" alt="" decoding="async">';}
  function cleanItem(id,data={},kind='relic'){return {id,kind,rarity:'Common',...data};}
  function itemNameHTML(item,fallback='Unknown item'){const rank=Math.max(0,Math.floor(number(item?.enhancementRank))),raw=String(item?.name||item?.id||fallback),suffix=' +'+rank,name=rank&&raw.endsWith(suffix)?raw.slice(0,-suffix.length):raw;return '<span class="item-title"><strong>'+esc(name)+'</strong>'+(rank?'<span class="item-rank" aria-label="Enhancement rank '+rank+'">+'+rank+'</span>':'')+'</span>';}
  function itemStats(item,cls='item-stats'){return item?.stats?.length?'<dl class="'+esc(cls)+'">'+item.stats.map(row=>'<div><dt>'+esc(row.label)+'</dt><dd>'+esc(row.value)+'</dd></div>').join('')+'</dl>':'';}
  function comparisonTone(row){if(['gain','loss','neutral'].includes(row.tone))return row.tone;const raw=String(row.value).trim().replace('−','-');if(!/^[+-]\d+/.test(raw))return 'neutral';let amount=Number.parseInt(raw,10);if(/cost/i.test(row.label))amount=-amount;return amount>0?'gain':amount<0?'loss':'neutral';}
  function itemCompare(item){return item?.compare?.length?'<div class="item-compare-block"><span class="comparison-heading">'+(item.enhancement?'Enhancement preview':'Compared with equipped')+'</span><dl class="item-comparison">'+item.compare.map(row=>'<div><dt>'+esc(row.label)+'</dt><dd class="compare-'+comparisonTone(row)+'">'+esc(row.value)+'</dd></div>').join('')+'</dl></div>':'';}
  function itemRarity(item){return (item?.rarity?'<span class="rarity '+rarityClass(item.rarity)+'">'+esc(item.rarity)+'</span>':'')+((item?.classOnly||item?.class)?'<span class="class-item-tag">'+esc(item.classOnly||item.class)+' only</span>':'');}
  function relicIcon(relic){return itemArt(relic,'pixel-icon item-image');}
  function itemInfoHTML(item,extra=''){return '<div class="inspect-heading">'+itemArt(item)+'<div>'+itemNameHTML(item)+'<div class="inspect-type">'+itemRarity(item)+(item.kind?'<span>'+esc(item.kind)+'</span>':'')+'</div></div></div>'+(item.desc?'<p class="item-description">'+esc(item.desc)+'</p>':'')+itemStats(item)+itemCompare(item)+extra;}
  function itemTrigger(item,body,cls='item-inspect-trigger'){if(!item)return body;const key='item-'+itemSpecs.size;itemSpecs.set(key,item);const label=[item.name,item.rarity,(item.classOnly||item.class)?(item.classOnly||item.class)+' only':'',item.desc,...(item.stats||[]).map(v=>v.label+': '+v.value),'Tap for details'].filter(Boolean).join('. ');return '<button type="button" class="'+esc(cls)+' item-inspect-trigger" data-item-key="'+key+'" aria-label="'+esc(label)+'">'+body+'</button>';}
  function hideItemDetails(){if(hoverItem)hoverItem.removeAttribute('aria-describedby');itemPopover?.remove();itemPopover=null;hoverItem=null;itemPinned=false;}
  function placeItemDetails(){if(!hoverItem?.isConnected||!itemPopover){hideItemDetails();return;}const a=hoverItem.getBoundingClientRect(),gap=9,margin=10,w=itemPopover.offsetWidth,h=itemPopover.offsetHeight;let left=a.right+gap,top=a.top;if(left+w>innerWidth-margin)left=a.left-w-gap;if(left<margin){left=clamp(a.left,margin,Math.max(margin,innerWidth-w-margin));top=a.bottom+gap;if(top+h>innerHeight-margin)top=a.top-h-gap;}top=clamp(top,margin,Math.max(margin,innerHeight-h-margin));itemPopover.style.left=left+'px';itemPopover.style.top=top+'px';}
  function showItemDetails(trigger,pin=false){const item=itemSpecs.get(trigger?.dataset.itemKey);if(!item)return;if(hoverItem===trigger&&itemPopover){if(pin&&itemPinned){hideItemDetails();return;}if(pin){itemPinned=true;itemPopover.classList.add('pinned');}return;}hideItemDetails();hoverItem=trigger;itemPinned=pin;itemPopover=document.createElement('aside');itemPopover.id='item-inspector';itemPopover.className='item-inspector rarity-'+rarityClass(item.rarity)+(pin?' pinned':'');itemPopover.setAttribute('role','tooltip');itemPopover.innerHTML=itemInfoHTML(item,'<span class="inspect-hint">'+(pin?'Tap outside or press Esc to close':'Tap to keep details open')+'</span><button type="button" class="secondary inspect-close">Close details</button>');document.body.append(itemPopover);trigger.setAttribute('aria-describedby',itemPopover.id);placeItemDetails();}

  function difficultySelect(){
    const unlocked=!!engine.meta?.ascendantUnlocked;
    return '<section class="difficulty-section"><h3 class="field-heading">Expedition difficulty</h3><div class="difficulty-grid">'+btn('difficulty:normal','<span class="difficulty-glyph">◆</span><span><strong>Standard</strong><small>The full 60-floor ascent.</small></span><span class="difficulty-check">'+(draft.difficulty==='normal'?'✓':'')+'</span>','difficulty-choice '+(draft.difficulty==='normal'?'selected':''),'aria-pressed="'+(draft.difficulty==='normal')+'"')+btn('difficulty:ascendant','<span class="difficulty-glyph">✦</span><span><strong>Ascendant</strong><small>'+(unlocked?'+20% enemy HP, +1 attack and AC; +25% essence.':'Win a full campaign to unlock.')+'</small></span><span class="difficulty-check">'+(draft.difficulty==='ascendant'?'✓':unlocked?'':'LOCKED')+'</span>','difficulty-choice ascendant '+(draft.difficulty==='ascendant'?'selected':''),'aria-pressed="'+(draft.difficulty==='ascendant')+'"'+(unlocked?'':' disabled'))+'</div></section>';
  }
  function relicStep(label=''){const ids=starterRelics(draft.class),picked=C.relics[draft.starter];return '<div class="creation-card panel"><div class="section-heading"><div><p class="kicker">STARTING RELIC</p><h2>Carry an advantage</h2><p class="muted">Choose one relic to shape your first encounters. Unlock more starting choices by climbing higher.</p></div></div><div class="starting-relics">'+ids.map(id=>{const r=C.relics[id];return btn('starter:'+id,itemArt(cleanItem(id,r),'pixel-icon relic-selection-art')+'<span class="relic-title"><strong>'+esc(r.name)+'</strong><span class="rarity '+rarityClass(r.rarity)+'">'+esc(r.rarity||'Common')+'</span></span><span class="relic-desc">'+esc(r.desc)+'</span>','relic-tile '+(id===draft.starter?'selected':''),'aria-pressed="'+(id===draft.starter)+'"')}).join('')+'</div>'+(picked?'<div class="chosen-relic"><span>Chosen relic</span><strong>'+esc(picked.name)+'</strong><p>'+esc(picked.desc)+'</p></div>':'')+difficultySelect()+creationNav('Back','Enter the Spire')+'</div>';}
  function creationNav(back,next){return '<p id="creation-error" class="form-error" hidden></p><div class="creation-nav">'+(back?btn('prev',esc(back),'secondary'):btn('title','Cancel','text-button'))+btn('next',esc(next),'primary')+'</div>';}
  function creationScreen(){return standardHeader(btn('title','Main menu','utility'))+'<main class="creation-layout"><div class="creation-heading"><div><p class="kicker">A NEW EXPEDITION</p><h1>Forge an adventurer</h1></div>'+stageTitle()+'</div><div class="creation-columns">'+([originStep,abilityStep,relicStep][step])()+creationSummary()+'</div></main>';}
  function tooltip(label,description){return '<span class="tooltip-wrap"><button type="button" class="info-mark" data-ui="help" data-help-label="'+esc(label)+'" data-help-detail="'+esc(description)+'" aria-label="'+esc(label+': '+description)+'">?</button><span class="tooltip" role="tooltip">'+esc(description)+'</span></span>';}
  const tips={hp:'Hit points. At zero health your expedition ends unless a relic saves you. Rest and draughts restore health.',resolve:'Mental stamina. Resolve powers summons and some abilities. Dread drains it; reaching zero during a dread pulse deals HP damage.',corruption:'The Spire’s influence. 40–69 subtracts 1 from attacks and checks; 70+ subtracts 2 and new corruption costs 1 Resolve. Sanctuaries and relics can help.',ac:'Armor class. Enemy d20 attack totals must meet or exceed this threshold to hit.',xp:'Earn experience from encounters. Leveling increases maximum health; full expeditions also offer specializations, class milestones and feats.',uses:'Class abilities have limited uses each encounter. They renew as you enter the next battle.',gold:'Gold buys gear, potions and allies in the Spire.',potions:'Healing draughts restore 6–11 HP. Use them during combat at the cost of a turn.'};
  function meter(label,key,val,max,cls){const value=number(val),mx=Math.max(1,number(max,1));return '<div class="meter '+cls+'"><div class="meter-label"><span>'+esc(label)+' '+tooltip(label,tips[key])+'</span><strong>'+value+' <small>/ '+mx+'</small></strong></div><div class="meter-track" role="progressbar" aria-label="'+esc(label)+'" aria-valuenow="'+clamp(value,0,mx)+'" aria-valuemin="0" aria-valuemax="'+mx+'"><div class="meter-fill" style="width:'+clamp(value/mx*100,0,100)+'%"></div></div></div>';}
  function gearList(run,items={}){return '<div class="gear-list">'+['weapon','armor'].map(slot=>{const id=run.equipment?.[slot],item=items[slot]||cleanItem(id||'starter-'+(slot==='weapon'?run.class.toLowerCase():'armor'),C.equipment?.[id]||{name:slot==='weapon'?C.classes?.[run.class]?.weapon:'Traveling armor',art:slot==='weapon'?C.classes?.[run.class]?.weaponArt:'art/items/starter-armor.webp'},slot),stats=(item.stats||[]).filter(row=>slot==='weapon'?/^(Attack roll|Attack damage)$/.test(row.label):/^Total armor class$/.test(row.label)||row.label==='Attack damage reduction'&&number(row.value)>0);return itemTrigger(item,itemArt(item)+'<span class="gear-label"><small>'+esc(slot)+' '+itemRarity(item)+'</small>'+itemNameHTML(item,'Unarmed')+'<span class="equipment-preview">'+(stats.length?stats:(item.stats||[]).slice(0,2)).map(row=>'<span>'+esc(row.label)+' <b>'+esc(row.value)+'</b></span>').join('')+'</span></span><span class="item-detail-mark" aria-hidden="true">ⓘ</span>','gear-row'+(item.enhancementRank?' enhanced-gear':''));}).join('')+'</div>';}
  function partyCard(id,type,run,provided){
    const summon=type==='summon',data=summon?run.combat?.summon:(type==='pet'?C.pets:C.companions)?.[id];if(!data)return '';
    const hp=summon?data.hp:type==='pet'?run.petHp:run.companionHp?.[id],maxHP=summon?data.maxHP:data.hp,current=number(hp,maxHP),name=data.name;
    const role=summon?'Summon':type==='pet'?'Pet':'Companion',status=current<=0?'Knocked out':current+' HP';
    const desc=provided?.desc||data.desc||'';
    const stats=[{label:'Current health',value:current+' / '+number(maxHP,current)+' HP'},...(provided?.stats||[{label:'Armor class',value:number(data.ac)},{label:'Base damage',value:number(data.damage)}])];
    if(summon&&!stats.some(st=>/turns?/i.test(st.label)))stats.push({label:'Remaining turns',value:number(data.turns)});
    const details={...provided,id,kind:role,rarity:undefined,name,art:data.art,desc:desc+(desc?' ':'')+(current<=0?'Knocked out; cannot act or absorb hits.':'Fights automatically while active and may draw enemy attacks.'),stats};
    return itemTrigger(details,art(data.art,name,'party-portrait')+'<span class="party-label"><strong>'+esc(name)+'</strong><small>'+role+' · '+status+(summon?' · '+number(data.turns)+' turns':'')+'</small></span><span class="party-info" aria-hidden="true">ⓘ</span>','party-row'+(current<=0?' knocked-out':''));
  }
  function traitHTML(trait,cls='trait-preview'){
    return trait?.name?'<div class="'+esc(cls)+'"><strong>'+esc(trait.name)+'</strong><p>'+esc(trait.description||'')+'</p></div>':'';
  }
  function raceTraitCard(trait){if(!trait?.name)return '';return '<div class="ancestry-trait"><span>ANCESTRY TRAIT</span><strong>'+esc(trait.name)+' '+tooltip(trait.name,trait.description||'')+'</strong>'+(trait.active?'<small>'+(trait.used?'Used':'Active ability')+'</small>':'<small>Passive</small>')+'</div>';}

  function relicRow(id,metadata){const r=metadata||C.relics?.[id];if(!r)return '';const item=cleanItem(id,r);return itemTrigger(item,itemArt(item)+'<span class="owned-relic-info"><strong>'+esc(item.name)+'</strong>'+itemRarity(item)+'<span class="owned-relic-effect">'+esc(item.desc||'')+'</span></span><span class="item-detail-mark" aria-hidden="true">ⓘ</span>','owned-relic');}
  function resourceItem(item,count,label){return itemTrigger(item,itemArt(item,'pixel-icon item-resource-image')+'<span><strong>'+number(count)+'</strong><small>'+esc(label)+'</small></span>','resource-icon item-resource');}
  function ownedPerks(perks){
    if(!perks?.length)return '';
    return '<section class="panel detail-panel owned-perks-panel"><div class="panel-title"><h3>Expedition perks</h3><span class="tiny">'+perks.reduce((n,p)=>n+number(p.rank),0)+'</span></div><div class="owned-perk-list">'+perks.map(p=>'<div class="owned-perk">'+icon(perkIcons[p.id]||'experience')+'<div><strong>'+esc(p.name)+'</strong><small>'+esc(p.desc)+'</small></div><span class="perk-rank" aria-label="'+esc('Rank '+p.rank+'/'+p.maxRank)+'">'+number(p.rank)+'/'+number(p.maxRank)+'</span></div>').join('')+'</div></section>';
  }
  function progressMeter(run,p){
    if(!p)return '<div class="character-progression"><span class="progression-label">Experience · '+number(run.xp)+' XP</span></div>';
    const level=number(p.level,run.level),xp=number(p.xp,run.xp),cap=number(p.cap,level),atCap=p.nextLevelXP==null||level>=cap,start=number(p.levelStartXP),threshold=number(p.nextLevelXP,start+1),needed=Math.max(1,threshold-start),earned=clamp(xp-start,0,needed),progress=atCap?100:Math.round(earned/needed*100),next=p.nextMilestone;
    const target=atCap?'Max level reached':'Level '+(level+1)+' · '+Math.max(0,threshold-xp)+' XP remaining';
    return '<div class="character-progression"><div class="progression-heading"><strong>'+esc(target)+'</strong><small>'+number(xp)+' XP '+tooltip('Experience',tips.xp)+'</small></div><div class="xp-track" role="progressbar" aria-label="Experience toward next level" aria-valuemin="0" aria-valuemax="'+(atCap?100:needed)+'" aria-valuenow="'+(atCap?100:earned)+'" aria-valuetext="'+esc(target)+'"><div class="xp-fill" style="width:'+progress+'%"></div></div>'+(next?'<div class="next-milestone"><span>LV '+number(next.level)+'</span><div><strong><span>Next: </span>'+esc(next.name)+'</strong><small>'+esc(next.description||next.desc||'')+'</small></div></div>':'')+'</div>';
  }
  function milestoneRows(features){
    return (features||[]).map(f=>'<div class="milestone-row '+(f.unlocked?'milestone-unlocked':'milestone-locked')+'"><span class="milestone-level">'+(f.unlocked?'✓':'LV')+' '+number(f.level)+'</span><div><strong>'+esc(f.name)+'</strong><small>'+esc(f.description||f.desc||'')+'</small></div></div>').join('');
  }
  function progressionPanel(run,p){
    if(!p||!(p.features?.length||p.feats?.length))return '';
    const feats=p.feats||[],features=p.features||[],unlocked=features.filter(f=>f.unlocked).length;
    return '<section class="panel detail-panel progression-panel"><div class="panel-title"><h3>'+esc(run.class)+' progression</h3></div>'+
    (features.length?'<details class="milestone-details"><summary>Upcoming class milestones <span>'+unlocked+'/'+features.length+' learned</span></summary><div class="milestone-list">'+(unlocked===features.length?'<p class="small muted">All class milestones unlocked.</p>':milestoneRows(features.filter(f=>!f.unlocked)))+'</div></details>':'')+
    (features.some(f=>f.unlocked)?'<div class="active-features"><span>ACTIVE CLASS FEATURES</span>'+features.filter(f=>f.unlocked).map(f=>'<div><strong>'+esc(f.name)+'</strong><small>'+esc(f.description||f.desc||'')+'</small></div>').join('')+'</div>':'')+
    '<div class="owned-feats"><div class="panel-title"><h4>Feats</h4><span class="tiny">'+feats.length+'</span></div>'+(feats.length?feats.map(f=>'<div class="owned-feat">'+icon('experience')+'<div><strong>'+esc(f.name)+'</strong><small>'+esc(f.desc||f.description||'')+'</small></div><span class="feat-level">LV '+number(f.level)+'</span></div>').join(''):'<p class="small muted">Choose a feat at levels 4, 8, 12 and 16.</p>')+'</div></section>';
  }
  function adventurer(run,items={},perks=[],raceTrait,progression){
    return '<aside class="character-column"><section class="panel character-card"><div class="character-top">'+portraitButton(run.race,run.class,run.name||'Adventurer')+'<div><h2>'+esc(run.name||'Adventurer')+'</h2><p>'+esc(run.race)+' · '+esc(run.class)+'</p></div><span class="level-pill">LV '+number(run.level,3)+'</span></div>'+progressMeter(run,progression)+raceTraitCard(raceTrait||C.races?.[run.race]?.trait)+'<div class="resource-meters">'+meter('Health','hp',run.hp,run.maxHP,'health')+meter('Resolve','resolve',run.resolve,run.maxResolve,'resolve')+meter('Corruption','corruption',run.corruption,100,'corruption')+(run.uses!==undefined?meter('Class ability','uses',run.uses,run.maxUses||2,'ability'):'')+'</div><div class="resource-grid">'+resourceItem(items.gold||cleanItem('gold',C.items?.gold||{name:'Gold',art:'art/items/gold.webp',desc:tips.gold},'gold'),run.gold,'Gold')+resourceItem(items.draught||cleanItem('draught',C.items?.draught||{name:'Healing draught',art:'art/items/draught.webp',desc:tips.potions},'draught'),run.potions,'Draughts')+'<div class="resource-icon">'+icon('shield')+'<span><strong>'+number(run.ac)+'</strong><small>AC '+tooltip('Armor class',tips.ac)+'</small></span></div></div></section><section class="panel detail-panel"><h3>Ability scores</h3><div class="game-stats">'+statKeys.map((k,i)=>'<div title="'+esc(statLabels[i])+'"><span>'+esc(k)+'</span><strong>'+esc(run.stats?.[i]??'—')+'</strong><small>'+signed(bonus(run.stats?.[i]??10))+'</small></div>').join('')+'</div></section>'+progressionPanel(run,progression)+'<section class="panel detail-panel"><h3>Equipment</h3>'+gearList(run,items)+'</section>'+ownedPerks(perks)+'<section class="panel detail-panel"><h3>Companions & summons</h3>'+(run.pet?partyCard(run.pet,'pet',run,items.pet):'')+((run.companions||[]).map(id=>partyCard(id,'companion',run,items.companions?.find(x=>x.id===id))).join(''))+(run.combat?.summon?partyCard('summon','summon',run,items.summon):'')+(!run.pet&&!(run.companions||[]).length&&!run.combat?.summon?'<p class="small muted">Meet allies and tame a pet through the Spire’s events.</p>':'')+'</section></aside>';
  }
  function floorTrack(run){
    const path=run.path||[],floor=number(run.floor),next=floor+(run.phase==='route'?1:0);
    return '<div class="campaign-track" aria-label="Expedition progression">'+actsFor(run).map((act,i)=>{
      const active=next>=act.start&&next<=act.end,cleared=floor>act.end||run.phase==='victory'&&floor===act.end;
      return '<div class="track-act act-'+(i+1)+(active?' current-act':'')+(cleared?' cleared-act':'')+'"><div class="track-act-heading"><span>ACT '+(i+1)+'</span><strong>'+esc(act.name)+'</strong></div><div class="floor-track">'+Array.from({length:act.end-act.start+1},(_,j)=>{const n=act.start+j,p=path.find(item=>item.floor===n),boss=n===act.end,status=n===floor?'Current floor':n===next&&run.phase==='route'?'Upcoming floor':p?'Visited':'Unvisited';return '<div class="floor-cell '+(p?'visited ':'')+(n===floor?'current ':'')+(n===next&&run.phase==='route'?'upcoming ':'')+(boss?'boss-floor':'')+'" aria-label="'+esc('Floor '+n+', '+floorSpec(run,n).name+', '+status+(boss?', Guardian gate':''))+'" title="'+esc('Floor '+n+' · '+floorSpec(run,n).name+(p?' · '+p.label:boss?' · '+guardianLabel(run,act):''))+'"><span>'+n+'</span><i aria-hidden="true">'+(boss?'◆':p?'•':'')+'</i></div>';}).join('')+'</div></div>';
    }).join('')+'</div>';
  }
  function runHeader(view){const run=view.run||{},floor=clamp(number(run.floor)+(run.phase==='route'?1:0),1,maxFloorOf(run)),act=campaignAct(run,floor),actIndex=actsFor(run).findIndex(a=>a.start===act.start)+1;return '<header class="site-header game-header'+(mobileControlsOpen?' mobile-controls-open':'')+'"><div class="header-inner">'+brand()+'<div class="run-head-floor"><div><strong>FLOOR '+Math.max(0,number(run.floor))+'</strong><span>/ '+maxFloorOf(run)+'</span></div><small class="run-act">'+(view.campaign?.act?'ACT '+esc(view.campaign.act):'ACT '+actIndex)+(run.difficulty==='ascendant'?' · ASCENDANT':'')+'</small></div>'+btn('mobile-controls',mobileControlsOpen?'Hide controls':'Controls','utility mobile-controls-toggle','aria-expanded="'+mobileControlsOpen+'" aria-controls="run-controls"')+'<nav id="run-controls" class="header-actions" aria-label="Game controls">'+(view.devMode?'<span class="dev-badge">SANDBOX</span>':'')+settings()+btn('atlas','Atlas','utility')+btn('dev','Dev tools','utility')+btn('save','Save','utility')+btn('title','Menu','utility')+'</nav></div></header>';}
  function pathPanel(run,meta,items={}){const path=(run.path||[]).slice().reverse();return '<aside class="expedition-column"><section class="panel detail-panel path-panel"><div class="panel-title"><h3>Your ascent</h3><span class="tiny">'+number(run.floor)+'/'+maxFloorOf(run)+'</span></div>'+floorTrack(run)+btn('atlas','Open expedition atlas','utility atlas-open')+'<div class="path-history">'+(path.length?path.slice(0,8).map(item=>'<div class="path-item"><i class="'+esc(item.kind||'')+'"></i><span><small>Floor '+number(item.floor)+'</small><strong>'+esc(item.label||item.kind)+'</strong></span></div>').join(''):'<p class="muted small">Your first steps are still ahead.</p>')+(path.length>8?'<p class="tiny muted">Full route in the atlas</p>':'')+'</div></section><section class="panel detail-panel"><div class="panel-title"><h3>Relics</h3><span class="tiny">'+(run.relics||[]).length+'</span></div><div class="owned-relic-list">'+((run.relics||[]).length?(run.relics||[]).map(id=>relicRow(id,items.relics?.find(item=>item.id===id))).join(''):'<p class="muted small">Find relics in treasure rooms, trials and elite encounters.</p>')+'</div></section><section class="panel detail-panel"><h3>Expedition log</h3><div class="log-list">'+((run.log||[]).length?(run.log||[]).slice(0,20).map((line,i)=>'<div class="log-line '+(!i?'latest':'')+'">'+esc(typeof line==='string'?line:line.text||line.message||'')+'</div>').join(''):'<p class="muted small">Your story begins here.</p>')+'</div></section></aside>';}
  function normalTitle(phase){return ({route:'Choose a passage',combat:'Battle',event:'Encounter',rest:'Sanctuary',merchant:'Merchant',treasure:'Treasure',reward:'Rewards',levelup:'Level up',victory:'Victory',defeat:'Defeat'})[phase]||'Expedition';}
  function toneClass(tone){return ['success','failure','critical','victory','choice'].includes(tone)?tone:'choice';}
  function changesHTML(changes){return (changes||[]).length?'<div class="change-list">'+changes.map(ch=>'<span class="change-chip '+(ch.tone==='gain'?'gain':ch.tone==='loss'?'loss':esc(ch.tone||''))+'"><strong>'+esc(ch.value)+'</strong> '+esc(ch.label)+'</span>').join('')+'</div>':'';}
  function mathHTML(result,enemy=false){
    if(result?.roll===undefined||result.roll===null)return '';
    const mod=number(result.modifier??result.bonus),total=number(result.total,result.roll+mod),target=enemy?result.targetAC:result.target,label=enemy?'AC':result.targetLabel||'DC';
    const natural=result.rule||(result.naturalRule&&result.naturalRule!=='attack'?result.naturalRule:null)||((enemy||result.naturalRule==='attack')&&result.roll===1?'Natural 1 always misses':(enemy||result.naturalRule==='attack')&&result.roll===20?'Natural 20 always hits':'');
    const notice=[result.forced?'Sandbox-forced result':'',result.reroll?'Relic rerolled '+result.reroll:'',natural].filter(Boolean);
    return '<div class="roll-math"><span>D20 <b>'+esc(result.roll)+'</b></span><span>'+signed(mod)+' MOD</span><span class="total">= '+total+'</span>'+(target!==undefined&&target!==null?'<span class="versus">VS '+esc(label)+' <b>'+esc(target)+'</b></span>':'')+'</div>'+(notice.length?'<p class="roll-notice">'+notice.map(esc).join(' · ')+'</p>':'');
  }
  function playerResult(r){return r.playerAction?{...r.playerAction,changes:r.playerAction.changes??r.playerChanges??[]}:r.enemyAction||r.alliedActions?.length?{...r,changes:r.playerChanges??r.changes}:r;}
  const enemyTones=['hit','miss','guard','dread','critical','buff','debuff','summon'];
  function enemyTone(tone){return enemyTones.includes(tone)?tone:'hit'}
  function resultSymbol(tone){return tone==='success'||tone==='victory'?'✓':tone==='critical'?'◆':tone==='failure'?'×':'•'}
  function enemyResultSymbol(tone){return ({hit:'!',critical:'◆',miss:'×',guard:'▣',dread:'◈',buff:'✧',debuff:'◇',summon:'✦'})[tone]||'!'}
  function enemyActor(e){return '<span class="enemy-actor">'+esc(e.actor||'Enemy')+(e.target?' → '+esc(e.target):'')+'</span>'}
  function enemyImpact(e){if(!e)return '';
    const extra=(e.secondaryDamage||[]).map(x=>'<span class="secondary-impact"><strong>−'+number(x.damage)+' HP</strong> '+esc(x.name)+'</span>').join('');
    return enemyPrimaryImpact(e)+(extra?'<div class="secondary-impact-list">'+extra+'</div>':'');
  }
  function enemyPrimaryImpact(e){if(!e)return '';if(['buff','debuff','summon'].includes(e.tone)){const label=e.healed!==undefined?'+'+number(e.healed)+' ENEMY HP':e.summonName?esc(e.summonName):e.tone==='buff'?'ENEMY BUFF':e.tone==='debuff'?'HERO DEBUFF':'REINFORCEMENT';return '<div class="impact-value '+e.tone+'"><span>'+label+'</span></div>';}if(e.tone==='dread'){return '<div class="impact-value dread"><span>'+((e.resolveLoss??0)>0?'−'+esc(e.resolveLoss)+' Resolve':'Dread pulse')+'</span>'+((e.corruptionGain??0)>0?'<small>+'+esc(e.corruptionGain)+' Corruption</small>':'')+(number(e.damage)>0?'<span>−'+number(e.damage)+' HP</span>':'')+'</div>';}if(e.damage!==undefined&&e.damage!==null)return '<div class="impact-value '+enemyTone(e.tone)+'"><span>'+(number(e.damage)>0?'−'+number(e.damage)+' HP':e.tone==='miss'?'MISSED':'0 DAMAGE')+'</span><small>'+esc(e.target||'Target')+'</small></div>';if(e.tone==='miss')return '<div class="impact-value miss"><span>MISSED</span><small>No damage taken</small></div>';return '';}
  function enemyResultCard(e){if(!e)return '';return '<div class="outcome-panel enemy-outcome enemy-tone-'+enemyTone(e.tone)+'"><div class="turn-label">ENEMY RESPONSE</div><div class="outcome-heading"><span class="outcome-symbol" aria-hidden="true">'+enemyResultSymbol(e.tone)+'</span><strong>'+esc(e.title||'ENEMY ACTION')+'</strong></div>'+enemyActor(e)+enemyImpact(e)+mathHTML(e,true)+'<p>'+esc(e.story||'')+'</p>'+changesHTML(e.changes)+'</div>'}
  function alliedRecap(actions){return actions?.length?'<div class="allied-recap"><span>ALLY ACTIONS</span>'+actions.map(a=>'<p>'+esc(a.story||[a.actor,a.target].filter(Boolean).join(' → '))+'</p>').join('')+'</div>':''}
  function acquisitionHTML(items,compact=false){return items?.length?'<div class="acquisition-list '+(compact?'compact':'')+'">'+items.map(i=>'<div class="acquisition-card rarity-'+rarityClass(i.rarity)+(i.enhancement?' enhanced-acquisition':'')+'">'+itemArt(i)+'<div><div class="acquired-name">'+itemNameHTML(i)+(i.quantity>1?'<span>×'+esc(i.quantity)+'</span>':'')+'</div>'+itemRarity(i)+(i.enhancement?'<span class="enhancement-acquired">Enhanced</span>':'')+(i.desc?'<p>'+esc(i.desc)+'</p>':'')+itemStats(i)+'</div></div>').join('')+'</div>':'';}
  function outcomePanel(r){
    if(!r)return '';const player=playerResult(r),combatResult=!!r.playerAction||!!r.enemyAction||!!r.alliedActions?.length;
    return '<section id="latest-result" class="turn-recap '+(combatResult?'combat-recap':'')+'" tabindex="-1" aria-label="Latest action outcome" aria-live="polite"><div class="outcome-panel '+toneClass(player.tone)+'">'+(combatResult?'<div class="turn-label">YOUR ACTION</div>':'')+'<div class="outcome-heading"><span class="outcome-symbol" aria-hidden="true">'+resultSymbol(player.tone)+'</span><strong>'+esc(player.title||'OUTCOME')+'</strong></div>'+mathHTML(player)+'<p>'+esc(player.story||'')+'</p>'+changesHTML(player.changes)+acquisitionHTML(r.acquired,true)+'</div>'+enemyResultCard(r.enemyAction)+alliedRecap(r.alliedActions)+(combatResult&&r.playerAction&&r.title!==player.title&&['failure','victory'].includes(r.tone)?'<div class="end-result '+toneClass(r.tone)+'"><strong>'+esc(r.title)+'</strong><p>'+esc(r.story)+'</p>'+changesHTML(r.changes)+'</div>':'')+'</section>';
  }
  const routeHints={
    combat:['Moderate','XP, gold and spoils'],
    elite:['High','Greater spoils'],
    boss:['Guardian','Milestone and spoils'],
    event:['Variable','Opportunity or consequence'],
    rest:['Low','Recover or resupply'],
    merchant:['Low','Spend gold to improve your build'],
    treasure:['Low','Choose a piece of loot'],
    trap:['High','Avoid hazards and gain spoils'],
    shrine:['Variable','Boons and trade-offs'],
    forge:['Variable','Improve equipment'],
    camp:['Low','Recover or prepare'],
    rift:['High','Power and corruption'],library:['Variable','Study and permanent growth'],alchemy:['Variable','Trade reagents for restoration'],trial:['High','Risk strength for lasting rewards']
  };
  function doorCard(o,i,doors){
    if(String(o.id).startsWith('road-'))return actionCard(o);
    const door=(doors||[]).find(item=>item.id===o.id)||doors?.[i],kind=door?.kind||String(o.tag||'').toLowerCase(),room=C.roomTypes?.[kind]||{},src=door?.art||room.art;
    const defaults=routeHints[kind]||['Unknown','Unknown'],risk=o.risk||door?.risk||defaults[0],reward=o.rewardHint||door?.rewardHint||defaults[1],enemy=o.enemyPreview||door?.enemyPreview;
    const threat=enemy?'<div class="route-enemy-stats"><span>'+number(enemy.hp)+' HP</span><span>'+number(enemy.ac)+' AC</span><span>'+signed(number(enemy.attack))+' HIT</span></div>':'';
    return btn('act:'+o.id,(src?'<div class="door-art">'+art(src,door?.label||room.label||'Room','')+'</div>':'')+'<div class="door-content"><span class="door-tag '+esc(kind)+'">'+esc(room.label||o.tag||kind||'Passage')+'</span><strong>'+esc(o.label)+'</strong><p>'+esc(o.description||door?.desc||room.desc||'')+'</p>'+threat+'<div class="route-hints"><div class="route-risk"><span>Risk</span><strong>'+esc(risk)+'</strong></div><div class="route-reward"><span>Opportunity</span><strong>'+esc(reward)+'</strong></div></div></div>','door-card '+esc(kind),o.disabled?'disabled':'');
  }
  function perkCard(o){
    const feat=!!o.feat,p=o.feat||o.perk||{},id=p.id||o.id.replace(/^(perk|feat)-/,'');
    return btn('act:'+o.id,'<span class="perk-choice-icon perk-'+esc(id)+'">'+icon(feat?(p.icon||featIcons[id]||'experience'):(perkIcons[id]||'experience'))+'</span><span class="perk-choice-copy"><strong>'+esc(p.name||o.label)+'</strong><small>'+esc(feat&&o.disabled?o.description||p.desc:p.desc||p.description||o.description||'')+'</small>'+(feat?'<span class="feat-choice-label">'+(o.disabled?'UNAVAILABLE':'FEAT · Permanent for this run')+'</span>':p.maxRank?'<span class="perk-choice-rank">Rank '+number(p.rank)+' / '+number(p.maxRank)+' · '+(o.disabled?'MAX RANK':'Add one rank')+'</span>':'')+'</span><span class="choice-arrow" aria-hidden="true">›</span>','action-button perk-choice '+(feat?'feat-choice ':'')+'perk-'+esc(id),o.disabled?'disabled':'');
  }
  function actionCard(o){
    if(o.item&&!o.roll&&!['potion','road-potion'].includes(o.id)){
      const i=o.item,name=i.name||o.label,merchant=engine.run?.phase==='merchant',forge=String(o.tag||'').startsWith('Forge · '),price=merchant?(o.tag||''):forge?o.tag.slice('Forge · '.length):'';
      const extraDescription=String(o.description||'').replace(i.desc||'___','').replace(/^\s*·\s*replaces your (weapon|armor) equipment\.?\s*$/i,'').replace(/\s+/g,' ').trim();
      const note=merchant||forge?'':extraDescription?'<span class="item-choice-note">'+esc(extraDescription)+'</span>':'';
      const enhance=i.enhancement?'Enhance to +'+number(i.enhancementRank):'',cta=o.disabled?'Unavailable'+(price?' · '+price:''):merchant?'Buy · '+price:forge?(enhance||'Reforge')+' · '+price:enhance|| (o.label===name?'Claim reward':o.label);
      return btn('act:'+o.id,'<span class="item-choice-portrait">'+itemArt(i)+itemRarity(i)+(i.enhancement?'<span class="enhancement-label">Enhancement</span>':'')+'</span><span class="item-choice-text">'+itemNameHTML({...i,name:name+(i.quantity>1?' ×'+i.quantity:'')})+'<span class="item-choice-desc">'+esc(i.desc||o.description||'')+'</span>'+itemStats(i)+itemCompare(i)+note+'<span class="item-choice-cta"><span>'+esc(cta)+'</span><span aria-hidden="true">›</span></span></span>','action-button item-choice rarity-'+rarityClass(i.rarity)+(i.enhancement?' enhancement-choice':''),(o.disabled?'disabled ':'')+'aria-label="'+esc(o.label+(price?' · '+price:''))+'"');}
    return btn('act:'+o.id,(o.classAction?'<span class="class-action-icon">'+(o.art?art(o.art,'','pixel-icon'):icon(engine.run?.class==='Fighter'||engine.run?.class==='Rogue'||engine.run?.class==='Barbarian'?'weapon':'lantern'))+'</span>':'')+'<span class="action-text"><strong>'+esc(o.label)+'</strong>'+(o.description?'<small>'+esc(o.description)+'</small>':'')+(o.cost?'<span class="action-cost">'+[o.cost.uses?o.cost.uses+' ability use'+(o.cost.uses!==1?'s':''):'',o.cost.resolve?o.cost.resolve+' Resolve':'',o.cost.resource?((typeof o.cost.resource==='object'?((o.cost.resource.amount||o.cost.resource.value||'')+' '+(o.cost.resource.name||'class resource')):o.cost.resource+' '+(liveView?.classCombat?.resource?.name||'class resource'))):'',o.id==='technique'?'Once per encounter':''].filter(Boolean).map(esc).join(' · ')+'</span>':'')+'</span>'+(o.tag?'<span class="action-tag '+(o.roll?'rolled':'')+'">'+esc(o.tag)+'</span>':'')+'<span class="choice-arrow" aria-hidden="true">›</span>','action-button '+(o.roll?'has-roll ':'')+(o.classAction?'class-action class-action-'+esc(o.id)+(o.raceAction?' race-action':''):''),o.disabled?'disabled':'');}
  function intentHTML(combat,profile){
    const intent=profile||combat?.intentProfile||{},key=String(intent.key||combat?.intent||'').toLowerCase();
    const dread=key.includes('dread'),heavy=key.includes('heavy'),feint=key.includes('feint'),kind=['ward','rally','mend','weaken','expose','poison','summon'].includes(key)?key:dread?'dread':heavy?'heavy':feint?'feint':'strike',label=intent.title||intent.label||'Preparing an action';
    return '<section class="enemy-intent intent-'+kind+'" aria-label="Next enemy action"><div class="intent-top"><span class="intent-token" aria-hidden="true">'+(({ward:'▣',rally:'✦',mend:'✚',weaken:'↓',expose:'◇',poison:'☠',summon:'✧'})[kind]||(dread?'◈':heavy?'‼':feint?'◇':'⚔'))+'</span><div class="intent-name"><span>NEXT ENEMY ACTION</span><strong>'+esc(label)+'</strong></div></div></section>';
  }
  function classResourcePanel(view){
    const c=view?.classCombat;if(!c)return '';
    const tag=(name,text,description,cls='')=>'<span class="class-resource-tag '+cls+'">'+esc(name)+(text?' · '+esc(text):'')+' '+tooltip(name,description||'')+'</span>';
    const status=(c.status||[]).map(st=>tag(st.name,'',st.description)).join('');
    const resource=c.resource?tag(c.resource.name,number(c.resource.value)+' / '+number(c.resource.max),c.resource.description,'class-resource-counter'):'';
    const signature=c.signature?tag(c.signature.name,'',c.signature.description,'signature-tag'):'';
    return '<div class="class-resource-panel" aria-label="Class resources and active effects"><strong>'+esc(c.name||'Class')+'</strong>'+tag(c.primary||'Primary',number(c.uses)+'/'+number(c.maxUses),'Primary ability uses remaining this encounter')+tag(c.technique||'Technique',c.techniqueUsed?'Spent':c.techniqueReady?number(c.techniqueCost)+' Resolve':'Low Resolve',c.techniqueUsed?'Already used this encounter':c.techniqueReady?'Available once this encounter':'Not enough Resolve',c.techniqueReady?'ready':'spent')+resource+signature+status+'</div>';
  }
  function tacticsPanel(view){
    const b=view.run?.combat;if(!b)return '';
    const conditions=(view.enemyConditions||[]).map(c=>'<span class="enemy-condition '+esc(c.target)+'">'+esc(c.name)+' <small>'+c.rounds+'r</small> '+tooltip(c.name,c.description)+'</span>').join('');
    const add=b.add?'<div class="reinforcement-panel"><div class="reinforcement-icon">'+art(b.add.art||C.enemies.boneguard.art,b.add.name,'pixel-icon')+'</div><div class="reinforcement-health"><div><strong>'+esc(b.add.name)+'</strong><span>REINFORCEMENT</span></div>'+meter('Reinforcement health','hp',b.add.hp,b.add.maxHP,'enemy-health')+'<small>Defeat it using the reinforcement attack below, or defeat the main enemy.</small></div></div>':'';
    return (conditions?'<div class="enemy-conditions" aria-label="Active combat conditions">'+conditions+'</div>':'')+add;
  }
  function battleInfo(run){const combat=run.combat;if(!combat)return '';return '<div class="battle-info"><div class="battle-title"><strong>'+esc(combat.name)+'</strong><span>ROUND '+number(combat.turn,1)+' · AC '+number(combat.ac)+'</span></div>'+meter('Enemy health','hp',combat.hp,combat.maxHP,'enemy-health')+'</div>';}
  function floorNumber(view){return clamp(number(view.run?.floor)+(view.phase==='route'?1:0),1,maxFloorOf(view.run))}
  function artworkFrame(src,title,role,fallback){return '<button type="button" class="artwork-frame '+esc(role)+'" data-ui="view-art" data-art-title="'+esc(title)+'" data-art-role="'+esc(role)+'" aria-label="'+esc('Enlarge '+title+' artwork')+'"><span class="artwork-window"><img class="artwork-image" src="'+esc(src)+'" alt="'+esc(title)+'" decoding="async" data-fallback="'+esc(fallback||'art/spire.webp')+'"></span><span class="art-caption"><strong>'+esc(title)+'</strong><span>View full art</span></span></button>'}
  function sceneArtwork(view){const floor=floorNumber(view),phase=view.phase||view.run?.phase,spec=floorSpec(view.run,floor),name=spec.name,floorSrc=spec.art,secondary=phase!=='route'&&phase!=='levelup'&&view.art&&view.art!==floorSrc;
    return '<div class="scene-art-board '+(secondary?'paired':'solo')+'">'+artworkFrame(floorSrc,name,'floor-art',floor<=5?'art/crypts.webp':'art/forge.webp')+(secondary?artworkFrame(view.art,view.title||normalTitle(phase),'encounter-art','art/mystery.webp'):'')+'</div>';
  }
  function summaryPanel(view){
    const r=view.run||{},stats=view.summary||{},won=view.phase==='victory',max=maxFloorOf(r);
    const newUnlocks=Array.isArray(stats.newUnlocks)?stats.newUnlocks.filter(id=>typeof id==='string'&&C.relics?.[id]):[];
    const bosses=Array.isArray(stats.bosses)?stats.bosses.map(b=>typeof b==='string'?(C.enemies?.[b]?.name||b):b.name||'').filter(Boolean):[];
    const facts=[['Floor reached',number(r.floor)+'/'+max],['Level attained',number(r.level)],['Rooms cleared',number(r.roomsCleared)],['Relics carried',number(stats.relicCount,(r.relics||[]).length)],['Essence carried','+'+number(r.runEssence)]];
    if(bosses.length)facts.splice(3,0,['Guardians defeated',bosses.length]);
    return '<section class="expedition-summary '+(won?'won':'lost')+'" aria-label="Expedition summary"><div class="expedition-seal"><span class="summary-portrait">'+playerPortrait(r.race,r.class,r.name||'Adventurer')+'<span class="summary-outcome-symbol" aria-hidden="true">'+(won?'◆':'◇')+'</span></span><div><p>'+difficultyName(r.difficulty)+' · '+(max===10?'Legacy expedition':'Full ascent')+'</p><h2>'+esc(won?'The Spire bows':'Your story rests here')+'</h2></div></div><div class="result-stat-grid">'+facts.map(([name,value])=>'<div><strong>'+esc(value)+'</strong><span>'+esc(name)+'</span></div>').join('')+'</div>'+(bosses.length?'<section class="defeated-guardians"><h3>Guardians overcome</h3><div>'+bosses.map(n=>'<span>✓ '+esc(n)+'</span>').join('')+'</div></section>':'')+(newUnlocks.length?'<section class="new-legacy"><h3>New starting relics unlocked</h3>'+newUnlocks.map(id=>relicRow(id,null)).join('')+'</section>':'')+(won&&max===CAMPAIGN_MAX?(r.difficulty==='ascendant'?'<div class="ascendant-unlock"><strong>ASCENDANT CONQUEROR</strong><span>Your victory is recorded in the Chronicle.</span></div>':view.meta?.ascendantUnlocked?'<div class="ascendant-unlock"><strong>ASCENDANT DIFFICULTY AVAILABLE</strong><span>Start a harder expedition whenever you are ready.</span></div>':''):'')+'</section>';
  }
  function levelUpBanner(view){
    const run=view.run||{},p=view.progression||{},pending=p.pending||{},feat=pending.kind==='feat'||view.options?.some(o=>o.feat),level=number(pending.level,run.level),benefits=p.levelBenefits||[];
    const headline=feat?'Choose your feat':'Choose your specialization',queuedFeats=Array.isArray(run.pendingFeats)?run.pendingFeats.length:0,instruction=feat?'Choose one feat to shape your build for the rest of this expedition.':'Select one specialization to gain its listed benefit for the rest of this expedition.'+(queuedFeats?' A milestone feat choice follows.':'');
    return '<section class="level-up-banner '+(feat?'feat-level-banner':'')+'"><span class="level-up-emblem">'+icon('experience')+'</span><div><p>LEVEL '+level+' · '+(feat?'FEAT MILESTONE':'LEVEL REWARD')+'</p><h2>'+headline+'</h2><span>'+instruction+'</span>'+(number(run.pendingPerks,0)>1?'<span class="pending-level-count">'+number(run.pendingPerks)+' specialization choices still pending</span>':'')+'</div></section>'+(benefits.length?'<section class="level-gains"><h3>Gained at level '+number(p.level,run.level)+'</h3><ul>'+benefits.map(b=>'<li><span aria-hidden="true">✓</span>'+esc(typeof b==='string'?b:b.description||b.desc||b.name||'')+'</li>').join('')+'</ul></section>':'');
  }
  function center(view){
    const run=view.run||{},phase=view.phase||run.phase,options=view.options||[],terminal=['victory','defeat'].includes(phase),levelUp=phase==='levelup',floor=floorNumber(view),spec=floorSpec(run,floor),act=campaignAct(run,floor),title=levelUp?'Level up':view.title||normalTitle(phase);
    const heading='<header class="scene-heading"><div class="scene-overline"><span class="scene-depth">FLOOR '+floor+' / '+maxFloorOf(run)+'</span>'+esc(spec.name)+'<span class="scene-act">'+esc(act.name)+'</span></div><div class="scene-title-row"><h1>'+esc(title)+'</h1>'+(options.length?btn('jump-actions','Actions','utility action-jump','aria-controls="room-actions"'):'')+'</div></header>';
    const actions=phase==='route'?'<div class="room-caption"><h2>Choose your next chamber</h2></div><div class="door-grid" id="room-actions" tabindex="-1">'+options.map((o,i)=>doorCard(o,i,run.doors)).join('')+'</div>':options.length?'<div class="action-list '+(levelUp?'perk-choice-list':options.some(o=>o.item&&!o.roll&&!['potion','road-potion'].includes(o.id))?'has-item-choices':'')+'" id="room-actions" tabindex="-1" aria-label="'+(levelUp?(view.progression?.pending?.kind==='feat'?'Choose a feat':'Choose a specialization'):'Available actions')+'">'+options.map(levelUp?perkCard:actionCard).join('')+'</div>':'';
    const npc=phase==='event'?C.events?.find(e=>e.id===run.eventId)?.npc:null;
    const story=String(view.story||'').trim(),lore=phase==='route'?String(spec.desc||'').trim():'',npcIntro=npc?'<div class="npc-introduction">'+icon('lantern')+'<div><strong>'+esc(npc.name)+'</strong><small>'+esc(npc.role||'Denizen of the Spire')+'</small></div></div>':'';
    // Narrative is part of the encounter itself, not the outcome log. Place it
    // before scenery, tactical information or choices in both DOM and visual order.
    const sceneStory=!levelUp&&(story||lore||npcIntro)?'<section class="scene-narrative" aria-label="Encounter narrative">'+(lore?'<p class="scene-story">'+esc(lore)+'</p>':'')+(story&&story!==lore?'<p class="scene-story'+(lore?' route-brief':'')+'">'+esc(story)+'</p>':'')+npcIntro+'</section>':'';
    const content=phase==='combat'?battleInfo(run)+intentHTML(run.combat,view.intent)+tacticsPanel(view)+classResourcePanel(view)+actions+outcomePanel(view.result):levelUp?levelUpBanner(view)+actions+outcomePanel(view.result):terminal?summaryPanel(view)+outcomePanel(view.result):outcomePanel(view.result)+actions;
    return '<article class="main-column"><section class="scene-panel panel '+esc(phase)+'">'+heading+sceneStory+(!levelUp?sceneArtwork(view):'')+'<div class="scene-content">'+content+(terminal?'<div class="end-choices">'+btn('new','Begin another expedition','primary')+btn('chronicle','Review your legacy','secondary')+btn('title','Main menu','text-button')+'</div>':'')+'</div></section></article>';
  }
  const mobilePanes={encounter:'Encounter',character:'Character',expedition:'Expedition'};
  function mobileNavigation(){return '<nav class="mobile-nav" aria-label="Expedition views">'+entries(mobilePanes).map(([id,label])=>btn('mobile-pane:'+id,esc(label),'mobile-nav-button'+(mobilePane===id?' active':''),'aria-pressed="'+(mobilePane===id)+'"')).join('')+'</nav>';}
  function gameScreen(){liveView=engine.getView();const view=liveView,run=view.run;if(!run){screen='title';return titleScreen();}return runHeader(view)+(view.devMode?'<div class="sandbox-banner"><b>Developer sandbox</b><span>Temporary state — your real expedition and unlocks are protected.</span>'+btn('exitdev','Exit sandbox','text-button')+'</div>':'')+'<main class="game-layout" data-mobile-pane="'+mobilePane+'">'+adventurer(run,view.items,view.perks,view.raceTrait,view.progression)+center(view)+pathPanel(run,view.meta,view.items)+mobileNavigation()+'</main>';}
  function chronicleScreen(){const meta=engine.meta||{},ids=eligibleRelics();return standardHeader(btn('title','Main menu','utility'))+'<main class="chronicle-layout"><div class="chronicle-header"><p class="kicker">YOUR LEGACY</p><h1>Chronicle</h1><p>Recorded expeditions, persistent essence, and relics available at the start of each climb.</p></div><section class="panel chronicle-panel">'+metaStats(meta)+'</section><section class="panel chronicle-panel challenge-record"><div><p class="kicker">ASCENDANT CHALLENGE</p><h2>'+ (meta.ascendantUnlocked?'The summit is yours':'A greater trial awaits')+'</h2><p class="muted">'+(meta.ascendantUnlocked?'Ascendant difficulty is available during character creation.':'Conquer a full campaign on Standard to unlock a harder climb.')+'</p></div><div class="challenge-record-stats"><div><strong>'+number(meta.campaignWins)+'</strong><span>Full campaign wins</span></div><div><strong>'+number(meta.ascendantWins)+'</strong><span>Ascendant wins</span></div></div></section><section class="panel chronicle-panel"><div class="panel-title"><div><h2>Starting relic collection</h2><p class="muted">Starter and milestone unlocks. Discover other relics within the Spire itself.</p></div><span class="tiny">'+ids.length+' unlocked</span></div><div class="chronicle-relics">'+entries(C.relics).filter(([id,r])=>r.starter||r.unlockFloor||ids.includes(id)).map(([id,r])=>'<div class="chronicle-relic '+(ids.includes(id)?'':'locked')+'">'+itemArt(cleanItem(id,r))+'<strong>'+esc(r.name)+'</strong><span class="rarity '+rarityClass(r.rarity)+'">'+(ids.includes(id)?esc(r.rarity):'Locked'+(r.unlockFloor?' · Floor '+r.unlockFloor:''))+'</span><p>'+esc(r.desc)+'</p></div>').join('')+'</div></section>'+btn('new','Start a new expedition','primary')+'</main>';}

  // The atlas is a read-only reference and never advances an expedition.
  const atlasTabs={regions:'Regions',enemies:'Bestiary',events:'Encounters',relics:'Relics',equipment:'Equipment',allies:'Allies'};
  function atlasRun(){return atlasReturn==='game'&&engine.run?engine.run:null}
  function atlasImage(src,title,role){return src?'<button type="button" class="atlas-image-button" data-ui="view-art" data-art-title="'+esc(title)+'" data-art-role="'+esc(role)+'" aria-label="'+esc('Enlarge '+title)+'"><img loading="lazy" decoding="async" src="'+esc(src)+'" alt="'+esc(title)+'"></button>':''}
  function atlasRegions(){
    const run=atlasRun(),acts=actsFor(run),act=acts[clamp(atlasAct,0,acts.length-1)],path=run?.path||[],boss=C.enemies?.[act.boss];
    return '<div class="atlas-act-tabs" role="group" aria-label="Select region">'+acts.map((a,i)=>btn('atlas-act:'+i,'<span>ACT '+(i+1)+'</span><strong>'+esc(a.name)+'</strong>','atlas-act-button act-'+(i+1)+(a===act?' selected':''),'aria-pressed="'+(a===act)+'"')).join('')+'</div><section class="atlas-region"><div class="atlas-region-cover">'+art(floorSpec(run,act.end).art,act.name,'atlas-cover-art')+'<div><p class="kicker">FLOORS '+act.start+'–'+act.end+'</p><h2>'+esc(act.name)+'</h2><p>'+esc(maxFloorOf(run)>36?act.expandedDesc||act.desc:act.desc)+'</p><span>Guardian · '+esc(guardianLabel(run,act))+'</span></div></div><div class="atlas-floor-grid">'+Array.from({length:act.end-act.start+1},(_,i)=>{
      const n=act.start+i,spec=floorSpec(run,n),p=path.find(x=>x.floor===n),current=run&&run.floor===n,upcoming=run?.phase==='route'&&run.floor+1===n,status=current?'Current floor':upcoming?'Next floor':p?'Visited':run?'Unvisited':'Chamber',isBoss=n===act.end;
      return '<article class="atlas-floor-card '+(current?'current ':'')+(p?'visited ':'')+(upcoming?'upcoming ':'')+(isBoss?'guardian':'')+'">'+atlasImage(spec.art,spec.name,'atlas-floor-'+n)+'<div class="atlas-card-body"><div class="atlas-card-meta"><span>FLOOR '+n+'</span><span>'+esc(isBoss?'◆ Guardian':status)+'</span></div><h3>'+esc(spec.name)+'</h3><p>'+esc(spec.desc)+'</p>'+(p?'<p class="atlas-visited">Visited · '+esc(p.label||p.kind)+'</p>':'')+'</div></article>';
    }).join('')+'</div></section>';
  }
  function atlasEntries(){
    const run=atlasRun(),path=run?.path||[],category=atlasTab;
    let data=[];
    if(category==='enemies')data=entries(C.enemies).map(([id,e])=>({id,name:e.name,desc:e.desc||e.description||'',art:e.art,tag:e.kind==='boss'?'Guardian':e.kind==='elite'?'Elite':'Creature',depth:e.minFloor,seen:path.some(p=>p.enemy===id),stats:[['Base HP',e.hp],['Base AC',e.ac],['Attack die','d'+e.die]]}));
    if(category==='events')data=(C.events||[]).map(e=>({id:e.id,name:e.title,desc:e.preview||e.story,art:e.art,tag:C.roomTypes?.[e.roomKind||'event']?.label||'Encounter',depth:e.minFloor,npc:e.npc,seen:path.some(p=>p.eventId===e.id)}));
    if(category==='relics')data=entries(C.relics).map(([id,e])=>({id,name:e.name,desc:e.desc,art:e.art,tag:e.rarity,depth:e.minFloor,classes:e.classOnly||e.class||e.classes?.join(', '),seen:run?.relics?.includes(id),sub:e.unlockFloor?'Starter unlock at floor '+e.unlockFloor:'',rarity:e.rarity}));
    if(category==='equipment')data=entries(C.equipment).map(([id,e])=>({id,name:e.name,desc:e.desc,art:e.art,tag:e.rarity+' · '+e.slot,depth:e.minFloor,classes:e.classOnly||e.class||e.classes?.join(', '),seen:run&&Object.values(run.equipment||{}).includes(id),rarity:e.rarity}));
    if(category==='allies')data=[...entries(C.pets).map(([id,e])=>({id,name:e.name,desc:e.desc,art:e.art,tag:'Pet',depth:e.minFloor,seen:run?.pet===id,stats:[['HP',e.hp],['AC',e.ac||12],['Base damage',e.damage]]})),...entries(C.companions).map(([id,e])=>({id,name:e.name,desc:e.desc,art:e.art,tag:'Companion',depth:e.minFloor,seen:run?.companions?.includes(id),stats:[['HP',e.hp],['AC',e.ac||12],['Base damage',e.damage]]}))];
    return data;
  }
  function atlasEntryGrid(){
    const items=atlasEntries(),q=atlasQuery.trim().toLowerCase(),visible=items.filter(e=>!q||[e.name,e.desc,e.tag,e.classes,e.npc?.name,e.npc?.role].some(x=>String(x||'').toLowerCase().includes(q)));
    return '<p class="atlas-count">'+visible.length+' of '+items.length+' entries'+(atlasTab==='enemies'?' · Base stats scale by depth and difficulty.':'')+'</p><div class="atlas-entry-grid">'+visible.map(e=>'<article class="atlas-entry-card '+(e.rarity?'rarity-'+rarityClass(e.rarity):'')+'">'+atlasImage(e.art,e.name,'atlas-'+atlasTab+'-'+e.id)+'<div class="atlas-card-body"><div class="atlas-card-meta"><span>'+esc(e.tag)+'</span>'+(e.depth?'<span>Floor '+e.depth+'+</span>':'')+'</div><h3>'+esc(e.name)+'</h3>'+(e.npc?'<p class="atlas-npc">'+esc(e.npc.name+' · '+(e.npc.role||'NPC'))+'</p>':'')+(e.classes?'<p class="atlas-npc">'+esc(e.classes)+' only</p>':'')+'<p>'+esc(e.desc)+'</p>'+(e.stats?'<dl class="atlas-stats">'+e.stats.map(([k,v])=>'<div><dt>'+esc(k)+'</dt><dd>'+esc(v)+'</dd></div>').join('')+'</dl>':'')+(e.sub?'<small>'+esc(e.sub)+'</small>':'')+(e.seen?'<span class="atlas-visited">✓ In this expedition</span>':'')+'</div></article>').join('')+'</div>'+(visible.length?'':'<p class="atlas-empty">No entries match that search.</p>');
  }
  function atlasScreen(){
    const run=atlasRun();
    return standardHeader(btn('atlas-back',atlasReturn==='game'?'Back to expedition':'Main menu','utility'))+'<main class="atlas-layout"><header class="atlas-header"><div><p class="kicker">EXPLORER’S REFERENCE</p><h1>Atlas &amp; codex</h1><p>Inspect the tower’s realms, denizens, treasures and allies. Contains discoveries you may not have encountered yet.</p></div>'+(run?'<div class="atlas-run-label"><span>YOUR EXPEDITION</span><strong>Floor '+number(run.floor)+' / '+maxFloorOf(run)+'</strong><small>'+esc(run.name)+'</small></div>':'')+'</header><nav class="atlas-nav" aria-label="Codex categories">'+entries(atlasTabs).map(([id,label])=>btn('atlas-tab:'+id,esc(label),'atlas-tab '+(atlasTab===id?'selected':''),'aria-pressed="'+(atlasTab===id)+'"')).join('')+'</nav>'+(atlasTab==='regions'?atlasRegions():'<section class="atlas-collection"><label class="atlas-search">Search '+esc(atlasTabs[atlasTab].toLowerCase())+'<input id="atlas-search" type="search" autocomplete="off" value="'+esc(atlasQuery)+'" placeholder="Search name, trait or description…"></label><div id="atlas-entries" aria-live="polite">'+atlasEntryGrid()+'</div></section>')+'</main>';
  }
  function devEncounterOptions(floor,kind){
    const f=number(floor,1),max=f>maxFloorOf(engine.run)?CAMPAIGN_MAX:maxFloorOf(engine.run);
    let pool=[];
    if(kind==='boss'){const act=C.acts.find(a=>f<=a.end);pool=(act?.bossPool||[act?.boss]).filter(id=>C.enemies[id]).map(id=>[id,C.enemies[id].name]);}
    else if(['combat','elite'].includes(kind)){pool=entries(C.enemies).filter(([id,e])=>e.kind===(kind==='combat'?'normal':'elite')&&f>=e.minFloor&&f<=e.maxFloor&&(max===CAMPAIGN_MAX||!e.expandedOnly)).map(([id,e])=>[id,e.name]);}
    else pool=C.events.filter(e=>(e.roomKind||'event')===kind&&f>=e.minFloor&&f<=e.maxFloor&&(max===CAMPAIGN_MAX||!e.expandedOnly)).map(e=>[e.id,e.title]);
    return option('','Random encounter',true)+pool.map(([id,name])=>option(id,name)).join('');
  }
  function refreshDevEncounters(){
    const select=$('#dev-encounter');if(select){const previous=select.value;select.innerHTML=devEncounterOptions($('#dev-floor')?.value,$('#dev-kind')?.value);if(Array.from(select.options).some(o=>o.value===previous))select.value=previous;}
  }
  function dialogHTML(){if(!dialog)return '';let content='',title='',footer='';
    if(dialog==='art'&&artViewer){title=artViewer.title;content='<img class="art-viewer-image" src="'+esc(artViewer.src)+'" alt="'+esc(artViewer.title)+'">';footer=btn('close','Back to expedition','secondary');}
    else if(dialog==='help'&&helpViewer){title=helpViewer.label;content='<p class="help-explanation">'+esc(helpViewer.detail)+'</p>';footer=btn('close','Done','primary');}
    else if(dialog==='volume'){title='Audio volume';content=volumeControls();footer=btn('close','Done','primary');}
    else if(dialog==='replace'){title='Start a new expedition?';content='<p>Your current expedition will end and its progress will be recorded. Your permanent unlocks are retained.</p>';footer=btn('close','Keep current game','secondary')+btn('confirm-new','End run & continue','danger');}
    else if(dialog==='dev'){
      title='Developer tools';
      if(!engine.devMode){content='<p>Enter a temporary testing sandbox. Jump to any floor, spawn a specific room, edit resources, force d20 rolls, or grant relics. None of these changes writes to your real save or unlocks.</p>';footer=btn('lab','Animation lab','secondary')+btn('close','Cancel','secondary')+btn('enterdev','Enter sandbox','primary');}
      else {
        const run=engine.run||{},roomList=['route',...Object.keys(C.roomTypes||{}),'reward','levelup','feat'];
        content='<p class="muted">You are editing an isolated developer expedition.</p><div class="dev-grid"><section><h3>Jump to a chamber</h3><div class="form-row"><label class="field">Floor<input id="dev-floor" type="number" min="1" max="'+CAMPAIGN_MAX+'" value="'+clamp(number(run.floor,1)||1,1,maxFloorOf(run))+'"></label><label class="field">Room type<select id="dev-kind">'+roomList.map(k=>option(k,C.roomTypes?.[k]?.label||({levelup:'Specialization choice',feat:'Feat choice'}[k])||k,k==='route')).join('')+'</select></label></div><label class="field">Specific encounter<select id="dev-encounter">'+devEncounterOptions(run.floor,'route')+'</select></label>'+btn('dev-jump','Jump to room','secondary')+'</section><section><h3>Force next player roll</h3><label class="field">D20 result<select id="dev-roll">'+option('normal','Normal random rolls',true)+option('pass','Guaranteed success')+option('fail','Guaranteed failure')+Array.from({length:20},(_,i)=>option(i+1,'Natural '+(i+1))).join('')+'</select></label>'+btn('dev-force','Apply next roll','secondary')+'</section><section class="wide"><h3>Resources</h3><div class="dev-resources">'+[['hp','Health'],['resolve','Resolve'],['gold','Gold'],['potions','Draughts'],['corruption','Corruption']].map(([id,label])=>'<label class="field">'+label+'<input id="dev-'+id+'" type="number" value="'+number(run[id])+'" min="0"></label>').join('')+'</div><div class="dev-buttons">'+btn('dev-apply','Apply values','secondary')+btn('dev-refill','Restore resources','secondary')+'</div></section><section class="wide"><h3>Relic testing</h3><div class="form-row"><select id="dev-relic" aria-label="Relic to grant">'+entries(C.relics).filter(([_,r])=>!(r.classOnly||r.class)||(r.classOnly||r.class)===run.class).map(([id,r])=>option(id,r.name+(r.classOnly?' ('+r.classOnly+')':''))).join('')+'</select>'+btn('dev-relic','Grant relic','secondary')+'</div></section></div>';
        footer=btn('lab','Animation lab','secondary')+btn('exitdev','Exit sandbox','danger')+btn('close','Return to test','primary');}
    }
    return '<div class="modal-overlay '+(dialog==='art'?'art-viewer-overlay':'')+'" data-dismiss="1"><section class="modal '+(dialog==='art'?'art-viewer-modal':'')+'" role="dialog" aria-modal="true" aria-labelledby="modal-title"><header><h2 id="modal-title">'+esc(title)+'</h2>'+btn('close','×','modal-close','aria-label="Close dialog"')+'</header><div class="modal-content">'+content+'</div><footer>'+footer+'</footer></section></div>';
  }
  function render(options={}){renderToken++;hideItemDetails();itemSpecs.clear();const oldScroll=window.scrollY;mount.innerHTML=({title:titleScreen,creation:creationScreen,game:gameScreen,chronicle:chronicleScreen,lab:labScreen,atlas:atlasScreen}[screen]||titleScreen)()+dialogHTML();updateMusic();if(options.top)window.scrollTo(0,0);else if(options.preserve)window.scrollTo(0,oldScroll);if(dialog)requestAnimationFrame(()=>$('.modal-close')?.focus({preventScroll:true}));}
  function announce(text){let n=$('#toast');if(n)n.remove();n=document.createElement('div');n.id='toast';n.className='toast';n.setAttribute('role','status');n.textContent=text;document.body.append(n);setTimeout(()=>n.remove(),2800);}
  // Capture the visible state before the engine resolves an action. The feedback
  // sequence may then reveal each actor's real consequences in chronological order.
  function makeStageContext(run,enemyArt,action,label){
    const actors={};
    if(run?.pet&&C.pets?.[run.pet]){const p=C.pets[run.pet];actors[p.name]={name:p.name,hp:run.petHp,max:p.hp,art:p.art};}
    for(const id of run?.companions||[]){const p=C.companions?.[id];if(p)actors[p.name]={name:p.name,hp:run.companionHp?.[id],max:p.hp,art:p.art};}
    if(run?.combat?.summon){const p=run.combat.summon;actors[p.name]={name:p.name,hp:p.hp,max:p.maxHP||p.hp,art:p.art};}
    const player={name:run?.name||'Adventurer',race:run?.race,class:run?.class,hp:run?.hp,max:run?.maxHP,art:portraitPath(run?.race,run?.class),portrait:true};
    const enemy={name:run?.combat?.name||'Training sentinel',hp:run?.combat?.hp,max:run?.combat?.maxHP,art:enemyArt||'art/iron-sentinel.webp'};
    const add=run?.combat?.add?{name:run.combat.add.name,hp:run.combat.add.hp,max:run.combat.add.maxHP,art:run.combat.add.art||C.enemies.boneguard.art}:null;
    return {player,enemy,actors,add,action,label,combat:!!run?.combat,victoryKind:run?.combat?.kind==='boss'&&run.floor>=maxFloorOf(run)?'summit':run?.combat?.kind||'normal'};
  }
  function changeDelta(data,label){
    const c=data?.changes?.find(ch=>String(ch.label).toLowerCase()===String(label).toLowerCase());return c?number(String(c.value).replace('−','-')):0;
  }
  function stageEffect(stage,d,ctx){
    if(!ctx)return '';
    let actor=ctx.player,target=ctx.enemy,kind='choice',amount=0,badge='',heroDelta=0,targetDelta=0;
    const hpDelta=changeDelta(d,'HP');
    if(stage.type==='enemy'){
      actor=ctx.enemy;target=d.target===ctx.enemy.name?ctx.enemy:d.target===ctx.player.name?ctx.player:ctx.actors[d.target]||{name:d.target||ctx.player.name,art:'art/icons/shield.webp'};
      kind=d.tone==='dread'?'dread':d.tone==='guard'?'guard':d.tone==='miss'?'miss':d.tone==='critical'?'critical':'hit';
      amount=number(d.damage);targetDelta=d.target===ctx.player.name?(Array.isArray(d.changes)?hpDelta:-amount):changeDelta(d,(d.target||'')+' HP')||-amount;
      badge=kind==='dread'?(d.resolveLoss?'−'+d.resolveLoss+' RESOLVE':'DREAD'):(kind==='guard'&&!amount?(/ENTRANCED/.test(d.title||'')?'ENTRANCED':'BLOCKED'):kind==='miss'?'MISSED':amount?'−'+amount+' HP':kind==='guard'?'GUARD':'HIT');
      if(d.tone==='buff'){target=ctx.enemy;kind=d.healed!==undefined?'heal':'guard';targetDelta=number(d.healed);badge=d.healed!==undefined?'+'+number(d.healed)+' HP':'EMPOWERED';}
      if(d.tone==='debuff'){target=ctx.player;kind='dread';targetDelta=hpDelta;badge='DEBUFFED';}
      if(d.tone==='summon'){target={name:d.summonName||'Reinforcement',art:d.summonArt||C.enemies.boneguard.art,hp:d.summonHP,max:d.summonHP};kind='summon';targetDelta=0;badge='SUMMONED';}
    }else if(stage.type==='ally'){
      actor=ctx.actors[d.actor]||{name:d.actor||'Ally',art:'art/echo-spirit.webp'};target=ctx.enemy;amount=number(d.damage);targetDelta=-amount;
      kind=d.tone==='miss'?'miss':d.tone==='critical'?'critical':'hit';badge=kind==='miss'?'MISSED':'−'+amount+' HP';
    }else if(stage.type==='player'&&ctx.combat){
      const attackingAdd=ctx.action==='strike-add'&&ctx.add;if(attackingAdd)target=ctx.add;
      const damage=Math.max(0,number(d.damage,-changeDelta(d,target.name+' HP')));
      if(damage>0||d.roll!=null&&d.targetLabel==='AC'){
        amount=damage;targetDelta=-amount;kind=d.tone==='failure'?'miss':d.tone==='critical'?'critical':damage?'hit':'miss';badge=kind==='miss'?'MISSED':'−'+amount+' HP';heroDelta=hpDelta;
        if(kind==='hit'&&(spellCues.includes(d.sfx||ctx.sfx)||((ctx.action==='special'||ctx.action==='technique')&&!(d.sfx||ctx.sfx)&&['Wizard','Warlock','Cleric','Bard','Paladin'].includes(ctx.player.class))))kind='cast';
      }else if(ctx.action==='summon'||/summon/i.test(d.title||'')){
        kind='summon';target=ctx.summon||{name:'Summoned ally',art:'art/echo-spirit.webp'};badge='SUMMONED';heroDelta=hpDelta;
      }else if(hpDelta>0||ctx.action==='potion'){
        kind='heal';target=ctx.player;targetDelta=hpDelta;badge=hpDelta>0?'+'+hpDelta+' HP':'FULL HP';
      }else if(hpDelta<0){
        kind='hit';target=ctx.player;targetDelta=hpDelta;badge='−'+Math.abs(hpDelta)+' HP';
      }else if(ctx.action==='guard'){
        kind='guard';target=ctx.player;badge='GUARDED';
      }else if(['special','technique','signature','racial'].includes(ctx.action)){
        kind=d.tone==='failure'?'miss':'cast';target=ctx.player;badge=d.tone==='failure'?'FAILED':'ABILITY';heroDelta=hpDelta;
      }else{
        kind='choice';target=ctx.player;badge=d.title||'ACTION';
      }
    }else if(stage.type==='player'&&hpDelta!==0){
      kind=hpDelta>0?'heal':'hit';target=ctx.player;targetDelta=hpDelta;badge=(hpDelta>0?'+':'−')+Math.abs(hpDelta)+' HP';
    }else if(stage.type==='selection'){kind='choice';target=ctx.player;badge='SELECTED';}
    else return '';
    if(!target)return '';
    const unit=(a,delta,role)=>{
      const has=Number.isFinite(a.hp)&&Number.isFinite(a.max)&&a.max>0,old=has?a.hp:0,now=has?clamp(old+delta,0,a.max):0,mx=has?a.max:1;
      // No future-state value is read from the live run.
      if(has)a.hp=now;
      return '<div class="fx-unit fx-'+role+'"><span class="fx-portrait">'+(a.portrait?playerPortrait(a.race,a.class,a.name):art(a.art,a.name))+(role==='target'?'<span class="fx-impact" aria-hidden="true"></span>':'')+'</span><strong>'+esc(a.name)+'</strong>'+(has?'<div class="fx-hp" aria-label="'+esc(a.name+' health '+now+' of '+mx)+'"><span style="--hp-before:'+old/mx*100+'%;--hp-after:'+now/mx*100+'%"></span></div><small>'+now+' / '+mx+' HP</small>':'')+'</div>';
    };
    const same=actor===target;
    const ahtml=same?'':unit(actor,heroDelta,'actor'),thtml=unit(target,targetDelta,'target');
    const spark=['critical','hit','cast','summon'].includes(kind)?'<span class="fx-spark s1"></span><span class="fx-spark s2"></span><span class="fx-spark s3"></span><span class="fx-spark s4"></span>':'';
    return '<div class="fx-scene fx-'+kind+(same?' fx-solo':'')+'" aria-label="'+esc(kind+' '+badge)+'">'+ahtml+'<div class="fx-path" aria-hidden="true">'+spark+'<span></span></div><div class="fx-receiver">'+thtml+'<span class="fx-float" aria-hidden="true">'+esc(badge)+'</span></div></div>';
  }

  const LAB_SOUNDS={sword:['Sword slash','A steel blade cuts the sentinel.'],blunt:['Hammer / blunt','A crushing blow dents the armor.'],bow:['Bow shot','An arrow strikes the sentinel.'],dagger:['Dagger','A quick dagger punctures a seam.'],fire:['Fire spell','A blast of flame scorches the sentinel.'],arcane:['Arcane spell','Arcane energy bursts against the sentinel.'],radiant:['Radiant spell','Holy light strikes the sentinel.'],shadow:['Shadow spell','Dark energy lashes the sentinel.'],nature:['Nature spell','Thorns strike the sentinel.'],thunder:['Thunder spell','A thunderclap shakes the sentinel.'],heal:['Healing magic','Silver light restores 8 hit points.'],enemy:['Enemy strike','The sentinel strikes Vanguard.']};
  const LAB_GROUPS=[
    {name:'Attack & spell sounds',entries:attackCues.map(cue=>['sound-'+cue,LAB_SOUNDS[cue][0],LAB_SOUNDS[cue][1]])},
    {name:'Player attack',entries:[['player-hit','Hit','Ordinary weapon impact'],['player-miss','Miss','Neutral roll → failed attack'],['player-crit','Critical hit','Natural 20 flourish']]},
    {name:'Enemy response',entries:[['enemy-hit','Receive hit','Health bar and damage'],['enemy-miss','Evade','Enemy misses the target'],['enemy-guard','Block','Guard absorbs the strike'],['enemy-crit','Receive critical','Critical enemy blow'],['dread','Dread pulse','Resolve & corruption loss']]},
    {name:'Allies & recovery',entries:[['ally','Ally attack','Companion strike'],['summon','Summon','Summon materializes'],['cast','Cast ability','Arcane damage effect'],['heal','Heal','Restore health'],['hp-loss','Lose HP','Non-combat injury']]},
    {name:'Choices & rewards',entries:[['pickup','Item pickup','Artifact reveal'],['selection','Select option','Choice confirmation'],['check-pass','Successful check','Skill roll passes'],['check-fail','Failed check','Skill roll fails']]}
  ];
  function labScreen(){
    return standardHeader(btn('lab-back','Back','utility'))+'<main class="lab-page"><section class="lab-heading"><div><p class="kicker">'+(testBuild?'TEST BUILD · ':'')+'ISOLATED PREVIEWS</p><h1>Animation lab</h1><p>Try the real game’s roll, impact, healing, loot and companion feedback without changing your expedition. No combat rolls or rewards are written to your save.</p></div><div class="lab-controls panel"><label class="field">Animation speed<select id="lab-speed">'+[[.5,'0.5× Slow'],[1,'1× Normal'],[1.5,'1.5× Fast'],[2,'2× Very fast']].map(([id,label])=>option(id,label,labSpeed===id)).join('')+'</select></label>'+btn('lab-replay',labLast?'Replay last preview':'Replay', 'secondary',labLast?'':'disabled')+'</div></section><div class="lab-preview panel"><div class="lab-preview-art">'+art('art/crypts.webp','Crypt chamber')+'<span class="lab-preview-label">TRAINING CHAMBER</span></div><div class="lab-preview-copy"><h2>Vanguard vs. Iron Sentinel</h2><p>Each preview uses deterministic example values. The roll stays neutral until reveal.</p><div class="lab-sample-meter"><span>Vanguard HP</span><strong>32 / 40</strong></div><div class="meter-track"><div class="meter-fill" style="width:80%;background:#b76e65"></div></div><div class="lab-sample-meter"><span>Sentinel HP</span><strong>42 / 48</strong></div><div class="meter-track"><div class="meter-fill" style="width:87.5%;background:#cfa375"></div></div></div></div><div class="lab-groups">'+LAB_GROUPS.map(g=>'<section class="panel lab-group"><h2>'+esc(g.name)+'</h2>'+g.entries.map(([id,label,desc])=>btn('lab-preview:'+id,'<span><strong>'+esc(label)+'</strong><small>'+esc(desc)+'</small></span><span aria-hidden="true">▶</span>','lab-control '+(labLast===id?'selected':'') )).join('')+'</section>').join('')+'</div><p class="muted">System reduced motion and the Music/SFX switches also apply to lab previews. Each result waits until you choose Next action or Continue. Select Skip sequence or press Escape to close.</p></main>';
  }
  function previewLab(id){
    if(!LAB_GROUPS.some(g=>g.entries.some(a=>a[0]===id)))return;
    labLast=id;render({preserve:true});
    const player={name:'Vanguard',race:'Human',class:'Fighter',hp:32,max:40,art:portraitPath('Human','Fighter'),portrait:true},enemy={name:'Iron Sentinel',hp:42,max:48,art:'art/iron-sentinel.webp'};
    const ctx={lab:true,combat:true,player,enemy,actors:{'Dawn Wisp':{name:'Dawn Wisp',hp:14,max:14,art:'art/dawn-wisp.webp'}},speed:labSpeed,action:'attack'};
    const ch=(label,value,tone='gain')=>({label,value,tone}),attack=(tone,roll,damage,title,story)=>({tone,roll,modifier:6,total:roll+6,target:15,targetLabel:'AC',damage,title,story,naturalRule:roll===20?'Natural 20: automatic hit and critical damage':null,changes:damage?[ch(enemy.name+' HP','−'+damage)]:[]});
    const enemyAttack=(tone,roll,damage,title,story)=>({tone,roll,modifier:5,total:roll+5,targetAC:15,target:player.name,actor:enemy.name,damage,title,story,changes:damage?[ch('HP','−'+damage,'loss')]:[]});
    const result=(tone,title,story,changes=[])=>({tone,title,story,changes});
    let r=null;
    if(id==='player-hit')r=attack('success',14,9,'ATTACK HIT','Your blade lands against the iron sentinel for 9 damage.');
    if(id==='player-miss')r=attack('failure',4,0,'ATTACK MISSED','Your blow glances off the sentinel’s armor.');
    if(id==='player-crit')r=attack('critical',20,21,'CRITICAL HIT','Your strike finds a fatal opening for 21 damage!');
    if(id==='enemy-hit')r={enemyAction:enemyAttack('hit',16,8,'ENEMY HIT','The sentinel strikes Vanguard for 8 damage.')};
    if(id==='enemy-miss')r={enemyAction:enemyAttack('miss',3,0,'ENEMY MISSES','You step clear of the sentinel’s strike.')};
    if(id==='enemy-guard')r={enemyAction:enemyAttack('guard',12,0,'ENEMY ATTACK BLOCKED','You deflect the blow with your guard.')};
    if(id==='enemy-crit')r={enemyAction:enemyAttack('critical',20,19,'ENEMY CRITICAL HIT','The sentinel breaks through for 19 damage.')};
    if(id.startsWith('enemy-'))ctx.only='enemy';
    if(id==='dread'){r={enemyAction:{tone:'dread',title:'DREAD PULSE',story:'A wave of dread drains your Resolve.',actor:enemy.name,target:player.name,damage:4,resolveLoss:3,corruptionGain:6,changes:[ch('Resolve','−3','loss'),ch('Corruption','+6','loss'),ch('HP','−4','loss')]}};ctx.only='enemy';}
    if(id==='ally'){r={alliedActions:[{...enemyAttack('hit',16,6,'ALLY HIT','Dawn Wisp deals 6 radiant damage.'),actor:'Dawn Wisp',target:enemy.name,changes:[ch(enemy.name+' HP','−6')]}]};ctx.only='ally';}
    if(id==='summon'){ctx.action='summon';ctx.summon={name:'Dawn Wisp',hp:14,max:14,art:'art/dawn-wisp.webp'};r=result('success','SUMMONED','A Dawn Wisp materializes beside you.',[ch('Resolve','−3','loss')]);}
    if(id==='cast'){ctx.action='special';ctx.sfx='arcane';ctx.player.class='Wizard';ctx.player.art=portraitPath(ctx.player.race,'Wizard');r=attack('success',16,14,'ARCANE STRIKE','A bolt of arcane light strikes for 14 damage.');}
    if(id==='heal'){ctx.action='potion';ctx.sfx='heal';r=result('success','DRAUGHT DRUNK','You restore 8 hit points.',[ch('HP','+8')]);}
    if(id==='hp-loss'){ctx.combat=false;r=result('failure','TRAP SPRUNG','You take 7 damage from the concealed trap.',[ch('HP','−7','loss')]);}
    if(id==='pickup'){ctx.combat=false;ctx.only='loot';const relicId=entries(C.relics).find(([_,x])=>String(x.rarity).toLowerCase()==='legendary')?.[0]||first(C.relics);r={...result('success','RELIC ACQUIRED','You found a gleaming artifact.'),acquired:[cleanItem(relicId,C.relics[relicId])]};}
    if(id==='selection'){ctx.combat=false;ctx.only='selection';r=result('choice','PASSAGE CHOSEN','You choose the path through the old crypt.');}
    if(id==='check-pass'||id==='check-fail'){ctx.combat=false;const pass=id==='check-pass',roll=pass?15:4;r={...result(pass?'success':'failure',pass?'CHECK PASSED':'CHECK FAILED',pass?'Your careful investigation reveals a hidden chamber.':'The delicate lock refuses to open.'),roll,modifier:3,total:roll+3,target:13,targetLabel:'DC'};}
    if(id.startsWith('sound-')){
      const cue=id.slice(6);ctx.sfx=cue;
      if(cue==='enemy'){ctx.only='enemy';r={enemyAction:{...enemyAttack('hit',16,8,'ENEMY HIT','The sentinel strikes Vanguard for 8 damage.'),sfx:cue}};}
      else if(cue==='heal'){ctx.action='special';r={...result('success','HEALING MAGIC',LAB_SOUNDS[cue][1],[ch('HP','+8')]),sfx:cue};}
      else {r={...attack('success',15,9,LAB_SOUNDS[cue][0].toUpperCase(),LAB_SOUNDS[cue][1]),sfx:cue};if(spellCues.includes(cue))ctx.action='special';}
    }
    showFeedback(r,ctx.combat,()=>{if(screen==='lab')render({preserve:true})},ctx);
  }

  function showFeedback(result,wasCombat,onDone,context={}){
    if(!result){onDone();return}
    const player=playerResult(result),rolled=x=>x?.roll!==undefined&&x?.roll!==null,playerSound=player.tone==='failure'||player.tone==='miss'?'failure':actionCue(player.sfx||context.sfx,player.tone==='choice'?'select':'success');
    const acquired=Array.isArray(result.acquired)?result.acquired:[],training=['SPECIALIZATION LEARNED','FEAT LEARNED'].includes(result.title);
    if(!context.lab&&context.phase!=='event'&&!wasCombat&&!rolled(player)&&!acquired.length&&!training&&!player.changes?.some(c=>c.label==='HP')){sfx(playerSound);onDone();return}
    // A no-roll purchase gets one reward reveal, rather than two near-identical popups.
    let stages=(!training&&(wasCombat||rolled(player)||context.lab||context.phase==='event'||player.changes?.some(c=>c.label==='HP')))?[{type:'player',data:player,sound:playerSound}]:[];
    if(result.alliedActions?.length)for(const data of result.alliedActions)stages.push({type:'ally',data,sound:data.tone==='miss'?'enemyMiss':actionCue(data.sfx,'success')});
    if(result.enemyAction){const data=result.enemyAction;stages.push({type:'enemy',data,sound:(data.tone==='miss'||(data.tone==='guard'&&number(data.damage)===0))?'enemyMiss':data.tone==='dread'?'enemyDread':actionCue(data.sfx,'enemyHit')});}
    if(wasCombat&&result.tone==='victory')stages.push({type:'resolution',data:{...result,roll:null,changes:result.changes},sound:'success'});
    if(acquired.length)stages.push({type:'loot',data:result,sound:'success'});
    if(training)stages.push({type:'training',data:result,sound:'success'});
    if(context.only==='selection')stages=[{type:'selection',data:result,sound:'select'}];else if(context.only)stages=stages.filter(s=>s.type===context.only);
    if(!stages.length){onDone();return;}
    const speed=context.speed||1;
    busy=true;const overlay=document.createElement('div');overlay.className='feedback-overlay turn-feedback';overlay.setAttribute('role','dialog');overlay.setAttribute('aria-modal','true');overlay.setAttribute('aria-label','Action results');overlay.innerHTML='<section class="feedback-card pending" aria-live="polite"><div class="feedback-progress"><p class="kicker" id="feedback-stage"></p><span id="feedback-count"></span></div><div id="feedback-visual"></div><h2 id="feedback-title"></h2><div id="feedback-detail"></div><div class="feedback-controls"><button type="button" class="primary" id="feedback-close" disabled>Continue</button><button type="button" class="text-button" id="feedback-skip">Skip sequence</button></div></section>';
    overlay.style.setProperty('--fx-speed',1/speed);
    document.body.append(overlay);mount.inert=true;
    const card=$('.feedback-card',overlay),stageTitle=$('#feedback-stage',overlay),stageCount=$('#feedback-count',overlay),visual=$('#feedback-visual',overlay),heading=$('#feedback-title',overlay),detail=$('#feedback-detail',overlay),nextBtn=$('#feedback-close',overlay),skipBtn=$('#feedback-skip',overlay);
    const motion=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
    let index=0,ticker=0,revealTimer=0,closed=false;
    function clearTimers(){clearTimeout(revealTimer);clearInterval(ticker);}
    function finish(){if(closed)return;closed=true;clearTimers();overlay.remove();mount.inert=false;busy=false;onDone();}
    function next(){if(closed)return;clearTimers();if(index+1>=stages.length)finish();else{index++;showStage()}}
    function showStage(){
      clearTimers();card.scrollTop=0;const stage=stages[index],d=stage.data,isEnemy=stage.type==='enemy',isAllies=stage.type==='ally',isLoot=stage.type==='loot',isTraining=stage.type==='training',isRolled=!isLoot&&rolled(d);
      // No outcome-dependent classes, text, sequence length or button label during the roll.
      card.className='feedback-card pending';overlay.className='feedback-overlay turn-feedback pending';
      stageTitle.textContent=isEnemy?'ENEMY TURN':isAllies?'ALLY TURN':stage.type==='resolution'?'ENCOUNTER COMPLETE':isLoot?'REWARD':isTraining?'LEVEL UP':stage.type==='selection'?'CHOICE CONFIRMED':wasCombat?'YOUR TURN':isRolled?'D20 CHECK':'ACTION';
      stageCount.textContent='';heading.textContent=isRolled?(isEnemy?'Enemy is rolling…':isAllies?'Ally is rolling…':'Rolling…'):(isLoot?'Claiming your reward…':isTraining?(d.title==='FEAT LEARNED'?'Learning your feat…':'Learning your specialization…'):isAllies?'Allies are acting…':'Resolving action…');
      detail.innerHTML='';nextBtn.disabled=true;nextBtn.textContent='Continue';
      visual.innerHTML=isRolled?'<div class="die-visual '+(motion?'':'rolling')+'"><span id="die-value">14</span></div>':'<div class="feedback-emblem neutral-emblem" aria-hidden="true">·</div>';
      const die=$('#die-value',overlay);let i=0,seq=[14,6,19,3,12,17,2,9,16,4];if(isRolled&&!motion){sfx('roll');ticker=setInterval(()=>{if(die)die.textContent=seq[i++%seq.length]},Math.max(24,58/speed));}
      const reveal=()=>{
        if(closed)return;clearInterval(ticker);
        if(die)die.textContent=d.roll;$('.die-visual',overlay)?.classList.remove('rolling');
        // All color, sounds, impact and exact outcome are introduced in the same reveal.
        card.className='feedback-card revealed '+(isEnemy?'enemy-feedback enemy-tone-'+enemyTone(d.tone):isAllies?'allied-feedback '+(d.tone==='miss'?'failure':d.tone==='critical'?'critical':'success'):isLoot?'loot-feedback success rarity-'+rarityClass(acquired[0]?.rarity):isTraining?'training-feedback success':toneClass(d.tone));
        overlay.className='feedback-overlay turn-feedback revealed';stageCount.textContent='Action '+(index+1)+' of '+stages.length;nextBtn.textContent=index+1<stages.length?'Next action':'Continue';
        if(isLoot){visual.innerHTML='<span class="loot-reveal-spark" aria-hidden="true">✦</span>';heading.textContent=acquired.length===1?(acquired[0].kind==='weapon'||acquired[0].kind==='armor'?'Equipment acquired':acquired[0].kind==='relic'?'Relic acquired':'Reward acquired'):'Loot acquired';
          detail.innerHTML=acquisitionHTML(acquired)+(d.story?'<p>'+esc(d.story)+'</p>':'')+changesHTML(d.changes);nextBtn.textContent='Claim & continue';}
        else if(isTraining){visual.innerHTML='<div class="training-result-emblem">'+icon('experience')+'</div>';heading.textContent=d.title||'Specialization learned';detail.innerHTML='<p>'+esc(d.story||'')+'</p>'+changesHTML(d.changes);nextBtn.textContent='Continue ascent';if(!motion)card.classList.add('reward-pulse');}
        else if(isAllies){if(!isRolled)visual.innerHTML='<div class="feedback-emblem allies-emblem" aria-hidden="true">✦</div>';heading.textContent=(d.actor||'Ally')+(d.tone==='miss'?' misses':d.tone==='critical'?' lands a critical':' hits');detail.innerHTML=enemyActor(d)+mathHTML(d,true)+'<p>'+esc(d.story||'')+'</p>'+changesHTML(d.changes);}
        else{
          heading.textContent=d.title||'Result';
          if(isEnemy){if(!isRolled)visual.innerHTML='<div class="feedback-emblem enemy-emblem" aria-hidden="true">'+enemyResultSymbol(d.tone)+'</div>';detail.innerHTML=enemyActor(d)+enemyImpact(d)+mathHTML(d,true)+'<p>'+esc(d.story||'')+'</p>'+changesHTML(d.changes);
            if(!motion&&!['miss','guard','buff','summon'].includes(d.tone))overlay.classList.add(['dread','debuff'].includes(d.tone)?'dread-flash':'enemy-flash');if(!motion&&(d.tone==='hit'||d.tone==='critical'))card.classList.add('impact-shake');
          }else{if(!isRolled)visual.innerHTML='<div class="feedback-emblem" aria-hidden="true">'+resultSymbol(d.tone)+'</div>';detail.innerHTML=mathHTML(d)+'<p>'+esc(d.story||'')+'</p>'+changesHTML(d.changes);if(!motion&&['success','critical','victory'].includes(d.tone))card.classList.add('reward-pulse');}
        }
        const fx=stageEffect(stage,d,context);if(fx)detail.insertAdjacentHTML('afterbegin',fx);
        nextBtn.disabled=false;if(stage.type==='resolution'){if(!startVictoryMusic(victoryKind(context,d)))sfx(stage.sound);}else sfx(stage.sound);
        // Only an explicit player action advances or closes the sequence.
        if(document.activeElement===skipBtn||document.activeElement===document.body)nextBtn.focus({preventScroll:true});
      };
      revealTimer=setTimeout(reveal,motion?0:(isRolled?560:110)/speed);
    }
    nextBtn.onclick=()=>{if(!nextBtn.disabled)next()};skipBtn.onclick=finish;
    overlay.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();finish()}else if(e.key==='Tab'){const enabled=[nextBtn,skipBtn].filter(b=>!b.disabled);if(e.shiftKey&&document.activeElement===enabled[0]){e.preventDefault();enabled.at(-1).focus()}else if(!e.shiftKey&&document.activeElement===enabled.at(-1)){e.preventDefault();enabled[0].focus()}}});
    skipBtn.focus({preventScroll:true});showStage();
  }
  function focusActions(){const panel=$('#room-actions');if(!panel)return;panel.focus({preventScroll:true});const intent=$('.enemy-intent');if(intent){const top=intent.getBoundingClientRect().top;if(top<90||panel.getBoundingClientRect().bottom>window.innerHeight)intent.scrollIntoView({block:'start',behavior:'instant'});}else{const rect=panel.getBoundingClientRect();if(rect.top<80||rect.bottom>window.innerHeight)panel.scrollIntoView({block:'nearest',behavior:'instant'});}}
  function execute(id){
    if(busy||screen!=='game')return;const v=engine.getView(),priorPhase=v.phase,selected=v.options?.find(o=>String(o.id)===id);if(!selected||selected.disabled)return;
    hideItemDetails();sfx('select');busy=true;
    const stageContext=makeStageContext(v.run,v.art,selected.id,selected.label);stageContext.phase=priorPhase;stageContext.sfx=selected.sfx;
    const clicked=Array.from(mount.querySelectorAll('[data-ui^="act:"]')).find(e=>e.dataset.ui==='act:'+id);
    clicked?.classList.add('choice-picked');clicked?.setAttribute('aria-busy','true');mount.querySelectorAll('[data-ui^="act:"]').forEach(e=>{if(e!==clicked)e.classList.add('choice-unpicked')});
    const motion=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
    setTimeout(()=>{try{
      const next=engine.act(id)||engine.getView(),result=next.result||engine.getView().result;
      if(id==='summon'){const p=C.classes?.[v.run?.class]?.summon||next.run?.combat?.summon;if(p){stageContext.summon={name:p.name,hp:p.hp,max:p.maxHP||p.hp,art:p.art};stageContext.actors[p.name]=stageContext.summon;}}
      showFeedback(result,priorPhase==='combat',()=>{busy=false;render({preserve:priorPhase===next.phase,top:priorPhase!==next.phase});liveView=next;
        if(priorPhase==='combat'&&next.phase==='combat')focusActions();else if(!result?.acquired?.length&&!result?.roll&&priorPhase!=='combat'){const latest=$('#latest-result');if(latest)latest.focus({preventScroll:true});else announce('Selected: '+selected.label);}
        else $('#latest-result')?.focus({preventScroll:true});
      },stageContext);
    }catch(error){console.error(error);busy=false;mount.inert=false;announce('That action could not be completed. Your expedition has been preserved.');render();}},motion?0:200);
  }
  function beginCreation(){draft=newDraft();step=0;screen='creation';dialog='';render({top:true})}
  function startRun(){if(!draft.name.trim()){step=0;render({top:true});setError('Enter a character name.');return;}if(!validScores()){step=1;render({top:true});setError('Finish assigning all six ability scores.');return;}try{mobilePane='encounter';mobileControlsOpen=false;engine.newRun({name:draft.name.trim(),race:draft.race,class:draft.class,background:draft.background,base:baseScores(),abilityMethod:draft.abilityMethod,startingRelic:draft.starter||undefined,difficulty:draft.difficulty});screen='game';dialog='';render({top:true});sfx('success');}catch(e){console.error(e);setError('Could not begin this expedition. Check your character information.');}}
  function handle(action,trigger){
    if(!action||busy)return;wakeAudio();
    if(action.startsWith('act:')){execute(action.slice(4));return;}
    if(action==='view-art'){const img=trigger?.querySelector('img');if(img){artViewer={title:trigger.dataset.artTitle,src:img.currentSrc||img.src,role:trigger.dataset.artRole};dialog='art';render({preserve:true})}return;}
    if(action==='mobile-controls'){mobileControlsOpen=!mobileControlsOpen;render({preserve:true});$('.mobile-controls-toggle')?.focus({preventScroll:true});return;}
    if(action.startsWith('mobile-pane:')){const pane=action.slice('mobile-pane:'.length);if(mobilePanes[pane]){mobilePane=pane;mobileControlsOpen=false;render({top:true});Array.from(mount.querySelectorAll('.mobile-nav-button')).find(b=>b.dataset.ui===action)?.focus({preventScroll:true});}return;}
    if(action==='help'){helpViewer={label:trigger?.dataset.helpLabel||'Help',detail:trigger?.dataset.helpDetail||''};dialog='help';render({preserve:true});return;}
    if(action==='jump-actions'){focusActions();return;}
    if(action==='volume'){dialog='volume';render({preserve:true});return;}
    if(action==='music'){audioPref.music=!audioPref.music;saveAudio();updateMusic();render({preserve:true});return;}
    if(action==='sfx'){audioPref.sfx=!audioPref.sfx;saveAudio();if(!audioPref.sfx)Object.values(effects).forEach(a=>a.pause());else sfx('select');render({preserve:true});return;}
    sfx('select');
    if(action==='lab'){if(screen!=='lab')labReturn=screen;screen='lab';dialog='';render({top:true});return;}
    if(action==='lab-back'){screen=labReturn;dialog='';render({top:true});return;}
    if(action==='lab-replay'){if(labLast)previewLab(labLast);return;}
    if(action.startsWith('lab-preview:')){previewLab(action.slice(12));return;}
    if(action==='atlas'){atlasReturn=screen==='game'?'game':'title';atlasTab='regions';atlasQuery='';atlasAct=atlasReturn==='game'?Math.max(0,actsFor(engine.run).findIndex(a=>a.end>=floorNumber(engine.getView()))):0;screen='atlas';dialog='';render({top:true});return;}
    if(action==='atlas-back'){screen=atlasReturn;dialog='';render({top:true});return;}
    if(action.startsWith('atlas-tab:')){const id=action.slice(10);if(atlasTabs[id]){atlasTab=id;atlasQuery='';render({preserve:true});}return;}
    if(action.startsWith('atlas-act:')){atlasAct=clamp(number(action.slice(10)),0,actsFor(atlasRun()).length-1);render({preserve:true});return;}
    if(action==='title'){screen='title';dialog='';render({top:true});return;}
    if(action==='chronicle'){screen='chronicle';dialog='';render({top:true});return;}
    if(action==='continue'){mobilePane='encounter';mobileControlsOpen=false;screen='game';dialog='';render({top:true});return;}
    if(action==='new'){if(activeRun()){dialog='replace';render({preserve:true})}else beginCreation();return;}
    if(action==='confirm-new'){engine.abandon();beginCreation();return;}
    if(action==='close'){const role=dialog==='art'?artViewer?.role:null,help=dialog==='help'?helpViewer:null;dialog='';render({preserve:true});if(help)Array.from(mount.querySelectorAll('[data-ui="help"]')).find(e=>e.dataset.helpLabel===help.label&&e.dataset.helpDetail===help.detail)?.focus({preventScroll:true});if(role)Array.from(document.querySelectorAll('[data-art-role]')).find(e=>e.dataset.artRole===role)?.focus({preventScroll:true});return;}
    if(action==='prev'){step=Math.max(0,step-1);render({top:true});return;}
    if(action==='next'){if(step===0&&!draft.name.trim()){setError('Give your adventurer a name before continuing.');$('#name-input')?.focus();return;}if(step===1&&!validScores()){setError('Assign six valid scores before continuing.');return;}if(step<2){step++;render({top:true})}else startRun();return;}
    if(action.startsWith('class:')){draft.class=action.slice(6);if(!starterRelics(draft.class).includes(draft.starter))draft.starter=starterRelics(draft.class)[0]||'';render({preserve:true});return;}
    if(action.startsWith('method:')){draft.abilityMethod=action.slice(7);render({preserve:true});return;}
    if(action.startsWith('starter:')){draft.starter=action.slice(8);render({preserve:true});return;}
    if(action.startsWith('difficulty:')){const id=action.slice(11);draft.difficulty=id==='ascendant'&&engine.meta?.ascendantUnlocked?'ascendant':'normal';render({preserve:true});return;}
    if(action==='roll-next'){const i=draft.rolls.findIndex(x=>!x);if(i>=0){rollOne(i);sfx('roll');render({preserve:true});}return;}
    if(action==='roll-all'){if(draft.rolls.every(Boolean)){draft.rolls=Array(6).fill(null);draft.rollOrder=[];}fillRolls();sfx('roll');render({preserve:true});return;}
    if(action.startsWith('point:')){const [,i,d]=action.split(':');const idx=Number(i),delta=Number(d),next=clamp(draft.buy[idx]+delta,8,15);if(spent()-pointCost[draft.buy[idx]]+pointCost[next]<=27)draft.buy[idx]=next;render({preserve:true});return;}
    if(action==='dev'){dialog='dev';render({preserve:true});return;}
    if(action==='enterdev'){previousDevScreen=screen;engine.enterDev();mobilePane='encounter';mobileControlsOpen=false;screen='game';dialog='dev';render({top:true});return;}
    if(action==='exitdev'){engine.exitDev();screen=previousDevScreen==='game'&&engine.run?'game':'title';dialog='';render({top:true});announce('Sandbox discarded. Your normal save is unchanged.');return;}
    if(action==='save'){try{engine.save();announce(engine.devMode?'Sandbox changes are temporary.':'Expedition saved.');}catch{announce('Save unavailable on this browser.');}return;}
    if(action==='dev-jump'){const floor=clamp(number($('#dev-floor')?.value,1),1,CAMPAIGN_MAX),kind=$('#dev-kind')?.value||'route',id=$('#dev-encounter')?.value||'';engine.devJump(floor,kind,id);mobilePane='encounter';mobileControlsOpen=false;dialog='';screen='game';render({top:true});return;}
    if(action==='dev-force'){const value=$('#dev-roll')?.value;engine.devRoll(value==='normal'?null:value==='pass'||value==='fail'?value:Number(value));dialog='';render({preserve:true});announce('Next player roll: '+(value==='normal'?'random':value));return;}
    if(action==='dev-apply'){const values={};for(const key of ['hp','resolve','gold','potions','corruption'])values[key]=number($('#dev-'+key)?.value);engine.devSet(values);render({preserve:true});announce('Sandbox resources updated.');return;}
    if(action==='dev-refill'){engine.devRefill();render({preserve:true});announce('Sandbox resources restored.');return;}
    if(action==='dev-relic'){const id=$('#dev-relic')?.value;if(id)engine.devGiveRelic(id);render({preserve:true});announce('Sandbox relic granted.');return;}
  }
  mount.addEventListener('pointerover',e=>{const trigger=e.target.closest('[data-item-key]');if(!smallScreen()&&trigger&&e.pointerType!=='touch'&&!itemPinned&&hoverItem!==trigger)showItemDetails(trigger)});
  mount.addEventListener('pointerout',e=>{const trigger=e.target.closest('[data-item-key]');if(trigger===hoverItem&&!itemPinned&&!trigger?.contains(e.relatedTarget)&&document.activeElement!==trigger)hideItemDetails()});
  mount.addEventListener('focusin',e=>{const trigger=e.target.closest('[data-item-key]');if(!smallScreen()&&trigger&&(!itemPinned||hoverItem!==trigger))showItemDetails(trigger)});
  mount.addEventListener('focusout',e=>{if(e.target===hoverItem&&!itemPinned&&!e.target.contains(e.relatedTarget))hideItemDetails()});
  document.addEventListener('click',e=>{if(e.target.closest('.inspect-close'))hideItemDetails()});
  document.addEventListener('pointerdown',e=>{if(hoverItem&&!hoverItem.contains(e.target)&&!itemPopover?.contains(e.target))hideItemDetails()});
  window.addEventListener('resize',()=>{if(itemPopover)placeItemDetails()});
  window.addEventListener('scroll',()=>{if(itemPopover){if(itemPinned)placeItemDetails();else hideItemDetails()}},{passive:true,capture:true});
  mount.addEventListener('click',e=>{const itemTrigger=e.target.closest('[data-item-key]');if(itemTrigger){e.preventDefault();showItemDetails(itemTrigger,true);return;}const trigger=e.target.closest('[data-ui]');if(trigger&&!trigger.disabled){e.preventDefault();handle(trigger.dataset.ui,trigger);}else if(e.target.matches('[data-dismiss]')){handle('close');}});
  document.addEventListener('error',e=>{const img=e.target;if(img instanceof HTMLImageElement&&img.dataset.fallback){const fallback=img.dataset.fallback;delete img.dataset.fallback;img.src=fallback;}},true);
  mount.addEventListener('input',e=>{if(e.target.id==='dev-floor'){refreshDevEncounters();return;}if(e.target.dataset.audioVolume){setAudioVolume(e.target.dataset.audioVolume,e.target.value);const output=$('#'+e.target.id+'-value');if(output)output.textContent=Math.round(audioPref[e.target.dataset.audioVolume]*100)+'%';return;}if(e.target.id==='atlas-search'){atlasQuery=e.target.value;const target=$('#atlas-entries');if(target)target.innerHTML=atlasEntryGrid();return;}if(e.target.dataset.draft==='name'){draft.name=e.target.value;const h=$('.creation-preview-title h2');if(h)h.textContent=draft.name.trim()||'Unnamed adventurer';}else if(e.target.dataset.manual!==undefined){const val=e.target.value;const i=Number(e.target.dataset.manual);draft.manual[i]=val===''?null:Number(val);const total=chStatValue(i),card=e.target.closest('.score-card');if(card){$('.score-value strong',card).textContent=total??'—';$('.score-value span',card).textContent=(total===null?'—':signed(bonus(total)))+' MOD';}const summary=$('.creation-summary');if(summary)summary.outerHTML=creationSummary();}});
  mount.addEventListener('change',e=>{const target=e.target;if(['dev-floor','dev-kind'].includes(target.id)){refreshDevEncounters();return;}if(target.id==='lab-speed'){labSpeed=clamp(number(target.value,1),.5,2);return;}if(target.dataset.draft&&target.dataset.draft!=='name'){draft[target.dataset.draft]=target.value;render({preserve:true});}else if(target.dataset.assign){const [type,i]=target.dataset.assign.split(':');swap(type==='array'?draft.arrayOrder:draft.rollOrder,Number(i),Number(target.value));render({preserve:true});}else if(target.dataset.manual!==undefined){draft.manual[Number(target.dataset.manual)]=target.value===''?null:Number(target.value);}});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&itemPopover){e.preventDefault();hideItemDetails();return;}if(e.key==='Escape'&&dialog){handle('close');}else if(dialog&&e.key==='Tab'){const f=Array.from(document.querySelectorAll('.modal button:not(:disabled), .modal input:not(:disabled), .modal select:not(:disabled)'));if(!f.length)return;if(e.shiftKey&&document.activeElement===f[0]){e.preventDefault();f.at(-1).focus()}else if(!e.shiftKey&&document.activeElement===f.at(-1)){e.preventDefault();f[0].focus();}}});
  render({top:true});
})();
