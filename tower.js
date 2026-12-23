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
      blurb: 'Carries the lantern. Pulls monsters in and holds them.',
      paths: {
        a: ['Bulwark', 'Hold the line also shields every friend near him'],
        b: ['Avalanche', 'Hits 35% harder and every hit pushes the monster back'],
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
      blurb: 'Shoots from far away. Spots traps.',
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
      blurb: 'Fire that hits groups and lights up the dark.',
      paths: {
        a: ['Sunkeeper', 'Fireballs are 50% bigger and leave fire behind'],
        b: ['Lamplighter', 'The lantern burns 30% slower and shines further'],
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
        a: ['Loudest Bell', 'Toll stuns for twice as long'],
        b: ['Bell Choir', 'Everyone in the party gets March'],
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
      blurb: 'Tiny and fearless. Turns up behind the monsters.',
      paths: {
        a: ['Zoomies', 'Shadow step every 2 seconds'],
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
        b: ['Old Promise', 'Wards every friend at once'],
      },
    },
  };
  const JOBS = Object.keys(HEROES);
  const SKILLS = {
    taunt: ['Taunt', 'Monsters within 3 tiles go for Joma first'],
    shield: ['Shield wall', 'Hits from the front do half damage'],
    shove: ['Shove', 'Every 5s, knocks a monster back a tile and stuns it'],
    iron: ['Iron skin', 'Takes 20% less damage'],
    pin: ['Pinning shot', 'Every 3rd arrow slows the target'],
    twin: ['Twin shot', 'Every 4th shot fires two arrows'],
    eye: ['Keen eye', '+1 range'],
    spot: ['Sharp eyes', 'Spots traps 3 tiles away, so the party walks around them'],
    blast: ['Fireball', 'Also burns everything next to the target'],
    ignite: ['Ignite', 'Targets keep burning for 4s'],
    flare: ['Flare', 'Every 8s, lights up the area around the target'],
    trim: ['Trim the wick', 'The lantern burns 15% slower'],
    mend: ['Mend', 'Heals 50% more'],
    spread: ['Shared mend', 'Friends next to the target heal too'],
    ward: ['Ward', 'Every 6s, shields a friend from 30 damage'],
    revive: ['Second wind', 'Once a floor, gets a tired friend back up'],
    step: ['Shadow step', 'Every 4s, jumps behind a monster within 4 tiles'],
    backstab: ['Backstab', 'Hits from behind do 50% more'],
    riposte: ['Riposte', '35% chance to hit back when struck'],
    finish: ['Finisher', '+60% damage to monsters under 35% health'],
    toll: ['Toll', 'Every 7s, stuns monsters within 2 tiles'],
    march: ['March', 'Friends within 2 tiles act 20% faster'],
    alarm: ['Alarm', 'Monsters within 3 tiles take 20% more damage'],
    echo: ['Echo', 'Bell skills reach 1 tile further'],
  };
  // when each of a hero's four skills can be learned, and how many can be on at once
  const SKILL_AT = [1, 3, 5, 7];
  const slotsAt = (lvl) => (lvl >= 8 ? 3 : lvl >= 4 ? 2 : 1);
  // each hero's big move. It charges as they fight and goes off by itself
  const BIG = {
    warden: ['Hold the line', 'Pulls in every monster within 3 tiles, stuns them, and gains a 70 health shield'],
    archer: ['Arrow rain', 'Up to 8 arrows at once, one for each monster in sight'],
    lamp: ['Little sun', 'A huge blast that hits 2 tiles around and lights the area'],
    mender: ['Morning light', 'Heals every friend for half their health and gets one tired friend back up'],
    dancer: ['Six steps', 'Dashes between up to 6 monsters and bonks each one'],
    bell: ['The great bell', 'Stuns every monster within 4 tiles'],
  };

  /* ---------- gear: a run puts what it finds at risk ---------- */
  // key: [name, kind, price, text, effects, tier]
  const GEAR = {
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
    cloak: ['Shade cloak', 'armor', 50, '+20 health, monsters look for others first', { hp: 20, hide: 1 }, 2],
    ember: ['Ember ring', 'charm', 50, 'Hits set monsters on fire', { burn: 1 }, 2],
    boots: ['Swift boots', 'charm', 40, 'Acts 15% faster', { fast: 0.15 }, 1],
    lens: ['Night lens', 'charm', 55, 'Sees monsters in the dark, and hits them without losing strength', { lens: 1 }, 2],
    heart: ['Heart stone', 'charm', 55, 'Heals 1.5 health a second', { regen: 1.5 }, 2],
    coin: ['Lucky coin', 'charm', 35, 'Chests give 40% more gold', { gold: 0.4 }, 1],
    pinl: ['Lantern pin', 'charm', 60, 'Carries a small light of its own', { light: 1.8 }, 2],
  };
  const slotOf = (k) => (GEAR[k][1] === 'armor' || GEAR[k][1] === 'charm' ? GEAR[k][1] : 'weapon');
  const fits = (job, k) => slotOf(k) !== 'weapon' || GEAR[k][1] === HEROES[job].w;
  // gear that does nothing for this hero is never offered to them
  const useful = (job, k) => fits(job, k) && !(GEAR[k][4].heal && job !== 'mender');

  // supplies take bag space, so more supplies means less room for treasure
  const SUPPLY = {
    oil: ['Oil flask', 8, 'Refills the lantern by 35 when it runs low'],
    bread: ['Bread', 6, 'Heals a tired-looking hero for 60. Joma wants all of it'],
    tea: ['Wake-up tea', 14, 'Gets a hero who sat down back up'],
  };
  const BAG = 8;

  /* ---------- monsters ---------- */
  // art: which drawing in sprite.js. cost: how much of a floor's danger budget it uses
  const MON = {
    biter: { name: 'Biter', art: 'biter', hp: 40, atk: 8, cd: 1, mv: 0.45, range: 1, cost: 1, xp: 3, text: 'Fast and weak. Bites whoever is closest' },
    moth: { name: 'Gloom moth', art: 'moth', hp: 30, atk: 6, cd: 1, mv: 0.4, range: 1, fly: 1, cost: 1.2, xp: 3, text: 'Flies at the lantern and drinks its oil' },
    spitter: { name: 'Spitter', art: 'spitter', hp: 40, atk: 11, cd: 1.7, mv: 0.6, range: 4, cost: 1.6, xp: 5, text: 'Spits from 4 tiles away' },
    shade: { name: 'Shade', art: 'shade', hp: 54, atk: 14, cd: 1.1, mv: 0.36, range: 1, sly: 1, cost: 2, xp: 6, text: 'Only seen up close. Hits 40% harder in the dark' },
    digger: { name: 'Digger', art: 'digger', hp: 70, atk: 12, cd: 1.3, mv: 0.55, range: 1, dig: 1, cost: 1.8, xp: 6, text: 'Tunnels under the floor and comes up behind the party' },
    brute: { name: 'Husk', art: 'brute', hp: 150, atk: 20, cd: 1.8, mv: 0.95, range: 1, front: 1, cost: 3, xp: 11, text: 'Slow and very tough from the front. Hits from behind land fully' },
    lidjaw: { name: 'Lidjaw', art: 'lidjaw', hp: 85, atk: 15, cd: 1.2, mv: 0.5, range: 1, mimic: 1, cost: 2.4, xp: 9, text: 'Looks like a chest. Bites whoever opens it' },
    queen: { name: 'Mother Mire', art: 'queen', hp: 520, atk: 18, cd: 2, mv: 1.3, range: 3, cost: 12, xp: 60, big: 1, text: 'Spits from 3 tiles away and hatches Biters' },
    keeper: { name: 'The Wickwarden', art: 'keeper', hp: 3400, atk: 37, cd: 1.8, mv: 0.9, range: 1, cost: 30, xp: 150, big: 1, text: 'Keeper of the stairs. Snuffs the light and calls moths' },
  };

  /* ---------- the ten floors ---------- */
  // cols, rows: 3,
  // hard floors are followed by a slightly easier one with good treasure, so the climb has a rhythm
  const FLOORS = [
    null,
    {
      name: 'The Long Hall',
      cols: 3,
      rows: 3,
      danger: 34,
      treasure: 5,
      mons: { biter: 1 },
      hint: 'Wide halls and a few Biters. A good floor to learn on.',
      goal: ['chests', 'Open every chest'],
      teach: 'start',
    },
    {
      name: 'Moth Roost',
      cols: 3,
      rows: 3,
      danger: 22,
      treasure: 5,
      mons: { moth: 3, biter: 1 },
      oilMul: 1.25,
      hint: 'Gloom moths roost here. They fly at the lantern and drink its oil.',
      goal: ['oil', 'Reach the stairs with half the oil left'],
      teach: 'supplies',
    },
    {
      name: 'The Locked Stair',
      cols: 4,
      rows: 3,
      danger: 22,
      treasure: 6,
      mons: { biter: 2, spitter: 1, moth: 1 },
      key: 1,
      traps: 4,
      hint: 'The stairs are behind a locked door. The key is in a side room, and the halls have hidden spikes.',
      goal: ['down', 'Nobody sits down'],
      teach: 'gear',
    },
    {
      name: 'The Flooded Halls',
      cols: 3,
      rows: 3,
      danger: 27,
      treasure: 7,
      mons: { spitter: 3, digger: 1, biter: 1 },
      water: 0.45,
      hint: 'Flooded halls. Wading is slow and burns oil, and Spitters shoot across the water.',
      goal: ['quick', 'Clear it in under 2 minutes'],
      teach: 'orders',
    },
    {
      name: 'The Counting Room',
      cols: 4,
      rows: 3,
      danger: 30,
      treasure: 13,
      mons: { biter: 1, lidjaw: 1 },
      mimics: 0.3,
      hint: 'A treasure floor. Many chests, but some of them bite back.',
      goal: ['chests', 'Open every chest'],
      teach: 'march',
    },
    {
      name: 'The Dark Stacks',
      cols: 4,
      rows: 3,
      danger: 46,
      treasure: 8,
      mons: { shade: 3, biter: 1, moth: 1 },
      dark: 1,
      hint: 'Very dark. The lantern reaches less far, and Shades hit 40% harder in the dark.',
      goal: ['down', 'Nobody sits down'],
    },
    {
      name: 'Husk Barracks',
      cols: 4,
      rows: 3,
      danger: 32,
      treasure: 13,
      mons: { brute: 2, biter: 1, spitter: 1 },
      hint: 'Husks sleep here. They are very tough from the front and weak from behind.',
      goal: ['back', 'Land 10 hits from behind'],
    },
    {
      name: 'The Nest',
      cols: 4,
      rows: 3,
      danger: 66,
      treasure: 9,
      mons: { biter: 3, digger: 1, queen: 0 },
      queen: 1,
      hint: 'Mother Mire nests by the stairs and keeps hatching Biters. Diggers come up behind the party.',
      goal: ['queen', 'Beat Mother Mire'],
    },
    {
      name: 'The Long Climb',
      cols: 4,
      rows: 4,
      danger: 64,
      treasure: 12,
      mons: { biter: 2, spitter: 1, shade: 1, brute: 1, moth: 1 },
      key: 1,
      traps: 6,
      hint: 'A long floor with the stairs locked away. Bring oil, or you will finish it in the dark.',
      goal: ['oil', 'Reach the stairs with a quarter of the oil left'],
    },
    {
      name: 'The Wickwarden',
      cols: 4,
      rows: 3,
      danger: 24,
      treasure: 8,
      mons: { moth: 2, biter: 1, shade: 1 },
      boss: 1,
      hint: 'The keeper of the stairs waits at the top. It snuffs the light and calls moths. Bring oil and tea.',
      goal: ['down', 'Nobody sits down'],
    },
  ];
  const TOP = FLOORS.length - 1;

  /* ---------- handmade rooms ---------- */
  // . floor  # pillar or shelf  ~ water  c chest spot. Luka gives each kind of room a name of his own
  const ROOMS = [
    { k: 'hall', w: 7, h: 5, m: ['.......', '.......', '.......', '.......', '.......'], luka: 'the Running Room', n: 4 },
    { k: 'pillars', w: 7, h: 7, m: ['.......', '.#...#.', '.......', '...c...', '.......', '.#...#.', '.......'], luka: 'the Hide-and-seek Room', n: 3 },
    { k: 'library', w: 7, h: 5, m: ['c......', '.##.##.', '.......', '.##.##.', '......c'], luka: 'the Book Fort', n: 3 },
    { k: 'kitchen', w: 6, h: 5, m: ['c.....', '......', '..##..', '......', '.....c'], luka: 'the Soup Room', n: 2 },
    { k: 'chapel', w: 7, h: 7, m: ['##...##', '#.....#', '.......', '...c...', '.......', '#.....#', '##...##'], luka: 'the Echo Room', n: 2 },
    { k: 'cistern', w: 7, h: 6, m: ['.......', '.~~~~~.', '.~~~~~.', '.~~~~~.', '.......', 'c.....c'], luka: 'the Splash Room', n: 2, wet: 1 },
    { k: 'store', w: 5, h: 5, m: ['c...c', '.....', '.....', '.....', 'c...c'], luka: 'my Treasure Room', n: 2 },
    { k: 'cell', w: 5, h: 4, m: ['.....', '.....', '.....', '....c'], luka: 'the Small Room', n: 3 },
    { k: 'round', w: 7, h: 7, m: ['##...##', '#.....#', '.......', '...#...', '.......', '#.....#', '##...##'], luka: 'the Round Room', n: 2 },
    { k: 'gallery', w: 7, h: 4, m: ['.......', '.#.#.#.', '.......', 'c.....c'], luka: 'the Fence Room', n: 2 },
    { k: 'pool', w: 6, h: 6, m: ['......', '.~~~~.', '.~##~.', '.~~~~.', '......', 'c....c'], luka: 'the Fountain Room', n: 1, wet: 1 },
    { k: 'map', w: 6, h: 6, m: ['......', '.#..#.', '......', '......', '.#..#.', 'c....c'], luka: 'the Map Room', n: 2 },
  ];
  const ROOM_K = Object.fromEntries(ROOMS.map((r) => [r.k, r]));

  // tile codes
  const T = { WALL: 0, FLOOR: 1, WATER: 2, DOOR: 3, STAIRS: 4 };
  const SLOT = 9;
  const D4 = [
    [1, 0],
    [0, 1],
    [-1, 0],
    [0, -1],
  ];

  // turn a room drawing: q quarter turns, then maybe a mirror
  function orient(m, q, flip) {
    let g = m.map((s) => s.split(''));
    for (let i = 0; i < q; i++) g = g[0].map((_, x) => g.map((row) => row[x]).reverse());
    if (flip) g = g.map((row) => row.slice().reverse());
    return g;
  }

  // builds one floor. seed and variant choose the layout; f chooses the rules
  function makeFloor(seed, f, variant = 0) {
    const F = FLOORS[f];
    for (let tries = 0; tries < 200; tries++) {
      const r = rng(mix(seed, f * 131 + 7, variant, tries)),
        fl = build(r, F, f);
      if (fl && check(fl).ok) {
        fl.seed = seed;
        fl.variant = variant;
        fl.f = f;
        fl.tries = tries;
        fl.id = mix(seed, f, variant);
        return fl;
      }
    }
    throw new Error('no floor for ' + [seed, f, variant]);
  }

  function build(r, F, f) {
    const cols = F.cols,
      rows = F.rows,
      W = cols * SLOT + 1,
      H = rows * SLOT + 1,
      t = new Uint8Array(W * H),
      room = new Int16Array(W * H).fill(-1),
      K = (x, y) => y * W + x;
    // which room slots exist: drop a few corners for odd shapes
    const act = [];
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) act.push({ x, y, on: true });
    const drop = cols * rows >= 12 ? Math.floor(r() * 3) : r() < 0.5 ? 1 : 0;
    for (let i = 0; i < drop; i++) {
      const c = pick(r, act.filter((a) => a.on && a.y > 0 && a.y < rows - 1));
      if (c) c.on = false;
    }
    const at = (x, y) => act.find((a) => a.x === x && a.y === y && a.on);
    const live = act.filter((a) => a.on);
    // spanning tree over slots, then a few loops
    const start = pick(
        r,
        live.filter((a) => a.y === rows - 1),
      ),
      seen = new Set([start]),
      edges = [];
    const front = [start];
    while (front.length) {
      const i = Math.floor(r() * front.length),
        a = front[i],
        nb = shuffle(
          r,
          D4.map(([dx, dy]) => at(a.x + dx, a.y + dy)).filter((b) => b && !seen.has(b)),
        );
      if (!nb.length) {
        front.splice(i, 1);
        continue;
      }
      seen.add(nb[0]);
      edges.push([a, nb[0]]);
      front.push(nb[0]);
    }
    if (seen.size !== live.length) return null;
    // the stairs go in the slot that is furthest from the start
    const dist = new Map([[start, 0]]),
      q = [start];
    while (q.length) {
      const a = q.shift();
      for (const [x, y] of edges.filter((e) => e.includes(a)).map((e) => (e[0] === a ? e[1] : e[0])).map((b) => [b.x, b.y])) {
        const b = at(x, y);
        if (!dist.has(b)) {
          dist.set(b, dist.get(a) + 1);
          q.push(b);
        }
      }
    }
    const far = Math.max(...dist.values()),
      top = pick(
        r,
        live.filter((a) => dist.get(a) >= far - (F.key ? 0 : 1) && a !== start),
      );
    // extra loops make routes, but a locked stair room keeps one way in
    for (const a of live)
      for (const [dx, dy] of [
        [1, 0],
        [0, 1],
      ]) {
        const b = at(a.x + dx, a.y + dy);
        if (!b || edges.some((e) => e.includes(a) && e.includes(b))) continue;
        if (F.key && (a === top || b === top)) continue;
        if (r() < 0.22) edges.push([a, b]);
      }
    // rooms
    const rooms = live.map((a, i) => {
      const base =
          a === start
            ? ROOM_K[pick(r, ['hall', 'cell', 'kitchen'])]
            : a === top
              ? ROOM_K[pick(r, ['chapel', 'round', 'hall', 'pillars'])]
              : pickRoom(r, F),
        q4 = Math.floor(r() * 4),
        g = orient(base.m, q4, r() < 0.5),
        h = g.length,
        w = g[0].length,
        x0 = a.x * SLOT + 1 + Math.floor(r() * (SLOT - 1 - w)),
        y0 = a.y * SLOT + 1 + Math.floor(r() * (SLOT - 1 - h));
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          const c = g[y][x],
            k = K(x0 + x, y0 + y);
          t[k] = c === '#' ? T.WALL : c === '~' ? T.WATER : T.FLOOR;
          if (c !== '#') room[k] = i;
        }
      const spots = [];
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (g[y][x] === 'c') spots.push([x0 + x, y0 + y]);
      a.room = i;
      return { i, k: base.k, x0, y0, w, h, cx: x0 + (w >> 1), cy: y0 + (h >> 1), spots, slot: a, wet: !!base.wet };
    });
    // corridors between joined rooms
    const doors = [];
    const carve = (x, y) => {
      const k = K(x, y);
      if (t[k] === T.WALL) t[k] = T.FLOOR;
    };
    edges.forEach(([a, b]) => {
      const A = rooms[a.room],
        B = rooms[b.room],
        horiz = a.y === b.y;
      let [P, Q] = horiz ? (a.x < b.x ? [A, B] : [B, A]) : a.y < b.y ? [A, B] : [B, A];
      const path = [];
      if (horiz) {
        const lo = Math.max(P.y0, Q.y0),
          hi = Math.min(P.y0 + P.h, Q.y0 + Q.h) - 1;
        const y1 = lo <= hi ? lo + Math.floor(r() * (hi - lo + 1)) : P.y0 + Math.floor(r() * P.h),
          y2 = lo <= hi ? y1 : Q.y0 + Math.floor(r() * Q.h),
          mx = (P.slot.x + 1) * SLOT;
        for (let x = P.x0 + P.w - 1; x <= mx; x++) path.push([x, y1]);
        for (let y = Math.min(y1, y2); y <= Math.max(y1, y2); y++) path.push([mx, y]);
        for (let x = mx; x <= Q.x0; x++) path.push([x, y2]);
      } else {
        const lo = Math.max(P.x0, Q.x0),
          hi = Math.min(P.x0 + P.w, Q.x0 + Q.w) - 1;
        const x1 = lo <= hi ? lo + Math.floor(r() * (hi - lo + 1)) : P.x0 + Math.floor(r() * P.w),
          x2 = lo <= hi ? x1 : Q.x0 + Math.floor(r() * Q.w),
          my = (P.slot.y + 1) * SLOT;
        for (let y = P.y0 + P.h - 1; y <= my; y++) path.push([x1, y]);
        for (let x = Math.min(x1, x2); x <= Math.max(x1, x2); x++) path.push([x, my]);
        for (let y = my; y <= Q.y0; y++) path.push([x2, y]);
      }
      path.forEach(([x, y]) => carve(x, y));
      // the corridor tile right outside the stair room, for a locked door
      if (a.room === top.room || b.room === top.room) {
        const T0 = rooms[top.room],
          inT = ([x, y]) => x >= T0.x0 && y >= T0.y0 && x < T0.x0 + T0.w && y < T0.y0 + T0.h,
          j = path.findIndex(inT) === 0 ? path.findIndex((p) => !inT(p)) : path.findIndex(inT) - 1;
        if (j >= 0) doors.push(path[j]);
      }
    });
    // flooded floors: wet rooms and corridors
    if (F.water) {
      rooms.forEach((R, i) => {
        if (R.slot === start || R.slot === top || r() > F.water) return;
        for (let y = R.y0; y < R.y0 + R.h; y++)
          for (let x = R.x0; x < R.x0 + R.w; x++) if (t[K(x, y)] === T.FLOOR && r() < 0.8) t[K(x, y)] = T.WATER;
      });
      for (let k = 0; k < W * H; k++) if (t[k] === T.FLOOR && room[k] < 0 && r() < F.water * 0.7) t[k] = T.WATER;
    }
    const S0 = rooms[start.room],
      S1 = rooms[top.room];
    const fl = {
      W,
      H,
      t,
      room,
      rooms,
      start: { x: S0.cx, y: S0.cy },
      stairs: { x: S1.cx, y: S1.cy },
      topRoom: top.room,
      startRoom: start.room,
      door: null,
      key: null,
      chests: [],
      mons: [],
      traps: [],
    };
    t[K(S1.cx, S1.cy)] = T.STAIRS;
    t[K(S0.cx, S0.cy)] = T.FLOOR;
    // locked door and its key
    if (F.key) {
      if (!doors.length) return null;
      const [dx, dy] = doors[0];
      t[K(dx, dy)] = T.DOOR;
      fl.door = { x: dx, y: dy };
      const d = bfs(fl, [fl.start], false),
        cand = rooms.filter((R) => R.i !== top.room && R.i !== start.room && d[K(R.cx, R.cy)] < 1e8);
      if (!cand.length) return null;
      // a side room far from the start, so the key is worth the walk
      cand.sort((p, q) => d[K(q.cx, q.cy)] - d[K(p.cx, p.cy)]);
      const R = cand[Math.floor(r() * Math.min(2, cand.length))],
        kt = freeTile(r, fl, R, true);
      if (!kt) return null;
      fl.key = { x: kt[0], y: kt[1] };
    }
    // treasure budget: each chest is worth 1, rare ones 2
    let tb = F.treasure;
    const chestRooms = shuffle(
      r,
      rooms.filter((R) => R.i !== start.room),
    );
    for (let i = 0; tb > 0 && i < 40; i++) {
      const R = chestRooms[i % chestRooms.length],
        spot = R.spots.filter(([x, y]) => !taken(fl, x, y) && t[K(x, y)] !== T.WATER),
        p = spot.length ? pick(r, spot) : freeTile(r, fl, R, false);
      if (!p || taken(fl, p[0], p[1])) continue;
      const rich = tb >= 2 && r() < 0.25 + f * 0.03;
      fl.chests.push({ x: p[0], y: p[1], rich: rich ? 1 : 0, mimic: 0 });
      tb -= rich ? 2 : 1;
    }
    // some chests on the treasure floor bite
    if (F.mimics)
      fl.chests.forEach((c) => {
        if (fl.room[K(c.x, c.y)] !== fl.topRoom && r() < F.mimics) c.mimic = 1;
      });
    // danger budget, spread over the rooms away from the start
    let db = F.danger - fl.chests.filter((c) => c.mimic).length * MON.lidjaw.cost;
    const kinds = Object.entries(F.mons).filter(([k, w]) => w > 0 && k !== 'lidjaw'),
      tw = kinds.reduce((a, [, w]) => a + w, 0),
      dS = bfs(fl, [fl.start], true),
      monRooms = rooms.filter((R) => R.i !== start.room && dS[K(R.cx, R.cy)] > 6);
    if (F.boss) {
      const p = freeTile(r, fl, S1, false, 1);
      if (!p) return null;
      fl.mons.push({ type: 'keeper', x: p[0], y: p[1], room: S1.i, group: 0 });
    }
    if (F.queen) {
      // Mother Mire nests by the stairs, so nobody gets past her
      const R = S1;
      const p = R && freeTile(r, fl, R, false, 1);
      if (!p) return null;
      fl.mons.push({ type: 'queen', x: p[0], y: p[1], room: R.i, group: 99 });
      db -= MON.queen.cost;
    }
    let g = 1;
    // the floor's own monster always shows up first, so its hint is true
    const lead = kinds.slice().sort((a, b) => b[1] - a[1])[0][0];
    for (let i = 0; db > 0.5 && i < 60; i++) {
      let roll = r() * tw,
        type = kinds[0][0];
      for (const [k, w] of kinds)
        if ((roll -= w) < 0) {
          type = k;
          break;
        }
      if (i === 0) type = lead;
      const R = pick(r, monRooms),
        n = Math.max(1, Math.min(Math.round(db / MON[type].cost), 2 + Math.floor(r() * (type === 'brute' ? 1 : 3)))),
        grp = g++;
      for (let j = 0; j < n && db > 0.5; j++) {
        const p = freeTile(r, fl, R, false, 1);
        if (!p) break;
        fl.mons.push({ type, x: p[0], y: p[1], room: R.i, group: grp });
        db -= MON[type].cost;
      }
    }
    // hidden spikes in corridors
    for (let i = 0; i < (F.traps || 0); i++) {
      const c = [];
      for (let k = 0; k < W * H; k++)
        if (t[k] === T.FLOOR && room[k] < 0 && !taken(fl, k % W, (k / W) | 0) && dS[k] > 4) c.push(k);
      if (!c.length) break;
      const k = pick(r, c);
      fl.traps.push({ x: k % W, y: (k / W) | 0 });
    }
    fl.danger = F.danger;
    fl.treasure = F.treasure;
    return fl;
  }
  function pickRoom(r, F) {
    const list = ROOMS.filter((R) => (F.water ? 1 : !R.wet || r() < 0.4));
    const tw = list.reduce((a, R) => a + R.n, 0);
    let q = r() * tw;
    for (const R of list) if ((q -= R.n) < 0) return R;
    return list[0];
  }
  function taken(fl, x, y) {
    return (
      (fl.start.x === x && fl.start.y === y) ||
      (fl.stairs.x === x && fl.stairs.y === y) ||
      (fl.key && fl.key.x === x && fl.key.y === y) ||
      (fl.door && fl.door.x === x && fl.door.y === y) ||
      fl.chests.some((c) => c.x === x && c.y === y) ||
      fl.mons.some((m) => m.x === x && m.y === y)
    );
  }
  // a free floor tile in a room. edge: prefer the walls; mid: keep away from the stairs
  function freeTile(r, fl, R, edge, mid) {
    const c = [];
    for (let y = R.y0; y < R.y0 + R.h; y++)
      for (let x = R.x0; x < R.x0 + R.w; x++) {
        const k = y * fl.W + x;
        if (fl.t[k] !== T.FLOOR || taken(fl, x, y)) continue;
        if (edge && !(x === R.x0 || y === R.y0 || x === R.x0 + R.w - 1 || y === R.y0 + R.h - 1)) continue;
        if (mid && Math.abs(x - fl.stairs.x) + Math.abs(y - fl.stairs.y) < 2) continue;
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
    if (fl.door) {
      if (!fl.key) bad('locked door without a key');
      else if (shut[K(fl.key)] > 1e8) bad('key behind its own door');
      if (shut[K(fl.stairs)] < 1e8) bad('door does not lock the stairs');
    }
    fl.chests.forEach((c) => open[K(c)] > 1e8 && bad('chest unreachable'));
    fl.mons.forEach((m) => open[K(m)] > 1e8 && bad('monster walled in'));
    if (fl.t[K(fl.start)] !== T.FLOOR) bad('start not floor');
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
    BAG,
    MON,
    FLOORS,
    TOP,
    ROOMS,
    ROOM_K,
    T,
    D4,
    makeFloor,
    bfs,
    check,
    pass,
  });
  if (typeof module !== 'undefined') module.exports = LS;
})(typeof window !== 'undefined' ? window : globalThis);
