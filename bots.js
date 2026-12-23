/* Bot players for balance. node bots.js [games] [firstSeed] : each plays from floor 1 to 10 and we count attempts */
const LS = require('./camp.js');
if (process.env.K) { const [a, b, c, d] = process.env.K.split(',').map(Number); LS.SCALE = LS.SCALE.map((s, f) => s && [s[0] * (a + ((b - a) * (f - 1)) / 9), s[1] * (c + ((d - c) * (f - 1)) / 9)]); }
const N = +process.argv[2] || 6, S0 = +process.argv[3] || 1, only = process.argv[4];
const BOTS = {
  // never touches anything, always goes up
  hurry: { policy: () => 'up', shop: 0 },
  // buys what the game suggests, goes up
  auto: { policy: () => 'up', shop: 1 },
  // buys, and clears every floor when nobody is tired
  stay: { policy: (R) => (R.heroes().length >= 5 ? 'clear' : 'up'), shop: 1 },
  // buys, stays when healthy, and follows the tips after losing
  thinker: { policy: (R) => (R.heroes().length === 6 && R.heroes().every((h) => h.hp > h.max * 0.4) ? 'clear' : 'up'), shop: 1, tips: 1 },
};
for (const [name, B] of Object.entries(BOTS)) {
  if (only && only !== name) continue;
  const tries = Array(11).fill(0), time = Array(11).fill(0), lvl = Array(11).fill(0), n = Array(11).fill(0), fell = Array(11).fill(0); let done = 0, gold = 0;
  for (let s = 0; s < N; s++) {
    const G = LS.newGame(S0 * 1000 + s); let left = 35;
    while (left-- > 0 && !G.cleared.includes(10)) {
      if (G.offer) LS.takeBless(G, G.offer[s % 3]);
      if (B.shop) { LS.spare(G).forEach((k) => LS.sell(G, k)); for (let b; (b = LS.bestBuy(G)); ) LS.buy(G, b.k, b.b.h); LS.auto(G); }
      const f = G.floor; if (!tries[f] || n[f] <= s) (n[f]++, (lvl[f] += LS.level(G)));
      const R = LS.startRun(G); while (!R.done) { R.tick(); if (R.ask) R.choose(B.policy(R)); }
      tries[f]++; time[f] += R.t; if (R.fell) fell[f]++;
      const res = LS.finish(G, R); if (!res.won && B.tips) LS.apply(G, LS.report(G, R, res).tip.do);
    }
    if (G.cleared.includes(10)) done++; gold += G.gold;
  }
  console.log(name.padEnd(8), 'finished', done + '/' + N, 'tries', tries.slice(1).map((t, i) => (t / Math.max(1, n[i + 1])).toFixed(1)).join(' '), '| lvl', lvl.slice(1).map((t, i) => (t / Math.max(1, n[i + 1])).toFixed(0)).join(' '), '| sec', time.slice(1).map((t, i) => Math.round(t / Math.max(1, tries[i + 1]))).join(' '), '| fell', fell.slice(1).join(' '), '| gold', Math.round(gold / N));
}
