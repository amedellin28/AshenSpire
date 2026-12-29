'use strict';

// Mark each build at its HTML entry point. VM tests default to the isolated build.
globalThis.SPIRE_TEST_BUILD ??= globalThis.document?.documentElement?.dataset?.build !== 'main';

// Original setting and encounter data. The engine owns state and randomness;
// content is declarative and may be replaced independently between releases.
globalThis.SPIRE_CONTENT = {
  stats: ['STR','DEX','CON','INT','WIS','CHA'],
  labels: ['Strength','Dexterity','Constitution','Intelligence','Wisdom','Charisma'],

  // Legacy campaign definitions for expeditions saved before the 36-floor climb.
  legacyActs: [
    {id:'buried-bastion',name:'The Buried Bastion',start:1,end:5,boss:'gravewarden',desc:'Beneath the tower lie the prisons, furnaces and graves of its first keepers.'},
    {id:'gilded-mechanism',name:'The Gilded Mechanism',start:6,end:10,boss:'astral-architect',desc:'The Spire reveals its impossible clockwork: archives, star engines and a crucible that keeps the tower turning.'},
    {id:'hollow-crown',name:'The Hollow Crown',start:11,end:15,boss:'sovereign',desc:'The summit is held together by the Sovereign’s will. Break the last chain and choose the tower’s fate.'}
  ],
  legacyFloors: [
    {name:'Gatehouse',art:'art/floor-01.webp',desc:'The first gate groans shut behind you. Three lanterns reveal three possible ways forward.'},
    {name:'Flooded Catacombs',art:'art/floor-02.webp',desc:'Water laps against tombs whose inscriptions have been erased.'},
    {name:'Fungal Cistern',art:'art/floor-03.webp',desc:'Ash-white spores drift through a forgotten reservoir.'},
    {name:'Iron Forge',art:'art/floor-04.webp',desc:'Buried works still labor in the silence of their masters.'},
    {name:'Guardian Ossuary',art:'art/floor-05.webp',desc:'Names carved into bones mark the first guardian’s watch.'},
    {name:'Gilded Archive',art:'art/floor-06.webp',desc:'The tower’s history, and its wealth, wait behind brass doors.'},
    {name:'Shattered Observatory',art:'art/floor-07.webp',desc:'Broken star maps turn toward a sky you cannot see.'},
    {name:'Ember Furnace',art:'art/floor-08.webp',desc:'Superheated conduits feed machines that have forgotten their purpose.'},
    {name:'Void Stair',art:'art/floor-09.webp',desc:'A spiral of floating stone ascends through cold starlight.'},
    {name:'Astral Crucible',art:'art/floor-10-new.webp',desc:'Here the ancient Architect reigns over the engine of heaven.'},
    {name:'Pale Gardens',art:'art/floor-11.webp',desc:'Moonlit roots wind through the ash, still seeking life.'},
    {name:'Hollow Cathedral',art:'art/floor-12.webp',desc:'The last prayers of abandoned pilgrims ring in the broken nave.'},
    {name:'Mirror Vault',art:'art/floor-13.webp',desc:'Reflections of lives and failed expeditions watch from glass.'},
    {name:'Ashen Causeway',art:'art/floor-14.webp',desc:'A single broken causeway bridges the molten darkness below.'},
    {name:'Sovereign Throne',art:'art/floor-10.webp',desc:'All the Spire’s chains end at the last throne.'}
  ],

  // Three twelve-floor acts. Every floor has distinct terrain; the route
  // choices within it are rebuilt on each run. Major guardians are fixed milestones.
  acts: [
    {id:'buried-bastion',name:'The Buried Bastion',start:1,end:12,boss:'gravewarden',desc:'Beneath the tower lie the prisons, furnaces and graves of its first keepers.'},
    {id:'gilded-mechanism',name:'The Gilded Mechanism',start:13,end:24,boss:'astral-architect',desc:'The Spire reveals its impossible clockwork: archives, star engines and a crucible that keeps the tower turning.'},
    {id:'hollow-crown',name:'The Hollow Crown',start:25,end:36,boss:'sovereign',desc:'The summit is held together by the Sovereign’s will. Break the last chain and choose the tower’s fate.'}
  ],
  floors: [
    {name:'Gatehouse',art:'art/floor-01.webp',desc:'The first gate groans shut behind you. Three lanterns reveal three possible ways forward.'},
    {name:'Watcher’s Hall',art:'art/floor-long-02.webp',desc:'The iron masks on the columns lean toward your lantern. Somewhere high in the vaulted ceiling, a chain begins to move.'},
    {name:'Flooded Catacombs',art:'art/floor-02.webp',desc:'Water laps against tombs whose inscriptions have been erased.'},
    {name:'Sunken Reliquary',art:'art/floor-long-04.webp',desc:'Old votive lamps glimmer beneath the black water. A path of raised sarcophagi leads toward the far stair.'},
    {name:'Fungal Cistern',art:'art/floor-03.webp',desc:'Ash-white spores drift through a forgotten reservoir.'},
    {name:'Rootbound Chapel',art:'art/floor-long-06.webp',desc:'Roots have torn through the chapel’s foundation, twisting the choir stalls into shapes like grasping hands.'},
    {name:'Vault of Lanterns',art:'art/floor-long-07.webp',desc:'Hundreds of hanging lanterns sway although the air is still. The smallest flames cast the longest shadows.'},
    {name:'Copper Warrens',art:'art/floor-long-08.webp',desc:'Rusted ducts and copper ladders cross this maze of hollow walls. The scraping within them follows your footsteps.'},
    {name:'Iron Forge',art:'art/floor-04.webp',desc:'Buried works still labor in the silence of their masters.'},
    {name:'Sundered Barracks',art:'art/floor-long-10.webp',desc:'Broken shields and splintered banners lie scattered beneath a collapsed watchtower. Its former occupants may never have left.'},
    {name:'Sepulchral Bridge',art:'art/floor-long-11.webp',desc:'A narrow stone bridge passes over a field of sealed coffins. The guardian’s bell echoes from beyond the arch.'},
    {name:'Guardian Ossuary',art:'art/floor-05.webp',desc:'Names carved into bones mark the first guardian’s watch.'},
    {name:'Gilded Archive',art:'art/floor-06.webp',desc:'The tower’s history, and its wealth, wait behind brass doors.'},
    {name:'Gilded Library',art:'art/floor-long-14.webp',desc:'Gilded ladders climb shelves that vanish into darkness. Pages turn by themselves, recording your ascent in red ink.'},
    {name:'Pendulum Hall',art:'art/floor-long-15.webp',desc:'Monumental brass pendulums sweep through the corridors on impossible rhythms. Their ticking drowns out everything else.'},
    {name:'Shattered Observatory',art:'art/floor-07.webp',desc:'Broken star maps turn toward a sky you cannot see.'},
    {name:'Clockwork Gallery',art:'art/floor-long-17.webp',desc:'Unfinished metal creatures watch from raised plinths. Their jeweled eyes light up as each stair opens.'},
    {name:'Starwell',art:'art/floor-long-18.webp',desc:'A shaft of dark blue starlight pours through the heart of this chamber. Tiny constellations drift like fireflies around the well.'},
    {name:'Ember Furnace',art:'art/floor-08.webp',desc:'Superheated conduits feed machines that have forgotten their purpose.'},
    {name:'Molten Aqueduct',art:'art/floor-long-20.webp',desc:'Channels of glowing metal cross the stone in cascading waterfalls. Narrow bridges carry a dangerous route above the heat.'},
    {name:'Brass Menagerie',art:'art/floor-long-21.webp',desc:'Bronze cages and elaborate mechanisms line the hall. Something inside the largest enclosure paces with restless precision.'},
    {name:'Void Stair',art:'art/floor-09.webp',desc:'A spiral of floating stone ascends through cold starlight.'},
    {name:'Celestial Gate',art:'art/floor-long-23.webp',desc:'Great star-marked rings surround a sealed doorway. Each turn of the engine makes the air ring like struck glass.'},
    {name:'Astral Crucible',art:'art/floor-10-new.webp',desc:'Here the ancient Architect reigns over the engine of heaven.'},
    {name:'Pale Gardens',art:'art/floor-11.webp',desc:'Moonlit roots wind through the ash, still seeking life.'},
    {name:'Moonlit Terrace',art:'art/floor-long-26.webp',desc:'Pale moonlight spills across a windswept balcony, revealing impossible ruins on the far side of the void.'},
    {name:'Whispering Cloister',art:'art/floor-long-27.webp',desc:'Ash has settled in the cloister’s empty windows. Voices from beyond the arches know names you have never spoken aloud.'},
    {name:'Hollow Cathedral',art:'art/floor-12.webp',desc:'The last prayers of abandoned pilgrims ring in the broken nave.'},
    {name:'Saint’s Crypt',art:'art/floor-long-29.webp',desc:'Stone saints watch the procession of empty biers. Their closed eyes seem to follow the fading light.'},
    {name:'Astral Orchard',art:'art/floor-long-30.webp',desc:'Silver-trunked trees bear tiny stars instead of fruit. Black wind rustles branches suspended over an endless night.'},
    {name:'Mirror Vault',art:'art/floor-13.webp',desc:'Reflections of lives and failed expeditions watch from glass.'},
    {name:'Obsidian Labyrinth',art:'art/floor-long-32.webp',desc:'Walls of polished volcanic stone fracture your reflection into countless moving paths. Every turn hides a different danger.'},
    {name:'Eclipse Watchtower',art:'art/floor-long-33.webp',desc:'A crumbling tower stands at the edge of the Spire beneath a ring of burning darkness. Below it, the world has disappeared.'},
    {name:'Ashen Causeway',art:'art/floor-14.webp',desc:'A single broken causeway bridges the molten darkness below.'},
    {name:'Crown of Ash',art:'art/floor-long-35.webp',desc:'Cinders drift through the ruined crown chamber like flakes of black snow. The final stair glows beneath its shattered coronet.'},
    {name:'Sovereign Throne',art:'art/floor-10.webp',desc:'All the Spire’s chains end at the last throne.'}
  ],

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
    Fighter:{desc:'A stalwart weaponmaster who turns an enemy’s attack into their own opening. Shield Break protects you after striking; Brace & Riposte rewards anticipating a dangerous blow.',hp:30,ac:16,stat:'STR',weapon:'Longsword',weaponArt:'art/items/starter-fighter.webp',skill:'Shield Break',damage:12,ability:'Strike with steel and prepare to guard against the enemy’s retaliation.',summon:{name:'Iron Bulwark',hp:12,damage:4,art:'art/iron-sentinel.webp'}},
    Ranger:{desc:'An agile hunter who marks prey to coordinate their own and their allies’ attacks. Hunter’s Volley capitalizes on a dangerous opening.',hp:27,ac:15,stat:'DEX',weapon:'Longbow',weaponArt:'art/items/starter-ranger.webp',skill:'Pinning Shot',damage:13,ability:'A focused attack; mark the target on hit, giving you +2 to hit and allies +2 damage.',summon:{name:'Mist Antler',hp:12,damage:4,art:'art/spectral-stag.webp'}},
    Rogue:{desc:'A precise skirmisher who exposes weaknesses before finishing the job. Smoke Step helps the Rogue escape when threatened.',hp:24,ac:14,stat:'DEX',weapon:'Twin daggers',weaponArt:'art/items/starter-rogue.webp',skill:'Veiled Strike',damage:14,ability:'A highly accurate attack; expose the target on hit for +2 on your next attack roll.',summon:{name:'Gloam Familiar',hp:10,damage:5,art:'art/shadow-familiar.webp'}},
    Cleric:{desc:'A devoted protector who combines radiant offense with recovery. Mend & Ward protects you when the tower closes in.',hp:26,ac:15,stat:'WIS',weapon:'Iron mace',weaponArt:'art/items/starter-cleric.webp',skill:'Votive Flame',damage:11,ability:'Deal radiant damage, heal 3 on hit, and restore 2 resolve.',summon:{name:'Votive Wisp',hp:12,damage:4,art:'art/dawn-wisp.webp'}},
    Wizard:{desc:'A scholar who deals heavy spell damage and deflects retaliation. Arcane Ward offers defense when an enemy prepares to punish you.',hp:24,ac:13,stat:'INT',weapon:'Runed staff',weaponArt:'art/items/starter-wizard.webp',skill:'Glassbolt',damage:17,ability:'A high-damage spell with +5 to hit.',summon:{name:'Cinder Elemental',hp:11,damage:6,art:'art/ember-elemental.webp'}},
    Warlock:{desc:'A pact-bound spellcaster who accepts corruption for exceptional damage and recovery. Blood Pact draws power from forbidden forces.',hp:26,ac:14,stat:'CHA',weapon:'Pact blade',weaponArt:'art/items/starter-warlock.webp',skill:'Black Sun',damage:17,ability:'Spend 1 resolve and gain 2 corruption to cast. A hit refunds the resolve and heals 5 HP.',summon:{name:'Veilbound Shade',hp:13,damage:6,art:'art/bound-shade.webp'}},
    Paladin:{desc:'An oathsworn champion combining steel and sustain. Consecrate protects the oathkeeper when they need to stand their ground.',hp:30,ac:16,stat:'STR',weapon:'Greatsword',weaponArt:'art/items/starter-paladin.webp',skill:'Oathfire',damage:13,ability:'Deliver a heavy strike and heal 6 on hit.',summon:{name:'Oathforged Guardian',hp:15,damage:4,art:'art/oath-guardian.webp'}},
    Bard:{desc:'An inspiring adventurer who supports allies and bends fortune. Anthem of Courage emboldens the party at a crucial moment.',hp:26,ac:14,stat:'CHA',weapon:'Rapier',weaponArt:'art/items/starter-bard.webp',skill:'Resonant Verse',damage:12,ability:'Strike with magical verse, restore 2 resolve, and inspire allied attacks on hit.',summon:{name:'Harmonic Echo',hp:11,damage:5,art:'art/echo-spirit.webp'}}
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
    'bloodstone':{name:'Bloodstone Pendant',desc:'Recover 4 HP after winning a combat.',rarity:'Uncommon',effect:'healVictory',value:4,unlockFloor:5,legacyUnlockFloor:3,art:'art/items/bloodstone.webp'},
    'surgical-lens':{name:'Surgical Lens',desc:'Gain +1 on player attack rolls.',rarity:'Uncommon',effect:'bonusAttack',value:1,unlockFloor:5,legacyUnlockFloor:3,art:'art/items/surgical-lens.webp'},
    'rift-tooth':{name:'Rift Tooth',desc:'Your successful strikes deal 2 additional damage.',rarity:'Uncommon',effect:'bonusDamage',value:2,art:'art/items/rift-tooth.webp'},
    'threadfinder':{name:'Threadfinder Compass',desc:'Gain +2 on non-combat ability checks.',rarity:'Rare',effect:'bonusCheck',value:2,unlockFloor:12,legacyUnlockFloor:5,art:'art/items/threadfinder.webp'},
    'prayer-beads':{name:'Cinderwood Beads',desc:'Restore 1 resolve after each combat victory.',rarity:'Common',effect:'resolveVictory',value:1,art:'art/items/prayer-beads.webp'},
    'binding-ring':{name:'Binder’s Ring',desc:'Your summoned creature remains for 2 additional turns.',rarity:'Rare',effect:'summonTurns',value:2,unlockFloor:12,legacyUnlockFloor:5,art:'art/items/binding-ring.webp'},
    'beast-fang':{name:'White Fang Talisman',desc:'Your active pet deals 2 additional damage when it attacks.',rarity:'Uncommon',effect:'petDamage',value:2,art:'art/items/beast-fang.webp'},
    'phoenix-feather':{name:'Undying Feather',desc:'Prevent defeat once and revive with 12 HP during the current climb.',rarity:'Legendary',effect:'revive',value:12,unlockFloor:24,legacyUnlockFloor:10,art:'art/items/phoenix-feather.webp'},
    'emerald-vial':{name:'Emerald Phial',desc:'Gain 2 healing draughts when acquired.',rarity:'Common',effect:'startPotion',value:2,art:'art/items/emerald-vial.webp'},
    'ivory-heart':{name:'Ivory Heart',desc:'Increase maximum health and heal by 6 when acquired.',rarity:'Rare',effect:'maxHP',value:6,unlockFloor:19,legacyUnlockFloor:8,art:'art/items/ivory-heart.webp'},
    'cursed-circlet':{name:'Crown of the Unburied',desc:'Deal 3 additional damage, but gain 3 corruption after combat victories.',rarity:'Cursed',effect:'cursePower',value:3,art:'art/items/cursed-circlet.webp'},
    'star-needle':{name:'Star Needle',desc:'Gain +2 on player attack rolls.',rarity:'Rare',effect:'bonusAttack',value:2,art:'art/items/star-needle.webp'},
    'scarlet-clasp':{name:'Scarlet Clasp',desc:'Gain +3 damage on successful strikes.',rarity:'Rare',effect:'bonusDamage',value:3,unlockFloor:19,legacyUnlockFloor:8,art:'art/items/scarlet-clasp.webp'},
    'vault-token':{name:'Vaultkeeper’s Token',desc:'Earn 5 extra gold after a victorious combat.',rarity:'Uncommon',effect:'goldVictory',value:5,art:'art/items/vault-token.webp'},
    'moon-mirror':{name:'Moonlit Mirror',desc:'Restore 2 resolve after winning an encounter.',rarity:'Rare',effect:'resolveVictory',value:2,art:'art/items/moon-mirror.webp'},
    'ironshell':{name:'Ironshell Fragment',desc:'Defensive stances grant 3 additional armor.',rarity:'Rare',effect:'bonusGuard',value:3,art:'art/items/ironshell.webp'},
    'shattered-astrolabe':{name:'Shattered Astrolabe',desc:'Gain +3 on non-combat ability checks.',rarity:'Rare',effect:'bonusCheck',value:3,minFloor:16,legacyMinFloor:7,art:'art/items/shattered-astrolabe.webp'},
    'pale-thorn-circlet':{name:'Pale Thorn Circlet',desc:'Recover 5 HP after winning a combat.',rarity:'Rare',effect:'healVictory',value:5,minFloor:25,legacyMinFloor:11,art:'art/items/pale-thorn-circlet.webp'},
    'cinder-hourglass':{name:'Cinder Hourglass',desc:'Your summoned creature remains for 3 additional turns.',rarity:'Rare',effect:'summonTurns',value:3,minFloor:16,legacyMinFloor:7,unlockFloor:28,legacyUnlockFloor:12,art:'art/items/cinder-hourglass.webp'},
    'mirror-mask':{name:'Mask of the Unseen',desc:'Gain +2 on player attack rolls.',rarity:'Rare',effect:'bonusAttack',value:2,minFloor:25,legacyMinFloor:11,art:'art/items/mirror-mask.webp'},
    'saint-lantern':{name:'Saint’s Lantern',desc:'Restore 3 resolve after winning a combat.',rarity:'Rare',effect:'resolveVictory',value:3,minFloor:25,legacyMinFloor:11,art:'art/items/saint-lantern.webp'},
    'eclipse-clasp':{name:'Eclipse Clasp',desc:'Your active pet deals 3 additional damage when it attacks.',rarity:'Rare',effect:'petDamage',value:3,minFloor:19,legacyMinFloor:8,unlockFloor:28,legacyUnlockFloor:12,art:'art/items/eclipse-clasp.webp'},
    'cinder-fork':{name:'Tuning Fork of Cinders',desc:'Your successful strikes deal 4 additional damage.',rarity:'Legendary',effect:'bonusDamage',value:4,minFloor:28,legacyMinFloor:12,unlockFloor:36,legacyUnlockFloor:15,art:'art/items/cinder-fork.webp'},
    'midnight-sapphire':{name:'Midnight Sapphire',desc:'Increase maximum health and heal by 10 when acquired.',rarity:'Legendary',effect:'maxHP',value:10,minFloor:25,legacyMinFloor:11,art:'art/items/midnight-sapphire.webp'},

    // Class-bound relics reinforce each set of class mechanics.
    'ember-bastion':{name:'Ember Bastion',desc:'Gain 1 extra Shield Break use each combat.',rarity:'Uncommon',classOnly:'Fighter',effect:'classUses',value:1,minFloor:2,art:'art/items/ember-bastion.webp'},
    'counterweight':{name:'Counterweight',desc:'Your primary class attack deals 6 extra damage.',rarity:'Rare',classOnly:'Fighter',effect:'classPower',value:6,minFloor:15,art:'art/items/counterweight.webp'},
    'hunter-compass':{name:'Hunter’s Compass',desc:'Gain 1 extra primary class attack use each combat.',rarity:'Uncommon',classOnly:'Ranger',effect:'classUses',value:1,minFloor:2,art:'art/items/hunter-compass.webp'},
    'falcon-whistle':{name:'Falcon Whistle',desc:'Your animal companion deals 4 extra damage with each hit.',rarity:'Rare',classOnly:'Ranger',effect:'petDamage',value:4,minFloor:16,art:'art/items/falcon-whistle.webp'},
    'smoke-vial':{name:'Gloam Smoke Vial',desc:'Your secondary class action costs 1 less resolve (minimum 1).',rarity:'Uncommon',classOnly:'Rogue',effect:'tacticCost',value:-1,minFloor:3,art:'art/items/smoke-vial.webp'},
    'assassin-brooch':{name:'Assassin’s Brooch',desc:'Your primary class attack deals 7 extra damage.',rarity:'Rare',classOnly:'Rogue',effect:'classPower',value:7,minFloor:15,art:'art/items/assassin-brooch.webp'},
    'hallowed-reliquary':{name:'Hallowed Reliquary',desc:'Gain 1 extra primary class attack use each combat.',rarity:'Uncommon',classOnly:'Cleric',effect:'classUses',value:1,minFloor:2,art:'art/items/hallowed-reliquary.webp'},
    'mercy-rosary':{name:'Mercy Rosary',desc:'Recover 7 HP after each combat victory.',rarity:'Rare',classOnly:'Cleric',effect:'healVictory',value:7,minFloor:18,art:'art/items/mercy-rosary.webp'},
    'arcane-prism':{name:'Arcane Prism',desc:'Your primary spell deals 5 extra damage.',rarity:'Uncommon',classOnly:'Wizard',effect:'classPower',value:5,minFloor:2,art:'art/items/arcane-prism.webp'},
    'grimoire-glass':{name:'Grimoire of Glass',desc:'Gain 2 extra primary spell uses each combat.',rarity:'Rare',classOnly:'Wizard',effect:'classUses',value:2,minFloor:17,art:'art/items/grimoire-glass.webp'},
    'pact-obsidian':{name:'Obsidian Pactstone',desc:'Gain 1 extra primary class spell use each combat.',rarity:'Uncommon',classOnly:'Warlock',effect:'classUses',value:1,minFloor:2,art:'art/items/pact-obsidian.webp'},
    'void-chain':{name:'Void Chain',desc:'Your primary class spell deals 8 extra damage.',rarity:'Rare',classOnly:'Warlock',effect:'classPower',value:8,minFloor:17,art:'art/items/void-chain.webp'},
    'oath-seal':{name:'Oath Seal',desc:'Gain 1 extra primary class attack use each combat.',rarity:'Uncommon',classOnly:'Paladin',effect:'classUses',value:1,minFloor:3,art:'art/items/oath-seal.webp'},
    'saint-heart':{name:'Heart of the Saint',desc:'Increase maximum health and heal by 12 when acquired.',rarity:'Rare',classOnly:'Paladin',effect:'maxHP',value:12,minFloor:19,art:'art/items/saint-heart.webp'},
    'echo-pendant':{name:'Echo Pendant',desc:'Your secondary class action costs 1 less resolve (minimum 1).',rarity:'Uncommon',classOnly:'Bard',effect:'tacticCost',value:-1,minFloor:2,art:'art/items/echo-pendant.webp'},
    'songbook-cinders':{name:'Songbook of Cinders',desc:'Gain 2 extra primary class ability uses each combat.',rarity:'Rare',classOnly:'Bard',effect:'classUses',value:2,minFloor:16,art:'art/items/songbook-cinders.webp'}
  },

  equipment: {
    'keen-edge':{name:'Keen Edge',desc:'A newly honed edge cuts through difficult defenses. +1 attack, +1 damage.',slot:'weapon',attack:1,damage:1,price:12,rarity:'Common',art:'art/items/keen-edge.webp'},
    'hollow-steel':{name:'Hollow Steel',desc:'A weapon forged around tiny runes. +2 damage.',slot:'weapon',attack:0,damage:2,price:14,rarity:'Uncommon',art:'art/items/hollow-steel.webp'},
    'auric-weapon':{name:'Auric Armament',desc:'A masterwork pattern of golden alloy. +2 attack, +2 damage.',slot:'weapon',attack:2,damage:2,price:22,rarity:'Rare',art:'art/items/auric-weapon.webp'},
    'spiderweave':{name:'Spiderweave Mantle',desc:'Flexible layers of woven silk absorb blows. +1 armor class.',slot:'armor',ac:1,price:11,rarity:'Common',art:'art/items/spiderweave.webp'},
    'obsidian-mail':{name:'Obsidian Mail',desc:'A reinforced coat of interlocking stone scales. +2 armor class.',slot:'armor',ac:2,price:18,rarity:'Uncommon',art:'art/items/obsidian-mail.webp'},
    'votive-plate':{name:'Votive Plate',desc:'Heavy armor engraved with hundreds of vows. +3 armor class.',slot:'armor',ac:3,price:25,rarity:'Rare',art:'art/items/votive-plate.webp'},
    'starforged-glaive':{name:'Starforged Glaive',desc:'The Architect’s crystalline lattice makes each blow more precise. +3 attack, +3 damage.',slot:'weapon',attack:3,damage:3,price:34,rarity:'Rare',minFloor:19,legacyMinFloor:8,art:'art/items/starforged-glaive.webp'},
    'mirrorblade':{name:'Mirrorblade',desc:'Each swing splits into a fractured reflection. +2 attack, +4 damage.',slot:'weapon',attack:2,damage:4,price:38,rarity:'Rare',minFloor:25,legacyMinFloor:11,art:'art/items/mirrorblade.webp'},
    'astral-plate':{name:'Astral Plate',desc:'Silver inlays divert hostile magic across its star-dark surfaces. +4 armor class.',slot:'armor',ac:4,price:36,rarity:'Rare',minFloor:19,legacyMinFloor:8,art:'art/items/astral-plate.webp'},
    'cinder-plate':{name:'Cinderheart Plate',desc:'The molten core of this black cuirass can withstand tremendous punishment. +5 armor class.',slot:'armor',ac:5,price:45,rarity:'Legendary',minFloor:28,legacyMinFloor:12,art:'art/items/cinder-plate.webp'},

    // Class-exclusive arms and armor remain useful through the later acts.
    'bulwark-bastion':{name:'Bulwark Bastion',desc:'Fortress-forged armor. +4 armor class and 1 extra primary class attack use each combat.',slot:'armor',ac:4,classUses:1,price:30,rarity:'Rare',classOnly:'Fighter',minFloor:8,art:'art/items/bulwark-bastion.webp'},
    'thornstring-bow':{name:'Thornstring Bow',desc:'A living bow that coils around its quarry. +3 attack, +2 damage and +3 primary class attack damage.',slot:'weapon',attack:3,damage:2,classPower:3,price:30,rarity:'Rare',classOnly:'Ranger',minFloor:7,art:'art/items/thornstring-bow.webp'},
    'gloamfangs':{name:'Gloamfangs',desc:'Two daggers quenched in permanent shadow. +3 attack, +2 damage and +4 primary class attack damage.',slot:'weapon',attack:3,damage:2,classPower:4,price:30,rarity:'Rare',classOnly:'Rogue',minFloor:7,art:'art/items/gloamfangs.webp'},
    'dawn-censer':{name:'Dawn Censer',desc:'A holy censer whose flame answers its keeper. +2 attack, +3 damage and 1 extra primary class attack use each combat.',slot:'weapon',attack:2,damage:3,classUses:1,price:30,rarity:'Rare',classOnly:'Cleric',minFloor:8,art:'art/items/dawn-censer.webp'},
    'starfall-staff':{name:'Starfall Staff',desc:'A staff crowned with a captive star. +3 attack, +2 damage and +5 primary spell damage.',slot:'weapon',attack:3,damage:2,classPower:5,price:32,rarity:'Rare',classOnly:'Wizard',minFloor:7,art:'art/items/starfall-staff.webp'},
    'eclipse-scythe':{name:'Eclipse Scythe',desc:'The blade absorbs light instead of reflecting it. +2 attack, +4 damage and +4 primary spell damage.',slot:'weapon',attack:2,damage:4,classPower:4,price:32,rarity:'Rare',classOnly:'Warlock',minFloor:8,art:'art/items/eclipse-scythe.webp'},
    'sunward-blade':{name:'Sunward Blade',desc:'The blade blazes brighter when a vow is kept. +2 attack, +3 damage and 1 extra primary class attack use each combat.',slot:'weapon',attack:2,damage:3,classUses:1,price:30,rarity:'Rare',classOnly:'Paladin',minFloor:8,art:'art/items/sunward-blade.webp'},
    'silver-song':{name:'Silver Song',desc:'A dueling rapier that sings at each strike. +3 attack, +3 damage and +3 primary class ability damage.',slot:'weapon',attack:3,damage:3,classPower:3,price:30,rarity:'Rare',classOnly:'Bard',minFloor:7,art:'art/items/silver-song.webp'}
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
    boneguard:{name:'Ossuary Sentry',desc:'A skeletal guard moves inside a suit of mismatched bronze. A thin silver wire runs from its jaw to a bell at its waist; each deliberate movement is announced by a tiny chime.',kind:'normal',minFloor:1,maxFloor:9,hp:25,ac:13,attack:4,die:4,legacyMinFloor:1,legacyMaxFloor:4,legacyHp:20,legacyAc:13,legacyAttack:4,legacyDie:4,art:'art/boneguard.webp'},
    'cavern-mite':{name:'Shale Skitterer',desc:'A many-legged scavenger clings to the ceiling. Its translucent armor is dusted with mineral flakes, and it darts from pillar to pillar seeking a moment to pounce.',kind:'normal',minFloor:1,maxFloor:9,hp:25,ac:12,attack:4,die:4,legacyMinFloor:1,legacyMaxFloor:4,legacyHp:19,legacyAc:12,legacyAttack:4,legacyDie:4,art:'art/cavern-mite.webp'},
    'iron-wraith':{name:'Rustbound Ghost',desc:'A figure of smoke and oxidized iron drifts between broken tools. Its chains lift before each attack, whispering in a language no living smith remembers.',kind:'normal',minFloor:3,maxFloor:17,hp:32,ac:14,attack:5,die:6,legacyMinFloor:2,legacyMaxFloor:9,legacyHp:25,legacyAc:14,legacyAttack:5,legacyDie:6,art:'art/iron-wraith.webp'},
    'ash-hound':{name:'Cinder Jackal',desc:'The creature’s charcoal hide is cracked with luminous orange fissures. It circles on silent paws, smoke gathering at its teeth like a second set of fangs.',kind:'normal',minFloor:4,maxFloor:18,hp:33,ac:13,attack:5,die:6,legacyMinFloor:2,legacyMaxFloor:9,legacyHp:26,legacyAc:13,legacyAttack:5,legacyDie:6,art:'art/ash-hound.webp'},
    sporeling:{name:'Mycelial Husk',desc:'Fungal threads tug an empty suit of armor upright. Swollen blue caps pulse along its spine, scattering spores that cling to your armor.',kind:'normal',minFloor:2,maxFloor:13,hp:28,ac:12,attack:5,die:6,legacyMinFloor:1,legacyMaxFloor:9,legacyHp:22,legacyAc:12,legacyAttack:4,legacyDie:6,art:'art/sporeling.webp'},
    'flame-adept':{name:'Ember Apostate',desc:'A masked figure drags a smoldering staff across the stone. Its fractured mask reflects each flame as if a tiny sun has been trapped behind it.',kind:'normal',minFloor:13,maxFloor:23,hp:43,ac:15,attack:6,die:8,legacyMinFloor:6,legacyMaxFloor:9,legacyHp:32,legacyAc:15,legacyAttack:6,legacyDie:6,art:'art/flame-adept.webp'},

    'elite-revenant':{name:'Brass Revenant',desc:'The brass-armored champion raises a familiar sword in a ceremony repeated far beyond death. A hollow notch in its breastplate glows as it draws closer.',kind:'elite',minFloor:3,maxFloor:14,hp:43,ac:15,attack:6,die:8,legacyMinFloor:2,legacyMaxFloor:9,legacyHp:34,legacyAc:15,legacyAttack:6,legacyDie:6,art:'art/elite-revenant.webp'},
    'elite-stalker':{name:'Lintel Stalker',desc:'A towering creature unfolds itself from the stone frame of a sealed door. Too many hands grip the edges, preparing to thrust it across the room in a single violent movement.',kind:'elite',minFloor:5,maxFloor:14,hp:48,ac:14,attack:6,die:8,legacyMinFloor:3,legacyMaxFloor:9,legacyHp:38,legacyAc:14,legacyAttack:6,legacyDie:8,art:'art/elite-stalker.webp'},
    'elite-construct':{name:'Furnace Idol',desc:'A broad idol of blackened ceramic houses a rotating heart of liquid metal. The mechanism clicks loudly before it moves, giving you just enough time to read its intentions.',kind:'elite',minFloor:13,maxFloor:23,hp:63,ac:16,attack:7,die:8,legacyMinFloor:6,legacyMaxFloor:9,legacyHp:43,legacyAc:16,legacyAttack:7,legacyDie:8,art:'art/elite-construct.webp'},

    'prism-sentinel':{name:'Prism Sentinel',desc:'Refractions slide across its crystalline armor. Every time a loose shard settles, a blade of light forms, ready to strike.',kind:'normal',minFloor:14,maxFloor:27,hp:49,ac:15,attack:7,die:8,legacyMinFloor:7,legacyMaxFloor:12,legacyHp:36,legacyAc:15,legacyAttack:7,legacyDie:8,pattern:['strike','heavy','strike','dread'],art:'art/prism-sentinel.webp'},
    'starved-gargoyle':{name:'Starved Gargoyle',desc:'A gaunt basalt gargoyle unfolds broken wings, scattering dust from the lintel. Its eyes burn with the ache of a thousand empty meals.',kind:'normal',minFloor:15,maxFloor:23,hp:45,ac:15,attack:7,die:8,legacyMinFloor:7,legacyMaxFloor:9,legacyHp:33,legacyAc:15,legacyAttack:7,legacyDie:8,pattern:['heavy','strike','strike'],art:'art/starved-gargoyle.webp'},
    'pale-thorn':{name:'Pale Thorn',desc:'From beneath the petrified garden emerges a skeletal thing of bone-white branches. Its tangled crown of thorns sheds blossoms as sharp as glass.',kind:'normal',minFloor:25,maxFloor:35,hp:61,ac:15,attack:8,die:8,legacyMinFloor:11,legacyMaxFloor:14,legacyHp:42,legacyAc:15,legacyAttack:7,legacyDie:8,pattern:['heavy','dread','strike','strike'],art:'art/pale-thorn.webp'},
    'mirror-harrier':{name:'Mirror Harrier',desc:'A thin masked figure slinks through the cracks between reflections. You cannot tell which of its broken-glass edges is real until it moves.',kind:'normal',minFloor:25,maxFloor:35,hp:55,ac:16,attack:8,die:8,legacyMinFloor:11,legacyMaxFloor:14,legacyHp:38,legacyAc:16,legacyAttack:8,legacyDie:8,pattern:['strike','strike','heavy','dread'],art:'art/mirror-harrier.webp'},
    'ash-seraph':{name:'Ash Seraph',desc:'Soot-black wings beat above a ruined arch. Sparks trail from a molten halo as the fallen guardian raises a sword of extinguished fire.',kind:'normal',minFloor:28,maxFloor:35,hp:74,ac:16,attack:9,die:10,legacyMinFloor:12,legacyMaxFloor:14,legacyHp:49,legacyAc:16,legacyAttack:8,legacyDie:8,pattern:['dread','heavy','strike','heavy'],art:'art/ash-seraph.webp'},
    'hollow-pilgrim':{name:'Hollow Pilgrim',desc:'A gaunt wanderer draped in rotting vestments lifts a lantern filled with dim souls. With each step comes the sound of a thousand forgotten prayers.',kind:'normal',minFloor:25,maxFloor:35,hp:64,ac:15,attack:8,die:8,legacyMinFloor:11,legacyMaxFloor:14,legacyHp:44,legacyAc:15,legacyAttack:7,legacyDie:8,pattern:['dread','strike','heavy','strike'],art:'art/hollow-pilgrim.webp'},
    'eclipse-behemoth':{name:'Eclipse Behemoth',desc:'A mountain of horned obsidian stomps into your path. An impossible eclipse burns inside its armored chest, swallowing the light of your lantern.',kind:'elite',minFloor:25,maxFloor:35,hp:100,ac:17,attack:10,die:10,legacyMinFloor:11,legacyMaxFloor:14,legacyHp:64,legacyAc:17,legacyAttack:9,legacyDie:10,pattern:['heavy','strike','heavy','dread'],art:'art/eclipse-behemoth.webp'},
    'cathedral-knight':{name:'Cathedral Knight',desc:'A colossal sentinel of carved stone braces a shield of fractured stained glass. Its flail is a remnant of the church bell that once summoned pilgrims.',kind:'elite',minFloor:25,maxFloor:35,hp:91,ac:17,attack:9,die:10,legacyMinFloor:11,legacyMaxFloor:14,legacyHp:59,legacyAc:17,legacyAttack:8,legacyDie:10,pattern:['dread','strike','heavy','heavy'],art:'art/cathedral-knight.webp'},

    gravewarden:{name:'The Gravewarden',desc:'At the first guardian’s gate, a vast knight blocks the spiral stair. Names are cut into its shield instead of heraldry. It raises its sword and speaks a single phrase: “One climber. One passage.” Defeat it to breach the Spire’s upper chambers.',kind:'boss',minFloor:12,maxFloor:12,hp:78,ac:15,attack:7,die:8,legacyMinFloor:5,legacyMaxFloor:5,legacyHp:78,legacyAc:15,legacyAttack:7,legacyDie:8,art:'art/gravewarden.webp'},
    'astral-architect':{name:'The Astral Architect',desc:'An ancient construct levitates at the center of a vast star engine. Golden rings orbit its expressionless mask, keeping the machinery of the Spire in perpetual motion. “The pattern must endure.” It raises a hand, and the stars themselves turn against you.',kind:'boss',minFloor:24,maxFloor:24,hp:120,ac:16,attack:8,die:10,legacyMinFloor:10,legacyMaxFloor:10,legacyHp:96,legacyAc:16,legacyAttack:8,legacyDie:8,pattern:['strike','dread','heavy','heavy'],enragedPattern:['dread','heavy','dread','strike'],art:'art/astral-architect.webp'},
    sovereign:{name:'The Cinder Sovereign',desc:'A crowned figure sits in the chamber at the tower’s height. An inverted furnace hangs from the rafters, feeding embers into its armor. As the Sovereign rises, the stairs below fall quiet. This is the last gate—your climb will end here.',kind:'boss',minFloor:36,maxFloor:36,hp:165,ac:17,attack:9,die:10,legacyMinFloor:10,legacyMaxFloor:15,legacyHp:112,legacyAc:16,legacyAttack:8,legacyDie:10,pattern:['strike','heavy','dread','heavy'],enragedPattern:['heavy','dread','heavy','strike'],art:'art/sovereign.webp'}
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
      id:'inverted-bridge',minFloor:1,maxFloor:22,legacyMinFloor:1,legacyMaxFloor:9,title:'The Inverted Bridge',art:'art/crypts.webp',
      story:'A bridge stretches over a bottomless cistern, but the stones hang upside down from enormous chains. A brass strongbox is secured to the middle span. As the mechanism ticks, individual stones turn and lock into new positions. You have time for one attempt before the bridge slips out of reach.',
      options:[
        {label:'Cross between the moving stones',description:'Take the agile route to the strongbox.',stat:'DEX',dc:12,success:{story:'You move in rhythm with the chains, opening the strongbox and returning before the final stone turns.',gold:12,xp:15},failure:{story:'A stone revolves beneath your foot. You grab a chain with bruised hands and scramble to safety.',hp:-5,resolve:-1}},
        {label:'Hold the chain and pry the box loose',description:'Anchor yourself and test your strength.',stat:'STR',dc:13,success:{story:'With a grinding crack, the box breaks free. Something inside pulses against your hand.',relic:true,xp:18},failure:{story:'The chain jolts upward; you lose your grip and the box falls into darkness.',hp:-6}},
        {label:'Leave the bridge untouched',description:'Choose another stair without risking the drop.',effect:{story:'You mark the moving bridge in your journal and take the side stair.'}}
      ]
    },
    {
      id:'glass-lungs',minFloor:1,maxFloor:22,legacyMinFloor:1,legacyMaxFloor:9,title:'The Gallery of Glass Lungs',art:'art/mystery.webp',
      story:'Glass vessels shaped like lungs hang from copper pipes overhead. With every slow heartbeat, one exhales a shining mist that tastes of winter. A small altar beneath the gallery holds a vial of condensed silver fluid. Breathing deeply might reveal its use; it might also change you.',
      options:[
        {label:'Endure a full breath of the mist',description:'Resist the strange vapor to claim its restorative essence.',stat:'CON',dc:12,success:{story:'Your body adjusts to the cold and the silver liquid restores your strength and clarity.',hp:7,resolve:2,xp:14},failure:{story:'The vapor burns as it passes your lungs. You stagger away carrying a lingering trace of the tower.',hp:-4,corruption:6}},
        {label:'Analyze the condensation first',description:'Read the alchemical markings to extract the safest portion.',stat:'INT',dc:13,success:{story:'The markings reveal a cooling process. You bottle three measures without inhaling the mist.',potions:2,gold:3,xp:12},failure:{story:'The vessel shatters when opened. The vapor disperses, leaving only glass and a ringing in your ears.',resolve:-1}},
        {label:'Keep your breath shallow and leave',description:'Pass beneath the pipes unharmed.',effect:{story:'You pull your scarf over your mouth and find a quiet flight of stairs.'}}
      ]
    },
    {
      id:'atlas-room',minFloor:1,maxFloor:22,legacyMinFloor:1,legacyMaxFloor:9,title:'A Map That Walks',art:'art/mystery.webp',
      story:'Copper plates crawl across a stone table like clockwork insects, assembling an ever-changing map. Neris Quill, a weary cartographer, fights to pin them in place. They ask for help before the map escapes the table entirely. A folded brass key lies beside their discarded pack.',
      options:[
        {label:'Find the rule governing the plates',description:'Read the impossible geometry.',stat:'INT',dc:13,success:{story:'You find the repeated pattern and pin the pieces in alignment. Neris gives you the brass key and a hidden treasure.',relic:true,xp:20},failure:{story:'The plates snap together around your fingers and then scatter. Neris pulls you free and gathers what remains.',hp:-4}},
        {label:'Convince Neris to climb together',description:'Offer a partnership instead of solving the map alone.',stat:'CHA',dc:12,success:{story:'Neris folds away the surviving plates and joins your expedition. “Maps are useless if nobody survives to read them.”',companion:'scout',xp:12},failure:{story:'Neris refuses to leave the moving map. They wave you toward a passage, unwilling to go farther.',resolve:-1}},
        {label:'Follow the nearest stable corridor',description:'Leave the cartographer to their work.',effect:{story:'You identify the broadest stair before the plates shift again and proceed upward.'}}
      ]
    },
    {
      id:'animal-familiar',minFloor:1,maxFloor:36,legacyMinFloor:1,legacyMaxFloor:15,title:'The Whispering Kennel',art:'art/mystery.webp',
      story:'A copper gate protects a niche where rescued animals have sheltered among sacks of old grain. A coal-gray wolf watches from behind the trough, a raven perches on a nail, and a fox holds a piece of string. None are aggressive; they are deciding whether you are safe.',
      options:[
        {label:'Offer your hand to the wolf',description:'Calm the wary animal and earn a loyal companion.',stat:'WIS',dc:12,success:{story:'The wolf sniffs your hand and quietly follows you out, leaving its hiding place behind.',pet:'wolf',xp:12},failure:{story:'The wolf retreats into the dark. You respect the warning and do not follow.'}},
        {label:'Coax the raven down from the nail',description:'Use precise, gentle movements to gain its trust.',stat:'DEX',dc:11,success:{story:'The raven hops onto your arm and decides that your shoulder is a much better perch.',pet:'raven',xp:10},failure:{story:'The raven flutters away as the chain rattles. You step back and let it settle.'}},
        {label:'Entice the fox with a coin',description:'Let its curiosity lead it to the open gate.',stat:'CHA',dc:12,success:{story:'The fox catches your coin, sets it at your feet, and trots along beside you.',pet:'fox',xp:12},failure:{story:'The fox steals the coin and darts behind the sacks. You leave it undisturbed.',gold:-1}},
        {label:'Leave food and continue alone',description:'Do not force any creature to join you.',effect:{story:'You leave the niche open for the animals and return to the passage.'}}
      ]
    },
    {
      id:'oath-door',minFloor:1,maxFloor:22,legacyMinFloor:1,legacyMaxFloor:9,title:'The Door of Missing Names',art:'art/mystery.webp',
      story:'A door has no latch, only rows of blank brass plaques. Each plaque waits for a name. From the other side comes a childlike voice reciting the names of climbers you have never met. The nearest plaque grows warmer when you speak.',
      options:[
        {label:'Keep your own name secret',description:'Listen closely and identify the false promises.',stat:'WIS',dc:13,success:{story:'You recognize the repeated phrase and speak it without surrendering your name. The door opens on a forgotten shrine.',resolve:3,corruption:-5,xp:15},failure:{story:'The voice mimics someone you trust. You resist at last, but a hollow echo remains in your thoughts.',resolve:-2,corruption:4}},
        {label:'Bargain with a false name',description:'Persuade the voice that it has received a fair price.',stat:'CHA',dc:13,success:{story:'The voice accepts your invented name. A gilded offering falls through a slot beneath the plaques.',gold:11,xp:15},failure:{story:'The voice laughs. A brass plaque cracks and scarlet dust marks your palm.',corruption:7}},
        {label:'Take the narrow passage beside the door',description:'Refuse to exchange names.',effect:{story:'The voice grows distant as you climb a winding bypass.'}}
      ]
    },
    {
      id:'blind-forge',minFloor:5,maxFloor:22,legacyMinFloor:3,legacyMaxFloor:9,title:'The Blind Forge',art:'art/forge.webp',
      story:'A workshop still breathes heat despite the absence of a smith. An anvil rotates on a pedestal, holding a dull ring in its jaws. Tiny copper letters imply that it will release a gift to anyone who can complete its task without extinguishing the forge.',
      options:[
        {label:'Work the heavy bellows',description:'Keep the flame hot while the mechanism forges a reward.',stat:'STR',dc:14,success:{story:'The ring reddens and then cools; the anvil releases a finished artifact into your waiting hand.',relic:true,xp:22},failure:{story:'The bellows kick back unexpectedly. Sparks burn your sleeve before you can step clear.',hp:-6}},
        {label:'Reach through the heat',description:'Endure the furnace long enough to free the ring without the bellows.',stat:'CON',dc:13,success:{story:'You lift the ring safely from the rotating jaws. Its hidden engraving pays back your pain with a welcome resolve.',gold:10,resolve:2,xp:15},failure:{story:'The heat becomes intolerable and forces you away. Some of the glowing dust clings to your skin.',hp:-5,corruption:3}},
        {label:'Leave the old forge running',description:'Respect its mechanism and use the side passage.',effect:{story:'You leave the forge to its endless work, carrying the smell of hot iron with you.'}}
      ]
    },
    {
      id:'field-hospital',minFloor:1,maxFloor:36,legacyMinFloor:1,legacyMaxFloor:15,title:'The Unfinished Bandage',art:'art/sanctuary.webp',
      story:'In a quiet alcove, physician Sera Venn is attempting to bind the torn shoulder of Rusk Flint, a guard who has lost their shield. Supplies have nearly run out. The two argue over which stair is safe, yet neither is willing to leave the other behind.',
      options:[
        {label:'Help Sera set the injury',description:'Use careful judgment to treat the injury safely.',stat:'WIS',dc:12,success:{story:'Together you stabilize the injury. Sera gives you a spare draught and volunteers to join you.',companion:'healer',potions:1,xp:12},failure:{story:'The improvised splint slips and you use a little of your own strength to hold Rusk steady.',hp:-3}},
        {label:'Rally Rusk for another ascent',description:'Offer a convincing reason to return to the climb.',stat:'CHA',dc:12,success:{story:'Rusk finishes fastening the bandage and picks up a spare club. “Until the next safe door, I’m with you.”',companion:'mercenary',xp:12},failure:{story:'Rusk shakes their head and resumes the watch. They still share the safest route with you.'}},
        {label:'Share one healing draught',description:'If you have a draught, offer it to the injured climbers.',effect:{story:'Sera treats the wound and hands you an old purse in gratitude.',potions:-1,gold:7}},
        {label:'Let the two recover in peace',description:'Do not disturb the improvised field hospital.',effect:{story:'You step quietly around the resting guard and ascend.'}}
      ]
    },
    {
      id:'memory-vault',minFloor:5,maxFloor:35,legacyMinFloor:3,legacyMaxFloor:14,title:'The Vault of Borrowed Moments',art:'art/treasure.webp',
      story:'A circular room is filled with unlabeled glass spheres. Through one, you see a hand opening a door moments before it happens; through another, you see yourself ascending a stair you have not climbed. The spheres may contain discarded moments from other expeditions.',
      options:[
        {label:'Trace the repeating sequence',description:'Determine which sphere holds a real object, not a false memory.',stat:'INT',dc:14,success:{story:'A sphere becomes solid as your hand reaches it. Inside, an artifact waits to become part of this expedition.',relic:true,xp:22},failure:{story:'The sphere bursts in a flash of borrowed sensations. You stumble away unsure how many heartbeats have passed.',resolve:-3,corruption:5}},
        {label:'Focus on one reassuring memory',description:'Ground yourself in genuine recollection.',stat:'WIS',dc:12,success:{story:'The room’s echoes quiet. You recover a sense of direction and a measure of your strength.',resolve:4,corruption:-3,hp:2,xp:12},failure:{story:'Other lives crowd your own memory. You withdraw before the memories erase your confidence.',resolve:-2}},
        {label:'Allow the spheres to remain',description:'Leave the uncertain moments behind.',effect:{story:'You walk onward without claiming memories that were never yours.'}}
      ]
    },
    {
      id:'scrap-scholar',minFloor:5,maxFloor:22,legacyMinFloor:3,legacyMaxFloor:9,title:'The Thousandth Experiment',art:'art/forge.webp',
      story:'Iven Marr kneels beside a fractured automaton, balancing a metal coil atop a slate notebook. They insist the tower is a machine built for a purpose no climber remembers. The experiment needs a steady grip or a clever wiring change. Iven claims they could prove their theory if someone helped carry the apparatus higher.',
      options:[
        {label:'Repair the brass coil',description:'Solve the final connection before the apparatus shorts.',stat:'INT',dc:13,success:{story:'The coil hums. Iven records the result and joins your expedition to study it farther up the Spire.',companion:'scholar',xp:18},failure:{story:'The coil discharges into the notebook. Sparks catch your hand and the device collapses.',hp:-4}},
        {label:'Brace the machine as it fires',description:'Hold the unstable frame in place during the test.',stat:'STR',dc:12,success:{story:'The machine cracks open and deposits a sealed reward at Iven’s feet. They insist you earned it.',relic:true,xp:16},failure:{story:'The unbalanced frame tilts and slams into the ground. Iven frees your hand from the shattered assembly.',hp:-5}},
        {label:'Leave Iven to test in safety',description:'Do not risk becoming part of their experiment.',effect:{story:'You wish Iven luck; a handwritten arrow on their notebook points to the next stair.'}}
      ]
    },
    {
      id:'beast-shelter',minFloor:1,maxFloor:36,legacyMinFloor:1,legacyMaxFloor:15,title:'The Cracked Menagerie',art:'art/crypts.webp',
      story:'The Spire’s twisting geometry has left a stable beneath a low arch. A steadfast hound waits beside a broken gate, patiently watching a silver lynx balance along a ledge. Frayed ropes and an abandoned feed bag suggest someone once cared for them.',
      options:[
        {label:'Free the hound’s tangled tether',description:'Carefully unwind the rope without startling it.',stat:'DEX',dc:11,success:{story:'The hound leans against your leg in gratitude, then chooses to follow you.',pet:'hound',xp:10},failure:{story:'The hound backs away as the knot tightens. You loosen the rope, then leave it free to choose its own path.'}},
        {label:'Win the lynx’s confidence',description:'Approach calmly and read its wary posture.',stat:'WIS',dc:14,success:{story:'The lynx drops from its ledge and presses its forehead into your glove. It elects to travel with you.',pet:'lynx',xp:15},failure:{story:'The lynx retreats to its ledge. You respect the distance and leave it alone.'}},
        {label:'Leave the gate open',description:'Give the creatures a chance to escape without joining you.',effect:{story:'You unlatch the gate and continue, letting the pair decide whether to follow your tracks.'}}
      ]
    },
    {
      id:'choir-shards',minFloor:1,maxFloor:22,legacyMinFloor:1,legacyMaxFloor:9,title:'The Choir of Shards',art:'art/sanctuary.webp',
      story:'Dozens of fractured bells hang above a congregation of empty chairs. Each bell rings a different note when you pass beneath it. The sound gathers around a basin holding a small offering of tarnished coins. An inscription promises a gift to those who can bring the notes into harmony.',
      options:[
        {label:'Sing or speak a counter-melody',description:'Answer the choir with a voice strong enough to align the pitches.',stat:'CHA',dc:13,success:{story:'The ringing resolves into a single peaceful chord. A small cache of offerings and calm remains for you.',gold:9,resolve:3,xp:15},failure:{story:'The bells splinter into a dissonant roar. You cover your ears and stumble out of the sanctuary.',resolve:-3}},
        {label:'Find the master bell',description:'Use your understanding of the mechanism to quiet each shard.',stat:'INT',dc:12,success:{story:'You identify the central bell and stop its vibration. The others follow, revealing a hidden offering.',gold:12,potions:1,xp:12},failure:{story:'The wrong bell rings and several fragments fall across the altar, scattering the offering.',hp:-3}},
        {label:'Climb in silence',description:'Walk beneath the bells without joining the choir.',effect:{story:'Muted notes ripple behind you but you pass safely into the next stairwell.'}}
      ]
    },
    {
      id:'gilded-cache',minFloor:1,maxFloor:22,legacyMinFloor:1,legacyMaxFloor:9,title:'The Gilded Decoy',art:'art/treasure.webp',
      story:'A glittering coffer rests on a pedestal of plain stone. Under its rim, you notice a series of pinholes and a thin trail of wax. A second, ordinary chest lies beneath the pedestal, half concealed by fallen masonry. One may be worth opening; the room seems designed to punish haste.',
      options:[
        {label:'Inspect the gilded coffer for a mechanism',description:'Determine what the wax and pinholes are hiding.',stat:'INT',dc:13,success:{story:'You release a hidden spring before opening the lid. A fine relic is concealed in a false bottom.',relic:true,xp:18},failure:{story:'A flash of bitter smoke escapes the lid. The coffer is empty and your head begins to swim.',resolve:-1,corruption:4}},
        {label:'Lift the fallen masonry',description:'Reach the unadorned chest without disturbing the pedestal.',stat:'STR',dc:12,success:{story:'The masonry shifts and the ordinary chest opens freely. A set of coins and draughts has been overlooked for years.',gold:13,potions:1,xp:12},failure:{story:'The slab slips before you can brace it. You retreat with a bruised shoulder and no treasure.',hp:-4}},
        {label:'Take neither chest',description:'Keep your supplies and avoid a possible trap.',effect:{story:'You leave the deception behind and look for a more trustworthy opportunity.'}}
      ]
    },
    {
      id:'shattered-orrery',minFloor:16,maxFloor:22,legacyMinFloor:7,legacyMaxFloor:9,title:'The Shattered Orrery',art:'art/event-shattered-orrery.webp',
      story:'A vast orrery strains against its broken gears. Small suns flare and fade in the engine’s empty sockets. As the celestial rings jerk and turn, a shard of solid starlight falls into a rotating aperture. You can attempt to retrieve it before the next cycle—or steady the whole mechanism.',
      options:[
        {label:'Reconstruct the orbit',description:'Read the trajectory and recover an artifact from the machine.',stat:'INT',dc:15,success:{story:'The gears mesh. A trapped star cools into the fragments of an astrolabe, and the machine resumes its steady revolution.',relic:'shattered-astrolabe',xp:25},failure:{story:'Orbit reverses. The rings shear across your hand and send a burst of cold starlight into the chamber.',hp:-7,corruption:5}},
        {label:'Catch the falling star',description:'Take the valuable crystal without touching the moving gears.',stat:'DEX',dc:14,success:{story:'You pluck the crystal out of the aperture and find an unclaimed hoard of gilded maintenance tokens.',gold:21,xp:18},failure:{story:'The crystal slips between your fingers and the backlash rattles your bones.',hp:-6,resolve:-1}},
        {label:'Let the orrery turn',description:'Leave the unstable engine to its work.',effect:{story:'You step out of the turning rings. The machine keeps its own strange time.'}}
      ]
    },
    {
      id:'midnight-courier',minFloor:16,maxFloor:35,legacyMinFloor:7,legacyMaxFloor:14,title:'The Midnight Courier',art:'art/event-midnight-courier.webp',
      story:'A courier waits beside a sealed coffer, surrounded by carefully sorted letters from expeditions that never returned. The messenger is badly exhausted. They can deliver one final package if you help them; they also have goods to barter and a sealed note that nobody has dared open.',
      options:[
        {label:'Trade 15 gold for medicine and a map',description:'Spend 15 gold to gain 2 healing draughts, recover 2 resolve, and gain experience.',effect:{story:'The courier unfolds a clean map and passes you a bundle of restorative supplies.',gold:-15,potions:2,resolve:2,xp:14}},
        {label:'Convince the courier to entrust you with the sealed note',description:'A persuasive promise might uncover a hidden reward.',stat:'CHA',dc:14,success:{story:'The courier presses the note into your palm; a coded seal opens a cache in the coffer.',relic:true,gold:5,xp:24},failure:{story:'They refuse to part with the letters, and the burden of their unanswered promises gnaws at you.',resolve:-2}},
        {label:'Give the courier a healing draught',description:'Offer 1 draught to ease their exhaustion, earning a location and some gold.',effect:{story:'You share your medicine. With renewed breath, the courier gives you their last purse and a safer route onward.',potions:-1,gold:12,xp:16}},
        {label:'Continue past the courier',description:'Keep your supplies and leave the letters sealed.',effect:{story:'The courier nods without resentment and returns to their sorting.'}}
      ]
    },
    {
      id:'waking-constellation',minFloor:16,maxFloor:22,legacyMinFloor:7,legacyMaxFloor:9,title:'The Waking Constellation',art:'art/event-waking-constellation.webp',
      story:'Beyond a broken lens, twelve luminous points hang against a wall of black stone. Their paths form the outline of a creature with too many eyes. The pattern shifts in time with your thoughts. As you watch, one point descends to a carved basin and begins to take physical form.',
      options:[
        {label:'Read the constellation’s message',description:'Risk your resolve to uncover the forgotten spell encoded in the stars.',stat:'WIS',dc:15,success:{story:'You focus on the basin, ignoring the phantom eyes. A luminous artifact rises from the basin.',relic:true,resolve:3,xp:24},failure:{story:'The star pattern burns itself into your memory.',resolve:-4,corruption:6}},
        {label:'Stand in the falling starlight',description:'Endure its force to recover energy and gather supplies.',stat:'CON',dc:14,success:{story:'Your body adjusts to the light and the basin overflows with shimmering, restorative fluid.',hp:12,potions:1,corruption:-4,xp:18},failure:{story:'Cold starlight turns your blood sluggish and drives you away.',hp:-8,resolve:-1}},
        {label:'Turn away from the constellation',description:'Do not risk the strange sight.',effect:{story:'You climb through the stone passage before the star points can align again.'}}
      ]
    },
    {
      id:'pale-seed',minFloor:25,maxFloor:35,legacyMinFloor:11,legacyMaxFloor:14,title:'The Pale Seed',art:'art/event-pale-seed.webp',
      story:'In a garden of petrified roses, an enormous ivory seed unfolds like a sleeping heart. Its brambles retreat when offered warmth. You sense the tower’s corruption pooling in the soil; carefully chosen hands might restore the garden, but power can also be harvested more selfishly.',
      options:[
        {label:'Care for the roots and break their curse',description:'Coax life from barren earth to reduce corruption and gain health.',stat:'WIS',dc:15,success:{story:'White petals open and the air softens. You breathe freely as the roots carry away the Spire’s stain.',hp:12,corruption:-12,resolve:3,xp:24},failure:{story:'The roots refuse your touch, leaving a cold mark in your palm.',corruption:5,resolve:-2}},
        {label:'Cut free the flowering circlet',description:'Carefully cut the artifact without suffering the barbs.',stat:'DEX',dc:16,success:{story:'The stem releases, revealing a crown of pale thorn and living violet flower.',relic:'pale-thorn-circlet',xp:26},failure:{story:'The brambles turn in on themselves, catching your sleeve and cutting deep.',hp:-9,corruption:3}},
        {label:'Leave the garden undisturbed',description:'Respect the fragile life and proceed.',effect:{story:'The petals fold behind you, as if grateful for your restraint.'}}
      ]
    },
    {
      id:'saint-glass',minFloor:25,maxFloor:35,legacyMinFloor:11,legacyMaxFloor:14,title:'The Saint of Hollow Glass',art:'art/event-saint-glass.webp',
      story:'A saint’s statue stands in an alabaster nave, made entirely of fractured glass. Each fragment contains a tiny scene of a climber’s pain. At its feet, an empty lantern waits to be kindled. A quiet inscription reads: "Light is a debt owed to the living."',
      options:[
        {label:'Speak a sincere prayer over the lantern',description:'Let your own conviction kindle the shrine.',stat:'CHA',dc:16,success:{story:'The statue glows. A blue fire ignites inside the lantern, warming your hands without burning them.',relic:'saint-lantern',resolve:3,xp:26},failure:{story:'Your voice mirrors back in dozens of different tones. Their grief weighs on your mind.',resolve:-4,corruption:4}},
        {label:'Leave 12 gold as an offering',description:'Spend 12 gold to restore 15 HP, 3 resolve and cleanse 6 corruption.',effect:{story:'You set the coins beneath the saint. Warmth slowly returns to your body, and the glass fragments fall silent.',gold:-12,hp:15,resolve:3,corruption:-6}},
        {label:'Continue through the silent nave',description:'Do not disturb the shrine.',effect:{story:'You bow your head and leave the empty lantern to await another traveler.'}}
      ]
    },
    {
      id:'unseen-duel',minFloor:25,maxFloor:35,legacyMinFloor:11,legacyMaxFloor:14,title:'The Unseen Duel',art:'art/event-unseen-duel.webp',
      story:'Two ghostly blades hang crossed above a dueling circle. The crowd lives only in the mirrors; from behind one reflection, your own double silently challenges you. A silver mask lies at the circle’s edge. The challenge requires neither blood nor death, only a demonstration of skill.',
      options:[
        {label:'Disarm your reflection',description:'Match the ghost’s attacks and claim its mask.',stat:'STR',dc:16,success:{story:'Your reflection bows as its blade falls apart. The silver mask becomes real in your hands.',relic:'mirror-mask',xp:28},failure:{story:'The ghost’s blade passes through your body in a flash of painful white light.',hp:-9,resolve:-2}},
        {label:'Read the feint in its stance',description:'Decode the mirror’s illusion to collect a duelist’s prize.',stat:'INT',dc:15,success:{story:'The reflection dissolves when you anticipate its false strike, leaving its forgotten laurels and purse.',gold:24,xp:23},failure:{story:'The empty crowd applauds as false blades whirl toward you.',resolve:-3,corruption:3}},
        {label:'Decline the duel',description:'You need not prove anything to a reflection.',effect:{story:'Your double watches silently as you take the side door.'}}
      ]
    },
    {
      id:'bridge-cinders',minFloor:25,maxFloor:35,legacyMinFloor:11,legacyMaxFloor:14,title:'The Bridge of Cinders',art:'art/event-bridge-cinders.webp',
      story:'The narrow causeway runs above a lake of liquid embers. A broken chain supports a chest suspended below the midpoint. You can lower yourself along the chain, cross on the remaining stones, or find a winding road around the abyss.',
      options:[
        {label:'Lower the chest with the chain',description:'Recover the old tribute without losing your footing.',stat:'STR',dc:16,success:{story:'You drag the heavy chest onto the causeway. The Sovereign’s abandoned tribute contains gold and a rare artifact.',gold:20,relic:true,xp:25},failure:{story:'The chain snaps and scorches your hands before it falls into the molten depths.',hp:-10,corruption:4}},
        {label:'Endure the heat and cross the stones',description:'Reach a cache of emergency rations on the opposite bank.',stat:'CON',dc:15,success:{story:'You reach an old guard post and discover two abandoned healing draughts, plus enough water to steady your breath.',potions:2,resolve:2,xp:21},failure:{story:'Hot ash scorches your face, and you stumble down the last broken steps.',hp:-8,resolve:-1}},
        {label:'Take the winding bypass',description:'Avoid the suspended tribute.',effect:{story:'The longer but stable road leads you to another gate.'}}
      ]
    },
    {
      id:'last-hearth',minFloor:25,maxFloor:35,legacyMinFloor:11,legacyMaxFloor:14,title:'The Last Hearth',art:'art/event-last-hearth.webp',
      story:'A single flame burns in a vast dark chamber. An exhausted traveler stares into it, clutching a scrap of parchment. The fire is sheltered from the Spire’s power; even here, its fuel is running out. The traveler offers to share what little warmth remains.',
      options:[
        {label:'Rest beside the traveler',description:'Give up a moment of momentum to recover 10 HP and 3 resolve, cleansing 5 corruption.',effect:{story:'You sit in companionable silence. The small warmth revives your spirit, and you stand ready for the climb.',hp:10,resolve:3,corruption:-5}},
        {label:'Offer one draught and ask what lies ahead',description:'Spend 1 healing draught. Gain experience and 15 gold for your kindness.',effect:{story:'The traveler drinks gratefully and gives you their old emergency purse and notes about the upper gate.',potions:-1,gold:15,xp:20}},
        {label:'Lift the traveler’s spirits',description:'Encourage them to share their knowledge and a trusted artifact.',stat:'CHA',dc:14,success:{story:'The traveler smiles for the first time. They press an old artifact into your hand: "Make it count."',relic:true,xp:22},failure:{story:'The traveler shakes their head; the silence returns, but you leave unharmed.',resolve:-1}},
        {label:'Let the traveler rest alone',description:'Leave them the shelter and fuel.',effect:{story:'You carry the memory of the tiny light with you into the darkness.'}}
      ]
    },
    {
      id:'crown-echo',minFloor:28,maxFloor:35,legacyMinFloor:12,legacyMaxFloor:14,title:'The Crown’s Echo',art:'art/event-crown-echo.webp',
      story:'A tarnished little throne stands inside a ring of cracked mirrors. From somewhere behind it, a voice asks whether you climb to free the Spire or to claim it. A jewel of deep midnight blue floats above its seat. Every reflection shows the shadow of someone who once made the same choice.',
      options:[
        {label:'Reject the false crown',description:'Hold onto your own purpose, driving back the tower’s corruption.',stat:'WIS',dc:16,success:{story:'The mirrors shatter quietly. The voice vanishes, and the remaining stars seem a little brighter.',corruption:-16,resolve:5,xp:26},failure:{story:'The voice finds a doubt you did not know you carried. It follows you out of the chamber.',corruption:8,resolve:-3}},
        {label:'Seize the midnight jewel',description:'Claim the Midnight Sapphire in exchange for 14 corruption.',effect:{story:'The throne’s shadow surges into you as you seize the jewel. Its power is real, but the Spire remembers the bargain.',relic:'midnight-sapphire',corruption:14,xp:15}},
        {label:'Refuse the bargain entirely',description:'Take neither the jewel nor the voice’s offer.',effect:{story:'You step away from the mirrors before the crown can ask another question.'}}
      ]
    }
  ]
};
