/* The Ashen Spire v0.7 — relics, equipment, pets and companions.
 * Definitions are data only. Expanded offers are restricted to fresh
 * sixty-floor campaigns, so an imported climb retains its original pools.
 */
(() => {
  'use strict';
  const C=globalThis.SPIRE_CONTENT;
  const relic=(id,name,desc,rarity,effect,value,minFloor,extra={})=>({id,name,desc,rarity,effect,value,minFloor,expandedOnly:true,art:'art/items/v7-'+id+'.webp',...extra});
  const weapon=(id,name,desc,cls,minFloor,price,attack,damage,extra={})=>({id,name,desc,classOnly:cls,slot:'weapon',minFloor,price,attack,damage,rarity:minFloor>=49?'Legendary':'Rare',expandedOnly:true,art:'art/items/v7-'+id+'.webp',...extra});
  const armor=(id,name,desc,cls,minFloor,price,ac,extra={})=>({id,name,desc,classOnly:cls,slot:'armor',minFloor,price,ac,rarity:minFloor>=49?'Legendary':'Rare',expandedOnly:true,art:'art/items/v7-'+id+'.webp',...extra});
  const ally=(id,name,desc,hp,damage,ac,minFloor)=>({id,name,desc,hp,damage,ac,minFloor,expandedOnly:true,art:'art/ally-v7-'+id+'.webp'});
  const insert=(target,list)=>{for(const {id,...value} of list){if(target[id])throw new Error('Duplicate expansion content id: '+id);target[id]=value}};
  insert(C.relics,[
    // Discoveries for every build, across all five acts.
    relic('scarlet-obol','Scarlet Obol','A thumb-worn coin from the first pilgrim’s purse. Deal +1 damage with each successful player strike.','Common','bonusDamage',1,4),
    relic('warding-knot','Warding Knot','An unbroken promise woven into brass. Guard grants +1 additional armor class.','Common','bonusGuard',1,5),
    relic('prism-pupil','Prism Pupil','The crystal eye catches hidden seams and false shadows. Gain +1 on non-combat ability checks.','Uncommon','bonusCheck',1,8,{unlockFloor:24}),
    relic('gilded-scrip','Gilded Scrip','A fragment of a forgotten trade charter. Earn 2 additional gold after every combat victory.','Common','goldVictory',2,8),
    relic('ratchet-hourglass','Ratchet Hourglass','The trapped blue sands quicken conjured weapons. Summons deal +2 damage on every successful attack.','Uncommon','summonDamage',2,13),
    relic('black-garnet','Black Garnet','A shard of red light that responds to a perfect strike. Player critical hits deal +4 extra damage.','Rare','critDamage',4,15),
    relic('menders-bell','Mender’s Bell','Its gentle silver note restores the party. After a combat victory, heal each recruited ally and active pet by 2 HP.','Rare','healAlliesVictory',2,18,{unlockFloor:48}),
    relic('dawn-incense','Dawn Incense','A wisp of incense trails behind the bearer. Remove 2 corruption after every combat victory.','Rare','cleanseVictory',2,21,{unlockFloor:60}),
    relic('captains-pennant','Captain’s Pennant','An old banner reminds the party to strike together. Recruited companions (not pets or summons) deal +2 damage per hit.','Rare','companionDamage',2,19),
    relic('sunken-heart','Sunken Heart','A shell of living coral surrounds a still-beating jewel. Gain 14 maximum HP and restore 14 on acquisition.','Legendary','maxHP',14,37),
    relic('pearl-of-breath','Pearl of Breath','A breath of still ocean air caught inside a pearl. Restore 3 resolve after every combat victory.','Rare','resolveVictory',3,37),
    relic('brine-compass','Brine Compass','Its needle points to solid footing even underwater. Gain +3 on non-combat ability checks.','Rare','bonusCheck',3,39),
    relic('deep-sea-horn','Deep-Sea Horn','Its impossible note strengthens summoned creatures. Summons deal +4 damage per successful attack.','Legendary','summonDamage',4,40),
    relic('leviathan-scale','Leviathan Scale','A slab of an ancient sea creature’s armor. Guard grants +4 additional armor class.','Legendary','bonusGuard',4,42),
    relic('void-eye','Void Eye','An eye from the starless dark sees the one fatal opening. Player critical hits deal +7 extra damage.','Legendary','critDamage',7,49),
    relic('mourning-star','Mourning Star','The jewel burns with the cold light of a fallen god. Deal +6 damage on successful player strikes, but gain 3 corruption after combat victories (the curse penalty does not stack).','Cursed','cursePower',6,52),
    // Eight new class-exclusive relics encourage different late-game builds.
    relic('forgebrand','Forgebrand','Fighter only. The hammer-stamp marks an unyielding warrior. Shield Break deals +8 extra damage.','Rare','classPower',8,37,{classOnly:'Fighter'}),
    relic('falconers-jade','Falconer’s Jade','Ranger only. A jade bird carved with a hunter’s vow. Your pet deals +5 damage on each successful attack.','Legendary','petDamage',5,39,{classOnly:'Ranger'}),
    relic('silent-spur','Silent Spur','Rogue only. A silver spur once worn by a phantom assassin. Player critical hits deal +6 extra damage.','Rare','critDamage',6,37,{classOnly:'Rogue'}),
    relic('pilgrims-lamp','Pilgrim’s Lamp','Cleric only. An oil lamp from an abandoned roadside chapel. Remove 5 corruption after every combat victory.','Legendary','cleanseVictory',5,40,{classOnly:'Cleric'}),
    relic('quicksilver-orb','Quicksilver Orb','Wizard only. Living metal responds to the slightest spell. Summons deal +5 damage on every successful attack.','Legendary','summonDamage',5,40,{classOnly:'Wizard'}),
    relic('pact-medallion','Pact Medallion','Warlock only. A seal carrying the weight of an ancient pact. Black Sun deals +9 extra damage.','Legendary','classPower',9,40,{classOnly:'Warlock'}),
    relic('sun-oath','Sun Oath','Paladin only. A bright seal that keeps its oath even beyond the sun. Recover 7 HP after every combat victory.','Rare','healVictory',7,37,{classOnly:'Paladin'}),
    relic('chorus-baton','Chorus Baton','Bard only. Every conductor’s note brings the party into perfect time. Recruited companions (not pets or summons) deal +4 damage per hit.','Legendary','companionDamage',4,40,{classOnly:'Bard'})
  ]);
  insert(C.equipment,[
    // Act IV weapons complement the five-act boss scaling.
    weapon('tidal-cleaver','Tidal Cleaver','Fighter only. A heavy sea-forged axe. +4 attack, +5 damage, and +4 Shield Break damage.','Fighter',37,48,4,5,{classPower:4}),
    weapon('gullstring-bow','Gullstring Longbow','Ranger only. Pearlwood bends without breaking. +4 attack, +5 damage, and +4 Pinning Shot damage.','Ranger',37,48,4,5,{classPower:4}),
    weapon('razor-tide','Razor Tide','Rogue only. Twin knives that leave silver arcs in brine. +4 attack, +6 damage, and +4 Veiled Strike damage.','Rogue',37,52,4,6,{classPower:4}),
    weapon('votive-trident','Votive Trident','Cleric only. A sacred three-pronged staff. +4 attack, +4 damage, +5 Votive Flame damage and one additional primary ability use per encounter.','Cleric',38,54,4,4,{classPower:5,classUses:1}),
    weapon('abyssal-scepter','Abyssal Scepter','Wizard only. Its glass gem holds a spark stolen from the deep. +4 attack, +5 damage and +6 primary spell damage.','Wizard',39,55,4,5,{classPower:6}),
    weapon('blackwake-blade','Blackwake Blade','Warlock only. A blade black as the sea after dusk. +4 attack, +6 damage and +6 primary spell damage.','Warlock',39,55,4,6,{classPower:6}),
    weapon('dawntide-greatsword','Dawntide Greatsword','Paladin only. Dawn light runs down its ridged edge. +4 attack, +6 damage, +4 Oathfire damage and one additional primary ability use per encounter.','Paladin',38,55,4,6,{classPower:4,classUses:1}),
    weapon('choir-rapier','Choir Rapier','Bard only. Tiny bells sing in harmony with the blade. +4 attack, +5 damage and +5 Resonant Verse damage.','Bard',37,52,4,5,{classPower:5}),
    // Act V armor is a separate endgame opportunity for each class.
    armor('drowned-bastion','Drowned Bastion','Fighter only. Massive plate tempered under crushing tides. +6 armor class and one additional primary class ability use per encounter.','Fighter',49,64,6,{classUses:1}),
    armor('nacre-stalker','Nacre Stalker','Ranger only. Iridescent scales hide a hunter’s outline. +5 armor class and one additional primary class ability use per encounter.','Ranger',49,61,5,{classUses:1}),
    armor('shadowfin-mail','Shadowfin Mail','Rogue only. Silent leather woven with midnight scales. +5 armor class; secondary technique costs 1 less resolve (minimum 1).','Rogue',49,61,5,{tacticCost:-1}),
    armor('tide-saint-vestments','Tide Saint Vestments','Cleric only. Pearl thread protects the wearer. +5 armor class and one additional primary class ability use per encounter.','Cleric',49,61,5,{classUses:1}),
    armor('starless-silk','Starless Silk','Wizard only. Dark cloth shifts with its mage’s thoughts. +5 armor class and two additional primary class ability uses per encounter.','Wizard',50,65,5,{classUses:2}),
    armor('crownless-mantle','Crownless Mantle','Warlock only. A cloak that whispers of power without a throne. +5 armor class; secondary technique costs 1 less resolve (minimum 1).','Warlock',50,65,5,{tacticCost:-1}),
    armor('lighthouse-plate','Lighthouse Plate','Paladin only. Golden steel plated with guardian pearls. +6 armor class and one additional primary class ability use per encounter.','Paladin',49,64,6,{classUses:1}),
    armor('echo-thread-coat','Echo Thread Coat','Bard only. Brass fastenings ring at the right moment. +5 armor class and one additional primary class ability use per encounter.','Bard',49,61,5,{classUses:1})
  ]);
  // v0.9 — Elite armaments and relics. Sidegrades make build choices
  // meaningful even when a run already has a well-enhanced favorite weapon.
  // The elitePreferred flag weights hard encounters without forbidding shops.
  const eliteWeapon=(id,name,desc,cls,minFloor,price,attack,damage,rarity,extra={})=>weapon(id,name,desc,cls,minFloor,price,attack,damage,{v9:true,elitePreferred:true,rarity,art:'art/items/v9-'+id+'.webp',...extra});
  const eliteArmor=(id,name,desc,cls,minFloor,price,ac,rarity,extra={})=>armor(id,name,desc,cls,minFloor,price,ac,{v9:true,elitePreferred:true,rarity,art:'art/items/v9-'+id+'.webp',...extra});
  const eliteRelic=(id,name,desc,rarity,effect,value,minFloor)=>relic(id,name,desc,rarity,effect,value,minFloor,{v9:true,elitePreferred:true,art:'art/items/v9-'+id+'.webp'});
  insert(C.equipment,[
    // Early weapons: comparable to the first class rewards, but favor
    // different priorities (precision, class use economy, or raw force).
    eliteWeapon('cinderhook-hammer','Cinderhook Hammer','Fighter only. A hook forged to wrench open stubborn armor. +1 attack, +3 damage and +3 Shield Break damage.','Fighter',5,27,1,3,'Rare',{classPower:3}),
    eliteWeapon('briarthorn-shortbow','Briarthorn Shortbow','Ranger only. Its moss-green limbs bend without a sound. +2 attack, +3 damage and +1 primary ability use per encounter.','Ranger',5,28,2,3,'Rare',{classUses:1}),
    eliteWeapon('needlefang-dagger','Needlefang Dagger','Rogue only. A needle-thin blade designed to slip through armor. +2 attack, +3 damage; secondary technique costs 1 less resolve (minimum 1).','Rogue',6,29,2,3,'Rare',{tacticCost:-1}),
    eliteWeapon('reliquary-mace','Reliquary Mace','Cleric only. A bronze mace set with a treasured votive charm. +1 attack, +4 damage and +3 Votive Flame damage.','Cleric',6,28,1,4,'Rare',{classPower:3}),
    eliteWeapon('aeon-rod','Aeon Rod','Wizard only. The crystal at its tip contains a tiny, unmoving star. +2 attack, +2 damage and +1 primary ability use per encounter.','Wizard',5,28,2,2,'Rare',{classUses:1}),
    eliteWeapon('hexglass-dagger','Hexglass Dagger','Warlock only. A dagger chipped from the glass of a broken pact. +3 attack, +2 damage; secondary technique costs 1 less resolve (minimum 1).','Warlock',6,29,3,2,'Rare',{tacticCost:-1}),
    eliteWeapon('emberward-falchion','Emberward Falchion','Paladin only. A golden blade with a guard shaped like a flame. +1 attack, +4 damage and +3 Oathfire damage.','Paladin',6,29,1,4,'Rare',{classPower:3}),
    eliteWeapon('moonstrung-lute','Moonstrung Lute','Bard only. Silver strings turn a quiet melody into a weapon. +2 attack, +2 damage and +1 primary ability use per encounter.','Bard',5,28,2,2,'Rare',{classUses:1}),

    // Later weapons favor different combinations, not a single best-in-slot
    // staircase. A personally enhanced earlier blade may still be stronger.
    eliteWeapon('crownrender-axe','Crownrender Axe','Fighter only. A double-headed axe once raised against an immortal king. +3 attack, +5 damage, +5 Shield Break damage and +1 primary ability use per encounter.','Fighter',31,56,3,5,'Legendary',{classPower:5,classUses:1}),
    eliteWeapon('galeheart-longbow','Galeheart Longbow','Ranger only. White-feathered limbs channel a trapped storm. +5 attack, +4 damage; secondary technique costs 1 less resolve (minimum 1).','Ranger',33,58,5,4,'Legendary',{tacticCost:-1}),
    eliteWeapon('nightglass-sickles','Nightglass Sickles','Rogue only. Twin curves of midnight glass gleam at a victim’s blind spot. +3 attack, +6 damage and +6 Veiled Strike damage.','Rogue',33,59,3,6,'Legendary',{classPower:6}),
    eliteWeapon('dawnspike-mace','Dawnspike Mace','Cleric only. Its sunburst head rings with a note of absolution. +4 attack, +5 damage; secondary technique costs 1 less resolve (minimum 1).','Cleric',32,57,4,5,'Legendary',{tacticCost:-1}),
    eliteWeapon('orrery-scepter','Orrery Scepter','Wizard only. Brass celestial rings orbit its luminous jewel. +3 attack, +4 damage, +4 Glassbolt damage and +1 primary ability use per encounter.','Wizard',33,58,3,4,'Legendary',{classPower:4,classUses:1}),
    eliteWeapon('soulcinder-spear','Soulcinder Spear','Warlock only. Its tip burns with promises that cannot be broken. +4 attack, +5 damage; secondary technique costs 1 less resolve (minimum 1).','Warlock',34,59,4,5,'Legendary',{tacticCost:-1}),
    eliteWeapon('auroral-greatblade','Auroral Greatblade','Paladin only. Gold and blue arcs of light flow along its edge. +3 attack, +6 damage and +6 Oathfire damage.','Paladin',32,58,3,6,'Legendary',{classPower:6}),
    eliteWeapon('choirstring-viol','Choirstring Viol','Bard only. This crimson instrument remembers the final song of a vanquished choir. +4 attack, +4 damage, +4 Resonant Verse damage and +1 primary ability use per encounter.','Bard',33,58,4,4,'Legendary',{classPower:4,classUses:1}),

    // Mid-ascent armor gives every class a second identity slot before Act IV.
    eliteArmor('brass-sentinel-plate','Brass Sentinel Plate','Fighter only. Brass pauldrons conceal the mechanism of an old guardian. +3 armor class and +4 Shield Break damage.','Fighter',15,37,3,'Rare',{classPower:4}),
    eliteArmor('windrunner-leathers','Windrunner Leathers','Ranger only. A forest-green jacket too light to slow a pursuit. +3 armor class; secondary technique costs 1 less resolve (minimum 1).','Ranger',14,36,3,'Rare',{tacticCost:-1}),
    eliteArmor('duskweave-cloak','Duskweave Cloak','Rogue only. Its blood-red lining disappears beneath midnight folds. +3 armor class and +1 primary ability use per encounter.','Rogue',14,36,3,'Rare',{classUses:1}),
    eliteArmor('incenseweave-robes','Incenseweave Robes','Cleric only. The threads carry a faint trace of temple incense. +3 armor class and +1 primary ability use per encounter.','Cleric',14,36,3,'Rare',{classUses:1}),
    eliteArmor('prism-mantle','Prism Mantle','Wizard only. Light bends around the crystalline shoulders. +3 armor class; secondary technique costs 1 less resolve (minimum 1).','Wizard',14,36,3,'Rare',{tacticCost:-1}),
    eliteArmor('runeweave-shroud','Runeweave Shroud','Warlock only. Violet threads spell out an ancient bargain. +3 armor class and +1 primary ability use per encounter.','Warlock',15,37,3,'Rare',{classUses:1}),
    eliteArmor('dawnsteel-mail','Dawnsteel Mail','Paladin only. A golden tunic bearing the last light of day. +4 armor class and +3 Oathfire damage.','Paladin',16,39,4,'Rare',{classPower:3}),
    eliteArmor('silverthread-brigandine','Silverthread Brigandine','Bard only. Filigree embroidery hides a surprisingly resilient coat. +3 armor class; secondary technique costs 1 less resolve (minimum 1).','Bard',14,36,3,'Rare',{tacticCost:-1})
  ]);
  insert(C.relics,[
    eliteRelic('ash-forged-whetstone','Ash-forged Whetstone','An ember-red sharpening stone that never cools. Deal +2 damage on successful player strikes.','Rare','bonusDamage',2,9),
    eliteRelic('keepers-balance','Keeper’s Balance','A merchant’s miniature balance still holds its last measure of gold. Earn 4 additional gold after every combat victory.','Rare','goldVictory',4,10),
    eliteRelic('sapphire-ward','Sapphire Ward','A cobalt sigil anchors the bearer’s stance. Guard grants +2 additional armor class.','Rare','bonusGuard',2,12),
    eliteRelic('bloodstar-prism','Bloodstar Prism','A crimson crystal catches the moment of a decisive blow. Player critical hits deal +3 extra damage.','Rare','critDamage',3,13),
    eliteRelic('moonmilk-vial','Moonmilk Vial','A drop of opalescent liquid glows in a bronze cradle. Recover 3 HP after every combat victory.','Rare','healVictory',3,15),
    eliteRelic('astral-quill','Astral Quill','A luminous feather writes warnings before a trap is sprung. Gain +2 on non-combat ability checks.','Rare','bonusCheck',2,17),
    eliteRelic('echo-pearl','Echo Pearl','A pearl whispers the cadence of a forgotten respite. Restore 2 resolve after every combat victory.','Rare','resolveVictory',2,21),
    eliteRelic('stitched-familiar','Stitched Familiar','A tiny companion-shaped charm shares power with creatures pulled from beyond. Summons deal +3 damage on every successful attack.','Legendary','summonDamage',3,26)
  ]);
  insert(C.pets,[
    ally('glass-moth','Prism Moth','A crystalline moth that refracts torchlight into slicing rays. Its excellent armor makes it a nimble companion, though it is fragile when struck.',12,5,16,8),
    ally('ember-ferret','Ember Ferret','Quick and inquisitive, this ember-red ferret darts through broken armor and returns to its keeper’s boot. A balanced pet with decent staying power.',16,5,14,15),
    ally('tide-crab','Nacre Crab','Pearlescent claws snap shut with the force of a smith’s tongs. Its thick shell makes it a hardy late-act tank.',27,5,14,37),
    ally('lantern-eel','Lantern Eel','A pale eel swims through empty air, its lure illuminating the next strike. A powerful damage-dealer with a delicate body.',19,8,15,40),
    ally('void-jackal','Void Jackal','A silent black jackal follows starlight through the endless night. Hard to hit and formidable at the summit.',24,9,16,49)
  ]);
  insert(C.companions,[
    ally('ysra-vell','Ysra Vell','A scarred duelist who lost her house-name and found her freedom. Fights with measured precision, trading some durability for heavy strikes.',20,7,15,8),
    ally('merek','Brother Merek','A taciturn warder who carries both a battered shield and a book of vows. His sturdy defense makes him a dependable front-line ally.',27,4,16,12),
    ally('tavia-moss','Tavia Moss','A root-witch who preserves seeds from abandoned gardens. She wields a living branch in steady attacks and weathers a surprising amount of punishment.',23,6,15,18),
    ally('nacre-kest','Nacre Kest','An abyssal diver whose bronze pressure suit remembers every escaped disaster. Durable and capable of fierce counterattacks.',30,8,15,37),
    ally('ori-ashscribe','Ori Ashscribe','The oracle records possible futures in a book of smoke. Their magic deals formidable damage, but their light armor is easily damaged.',22,11,14,40),
    ally('callen-writ','Ser Callen Writ','An exiled knight whose oath is to people rather than crowns. A veteran of the Starless Citadel with extraordinary armor and staying power.',34,9,17,49)
  ]);
})();
