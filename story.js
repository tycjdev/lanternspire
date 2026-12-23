/* Lanternspire: the films. Who is in them, where they stand, and what they say.
   m Joma, p Jasper, n Jon, k Luka, l Liam, c Lukrecia. The others are in WHO */
(function () {
  const { sin, cos, PI } = Math;
  const WHO = {
    m: { name: 'Joma', face: 'warden' },
    p: { name: 'Jasper', face: 'archer' },
    n: { name: 'Jon', face: 'lamp' },
    k: { name: 'Luka', face: 'bell' },
    l: { name: 'Liam', face: 'dancer' },
    c: { name: 'Lukrecia', face: 'mender' },
    N: { name: 'The Long Night' },
  };
  const s = (line, o = {}) => ({ say: [line[0], line.slice(3)], ...o });

  /* the eighth morning: plays when the page opens, and ends on the lit window where the start screen begins */
  const dawn = {
    name: 'The eighth morning',
    music: null,
    set(S) {
      const m = World.title(0, 'dawn');
      S.map1(m);
      const C = m.C,
        y0 = C.y + 15,
        x0 = m.px(y0);
      S.p = { x0, y0, C, T: m.top };
      S.add('warden', { x: x0 + 1.05, z: y0 + 0.1, yaw: PI - 0.5, scale: 1.15, anim: 'down', at: 9, ad: 1 });
      S.add('archer', { x: x0 - 1.05, z: y0 + 0.15, yaw: PI - 0.2, scale: 1.15, anim: 'down', at: 9, ad: 1 });
      S.add('lamp', { x: x0, z: y0 + 0.75, yaw: PI - 0.4, scale: 1.15, anim: 'down', at: 9, ad: 1 });
      Film.lantern([x0 + 0.1, y0 - 0.8], S);
      S.lights.push({ x: S.p.T.x, y: S.p.T.z + 1.5, r: 11, i: 1.4, c: [1.4, 0.95, 0.5], Y: S.p.T.y });
      S.things.push((q, o) => o.quads.push({ k: 0, p: [S.p.T.x, S.p.T.y, S.p.T.z], r: 5.4 * o.f, c: [1, 0.74, 0.34, 0.42], t: 0, g: 40 }));
      // a hand on the glass, far up
      S.things.push((q, o) => q.hand && o.extra.push(['hand', S.p.T.x + 0.2, S.p.T.y - 0.55, S.p.T.z + 1.35, 0, q.hand, 0]));
      this.cams(S);
    },
    cams(S) {
      const { x0, y0, T, C } = S.p,
        st = dawn.steps;
      st[0].cam = [x0, y0, 0.55, 8.6, PI - 0.75, 0.3];
      st[1].cam = [x0, y0, 0.5, 5.6, PI - 0.45, 0.26];
      st[2].cam = st[1].cam;
      st[4].cam = [x0 + 0.7, y0, 0.7, 4.4, PI - 0.6, 0.18];
      st[5].cam = [x0, y0 - 0.6, 1.9, 8.5, 0.12, -0.02];
      st[6].cam = [C.x + 0.4, C.y + 6, 9.5, 27, 0.34, -0.2];
      st[10].cam = [T.x, T.z, T.y - V.groundY(T.x, T.z) + 0.9, 17, 0.02, 0.095];
    },
    steps: [
      { cap: '<small>Seven nights they kept the lantern burning.</small>The eighth morning', d: 3.6 },
      { cd: 3.4, d: 3.4 },
      { dim: 0.52, d: 2.2, sfx: 'snuff' }, // a shadow slides over them
      { act: (A) => A.warden.do('down', 0.9, true).look(PI - 0.7), d: 1 },
      s('m: Who turned off breakfast?', { cd: 0.8 }),
      { cd: 1.9, d: 1.9, dim: 0.95, act: (A) => (A.lamp.do('down', 0.7, true).look(PI), A.archer.do('down', 0.9, true).look(PI), A.warden.look(PI)) },
      { cd: 4.6, d: 4.4, sfx: 'gong' },
      s('n: Good morning! There’s a tower!', { act: (A) => A.lamp.do('win') }),
      s('p: No.'),
      s('n: It’s right there!'),
      s('p: I can see it. I’m saying no to it.', { cd: 7, d: 4.6 }),
      { d: 1.7, act: (A, S) => (S.hand = 1) },
      { d: 1, black: 1 },
    ],
  };

  /* the door: plays after New climb, and walks straight into floor 1 */
  const door = {
    name: 'The door',
    music: 'camp',
    set(S) {
      const m = World.title(0, 'dawn', true);
      S.map1(m);
      const C = m.C;
      S.p = { C, open: 0, goal: 0, rim: 0 };
      const at = (d, side = 0) => ({ x: m.px(C.y + d) + side, z: C.y + d });
      S.at = at;
      S.add('warden', { ...at(9.5, -1.3), yaw: PI });
      S.add('archer', { ...at(9.9, 1.2), yaw: PI });
      S.add('lamp', { ...at(9, 0), yaw: PI });
      S.add('bell', { ...at(9.5, 9), yaw: -PI / 2, v: 2.3, show: 0, a: 0 });
      S.add('dancer', { ...at(10.4, 9.6), yaw: -PI / 2, v: 2.3, show: 0, a: 0, hop: 1 });
      S.add('mender', { x: 0, z: 0, show: 0, a: 0 });
      Film.lantern('lamp', S);
      S.lights.push((q, f) => ({ x: C.x, y: C.y + 4.4, r: 6.5, i: (0.25 + S.p.open) * f * S.p.rim, c: [1.4, 1, 0.55], h: 1.2 }));
      S.things.push((q, o) => {
        if (S.map !== m) return;
        const p = S.p;
        p.open += (p.goal - p.open) * 0.035;
        const X = C.x,
          Z = C.y + 2.75,
          Y = V.groundY(X, C.y) - 0.2,
          k = 1.05,
          W = 0.8 * k;
        [-1, 1].forEach((g) => {
          // each half turns on its hinge, inwards
          const a = -g * p.open * 1.35;
          o.extra.push([g < 0 ? 'leafL' : 'leafR', X + g * W - g * cos(a) * W * 0.5, Y, Z + 0.12 - Math.abs(sin(a)) * W * 0.5, a, k, 0]);
        });
        if (p.rim) o.quads.push({ k: 0, p: [X, Y + 1.25, Z + 0.3], r: 1.2 + p.open * 1.3, c: [1, 0.86, 0.5, p.rim * (0.35 + p.open * 0.6)], t: 0, g: 26 });
      });
      const st = door.steps,
        c = at(9.4);
      st[0].cam = [c.x, c.z - 1, 1.2, 11, 0.5, 0.2];
      st[1].cam = [C.x + 0.2, C.y + 5.6, 1, 6.4, 0.42, 0.14];
      st[2].cam = st[1].cam;
      st[3].cam = [C.x, C.y + 6.4, 0.9, 7.6, 0.2, 0.12];
      st[6].cam = [at(9.8, 3).x, at(9.8).z, 0.6, 7.4, -0.55, 0.2];
      st[8].cam = [at(9.8, 1.9).x, at(9.8).z, 0.55, 5, -0.4, 0.16];
      st[14].cam = [at(9.4, 0.6).x, at(9.4).z - 0.6, 0.6, 8, 0.45, 0.2];
      st[16].cam = [at(8).x, at(8).z, 0.7, 8.4, 0.25, 0.22];
    },
    tick(A, S) {
      if (S.held) A.dancer.on = 'mender';
    },
    steps: [
      { d: 1.6 },
      { cd: 2.4, d: 2.5, act: (A, S) => A.lamp.speed(1.6).go(S.at(5.2)) },
      { cd: 0.1, d: 1.5, sfx: 'flare', act: (A, S) => (S.p.rim = 0.7) },
      { cd: 2, d: 1.9, sfx: 'gate', act: (A, S) => ((S.p.goal = 1), (S.p.rim = 1)) },
      s('n: Seven nights, and the lantern was a key!', { act: (A) => A.lamp.look('warden').do('win') }),
      s('p: Seven nights, and nobody told us.'),
      { cd: 1.1, d: 2.6, sfx: 'gong', act: (A, S) => { ['warden', 'archer', 'lamp'].forEach((k) => A[k].look('bell')); A.lamp.do('idle'); A.bell.fade(1).go(S.at(9.6, 3)); A.dancer.fade(1).go(S.at(10.5, 3.3)); } },
      { d: 0.8, act: (A) => (A.bell.look('warden').do('cast', 0.7), A.dancer.look('warden')), sfx: 'ring' },
      s('k: Halt! Is this your tower?', { cd: 1 }),
      s('m: No. Is that my pot?'),
      s('l: Mine.', { act: (A) => A.dancer.do('win') }),
      s('k: Our mama and papa went in there yesterday. For work. They said they’d be back by supper.', { act: (A) => A.dancer.do('idle') }),
      s('k: So we’re going to get them. You can come if you want.'),
      s('p: Absolutely not. You are far too small.', { act: (A) => A.archer.look('bell') }),
      { cd: 1.8, d: 2.3, act: (A, S) => A.dancer.speed(2.7).go(S.at(7.4, 1.4), S.at(5, 0.2), S.at(2.6)) },
      s('p: ...Why is nobody holding that one?', { act: (A) => (A.dancer.fade(0), A.archer.look(PI)) }),
      { cd: 1.2, d: 1.5, act: (A, S) => { A.warden.speed(3.4).go(S.at(5, -0.4), S.at(2.7)); A.archer.speed(3.5).go(S.at(5, 0.3), S.at(2.7)); A.lamp.speed(3).go(S.at(2.7)); A.bell.speed(3.2).go(S.at(6, 0.6), S.at(2.7)); } },
      { black: 1, d: 0.6 },
      // through the door: a meadow, with its own sky
      {
        d: 1.6,
        black: 0,
        hold: 0.3,
        act(A, S) {
          const m = World.stage(1);
          Film.setMap(S, m);
          const { x, y } = m.C;
          S.q = { x, y };
          S.p.rim = 0;
          const put = (k, a, b, l) => (Object.assign(A[k], { x: x + a, z: y + b, path: [], a: 1, show: 1, eye: null }), l !== undefined && A[k].look(l));
          put('mender', 0, -0.9, 0.1);
          put('dancer', 0.5, -0.6, 0.2);
          S.held = 1;
          A.dancer.lift = A.dancer.la = 0.42;
          A.dancer.hop = 0;
          put('warden', -2, 0.9, 'mender');
          put('archer', 2.1, 0.8, 'mender');
          put('lamp', 1.5, 2, 'mender');
          put('bell', -1.1, 0.2, 'mender');
          S.c = [x, y + 0.4, 0.75, 10.5, 0.3, 0.26];
          S.from = null;
        },
      },
      s('c: I believe this is yours.', { act: (A, S) => ((S.from = S.c.slice()), (S.to = [S.q.x, S.q.y - 0.4, 0.8, 5.6, 0.12, 0.14]), (S.cd = 1.4), (S.ct = 0)) }),
      s('c: I am Lukrecia. I am a perfectly ordinary healer.'),
      { d: 1.5, act: (A) => (A.warden.look('archer'), A.archer.look('warden'), A.lamp.look('archer')) },
      s('m: Can you cook?', { act: (A) => (A.warden.look('mender'), A.archer.look('mender'), A.lamp.look('mender')) }),
      s('c: I have never eaten.'),
      s('m: ...Today?'),
      s('c: Yes. Today. That is what I meant.', { act: (A, S) => { S.held = 0; A.dancer.on = null; A.dancer.lift = 0; A.dancer.look('bell'); } }),
      s('p: We’re indoors.', { act: (A, S) => { A.archer.look(0.4); A.lamp.look(-0.3); (S.from = S.c.slice()), (S.to = [S.q.x, S.q.y - 1, 2, 16, -0.25, 0.2]), (S.cd = 5), (S.ct = 0); } }),
      s('n: It’s a lovely indoors!', { act: (A) => A.lamp.do('win') }),
      { black: 1, d: 0.6 },
    ],
  };
  window.Story = { WHO, films: { dawn, door } };
})();
