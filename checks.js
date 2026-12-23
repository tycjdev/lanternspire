/* Lanternspire checks, run in Node:  node checks.js [floors|same|bots|setups|time|all] [count]
   floors: thousands of random floors, every one must be fair and finishable
   same:   the same seed and setup must give exactly the same run
   bots:   four kinds of player climb the tower, to show how hard each floor is
   setups: one fixed setup used everywhere, to show that none wins every floor
   time:   how long a floor takes to watch, and how long camp takes */
const LS = require('./camp.js');
const { HEROES, JOBS, FLOORS, TOP, GEAR, BAG } = LS;
const os = require('os');
const { Worker, isMainThread, parentPort, workerData } = require('worker_threads');

/* ---------- the bot players ---------- */
const BOTS = {
  // keeps whatever camp gives them and presses Climb
  careless: {
    text: 'Only ever presses Climb. Never claims a level-up, buys or changes anything',
    prep() {},
    lost() {},
  },
  // goes for every chest, packs nothing so the bag has room for loot
  greedy: {
    text: 'Treasure first, no supplies, buys the best gear it can',
    prep(G) {
      LS.apply(G, { claim: 1 });
      G.orders = { route: 'loot', heal: 50, leave: 0, fight: 'charge' };
      G.supplies = { oil: 0, bread: 0, tea: 0 };
      gearUp(G);
      paths(G);
    },
    lost() {},
  },
  // fills the bag with supplies, rests a lot and leaves early
  careful: {
    text: 'Plays it safe, fills the bag with supplies, leaves at half oil',
    prep(G) {
      LS.apply(G, { claim: 1 });
      G.orders = { route: 'safe', heal: 70, leave: 50, fight: 'hold' };
      G.supplies = { oil: 3, bread: 3, tea: 2 };
      gearUp(G, 60);
      paths(G);
    },
    lost() {},
  },
  // reads the hint, sets up for this floor, and tries the report's idea after a loss
  planner: {
    text: 'Reads the hint and sets up for each floor, tries the report’s idea after a loss, and a new layout after two',
    prep(G, f, mem) {
      LS.apply(G, { claim: 1 });
      paths(G);
      gearUp(G, 30);
      plan(G, f);
      // after a loss on this floor, keep the changes the reports suggested
      (mem[f] || []).forEach((d) => LS.apply(G, d));
    },
    lost(G, run, mem) {
      const s = LS.suggest(G, run);
      if (s && s.do && !s.do.layout && !s.do.claim && !s.do.gear) (mem[run.f] = mem[run.f] || []).push(s.do);
      // after two losses on the same layout, try a new one
      mem['n' + run.f] = (mem['n' + run.f] || 0) + 1;
      if (mem['n' + run.f] % 2 === 0) LS.apply(G, { layout: 1 });
    },
  },
};
function gearUp(G, keep = 0) {
  for (let i = 0; i < 12; i++) {
    const t = LS.gearTips(G).filter((t) => !t.buy || G.gold - LS.price(t.k) >= keep)[0];
    if (!t) break;
    LS.equip(G, G.heroes[t.i], t.k, t.buy ? 'shop' : 'stash');
  }
  // sell what nobody will wear
  G.stash.slice().forEach((k) => {
    if (!G.heroes.some((h) => LS.worth(h, k))) LS.sell(G, k);
  });
}
function paths(G) {
  const pick = { warden: 'a', archer: 'b', lamp: 'b', bell: 'a', dancer: 'a', mender: 'a' };
  G.heroes.forEach((h) => LS.pathReady(h) && LS.choosePath(h, pick[h.job]));
}
// the planner's reading of each hint
function plan(G, f) {
  const F = FLOORS[f],
    on = (job, ...ks) => {
      const h = G.heroes.find((q) => q.job === job);
      ks.forEach((k) => LS.known(h).includes(k) && !h.on.includes(k) && LS.toggleSkill(h, k));
    };
  // a sound base: go round sleeping monsters, heal early, head for the stairs at half oil
  G.orders = { route: 'safe', heal: 70, leave: 50, fight: 'hold' };
  G.order = ['warden', 'archer', 'bell', 'mender', 'lamp', 'dancer'];
  let s = { oil: 2, bread: 3, tea: 2 };
  // the first floors are easy, so leave room in the bag for treasure
  if (f <= 2) {
    s = { oil: 1, bread: 2, tea: 0 };
    G.orders = { route: 'all', heal: 50, leave: 25, fight: 'hold' };
  }
  on('warden', 'taunt');
  on('mender', 'mend');
  on('lamp', 'blast');
  on('archer', 'pin');
  on('dancer', 'step');
  on('bell', 'toll');
  if (F.mons.moth >= 2) s = { oil: 3, bread: 2, tea: 0 };
  if (F.key || F.traps) on('archer', 'spot');
  if (F.water) {
    s = { oil: 2, bread: 2, tea: 1 };
    G.orders = { route: 'stairs', heal: 50, leave: 25, fight: 'charge' };
  }
  if (F.mimics) G.orders.route = 'loot';
  if (F.dark) {
    s = { oil: 3, bread: 2, tea: 1 };
    on('lamp', 'flare');
    // the hint says the dark hides things: put night lenses on the ones who fight up close
    ['warden', 'dancer', 'archer'].forEach((job) => {
      const h = G.heroes.find((q) => q.job === job);
      if (h.gear.charm === 'lens') return;
      if (G.stash.includes('lens')) LS.equip(G, h, 'lens', 'stash');
      else if (G.shop.items.includes('lens') && G.gold >= LS.price('lens') + 20) LS.equip(G, h, 'lens', 'shop');
    });
  }
  if (F.mons.brute) {
    on('dancer', 'backstab', 'step');
    // Husks hit hard and shrug off blows from the front: go slowly, heal early, leave at half oil
    G.orders = { route: 'safe', heal: 70, leave: 50, fight: 'hold' };
    s = { oil: 3, bread: 3, tea: 2 };
  }
  if (F.mons.digger) G.order = ['warden', 'archer', 'lamp', 'mender', 'dancer', 'bell'];
  if (F.queen) {
    G.orders.fight = 'charge';
    G.orders.route = 'stairs';
    s = { oil: 1, bread: 3, tea: 2 };
    on('lamp', 'blast');
    on('bell', 'toll');
  }
  if (f === 9) {
    s = { oil: 4, bread: 2, tea: 2 };
    G.orders.route = 'stairs';
  }
  if (F.boss) {
    s = { oil: 3, bread: 3, tea: 2 };
    on('mender', 'ward', 'mend');
  }
  G.supplies = s;
}

