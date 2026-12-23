/* Lanternspire: cutscenes. The same world, people and camera as the game, moved by a script (story.js).
   A film is a list of steps. A step can move the camera, move people, and have somebody say something. It goes on by itself, and a tap goes on sooner. */
(function () {
  const { sin, cos, min, max, PI, atan2, hypot } = Math;
  const ease = (q) => q * q * (3 - 2 * q),
    turn = (a, b, k) => {
      let d = (b - a) % (2 * PI);
      if (d > PI) d -= 2 * PI;
      if (d < -PI) d += 2 * PI;
      return a + d * k;
    };
  const $ = (q) => document.querySelector(q);
  let on = null; // the film that is playing

  // somebody in a film
  class Actor {
    constructor(id, o) {
      Object.assign(this, { id, type: id, x: 0, z: 0, yaw: 0, anim: 'idle', at: 0, a: 1, lift: 0, scale: 1, v: 2.2, w: Math.random(), q: Math.random(), path: [], show: 1 }, o);
      this.fy = this.yaw;
      this.la = this.lift;
    }
    // walk somewhere. More points make a longer way
    go(...p) {
      this.path = p.map((q) => (Array.isArray(q) ? q : [q.x, q.z]));
      return this;
    }
    speed(v) {
      this.v = v;
      return this;
    }
    // look at somebody, at a place, or in a direction
    look(q) {
      const p = typeof q === 'string' ? on.cast[q] : Array.isArray(q) ? { x: q[0], z: q[1] } : null;
      this.fy = p ? atan2(p.x - this.x, p.z - this.z) : q;
      this.eye = typeof q === 'string' ? q : null;
      return this;
    }
    // idle, walk, atk, cast, hurt, down, win. back: play it backwards (getting up)
    do(anim, d = 0.7, back) {
      this.anim = anim;
      this.ad = d;
      this.at = 0;
      this.back = back;
      return this;
    }
    up(y) {
      this.lift = y;
      return this;
    }
    fade(a) {
      this.show = a;
      return this;
    }
    unit(dt) {
      let mv = false;
      if (this.path.length) {
        const [X, Z] = this.path[0],
          dx = X - this.x,
          dz = Z - this.z,
          L = hypot(dx, dz),
          s = this.v * dt;
        this.fy = atan2(dx, dz);
        if (L <= s) {
          this.x = X;
          this.z = Z;
          this.path.shift();
        } else {
          this.x += (dx / L) * s;
          this.z += (dz / L) * s;
        }
        mv = true;
      } else if (this.eye && on.cast[this.eye]) this.fy = atan2(on.cast[this.eye].x - this.x, on.cast[this.eye].z - this.z);
      if (this.on) {
        // carried by somebody else
        const h = on.cast[this.on];
        this.x = h.x + cos(h.yaw) * 0.5 + sin(h.yaw) * 0.25;
        this.z = h.z - sin(h.yaw) * 0.5 + cos(h.yaw) * 0.25;
      }
      this.yaw = turn(this.yaw, this.fy, 1 - Math.exp(-dt * 9));
      this.la += (this.lift - this.la) * (1 - Math.exp(-dt * 6));
      this.a += (this.show - this.a) * (1 - Math.exp(-dt * 5));
      this.at += dt;
      this.q = (this.q + dt * 0.48) % 1;
      let anim = this.anim,
        t = this.q;
      if (mv) {
        this.w = (this.w + this.v * dt * (0.62 / this.scale)) % 1;
        anim = 'walk';
        t = this.w;
      } else if (anim === 'win') t = (this.at * 1.5) % 1;
      else if (anim === 'walk') t = this.w;
      else if (anim !== 'idle') {
        t = min(0.999, this.at / this.ad);
        if (this.back) t = 0.999 - t;
        if (this.at > this.ad && (this.back || (anim !== 'down' && !this.hold))) anim = this.anim = 'idle';
      }
      if (this.a < 0.02) return null;
      const m = this.type === 'mender' && !this.feet;
      return { type: this.type, x: this.x, y: this.z, Y: V.groundY(this.x, this.z), lift: this.la + (m ? 0.1 + sin(on.t * 1.8) * 0.04 : 0) + (mv && this.hop ? Math.abs(sin(this.w * 12.6)) * 0.12 : 0), yaw: this.yaw, anim, t, a: this.a, flash: this.flash || 0, flashC: this.flashC || [1, 1, 1], scale: this.scale, pal: V.pal((this.swap ? 'f' + this.id : 'h') + this.type, this.type, this.swap), dim: this.dim ?? 1 };
    }
  }

  const CAM = ['x', 'z', 'h', 'd', 'yaw', 'p'];
  function setMap(S, m) {
    S.map = m;
    V.setWorld(m);
    V.setProps([]);
    V.setFog(() => [1, 1], true);
    V.parts.length = 0;
  }
  function play(film, done) {
    const S = (on = { film, done, i: -1, t: 0, cast: {}, things: [], lights: [], dim: 1, gd: 1, black: 1, gb: 0, c: [0, 0, 1, 8, 0, 0.4], from: null, wait: 0 });
    S.add = (id, o) => (S.cast[id] = new Actor(id, o));
    S.map1 = (m) => setMap(S, m);
    V.size(innerWidth, innerHeight);
    film.set(S);
    document.body.classList.toggle('memory', !!film.memory);
    $('#film').innerHTML = '<div class="bar t"></div><div class="bar b"></div><div class="cap"></div><div class="line"></div>';
    const b = document.createElement('button');
    b.className = 'skip';
    b.textContent = 'Skip';
    b.onclick = (e) => {
      e.stopPropagation();
      window.Snd && Snd.wake();
      end();
    };
    $('#film').append(b);
    $('#film').onclick = () => {
      window.Snd && Snd.wake();
      if (S.st > 0.35) next(true);
    };
    if (film.music !== undefined) Snd.music(film.music, true);
    next();
  }
  function end() {
    const S = on;
    if (!S) return;
    on = null;
    document.body.classList.remove('memory');
    $('#film').onclick = null;
    $('#film').innerHTML = '';
    S.done && S.done();
  }
  // the camera goes to whoever speaks, everybody looks at them, and now and then it steps back to show them all
  function direct(S, who) {
    const a = S.cast[S.film.as?.[who] || Story.WHO[who].id || who];
    S.said = (S.said || 0) + 1;
    if (!a) return;
    Object.values(S.cast).forEach((o) => o !== a && !o.fix && !o.path.length && o.look([a.x, a.z]));
    if (!a.fix && !a.path.length) a.look(a.face ?? [a.x * 0.5 + S.g[0] * 0.5, S.g[1] + 3.2]);
    const all = S.said % 4 === 1,
      k = all ? 0.15 : 0.62,
      side = a.x > S.g[0] ? 1 : -1;
    glide(S, [S.g[0] + (a.x - S.g[0]) * k, S.g[1] + (a.z - S.g[1]) * k, (all ? 0.75 : 0.8 * (a.tall || a.scale) + 0.05) + a.la * 0.5, (all ? S.g[2] : 5.6 + Math.max(0, (a.tall || a.scale) - 1) * 3) , (S.g[3] || 0) + side * (all ? 0.12 : 0.26), all ? 0.24 : 0.16], 1.3);
  }
  function glide(S, to, d) {
    S.from = S.c.slice();
    S.to = to;
    S.cd = d;
    S.ct = 0;
  }
  function next(hurry) {
    const S = on;
    if (hurry && S.cur && S.cur.hold && S.st < S.cur.hold) return;
    // a tap finishes whatever was still moving
    if (hurry && S.from) (S.c = S.to.slice()), (S.from = null);
    S.i++;
    const s = S.film.steps[S.i];
    if (!s) return end();
    S.cur = s;
    S.st = 0;
    if (s.act) s.act(S.cast, S);
    if (s.cam) {
      const to = s.cam.slice();
      while (to.length < 6) to.push(S.c[to.length]);
      if (s.cd) {
        S.from = S.c.slice();
        S.to = to;
        S.cd = s.cd;
        S.ct = 0;
      } else {
        S.c = to;
        S.from = null;
      }
    }
    if (s.say && S.film.auto && !s.cam && !s.still) direct(S, s.say[0]);
    if (s.dim !== undefined) S.gd = s.dim;
    if (s.black !== undefined) S.gb = s.black;
    if (s.sfx) Snd.play(s.sfx);
    if (s.music !== undefined) Snd.music(s.music, true);
    const L = $('#film .line'),
      C = $('#film .cap');
    if (!s.keep) {
      L.className = 'line';
      L.innerHTML = '';
      if (s.say) {
        const [who, text] = s.say,
          p = Story.WHO[who];
        L.className = 'line on' + (who === 'N' ? ' night' : '');
        const d = document.createElement('p');
        d.innerHTML = `<b></b><span></span>`;
        d.firstChild.textContent = p.name;
        d.lastChild.textContent = text;
        if (p.face) {
          const c = Spr.still(p.face, { scale: 2, dir: 7.6, crop: p.crop || [0.24, 0.24, 0.52, 0.52], swap: p.swap });
          if (p.css) c.style.filter = p.css;
          L.append(c);
        }
        L.append(d);
      }
      C.className = 'cap' + (s.low ? ' low' : '') + (s.cap ? ' on' : '');
      if (s.cap) C.innerHTML = s.cap;
    }
    S.len = s.d ?? s.len ?? (s.say ? 1.7 + s.say[1].length * 0.052 : 1);
  }
  function frame(dt) {
    const S = on;
    if (!S) return;
    S.t += dt;
    S.st += dt;
    if (S.st > S.len) {
      next();
      if (on !== S) return;
    }
    if (S.cur.tick) S.cur.tick(S.cast, S, S.st, dt);
    if (S.film.tick) S.film.tick(S.cast, S, dt);
    if (S.from) {
      S.ct += dt;
      const q = ease(min(1, S.ct / S.cd));
      S.c = S.from.map((v, i) => (i === 4 ? turn(v, S.to[4], q) : v + (S.to[i] - v) * q));
      if (S.ct >= S.cd) S.from = null;
    }
    const c = V.cam,
      [x, z, h, d, yaw, p] = S.c,
      gy = V.groundY(x, z),
      tall = innerWidth / innerHeight < 0.8 ? 0.94 : 1;
    Object.assign(c, { x, z, y: gy + h, dist: d * tall, yaw, pitch: p, gx: x, gz: z, gh: h, gd: d * tall, gy: yaw, gp: p, k: 5, cut: S.cut ?? (tall < 1 ? 0.75 : 0), gap: tall < 1 ? 1.6 : 0.6 });
    S.dim += (S.gd - S.dim) * (1 - Math.exp(-dt * 2.2));
    S.black += (S.gb - S.black) * (1 - Math.exp(-dt * 6));
    const f = 1 + sin(S.t * 9) * 0.03 + sin(S.t * 21) * 0.02,
      units = Object.values(S.cast).map((a) => a.unit(dt)).filter(Boolean),
      quads = [],
      extra = [],
      lights = [...S.lights.map((l) => (typeof l === 'function' ? l(S, f) : { ...l, i: l.i * f })), ...(S.map.glow || []).filter((g) => hypot(g.x - x, g.y - z) < 20).map((g) => ({ ...g, i: 0.6 }))].filter(Boolean).slice(0, 20);
    S.things.forEach((t) => t(S, { quads, extra, f, t: S.t }));
    V.frame({ lights, units, tiles: [], quads, extra, dim: S.dim }, dt, dt);
    $('#black').style.opacity = S.black < 0.01 ? 0 : S.black;
  }
  // things a film can put in the world
  const lantern = (who, S, side = 0.42) => {
    // held by somebody, or standing at a place
    const at = () => {
      const h = Array.isArray(who) ? null : typeof who === 'function' ? who() : S.cast[typeof who === 'string' ? who : 'lamp'];
      if (!h) return Array.isArray(who) ? [who[0], who[1], who[2] || 0] : [0, 0, -99];
      return [h.x + cos(h.yaw) * side + sin(h.yaw) * 0.25, h.z - sin(h.yaw) * side + cos(h.yaw) * 0.25, 0.32 + h.la];
    };
    S.lights.push((s, f) => {
      const [x, z, y] = at();
      return { x, y: z, r: 5, i: (y < -9 ? 0 : 1.05) * f * (s.glowK ?? 1), c: [1.35, 0.92, 0.5], h: 0.5 + y };
    });
    S.things.push((s, o) => {
      const [x, z, y] = at(),
        g = V.groundY(x, z) + y;
      o.extra.push(['lantern', x, g, z, 0.4, 1, 0]);
      o.quads.push({ k: 0, p: [x, g + 0.26, z], r: 0.75 * o.f, c: [1, 0.76, 0.36, 0.55 * (s.glowK ?? 1)], t: 0, g: 16 });
    });
  };
  window.Film = { play, glide, frame, end, lantern, setMap, get on() { return on; }, resize: () => V.size(innerWidth, innerHeight) };
})();
