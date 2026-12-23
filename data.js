/* Lanternspire: everything that has a name on floors 11 to 100. Skills, paths, gear, blessings, monsters and the floors themselves.
   What each thing does in a fight is in power.js. */
(function (root) {
  const LS = root.LS || require('./tower.js');
  const { HEROES, SKILLS, GEAR, MON, FLOORS, BIG } = LS;

  /* ---------- skills. job.s: shared, job.a and job.b: the two paths, number 4 is the mastery at level 50 ---------- */
  const SK = {
    "warden.s0": ["Snack break", "When a fight ends, heals 15% health"],
    "warden.s1": ["Door holder", "Monsters that walk past Joma within 2 tiles are slowed right down"],
    "warden.s2": ["Second helping", "Once a floor, gets back up with 40% health"],
    "warden.a0": ["Take my share", "Takes 30% of the damage meant for friends within 2 tiles"],
    "warden.a1": ["Wide shield", "Friends within 2 tiles take 60% less from anything thrown, shot or spat"],
    "warden.a2": ["Immovable", "Can’t be pushed, pulled or slowed. Friends nearby can’t either"],
    "warden.a3": ["Last one up", "Takes 60% less damage while any friend is sitting down"],
    "warden.a4": ["Dinner guest", "Once a fight, a hit that would knock out a friend does nothing instead"],
    "warden.b0": ["Hot pan", "Every hit Joma takes adds 5% attack, up to 50%, until the fight ends"],
    "warden.b1": ["Clang", "Every 3rd hit stuns for 1s"],
    "warden.b2": ["Throw the shield", "Every 6s, the shield flies through 3 monsters and comes back"],
    "warden.b3": ["Hungry", "The less health Joma has, the faster Joma hits, up to 60%"],
    "warden.b4": ["All you can eat", "Beating a monster heals 12% and resets every wait"],
    "archer.s0": ["I said left", "The party sees 2 tiles further ahead"],
    "archer.s1": ["Told you so", "+25% damage for 6s after a friend steps on a trap"],
    "archer.s2": ["The twelfth arrow", "Once a floor, when a friend is about to sit down, one arrow hits the attacker for 6 times damage"],
    "archer.a0": ["Hold your breath", "Shoots 40% slower, for 110% more damage"],
    "archer.a1": ["Weak spot", "Every 4th shot ignores armor"],
    "archer.a2": ["Through and through", "Arrows pass through the target and hit whoever is behind"],
    "archer.a3": ["Quiet, please", "Does 70% more damage when no monster is within 3 tiles"],
    "archer.a4": ["Eleven", "Every 11th arrow does 10 times damage"],
    "archer.b0": ["Grumble", "Shoots 4% faster with each shot at the same monster, up to 40%"],
    "archer.b1": ["Bounce", "Arrows bounce to one more monster for half damage"],
    "archer.b2": ["And another thing", "Beating a monster fires 2 free arrows"],
    "archer.b3": ["Complaint storm", "Each different monster hit in a fight adds 9% attack speed"],
    "archer.b4": ["Final complaint", "At the start of a fight, shoots for free for 5s at double speed"],
    "lamp.s0": ["Travel light", "The party sees 2 tiles further into the fog"],
    "lamp.s1": ["Sing-along", "After winning a fight, the whole party moves 20% faster for 10s"],
    "lamp.s2": ["It’s cosy in here", "On dark floors, or standing in shadow, Jon does 40% more damage"],
    "lamp.a0": ["Oops", "Fireballs hit 1 tile wider"],
    "lamp.a1": ["Wildfire", "Burning monsters set their neighbours alight"],
    "lamp.a2": ["Ta-da!", "Every 4th fireball is triple size"],
    "lamp.a3": ["Warm welcome", "Every fireball leaves the ground burning for 5s"],
    "lamp.a4": ["Eyebrows", "Every blast makes the next one 10% bigger until the fight ends"],
    "lamp.b0": ["Little friend", "A small light flies ahead and clears the fog"],
    "lamp.b1": ["Bright idea", "Monsters standing in the light do 20% less damage"],
    "lamp.b2": ["Leave a light on", "Flares last twice as long, and heal friends standing in them"],
    "lamp.b3": ["Good morning!", "At the start of a fight, monsters in the light are stunned for 1.5s"],
    "lamp.b4": ["Everybody shine", "While Jon stands, the whole party hits 20% harder and heals 20% more"],
    "bell.s0": ["Rule one", "Nobody gets lost: friends who are far away come back at once when a fight starts"],
    "bell.s1": ["Listen", "Ringing the bell shows where every monster nearby is hiding"],
    "bell.s2": ["Buddy system", "When a friend drops below 30% health, both take half damage for 4s"],
    "bell.a0": ["New rule!", "Each fight, gives the party a rule for 10s: faster, tougher or stronger"],
    "bell.a1": ["In charge", "Rules last the whole fight, and two can run at once"],
    "bell.a2": ["Everybody ready?", "Everyone’s big move starts each fight 30% charged"],
    "bell.a3": ["Because I said so", "Every 10s, the strongest monster stops and does nothing for 3s"],
    "bell.a4": ["Rule two", "All three rules at once, always"],
    "bell.b0": ["LOUDER", "The bell also does damage, to everyone it reaches"],
    "bell.b1": ["Crack", "Monsters hit by the bell lose 25% of their armor"],
    "bell.b2": ["Ding ding", "The bell rings twice"],
    "bell.b3": ["Supper time", "Each monster the bell hits heals the party a little"],
    "bell.b4": ["Heard it upstairs", "The bell reaches the whole room"],
    "dancer.s0": ["Small", "Runs 25% faster, and water, honey and ice never slow Liam down"],
    "dancer.s1": ["Pockets", "Finds one extra thing on every floor. It might even be useful"],
    "dancer.s2": ["Not scared", "Can’t be scared, blinded or put to sleep. Hits 20% harder on dark floors"],
    "dancer.a0": ["Run away!", "After a bonk from behind, can’t be hit for 1s"],
    "dancer.a1": ["Where’s Liam?", "Every 6s, monsters forget about Liam for 3s"],
    "dancer.a2": ["Again!", "Beating a monster makes Peekaboo ready at once"],
    "dancer.a3": ["Mine!", "Every 8s, takes a monster’s armor or weapon away"],
    "dancer.a4": ["Everywhere", "Peekaboo hits two monsters at once"],
    "dancer.b0": ["No no no", "Hits 6% faster with every hit, up to 60%"],
    "dancer.b1": ["Floor time", "Every 7s, lies down and kicks, hitting everything around"],
    "dancer.b2": ["Won’t", "Can’t be stunned, slowed or picked up"],
    "dancer.b3": ["Too loud", "During a tantrum, monsters nearby do 25% less damage"],
    "dancer.b4": ["NO!", "Once a fight, simply refuses to sit down for 6s"],
    "mender.s0": ["Drink some water", "Between fights, the party slowly heals"],
    "mender.s1": ["Perfectly ordinary", "Monsters don’t notice her until she acts"],
    "mender.s2": ["I know a way", "She remembers roughly where the stairs are, so the party finds them sooner"],
    "mender.a0": ["Too much", "Healing past full turns into a shield"],
    "mender.a1": ["Gently", "Friends healed in the last 3s take 15% less damage"],
    "mender.a2": ["Two of everything", "Mend also heals a second friend"],
    "mender.a3": ["Stay up", "Get up, dear works three times a floor"],
    "mender.a4": ["Still here", "While she stands, friends sit down 3s late, and healing can save them"],
    "mender.b0": ["Slip", "Every heal also hits the nearest monster with light"],
    "mender.b1": ["That was odd", "Every other fight, one small ordinary monster simply goes home"],
    "mender.b2": ["Bright", "Monsters hit by her light do 20% less damage"],
    "mender.b3": ["I remember this", "Spikes switch themselves off"],
    "mender.b4": ["Do not make me stand up", "When the party is below half health, her light does triple damage"],
  };
  const PATHS = {"warden": {"a": ["The Wall", "Protect everybody"], "b": ["The Frying Pan", "Hit back, hard"]}, "archer": {"a": ["One Shot", "Fewer arrows, huge hits"], "b": ["Every Shot", "An arrow for everyone"]}, "lamp": {"a": ["Big Fire", "Bigger, louder, warmer"], "b": ["Small Light", "Light that helps"]}, "bell": {"a": ["The Boss", "Tell everyone what to do"], "b": ["The Loud One", "Ring it louder"]}, "dancer": {"a": ["Trouble", "In, bonk, gone"], "b": ["Tantrum", "No nap. No mercy"]}, "mender": {"a": ["Kind Hands", "Nobody falls"], "b": ["Old Power", "Let a little slip"]}};
  const GREAT = {"warden": "The shield also covers friends within 2 tiles", "archer": "Fires a second time after one second", "lamp": "Everyone it lights up is stunned for 1s", "bell": "Every friend’s big move also charges by 25%", "dancer": "Every monster hit drops something", "mender": "Lifts everyone who has sat down"};
  const RARE_WEAPON = [
    ["Bouncing", "Every 4th hit bounces to a second monster"],
    ["Warm", "Hits set monsters on fire for 3s"],
    ["Chilly", "Hits slow monsters by 20%"],
    ["Heavy", "10% chance to stun for 1s"],
    ["Sneaky", "+30% damage from behind"],
    ["Greedy", "Beaten monsters drop 25% more gold"],
    ["Eager", "The first hit of a fight does triple damage"],
    ["Patient", "+5% damage every 5s of a fight, up to 30%"],
    ["Tidy", "+40% damage to monsters under 30% health"],
    ["Brave", "+25% damage to bosses and named monsters"],
    ["Lively", "Big move charges 25% faster"],
    ["Night-loving", "+30% damage on dark floors"],
  ];
  const RARE_ARMOR = [
    ["Prickly", "Whoever hits it gets hurt a little"],
    ["Cosy", "Heals 1% health a second between fights"],
    ["Padded", "Traps do 60% less damage"],
    ["Lucky", "10% chance to take no damage at all"],
    ["Stubborn", "Under 30% health, takes 30% less damage"],
    ["Glowing", "Carries a small light of its own"],
    ["Quiet", "Monsters choose somebody else first"],
    ["Fireproof", "Fire does 70% less damage"],
    ["Woolly", "Can’t be slowed or frozen"],
    ["Generous", "Healing on this hero also heals a neighbour"],
    ["Quick", "Moves 25% faster"],
    ["Tall-collared", "Can’t be poisoned or silenced"],
  ];
  const RARE_CHARM = [
    ["Compass", "The party sees 1 tile further into the fog"],
    ["Whistle", "Friends within 2 tiles act 6% faster"],
    ["Button", "Finds more gold in chests"],
    ["Magnifying glass", "Spots traps and hidden rooms from further away"],
    ["Friendship bracelet", "+4% damage for each friend still standing"],
    ["Sweet", "Heals 20% once, when health first drops below half"],
    ["Marble", "Dodges one hit every 8s"],
    ["Candle stub", "Dark floors are only half as dark"],
    ["Old key", "Opens one locked chest a floor for free"],
    ["Feather", "Never sets off floor traps"],
    ["Ember", "Burning lasts twice as long"],
    ["Tiny drum", "Beating a monster charges the big move by 8%"],
  ];
  const RARE_FROM = {"Warm": 1, "Chilly": 1, "Sneaky": 1, "Greedy": 1, "Patient": 1, "Tidy": 1, "Prickly": 1, "Cosy": 1, "Padded": 1, "Quiet": 1, "Fireproof": 1, "Quick": 1, "Compass": 1, "Button": 1, "Magnifying glass": 1, "Sweet": 1, "Candle stub": 1, "Ember": 1, "Bouncing": 2, "Brave": 2, "Woolly": 2, "Glowing": 2, "Whistle": 2, "Feather": 2, "Heavy": 3, "Tall-collared": 3, "Old key": 3, "Lively": 4, "Stubborn": 4, "Tiny drum": 4, "Night-loving": 5, "Generous": 5, "Friendship bracelet": 5, "Eager": 6, "Lucky": 6, "Marble": 6};
  const LEGENDS = [
    ["The Handsome Bucket", "armor", "warden", "Monsters can’t stop looking at it. Every monster in the room attacks Joma, who takes 25% less damage"],
    ["Tuesday’s Sandwich", "charm", "warden", "Heals Joma to full once a fight. Nobody asks how old it is"],
    ["Door", "armor", "warden", "It’s a door. Blocks every hit from the front for the first 5s of a fight"],
    ["Dennis", "weapon", "warden", "A rock, tied to a stick. Hits half as often, and everything it hits falls over"],
    ["The Bigger Half", "charm", "warden", "When Joma heals, the most hurt friend heals for the same"],
    ["Complaint Bow", "weapon", "archer", "Every line Jasper complains makes the next arrow 50% stronger"],
    ["Arrow That Comes Back", "weapon", "archer", "Each arrow hits again on its way home. Jasper hates fetching"],
    ["Earplugs", "armor", "archer", "Can’t be silenced or stunned, and gains 10% damage for every friend who is talking"],
    ["Gregory’s Nest", "armor", "archer", "The paper bird fights too, pecking at whoever Jasper is aiming at"],
    ["Do Not Disturb", "charm", "archer", "Standing alone gives +60% damage. Standing next to Liam gives +80%, and Jasper won’t say why"],
    ["Matchstick, Large", "weapon", "lamp", "Fireballs are twice as big, and singe Jon a little each time"],
    ["Humphrey’s Hat", "armor", "lamp", "The first big monster of each floor likes the hat, and fights on your side for 10s"],
    ["Pocket Sunrise", "charm", "lamp", "Once a floor, clears the fog everywhere for 10s and dazzles whatever was hiding"],
    ["Loud Trousers", "armor", "lamp", "Every spell also dazzles monsters nearby for 1s"],
    ["Song Sheet", "charm", "lamp", "Jon sings through fights. Everyone’s big move charges 30% faster, except Jasper’s, which charges 50% faster"],
    ["Rule Book, Volume Nine", "charm", "bell", "Every floor has a new rule that helps. It is explained at length"],
    ["The Very Official Whistle", "charm", "bell", "Friends’ big moves go off together, for 30% more damage"],
    ["Crown, Second Best", "armor", "bell", "Luka and everyone behind Luka take 20% less damage"],
    ["Doorbell", "weapon", "bell", "Between fights it rings, and one monster comes to see who it is. Alone, and half asleep"],
    ["Papa’s Hat", "armor", "bell", "Too big. When Luka would sit down, it falls over Luka’s eyes, and nothing can hit Luka for 5s"],
    ["The Other Spoon", "weapon", "dancer", "Two spoons. Hits twice. Monsters hold a meeting about it"],
    ["Frog", "charm", "dancer", "Lives in the pocket. Every 6s it jumps out and swallows a small monster"],
    ["Big Boots", "armor", "dancer", "Every step splashes. Monsters nearby are slowed and soaked"],
    ["Blanket", "armor", "dancer", "Under the blanket, nobody can see Liam. Hits from under it do triple damage"],
    ["Sticky", "charm", "dancer", "Everything Liam bonks sticks to the next monster, and they share the damage"],
    ["A Normal Hat", "armor", "mender", "Hides the halo. Monsters never attack her first, and her first heal each fight is triple"],
    ["Overflowing Teacup", "charm", "mender", "Extra healing spills to whoever needs it most"],
    ["Unsent Letter", "charm", "mender", "When a friend sits down, everyone else is healed by 30%"],
    ["Borrowed Star", "weapon", "mender", "Every heal drops a small star on a monster"],
    ["Instructions for Humans", "weapon", "mender", "Heals 40% more on friends who are eating, sleeping or arguing"],
  ];
  const ANCIENTS = [
    [10, "Wick’s Snuffer", "charm", "Wick", "Every 12s, puts out one monster’s power: no magic, no armor, no special move"],
    [20, "Barley’s Ladle", "charm", "Barley", "Healing one hero feeds the whole party a little"],
    [30, "Posy’s Satchel", "charm", "Posy", "Passes any help this hero receives to one more friend"],
    [40, "Quill’s Spectacles", "charm", "Quill", "Knows every monster’s weak spot: the whole party does 15% more damage to anything it has met before"],
    [50, "The Quiet", "armor", "Wren", "For the first 4s of a fight, monsters can’t use special moves"],
    [60, "Silvie’s Mirror", "charm", "Silvie", "Once a floor, copies the last big move a friend used"],
    [70, "Five More Minutes", "charm", "Lukrecia", "Once a floor, when the whole party would lose, time stops for monsters for 3s and everyone gets up with a little health"],
    [80, "Not Fine", "armor", "Jon", "The more hurt the wearer is, the more the others look after them: friends nearby act up to 70% faster, and the wearer takes up to 30% less damage"],
    [90, "Supper Bell", "charm", "Mama and Papa", "When anyone sits down, everyone else runs to them and gains a shield. Rings by itself"],
  ];
  const SETS = [
    ["warden", "The Full Kitchen", ["The Good Pan", "Apron of Many Pockets", "Pot Lid"], "+20% health, and Joma snacks for 2% health a second", "Every 15s Joma cooks in the middle of the fight. Friends nearby eat, and heal 20%"],
    ["archer", "Leave Me Alone", ["The Pointed Remark", "Cloak With a Very High Collar", "No Entry Sign"], "+20% attack speed", "Monsters that come near Jasper are pushed away, and Jasper’s arrows never miss them"],
    ["lamp", "Party Clothes", ["Sparkler", "Coat of Too Many Colours", "Confetti"], "+30% fire size", "Every beaten monster goes off like a firework and hurts the others"],
    ["bell", "The Royal Outfit", ["Sceptre of Bossing", "Towel of State", "Medal for Being First"], "Bell skills come back 20% faster", "While Luka stands, nobody in the party can be stunned, scared or confused"],
    ["dancer", "Bath Night", ["Rubber Duck", "Hooded Towel", "Bubbles"], "+20% dodge", "Bubbles float off Liam. A bubble that touches a monster lifts it up, helpless, for 2s"],
    ["mender", "A Perfectly Ordinary Outfit", ["Ordinary Stick", "Ordinary Cardigan", "Ordinary Brooch"], "+20% healing", "Once a fight she forgets to pretend: for 5s the party can’t sit down"],
  ];
  const SET_FLOORS = {"warden": [13, 22, 33], "bell": [16, 27, 38], "dancer": [24, 36, 47], "lamp": [31, 44, 55], "archer": [42, 53, 64], "mender": [58, 67, 77]};
  const LEGEND_FLOORS = [5, 8, 12, 15, 18, 21, 25, 28, 32, 35, 37, 41, 45, 48, 51, 54, 57, 61, 65, 68, 71, 74, 76, 79, 81, 84, 86, 88, 91, 94];
  const EARLY = ["Papa’s Hat", "Dennis", "Arrow That Comes Back", "Loud Trousers", "Frog", "Unsent Letter"],
    LATE = ["Tuesday’s Sandwich", "Complaint Bow", "Pocket Sunrise", "The Very Official Whistle", "The Other Spoon", "A Normal Hat"];
  // blessings from the lantern: [name, text, kind, first chapter]. They last until the next boss is beaten
  const LANTERN = {
    wick: ['Long wick', 'The light reaches 1 tile further', 'light', 1],
    sight: ['Far sight', 'See monsters from far away, even through the fog', 'light', 1],
    fdark: ['Friendly dark', 'Dark floors are as easy to see as any other, and have 30% more gold', 'light', 5],
    last: ['Last drop', 'When only one hero is left standing, the lantern flares: they are twice as fast for 15s', 'light', 6],
    mothf: ['Moth friends', 'Moths on the lantern make the light bigger, not smaller', 'light', 2],
    warm: ['Warm hearts', 'Everyone has 6% more health', 'party', 1],
    elbows: ['Sharp elbows', 'Everyone hits 5% harder', 'party', 1],
    shoes: ['Good shoes', 'Walks 15% faster between fights', 'party', 1],
    early: ['Early start', 'Every fight charges everyone’s big move by 20% right away', 'party', 3],
    breakfast: ['Big breakfast', 'In the first fight of a floor, everybody gets one more chance before sitting down', 'party', 4],
    hands: ['Handshake', 'Heroes standing side by side take 10% less damage', 'party', 1],
    second: ['Second wind', 'The first hero to sit down on each floor gets back up', 'party', 6],
    temper: ['Bad temper', 'When a hero sits down, the others hit 25% harder for 10s', 'party', 3],
    whisper: ['Whisper', 'Monsters notice the party later', 'path', 1],
    nose: ['Good nose', 'The party finds the way up sooner', 'path', 1],
    boot: ['Lucky boot', 'The first spikes on each floor don’t work', 'path', 1],
    magpie: ['Magpie', 'One extra treasure for every floor you clear', 'treasure', 2],
    pockets: ['Deep pockets', 'Chests hold 25% more gold', 'treasure', 3],
    coals: ['Warm coals', 'Melting things gives 50% more embers', 'treasure', 2],
    keepers: ['Finders keepers', 'If the party loses, it keeps the best thing it found', 'treasure', 1],
    dare: ['Dare', 'Monsters hit 15% harder. Twice as much gold, and an extra treasure', 'risk', 5],
    heavy: ['Heavy lantern', 'The light reaches 2 tiles less. The party hits 20% harder', 'risk', 4],
    glass: ['Glass heroes', '12% less health. Big moves charge almost twice as fast', 'risk', 7],
  };
  const WINDOW = [
    [10, "Wick", ["Snuffed", "Monsters start the first fight of each floor confused for 2s. From floor 50, every fight"], ["Trimmed wick", "Dark floors are as bright as normal ones"]],
    [20, "Barley", ["Fresh bread", "The party starts each floor with a shield worth 10% of health"], ["Packed lunch", "Once a floor, halfway up, everyone heals 25%"]],
    [30, "Posy", ["Special delivery", "The post brings one extra treasure for every floor you clear"], ["Return to sender", "The first shot at each hero in a fight goes back to whoever fired it"]],
    [40, "Quill", ["Footnotes", "Half of every map is already drawn when you arrive"], ["Overdue", "The longer a fight lasts, the more every hit hurts, up to 24%"]],
    [50, "Wren", ["Hush now", "Special monsters use their moves half as often"], ["Loud enough", "Every ring of Luka’s bell also charges everyone’s big move by 5%"]],
    [60, "Silvie", ["Reflection", "Once a fight, a mirror copy of the strongest hero helps for 8s"], ["Clear glass", "Hidden spikes are always shown, and every second floor has an extra treasure"]],
    [70, "Lukrecia", ["Good night", "On every floor, one group of monsters has already gone home"], ["Good morning", "Everyone starts each floor with their big move ready"]],
    [80, "Jon", ["Honest", "Heroes under half health get 25% more healing"], ["Everybody sing", "When three big moves go off within 6s, a fourth one is free"]],
    [90, "Mama and Papa", ["A light in every window", "Every floor starts with half its fog already gone"], ["Wash your hands", "Nothing bad lasts longer than 2s on anyone"]],
  ];
  const SHARED_AT = [14, 23, 34],
    PATH_AT = [10, 18, 28, 40],
    MASTER_AT = 50,
    GREAT_AT = 45;
  Object.assign(SKILLS, SK);
  for (const j in HEROES) {
    // the two paths get their proper names. What they gave from the start stays
    const o = HEROES[j].paths;
    for (const p of ['a', 'b']) o[p] = [PATHS[j][p][0], PATHS[j][p][1] + '. ' + o[p][1]];
  }
  // [skill, level it opens at] for one hero, with the path if it is chosen
  const skillList = (job, path) => [
    ...HEROES[job].skills.map((k, i) => [k, LS.SKILL_AT[i]]),
    ...SHARED_AT.map((l, i) => [`${job}.s${i}`, l]),
    ...(path ? PATH_AT.map((l, i) => [`${job}.${path}${i}`, l]) : []),
  ].sort((a, b) => a[1] - b[1]);

  /* ---------- gear. A name like blade@5~Warm holds everything there is to know: what it is, its strength, and its extra ---------- */
  const MATERIAL = ['Iron', 'Copper', 'Folded', 'Leather-bound', 'Frosted', 'Glass', 'Star-tin', 'Fairground', 'Homemade', 'Lamplit'];
  const BASE = {
    blade: ['Sword', 'blade', { atk: 1 }],
    bow: ['Bow', 'bow', { atk: 1 }],
    staff: ['Staff', 'staff', { atk: 1 }],
    spoon: ['Spoon', 'spoon', { atk: 1 }],
    bell: ['Bell', 'bell', { atk: 1 }],
    coat: ['Coat', 'armor', { hp: 1 }],
    mail: ['Mail', 'armor', { hp: 0.8, def: 0.12 }],
    cloak: ['Cloak', 'armor', { hp: 0.85, hide: 1 }],
    ring: ['Ring', 'charm', { atk: 0.4, hp: 0.15 }],
    boots: ['Boots', 'charm', { fast: 0.1, hp: 0.2 }],
    stone: ['Heart stone', 'charm', { regen: 1, hp: 0.25 }],
  };
  const TOPS = 21;
  // how strong the things on a floor are. Embers can take one step more
  const strengthAt = (f) => (f <= 10 ? (f >= 8 ? 3 : f >= 4 ? 2 : 1) : Math.max(3, Math.ceil(f / 5)));
  const chapterOf = (f) => Math.min(10, Math.ceil(f / 10));
  function stats(b, s, k = 1) {
    const o = {};
    if (b.atk) o.atk = Math.max(1, Math.round(3.4 * s * b.atk * k));
    if (b.hp) o.hp = Math.round(27 * s * b.hp * k);
    if (b.regen) o.regen = +(0.45 * s * k).toFixed(1);
    for (const q of ['def', 'hide', 'fast', 'range', 'back', 'sticky', 'ring', 'heal', 'burn', 'lens', 'light', 'gold', 'slow']) if (b[q]) o[q] = b[q];
    return o;
  }
  const PCT = (v) => Math.round(v * 100) + '%';
  function effectText(e) {
    const t = [];
    if (e.atk) t.push(`+${e.atk} attack`);
    if (e.hp) t.push(`+${e.hp} health`);
    if (e.def) t.push(`-${PCT(e.def)} damage taken`);
    if (e.fast) t.push(`acts ${PCT(e.fast)} faster`);
    if (e.regen) t.push(`heals ${e.regen} a second`);
    if (e.hide) t.push('monsters look for others first');
    if (e.range) t.push(`+${e.range} range`);
    if (e.back) t.push(`hits from behind +${PCT(e.back)}`);
    if (e.heal) t.push(`healing +${PCT(e.heal)}`);
    if (e.sticky) t.push('every hit slows');
    if (e.ring) t.push('Toll stuns longer');
    if (e.burn) t.push('hits set monsters on fire');
    if (e.lens) t.push('sees through thick fog');
    if (e.light) t.push('carries a small light');
    if (e.gold) t.push(`chests give ${PCT(e.gold)} more gold`);
    if (e.slow) t.push('the party walks slower');
    return t.join(', ');
  }
  const WKIND = { warden: 'blade', archer: 'bow', lamp: 'staff', bell: 'bell', dancer: 'spoon', mender: 'staff' };
  const partOf = (id) => ({ base: id.split('@')[0], s: +(id.split('@')[1] || '0').split('~')[0], x: id.split('~')[1] || null });
  // [name, kind, price, text, effects, strength, rarity, what power.js calls it, whose it is, what makes it special]
  function gearOf(id) {
    if (!id.includes('@')) return undefined;
    const { base, s, x } = partOf(id);
    if (!(s > 0 && s <= TOPS)) return undefined;
    const make = (name, kind, b, k, rar, fx, job, note) => {
      const e = stats(b, s, k),
        t = effectText(e);
      return [name, kind, Math.round(30 * s * (1 + 0.1 * s) * [1, 1.35, 1.8, 2.4, 3][rar]), t.charAt(0).toUpperCase() + t.slice(1) + (note ? '. ' + note : ''), e, s, rar, fx, job, note];
    };
    if (base.startsWith('U:')) {
      // something from the first floors, made stronger by Wick
      const o = GEAR[base.slice(2)];
      if (!o) return undefined;
      const e = { ...o[4] },
        d = s - o[5];
      if (e.atk || slotKind(o[1]) === 'weapon') e.atk = Math.round((e.atk || 0) + 3.4 * d);
      if (e.hp) e.hp = Math.round(e.hp + 27 * d);
      if (e.regen) e.regen = +(e.regen + 0.45 * d).toFixed(1);
      if (slotKind(o[1]) === 'charm' && !e.regen) e.hp = Math.round((e.hp || 0) + 8 * d);
      const t = effectText(e);
      return [o[0], o[1], Math.round(o[2] + 60 * d), t.charAt(0).toUpperCase() + t.slice(1), e, s, 0, null, null, null];
    }
    if (base.startsWith('L:')) {
      const l = LEGENDS.find((q) => q[0] === base.slice(2));
      if (!l) return undefined;
      const k = l[1] === 'weapon' ? WKIND[l[2]] : l[1];
      return make(l[0], k, l[1] === 'weapon' ? { atk: 1 } : l[1] === 'armor' ? { hp: 1 } : { atk: 0.4, hp: 0.3 }, 1.15, 3, l[0], l[2], l[3]);
    }
    if (base.startsWith('A:')) {
      const a = ANCIENTS.find((q) => q[0] === +base.slice(2));
      return a && make(a[1], a[2], a[2] === 'armor' ? { hp: 1 } : { atk: 0.4, hp: 0.3 }, 1.1, 4, a[1], null, a[4]);
    }
    if (base.startsWith('S:')) {
      const [job, i] = base.slice(2).split('.'),
        S = SETS.find((q) => q[0] === job);
      if (!S || !S[2][i]) return undefined;
      const kind = [WKIND[job], 'armor', 'charm'][i];
      return make(S[2][i], kind, [{ atk: 1 }, { hp: 1 }, { atk: 0.4, hp: 0.3 }][i], 1, 2, null, job, `Part of ${S[1]}`);
    }
    const b = BASE[base];
    if (!b) return undefined;
    const rare = x && [...RARE_WEAPON, ...RARE_ARMOR, ...RARE_CHARM].find((q) => q[0] === x);
    if (x && !rare) return undefined;
    return make(`${rare ? x + ' ' : ''}${MATERIAL[Math.min(9, Math.ceil(s / 2) - 1)]} ${rare ? b[0].toLowerCase() : b[0].toLowerCase()}`, b[1], b[2], rare ? 1.05 : 1, rare ? 1 : 0, rare ? x : null, null, rare ? rare[1] : null);
  }
  const slotKind = (k) => (k === 'armor' || k === 'charm' ? k : 'weapon');
  LS.gearOf = gearOf;
  // the same thing, one step stronger
  const stronger = (id) => {
    if (!id.includes('@')) return `U:${id}@${GEAR[id][5] + 1}`;
    const p = partOf(id);
    return `${p.base}@${p.s + 1}${p.x ? '~' + p.x : ''}`;
  };
  const meltFor = (id) => Math.round((2 + GEAR[id][5] * 0.5) * [1, 1.5, 2.5, 4, 4][GEAR[id][6] || 0]);
  // a random find. rich chests and later chapters have more Rares
  function rollGear(r, f, rich) {
    const s = strengthAt(f),
      keys = Object.keys(BASE),
      b = keys[Math.floor(r() * keys.length)],
      slot = slotKind(BASE[b][1]),
      list = (slot === 'weapon' ? RARE_WEAPON : slot === 'armor' ? RARE_ARMOR : RARE_CHARM).filter((q) => (RARE_FROM[q[0]] || 1) <= chapterOf(f));
    const x = r() < (rich ? 0.7 : 0.35) ? '~' + list[Math.floor(r() * list.length)][0] : '';
    return `${b}@${Math.max(1, s - (r() < 0.25 && !rich ? 1 : 0))}${x}`;
  }
  // which Legendary waits on which floor. Every game has its own order. The gentle ones come first, the strongest never before floor 50
  function legendOrder(seed) {
    const r = LS.rng(LS.mix(seed, 3030)),
      early = LS.shuffle(r, EARLY.slice()),
      late = LS.shuffle(r, LATE.slice()),
      rest = LS.shuffle(r, LEGENDS.map((l) => l[0]).filter((n) => !EARLY.includes(n) && !LATE.includes(n))),
      out = {},
      before = LEGEND_FLOORS.filter((f) => f < 50),
      after = LS.shuffle(r, [...rest.splice(0, rest.length - (before.length - early.length)), ...late]);
    before.forEach((f, i) => (out[f] = i < early.length ? early[i] : rest[i - early.length]));
    LEGEND_FLOORS.filter((f) => f >= 50).forEach((f, i) => (out[f] = after[i]));
    return out;
  }
  // the special thing on a floor, if it has one
  function prizeOf(seed, f) {
    for (const j in SET_FLOORS) {
      const i = SET_FLOORS[j].indexOf(f);
      if (i >= 0) return `S:${j}.${i}@${strengthAt(f)}`;
    }
    const l = LEGEND_FLOORS.includes(f) && legendOrder(seed)[f];
    return l ? `L:${l}@${strengthAt(f)}` : null;
  }

  /* ---------- monsters. hp and atk count a Biter as 1 ---------- */
  const mon = (key, from, name, hp, atk, cd, mv, range, weak, tough, text, o = {}) =>
    (MON[key] = { name, art: key, hp: Math.round(40 * Math.pow(hp, 0.9)), atk: Math.round(7 * Math.pow(atk, 0.85)), cd, mv, range, cost: +(0.55 * Math.pow(hp, 0.62) + 0.55 * Math.pow(atk, 0.8)).toFixed(1), xp: 4, weak, tough, text, from, ...o });
  mon('doormat', 12, 'Doormat', 1.5, 1.2, 2.2, 1.2, 1, 'fire', 'arrow', 'Lies flat and looks like a rug. Trips whoever steps on it and holds them for 2s', { near: 1.5, nap: 1 });
  mon('hanger', 13, 'Coat Hanger', 3, 1.4, 1.5, 0.42, 1, 'quick', 'arrow', 'An empty coat that wraps round one hero. They can’t act until a friend hits the coat');
  mon('brolly', 16, 'Umbrellabat', 1.6, 1.4, 1.2, 0.34, 1, 'quick', 'arrow', 'Opens up to block everything from the front, then closes to dive', { fly: 1 });
  mon('boiler', 11, 'Boilover', 2, 1.6, 1.5, 0.5, 1, 'arrow', 'fire', 'A walking pot. At half health it whistles, and 2s later it explodes. That hurts monsters too');
  mon('fork', 13, 'Forkling', 0.6, 0.8, 1, 0.33, 1, 'bell', 'arrow', 'Lots of little forks. Each hit makes the next one hurt more', { pack: 5 });
  mon('dough', 16, 'Sourdough', 5, 1.6, 1.6, 0.6, 1, 'fire', 'quick', 'Hit it and it splits in two. Fire bakes it solid');
  mon('paper', 21, 'Papercut', 1, 1.2, 1, 0.26, 1, 'fire', 'arrow', 'Darts in, cuts, and darts out. The little cuts add up', { fly: 1 });
  mon('origami', 23, 'Origrowl', 5, 2, 1.4, 0.45, 1, 'fire', 'arrow', 'Folds into a new animal every 6s. The bear is strong, the crane flies, the hedgehog hurts to touch');
  mon('blot', 26, 'Inkblot', 2, 1.2, 1.3, 0.45, 1, 'light', 'heavy', 'Bursts when beaten and blinds everyone close by for 3s');
  mon('shush', 31, 'Shusher', 2, 1.2, 1.5, 0.5, 3, 'bell', 'fire', '“Shhh!” One hero can’t use skills for 4s. It always picks the noisiest');
  mon('pager', 33, 'Page Turner', 2, 1.2, 1.5, 0.45, 3, 'arrow', 'bell', 'Makes two heroes swap places');
  mon('overdue', 36, 'Overdue', 6, 1.2, 1.5, 0.6, 1, 'heavy', 'arrow', 'Starts gentle, and gets stronger every second. Hit it first and hit it hard');
  mon('snowman', 41, 'Snowbody', 7, 2, 1.9, 0.75, 1, 'fire', 'arrow', 'Every hit slows the hero. At five hits they freeze for 3s');
  mon('icicle', 43, 'Icicling', 1, 2.4, 2.8, 9, 4, 'bell', 'arrow', 'Hangs above, and drops on heroes who stand still', { nap: 1, still: 1 });
  mon('muffle', 46, 'Muffle', 3, 2.2, 1.4, 0.36, 1, 'light', 'bell', 'Makes no sound at all. The first hit does triple', { near: 2.2, sly: 1 });
  mon('copy', 51, 'Lookalike', 4, 1.6, 1.3, 0.42, 1, 'heavy', 'fire', 'Copies one skill from the hero in front of it');
  mon('shard', 53, 'Shardling', 0.9, 1.5, 1.1, 0.36, 1, 'bell', 'arrow', 'Breaks when beaten, and the pieces fly outward', { pack: 3 });
  mon('backward', 56, 'Backwards Man', 4, 2, 1.5, 0.48, 1, 'quick', null, 'Hits heal him for 4s, then they hurt him double for 4s. He glows gold when it’s safe');
  mon('star', 61, 'Fallen Star', 2.2, 2, 1.7, 0.6, 4, 'quick', 'fire', 'Glows brighter for 3s, then blinds and burns everyone who can see it');
  mon('hopper', 63, 'Cloudhopper', 3, 1.4, 1.6, 0.35, 1, 'arrow', 'heavy', 'Bounces from hero to hero. Whoever it lands on drops what they were doing', { fly: 1 });
  mon('yawner', 66, 'Yawner', 4, 0.8, 1.8, 0.6, 2, 'bell', 'light', 'Yawns, and heroes yawn too. After three yawns they fall asleep for 4s');
  mon('balloon', 71, 'Balloonatic', 1.5, 0.7, 1.6, 0.4, 1, 'arrow', 'heavy', 'Ties itself to a hero and floats off with them. Pop it', { fly: 1 });
  mon('jack', 73, 'Jack-in-a-Box', 3, 2.4, 2, 9, 1, 'heavy', 'quick', 'A box that plays a tune. When the tune ends it springs, and hits everyone near', { nap: 1, still: 1, near: 3.5 });
  mon('floss', 76, 'Sticky Floss', 3, 0.7, 1.5, 0.9, 1, 'fire', 'heavy', 'Pink clouds that glue heroes to the ground');
  mon('knock', 81, 'Knock-Knock', 4, 2.2, 1.7, 0.7, 1, 'fire', 'arrow', 'Looks like a door. Shuts a hero inside until the others break it open', { nap: 1, near: 2.4 });
  mon('neighbor', 83, 'Neighbor', 4, 0.8, 1.6, 0.42, 3, 'quick', 'fire', 'Friendly. Heals the other monsters and brings them cake. Beat it first');
  mon('cat', 86, 'Welcome Cat', 2, 1.6, 1.5, 0.6, 3, 'quick', 'arrow', 'Waves its paw. Every wave takes a bit of luck, and heroes miss more');
  mon('eater', 91, 'Candle Eater', 3, 1.4, 1.2, 0.3, 1, 'quick', 'fire', 'Swallows the lantern’s light and runs off with it. Catch it to get the light back');
  mon('creak', 93, 'Creak', 5, 2.4, 1.6, 0.4, 1, 'heavy', 'quick', 'Lives under the stairs. Comes up from below and holds a hero for 3s', { dig: 1 });
  mon('stranger', 96, 'Last Stranger', 9, 2.4, 1.3, 0.42, 1, null, null, 'A lost climber who nearly made it. Uses two skills your own heroes know');
  // the bosses. The first one is in tower.js
  const boss = (key, name, hp, atk, cd, mv, range, weak, tough, text, o = {}) => (MON[key] = { name, art: key, hp, atk, cd, mv, range, cost: 30, xp: 150, big: 1, boss: 1, weak, tough, text, ...o });
  boss('cook', 'The Empty Cook', 3000, 30, 2, 0.75, 1.6, 'quick', 'fire', 'Swings a ladle as big as a tree, throws pots that explode, and eats beaten monsters to heal');
  boss('hedge', 'The Hedge That Would Not Let Go', 3200, 26, 1.9, 2.6, 5, 'fire', 'arrow', 'Splits the party in two, holds heroes in its vines, and sends arrows and spells back');
  boss('worm', 'The Bookworm', 3000, 30, 1.8, 0.6, 1.4, 'quick', 'bell', 'Bites a skill right out of a hero. Curls up hard, but only from the front');
  boss('hush', 'The Hush', 3000, 27, 1.7, 0.6, 3, 'bell', 'light', 'Takes the sound away: no big moves, no healing for one hero, and it gets colder and colder');
  boss('better', 'The Better Six', 620, 17, 1.4, 0.45, 1, null, null, 'Perfect copies of all six heroes. They never miss, and they never help each other');
  boss('statue', 'The Sleeping Guardian', 3200, 30, 2, 0.8, 1.6, 'bell', 'light', 'Sends a wall of light across the valley. Falls asleep to heal, until something loud wakes it');
  boss('grin', 'The Grin', 3100, 28, 1.6, 0.5, 1.4, 'light', 'quick', 'Gets stronger when heroes get hurt, makes everybody dance, and hides among posters');
  boss('welcome', 'The Welcome', 3200, 25, 1.7, 9, 6, 'heavy', 'light', 'Pulls everybody closer, and its chairs don’t let go. The walls close in at the end');
  boss('marigold', 'The Keeper', 1500, 16, 2.2, 0.6, 1.6, null, null, 'Pushes everyone back from the door. She doesn’t want to hurt anybody');
  boss('night', 'The Long Night', 4600, 30, 1.8, 0.7, 1.8, 'light', null, 'Everything the tower was ever afraid of. Three parts');
  // the shapes it takes in part one, and the copy it makes in part two
  boss('echo', 'Shadow', 700, 20, 1.7, 0.55, 1.4, 'light', null, 'The shadow of somebody you already beat', { boss: 0 });
  boss('dark', 'The one it wanted to keep', 800, 22, 1.2, 0.42, 1, null, null, 'A dark copy of your strongest hero', { boss: 0 });

  /* ---------- what is unusual about a floor ---------- */
  const RULES = {
    river: 'The river pushes everyone downstream.',
    gust: 'Every few seconds a gust pushes everybody the same way.',
    slip: 'The ground is slippery. It’s hard to stop.',
    sneeze: 'Now and then everyone has to sneeze. Monsters too.',
    fire: 'Everything can burn here, and fire spreads.',
    comet: 'Comets land where the ground glows. Get out of the way.',
    cars: 'Runaway cars cross the field. They hit heroes and monsters.',
    train: 'A train comes through every 25 seconds. It stops for nobody.',
    dark: 'Thick fog. The lantern doesn’t reach far.',
    rest: 'A rest floor: fewer monsters, and good treasure.',
    loud: 'Something is sleeping here. Big moves wake everything nearby.',
    clocks: 'When the clocks chime, everyone freezes for a moment.',
    cheer: 'The crowd cheers for everybody. Big moves charge faster on both sides.',
    prism: 'Bright patches wander about. Standing in one hurts.',
    copies: 'Beaten monsters send one weaker reflection back.',
    forget: 'The map fades behind you. The world changes when nobody looks.',
    lamps: 'Monsters are weaker near the small lamps, and heroes heal a little there.',
    cold: 'It’s freezing. Heroes slow down unless something is burning.',
  };
  // floor | name | time | rules | layout and extras | Liam | Luka | where the stairs are
  const LIST = `
11|Teapot Town|Rainy morning|water:.3|3x3 traps:4|Drip. Pots. Hot.|It’s raining tea! There are pots with legs. Liam says they’re hot.|inside the biggest teapot
12|Oven Mountains|Red dawn|fire|3x3|Warm. Mat bites.|The mountains are ovens. Don’t stand on the doormats. Trust me.|in the oven with no fire
13|The Salt Flats|White noon||3x3 open|Forks! Forks! Forks!|Everything is white, and there are lots and lots of tiny forks.|under the salt tower
14|Soup River|Misty|river water:.7|3x3 open|Soup.|It’s a river of soup and it pushes you. It’s leek.|at the river bend
15|Pancake Terraces|Late breakfast|rest water:.2|3x2|Mine. Mine. Mine.|Pancakes! Whole hills! We’re staying here for a bit.|under the top pancake
16|The Cold Stove|Blue frost|cold|3x3|Big one crying.|It’s cold, and a big Husk is crying by the stove. Can we be nice to that one?|inside the cold stove
17|Pepper Dunes|Windy sunset|gust sneeze|3x3 open|Ah. Ah. CHOO.|Pepper! Everywhere! Liam sneezed on a monster and it sneezed back.|under the pepper mill
18|Picnic Country|Sunny|rest|3x2 mimics:.25|Sandwich!|Picnic blankets as far as you can see. Some baskets have teeth.|inside the picnic basket
19|The Scrubbed Plain|Grey|dark|4x3|Clean. Sad.|There’s no color at all. Somebody washed everything. Somebody’s still washing.|by the last clean pot
21|Envelope Fields|Bright spring||3x3 traps:4|Letters. Sorry sorry.|Paper flowers! There’s a tiny voice that says sorry and then it cuts you.|inside the red letterbox
22|Confetti Rain|Pink sky|dark|3x3|Pretty. Can’t see.|It’s raining confetti and you can’t see anything until it moves.|under the party popper
23|Bird Cliffs|White noon|gust|3x3 open|Bird! Bear! Bird!|Thousands of paper birds. One monster keeps changing its mind about being a bear.|in the biggest nest
24|Kite Hill|Strong wind|gust|3x3 open|Whoosh.|The wind is really strong. Liam almost flew. I held on.|where the kite is tied
25|The Post Road|Evening|rest|3x2|Lamp. Lamp. Lamp.|A long road with a lamp at every corner. It’s nice here.|in the post office
26|The Reading Wood|Green shade|loud|3x3 traps:5|Trees talk.|The leaves have words on them. We’re not allowed to read them out loud.|inside the story tree
27|Inkwell Marsh|Cream sky|water:.7|3x3|Splat.|Black puddles everywhere. Somebody left footprints that aren’t anybody’s.|at the bottom of the inkwell
28|Paper Boat Stream|Quiet noon|rest river water:.5|3x2 open|Boat!|Little boats! I’m sending one to Mama and Papa.|on the paper steamship
29|The Shredded Forest|Storm|fire gust|4x3 key traps:5|Rip. Boom.|It’s a storm and the trees are torn. Everything burns here. And there’s a gate.|behind the torn page
31|The Hushed Reeds|Silver dawn|loud water:.4|3x3|Shhh.|Everything is asleep, so whisper. Jon, that means you.|inside the reed bell
32|Storybook Village|Cardboard noon||3x3 key traps:6|Flat house.|The houses pop up, and then they pop down. The gate needs a key.|on the last page
33|Recipe Farm|Autumn||3x3 open|Pumpkin. Swap.|Joma is already crying. There’s a thing that makes you swap places.|inside the pumpkin
34|The Old Old Town|Ivy green|dark|3x3|Lady. Sleepy.|It’s all ruins, and there’s a statue that looks really tired.|under the tired statue
35|Candle Bay|Dark noon|rest dark|3x2|Little lights.|It’s noon but it’s dark, and there’s a candle in every window.|in the lighthouse
36|The Guest Book|Lined prairie||3x3 open|Names.|There’s a giant book with names in it. One of the monsters says we owe it money.|inside the guest book
37|The Pirate Chapter|Sunny sea|water:.5|4x3 open|Arrr. Mine.|PIRATES! Everyone here thinks it’s their story. It’s ours.|in the captain’s cabin
38|Question Mark Caves|Glowing|rest dark|3x2 mimics:.3|What? What? What?|The caves ask you your own questions back. It’s quite annoying. It’s QUITE annoying.|round the question mark
39|The Blank Page|White|forget|4x3 traps:6|Nothing. Oh! Something.|There’s nothing here until you get close, and then somebody draws it.|where the pencil stopped
41|First Snow|Blue morning|cold|3x3|Cold! Carrot.|SNOW! There’s a snowman and it isn’t a nice one.|behind the frozen waterfall
42|Frozen Harbour|Green ice|slip|3x3 open|Slip. Bump.|Ships stuck in the ice! You can’t stop once you start.|on the icebound ship
43|Igloo Town|Pale noon|dark cold|3x3 key traps:4|Drip. Look up.|Round houses! Don’t stand still. Things fall on you.|in the biggest igloo
44|The Sleeping Bears|Snowy valley|loud|3x3|Shh. Big. Snore.|Those aren’t hills. Those are BEARS. Everybody tiptoe.|by the bear’s nose
45|Northern Lights|Green sky|rest slip|3x2 open|Ooooh.|The sky is dancing. We’re allowed to just look for a minute.|under the brightest light
46|Bell Forest|Silent|loud|3x3 dark|No noise. Behind you.|Bells that don’t ring. And something that doesn’t make any noise either.|inside the silent bell
47|The Long Dusk|Almost dark|dark cold|3x3|Dark. Hold hands.|Hold hands. That’s not a rule. I just want to.|at the last sunset
48|The Blanket Drifts|Soft grey|rest|3x2|Bed!|Blankets! Whole hills of them! Liam’s asleep already. No he isn’t.|under the biggest blanket
49|Lamp Road|Dark plain|lamps dark|4x3 traps:5|Mama lamp!|Somebody put lamps all along the road. Those are Mama’s knots!|at the end of the lamp road
51|Silver Wood|Violet sky||3x3|Two Liams. Hi.|The trees are mirrors, and my reflection waves a bit late.|in the silver tree
52|The Backwards Market|Bright|copies|3x3 key traps:5|Shop. Pohs.|All the signs are backwards. Things come back after you beat them.|at the last stall on the right. The left
53|Twin Lakes|Clear noon|copies water:.6|3x3 open|Splash. Splash.|Two lakes! One’s real. Things climb out of the other one.|between the two lakes
54|Black Glass Beach|Night|dark water:.4|3x3 open|Crunch.|The sand’s made of glass, and the waves show yesterday.|in the glass wave
55|Birthday Hill|Afternoon|rest|3x2|Cake!|There’s bunting! It’s somebody’s birthday. Jasper’s gone very quiet.|under the bunting
56|Prism Fields|Hard sun|prism|3x3 open|Hot spot. Ow.|Rainbows everywhere, but some of them burn you.|in the biggest crystal
57|The Upside-down Town|Morning|forget|3x3 traps:6|Feet up there.|The streets are on the ceiling. Don’t think about it too hard.|down the upside-down chimney
58|Moonlit Terraces|Two moons|rest|3x2 open|Moon. Moon.|Two moons and glass steps. Somebody had supper here. Two bowls!|on the glass steps
59|The Kaleidoscope|Turning|forget prism|4x3|Round and round.|The whole place turns. I feel a bit sick.|in the middle of the pattern
61|Cloud Pasture|High noon|gust|3x3 open|Baa.|Cloud sheep! They’re finally the right size!|on top of the tall cloud
62|The Fallen Stars|Night|dark|3x3|Hot star. Ow.|Stars all over the ground. Some of them are cross about it.|under the biggest star
63|Comet Crossing|Bright night|comet|3x3 open|MOVE.|When the ground glows, move. That’s the whole report.|in the crater
64|The Staircase Hills|Pink evening|dark|3x3 traps:7|Up down up.|Stairs grow here like grass. The third step’s loose. It’s always the third.|up the only stairs that go anywhere
65|The First Evening|Gold and blue|rest|3x2 open|Tiny house.|There’s a tiny little tower in the field. Lukrecia’s looking at it funny.|in the little tower
66|Tea on the Moon|Grey|slip|3x3 open|Boing. Yawn.|We’re on the MOON. Everything’s bouncy, and something keeps yawning.|under the tea table
67|Behind the Sunrise|Painted dawn|dark|3x3 key traps:5|Pull. Oops.|The sunrise is painted! There are ropes at the back. Liam pulled one.|behind the painted sun
68|The Weather Shed|Every weather|rest gust|3x2|Rain! Sun! Rain!|They keep the weather in pens. Somebody shut that gate, please.|in the weather shed
69|The Edge|High wind|gust comet|4x3 open|Big nothing.|There’s a cliff, and then there isn’t anything. Everybody stay in the middle.|at the very edge
71|The Midnight Fair|Warm night|cheer|3x3|Again! Again!|It’s a FAIR. With a carousel! Can we stay forever?|under the carousel
72|Bumper Meadow|Neon|cars|3x3 open|Vroom. Bonk.|Bumper cars with nobody in them. Look both ways.|by the ticket booth
73|Prize Alley|Evening|cheer|3x3 mimics:.3|Bear! Mine!|You can win a bear! There’s a box that plays a song. Don’t let it finish.|behind the biggest bear
74|Balloon Valley|Sunrise|gust|3x3 open|Up! Again!|Hundreds of balloons. Some of them are holding their breath.|under the red balloon
75|A Hundred Cakes|Pastel noon|rest|3x2|Cake cake cake.|A hundred cakes. One for every birthday. Nobody ate them.|inside the last cake
76|The Lost and Found Tent|Rain|dark water:.3|3x3|Sticky. Sad.|It’s raining on the tent, and somebody inside is sad. The pink stuff’s sticky.|in the lost and found
77|The Ghost Train|Purple dark|train dark|3x3 open|Choo. RUN.|There’s a train. It doesn’t stop. I tried asking.|at the ghost station
78|The Quiet Behind the Tents|Dusk|rest|3x2|Socks.|It’s the back of the fair, where they hang the washing. Nobody’s smiling here. It’s nice.|between the crates
79|Poster Town|Bright|cheer|4x3 key traps:6|Jon. Jon. Jon.|Jon’s face is on every single wall. Jon says it’s funny. Jon isn’t laughing.|behind the biggest poster
81|Suppertime Street|Golden evening||3x3 key traps:5|Soup? Door bites.|It smells like home here. Exactly like home. Don’t open the doors.|behind the door that smells right
82|The Longest Table|Evening||3x3 mimics:.3|Chair.|The biggest supper in the world, and there’s only one chair.|under the longest table
83|The Perfectly Quiet Moor|Mist|dark|3x3 open|Hello hello hello.|There’s nobody here at all, Jasper loves it. Except one neighbour. He talks a lot.|by the comfortable chair
84|The Garden of Clocks|Same minute|clocks|3x3|Tick. Stop. Tick.|All the clocks say the same time, and when they ring you can’t move.|inside the big clock
85|The Full House|Warm night|cheer|3x3|Clap clap.|It’s a theatre and it’s FULL. They’re clapping for us! They’re clapping for them too.|under the stage
86|The Back Gardens|Evening|rest|3x2|Tomato. Cat.|Sheds and tomatoes. There’s a cat that waves. Don’t wave back.|in the garden shed
87|The Enormous Puddle|After the rain|water:.8|3x3 open|SPLASH.|It’s the best puddle in the world. We need nine minutes.|in the middle of the puddle
88|The Night Train Home|Night|rest train|3x2 open|Train. Soon.|There’s a train home, and it’s five minutes away. It’s always five minutes away.|at the platform
89|The Yellow Door|Morning||4x3|Home.|That’s our gate. That’s OUR gate. It squeaks and everything.|behind the yellow door
91|The Meadow Again|Faded morning||3x3 open|Big. Yellow. Sad.|It’s the first meadow. But someone rubbed half of it out.|inside the bare oak
92|The Unfinished Sea|Chalk|forget water:.5|3x3 open|No water. Shell.|The sea stops in the middle. I think she forgot the rest.|where the water stops
93|Everybody’s Stairs|Lamplight|lamps|3x3 open|Friends!|Everybody’s here! Wick and Barley and Posy, all holding lamps!|at the top of everybody’s stairs
94|Pencil Town|No color|forget|3x3 key traps:6|House gone.|Things disappear when you don’t look at them. Everybody look at something.|in the house with no walls
95|The Last Page|White|rest|3x2 open|One lamp.|There’s just one lamp post. And one page. It’s Lukrecia’s, I think.|under the lamp post
96|Crumb Hill|Dark|rest dark|3x2|Bread.|It’s a picnic. For six. Joma’s cutting the bread really, really carefully.|under the picnic blanket
97|The Practice Yard|Chalk grey|prism|4x3|Old man. Hello.|Somebody drew all the bosses on the ground. Mr. Rips asked if we’re ready.|past the last chalk line
98|The Attic Stair|Bare wood|dark cold|4x3 key traps:7|It’s there.|It’s just stairs. It’s right behind the wall. Nobody say anything.|up the last stairs`;
  // the ten bosses that come after the Snuffer, on ground made by hand
  const BOSSES = {
    20: ['The Empty Pot', 'Inside a pan', 'cook', 'The Empty Cook stirs nothing, and eats what you leave behind. Beat the small ones first.', 'Big spoon. Hungry.', 'It’s a giant pan, and there’s a giant cook, and he’s really hungry. Not in a Joma way.', 'under the lid', { boiler: 1, fork: 3 }],
    30: ['The Folding Maze', 'Sunset', 'hedge', 'The Hedge splits the party in two and sends every shot back to whoever fired it.', 'Bush. Hugs. No.', 'The hedge doesn’t let go of people. It’s holding a letter really tight.', 'through the hedge', { paper: 3, origami: 1 }],
    40: ['The Last Chapter', 'Lamplight', 'worm', 'The Bookworm eats one skill at a time. It’s hard as a book cover, but only from the front.', 'Long. Chomp.', 'A worm as big as a street, and it eats WORDS. Jasper, you’ll be fine without some.', 'on the last page', { shush: 2, blot: 2 }],
    50: ['The White Silence', 'No sound', 'hush', 'The Hush takes the sound away. Don’t wait for big moves. The bell is the one thing it can’t take.', '...', 'I shouted and nothing came out. My bell still works though. My bell ALWAYS works.', 'behind the silence', { muffle: 2, icicle: 1 }],
    60: ['The Great Mirror', 'Reflected', 'better', 'Six perfect copies of you. They never miss. They never help each other either.', 'Me! Not me.', 'It’s US. But better. They don’t even share.', 'through the mirror', { shard: 2 }],
    70: ['The Unmade Bed', 'Endless sunrise', 'statue', 'Its light crosses the whole valley. When it naps it heals, so be loud.', 'Shiny lady. Shh.', 'It’s a statue of Lukrecia, and it’s ENORMOUS, and it’s asleep. Lukrecia says that’s a coincidence.', 'under the pillow', { yawner: 2, star: 1 }],
    80: ['The Big Smile', 'Grinning moon', 'grin', 'The Grin gets stronger when somebody pretends to be fine.', 'Bad Jon.', 'It’s got Jon’s smile. Just the smile. I don’t like it.', 'behind the curtain', { balloon: 2, floss: 1 }],
    90: ['Their Own Kitchen', 'Home', 'welcome', 'The house wants everybody to stay. Keep moving, and pull your friends out of the chairs.', 'Mama? No.', 'It’s our kitchen. It’s our actual kitchen. ...Why hasn’t it got a clock?', 'out of the back door', { neighbor: 1, cat: 2 }],
    99: ['The Top Room', 'A lit window', 'marigold', 'A very old woman is standing in front of a door. She isn’t a test.', 'Granny.', 'There’s an old lady with a lamp. She looks so tired. Do we have to?', 'behind her', {}],
    100: ['The Long Night', 'No sky', 'night', 'First its shadows, then the Night itself, and then the morning. Bring an answer for everything.', 'Hi, dark.', 'Everybody hold on to everybody. That’s the only rule left.', 'in the morning', {}],
  };
  // the sum of everything that has turned up so far. New monsters are the stars of their floors
  function monstersFor(f) {
    const c = chapterOf(f),
      all = Object.entries(MON).filter(([, m]) => m.from && m.from <= f && !m.boss),
      r = LS.rng(f * 7919),
      o = {};
    all.filter(([, m]) => m.from === f).forEach(([k]) => (o[k] = 4));
    LS.shuffle(r, all.filter(([k, m]) => chapterOf(m.from) === c && !o[k])).slice(0, 2).forEach(([k]) => (o[k] = 2.4));
    LS.shuffle(r, all.filter(([k, m]) => chapterOf(m.from) === c - 1 && !o[k])).slice(0, Object.keys(o).length > 2 ? 1 : 2).forEach(([k]) => (o[k] = 1.5));
    // the old six keep coming back in new clothes
    const old = LS.shuffle(r, ['biter', 'moth', 'spitter', 'shade', 'digger', 'brute']);
    old.slice(0, Object.keys(o).length > 3 ? 1 : 2).forEach((k) => (o[k] = k === 'biter' ? 1.6 : 1.1));
    return o;
  }
  const GOALS = [['down', 'Nobody sits down'], ['chests', 'Open every chest you can find'], ['back', 'Land 25 hits from behind'], ['mix', 'Freeze, shatter, melt or dazzle 15 times'], ['fast', 'Find the way up in under 2 minutes'], ['named', 'Beat the monster with a name']],
    TRAITS = { Quick: 'moves and hits 30% faster', Stubborn: 'takes less damage until it has been stunned', Loud: 'makes the monsters near it faster', Sticky: 'slows whoever hits it up close', Shy: 'runs away at half health and comes back', Hungry: 'eats a treasure chest if you’re too slow' },
    NAMES = ['Humphrey', 'Beatrice', 'Little Phil', 'Doris', 'Mr. Buttons', 'Agatha', 'Tim', 'Aunt Pru', 'Gerald', 'Winifred', 'Big Susan', 'Percival', 'Mildred', 'Norbert', 'Ethel', 'Clive', 'Petunia', 'Uncle Bob', 'Hortense', 'Kevin', 'Madame Plum', 'Eustace', 'Gladys', 'Rupert', 'Olive', 'Bartholomew', 'Peggy', 'Stanley'];
  LIST.trim().split('\n').forEach((l) => {
    const [n, name, time, rules, lay, liam, luka, find] = l.split('|'),
      f = +n,
      R = rules.split(' ').filter(Boolean),
      L = lay.split(' ').filter(Boolean),
      F = { name, time, liam, luka, find, rules: [], traps: 0 },
      rest = R.includes('rest'),
      opt = {};
    [...R, ...L].forEach((q) => {
      const [k, v] = q.split(':');
      if (/^\d+x\d+$/.test(k)) [F.cols, F.rows] = k.split('x').map(Number);
      else if (['key', 'traps', 'open', 'water', 'mimics'].includes(k)) opt[k] = v === undefined ? 1 : +v;
      else if (k === 'dark') F.dark = 1;
      if (RULES[k] && !F.rules.includes(k)) F.rules.push(k);
    });
    Object.assign(F, opt);
    const size = F.cols * F.rows;
    F.danger = Math.round(rest ? 24 : size > 9 ? 56 : 43 + (f % 3) * 2);
    F.treasure = rest ? 11 : size > 9 ? 12 : 9;
    if (F.mimics) F.treasure += 2;
    F.mons = monstersFor(f);
    // a monster with a name, about every third floor
    if (!rest && (f % 3 === 0 || f === 11)) {
      const i = Math.floor((f - 9) / 3),
        k = Object.keys(F.mons).filter((q) => !MON[q].still && !MON[q].pack && q !== 'balloon' && q !== 'eater')[0] || 'brute',
        t = Object.keys(TRAITS)[i % 6];
      F.named = f === 11 ? { type: 'brute', name: 'Humphrey', trait: 'Quick' } : { type: k, name: NAMES[i % NAMES.length], trait: t };
    }
    F.goal = GOALS.filter((g) => (g[0] !== 'named' || F.named) && (g[0] !== 'chests' || !rest) && (g[0] !== 'fast' || !F.dark))[(f * 5 + 2) % (F.named ? 6 : 5)] || GOALS[0];
    if (F.named && f % 2) F.goal = GOALS[5];
    F.special = F.rules.map((k) => RULES[k]).join(' ');
    if (F.key) F.special += ' The gate is locked, and the key is somewhere else.';
    if (F.traps) F.special += ' Hidden spikes.';
    if (F.mimics) F.special += ' Some of the chests bite.';
    if (F.water && !R.includes('river')) F.special += ' Wet ground is slow.';
    if (F.named) F.special += ` ${F.named.name} ${F.named.trait === 'Quick' ? 'the Quick' : 'the ' + F.named.trait} is here, and ${TRAITS[F.named.trait]}.`;
    F.special = F.special.trim() || 'Nothing special. Just monsters.';
    FLOORS[f] = F;
  });
  for (const f in BOSSES) {
    const [name, time, b, special, liam, luka, find, mons] = BOSSES[f];
    FLOORS[f] = { name, time, special, liam, luka, find, cols: 0, rows: 0, danger: f >= 99 ? 0 : 17, treasure: f >= 99 ? 0 : 6, mons, boss: b, rules: [], goal: GOALS[0] };
  }
  FLOORS[10].boss = 'keeper';
  FLOORS.forEach((F) => F && (F.rules = F.rules || []));

  // until the bots have measured each floor, a straight line will do
  LS.SCALE = LS.SCALE || [null];
  // how useful each skill is to most parties, measured with balance.js. Auto leans on it
  const RANK_ = { 'mender.b1': 4.6, 'lamp.b1': 5.0, 'bell.b1': 4.7, 'mender.s2': 4.7, 'dancer.a0': 4.5, 'dancer.b3': 4.5, 'dancer.a3': 4.2, 'warden.b2': 4.0, 'mender.b0': 4.0, 'bell.b3': 3.9, 'warden.a0': 3.9, 'bell.a0': 3.9, 'bell.a3': 3.9, 'mender.a2': 3.7, 'lamp.s0': 3.7, 'warden.b3': 3.7, 'bell.b2': 3.7, 'warden.s2': 3.7, 'warden.a1': 3.7, 'lamp.s1': 3.5, 'lamp.b0': 3.5, 'dancer.b1': 3.5, 'mender.s1': 3.5, 'warden.a3': 3.5, 'dancer.b0': 3.5, 'mender.a3': 3.5, 'mender.a1': 3.5, 'bell.b0': 3.3, 'archer.b0': 3.3, 'dancer.a2': 3.3, 'dancer.b2': 3.3, 'dancer.s0': 3.3, 'warden.b1': 3.2, 'archer.b1': 3.2, 'lamp.b3': 3.2, 'archer.a0': 3.2, 'lamp.a0': 3.2, 'dancer.s2': 3.2, 'warden.s0': 3.2, 'warden.a2': 3.2, 'bell.s2': 3.2, 'mender.b2': 3.2, 'lamp.b2': 3.2, 'mender.s0': 3.0, 'mender.a0': 3.0, 'archer.s2': 3.0, 'warden.b0': 3.0, 'archer.a1': 3.0, 'archer.s1': 3.0, 'archer.a2': 3.0, 'lamp.s2': 3.0, 'bell.a1': 3.0, 'dancer.s1': 3.0, 'mender.b3': 3.0, 'bell.s0': 3.0, 'warden.s1': 2.8, 'bell.s1': 2.8, 'lamp.a1': 2.8, 'bell.a2': 2.8, 'dancer.a1': 2.7, 'archer.s0': 2.7, 'archer.b2': 2.7, 'archer.a3': 2.7, 'lamp.a2': 2.7, 'lamp.a3': 2.7, 'archer.b3': 2.3 };
  Object.assign(LS, { PATHS, GREAT, GREAT_AT, SHARED_AT, PATH_AT, MASTER_AT, skillList, slotsAt: (l) => (l >= 30 ? 5 : l >= 16 ? 4 : l >= 6 ? 3 : 2), RARE_WEAPON, RARE_ARMOR, RARE_CHARM, LEGENDS, ANCIENTS, SETS, SET_FLOORS, LEGEND_FLOORS, RANK: RANK_, RARE_FROM, LANTERN, WINDOW, RULES, TRAITS, TOP: 100, strengthAt, chapterOf, partOf, stronger, meltFor, rollGear, prizeOf, legendOrder });
  if (typeof module !== 'undefined') module.exports = LS;
})(typeof window !== 'undefined' ? window : globalThis);
