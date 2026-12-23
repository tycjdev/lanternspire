/* Lanternspire: the start screen. The whole spire at night, from the path at its feet to the lit room at the very top.
   It is the same world engine as the game. The picture opens on the light at the top and glides down until everything fits. */
(function () {
  const { sin, cos, min, max, PI, atan2 } = Math;
  let map = null,
    t = 0,
    seen = 0,
    lit = -1;
  // where everybody stands on the path: along it, and to the side
  const WHO = [['lamp', 8.2, 0.2], ['warden', 9.3, -1.1], ['archer', 9.8, 1.3], ['bell', 7.4, -1.3], ['dancer', 6.3, 0.5], ['mender', 11, 0.1]];
  // leave room for the logo and the buttons: beside the spire on a wide screen, above and below it on a tall one
  function frameGoals() {
    const w = innerWidth, h = innerHeight, asp = w / h, tall = asp < 1.05,
      H = map.top.end, T = 0.2596;
    // how much of the screen height the spire may use, and where its middle sits
    const top = tall ? min(0.3, (w * 0.92 * 0.6 + 26) / h + 0.02) : 0.05, bot = tall ? max(0.62, 1 - 250 / h) : 0.86, part = bot - top,
      d = H / part / (2 * T), midY = H * 0.5, off = ((top + bot) / 2 - 0.5) * 2 * T * d;
    return { d, y: midY + off, x: map.C.x - (tall ? 0 : 0.2 * asp * 2 * T * d), tall };
  }
  function build() {
    const g = window.Game && Game.saved ? Game.saved() : null,
      n = g ? g.cleared.length : 0;
    if (!map || lit !== n) (map = World.title(n)), (lit = n);
    V.setWorld(map);
    V.setProps([]);
    V.setFog(() => [1, 1], true);
  }
  function aim(cut) {
    const c = V.cam, g = frameGoals(); map.env.far = g.d * 1.15 + 20;
    const q = max(0, 1 - t / 4.6), e = q * q * (3 - 2 * q),
      fit = max(1, 1.18 / (innerWidth / innerHeight));
    c.gx = g.x + (map.top.x - g.x) * e;
    c.gz = map.C.y;
    c.gd = (g.d + (17 - g.d) * e) / fit;
    c.gy = sin(t * 0.12) * 0.13 - 0.1 * e;
    c.gp = 0.045 + 0.05 * e;
    c.gh = g.y + (map.top.y + 1.2 - g.y) * e - V.groundY(c.gx, c.gz);
    c.k = 3;
    c.cut = 0;
    if (cut) Object.assign(c, { x: c.gx, z: c.gz, dist: c.gd, yaw: c.gy, pitch: c.gp, y: c.gh + V.groundY(c.gx, c.gz) });
  }
  function open() {
    if (!V.ready) return;
    build();
    V.parts.length = 0;
    t = seen || matchMedia('(prefers-reduced-motion: reduce)').matches ? 9 : 0;
    seen = 1;
    size();
    aim(true);
    const on = () => {
      document.getElementById('title').classList.toggle('in', t > 3.2);
    };
    on();
  }
  const size = () => V.ready && V.size(innerWidth, innerHeight);
  function frame(dt) {
    if (!map || !V.ready) return;
    t += dt;
    document.getElementById('title').classList.toggle('in', t > 3.2);
    aim();
    const T = map.top, C = map.C,
      fl = 1 + sin(t * 9) * 0.03 + sin(t * 21) * 0.02,
      units = WHO.map(([k, along, side], i) => {
        const y = C.y + along, x = map.px(y) + side, m = k === 'mender';
        return { type: k, x, y, Y: V.groundY(x, y), lift: m ? 0.12 + sin(t * 1.8) * 0.04 : 0, yaw: PI - side * 0.5 + (i % 2 ? 0.5 : -0.5), anim: 'idle', t: (t * 0.45 + i * 0.27) % 1, a: 1, flash: 0, scale: 1.5, pal: V.pal('h' + k, k) };
      }),
      lan = units[0],
      lights = [
        { x: T.x, y: T.z + 1.5, r: 11, i: 1.5 * fl, c: [1.4, 0.95, 0.5], Y: T.y },
        { x: lan.x + 0.3, y: lan.y, r: 4.6, i: 0.95 * fl, c: [1.35, 0.9, 0.5], h: 1.2 },
        { x: C.x, y: C.y + 5, r: 3.4, i: 0.7, c: [1.3, 0.9, 0.5], h: 0.8 },
        ...map.glow.map((g) => ({ ...g, i: 0.55 })),
      ],
      quads = [
        { k: 0, p: [T.x, T.y, T.z], r: 6.5 * fl, c: [1, 0.74, 0.34, 0.4], t: 0, g: 48 },
        { k: 0, p: [T.x, T.y, T.z], r: 2.4, c: [1, 0.85, 0.5, 0.5], t: 0, g: 24 },
      ],
      extra = [];
    // clouds drift round the spire, some behind it and some in front
    for (let i = 0; i < 9; i++) {
      const a = i * 0.7 + t * 0.028 * (1 + (i % 3) * 0.3), r = 8 + (i % 4) * 2.6;
      extra.push(['cloud', C.x + sin(a) * r * 1.5, map.cloudY[i % 3] + sin(i * 5) * 1.4, C.y + cos(a) * r * 0.55, 0.3, 0.5 + (i % 3) * 0.16, 0]);
    }
    if (Math.random() < dt * 5) V.puff({ x: T.x + (Math.random() - 0.5) * 2, y: T.y, z: T.z + 1, vx: (Math.random() - 0.5) * 0.5, vy: 0.5 + Math.random() * 0.5, c: [1, 0.75, 0.35], add: 1, s: 0.14, l: 3 });
    if (Math.random() < dt * 5) V.puff({ x: C.x + (Math.random() - 0.5) * 16, y: 1.5 + Math.random() * 2, z: C.y + 8 + Math.random() * 7, vx: 0.12, vy: 0.1, c: [0.8, 0.95, 0.55], add: 1, s: 0.06, l: 4, in: 1 });
    V.frame({ lights, units, tiles: [], quads, extra, dim: 1 }, dt, dt);
  }
  window.Title = { open, frame, resize: size, get map() { return map; } };
})();
