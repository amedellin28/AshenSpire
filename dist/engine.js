/* The Ashen Spire — independent, deterministic, DOM-free roguelite engine. */
(() => {
  'use strict';
  const TEST_BUILD=globalThis.SPIRE_TEST_BUILD!==false;
  const RUN_KEY=TEST_BUILD?'ashen-spire-test-run-v1':'ashen-spire-run-v1', META_KEY=TEST_BUILD?'ashen-spire-test-meta-v1':'ashen-spire-meta-v1';
  const C=()=>globalThis.SPIRE_CONTENT;
  const clamp=(v,min,max)=>Math.min(max,Math.max(min,Number(v)||0));
  const whole=(v,min,max)=>Math.round(clamp(v,min,max));
  const clone=x=>x==null?x:JSON.parse(JSON.stringify(x));
  const mod=value=>Math.floor((value-10)/2);
  const signed=n=>(n>=0?'+':'')+n;
  const terminal=phase=>phase==='victory'||phase==='defeat';
  const vals=obj=>Object.keys(obj||{});
  const item=(id,label,description='',tag='',disabled=false,extra={})=>({id,label,description,tag,disabled:!!disabled,...extra});
  // The test branch owns a separate storage namespace; imported older runs retain their original length.
  const CAMPAIGN_FLOORS=60,LEGACY_FLOORS=10,PREVIOUS_FLOORS=15,LONG_LEGACY_FLOORS=36;
  const TACTIC_LABELS={ward:'Raise defenses',rally:'Empower next attacks',mend:'Recover health',weaken:'Weaken hero',expose:'Expose hero',poison:'Inflict poison',summon:'Summon reinforcement'};
  const ADD_NAMES={'ossuary-bell':'Buried Hand','mycelial-regent':'Sproutling','orrery-wyrm':'Clockwork Servitor','vial-empress':'Living Reagent','mirror-matron':'Mirror Duplicate','coral-regent':'Coral Hatchling','star-spinner':'Starling Brood','ash-rat-pack':'Ash Rat','ember-moth':'Ember Larva','eclipse-legionary':'Spectral Legionary','gravewarden':'Grave Thrall','astral-architect':'Astral Familiar','mirror-harrier':'Glass Reflection','drowned-cantor':'Drowned Acolyte','salt-leviathan':'Brine Spawn','null-weaver':'Void Spider','hollow-emperor':'Nameless Guard'};
  const ADD_ART={'ossuary-bell':'boneguard','mycelial-regent':'sporeling','orrery-wyrm':'elite-construct','vial-empress':'glass-salamander','mirror-matron':'mirror-harrier','coral-regent':'reef-crab','star-spinner':'null-weaver','ash-rat-pack':'ash-rat-pack','ember-moth':'ember-moth','eclipse-legionary':'eclipse-legionary','gravewarden':'boneguard','astral-architect':'prism-sentinel','mirror-harrier':'mirror-harrier','drowned-cantor':'brine-revenant','salt-leviathan':'reef-crab','null-weaver':'null-weaver','hollow-emperor':'moonbone-stalker'};
  const EVENT_KINDS=['event','trap','shrine','forge','camp','rift','library','alchemy','trial'];
  const CLASS_COMBAT={
    Fighter:{uses:2,primary:'Shield Break',technique:'Brace & Riposte',cost:2},
    Ranger:{uses:3,primary:'Pinning Shot',technique:'Hunter’s Volley',cost:2},
    Rogue:{uses:3,primary:'Veiled Strike',technique:'Smoke Step',cost:2},
    Cleric:{uses:2,primary:'Votive Flame',technique:'Mend & Ward',cost:3},
    Wizard:{uses:3,primary:'Glassbolt',technique:'Arcane Ward',cost:2},
    Warlock:{uses:3,primary:'Black Sun',technique:'Blood Pact',cost:2},
    Paladin:{uses:3,primary:'Oathfire',technique:'Consecrate',cost:2},
    Bard:{uses:2,primary:'Resonant Verse',technique:'Anthem of Courage',cost:2}
  };
  const LEGACY_ABILITY={Fighter:'Deal 12 base damage on a hit; guard against the enemy’s retaliation.',Ranger:'A focused special attack dealing 13 base damage on a hit.',Rogue:'Gain an additional hit bonus and deal 14 base damage on a hit.',Cleric:'Deal 11 base damage and restore 2 resolve.',Wizard:'A potent spell dealing 17 base damage on a hit.',Warlock:'Requires 1 resolve; adds 2 corruption and deals 17 base damage.',Paladin:'Deal 13 base damage and restore 4 health.',Bard:'Deal 12 base damage and restore 2 resolve.'};
  const AGILE_CASTERS=['Ranger','Rogue','Wizard','Warlock','Bard'];
  const PERKS={
    precision:{name:'Precision',desc:'+1 to all your attack rolls. Makes your standard and class attacks more reliable.',maxRank:2},
    power:{name:'Martial Power',desc:'+1 damage on every successful weapon or class attack.',maxRank:2},
    fortitude:{name:'Iron Constitution',desc:'+6 maximum HP and restore 6 HP immediately.',maxRank:2},
    armor:{name:'Armor Training',desc:'+1 base armor class. Enemies must beat the new armor class to hit you.',maxRank:2},
    focus:{name:'Inner Focus',desc:'+2 maximum resolve and restore 2 resolve immediately.',maxRank:2},
    mastery:{name:'Battle Mastery',desc:'+1 class ability use per encounter.',maxRank:1},
    executioner:{name:'Executioner',desc:'+3 damage to your critical hits.',maxRank:2,minLevel:12,expandedOnly:true},
    bond:{name:'Unbroken Bond',desc:'+2 damage on each pet, companion and summon hit.',maxRank:2,minLevel:12,expandedOnly:true},
    purification:{name:'Purifying Spirit',desc:'Remove 2 corruption after each combat victory.',maxRank:2,minLevel:12,expandedOnly:true},
    medicine:{name:'Draught Mastery',desc:'Restore an extra 3 HP each time you drink a healing draught.',maxRank:2,minLevel:12,expandedOnly:true}
  };
  // Milestone talents belong to your class; feats are a separate, one-time
  // decision at the tabletop-inspired levels 4, 8, 12 and 16.
  const FEAT_LEVELS=[4,8,12,16];
  const CLASS_FEATURES={
    Fighter:[
      {id:'second-wind',level:5,name:'Second Wind',description:'Your first Shield Break each battle restores up to 4 HP, even on a miss.'},
      {id:'combat-superiority',level:9,name:'Combat Superiority',description:'Shield Break and your signature attack each deal 3 extra damage.'},
      {id:'veteran-momentum',level:13,name:'Veteran’s Momentum',description:'Begin every battle with 1 Momentum.'}
    ],
    Ranger:[
      {id:'deadly-quarry',level:5,name:'Deadly Quarry',description:'Marked prey takes 2 additional damage from your attacks.'},
      {id:'volley-expert',level:9,name:'Volley Expert',description:'Hunter’s Volley deals 5 additional damage.'},
      {id:'relentless-pursuit',level:13,name:'Relentless Pursuit',description:'Restore 3 HP and 2 extra Resolve after every combat victory.'}
    ],
    Rogue:[
      {id:'sneak-attack',level:5,name:'Expert Backstab',description:'Backstab deals 5 additional damage.'},
      {id:'cunning-action',level:9,name:'Cunning Action',description:'Smoke Step costs 1 less Resolve (minimum 1).'},
      {id:'uncanny-evasion',level:13,name:'Uncanny Evasion',description:'Reduce damage from guarded physical attacks against you by another 2.'}
    ],
    Cleric:[
      {id:'blessed-restoration',level:5,name:'Blessed Restoration',description:'Cure Wounds heals 4 more HP; Votive Flame hits restore 2 extra HP.'},
      {id:'channel-divinity',level:9,name:'Channel Divinity',description:'Cure Wounds costs 2 Resolve instead of 3, in and out of combat.'},
      {id:'radiant-bulwark',level:13,name:'Radiant Bulwark',description:'Cure Wounds guards you against the enemy’s response.'}
    ],
    Wizard:[
      {id:'empowered-evocation',level:5,name:'Empowered Evocation',description:'Glassbolt and Cinder Orb each deal 3 additional damage.'},
      {id:'arcane-recovery',level:9,name:'Arcane Recovery',description:'Gain 1 additional spell use in every encounter.'},
      {id:'sustained-flame',level:13,name:'Sustained Flame',description:'Cinder Orb burns for 4 damage across each of your next 3 actions instead of 3 across 2.'}
    ],
    Warlock:[
      {id:'hunger-pact',level:5,name:'Hunger of the Pact',description:'Black Sun hits restore 3 additional HP.'},
      {id:'eldritch-surge',level:9,name:'Eldritch Surge',description:'Witchmark grants +6 damage and inflicts −4 enemy physical hit instead of +4 and −3.'},
      {id:'pact-mastery',level:13,name:'Pact Mastery',description:'Blood Pact empowers your next 3 attacks instead of 2.'}
    ],
    Paladin:[
      {id:'aura-resolve',level:5,name:'Aura of Resolve',description:'Oathfire hits and Consecrate each restore 3 additional HP.'},
      {id:'improved-smite',level:9,name:'Improved Divine Smite',description:'Judgment deals 6 additional damage and purges 8 corruption instead of 6.'},
      {id:'unbroken-vow',level:13,name:'Unbroken Vow',description:'Begin every battle with 2 Conviction instead of 1.'}
    ],
    Bard:[
      {id:'song-valor',level:5,name:'Song of Valor',description:'Anthem grants 2 extra damage to yourself and every ally.'},
      {id:'font-inspiration',level:9,name:'Font of Inspiration',description:'Begin every battle with 2 Inspiration instead of 1.'},
      {id:'beacon-hope',level:13,name:'Beacon of Hope',description:'Discordant Cadence heals allies for 6 HP and weakens the enemy’s next physical attack by 6 instead of 5.'}
    ]
  };
  const FEATS={
    tough:{name:'Tough',desc:'Gain 8 maximum HP and immediately restore 8 HP.'},
    'mental-reserve':{name:'Mental Reserve',desc:'Gain 3 maximum Resolve and immediately restore 3 Resolve.'},
    'skill-expert':{name:'Skill Expert',desc:'Gain +2 to all ability checks outside combat.'},
    lucky:{name:'Fortune’s Favor',desc:'Reroll your first failed d20 per chamber. Stacks with a relic or racial reroll on a later check.'},
    'defensive-duelist':{name:'Defensive Duelist',desc:'Guard grants +2 additional AC, and reduces guarded physical damage to you by 1 more.'},
    'field-medic':{name:'Field Medic',desc:'Every healing draught restores 4 more HP. Receive 1 draught now.'},
    'tactical-adept':{name:'Tactical Adept',desc:'Gain 1 extra class ability use per encounter. Your class technique costs 1 less Resolve (minimum 1).'},
    'inspiring-leader':{name:'Inspiring Leader',desc:'Pets, companions and summons deal +2 damage on hit. Restore 3 HP to surviving permanent allies after each combat victory.'},
    ability:{name:'Ability Improvement',desc:'Increase your class’s primary ability score by 2 (maximum 20).'}
  };
  const defaults=()=>({runs:0,wins:0,campaignWins:0,ascendantWins:0,ascendantUnlocked:false,essence:0,bestFloor:0,unlockedRelics:[],lastCompleted:null});
  class SpireEngine {
    constructor(storage=globalThis.localStorage){
      this.storage=storage;this.devMode=false;this._devSnapshot=null;this._forced=null;
      this.meta={...defaults(),...(this._read(META_KEY)||{})};
      this.meta.runs=whole(this.meta.runs,0,999999);this.meta.wins=whole(this.meta.wins,0,this.meta.runs);this.meta.bestFloor=whole(this.meta.bestFloor,0,CAMPAIGN_FLOORS);this.meta.essence=whole(this.meta.essence,0,999999);
      this.meta.campaignWins=whole(this.meta.campaignWins,0,this.meta.wins);this.meta.ascendantWins=whole(this.meta.ascendantWins,0,this.meta.campaignWins);this.meta.ascendantUnlocked=this.meta.campaignWins>0||this.meta.ascendantUnlocked===true;
      this._unlock();
      const old=this._read(RUN_KEY);
      this.run=this._valid(old)?old:null;
      this._migrateGear();
      this._migrateProgression();
      this._migrateVariety();
      if(this.run?.combat)this.run.combat.classState={...this._newClassState(),...this.run.combat.classState};
      // Keep metadata idempotent if an ended run survived storage failure.
      if(this.run&&terminal(this.run.phase)&&!this.run.finalized)this._finish(this.run.phase,this.run.endReason||'The expedition ended.');
    }
    _read(key){try{return JSON.parse(this.storage?.getItem(key)||'null')}catch(_){return null}}
    _write(key,value){try{this.storage?.setItem(key,JSON.stringify(value));return true}catch(_){return false}}
    _valid(r){return r&&r.version===1&&C()?.races[r.race]&&C()?.classes[r.class]&&C()?.backgrounds[r.background]&&Array.isArray(r.path)&&Array.isArray(r.base)&&r.base.length===6&&Array.isArray(r.relics)&&Array.isArray(r.doors)&&Array.isArray(r.companions)&&Array.isArray(r.stats)&&Array.isArray(r.log)&&[LEGACY_FLOORS,PREVIOUS_FLOORS,LONG_LEGACY_FLOORS,CAMPAIGN_FLOORS].includes(r.maxFloor)&&Number.isInteger(r.floor)&&r.floor>=0&&r.floor<=r.maxFloor&&Number.isFinite(r.hp)&&Number.isFinite(r.rng)&&['route','combat','event','merchant','rest','treasure','reward','levelup','victory','defeat'].includes(r.phase)&&(!(r.phase==='levelup')||(r.maxFloor!==LEGACY_FLOORS&&((Number.isInteger(r.pendingPerks)&&r.pendingPerks>0)||(r.maxFloor===CAMPAIGN_FLOORS&&Array.isArray(r.pendingFeats)&&r.pendingFeats.some(n=>FEAT_LEVELS.includes(n))))))&&(!['combat'].includes(r.phase)||r.combat&&C()?.enemies[r.combat.id])}
    _unlock(){
      const rel=C()?.relics||{};
      const list=Array.isArray(this.meta.unlockedRelics)?this.meta.unlockedRelics.filter(id=>rel[id]):[];
      for(const [id,r] of Object.entries(rel)){const threshold=this.run&&!this._modern()?(r.legacyUnlockFloor??r.unlockFloor):r.unlockFloor;if(r.starter===true||(Number.isFinite(threshold)&&this.meta.bestFloor>=threshold))list.push(id)}
      if(!list.length&&vals(rel).length)list.push(vals(rel)[0]);
      this.meta.unlockedRelics=[...new Set(list)];
    }
    save(){
      if(this.devMode)return false;
      const a=this._write(META_KEY,this.meta),b=this._write(RUN_KEY,this.run);return a&&b;
    }
    newRun(config={}){
      if(this.run&&!terminal(this.run.phase)&&!this.devMode)this.abandon();
      const source=C(),race=source.races[config.race]?config.race:vals(source.races)[0],cls=source.classes[config.class]?config.class:vals(source.classes)[0],background=source.backgrounds[config.background]?config.background:vals(source.backgrounds)[0];
      const base=Array.isArray(config.base)&&config.base.length===6?config.base.map(n=>whole(n,3,18)):[15,14,13,12,10,8];
      const stats=base.map((n,i)=>n+(source.races[race].bonus[i]||0)),maxHP=Math.max(14,source.classes[cls].hp+3*mod(stats[2])+(['Rogue','Wizard'].includes(cls)?3:0));
      const armor=source.classes[cls].ac+(AGILE_CASTERS.includes(cls)?1:0);
      const seed=Number.isFinite(config.seed)?config.seed>>>0:((Date.now()^Math.floor(Math.random()*4294967296))>>>0);
      this.run={version:1,id:String(seed)+'-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8),name:String(config.name||'Wanderer').trim().slice(0,34)||'Wanderer',race,class:cls,background,base,stats,abilityMethod:String(config.abilityMethod||'array'),level:3,xp:0,hp:maxHP,maxHP,ac:armor,baseAC:armor,resolve:10,maxResolve:10,gold:20,potions:2,corruption:0,floor:0,maxFloor:CAMPAIGN_FLOORS,difficulty:config.difficulty==='ascendant'&&this.meta.ascendantUnlocked?'ascendant':'normal',perks:{},pendingPerks:0,progressionVersion:1,featChoices:[],pendingFeats:[],levelBenefits:[],featLuckUsed:false,defeatedBosses:[],newUnlocks:[],ascendantJustUnlocked:false,phase:'route',path:[],doors:[],relics:[],equipment:{weapon:null,armor:null},gearRanks:{weapon:0,armor:0},recentGearOffers:[],pet:null,petHp:0,companions:[],companionHp:{},combat:null,room:null,log:[],seed,rng:seed||123456789,outcome:null,uses:CLASS_COMBAT[cls].uses,maxUses:CLASS_COMBAT[cls].uses,rerollUsed:false,reviveUsed:false,finalized:false,endReason:null,runEssence:0,roomsCleared:0,rewardCount:0};
      this._forced=null;
      this._migrateVariety();
      this._unlock();
      const starterPool=this.meta.unlockedRelics.filter(id=>this._eligibleItem(source.relics[id]));
      const start=starterPool.includes(config.startingRelic)?config.startingRelic:starterPool[0];
      if(start)this._addRelic(start);
      this._route();
      this._log('You cross the threshold of the Ashen Spire. The first doors awaken.');
      this.save();return this.run;
    }
    _rng(){
      let t=this.run.rng=(this.run.rng+0x6D2B79F5)>>>0;
      t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;
    }
    _die(n=20){return Math.floor(this._rng()*n)+1}
    _pick(a){return a.length?a[Math.floor(this._rng()*a.length)]:null}
    _sample(a,n){let b=[...a],result=[];while(b.length&&result.length<n){const i=Math.floor(this._rng()*b.length);result.push(b.splice(i,1)[0])}return result}
    _log(text){if(!this.run)return;this.run.log.unshift(String(text));this.run.log=this.run.log.slice(0,60)}
    _class(){return C().classes[this.run.class]}
    _modern(){return [LONG_LEGACY_FLOORS,CAMPAIGN_FLOORS].includes(this.run?.maxFloor)}
    _expanded(){return this.run?.maxFloor===CAMPAIGN_FLOORS}
    _campaignAllows(data){return !!data&&(!data.expandedOnly||this._expanded())}
    _progression(){return this.run?.maxFloor!==LEGACY_FLOORS}
    _levelCap(){return this._expanded()?16:this._modern()?12:this._progression()?9:8}
    _levelStep(){return this._modern()?145:90}
    _hasFeature(id){return this._expanded()&&!!CLASS_FEATURES[this.run.class]?.some(f=>f.id===id&&this.run.level>=f.level)}
    _featureAt(level){return this._expanded()?CLASS_FEATURES[this.run.class]?.find(f=>f.level===level):null}
    _hasFeat(id){return this._expanded()&&!!this.run.featChoices?.some(f=>f.id===id)}
    _migrateProgression(){
      const r=this.run;if(!r||!this._expanded())return;
      const old=r.progressionVersion!==1;
      r.progressionVersion=1;
      const ids=new Set(),levels=new Set();
      r.featChoices=(Array.isArray(r.featChoices)?r.featChoices:[]).filter(f=>f&&FEATS[f.id]&&FEAT_LEVELS.includes(f.level)&&f.level<=r.level&&!ids.has(f.id)&&!levels.has(f.level)&&ids.add(f.id)&&levels.add(f.level));
      r.pendingFeats=(Array.isArray(r.pendingFeats)?r.pendingFeats:[]).filter(n=>FEAT_LEVELS.includes(n)&&n<=r.level&&!levels.has(n));
      if(old&&!terminal(r.phase)){
        r.pendingFeats=FEAT_LEVELS.filter(n=>n<=r.level&&!levels.has(n));
        r.levelBenefits=[];
        if(r.pendingFeats.length)this._log('New milestone feats are available for levels you already earned.');
        // Preserve already-generated doors and their deterministic RNG choices.
        if(r.phase==='route'&&r.pendingFeats.length){r.levelupResumeDoors=clone(r.doors);r.doors=[];r.phase='levelup';}
        this._refreshUses();
      }
      r.pendingFeats=[...new Set(r.pendingFeats)].sort((a,b)=>a-b);
      r.levelBenefits=Array.isArray(r.levelBenefits)?r.levelBenefits.filter(x=>typeof x==='string'):[];
      if(terminal(r.phase))r.pendingFeats=[];
    }
    _featInfo(id){
      const f=FEATS[id];if(!f)return null;
      const stat=this._class().stat;
      return id==='ability'?{...f,name:'Ability Improvement · '+stat,desc:'Increase '+stat+' by up to 2 (maximum 20).'}:f;
    }
    _featOptions(){
      const r=this.run,level=r.pendingFeats?.[0];if(!this._expanded()||!level)return [];
      return Object.keys(FEATS).map(id=>{
        const f=this._featInfo(id),disabled=this._hasFeat(id)||(id==='ability'&&r.stats[C().stats.indexOf(this._class().stat)]>=20),feat={id,name:f.name,desc:f.desc,description:f.desc,level};
        return item('feat-'+id,f.name,f.desc+(disabled?' Already learned or at its limit.':''),'Feat · Level '+level,disabled,{feat,perk:{id:'feat-'+id,name:f.name,desc:f.desc,rank:0,maxRank:0}});
      });
    }
    _featAct(id){
      const r=this.run,key=id.slice(5),opt=this._featOptions().find(o=>o.id===id&&!o.disabled);
      if(!opt||r.pendingPerks>0&&this._perkOptions().some(o=>!o.disabled))return null;
      const level=r.pendingFeats.shift();r.featChoices.push({id:key,level});
      switch(key){
        case 'tough':r.maxHP+=8;this._hp(8);break;
        case 'mental-reserve':r.maxResolve+=3;this._resolve(3);break;
        case 'field-medic':r.potions++;break;
        case 'tactical-adept':this._refreshUses();break;
        case 'ability':{const i=C().stats.indexOf(this._class().stat);r.stats[i]=Math.min(20,r.stats[i]+2);break;}
      }
      this._log('Feat acquired at level '+level+': '+opt.feat.name+'.');
      const result=this._result('success','FEAT LEARNED',opt.feat.name+'. '+opt.feat.desc);
      this._route();return result;
    }
    _levelupOptions(){
      const r=this.run,perks=r.pendingPerks>0?this._perkOptions():[];
      return perks.some(o=>!o.disabled)?perks:this._featOptions();
    }
    _progressionView(){
      const r=this.run,level=r.level,cap=this._levelCap(),step=this._levelStep(),expanded=this._expanded();
      const features=expanded?(CLASS_FEATURES[r.class]||[]).map(f=>({...f,unlocked:level>=f.level})):[];
      const feats=expanded?(r.featChoices||[]).map(({id,level})=>{const f=this._featInfo(id);return {...f,id,level,description:f.desc}}):[];
      const milestones=expanded?[...features,...FEAT_LEVELS.map(level=>({level,name:'Choose a feat',description:'Select a lasting, one-time expedition talent.'}))].sort((a,b)=>a.level-b.level):[];
      const nextMilestone=milestones.find(f=>f.level>level)||null;
      const pending=r.phase==='levelup'?(r.pendingPerks>0&&this._perkOptions().some(o=>!o.disabled)?{kind:'perk',level:Math.max(4,level-r.pendingPerks+1)}:r.pendingFeats?.length?{kind:'feat',level:r.pendingFeats[0]}:null):null;
      return {level,xp:r.xp,levelStartXP:Math.max(0,(level-3)*step),nextLevelXP:level>=cap?null:(level-2)*step,cap,nextMilestone,features,feats,pending,levelBenefits:r.levelBenefits||[]};
    }
    _exclusive(data){return !!(data?.classOnly||data?.class||data?.classes?.length)}
    _eligibleItem(data){return this._campaignAllows(data)&&(!this._exclusive(data)||(this._modern()&&(!data.classOnly||data.classOnly===this.run.class)&&(!data.class||data.class===this.run.class)&&(!data.classes?.length||data.classes.includes(this.run.class))))}
    _depthMin(data){return this._modern()?data.minFloor||1:data.legacyMinFloor??data.minFloor??1}
    _depthMax(data){return this._modern()?data.maxFloor||this.run.maxFloor:data.legacyMaxFloor??data.maxFloor??PREVIOUS_FLOORS}
    _atDepth(data,floor){return this._campaignAllows(data)&&floor>=this._depthMin(data)&&floor<=this._depthMax(data)}
    _classBonus(effect){return this._modern()?this._bonus(effect)+(Number(this._gear('weapon')[effect])||0)+(Number(this._gear('armor')[effect])||0):0}
    _refreshUses(reset=false){
      const r=this.run;if(!this._modern())return;
      const previous=r.maxUses||0;
      r.maxUses=Math.max(1,CLASS_COMBAT[r.class].uses+this._perkRank('mastery')+this._classBonus('classUses')+(this._hasFeat('tactical-adept')?1:0)+(this._hasFeature('arcane-recovery')?1:0));
      r.uses=reset?r.maxUses:clamp(r.uses+Math.max(0,r.maxUses-previous),0,r.maxUses);
    }
    _draughtBonus(){return 5+(this._modern()?Math.floor((this.run.level-3)/3)*2:0)+this._perkRank('medicine')*3+(this._hasFeat('field-medic')?4:0)}
    _draughtRange(){const n=this._draughtBonus();return (1+n)+'–'+(6+n)}
    _draught(){this.run.potions--;const before=this.run.hp;this._hp(this._die(6)+this._draughtBonus());return this.run.hp-before}
    _classState(){return this.run.combat?.classState||{}}
    _tacticCost(){return Math.max(1,CLASS_COMBAT[this.run.class].cost+this._classBonus('tacticCost')-(this._hasFeat('tactical-adept')?1:0)-(this._hasFeature('cunning-action')?1:0))}
    _stat(k){const i=C().stats.indexOf(k);return i===-1?0:mod(this.run.stats[i])}
    _relics(effect){return this.run.relics.map(id=>C().relics[id]).filter(r=>r&&r.effect===effect)}
    _bonus(effect){return this._relics(effect).reduce((n,r)=>n+(Number(r.value)||0),0)}
    // Upgrading a gear slot preserves the expedition's investment when equipment changes.
    // The new system is scoped to 60-floor campaigns; shorter saved campaigns retain their original rules.
    _gearRank(slot){return this._expanded()?whole(this.run.gearRanks?.[slot],0,999999):0}
    _rankStats(slot,rank){return slot==='weapon'?{attack:Math.floor(rank/3),damage:2*rank}:{ac:Math.ceil(rank/2),mitigation:Math.floor(rank/2)}}
    _scaledGear(slot,id,rank=this._gearRank(slot)){
      const base=C().equipment[id]||{},scaled={...base};if(!rank)return scaled;
      for(const [key,value] of Object.entries(this._rankStats(slot,rank)))scaled[key]=(base[key]||0)+value;
      scaled.name=(base.name||(slot==='weapon'?this._class().weapon:C().items['starter-armor'].name))+' +'+rank;
      return scaled;
    }
    _gear(slot){return this._scaledGear(slot,this.run.equipment[slot])}
    _migrateGear(){
      const r=this.run;if(!r||!this._expanded())return;
      r.gearRanks={weapon:this._gearRank('weapon'),armor:this._gearRank('armor')};
      r.recentGearOffers=Array.isArray(r.recentGearOffers)?r.recentGearOffers.filter(id=>C().equipment[id]).slice(-8):[];
      r.ac=r.baseAC+(this._gear('armor').ac||0);
      // A saved forge from an earlier version promises a replacement, not an enhancement.
      // Rebuild its stock deterministically using the new system; do not advance its RNG.
      if(r.phase==='event'&&r.room?.kind==='forge'&&!r.room.forgeOffers?.weapon?.enhance)this._buildForgeOffers();
    }
    _enhance(slot,rank){
      const r=this.run;if(!this._expanded()||!['weapon','armor'].includes(slot)||rank!==this._gearRank(slot)+1)return false;
      r.gearRanks={...(r.gearRanks||{}),[slot]:rank};
      r.ac=r.baseAC+(this._gear('armor').ac||0);this._refreshUses();
      this._log('Tempered '+(this._gear(slot).name||slot)+'.');return true;
    }
    _strain(){const c=this.run.corruption;return c>=70?2:c>=40?1:0}
    _perkAllowed(key){const p=PERKS[key];return !!p&&(!p.expandedOnly||this._expanded())&&(!p.minLevel||this.run.level>=p.minLevel)}
    _perkRank(key){return this._perkAllowed(key)?whole(this.run?.perks?.[key],0,PERKS[key].maxRank):0}
    _attackBonus(){return this._stat(this._class().stat)+2+(this._modern()?Math.floor((this.run.level-3)/3)+(AGILE_CASTERS.includes(this.run.class)?1:0):0)+(this._gear('weapon').attack||0)+this._bonus('bonusAttack')+this._perkRank('precision')-this._strain()-(this._tacticActive('weaken')?2:0)}
    _dmgBonus(){return (this._modern()?Math.floor((this.run.level-3)/3):0)+this._bonus('bonusDamage')+this._bonus('cursePower')+(this._gear('weapon').damage||0)+this._perkRank('power')-(this._tacticActive('weaken')?2:0)}
    // A single item contract is shared by inventory, choices and acquisition feedback.
    // Derived numbers are previews only: these helpers never advance the run RNG.
    _itemInfo(kind,id,quantity,rankOverride){
      const r=this.run,c=C(),k=this._class(),rows=(...pairs)=>pairs.map(([label,value])=>({label,value:String(value)}));
      const itemQuantity=quantity===undefined?{}:{quantity};
      if(kind==='gear'||kind==='weapon'||kind==='armor'){
        const g=c.equipment[id],slot=g?.slot||kind;
        if(!['weapon','armor'].includes(slot))return null;
        const current=this._gear(slot),isWeapon=slot==='weapon',starterId=isWeapon?'starter-'+r.class.toLowerCase():'starter-armor';
        const start=isWeapon?{name:k.weapon,desc:'Your class’s starting weapon. Standard attacks use '+k.stat+'; its untempered equipment hit and damage bonuses are zero.',rarity:'Common',art:k.weaponArt}:c.items['starter-armor'];
        const rank=this._expanded()?(rankOverride??this._gearRank(slot)):0,enhancement=rankOverride!==undefined&&rank>this._gearRank(slot);
        const effective=this._scaledGear(slot,id,rank),data={...(g||start),...effective};
        const name=current.name||(isWeapon?k.weapon:c.items['starter-armor'].name);
        const statDamage=Math.max(1,this._stat(k.stat)),attack=(effective.attack||0),damage=(effective.damage||0),ac=(effective.ac||0),mitigation=effective.mitigation||0;
        const hit=this._attackBonus()-(current.attack||0)+attack;
        const dmg=statDamage+this._dmgBonus()-(current.damage||0)+damage;
        const armor=r.baseAC+ac;
        const stats=isWeapon?rows(['Equipment hit bonus',signed(attack)],['Equipment damage bonus',signed(damage)],['Attack roll','d20 '+signed(hit)],['Attack damage','1d8 '+signed(dmg)],['Attack ability',k.stat]):rows(['Base AC',r.baseAC],['Equipment AC bonus',signed(ac)],['Total armor class',armor]);
        if(this._expanded()){
          stats.push(...rows(['Forge rank','+'+rank]));
          if(!isWeapon)stats.push(...rows(['Attack damage reduction',mitigation]));
        }
        if(g?.classPower)stats.push(...rows(['Class ability damage',signed(g.classPower)]));
        if(g?.classUses)stats.push(...rows(['Class uses per encounter',signed(g.classUses)]));
        if(g?.tacticCost)stats.push(...rows(['Technique resolve cost',signed(g.tacticCost)]));
        if(this._exclusive(g))stats.push(...rows(['Exclusive to',g.classOnly||g.class||g.classes.join(', ')]));
        const delta=(label,value,invert=false)=>({label,value:signed(value),tone:value===0?'neutral':(invert?-value:value)>0?'gain':'loss'});
        const compare=[{label:enhancement?'Tempering':'Replaces',value:name},...(isWeapon?[delta('Hit bonus change',attack-(current.attack||0)),delta('Damage bonus change',damage-(current.damage||0))]:[delta('AC change',ac-(current.ac||0))])];
        if(!isWeapon&&this._expanded())compare.push(delta('Damage reduction change',mitigation-(current.mitigation||0)));
        if(this._expanded())for(const [key,label] of [['classPower','Class ability damage change'],['classUses','Class uses change'],['tacticCost','Technique resolve cost change']])if(g?.[key]||current[key])compare.push(delta(label,(g?.[key]||0)-(current[key]||0),key==='tacticCost'));
        if(enhancement)compare.push(delta('Forge rank change',rank-this._gearRank(slot)));
        if(rank)data.desc=(g||start).desc+' Tempering +'+rank+' adds '+(isWeapon?signed(this._rankStats(slot,rank).damage)+' damage and '+signed(this._rankStats(slot,rank).attack)+' hit':signed(this._rankStats(slot,rank).ac)+' AC and '+this._rankStats(slot,rank).mitigation+' attack damage reduction')+'. Your forge rank carries over to new '+(isWeapon?'weapons':'armor')+'.';
        return {...data,id:g?id:starterId,kind:slot,slot,stats,...(this._expanded()?{enhancementRank:rank}:{}),...(enhancement?{enhancement:true}:{}),...((g&&id!==r.equipment?.[slot])||enhancement?{compare}:{}),...itemQuantity};
      }
      if(kind==='relic'){
        const data=c.relics[id];if(!data)return null;
        return {...data,id,kind,stats:rows(['Type','Relic'],['Rarity',data.rarity],...(this._exclusive(data)?[['Exclusive to',data.classOnly||data.class||data.classes.join(', ')]]:[]),...(['classPower','classUses','tacticCost'].includes(data.effect)?[[{classPower:'Class ability damage',classUses:'Class uses per encounter',tacticCost:'Technique resolve cost'}[data.effect],signed(data.value)]]:[])),...itemQuantity};
      }
      if(kind==='pet'||kind==='companion'){
        const data=(kind==='pet'?c.pets:c.companions)[id];if(!data)return null;
        return {...data,id,kind,rarity:'Ally',stats:rows(['Maximum HP',data.hp],['Armor class',data.ac||12],['Attack roll','d20 '+signed(4+(this._modern()?Math.floor((r.level-3)/3):0)+(this._classState().inspired?2:0)+(this._classState().anthem?2:0))],['Damage on hit',(data.damage+this._allyDamageBonus(kind)+(this._modern()?Math.floor((r.level-3)/3):0)+(this._classState().mark?2:0)+(this._classState().anthem?this._anthemDamage():0))]),...itemQuantity};
      }
      const data=c.items[id];if(!data)return null;
      const stats=id==='draught'?rows(['Healing','1d6 '+signed(this._draughtBonus())+' HP'],['Carried',r.potions]):id==='supplies'?rows(['Draughts gained','+1'],['HP restored','Up to 2']):id==='gold'?rows(['Carried',r.gold+' gold']):[];
      return {...data,...(id==='draught'?{desc:'Restore '+this._draughtRange()+' HP when drunk.'}:{}),id,kind:id,stats,...itemQuantity};
    }
    _inventory(){
      const r=this.run;
      return {weapon:this._itemInfo('weapon',r.equipment?.weapon),armor:this._itemInfo('armor',r.equipment?.armor),relics:r.relics.map(id=>this._itemInfo('relic',id)).filter(Boolean),draught:this._itemInfo('draught','draught',r.potions),gold:this._itemInfo('gold','gold',r.gold),pet:r.pet?this._itemInfo('pet',r.pet):null,companions:r.companions.map(id=>this._itemInfo('companion',id)).filter(Boolean),summon:this._summonInfo()};
    }
    _summonInfo(){
      const r=this.run,p=r.combat?.summon;if(!p)return null;
      const s=this._classState(),scale=this._modern()?Math.floor((r.level-3)/3):0;
      return {...p,id:'summon',kind:'summon',rarity:'Ally',desc:'A temporary ally that attacks after you and can draw hostile strikes. Disappears at 0 HP or when its rounds expire.',stats:[['Maximum HP',p.maxHP],['Armor class',p.ac||12],['Attack roll','d20 '+signed(5+scale+(s.inspired?2:0)+(s.anthem?2:0))],['Damage on hit',p.damage+this._allyDamageBonus('summon')+scale+(s.mark?2:0)+(s.anthem?this._anthemDamage():0)],['Rounds remaining',p.turns]].map(([label,value])=>({label,value:String(value)}))};
    }
    _itemSnapshot(){
      const r=this.run;return {relics:[...r.relics],weapon:r.equipment?.weapon,armor:r.equipment?.armor,gearRanks:{weapon:this._gearRank('weapon'),armor:this._gearRank('armor')},pet:r.pet,companions:[...r.companions],potions:r.potions,gold:r.gold};
    }
    _acquisitions(before,phase,selected){
      const r=this.run,found=[];
      for(const id of r.relics)if(!before.relics.includes(id))found.push(this._itemInfo('relic',id));
      for(const slot of ['weapon','armor'])if(r.equipment?.[slot]&&r.equipment[slot]!==before[slot]||this._gearRank(slot)>(before.gearRanks?.[slot]||0)){
        // The selected card's comparison is against the old equipment, not the new slot.
        const gear=this._itemInfo(slot,r.equipment[slot]);if(selected?.item?.id===gear.id)gear.compare=selected.item.compare;if(this._gearRank(slot)>(before.gearRanks?.[slot]||0))gear.enhancement=true;found.push(gear);
      }
      if(r.pet&&r.pet!==before.pet)found.push(this._itemInfo('pet',r.pet));
      for(const id of r.companions)if(!before.companions.includes(id))found.push(this._itemInfo('companion',id));
      // Combat victories have their own multi-stage reward transition.
      if(phase!=='combat'){
        if(r.potions>before.potions)found.push(selected?.id==='reward-supplies'?this._itemInfo('supplies','supplies',1):this._itemInfo('draught','draught',r.potions-before.potions));
        if(r.gold>before.gold)found.push(this._itemInfo('gold','gold',r.gold-before.gold));
      }
      return found.filter(Boolean);
    }
    _hp(delta){
      const r=this.run;r.hp=clamp(r.hp+delta,0,r.maxHP);
      if(r.hp<=0&&r.race==='Half-Orc'&&!r.racialSurvived){r.racialSurvived=true;r.hp=1;this._log('Relentless Endurance lets you survive at 1 HP.')}
      if(r.hp<=0&&!r.reviveUsed&&this._bonus('revive')>0){r.reviveUsed=true;r.hp=Math.min(r.maxHP,Math.max(1,this._bonus('revive')));this._log('A death-defying relic flares and restores '+r.hp+' HP. Its magic is spent.')}
      return r.hp;
    }
    _resolve(delta){this.run.resolve=clamp(this.run.resolve+delta,0,this.run.maxResolve)}
    _gold(delta){this.run.gold=Math.max(0,Math.floor(this.run.gold+delta))}
    _corrupt(delta){const r=this.run,before=r.corruption;if(delta>0&&r.race==='Infernal')delta=Math.max(0,delta-1);r.corruption=clamp(r.corruption+delta,0,100);if(delta>0&&r.corruption>before&&r.corruption>=70){this._resolve(-1);this._log('High corruption strains your resolve by 1.')}}
    _xp(amount){
      const r=this.run,modern=this._modern(),progression=this._progression();r.xp+=Math.max(0,amount);
      // HP and your class talent unlock immediately. Decisions wait until the room and its loot are resolved.
      while(r.level<this._levelCap()&&r.xp>=(r.level-2)*this._levelStep()){
        r.level++;r.maxHP+=5;r.hp=Math.min(r.maxHP,r.hp+5);
        const gains=['+5 maximum HP and +5 HP'];
        if(modern&&(r.level-3)%3===0)gains.push('+1 attack and damage','+1 allied attack and damage','Healing draughts restore 2 more HP');
        if(progression)r.pendingPerks=(r.pendingPerks||0)+1;
        if(this._expanded()&&FEAT_LEVELS.includes(r.level)){
          r.pendingFeats=r.pendingFeats||[];
          if(!r.featChoices?.some(f=>f.level===r.level)&&!r.pendingFeats.includes(r.level))r.pendingFeats.push(r.level);
          gains.push('New feat choice unlocked');
        }
        const feature=this._featureAt(r.level);
        if(feature){gains.push(feature.name+' — '+feature.description);this._log('Class talent unlocked: '+feature.name+'. '+feature.description);this._refreshUses();}
        r.levelBenefits=gains;
        this._log('Level '+r.level+'! '+gains.join(' · ')+(progression?' Choose a specialization after this room.':''));
      }
    }
    _perkOptions(){
      return Object.entries(PERKS).filter(([id])=>this._perkAllowed(id)).map(([id,p])=>{
        const rank=this._perkRank(id),disabled=rank>=p.maxRank;
        return item('perk-'+id,p.name,p.desc+' '+(disabled?'Maximum rank reached.':'Rank '+(rank+1)+' of '+p.maxRank+'.'),'Specialization · '+(disabled?'Maxed':'Rank '+(rank+1)),disabled,{perk:{id,name:p.name,desc:p.desc,rank,maxRank:p.maxRank}});
      });
    }
    _perkAct(id){
      const r=this.run,key=id.slice(5),p=PERKS[key];if(!p||!this._perkAllowed(key)||!r.pendingPerks||this._perkRank(key)>=p.maxRank)return null;
      r.perks=r.perks||{};r.perks[key]=this._perkRank(key)+1;r.pendingPerks--;
      switch(key){
        case 'fortitude':r.maxHP+=6;this._hp(6);break;
        case 'armor':r.baseAC++;r.ac=r.baseAC+(this._gear('armor').ac||0);break;
        case 'focus':r.maxResolve+=2;this._resolve(2);break;
        case 'mastery':if(this._modern())this._refreshUses();else{r.maxUses++;r.uses=Math.min(r.maxUses,r.uses+1)}break;
      }
      this._log('Specialization: '+p.name+' rank '+r.perks[key]+'.');
      const result=this._result('success','SPECIALIZATION LEARNED',p.name+' rank '+r.perks[key]+'. '+p.desc);
      this._route();return result;
    }
    _perkView(){
      return Object.entries(PERKS).map(([id,p])=>({id,name:p.name,desc:p.desc,rank:this._perkRank(id),maxRank:p.maxRank})).filter(p=>p.rank>0);
    }
    _addRelic(id){
      const r=this.run,rel=C().relics[id];if(!this._eligibleItem(rel)||r.relics.includes(id))return false;
      r.relics.push(id);
      if(rel.effect==='startPotion')r.potions+=Math.max(0,Math.trunc(rel.value||0));
      if(rel.effect==='maxHP'){const points=Math.max(0,Math.trunc(rel.value||0));r.maxHP+=points;r.hp=Math.min(r.maxHP,r.hp+points);}
      this._refreshUses();this._log('Acquired relic: '+rel.name+'.');return true;
    }
    _equip(id){
      const r=this.run,g=C().equipment[id];if(!this._eligibleItem(g)||!['weapon','armor'].includes(g.slot))return false;
      r.equipment[g.slot]=id;r.ac=r.baseAC+(this._gear('armor').ac||0);this._refreshUses();this._log('Equipped '+g.name+'.');return true;
    }
    _pet(id){const p=C().pets[id];if(!this._eligibleItem(p))return false;const r=this.run;if(r.pet===id){r.petHp=p.hp;return true}r.pet=id;r.petHp=p.hp;this._log(p.name+' joins your expedition.');return true}
    _companion(id){const p=C().companions[id],r=this.run;if(!this._eligibleItem(p))return false;if(r.companions.includes(id)){r.companionHp[id]=p.hp;return true}if(r.companions.length>=2){this._log('You already have two companions.');return false}r.companions.push(id);r.companionHp[id]=p.hp;this._log(p.name+' joins your expedition.');return true}
    _healAllies(amount=Infinity){const r=this.run;if(r.pet)r.petHp=Math.min(C().pets[r.pet].hp,(r.petHp||0)+amount);for(const id of r.companions)r.companionHp[id]=Math.min(C().companions[id].hp,(r.companionHp[id]||0)+amount);if(r.combat?.summon){const p=r.combat.summon;p.hp=Math.min(p.maxHP,p.hp+amount)}}
    _roomType(kind){return C().roomTypes[kind]||{label:kind,desc:'An uncharted chamber awaits.',art:'art/crypts.webp'}}
    _milestones(){return this.run?.maxFloor===LEGACY_FLOORS?[5,10]:this.run?.maxFloor===PREVIOUS_FLOORS?[5,10,15]:this.run?.maxFloor===LONG_LEGACY_FLOORS?[12,24,36]:[12,24,36,48,60]}
    _campaign(){
      const r=this.run,maxFloor=r?.maxFloor||CAMPAIGN_FLOORS,milestones=this._milestones();
      const floor=whole(r?.phase==='route'?(r.floor+1):(r?.floor||1),1,maxFloor),act=Math.max(1,milestones.findIndex(end=>floor<=end)+1);
      const configured=(maxFloor>=LONG_LEGACY_FLOORS?C()?.acts:C()?.legacyActs||C()?.acts)?.[act-1];
      const names=['The Buried Bastion','The Gilded Mechanism','The Hollow Crown'];
      return {act,actName:maxFloor===LEGACY_FLOORS&&act===2?'The Upper Spire':configured?.name||names[act-1],actCount:milestones.length,startFloor:act===1?1:milestones[act-2]+1,endFloor:milestones[act-1],milestones,maxFloor,difficulty:r?.difficulty||'normal',difficultyName:r?.difficulty==='ascendant'?'Ascendant':'Normal'};
    }
    // Separate seed streams keep guardian identities stable without consuming combat RNG.
    _varietyIndex(salt,count){
      let x=(Number(this.run.seed)>>>0)^Math.imul(salt+1,0x9e3779b9);
      x=Math.imul(x^(x>>>16),0x85ebca6b);x=Math.imul(x^(x>>>13),0xc2b2ae35);
      return ((x^(x>>>16))>>>0)%Math.max(1,count);
    }
    _migrateVariety(){
      const r=this.run;if(!this._expanded())return;
      const previous=r.gateBosses||{},revealed=[...r.path,...(r.doors||[]),...(r.levelupResumeDoors||[]),...(r.combat?.kind==='boss'?[{floor:r.floor,enemy:r.combat.id}]:[])];
      r.gateBosses={};
      for(const act of C().acts){
        const pool=(act.bossPool||[act.boss]).filter(id=>C().enemies[id]?.kind==='boss');
        const seen=revealed.find(p=>p.floor===act.end&&pool.includes(p.enemy))?.enemy||(r.defeatedBosses||[]).find(id=>pool.includes(id));
        r.gateBosses[act.end]=seen||(pool.includes(previous[act.end])?previous[act.end]:pool[this._varietyIndex(act.end,pool.length)]);
      }
      if(!Array.isArray(r.recentEncounterOffers))r.recentEncounterOffers=[];
      r.recentEncounterOffers=r.recentEncounterOffers.filter(x=>x&&Number.isInteger(x.floor)&&(C().enemies[x.id]||C().events.some(e=>e.id===x.id))).slice(-24);
    }
    _freshEncounter(pool,key,floor){
      if(!this._expanded()||!pool.length)return pool;
      const path=this.run.path,recent=this.run.recentEncounterOffers||[],seen=id=>path.some(p=>p[key]===id),offered=id=>recent.some(o=>o.id===id&&o.floor>=floor-3);
      const choices=[pool.filter(id=>!seen(id)&&!offered(id)),pool.filter(id=>!seen(id)),pool.filter(id=>!offered(id)&&!path.slice(-5).some(p=>p[key]===id)),pool.filter(id=>!path.slice(-5).some(p=>p[key]===id))];
      return choices.find(p=>p.length)||pool;
    }
    _enemy(kind,floor,exclude=[]){
      const data=C().enemies,legacy=this.run.maxFloor===LEGACY_FLOORS,modern=this._modern();
      if(kind==='boss'){
        if(modern){
          // A 36-floor save still ends with its original Sovereign. A new ascent has
          // two additional gates, and sandbox boss visits select the current act.
          const gate=(C().acts||[]).find(a=>floor<=a.end&&a.end<=this.run.maxFloor);
          if(this._expanded()&&!this.run.gateBosses)this._migrateVariety();
          return (this._expanded()&&this.run.gateBosses?.[gate?.end])||gate?.boss||'sovereign';
        }
        if(floor>=this.run.maxFloor)return 'sovereign';
        if(floor>=10)return legacy?'sovereign':(data['astral-architect']?'astral-architect':'sovereign');
        return 'gravewarden';
      }
      const type=kind==='elite'?'elite':'normal';
      const available=id=>this._campaignAllows(data[id])&&(modern||data[id].legacyMinFloor!==null);
      let pool=vals(data).filter(id=>data[id].kind===type&&available(id)&&this._atDepth(data[id],floor));
      if(!pool.length)pool=vals(data).filter(id=>data[id].kind===type&&available(id)&&(!this._expanded()||!data[id].expandedOnly||this._depthMin(data[id])<=floor)&&(!legacy||this._depthMin(data[id])<=LEGACY_FLOORS));
      if(!pool.length)pool=vals(data).filter(id=>data[id].kind==='normal'&&available(id));
      const distinct=pool.filter(id=>!exclude.includes(id));if(distinct.length)pool=distinct;
      // Prefer unseen foes, then creatures not seen in the past three rooms.
      if(this._expanded())pool=this._freshEncounter(pool,'enemy',floor);
      else if(!legacy){const unseen=pool.filter(id=>!this.run.path.some(p=>p.enemy===id));if(unseen.length)pool=unseen;else{const fresh=pool.filter(id=>!this.run.path.slice(-3).some(p=>p.enemy===id));if(fresh.length)pool=fresh;}}
      return this._pick(pool);
    }
    _enemyStats(id,floor){
      const e=C().enemies[id],r=this.run,legacy=r.maxFloor===LEGACY_FLOORS,modern=this._modern(),asc=r.difficulty==='ascendant';
      if(modern){
        const within=(floor-1)%12,act=Math.floor((floor-1)/12),boss=e.kind==='boss',elite=e.kind==='elite';
        // Content supplies the act's baseline; progression within each act builds pressure
        // without multiplying late HP or making the last floors' armor unhittable.
        const growth=Math.max(0,floor-(e.minFloor||1)),hp=e.hp+(boss?(this._expanded()?[9,54,150,235,310]:[20,64,130,145,170])[act]:Math.min(18,growth)+Math.floor(within/3)*(elite?3:2)+act*(elite?20:15));
        // Boss pressure rises by act without erasing accuracy and armor choices.
        // The upper three guardians withstand increasingly tempered weapons. Early acts and legacy campaigns keep their tuning.
        const bossArmor=Math.min(4,act+1),bossAttack=Math.min(6,act*2+2)+(this._expanded()?(act<3?-1:1):0);
        return {hp:Math.ceil(hp*(asc?1.2:1)),ac:e.ac+(boss?bossArmor:Math.floor(within/7)+Math.floor(act/2))+(asc?1:0),attack:e.attack+(boss?bossAttack:Math.floor(within/5)+act+1)+(asc?1:0),die:e.die};
      }
      const growth=e.kind==='boss'?0:Math.max(0,floor-this._depthMin(e));
      const base=legacy&&id==='sovereign'?{hp:112,ac:16,attack:8,die:10}:{hp:e.legacyHp??e.hp,ac:e.legacyAc??e.ac,attack:e.legacyAttack??e.attack,die:e.legacyDie??e.die};
      const finalBonus=!legacy&&id==='sovereign'&&floor>=r.maxFloor?{hp:44,ac:2,attack:2}:!legacy&&id==='astral-architect'?{hp:18,ac:1,attack:1}:!legacy&&id==='gravewarden'?{hp:-12,ac:0,attack:-1}:{hp:0,ac:0,attack:0};
      return {hp:Math.ceil((base.hp+growth*2+finalBonus.hp)*(asc?1.2:1)),ac:base.ac+Math.floor(growth/4)+finalBonus.ac+(asc?1:0),attack:base.attack+Math.floor(growth/3)+finalBonus.attack+(asc?1:0),die:base.die};
    }
    _doorInfo(kind){
      return ({
        combat:{risk:'Moderate',rewardHint:'Victory grants gold, XP and a choice of spoils.'},
        elite:{risk:'High',rewardHint:this._expanded()?'Greater gold and XP; high-quality gear, relics and a free tempering option.':'Greater gold and XP; up to two relic offers and gear.'},
        boss:{risk:'Extreme',rewardHint:'Defeat the milestone guardian to advance; non-final wins restore resources and grant spoils.'},
        event:{risk:'Unknown',rewardHint:'A narrative choice or ability check with uncertain outcomes.'},
        merchant:{risk:'Low',rewardHint:'Spend gold on equipment, supplies, relics or allies.'},
        rest:{risk:'Low',rewardHint:'Choose recovery, meditation or a healing draught.'},
        treasure:{risk:'Low',rewardHint:'Choose a relic, equipment, supplies or gold without combat.'},
        trap:{risk:'Moderate',rewardHint:'Test your abilities for supplies or gold, or take a safe detour.'},
        shrine:{risk:'Low',rewardHint:'Trade resources for recovery, resolve or purification.'},
        forge:{risk:'Low',rewardHint:this._expanded()?'Spend resources to temper your equipped weapon or armor again, or salvage materials.':'Trade resources for an equipment upgrade or salvage materials.'},
        camp:{risk:'Low',rewardHint:'Heal your party, replenish supplies or meet a potential ally.'},
        rift:{risk:'High',rewardHint:'Risk injury or corruption for a relic, gold or experience; refusal is safe.'},
        library:{risk:'Variable',rewardHint:'Study forgotten knowledge, improve ability scores or gain experience.'},
        alchemy:{risk:'Low',rewardHint:'Trade for restorative concoctions, gold or permanent vitality.'},
        trial:{risk:'High',rewardHint:'Prove your abilities for treasures, training or valuable provisions.'}
      })[kind]||{risk:'Unknown',rewardHint:'Explore to discover its rewards.'};
    }
    _vaultRoom(room){
      return room?.kind==='treasure'||['memory-vault','gilded-cache'].includes(room?.eventId)||/vault/i.test(room?.label||'');
    }
    _roomEvent(kind,floor,avoidVault=false){
      const r=this.run,all=C().events.filter(e=>(e.roomKind||'event')===kind&&this._campaignAllows(e)&&(this._modern()||e.legacyMinFloor!==null));
      const atDepth=all.filter(e=>this._atDepth(e,floor));
      // Forced sandbox visits may inspect an event outside its intended depths.
      // Natural routes cannot borrow expansion events from a higher act.
      let pool=atDepth.length?atDepth:this.devMode?all:all.filter(e=>!e.expandedOnly);
      // Vaults and cache narrative rooms share a two-room cooldown with treasure nodes.
      if(avoidVault||r.path.slice(-2).some(p=>this._vaultRoom(p))){
        pool=pool.filter(e=>!['memory-vault','gilded-cache'].includes(e.id));
      }
      if(this._expanded()){const ids=this._freshEncounter(pool.map(e=>e.id),'eventId',floor);return this._pick(pool.filter(e=>ids.includes(e.id)));}
      const unseen=pool.filter(e=>!r.path.some(p=>p.eventId===e.id));
      const fresh=pool.filter(e=>!r.path.slice(-4).some(p=>p.eventId===e.id));
      return this._pick(unseen.length?unseen:fresh.length?fresh:pool);
    }
    _door(kind,floor,index,exclude=[],avoidVault=false){
      const conf=this._roomType(kind),door={id:'door-'+floor+'-'+index,kind,label:conf.label,desc:conf.desc,art:conf.art,floor,...this._doorInfo(kind)};
      if(['combat','elite','boss'].includes(kind)){
        const id=this._enemy(kind,floor,exclude),e=C().enemies[id];door.enemy=id;
        if(e){door.label=kind==='boss'?e.name:conf.label+' · '+e.name;door.desc=(kind==='boss'?'Milestone guardian · ':'')+this._enemyDescription(id);door.art=e.art||conf.art;door.enemyPreview=this._enemyStats(id,floor)}
      }else if(EVENT_KINDS.includes(kind)){
        const e=this._roomEvent(kind,floor,avoidVault);
        if(e){door.eventId=e.id;door.label=e.title;door.desc=this._expanded()&&e.id==='forge-ember-anvil'?'An unattended anvil can temper your equipped weapon or armor, even if it has already been tempered.':e.preview||e.story.split(/(?<=[.!?])\s+/).slice(0,2).join(' ');door.art=e.art||conf.art}
      }
      return door;
    }
    _route(){
      const r=this.run;r.combat=null;r.room=null;r.phase='route';this._refreshUses(true);r.uses=r.maxUses;r.rerollUsed=false;r.racialLuckUsed=false;r.featLuckUsed=false;r.shop=null;r.reward=null;r.eventId=null;
      const next=r.floor+1;if(next>r.maxFloor){this._finish('victory','You have conquered the Ashen Spire.');return}
      if(this._progression()&&r.pendingPerks>0&&!this._perkOptions().some(o=>!o.disabled))r.pendingPerks=0;
      if(this._progression()&&this._levelupOptions().some(o=>!o.disabled)){
        r.phase='levelup';r.doors=[];return;
      }
      if(r.levelupResumeDoors){r.doors=r.levelupResumeDoors;delete r.levelupResumeDoors;return;}
      let kinds;
      if(this._milestones().includes(next))kinds=['boss'];
      else if(next===1)kinds=['combat','event','treasure'];
      else if(this._modern()&&(this._expanded()?[5+this._varietyIndex(Math.floor((next-1)/12)*17+11,4),9+this._varietyIndex(Math.floor((next-1)/12)*17+16,2)]:[7,10]).includes((next-1)%12+1)){
        // Dangerous crossroads retain two distinct normal foes and a stronger elite.
        kinds=this._sample(['combat','combat','elite'],3);
      }else{
        const recent=r.path.slice(-2),last=recent[recent.length-1]?.kind,repeat=recent.length===2&&recent[0].kind===last;
        const vaultCooldown=recent.some(p=>this._vaultRoom(p));
        const ready=k=>!((repeat&&last===k)||(vaultCooldown&&k==='treasure'))&&(!EVENT_KINDS.includes(k)||k==='event'&&C().events.some(e=>!e.expandedOnly&&!e.roomKind)||C().events.some(e=>(e.roomKind||'event')===k&&this._atDepth(e,next)&&(this._modern()||e.legacyMinFloor!==null)));
        const dangerPool=(next<3?['combat']:this._modern()?(next>5?['combat','combat','elite','elite']:['combat','combat','elite']):next>=11?['combat','elite','elite']:['combat','combat','elite']).filter(ready);
        const danger=this._pick(dangerPool.length?dangerPool:['combat','elite'].filter(ready));
        const respite=['merchant','rest','shrine','forge','camp','treasure',...(this._expanded()?['library','alchemy']:[])].filter(ready);
        const chooseFresh=pool=>{
          const distinct=pool.filter(k=>k!==last);
          const eligible=distinct.length?distinct:pool;
          if(!this._expanded()||!eligible.length)return this._pick(eligible);
          // Favor room categories not recently visited, but leave every legal option possible.
          const counts=k=>r.path.slice(-8).filter(p=>p.kind===k).length;
          const weighted=eligible.flatMap(k=>Array(Math.max(1,4-counts(k)*2)).fill(k));
          return this._pick(weighted);
        };
        const preBoss=this._milestones().includes(next+1);
        const refuge=preBoss?(ready('rest')?'rest':chooseFresh(['shrine','camp','merchant'].filter(ready))):chooseFresh(respite);
        const variety=['combat','elite','event','trap','shrine','forge','camp','rift','merchant','rest','treasure',...(this._expanded()?['library','alchemy','trial']:[])].filter(k=>k!==danger&&k!==refuge&&ready(k)&&(k!=='elite'||next>=3));
        // A fresh challenge or story is preferred to a second safe node.
        const encounters=variety.filter(k=>['event','trap','rift','trial'].includes(k));
        const third=chooseFresh(encounters.length&&this._rng()<.75?encounters:variety);
        kinds=this._sample([danger,refuge,third].filter(Boolean),3);
      }
      r.doors=[];for(const [i,kind] of kinds.entries())r.doors.push(this._door(kind,next,i,r.doors.map(d=>d.enemy).filter(Boolean),kinds.includes('treasure')));
      if(this._expanded()){r.recentEncounterOffers=[...(r.recentEncounterOffers||[]).filter(o=>o.floor!==next&&o.floor>=next-6),...r.doors.map(d=>({floor:next,id:d.enemy||d.eventId})).filter(o=>o.id)].slice(-24);}
    }
    _enterRoom(door){
      const r=this.run;r.floor=door.floor;r.room=clone(door);r.path.push({floor:r.floor,kind:door.kind,label:door.label,...(door.enemy?{enemy:door.enemy}:{})});r.doors=[];r.rerollUsed=false;r.racialLuckUsed=false;r.featLuckUsed=false;
      this._log('Floor '+r.floor+': '+door.label+'.');
      if(['combat','elite','boss'].includes(door.kind)){this._combat(door.enemy||this._enemy(door.kind,r.floor));return}
      r.phase=door.kind;
      if(EVENT_KINDS.includes(door.kind)){
        const advertised=C().events.find(e=>e.id===door.eventId&&(e.roomKind||'event')===door.kind&&this._campaignAllows(e));
        const event=advertised||this._roomEvent(door.kind,r.floor,r.path.slice(-3,-1).some(p=>this._vaultRoom(p)));
        r.phase='event';r.eventId=event?.id||null;
        if(event){
          r.path[r.path.length-1].eventId=event.id;r.path[r.path.length-1].label=event.title;r.room.label=event.title;r.room.art=event.art;r.room.eventId=event.id;
          if(door.kind==='forge')this._buildForgeOffers();
        }
      }else if(door.kind==='merchant')this._shop();
      else if(door.kind==='treasure')this._prepareReward('treasure');
    }
    _enemyDescription(id){
      if(this.run.maxFloor===LEGACY_FLOORS&&id==='sovereign')return 'A crowned figure sits in the chamber at the tower’s height. An inverted furnace hangs from the rafters, feeding embers into its armor. As the Sovereign rises, the stairs below fall quiet. This is the last gate—your climb will end here.';
      return (this._expanded()?C().enemies[id]?.expandedDesc:null)||C().enemies[id]?.desc||'A dangerous creature guards the next chamber.';
    }
    _tacticActive(key){
      const b=this.run?.combat;return !!(this._expanded()&&b&&Number(b.conditions?.[key])>=b.turn);
    }
    _enemyTacticName(key){
      const e=C().enemies[this.run.combat.id];return e.tacticNames?.[key]||TACTIC_LABELS[key];
    }
    _enemyConditions(){
      const r=this.run,b=r?.combat;if(!this._expanded()||!b)return [];
      const active=(k,name,description,target)=>this._tacticActive(k)?{key:k,name,description,target,rounds:b.conditions[k]-b.turn+1}:null;
      return [
        active('ward','Fortified','Enemy gains +2 AC. Wait for its defense to expire or use a more accurate class ability.','enemy'),
        active('rally','Empowered','Enemy gains +2 hit and +3 physical damage on upcoming attacks. Guard to reduce damage.','enemy'),
        active('weaken','Weakened','You take −2 to hit and damage on all attacks until the effect expires.','hero'),
        active('expose','Exposed armor','Your effective armor class is reduced by 2.','hero'),
        active('poison','Poisoned','Lose '+(2+Math.floor((r.floor-1)/12))+' HP on upcoming enemy responses. Guard halves poison damage.','hero')
      ].filter(Boolean);
    }
    _addAttackProfile(){
      const r=this.run,b=r.combat,add=b.add;if(!add)return null;
      return {hit:this._attackBonus(),damage:Math.max(1,this._stat(this._class().stat))+this._dmgBonus(),die:8,criticalBonus:(r.race==='Catfolk'?8:5)+this._bonus('critDamage')+this._perkRank('executioner')*3};
    }
    _combat(id){
      const e=C().enemies[id]||C().enemies[vals(C().enemies)[0]],r=this.run;r.phase='combat';this._refreshUses(true);r.uses=r.maxUses;r.rerollUsed=false;
      id=C().enemies[id]?id:vals(C().enemies)[0];
      const {hp,ac,attack,die}=this._enemyStats(id,r.floor);
      r.combat={id,name:e.name,hp,maxHP:hp,ac,baseAC:ac,attack,die,turn:1,conditions:{},add:null,summonsUsed:0,mendsUsed:0,intent:'',intentKey:'strike',kind:e.kind,summon:null,summoned:false,guarding:false,rerollUsed:false,classState:this._newClassState()};
      this._intent();this._log(e.name+' bars your passage.');
    }
    _intent(){
      const r=this.run,b=r.combat;if(!b)return;
      const boss=b.kind==='boss',elite=b.kind==='elite',enraged=boss&&b.hp<=b.maxHP/2;
      const basePattern=enraged?['heavy','dread','heavy','strike']:boss?['strike','heavy','dread','heavy']:elite?['strike','heavy','strike','dread']:['strike','heavy','dread'];
      const e=C().enemies[b.id],tactical=this._expanded()&&(enraged?e.enragedTactics||e.tactics:e.tactics),custom=tactical|| (this._progression()?(enraged?e.enragedPattern:e.pattern):null);
      const allowed=['strike','heavy','dread',...(this._expanded()?Object.keys(TACTIC_LABELS):[])];
      const pattern=Array.isArray(custom)&&custom.length&&custom.every(x=>allowed.includes(x))?custom:basePattern;
      if(this._expanded()){
        if(!b.conditions)b.conditions={};
        if(!Number.isFinite(b.baseAC))b.baseAC=b.ac;
        b.ac=b.baseAC+(this._tacticActive('ward')?2:0);
      }
      const usable=k=>k==='summon'?!b.add&&(b.summonsUsed||0)<2:k==='mend'?b.hp<b.maxHP-Math.ceil(b.maxHP*.045)&&(b.mendsUsed||0)<2:!Object.hasOwn(TACTIC_LABELS,k)||!this._tacticActive(k);
      let key='strike';for(let i=0;i<pattern.length;i++){const k=pattern[(b.turn-1+i)%pattern.length];if(usable(k)){key=k;break;}}b.intentKey=key;
      // Persist the exact advertised intent; crossing the phase threshold mid-turn does not alter it.
      const act=this._modern()?Math.floor((r.floor-1)/12):0;
      const attack=b.attack+(key==='heavy'?1:0)+(enraged?1:0)+(this._tacticActive('rally')?2:0),bonus=(this._tacticActive('rally')?3:0)+2+(key==='heavy'?3:0)+(enraged?2:0)+(this._modern()?act+1+(boss?act*2+2:0):0)+(this._expanded()&&boss?(act>=2?3:0)+(act===4?2:0):0);
      const resolveDrain=(boss?3:2)+(this._modern()&&boss&&act>0?1:0),corruptionGain=(boss?6:4)+(enraged?2:0)+(this._modern()?act:0),exhaustedDamage=(boss?5:3)+(this._modern()?act*(boss?2:1):0);
      b.intentProfile={key,attack,bonus,resolveDrain,corruptionGain,exhaustedDamage,enraged};
      const prefix=enraged?'Enraged · ':'',flavor=e.intentNames?.[key];
      b.intent=Object.hasOwn(TACTIC_LABELS,key)?prefix+this._enemyTacticName(key):prefix+(flavor?flavor+' · ':'')+(key==='dread'?'Dread pulse · lose '+resolveDrain+' resolve and gain '+corruptionGain+' corruption; '+exhaustedDamage+' damage if drained. Guard softens it.':(key==='heavy'?'Heavy strike':'Strike')+' · +'+attack+' to hit, '+ '1d'+b.die+'+'+bonus+' damage. '+(key==='heavy'?'Guard to mitigate.':''));
    }
    // Legacy v1 saves without a profile retain exactly their previously advertised move.
    _enemyPlan(){
      const b=this.run.combat,key=b.intentKey||'strike';
      const p=b.intentProfile||{key,attack:b.attack+(key==='heavy'?1:0),bonus:2+(key==='heavy'?3:0),resolveDrain:2,corruptionGain:4,exhaustedDamage:3,enraged:false},s=this._classState();
      return {...p,attack:p.attack-(s.hex?this._hexPenalty():0)-(s.snared?4:0)-(s.discord?this._discordPenalty():0)};
    }
    _heroAC(){return this.run.ac-(this._tacticActive('expose')?2:0)+(this.run.race==='Goblin'&&!this._classState().goblinEscape?3:0)}
    _guardBonus(){return 4+this._bonus('bonusGuard')+(this._hasFeat('defensive-duelist')?2:0)}
    _mitigate(n,key,guard){const race=this.run.race;return Math.max(0,n-(race==='Dwarf'&&key==='heavy'?2:0)-(race==='Stoneblood'&&guard?1:0)-(guard&&this._hasFeat('defensive-duelist')?1:0)-(guard&&this._hasFeature('uncanny-evasion')?2:0)-(this._gear('armor').mitigation||0));
    }
    _enemyTargets(preview=false){
      const r=this.run,b=r.combat,allies=[];
      if(r.pet&&r.petHp>0)allies.push({kind:'pet',id:r.pet,data:C().pets[r.pet],hp:r.petHp});
      for(const id of r.companions)if(r.companionHp[id]>0)allies.push({kind:'companion',id,data:C().companions[id],hp:r.companionHp[id]});
      // An existing summon with one round left strikes and expires before the enemy.
      if(b.summon&&b.summon.hp>0&&(!preview||b.summon.turns>1))allies.push({kind:'summon',data:b.summon,hp:b.summon.hp});
      return allies;
    }
    _allyTargetChance(){const b=this.run.combat;return this._modern()?(b.kind==='boss'?45:b.kind==='elite'?38:30):(b.kind==='boss'?32:24)}
    _intentView(){
      const r=this.run,b=r.combat,p=this._enemyPlan(),key=p.key||b.intentKey||'strike',isDread=key==='dread';
      if(this._expanded()&&Object.hasOwn(TACTIC_LABELS,key)){
        const title=this._enemyTacticName(key)+(C().enemies[b.id].tacticNames?.[key]?' · '+TACTIC_LABELS[key]:'');
        const summaries={ward:'Raise enemy AC by 2 for the following two rounds.',rally:'Increase physical attack hit by 2 and damage by 3 for two rounds.',mend:'Restore some of the enemy’s health.',weaken:'Reduce your attack hit and damage by 2. Guard shortens the effect.',expose:'Reduce your effective AC by 2. Guard shortens the effect.',poison:'Inflict damage on subsequent enemy responses. Guard shortens the effect.',summon:'Summon a reinforcement that attacks until defeated. You can target it separately.'};
        return {key,title,summary:summaries[key],guardText:['weaken','expose','poison'].includes(key)?'Guard shortens the duration.':'Guard does not stop this enemy action.',targetText:['weaken','expose','poison'].includes(key)?'Targets you.':'Targets the enemy or summons a reinforcement.',actor:b.name,enraged:!!p.enraged};
      }
      const guardBonus=this._guardBonus(),guardAC=this._heroAC()+guardBonus;
      const allies=isDread?[]:this._enemyTargets(true);
      const allyChance=allies.length?this._allyTargetChance():0;
      const targets=[{name:r.name,kind:'hero',ac:this._heroAC(),hp:r.hp},...allies.map(a=>({name:a.data.name,kind:a.kind,ac:a.data.ac||12,hp:a.hp}))];
      const die=b.die,damageMin=1+p.bonus,damageMax=die+p.bonus,criticalBonus=Math.ceil(die/2),criticalMax=damageMax+criticalBonus;
      const guarded=n=>Math.ceil(n/2);
      const dreadPrediction=(guard)=>{
        const corruptionGain=Math.min(100-r.corruption,Math.max(0,(guard?guarded(p.corruptionGain):p.corruptionGain)-(r.race==='Infernal'?1:0)));
        const strain=corruptionGain>0&&r.corruption+corruptionGain>=70?1:0;
        const resolveLoss=Math.min(r.resolve,(guard?guarded(p.resolveDrain):p.resolveDrain)+strain),exhausted=r.resolve-resolveLoss===0;
        return {resolveLoss,corruptionGain,strain,damage:exhausted?(guard?guarded(p.exhaustedDamage):p.exhaustedDamage):0};
      };
      const prediction=isDread?dreadPrediction(false):null,guardPrediction=isDread?dreadPrediction(true):null;
      const flavor=C().enemies[b.id]?.intentNames?.[key],title=(p.enraged?'Enraged · ':'')+(flavor?flavor+' · ':'')+(isDread?'Dread pulse':key==='heavy'?'Heavy strike':'Strike');
      const summary=isDread?'Lose '+p.resolveDrain+' resolve · gain '+p.corruptionGain+' corruption · '+p.exhaustedDamage+' HP damage if resolve reaches 0.':'d20 '+signed(p.attack)+' to hit · 1d'+die+' '+signed(p.bonus)+' damage ('+damageMin+'–'+damageMax+' on a normal hit).';
      const raceDetail=!isDread&&r.race==='Dwarf'&&key==='heavy'?' Stone Endurance reduces damage to you by 2.':!isDread&&r.race==='Stoneblood'?' Granite Hide reduces guarded damage to you by 1.':!isDread&&this._heroAC()>r.ac?' Nimble Escape grants you +3 AC until targeted by a physical strike.':'';
      const detail=isDread?'No attack roll or AC check. At your current resources: −'+prediction.resolveLoss+' resolve, +'+prediction.corruptionGain+' corruption'+(prediction.damage?', −'+prediction.damage+' HP':'')+(prediction.strain?' (includes +1 resolve loss from high corruption)':'')+'. Your action may change these effects.':'Natural 1 always misses; natural 20 always hits and adds '+criticalBonus+' damage ('+(damageMin+criticalBonus)+'–'+criticalMax+' total).'+raceDetail;
      const automaticGuard=!!this._classState().ward;
      const guardText=(automaticGuard?'Arcane Ward guards your next action automatically. ':'')+(isDread?'Guard halves each effect, rounded up: −'+guarded(p.resolveDrain)+' resolve, +'+guarded(p.corruptionGain)+' corruption, '+guarded(p.exhaustedDamage)+' HP if resolve reaches 0. At current resources: −'+guardPrediction.resolveLoss+' resolve, +'+guardPrediction.corruptionGain+' corruption'+(guardPrediction.damage?', −'+guardPrediction.damage+' HP':'')+'.':'Guard grants +'+guardBonus+' AC ('+guardAC+' total) and halves damage to you ('+this._mitigate(guarded(damageMin),key,true)+'–'+this._mitigate(guarded(damageMax),key,true)+' on a normal hit; maximum '+this._mitigate(guarded(criticalMax),key,true)+' on a critical). It does not protect allies.');
      const targetText=isDread?'Targets you; cannot be redirected to allies.':allyChance?'Likely targets you ('+(100-allyChance)+'%); '+allyChance+'% chance to strike one living ally instead.':'Targets you. A summoned ally can draw its attention.';
      return {key,title,summary,detail,guardText,targetText,actor:b.name,enraged:!!p.enraged,attack:p.attack,die,bonus:p.bonus,damageMin,damageMax,criticalBonus,criticalMax,automaticGuard,resolveDrain:p.resolveDrain,corruptionGain:p.corruptionGain,exhaustedDamage:p.exhaustedDamage,guardBonus,guardAC,guardDamageMin:this._mitigate(guarded(damageMin),key,true),guardDamageMax:this._mitigate(guarded(damageMax),key,true),allyChance,targets,prediction,guardPrediction};
    }
    _roll(bonus,target,testType='check'){
      const forced=this.devMode?this._forced:null;this._forced=null;
      const passes=n=>testType==='attack'?(n===20||(n!==1&&n+bonus>=target)):n+bonus>=target;
      let d20,override=null;
      if(forced==='pass'||forced==='fail'){
        const want=forced==='pass',legal=Array.from({length:20},(_,i)=>i+1).filter(n=>passes(n)===want);d20=legal.length?legal[Math.floor(legal.length/2)]:(want?20:1);if(!legal.length)override=want;
      }else if(Number.isInteger(forced)&&forced>=1&&forced<=20)d20=forced;
      else d20=this._die(20);
      let first=null;
      // A reroll never interferes with a deliberate test roll.
      if(!forced&&d20===1&&this.run.race==='Halfling'&&!this.run.racialLuckUsed){first=d20;this.run.racialLuckUsed=true;d20=this._die(20);this._log('Lucky rerolls a natural 1 → '+d20+'.')}
      if(!forced&&first===null&&!passes(d20)&&this._bonus('reroll')>0&&!this.run.rerollUsed){first=d20;this.run.rerollUsed=true;d20=this._die(20);this._log('A relic rerolls the failed d20: '+first+' → '+d20+'.')}
      if(!forced&&first===null&&!passes(d20)&&this._hasFeat('lucky')&&!this.run.featLuckUsed){first=d20;this.run.featLuckUsed=true;d20=this._die(20);this._log('Fortune’s Favor rerolls the failed d20: '+first+' → '+d20+'.');}
      const ok=override===null?passes(d20):override;
      return {ok,roll:d20,modifier:bonus,total:d20+bonus,target,targetLabel:testType==='attack'?'AC':'DC',critical:testType==='attack'&&d20===20,forced:forced!=null,override:override!==null,reroll:first,rule:testType==='attack'?(d20===20?'Natural 20: automatic hit and critical damage':d20===1?'Natural 1: automatic miss':null):null};
    }
    _skillBonus(stat){const r=this.run,racial=r.race==='Human'?1:r.race==='Elf'&&['DEX','WIS'].includes(stat)?2:r.race==='Gnome'&&stat==='INT'?3:r.race==='Half-Elf'&&stat==='CHA'?2:0;return this._stat(stat)+(C().backgrounds[r.background].skills.includes(stat)?2:0)+this._bonus('bonusCheck')-this._strain()+racial+(this._hasFeat('skill-expert')?2:0)}
    _skill(stat,dc){return this._roll(this._skillBonus(stat),dc)}
    _result(tone,title,story,roll=null){
      const result={tone,title,story,changes:[]};if(roll)Object.assign(result,{roll:roll.roll,modifier:roll.modifier,total:roll.total,target:roll.target,targetLabel:roll.targetLabel,forced:roll.forced,override:roll.override,reroll:roll.reroll,rule:roll.rule,naturalRule:roll.rule,passed:roll.ok});
      return result;
    }
    _before(){const r=this.run;return {hp:r.hp,maxHP:r.maxHP,resolve:r.resolve,maxResolve:r.maxResolve,gold:r.gold,potions:r.potions,corruption:r.corruption,xp:r.xp,level:r.level,stats:[...r.stats],ac:r.ac,uses:r.uses,maxUses:r.maxUses,attackBonus:this._attackBonus(),damageBonus:this._dmgBonus(),gearRanks:{weapon:this._gearRank('weapon'),armor:this._gearRank('armor')},mitigation:this._gear('armor').mitigation||0,pet:r.pet,petHp:r.petHp,companionHp:{...r.companionHp},companions:r.companions.length,relics:r.relics.length,enemy:r.combat?.id,enemyHP:r.combat?.hp,enemyName:r.combat?.name,summon:r.combat?.summon?.name,summonHp:r.combat?.summon?.hp,racialSurvived:!!r.racialSurvived,classResource:this._classResource(),classStatus:r.combat?this._classView()?.status.map(x=>x.name):[],addHP:r.combat?.add?.hp||0,addName:r.combat?.add?.name,conditions:this._enemyConditions()}}
    _changes(before,killed){
      const r=this.run,fields=[['hp','HP'],['maxHP','Max HP'],['resolve','Resolve'],['maxResolve','Max resolve'],['gold','Gold'],['potions','Draughts'],['corruption','Corruption'],['xp','XP'],['level','Level'],['ac','Armor'],['uses','Ability uses'],['maxUses','Max ability uses'],['companions','Companions'],['relics','Relics']],out=[];
      for(const [k,label] of fields){let now=Array.isArray(r[k])?r[k].length:r[k],diff=now-before[k];if(Number.isFinite(diff)&&diff!==0)out.push({label,value:signed(diff),tone:(k==='corruption'?diff<0:diff>0)?'gain':'loss'})}
      if(before.stats)for(let i=0;i<r.stats.length;i++){const n=r.stats[i]-before.stats[i];if(n)out.push({label:C().stats[i],value:signed(n),tone:n>0?'gain':'loss'})}
      for(const [label,value] of [['Attack bonus',this._attackBonus()-before.attackBonus],['Damage bonus',this._dmgBonus()-before.damageBonus],['Damage reduction',(this._gear('armor').mitigation||0)-before.mitigation]])if(Number.isFinite(value)&&value!==0)out.push({label,value:signed(value),tone:value>0?'gain':'loss'});
      for(const slot of ['weapon','armor']){const diff=this._gearRank(slot)-(before.gearRanks?.[slot]||0);if(diff)out.push({label:slot==='weapon'?'Weapon forge rank':'Armor forge rank',value:signed(diff),tone:diff>0?'gain':'loss'})}
      if(!before.racialSurvived&&r.racialSurvived)out.push({label:'Relentless Endurance',value:'Survived at 1 HP',tone:'gain'});
      if(before.enemy){const hp=r.combat?.id===before.enemy?r.combat.hp:killed===before.enemy?0:null;if(hp!==null&&Number.isFinite(before.enemyHP)&&hp!==before.enemyHP)out.unshift({label:before.enemyName+' HP',value:signed(hp-before.enemyHP),tone:hp<before.enemyHP?'gain':'loss'})}
      if(r.pet===before.pet&&r.pet){const n=r.petHp-before.petHp;if(n)out.push({label:C().pets[r.pet].name+' HP',value:signed(n),tone:n>0?'gain':'loss'})}
      for(const id of r.companions)if(id in before.companionHp){const n=(r.companionHp[id]||0)-before.companionHp[id];if(n)out.push({label:C().companions[id].name+' HP',value:signed(n),tone:n>0?'gain':'loss'})}
      if(before.summon&&r.combat?.summon?.name===before.summon){const diff=r.combat.summon.hp-before.summonHp;if(diff)out.push({label:before.summon+' HP',value:signed(diff),tone:diff>0?'gain':'loss'})}
      if(before.enemy===r.combat?.id&&r.combat){
        const add=r.combat.add,addHP=add?.hp||0;
        if(before.addHP!==addHP)out.push({label:(add?.name||before.addName)+' HP',value:signed(addHP-before.addHP),tone:addHP<before.addHP?'gain':'loss'});
        const now=this._enemyConditions();for(const x of now.filter(x=>!before.conditions?.some(y=>y.key===x.key)))out.push({label:x.name,value:'Active',tone:'loss'});
        for(const x of (before.conditions||[]).filter(x=>!now.some(y=>y.key===x.key)))out.push({label:x.name,value:'Expired',tone:'gain'});
        const resource=this._classResource(),diff=resource&&before.classResource?resource.value-before.classResource.value:0;
        if(diff)out.push({label:resource.name,value:signed(diff),tone:diff>0?'gain':'loss'});
        const after=this._classView().status.map(x=>x.name);
        for(const name of after.filter(name=>!before.classStatus.includes(name)))out.push({label:name,value:'Active',tone:'gain'});
        for(const name of before.classStatus.filter(name=>!after.includes(name)))out.push({label:name,value:'Spent',tone:'loss'});
      }
      return out;
    }
    _allyDamageBonus(kind){return this._bonus(kind==='pet'?'petDamage':kind==='companion'?'companionDamage':'summonDamage')+this._perkRank('bond')*2+(this._hasFeat('inspiring-leader')?2:0)}
    _allies(){
      const r=this.run,b=r.combat,actions=[];if(!b||b.hp<=0)return actions;
      const strike=(p,baseDamage,modifier)=>{
        const state=this._classState(),scale=this._modern()?Math.floor((r.level-3)/3):0;
        modifier+=scale+(state.inspired?2:0)+(state.anthem?2:0);
        baseDamage+=scale+(state.mark?2:0)+(state.anthem?this._anthemDamage():0);
        const roll=this._die(20),total=roll+modifier,hit=roll===20||(roll!==1&&total>=b.ac),damage=hit?Math.min(b.hp,Math.max(1,baseDamage+(roll===20?2:0))):0;
        b.hp-=damage;const story=hit?p.name+' deals '+damage+' damage to '+b.name+'.':p.name+' misses '+b.name+'.';
        this._log(story+' (d20 '+roll+signed(modifier)+' vs AC '+b.ac+').');
        actions.push({actor:p.name,target:b.name,damage,story,sfx:p===b.summon?this._sfx('summon'):'enemy',tone:hit?(roll===20?'critical':'hit'):'miss',roll,modifier,total,targetAC:b.ac,changes:damage?[{label:b.name+' HP',value:signed(-damage),tone:'gain'}]:[]});
      };
      if(r.pet&&r.petHp>0){const p=C().pets[r.pet];strike(p,p.damage+this._allyDamageBonus('pet'),4)}
      for(const id of r.companions){if(b.hp<=0)break;const p=C().companions[id];if((r.companionHp[id]||0)>0)strike(p,p.damage+this._allyDamageBonus('companion'),4)}
      const summon=b.summon;if(summon&&summon.hp>0&&summon.turns>0&&b.hp>0){strike(summon,summon.damage+this._allyDamageBonus('summon'),5);summon.turns--;if(summon.turns===0){this._log(summon.name+' dissolves into embers.');b.summon=null}}
      if(b.classState?.inspired)b.classState.inspired--;
      return actions;
    }
    _enemyTurn(guard=false){
      const r=this.run,b=r.combat;if(!b||b.hp<=0)return null;
      const before=this._before(),p=this._enemyPlan(),key=p.key||b.intentKey||'strike';
      const s=this._classState(),flavor=C().enemies[b.id]?.intentNames?.[key],wasPoisoned=this._tacticActive('poison'),existingAdd=b.add;
      let action={tone:'hit',title:'ENEMY ATTACK',story:'',actor:b.name,target:r.name,damage:0,resolveLoss:0,corruptionGain:0,changes:[],sfx:key==='dread'?'shadow':/flame|ash-hound|coal|furnace|seraph/.test(b.id)?'fire':/wraith|mirror|pilgrim|shade|specter/.test(b.id)?'shadow':/construct|gargoyle|titan|stalker/.test(b.id)?'blunt':/revenant|sentinel|sovereign|gravewarden|boneguard/.test(b.id)?'sword':/astral|star|prism|oracle/.test(b.id)?'arcane':'enemy'};
      if(s.glamour){
        s.glamour=false;action.tone='guard';action.title='ENEMY ENTRANCED';action.story=b.name+' loses its response under Fey Glamour.';
      }else if(this._expanded()&&Object.hasOwn(TACTIC_LABELS,key)){
        const c=b.conditions||(b.conditions={}),act=Math.floor((r.floor-1)/12),name=this._enemyTacticName(key),rounds=guard?1:2;
        action.title=name.toUpperCase();action.target=['ward','rally','mend','summon'].includes(key)?b.name:r.name;
        action.tone=['ward','rally','mend'].includes(key)?'buff':key==='summon'?'summon':'debuff';action.sfx=key==='ward'?'blunt':key==='mend'?'heal':key==='rally'?'thunder':key==='summon'?'arcane':key==='poison'?'nature':'shadow';
        if(key==='ward'){c.ward=b.turn+2;action.story=b.name+' fortifies its defenses: +2 AC for the next two rounds.';}
        if(key==='rally'){c.rally=b.turn+2;action.story=b.name+' becomes empowered: +2 hit and +3 physical damage for the next two rounds.';}
        if(key==='mend'){const n=Math.min(b.maxHP-b.hp,Math.ceil(b.maxHP*.09),10+act*6);b.hp+=n;b.mendsUsed=(b.mendsUsed||0)+1;action.healed=n;action.story=b.name+' restores '+n+' HP. You can interrupt future recovery by dealing a finishing blow.';}
        if(key==='weaken'||key==='expose'||key==='poison'){
          c[key]=b.turn+rounds;
          action.story=b.name+' '+(key==='weaken'?'weakens your offense (−2 hit and damage)':key==='expose'?'exposes your armor (−2 AC)':'inflicts poison ('+(2+act)+' HP on each subsequent enemy response)')+' for '+rounds+' round'+(rounds===1?'':'s')+'.'+(guard?' Your guard shortens its duration.':'');
        }
        if(key==='summon'){
          const hp=6+act*5+(b.kind==='boss'?6:0);b.add={name:ADD_NAMES[b.id]||'Bound Thrall',art:C().enemies[ADD_ART[b.id]||'boneguard']?.art,hp,maxHP:hp,ac:11+act,damage:2+act+(b.kind==='boss'?1:0)};b.summonsUsed=(b.summonsUsed||0)+1;action.summonName=b.add.name;action.summonArt=b.add.art;action.summonHP=hp;action.target=b.add.name;action.story=b.name+' summons '+b.add.name+' ('+hp+' HP). It attacks on subsequent enemy turns. Destroy it with the reinforcement attack or focus on the main enemy.';
        }
      }else if(key==='dread'){
        this._resolve(-Math.ceil(p.resolveDrain*(guard?.5:1)));this._corrupt(Math.ceil(p.corruptionGain*(guard?.5:1)));
        if(r.resolve===0){const n=guard?Math.ceil(p.exhaustedDamage/2):p.exhaustedDamage;action.damage=Math.min(r.hp,n);this._hp(-n);}
        action.resolveLoss=Math.max(0,before.resolve-r.resolve);action.corruptionGain=Math.max(0,r.corruption-before.corruption);
        action.tone='dread';action.title=guard?'DREAD PULSE · GUARDED':'DREAD PULSE';
        const effects=[action.resolveLoss?'−'+action.resolveLoss+' resolve':'',action.corruptionGain?'+'+action.corruptionGain+' corruption':'',action.damage?'−'+action.damage+' HP':''].filter(Boolean);
        action.story=b.name+' unleashes '+(flavor||'a pulse of dread')+'. '+(guard?'Your guard dampens its force. ':'')+(effects.length?effects.join(' · ')+'.':'The pulse cannot weaken you further.');
      }else{
        let target=null;const allies=this._enemyTargets();
        // Minions attract a little more attention on elite/boss turns; guarding shields the hero only.
        if(allies.length&&this._rng()<this._allyTargetChance()/100)target=this._pick(allies);
        const heroAC=this._heroAC(),ac=target?(target.data.ac||12):heroAC+(guard?this._guardBonus():0),a=p.attack,roll=this._die(20),total=roll+a;
        s.snared=false;s.discord=false;if(!target&&r.race==='Goblin')s.goblinEscape=true;
        const name=target?target.data.name:r.name;Object.assign(action,{target:name,roll,modifier:a,total,targetAC:ac});
        if(roll===1||(roll!==20&&total<ac)){
          const blocked=guard&&!target&&roll!==1&&total>=heroAC;
          action.tone=blocked?'guard':'miss';action.title=blocked?'ENEMY ATTACK BLOCKED':'ENEMY MISSES';
          action.story=blocked?name+' deflects '+b.name+'’s strike with their guard.':b.name+' misses '+name+(roll===1?' (natural 1).':'.');
        }else{
          const raw=this._die(b.die)+p.bonus+(roll===20?Math.ceil(b.die/2):0);
          const n=target?raw:this._mitigate(guard?Math.ceil(raw/2):raw,key,guard);
          let loss=n;
          if(!target){loss=Math.min(r.hp,n);this._hp(-n);}
          else if(target.kind==='pet'){loss=Math.min(r.petHp,n);r.petHp=Math.max(0,r.petHp-n);}
          else if(target.kind==='companion'){loss=Math.min(r.companionHp[target.id],n);r.companionHp[target.id]=Math.max(0,r.companionHp[target.id]-n);}
          else {loss=Math.min(b.summon.hp,n);b.summon.hp=Math.max(0,b.summon.hp-n);if(!b.summon.hp){this._log(b.summon.name+' is dispersed.');b.summon=null}}
          action.damage=loss;action.tone=roll===20?'critical':guard&&!target?'guard':'hit';
          action.title=roll===20?'ENEMY CRITICAL HIT':guard&&!target?'GUARD ABSORBS BLOW':key==='heavy'?'ENEMY HEAVY HIT':'ENEMY HIT';
          action.story=b.name+(flavor?' uses '+flavor+' against ':' strikes ')+name+' for '+loss+' damage.'+(guard&&!target?' Your guard reduces the '+raw+' incoming damage.':'')+(roll===20?' Natural 20!':'');
        }
        action.story+=' (d20 '+roll+signed(a)+' = '+total+' vs AC '+ac+').';
      }
      // Reinforcements and poison deal visible secondary damage on later enemy turns.
      // A newly summoned add does not attack until the following response; a defeated
      // one disappears immediately. Guard blunts both forms of attrition.
      const extra=[];
      if(!s.glamour&&action.title!=='ENEMY ENTRANCED'&&r.hp>0){
        if(wasPoisoned){const raw=2+Math.floor((r.floor-1)/12),n=Math.min(r.hp,guard?Math.ceil(raw/2):raw);this._hp(-n);extra.push({name:'Poison',damage:n});}
        if(existingAdd&&b.add===existingAdd&&r.hp>0){const raw=existingAdd.damage,n=Math.min(r.hp,this._mitigate(guard?Math.ceil(raw/2):raw,'strike',guard));this._hp(-n);extra.push({name:existingAdd.name,damage:n});}
      }
      if(extra.length){action.secondaryDamage=extra;action.story+=' '+extra.map(x=>x.name+' deals '+x.damage+' HP damage'+(guard?' (guarded)':'')+'.').join(' ');}
      if(r.hp>before.hp-action.damage&&action.target===r.name&&action.damage>0){action.story+=r.racialSurvived&&!before.racialSurvived?' Relentless Endurance saves you at 1 HP.':' A life-saving relic restores your health.';}
      b.turn++;this._intent();
      action.changes=this._changes(before,null);
      // _changes() tracks long-lived allies. Summon losses need a separate chip when dispelled.
      if(before.summon&&!b.summon&&action.target===before.summon&&action.damage>0)action.changes.push({label:before.summon+' HP',value:signed(-action.damage),tone:'loss'});
      this._log(action.title+': '+action.story);
      return action;
    }
    _winCombat(result){
      const r=this.run,b=r.combat,kind=b.kind,enemy=b.name;
      this._killed=b.id;r.combat=null;r.roomsCleared++;
      const gold=(this._modern()?(kind==='boss'?34:kind==='elite'?13:7)+Math.floor((r.floor-1)/12)*(kind==='elite'?3:2):(kind==='boss'?28:kind==='elite'?16:8)+r.floor)+this._bonus('goldVictory')+(r.race==='Corvakin'?3:0);
      this._gold(gold);this._xp(this._modern()?(kind==='boss'?120+Math.floor((r.floor-1)/12)*30:kind==='elite'?48+Math.floor(r.floor*.5):30+Math.floor(r.floor*.4)):(kind==='boss'?120:kind==='elite'?65:40));this._hp(this._bonus('healVictory')+(this._expanded()&&r.floor>36?3:this._modern()?1:0));this._resolve(1+this._bonus('resolveVictory')+(r.race==='Aetherborn'?1:0));
      if(this._bonus('cursePower')>0)this._corrupt(3);
      this._corrupt(-(this._bonus('cleanseVictory')+this._perkRank('purification')*2));
      if(this._bonus('healAlliesVictory')>0)this._healAllies(this._bonus('healAlliesVictory'));
      if(this._hasFeat('inspiring-leader')){if(r.pet&&r.petHp>0)r.petHp=Math.min(C().pets[r.pet].hp,r.petHp+3);for(const id of r.companions)if(r.companionHp[id]>0)r.companionHp[id]=Math.min(C().companions[id].hp,r.companionHp[id]+3);}
      if(this._hasFeature('relentless-pursuit')){this._hp(3);this._resolve(2);this._log('Relentless Pursuit restores 3 HP and 2 Resolve.');}
      if(this._modern()){if(r.petHp>0)r.petHp=Math.min(C().pets[r.pet].hp,r.petHp+1);for(const id of r.companions)if(r.companionHp[id]>0)r.companionHp[id]=Math.min(C().companions[id].hp,r.companionHp[id]+1);}
      this._log(enemy+' falls. You earn '+gold+' gold and experience.');
      let story=result.story+' '+enemy+' falls. You earn '+gold+' gold and experience.';
      if(kind==='boss'){
        r.defeatedBosses=r.defeatedBosses||[];if(!r.defeatedBosses.includes(b.id))r.defeatedBosses.push(b.id);
        if(r.floor>=r.maxFloor){this._finish('victory',enemy+' falls. The tower bows to your will.');return {...result,tone:'victory',title:'SPIRE CONQUERED',story:story+' '+r.endReason}}
        const expanded=this._expanded(),modern=this._progression(),late=expanded&&r.floor>=36,heal=Math.ceil(r.maxHP*(late?.55:expanded?.48:modern?.4:.3));
        this._hp(heal);this._resolve(late?6:modern?4:3);this._corrupt(late?-22:modern?-14:-10);r.potions+=expanded?2:1;this._healAllies(late?14:modern?8:6);
        story+=' You break the guardian’s seal and a healing ember restores you before the next act.';
      }
      this._prepareReward(kind);return {...result,tone:'victory',title:kind==='boss'?'MILESTONE BOSS DEFEATED':'ENCOUNTER WON',story};
    }
    // Shared attack profiles keep previewed modifiers authoritative in every campaign.
    _sfx(id){
      const cls=this.run.class,w=(this._gear('weapon').name||this._class().weapon).toLowerCase();
      if(id==='racial')return this.run.race==='Dragonkin'?'fire':'arcane';
      if(id==='potion'||id==='road-prayer')return 'heal';
      if(id==='guard')return 'blunt';
      if(id==='summon')return ({Fighter:'blunt',Ranger:'nature',Rogue:'shadow',Cleric:'radiant',Wizard:'fire',Warlock:'shadow',Paladin:'radiant',Bard:'thunder'})[cls];
      if(id==='signature')return ({Fighter:this._sfx('attack'),Ranger:'nature',Rogue:'dagger',Cleric:'heal',Wizard:'fire',Warlock:'shadow',Paladin:'radiant',Bard:'thunder'})[cls];
      if(id==='technique')return ({Fighter:'blunt',Ranger:'bow',Rogue:'shadow',Cleric:'heal',Wizard:'arcane',Warlock:'shadow',Paladin:'radiant',Bard:'thunder'})[cls];
      if(id==='special')return ({Fighter:this._sfx('attack'),Ranger:'bow',Rogue:'dagger',Cleric:'radiant',Wizard:'arcane',Warlock:'shadow',Paladin:'radiant',Bard:'thunder'})[cls];
      return /bow|arrow/.test(w)?'bow':/dagger|knife/.test(w)?'dagger':/staff|mace|maul|hammer|club/.test(w)?'blunt':/wand|scepter|orb|tome/.test(w)?'arcane':/glaive|blade|scythe|rapier|sword|edge/.test(w)?'sword':({Wizard:'arcane',Warlock:'shadow',Ranger:'bow',Rogue:'dagger',Cleric:'blunt'})[cls]||'sword';
    }
    _newClassState(){return {techniqueUsed:false,resource:this._hasFeature('unbroken-vow')||this._hasFeature('font-inspiration')?2:['Paladin','Bard'].includes(this.run.class)||this._hasFeature('veteran-momentum')?1:0}}
    _cureCost(){return this._hasFeature('channel-divinity')?2:3}
    _sunHeal(){return this._hasFeature('hunger-pact')?9:6}
    _oathHeal(){return this._hasFeature('aura-resolve')?9:6}
    _purgeAmount(){return this._hasFeature('improved-smite')?8:6}
    _burnDamage(){return this._hasFeature('sustained-flame')?4:3}
    _burnRounds(){return this._hasFeature('sustained-flame')?3:2}
    _hexDamage(){return this._hasFeature('eldritch-surge')?6:4}
    _hexPenalty(){return this._hasFeature('eldritch-surge')?4:3}
    _pactRounds(){return this._hasFeature('pact-mastery')?3:2}
    _discordHeal(){return this._hasFeature('beacon-hope')?6:3}
    _discordPenalty(){return this._hasFeature('beacon-hope')?6:5}
    _classResource(){
      const cls=this.run.class,name=this._class().signature?.resource;
      return name?{name,value:this._classState().resource??(['Paladin','Bard'].includes(cls)?1:0),max:3,description:cls==='Bard'?'Gain one on successful Resonant Verse. Spend one on Discordant Cadence.':'Gain one on successful attacks or Guard. Spend two on '+this._class().signature.name+'.'}:null;
    }
    _gainResource(n=1){const s=this._classState(),resource=this._classResource();if(resource)s.resource=clamp(resource.value+n,0,resource.max)}
    _cureAmount(){return Math.max(11,Math.ceil(this.run.maxHP*(this._expanded()?.48:.42)))+(this._hasFeature('blessed-restoration')?4:0)}
    _markDamage(){return (this._expanded()?6:4)+(this._hasFeature('deadly-quarry')?2:0)}
    _anthemDamage(){return (this._expanded()?3:1)+(this._hasFeature('song-valor')?2:0)}
    _clericHitHeal(){return (this._expanded()?6:4)+(this._hasFeature('blessed-restoration')?2:0)}
    _cure(){const r=this.run,before=r.hp;this._resolve(-this._cureCost());this._hp(this._cureAmount());return this._result('success','CURE WOUNDS','Divine warmth restores '+(r.hp-before)+' HP to you.')}
    _raceView(){
      const r=this.run,t=C().races[r.race].trait,s=this._classState();
      const used=!!(t.active?s.racialUsed:r.race==='Half-Orc'?r.racialSurvived:r.race==='Halfling'?r.racialLuckUsed:r.race==='Orc'?s.orcFerocity:r.race==='Goblin'?s.goblinEscape:false);
      return {...t,active:!!t.active,used};
    }
    _classProfile(id){
      const r=this.run,k=this._class(),state=this._classState(),cls=r.class,tactic=id==='technique',special=id==='special',signature=id==='signature',racial=id==='racial';
      let hit=this._attackBonus(),damage=this._dmgBonus(),die=8;
      if(special){
        hit+=({Ranger:3,Rogue:4,Wizard:5,Warlock:3,Paladin:3})[cls]||2;
        damage+=k.damage+this._classBonus('classPower');die=0;
      }else if(tactic){
        hit+=3;damage+=k.damage-2+(state.mark?8:0);die=0;
      }else if(signature){
        hit+=cls==='Rogue'?3:2;damage+=({Fighter:5,Rogue:9,Wizard:5,Paladin:6})[cls]||0;
        if(cls==='Wizard'){damage+=this._classBonus('classPower')+9;die=0;}else damage+=Math.max(1,this._stat(k.stat));
      }else if(racial){
        hit+=this._stat('CON')-this._stat(k.stat);damage+=8+this._stat('CON');die=0;
      }else damage+=Math.max(1,this._stat(k.stat));
      if(state.mark){hit+=2;damage+=this._markDamage();}
      if(state.exposed)hit+=2;
      if(state.hidden){hit+=4;damage+=9;}
      if(state.riposte)damage+=6;
      if(state.pact)damage+=5;
      if(state.anthem){hit+=2;damage+=this._anthemDamage()}
      if(state.hex)damage+=this._hexDamage();
      if(r.race==='Orc'&&!state.orcFerocity)damage+=3;
      if((special||signature)&&this._hasFeature('combat-superiority'))damage+=3;
      if(tactic&&this._hasFeature('volley-expert'))damage+=5;
      if(signature&&this._hasFeature('sneak-attack'))damage+=5;
      if(signature&&this._hasFeature('improved-smite'))damage+=6;
      if((special||signature)&&this._hasFeature('empowered-evocation'))damage+=3;
      return {hit,damage,die,criticalBonus:(r.race==='Catfolk'?8:5)+this._bonus('critDamage')+this._perkRank('executioner')*3};
    }
    _classView(){
      if(!this.run)return null;
      const r=this.run,def=CLASS_COMBAT[r.class],s=this._classState(),status=[];
      if(s.mark)status.push({name:'Marked prey',description:'+2 to your attack rolls and +'+this._markDamage()+' damage; allies deal +2 damage on hit.'});
      if(s.exposed)status.push({name:'Exposed',description:'+2 to your next attack roll; enables Backstab.'});
      if(s.hidden)status.push({name:'Hidden',description:'Your next attack gains +4 hit, +9 damage, and is guarded; enables Backstab.'});
      if(s.riposte)status.push({name:'Riposte prepared',description:'Your next successful attack deals +6 damage.'});
      if(s.ward)status.push({name:'Arcane ward',description:'Your next action is guarded.'});
      if(s.pact)status.push({name:'Blood pact',description:'+5 damage to your next '+s.pact+' attacks.'});
      if(s.blessing)status.push({name:'Consecrated',description:'Heal 5 HP on your next '+s.blessing+' successful attacks.'});
      if(s.inspired)status.push({name:'Inspired allies',description:'Allies have +2 to hit for '+s.inspired+' round(s).'});
      if(s.anthem)status.push({name:'Anthem',description:'You and allies have +2 hit and +'+this._anthemDamage()+' damage for this encounter.'});
      if(s.snared)status.push({name:'Briar snare',description:'−4 to the enemy’s next physical attack roll.'});
      if(s.burning)status.push({name:'Burning',description:this._burnDamage()+' fire damage after each of your next '+s.burning+' actions, until extinguished.'});
      if(s.hex)status.push({name:'Witchmark',description:'Your hits deal +'+this._hexDamage()+' damage; enemy physical attacks have −'+this._hexPenalty()+' hit.'});
      if(s.discord)status.push({name:'Discordance',description:'−'+this._discordPenalty()+' to the enemy’s next physical attack roll.'});
      const resource=this._classResource();
      return {name:r.class,primary:def.primary,technique:def.technique,uses:r.uses,maxUses:r.maxUses,techniqueReady:!s.techniqueUsed&&r.resolve>=this._tacticCost(),techniqueUsed:!!s.techniqueUsed,techniqueCost:this._tacticCost(),signature:this._class().signature,...(resource?{resource}:{}),status};
    }
    _classOptions(){
      const r=this.run,k=this._class(),cls=r.class,def=CLASS_COMBAT[cls],s=this._classState(),cost=this._tacticCost(),resource=this._classResource(),attackText=id=>{
        const p=this._classProfile(id);return 'D20 '+signed(p.hit)+' to hit · '+(p.die?'1d'+p.die+' '+signed(p.damage):Math.max(1,p.damage))+' damage on hit (+'+p.criticalBonus+' on critical).';
      };
      const primaryText={
        Fighter:'Guard this turn, even if your attack misses. A hit builds Momentum.'+(this._hasFeature('second-wind')&&!s.secondWindUsed?' Second Wind restores up to 4 HP.':''),Ranger:'A hit marks the enemy for the encounter: +2 to your attack rolls and +'+this._markDamage()+' damage; allies deal +2 damage.',
        Rogue:'A hit exposes the target: +2 on your next attack roll, enables Backstab.',Cleric:'Restore 2 resolve immediately and heal '+this._clericHitHeal()+' HP on hit.',
        Wizard:'A highly accurate spell that pierces enemy armor.',Warlock:'Costs 1 resolve and adds corruption; a hit refunds the resolve and heals '+this._sunHeal()+' HP.',
        Paladin:'Heal '+this._oathHeal()+' HP and gain 1 Conviction on a successful hit.',Bard:'Restore 2 resolve immediately; a hit gains 1 Inspiration and inspires allies (+2 hit for two rounds).'
      };
      const techniqueText={
        Fighter:'Guard and prepare a riposte: +6 damage on your next successful attack.',
        Ranger:attackText('technique')+(s.mark?' Marked prey bonus included.':' Mark prey first for +'+(8+this._markDamage())+' damage and +2 hit.'),
        Rogue:'Guard and disappear: regain 1 spent primary use, then gain +4 hit and +9 damage on your next attack, which is guarded.',
        Cleric:'Restore '+Math.max(9,Math.ceil(r.maxHP*.30))+' HP, heal allies up to 5 HP and guard this turn.',
        Wizard:'Guard this turn and next, and recover 1 spent primary ability use.',
        Warlock:'Guard, gain corruption, heal 5 HP, recover 2 resolve and 1 spent primary ability use. Your next '+this._pactRounds()+' attacks deal +5 damage.',
        Paladin:'Guard, heal '+this._oathHeal()+' HP and remove 12 corruption. Your next two successful attacks heal 5 HP.',
        Bard:'Guard, heal allies up to 6 HP, and inspire yourself and allies (+2 hit and +'+this._anthemDamage()+' damage for this encounter).'
      };
      const signatureText={
        Fighter:attackText('signature')+' Guard this turn. Costs 2 Momentum ('+resource?.value+'/3).',
        Ranger:'Guard and mark the enemy as you set the briar snare: its next physical attack suffers −4 hit. Once per encounter · 1 Resolve.',
        Rogue:attackText('signature')+' Requires Exposed or Hidden. Consumes that opening; guards you '+(this._expanded()?'even on a miss':'on hit')+', no ability use required.',
        Cleric:'Heal yourself for up to '+this._cureAmount()+' HP without rolling. Costs '+this._cureCost()+' Resolve; '+(this._hasFeature('radiant-bulwark')?'guard the enemy’s response.':'the enemy still acts.'),
        Wizard:attackText('signature')+' On hit, burns for '+this._burnDamage()+' damage after each of your next '+this._burnRounds()+' actions. Costs 1 spell use and 2 Resolve.',
        Warlock:'Sacrifice 4 HP and gain corruption. All subsequent hits deal +'+this._hexDamage()+' damage and enemy physical attacks suffer −'+this._hexPenalty()+' hit. Once per encounter.',
        Paladin:attackText('signature')+' Remove '+this._purgeAmount()+' corruption, hit or miss. Costs 2 Conviction ('+resource?.value+'/3).',
        Bard:'Heal each ally for up to '+this._discordHeal()+' HP and impose −'+this._discordPenalty()+' hit on the next physical enemy response. Costs 1 Inspiration ('+resource?.value+'/3).'
      };
      const signatureReady={Fighter:resource?.value>=2,Ranger:!s.signatureUsed&&r.resolve>=1,Rogue:!!(s.exposed||s.hidden),Cleric:r.hp<r.maxHP&&r.resolve>=this._cureCost(),Wizard:r.uses>0&&r.resolve>=2&&!s.burning,Warlock:!s.hex&&r.hp>4,Paladin:resource?.value>=2,Bard:resource?.value>=1&&!s.discord};
      const options=[
        item('attack','Attack with '+(this._gear('weapon').name||k.weapon),attackText('attack'),'Attack',false,{roll:true,sfx:this._sfx('attack'),item:this._itemInfo('weapon',r.equipment?.weapon)}),
        item('special',def.primary,attackText('special')+' '+primaryText[cls]+' '+r.uses+'/'+r.maxUses+' uses available.','Class ability',r.uses<=0||(cls==='Warlock'&&r.resolve<1),{roll:true,sfx:this._sfx('special'),classAction:true,cost:{uses:1,resolve:cls==='Warlock'?1:0}}),
        item('technique',def.technique,techniqueText[cls]+' Costs '+cost+' resolve. '+(s.techniqueUsed?'Already used this encounter.':'Once per encounter.'),'Class technique',!!s.techniqueUsed||r.resolve<cost,{roll:cls==='Ranger',sfx:this._sfx('technique'),classAction:true,cost:{uses:0,resolve:cost}}),
        item('signature',k.signature.name,signatureText[cls],'Class signature',!signatureReady[cls],{roll:['Fighter','Rogue','Wizard','Paladin'].includes(cls),sfx:this._sfx('signature'),classAction:true,cost:{uses:cls==='Wizard'?1:0,resolve:({Cleric:this._cureCost(),Wizard:2,Ranger:1})[cls]||0,...(['Fighter','Paladin','Bard'].includes(cls)?{resource:cls==='Bard'?1:2}:{})}})
      ];
      const race=this._raceView();
      if(race.active)options.push(item('racial',race.name,(r.race==='Dragonkin'?attackText('racial')+' ':'')+race.description+(race.used?' Already used.':''),'Racial ability',race.used||(r.race==='Dragonkin'&&r.resolve<1),{roll:r.race==='Dragonkin',classAction:true,raceAction:true,sfx:this._sfx('racial'),cost:{uses:0,resolve:r.race==='Dragonkin'?1:0}}));
      return options;
    }
    _classCombatAct(id){
      const r=this.run,b=r.combat,cls=r.class,def=CLASS_COMBAT[cls],s=b.classState||(b.classState=this._newClassState());
      let guard=!!s.ward,result; if(s.ward)s.ward=0;
      const signature=id==='signature',racial=id==='racial';
      if(id==='attack'||id==='special'||(id==='technique'&&cls==='Ranger')||(signature&&['Fighter','Rogue','Wizard','Paladin'].includes(cls))||(racial&&r.race==='Dragonkin')){
        const special=id==='special',tactic=id==='technique',profile=this._classProfile(id);
        const roll=this._roll(profile.hit,b.ac,'attack'),notes=[];
        if(s.hidden){s.hidden=0;guard=true;}if(s.exposed)s.exposed=0;if(s.pact)s.pact--;
        if(tactic){this._resolve(-this._tacticCost());s.techniqueUsed=true;}
        if(racial){s.racialUsed=true;this._resolve(-1);}
        if(signature){
          if(cls==='Fighter'){this._gainResource(-2);guard=true;}
          if(cls==='Rogue'&&this._expanded()){guard=true;if(!roll.ok)notes.push('You evade retaliation despite the missed Backstab.');}
          if(cls==='Paladin'){this._gainResource(-2);const before=r.corruption;this._corrupt(-this._purgeAmount());notes.push('Purge '+(before-r.corruption)+' corruption.');}
          if(cls==='Wizard'){r.uses--;this._resolve(-2);}
        }
        if(special){
          r.uses--;
          if(cls==='Fighter'){guard=true;if(this._hasFeature('second-wind')&&!s.secondWindUsed){s.secondWindUsed=true;const hp=r.hp;this._hp(4);notes.push('Second Wind restores '+(r.hp-hp)+' HP.');}}
          if(cls==='Warlock'){this._resolve(-1);this._corrupt(2);notes.push('The pact exacts its toll.');}
          if(cls==='Cleric'||cls==='Bard'){const before=r.resolve;this._resolve(2);notes.push('Restore '+(r.resolve-before)+' resolve.');}
        }
        let damage=0;
        if(roll.ok){
          damage=Math.min(b.hp,Math.max(1,profile.damage+(profile.die?this._die(profile.die):0)+(roll.critical?profile.criticalBonus:0)));b.hp-=damage;
          if(r.race==='Orc'&&!s.orcFerocity){s.orcFerocity=true;notes.push('First Blood adds 3 damage.');}
          if(s.riposte){s.riposte=0;notes.push('Your riposte lands.');}
          if(s.blessing){const before=r.hp;this._hp(5);s.blessing--;notes.push('Consecration restores '+(r.hp-before)+' HP.');}
          if(!signature&&['Fighter','Paladin'].includes(cls))this._gainResource();
          if(signature&&cls==='Rogue'){guard=true;notes.push('Backstab catches the enemy off balance; you are guarded.');}
          if(signature&&cls==='Wizard'){s.burning=this._burnRounds();notes.push('The enemy is burning.');}
          if(special){
            if(cls==='Ranger'){s.mark=true;notes.push('Prey marked.');}
            if(cls==='Rogue'){s.exposed=true;notes.push('The enemy is exposed.');}
            if(cls==='Cleric'||cls==='Warlock'||cls==='Paladin'){const before=r.hp;this._hp(cls==='Cleric'?this._clericHitHeal():cls==='Warlock'?this._sunHeal():this._oathHeal());notes.push('Restore '+(r.hp-before)+' HP.');if(cls==='Warlock'){const resolve=r.resolve;this._resolve(1);notes.push('Refund '+(r.resolve-resolve)+' resolve.');}}
            if(cls==='Bard'){s.inspired=2;this._gainResource();notes.push('Gain Inspiration and inspire allies.');}
          }
        }
        const name=special?def.primary:tactic?def.technique:signature?this._class().signature.name:racial?C().races[r.race].trait.name:(this._gear('weapon').name||this._class().weapon),title=roll.ok?(roll.critical?'CRITICAL HIT':'ATTACK HIT'):'ATTACK MISSED';
        result=this._result(roll.ok?(roll.critical?'critical':'success'):'failure',title,(roll.ok?name+' hits '+b.name+' for '+damage+' damage.':name+' misses '+b.name+'.')+' '+notes.join(' '),roll);
      }else if(signature){
        const name=this._class().signature.name;let story='';
        switch(cls){
          case 'Ranger':s.signatureUsed=true;s.snared=true;s.mark=true;guard=true;this._resolve(-1);story='You mark your prey and guard while briar roots clutch its feet. Its next physical attack has −4 hit.';break;
          case 'Cleric':result=this._cure();if(this._hasFeature('radiant-bulwark')){guard=true;result.story+=' Radiant Bulwark guards you.';}break;
          case 'Warlock':s.hex=true;this._hp(-4);const old=r.corruption;this._corrupt(4);story='Your blood seals a witchmark (+ '+(r.corruption-old)+' corruption). Your hits gain '+this._hexDamage()+' damage and the foe loses '+this._hexPenalty()+' physical hit.';break;
          case 'Bard':this._gainResource(-1);s.discord=true;this._healAllies(this._discordHeal());story='Discordant notes mend your allies and disrupt the enemy’s next physical attack (−'+this._discordPenalty()+' hit).';break;
        }
        if(!result)result=this._result('success',name.toUpperCase(),story);
      }else if(racial){
        s.racialUsed=true;s.glamour=true;result=this._result('success','FEY GLAMOUR','The enemy is entranced and will lose its next response.');
      }else if(id==='technique'){
        s.techniqueUsed=true;this._resolve(-this._tacticCost());guard=true;
        const before=r.hp;let story='';
        switch(cls){
          case 'Fighter':s.riposte=true;story='You brace for retaliation. Your next successful attack gains +6 damage.';break;
          case 'Rogue':s.hidden=true;r.uses=Math.min(r.maxUses,r.uses+1);story='You slip into smoke, recovering one spent use. Your next attack gains +4 to hit and +9 damage and is guarded.';break;
          case 'Cleric':this._hp(Math.max(9,Math.ceil(r.maxHP*.30)));this._healAllies(5);story='The radiant ward restores '+(r.hp-before)+' HP, mends allies and guards you.';break;
          case 'Wizard':s.ward=1;r.uses=Math.min(r.maxUses,r.uses+1);story='An arcane ward protects this action and the next, replenishing a spent spell use.';break;
          case 'Warlock':this._corrupt(4);this._hp(5);this._resolve(2);s.pact=this._pactRounds();r.uses=Math.min(r.maxUses,r.uses+1);story='Blood-pact magic guards you, heals '+(r.hp-before)+' HP, restores resolve and a spent use, and empowers your next '+this._pactRounds()+' attacks, at a corruption cost.';break;
          case 'Paladin':this._hp(this._oathHeal());this._corrupt(-12);s.blessing=2;story='You consecrate the ground, casting out corruption and restoring '+(r.hp-before)+' HP. Your next two successful attacks heal you.';break;
          case 'Bard':s.anthem=true;this._healAllies(6);story='You rally your expedition: +2 to hit and +'+this._anthemDamage()+' damage for yourself and every ally until the fight ends.';break;
        }
        result=this._result('success',def.technique.toUpperCase(),story);
      }else if(id==='guard'){
        guard=true;if(['Fighter','Paladin'].includes(cls))this._gainResource();
        result=this._result('choice','GUARDED','You brace for the next strike, gaining armor and reducing damage.');
      }else if(id==='potion'){
        result=this._result('success','DRAUGHT DRUNK','You restore '+this._draught()+' hit points.');
      }else if(id==='summon'){
        const k=this._class(),summon=k.summon;this._resolve(-3);b.summoned=true;b.summon={...summon,hp:summon.hp,maxHP:summon.hp,ac:summon.ac||12,turns:3+this._bonus('summonTurns')};result=this._result('success','SUMMONED',summon.name+' materializes to fight beside you.');
      }
      if(result)result.sfx=this._sfx(id);
      return {result,guard};
    }
    _combatAct(id){
      const r=this.run,b=r.combat,beforePlayer=this._before(),burning=this._classState().burning;
      let result,guard;
      if(id==='strike-add'&&b.add){
        const a=b.add,p=this._addAttackProfile(),roll=this._roll(p.hit,a.ac,'attack'),damage=roll.ok?Math.min(a.hp,Math.max(1,this._die(p.die)+p.damage+(roll.critical?p.criticalBonus:0))):0;
        a.hp-=damage;const killed=a.hp<=0;if(killed)b.add=null;
        result=this._result(roll.ok?(roll.critical?'critical':'success'):'failure',killed?'REINFORCEMENT DEFEATED':roll.ok?'REINFORCEMENT HIT':'ATTACK MISSED',roll.ok?'You hit '+a.name+' for '+damage+' damage.'+(killed?' It collapses.':''):a.name+' evades your attack.',roll);
        result.sfx=this._sfx('attack');guard=!!this._classState().ward;if(guard)this._classState().ward=0;
      }else ({result,guard}=this._classCombatAct(id));
      if(!result)return this._result('choice','WAIT','You watch the shadows.');
      if(burning&&b.hp>0){const damage=Math.min(this._burnDamage(),b.hp);b.hp-=damage;this._classState().burning--;result.story+=' Cinder embers deal '+damage+' fire damage.';}
      this._log(result.title+': '+result.story+(result.roll!==undefined?' (d20 '+result.roll+signed(result.modifier)+' vs '+result.target+').':''));
      result.playerChanges=this._changes(beforePlayer,null);
      result.playerAction={...result,changes:result.playerChanges};delete result.playerAction.playerChanges;
      result.alliedActions=this._allies();result.enemyAction=null;
      if(b.hp<=0)return this._winCombat(result);
      result.enemyAction=this._enemyTurn(guard);
      if(r.hp<=0){this._finish('defeat','You fall to '+b.name+'.');return {...result,tone:'failure',title:'EXPEDITION ENDED',story:result.story+' '+r.endReason}}
      return result;
    }
    _relicOffer(n=1,rare=false,preferClass=false,elite=false){
      const r=this.run,rel=C().relics,pool=vals(rel).filter(id=>this._eligibleItem(rel[id])&&!r.relics.includes(id)&&this._depthMin(rel[id])<=r.floor&&(!/legendary/i.test(rel[id].rarity)||r.floor>=(this._modern()?12:5)));
      const picks=[];
      if(n>0&&preferClass&&this._modern()){
        const matching=pool.filter(id=>this._exclusive(rel[id])),strong=elite?matching.filter(id=>rel[id].elitePreferred||/rare|legendary/i.test(rel[id].rarity)):[];
        const start=this._pick(strong.length?strong:matching);
        if(start)picks.push(start);
      }
      if(rare&&picks.length<n&&this._progression()){
        const quality=pool.filter(id=>!picks.includes(id)&&/rare|legendary/i.test(rel[id].rarity)),newElite=elite?quality.filter(id=>rel[id].elitePreferred):[];
        const first=this._pick(newElite.length&&this._rng()<.6?newElite:quality);
        if(first)picks.push(first);
      }
      return [...picks,...this._sample(pool.filter(id=>!picks.includes(id)),n-picks.length)];
    }
    _equipmentOffer(n=1,preferClass=false,opts={}){
      const r=this.run,data=C().equipment,pool=vals(data).filter(id=>this._eligibleItem(data[id])&&!Object.values(r.equipment).includes(id)&&this._depthMin(data[id])<=r.floor&&(!opts.slot||data[id].slot===opts.slot)&&!(opts.exclude||[]).includes(id));
      if(this._expanded()&&opts.curated){
        const picks=[],recent=r.recentGearOffers||[];
        while(picks.length<n){
          let choices=pool.filter(id=>!picks.includes(id));if(!choices.length)break;
          // Elite loot prioritizes quality. Rotate the fresh options within that tier.
          if(opts.elite){const strong=choices.filter(id=>data[id].elitePreferred||/rare|legendary/i.test(data[id].rarity));if(strong.length)choices=strong;}
          const fresh=choices.filter(id=>!recent.includes(id));if(fresh.length)choices=fresh;
          if(preferClass&&picks.length===0){const exclusive=choices.filter(id=>this._exclusive(data[id]));if(exclusive.length)choices=exclusive;}
          if(opts.elite){const better=choices.filter(id=>{const d=data[id],cur=C().equipment[r.equipment[d.slot]]||{};return ['attack','damage','ac','classPower','classUses','tacticCost'].some(k=>((d[k]||0)-(cur[k]||0))*(k==='tacticCost'?-1:1)>0);});if(better.length)choices=better;}
          picks.push(this._pick(choices));
        }
        return picks;
      }
      const first=preferClass&&n>0&&this._modern()?this._pick(pool.filter(id=>this._exclusive(data[id]))):null;
      return first?[first,...this._sample(pool.filter(id=>id!==first),n-1)]:this._sample(pool,n);
    }
    _prepareReward(kind){
      const r=this.run;let picks=[];
      // Periodic rewards, elites, treasure and bosses intentionally favor a
      // class item if the current depth has any unowned matching item.
      r.rewardCount=(r.rewardCount||0)+1;
      if(this._expanded())return this._prepareExpandedReward(kind);
      const classRelicReady=this._modern()&&vals(C().relics).some(id=>this._exclusive(C().relics[id])&&this._eligibleItem(C().relics[id])&&!r.relics.includes(id)&&this._depthMin(C().relics[id])<=r.floor);
      const classGearReady=this._modern()&&vals(C().equipment).some(id=>this._exclusive(C().equipment[id])&&this._eligibleItem(C().equipment[id])&&!Object.values(r.equipment).includes(id)&&this._depthMin(C().equipment[id])<=r.floor);
      const preferClass=(classRelicReady||classGearReady)&&(['elite','boss','treasure'].includes(kind)||r.rewardCount%3===1);
      const relicN=['boss','treasure'].includes(kind)?2:kind==='elite'?(this._modern()?1:2):((preferClass&&classRelicReady)||this._rng()<(this._modern()?.17:.72)?1:0);
      const relics=this._relicOffer(relicN,kind==='boss',preferClass);
      for(const id of relics)picks.push({id:'reward-relic-'+id,kind:'relic',key:id});
      for(const id of this._equipmentOffer(kind==='treasure'?2:!this._modern()||kind!=='normal'||preferClass||this._rng()<.5?1:0,preferClass&&!relics.some(id=>this._exclusive(C().relics[id]))))picks.push({id:'reward-gear-'+id,kind:'gear',key:id});
      picks.push({id:'reward-supplies',kind:'supplies',key:'supplies'});
      if(kind==='normal'||kind==='treasure')picks.push({id:'reward-gold',kind:'gold',key:'gold'});
      r.reward={kind,picks};if(kind!=='treasure')r.phase='reward';
    }
    _prepareExpandedReward(kind){
      const r=this.run,picks=[],elite=kind==='elite'||kind==='boss',treasure=kind==='treasure',valuable=elite||treasure;
      const classRelicReady=vals(C().relics).some(id=>this._exclusive(C().relics[id])&&this._eligibleItem(C().relics[id])&&!r.relics.includes(id)&&this._depthMin(C().relics[id])<=r.floor);
      const classGearReady=vals(C().equipment).some(id=>this._exclusive(C().equipment[id])&&this._eligibleItem(C().equipment[id])&&!Object.values(r.equipment).includes(id)&&this._depthMin(C().equipment[id])<=r.floor);
      const preferClass=(classRelicReady||classGearReady)&&(valuable||r.rewardCount%3===1);
      const relicN=kind==='boss'||treasure?2:elite?1:((preferClass&&classRelicReady)||this._rng()<.17?1:0);
      const relics=this._relicOffer(relicN,elite,preferClass,elite);
      for(const id of relics)picks.push({id:'reward-relic-'+id,kind:'relic',key:id});
      const curated={curated:true,elite},gear=[];
      if(valuable){
        // Offer different slots instead of two competing weapons or suits of armor.
        for(const slot of ['weapon','armor'])gear.push(...this._equipmentOffer(1,preferClass,{...curated,slot}));
        if(gear.length<2)gear.push(...this._equipmentOffer(2-gear.length,preferClass,{...curated,exclude:gear}));
      }else if(preferClass||this._rng()<.5)gear.push(...this._equipmentOffer(1,preferClass&&!relics.some(id=>this._exclusive(C().relics[id])),curated));
      for(const id of gear)picks.push({id:'reward-gear-'+id,kind:'gear',key:id});
      r.recentGearOffers=[...(r.recentGearOffers||[]),...gear].slice(-8);
      const slots=kind==='boss'?['weapon','armor']:elite?[this._pick(['weapon','armor'])]:(treasure&&this._rng()<.4)?[this._pick(['weapon','armor'])]:[];
      for(const slot of slots)picks.push({id:'reward-enhance-'+slot,kind:'enhance',key:slot,rank:this._gearRank(slot)+1});
      picks.push({id:'reward-supplies',kind:'supplies',key:'supplies'});
      if(kind==='normal'||treasure)picks.push({id:'reward-gold',kind:'gold',key:'gold'});
      r.reward={kind,picks};if(!treasure)r.phase='reward';
    }
    _rewardOptions(){
      const r=this.run;let list=(r.reward?.picks||[]).filter(p=>p.kind==='relic'?this._eligibleItem(C().relics[p.key]):p.kind==='gear'?this._eligibleItem(C().equipment[p.key])&&(!this._expanded()||!Object.values(r.equipment).includes(p.key)):p.kind==='enhance'?this._expanded()&&['weapon','armor'].includes(p.key)&&p.rank===this._gearRank(p.key)+1:true).map(p=>{
        const info=p.kind==='enhance'?this._itemInfo(p.key,r.equipment[p.key],undefined,p.rank):this._itemInfo(p.kind,p.key,p.kind==='gold'?12:p.kind==='supplies'?1:undefined),extra={item:info,art:info?.art};
        if(p.kind==='relic'){const x=C().relics[p.key];return item(p.id,x.name,x.desc,'Relic · '+x.rarity+(this._exclusive(x)?' · '+r.class:'') ,false,extra)}
        if(p.kind==='gear'){const x=C().equipment[p.key];return item(p.id,info.name,info.desc+' · replaces your '+x.slot+' equipment.','Equipment · '+x.rarity+(this._exclusive(x)?' · '+r.class:'') ,false,extra)}
        if(p.kind==='enhance')return item(p.id,'Temper '+p.key+' · '+info.name,info.desc+' Choose this reward to raise your forge rank without paying gold.','Enhancement · +'+p.rank,false,extra);
        if(p.kind==='supplies')return item(p.id,'Take supplies','Gain 1 healing draught and restore 2 HP.','Supplies',false,extra);
        return item(p.id,'Take coin pouch','Gain 12 gold.','Gold',false,extra);
      });
      list.push(item('continue','Leave without a reward','Continue climbing.','Leave'));return list;
    }
    _rewardAct(id){
      const r=this.run,p=r.reward?.picks.find(o=>o.id===id);let story='You leave the remaining rewards behind.',title='CONTINUE CLIMBING';
      if(p){
        if(p.kind==='relic'){this._addRelic(p.key);title='RELIC ACQUIRED';story=C().relics[p.key].name+' hums with borrowed power. '+C().relics[p.key].desc;}
        if(p.kind==='gear'){this._equip(p.key);title='EQUIPMENT ACQUIRED';story='You equip '+this._gear(C().equipment[p.key].slot).name+'. '+C().equipment[p.key].desc;}
        if(p.kind==='enhance'){if(!this._enhance(p.key,p.rank))return null;title='EQUIPMENT TEMPERED';story='You forge the spoils into '+this._gear(p.key).name+'. Your '+p.key+' rank rises to +'+p.rank+' and carries over to future equipment.';}
        if(p.kind==='supplies'){r.potions++;this._hp(2);title='SUPPLIES FOUND';story='You gather a healing draught and tend your wounds.'}
        if(p.kind==='gold'){this._gold(12);title='COIN POUCH FOUND';story='You take the pouch of gold.'}
      }
      if(r.phase==='treasure')r.roomsCleared++;
      this._route();return this._result(p?'success':'choice',title,story);
    }
    _shopPrices(){
      const act=this._modern()?Math.max(0,Math.floor((this.run.floor-1)/12)):0;
      return this._modern()?{relic:32+act*9,rare:44+act*13,potion:10+act*2,heal:16+act*3,pet:32+act*6,companion:36+act*6,gearMultiplier:1.45+act*.2}:{relic:22,rare:30,potion:8,heal:12,pet:24,companion:28,gearMultiplier:1};
    }
    _shop(){
      const r=this.run,stock=[],prices=this._shopPrices();
      for(const id of this._relicOffer(1,false,true)){const rel=C().relics[id];stock.push({id:'buy-relic-'+id,kind:'relic',key:id,price:/rare|legendary/i.test(rel.rarity)?prices.rare:prices.relic})}
      for(const id of this._equipmentOffer(2,true,{curated:this._expanded()}))stock.push({id:'buy-gear-'+id,kind:'gear',key:id,price:Math.max(1,Math.ceil((C().equipment[id].price||18)*prices.gearMultiplier))});
      const pet=this._pick(vals(C().pets).filter(id=>id!==r.pet&&this._atDepth(C().pets[id],r.floor)));if(pet)stock.push({id:'buy-pet-'+pet,kind:'pet',key:pet,price:prices.pet});
      if(r.companions.length<2){const co=this._pick(vals(C().companions).filter(id=>!r.companions.includes(id)&&this._atDepth(C().companions[id],r.floor)));if(co)stock.push({id:'buy-companion-'+co,kind:'companion',key:co,price:prices.companion})}
      r.shop={stock,potions:3};
    }
    _shopOptions(){
      const r=this.run,prices=this._shopPrices(),draught=this._itemInfo('draught','draught',1),list=[item('buy-potion','Healing draught',prices.potion+' gold · Restore '+this._draughtRange()+' HP when used in combat or on the road.',prices.potion+' Gold',r.gold<prices.potion||r.shop.potions<=0,{item:draught,art:draught.art}),item('buy-heal','Merchant’s field treatment',prices.heal+' gold · Restore up to 10 HP, once per visit.',prices.heal+' Gold',r.gold<prices.heal||r.hp>=r.maxHP||r.shop.healed)];
      for(const s of r.shop.stock){if(s.kind==='relic'&&!this._eligibleItem(C().relics[s.key])||s.kind==='gear'&&(!this._eligibleItem(C().equipment[s.key])||this._expanded()&&Object.values(r.equipment).includes(s.key))||s.kind==='pet'&&!this._atDepth(C().pets[s.key],r.floor)||s.kind==='companion'&&!this._atDepth(C().companions[s.key],r.floor))continue;const info=this._itemInfo(s.kind,s.key);if(info)list.push(item(s.id,info.name,s.price+' gold · '+info.desc+(s.kind==='pet'&&r.pet?' · replaces your active pet.':''),s.price+' Gold',r.gold<s.price||(s.kind==='companion'&&r.companions.length>=2),{item:info,art:info.art,price:s.price}))}
      list.push(item('continue','Leave the bazaar','Return to the branching passages.','Leave'));return list;
    }
    _shopAct(id){
      const r=this.run;if(id==='continue'){r.roomsCleared++;this._route();return this._result('choice','BAZAAR LEFT','You take your findings and resume the climb.')}
      if(id==='buy-potion'){this._gold(-this._shopPrices().potion);r.potions++;r.shop.potions--;return this._result('success','DRAUGHT PURCHASED','The merchant passes you a sealed healing draught.')}
      if(id==='buy-heal'){this._gold(-this._shopPrices().heal);const before=r.hp;this._hp(10);r.shop.healed=true;return this._result('success','WOUNDS TREATED','The merchant binds your wounds, restoring '+(r.hp-before)+' HP.')}
      const s=r.shop.stock.find(x=>x.id===id);if(!s)return this._result('choice','NO TRADE','The offer is gone.');
      this._gold(-s.price);r.shop.stock=r.shop.stock.filter(x=>x.id!==id);
      if(s.kind==='relic'){this._addRelic(s.key);return this._result('success','RELIC PURCHASED','You acquire '+C().relics[s.key].name+'.')}
      if(s.kind==='gear'){this._equip(s.key);return this._result('success','EQUIPMENT PURCHASED','You equip '+this._gear(C().equipment[s.key].slot).name+'.')}
      if(s.kind==='pet'){this._pet(s.key);return this._result('success','PET RECRUITED',C().pets[s.key].name+' joins your expedition.')}
      this._companion(s.key);return this._result('success','COMPANION RECRUITED',C().companions[s.key].name+' joins your expedition.');
    }
    _event(){return C().events.find(x=>x.id===this.run.eventId)}
    _forgeUpgrade(slot,id){
      const current=this._gear(slot),candidate=C().equipment[id];
      if(!candidate||candidate.slot!==slot||!this._eligibleItem(candidate)||this._depthMin(candidate)>this.run.floor)return false;
      const keys=slot==='weapon'?['attack','damage','classPower','classUses','tacticCost']:['ac','classPower','classUses','tacticCost'];
      const delta=keys.map(k=>((candidate[k]||0)-(current[k]||0))*(k==='tacticCost'?-1:1));
      return delta.every(d=>d>=0)&&delta.some(d=>d>0);
    }
    _buildForgeOffers(){
      const r=this.run,stock={};
      if(this._expanded()){
        const act=Math.max(0,Math.floor((r.floor-1)/12));
        for(const slot of ['weapon','armor']){
          const rank=this._gearRank(slot);
          stock[slot]={enhance:true,slot,id:r.equipment[slot]||null,rank:rank+1,price:12+8*rank+4*act,resolvePrice:Math.min(9,5+Math.floor(rank/2))};
        }
        r.room.forgeOffers=stock;return;
      }
      for(const slot of ['weapon','armor']){
        const ids=vals(C().equipment).filter(id=>this._forgeUpgrade(slot,id)),
          preferred=ids.filter(id=>this._exclusive(C().equipment[id]));
        const id=this._pick(preferred.length?preferred:ids);
        if(id)stock[slot]={id,price:Math.max(6,Math.ceil((C().equipment[id].price||18)*this._shopPrices().gearMultiplier*.85))};
      }
      r.room.forgeOffers=stock;
    }
    _eventOption(o){
      if(!o?.forgeSlot)return o;
      const offered=this.run.room?.forgeOffers?.[o.forgeSlot];
      if(this._expanded()){
        const slot=o.forgeSlot,rank=this._gearRank(slot)+1;
        if(!offered?.enhance||offered.rank!==rank)return {...o,description:'The forge is cold. Salvage or leave instead.',unavailable:true};
        const info=this._itemInfo(slot,this.run.equipment[slot],undefined,rank),resolve=Number.isFinite(o.forgeResolve),resource=resolve?'resolve':'gold',cost=resolve?offered.resolvePrice:offered.price;
        return {...o,label:'Temper '+slot+' · '+info.name,description:'Spend '+cost+' '+resource+'. '+info.desc,
          tag:'Forge · '+cost+' '+resource,item:info,art:info.art,
          effect:{enhance:{slot,rank},[resource]:-cost,story:'The forge tempers your '+slot+' to '+info.name+'. Its forge rank rises to +'+rank+' and carries over to future equipment.'}};
      }
      if(!offered||!this._forgeUpgrade(o.forgeSlot,offered.id)){
        return {...o,description:'No genuine upgrade for your current equipment is available. Salvage or leave instead.',unavailable:true};
      }
      const info=this._itemInfo('gear',offered.id),resolve=Number.isFinite(o.forgeResolve),
        cost=resolve?o.forgeResolve:offered.price,resource=resolve?'resolve':'gold';
      return {...o,label:o.label+' · '+info.name,description:'Spend '+cost+' '+resource+'. '+info.desc+' Replaces your currently equipped '+o.forgeSlot+'.',
        tag:'Forge · '+cost+' '+resource,item:info,art:info.art,
        effect:{gear:offered.id,[resource]:-cost,story:'The forge reshapes your equipment into '+info.name+'. '+info.desc}};
    }
    _expensive(o){
      // Prevent gold-for-item or paid attempts from creating free trades.
      const r=this.run,e=o.effect;if(o.unavailable||Number.isFinite(o.safeHP)&&r.hp<=o.safeHP)return true;
      if(e?.gold<0&&r.gold<-e.gold)return true;
      if(e?.potions<0&&r.potions<-e.potions)return true;
      if(e?.resolve<0&&r.resolve<-e.resolve)return true;
      const ally=e?.companion||o.success?.companion;if(ally&&r.companions.length>=2&&!r.companions.includes(ally))return true;
      if(o.success?.gold<0&&(o.success.pet||o.success.companion||o.success.relic)&&r.gold<-o.success.gold)return true;
      if(this._expanded()){
        // A success-only price must be affordable before gambling on the check.
        // A failed check's injury/resolve loss is a consequence, not an entry fee.
        if(o.success?.gold<0&&r.gold<-o.success.gold||o.success?.potions<0&&r.potions<-o.success.potions||o.success?.resolve<0&&r.resolve<-o.success.resolve)return true;
        for(const eff of [e,o.success]){
          if(!eff)continue;
          if(eff.pet&&!this._atDepth(C().pets[eff.pet],r.floor)||eff.companion&&!this._atDepth(C().companions[eff.companion],r.floor))return true;
          // This prevents a deterministic trade for capacity that cannot be gained.
          if(eff.statBoost&&r.stats[C().stats.indexOf(eff.statBoost.stat)]>=20||eff.maxResolve>0&&(r.resolveTraining||0)>=4)return true;
        }
      }
      return false;
    }
    _effect(e={}){
      const r=this.run;
      if(this._expanded()){
        const hp=clamp(Math.trunc(e.maxHP||0),0,4),resolve=clamp(Math.trunc(e.maxResolve||0),0,Math.max(0,4-(r.resolveTraining||0)));
        if(hp>0){r.maxHP+=hp;this._hp(hp);this._log('Permanent training increases maximum HP by '+hp+'.')}
        if(resolve>0){r.resolveTraining=(r.resolveTraining||0)+resolve;r.maxResolve+=resolve;this._resolve(resolve);this._log('Permanent training increases maximum resolve by '+resolve+'.')}
        if(e.statBoost){const i=C().stats.indexOf(e.statBoost.stat),amount=clamp(Math.trunc(e.statBoost.amount||0),0,1);
          if(i>=0&&amount>0&&r.stats[i]<20){r.stats[i]=Math.min(20,r.stats[i]+amount);this._log('Permanent training improves '+e.statBoost.stat+' by '+amount+'.')}}
      }
      if(Number.isFinite(e.hp))this._hp(e.hp);
      if(Number.isFinite(e.hpPercent))this._hp(Math.ceil(r.maxHP*e.hpPercent/100));
      if(Number.isFinite(e.healAllies))this._healAllies(e.healAllies);
      if(Number.isFinite(e.gold))this._gold(e.gold);
      if(Number.isFinite(e.resolve))this._resolve(e.resolve);
      if(Number.isFinite(e.corruption))this._corrupt(e.corruption);
      if(Number.isFinite(e.potions))r.potions=Math.max(0,r.potions+e.potions);
      if(Number.isFinite(e.xp))this._xp(e.xp);
      if(e.relic){const id=typeof e.relic==='string'?e.relic:this._relicOffer(1)[0];if(!id||!this._addRelic(id))this._gold(8)}
      if(e.gear)this._equip(e.gear);
      if(e.enhance)this._enhance(e.enhance.slot,e.enhance.rank);
      if(e.pet)this._pet(e.pet);if(e.companion)this._companion(e.companion);
    }
    _eventAct(i){
      const e=this._event(),r=this.run,o=this._eventOption(e?.options[i]);if(!o){this._route();return this._result('choice','PASSAGE CHOSEN','You move onward.')}
      if(this._expensive(o))return null;
      let roll=null,eff=o.effect||{},title='CHOICE MADE',tone='choice';
      if(o.stat){roll=this._skill(o.stat,o.dc);eff=(roll.ok?o.success:o.failure)||{};title=roll.ok?'CHECK PASSED':'CHECK FAILED';tone=roll.ok?'success':'failure'}
      if(eff.gear){title='EQUIPMENT REFORGED';tone='success'}
      if(eff.enhance){title='EQUIPMENT ENHANCED';tone='success'}
      this._effect(eff);const story=eff.story||o.description||o.label;
      if(r.hp<=0){this._finish('defeat','Your injuries prove fatal.');return this._result('failure','EXPEDITION ENDED',story+' '+r.endReason,roll)}
      r.roomsCleared++;this._route();return this._result(tone,title,story,roll);
    }
    _gateRest(){return this._expanded()&&this._milestones().includes(this.run.floor+1)}
    _restPercent(){return this._gateRest()?38:this._modern()?28:35}
    _restAct(id){
      const r=this.run,before=r.hp,gate=this._gateRest();
      if(id==='rest-heal'){this._hp(Math.ceil(r.maxHP*this._restPercent()/100));this._resolve(2);this._corrupt(-6);this._healAllies(6)}
      if(id==='rest-meditate'){this._resolve(6);this._corrupt(-18);this._healAllies(3)}
      if(id==='rest-supplies'){r.potions++;this._healAllies(5)}
      if(gate&&id!=='continue')r.potions++;
      let story=id==='rest-heal'?'You rest among warded embers, restoring '+(r.hp-before)+' HP.':id==='rest-meditate'?'The silence of the sanctuary steadies your mind and quiets the corruption.':id==='rest-supplies'?'You refill one draught from a cache of medicinal herbs.':'You leave the sanctuary.';
      if(gate&&id!=='continue')story+=' A pilgrim’s offering grants an additional healing draught before the guardian.';
      r.roomsCleared++;this._route();return this._result(id==='continue'?'choice':'success',id==='continue'?'RESUME CLIMB':'REFUGE FOUND',story);
    }
    _finish(phase,reason){
      const r=this.run;if(!r)return;
      r.phase=phase;r.endReason=reason;r.combat=null;r.doors=[];r.room=null;
      if(this._progression())r.pendingPerks=0;
      if(this._expanded()){r.pendingFeats=[];delete r.levelupResumeDoors;}
      if(!r.finalized){
        const modern=this._progression(),victory=phase==='victory',earned=Math.ceil(Math.max(0,r.floor*2+(victory?(modern?18:12):0))*(r.difficulty==='ascendant'?1.25:1));
        r.runEssence=earned;r.finalized=true;r.newUnlocks=[];r.ascendantJustUnlocked=false;
        if(this.meta.lastCompleted!==r.id){
          const previousUnlocks=[...this.meta.unlockedRelics],alreadyAscendant=this.meta.ascendantUnlocked;
          this.meta.runs++;if(victory){this.meta.wins++;if(modern){this.meta.campaignWins++;this.meta.ascendantUnlocked=true;if(r.difficulty==='ascendant')this.meta.ascendantWins++;}}
          this.meta.bestFloor=Math.max(this.meta.bestFloor,r.floor);this.meta.essence+=earned;this.meta.lastCompleted=r.id;this._unlock();
          r.newUnlocks=this.meta.unlockedRelics.filter(id=>!previousUnlocks.includes(id));r.ascendantJustUnlocked=!alreadyAscendant&&this.meta.ascendantUnlocked;
        }
        this._log(reason+' You carry '+earned+' essence into future expeditions.'+(r.ascendantJustUnlocked?' Ascendant difficulty is now unlocked.':''));
      }
    }
    abandon(){
      if(!this.run||terminal(this.run.phase))return this.getView();
      this._finish('defeat','You withdraw from the tower.');this.run.outcome=this._result('failure','EXPEDITION ABANDONED',this.run.endReason);this.save();return this.getView();
    }
    _summary(){
      const r=this.run;if(!r||!terminal(r.phase))return null;
      let defeated=[...(r.defeatedBosses||[])];
      // Historic 10-floor saves predate explicit boss tracking. Floors beyond a gate prove it was passed.
      if(r.maxFloor===LEGACY_FLOORS){
        if(r.floor>5&&!defeated.includes('gravewarden'))defeated.unshift('gravewarden');
        if(r.phase==='victory'&&!defeated.includes('sovereign'))defeated.push('sovereign');
      }
      return {reachedFloor:r.floor,maxFloor:r.maxFloor,level:r.level,roomsCleared:r.roomsCleared||0,bosses:defeated.map(id=>({id,name:C().enemies[id]?.name||id})),essence:r.runEssence||0,relicCount:r.relics.length,newUnlocks:[...(r.newUnlocks||[])],ascendantUnlocked:!!r.ascendantJustUnlocked,difficulty:r.difficulty||'normal',victory:r.phase==='victory'};
    }
    getView(){
      const r=this.run,m=this.meta,base={run:r,meta:m,devMode:this.devMode,result:r?.outcome||null,items:r?this._inventory():null,intent:r?.phase==='combat'?this._intentView():null,enemyConditions:r?.phase==='combat'?this._enemyConditions():[],campaign:this._campaign(),classCombat:r?this._classView():null,raceTrait:r?this._raceView():null,perks:r?this._perkView():[],progression:r?this._progressionView():null,summary:this._summary()};
      if(!r)return {...base,phase:'title',title:'The Ashen Spire',subtitle:'An expedition beyond the known world',story:'Choose a new expedition to enter the tower.',art:'art/spire.webp',options:[]};
      const phase=r.phase;
      let title='',subtitle='Floor '+r.floor+' / '+r.maxFloor,story='',art='art/crypts.webp',options=[];
      if(phase==='route'){
        const next=r.floor+1,milestone=this._milestones().includes(next);title=milestone?'Milestone gate':'Choose your passage';subtitle='Next floor '+next+' / '+r.maxFloor+' · '+base.campaign.actName;
        story=next===r.maxFloor?'The summit lies beyond the blackened gate. Only the final guardian stands between you and victory.':milestone?'A guardian seals the way into the next act. Your route below has prepared you for this trial.':next===base.campaign.startFloor&&next>1?'The guardian’s seal is broken. The architecture and dangers of '+base.campaign.actName+' await you.':'The tower shifts. Each doorway leads to a distinct risk, opportunity, or reward. Choose your next chamber.';
        art=base.campaign.act>=2?'art/forge.webp':'art/crypts.webp';
        options=r.doors.map(d=>item(d.id,d.label,d.desc,this._roomType(d.kind).label,false,{kind:d.kind,art:d.art,floor:d.floor,risk:d.risk||this._doorInfo(d.kind).risk,rewardHint:d.rewardHint||this._doorInfo(d.kind).rewardHint,...(d.enemy&&C().enemies[d.enemy]?{enemyPreview:this._enemyStats(d.enemy,d.floor)}:{})}));
        if(r.potions>0&&r.hp>0&&r.hp<r.maxHP)options.push(item('road-potion','Drink healing draught','Restore '+this._draughtRange()+' HP before entering the next chamber.','Draught',false,{item:base.items.draught,art:base.items.draught.art,sfx:'heal'}));
        if(r.class==='Cleric'&&r.hp>0&&r.hp<r.maxHP)options.push(item('road-prayer','Cure Wounds','Heal up to '+this._cureAmount()+' HP before entering the next chamber. Costs '+this._cureCost()+' Resolve.','Class signature',r.resolve<this._cureCost(),{classAction:true,cost:{uses:0,resolve:this._cureCost()},sfx:'heal'}));
      }else if(phase==='combat'){
        const b=r.combat,e=C().enemies[b.id],k=this._class();title=e.name;story=this._enemyDescription(b.id);art=e.art||'art/crypts.webp';subtitle='Floor '+r.floor+' / '+r.maxFloor+' · Round '+b.turn+(b.kind==='boss'?' · Boss':b.kind==='elite'?' · Elite':'');
        const weapon=this._gear('weapon');
        options=[
          ...this._classOptions(),
          ...(this._expanded()&&b.add?[item('strike-add','Attack '+b.add.name,'D20 '+signed(this._addAttackProfile().hit)+' to hit · 1d8 '+signed(this._addAttackProfile().damage)+' damage. Defeat this reinforcement to stop its attacks.','Reinforcement',false,{roll:true,sfx:this._sfx('attack')})]:[]),
          item('guard','Guard','Gain +'+this._guardBonus()+' AC and halve incoming damage. Can dull dread pulses.','Defense',false,{sfx:this._sfx('guard')}),
          item('potion','Drink healing draught','Restore '+this._draughtRange()+' HP; the enemy takes its turn.','Healing',r.potions<=0||r.hp>=r.maxHP,{item:base.items.draught,sfx:this._sfx('potion')}),
          item('summon','Summon '+k.summon.name,'Costs 3 resolve. Once per encounter · lasts '+(3+this._bonus('summonTurns'))+' rounds.','Summon',b.summoned||r.resolve<3,{sfx:this._sfx('summon')})
        ];
      }else if(phase==='event'){
        const e=this._event();title=e?.title||'A choice in the dark';story=this._expanded()&&e?.id==='forge-ember-anvil'?'A smith’s bellows breathe on their own. Slabs of dormant ember-steel lie next to a scaled hammer. The anvil accepts the weapon or armor you already carry, reforging its temper. Each visit can raise its forge rank again, no matter how rare or refined the equipment.':e?.story||'The passage is empty.';art=e?.art||'art/mystery.webp';options=e?(e.options||[]).map((raw,i)=>{const o=this._eventOption(raw);return item('event-'+i,o.label,o.description+(o.stat?' · '+(C().labels?.[C().stats.indexOf(o.stat)]||o.stat)+': d20 '+signed(this._skillBonus(o.stat))+' vs DC '+o.dc:''),o.tag||(o.stat?'Check · DC '+o.dc:'Choice'),this._expensive(o),{roll:!!o.stat,...(o.item?{item:o.item,art:o.art}:{})})}): [item('continue','Continue climbing')];
      }else if(phase==='reward'||phase==='treasure'){
        title=phase==='treasure'?'The hidden treasury':'Choose your spoils';story=phase==='treasure'?'Warm gold and engraved relics glimmer through the dust. You may take one prize.':'Among the shattered armor and fading embers, choose one reward to carry onward.';art=phase==='treasure'?(r.room?.art||C().roomTypes.treasure.art):'art/treasure.webp';options=this._rewardOptions();
      }else if(phase==='merchant'){
        title='The Wandering Bazaar';story='An itinerant trader watches you from behind a brazier. Spend gold on equipment, companions, supplies, or mysterious relics before the road rises again.';art='art/bazaar.webp';options=this._shopOptions();
      }else if(phase==='rest'){
        title='A sanctioned refuge';story='A rune-bound hearth burns without smoke. Recover your strength, meditate, or gather supplies. The sanctuary allows only one respite before its wards fade.';art='art/sanctuary.webp';options=[item('rest-heal','Rest at the ember','Restore '+this._restPercent()+'% of max HP, 2 resolve, reduce corruption by 6 and mend allies.'+(this._gateRest()?' Gain 1 guardian-preparation draught.':''),'Rest'),item('rest-meditate','Meditate','Restore 6 resolve, reduce corruption by 18 and heal allies slightly.'+(this._gateRest()?' Gain 1 guardian-preparation draught.':''),'Resolve'),item('rest-supplies','Gather healing herbs','Gain '+(this._gateRest()?2:1)+' draught'+(this._gateRest()?'s':'')+' and heal allies slightly.','Supplies',false,{item:base.items.draught,art:base.items.draught.art}),item('continue','Press onward','Leave the refuge undisturbed.','Leave')];
      }else if(phase==='levelup'){
        const pending=base.progression.pending,feat=pending?.kind==='feat';
        title=feat?'Milestone · Choose a feat':'Level up · Choose a path';story=feat?'A new feat is available from level '+pending.level+'. Choose a lasting talent for this expedition.':'Your victories have forged experience into strength. Choose a lasting specialization for this expedition.';
        art='art/sanctuary.webp';subtitle='Level '+(pending?.level||r.level)+' · '+(feat?'Feat':'Specialization')+' awaiting selection';options=this._levelupOptions();
      }else if(terminal(phase)){
        title=phase==='victory'?'The tower has fallen':'The flame goes out';story=(r.endReason||'Your expedition has ended.')+' You earned '+r.runEssence+' essence. New starting relics unlock at depth milestones.'+(r.ascendantJustUnlocked?' Ascendant difficulty unlocked.':'');art=phase==='victory'?'art/spire.webp':'art/crypts.webp';subtitle='Reached floor '+r.floor+' / '+r.maxFloor;options=[];
      }
      return {...base,phase,title,subtitle,story,art,options};
    }
    act(id){
      const r=this.run;if(!r||terminal(r.phase))return this.getView();
      const opt=this.getView().options.find(o=>o.id===id&&!o.disabled);if(!opt)return this.getView();
      const before=this._before(),itemBefore=this._itemSnapshot(),phase=r.phase;this._killed=null;let result;
      if(r.phase==='route'){
        if(id==='road-potion'){result=this._result('success','DRAUGHT DRUNK','You restore '+this._draught()+' HP before pressing onward.')}
        else if(id==='road-prayer'){result=this._cure();result.sfx='heal'}
        else{const d=r.doors.find(o=>o.id===id);this._enterRoom(d);result=this._result('choice','DOOR CHOSEN','You enter '+d.label+'.')}
      }else if(r.phase==='combat') result=this._combatAct(id);
      else if(r.phase==='event')result=this._eventAct(id==='continue'?-1:Number(id.slice(6)));
      else if(r.phase==='reward'||r.phase==='treasure')result=this._rewardAct(id);
      else if(r.phase==='merchant')result=this._shopAct(id);
      else if(r.phase==='rest')result=this._restAct(id);
      else if(r.phase==='levelup')result=id.startsWith('feat-')?this._featAct(id):this._perkAct(id);
      if(result){
        result.changes=this._changes(before,this._killed);
        result.selection={id:opt.id,label:opt.label,description:opt.description,tag:opt.tag,...(opt.sfx?{sfx:opt.sfx}:{}),...(opt.raceAction?{raceAction:true}:{}),...(opt.art?{art:opt.art}:{}),...(opt.item?{item:opt.item}:{}),...(opt.perk?{perk:opt.perk}:{}),...(opt.feat?{feat:opt.feat}:{}),...(opt.classAction?{classAction:true,cost:opt.cost}: {})};
        result.acquired=this._acquisitions(itemBefore,phase,opt);
        r.outcome=result;this._log(result.title+': '+result.story);
      }
      this.save();return this.getView();
    }
    enterDev(){
      if(this.devMode)return this.getView();
      this._devSnapshot={run:clone(this.run),meta:clone(this.meta)};this.devMode=true;this._forced=null;
      if(!this.run||terminal(this.run.phase)){this.run=null;this.newRun({name:'Test Wanderer',base:[15,14,13,12,10,8]});}
      else{this.run=clone(this.run);this.meta=clone(this.meta)}
      this._log('Developer sandbox · normal expedition protected.');return this.getView();
    }
    exitDev(){
      if(!this.devMode)return this.getView();
      const snap=this._devSnapshot;this.run=snap.run;this.meta=snap.meta;this._forced=null;this._devSnapshot=null;this.devMode=false;return this.getView();
    }
    devJump(floor,kind='route',encounterId=''){
      if(!this.devMode)return this.getView();floor=whole(floor,1,CAMPAIGN_FLOORS);
      if(!this.run||terminal(this.run.phase))this.newRun({name:'Test Wanderer'});
      const r=this.run;
      // A sandbox can test the expanded content from any legacy save, with no persistent migration.
      if(r.maxFloor!==CAMPAIGN_FLOORS&&(floor>r.maxFloor||['levelup','feat'].includes(kind)||['library','alchemy','trial'].includes(kind)||C().enemies[encounterId]?.expandedOnly||C().events.some(e=>e.id===encounterId&&e.expandedOnly))){r.maxFloor=CAMPAIGN_FLOORS;r.difficulty='normal';r.perks={};r.pendingPerks=0;r.pendingFeats=[];r.featChoices=[];r.progressionVersion=1;r.defeatedBosses=[];this._migrateVariety();}
      this._refreshUses(true);if(r.hp<=0)this.devRefill();r.floor=floor-1;r.path=r.path.filter(p=>p.floor<floor);r.outcome=null;r.pendingPerks=0;r.pendingFeats=[];delete r.levelupResumeDoors;
      if(kind==='route'){this._route();return this.getView()}
      if(kind==='levelup'||kind==='feat'){r.floor=Math.min(floor,r.maxFloor-1);if(kind==='feat'){const level=FEAT_LEVELS.find(n=>!(r.featChoices||[]).some(f=>f.level===n));if(level){if(r.level<level)this._xp((level-3)*this._levelStep()-r.xp);r.pendingPerks=0;r.pendingFeats=[level];}}else r.pendingPerks=1;this._route();return this.getView()}
      if(!['combat','elite','boss','merchant','rest','treasure','reward',...EVENT_KINDS].includes(kind))kind='combat';
      if(kind==='reward'){r.floor=floor;r.room=null;r.combat=null;this._prepareReward('elite');return this.getView()}
      const door=this._door(kind,floor,0);
      // Developer-only overrides are deliberately isolated and require depth/type compatibility.
      const foe=C().enemies[encounterId],scene=C().events.find(e=>e.id===encounterId);
      if(foe&&['combat','elite','boss'].includes(kind)&&foe.kind===(kind==='combat'?'normal':kind)&&this._campaignAllows(foe)&&(kind==='boss'?C().acts.find(a=>floor<=a.end)?.bossPool?.includes(encounterId):this._atDepth(foe,floor))){
        door.enemy=encounterId;door.label=foe.name;door.desc=foe.desc;door.art=foe.art;door.enemyPreview=this._enemyStats(encounterId,floor);
      }else if(scene&&(scene.roomKind||'event')===kind&&this._campaignAllows(scene)&&this._atDepth(scene,floor)){
        door.eventId=scene.id;door.label=scene.title;door.art=scene.art;door.desc=scene.preview||scene.story;
      }
      this._enterRoom(door);return this.getView();
    }
    devRoll(value){
      if(!this.devMode)return this.getView();
      this._forced=(value==='pass'||value==='fail')?value:Number.isInteger(Number(value))&&Number(value)>=1&&Number(value)<=20?Number(value):null;return this.getView();
    }
    devRefill(){
      if(!this.devMode||!this.run)return this.getView();
      const r=this.run;r.hp=r.maxHP;r.resolve=r.maxResolve;r.corruption=0;r.potions=Math.max(3,r.potions);r.uses=r.maxUses;if(r.combat?.classState){const s=r.combat.classState;s.techniqueUsed=false;s.racialUsed=false;s.signatureUsed=false;s.resource=3;}this._healAllies();return this.getView();
    }
    devSet(values={}){
      if(!this.devMode||!this.run)return this.getView();const r=this.run;
      for(const [field,max] of Object.entries({hp:r.maxHP,resolve:r.maxResolve,gold:9999,potions:999,corruption:100})){if(values[field]!==undefined&&Number.isFinite(Number(values[field])))r[field]=whole(values[field],field==='hp'?1:0,max)}
      return this.getView();
    }
    devGiveRelic(id){if(this.devMode&&this.run)this._addRelic(id);return this.getView()}
  }
  C().classFeatures=CLASS_FEATURES;
  C().featLevels=FEAT_LEVELS;
  globalThis.SpireEngine=SpireEngine;
})();
