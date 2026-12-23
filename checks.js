/* Lanternspire checks:  node checks.js [floors per part]
   Random floors must be finishable, the same seed must give the same climb, and no climb may hang. */
const LS = require('./camp.js');
const { Worker, isMainThread, parentPort, workerData } = require('worker_threads');
const { T } = LS;
const N = +process.argv[2] || 5000,
  PARTS = 5;

function floors(from, n) {
  const bad = [];
  for (let i = from; i < from + n; i++) {
    const f = (i % 10) + 1,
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
function climbs(from, n) {
  const bad = [];
  let runs = 0;
  for (let i = from; i < from + n; i++) {
    const play = () => {
      const G = LS.newGame(i);
      G.xp = LS.NEED[Math.min(9, i % 10)];
      G.top = G.floor = (i % 10) + 1;
      LS.auto(G);
      const R = LS.startRun(G);
      let k = 0;
      while (!R.done && k++ < 12000) {
        R.tick();
        if (R.ask) R.choose(i % 3 ? 'clear' : 'up');
      }
      if (!R.done) bad.push(`floor ${G.floor}, seed ${i}: still going after ${Math.round(R.t)} seconds`);
      R.u.forEach((u) => (Number.isFinite(u.px + u.py + u.hp) ? 0 : bad.push(`floor ${G.floor}, seed ${i}: a broken number on ${u.type}`)));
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
    c = climbs(workerData * 1000, Math.ceil(N / 125));
  parentPort.postMessage({ bad: [...floors(workerData * n, n), ...c.bad], runs: c.runs });
}
