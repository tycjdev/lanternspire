/* Finds how strong the monsters must be on floors 11 to 100, with bots:  node tune.js [from] [to]
   24 games climb side by side. On each floor every game tries many layouts, and one number (how tough) is searched until
   the share of first tries that work is what we want. Then everybody plays the floor for real and climbs on. Writes scales.js */
const fs = require('fs');
const LS = require('./camp.js');
const { Worker, isMainThread, parentPort, workerData } = require('worker_threads');
require('os').setPriority(10); // stay out of the way of everything else
const W = 12, PER = 3, TRY = +process.env.TRY || 4;
// what part of first tries should work, for a player who buys and forges what the game suggests
const goal = (f) => {
  const F = LS.FLOORS[f], c = LS.chapterOf(f);
  if (f === 100) return 0.25;
  if (f === 99) return 0.85;
  if (F.boss) return 0.46 - c * 0.008;
  if (F.rules.includes('rest')) return 0.86;
  return 0.83 - 0.035 * ((f % 10) - 1) * 1 - 0.006 * c;
};
const prep = (G) => {
  const r = LS.rng(G.seed + G.runs);
  if (G.offer) LS.takeBless(G, G.offer[Math.floor(r() * G.offer.length)]);
  for (let f; (f = LS.giftDue(G)); ) LS.gift(G, f, r() < 0.5 ? 'a' : 'b');
  G.heroes.forEach((h) => { if (LS.level(G) >= 10 && !h.lock.path) LS.choosePath(G, h, r() < 0.5 ? 'a' : 'b'); });
  LS.auto(G);
  for (let b, n = 0; n++ < 30 && (b = LS.bestBuy(G)); ) LS.buy(G, b.k, b.b.h);
  const o = LS.order(G); if (o) LS.equip(G, o.h, o.k), (o.h.lock[LS.slotOf(o.k)] = 0);
  while (LS.bestForge(G) && LS.buyEmbers(G));
  for (let b, n = 0; n++ < 60 && (b = LS.bestForge(G)) && G.embers >= LS.forgeCost(b.k); ) LS.forge(G, b.h, b.s);
  LS.auto(G);
};
const go = (G, stay) => {
  const R = LS.startRun(G);
  while (!R.done) { R.tick(); if (R.ask) R.choose(stay && R.heroes().length >= 5 && R.heroes().every((h) => h.hp > h.max * 0.35) ? 'clear' : 'up'); }
  return R;
};
if (!isMainThread) {
  let Gs = workerData.games;
  parentPort.on('message', (m) => {
    if (m.k === 'stats') {
      let a = 0, h = 0;
      Gs.forEach((G) => { prep(G); const R = LS.startRun(G); R.u.forEach((u) => { if (!u.team) (a += u.atk / u.cd), (h += u.max); }); });
      parentPort.postMessage({ a, h });
    } else if (m.k === 'try') {
      LS.SCALE[m.f] = m.s;
      let win = 0, n = 0, t = 0, down = 0;
      Gs.forEach((G) => { for (let i = 0; i < TRY; i++) { const c = JSON.parse(JSON.stringify(G)); c.tries[m.f] = 50 + i; const R = go(c, 0); n++; t += R.t; if (R.done === 'won') win++; } });
      parentPort.postMessage({ win, n, t });
    } else if (m.k === 'play') {
      LS.SCALE[m.f] = m.s;
      const o = { tries: 0, t: 0, lvl: 0, gold: 0, emb: 0, stuck: 0 };
      Gs.forEach((G, i) => {
        let n = 0;
        while (!G.cleared.includes(m.f) && n++ < 14) { prep(G); const R = go(G, i % 2); o.t += R.t; const res = LS.finish(G, R); if (!res.won) LS.apply(G, LS.report(G, R, res).tip.do); }
        o.tries += n;
        if (!G.cleared.includes(m.f)) (o.stuck++, G.cleared.push(m.f), (G.top = G.floor = m.f + 1), (G.xp += 100), (G.shop = LS.makeShop(G)));
        o.lvl += LS.level(G); o.gold += G.gold; o.emb += G.embers;
      });
      parentPort.postMessage(o);
    } else if (m.k === 'save') parentPort.postMessage({ Gs });
  });
} else (async () => {
  const from = +process.argv[2] || 11, to = +process.argv[3] || 100, file = process.env.SAVE || (fs.existsSync('../design') ? '../design/' : '') + 'tune-state.json';
  const start = (i) => { const G = LS.newGame(5000 + i); return G; };
  let st = from > 1 && fs.existsSync(file) ? JSON.parse(fs.readFileSync(file)) : null, games = st && st[from] || Array.from({ length: W * PER }, (_, i) => start(i));
  if (st && !st[from]) throw Error(`no saved games for floor ${from}, start from an earlier one`);
  st = st || {};
  const ws = Array.from({ length: W }, (_, i) => new Worker(__filename, { workerData: { games: games.slice(i * PER, i * PER + PER) } }));
  const all = (m) => Promise.all(ws.map((w) => new Promise((r) => (w.once('message', r), w.postMessage(m)))));
  const sum = (l) => l.reduce((a, o) => { for (const k in o) a[k] = (a[k] || 0) + o[k]; return a; }, {});
  const scales = LS.SCALES ? LS.SCALES.slice() : [];
  let k = st.k && st.k[from] || 1, base = st.base;
  st.k = st.k || {};
  for (let f = from; f <= to; f++) {
    st[f] = (await all({ k: 'save' })).flatMap((o) => o.Gs); st.k[f] = k;
    const p = sum(await all({ k: 'stats' }));
    if (f <= 10) { const o = sum(await all({ k: 'play', f, s: LS.SCALE[f] })); if (f === 9) st.base = base = p; console.log(f, 'tries', (o.tries / games.length).toFixed(1), 'lvl', (o.lvl / games.length).toFixed(1), 'gold', Math.round(o.gold / games.length)); fs.writeFileSync(file, JSON.stringify(st)); continue; }
    const g = goal(f), S = (q) => [+(7 * (p.a / base.a) * q).toFixed(2), +(7 * (p.h / base.h) * q).toFixed(2)];
    // search: first find two sides, then halve
    let lo = 0, hi = 0, x = LS.FLOORS[f].boss ? (st.kb || 1) : k, seen = [];
    for (let i = 0; i < 8; i++) {
      const o = sum(await all({ k: 'try', f, s: S(x) })), w = o.win / o.n;
      seen.push([x, w, o.t / o.n]);
      if (Math.abs(w - g) < 0.035) break;
      if (w > g) lo = x; else hi = x;
      x = lo && hi ? Math.sqrt(lo * hi) : w > g ? x * 1.3 : x / 1.3;
      if (lo && hi && hi / lo < 1.03) break;
    }
    const b = seen.slice().sort((a, c) => Math.abs(a[1] - g) - Math.abs(c[1] - g))[0], s = S(b[0]);
    if (LS.FLOORS[f].boss) st.kb = b[0]; else k = k * 0.4 + b[0] * 0.6;
    scales[f - 11] = s;
    const o = sum(await all({ k: 'play', f, s })), N = games.length;
    console.log(f, LS.FLOORS[f].name.padEnd(28), 'want', g.toFixed(2), 'got', b[1].toFixed(2), 'k', b[0].toFixed(2), JSON.stringify(s), 'tries', (o.tries / N).toFixed(1), 'sec', Math.round(b[2]), 'lvl', (o.lvl / N).toFixed(1), 'gold', Math.round(o.gold / N), 'emb', Math.round(o.emb / N), o.stuck ? 'STUCK ' + o.stuck : '');
    fs.writeFileSync(file, JSON.stringify(st));
    fs.writeFileSync('scales.js', `/* How much tougher monsters get on floors 11 to 100: [health, damage]. Measured by tune.js, don't change by hand */\n(function (root) {\n  const LS = root.LS || require('./tower.js');\n  LS.SCALES = ${JSON.stringify(scales).replace(/\],/g, '],\n    ')};\n})(typeof window !== 'undefined' ? window : globalThis);\n`);
  }
  ws.forEach((w) => w.terminate());
})();
