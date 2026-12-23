/* What is each skill, blessing or item worth?  node balance.js skills|bless|gear [floors] [runs]
   A normal party plays the same layouts with and without one thing. Prints points of winning chance gained or lost */
const LS = require('./camp.js');
const { Worker, isMainThread, parentPort, workerData } = require('worker_threads');
const kind = process.argv[2] || 'skills', FL = (process.argv[3] || '34,57,83').split(',').map(Number), N = +process.argv[4] || 160, W = 14;
const LV = (f) => Math.min(50, Math.round(9 + (f - 10) * 0.5));
// the party a player has on floor f, more or less
function party(f, i) {
  const G = LS.newGame(9000 + i), r = LS.rng(i * 13 + f);
  G.cleared = Array.from({ length: f - 1 }, (_, k) => k + 1); G.top = G.floor = f; G.xp = LS.NEED[LV(f)];
  LS.WINDOW.forEach((w) => w[0] < f && LS.gift(G, w[0], r() < 0.5 ? 'a' : 'b'));
  G.heroes.forEach((h) => { LS.choosePath(G, h, r() < 0.5 ? 'a' : 'b'); });
  const s = LS.strengthAt(f), B = { warden: 'blade', archer: 'bow', lamp: 'staff', mender: 'staff', bell: 'bell', dancer: 'spoon' };
  G.heroes.forEach((h) => { h.gear = { weapon: `${B[h.job]}@${s}`, armor: `coat@${s}`, charm: `stone@${s - 1}` }; h.lock = { weapon: 1, armor: 1, charm: 1 }; });
  LS.auto(G); return G;
}
const win = (G, i) => { G.tries[G.floor] = 300 + i; const R = LS.startRun(G, G.floor, 'up').run(); return R.done === 'won' ? 1 : 0; };
const cases = () => {
  const l = [];
  const own = (k) => k.split('.')[0];
  if (kind === 'skills') Object.keys(LS.SKILLS).filter((k) => k.includes('.')).forEach((k) => l.push([k, FL.filter((f) => k[k.length - 1] !== '4' ? LV(f) >= LS.opensAt(own(k), k) + 3 : false)]));
  if (kind === 'paths') Object.keys(LS.HEROES).forEach((j) => l.push([j, FL]));
  if (kind === 'bless') Object.keys(LS.BLESS).forEach((k) => l.push([k, FL.filter((f) => LS.BLESS[k][2] === 'boss' ? true : 1)]));
  if (kind === 'gear') { LS.LEGENDS.forEach((q) => l.push([`L:${q[0]}`, FL])); LS.ANCIENTS.forEach((a) => l.push([`A:${a[0]}`, FL])); LS.SETS.forEach((s) => l.push([`S:${s[0]}`, FL])); [...LS.RARE_WEAPON, ...LS.RARE_ARMOR, ...LS.RARE_CHARM].forEach((x, i) => l.push(['~' + x[0], FL])); }
  return l.filter((q) => q[1].length && (!process.env.ONLY || process.env.ONLY.split('|').includes(q[0])));
};
const slotOfRare = (n) => LS.RARE_WEAPON.some((q) => q[0] === n) ? 'weapon' : LS.RARE_ARMOR.some((q) => q[0] === n) ? 'armor' : 'charm';
function trial(k, f, i, on) {
  const G = party(f, i), l = LS.level(G), s = LS.strengthAt(f);
  if (kind === 'skills') {
    const j = k.split('.')[0], h = G.heroes.find((q) => q.job === j), p = k.split('.')[1][0];
    if (p !== 's') LS.choosePath(G, h, p);
    const rest = LS.HEROES[j].skills.slice(); h.lock.skills = 1;
    h.on = rest.slice(0, LS.slotsAt(l) - 1); if (on) h.on.push(k);
  } else if (kind === 'paths') { const h = G.heroes.find((q) => q.job === k); LS.choosePath(G, h, on ? 'b' : 'a'); }
  else if (kind === 'bless') { delete G.gifts[Number(k.slice(1, -1))]; G.bless = []; if (on) k[0] === 'w' && /\d/.test(k) ? (G.gifts[+k.slice(1, -1)] = k.slice(-1), G.cleared.includes(+k.slice(1, -1)) || G.cleared.push(+k.slice(1, -1))) : G.bless.push(k); }
  else if (k[0] === '~') { const n = k.slice(1), sl = slotOfRare(n), h = G.heroes[i % 6]; if (on) h.gear[sl] = h.gear[sl].split('~')[0] + k; }
  else if (k[0] === 'S') { const h = G.heroes.find((q) => 'S:' + q.job === k); [0, 1, 2].forEach((n) => (h.gear[LS.SLOTS[n]] = on ? `${k}.${n}@${s}` : h.gear[LS.SLOTS[n]].split('@')[0] + '@' + s)); }
  else { const h = G.heroes.find((q) => LS.useful(q.job, `${k}@${s}`)) , q = G.heroes[i % 6], w = LS.GEAR[`${k}@${s}`][8] ? h : q, sl = LS.slotOf(`${k}@${s}`); w.gear[sl] = on ? `${k}@${s}` : w.gear[sl].split('@')[0] + '@' + s; }
  return win(G, i);
}
if (!isMainThread) {
  // first how tough each floor must be for this party to win about 55%
  parentPort.on('message', (m) => {
    if (m.k === 'cal') { let w = 0; LS.SCALE[m.f] = m.s; for (let i = m.i; i < m.n; i += W) w += win(party(m.f, i), i); return parentPort.postMessage({ w }); }
    for (const f in m.S) LS.SCALE[f] = m.S[f];
    const out = {};
    m.C.forEach(([k, fl]) => { out[k] = fl.map((f) => { let a = 0, b = 0, n = 0; for (let i = m.i; i < N; i += W) (n++, (a += trial(k, f, i, 0)), (b += trial(k, f, i, 1))); return [a, b, n]; }); });
    parentPort.postMessage(out);
  });
} else (async () => {
  const t0 = Date.now(), ws = Array.from({ length: W }, () => new Worker(__filename, { argv: process.argv.slice(2) }));
  const all = (m) => Promise.all(ws.map((w, i) => new Promise((r) => (w.once('message', r), w.postMessage({ ...m, i })))));
  const S = {};
  for (const f of FL) { let lo = 0, hi = 0, x = 6 + f * 1.2, w = 0; for (let k = 0; k < 9; k++) { w = (await all({ k: 'cal', f, s: [x, x], n: 140 })).reduce((a, o) => a + o.w, 0) / 140; if (Math.abs(w - 0.55) < 0.05) break; if (w > 0.55) lo = x; else hi = x; x = lo && hi ? Math.sqrt(lo * hi) : w > 0.55 ? x * 1.4 : x / 1.4; } S[f] = [+x.toFixed(1), +x.toFixed(1)]; console.log('floor', f, 'scale', S[f][0], 'win', w.toFixed(2)); }
  const C = cases(), R = await all({ S, C });
  const rows = C.map(([k, fl]) => { const d = fl.map((_, q) => { let a = 0, b = 0, n = 0; R.forEach((o) => { a += o[k][q][0]; b += o[k][q][1]; n += o[k][q][2]; }); return ((b - a) / n) * 100; }); return [k, d.reduce((x, y) => x + y, 0) / d.length, d]; }).sort((a, b) => b[1] - a[1]);
  console.log(rows.map((r) => `${r[0]} ${r[1].toFixed(0)}`).join(', '));
  console.log(Math.round((Date.now() - t0) / 1000) + 's'); ws.forEach((w) => w.terminate());
})();
