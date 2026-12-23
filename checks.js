/* Lanternspire checks:  node checks.js [floors per part]
   Random floors must be finishable, the same seed must give the same climb, and no climb may hang. */
const LS = require('./camp.js');
const { Worker, isMainThread, parentPort, workerData } = require('worker_threads');
const { T } = LS;
const N = +process.argv[2] || 5000,
  PARTS = 14;

function floors(from, n) {
  const bad = [];
  for (let i = from; i < from + n; i++) {
    const f = (i % 100) + 1,
      L = LS.makeFloor(i * 7 + 3, f, i % 4),
      K = (x, y) => y * L.W + x,
      reach = (doors) => {
        const s = new Uint8Array(L.W * L.H),
          q = [K(L.start.x, L.start.y)];
        s[q[0]] = 1;
        while (q.length) {
          const k = q.pop();
          for (const d of [1, -1, L.W, -L.W]) {
            const m = k + d,
              t = L.t[m];
            if (!s[m] && (t === T.FLOOR || t === T.WATER || t === T.STAIRS || (doors && t === T.DOOR))) (s[m] = 1), q.push(m);
          }
        }
        // standing next to something is enough to use it
        return (p) => p && [0, 1, -1, L.W, -L.W].some((d) => s[K(p.x, p.y) + d]);
      },
      shut = reach(0),
      open = reach(1),
      say = (w) => bad.push(`floor ${f}, seed ${i * 7 + 3}: ${w}`);
    if (!open(L.stairs)) say('the stairs cannot be reached');
    if (L.key && !shut(L.key)) say('the key is behind its own door');
    (L.chests || []).forEach((c) => open(c) || say('a chest cannot be reached'));
    (L.mons || L.foes || []).forEach((m) => open(m) || say('a monster cannot be reached'));
  }
  return bad;
}
// a party as it could be on any floor: random gear, skills, paths and blessings
function anyParty(i) {
  const r = LS.rng(i * 77 + 5),
    pick = (l) => l[Math.floor(r() * l.length)],
    f = (i % 100) + 1,
    G = LS.newGame(i + 1),
    s = LS.strengthAt(f);
  G.cleared = Array.from({ length: f - 1 }, (_, k) => k + 1);
  G.top = G.floor = f;
  G.xp = LS.NEED[Math.min(50, Math.max(1, Math.round(f * 0.55 + r() * 8)))];
  LS.WINDOW.forEach((w) => w[0] < f && LS.gift(G, w[0], pick('ab')));
  Object.keys(LS.BLESS).forEach((k) => LS.BLESS[k][2] !== 'boss' && LS.BLESS[k][3] <= LS.chapterOf(f) && r() < 0.15 && G.bless.push(k));
  G.heroes.forEach((h) => {
    if (LS.level(G) >= 10) LS.choosePath(G, h, pick('ab'));
    h.on = LS.shuffle(r, LS.known(G, h)).slice(0, LS.slotsAt(LS.level(G)));
    h.lock.skills = 1;
    const own = (l) => l.filter((k) => LS.GEAR[k] && LS.useful(h.job, k)),
      L = LS.LEGENDS.map((l) => `L:${l[0]}@${s}`),
      S = [0, 1, 2].map((n) => `S:${h.job}.${n}@${s}`),
      A = LS.ANCIENTS.map((a) => `A:${a[0]}@${s}`),
      N = Array.from({ length: 12 }, () => LS.rollGear(r, f, 1));
    LS.SLOTS.forEach((q) => {
      const l = own(r() < 0.4 ? L : r() < 0.4 ? S : r() < 0.3 ? A : N).filter((k) => LS.slotOf(k) === q);
      if (f > 3 && l.length) G.stash.push(l[0]), LS.wear(G, h, l[0]);
      h.lock[q] = 1;
    });
  });
  G.orders = { mood: pick(['brave', 'careful']), fight: pick(['hold', 'charge']) };
  LS.auto(G);
  return G;
}
function climbs(from, n) {
  const bad = [];
  let runs = 0;
  // every part takes its own share of all hundred floors
  for (let i = from; i < from + n * PARTS; i += PARTS) {
    const f = (i % 100) + 1,
      play = () => {
        let k = 0,
          calm = 0,
          G,
          R;
        try {
          G = anyParty(i);
          R = LS.startRun(G);
          while (!R.done && k++ < 14000) {
            const T1 = R.t;
            R.tick();
            // walking for minutes without meeting anything means they are lost
            calm = R.mode === 'walk' ? calm + R.t - T1 : 0;
            if (calm > 150) {
              bad.push(`floor ${f}, seed ${i}: lost for ${Math.round(calm)} seconds, going to ${R.goal && R.goal.k}`);
              break;
            }
            if (R.ask) R.choose(i % 3 ? 'clear' : 'up');
          }
          LS.report(G, R, LS.finish(G, R));
          G.bless.concat(Object.keys(G.gifts)).length;
        } catch (e) {
          bad.push(`floor ${f}, seed ${i}: ${e.stack.split('\n').slice(0, 3).join(' ')}`);
          return 0;
        }
        if (!R.done) bad.push(`floor ${f}, seed ${i}: still going after ${Math.round(R.t)} seconds, ${R.mode}, ${R.foesAll().filter((e) => e.awake).map((e) => e.type)}`);
        R.u.forEach((u) => (Number.isFinite(u.px + u.py + u.hp + u.max + u.atk) ? 0 : bad.push(`floor ${f}, seed ${i}: a broken number on ${u.type}`)));
        if (!Number.isFinite(G.gold + G.xp + G.embers)) bad.push(`floor ${f}, seed ${i}: a broken purse`);
        runs++;
        return R.sig();
      };
    if (play() !== play()) bad.push(`seed ${i}: two climbs with one seed came out different`);
  }
  return { bad, runs };
}
if (isMainThread) {
  const t0 = Date.now();
  let left = PARTS,
    bad = [],
    runs = 0;
  for (let i = 0; i < PARTS; i++)
    new Worker(__filename, { workerData: i, argv: [N] }).on('message', (m) => {
      bad.push(...m.bad);
      runs += m.runs;
      if (--left) return;
      console.log(`${N} floors and ${runs} climbs in ${Math.round((Date.now() - t0) / 1000)} s`);
      console.log(bad.length ? `FAIL, ${bad.length} problems\n` + bad.slice(0, 20).join('\n') : 'PASS, every floor can be finished, same seed gives the same climb, nothing hangs');
      process.exitCode = bad.length ? 1 : 0;
    });
} else {
  const n = Math.ceil(N / PARTS),
    c = climbs(workerData, Math.max(Math.ceil(300 / PARTS), Math.ceil(N / PARTS / 5)));
  parentPort.postMessage({ bad: [...floors(workerData * n, n), ...c.bad], runs: c.runs });
}
