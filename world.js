/* Lanternspire: what each floor looks like. Marigold described these places to the Long Night, and it built them, each with one funny mistake.
   Models are small blocks, land is a soft height map, and nothing here changes the rules: tower.js decides where anybody can walk. */
(function () {
  const { sin, cos, abs, min, max, floor, round, hypot, PI, atan2 } = Math;
  const hash = (a, b, c = 0) => {
    let n = (a * 374761 + b * 668265 + c * 69069) | 0;
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  };
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  const of = (a, n) => a[floor(n * a.length) % a.length];
  // a lumpy ball of leaves, used for every kind of tree
  const ball = (cx, cy, cz, rx, ry, cols, rough = 1.6, seed = 0) => (x, y, z) => {
    const n = hash(x >> 1, y >> 1, (z >> 1) + seed),
      q = hypot((x - cx) / rx, (y - cy) / ry, (z - cz) / rx) + (n * rough) / rx;
    if (q > 1) return 0;
    const t = (y - cy) / ry;
    return cols[t > 0.45 ? (n > 0.4 ? 3 : 2) : t > -0.2 ? (n > 0.6 ? 2 : 1) : n > 0.5 ? 1 : 0];
  };
  const either = (...f) => (x, y, z) => {
    for (const g of f) {
      const c = g(x, y, z);
      if (c) return c;
    }
    return 0;
  };
  const wood = ['#6f4c38', '#7d583f', '#5f4032'];
  const bark = (x, y, z) => of(wood, hash(x, y >> 1, z));
  const tree = (cols, R = 6, th = 5) => (m, vox) => {
    vox(m, 0, 0, 0, 4, th + 4, 4, (x, y, z) => ((x > 0 && x < 3) || (z > 0 && z < 3) ? (y > 0 || 1) && bark(x, y, z) : 0), 0, 1 / 7);
    vox(m, 0, th / 7, 0, 16, 15, 16, ball(7.5, 6, 7.5, R + 1.6, R + 0.4, cols), 4, 1 / 7);
  };
  const house = (wall, roof, seed) => (m, vox) => {
    const w = 17,
      d = 15,
      H = 14 + seed * 2;
    vox(
      m, 0, 0, 0, 23, 40, 21,
      (x0, y, z0) => {
        // every house leans a little: the Long Night didn't know walls go straight up
        const x = x0 - 3 - round(sin(y * 0.09 + seed) * 1.4),
          z = z0 - 3;
        if (y < H) {
          if (x < 0 || x >= w || z < 0 || z >= d) return 0;
          if (x > 1 && x < w - 2 && z > 1 && z < d - 2) return 0;
          const edge = x === 0 || x === w - 1 || z === 0 || z === d - 1;
          if (!edge) return wall[1];
          const front = z === d - 1,
            side = x === 0 || x === w - 1;
          if (front && x > 6 && x < 11 && y < 8) return x === 7 || x === 10 || y === 7 ? '#5a4030' : x === 9 && y === 3 ? '#f0cb6a' : ['#8a5a3a', '#4f7a8a', '#9a4a48'][seed % 3];
          const wy = y >= 4 && y < 8 ? y - 4 : y >= H - 5 && y < H - 1 ? y - H + 5 : -1,
            wx = front ? (x > 1 && x < 5 ? x - 2 : x > 11 && x < 15 ? x - 12 : -1) : side ? (z > 2 && z < 6 ? z - 3 : z > 8 && z < 12 ? z - 9 : -1) : -1;
          if (wy >= 0 && wx >= 0) return wy === 3 || wy === 0 ? '#f4ead2' : '#7fb0c4';
          if (y === H - 7 || (x === 0 || x === w - 1) && (z === 0 || z === d - 1)) return '#6a4a36';
          return hash(x, y, z + seed) > 0.8 ? wall[1] : wall[0];
        }
        const t = y - H,
          inset = t * 0.78;
        if (z >= -2 + 0 && z <= d + 1 && x >= -2 + inset && x <= w + 1 - inset) {
          const rim = x < -1 + inset || x > w - inset || t < 1;
          if (z === -2 || z === d + 1 || rim) return hash(x >> 1, y, z >> 1) > 0.5 ? roof[0] : roof[1];
          return z === d - 1 ? (abs(x - 8) < 1.6 && t > 2 && t < 6 ? '#ffd98a' : wall[0]) : 0;
        }
        if (x > 11 && x < 15 && z > 2 && z < 6 && y < H + 12 && y > H + 2) return y > H + 10 ? '#4a4356' : '#9a8f86';
        return 0;
      },
      0, 1 / 8,
    );
  };
  const mushroom = (cap, spot, glow) => (m, vox) => {
    vox(m, 0, 0, 0, 18, 24, 18, (x, y, z) => {
      const q = hypot(x - 8.5, z - 8.5);
      if (y < 13) return q < 2.6 - (y > 3 && y < 10 ? 0.6 : 0) ? (hash(x, y, z) > 0.6 ? '#e6dccb' : '#cfc3b4') : q < 5 && y === 11 ? '#a88f9a' : 0;
      const t = (y - 13) / 9;
      if (q > 9 * Math.sqrt(max(0, 1 - t * t))) return 0;
      if (y === 13) return q < 3 ? 0 : (glow ? '*' : '') + (hash(x, z) > 0.5 ? glow || '#e3cfd8' : '#d8c0cc');
      const s = hash(x >> 2, (y >> 2) + (z >> 2) * 7, 5) > 0.72;
      return s ? (glow ? '*' : '') + spot : hash(x, y, z) > 0.7 ? cap[1] : cap[0];
    }, 0, 1 / 9);
  };
  const box = (x, y, z, a, b, c, d, e, f) => x >= a && x <= b && y >= c && y <= d && z >= e && z <= f;

  /* ---------- the things that stand around ---------- */
  const MODEL = {
    tree1: tree(['#3d8350', '#4f9a57', '#66b066', '#8cca75']),
    tree2: tree(['#c98330', '#e0a03c', '#efbb55', '#f7d883'], 5.4, 6),
    treeFruit(m, vox) {
      vox(m, 0, 0, 0, 5, 9, 5, (x, y, z) => (hypot(x - 2, z - 2) < 1.8 ? bark(x, y, z) : 0), 0, 1 / 7);
      const b = ball(7.5, 6, 7.5, 7.4, 6.2, ['#2f5a5c', '#3c706a', '#4a867a', '#5f9e8a']);
      vox(m, 0, 6 / 7, 0, 16, 15, 16, (x, y, z) => {
        const c = b(x, y, z);
        return c && y < 10 && hash(x >> 1, y >> 1, z >> 1) > 0.88 ? '*#ffcf62' : c;
      }, 4, 1 / 7);
    },
    fruit(m, vox) {
      vox(m, 0, 0, 0, 4, 5, 4, (x, y, z) => (y < 4 && hypot(x - 1.5, y - 1.5, z - 1.5) < 2.2 ? (y > 2 ? '*#fff0b0' : '*#ffc454') : y === 4 && x === 1 && z === 1 ? '#5f4032' : 0), 0, 1 / 14);
    },
    bush(m, vox) {
      vox(m, 0, -0.1, 0, 10, 7, 10, ball(4.5, 2, 4.5, 5, 4.6, ['#3d8350', '#4f9a57', '#66b066', '#8cca75'], 1.4), 4, 1 / 8);
    },
    bushD(m, vox) {
      vox(m, 0, -0.1, 0, 10, 7, 10, ball(4.5, 2, 4.5, 5, 4.6, ['#22463f', '#2c574b', '#386a58', '#487d66'], 1.4), 4, 1 / 8);
    },
    grass(m, vox) {
      vox(m, 0, 0, 0, 9, 8, 9, (x, y, z) => {
        const n = hash(x, z, 3);
        return n > 0.72 && y < 3 + n * 5 && hypot(x - 4, z - 4) < 4.6 ? of(['#d9b44a', '#e8c95e', '#c79d3c'], hash(x, z)) : 0;
      }, 4, 1 / 14);
    },
    grassG(m, vox) {
      vox(m, 0, 0, 0, 9, 6, 9, (x, y, z) => {
        const n = hash(x, z, 3);
        return n > 0.76 && y < 1 + n * 5 && hypot(x - 4, z - 4) < 4.6 ? of(['#5fa04c', '#79b85a', '#4c8a48'], hash(x, z)) : 0;
      }, 4, 1 / 14);
    },
    grassD(m, vox) {
      vox(m, 0, 0, 0, 9, 6, 9, (x, y, z) => {
        const n = hash(x, z, 3);
        return n > 0.76 && y < 1 + n * 5 && hypot(x - 4, z - 4) < 4.6 ? of(['#3d5f7a', '#4b7089', '#33506b'], hash(x, z)) : 0;
      }, 4, 1 / 14);
    },
    flowers(m, vox) {
      vox(m, 0, 0, 0, 11, 6, 11, (x, y, z) => {
        const n = hash(x >> 1, z >> 1, 8);
        if (n < 0.7 || hypot(x - 5, z - 5) > 5) return 0;
        const h = 2 + floor(n * 3);
        return y < h - 1 ? (x % 2 && z % 2 ? '#5fa04c' : 0) : y === h - 1 ? of(['#fff4e0', '#f2867a', '#f7c74e', '#a98be0'], hash(x >> 1, z >> 1, 2)) : 0;
      }, 4, 1 / 14);
    },
    rock(m, vox) {
      vox(m, 0, -0.08, 0, 13, 10, 13, (x, y, z) => {
        const n = hash(x >> 1, y >> 1, z >> 1);
        return ((x - 6) / 6) ** 2 + (y / 8.4) ** 2 + ((z - 6) / 5.6) ** 2 + n * 0.3 > 1 ? 0 : y > 5 && n > 0.45 ? '#86ab5c' : n > 0.7 ? '#b2aebb' : n > 0.3 ? '#9a96a5' : '#827e8f';
      }, 0, 1 / 12);
    },
    hay(m, vox) {
      vox(m, 0, 0, 0, 14, 11, 14, (x, y, z) => (hypot(x - 6.5, z - 6.5) < 7 - (y > 6 ? (y - 6) * 1.3 : 0) + hash(x, y, z) * 0.6 ? of(['#e3bb55', '#d1a544', '#f0cf70'], hash(x >> 1, y, z)) : 0), 0, 1 / 11);
    },
    // Long Meadow: the oak is as big as a house, and the way up is inside it
    lmOak(m, vox) {
      const S = 1 / 4;
      vox(m, 0, 0, 0, 16, 30, 16, (x, y, z) => {
        const a = x - 7.5,
          b = z - 7.5,
          q = hypot(a, b),
          t = atan2(b, a),
          R = 4.9 + (y < 7 ? (7 - y) * 0.42 * (0.7 + 0.5 * sin(t * 5)) : 0) + (y > 24 ? 1 : 0);
        if (q > R) return 0;
        if (b > 2 && abs(a) < 2.1 && y < 8 - abs(a) * 0.6) return q > 5.2 - 2.6 ? 0 : '*#ffd777';
        return of(['#7a553d', '#8a6146', '#694733'], hash(floor(t * 5), y >> 2, 1));
      }, 0, S);
      const c = ['#3f8a4c', '#55a357', '#72bb62', '#a3d97a'];
      vox(m, 0, 24 * S, 0, 46, 26, 46, either(ball(22, 11, 22, 17, 13, c, 3), ball(9, 7, 25, 9.5, 7, c, 2, 3), ball(36, 8, 19, 9.5, 7.5, c, 2, 5), ball(25, 6, 37, 8.5, 6.5, c, 2, 7)), 4, S);
    },
    lmOldTree(m, vox) {
      const S = 1 / 4;
      vox(m, 0, 0, 0, 22, 26, 16, (x, y, z) => {
        const lean = sin(y * 0.16) * 3,
          a = x - 10.5 - lean,
          b = z - 7.5,
          q = hypot(a, b),
          R = 3.9 + (y < 6 ? (6 - y) * 0.55 : 0);
        if (q > R) return 0;
        if (b > 1.4 && abs(a + 0.4) < 2 && y < 7) return q > 3 ? 0 : '*#ffd777';
        return of(['#5e4a52', '#6d5860', '#4f3d47'], hash(floor(atan2(b, a) * 4), y >> 2, 1));
      }, 0, S);
      const c = ['#2f5a5c', '#3c706a', '#4f8f80', '#74b395'],
        l = either(ball(23, 9, 22, 15, 9.5, c, 3), ball(9, 6, 20, 8.5, 6, c, 2, 3), ball(36, 7, 24, 9, 6.5, c, 2, 5));
      vox(m, 0.6, 20 * S, 0, 46, 21, 44, (x, y, z) => {
        const k = l(x, y, z);
        return k && y < 13 && hash(x >> 1, y >> 1, z >> 1) > 0.93 ? '*#ffcf62' : k;
      }, 4, S);
    },
    house1: house(['#f2e2c4', '#e2cda8'], ['#c4604e', '#ad5144'], 0),
    house2: house(['#d9e2dc', '#c2d0ca'], ['#54789a', '#486885'], 1),
    house3: house(['#f0cfa8', '#ddb98f'], ['#6f8f5a', '#5f7d4d'], 2),
    crate(m, vox) {
      vox(m, 0, 0, 0, 9, 9, 9, (x, y, z) => ([x, y, z].filter((v) => v === 0 || v === 8).length > 1 ? '#7d583f' : hash(x, y >> 1, z) > 0.7 ? '#b98a58' : '#a67a4c'), 0, 1 / 13);
    },
    barrel(m, vox) {
      vox(m, 0, 0, 0, 9, 11, 9, (x, y, z) => (hypot(x - 4, z - 4) < 4 + (y > 2 && y < 8 ? 0.6 : 0) ? (y === 2 || y === 8 ? '#6d6878' : y > 9 ? '#8a6446' : of(wood, hash(x, z))) : 0), 0, 1 / 13);
    },
    pot(m, vox) {
      vox(m, 0, 0, 0, 8, 10, 8, (x, y, z) => (y < 5 ? (hypot(x - 3.5, z - 3.5) < 2.6 + y * 0.25 ? '#c46f4a' : 0) : hash(x, y, z) > 0.45 && hypot(x - 3.5, z - 3.5) < 4 ? of(['#5fa04c', '#79b85a', '#f2867a', '#fff4e0'], hash(x, z, y)) : 0), 0, 1 / 13);
    },
    // washing lines. Everything on them is a sock
    washing(m, vox) {
      vox(m, 0, 0, 0, 40, 22, 3, (x, y, z) => {
        if ((x < 2 || x > 37) && z < 2) return y < 21 ? '#7d583f' : 0;
        if (y === 19 - round(sin((x / 39) * PI) * 2) && z === 1) return '#efe7d6';
        const i = floor((x - 4) / 5),
          k = (x - 4) % 5,
          b = 18 - round(sin((x / 39) * PI) * 2),
          c = ['#f2867a', '#fff4e0', '#7fb0c4', '#f7c74e', '#a98be0', '#79b85a'][((i % 6) + 6) % 6];
        if (x > 3 && x < 38 && z === 1 && y <= b && y > b - 6) return y > b - 4 ? (k < 2 ? c : 0) : k < 4 ? c : 0;
        return 0;
      }, 4, 1 / 13);
    },
    lampPost(m, vox) {
      vox(m, 0, 0, 0, 7, 28, 7, (x, y, z) => {
        const q = max(abs(x - 3), abs(z - 3));
        if (y < 2) return q < 3 ? '#6b6478' : 0;
        if (y < 19) return q < 1 ? '#5a5266' : 0;
        if (y < 25) return q < 2 ? '*#ffe39a' : q < 3 && abs(x - 3) === abs(z - 3) ? '#4a4356' : 0;
        return q < 4 - (y - 24) ? '#4a4356' : 0;
      }, 0, 1 / 13);
    },
    gate(m, vox) {
      vox(m, 0, 0, 0, 13, 28, 5, (x, y, z) => {
        if (y > 24 + (x % 4 < 2 ? 3 : 0)) return 0;
        if (y > 21) return hash(x >> 1, y >> 1, z) > 0.5 ? '#b0a695' : '#9d9383';
        if (z < 1 || z > 3) return y % 9 < 2 ? '#5a5266' : 0;
        return x === 6 && y > 9 && y < 13 && z === 3 ? '#f0cb6a' : x % 3 === 0 ? '#6a4430' : hash(x, y >> 1) > 0.7 ? '#93643e' : '#82552f';
      }, 0, 1 / 12.6);
    },
    // the clock on the town tower has five hands
    lmClock(m, vox) {
      const S = 1 / 5;
      vox(m, 0, 0, 0, 20, 63, 20, (x, y, z) => {
        const a = x - 9.5,
          b = z - 9.5,
          q = max(abs(a), abs(b));
        if (y < 42) {
          if (q > (y < 3 ? 8.6 : 7.6)) return 0;
          if (b > 3 && abs(a) < 2.6 && y < 9 - (abs(a) > 2 ? 1 : 0)) return b < 5 ? '*#ffd777' : 0;
          if (q < 6) return 0;
          if (y > 28 && y < 40 && q > 7) {
            const u = abs(a) > abs(b) ? b : a,
              v = y - 34,
              r = hypot(u, v);
            if (r < 5.8) {
              if (r > 5) return '#6a4a36';
              const t = atan2(v, u);
              return [0.4, 1.7, 2.6, 4, 5.3].some((h) => abs(((t - h + 9.42) % 6.283) - 3.1415) > 2.98) ? '#3a3450' : '#fff4dc';
            }
          }
          if (y === 27 || y === 41 || y === 14) return '#b98a58';
          return hash(x >> 1, y >> 1, z >> 1) > 0.6 ? '#ead9ba' : '#dcc8a4';
        }
        const R = 9.6 - (y - 42) * 0.5;
        return q < R && (q > R - 2 || y < 43) ? (hash(x >> 1, y, z >> 1) > 0.5 ? '#c4604e' : '#ad5144') : 0;
      }, 0, S);
    },
    lily(m, vox) {
      vox(m, 0, -0.02, 0, 22, 2, 22, (x, y, z) => {
        const a = x - 10.5,
          b = z - 10.5,
          q = hypot(a, b);
        if (q > 10.6 || (abs(atan2(b, a) - 0.6) < 0.22 && q > 2)) return 0;
        return y === 1 ? (q > 9.4 ? '#6fb873' : 0) : q % 4 < 0.9 ? '#4f9a62' : '#3f8a58';
      }, 0, 1 / 11);
    },
    lotus(m, vox) {
      vox(m, 0, 0, 0, 15, 11, 15, (x, y, z) => {
        const a = x - 7,
          b = z - 7,
          q = hypot(a, b),
          t = atan2(b, a),
          p = 0.72 + 0.28 * cos(t * 6);
        if (q < 2 && y < 4) return '*#ffe08a';
        const r = y < 2 ? y * 2 + 2 : 3 + y * 0.42;
        return abs(q - r * (0.75 + 0.35 * p)) < 0.95 && y < 5 + p * 5 ? (y > 6 ? '#ffd9e6' : y > 3 ? '#f7a9c8' : '#e985b0') : 0;
      }, 4, 1 / 12);
    },
    reeds(m, vox) {
      vox(m, 0, -0.3, 0, 9, 24, 9, (x, y, z) => {
        const n = hash(x, z, 6);
        if (n < 0.86) return 0;
        const h = 12 + n * 10;
        return y < h ? (y > h - 6 && y < h - 1 ? '#7a4f38' : '#4f8f62') : 0;
      }, 4, 1 / 13);
    },
    raft(m, vox) {
      vox(m, 0, -0.1, 0, 22, 4, 16, (x, y, z) => (y < 2 ? (z % 4 === 3 ? 0 : of(['#a67a4c', '#93683f', '#b98a58'], hash(x >> 2, z >> 2))) : y === 2 && (x === 3 || x === 18) ? '#7d583f' : 0), 0, 1 / 12);
    },
    lmLotus(m, vox) {
      const S = 1 / 4.4;
      vox(m, 0, 0, 0, 44, 30, 44, (x, y, z) => {
        const a = x - 21.5,
          b = z - 21.5,
          q = hypot(a, b),
          t = atan2(b, a);
        if (q < 6.6 && y < 13) {
          if (b > 2 && abs(a) < 2.3 && y < 8) return q > 4.4 ? 0 : '*#fff0b8';
          return q > 5 || y > 11 ? (y > 10 ? '*#ffe08a' : hash(x >> 1, y >> 1, z >> 1) > 0.5 ? '#8fcf8a' : '#7cbf7c') : 0;
        }
        for (const [n, r0, h, k] of [
          [6, 8, 27, 0.45],
          [6, 11, 18, 0.62],
        ]) {
          const w = abs(((((t + (n === 6 && r0 === 11 ? 0.52 : 0)) / 6.2832) * n + 30.5) % 1) - 0.5) * 2;
          if (b > 6 && abs(a) < 4.6 && y < 13) continue;
          const top = h * (1 - w * w),
            r = r0 + y * k * (y > h * 0.7 ? 0.8 : 1) * (0.5 + 0.02 * y);
          if (y < top && y > 1 && abs(q - r) < 0.95) return y > top - 3 ? '#fff0f6' : y > h * 0.4 ? '#ffc4dc' : '#f09cc0';
        }
        return 0;
      }, 0, S);
    },
    hat1(m, vox) {
      vox(m, 0, 0, 0, 20, 11, 20, (x, y, z) => {
        const q = hypot(x - 9.5, z - 9.5);
        return y < 1 ? (q < 9.8 ? '#8a5a44' : 0) : q < 6 - (y > 8 ? 1 : 0) ? (y < 4 ? '#3f3a5c' : '#9c684e') : 0;
      }, 0, 1 / 13);
    },
    hat2(m, vox) {
      vox(m, 0, 0, 0, 16, 18, 16, (x, y, z) => {
        const q = hypot(x - 7.5, z - 7.5);
        return y > 15 ? (q < 2 ? '#fff4e0' : 0) : q < 7.4 - y * 0.42 ? (y < 3 ? '#fff4e0' : (y >> 1) % 3 ? '#d2584e' : '#f2867a') : 0;
      }, 0, 1 / 13);
    },
    hat3(m, vox) {
      vox(m, 0, 0, 0, 18, 12, 18, (x, y, z) => {
        const q = hypot(x - 8.5, z - 8.5);
        return y < 1 ? (q < 9 ? '#f0d79a' : 0) : q < 5.4 - max(0, y - 5) * 0.9 && y < 9 ? (y < 3 ? '#4f8f9a' : (x + y) % 2 ? '#e8c87e' : '#f0d79a') : 0;
      }, 0, 1 / 13);
    },
    umbrella(m, vox) {
      vox(m, 0, 0, 0, 24, 24, 24, (x, y, z) => {
        const a = x - 11.5,
          b = z - 11.5,
          q = hypot(a, b);
        if (y < 14) return q < 1 ? '#6a4a36' : 0;
        const r = 12 * Math.sqrt(max(0, 1 - ((y - 14) / 9) ** 2));
        return q < r && q > r - 2.2 ? (floor((atan2(b, a) / 6.2832) * 8 + 8) % 2 ? '#fff4e0' : '#e0605a') : 0;
      }, 0, 1 / 13);
    },
    umbrella2(m, vox) {
      vox(m, 0, 0, 0, 24, 24, 24, (x, y, z) => {
        const a = x - 11.5,
          b = z - 11.5,
          q = hypot(a, b);
        if (y < 14) return q < 1 ? '#6a4a36' : 0;
        const r = 12 * Math.sqrt(max(0, 1 - ((y - 14) / 9) ** 2));
        return q < r && q > r - 2.2 ? (floor((atan2(b, a) / 6.2832) * 8 + 8) % 2 ? '#f7c74e' : '#4f8f9a') : 0;
      }, 0, 1 / 13);
    },
    suitcase(m, vox) {
      vox(m, 0, 0, 0, 14, 12, 6, (x, y, z) => (y > 9 ? (z === 2 && (x === 5 || x === 8 || (y === 11 && x > 4 && x < 9)) ? '#4a3a34' : 0) : x === 3 || x === 10 ? '#d9b46a' : hash(x, y, z) > 0.8 ? '#a55d44' : '#94503a'), 0, 1 / 13);
    },
    coats(m, vox) {
      vox(m, 0, 0, 0, 16, 25, 10, (x, y, z) => {
        if (x > 6 && x < 9 && z > 3 && z < 6) return '#6a4a36';
        if (y < 2) return hypot(x - 7.5, z - 4.5) < 5 ? '#6a4a36' : 0;
        const c = x < 7 ? '#5a6f9a' : '#c9973f';
        return y > 7 && y < 21 && abs(abs(x - 7.5) - 3.5) < 2.6 + (21 - y) * 0.09 && z > 1 && z < 8 ? (y > 19 ? '#3f3a5c' : c) : 0;
      }, 0, 1 / 13);
    },
    boot(m, vox) {
      vox(m, 0, 0, 0, 14, 14, 8, (x, y, z) => (y < 5 ? (x < 13 - (y > 3 ? 1 : 0) ? (y < 1 ? '#3a3034' : '#7a4c3a') : 0) : x < 7 && y < 13 ? (y > 11 ? '#d9b46a' : z > 1 && z < 6 && x > 1 && x < 5 && y > 9 ? 0 : '#8a5844') : 0), 0, 1 / 13);
    },
    lmHat(m, vox) {
      const S = 1 / 4.4;
      vox(m, 0, 0, 0, 44, 34, 44, (x, y, z) => {
        const a = x - 21.5,
          b = z - 21.5,
          q = hypot(a, b);
        if (y < 30) {
          const R = 9.6 + abs(y - 14) * 0.13;
          if (q > R) return 0;
          if (b > 4 && abs(a) < 2.6 && y < 9 - abs(a) * 0.5) return q > 7 ? 0 : '*#ffd777';
          if (q < R - 3) return 0;
          return y > 2 && y < 8 ? '#c2473f' : hash(x >> 1, y >> 1, z >> 1) > 0.7 ? '#403a58' : '#35304a';
        }
        return y < 32 ? (q < 17 + abs(a) * 0.12 && q > 5 ? (q > 16 ? '#5a5374' : '#403a58') : 0) : abs(a) > 14 && q < 19 && y < 34 ? '#403a58' : 0;
      }, 0, S);
    },
    shroom1: mushroom(['#8a4a78', '#a05c8c'], '#ffb8e0'),
    shroom2: mushroom(['#3f6a8a', '#4f80a0'], '#9ff0ff', '#7ce0f0'),
    shroomS(m, vox) {
      vox(m, 0, 0, 0, 13, 9, 13, (x, y, z) => {
        for (const [a, b, h, r] of [[3, 4, 5, 2.6], [8, 8, 7, 3.2], [9, 2, 3, 2]]) {
          const q = hypot(x - a, z - b);
          if (y < h - 1 && q < 0.8) return '#cfc3b4';
          if (y >= h - 1 && y < h + 1 && q < r - (y - h + 1) * 0.9) return '*' + (y === h ? '#8ff0ea' : '#5cc8d8');
        }
        return 0;
      }, 0, 1 / 13);
    },
    fern(m, vox) {
      vox(m, 0, 0, 0, 17, 8, 17, (x, y, z) => {
        const a = x - 8,
          b = z - 8,
          q = hypot(a, b),
          t = abs(((atan2(b, a) / 6.2832) * 7 + 14.5) % 1 - 0.5);
        return q < 8.5 && t < 0.2 && y === round(sin((q / 9) * 2.6) * 6) ? ((x + z) % 2 ? '#2f5f5a' : '#3f7a6c') : 0;
      }, 4, 1 / 13);
    },
    lmShroom(m, vox) {
      const S = 1 / 4.4;
      vox(m, 0, 0, 0, 48, 44, 48, (x, y, z) => {
        const a = x - 23.5,
          b = z - 23.5,
          q = hypot(a, b);
        if (y < 25) {
          const R = 7 + (y < 6 ? (6 - y) * 0.6 : 0) + (y > 20 ? (y - 20) * 0.5 : 0);
          if (q > R) return 0;
          if (b > 3 && abs(a) < 2.4 && y < 8) return q > 5.4 ? 0 : '*#ffd777';
          return q < R - 3 ? 0 : hash(x >> 1, y >> 2, z >> 1) > 0.6 ? '#d8cbd4' : '#c2b4c4';
        }
        const t = (y - 25) / 18,
          R = 23 * Math.sqrt(max(0, 1 - t * t));
        if (q > R || (y > 27 && q < R - 4 && y < 40)) return 0;
        if (y < 27) return q < 7 ? 0 : (floor((atan2(b, a) / 6.2832) * 40 + 40) % 2 ? '*#7ce0f0' : '#4f7f9a');
        return hash(x >> 2, (y >> 2) + (z >> 2) * 9, 5) > 0.76 ? '*#c8a4ff' : hash(x >> 1, y >> 1, z >> 1) > 0.7 ? '#6d58a8' : '#5b4893';
      }, 0, S);
    },
    wheat(m, vox) {
      vox(m, 0, 0, 0, 13, 13, 13, (x, y, z) => {
        const n = hash(x, z, 4);
        if (n < 0.68) return 0;
        const h = 8 + n * 5;
        return y < h ? (y > h - 4 ? '#f4c95a' : '#d39a3e') : 0;
      }, 4, 1 / 13);
    },
    fence(m, vox) {
      vox(m, 0, 0, 0, 14, 9, 3, (x, y, z) => ((x === 2 || x === 11) && z < 2 ? '#8a6446' : (y === 4 || y === 7) && z === 1 ? '#a67a4c' : 0), 0, 1 / 14);
    },
    // the sheep are as big as hills. She did say "big and fluffy"
    sheep(m, vox) {
      const S = 1 / 5;
      vox(m, 0, 0, 0, 22, 17, 14, (x, y, z) => {
        const b = ball(9, 10, 6.5, 8.6, 6.4, ['#d9cdb8', '#eadfca', '#f6eedd', '#fffaf0'], 1.2)(x, y, z);
        if (b) return b;
        if (y < 5 && (x === 5 || x === 13) && (z === 4 || z === 9)) return '#4a4046';
        if (box(x, y, z, 17, 21, 8, 13, 4, 9)) return y === 11 && (z === 4 || z === 9) && x > 19 ? '#fffaf0' : '#4a4046';
        return 0;
      }, 0, S);
    },
    mill(m, vox) {
      const S = 1 / 6;
      vox(m, 0, 0, 0, 20, 34, 20, (x, y, z) => {
        const q = hypot(x - 9.5, z - 9.5);
        if (y < 26) return q < 8 - y * 0.13 ? (z > 14 && abs(x - 9.5) < 2 && y < 6 ? '#6a4430' : y % 9 === 5 && z > 13 && abs(x - 9.5) < 1.4 ? '#7fb0c4' : hash(x >> 1, y >> 1, z >> 1) > 0.7 ? '#e6d5b4' : '#f2e6cc') : 0;
        return q < 7 - (y - 26) * 0.85 ? (hash(x >> 1, y, z >> 1) > 0.5 ? '#b5563f' : '#9c4836') : 0;
      }, 0, S);
    },
    sails(m, vox) {
      const S = 1 / 6;
      vox(m, 0, -20 * S, 0, 41, 41, 2, (x, y, z) => {
        const a = x - 20,
          b = y - 20;
        if (hypot(a, b) < 2) return '#6a4430';
        const f = (u, v) => (abs(u) < 0.8 && abs(v) < 20 ? '#7d583f' : abs(v) > 4 && abs(v) < 20 && u * v > 0 && abs(u) < 6 && z === 0 ? (abs(u) % 3 < 1 || abs(v) % 4 < 1 ? '#a67a4c' : '#fff4e0') : 0);
        return f(a, b) || f(-b, a);
      }, 0, S);
    },
    lmMill(m, vox) {
      const S = 1 / 4;
      vox(m, 0, 0, 0, 24, 42, 24, (x, y, z) => {
        const a = x - 11.5,
          b = z - 11.5,
          q = hypot(a, b),
          R = 9.4 - y * 0.1;
        if (y < 32) {
          if (q > R + (y === 16 || y === 17 ? 1.6 : 0)) return 0;
          if (b > 4 && abs(a) < 2.4 && y < 8 - abs(a) * 0.4) return q > 7 ? 0 : '*#ffd777';
          if (q < R - 2.4) return 0;
          if (y === 16 || y === 17) return '#8a6446';
          return y % 11 > 6 && y > 10 && abs(a) < 1.6 && b > 0 ? '*#ffe39a' : hash(x >> 1, y >> 1, z >> 1) > 0.7 ? '#e6d5b4' : '#f2e6cc';
        }
        return q < 7.6 - (y - 32) * 0.72 ? (hash(x >> 1, y, z >> 1) > 0.5 ? '#b5563f' : '#9c4836') : 0;
      }, 0, S);
    },
    comb(m, vox) {
      vox(m, 0, 0, 0, 20, 20, 6, (x, y, z) => {
        const r = floor(y / 5),
          c = (x + (r % 2) * 3) % 6;
        if (hypot(x - 9.5, y - 9) > 10.5) return 0;
        return c === 0 || y % 5 === 0 || z === 0 ? '#c97f22' : z < 4 ? (hash(floor((x + (r % 2) * 3) / 6), r) > 0.35 ? '*#ffb52e' : 0) : 0;
      }, 0, 1 / 11);
    },
    dripper(m, vox) {
      vox(m, 0, 0, 0, 9, 13, 9, (x, y, z) => {
        const q = hypot(x - 4, z - 4);
        return q < 4.4 - y * 0.3 - hash(x, z) * 0.7 ? (hash(x, y, z) > 0.8 ? '#ffce5c' : '#f0a02c') : 0;
      }, 0, 1 / 13);
    },
    cactus(m, vox) {
      vox(m, 0, 0, 0, 13, 16, 5, (x, y, z) => (box(x, y, z, 5, 7, 0, 15, 1, 3) || box(x, y, z, 1, 4, 6, 7, 1, 3) || box(x, y, z, 0, 2, 6, 11, 1, 3) || box(x, y, z, 8, 12, 4, 5, 1, 3) || box(x, y, z, 10, 12, 4, 9, 1, 3) ? (y === 15 || (y === 11 && x < 3) ? '#f7a9c8' : (x + z) % 2 ? '#5f9a5a' : '#4f8850') : 0), 0, 1 / 13);
    },
    lmHive(m, vox) {
      const S = 1 / 4.2;
      vox(m, 0, 0, 0, 34, 38, 34, (x, y, z) => {
        const a = x - 16.5,
          b = z - 16.5,
          q = hypot(a, b),
          band = floor(y / 5),
          R = (y < 8 ? 11 + y * 0.35 : 14 * Math.sqrt(max(0, 1 - ((y - 8) / 30) ** 2))) + (y % 5 === 4 ? -1 : 0);
        if (q > R) return 0;
        if (b > 5 && hypot(a, y - 3) < 5) return q > R - 5 ? 0 : '*#ffb52e';
        if (q < R - 4) return 0;
        if (y > 14 && b > 0 && hypot(a - 5, y - 20) < 2.4) return '*#ffb52e';
        return y % 5 === 4 ? '#b06f22' : band % 2 ? '#e8a838' : '#dc9630';
      }, 0, S);
    },
    pine(m, vox) {
      vox(m, 0, 0, 0, 3, 5, 3, bark, 0, 1 / 8);
      vox(m, 0, 4 / 8, 0, 13, 19, 13, (x, y, z) => {
        const t = y % 6,
          R = (6.6 - floor(y / 6) * 1.7) * (1 - t / 9);
        return y < 18 && hypot(x - 6, z - 6) + hash(x, y, z) * 0.8 < R ? of(t < 1 ? ['#3a7d63', '#33705a'] : ['#4f9a76', '#5caa82', '#458c6b'], hash(x, y, z + 5)) : 0;
      }, 4, 1 / 8);
    },
    windsock(m, vox) {
      vox(m, 0, 0, 0, 24, 30, 6, (x, y, z) => (x < 2 && z > 1 && z < 4 ? '#c9c2d2' : x > 1 && hypot(y - 25 + x * 0.12, z - 2.5) < 3.4 - x * 0.07 ? (floor(x / 5) % 2 ? '#fff4e0' : '#e8703f') : 0), 4, 1 / 13);
    },
    cloud(m, vox) {
      const c = ['#d6e6f4', '#e8f2fa', '#f6fbff', '#ffffff'];
      vox(m, 0, 0, 0, 30, 11, 18, either(ball(14, 4, 8.5, 9, 6, c), ball(6, 3, 9, 6, 4, c), ball(23, 3, 8, 6.4, 4.4, c)), 0, 1 / 4);
    },
    isle(m, vox) {
      vox(m, 0, -3.2, 0, 18, 18, 18, (x, y, z) => {
        const q = hypot(x - 8.5, z - 8.5) + hash(x >> 1, y >> 1, z >> 1) * 1.6;
        return q < 2 + y * 0.42 ? (y > 15 ? (hash(x, z) > 0.6 ? '#8ccf72' : '#74ba62') : (y >> 1) % 3 ? '#a88a78' : '#937564') : 0;
      }, 0, 1 / 5);
    },
    lmWind(m, vox) {
      const S = 1 / 4.4;
      vox(m, 0, 0, 0, 24, 52, 24, (x, y, z) => {
        const a = x - 11.5,
          b = z - 11.5,
          q = hypot(a, b),
          t = atan2(b, a);
        if (y < 42) {
          const R = 7.4 - y * 0.06;
          if (q > R + (y % 14 === 13 ? 1.3 : 0)) return 0;
          if (b > 3 && abs(a) < 2.4 && y < 8) return q > 5.5 ? 0 : '*#ffd777';
          if (q < R - 2.4) return 0;
          return y % 14 === 13 ? '#e8b03a' : ((((t / 6.2832) * 6 + y * 0.09) % 1) + 1) % 1 > 0.55 ? '#6fb4d8' : '#f4f8fc';
        }
        return q < 9 - (y - 42) * 0.9 ? (y === 42 ? '#e8b03a' : '#e8703f') : 0;
      }, 0, S);
    },
    menhir(m, vox) {
      vox(m, 0, -0.1, 0, 12, 30, 8, (x, y, z) => {
        const w = 5.4 - y * 0.07 - (y > 24 ? (y - 24) * 0.6 : 0),
          n = hash(x >> 1, y >> 1, z >> 1);
        if (abs(x - 5.5) > w + n * 0.6 || abs(z - 3.5) > 3 + n * 0.8 - y * 0.03) return 0;
        return z > 5 && y > 12 && y < 20 && abs(x - 5.5) < 2.2 && (abs(hypot(x - 5.5, y - 16) - 2.4) < 0.7) ? '*#9fb4ff' : n > 0.7 ? '#7a7f9c' : n > 0.3 ? '#686d8a' : '#585c78';
      }, 0, 1 / 11);
    },
    pineD(m, vox) {
      vox(m, 0, 0, 0, 3, 5, 3, () => '#3d3446', 0, 1 / 8);
      vox(m, 0, 4 / 8, 0, 13, 19, 13, (x, y, z) => {
        const t = y % 6,
          R = (6.6 - floor(y / 6) * 1.7) * (1 - t / 9);
        return y < 18 && hypot(x - 6, z - 6) + hash(x, y, z) * 0.8 < R ? of(['#2d4a63', '#365872', '#264058'], hash(x, y, z + 5)) : 0;
      }, 4, 1 / 8);
    },
    // a door with no house
    lmDoor(m, vox) {
      const S = 1 / 5;
      vox(m, 0, 0, 0, 26, 40, 9, (x, y, z) => {
        const a = x - 12.5;
        if (y < 3) return y < 3 - floor((z > 6 ? 8 - z : 2) * 0) ? (hash(x >> 1, y, z >> 1) > 0.5 ? '#6f7490' : '#5f6480') : 0;
        const arch = y < 27 ? abs(a) < 9.6 : hypot(a, y - 27) < 9.8,
          hole = y < 27 ? abs(a) < 6.6 : hypot(a, y - 27) < 6.8;
        if (arch && !hole) return z > 1 && z < 7 ? (y % 6 === 5 ? '#e8b03a' : hash(x >> 1, y >> 1, z) > 0.6 ? '#8a90b0' : '#777d9c') : 0;
        if (hole && z > 2 && z < 6) {
          if (abs(a) < 0.6) return '*#fff0b8';
          if (abs(a) > 1.4 && abs(a) < 2.6 && y > 13 && y < 16 && z === 5) return '#f0cb6a';
          return y % 9 < 1 ? '#3a3450' : floor(abs(a)) % 3 === 2 ? '#7a3f4c' : '#8f4c58';
        }
        return hypot(a, y - 37) < 1.8 && z > 2 && z < 6 ? '*#ffe39a' : 0;
      }, 0, S);
    },
    step(m, vox) {
      vox(m, 0, 0, 0, 20, 3, 12, (x, y, z) => (z < 12 - y * 4 ? (hash(x >> 1, y, z >> 1) > 0.5 ? '#c9c2d2' : '#b3abc2') : 0), 0, 1 / 13);
    },
    // little story spots
    picnic(m, vox) {
      vox(m, 0, 0, 0, 28, 7, 22, (x, y, z) => {
        if (y === 0) return (floor(x / 4) + floor(z / 4)) % 2 ? '#e0605a' : '#fff4e0';
        if (box(x, y, z, 18, 25, 1, 5, 3, 9)) return y === 5 && z > 3 && z < 9 ? '#c08a50' : (x + y) % 2 ? '#a67a4c' : '#93683f';
        return y === 1 && [[6, 6], [6, 15], [13, 11]].some(([a, b]) => hypot(x - a, z - b) < 2.4) ? '#f4f8fc' : y === 2 && [[6, 6], [13, 11]].some(([a, b]) => hypot(x - a, z - b) < 1.3) ? '#e8b03a' : 0;
      }, 0, 1 / 13);
    },
    sign(m, vox) {
      vox(m, 0, 0, 0, 16, 17, 4, (x, y, z) => (x > 6 && x < 9 && z < 2 && y < 16 ? '#6a4a36' : y > 7 && y < 15 && z === 2 ? (x < 1 || x > 14 || y === 8 || y === 14 ? '#8a6446' : y % 2 && x > 2 && x < 13 - (y % 3) ? '#6a4a36' : '#e8d3a4') : 0), 0, 1 / 13);
    },
    /* ---- big moves: things that drop in from nowhere */
    bigBell(m, vox) {
      const S = 1 / 7;
      vox(m, 0, 0, 0, 24, 27, 24, (x, y, z) => {
        const q = hypot(x - 11.5, z - 11.5),
          R = y < 3 ? 11.4 - y * 0.7 : y < 18 ? 9 - (y - 3) * 0.16 : y < 23 ? 6.6 - (y - 18) * 1.1 : 1.4;
        if (y > 22) return hypot(x - 11.5, y - 24) < 2.4 && hypot(x - 11.5, y - 24) > 1 && abs(z - 11.5) < 1 ? '#c9993f' : 0;
        if (y < 3 && q < 2.4) return '#8a5a3a';
        return q < R && (q > R - 2 || y > 20) ? (y === 3 || y === 6 || y === 17 ? '#fff0b0' : hash(x >> 1, y >> 1, z >> 1) > 0.75 ? '#ffdc72' : '#f0b83e') : 0;
      }, 0, S);
    },
    bigSun(m, vox) {
      vox(m, 0, -1.1, 0, 16, 16, 16, (x, y, z) => {
        const q = hypot(x - 7.5, y - 7.5, z - 7.5) + hash(x >> 1, y >> 1, z >> 1) * 1.2;
        return q < 7.6 ? (q < 7 && hash(x, y, z) > 0.4 ? '*#fff3c0' : '*#ffb93e') : 0;
      }, 0, 1 / 7);
    },
    bigShield(m, vox) {
      vox(m, 0, 0, 0, 24, 28, 5, (x, y, z) => {
        const a = abs(x - 11.5),
          w = y > 10 ? 11 : 11 * Math.sqrt(max(0, 1 - ((10 - y) / 11) ** 2));
        if (a > w || y > 27 - (a < 3 ? 0 : 1)) return 0;
        if (z > 2 && hypot(x - 11.5, y - 16) < 5) return z === 4 && hypot(x - 11.5, y - 16) > 4 ? 0 : '#ffd35c';
        return z > 0 && z < 4 ? (a > w - 2 || y > 25 ? '#ffd35c' : (a < 1.6 ? '#fff4e0' : '#4f7fb0')) : 0;
      }, 0, 1 / 7);
    },
    bigSpoon(m, vox) {
      vox(m, 0, 0, 0, 13, 40, 5, (x, y, z) => {
        const a = x - 6;
        if (y > 24) {
          const q = hypot(a / 5.8, (y - 32) / 7.8);
          return q < 1 && (z < 2 || q > 0.75) && z < 4 ? (q > 0.8 ? '#fff4d8' : '#e8d9b8') : 0;
        }
        return abs(a) < 1.4 + (y < 3 ? 0.8 : 0) && z < 2 ? '#d8c49c' : 0;
      }, 0, 1 / 12);
    },
    bigArrow(m, vox) {
      vox(m, 0, 0, 0, 5, 30, 5, (x, y, z) => {
        const a = abs(x - 2),
          b = abs(z - 2);
        if (y < 5) return a + b <= y * 0.5 ? '*#bfeaff' : 0;
        if (y > 23) return a === 0 || b === 0 ? '#e0605a' : 0;
        return a + b === 0 ? '#8a5a3a' : 0;
      }, 0, 1 / 14);
    },
    /* ---- the spire on the start screen: ten stone drums, each with its own little world on the ledge, and a lit room at the top */
    drum(m, vox) {
      vox(m, 0, 0, 0, 42, 13, 42, (x, y, z) => {
        const dx = x - 20.5, dz = z - 20.5, q = hypot(dx, dz);
        if (y < 2) return q < 20.6 && q > 10 ? (y ? (hash(x >> 1, z >> 1) > 0.5 ? '#d8d4e4' : '#cfcadd') : '#6d6488') : 0;
        if (q > 14.4 || q < 12) return 0;
        const a = round((atan2(dx, dz) + PI) * 3.2);
        return y === 12 ? '#8d83aa' : (a + (y >> 2)) % 2 === 0 ? (hash(a, y >> 2) > 0.5 ? '#7a7098' : '#746a92') : hash(a, y >> 2, 3) > 0.6 ? '#6a6088' : '#70668e';
      }, 0, 1 / 6);
    },
    win0(m, vox) {
      vox(m, 0, 0, 0, 7, 8, 3, (x, y, z) => (x === 0 || x === 6 || y === 0 || (y === 7 && abs(x - 3) < 3) ? '#4a4166' : y < 7 && z < 2 ? '#1b1636' : 0), 0, 1 / 9);
    },
    win1(m, vox) {
      vox(m, 0, 0, 0, 7, 8, 3, (x, y, z) => (x === 0 || x === 6 || y === 0 || (y === 7 && abs(x - 3) < 3) ? '#5a4a5e' : y < 7 && z < 2 ? (x === 3 || y === 4 ? '#a8622e' : '*#ffc65c') : 0), 0, 1 / 9);
    },
    crown(m, vox) {
      vox(m, 0, 0, 0, 34, 64, 34, (x, y, z) => {
        const q = hypot(x - 16.5, z - 16.5), a = atan2(x - 16.5, z - 16.5);
        if (y < 4) return q < 12 + y ? (y === 3 ? '#a79cc2' : '#6d6488') : 0;
        if (y < 7) return q < 15 && q > 13 && (y === 6 || round(a * 6) % 2 === 0) ? '#8d83aa' : 0;
        if (y < 20) {
          if (q < 4.6 - abs(y - 11) * 0.42 && y > 5) return y < 14 ? '*#ffe9b0' : '*#ffcf7a';
          return q > 9 && q < 11 && abs(sin(a * 3)) < 0.24 ? '#584e78' : 0;
        }
        if (y === 20) return q < 14.5 ? '#4b3d80' : 0;
        const r = 14.2 * (1 - (y - 20) / 34) ** 1.25;
        if (y < 54) return q < max(r, 1) ? ((y - 20) % 6 === 0 ? '#8a72d0' : hash(round(a * 5), y >> 1) > 0.6 ? '#6b57ad' : '#5d4a9c') : 0;
        return q < (y > 58 ? 2.4 - abs(y - 61) * 0.7 : 1) ? '#ffd35c' : 0;
      }, 0, 1 / 6);
    },
    // the great door in two halves, for the film where it opens
    doorFrame(m, vox) {
      vox(m, 0, 0, 0, 20, 24, 6, (x, y, z) => {
        const a = abs(x - 9.5), arch = y < 14 ? 1 : hypot(a, y - 14) < 9.6, ins = y < 14 ? a < 6.5 : hypot(a, y - 14) < 6.5;
        return !arch || (ins && z > 0) ? 0 : ins ? '*#ffe39a' : hash(x >> 1, y >> 1) > 0.5 ? '#9a8fb6' : '#8d83aa';
      }, 0, 1 / 8);
    },
    leafL(m, vox) {
      vox(m, 0, 0, 0, 7, 21, 2, (x, y) => (y < 14 || hypot(6.5 - x, y - 14) < 6.5 ? (x === 5 && y > 8 && y < 11 ? '#f0cb6a' : y % 8 === 3 ? '#4a3040' : x % 3 === 2 ? '#5d3d2e' : '#7a5240') : 0), 0, 1 / 8);
    },
    leafR(m, vox) {
      vox(m, 0, 0, 0, 7, 21, 2, (x, y) => (y < 14 || hypot(x + 0.5, y - 14) < 6.5 ? (x === 1 && y > 8 && y < 11 ? '#f0cb6a' : y % 8 === 3 ? '#4a3040' : x % 3 === 1 ? '#5d3d2e' : '#7a5240') : 0), 0, 1 / 8);
    },
    lantern(m, vox) {
      vox(m, 0, 0, 0, 9, 13, 9, (x, y, z) => {
        const a = abs(x - 4), b = abs(z - 4), q = max(a, b);
        if (y < 2) return q < 4 ? '#6a4a36' : 0;
        if (y < 8) return a === 3 && b === 3 ? '#8a6446' : q < 3 ? (q < 2 ? '*#fff3c0' : '*#ffc65c') : 0;
        if (y < 10) return q < 4 - (y - 8) ? '#6a4a36' : 0;
        return b === 0 && (y === 12 ? a < 2 : a === 2) ? '#c9993f' : 0;
      }, 0, 1 / 20);
    },
    hand(m, vox) {
      vox(m, 0, 0, 0, 9, 11, 1, (x, y) => (y < 5 ? x > 1 && x < 7 : y < 10 - abs(x - 4) * 0.6 ? x > 1 && x < 8 && x % 2 === 0 : y === 5 && x < 2) ? '#4a2c3a' : 0, 0, 1 / 14);
    },
    bigDoor(m, vox) {
      vox(m, 0, 0, 0, 20, 24, 6, (x, y, z) => {
        const a = abs(x - 9.5), arch = y < 14 ? 1 : hypot(a, y - 14) < 9.6, ins = y < 14 ? a < 6.5 : hypot(a, y - 14) < 6.5;
        if (!arch) return 0;
        if (!ins) return hash(x >> 1, y >> 1) > 0.5 ? '#9a8fb6' : '#8d83aa';
        return z < 3 ? (a < 1 ? '*#ffe9a0' : (x >> 1) % 2 ? '#6a4634' : '#7a5240') : 0;
      }, 0, 1 / 8);
    },
  };

  /* ---------- the ten worlds ----------
     land: 'hill' rises softly, 'pads' floats on water, 'cliff' has walls around it, 'sky' has nothing around it
     far: [model, how often, smallest, biggest], near: the same for the first row, deco: small things on the open ground */
  const W = [
    null,
    {
      land: 'hill', rise: 0.42, bump: 0.5, ground: ['#d3b850', '#c4ad4c', '#a9b551'], path: '#c99a62', wild: ['#a3b34e', '#86a84c'],
      fog: '#f3e2c0', sky: '#8cc6e2', sun: [0.72, 0.58, 0.34], amb: [0.52, 0.55, 0.6], gnd: [0.42, 0.38, 0.3], sunE: 0.62, night: 0,
      far: [['tree1', 0.42, 0.9, 1.5], ['tree2', 0.1, 0.8, 1.2], ['hay', 0.06, 1, 1.4]], near: [['bush', 0.3, 0.8, 1.3], ['tree1', 0.16, 0.8, 1.1], ['grass', 0.5, 1.2, 1.7]],
      deco: [['grass', 0.3, 0.8, 1.4], ['flowers', 0.09, 0.8, 1.2]], rock: 'hay', mark: 'lmOak', story: 'picnic', dust: [1, 0.95, 0.7], mistake: 'The sun is square',
    },
    {
      land: 'hill', rise: 0.25, bump: 0.35, ground: ['#5f8f7a', '#558572', '#6a9a80'], path: '#8f7a86', wild: ['#4a7a6c', '#437062'],
      fog: '#8f6f9c', sky: '#e8886a', sun: [0.5, 0.26, 0.24], amb: [0.4, 0.36, 0.5], gnd: [0.28, 0.24, 0.36], sunE: 0.5, sunA: 2.4, night: 0.62,
      far: [['treeFruit', 0.62, 0.95, 1.45]], near: [['treeFruit', 0.34, 0.8, 1.15], ['bushD', 0.3, 0.8, 1.2]], rows: 1,
      deco: [['grassG', 0.2, 0.8, 1.3], ['fruit', 0.05, 1, 1.6]], rock: 'treeFruit', mark: 'lmOldTree', story: 'sign', dust: [1, 0.8, 0.4], mistake: 'The apples are lanterns',
    },
    {
      land: 'hill', rise: 0, bump: 0, ground: ['#d8c4a0', '#cdb893', '#e0cfae'], path: '#b8a48a', wild: ['#c9b48e', '#b9ab7c'],
      fog: '#f6ead2', sky: '#5fb0e6', sun: [0.7, 0.62, 0.48], amb: [0.55, 0.58, 0.66], gnd: [0.46, 0.42, 0.38], sunE: 1.02, night: 0,
      houses: ['house1', 'house2', 'house3'], far: [['tree1', 0.12, 0.7, 1], ['pot', 0.12, 1, 1.5]], near: [['crate', 0.1, 0.9, 1.3], ['barrel', 0.1, 0.9, 1.2], ['pot', 0.16, 0.9, 1.4], ['lampPost', 0.05, 1, 1.1], ['tree1', 0.05, 0.7, 0.8]],
      deco: [['flowers', 0.02, 0.8, 1]], lines: 'washing', rock: 'barrel', mark: 'lmClock', gate: 'gate', story: 'sign', dust: null, mistake: 'The clock has five hands',
    },
    {
      land: 'pads', bump: 0, ground: ['#3f8f62', '#3a865c', '#4a9a6a'], path: '#6fb873', wa: '#16365e', wb: '#2a5f8c',
      fog: '#24365f', sky: '#0b1030', sun: [0.3, 0.38, 0.62], amb: [0.3, 0.36, 0.56], gnd: [0.16, 0.2, 0.36], sunE: 0.95, night: 0.85,
      far: [['lily', 0.12, 0.8, 1.7], ['lotus', 0.05, 1, 1.8], ['raft', 0.012, 1, 1.2]], near: [['reeds', 0.2, 0.8, 1.2], ['lily', 0.1, 0.6, 1]],
      deco: [['lotus', 0.025, 0.6, 0.9]], rock: 'lotus', mark: 'lmLotus', story: 'sign', dust: [0.7, 0.95, 1], glow: ['lotus', [1.1, 0.7, 0.9], 1.8], mistake: 'One part of the sky has no stars',
    },
    {
      land: 'hill', rise: 0.55, bump: 0.8, ground: ['#7fae6a', '#74a462', '#8ab872'], path: '#c9a87c', wild: ['#72a05e', '#668f56'],
      fog: '#dcecf2', sky: '#6cb8e8', sun: [0.66, 0.56, 0.42], amb: [0.54, 0.58, 0.66], gnd: [0.42, 0.42, 0.4], sunE: 0.8, night: 0, wind: 2,
      far: [['umbrella', 0.12, 0.9, 1.5], ['umbrella2', 0.12, 0.9, 1.5], ['hat1', 0.1, 1.2, 2.6], ['hat2', 0.1, 1, 2.2], ['hat3', 0.1, 1.2, 2.4], ['coats', 0.1, 1, 1.3], ['tree1', 0.1, 0.8, 1]],
      near: [['suitcase', 0.18, 0.9, 1.4], ['boot', 0.12, 0.8, 1.4], ['hat1', 0.08, 0.7, 1.1], ['coats', 0.08, 0.9, 1.1]],
      deco: [['grassG', 0.16, 0.8, 1.3], ['hat3', 0.012, 0.5, 0.7], ['boot', 0.01, 0.6, 0.7]], rock: 'suitcase', mark: 'lmHat', story: 'sign', dust: null, mistake: 'Everything lost, but only left shoes',
    },
    {
      land: 'hill', rise: 0.3, bump: 0.4, ground: ['#3c4a66', '#36435e', '#435270'], path: '#5a5478', wild: ['#33405c', '#2c3852'],
      fog: '#1d2340', sky: '#0d0f22', sun: [0.16, 0.2, 0.36], amb: [0.26, 0.28, 0.46], gnd: [0.14, 0.14, 0.28], sunE: 0.9, night: 1, old: 0.62,
      far: [['shroom1', 0.3, 0.9, 1.9], ['shroom2', 0.24, 0.9, 1.9]], near: [['shroom1', 0.14, 0.7, 1.1], ['shroom2', 0.14, 0.7, 1.1], ['fern', 0.3, 0.8, 1.2]],
      deco: [['shroomS', 0.05, 0.7, 1.1], ['fern', 0.05, 0.6, 0.9]], rock: 'shroom2', mark: 'lmShroom', story: 'sign', dust: [0.5, 0.95, 0.95], glow: ['shroom2', [0.4, 0.95, 1.1], 2.4], mistake: 'The mushrooms hold the moon up',
    },
    {
      land: 'hill', rise: 0.2, bump: 0.45, ground: ['#d29a45', '#c68f40', '#dca850'], path: '#a8714a', wild: ['#c98f3e', '#b98038'],
      fog: '#f4bd86', sky: '#e88a72', sun: [0.8, 0.46, 0.24], amb: [0.5, 0.44, 0.5], gnd: [0.42, 0.32, 0.32], sunE: 0.42, sunA: 2.2, night: 0.15, wind: 1.8,
      far: [['wheat', 0.75, 1, 1.4], ['sheep', 0.02, 0.9, 1.3], ['mill', 0.02, 1, 1.3]], near: [['wheat', 0.6, 0.9, 1.2], ['fence', 0.2, 1, 1]],
      deco: [['wheat', 0.03, 0.6, 0.8], ['grass', 0.12, 0.7, 1]], rock: 'hay', mark: 'lmMill', sails: 1, story: 'sign', dust: [1, 0.8, 0.5], mistake: 'The sheep are bigger than the windmills',
    },
    {
      land: 'cliff', bump: 0, ground: ['#e0a35c', '#d59650', '#eab06c'], path: '#c07a42', wild: ['#d17f42', '#c06f3a'], cliff: '#cf7f45', wa: '#e8961e', wb: '#ffc04a',
      fog: '#ffd9a0', sky: '#ef9a56', sun: [0.76, 0.52, 0.3], amb: [0.54, 0.46, 0.44], gnd: [0.5, 0.36, 0.28], sunE: 0.9, night: 0,
      far: [['cactus', 0.07, 1, 1.6], ['comb', 0.05, 1, 1.6]], near: [['dripper', 0.12, 0.9, 1.6], ['cactus', 0.04, 0.8, 1.1]],
      deco: [['dripper', 0.02, 0.6, 0.9], ['cactus', 0.015, 0.7, 1]], rock: 'comb', mark: 'lmHive', story: 'sign', dust: [1, 0.85, 0.5], mistake: 'The canyon has buttons, like a coat',
    },
    {
      land: 'sky', bump: 0, ground: ['#7cc46a', '#70b860', '#88ce74'], path: '#b98a58', cliff: '#a88470',
      fog: '#d3ebfa', sky: '#4a9fe6', sun: [0.68, 0.6, 0.46], amb: [0.58, 0.62, 0.7], gnd: [0.46, 0.5, 0.58], sunE: 0.98, night: 0, wind: 2.6,
      far: [['isle', 0.018, 0.8, 1.6], ['cloud', 0.014, 0.7, 1.4]], near: [], bridges: 1,
      deco: [['grassG', 0.14, 0.8, 1.3], ['flowers', 0.07, 0.8, 1.2], ['pine', 0.022, 0.6, 0.9], ['windsock', 0.012, 0.9, 1.1]], rock: 'pine', mark: 'lmWind', gate: 'gate', story: 'picnic', dust: [1, 1, 1], mistake: 'The birds walk',
    },
    {
      land: 'hill', rise: 0.5, bump: 0.35, ground: ['#4b5f86', '#445779', '#546a92'], path: '#6f7494', wild: ['#3d4f70', '#354663'],
      fog: '#2a3158', sky: '#0c0e28', sun: [0.28, 0.33, 0.58], amb: [0.32, 0.35, 0.55], gnd: [0.18, 0.18, 0.34], sunE: 0.9, night: 0.95,
      far: [['pineD', 0.45, 0.9, 1.6], ['menhir', 0.04, 0.8, 1.2]], near: [['pineD', 0.16, 0.8, 1.1], ['menhir', 0.12, 0.7, 1.1], ['bushD', 0.14, 0.8, 1.1]],
      deco: [['grassD', 0.2, 0.8, 1.3]], rock: 'menhir', mark: 'lmDoor', story: 'sign', lamps: 1, dust: [0.7, 0.75, 1], mistake: 'It’s a door with no house',
    },
  ];
  const vn = (x, y, s) => {
    const i = floor(x),
      j = floor(y),
      f = (v) => v * v * (3 - 2 * v),
      a = f(x - i),
      b = f(y - j);
    return (hash(i, j, s) * (1 - a) + hash(i + 1, j, s) * a) * (1 - b) + (hash(i, j + 1, s) * (1 - a) + hash(i + 1, j + 1, s) * a) * b;
  };

  /* ---------- building one floor ---------- */
  function build(fl) {
    const w = W[fl.f],
      T = LS.T,
      P = View.PAD,
      S = fl.id % 9973,
      gw = fl.W + P * 2,
      gh = fl.H + P * 2,
      n = gw * gh,
      code = (x, y) => (x < 0 || y < 0 || x >= fl.W || y >= fl.H ? T.WALL : fl.t[y * fl.W + x]),
      I = (x, y) => (y + P) * gw + x + P,
      far = new Uint8Array(n).fill(99),
      q = [],
      lm = fl.landmark,
      rocks = new Set(fl.rocks.map((r) => I(r.x, r.y)));
    for (let y = -P; y < fl.H + P; y++)
      for (let x = -P; x < fl.W + P; x++) {
        const o = code(x, y) !== T.WALL || rocks.has(I(x, y)) || (abs(x - lm.x) < 2 && abs(y - lm.y) < 2);
        if (o) {
          far[I(x, y)] = 0;
          q.push([x, y]);
        }
      }
    // how far each closed tile is from open ground
    for (let i = 0; i < q.length; i++) {
      const [x, y] = q[i],
        d = far[I(x, y)];
      for (let b = -1; b <= 1; b++)
        for (let a = -1; a <= 1; a++) {
          const X = x + a,
            Y = y + b;
          if (X < -P || Y < -P || X >= fl.W + P || Y >= fl.H + P || far[I(X, Y)] <= d + 1) continue;
          far[I(X, Y)] = d + 1;
          q.push([X, Y]);
        }
    }
    const h = new Float32Array(n);
    for (let y = -P; y < fl.H + P; y++)
      for (let x = -P; x < fl.W + P; x++) {
        const d = far[I(x, y)];
        let v = w.bump ? (vn(x * 0.13, y * 0.13, S) - 0.5) * w.bump : 0;
        if (w.rise && d) v += min(d, 4) * w.rise * (0.55 + vn(x * 0.25, y * 0.25, S + 5) * 0.9);
        if (fl.f === 10) v += max(0, 1 - hypot(x - fl.rooms[fl.topRoom].cx, y - fl.rooms[fl.topRoom].cy) / 22) * 2.2;
        h[I(x, y)] = v;
      }
    const env = {
      ...w,
      fog: hex(w.fog),
      sky: hex(w.sky),
      path: hex(w.path),
      wa: hex(w.wa || '#2f6f9c'),
      wb: hex(w.wb || '#58a8cc'),
    };
    /* ---- the land. Points sit in the middle of tiles, so shores and edges come out soft */
    function ground(m) {
      const gc = w.ground.map(hex),
        wc = (w.wild || w.ground).map(hex),
        cc = hex(w.cliff || '#8a6a58');
      const pt = (x, y) => {
        const i = I(x, y),
          d = far[i],
          c = d > 1 ? wc[hash(x >> 1, y >> 1, S) > 0.5 ? 1 : 0] : gc[floor(vn(x * 0.3, y * 0.3, S + 2) * gc.length) % gc.length],
          k = y * fl.W + x,
          ins = x >= 0 && y >= 0 && x < fl.W && y < fl.H,
          bridge = w.bridges && ins && d === 0 && fl.room[k] < 0;
        return { x, y, h: h[i], d, c, w: ins && fl.t[k] === T.WATER ? 1 : 0, p: bridge ? 1 : ins && fl.road[k] && d === 0 ? 0.95 : 0 };
      };
      const mid = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, h: a.h + (b.h - a.h) * t, c: a.c.map((v, i) => v + (b.c[i] - v) * t), w: a.w + (b.w - a.w) * t, p: a.p + (b.p - a.p) * t });
      const put = (v, y, nr, k) => m.a.push(v.x, y, v.y, ...nr, ...v.c, ...k);
      const norm = (x, y) => {
        const g = (a, b) => h[I(min(max(a, -P), fl.W + P - 1), min(max(b, -P), fl.H + P - 1))],
          a = g(x - 1, y) - g(x + 1, y),
          b = g(x, y - 1) - g(x, y + 1),
          l = hypot(a, 2, b);
        return [a / l, 2 / l, b / l];
      };
      // a shape that covers the points where `is` is true, cut at `t` of the way to its neighbours
      const shape = (is, t, lift, drop, col, kind) => {
        for (let y = -P; y < fl.H + P - 1; y++)
          for (let x = -P; x < fl.W + P - 1; x++) {
            const c = [pt(x, y), pt(x, y + 1), pt(x + 1, y + 1), pt(x + 1, y)],
              o = c.map(is);
            if (!o.some(Boolean)) continue;
            const poly = [];
            for (let i = 0; i < 4; i++) {
              const j = (i + 1) % 4;
              if (o[i]) poly.push({ ...c[i], e: 0 });
              if (o[i] !== o[j]) poly.push({ ...(o[i] ? mid(c[i], c[j], t) : mid(c[j], c[i], t)), e: o[i] ? 1 : 2 });
            }
            const top = (v) => v.h + lift;
            for (let i = 1; i < poly.length - 1; i++)
              for (const v of [poly[0], poly[i], poly[i + 1]]) {
                const f = col ? { ...v, c: col.map((z) => z * 1.12) } : v;
                put(f, top(v), kind === 1 && w.rise ? norm(round(v.x), round(v.y)) : [0, 1, 0], [kind, kind === 1 ? v.w : 0, kind === 1 ? v.p : 0]);
              }
            if (drop)
              for (let i = 0; i < poly.length; i++) {
                const a = poly[i],
                  b = poly[(i + 1) % poly.length];
                if (a.e !== 1 || b.e !== 2) continue;
                const l = hypot(b.x - a.x, b.y - a.y) || 1,
                  nr = [-(b.y - a.y) / l, 0, (b.x - a.x) / l],
                  A = { ...a, c: cc },
                  Z = { ...b, c: cc },
                  y0 = a.h + lift - drop,
                  y1 = a.h + lift;
                for (const [v, yy, s] of [[A, y0, 1], [Z, y0, 1], [Z, y1, 0], [A, y0, 1], [Z, y1, 0], [A, y1, 0]]) put(v, yy, nr, [2, s, 0]);
              }
          }
      };
      if (w.land === 'hill') shape(() => true, 1, 0, 0, null, 1);
      if (w.land === 'pads') {
        shape((v) => v.d === 0, 0.72, 0, 0.5, null, 1);
        const a = { c: [1, 1, 1] };
        for (const [x, y] of [[0, 0], [0, 1], [1, 1], [0, 0], [1, 1], [1, 0]]) put({ ...a, x: -P + x * (gw - 1), y: -P + y * (gh - 1) }, -0.16, [0, 1, 0], [3, 0, 0]);
      }
      if (w.land === 'sky') {
        shape((v) => v.d === 0, 0.66, 0, 0, null, 1);
        // islands get a deep, rocky underside. Bridges are thin planks
        shape((v) => v.d === 0, 0.66, -0.02, 0.5, null, 2);
        shape((v) => v.d === 0 && v.p < 1, 0.4, -0.5, 1.6, cc, 2);
        shape((v) => v.d === 0 && v.p < 1, 0.05, -2.1, 1.8, cc.map((v) => v * 0.8), 2);
      }
      if (w.land === 'cliff') {
        shape(() => true, 1, 0, 0, null, 1);
        shape((v) => v.d >= 1, 0.62, 1.3, 1.3, cc, 2);
        shape((v) => v.d >= 2, 0.3, 2.7, 1.4, cc, 2);
        shape((v) => v.d >= 4, 0.3, 4.1, 1.4, cc.map((v) => v * 0.95), 2);
      }
    }
    /* ---- everything that stands on it */
    const things = {},
      put = (k, x, y, z, yaw = 0, s = 1, roll = 0, spin = 0, big = 0) => (things[k] = things[k] || []).push([x, y, z, yaw, s, roll, spin, big]),
      gy = (x, y) => h[I(min(max(round(x), -P), fl.W + P - 1), min(max(round(y), -P), fl.H + P - 1))],
      used = new Uint8Array(n),
      glow = [];
    const roll = (list, r) => {
      for (const e of list) if ((r -= e[1]) < 0) return e;
      return null;
    };
    const cam = 0.6;
    if (w.houses) {
      const spots = [];
      for (let y = -P + 1; y < fl.H + P - 1; y++) for (let x = -P + 1; x < fl.W + P - 1; x++) if (far[I(x, y)] >= 2 && far[I(x, y)] < 5) spots.push([x, y, far[I(x, y)] + hash(x, y, S)]);
      spots.sort((a, b) => a[2] - b[2]).forEach(([x, y]) => {
        for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if (used[I(x + a, y + b)] || !far[I(x + a, y + b)]) return;
        for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) used[I(x + a, y + b)] = 1;
        // the front door looks at the nearest street
        const dirs = [[0, 1, 0], [1, 0, PI / 2], [0, -1, PI], [-1, 0, -PI / 2]],
          best = dirs.map((d) => [x + d[0] * 2 < -P || x + d[0] * 2 >= fl.W + P || y + d[1] * 2 < -P || y + d[1] * 2 >= fl.H + P ? 99 : far[I(x + d[0] * 2, y + d[1] * 2)], d[2]]).sort((a, b) => a[0] - b[0])[0];
        put(of(w.houses, hash(x, y, S + 1)), x, 0, y, best[1] + (hash(x, y, 3) - 0.5) * 0.1, 0.98 + hash(x, y, 4) * 0.12);
      });
    }
    const flat = w.land === 'pads' || w.land === 'sky';
    for (let y = -P; y < fl.H + P; y++)
      for (let x = -P; x < fl.W + P; x++) {
        const i = I(x, y),
          d = far[i],
          r = hash(x, y, S + 11),
          jx = (hash(x, y, S + 12) - 0.5) * 0.5,
          jy = (hash(x, y, S + 13) - 0.5) * 0.5,
          yaw = hash(x, y, S + 14) * 6.28;
        if (rocks.has(i)) {
          put(w.rock, x, gy(x, y), y, yaw, w.rock === 'pine' || w.rock === 'treeFruit' ? 0.85 : 0.95);
          if (w.glow && w.glow[0] === w.rock) glow.push({ x, y, r: w.glow[2], c: w.glow[1] });
          continue;
        }
        if (d === 0) {
          const c = code(x, y),
            k = y * fl.W + x;
          if (c !== T.FLOOR || fl.road[k] || (w.bridges && fl.room[k] < 0) || (abs(x - lm.x) < 3 && abs(y - lm.y) < 4)) continue;
          const e = roll(w.deco, r);
          if (e) put(e[0], x + jx, gy(x, y), y + jy, yaw, e[2] + hash(y, x, S) * (e[3] - e[2]));
          continue;
        }
        if (used[i]) continue;
        const edge = d === 1,
          e = roll(edge ? w.near : w.far, w.rows ? (((x % 2) + 2) % 2 && ((y % 2) + 2) % 2 ? r * 0.8 : edge ? r + 0.2 : 9) : r);
        if (!e) continue;
        const s = e[2] + hash(y, x, S) * (e[3] - e[2]);
        let Y = gy(x, y);
        if (w.land === 'pads') Y = -0.16;
        if (w.land === 'sky') Y = e[0] === 'cloud' ? -6 - hash(x, y) * 3 : -0.6 - hash(x, y) * 1.6;
        if (w.land === 'cliff') Y = d >= 4 ? 4.1 : d >= 2 ? 2.7 : 1.3;
        if (e[0] === 'sheep' && d < 3) continue;
        if ((e[0] === 'mill' || e[0] === 'isle') && d < 4) continue;
        put(e[0], x + (w.rows ? jx * 0.3 : jx), Y, y + (w.rows ? jy * 0.3 : jy), e[0] === 'mill' ? 0.4 : e[0] === 'fence' ? round(yaw) * (PI / 2) : e[0] === 'cloud' ? 0.4 : yaw, s);
        if (e[0] === 'mill') put('sails', x + jx + 1.35 * s * sin(0.4), Y + 4.3 * s, y + jy + 1.35 * s * cos(0.4), 0.4, s, 0, 0.7);
        if (w.glow && e[0] === w.glow[0] && d < 3) glow.push({ x: x + jx, y: y + jy, r: w.glow[2] * s, c: w.glow[1] });
        if (w.glow2 && e[0] === w.glow2[0] && d < 3) glow.push({ x: x + jx, y: y + jy, r: w.glow2[2] * s, c: w.glow2[1] });
      }
    // washing lines across some of the streets
    if (w.lines)
      fl.rooms.forEach((R, i) => {
        if (i === fl.topRoom) return;
        for (let k = 0; k < 2; k++) {
          const x = R.cx + (k ? 3 : -3),
            y = R.cy - round(R.R) + 1;
          put(w.lines, x, 0, y, (hash(x, y, S) - 0.5) * 0.5, 1);
        }
      });
    if (w.lamps) {
      const C = fl.rooms[fl.topRoom];
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * 6.283 + 0.39,
          x = C.cx + cos(a) * 8.4,
          y = C.cy + sin(a) * 8.4;
        put(i % 2 ? 'lampPost' : 'menhir', x, gy(x, y), y, -a + PI / 2, i % 2 ? 1.1 : 1.25);
        if (i % 2) glow.push({ x, y, r: 3, c: [1.2, 0.9, 0.5], h: 1.7, lamp: 1 });
      }
    }
    put(w.mark, lm.x, gy(lm.x, lm.y) - 0.05, lm.y, 0, 1, 0, 0, 6);
    if (w.sails) put('sails', lm.x, gy(lm.x, lm.y) + 7.6, lm.y + 2.7, 0, 1.35, 0, 0.6, 6);
    put('step', fl.stairs.x, gy(fl.stairs.x, fl.stairs.y) - 0.02, fl.stairs.y - 0.35, 0, 1);
    if (fl.story) put(w.story, fl.story.x + 1.2, gy(fl.story.x + 1, fl.story.y - 1), fl.story.y - 1.2, 0.35, w.story === 'picnic' ? 0.8 : 1);
    return { gw, gh, h, env, ground, things, glow, far, W: fl.W, H: fl.H };
  }
  /* a small open place in any world, for the films. Its middle is 13,10 and nothing stands between it and a camera to the south */
  function stage(f, seed = 5) {
    const T = LS.T, w = 27, h = 30, R = { cx: 13, cy: 10, R: 6, i: 0 },
      fl = { f, id: seed * 131 + f, W: w, H: h, t: new Uint8Array(w * h), room: new Int8Array(w * h), road: new Uint8Array(w * h), rooms: [R, R, R, R, R], topRoom: 0, rocks: [], chests: [], mons: [], doors: [], traps: [], landmark: { x: 13, y: 1 }, stairs: { x: 13, y: 4 }, start: { x: 13, y: 14 }, stage: 1 };
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const o = y > 2 && y < h - 1 && (hypot(x - 13, y - 10) < 7.4 + hash(x, y, f) || (y > 10 && abs(x - 13) < 7 + (y - 10) * 0.45));
        fl.t[y * w + x] = o ? T.FLOOR : T.WALL;
        fl.road[y * w + x] = o && hypot(x - 13, (y - 10) * 1.25) < 3.2 ? 1 : 0;
      }
    const m = build(fl);
    m.env = { ...m.env, far: max(m.env.far || 26, 40) };
    m.fl = fl;
    m.C = { x: 13, y: 10 };
    return m;
  }
  /* ---------- the start screen: the whole spire, from the path to the lit room at the very top ----------
     Every cleared floor lights its window */
  const ON = [null, ['lmOak', 'tree1', 'hay'], ['treeFruit', 'treeFruit', 'bushD'], ['house1', 'house2', 'crate'], ['lotus', 'reeds', 'lotus'], ['hat1', 'umbrella', 'suitcase'], ['shroom1', 'shroom2', 'shroomS'], ['mill', 'wheat', 'sheep'], ['comb', 'cactus', 'dripper'], ['pine', 'windsock', 'flowers'], ['menhir', 'pineD', 'lampPost']];
  function title(cleared = 0, time = '', openDoor = false) {
    const N = 46, P = View.PAD, gw = N + P * 2, n = gw * gw, h = new Float32Array(n), I = (x, y) => (y + P) * gw + x + P,
      far = new Uint8Array(n), things = {}, glow = [], C = { x: 23, y: 16 },
      put = (k, x, y, z, yaw = 0, s = 1, roll = 0, spin = 0) => (things[k] = things[k] || []).push([x, y, z, yaw, s, roll, spin, 60]);
    const px = (y) => C.x + sin((y - C.y) * 0.16) * 2.2 * min(1, max(0, (y - C.y - 5) / 8));
    for (let y = -P; y < N + P; y++)
      for (let x = -P; x < N + P; x++) {
        const d = hypot(x - C.x, y - C.y);
        h[I(x, y)] = max(0, 1 - d / 13) * 1.6 + (vn(x * 0.16, y * 0.16, 4) - 0.5) * 0.9 * min(1, abs(x - px(y)) / 4) + max(0, d - 17) * 0.02;
      }
    const at = (x, y) => h[I(min(max(round(x), -P), N + P - 1), min(max(round(y), -P), N + P - 1))];
    const env = {
      land: 'hill', fog: hex('#4a3f86'), sky: hex('#0c0e2c'), path: hex('#8f7f9c'), wa: hex('#2f6f9c'), wb: hex('#58a8cc'),
      sun: [0.42, 0.44, 0.72], amb: [0.34, 0.35, 0.58], gnd: [0.22, 0.2, 0.4], sunE: 0.62, sunA: 2.3, night: 0.9, wind: 1.2, far: 74, old: 1,
    };
    if (time === 'dawn') Object.assign(env, { fog: hex('#f2c9a6'), sky: hex('#7fb2dc'), sun: [0.78, 0.55, 0.36], amb: [0.5, 0.5, 0.6], gnd: [0.36, 0.33, 0.34], sunE: 0.42, sunA: 0.5, night: 0.08 });
    const day = time === 'dawn';
    function ground(m) {
      const g = (day ? ['#7fa45c', '#749a56', '#8cae62'] : ['#3f5a68', '#3a5262', '#456470']).map(hex);
      for (let y = -P; y < N + P - 1; y++)
        for (let x = -P; x < N + P - 1; x++) {
          const v = [[x, y], [x, y + 1], [x + 1, y + 1], [x + 1, y]];
          for (const k of [0, 1, 2, 0, 2, 3]) {
            const [a, b] = v[k], nx = at(a - 1, b) - at(a + 1, b), nz = at(a, b - 1) - at(a, b + 1), l = hypot(nx, 2, nz);
            m.a.push(a, at(a, b), b, nx / l, 2 / l, nz / l, ...g[floor(vn(a * 0.3, b * 0.3, 2) * 3) % 3], 1, 0, b > C.y + 4 && abs(a - px(b)) < 1.1 ? 0.95 : 0);
          }
        }
    }
    for (let y = -P; y < N + P; y++)
      for (let x = -P; x < N + P; x++) {
        const d = hypot(x - C.x, y - C.y), r = hash(x, y, 5), side = abs(x - px(y));
        if (d < 7 || side < 2) continue;
        // trees only behind and to the sides, so nothing covers the spire
        if (y < C.y + 9 && d > 10 && r < 0.3) put(day ? 'pine' : 'pineD', x, at(x, y) - 0.1, y, r * 20, 0.8 + hash(y, x) * 0.7);
        else if (r < 0.52) put(r < 0.48 ? (day ? 'grassG' : 'grassD') : 'flowers', x, at(x, y), y, r * 30, 0.8 + hash(y, x) * 0.7);
      }
    let y = at(C.x, C.y) - 0.3;
    for (let f = 1; f <= 10; f++) {
      const s = 1.22 - f * 0.062, lit = cleared > (f - 1) * 10, a0 = f * 2.1, H = (13 / 6) * s, ledge = y + (2 / 6) * s;
      put('drum', C.x, y, C.y, f * 0.7, s);
      // what grows on the ledge, going round
      const r = 2.95 * s;
      for (let i = 0; i < 7; i++) {
        const a = a0 + (i / 7) * 6.283, k = ON[f][i % 3 ? (i % 2 ? 1 : 2) : 0], sc = { lmOak: 0.2, house1: 0.4, house2: 0.4, mill: 0.3, tree1: 0.42, treeFruit: 0.42, shroom1: 0.42, shroom2: 0.42, umbrella: 0.5, hat1: 0.5, comb: 0.45, pine: 0.55, pineD: 0.42, menhir: 0.45, lampPost: 0.55, sheep: 0.32 }[k] || 0.65;
        if (f === 1 && cos(a) > 0.5) continue;
        put(k, C.x + sin(a) * r, ledge, C.y + cos(a) * r, a, sc);
      }
      for (let i = 0; i < 5; i++) {
        const a = a0 + 0.45 + (i / 5) * 6.283;
        if (f === 1 && cos(a) > 0.6) continue;
        put(cleared >= (f - 1) * 10 + (i + 1) * 2 ? 'win1' : 'win0', C.x + sin(a) * 2.36 * s, y + H * 0.36, C.y + cos(a) * 2.36 * s, a, 1.1 * s);
      }
      if (lit) glow.push({ x: C.x + sin(a0) * 3.4, y: C.y + 3.6, Y: y + H * 0.5, r: 3, c: [1.2, 0.8, 0.4] });
      y += H - 0.06;
    }
    put('crown', C.x, y, C.y, 0.3, 0.86);
    put(openDoor ? 'doorFrame' : 'bigDoor', C.x, at(C.x, C.y) - 0.2, C.y + 2.75, 0, 1.05);
    // clouds go round the middle of it
    const cloudY = [y * 0.42, y * 0.52, y * 0.66];
    return { gw, gh: gw, h, env, ground, things, glow, far, W: N, H: N, top: { x: C.x, y: y + 1.6, z: C.y, end: y + 9 }, C, px, cloudY };
  }
  window.World = { MODEL, W, build, title, stage };
})();
