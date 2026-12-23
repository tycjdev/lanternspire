/* Lanternspire: everybody who lives on floors 11 to 100, drawn like the monsters in beasts.js. Each one is a short list of round and boxy
   parts. x is left and right, u is up, z is forward. The small helpers at the top keep the monsters themselves short */
(function (root) {
  const Spr = root.Spr;
  if (!Spr) return;
  const D = Math.PI / 180,
    { sin, cos, abs, max, min, PI } = Math,
    TAU = PI * 2;
  const rot = (i, j) => (a) => {
      const c = cos(a * D),
        s = sin(a * D),
        o = [1, 0, 0, 0, 1, 0, 0, 0, 1];
      o[i * 4] = o[j * 4] = c;
      o[i * 3 + j] = -s;
      o[j * 3 + i] = s;
      return o;
    },
    RX = rot(1, 2),
    RY = (a) => rot(0, 2)(-a),
    RZ = rot(0, 1);
  const mul = (a, b) => {
      const o = [];
      for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) o.push(a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j]);
      return o;
    },
    ap = (m, v) => [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]],
    add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const EYE = { eye: ['#ff5a48', { glow: 1 }], hot: ['#ffe9a8', { glow: 1 }] },
    INK = '#1c1428';
  function phase(a, t) {
    const s = sin(t * TAU),
      k = { s, c: cos(t * TAU), step: a === 'walk' ? s : 0, up: a === 'walk' ? abs(cos(t * TAU)) : (s + 1) * 0.25, wind: 0, hit: 0, fall: a === 'down' ? t : 0, hurt: a === 'hurt' ? 1 : 0 };
    if (a === 'atk') {
      k.wind = t < 0.24 ? t / 0.24 : t < 0.36 ? 1 - (t - 0.24) / 0.12 : 0;
      k.hit = t < 0.24 ? 0 : t < 0.36 ? (t - 0.24) / 0.12 : t < 0.6 ? 1 : 1 - (t - 0.6) / 0.4;
    }
    return k;
  }
  // what every drawing gets: the pose, and short ways to put parts on a leaning body
  function kit(P, m, a, t) {
    const k = phase(a, t),
      q = { P, m, k, a, t, y: 0, R: RX(0), walk: a === 'walk' };
    // stand: how high the body is, how much it bobs, how far it leans into a hit, and how it falls over
    q.stand = (h, o = {}) => {
      q.y = h + k.up * (o.bob ?? 1.6) - k.fall * (o.drop ?? h * 0.6);
      q.R = mul(RY(k.step * (o.turn ?? 5)), RX((o.lean ?? 1) * (k.hit * 14 - k.wind * 10 - k.hurt * 12) + k.fall * (o.tip ?? 30)));
      P.root(RZ(k.fall * (o.roll ?? 0)), [0, 0, (k.hit * 5 - k.wind * 3 - k.hurt * 2) * (o.go ?? 1)]);
    };
    q.at = (x, u, z = 0) => add([0, q.y, 0], ap(q.R, [x, u, z]));
    q.E = (id, x, u, z, r, T, cut) => P.ell(m[id], q.at(x, u, z), r, T ? mul(q.R, T) : q.R, cut);
    q.B = (id, x, u, z, r, T, cut) => P.box(m[id], q.at(x, u, z), r, T ? mul(q.R, T) : q.R, cut);
    q.L = (id, A, B, r1, r2) => P.limb(m[id], q.at(...A), q.at(...B), r1, r2);
    // two feet that really walk
    q.feet = (id, w, r, hip, o = {}) => {
      for (const g of [-1, 1]) {
        const lift = q.walk ? max(0, g * k.c) * (o.lift ?? 3) : 0,
          z = q.walk ? g * k.step * (o.stride ?? 4) : 0;
        if (hip) P.limb(m[o.leg || id], q.at(g * w, hip, 0), [g * w, r + lift, z], o.thick ?? r * 0.7);
        P.ell(m[id], [g * w * 1.05, r * 0.7 + lift, z + r * 0.6], [r * 1.05, r * 0.75, r * 1.5]);
      }
    };
    // an arm that hangs and swings. side -1 or 1. Gives back where the hand is
    q.arm = (id, side, x, u, l, r, o = {}) => {
      const T = mul(q.R, mul(RZ(side * (o.out ?? 16)), RX(-(o.fwd ?? 12) - k.wind * (o.wind ?? 80) + k.hit * (o.hit ?? 10) - (o.sway ?? 1) * side * k.step * 24))),
        A = q.at(side * x, u, o.z ?? 0),
        E = add(A, ap(T, [0, -l, 0])),
        F = mul(T, RX(-(o.bend ?? 24))),
        H = add(E, ap(F, [0, -l, 0]));
      P.limb(m[id], A, E, r, r * 0.9);
      P.limb(m[o.low || id], E, H, r * 0.9, r * 0.8);
      P.ell(m[o.hand || id], H, [r * 1.15, r * 1.15, r * 1.15]);
      return { H, F };
    };
    // eyes and mouths are small stamps, so they stay sharp
    q.stamp = (x, u, z, rows, keys, n = [0, 0, 1], r = 4) => {
      const mm = {};
      for (const c in keys) mm[c] = m[keys[c]];
      P.stamp(q.at(x, u, z), ap(q.R, n), rows, mm, r);
    };
    q.eyes = (w, u, z, o = {}) => {
      for (const g of [-1, 1]) q.stamp(g * w, u, z, k.fall > 0.6 ? ['e.e', '.e.', 'e.e'] : g < 0 ? o.L || ['ee.', 'ehe', '.e.'] : o.R || ['.ee', 'ehe', '.e.'], { e: 'eye', h: 'hot' }, [g * 0.2, o.n ?? 0, 0.95], o.r);
    };
    q.ring = (n, f) => {
      for (let i = 0; i < n; i++) f((i / n) * TAU, i);
    };
    return q;
  }
  const NEW = {};
  const def = (name, cell, foot, mats, fn) => (NEW[name] = { cell, foot, mats: { ...EYE, ...mats }, draw: (P, m, a, t) => fn(kit(P, m, a, t), m, P) });
  const DOT = { L: ['ee', 'ee'], R: ['ee', 'ee'] },
    TALL = { L: ['e', 'e', 'e'], R: ['e', 'e', 'e'] };

  /* ---------- chapter 1: a rug, a coat, an umbrella ---------- */
  def('doormat', 72, 14, { rug: '#a8754a', dark: '#6d4429', edge: '#d9a86a', in: INK, tooth: '#fff6e0' }, (q, m) => {
    const { k } = q,
      up = q.a === 'atk' ? 0.4 + k.wind * 0.5 - k.hit * 0.3 : q.walk ? 0.25 : 0.08 + k.up * 0.1;
    q.stand(1.4, { bob: 0, tip: 0, lean: 0, drop: 0 });
    q.B('rug', 0, 0, -3, [13, 1.2, 9]);
    for (let i = -4; i <= 4; i++) q.L('edge', [i * 3, 0, -12], [i * 3, 0, -14.5], 0.9, 0.5);
    // the front half lifts up to bite
    let p = [0, 0, 6],
      an = 0;
    for (let i = 0; i < 6; i++) {
      an += up * 26;
      const R = RX(-an),
        d = ap(R, [0, 0, 2]);
      q.B(i % 3 === 1 ? 'edge' : 'rug', p[0], p[1] + d[1], p[2] + d[2], [13, 1.2, 2.4], R);
      p = [0, p[1] + d[1] * 2, p[2] + d[2] * 2];
      if (i === 3) q.eyes(5, p[1] + 1.6, p[2] - 0.6, { n: 0.6 });
    }
    for (let i = -4; i <= 4; i++) q.L('tooth', [i * 2.7, p[1], p[2]], [i * 2.7, p[1] - 2.6, p[2] + 0.6], 1, 0.4);
  });
  def('hanger', 80, 9, { coat: '#6f7f9c', dark: '#46536f', lin: '#c98a5a', btn: ['#e8c65a', { shine: 1 }], wood: '#a8794c', in: INK }, (q) => {
    const { k } = q;
    q.stand(8, { bob: 3, tip: 40, drop: 5 });
    q.L('wood', [0, 40, 0], [0, 45, 0], 0.9);
    q.L('wood', [0, 45, 0], [2.6, 47, 0], 0.9);
    q.L('wood', [-9, 35, 0], [9, 35, 0], 1.2);
    // a long empty coat, open at the front, nobody inside
    for (let i = 0; i < 6; i++) q.E(i > 4 ? 'dark' : 'coat', sin(q.t * TAU + i) * i * 0.25, 31 - i * 5, -i * 0.3 * (1 + q.walk), [9 + i * 0.7, 4.6, 6.4 + i * 0.5]);
    for (let i = 0; i < 4; i++) q.E('in', 0, 32 - i * 5, 4.4, [3 + i * 0.6, 3.4, 3.4]);
    for (const g of [-1, 1]) {
      q.L('dark', [g * 2, 36, 5], [g * 7, 29, 6], 2.4, 1.6);
      q.E('btn', g * 6, 20, 7.2, [1, 1, 0.8]);
      const h = q.arm('coat', g, 9.5, 34, 9, 3.4, { fwd: 40, wind: 60, out: 22 + k.wind * 34 - k.hit * 30, hand: 'dark' });
      q.P.ell(q.m.in, add(h.H, ap(h.F, [0, -2, 0])), [2.4, 1.6, 2.4]);
    }
    q.eyes(2.6, 34, 6.4);
  });
  def('brolly', 76, 10, { top: '#5a4a8c', pan: '#8a6fc0', bat: '#3e3260', wood: '#b98a52', tooth: '#fff6e0' }, (q) => {
    const { k } = q,
      open = q.a === 'atk' ? 0.35 + k.wind * 0.65 - k.hit * 0.3 : 0.9,
      fl = sin(q.t * TAU) * 0.14;
    q.stand(16, { bob: 4, drop: 14, tip: 60 });
    q.L('wood', [0, -10, 0], [0, 24, 0], 1.1);
    q.L('wood', [0, -10, 0], [0, -12, 3], 1.2);
    q.L('wood', [0, -12, 3], [0, -9, 5], 1.2);
    // eight cloth panels between ribs, like wings
    q.ring(8, (an, i) => {
      const r = 17 * open * (1 + fl * (i % 2 ? 1 : -0.4)),
        x = sin(an) * r,
        z = cos(an) * r,
        u = 22 - (1 - open) * 14 - open * 9;
      q.L(i % 2 ? 'pan' : 'top', [0, 24, 0], [x * 0.55, 21 - (1 - open) * 6, z * 0.55], 4, 5.6);
      q.L(i % 2 ? 'pan' : 'top', [x * 0.55, 21 - (1 - open) * 6, z * 0.55], [x, u, z], 5.2, 2.4);
      q.L('bat', [x, u, z], [x * 1.08, u - 3, z * 1.08], 1.2, 0.4);
    });
    q.L('top', [0, 24, 0], [0, 29, 0], 2, 0.6);
    q.E('bat', 0, 8, 1, [5, 6, 4.6]);
    for (const g of [-1, 1]) q.L('bat', [g * 3, 12, 1], [g * 5, 17, 0], 2, 0.6), q.L('tooth', [g * 1.6, 5, 5], [g * 1.6, 2.6, 5.4], 0.8, 0.3);
    q.eyes(2.4, 9.6, 5);
  });

  /* ---------- chapter 2: the kitchen ---------- */
  def('boiler', 72, 9, { pot: ['#c96a4c', { shine: 1 }], dark: '#7a3a30', rim: ['#e8d2b0', { shine: 1 }], soup: ['#ffb44a', { glow: 1 }], steam: '#efeaf4', in: INK }, (q) => {
    const { k } = q,
      hop = sin(q.t * TAU * 2) * 0.5 + k.wind * 4;
    q.stand(5, { bob: 2, roll: 80, tip: 0, drop: 0 });
    q.feet('dark', 6, 2.6, 2);
    q.E('pot', 0, 8, 0, [12.5, 9.5, 12], null, (v) => v[1] > 0.7);
    q.E('dark', 0, 3, 0, [11, 5, 10.6]);
    q.ring(12, (an) => q.E('rim', sin(an) * 9.6, 14.6, cos(an) * 9.2, [2.8, 1.3, 2.8]));
    q.E('soup', 0, 14.6, 0, [8.6, 1.6, 8.4]);
    // the lid rattles
    q.E('pot', 0, 18 + hop, -1, [10.4, 3, 10], RX(-6 - hop * 3));
    q.E('rim', 0, 21.6 + hop, -1, [2, 1.8, 2]);
    for (const g of [-1, 1]) {
      q.L('dark', [g * 12, 11, 0], [g * 16, 12, 0], 1.6);
      q.L('dark', [g * 16, 12, 0], [g * 15, 8, 0], 1.6);
      q.E('steam', g * 6 + sin(q.t * TAU + g) * 2, 23 + ((q.t * 6 + g * 3) % 6), 3, [2.2, 2, 2]);
    }
    q.eyes(4.4, 9.4, 11.4);
    q.stamp(0, 5.4, 11.8, ['i.i.i', '.i.i.'], { i: 'in' });
  });
  def('fork', 56, 9, { st: ['#c8ced8', { shine: 1 }], dark: '#8890a0' }, (q) => {
    const { k } = q;
    q.stand(4, { bob: 3, tip: 80, drop: 1 });
    q.feet('dark', 2.6, 1.7, 2);
    q.L('st', [0, 0, 0], [0, 11, 0], 1.6, 2);
    q.E('st', 0, 14, 0, [6, 4.4, 2.6]);
    for (let i = -1.5; i <= 1.5; i++) q.L('st', [i * 3, 16, 0], [i * 3.2, 25 - k.wind * 2, 0.6], 1.3, 0.7);
    for (const g of [-1, 1]) q.arm('dark', g, 3, 9, 3.6, 1.1, { fwd: 30 });
    q.eyes(2.4, 14, 2.6, DOT);
  });
  def('dough', 84, 10, { d: '#efdcb4', dark: '#cdb081', crust: '#d39a52', in: '#7a4a34' }, (q) => {
    const { k, t } = q,
      w = 1 + sin(t * TAU) * 0.05 + k.hit * 0.14 - k.wind * 0.1,
      h = (2 - w) * (1 - k.fall * 0.7);
    q.stand(0, { bob: 0, tip: 0, lean: 0.5 });
    q.E('dark', 0, 4, 0, [21 * w, 5, 17 * w]);
    q.E('d', 0, 13 * h, 0, [18 * w, 14 * h, 15 * w]);
    q.E('d', -6, 23 * h, -1, [10 * w, 9 * h, 9]);
    q.E('crust', 5, 25 * h, -3, [8, 4 * h, 7], RZ(-18));
    q.ring(6, (an, i) => q.E(i % 2 ? 'd' : 'dark', sin(an) * 18 * w, 3 + (i % 2), cos(an) * 14 * w, [5, 3.6, 5]));
    for (const g of [-1, 1]) q.L('d', [g * 15, 14 * h, 4], [g * (20 - k.hit * 6), (10 + k.wind * 14) * h, 10 + k.hit * 8], 5, 4);
    q.eyes(5, 18 * h, 14.6 * w, DOT);
    q.E('in', 0, 11 * h, 13.6 * w, [4.4 + k.wind * 2, 2 + k.wind * 3, 2]);
  });

  /* ---------- chapter 3: paper ---------- */
  def('paper', 64, 9, { p: '#fffaf0', dark: '#cfd6e6', line: '#7f9ccc', red: '#e0605a' }, (q) => {
    const { k, t } = q,
      f = sin(t * TAU) * 14 + k.wind * 40 - k.hit * 50;
    q.stand(13, { bob: 4, drop: 11, tip: 70 });
    // a folded page that flies like a dart
    q.B('dark', 0, 1, 0, [0.9, 3.6, 10]);
    for (const g of [-1, 1]) {
      const R = RZ(g * (18 + f * 0.8));
      q.B('p', g * 7, 4 + g * 0 + sin(f * D) * 5, -1, [7.6, 0.8, 11 - 2], R);
      q.B('line', g * 7, 4.9 + sin(f * D) * 5, -3, [5, 0.4, 0.8], R);
      q.B('line', g * 7, 4.9 + sin(f * D) * 5, 1, [5, 0.4, 0.8], R);
    }
    q.L('p', [0, 4, 6], [0, 3, 17], 2.8, 0.5);
    q.L('red', [0, 3.2, 14], [0, 3, 17.6], 1, 0.4);
    q.eyes(2, 6, 9, { ...DOT, n: 0.5 });
  });
  const paperBeast = (q, form) => {
    const { k, t } = q;
    if (form === 'crane') {
      const f = sin(t * TAU) * 30 + k.wind * 30;
      q.stand(24, { bob: 4, drop: 18, tip: 60 });
      q.E('p', 0, 0, 0, [5, 6, 11]);
      for (const g of [-1, 1]) for (let i = 0; i < 5; i++) q.B(i % 2 ? 'dark' : 'p', g * (6 + i * 4.4), 4 + sin(f * D) * i * 3, -1 + i * 0.6, [2.8, 0.9, 9 - i * 1.4], RZ(g * f * 0.8));
      q.L('p', [0, 2, 9], [0, 14, 15], 3, 1.8);
      q.L('red', [0, 14, 15], [0, 12, 22], 2, 0.5);
      q.L('p', [0, 1, -9], [0, 9, -18], 3, 0.6);
      return q.eyes(1.8, 15, 16, DOT);
    }
    if (form === 'hedgehog') {
      q.stand(4, { bob: 1.4, tip: 20 });
      q.feet('dark', 7, 2.4, 2);
      q.E('dark', 0, 9, -2, [14, 11, 14]);
      for (let j = 0; j < 4; j++) q.ring(9 - j, (an, i) => {
        const r = 14 - j * 3.4,
          x = sin(an + j * 0.4) * r,
          z = cos(an + j * 0.4) * r - 3;
        if (z < 8 || j > 1) q.L(i % 2 ? 'p' : 'line', [x * 0.8, 6 + j * 4.4, z * 0.8], [x * 1.5, 11 + j * 6, z * 1.5 - 2], 2.4, 0.4);
      });
      q.E('p', 0, 7, 11, [7, 6, 6]);
      q.L('p', [0, 6, 15], [0, 5, 20], 3, 1);
      q.E('red', 0, 5, 20.6, [1.4, 1.4, 1.4]);
      return q.eyes(3.4, 9.4, 15.6, DOT);
    }
    const gi = form === 'giraffe';
    q.stand(gi ? 22 : 15, { bob: 1.6, tip: 24, drop: 9 });
    for (const g of [-1, 1]) for (const z of [-1, 1]) q.P.limb(q.m.dark, q.at(g * 7, -2, z * 8), [g * 7.4, 2.4, z * 8 + (q.walk ? g * z * k.step * 5 : 0)], gi ? 2 : 3.4, gi ? 1.6 : 3);
    q.B('p', 0, 3, -1, [gi ? 7 : 11, gi ? 6 : 9, 12], RZ(sin(t * TAU) * 2));
    q.B('dark', 0, gi ? 9 : 12, -2, [gi ? 4 : 7, 1.2, 10]);
    if (gi) {
      q.L('p', [0, 6, 9], [3 + k.s, 30, 13], 3.4, 2.8);
      q.B('p', 3 + k.s, 33, 16, [4, 4, 7]);
      q.B('red', 3 + k.s, 31, 24, [3, 1, 2], RX(20));
      for (const g of [-1, 1]) q.L('dark', [3 + g * 2, 36, 12], [3 + g * 5, 41, 12], 1.2);
      return q.stamp(1, 34, 23, ['ee..e', 'ee...'], { e: 'eye' });
    }
    q.B('p', 0, 10, 14, [8.4, 7.4, 6.4], RY(k.step * 4));
    q.B('dark', 0, 7.4, 21, [4.4, 3, 2.4]);
    q.B('red', 0, 9.6, 23, [1.8, 1.2, 1]);
    for (const g of [-1, 1]) {
      q.B('p', g * 7, 18, 12, [2.8, 3, 1.4], RZ(g * 20));
      q.L('p', [g * 10, 2, 8], [g * 11, -5 + k.wind * 20, 15 + k.hit * 6], 4, 3.4);
    }
    q.eyes(3.8, 13, 20.8);
  };
  const PAPER = { p: '#fff8ea', dark: '#d9cbb4', line: '#8fb4d8', red: '#d2584e' };
  def('origami', 88, 11, PAPER, (q) => paperBeast(q, 'bear'));
  ['crane', 'hedgehog', 'giraffe'].forEach((f) => def('origami_' + f, 88, 11, PAPER, (q) => paperBeast(q, f)));
  def('blot', 68, 10, { ink: ['#28305e', { shine: 1 }], dark: '#171c40', lite: '#4a58a0', eye: ['#ffffff', { glow: 1 }] }, (q) => {
    const { k, t } = q,
      w = 1 + sin(t * TAU) * 0.07 - k.wind * 0.12 + k.hit * 0.2;
    q.stand(0, { bob: 0, lean: 0.8, tip: 0 });
    q.E('dark', 0, 2, 0, [16 * w * (1 + k.fall * 0.5), 2.6, 13 * w * (1 + k.fall * 0.5)]);
    q.E('ink', 0, 11 * (1 - k.fall * 0.8), 0, [12 * w, 12 * (2 - w) * (1 - k.fall * 0.7), 11 * w]);
    q.L('ink', [0, 20 * (1 - k.fall), 0], [2 + k.s * 2, 29 * (1 - k.fall), -3], 5, 0.8);
    q.ring(5, (an, i) => q.E('ink', sin(an) * 15 * w, 2.4 + ((t * 5 + i) % 1) * 2, cos(an) * 12 * w, [3.4, 2.6, 3.4]));
    q.E('lite', -5, 17 * (1 - k.fall), 6, [2.4, 2.8, 1.6]);
    q.eyes(4, 12 * (1 - k.fall * 0.8), 10.4 * w, { L: ['eee', 'eee', '.ee'], R: ['eee', 'eee', 'ee.'] });
  });

  /* ---------- chapter 4: the library ---------- */
  def('shush', 80, 9, { dress: '#4f7a6c', dark: '#33524a', skin: '#e8d9c4', hair: '#b9b4c8', spec: ['#f0cb6a', { shine: 1 }], in: INK, eye: ['#5a3a5c', { flat: 1 }], hot: ['#ffffff', { flat: 1 }] }, (q) => {
    const { k } = q;
    q.stand(4, { bob: 1.4, tip: 60 });
    for (let i = 0; i < 5; i++) q.E(i > 3 ? 'dark' : 'dress', 0, 20 - i * 4.4, 0, [6.4 + i * 1.6, 4, 5.4 + i * 1.3]);
    q.E('dress', 0, 26, 0, [6.8, 6, 5]);
    q.E('skin', 0, 38, 0, [7, 7.6, 6.6]);
    q.E('hair', 0, 41, -1.6, [7.8, 6.6, 6.8]);
    q.E('hair', 0, 48, -2, [4, 3.6, 4]);
    for (const g of [-1, 1]) q.stamp(g * 3, 38, 6.6, ['sss', 'seS', 'sss'].map((r) => r.toLowerCase()), { s: 'spec', e: 'eye' }, [g * 0.2, 0, 1]);
    // one long finger, always in front of the lips
    q.L('dress', [7, 28, 2], [10, 23, 8], 2.8, 2.4);
    q.L('skin', [10, 23, 8], [1, 32 + k.wind * 3, 9 + k.hit * 6], 2.2, 1.7);
    q.L('skin', [1, 32, 9 + k.hit * 6], [0.4, 37, 9.4 + k.hit * 6], 1.1, 0.9);
    q.arm('dress', -1, 7, 28, 7, 2.6, { hand: 'skin' });
    q.stamp(0, 33.6, 6.8, ['ii'], { i: 'in' });
  });
  def('pager', 80, 9, { cov: '#8c3f4c', dark: '#5e2836', page: '#fff6e0', ink: '#a89a88', skin: '#d8c4dc', in: INK }, (q) => {
    const { k, t } = q,
      fl = (t * 3) % 1;
    q.stand(16, { bob: 3, drop: 12, tip: 50 });
    // an open book for a body, with a thin somebody inside it
    for (const g of [-1, 1]) {
      const R = RY(-g * 24);
      q.B('cov', g * 9, 14, -2.4, [9.4, 13, 1], R);
      q.B('page', g * 8.4, 14, -0.8, [8.6, 12, 1.2], R);
      for (let i = 0; i < 4; i++) q.B('ink', g * 9, 20 - i * 4, 0.8, [5.4, 0.6, 0.6], R);
      q.arm('skin', g, 14, 14, 7, 1.7, { out: 40, wind: 70, z: 2 });
    }
    q.B('page', cos(fl * PI) * 8, 14, 3 + sin(fl * PI) * 5, [7, 11, 0.5], RY(-cos(fl * PI) * 60));
    q.L('skin', [0, 24, 0], [0, 30, 1], 2.4);
    q.E('skin', 0, 34, 1, [6, 6, 5.4]);
    q.E('dark', 0, 38, 0, [6.6, 3.4, 6]);
    q.B('dark', 0, 41, 0, [8, 0.8, 8], RZ(8));
    for (const g of [-1, 1]) q.L('skin', [g * 3, 2, 0], [g * 3.4 + k.s, -9, -2], 1.6, 1);
    q.eyes(2.6, 34, 6);
  });
  def('overdue', 88, 10, { a: '#7a4f8c', b: '#4f7a9c', c: '#c98f3f', d: '#8c3f4c', page: '#f4e8cc', dark: '#33283c', red: ['#ff5a48', { glow: 1 }] }, (q) => {
    const { k } = q,
      w = (i) => sin(q.t * TAU + i * 0.8) * 1.4;
    q.stand(6, { bob: 1.4, tip: 26 });
    q.feet('dark', 7, 3.4, 2);
    // a tower of books nobody brought back
    ['a', 'c', 'b', 'd', 'a'].forEach((c, i) => {
      const s = 14 - i * 0.7;
      q.B(c, w(i), 4 + i * 7, 0, [s, 1, 10]);
      q.B('page', w(i) + 1, 7 + i * 7, -0.4, [s - 1.4, 2.2, 9.2]);
      q.B(c, w(i), 10 + i * 7, 0, [s, 1, 10]);
      q.B(c, w(i) - s, 7 + i * 7, 0, [1, 3.8, 10]);
    });
    q.B('page', w(3), 27, 10.4, [7, 5, 0.6], RZ(-6));
    q.stamp(w(3), 27, 11.4, ['r.r.rr', 'r.r..r', 'rrr.r.'], { r: 'red' });
    for (const g of [-1, 1]) q.arm('dark', g, 13, 24, 9, 2.6, { out: 24, hand: 'page' });
    q.eyes(4.6, 35, 10.6, { L: ['ee..', 'eeee', '.ehe'], R: ['..ee', 'eeee', 'ehe.'] });
  });

  /* ---------- chapter 5: snow ---------- */
  def('snowman', 96, 10, { snow: ['#eef5fc', { shine: 1 }], dark: '#a9bcd6', carrot: '#f08a3c', stick: '#6a4a36', scarf: '#c4485a', coal: INK, eye: ['#2a2440', { flat: 1 }], hot: ['#2a2440', { flat: 1 }] }, (q) => {
    const { k } = q,
      m = 1 - k.fall * 0.5;
    q.stand(0, { bob: 1, tip: 6, turn: 9 });
    q.E('dark', 0, 4, 0, [20 + k.fall * 6, 5, 18 + k.fall * 6]);
    q.E('snow', 0, 14 * m, 0, [19, 14 * m, 17.5]);
    q.E('snow', 0, 32 * m, 0, [14, 11 * m, 13]);
    q.E('scarf', 0, 41 * m, 0, [9.6, 2.8, 9.2]);
    q.L('scarf', [5, 40 * m, 8], [8, 29 * m, 12], 2.6, 2.2);
    q.E('snow', 0, 49 * m, 0, [10.4, 9.6 * m, 9.8]);
    q.L('carrot', [0, 48 * m, 9], [0, 47 * m, 19], 2, 0.5);
    for (const g of [-1, 1]) {
      const A = [g * 13, 35 * m, 0],
        B = [g * 23, (36 + k.wind * 16 - k.hit * 8) * m, 5 + k.hit * 10];
      q.L('stick', A, B, 1.5, 1.2);
      q.L('stick', B, [B[0] + g * 3, B[1] + 5, B[2] + 1], 1, 0.6);
      q.L('stick', B, [B[0] + g * 4, B[1], B[2] + 3], 1, 0.6);
    }
    for (let i = 0; i < 3; i++) q.E('coal', 0, (36 - i * 5) * m, 13 + (i > 1), [1.4, 1.4, 1]);
    q.eyes(3.6, 51.5 * m, 9.4, { L: ['ee.', '.ee', '.ee'], R: ['.ee', 'ee.', 'ee.'] });
    q.stamp(0, 43.6 * m, 9.6, ['e...e', '.eee.'], { e: 'eye' });
  });
  def('icicle', 64, 9, { ice: ['#bfe6f8', { shine: 1 }], dark: '#6fa4cc', lite: '#f0fbff', eye: ['#2f6fd0', { glow: 1 }] }, (q) => {
    const { k } = q;
    q.stand(4 + k.wind * 14, { bob: 1.2, tip: 80, lean: 0.2 });
    q.L('ice', [0, 26, 0], [0, 0, 0], 8.4, 0.8);
    q.L('dark', [-6, 26, -1], [-5, 11, -1], 4, 0.6);
    q.L('dark', [6, 26, 1], [6, 13, 1], 3.6, 0.6);
    q.L('ice', [1, 26, -5], [1, 15, -5], 3.4, 0.5);
    q.E('lite', 0, 27, 0, [10, 3, 8]);
    q.L('lite', [-3, 24, 7], [-2, 14, 5], 1.1, 0.5);
    q.eyes(3, 20, 7.4, TALL);
  });
  def('muffle', 84, 9, { fur: '#c4cadc', dark: '#7d86a4', scarf: '#5a6690', nose: INK, eye: ['#8fe0ff', { glow: 1 }] }, (q) => {
    const { k } = q;
    q.stand(9, { bob: 1.2, tip: 40, lean: 1.3 });
    // low, soft and long, wrapped in a scarf up to the eyes
    for (const g of [-1, 1]) for (const z of [-1, 1]) q.P.limb(q.m.dark, q.at(g * 6, 0, z * 8), [g * 6.6, 2, z * 8 + (q.walk ? g * z * k.step * 6 : 0)], 3.4, 2.8);
    q.E('fur', 0, 5, -3, [10, 8.6, 14]);
    q.ring(7, (an, i) => q.E(i % 2 ? 'fur' : 'dark', sin(an) * 9, 6 + cos(an * 2) * 3, -4 + cos(an) * 11, [4, 5, 4.6]));
    q.E('fur', 0, 13, 11, [8.4, 7.6, 7.4]);
    q.E('scarf', 0, 8.6, 11, [8.8, 4.2, 8]);
    q.L('scarf', [-7, 8, 8], [-13, 5 + k.s * 2, -4], 3, 2.2);
    q.L('scarf', [-13, 5 + k.s * 2, -4], [-15, 7 - k.s * 2, -13], 2.4, 1.6);
    for (const g of [-1, 1]) q.L('fur', [g * 5, 18, 9], [g * 8, 25 - k.wind * 4, 7], 3, 1.2);
    let p = [0, 8, -15];
    for (let i = 0; i < 4; i++) { const e = [k.s * i, 9 + i * 2.6, -18 - i * 3]; q.L('fur', p, e, 3.6 - i * 0.4); p = e; }
    q.eyes(3.4, 14.6, 17.6, { L: ['eee', '.ee'], R: ['eee', 'ee.'] });
  });

  /* ---------- chapter 6: glass ---------- */
  def('copy', 80, 9, { gl: ['#bcd2ee', { shine: 1 }], dark: '#7388b8', lite: '#f4faff', hair: '#e8a8c8', eye: ['#7a4fd0', { glow: 1 }] }, (q) => {
    const { k } = q;
    q.stand(13, { bob: 1.4, tip: 60, drop: 9 });
    q.feet('dark', 4, 2.8, 2, { thick: 2.6 });
    q.E('gl', 0, 5, 0, [7.4, 6, 5.4]);
    q.E('gl', 0, 12, 0, [8.4, 7, 5.8]);
    q.B('lite', 3, 12, 5.6, [1, 5, 0.6], RZ(24));
    q.E('gl', 0, 25, 0, [8, 8, 7.4]);
    // the hair is always wrong
    for (let i = 0; i < 6; i++) q.L('hair', [-6 + i * 2.4, 31, 0], [-10 + i * 4 + (i % 2) * 3, 38 + (i % 3) * 3, (i % 2) * 5 - 3], 2.4, 1);
    q.L('hair', [6, 29, 4], [10, 20, 6], 2, 1);
    for (const g of [-1, 1]) q.arm('gl', g, 8.4, 15, 7, 2.5, { hand: 'lite' });
    q.eyes(3, 25.6, 7.4);
  });
  def('shard', 60, 9, { gl: ['#9cc4e8', { shine: 1 }], dark: '#51709e', lite: '#f4fbff', eye: ['#ff7ab0', { glow: 1 }] }, (q) => {
    const { k, t } = q;
    q.stand(10, { bob: 4, drop: 8, tip: 40 });
    q.L('gl', [0, 4, 0], [0, 18, 0], 6, 0.6);
    q.L('dark', [0, 4, 0], [0, -6, 0], 6, 0.6);
    q.ring(4, (an, i) => {
      const w = an + t * TAU * (i % 2 ? 1 : 0.5) * 0,
        r = 10 + k.hit * 4 - k.wind * 3 + sin(t * TAU + i) * 1;
      q.L(i % 2 ? 'gl' : 'lite', [sin(w + 0.7) * r, 7, cos(w + 0.7) * r], [sin(w + 0.7) * r * 1.2, 13, cos(w + 0.7) * r * 1.2], 2, 0.5);
      q.L('dark', [sin(w + 0.7) * r, 7, cos(w + 0.7) * r], [sin(w + 0.7) * r * 0.9, 1, cos(w + 0.7) * r * 0.9], 2, 0.4);
    });
    q.eyes(2.2, 7, 6, DOT);
  });
  def('backward', 84, 9, { suit: '#7a5a8c', dark: '#4c3860', shirt: '#f4e8d8', skin: '#d8b89c', hair: '#3c2c44', hat: '#4c3860', band: '#e0a83f' }, (q) => {
    const { k } = q;
    q.stand(14, { bob: 1.6, tip: -50, drop: 10, lean: -1 });
    // everything is on the wrong way round: the buttons, the tie and the feet are at the back
    for (const g of [-1, 1]) q.P.limb(q.m.dark, q.at(g * 4, 2, 0), [g * 4, 2.6 + (q.walk ? max(0, -g * k.c) * 3 : 0), q.walk ? -g * k.step * 5 : 0], 3), q.P.ell(q.m.hair, [g * 4.2, 1.8, (q.walk ? -g * k.step * 5 : 0) - 2.6], [2.8, 1.8, 4]);
    q.E('suit', 0, 9, 0, [8.6, 9.6, 6.2]);
    q.E('shirt', 0, 13, -4, [4, 6, 3]);
    q.L('band', [0, 17, -7], [0, 8, -7.4], 1.4, 2);
    q.E('hair', 0, 26, 1.4, [7.6, 8, 7]);
    q.E('skin', 0, 25, -2.6, [6.6, 7, 5.4]);
    q.E('hat', 0, 32, 0, [10.4, 1.4, 10]);
    q.E('hat', 0, 37, 0, [6.6, 6.6, 6.4]);
    q.E('band', 0, 33.8, 0, [7, 1.4, 6.8]);
    for (const g of [-1, 1]) q.arm('suit', g, 9, 15, 7, 2.6, { hand: 'skin', fwd: -14, bend: -20 });
    q.eyes(2.8, 26, 8.4);
  });

  /* ---------- chapter 7: the sky ---------- */
  def('star', 76, 9, { st: ['#ffd95a', { glow: 1 }], dark: '#c98a2f', core: ['#fffbe0', { glow: 1 }], in: INK, eye: ['#5a2f4c', { flat: 1 }], hot: ['#ffffff', { flat: 1 }] }, (q) => {
    const { k, t } = q;
    q.stand(18, { bob: 3, drop: 12, tip: 50 });
    const tw = sin(t * TAU) * 6 + k.hit * 30;
    for (let i = 0; i < 5; i++) {
      const an = (i * 72 + tw) * D,
        r = 18 + k.wind * 4;
      q.L('st', [sin(an) * 4, cos(an) * 4 + 4, 0], [sin(an) * r, cos(an) * r + 4, 0], 6.6, 1.4);
    }
    q.E('core', 0, 4, 1.6, [6.6, 6.6, 5]);
    q.eyes(3.2, 6, 6.4, { L: ['.e', 'ee', 'ee'], R: ['e.', 'ee', 'ee'] });
    q.stamp(0, 0.8, 6.8, ['i..i', '.ii.'], { i: 'in' });
  });
  def('hopper', 76, 9, { cl: ['#ffffff', {}], sh: '#b4c4e4', leg: '#7a90c4', cheek: '#f7a4b4', eye: ['#2a2440', { flat: 1 }], hot: ['#ffffff', { flat: 1 }] }, (q) => {
    const { k } = q,
      j = q.walk ? abs(sin(q.t * PI)) : k.up;
    q.stand(11 + j * 8 + k.wind * 6, { bob: 0, drop: 9, tip: 0 });
    for (const g of [-1, 1]) {
      q.P.limb(q.m.leg, q.at(g * 6, 2, 0), [g * 9, 6 + j * 6, 4], 2.6);
      q.P.limb(q.m.leg, [g * 9, 6 + j * 6, 4], [g * 7, 1.8 + j * 7, -1], 2.2);
      q.P.ell(q.m.leg, [g * 7, 1.6 + j * 7, 2], [2.8, 1.6, 5]);
    }
    q.E('sh', 0, 3, 0, [15, 5, 11]);
    q.E('cl', 0, 8, 0, [12, 8.6, 10]);
    q.E('cl', -10, 6, 0, [7, 6, 7]);
    q.E('cl', 10, 7, -1, [7.4, 6.6, 7]);
    q.E('cl', 3, 14, -2, [8, 7, 7]);
    for (const g of [-1, 1]) q.E('cheek', g * 7, 6, 8.6, [2, 1.4, 1]);
    q.eyes(4, 9.6, 9.6, { L: ['ee', 'ee', 'ee'], R: ['ee', 'ee', 'ee'] });
    q.stamp(0, 5.6, 10, ['.ee.', 'eeee', '.ee.'], { e: 'eye' });
  });
  def('yawner', 88, 10, { pj: '#8c9cd8', st: '#c8d4f4', dark: '#5a68a4', skin: '#d8c4d4', cap: '#5a68a4', pom: '#ffffff', in: '#5c2440', tongue: '#e88a9c', eye: ['#4a3a60', { flat: 1 }] }, (q) => {
    const { k } = q,
      yawn = max(k.wind, k.hit * 0.8, q.walk ? 0 : max(0, k.s) * 0.5);
    q.stand(6, { bob: 1, tip: 50, turn: 8 });
    q.feet('st', 6, 3.4, 2);
    q.E('pj', 0, 12, 0, [13, 12, 11]);
    for (let i = 0; i < 4; i++) q.E('st', 0, 5 + i * 5, 0.4, [13 - abs(i - 1.4) * 1.4, 0.9, 11.4 - abs(i - 1.4) * 1.2]);
    q.E('skin', 0, 30, 0, [11.4, 11, 10]);
    q.E('in', 0, 26 - yawn, 8.4, [3 + yawn * 3.4, 1.4 + yawn * 6, 2.6]);
    if (yawn > 0.4) q.E('tongue', 0, 22.6 - yawn * 1.6, 9.6, [3.4, 1.6, 1.6]);
    q.E('cap', 0, 38, -1, [10.4, 5.4, 9.6]);
    q.L('cap', [0, 42, -2], [10, 40 + k.s, -6], 6, 3);
    q.L('cap', [10, 40 + k.s, -6], [16, 30, -6], 3, 1.6);
    q.E('pom', 16, 28, -6, [3, 3, 3]);
    for (const g of [-1, 1]) q.arm('pj', g, 12, 20, 8, 3.4, { hand: 'skin', wind: 130, out: 20 });
    for (const g of [-1, 1]) q.stamp(g * 4.6, 33, 9.4, ['eeee', '.ee.'], { e: 'eye' });
  });

  /* ---------- chapter 8: the carnival ---------- */
  def('balloon', 84, 8, { bl: ['#e8485c', { shine: 1 }], dark: '#a02c48', str: '#f4e8d0', lite: '#ffc4cc', in: INK }, (q) => {
    const { k, t } = q,
      z = q.a === 'down' ? 1 - k.fall * 0.85 : 1;
    q.stand(30, { bob: 5, drop: 24, tip: 40 });
    q.E('bl', 0, 14 * z, 0, [13 * z, 15.4 * z, 13 * z]);
    q.L('dark', [0, 0, 0], [0, -3, 0], 1.6, 3);
    q.E('lite', -5 * z, 21 * z, 8 * z, [2.4 * z, 3.8 * z, 2 * z]);
    let p = [0, -3, 0];
    for (let i = 0; i < 6; i++) { const e = [sin(t * TAU + i) * 2.4, -7 - i * 3.6, k.hit * i * 2]; q.L('str', p, e, 0.8); p = e; }
    q.eyes(4.6, 16 * z, 12 * z);
    q.stamp(0, 9 * z, 12.6 * z, ['i.....i', '.i.i.i.', '..i.i..'], { i: 'in' });
  });
  def('jack', 92, 10, { a: '#c4485a', b: '#f0c04a', dark: '#6c2a40', spr: ['#b8c0d0', { shine: 1 }], face: '#fff0e0', hat: '#6a4fb4', hat2: '#4fb49c', nose: '#ff5a48' }, (q) => {
    const { k, t } = q,
      out = q.a === 'atk' ? max(k.hit, 0) : q.a === 'hurt' ? 0.4 : q.a === 'down' ? 0.8 - k.fall * 0.4 : 0.06 + k.up * 0.1;
    q.stand(1, { bob: q.walk ? 3 : 0, tip: 0, lean: 0.4, roll: 0 });
    q.B('a', 0, 10, 0, [12, 10, 12]);
    for (const g of [-1, 1]) {
      q.B('b', g * 11.4, 10, 0, [1.2, 10.4, 12.4]);
      q.B('b', 0, 10 + g * 9.6, 0, [12.4, 1.2, 12.4]);
    }
    q.stamp(0, 10, 12.8, ['.b.b.', 'bbbbb', '.bbb.', '..b..'], { b: 'b' });
    q.L('spr', [12, 11, 0], [17, 11, 0], 1.2);
    q.L('spr', [17, 11, 0], [17, 11 + cos(t * TAU) * 5, sin(t * TAU) * 5], 1.2);
    // the lid, and the somebody on a spring
    q.B('a', 0, 20 + out * 10, -11 - out * 3, [12, 1.6, 12], RX(-out * 95));
    const top = 20 + out * 26;
    if (out > 0.3) for (let i = 0; i < 12; i++) q.E('spr', sin(i * 1.6) * 4, 18 + (i / 12) * (top - 18), cos(i * 1.6) * 4 + (i / 12) * out * 5, [1.6, 1.2, 1.6]);
    const z = out * 5;
    if (out < 0.3) return q.eyes(4, 18, 12.6, DOT);
    q.E('face', 0, top + 5, z, [8, 7.6, 7]);
    q.E('nose', 0, top + 4, z + 7.6, [2, 2, 2]);
    for (const g of [-1, 1]) {
      q.L(g < 0 ? 'hat' : 'hat2', [g * 4, top + 11, z], [g * 13, top + 13, z], 5, 1.6);
      q.E('b', g * 14, top + 11, z, [2, 2, 2]);
      q.L('hat', [g * 6, top - 1, z], [g * 15, top + 6 * k.hit, z + 7], 2.4, 1.8);
      q.E('face', g * 16, top + 7 * k.hit, z + 8, [2.6, 2.6, 2.6]);
    }
    q.eyes(3.2, top + 7, z + 6.8);
  });
  def('floss', 80, 10, { a: ['#ff9ccc', {}], b: '#f77ab4', c: '#a4d4ff', stick: '#f4ecdc', eye: ['#5c2450', { flat: 1 }] }, (q) => {
    const { k, t } = q;
    q.stand(8, { bob: 2, drop: 5, tip: 50 });
    q.L('stick', [0, -7, 0], [0, 6, 0], 1.6, 1.8);
    [[0, 10, 0, 11], [-8, 14, 2, 8], [8, 15, 0, 8], [0, 22, -1, 10], [-4, 29, 0, 7], [4, 31, -1, 5], [0, 14, 7, 7]].forEach(([x, u, z, r], i) => {
      const g = r * (1 + sin(t * TAU + i * 1.3) * 0.05);
      q.E(i % 3 === 2 ? 'b' : i === 4 ? 'c' : 'a', x, u, z, [g, g * 0.86, g]);
    });
    for (const g of [-1, 1]) q.L('b', [g * 10, 14, 4], [g * (17 - k.hit * 4), 12 + k.wind * 10, 9 + k.hit * 9], 4, 2.6);
    q.eyes(3.8, 19, 9.6, DOT);
    q.stamp(0, 14.6, 13.6, ['e..e', '.ee.'], { e: 'eye' });
  });

  /* ---------- chapter 9: home ---------- */
  def('knock', 88, 9, { wood: '#9c5a3c', dark: '#6a3828', frame: '#e8d4b0', knob: ['#f0c65a', { shine: 1 }], in: INK, tooth: '#fff6e0' }, (q) => {
    const { k } = q,
      open = q.a === 'atk' ? k.wind * 60 + k.hit * 8 : k.up * 6;
    q.stand(4, { bob: 0.8, turn: 7, tip: 60 });
    q.feet('dark', 8, 3, 1);
    q.B('in', 0, 22, -2, [11, 21, 1.2]);
    for (const g of [-1, 1]) q.B('frame', g * 12.4, 22, 0, [2.2, 22, 3.2]);
    q.B('frame', 0, 45, 0, [14.6, 2.2, 3.4]);
    // the door itself swings open on its left side to bite
    const R = RY(-open),
      hg = (x, u, z) => add([-10.4, 0, 1], ap(R, [x, u, z]));
    q.B('wood', ...hg(10.4, 21, 0), [10.4, 20.4, 1.6], R);
    for (const u of [12, 30]) q.B('dark', ...hg(10.4, u, 1.4), [7, 6.4, 0.8], R);
    q.E('knob', ...hg(18, 21, 3), [1.8, 1.8, 1.8]);
    if (open > 14) for (let i = 0; i < 7; i++) q.L('tooth', hg(20.8, 5 + i * 5, 0), hg(24, 6 + i * 5, 0), 1.3, 0.4);
    for (const g of [-1, 1]) q.P.stamp(q.at(...hg(10.4 + g * 4, 31, 2.8)), ap(mul(q.R, R), [0, 0, 1]), g < 0 ? ['ee.', 'ehe'] : ['.ee', 'ehe'], { e: q.m.eye, h: q.m.hot }, 4);
    q.L('knob', hg(10.4, 25, 2.6), hg(10.4, 21, 4), 1, 1.8);
  });
  def('neighbor', 88, 9, { cardi: '#d99a5a', dark: '#8c5a3c', skin: '#e8c4a4', hair: '#c8b4a0', cake: '#fff0dc', pink: '#f28aa4', plate: '#c4d4e4', eye: ['#3a2440', { flat: 1 }], in: '#8c2f44' }, (q) => {
    const { k } = q;
    q.stand(12, { bob: 1.6, tip: 40, drop: 8, lean: 0.6 });
    q.feet('dark', 5, 3, 2);
    q.E('cardi', 0, 8, 0, [11, 10, 9]);
    q.E('cardi', 0, 17, 0, [9.4, 7, 7]);
    q.E('skin', 0, 29, 0, [8.6, 8.4, 7.8]);
    q.E('hair', 0, 33, -2, [9.2, 6.6, 7.6]);
    q.ring(7, (an) => q.E('hair', sin(an) * 7, 36, cos(an) * 5 - 1, [3, 3, 3]));
    // a smile that is one size too big, and a cake
    q.stamp(0, 25.6, 8.2, ['i.....i', 'iiiiiii', '.iiiii.'], { i: 'in' });
    q.eyes(3.2, 30.6, 7.8, TALL);
    const u = 14 + k.wind * 8,
      z = 13 + k.hit * 7;
    for (const g of [-1, 1]) q.L('cardi', [g * 9, 20, 2], [g * 10, 13, 8], 3, 2.8), q.L('cardi', [g * 10, 13, 8], [g * 5, u - 1, z], 2.6, 2.2), q.E('skin', g * 5, u - 1, z, [2.4, 2.4, 2.4]);
    q.E('plate', 0, u, z, [8, 1, 7]);
    q.E('cake', 0, u + 3, z, [6, 3.4, 5.4]);
    q.E('pink', 0, u + 6, z, [6.2, 1.6, 5.6]);
    q.E('in', 0, u + 8.6, z, [1.6, 1.6, 1.6]);
  });
  def('cat', 72, 9, { fur: ['#fff6e8', {}], ear: '#f28a7c', gold: ['#f0c04a', { shine: 1 }], red: '#d2483f', dark: '#c8b49c', eye: ['#2a2032', { flat: 1 }] }, (q) => {
    const { k, t } = q,
      wave = q.a === 'atk' ? k.wind * 50 - k.hit * 50 : sin(t * TAU) * 28;
    q.stand(0, { bob: q.walk ? 3 : 0.6, tip: 0, roll: 70, lean: 0.4 });
    q.E('fur', 0, 11, 0, [11.4, 11.6, 9.8]);
    q.E('gold', 0, 9, 8, [5.4, 6, 3]);
    q.E('red', 0, 20, 0.6, [9, 1.8, 7.8]);
    q.E('gold', 0, 18.6, 9, [2, 2, 1.6]);
    q.E('fur', 0, 28, 0.6, [11, 9, 9]);
    for (const g of [-1, 1]) {
      q.L('fur', [g * 7, 33, 0], [g * 9, 41, 0], 3.4, 0.8);
      q.L('ear', [g * 7, 34, 2.6], [g * 8.6, 38.6, 1.6], 1.6, 0.6);
      q.E('fur', g * 6, 2.4, 6, [4, 2.8, 5]);
    }
    q.L('fur', [-10, 15, 4], [-8, 9, 9], 3, 2.8);
    const R = RX(-150 + wave),
      h = add([11, 17, 2], ap(R, [2, -13, 0]));
    q.L('fur', [11, 17, 2], h, 3.2, 3.4);
    q.E('fur', ...h, [3.8, 3.8, 3.8]);
    for (const g of [-1, 1]) q.stamp(g * 4.4, 29, 9.4, ['.e.', 'e.e'], { e: 'eye' });
    q.stamp(0, 25.4, 9.8, ['.rr.', 'e..e', '.ee.'], { e: 'eye', r: 'red' });
  });

  /* ---------- chapter 10 ---------- */
  def('eater', 80, 9, { skin: '#3c3458', dark: '#241e3a', belly: ['#ffb84a', { glow: 1 }], core: ['#fff2b8', { glow: 1 }], tooth: '#fff6e0', in: INK, eye: ['#ffe07a', { glow: 1 }] }, (q) => {
    const { k } = q,
      op = 0.2 + k.wind * 0.9 + k.up * 0.1;
    q.stand(9, { bob: 2.4, tip: 60, drop: 6, lean: 1.2 });
    q.feet('dark', 5, 2.6, 6, { stride: 7 });
    q.E('skin', 0, 6, -1, [10.4, 9, 9]);
    q.E('belly', 0, 5, 6.4, [6.6, 6.2, 3.4]);
    q.E('core', 0, 4.6, 8.6, [3.4, 3.6, 1.6]);
    const H = [0, 18, 3];
    q.E('skin', H[0], H[1] + op * 4, H[2] - 1, [10, 6, 8.6], RX(-op * 26));
    q.E('dark', H[0], H[1] - 3 - op * 3, H[2], [9, 4, 8], RX(op * 18));
    q.E('in', 0, H[1], H[2] + 2, [7.6, 2 + op * 4, 6.4]);
    for (let i = -3; i <= 3; i++) q.L('tooth', [i * 2.4, H[1] + 1 + op * 4, H[2] + 8 - abs(i)], [i * 2.4, H[1] - 1.4 + op * 3, H[2] + 8.4 - abs(i)], 1.1, 0.3);
    for (const g of [-1, 1]) q.L('skin', [g * 7, 22 + op * 4, 0], [g * 12, 31, -4], 2.8, 0.7), q.arm('skin', g, 9, 9, 6, 2, { fwd: 34, hand: 'dark' });
    q.eyes(4.4, 23 + op * 5, 8.6);
  });
  def('creak', 96, 10, { wood: '#7a5438', dark: '#4c3324', lite: '#a8794c', nail: ['#b8c0cc', { shine: 1 }], in: '#120c18' }, (q) => {
    const { k } = q;
    q.stand(4, { bob: 0.8, tip: 12, drop: 3 });
    // a flight of steps with something long-armed underneath
    for (let i = 0; i < 4; i++) {
      q.B(i % 2 ? 'wood' : 'lite', 0, 5 + i * 7, 7 - i * 6, [15, 1.4, 4.4], RZ(sin(q.t * TAU + i) * 1.6));
      q.B('dark', 0, 1.6 + i * 7, 3.6 - i * 6, [14, 3, 0.8]);
      for (const g of [-1, 1]) q.E('nail', g * 11, 6.6 + i * 7, 9 - i * 6, [0.9, 0.6, 0.9]);
    }
    q.B('in', 0, 9, -5, [12, 9, 6]);
    for (const g of [-1, 1]) {
      const h = q.arm('dark', g, 15, 14, 11, 2.6, { fwd: 50, bend: 40, wind: 90, out: 24, sway: 1.4 });
      for (let i = -1; i < 2; i++) q.P.limb(q.m.lite, h.H, add(h.H, ap(h.F, [i * 2.6, -6, 1])), 1.2, 0.5);
      q.L('wood', [g * 14, 26, -10], [g * 14, 41, -13], 1.8);
    }
    q.L('lite', [-15, 41, -13], [15, 41, -13], 1.8);
    q.eyes(5, 8.6, 4.6, { L: ['eee', '.ehe'], R: ['.eee', 'ehe.'] });
  });
  def('stranger', 96, 10, { cloak: '#5c6a80', dark: '#363f54', skin: '#c8a890', pack: '#8a6444', roll: '#a84c4c', rope: '#d8c08c', st: ['#b8c0cc', { shine: 1 }], lamp: ['#8fa8c8', { glow: 1 }], in: '#10101c' }, (q) => {
    const { k } = q;
    q.stand(17, { bob: 1.4, tip: 46, drop: 12 });
    q.feet('dark', 5, 3.2, 2, { thick: 3 });
    for (let i = 0; i < 4; i++) q.E(i === 3 ? 'dark' : 'cloak', 0, 18 - i * 6, -1 - i * 0.6, [9.4 + i * 1.2, 5.4, 7 + i * 0.8]);
    q.E('pack', 0, 16, -9, [8.6, 10, 5.4]);
    q.L('roll', [-9, 27, -9], [9, 27, -9], 3.4);
    q.L('rope', [7, 22, 5], [-7, 6, 8], 1.2);
    q.E('cloak', 0, 31, -0.6, [8.8, 8.6, 8.2], null, (v) => v[2] > 0.55);
    q.E('in', 0, 30.6, 0.6, [7.2, 7, 6.8]);
    q.E('skin', 0, 26.4, 5, [3.4, 1.8, 2]);
    const a = q.arm('cloak', 1, 9.6, 21, 9, 3, { hand: 'skin', wind: 110 }),
      W = mul(a.F, RX(80)),
      up = (u) => add(a.H, ap(W, [0, u, 0]));
    q.P.limb(q.m.pack, up(-6), up(18), 1.4);
    q.P.limb(q.m.st, add(up(17), ap(W, [0, 0, -6])), add(up(17), ap(W, [0, 0, 7])), 1.8, 0.7);
    const b = q.arm('cloak', -1, 9.6, 21, 8, 3, { hand: 'skin' });
    q.P.ell(q.m.lamp, add(b.H, [0, -5, 1]), [2.6, 3.2, 2.6]);
    q.eyes(2.8, 31, 7, DOT);
  });

  /* ==================== bosses ==================== */
  def('cook', 144, 14, { coat: '#f4ecdf', dark: '#b8a998', in: '#16101c', st: ['#b4bcc8', { shine: 1 }], hat: '#ffffff', band: '#c4485a', glove: '#8c4a3c', soup: ['#ff9c3c', { glow: 1 }] }, (q) => {
    const { k, t } = q;
    q.stand(8, { bob: 1.6, tip: 22, drop: 14 });
    q.feet('glove', 11, 6, 4, { leg: 'dark' });
    // a huge white coat with an empty hole where the belly should be
    q.E('dark', 0, 14, 0, [25, 15, 20]);
    q.E('coat', 0, 26, 0, [26, 21, 20], null, (v) => v[2] > 0.72 && abs(v[0]) < 0.5 && abs(v[1]) < 0.62);
    q.E('in', 0, 26, 4, [14, 14, 13.4]);
    q.E('soup', 0, 18, 10, [8, 1.6 + sin(t * TAU), 5]);
    q.E('coat', 0, 48, -1, [19, 9, 14]);
    for (const g of [-1, 1]) q.E('band', g * 6, 45, 12.6, [1.6, 1.6, 1.2]), q.E('band', g * 6, 51, 11, [1.6, 1.6, 1.2]);
    q.E('band', 0, 56, 0, [11, 2.6, 10]);
    q.E('in', 0, 63, 1, [9.4, 8, 8.8]);
    q.E('hat', 0, 70, -0.6, [11, 3.4, 10.6]);
    q.E('hat', 0, 74, -0.6, [10, 5, 9.6]);
    [[-7, 82, 0, 8], [7, 83, -1, 8.4], [0, 85, 3, 8.4], [0, 86, -5, 8]].forEach(([x, u, z, r], i) => q.E('hat', x, u + sin(t * TAU + i) * 0.7, z, [r, r * 0.86, r]));
    const a = q.arm('coat', -1, 22, 48, 14, 6.4, { hand: 'glove', wind: 120, hit: 40, fwd: 24 }),
      W = mul(a.F, RX(74)),
      up = (u, z = 0) => add(a.H, ap(W, [0, u, z]));
    q.P.limb(q.m.st, up(-14), up(34), 2);
    q.P.ell(q.m.st, up(40, 3), [10, 6, 9], W);
    q.P.ell(q.m.in, up(43, 5), [7.4, 3.6, 6.6], W);
    q.arm('coat', 1, 22, 48, 13, 6.4, { hand: 'glove', fwd: 30 });
    q.eyes(4, 63.6, 9.6, { L: ['ee...', 'eeee.', '.ehee'], R: ['...ee', '.eeee', 'eehe.'] });
  });
  def('hedge', 152, 12, { lf: '#4c8c54', lf2: '#66a85e', dark: '#264c38', wood: '#5c4030', letter: '#fff4dc', seal: '#d2483f', rose: '#f28aa4', in: '#0e1a18' }, (q) => {
    const { k, t } = q;
    q.stand(0, { bob: 0, tip: 0, lean: 0.5 });
    const h = 1 - k.fall * 0.55;
    q.B('dark', 0, 26 * h, -2, [27, 26 * h, 14]);
    for (let j = 0; j < 5; j++) for (let i = -3; i <= 3; i++) {
      const w = sin(t * TAU + i * 1.7 + j) * 0.8;
      if (abs(i) < 2 && j === 2) continue;
      q.E((i + j) % 2 ? 'lf' : 'lf2', i * 8.6 + w, (6 + j * 11) * h, 8 - (j % 2) * 2 + w, [6.6, 6.4, 6]);
      if (abs(i) === 3 || j === 4) q.E('lf', i * 9, (8 + j * 11) * h, -10, [6.4, 6.4, 6]);
    }
    // battlements, like a castle that grew
    for (const i of [-2, 0, 2]) q.B('lf2', i * 11, 59 * h, 0, [5.4, 5, 8]);
    q.E('in', 0, 29 * h, 10, [13, 7.4 + k.wind * 4, 5]);
    q.eyes(6.4, 31 * h, 15, { L: ['ee...', 'eehe.', '.eeee'], R: ['...ee', '.ehee', 'eeee.'], r: 6 });
    [[-18, 44, 0], [15, 17, 1], [20, 46, 2], [-14, 13, 3]].forEach(([x, u, i]) => {
      q.B('letter', x, u * h, 14.6, [5, 3.6, 0.7], RZ(i * 23 - 30));
      q.E('seal', x, u * h, 15.6, [1.3, 1.3, 0.8]);
    });
    for (const [x, u] of [[-24, 28], [9, 55], [25, 30], [-8, 7]]) q.E('rose', x, u * h, 14, [2.6, 2.6, 2]);
    for (const g of [-1, 1]) {
      let p = [g * 27, 32 * h, 4];
      for (let i = 1; i <= 6; i++) {
        const e = [g * (27 + i * 4.4 - k.hit * i * 3), (32 + sin(t * TAU + i * 0.9) * 3 + k.wind * i * 5 - i * 2) * h, 4 + i * 2 + k.hit * i * 4];
        q.L(i % 2 ? 'wood' : 'dark', p, e, 4.4 - i * 0.5, 4 - i * 0.5);
        if (i % 2) q.E('lf2', e[0], e[1] + 3, e[2], [3.4, 2.4, 2.8]);
        p = e;
      }
    }
  });
  def('worm', 152, 14, { a: '#d9b48c', b: '#b98a62', dark: '#7a5440', page: '#fff4dc', cov: '#8c3f4c', spec: ['#f0cb6a', { shine: 1 }], in: '#40182c', tooth: '#fff6e0', eye: ['#3c1c40', { flat: 1 }], hot: ['#ffffff', { flat: 1 }] }, (q) => {
    const { k, t } = q,
      f = 1 - k.fall;
    q.stand(0, { bob: 0, tip: 0, lean: 0.7 });
    // a long body that comes up out of a pile of chewed books
    [[-22, 3, 8, 14], [18, 3, 11, -20], [-10, 3, 17, 40], [24, 3, -8, 60], [-26, 3, -9, 0]].forEach(([x, u, z, r], i) => {
      q.B(i % 2 ? 'cov' : 'dark', x, u, z, [8, 2.8, 6], RY(r));
      q.B('page', x, u + 0.6, z, [7.4, 1.8, 6.6], RY(r));
    });
    const pt = (i) => {
      const s = i / 9;
      return [sin(s * 5 + t * TAU * (q.walk ? 1 : 0.5) * 0 + k.s * 0.3) * 13 * (1 - s) + k.step * s * 5, 8 + (s * s * 58 - (s > 0.85 ? (s - 0.85) * 60 : 0)) * f + sin(t * TAU + i) * 0.8, -20 + s * 30 + s * s * (k.hit * 14 - k.wind * 10)];
    };
    for (let i = 0; i < 9; i++) {
      const p = pt(i);
      q.E(i % 2 ? 'a' : 'b', ...p, [13.4 - i * 0.3, 9.6, 12]);
      q.E('dark', p[0], p[1] - 4, p[2], [12.4 - i * 0.3, 6, 11.6]);
    }
    const [x, u, z] = pt(9),
      H = [x, u + 5, z + 5];
    q.E('a', ...H, [15, 13.4, 14]);
    q.E('in', x, H[1] - 6 - k.wind * 2, H[2] + 9, [9, 3.6 + k.wind * 4.6, 6]);
    for (const g of [-1, 1]) {
      q.B('tooth', x + g * 2.2, H[1] - 3.4, H[2] + 14.4, [1.9, 3, 1]);
      q.L('dark', [x + g * 7, H[1] + 11, H[2]], [x + g * 11, H[1] + 21 + k.s, H[2] + 3], 1.6, 1);
      q.E('spec', x + g * 11, H[1] + 22 + k.s, H[2] + 3, [2.6, 2.6, 2.6]);
      q.ring(10, (an) => q.E('spec', x + g * 6 + sin(an) * 4.8, H[1] + 3 + cos(an) * 4.8, H[2] + 13.4, [1.1, 1.1, 1.1]));
      q.stamp(x + g * 6, H[1] + 3, H[2] + 13, ['.ee.', 'ehee', 'eeee', '.ee.'], { e: 'eye', h: 'hot' });
    }
    q.L('spec', [x - 1.6, H[1] + 3.6, H[2] + 14.4], [x + 1.6, H[1] + 3.6, H[2] + 14.4], 0.9);
  });
  def('hush', 148, 12, { robe: ['#dfe6f2', {}], sh: '#97a4c0', dark: '#5a6684', scarf: '#b4a4d0', face: ['#ffffff', { shine: 1 }], bell: ['#c9a04a', { shine: 1 }], in: '#232840', eye: ['#5a6684', { flat: 1 }] }, (q) => {
    const { k, t } = q;
    q.stand(6, { bob: 3, tip: 20, drop: 10, turn: 3 });
    // a tall white shape that never quite touches the snow
    for (let i = 0; i < 9; i++) q.E(i > 7 ? 'sh' : 'robe', sin(t * TAU + i * 0.6) * i * 0.24, 58 - i * 6.6, -i * 0.6, [10 + i * 1.9, 6, 9 + i * 1.6]);
    for (let i = 0; i < 6; i++) q.L('sh', [(i - 2.5) * 5, 40, 10 + (i % 2)], [(i - 2.5) * 8.6, 6, 18], 1.2, 1.8);
    q.E('scarf', 0, 62, 0, [12, 4.6, 11]);
    q.E('scarf', 0, 66.6, 1, [11, 4, 10]);
    q.L('scarf', [-9, 62, -4], [-22, 52 + k.s * 3, -12], 4, 3);
    q.L('scarf', [-22, 52 + k.s * 3, -12], [-30, 56 - k.s * 3, -18], 3, 1.4);
    q.E('robe', 0, 76, -1, [13, 13.6, 12.4]);
    q.E('face', 0, 75, 5, [9.6, 10.6, 8]);
    for (const g of [-1, 1]) {
      q.stamp(g * 4, 77.6, 13, g < 0 ? ['eeee', '.ee.'] : ['eeee', '.ee.'], { e: 'eye' });
      q.arm('robe', g, 15, 54, 14, 4.6, { hand: 'face', fwd: 26, wind: 100, out: 26 + k.wind * 30, low: 'sh' });
    }
    // no mouth. Three bells with nothing inside
    for (let i = -1; i <= 1; i++) q.E('bell', i * 7, 47 - abs(i) * -1, 12.6, [2.8, 3, 2.6]), q.E('in', i * 7, 44.6 + abs(i), 13.4, [2, 1, 1.8]);
  });
  def('statue', 152, 13, { st: ['#d4cfc4', {}], dark: '#948e98', moss: '#7fa06a', gold: ['#f0c65a', { shine: 1 }], crack: '#5c5468', eye: ['#fff2a8', { glow: 1 }] }, (q) => {
    const { k, t } = q;
    q.stand(4, { bob: 0.4, tip: 26, drop: 6, turn: 2 });
    q.B('dark', 0, 0, 0, [22, 4, 19]);
    for (let i = 0; i < 7; i++) q.E(i % 3 === 2 ? 'dark' : 'st', 0, 44 - i * 6, 0, [10 + i * 1.7, 5.6, 8.6 + i * 1.6]);
    for (let i = 0; i < 5; i++) q.L('dark', [(i - 2) * 5, 34, 11], [(i - 2) * 8, 6, 18], 1, 1.4);
    q.E('st', 0, 50, 0, [12.6, 8.6, 9]);
    q.E('gold', 0, 43, 1, [11, 2.2, 9.4]);
    q.L('st', [0, 56, 0], [0, 62, 1], 4);
    q.E('st', 0, 70, 1, [10, 11, 9.6]);
    // long stone hair and a crown of rays
    for (const g of [-1, 1]) {
      q.L('dark', [g * 8, 74, -3], [g * 13, 48, -6], 5.4, 4);
      q.L('dark', [g * 13, 48, -6], [g * 12, 30, -8], 4, 2);
      const h = q.arm('st', g, 14, 53, 13, 4.4, { fwd: 30, wind: 130, hit: 30, out: 20 + k.wind * 20 });
      if (g < 0) q.P.limb(q.m.dark, add(h.H, [0, -30, 0]), add(h.H, [0, 36, 0]), 1.8), q.P.ell(q.m.gold, add(h.H, [0, 40, 0]), [5.4, 5.4, 5.4]);
    }
    q.E('dark', 0, 77, -2, [11, 7, 10]);
    for (let i = -3; i <= 3; i++) q.L('gold', [i * 3.4, 80 - abs(i) * 0.8, 0], [i * 6.4, 93 - abs(i) * 2.6, -1], 1.8, 0.5);
    q.E('moss', -9, 54, 5, [5, 3, 4]);
    q.E('moss', 14, 14, 11, [6, 3.6, 5]);
    q.L('crack', [4, 74, 9.6], [6, 66, 9.8], 0.8);
    q.L('crack', [6, 66, 9.8], [3, 62, 9], 0.8);
    q.eyes(4, 71, 10, k.wind + k.hit > 0.1 || q.walk ? { L: ['eee', 'eee'], R: ['eee', 'eee'] } : { L: ['eee'], R: ['eee'] });
  });
  def('grin', 148, 12, { suit: '#7a2c6c', dark: '#481a48', str: '#f0b43c', glove: '#fff4e4', face: ['#ffe9c4', {}], hat: '#481a48', tooth: ['#ffffff', { glow: 1 }], in: '#2a0c24', eye: ['#2a0c24', { flat: 1 }], bow: '#36b49c' }, (q) => {
    const { k, t } = q,
      w = sin(t * TAU) * 0.05;
    q.stand(22, { bob: 4, tip: 60, drop: 18, turn: 10 });
    q.feet('hat', 7, 4.6, 16, { leg: 'str', thick: 2.4, stride: 9, lift: 7 });
    q.E('suit', 0, 8, 0, [10.6, 11, 8]);
    for (let i = -2; i <= 2; i++) q.L('str', [i * 3.6, 17, 7 - abs(i)], [i * 4.4, 0, 7.4 - abs(i)], 0.9);
    q.L('suit', [-5, -2, -5], [-9, -14 + k.s, -11], 4.4, 1);
    q.L('suit', [5, -2, -5], [9, -14 - k.s, -11], 4.4, 1);
    for (const g of [-1, 1]) q.L('bow', [0, 20, 8], [g * 7, 21, 8], 1.6, 3.6);
    // the head is a wide flat moon that is mostly smile
    q.E('face', 0, 41, 0, [25 * (1 + w), 19 * (1 - w), 14]);
    q.stamp(0, 0, 0, [''], {});
    q.E('in', 0, 36, 8.6, [19, 9 + k.wind * 2, 7.4]);
    q.E('face', 0, 44, 8.6, [19.6, 7.4, 7.8]);
    for (let i = -5; i <= 5; i++) q.B('tooth', i * 3, 35 + i * i * 0.26, 16 - i * i * 0.14, [1.36, 3.6 - abs(i) * 0.3 + k.wind, 0.8]);
    for (const g of [-1, 1]) {
      q.stamp(g * 8, 48, 13.4, ['.eee.', 'ee.ee', 'e...e'], { e: 'eye' }, [g * 0.2, 0.1, 1], 6);
      const h = q.arm('suit', g, 10.6, 15, 11, 2.8, { hand: 'glove', out: 44, wind: 80, sway: 2 });
      for (let i = -1; i < 2; i++) q.P.limb(q.m.glove, h.H, add(h.H, ap(h.F, [i * 2.8, -5, 0])), 1.6, 1.1);
    }
    q.E('hat', 3, 59, -1, [14, 2, 12], RZ(-10));
    q.L('hat', [3, 60, -1], [6, 75, -2], 8.6, 9.4);
    q.E('str', 3.6, 63, -1, [9.4, 1.8, 9], RZ(-10));
  });
  def('welcome', 156, 13, { wall: '#ecd2a4', dark: '#a8805c', roof: '#a84c44', roof2: '#8a3c38', door: '#6a3828', in: '#1c0f1c', win: ['#ffd06a', { glow: 1 }], tooth: '#fff2d8', paper: '#d99a8c', tongue: '#c4485a', brick: '#8c5444', eye: ['#ffd06a', { glow: 1 }] }, (q) => {
    const { k, t } = q,
      open = 0.5 + k.up * 0.2 + k.wind * 0.5 - k.hit * 0.2;
    q.stand(0, { bob: 0, tip: 0, lean: 0.6 });
    const f = 1 - k.fall * 0.5,
      b = 1 + sin(t * TAU) * 0.012;
    q.B('dark', 0, 3, 0, [30, 3, 19]);
    q.B('wall', 0, 27 * f, -1, [27 * b, 23 * f, 16]);
    for (let i = -3; i <= 3; i++) q.B('paper', i * 8, 27 * f, 14.4, [1, 22 * f, 1]);
    // two tall windows for eyes, a door for a mouth, a rug for a tongue
    for (const g of [-1, 1]) {
      q.B('door', g * 15, 37 * f, 15, [6.6, 7.6, 1.4]);
      q.B('win', g * 15, 37 * f, 16.4, [5, 6, 0.8]);
      q.B('door', g * 15, 37 * f, 17.4, [0.7, 6, 0.5]);
      q.B('roof2', g * 15, 46 * f, 16, [8, 1.4, 2], RZ(-g * 14));
    }
    q.E('in', 0, 15 * f, 13, [9 + open * 2, (9 + open * 6) * f, 5]);
    for (let i = -3; i <= 3; i++) q.L('tooth', [i * 2.8, (24 + open * 5 - abs(i) * 1.6) * f, 17.4], [i * 2.8, (20 + open * 4 - abs(i) * 1.6) * f, 18], 1.4, 0.5);
    let p = [0, 5, 14];
    for (let i = 1; i < 6; i++) { const e = [k.s * i * 0.6, 4 - i * 0.4 + (i > 3 ? (i - 3) * 1.6 : 0), 14 + i * (4 + k.hit * 3)]; q.L('tongue', p, e, 4.6, 4.6 - i * 0.2); p = e; }
    for (let i = 0; i < 7; i++) q.B(i % 2 ? 'roof2' : 'roof', 0, (51 + i * 3.6) * f, -1, [32 - i * 4.4, 2, 20 - i * 2.4]);
    q.B('brick', 16, 70 * f, -5, [4.4, 9, 4.4]);
    for (let i = 0; i < 3; i++) q.E('dark', 16 + sin(t * TAU + i) * 2, (81 + i * 5) * f, -5, [3.4 - i * 0.6, 3, 3]);
    // arms made of rolled-up wallpaper
    for (const g of [-1, 1]) {
      const h = q.arm('paper', g, 28, 30 * f, 13, 4.4, { fwd: 40, wind: 90, out: 30 - k.hit * 20, low: 'wall', hand: 'door' });
      for (let i = -1; i < 2; i++) q.P.limb(q.m.door, h.H, add(h.H, ap(h.F, [i * 3.6, -7, 1])), 1.7, 0.8);
    }
  });
  def('marigold', 132, 13, { coat: '#6a5a84', dark: '#40365a', skin: '#e0b494', hair: '#c8ccd8', gold: ['#f0b43c', { shine: 1 }], lamp: ['#ffd98a', { glow: 1 }], core: ['#fffbe8', { glow: 1 }], fl: '#f0923c', eye: ['#3a2a44', { flat: 1 }], in: '#8c4c4c' }, (q) => {
    const { k, t } = q;
    q.stand(10, { bob: 1.2, tip: 12, drop: 12, lean: 0.7 });
    q.feet('dark', 6, 4, 4);
    for (let i = 0; i < 6; i++) q.E(i > 4 ? 'dark' : 'coat', 0, 28 - i * 5, 0, [10 + i * 1.7, 5, 8.6 + i * 1.4]);
    q.E('coat', 0, 34, 0, [12, 8, 9]);
    for (let i = 0; i < 4; i++) q.E('gold', 0, 34 - i * 6, 9.4 + i * 1.4, [1.4, 1.4, 1]);
    q.E('dark', 0, 42, 0, [9, 3.4, 8]);
    q.E('skin', 0, 51, 1, [9.4, 10, 9]);
    q.E('hair', 0, 56, -2.4, [10.8, 8.6, 9.4]);
    q.E('hair', 0, 64, -5, [5.6, 5, 5.4]);
    // the flower she is named after
    q.ring(7, (an) => q.E('fl', 8 + cos(an) * 2.6, 59 + sin(an) * 2.6, 5, [1.7, 1.7, 1.2]));
    q.E('gold', 8, 59, 6, [1.5, 1.5, 1]);
    q.stamp(-3.4, 51.6, 10, ['.ee', 'ee.'], { e: 'eye' });
    q.stamp(3.4, 51.6, 10, ['ee.', '.ee'], { e: 'eye' });
    q.stamp(0, 46.4, 10, ['.ii.'], { i: 'in' });
    q.arm('coat', -1, 12, 36, 10, 4, { hand: 'skin', fwd: 10 });
    const h = q.arm('coat', 1, 12, 36, 10, 4, { hand: 'skin', fwd: 60, wind: 40, bend: 40 }),
      L = add(h.H, [0, -11, 2]);
    q.P.limb(q.m.gold, h.H, add(L, [0, 7, 0]), 0.9);
    q.P.ell(q.m.gold, add(L, [0, 6, 0]), [5, 1.8, 5]);
    q.P.ell(q.m.lamp, L, [4.6 + sin(t * TAU) * 0.3, 5.6, 4.6]);
    q.P.ell(q.m.core, add(L, [0, 0, 1.6]), [2.4, 3.4, 3]);
    q.P.ell(q.m.gold, add(L, [0, -6, 0]), [4.6, 1.6, 4.6]);
  });
  def('night', 160, 12, { nt: '#2c2658', dark: '#161232', deep: '#0a0818', star: ['#fff6c8', { glow: 1 }], moon: ['#ffeab0', { glow: 1 }], rim: '#5a4f9c', eye: ['#ffeab0', { glow: 1 }] }, (q) => {
    const { k, t } = q;
    q.stand(4, { bob: 2, tip: 14, drop: 10, turn: 2 });
    // the whole night sky, wearing itself like a cloak
    for (let i = 0; i < 9; i++) {
      const w = sin(t * TAU + i * 0.7) * i * 0.4;
      q.E(i > 6 ? 'deep' : i % 2 ? 'dark' : 'nt', w, 62 - i * 7, -i * 0.8, [17 + i * 2.7, 7, 13 + i * 1.9]);
    }
    q.ring(9, (an, i) => q.L('deep', [sin(an) * 34, 6, cos(an) * 26], [sin(an) * 42, 1.6 + sin(t * TAU + i) * 1.4, cos(an) * 31], 5, 1));
    for (let i = 0; i < 22; i++) {
      const u = 12 + ((i * 17) % 52),
        x = (((i * 29) % 41) / 20 - 1) * 0.86,
        w = 17 + (62 - u) * 0.38;
      if ((i * 7 + floor8(t)) % 9) q.E('star', x * w, u, Math.sqrt(1 - x * x) * (13 + (62 - u) * 0.27) + 0.6, i % 5 ? [0.8, 0.8, 0.8] : [1.4, 1.4, 1]);
    }
    q.E('nt', 0, 70, 0, [16, 10, 12]);
    q.E('deep', 0, 82, 2, [11.6, 12, 11]);
    q.E('nt', 0, 85, -3, [15, 14, 12]);
    // two moons for eyes, and a thin one for a crown
    for (const g of [-1, 1]) {
      q.E('moon', g * 4.6, 82, 12, [2.4, k.wind > 0.3 ? 3.4 : 1.8, 1.2]);
      q.L('rim', [g * 11, 95, -2], [g * 19, 108 + k.s, -4], 3, 0.8);
      const h = q.arm('nt', g, 19, 68, 18, 5, { fwd: 30, wind: 110, hit: 30, out: 34, low: 'dark', hand: 'dark' });
      for (let i = -1.5; i < 2; i++) q.P.limb(q.m.deep, h.H, add(h.H, ap(h.F, [i * 3.4, -11, 2])), 1.9, 0.6);
    }
    for (let i = -6; i <= 6; i++) q.E('moon', sin(i * 0.22) * 13, 107 - cos(i * 0.22) * 9, 1, [1.9 - abs(i) * 0.2, 1.9 - abs(i) * 0.2, 1.6]);
  });
  const floor8 = (t) => Math.floor(t * 8);

  /* ---------- people who are not in the party ---------- */
  // Mr. E. Rips: a small round merchant under a very large backpack
  def('rips', 96, 9, { coat: '#b0563c', dark: '#6c3230', vest: ['#e8b84a', {}], skin: '#e8c4a0', must: '#7a5a44', hat: '#54407c', band: '#e8b84a', pack: '#8a6444', pot: ['#b8c0cc', { shine: 1 }], roll: '#4f8c84', eye: ['#2a2032', { flat: 1 }], hot: ['#ffffff', { flat: 1 }], in: '#7a2f3a' }, (q) => {
    const { k } = q;
    q.stand(8, { bob: 1.2, tip: 20 });
    q.feet('dark', 5, 3, 2);
    q.B('pack', 0, 24, -13, [14, 16, 8]);
    q.L('roll', [-15, 42, -13], [15, 42, -13], 4.4);
    q.B('dark', 0, 26, -5, [14.4, 1.2, 1]);
    for (const g of [-1, 1]) q.E('pot', g * 17, 16 + k.s * g, -11, [4, 5, 4]), q.L('dark', [g * 15, 26, -12], [g * 17, 21, -11], 0.8);
    q.E('coat', 0, 8, 0, [12.6, 10.4, 10]);
    q.E('vest', 0, 9, 4, [8.4, 9, 7.2]);
    q.E('coat', 0, 17, 0, [11, 6, 8.4]);
    q.E('skin', 0, 28, 1, [8.6, 8.4, 8]);
    q.E('skin', 0, 27, 9.4, [2, 2, 2]);
    for (const g of [-1, 1]) q.L('must', [0, 24.6, 9], [g * 8, 25 + k.s * 0.4, 8], 2.2, 0.8), q.arm('coat', g, 11, 18, 7, 3, { hand: 'skin', fwd: g > 0 ? 50 + k.s * 4 : 20 });
    q.stamp(-3.4, 30, 8.6, ['he', 'ee'], { e: 'eye', h: 'hot' });
    q.stamp(3.4, 30, 8.6, ['he', 'ee'], { e: 'eye', h: 'hot' });
    q.E('hat', 0, 34.6, 0, [12.6, 1.8, 12]);
    q.E('hat', 0, 40, -0.4, [8, 7, 7.8]);
    q.E('band', 0, 36.8, 0, [8.6, 1.4, 8.4]);
  });
  const folk = (name, o) =>
    def(name, 80, 9, { top: o.top, dark: o.dark || '#4a3a50', skin: o.skin || '#e4bc9c', hair: o.hair, x: o.x || '#fff4e0', eye: ['#2a2032', { flat: 1 }], in: '#8c3f44' }, (q) => {
      const { k } = q,
        s = o.s || 1;
      q.stand(o.dress ? 5 : 13 * s, { bob: 1.2, tip: 50 });
      if (!o.dress) q.feet('dark', 4 * s, 2.7, 2, { thick: 2.6 });
      else for (let i = 0; i < 4; i++) q.E('top', 0, 10 - i * 4, 0, [7.6 + i * 1.5, 3.8, 6 + i * 1.3]);
      q.E('top', 0, 6 + (o.dress ? 8 : 0), 0, [7.8 * s * (o.w || 1), 8 * s, 6 * s * (o.w || 1)]);
      const h = (o.dress ? 30 : 21) * (s * 0.5 + 0.5);
      q.E('skin', 0, h, 0.6, [7.6 * s, 7.8 * s, 7 * s]);
      if (o.cut !== 'bald') q.E('hair', 0, h + 3.4 * s, -1.6, [8.4 * s, 6.6 * s, 7.6 * s]);
      if (o.cut === 'bun') q.E('hair', 0, h + 11 * s, -3, [4, 3.6, 4]);
      if (o.cut === 'long') for (const g of [-1, 1]) q.L('hair', [g * 6, h + 2, -2], [g * 7.4, h - 13, -3], 3.6, 2.4);
      if (o.cut === 'curl') q.ring(8, (an) => q.E('hair', sin(an) * 7, h + 5 + cos(an) * 2, cos(an) * 5 - 2, [3.4, 3.4, 3.4]));
      if (o.beard) q.E('hair', 0, h - 5, 4, [6, 5, 4]);
      if (o.apron) q.E('x', 0, 6, 3.4, [6 * (o.w || 1), 8.6, 4.4]);
      if (o.hat) q.E('x', 0, h + 8 * s, -0.4, [10, 1.6, 9.6]), q.E('x', 0, h + 11 * s, -0.6, [6.6, 4.6, 6.4]);
      if (o.scarf) q.E('x', 0, h - 7.4 * s, 0, [6.6, 2.2, 6]);
      if (o.glass) for (const g of [-1, 1]) q.stamp(g * 3, h + 0.6, 7.8 * s, ['xxx', 'x.x', 'xxx'], { x: 'x' });
      for (const g of [-1, 1]) q.arm('top', g, 7.8 * s * (o.w || 1), (o.dress ? 18 : 10) * s, 6.4 * s, 2.5 * s, { hand: 'skin', wind: 130 });
      q.eyes(3 * s, h + 0.6, 7.6 * s, { L: ['e', 'e'], R: ['e', 'e'] });
      q.stamp(0, h - 3.4 * s, 7.4 * s, ['ii'], { i: 'in' });
    });
  // everybody who was a boss, once they are themselves again. And two parents
  folk('wick', { top: '#5a5f88', hair: '#8c8494', x: ['#d8a640', { shine: 1 }], hat: 1, dark: '#33364e' });
  folk('barley', { top: '#f4ecdf', hair: '#a8643c', x: '#e8d4b0', apron: 1, w: 1.5, beard: 1, dark: '#6a4a3c' });
  folk('posy', { top: '#5f9e6a', hair: '#d9773f', dress: 1, cut: 'long', x: '#f7a9c8', scarf: 1 });
  folk('quill', { top: '#8c5a3c', hair: '#4a3a40', x: ['#f0cb6a', { shine: 1 }], glass: 1, cut: 'curl', skin: '#a8745a' });
  folk('wren', { top: '#a4b8d8', hair: '#f0e4c4', dress: 1, x: '#7a86b8', scarf: 1, cut: 'long' });
  folk('silvie', { top: '#8c6ab4', hair: '#3a3450', dress: 1, cut: 'bun', x: '#d8e8f8', skin: '#c8946c' });
  folk('mama', { top: '#c4605a', hair: '#5a3a34', dress: 1, cut: 'long', x: '#ffe0a8', scarf: 1 });
  folk('papa', { top: '#4f7a9c', hair: '#5a3a34', x: '#d8b070', beard: 1, scarf: 1 });
  folk('mari', { top: '#6a5a84', hair: '#c8ccd8', dress: 1, cut: 'bun', x: '#f0923c', scarf: 1 });

  const MANIMS = { idle: 8, walk: 8, atk: 10, hurt: 1, down: 7 };
  for (const [k, v] of Object.entries(NEW)) {
    const names = Object.keys(v.mats),
      m = {},
      start = {};
    names.forEach((n, i) => (m[n] = i + 1));
    let f = 0;
    for (const a in MANIMS) (start[a] = f), (f += MANIMS[a]);
    Spr.DEF[k] = { ...v, names, m, hero: false, an: MANIMS, start, frames: f };
    Spr.MONS[k] = v;
  }
})(typeof window !== 'undefined' ? window : globalThis);
