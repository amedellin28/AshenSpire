/* Ashen Spire v0.7 — original inhabitants, training chambers and bargains.
   This data module is loaded after content.js and before the engine. */
(() => {
  'use strict';
  const C=globalThis.SPIRE_CONTENT;
  if(!C||C.events.some(e=>e.id==='v7-mara-latch')) return;
  // The event art is bespoke per encounter, not a generic room illustration.
  Object.assign(C.roomTypes,{
    library:{label:'Forbidden library',desc:'Trade coin or pass a mental check to study a lasting lesson, reclaim resolve or learn the tower’s secrets.',art:'art/event-v7-kestrel-catalogue.webp',risk:'Variable',rewardHint:'Study ability scores, restore resources or gain experience.'},
    alchemy:{label:'Alchemist’s atelier',desc:'Convert money, draughts or resolve into useful supplies and restorative remedies.',art:'art/event-v7-tallow-tonic.webp',risk:'Low to moderate',rewardHint:'Craft supplies, cleanse corruption, or purchase lasting improvements.'},
    trial:{label:'Ritual trial',desc:'A test of strength, agility or will offers a substantial reward. Declining is always possible.',art:'art/event-v7-iron-bell.webp',risk:'High',rewardHint:'Pass a difficult check for treasure or lasting growth; failure may wound you.'}
  });
  const choice=(label,description,effect,extra={})=>({label,description,effect,...extra});
  const check=(label,description,stat,dc,success,failure,extra={})=>({label,description,stat,dc,success,failure,...extra});
  const leave=(label,story)=>choice(label,'Leave safely without spending resources.',{story});
  const add=(id,roomKind,minFloor,maxFloor,title,npc,preview,story,options)=>{
    C.events.push({id:'v7-'+id,roomKind,minFloor,maxFloor,legacyMinFloor:null,expandedOnly:true,title,art:'art/event-v7-'+id+'.webp',...(npc?{npc:{name:npc[0],role:npc[1]}}:{}),preview,story,options});
  };
  // ACT I — THE BURIED BASTION
  add('mara-latch','camp',2,11,'Mara and the Locked Gate',['Mara Vell','Sister of the Latch'],
    'A traveling medic shelters stranded climbers. Her supplies are running out.',
    'At the foot of a leaning portcullis, Mara Vell has made a clinic from a broken shield and the torn hem of a banner. She tends a half-conscious courier, washing black dust from a wound. “Another climber? Let me see your hands. No one should go up there alone.” Her lantern is full, but her satchel is nearly empty.',
    [
      choice('Help Mara bind the wounded','Spend 1 draught. Recover 5 Resolve and remove 8 corruption; gain 20 XP.',{potions:-1,resolve:5,corruption:-8,xp:20,story:'Mara hands you a clean strip of cloth. Working beside her reminds you why you chose to climb.'}),
      choice('Pay for a field dressing','Spend 9 gold. Restore 28% maximum HP and heal each ally by 7 HP.',{gold:-9,hpPercent:28,healAllies:7,story:'Mara warms a needle over the lantern, dresses your wounds and examines the rest of the party.'}),
      check('Ask what happened beyond the gate','WIS check. Success: 15 gold, 3 Resolve and 15 XP. Failure: no loss.','WIS',12,{gold:15,resolve:3,xp:15,story:'Mara draws a route in the dust, then presses a discarded purse into your hand.'},{story:'“I only remember screaming,” she says, and returns to her patient.'}),
      leave('Wish the wounded well','Mara touches her fingertips to her brow as you take the stair.')
    ]);
  add('kestrel-catalogue','library',2,12,'Kestrel’s Catalogue',['Kestrel','The archivist beneath the gate'],
    'An eccentric librarian preserves the Spire’s survival manuals in a forgotten reading chamber.',
    'A figure wearing round brass goggles is arranging burnt field manuals by the shape of their scorch marks. Kestrel points to a stool beneath a green candle. “Knowledge should be weighed, like steel. The heavier the lesson, the less likely you are to die carrying it.” Three books remain legible.',
    [
      choice('Study the Fieldcraft Primer','Spend 16 gold to gain +1 Wisdom (maximum score 20) and 12 XP.',{gold:-16,statBoost:{stat:'WIS',amount:1},xp:12,story:'Kestrel drills you in the small, telltale sounds that precede a deathtrap. You never hear silence quite the same way.'}),
      check('Translate the damaged bestiary','INT check. Success: 24 XP and 12 gold. Failure: lose 2 Resolve.','INT',13,{xp:24,gold:12,story:'A marginal sketch reveals the location of a hidden coin cache; you memorize several useful anatomy notes.'},{resolve:-2,story:'The cramped script turns inside out, leaving a painful shimmer behind your eyes.'}),
      choice('Read the climbers’ letters','Recover 4 Resolve; remove 4 corruption.',{resolve:4,corruption:-4,story:'The letters are mundane, hopeful and human. For a moment you are simply a reader, not an intruder.'}),
      leave('Return the catalogue','Kestrel gives you a solemn nod.')
    ]);
  add('tallow-tonic','alchemy',2,12,'Tallow’s Traveling Tonic Shop',['Tallow Flint','Dwarven hedgewright'],
    'A practical alchemist converts battered supplies into reliable restorative medicines.',
    'An orange-bearded dwarf fans a brazier with a flour sack. Three copper tubes lead from one kettle into mismatched bottles. “First batch took the paint off my cart. Second batch cured my gout. This one’s civilized.” Tallow adjusts his goggles, waiting for a customer brave enough to trust his third batch.',
    [
      choice('Buy a batch of three draughts','Spend 22 gold. Gain 3 healing draughts.',{gold:-22,potions:3,story:'Tallow wraps three clear blue bottles in coarse straw. “Shake them only when you drink them.”'}),
      choice('Exchange a draught for cleansing salts','Spend 1 draught. Remove 16 corruption and recover 3 Resolve.',{potions:-1,corruption:-16,resolve:3,story:'The salts taste like thunderstorms. Your reflection in the copper kettle looks a little more like you.'}),
      check('Help stabilize the next batch','INT check. Success: 2 draughts and 16 XP. Failure: lose 5 HP.','INT',12,{potions:2,xp:16,story:'The cloudy mixture turns clear. Tallow laughs and insists you keep two bottles.'},{hp:-5,story:'A jet of hot solvent catches your hand. Tallow smothers the flame before it spreads.'}),
      leave('Decline the tonic','Tallow offers you a free sniff. You politely decline that, too.')
    ]);
  add('iron-bell','trial',3,11,'The Trial of the Iron Bell',null,
    'A chained bell offers a lasting physical blessing to anyone who can make it ring.',
    'An iron bell hangs over a dais covered in cracked finger marks. The rope has long since rotted. An inscription beneath it depicts the first guardian kneeling before the bell, long before the Spire turned against its inhabitants. The ancient trial cannot compel you to participate.',
    [
      check('Lift the clapper by brute strength','STR check. Success: +1 Strength (maximum 20), 26 XP. Failure: lose 9 HP.','STR',14,{statBoost:{stat:'STR',amount:1},xp:26,story:'Your shoulders burn as the clapper strikes. The bell’s note seems to settle in your bones.'},{hp:-9,story:'The clapper slips and throws you against the dais.'}),
      check('Redirect the counterweights','DEX check. Success: 21 gold and 1 draught. Failure: lose 6 HP and 2 Resolve.','DEX',13,{gold:21,potions:1,story:'By dancing between the shifting chains, you release the offering chute beneath the bell.'},{hp:-6,resolve:-2,story:'A loose weight nearly pins your boot. You twist free, shaken.'}),
      choice('Pay homage without ringing it','Spend 5 gold. Recover 4 Resolve and gain 12 XP.',{gold:-5,resolve:4,xp:12,story:'You leave a coin at the plinth. The ritual hums softly, content with your restraint.'}),
      leave('Keep your distance','The bell hangs perfectly still as you climb.')
    ]);
  add('iron-duelist','trial',8,15,'Ysra’s Practice Circle',['Ysra Vell','A wandering duelist'],
    'A veteran duelist offers a sparring contest, lessons, or a place beside her on the climb.',
    'A scarred half-orc in old chainmail is practicing against a straw-wrapped pillar. Ysra’s weapon is wooden, but every movement sends dust from the ceiling. “No blood duel. Three passes. You can fight, learn, or walk. I’m tired of teaching the dead.” She rolls a practice blade toward your boots.',
    [
      check('Challenge Ysra to three passes','DEX check. Success: recruit Ysra Vell and gain 28 XP. Failure: lose 7 HP. Requires a companion slot.','DEX',14,{companion:'ysra-vell',xp:28,story:'Ysra grins when your blade taps her wrist. “All right. I’ve been looking for someone worth following.” She shoulders her proper sword.'},{hp:-7,story:'She catches your ribs with the flat of her weapon. It hurts, but you learned something.'}),
      choice('Pay for footwork training','Spend 20 gold. Gain +1 Dexterity (maximum score 20), 16 XP.',{gold:-20,statBoost:{stat:'DEX',amount:1},xp:16,story:'You repeat the same step until your legs remember it without thought. Ysra finally nods.'}),
      check('Ask how she survived the lower gates','CHA check. Success: 20 gold, 2 Resolve and 15 XP. Failure: no loss.','CHA',12,{gold:20,resolve:2,xp:15,story:'Ysra names the guards who used to keep the tower safe, then offers a pouch of old wager money.'},{story:'She looks at the practice circle, not at you. “Not everyone survives.”'}),
      leave('Bow out of the circle','You quietly leave the weapon at the edge of the ring.')
    ]);
  // ACT II — THE GILDED MECHANISM
  add('oren-atlas','library',13,24,'Oren’s Misaligned Atlas',['Oren Fen','Elven instrument scholar'],
    'Brass orreries orbit a damaged map of the Gilded Mechanism. An old scholar needs help.',
    'Oren Fen has spent forty years adjusting a star atlas that no longer charts any real sky. Rings turn above his desk in impossible directions. “The lower guardians are not the whole story,” he says. “There are mechanisms above mechanisms. Help me recover the true axis, and take a lesson with you.”',
    [
      choice('Commission a private lesson','Spend 24 gold. Gain +1 Intelligence (maximum score 20) and 24 XP.',{gold:-24,statBoost:{stat:'INT',amount:1},xp:24,story:'For one hour you study the logic of impossible machinery. The Spire’s apparent chaos begins to make sense.'}),
      check('Align the atlas’s central ring','INT check. Success: a random relic (or 8 gold if none remains), 25 XP. Failure: lose 4 Resolve.','INT',15,{relic:true,xp:25,story:'The rings lock into place. Oren discovers a tiny hidden mechanism and offers it to you.'},{resolve:-4,story:'The orrery rotates through an impossible angle, leaving your thoughts scattered.'}),
      choice('Memorize the stabilizing theorem','Spend 2 Resolve. Increase maximum Resolve by 1 (training cap +4) and gain 15 XP.',{resolve:-2,maxResolve:1,xp:15,story:'The theorem fits into the quiet spaces between your thoughts. You emerge more composed under pressure.'}),
      leave('Close the atlas','Oren catches its cover just before it closes and wishes you luck.')
    ]);
  add('false-stars','trial',13,23,'The Counterfeit Constellation',['Yana Coghand','Clockwork mechanic'],
    'A false sky tests the climber’s ability to distinguish patterns from deception.',
    'Yana’s observatory is filled with miniature brass suns. One burns too brightly, casting shadows at the wrong angle. “Three impostors. Three chances.” She flicks a lever and the false sun’s rays crawl over your shadow. “Name the pattern, or walk away. Curiosity can kill as surely as a blade.”',
    [
      check('Identify the counterfeit stars','INT check. Success: 36 gold, 30 XP. Failure: lose 10 HP and gain 5 corruption.','INT',15,{gold:36,xp:30,story:'Three tiny suns fall into a brass tray. Yana pays you the bounty saved for a successful observer.'},{hp:-10,corruption:5,story:'The false sky erupts. Hot glass and a strange red afterimage follow you to the stair.'}),
      check('Trust instinct, not arithmetic','WIS check. Success: 1 draught, 5 Resolve, 24 XP. Failure: lose 5 Resolve.','WIS',14,{potions:1,resolve:5,xp:24,story:'The stars tug at your senses, but you identify those that feel wrong.'},{resolve:-5,story:'Your instincts fail you. Yana catches the switch before the false stars can do worse.'}),
      choice('Buy a shielding prism','Spend 15 gold. Remove 12 corruption and recover 5 Resolve.',{gold:-15,corruption:-12,resolve:5,story:'The prism filters the stars’ glare. Your mind calms as you keep your eyes on the floor.'}),
      leave('Leave the observatory','Yana returns to the gears. She seems relieved you did not gamble your life.')
    ]);
  add('argent-alembic','alchemy',15,24,'Mirelle’s Argent Alembic',['Mirelle Argent','Infernal distiller'],
    'Silver vapor condenses into restorative elixirs. A curious ember ferret hides under the bench.',
    'Mirelle has woven silver thread through a cracked glass alembic. A russet creature with ember-tipped whiskers peers out from her workbench. The distiller clicks her tongue. “It likes the heat, hates the smoke, steals the corks. If you can persuade it to leave my supplies alone, it can leave with you.”',
    [
      check('Offer the ember ferret your warmth','CHA check. Success: recruit an Ember Ferret and gain 25 XP (replaces active pet). Failure: no loss.','CHA',13,{pet:'ember-ferret',xp:25,story:'The ferret winds itself around your wrist and refuses to let go. Mirelle laughs.'},{story:'It steals your offered cork and retreats beneath the bench.'}),
      choice('Buy tinctures and a field remedy','Spend 26 gold. Gain 2 draughts and restore 25% max HP.',{gold:-26,potions:2,hpPercent:25,story:'The remedy leaves your skin cool and your lungs clear. Mirelle fills a pair of additional flasks.'}),
      check('Distill a cleansing agent','CON check. Success: remove 20 corruption and recover 4 Resolve. Failure: lose 8 HP.','CON',14,{corruption:-20,resolve:4,story:'You hold the vapor until the final impurities condense. The silver drops burn the stain from your spirit.'},{hp:-8,story:'The vapor is stronger than Mirelle expected. You cough until your chest aches.'}),
      leave('Leave her to the alembic','The little ferret disappears into a tangle of pipes.')
    ]);
  add('gear-saint','shrine',13,24,'Brother Merek at the Gear-Saint',['Brother Merek','A shield-bearing pilgrim'],
    'A pilgrim guards a clockwork saint whose gears are running out of oil.',
    'A brass automaton kneels beneath a shrine; its palms shelter a flame. Brother Merek oils one gear at a time, humming a prayer whose cadence matches the machine. “There’s a true sanctuary under the Spire’s noise,” he says, “but I cannot reach it alone. Can you convince me your climb has purpose?”',
    [
      check('Invite Merek to join your expedition','WIS check. Success: recruit Brother Merek and gain 26 XP. Failure: no loss. Requires companion slot.','WIS',14,{companion:'merek',xp:26,story:'Merek closes the shrine and takes up a broad shield. “Then I’ll guard the road beside you.”'},{story:'Merek judges his duty unfinished here, but he offers a quiet blessing.'}),
      choice('Offer oil and coins','Spend 18 gold. Gain +4 maximum HP and restore 4 HP; remove 10 corruption.',{gold:-18,maxHP:4,corruption:-10,story:'The statue’s hands unclasp. Its heat fills your chest and you feel stronger.'}),
      choice('Kneel for the mechanical prayer','Recover 5 Resolve; remove 9 corruption.',{resolve:5,corruption:-9,story:'Your breathing falls into time with the saint’s clockwork heart.'}),
      leave('Continue without disturbing the shrine','Merek returns to the gears as you depart.')
    ]);
  add('mothkeeper','camp',13,24,'The Mothkeeper’s Lantern',['Ilya','Keeper of signal moths'],
    'A veiled keeper shelters luminous moths that remember travelers’ routes.',
    'A gauze tent glows from within. Ilya is tying little colored ribbons to bones, each watched over by an ivory moth. “They follow promises,” she says. “When a traveler fails to return, a moth waits by the lantern. This one has not found a traveler yet.” A prism-winged insect settles on her glove.',
    [
      check('Let the Prism Moth choose you','WIS check. Success: recruit Prism Moth, 20 XP (replaces active pet). Failure: no loss.','WIS',12,{pet:'glass-moth',xp:20,story:'The moth circles you twice, then settles against your shoulder, scattering spectral sparks.'},{story:'The moth returns to its lantern. Ilya assures you there is no shame in its choice.'}),
      choice('Buy a night of shelter','Spend 13 gold. Restore 22% max HP and heal each ally by 10 HP.',{gold:-13,hpPercent:22,healAllies:10,story:'The silk walls glow gently as you sleep; the moths quietly stand watch.'}),
      check('Decode the ribbon trail','DEX check. Success: 28 gold and 18 XP. Failure: lose 2 Resolve.','DEX',13,{gold:28,xp:18,story:'You follow the scattered signals to an old purse left under a loose slab.'},{resolve:-2,story:'The ribbons tangle around your hands and the moths scatter.'}),
      leave('Thank the Mothkeeper','Ilya lifts the lantern so its light reaches your next stair.')
    ]);
  // ACT III — THE HOLLOW CROWN
  add('vesper-names','library',25,36,'Vesper’s Book of Names',['Vesper','A ghostly chronicler'],
    'A quiet spectral archivist preserves the names of people the tower has forgotten.',
    'Vesper’s book is too heavy for a single living hand. Every page holds a thousand names written in silver ink. “The Spire steals names before it steals lives,” she whispers. “Every name I preserve is a small rebellion. Will you help me remember the ones who passed through before you?”',
    [
      check('Read the oldest names aloud','WIS check. Success: remove 24 corruption, 35 XP and 4 Resolve. Failure: gain 8 corruption.','WIS',15,{corruption:-24,xp:35,resolve:4,story:'The dead answer each name with a breath of quiet air. The tower’s influence weakens.'},{corruption:8,story:'One voice calls your own name. Your pulse races until the whisper subsides.'}),
      choice('Study an illuminated scroll','Spend 30 gold. Gain +1 Charisma (maximum score 20) and 22 XP.',{gold:-30,statBoost:{stat:'CHA',amount:1},xp:22,story:'The scroll shapes the way you tell your own story. You leave better able to make others listen.'}),
      choice('Leave a draught for the next climber','Spend 1 draught. Increase maximum Resolve by 1 (training cap +4), 22 XP.',{potions:-1,maxResolve:1,xp:22,story:'Vesper writes the gift beside your name. A weight rises from your mind.'}),
      leave('Return the book to its rest','Vesper blesses your name, then the page falls silent.')
    ]);
  add('ash-tax','event',25,35,'The Ash-Tax Collector',['Collector Rhen','Keeper of the forgotten toll'],
    'A corrupt official claims there is a levy on every living climber. His records could contain a useful loophole.',
    'Rhen sits behind a weighing scale carved into an old court’s stone desk. Every coin that touches it blackens. “The sovereign has decreed a toll,” he says without looking up. The ledger is badly smudged, and a broken key hangs from his sash. “Pay in coin, in memory, or persuade me that you are already accounted for.”',
    [
      check('Prove you are exempt','CHA check. Success: 36 gold and 28 XP. Failure: gain 8 corruption and lose 4 Resolve.','CHA',15,{gold:36,xp:28,story:'You locate an obsolete exemption. Rhen begrudgingly pays a long-overdue refund.'},{corruption:8,resolve:-4,story:'Rhen demands your name and binds it briefly to his ledger. It stings when you pull away.'}),
      choice('Pay the modest fine','Spend 12 gold; remove 15 corruption and restore 4 Resolve.',{gold:-12,corruption:-15,resolve:4,story:'The stamp declares your name settled. The weight of false obligation disappears.'}),
      check('Lift the broken key unnoticed','DEX check. Success: a random relic (or 8 gold), 30 XP. Failure: lose 10 HP.','DEX',16,{relic:true,xp:30,story:'The key opens a drawer full of confiscated oddities. You slip a particularly potent one into your pack.'},{hp:-10,story:'Rhen swings a brass counterweight at your hand. You escape with a bruised wrist.'}),
      leave('Find an unguarded archway','You wait until Rhen turns another page, then leave without paying.')
    ]);
  add('pale-apothecary','alchemy',25,36,'The Pale Apothecary',['Tavia Moss','Root-witch and herbalist'],
    'An herbalist prepares medicines from the quiet growth beneath ancient tombs.',
    'Tavia Moss wears a pale mask to keep out the dust and carries three living vines braided around her arm. She tests a drop of moonlit liquid, then makes a small satisfied sound. “The tower has taught me more than any garden. It needs tending, not worship. I’m looking for a climber who understands the difference.”',
    [
      check('Ask Tavia to travel with you','WIS check. Success: recruit Tavia Moss and gain 35 XP. Failure: no loss. Requires companion slot.','WIS',14,{companion:'tavia-moss',xp:35,story:'Tavia packs her herbs into a reed basket. “I’ll see what grows above the ash.”'},{story:'She hands you a sprig of rosemary, but says her work is not finished.'}),
      choice('Purchase a restorative infusion','Spend 30 gold. Restore 35% maximum HP and heal each ally by 14 HP.',{gold:-30,hpPercent:35,healAllies:14,story:'The brew tastes earthy, but its warmth heals the worst of your injuries.'}),
      choice('Contribute a draught to her garden','Spend 1 draught. Remove 26 corruption and recover 4 Resolve.',{potions:-1,corruption:-26,resolve:4,story:'The leaves absorb the draught and pour a clearer, brighter medicine back into your cup.'}),
      leave('Leave Tavia to her medicines','The tiny roots coil around her hand as she waves goodbye.')
    ]);
  add('two-faces','trial',25,35,'The Trial of Two Faces',null,
    'Two reflections demand a demonstration of resolve or self-possession.',
    'A mirror stands before each of two identical thrones. The gold-crowned reflection sits confidently; the violet-faced one has no eyes. Both speak in your voice. “Which of us climbed here?” You can challenge their claim, show them why neither is real, or turn your back on the test.',
    [
      check('Refuse both masks outright','CHA check. Success: +1 Charisma (maximum 20), 35 XP and remove 8 corruption. Failure: gain 12 corruption.','CHA',15,{statBoost:{stat:'CHA',amount:1},xp:35,corruption:-8,story:'The masks shatter when you speak your own answer. Something fundamental about you feels more certain.'},{corruption:12,story:'Your voice echoes with another voice layered beneath it. The reflection survives in your memory.'}),
      check('Hold the opposing visions in balance','CON check. Success: +4 maximum HP and 4 current HP, 30 XP. Failure: lose 15 HP.','CON',16,{maxHP:4,xp:30,story:'You bear the terrible pressure until the mirrors settle. The weight has strengthened your body.'},{hp:-15,story:'As both visions pull apart, the pain manifests in your flesh. You break free before they can hold you.'}),
      choice('Offer a fragment of your will','Spend 4 Resolve. Gain a random relic (or 8 gold if none remains), receive 8 corruption.',{resolve:-4,relic:true,corruption:8,story:'A silver reflection passes through the glass, leaving a strange object in your hand.'}),
      leave('Reject the trial','Neither reflection follows you beyond the chamber.')
    ]);
  add('unmoored-ferryman','camp',25,36,'The Unmoored Ferryman',['Ferryman Lusk','The keeper of the last crossing'],
    'A ferryman waits at an impossible river, offering rest and fragments of a safer crossing.',
    'Lusk’s little boat is tethered to a pillar that does not touch the ground. Beneath it runs a silver river carrying scraps of light rather than water. “I don’t take passengers toward the end,” he says, “but I can keep one person warm until they choose.” A bundle of emergency medicines lies beside his lantern.',
    [
      choice('Pay Lusk for a sheltered rest','Spend 20 gold. Restore 30% max HP, recover 3 Resolve, heal allies 10 HP.',{gold:-20,hpPercent:30,resolve:3,healAllies:10,story:'You sit in the rocking boat, still tethered to the stair. The silver lights carry your fear away.'}),
      check('Read the current for lost supplies','WIS check. Success: 2 draughts, 24 gold, 22 XP. Failure: lose 4 Resolve.','WIS',14,{potions:2,gold:24,xp:22,story:'A floating crate catches against Lusk’s pole. He lets you take the supplies inside.'},{resolve:-4,story:'You see familiar faces in the river; Lusk draws you back before you reach out.'}),
      choice('Trade a draught for a story','Spend 1 draught. Recover 6 Resolve and remove 16 corruption.',{potions:-1,resolve:6,corruption:-16,story:'Lusk describes a time when everyone could take the river home. It reminds you that not every path ends in the tower.'}),
      leave('Continue past the river','He gives you a brief wave and returns to his impossible ferry.')
    ]);
  // ACT IV — THE DROWNED RELIQUARY
  add('silt-scribe','library',40,47,'Nalea’s Silt-Library',['Nalea','Silt-scribe of the lost archives'],
    'An underwater archive preserves a deep prophecy and shelters a wandering oracle.',
    'Nalea writes on a slab of luminous stone above a waterlogged library desk. Bubbles rise around her pearl beads as she turns to greet you. “The surface had its architects. Down here, history is what survives the tide.” Ori Ashscribe studies a recovered tablet beside her. Nalea offers lessons to those willing to listen.',
    [
      check('Invite Ori to decipher the higher chambers','INT check. Success: recruit Ori Ashscribe and gain 48 XP. Failure: no loss. Requires companion slot.','INT',15,{companion:'ori-ashscribe',xp:48,story:'Ori gathers their tablets. “I’ve read the rest of the road only in fragments. Let’s find the missing pages.”'},{story:'Ori remains with Nalea to complete the translation, wishing you a safe ascent.'}),
      choice('Learn the drowned alphabet','Spend 34 gold. Gain +1 Intelligence (max 20), 35 XP.',{gold:-34,statBoost:{stat:'INT',amount:1},xp:35,story:'The alphabet records not only sound but tide and pressure. Your mind learns a new way to order the world.'}),
      check('Retrieve the tablet below the desk','CON check. Success: a random relic (or 8 gold), 32 XP and 3 Resolve. Failure: lose 13 HP.','CON',16,{relic:true,xp:32,resolve:3,story:'You surface holding a silver tablet that has resisted centuries of water.'},{hp:-13,story:'A sharp edge cuts your arm in the murk. You reach the desk empty-handed.'}),
      leave('Leave the drowned archives','Nalea writes your name into the margin of the tablet.')
    ]);
  add('brine-distillery','alchemy',40,47,'The Brine Distillery',['Master Skell','Keeper of the breathing draught'],
    'A saline lab converts rare phosphorescent salts into remedies. A small lantern eel glows in a tank.',
    'The distillery reeks of salt and copper. Master Skell’s crustacean-shaped diving helm rests beside a steaming glass tank. Something thin and luminous coils around his fingers. “It lights air pockets,” he says, “and can bite through a shell. The eel could use a warmer companion than these cold vats.”',
    [
      check('Earn the lantern eel’s trust','WIS check. Success: recruit Lantern Eel, 35 XP (replaces active pet). Failure: no loss.','WIS',14,{pet:'lantern-eel',xp:35,story:'The eel wraps around your forearm, glowing like a submerged lantern.'},{story:'It retreats into the tubing, and Skell coaxes it back to its tank.'}),
      choice('Refine three brine-healing draughts','Spend 32 gold. Gain 3 draughts and recover 3 Resolve.',{gold:-32,potions:3,resolve:3,story:'Skell taps your bottles in a precise rhythm, each filling with a measure of luminous brine.'}),
      choice('Trade health for a cleansing solution','Spend 7 HP (safe above 7 HP). Remove 30 corruption, recover 6 Resolve.',{hp:-7,corruption:-30,resolve:6,story:'A small blood sample reacts with the brine; the cleansing powder dissolves the dark influence within you.'},{safeHP:7}),
      leave('Thank the distiller','The eel trails your light through the tank as you leave.')
    ]);
  add('tideweight','trial',37,47,'The Tideweight Tribunal',null,
    'A ritual scale demands balanced strength or agility before opening a drowned offering niche.',
    'Two enormous platforms rise and sink beneath a shell-coated scale. An ancient pilgrim’s offering waits in an open niche above the fulcrum. The balance is shifting as if someone below is breathing. You can command the mechanism, outpace the water, or refuse its tribunal.',
    [
      check('Hold both platforms in balance','STR check. Success: +1 Strength (max 20), 45 XP, 20 gold. Failure: lose 16 HP.','STR',17,{statBoost:{stat:'STR',amount:1},xp:45,gold:20,story:'You bear down until the waters fall. The scale releases a purse and the strain becomes part of your strength.'},{hp:-16,story:'One platform lurches. The counterweight strikes you and plunges into the tide.'}),
      check('Cross before the next surge','DEX check. Success: a random relic (or 8 gold), 40 XP and one draught. Failure: lose 12 HP and 3 Resolve.','DEX',16,{relic:true,xp:40,potions:1,story:'You leap between the sinking stones and seize the offering before the platforms descend.'},{hp:-12,resolve:-3,story:'The water drags you against a stair; you climb out battered.'}),
      choice('Offer your quiet resolve instead','Spend 3 Resolve. Increase maximum HP by 4, restore 4 HP and remove 10 corruption.',{resolve:-3,maxHP:4,corruption:-10,story:'The scale settles, accepting something you could not physically place on it. Your pulse steadies.'}),
      leave('Walk around the tribunal','A cracked maintenance bridge carries you to the next stair.')
    ]);
  add('warden-lost','camp',37,47,'The Warden of the Lost',['Nacre Kest','Diver and rescue warden'],
    'A warden shelters stranded explorers and a strange nacre-shelled crab.',
    'Beneath a half-drowned basilica, Nacre Kest has strung lifelines across the pillars. Their pearl-white braid glistens with salt. Several weary divers rest beside a tiny crab that has stolen a brass button. “If anyone goes past this camp, they deserve a chance to come back. What can I do for you?”',
    [
      check('Invite the warden on the climb','CHA check. Success: recruit Nacre Kest and gain 46 XP. Failure: no loss. Requires companion slot.','CHA',15,{companion:'nacre-kest',xp:46,story:'Kest delegates the lifelines to a rested diver and gathers their rescue hook.'},{story:'Kest cannot leave their charges today, but they salute your courage.'}),
      check('Win the Nacre Crab’s trust','WIS check. Success: recruit Nacre Crab and 30 XP (replaces active pet). Failure: no loss.','WIS',13,{pet:'tide-crab',xp:30,story:'The crab surrenders the button and climbs onto your pack, clicking approvingly.'},{story:'It refuses to abandon its button collection.'}),
      choice('Purchase diving provisions','Spend 25 gold. Restore 20% maximum HP, heal allies 18 HP, gain 1 draught.',{gold:-25,hpPercent:20,healAllies:18,potions:1,story:'Kest distributes dry wrappings, medicines and clean water among your party.'}),
      leave('Leave the rescue camp undisturbed','The lifelines hum softly as you ascend.')
    ]);
  add('barnacled-forge','forge',37,47,'Hara’s Barnacled Forge',['Hara Reefsmith','Dwarven relic-smith'],
    'A forge fed by drowned heat repairs battered weapons and armor with coral-alloy fittings.',
    'Hara’s hammer strikes a glowing sheet of steel. The whole workshop is half submerged, but her anvil remains white-hot. “Coral grows around what refuses to break,” she says, brushing barnacles from a rack of finished equipment. “Let’s see what your old gear can become.”',
    [
      choice('Reforge your weapon','Trade the displayed gold price for a genuine weapon improvement.',{},{forgeSlot:'weapon'}),
      choice('Reforge your armor','Trade the displayed gold price for a genuine armor improvement.',{},{forgeSlot:'armor'}),
      check('Salvage the pearl-steel shavings','STR check. Success: 38 gold and 30 XP. Failure: lose 8 HP.','STR',15,{gold:38,xp:30,story:'You prise loose several precious pearl-steel shards; Hara pays their full weight.'},{hp:-8,story:'A hot shard cuts your palm. Hara stops the work before you injure yourself further.'}),
      leave('Keep your current equipment','Hara returns to the anvil, humming an old sea-song.')
    ]);
  add('drowned-saint','shrine',37,47,'The Drowned Saint’s Lung',null,
    'A pearl suspended beneath a saint’s stone ribs offers healing, purification, or strength.',
    'A saint carved from black coral holds a translucent pearl in their cupped hands. Tiny bubbles rise through a hollow beneath the statue’s ribs. The old sanctuary is silent enough to hear your pulse. Its inscriptions describe not a god, but the first pilgrim who learned to breathe beneath the ruined tide.',
    [
      choice('Breathe with the pearl','Spend 18 gold. Restore 32% max HP, recover 5 Resolve, remove 12 corruption.',{gold:-18,hpPercent:32,resolve:5,corruption:-12,story:'You inhale in time with the rising bubbles, and the sanctuary renews your strength.'}),
      check('Bear the saint’s underwater vigil','CON check. Success: +4 maximum HP, restore 4 HP and 40 XP. Failure: lose 12 HP.','CON',16,{maxHP:4,xp:40,story:'The pearl’s light settles into your lungs. You feel capable of drawing breath even under pressure.'},{hp:-12,story:'The ritual slips out of rhythm. You cough and stumble back to the dry stair.'}),
      choice('Offer one draught for lost pilgrims','Spend 1 draught. Remove 25 corruption and heal allies 15 HP.',{potions:-1,corruption:-25,healAllies:15,story:'The pearl brightens as you leave the draught beside it, and its light travels through the party.'}),
      leave('Bow to the saint','A bubble reaches the surface and breaks against the last stair.')
    ]);
  // ACT V — THE STARLESS CITADEL
  add('nocturne-index','library',49,59,'Nocturne’s Index of the Unwritten',['Nocturne','Keeper of the starless index'],
    'A librarian whose eyes reflect no light studies the unfinished histories of the citadel.',
    'Books hover around an empty obsidian lectern, each closed with a silver clasp. Nocturne keeps watch, their glass-white eyes reflecting nothing. “There is one entry missing,” they say, “the future of the tower. While it remains unwritten, it belongs to you. I can teach you the language that changes it.”',
    [
      choice('Learn the grammar of possibility','Spend 48 gold. Gain +1 Intelligence (maximum 20) and 48 XP.',{gold:-48,statBoost:{stat:'INT',amount:1},xp:48,story:'The words do not change the future for you, but you learn how to recognize when it is changing.'}),
      check('Decipher the forbidden index','INT check. Success: a random relic (or 8 gold), 50 XP; remove 12 corruption. Failure: gain 15 corruption and lose 4 Resolve.','INT',17,{relic:true,xp:50,corruption:-12,story:'A locked volume opens into a narrow silver drawer. Nocturne allows you to keep its guardian artifact.'},{corruption:15,resolve:-4,story:'The words crawl under your skin. Nocturne closes the page with a sharp gesture.'}),
      choice('Write a promise you can keep','Spend 3 Resolve. Increase maximum Resolve by 1 (training cap +4), 30 XP.',{resolve:-3,maxResolve:1,xp:30,story:'The promise appears inside the index, written in your hand. The act of choosing strengthens your resolve.'}),
      leave('Leave the last page unwritten','Nocturne closes the index without comment.')
    ]);
  add('starless-distillation','alchemy',49,59,'The Starless Distillation',['Sable Marr','Citadel alchemist'],
    'A black-glass laboratory trades costly ingredients for powerful remedies.',
    'Sable Marr holds a vial filled with darkness. Tiny points of white light appear wherever the liquid touches glass. “It’s not a star. It’s what remains after a star has been forgotten.” They have enough material for one final distillation; its price is not only coin.',
    [
      choice('Buy the late-stage healing reserve','Spend 39 gold. Gain 3 draughts and restore 22% maximum HP.',{gold:-39,potions:3,hpPercent:22,story:'Sable seals the bottles one by one and gives you a tiny cup of the remaining clear liquid.'}),
      choice('Exchange one draught for starlit salts','Spend 1 draught. Remove 32 corruption and recover 5 Resolve.',{potions:-1,corruption:-32,resolve:5,story:'The salts dissolve the black influence from your thoughts. Little sparks rise from your fingertips.'}),
      check('Purify the unstable final vial','CON check. Success: +4 maximum HP, 4 current HP, 40 XP. Failure: lose 16 HP and gain 8 corruption.','CON',17,{maxHP:4,xp:40,story:'You endure the reaction until the darkness turns clear. The alchemical residue strengthens your flesh.'},{hp:-16,corruption:8,story:'The vial cracks; a cold fire rushes across your arm before Sable can stop it.'}),
      leave('Let the distillation cool','Sable sets the dark vial beneath a protective glass bell.')
    ]);
  add('empty-throne','trial',49,59,'The Empty Throne’s Trial',null,
    'A silent throne challenges the climber to resist power, prove conviction, or claim dangerous treasure.',
    'Above a black stair waits a throne that has never been occupied. The levitating swords around it turn toward you, but do not strike. Silver script appears in the floor: “Those who climb to rule become what they rule.” An offering compartment glows beneath the empty seat. You need not enter its circle.',
    [
      check('Deny the throne’s claim','WIS check. Success: +1 Wisdom (max 20), remove 22 corruption, 55 XP. Failure: gain 18 corruption and lose 5 Resolve.','WIS',17,{statBoost:{stat:'WIS',amount:1},corruption:-22,xp:55,story:'The swords lower. Your refusal leaves the throne as empty as you found it.'},{corruption:18,resolve:-5,story:'You catch your reflection wearing the false crown. Its shadow lingers after you retreat.'}),
      check('Step through the orbiting blades','DEX check. Success: a random relic (or 8 gold), 42 gold and 48 XP. Failure: lose 18 HP.','DEX',17,{relic:true,gold:42,xp:48,story:'You slip between the blade tips and withdraw a heavy relic from the offering compartment.'},{hp:-18,story:'A blade grazes your side. You stagger out before the circle closes.'}),
      choice('Offer your own reserve of strength','Lose 9 HP (safe above 9 HP); gain +4 maximum HP and restore 4 HP, 5 Resolve.',{hp:-9,maxHP:4,resolve:5,story:'The throne accepts the cost without offering a crown. Your body grows steadier, even as the immediate toll hurts.'},{safeHP:9}),
      leave('Refuse the trial altogether','You leave the empty seat untouched.')
    ]);
  add('lantern-courier','camp',49,59,'The Lantern Courier’s Last Post',['Thane','Courier of the Citadel'],
    'A messenger has gathered an exile and a wary jackal in the last sheltered camp.',
    'Thane’s lantern is the only bright point in a room that seems to swallow light. A knight with a torn writ sits beside him; a black jackal waits near the door, watching you without blinking. “The path above is no place for someone alone,” the courier says. “If you’re willing to trust them, they might trust you.”',
    [
      check('Ask Ser Callen Writ to climb beside you','CHA check. Success: recruit Ser Callen Writ and gain 50 XP. Failure: no loss. Requires companion slot.','CHA',15,{companion:'callen-writ',xp:50,story:'Callen tears the final piece from the old writ. “A new oath, then.” The knight rises beside you.'},{story:'Callen chooses to guard the camp; you part without resentment.'}),
      check('Offer your lantern to the Void Jackal','WIS check. Success: recruit Void Jackal, 40 XP (replaces active pet). Failure: no loss.','WIS',15,{pet:'void-jackal',xp:40,story:'The jackal steps into your lantern’s light, its eyes suddenly warm as embers.'},{story:'It follows the wall’s shadow back to Thane’s side.'}),
      choice('Trade for final supplies','Spend 34 gold. Gain 2 draughts and heal every ally by 20 HP.',{gold:-34,potions:2,healAllies:20,story:'Thane divides his emergency satchel among your party, mending torn cloaks with careful stitches.'}),
      leave('Continue from the last post','Thane raises his lantern until the stair turns out of sight.')
    ]);
  add('apostate-astronomer','rift',49,59,'The Apostate Astronomer',['Soren Voss','An astronomer who turned against the tower'],
    'An impossible telescope looks beyond the summit, revealing dangerous bargains and stolen time.',
    'Soren’s telescope points into a black ceiling where no stars remain. “Once I believed the tower was making a perfect sky. Then I saw what it was taking from the world to build it.” A trembling violet lens reveals a relic suspended in a fracture of light; Soren offers one chance to retrieve it, if you accept the cost.',
    [
      check('Bind the fracture without looking through','INT check. Success: 50 gold, 5 Resolve and 40 XP. Failure: gain 15 corruption.','INT',16,{gold:50,resolve:5,xp:40,story:'The fracture folds into a coin-sized point and releases a cache of warped metal.'},{corruption:15,story:'An unwritten constellation flashes behind your eyes, leaving cold pressure in your thoughts.'}),
      choice('Reach for the suspended relic','Lose 10 HP (safe above 10 HP); gain a random relic (or 8 gold) and 10 corruption.',{hp:-10,relic:true,corruption:10,story:'You withdraw a relic surrounded by a halo of pale light. The fracture leaves a cold mark on your hand.'},{safeHP:10}),
      choice('Ask Soren to close the telescope','Spend 3 Resolve. Remove 24 corruption and gain 25 XP.',{resolve:-3,corruption:-24,xp:25,story:'Together you close the lens. The room becomes ordinary again, and the oppressive silence loosens its grip.'}),
      leave('Do not look through the lens','Soren turns the telescope toward the wall and bids you farewell.')
    ]);
  add('last-flame','shrine',49,59,'The Statue of the Last Flame',null,
    'A final sanctuary contains a tiny flame that cannot be consumed by the tower.',
    'An immense obsidian figure cups a small golden flame in stone hands. The light does not flicker when you approach. Its inscription is simple: “The will to take another step.” Far below, the other sanctuaries seem to answer in quiet pulses. You have time for one offering before the passage closes.',
    [
      choice('Give the flame one of your draughts','Spend 1 draught. Restore 35% max HP and heal allies 20 HP.',{potions:-1,hpPercent:35,healAllies:20,story:'The flame spreads its light across your wounds and the party’s tired faces.'}),
      choice('Lay down 24 coins at the statue’s feet','Spend 24 gold. Recover 7 Resolve and remove 30 corruption.',{gold:-24,resolve:7,corruption:-30,story:'Coins vanish into the light without sound. Your mind feels clear, perhaps for the first time since entering the tower.'}),
      check('Hold a vigil before the final stair','WIS check. Success: +1 Wisdom (maximum 20), +4 maximum HP and 4 current HP; 30 XP. Failure: lose 4 Resolve.','WIS',17,{statBoost:{stat:'WIS',amount:1},maxHP:4,xp:30,story:'You stand before the fire until the quiet it gives you becomes a part of you.'},{resolve:-4,story:'You cannot banish the memories pressing into your thoughts. You leave, unsettled but alive.'}),
      leave('Carry the memory into the dark','The flame remains as small and bright as when you entered.')
    ]);

  // v0.10 — conversations and bargains distributed across the five realms.
  const scene=(id,roomKind,minFloor,maxFloor,title,name,role,preview,story,options)=>{
    C.events.push({id:'v10-'+id,roomKind,minFloor,maxFloor,title,npc:{name,role},preview,story,options,expandedOnly:true,legacyMinFloor:null,art:'art/event-v10-'+id+'.webp'});
  };
  const spend=(label,description,effect)=>choice(label,description,effect);
  scene('mapmaker','event',1,11,'The Cartographer’s Debt','Edda Flint','Surveyor of the lost stair','A stranded cartographer trades a brass compass and knowledge for aid.','Edda kneels amid strips of parchment pinned to the gatehouse wall. A line of dried blood leads from her pack to a passage she has crossed out. “I cannot map what moves,” she whispers. “But I can tell you where not to step. Help me finish this chart.”',[
    check('Decipher the shifting map','INT DC 12 · Success: 18 XP and 12 gold. Failure: lose 2 resolve.','INT',12,{xp:18,gold:12,story:'You align the moving corridors; Edda shares the coin hidden in a forgotten niche.'},{resolve:-2,story:'The lines crawl off the parchment and into your thoughts.'}),
    spend('Buy her expedition notes','Spend 12 gold. Gain 1 Wisdom and 10 XP.',{gold:-12,statBoost:{stat:'WIS',amount:1},xp:10,story:'Her careful annotations teach you to notice stone that breathes.'}),
    spend('Offer a healing draught','Spend 1 draught. Restore 4 resolve and gain 18 XP.',{potions:-1,resolve:4,xp:18,story:'Edda stitches her wound and shares the story of her first ascent.'}),
    leave('Let her finish alone','Edda waves you onward with an ink-stained hand.')
  ]);
  scene('red-ferryman','event',2,11,'The Toll of Red Water','Marlowe','Ferryman of the blocked canal','A ferryman has caught a purse in the wreckage, but something holds it below.','A red-haired ferryman stands ankle-deep in black water, coaxing a rope through a grate. “Something down there has mistaken my cargo for supper.” Marlowe offers a share of his find if you lend a hand. The current pulses in time with your heartbeat.',[
    check('Haul the sunken cargo','STR DC 13 · Success: 23 gold. Failure: lose 6 HP.','STR',13,{gold:23,story:'You drag the cargo clear; Marlowe divides the purse.'},{hp:-6,story:'A hooked shard rakes your arm as the rope slips.'}),
    check('Slip through the sluice','DEX DC 12 · Success: 1 draught and 14 XP. Failure: lose 3 HP.','DEX',12,{potions:1,xp:14,story:'You retrieve a sealed flask from a safe pocket.'},{hp:-3,story:'The narrow gate grates your shoulder.'}),
    spend('Pay for passage and provisions','Spend 10 gold. Heal 8 HP and gain 6 XP.',{gold:-10,hp:8,xp:6,story:'He ferries you around the ruin and offers hard bread.'}),
    leave('Find another way','Marlowe returns to his rope.')
  ]);
  scene('wax-keeper','shrine',2,11,'The Keeper of Last Candles','Sister Vellum','Wax shrine tender','A candle-maker keeps the memories of fallen travelers.','An elderly keeper arranges hundreds of short candles on a stone shelf. Each wick burns a different shade of blue. Vellum offers one to you, marked with a name you do not recognize. “It is not the dead you owe. It is the life you have left.”',[
    spend('Light a remembrance','Spend 8 gold. Recover 5 resolve and remove 8 corruption.',{gold:-8,resolve:5,corruption:-8,story:'A warm flame settles the voices in your head.'}),
    check('Read the hidden dedication','WIS DC 13 · Success: 20 XP and remove 8 corruption. Failure: lose 2 resolve.','WIS',13,{xp:20,corruption:-8,story:'You read the name correctly. The shrine grows gentle.'},{resolve:-2,story:'The dedication fades when spoken.'}),
    spend('Give a draught to the keeper','Spend 1 draught. Gain 18 gold and restore 2 resolve.',{potions:-1,gold:18,resolve:2,story:'Vellum trades a pilgrim’s offering for your medicine.'}),
    leave('Bow to the candles','Vellum adds a wick to the shelf as you leave.')
  ]);
  scene('locksmith','trap',13,23,'The Locksmith’s Dilemma','Nim Brass','Mechanism locksmith','A locksmith asks for help disarming a vault trap.','Nim’s workbench blocks the corridor. Three brass locks hang from a spring-loaded box, each ticking at a different speed. “I can open anything,” Nim insists. “Except this thing, apparently.” The box occasionally exhales a bright spark.',[
    check('Catch the tumbling pins','DEX DC 14 · Success: 24 gold and 18 XP. Failure: lose 8 HP.','DEX',14,{gold:24,xp:18,story:'The last pin clicks; Nim splits the hidden coin.'},{hp:-8,story:'A spring launches a sharp bolt.'}),
    check('Solve the lock sequence','INT DC 14 · Success: 2 draughts. Failure: lose 3 resolve.','INT',14,{potions:2,story:'You decipher the rhythm and extract two tonics.'},{resolve:-3,story:'The gears start whispering false answers.'}),
    spend('Purchase a safety route','Spend 8 gold. Restore 5 HP and 2 resolve.',{gold:-8,hp:5,resolve:2,story:'Nim points out a passage that avoids the springs.'}),
    leave('Walk around the workbench','Nim sets another tool against the box.')
  ]);
  scene('clockmaker','library',13,23,'The Hour That Went Missing','Master Sef','Clockkeeper','A clockmaker measures minutes that vanished from the Spire.','Sef sits in a room full of clocks whose hands all point in different directions. He opens a small velvet case; inside, a pocket watch ticks backward. “The tower stole an hour from my life. I would like to know whether it spent it wisely.”',[
    check('Reconstruct the missing hour','INT DC 15 · Success: 28 XP and 15 gold. Failure: lose 3 resolve.','INT',15,{xp:28,gold:15,story:'The watch turns forward; one lost hour returns as a clear memory.'},{resolve:-3,story:'You glimpse a minute that should not exist.'}),
    spend('Study his precision lessons','Spend 18 gold. Gain 1 Dexterity and 15 XP.',{gold:-18,statBoost:{stat:'DEX',amount:1},xp:15,story:'Sef teaches you the art of timing the smallest movement.'}),
    spend('Rest in the slow chamber','Restore 4 resolve and 5 HP.',{resolve:4,hp:5,story:'The watches quiet while you rest.'}),
    leave('Leave time undisturbed','Sef shuts the velvet case.')
  ]);
  scene('herbal-merchant','alchemy',13,24,'The Glasshouse Bargain','Mira Verdigris','Glasshouse herbalist','A trader cultivates strange restorative leaves in warm glass vats.','Mira pulls a long green stem from a brass planter. Its petals unfold into miniature lanterns. “The machinery eats sunlight. These little ones eat machinery.” Her shelves contain medicines, salts and one surprisingly sweet-smelling brew.',[
    spend('Buy a restorative tincture','Spend 18 gold. Gain 2 draughts and heal 6 HP.',{gold:-18,potions:2,hp:6,story:'Mira seals two vials and offers a taste.'}),
    spend('Trade a draught for pure salts','Spend 1 draught. Remove 16 corruption and gain 3 resolve.',{potions:-1,corruption:-16,resolve:3,story:'The salts dissolve like clean rain.'}),
    check('Help harvest the volatile leaf','WIS DC 14 · Success: 20 gold and 16 XP. Failure: lose 5 HP.','WIS',14,{gold:20,xp:16,story:'You cut the stem before its defenses ignite.'},{hp:-5,story:'Hot sap stings your fingers.'}),
    leave('Browse without buying','Mira waves you on.')
  ]);
  scene('mirror-oracle','rift',25,35,'The Oracle Without Reflection','Saela','Exiled mirror oracle','A mirror oracle offers three dangerous prophecies.','Every mirror in the ruined gallery shows you except one. Saela stands before the blank pane. “My reflection left first. Yours may follow unless you bargain carefully.” Three silver fragments float above her palm.',[
    check('Read the future fragment','WIS DC 15 · Success: 30 XP and 20 gold. Failure: gain 7 corruption.','WIS',15,{xp:30,gold:20,story:'You see a hidden offering, and Saela helps you retrieve it.'},{corruption:7,story:'A vision clings to the back of your eyes.'}),
    spend('Buy a clear omen','Spend 20 gold. Restore 6 resolve and remove 10 corruption.',{gold:-20,resolve:6,corruption:-10,story:'The silver fragment becomes clear.'}),
    spend('Embrace the dangerous vision','Gain 25 gold and 20 XP; gain 5 corruption.',{gold:25,xp:20,corruption:5,story:'You accept one impossible memory for a glimpse of treasure.'}),
    leave('Refuse the prophecy','Saela steps into the blank mirror.')
  ]);
  scene('oath-knight','trial',25,35,'The Broken Oathstone','Dame Asha','Knight of a vanished order','A knight challenges you to prove an oath is still worth keeping.','Dame Asha holds a glowing oathstone in battered gauntlets. The sigil on her shield has burned away. “The Crown has spared none of us. Show me what a promise means when there is nobody left to witness it.”',[
    check('Endure the oathstone','CON DC 15 · Success: 1 Constitution and 24 XP. Failure: lose 10 HP.','CON',15,{statBoost:{stat:'CON',amount:1},xp:24,story:'The stone warms; Asha honors your endurance.'},{hp:-10,story:'The stone burns through your glove.'}),
    check('Speak what you still believe','CHA DC 15 · Success: 24 XP and restore 5 resolve. Failure: lose 3 resolve.','CHA',15,{xp:24,resolve:5,story:'Asha listens and bows her head.'},{resolve:-3,story:'The words falter and the stone dims.'}),
    spend('Donate toward her pilgrimage','Spend 18 gold. Heal 12 HP and remove 5 corruption.',{gold:-18,hp:12,corruption:-5,story:'She shares a guarded meal and old prayers.'}),
    leave('Pass without swearing','Asha returns to her vigil.')
  ]);
  scene('violinist','camp',25,35,'The Last Song in the Hall','Liora Reed','Wandering violinist','A minstrel performs a melody that makes the hollow halls feel human.','Liora plays a battered violin beside a circle of candles. A faint rhythm drifts through the stone even after her bow stops. “I play for the ones who are still climbing,” she says. “Sit, if you are tired.”',[
    spend('Listen to the whole song','Restore 6 resolve and heal 6 HP.',{resolve:6,hp:6,story:'The familiar melody quiets the tower’s music.'}),
    check('Perform a duet','CHA DC 14 · Success: 25 XP and 20 gold. Failure: lose 2 resolve.','CHA',14,{xp:25,gold:20,story:'She shares the audience’s old coin purse.'},{resolve:-2,story:'The hall steals the last note.'}),
    spend('Trade for travel supplies','Spend 16 gold. Gain 2 draughts.',{gold:-16,potions:2,story:'Liora packs two vials into your bag.'}),
    leave('Leave a quiet bow','The song follows you to the next stair.')
  ]);
  scene('coral-trader','event',37,47,'The Coral Collector','Koro','Reef trader','A coral merchant offers salvage from submerged ships.','Koro arranges bright coral beside drowned coins in a converted ship’s cabin. “The tide returns everything eventually,” he says, shaking a small cage of pearls. Among his salvage lie a waterproof satchel and a handful of old royal seals.',[
    check('Identify valuable salvage','INT DC 16 · Success: 35 gold and 20 XP. Failure: lose 4 resolve.','INT',16,{gold:35,xp:20,story:'You recognize a royal seal; Koro pays handsomely.'},{resolve:-4,story:'The seals seem to change script as you look.'}),
    spend('Buy waterproof supplies','Spend 24 gold. Gain 3 draughts.',{gold:-24,potions:3,story:'Koro hands you three sealed flasks.'}),
    spend('Trade a draught for ship coin','Spend 1 draught. Gain 19 gold and restore 2 resolve.',{potions:-1,gold:19,resolve:2,story:'The merchant needs medicine and pays in salt coins.'}),
    leave('Return to the flooded stair','Koro offers a final cheerful wave.')
  ]);
  scene('sea-priest','shrine',37,47,'The Bells Beneath the Water','Father Neris','Tide chapel priest','A sea priest rings spectral bells for sailors lost without graves.','Neris stands where a nave sinks into black water. Three bells float beneath the surface, tolling without moving. “Each one remembers a soul who never came ashore.” The priest offers a moment of calm, if you can withstand the memories.',[
    spend('Offer a coin to the bells','Spend 18 gold. Remove 20 corruption and restore 5 resolve.',{gold:-18,corruption:-20,resolve:5,story:'The bells ring clear; for a moment your memories are your own.'}),
    check('Witness the drowned memories','WIS DC 16 · Success: 28 XP and heal 12 HP. Failure: gain 8 corruption.','WIS',16,{xp:28,hp:12,story:'You return from the vision with a steady pulse.'},{corruption:8,story:'A voice from the deep follows you.'}),
    spend('Take a moment of silence','Restore 4 resolve.',{resolve:4,story:'Neris closes his eyes and falls silent.'}),
    leave('Leave the sailors to their rest','The priest returns to his bells.')
  ]);
  scene('pearl-diver','trial',37,47,'The Diver’s Breath','Vara Deepwell','Pearl hunter','A pearl diver shares a challenge under impossible pressure.','Vara kneels at the edge of a pool, tightening her boots with bronze wire. “The pearls below are not precious because they are rare. They are precious because someone had to come back.” Her diving line stretches into darkness.',[
    check('Dive for the sealed pearl','CON DC 16 · Success: 30 gold, 1 draught, 24 XP. Failure: lose 12 HP.','CON',16,{gold:30,potions:1,xp:24,story:'You emerge with a sealed pearl and an old tonic.'},{hp:-12,story:'The pressure compresses your lungs painfully.'}),
    check('Guide her from the surface','DEX DC 15 · Success: 22 gold and 20 XP. Failure: lose 6 HP.','DEX',15,{gold:22,xp:20,story:'You keep her line safe while she retrieves the catch.'},{hp:-6,story:'The line lashes back across your forearm.'}),
    spend('Share provisions and rest','Spend 20 gold. Heal 14 HP and restore 3 resolve.',{gold:-20,hp:14,resolve:3,story:'Vara splits her supplies and offers you fresh air.'}),
    leave('Decline the dive','She checks the line and descends alone.')
  ]);
  scene('star-cartographer','event',49,59,'The Missing Constellation','Alnit','Celestial cartographer','A cartographer plots stars that the Spire has erased.','Alnit unfolds a map made from midnight cloth; its pinpricks of light dim as you look at them. “The summit is not the last place in the sky,” they say. “It is the last place that remembers the sky.” A tiny compass points somewhere beyond the ceiling.',[
    check('Recover the hidden star','INT DC 17 · Success: 38 XP and 30 gold. Failure: lose 5 resolve.','INT',17,{xp:38,gold:30,story:'A star reappears. Alnit pays for the revelation.'},{resolve:-5,story:'Your thoughts wander into the map’s empty space.'}),
    spend('Study celestial navigation','Spend 28 gold. Gain 1 Wisdom and 20 XP.',{gold:-28,statBoost:{stat:'WIS',amount:1},xp:20,story:'You learn to navigate by absence as well as light.'}),
    spend('Take a moment beneath the chart','Restore 5 resolve and remove 8 corruption.',{resolve:5,corruption:-8,story:'The cloth glimmers like a sky before the eclipse.'}),
    leave('Bid the cartographer farewell','Alnit rolls the chart around a small silver pin.')
  ]);
  scene('deserter','camp',49,59,'The Legionary’s Choice','Ser Kael','Starless deserter','A lone deserter shelters behind the armor racks.','Kael has removed the insignia from his silver armor. A pile of broken swords lies beside a cooking fire. “I stood watch for a king whose name I can no longer pronounce. I think I have served enough.” He gestures to a place beside the embers.',[
    spend('Share the deserter’s meal','Heal 15 HP and restore 3 resolve.',{hp:15,resolve:3,story:'Kael shares stew and a story from before the tower.'}),
    check('Learn the legion’s defenses','STR DC 17 · Success: 30 XP and 22 gold. Failure: lose 6 HP.','STR',17,{xp:30,gold:22,story:'He shows you how to pry armor apart.'},{hp:-6,story:'A heavy practice stroke knocks you backward.'}),
    spend('Buy surviving medical supplies','Spend 26 gold. Gain 3 draughts.',{gold:-26,potions:3,story:'Kael salvages some sealed battlefield supplies.'}),
    leave('Respect his solitude','Kael watches the fire as you go.')
  ]);
  scene('blind-librarian','library',49,59,'The Unwritten Index','Ossa','Blind keeper of the last archive','A blind librarian preserves books that no longer have titles.','Books turn in the air around Ossa’s chair. She reaches for them without looking. “They have erased the titles, but not the weight of the words.” A leather volume comes to rest on the table before you.',[
    spend('Study an erased discipline','Spend 28 gold. Gain 1 Intelligence and 22 XP.',{gold:-28,statBoost:{stat:'INT',amount:1},xp:22,story:'Ossa teaches you to remember what the tower forgets.'}),
    check('Read a book without words','WIS DC 17 · Success: 36 XP and remove 12 corruption. Failure: lose 4 resolve.','WIS',17,{xp:36,corruption:-12,story:'You understand the story without a single sentence.'},{resolve:-4,story:'The silence becomes too heavy.'}),
    spend('Rest among the floating volumes','Recover 5 resolve and 8 HP.',{resolve:5,hp:8,story:'Ossa closes the book as you sleep for a moment.'}),
    leave('Return the volume','Ossa hums and places it back among its fellows.')
  ]);
  scene('shadow-trader','rift',49,59,'The Merchant of Silhouettes','Vey','Trader of forbidden remnants','A strange figure trades in the shadow cast by relics.','Vey is visible only where the violet lantern fails to reach. Behind a curtain of black silk, jars hold silhouettes of things long lost. “I can give you a little of what the tower took. The price is never quite what you expect.”',[
    spend('Exchange coin for clarity','Spend 26 gold. Remove 20 corruption and restore 4 resolve.',{gold:-26,corruption:-20,resolve:4,story:'Vey returns a piece of your shadow; you feel steadier.'}),
    check('Identify the false silhouette','INT DC 17 · Success: 40 gold and 24 XP. Failure: gain 9 corruption.','INT',17,{gold:40,xp:24,story:'You expose a counterfeit shadow; Vey pays for your silence.'},{corruption:9,story:'A shadow slides into yours.'}),
    spend('Accept a dangerous payment','Gain 34 gold and 1 draught; gain 6 corruption.',{gold:34,potions:1,corruption:6,story:'The jar is warm and its coin is real, but the darkness lingers.'}),
    leave('Leave your shadow untouched','Vey disappears as the lantern flickers.')
  ]);
})();