// bots may only pick orders that the camp screen offers
const OFFER = { route: ['all', 'loot', 'stairs', 'safe'], heal: [30, 50, 70], leave: [0, 25, 50], fight: ['hold', 'charge'] };
function offered(G) {
  for (const k in OFFER) if (!OFFER[k].includes(G.orders[k])) throw new Error(`bot picked ${k}=${G.orders[k]}, which camp does not offer`);
  if (LS.bagUse(G.supplies) > BAG) throw new Error('bot packed more than the bag holds');
}

// one bot climbing from floor 1 until it clears floor 10 or runs out of tries
function climb(kind, seed, budget = 45) {
  const bot = BOTS[kind],
    G = LS.newGame(seed),
    mem = {},
    per = {};
  let streak = 0,
    lastF = 0,
    stuckAt = null;
  for (let i = 0; i < budget; i++) {
    const f = G.floor;
    bot.prep(G, f, mem);
    offered(G);
    const run = LS.startRun(G, f).run(),
      res = LS.finish(G, run);
    const p = (per[f] = per[f] || { tries: 0, wins: 0, t: 0, lvl: 0 });
    p.tries++;
    p.t += run.t;
    p.lvl += LS.levelFor(G.xp);
    if (res.won) {
      p.wins++;
      streak = 0;
      if (f === TOP) return { per, cleared: TOP, runs: i + 1, lvl: LS.levelFor(G.xp) };
    } else {
      bot.lost(G, run, mem);
      streak = f === lastF ? streak + 1 : 1;
    }
    lastF = f;
    if (streak >= 10 && stuckAt === null) stuckAt = f;
  }
  return { per, cleared: Math.max(0, ...G.cleared), runs: budget, stuckAt, lvl: LS.levelFor(G.xp) };
}

