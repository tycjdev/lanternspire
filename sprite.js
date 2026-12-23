/* Lanternspire characters, grown from Lanternguard's sprite.js. Luka, Liam and Lukrecia are new.
   Each one is a small posed figure made of round and boxy parts, turned into pixel art from 8 directions.
   A pixel stores which material it is and which way it faces, so the page can light it with the real lamps. */
(function (root) {
  const D = Math.PI / 180,
    { sin, cos, sqrt, abs, min, max, floor, ceil, PI } = Math;
  const I = [1, 0, 0, 0, 1, 0, 0, 0, 1],
    RX = (a) => {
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
      for (let i = 0; i < 3; i++)
        for (let j = 0; j < 3; j++) o.push(a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j]);
      return o;
    },
    mm = (...m) => m.reduce(mul);
  const ap = (m, v) => [
      m[0] * v[0] + m[1] * v[1] + m[2] * v[2],
      m[3] * v[0] + m[4] * v[1] + m[5] * v[2],
      m[6] * v[0] + m[7] * v[1] + m[8] * v[2],
    ],
    add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
    lerp = (a, b, t) => a + (b - a) * t;

  class Painter {
    constructor(w, h, s = 1, foot = 9) {
      this.w = w;
      this.h = h;
      this.s = s;
      this.ox = w / 2;
      this.oy = h - foot * s;
      const n = w * h;
      this.z = new Float32Array(n);
      this.id = new Uint8Array(n);
      this.nx = new Float32Array(n);
      this.ny = new Float32Array(n);
      this.out = new Uint8Array(n * 4);
    }
    begin(dir, pitch = 27) {
      this.floor = null;
      this.z.fill(-1e9);
      this.id.fill(0);
      this.V = mul(RX(pitch), RY(dir));
      this.R = I;
      this.t = [0, 0, 0];
      this.VR = this.V;
    }
    root(R, t) {
      this.R = R;
      this.t = t;
      this.VR = mul(this.V, R);
    }
    view(p) {
      return ap(this.V, add(ap(this.R, p), this.t));
    }
    put(i, z, id, nx, ny) {
      if (z > this.z[i]) {
        this.z[i] = z;
        this.id[i] = id;
        this.nx[i] = nx;
        this.ny[i] = ny;
      }
    }
    ball(id, cv, r) {
      const s = this.s,
        X = this.ox + cv[0] * s,
        Y = this.oy - cv[1] * s,
        Rr = r * s,
        x0 = max(0, floor(X - Rr)),
        x1 = min(this.w - 1, ceil(X + Rr)),
        y0 = max(0, floor(Y - Rr)),
        y1 = min(this.h - 1, ceil(Y + Rr));
      for (let y = y0; y <= y1; y++)
        for (let x = x0; x <= x1; x++) {
          const dx = x + 0.5 - X,
            dy = Y - y - 0.5,
            q = Rr * Rr - dx * dx - dy * dy;
          if (
            q > 0 &&
            !(
              this.floor !== null &&
              this.V[1] * (cv[0] + dx / s) + this.V[4] * (cv[1] + dy / s) + this.V[7] * (cv[2] + sqrt(q) / s) <
                this.floor
            )
          )
            this.put(y * this.w + x, cv[2] * s + sqrt(q), id, dx / Rr, dy / Rr);
        }
    }
    // a limb: from a to b, thickness ra to rb
    limb(id, a, b, ra, rb = ra) {
      const A = this.view(a),
        B = this.view(b),
        L = Math.hypot(A[0] - B[0], A[1] - B[1], A[2] - B[2]),
        n = max(1, ceil(L / max(0.35, min(ra, rb) * 0.35)));
      for (let i = 0; i <= n; i++) {
        const t = i / n;
        this.ball(id, [lerp(A[0], B[0], t), lerp(A[1], B[1], t), lerp(A[2], B[2], t)], lerp(ra, rb, t));
      }
    }
    ell(id, c, r, R, cut) {
      this.solid(id, c, r, R, cut, 0);
    }
    box(id, c, r, R, cut) {
      this.solid(id, c, r, R, cut, 1);
    }
    solid(id, c, r, R, cut, box) {
      const s = this.s,
        C = this.view(c),
        Q = R ? mul(this.VR, R) : this.VR,
        X = this.ox + C[0] * s,
        Y = this.oy - C[1] * s,
        ext = (k) =>
          box
            ? abs(Q[k]) * r[0] + abs(Q[k + 1]) * r[1] + abs(Q[k + 2]) * r[2]
            : sqrt((Q[k] * r[0]) ** 2 + (Q[k + 1] * r[1]) ** 2 + (Q[k + 2] * r[2]) ** 2),
        ex = ext(0) * s,
        ey = ext(3) * s,
        k = [Q[6] / (r[0] * s), Q[7] / (r[1] * s), Q[8] / (r[2] * s)],
        A = k[0] * k[0] + k[1] * k[1] + k[2] * k[2],
        u = [0, 0, 0],
        v = [0, 0, 0];
      for (let y = max(0, floor(Y - ey)); y <= min(this.h - 1, ceil(Y + ey)); y++)
        for (let x = max(0, floor(X - ex)); x <= min(this.w - 1, ceil(X + ex)); x++) {
          const dx = x + 0.5 - X,
            dy = Y - y - 0.5;
          for (let i = 0; i < 3; i++) u[i] = (Q[i] * dx + Q[3 + i] * dy) / (r[i] * s);
          let z;
          if (box) {
            let lo = -1e9,
              hi = 1e9,
              ax = 0;
            for (let i = 0; i < 3; i++) {
              if (abs(k[i]) < 1e-6) {
                if (abs(u[i]) > 1) hi = -1e9;
                continue;
              }
              const a = (-1 - u[i]) / k[i],
                b = (1 - u[i]) / k[i],
                h = max(a, b);
              if (h < hi) {
                hi = h;
                ax = i;
              }
              lo = max(lo, min(a, b));
            }
            if (lo > hi) continue;
            z = hi;
            for (let i = 0; i < 3; i++) v[i] = u[i] + k[i] * z;
            if (cut && cut(v)) continue;
            const g = Math.sign(v[ax]);
            this.put(y * this.w + x, C[2] * s + z, id, Q[ax] * g, Q[3 + ax] * g);
            continue;
          }
          const B = k[0] * u[0] + k[1] * u[1] + k[2] * u[2],
            E = B * B - A * (u[0] * u[0] + u[1] * u[1] + u[2] * u[2] - 1);
          if (E < 0) continue;
          z = (-B + sqrt(E)) / A;
          for (let i = 0; i < 3; i++) v[i] = u[i] + k[i] * z;
          if (cut && cut(v)) {
            z = (-B - sqrt(E)) / A;
            for (let i = 0; i < 3; i++) v[i] = u[i] + k[i] * z;
            if (cut(v)) continue;
          }
          let nx = 0,
            ny = 0,
            nz = 0;
          for (let i = 0; i < 3; i++) {
            const q = v[i] / r[i];
            nx += Q[i] * q;
            ny += Q[3 + i] * q;
            nz += Q[6 + i] * q;
          }
          const l = 1 / (Math.hypot(nx, ny, nz) || 1);
          this.put(y * this.w + x, C[2] * s + z, id, nx * l, ny * l);
        }
    }
    // exact pixels stuck on a surface: eyes, mouths, badges. rows of material letters
    stamp(p, n, rows, map, tol = 2.6) {
      const N = ap(this.VR, n);
      if (N[2] < 0.1) return;
      const C = this.view(p),
        s = this.s,
        k = max(1, Math.round(s)),
        w = rows[0].length,
        x0 = Math.round(this.ox + C[0] * s - (w * k) / 2),
        y0 = Math.round(this.oy - C[1] * s - (rows.length * k) / 2);
      rows.forEach((r, j) => {
        for (let i = 0; i < w; i++)
          if (r[i] !== '.')
            for (let a = 0; a < k; a++)
              for (let b = 0; b < k; b++) {
                const x = x0 + i * k + a,
                  y = y0 + j * k + b;
                if (x < 0 || y < 0 || x >= this.w || y >= this.h) continue;
                const q = y * this.w + x;
                if (!this.id[q] || this.z[q] > C[2] * s + tol * s) continue;
                this.id[q] = map[r[i]];
                this.nx[q] = -0.1;
                this.ny[q] = 0.3;
              }
      });
    }
    finish() {
      const { w, h, z, id, nx, ny, out, s } = this,
        o = out;
      o.fill(0);
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          const i = y * w + x,
            j = i * 4;
          if (id[i]) {
            let e = 0;
            const Z = z[i] + 3.4 * s;
            if (
              id[i] !== this.soft &&
              ((x && z[i - 1] > Z) || (x < w - 1 && z[i + 1] > Z) || (y && z[i - w] > Z) || (y < h - 1 && z[i + w] > Z))
            )
              e = 1;
            o[j] = id[i];
            o[j + 1] = nx[i] * 127 + 128;
            o[j + 2] = ny[i] * 127 + 128;
            o[j + 3] = e ? 190 : 255;
          } else {
            const n =
              x && id[i - 1]
                ? i - 1
                : x < w - 1 && id[i + 1]
                  ? i + 1
                  : y && id[i - w]
                    ? i - w
                    : y < h - 1 && id[i + w]
                      ? i + w
                      : -1;
            if (n >= 0) {
              o[j] = id[n];
              o[j + 1] = nx[n] * 127 + 128;
              o[j + 2] = ny[n] * 127 + 128;
              o[j + 3] = 120;
            }
          }
        }
      return o;
    }
  }

  /* ---------- colours: every material becomes 5 steps, ink to highlight ---------- */
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)),
    mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t),
    cl = (a) => a.map((v) => max(0, min(255, Math.round(v))));
  function ramp(h, o = {}) {
    const c = hex(h);
    if (o.glow)
      return [
        mix(c, [40, 20, 60], 0.5),
        mix(c, [40, 20, 60], 0.12),
        c,
        mix(c, [255, 255, 255], 0.3),
        mix(c, [255, 255, 255], 0.7),
      ].map(cl);
    if (o.flat) return [c, c, c, c, c].map(cl);
    return [
      mix(
        c.map((v) => v * 0.3),
        [24, 14, 44],
        0.5,
      ),
      mix(
        c.map((v) => v * 0.62),
        [52, 34, 104],
        0.24,
      ),
      c,
      mix(
        c.map((v) => v * 1.17 + 6),
        [255, 240, 190],
        0.16,
      ),
      mix(c, [255, 252, 238], o.shine ? 0.82 : 0.42),
    ].map(cl);
  }

  /* ---------- people ---------- */
  const BASE = {
    bob: 0,
    ln: 0,
    tw: 0,
    hy: 0,
    hp: 0,
    rp: 8,
    ro: 10,
    re: 18,
    rw: 40,
    lp: 8,
    lo: 10,
    le: 18,
    lw: 40,
    rs: 0,
    rk: 4,
    ls: 0,
    lk: 4,
    hop: 0,
    z: 0,
    fall: 0,
    sway: 0,
    blink: 0,
    glow: 0,
    pull: 0,
    wide: 2,
  };
  const pose = (...o) => Object.assign({}, BASE, ...o);
  function keys(list, t) {
    let i = 0;
    while (i < list.length - 2 && list[i + 1][0] <= t) i++;
    const [a, A] = list[i],
      [b, B] = list[i + 1],
      q = max(0, min(1, (t - a) / (b - a))),
      o = {};
    for (const k in A) o[k] = lerp(A[k], B[k], q);
    return o;
  }
  // W.b, W.r and W.k give children shorter bodies, rounder limbs and bigger heads: length, thickness, head size
  function person(P, m, q, W) {
    const b = W.b || 1,
      r = W.r || b,
      k = W.k || 1;
    // draws the shared body and returns the joints so clothes can hang on them
    P.root(mm(RY(0), RX(-q.fall)), [0, q.hop + (q.fall ? sin(q.fall * D) * 3 : 0), q.z]);
    const Rt = mm(RY(q.tw), RX(q.ln)),
      pel = [0, 11 * b + q.bob, 0],
      at = (x, y, z) => add(pel, ap(Rt, [x * b, y * b, z * b])),
      Rh = mm(Rt, RY(q.hy), RX(q.hp)),
      hc = add(pel, ap(Rt, [0, 10 * b + 6.4 * k, 0.5 * b])),
      hd = (x, y, z) => add(hc, ap(Rh, [x * k, y * k, z * k])),
      J = { Rt, Rh, pel, at, hd, hc, k };
    for (const [side, g, p, o, e, w] of [
      ['r', -1, q.rp, q.ro, q.re, q.rw],
      ['l', 1, q.lp, q.lo, q.le, q.lw],
    ]) {
      const sh = at(g * (5.1 + (W.broad || 0)), 8.4, 0),
        Ra = mm(Rt, RZ(g * o), RX(-p)),
        el = add(sh, ap(Ra, [0, -4.6 * b, 0])),
        Rf = mul(Ra, RX(-e)),
        ha = add(el, ap(Rf, [0, -4.8 * b, 0]));
      J[side] = { sh, el, ha, Rf, Rw: mul(Rf, RX(w)) };
      const F = W.fat || 0;
      P.limb(m.arm, sh, el, (2.5 + F * 0.9) * r, (2.1 + F * 0.7) * r);
      P.limb(F ? m.skin : m.arm, el, add(el, ap(Rf, [0, -3.2 * b, 0])), (2.1 + F * 0.6) * r, (2.1 + F * 0.3) * r);
      P.limb(m.cuff, add(el, ap(Rf, [0, -3 * b, 0])), add(el, ap(Rf, [0, -3.8 * b, 0])), 2.4 * r, 2.4 * r);
      P.ell(m.hand, ha, [2.1 * r, 2.1 * r, 2.1 * r]);
    }
    for (const [g, s, bend] of [
      [-1, q.rs, q.rk],
      [1, q.ls, q.lk],
    ]) {
      const hip = add(pel, ap(RY(q.tw * 0.4), [g * (q.wide + 0.6) * b, -0.8 * b, 0])),
        Rl = mm(RY(q.tw * 0.4), RZ(g * (q.wide - 2) * 6), RX(-s)),
        kn = add(hip, ap(Rl, [0, -4.4 * b, 0])),
        Rk = mul(Rl, RX(bend)),
        ft = add(kn, ap(Rk, [0, -4.2 * b, 0]));
      P.limb(m.leg, hip, kn, (2.7 + (W.fat || 0) * 0.9) * r, (2.3 + (W.fat || 0) * 0.5) * r);
      P.limb(m.boot, kn, ft, 2.3 * r, 2.1 * r);
      P.ell(m.boot, add(ft, ap(Rk, [0, -0.4 * b, 1.1 * r])), [2.2 * r, 1.7 * r, 3.1 * r], Rk);
    }
    P.ell(m.body, at(0, 5.6, 0), [(5.3 + (W.broad || 0)) * r, 5.9 * b, 4.1 * r], Rt);
    P.ell(m.low, at(0, 0.9, 0), [4.7 * r, 3.1 * r, 4 * r], Rt);
    P.limb(m.skin, at(0, 10, 0), at(0, 12, 0.2), 2.1 * r);
    if (W.fat) {
      P.ell(m.body, at(0, 3.5, 2.9), [9.2, 7, 7.8], Rt);
      P.ell(m.low, at(0, -0.8, 0.8), [7.4, 3.5, 6.2], Rt);
      P.ell(m.skin, hd(0, -4.6, 1.2), [6.5, 3.5, 5.7], Rh);
    }
    P.ell(m.skin, hc, [7.5 * k, 7 * k, 6.8 * k], Rh);
    P.ell(m.skin, hd(-7.4, -1, -0.4), [1.3 * k, 1.9 * k, 1.3 * k], Rh);
    P.ell(m.skin, hd(7.4, -1, -0.4), [1.3 * k, 1.9 * k, 1.3 * k], Rh);
    J.face = () => {
      const f = ap(Rh, [0, -0.05, 1]),
        eye = { w: m.white, k: m.pupil, c: m.iris, b: m.blush, m: m.mouth, n: m.skin },
        n = (g) => ap(Rh, [g * 0.4, 0, 0.92]);
      for (const g of [-1, 1]) {
        P.stamp(hd(g * 5, -4, 4.8), ap(Rh, [g * 0.66, 0, 0.75]), ['b'], eye);
        if (q.blink) P.stamp(hd(g * 2.8, -2.2, 6.5), n(g), ['kk'], eye);
        else P.stamp(hd(g * 2.8, -1.7, 6.5), n(g), ['wk', 'kk', 'kc'], eye);
      }
      P.stamp(hd(0, -4.7, 5.6), f, q.shout ? ['mm', 'mm'] : ['m'], eye);
    };
    return J;
  }
  const flow = (P, id, J, from, len, w, q, o = {}) => {
    // cloth or hair that trails behind, in four short pieces
    let p = J(...from),
      a = o.a || 12;
    const n = o.n || 4;
    for (let i = 0; i < n; i++) {
      const sw = a + (q.sway || 0) * (i + 1) * 0.5 + (q.fl || 0) * sin(i * 1.3 + (q.ph || 0)),
        d = [(q.side || 0) * i * 0.15, (-cos(sw * D) * len) / n, (-sin(sw * D) * len) / n],
        e = add(p, d);
      if (o.flat)
        P.box(
          id,
          add(
            p,
            d.map((v) => v / 2),
          ),
          [lerp(w, o.w2 ?? w, i / n), (len / n) * 0.62, 0.8],
          RX(sw),
        );
      else P.limb(id, p, e, lerp(w, o.w2 ?? w, i / n), lerp(w, o.w2 ?? w, (i + 1) / n));
      p = e;
    }
    return p;
  };
  const cap = (P, id, J, r, cut, up = 0) =>
    P.ell(
      id,
      J.hd(0, 0.9 + up, -0.6),
      r.map((v) => (v + 0.65) * J.k),
      J.Rh,
      cut,
    );

  const FACE = { white: '#ffffff', pupil: '#2a1b33', blush: '#e98a78', mouth: '#8e3f3d' };
  const HERO = {
    warden: {
      cell: 72,
      foot: 11,
      W: { broad: 2.6, fat: 1 },
      mats: {
        ...FACE,
        skin: '#e9b48c',
        iris: '#6b4a2e',
        hair: '#5a3d2e',
        arm: '#3d69a8',
        shine: ['#fff1dc', { flat: 1 }],
        leather: '#6b4630',
        cuff: '#d9a53c',
        hand: '#6b4a3a',
        leg: '#4a4f6b',
        boot: '#5b4438',
        body: '#3d69a8',
        low: '#34548a',
        steel: ['#aebccd', { shine: 1 }],
        weapon: ['#cfdae6', { shine: 1 }],
        gold: ['#e6b23e', { shine: 1 }],
        cape: '#b0303f',
        plume: '#e0485a',
        plate: ['#8fa0b6', { shine: 1 }],
        glow: ['#ffcf5a', { glow: 1 }],
      },
      stand: { rp: 14, ro: 34, re: 40, rw: 34, lp: 40, lo: 32, le: 40, wide: 3.6 },
      wear(P, m, q, J) {
        flow(P, m.cape, J.at, [0, 9.4, -4.4], 16, 6.6, q, { flat: 1, a: 9, w2: 8 });
        for (const g of [-1, 1]) P.ell(m.plate, J.at(g * 8.3, 9.4, 0), [4, 3.1, 3.9], J.Rt);
        let last = null;
        for (let i = -6; i <= 6; i++) {
          const an = i * 17 * D,
            p = J.at(sin(an) * 8.9, 0.8 - cos(an) * 0.6, 2.3 + cos(an) * 7.7);
          if (last) P.limb(m.leather, last, p, 1.15);
          last = p;
        }
        P.box(m.gold, J.at(0, 0.3, 10.4), [2, 1.8, 0.7], J.Rt);
        P.limb(m.leather, J.at(-6.4, 9.6, 3.4), J.at(5.6, 2.6, 9.2), 0.9);
        for (const g of [-1, 1]) P.limb(m.hair, J.hd(g * 4.4, 1.5, 6.1), J.hd(g * 1.7, 1, 7), 0.62);
        P.stamp(J.hd(-2.6, 4.9, 4.9), ap(J.Rh, [-0.3, 0.6, 0.7]), ['ss.', 's..'], { s: m.shine });
        J.face();
        const w = J.r,
          up = (d) => add(w.ha, ap(w.Rw, [0, 0, d]));
        P.limb(m.hand, up(-2), up(2), 1);
        P.box(m.gold, up(2.6), [3.1, 0.9, 0.8], w.Rw);
        P.box(m.weapon, up(9.6), [1.5, 0.7, 6.8], w.Rw);
        P.box(m.weapon, up(16.8), [0.8, 0.6, 1.2], w.Rw);
        const s = J.l,
          c = add(s.ha, ap(J.Rt, [2.6, 0.2, 3.4])),
          R = mm(J.Rt, RY(q.shy ?? 14));
        P.ell(m.steel, c, [6.6, 7.7, 1.8], R);
        P.ell(m.body, add(c, ap(R, [0, 0, 0.7])), [5.3, 6.4, 1.7], R);
        P.ell(m.gold, add(c, ap(R, [0, 0.2, 1.4])), [2.4, 3, 1.5], R);
        P.ell(m.glow, add(c, ap(R, [0, 0.2, 2.1])), [1.3, 1.9, 1.3], R);
      },
      atk: [
        [0, {}],
        [0.2, { rp: 158, ro: 24, re: 40, rw: -30, tw: -34, ln: -8, z: -2, bob: -0.6, ls: 16, rs: -14 }],
        [0.38, { rp: 62, ro: 0, re: 8, rw: 74, tw: 34, ln: 20, z: 5, bob: -2, ls: 34, rs: -28, rk: 20 }],
        [0.62, { rp: 26, ro: -8, re: 10, rw: 88, tw: 42, ln: 18, z: 5, bob: -2, ls: 34, rs: -28, rk: 20 }],
        [1, {}],
      ],
      cast: [
        [0, {}],
        [0.3, { rp: 176, ro: 14, re: 4, rw: 0, ln: -10, hp: -12, lp: 70, bob: 1 }],
        [0.72, { rp: 176, ro: 14, re: 4, rw: 0, ln: -10, hp: -12, lp: 70, bob: 1 }],
        [1, {}],
      ],
    },
    archer: {
      cell: 72,
      foot: 11,
      W: {},
      mats: {
        ...FACE,
        skin: '#f0bd93',
        iris: '#3e8f56',
        hair: '#d8703a',
        arm: '#e9dfc2',
        cuff: '#7c5236',
        hand: '#7c5236',
        leg: '#6a5a4a',
        boot: '#7c5236',
        body: '#4f9a58',
        low: '#3f7d49',
        leather: '#8f6039',
        weapon: ['#a5703c', { shine: 1 }],
        string: '#f5efe0',
        gold: ['#e6c45a', { shine: 1 }],
        hood: '#3c7a4a',
        feather: '#fbf7ea',
        plate: '#6fb06a',
        glow: ['#fff0b8', { glow: 1 }],
      },
      stand: { rp: 18, ro: 10, re: 34, lp: 34, lo: 12, le: 26, wide: 2.4, hy: -6 },
      wear(P, m, q, J) {
        P.limb(m.hood, J.at(-4.4, 10.4, -1.4), J.at(4.4, 10.4, -1.4), 2.7);
        P.ell(m.hood, J.at(0, 9.4, -3.8), [4.4, 3.6, 2.6], J.Rt);
        P.ell(m.plate, J.at(6.1, 9, 0), [3, 2.4, 3], J.Rt);
        P.limb(m.leather, J.at(-4.6, 9, 3), J.at(4.4, 1.6, 3.2), 0.95);
        P.limb(m.leather, J.at(-4.4, 1.4, 1.8), J.at(4.4, 1.4, 1.8), 1.3);
        const qa = J.at(-3.4, 1.6, -4.8),
          qb = J.at(3.6, 10.6, -5.6);
        P.limb(m.leather, qa, qb, 2.1, 2.5);
        for (const g of [-1, 0, 1]) {
          const a = add(qb, ap(J.Rt, [g * 1.4, 0.4, -g * 0.6]));
          P.limb(m.string, a, add(a, ap(J.Rt, [1.3, 3.2, 0])), 0.5);
          P.ell(m.feather, add(a, ap(J.Rt, [1.4, 3.6, 0])), [0.9, 1.7, 0.9], J.Rt);
        }
        cap(P, m.hair, J, [7.9, 7.6, 7.6], (u) => (u[2] > 0.16 && u[1] < 0.3) || u[1] < -0.62);
        P.ell(m.hair, J.hd(-3.4, 4.6, 5.1), [3.6, 1.8, 2], mm(J.Rh, RZ(24)));
        P.ell(m.hair, J.hd(2.6, 5.2, 5.1), [3.8, 1.5, 1.9], mm(J.Rh, RZ(-16)));
        P.limb(m.hair, J.hd(-7, 1, 2.4), J.hd(-6.8, -4.4, 2.6), 1.3, 0.8);
        P.limb(m.hair, J.hd(7, 1, 2.4), J.hd(6.8, -4.4, 2.6), 1.3, 0.8);
        P.ell(m.gold, J.hd(0, 3.8, -7.3), [2, 1.6, 1.6], J.Rh);
        flow(P, m.hair, J.hd, [0, 3.4, -8], 14, 2.7, q, { a: 34, w2: 1 });
        J.face();
        const b = J.l,
          f = (x, y, z) => add(b.ha, ap(mm(J.Rt, RY(q.bow ?? 12), RX(q.bt ?? 0)), [x, y, z]));
        let last = null;
        for (let i = -5; i <= 5; i++) {
          const y = i * 1.95,
            p = f(0, y, 1.2 - i * i * 0.17 + (abs(i) === 5 ? 0.8 : 0));
          if (last) P.limb((abs(i) === 5 && i > 0) || i === -4 ? m.gold : m.weapon, last, p, 0.95, 0.95);
          last = p;
        }
        const top = f(0, 9.6, -2.8),
          bot = f(0, -9.6, -2.8),
          mid = q.pull > 0.3 ? J.r.ha : f(0, 0, -2.8);
        P.limb(m.string, top, mid, 0.42);
        P.limb(m.string, bot, mid, 0.42);
        if (q.pull > 0.3) {
          P.limb(m.string, mid, f(0, 0, 5), 0.55);
          P.ell(m.glow, f(0, 0, 5.6), [1.1, 1.1, 1.5]);
        }
      },
      atk: [
        [0, { pull: 0, bow: 12 }],
        [
          0.12,
          { lp: 88, lo: 6, le: 2, rp: 80, ro: 8, re: 20, tw: -46, hy: 40, pull: 1, bow: 46, z: 0, ls: 14, rs: -12 },
        ],
        [
          0.32,
          { lp: 90, lo: 6, le: 0, rp: 86, ro: 62, re: 118, tw: -58, hy: 52, pull: 1, bow: 58, z: -1, ls: 16, rs: -16 },
        ],
        [
          0.36,
          { lp: 90, lo: 6, le: 0, rp: 80, ro: 84, re: 92, tw: -60, hy: 54, pull: 0, bow: 60, z: -2, ls: 16, rs: -16 },
        ],
        [
          0.6,
          { lp: 84, lo: 6, le: 4, rp: 64, ro: 70, re: 70, tw: -48, hy: 42, pull: 0, bow: 48, z: -1, ls: 12, rs: -10 },
        ],
        [1, { pull: 0, bow: 12 }],
      ],
      cast: [
        [0, { pull: 0, bow: 12, bt: 0 }],
        [
          0.3,
          {
            lp: 128,
            lo: 4,
            le: 0,
            rp: 118,
            ro: 50,
            re: 116,
            tw: -50,
            hy: 40,
            hp: -26,
            ln: -10,
            pull: 1,
            bow: 50,
            bt: -38,
          },
        ],
        [
          0.6,
          {
            lp: 128,
            lo: 4,
            le: 0,
            rp: 118,
            ro: 50,
            re: 116,
            tw: -50,
            hy: 40,
            hp: -26,
            ln: -10,
            pull: 1,
            bow: 50,
            bt: -38,
          },
        ],
        [
          0.66,
          {
            lp: 128,
            lo: 4,
            le: 0,
            rp: 90,
            ro: 84,
            re: 80,
            tw: -54,
            hy: 44,
            hp: -26,
            ln: -12,
            pull: 0,
            bow: 52,
            bt: -38,
          },
        ],
        [1, { pull: 0, bow: 12, bt: 0 }],
      ],
    },
    lamp: {
      cell: 72,
      foot: 11,
      W: {},
      mats: {
        ...FACE,
        skin: '#f3c6a2',
        iris: '#9a6a2c',
        hair: '#7a4a30',
        arm: '#e07b32',
        cuff: '#ffd873',
        hand: '#5a4034',
        leg: '#544060',
        boot: '#4a3442',
        body: '#e07b32',
        low: '#bf5f24',
        hat: '#6a4a9c',
        hatd: '#54397f',
        band: ['#ffd25a', { shine: 1 }],
        wood: '#7a5334',
        weapon: ['#4b4458', { shine: 1 }],
        glass: ['#c98a2c', { flat: 1 }],
        plate: '#c9632a',
        scarf: '#5fa3b8',
        glow: ['#ffcf4d', { glow: 1 }],
        core: ['#fff6cf', { glow: 1 }],
      },
      stand: { rp: 26, ro: 34, re: 40, lp: 10, lo: 14, le: 30 },
      wear(P, m, q, J) {
        for (const g of [-1, 1]) flow(P, m.low, J.at, [g * 2.8, 1.6, -1.4], 9, 2.9, q, { a: 6, w2: 3.5, n: 3 });
        P.floor = 4.2;
        P.limb(m.low, J.at(0, 1.4, 0), J.at(0, -5, 0), 4.7, 6);
        P.floor = null;
        P.limb(m.band, J.at(-0.2, 9, 4), J.at(-0.2, -2.6, 4.7), 0.65);
        P.ell(m.plate, J.at(-5.8, 9.2, 0), [3, 2.4, 3], J.Rt);
        P.ell(m.plate, J.at(5.8, 9.2, 0), [3, 2.4, 3], J.Rt);
        P.limb(m.scarf, J.at(-3.4, 11, 1.2), J.at(3.4, 11, 1.2), 2.2);
        P.limb(m.scarf, J.at(2.8, 10.4, 3.2), J.at(3.6, 5.4, 4.4), 1.5, 1.7);
        cap(P, m.hair, J, [7.8, 7.4, 7.5], (u) => (u[2] > 0.1 && u[1] < 0.4) || u[1] < -0.7);
        P.limb(m.hair, J.hd(-6.7, 0, 2.8), J.hd(-6.6, -4.2, 2), 1.7, 1.1);
        P.limb(m.hair, J.hd(6.7, 0, 2.8), J.hd(6.6, -4.2, 2), 1.7, 1.1);
        J.face();
        for (const g of [-1, 1])
          P.stamp(
            J.hd(g * 2.8, -1.7, 6.8),
            ap(J.Rh, [g * 0.42, 0, 0.9]),
            ['gggg', 'g..g', 'g..g', 'g..g', 'gggg'],
            { g: m.glass },
            3.4,
          );
        const H = mm(J.Rh, RX(-15));
        P.ell(m.hatd, J.hd(0, 4.6, -0.6), [12, 1.5, 10.6], H);
        P.ell(m.hat, J.hd(0, 5.3, -0.6), [11.6, 1.2, 10.2], H);
        P.limb(m.hat, J.hd(0, 6, -0.4), J.hd(0, 9.4, -0.8), 6.8, 4.6);
        P.limb(m.hat, J.hd(0, 9, -0.8), J.hd(1.4, 13.4, -2.6), 4.3, 2.1);
        P.limb(m.hat, J.hd(1.4, 13.4, -2.6), J.hd(4.4, 14.6, -4.2), 2, 1);
        P.ell(m.band, J.hd(0, 5.6, -0.1), [7, 1.3, 6.9], H);
        const w = J.r,
          S = mm(J.Rt, RX(q.staff ?? 0), RZ(q.sz ?? 0)),
          up = (x, y, z) => add(w.ha, ap(S, [x, y, z]));
        P.limb(m.wood, up(0, -10, 0), up(0, 16, 0), 0.95);
        P.limb(m.wood, up(0, 16, 0), up(0, 17.6, 3.6), 0.9);
        const L = add(up(0, 17.2, 4.4), [0, -4.4, 0]);
        P.limb(m.weapon, up(0, 17.4, 4.2), add(L, [0, 3.4, 0]), 0.5);
        P.ell(m.weapon, add(L, [0, 2.8, 0]), [2.9, 1.3, 2.9]);
        const g = 1 + q.glow * 0.5;
        P.ell(m.glow, L, [2.6 * g, 2.9 * g, 2.6 * g]);
        P.ell(m.core, add(L, [0, -0.4, 0.7]), [1.5 * g, 1.9 * g, 2.1 * g]);
        P.ell(m.weapon, add(L, [0, -3, 0]), [2.5, 0.9, 2.5]);
      },
      atk: [
        [0, { staff: 0, sz: 0 }],
        [
          0.24,
          { rp: 112, re: 52, ro: 22, staff: -30, sz: 0, tw: -28, ln: -12, lp: 46, le: 40, glow: 1, hp: -6, z: -1 },
        ],
        [
          0.42,
          { rp: 96, re: 6, ro: 4, staff: 52, sz: 0, tw: 24, ln: 18, lp: -20, le: 20, glow: 1.6, z: 3, ls: 26, rs: -22 },
        ],
        [
          0.64,
          { rp: 90, re: 8, ro: 4, staff: 56, sz: 0, tw: 24, ln: 16, lp: -20, le: 20, glow: 0.5, z: 3, ls: 26, rs: -22 },
        ],
        [1, { staff: 0, sz: 0 }],
      ],
      cast: [
        [0, { staff: 0, sz: 0 }],
        [
          0.3,
          { rp: 168, re: 6, ro: 6, lp: 160, le: 10, lo: 26, staff: 0, sz: 0, ln: -12, hp: -20, glow: 2.6, bob: 1.4 },
        ],
        [
          0.75,
          { rp: 168, re: 6, ro: 6, lp: 160, le: 10, lo: 26, staff: 0, sz: 0, ln: -12, hp: -20, glow: 3, bob: 1.8 },
        ],
        [1, { staff: 0, sz: 0 }],
      ],
    },
    // Lukrecia: a goddess in human form who thinks nobody has noticed. Her halo shows and her feet don't quite touch the floor
    mender: {
      cell: 72,
      foot: 11,
      W: {},
      mats: {
        ...FACE,
        skin: '#e2a988',
        iris: '#8a62d6',
        hair: '#d3c8f4',
        arm: '#f6f1fb',
        cuff: ['#f0c95a', { shine: 1 }],
        hand: '#e2a988',
        leg: '#e6dcf3',
        boot: ['#f0c95a', { shine: 1 }],
        body: '#f6f1fb',
        low: '#e6dcf3',
        sash: '#b57ee0',
        hairlo: '#ab9ce0',
        weapon: ['#ffd86a', { glow: 1 }],
        gold: ['#f0c95a', { shine: 1 }],
        halo: ['#ffe9a0', { glow: 1 }],
        plate: '#c594ea',
        glow: ['#fff8dc', { glow: 1 }],
      },
      stand: { rp: 26, ro: 34, re: 40, lp: 30, lo: 4, le: 76, hp: 0, hop: 1.8 },
      wear(P, m, q, J) {
        P.floor = 2.2 + q.hop;
        P.limb(m.low, J.at(0, 1.6, 0), add(J.pel, [0, -7.6 - q.bob, (q.sway || 0) * -0.1]), 4.4, 7);
        P.floor = null;
        P.limb(m.gold, J.at(-4, 2.6, 2.2), J.at(4, 2.6, 2.2), 1.1);
        P.limb(m.sash, J.at(0.4, 2, 4.2), add(J.pel, [0.8, -6 - q.bob, 6.2]), 1.3, 1.8);
        for (const g of [-1, 1]) P.limb(m.plate, J.at(g * 6.2, 8.6, 0), J.at(g * 1, 5.4, 4), 2.4, 1.2);
        P.ell(m.gold, J.at(0, 5.2, 4.8), [1.3, 1.3, 0.9], J.Rt);
        for (const g of [-1, 0, 1])
          flow(P, g ? m.hair : m.hairlo, J.hd, [g * 4, -1, -5.4], 21, 3.6, q, { a: 9, w2: 1.8, n: 5, side: g * 1.4 });
        cap(P, m.hair, J, [7.9, 7.7, 7.6], (u) => (u[2] > 0.16 && u[1] < 0.32) || u[1] < -0.62);
        P.ell(m.hair, J.hd(-3.6, 4.7, 5), [4.2, 1.8, 2], mm(J.Rh, RZ(32)));
        P.ell(m.hair, J.hd(3.6, 4.7, 5), [4.2, 1.8, 2], mm(J.Rh, RZ(-32)));
        for (const g of [-1, 1]) P.limb(m.hair, J.hd(g * 7.4, 1.4, 1.6), J.hd(g * 8, -10, 1.4), 1.6, 0.9);
        for (const g of [-1, 1]) P.limb(m.gold, J.hd(0, 4.6, 7.2), J.hd(g * 6.4, 5.6, 4.2), 0.7);
        P.ell(m.glow, J.hd(0, 4.5, 7.8), [1.2, 1.4, 0.9], J.Rh);
        J.face();
        let last = null;
        for (let i = 0; i <= 18; i++) {
          const a = i * 20 * D,
            p = J.hd(cos(a) * 8.8, 6.2 + sin(a) * 8.8, -5.4);
          if (last) P.limb(m.halo, last, p, 0.75 + q.glow * 0.12);
          last = p;
        }
        const w = J.r,
          S = mm(J.Rt, RX(q.staff ?? 0)),
          up = (x, y, z) => add(w.ha, ap(S, [x, y, z]));
        P.limb(m.gold, up(0, -9, 0), up(0, 11.6, 0), 0.85);
        P.ell(m.gold, up(0, 11.6, 0), [1.6, 1, 1.6], S);
        last = null;
        for (let i = 0; i <= 9; i++) {
          const a = (150 + i * 26.6) * D,
            p = up(cos(a) * 4.2, 16.4 + sin(a) * 4.2, 0);
          if (last) P.limb(m.weapon, last, p, 1.35 - abs(i - 5) * 0.17);
          last = p;
        }
        const g = 1 + q.glow * 0.4;
        P.ell(m.glow, up(0, 17.4, 0), [1.6 * g, 1.6 * g, 1.6 * g]);
      },
      atk: [
        [0, { staff: 0 }],
        [0.26, { rp: 122, re: 30, ro: 16, staff: -14, lp: 90, le: 30, lo: 30, ln: -6, hp: -8, glow: 1.6, bob: 0.8 }],
        [0.44, { rp: 100, re: 6, ro: 4, staff: 34, lp: 98, le: 6, lo: 18, ln: 10, glow: 2, z: 1 }],
        [0.7, { rp: 98, re: 8, ro: 4, staff: 30, lp: 96, le: 8, lo: 18, ln: 8, glow: 1, z: 1 }],
        [1, { staff: 0 }],
      ],
      cast: [
        [0, { staff: 0 }],
        [0.3, { rp: 164, re: 6, ro: 8, lp: 150, le: 14, lo: 34, staff: 0, ln: -10, hp: -18, glow: 3, hop: 5 }],
        [0.75, { rp: 164, re: 6, ro: 8, lp: 150, le: 14, lo: 34, staff: 0, ln: -10, hp: -18, glow: 3.4, hop: 6 }],
        [1, { staff: 0 }],
      ],
    },
    // Liam: a toddler in a duckling-yellow onesie, with a cooking pot for a helmet and a wooden spoon
    dancer: {
      cell: 72,
      foot: 11,
      W: { b: 0.52, r: 0.78, k: 0.9 },
      mats: {
        ...FACE,
        skin: '#f6c9a6',
        iris: '#5a7fc0',
        hair: '#b9793f',
        arm: '#ffcd45',
        cuff: '#fff3cf',
        hand: '#f6c9a6',
        leg: '#ffcd45',
        boot: '#f29a3a',
        body: '#ffcd45',
        low: '#f2b935',
        tummy: '#fff3cf',
        weapon: ['#c98d50', { shine: 1 }],
        grip: '#4a3d4c',
        rim: ['#dfe8f0', { shine: 1 }],
        plate: ['#93a5ba', { shine: 1 }],
        glow: ['#ffe7a0', { glow: 1 }],
      },
      stand: { rp: 34, ro: 66, re: 30, spoon: -6, sz: 24, lp: 20, lo: 50, le: 30, wide: 3.2, ls: 4, rs: -4, hp: -5 },
      wear(P, m, q, J) {
        P.ell(m.low, J.at(0, 0.6, -0.8), [4.7, 3, 4.5], J.Rt);
        P.ell(m.tummy, J.at(0, 4.6, 3.2), [3, 3.1, 2.1], J.Rt);
        P.ell(m.low, J.at(0, 1.6, -8), [1.5, 1.6, 2], J.Rt);
        cap(P, m.hair, J, [7.7, 7.3, 7.3], (u) => (u[2] > 0.1 && u[1] < 0.4) || u[1] < -0.5);
        for (const g of [-1, 1]) P.ell(m.hair, J.hd(g * 7.2, 1.2, 1.4), [1.3, 1.8, 1.6]);
        J.face();
        const H = mm(J.Rh, RZ(-7), RX(-9));
        P.ell(m.plate, J.hd(0.2, 5.6, -0.9), [7.7, 6.1, 7.5], H, (u) => u[1] < -0.2);
        P.ell(m.rim, J.hd(0.2, 5.2, -0.8), [8.3, 1, 8.1], H);
        P.limb(m.hair, J.hd(-0.6, 4, 6.8), J.hd(0.8, 2.6, 7.4), 1, 0.5);
        P.limb(m.plate, J.hd(6.6, 6, -3), J.hd(9, 6.9, -4.4), 1.1);
        P.limb(m.grip, J.hd(9, 6.9, -4.4), J.hd(14, 8.6, -7), 1.3, 1.1);
        const w = J.r,
          S = mm(J.Rt, RZ(q.sz ?? 0), RX(q.spoon ?? 0)),
          up = (y) => add(w.ha, ap(S, [0, y, 0]));
        P.limb(m.weapon, up(-2.4), up(7), 0.9);
        P.ell(m.weapon, up(9.6), [2.5, 3.1, 1.3], S);
      },
      atk: [
        [0, {}],
        [0.18, { rp: 150, ro: 34, re: 30, spoon: -50, sz: 0, lp: 60, lo: 60, tw: -40, ln: -8, z: -2, hy: 24 }],
        [0.36, { rp: 70, ro: 0, re: 4, spoon: 92, sz: 0, lp: 20, lo: 70, tw: 34, ln: 20, z: 6, ls: 40, rs: -34, hy: -20 }],
        [0.52, { rp: 150, ro: 30, re: 30, spoon: -40, sz: 0, lp: 60, lo: 60, tw: -30, ln: -4, z: 6, hop: 3, hy: 18 }],
        [0.7, { rp: 66, ro: 0, re: 4, spoon: 96, sz: 0, lp: 20, lo: 70, tw: 32, ln: 22, z: 8, ls: 34, rs: -30, hy: -16 }],
        [1, {}],
      ],
      cast: [
        [0, {}],
        [0.25, { rp: 166, ro: 34, re: 4, spoon: 0, sz: 10, lp: 166, lo: 34, le: 4, hop: 6, rs: 20, rk: 60, ls: 10, lk: 40, hp: -14 }],
        [0.5, { rp: 40, ro: 92, re: 0, spoon: 0, sz: 84, lp: 40, lo: 92, le: 0, tw: 170, ln: 8, hop: 1 }],
        [0.75, { rp: 40, ro: 92, re: 0, spoon: 0, sz: 84, lp: 40, lo: 92, le: 0, tw: 350, ln: 8, hop: 1 }],
        [0.9, { tw: 360 }],
        [1, { tw: 360 }],
      ],
    },
    // Luka: seven, with a paper crown, a towel for a cape and a bell that is far too big
    bell: {
      cell: 72,
      foot: 11,
      W: { b: 0.76, r: 0.84, k: 0.94 },
      mats: {
        ...FACE,
        skin: '#f0bd93',
        iris: '#7a4a24',
        hair: '#4b3026',
        arm: '#e8483f',
        cuff: '#fff4e2',
        hand: '#f0bd93',
        leg: '#4474bd',
        boot: '#5fb35a',
        body: '#e8483f',
        low: '#4474bd',
        stripe: '#fff4e2',
        weapon: ['#f0c24c', { shine: 1 }],
        bellin: '#8f5f1c',
        wood: '#7a5334',
        crown: ['#ffd84a', { shine: 1 }],
        gem: '#ef5f8e',
        plate: '#5cc3e6',
        glow: ['#fff0b0', { glow: 1 }],
      },
      stand: { rp: 10, ro: 52, re: 26, ring: 8, rz: 44, lp: 8, lo: 30, le: 46, hp: -3 },
      wear(P, m, q, J) {
        P.ell(m.stripe, J.at(0, 5.6, 0), [4.7, 4.8, 3.75], J.Rt, (u) => abs(((u[1] + 1.1) * 2.6) % 1) < 0.5);
        P.ell(m.low, J.at(0, 1.4, 0), [4.4, 3, 3.9], J.Rt);
        P.box(m.low, J.at(0, 5.2, 4.3), [2.5, 2, 0.8], J.Rt);
        for (const g of [-1, 1]) {
          P.limb(m.low, J.at(g * 2.6, 7, 4.8), J.at(g * 3.6, 10.4, 0.6), 0.85);
          P.ell(m.crown, J.at(g * 2.5, 7.2, 5.6), [0.8, 0.8, 0.6]);
        }
        P.limb(m.plate, J.at(-3.8, 10.8, 1.4), J.at(3.8, 10.8, 1.4), 1.6);
        flow(P, m.plate, J.at, [0, 10.2, -4], 13.5, 4.8, q, { flat: 1, a: 12, w2: 6.4 });
        cap(P, m.hair, J, [7.8, 7.5, 7.5], (u) => (u[2] > 0.14 && u[1] < 0.3) || u[1] < -0.55);
        [
          [-4.6, 3.8, 5, -2.6, -2.4, 0.4],
          [-1, 4.6, 6, 1.6, -2.4, 0.7],
          [3.4, 4.2, 5.4, 2.4, -2.2, 0.4],
          [-7, 1, 1, -1.6, -3, 0],
          [7, 1, 1, 1.6, -3, 0],
          [0, 1, -7.4, 1, -4, -1.4],
        ].forEach(([x, y, z, a, b, c]) => P.limb(m.hair, J.hd(x, y, z), J.hd(x + a, y + b, z + c), 1.9, 0.6));
        let last = null;
        const H = mm(RZ(6), RX(-6)),
          cr = (x, y, z) => J.hd(...add([0.4, 6.3, -0.7], ap(H, [x, y, z])));
        for (let i = 0; i <= 18; i++) {
          const a = i * 20 * D,
            p = cr(sin(a) * 6.5, 0, cos(a) * 6.5);
          if (last) P.limb(m.crown, last, p, 1.25);
          last = p;
          if (i < 18 && i % 3 === 0) {
            const o = cr(sin(a) * 6.9, 4.2, cos(a) * 6.9);
            P.limb(m.crown, p, o, 2, 0.5);
          }
        }
        P.ell(m.gem, cr(0, 0.5, 7.6), [1.1, 1.1, 0.8]);
        J.face();
        const w = J.r,
          B = mm(J.Rt, RX(q.ring ?? 0), RZ(q.rz ?? 0)),
          up = (x, y, z) => add(w.ha, ap(B, [x, y, z]));
        P.limb(m.wood, up(0, -2, 0), up(0, 3.4, 0), 1.15);
        P.ell(m.gem, up(0, 3.4, 0), [2, 1, 2], B);
        P.ell(m.weapon, up(0, 6, 0), [3.7, 2.8, 3.7], B);
        P.limb(m.weapon, up(0, 6, 0), up(0, 10.2, 0), 3.7, 4.9);
        P.ell(m.weapon, up(0, 12.4, 0), [6.8, 1.6, 6.8], B);
        P.ell(m.bellin, up(0, 13.2, 0), [5.5, 1.3, 5.5], B);
        P.ell(m.glow, up(0, 13.8, 0), [1.8, 1.9, 1.8], B);
      },
      atk: [
        [0, {}],
        [0.2, { rp: 150, re: 50, ro: 34, ring: -40, rz: 0, tw: -30, ln: -10, z: -1 }],
        [0.38, { rp: 98, re: 4, ro: -4, ring: 84, rz: 0, tw: 30, ln: 20, z: 5, ls: 30, rs: -26, bob: -1 }],
        [0.62, { rp: 90, re: 8, ro: -10, ring: 90, rz: 0, tw: 34, ln: 18, z: 5, ls: 30, rs: -26, bob: -1 }],
        [1, {}],
      ],
      cast: [
        [0, {}],
        [0.2, { rp: 168, re: 4, ro: 10, lp: 60, ring: 0, rz: 40, ln: -6, hp: -14, bob: 1 }],
        [0.38, { rp: 168, re: 4, ro: 10, lp: 60, ring: 0, rz: -40, ln: -6, hp: -14, bob: 1 }],
        [0.56, { rp: 168, re: 4, ro: 10, lp: 60, ring: 0, rz: 40, ln: -6, hp: -14, bob: 1 }],
        [0.75, { rp: 168, re: 4, ro: 10, lp: 60, ring: 0, rz: -40, ln: -6, hp: -14, bob: 1 }],
        [1, {}],
      ],
    },
  };
  function heroPose(H, a, t) {
    const S = H.stand,
      s = sin(t * 2 * PI),
      st = pose(S);
    let q;
    const fill = (k) => k.map(([p, o]) => [p, o]);
    if (a === 'idle')
      q = pose(S, {
        bob: (S.bob || 0) + s * 0.45,
        rp: (S.rp || 8) + s * 3,
        lp: (S.lp || 8) - s * 3,
        sway: 4 + s * 5,
        hp: (S.hp || 0) + s * 1.2,
        fl: 5,
        ph: t * 6.28,
        blink: t > 0.8,
      });
    if (a === 'walk') {
      const c = cos(t * 2 * PI);
      q = pose(S, {
        ls: s * 38,
        rs: -s * 38,
        lk: 10 + max(0, c) * 46,
        rk: 10 + max(0, -c) * 46,
        bob: (S.bob || 0) + abs(c) * 1.5 - 0.4,
        ln: (S.ln || 0) + 9,
        tw: s * 9,
        rp: (S.rp || 8) + s * 16,
        lp: (S.lp || 8) - s * 16,
        sway: 34 + s * 6,
        fl: 10,
        ph: t * 6.28,
        hp: -4,
      });
    }
    if (a === 'atk' || a === 'cast') {
      const list = H[a],
        all = new Set(list.flatMap(([, o]) => Object.keys(o))),
        k = list.map(([p, o]) => {
          const f = {};
          all.forEach((n) => (f[n] = o[n] ?? st[n] ?? 0));
          return [p, f];
        });
      q = pose(S, keys(k, t), { sway: 10 + 40 * sin(t * PI), fl: 8, ph: t * 9, shout: t > 0.2 && t < 0.7 });
    }
    if (a === 'hurt')
      q = pose(S, {
        ln: -20 + t * 12,
        hp: -14,
        z: -2.4,
        rp: 40,
        lp: 46,
        ro: 40,
        lo: 40,
        bob: -1,
        sway: -14,
        blink: 1,
        shout: 1,
      });
    // out of energy: sits down tired. Nobody is ever shown hurt
    if (a === 'down') {
      const e = 1 - (1 - t) ** 2;
      return pose(S, {
        bob: -(11 * (H.W.b || 1) - 3.4) * e,
        hop: (S.hop || 0) * (1 - e),
        ls: e * 82,
        rs: e * 88,
        lk: 8,
        rk: 4,
        wide: lerp(S.wide || 2, 3.4, e),
        ln: e * 12,
        hp: e * 24,
        rp: lerp(S.rp || 8, 52, e),
        ro: 30,
        re: 24,
        rw: lerp(S.rw ?? 40, 74, e),
        lp: 30,
        lo: 22,
        le: 24,
        staff: e * 78,
        ring: lerp(S.ring || 0, 82, e),
        rz: (S.rz || 0) * (1 - e),
        sz: (S.sz || 0) * (1 - e),
        spoon: lerp(S.spoon || 0, 80, e),
        sway: 4,
        blink: 1,
      });
    }
    if (a === 'win') {
      const j = abs(sin(t * PI));
      q = pose(S, {
        hop: j * 4.5,
        rp: 172,
        ro: 44,
        re: 0,
        rw: 10,
        lp: 40 + j * 130,
        lo: 48,
        le: 4,
        ln: -6,
        hp: -10,
        ls: j * 14,
        lk: j * 40,
        rk: j * 20,
        sway: 10 - j * 24,
        fl: 8,
        ph: t * 6,
        shout: 1,
        ring: 0,
        rz: S.rz ? 30 : 0,
        staff: 0,
        spoon: 0,
      });
    }
    return q;
  }

  /* ---------- monsters: each draws itself for an animation and a moment 0..1 ---------- */
  const EYE = { eye: ['#ff5a48', { glow: 1 }], hot: ['#ffe9a8', { glow: 1 }] };
  const phase = (a, t) => {
    const s = sin(t * 2 * PI),
      k = {
        s,
        c: cos(t * 2 * PI),
        step: a === 'walk' ? s : 0,
        up: a === 'walk' ? abs(cos(t * 2 * PI)) : (s + 1) * 0.25,
        wind: 0,
        hit: 0,
        fall: 0,
        hurt: a === 'hurt' ? 1 : 0,
      };
    if (a === 'atk' || a === 'cast') {
      k.wind = t < 0.24 ? t / 0.24 : t < 0.36 ? 1 - (t - 0.24) / 0.12 : 0;
      k.hit = t < 0.24 ? 0 : t < 0.36 ? (t - 0.24) / 0.12 : t < 0.6 ? 1 : 1 - (t - 0.6) / 0.4;
    }
    if (a === 'down') k.fall = t;
    return k;
  };
  const MONS = {
    biter: {
      cell: 60,
      foot: 10,
      mats: {
        ...EYE,
        fur: '#8a5bb0',
        dark: '#5d3a80',
        belly: '#b98ad0',
        gum: '#8c2748',
        tooth: '#fff6e0',
        claw: '#e8d9b8',
        horn: '#e8c98a',
      },
      draw(P, m, a, t) {
        const k = phase(a, t),
          op = 8 + k.wind * 40 + k.hit * 6 + (a === 'walk' ? 6 * k.up : 0),
          y = 9 + k.up * 2.6 - k.wind * 1.5 - k.fall * 4,
          R = mm(RY(k.step * 6), RX(-8 * k.wind + 12 * k.hit + k.hurt * -18));
        P.root(RZ(k.fall * 100), [0, k.fall * 3, k.hit * 6 - k.wind * 3 - k.hurt * 3]);
        const at = (x, u, z) => add([0, y, 0], ap(R, [x, u, z]));
        for (const g of [-1, 1]) {
          const z = g * k.step * 4;
          P.limb(m.dark, [g * 4, y - 3, 0], [g * 4.4, 2.4 + max(0, g * k.c) * (a === 'walk' ? 3 : 0), z], 2.4, 1.9);
          P.ell(m.dark, [g * 4.4, 1.6 + max(0, g * k.c) * (a === 'walk' ? 3 : 0), z + 1.2], [2.6, 1.6, 3.4]);
          P.ell(m.claw, [g * 4.4, 1.2 + max(0, g * k.c) * (a === 'walk' ? 3 : 0), z + 4], [2, 0.9, 1.2]);
          P.limb(m.dark, at(g * 7.6, 0, 2), at(g * 9.6, -1.6 + k.wind * 5, 5.4), 1.8, 1.4);
          P.limb(m.horn, at(g * 4.8, 6.4, -0.4), at(g * 8.6, 13.4 - k.hurt * 3, -2), 2.1, 0.7);
          P.limb(m.fur, at(g * 4, 5.6, -0.6), at(g * 5.8, 9, -1), 2.8, 2.2);
        }
        const U = mm(R, RX(-op * 0.55)),
          L = mm(R, RX(op * 0.5));
        P.ell(m.fur, at(0, 1.6, -0.4), [9.4, 7.4, 8.4], U, (u) => u[2] > 0.28 && u[1] < -0.2);
        P.ell(m.belly, at(0, -1.6, 0), [8.8, 5.6, 8.2], L, (u) => u[1] > 0.35);
        P.ell(m.gum, at(0, 0.1, -0.2), [7.8, 4.8, 7.2], R);
        for (let i = -3; i <= 3; i++) {
          const an = i * 21 * D,
            X = sin(an) * 7.9,
            Z = cos(an) * 7.5;
          P.limb(
            m.tooth,
            add([0, y, 0], ap(U, [X, 1.4, Z])),
            add([0, y, 0], ap(U, [X * 0.97, -1.4 - (i % 2 ? 0.4 : 1.2), Z])),
            1,
            0.5,
          );
          if (i % 2 === 0 || op > 20)
            P.limb(
              m.tooth,
              add([0, y, 0], ap(L, [X * 0.92, -1.2, Z * 0.95])),
              add([0, y, 0], ap(L, [X * 0.9, 0.9, Z * 0.92])),
              0.9,
              0.4,
            );
        }
        let p = at(0, 1, -7);
        for (let i = 0; i < 4; i++) {
          const e = add(p, [sin(t * 6.28 + i) * 1.3, 0.9 + i * 0.3, -2]);
          P.limb(m.dark, p, e, 1.6 - i * 0.3, 1.4 - i * 0.3);
          p = e;
        }
        P.ell(m.horn, p, [1.5, 1.8, 1.5]);
        for (const g of [-1, 1])
          P.stamp(
            add([0, y, 0], ap(U, [g * 3.7, 5.2, 7])),
            ap(U, [g * 0.35, 0.3, 0.9]),
            g < 0 ? ['ee.', 'heh', '.ee'] : ['.ee', 'heh', 'ee.'],
            { e: m.eye, h: m.hot },
            3.4,
          );
      },
    },
    moth: {
      cell: 72,
      foot: 12,
      mats: {
        ...EYE,
        wing: '#a898c4',
        wingd: '#76668f',
        spot: ['#f0a94a', { glow: 1 }],
        body: '#6d5d84',
        fluff: '#efe6d6',
        leg: '#4a3d5e',
      },
      draw(P, m, a, t) {
        const k = phase(a, t),
          f = a === 'down' ? 60 : sin(t * 2 * PI) * 46 + 8,
          y = 13 + cos(t * 2 * PI) * 1.4 - k.fall * 10;
        P.root(mm(RZ(k.fall * 60), RX(20 - k.wind * 26 + k.hit * 30)), [0, y, k.hit * 6 - k.wind * 3]);
        for (const g of [-1, 1]) {
          const W = mm(RZ(g * f), RY(g * -14)),
            w = (x, u, z) => ap(W, [g * x, u, z]);
          P.ell(m.wing, w(9.6, 1.4, 2.6), [8.6, 0.9, 6.6], mm(W, RY(g * 24)));
          P.ell(m.wingd, w(12.6, 1.3, 4.4), [5.6, 0.85, 4.6], mm(W, RY(g * 24)));
          P.ell(m.spot, w(12, 1.9, 4.2), [2.1, 0.9, 2.1], W);
          P.ell(m.wing, w(7.4, 0.2, -5.6), [6, 0.9, 5.4], mm(W, RY(g * -30)));
          P.ell(m.wingd, w(9.4, 0.3, -7.4), [3.2, 0.85, 2.8], W);
          P.limb(m.fluff, [g * 1.6, 3.2, 6], [g * 5.4, 8.6, 9], 0.7, 0.5);
          P.limb(m.fluff, [g * 5.4, 8.6, 9], [g * 7.4, 8.4, 10.6], 0.9, 0.5);
          for (let i = 0; i < 2; i++) P.limb(m.leg, [g * 2, -2, 1 - i * 3], [g * 3.4, -6.4, 2 - i * 4], 0.6);
        }
        P.limb(m.body, [0, 0.4, 0], [0, -2.4, -9.6], 3.5, 1.7);
        for (let i = 0; i < 3; i++)
          P.ell(m.wingd, [0, -0.6 - i * 0.9, -3 - i * 2.6], [3.2 - i * 0.5, 3.2 - i * 0.5, 0.8]);
        P.ell(m.fluff, [0, 0.8, 2], [4.4, 4, 3.4]);
        P.ell(m.body, [0, 1.6, 5.4], [3.7, 3.4, 3.3]);
        for (const g of [-1, 1]) {
          P.ell(m.eye, [g * 2.5, 2, 6.8], [1.8, 2, 1.7]);
          P.ell(m.hot, [g * 2.6, 2.7, 7.9], [0.8, 0.8, 0.8]);
        }
      },
    },
    brute: {
      cell: 88,
      foot: 12,
      mats: {
        ...EYE,
        bark: '#7d6350',
        dark: '#574237',
        pale: '#a58a68',
        moss: '#7fa04a',
        ember: ['#ff8a35', { glow: 1 }],
        leaf: '#a5bf56',
      },
      draw(P, m, a, t) {
        const k = phase(a, t),
          y = 17 + k.up * 1.6 - k.hit * 2,
          ln = 10 - k.wind * 26 + k.hit * 30 - k.hurt * 14,
          R = mm(RY(k.step * 8), RX(ln));
        P.root(RX(-k.fall * 86), [0, k.fall * 4, k.hit * 5 - k.wind * 2]);
        const at = (x, u, z) => add([0, y, 0], ap(R, [x, u, z]));
        for (const g of [-1, 1]) {
          const s = g * k.step,
            kn = [g * 5.6, 8, 1 + s * 3],
            ft = [g * 6, 2.2 + max(0, g * k.c) * (a === 'walk' ? 3 : 0), s * 6];
          P.limb(m.dark, [g * 4.6, y - 1, 0], kn, 4.4, 3.7);
          P.limb(m.bark, kn, ft, 3.6, 4);
          P.ell(m.dark, add(ft, [0, -0.6, 1.8]), [4.2, 2, 4.8]);
          for (let i = -1; i < 2; i++)
            P.limb(m.pale, add(ft, [i * 2.6, -0.8, 5]), add(ft, [i * 3.2, -1.4, 7.4]), 1, 0.6);
        }
        P.ell(m.bark, at(0, 6, 0), [11, 10.4, 8.2], R);
        P.ell(m.dark, at(0, -1, 0.4), [8.2, 5.6, 7], R);
        P.ell(m.moss, at(-4, 13.6, -2.4), [7.6, 3.4, 6], mm(R, RZ(16)));
        P.ell(m.moss, at(6.4, 12.4, -1), [5, 2.9, 4.6], mm(R, RZ(-20)));
        for (const [x1, y1, x2, y2] of [
          [-3, 8, 0, 4],
          [0, 4, 3.6, 5.4],
          [0, 4, -1, -1],
          [3.6, 5.4, 6, 9],
        ])
          P.limb(m.ember, at(x1, y1, 7.5 - abs(x1) * 0.2), at(x2, y2, 7.7 - abs(x2) * 0.24), 0.8);
        for (const g of [-1, 1]) {
          const li = k.wind * 128 + k.hit * 50 - g * k.step * 22,
            A = mm(R, RZ(g * (14 + k.wind * 8)), RX(-14 - li)),
            sh = at(g * 10.6, 10, 0),
            el = add(sh, ap(A, [g * 1.2, -9, 0])),
            F = mul(A, RX(-24 + k.hit * 14)),
            fi = add(el, ap(F, [0, -9.4, 0]));
          P.limb(m.bark, sh, el, 4.4, 3.4);
          P.limb(m.dark, el, fi, 3.2, 4.4);
          P.ell(m.bark, fi, [5.2, 5, 5.2]);
          P.ell(m.pale, add(fi, ap(F, [0, -3, 1.6])), [3.8, 2.6, 3.8]);
          P.limb(m.pale, el, add(el, ap(A, [g * 2, 3.4, -3.6])), 1.3, 0.5);
        }
        const h = at(0, 16, 5),
          hd = (x, u, z) => add(h, ap(R, [x, u, z]));
        P.ell(m.bark, h, [6.2, 6, 5.8], R);
        P.ell(m.dark, hd(0, -3.4, 1.4), [5, 3.2, 4.8], R);
        P.limb(m.pale, hd(-3, 4.6, 0), hd(-6.8, 11, -1.4), 1.5, 0.8);
        P.limb(m.pale, hd(-5.2, 8, -0.8), hd(-9, 9.4, 0), 1, 0.6);
        P.limb(m.pale, hd(3, 4.6, 0), hd(5.6, 9.6, -2), 1.4, 0.7);
        P.ell(m.leaf, hd(5.8, 10.6, -2), [2.6, 1.6, 2.2]);
        P.ell(m.leaf, hd(-9.4, 10, 0), [2.2, 1.5, 2]);
        P.limb(m.dark, hd(-4.6, 2.4, 4.6), hd(4.6, 2.4, 4.6), 1.6);
        for (const g of [-1, 1])
          P.stamp(hd(g * 2.7, 0.2, 5.7), ap(R, [g * 0.3, 0, 0.95]), ['eee', 'ehe'], { e: m.ember, h: m.hot }, 3.6);
        P.stamp(hd(0, -4, 6), ap(R, [0, 0, 1]), ['k.k.k', 'kkkkk'], { k: m.ember }, 3.6);
      },
    },
    spitter: {
      cell: 64,
      foot: 10,
      mats: {
        ...EYE,
        skin: '#4fa068',
        dark: '#2f6b4a',
        belly: '#d6e58a',
        bulb: ['#d7f05c', { glow: 1 }],
        spot: '#e07a9a',
        mouth: '#5a2140',
        toe: '#a9d08a',
      },
      draw(P, m, a, t) {
        const k = phase(a, t),
          pf = 1 + k.wind * 0.55 + (a === 'idle' ? max(0, k.s) * 0.14 : 0),
          y = 8 + k.up * 2 - k.fall * 3,
          R = RX(-10 - k.wind * 18 + k.hit * 26 - k.hurt * 14);
        P.root(RZ(-k.fall * 150), [0, k.fall * 12, k.hit * 3 - k.wind * 2]);
        const at = (x, u, z) => add([0, y, 0], ap(R, [x, u, z]));
        for (const g of [-1, 1]) {
          P.limb(m.skin, [g * 6, y - 1, -4], [g * 10, 5.6 + k.up, -2 - g * k.step * 2], 3.7, 2.8);
          P.limb(m.dark, [g * 10, 5.6 + k.up, -2], [g * 9, 1.6, -4.4], 2.3, 1.9);
          P.ell(m.toe, [g * 9.8, 1.3, -1.4 + g * k.step * 3], [2.7, 1.2, 3.8]);
          P.limb(m.skin, at(g * 6, -1.6, 4), [g * 7.2, 2, 6.4 - g * k.step * 3], 2.1, 1.7);
          P.ell(m.toe, [g * 7.4, 1.2, 7.6 - g * k.step * 3], [2.4, 1.1, 2.4]);
          P.ell(m.skin, at(g * 4.6, 8.2, 4.4), [3.4, 3.4, 3.4]);
          P.ell(m.eye, at(g * 5, 8.7, 6.2), [2.4, 2.4, 2.1]);
          P.stamp(at(g * 5.2, 8.7, 8.3), ap(R, [g * 0.3, 0.1, 0.9]), ['hk', 'kk'], { k: m.mouth, h: m.hot }, 3);
        }
        P.ell(m.skin, at(0, 1.8, -0.8), [9.2, 7.4, 9], R);
        P.ell(m.belly, at(0, -1.6 * pf, 5.6), [6.8 * pf, 4.6 * pf, 4.6 * pf], R);
        P.limb(m.mouth, at(-6.4, 3.2, 6.4), at(0, 2.6, 9), 0.8);
        P.limb(m.mouth, at(0, 2.6, 9), at(6.4, 3.2, 6.4), 0.8);
        if (k.hit > 0.3) P.ell(m.mouth, at(0, 2.6, 8), [3.4, 2.8, 2.4], R);
        [
          [-4, 7.4, -3.6, 2.5],
          [3.4, 7.8, -5, 2.9],
          [0, 9, -1.2, 2.1],
          [-1, 6.4, -8, 2.3],
          [6.8, 5, -4, 1.9],
        ].forEach(([x, u, z, r], i) => {
          const g = r * (1 + (i % 2 ? k.s : -k.s) * 0.08 + k.wind * 0.3);
          P.ell(m.dark, at(x, u - 1, z), [r + 0.7, r * 0.7, r + 0.7]);
          P.ell(m.bulb, at(x, u, z), [g, g, g]);
        });
        P.ell(m.spot, at(-6.6, 4.4, 1.6), [1.7, 1.2, 1.7]);
        P.ell(m.spot, at(7.2, 3, 0.6), [1.6, 1.4, 1.7]);
      },
    },
    shade: {
      cell: 72,
      foot: 11,
      mats: {
        eye: ['#7ff0ff', { glow: 1 }],
        hot: ['#f0ffff', { glow: 1 }],
        cloak: '#3f4a7c',
        dark: '#262b50',
        in: '#0f1024',
        blade: ['#c6d6ff', { shine: 1 }],
        hand: '#8fa0d8',
        trim: '#7c8ad0',
      },
      draw(P, m, a, t) {
        const k = phase(a, t),
          y = 15 + k.s * 1.2 - k.fall * 11,
          ln = 14 - k.wind * 26 + k.hit * 34 - k.hurt * 20 + (a === 'walk' ? 14 : 0),
          R = RX(ln);
        P.root(RY(k.wind * -26 + k.hit * 30), [0, 0, k.hit * 7 - k.wind * 3]);
        const at = (x, u, z) => add([0, y, 0], ap(R, [x, u, z])),
          sq = 1 - k.fall * 0.7;
        let p = at(0, 6, 0);
        for (let i = 0; i < 7; i++) {
          const e = [
            sin(t * 6.28 + i * 0.8) * i * 0.28,
            max(1.6, y + 6 - (i + 1) * 2.7),
            -i * (a === 'walk' ? 1.6 : 0.7) - i * i * 0.06,
          ];
          P.limb(
            i > 3 ? m.dark : m.cloak,
            p,
            e,
            (5.4 + i * 0.25) * sq,
            (5.6 + i * 0.2 - (i > 4 ? (i - 4) * 1.5 : 0)) * sq,
          );
          p = e;
        }
        for (let i = 0; i < 5; i++) {
          const an = i * 72 * D + 0.4;
          P.limb(
            m.dark,
            add(p, [cos(an) * 3, 1.4, sin(an) * 3]),
            add(p, [cos(an) * 4.2, -1 + sin(t * 6.28 + i) * 0.8, sin(an) * 4 - 2]),
            1.3,
            0.5,
          );
        }
        P.ell(m.trim, at(0, 9.4, 0), [7, 2.5, 5.6], R);
        const h = at(0, 14.4, 1),
          hd = (x, u, z) => add(h, ap(R, [x, u, z]));
        P.ell(m.cloak, h, [7, 7.6, 7], R, (u) => u[2] > 0.35 && u[1] < 0.45 && abs(u[0]) < 0.72);
        P.ell(m.in, hd(0, -0.6, 0.6), [5.8, 6, 5.4], R);
        P.limb(m.cloak, hd(0, 6, -2.4), hd(0, 8.4, -7.6), 3.4, 1.2);
        for (const g of [-1, 1])
          P.stamp(
            hd(g * 2.5, -0.2, 6),
            ap(R, [g * 0.25, 0, 0.95]),
            g < 0
              ? ['e..', 'hee', '.ee']
                  .map((r) => r.split('').reverse().join(''))
                  .map((r) => r.split('').reverse().join(''))
              : ['..e', 'eeh', 'ee.'],
            { e: m.eye, h: m.hot },
            5,
          );
        for (const g of [-1, 1]) {
          const A = mm(R, RZ(g * (30 + k.wind * 40 - k.hit * 34)), RX(-40 - k.wind * 70 - k.hit * 50)),
            sh = at(g * 6, 8, 0),
            ha = add(sh, ap(A, [0, -9, 0]));
          P.limb(m.cloak, sh, ha, 2.7, 3);
          P.ell(m.hand, add(ha, ap(A, [0, -1.6, 0])), [1.8, 1.8, 1.8]);
          for (const s of [-1, 0, 1]) {
            const b = add(ha, ap(A, [s * 1.4, -2.4, 0.4])),
              e = add(b, ap(A, [s * 2, -5.4, 1.2]));
            P.limb(m.blade, b, e, 0.9, 0.6);
            P.limb(m.blade, e, add(e, ap(A, [-s * 0.4, -3, 2.4])), 0.6, 0.4);
          }
        }
      },
    },
    digger: {
      cell: 68,
      foot: 10,
      mats: {
        ...EYE,
        fur: '#a87848',
        dark: '#6e4a30',
        shell: ['#6f7c94', { shine: 1 }],
        shelld: '#4c566e',
        claw: ['#f4ead0', { shine: 1 }],
        nose: '#f08a9c',
        lens: ['#ffd36a', { glow: 1 }],
      },
      draw(P, m, a, t) {
        const k = phase(a, t),
          y = 8.4 + k.up * 1.4 - k.fall * 3,
          R = RX(16 - k.wind * 38 + k.hit * 24 - k.hurt * 16);
        P.root(RZ(k.fall * 170), [0, k.fall * 14, k.hit * 5 - k.wind * 2]);
        const at = (x, u, z) => add([0, y, 0], ap(R, [x, u, z]));
        for (const g of [-1, 1]) {
          P.limb(m.dark, [g * 4.6, y - 2, -4], [g * 5.4, 1.8, -4 + g * k.step * 3], 2.8, 2.3);
          const A = mm(R, RZ(g * (34 + k.wind * 30)), RX(-46 - k.wind * 70 - g * k.step * 30 + k.hit * 24)),
            sh = at(g * 6.4, 1.6, 4),
            ha = add(sh, ap(A, [0, -6.4, 0]));
          P.limb(m.fur, sh, ha, 3, 3.4);
          for (let i = -1; i < 2; i++) {
            const b = add(ha, ap(A, [i * 2, -2, 0.6]));
            P.limb(m.claw, b, add(b, ap(A, [i * 1.2, -5.4, 1.8])), 1.5, 0.6);
          }
        }
        P.ell(m.fur, at(0, 1, 0), [8, 6.6, 10], R);
        for (let i = 0; i < 4; i++)
          P.ell(
            i % 2 ? m.shelld : m.shell,
            at(0, 3.4 - abs(i - 1.4) * 0.6, 3.4 - i * 3.9),
            [8 - abs(i - 1) * 0.9, 5.6, 2.9],
            mm(R, RX(-16 + i * 8)),
          );
        for (let i = 0; i < 3; i++)
          P.limb(m.claw, at(0, 8.4 - i * 0.5, 2 - i * 4), at(0, 11.2 - i, 0.4 - i * 4), 1.3, 0.4);
        P.limb(m.fur, at(0, 0, 8), at(0, -1.4, 13), 5, 2.6);
        P.ell(m.nose, at(0, -1, 15.4), [2.1, 1.9, 1.8]);
        for (let i = 0; i < 5; i++)
          P.limb(m.nose, at(0, -1, 15.6), at(cos(i * 1.257 + t) * 2.8, -1 + sin(i * 1.257 + t) * 2.8, 16.4), 0.8, 0.5);
        for (const g of [-1, 1]) {
          P.ell(m.shelld, at(g * 3.2, 3.2, 10), [2.5, 2.5, 1.6], R);
          P.ell(m.lens, at(g * 3.3, 3.3, 11), [1.8, 1.8, 1.3], R);
        }
        P.limb(m.dark, at(0, 0, -9), at(0, 1.8, -13), 1.5, 0.8);
      },
    },
    queen: {
      cell: 124,
      foot: 18,
      mats: {
        ...EYE,
        skin: '#7a5c9a',
        dark: '#523a72',
        belly: '#d9a8c4',
        slime: ['#8ee06a', { glow: 1 }],
        crown: ['#e8c95a', { shine: 1 }],
        mouth: '#3d1238',
        tooth: '#fff2dc',
        egg: ['#c9f07a', { glow: 1 }],
        spot: '#b07ad0',
      },
      draw(P, m, a, t) {
        const k = phase(a, t),
          br = 1 + k.s * 0.025,
          y = 15 + k.up * 1.2 + k.wind * 3 - k.hit * 2 - k.fall * 8,
          R = RX(-6 - k.wind * 14 + k.hit * 16);
        P.root(RZ(k.fall * 26), [0, 0, k.hit * 5]);
        const at = (x, u, z) => add([0, y, 0], ap(R, [x, u, z]));
        P.ell(m.dark, [0, 6, -6], [23 * br, 8.4, 20]);
        P.ell(m.skin, at(0, 2, -4), [20 * br, 16 * (1 - k.fall * 0.4), 17], R);
        P.ell(m.belly, at(0, -5, 6), [15 * br, 9.6, 10], R);
        for (const g of [-1, 1]) {
          P.limb(m.dark, [g * 15, 9, 6], [g * 20, 3.4, 12 + g * k.step * 3], 5, 3.8);
          for (let i = -1; i < 2; i++)
            P.limb(
              m.belly,
              [g * 20 + i * 2.6, 2.4, 13 + g * k.step * 3],
              [g * 21 + i * 3.4, 1.8, 17 + g * k.step * 3],
              1.6,
              1.2,
            );
        }
        const h = at(0, 17, 5),
          hd = (x, u, z) => add(h, ap(R, [x, u, z])),
          op = 3 + k.wind * 6 + k.hit * 2;
        P.ell(m.skin, h, [14.6, 10, 11.4], R);
        P.ell(m.mouth, hd(0, -3.4, 6.4), [10, op, 6.4], R);
        for (let i = -3; i <= 3; i++)
          P.limb(
            m.tooth,
            hd(i * 2.7, -3.6 + op * 0.8, 11.6 - abs(i) * 0.8),
            hd(i * 2.7, -3.6 + op * 0.8 - 2.4, 11.4 - abs(i) * 0.8),
            1.1,
            0.5,
          );
        P.ell(m.belly, hd(0, -6.4 - op * 0.5, 4.4), [11.6, 3.8, 7.6], R);
        for (const g of [-1, 1]) {
          P.ell(m.skin, hd(g * 8.4, 7, 3), [5, 5, 5]);
          P.ell(m.eye, hd(g * 8.8, 7.6, 5.6), [3.8, 3.8, 3.4]);
          P.stamp(hd(g * 9, 7.8, 9), ap(R, [g * 0.2, 0.1, 0.95]), ['hkk', 'kkk', 'kkk'], { k: m.mouth, h: m.hot }, 5);
        }
        for (let i = 0; i < 5; i++) {
          const an = (i - 2) * 26 * D,
            b = hd(sin(an) * 7, 9.4, cos(an) * 3 - 2);
          P.limb(m.crown, b, add(b, [sin(an) * 1.6, 5 + (i % 2 ? 0 : 2), 0]), 1.9, 0.8);
        }
        P.ell(m.crown, hd(0, 9, -1), [8.4, 1.8, 4.8], R);
        [
          [-9, 13, -9, 4.6],
          [6, 15, -11, 5.4],
          [-1, 13, -17, 4.8],
          [14, 8, -9, 4],
          [-16, 6, -7, 3.8],
        ].forEach(([x, u, z, r], i) => {
          const g = r * (1 + sin(t * 6.28 + i) * 0.06 + k.wind * 0.16);
          P.ell(m.egg, at(x, u, z), [g, g, g]);
          P.ell(m.dark, at(x, u - 2.4, z), [r + 1, r * 0.6, r + 1]);
        });
        P.ell(m.spot, at(13, 8, 5), [3.6, 3, 3]);
        P.ell(m.spot, at(-14, 5, 6), [3.4, 2.8, 3]);
        P.limb(m.slime, hd(-4, -4, 12), hd(-4.4, -9 - k.s, 12.4), 1, 0.7);
        P.limb(m.slime, hd(5, -4, 12), hd(5.2, -7.4 + k.s, 12.4), 0.9, 0.7);
      },
    },
    boss: {
      cell: 136,
      foot: 14,
      mats: {
        eye: ['#ff4a3c', { glow: 1 }],
        hot: ['#ffe0a0', { glow: 1 }],
        robe: '#43335f',
        dark: '#271c3c',
        trim: ['#d9b45a', { shine: 1 }],
        brass: ['#c79a44', { shine: 1 }],
        brassd: '#7a5626',
        bone: '#d9cbb0',
        wood: '#54402f',
        in: '#0c0714',
        smoke: '#6c5a8c',
        wax: '#efe3c6',
      },
      draw(P, m, a, t) {
        const k = phase(a, t),
          y = 30 + k.s * 1 - k.fall * 20,
          ln = 6 - k.wind * 12 + k.hit * 18,
          R = RX(ln),
          sq = 1 - k.fall * 0.5;
        P.root(RY(-k.wind * 24 + k.hit * 22), [0, 0, k.hit * 5]);
        const at = (x, u, z) => add([0, y, 0], ap(R, [x, u, z]));
        P.floor = 1.2;
        let p = at(0, 16, 0);
        for (let i = 0; i < 9; i++) {
          const e = [
            sin(t * 6.28 + i * 0.7) * i * 0.2,
            max(3, y + 16 - (i + 1) * 5.4),
            -i * (a === 'walk' ? 1.3 : 0.5),
          ];
          P.limb(i > 6 ? m.dark : m.robe, p, e, (8.4 + i * 1.15) * sq, (9.5 + i * 1.15) * sq);
          p = e;
        }
        P.floor = null;
        for (let i = 0; i < 9; i++) {
          const an = i * 40 * D;
          P.limb(
            m.dark,
            add(p, [cos(an) * 13, 1, sin(an) * 12]),
            add(p, [cos(an) * 16.4, -1.4 + sin(t * 6.28 + i) * 1, sin(an) * 14.6 - 1]),
            3,
            1,
          );
        }
        P.limb(m.trim, at(-0.4, 12, 9.4), [0, 10, 14.4], 1.6, 1.6);
        P.ell(m.dark, at(0, 15, 0), [15, 5.4, 11], R);
        P.ell(m.trim, at(0, 17.4, 0), [11.4, 2.4, 8.8], R);
        for (let i = 0; i < 5; i++) {
          const an = (i - 2) * 30 * D,
            c = [sin(an) * 13, 1 + abs(i - 2) * -0.8, cos(an) * 10.4];
          const b = at(...c);
          P.limb(m.wax, b, add(b, [0, 4.4, 0]), 1.5);
          P.limb(m.dark, add(b, [0, 5, 0]), add(b, [0, 6, 0]), 0.5);
        }
        const h = at(0, 22.6, 4),
          hd = (x, u, z) => add(h, ap(R, [x, u, z]));
        P.ell(m.in, h, [8.8, 8.4, 8], R);
        P.limb(m.dark, hd(0, -3, -4), hd(0, 3, -4), 9);
        for (const g of [-1, 1])
          P.stamp(
            hd(g * 3.8, -1.6, 7.6),
            ap(R, [g * 0.25, 0, 0.95]),
            g < 0 ? ['ee...', 'ehee.', '.eeee'] : ['...ee', '.eehe', 'eeee.'],
            { e: m.eye, h: m.hot },
            7,
          );
        const HT = mm(R, RX(-20)),
          ht = (x, u, z) => add(hd(0, 6, -1), ap(HT, [x, u, z]));
        P.ell(m.brassd, ht(0, 0.6, 0), [13.4, 1.3, 12.8], HT);
        P.ell(m.brass, ht(0, 1.8, 0), [12.8, 1.5, 12.2], HT);
        for (let i = 0; i < 7; i++)
          P.ell(
            m.brass,
            ht(0, 3 + i * 2.2, 0),
            [
              10.8 - i * 1.05 - (i > 4 ? (i - 4) * 0.8 : 0),
              5.4 - i * 0.3,
              10.4 - i * 1.02 - (i > 4 ? (i - 4) * 0.8 : 0),
            ],
            HT,
          );
        P.ell(m.trim, ht(0, 5.4, 0), [10.6, 1.1, 10.2], HT);
        P.ell(m.trim, ht(0, 19.4, 0), [2.8, 2.8, 2.8]);
        const li = k.wind * 100 + k.hit * 20,
          A = mm(R, RZ(-18), RX(-40 - li)),
          sh = at(-13, 12, 0),
          el = add(sh, ap(A, [0, -9, 0])),
          F = mul(A, RX(-34)),
          ha = add(el, ap(F, [0, -9, 0]));
        P.limb(m.robe, sh, el, 5.4, 4.8);
        P.limb(m.robe, el, ha, 5, 6);
        P.ell(m.bone, add(ha, ap(F, [0, -2, 0])), [3.2, 3.2, 3.2]);
        const W = mm(RX(-k.wind * 40 + k.hit * 72)),
          up = (x, u, z) => add(ha, ap(W, [x, u - 2, z]));
        P.limb(m.wood, up(0, -20, 1), up(0, 22, 1), 1.5);
        P.limb(m.wood, up(0, 22, 1), up(0, 25, 8), 1.4);
        P.limb(m.brass, up(0, 24, 9), up(0, 19.6, 9), 2, 5.4);
        P.ell(m.brassd, up(0, 17.4, 9), [6.6, 1.8, 6.6], W);
        P.ell(m.in, up(0, 16.6, 9), [5.4, 1.4, 5.4], W);
        P.ell(m.trim, up(0, 25.4, 9), [1.8, 1.8, 1.8]);
        const B = mm(R, RZ(26 + k.wind * 20), RX(-46 - k.wind * 40 - k.s * 4)),
          s2 = at(13, 12, 0),
          e2 = add(s2, ap(B, [0, -9, 0])),
          h2 = add(e2, ap(mul(B, RX(-44)), [0, -8, 0]));
        P.limb(m.robe, s2, e2, 5.4, 4.8);
        P.limb(m.robe, e2, h2, 5, 5.6);
        P.ell(m.bone, h2, [2.8, 2.8, 2.8]);
        for (let i = -1; i < 3; i++) {
          const g = add(h2, [i * 1.6 - 0.6, 1, 2.4]);
          P.limb(m.bone, g, add(g, [i * 1, 4.4 - abs(i) * 0.6, 2]), 1.1, 0.6);
        }
        for (let i = 0; i < 3; i++)
          P.ell(m.smoke, add(h2, [sin(t * 6.28 + i * 2) * 2, 5 + i * 3 + ((t * 3 + i) % 1) * 2, 2]), [
            2.4 - i * 0.5,
            2.2 - i * 0.5,
            2.2 - i * 0.5,
          ]);
      },
    },
  };
  /* ---------- dressing up: hats and capes that go on any hero. Each hat is [its three colours, how to draw it] ----------
     h(x, y, z) is a place on the head, H is the way the hat leans */
  const HAT = {
    straw: [['#e8c777', '#c9a14e', '#d8374a'], (P, a, b, c, h, H) => (P.ell(b, h(0, 4.4, -0.6), [12, 1.1, 11.4], H), P.ell(a, h(0, 5, -0.6), [11.6, 1, 11], H), P.ell(a, h(0, 7, -0.6), [6.6, 4, 6.6], H), P.ell(c, h(0, 5.9, -0.6), [7, 1.1, 7], H))],
    flowers: [['#6aa84f', '#ff9db4', '#ffe27a'], (P, a, b, c, h) => { ring(P, a, h, 7.4, 4.4, 1); for (let i = 0; i < 9; i++) { const n = (i / 9) * 6.283; P.ell(i % 2 ? b : c, h(sin(n) * 7.8, 4.8, cos(n) * 7.6 - 0.6), [1.7, 1.5, 1.7]); } }],
    party: [['#58a6e8', '#ffe27a', '#ff6f91'], (P, a, b, c, h) => { P.limb(a, h(0, 5.4, -0.4), h(0, 15, -1.6), 4.8, 0.8); P.ell(c, h(0, 15.4, -1.6), [1.9, 1.9, 1.9]); for (const [x, y, z] of [[-2, 8, 3], [2.4, 7, 3], [0.4, 10.6, 2]]) P.ell(b, h(x, y, z), [1, 1, 0.9]); }],
    bobble: [['#d8433f', '#fff1dc', '#fff1dc'], (P, a, b, c, h, H) => (P.ell(a, h(0, 4.6, -0.6), [8, 6.4, 7.8], H, (u) => u[1] < -0.2), P.ell(b, h(0, 3.8, -0.6), [8.7, 1.6, 8.4], H), P.ell(c, h(0, 11.6, -1), [2.7, 2.7, 2.7]))],
    ears: [['#4a4152', '#ff9db4', '#4a4152'], (P, a, b, c, h) => { ring(P, a, h, 7.6, 3.6, 0.7, 1); for (const g of [-1, 1]) (P.limb(a, h(g * 4.8, 4.6, 0), h(g * 6.4, 10.6, 0), 2.9, 0.5), P.limb(b, h(g * 4.9, 5.4, 1.5), h(g * 6.1, 8.6, 1.1), 1.5, 0.4)); }],
    duck: [['#ffd23f', '#f58a2c', '#2a1b33'], (P, a, b, c, h) => { P.ell(a, h(0, 8, -1), [4.6, 3, 5]); P.limb(a, h(0, 8.6, -5), h(0, 10.4, -6.6), 1.8, 0.6); P.ell(a, h(0, 12, 1.8), [3, 3, 3]); P.ell(b, h(0, 11.4, 5), [1.6, 0.7, 1.4]); for (const g of [-1, 1]) (P.ell(c, h(g * 1.5, 12.8, 4.2), [0.65, 0.8, 0.6]), P.ell(a, h(g * 4.2, 8.4, -1.6), [1.2, 2, 3])); }],
    chef: [['#ffffff', '#e9e4dc', '#ffffff'], (P, a, b, c, h) => { P.limb(b, h(0, 4.8, -0.6), h(0, 8.6, -0.8), 6.4, 6.4); for (let i = 0; i < 6; i++) { const n = i * 1.047; P.ell(a, h(sin(n) * 4, 11, cos(n) * 4 - 0.8), [3.7, 3.3, 3.7]); } P.ell(a, h(0, 12.6, -0.8), [4.4, 3, 4.4]); }],
    frog: [['#63b04e', '#dff0b8', '#2a1b33'], (P, a, b, c, h) => { P.ell(a, h(0, 7.6, -0.4), [5.4, 2.9, 5]); P.ell(b, h(0, 7, 2.6), [3.8, 1.5, 2.4]); for (const g of [-1, 1]) (P.ell(a, h(g * 2.6, 10.6, 1.4), [1.8, 1.9, 1.8]), P.ell(c, h(g * 2.7, 10.9, 2.8), [0.9, 1.1, 0.7]), P.ell(a, h(g * 5.2, 6.4, -1), [1.8, 1.4, 3.2])); }],
    pancakes: [['#e0a458', '#f6d9a0', '#ffe98a'], (P, a, b, c, h, H) => { for (let i = 0; i < 4; i++) (P.ell(b, h((i % 2) * 0.8 - 0.4, 5.6 + i * 2, -0.6), [7.6 - i * 0.3, 1.1, 7.4 - i * 0.3], H), P.ell(a, h((i % 2) * 0.8 - 0.4, 6.3 + i * 2, -0.6), [7.3 - i * 0.3, 0.9, 7.1 - i * 0.3], H)); P.box(c, h(0, 13.8, -0.6), [1.7, 0.9, 1.7]); }],
    top: [['#3a3348', '#2a2436', '#b0303f'], (P, a, b, c, h, H) => (P.ell(b, h(0, 4.8, -0.6), [9.8, 1, 9.4], H), P.limb(a, h(0, 5.4, -0.6), h(0, 14, -1.4), 5.4, 5.9), P.limb(c, h(0, 6.2, -0.6), h(0, 7.4, -0.8), 6, 6))],
    teapot: [['#7fb8d8', '#fff1dc', '#e6b23e'], (P, a, b, c, h) => { P.ell(a, h(0, 9, -0.6), [6, 4.8, 6]); P.ell(b, h(0, 8.6, -0.6), [6.25, 1, 6.25]); P.ell(b, h(0, 13.2, -0.6), [3.2, 1, 3.2]); P.ell(c, h(0, 14.8, -0.6), [1.2, 1.2, 1.2]); P.limb(a, h(5, 8, 0), h(9, 11.6, 0), 1.7, 1); P.limb(b, h(-5.4, 11, -0.6), h(-9, 9.6, -0.6), 0.9); P.limb(b, h(-9, 9.6, -0.6), h(-5.6, 6.6, -0.6), 0.9); }],
    halo: [[['#ffe9a0', { glow: 1 }], '#ffe9a0', '#ffffff'], (P, a, b, c, h) => { let l = null; for (let i = 0; i <= 14; i++) { const n = 0.9 + i * 0.33, p = h(cos(n) * 4.4, 13.6 + sin(n) * 4.4, -0.6); if (l) P.limb(a, l, p, 0.4 + 1.5 * sin((i / 14) * 3.14)); l = p; } }],
    nest: [['#8a6236', '#a87c48', '#9fd0e8'], (P, a, b, c, h) => { ring(P, a, h, 6.4, 5.8, 1.7); ring(P, b, h, 6.8, 7.4, 1.4); P.ell(a, h(0, 6, -0.6), [5.8, 1.6, 5.8]); for (const [x, z] of [[-1.9, 0.6], [2, 0.4], [0, -2.4]]) P.ell(c, h(x, 8.4, z), [1.6, 2, 1.6]); }],
    nightcap: [['#7f74c9', '#f3efff', '#f3efff'], (P, a, b, c, h, H) => { P.ell(b, h(0, 4.2, -0.6), [8.5, 1.6, 8.2], H); P.limb(a, h(0, 5.4, -0.6), h(1, 9.6, -2), 6.8, 4.6); P.limb(a, h(1, 9.6, -2), h(5.6, 11.4, -4), 4, 2.4); P.limb(a, h(5.6, 11.4, -4), h(9.4, 7.6, -5), 2.2, 1.1); P.ell(c, h(9.8, 6.4, -5), [2, 2, 2]); }],
    tower: [['#b9aebf', '#6d4fa0', ['#ffd86a', { glow: 1 }]], (P, a, b, c, h) => { P.limb(a, h(0, 5, -0.6), h(0, 13.4, -0.6), 4.2, 3.6); P.ell(a, h(0, 13.4, -0.6), [4.6, 0.9, 4.6]); P.limb(c, h(0, 14, -0.6), h(0, 15.4, -0.6), 2.2, 2.2); P.limb(b, h(0, 16, -0.6), h(0, 22, -0.6), 4.8, 0.3); P.box(c, h(0, 9, 3), [0.8, 1.3, 0.6]); P.box(c, h(-3.2, 11, 0.6), [0.6, 1, 0.8]); }],
  };
  const ring = (P, id, h, r, y, w, half) => {
    let l = null;
    for (let i = 0; i <= 18; i++) {
      const a = half ? -1.57 + (i / 18) * 3.14 : (i / 18) * 6.283,
        p = half ? h(sin(a) * r, y + cos(a) * 3.4 - 1, -0.4) : h(sin(a) * r, y, cos(a) * r * 0.97 - 0.6);
      if (l) P.limb(id, l, p, w);
      l = p;
    }
  };
  // what a hero takes off to make room: the wizard's hat, the pot, the paper crown, and their own capes
  const OFF = { hat: { lamp: ['hat', 'hatd', 'band'], dancer: ['plate', 'rim', 'grip'], bell: ['crown', 'gem'], mender: ['halo'], archer: ['hood'], warden: ['plume'] }, cape: { warden: ['cape'], bell: ['plate'], archer: ['cape'] } };
  const DRESS = ['dh1', 'dh2', 'dh3', 'dc1', 'dc2'];
  for (const k in HERO) Object.assign(HERO[k].mats, { dh1: '#ffffff', dh2: ['#ffffff', {}], dh3: '#ffffff', dc1: '#ffffff', dc2: ['#ffffff', { glow: 0 }] });
  // the colours for a look, ready to be added to a palette swap. cape is [colour, colour]
  function dressSwap(hat, cape) {
    const o = {};
    if (hat && HAT[hat]) HAT[hat][0].forEach((c, i) => (o[DRESS[i]] = Array.isArray(c) ? c : [c, {}]));
    if (cape) ((o.dc1 = [cape[0], {}]), (o.dc2 = [cape[1], {}]));
    return o;
  }
  // look is 'hat|cape': which shapes to draw. The colours come from the palette
  function wearLook(P, d, type, q, J, look) {
    const [hat, cape] = look.split('|'),
      off = new Set([...((hat && OFF.hat[type]) || []), ...((cape && OFF.cape[type]) || [])].map((n) => d.m[n]).filter(Boolean)),
      was = {};
    for (const f of ['ell', 'limb', 'box']) {
      was[f] = P[f];
      P[f] = (id, ...a) => off.has(id) || was[f].call(P, id, ...a);
    }
    d.wear(P, d.m, q, J);
    for (const f in was) delete P[f];
    if (hat && HAT[hat]) HAT[hat][1](P, d.m.dh1, d.m.dh2, d.m.dh3, J.hd, mm(J.Rh, RX(-6)));
    if (cape) {
      const kid = d.W && d.W.b ? d.W.b : 1,
        w = type === 'warden' ? 6.8 : 5.4 * kid;
      const two = { box: (id, p, s, R) => P.box(id, p, s, R) };
      let n = 0;
      flow({ box: (id, p, s, R) => two.box(n++ % 2 ? d.m.dc2 : d.m.dc1, p, s, R) }, d.m.dc1, J.at, [0, 10, type === 'mender' ? -9.4 : type === 'dancer' ? -7.5 : -4.6], 16 * kid, w, q, { flat: 1, a: 11, w2: w * 1.3, n: 6 });
      P.limb(d.m.dc1, J.at(-4.2, 10.4, 0.6), J.at(4.2, 10.4, 0.6), 1.5);
    }
  }
  const ANIMS = { idle: 8, walk: 8, atk: 10, cast: 10, hurt: 2, down: 7, win: 6 },
    MANIMS = { idle: 8, walk: 8, atk: 10, hurt: 1, down: 7 };
  const DEF = {};
  for (const [k, v] of Object.entries({ ...HERO, ...MONS })) {
    const names = Object.keys(v.mats),
      m = {};
    names.forEach((n, i) => (m[n] = i + 1));
    const an = HERO[k] ? ANIMS : MANIMS,
      start = {};
    let f = 0;
    for (const a in an) {
      start[a] = f;
      f += an[a];
    }
    DEF[k] = { ...v, names, m, hero: !!HERO[k], an, start, frames: f };
  }
  // palette for one figure: 5 steps for each of its materials. swap lets gear or champions recolour it
  function palette(type, swap = {}) {
    const d = DEF[type],
      o = new Uint8Array(32 * 5 * 4);
    d.names.forEach((n, i) => {
      const q = swap[n] || d.mats[n],
        [h, op] = Array.isArray(q) ? q : [q, swap[n] && Array.isArray(d.mats[n]) ? d.mats[n][1] : {}];
      ramp(h, op).forEach((c, s) => {
        o.set([...c, op && (op.glow || op.flat) && s ? (op.glow ? 255 : 128) : 0], (s * 32 + i + 1) * 4);
      });
    });
    return o;
  }
  function draw(P, type, anim, t, dir, pitch, look) {
    const d = DEF[type];
    P.begin(dir * 45, pitch);
    P.soft = d.hero ? d.m.skin : -1;
    if (d.hero) {
      const q = heroPose(d, anim, t),
        J = person(P, d.m, q, d.W);
      if (look && look !== '|') wearLook(P, d, type, q, J, look);
      else d.wear(P, d.m, q, J);
    } else d.draw(P, d.m, anim, t);
    return P.finish();
  }
  const TIME = (a, i, n) => (a === 'idle' || a === 'walk' || a === 'win' ? i / n : a === 'hurt' ? i : i / (n - 1));
  const COLS = 16;
  function sheet(type, look) {
    const d = DEF[type],
      c = d.cell,
      n = d.frames * 8,
      rows = Math.ceil(n / COLS),
      W = COLS * c,
      H = rows * c,
      out = new Uint8Array(W * H * 4),
      P = new Painter(c, c, 1, d.foot);
    let i = 0;
    for (const a in d.an)
      for (let f = 0; f < d.an[a]; f++)
        for (let k = 0; k < 8; k++, i++) {
          const px = draw(P, type, a, TIME(a, f, d.an[a]), k, undefined, look),
            X = (i % COLS) * c,
            Y = floor(i / COLS) * c;
          for (let y = 0; y < c; y++) out.set(px.subarray(y * c * 4, (y + 1) * c * 4), ((Y + y) * W + X) * 4);
        }
    return { W, H, data: out, cell: c, foot: d.foot };
  }
  // a lit still for the panels, any size
  const KL = (() => {
    const l = [-0.5, 0.68, 0.53],
      n = Math.hypot(...l);
    return l.map((v) => v / n);
  })();
  function shade(px, pal, i, img, soft) {
    const id = px[i],
      a = px[i + 3];
    if (!a) return;
    const nx = (px[i + 1] - 128) / 127,
      ny = (px[i + 2] - 128) / 127,
      nz = sqrt(max(0, 1 - nx * nx - ny * ny)),
      l = nx * KL[0] + ny * KL[1] + nz * KL[2],
      s = a < 150 ? 0 : a < 220 ? 1 : l > 0.93 ? 4 : l > 0.66 ? 3 : l > (soft && id === 6 ? -0.25 : 0.18) ? 2 : 1,
      j = (s * 32 + id) * 4;
    img[i] = pal[j];
    img[i + 1] = pal[j + 1];
    img[i + 2] = pal[j + 2];
    img[i + 3] = 255;
  }
  function still(type, { anim = 'idle', t = 0, dir = 7.5, scale = 1, swap, crop, look } = {}) {
    const d = DEF[type],
      w = Math.round(d.cell * scale),
      P = new Painter(w, w, scale, d.foot),
      px = draw(P, type, anim, t, dir, 14, look),
      pal = palette(type, swap),
      c = document.createElement('canvas'),
      [x0, y0, cw, ch] = (crop || [0, 0, 1, 1]).map((v) => Math.round(v * w));
    c.width = cw;
    c.height = ch;
    const g = c.getContext('2d'),
      im = new ImageData(w, w);
    for (let i = 0; i < px.length; i += 4) shade(px, pal, i, im.data, d.hero);
    g.putImageData(im, -x0, -y0);
    return c;
  }
  root.Spr = { HAT, dressSwap, DEF, sheet, palette, still, draw, Painter, COLS, HERO, MONS };
})(typeof window !== 'undefined' ? window : globalThis);
