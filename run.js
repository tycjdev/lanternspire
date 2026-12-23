/* Lanternspire: one run is one floor, played out with no input. The party explores what its lantern has shown it, fights,
   opens chests and looks for the way up. No drawing in here: the page watches a Run, and checks.js plays thousands.
   Everybody moves freely (px, py), at any angle and speed. x and y are only the tile they happen to be standing on. */
(function (root) {
  const LS = root.LS || (require('./data.js'), require('fs').existsSync(__dirname + '/scales.js') && require('./scales.js'), require('./data.js'));
  const { rng, mix, GEAR, MON, HIT, FLOORS, T, D4, BIG, HEROES } = LS;
  const DT = 0.1,
    TIME_UP = 900,
    { hypot, max, min, abs, floor, round, sign } = Math;
  const D8 = [...D4, [1, 1], [-1, 1], [-1, -1], [1, -1]];
  const X = (a) => (a.px === undefined ? a.x : a.px),
    Y = (a) => (a.py === undefined ? a.y : a.py);
  const hyp = (a, b) => hypot(X(a) - X(b), Y(a) - Y(b));
  // how far apart two things are, counted so that touching is 1
  const man = (a, b) => max(0, hyp(a, b) - 0.35);
  const big = (t) => !!(MON[t] && MON[t].big);
  // where each hero likes to walk, behind and beside the leader: [back, side]
  const SPOT = { warden: [0, 0], dancer: [-0.7, -1.7], bell: [1, 1.1], archer: [1.3, -0.8], mender: [2.2, 0.5], lamp: [2.6, -0.9] };
  const PACE = 0.27;

  // gold grows with the floors, but slower and slower
  LS.purse = (f) => (f <= 25 ? f : 25 + (f - 25) * 0.45);
  function lootRoll(r, f, rich, coin, dark) {
    if (f > 10) {
      const gold = round((5 + LS.purse(f) * 0.8) * (rich ? 2.2 : 1) * (1 + coin) * (dark ? 1.3 : 1));
      if (r() > (rich ? 1 : 0.5)) return { gold, item: null };
      const q = r();
      return { gold, item: q < 0.14 ? { gem: round(8 + LS.purse(f) * 2) } : q < 0.34 ? { ember: round((3 + f * 0.09) * (rich ? 2 : 1)) } : { gear: LS.rollGear(r, f, rich) } };
    }
    const gold = round((4 + f * 1.1) * (rich ? 2.2 : 1) * (1 + coin) * (dark ? 1.3 : 1));
    let item = null;
    if (r() < (rich ? 1 : 0.45)) {
      const tier = min(3, 1 + (f >= 4 ? 1 : 0) + (f >= 8 ? 1 : 0) + (rich && f > 1 && r() < 0.4 ? 1 : 0));
      if (r() < 0.35) item = { gem: round(8 + f * 3) };
      else {
        const all = Object.keys(GEAR).filter((k) => GEAR[k][5] === tier);
        item = { gear: all[floor(r() * all.length)] };
      }
    }
    return { gold, item };
  }

  class Run {
    /* camp: { lvl, heroes:[{job,on,path,gear}], orders:{mood,fight}, pocket, bless:[keys], policy:'ask'|'up'|'clear' }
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
      this.orders = { mood: 'brave', fight: 'hold', ...camp.orders };
      this.policy = camp.policy || 'ask';
      this.bless = {};
      (camp.bless || []).forEach((k) => (this.bless[k] = 1));
      this.known = new Uint8Array(this.W * this.H);
      this.vis = new Uint8Array(this.W * this.H);
      this.grew = 0;
      this.pocket = camp.pocket || null;
      this.bread = this.pocket === 'bread' ? 2 : 0;
      this.used = 0;
      this.gold = 0;
      this.found = [];
      this.bank = null;
      this.phase = 'search'; // then 'ask', then 'up' or 'clear'
      this.hasKey = false;
      this.doorOpen = !fl.doors.length;
      this.sealed = !!this.F.boss;
      this.chests = fl.chests.map((c, i) => ({ ...c, i, open: false, seen: false, skip: 0 }));
      this.traps = fl.traps.map((p) => ({ ...p, seen: false, fired: false }));
      this.key = fl.key ? { ...fl.key, seen: false, taken: false } : null;
      this.flares = [];
      this.fires = [];
      this.dim = 0;
      this.cache = new Map();
      this.goal = null;
      this.mode = 'walk';
      this.calm = 0;
      this.fresh = true;
      this.head = [0, -1];
      this.lastBig = -9;
      this.st = { took: {}, down: [], firstDown: null, traps: 0, chests: 0, big: 0, back: 0, kills: {}, dmg: {}, moths: 0, xp: 0, mons: 0, rests: 0, heal: 0, mix: {}, time: { fight: 0, walk: 0, rest: 0 } };
      this.lvl = camp.lvl || 1;
      this.u = [];
      // everything that skills, gear, blessings and floors can turn up or down
      Object.assign(this, { far: 0, healK: 1, partyOut: 1, partyIn: 1, monOut: 1, goldK: 1, bonus: 0, flareK: 1, burnK: 1, unDark: 0, ccMax: 99, monCd: 1, cold: 0, hushMon: 0, loudT: -9, crumbs: 0, fightN: 0, fightT: 0, freeze: 0, rulesT: 0, rulesOn: {}, noBig: 0, dance: 0, bigUp: 0, jogT: 0, angry: 0, hypeAll: 0, mhp: (LS.SCALE[fl.f] || [1])[0] });
      // what losing here has taught them
      const k = (camp.learned || 0) * 0.03;
      this.partyOut += k;
      this.partyIn -= k;
      this.pfx = (camp.bless || []).filter((k) => LS.FX[k]).map((k) => ({ k, f: LS.FX[k], p: 1 }));
      this.rules = (this.F.rules || []).map((k) => ({ k, f: LS.RULE[k] || {}, n: 6 }));
      this.slip = this.rules.some((q) => q.k === 'slip');
      this.posts = this.rules.some((q) => q.k === 'lamps') ? fl.rooms.map((R) => ({ x: R.cx + 2, y: R.cy + 2 })) : [];
      this.prize = camp.prize || null;
      camp.heroes.forEach((h, i) => {
        const s = SPOT[h.job];
        this.u.push(this.hero(h, fl.start.x + s[1], fl.start.y + s[0], i));
      });
      this.bearer = this.u[0];
      fl.mons.forEach((m) => {
        const u = this.mon(m.type, m.x, m.y, m.group);
        if (m.type === 'queen') u.nest = true;
        if (m.type === this.F.boss) u.main = 1;
        if (m.named) this.christen(u, this.F.named);
      });
      this.chests.forEach((c) => {
        if (!c.mimic) return;
        const m = this.mon('lidjaw', c.x, c.y, 500 + c.i);
        m.hidden = true;
        c.mon = m.id;
      });
      this.ground = 0;
      for (const c of this.tile) if (c !== T.WALL) this.ground++;
      this.pickBearer();
      this.u.forEach((u) => (u.team ? this.on('born', u) : this.on('init', u)));
      this.pfx.forEach((q) => q.f.start && q.f.start(this, this.u[0], q));
      if (this.pocket === 'flare') {
        const s = fl.stairs;
        for (let y = s.y - 5; y <= s.y + 5; y++) for (let x = s.x - 5; x <= s.x + 5; x++) if (this.inn(x, y)) this.known[this.K(x, y)] = 1;
        this.used = 1;
        this.hintStairs = 1;
      }
      this.see();
    }
    unit(o) {
      return Object.assign({ id: ++this.id, face: [0, -1], next: this.r() * 0.3, n: 0, cool: {}, slow: 0, stun: 0, burn: 0, bt: 0, shield: 0, wet: 0, chill: 0, ice: 0, dazz: 0, steam: 0, vx: 0, vy: 0, wp: null, out: false, gone: false, px: o.x, py: o.y, ox: o.x, oy: o.y }, o, { x: round(o.x), y: round(o.y) });
    }
    hero(h, x, y, i) {
      const j = HEROES[h.job],
        m = {},
        b = this.bless;
      Object.values(h.gear || {}).forEach((k) => k && Object.entries(GEAR[k][4]).forEach(([a, v]) => (m[a] = (m[a] || 0) + v)));
      const lv = 1 + (this.lvl - 1) * LS.GROW,
        hp = round((j.hp * lv + (m.hp || 0)) * (b.warm ? 1.06 : 1) * (h.job === 'warden' && h.path === 'b' && this.lvl >= 10 ? 1.3 : 1)),
        sk = {};
      (h.on || []).forEach((k) => (sk[k] = 1));
      const pa = this.lvl >= 10 ? h.path || null : null,
        fx = [];
      // what this hero can do besides the basics: skills, the mastery, and what they wear
      const at = Object.fromEntries(LS.skillList(h.job, pa));
      Object.keys(sk).forEach((k) => LS.FX[k] && fx.push({ k, f: LS.FX[k], sk: 1, p: min(1, 0.6 + 0.04 * (this.lvl - (at[k] || 1))) }));
      if (pa && this.lvl >= LS.MASTER_AT) fx.push({ k: `${h.job}.${pa}4`, f: LS.FX[`${h.job}.${pa}4`] || {}, sk: 1, p: 1 });
      let set = 0;
      Object.values(h.gear || {}).forEach((k) => {
        const g = k && GEAR[k];
        if (!g) return;
        if (g[7] && LS.FX[g[7]]) fx.push({ k: g[7], f: LS.FX[g[7]], p: 1 });
        if (g[6] === 2) set++;
      });
      for (const n of [2, 3]) if (set >= n) fx.push({ k: h.job + '.set' + n, f: LS.FX[h.job + '.set' + n], p: 1 });
      if (pa === 'b' && h.job === 'bell') (sk.march = 1), (this.partyOut *= 1.14);
      return this.unit({
        team: 0,
        revs: 1,
        type: h.job,
        name: j.name,
        x,
        y,
        fx,
        rk: 1,
        slot: i,
        m,
        sk,
        pa,
        hp,
        max: hp,
        atk: (j.atk * lv + (m.atk || 0)) * (pa === 'b' && h.job === 'warden' ? 1.6 : pa === 'a' && h.job === 'lamp' ? 1.15 : 1) * (b.elbows ? 1.05 : 1),
        rage: 30,
        cd: j.cd * (1 - (m.fast || 0)) * (pa === 'b' && h.job === 'archer' ? 0.74 : 1),
        mv: j.mv * 0.72,
        range: max(1, j.range + (m.range || 0) + (sk.eye ? 1 : 0) + (pa === 'a' && h.job === 'archer' ? 2 : 0)),
      });
    }
    /* ---------- hooks: see power.js ---------- */
    on(h, u, ...a) {
      const l = u.fx;
      if (l) for (let i = 0; i < l.length; i++) l[i].f[h] && !(l[i].sk && u.mute > this.t) && l[i].f[h](this, u, l[i], ...a);
      if (!u.team) for (let i = 0; i < this.pfx.length; i++) this.pfx[i].f[h] && this.pfx[i].f[h](this, u, this.pfx[i], ...a);
    }
    some(h, u, ...a) {
      const l = u.fx || [];
      for (let i = 0; i < l.length; i++) if (l[i].f[h] && !(l[i].sk && u.mute > this.t) && l[i].f[h](this, u, l[i], ...a)) return true;
      if (!u.team) for (const q of this.pfx) if (q.f[h] && q.f[h](this, u, q, ...a)) return true;
      return false;
    }
    prod(h, u, ...a) {
      let v = 1;
      const l = u.fx || [];
      for (let i = 0; i < l.length; i++) if (l[i].f[h]) v *= l[i].f[h](this, u, l[i], ...a) || 1;
      return v;
    }
    each(h, ...a) {
      for (const u of this.u) if (!u.team && !u.out) this.on(h, u, ...a);
    }
    tell(u, name) {
      this.e('tell', { id: u.id, x: u.px, y: u.py, name });
    }
    // a boss says what it is about to do
    show(u, name) {
      this.e('move', { id: u.id, x: u.px, y: u.py, name });
    }
    christen(u, n) {
      u.named = n.name;
      u.name = n.name;
      u.trait = n.trait;
      u.hp = u.max = round(u.max * 2.1);
      u.atk *= 1.15;
      u.big1 = 1.3;
      u.fx = [...(u.fx || []), { k: n.trait, f: LS.MOB[n.trait === 'Sticky' ? 'Sticky2' : n.trait], p: 1 }];
    }
    spawn(type, x, y, group, o = {}) {
      if (this.u.length > 90) return null;
      for (let i = 0; i < 10; i++) {
        const a = this.r() * 6.28,
          X0 = x + (i ? Math.cos(a) * (0.4 + i * 0.2) : 0),
          Y0 = y + (i ? Math.sin(a) * (0.4 + i * 0.2) : 0);
        if (!MON[type].fly && !this.free(X0, Y0, 0.35)) continue;
        const b = this.mon(type, X0, Y0, group);
        Object.assign(b, { awake: true, born: this.t, next: this.t + 0.8 }, o);
        return b;
      }
      return null;
    }
    behind(u, e) {
      const dx = e.px - u.px,
        dy = e.py - u.py;
      return (dx * e.face[0] + dy * e.face[1]) / (hypot(dx, dy) || 1) > 0.3;
    }
    // health back, as a part of the whole. quiet: no number on screen
    fix(p, part, quiet) {
      if (p.out || p.gone || !(part > 0) || p.noheal > this.t) return;
      const v = min(p.max - p.hp, part * p.max * (p.team ? 1 : this.healK));
      if (v <= 0) return;
      p.hp += v;
      if (!p.team) this.st.heal += v;
      if (!quiet && v >= 1) this.e('heal', { id: p.id, x: p.px, y: p.py, v: round(v) });
    }
    // Lukrecia's light jumps to the closest monster
    glow(u, k) {
      const e = this.foesAll().filter((m) => m.awake && !m.hidden && !m.under && !m.veil && man(m, u) < 7).sort((a, b) => hyp(a, u) - hyp(b, u))[0];
      if (!e) return;
      if (u.stand && this.heroes().reduce((a, h) => a + h.hp / h.max, 0) < 3) k *= 3;
      this.e('shot', { a: u.id, x: e.px, y: e.py, c: 'spark', to: e.id });
      this.pend(0.3, () => {
        if (e.gone) return;
        if (u.bright) e.weakT = this.t + 3;
        this.hurt(e, u.atk * k, u, null, 'Light');
      });
    }
    // things that go wrong for a hero: stun, slow, mute, blind, sleep, sad, ice, grab, push
    iscc(h, k) {
      if (this.some('cc', h, k)) return true;
      return this.u.some((p) => !p.team && !p.out && p !== h && p.fx.some((q) => q.f.palcc && q.f.palcc(this, p, q, h, k)));
    }
    cc(h, k, d) {
      if (h.team || h.out || this.iscc(h, k)) return;
      d = min(d, this.ccMax);
      const t = this.t + d,
        F = { stun: 'stun', slow: 'slow', mute: 'mute', blind: 'blind', sleep: 'stun', sad: 'sad', ice: 'ice' }[k];
      if (k === 'sleep') h.zzz = t;
      const was = h[F] > this.t;
      h[F] = max(h[F] || 0, t);
      if (!was && k !== 'slow' && k !== 'stun') this.tell(h, { mute: 'Shhh!', blind: 'Can’t see!', sleep: 'Zzz', sad: 'So sad', ice: 'Frozen!' }[k]);
    }
    // somebody holds a hero. Friends standing close get them out sooner
    grab(m, h, d, how) {
      if (h.grab || h.out || this.iscc(h, 'grab')) return;
      h.grab = { by: m, left: min(d, this.ccMax), how: how || 'held' };
      h.wp = null;
      this.tell(h, { lift: 'Up, up, up!', shut: 'Shut in!', chair: 'Can’t get up!' }[how] || 'Stuck!');
    }
    steal(h, m, d) {
      const l = Object.keys(h.sk);
      if (!l.length || this.iscc(h, 'mute')) return;
      const k = l[floor(this.r() * l.length)];
      delete h.sk[k];
      const f = h.fx.filter((q) => q.k === k);
      h.fx = h.fx.filter((q) => q.k !== k);
      (this.eaten = this.eaten || []).push({ h, k, f, m, t: this.t + d });
      this.tell(h, (LS.SKILLS[k] || [k])[0] + ' is gone!');
    }
    giveBack(m, all) {
      let one = 0;
      this.eaten = (this.eaten || []).filter((q) => {
        if (!((m && q.m === m && (all || !one++)) || q.t <= this.t)) return true;
        q.h.sk[q.k] = 1;
        q.h.fx.push(...q.f);
        this.tell(q.h, 'Got it back!');
        return false;
      });
    }
    // something that hurts everybody in a circle, by a part of their health
    area(x, y, r, part, src) {
      for (const u of this.u) {
        if (u.out || u.gone || u.hidden || u.under || u.veil || hypot(u.px - x, u.py - y) > r) continue;
        if (u.team && !u.awake) continue;
        this.hurt(u, u.max * part * (u.team ? (big(u.type) ? 0.15 : 1.4) : 1), null, src);
      }
    }
    // a line across the field, past the party. First a warning, then whatever comes
    lane(w, d, part, src) {
      const L = this.bearer;
      if (!L) return;
      const hor = this.r() < 0.5,
        c = (hor ? L.py : L.px) + (this.r() - 0.5) * 3,
        m = hor ? L.px : L.py;
      this.e('lane', { hor: hor ? 1 : 0, c, m, w, d, big: w > 2 ? 1 : 0 });
      this.pend(d, () => {
        for (const u of this.u) {
          if (u.out || u.gone || u.hidden || u.under || u.veil || (u.team && !u.awake)) continue;
          if (abs((hor ? u.py : u.px) - c) > w / 2 || abs((hor ? u.px : u.py) - m) > 13) continue;
          this.hurt(u, u.max * part * (u.team ? (big(u.type) ? 0.15 : 1.4) : 1), null, src);
          if (!u.team) this.cc(u, 'stun', 0.5);
        }
      });
    }
    mon(type, x, y, group) {
      const M = MON[type],
        S = LS.SCALE[this.f] || [1, 1],
        hp = round(M.hp * S[0]);
      const u = this.unit({ team: 1, type, art: M.art, name: M.name, x, y, hp, max: hp, atk: M.atk * S[1], cd: M.cd, mv: M.mv, range: M.range, fly: M.fly, dig: M.dig, group, awake: false, home: { x, y } });
      if (LS.MOB[type]) u.fx = [{ k: type, f: LS.MOB[type], p: 1 }];
      if (type === 'spitter' || type === 'moth') u.cool.x = 0;
      const a = this.r() * 6.28;
      u.face = [Math.sin(a), Math.cos(a)];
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
    canWalk(x, y) {
      const c = this.tl(x, y);
      return c !== T.WALL && (c !== T.DOOR || this.doorOpen);
    }
    // is there room for somebody to stand exactly here
    free(x, y, w = 0.27) {
      return this.canWalk(round(x - w), round(y - w)) && this.canWalk(round(x + w), round(y - w)) && this.canWalk(round(x - w), round(y + w)) && this.canWalk(round(x + w), round(y + w));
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
    // what is still out there, for the counter on screen
    left() {
      let k = 0;
      for (let i = 0; i < this.tile.length; i++) if (this.known[i] && this.tile[i] !== T.WALL) k++;
      return { mons: this.u.filter((u) => u.team && !u.gone && !u.hidden && !u.egg).length, all: this.fl.mons.length, chests: this.chests.filter((c) => !c.open).length, allChests: this.chests.length, seen: min(100, round((k / this.ground) * 100)) };
    }

    /* ---------- light and sight ---------- */
    pickBearer() {
      const was = this.bearer;
      if (was && !was.out && was.type === 'warden') return;
      const w = this.u.find((u) => !u.team && !u.out && u.type === 'warden'),
        nb = w || this.heroes().sort((a, b) => hyp(a, was || a) - hyp(b, was || b) || a.slot - b.slot)[0];
      if (nb && nb !== was) {
        this.bearer = nb;
        if (was) this.say(nb, 'lantern', { from: was.type });
      }
    }
    radius() {
      const lamp = this.u.some((u) => u.type === 'lamp' && u.pa === 'b' && !u.out) ? 2 : 0,
        moths = this.u.filter((u) => u.type === 'moth' && !u.gone && u.awake && this.bearer && man(u, this.bearer) <= 1).length;
      return max(this.part === 2 ? 1.6 : 2.2, (this.F.dark ? 4.6 + 2.4 * this.unDark : 7) + lamp + this.far * 0.8 + (this.bless.wick ? 1 : 0) - this.dim - (this.mothPals ? -moths * 0.4 : moths * 0.9));
    }
    lightList() {
      const b = this.bearer,
        l = [];
      if (b) l.push({ x: b.x, y: b.y, r: this.radius(), lantern: 1 });
      this.flares.forEach((f) => l.push({ x: round(f.x), y: round(f.y), r: f.r }));
      if (this.friend && b) l.push({ x: round(b.px + this.head[0] * 5), y: round(b.py + this.head[1] * 5), r: 2.8, friend: 1 });
      this.posts.forEach((p) => l.push({ x: p.x, y: p.y, r: 3.2, pin: 1 }));
      this.u.forEach((u) => !u.team && !u.out && l.push({ x: u.x, y: u.y, r: 1.8 + (u.m.light || 0) + (u.m.lens ? 1.5 : 0), pin: 1 }));
      return l;
    }
    lit(p) {
      return this.L.some((l) => hypot(l.x - X(p), l.y - Y(p)) <= l.r);
    }
    seeThrough(x, y) {
      const c = this.tl(x, y);
      return c !== T.WALL || this.F.open === 1;
    }
    los(a, b) {
      let x0 = a.x,
        y0 = a.y;
      const x1 = b.x,
        y1 = b.y,
        dx = abs(x1 - x0),
        dy = -abs(y1 - y0),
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
    // what the party can see right now. They remember every tile they have seen
    see() {
      this.L = this.lightList();
      const sg = this.L.map((l) => l.x + ',' + l.y + ',' + l.r.toFixed(1)).join(';') + this.doorOpen;
      if (sg === this.sg) return;
      this.sg = sg;
      this.vis.fill(0);
      for (const l of this.L) {
        const R = Math.ceil(l.r);
        for (let y = l.y - R; y <= l.y + R; y++)
          for (let x = l.x - R; x <= l.x + R; x++) {
            if (!this.inn(x, y) || hypot(x - l.x, y - l.y) > l.r) continue;
            const k = this.K(x, y);
            if (this.vis[k] || !this.los(l, { x, y })) continue;
            this.vis[k] = 1;
            if (!this.known[k]) {
              this.known[k] = 1;
              this.grew++;
            }
          }
      }
      const eye = this.heroes().some((u) => u.sk.eye || u.m.lens || u.m.spot) ? 6 : 1.6;
      this.traps.forEach((p) => {
        if (p.seen || !this.vis[this.K(p.x, p.y)]) return;
        const who = this.heroes().find((u) => hyp(u, p) <= eye);
        if (!who) return;
        p.seen = true;
        this.cache.clear();
        this.e('trap', { x: p.x, y: p.y, seen: 1 });
        this.say(this.heroes().find((u) => u.sk.eye) || who, 'trap');
      });
      const spot = (o, what) => {
        if (!o || o.seen || !this.vis[this.K(o.x, o.y)]) return;
        o.seen = true;
        this.e('spot', { what, x: o.x, y: o.y });
        this.fresh = true;
      };
      this.chests.forEach((c) => spot(c, 'chest'));
      spot(this.key, 'key');
      if (!this.stairsSeen && this.vis[this.K(this.fl.stairs.x, this.fl.stairs.y)]) {
        this.stairsSeen = true;
        this.e('spot', { what: 'stairs', ...this.fl.stairs });
        this.fresh = true;
      }
      if (!this.doorSeen && this.fl.doors.some((d) => this.vis[this.K(d.x, d.y)])) {
        this.doorSeen = true;
        this.e('spot', { what: 'gate', x: this.fl.gate.x, y: this.fl.gate.y });
        this.fresh = true;
      }
      const s = this.fl.story;
      if (s && !this.storyDone && this.mode === 'walk' && this.bearer && hyp(this.bearer, s) < 4) {
        this.storyDone = 1;
        this.e('story', { x: s.x, y: s.y });
      }
    }
    seen(m) {
      if (m.gone || m.hidden || m.under || m.veil) return false;
      if (m.mark > this.t) return true;
      if (this.bless.sight && this.bearer && hyp(m, this.bearer) < 14 && !this.F.dark) return true;
      if (!this.vis[this.K(m.x, m.y)]) return false;
      return true;
    }

    /* ---------- finding the way ---------- */
    // walking distance from a goal to everywhere. Diagonals allowed, corners are not cut
    field(gx, gy, hero, known) {
      const key = gx + ',' + gy + (hero ? 'h' : 'm') + (known ? this.grew : '') + this.doorOpen,
        c = this.cache.get(key);
      if (c) return c;
      if (this.cache.size > 60) this.cache.clear();
      const W = this.W,
        n = W * this.H,
        d = new Int32Array(n).fill(1e9),
        B = [[]],
        cost = this.costs(hero);
      const s = this.K(gx, gy);
      d[s] = 0;
      B[0].push(s);
      let left = 1;
      for (let q = 0; left > 0; q++) {
        const b = B[q];
        if (!b) continue;
        for (let i = 0; i < b.length; i++) {
          const k = b[i];
          left--;
          if (d[k] < q) continue;
          const x = k % W,
            y = (k / W) | 0;
          for (let j = 0; j < 8; j++) {
            const a = x + D8[j][0],
              v = y + D8[j][1];
            if (a < 0 || v < 0 || a >= W || v >= this.H) continue;
            const m = v * W + a;
            if (cost[m] < 0 || (known && !this.known[m])) continue;
            if (j > 3 && (cost[y * W + a] < 0 || cost[v * W + x] < 0)) continue;
            const nd = q + (j > 3 ? 7 : 5) + cost[m];
            if (nd < d[m]) {
              d[m] = nd;
              (B[nd] || (B[nd] = [])).push(m);
              left++;
            }
          }
        }
        B[q] = null;
      }
      this.cache.set(key, d);
      return d;
    }
    costs(hero) {
      const key = 'cost' + hero + this.doorOpen + this.hasKey,
        c = this.cache.get(key);
      if (c) return c;
      const o = new Int16Array(this.W * this.H);
      for (let k = 0; k < o.length; k++) {
        const t = this.tile[k];
        o[k] = t === T.WALL ? -1 : t === T.DOOR ? (this.doorOpen || (hero && this.hasKey) ? 0 : -1) : t === T.WATER ? 4 : 0;
      }
      // a little room from the edges looks natural
      for (let k = 0; k < o.length; k++) {
        if (o[k] < 0) continue;
        const x = k % this.W,
          y = (k / this.W) | 0;
        if (D8.some(([a, b]) => this.tl(x + a, y + b) === T.WALL)) o[k] += 3;
      }
      if (hero) {
        this.traps.forEach((p) => {
          if (p.seen && !p.fired) for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if (o[this.K(p.x + a, p.y + b)] >= 0) o[this.K(p.x + a, p.y + b)] += a || b ? 5 : 40;
        });
        if (this.orders.mood === 'careful' && this.phase !== 'clear')
          this.foesAll().forEach((m) => {
            if (m.awake || !m.spotted || m.type === 'keeper' || m.type === 'queen') return;
            for (let b = -5; b <= 5; b++) for (let a = -5; a <= 5; a++) if (hypot(a, b) <= 5.2 && this.inn(m.x + a, m.y + b) && o[this.K(m.x + a, m.y + b)] >= 0) o[this.K(m.x + a, m.y + b)] += 14;
          });
      }
      this.cache.set(key, o);
      return o;
    }
    // can somebody walk in a straight line from a to b
    line(x0, y0, x1, y1, hero, known) {
      const L = hypot(x1 - x0, y1 - y0),
        n = Math.ceil(L / 0.3),
        cost = this.costs(hero);
      for (let i = 1; i <= n; i++) {
        const x = x0 + ((x1 - x0) * i) / n,
          y = y0 + ((y1 - y0) * i) / n;
        if (!this.free(x, y, 0.38)) return false;
        const k = this.K(round(x), round(y));
        if (known && !this.known[k]) return false;
        if (cost[k] > 4) return false;
      }
      return true;
    }
    // walk toward a place: straight there if nothing is in the way, else toward the furthest corner in plain sight
    walkTo(u, gx, gy, known) {
      const hero = !u.team;
      if (u.fly || this.line(u.px, u.py, gx, gy, hero, known)) {
        u.wp = [gx, gy];
        return true;
      }
      let x = u.x,
        y = u.y;
      const d = this.field(max(0, min(this.W - 1, round(gx))), max(0, min(this.H - 1, round(gy))), hero, known);
      if (d[this.K(x, y)] > 1e8) {
        const n = D8.map(([a, b]) => [x + a, y + b]).find(([a, b]) => this.inn(a, b) && d[this.K(a, b)] < 1e8);
        if (!n) return false;
        [x, y] = n;
        u.wp = n;
        return true;
      }
      let best = null;
      for (let i = 0; i < 16; i++) {
        let b = null,
          bd = d[this.K(x, y)];
        for (let j = 0; j < 8; j++) {
          const a = x + D8[j][0],
            v = y + D8[j][1];
          if (!this.inn(a, v)) continue;
          if (j > 3 && (d[this.K(a, y)] > 1e8 || d[this.K(x, v)] > 1e8)) continue;
          if (d[this.K(a, v)] < bd) {
            bd = d[this.K(a, v)];
            b = [a, v];
          }
        }
        if (!b) break;
        [x, y] = b;
        if (i === 0 || this.line(u.px, u.py, x, y, hero, known)) best = b;
        else if (i > 4) break;
      }
      if (!best) return false;
      u.wp = best;
      return true;
    }
    speedOf(u) {
      let v = 1 / (u.team || this.mode === 'fight' ? u.mv : PACE);
      if (!u.team && this.mode === 'walk') {
        if (this.bless.shoes) v *= 1.15;
        if (u !== this.bearer) v *= u.hurry || 1;
        else if (this.lag) v *= 0.55;
        for (const q of this.u) if (!q.team && !q.out && q.m.slow) v *= 0.9;
      }
      if (!u.team) {
        v *= this.prod('mv', u);
        if (this.mode === 'walk' && this.jogT > this.t) v *= 1.2;
        if (this.cold && !(u.warmT > this.t)) v *= 1 - this.cold;
        if (this.lastT > this.t) v *= 1.6;
      } else {
        if (u.fx) v *= this.prod('mv', u);
        if (u.hype > this.t || this.hypeAll > this.t) v *= 1.2;
      }
      if (u.slow > this.t || u.chill > this.t) v *= 0.55;
      if (!u.fly && !u.under && this.tl(u.x, u.y) === T.WATER && !(!u.team && (this.pocket === 'rope' || this.iscc(u, 'slow')))) v *= 0.6;
      if (u.out) v *= 0.8;
      if (u.team && !u.awake) v *= 0.3;
      return v;
    }
    // everyone glides: speed builds up and fades, and people make room for each other
    move(u) {
      u.ox = u.px;
      u.oy = u.py;
      if (u.jump) {
        const j = u.jump,
          q = min(1, (this.t - j.t) / j.d);
        u.px = j.x0 + (j.x - j.x0) * q;
        u.py = j.y0 + (j.y - j.y0) * q;
        if (q >= 1) u.jump = null;
        u.x = round(u.px);
        u.y = round(u.py);
        return;
      }
      let wx = 0,
        wy = 0;
      const held = u.stun > this.t || u.ice > this.t || !!u.grab || (u.team && this.freeze > this.t);
      if (u.wp && !held) {
        const dx = u.wp[0] - u.px,
          dy = u.wp[1] - u.py,
          L = hypot(dx, dy);
        if (L < 0.12) u.wp = null;
        else {
          const v = this.speedOf(u) * min(1, L / 0.45);
          wx = (dx / L) * v;
          wy = (dy / L) * v;
        }
      }
      const grip = this.slip && !u.fly ? 0.13 : 0.42;
      u.vx += (wx - u.vx) * grip;
      u.vy += (wy - u.vy) * grip;
      let sx = 0,
        sy = 0;
      if (!u.under && !held)
        for (const q of this.u) {
          if (q === u || q.gone || q.hidden || q.under || (q.fly !== u.fly && (q.fly || u.fly))) continue;
          const dx = u.px - q.px,
            dy = u.py - q.py,
            R = big(q.type) || big(u.type) ? 1.25 : u.team !== q.team ? 0.85 : 0.78;
          if (abs(dx) > R || abs(dy) > R) continue;
          const L = hypot(dx, dy) || 0.01;
          if (L >= R) continue;
          const f = ((R - L) / R) * (big(u.type) ? 0.4 : 3.2);
          sx += (L < 0.02 ? 1 - 2 * (u.id & 1) : dx / L) * f;
          sy += (L < 0.02 ? 1 : dy / L) * f;
        }
      for (const q of this.rules) {
        const w = q.f.move && !u.out && q.f.move(this, u, q);
        if (w) (sx += w[0]), (sy += w[1]);
      }
      const nx = u.px + (u.vx + sx) * DT,
        ny = u.py + (u.vy + sy) * DT;
      if (u.fly || u.under) {
        u.px = max(0, min(this.W - 1, nx));
        u.py = max(0, min(this.H - 1, ny));
      } else {
        if (this.free(nx, u.py)) u.px = nx;
        else u.vx = 0;
        if (this.free(u.px, ny)) u.py = ny;
        else u.vy = 0;
      }
      const v = hypot(u.vx, u.vy);
      if (v > 0.5 && !(u.look > this.t)) {
        const a = Math.atan2(u.face[0], u.face[1]),
          b = Math.atan2(u.vx, u.vy);
        let d = (b - a) % 6.2832;
        if (d > 3.1416) d -= 6.2832;
        if (d < -3.1416) d += 6.2832;
        const n = a + d * 0.35;
        u.face = [Math.sin(n), Math.cos(n)];
      }
      const ax = round(u.px),
        ay = round(u.py);
      if (ax !== u.x || ay !== u.y) {
        u.x = ax;
        u.y = ay;
        if (!u.team && !u.out && this.pocket !== 'rope') this.stepOn(u);
      }
      if (this.tl(u.x, u.y) === T.WATER && !u.fly && this.f !== 8) u.wet = this.t + 3;
    }
    stepOn(u) {
      const p = this.traps.find((q) => q.x === u.x && q.y === u.y && !q.fired);
      if (!p || u.feather) return;
      p.fired = p.seen = true;
      this.each('trap', u);
      this.st.traps++;
      this.e('trap', { x: p.x, y: p.y, dud: this.bless.boot && this.st.traps === 1 ? 1 : 0 });
      if (this.bless.boot && this.st.traps === 1) return;
      this.hurt(u, this.f > 10 ? u.max * 0.15 : 20 * (1 + (this.f - 1) * 0.1), null, 'Spikes');
      u.slow = this.t + 2;
    }
    aim(u, p) {
      const a = X(p) - u.px,
        b = Y(p) - u.py,
        L = hypot(a, b);
      if (L > 0.05) u.face = [a / L, b / L];
      u.look = this.t + 0.5;
    }
    jumpTo(u, x, y, d = 0.25) {
      u.jump = { x0: u.px, y0: u.py, x, y, t: this.t, d };
      u.wp = null;
      u.vx = u.vy = 0;
    }

    /* ---------- deciding where to go ---------- */
    leader() {
      return this.bearer && !this.bearer.out ? this.bearer : this.heroes()[0] || null;
    }
    think() {
      const L = this.leader();
      if (!L) return;
      const d = this.field(L.x, L.y, 1, true),
        dk = (p) => d[this.K(p.x, p.y)] / 5,
        can = (p) => dk(p) < 1e7,
        clear = this.phase === 'clear',
        s = this.fl.stairs;
      const set = (g, why) => this.setGoal(g, why);
      if (this.phase === 'up') return set({ k: 'stairs', ...s }, 'stairs');
      const chest = this.chests.filter((c) => c.seen && !c.open && !c.skip && can(c)).sort((a, b) => dk(a) - dk(b))[0];
      if (!clear && this.stairsSeen && can(s) && !this.sealed) {
        if (chest && dk(chest) <= 5 && chest.i !== undefined) return set({ k: 'chest', c: chest, x: chest.x, y: chest.y }, 'chest');
        return set({ k: 'stairs', ...s }, 'stairs');
      }
      if (this.key && !this.key.taken && this.key.seen && can(this.key)) return set({ k: 'key', x: this.key.x, y: this.key.y }, 'key');
      if (this.hasKey && !this.doorOpen && this.doorSeen) {
        const g = this.fl.doors.slice().sort((a, b) => dk(a) - dk(b))[0];
        if (can(g)) return set({ k: 'door', x: g.x, y: g.y }, 'door');
      }
      // the edge of what they know
      let F0 = null,
        fb = 1e9;
      for (let k = 0; k < d.length; k++) {
        if (d[k] > 1e8) continue;
        const x = k % this.W,
          y = (k / this.W) | 0;
        let o = 0;
        for (const [a, b] of D4) if (this.canWalk(x + a, y + b) && !this.known[this.K(x + a, y + b)]) o++;
        if (!o) continue;
        let q = d[k] / 5 - o - 0.35 * hypot(x - this.fl.start.x, y - this.fl.start.y) * (clear ? 0 : 1) + (hypot(x - L.px - this.head[0] * 5, y - L.py - this.head[1] * 5) * 0.35);
        if (this.bless.nose && !clear) q += hypot(x - this.fl.stairs.x, y - this.fl.stairs.y) * 0.45;
        if (q < fb) {
          fb = q;
          F0 = { x, y, d: d[k] / 5 };
        }
      }
      if (chest && (clear || !F0 || dk(chest) <= max(9, F0.d + 4))) return set({ k: 'chest', c: chest, x: chest.x, y: chest.y }, 'chest');
      if (clear) {
        const m = this.foesAll().filter((q) => !q.hidden && this.known[this.K(q.x, q.y)] && can(q)).sort((a, b) => dk(a) - dk(b))[0];
        if (m && (!F0 || dk(m) < F0.d + 8)) return set({ k: 'hunt', m, x: m.x, y: m.y }, 'hunt');
      }
      if (F0) return set({ k: 'explore', x: F0.x, y: F0.y }, 'explore');
      if (this.sealed || (!this.stairsSeen && this.foesAll().some((m) => big(m.type)))) {
        const m = this.foesAll().find((q) => big(q.type));
        if (m) return set({ k: 'hunt', m, x: m.x, y: m.y }, 'boss');
      }
      if (chest) return set({ k: 'chest', c: chest, x: chest.x, y: chest.y }, 'chest');
      if (this.stairsSeen && can(s)) return set({ k: 'stairs', ...s }, clear ? 'stairs-done' : 'stairs');
      this.stuck = (this.stuck || 0) + 1;
      this.goal = null;
      if (this.stuck > 60) this.end('stuck');
    }
    setGoal(g, why) {
      this.stuck = 0;
      const o = this.goal,
        same = o && o.k === g.k && o.c === g.c && o.m === g.m && o.x === g.x && o.y === g.y,
        kind = !o || o.k !== g.k;
      if (same) return;
      this.goal = g;
      if (!kind || (why === 'explore' && this.lastWhy === 'explore')) return;
      this.lastWhy = why;
      const j = { stairs: 'archer', 'stairs-done': 'archer', key: 'bell', door: 'warden', chest: 'dancer', explore: 'bell', hunt: 'warden', boss: 'warden' }[why],
        s = this.heroes().find((u) => u.type === j) || this.leader();
      if (s) this.say(s, why);
      this.e('goal', { why, to: g.k });
    }
    goalDone() {
      const g = this.goal;
      if (!g) return true;
      if (g.k === 'explore') return !D4.some(([a, b]) => this.canWalk(g.x + a, g.y + b) && !this.known[this.K(g.x + a, g.y + b)]);
      if (g.k === 'chest') return g.c.open || g.c.skip;
      if (g.k === 'key') return this.key.taken;
      if (g.k === 'door') return this.doorOpen;
      if (g.k === 'hunt') return g.m.gone;
      return false;
    }

    /* ---------- the walk ---------- */
    walk(u) {
      const L = this.leader();
      if (!L) return;
      if (u === L) return this.lead(u);
      u.next = this.t + 0.2;
      if (u.type === 'mender' && !u.out && this.healWalk(u)) return;
      // a loose group: everyone has a favourite place near the leader, and Liam never quite stays in it
      let [b, s] = SPOT[u.type];
      if (u.out) [b, s] = [3.6, u.slot % 2 ? 0.8 : -0.8];
      if (u.type === 'dancer' && !u.out) {
        b += Math.sin(this.t * 0.9) * 1.5;
        s = Math.sin(this.t * 0.43 + 2) * 2.1;
      }
      const [hx, hy] = this.head,
        gx = L.px - hx * b - hy * s,
        gy = L.py - hy * b + hx * s,
        d = hypot(gx - u.px, gy - u.py);
      u.hurry = max(0.55, min(1.55, 0.75 + d * 0.32));
      if (d < 0.35) return;
      if (this.free(gx, gy, 0.3) && this.line(u.px, u.py, gx, gy, 1, true)) u.wp = [gx, gy];
      else if (hyp(u, L) > 1.3) this.walkTo(u, L.px, L.py, true) || (u.wp = [L.px, L.py]);
    }
    lead(u) {
      const T0 = this.t;
      u.next = T0 + 0.1;
      const v = hypot(u.vx, u.vy);
      if (v > 0.8) {
        this.head = [this.head[0] + (u.vx / v - this.head[0]) * 0.09, this.head[1] + (u.vy / v - this.head[1]) * 0.09];
        const l = hypot(...this.head) || 1;
        this.head = this.head.map((q) => q / l);
      }
      this.lag = this.heroes().some((h) => h !== u && hyp(h, u) > 4.6);
      if (this.pause(u)) {
        u.wp = null;
        return;
      }
      if (this.fresh || this.goalDone()) {
        this.fresh = false;
        this.think();
        if (this.done || this.ask) return;
      }
      const g = this.goal;
      if (!g) {
        u.next = T0 + 0.3;
        return;
      }
      const p = g.m || g,
        d = hyp(u, p);
      if (g.k === 'chest' && d < 1.25) return this.openChest(u, g.c);
      if (g.k === 'key' && d < 0.8) {
        this.key.taken = this.hasKey = true;
        this.cache.clear();
        this.e('key', { x: p.x, y: p.y });
        this.say(this.heroes().find((h) => h.type === 'bell') || u, 'got-key');
        this.fresh = true;
        u.wp = null;
        u.next = T0 + 0.7;
        return;
      }
      // with the key in hand a gate in the way is opened, wherever they were really going
      if ((g.k === 'door' && d < 1.7) || (this.hasKey && !this.doorOpen && this.fl.doors.some((q) => hyp(u, q) < 1.3))) {
        this.doorOpen = true;
        this.fl.doors.forEach((q) => (this.tile[this.K(q.x, q.y)] = T.FLOOR));
        this.cache.clear();
        this.grew++;
        this.e('door', { x: this.fl.gate.x, y: this.fl.gate.y });
        this.fresh = true;
        u.wp = null;
        u.next = T0 + 0.9;
        return;
      }
      if (g.k === 'stairs' && d < 0.9) return this.arrive();
      if (g.k === 'explore' && d < 0.6) {
        this.known[this.K(g.x, g.y)] = 1;
        for (const [a, b] of D4) this.inn(g.x + a, g.y + b) && (this.known[this.K(g.x + a, g.y + b)] = 1);
        this.grew++;
        this.fresh = true;
        return;
      }
      if (g.k === 'hunt' && d < 3 && !p.awake) this.wake(p);
      if (!this.walkTo(u, X(p), Y(p), true) || (v < 0.3 && u.wp)) {
        this.blocked = (this.blocked || 0) + 1;
        if (this.blocked > 40) {
          if (g.k === 'chest') g.c.skip = 1;
          this.goal = null;
          this.fresh = true;
          this.blocked = 0;
        }
      } else this.blocked = 0;
    }
    // finding the way up clears the floor. Then the player chooses: go up, or clear the rest first
    arrive() {
      const u = this.leader();
      if (u) u.wp = null;
      if (this.phase === 'up' || this.phase === 'clear' || this.F.boss) return this.end('won');
      const l = this.left();
      this.e('found', { ...this.fl.stairs });
      if (!l.mons && !l.chests) {
        this.st.full = 1;
        return this.end('won');
      }
      this.bank = { gold: this.gold, found: this.found.slice() };
      this.phase = 'ask';
      this.ask = l;
      if (this.policy !== 'ask') this.choose(this.policy);
    }
    choose(k) {
      if (this.phase === 'clear' && k === 'up') {
        this.phase = 'up';
        this.fresh = true;
        return;
      }
      if (!this.ask) return;
      this.ask = null;
      this.phase = k;
      this.goal = null;
      this.fresh = true;
      this.cache.clear();
      if (k === 'up') this.end('won');
      else {
        this.st.stayed = 1;
        const w = this.heroes().find((u) => u.type === 'bell') || this.leader();
        if (w) this.say(w, 'stay');
      }
    }
    // a short stop between fights: bread, tea, or Lukrecia patches up whoever is worst
    pause(L) {
      const hs = this.heroes(),
        tired = this.u.find((u) => !u.team && u.out);
      if (tired && this.pocket === 'tea' && !this.used) {
        this.used = 1;
        this.up(tired, 0.6);
        this.e('tea', { id: tired.id });
        this.say(tired, 'tea');
        L.next = this.t + 0.8;
        return true;
      }
      const low = hs.slice().sort((a, b) => a.hp / a.max - b.hp / b.max)[0];
      if (low.hp < low.max * 0.45 && this.bread > 0) {
        this.bread--;
        this.used = 1;
        const v = round(min(low.max - low.hp, low.max * 0.5));
        low.hp += v;
        this.e('heal', { id: low.id, x: low.px, y: low.py, v, bread: 1 });
        this.say(low, 'bread');
        L.next = this.t + 0.7;
        return true;
      }
      const m = hs.find((u) => u.type === 'mender');
      if (m && this.tend && low.hp < low.max * 0.6) {
        if (!this.restT) {
          this.restT = this.t;
          this.st.rests++;
          this.say(m, 'rest');
          this.e('rest', {});
        }
        if (this.t - this.restT < 6) {
          L.next = this.t + 0.3;
          return true;
        }
      }
      this.restT = 0;
      this.tend = 0;
      return false;
    }
    up(u, f) {
      u.out = false;
      u.hp = u.max * f;
      u.next = this.t + 0.8;
      this.e('up', { id: u.id, x: u.px, y: u.py });
      this.pickBearer();
    }
    // outside a fight she can only bring people back to 60%
    healWalk(m) {
      const p = this.heroes()
        .filter((q) => q.hp < q.max * 0.6 && man(q, m) <= m.range + 1)
        .sort((a, b) => a.hp / a.max - b.hp / b.max)[0];
      if (!p) return false;
      this.heal(m, p, this.restT ? 0.8 : 0.3);
      return true;
    }
    heal(m, p, k = 1) {
      const v = k * (12 + m.atk * 0.55 + (this.f > 10 ? m.atk * 0.12 : 0)) * (1 + (m.m.heal || 0)) * (m.sk.mend ? 1.5 : 1) * (m.pa === 'a' ? 1.4 : m.pa === 'b' ? 1.15 : 1),
        f = (q, g) => {
          if (q.noheal > this.t) return;
          const c = { v: v * g * this.healK };
          this.on('mend', m, q, c);
          this.on('got', q, m, c);
          const h = min(q.max - q.hp, round(c.v));
          q.hp += h;
          this.st.heal += h;
          if (h > 0) {
            this.charge(m, h * 0.25 * (m.pa === 'a' ? 2 : 1));
            this.e('heal', { id: q.id, x: q.px, y: q.py, v: h });
            if (g === 1) this.on('mended', m, q, h);
          }
        };
      f(p, 1);
      if (m.sk.spread) this.heroes().forEach((q) => q !== p && man(q, p) <= 1.6 && f(q, 0.5));
      if (p !== m) this.aim(m, p);
      this.e('cast', { a: m.id, x: p.px, y: p.py, c: 'heal' });
      // healing light dazzles shadows standing near
      this.foesAll().forEach((e) => MON[e.type].sly && e.awake && man(e, p) <= 2 && this.dazzle(e));
      m.next = this.t + m.cd * this.prod('pace', m);
    }
    openChest(u, c) {
      this.aim(u, c);
      u.wp = null;
      c.open = true;
      this.fresh = true;
      if (c.mimic) {
        const m = this.u.find((q) => q.id === c.mon);
        m.hidden = false;
        m.awake = true;
        this.e('mimic', { x: c.x, y: c.y, id: m.id });
        this.say(u, 'mimic');
        this.strike(m, u, 1.2);
        m.next = this.t + 0.8;
        u.next = this.t + 0.6;
        return;
      }
      this.st.chests++;
      if (this.prize && !c.mimic) {
        this.found.push({ gear: this.prize, prize: 1 });
        this.e('prize', { x: c.x, y: c.y, item: { gear: this.prize } });
        this.gotPrize = this.prize;
        this.prize = null;
      }
      const coin = max(0, ...this.heroes().map((h) => h.m.gold || 0)) + (this.phase === 'clear' ? 0.25 : 0),
        L = lootRoll(this.r, this.f, c.rich, coin, this.F.dark);
      L.gold = round(L.gold * this.goldK);
      this.gold += L.gold;
      if (L.item) this.found.push(L.item);
      this.e('chest', { x: c.x, y: c.y, gold: L.gold, item: L.item, rich: c.rich });
      this.say(this.heroes().find((h) => h.type === 'dancer' && this.r() < 0.5) || u, c.rich ? 'rich' : 'opened', { item: L.item });
      u.next = this.t + 0.9;
    }

    /* ---------- fighting ---------- */
    noticed() {
      if (this.giveUp > this.t) return [];
      return this.foesAll().filter((m) => m.awake && !m.hidden && !m.veil && !(m.tame > this.t) && (this.seen(m) || m.hitT > this.t - 2.5 || m.shotT > this.t - 2.5));
    }
    charge(u, v) {
      if (u.rage !== undefined && u.rage < 100) {
        u.rage = min(100, u.rage + v * (u.rk || 1));
        if (u.rage >= 100) this.e('ready', { id: u.id });
      }
    }
    reach(u, e) {
      return u.range > 1 ? man(u, e) <= u.range && this.los(u, e) : man(u, e) <= (big(e.type) || big(u.type) ? 1.35 : 0.95);
    }
    hurt(e, v, by, src, tag) {
      if (e.gone || e.out || e.under || e.veil) return;
      const c = { v, tag, src };
      if (e.team) {
        if (by && !by.team) {
          this.on('deal', by, e, c);
          for (const p of this.u) if (!p.team && !p.out) this.on('pdeal', p, by, e, c);
          c.v *= this.partyOut * (this.angry > this.t ? 1.25 : 1) * (this.rulesT > this.t && this.rulesOn['Stronger!'] ? 1 + 0.2 * this.rulesOn['Stronger!'] : 1);
          if (by.sad > this.t) c.v *= 0.5;
        }
        if (e.fx) this.on('inn', e, by, c);
        if (e.crack > this.t) c.v *= 1.25;
        if (e.gone) return;
      } else {
        if (e.safe > this.t) return this.e('miss', { id: e.id, x: e.px, y: e.py });
        if (by && by.team) c.v *= this.monOut * (by.weakT > this.t ? 0.75 : 1) * (this.posts.length && this.posts.some((q) => hypot(q.x - by.px, q.y - by.py) < 3.2) ? 0.7 : 1);
        this.on('inn', e, by, c);
        for (const p of this.u) if (!p.team && !p.out && p !== e) this.on('pal', p, e, by, c);
        c.v *= this.partyIn * (this.rulesT > this.t && this.rulesOn['Tougher!'] ? 1 - 0.22 * this.rulesOn['Tougher!'] : 1);
        if (e.out) return;
        if (c.v <= 0 && v > 0) return this.e('miss', { id: e.id, x: e.px, y: e.py });
      }
      v = c.v;
      tag = c.tag;
      if (!e.team) {
        v *= 1 - (e.m.def || 0);
        if (e.sk.iron) v *= 0.8;
        if (this.bless.hands && this.heroes().some((q) => q !== e && man(q, e) <= 1)) v *= 0.9;
      }
      if (by && by.rage !== undefined) this.charge(by, min(v, e.hp) * (LS.RAGE / by.atk));
      if (e.rage !== undefined) this.charge(e, ((v / e.max) * 100) / 4);
      if (e.shield > 0) {
        const s = min(e.shield, v);
        e.shield -= s;
        v -= s;
      }
      v = max(0, round(v));
      e.hp -= v;
      e.hurtT = this.t;
      const n = by ? by.name : src;
      if (!e.team) {
        this.st.took[n] = (this.st.took[n] || 0) + v;
        if (by) by.shotT = this.t;
      } else if (by && !by.team) {
        this.lastHit = this.t;
        this.st.dmg[by.type] = (this.st.dmg[by.type] || 0) + v;
      }
      if (e.team && !e.awake) this.wake(e);
      if (e.team) e.hitT = this.t;
      this.e('dmg', { id: e.id, x: e.px, y: e.py, v, tag, team: e.team, src: src || (by && by.type) });
      if (!e.team && by && e.hp > 0) this.on('struck', e, by);
      if (e.team && by && !by.team && by.range === 1 && this.u.some((h) => h.grab && h.grab.by === e)) this.u.forEach((h) => h.grab && h.grab.by === e && (h.grab.left -= 0.8));
      if (e.hp > 0) return;
      if (!e.team) {
        // somebody may have an answer to this
        if (this.some('save', e, by) || this.u.some((p) => !p.team && !p.out && p !== e && this.some('palsave', p, e, by))) {
          e.hp = max(1, e.hp);
          return;
        }
        if (this.heroes().length === 1 && this.u.some((p) => !p.team && this.some('last', p))) return;
      }
      e.hp = 0;
      e.wp = null;
      e.grab = null;
      if (e.team) {
        e.gone = true;
        e.goneT = this.t;
        this.st.mons++;
        this.st.xp += e.egg ? 0 : MON[e.type].xp;
        if (by && !by.team) this.st.kills[by.type] = (this.st.kills[by.type] || 0) + 1;
        this.e('gone', { id: e.id, x: e.px, y: e.py, type: e.type });
        this.crumbs++;
        if (e.fx) this.on('die', e, by);
        this.rules.forEach((q) => q.f.die && q.f.die(this, e));
        if (by && !by.team) this.on('kill', by, e);
        this.each('anykill', e);
        if (e.named) {
          this.st.named = 1;
          this.bonus++;
          this.e('named', { x: e.px, y: e.py, name: e.named });
        }
        if (e.main && this.sealed && !this.foesAll().some((q) => q.main)) {
          this.sealed = false;
          this.dim = 0;
          this.cold = 0;
          this.noBig = 0;
          this.foesAll().forEach((q) => (q.group === 0 || q.egg) && ((q.hp = 0), (q.gone = true), (q.goneT = this.t)));
          this.u.forEach((h) => (h.grab = null));
          // whatever it was sitting on belongs to the party now, as much as three good chests
          for (let i = 0; i < 3 && this.f < 99; i++) {
            const L = lootRoll(this.r, this.f, 1, max(0, ...this.heroes().map((h) => h.m.gold || 0)), 0);
            L.gold = round(L.gold * this.goldK);
            this.gold += L.gold;
            if (L.item) this.found.push(L.item);
            this.pend(0.4 + i * 0.6, () => this.e('chest', { x: e.px + (i - 1) * 1.2, y: e.py + 0.6, gold: L.gold, item: L.item, rich: 1 }));
          }
          this.e('unseal', {});
        }
        if (e.type === 'queen') this.st.queen = 1;
        this.fresh = true;
        return;
      }
      // a hero who runs out of health gets tired and sits down. Never worse than that
      e.out = true;
      e.outT = this.t;
      this.st.down.push(e.type);
      if (!this.st.firstDown) this.st.firstDown = { type: e.type, by: n, t: this.t, dark: this.F.dark && !this.lit(e) };
      this.e('down', { id: e.id, x: e.px, y: e.py, job: e.type });
      this.say(e, 'down');
      this.each('dn', e);
      const m = this.u.find((q) => !q.team && !q.out && q.sk.revive && !q.cool.revive);
      if (m) {
        if (--m.revs > 0) m.cool.revive = 0;
        else m.cool.revive = 1e9;
        this.pend(1.2, () => {
          if (!e.out || m.out) return;
          this.up(e, 0.4);
          this.say(m, 'revive');
        });
      }
      if (e === this.bearer) this.pickBearer();
    }
    mixed(e, k, name) {
      this.st.mix[k] = (this.st.mix[k] || 0) + 1;
      this.e('mix', { id: e.id, x: e.px, y: e.py, name, first: this.st.mix[k] === 1 ? k : 0 });
    }
    chillIt(e, s) {
      if (e.wet > this.t && !(e.iceImm > this.t)) {
        e.wet = 0;
        if (big(e.type)) e.chill = this.t + 4;
        else {
          e.ice = this.t + 1.6 + this.lvl * 0.05;
          e.iceImm = this.t + 10;
          e.wp = null;
          e.wind = 0;
        }
        this.mixed(e, 'frozen', 'Frozen!');
      } else e.chill = max(e.chill, this.t + s);
    }
    dazzle(e) {
      if (e.dazzImm > this.t) return;
      e.dazzImm = this.t + 5;
      e.dazz = this.t + 3;
      this.stunIt(e, 1);
      this.mixed(e, 'dazzled', 'Dazzled!');
    }
    shatter(e, u) {
      e.ice = 0;
      this.mixed(e, 'shatter', 'Shatter!');
      this.hurt(e, u.atk * 1.6, u, 'mix', 'Ice');
      this.foesAll().forEach((q) => q !== e && q.awake && man(q, e) <= 1.4 && this.hurt(q, u.atk * 0.7, u, 'mix', 'Ice'));
    }
    strike(u, e, mul = 1, noback) {
      if (e.gone || e.out) return;
      let v = u.atk * mul,
        tag = '';
      const dx = e.px - u.px,
        dy = e.py - u.py,
        L = hypot(dx, dy) || 1,
        dot = (dx * e.face[0] + dy * e.face[1]) / L,
        back = !noback && dot > 0.3 && u.range === 1;
      if (back) {
        v *= 1.4 + (u.sk && u.sk.backstab ? 0.5 : 0) + ((u.m && u.m.back) || 0);
        tag = 'Back';
        if (!u.team) this.st.back++;
      }
      const c = { back };
      if (!u.team) {
        if (u.blind > this.t && this.r() < 0.55) return this.e('miss', { id: e.id, x: e.px, y: e.py });
        if (u.luckT > this.t && this.r() < 0.14 * u.luck) return this.e('miss', { id: e.id, x: e.px, y: e.py });
        const M = MON[e.type],
          h = HIT[u.type];
        if (M.front && !back && dot < -0.2 && u.range === 1 && e.ice <= this.t) {
          v *= 0.5;
          tag = 'Armor';
        }
        if (M.weak === h) {
          v *= 1.3;
          tag = tag || 'Weak';
        }
        if (M.tough === h) v *= 0.7;
        if (this.F.dark && !this.lit(e)) v *= 0.8;
        if (e.dazz > this.t) v *= 1.25;
        if (u.sk.finish && e.hp < e.max * 0.35) v *= 1.6;
        if (this.heroes().some((q) => q.sk.alarm && man(q, e) <= 3 + (q.sk.echo ? 1 : 0))) v *= 1.2;
        if (u.type === 'archer') {
          if (u.pa === 'a' && man(u, e) >= 4) v *= 1.4;
          if (u.sk.spot && !this.u.some((q) => q !== u && !q.out && !q.gone && !q.hidden && man(q, u) <= 1.6)) v *= 1.4;
        }
        if (u.type === 'lamp') {
          if (e.ice > this.t && u.sk.trim) {
            v *= 2;
            e.ice = 0;
            e.wet = this.t + 5;
            this.mixed(e, 'melted', 'Melted!');
          } else if (e.wet > this.t) {
            v *= 0.75;
            e.wet = 0;
            this.foesAll().forEach((q) => man(q, e) <= 1.5 && (q.steam = this.t + 3));
            this.mixed(e, 'steam', 'Steam!');
          } else if (u.sk.ignite) this.burnIt(e, 4);
        }
        if (u.m.burn && e.wet <= this.t) this.burnIt(e, 4);
        if (u.m.sticky) e.slow = this.t + 1.5;
        if (u.type === 'mender' && M.sly) this.dazzle(e);
        if (u.type === 'dancer' && u.pa === 'b' && !big(e.type)) this.stunIt(e, 0.5);
        if ((u.type === 'warden' || u.type === 'bell') && e.ice > this.t) {
          this.hurt(e, v, u, null, tag);
          return e.gone ? 0 : this.shatter(e, u);
        }
      } else {
        if (u.steam > this.t && this.r() < 0.34) return this.e('miss', { id: e.id, x: e.px, y: e.py });
        if (e.sk.shield && dot < -0.2) v *= 0.55;
        if (this.F.dark && !this.lit(e)) v *= MON[u.type].sly ? 1.4 : 1.2;
        if (u.type === 'spitter' && man(u, e) < 1.6) v *= 0.6;
      }
      c.v = v * (0.92 + this.r() * 0.16);
      c.tag = tag;
      if (u.fx) this.on('out', u, e, c);
      this.hurt(e, c.v, u, null, c.tag);
      if (u.fx && !(u.team && (e.out || u.gone))) this.on('hit', u, e, c);
      if (!u.team || e.gone || e.out || !e.sk.riposte || u.range > 1 || this.r() > 0.35) return;
      this.aim(e, u);
      this.e('swing', { a: e.id, x: u.px, y: u.py, riposte: 1 });
      this.strike(e, u, 0.8, 1);
    }
    stunIt(e, d) {
      if (!e.team) return this.cc(e, 'stun', d);
      if (e.nap > this.t) return;
      if (big(e.type)) {
        if (e.stunImm > this.t) return;
        d *= 0.45;
        e.stunImm = this.t + d + 5;
      }
      e.stun = max(e.stun, this.t + d);
      e.wind = 0;
    }
    burnIt(e, s) {
      e.burn = max(e.burn, this.t + s * (e.team ? this.burnK : 1));
      e.bt = e.bt || this.t + 0.5;
    }
    push(e, u, d) {
      const L = hyp(e, u) || 1;
      for (let q = d; q > 0.3; q -= 0.4) {
        const x = e.px + ((e.px - u.px) / L) * q,
          y = e.py + ((e.py - u.py) / L) * q;
        if (this.free(x, y)) return this.jumpTo(e, x, y, 0.2);
      }
    }
    // the big moves. They take turns, so each one gets its moment
    bigMove(u, foes, pals) {
      const T0 = this.t,
        near = (n, p = u) => foes.filter((e) => man(e, p) <= n),
        boss = foes.some((e) => big(e.type));
      if (T0 - this.lastBig < 2.2 || this.noBig > T0 || u.mute > T0) return false;
      const great = this.lvl >= LS.GREAT_AT;
      const go = (t, hits, at) => {
          u.rage = 0;
          u.next = T0 + t;
          u.wp = null;
          this.lastBig = T0;
          this.st.big++;
          this.st.bigs = this.st.bigs || {};
          this.st.bigs[u.type] = (this.st.bigs[u.type] || 0) + 1;
          this.e('big', { id: u.id, type: u.type, name: BIG[u.type][0], x: u.px, y: u.py, hits, at: at || { x: u.px, y: u.py } });
          this.loudT = T0;
          this.on('big', u);
          this.each('anybig', u);
          this.rules.forEach((q) => q.f.big && q.f.big(this, u));
          if (great && u.type === 'bell') this.heroes().forEach((h) => h !== u && this.charge(h, 25));
          if (great && u.type === 'dancer') this.gold += round(hits.length * this.f * 0.15);
          return true;
        },
        P = (e) => ({ x: e.px, y: e.py, id: e.id }),
        mid = (l) => ({ x: l.reduce((a, e) => a + e.px, 0) / l.length, y: l.reduce((a, e) => a + e.py, 0) / l.length });
      if (u.type === 'warden') {
        const f = near(3.6);
        if (f.length < 3 && !(boss && f.length)) return false;
        u.shield = 40 + u.max * 0.25;
        if (u.pa === 'a' || great) pals.forEach((p) => p !== u && man(p, u) <= 2.5 && (p.shield = max(p.shield, 40, this.f > 10 ? p.max * 0.2 : 0)));
        this.pend(0.55, () => {
          this.e('slam', { x: u.px, y: u.py, r: 3.6 });
          f.forEach((e) => {
            if (e.gone) return;
            const L = hyp(e, u);
            if (!big(e.type) && L > 1.2) {
              const x = u.px + ((e.px - u.px) / L) * 1.05,
                y = u.py + ((e.py - u.py) / L) * 1.05;
              if (this.free(x, y)) this.jumpTo(e, x, y, 0.25);
            }
            this.stunIt(e, 2.2);
            if (e.ice > this.t) this.shatter(e, u);
            this.hurt(e, u.atk * 1.6, u, 'big', 'Slam');
          });
        });
        return go(1.1, f.map(P));
      }
      if (u.type === 'archer') {
        const f = foes.filter((e) => man(e, u) <= 9).sort((a, b) => hyp(a, u) - hyp(b, u)).slice(0, 8);
        if (!f.length || (f.length < 3 && !boss)) return false;
        const n = max(6, f.length) + (great ? 6 : 0);
        for (let i = 0; i < n; i++) {
          const e = f[i % f.length];
          this.pend(0.75 + i * 0.07, () => {
            if (e.gone) return;
            this.e('rain', { x: e.px, y: e.py });
            this.hurt(e, u.atk * 1.6, u, 'big', 'Rain');
            if (!e.gone) this.chillIt(e, 2);
          });
        }
        return go(1.3, f.map(P), mid(f));
      }
      if (u.type === 'lamp') {
        const c = near(8)
          .map((e) => [e, near(2.2, e).length + (big(e.type) ? 2 : 0)])
          .sort((a, b) => b[1] - a[1] || a[0].id - b[0].id)[0];
        if (!c || c[1] < 3) return false;
        const x = c[0].px,
          y = c[0].py;
        this.pend(0.85, () => {
          this.flares.push({ x, y, r: 4, until: this.t + 6 });
          this.e('sun', { x, y });
          this.foesAll().forEach((e) => {
            if (e.hidden || man(e, { x, y }) > 2.4) return;
            this.hurt(e, u.atk * 2.2, u, 'big', 'Sun');
            if (great && !e.gone) this.stunIt(e, 1);
            if (!e.gone) this.burnIt(e, 3);
          });
        });
        return go(1.4, near(2.4, { x, y }).map(P), { x, y });
      }
      if (u.type === 'mender') {
        const hurt = pals.reduce((a, p) => a + (p.max - p.hp) / p.max, 0),
          fallen = this.u.find((p) => !p.team && p.out);
        if (hurt < 1.5 && !fallen) return false;
        this.pend(0.65, () => {
          this.heroes().forEach((p) => {
            const v = p.noheal > this.t ? 0 : round(min(p.max - p.hp, p.max * 0.45));
            p.hp += v;
            this.st.heal += v;
            if (v) this.e('heal', { id: p.id, x: p.px, y: p.py, v, big: 1 });
          });
          this.foesAll().forEach((e) => MON[e.type].sly && e.awake && this.dazzle(e));
          if (fallen && fallen.out) this.up(fallen, 0.4);
          if (great) this.u.forEach((p) => !p.team && p.out && this.up(p, 0.4));
        });
        return go(1.3, pals.map(P), mid(pals));
      }
      if (u.type === 'dancer') {
        const f = near(6).sort((a, b) => hyp(a, u) - hyp(b, u)).slice(0, 6);
        if (f.length < 3 && !(boss && f.length)) return false;
        const h = Array.from({ length: max(5, f.length) }, (_, i) => f[i % f.length]);
        h.forEach((e, i) =>
          this.pend(0.35 + i * 0.16, () => {
            if (e.gone) return;
            this.e('bonk', { x: e.px, y: e.py });
            e.wet = this.t + 5;
            this.hurt(e, u.atk * 1.5, u, 'big', 'Bonk');
          }),
        );
        return go(0.6 + h.length * 0.16, [P(u), ...h.map(P)], mid(f));
      }
      if (u.type === 'bell') {
        const f = near(4.6);
        if (f.length < 3 && !(boss && f.length)) return false;
        this.pend(0.6, () => {
          this.e('gong', { x: u.px, y: u.py, r: 5 });
          f.forEach((e) => {
            if (e.gone) return;
            if (e.ice > this.t) this.shatter(e, u);
            this.stunIt(e, 2.6);
            this.hurt(e, u.atk * 1.5, u, 'big', 'Toll');
          });
        });
        return go(1.2, f.map(P));
      }
    }
    fight(u) {
      const T0 = this.t;
      if (u.out) {
        u.next = T0 + 0.4;
        u.wp = null;
        return;
      }
      if (u.grab) {
        u.next = T0 + 0.2;
        return;
      }
      if (this.dance > T0 || (u.charm > T0 && this.r() < 0.5)) {
        // everybody dance
        const a = this.r() * 6.28,
          x = u.px + Math.cos(a) * 1.6,
          y = u.py + Math.sin(a) * 1.6;
        if (this.free(x, y, 0.35)) u.wp = [x, y];
        u.next = T0 + 0.5;
        return;
      }
      if (u.charm > T0) {
        const p = this.heroes().filter((q) => q !== u).sort((a, b) => hyp(a, u) - hyp(b, u))[0];
        if (p && this.reach(u, p)) {
          this.aim(u, p);
          this.e(u.range > 1 ? 'shot' : 'swing', { a: u.id, x: p.px, y: p.py, c: 'spark', to: p.id });
          this.hurt(p, min(p.max * 0.12, u.atk * 0.7), null, 'A cosy friend');
          u.next = T0 + u.cd;
        } else if (p) (this.walkTo(u, p.px, p.py, true), (u.next = T0 + 0.2));
        else u.next = T0 + 0.3;
        return;
      }
      if (u.mute > T0 && !u.sk0) (u.sk0 = u.sk), (u.sk = {});
      else if (u.sk0 && !(u.mute > T0)) (u.sk = { ...u.sk0, ...u.sk }), (u.sk0 = null);
      const foes = this.noticed().filter((e) => !e.under),
        pals = this.heroes(),
        ready = (k, s) => u.sk[k] && !(u.cool[k] > T0) && ((u.cool[k] = T0 + s), (u.full = { ...u.full, [k]: s }), 1),
        pace0 = pals.some((q) => q !== u && q.sk.march && man(q, u) <= (q.pa === 'b' ? 12 : 3) + (q.sk.echo ? 1 : 0)) ? 0.8 : 1,
        pace = pace0 * this.prod('pace', u) * pals.reduce((a, q) => (q === u ? a : a * this.prod('ppace', q, u)), 1) * (this.rulesT > T0 && this.rulesOn['Faster!'] ? 1 - 0.18 * this.rulesOn['Faster!'] : 1) * (this.lastT > T0 ? 0.5 : 1),
        B = this.bearer || u,
        hold = this.orders.fight === 'hold';
      if (u.rage >= 100 && this.bigMove(u, foes, pals)) return;
      if (u.sk.toll) {
        const R = 2.4 + (u.sk.echo ? 1 : 0) + (u.wideBell || 0),
          f = foes.filter((e) => man(e, u) <= R),
          ice = f.some((e) => e.ice > T0);
        // she waits a moment if something close is about to freeze
        if ((f.length >= 2 || ice || f.some((e) => e.wind)) && ready('toll', (u.pa === 'b' ? 5 : 7) * (u.bellCd || 1))) {
          this.loudT = T0;
          const k = (1 + (u.m.ring || 0)) * (u.pa === 'a' ? 1.6 : 1);
          this.e('ring', { id: u.id, x: u.px, y: u.py, r: R });
          f.forEach((e) => {
            if (e.ice > T0) this.shatter(e, u);
            if (!e.gone) this.stunIt(e, 1.4 * k);
          });
          this.on('toll', u, f.filter((e) => !e.gone));
          u.next = T0 + 0.7;
          u.wp = null;
          return;
        }
      }
      if (u.type === 'mender') {
        if (u.sk.ward) {
          const ws = pals.filter((p) => man(p, u) <= 6 && p.shield <= 0 && p.hp < p.max * 0.9 && foes.some((f) => man(f, p) <= 3)).sort((a, b) => a.hp / a.max - b.hp / b.max);
          if (ws[0] && ready('ward', 6)) {
            (u.pa === 'b' ? ws : [ws[0]]).forEach((p) => {
              p.shield = max(25 + this.lvl * 3, this.f > 10 ? p.max * (u.pa === 'b' ? 0.22 : 0.16) : 0);
              this.e('ward', { id: p.id, x: p.px, y: p.py });
            });
            u.next = T0 + 0.6;
            return;
          }
        }
        const p = pals.filter((q) => q.hp < q.max * 0.82).sort((a, b) => a.hp / a.max - b.hp / b.max)[0];
        if (p) {
          if (man(p, u) <= u.range + 1) {
            u.wp = null;
            return this.heal(u, p);
          }
          if (this.walkTo(u, p.px, p.py, true)) {
            u.next = T0 + 0.2;
            return;
          }
        }
      }
      if (u.sk.step) {
        const f = foes.filter((q) => man(q, u) <= 5 && !q.fly).sort((a, b) => a.hp - b.hp || a.id - b.id)[0];
        if (f && !(u.cool.step > T0)) {
          const x = f.px - f.face[0] * 0.95,
            y = f.py - f.face[1] * 0.95;
          if (this.free(x, y) && ready('step', u.pa === 'a' ? 2 : 4)) {
            this.e('step', { id: u.id, x0: u.px, y0: u.py, x, y });
            this.jumpTo(u, x, y, 0.15);
            foes.forEach((q) => man(q, { x, y }) <= 1.8 && (q.wet = T0 + 6));
            this.e('splash', { x, y });
            u.tg = f.id;
            this.on('stepped', u);
            u.next = T0 + 0.2;
            return;
          }
        }
      }
      const near = foes.filter((e) => this.reach(u, e) && !(e.type === 'keeper' && e.dark > T0 && man(u, e) > 1.2));
      let e;
      if (u.type === 'lamp' && near.length) e = near.map((f) => [f, foes.filter((q) => man(q, f) <= 1.4).length * 2 + (big(f.type) ? 1 : 0) - (f.ice > T0 && !u.sk.trim ? 5 : 0)]).sort((a, b) => b[1] - a[1] || a[0].id - b[0].id)[0][0];
      else if (near.length) {
        const like = (f) => (u.type === 'archer' ? (f.wet > T0 ? 60 : 0) + (f.fly ? 50 : 0) + (f.type === 'spitter' ? 15 : 0) + (this.u.some((h) => h.grab && h.grab.by === f) ? 80 : 0) : 0) + (u.type === 'warden' || u.type === 'bell' ? (f.ice > T0 ? 90 : 0) : 0) + (f.id === u.tg ? 25 : 0) + (MON[f.type].weak === HIT[u.type] ? 20 : 0) - (f.hp / f.max) * 30;
        e = near.sort((a, b) => like(b) - like(a) || a.id - b.id)[0];
      }
      if (e) {
        u.tg = e.id;
        u.wp = null;
        this.aim(u, e);
        u.n++;
        u.next = T0 + u.cd * pace;
        if (u.type === 'lamp') {
          this.e('shot', { a: u.id, x: e.px, y: e.py, c: 'fire', to: e.id });
          if (ready('flare', u.pa === 'b' ? 5 : 8)) {
            this.flares.push({ x: e.px, y: e.py, r: 3, until: T0 + 4.5 * this.flareK });
            this.e('flare', { x: e.px, y: e.py });
            foes.forEach((q) => MON[q.type].sly && man(q, e) <= 2.4 && this.dazzle(q));
          }
          let wide = (u.pa === 'a' ? 2.15 : 1.35) + (u.wide || 0);
          for (const q of u.fx) if (q.f.cast && !(u.mute > T0)) wide *= q.f.cast(this, u, q) || 1;
          this.pend(0.5, () => {
            const x = e.px,
              y = e.py;
            this.strike(u, e);
            if (u.sk.blast) this.foesAll().forEach((q) => q !== e && !q.hidden && man(q, { x, y }) <= wide && this.strike(u, q, 0.6));
            if (u.pa === 'a' || u.ember) this.fires.push({ x, y, until: this.t + (u.ember || 3) });
            this.e('boom', { x, y });
          });
        } else if (u.range > 1) {
          const c = u.type === 'mender' ? 'spark' : 'arrow',
            hit = (d) =>
              this.pend(d, () => {
                if (e.gone) return;
                this.strike(u, e);
                if (u.sk.pin && u.n % 3 === 0 && !e.gone) this.chillIt(e, 3);
              });
          this.e('shot', { a: u.id, x: e.px, y: e.py, c, to: e.id, ice: u.sk.pin && u.n % 3 === 0 ? 1 : 0 });
          hit(0.4);
          if (u.sk.twin && u.n % 4 === 0) {
            this.pend(0.12, () => this.e('shot', { a: u.id, x: e.px, y: e.py, c, late: 1, to: e.id }));
            hit(0.52);
          }
        } else {
          this.e('swing', { a: u.id, x: e.px, y: e.py });
          this.pend(0.16, () => {
            if (e.gone || u.out) return;
            this.strike(u, e);
            const shove = u.sk.shove && !(u.cool.shove > this.t);
            // a big swing catches whoever stands close as well
            if (u.type === 'warden' && u.pa === 'b') this.foesAll().forEach((o) => o !== e && o.awake && !o.hidden && !o.under && hyp(o, e) < 1.7 && this.hurt(o, u.atk * 0.45, u));
            if (!e.gone && shove && !big(e.type)) {
              u.cool.shove = this.t + 5;
              u.full = { ...u.full, shove: 5 };
              this.stunIt(e, 1);
              this.push(e, u, 1.1);
            }
          });
        }
        // archers and healers take a step back when something gets close
        const c = u.range > 1 && foes.filter((q) => q.range === 1).sort((a, b) => hyp(a, u) - hyp(b, u))[0];
        if (c && hyp(c, u) < 1.9) {
          const L = hyp(c, u) || 1,
            x = u.px + ((u.px - c.px) / L) * 1.6,
            y = u.py + ((u.py - c.py) / L) * 1.6;
          if (this.free(x, y, 0.4) && this.line(u.px, u.py, x, y, 1, true) && hypot(x - B.px, y - B.py) < 5.5) u.back = { x, y, t: T0 + 0.5 };
        }
        return;
      }
      // nobody in reach: pick somebody nobody else is busy with, and go to them
      u.next = T0 + 0.2;
      const pool = foes.filter((f) => !hold || man(f, B) <= 8 || f.shotT > T0 - 3),
        busy = (f) => pals.filter((q) => q !== u && q.range === 1 && q.tg === f.id).length;
      const t = pool.sort((a, b) => man(a, u) + busy(a) * (u.range > 1 ? 0 : 1.3) - (a.id === u.tg ? 1 : 0) - (man(b, u) + busy(b) * (u.range > 1 ? 0 : 1.3) - (b.id === u.tg ? 1 : 0)) || a.id - b.id)[0];
      if (t) {
        u.tg = t.id;
        const L = hyp(t, u) || 1;
        if (u.range > 1) {
          if (this.walkTo(u, t.px, t.py, true)) return;
        } else {
          // Liam goes round the back, the others straight in
          const bx = u.type === 'dancer' ? t.px - t.face[0] * 0.95 : t.px + ((u.px - t.px) / L) * 0.95,
            by = u.type === 'dancer' ? t.py - t.face[1] * 0.95 : t.py + ((u.py - t.py) / L) * 0.95;
          if (this.free(bx, by) && this.walkTo(u, bx, by, true)) return;
          if (this.walkTo(u, t.px, t.py, true)) return;
        }
        if (t.shotT > T0 - 3 && this.walkTo(u, t.px, t.py, false)) return;
      }
      if (u !== B && hyp(u, B) > 2.6) this.walkTo(u, B.px, B.py, true);
    }
    wake(m) {
      if (m.awake || m.gone) return;
      const up = (q, d) => {
        q.awake = true;
        q.wp = null;
        q.next = max(q.next, this.t + d);
        if (MON[q.type].dig) q.under = true;
      };
      up(m, 0.4);
      this.e('wake', { id: m.id, x: m.px, y: m.py });
      this.u.forEach((q) => q.team && !q.awake && !q.gone && !q.hidden && ((q.group === m.group && hyp(q, m) <= 9) || hyp(q, m) <= 3.5) && up(q, 0.4 + this.r() * 0.6));
    }
    hatch(u, n, d) {
      let made = 0;
      for (let i = 0; i < 12 && made < n; i++) {
        const a = this.r() * 6.28,
          x = u.px + Math.cos(a) * 1.7,
          y = u.py + Math.sin(a) * 1.7;
        if (!this.free(x, y, 0.35)) continue;
        const b = this.mon('biter', x, y, u.group);
        b.hp = b.max = round(b.max * 0.7);
        b.awake = true;
        b.egg = 1;
        b.born = this.t;
        b.next = this.t + d;
        made++;
      }
      return made;
    }
    tickMon(u) {
      const T0 = this.t,
        hs = this.heroes(),
        M = MON[u.type];
      if (u.hidden) {
        u.next = T0 + 0.5;
        return;
      }
      if (!u.awake) {
        u.next = T0 + 0.25;
        const v = this.vis[this.K(u.x, u.y)];
        if (v && !u.spotted) {
          u.spotted = true;
          this.fresh = true;
          this.cache.clear();
          this.e('see', { id: u.id, type: u.type });
        }
        const near = (this.orders.mood === 'careful' && u.type !== 'keeper' ? 4 : 5.5) - (this.bless.whisper ? 0.8 : 0);
        if (hs.some((h) => hyp(h, u) <= (M.near || (M.front ? near - 1.5 : near)) && this.los(h, u))) return this.wake(u);
        // until then they potter about near home. Husks sleep
        if (!M.front && !M.big && !M.nap && !M.still && !u.wp && this.r() < 0.12) {
          const x = u.home.x + (this.r() - 0.5) * 3,
            y = u.home.y + (this.r() - 0.5) * 3;
          if (this.free(x, y, 0.35) && this.line(u.px, u.py, x, y, 0)) u.wp = [x, y];
        }
        return;
      }
      if (!hs.length) return;
      if (u.tame > T0) {
        // Humphrey's hat: for a moment this one is on our side
        const e = this.foesAll().filter((q) => q !== u && q.awake && !q.hidden && !(q.tame > T0)).sort((a, b) => hyp(a, u) - hyp(b, u))[0];
        u.next = T0 + 0.4;
        if (e && this.reach(u, e)) (this.aim(u, e), this.e('swing', { a: u.id, x: e.px, y: e.py }), this.hurt(e, u.atk * 2.5, null, 'Hat'), (u.next = T0 + u.cd));
        else if (e) this.walkTo(u, e.px, e.py, false);
        return;
      }
      if (u.back && u.back.t > T0) return;
      if (u.fx && !u.wind && !u.under && this.some('act', u, hs)) return;
      if (u.wind) {
        // the end of a wind-up: everyone in front gets hit
        u.next = T0 + u.cd;
        u.wind = 0;
        this.e('smash', { id: u.id, x: u.px + u.face[0], y: u.py + u.face[1] });
        hs.forEach((h) => {
          const L = hyp(h, u) || 1;
          if (L < 2.1 && ((h.px - u.px) * u.face[0] + (h.py - u.py) * u.face[1]) / L > 0.35) this.strike(u, h, h === u.aimAt ? 1 : 0.6);
        });
        return;
      }
      if (u.under) {
        const back = hs.slice().sort((a, b) => a.max - b.max || a.id - b.id)[0];
        u.next = T0 + 0.2;
        if (hyp(u, back) <= 1.3) {
          u.under = false;
          u.wp = null;
          u.mark = T0 + 1.5;
          if (!this.free(u.px, u.py)) {
            u.px = back.px;
            u.py = back.py;
          }
          this.e('surface', { id: u.id, x: u.px, y: u.py });
          u.next = T0 + 0.6;
        } else u.wp = [back.px, back.py];
        return;
      }
      if (u.type === 'queen' && !(u.cool.egg > T0)) {
        u.cool.egg = T0 + 8;
        if (this.foesAll().filter((q) => q.egg).length < 7 && this.hatch(u, 2, 0.8)) {
          this.e('hatch', { id: u.id, x: u.px, y: u.py });
          u.next = T0 + 1;
          u.wp = null;
          return;
        }
      }
      if (u.type === 'keeper') {
        const low = u.hp < u.max * 0.4;
        if (low && !u.last) {
          u.last = 1;
          this.dim = 4;
          u.dark = T0 + 6;
          this.flares = [];
          this.e('lights', { id: u.id, x: u.px, y: u.py });
          this.pend(6, () => (this.dim = 0));
          u.next = T0 + 1.2;
          u.cool.snuff = T0 + 12;
          return;
        }
        if (!(u.cool.snuff > T0)) {
          u.cool.snuff = T0 + 11;
          this.dim = 2.6;
          u.fury = min(5, (u.fury || 0) + 1);
          this.flares = [];
          this.e('snuff', { id: u.id, x: u.px, y: u.py });
          this.pend(4, () => u.dark > this.t || (this.dim = 0));
          u.next = T0 + 1.1;
          u.wp = null;
          return;
        }
        if (!(u.cool.hook > T0) && this.bearer) {
          const far = hs.filter((h) => h !== this.bearer).sort((a, b) => hyp(b, this.bearer) - hyp(a, this.bearer))[0];
          if (far && hyp(far, u) > 2.5 && hyp(far, this.bearer) > 3.4) {
            u.cool.hook = T0 + 9;
            this.aim(u, far);
            this.e('hook', { id: u.id, x: u.px, y: u.py, to: far.id });
            u.next = T0 + 1.2;
            u.wp = null;
            this.pend(0.7, () => {
              if (far.out || u.gone || u.stun > this.t) return;
              const x = u.px + u.face[0] * 1.1,
                y = u.py + u.face[1] * 1.1;
              if (this.free(x, y)) this.jumpTo(far, x, y, 0.3);
              this.strike(u, far, 0.5);
            });
            return;
          }
          u.cool.hook = T0 + 1.5;
        }
      }
      const rank = (h) => man(u, h) + (h.m.hide ? 4 : 0) + (h.hideT > T0 ? 12 : 0) - (h.bait ? 6 : 0) + (h === u.old ? -0.8 : 0);
      const taunter = hs.find((h) => h.sk.taunt && man(u, h) <= 3.2);
      let tgt;
      if (u.type === 'moth' && this.bearer && !this.bearer.out) tgt = this.bearer;
      else if (M.sly) tgt = hs.slice().sort((a, b) => a.max * (a.m.hide || a.hideT > T0 ? 1.8 : 1) - b.max * (b.m.hide || b.hideT > T0 ? 1.8 : 1) || a.id - b.id)[0];
      else tgt = hs.slice().sort((a, b) => rank(a) - rank(b) || a.id - b.id)[0];
      if (taunter && !M.big && !M.sly && u.type !== 'moth') tgt = taunter;
      u.old = tgt;
      let e = this.reach(u, tgt) ? tgt : null;
      if (!e && u.type !== 'moth') e = hs.filter((h) => this.reach(u, h)).sort((a, b) => rank(a) - rank(b) || a.id - b.id)[0];
      if (e) {
        this.aim(u, e);
        u.wp = null;
        u.next = T0 + u.cd * (u.fx ? this.prod('pace', u) : 1) * (u.hype > T0 || this.hypeAll > T0 ? 0.8 : 1);
        if (M.front || ((u.type === 'keeper' || u.type === 'echo' || u.type === 'night') && ++u.n % 2 === 0)) {
          u.wind = 1;
          u.aimAt = e;
          u.look = T0 + 1.2;
          u.next = T0 + (M.front ? 1.2 : 0.9);
          this.e('wind', { id: u.id, x: u.px, y: u.py, d: u.next - T0 });
        } else if (u.range > 1) {
          this.e('shot', { a: u.id, x: e.px, y: e.py, c: u.copy ? 'arrow' : 'spit', to: e.id });
          this.pend(0.5, () => !e.out && !u.gone && this.strike(u, e));
        } else {
          this.e('swing', { a: u.id, x: e.px, y: e.py });
          this.pend(0.2, () => {
            if (e.out || u.gone || u.stun > this.t || u.ice > this.t) return;
            this.strike(u, e, 1 + (u.fury || 0) * 0.08);
            if (e.out || u.gone) return;
            if (u.type === 'moth' && e === this.bearer) this.st.moths++;
          });
        }
        return;
      }
      u.next = T0 + 0.25;
      if (M.still) return;
      if (!this.walkTo(u, tgt.px, tgt.py, false)) u.next = T0 + 0.6;
    }

    /* ---------- the clock ---------- */
    tick() {
      if (this.done || this.ask) return;
      this.t += DT;
      const T0 = this.t;
      if (this.flares.length) this.flares = this.flares.filter((f) => f.until > T0);
      if (this.fires.length) this.fires = this.fires.filter((f) => f.until > T0);
      this.see();
      if (this.p.length) {
        const go = this.p.filter((q) => q.t <= T0 + 1e-6);
        this.p = this.p.filter((q) => q.t > T0 + 1e-6);
        go.forEach((q) => q.f());
      }
      const nf = this.noticed();
      // a fight that goes nowhere: they can't reach what is hitting them, so they move on
      if (nf.length && this.mode === 'fight' && T0 - max(this.lastHit || 0, this.fightT || 0) > 12) {
        this.giveUp = T0 + 6;
        this.st.gaveUp = (this.st.gaveUp || 0) + 1;
        if (this.heroes()[0]) this.say(this.heroes().find((h) => h.type === 'archer') || this.heroes()[0], 'move-on');
        nf.length = 0;
      }
      if (nf.length) {
        this.calm = T0;
        if (this.mode !== 'fight') {
          this.mode = 'fight';
          this.fightT = T0;
          this.fightN++;
          for (const h of this.heroes()) {
            for (const q of h.fx) q.next = q.f.ev ? T0 + min(2, q.f.ev * 0.3) : 0;
            this.on('fight', h);
          }
          this.pfx.forEach((q) => q.f.pfight && q.f.pfight(this, this.u[0], q));
          this.restT = 0;
          this.e('fight', {});
          const s = this.heroes().find((h) => h.type === 'warden') || this.heroes()[0];
          if (s) this.say(s, nf.some((m) => m.type === 'keeper') ? 'boss' : 'fight', { mon: nf[0].type });
        }
      } else if (this.mode === 'fight' && T0 - this.calm > 0.9) {
        this.mode = 'walk';
        this.fresh = true;
        this.tend = 1;
        this.cache.clear();
        this.each('calm');
        this.e('calm', {});
      }
      this.st.time[this.mode === 'fight' ? 'fight' : this.restT ? 'rest' : 'walk'] += DT;
      const second = floor(T0) !== floor(T0 - DT);
      for (const q of this.rules)
        if (q.f.ev && T0 >= q.n) {
          q.n = T0 + q.f.ev;
          q.f.go(this, q);
        }
      if (second) {
        if (this.rules.some((q) => q.k === 'cold')) this.cold = this.fires.length || this.foesAll().some((e) => e.burn > T0) ? 0 : max(this.cold, 0.16);
        if (this.eaten && this.eaten.length) this.giveBack();
        if (this.posts.length) this.heroes().forEach((h) => this.posts.some((p) => hypot(p.x - h.px, p.y - h.py) < 3.2) && this.fix(h, 0.012, 1));
        if (this.fires.length && this.rules.some((q) => q.k === 'fire') && this.fires.length < 12) {
          const f = this.fires[floor(this.r() * this.fires.length)];
          this.fires.push({ x: f.x + (this.r() - 0.5) * 2.4, y: f.y + (this.r() - 0.5) * 2.4, until: T0 + 4 });
        }
      }
      for (const u of this.u.slice()) {
        if (u.gone) continue;
        if (second) {
          if (!u.team && !u.out) {
            this.on('sec', u, this.mode === 'fight');
            if (u.cutT > T0) this.hurt(u, u.max * 0.006 * u.cuts, null, 'Papercut');
          } else if (u.fx && u.awake && !(this.freeze > T0)) this.on('sec', u);
          if (u.gone) continue;
        }
        if (u.grab) {
          const g = u.grab;
          g.left -= DT * (1 + 0.7 * this.u.filter((p) => !p.team && !p.out && p !== u && !p.grab && hyp(p, u) < 2.4).length);
          if (g.left <= 0 || g.by.gone || g.by.stun > T0 || u.out) {
            u.grab = null;
            if (g.how === 'lift') this.tell(u, 'Pop!');
          } else {
            if (second && g.how === 'chair') this.fix(u, 0.03);
            else if (second && g.how !== 'lift') this.hurt(u, u.max * 0.018, g.by);
            if (g.by.type !== 'hedge' && g.by.type !== 'welcome' && g.by.type !== 'echo') g.by.next = max(g.by.next, T0 + 0.3);
          }
        }
        if (u.late && T0 >= u.late) {
          u.late = 0;
          if (!u.out && u.hp < u.max * 0.12) this.hurt(u, u.max, null, 'Tiredness');
          if (u.gone || u.out) continue;
        }
        if (this.mode === 'fight' && u.fx && !u.out && u.awake !== false && !(u.stun > T0) && !u.grab && !u.veil && !(u.mute > T0) && !(u.team && this.freeze > T0))
          for (const q of u.fx)
            if (q.f.ev && !(q.next > T0)) {
              q.next = T0 + q.f.ev;
              if (q.f.go(this, u, q) === false) q.next = T0 + 0.5;
              else if (!u.team && q.sk) ((u.cool[q.k] = q.next), (u.full = { ...u.full, [q.k]: q.f.ev }));
            }
        if (u.gone) continue;
        if (!u.team && u.m.regen && !u.out && u.hp < u.max) u.hp = min(u.max, u.hp + u.m.regen * DT);
        if ((u.team || this.rules.some((q) => q.k === 'fire')) && !u.out && !u.fly && !u.under && this.fires.some((f) => hyp(f, u) < 0.9)) this.burnIt(u, 1);
        if (u.burn > T0) {
          if (T0 >= u.bt) {
            u.bt = T0 + 0.5;
            this.hurt(u, this.f <= 10 ? 3 + this.f * 0.7 : u.team ? this.fireDmg() : u.max * 0.012, null, 'Fire');
            if (u.gone) continue;
          }
        } else u.bt = 0;
        if (u.back && u.back.t > T0) {
          u.wp = [u.back.x, u.back.y];
          u.back = null;
        }
        if (!(u.stun > T0) && !(u.ice > T0) && !(u.next > T0) && !u.jump && !(u.team && this.freeze > T0)) {
          if (u.team) this.tickMon(u);
          else if (this.mode === 'fight') this.fight(u);
          else this.walk(u);
        }
        if (this.done || this.ask) break;
      }
      for (const u of this.u) if (!u.gone && !u.hidden) this.move(u);
      if (this.done || this.ask) return;
      this.pickBearer();
      if (!this.heroes().length) {
        // falling after the way up was found still counts, but what was picked up since is lost
        if (this.bank) {
          this.lost = { gold: this.gold - this.bank.gold, items: this.found.length - this.bank.found.length };
          this.gold = this.bank.gold;
          this.found = this.bank.found;
          this.fell = 1;
          this.end('won', 'fell');
        } else this.end('lost', 'tired');
      } else if (this.phase === 'clear' && !this.st.full) {
        if (!this.u.some((u) => u.team && !u.gone && !u.egg) && this.chests.every((c) => c.open)) {
          this.st.full = 1;
          this.phase = 'up';
          this.fresh = true;
          this.e('full', {});
        }
      } else if (T0 > TIME_UP) this.end(this.bank ? 'won' : 'lost', 'time');
    }
    fireDmg() {
      const j = this.u.find((h) => h.type === 'lamp');
      return j ? j.atk * 0.24 : 10;
    }
    end(how, why) {
      if (this.done) return;
      // pockets full of extra things
      if (how === 'won' && !this.fell)
        for (; this.bonus > 0; this.bonus--) {
          if (this.bonus < 1 && this.r() > this.bonus) break;
          const L = lootRoll(this.r, this.f, 1, 0, 0);
          if (L.item) this.found.push(L.item);
          this.extra = (this.extra || 0) + 1;
        }
      this.done = how;
      this.why = why || how;
      this.e('end', { how, why: this.why });
    }
    run(n = 1e6) {
      if (this.policy === 'ask') this.policy = 'up';
      for (let i = 0; i < n && !this.done; i++) this.tick();
      return this;
    }
    // a short fingerprint of the whole run, to prove that it repeats exactly
    sig() {
      let h = 0;
      for (const e of this.ev) h = mix(h, round(e.t * 10), e.k.length, round((e.x || 0) * 100), round((e.y || 0) * 100), e.v || 0, e.id || 0);
      return [this.done, this.t.toFixed(1), this.gold, h].join(':');
    }
  }
  // how much tougher monsters get, per floor: [health, damage]
  LS.SCALE = [null, [2, 2.5], [2.6, 3.5], [3.5, 4.8], [4.4, 6], [5.3, 6.9], [5.8, 7.2], [6.4, 7.6], [6.8, 7.3], [8, 8.2], [7.4, 5.2]];
  for (let f = 11; f <= 100; f++) LS.SCALE[f] = (LS.SCALES && LS.SCALES[f - 11]) || [2 + f * 0.6, 2 + f * 0.6];
  LS.GROW = 0.05; // health and attack gained per level
  LS.RAGE = 5.2; // how much of a big move one normal hit charges
  Object.assign(LS, { Run, DT, man, hyp, lootRoll, TIME_UP, SPOT });
  if (typeof module !== 'undefined') module.exports = LS;
})(typeof window !== 'undefined' ? window : globalThis);