/* ---------- workers ---------- */
function job(w) {
  if (w.t === 'floor') {
    const out = [];
    for (const [seed, f] of w.list) {
      const fl = LS.makeFloor(seed, f),
        c = LS.check(fl);
      // a very strong party (five times the health and strength of a level 10 party, a big oil flask)
      // explores everything. Fights can't stop it, so if it fails to reach the stairs, the exploring is stuck
      const G = LS.newGame(seed);
      G.heroes.forEach((h) => {
        h.lvl = LS.MAXLVL;
        h.on = HEROES[h.job].skills.slice(0, 3);
      });
      const strong = (r) => {
        r.heroes().forEach((u) => {
          u.max *= 5;
          u.hp = u.max;
          u.atk *= 5;
        });
        return r;
      };
      const run = strong(new LS.Run({ heroes: G.heroes, order: G.order, orders: { route: 'all', heal: 50, leave: 0, fight: 'hold' }, supplies: { oil: 6, bread: 2 } }, fl));
      run.oil = run.maxOil = 400;
      run.run();
      const run2 = strong(new LS.Run({ heroes: G.heroes, order: G.order, orders: { route: 'stairs', heal: 50, leave: 0, fight: 'hold' }, supplies: {} }, fl)).run();
      out.push({ seed, f, ok: c.ok, why: c.why, done: run.done, why2: run.why, done2: run2.done, door: !!fl.door, keyOk: !fl.door || (fl.key && run.hasKey), t: run.t, unopened: run.chests.filter((q) => !q.open && !q.mimic).length });
    }
    return out;
  }
  if (w.t === 'climb') return w.list.map(([kind, seed]) => ({ kind, seed, ...climb(kind, seed, w.budget) }));
  if (w.t === 'setup') {
    return w.list.map(([route, f, seed]) => {
      // a sensible party of the right level, gear from the shop, one fixed route everywhere
      const G = LS.newGame(seed);
      G.xp = LS.NEED[Math.min(10, f)];
      G.gold = 90 * f;
      G.top = f;
      G.shop = LS.makeShop(G);
      LS.apply(G, { claim: 1 });
      gearUp(G);
      paths(G);
      G.orders = { route, heal: 50, leave: 0, fight: 'hold' };
      G.supplies = { oil: 2, bread: 2, tea: 1 };
      const run = LS.startRun(G, f).run();
      return { route, f, won: run.done === 'won' };
    });
  }
}
if (!isMainThread) {
  parentPort.postMessage(job(workerData));
  return;
}
function par(t, list, extra = {}) {
  const n = Math.max(1, Math.min(os.cpus().length, 8)),
    parts = Array.from({ length: n }, (_, i) => list.filter((_, j) => j % n === i));
  return Promise.all(
    parts.map(
      (p) =>
        new Promise((ok, no) => {
          const w = new Worker(__filename, { workerData: { t, list: p, ...extra } });
          w.on('message', ok);
          w.on('error', no);
        }),
    ),
  ).then((r) => r.flat());
}
const pct = (a, b) => (b ? Math.round((a / b) * 100) + '%' : '-');
const out = [];
const log = (s = '') => {
  console.log(s);
  out.push(s);
};

