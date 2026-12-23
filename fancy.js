/* Lanternspire: things that cost gold and win nothing. Hats, capes, lantern colours, feasts, and whatever Mr. E. Rips keeps
   behind the curtain. Rules and texts only: hats are drawn in sprite.js, the screens are in campui.js.
   The one useful thing in here is the second half: paying to change what a Rare item does. */
(function (root) {
  const LS = root.LS || (typeof require !== 'undefined' ? require('./camp.js') : {});
  const { GEAR, rng, mix } = LS;
  // key: name, price, the floor it shows up on. A price of 0 means it can't be bought, only found behind the curtain
  const HATS = {
    straw: ['Straw hat', 60, 2],
    flowers: ['Flower crown', 90, 4],
    party: ['Party hat', 140, 8],
    bobble: ['Bobble hat', 220, 12],
    ears: ['Cat ears', 320, 16],
    duck: ['A duck', 480, 21],
    chef: ['Chef’s hat', 650, 25],
    frog: ['A frog', 900, 32],
    pancakes: ['Pancakes', 1200, 38],
    top: ['Top hat', 1600, 45],
    teapot: ['Teapot', 2200, 55],
    halo: ['A second-hand moon', 3500, 66],
    nest: ['Somebody’s nest', 0, 0],
    nightcap: ['Nightcap', 0, 0],
    tower: ['A very small tower', 0, 0],
  };
  // capes: two colours. stripes means they take turns
  const CAPES = {
    cherry: ['Cherry cape', 80, 3, '#d8374a', '#d8374a'],
    moss: ['Moss cape', 120, 7, '#5c8a45', '#5c8a45'],
    bee: ['Bee cape', 260, 14, '#f2bf3a', '#3c3040'],
    rain: ['Rainy day cape', 400, 23, '#4f86b8', '#8fbbdc'],
    candy: ['Candy cape', 700, 34, '#f58fb0', '#fff1f4'],
    plum: ['Plum cape', 1100, 48, '#6d3f94', '#8a55b5'],
    gold: ['Golden cape', 4000, 70, '#f0c24a', '#d99a2b'],
    receipt: ['A very long receipt', 0, 0, '#fbf6e6', '#d9d2bd'],
    windows: ['Lit windows', 0, 0, '#2c2a55', '#ffd976'],
    tent: ['A piece of tent', 0, 0, '#d8433f', '#fff1dc'],
  };
  // lantern colours: the light it throws, and the colour of the flame
  const LAMPS = {
    warm: ['Warm, as always', 0, 1, [1.35, 0.92, 0.5], '#ffcf5a'],
    mint: ['Mint', 150, 6, [0.72, 1.28, 0.86], '#9cf2c0'],
    rose: ['Rose', 300, 15, [1.38, 0.72, 0.82], '#ff9db4'],
    violet: ['Violet', 550, 28, [1.02, 0.78, 1.4], '#c9a4ff'],
    moon: ['Moonlight', 1000, 42, [0.85, 1.02, 1.35], '#cfe2ff'],
    brass: ['Old brass', 0, 0, [1.3, 1.02, 0.4], '#e8c34a'],
    frost: ['Draught', 0, 0, [0.66, 1.14, 1.32], '#a8f0ff'],
    dawn: ['First morning', 0, 0, [1.42, 0.84, 0.62], '#ffb48a'],
    crayon: ['Every crayon', 0, 0, null, '#ffffff'],
  };
  // behind the curtain: one thing for every ten floors. what it is, what he says about it, and what comes with it
  const SECRETS = [
    ['A spare doorknob', 200, 'Brass, and still warm. The whole shop shivers a little when you turn it.', 'Careful, please. That tickles.', 'lamp:brass'],
    ['A very long receipt', 600, 'Everybody who ever climbed the stairs is on it, one line each. At the bottom it says: no charge.', 'I never forget a foot.', 'cape:receipt'],
    ['Somebody’s nest', 1100, 'Three blue eggshells and a bit of string. The chicks have flown.', 'They come back to my top window every spring. A top window. Somebody’s.', 'hat:nest'],
    ['A bottle of draught', 1700, 'Hold it to your ear and you can hear wind on a staircase.', 'I’ve had that in my joints since the forties. Floors, not years.', 'lamp:frost'],
    ['A list of lit windows', 2500, 'A hundred little boxes, and a tick for every light that is on tonight. The ink on the last one is wet.', 'I didn’t look. I just know.', 'cape:windows'],
    ['A hand mirror', 3400, 'His sign is behind him. In the mirror it reads the right way round. Jasper looked twice, and then looked at the wall.', 'I’ll have that turned the other way, thank you.', 'lamp:dawn'],
    ['Half a stair', 4500, 'It’s missing from floor 64. He has been limping since floor 64.', 'Those two things have nothing to do with each other.', 'cape:tent'],
    ['A tin of yawn', 5800, 'Luka opened it. He yawned, and every floorboard creaked, all the way down.', 'Pardon me. Long day. They’re all quite long.', 'hat:nightcap'],
    ['A child’s drawing', 7500, 'A tall tower with a smile, holding hands with a girl who has a lantern. On the back: so you won’t be lonely.', 'That one isn’t really for sale. But you may look after it.', 'lamp:crayon'],
    ['A price tag', 10000, 'It says: not for sale. There’s a hole for a string, and there’s plaster on the string.', 'Would you hold this for me? I shan’t need it now. Thank you for coming up.', 'hat:tower'],
  ];
  const FEAST = [
    ['Sandwiches', 'm: Four kinds. FOUR. / p: They’re all cheese. / m: Four kinds of cheese.'],
    ['Soup night', 'l: Soup! / k: Use the spoon, Liam. / l: No. Bonk spoon. / m: The small one has principles.'],
    ['Pancakes', 'n: I flipped one! / p: It’s on the ceiling. / n: It’s a very good flip!'],
    ['A whole roast pumpkin', 'c: And one eats the... outside? / p: The inside. / c: I have eaten nine outsides.'],
    ['Pie', 'k: I cut it fair. Everybody gets the same. / p: Yours is half the pie. / k: I’m the one who cut it.'],
    ['Dumplings', 'm: There’s one left. / p: You have it. / m: You sure? / p: ...Go halves. / n: Eee!'],
    ['Leftovers', 'c: These are from yesterday? / m: Everything’s from yesterday, if you wait. / c: ...That is the wisest thing I have heard in four hundred... in thirty years.'],
    ['Birthday cake', 'k: Whose birthday is it? / n: Nobody’s! / k: Then whose candles? / l: Mine!'],
    ['Breakfast for supper', 'p: This is not supper. / m: Say that again after the eggs. / p: ... / p: It’s supper.'],
    ['Eight bowls', 'k: Two too many. / m: Just enough. / k: In case they’re hungry? / m: In case they’re hungry.'],
    ['Mr. Rips’s own stew', 'r: Old recipe. It’s mostly the building... the billing. The filling. / p: What. / r: More bread?'],
  ];
  // what they say on the next floor, when they have eaten well
  const FULL = ['m: I could climb ten floors. / p: You could roll down ten floors.', 'k: My tummy is a drum. Listen. / l: Bonk.', 'n: That was the BEST supper! / p: It was fine. ...It was good.', 'm: Is it time for the leftovers? / p: We ate an hour ago. / m: So, yes.', 'c: I am full. What an interesting feeling.'];

  const KIND = { hat: HATS, cape: CAPES, lamp: LAMPS };
  const setup = (G) => {
    G.own = G.own || [];
    G.look = G.look || {};
    G.lamp = G.lamp || 'warm';
    G.secrets = G.secrets || 0;
    G.feasts = G.feasts || 0;
    return G;
  };
  const owns = (G, kind, k) => k === 'warm' || (G.own || []).includes(kind + ':' + k);
  // everything the player can see: what is on sale by now, and what they already have
  const onShow = (G, kind) => Object.keys(KIND[kind]).filter((k) => owns(G, kind, k) || (KIND[kind][k][1] && KIND[kind][k][2] <= G.top));
  function getFancy(G, kind, k) {
    setup(G);
    const q = KIND[kind][k];
    if (!q || owns(G, kind, k) || !q[1] || q[2] > G.top || G.gold < q[1]) return false;
    G.gold -= q[1];
    G.own.push(kind + ':' + k);
    return true;
  }
  // put it on. null takes it off
  function dress(G, job, kind, k) {
    setup(G);
    if (k && !owns(G, kind, k)) return false;
    if (kind === 'lamp') G.lamp = k || 'warm';
    else {
      const l = (G.look[job] = G.look[job] || {});
      if (k) l[kind] = k;
      else delete l[kind];
    }
    return true;
  }
  // the next thing behind the curtain, or null
  const secret = (G) => {
    const i = G.secrets || 0;
    return i < SECRETS.length && i < LS.chapterOf(G.top) ? { i, price: SECRETS[i][1] } : null;
  };
  function buySecret(G) {
    setup(G);
    const s = secret(G);
    if (!s || G.gold < s.price) return null;
    G.gold -= s.price;
    G.secrets++;
    const give = SECRETS[s.i][4];
    if (!G.own.includes(give)) G.own.push(give);
    return SECRETS[s.i];
  }
  const feastPrice = (G) => 20 + 15 * LS.strengthAt(G.top);
  function feast(G) {
    setup(G);
    if (G.fed === G.runs || G.gold < feastPrice(G)) return null;
    G.gold -= feastPrice(G);
    G.fed = G.runs;
    return FEAST[G.feasts++ % FEAST.length];
  }
  const isFed = (G) => G.fed !== undefined && G.fed === G.runs;

  /* ---------- changing what a Rare item does ---------- */
  const listFor = (k) => {
    const b = LS.partOf(k).base,
      kind = GEAR[k][1];
    return kind === 'armor' ? LS.RARE_ARMOR : kind === 'charm' ? LS.RARE_CHARM : LS.RARE_WEAPON;
  };
  const canRoll = (k) => !!k && !!LS.partOf(k).x;
  // dearer every time, until the next new floor
  const rollPrice = (G) => 35 * LS.strengthAt(G.top) * (1 + ((G.shop && G.shop.rolls) || 0));
  // where: a hero's job and slot, or null and a place in the stash
  const rollList = (G) => [...G.heroes.flatMap((h) => LS.SLOTS.filter((s) => canRoll(h.gear[s])).map((s) => ({ job: h.job, s, k: h.gear[s] }))), ...[...new Set(G.stash)].filter(canRoll).map((k) => ({ job: null, s: null, k }))];
  function roll(G, job, s, k) {
    if (G.roll || !canRoll(k) || G.gold < rollPrice(G)) return null;
    if (job ? G.heroes.find((h) => h.job === job).gear[s] !== k : !G.stash.includes(k)) return null;
    G.gold -= rollPrice(G);
    G.shop.rolls = (G.shop.rolls || 0) + 1;
    G.rolls = (G.rolls || 0) + 1;
    const p = LS.partOf(k),
      l = listFor(k).filter((q) => q[0] !== p.x && (LS.RARE_FROM[q[0]] || 1) <= LS.chapterOf(G.top));
    // kept in the save until the player picks, so closing the page changes nothing
    G.roll = { job, s, k, to: LS.shuffle(rng(mix(G.seed, G.rolls, 8080)), l).slice(0, 2).map((q) => `${p.base}@${p.s}~${q[0]}`) };
    return G.roll;
  }
  // i: 0 or 1 takes a new one, anything else keeps the old one
  function pickRoll(G, i) {
    const q = G.roll;
    if (!q) return false;
    delete G.roll;
    const n = q.to[i];
    if (!n) return true;
    if (q.job) {
      const h = G.heroes.find((x) => x.job === q.job);
      if (h.gear[q.s] === q.k) h.gear[q.s] = n;
      else if (G.stash.includes(q.k)) G.stash[G.stash.indexOf(q.k)] = n;
    } else if (G.stash.includes(q.k)) G.stash[G.stash.indexOf(q.k)] = n;
    return true;
  }
  Object.assign(LS, { HATS, CAPES, LAMPS, SECRETS, FEAST, FULL, setup, owns, onShow, getFancy, dress, secret, buySecret, feastPrice, feast, isFed, canRoll, rollPrice, rollList, roll, pickRoll });
  if (typeof module !== 'undefined') module.exports = LS;
})(typeof window !== 'undefined' ? window : globalThis);
