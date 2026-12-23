/* Lanternspire: one run is one floor, played out with no input. The party explores with what its light has shown it,
   fights, opens chests and looks for the stairs. No drawing in here: the page watches a Run, and checks.js plays thousands. */
(function (root) {
  const LS = root.LS || require('./tower.js');
  const { rng, mix, HEROES, SKILLS, GEAR, MON, FLOORS, T, D4, SUPPLY, BAG, BIG } = LS;
  const DT = 0.1,
    TIME_UP = 420;
  const man = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
  const hyp = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const big = (t) => !!(MON[t] && MON[t].big);

  // what one tier of chest can hold, by floor and darkness
  function lootRoll(r, f, dark, rich, coin) {
    const gold = Math.round((3 + f * 1.6) * (rich ? 2.2 : 1) * (1 + dark * 0.9) * (1 + coin));
    let item = null;
    if (r() < (rich ? 1 : 0.5 + dark * 0.3)) {
      const tier = Math.min(3, 1 + (f >= 4 ? 1 : 0) + (f >= 8 ? 1 : 0) + (rich && r() < 0.5 ? 1 : 0) + (dark > 0.55 && r() < dark ? 1 : 0));
      if (r() < 0.45) item = { gem: Math.round((8 + f * 3) * (1 + dark)) };
      else {
        const all = Object.keys(GEAR).filter((k) => GEAR[k][5] === tier);
        item = { gear: all[Math.floor(r() * all.length)] };
      }
    }
    return { gold, item };
  }

  class Run {
    /* camp: { heroes:[{job,lvl,on,path,gear}], order:[jobs], orders:{route,heal,leave,fight}, supplies:{oil,bread,tea} }
       fl: a floor from LS.makeFloor */
    constructor(camp, fl) {
      this.fl = fl;
      this.f = fl.f;
      this.F = FLOORS[fl.f];
      this.W = fl.W;
      this.H = fl.H;
      this.tile = fl.t.slice();
      this.r = rng(mix(fl.id, 977));
      this.t = 0;
      this.ev = [];
      this.p = [];
      this.id = 0;
      this.done = null;
      this.why = null;
      this.orders = { route: 'all', heal: 50, leave: 0, fight: 'hold', ...camp.orders };
      this.known = new Uint8Array(this.W * this.H);
      this.vis = new Uint8Array(this.W * this.H);
      this.oil = 100;
      this.maxOil = 100;
      this.bag = [];
      for (const k of ['oil', 'bread', 'tea']) for (let i = 0; i < ((camp.supplies && camp.supplies[k]) || 0); i++) this.bag.push({ sup: k });
      this.bag = this.bag.slice(0, BAG);
      this.brought = this.bag.map((b) => b.sup);
      this.gold = 0;
      this.found = [];
      this.hasKey = false;
      this.doorOpen = false;
      this.sealed = !!this.F.boss;
      this.chests = fl.chests.map((c, i) => ({ ...c, i, open: false, seen: false, skip: 0 }));
      this.traps = fl.traps.map((p) => ({ ...p, seen: false, fired: false }));
      this.key = fl.key ? { ...fl.key, seen: false, taken: false } : null;
      this.flares = [];
      this.fires = [];
      this.dim = 0;
      this.goal = null;
      this.mode = 'walk';
      this.calm = 0;
      this.trail = [];
      this.fresh = true;
      this.st = {
        took: {},
        dark: 0,
        darkDmg: 0,
        hits: 0,
        down: [],
        firstDown: null,
        traps: 0,
        chests: 0,
        left: 0,
        full: 0,
        flasks: 0,
        bread: 0,
        tea: 0,
        big: 0,
        back: 0,
        kills: {},
        dmg: {},
        oilOut: null,
        moths: 0,
        wade: 0,
        steps: 0,
        xp: 0,
        mons: 0,
        rests: 0,
        skipped: 0,
        heal: 0,
      };
      // the party, in marching order
      const order = (camp.order || camp.heroes.map((h) => h.job)).filter((j) => camp.heroes.some((h) => h.job === j));
      this.order = order;
      this.u = [];
      order.forEach((job, i) => {
        const h = camp.heroes.find((q) => q.job === job);
        this.u.push(this.hero(h, fl.start.x, fl.start.y, i));
      });
      this.trail = [{ x: fl.start.x, y: fl.start.y }];
      this.mons = fl.mons.map((m) => this.mon(m.type, m.x, m.y, m.group));
      this.mons.forEach((m) => {
        if (m.type === 'queen') m.nest = true;
      });
      this.chests.forEach((c) => {
        if (c.mimic) {
          const m = this.mon('lidjaw', c.x, c.y, 500 + c.i);
          m.hidden = true;
          m.chest = c;
          c.mon = m.id;
        }
      });
      this.bearer = this.u[0];
      this.pickBearer();
      this.see();
    }
    unit(o) {
      return Object.assign(
        { id: ++this.id, face: [0, -1], from: null, next: this.r() * 0.3, n: 0, cool: {}, slow: 0, stun: 0, burn: 0, bt: 0, shield: 0, out: false, gone: false },
        o,
      );
    }
    hero(h, x, y, i) {
      const j = HEROES[h.job],
        m = {};
      Object.values(h.gear || {}).forEach((k) => k && Object.entries(GEAR[k][4]).forEach(([a, v]) => (m[a] = (m[a] || 0) + v)));
      const lv = 1 + ((h.lvl || 1) - 1) * 0.08,
        hp = Math.round(j.hp * lv) + (m.hp || 0),
        sk = {};
      (h.on || []).forEach((k) => (sk[k] = 1));
      const pa = h.path || null;
      if (pa === 'b' && h.job === 'bell') sk.march = 1;
      return this.unit({
        team: 0,
        type: h.job,
        name: j.name,
        x,
        y,
        slot: i,
        m,
        sk,
        pa,
        hp,
        max: hp,
        atk: (j.atk * lv + (m.atk || 0)) * (pa === 'b' && h.job === 'warden' ? 1.35 : 1),
        rage: 30,
        cd: j.cd * (1 - (m.fast || 0)) * (pa === 'b' && h.job === 'archer' ? 0.74 : 1),
        mv: j.mv,
        range: Math.max(1, j.range + (m.range || 0) + (sk.eye ? 1 : 0) + (pa === 'a' && h.job === 'archer' ? 2 : 0)),
        lvl: h.lvl || 1,
      });
    }
    mon(type, x, y, group) {
      const M = MON[type],
        f = this.f,
        hp = Math.round(M.hp * 1.8 * (1 + (f - 1) * 0.22)),
        u = this.unit({
          team: 1,
          type,
          art: M.art,
          name: M.name,
          x,
          y,
          hp,
          max: hp,
          atk: M.atk * 2 * (1 + (f - 1) * 0.13),
          cd: M.cd,
          mv: M.mv,
          range: M.range,
          fly: M.fly,
          dig: M.dig,
          group,
          awake: false,
          home: { x, y },
        });
      u.face = D4[Math.floor(this.r() * 4)].slice();
      this.u.push(u);
      return u;
    }
    e(k, o) {
      this.ev.push({ t: this.t, k, ...o });
    }
    say(u, why, o) {
      this.e('say', { id: u.id, job: u.type, why, ...o });
    }
    K(x, y) {
      return y * this.W + x;
    }
    inn(x, y) {
      return x >= 0 && y >= 0 && x < this.W && y < this.H;
    }
    tl(x, y) {
      return this.inn(x, y) ? this.tile[y * this.W + x] : T.WALL;
    }
    passable(x, y, u) {
      const c = this.tl(x, y);
      if (c === T.FLOOR || c === T.WATER || c === T.STAIRS) return true;
      if (c === T.DOOR) return this.doorOpen;
      return false;
    }
    at(x, y, team) {
      return this.u.find((u) => !u.out && !u.gone && !u.hidden && !u.under && u.x === x && u.y === y && (team === undefined || u.team === team));
    }
    heroes() {
      return this.u.filter((u) => !u.team && !u.out);
    }
    foesAll() {
      return this.u.filter((u) => u.team && !u.gone);
    }
    pend(d, f) {
      this.p.push({ t: this.t + d, f });
    }

    /* ---------- light and sight ---------- */
    pickBearer() {
      const was = this.bearer;
      if (was && !was.out && was.type === 'warden') return;
      const w = this.u.find((u) => !u.team && !u.out && u.type === 'warden');
      const nb = w || this.heroes().sort((a, b) => man(a, was || a) - man(b, was || b) || a.slot - b.slot)[0];
      if (nb && nb !== was) {
        this.bearer = nb;
        if (was) this.say(nb, 'lantern', { from: was.type });
      } else if (nb) this.bearer = nb;
    }
    radius() {
      const k = Math.sqrt(Math.max(0, this.oil) / this.maxOil),
        lamp = this.u.some((u) => !u.team && u.type === 'lamp' && u.pa === 'b' && !u.out) ? 0.6 : 0;
      return Math.max(1.2, (1.5 + 3.5 * k) * (this.F.dark ? 0.72 : 1) + lamp - this.dim);
    }
    lightList() {
      const b = this.bearer,
        l = [];
      if (b) l.push({ x: b.x, y: b.y, r: this.radius(), lantern: 1 });
      this.flares.forEach((f) => l.push({ x: f.x, y: f.y, r: f.r }));
      this.fires.forEach((f) => l.push({ x: f.x, y: f.y, r: 1.3, fire: 1 }));
      this.u.forEach((u) => !u.team && !u.out && u.m.light && l.push({ x: u.x, y: u.y, r: u.m.light, pin: 1 }));
      return l;
    }
    lit(p) {
      return this.L.some((l) => Math.hypot(l.x - p.x, l.y - p.y) <= l.r);
    }
    los(a, b) {
      let x0 = a.x,
        y0 = a.y;
      const x1 = b.x,
        y1 = b.y,
        dx = Math.abs(x1 - x0),
        dy = -Math.abs(y1 - y0),
        sx = x0 < x1 ? 1 : -1,
        sy = y0 < y1 ? 1 : -1;
      let err = dx + dy;
      for (;;) {
        if (x0 === x1 && y0 === y1) return true;
        if ((x0 !== a.x || y0 !== a.y) && !this.seeThrough(x0, y0)) return false;
        const e2 = 2 * err;
        if (e2 >= dy) {
          err += dy;
          x0 += sx;
        }
        if (e2 <= dx) {
          err += dx;
          y0 += sy;
        }
      }
    }
    seeThrough(x, y) {
      const c = this.tl(x, y);
      return c !== T.WALL && (c !== T.DOOR || this.doorOpen);
    }
    // what the party can see right now. They remember every tile they have seen
    see() {
      this.L = this.lightList();
      this.vis.fill(0);
      let grew = 0;
      const mark = (x, y) => {
        const k = this.K(x, y);
        this.vis[k] = 1;
        if (!this.known[k]) {
          this.known[k] = 1;
          grew++;
        }
      };
      for (const l of this.L) {
        const R = Math.ceil(l.r);
        for (let y = l.y - R; y <= l.y + R; y++)
          for (let x = l.x - R; x <= l.x + R; x++) {
            if (!this.inn(x, y) || Math.hypot(x - l.x, y - l.y) > l.r) continue;
            if (this.los(l, { x, y })) mark(x, y);
          }
      }
      // everyone feels the tiles right next to them, even in the dark
      for (const u of this.u)
        if (!u.team && !u.gone)
          for (let y = u.y - 1; y <= u.y + 1; y++) for (let x = u.x - 1; x <= u.x + 1; x++) if (this.inn(x, y)) mark(x, y);
      // what is now in view
      const spot = this.u.some((u) => !u.team && !u.out && u.sk.spot) ? 3 : 0;
      const lens = this.u.filter((u) => !u.team && !u.out && u.m.lens);
      this.traps.forEach((p) => {
        if (p.seen) return;
        const near = this.u.some((u) => !u.team && !u.out && ((spot && man(u, p) <= spot && this.vis[this.K(p.x, p.y)]) || (lens.includes(u) && man(u, p) <= 2)));
        if (near) {
          p.seen = true;
          const who = this.u.find((u) => !u.team && !u.out && (u.sk.spot || u.m.lens));
          this.e('trap', { x: p.x, y: p.y, seen: 1 });
          if (who) this.say(who, 'trap');
        }
      });
      this.chests.forEach((c) => {
        if (!c.seen && this.vis[this.K(c.x, c.y)]) {
          c.seen = true;
          this.e('spot', { what: 'chest', x: c.x, y: c.y });
          this.fresh = true;
        }
      });
      if (this.key && !this.key.seen && this.vis[this.K(this.key.x, this.key.y)]) {
        this.key.seen = true;
        this.e('spot', { what: 'key', x: this.key.x, y: this.key.y });
        this.fresh = true;
      }
      const s = this.fl.stairs;
      if (!this.stairsSeen && this.vis[this.K(s.x, s.y)]) {
        this.stairsSeen = true;
        this.e('spot', { what: 'stairs', x: s.x, y: s.y });
        this.fresh = true;
      }
      if (this.fl.door && !this.doorSeen && this.vis[this.K(this.fl.door.x, this.fl.door.y)]) {
        this.doorSeen = true;
        this.e('spot', { what: 'door', x: this.fl.door.x, y: this.fl.door.y });
        this.fresh = true;
      }
      if (grew) this.grew = (this.grew || 0) + grew;
      return grew;
    }
    // can the party see this monster right now
    seen(m) {
      if (m.gone || m.hidden || m.under) return false;
      if (this.u.some((u) => !u.team && !u.out && man(u, m) <= 1)) return true;
      if (m.burn > this.t || m.mark > this.t) return true;
      if (this.u.some((u) => !u.team && !u.out && u.m.lens && man(u, m) <= 4 && this.los(u, m))) return true;
      if (!this.vis[this.K(m.x, m.y)]) return false;
      if (MON[m.type].sly) return (this.bearer && man(this.bearer, m) <= 2) || this.flares.some((f) => hyp(f, m) <= f.r);
      return true;
    }

    /* ---------- walking distance ---------- */
    // distance from goals, over tiles this unit may walk on. Stops early once it reaches `stop`
    field(goals, u, stop, known, dry) {
      const W = this.W,
        n = W * this.H,
        d = new Float32Array(n).fill(1e9),
        B = [[]];
      goals.forEach((p) => {
        const k = this.K(p.x, p.y);
        d[k] = 0;
        B[0].push(k);
      });
      const sk = stop ? this.K(stop.x, stop.y) : -1,
        hero = !u.team;
      let c = 0,
        left = goals.length;
      while (left > 0 && c < 4000) {
        const b = B[c];
        if (!b || !b.length) {
          c++;
          continue;
        }
        const k = b.pop();
        left--;
        if (d[k] < c) continue;
        if (k === sk) break;
        const x = k % W,
          y = (k / W) | 0;
        for (const [dx, dy] of D4) {
          const a = x + dx,
            q = y + dy;
          if (!this.inn(a, q)) continue;
          const j = q * W + a;
          if (known && !this.known[j]) continue;
          const cl = this.tile[j];
          if (!(cl === T.FLOOR || cl === T.WATER || cl === T.STAIRS || (cl === T.DOOR && (this.doorOpen || (hero && this.hasKey))))) continue;
          if (dry && cl === T.WATER) continue;
          let w = cl === T.WATER && !u.fly ? 2 : 1;
          if (hero && this.trapAt(a, q, true)) w += 8;
          const o = this.at(a, q);
          if (o && o !== u) w += o.team === u.team ? (hero && this.mode === 'walk' ? 0 : 2) : 3;
          const nd = c + w;
          if (nd < d[j]) {
            d[j] = nd;
            (B[nd] || (B[nd] = [])).push(j);
            left++;
          }
        }
      }
      return d;
    }
    trapAt(x, y, seenOnly) {
      return this.traps.find((p) => p.x === x && p.y === y && !p.fired && (!seenOnly || p.seen));
    }
    // one step for u toward the goals. Returns false if it can't move
    step(u, goals, known) {
      const dry = !u.team && this.mode === 'fight' && this.orders.fight === 'hold';
      const d = this.field(goals, u, u, known, dry);
      let best = null,
        bd = d[this.K(u.x, u.y)];
      for (const [dx, dy] of D4) {
        const x = u.x + dx,
          y = u.y + dy;
        if (!this.inn(x, y)) continue;
        const k = this.K(x, y);
        if (known && !this.known[k]) continue;
        if (!this.canWalk(u, x, y)) continue;
        if (dry && this.tile[k] === T.WATER && this.tile[this.K(u.x, u.y)] !== T.WATER) continue;
        if (d[k] < bd - 1e-3) {
          bd = d[k];
          best = [x, y];
        }
      }
      if (!best) return false;
      const o = this.at(best[0], best[1]);
      if (o && o !== u && !(this.mode === 'walk' && !u.team && !o.team)) {
        // someone is in the way: step aside if that is no worse, else wait
        const alt = D4.map(([a, b]) => [u.x + a, u.y + b]).filter(
          ([a, b]) => this.inn(a, b) && this.canWalk(u, a, b) && !this.at(a, b) && (!known || this.known[this.K(a, b)]) && d[this.K(a, b)] <= d[this.K(u.x, u.y)] + 0.5,
        );
        if (!alt.length || this.r() < 0.4) return false;
        this.go(u, ...alt[Math.floor(this.r() * alt.length)]);
        return true;
      }
      this.go(u, best[0], best[1]);
      return true;
    }
    canWalk(u, x, y) {
      const c = this.tl(x, y);
      if (c === T.WALL) return false;
      if (c === T.DOOR && !this.doorOpen) return false;
      return true;
    }
    dirTo(u, p) {
      const a = p.x - u.x,
        b = p.y - u.y;
      if (a || b) u.face = Math.abs(a) >= Math.abs(b) ? [Math.sign(a), 0] : [0, Math.sign(b)];
    }
    go(u, x, y, jump) {
      this.dirTo(u, { x, y });
      const wet = this.tl(x, y) === T.WATER && !u.fly,
        pace = u.team ? u.mv : this.mode === 'walk' ? this.pace() : u.mv,
        t = jump ? 0.25 : pace * (u.slow > this.t ? 1.7 : 1) * (wet ? 1.7 : 1) * (u.out ? 1.4 : 1);
      u.from = { x: u.x, y: u.y, t: this.t, d: t };
      u.x = x;
      u.y = y;
      u.next = this.t + t;
      if (!u.team) {
        if (u === this.bearer) {
          this.burnOil(0.5 * (wet ? 1.6 : 1));
          this.st.steps++;
          if (wet) this.st.wade++;
        }
        const p = !u.out && this.trapAt(x, y);
        if (p) {
          p.fired = true;
          p.seen = true;
          this.st.traps++;
          this.e('trap', { x, y });
          this.hurt(u, 22 * (1 + (this.f - 1) * 0.08), null, 'Spikes');
          u.slow = this.t + 2;
        }
      }
    }
    // the group walks as fast as its slowest member
    pace() {
      let p = 0.3;
      for (const u of this.u) if (!u.team && !u.out) p = Math.max(p, 0.3 * (1 + (u.m.slow || 0)));
      return p;
    }
    burnOil(v) {
      const lamp = this.u.find((u) => !u.team && !u.out && u.type === 'lamp');
      v *= (lamp && lamp.sk.trim ? 0.85 : 1) * (lamp && lamp.pa === 'b' ? 0.7 : 1) * (this.F.oilMul || 1);
      this.oil = Math.max(0, this.oil - v);
      if (this.oil < 15) {
        const i = this.bag.findIndex((b) => b.sup === 'oil');
        if (i >= 0) {
          this.bag.splice(i, 1);
          this.oil = Math.min(this.maxOil, this.oil + 35);
          this.st.flasks++;
          this.e('flask', {});
          this.say(this.bearer, 'flask');
        }
      }
      if (this.oil <= 0 && this.st.oilOut === null) {
        this.st.oilOut = this.t;
        this.say(this.bearer || this.heroes()[0] || this.u[0], 'dark');
        this.e('dark', {});
      }
    }
    dark() {
      return 1 - this.oil / this.maxOil;
    }

    /* ---------- deciding where to go ---------- */
    leader() {
      for (const j of this.order) {
        const u = this.u.find((q) => !q.team && q.type === j && !q.out);
        if (u) return u;
      }
      return null;
    }
    think() {
      const L = this.leader();
      if (!L) return;
      const o = this.orders,
        d = this.field([L], L, null, true),
        dk = (p) => d[this.K(p.x, p.y)],
        reach = (p) => dk(p) < 1e8,
        bagFull = this.bag.length >= BAG,
        hpFrac = this.heroes().reduce((a, u) => a + u.hp / u.max, 0) / Math.max(1, this.heroes().length),
        oilPct = (this.oil / this.maxOil) * 100;
      const stairsOk = this.stairsSeen && reach(this.fl.stairs) && !this.sealed;
      // tiles at the edge of what the party knows
      const fr = [];
      for (let k = 0; k < this.W * this.H; k++) {
        if (!this.known[k] || d[k] > 1e8) continue;
        const c = this.tile[k];
        if (!LS.pass(c, this.doorOpen)) continue;
        const x = k % this.W,
          y = (k / this.W) | 0;
        let open = 0;
        for (const [dx, dy] of D4) if (this.inn(x + dx, y + dy) && !this.known[this.K(x + dx, y + dy)]) open++;
        if (open) fr.push({ x, y, d: d[k], open });
      }
      const sleepers = this.foesAll().filter((m) => !m.awake && m.spotted);
      const nearSleeper = (p, n) => sleepers.some((m) => man(m, p) <= n);
      const ch = this.chests.filter((c) => c.seen && !c.open && reach(c) && !c.skip);
      const sw = this.fl.start;
      const scoreF = (p) => {
        let s = p.d - Math.min(p.open, 2) * 0.5;
        if (o.route === 'stairs') s -= 0.45 * man(p, sw);
        if (o.route === 'safe' && nearSleeper(p, 4)) s += 14;
        return s;
      };
      fr.sort((a, b) => scoreF(a) - scoreF(b) || a.y - b.y || a.x - b.x);
      const F0 = fr[0];
      const scoreC = (c) => dk(c) + (o.route === 'safe' && nearSleeper(c, 3) ? 12 : 0);
      ch.sort((a, b) => scoreC(a) - scoreC(b) || a.i - b.i);
      const C0 = ch[0];
      let g = null,
        why = null;
      const set = (goal, w) => {
        g = goal;
        why = w;
      };
      // the key and the door come first once seen
      const needKey = this.key && !this.key.taken;
      const leaveNow =
        o.route === 'stairs' ||
        (o.leave > 0 && oilPct <= o.leave) ||
        (o.route === 'safe' && (oilPct <= 45 || hpFrac < 0.5)) ||
        (o.route === 'loot' && oilPct <= 30);
      if (stairsOk && leaveNow && (!needKey || this.doorOpen || this.hasKey)) {
        // an obvious chest on the way still gets a look, unless the order says go
        if (C0 && dk(C0) <= 3 && o.route !== 'stairs' && oilPct > 8) set({ k: 'chest', c: C0 }, 'chest');
        else
          set(
            { k: 'stairs' },
            o.route === 'stairs' ? 'stairs' : o.leave > 0 && oilPct <= o.leave ? 'stairs-oil' : o.route === 'safe' ? 'stairs-safe' : 'stairs-oil',
          );
      } else if (needKey && this.key.seen && reach(this.key)) set({ k: 'key' }, 'key');
      else if (this.hasKey && !this.doorOpen && this.doorSeen && dk(this.fl.door) < 1e8) set({ k: 'door' }, 'door');
      else {
        const wantChest =
          C0 &&
          (o.route === 'loot'
            ? true
            : o.route === 'stairs'
              ? dk(C0) <= 4
              : o.route === 'safe'
                ? !F0 || dk(C0) <= F0.d + 3
                : !F0 || dk(C0) <= F0.d + 6);
        if (wantChest) set({ k: 'chest', c: C0 }, o.route === 'loot' ? 'chest-loot' : 'chest');
        else if (F0 && !(o.route === 'loot' && bagFull && stairsOk && !C0)) set({ k: 'explore', x: F0.x, y: F0.y }, 'explore');
        else if (stairsOk) set({ k: 'stairs' }, C0 ? 'stairs-skip' : 'stairs-done');
        else if (C0) set({ k: 'chest', c: C0 }, 'chest');
      }
      if (!g) {
        // nothing left to try: this should never happen on a fair floor
        if (this.mode === 'walk' && !this.foesAll().some((m) => m.awake)) {
          this.stuck = (this.stuck || 0) + 1;
          if (this.stuck > 30) this.end('stuck');
        }
        return;
      }
      this.stuck = 0;
      // a stated reason when an obvious chest is left behind
      if (g.k === 'stairs' && C0 && dk(C0) <= 8 && !(this.goal && this.goal.k === 'stairs')) {
        why = why === 'stairs-done' ? 'stairs-skip' : why;
        this.st.skipped += ch.length;
      }
      const same = this.goal && this.goal.k === g.k && (g.k !== 'chest' || this.goal.c === g.c) && (g.k !== 'explore' || (this.goal.x === g.x && this.goal.y === g.y));
      if (!same) {
        const big2 = !this.goal || this.goal.k !== g.k;
        this.goal = g;
        this.gf = null;
        if (big2 && why !== 'explore') this.tellWhy(why, g);
        else if (big2 && this.lastWhy !== 'explore') this.tellWhy('explore', g);
      }
    }
    tellWhy(why, g) {
      this.lastWhy = why;
      const pickSpeaker = {
        stairs: 'archer',
        'stairs-oil': 'lamp',
        'stairs-safe': 'mender',
        'stairs-skip': 'mender',
        'stairs-done': 'archer',
        key: 'bell',
        door: 'warden',
        chest: 'dancer',
        'chest-loot': 'bell',
        explore: 'bell',
      }[why];
      const s = this.u.find((u) => !u.team && !u.out && u.type === pickSpeaker) || this.leader();
      if (s) this.say(s, why, g.c ? { x: g.c.x, y: g.c.y } : {});
      this.e('goal', { why, k: g.k });
    }
    goalTile() {
      const g = this.goal;
      if (!g) return null;
      if (g.k === 'explore') return { x: g.x, y: g.y };
      if (g.k === 'chest') return g.c;
      if (g.k === 'key') return this.key;
      if (g.k === 'door') return this.fl.door;
      if (g.k === 'stairs') return this.fl.stairs;
      return null;
    }
    goalDone() {
      const g = this.goal;
      if (!g) return true;
      if (g.k === 'explore') {
        const k = this.K(g.x, g.y);
        for (const [dx, dy] of D4) if (this.inn(g.x + dx, g.y + dy) && !this.known[this.K(g.x + dx, g.y + dy)]) return false;
        return true;
      }
      if (g.k === 'chest') return g.c.open || g.c.skip;
      if (g.k === 'key') return this.key.taken;
      if (g.k === 'door') return this.doorOpen;
      return false;
    }

    /* ---------- the walk ---------- */
    walk(u) {
      const L = this.leader();
      if (u === L) return this.lead(u);
      // followers: walk the leader's trail, in marching order
      const i = this.followIdx(u),
        tgt = this.trail[i] || this.trail[this.trail.length - 1] || L;
      if (u.out) {
        // a tired hero trails along at the back
        const back = this.trail[Math.min(this.trail.length - 1, this.heroes().length + 1)] || L;
        if (man(u, back) > 1 && this.step(u, [back], true)) return;
        u.next = this.t + 0.3;
        return;
      }
      if (u.type === 'mender' && this.healWalk(u)) return;
      if ((u.x !== tgt.x || u.y !== tgt.y) && !(this.trail.length <= i && man(u, L) <= 1)) {
        if (this.step(u, [tgt], true)) return;
      }
      u.next = this.t + 0.15;
    }
    followIdx(u) {
      let i = 0;
      for (const j of this.order) {
        const h = this.u.find((q) => !q.team && q.type === j);
        if (!h || h.out) continue;
        if (h === u) return i;
        i++;
      }
      return i;
    }
    lead(u) {
      const T0 = this.t;
      // the rest catch up first
      const lag = this.heroes().some((h) => h !== u && man(h, this.trail[this.followIdx(h)] || u) > 3);
      if (lag && T0 - (this.lagSince || T0) < 2) {
        if (!this.lagSince) this.lagSince = T0;
        this.waiting = 1;
        u.next = T0 + 0.15;
        return;
      }
      this.waiting = 0;
      if (!lag) this.lagSince = 0;
      // supplies and rest between fights
      if (this.camp(u)) return;
      if (this.fresh || !this.goal || this.goalDone()) {
        this.fresh = false;
        this.think();
        if (this.done) return;
      }
      const g = this.goal,
        p = this.goalTile();
      if (!g || !p) {
        u.next = T0 + 0.3;
        return;
      }
      // arrived
      const here = u.x === p.x && u.y === p.y,
        next = man(u, p) === 1;
      if (g.k === 'chest' && (here || next)) return this.openChest(u, g.c);
      if (g.k === 'key' && here) {
        this.key.taken = true;
        this.hasKey = true;
        this.e('key', { x: p.x, y: p.y });
        this.say(u, 'got-key');
        this.fresh = true;
        u.next = T0 + 0.6;
        return;
      }
      if (g.k === 'door' && next) {
        this.doorOpen = true;
        this.tile[this.K(p.x, p.y)] = T.FLOOR;
        this.e('door', { x: p.x, y: p.y });
        this.fresh = true;
        u.next = T0 + 0.8;
        return;
      }
      if (g.k === 'stairs' && here) return this.end('won');
      const before = { x: u.x, y: u.y };
      if (this.step(u, [p], true)) {
        this.trail.unshift({ x: u.x, y: u.y });
        if (this.trail.length > 12) this.trail.length = 12;
        this.blocked = 0;
      } else {
        this.blocked = (this.blocked || 0) + 1;
        if (this.blocked > 12) {
          // can't get there: forget that goal and think again
          if (g.k === 'chest') g.c.skip = 1;
          if (g.k === 'explore') this.known[this.K(p.x, p.y)] = 1;
          this.goal = null;
          this.blocked = 0;
        }
        u.next = T0 + 0.25;
      }
    }
    // bread, tea and rest between fights. Returns true if the leader stops for it
    camp(L) {
      const o = this.orders,
        hs = this.heroes();
      const tired = this.u.find((u) => !u.team && u.out && !u.gone);
      if (tired) {
        const i = this.bag.findIndex((b) => b.sup === 'tea');
        if (i >= 0) {
          this.bag.splice(i, 1);
          this.st.tea++;
          this.up(tired, 0.5);
          this.e('tea', { id: tired.id });
          this.say(tired, 'tea');
          L.next = this.t + 0.8;
          return true;
        }
      }
      const low = hs.filter((u) => u.hp < u.max * (o.heal / 100)).sort((a, b) => a.hp / a.max - b.hp / b.max)[0];
      if (low) {
        const i = this.bag.findIndex((b) => b.sup === 'bread');
        if (i >= 0) {
          this.bag.splice(i, 1);
          this.st.bread++;
          const v = Math.min(low.max - low.hp, 60);
          low.hp += v;
          this.e('heal', { id: low.id, x: low.x, y: low.y, v: Math.round(v), bread: 1 });
          this.say(low, 'bread');
          L.next = this.t + 0.7;
          return true;
        }
        const m = hs.find((u) => u.type === 'mender');
        if (m && (!this.restT || this.t - this.restT < 8)) {
          if (!this.restT) {
            this.restT = this.t;
            this.st.rests++;
            this.say(m, 'rest');
            this.e('rest', {});
          }
          L.next = this.t + 0.3;
          return true;
        }
      } else if (this.restT && this.t - this.restT > 0.5) this.restT = 0;
      if (this.restT && this.t - this.restT >= 8) this.restT = 0;
      return false;
    }
    up(u, f) {
      u.out = false;
      u.hp = u.max * f;
      u.next = this.t + 0.8;
      this.e('up', { id: u.id, x: u.x, y: u.y });
      this.pickBearer();
    }
    healWalk(m) {
      const p = this.heroes()
        .filter((q) => q.hp < q.max * 0.85 && man(q, m) <= m.range)
        .sort((a, b) => a.hp / a.max - b.hp / b.max)[0];
      if (!p) return false;
      // on the move she can only patch people up a little
      this.heal(m, p, this.restT ? 0.6 : 0.3);
      return true;
    }
    heal(m, p, k = 1) {
      const v = k * (12 + m.atk * 0.5) * (1 + (m.m.heal || 0)) * (m.sk.mend ? 1.5 : 1) * (m.pa === 'a' ? 1.4 : 1),
        f = (q, k) => {
          const h = Math.min(q.max - q.hp, Math.round(v * k));
          q.hp += h;
          this.st.heal += h;
          if (h > 0) {
            this.charge(m, h * 0.3 * (m.pa === 'a' ? 2 : 1));
            this.e('heal', { id: q.id, x: q.x, y: q.y, v: h });
          }
        };
      f(p, 1);
      if (m.sk.spread) this.heroes().forEach((q) => q !== p && man(q, p) <= 1 && f(q, 0.5));
      if (p !== m) this.dirTo(m, p);
      this.e('cast', { a: m.id, x: p.x, y: p.y, c: 'heal' });
      m.next = this.t + m.cd;
    }
    openChest(u, c) {
      this.dirTo(u, c);
      if (c.mimic) {
        c.open = true;
        const m = this.u.find((q) => q.id === c.mon);
        m.hidden = false;
        m.awake = true;
        this.e('mimic', { x: c.x, y: c.y, id: m.id });
        this.say(u, 'mimic');
        this.strike(m, u, 1.3);
        m.next = this.t + 0.8;
        u.next = this.t + 0.6;
        return;
      }
      c.open = true;
      this.st.chests++;
      const coin = Math.max(0, ...this.heroes().map((h) => h.m.gold || 0));
      const L = lootRoll(this.r, this.f, Math.max(0, this.dark()), c.rich, coin);
      this.gold += L.gold;
      let kept = true;
      if (L.item) {
        if (this.bag.length < BAG) {
          this.bag.push({ loot: L.item });
          this.found.push(L.item);
        } else {
          kept = false;
          this.st.full++;
        }
      }
      this.e('chest', { x: c.x, y: c.y, gold: L.gold, item: L.item, kept, rich: c.rich });
      this.say(u, L.item && !kept ? 'full' : c.rich ? 'rich' : 'opened', { item: L.item });
      u.next = this.t + 0.9;
      this.fresh = true;
    }

    /* ---------- fighting ---------- */
    noticed() {
      if (this.giveUp > this.t) return [];
      return this.foesAll().filter((m) => m.awake && (this.seen(m) || m.hitT > this.t - 2.5 || m.shotT > this.t - 2.5));
    }
    charge(u, v) {
      if (u.rage !== undefined && u.rage < 100) u.rage = Math.min(100, u.rage + v);
    }
    reach(u, e) {
      if (u.range > 1) return man(u, e) <= u.range && this.los(u, e);
      return man(u, e) <= 1;
    }
    hurt(e, v, by, src, tag) {
      if (e.gone || e.out || e.under) return;
      if (!e.team) {
        v *= 1 - (e.m.def || 0);
        if (e.sk.iron) v *= 0.8;
      }
      if (by && by.rage !== undefined) this.charge(by, Math.min(v, e.hp) * 0.32);
      if (e.rage !== undefined) this.charge(e, v * 0.3);
      if (e.shield > 0) {
        const s = Math.min(e.shield, v);
        e.shield -= s;
        v -= s;
      }
      v = Math.max(0, Math.round(v));
      e.hp -= v;
      e.hurtT = this.t;
      const n = by ? by.name : src;
      if (!e.team) {
        this.st.took[n] = (this.st.took[n] || 0) + v;
        this.st.hits++;
        if (by) by.shotT = this.t;
      } else if (by && !by.team) {
        this.lastHit = this.t;
        this.st.dmg[by.type] = (this.st.dmg[by.type] || 0) + v;
      }
      if (e.team && !e.awake) this.wake(e);
      if (e.team) e.hitT = this.t;
      this.e('dmg', { id: e.id, x: e.x, y: e.y, v, tag, team: e.team, src: src || (by && by.type) });
      if (e.hp > 0) return;
      e.hp = 0;
      if (e.team) {
        e.gone = true;
        e.goneT = this.t;
        this.st.mons++;
        this.st.xp += MON[e.type].xp;
        if (by && !by.team) this.st.kills[by.type] = (this.st.kills[by.type] || 0) + 1;
        this.e('gone', { id: e.id, x: e.x, y: e.y, type: e.type });
        if (e.type === 'keeper') {
          this.sealed = false;
          this.e('unseal', {});
          this.fresh = true;
        }
        if (e.type === 'queen') this.st.queen = 1;
        return;
      }
      // a hero who runs out of health gets tired and sits down. Never worse than that
      e.out = true;
      e.outT = this.t;
      e.from = null;
      this.st.down.push(e.type);
      if (!this.st.firstDown) this.st.firstDown = { type: e.type, by: n, t: this.t, dark: !this.lit(e) };
      this.e('down', { id: e.id, x: e.x, y: e.y, job: e.type });
      this.say(e, 'down');
      const m = this.u.find((q) => !q.team && !q.out && q.sk.revive && !q.cool.revive);
      if (m) {
        m.cool.revive = 1;
        this.pend(1.2, () => {
          if (!e.out || m.out) return;
          this.up(e, 0.5);
          this.say(m, 'revive');
        });
      }
      if (e === this.bearer) this.pickBearer();
    }
    strike(u, e, mul = 1, noback) {
      let v = u.atk * mul,
        tag = '';
      const dx = Math.sign(e.x - u.x),
        dy = Math.sign(e.y - u.y),
        dot = dx * e.face[0] + dy * e.face[1],
        back = !noback && dot > 0 && u.range === 1;
      if (back) {
        v *= 1.5 + (u.sk && u.sk.backstab ? 0.5 : 0) + ((u.m && u.m.back) || 0);
        tag = 'Back';
        if (!u.team) this.st.back++;
      }
      if (e.team && MON[e.type].front && !back && dot < 0) {
        v *= 0.35;
        tag = 'Armor';
      }
      if (!u.team) {
        if (!this.lit(e) && !u.m.lens) v *= 0.7;
        if (u.sk.finish && e.hp < e.max * 0.35) v *= 1.6;
        if (this.heroes().some((q) => q.sk.alarm && man(q, e) <= 3 + (q.sk.echo ? 1 : 0))) v *= 1.2;
        if (u.type === 'archer' && u.pa === 'a' && man(u, e) >= 4) v *= 1.4;
        if (u.m.burn || u.sk.ignite) this.burnIt(e, 4);
        if (u.m.sticky) e.slow = this.t + 1.5;
        if (u.type === 'dancer' && u.pa === 'b' && !big(e.type)) this.stunIt(e, 0.5);
      } else {
        if (e.sk.shield && dot < 0) v *= 0.5;
        v *= 1 + 0.8 * Math.pow(Math.max(0, this.dark()), 1.2);
        if (!this.lit(e)) {
          v *= MON[u.type].sly ? (this.F.dark ? 1.6 : 1.4) : 1.3;
          this.st.dark++;
          this.st.darkDmg += v;
        }
      }
      this.hurt(e, v * (0.92 + this.r() * 0.16), u, null, tag);
      if (!u.team || e.gone || e.out || !e.sk.riposte || u.range > 1 || this.r() > 0.35) return;
      this.dirTo(e, u);
      this.e('swing', { a: e.id, x: u.x, y: u.y, riposte: 1 });
      this.strike(e, u, 0.8, 1);
    }
    // big monsters shake off stuns quickly, and can't be stunned again for a while
    stunIt(e, d) {
      if (big(e.type)) {
        if (e.stunImm > this.t) return;
        d *= 0.5;
        e.stunImm = this.t + d + 4;
      }
      e.stun = Math.max(e.stun, this.t + d);
    }
    burnIt(e, s) {
      e.burn = Math.max(e.burn, this.t + s);
      e.bt = e.bt || this.t + 0.5;
    }
    bigMove(u, foes, pals) {
      const T0 = this.t,
        near = (n, p = u) => foes.filter((e) => man(e, p) <= n),
        go = (t, hits) => {
          u.rage = 0;
          u.next = T0 + t;
          this.st.big++;
          this.e('big', { id: u.id, type: u.type, name: BIG[u.type][0], x: u.x, y: u.y, hits });
          return true;
        },
        P = (e) => ({ x: e.x, y: e.y, id: e.id });
      if (u.type === 'warden') {
        const f = near(3);
        if (f.length < 2 && !f.some((e) => big(e.type))) return;
        u.shield = 70;
        if (u.pa === 'a') pals.forEach((p) => p !== u && man(p, u) <= 2 && (p.shield = Math.max(p.shield, 40)));
        this.pend(0.5, () =>
          f.forEach((e) => {
            if (e.gone) return;
            this.stunIt(e, 2.4);
            const p = D4.map(([a, b]) => [u.x + a, u.y + b]).find(([a, b]) => this.canWalk(e, a, b) && !this.at(a, b));
            if (p && man(e, u) > 1 && !big(e.type)) this.go(e, ...p, 1);
            this.hurt(e, u.atk * 1.5, u, 'big', 'Slam');
          }),
        );
        return go(1, f.map(P));
      }
      if (u.type === 'archer') {
        const f = foes.slice().sort((a, b) => man(a, u) - man(b, u)).slice(0, 8);
        if (f.length < 3 && !f.some((e) => big(e.type))) return;
        const n = Math.max(5, f.length),
          h = Array.from({ length: n }, (_, i) => f[i % f.length]);
        h.forEach((e, i) => this.pend(0.65 + i * 0.07, () => !e.gone && this.hurt(e, u.atk * 1.7, u, 'big', 'Rain')));
        return go(1.2, h.map(P));
      }
      if (u.type === 'lamp') {
        const c = near(6)
          .map((e) => [e, near(2, e).length + (big(e.type) ? 2 : 0)])
          .sort((a, b) => b[1] - a[1])[0];
        if (!c || c[1] < 2) return;
        const { x, y } = c[0];
        this.pend(0.7, () => {
          this.flares.push({ x, y, r: 3, until: this.t + 6 });
          this.foesAll()
            .filter((e) => man(e, { x, y }) <= 2)
            .forEach((e) => {
              this.hurt(e, u.atk * 2.2, u, 'big', 'Sun');
              this.burnIt(e, 3);
            });
          this.e('sun', { x, y });
        });
        return go(1.3, [{ x, y }]);
      }
      if (u.type === 'mender') {
        const hurt = pals.reduce((a, p) => a + p.max - p.hp, 0),
          fallen = this.u.find((p) => !p.team && p.out);
        if (hurt < 110 && !fallen) return;
        this.pend(0.6, () => {
          this.heroes().forEach((p) => {
            const v = Math.round(Math.min(p.max - p.hp, p.max * 0.5));
            p.hp += v;
            this.st.heal += v;
            if (v) this.e('heal', { id: p.id, x: p.x, y: p.y, v });
          });
          if (fallen && fallen.out) this.up(fallen, 0.5);
        });
        return go(1.2, pals.map(P));
      }
      if (u.type === 'dancer') {
        const f = near(5).sort((a, b) => man(a, u) - man(b, u)).slice(0, 6);
        if (f.length < 2 && !f.some((e) => big(e.type))) return;
        const h = Array.from({ length: Math.max(4, f.length) }, (_, i) => f[i % f.length]),
          hits = [P(u), ...h.map(P)];
        h.forEach((e, i) => this.pend(0.3 + i * 0.16, () => !e.gone && this.hurt(e, u.atk * 1.7, u, 'big', 'Bonk')));
        return go(0.5 + h.length * 0.16, hits);
      }
      if (u.type === 'bell') {
        const f = near(4);
        if (f.length < 3 && !f.some((e) => big(e.type))) return;
        this.pend(0.45, () =>
          f.forEach((e) => {
            if (e.gone) return;
            this.stunIt(e, 2.5);
            this.hurt(e, u.atk * 1.5, u, 'big', 'Toll');
          }),
        );
        return go(1.1, f.map(P));
      }
    }
    fight(u) {
      const T0 = this.t,
        foes = this.noticed().filter((e) => !e.under),
        pals = this.heroes(),
        ready = (k, s) => u.sk[k] && !(u.cool[k] > T0) && ((u.cool[k] = T0 + s), 1),
        pace = pals.some((q) => q !== u && q.sk.march && man(q, u) <= 2 + (q.sk.echo ? 1 : 0)) ? 0.8 : 1,
        B = this.bearer || u,
        hold = this.orders.fight === 'hold';
      if (u.out) {
        u.next = T0 + 0.3;
        return;
      }
      this.charge(u, 0.2);
      if (u.rage >= 100 && this.bigMove(u, foes, pals)) return;
      if (u.sk.toll) {
        const R = 2 + (u.sk.echo ? 1 : 0),
          f = foes.filter((e) => man(e, u) <= R);
        if (f.length >= 2 && ready('toll', 7)) {
          const k = (1 + (u.m.ring || 0)) * (u.pa === 'a' ? 2 : 1);
          f.forEach((e) => this.stunIt(e, 1.6 * k));
          this.e('ring', { id: u.id, x: u.x, y: u.y, r: R });
          u.next = T0 + 0.7;
          return;
        }
      }
      if (u.type === 'mender') {
        if (u.sk.ward) {
          const ws = pals.filter((p) => man(p, u) <= 4 && p.shield <= 0 && foes.some((f) => man(f, p) <= 3));
          const w = ws.sort((a, b) => a.hp / a.max - b.hp / b.max)[0];
          if (w && ready('ward', 6)) {
            (u.pa === 'b' ? ws : [w]).forEach((p) => {
              p.shield = 30;
              this.e('ward', { id: p.id, x: p.x, y: p.y });
            });
            u.next = T0 + 0.6;
            return;
          }
        }
        const p = pals.filter((p) => p.hp < p.max * 0.85).sort((a, b) => a.hp / a.max - b.hp / b.max)[0];
        if (p) {
          if (man(p, u) <= u.range) return this.heal(u, p);
          if (this.step(u, [p], true)) return;
        }
      }
      const near = foes.filter((e) => this.reach(u, e));
      let e;
      if (u.type === 'lamp' && near.length)
        e = near.map((f) => [f, foes.filter((q) => man(q, f) <= 1).length * 2 + (big(f.type) ? 1 : 0)]).sort((a, b) => b[1] - a[1] || a[0].id - b[0].id)[0][0];
      else if (near.length) e = near.sort((a, b) => (u.range > 1 ? (b.fly || 0) - (a.fly || 0) : 0) || a.hp - b.hp || a.id - b.id)[0];
      if (u.sk.step && !(hold && u.type !== 'dancer')) {
        const f = foes.filter((q) => man(q, u) <= 4 && !q.fly).sort((a, b) => a.hp - b.hp || a.id - b.id)[0];
        if (f) {
          const x = f.x - f.face[0],
            y = f.y - f.face[1];
          if (this.inn(x, y) && this.canWalk(u, x, y) && !this.at(x, y) && this.known[this.K(x, y)] && ready('step', u.pa === 'a' ? 2 : 4)) {
            this.e('step', { id: u.id, x0: u.x, y0: u.y, x, y });
            this.go(u, x, y, 1);
            this.dirTo(u, f);
            return;
          }
        }
      }
      if (e) {
        this.dirTo(u, e);
        u.n++;
        u.next = T0 + u.cd * pace;
        if (u.type === 'lamp') {
          this.e('shot', { a: u.id, x: e.x, y: e.y, c: 'fire' });
          if (ready('flare', 8)) {
            this.flares.push({ x: e.x, y: e.y, r: 2.4, until: T0 + 4.5 });
            this.e('flare', { x: e.x, y: e.y });
          }
          const x = e.x,
            y = e.y,
            wide = u.pa === 'a' ? 1.5 : 1;
          this.pend(0.5, () => {
            if (!e.gone) this.strike(u, e);
            if (u.sk.blast)
              this.foesAll()
                .filter((q) => q !== e && Math.abs(q.x - x) + Math.abs(q.y - y) <= wide)
                .forEach((q) => this.strike(u, q, 0.65));
            if (u.pa === 'a') this.fires.push({ x, y, until: this.t + 3 });
            this.e('boom', { x, y });
          });
          return;
        }
        if (u.range > 1) {
          const c = u.type === 'mender' ? 'spark' : 'arrow',
            hit = (d) =>
              this.pend(d, () => {
                if (e.gone) return;
                this.strike(u, e);
                if (u.sk.pin && u.n % 3 === 0) e.slow = this.t + 3.2;
              });
          this.e('shot', { a: u.id, x: e.x, y: e.y, c });
          hit(0.4);
          if (u.sk.twin && u.n % 4 === 0) {
            this.pend(0.12, () => this.e('shot', { a: u.id, x: e.x, y: e.y, c, late: 1 }));
            hit(0.52);
          }
          return;
        }
        this.e('swing', { a: u.id, x: e.x, y: e.y });
        this.pend(0.16, () => {
          if (e.gone || u.out) return;
          this.strike(u, e);
          const shove = u.sk.shove && !(u.cool.shove > this.t),
            push = u.type === 'warden' && u.pa === 'b';
          if (!e.gone && (shove || push) && !big(e.type)) {
            if (shove) u.cool.shove = this.t + 5;
            const x = e.x + u.face[0],
              y = e.y + u.face[1];
            this.stunIt(e, shove ? 1 : 0.4);
            if (this.inn(x, y) && this.canWalk(e, x, y) && !this.at(x, y)) this.go(e, x, y, 1);
          }
        });
        return;
      }
      // nobody in reach: close in, but in Hold together the back line stays near the lantern
      const pool = foes.filter((f) => !hold || man(f, B) <= (u.range > 1 ? 6 : 5) || f.shotT > T0 - 2);
      const t = pool.sort((a, b) => man(a, u) - man(b, u) || a.id - b.id)[0];
      if (t) {
        if (hold && u.range > 1 && man(u, B) >= 3 && man(t, B) > 2) {
          if (this.step(u, [B], true)) return;
        } else if (this.step(u, [t], true)) return;
        // something is hitting them from where they have not been: go and look
        else if (t.shotT > T0 - 3 && this.step(u, [t], false)) return;
      } else if (man(u, B) > 2 && this.step(u, [B], true)) return;
      u.next = T0 + 0.25;
    }
    wake(m) {
      if (m.awake || m.gone) return;
      m.awake = true;
      m.next = Math.max(m.next, this.t + 0.4);
      this.e('wake', { id: m.id, x: m.x, y: m.y });
      if (MON[m.type].dig) m.under = true;
      // the rest of its group, and anything close by, wakes too
      this.u.forEach((q) => {
        if (q.team && !q.awake && !q.gone && !q.hidden && ((q.group === m.group && man(q, m) <= 8) || (man(q, m) <= 5 && this.los(q, m)))) {
          q.awake = true;
          q.next = Math.max(q.next, this.t + 0.4 + this.r() * 0.6);
          if (MON[q.type].dig) q.under = true;
        }
      });
    }
    // monsters know the tower; they only wake when the party comes close or into the light
    tickMon(u) {
      const T0 = this.t;
      if (u.nest && !u.awake && !(u.cool.egg > T0)) {
        // the nest keeps hatching Biters that go looking for the party
        u.cool.egg = T0 + 9;
        if (this.foesAll().filter((q) => q.egg).length < 6) {
          const o = D4.map(([a, b]) => [u.x + a, u.y + b]).filter(([a, b]) => this.canWalk(u, a, b) && !this.at(a, b));
          if (o.length) {
            const [x, y] = o[Math.floor(this.r() * o.length)];
            const b = this.mon('biter', x, y, 900);
            b.awake = true;
            b.egg = 1;
            b.born = T0;
            b.next = T0 + 1;
          }
        }
      }
      if (!u.awake) {
        if (u.hidden) {
          u.next = T0 + 0.5;
          return;
        }
        const hs = this.heroes();
        if (this.vis[this.K(u.x, u.y)] && !u.spotted && this.seen(u)) {
          u.spotted = true;
          this.fresh = true;
        }
        if (hs.some((h) => man(h, u) <= 4 && this.los(h, u)) || (this.vis[this.K(u.x, u.y)] && this.lit(u) && hs.some((h) => man(h, u) <= 6))) this.wake(u);
        u.next = T0 + 0.3;
        return;
      }
      const hs = this.heroes();
      if (!hs.length) return;
      const M = MON[u.type];
      if (u.under) {
        // digging: comes up next to the back of the line
        const back = hs.slice().sort((a, b) => b.slot - a.slot)[0];
        if (man(u, back) <= 1) {
          u.under = false;
          u.mark = T0 + 1.5;
          this.e('surface', { id: u.id, x: u.x, y: u.y });
          u.next = T0 + 0.5;
          return;
        }
        const d = this.field([back], u, u, false);
        let best = null,
          bd = d[this.K(u.x, u.y)];
        for (const [dx, dy] of D4) {
          const x = u.x + dx,
            y = u.y + dy;
          if (!this.inn(x, y) || !this.canWalk(u, x, y) || this.tl(x, y) === T.WATER) continue;
          if (d[this.K(x, y)] < bd) {
            bd = d[this.K(x, y)];
            best = [x, y];
          }
        }
        if (best) {
          u.from = { x: u.x, y: u.y, t: T0, d: 0.35 };
          u.x = best[0];
          u.y = best[1];
          u.next = T0 + 0.35;
        } else {
          u.under = false;
          u.next = T0 + 0.4;
        }
        return;
      }
      if (u.type === 'queen' && !(u.cool.egg > T0)) {
        u.cool.egg = T0 + 7;
        if (this.foesAll().length < 16) {
          const o = D4.map(([a, b]) => [u.x + a, u.y + b])
            .filter(([a, b]) => this.canWalk(u, a, b) && !this.at(a, b))
            .slice(0, 2);
          o.forEach(([x, y]) => {
            const b = this.mon('biter', x, y, u.group);
            b.awake = true;
            b.egg = 1;
            b.next = T0 + 0.8;
            b.born = T0;
          });
          if (o.length) {
            this.e('hatch', { id: u.id, x: u.x, y: u.y });
            u.next = T0 + 1;
            return;
          }
        }
      }
      if (u.type === 'keeper') {
        if (!(u.cool.snuff > T0)) {
          u.cool.snuff = T0 + (u.hp < u.max / 2 ? 7 : 9.5);
          this.dim = 1.6;
          this.flares = [];
          this.burnOil(5);
          this.e('snuff', { id: u.id, x: u.x, y: u.y });
          this.pend(4, () => (this.dim = 0));
          u.next = T0 + 1.1;
          return;
        }
        if (!(u.cool.call > T0)) {
          u.cool.call = T0 + 13;
          if (this.foesAll().length < 10) {
            const spots = [];
            for (let y = u.y - 5; y <= u.y + 5; y++)
              for (let x = u.x - 5; x <= u.x + 5; x++)
                if (this.inn(x, y) && this.canWalk(u, x, y) && !this.at(x, y) && man({ x, y }, u) >= 3 && !this.lit({ x, y })) spots.push([x, y]);
            for (let i = 0; i < 2 && spots.length; i++) {
              const [x, y] = spots.splice(Math.floor(this.r() * spots.length), 1)[0];
              const b = this.mon('moth', x, y, u.group);
              b.awake = true;
              b.born = T0;
              b.next = T0 + 0.8;
            }
            this.e('call', { id: u.id, x: u.x, y: u.y });
          }
        }
      }
      const rank = (e) => man(u, e) + (e.m.hide ? 4 : 0) - (e.sk.taunt && man(u, e) <= 3 ? 9 : 0);
      let tgt;
      if (u.type === 'moth' && this.bearer && !this.bearer.out) tgt = this.bearer;
      else if (M.sly) tgt = hs.slice().sort((a, b) => a.max + (a.m.hide ? 60 : 0) - b.max - (b.m.hide ? 60 : 0) || a.id - b.id)[0];
      else tgt = hs.slice().sort((a, b) => rank(a) - rank(b) || a.id - b.id)[0];
      const taunter = hs.find((e) => e.sk.taunt && man(u, e) <= 3);
      if (taunter && !M.big) tgt = taunter;
      const inReach = (e) => (u.range > 1 ? man(u, e) <= u.range && this.los(u, e) : man(u, e) <= 1);
      let e = inReach(tgt) ? tgt : hs.filter(inReach).sort((a, b) => rank(a) - rank(b) || a.id - b.id)[0];
      if (u.type === 'moth' && e !== tgt && tgt === this.bearer) e = inReach(tgt) ? tgt : null;
      const how = u.hp < u.max / 2 && u.type === 'keeper' ? 0.8 : 1;
      if (e) {
        this.dirTo(u, e);
        u.next = T0 + u.cd * how;
        if (u.range > 1) {
          this.e('shot', { a: u.id, x: e.x, y: e.y, c: 'spit' });
          this.pend(0.5, () => !e.out && !u.gone && this.strike(u, e));
        } else {
          this.e('swing', { a: u.id, x: e.x, y: e.y });
          this.pend(0.2, () => {
            if (e.out || u.gone || u.stun > this.t) return;
            this.strike(u, e);
            if (u.type === 'moth' && e === this.bearer) {
              this.burnOil(4);
              this.st.moths += 4;
              this.e('sip', { id: u.id, x: e.x, y: e.y });
            }
          });
        }
        return;
      }
      if (!this.step(u, [tgt], false)) u.next = T0 + 0.3;
    }

    /* ---------- the clock ---------- */
    tick() {
      if (this.done) return;
      this.t += DT;
      const T0 = this.t;
      this.flares = this.flares.filter((f) => f.until > T0);
      this.fires = this.fires.filter((f) => f.until > T0);
      this.burnOil(0.07 * DT);
      this.see();
      if (this.p.length) {
        const go = this.p.filter((x) => x.t <= T0);
        this.p = this.p.filter((x) => x.t > T0);
        go.forEach((x) => x.f());
      }
      // fight or walk
      const nf = this.noticed();
      // a fight that goes nowhere: they can't reach what is hitting them, so they move on
      if (nf.length && this.mode === 'fight' && T0 - Math.max(this.lastHit || 0, this.fightT || 0) > 12) {
        this.giveUp = T0 + 6;
        this.st.gaveUp = (this.st.gaveUp || 0) + 1;
        const s = this.heroes().find((h) => h.type === 'archer') || this.heroes()[0];
        if (s) this.say(s, 'move-on');
        nf.length = 0;
      }
      if (nf.length) {
        this.calm = T0;
        if (this.mode !== 'fight') {
          this.mode = 'fight';
          this.fightT = T0;
          this.restT = 0;
          this.e('fight', {});
          const s = this.heroes().find((h) => h.type === 'warden') || this.heroes()[0];
          if (s && !this.fightSaid) this.say(s, 'fight', { mon: nf[0].type });
          this.fightSaid = 1;
        }
      } else if (this.mode === 'fight' && T0 - this.calm > 1.2) {
        this.mode = 'walk';
        this.fightSaid = 0;
        const L = this.leader();
        this.trail = L ? [{ x: L.x, y: L.y }] : [];
        this.fresh = true;
        this.e('calm', {});
      }
      this.st.time = this.st.time || { fight: 0, walk: 0, wait: 0, rest: 0 };
      this.st.time[this.mode === 'fight' ? 'fight' : this.restT ? 'rest' : this.waiting ? 'wait' : 'walk'] += DT;
      for (const u of this.u) {
        if (u.gone) continue;
        if (!u.team && u.m.regen && !u.out && u.hp < u.max) u.hp = Math.min(u.max, u.hp + u.m.regen * DT);
        if (u.team && !u.fly && !u.under && this.fires.some((f) => f.x === u.x && f.y === u.y)) this.burnIt(u, 1);
        if (u.burn > T0) {
          if (T0 >= u.bt) {
            u.bt = T0 + 0.5;
            this.hurt(u, 5 + this.f * 0.6, null, 'Fire');
            if (u.gone) continue;
          }
        } else u.bt = 0;
        if (u.stun > T0 || u.next > T0) continue;
        if (u.team) this.tickMon(u);
        else if (this.mode === 'fight') this.fight(u);
        else this.walk(u);
        if (this.done) return;
      }
      this.pickBearer();
      if (!this.heroes().length) this.end('lost', 'tired');
      else if (T0 > TIME_UP) this.end('lost', 'time');
    }
    end(how, why) {
      if (this.done) return;
      this.done = how;
      this.why = why || how;
      this.e('end', { how, why: this.why });
    }
    run(max = 1e6) {
      for (let i = 0; i < max && !this.done; i++) this.tick();
      return this;
    }
    // a short fingerprint of the whole run, to prove that it repeats exactly
    sig() {
      let h = 0;
      for (const e of this.ev) h = mix(h, Math.round(e.t * 10), e.k.length, e.x || 0, e.y || 0, e.v || 0, e.id || 0);
      return [this.done, this.t.toFixed(1), Math.round(this.oil), this.gold, h].join(':');
    }
  }
  Object.assign(LS, { Run, DT, man, lootRoll, TIME_UP });
  if (typeof module !== 'undefined') module.exports = LS;
})(typeof window !== 'undefined' ? window : globalThis);
