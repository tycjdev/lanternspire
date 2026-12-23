/* Lanternspire: what the tower is made of. Heroes, monsters, gear, the ten floors, and the floor builder.
   No drawing in here, so the same floor can be built in the page or thousands of times in Node (checks.js). */
(function (root) {
  const LS = (root.LS = root.LS || {});

  // seeded random numbers, the same generator Lanternguard uses
  const rng = (a) => () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  // folds several numbers into one seed
  const mix = (...n) => {
    let h = 2166136261;
    for (const v of n) {
      h = Math.imul(h ^ (v | 0), 16777619);
      h ^= h >>> 13;
      h = Math.imul(h, 0x5bd1e995);
      h ^= h >>> 15;
    }
    return h >>> 0;
  };
  const pick = (r, a) => a[Math.floor(r() * a.length)];
  const shuffle = (r, a) => {
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };

  /* ---------- the party ---------- */
  // job keys match the drawings in sprite.js
  const HEROES = {
    warden: {
      name: 'Joma',
      role: 'Tank',
      w: 'blade',
      hp: 150,
      atk: 12,
      cd: 1.2,
      mv: 0.5,
      range: 1,
      skills: ['taunt', 'shield', 'shove', 'iron'],
      blurb: 'Big shield, big stomach. Holds the monsters.',
      paths: {
        a: ['Bulwark', 'Hold the line also shields every friend near Joma'],
        b: ['Avalanche', '30% more health, hits 60% harder, and every swing also catches monsters standing close'],
      },
    },
    archer: {
      name: 'Jasper',
      role: 'Archer',
      w: 'bow',
      hp: 80,
      atk: 13,
      cd: 1.3,
      mv: 0.42,
      range: 5,
      skills: ['pin', 'twin', 'eye', 'spot'],
      blurb: 'Shoots from far away. Freezes wet monsters.',
      paths: {
        a: ['Sharpshooter', '+2 range, and far shots hit 40% harder'],
        b: ['Quickdraw', 'Shoots 35% faster'],
      },
    },
    lamp: {
      name: 'Jon',
      role: 'Mage',
      w: 'staff',
      hp: 75,
      atk: 15,
      cd: 2.1,
      mv: 0.5,
      range: 4,
      skills: ['blast', 'ignite', 'flare', 'trim'],
      blurb: 'Fire that hits whole groups.',
      paths: {
        a: ['Sunkeeper', 'Fireballs are 60% bigger, hit 15% harder and leave fire behind'],
        b: ['Lamplighter', 'The lantern shines 2 tiles further, and Flare comes more often'],
      },
    },
    bell: {
      name: 'Luka',
      role: 'Bell ringer',
      w: 'bell',
      hp: 105,
      atk: 10,
      cd: 1.3,
      mv: 0.45,
      range: 1,
      skills: ['toll', 'march', 'alarm', 'echo'],
      blurb: 'Rings a very loud bell. Stuns monsters, speeds up friends.',
      paths: {
        a: ['Loudest Bell', 'Toll stuns for much longer'],
        b: ['Bell Choir', 'Everyone in the party gets March and hits 14% harder, and Toll comes more often'],
      },
    },
    dancer: {
      name: 'Liam',
      role: 'The fast one',
      w: 'spoon',
      hp: 90,
      atk: 14,
      cd: 0.85,
      mv: 0.3,
      range: 1,
      skills: ['step', 'backstab', 'riposte', 'finish'],
      blurb: 'Tiny and fearless. Splashes and bonks from behind.',
      paths: {
        a: ['Zoomies', 'Peekaboo every 2 seconds'],
        b: ['The Spoon', 'Every hit stuns the monster for a moment'],
      },
    },
    mender: {
      name: 'Lukrecia',
      role: 'Healer',
      w: 'staff',
      hp: 80,
      atk: 9,
      cd: 1.5,
      mv: 0.42,
      range: 3,
      skills: ['mend', 'spread', 'ward', 'revive'],
      blurb: 'Calm and kind. Heals and shields friends.',
      paths: {
        a: ['Dawnbringer', 'Heals 40% more, and Morning light charges twice as fast'],
        b: ['Old Promise', 'Wards every friend at once, with stronger wards, and heals 15% more'],
      },
    },
  };
  const JOBS = Object.keys(HEROES);
  const SKILLS = {
    taunt: ['Taunt', 'Monsters within 3 tiles go for Joma first'],
    shield: ['Shield wall', 'Hits from the front do half damage'],
    shove: ['Shove', 'Every 5s, knocks a monster back and stuns it. Shatters ice'],
    iron: ['Iron stomach', 'Takes 20% less damage'],
    pin: ['Pinning shot', 'Every 3rd arrow chills. A wet monster freezes solid'],
    twin: ['Twin shot', 'Every 4th shot fires two arrows'],
    eye: ['Keen eye', '+1 range, and spots spikes from further away'],
    spot: ['High ground', 'Hits 40% harder when nobody is close to Jasper'],
    blast: ['Fireball', 'Also burns everything next to the target'],
    ignite: ['Ignite', 'Targets keep burning for 4s'],
    flare: ['Flare', 'Every 8s, clears the fog around the target and dazzles it'],
    trim: ['Toast', 'Fire melts frozen monsters for double damage'],
    mend: ['Mend', 'Heals 50% more'],
    spread: ['Shared mend', 'Friends next to the target heal too'],
    ward: ['Ward', 'Every 6s, shields the friend in most trouble'],
    revive: ['Get up, dear', 'Once a floor, gets a friend who sat down back up'],
    step: ['Peekaboo', 'Every 4s, turns up behind a monster with a splash. Wet!'],
    backstab: ['Bonk', 'Hits from behind do 50% more'],
    riposte: ['No!', '35% chance to bonk back when hit'],
    finish: ['Nap time', '+60% damage to monsters under 35% health'],
    toll: ['Toll', 'Every 7s, stuns monsters close by and shatters frozen ones'],
    march: ['March', 'Friends within 2 tiles act 20% faster'],
    alarm: ['Alarm', 'Monsters within 3 tiles take 20% more damage'],
    echo: ['Echo', 'Bell skills reach 1 tile further'],
  };
  // when each of a hero's four skills can be learned, and how many can be on at once
  const SKILL_AT = [1, 1, 2, 4];
  const slotsAt = (lvl) => (lvl >= 6 ? 3 : 2);
  // each hero's big move. It charges as they fight and goes off by itself
  const BIG = {
    warden: ['Hold the line', 'Pulls in every monster within 3 tiles, stuns them, and gains a 70 health shield'],
    archer: ['Arrow rain', 'Up to 8 arrows at once, one for each monster in sight'],
    lamp: ['Little sun', 'A huge blast that hits 2 tiles around and lights the area'],
    mender: ['Morning light', 'Heals every friend for half their health and gets one tired friend back up'],
    dancer: ['Mine! Mine! Mine!', 'Dashes between up to 6 monsters and bonks each one'],
    bell: ['The great bell', 'Stuns every monster within 4 tiles'],
  };

  /* ---------- gear: a run puts what it finds at risk ---------- */
  // key: [name, kind, price, text, effects, tier]
  // everything after floor 10 is made on demand by gearOf in data.js, from its name
  const made = new Map();
  const GEAR = new Proxy({
    iron: ['Iron edge', 'blade', 30, '+4 attack', { atk: 4 }, 1],
    thorn: ['Thorn blade', 'blade', 60, '+5 attack, hits from behind +30%', { atk: 5, back: 0.3 }, 2],
    moon: ['Moon sabre', 'blade', 95, '+10 attack', { atk: 10 }, 3],
    yew: ['Yew bow', 'bow', 30, '+4 attack', { atk: 4 }, 1],
    long: ['Long bow', 'bow', 60, '+3 attack, +1 range', { atk: 3, range: 1 }, 2],
    storm: ['Storm bow', 'bow', 95, '+10 attack', { atk: 10 }, 3],
    ash: ['Ash staff', 'staff', 30, '+4 attack', { atk: 4 }, 1],
    kind: ['Kind staff', 'staff', 55, 'Healing +50%', { heal: 0.5 }, 2],
    sun: ['Sun staff', 'staff', 95, '+10 attack', { atk: 10 }, 3],
    ladle: ['Big ladle', 'spoon', 30, '+4 attack', { atk: 4 }, 1],
    honey: ['Honey dipper', 'spoon', 60, '+4 attack, every hit slows', { atk: 4, sticky: 1 }, 2],
    gold: ['Golden spoon', 'spoon', 95, '+10 attack', { atk: 10 }, 3],
    cow: ['Cowbell', 'bell', 30, '+4 attack', { atk: 4 }, 1],
    brass: ['Brass bell', 'bell', 60, '+3 attack, Toll stuns 50% longer', { atk: 3, ring: 0.5 }, 2],
    silver: ['Silver bell', 'bell', 95, '+10 attack', { atk: 10 }, 3],
    coat: ['Padded coat', 'armor', 25, '+30 health', { hp: 30 }, 1],
    chain: ['Chain mail', 'armor', 55, '+45 health, -10% damage taken', { hp: 45, def: 0.1 }, 2],
    plate: ['Tower plate', 'armor', 90, '+80 health, -20% damage taken, the party walks slower', { hp: 80, def: 0.2, slow: 0.2 }, 3],
    cloak: ['Quiet cloak', 'armor', 50, '+35 health, monsters look for others first', { hp: 35, hide: 1 }, 2],
    ember: ['Ember ring', 'charm', 50, 'Hits set monsters on fire', { burn: 1 }, 2],
    boots: ['Swift boots', 'charm', 40, 'Acts 15% faster', { fast: 0.15 }, 1],
    lens: ['Night lens', 'charm', 55, '+4 attack, and sees through thick fog', { lens: 1, atk: 4 }, 2],
    heart: ['Heart stone', 'charm', 55, 'Heals 1.5 health a second', { regen: 1.5 }, 2],
    coin: ['Lucky coin', 'charm', 35, 'Chests give 40% more gold', { gold: 0.4 }, 1],
    pinl: ['Lantern pin', 'charm', 60, 'Carries a small light of its own', { light: 1.8 }, 2],
  }, {
    get(o, k) {
      if (typeof k !== 'string' || k in o) return o[k];
      if (!made.has(k)) made.set(k, LS.gearOf ? LS.gearOf(k) : undefined);
      return made.get(k);
    },
  });
  const slotOf = (k) => (GEAR[k][1] === 'armor' || GEAR[k][1] === 'charm' ? GEAR[k][1] : 'weapon');
  const fits = (job, k) => slotOf(k) !== 'weapon' || GEAR[k][1] === HEROES[job].w;
  // gear that does nothing for this hero is never offered to them
  const useful = (job, k) => !!GEAR[k] && fits(job, k) && (!GEAR[k][8] || GEAR[k][8] === job) && !(GEAR[k][4].heal && job !== 'mender');

  // one thing in Joma's pocket for each climb. It is only used up if it was needed
  const SUPPLY = {
    bread: ['Bread', 10, 'Heals the most hurt hero for half their health, twice'],
    tea: ['Wake-up tea', 16, 'Gets the first hero who sits down back up'],
    rope: ['Rope', 8, 'Spikes can’t hurt anyone, and nobody is slowed by water or honey'],
    flare: ['Big flare', 10, 'Shows the whole map for the first few seconds'],
  };

  /* ---------- monsters ---------- */
  // art: which drawing in sprite.js. cost: how much of a floor's danger budget it uses
  // weak: which hero's hits do 30% more. tough: 30% less. hero hits: joma heavy, jasper arrow, jon fire, luka bell, liam quick, lukrecia light
  const MON = {
    biter: { name: 'Biter', art: 'biter', hp: 40, atk: 7, cd: 1.1, mv: 0.36, range: 1, cost: 1, xp: 3, weak: 'bell', text: 'Fast and weak, in packs. Bites whoever is closest' },
    moth: { name: 'Gloom moth', art: 'moth', hp: 30, atk: 6, cd: 1.1, mv: 0.36, range: 1, fly: 1, cost: 1.2, xp: 3, weak: 'arrow', tough: 'heavy', text: 'Sits on the lantern, and the fog closes in' },
    spitter: { name: 'Spitter', art: 'spitter', hp: 44, atk: 11, cd: 1.8, mv: 0.6, range: 5, cost: 1.6, xp: 5, weak: 'quick', tough: 'fire', text: 'Spits from far away. Its aim is bad up close' },
    shade: { name: 'Shade', art: 'shade', hp: 54, atk: 13, cd: 1.1, mv: 0.34, range: 1, sly: 1, cost: 2, xp: 6, weak: 'light', tough: 'arrow', text: 'Walks past the front line to the weakest hero. Light dazzles it' },
    digger: { name: 'Digger', art: 'digger', hp: 70, atk: 12, cd: 1.3, mv: 0.45, range: 1, dig: 1, cost: 1.8, xp: 6, weak: 'bell', tough: 'fire', text: 'Tunnels under the ground and pops up in the middle of the party' },
    brute: { name: 'Husk', art: 'brute', hp: 165, atk: 24, cd: 2.4, mv: 0.8, range: 1, front: 1, cost: 3.4, xp: 11, weak: 'heavy', tough: 'arrow', text: 'Slow, huge, and very tough from the front. Raises both arms before it smashes' },
    lidjaw: { name: 'Lidjaw', art: 'lidjaw', hp: 95, atk: 16, cd: 1.2, mv: 0.42, range: 1, mimic: 1, cost: 2.4, xp: 9, weak: 'fire', text: 'Looks like a chest. Bites whoever opens it' },
    queen: { name: 'Mother Mire', art: 'queen', hp: 560, atk: 18, cd: 2, mv: 1.1, range: 4, cost: 12, xp: 60, big: 1, weak: 'fire', text: 'Spits, and keeps hatching Biters' },
    keeper: { name: 'The Snuffer', art: 'keeper', hp: 2600, atk: 34, cd: 1.9, mv: 0.7, range: 1, cost: 30, xp: 150, big: 1, weak: 'light', text: 'Pinches out the light, and pulls in whoever is far from it' },
  };
  const HIT = { warden: 'heavy', archer: 'arrow', lamp: 'fire', bell: 'bell', dancer: 'quick', mender: 'light' };

  /* ---------- the ten floors, each its own little world ---------- */
  // wild: what fills the ground nobody can walk on. open: the party can see across it
  const FLOORS = [
    null,
    { name: 'Long Meadow', time: 'Early morning', cols: 3, rows: 2, danger: 17, treasure: 4, mons: { biter: 1 }, special: 'Nothing special. A good place to start.', liam: 'Big. Yellow. Bitey.', luka: 'Liam says it’s a big yellow field with Biters in it.', find: 'inside the giant oak', goal: ['down', 'Nobody sits down'] },
    { name: 'Moth Orchard', time: 'Dusk', cols: 3, rows: 2, danger: 23, treasure: 5, mons: { moth: 3, biter: 2 }, special: 'The fruit glows, and the moths love it. They sit on the lantern and the fog closes in.', liam: 'Flappy. Flappy. Mine.', luka: 'Moths! And glowing apples. Liam took one.', find: 'under the oldest tree', goal: ['chests', 'Open every chest you can find'] },
    { name: 'The Little Walled Town', time: 'Noon', cols: 3, rows: 3, danger: 28, treasure: 6, mons: { biter: 2, spitter: 2 }, key: 1, traps: 6, special: 'The town gate is locked. The key is somewhere in town, and there are spikes in the streets.', liam: 'Knock knock.', luka: 'It’s a town with nobody home. And the gate is locked.', find: 'behind the town gate', goal: ['down', 'Nobody sits down'] },
    { name: 'Lily Lake', time: 'Clear night', cols: 3, rows: 3, danger: 30, treasure: 7, mons: { spitter: 3, digger: 1, biter: 2 }, water: 0.5, open: 1, special: 'Wet ground is slow, and everyone standing in it is wet. Wet monsters freeze.', liam: 'Wet. Spit. Wet.', luka: 'It’s a lake at night, and things spit at you. I don’t like the spitting.', find: 'on the biggest lily pad', goal: ['frozen', 'Freeze 5 monsters'] },
    { name: 'Lost Property Hills', time: 'Breezy afternoon', cols: 3, rows: 3, danger: 34, treasure: 13, mons: { biter: 3, spitter: 1 }, mimics: 0.3, special: 'Lots of treasure. Some of the chests bite.', liam: 'Hats! Boxes! Teeth!', luka: 'Hills made of lost hats! And loads of chests. Liam says some have teeth.', find: 'inside the top hat', goal: ['chests', 'Open every chest you can find'] },
    { name: 'Mushroom Night', time: 'Deep forest', cols: 3, rows: 3, danger: 38, treasure: 8, mons: { shade: 3, biter: 2, moth: 1 }, dark: 1, special: 'Thick fog. The lantern doesn’t reach far, and Shades hit harder outside its light.', liam: 'Dark. Hi, dark.', luka: 'It’s really dark. I’m not scared. Liam might be.', find: 'inside the tallest mushroom', goal: ['down', 'Nobody sits down'] },
    { name: 'Windmill Fields', time: 'Golden evening', cols: 3, rows: 3, danger: 40, treasure: 9, mons: { brute: 3, biter: 2, spitter: 1 }, special: 'Sleeping Husks. They’re very tough from the front, and weak from behind.', liam: 'Moo.', luka: 'It’s not cows. It’s Husks. They’re asleep, so shhh.', find: 'inside the windmill', goal: ['back', 'Land 25 hits from behind'] },
    { name: 'Honey Canyon', time: 'Hot orange noon', cols: 3, rows: 3, danger: 52, treasure: 9, mons: { biter: 4, digger: 2 }, queen: 1, water: 0.35, special: 'Sticky honey slows everyone. Mother Mire nests by the way up and keeps hatching Biters.', liam: 'Sticky! Big mama.', luka: 'Honey everywhere, and a BIG mama monster. She’s sitting by the stairs.', find: 'behind Mother Mire’s nest', goal: ['queen', 'Beat Mother Mire'] },
    { name: 'The Windy Islands', time: 'Bright high sky', cols: 4, rows: 3, danger: 58, treasure: 11, mons: { biter: 3, spitter: 2, shade: 1, brute: 1, moth: 2 }, key: 1, traps: 6, open: 1, special: 'A gate, and the key is on another island. Everything lives here.', liam: 'Up up up. Whee.', luka: 'Islands in the SKY. With bridges. And a gate, so we need a key.', find: 'at the top of the wind tower', goal: ['down', 'Nobody sits down'] },
    { name: 'The Door on the Hill', time: 'Midnight', cols: 0, rows: 0, danger: 0, treasure: 0, mons: {}, boss: 1, special: 'The Snuffer is holding a door shut. He puts out lights. Stay near the lantern.', liam: 'Old man. Sad.', luka: 'There’s a door with no house, and an old man holding it shut. Liam says he’s sad.', find: 'behind the Snuffer', goal: ['down', 'Nobody sits down'] },
  ];
  const TOP = FLOORS.length - 1;

  /* ---------- open ground: clearings joined by wide paths ---------- */
  const T = { WALL: 0, FLOOR: 1, WATER: 2, DOOR: 3, STAIRS: 4 };
  const SLOT = 16,
    BRUSH = 2.25; // paths are carved with this radius, so they are 5 tiles wide
  const D4 = [
    [1, 0],
    [0, 1],
    [-1, 0],
    [0, -1],
  ];
  // builds one floor. seed and variant choose the layout; f chooses the rules. Floor 10 is made by hand
  function makeFloor(seed, f, variant = 0) {
    const F = FLOORS[f];
    // boss floors look the same every time, but the dice are new for every try
    const id = mix(seed, f, variant);
    if (F.boss) seed = variant = 0;
    for (let tries = 0; tries < 300; tries++) {
      const r = rng(mix(seed, f * 131 + 7, variant, tries)),
        fl = build(r, F, f);
      if (fl && check(fl).ok) return Object.assign(fl, { seed, variant, f, tries, id });
    }
    throw new Error('no floor for ' + [seed, f, variant]);
  }
  function build(r, F, f) {
    let W, H, slots, edges, start, top;
    if (F.boss) {
      // a boss is alone up there: a small clearing, one more on the way for the story, and then the big one
      W = 45;
      H = 56;
      slots = [[22, 48, 5.6], [22, 34, 5.4], [22, 14, 10.5]].map(([cx, cy, R], i) => ({ x: i, y: 0, i, cx, cy, R }));
      edges = [[0, 1], [1, 2]].map(([a, b]) => [slots[a], slots[b]]);
      start = slots[0];
      top = slots[2];
    } else {
      const cols = F.cols,
        rows = F.rows;
      W = cols * SLOT + 1;
      H = rows * SLOT + 1;
      slots = [];
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) slots.push({ x, y });
      // odd shapes: bigger floors lose a corner or an edge
      const drop = slots.length >= 9 ? (r() < 0.6 ? 1 : 0) + (slots.length > 9 ? 2 : 0) : 0;
      for (let i = 0; i < drop; i++) slots.splice(Math.floor(r() * slots.length), 1);
      slots.forEach((s, i) => {
        s.i = i;
        s.R = 5.3 + r() * 1.1;
        s.cx = Math.round(s.x * SLOT + 8 + (r() - 0.5) * 2);
        s.cy = Math.round(s.y * SLOT + 8 + (r() - 0.5) * 2);
      });
      const at = (x, y) => slots.find((a) => a.x === x && a.y === y),
        seen = new Set();
      start = pick(r, slots);
      seen.add(start);
      edges = [];
      const front = [start];
      while (front.length) {
        const i = Math.floor(r() * front.length),
          a = front[i],
          nb = shuffle(r, D4.map(([dx, dy]) => at(a.x + dx, a.y + dy)).filter((b) => b && !seen.has(b)));
        if (!nb.length) {
          front.splice(i, 1);
          continue;
        }
        seen.add(nb[0]);
        edges.push([a, nb[0]]);
        front.push(nb[0]);
      }
      if (seen.size !== slots.length) return null;
      // the way up goes in a clearing far from the start
      const dist = new Map([[start, 0]]),
        q = [start];
      while (q.length) {
        const a = q.shift();
        edges.filter((e) => e.includes(a)).map((e) => (e[0] === a ? e[1] : e[0])).forEach((b) => {
          if (!dist.has(b)) {
            dist.set(b, dist.get(a) + 1);
            q.push(b);
          }
        });
      }
      const far = Math.max(...dist.values());
      if (far < 2 || far > 5) return null;
      top = pick(r, slots.filter((a) => dist.get(a) >= Math.max(2, far - (F.key ? 0 : 1)) && (!F.key || edges.filter((e) => e.includes(a)).length === 1)));
      if (!top) return null;
      for (const a of slots)
        for (const [dx, dy] of [[1, 0], [0, 1]]) {
          const b = at(a.x + dx, a.y + dy);
          if (!b || edges.some((e) => e.includes(a) && e.includes(b)) || (F.key && (a === top || b === top))) continue;
          if (r() < 0.3) edges.push([a, b]);
        }
    }
    const t = new Uint8Array(W * H),
      room = new Int16Array(W * H).fill(-1),
      road = new Uint8Array(W * H),
      K = (x, y) => y * W + x,
      inn = (x, y) => x > 0 && y > 0 && x < W - 1 && y < H - 1;
    // clearings with a soft, uneven edge
    slots.forEach((s) => {
      const p1 = r() * 6.28,
        p2 = r() * 6.28;
      for (let y = Math.floor(s.cy - 13); y <= s.cy + 13; y++)
        for (let x = Math.floor(s.cx - 13); x <= s.cx + 13; x++) {
          if (!inn(x, y)) continue;
          const a = Math.atan2(y - s.cy, x - s.cx),
            R = s.R * (1 + 0.09 * Math.sin(a * 3 + p1) + 0.06 * Math.sin(a * 5 + p2));
          if (Math.hypot(x - s.cx, y - s.cy) <= R) {
            t[K(x, y)] = T.FLOOR;
            room[K(x, y)] = s.i;
          }
        }
    });
    // winding paths, five tiles wide
    edges.forEach(([a, b]) => {
      const L = Math.hypot(b.cx - a.cx, b.cy - a.cy),
        nx = -(b.cy - a.cy) / L,
        ny = (b.cx - a.cx) / L,
        bend = (r() - 0.5) * 5;
      for (let q = 0; q <= 1; q += 0.4 / L) {
        const w = Math.sin(q * Math.PI) * bend,
          px = a.cx + (b.cx - a.cx) * q + nx * w,
          py = a.cy + (b.cy - a.cy) * q + ny * w;
        for (let y = Math.ceil(py - BRUSH); y <= py + BRUSH; y++)
          for (let x = Math.ceil(px - BRUSH); x <= px + BRUSH; x++) {
            if (!inn(x, y) || Math.hypot(x - px, y - py) > BRUSH) continue;
            const k = K(x, y);
            if (t[k] === T.WALL) t[k] = T.FLOOR;
            if (Math.hypot(x - px, y - py) < 1.4) road[k] = 1;
          }
      }
    });
    const rooms = slots.map((s) => ({ i: s.i, cx: s.cx, cy: s.cy, R: s.R }));
    // the landmark stands in the middle of the last clearing, and the way up is in front of it
    const C = rooms[top.i],
      LM = F.boss ? { x: C.cx, y: C.cy - 7 } : { x: C.cx, y: C.cy - 2 };
    for (let y = LM.y - 1; y <= LM.y + 1; y++) for (let x = LM.x - 1; x <= LM.x + 1; x++) t[K(x, y)] = T.WALL;
    const S0 = rooms[start.i],
      fl = { W, H, t, room, road, rooms, wide: null, start: { x: S0.cx, y: S0.cy }, stairs: { x: LM.x, y: LM.y + 2 }, landmark: LM, topRoom: top.i, startRoom: start.i, doors: [], key: null, chests: [], mons: [], traps: [], rocks: [] };
    if (t[K(fl.stairs.x, fl.stairs.y)] !== T.FLOOR) return null;
    // wet or sticky ground
    if (F.water)
      rooms.forEach((R) => {
        if (R.i === start.i || r() > F.water + 0.25) return;
        const n = 1 + Math.floor(r() * 2);
        for (let j = 0; j < n; j++) {
          const a = r() * 6.28,
            px = R.cx + Math.cos(a) * 2.6,
            py = R.cy + Math.sin(a) * 2.6,
            rr = 1.8 + r() * 1.5;
          for (let y = Math.floor(py - 4); y <= py + 4; y++)
            for (let x = Math.floor(px - 4); x <= px + 4; x++)
              if (inn(x, y) && t[K(x, y)] === T.FLOOR && Math.hypot(x - px, y - py) < rr && Math.abs(x - fl.stairs.x) + Math.abs(y - fl.stairs.y) > 2) t[K(x, y)] = T.WATER;
        }
      });
    t[K(fl.stairs.x, fl.stairs.y)] = T.STAIRS;
    fl.wide = wideOk(fl, r);
    if (!fl.wide) return null;
    // the gate: a line right across the only path to the last clearing
    if (F.key) {
      const e = edges.find((q) => q.includes(top)),
        o = e[0] === top ? e[1] : e[0],
        hor = o.y === top.y,
        line = hor ? Math.max(o.x, top.x) * SLOT : Math.max(o.y, top.y) * SLOT;
      for (let k = 0; k < W * H; k++) {
        const x = k % W,
          y = (k / W) | 0;
        if ((hor ? x === line && Math.floor(y / SLOT) === top.y : y === line && Math.floor(x / SLOT) === top.x) && t[k] !== T.WALL) {
          t[k] = T.DOOR;
          fl.doors.push({ x, y });
        }
      }
      if (fl.doors.length < 4) return null;
      fl.gate = { hor: hor ? 1 : 0, x: fl.doors.reduce((a, d) => a + d.x, 0) / fl.doors.length, y: fl.doors.reduce((a, d) => a + d.y, 0) / fl.doors.length };
      const d = bfs(fl, [fl.start], false),
        cand = rooms.filter((R) => R.i !== top.i && R.i !== start.i && d[K(R.cx, R.cy)] < 1e8).sort((p, q) => d[K(q.cx, q.cy)] - d[K(p.cx, p.cy)]);
      if (!cand.length) return null;
      const kt = freeTile(r, fl, cand[Math.floor(r() * Math.min(2, cand.length))], 1, 4);
      if (!kt) return null;
      fl.key = { x: kt[0], y: kt[1] };
    }
    // treasure sits near the edges, off the path
    let tb = F.treasure;
    const cr = shuffle(r, rooms.filter((R) => R.i !== start.i));
    for (let i = 0; tb > 0 && i < 60; i++) {
      const R = cr[i % cr.length],
        p = freeTile(r, fl, R, 2.5, R.R - 1.2, true);
      if (!p) continue;
      const rich = tb >= 2 && r() < 0.2 + f * 0.03;
      fl.chests.push({ x: p[0], y: p[1], rich: rich ? 1 : 0, mimic: 0 });
      tb -= rich ? 2 : 1;
    }
    if (F.mimics) fl.chests.forEach((c) => r() < F.mimics && (c.mimic = 1));
    // danger: groups of monsters, some in every clearing but the first
    let db = F.danger - fl.chests.filter((c) => c.mimic).length * MON.lidjaw.cost;
    const kinds = Object.entries(F.mons),
      tw = kinds.reduce((a, [, w]) => a + w, 0);
    if (F.boss) fl.mons.push({ type: F.boss, x: C.cx, y: C.cy - 2, room: C.i, group: 0 });
    if (F.queen) {
      fl.mons.push({ type: 'queen', x: C.cx, y: Math.min(H - 3, C.cy + 2), room: C.i, group: 99 });
      db -= MON.queen.cost;
    }
    const mr = shuffle(r, rooms.filter((R) => R.i !== start.i && !((F.boss || F.queen) && R.i === top.i)));
    for (let i = 0; db > 0.5 && i < 40; i++) {
      let roll = r() * tw,
        type = kinds[0][0];
      for (const [k, w] of kinds)
        if ((roll -= w) < 0) {
          type = k;
          break;
        }
      if (i === 0) type = kinds[0][0];
      const R = mr[i % mr.length],
        P = MON[type].pack,
        n = Math.max(1, Math.min(Math.round(db / MON[type].cost), P ? P + Math.floor(r() * 3) : MON[type].cost > 2.6 && type !== 'brute' ? 1 + (r() < 0.6 ? 1 : 0) : type === 'brute' ? 1 + (r() < 0.4 ? 1 : 0) : type === 'biter' ? 3 + Math.floor(r() * 3) : 2 + Math.floor(r() * 2))),
        c = freeTile(r, fl, R, 0, R.R - 1.5);
      if (!c) continue;
      for (let j = 0; j < n && db > 0.5; j++) {
        const p = freeTile(r, fl, { cx: c[0], cy: c[1], i: R.i }, 0, 2.6);
        if (!p) break;
        fl.mons.push({ type, x: p[0], y: p[1], room: R.i, group: i + 1 });
        db -= MON[type].cost;
      }
    }
    // somebody with a name, in the middle of the tour
    if (F.named) {
      const R = mr[Math.min(1, mr.length - 1)],
        p = freeTile(r, fl, R, 0, R.R - 2);
      if (p) fl.mons.push({ type: F.named.type, x: p[0], y: p[1], room: R.i, group: 77, named: 1 });
    }
    // hidden spikes on the paths
    const dS = bfs(fl, [fl.start], true);
    for (let i = 0; i < (F.traps || 0); i++) {
      const c = [];
      for (let k = 0; k < W * H; k++) if (t[k] === T.FLOOR && room[k] < 0 && dS[k] > 6 && !taken(fl, k % W, (k / W) | 0) && fl.traps.every((p) => Math.hypot(p.x - (k % W), p.y - ((k / W) | 0)) > 4)) c.push(k);
      if (!c.length) break;
      const k = pick(r, c);
      fl.traps.push({ x: k % W, y: (k / W) | 0 });
    }
    // a small story spot next to the way there, on floors that have one
    const mid = rooms.filter((R) => R.i !== start.i && R.i !== top.i).sort((a, b) => dS[K(a.cx, a.cy)] - dS[K(b.cx, b.cy)])[0];
    if (mid) fl.story = { x: mid.cx, y: mid.cy };
    return fl;
  }
  // every place that matters must be joined by ground at least 4 tiles wide. Then a few single rocks go in, with room to walk round
  function wideOk(fl, r) {
    const { W, H, t } = fl,
      K = (x, y) => y * W + x,
      ok = new Uint8Array(W * H),
      go = (x, y) => t[K(x, y)] !== T.WALL;
    for (let y = 0; y < H - 4; y++)
      for (let x = 0; x < W - 4; x++) {
        let all = 1;
        for (let b = 0; b < 4 && all; b++) for (let a = 0; a < 4; a++) if (!go(x + a, y + b)) all = 0;
        ok[K(x, y)] = all;
      }
    let s = -1;
    for (let b = -3; b <= 0; b++) for (let a = -3; a <= 0; a++) if (ok[K(fl.start.x + a, fl.start.y + b)]) s = K(fl.start.x + a, fl.start.y + b);
    if (s < 0) return null;
    const seen = new Uint8Array(W * H),
      q = [s];
    seen[s] = 1;
    while (q.length) {
      const k = q.pop();
      for (const [dx, dy] of D4) {
        const j = k + dx + dy * W;
        if (ok[j] && !seen[j]) {
          seen[j] = 1;
          q.push(j);
        }
      }
    }
    const near = (p) => {
      for (let b = -5; b <= 3; b++) for (let a = -5; a <= 3; a++) if (seen[K(p.x + a, p.y + b)]) return true;
      return false;
    };
    if (!fl.rooms.every((R) => near({ x: R.cx, y: R.cy }))) return null;
    fl.rooms.forEach((R) => {
      for (let i = 0; i < 3; i++) {
        const a = r() * 6.28,
          d = 2 + r() * (R.R - 3.4),
          x = Math.round(R.cx + Math.cos(a) * d),
          y = Math.round(R.cy + Math.sin(a) * d);
        let free = 1;
        for (let v = -2; v <= 2; v++) for (let u = -2; u <= 2; u++) if (t[K(x + u, y + v)] !== T.FLOOR || fl.road[K(x + u, y + v)]) free = 0;
        if (!free || Math.hypot(x - fl.stairs.x, y - fl.stairs.y) < 4 || Math.hypot(x - fl.start.x, y - fl.start.y) < 4) continue;
        t[K(x, y)] = T.WALL;
        fl.rocks.push({ x, y });
      }
    });
    return true;
  }
  function taken(fl, x, y) {
    const on = (p) => p && p.x === x && p.y === y;
    return on(fl.start) || on(fl.stairs) || on(fl.key) || fl.doors.some(on) || fl.chests.some(on) || fl.mons.some(on);
  }
  // a free tile between lo and hi tiles from the middle of a clearing. alone: keep away from other things
  function freeTile(r, fl, R, lo, hi, alone) {
    const c = [];
    for (let y = Math.max(1, Math.floor(R.cy - hi)); y <= Math.min(fl.H - 2, R.cy + hi); y++)
      for (let x = Math.max(1, Math.floor(R.cx - hi)); x <= Math.min(fl.W - 2, R.cx + hi); x++) {
        const d = Math.hypot(x - R.cx, y - R.cy);
        if (d < lo || d > hi || fl.t[y * fl.W + x] !== T.FLOOR || taken(fl, x, y)) continue;
        if (Math.hypot(x - fl.stairs.x, y - fl.stairs.y) < 2.5) continue;
        if (alone && (fl.road[y * fl.W + x] || fl.chests.some((q) => Math.hypot(q.x - x, q.y - y) < 3) || D4.some(([a, b]) => fl.t[(y + b) * fl.W + x + a] === T.WALL))) continue;
        c.push([x, y]);
      }
    return c.length ? pick(r, c) : null;
  }
  const pass = (c, open) => c === T.FLOOR || c === T.WATER || c === T.STAIRS || (open && c === T.DOOR);
  // walking distance from the goals over the whole floor. open: whether the locked door counts as open
  function bfs(fl, goals, open) {
    const d = new Float32Array(fl.W * fl.H).fill(1e9),
      q = new Int32Array(fl.W * fl.H);
    let h = 0,
      n = 0;
    goals.forEach((p) => {
      d[p.y * fl.W + p.x] = 0;
      q[n++] = p.y * fl.W + p.x;
    });
    while (h < n) {
      const k = q[h++],
        x = k % fl.W,
        y = (k / fl.W) | 0;
      for (const [dx, dy] of D4) {
        const u = x + dx,
          v = y + dy;
        if (u < 0 || v < 0 || u >= fl.W || v >= fl.H) continue;
        const j = v * fl.W + u;
        if (d[j] < 1e8 || !pass(fl.t[j], open)) continue;
        d[j] = d[k] + 1;
        q[n++] = j;
      }
    }
    return d;
  }
  // the fairness rules every floor must keep
  function check(fl) {
    const K = (p) => p.y * fl.W + p.x,
      shut = bfs(fl, [fl.start], false),
      open = bfs(fl, [fl.start], true),
      out = { ok: true, why: [] };
    const bad = (s) => {
      out.ok = false;
      out.why.push(s);
    };
    if (open[K(fl.stairs)] > 1e8) bad('stairs unreachable');
    if (fl.doors.length) {
      if (!fl.key) bad('locked gate without a key');
      else if (shut[K(fl.key)] > 1e8) bad('key behind its own gate');
      if (shut[K(fl.stairs)] < 1e8) bad('gate does not lock the way up');
    }
    fl.chests.forEach((c) => open[K(c)] > 1e8 && bad('chest unreachable'));
    fl.mons.forEach((m) => open[K(m)] > 1e8 && bad('monster walled in'));
    if (fl.t[K(fl.start)] !== T.FLOOR) bad('start not floor');
    if (!fl.wide) bad('path too narrow');
    return out;
  }

  Object.assign(LS, {
    rng,
    mix,
    pick,
    shuffle,
    HEROES,
    JOBS,
    SKILLS,
    SKILL_AT,
    slotsAt,
    BIG,
    GEAR,
    slotOf,
    fits,
    useful,
    SUPPLY,
    HIT,
    MON,
    FLOORS,
    TOP,
    T,
    D4,
    makeFloor,
    bfs,
    check,
    pass,
  });
  if (typeof module !== 'undefined') module.exports = LS;
})(typeof window !== 'undefined' ? window : globalThis);
