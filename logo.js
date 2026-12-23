/* Lanternspire: the logo, drawn here from shapes, in the spirit of Lanternguard's carved letters and ink.
   The I in SPIRE is the tower, with a small lantern at its foot. Everything is filled by this file's own little
   rasterizer, so the page and Node (for checking) draw exactly the same picture. */
(function (root) {
  // ---------- shapes ----------
  const arc = (cx, cy, rx, ry, a, b, n = 28) =>
    Array.from({ length: n + 1 }, (_, i) => {
      const q = ((a + ((b - a) * i) / n) * Math.PI) / 180;
      return [cx + Math.cos(q) * rx, cy + Math.sin(q) * ry];
    });
  const quad = (p0, p1, p2, n = 8) =>
    Array.from({ length: n + 1 }, (_, i) => {
      const t = i / n,
        u = 1 - t;
      return [u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0], u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1]];
    });
  // an upright stroke with carved, flared ends (top 0, bottom 100)
  const stem = (x, w, y0 = 0, y1 = 100) => {
    const a = w / 2,
      s = a + 6;
    return [
      [x - s, y0],
      [x + s, y0],
      [x + s, y0 + 2],
      ...quad([x + s, y0 + 2], [x + a, y0 + 4], [x + a, y0 + 15]),
      [x + a, y1 - 15],
      ...quad([x + a, y1 - 15], [x + a, y1 - 4], [x + s, y1 - 2]),
      [x + s, y1],
      [x - s, y1],
      [x - s, y1 - 2],
      ...quad([x - s, y1 - 2], [x - a, y1 - 4], [x - a, y1 - 15]),
      [x - a, y0 + 15],
      ...quad([x - a, y0 + 15], [x - a, y0 + 4], [x - s, y0 + 2]),
    ];
  };
  const box = (x0, y0, x1, y1) => [
    [x0, y0],
    [x1, y0],
    [x1, y1],
    [x0, y1],
  ];
  // a bar that ends in a little carved flick
  const flick = (x0, y0, x1, y1, up) => [
    [x0, y0],
    [x1 - 4, y0],
    ...quad([x1 - 4, y0], [x1, y0], [x1 + 3, up ? y0 - 12 : y1 + 12]),
    [x1 - 1, up ? y1 : y0],
    [x0, up ? y1 : y0 + (y1 - y0)],
    [x0, y1],
  ];
  // each glyph: [width, polygons]. Holes are just polygons inside, filled even-odd
  const G = {
    L: [62, [stem(13, 12), [[14, 100], [54, 100], [59, 74], ...quad([59, 74], [52, 93], [34, 95]), [14, 95]]]],
    E: [
      60,
      [
        stem(13, 12),
        [[14, 100], [54, 100], [59, 74], ...quad([59, 74], [52, 93], [34, 95]), [14, 95]],
        [[14, 0], [50, 0], [54, 23], ...quad([54, 23], [47, 7], [32, 5]), [14, 5]],
        [[14, 46], [34, 46], ...quad([34, 46], [40, 45], [42, 37]), [44, 37], [44, 60], [42, 60], ...quad([42, 60], [40, 52], [34, 51]), [14, 51]],
      ],
    ],
    T: [68, [stem(34, 12), [[3, 0], [65, 0], [68, 25], ...quad([68, 25], [61, 7], [47, 5.5]), [21, 5.5], ...quad([21, 5.5], [7, 7], [0, 25])]]],
    A: [
      74,
      [
        [[36, -5], [66, 98], [52, 98], [31, 22], [12, 98], [7, 98], [33, -5]],
        box(18, 62, 50, 67),
        box(-1.5, 97.5, 20.5, 100),
        box(49, 97.5, 71, 100),
      ],
    ],
    N: [76, [stem(13, 5), stem(64, 5), [[4, 0], [19, 0], [66.5, 86], [66.5, 100], [61, 100], [10, 9]]]],
    R: [
      74,
      [
        stem(13, 12),
        [[14, 0], [32, 0], ...arc(32, 27, 28, 27, -90, 90), [14, 54], [14, 49.5], [30, 49.5], ...arc(30, 27, 18, 22.5, 90, -90), [14, 4.5]],
        [[26, 51], [41, 51], ...quad([41, 51], [57, 84], [77, 97.5]), [77, 100], [61, 100], ...quad([61, 100], [42, 84], [26, 51])],
      ],
    ],
    P: [
      66,
      [
        stem(13, 12),
        [[14, 0], [32, 0], ...arc(32, 28, 28, 28, -90, 90), [14, 56], [14, 51], [30, 51], ...arc(30, 28, 18, 23, 90, -90), [14, 5]],
      ],
    ],
  };
  // S is easiest as a thick spine traced through two arcs
  G.S = [
    64,
    [
      (() => {
        const spine = [...arc(33, 27, 22, 23, -30, -270, 30), ...arc(31, 73, 22, 24, -90, 150, 30)],
          out = [],
          back = [];
        spine.forEach((p, i) => {
          const a = spine[Math.max(0, i - 1)],
            b = spine[Math.min(spine.length - 1, i + 1)],
            dx = b[0] - a[0],
            dy = b[1] - a[1],
            L = Math.hypot(dx, dy) || 1,
            t = i / (spine.length - 1),
            w = 2.2 + 4.6 * Math.sin(Math.PI * Math.min(1, Math.max(0, (t - 0.05) / 0.9))) ** 0.7;
          out.push([p[0] - (dy / L) * w, p[1] + (dx / L) * w]);
          back.push([p[0] + (dy / L) * w, p[1] - (dx / L) * w]);
        });
        return [...out, ...back.reverse()];
      })(),
      [[50, 4], [55, 4], [57, 26], [53, 26]],
      [[6, 74], [10, 74], [12, 96], [7, 96]],
    ],
  ];

  // ---------- a small rasterizer: even-odd polygons with 4x4 coverage ----------
  // each polygon is filled on its own and the results are joined, so overlapping strokes never cut holes
  function fill(W, H, polys, k = 4) {
    const A = new Float32Array(W * H);
    polys.forEach((p) => {
      const B = fill1(W, H, [p], k);
      for (let i = 0; i < A.length; i++) if (B[i] > A[i]) A[i] = B[i];
    });
    return A;
  }
  function fill1(W, H, polys, k = 4) {
    const A = new Float32Array(W * H),
      edges = [];
    polys.forEach((p) => {
      for (let i = 0; i < p.length; i++) {
        const a = p[i],
          b = p[(i + 1) % p.length];
        if (a[1] !== b[1]) edges.push(a[1] < b[1] ? [a[0], a[1], b[0], b[1], 1] : [b[0], b[1], a[0], a[1], -1]);
      }
    });
    const xs = [];
    for (let y = 0; y < H; y++)
      for (let s = 0; s < k; s++) {
        const Y = y + (s + 0.5) / k;
        xs.length = 0;
        for (const e of edges) if (Y >= e[1] && Y < e[3]) xs.push(e[0] + ((Y - e[1]) / (e[3] - e[1])) * (e[2] - e[0]));
        xs.sort((a, b) => a - b);
        for (let i = 0; i + 1 < xs.length; i += 2) {
          const x0 = Math.max(0, xs[i]),
            x1 = Math.min(W, xs[i + 1]);
          for (let x = Math.floor(x0); x < Math.ceil(x1); x++) {
            const c = Math.min(x + 1, x1) - Math.max(x, x0);
            if (c > 0) A[y * W + x] += c / k;
          }
        }
      }
    for (let i = 0; i < A.length; i++) A[i] = Math.min(1, A[i]);
    return A;
  }
  // grow a mask by r pixels, for the ink outline: a quick separable max, rounded a little at the corners
  function grow(W, H, A, r) {
    const T = new Float32Array(W * H),
      O = new Float32Array(W * H);
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        let m = 0;
        for (let i = Math.max(0, x - r); i <= Math.min(W - 1, x + r); i++) if (A[y * W + i] > m) m = A[y * W + i];
        T[y * W + x] = m;
      }
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        let m = 0;
        for (let j = Math.max(0, y - r); j <= Math.min(H - 1, y + r); j++) if (T[j * W + x] > m) m = T[j * W + x];
        O[y * W + x] = m;
      }
    return O;
  }
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const mixc = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

  // the whole logo into an RGBA buffer
  function render(W) {
    const S = W / 1000,
      H = Math.round(500 * S),
      out = new Uint8ClampedArray(W * H * 4);
    const word = (txt, x, y, size, track = 4) => {
      const polys = [];
      let cx = x;
      for (const ch of txt) {
        if (ch === ' ') {
          cx += 30 * size;
          continue;
        }
        const [w, ps] = G[ch];
        ps.forEach((p) => polys.push(p.map(([a, b]) => [(cx + a * size) * S, (y + b * size) * S])));
        cx += (w + track) * size;
      }
      return { polys, w: cx - x };
    };
    const widthOf = (txt, size, track = 4) => [...txt].reduce((a, c) => a + (c === ' ' ? 30 : G[c][0] + track) * size, 0);
    // LANTERN, small, above SPIRE, which is big. The I of SPIRE is the tower
    const s1 = 1.18,
      s2 = 2.55,
      gapI = 70 * s2 * 0.62,
      wSP = widthOf('SP', s2, 6),
      wRE = widthOf('RE', s2, 6),
      total = wSP + gapI + wRE,
      x0 = (1000 - total) / 2,
      y2 = 205,
      tX = x0 + wSP + gapI / 2,
      s1b = Math.min(s1, (985 - (tX + 38)) / widthOf('LANTERN', 1, 8)),
      top = word('LANTERN', tX + 38, 205 - 100 * s1b - 34, s1b, 8),
      sp = word('SP', x0, y2, s2, 6),
      re = word('RE', x0 + wSP + gapI, y2, s2, 6);
    // the tower: a tall I with a pointed roof, windows and a door
    const tx = (x0 + wSP + gapI / 2 - 3) * S,
      tw = 22 * S,
      base = (y2 + 100 * s2) * S,
      tt = 20 * S,
      tower = [
        [
          [tx - tw * 1.55, base],
          [tx + tw * 1.55, base],
          [tx + tw * 1.55, base - 8 * S],
          [tx + tw * 1.05, base - 14 * S],
          [tx + tw * 0.86, tt + 70 * S],
          [tx + tw * 1.25, tt + 64 * S],
          [tx + tw * 1.25, tt + 54 * S],
          [tx, tt],
          [tx - tw * 1.25, tt + 54 * S],
          [tx - tw * 1.25, tt + 64 * S],
          [tx - tw * 0.86, tt + 70 * S],
          [tx - tw * 1.05, base - 14 * S],
          [tx - tw * 1.55, base - 8 * S],
        ],
      ];
    const moon = [
      [...arc(190 * S, 92 * S, 46 * S, 46 * S, 60, 300, 40), ...arc(214 * S, 80 * S, 40 * S, 40 * S, 270, 85, 40)],
    ];
    const all = [...top.polys, ...sp.polys, ...re.polys, ...moon];
    const A = fill(W, H, [...all]),
      T = fill(W, H, tower);
    const both = new Float32Array(W * H);
    for (let i = 0; i < both.length; i++) both[i] = Math.max(A[i], T[i]);
    const ink = grow(W, H, both, Math.max(2, Math.round(9 * S))),
      rim = grow(W, H, both, Math.max(3, Math.round(15 * S)));
    const INK = hex('#170f2a'),
      CREAM = hex('#fff1d2'),
      HATCH = hex('#e7c58f'),
      VIO = hex('#6a52c9'),
      ORA = hex('#f08a36');
    const lan = { x: tx + tw * 2.3, y: base - 30 * S };
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const i = y * W + x,
          o = i * 4;
        let c = [0, 0, 0],
          a = 0;
        // a soft dark edge so it reads over the night sky
        if (rim[i] > 0) {
          c = INK;
          a = rim[i] * 0.55;
        }
        if (ink[i] > 0) {
          c = INK;
          a = Math.max(a, ink[i]);
        }
        const f = Math.max(A[i], T[i]);
        if (f > 0) {
          // letters: cream, with ink hatching on the shaded lower part, like carved wood
          let body = CREAM;
          const yy = (y / S) % 100,
            hatch = (x + y) % Math.max(4, Math.round(7 * S)) < Math.max(1, Math.round(1.6 * S));
          if (A[i] >= T[i]) {
            const lowT = Math.max(0, (y / H - 0.62) / 0.38);
            if (hatch && lowT > 0.15) body = mixc(CREAM, HATCH, Math.min(1, lowT * 1.4));
          } else {
            // the tower is drawn like the heroes in Lanternguard's logo: ink hatching in violet to orange
            const t = Math.min(1, Math.max(0, (y - tt) / (base - tt)));
            body = mixc(VIO, ORA, t);
            body = mixc(body, CREAM, hatch ? 0.05 : 0.55);
            // windows, warm near the bottom
            const wy = (y - tt - 80 * S) / (26 * S),
              wx = Math.abs(x - tx);
            if (wy > 0 && wy % 1 > 0.25 && wy % 1 < 0.72 && wx < tw * 0.32 && y < base - 50 * S) body = wy > 5.5 ? hex('#ffd35c') : INK;
            if (y > base - 46 * S && y < base - 8 * S && wx < tw * 0.55) body = y < base - 40 * S && wx > tw * 0.3 ? body : INK;
          }
          c = mixc(c, body, f);
          a = Math.max(a, f);
        }
        // the little lantern at the tower's foot, with rays
        const d = Math.hypot(x - lan.x, y - lan.y);
        const r0 = 12 * S;
        if (d < r0) {
          c = d < r0 * 0.55 ? hex('#fff6cf') : hex('#ffc94f');
          a = 1;
        } else if (Math.abs(x - lan.x) < 13 * S && y > lan.y - 26 * S && y < lan.y - 9 * S && Math.abs(x - lan.x) > 10 * S - (y - lan.y + 26 * S) * 0.25) {
          c = INK;
          a = 1;
        } else {
          const an = Math.atan2(y - lan.y, x - lan.x),
            ray = Math.abs(((an / (Math.PI * 2)) * 14 + 100) % 1 - 0.5) < 0.1 && d > 19 * S && d < 46 * S;
          if (ray && a < 0.5) {
            c = hex('#f6a23c');
            a = Math.max(a, 1 - (d - 19 * S) / (27 * S)) * 0.95;
          } else if (d < 60 * S && a < 0.4) {
            const g = (1 - d / (60 * S)) ** 2 * 0.5;
            c = mixc(c, hex('#ffb347'), g / Math.max(0.01, a + g));
            a = Math.max(a, g);
          }
        }
        out[o] = c[0];
        out[o + 1] = c[1];
        out[o + 2] = c[2];
        out[o + 3] = Math.round(a * 255);
      }
    // a thin staff under SPIRE that curls at the end, like Lanternguard's spear
    const ly = Math.round((y2 + 100 * s2 + 22) * S),
      lx0 = Math.round((x0 - 10) * S),
      lx1 = Math.round((x0 + total + 10) * S),
      lw = Math.max(1, Math.round(3 * S));
    for (let x = lx0; x < lx1; x++)
      for (let j = -lw - 2; j <= lw + 2; j++) {
        const y = ly + j;
        if (y < 0 || y >= H) continue;
        const o = (y * W + x) * 4,
          inner = Math.abs(j) <= lw;
        const col = inner ? ((x - lx0) % Math.round(140 * S) < 6 * S ? hex('#c0363f') : CREAM) : INK;
        out[o] = col[0];
        out[o + 1] = col[1];
        out[o + 2] = col[2];
        out[o + 3] = 255;
      }
    return { W, H, data: out };
  }
  const cache = {};
  function draw(canvas) {
    const w = Math.min(1080, Math.max(320, Math.round((canvas.clientWidth || 360) * Math.min(2, root.devicePixelRatio || 1))));
    const r = cache[w] || (cache[w] = render(w));
    canvas.width = r.W;
    canvas.height = r.H;
    const g = canvas.getContext('2d'),
      im = g.createImageData(r.W, r.H);
    im.data.set(r.data);
    g.putImageData(im, 0, 0);
  }
  root.Logo = { draw, render, G, fill };
})(typeof window !== 'undefined' ? window : globalThis);
