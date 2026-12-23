/* Pictures for the gear: every item is drawn here pixel by pixel on a 24 x 24 grid, then given a dark outline.
   From Lanternguard's icons.js, with new pictures for Liam's spoons, Luka's bells and the tower's supplies. */
(function () {
  const Z = 24,
    INK = '#21172f',
    mix = (a, b, t) =>
      '#' +
      [1, 3, 5]
        .map((i) =>
          Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t)
            .toString(16)
            .padStart(2, '0'),
        )
        .join('');
  const ramp = (c) => [
    mix(c, '#1d1440', 0.62),
    mix(c, '#2a1b4a', 0.36),
    c,
    mix(c, '#fff6dc', 0.45),
    mix(c, '#ffffff', 0.85),
  ];
  const STEEL = ramp('#b9c6d8'),
    GOLD = ramp('#e8b03a'),
    WOOD = ramp('#9a6238'),
    HIDE = ramp('#7d4a32');
  let P;
  const set = (x, y, c) => {
      if (c && x >= 1 && y >= 1 && x < Z - 1 && y < Z - 1) P[y * Z + x] = c;
    },
    each = (f) => {
      for (let y = 1; y < Z - 1; y++) for (let x = 1; x < Z - 1; x++) set(x, y, f(x, y));
    };
  const disc = (cx, cy, r, f) =>
    each((x, y) => {
      const d = Math.hypot(x - cx, y - cy);
      return d <= r ? f(d, x - cx, y - cy) : 0;
    });
  // weapons lie along the diagonal: s runs from the grip up to the tip, d is the distance to either side
  const diag = (f) => each((x, y) => f(x + 23 - y, x - 23 + y)),
    abs = Math.abs;
  function hilt(g = GOLD, w = 6) {
    diag((s, d) =>
      s >= 3 && s <= 6 && abs(d) <= 2
        ? g[d < 0 ? 3 : 1]
        : s > 6 && s < 14 && abs(d) <= 1
          ? HIDE[s % 4 < 2 ? 1 : 2]
          : s >= 13 && s <= 15 && abs(d) <= w
            ? g[abs(d) > w - 2 ? 1 : d < 0 ? 3 : 2]
            : 0,
    );
  }
  function staff(c) {
    diag((s, d) => (s >= 3 && s <= 34 && abs(d) <= 1 ? c[d < 0 ? 3 : d > 0 ? 1 : 2] : 0));
    diag((s, d) => ((s === 14 || s === 18) && abs(d) <= 1 ? GOLD[2] : 0));
  }
  function bow(c, bulge, a, b, curl = 0) {
    const m = (a + b) / 2,
      h = (b - a) / 2,
      at = (s) => {
        const q = (s - m) / h;
        return -bulge * (1 - q * q) + curl * Math.max(0, abs(q) - 0.72) * -14;
      };
    diag((s, d) => {
      if (s < a || s > b) return 0;
      const o = d - at(s),
        w = 2.3 - (1 * abs(s - m)) / h;
      return abs(o) <= w ? (abs(s - m) < 4 ? HIDE[o < 0 ? 3 : 2] : c[o < -0.6 ? 3 : o > 0.8 ? 1 : 2]) : 0;
    });
    return at;
  }
  const string = (a, b, c = '#f4ecd8') => diag((s, d) => (s > a && s < b && (d === 0 || d === 1) ? c : 0));
  function arrow(head, m = 23) {
    diag((s, d) =>
      abs(s - m) <= 0.5 && d > -19 && d < 9
        ? WOOD[3]
        : d <= -15 && d >= -20 && abs(s - m) <= (d + 20) * 0.7
          ? head[s < m ? 4 : 2]
          : d >= 6 && d < 11 && abs(s - m) <= 2 && abs(s - m) > 0.5
            ? '#e25a4a'
            : 0,
    );
  }
  // clothes are the same on both sides: k is the distance from the middle
  const body = (f) =>
    each((x, y) => {
      const k = Math.floor(abs(x - 11.5));
      return f(k, y, x < 12 ? 1 : 0, x);
    });
  const inBody = (k, y) =>
    y >= 4 &&
    y <= 21 &&
    !(y < 7 && k < 3 - (y > 5 ? 1 : 0)) &&
    (k <= (y > 17 ? 7 : 6) || (y >= 5 && y <= 13 && k <= 9 && k > 6 - (y < 11 ? 6 : 0) && !(y > 10 && k === 7)));
  const heart = (x, y, cx, cy, r) => {
    const k = abs(x - cx),
      t = cy - r * 0.32;
    return Math.hypot(k - r * 0.52, y - t) <= r * 0.57 || (y > t && k <= r * 1.06 - (y - t) * 0.8);
  };
  const D = {
    iron(c) {
      diag((s, d) =>
        s > 15 && s <= 42 && abs(d) <= Math.min(2, 43 - s) ? c[d < -1 ? 4 : d < 0 ? 3 : d === 0 ? 1 : 2] : 0,
      );
      hilt(STEEL, 5);
    },
    moon(c) {
      const m = (s) => -((s - 15) / 27) * ((s - 15) / 27 - 1) * -13;
      diag((s, d) => {
        if (s <= 15 || s > 42) return 0;
        const o = d - m(s) - 1,
          w = Math.min(3.2, 1.6 + (s - 15) * 0.09, (43 - s) * 0.55);
        return abs(o) <= w ? c[o > w - 1.4 ? 4 : o > 0 ? 3 : o > -1.2 ? 2 : 1] : 0;
      });
      hilt(ramp('#c9d4ff'), 5);
      disc(4, 19, 1.5, () => '#7fd0ff');
    },
    thorn(c) {
      diag((s, d) => {
        if (s <= 15 || s > 42) return 0;
        const q = (s - 16) % 7,
          side = Math.floor((s - 16) / 7) % 2 ? 1 : -1,
          w = Math.min(1.6, 43 - s);
        return abs(d) <= w
          ? c[d < 0 ? 4 : d === 0 ? 2 : 1]
          : s < 38 && d * side > 0 && abs(d) <= 5 - q
            ? c[side < 0 ? 3 : 1]
            : 0;
      });
      hilt(ramp('#5c8a3a'), 4);
    },
    yew(c) {
      string(6, 40);
      bow(c, 11, 5, 41);
    },
    long(c) {
      string(3, 43);
      bow(c, 9, 2, 44);
      arrow(STEEL);
      diag((s, d) => ((s <= 4 || s >= 42) && abs(d) <= 1 ? GOLD[2] : 0));
    },
    storm(c) {
      const zig = (s) => [0, 1, 2, 3, 2, 1][s % 6];
      diag((s, d) => (s > 5 && s < 41 && abs(d - zig(s)) <= 1 ? '#fff27a' : 0));
      bow(c, 12, 5, 41, 0.25);
      [
        [19, 15],
        [15, 19],
        [20, 19],
      ].forEach(([x, y]) => {
        set(x, y, '#fff27a');
        set(x + 1, y, '#fffbd0');
      });
    },
    ash(c) {
      staff(WOOD);
      disc(17, 6, 4.4, (d, x, y) => WOOD[x + y < -2 ? 4 : x + y > 2 ? 1 : 2]);
      disc(17, 6, 2.9, (d, x, y) => (x + y < -1 ? '#d9f7b8' : x + y > 2 ? '#4f9a3f' : '#8fd46a'));
      [
        [11, 9],
        [10, 8],
        [11, 8],
        [10, 9],
      ].forEach(([x, y], i) => set(x, y, i % 2 ? '#a5e07a' : '#5fa648'));
    },
    sun(c) {
      staff(ramp('#b8763a'));
      each((x, y) => {
        const dx = x - 17,
          dy = y - 6,
          r = Math.hypot(dx, dy);
        return r > 3.6 && r < 6 && (dx === 0 || dy === 0 || abs(dx) === abs(dy)) ? c[2] : 0;
      });
      disc(17, 6, 3.6, (d, x, y) => (d < 1.5 ? '#fffbe0' : c[x + y < 0 ? 3 : 2]));
    },
    kind(c) {
      staff(ramp('#e8dccb'));
      each((x, y) => (heart(x, y, 16.5, 6.5, 4.2) ? c[x + y < 20 ? 4 : x + y < 24 ? 2 : 1] : 0));
      diag((s, d) => (s >= 24 && s <= 27 && abs(d) <= 2 ? '#8fd46a' : 0));
    },
    coat(c) {
      body((k, y, l) => {
        if (!inBody(k, y)) return 0;
        if (y === 17) return HIDE[l ? 2 : 1];
        if (k === 0) return y % 4 === 1 ? GOLD[3] : c[1];
        if (y < 8 && k < 4) return HIDE[3];
        return (k + y) % 4 === 0 || (k - y + 40) % 4 === 0 ? c[1] : c[l ? 3 : 2];
      });
    },
    chain(c) {
      body((k, y, l, x) => {
        if (!inBody(k, y)) return 0;
        if (y === 17 || y === 16) return k < 2 ? GOLD[3] : HIDE[y === 16 ? 2 : 1];
        if (y === 21 || (k === 9 && y === 13)) return GOLD[2];
        return (x + (y % 2)) % 2 ? c[l ? 4 : 3] : c[l ? 1 : 0];
      });
    },
    plate(c) {
      body((k, y, l) => {
        if (!inBody(k, y) || (k > 7 && y > 9)) return 0;
        if (y > 15) return y === 16 || y === 19 ? c[0] : k > 3 && k < 5 ? c[1] : c[l ? 3 : 2];
        if (y === 15) return c[4];
        if (k === 0) return c[4];
        if (y === 10 && k < 6) return c[1];
        return c[k > 5 ? 1 : l ? 3 : 2];
      });
      body((k, y, l) => {
        const r = Math.hypot(k - 8, y - 8);
        return r <= 3.4 && k > 4 ? (r > 2.5 ? GOLD[l ? 3 : 1] : c[y < 7 ? 4 : l ? 3 : 2]) : 0;
      });
      body((k, y) => (k < 2 && y >= 11 && y <= 13 - k ? '#d8443e' : 0));
    },
    cloak(c) {
      each((x, y) => {
        const k = abs(x - 11.5),
          w = y < 9 ? 5.2 - Math.max(0, 5 - y) * 1.4 : 5 + (y - 9) * 0.42;
        if (y < 2 || y > 21 || k > w) return 0;
        if (y > 19 && Math.floor(x / 2) % 2) return 0;
        if (y > 3 && y < 10 && k < 3.4) return k > 1 && k < 2.6 && y === 7 ? '#ffe27a' : '#17102b';
        if (y === 10 && k < 2) return GOLD[3];
        return ramp('#6d62b0')[(x + (y >> 2)) % 5 === 0 ? 1 : x < 9 ? 3 : 2];
      });
    },
    ember() {
      disc(11.5, 15, 6.7, (d, x, y) => (d > 4 ? GOLD[x + y < -4 ? 4 : x + y > 4 ? 1 : d > 5.8 ? 2 : 3] : 0));
      each((x, y) => {
        const k = abs(x - 11.5),
          w = y < 2 ? 0 : y < 6 ? (y - 1) * 0.8 : 3.6 - Math.max(0, y - 9) * 1.4;
        return y >= 2 && y <= 10 && k <= w
          ? k < w - 2.1 && y > 5
            ? '#fff3a0'
            : k < w - 0.9 && y > 3
              ? '#ffb03a'
              : '#ec4a2a'
          : 0;
      });
    },
    boots() {
      const c = ramp('#b0573a');
      each((x, y) => {
        const leg = x >= 10 && x <= 16 && y >= 4 && y <= 16,
          foot = y >= 13 && y <= 18 && x >= 10 && x <= 15 + Math.min(5, (y - 12) * 2);
        if (y >= 19 && y <= 20 && x >= 10 && x <= 20) return HIDE[0];
        if (!leg && !foot) return 0;
        if (y < 7) return GOLD[x < 12 ? 4 : x > 14 ? 1 : 3];
        if (y === 14 && x < 17) return GOLD[2];
        return c[x < 12 ? 3 : x > 15 && y < 14 ? 1 : y > 17 ? 1 : 2];
      });
      [
        [2, 7, 8],
        [3, 10, 7],
        [5, 13, 5],
      ].forEach(([x, y, n]) => {
        for (let i = 0; i < n; i++) {
          set(x + i, y + (i >> 1), '#ffffff');
          set(x + i, y + 1 + (i >> 1), '#b9dcf5');
        }
      });
    },
    lens() {
      diag((s, d) => 0);
      each((x, y) => {
        const q = x - y,
          s = x + y;
        return s > 30 && s < 42 && abs(q) <= 1 ? (q < 0 ? WOOD[3] : WOOD[1]) : 0;
      });
      disc(10, 10, 7.4, (d, x, y) => (d > 5.4 ? GOLD[x + y < -3 ? 4 : x + y > 3 ? 1 : 2] : '#3a2f86'));
      disc(10, 10, 5.3, (d, x, y) => (d < 1.6 ? '#1a1240' : d < 3 ? '#8ff0c8' : y > 1.5 ? '#5a4cc0' : 0));
      [
        [7, 7],
        [8, 6],
        [7, 6],
        [8, 7],
      ].forEach(([x, y]) => set(x, y, '#ffffff'));
    },
    heart() {
      const c = ramp('#e8405e');
      each((x, y) =>
        heart(x, y, 11.5, 12, 7.6)
          ? c[
              x < 11 && y < 9 && x + y < 16
                ? 4
                : x + y < 19
                  ? 3
                  : abs(x - 11.5) + abs(y - 11) < 4
                    ? 3
                    : x > 14 || y > 15
                      ? 1
                      : 2
            ]
          : 0,
      );
    },
    coin() {
      disc(11.5, 11.5, 9.2, (d, x, y) =>
        d > 7.6 ? GOLD[x + y < 0 ? 4 : 1] : d > 6.8 ? GOLD[1] : GOLD[x + y < -5 ? 3 : 2],
      );
      each((x, y) => {
        const u = abs(x - 11.5),
          v = y - 10.5;
        return [
          [-2, -2],
          [2, -2],
          [-2, 2],
          [2, 2],
        ].some(([a, b]) => Math.hypot(x - 11.5 - a, v - b) < 2)
          ? x + y < 20
            ? '#7fd45c'
            : '#4b9a3c'
          : u < 1 && v > 2 && v < 6
            ? '#3b7a30'
            : 0;
      });
    },
    pinl() {
      body((k, y) =>
        y >= 2 && y <= 5 && k >= 1 && k <= 2 && !(k === 1 && y > 2)
          ? GOLD[3]
          : (y === 6 && k <= 3) || (y === 7 && k <= 5)
            ? GOLD[y === 6 ? 3 : 2]
            : y >= 8 && y <= 17 && k <= 4
              ? k === 4
                ? GOLD[1]
                : k < 1 && y > 10
                  ? '#ffffe8'
                  : k < 3 && y > 9
                    ? '#ffe680'
                    : '#ff9f3a'
              : y >= 18 && y <= 19 && k <= 5
                ? GOLD[20 - y]
                : y === 20 && k <= 3
                  ? GOLD[1]
                  : 0,
      );
    },
    // Liam's spoons: a handle along the diagonal and a bowl at the tip
    ladle(c) {
      spoon(STEEL, WOOD, 3.6);
    },
    honey() {
      spoon(WOOD, WOOD, 0);
      const A = ramp('#f2a12a');
      for (let i = 0; i < 4; i++) disc(16.6 - i * 0.2, 6.6 + i * 0.2, 4.2 - i * 0.35, (d, x, y) => (d > 3.4 - i * 0.35 ? A[1] : A[x + y < 0 ? 4 : 2 + (i % 2)]));
      [[19, 11], [19, 12], [18, 13]].forEach(([x, y]) => set(x, y, A[2]));
    },
    gold() {
      spoon(GOLD, GOLD, 4);
      set(15, 7, '#ffffff');
    },
    // Luka's bells
    cow() {
      bellIcon(11.5, 4, 15, ramp('#b98a4e'), 1);
    },
    brass() {
      bellIcon(11.5, 3, 16, GOLD);
    },
    silver() {
      bellIcon(11.5, 3, 16, STEEL);
      [[9, 8], [9, 9], [10, 7]].forEach(([x, y]) => set(x, y, '#ffffff'));
    },
    // supplies
    oil() {
      const A = ramp('#f0a33a'),
        G2 = ramp('#c9d6e6');
      each((x, y) => (y >= 3 && y <= 7 && abs(x - 11.5) < 2 ? (y < 5 ? WOOD[y === 3 ? 3 : 2] : G2[x < 12 ? 3 : 1]) : 0));
      disc(11.5, 14, 7.4, (d, x, y) => (d > 6.6 ? G2[x + y < 0 ? 3 : 1] : y > -1 ? A[x + y < 4 ? 3 : 2] : G2[x < 0 ? 4 : 2]));
      [[8, 11], [8, 12], [9, 10]].forEach(([x, y]) => set(x, y, '#ffffff'));
    },
    bread() {
      const A = ramp('#d8964a');
      each((x, y) => {
        const u = (x - 11.5) / 9.6,
          v = (y - 13) / 6.4;
        if (u * u + v * v > 1 || y > 17) return 0;
        if (y > 15) return A[1];
        if ((x + 2 * y) % 7 === 0 && y < 13 && abs(x - 11.5) < 6) return A[4];
        return A[x + y < 20 ? 3 : 2];
      });
    },
    tea() {
      const A = ramp('#eae3f2'),
        T2 = ramp('#c2763a');
      each((x, y) => {
        const k = abs(x - 10.5);
        if (y >= 10 && y <= 18 && k <= 6 - (y > 16 ? y - 16 : 0)) return y === 10 ? T2[2] : A[x < 9 ? 4 : x > 13 ? 1 : 3];
        if (x >= 17 && x <= 19 && y >= 11 && y <= 15 && !(x === 18 && y > 11 && y < 15)) return A[1];
        if (y >= 19 && y <= 20 && k <= 8) return A[y === 19 ? 3 : 1];
        if (y < 9 && y > 2 && (x === 9 || x === 13) && (y + x) % 3) return '#f4f0ff';
        return 0;
      });
    },
    key() {
      disc(8, 8, 4.6, (d) => (d > 2.2 ? GOLD[3] : 0));
      diag((s, d) => (s >= 14 && s <= 32 && abs(d) <= 0.6 ? GOLD[2] : (s === 26 || s === 30) && d > 0 && d < 4 ? GOLD[2] : 0));
    },
  };
  function spoon(head, handle, bowl) {
    diag((s, d) => (s >= 3 && s <= 22 && abs(d) <= 0.8 ? handle[d < 0 ? 3 : 2] : 0));
    if (bowl) disc(16.6, 6.6, bowl + 1.4, (d, x, y) => (d > bowl + 0.5 ? head[1] : head[x + y < -1 ? 4 : x + y < 2 ? 3 : 2]));
  }
  // a bell seen from the side: crown on top, a flared mouth, and a clapper below
  function bellIcon(cx, top, h, c, square) {
    each((x, y) => {
      const t = (y - top) / h,
        k = abs(x - cx);
      if (y === top || y === top + 1) return k < 1.6 ? c[2] : 0;
      if (t < 0 || t > 1) return 0;
      const w = square ? 3 + t * 4 : 2.6 + t * t * 6.6;
      if (k > w) return 0;
      if (t > 0.9) return c[1];
      return c[x < cx - w * 0.3 ? 4 : x > cx + w * 0.5 ? 1 : 2 + (t > 0.7 ? 1 : 0)];
    });
    disc(cx, top + h + 1.6, 1.6, () => c[1]);
  }
  // skills: a bright shape on a dark tile in the hero's colour
  const line = (x0, y0, x1, y1, w, c) =>
    each((x, y) => {
      const dx = x1 - x0,
        dy = y1 - y0,
        l = dx * dx + dy * dy || 1,
        t = Math.max(0, Math.min(1, ((x - x0) * dx + (y - y0) * dy) / l));
      return Math.hypot(x - x0 - dx * t, y - y0 - dy * t) <= w
        ? typeof c === 'function'
          ? c(t, (x - x0) * dy - (y - y0) * dx)
          : c
        : 0;
    });
  const SKIN = ramp('#eab68c'),
    RED = ramp('#e8483e'),
    FIRE = ['#c2321e', '#ee5a22', '#ff9430', '#ffd154', '#fff6c4'],
    LEAF = ramp('#62c256'),
    BLUE = ramp('#58a8f0'),
    ROSE = ramp('#f0607e'),
    DUSK = ramp('#8a62d8'),
    PALE = '#f6f0ff';
  const flame = (cx, by, h, w) =>
    each((x, y) => {
      const v = (by - y) / h;
      if (v < 0 || v > 1) return 0;
      const k =
        abs(x - cx - Math.sin(v * 4) * w * 0.22) / (w * Math.sin(Math.PI * Math.min(1, 0.25 + v * 0.75)) ** 1.1 + 0.01);
      return k > 1 ? 0 : FIRE[Math.min(4, Math.floor((1 - k) * 2.6 + (1 - v) * 1.7))];
    });
  const plume = (x, y, dx, dy, n, tip) => {
    const l = Math.hypot(dx, dy),
      u = dx / l,
      v = dy / l;
    line(x, y, x + u * n, y + v * n, 0.6, WOOD[4]);
    line(x, y, x + u * 2.5, y + v * 2.5, 1.3, RED[3]);
    each((a, b) => {
      const p = (a - x) * u + (b - y) * v - n,
        q = abs((a - x) * v - (b - y) * u);
      return p > -4 && p < 1 && q <= (1 - p) * 0.55 ? tip[q < 1 ? 4 : 2] : 0;
    });
  };
  const ringer = (cx, ty, z, c) => {
    each((x, y) => {
      const v = (y - ty) / z,
        k = abs(x - cx) / z,
        w = v < 0.12 ? 0.16 : v < 0.8 ? 0.3 + v * v * 0.38 : 0.66;
      return v < 0 || v > 1 || k > w
        ? 0
        : v > 0.82
          ? c[x < cx ? 4 : 2]
          : c[(x - cx) / z < -0.12 ? 3 : (x - cx) / z > 0.3 ? 1 : 2];
    });
    disc(cx, ty + z + 1, z * 0.15, () => c[1]);
  };
  const arcs = (cx, cy, rs, c, side) =>
    each((x, y) => {
      const d = Math.hypot(x - cx, y - cy),
        a = abs(y - cy) < abs(x - cx) * 0.9;
      return rs.some((r) => abs(d - r) < 0.55) && (!side || a) ? c : 0;
    });
  const man = (cx, y, c, z = 1) => {
    disc(cx, y, 2.6 * z, (d, i, j) => c[i + j < 0 ? 4 : 3]);
    each((a, b) => {
      const v = b - y - 3 * z,
        k = abs(a - cx);
      return v >= 0 && v < 8 * z && k <= (1.6 + v * 0.38) * Math.min(1, z + 0.15) + 0.4 ? c[a < cx ? 3 : 2] : 0;
    });
  };
  const guard = (cx, cy, r, c, rim) =>
    each((x, y) => {
      const k = abs(x - cx),
        v = (y - cy) / r,
        w =
          v < -1 || v > 1.15 ? -1 : v < 0.1 ? r * 0.86 : r * 0.86 * Math.sqrt(Math.max(0, 1 - ((v - 0.1) / 1.06) ** 2));
      return k > w ? 0 : k > w - 1.3 || v < -0.85 ? rim[x < cx ? 4 : 2] : c[k < 0.8 ? 4 : x < cx ? 3 : 2];
    });
  const rays = (cx, cy, a, b, n, c, o = 0) => {
    for (let i = 0; i < n; i++) {
      const q = ((i + o) / n) * 6.283;
      line(cx + Math.cos(q) * a, cy + Math.sin(q) * a, cx + Math.cos(q) * b, cy + Math.sin(q) * b, 0.7, c);
    }
  };
  const cross = (cx, cy, r, w, c) =>
    each((x, y) => {
      const a = abs(x - cx),
        b = abs(y - cy);
      return Math.max(a, b) <= r && Math.min(a, b) <= w ? c[x + y < cx + cy - 2 ? 4 : x + y > cx + cy + 3 ? 1 : 3] : 0;
    });
  const love = (cx, cy, r, c) =>
    each((x, y) => (heart(x, y, cx, cy, r) ? c[x + y < cx + cy - r * 0.7 ? 4 : x + y > cx + cy + r * 0.5 ? 1 : 3] : 0));
  const K = {
    taunt() {
      disc(9, 12, 6.6, (d, x, y) => SKIN[x + y < -4 ? 4 : x + y > 6 ? 1 : 3]);
      line(4.5, 7.5, 7.5, 9, 0.7, INK);
      line(13, 7.5, 10.5, 9, 0.7, INK);
      set(6, 10, INK);
      set(12, 10, INK);
      each((x, y) => (Math.hypot((x - 9) / 3.2, (y - 14.5) / 2.6) <= 1 ? (y > 15 ? RED[3] : '#4a1420') : 0));
      line(17.5, 12, 21, 12, 0.8, FIRE[3]);
      line(17, 8, 20, 5.5, 0.8, FIRE[3]);
      line(17, 16, 20, 18.5, 0.8, FIRE[3]);
    },
    shield() {
      guard(11.5, 11, 8, BLUE, STEEL);
      disc(11.5, 11, 2, () => GOLD[3]);
    },
    shove() {
      each((x, y) =>
        x >= 10 && x <= 19 && y >= 6 && y <= 17 && !((x === 10 || x === 19) && (y === 6 || y === 17))
          ? SKIN[x > 14 && (y - 6) % 3 === 2 ? 1 : y < 9 ? 4 : 3]
          : 0,
      );
      line(11, 8, 15, 8, 1.2, SKIN[4]);
      each((x, y) => (x >= 7 && x < 10 && y >= 8 && y <= 16 ? STEEL[y < 11 ? 4 : 2] : 0));
      [7, 12, 17].forEach((y) => line(2, y, 4.5, y, 0.6, PALE));
    },
    iron() {
      body((k, y, l) =>
        !inBody(k, y) || (k > 6 && y > 10)
          ? 0
          : k === 0
            ? STEEL[4]
            : (y === 11 && k < 6) || y === 16
              ? STEEL[0]
              : k === 5 && (y === 8 || y === 18)
                ? STEEL[4]
                : STEEL[l ? 3 : 1],
      );
      line(5, 9, 8, 6, 0.6, '#ffffff');
    },
    pin() {
      plume(11.5, 2, 0, 1, 15, STEEL);
      each((x, y) => (y >= 18 && y <= 20 && abs(x - 11.5) < 9 - (y - 18) * 1.5 ? HIDE[y === 18 ? 3 : 2] : 0));
      [
        [6, 15],
        [17, 15],
        [4, 12],
        [19, 12],
      ].forEach(([x, y]) => line(x, y, x + (x < 11 ? -1 : 1), y - 2, 0.6, BLUE[3]));
    },
    twin() {
      plume(3, 15, 1, -1, 16, STEEL);
      plume(8, 20, 1, -1, 16, STEEL);
    },
    eye() {
      each((x, y) => {
        const k = abs(x - 11.5) / 9.5,
          w = 5.6 * (1 - k * k);
        return abs(y - 11.5) <= w ? '#fdf6ea' : 0;
      });
      disc(11.5, 11.5, 4, (d, x, y) => (d < 1.9 ? '#1c1030' : LEAF[x + y < 0 ? 4 : 2]));
      set(10, 10, '#ffffff');
      set(11, 10, '#ffffff');
      line(3, 6, 11, 3, 0.6, GOLD[3]);
      line(20, 6, 12, 3, 0.6, GOLD[3]);
    },
    high() {
      each((x, y) => {
        const h = 12 + abs(x - 9) * 0.9;
        return y >= h && y < 21 ? (y < h + 2.4 ? LEAF[x < 9 ? 4 : 2] : WOOD[x < 9 ? 3 : 1]) : 0;
      });
      each((x, y) =>
        (abs(x - 16.5) <= y - 3 && y >= 3 && y < 8) || (abs(x - 16.5) < 1.5 && y >= 8 && y < 13)
          ? GOLD[x < 16 ? 4 : 2]
          : 0,
      );
    },
    blast() {
      line(3, 3, 12, 12, 2.2, (t) => FIRE[t > 0.6 ? 1 : 0]);
      line(8, 3, 14, 11, 1.4, FIRE[1]);
      line(3, 8, 11, 14, 1.4, FIRE[1]);
      disc(14, 14, 6, (d, x, y) => FIRE[d < 2 ? 4 : d < 3.6 ? 3 : d < 5 ? 2 : 1]);
    },
    ignite() {
      flame(11.5, 20, 17, 7);
    },
    flare() {
      rays(11.5, 11.5, 5, 9.5, 8, FIRE[3]);
      disc(11.5, 11.5, 4.6, (d) => (d < 2.8 ? '#fffdf0' : FIRE[3]));
    },
    rekindle() {
      each((x, y) => {
        const k = abs(x - 11.5);
        return (y >= 3 && y <= 4 && k < 2) ||
          (y >= 5 && y <= 6 && k < y - 1) ||
          (y >= 18 && y <= 20 && k < 6) ||
          (k > 4.4 && k < 6 && y > 6 && y < 18)
          ? GOLD[x < 9 ? 4 : y > 19 ? 1 : 2]
          : y > 6 && y < 18 && k < 5
            ? '#5b3b52'
            : 0;
      });
      flame(11.5, 17, 9, 3.6);
    },
    mend() {
      cross(11.5, 11.5, 8, 2.6, LEAF);
    },
    spread() {
      love(11.5, 7.5, 4.6, ROSE);
      love(6, 16, 3.4, ROSE);
      love(17, 16, 3.4, ROSE);
    },
    ward() {
      man(11.5, 8, SKIN, 0.85);
      each((x, y) => {
        const d = Math.hypot(x - 11.5, y - 11.5);
        return d > 7.8 && d <= 9.3 ? BLUE[x + y < 20 ? 4 : 2] : 0;
      });
      line(6, 8, 8, 6, 0.6, '#ffffff');
    },
    revive() {
      each((x, y) => {
        const k = abs(x - 11.5),
          v = y - 8 + (k - 3) * -0.1;
        return k > 2 && k < 9.5 && v > (k - 3) * -0.45 && v < 7 - (k - 3) * 0.5
          ? Math.floor(k) % 3 === 0
            ? '#b9cfee'
            : '#ffffff'
          : 0;
      });
      man(11.5, 9, SKIN);
      each((x, y) => {
        const d = Math.hypot((x - 11.5) / 4, (y - 3.5) / 1.6);
        return d < 1.15 && d > 0.55 ? GOLD[4] : 0;
      });
    },
    step() {
      man(6, 9, ramp('#4a3a86'));
      man(
        11,
        8,
        DUSK.map((c) => mix(c, '#4a3a86', 0.4)),
      );
      man(16.5, 7, DUSK);
      set(15, 7, FIRE[3]);
      set(17, 7, FIRE[3]);
    },
    backstab() {
      line(19, 4, 15, 8, 1.3, HIDE[3]);
      line(12, 5.5, 18, 11.5, 1, GOLD[3]);
      line(14, 9.5, 6, 17.5, 1.8, (t, d) => STEEL[d > 0 ? 4 : 2]);
      set(4, 19, STEEL[4]);
      disc(16, 18, 1.9, () => RED[2]);
      line(16, 15, 16, 17, 0.7, RED[3]);
      disc(9, 7, 1, () => RED[3]);
    },
    riposte() {
      [
        [1, 1],
        [-1, 1],
      ].forEach(([m], i) => {
        const X = (x) => (m > 0 ? x : 23 - x);
        line(X(20), 3, X(9), 14, 1.4, (t, d) => STEEL[d > 0 === m > 0 ? 4 : 2]);
        line(X(6), 12, X(11), 17, 0.9, GOLD[3]);
        line(X(7), 16, X(4), 19, 1.1, HIDE[3]);
      });
      rays(11.5, 10.5, 0, 2, 4, '#ffffff', 0.5);
    },
    finish() {
      each((x, y) => {
        const k = abs(x - 11.5),
          top = Math.hypot((x - 11.5) / 7.6, (y - 9.5) / 6.8) <= 1,
          jaw = k < 4.6 && y > 12 && y < 20;
        if (!top && !jaw) return 0;
        if (Math.hypot(k - 3.3, y - 10) < 2.1) return y === 10 && k > 2.7 && k < 4 ? RED[3] : '#1c1030';
        if (k < 1 && y > 12 && y < 15) return '#1c1030';
        if (y > 16 && Math.floor(k) % 2 === 1) return '#5a4c70';
        return x < 9 ? '#ffffff' : k > 6 ? '#b9aecb' : '#e9e2f2';
      });
    },
    toll() {
      ringer(11.5, 4, 12, GOLD);
      arcs(11.5, 12, [9.2], PALE, 1);
    },
    march() {
      [3, 9, 15].forEach((x0, i) =>
        each((x, y) => {
          const k = x - x0 + abs(y - 11.5) * 0.75;
          return abs(y - 11.5) < 7 && k >= 4 - i * 0 && k < 7 ? [GOLD[1], GOLD[2], GOLD[4]][i] : 0;
        }),
      );
    },
    alarm() {
      each((x, y) => {
        const k = abs(x - 11.5),
          w = (y - 2) * 0.52;
        return y >= 3 && y <= 20 && k <= w
          ? k > w - 1.4 || y > 18
            ? RED[1]
            : (k < 1.2 && y > 7 && y < 14) || (k < 1.2 && y > 14 && y < 18)
              ? '#ffffff'
              : RED[x < 11 ? 3 : 2]
          : 0;
      });
    },
    echo() {
      arcs(11.5, 11.5, [9.2], DUSK[2]);
      arcs(11.5, 11.5, [7], DUSK[4]);
      ringer(11.5, 6.5, 8, GOLD);
    },
    b_wick() {
      each((x, y) =>
        x >= 8 && x <= 15 && y >= 10 && y <= 20
          ? y === 10
            ? '#fffdf0'
            : ['#fffaf0', '#f4e6c8', '#cdb48e'][x < 10 ? 0 : x < 14 ? 1 : 2]
          : 0,
      );
      line(8, 11, 8, 14, 0.7, '#ffffff');
      line(11.5, 8, 11.5, 10, 0.6, INK);
      flame(11.5, 9, 8, 3.2);
      each((x, y) => (y === 21 && abs(x - 11.5) < 7 ? GOLD[2] : 0));
    },
    b_barrel() {
      each((x, y) => {
        const k = abs(x - 11.5),
          w = 6.6 + 1.9 * Math.sin(((y - 3) / 17) * Math.PI);
        return y >= 3 && y <= 20 && k <= w
          ? y === 6 || y === 7 || y === 16 || y === 17
            ? STEEL[x < 9 ? 3 : x > 15 ? 0 : 1]
            : WOOD[x % 4 === 0 ? 1 : x < 9 ? 3 : x > 15 ? 1 : 2]
          : 0;
      });
      flame(11.5, 15, 8, 2.8);
    },
    b_whet() {
      each((x, y) =>
        y >= 15 && y <= 20 && x >= 3 && x <= 20 ? STEEL[y === 15 ? 4 : (x * 3 + y) % 5 === 0 ? 0 : 1] : 0,
      );
      line(4, 13, 17, 6, 1.7, (t, d) => STEEL[d > 0 ? 4 : 2]);
      line(17, 6, 20, 4.4, 1.3, HIDE[3]);
      [
        [6, 9],
        [3, 8],
        [9, 7],
        [5, 5],
      ].forEach(([x, y]) => {
        set(x, y, FIRE[3]);
        set(x, y - 1, FIRE[4]);
      });
    },
    b_hearth() {
      each((x, y) => {
        const k = abs(x - 11.5),
          in_ = y > 8 && k < 5.6 && (y > 12 || Math.hypot(k, y - 13) < 5.6);
        return y >= 3 && y <= 20 && k < 9.6
          ? in_
            ? '#2a1424'
            : y < 5
              ? STEEL[3]
              : RED[(Math.floor(y / 3) * 3 + x) % 5 === 0 || y % 3 === 0 ? 0 : 1]
          : 0;
      });
      flame(11.5, 20, 11, 4.4);
    },
    b_tax() {
      each((x, y) =>
        x >= 5 && x <= 18 && y >= 3 && y <= 20 - (x % 3 === 0 ? 1 : 0) ? (x > 16 ? '#d6bd8c' : '#f8ecca') : 0,
      );
      disc(11.5, 9, 3.4, (d, x, y) => GOLD[d > 2.4 ? 1 : x + y < 0 ? 4 : 2]);
      [14, 16].forEach((y) => line(8, y, 15, y, 0.5, '#8b6a48'));
      disc(11.5, 3.6, 1.2, () => RED[2]);
    },
    b_mason() {
      line(4, 20, 14, 10, 1.3, (t, d) => WOOD[d > 0 ? 3 : 1]);
      line(10.5, 5, 18.5, 13, 2.9, (t, d) => STEEL[d < 0 ? 2 : 4]);
      [
        [4, 6],
        [6, 9],
        [3, 10],
      ].forEach(([x, y]) => {
        set(x, y, WOOD[3]);
        set(x + 1, y, WOOD[2]);
      });
    },
    b_sharp() {
      [
        [6, 6],
        [11.5, 3],
        [17, 6],
      ].forEach(([x, y]) => {
        line(x, y, x, 19, 1.1, (t, d) => STEEL[d > 0 ? 4 : 2]);
        set(Math.round(x), 20, STEEL[3]);
        line(x - 2, y, x + 2, y, 0.8, STEEL[4]);
      });
    },
    b_swift() {
      each((x, y) => (Math.hypot(x - 13, y - 11.5) < 8 && Math.hypot(x - 17, y - 9.5) > 6.8 ? '#fff0b8' : 0));
      [6, 11, 16].forEach((y, i) => line(1.5, y, 4.5 - (i === 1 ? 1 : 0), y, 0.6, BLUE[3]));
      set(17, 8, '#ffffff');
      set(16, 13, '#ffffff');
      set(19, 12, FIRE[3]);
    },
    b_vow() {
      [
        [8, 12, 2],
        [15.5, 12, 0],
      ].forEach(([cx, cy]) =>
        each((x, y) => {
          const d = Math.hypot(x - cx, y - cy);
          return d > 3.7 && d < 6.1 ? GOLD[x + y < cx + cy - 3 ? 4 : x + y > cx + cy + 4 ? 1 : 2] : 0;
        }),
      );
      love(11.5, 5, 2.6, RED);
    },
    b_spark() {
      each((x, y) => {
        const a = y < 12 ? 15.5 - y * 0.62 : 16.5 - (y - 11) * 0.95,
          w = y < 12 ? 2.6 : 2.6 - (y - 12) * 0.28;
        return (y >= 2 && y <= 21 && abs(x - a) <= w) || (y >= 10 && y <= 12 && x >= 7 && x <= 17)
          ? x < a
            ? '#fffbd0'
            : FIRE[3]
          : 0;
      });
      line(3, 6, 5, 8, 0.6, BLUE[3]);
      line(19, 16, 21, 18, 0.6, BLUE[3]);
    },
    b_drum() {
      each((x, y) => {
        const k = abs(x - 11.5),
          top = Math.hypot((x - 11.5) / 8.5, (y - 8) / 3) <= 1;
        return top
          ? '#f8ecca'
          : y >= 8 && y <= 19 - (k / 8.5) ** 2 * 1.5 && k <= 8.5
            ? y < 11 || y > 16
              ? GOLD[x < 9 ? 4 : 2]
              : (x + y) % 5 === 0 || (x - y + 40) % 5 === 0
                ? '#ffe7b0'
                : RED[x < 9 ? 3 : x > 15 ? 1 : 2]
            : 0;
      });
      line(3, 3, 10, 7.5, 0.8, WOOD[4]);
      line(20, 3, 13, 7.5, 0.8, WOOD[4]);
      disc(10, 7.5, 1.2, () => WOOD[3]);
      disc(13, 7.5, 1.2, () => WOOD[3]);
    },
    b_ledger() {
      each((x, y) => {
        const k = abs(x - 11.5),
          t = 6 + (k > 5 ? (k - 5) * 0.3 : (5 - k) * 0.35);
        return k < 10 && y >= t && y <= t + 12
          ? k < 0.8
            ? '#c9b083'
            : y > t + 11
              ? HIDE[2]
              : k > 2 && k < 8 && Math.round(y - t) % 3 === 2
                ? '#a58a63'
                : x < 12
                  ? '#fff8e4'
                  : '#eadbb6'
          : 0;
      });
      disc(16, 16.5, 3.2, (d, x, y) => GOLD[d > 2.2 ? 1 : x + y < 0 ? 4 : 3]);
    },
    b_oak() {
      each((x, y) => {
        const k = abs(x - 11.5);
        return y >= 11 && y <= 19 && k <= Math.sqrt(Math.max(0, 1 - ((y - 11) / 9) ** 2)) * 9
          ? WOOD[x < 8 ? 3 : x > 15 ? 1 : 2]
          : Math.hypot((x - 11.5) / 9, (y - 11) / 2.4) <= 1
            ? '#d8762e'
            : 0;
      });
      disc(8, 10.5, 1.4, () => '#f8d08a');
      disc(14, 11, 1.4, () => LEAF[3]);
      [7, 11.5, 16].forEach((x, i) => {
        line(x, 8 - (i % 2), x + 1, 5.5 - (i % 2), 0.5, PALE);
        line(x + 1, 5 - (i % 2), x, 3 - (i % 2), 0.5, PALE);
      });
    },
    b_cold() {
      for (let i = 0; i < 6; i++) {
        const q = (i / 6) * 6.283 + 0.524,
          c = Math.cos(q),
          s = Math.sin(q);
        line(11.5, 11.5, 11.5 + c * 9, 11.5 + s * 9, 0.7, BLUE[4]);
        const bx = 11.5 + c * 5.6,
          by = 11.5 + s * 5.6;
        for (const g of [-0.8, 0.8]) line(bx, by, bx + Math.cos(q + g) * 3, by + Math.sin(q + g) * 3, 0.5, BLUE[3]);
      }
    },
    b_glass() {
      each((x, y) => {
        const k = abs(x - 11.5),
          w = y < 8 ? 3 + (y - 3) * 1.1 : 8.5 - (y - 8) * 0.68;
        return y >= 3 && y <= 20 && k <= w
          ? y < 8
            ? BLUE[x < 9 ? 4 : x > 14 ? 2 : 3]
            : k < 2.4 - (y - 8) * 0.1
              ? BLUE[3]
              : BLUE[x < 11 ? 4 : 1]
          : 0;
      });
      line(7, 5.5, 9, 5.5, 0.6, '#ffffff');
    },
    b_hunter() {
      disc(11.5, 11.5, 9, (d) => (d > 7.2 ? RED[2] : d > 5 ? '#fff5e4' : d > 2.8 ? RED[2] : '#fff5e4'));
      disc(11.5, 11.5, 1.2, () => RED[1]);
      line(20, 3, 12.5, 10.5, 0.7, WOOD[4]);
      line(19, 2.5, 21, 4.5, 1, LEAF[3]);
    },
    b_nettle() {
      each((x, y) => {
        const u = (x + 23 - y) / 2,
          d = x - 23 + y,
          w = u > 4 && u < 20 ? Math.sin(((u - 4) / 16) * Math.PI) ** 0.8 * 7.5 - (Math.floor(u) % 3) * 1.3 : -1;
        return abs(d) <= w ? (d === 0 ? LEAF[4] : LEAF[d < 0 ? 3 : 1]) : u >= 2 && u <= 4 && abs(d) <= 1 ? LEAF[1] : 0;
      });
    },
    big_warden() {
      rays(11.5, 11.5, 7, 10, 12, FIRE[3]);
      guard(11.5, 11.2, 6.6, RED, GOLD);
      disc(11.5, 11, 1.6, () => GOLD[4]);
    },
    big_archer() {
      [
        [5, 2, 13],
        [11.5, 5, 14],
        [18, 1, 13],
      ].forEach(([x, y, n]) => plume(x, y, 0, 1, n, STEEL));
    },
    big_lamp() {
      rays(11.5, 11.5, 7, 10, 12, FIRE[2]);
      disc(11.5, 11.5, 6.6, (d) => FIRE[d < 3 ? 4 : d < 5 ? 3 : 2]);
    },
    big_mender() {
      rays(11.5, 16, 8, 12, 14, FIRE[3]);
      disc(11.5, 16, 6.6, (d, x, y) => (y > 1 ? 0 : FIRE[d < 5 ? 3 : 2]));
      love(11.5, 13.5, 4, ROSE);
      line(2, 19, 21, 19, 1, LEAF[2]);
    },
    big_dancer() {
      for (let i = 0; i < 6; i++) {
        const q = (i / 6) * 6.283 + 0.3;
        line(11.5 + Math.cos(q) * 2, 11.5 + Math.sin(q) * 2, 11.5 + Math.cos(q) * 9, 11.5 + Math.sin(q) * 9, 1, (t) =>
          t > 0.7 ? '#ffffff' : t > 0.35 ? BLUE[4] : BLUE[2],
        );
      }
      disc(11.5, 11.5, 2.2, () => '#ffffff');
    },
    big_bell() {
      rays(11.5, 11, 8, 10.4, 14, FIRE[3]);
      ringer(11.5, 3, 14, GOLD);
    },
  };
  const TILE = {
    warden: '#35528c',
    archer: '#3c6b3a',
    lamp: '#70324f',
    mender: '#1f6470',
    dancer: '#40307e',
    bell: '#4a3b6e',
    boon: '#7a4a2c',
  };
  function skill(k, job) {
    const id = k + '@' + job;
    if (!made[id]) {
      P = [];
      K[k]();
      const c = document.createElement('canvas'),
        g = c.getContext('2d');
      c.width = c.height = Z;
      const on = (x, y) => x >= 0 && y >= 0 && x < Z && y < Z && P[y * Z + x],
        t = TILE[job];
      for (let y = 0; y < Z; y++)
        for (let x = 0; x < Z; x++) {
          const e = Math.min(x, y, 23 - x, 23 - y),
            corner = Math.min(x, 23 - x) + Math.min(y, 23 - y) < 2,
            near = on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1);
          if (corner) continue;
          g.fillStyle =
            e === 0
              ? INK
              : on(x, y) ||
                (near
                  ? INK
                  : e === 1
                    ? mix(t, y < 12 ? '#ffffff' : '#120c26', 0.3)
                    : mix(t, '#120c26', Math.floor(y / 5) * 0.13));
          g.fillRect(x, y, 1, 1);
        }
      made[id] = c;
    }
    return copyOf(made[id], 'ico sk');
  }
  const copyOf = (src, cls) => {
    const o = document.createElement('canvas');
    o.width = o.height = Z;
    o.className = cls;
    o.setAttribute('aria-hidden', 'true');
    o.getContext('2d').drawImage(src, 0, 0);
    return o;
  };
  const made = {};
  function icon(k, tint) {
    const id = k + (tint || '');
    if (!made[id]) {
      P = [];
      D[k](ramp(tint || '#cccccc'));
      const c = document.createElement('canvas'),
        g = c.getContext('2d');
      c.width = c.height = Z;
      const on = (x, y) => x >= 0 && y >= 0 && x < Z && y < Z && P[y * Z + x];
      for (let y = 0; y < Z; y++)
        for (let x = 0; x < Z; x++) {
          const p = on(x, y) || (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1) ? INK : 0);
          if (p) {
            g.fillStyle = p;
            g.fillRect(x, y, 1, 1);
          }
        }
      made[id] = c;
    }
    return copyOf(made[id], 'ico');
  }
  K.spot = K.eye;
  K.trim = K.flare;
  window.Icons = { icon, skill, has: Object.keys(D), skills: Object.keys(K), lib: { K, D, Z, INK, mix, ramp, set, each, disc, line, flame, plume, ringer, arcs, man, guard, rays, cross, love, heart, STEEL, GOLD, WOOD, HIDE, SKIN, RED, FIRE, LEAF, BLUE, ROSE, DUSK, PALE } };
})();
