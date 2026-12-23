/* Lanternspire: camp rules. The party's level, skills, gear, Auto, the shop, blessings, the scouting report, and what decided a run.
   No drawing in here, so the bots in checks.js prepare at camp exactly like a player does. */
(function (root) {
  const LS = root.LS || require('./run.js');
  const { HEROES, JOBS, SKILLS, SKILL_AT, slotsAt, GEAR, slotOf, useful, SUPPLY, MON, HIT, FLOORS, TOP, rng, mix, shuffle } = LS;
  const MAXLVL = 10,
    SLOTS = ['weapon', 'armor', 'charm'],
    ORDER = ['warden', 'archer', 'bell', 'mender', 'lamp', 'dancer'];

  // experience for each level. The whole party shares one level. Going straight up gets to about 8 by the boss, clearing floors gets to 10
  const NEED = [0, 0, 100, 210, 330, 460, 600, 750, 910, 1080, 1260];
  const levelFor = (xp) => {
    let l = 1;
    while (l < MAXLVL && xp >= NEED[l + 1]) l++;
    return l;
  };
  const level = (G) => levelFor(G.xp);

  // one small blessing from the lantern after floors 4 and 7
  const BLESS = {
    wick: ['Long wick', 'The light reaches 1 tile further', 'light'],
    sight: ['Far sight', 'See monsters from far away, even through the fog', 'light'],
    warm: ['Warm hearts', 'Everyone has 6% more health', 'party'],
    elbows: ['Sharp elbows', 'Everyone hits 5% harder', 'party'],
    shoes: ['Good shoes', 'Walks 15% faster between fights', 'party'],
    hands: ['Handshake', 'Heroes standing side by side take 10% less damage', 'party'],
    whisper: ['Whisper', 'Monsters notice the party later', 'path'],
    boot: ['Lucky boot', 'The first spikes on each floor don’t work', 'path'],
    nose: ['Good nose', 'The party finds the way up sooner', 'path'],
    keepers: ['Finders keepers', 'If the party loses, it keeps the best thing it found', 'treasure'],
  };
  const BLESS_AT = [4, 7];

  function newGame(seed) {
    seed = seed >>> 0 || 1;
    const G = {
      v: 2,
      seed,
      floor: 1,
      top: 1,
      cleared: [],
      full: [],
      tries: {},
      gold: 40,
      xp: 0,
      heroes: ORDER.map((job) => ({ job, on: HEROES[job].skills.slice(0, 2), path: null, gear: { weapon: null, armor: null, charm: null }, lock: {} })),
      auto: true,
      orders: { mood: 'brave', fight: 'hold' },
      pocket: 'bread',
      pocketLock: false,
      bless: [],
      offer: null,
      stash: [],
      shop: null,
      runs: 0,
      wins: 0,
      goals: {},
      last: null,
      seen: {},
    };
    G.shop = makeShop(G);
    auto(G);
    return G;
  }
  const knownAt = (job, l) => HEROES[job].skills.filter((_, i) => SKILL_AT[i] <= l);
  const known = (G, h) => knownAt(h.job, level(G));
  // the level a skill opens at
  const opensAt = (job, k) => SKILL_AT[HEROES[job].skills.indexOf(k)];
  // put skill k in, taking out `out` if there is no room
  function setSkill(G, h, k, out) {
    if (!known(G, h).includes(k) || h.on.includes(k)) return false;
    if (h.on.length < slotsAt(level(G))) h.on.push(k);
    else {
      const i = h.on.indexOf(out);
      if (i < 0) return false;
      h.on[i] = k;
    }
    h.lock.skills = 1;
    return true;
  }
  const pathReady = (G, h) => level(G) >= MAXLVL && !h.path;
  function choosePath(G, h, p) {
    if (level(G) < MAXLVL || !HEROES[h.job].paths[p]) return false;
    h.path = p;
    h.lock.path = 1;
    return true;
  }

  /* ---------- Auto: a decent set-up for the next floor. Anything the player changed by hand stays as it is ---------- */
  // which skills suit this floor. Decent, not perfect: a player who thinks can beat it
  function skillPlan(G, job) {
    const F = FLOORS[G.floor],
      has = (m) => !!F.mons[m],
      s = {};
    HEROES[job].skills.forEach((k, i) => (s[k] = 4 - i * 0.5));
    const up = (k, v) => k in s && (s[k] += v);
    if (has('brute')) (up('shove', 2), up('backstab', 2));
    if (has('shade') || F.dark) (up('flare', 2), up('ward', 1), up('taunt', -1), up('iron', 1.5));
    if (has('moth') || has('spitter')) (up('eye', 1), up('ward', 1));
    if (F.boss) (up('revive', 2), up('iron', 2), up('finish', 1), up('alarm', 1.5), up('ward', 1));
    if (F.queen) (up('alarm', 1), up('revive', 1));
    if (F.water) (up('pin', 1), up('trim', 1));
    return s;
  }
  function gearScore(job, k) {
    const e = GEAR[k][4],
      tank = job === 'warden' || job === 'bell' || job === 'dancer';
    return GEAR[k][5] * 10 + (e.hide ? (tank ? -4 : 4) : 0) + (e.slow ? -2 : 0) + (e.def && tank ? 3 : 0) + (e.gold ? -8 : 0) + (e.heal ? 1 : 0) + (e.light ? -6 : 0);
  }
  function auto(G) {
    if (!G.auto) return;
    const l = level(G);
    G.heroes.forEach((h) => {
      const n = slotsAt(l),
        ks = known(G, h),
        plan = skillPlan(G, h.job),
        want = ks.slice().sort((a, b) => plan[b] - plan[a]);
      if (!h.lock.skills) h.on = want.slice(0, n);
      else while (h.on.length < Math.min(n, ks.length)) h.on.push(want.find((k) => !h.on.includes(k)));
      if (l >= MAXLVL && !h.path) h.path = 'a';
    });
    if (!G.pocketLock) {
      const F = FLOORS[G.floor];
      G.pocket = F.boss || F.queen ? 'tea' : F.traps && G.floor === 9 ? 'rope' : 'bread';
    }
    // wear the best of what they own
    for (let i = 0; i < 40; i++) {
      let b = null;
      G.stash.forEach((k) =>
        G.heroes.forEach((h) => {
          const s = slotOf(k);
          if (h.lock[s] || !useful(h.job, k)) return;
          const v = gearScore(h.job, k) - (h.gear[s] ? gearScore(h.job, h.gear[s]) : 0);
          if (v > 0 && (!b || v > b.v)) b = { v, h, k };
        }),
      );
      if (!b) break;
      wear(G, b.h, b.k);
    }
  }
  function wear(G, h, k) {
    const i = G.stash.indexOf(k),
      s = slotOf(k);
    if (i < 0 || !useful(h.job, k)) return false;
    G.stash.splice(i, 1);
    if (h.gear[s]) G.stash.push(h.gear[s]);
    h.gear[s] = k;
    return true;
  }

  /* ---------- gear and the shop ---------- */
  // what item k would do for hero h: 'new' fills an empty slot, 'up' beats what they wear, 'swap' trades, null is no use
  function worth(h, k) {
    if (!useful(h.job, k)) return null;
    const o = h.gear[slotOf(k)];
    if (!o) return 'new';
    if (o === k) return null;
    return GEAR[k][5] > GEAR[o][5] ? 'up' : GEAR[k][5] === GEAR[o][5] ? 'swap' : null;
  }
  function equip(G, h, k) {
    if (!wear(G, h, k)) return false;
    h.lock[slotOf(k)] = 1;
    return true;
  }
  function unequip(G, h, s) {
    if (!h.gear[s]) return false;
    G.stash.push(h.gear[s]);
    h.gear[s] = null;
    h.lock[s] = 1;
    return true;
  }
  const price = (k) => GEAR[k][2],
    sellPrice = (k) => Math.round(GEAR[k][2] * 0.4);
  function buy(G, k, h) {
    const i = G.shop.items.indexOf(k);
    if (i < 0 || G.gold < price(k)) return false;
    G.gold -= price(k);
    G.shop.items.splice(i, 1);
    G.stash.push(k);
    if (h) wear(G, h, k);
    return true;
  }
  function sell(G, k) {
    const i = G.stash.indexOf(k);
    if (i < 0) return false;
    G.stash.splice(i, 1);
    G.gold += sellPrice(k);
    return true;
  }
  // things in the stash that are no better than what everybody already wears
  const spare = (G) => G.stash.filter((k) => !G.heroes.some((h) => ['new', 'up'].includes(worth(h, k))));
  // who would gain the most from item k
  const bestFor = (G, k) =>
    G.heroes
      .map((h) => ({ h, w: worth(h, k), v: useful(h.job, k) ? gearScore(h.job, k) - (h.gear[slotOf(k)] ? gearScore(h.job, h.gear[slotOf(k)]) : 0) : -99 }))
      .filter((q) => q.w === 'new' || q.w === 'up')
      .sort((a, b) => b.v - a.v)[0] || null;
  const bestBuy = (G) => {
    const l = G.shop.items.filter((k) => G.gold >= price(k)).map((k) => ({ k, b: bestFor(G, k) })).filter((q) => q.b);
    return l.sort((a, b) => b.b.v / price(b.k) - a.b.v / price(a.k))[0] || null;
  };
  function makeShop(G) {
    const f = G.top,
      r = rng(mix(G.seed, f, 4242)),
      cap = f <= 2 ? 1 : f <= 6 ? 2 : 3,
      all = Object.keys(GEAR).filter((k) => GEAR[k][5] <= cap && GEAR[k][5] >= cap - 1),
      w = shuffle(r, all.filter((k) => slotOf(k) === 'weapon')),
      a = shuffle(r, all.filter((k) => slotOf(k) === 'armor')),
      c = shuffle(r, all.filter((k) => slotOf(k) === 'charm'));
    const best = (l) => l.sort((x, y) => GEAR[y][5] - GEAR[x][5]);
    // coats sell more than once, everybody needs one
    return { floor: f, items: [...best(w).slice(0, 3), ...best(a).slice(0, 1), ...a.slice(0, 1), ...best(c).slice(0, 1)] };
  }

  /* ---------- scouting: Liam looks, Luka explains ---------- */
  const LIKES = { heavy: 'Joma', arrow: 'Jasper', fire: 'Jon', bell: 'Luka', quick: 'Liam', light: 'Lukrecia' };
  function scout(G, f = G.floor) {
    const F = FLOORS[f],
      kinds = Object.keys(F.mons);
    if (F.queen) kinds.push('queen');
    if (F.boss) kinds.unshift('keeper');
    return {
      f,
      name: F.name,
      time: F.time,
      liam: F.liam,
      luka: F.luka,
      special: F.special,
      goal: F.goal[1],
      find: F.find,
      mons: kinds.map((k) => ({ k, name: MON[k].name, text: MON[k].text, good: MON[k].weak ? LIKES[MON[k].weak] : null, bad: MON[k].tough ? LIKES[MON[k].tough] : null })),
    };
  }
  const camp = (G, policy) => ({ lvl: level(G), heroes: G.heroes, orders: G.orders, pocket: G.pocket && G.gold >= SUPPLY[G.pocket][1] ? G.pocket : null, bless: G.bless, policy });
  // are we ready? One practice walk on a different layout of the same floor. The page adds up a few of these
  function practice(G, i, policy = 'up') {
    const R = new LS.Run(camp(G, policy), LS.makeFloor(mix(G.seed, 99, i), G.floor, 900 + i)).run();
    return R.done === 'won' && !R.fell ? 1 - R.st.down.length * 0.1 : 0;
  }
  const feeling = (v) =>
    v > 0.86 ? ['Ready', 'Luka says we’ll be fine.'] : v > 0.6 ? ['Should be OK', 'Luka says probably. Joma says let’s eat first.'] : v > 0.3 ? ['Risky', 'Luka is holding Liam’s hand very tightly.'] : ['Not yet', 'Luka says can we please not.'];

  /* ---------- runs ---------- */
  const floorOf = (G, f) => LS.makeFloor(G.seed, f, G.tries[f] || 0);
  function startRun(G, f = G.floor, policy = 'ask') {
    const c = camp(G, policy),
      run = new LS.Run(c, floorOf(G, f));
    run.paid = c.pocket;
    return run;
  }
  function finish(G, run) {
    const won = run.done === 'won',
      f = run.f,
      first = won && !G.cleared.includes(f),
      full = won && !!run.st.full && !run.fell,
      before = level(G),
      out = { won, f, first, full, fell: !!run.fell, lostSince: run.lost || null, xp: 0, gold: 0, items: [], gems: 0, goal: null, bless: false };
    G.runs++;
    G.tries[f] = (G.tries[f] || 0) + 1;
    // the pocket item is only paid for if it was needed
    if (run.paid && run.used) {
      out.used = run.paid;
      G.gold = Math.max(0, G.gold - SUPPLY[run.paid][1]);
    }
    const take = (list) =>
      list.forEach((b) => {
        if (b.gem) out.gems += b.gem;
        else {
          out.items.push(b.gear);
          G.stash.push(b.gear);
        }
      });
    if (won) {
      G.wins++;
      out.gold = run.gold + (first ? 12 + 4 * f : 0) + (full ? 6 + 2 * f : 0);
      take(run.found);
      out.gold += out.gems;
      G.gold += out.gold;
      const g = FLOORS[f].goal,
        ok = goalDone(g[0], run);
      out.goal = { name: g[1], ok, prize: 0 };
      if (ok && !G.goals[f]) {
        G.goals[f] = 1;
        out.goal.prize = 10 + 4 * f;
        G.gold += out.goal.prize;
        out.xp += 20;
      }
      if (full && !G.full.includes(f)) {
        G.full.push(f);
        out.xp += 25;
      }
      out.xp += first ? (FLOORS[f].boss ? 200 : 100) : 20;
      if (first) {
        G.cleared.push(f);
        if (BLESS_AT.includes(f)) {
          G.offer = offer(G);
          out.bless = true;
        }
        if (f < TOP) {
          G.top = Math.max(G.top, f + 1);
          G.shop = makeShop(G);
        }
      }
      if (f < TOP) G.floor = Math.min(G.top, f + 1);
    } else {
      G.fails = G.fails || {};
      G.fails[f] = (G.fails[f] || 0) + 1;
      // a lost climb always teaches a little, so nobody can get stuck under a floor for good
      if (!G.cleared.includes(f)) out.xp = 12 + f * 3;
      out.lostGold = run.gold;
      if (G.bless.includes('keepers')) {
        const b = run.found.filter((q) => q.gear).sort((a, c) => GEAR[c.gear][5] - GEAR[a.gear][5])[0];
        if (b) take([b]);
      }
      out.lostItems = run.found.length - out.items.length;
    }
    G.xp += out.xp;
    out.levels = level(G) - before;
    auto(G);
    return out;
  }
  function offer(G) {
    const r = rng(mix(G.seed, 777, G.bless.length)),
      left = shuffle(r, Object.keys(BLESS).filter((k) => !G.bless.includes(k))),
      out = [];
    left.forEach((k) => out.length < 3 && !out.some((q) => BLESS[q][2] === BLESS[k][2]) && out.push(k));
    return out;
  }
  function takeBless(G, k) {
    if (!G.offer || !G.offer.includes(k)) return false;
    G.bless.push(k);
    G.offer = null;
    return true;
  }
  function goalDone(k, run) {
    const s = run.st;
    if (k === 'chests') return run.chests.every((c) => c.open);
    if (k === 'down') return s.down.length === 0;
    if (k === 'back') return s.back >= 25;
    if (k === 'frozen') return (s.mix.frozen || 0) >= 5;
    if (k === 'queen') return !!s.queen;
    return false;
  }

  /* ---------- the report: what decided the run, in plain words ---------- */
  const TIPS = {
    Biter: 'Biters come in packs. Luka’s Toll and Jon’s Fireball deal with groups.',
    'Gloom moth': 'Moths sit on the lantern and the fog closes in. Jasper shoots flying things first.',
    Spitter: 'Spitters hit from far away. “Charge in” catches them, because their aim is bad up close.',
    Shade: 'Shades walk past Joma to the weakest hero. Light dazzles them: Jon’s Flare, or Lukrecia healing nearby.',
    Digger: 'Diggers pop up next to the weakest hero. Luka’s bell hurts them most.',
    Husk: 'Husks are tough from the front. Liam’s Bonk works from behind, and a stun stops the big smash.',
    Lidjaw: 'Some chests bite. Bread in the pocket helps.',
    'Mother Mire': 'Mother Mire keeps hatching Biters. Fire hurts her most, and “Charge in” ends it sooner.',
    'The Snuffer': 'The Snuffer pulls in whoever stands far from the lantern. Choose “Stay together”.',
    Spikes: 'Hidden spikes hurt whoever steps on them. A Rope in the pocket makes them harmless.',
    Fire: 'Something burned them.',
  };
  function report(G, run, res) {
    const s = run.st,
      nm = (j) => HEROES[j].name,
      list = (a) => (a.length > 1 ? a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1] : a[0]),
      top = Object.entries(s.took).sort((a, b) => b[1] - a[1])[0],
      lines = [];
    let head;
    if (res.won) {
      head = res.fell ? 'So close! But the floor is cleared' : res.full ? `Floor ${run.f}, every last bit of it!` : res.first ? `Floor ${run.f} cleared!` : `Floor ${run.f} cleared again`;
      if (res.fell) lines.push(res.lostSince && (res.lostSince.gold || res.lostSince.items) ? `They found the way up, stayed, and got too tired. The ${res.lostSince.gold} gold${res.lostSince.items ? ` and ${res.lostSince.items} item${res.lostSince.items > 1 ? 's' : ''}` : ''} from after that are lost.` : 'They found the way up, stayed, and got too tired.');
      else lines.push(s.down.length ? `${list([...new Set(s.down)].map(nm))} sat down for a while, but the party made it.` : 'Nobody sat down.');
    } else {
      head = run.why === 'time' ? 'The party got lost and tired' : `Everyone sat down on floor ${run.f}`;
      const d = s.firstDown;
      if (d) lines.push(`${nm(d.type)} sat down first, worn out by ${d.by === 'Spikes' ? 'hidden spikes' : d.by.startsWith('The ') || d.by.startsWith('Mother') ? d.by : 'a ' + d.by}${d.dark ? ' in the dark' : ''}.`);
      if (top && (!d || top[0] !== d.by)) lines.push(`Most of the damage came from ${top[0].startsWith('The ') || top[0].startsWith('Mother') ? top[0] : top[0] + (top[0].endsWith('s') ? '' : 's')}.`);
    }
    return { head, lines, tip: res.won ? null : suggest(G, run), top: top ? top[0] : null, topTip: top ? TIPS[top[0]] : null };
  }
  // one change to try, using what the player already has
  function suggest(G, run) {
    const top = Object.entries(run.st.took).sort((a, b) => b[1] - a[1])[0],
      name = top && top[0],
      l = level(G),
      hero = (j) => G.heroes.find((h) => h.job === j),
      o = [],
      sk = (j, k) => {
        const h = hero(j);
        if (known(G, h).includes(k) && !h.on.includes(k)) o.push({ t: `Turn on ${HEROES[j].name}’s ${SKILLS[k][0]}.`, do: { skill: [j, k] } });
      };
    if (name === 'Spikes' && G.pocket !== 'rope') o.push({ t: 'Put a Rope in the pocket.', do: { pocket: 'rope' } });
    if (name === 'Husk') (sk('dancer', 'backstab'), sk('warden', 'shove'));
    if (name === 'Shade') (sk('lamp', 'flare'), sk('mender', 'ward'));
    if (name === 'Biter' || name === 'Digger') (sk('lamp', 'blast'), sk('bell', 'toll'));
    if ((name === 'Spitter' || name === 'Mother Mire') && G.orders.fight === 'hold') o.push({ t: 'Set the fight plan to “Charge in”.', do: { orders: { fight: 'charge' } } });
    if (name !== 'Spitter' && name !== 'Mother Mire' && G.orders.fight === 'charge') o.push({ t: 'Set the fight plan to “Stay together”.', do: { orders: { fight: 'hold' } } });
    const b = bestBuy(G);
    if (b) o.push({ t: `Buy the ${GEAR[b.k][0]} for ${HEROES[b.b.h.job].name}.`, do: { buy: b.k } });
    if (G.orders.mood === 'brave' && !FLOORS[run.f].boss) o.push({ t: 'Set the walk to “Careful”, so they go around what they can.', do: { orders: { mood: 'careful' } } });
    if (l >= 2) (sk('warden', 'iron'), sk('mender', 'ward'));
    if (G.pocket !== 'tea') o.push({ t: 'Put Wake-up tea in the pocket.', do: { pocket: 'tea' } });
    return o[0] || { t: 'Go again. The floor will be laid out differently.', do: null };
  }
  function apply(G, d) {
    if (!d) return;
    if (d.orders) Object.assign(G.orders, d.orders);
    if (d.pocket) (G.pocket = d.pocket), (G.pocketLock = true);
    if (d.buy) {
      const b = bestFor(G, d.buy);
      buy(G, d.buy, b && b.h);
    }
    if (d.skill) {
      const h = G.heroes.find((q) => q.job === d.skill[0]),
        plan = skillPlan(G, h.job);
      setSkill(G, h, d.skill[1], h.on.slice().sort((a, b) => plan[a] - plan[b])[0]);
    }
  }

  Object.assign(LS, { MAXLVL, NEED, SLOTS, BLESS, BLESS_AT, levelFor, level, newGame, knownAt, known, opensAt, setSkill, pathReady, choosePath, auto, worth, wear, equip, unequip, price, sellPrice, buy, sell, spare, bestFor, bestBuy, makeShop, scout, practice, feeling, floorOf, startRun, finish, offer, takeBless, goalDone, report, suggest, apply, TIPS });
  if (typeof module !== 'undefined') module.exports = LS;
})(typeof window !== 'undefined' ? window : globalThis);
