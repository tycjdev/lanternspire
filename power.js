/* Lanternspire: what every skill, item, blessing and monster does. run.js calls these at the right moments.
   Every entry is a set of hooks. The first three arguments are always the run (R), whose it is (u), and its own memory (q). q.p is its power:
   new skills start at 0.6 and reach 1 ten levels later.
   init: when a climb starts. fight, calm: a fight starts, ends. ev + go: something they do every ev seconds of a fight.
   out(e, c): changes the damage c.v of a hit. deal(e, c): of any damage they do. inn(by, c): of damage they take. pal(e, by, c): of damage a friend takes.
   hit(e, c), struck(by), kill(e), anykill(e), dn(friend), save(), palsave(friend), big(), anybig(who), toll(list), stepped(x, y)
   mend(p, c), mended(p, v), got(by, c): healing. sec(fighting): once a second. pace(), mv(): speeds. cc(kind): true if it can't happen to them */
(function (root) {
  const LS = root.LS || require('./run.js');
  const { MON, HEROES, man, hyp } = LS;
  const { min, max, hypot, random } = Math;
  const near = (R, p, n) => R.foesAll().filter((e) => e.awake && !e.hidden && !e.under && !e.veil && man(e, p) <= n);
  const strongest = (l) => l.slice().sort((a, b) => (MON[b.type].big ? 1 : 0) - (MON[a.type].big ? 1 : 0) || b.hp - a.hp)[0];
  const party = (R) => R.heroes().reduce((a, h) => a + h.hp / h.max, 0) / 6;
  const once = (R, q) => (q.f === R.fightN ? false : ((q.f = R.fightN), true));
  const FX = {
    /* ---------- Joma ---------- */
    'warden.s0': { calm: (R, u, q) => R.fix(u, 0.15 * q.p) },
    'warden.s1': { ev: 0.5, go: (R, u) => near(R, u, 2.2).forEach((e) => (e.slow = R.t + 0.8)) },
    'warden.s2': { save: (R, u, q) => !q.used && ((q.used = 1), (u.hp = u.max * 0.4 * q.p), R.tell(u, 'Second helping'), true) },
    'warden.a0': { pal: (R, u, q, e, by, c) => man(e, u) <= 2.5 && ((c.v *= 1 - 0.3 * q.p), R.hurt(u, c.v * 0.3, null, 'Helping')) },
    'warden.a1': { pal: (R, u, q, e, by, c) => by && by.range > 1 && man(e, u) <= 2.5 && (c.v *= 1 - 0.6 * q.p) },
    'warden.a2': { cc: (R, u, q, k) => ['slow', 'push', 'grab'].includes(k), palcc: (R, u, q, e, k) => ['slow', 'push', 'grab'].includes(k) && man(e, u) <= 2 },
    'warden.a3': { inn: (R, u, q, by, c) => R.u.some((h) => !h.team && h.out) && (c.v *= 1 - 0.6 * q.p) },
    'warden.a4': { palsave: (R, u, q, e) => once(R, q) && ((e.hp = max(1, e.max * 0.05)), R.tell(e, 'Not while Joma’s here'), true) },
    'warden.b0': { struck: (R, u, q) => (q.n = min(0.5, (q.n || 0) + 0.05 * q.p)), out: (R, u, q, e, c) => (c.v *= 1 + (q.n || 0)), calm: (R, u, q) => (q.n = 0) },
    'warden.b1': { hit: (R, u, q, e) => (q.n = (q.n || 0) + 1) % 3 === 0 && !e.gone && R.stunIt(e, 1 * q.p) },
    'warden.b2': {
      ev: 6,
      go(R, u, q) {
        const l = near(R, u, 6).sort((a, b) => hyp(a, u) - hyp(b, u)).slice(0, 3);
        if (!l.length) return false;
        l.forEach((e, i) => R.pend(0.2 + i * 0.15, () => !e.gone && R.hurt(e, u.atk * 1.1 * q.p, u, 'Shield', 'Clang')));
        R.e('shot', { a: u.id, x: l[l.length - 1].px, y: l[l.length - 1].py, c: 'shield', to: l[l.length - 1].id });
      },
    },
    'warden.b3': { pace: (R, u, q) => 1 - 0.375 * q.p * (1 - u.hp / u.max) },
    'warden.b4': { kill: (R, u) => (R.fix(u, 0.12), (u.cool = {})) },
    /* ---------- Jasper ---------- */
    'archer.s0': { init: (R) => (R.far += 2) },
    'archer.s1': { trap: (R, u, q) => (q.t = R.t + 6), out: (R, u, q, e, c) => q.t > R.t && (c.v *= 1 + 0.25 * q.p) },
    'archer.s2': {
      palsave(R, u, q, e, by) {
        if (q.used || !by || by.gone) return false;
        q.used = 1;
        R.e('shot', { a: u.id, x: by.px, y: by.py, c: 'arrow', to: by.id });
        R.pend(0.3, () => R.hurt(by, u.atk * 6 * q.p, u, 'big', 'Told you'));
        return false;
      },
    },
    'archer.a0': { init: (R, u) => (u.cd *= 1.4), out: (R, u, q, e, c) => (c.v *= 1 + 1.1 * q.p) },
    'archer.a1': { out: (R, u, q, e, c) => (q.n = (q.n || 0) + 1) % 4 === 0 && ((c.v *= 1 + 0.8 * q.p), (c.tag = 'Weak spot')) },
    'archer.a2': {
      hit(R, u, q, e) {
        const L = hyp(e, u) || 1,
          dx = (e.px - u.px) / L,
          dy = (e.py - u.py) / L;
        R.foesAll().forEach((o) => {
          const a = o.px - e.px,
            b = o.py - e.py,
            f = a * dx + b * dy;
          if (o !== e && o.awake && f > 0 && f < 4 && Math.abs(a * dy - b * dx) < 0.8) R.hurt(o, u.atk * 0.8 * q.p, u);
        });
      },
    },
    'archer.a3': { out: (R, u, q, e, c) => !near(R, u, 3).length && (c.v *= 1 + 0.7 * q.p) },
    'archer.a4': { out: (R, u, q, e, c) => (q.n = (q.n || 0) + 1) % 11 === 0 && ((c.v *= 10), (c.tag = 'Eleven!')) },
    'archer.b0': { hit: (R, u, q, e) => (q.id === e.id ? (q.n = min(10, q.n + 1)) : ((q.id = e.id), (q.n = 0))), pace: (R, u, q) => 1 / (1 + 0.04 * q.p * (q.n || 0)) },
    'archer.b1': {
      hit(R, u, q, e) {
        const o = R.foesAll().find((f) => f !== e && f.awake && !f.hidden && man(f, e) <= 3.5);
        if (o) R.pend(0.15, () => (R.e('shot', { a: e.id, x: o.px, y: o.py, c: 'arrow', to: o.id, late: 1 }), R.hurt(o, u.atk * 0.5 * q.p, u)));
      },
    },
    'archer.b2': { kill: (R, u, q) => near(R, u, 8).slice(0, 2).forEach((e, i) => R.pend(0.2 + i * 0.1, () => (R.e('shot', { a: u.id, x: e.px, y: e.py, c: 'arrow', to: e.id }), R.hurt(e, u.atk * q.p, u)))) },
    'archer.b3': { fight: (R, u, q) => (q.s = new Set()), hit: (R, u, q, e) => (q.s = q.s || new Set()).add(e.id), pace: (R, u, q) => 1 / (1 + 0.09 * q.p * min(8, q.s ? q.s.size : 0)) },
    'archer.b4': { fight: (R, u, q) => (q.t = R.t + 5), pace: (R, u, q) => (q.t > R.t ? 0.5 : 1) },
    /* ---------- Jon ---------- */
    'lamp.s0': { init: (R) => (R.far += 1.5) },
    'lamp.s1': { calm: (R) => (R.jogT = R.t + 10) },
    'lamp.s2': { out: (R, u, q, e, c) => (R.F.dark || !R.lit(u)) && (c.v *= 1 + 0.4 * q.p) },
    'lamp.a0': { init: (R, u, q) => (u.wide = (u.wide || 0) + 0.8 * q.p) },
    'lamp.a1': { sec: (R, u, q, f) => f && R.foesAll().filter((e) => e.burn > R.t).forEach((e) => R.foesAll().forEach((o) => o !== e && o.awake && !(o.burn > R.t) && man(o, e) < 1.3 && R.r() < q.p && R.burnIt(o, 3))) },
    'lamp.a2': { out: (R, u, q, e, c) => q.on && (c.v *= 1.6), cast: (R, u, q) => ((q.on = (q.n = (q.n || 0) + 1) % 4 === 0), q.on && R.tell(u, 'Ta-da!'), q.on ? 1.8 : 1) },
    'lamp.a3': { init: (R, u) => (u.ember = 5) },
    'lamp.a4': { cast: (R, u, q) => ((q.n = min(20, (q.f === R.fightN ? q.n : 0) + 1)), (q.f = R.fightN), 1), out: (R, u, q, e, c) => (c.v *= 1 + 0.1 * (q.n || 0)) },
    'lamp.b0': { init: (R) => (R.friend = 1) },
    'lamp.b1': { pal: (R, u, q, e, by, c) => by && R.lit(by) && (c.v *= 1 - 0.2 * q.p), inn: (R, u, q, by, c) => by && R.lit(by) && (c.v *= 1 - 0.2 * q.p) },
    'lamp.b2': { init: (R) => (R.flareK = 2), sec: (R, u, q) => R.heroes().forEach((h) => R.flares.some((f) => hypot(f.x - h.px, f.y - h.py) <= f.r) && R.fix(h, 0.02 * q.p, 1)) },
    'lamp.b3': { fight: (R, u, q) => R.pend(0.3, () => near(R, R.bearer || u, R.radius()).forEach((e) => R.stunIt(e, 1.5 * q.p))) },
    'lamp.b4': { pdeal: (R, u, q, by, e, c) => (c.v *= 1.2), init: (R) => (R.healK *= 1.2) },
    /* ---------- Luka ---------- */
    'bell.s0': { fight: (R, u) => R.bearer && R.heroes().forEach((h) => hyp(h, R.bearer) > 4.5 && R.free(R.bearer.px, R.bearer.py + 1) && R.jumpTo(h, R.bearer.px + (h.slot % 2 ? 0.8 : -0.8), R.bearer.py + (h.slot % 3 ? 0.9 : -0.9), 0.35)) },
    'bell.s1': { toll: (R, u) => R.foesAll().forEach((e) => man(e, u) < 15 && (e.mark = R.t + 6)) },
    'bell.s2': {
      pal(R, u, q, e, by, c) {
        if (q.t > R.t && q.e === e) c.v *= 0.5;
        else if (e.hp < e.max * 0.3 && !(q.cd > R.t)) (q.e = e), (q.t = R.t + 4), (q.cd = R.t + 14), R.tell(e, 'Buddy system!');
      },
    },
    'bell.a0': {
      fight(R, u, q) {
        const has = (k) => u.fx.some((x) => x.k === 'bell.a' + k),
          n = has(4) ? 3 : has(1) ? 2 : 1,
          l = LS.shuffle(R.r, ['Faster!', 'Tougher!', 'Stronger!']).slice(0, n);
        R.rulesOn = Object.fromEntries(l.map((k) => [k, 0.6 + 0.4 * q.p]));
        R.rulesT = R.t + (has(1) || has(4) ? 999 : 10);
        R.tell(u, 'New rule: ' + l.join(' '));
      },
      calm: (R) => (R.rulesT = 0),
    },
    'bell.a1': {},
    'bell.a2': { fight: (R, u, q) => R.heroes().forEach((h) => R.charge(h, 30 * q.p)) },
    'bell.a3': { ev: 10, go: (R, u, q) => { const e = strongest(near(R, u, 7)); if (!e) return false; R.stunIt(e, 3 * q.p); R.tell(e, 'Because I said so'); } },
    'bell.a4': {},
    'bell.b0': { toll: (R, u, q, l) => l.forEach((e) => R.hurt(e, u.atk * 1.4 * q.p, u, null, 'LOUD')) },
    'bell.b1': { toll: (R, u, q, l) => l.forEach((e) => (e.crack = R.t + 8)) },
    'bell.b2': { toll: (R, u, q, l) => { if (q.t > R.t) return; q.t = R.t + 3; R.pend(0.9, () => { if (u.out) return; const m = l.filter((e) => !e.gone); R.e('ring', { id: u.id, x: u.px, y: u.py, r: 2.4 }); m.forEach((e) => R.stunIt(e, 0.9 * q.p)); R.on('toll', u, m); }); } },
    'bell.b3': { toll: (R, u, q, l) => R.heroes().forEach((h) => R.fix(h, min(0.1, 0.02 * l.length) * q.p, 1)) },
    'bell.b4': { init: (R, u) => (u.wideBell = 6) },
    /* ---------- Liam ---------- */
    'dancer.s0': { mv: () => 1.25, cc: (R, u, q, k) => k === 'slow' },
    'dancer.s1': { init: (R) => (R.bonus = (R.bonus || 0) + 1) },
    'dancer.s2': { cc: (R, u, q, k) => ['sleep', 'blind', 'sad'].includes(k), out: (R, u, q, e, c) => R.F.dark && (c.v *= 1.2) },
    'dancer.a0': { hit: (R, u, q, e, c) => c.back && (u.safe = R.t + 1 * q.p) },
    'dancer.a1': { ev: 6, go: (R, u, q) => (u.hideT = R.t + 3 * q.p) },
    'dancer.a2': { kill: (R, u) => (u.cool.step = 0) },
    'dancer.a3': { ev: 8, go: (R, u) => { const e = strongest(near(R, u, 2)); if (!e) return false; e.crack = R.t + 8; e.weakT = R.t + 8; R.tell(e, 'Mine!'); } },
    'dancer.a4': { stepped: (R, u) => { const l = near(R, u, 4).filter((e) => e.id !== u.tg)[0]; if (l) R.pend(0.3, () => !l.gone && (R.e('bonk', { x: l.px, y: l.py }), R.hurt(l, u.atk * 1.9, u, null, 'Back'))); } },
    'dancer.b0': { hit: (R, u, q) => ((q.n = min(10, (q.t > R.t ? q.n : 0) + 1)), (q.t = R.t + 3)), pace: (R, u, q) => (q.t > R.t ? 1 / (1 + 0.06 * q.p * q.n) : 1) },
    'dancer.b1': { ev: 7, go: (R, u, q) => { const l = near(R, u, 2); if (!l.length) return false; u.tant = R.t + 3; R.e('slam', { x: u.px, y: u.py, r: 2 }); R.tell(u, 'No no no no!'); l.forEach((e) => R.hurt(e, u.atk * 1.3 * q.p, u, null, 'Kick')); } },
    'dancer.b2': { cc: (R, u, q, k) => ['stun', 'slow', 'grab', 'push'].includes(k) },
    'dancer.b3': { pal: (R, u, q, e, by, c) => by && man(by, u) <= 3 && (c.v *= 1 - 0.25 * q.p), inn: (R, u, q, by, c) => by && man(by, u) <= 3 && (c.v *= 1 - 0.25 * q.p) },
    'dancer.b4': { save: (R, u, q) => { if (q.t > R.t) return (u.hp = 1), true; if (!once(R, q)) return false; q.t = R.t + 6; u.hp = 1; R.tell(u, 'NO!'); return true; } },
    /* ---------- Lukrecia ---------- */
    'mender.s0': { sec: (R, u, q, f) => !f && R.heroes().forEach((h) => R.fix(h, 0.012 * q.p, 1)) },
    'mender.s1': { init: (R, u) => (u.m.hide = 1) },
    'mender.s2': { init: (R) => (R.bless.nose = 1) },
    'mender.a0': { mend: (R, u, q, p, c) => { const over = c.v - (p.max - p.hp); if (over > 0) p.shield = max(p.shield, min(p.max * 0.2, p.shield + over * q.p)); } },
    'mender.a1': { mended: (R, u, q, p) => (p.gent = R.t + 3), pal: (R, u, q, e, by, c) => e.gent > R.t && (c.v *= 1 - 0.15 * q.p) },
    'mender.a2': { mended: (R, u, q, p, v) => { const o = R.heroes().filter((h) => h !== p && h.hp < h.max && man(h, u) <= 6).sort((a, b) => a.hp / a.max - b.hp / b.max)[0]; if (o) R.fix(o, (v * 0.6 * q.p) / o.max); } },
    'mender.a3': { init: (R, u) => (u.revs = 3) },
    'mender.a4': { palsave: (R, u, q, e) => { const s = (q.s = q.s || {}); if (e.late || s[e.id] === R.fightN) return !!e.late; s[e.id] = R.fightN; e.late = R.t + 3; e.hp = 1; R.tell(e, 'Not yet'); return true; } },
    'mender.b0': { mended: (R, u, q) => R.glow(u, 1.1 * q.p) },
    'mender.b1': { fight: (R, u, q) => (q.n = (q.n || 0) + 1) % 2 && R.pend(1, () => { const e = R.foesAll().filter((m) => m.awake && !m.named && !MON[m.type].big && !m.egg && man(m, u) < 9).sort((a, b) => a.hp - b.hp)[0]; if (e) (e.gone = true), (e.goneT = R.t), R.e('home', { id: e.id, x: e.px, y: e.py }), R.tell(e, 'Goes home'); }) },
    'mender.b2': { hit: (R, u, q, e) => (e.weakT = R.t + 3), init: (R, u) => (u.bright = 1) },
    'mender.b3': { init: (R) => R.traps.forEach((t) => (t.fired = t.seen = true)) },
    'mender.b4': { out: (R, u, q, e, c) => party(R) < 0.5 && (c.v *= 3), init: (R, u) => (u.stand = 1) },

    /* ---------- Rare extras ---------- */
    Bouncing: { hit: (R, u, q, e) => (q.n = (q.n || 0) + 1) % 4 === 0 && FX['archer.b1'].hit(R, u, { p: 1.4 }, e) },
    Warm: { hit: (R, u, q, e) => !e.gone && R.burnIt(e, 3) },
    Chilly: { hit: (R, u, q, e) => !e.gone && (e.chill = max(e.chill, R.t + 1)) },
    Heavy: { hit: (R, u, q, e) => !e.gone && R.r() < 0.1 && R.stunIt(e, 1) },
    Sneaky: { out: (R, u, q, e, c) => c.back && (c.v *= 1.3) },
    Greedy: { kill: (R) => (R.gold += Math.round(1 + R.f * 0.12)) },
    Eager: { fight: (R, u, q) => (q.on = 1), out: (R, u, q, e, c) => q.on && ((q.on = 0), (c.v *= 3)) },
    Patient: { out: (R, u, q, e, c) => (c.v *= 1 + min(0.3, 0.01 * (R.t - R.fightT))) },
    Tidy: { out: (R, u, q, e, c) => e.hp < e.max * 0.3 && (c.v *= 1.4) },
    Brave: { out: (R, u, q, e, c) => (e.named || MON[e.type].big) && (c.v *= 1.25) },
    Lively: { init: (R, u) => (u.rk = (u.rk || 1) * 1.25) },
    'Night-loving': { out: (R, u, q, e, c) => R.F.dark && (c.v *= 1.3) },
    Prickly: { struck: (R, u, q, by) => by && !by.gone && by.range === 1 && R.hurt(by, u.atk * 0.35, u, 'Prickly') },
    Cosy: { sec: (R, u, q, f) => !f && R.fix(u, 0.01, 1) },
    Padded: { inn: (R, u, q, by, c) => c.src === 'Spikes' && (c.v *= 0.4) },
    Lucky: { inn: (R, u, q, by, c) => R.r() < 0.1 && (c.v = 0) },
    Stubborn: { inn: (R, u, q, by, c) => u.hp < u.max * 0.3 && (c.v *= 0.7) },
    Glowing: { init: (R, u) => (u.m.light = (u.m.light || 0) + 1.8) },
    Quiet: { init: (R, u) => (u.m.hide = 1) },
    Fireproof: { inn: (R, u, q, by, c) => c.src === 'Fire' && (c.v *= 0.3) },
    Woolly: { cc: (R, u, q, k) => k === 'slow' || k === 'ice' },
    Generous: { got: (R, u, q, by, c) => { const o = R.heroes().find((h) => h !== u && man(h, u) <= 2 && h.hp < h.max); if (o && !q.busy) (q.busy = 1), R.fix(o, (c.v * 0.3) / o.max, 1), (q.busy = 0); } },
    Quick: { mv: () => 1.25 },
    'Tall-collared': { cc: (R, u, q, k) => k === 'mute' },
    Compass: { init: (R) => (R.far += 1) },
    Whistle: { ppace: (R, u, q, h) => (man(h, u) <= 2.5 ? 0.94 : 1) },
    Button: { init: (R, u) => (u.m.gold = (u.m.gold || 0) + 0.3) },
    'Magnifying glass': { init: (R, u) => (u.m.spot = 1) },
    'Friendship bracelet': { out: (R, u, q, e, c) => (c.v *= 1 + 0.04 * (R.heroes().length - 1)) },
    Sweet: { struck: (R, u, q) => !q.used && u.hp < u.max / 2 && u.hp > 0 && ((q.used = 1), R.fix(u, 0.2)) },
    Marble: { inn: (R, u, q, by, c) => by && !(q.t > R.t) && ((q.t = R.t + 8), (c.v = 0)) },
    'Candle stub': { init: (R) => (R.unDark = max(R.unDark, 0.5)) },
    'Old key': { init: (R) => (R.bonus = (R.bonus || 0) + 0.5) },
    Feather: { init: (R, u) => (u.feather = 1) },
    Ember: { init: (R) => (R.burnK = 2) },
    'Tiny drum': { kill: (R, u) => R.charge(u, 8) },

    /* ---------- Legendary ---------- */
    'The Handsome Bucket': { init: (R, u) => (u.bait = 1), inn: (R, u, q, by, c) => (c.v *= 0.75) },
    'Tuesday’s Sandwich': { struck: (R, u, q) => u.hp > 0 && u.hp < u.max * 0.35 && once(R, q) && (R.fix(u, 1), R.tell(u, 'Sandwich!')) },
    Door: { fight: (R, u, q) => (q.t = R.t + 5), inn: (R, u, q, by, c) => by && q.t > R.t && (c.v = 0) },
    Dennis: { init: (R, u) => (u.cd *= 2), out: (R, u, q, e, c) => (c.v *= 1.7), hit: (R, u, q, e) => !e.gone && R.stunIt(e, 1.5) },
    'The Bigger Half': { got: (R, u, q, by, c) => { const o = R.heroes().filter((h) => h !== u).sort((a, b) => a.hp / a.max - b.hp / b.max)[0]; if (o && !q.busy) (q.busy = 1), R.fix(o, min(0.25, c.v / o.max)), (q.busy = 0); } },
    'Complaint Bow': { out: (R, u, q, e, c) => { if (!(q.t > R.t)) (q.t = R.t + 5), (c.v *= 1.5 + 0.5 * (q.n = ((q.n || 0) + 1) % 3)), (c.tag = 'And another thing'); } },
    'Arrow That Comes Back': { hit: (R, u, q, e) => R.pend(0.45, () => !e.gone && (R.e('shot', { a: e.id, x: u.px, y: u.py, c: 'arrow', to: u.id, late: 1 }), R.hurt(e, u.atk * 0.55, u))) },
    Earplugs: { cc: (R, u, q, k) => k === 'mute' || k === 'stun', out: (R, u, q, e, c) => (c.v *= 1 + 0.05 * (R.heroes().length - 1)) },
    'Gregory’s Nest': { ev: 1.4, go: (R, u) => { const e = R.foesAll().find((m) => m.id === u.tg && !m.gone); if (!e) return false; R.e('peck', { x: e.px, y: e.py }); R.hurt(e, u.atk * 0.4, u, null, 'Peck'); } },
    'Do Not Disturb': { out: (R, u, q, e, c) => { const n = R.heroes().filter((h) => h !== u && man(h, u) <= 1.8); if (n.some((h) => h.type === 'dancer')) c.v *= 1.8; else if (!n.length) c.v *= 1.6; } },
    'Matchstick, Large': { init: (R, u) => (u.wide = (u.wide || 0) + 1.3), cast: (R, u) => (R.hurt(u, u.max * 0.012, null, 'Fire'), 1), out: (R, u, q, e, c) => (c.v *= 1.15) },
    'Humphrey’s Hat': { fight: (R, u, q) => { if (q.used) return; const e = near(R, u, 12).filter((m) => !MON[m.type].boss && !m.named).sort((a, b) => b.max - a.max)[0]; if (!e || e.max < R.mhp * 90) return; q.used = 1; e.tame = R.t + 10; R.tell(e, 'Nice hat'); } },
    'Pocket Sunrise': { fight: (R, u, q) => { if (q.used || !near(R, u, 12).length) return; q.used = 1; R.flares.push({ x: u.px, y: u.py, r: 11, until: R.t + 10 }); R.e('sun', { x: u.px, y: u.py }); near(R, u, 11).forEach((e) => R.dazzle(e)); } },
    'Loud Trousers': { cast: (R, u) => (near(R, u, 2.5).forEach((e) => R.stunIt(e, 0.6)), 1) },
    'Song Sheet': { init: (R) => R.u.forEach((h) => !h.team && (h.rk = (h.rk || 1) * (h.type === 'archer' ? 1.5 : 1.3))) },
    'Rule Book, Volume Nine': { init: (R) => { const k = R.fl.id % 4; if (k === 0) R.partyOut *= 1.12; else if (k === 1) R.partyIn *= 0.9; else if (k === 2) R.healK *= 1.25; else R.u.forEach((h) => !h.team && (h.rk = (h.rk || 1) * 1.25)); } },
    'The Very Official Whistle': { anybig: (R) => (R.bigUp = R.t + 6), pdeal: (R, u, q, by, e, c) => c.src === 'big' && R.bigUp > R.t && (c.v *= 1.3) },
    'Crown, Second Best': { inn: (R, u, q, by, c) => (c.v *= 0.8), pal: (R, u, q, e, by, c) => man(e, u) <= 2 && (c.v *= 0.8) },
    Doorbell: {
      // between fights only, so whoever answers really does come alone
      sec: (R, u, q, f) => {
        if (f) return (q.t = R.t + 6);
        if (q.t > R.t) return;
        const e = R.foesAll().filter((m) => !m.awake && !m.hidden && !m.named && !MON[m.type].big && hyp(m, u) < 16).sort((a, b) => hyp(a, u) - hyp(b, u))[0];
        q.t = R.t + 12;
        if (e) (e.awake = true), (e.mark = R.t + 20), (e.crack = R.t + 25), (e.weakT = R.t + 25), R.tell(u, 'Ding dong');
      },
      out: (R, u, q, e, c) => (c.v *= 1.25),
    },
    'Papa’s Hat': { save: (R, u, q) => once(R, q) && ((u.hp = u.max * 0.15), (u.safe = R.t + 5), R.tell(u, 'Hat!'), true) },
    'The Other Spoon': { hit: (R, u, q, e) => !e.gone && R.pend(0.15, () => !e.gone && R.hurt(e, u.atk * 0.75, u, null, 'Spoon two')) },
    Frog: { ev: 6, go: (R, u) => { const e = near(R, u, 4).filter((m) => !m.named && !MON[m.type].big && m.hp < R.mhp * 55).sort((a, b) => b.hp - a.hp)[0]; if (!e) return false; R.tell(e, 'Frog!'); R.hurt(e, 1e6, u, null, 'Gulp'); } },
    'Big Boots': { sec: (R, u, q, f) => f && near(R, u, 2).forEach((e) => ((e.wet = R.t + 4), (e.slow = R.t + 1.5))) },
    Blanket: { ev: 7, go: (R, u, q) => ((u.hideT = u.safe = R.t + 2), (q.on = 1)), out: (R, u, q, e, c) => q.on && ((q.on = 0), (c.v *= 3), (c.tag = 'Boo')) },
    Sticky: { hit: (R, u, q, e, c) => { const o = near(R, e, 2.2).filter((m) => m !== e)[0]; if (o) R.hurt(o, c.v * 0.5, u, null, 'Stuck'); } },
    'A Normal Hat': { init: (R, u) => (u.m.hide = 1), fight: (R, u, q) => (q.on = 1), mend: (R, u, q, p, c) => q.on && ((q.on = 0), (c.v *= 3)) },
    'Overflowing Teacup': { mend: (R, u, q, p, c) => { const over = c.v - (p.max - p.hp), o = over > 0 && R.heroes().filter((h) => h !== p).sort((a, b) => a.hp / a.max - b.hp / b.max)[0]; if (o) R.fix(o, over / o.max); } },
    'Unsent Letter': { dn: (R) => R.heroes().forEach((h) => R.fix(h, 0.3)) },
    'Borrowed Star': { mended: (R, u) => R.glow(u, 1.5) },
    'Instructions for Humans': { mend: (R, u, q, p, c) => (c.v *= 1.25) },

    /* ---------- Ancient, one from each boss ---------- */
    'Wick’s Snuffer': { ev: 12, go: (R, u) => { const e = strongest(near(R, u, 8)); if (!e) return false; e.plain = R.t + 6; e.crack = R.t + 6; R.tell(e, 'Snuffed'); } },
    'Barley’s Ladle': { mended: (R, u, q, p, v) => R.heroes().forEach((h) => h !== p && R.fix(h, (v * 0.12) / h.max, 1)), got: (R, u, q, by, c) => !by || by === u || R.heroes().forEach((h) => h !== u && R.fix(h, (c.v * 0.12) / h.max, 1)) },
    'Posy’s Satchel': { got: (R, u, q, by, c) => { if (q.busy) return; const o = R.heroes().filter((h) => h !== u).sort((a, b) => hyp(a, u) - hyp(b, u))[0]; q.busy = 1; if (o) R.fix(o, (c.v * 0.4) / o.max, 1); q.busy = 0; } },
    'Quill’s Spectacles': { init: (R) => (R.partyOut *= 1.1) },
    'The Quiet': { fight: (R) => (R.hushMon = R.t + 4) },
    'Silvie’s Mirror': { anybig: (R, u, q, who) => { if (q.used || who === u) return; q.used = 1; R.pend(2.4, () => !who.out && R.mode === 'fight' && ((who.rage = 100), (R.lastBig = -9), R.tell(u, 'Mirror!'))); } },
    'Five More Minutes': { last: (R, u, q) => { if (q.used) return false; q.used = 1; R.freeze = R.t + 3; R.u.forEach((h) => !h.team && ((h.out = false), (h.hp = h.max * 0.1), (h.next = R.t + 0.3))); R.e('minutes', { x: u.px, y: u.py }); return true; } },
    'Not Fine': { ppace: (R, u, q, h) => (man(h, u) <= 3 ? 1 - 0.42 * (1 - u.hp / u.max) : 1), inn: (R, u, q, by, c) => (c.v *= 1 - 0.3 * (1 - u.hp / u.max)) },
    'Supper Bell': { dn: (R, u, q, e) => { R.e('ring', { id: u.id, x: u.px, y: u.py, r: 5 }); R.heroes().forEach((h) => (h.shield = max(h.shield, h.max * 0.3))); } },

    /* ---------- Sets: two pieces, three pieces ---------- */
    'warden.set2': { init: (R, u) => ((u.max = Math.round(u.max * 1.2)), (u.hp = u.max)), sec: (R, u) => R.fix(u, 0.02, 1) },
    'warden.set3': { ev: 15, go: (R, u) => (R.tell(u, 'Lunch!'), R.heroes().forEach((h) => man(h, u) <= 4 && R.fix(h, 0.2))) },
    'archer.set2': { pace: () => 0.83 },
    'archer.set3': { ev: 3, go: (R, u) => { const l = near(R, u, 2); if (!l.length) return false; l.forEach((e) => !MON[e.type].big && R.push(e, u, 2)); } },
    'lamp.set2': { init: (R, u) => (u.wide = (u.wide || 0) + 0.45) },
    'lamp.set3': { anykill: (R, u, q, e) => { if (q.t > R.t) return; q.t = R.t + 0.4; R.e('boom', { x: e.px, y: e.py }); near(R, e, 2).forEach((m) => R.hurt(m, u.atk * 0.7, u, 'big', 'Pop')); } },
    'bell.set2': { init: (R, u) => (u.bellCd = 0.8) },
    'bell.set3': { cc: (R, u, q, k) => ['stun', 'sleep', 'blind', 'mute'].includes(k), palcc: (R, u, q, e, k) => ['stun', 'sleep', 'blind', 'mute'].includes(k) },
    'dancer.set2': { inn: (R, u, q, by, c) => by && R.r() < 0.2 && (c.v = 0) },
    'dancer.set3': { ev: 5, go: (R, u) => { const e = near(R, u, 5).filter((m) => !MON[m.type].big)[0]; if (!e) return false; R.stunIt(e, 2); R.tell(e, 'Bubble'); } },
    'mender.set2': { mend: (R, u, q, p, c) => (c.v *= 1.2) },
    'mender.set3': { palsave: (R, u, q, e) => R.goodT > R.t && ((e.hp = max(1, e.hp)), true), sec: (R, u, q, f) => f && party(R) < 0.45 && once(R, q) && ((R.goodT = R.t + 5), R.tell(u, 'Oh. Forgot.')) },

    /* ---------- blessings from the lantern ---------- */
    mothf: { init: (R) => (R.mothPals = 1) },
    early: { fight: (R, u, q) => R.charge(u, 20) },
    breakfast: { save: (R, u) => R.fightN <= 1 && !u.ate && ((u.ate = 1), (u.hp = u.max * 0.25), true) },
    temper: { dn: (R) => (R.angry = R.t + 10) },
    second: { dn: (R, u, q, e) => !R.secondUsed && ((R.secondUsed = 1), R.pend(1.5, () => e.out && R.up(e, 0.35))) },
    last: { dn: (R, u) => R.heroes().length === 1 && !R.lastUsed && ((R.lastUsed = 1), (R.lastT = R.t + 15), R.tell(u, 'The lantern flares!')) },
    magpie: { start: (R) => (R.bonus = (R.bonus || 0) + 1) },
    pockets: { start: (R) => (R.goldK *= 1.25) },
    shortcut: { start: (R) => (R.bless.nose = 1) },
    fdark: { start: (R) => (R.F.dark && ((R.unDark = 1), (R.goldK *= 1.3))) },
    dare: { start: (R) => ((R.monOut *= 1.15), (R.goldK *= 2), (R.bonus = (R.bonus || 0) + 1)) },
    heavy: { start: (R) => ((R.far -= 2), (R.partyOut *= 1.2)) },
    glass: { init: (R, u) => ((u.max = Math.round(u.max * 0.88)), (u.hp = u.max), (u.rk = (u.rk || 1) * 1.8)) },
    /* ---------- blessings from the people they woke up ---------- */
    w10a: { pfight: (R) => (R.f >= 50 || R.fightN <= 1) && R.pend(0.2, () => near(R, R.bearer || R.u[0], 12).forEach((e) => R.stunIt(e, 1.6))) },
    w10b: { start: (R) => (R.unDark = 1) },
    w20a: { init: (R, u) => (u.shield = u.max * 0.1) },
    w20b: { sec: (R, u, q, f) => !f && u === R.bearer && !R.lunch && R.left().seen > 45 && ((R.lunch = 1), R.tell(u, 'Packed lunch'), R.heroes().forEach((h) => R.fix(h, 0.25))) },
    w30a: { start: (R) => (R.bonus = (R.bonus || 0) + 1) },
    w30b: { pfight: (R) => (R.post = {}), inn: (R, u, q, by, c) => by && by.range > 1 && R.post && !R.post[u.id] && ((R.post[u.id] = 1), R.hurt(by, c.v * 1.5, u, 'Post', 'Returned'), (c.v = 0)) },
    w40a: { start: (R) => { for (let y = 0; y < R.H; y++) for (let x = 0; x < R.W; x++) if ((x >> 2) + (y >> 2) & 1) R.known[R.K(x, y)] = 1; } },
    w40b: { deal: (R, u, q, e, c) => (c.v *= 1 + min(0.24, 0.016 * (R.t - R.fightT))) },
    w50a: { start: (R) => (R.monCd = 1.7) },
    w50b: { toll: (R) => R.heroes().forEach((h) => R.charge(h, 5)) },
    w60a: { pfight: (R) => (R.mir = 0), sec: (R, u, q, f) => { if (!f || u !== R.bearer || R.mir) return; R.mir = R.t; const a = R.heroes().sort((x, y) => y.atk - x.atk)[0]; R.tell(a, 'Reflection'); for (let i = 1; i <= 6; i++) R.pend(i * 1.3, () => { const e = R.mode === 'fight' && near(R, a, 6)[0]; if (e && !a.out) R.e('shot', { a: a.id, x: e.px, y: e.py, c: 'spark', to: e.id }), R.hurt(e, a.atk * 0.8, a, 'Mirror'); }); } },
    w60b: { start: (R) => (R.F.traps ? R.traps.forEach((t) => (t.seen = true)) : 0, (R.bonus = (R.bonus || 0) + 0.5)) },
    w70a: { start: (R) => { const g = R.u.filter((m) => m.team && !m.named && !MON[m.type].big); if (!g.length) return; const k = g[Math.floor(R.r() * g.length)].group; g.forEach((m) => m.group === k && ((m.gone = true), (m.goneT = -9))); } },
    w70b: { init: (R, u) => (u.rage = 100) },
    w80a: { got: (R, u, q, by, c) => u.hp < u.max / 2 && (c.v *= 1.25) },
    w80b: { anybig: (R, u, q, who) => { if (u !== R.heroes()[0]) return; const l = (R.bigL = (R.bigL || []).filter((t) => t > R.t - 6)); l.push(R.t); if (l.length >= 3) { R.bigL = []; const h = R.heroes().filter((x) => x !== who).sort((a, b) => b.rage - a.rage)[0]; if (h) (h.rage = 100), R.tell(h, 'Everybody sing!'); } } },
    w90a: { start: (R) => { for (let k = 0; k < R.known.length; k++) if ((((k % R.W) >> 3) + (((k / R.W) | 0) >> 3)) & 1) R.known[k] = 1; } },
    w90b: { start: (R) => (R.ccMax = 2) },
  };

  /* ---------- monsters. act(hs): called when it is their turn; true means the turn is used ---------- */
  // is move k ready? If so it starts to rest for s seconds
  const rdy = (R, u, k, s, first = s * 0.5) => {
    if (u.cool[k] === undefined) u.cool[k] = R.t + first * (0.7 + R.r() * 0.5);
    if (u.cool[k] > R.t || u.plain > R.t || R.hushMon > R.t) return false;
    u.cool[k] = R.t + s * R.monCd;
    return true;
  };
  const rnd = (R, l) => l[Math.floor(R.r() * l.length)];
  const wait = (R, u, s) => ((u.next = R.t + s), (u.wp = null), true);
  // a skill borrowed from a hero
  function borrow(R, u, job, hs) {
    if (job === 'dancer' && rdy(R, u, 'step', 5, 2)) {
      const h = hs.slice().sort((a, b) => a.max - b.max)[0];
      const x = h.px - h.face[0],
        y = h.py - h.face[1];
      if (R.free(x, y)) return R.jumpTo(u, x, y, 0.15), R.e('step', { id: u.id, x0: u.px, y0: u.py, x, y }), wait(R, u, 0.3);
    }
    if (job === 'bell' && rdy(R, u, 'toll', 9, 4) && hs.some((h) => man(h, u) < 2.6)) {
      R.e('ring', { id: u.id, x: u.px, y: u.py, r: 2.6 });
      hs.forEach((h) => man(h, u) < 2.6 && R.cc(h, 'stun', 1));
      return wait(R, u, 0.7);
    }
    if (job === 'lamp' && rdy(R, u, 'fire', 6, 3)) {
      const h = rnd(R, hs);
      R.e('shot', { a: u.id, x: h.px, y: h.py, c: 'fire', to: h.id });
      R.pend(0.5, () => (R.e('boom', { x: h.px, y: h.py }), hs.forEach((o) => !o.out && man(o, h) < 1.3 && R.strike(u, o, 0.8))));
      return wait(R, u, 1);
    }
    if (job === 'archer' && rdy(R, u, 'shot', 3, 1)) {
      const h = rnd(R, hs);
      R.e('shot', { a: u.id, x: h.px, y: h.py, c: 'arrow', to: h.id });
      R.pend(0.4, () => !h.out && R.strike(u, h, 0.8));
      return wait(R, u, 0.8);
    }
    if (job === 'mender' && u.hp < u.max * 0.7 && rdy(R, u, 'heal', 7, 3)) {
      const v = u.max * 0.12;
      u.hp = min(u.max, u.hp + v);
      R.e('heal', { id: u.id, x: u.px, y: u.py, v: Math.round(v) });
      return wait(R, u, 0.8);
    }
    return false;
  }
  const JOBS = Object.keys(HEROES);
  const blast = (R, u, r, mul, name) => {
    R.e('boom', { x: u.px, y: u.py, big: 1 });
    R.heroes().forEach((h) => man(h, u) <= r && R.strike(u, h, mul));
    R.foesAll().forEach((e) => e !== u && e.awake && !MON[e.type].boss && man(e, u) <= r && R.hurt(e, u.atk * mul * 3, null, name));
  };
  const MOB = {
    doormat: { hit: (R, u, q, h) => rdy(R, u, 'trip', 6, 0) && R.grab(u, h, 2) },
    hanger: { hit: (R, u, q, h) => !h.grab && rdy(R, u, 'wrap', 6, 0) && R.grab(u, h, 3.5) },
    brolly: {
      sec: (R, u, q) => (q.shut = (q.n = (q.n || 0) + 1) % 5 > 2),
      inn: (R, u, q, by, c) => by && !q.shut && !(by.type && R.behind(by, u)) && !(u.stun > R.t) && ((c.v *= 0.3), (c.tag = 'Umbrella')),
    },
    boiler: {
      act(R, u, q) {
        if (u.hp > u.max / 2 && !q.boom) return false;
        if (!q.boom) {
          q.boom = R.t + 2;
          R.e('warn', { x: u.px, y: u.py, r: 2.4, d: 2, id: u.id });
          R.tell(u, 'Wheeeee!');
        }
        if (R.t >= q.boom) {
          blast(R, u, 2.4, 1.6, 'Boilover');
          R.hurt(u, 1e6, null, 'Boom');
        }
        return wait(R, u, 0.2);
      },
    },
    fork: { out: (R, u, q, h, c) => { h.forks = h.forkT > R.t ? min(16, h.forks + 1) : 1; h.forkT = R.t + 5; c.v *= 1 + 0.05 * h.forks; } },
    dough: {
      inn(R, u, q, by, c) {
        if (!by || q.split || u.burn > R.t || HEROES[by.type] === undefined || by.type === 'lamp' || (u.gen || 0) >= 2 || c.v >= u.hp) return;
        q.split = 1;
        const b = R.spawn('dough', u.px + 0.8, u.py, u.group);
        if (!b) return;
        u.max = Math.round(u.max * 0.55);
        u.hp = min(u.hp, u.max);
        b.hp = b.max = u.max;
        b.gen = u.gen = (u.gen || 0) + 1;
        b.big1 = u.big1 = 0.8;
        q.split = 0;
        q.t = R.t + 2;
        R.tell(u, 'Split!');
      },
    },
    paper: {
      hit(R, u, q, h) {
        h.cuts = h.cutT > R.t ? min(8, h.cuts + 1) : 1;
        h.cutT = R.t + 5;
        const a = R.r() * 6.28;
        u.back = { x: h.px + Math.cos(a) * 3, y: h.py + Math.sin(a) * 3, t: R.t + 1 };
      },
    },
    origami: {
      ev: 6,
      go(R, u, q) {
        q.k = ((q.k === undefined ? -1 : q.k) + 1) % 4;
        u.form = q.k;
        u.fly = q.k === 1 ? 1 : 0;
        if (!u.fly && !R.free(u.px, u.py)) u.fly = 1;
        R.tell(u, ['Bear', 'Crane', 'Hedgehog', 'Bad giraffe'][q.k]);
      },
      out: (R, u, q, h, c) => (c.v *= q.k === 0 ? 1.5 : q.k === 3 ? 0.5 : 1),
      inn: (R, u, q, by, c) => { if (q.k === 1 && by && by.range === 1) c.v *= 0.6; if (q.k === 2 && by && by.range === 1) R.hurt(by, u.atk * 0.45, null, 'Hedgehog'); },
    },
    blot: { die: (R, u) => R.heroes().forEach((h) => man(h, u) <= 2.2 && R.cc(h, 'blind', 3)) },
    shush: {
      act(R, u, q, hs) {
        if (!rdy(R, u, 'shh', 7, 2)) return false;
        const h = hs.filter((x) => man(x, u) < 7).sort((a, b) => b.rage - a.rage)[0];
        if (!h) return false;
        R.aim(u, h);
        R.e('shot', { a: u.id, x: h.px, y: h.py, c: 'spit', to: h.id });
        R.cc(h, 'mute', 4);
        return wait(R, u, 1);
      },
    },
    pager: {
      act(R, u, q, hs) {
        if (hs.length < 2 || !rdy(R, u, 'swap', 7, 2)) return false;
        const a = hs.find((h) => h.type === 'warden') || hs[0],
          l = hs.filter((h) => h !== a),
          b = l.find((h) => h.type === 'lamp') || rnd(R, l),
          p = [a.px, a.py];
        if (R.iscc(a, 'push') || R.iscc(b, 'push')) return false;
        R.jumpTo(a, b.px, b.py, 0.25);
        R.jumpTo(b, ...p, 0.25);
        R.tell(a, 'Swapped!');
        return wait(R, u, 0.8);
      },
    },
    overdue: { sec: (R, u, q) => u.awake && (q.n = min(40, (q.n || 0) + 1)), out: (R, u, q, h, c) => (c.v *= 0.8 + 0.05 * (q.n || 0)) },
    snowman: { hit: (R, u, q, h) => { h.snow = h.snowT > R.t ? h.snow + 1 : 1; h.snowT = R.t + 12; R.cc(h, 'slow', 2); if (h.snow >= 5) (h.snow = 0), R.cc(h, 'ice', 2.5); } },
    icicle: {
      act(R, u, q, hs) {
        const h = hs.filter((x) => man(x, u) < 5 && hypot(x.vx, x.vy) < 0.6)[0];
        if (h && rdy(R, u, 'drop', 3.4, 1)) {
          const x = h.px,
            y = h.py;
          R.e('warn', { x, y, r: 0.9, d: 0.9 });
          R.pend(0.9, () => (R.e('drop', { x, y }), R.heroes().forEach((o) => hypot(o.px - x, o.py - y) < 0.9 && R.strike(u, o, 1))));
        }
        return wait(R, u, 0.4);
      },
    },
    muffle: { out: (R, u, q, h, c) => !q.used && ((q.used = 1), (c.v *= 2.6)) },
    copy: {
      act(R, u, q, hs) {
        if (!q.job) {
          q.job = hs.slice().sort((a, b) => hyp(a, u) - hyp(b, u))[0].type;
          u.copy = q.job;
          R.tell(u, 'I’m ' + HEROES[q.job].name + '!');
        }
        return borrow(R, u, q.job, hs);
      },
      inn: (R, u, q, by, c) => q.job === 'warden' && (c.v *= 0.72),
    },
    shard: { die: (R, u) => (R.e('warn', { x: u.px, y: u.py, r: 1.9, d: 0.4 }), R.pend(0.4, () => (R.e('drop', { x: u.px, y: u.py }), R.heroes().forEach((h) => man(h, u) <= 1.7 && R.hurt(h, u.atk * 0.55, null, 'Shardling'))))) },
    backward: {
      sec: (R, u, q) => ((q.n = (q.n || 0) + 1), (u.gold = q.n % 8 >= 4)),
      inn(R, u, q, by, c) {
        if (u.gold) c.v *= 1.8;
        else if (by) {
          const v = min(u.max - u.hp, c.v * 0.3);
          u.hp += v;
          c.v = 0;
          c.tag = 'Backwards';
        }
      },
    },
    star: {
      act(R, u, q, hs) {
        if (q.t) {
          if (R.t < q.t) return wait(R, u, 0.2);
          q.t = 0;
          R.e('sun', { x: u.px, y: u.py });
          hs.forEach((h) => man(h, u) <= 5 && R.los(h, u) && (R.strike(u, h, 0.8), R.cc(h, 'blind', 2), R.burnIt(h, 3)));
          return wait(R, u, 1.2);
        }
        if (!hs.some((h) => man(h, u) <= 5) || !rdy(R, u, 'nova', 9, 2)) return false;
        q.t = R.t + 3;
        R.e('warn', { x: u.px, y: u.py, r: 5, d: 3, id: u.id });
        return wait(R, u, 0.2);
      },
    },
    hopper: { act(R, u, q, hs) { if (!rdy(R, u, 'hop', 2.8, 0.5)) return false; const h = rnd(R, hs.filter((x) => hyp(x, u) < 9)); if (!h || !R.free(h.px, h.py)) return false; R.jumpTo(u, h.px + 0.4, h.py + 0.4, 0.4); R.pend(0.4, () => !h.out && !u.gone && (R.strike(u, h, 0.9), R.cc(h, 'stun', 0.5))); return wait(R, u, 0.9); } },
    yawner: { act(R, u, q, hs) { if (!rdy(R, u, 'yawn', 3.6, 1)) return false; R.tell(u, 'Yaaawn'); hs.forEach((h) => { if (man(h, u) > 4.5 || R.iscc(h, 'sleep')) return; h.yawn = h.yawnT > R.t ? h.yawn + 1 : 1; h.yawnT = R.t + 12; if (h.yawn >= 3) (h.yawn = 0), R.cc(h, 'sleep', 3.5); }); return wait(R, u, 1); } },
    balloon: { hit: (R, u, q, h) => !h.grab && !R.u.some((x) => x.grab) && rdy(R, u, 'lift', 9, 0) && R.grab(u, h, 5, 'lift') },
    jack: {
      act(R, u, q, hs) {
        if (!q.t) {
          q.t = R.t + 5;
          R.tell(u, '♪ ♫ ♪');
          R.e('warn', { x: u.px, y: u.py, r: 2.3, d: 5, id: u.id });
        } else if (R.t >= q.t) {
          q.t = 0;
          R.tell(u, 'POP!');
          R.e('slam', { x: u.px, y: u.py, r: 2.3 });
          hs.forEach((h) => man(h, u) <= 2.3 && (R.strike(u, h, 1.7), R.cc(h, 'stun', 0.6)));
          return wait(R, u, 1.6);
        }
        return wait(R, u, 0.2);
      },
    },
    floss: { sec: (R, u) => u.awake && R.heroes().forEach((h) => man(h, u) <= 2 && R.cc(h, 'slow', 1.5)), hit: (R, u, q, h) => rdy(R, u, 'glue', 6, 0) && R.grab(u, h, 2.2) },
    knock: { hit: (R, u, q, h) => !h.grab && rdy(R, u, 'shut', 9, 0) && R.grab(u, h, 4.5, 'shut') },
    neighbor: {
      act(R, u, q, hs) {
        const o = R.foesAll().filter((e) => e !== u && e.awake && e.hp < e.max * 0.9 && man(e, u) < 7).sort((a, b) => a.hp / a.max - b.hp / b.max)[0];
        if (o && rdy(R, u, 'cake', 3.2, 1)) {
          const v = Math.round(min(o.max - o.hp, o.max * (MON[o.type].big ? 0.02 : 0.16)));
          o.hp += v;
          R.e('heal', { id: o.id, x: o.px, y: o.py, v });
          return wait(R, u, 0.9);
        }
        return false;
      },
    },
    cat: { act(R, u, q, hs) { if (!rdy(R, u, 'wave', 4, 1)) return false; const h = hs.find((x) => x.id === q.last) || rnd(R, hs); h.luck = min(4, (h.luck || 0) + 1); h.luckT = R.t + 10; R.tell(h, 'Bad luck'); return wait(R, u, 0.9); }, inn: (R, u, q, by) => by && (q.last = by.id) },
    eater: {
      hit(R, u, q, h) {
        if (q.has || h !== R.bearer) return;
        q.has = 1;
        R.dim = max(R.dim, 3.5);
        R.e('snuff', { id: u.id, x: u.px, y: u.py });
        R.tell(u, 'Yum!');
        u.glow = 1;
      },
      act(R, u, q, hs) {
        if (!q.has) return false;
        const L = R.bearer || hs[0],
          a = Math.atan2(u.py - L.py, u.px - L.px) + (R.r() - 0.5),
          x = u.px + Math.cos(a) * 3,
          y = u.py + Math.sin(a) * 3;
        if (hyp(u, L) < 7 && R.free(x, y)) u.wp = [x, y];
        u.next = R.t + 0.4;
        return true;
      },
      die: (R, u, q) => q.has && ((R.dim = 0), R.e('flare', { x: u.px, y: u.py })),
    },
    creak: { hit: (R, u, q, h) => !h.grab && rdy(R, u, 'foot', 7, 0) && R.grab(u, h, 3) },
    stranger: { act(R, u, q, hs) { q.a = q.a || rnd(R, JOBS.slice(1)); q.b = q.b || rnd(R, JOBS.slice(1)); return borrow(R, u, q.a, hs) || borrow(R, u, q.b, hs); } },

    /* ---------- bosses ---------- */
    cook: {
      act(R, u, q, hs) {
        const low = u.hp < u.max * 0.3;
        if (low && !q.low) (q.low = 1), R.show(u, 'Still hungry');
        if (rdy(R, u, 'stir', low ? 7 : 10, 5)) {
          R.show(u, 'Stir');
          R.e('warn', { x: u.px, y: u.py, r: 6.5, r0: 2.1, d: 1.4 });
          R.pend(1.4, () => u.gone || (R.e('slam', { x: u.px, y: u.py, r: 6.5 }), R.heroes().forEach((h) => { const d = man(h, u); if (d > 2.1 && d < 6.5) R.strike(u, h, 0.95); })));
          return wait(R, u, 1.8);
        }
        if (rdy(R, u, 'pots', 15, 9)) {
          R.show(u, 'Order up');
          // two hot pots, right where two of them are standing
          hs.slice().sort((a, b) => hyp(b, u) - hyp(a, u)).slice(0, 2).forEach((h, i) => {
            const x = h.px, y = h.py, d = 1.3 + i * 0.5;
            R.e('warn', { x, y, r: 2, d });
            R.pend(d, () => u.gone || (R.e('slam', { x, y, r: 2 }), R.heroes().forEach((p) => hypot(p.px - x, p.py - y) < 2 && R.strike(u, p, 0.9))));
          });
          return wait(R, u, 1);
        }
        if (u.hp < u.max * 0.9 && rdy(R, u, 'eat', 14, 8)) {
          const v = Math.round(min(u.max - u.hp, u.max * 0.05));
          u.hp += v;
          R.show(u, 'Not enough');
          R.e('heal', { id: u.id, x: u.px, y: u.py, v });
          return wait(R, u, 1);
        }
        return false;
      },
      pace: (R, u) => (u.hp < u.max * 0.3 ? 0.55 : 1),
      inn: (R, u, q, by, c) => u.hp < u.max * 0.3 && (c.v *= 1.3),
    },
    hedge: {
      act(R, u, q, hs) {
        if (hs.length > 3 && rdy(R, u, 'fold', 19, 8)) {
          R.show(u, 'Fold');
          const l = LS.shuffle(R.r, hs.slice());
          l.forEach((h, i) => { if (R.iscc(h, 'push')) return; const x = R.fl.rooms[R.fl.topRoom].cx + (i % 2 ? 5 : -5) + (R.r() - 0.5) * 2, y = R.fl.rooms[R.fl.topRoom].cy + 2 + (R.r() - 0.5) * 5; R.free(x, y) && R.jumpTo(h, x, y, 0.5); });
          return wait(R, u, 1.4);
        }
        if (rdy(R, u, 'hold', 9, 4)) {
          const h = rnd(R, hs.filter((x) => !x.grab));
          if (h) return R.show(u, 'Hold on'), R.grab(u, h, 4), wait(R, u, 1);
        }
        if (rdy(R, u, 'post', 14, 7)) return R.show(u, 'Return post'), (q.post = R.t + 4), R.e('shield', { id: u.id, d: 4 }), wait(R, u, 0.8);
        if (u.hp < u.max / 2 && rdy(R, u, 'letter', 11, 2)) {
          const h = hs.slice().sort((a, b) => b.atk - a.atk)[0];
          R.show(u, 'Read this');
          R.cc(h, 'sad', 6);
          return wait(R, u, 1);
        }
        return false;
      },
      inn: (R, u, q, by, c) => { if (by && by.range > 1 && q.post > R.t) R.hurt(by, min(by.max * 0.14, c.v * 0.3), null, 'Return post'), (c.v *= 0.15); },
    },
    worm: {
      act(R, u, q, hs) {
        if (rdy(R, u, 'words', 12, 4)) {
          const h = hs.filter((x) => Object.keys(x.sk).length > 1).sort((a, b) => hyp(a, u) - hyp(b, u))[0];
          if (h) return R.show(u, 'Eat your words'), R.steal(h, u, 14), wait(R, u, 1);
        }
        if (rdy(R, u, 'curl', 14, 8)) return R.show(u, 'Hardback'), (u.curl = R.t + 5), R.e('shield', { id: u.id, d: 5 }), wait(R, u, 1.2);
        if (rdy(R, u, 'study', 16, 6)) return R.show(u, 'Quiet study'), hs.slice().sort((a, b) => hyp(a, u) - hyp(b, u)).slice(0, 2).forEach((h) => R.cc(h, 'mute', 3)), wait(R, u, 1);
        return false;
      },
      inn(R, u, q, by, c) {
        const b = by && R.behind(by, u);
        if (u.curl > R.t && !b) c.v *= 0.25;
        if (b && (q.n = (q.n || 0) + 1) % 4 === 0) R.giveBack(u);
        if (by && u.hp < u.max * 0.4 && R.r() < 0.2) (c.v = 0), (c.tag = 'Dodged');
      },
      die: (R, u) => R.giveBack(u, 1),
    },
    hush: {
      act(R, u, q, hs) {
        if (rdy(R, u, 'hush', 17, 5)) return R.show(u, 'Hush'), (R.noBig = R.t + 8), wait(R, u, 1);
        if (rdy(R, u, 'voice', 12, 8)) {
          const h = hs.slice().sort((a, b) => a.hp / a.max - b.hp / b.max)[0];
          return R.show(u, 'Take your voice'), (h.noheal = R.t + 5), R.tell(h, 'No healing'), wait(R, u, 1);
        }
        return false;
      },
      sec(R, u, q) {
        if (!u.awake) return;
        if (R.fires.length || R.foesAll().some((e) => e.burn > R.t)) R.cold = max(0, (R.cold || 0) - 0.04);
        else R.cold = min(0.45, (R.cold || 0) + 0.008);
      },
      out: (R, u, q, h, c) => u.hp < u.max * 0.35 && (c.v *= 1.2),
      die: (R) => (R.cold = 0),
    },
    better: {
      born(R, u) {
        JOBS.forEach((j, i) => {
          const m = i ? R.mon('better', R.fl.rooms[R.fl.topRoom].cx + (i - 2.5) * 1.7, R.fl.rooms[R.fl.topRoom].cy - 2 + (i % 2) * 1.6, 0) : u;
          m.main = 1;
          m.copy = j;
          m.name = 'The other ' + HEROES[j].name;
          m.range = HEROES[j].range;
          m.hp = m.max = Math.round((m.max * HEROES[j].hp) / 95);
          m.cd = HEROES[j].cd * 1.15;
          m.atk *= HEROES[j].atk / 13;
        });
      },
      act: (R, u, q, hs) => u.copy !== 'warden' && u.copy !== 'mender' && borrow(R, u, u.copy, hs),
      out: (R, u, q, h, c) => R.foesAll().filter((e) => e.main).length === 1 && (c.v *= 1.5),
      inn: (R, u, q, by, c) => u.copy === 'warden' && (c.v *= 0.75),
    },
    statue: {
      act(R, u, q, hs) {
        if (q.nap > R.t) return wait(R, u, 0.3);
        const low = u.hp < u.max * 0.3;
        if (rdy(R, u, 'day', low ? 9 : 14, 5)) {
          R.show(u, low ? 'Overslept' : 'Daybreak');
          R.e('sweep', { x: u.px, y: u.py, d: 1.8 });
          R.pend(1.8, () => u.gone || R.heroes().forEach((h) => { const L = R.bearer || h, shade = hyp(h, L) > 3 || h.fx.some((f) => f.k === 'dancer.s2' || f.k === 'lamp.s2'); if (!shade) R.strike(u, h, 0.9); else R.e('miss', { id: h.id, x: h.px, y: h.py }); }));
          return wait(R, u, 2.2);
        }
        if (rdy(R, u, 'morning', 13, 8)) return R.show(u, 'Good morning'), hs.forEach((h) => R.bearer && hyp(h, R.bearer) < 3 && R.cc(h, 'stun', 1.4)), wait(R, u, 1.2);
        if (u.hp < u.max * 0.75 && rdy(R, u, 'nap', 24, 6)) return R.show(u, 'Five more minutes'), (q.nap = R.t + 7), (u.nap = q.nap), wait(R, u, 0.5);
        return false;
      },
      sec(R, u, q) { if (q.nap > R.t) { if (R.loudT > R.t - 1.2) return (q.nap = u.nap = 0), R.tell(u, 'Awake!'); const v = Math.round(min(u.max - u.hp, u.max * 0.018)); u.hp += v; v && R.e('heal', { id: u.id, x: u.px, y: u.py, v }); } },
    },
    grin: {
      act(R, u, q, hs) {
        if (rdy(R, u, 'dance', 17, 6)) return R.show(u, 'Everybody dance'), (R.dance = R.t + 3.5), wait(R, u, 1.5);
        if (rdy(R, u, 'posters', 20, 11)) {
          R.show(u, 'Hall of posters');
          for (let i = 0; i < 4; i++) { const m = R.spawn('grin', u.px + (R.r() - 0.5) * 9, u.py + (R.r() - 0.5) * 7, 0, { egg: 1, awake: 1, decoy: 1 }); if (m) (m.hp = m.max = Math.round(u.max * 0.03)), (m.atk *= 0.35), (m.fx = []); }
          return wait(R, u, 1);
        }
        return false;
      },
      out: (R, u, q, h, c) => (c.v *= 1 + min(0.8, 0.02 * (q.n || 0))),
      hit: (R, u, q) => (q.n = (q.n || 0) + 1),
      inn(R, u, q, by, c) {
        const j = R.u.find((h) => h.type === 'lamp');
        if (!q.told && (j.out || j.hp < j.max * 0.45 || R.t - R.fightT > 75)) (q.told = 1), R.tell(j, 'I’m not fine!');
        if (!q.told && u.hp - c.v < u.max * 0.25) {
          c.v = max(0, u.hp - u.max * 0.25);
          c.tag = 'The show must go on';
        }
      },
    },
    welcome: {
      sec(R, u, q) {
        if (!u.awake) return;
        q.n = (q.n || 0) + 1;
        if (q.n % 3 === 0) R.heroes().forEach((h) => { const L = hyp(h, u) || 1; if (L > 2 && !R.iscc(h, 'push')) { const x = h.px + ((u.px - h.px) / L) * 0.9, y = h.py + ((u.py - h.py) / L) * 0.9; R.free(x, y) && R.jumpTo(h, x, y, 0.3); } });
        if (u.hp < u.max * 0.4) {
          q.w = (q.w || 0) + 1;
          if (q.w === 1) R.show(u, 'You never visit');
          if (q.w % 2 === 0) R.heroes().forEach((h) => R.hurt(h, h.max * min(0.04, 0.006 + q.w * 0.0007), null, 'The walls'));
        }
      },
      act(R, u, q, hs) {
        if (rdy(R, u, 'sit', 9, 4)) {
          const h = rnd(R, hs.filter((x) => !x.grab));
          if (h) return R.show(u, 'Sit down'), R.grab(u, h, 4.5, 'chair'), wait(R, u, 0.8);
        }
        if (hs.length > 2 && rdy(R, u, 'seconds', 19, 9)) {
          const h = rnd(R, hs);
          return R.show(u, 'Seconds?'), R.fix(h, 1), (h.charm = R.t + 5), R.tell(h, 'So cosy...'), wait(R, u, 1);
        }
        return false;
      },
    },
    marigold: {
      act(R, u, q, hs) {
        if (u.hp < u.max * 0.3) {
          if (!q.told) (q.told = 1), R.show(u, 'I promised'), (u.sad = 1);
          return wait(R, u, 0.5);
        }
        if (rdy(R, u, 'push', 11, 4)) return R.show(u, 'Mind the ladder'), R.e('ring', { id: u.id, x: u.px, y: u.py, r: 5 }), hs.forEach((h) => man(h, u) < 5 && !R.iscc(h, 'push') && R.push(h, u, 2.6)), wait(R, u, 1);
        if (rdy(R, u, 'light', 12, 7)) return R.show(u, 'Relight'), R.e('sun', { x: u.px, y: u.py }), hs.forEach((h) => man(h, u) < 3 && R.strike(u, h, 0.8)), wait(R, u, 1);
        return false;
      },
    },
    night: {
      born(R, u, q) {
        u.veil = 1;
        q.wave = 0;
      },
      sec(R, u, q) {
        if (!u.awake) return;
        if (u.veil) {
          if (R.foesAll().some((e) => e.type === 'echo') || q.busy > R.t) return;
          if (q.wave < 3) {
            const l = [['keeper', 'cook', 'hedge'], ['worm', 'hush', 'statue'], ['grin', 'welcome', 'keeper']][q.wave++];
            R.show(u, 'Everyone I kept');
            q.busy = R.t + 2;
            l.forEach((k, i) => { const m = R.spawn('echo', u.px + (i - 1) * 3.4, u.py + 2.4, 0, { egg: 1, awake: 1 }); if (m) (m.who = k), (m.art = k), (m.name = 'Shadow of ' + MON[k].name); });
          } else {
            u.veil = 0;
            R.show(u, 'The Long Night');
            R.part = 2;
            u.next = R.t + 2;
          }
          return;
        }
        q.n = (q.n || 0) + 1;
        // the fog creeps in. After about four minutes there is nowhere left to stand
        R.dim = min(4.6, q.n * 0.019);
        if (q.n > 230) R.heroes().forEach((h) => R.hurt(h, h.max * 0.02, null, 'The dark'));
      },
      act(R, u, q, hs) {
        if (u.veil) return wait(R, u, 0.5);
        const p = u.hp / u.max;
        if (rdy(R, u, 'shh', 21, 7)) return R.show(u, 'Shh'), (R.noBig = R.t + 7), wait(R, u, 1);
        if ((q.c || 0) < (p < 0.35 ? 2 : p < 0.75 ? 1 : 0)) {
          q.c = (q.c || 0) + 1;
          const h = hs.slice().sort((a, b) => b.atk / b.cd - a.atk / a.cd)[0],
            m = R.spawn('dark', u.px + 2, u.py + 2, 0, { egg: 1, awake: 1 });
          R.show(u, 'This one could stay');
          if (m) (m.copy = h.type), (m.name = 'The other ' + h.name), (m.range = HEROES[h.type].range);
          return wait(R, u, 1.2);
        }
        if (rdy(R, u, 'star', 15, 10)) {
          R.show(u, 'You like light so much');
          const h = rnd(R, hs),
            x = h.px,
            y = h.py;
          R.e('warn', { x, y, r: 3, d: 1.8 });
          R.pend(1.8, () => u.gone || (R.e('sun', { x, y }), R.heroes().forEach((o) => hypot(o.px - x, o.py - y) < 3 && R.strike(u, o, 1.15))));
          return wait(R, u, 1.4);
        }
        if ((q.s || 0) < (p < 0.25 ? 2 : p < 0.55 ? 1 : 0)) {
          q.s = (q.s || 0) + 1;
          R.show(u, 'Aren’t you tired?');
          hs.forEach((h) => R.cc(h, 'sleep', 2.2));
          const w = hs.slice().sort((a, b) => a.hp / a.max - b.hp / b.max)[0];
          R.hurt(w, w.max * 0.3, null, 'Tiredness');
          return wait(R, u, 2);
        }
        return false;
      },
    },
    echo: {
      act(R, u, q, hs) {
        const k = u.who;
        if (!rdy(R, u, 'a', 9, 3)) return false;
        q.n = (q.n || 0) + 1;
        const h = rnd(R, hs);
        if (k === 'keeper') { const f = hs.slice().sort((a, b) => hyp(b, u) - hyp(a, u))[0]; R.show(u, 'Long hook'); R.e('hook', { id: u.id, x: u.px, y: u.py, to: f.id }); R.pend(0.6, () => { const x = u.px + u.face[0] * 1.2, y = u.py + u.face[1] * 1.2; if (!u.gone && !f.out && !R.iscc(f, 'push') && R.free(x, y)) R.jumpTo(f, x, y, 0.3); }); }
        else if (k === 'cook') { R.show(u, 'Stir'); R.e('warn', { x: u.px, y: u.py, r: 4.5, r0: 1.8, d: 1.2 }); R.pend(1.2, () => u.gone || (R.e('slam', { x: u.px, y: u.py, r: 4.5 }), R.heroes().forEach((o) => { const d = man(o, u); if (d > 1.8 && d < 4.5) R.strike(u, o, 0.9); }))); }
        else if (k === 'hedge') (R.show(u, 'Hold on'), R.grab(u, h, 3));
        else if (k === 'worm') (R.show(u, 'Eat your words'), R.steal(h, u, 9));
        else if (k === 'hush') (R.show(u, 'Take your voice'), (h.noheal = R.t + 4), R.cc(h, 'mute', 3));
        else if (k === 'statue') (R.show(u, 'Good morning'), hs.forEach((o) => R.bearer && hyp(o, R.bearer) < 3 && R.cc(o, 'stun', 1.1)));
        else if (k === 'grin') (R.show(u, 'Everybody dance'), (R.dance = R.t + 2.2));
        else if (k === 'welcome') (R.show(u, 'Sit down'), R.grab(u, h, 3, 'chair'));
        return wait(R, u, 1);
      },
      die: (R, u) => R.giveBack(u, 1),
    },
    dark: { act: (R, u, q, hs) => u.copy && borrow(R, u, u.copy, hs) },
    /* ---------- monsters with a name ---------- */
    Quick: { mv: () => 1.3, pace: () => 0.77 },
    Stubborn: { inn: (R, u, q, by, c) => (u.stun > R.t && (q.off = 1), !q.off && (c.v *= 0.7)) },
    Loud: { sec: (R, u) => u.awake && R.foesAll().forEach((e) => e !== u && man(e, u) < 5 && (e.hype = R.t + 1.5)) },
    Sticky2: { inn: (R, u, q, by) => by && by.range === 1 && R.cc(by, 'slow', 2) },
    Shy: { act: (R, u, q, hs) => { if (u.hp > u.max / 2 || q.done) return false; if (!q.t) (q.t = R.t + 5), R.tell(u, 'Eek!'); if (R.t > q.t) return (q.done = 1), false; const h = hs[0], L = hyp(u, h) || 1, x = u.px + ((u.px - h.px) / L) * 3, y = u.py + ((u.py - h.py) / L) * 3; if (R.free(x, y)) u.wp = [x, y]; u.next = R.t + 0.4; return true; } },
    Hungry: { sec: (R, u, q) => { if (R.t < 150 || q.ate) return; const c = R.chests.find((c) => !c.open && !c.mimic && !c.seen); if (c) (q.ate = 1), (c.open = true), (R.bonus = (R.bonus || 0) + 1), R.e('eaten', { x: c.x, y: c.y }); } },
  };

  /* ---------- what the floor itself does. go(R, q) every ev seconds ---------- */
  const alive = (R) => R.u.filter((u) => !u.out && !u.gone && !u.hidden && !u.under && !u.veil);
  const RULE = {
    river: { move: (R, u) => (R.tl(u.x, u.y) === 2 && !u.fly && R.pocket !== 'rope' ? [0.75, 0.35] : null) },
    gust: {
      ev: 9,
      go(R, q) {
        const a = Math.floor(R.r() * 8) * 0.785;
        q.w = [Math.cos(a) * 1.5, Math.sin(a) * 1.5];
        q.t = R.t + 2.6;
        R.e('gust', { a, d: 2.6 });
      },
      move: (R, u, q) => (q.t > R.t && !MON[u.type]?.big && !(u.team === 0 && R.iscc(u, 'push')) ? q.w : null),
    },
    sneeze: { ev: 13, go: (R) => (R.e('sneeze', {}), alive(R).forEach((u) => (u.team ? (u.stun = max(u.stun, R.t + 0.7)) : R.cc(u, 'stun', 0.7)))) },
    clocks: { ev: 21, go: (R) => (R.e('chime', {}), alive(R).forEach((u) => (u.team ? (u.stun = max(u.stun, R.t + 1.4)) : R.cc(u, 'stun', 1.4)))) },
    comet: {
      ev: 6,
      go(R) {
        const L = R.bearer;
        if (!L) return;
        for (let i = 0; i < 3; i++) {
          const x = L.px + (R.r() - 0.5) * 9,
            y = L.py + (R.r() - 0.5) * 9;
          if (!R.canWalk(Math.round(x), Math.round(y))) continue;
          R.e('warn', { x, y, r: 1.5, d: 1.7 });
          R.pend(1.7, () => (R.e('boom', { x, y, big: 1 }), R.area(x, y, 1.5, 0.13, 'A comet')));
        }
      },
    },
    cars: { ev: 7, go: (R) => R.lane(1.5, 1.1, 0.1, 'A bumper car') },
    train: { ev: 25, go: (R) => R.lane(2.4, 2.2, 0.24, 'The train') },
    prism: {
      ev: 5,
      go(R) {
        const L = R.bearer;
        if (!L) return;
        for (let i = 0; i < 2; i++) {
          const x = L.px + (R.r() - 0.5) * 7,
            y = L.py + (R.r() - 0.5) * 7;
          R.e('warn', { x, y, r: 1.6, d: 1.2, c: 'prism' });
          for (let k = 0; k < 4; k++) R.pend(1.2 + k * 0.5, () => R.area(x, y, 1.6, 0.028, 'The light'));
        }
      },
    },
    copies: { die: (R, u) => { if (u.egg || u.back2 || MON[u.type].big || R.r() > 0.4) return; const m = R.spawn(u.type, u.px, u.py, u.group, { egg: 1, awake: 1 }); if (m) (m.back2 = 1), (m.ghost = 1), (m.hp = m.max = Math.round(m.max * 0.4)), (m.next = R.t + 1); } },
    forget: {
      ev: 30,
      go(R, q) {
        if ((q.n = (q.n || 0) + 1) > 3 || !R.bearer || R.mode !== 'walk') return;
        for (let k = 0; k < R.known.length; k++) if (R.known[k] && !R.vis[k] && hypot((k % R.W) - R.bearer.x, ((k / R.W) | 0) - R.bearer.y) > 13) R.known[k] = 0;
        R.grew++;
        R.cache.clear();
        R.e('forget', {});
      },
    },
    loud: { big: (R, u) => R.foesAll().forEach((e) => !e.awake && !e.hidden && hyp(e, u) < 13 && R.wake(e)) },
    cheer: { big: (R, u) => (R.e('cheer', {}), R.heroes().forEach((h) => h !== u && R.charge(h, 10)), (R.hypeAll = R.t + 4)) },
    fire: { fires: 1.6 },
    cold: { cold: 0.14 },
    lamps: {},
    slip: {},
  };
  LS.FX = FX;
  LS.MOB = MOB;
  LS.RULE = RULE;
  if (typeof module !== 'undefined') module.exports = LS;
})(typeof window !== 'undefined' ? window : globalThis);
