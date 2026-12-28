/* The Ashen Spire — independent, deterministic, DOM-free roguelite engine. */
(() => {
  'use strict';
  const RUN_KEY='ashen-spire-run-v1', META_KEY='ashen-spire-meta-v1';
  const C=()=>globalThis.SPIRE_CONTENT;
  const clamp=(v,min,max)=>Math.min(max,Math.max(min,Number(v)||0));
  const whole=(v,min,max)=>Math.round(clamp(v,min,max));
  const clone=x=>x==null?x:JSON.parse(JSON.stringify(x));
  const mod=value=>Math.floor((value-10)/2);
  const signed=n=>(n>=0?'+':'')+n;
  const terminal=phase=>phase==='victory'||phase==='defeat';
  const vals=obj=>Object.keys(obj||{});
  const item=(id,label,description='',tag='',disabled=false,extra={})=>({id,label,description,tag,disabled:!!disabled,...extra});
  // Existing v1 expedition files retain their original 10-floor campaign.
  const CAMPAIGN_FLOORS=15,LEGACY_FLOORS=10;
  const PERKS={
    precision:{name:'Precision',desc:'+1 to all your attack rolls. Makes your standard and class attacks more reliable.',maxRank:2},
    power:{name:'Martial Power',desc:'+1 damage on every successful weapon or class attack.',maxRank:2},
    fortitude:{name:'Iron Constitution',desc:'+6 maximum HP and restore 6 HP immediately.',maxRank:2},
    armor:{name:'Armor Training',desc:'+1 base armor class. Enemies must beat the new armor class to hit you.',maxRank:2},
    focus:{name:'Inner Focus',desc:'+2 maximum resolve and restore 2 resolve immediately.',maxRank:2},
    mastery:{name:'Battle Mastery',desc:'+1 class ability use per encounter.',maxRank:1}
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
      // Keep metadata idempotent if an ended run survived storage failure.
      if(this.run&&terminal(this.run.phase)&&!this.run.finalized)this._finish(this.run.phase,this.run.endReason||'The expedition ended.');
    }
    _read(key){try{return JSON.parse(this.storage?.getItem(key)||'null')}catch(_){return null}}
    _write(key,value){try{this.storage?.setItem(key,JSON.stringify(value));return true}catch(_){return false}}
    _valid(r){return r&&r.version===1&&C()?.races[r.race]&&C()?.classes[r.class]&&C()?.backgrounds[r.background]&&Array.isArray(r.path)&&Array.isArray(r.base)&&r.base.length===6&&Array.isArray(r.relics)&&Array.isArray(r.doors)&&Array.isArray(r.companions)&&Array.isArray(r.stats)&&Array.isArray(r.log)&&[LEGACY_FLOORS,CAMPAIGN_FLOORS].includes(r.maxFloor)&&Number.isInteger(r.floor)&&r.floor>=0&&r.floor<=r.maxFloor&&Number.isFinite(r.hp)&&Number.isFinite(r.rng)&&['route','combat','event','merchant','rest','treasure','reward','levelup','victory','defeat'].includes(r.phase)&&(!(r.phase==='levelup')||(r.maxFloor===CAMPAIGN_FLOORS&&Number.isInteger(r.pendingPerks)&&r.pendingPerks>0))&&(!['combat'].includes(r.phase)||r.combat&&C()?.enemies[r.combat.id])}
    _unlock(){
      const rel=C()?.relics||{};
      const list=Array.isArray(this.meta.unlockedRelics)?this.meta.unlockedRelics.filter(id=>rel[id]):[];
      for(const [id,r] of Object.entries(rel)){if(r.starter===true||(Number.isFinite(r.unlockFloor)&&this.meta.bestFloor>=r.unlockFloor))list.push(id)}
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
      const stats=base.map((n,i)=>n+(source.races[race].bonus[i]||0)),maxHP=Math.max(14,source.classes[cls].hp+3*mod(stats[2]));
      const seed=Number.isFinite(config.seed)?config.seed>>>0:((Date.now()^Math.floor(Math.random()*4294967296))>>>0);
      this.run={version:1,id:String(seed)+'-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8),name:String(config.name||'Wanderer').trim().slice(0,34)||'Wanderer',race,class:cls,background,base,stats,abilityMethod:String(config.abilityMethod||'array'),level:3,xp:0,hp:maxHP,maxHP,ac:source.classes[cls].ac,baseAC:source.classes[cls].ac,resolve:10,maxResolve:10,gold:20,potions:2,corruption:0,floor:0,maxFloor:CAMPAIGN_FLOORS,difficulty:config.difficulty==='ascendant'&&this.meta.ascendantUnlocked?'ascendant':'normal',perks:{},pendingPerks:0,defeatedBosses:[],newUnlocks:[],ascendantJustUnlocked:false,phase:'route',path:[],doors:[],relics:[],equipment:{weapon:null,armor:null},pet:null,petHp:0,companions:[],companionHp:{},combat:null,room:null,log:[],seed,rng:seed||123456789,outcome:null,uses:2,maxUses:2,rerollUsed:false,reviveUsed:false,finalized:false,endReason:null,runEssence:0,roomsCleared:0};
      this._forced=null;
      this._unlock();
      const start=this.meta.unlockedRelics.includes(config.startingRelic)?config.startingRelic:this.meta.unlockedRelics[0];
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
    _stat(k){const i=C().stats.indexOf(k);return i===-1?0:mod(this.run.stats[i])}
    _relics(effect){return this.run.relics.map(id=>C().relics[id]).filter(r=>r&&r.effect===effect)}
    _bonus(effect){return this._relics(effect).reduce((n,r)=>n+(Number(r.value)||0),0)}
    _gear(slot){return C().equipment[this.run.equipment[slot]]||{}}
    _strain(){const c=this.run.corruption;return c>=70?2:c>=40?1:0}
    _perkRank(key){return whole(this.run?.perks?.[key],0,PERKS[key]?.maxRank||0)}
    _attackBonus(){return this._stat(this._class().stat)+2+(this._gear('weapon').attack||0)+this._bonus('bonusAttack')+this._perkRank('precision')-this._strain()}
    _dmgBonus(){return this._bonus('bonusDamage')+this._bonus('cursePower')+(this._gear('weapon').damage||0)+this._perkRank('power')}
    // A single item contract is shared by inventory, choices and acquisition feedback.
    // Derived numbers are previews only: these helpers never advance the run RNG.
    _itemInfo(kind,id,quantity){
      const r=this.run,c=C(),k=this._class(),rows=(...pairs)=>pairs.map(([label,value])=>({label,value:String(value)}));
      const itemQuantity=quantity===undefined?{}:{quantity};
      if(kind==='gear'||kind==='weapon'||kind==='armor'){
        const g=c.equipment[id],slot=g?.slot||kind;
        if(!['weapon','armor'].includes(slot))return null;
        const current=this._gear(slot),isWeapon=slot==='weapon',starterId=isWeapon?'starter-'+r.class.toLowerCase():'starter-armor';
        const start=isWeapon?{name:k.weapon,desc:'Your class’s starting weapon. Standard attacks use '+k.stat+'; no additional equipment attack or damage bonus.',rarity:'Common',art:k.weaponArt}:c.items['starter-armor'];
        const data=g||start;
        const name=current.name||(isWeapon?k.weapon:c.items['starter-armor'].name);
        const statDamage=Math.max(1,this._stat(k.stat)),attack=(g?.attack||0),damage=(g?.damage||0),ac=(g?.ac||0);
        const hit=this._attackBonus()-(current.attack||0)+attack;
        const dmg=statDamage+this._dmgBonus()-(current.damage||0)+damage;
        const armor=r.baseAC+ac;
        const stats=isWeapon?rows(['Equipment hit bonus',signed(attack)],['Equipment damage bonus',signed(damage)],['Attack roll','d20 '+signed(hit)],['Attack damage','1d8 '+signed(dmg)],['Attack ability',k.stat]):rows(['Base AC',r.baseAC],['Equipment AC bonus',signed(ac)],['Total armor class',armor]);
        const compare=isWeapon?rows(['Replaces',name],['Hit bonus change',signed(attack-(current.attack||0))],['Damage bonus change',signed(damage-(current.damage||0))]):rows(['Replaces',name],['AC change',signed(ac-(current.ac||0))]);
        return {...data,id:g?id:starterId,kind:slot,slot,stats,...(g&&id!==r.equipment?.[slot]?{compare}:{}),...itemQuantity};
      }
      if(kind==='relic'){
        const data=c.relics[id];if(!data)return null;
        return {...data,id,kind,stats:rows(['Type','Relic'],['Rarity',data.rarity]),...itemQuantity};
      }
      if(kind==='pet'||kind==='companion'){
        const data=(kind==='pet'?c.pets:c.companions)[id];if(!data)return null;
        return {...data,id,kind,rarity:'Ally',stats:rows(['Maximum HP',data.hp],['Armor class',data.ac||12],['Attack roll','d20 +4'],['Damage on hit',(data.damage+(kind==='pet'?this._bonus('petDamage'):0))]),...itemQuantity};
      }
      const data=c.items[id];if(!data)return null;
      const stats=id==='draught'?rows(['Healing','1d6 +5 HP'],['Carried',r.potions]):id==='supplies'?rows(['Draughts gained','+1'],['HP restored','Up to 2']):id==='gold'?rows(['Carried',r.gold+' gold']):[];
      return {...data,id,kind:id,stats,...itemQuantity};
    }
    _inventory(){
      const r=this.run;
      return {weapon:this._itemInfo('weapon',r.equipment?.weapon),armor:this._itemInfo('armor',r.equipment?.armor),relics:r.relics.map(id=>this._itemInfo('relic',id)).filter(Boolean),draught:this._itemInfo('draught','draught',r.potions),gold:this._itemInfo('gold','gold',r.gold),pet:r.pet?this._itemInfo('pet',r.pet):null,companions:r.companions.map(id=>this._itemInfo('companion',id)).filter(Boolean)};
    }
    _itemSnapshot(){
      const r=this.run;return {relics:[...r.relics],weapon:r.equipment?.weapon,armor:r.equipment?.armor,pet:r.pet,companions:[...r.companions],potions:r.potions,gold:r.gold};
    }
    _acquisitions(before,phase,selected){
      const r=this.run,found=[];
      for(const id of r.relics)if(!before.relics.includes(id))found.push(this._itemInfo('relic',id));
      for(const slot of ['weapon','armor'])if(r.equipment?.[slot]&&r.equipment[slot]!==before[slot]){
        // The selected card's comparison is against the old equipment, not the new slot.
        const gear=this._itemInfo(slot,r.equipment[slot]);if(selected?.item?.id===gear.id)gear.compare=selected.item.compare;found.push(gear);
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
      if(r.hp<=0&&!r.reviveUsed&&this._bonus('revive')>0){r.reviveUsed=true;r.hp=Math.min(r.maxHP,Math.max(1,this._bonus('revive')));this._log('A death-defying relic flares and restores '+r.hp+' HP. Its magic is spent.')}
      return r.hp;
    }
    _resolve(delta){this.run.resolve=clamp(this.run.resolve+delta,0,this.run.maxResolve)}
    _gold(delta){this.run.gold=Math.max(0,Math.floor(this.run.gold+delta))}
    _corrupt(delta){const r=this.run,before=r.corruption;r.corruption=clamp(r.corruption+delta,0,100);if(delta>0&&r.corruption>before&&r.corruption>=70){this._resolve(-1);this._log('High corruption strains your resolve by 1.')}}
    _xp(amount){
      const r=this.run,modern=r.maxFloor===CAMPAIGN_FLOORS;r.xp+=Math.max(0,amount);
      // Levels retain their immediate HP bonus; a specialization is chosen only after the room and its loot.
      while(r.level<(modern?9:8)&&r.xp>=(r.level-2)*90){
        r.level++;r.maxHP+=5;r.hp=Math.min(r.maxHP,r.hp+5);
        if(modern)r.pendingPerks=(r.pendingPerks||0)+1;
        this._log('Level '+r.level+'! Maximum HP increased by 5.'+(modern?' Choose a specialization after this room.':''));
      }
    }
    _perkOptions(){
      return Object.entries(PERKS).map(([id,p])=>{
        const rank=this._perkRank(id),disabled=rank>=p.maxRank;
        return item('perk-'+id,p.name,p.desc+' '+(disabled?'Maximum rank reached.':'Rank '+(rank+1)+' of '+p.maxRank+'.'),'Specialization · '+(disabled?'Maxed':'Rank '+(rank+1)),disabled,{perk:{id,name:p.name,desc:p.desc,rank,maxRank:p.maxRank}});
      });
    }
    _perkAct(id){
      const r=this.run,key=id.slice(5),p=PERKS[key];if(!p||!r.pendingPerks||this._perkRank(key)>=p.maxRank)return null;
      r.perks=r.perks||{};r.perks[key]=this._perkRank(key)+1;r.pendingPerks--;
      switch(key){
        case 'fortitude':r.maxHP+=6;this._hp(6);break;
        case 'armor':r.baseAC++;r.ac=r.baseAC+(this._gear('armor').ac||0);break;
        case 'focus':r.maxResolve+=2;this._resolve(2);break;
        case 'mastery':r.maxUses++;r.uses=Math.min(r.maxUses,r.uses+1);break;
      }
      this._log('Specialization: '+p.name+' rank '+r.perks[key]+'.');
      const result=this._result('success','SPECIALIZATION LEARNED',p.name+' rank '+r.perks[key]+'. '+p.desc);
      this._route();return result;
    }
    _perkView(){
      return Object.entries(PERKS).map(([id,p])=>({id,name:p.name,desc:p.desc,rank:this._perkRank(id),maxRank:p.maxRank})).filter(p=>p.rank>0);
    }
    _addRelic(id){
      const r=this.run,rel=C().relics[id];if(!rel||r.relics.includes(id))return false;
      r.relics.push(id);
      if(rel.effect==='startPotion')r.potions+=Math.max(0,Math.trunc(rel.value||0));
      if(rel.effect==='maxHP'){const points=Math.max(0,Math.trunc(rel.value||0));r.maxHP+=points;r.hp=Math.min(r.maxHP,r.hp+points);}
      this._log('Acquired relic: '+rel.name+'.');return true;
    }
    _equip(id){
      const r=this.run,g=C().equipment[id];if(!g||!['weapon','armor'].includes(g.slot))return false;
      r.equipment[g.slot]=id;r.ac=r.baseAC+(this._gear('armor').ac||0);this._log('Equipped '+g.name+'.');return true;
    }
    _pet(id){const p=C().pets[id];if(!p)return false;const r=this.run;if(r.pet===id){r.petHp=p.hp;return true}r.pet=id;r.petHp=p.hp;this._log(p.name+' joins your expedition.');return true}
    _companion(id){const p=C().companions[id],r=this.run;if(!p)return false;if(r.companions.includes(id)){r.companionHp[id]=p.hp;return true}if(r.companions.length>=2){this._log('You already have two companions.');return false}r.companions.push(id);r.companionHp[id]=p.hp;this._log(p.name+' joins your expedition.');return true}
    _healAllies(amount=Infinity){const r=this.run;if(r.pet)r.petHp=Math.min(C().pets[r.pet].hp,(r.petHp||0)+amount);for(const id of r.companions)r.companionHp[id]=Math.min(C().companions[id].hp,(r.companionHp[id]||0)+amount)}
    _roomType(kind){return C().roomTypes[kind]||{label:kind,desc:'An uncharted chamber awaits.',art:'art/crypts.webp'}}
    _milestones(){return this.run?.maxFloor===LEGACY_FLOORS?[5,10]:[5,10,15]}
    _campaign(){
      const r=this.run,maxFloor=r?.maxFloor||CAMPAIGN_FLOORS,milestones=this._milestones();
      const floor=whole(r?.phase==='route'?(r.floor+1):(r?.floor||1),1,maxFloor),act=Math.min(milestones.length,Math.ceil(floor/5));
      const configured=C()?.acts?.[act-1];
      const names=['The Buried Bastion','The Gilded Mechanism','The Hollow Crown'];
      return {act,actName:maxFloor===LEGACY_FLOORS&&act===2?'The Upper Spire':configured?.name||names[act-1],actCount:milestones.length,startFloor:(act-1)*5+1,endFloor:milestones[act-1],milestones,maxFloor,difficulty:r?.difficulty||'normal',difficultyName:r?.difficulty==='ascendant'?'Ascendant':'Normal'};
    }
    _enemy(kind,floor){
      const data=C().enemies,legacy=this.run.maxFloor===LEGACY_FLOORS;
      if(kind==='boss'){
        if(floor>=this.run.maxFloor)return 'sovereign';
        if(floor>=10)return legacy?'sovereign':(data['astral-architect']?'astral-architect':'sovereign');
        return 'gravewarden';
      }
      const type=kind==='elite'?'elite':'normal';
      let pool=vals(data).filter(id=>data[id].kind===type&&floor>=(data[id].minFloor||1)&&floor<=(data[id].maxFloor||CAMPAIGN_FLOORS));
      if(!pool.length)pool=vals(data).filter(id=>data[id].kind===type&&(!legacy||data[id].minFloor<=LEGACY_FLOORS));
      if(!pool.length)pool=vals(data).filter(id=>data[id].kind==='normal');
      // Prefer creatures this run has not encountered, but never eliminate an otherwise valid encounter.
      if(!legacy){const unseen=pool.filter(id=>!this.run.path.some(p=>p.enemy===id||p.label?.includes(data[id].name)));if(unseen.length)pool=unseen;}
      return this._pick(pool);
    }
    _enemyStats(id,floor){
      const e=C().enemies[id],r=this.run,legacy=r.maxFloor===LEGACY_FLOORS,growth=e.kind==='boss'?0:Math.max(0,floor-e.minFloor);
      const base=legacy&&id==='sovereign'?{hp:112,ac:16,attack:8,die:10}:e;
      // Act I is survivable with a fresh build. Later guardians challenge accumulated gear and perks.
      const finalBonus=!legacy&&id==='sovereign'&&floor>=r.maxFloor?{hp:44,ac:2,attack:2}:!legacy&&id==='astral-architect'?{hp:18,ac:1,attack:1}:!legacy&&id==='gravewarden'?{hp:-12,ac:0,attack:-1}:{hp:0,ac:0,attack:0};
      return {hp:Math.ceil((base.hp+growth*2+finalBonus.hp)*(r.difficulty==='ascendant'?1.2:1)),ac:base.ac+Math.floor(growth/4)+finalBonus.ac+(r.difficulty==='ascendant'?1:0),attack:base.attack+Math.floor(growth/3)+finalBonus.attack+(r.difficulty==='ascendant'?1:0),die:base.die};
    }
    _doorInfo(kind){
      return ({
        combat:{risk:'Moderate',rewardHint:'Victory grants gold, XP and a choice of spoils.'},
        elite:{risk:'High',rewardHint:'Greater gold and XP; up to two relic offers and gear.'},
        boss:{risk:'Extreme',rewardHint:'Defeat the milestone guardian to advance; non-final wins restore resources and grant spoils.'},
        event:{risk:'Unknown',rewardHint:'A narrative choice or ability check with uncertain outcomes.'},
        merchant:{risk:'Low',rewardHint:'Spend gold on equipment, supplies, relics or allies.'},
        rest:{risk:'Low',rewardHint:'Choose recovery, meditation or a healing draught.'},
        treasure:{risk:'Low',rewardHint:'Choose a relic, equipment, supplies or gold without combat.'}
      })[kind]||{risk:'Unknown',rewardHint:'Explore to discover its rewards.'};
    }
    _door(kind,floor,index){
      const conf=this._roomType(kind),door={id:'door-'+floor+'-'+index,kind,label:conf.label,desc:conf.desc,art:conf.art,floor,...this._doorInfo(kind)};
      if(['combat','elite','boss'].includes(kind)){
        const id=this._enemy(kind,floor),e=C().enemies[id];door.enemy=id;
        if(e){door.label=kind==='boss'?e.name:conf.label+' · '+e.name;door.desc=(kind==='boss'?'Milestone guardian · ':'')+this._enemyDescription(id);door.art=e.art||conf.art;door.enemyPreview=this._enemyStats(id,floor)}
      }
      return door;
    }
    _route(){
      const r=this.run;r.combat=null;r.room=null;r.phase='route';r.uses=r.maxUses;r.rerollUsed=false;r.shop=null;r.reward=null;r.eventId=null;
      const next=r.floor+1;if(next>r.maxFloor){this._finish('victory','You have conquered the Ashen Spire.');return}
      if(r.maxFloor===CAMPAIGN_FLOORS&&r.pendingPerks>0&&this._perkOptions().some(o=>!o.disabled)){
        r.phase='levelup';r.doors=[];return;
      }
      let kinds;
      if(this._milestones().includes(next))kinds=['boss'];
      else if(next===1)kinds=['combat','event','treasure'];
      else{
        const danger=this._pick(next>=11?['combat','elite','elite']:next>=3?['combat','combat','elite']:['combat','combat','event']);
        // Every modern act finishes with an optional sanctuary before its milestone guardian.
        const refuge=r.maxFloor===CAMPAIGN_FLOORS&&next%5===4?'rest':this._pick(next%3===0?['merchant','rest','treasure','rest']:['event','treasure','rest','merchant']);
        const remaining=(next>=6?['combat','combat','elite','event','merchant','rest','treasure']:['combat','event','merchant','rest','treasure',...(next>=3?['elite']:[])]).filter(x=>x!==danger&&x!==refuge);
        kinds=[danger,refuge,this._pick(remaining)].filter(Boolean);
        // Shuffle physical door order; previews remain consistent for save/continue.
        kinds=this._sample([...new Set(kinds)],3);
      }
      r.doors=kinds.map((kind,i)=>this._door(kind,next,i));
    }
    _enterRoom(door){
      const r=this.run;r.floor=door.floor;r.room=clone(door);r.path.push({floor:r.floor,kind:door.kind,label:door.label,...(door.enemy?{enemy:door.enemy}:{})});r.doors=[];r.rerollUsed=false;
      this._log('Floor '+r.floor+': '+door.label+'.');
      if(['combat','elite','boss'].includes(door.kind)){this._combat(door.enemy||this._enemy(door.kind,r.floor));return}
      r.phase=door.kind;
      if(door.kind==='event'){
        const eligible=C().events.filter(e=>r.floor>=(e.minFloor||1)&&r.floor<=(e.maxFloor||CAMPAIGN_FLOORS));
        const pool=eligible.length?eligible:C().events,unseen=pool.filter(e=>!r.path.some(p=>p.eventId===e.id)),event=this._pick(unseen.length?unseen:pool);
        r.eventId=event?.id||null;if(event){r.path[r.path.length-1].eventId=event.id;r.path[r.path.length-1].label=event.title;r.room.label=event.title;r.room.art=event.art}
      }else if(door.kind==='merchant')this._shop();
      else if(door.kind==='treasure')this._prepareReward('treasure');
    }
    _enemyDescription(id){
      if(this.run.maxFloor===LEGACY_FLOORS&&id==='sovereign')return 'A crowned figure sits in the chamber at the tower’s height. An inverted furnace hangs from the rafters, feeding embers into its armor. As the Sovereign rises, the stairs below fall quiet. This is the last gate—your climb will end here.';
      return C().enemies[id]?.desc||'A dangerous creature guards the next chamber.';
    }
    _combat(id){
      const e=C().enemies[id]||C().enemies[vals(C().enemies)[0]],r=this.run;r.phase='combat';r.uses=r.maxUses;r.rerollUsed=false;
      id=C().enemies[id]?id:vals(C().enemies)[0];
      const {hp,ac,attack,die}=this._enemyStats(id,r.floor);
      r.combat={id,name:e.name,hp,maxHP:hp,ac,attack,die,turn:1,intent:'',intentKey:'strike',kind:e.kind,summon:null,summoned:false,guarding:false,rerollUsed:false};
      this._intent();this._log(e.name+' bars your passage.');
    }
    _intent(){
      const r=this.run,b=r.combat;if(!b)return;
      const boss=b.kind==='boss',elite=b.kind==='elite',enraged=boss&&b.hp<=b.maxHP/2;
      const basePattern=enraged?['heavy','dread','heavy','strike']:boss?['strike','heavy','dread','heavy']:elite?['strike','heavy','strike','dread']:['strike','heavy','dread'];
      const e=C().enemies[b.id],custom=r.maxFloor===CAMPAIGN_FLOORS?(enraged?e.enragedPattern:e.pattern):null;
      const pattern=Array.isArray(custom)&&custom.length&&custom.every(x=>['strike','heavy','dread'].includes(x))?custom:basePattern;
      const key=pattern[(b.turn-1)%pattern.length];b.intentKey=key;
      // Persist the exact advertised intent; crossing the phase threshold mid-turn does not alter it.
      const attack=b.attack+(key==='heavy'?1:0)+(enraged?1:0),bonus=2+(key==='heavy'?3:0)+(enraged?2:0);
      const resolveDrain=boss?3:2,corruptionGain=(boss?6:4)+(enraged?2:0),exhaustedDamage=boss?5:3;
      b.intentProfile={key,attack,bonus,resolveDrain,corruptionGain,exhaustedDamage,enraged};
      const prefix=enraged?'Enraged · ':'';
      b.intent=prefix+(key==='dread'?'Dread pulse · lose '+resolveDrain+' resolve and gain '+corruptionGain+' corruption; '+exhaustedDamage+' damage if drained. Guard softens it.':(key==='heavy'?'Heavy strike':'Strike')+' · +'+attack+' to hit, '+ '1d'+b.die+'+'+bonus+' damage. '+(key==='heavy'?'Guard to mitigate.':''));
    }
    // Legacy v1 saves without a profile retain exactly their previously advertised move.
    _enemyPlan(){
      const b=this.run.combat,key=b.intentKey||'strike';
      return b.intentProfile||{key,attack:b.attack+(key==='heavy'?1:0),bonus:2+(key==='heavy'?3:0),resolveDrain:2,corruptionGain:4,exhaustedDamage:3,enraged:false};
    }
    _enemyTargets(preview=false){
      const r=this.run,b=r.combat,allies=[];
      if(r.pet&&r.petHp>0)allies.push({kind:'pet',id:r.pet,data:C().pets[r.pet],hp:r.petHp});
      for(const id of r.companions)if(r.companionHp[id]>0)allies.push({kind:'companion',id,data:C().companions[id],hp:r.companionHp[id]});
      // An existing summon with one round left strikes and expires before the enemy.
      if(b.summon&&b.summon.hp>0&&(!preview||b.summon.turns>1))allies.push({kind:'summon',data:b.summon,hp:b.summon.hp});
      return allies;
    }
    _intentView(){
      const r=this.run,b=r.combat,p=this._enemyPlan(),key=p.key||b.intentKey||'strike',isDread=key==='dread';
      const guardBonus=4+this._bonus('bonusGuard'),guardAC=r.ac+guardBonus;
      const allies=isDread?[]:this._enemyTargets(true);
      const allyChance=allies.length?(b.kind==='boss'?32:24):0;
      const targets=[{name:r.name,kind:'hero',ac:r.ac,hp:r.hp},...allies.map(a=>({name:a.data.name,kind:a.kind,ac:a.data.ac||12,hp:a.hp}))];
      const die=b.die,damageMin=1+p.bonus,damageMax=die+p.bonus,criticalBonus=Math.ceil(die/2),criticalMax=damageMax+criticalBonus;
      const guarded=n=>Math.ceil(n/2);
      const dreadPrediction=(guard)=>{
        const corruptionGain=Math.min(100-r.corruption,guard?guarded(p.corruptionGain):p.corruptionGain);
        const strain=corruptionGain>0&&r.corruption+corruptionGain>=70?1:0;
        const resolveLoss=Math.min(r.resolve,(guard?guarded(p.resolveDrain):p.resolveDrain)+strain),exhausted=r.resolve-resolveLoss===0;
        return {resolveLoss,corruptionGain,strain,damage:exhausted?(guard?guarded(p.exhaustedDamage):p.exhaustedDamage):0};
      };
      const prediction=isDread?dreadPrediction(false):null,guardPrediction=isDread?dreadPrediction(true):null;
      const title=(p.enraged?'Enraged · ':'')+(isDread?'Dread pulse':key==='heavy'?'Heavy strike':'Strike');
      const summary=isDread?'Lose '+p.resolveDrain+' resolve · gain '+p.corruptionGain+' corruption · '+p.exhaustedDamage+' HP damage if resolve reaches 0.':'d20 '+signed(p.attack)+' to hit · 1d'+die+' '+signed(p.bonus)+' damage ('+damageMin+'–'+damageMax+' on a normal hit).';
      const detail=isDread?'No attack roll or AC check. At your current resources: −'+prediction.resolveLoss+' resolve, +'+prediction.corruptionGain+' corruption'+(prediction.damage?', −'+prediction.damage+' HP':'')+(prediction.strain?' (includes +1 resolve loss from high corruption)':'')+'. Your action may change these effects.':'Natural 1 always misses; natural 20 always hits and adds '+criticalBonus+' damage ('+(damageMin+criticalBonus)+'–'+criticalMax+' total).';
      const guardText=isDread?'Guard halves each effect, rounded up: −'+guarded(p.resolveDrain)+' resolve, +'+guarded(p.corruptionGain)+' corruption, '+guarded(p.exhaustedDamage)+' HP if resolve reaches 0. At current resources: −'+guardPrediction.resolveLoss+' resolve, +'+guardPrediction.corruptionGain+' corruption'+(guardPrediction.damage?', −'+guardPrediction.damage+' HP':'')+'.':'Guard grants +'+guardBonus+' AC ('+guardAC+' total) and halves damage to you ('+guarded(damageMin)+'–'+guarded(damageMax)+' on a normal hit; maximum '+guarded(criticalMax)+' on a critical). It does not protect allies.';
      const targetText=isDread?'Targets you; cannot be redirected to allies.':allyChance?'Likely targets you ('+(100-allyChance)+'%); '+allyChance+'% chance to strike one living ally instead.':'Targets you. A summoned ally can draw its attention.';
      return {key,title,summary,detail,guardText,targetText,actor:b.name,enraged:!!p.enraged,attack:p.attack,die,bonus:p.bonus,damageMin,damageMax,criticalBonus,criticalMax,resolveDrain:p.resolveDrain,corruptionGain:p.corruptionGain,exhaustedDamage:p.exhaustedDamage,guardBonus,guardAC,guardDamageMin:guarded(damageMin),guardDamageMax:guarded(damageMax),allyChance,targets,prediction,guardPrediction};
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
      if(!forced&&!passes(d20)&&this._bonus('reroll')>0&&!this.run.rerollUsed){first=d20;this.run.rerollUsed=true;d20=this._die(20);this._log('A relic rerolls the failed d20: '+first+' → '+d20+'.')}
      const ok=override===null?passes(d20):override;
      return {ok,roll:d20,modifier:bonus,total:d20+bonus,target,targetLabel:testType==='attack'?'AC':'DC',critical:testType==='attack'&&d20===20,forced:forced!=null,override:override!==null,reroll:first,rule:testType==='attack'?(d20===20?'Natural 20: automatic hit and critical damage':d20===1?'Natural 1: automatic miss':null):null};
    }
    _skill(stat,dc){const bonus=this._stat(stat)+(C().backgrounds[this.run.background].skills.includes(stat)?2:0)+this._bonus('bonusCheck')-this._strain();return this._roll(bonus,dc)}
    _result(tone,title,story,roll=null){
      const result={tone,title,story,changes:[]};if(roll)Object.assign(result,{roll:roll.roll,modifier:roll.modifier,total:roll.total,target:roll.target,targetLabel:roll.targetLabel,forced:roll.forced,override:roll.override,reroll:roll.reroll,rule:roll.rule,naturalRule:roll.rule,passed:roll.ok});
      return result;
    }
    _before(){const r=this.run;return {hp:r.hp,maxHP:r.maxHP,resolve:r.resolve,maxResolve:r.maxResolve,gold:r.gold,potions:r.potions,corruption:r.corruption,xp:r.xp,level:r.level,ac:r.ac,uses:r.uses,maxUses:r.maxUses,attackBonus:this._attackBonus(),damageBonus:this._dmgBonus(),pet:r.pet,petHp:r.petHp,companionHp:{...r.companionHp},companions:r.companions.length,relics:r.relics.length,enemy:r.combat?.id,enemyHP:r.combat?.hp,enemyName:r.combat?.name,summon:r.combat?.summon?.name,summonHp:r.combat?.summon?.hp}}
    _changes(before,killed){
      const r=this.run,fields=[['hp','HP'],['maxHP','Max HP'],['resolve','Resolve'],['maxResolve','Max resolve'],['gold','Gold'],['potions','Draughts'],['corruption','Corruption'],['xp','XP'],['level','Level'],['ac','Armor'],['uses','Ability uses'],['maxUses','Max ability uses'],['companions','Companions'],['relics','Relics']],out=[];
      for(const [k,label] of fields){let now=Array.isArray(r[k])?r[k].length:r[k],diff=now-before[k];if(Number.isFinite(diff)&&diff!==0)out.push({label,value:signed(diff),tone:(k==='corruption'?diff<0:diff>0)?'gain':'loss'})}
      for(const [label,value] of [['Attack bonus',this._attackBonus()-before.attackBonus],['Damage bonus',this._dmgBonus()-before.damageBonus]])if(Number.isFinite(value)&&value!==0)out.push({label,value:signed(value),tone:value>0?'gain':'loss'});
      if(before.enemy){const hp=r.combat?.id===before.enemy?r.combat.hp:killed===before.enemy?0:null;if(hp!==null&&Number.isFinite(before.enemyHP)&&hp!==before.enemyHP)out.unshift({label:before.enemyName+' HP',value:signed(hp-before.enemyHP),tone:hp<before.enemyHP?'gain':'loss'})}
      if(r.pet===before.pet&&r.pet){const n=r.petHp-before.petHp;if(n)out.push({label:C().pets[r.pet].name+' HP',value:signed(n),tone:n>0?'gain':'loss'})}
      for(const id of r.companions)if(id in before.companionHp){const n=(r.companionHp[id]||0)-before.companionHp[id];if(n)out.push({label:C().companions[id].name+' HP',value:signed(n),tone:n>0?'gain':'loss'})}
      return out;
    }
    _allies(){
      const r=this.run,b=r.combat,actions=[];if(!b||b.hp<=0)return actions;
      const strike=(p,baseDamage,modifier)=>{
        const roll=this._die(20),total=roll+modifier,hit=roll===20||(roll!==1&&total>=b.ac),damage=hit?Math.min(b.hp,Math.max(1,baseDamage+(roll===20?2:0))):0;
        b.hp-=damage;const story=hit?p.name+' deals '+damage+' damage to '+b.name+'.':p.name+' misses '+b.name+'.';
        this._log(story+' (d20 '+roll+signed(modifier)+' vs AC '+b.ac+').');
        actions.push({actor:p.name,target:b.name,damage,story,tone:hit?(roll===20?'critical':'hit'):'miss',roll,modifier,total,targetAC:b.ac,changes:damage?[{label:b.name+' HP',value:signed(-damage),tone:'gain'}]:[]});
      };
      if(r.pet&&r.petHp>0){const p=C().pets[r.pet];strike(p,p.damage+this._bonus('petDamage'),4)}
      for(const id of r.companions){if(b.hp<=0)break;const p=C().companions[id];if((r.companionHp[id]||0)>0)strike(p,p.damage,4)}
      const summon=b.summon;if(summon&&summon.hp>0&&summon.turns>0&&b.hp>0){strike(summon,summon.damage,5);summon.turns--;if(summon.turns===0){this._log(summon.name+' dissolves into embers.');b.summon=null}}
      return actions;
    }
    _enemyTurn(guard=false){
      const r=this.run,b=r.combat;if(!b||b.hp<=0)return null;
      const before=this._before(),p=this._enemyPlan(),key=p.key||b.intentKey||'strike';
      let action={tone:'hit',title:'ENEMY ATTACK',story:'',actor:b.name,target:r.name,damage:0,resolveLoss:0,corruptionGain:0,changes:[]};
      if(key==='dread'){
        this._resolve(-Math.ceil(p.resolveDrain*(guard?.5:1)));this._corrupt(Math.ceil(p.corruptionGain*(guard?.5:1)));
        if(r.resolve===0){const n=guard?Math.ceil(p.exhaustedDamage/2):p.exhaustedDamage;action.damage=Math.min(r.hp,n);this._hp(-n);}
        action.resolveLoss=Math.max(0,before.resolve-r.resolve);action.corruptionGain=Math.max(0,r.corruption-before.corruption);
        action.tone='dread';action.title=guard?'DREAD PULSE · GUARDED':'DREAD PULSE';
        const effects=[action.resolveLoss?'−'+action.resolveLoss+' resolve':'',action.corruptionGain?'+'+action.corruptionGain+' corruption':'',action.damage?'−'+action.damage+' HP':''].filter(Boolean);
        action.story=b.name+' unleashes a pulse of dread. '+(guard?'Your guard dampens its force. ':'')+(effects.length?effects.join(' · ')+'.':'The pulse cannot weaken you further.');
      }else{
        let target=null;const allies=this._enemyTargets();
        // Minions attract a little more attention on elite/boss turns; guarding shields the hero only.
        if(allies.length&&this._rng()<(b.kind==='boss'?.32:.24))target=this._pick(allies);
        const ac=target?(target.data.ac||12):r.ac+(guard?4+this._bonus('bonusGuard'):0),a=p.attack,roll=this._die(20),total=roll+a;
        const name=target?target.data.name:r.name;Object.assign(action,{target:name,roll,modifier:a,total,targetAC:ac});
        if(roll===1||(roll!==20&&total<ac)){
          const blocked=guard&&!target&&roll!==1&&total>=r.ac;
          action.tone=blocked?'guard':'miss';action.title=blocked?'ENEMY ATTACK BLOCKED':'ENEMY MISSES';
          action.story=blocked?name+' deflects '+b.name+'’s strike with their guard.':b.name+' misses '+name+(roll===1?' (natural 1).':'.');
        }else{
          const raw=this._die(b.die)+p.bonus+(roll===20?Math.ceil(b.die/2):0);
          const n=guard&&!target?Math.ceil(raw/2):raw;
          let loss=n;
          if(!target){loss=Math.min(r.hp,n);this._hp(-n);}
          else if(target.kind==='pet'){loss=Math.min(r.petHp,n);r.petHp=Math.max(0,r.petHp-n);}
          else if(target.kind==='companion'){loss=Math.min(r.companionHp[target.id],n);r.companionHp[target.id]=Math.max(0,r.companionHp[target.id]-n);}
          else {loss=Math.min(b.summon.hp,n);b.summon.hp=Math.max(0,b.summon.hp-n);if(!b.summon.hp){this._log(b.summon.name+' is dispersed.');b.summon=null}}
          action.damage=loss;action.tone=roll===20?'critical':guard&&!target?'guard':'hit';
          action.title=roll===20?'ENEMY CRITICAL HIT':guard&&!target?'GUARD ABSORBS BLOW':key==='heavy'?'ENEMY HEAVY HIT':'ENEMY HIT';
          action.story=b.name+' strikes '+name+' for '+loss+' damage.'+(guard&&!target?' Your guard halves the '+raw+' incoming damage.':'')+(roll===20?' Natural 20!':'');
        }
        action.story+=' (d20 '+roll+signed(a)+' = '+total+' vs AC '+ac+').';
      }
      if(r.hp>before.hp-action.damage&&action.target===r.name&&action.damage>0){action.story+=' A life-saving relic restores your health.';}
      action.changes=this._changes(before,null);
      // _changes() tracks long-lived allies. Summon losses need a separate chip when dispelled.
      if(before.summon&&action.target===before.summon&&action.damage>0)action.changes.push({label:before.summon+' HP',value:signed(-action.damage),tone:'loss'});
      this._log(action.title+': '+action.story);
      b.turn++;this._intent();return action;
    }
    _winCombat(result){
      const r=this.run,b=r.combat,kind=b.kind,enemy=b.name;
      this._killed=b.id;r.combat=null;r.roomsCleared++;
      const gold=(kind==='boss'?28:kind==='elite'?16:8)+r.floor+this._bonus('goldVictory');
      this._gold(gold);this._xp(kind==='boss'?120:kind==='elite'?65:40);this._hp(this._bonus('healVictory'));this._resolve(1+this._bonus('resolveVictory'));
      if(this._bonus('cursePower')>0)this._corrupt(3);
      this._log(enemy+' falls. You earn '+gold+' gold and experience.');
      let story=result.story+' '+enemy+' falls. You earn '+gold+' gold and experience.';
      if(kind==='boss'){
        r.defeatedBosses=r.defeatedBosses||[];if(!r.defeatedBosses.includes(b.id))r.defeatedBosses.push(b.id);
        if(r.floor>=r.maxFloor){this._finish('victory',enemy+' falls. The tower bows to your will.');return {...result,tone:'victory',title:'SPIRE CONQUERED',story:story+' '+r.endReason}}
        const modern=r.maxFloor===CAMPAIGN_FLOORS,heal=Math.ceil(r.maxHP*(modern?.4:.3));
        this._hp(heal);this._resolve(modern?4:3);this._corrupt(modern?-14:-10);r.potions+=1;this._healAllies(modern?8:6);
        story+=' You break the guardian’s seal and a healing ember restores you before the next act.';
      }
      this._prepareReward(kind);return {...result,tone:'victory',title:kind==='boss'?'MILESTONE BOSS DEFEATED':'ENCOUNTER WON',story};
    }
    _combatAct(id){
      const r=this.run,b=r.combat,k=this._class(),beforePlayer=this._before();let result,guard=false;
      if(id==='attack'||id==='special'){
        const special=id==='special';
        let bonus=this._attackBonus()+(special?(r.class==='Rogue'?3:2):0);
        const roll=this._roll(bonus,b.ac,'attack');
        if(special){
          r.uses=Math.max(0,r.uses-1);
          if(r.class==='Warlock'){this._resolve(-1);this._corrupt(2)}
          if(r.class==='Cleric'||r.class==='Bard')this._resolve(2);
          if(r.class==='Paladin')this._hp(4);
          if(r.class==='Fighter')guard=true;
        }
        let damage=0;
        if(roll.ok){damage=Math.min(b.hp,Math.max(1,(special?k.damage:this._die(8)+Math.max(1,this._stat(k.stat)))+this._dmgBonus()+(roll.critical?5:0)));b.hp-=damage}
        const title=roll.critical&&roll.ok?'CRITICAL HIT':roll.ok?'ATTACK HIT':'ATTACK MISSED';
        const action=special?k.skill:(this._gear('weapon').name||k.weapon);
        result=this._result(roll.ok?(roll.critical?'critical':'success'):'failure',title,roll.ok?action+' hits '+b.name+' for '+damage+' damage.':action+' misses '+b.name+'.',roll);
      }else if(id==='guard'){
        guard=true;result=this._result('choice','GUARDED','You brace for the next strike, gaining armor and reducing damage.');
      }else if(id==='potion'){
        r.potions--;const before=r.hp;this._hp(this._die(6)+5);result=this._result('success','DRAUGHT DRUNK','You restore '+(r.hp-before)+' hit points.');
      }else if(id==='summon'){
        const s=k.summon;this._resolve(-3);b.summoned=true;b.summon={...s,hp:s.hp,maxHP:s.hp,ac:s.ac||12,turns:3+this._bonus('summonTurns')};result=this._result('success','SUMMONED',s.name+' materializes to fight beside you.');
      }
      if(!result)return this._result('choice','WAIT','You watch the shadows.');
      this._log(result.title+': '+result.story+(result.roll!==undefined?' (d20 '+result.roll+signed(result.modifier)+' vs '+result.target+').':''));
      result.playerChanges=this._changes(beforePlayer,null);
      result.playerAction={...result,changes:result.playerChanges};delete result.playerAction.playerChanges;
      result.alliedActions=this._allies();result.enemyAction=null;
      if(b.hp<=0)return this._winCombat(result);
      result.enemyAction=this._enemyTurn(guard);
      if(r.hp<=0){this._finish('defeat','You fall to '+b.name+'.');return {...result,tone:'failure',title:'EXPEDITION ENDED',story:result.story+' '+r.endReason}}
      return result;
    }
    _relicOffer(n=1,rare=false){
      const r=this.run,rel=C().relics,pool=vals(rel).filter(id=>!r.relics.includes(id)&&(!rel[id].minFloor||rel[id].minFloor<=r.floor)&&(!['legendary','Legendary'].includes(rel[id].rarity)||r.floor>=5));
      if(rare&&n>0&&r.maxFloor===CAMPAIGN_FLOORS){
        const rarePool=pool.filter(id=>/rare|legendary/i.test(rel[id].rarity));
        const first=this._pick(rarePool);if(first)return [first,...this._sample(pool.filter(id=>id!==first),n-1)];
      }
      return this._sample(pool,n);
    }
    _equipmentOffer(n=1){const r=this.run,pool=vals(C().equipment).filter(id=>!Object.values(r.equipment).includes(id)&&(!C().equipment[id].minFloor||C().equipment[id].minFloor<=r.floor));return this._sample(pool,n)}
    _prepareReward(kind){
      const r=this.run;let picks=[];
      const relicN=['elite','boss','treasure'].includes(kind)?2:(this._rng()<0.72?1:0);
      for(const id of this._relicOffer(relicN,kind==='boss'))picks.push({id:'reward-relic-'+id,kind:'relic',key:id});
      for(const id of this._equipmentOffer(kind==='treasure'?2:1))picks.push({id:'reward-gear-'+id,kind:'gear',key:id});
      picks.push({id:'reward-supplies',kind:'supplies',key:'supplies'});
      if(kind==='normal'||kind==='treasure')picks.push({id:'reward-gold',kind:'gold',key:'gold'});
      r.reward={kind,picks};if(kind!=='treasure')r.phase='reward';
    }
    _rewardOptions(){
      const r=this.run;let list=(r.reward?.picks||[]).map(p=>{
        const info=this._itemInfo(p.kind,p.key,p.kind==='gold'?12:p.kind==='supplies'?1:undefined),extra={item:info,art:info?.art};
        if(p.kind==='relic'){const x=C().relics[p.key];return item(p.id,x.name,x.desc,'Relic · '+x.rarity,false,extra)}
        if(p.kind==='gear'){const x=C().equipment[p.key];return item(p.id,x.name,x.desc+' · replaces your '+x.slot+' equipment.','Equipment · '+x.rarity,false,extra)}
        if(p.kind==='supplies')return item(p.id,'Take supplies','Gain 1 healing draught and restore 2 HP.','Supplies',false,extra);
        return item(p.id,'Take coin pouch','Gain 12 gold.','Gold',false,extra);
      });
      list.push(item('continue','Leave without a reward','Continue climbing.','Leave'));return list;
    }
    _rewardAct(id){
      const r=this.run,p=r.reward?.picks.find(o=>o.id===id);let story='You leave the remaining rewards behind.',title='CONTINUE CLIMBING';
      if(p){
        if(p.kind==='relic'){this._addRelic(p.key);title='RELIC ACQUIRED';story=C().relics[p.key].name+' hums with borrowed power. '+C().relics[p.key].desc;}
        if(p.kind==='gear'){this._equip(p.key);title='EQUIPMENT ACQUIRED';story='You equip '+C().equipment[p.key].name+'. '+C().equipment[p.key].desc;}
        if(p.kind==='supplies'){r.potions++;this._hp(2);title='SUPPLIES FOUND';story='You gather a healing draught and tend your wounds.'}
        if(p.kind==='gold'){this._gold(12);title='COIN POUCH FOUND';story='You take the pouch of gold.'}
      }
      if(r.phase==='treasure')r.roomsCleared++;
      this._route();return this._result(p?'success':'choice',title,story);
    }
    _shop(){
      const r=this.run,stock=[];
      for(const id of this._relicOffer(1)){const rel=C().relics[id];stock.push({id:'buy-relic-'+id,kind:'relic',key:id,price:/rare|legendary/i.test(rel.rarity)?30:22})}
      for(const id of this._equipmentOffer(2))stock.push({id:'buy-gear-'+id,kind:'gear',key:id,price:Math.max(1,C().equipment[id].price||18)});
      const pet=this._pick(vals(C().pets).filter(id=>id!==r.pet));if(pet)stock.push({id:'buy-pet-'+pet,kind:'pet',key:pet,price:24});
      if(r.companions.length<2){const co=this._pick(vals(C().companions).filter(id=>!r.companions.includes(id)));if(co)stock.push({id:'buy-companion-'+co,kind:'companion',key:co,price:28})}
      r.shop={stock,potions:3};
    }
    _shopOptions(){
      const r=this.run,draught=this._itemInfo('draught','draught',1),list=[item('buy-potion','Healing draught','8 gold · Restore 6–11 HP when used in combat or on the road.','8 Gold',r.gold<8||r.shop.potions<=0,{item:draught,art:draught.art}),item('buy-heal','Merchant’s field treatment','12 gold · Restore up to 10 HP, once per visit.','12 Gold',r.gold<12||r.hp>=r.maxHP||r.shop.healed)];
      for(const s of r.shop.stock){const info=this._itemInfo(s.kind,s.key);if(info)list.push(item(s.id,info.name,s.price+' gold · '+info.desc+(s.kind==='pet'&&r.pet?' · replaces your active pet.':''),s.price+' Gold',r.gold<s.price||(s.kind==='companion'&&r.companions.length>=2),{item:info,art:info.art,price:s.price}))}
      list.push(item('continue','Leave the bazaar','Return to the branching passages.','Leave'));return list;
    }
    _shopAct(id){
      const r=this.run;if(id==='continue'){r.roomsCleared++;this._route();return this._result('choice','BAZAAR LEFT','You take your findings and resume the climb.')}
      if(id==='buy-potion'){this._gold(-8);r.potions++;r.shop.potions--;return this._result('success','DRAUGHT PURCHASED','The merchant passes you a sealed healing draught.')}
      if(id==='buy-heal'){this._gold(-12);const before=r.hp;this._hp(10);r.shop.healed=true;return this._result('success','WOUNDS TREATED','The merchant binds your wounds, restoring '+(r.hp-before)+' HP.')}
      const s=r.shop.stock.find(x=>x.id===id);if(!s)return this._result('choice','NO TRADE','The offer is gone.');
      this._gold(-s.price);r.shop.stock=r.shop.stock.filter(x=>x.id!==id);
      if(s.kind==='relic'){this._addRelic(s.key);return this._result('success','RELIC PURCHASED','You acquire '+C().relics[s.key].name+'.')}
      if(s.kind==='gear'){this._equip(s.key);return this._result('success','EQUIPMENT PURCHASED','You equip '+C().equipment[s.key].name+'.')}
      if(s.kind==='pet'){this._pet(s.key);return this._result('success','PET RECRUITED',C().pets[s.key].name+' joins your expedition.')}
      this._companion(s.key);return this._result('success','COMPANION RECRUITED',C().companions[s.key].name+' joins your expedition.');
    }
    _event(){return C().events.find(x=>x.id===this.run.eventId)}
    _expensive(o){
      // Prevent gold-for-item or paid attempts from creating free trades.
      const r=this.run,e=o.effect;if(e?.gold<0&&r.gold<-e.gold)return true;
      if(e?.potions<0&&r.potions<-e.potions)return true;
      if(e?.resolve<0&&r.resolve<-e.resolve)return true;
      const ally=e?.companion||o.success?.companion;if(ally&&r.companions.length>=2&&!r.companions.includes(ally))return true;
      if(o.success?.gold<0&&(o.success.pet||o.success.companion||o.success.relic)&&r.gold<-o.success.gold)return true;
      return false;
    }
    _effect(e={}){
      const r=this.run;
      if(Number.isFinite(e.hp))this._hp(e.hp);
      if(Number.isFinite(e.gold))this._gold(e.gold);
      if(Number.isFinite(e.resolve))this._resolve(e.resolve);
      if(Number.isFinite(e.corruption))this._corrupt(e.corruption);
      if(Number.isFinite(e.potions))r.potions=Math.max(0,r.potions+e.potions);
      if(Number.isFinite(e.xp))this._xp(e.xp);
      if(e.relic){const id=typeof e.relic==='string'?e.relic:this._relicOffer(1)[0];if(id)this._addRelic(id);else this._gold(8)}
      if(e.pet)this._pet(e.pet);if(e.companion)this._companion(e.companion);
    }
    _eventAct(i){
      const e=this._event(),r=this.run,o=e?.options[i];if(!o){this._route();return this._result('choice','PASSAGE CHOSEN','You move onward.')}
      let roll=null,eff=o.effect||{},title='CHOICE MADE',tone='choice';
      if(o.stat){roll=this._skill(o.stat,o.dc);eff=(roll.ok?o.success:o.failure)||{};title=roll.ok?'CHECK PASSED':'CHECK FAILED';tone=roll.ok?'success':'failure'}
      this._effect(eff);const story=eff.story||o.description||o.label;
      if(r.hp<=0){this._finish('defeat','Your injuries prove fatal.');return this._result('failure','EXPEDITION ENDED',story+' '+r.endReason,roll)}
      r.roomsCleared++;this._route();return this._result(tone,title,story,roll);
    }
    _restAct(id){
      const r=this.run,before=r.hp;
      if(id==='rest-heal'){this._hp(Math.ceil(r.maxHP*.35));this._resolve(2);this._corrupt(-6);this._healAllies(6)}
      if(id==='rest-meditate'){this._resolve(6);this._corrupt(-18);this._healAllies(3)}
      if(id==='rest-supplies'){r.potions++;this._healAllies(5)}
      let story=id==='rest-heal'?'You rest among warded embers, restoring '+(r.hp-before)+' HP.':id==='rest-meditate'?'The silence of the sanctuary steadies your mind and quiets the corruption.':id==='rest-supplies'?'You refill one draught from a cache of medicinal herbs.':'You leave the sanctuary.';
      r.roomsCleared++;this._route();return this._result(id==='continue'?'choice':'success',id==='continue'?'RESUME CLIMB':'REFUGE FOUND',story);
    }
    _finish(phase,reason){
      const r=this.run;if(!r)return;
      r.phase=phase;r.endReason=reason;r.combat=null;r.doors=[];r.room=null;
      if(r.maxFloor===CAMPAIGN_FLOORS)r.pendingPerks=0;
      if(!r.finalized){
        const modern=r.maxFloor===CAMPAIGN_FLOORS,victory=phase==='victory',earned=Math.ceil(Math.max(0,r.floor*2+(victory?(modern?18:12):0))*(r.difficulty==='ascendant'?1.25:1));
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
      const r=this.run,m=this.meta,base={run:r,meta:m,devMode:this.devMode,result:r?.outcome||null,items:r?this._inventory():null,intent:r?.phase==='combat'?this._intentView():null,campaign:this._campaign(),perks:r?this._perkView():[],summary:this._summary()};
      if(!r)return {...base,phase:'title',title:'The Ashen Spire',subtitle:'An expedition beyond the known world',story:'Choose a new expedition to enter the tower.',art:'art/spire.webp',options:[]};
      const phase=r.phase;
      let title='',subtitle='Floor '+r.floor+' / '+r.maxFloor,story='',art='art/crypts.webp',options=[];
      if(phase==='route'){
        const next=r.floor+1,milestone=this._milestones().includes(next);title=milestone?'Milestone gate':'Choose your passage';subtitle='Next floor '+next+' / '+r.maxFloor+' · '+base.campaign.actName;
        story=next===r.maxFloor?'The summit lies beyond the blackened gate. Only the final guardian stands between you and victory.':milestone?'A guardian seals the way into the next act. Your route below has prepared you for this trial.':next===6||next===11?'The guardian’s seal is broken. The architecture and dangers of '+base.campaign.actName+' await you.':'The tower shifts. Each doorway leads to a distinct risk, opportunity, or reward. Choose your next chamber.';
        art=next>=6?'art/forge.webp':'art/crypts.webp';
        options=r.doors.map(d=>item(d.id,d.label,d.desc,this._roomType(d.kind).label,false,{kind:d.kind,art:d.art,floor:d.floor,risk:d.risk||this._doorInfo(d.kind).risk,rewardHint:d.rewardHint||this._doorInfo(d.kind).rewardHint,...(d.enemy&&C().enemies[d.enemy]?{enemyPreview:this._enemyStats(d.enemy,d.floor)}:{})}));
        if(r.potions>0&&r.hp>0&&r.hp<r.maxHP)options.push(item('road-potion','Drink healing draught','Restore 6–11 HP before entering the next chamber.','Draught',false,{item:base.items.draught,art:base.items.draught.art}));
      }else if(phase==='combat'){
        const b=r.combat,e=C().enemies[b.id],k=this._class();title=e.name;story=this._enemyDescription(b.id);art=e.art||'art/crypts.webp';subtitle='Floor '+r.floor+' / '+r.maxFloor+' · Round '+b.turn+(b.kind==='boss'?' · Boss':b.kind==='elite'?' · Elite':'');
        const weapon=this._gear('weapon');
        options=[
          item('attack','Attack with '+(weapon.name||k.weapon),'D20 '+signed(this._attackBonus())+' to hit · 1d8 '+signed(Math.max(1,this._stat(k.stat))+this._dmgBonus())+' damage.','Attack',false,{roll:true,item:base.items.weapon}),
          item('special',k.skill,k.ability+' · D20 '+signed(this._attackBonus()+(r.class==='Rogue'?3:2))+' to hit; '+Math.max(1,k.damage+this._dmgBonus())+' damage on hit. '+r.uses+'/'+r.maxUses+' uses available'+(r.class==='Warlock'&&r.resolve<1?' · Requires 1 resolve.':''),'Class ability',r.uses<=0||(r.class==='Warlock'&&r.resolve<1),{roll:true}),
          item('guard','Guard','Gain +'+(4+this._bonus('bonusGuard'))+' AC and halve incoming damage. Can dull dread pulses.','Defense'),
          item('potion','Drink healing draught','Restore 6–11 HP; the enemy takes its turn.','Healing',r.potions<=0||r.hp>=r.maxHP,{item:base.items.draught}),
          item('summon','Summon '+k.summon.name,'Costs 3 resolve. Once per encounter · lasts '+(3+this._bonus('summonTurns'))+' rounds.','Summon',b.summoned||r.resolve<3)
        ];
      }else if(phase==='event'){
        const e=this._event();title=e?.title||'A choice in the dark';story=e?.story||'The passage is empty.';art=e?.art||'art/mystery.webp';options=e?(e.options||[]).map((o,i)=>item('event-'+i,o.label,o.description+(o.stat?' · '+(C().labels?.[C().stats.indexOf(o.stat)]||o.stat)+' DC '+o.dc:''),o.stat?'Check · DC '+o.dc:'Choice',this._expensive(o),{roll:!!o.stat})): [item('continue','Continue climbing')];
      }else if(phase==='reward'||phase==='treasure'){
        title=phase==='treasure'?'The hidden treasury':'Choose your spoils';story=phase==='treasure'?'Warm gold and engraved relics glimmer through the dust. You may take one prize.':'Among the shattered armor and fading embers, choose one reward to carry onward.';art='art/treasure.webp';options=this._rewardOptions();
      }else if(phase==='merchant'){
        title='The Wandering Bazaar';story='An itinerant trader watches you from behind a brazier. Spend gold on equipment, companions, supplies, or mysterious relics before the road rises again.';art='art/bazaar.webp';options=this._shopOptions();
      }else if(phase==='rest'){
        title='A sanctioned refuge';story='A rune-bound hearth burns without smoke. Recover your strength, meditate, or gather supplies. The sanctuary allows only one respite before its wards fade.';art='art/sanctuary.webp';options=[item('rest-heal','Rest at the ember','Restore 35% of max HP, 2 resolve, reduce corruption by 6 and mend allies.','Rest'),item('rest-meditate','Meditate','Restore 6 resolve, reduce corruption by 18 and heal allies slightly.','Resolve'),item('rest-supplies','Gather healing herbs','Gain 1 draught and heal allies slightly.','Supplies',false,{item:base.items.draught,art:base.items.draught.art}),item('continue','Press onward','Leave the refuge undisturbed.','Leave')];
      }else if(phase==='levelup'){
        title='Level up · Choose a path';story='Your victories have forged experience into strength. Choose a lasting specialization for this expedition. '+r.pendingPerks+' choice'+(r.pendingPerks===1?'':'s')+' remaining.';art='art/sanctuary.webp';subtitle='Level '+r.level+' · '+r.pendingPerks+' specialization'+(r.pendingPerks===1?'':'s')+' awaiting selection';options=this._perkOptions();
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
        if(id==='road-potion'){r.potions--;const prev=r.hp;this._hp(this._die(6)+5);result=this._result('success','DRAUGHT DRUNK','You restore '+(r.hp-prev)+' HP before pressing onward.')}
        else{const d=r.doors.find(o=>o.id===id);this._enterRoom(d);result=this._result('choice','DOOR CHOSEN','You enter '+d.label+'.')}
      }else if(r.phase==='combat') result=this._combatAct(id);
      else if(r.phase==='event')result=this._eventAct(id==='continue'?-1:Number(id.slice(6)));
      else if(r.phase==='reward'||r.phase==='treasure')result=this._rewardAct(id);
      else if(r.phase==='merchant')result=this._shopAct(id);
      else if(r.phase==='rest')result=this._restAct(id);
      else if(r.phase==='levelup')result=this._perkAct(id);
      if(result){
        result.changes=this._changes(before,this._killed);
        result.selection={id:opt.id,label:opt.label,description:opt.description,tag:opt.tag,...(opt.art?{art:opt.art}:{}),...(opt.item?{item:opt.item}:{}),...(opt.perk?{perk:opt.perk}:{})};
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
    devJump(floor,kind='route'){
      if(!this.devMode)return this.getView();floor=whole(floor,1,CAMPAIGN_FLOORS);
      if(!this.run||terminal(this.run.phase))this.newRun({name:'Test Wanderer'});
      const r=this.run;
      // A sandbox can test the expanded content from any legacy save, with no persistent migration.
      if(r.maxFloor===LEGACY_FLOORS&&(floor>LEGACY_FLOORS||kind==='levelup')){r.maxFloor=CAMPAIGN_FLOORS;r.difficulty='normal';r.perks={};r.pendingPerks=0;r.defeatedBosses=[];}
      if(r.hp<=0)this.devRefill();r.floor=floor-1;r.path=r.path.filter(p=>p.floor<floor);r.outcome=null;r.pendingPerks=0;
      if(kind==='route'){this._route();return this.getView()}
      if(kind==='levelup'){r.floor=Math.min(floor,r.maxFloor-1);r.pendingPerks=1;this._route();return this.getView()}
      if(!['combat','elite','boss','event','merchant','rest','treasure','reward'].includes(kind))kind='combat';
      if(kind==='reward'){r.floor=floor;r.room=null;r.combat=null;this._prepareReward('elite');return this.getView()}
      this._enterRoom(this._door(kind,floor,0));return this.getView();
    }
    devRoll(value){
      if(!this.devMode)return this.getView();
      this._forced=(value==='pass'||value==='fail')?value:Number.isInteger(Number(value))&&Number(value)>=1&&Number(value)<=20?Number(value):null;return this.getView();
    }
    devRefill(){
      if(!this.devMode||!this.run)return this.getView();
      const r=this.run;r.hp=r.maxHP;r.resolve=r.maxResolve;r.corruption=0;r.potions=Math.max(3,r.potions);r.uses=r.maxUses;this._healAllies();return this.getView();
    }
    devSet(values={}){
      if(!this.devMode||!this.run)return this.getView();const r=this.run;
      for(const [field,max] of Object.entries({hp:r.maxHP,resolve:r.maxResolve,gold:9999,potions:999,corruption:100})){if(values[field]!==undefined&&Number.isFinite(Number(values[field])))r[field]=whole(values[field],field==='hp'?1:0,max)}
      return this.getView();
    }
    devGiveRelic(id){if(this.devMode&&this.run)this._addRelic(id);return this.getView()}
  }
  globalThis.SpireEngine=SpireEngine;
})();