async function floors(n) {
  const r = LS.rng(20261223),
    list = Array.from({ length: n }, (_, i) => [1 + Math.floor(r() * 1e9), 1 + (i % TOP)]);
  const t0 = Date.now(),
    res = await par('floor', list);
  const bad = res.filter((x) => !x.ok),
    noKey = res.filter((x) => !x.keyOk),
    stuck = res.filter((x) => x.done !== 'won'),
    stuck2 = res.filter((x) => x.done2 !== 'won'),
    left = res.filter((x) => x.unopened);
  log(`## ${n} random floors (${Math.round((Date.now() - t0) / 1000)}s)`);
  log('');
  log('| Check | Result |');
  log('|---|---|');
  log(`| Floors built | ${res.length} (${n / TOP} of each floor 1 to 10) |`);
  log(`| Stairs reachable and every rule kept | ${res.length - bad.length} of ${res.length} |`);
  log(`| Floors with a locked door | ${res.filter((x) => x.door).length}, the exploring party always found the key and opened the door: ${noKey.length ? 'NO, ' + noKey.length + ' failed' : 'yes'} |`);
  log(`| Party exploring everything reached the stairs | ${res.length - stuck.length} of ${res.length}${stuck.length ? ' (failed: ' + stuck.slice(0, 5).map((x) => `seed ${x.seed} floor ${x.f} ${x.done}/${x.why2}`).join(', ') + ')' : ''} |`);
  log(`| Party going straight for the stairs reached them | ${res.length - stuck2.length} of ${res.length} |`);
  log(`| Chests the explorer left unopened | ${left.length ? left.length + ' floors' : 'none'} |`);
  log(`| Longest exploring run (strong party) | ${Math.max(...res.map((x) => x.t)).toFixed(0)}s of game time |`);
  if (bad.length) log('Broken: ' + JSON.stringify(bad.slice(0, 5)));
  log('');
  return !bad.length && !noKey.length && !stuck.length && !stuck2.length;
}
function same() {
  log('## Same seed, same setup, same run');
  log('');
  log('| Floor | Run A | Run B | Run C (new game object) | Same |');
  log('|---|---|---|---|---|');
  let ok = true;
  for (let f = 1; f <= TOP; f++) {
    const mk = () => {
      const G = LS.newGame(4242);
      G.xp = LS.NEED[Math.min(10, f)];
      LS.apply(G, { claim: 1 });
      G.supplies = { oil: 2, bread: 2, tea: 1 };
      return G;
    };
    const a = LS.startRun(mk(), f).run().sig(),
      b = LS.startRun(mk(), f).run().sig(),
      G = mk();
    G.orders = { ...G.orders };
    const c = LS.startRun(G, f).run().sig();
    const s = a === b && b === c;
    ok = ok && s;
    log(`| ${f} | ${a.split(':').slice(0, 3).join(' ')} | ${b.split(':').slice(0, 3).join(' ')} | ${c.split(':').slice(0, 3).join(' ')} | ${s ? 'yes' : 'NO'} |`);
  }
  // and a change in setup gives a different run
  const G1 = LS.newGame(4242),
    G2 = LS.newGame(4242);
  G2.order = ['dancer', ...G2.order.filter((j) => j !== 'dancer')];
  const d = LS.startRun(G1, 1).run().sig() !== LS.startRun(G2, 1).run().sig();
  log('');
  log(`A different marching order on the same seed gives a different run: ${d ? 'yes' : 'no'}`);
  log('');
  return ok;
}
async function bots(n) {
  const kinds = Object.keys(BOTS),
    list = [];
  kinds.forEach((k) => {
    for (let i = 0; i < n; i++) list.push([k, 1000 + i * 7919]);
  });
  const t0 = Date.now(),
    res = await par('climb', list, { budget: 45 });
  log(`## Bot players: ${n} climbs each, up to 45 runs per climb (${Math.round((Date.now() - t0) / 1000)}s)`);
  log('');
  log('Win rate = runs won on that floor / runs tried there. A dash means no bot of that kind got that far.');
  log('');
  log('| Bot | ' + Array.from({ length: TOP }, (_, i) => 'F' + (i + 1)).join(' | ') + ' | Beat floor 10 | Lost to the boss at least once | Stuck before floor 5 |');
  log('|---|' + '---|'.repeat(TOP + 3));
  const sum = {};
  kinds.forEach((k) => {
    const rs = res.filter((x) => x.kind === k),
      cells = [];
    for (let f = 1; f <= TOP; f++) {
      const t = rs.reduce((a, x) => a + ((x.per[f] && x.per[f].tries) || 0), 0),
        w = rs.reduce((a, x) => a + ((x.per[f] && x.per[f].wins) || 0), 0);
      cells.push(t ? `${pct(w, t)} (${t})` : '-');
    }
    const top = rs.filter((x) => x.cleared >= TOP).length,
      early = rs.filter((x) => x.cleared < 4).length,
      reached = rs.filter((x) => x.per[TOP]),
      bossLoss = reached.filter((x) => x.per[TOP].tries > x.per[TOP].wins).length;
    sum[k] = { top, early, n: rs.length, avgCleared: rs.reduce((a, x) => a + x.cleared, 0) / rs.length };
    log(`| ${k} | ${cells.join(' | ')} | ${pct(top, rs.length)} | ${reached.length ? pct(bossLoss, reached.length) + ' of ' + reached.length : '-'} | ${pct(early, rs.length)} |`);
  });
  log('');
  kinds.forEach((k) => log(`- **${k}**: ${BOTS[k].text}. Floors cleared on average: ${sum[k].avgCleared.toFixed(1)}.`));
  log('');
  return sum;
}
async function setups(n) {
  const routes = ['all', 'loot', 'stairs', 'safe'],
    list = [];
  routes.forEach((r) => {
    for (let f = 1; f <= TOP; f++) for (let i = 0; i < n; i++) list.push([r, f, 300 + i * 31]);
  });
  const res = await par('setup', list);
  log(`## One standing order everywhere (${n} runs per cell, levelled party with shop gear)`);
  log('');
  log('| Route | ' + Array.from({ length: TOP }, (_, i) => 'F' + (i + 1)).join(' | ') + ' |');
  log('|---|' + '---|'.repeat(TOP));
  routes.forEach((r) => {
    const c = [];
    for (let f = 1; f <= TOP; f++) {
      const x = res.filter((q) => q.route === r && q.f === f);
      c.push(pct(x.filter((q) => q.won).length, x.length));
    }
    log(`| ${{ all: 'Explore everything', loot: 'Treasure first', stairs: 'Straight to the stairs', safe: 'Play it safe' }[r]} | ${c.join(' | ')} |`);
  });
  log('');
}
function time() {
  log('## How long a floor takes to watch (game seconds at normal speed, planner-style setup)');
  log('');
  log('| Floor | Explore everything | Straight to the stairs |');
  log('|---|---|---|');
  for (let f = 1; f <= TOP; f++) {
    const t = (route) => {
      let s = 0;
      for (let i = 0; i < 6; i++) {
        const G = LS.newGame(77 + i);
        G.xp = LS.NEED[Math.min(10, f + 1)];
        G.gold = 999;
        LS.apply(G, { claim: 1 });
        plan(G, f);
        G.orders.route = route;
        const run = LS.startRun(G, f).run();
        s += run.t;
      }
      return (s / 6).toFixed(0) + 's';
    };
    log(`| ${f} | ${t('all')} | ${t('stairs')} |`);
  }
  log('');
}

if (require.main === module) (async () => {
  const what = process.argv[2] || 'all',
    n = +process.argv[3] || 0;
  log('# Lanternspire checks');
  log('');
  log(`Run on ${new Date().toISOString().slice(0, 10)} with Node ${process.version}.`);
  log('');
  if (what === 'floors' || what === 'all') await floors(n || 5000);
  if (what === 'same' || what === 'all') same();
  if (what === 'bots' || what === 'all') await bots(n || 40);
  if (what === 'setups' || what === 'all') await setups(n || 12);
  if (what === 'time' || what === 'all') time();
  if (what === 'all') require('fs').writeFileSync(__dirname + '/checks/results.md', out.join('\n') + '\n');
})();

module.exports = { BOTS, climb, plan };
