'use strict';

// Original setting and encounter data. The engine owns state and randomness;
// content is declarative and may be replaced independently between releases.
globalThis.SPIRE_CONTENT = {
  stats: ['STR','DEX','CON','INT','WIS','CHA'],
  labels: ['Strength','Dexterity','Constitution','Intelligence','Wisdom','Charisma'],

  races: {
    Human: {desc:'Resourceful climbers who adapt when the Spire changes around them. +1 to every score.',bonus:[1,1,1,1,1,1]},
    Elf: {desc:'Keen-eyed wanderers whose instincts remain sharp in the dark. +2 DEX, +1 WIS.',bonus:[0,2,0,0,1,0]},
    Dwarf: {desc:'Steadfast craftfolk raised among deep stone and hard work. +2 CON, +1 STR.',bonus:[1,0,2,0,0,0]},
    Orc: {desc:'Powerful nomads who treat impossible climbs as trials of strength. +2 STR, +1 CON.',bonus:[2,0,1,0,0,0]},
    Halfling: {desc:'Quick-footed travelers with the confidence to speak to dangerous strangers. +2 DEX, +1 CHA.',bonus:[0,2,0,0,0,1]},
    Gnome: {desc:'Inventive scholars who see possibility in every broken mechanism. +2 INT, +1 DEX.',bonus:[0,1,0,2,0,0]},
    'Half-Elf': {desc:'Diplomats and wanderers with a talent for understanding others. +2 CHA, +1 DEX, +1 WIS.',bonus:[0,1,0,0,1,2]},
    'Half-Orc': {desc:'Resilient explorers whose determination rarely falters. +2 STR, +1 CON.',bonus:[2,0,1,0,0,0]},
    Infernal: {desc:'Heirs to distant elemental pacts, familiar with dangerous bargains. +2 CHA, +1 INT.',bonus:[0,0,0,1,0,2]},
    Dragonkin: {desc:'Proud scaled folk with the presence and strength of ancient legends. +2 STR, +1 CHA.',bonus:[2,0,0,0,0,1]},
    Goblin: {desc:'Ingenious scavengers who move through spaces others cannot reach. +2 DEX, +1 INT.',bonus:[0,2,0,1,0,0]},
    Aetherborn: {desc:'Mortals touched by wandering starlight, sensitive to magic and spirits. +2 WIS, +1 CHA.',bonus:[0,0,0,0,2,1]},
    Catfolk: {desc:'Patient hunters who trust balance, timing and a vigilant eye. +2 DEX, +1 WIS.',bonus:[0,2,0,0,1,0]},
    Corvakin: {desc:'Feathered collectors of stories and secrets. +2 INT, +1 WIS.',bonus:[0,0,0,2,1,0]},
    Stoneblood: {desc:'Broad-shouldered descendants of mountain guardians. +2 CON, +1 STR.',bonus:[1,0,2,0,0,0]},
    Feykin: {desc:'Otherworldly wanderers able to charm their way past the unexpected. +2 CHA, +1 DEX.',bonus:[0,1,0,0,0,2]}
  },

  classes: {
    Fighter:{desc:'A stalwart weaponmaster able to withstand a punishing counterattack.',hp:30,ac:16,stat:'STR',weapon:'Longsword',weaponArt:'art/items/starter-fighter.webp',skill:'Shield Break',damage:12,ability:'Deal 12 base damage on a hit; guard against the enemy’s retaliation.',summon:{name:'Iron Bulwark',hp:12,damage:4,art:'art/iron-sentinel.webp'}},
    Ranger:{desc:'An agile hunter who can mark and strike vulnerable targets.',hp:27,ac:15,stat:'DEX',weapon:'Longbow',weaponArt:'art/items/starter-ranger.webp',skill:'Pinning Shot',damage:13,ability:'A focused special attack dealing 13 base damage on a hit.',summon:{name:'Mist Antler',hp:12,damage:4,art:'art/spectral-stag.webp'}},
    Rogue:{desc:'A precise skirmisher who exploits openings and evades traps.',hp:24,ac:14,stat:'DEX',weapon:'Twin daggers',weaponArt:'art/items/starter-rogue.webp',skill:'Veiled Strike',damage:14,ability:'Gain an additional hit bonus and deal 14 base damage on a hit.',summon:{name:'Gloam Familiar',hp:10,damage:5,art:'art/shadow-familiar.webp'}},
    Cleric:{desc:'A devoted protector who finds strength in forgotten sanctuaries.',hp:26,ac:15,stat:'WIS',weapon:'Iron mace',weaponArt:'art/items/starter-cleric.webp',skill:'Votive Flame',damage:11,ability:'Deal 11 base damage and restore 2 resolve.',summon:{name:'Votive Wisp',hp:12,damage:4,art:'art/dawn-wisp.webp'}},
    Wizard:{desc:'A scholar whose careful study unleashes destructive arcane force.',hp:24,ac:13,stat:'INT',weapon:'Runed staff',weaponArt:'art/items/starter-wizard.webp',skill:'Glassbolt',damage:17,ability:'A potent spell dealing 17 base damage on a hit.',summon:{name:'Cinder Elemental',hp:11,damage:6,art:'art/ember-elemental.webp'}},
    Warlock:{desc:'A pact-bound spellcaster who accepts corruption in exchange for power.',hp:26,ac:14,stat:'CHA',weapon:'Pact blade',weaponArt:'art/items/starter-warlock.webp',skill:'Black Sun',damage:17,ability:'Requires 1 resolve; adds 2 corruption and deals 17 base damage.',summon:{name:'Veilbound Shade',hp:13,damage:6,art:'art/bound-shade.webp'}},
    Paladin:{desc:'An oathsworn champion combining steel, healing and conviction.',hp:30,ac:16,stat:'STR',weapon:'Greatsword',weaponArt:'art/items/starter-paladin.webp',skill:'Oathfire',damage:13,ability:'Deal 13 base damage and restore 4 health.',summon:{name:'Oathforged Guardian',hp:15,damage:4,art:'art/oath-guardian.webp'}},
    Bard:{desc:'An inspiring adventurer who bends sound, courage and fortune.',hp:26,ac:14,stat:'CHA',weapon:'Rapier',weaponArt:'art/items/starter-bard.webp',skill:'Resonant Verse',damage:12,ability:'Deal 12 base damage and restore 2 resolve.',summon:{name:'Harmonic Echo',hp:11,damage:5,art:'art/echo-spirit.webp'}}
  },

  backgrounds: {
    Delver:{desc:'A veteran of unstable passages and narrow escapes.',skills:['DEX','WIS']},
    Sentinel:{desc:'A disciplined guard accustomed to prolonged watches and danger.',skills:['STR','CON']},
    Archivist:{desc:'A researcher of impossible structures and their hidden logic.',skills:['INT','WIS']},
    Oathkeeper:{desc:'A pilgrim whose conviction opens doors that steel cannot.',skills:['WIS','CHA']},
    Exile:{desc:'A survivor who learned to endure hunger and move unnoticed.',skills:['CON','DEX']},
    Broker:{desc:'A persuasive dealer with an eye for a profitable escape.',skills:['CHA','INT']}
  },

  pets: {
    wolf:{name:'Coal Wolf',desc:'A soot-gray wolf with a sharp nose and loyal heart. Rolls to land reliable biting attacks.',hp:14,damage:4,ac:13,art:'art/wolf.webp'},
    raven:{name:'Gleam Raven',desc:'An observant bird with bright eyes. Small and notably hard to hit.',hp:10,damage:2,ac:15,art:'art/raven.webp'},
    fox:{name:'Copper Fox',desc:'A quick, clever companion with a knack for slipping out of danger.',hp:11,damage:3,ac:14,art:'art/fox.webp'},
    hound:{name:'Basalt Hound',desc:'A patient shelter dog accustomed to crossing ruins. More durable than most pets.',hp:19,damage:3,ac:12,art:'art/hound.webp'},
    lynx:{name:'Silver Lynx',desc:'A solitary hunter that strikes fiercely when it trusts its partner.',hp:13,damage:5,ac:13,art:'art/lynx.webp'}
  },

  companions: {
    mercenary:{name:'Rusk Flint',desc:'A shield-for-hire who remembers a previous climb, even when the walls move.',hp:21,damage:5,ac:14,art:'art/mercenary.webp'},
    scout:{name:'Neris Quill',desc:'A mapmaker who marks routes on skin-thin copper sheets.',hp:17,damage:5,ac:13,art:'art/scout.webp'},
    healer:{name:'Sera Venn',desc:'A wandering physician with a steady hand and an ironwood cudgel.',hp:18,damage:4,ac:13,art:'art/healer.webp'},
    scholar:{name:'Iven Marr',desc:'An archivist of machines who carries live embers sealed in glass.',hp:16,damage:6,ac:12,art:'art/scholar.webp'}
  },

  // Each effect maps to a real mechanical change in the engine.
  relics: {
    'ember-charm':{name:'Ember Charm',desc:'Recover 2 HP after winning a combat.',rarity:'Common',effect:'healVictory',value:2,starter:true,art:'art/items/ember-charm.webp'},
    'gambler-coin':{name:'Gambler’s Coin',desc:'Automatically reroll one failed attack or ability check per encounter.',rarity:'Uncommon',effect:'reroll',value:1,starter:true,art:'art/items/gambler-coin.webp'},
    'guard-stone':{name:'Split Shieldstone',desc:'Defensive stances grant 2 additional armor.',rarity:'Common',effect:'bonusGuard',value:2,starter:true,art:'art/items/guard-stone.webp'},
    'pack-signet':{name:'Prospector’s Signet',desc:'Earn 3 extra gold after a victorious encounter.',rarity:'Common',effect:'goldVictory',value:3,starter:true,art:'art/items/pack-signet.webp'},
    'bloodstone':{name:'Bloodstone Pendant',desc:'Recover 4 HP after winning a combat.',rarity:'Uncommon',effect:'healVictory',value:4,unlockFloor:3,art:'art/items/bloodstone.webp'},
    'surgical-lens':{name:'Surgical Lens',desc:'Gain +1 on player attack rolls.',rarity:'Uncommon',effect:'bonusAttack',value:1,unlockFloor:3,art:'art/items/surgical-lens.webp'},
    'rift-tooth':{name:'Rift Tooth',desc:'Your successful strikes deal 2 additional damage.',rarity:'Uncommon',effect:'bonusDamage',value:2,art:'art/items/rift-tooth.webp'},
    'threadfinder':{name:'Threadfinder Compass',desc:'Gain +2 on non-combat ability checks.',rarity:'Rare',effect:'bonusCheck',value:2,unlockFloor:5,art:'art/items/threadfinder.webp'},
    'prayer-beads':{name:'Cinderwood Beads',desc:'Restore 1 resolve after each combat victory.',rarity:'Common',effect:'resolveVictory',value:1,art:'art/items/prayer-beads.webp'},
    'binding-ring':{name:'Binder’s Ring',desc:'Your summoned creature remains for 2 additional turns.',rarity:'Rare',effect:'summonTurns',value:2,unlockFloor:5,art:'art/items/binding-ring.webp'},
    'beast-fang':{name:'White Fang Talisman',desc:'Your active pet deals 2 additional damage when it attacks.',rarity:'Uncommon',effect:'petDamage',value:2,art:'art/items/beast-fang.webp'},
    'phoenix-feather':{name:'Undying Feather',desc:'Prevent defeat once and revive with 12 HP during the current climb.',rarity:'Legendary',effect:'revive',value:12,unlockFloor:10,art:'art/items/phoenix-feather.webp'},
    'emerald-vial':{name:'Emerald Phial',desc:'Gain 2 healing draughts when acquired.',rarity:'Common',effect:'startPotion',value:2,art:'art/items/emerald-vial.webp'},
    'ivory-heart':{name:'Ivory Heart',desc:'Increase maximum health and heal by 6 when acquired.',rarity:'Rare',effect:'maxHP',value:6,unlockFloor:8,art:'art/items/ivory-heart.webp'},
    'cursed-circlet':{name:'Crown of the Unburied',desc:'Deal 3 additional damage, but gain 3 corruption after combat victories.',rarity:'Cursed',effect:'cursePower',value:3,art:'art/items/cursed-circlet.webp'},
    'star-needle':{name:'Star Needle',desc:'Gain +2 on player attack rolls.',rarity:'Rare',effect:'bonusAttack',value:2,art:'art/items/star-needle.webp'},
    'scarlet-clasp':{name:'Scarlet Clasp',desc:'Gain +3 damage on successful strikes.',rarity:'Rare',effect:'bonusDamage',value:3,unlockFloor:8,art:'art/items/scarlet-clasp.webp'},
    'vault-token':{name:'Vaultkeeper’s Token',desc:'Earn 5 extra gold after a victorious combat.',rarity:'Uncommon',effect:'goldVictory',value:5,art:'art/items/vault-token.webp'},
    'moon-mirror':{name:'Moonlit Mirror',desc:'Restore 2 resolve after winning an encounter.',rarity:'Rare',effect:'resolveVictory',value:2,art:'art/items/moon-mirror.webp'},
    'ironshell':{name:'Ironshell Fragment',desc:'Defensive stances grant 3 additional armor.',rarity:'Rare',effect:'bonusGuard',value:3,art:'art/items/ironshell.webp'}
  },

  equipment: {
    'keen-edge':{name:'Keen Edge',desc:'A newly honed edge cuts through difficult defenses. +1 attack, +1 damage.',slot:'weapon',attack:1,damage:1,price:12,rarity:'Common',art:'art/items/keen-edge.webp'},
    'hollow-steel':{name:'Hollow Steel',desc:'A weapon forged around tiny runes. +2 damage.',slot:'weapon',attack:0,damage:2,price:14,rarity:'Uncommon',art:'art/items/hollow-steel.webp'},
    'auric-weapon':{name:'Auric Armament',desc:'A masterwork pattern of golden alloy. +2 attack, +2 damage.',slot:'weapon',attack:2,damage:2,price:22,rarity:'Rare',art:'art/items/auric-weapon.webp'},
    'spiderweave':{name:'Spiderweave Mantle',desc:'Flexible layers of woven silk absorb blows. +1 armor class.',slot:'armor',ac:1,price:11,rarity:'Common',art:'art/items/spiderweave.webp'},
    'obsidian-mail':{name:'Obsidian Mail',desc:'A reinforced coat of interlocking stone scales. +2 armor class.',slot:'armor',ac:2,price:18,rarity:'Uncommon',art:'art/items/obsidian-mail.webp'},
    'votive-plate':{name:'Votive Plate',desc:'Heavy armor engraved with hundreds of vows. +3 armor class.',slot:'armor',ac:3,price:25,rarity:'Rare',art:'art/items/votive-plate.webp'}
  },

  // Item definitions stay independent from run state. Actual attack/AC totals
  // and gear comparisons are derived by the engine from the player's build.
  items: {
    'starter-armor':{name:'Traveling armor',desc:'Your class’s starting armor. Establishes your base armor class; upgraded armor adds to it.',rarity:'Common',art:'art/items/starter-armor.webp'},
    draught:{name:'Healing Draught',desc:'Restore 1d6 + 5 HP (6–11). Can be used in combat or on the road; in combat the enemy still takes its turn.',rarity:'Common',art:'art/items/draught.webp'},
    supplies:{name:'Travel supplies',desc:'Gain 1 healing draught and restore 2 HP.',rarity:'Common',art:'art/items/supplies.webp'},
    gold:{name:'Coin pouch',desc:'Spend gold at traveling merchants on supplies, relics, equipment and allies.',rarity:'Common',art:'art/items/gold.webp'}
  },

  enemies: {
    boneguard:{name:'Ossuary Sentry',desc:'A skeletal guard moves inside a suit of mismatched bronze. A thin silver wire runs from its jaw to a bell at its waist; each deliberate movement is announced by a tiny chime.',kind:'normal',minFloor:1,maxFloor:4,hp:20,ac:13,attack:4,die:4,art:'art/boneguard.webp'},
    'cavern-mite':{name:'Shale Skitterer',desc:'A many-legged scavenger clings to the ceiling. Its translucent armor is dusted with mineral flakes, and it darts from pillar to pillar seeking a moment to pounce.',kind:'normal',minFloor:1,maxFloor:4,hp:19,ac:12,attack:4,die:4,art:'art/cavern-mite.webp'},
    'iron-wraith':{name:'Rustbound Ghost',desc:'A figure of smoke and oxidized iron drifts between broken tools. Its chains lift before each attack, whispering in a language no living smith remembers.',kind:'normal',minFloor:2,maxFloor:9,hp:25,ac:14,attack:5,die:6,art:'art/iron-wraith.webp'},
    'ash-hound':{name:'Cinder Jackal',desc:'The creature’s charcoal hide is cracked with luminous orange fissures. It circles on silent paws, smoke gathering at its teeth like a second set of fangs.',kind:'normal',minFloor:2,maxFloor:9,hp:26,ac:13,attack:5,die:6,art:'art/ash-hound.webp'},
    sporeling:{name:'Mycelial Husk',desc:'Fungal threads tug an empty suit of armor upright. Swollen blue caps pulse along its spine, scattering spores that cling to your armor.',kind:'normal',minFloor:1,maxFloor:9,hp:22,ac:12,attack:4,die:6,art:'art/sporeling.webp'},
    'flame-adept':{name:'Ember Apostate',desc:'A masked figure drags a smoldering staff across the stone. Its fractured mask reflects each flame as if a tiny sun has been trapped behind it.',kind:'normal',minFloor:6,maxFloor:9,hp:32,ac:15,attack:6,die:6,art:'art/flame-adept.webp'},

    'elite-revenant':{name:'Brass Revenant',desc:'The brass-armored champion raises a familiar sword in a ceremony repeated far beyond death. A hollow notch in its breastplate glows as it draws closer.',kind:'elite',minFloor:2,maxFloor:9,hp:34,ac:15,attack:6,die:6,art:'art/elite-revenant.webp'},
    'elite-stalker':{name:'Lintel Stalker',desc:'A towering creature unfolds itself from the stone frame of a sealed door. Too many hands grip the edges, preparing to thrust it across the room in a single violent movement.',kind:'elite',minFloor:3,maxFloor:9,hp:38,ac:14,attack:6,die:8,art:'art/elite-stalker.webp'},
    'elite-construct':{name:'Furnace Idol',desc:'A broad idol of blackened ceramic houses a rotating heart of liquid metal. The mechanism clicks loudly before it moves, giving you just enough time to read its intentions.',kind:'elite',minFloor:6,maxFloor:9,hp:43,ac:16,attack:7,die:8,art:'art/elite-construct.webp'},

    gravewarden:{name:'The Gravewarden',desc:'At the fifth ascent, a vast knight blocks the spiral stair. Names are cut into its shield instead of heraldry. It raises its sword and speaks a single phrase: “One climber. One passage.” Defeat it to breach the Spire’s upper chambers.',kind:'boss',minFloor:5,maxFloor:5,hp:78,ac:15,attack:7,die:8,art:'art/gravewarden.webp'},
    sovereign:{name:'The Cinder Sovereign',desc:'A crowned figure sits in the chamber at the tower’s height. An inverted furnace hangs from the rafters, feeding embers into its armor. As the Sovereign rises, the stairs below fall quiet. This is the last gate—your climb will end here.',kind:'boss',minFloor:10,maxFloor:10,hp:112,ac:16,attack:8,die:10,art:'art/sovereign.webp'}
  },

  roomTypes: {
    combat:{label:'Skirmish',desc:'An occupied chamber. Face a creature for gold and experience.',art:'art/crypts.webp'},
    elite:{label:'Elite threat',desc:'A dangerous guardian protects an unusually valuable reward.',art:'art/forge.webp'},
    event:{label:'Unmarked door',desc:'A strange encounter may offer a bargain, discovery, or difficult choice.',art:'art/mystery.webp'},
    merchant:{label:'Traveling merchant',desc:'Spend gold on supplies, weapons, armor or artifacts.',art:'art/bazaar.webp'},
    rest:{label:'Sanctuary',desc:'A brief refuge. Choose how to prepare for the next ascent.',art:'art/sanctuary.webp'},
    treasure:{label:'Sealed vault',desc:'Discover equipment or a relic that can change your build.',art:'art/treasure.webp'},
    boss:{label:'Guardian gate',desc:'The next stair is sealed. Defeat the floor guardian to continue.',art:'art/forge.webp'}
  },

  events: [
    {
      id:'inverted-bridge',title:'The Inverted Bridge',art:'art/crypts.webp',
      story:'A bridge stretches over a bottomless cistern, but the stones hang upside down from enormous chains. A brass strongbox is secured to the middle span. As the mechanism ticks, individual stones turn and lock into new positions. You have time for one attempt before the bridge slips out of reach.',
      options:[
        {label:'Cross between the moving stones',description:'Take the agile route to the strongbox.',stat:'DEX',dc:12,success:{story:'You move in rhythm with the chains, opening the strongbox and returning before the final stone turns.',gold:12,xp:15},failure:{story:'A stone revolves beneath your foot. You grab a chain with bruised hands and scramble to safety.',hp:-5,resolve:-1}},
        {label:'Hold the chain and pry the box loose',description:'Anchor yourself and test your strength.',stat:'STR',dc:13,success:{story:'With a grinding crack, the box breaks free. Something inside pulses against your hand.',relic:true,xp:18},failure:{story:'The chain jolts upward; you lose your grip and the box falls into darkness.',hp:-6}},
        {label:'Leave the bridge untouched',description:'Choose another stair without risking the drop.',effect:{story:'You mark the moving bridge in your journal and take the side stair.'}}
      ]
    },
    {
      id:'glass-lungs',title:'The Gallery of Glass Lungs',art:'art/mystery.webp',
      story:'Glass vessels shaped like lungs hang from copper pipes overhead. With every slow heartbeat, one exhales a shining mist that tastes of winter. A small altar beneath the gallery holds a vial of condensed silver fluid. Breathing deeply might reveal its use; it might also change you.',
      options:[
        {label:'Endure a full breath of the mist',description:'Resist the strange vapor to claim its restorative essence.',stat:'CON',dc:12,success:{story:'Your body adjusts to the cold and the silver liquid restores your strength and clarity.',hp:7,resolve:2,xp:14},failure:{story:'The vapor burns as it passes your lungs. You stagger away carrying a lingering trace of the tower.',hp:-4,corruption:6}},
        {label:'Analyze the condensation first',description:'Read the alchemical markings to extract the safest portion.',stat:'INT',dc:13,success:{story:'The markings reveal a cooling process. You bottle three measures without inhaling the mist.',potions:2,gold:3,xp:12},failure:{story:'The vessel shatters when opened. The vapor disperses, leaving only glass and a ringing in your ears.',resolve:-1}},
        {label:'Keep your breath shallow and leave',description:'Pass beneath the pipes unharmed.',effect:{story:'You pull your scarf over your mouth and find a quiet flight of stairs.'}}
      ]
    },
    {
      id:'atlas-room',title:'A Map That Walks',art:'art/mystery.webp',
      story:'Copper plates crawl across a stone table like clockwork insects, assembling an ever-changing map. Neris Quill, a weary cartographer, fights to pin them in place. They ask for help before the map escapes the table entirely. A folded brass key lies beside their discarded pack.',
      options:[
        {label:'Find the rule governing the plates',description:'Read the impossible geometry.',stat:'INT',dc:13,success:{story:'You find the repeated pattern and pin the pieces in alignment. Neris gives you the brass key and a hidden treasure.',relic:true,xp:20},failure:{story:'The plates snap together around your fingers and then scatter. Neris pulls you free and gathers what remains.',hp:-4}},
        {label:'Convince Neris to climb together',description:'Offer a partnership instead of solving the map alone.',stat:'CHA',dc:12,success:{story:'Neris folds away the surviving plates and joins your expedition. “Maps are useless if nobody survives to read them.”',companion:'scout',xp:12},failure:{story:'Neris refuses to leave the moving map. They wave you toward a passage, unwilling to go farther.',resolve:-1}},
        {label:'Follow the nearest stable corridor',description:'Leave the cartographer to their work.',effect:{story:'You identify the broadest stair before the plates shift again and proceed upward.'}}
      ]
    },
    {
      id:'animal-familiar',title:'The Whispering Kennel',art:'art/mystery.webp',
      story:'A copper gate protects a niche where rescued animals have sheltered among sacks of old grain. A coal-gray wolf watches from behind the trough, a raven perches on a nail, and a fox holds a piece of string. None are aggressive; they are deciding whether you are safe.',
      options:[
        {label:'Offer your hand to the wolf',description:'Calm the wary animal and earn a loyal companion.',stat:'WIS',dc:12,success:{story:'The wolf sniffs your hand and quietly follows you out, leaving its hiding place behind.',pet:'wolf',xp:12},failure:{story:'The wolf retreats into the dark. You respect the warning and do not follow.'}},
        {label:'Coax the raven down from the nail',description:'Use precise, gentle movements to gain its trust.',stat:'DEX',dc:11,success:{story:'The raven hops onto your arm and decides that your shoulder is a much better perch.',pet:'raven',xp:10},failure:{story:'The raven flutters away as the chain rattles. You step back and let it settle.'}},
        {label:'Entice the fox with a coin',description:'Let its curiosity lead it to the open gate.',stat:'CHA',dc:12,success:{story:'The fox catches your coin, sets it at your feet, and trots along beside you.',pet:'fox',xp:12},failure:{story:'The fox steals the coin and darts behind the sacks. You leave it undisturbed.',gold:-1}},
        {label:'Leave food and continue alone',description:'Do not force any creature to join you.',effect:{story:'You leave the niche open for the animals and return to the passage.'}}
      ]
    },
    {
      id:'oath-door',title:'The Door of Missing Names',art:'art/mystery.webp',
      story:'A door has no latch, only rows of blank brass plaques. Each plaque waits for a name. From the other side comes a childlike voice reciting the names of climbers you have never met. The nearest plaque grows warmer when you speak.',
      options:[
        {label:'Keep your own name secret',description:'Listen closely and identify the false promises.',stat:'WIS',dc:13,success:{story:'You recognize the repeated phrase and speak it without surrendering your name. The door opens on a forgotten shrine.',resolve:3,corruption:-5,xp:15},failure:{story:'The voice mimics someone you trust. You resist at last, but a hollow echo remains in your thoughts.',resolve:-2,corruption:4}},
        {label:'Bargain with a false name',description:'Persuade the voice that it has received a fair price.',stat:'CHA',dc:13,success:{story:'The voice accepts your invented name. A gilded offering falls through a slot beneath the plaques.',gold:11,xp:15},failure:{story:'The voice laughs. A brass plaque cracks and scarlet dust marks your palm.',corruption:7}},
        {label:'Take the narrow passage beside the door',description:'Refuse to exchange names.',effect:{story:'The voice grows distant as you climb a winding bypass.'}}
      ]
    },
    {
      id:'blind-forge',title:'The Blind Forge',art:'art/forge.webp',
      story:'A workshop still breathes heat despite the absence of a smith. An anvil rotates on a pedestal, holding a dull ring in its jaws. Tiny copper letters imply that it will release a gift to anyone who can complete its task without extinguishing the forge.',
      options:[
        {label:'Work the heavy bellows',description:'Keep the flame hot while the mechanism forges a reward.',stat:'STR',dc:14,success:{story:'The ring reddens and then cools; the anvil releases a finished artifact into your waiting hand.',relic:true,xp:22},failure:{story:'The bellows kick back unexpectedly. Sparks burn your sleeve before you can step clear.',hp:-6}},
        {label:'Reach through the heat',description:'Endure the furnace long enough to free the ring without the bellows.',stat:'CON',dc:13,success:{story:'You lift the ring safely from the rotating jaws. Its hidden engraving pays back your pain with a welcome resolve.',gold:10,resolve:2,xp:15},failure:{story:'The heat becomes intolerable and forces you away. Some of the glowing dust clings to your skin.',hp:-5,corruption:3}},
        {label:'Leave the old forge running',description:'Respect its mechanism and use the side passage.',effect:{story:'You leave the forge to its endless work, carrying the smell of hot iron with you.'}}
      ]
    },
    {
      id:'field-hospital',title:'The Unfinished Bandage',art:'art/sanctuary.webp',
      story:'In a quiet alcove, physician Sera Venn is attempting to bind the torn shoulder of Rusk Flint, a guard who has lost their shield. Supplies have nearly run out. The two argue over which stair is safe, yet neither is willing to leave the other behind.',
      options:[
        {label:'Help Sera set the injury',description:'Use careful judgment to treat the injury safely.',stat:'WIS',dc:12,success:{story:'Together you stabilize the injury. Sera gives you a spare draught and volunteers to join you.',companion:'healer',potions:1,xp:12},failure:{story:'The improvised splint slips and you use a little of your own strength to hold Rusk steady.',hp:-3}},
        {label:'Rally Rusk for another ascent',description:'Offer a convincing reason to return to the climb.',stat:'CHA',dc:12,success:{story:'Rusk finishes fastening the bandage and picks up a spare club. “Until the next safe door, I’m with you.”',companion:'mercenary',xp:12},failure:{story:'Rusk shakes their head and resumes the watch. They still share the safest route with you.'}},
        {label:'Share one healing draught',description:'If you have a draught, offer it to the injured climbers.',effect:{story:'Sera treats the wound and hands you an old purse in gratitude.',potions:-1,gold:7}},
        {label:'Let the two recover in peace',description:'Do not disturb the improvised field hospital.',effect:{story:'You step quietly around the resting guard and ascend.'}}
      ]
    },
    {
      id:'memory-vault',title:'The Vault of Borrowed Moments',art:'art/treasure.webp',
      story:'A circular room is filled with unlabeled glass spheres. Through one, you see a hand opening a door moments before it happens; through another, you see yourself ascending a stair you have not climbed. The spheres may contain discarded moments from other expeditions.',
      options:[
        {label:'Trace the repeating sequence',description:'Determine which sphere holds a real object, not a false memory.',stat:'INT',dc:14,success:{story:'A sphere becomes solid as your hand reaches it. Inside, an artifact waits to become part of this expedition.',relic:true,xp:22},failure:{story:'The sphere bursts in a flash of borrowed sensations. You stumble away unsure how many heartbeats have passed.',resolve:-3,corruption:5}},
        {label:'Focus on one reassuring memory',description:'Ground yourself in genuine recollection.',stat:'WIS',dc:12,success:{story:'The room’s echoes quiet. You recover a sense of direction and a measure of your strength.',resolve:4,corruption:-3,hp:2,xp:12},failure:{story:'Other lives crowd your own memory. You withdraw before the memories erase your confidence.',resolve:-2}},
        {label:'Allow the spheres to remain',description:'Leave the uncertain moments behind.',effect:{story:'You walk onward without claiming memories that were never yours.'}}
      ]
    },
    {
      id:'scrap-scholar',title:'The Thousandth Experiment',art:'art/forge.webp',
      story:'Iven Marr kneels beside a fractured automaton, balancing a metal coil atop a slate notebook. They insist the tower is a machine built for a purpose no climber remembers. The experiment needs a steady grip or a clever wiring change. Iven claims they could prove their theory if someone helped carry the apparatus higher.',
      options:[
        {label:'Repair the brass coil',description:'Solve the final connection before the apparatus shorts.',stat:'INT',dc:13,success:{story:'The coil hums. Iven records the result and joins your expedition to study it farther up the Spire.',companion:'scholar',xp:18},failure:{story:'The coil discharges into the notebook. Sparks catch your hand and the device collapses.',hp:-4}},
        {label:'Brace the machine as it fires',description:'Hold the unstable frame in place during the test.',stat:'STR',dc:12,success:{story:'The machine cracks open and deposits a sealed reward at Iven’s feet. They insist you earned it.',relic:true,xp:16},failure:{story:'The unbalanced frame tilts and slams into the ground. Iven frees your hand from the shattered assembly.',hp:-5}},
        {label:'Leave Iven to test in safety',description:'Do not risk becoming part of their experiment.',effect:{story:'You wish Iven luck; a handwritten arrow on their notebook points to the next stair.'}}
      ]
    },
    {
      id:'beast-shelter',title:'The Cracked Menagerie',art:'art/crypts.webp',
      story:'The Spire’s twisting geometry has left a stable beneath a low arch. A steadfast hound waits beside a broken gate, patiently watching a silver lynx balance along a ledge. Frayed ropes and an abandoned feed bag suggest someone once cared for them.',
      options:[
        {label:'Free the hound’s tangled tether',description:'Carefully unwind the rope without startling it.',stat:'DEX',dc:11,success:{story:'The hound leans against your leg in gratitude, then chooses to follow you.',pet:'hound',xp:10},failure:{story:'The hound backs away as the knot tightens. You loosen the rope, then leave it free to choose its own path.'}},
        {label:'Win the lynx’s confidence',description:'Approach calmly and read its wary posture.',stat:'WIS',dc:14,success:{story:'The lynx drops from its ledge and presses its forehead into your glove. It elects to travel with you.',pet:'lynx',xp:15},failure:{story:'The lynx retreats to its ledge. You respect the distance and leave it alone.'}},
        {label:'Leave the gate open',description:'Give the creatures a chance to escape without joining you.',effect:{story:'You unlatch the gate and continue, letting the pair decide whether to follow your tracks.'}}
      ]
    },
    {
      id:'choir-shards',title:'The Choir of Shards',art:'art/sanctuary.webp',
      story:'Dozens of fractured bells hang above a congregation of empty chairs. Each bell rings a different note when you pass beneath it. The sound gathers around a basin holding a small offering of tarnished coins. An inscription promises a gift to those who can bring the notes into harmony.',
      options:[
        {label:'Sing or speak a counter-melody',description:'Answer the choir with a voice strong enough to align the pitches.',stat:'CHA',dc:13,success:{story:'The ringing resolves into a single peaceful chord. A small cache of offerings and calm remains for you.',gold:9,resolve:3,xp:15},failure:{story:'The bells splinter into a dissonant roar. You cover your ears and stumble out of the sanctuary.',resolve:-3}},
        {label:'Find the master bell',description:'Use your understanding of the mechanism to quiet each shard.',stat:'INT',dc:12,success:{story:'You identify the central bell and stop its vibration. The others follow, revealing a hidden offering.',gold:12,potions:1,xp:12},failure:{story:'The wrong bell rings and several fragments fall across the altar, scattering the offering.',hp:-3}},
        {label:'Climb in silence',description:'Walk beneath the bells without joining the choir.',effect:{story:'Muted notes ripple behind you but you pass safely into the next stairwell.'}}
      ]
    },
    {
      id:'gilded-cache',title:'The Gilded Decoy',art:'art/treasure.webp',
      story:'A glittering coffer rests on a pedestal of plain stone. Under its rim, you notice a series of pinholes and a thin trail of wax. A second, ordinary chest lies beneath the pedestal, half concealed by fallen masonry. One may be worth opening; the room seems designed to punish haste.',
      options:[
        {label:'Inspect the gilded coffer for a mechanism',description:'Determine what the wax and pinholes are hiding.',stat:'INT',dc:13,success:{story:'You release a hidden spring before opening the lid. A fine relic is concealed in a false bottom.',relic:true,xp:18},failure:{story:'A flash of bitter smoke escapes the lid. The coffer is empty and your head begins to swim.',resolve:-1,corruption:4}},
        {label:'Lift the fallen masonry',description:'Reach the unadorned chest without disturbing the pedestal.',stat:'STR',dc:12,success:{story:'The masonry shifts and the ordinary chest opens freely. A set of coins and draughts has been overlooked for years.',gold:13,potions:1,xp:12},failure:{story:'The slab slips before you can brace it. You retreat with a bruised shoulder and no treasure.',hp:-4}},
        {label:'Take neither chest',description:'Keep your supplies and avoid a possible trap.',effect:{story:'You leave the deception behind and look for a more trustworthy opportunity.'}}
      ]
    }
  ]
};
