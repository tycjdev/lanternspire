/* Lanternspire: new monsters, drawn the same way as sprite.js draws everyone else (posed round and boxy parts,
   painted as pixel art from 8 directions). The Lidjaw is a chest with teeth. The Wickwarden keeps the stairs on floor 10. */
(function (root) {
  const Spr = root.Spr;
  if (!Spr) return;
  const D = Math.PI / 180,
    { sin, cos, abs, max, PI } = Math;
  const RX = (a) => {
      const c = cos(a * D),
        s = sin(a * D);
      return [1, 0, 0, 0, c, -s, 0, s, c];
    },
    RY = (a) => {
      const c = cos(a * D),
        s = sin(a * D);
      return [c, 0, s, 0, 1, 0, -s, 0, c];
    },
    RZ = (a) => {
      const c = cos(a * D),
        s = sin(a * D);
      return [c, -s, 0, s, c, 0, 0, 0, 1];
    };
  const mul = (a, b) => {
      const o = [];
      for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) o.push(a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j]);
      return o;
    },
    mm = (...m) => m.reduce(mul),
    ap = (m, v) => [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]],
    add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const EYE = { eye: ['#ff5a48', { glow: 1 }], hot: ['#ffe9a8', { glow: 1 }] };
  // the same timing helper sprite.js uses
  const phase = (a, t) => {
    const s = sin(t * 2 * PI),
      k = { s, c: cos(t * 2 * PI), step: a === 'walk' ? s : 0, up: a === 'walk' ? abs(cos(t * 2 * PI)) : (s + 1) * 0.25, wind: 0, hit: 0, fall: 0, hurt: a === 'hurt' ? 1 : 0 };
    if (a === 'atk') {
      k.wind = t < 0.24 ? t / 0.24 : t < 0.36 ? 1 - (t - 0.24) / 0.12 : 0;
      k.hit = t < 0.24 ? 0 : t < 0.36 ? (t - 0.24) / 0.12 : t < 0.6 ? 1 : 1 - (t - 0.6) / 0.4;
    }
    if (a === 'down') k.fall = t;
    return k;
  };
  const NEW = {
    lidjaw: {
      cell: 64,
      foot: 10,
      mats: {
        ...EYE,
        wood: '#8c5a36',
        dark: '#5f3f2a',
        band: ['#e8b03a', {}],
        in: '#2a1420',
        tongue: '#c4475a',
        tooth: '#fff6e0',
      },
      draw(P, m, a, t) {
        const k = phase(a, t),
          walk = a === 'walk',
          open = a === 'down' ? 0.05 * (1 - k.fall) : a === 'atk' ? 0.25 + k.wind * 0.75 - k.hit * 0.55 : walk ? 0.32 + abs(k.s) * 0.18 : 0.22 + k.up * 0.2 + k.hurt * 0.3,
          y = 6 + k.up * (walk ? 2 : 0.8) - k.fall * 4;
        P.root(mm(RY(k.step * 6), RX(-k.hurt * 10 + k.fall * 12)), [0, 0, k.hit * 5 - k.wind * 2]);
        // four stubby legs
        for (const gx of [-1, 1])
          for (const gz of [-1, 1]) {
            const lift = walk ? max(0, gx * gz * k.c) * 2.6 : 0;
            P.limb(m.dark, [gx * 7, y - 3, gz * 4], [gx * 7.6, 1.4 + lift, gz * 4.4 + (walk ? k.step * 1.6 * gx : 0)], 2, 1.7);
            P.ell(m.dark, [gx * 7.8, 0.9 + lift, gz * 4.6 + 1], [2.4, 1.3, 2.8]);
          }
        // the chest itself
        const body = [0, y + 2, 0];
        P.box(m.wood, body, [11, 5.6, 7.4]);
        for (const g of [-1, 1]) P.box(m.band, [g * 7, y + 2, 0], [1.3, 5.8, 7.6]);
        P.box(m.band, [0, y + 4, 7.4], [1.6, 2, 0.6]);
        // the mouth: dark inside, a tongue, teeth along both lips
        P.box(m.in, [0, y + 7.4, 0], [10.2, 0.7, 6.8]);
        P.ell(m.tongue, [0, y + 7.6, 1.6], [5.6, 1.4, 4.2]);
        for (let i = -4; i <= 4; i++) P.limb(m.tooth, [i * 2.4, y + 7.4, 6.8], [i * 2.4, y + 9.4 + (i % 2 ? 0 : 0.6), 6.6], 0.9, 0.3);
        // the lid swings up from a hinge at the back
        const R = RX(-open * 75),
          hinge = [0, y + 7.6, -7.4],
          at = (x, u, z) => add(hinge, ap(R, [x, u, z]));
        P.box(m.wood, at(0, 2.6, 7.4), [11.3, 2.6, 7.6], R);
        for (const g of [-1, 1]) P.box(m.band, at(g * 7, 2.7, 7.4), [1.4, 2.8, 7.8], R);
        for (let i = -4; i <= 4; i++) P.limb(m.tooth, at(i * 2.4 + 1.2, 0.2, 14.6), at(i * 2.4 + 1.2, -1.8 - (i % 2 ? 0.5 : 0), 14.2), 0.9, 0.3);
        // two eyes, looking out from under the lid
        for (const g of [-1, 1])
          P.stamp(at(g * 4, -0.4, 12.4), ap(R, [g * 0.2, -0.4, 0.9]), g < 0 ? ['ee.', 'ehe', '.e.'] : ['.ee', 'ehe', '.e.'], { e: m.eye, h: m.hot }, 4);
      },
    },
    keeper: {
      cell: 136,
      foot: 14,
      mats: {
        ...EYE,
        cloth: '#2c3f66',
        clothd: '#1c2a47',
        stone: '#8a83a2',
        stoned: '#5f5878',
        brass: ['#d8a640', {}],
        brassd: '#8a6324',
        flame: ['#8fd6ff', { glow: 1 }],
        core: ['#f2fbff', { glow: 1 }],
        wood: '#54402f',
        key: ['#f0cb6a', {}],
        in: '#0b0f1c',
      },
      draw(P, m, a, t) {
        const k = phase(a, t),
          walk = a === 'walk',
          y = k.up * (walk ? 2.2 : 1.2) - k.fall * 10,
          R = mm(RY(k.step * 5), RX(k.hurt * -8 - k.wind * 6 + k.hit * 10 + k.fall * 18));
        P.root(R, [0, 0, k.hit * 6 - k.wind * 4]);
        const at = (x, u, z) => [x, u + y, z];
        // feet under a long coat
        for (const g of [-1, 1]) P.ell(m.stoned, [g * 8, 2.4 + (walk ? max(0, g * k.c) * 3 : 0), 5 + (walk ? g * k.step * 3 : 0)], [5.4, 2.6, 7]);
        P.ell(m.clothd, at(0, 18, -1), [17, 19, 13], null, (v) => v[1] < -0.82);
        P.ell(m.cloth, at(0, 21, 0), [16, 17, 12.6], null, (v) => v[1] < -0.9);
        // stone chest and shoulders
        P.ell(m.stone, at(0, 44, 0), [16, 13, 11]);
        P.ell(m.stoned, at(0, 40, 5), [9, 6, 6.6]);
        for (const g of [-1, 1]) P.ell(m.stone, at(g * 15.5, 50, -1), [7.4, 6.4, 7.4]);
        // the belt and its ring of keys
        P.box(m.brassd, at(0, 32, 0), [17, 2.2, 12.8]);
        for (let i = 0; i < 9; i++) {
          const q = (i / 9) * 2 * PI;
          P.ell(m.brass, at(10 + cos(q) * 4, 27 + sin(q) * 4, 12.2), [1.3, 1.3, 1.3]);
        }
        for (let i = 0; i < 4; i++) {
          const x = 7 + i * 2.2,
            s = sin(t * 2 * PI + i) * 0.8;
          P.limb(m.key, at(x, 24, 12.4), at(x + s, 17 - (i % 2) * 2, 12.8), 0.8, 0.8);
          P.ell(m.key, at(x + s, 16.5 - (i % 2) * 2, 12.8), [1.2, 1.6, 0.8]);
        }
        // its head is a lantern cage with a cold blue flame inside
        P.box(m.brassd, at(0, 62, 0), [7.6, 1.6, 7.6]);
        for (const gx of [-1, 1]) for (const gz of [-1, 1]) P.limb(m.brass, at(gx * 6, 63, gz * 6), at(gx * 5.4, 76, gz * 5.4), 1.1, 1);
        P.ell(m.brass, at(0, 78, 0), [7.8, 2.8, 7.8]);
        P.ell(m.brass, at(0, 81.5, 0), [2.4, 2.4, 2.4]);
        P.ell(m.flame, at(0, 69.5, 0), [4.6, 6.2, 4.6]);
        P.ell(m.core, at(0, 68.5, 0.6), [2.4, 3.4, 2.4]);
        P.stamp(at(0, 70.5, 4.8), [0, 0, 1], ['e...e', 'e...e'], { e: m.in }, 3);
        // the right arm holds a staff topped with a great key
        const lift = -30 - k.wind * 70 + k.hit * 95,
          A = mm(RZ(-14), RX(lift)),
          sh = at(-17, 50, 0),
          el = add(sh, ap(A, [0, -10, 0])),
          F = mul(A, RX(-30)),
          ha = add(el, ap(F, [0, -10, 0]));
        P.limb(m.cloth, sh, el, 5.4, 4.8);
        P.limb(m.cloth, el, ha, 5, 5.2);
        P.ell(m.stone, ha, [3.6, 3.6, 3.6]);
        const W = mul(F, RX(80)),
          up = (u) => add(ha, ap(W, [0, u, 0]));
        P.limb(m.wood, up(-16), up(30), 1.6);
        const top = up(36);
        for (let i = 0; i < 12; i++) {
          const q = (i / 12) * 2 * PI;
          P.ell(m.key, add(top, ap(W, [cos(q) * 5.6, sin(q) * 5.6, 0])), [1.6, 1.6, 1.6]);
        }
        P.box(m.key, add(up(-18), ap(W, [2.6, 0, 0])), [2.6, 1.4, 1.2], W);
        P.box(m.key, add(up(-14), ap(W, [2, 0, 0])), [2, 1.2, 1.2], W);
        // the left arm hangs, ready to grab
        const B = mm(RZ(18 + k.s * 3), RX(-12 - k.wind * 20)),
          s2 = at(17, 50, 0),
          e2 = add(s2, ap(B, [0, -11, 0])),
          h2 = add(e2, ap(mul(B, RX(-24)), [0, -10, 0]));
        P.limb(m.cloth, s2, e2, 5.4, 4.8);
        P.limb(m.cloth, e2, h2, 5, 5.2);
        P.ell(m.stone, h2, [3.8, 3.8, 3.8]);
      },
    },
  };
  const MANIMS = { idle: 8, walk: 8, atk: 10, hurt: 1, down: 7 };
  for (const [k, v] of Object.entries(NEW)) {
    const names = Object.keys(v.mats),
      m = {};
    names.forEach((n, i) => (m[n] = i + 1));
    const start = {};
    let f = 0;
    for (const a in MANIMS) {
      start[a] = f;
      f += MANIMS[a];
    }
    Spr.DEF[k] = { ...v, names, m, hero: false, an: MANIMS, start, frames: f };
    Spr.MONS[k] = v;
  }
})(typeof window !== 'undefined' ? window : globalThis);
