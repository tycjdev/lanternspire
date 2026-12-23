/* Lanternspire: every film after the first two. Bosses before and after, Marigold's memories, the ending and what comes after the credits.
   A scene here is a place, a cast and a list of lines. film.js moves the camera to whoever speaks.
   Letters: m Joma, p Jasper, n Jon, k Luka, l Liam, c Lukrecia, N the Long Night. The rest are in WHO below */
(function () {
  const { sin, cos, PI, min, max, floor } = Math;
  const WHO = Story.WHO,
    six = ['warden', 'archer', 'lamp', 'bell', 'dancer', 'mender'],
    P = [0.2, 0.08, 0.6, 0.6];
  Object.values(WHO).forEach((w) => (w.id = w.face || 'night'));
  const who = (k, name, id, o = {}) => (WHO[k] = { name, face: id, id, crop: P, ...o });
  who('w', 'Wick', 'wick');
  who('r', 'Mr. Rips', 'rips');
  who('b', 'Barley', 'barley');
  who('y', 'Posy', 'posy');
  who('q', 'Quill', 'quill');
  who('u', 'Wren', 'wren');
  who('v', 'Silvie', 'silvie');
  who('a', 'Mama', 'mama');
  who('o', 'Papa', 'papa');
  who('g', 'Marigold', 'mari');
  who('G', 'Marigold', 'marigold', { crop: [0.24, 0.05, 0.52, 0.52] });
  who('K', 'The Keeper', 'marigold', { crop: [0.24, 0.05, 0.52, 0.52] });
  who('W', 'The Snuffer', 'keeper', { crop: [0.24, 0.05, 0.52, 0.52] });
  who('J', 'The other Jasper', 'other', { face: 'archer', crop: [0.24, 0.24, 0.52, 0.52], css: 'saturate(.35) brightness(1.35) hue-rotate(150deg)' });
  who('i', 'Little Wick', 'small', { face: '' });
  who('B', 'The Empty Cook', 'cook', { crop: [0.2, 0.05, 0.6, 0.6] });
  who('Y', 'The Gardener', 'hedge', { crop: [0.2, 0.05, 0.6, 0.6] });
  who('Q', 'The Bookworm', 'worm', { crop: [0.2, 0.05, 0.6, 0.6] });
  who('T', 'The statue', 'statue', { crop: [0.2, 0.05, 0.6, 0.6] });
  who('R', 'The Grin', 'grin', { crop: [0.2, 0.05, 0.6, 0.6] });
  who('A', 'Mama', 'fakeMama', { face: 'mama' });
  who('L', 'The light', 'mender', { face: '' });
  who('t', 'A letter', 'letter', { face: '' });
  who('S', 'Everyone', 'all', { face: '' });
  who('?', 'A voice', 'voice', { face: '' });

  // where the six stand when somebody is in front of them
  const SPOT = { warden: [-1.9, 0.2], bell: [-0.95, 0.85], dancer: [-0.3, 1.35], lamp: [0.75, 0.85], archer: [1.75, 0.3], mender: [2.6, 1.1] };
  const G = (S, x, z) => [S.C.x + x, S.C.y + z];
  const say = (line, o = {}) => ({ say: [line[0], line.slice(3)], ...o });
  // the camera: from the middle of the scene, x z height distance yaw pitch, in d seconds
  const cam = (x, z, h, dist, yaw = 0, p = 0.2, cd = 2.4) => (S) => Film.glide(S, [S.C.x + x, S.C.y + z, h, dist, yaw, p], cd);

  /* o: name, f (whose world), music, party (false: nobody, or a list), cast {id: [x, z, more]}, g [x, z, distance, yaw], lantern, memory, props, set, steps
     A step is a line, or [line, what happens, more], or a plain step */
  function scene(o) {
    const film = { name: o.name, music: o.music, auto: true, memory: o.memory, as: o.as, tick: o.tick };
    film.set = (S) => {
      const m = o.map ? o.map() : World.stage(o.f);
      S.map1(m);
      S.C = m.C;
      if (o.at) S.C = { x: m.C.x + o.at[0], y: m.C.y + o.at[1] };
      S.map0 = m;
      const g = o.g || [0, 0.1, 7.6, 0.16];
      S.g = [S.C.x + g[0], S.C.y + g[1], g[2], g[3]];
      S.c = [S.g[0], S.g[1], 0.9, g[2] + 2.4, g[3] - 0.12, 0.3];
      const put = (id, [x, z, q = {}]) => S.add(id, { x: S.C.x + x, z: S.C.y + z, yaw: PI, ...q });
      (o.party === false ? [] : o.party || six).forEach((id) => put(id, [...SPOT[id], { yaw: PI }]));
      Object.entries(o.cast || {}).forEach(([id, p]) => put(id, [p[0], p[1], { yaw: six.includes(id) ? PI : 0, ...p[2] }]));
      if (o.lantern !== false && (S.cast.lamp || o.lantern)) Film.lantern(o.lantern ? (typeof o.lantern === 'string' ? o.lantern : G(S, ...o.lantern)) : 'lamp', S);
      (o.props || []).forEach((p) => prop(S, ...p));
      if (o.set) o.set(S, S.cast);
      S.cut0 = 1;
    };
    film.steps = o.steps.map((q) => {
      if (q.cap && !q.black) q.low = 1;
      if (typeof q === 'string') return say(q);
      if (Array.isArray(q)) return typeof q[1] === 'function' ? say(q[0], { act: q[1], ...q[2] }) : say(q[0], q[1]);
      return q;
    });
    return film;
  }
  // a thing in the scene. when: only while S[when] is true
  function prop(S, k, x, z, { y = 0, s = 1, yaw = 0, when } = {}) {
    S.things.push((q, o) => {
      if (when && !q[when]) return;
      const X = S.C.x + x, Z = S.C.y + z;
      o.extra.push([k, X, V.groundY(X, Z) + y, Z, yaw, s, 0]);
    });
  }
  // a soft light that can be turned up and down: S[key] from 0 to 1
  function glow(S, x, z, y, key, c = [1.4, 1, 0.55], r = 6, size = 1.4) {
    const lit = { v: 0 };
    S.lights.push((q, f) => {
      lit.v += ((q[key] || 0) - lit.v) * 0.04;
      return lit.v > 0.01 && { x: S.C.x + x, y: S.C.y + z, r, i: 1.3 * lit.v * f, c, h: y };
    });
    S.things.push((q, o) => lit.v > 0.01 && o.quads.push({ k: 0, p: [S.C.x + x, V.groundY(S.C.x + x, S.C.y + z) + y, S.C.y + z], r: size * (0.7 + 0.5 * lit.v) * o.f, c: [c[0] / 1.5, c[1] / 1.5, c[2] / 1.5, 0.75 * lit.v], t: 0, g: 18 }));
  }
  const wide = (yaw = 0.16, dist = 9, cd = 2.6) => cam(0, 0, 0.9, dist, yaw, 0.26, cd);
  // the whole cast does one thing
  const all = (A, fn) => six.forEach((k) => A[k] && fn(A[k], k));
  const leave = (A, id, S, x = 0.4, z = 7) => A[id].speed(1.7).go(G(S, x, z));

  const F = {};
  /* ---------- chapter 1 ---------- */
  F.b10 = scene({
    name: 'The hill with no house', f: 10, music: null, cast: { keeper: [0, -2.2, { yaw: PI, tall: 1.7, fix: 1 }] }, g: [0, -0.3, 8.4, 0.2],
    steps: [
      { d: 1.8, act: (A, S) => wide(0.05, 10, 3)(S) },
      ['p: Oh good. The one who wants our lantern.', {}],
      ['W: Put it out. Please.', (A) => ((A.keeper.fix = 0), A.keeper.look(0))],
      'm: Did he just say please?',
      ['W: Then I’ll do it for you.', (A) => A.keeper.do('atk', 0.9), { sfx: 'boss' }],
      { black: 1, d: 0.5 },
    ],
  });
  F.a10 = scene({
    name: 'You opened it', f: 10, music: 'hush', cast: { wick: [0, -1.3, { anim: 'down', at: 9, ad: 1 }] },
    set: (S) => glow(S, 0, -5, 1.2, 'door', [0.7, 0.8, 1.5], 9, 2.2),
    steps: [
      { d: 1.8, act: (A, S) => cam(0, -0.8, 0.5, 5, 0.1, 0.16, 2.4)(S) },
      { d: 1.3, act: (A) => A.wick.do('down', 1, true) },
      ['w: Seven nights I tried to stop you. Seven! Do you think I like moths?', (A) => A.wick.look(0)],
      'n: You wanted to steal our light.',
      'w: I wanted to put it OUT. The door only shows when the lantern burns.',
      'w: I have kept that door shut for a hundred years, and you three made SOUP on it.',
      'm: It was good soup.',
      'p: People got past you, though. We saw the coats.',
      'w: I have to sleep SOMETIMES. And two of them came by with a cart full of lamps, the night before you.',
      'w: They were so polite. I can’t hit polite people.',
      ['k: That’s Mama and Papa!', (A) => A.bell.do('win')],
      ['p: What’s behind the door?', (A) => A.bell.do('idle')],
      ['w: My sister. And the thing she went up there to hold.', { len: 4 }],
      { d: 2.4, sfx: 'gate', music: null, act: (A, S) => { S.door = 1; all(A, (a) => a.look(PI)); A.wick.look(PI); wide(0.05, 9.5, 2.2)(S); } },
      { d: 1.6, dim: 0.35, sfx: 'snuff', act: (A, S) => (S.door = 0.35) },
      ['N: oh. visitors.', { still: 1, hold: 1 }],
      { d: 2 },
      ['l: Hi.', (A) => A.dancer.do('win')],
      { black: 1, d: 0.9 },
    ],
  });
  /* ---------- memories: the lantern throws a picture on the wall ---------- */
  const memory = (n, name, o) => (F['a' + n] = scene({ name, f: n, memory: 1, music: 'tune', party: false, lantern: false, g: [0, 0, 6.6, 0.1], ...o }));
  // the big dark thing that follows her
  const shy = (x, z, s = 0.8) => [x, z, { type: 'night', scale: s, tall: 1.6, fix: 1, v: 1.1 }];
  memory(15, 'The first page', {
    cast: { mari: [1.8, 0.6, { yaw: -PI / 2 }], dark: shy(4.6, -0.4) }, lantern: 'mari',
    steps: [
      { cap: '<small>The lantern remembers something</small>', d: 2.6, act: (A, S) => { A.mari.speed(1).go(G(S, -1, 0.6)); A.dark.speed(1).go(G(S, 1.7, -0.5)); } },
      'g: That’s it. Come on, you big silly thing. Up we go.',
      ['g: Don’t look back at the town.', (A, S) => { A.mari.go(G(S, -2.6, 0.4)); A.dark.go(G(S, 0.6, -0.4)); }, { still: 1 }],
      { d: 2.2 },
      { d: 0.8, black: 1 },
      { d: 1.2, act: (A, S) => { S.present(); }, black: 0 },
      'w: ...I’d forgotten her voice.',
      { black: 1, d: 0.8 },
    ],
  });
  F.b20 = scene({
    name: 'Never enough', f: 20, music: null, cast: { cook: [0, -2, { tall: 2, fix: 1 }] }, g: [0, -0.3, 8.8, 0.18],
    steps: [
      { d: 1.8, act: (A, S) => wide(0.02, 10.4, 3)(S) },
      ['B: Not enough. Never enough. They’re all still hungry.', (A) => A.cook.do('atk', 1.2)],
      'm: When did you last eat?',
      ['B: ...Never enough.', { sfx: 'boss' }],
      { black: 1, d: 0.5 },
    ],
  });
  F.a20 = scene({
    name: 'Barley', f: 20, music: 'hush', cast: { cook: [0, -1.4, { tall: 1.8, fix: 1 }], barley: [0, -1.4, { show: 0, a: 0, anim: 'down', at: 9, ad: 1 }], wick: [-3, -0.3, { yaw: 0.8 }] },
    props: [['bread', -0.5, -0.5, { when: 'loaf', s: 0.8 }], ['bread', 0.2, -0.6, { when: 'loaf', s: 1.1 }]],
    set: (S) => glow(S, 0, -1.4, 0.8, 'wake', [1.5, 1.2, 0.7], 7, 1.8),
    steps: [
      { d: 1.4, act: (A) => A.cook.do('down', 1.4) },
      { d: 1.6, sfx: 'poof', act: (A, S) => { S.wake = 1; A.cook.fade(0); A.barley.fade(1); } },
      { d: 1.2, act: (A, S) => { S.wake = 0.25; A.barley.do('down', 1, true); } },
      'b: I came up to feed them. The people who got lost.',
      'b: And then I ran out, and then I... I don’t remember.',
      ['m: You fed everybody and forgot yourself. That’s the first rule of cooking. The cook eats.', (A, S) => A.warden.speed(1.6).go(G(S, -0.85, -0.85))],
      { d: 2.4, sfx: 'place', act: (A, S) => { S.loaf = 1; A.warden.look('barley'); cam(-0.3, -1, 0.4, 4.4, 0.1, 0.2, 1.6)(S); } },
      { d: 1.6, act: (A) => A.archer.look('warden') },
      'p: So the monsters are...',
      'w: People. Everyone who ever climbed up to help her. They got lost in the dark and forgot their names.',
      'p: You didn’t think to mention it? We have been hitting them for TWENTY FLOORS.',
      ['b: Actually, I feel much better.', (A) => A.barley.do('win')],
      { d: 2.6, act: (A, S) => { S.loaf = 0; leave(A, 'barley', S); all(A, (a) => a.look('barley')); wide(0.2, 9, 2.4)(S); } },
      { cap: '<small>Down on the outside of the tower, a window lights up. Somebody starts to bake.</small>', d: 3.8, black: 1, sfx: 'gift' },
    ],
  });
  /* ---------- chapter 3 ---------- */
  memory(25, 'The lamplighter', {
    cast: { mari: [0.1, -0.35, { lift: 0.95, la: 0.95, yaw: 0.2 }], small: [-0.65, 0.05, { type: 'wick', scale: 0.62, yaw: 0.7 }] }, lantern: [0.1, 0.25, 1.75],
    props: [['ladder', 0.1, -0.1, { s: 1 }], ['lampPost', 0.75, -0.4, { s: 1.1 }]],
    steps: [
      { cap: '<small>The town of Tallow, a hundred years ago</small>', d: 2.8 },
      'i: What if the dark comes and doesn’t go away?',
      'g: Then I’ll walk it home.',
      ['g: Hold the ladder.', { len: 3 }],
      { black: 1, d: 0.9 },
    ],
  });
  F.b30 = scene({
    name: 'The gardener', f: 30, music: null, cast: { hedge: [0, -2, { tall: 2, fix: 1 }] }, g: [0, -0.3, 8.8, 0.18],
    steps: [
      { d: 1.8, act: (A, S) => wide(0.02, 10.4, 3)(S) },
      'Y: If they stay with me, nobody has to read them.',
      'Y: If nobody reads them, nobody is sad.',
      ['p: I already don’t like where this is going.', {}],
      { d: 0.9, sfx: 'boss', act: (A) => A.hedge.do('atk', 0.9) },
      { black: 1, d: 0.5 },
    ],
  });
  F.a30 = scene({
    name: 'The post goes out', f: 30, music: 'hush', cast: { hedge: [0, -1.5, { tall: 1.8, fix: 1 }], posy: [0, -1.3, { show: 0, a: 0 }], wick: [-3, -0.3, { yaw: 0.8 }] },
    set: (S) => {
      glow(S, 0, -1.4, 0.8, 'wake', [1.5, 1.2, 0.7], 7, 1.8);
      // every letter unfolds into a bird
      S.things.push((q, o) => {
        if (!q.birds) return;
        const t = q.t - q.birds;
        for (let i = 0; i < 46; i++) {
          const d = t * 1.5 - (i % 23) * 0.13;
          if (d < 0 || d > 9) continue;
          const a = i * 2.4 + d * 0.5, r = 0.4 + d * (0.35 + (i % 5) * 0.08);
          o.extra.push(['page', S.C.x + cos(a) * r, V.groundY(S.C.x, S.C.y) + 0.5 + d * d * 0.09 + d * 0.25, S.C.y - 1.2 + sin(a) * r * 0.8, a, 0.5, sin(q.t * 11 + i) * 0.9]);
        }
      });
    },
    steps: [
      { d: 1.2, act: (A) => A.hedge.do('down', 1.2) },
      { d: 1.6, sfx: 'poof', act: (A, S) => { S.wake = 1; A.hedge.fade(0); A.posy.fade(1); } },
      ['y: I was so tired of bringing bad news. So I stopped. I kept them all safe up here.', (A, S) => (S.wake = 0.25)],
      'k: But what if one of them says “I’m sorry”? Then somebody’s still waiting for it.',
      { d: 2.4, act: (A, S) => cam(0, -1.2, 0.8, 4.6, 0.05, 0.16, 2)(S) },
      { d: 4.6, sfx: 'gift', music: 'tune', act: (A, S) => { S.birds = S.t; A.posy.do('cast', 1.4); wide(0.1, 10, 4)(S); all(A, (a) => a.look('posy')); } },
      { d: 1.6, act: (A, S) => { A.wick.do('cast', 1); cam(-2.8, -0.2, 0.6, 4, -0.1, 0.16, 1.5)(S); } },
      ['t: “Wick. You held the ladder very well. Go to bed. M.”', { still: 1, len: 4.8 }],
      { d: 2 },
      'n: Wick? Are you crying?',
      ['w: Soot.', { len: 3 }],
      { black: 1, d: 0.9 },
    ],
  });
  /* ---------- chapter 4 ---------- */
  memory(35, 'The night that stayed', {
    cast: { mari: [0.2, 0.2, { yaw: 0.4 }] }, lantern: 'mari', g: [0, 0, 7, 0.2],
    set: (S) => (S.dim = S.gd = 0.8),
    steps: [
      { cap: '<small>Tallow. The clock says noon.</small>', d: 2.8 },
      'g: It’s been night for nine days.',
      ['g: Doesn’t anybody want to go and ask it why?', { len: 4.4 }],
      { d: 2, dim: 0.45, sfx: 'sit', act: (A, S) => wide(0.3, 10, 3)(S) },
      ['g: ...Fine. I’ll go.', { dim: 0.8 }],
      { d: 1.8, act: (A, S) => A.mari.speed(1.5).go(G(S, 1, -6)) },
      { black: 1, d: 0.9 },
    ],
  });
  F.b40 = scene({
    name: 'In my library', f: 40, music: null, cast: { worm: [0, -2, { tall: 1.8, fix: 1 }] }, g: [0, -0.3, 8.8, 0.18],
    steps: [
      { d: 1.8, act: (A, S) => wide(0.02, 10.4, 3)(S) },
      'Q: You are talking.',
      'Q: In. My. Library.',
      ['k: SORRY!', (A) => A.bell.do('cast', 0.8), { sfx: 'ring' }],
      { d: 1, sfx: 'boss', act: (A) => A.worm.do('atk', 0.9) },
      { black: 1, d: 0.5 },
    ],
  });
  F.a40 = scene({
    name: 'Name of keeper', f: 40, music: 'hush', cast: { worm: [0, -1.5, { tall: 1.6, fix: 1 }], quill: [0, -1.3, { show: 0, a: 0 }], wick: [-3, -0.3, { yaw: 0.8 }] },
    props: [['bookO', 0.75, -0.95, { when: 'book', s: 0.45, yaw: 0.2 }]],
    set: (S) => { glow(S, 0, -1.4, 0.8, 'wake', [1.5, 1.2, 0.7], 7, 1.8); glow(S, 0.75, -0.9, 0.5, 'ink', [1.4, 1, 0.5], 3, 0.8); },
    steps: [
      { d: 1.2, act: (A) => A.worm.do('down', 1.2) },
      { d: 1.6, sfx: 'poof', act: (A, S) => { S.wake = 1; A.worm.fade(0); A.quill.fade(1); } },
      ['q: Dear me. I’ve eaten most of the history section.', (A, S) => (S.wake = 0.25)],
      { d: 2, act: (A, S) => { S.book = 1; S.ink = 1; A.quill.look([S.C.x + 0.75, S.C.y - 0.9]).do('cast', 1.2); cam(0.4, -1, 0.5, 4, 0, 0.24, 1.6)(S); }, sfx: 'heal' },
      ['q: “Name of keeper: Marigold.”', { still: 1, len: 3.8 }],
      { d: 2.4, act: (A, S) => { ['warden', 'archer', 'bell', 'dancer', 'mender', 'quill', 'wick'].forEach((k) => A[k].look('lamp')); wide(0.16, 8, 2)(S); } },
      'p: You named the lantern Marigold.',
      'n: Yes.',
      'p: On the first night.',
      ['n: It... just sounded right.', { len: 4.4 }],
      ['w: She used to say things last if you name them.', (A) => A.wick.do('down', 1)],
      { d: 1.4 },
      { black: 1, d: 0.9 },
    ],
  });
  /* ---------- chapter 5 ---------- */
  memory(45, 'Up you come', {
    cast: { mari: [1.4, 0.7, { yaw: -PI / 2 }], dark: shy(4.6, -0.3, 0.9) }, lantern: 'mari',
    steps: [
      { d: 2, act: (A, S) => { A.mari.speed(0.9).go(G(S, -0.4, 0.7)); A.dark.speed(0.8).go(G(S, 2.4, -0.4)); } },
      'g: You know what I think? I think nobody ever talks to you.',
      'g: They just light a lamp and hope you’ll go.',
      { d: 2, act: (A, S) => cam(1.2, 0, 1, 7, 0.1, 0.18, 2)(S) },
      { d: 2.4, act: (A, S) => A.dark.speed(2.2).go(G(S, 0.9, 0)) },
      ['g: Oh! There you are. Mind the step.', (A) => A.mari.look(PI / 2)],
      { black: 1, d: 0.9 },
    ],
  });
  F.b50 = scene({
    name: 'No sound at all', f: 50, music: null, cast: { hush: [0, -2.2, { tall: 2, fix: 1 }] }, g: [0, -0.3, 9, 0.12],
    steps: [
      { d: 2.4, act: (A, S) => wide(0.02, 10.6, 3.4)(S) },
      ['m: I don’t like this one. It’s like soup with no soup.', {}],
      'n: Hello! ...Hello? I can’t hear my own hello.',
      ['k: My bell still works.', (A) => A.bell.do('cast', 0.8), { sfx: 'ring' }],
      { d: 1.4, act: (A) => A.hush.do('atk', 1.2) },
      { black: 1, d: 0.5 },
    ],
  });
  F.a50 = scene({
    name: 'Supper bell', f: 50, music: null, party: false, cast: { warden: [-2.4, -0.2, { yaw: 0 }], bell: [0.6, 0.3, { yaw: 0 }], dancer: [1.5, 0.5, { yaw: 0 }], lamp: [-0.5, 0.2, { yaw: 0 }], archer: [-1.5, 0.1, { yaw: 0 }], mender: [2.5, 0, { yaw: 0 }], wren: [0, -2.6, { show: 0, a: 0, anim: 'down', at: 9, ad: 1 }] }, lantern: [0, 2],
    set: (S) => { S.black = S.gb = 1; S.glowK = 0; },
    steps: [
      { d: 1.6, black: 1 },
      ['m: Jon? Light it again.', { still: 1, black: 1 }],
      ['n: I’m trying. I’m trying. It won’t...', { still: 1 }],
      ['p: Nobody move.', { still: 1 }],
      { d: 3.2, hold: 1.5 },
      ['k: I don’t like the dark. It’s not Liam. It’s me. I don’t like it.', { still: 1, len: 5.4, hold: 1 }],
      { d: 2.4, hold: 1 },
      ['k: The bell is our supper bell. From home. If you hear it, you have to come home. That’s the rule.', { still: 1, len: 6.4, hold: 1 }],
      ['k: That’s why I ring it so loud. So they can hear.', { still: 1, hold: 1 }],
      ['k: But it’s been fifty suppers, and I don’t think it’s loud enough.', { still: 1, len: 5.4, hold: 1 }],
      { d: 3, hold: 1.5 },
      { d: 2.6, music: 'spoon', hold: 1 },
      ['l: Come on!', { still: 1, len: 3 }],
      ['k: Liam, wait. You have to hold my hand.', { still: 1, len: 4.4 }],
      { d: 2.4, black: 0.55, act: (A, S) => { S.dim = S.gd = 0.12; S.glowK = 0.25; S.c = [S.C.x, S.C.y + 0.6, 0.6, 9, 0, 0.18]; S.from = null; } },
      { d: 3.4, black: 0, dim: 0.5, act: (A, S) => { S.glowK = 0.8; six.forEach((k) => A[k].look([S.C.x, S.C.y + 2])); cam(0, 0.5, 0.6, 7, 0, 0.16, 3.2)(S); } },
      'n: It was never broken. It was waiting for somebody to keep walking.',
      ['m: We’ll ring it together. Every night. That bell’s going to reach the roof.', (A, S) => (S.glowK = 1), { dim: 0.8 }],
      { d: 2.4, sfx: 'ring', dim: 1, act: (A, S) => { all(A, (a) => a.do('win')); wide(0.1, 9, 2)(S); } },
      { d: 1.4, sfx: 'ring' },
      { d: 2, act: (A, S) => { all(A, (a) => a.do('idle').look('wren')); A.wren.fade(1).do('down', 1.4, true); cam(0, -1.6, 0.7, 6, 0.1, 0.16, 1.8)(S); } },
      'u: ...There it is.',
      'k: Did you lose your voice?',
      'u: I sang to it, so it wouldn’t be lonely. I sang until there was nothing left.',
      'u: I’d forgotten how it feels when somebody answers.',
      { d: 2, black: 1, music: null },
      ['?: ...Did you hear that?', { still: 1, len: 4, hold: 1 }],
    ],
  });
  /* ---------- chapter 6 ---------- */
  F.a55 = scene({
    name: 'The ugliest cake', f: 55, music: 'camp', party: false, lantern: [-0.1, -2.3],
    cast: { archer: [-0.85, 1.5, { yaw: PI }], warden: [-2, -0.7, { yaw: 0.6 }], bell: [-1.1, -1.3, { yaw: 0.3 }], dancer: [0.95, -1.2, { yaw: -0.3 }], lamp: [1.9, -0.8, { yaw: -0.6 }], mender: [2.8, 0, { yaw: -0.9 }], quill: [-3, 0.4, { yaw: 1 }] },
    props: [['cake', 0, -0.7, { s: 0.75, yaw: 0.2 }], ['candle', 0, -0.7, { s: 0.55, y: 0.62 }]],
    set: (S) => glow(S, 0, -0.7, 1.05, 'wick', [1.4, 1, 0.5], 3, 0.5),
    steps: [
      { d: 1.8, act: (A, S) => { S.wick = 1; cam(0, -0.2, 0.7, 7.4, 0.1, 0.24, 2.4)(S); } },
      ['S: SURPRISE!', (A) => ['warden', 'bell', 'dancer', 'lamp'].forEach((k) => A[k].do('win')), { still: 1, sfx: 'gift' }],
      ['p: I never told anyone.', (A) => ['warden', 'bell', 'dancer', 'lamp'].forEach((k) => A[k].do('idle'))],
      'q: It was in the register.',
      { d: 2.4, act: (A, S) => { A.archer.look([S.C.x, S.C.y - 0.7]); cam(0, 0.2, 0.6, 5, -0.2, 0.2, 2)(S); } },
      'p: It’s the ugliest cake I’ve ever seen. Who did this?',
      { d: 1.6, act: (A, S) => { ['warden', 'bell', 'dancer', 'lamp', 'mender'].forEach((k) => A[k].do('cast', 1.2)); wide(0.05, 7, 1.4)(S); } },
      ['l: Me!', {}],
      ['p: ...Cut me the corner.', { len: 3.6 }],
      { cap: '<small>Later, when everyone was asleep, Jasper had a second piece.</small>', d: 3.6, black: 1 },
    ],
  });
  const glass = (id, z = -2.2, x = 0, o = {}) => [x, z, { type: id, flash: 0.42, flashC: [0.72, 0.95, 1], ...o }];
  F.b60 = scene({
    name: 'Six people with no mistakes', f: 60, music: null, g: [0, -0.4, 8.6, 0.14],
    cast: { g1: glass('warden', -2, -1.9), g2: glass('bell', -2.4, -1), g3: glass('lamp', -2.4, 0.9), g4: glass('mender', -2, 2), g5: glass('dancer', -2.8, 0.2), other: glass('archer', -1.7, 0) },
    steps: [
      { d: 2.2, act: (A, S) => wide(0.02, 10, 3.4)(S) },
      'k: It’s us. But they’ve got better hair.',
      'J: You’d be much faster without them.',
      ['p: I know. I’ve worked it out. Every single day.', { len: 4.2 }],
      { d: 0.9, sfx: 'boss', act: (A) => A.other.do('atk', 0.8) },
      { black: 1, d: 0.5 },
    ],
  });
  F.a60 = scene({
    name: 'Through the glass', f: 60, music: null, g: [0, 0, 7.4, 0.12],
    cast: { other: glass('archer', -2.6), silvie: [-3.4, -0.6, { show: 0, a: 0, yaw: 1.1 }], mama: [2.6, -5.2, { show: 0, a: 0, v: 0.8, yaw: -PI / 2 }], papa: [3.5, -5.5, { show: 0, a: 0, v: 0.8, yaw: -PI / 2 }] },
    set: (S) => {
      glow(S, 0, -4.8, 1, 'pane', [0.6, 0.5, 0.36], 8, 1.2);
      // the very small lamp Mama is carrying
      S.things.push((q, o) => q.small && o.quads.push({ k: 0, p: [q.cast.mama.x - 0.3, V.groundY(q.cast.mama.x, q.cast.mama.z) + 0.6, q.cast.mama.z + 0.2], r: 0.7 * o.f * q.cast.mama.a, c: [1, 0.8, 0.4, 0.8], t: 0, g: 16 }));
      S.lights.push((q, f) => q.small && { x: q.cast.mama.x, y: q.cast.mama.z, r: 4, i: 0.9 * f * q.cast.mama.a, c: [1.3, 0.9, 0.5], h: 0.7 });
    },
    steps: [
      { d: 1.4, act: (A) => { A.archer.look('other'); A.other.look('archer'); } },
      'J: Eleven. You have none left.',
      ['p: I always SAY eleven.', { len: 3.4 }],
      { d: 0.7, sfx: 'arrow', act: (A) => A.archer.do('atk', 0.6) },
      { d: 1.8, sfx: 'shatter', act: (A, S) => { A.other.fade(0); A.silvie.fade(1); S.pane = 1; wide(0.1, 8.6, 2)(S); } },
      'v: I only wanted to make one with no mistakes in it. It got very quiet.',
      { d: 3, music: 'glass', act: (A, S) => { S.small = 1; A.mama.fade(1).go(G(S, 0.4, -5.2)); A.papa.fade(1).go(G(S, 1.3, -5.5)); all(A, (a) => a.look(PI)); A.lamp.go(G(S, 2.3, 0.5)); A.archer.go(G(S, 3.2, 0.8)); cam(0, -3, 0.9, 7.6, 0.06, 0.16, 2.8)(S); } },
      ['k: MAMA! PAPA!', (A, S) => A.bell.speed(4).go(G(S, 0, -3.1)), { still: 1, len: 3 }],
      { d: 1.8, act: (A, S) => { A.bell.look(PI); cam(0.2, -4, 0.7, 5, 0.12, 0.12, 1.8)(S); } },
      { d: 1.8, sfx: 'ring', act: (A) => A.bell.do('cast', 0.9) },
      { d: 1.4, sfx: 'ring', act: (A) => { A.bell.do('cast', 0.9); A.mama.path = []; A.papa.path = []; A.mama.look(-0.8); A.papa.look(0.9); } },
      ['k: I’m here. I’m right here. I’m HERE.', (A) => { A.mama.look(0.9); A.papa.look(-1); }, { still: 1, len: 4 }],
      { d: 2.8, act: (A, S) => { A.mama.speed(3).go(G(S, 7, -5.4)); A.papa.speed(3).go(G(S, 7.8, -5.6)); } },
      { d: 2.4, music: null, act: (A, S) => { A.mama.fade(0); A.papa.fade(0); S.pane = 0; }, dim: 0.7 },
      { d: 2, hold: 1, act: (A, S) => A.dancer.speed(1.6).go(G(S, 0.6, -3)) },
      ['m: They ran.', (A) => A.dancer.look(PI)],
      ['k: They ran the wrong way.', { len: 3.8 }],
      ['m: They heard you, and they RAN.', { len: 3.6 }],
      ['m: So we ring it again tomorrow. And we keep going up.', { len: 4.2 }],
      { d: 1.8, dim: 1, act: (A) => A.bell.look(0) },
      { black: 1, d: 0.9 },
    ],
  });
  /* ---------- chapter 7 ---------- */
  F.a65 = scene({
    name: 'The promise', f: 65, memory: 1, music: 'tune', party: false, lantern: 'mari', g: [0, 0, 6.8, 0.1],
    cast: { mari: [-0.9, 0.4, { yaw: 1.2 }] },
    set: (S) => { glow(S, 1.6, -0.6, 1.1, 'bright', [1.7, 1.6, 1.2], 8, 3.4); S.bright = 1; },
    as: { L: 'nobody' },
    steps: [
      { d: 2, cap: '<small>The bottom of the stairs, when there was only one</small>' },
      'g: So I walk it up there, and I keep it company. How long?',
      'L: Only until I come. It will not follow me any more. It will follow you.',
      'L: I will be there by morning.',
      'g: Then I’ll leave my other lantern in the woods, so you can find the door.',
      'L: I will find it.',
      'g: You promise?',
      ['L: I promise.', { len: 3.6 }],
      { black: 1, d: 0.9 },
      { black: 0, d: 1.6, act: (A, S) => S.present(['warden', 'archer', 'lamp', 'bell', 'dancer']) },
      'k: Where did Lukrecia go?',
      { black: 1, d: 0.9 },
    ],
  });
  F.b70 = scene({
    name: 'Five more minutes, please', f: 70, music: null, cast: { statue: [0, -2.2, { tall: 2.2, fix: 1 }] }, g: [0, -0.4, 9, 0.16],
    steps: [
      { d: 2.2, act: (A, S) => wide(0.02, 10.8, 3.4)(S) },
      'n: That’s a very good likeness of...',
      ['c: It is not of anybody.', {}],
      ['T: Five more minutes.', { len: 3.4 }],
      { d: 1.2, sfx: 'boss', act: (A) => A.statue.do('atk', 1) },
      { black: 1, d: 0.5 },
    ],
  });
  F.a70 = scene({
    name: 'Five minutes', f: 70, music: 'hush', cast: { statue: [3, -3, { tall: 2, fix: 1 }], wick: [-2.9, 0.6] },
    set: (S, A) => { Object.assign(A.mender, { x: S.C.x, z: S.C.y - 0.7, yaw: PI }); A.dancer.x -= 0.2; A.lamp.x += 0.8; A.archer.x += 0.5; },
    steps: [
      { d: 1.8, act: (A) => A.statue.do('down', 1.8) },
      { d: 2.4, act: (A, S) => { A.mender.feet = 1; cam(0, -0.7, 0.45, 3.6, 0.2, 0.26, 2)(S); }, sfx: 'place' },
      ['c: I should tell you something. I am not an ordinary healer.', (A) => A.mender.look(0)],
      { d: 1.6, act: (A, S) => { all(A, (a, k) => k !== 'mender' && a.do('hurt', 0.8)); wide(0.1, 7.6, 1.4)(S); } },
      'm: Whaaaat.',
      'c: ...You knew.',
      'p: You GLOW.',
      'n: We thought it would be rude to mention.',
      ['c: I am the guardian of this spire. It was only one floor, once, with one door.', { len: 5 }],
      'c: Every evening the Night came through it, and I said good night. Every morning it left, and I said good morning.',
      ['c: That was all it ever had. Two words a day.', { len: 4.2 }],
      'c: And one day I was tired. I thought, five more minutes. Nobody will mind.',
      'c: It came to the door to go home, and nobody was there. It thought it had done something wrong. So it stayed.',
      'c: By the time I woke up, it would not look at me. It followed a lamplighter instead. I promised her I would come by morning.',
      'n: Why didn’t you?',
      'c: The door only opens for somebody who is afraid of the dark, and lights a lamp anyway. I have never been afraid of anything.',
      'c: I stood outside my own house for a hundred years. And then you came, with your bell.',
      ['w: A hundred years. She thought you’d forgotten her.', { len: 4.2 }],
      ['c: I thought of her every single morning.', { len: 4 }],
      { d: 3, hold: 1, act: (A, S) => { A.wick.speed(1).go(G(S, -0.9, -0.5)); cam(-0.4, -0.5, 0.7, 4.6, 0.06, 0.14, 2.6)(S); } },
      ['w: I overslept once too. I was meant to hold the ladder. She fell off, and laughed at me for a week.', (A) => A.wick.look('mender')],
      ['w: You’re late. So come on.', (A) => A.wick.do('cast', 1), { len: 3.6 }],
      { black: 1, d: 0.9 },
    ],
  });
  /* ---------- chapter 8 ---------- */
  memory(75, 'A hundred birthdays', {
    cast: { mari: [-0.7, 0.3, { yaw: 0.6 }], dark: shy(1.7, -1.5, 0.9) }, lantern: [-0.1, 0.8], g: [0.2, -0.3, 7.2, 0.1],
    props: [['cake', -1.9, -0.8, { s: 0.7 }], ['cake', -2.7, -0.2, { s: 0.6 }], ['cake', -1.4, -1.8, { s: 0.6 }]],
    set: (S) => {
      // something enormous tries very hard to make a sun
      glow(S, 1.4, -2, 2.6, 'sun', [1.6, 1.2, 0.5], 9, 0.9);
      S.things.push((q, o) => q.sun && o.extra.push(['sunbox', S.C.x + 1.4, V.groundY(S.C.x, S.C.y) + 2.2, S.C.y - 2.1, 0.2, min(1, (q.t - q.sunT) * 0.7), 0]));
    },
    steps: [
      { d: 2, cap: '<small>The room at the top</small>' },
      'g: Do you know this one? I’m an awful singer. You’ll have to put up with it.',
      { d: 4 },
      'g: Now, what shall I tell you about tonight? Have I done the meadow? You can’t miss it.',
      'g: It has a big oak tree, and the sun is... well, it’s round.',
      { d: 3, sfx: 'dawn', act: (A, S) => { S.sun = 1; S.sunT = S.t; A.mari.look([S.C.x + 1.4, S.C.y - 2]); wide(0.1, 9, 2.4)(S); } },
      ['g: That’s... that’s lovely. It’s nearly round.', { len: 4 }],
      { black: 1, d: 0.9 },
      { black: 0, d: 1.4, act: (A, S) => { S.sun = 0; S.present(); } },
      ['p: ...It built all of it. For her.', { len: 4 }],
      { black: 1, d: 0.9 },
    ],
  });
  F.b80 = scene({
    name: 'Smile!', f: 80, music: null, cast: { grin: [0, -2.1, { tall: 2, fix: 1 }] }, g: [0, -0.3, 8.8, 0.16],
    steps: [
      { d: 1.8, act: (A, S) => wide(0.02, 10.4, 3)(S) },
      'R: Smile! Everyone’s looking at you! If you stop, it all goes dark!',
      'k: Jon? It’s got your smile.',
      ['n: Has it? Ha! Wonderful! Ha!', (A) => A.lamp.do('win')],
      ['p: ...Jon.', (A) => A.lamp.do('idle')],
      { d: 1, sfx: 'boss', act: (A) => A.grin.do('atk', 0.9) },
      { black: 1, d: 0.5 },
    ],
  });
  F.a80 = scene({
    name: 'I’m not fine', f: 80, music: 'hush', party: false, lantern: false, g: [0, 0.2, 6.8, 0.1],
    cast: { lamp: [0, -0.4, { yaw: 0 }], warden: [-2.6, 0.9], archer: [2.6, 0.8], bell: [-1.6, 1.7], dancer: [0.9, 1.9], mender: [3.2, 1.6], wick: [-3.4, 0.2] },
    set: (S) => {
      S.who = 'lamp';
      Film.lantern(() => S.cast[S.who], S);
    },
    steps: [
      { d: 2, dim: 0.75, act: (A, S) => { A.lamp.do('down', 1.2); cam(0, -0.2, 0.5, 5.2, 0.05, 0.16, 2.4)(S); } },
      'n: I’ve heard her. Marigold. Since the very first night. She talks in the lantern. She hums.',
      'n: That’s how I knew her name.',
      'n: She stopped. Nine floors ago. I didn’t want to tell you, because then I’d have to stop smiling.',
      ['n: And I don’t know what happens if I stop.', { len: 4.6 }],
      { d: 3, hold: 1, act: (A, S) => { A.warden.speed(1.3).go(G(S, -0.85, -0.4)); A.archer.speed(1.3).go(G(S, 0.85, -0.4)); } },
      ['p: I’ll tell you what happens. You sit here.', (A) => { A.warden.look(0.2); A.archer.look('lamp'); }],
      ['p: And we hold the stupid lantern for a bit.', (A, S) => { S.who = 'archer'; S.glowK = 0.6; }, { len: 4 }],
      ['n: You’re holding it wrong.', (A, S) => (S.glowK = 1), { len: 3.4 }],
      ['p: I know. Shut up.', { len: 3 }],
      { d: 2.4, dim: 0.95, act: (A, S) => { A.bell.speed(1.5).go(G(S, -0.3, 0.4)); A.dancer.speed(1.5).go(G(S, 0.4, 0.45)); cam(0, -0.1, 0.5, 5, 0, 0.18, 2.2)(S); } },
      ['l: Mine. ...Share.', (A) => A.dancer.look('lamp'), { len: 3.4 }],
      ['w: If she’s gone quiet, we’d better hurry up.', { len: 4 }],
      { black: 1, d: 0.9 },
    ],
  });
  /* ---------- chapter 9 ---------- */
  F.b90 = scene({
    name: 'Supper’s ready', f: 90, music: 'lull', g: [0, -0.3, 7.8, 0.14], cast: { fakeMama: [-0.7, -2.4, { type: 'mama', yaw: PI, fix: 1 }], fakePapa: [0.8, -2.5, { type: 'papa', yaw: PI, fix: 1 }], welcome: [0, -3, { show: 0, a: 0, tall: 2.2, fix: 1 }] },
    steps: [
      { d: 2 },
      'A: There you are! Supper’s ready. Come and sit down, and never go out again.',
      { d: 1.6, act: (A, S) => A.bell.speed(3.4).go(G(S, -0.5, -0.7)) },
      ['k: ...What’s Liam’s song? The one for sleeping.', { len: 4 }],
      ['A: Come and sit down.', { len: 3.4, music: null }],
      ['k: You don’t know it.', { len: 3.4 }],
      { d: 0.7, sfx: 'bonk', act: (A) => A.dancer.do('atk', 0.6) },
      { d: 2, sfx: 'boss', act: (A, S) => { A.fakeMama.fade(0); A.fakePapa.fade(0); A.welcome.fade(1); wide(0.05, 9.6, 1.8)(S); } },
      { black: 1, d: 0.5 },
    ],
  });
  F.a90 = scene({
    name: 'Ninety suppers', f: 90, music: null, g: [0, 0, 7.4, 0.12],
    cast: { mama: [-0.35, -3.6, { show: 0, a: 0, anim: 'down', at: 9, ad: 1, yaw: 0.6, fix: 1 }], papa: [0.55, -3.7, { show: 0, a: 0, anim: 'down', at: 9, ad: 1, yaw: -0.6, fix: 1 }] },
    set: (S) => glow(S, 0.1, -3.1, 0.4, 'small', [1.3, 0.9, 0.5], 4, 0.6),
    props: [['planks', -0.6, -2.7, { when: 'wall', s: 1.3 }], ['planks', 0.7, -2.7, { when: 'wall', s: 1.3, yaw: 0.6 }], ['crate', 0.1, -2.8, { when: 'wall', s: 1.2 }]],
    steps: [
      { d: 1.6, dim: 0.75, act: (A, S) => (S.wall = 1) },
      { d: 1.4, sfx: 'clang', act: (A) => A.bell.do('cast', 0.8) },
      ['k: It’s broken. They won’t hear it.', { len: 3.8 }],
      ['m: SUPPER!', (A) => A.warden.do('win'), { len: 1.7 }],
      ['n: SUPPER!', (A) => A.lamp.do('win'), { len: 1.6 }],
      ['c: SUPPER!', (A) => A.mender.do('win'), { len: 1.7 }],
      ['p: SUPPER! IT’S GETTING COLD!', (A) => A.archer.do('win'), { len: 2.4 }],
      { d: 3.2, hold: 1.5, act: (A) => all(A, (a) => a.do('idle').look(PI)) },
      ['a: ...Did you two wash your hands?', { still: 1, len: 4, hold: 1 }],
      { d: 1.2, sfx: 'brk', act: (A, S) => ['warden', 'archer', 'lamp', 'mender'].forEach((k, i) => A[k].speed(3.6).go(G(S, [-1.7, 1.8, 1.2, -1.2][i], [-1.9, -1.9, -1.5, -1.4][i]))) },
      { d: 2.6, sfx: 'brk', act: (A, S) => { S.wall = 0; S.small = 1; A.mama.fade(1); A.papa.fade(1); cam(0, -2.6, 0.6, 5.2, 0.05, 0.16, 2)(S); }, dim: 0.95 },
      { d: 2.4, hold: 1, act: (A, S) => A.bell.speed(0.9).go(G(S, -0.5, -2.5)) },
      ['k: What’s Liam’s song?', { len: 3.4 }],
      { d: 6, music: 'lull', hold: 1.5, act: (A, S) => { A.mama.do('down', 1.4, true); cam(0, -3, 0.6, 4.2, 0.1, 0.14, 3)(S); } },
      { d: 2.4, act: (A, S) => { A.papa.do('down', 1.4, true); A.dancer.speed(2).go(G(S, 0.1, -2.9)); } },
      ['l: Home.', (A) => A.dancer.look(0), { len: 3.4 }],
      ['k: You missed ninety suppers. I kept count. I looked after Liam.', { len: 4.6 }],
      ['k: I wasn’t scared, only sometimes, and there’s a rule for it, it’s potato, and I rang it every night, I rang it as loud as I...', { len: 6.8 }],
      ['o: We heard it.', { len: 3.2 }],
      ['a: Every single night. That’s how we stayed awake.', { len: 4.6 }],
      { d: 3.4, act: (A, S) => { A.bell.speed(2.2).go(G(S, -0.1, -3.2)); wide(0.1, 8.4, 4)(S); } },
      ['m: So. What’s for supper?', { len: 3.6 }],
      { d: 3, act: (A, S) => cam(0, -2, 2.4, 14, 0.3, 0.34, 6)(S) },
      { black: 1, d: 1.2 },
    ],
  });
  /* ---------- chapter 10 ---------- */
  memory(95, 'The last page', {
    cast: { marigold: [0, -0.4, { anim: 'down', at: 9, ad: 1, tall: 0.8 }] }, lantern: [0.8, 0.1], g: [0, -0.2, 6, 0.1],
    set: (S) => { S.glowK = 0.5; S.dim = S.gd = 0.7; },
    steps: [
      { d: 2.6 },
      ['G: I can’t remember your name, or mine.', { len: 4.4 }],
      ['G: But I know I mustn’t let go. Isn’t that funny?', { len: 4.6 }],
      ['G: You forget everything else, and you still remember who you were holding on for.', { len: 6 }],
      { d: 2, dim: 0.35, act: (A, S) => (S.glowK = 0.2) },
      { black: 1, d: 0.9 },
    ],
  });
  F.b99 = scene({
    name: 'Matches', f: 99, music: null, g: [0, -0.2, 7.4, 0.14], cast: { rips: [0, -1.4], marigold: [0, -3.4, { show: 0, a: 0, tall: 1.4, fix: 1 }] },
    props: [['tableT', -0.9, -1.7, { s: 0.55, when: 'cloth' }]],
    set: (S) => (S.cloth = 1),
    steps: [
      { d: 1.6 },
      'm: How much?',
      'r: Oh, I don’t think so. Not today.',
      'p: Free? You charged me for LOOKING on floor 40.',
      ['r: She used to buy her matches from me, you know. Give her these.', { len: 4.6 }],
      ['k: Thank you, Mr. Rips.', { len: 2.8 }],
      { d: 2, act: (A, S) => A.rips.speed(1.4).go(G(S, 2.6, -2.6)) },
      { d: 1.6, act: (A, S) => { A.rips.fade(0); S.cloth = 0; A.archer.speed(3.4).go(G(S, 2.6, -1.9)); } },
      ['p: There’s no corridor here. There’s only a wall.', { len: 4 }],
      { black: 1, d: 0.8 },
      { black: 0, d: 2, act: (A, S) => { A.archer.go(G(S, ...SPOT.archer)); A.archer.x = S.C.x + SPOT.archer[0]; A.archer.z = S.C.y + SPOT.archer[1]; A.marigold.fade(1); cam(0, -2, 0.8, 7, 0.05, 0.16, 2.4)(S); all(A, (a) => a.look(PI)); } },
      ['K: Not one step. I promised.', { len: 4 }],
      ['m: I’m not hitting her.', { len: 3 }],
      ['p: Nobody’s hitting her.', { len: 3 }],
      { black: 1, d: 0.6 },
    ],
  });
  F.a99 = scene({
    name: 'The ladder', f: 99, music: null, g: [0, -0.4, 6.6, 0.12], cast: { marigold: [0, -1.7, { anim: 'hurt', tall: 1.1 }], wick: [0.4, 5, { yaw: PI }] },
    props: [['ladder', 0.35, -1.1, { s: 0.8, yaw: 0.3 }]],
    set: (S) => { glow(S, 0, -3.6, 1.1, 'door', [0.9, 0.7, 0.45], 8, 1.6); S.cast.lamp.x += 0.95; S.cast.archer.x += 0.8; S.cast.mender.x += 0.6; S.cast.dancer.x -= 0.2; },
    steps: [
      { d: 1.8, act: (A) => A.marigold.do('idle') },
      { d: 2.4, act: (A, S) => { A.wick.speed(1.8).go(G(S, 0.35, 0.5), G(S, 0.5, -0.5)); all(A, (a) => a.look('wick')); } },
      ['K: Get back, sir. It isn’t safe.', { len: 3.6 }],
      ['w: It’s me.', { len: 3 }],
      ['K: I don’t know you. My brother’s only little.', { len: 4.4 }],
      { d: 3.4, hold: 1.5, act: (A, S) => { A.wick.look('marigold').do('down', 3); cam(0.3, -1.1, 0.5, 4, 0.05, 0.14, 2.6)(S); } },
      ['w: I’ve got it. You can come down now.', { still: 1, len: 4.4 }],
      { d: 4, hold: 1.5, music: 'tune' },
      ['G: ...You held it very well.', { len: 4.4 }],
      ['w: I put out every light. Like you said. I’m sorry I missed one.', { len: 4.8 }],
      ['G: Oh, I’m not.', (A) => all(A, (a) => a.do('idle')), { len: 3.4 }],
      { d: 1.8, act: (A, S) => A.mender.speed(1.1).go(G(S, -0.75, -0.5)) },
      ['c: I said by morning.', { len: 3.4 }],
      ['G: You did.', { len: 2.8 }],
      ['c: I’m late.', { len: 3 }],
      { d: 3, hold: 1.2 },
      ['G: Well. You’d better go and tell it, then. It’s been asking after you.', { len: 5 }],
      { d: 3, sfx: 'gate', act: (A, S) => { S.door = 1; A.marigold.speed(0.8).go(G(S, -1.2, -1.9)); wide(0.08, 8, 2.6)(S); } },
      { black: 1, d: 1 },
    ],
  });
  F.b100 = scene({
    name: 'Rule one', f: 100, music: null, g: [0, 0, 7.6, 0.14], cast: { night: [0, -5, { show: 0, a: 0, tall: 2.6, scale: 1.25, fix: 1 }] },
    steps: [
      { d: 1.8 },
      'p: So. The actual sky.',
      'm: I’ve had a big breakfast.',
      'k: Rule one.',
      ['S: Nobody gets lost.', { still: 1, len: 3.4 }],
      { d: 2.2, dim: 0.5, sfx: 'snuff', act: (A, S) => { all(A, (a) => a.look(PI)); cam(0, -2, 1.9, 11.5, 0, 0.12, 3)(S); } },
      ['N: you woke them all up.', { still: 1, len: 3.6 }],
      ['N: you took all of them away.', { still: 1, len: 3.8 }],
      { d: 1.8, act: (A) => A.night.fade(1) },
      ['N: i will keep you, then.', { still: 1, len: 4, music: 'night' }],
      { black: 1, d: 0.7 },
    ],
  });
  /* part three: the lantern goes out. It cannot be lost, because the fight is already won */
  const FACE = ['b', 'y', 'q', 'v', 'a'];
  F.a100 = scene({
    name: 'Good morning', f: 100, music: 'cleared', party: false, lantern: [0, 1.6], g: [0, 0, 7.4, 0.1],
    cast: { warden: [-2.2, -0.1, { yaw: 0.2 }], archer: [2.2, -0.2, { yaw: -0.2 }], lamp: [1.1, 0.5, { yaw: -0.1 }], bell: [0, 0.2, { yaw: 0 }], dancer: [-0.7, 0.7, { yaw: 0.1 }], mender: [-1.4, 0.4, { yaw: 0.2, feet: 1 }], night: [0, -4.4, { show: 0, a: 0, tall: 1.9, fix: 1 }], marigold: [-3.4, 0.6, { show: 0, a: 0, yaw: 1, tall: 1.1 }], wick: [-4.2, 1, { show: 0, a: 0, yaw: 1 }] },
    props: [['bread', 0.1, -2.6, { when: 'bread', s: 0.8 }], ['spoon', 0.75, -3.1, { when: 'spoon', s: 0.32, y: 0.95 }]],
    set: (S) => {
      glow(S, 0, 0.25, 0.75, 'match', [1.4, 0.95, 0.5], 3.4, 0.4);
      glow(S, 0, 0, 0.1, 'below', [0.42, 0.32, 0.2], 14, 2.4);
      glow(S, 0, -9, 3.4, 'pink', [0.85, 0.48, 0.42], 26, 5);
      // light comes up through the floor
      S.things.push((q, o) => {
        if (!q.up) return;
        const t = q.t - q.up;
        for (let i = 0; i < 70; i++) {
          const a = i * 2.4, r = 1 + (i % 9) * 0.8, y = ((t * (0.5 + (i % 4) * 0.12) + i * 0.37) % 5);
          o.quads.push({ k: 0, p: [S.C.x + cos(a) * r, V.groundY(S.C.x, S.C.y) + y, S.C.y + sin(a) * r], r: 0.16, c: [1, 0.85, 0.5, min(1, t * 0.4) * (1 - y / 5)], t: 0, g: 10 });
        }
      });
      // her halo becomes the star in the empty spot
      S.things.push((q, o) => {
        if (!q.star) return;
        const t = min(1, (q.t - q.star) / 3.4), e = t * t * (3 - 2 * t);
        o.quads.push({ k: 0, p: [S.C.x - 1 + e * 3.4, 1.6 + e * 6.2, S.C.y - 0.4 - e * 9], r: 0.5 + e * 0.9 + sin(q.t * 3) * 0.05, c: [1, 0.97, 0.75, 1], t: 0, g: 22 });
      });
    },
    steps: [
      { d: 2, act: (A, S) => { all(A, (a) => a.do('win')); S.dim = S.gd = 1; } },
      { d: 1.8, music: null, sfx: 'snuff', dim: 0.5, act: (A, S) => { S.glowK = 0.3; all(A, (a) => a.do('idle')); } },
      { d: 2, dim: 0.13, act: (A, S) => (S.glowK = 0) },
      'm: Did we win?',
      ['n: I can’t feel the lantern.', { len: 3.8 }],
      { d: 1.4, act: (A) => A.warden.do('down', 1.6), sfx: 'sit' },
      { d: 1.2, act: (A) => A.archer.do('down', 1.6), sfx: 'sit' },
      { d: 1.2, act: (A) => A.mender.do('down', 1.6), sfx: 'sit' },
      { d: 1.6, act: (A) => A.lamp.do('down', 1.6), sfx: 'sit' },
      ['l: Up.', { len: 2.6 }],
      { d: 2, act: (A) => { A.dancer.do('down', 1.4); } },
      { d: 3, hold: 1.5, dim: 0.07, act: (A, S) => cam(0, 0.2, 0.55, 4, 0.06, 0.12, 3)(S) },
      ['k: ...Potato.', { still: 1, len: 4, hold: 1.2 }],
      { d: 3, hold: 1.5 },
      { d: 1.4, sfx: 'pick' },
      ['k: One match.', { still: 1, len: 3 }],
      { d: 3.4, sfx: 'flare', hold: 1, act: (A, S) => { S.match = 1; A.bell.do('cast', 3); }, dim: 0.12, music: 'windows' },
      // outside: the tower lights up from the bottom
      { d: 0.8, black: 1 },
      { d: 3.4, black: 0, hold: 1, dim: 1, act: (A, S) => S.tower(0) },
      { d: 12, hold: 3, act: (A, S) => S.tower(1) },
      { d: 0.7, black: 1 },
      { d: 2.6, black: 0, dim: 0.75, act: (A, S) => { S.tower(-1); S.match = 0; S.below = 1; S.up = S.t; } },
      ['v: Look down! Look how many!', { still: 1 }],
      ['b: There’s bread for after!', { still: 1 }],
      ['a: We’re here! We’re right here!', { still: 1 }],
      ['r: This one’s on the house.', { still: 1, len: 3.6 }],
      { d: 2.4, act: (A, S) => { ['warden', 'archer', 'lamp', 'dancer', 'mender'].forEach((k) => A[k].do('down', 1.4, true)); wide(0.05, 9, 2.4)(S); }, dim: 1 },
      { d: 4, hold: 1.5, act: (A, S) => { A.night.fade(1).do('hurt', 60); A.night.hold = 1; all(A, (a) => a.look(PI)); cam(0, -2.6, 1.5, 9.4, 0.02, 0.14, 3)(S); } },
      { d: 2, act: (A, S) => A.warden.speed(1.4).go(G(S, -1, -1.4)) },
      { d: 2.4, act: (A, S) => { A.bell.speed(1).go(G(S, -0.75, -2.5)); A.warden.look('bell'); } },
      ['k: Excuse me. Are you scared?', (A) => A.bell.look(PI), { len: 4.2, still: 1, hold: 1 }],
      { d: 3, hold: 1.5, act: (A, S) => cam(0, -3, 1.45, 7.4, 0.1, 0.12, 2.6)(S) },
      ['N: ...yes.', { still: 1, len: 3.8, hold: 1 }],
      ['k: Me too. We have a rule for it.', { still: 1, len: 4 }],
      { d: 2.6, act: (A, S) => { A.bell.do('cast', 2.4); A.dancer.speed(1.1).go(G(S, 0.75, -2.7)); } },
      { d: 3, hold: 1, act: (A) => A.dancer.look(PI) },
      ['l: Yours.', (A, S) => { A.dancer.do('cast', 2); S.spoon = 1; }, { still: 1, len: 3.8, hold: 1 }],
      ['N: ...mine?', { still: 1, len: 3.8, hold: 1 }],
      ['l: Yours.', { still: 1, len: 3.4 }],
      { d: 2.4, act: (A, S) => { A.mender.speed(1).go(G(S, -1.75, -2.8)); A.night.hold = 0; A.night.do('idle'); } },
      ['c: Good morning.', (A) => A.mender.look(PI), { still: 1, len: 4, hold: 1 }],
      { d: 3, hold: 1.5 },
      ['N: you’re late.', { still: 1, len: 3.8, hold: 1 }],
      ['c: I know. I’m so sorry. I’m so very late.', { still: 1, len: 4.8 }],
      ['N: i thought i did something wrong.', { still: 1, len: 4.8, hold: 1 }],
      ['c: No. No. You never did. It was me.', { still: 1, len: 4.8 }],
      { d: 3, hold: 1 },
      ['N: ...good night, then.', { still: 1, len: 4.2, hold: 1, music: 'tune' }],
      { d: 1.6, act: (A) => A.mender.do('win') },
      { cap: '<small>That was always how it went. The first hello in a hundred years.</small>', d: 4 },
      ['N: what is it?', (A, S) => { S.bread = 1; A.warden.go(G(S, 0.2, -1.9)); }, { still: 1, len: 3.4 }],
      ['m: It’s for you. You sit down, and you eat it, and nobody leaves till everybody’s finished.', { len: 5.4 }],
      ['m: That’s supper.', { len: 3 }],
      { d: 3.6, act: (A, S) => { A.marigold.fade(1); A.wick.fade(1); all(A, (a) => a.look([S.C.x, S.C.y - 0.9]).do('down', 2)); A.wick.do('down', 2); wide(0.12, 10, 4)(S); } },
      { d: 4, act: (A, S) => (S.pink = 1), sfx: 'dawn' },
      ['N: i have to go now. don’t i.', { still: 1, len: 4.2, hold: 1 }],
      ['c: Only until tonight.', { len: 3.4 }],
      ['N: and you’ll be there. after.', { still: 1, len: 4.2, hold: 1 }],
      { d: 4.4, hold: 1.5, sfx: 'gift', act: (A, S) => { A.mender.do('cast', 2); S.star = S.t; cam(0.6, -3, 2.6, 11.5, 0.02, 0, 4)(S); } },
      ['c: When you see that one, I am at the door. Every day. Even if I have to set an alarm.', { still: 1, len: 5.6 }],
      { d: 3.4, act: (A, S) => { A.night.fix = 0; S.spoon = 0; A.night.speed(1.2).go(G(S, 1.5, -13)); all(A, (a) => a.do('idle').look('night')); } },
      ['l: Bye bye.', (A) => { A.dancer.do('win'); A.night.fade(0); }, { still: 1, len: 3.4 }],
      { d: 4.6, music: null, act: (A, S) => { S.bread = 0; S.spoon = 0; S.pink = 1.4; S.gd = 1.5; wide(0.1, 9, 4)(S); } },
      { d: 1.8, sfx: 'boom' },
      ['c: What was that?', (A) => A.mender.look(0), { len: 3.4 }],
      { d: 2, act: (A) => all(A, (a, k) => k !== 'mender' && a.look('mender')) },
      ['m: You’re HUNGRY.', (A) => A.warden.do('win'), { len: 4 }],
      { black: 1, d: 1.4 },
    ],
  });
  /* ---------- after the end: pictures over the last song ---------- */
  const people = ['barley', 'posy', 'quill', 'wren', 'silvie', 'mama', 'papa', 'wick'];
  // each picture: a place, who is there, and a line under it
  const PICS = [
    { map: () => World.title(100, 'dawn'), at: [0, 9], g: [0, 2.6, 11, 0.3], cast: { barley: [0.4, -4], posy: [-0.4, -3.2], quill: [0.3, -2.3], wren: [-0.6, -1.2], silvie: [0.5, -0.4], mama: [-0.3, 0.8], papa: [0.6, 1.2], mari: [0, 2.2, { show: 0, a: 0 }] }, act: (A, S) => people.concat().forEach((k) => A[k] && A[k].speed(1).go([A[k].x, A[k].z + 5])), cap: 'Everybody walked down. Some had been gone six days. Some had been gone sixty years.' },
    { f: 25, h: 1.25, g: [0, 0.2, 8, 0.16], cast: { marigold: [0.4, 0.2], wick: [-0.7, 0.4] }, cap: 'Every street lamp in Tallow was lit. Wick said somebody had to.' },
    { f: 32, cast: { posy: [-0.7, 0.4, { yaw: 1.4 }], stranger: [0.8, 0.2, { yaw: -1.4 }] }, cap: 'One letter arrived sixty years late. It mentioned elbows.' },
    { f: 40, cast: { quill: [0, 0.3] }, props: [['bookO', 1.2, 0.1, { s: 0.5 }]], cap: 'There was a new book on the shelf.' },
    { f: 18, cast: { archer: [-1.8, 0.5, { yaw: 1.5 }], dancer: [1.6, 0.3, { yaw: -1.5, hop: 1 }] }, act: (A, S) => { A.archer.do('atk', 0.8); A.dancer.speed(1.6).go(G(S, 1.8, -0.6), G(S, 0.6, 0.6), G(S, 1.6, 0.8)); }, cap: 'Jasper missed every apple. Liam kept moving them.' },
    { f: 78, cast: { lamp: [0, 0.2, { anim: 'down', at: 9, ad: 1 }], archer: [1.1, 0.1, { yaw: -0.4 }] }, lantern: [0.6, 0.5], cap: 'Jon had a nap. Jasper held the lantern, and glared at anyone who made a noise.' },
    { f: 75, cast: { mender: [0, 0.3, { feet: 1 }], warden: [-1.3, 0.5, { yaw: 1.2 }] }, act: (A) => A.warden.do('win'), cap: 'Lukrecia had some pie. Then more pie. Then the pie.' },
    { f: 81, cast: { barley: [0.8, 0.2, { yaw: -0.6 }], warden: [-0.7, 0.4, { yaw: 0.6 }] }, props: [['tableL', 0, -1.2, { s: 1 }]], cap: '<b>THE EIGHTH BOWL</b>Everyone eats.' },
    { f: 86, dim: 0.35, cast: { bell: [0, 0.3, { anim: 'down', at: 9, ad: 1 }] }, cap: 'Luka slept with the light off. It was fine.' },
    { map: () => World.title(100), at: [0, 14], g: [0, -8, 26, 0.34], h: 8, p: -0.1, cast: { mender: [0.6, -8.6, { feet: 1, yaw: 0 }] }, cap: 'Somebody was at the door every evening, and every morning. The alarm clock was very loud.' },
    { f: 13, cast: { rips: [0.9, -0.2, { yaw: -1.4 }], archer: [2.6, 0.5, { yaw: -1.5 }] }, act: (A, S) => { A.rips.speed(0.7).go(G(S, -1.6, -1)); setTimeout(() => A.rips.fade(0), 3000); A.archer.speed(0.85).go(G(S, -0.6, -0.4)); }, cap: 'Jasper followed Mr. Rips round one more corner. There was only a wall. It patted Jasper on the shoulder.' },
  ];
  F.epilogue = {
    name: 'After supper',
    music: 'ending',
    auto: true,
    set(S) {
      S.show = (i) => {
        const o = PICS[i], m = o.map ? o.map() : World.stage(o.f);
        S.cast = {};
        S.things = [];
        S.lights = [];
        Film.setMap(S, m);
        S.C = { x: m.C.x + (o.at ? o.at[0] : 0), y: m.C.y + (o.at ? o.at[1] : 0) };
        const g = o.g || [0, 0.2, 7, 0.16];
        S.g = [S.C.x + g[0], S.C.y + g[1], g[2], g[3]];
        S.c = [S.g[0], S.g[1], o.h || 0.9, g[2], g[3] - 0.1, o.p ?? 0.22];
        Film.glide(S, [S.g[0], S.g[1], o.h || 0.8, g[2] * 0.86, g[3] + 0.08, (o.p ?? 0.22) - 0.03], 8);
        S.dim = S.gd = o.dim || 1;
        Object.entries(o.cast).forEach(([id, [x, z, q = {}]]) => S.add(id, { x: S.C.x + x, z: S.C.y + z, yaw: 0, ...q }));
        if (o.lantern) Film.lantern(G(S, ...o.lantern), S);
        (o.props || []).forEach((p) => prop(S, ...p));
        if (o.act) o.act(S.cast, S);
      };
      S.show(0);
    },
    steps: PICS.flatMap((o, i) => [
      { d: 5.6, black: 0, low: 1, cap: `<small>${o.cap}</small>`, act: (A, S) => i && S.show(i) },
      { d: 0.55, black: 1, low: 1 },
    ]),
  };
  F.last = scene({
    name: 'Five minutes more', map: () => World.title(100, 'dawn'), at: [2, 16], music: null, g: [0, 0, 7.4, PI - 0.5], lantern: [0, 0.2],
    party: false, cast: Object.fromEntries([['marigold', 0.5, 1.5], ['wick', -0.7, 1.5], ['mama', 1.7, 1.1], ['papa', 2.5, 0.8], ['barley', -1.8, 1.2], ['mender', -2.7, 0.7], ['warden', 1.9, -0.5], ['bell', 0.95, -0.9], ['dancer', 0.25, -1], ['lamp', -0.7, -0.8], ['archer', -1.6, -0.4]].map(([k, x, z]) => [k, [x, z, { anim: 'down', at: 9, ad: 1, yaw: PI, fix: 1, feet: 1, tall: 0.6 }]])),
    set: (S) => (S.dim = S.gd = 0.55),
    steps: [
      { d: 3 },
      ['m: Is it breakfast yet?', { len: 3.4 }],
      ['p: It’s not even light.', { len: 3.4 }],
      { d: 3, dim: 0.85, sfx: 'dawn', act: (A, S) => cam(0, 0, 1.6, 10, PI - 0.3, 0.02, 3)(S) },
      ['n: Give it five minutes.', { len: 4.4 }],
      { black: 1, d: 1.4 },
    ],
  });
  F.mine = scene({
    name: 'Mine', f: 69, music: null, party: false, lantern: false, g: [0, 0, 9, 0.1], cast: { night: [0, 0, { tall: 2.6 }] },
    set: (S) => { S.dim = S.gd = 0.6; S.c = [S.C.x, S.C.y, 1.5, 9.4, 0.1, 0.14]; },
    props: [['spoon', 1.05, 0.9, { s: 0.36, y: 0.8 }]],
    steps: [
      { d: 2.6 },
      { d: 1.6, act: (A) => A.night.look(-1) },
      { d: 1.6, act: (A) => A.night.look(1) },
      { d: 1.2, act: (A) => A.night.look(0) },
      ['N: mine.', (A) => A.night.do('atk', 1.2), { still: 1, len: 3.6, hold: 1 }],
      { d: 1, black: 1, sfx: 'bonk' },
    ],
  });

  // the tower seen from outside, while the windows light one after another
  const tower = (S) => (k) => {
    if (k === 0) {
      const m = World.title(0);
      S.keep = { cast: S.cast, things: S.things, lights: S.lights, C: S.C, g: S.g, map: S.map0 };
      S.cast = {};
      S.things = [];
      S.lights = [];
      Film.setMap(S, m);
      const T = m.top, C = m.C;
      S.c = [C.x, C.y + 5, 3, 15, 0.3, 0.02];
      Film.glide(S, [C.x + 0.3, C.y + 6, 5, 20, 0.3, -0.1], 4);
      S.things.push((q, o) => {
        o.quads.push({ k: 0, p: [T.x, T.y, T.z], r: 2.4 * o.f, c: [1, 0.8, 0.45, 0.6], t: 0, g: 30 });
        if (!q.rise) return;
        const n = min(1, ((q.t - q.rise) / 10.5) ** 1.7) * 60;
        for (let i = 0; i < n; i++) {
          const y = (i / 60) * (T.y - 1), a = i * 2.4, w = 3.4 - (y / T.y) * 2.2;
          o.quads.push({ k: 0, p: [C.x + sin(a) * w * 0.8, V.groundY(C.x, C.y) + 0.8 + y, C.y + Math.abs(cos(a)) * w + 0.5], r: 0.85 * o.f, c: [1, 0.78, 0.4, min(1, n - i)], t: 0, g: 16 });
        }
      });
    } else if (k === 1) {
      const m = S.map;
      S.rise = S.t;
      Film.glide(S, [m.top.x, m.top.z + 3, m.top.y * 0.62, 24, 0.12, -0.08], 11);
    } else {
      Object.assign(S, { cast: S.keep.cast, things: S.keep.things, lights: S.keep.lights, C: S.keep.C, g: S.keep.g, from: null });
      Film.setMap(S, S.keep.map);
      S.c = [S.C.x, S.C.y, 0.8, 7.4, 0.08, 0.2];
    }
  };
  // back from a memory: the six, looking at their own lantern
  const present = (S) => (list = six) => {
    document.body.classList.remove('memory');
    S.cast = {};
    S.lights.length = S.things.length = 0;
    S.dim = S.gd = 1;
    list.forEach((id) => S.add(id, { x: S.C.x + SPOT[id][0], z: S.C.y + SPOT[id][1] - 0.4, yaw: PI * 0.9 }));
    S.add('wick', { x: S.C.x - 0.1, z: S.C.y - 1.2, yaw: 0 });
    Film.lantern(G(S, 0, 0.1), S);
    S.c = [S.g[0], S.g[1], 0.8, 7, 0.1, 0.2];
    S.from = null;
  };
  Object.values(F).forEach((f) => {
    const set = f.set;
    f.set = (S) => {
      S.tower = tower(S);
      S.present = present(S);
      set(S);
    };
  });
  // in the order they are seen
  const order = ['b10', 'a10', 'a15', 'b20', 'a20', 'a25', 'b30', 'a30', 'a35', 'b40', 'a40', 'a45', 'b50', 'a50', 'a55', 'b60', 'a60', 'a65', 'b70', 'a70', 'a75', 'b80', 'a80', 'b90', 'a90', 'a95', 'b99', 'a99', 'b100', 'a100', 'epilogue', 'last', 'mine'];
  Story.before = {};
  Story.after = {};
  order.forEach((k) => {
    Story.films[k] = F[k];
    const n = +k.slice(1);
    if (n) (k[0] === 'b' ? Story.before : Story.after)[n] = k;
  });
})();
