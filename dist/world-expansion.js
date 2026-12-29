/* Ashen Spire: Beyond the Crown · Acts IV & V. Original world and creatures. */
(() => {
  'use strict';
  const C=globalThis.SPIRE_CONTENT;
  C.acts[2].expandedDesc='The Cinder Sovereign guards an ancient seal. Beyond the crown, the Spire remembers a drowned kingdom and the nameless power at its origin.';
  C.floors[34].expandedDesc='Cinders drift through the ruined crown chamber like flakes of black snow. Beyond its shattered coronet, a waterlogged stair climbs toward a sea that should not exist.';
  C.floors[35].expandedDesc='The Cinder Sovereign claims the throne as the end of creation. But beneath the broken furnace, far older chains lead upward into a drowned kingdom.';
  C.enemies.sovereign.expandedDesc='The Sovereign rises from its throne of soot and molten armor. “You see a summit because I have commanded it.” Behind the throne, a seal of salt-white bone conceals another staircase. The real summit lies far beyond.';
  C.acts.push(
    {id:'drowned-reliquary',name:'The Drowned Reliquary',start:37,end:48,boss:'salt-leviathan',desc:'A stolen sea hangs inside the Spire. Navigate drowned halls, tidal machinery and the drowned kingdom whose memories still move with the current.'},
    {id:'starless-citadel',name:'The Starless Citadel',start:49,end:60,boss:'hollow-emperor',desc:'The sky has emptied. Climb the citadel where the Spire erases stars, histories and names, and confront the nameless ruler who bound it to the world.'}
  );
  const floors=[
    ['Saltwash Causeway','The broken seal opens onto a tidal chamber. Surf breaks against a causeway suspended far above the earth; each retreat of the water reveals the steps to a different gate.'],
    ['Sunken Bell Tower','Bronze bells hang in a drowned tower. As the tide rises, they toll in deep slow notes that vibrate through the stones beneath your boots.'],
    ['Drowned Cloister','Columns emerge from black water in the remains of a cloister. The mosaics depict pilgrims carrying lamps toward an island that seems to have been scratched from history.'],
    ['Pearl Sepulcher','Ivory shells and pale pearls cover the walls of a flooded crypt. A thousand empty niches bear the same carved symbol of an open eye beneath a wave.'],
    ['Lantern Reef','Bright spectral coral grows through the vaulted passage. Azure lights drift between the branches, and the waters beyond the reef are terrifyingly still.'],
    ['Blackwater Lock','Huge iron floodgates carve the drowned halls into compartments. A chain of pressure gauges rises and falls as water pours through channels overhead.'],
    ['Abyssal Gardens','Bioluminescent kelp shivers in a current with no source. Its narrow pathways isolate glimmering pools filled with things that have forgotten daylight.'],
    ['Vessel Graveyard','Broken ships hang from rafters in a cavernous vault, their hulls split against the dark stone. Rope bridges connect their cabins to the next chamber.'],
    ['Pressure Sanctum','Rust-dark valves, iron pipes and cracked brass windows surround a chamber that once kept the sea at bay. The machinery groans like a creature struggling for breath.'],
    ['Tide-Scribe Library','Waterlogged shelves lean around a central blue rune. When the current shifts, submerged tablets surface long enough to reveal unsteady names and dates.'],
    ['Leviathan’s Chain','A gargantuan anchor chain crosses a chasm of dark water. Each link is the size of a gatehouse, and the chain moves ever so slightly toward the throne above.'],
    ['Throne Beneath the Waves','The drowned kingdom’s last throne stands amid a ring of extinct coral. Chains slope from its base into an abyss, drawing something immense and ancient toward the light.'],
    ['Ashless Observatory','There are no stars beyond the shattered lens. The observatory’s charts instead record empty places where stars once burned; its instruments point inward toward the Spire.'],
    ['Silent Orrery','Planets of dark stone drift between the teeth of enormous broken gears. The room is completely silent, even when its mechanisms grind against each other.'],
    ['Star-Silk Passage','Glittering threads span a ruined corridor like a web of fallen constellations. Each strand vibrates with a sound you almost recognize from childhood.'],
    ['Midnight Conservatory','Black glass flowers rise from dry beds under violet lamps. They bloom only in the absence of light, leaving a thin trail of dust behind every movement.'],
    ['Moonbone Bridge','A pale fossil forms an impossible arch over the void. Tiny staircases climb its ridges; etched names disappear from the stone before you can finish reading them.'],
    ['Lanternless Barracks','Empty racks of black armor line a hall built without windows. The soldiers’ insignia have been rubbed away, and every blade is pointed at the door.'],
    ['Astral Ossuary','Cosmic bones lie in niches carved into the walls. Fractured ribs curve over rings of pale starlight, forming cages for things without bodies.'],
    ['Eclipse Archive','Floating books turn beneath the shadow of an eclipse. Pages peel away and dissolve into dust, taking whole histories with them each time the light dims.'],
    ['The Null Engine','The Spire’s final machinery drinks the light from passing lanterns. Dark conduits converge on a central void; the air itself seems to grow thinner in its presence.'],
    ['Throne of Empty Names','Ancient crowns rot beside red banners that bear no sigils. Each seat faces an empty mirror, and your own reflection flickers in the polished floor.'],
    ['The Last Stair','A stair disappears upward through inverted heavens. Every step leaves the world further behind until even the memory of the earth feels uncertain.'],
    ['The Starless Apex','At the true summit of the Spire, a vast chamber opens around a throne beneath a permanent eclipse. The name of the power seated here has been erased from every book.']
  ];
  C.floors.push(...floors.map(([name,desc],index)=>({name,desc,art:'art/floor-v7-'+(index+37)+'.webp'})));
  const foe=(id,name,desc,kind,minFloor,maxFloor,hp,ac,attack,die,pattern,enragedPattern)=>[id,{
    name,desc,kind,minFloor,maxFloor,hp,ac,attack,die,pattern,...(enragedPattern?{enragedPattern}:{}),
    expandedOnly:true,legacyMinFloor:null,legacyMaxFloor:null,art:'art/enemy-v7-'+id+'.webp'
  }];
  Object.assign(C.enemies,Object.fromEntries([
    foe('brine-revenant','Brine Revenant','An ancient knight staggers from the shallows. Barnacles stud its rusted armor, and its sword drips a brine that whispers the names of those it has drowned.', 'normal',37,44,79,16,9,10,['strike','heavy','strike','dread']),
    foe('anchor-wraith','Anchor Wraith','A shipmaster’s ghost trails a vast anchor and coils of spectral chain. It points toward your lantern, and the black water opens around its feet.', 'normal',37,48,84,16,9,8,['dread','strike','heavy','strike']),
    foe('pearl-eater','Pearl Eater','Tottering on enormous claws, a shell-armored scavenger shields its pearl-lined joints with plates of carved ivory. A spray of sharp shards precedes each charge.', 'normal',37,45,88,17,9,10,['heavy','strike','strike','heavy']),
    foe('drowned-cantor','Drowned Cantor','A priest in sea-worn vestments raises a crown of broken bells. Its silent hymn steals courage first, then lashes the room with rotting silver chimes.', 'normal',40,48,88,16,10,8,['dread','dread','strike','heavy']),
    foe('silt-stalker','Silt Stalker','An amphibious hunter presses close to the murk before darting from pillar to pillar. Its blade-like fins leave shimmering trails on the water’s surface.', 'normal',39,48,76,17,10,10,['strike','strike','strike','heavy']),
    foe('tide-automaton','Tide Automaton','A brass diver, covered in verdigris, awakens with a burst of steam. Heavy pressure valves snap open as its ancient mechanism churns into battle.', 'elite',42,47,133,17,10,10,['heavy','strike','dread','heavy']),
    foe('abyssal-sentinel','Abyssal Sentinel','A towering knight wields a trident chipped by millennia of salt. Its visor conceals a blue abyss, and every measured swing sends ripples through stone.', 'elite',37,47,121,17,10,10,['heavy','dread','strike','heavy']),
    foe('salt-leviathan','The Salt Leviathan','The throne’s chains draw an immense armored serpent from the abyss. Its voice is the crash of a hundred sunken gates: “The sea remembers what the crown forgot.” It coils around the final pillar of the drowned kingdom.', 'boss',48,48,195,17,10,10,['heavy','strike','dread','heavy'],['dread','heavy','strike','heavy']),
    foe('void-scrivener','Void Scrivener','A hooded phantom writes in ink that drains color from everything it touches. Its tendrils weave forgotten letters into barbs aimed at your heartbeat.', 'normal',49,57,106,17,10,10,['dread','strike','dread','heavy']),
    foe('starless-hound','Starless Hound','The shape of a canine is revealed only by thin silver light around its edges. It circles without a footfall, then leaps where the lantern fails to shine.', 'normal',49,59,95,18,10,10,['strike','strike','heavy','strike']),
    foe('moonbone-stalker','Moonbone Stalker','A skeletal feline slinks along a fossil rib, its crescent-shaped claws glinting. Bones interlock and snap before each lunging strike.', 'normal',49,59,98,17,11,10,['heavy','strike','heavy','strike']),
    foe('eclipse-monk','Eclipse Monk','A faceless ascetic folds its hands beneath a dark halo. Every motion forms a circle, and each perfectly timed strike draws the room closer to night.', 'normal',50,59,111,18,10,10,['strike','heavy','dread','strike']),
    foe('null-weaver','Null Weaver','A cosmic arachnid spins shimmering strands from its many limbs. Its web tugs at memories, resolve and the very light between the stars.', 'normal',53,59,118,17,11,10,['dread','heavy','dread','strike']),
    foe('crown-eater','Crown Eater','Black crystalline shards knit together into the silhouette of a man. Each crown it devours becomes another jagged point of armor, and the throne behind it shakes as it advances.', 'elite',53,59,160,18,11,10,['heavy','strike','strike','dread']),
    foe('astral-colossus','Astral Colossus','A giant black stone construct blocks the last bridge. Tiny pinpricks of white light pulse beneath its cracked surface, lighting the joints of its enormous fists.', 'elite',49,59,147,18,11,12,['heavy','strike','dread','heavy']),
    foe('hollow-emperor','The Hollow Emperor','An armored figure stands beneath the eclipse. Instead of a face, a perfect circle of nothing occupies its helm. “All names are borrowed. All crowns are temporary.” The true master of the Spire raises a blade of unwritten histories.', 'boss',60,60,230,18,11,12,['strike','dread','heavy','heavy','strike'],['heavy','dread','heavy','dread','strike'])
  ]));
  C.enemies['salt-leviathan'].intentNames={strike:'Riptide Lash',heavy:'Crushing Tide',dread:'Drowned Memory'};
  C.enemies['hollow-emperor'].intentNames={strike:'Nameless Blade',heavy:'Eclipse Sentence',dread:'Unwritten Mandate'};
})();
