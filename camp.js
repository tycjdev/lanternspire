/* Lanternspire: camp rules. Levels, skills, gear, the shop, supplies, and the plain-words report after a run.
   No drawing in here, so the bots in checks.js prepare at camp exactly like a player does. */
(function (root) {
  const LS = root.LS || require('./run.js');
  const { HEROES, JOBS, SKILLS, SKILL_AT, slotsAt, GEAR, slotOf, fits, useful, SUPPLY, BAG, MON, FLOORS, TOP, rng, mix } = LS;
  const MAXLVL = 10;

  // total experience needed to reach each level. Tuned so level 10 comes around floor 10
  const NEED = [0, 0, 60, 150, 270, 430, 630, 880, 1180, 1530, 1940];
  const levelFor = (xp) => {
    let l = 1;
    while (l < MAXLVL && xp >= NEED[l + 1]) l++;
    return l;
  };

  function newGame(seed) {
    seed = seed >>> 0 || 1;
    const G = {
      v: 1,
      seed,
      floor: 1,
      top: 1,
      cleared: [],
      layout: {},
      gold: 40,
      xp: 0,
      heroes: JOBS.map((job) => ({ job, lvl: 1, on: [HEROES[job].skills[0]], path: null, gear: { weapon: null, armor: null, charm: null } })),
      order: ['warden', 'archer', 'bell', 'mender', 'lamp', 'dancer'],
      orders: { route: 'all', heal: 50, leave: 0, fight: 'hold' },
      supplies: { oil: 0, bread: 1, tea: 0 },
      stash: [],
      shop: null,
      runs: 0,
      wins: 0,
      goals: {},
      last: null,
      seen: {},
    };
    G.shop = makeShop(G);
    return G;
  }
  // levels earned but not claimed yet
  const waiting = (G, h) => Math.max(0, levelFor(G.xp) - h.lvl);
  function claim(G, h) {
    if (!waiting(G, h)) return false;
    h.lvl++;
    const known = SKILL_AT.filter((l) => l <= h.lvl).length,
      sl = slotsAt(h.lvl);
    // a newly opened skill slot is filled for them, and can be changed for free
    if (h.on.length < sl) {
      const k = HEROES[h.job].skills.slice(0, known).find((s) => !h.on.includes(s));
      if (k) h.on.push(k);
    }
    return true;
  }
  const known = (h) => HEROES[h.job].skills.filter((_, i) => SKILL_AT[i] <= h.lvl);
  function toggleSkill(h, k) {
    if (!known(h).includes(k)) return false;
    if (h.on.includes(k)) {
      if (h.on.length <= 1) return false;
      h.on = h.on.filter((q) => q !== k);
      return true;
    }
    if (h.on.length >= slotsAt(h.lvl)) h.on.shift();
    h.on.push(k);
    return true;
  }
  const pathReady = (h) => h.lvl >= MAXLVL && !h.path;
  // at level 10 each hero picks one of two paths. It can be changed for free at camp
  function choosePath(h, p) {
    if (h.lvl < MAXLVL || !HEROES[h.job].paths[p]) return false;
    h.path = p;
    return true;
  }

  /* ---------- gear ---------- */
  // what item k would do for hero h: 'new' fills an empty slot, 'up' beats what they wear, 'swap' trades, null is no use
  function worth(h, k) {
    if (!useful(h.job, k)) return null;
    const o = h.gear[slotOf(k)];
    if (!o) return 'new';
    if (o === k) return null;
    return GEAR[k][5] > GEAR[o][5] ? 'up' : GEAR[k][5] === GEAR[o][5] ? 'swap' : null;
  }
  function equip(G, h, k, from) {
    if (!useful(h.job, k)) return false;
    const s = slotOf(k),
      old = h.gear[s];
    if (from === 'shop') {
      const p = price(k);
      if (G.gold < p) return false;
      const i = G.shop.items.indexOf(k);
      if (i < 0) return false;
      G.gold -= p;
      G.shop.items.splice(i, 1);
    } else {
      const i = G.stash.indexOf(k);
      if (i < 0) return false;
      G.stash.splice(i, 1);
    }
    h.gear[s] = k;
    if (old) G.stash.push(old);
    return true;
  }
  function unequip(G, h, s) {
    if (!h.gear[s]) return false;
    G.stash.push(h.gear[s]);
    h.gear[s] = null;
    return true;
  }
  const price = (k) => GEAR[k][2];
  const sellPrice = (k) => Math.round(GEAR[k][2] * 0.4);
  function sell(G, k) {
    const i = G.stash.indexOf(k);
    if (i < 0) return false;
    G.stash.splice(i, 1);
    G.gold += sellPrice(k);
    return true;
  }
  // the best ready improvements, from the stash first, then what the shop has and you can pay for
  function gearTips(G) {
    const all = [];
    [...G.stash.map((k) => [k, 0]), ...G.shop.items.map((k) => [k, 1])].forEach(([k, buy]) => {
      if (buy && G.gold < price(k)) return;
      G.heroes.forEach((h, i) => {
        const w = worth(h, k);
        if (w === 'new' || w === 'up') {
          const o = h.gear[slotOf(k)];
          all.push({ k, buy: !!buy, i, job: h.job, w, v: GEAR[k][5] * 10 - (o ? GEAR[o][5] * 10 : 0) + (slotOf(k) === 'weapon' ? 3 : 0) });
        }
      });
    });
    all.sort((a, b) => a.buy - b.buy || b.v - a.v || a.i - b.i);
    const used = new Set(),
      out = [];
    all.forEach((t) => {
      const s = t.i + slotOf(t.k),
        id = t.k + t.buy;
      if (used.has(s) || used.has(id)) return;
      used.add(s);
      if (!t.buy) used.add(id);
      out.push(t);
    });
    return out;
  }
  function makeShop(G) {
    const f = G.top,
      r = rng(mix(G.seed, f, 4242)),
      cap = f <= 2 ? 1 : f <= 5 ? 2 : 3,
      all = Object.keys(GEAR).filter((k) => GEAR[k][5] <= cap),
      w = LS.shuffle(r, all.filter((k) => slotOf(k) === 'weapon')),
      a = LS.shuffle(r, all.filter((k) => slotOf(k) !== 'weapon'));
    // newer floors show their best tier first
    const best = (l) => l.sort((x, y) => (GEAR[y][5] === cap) - (GEAR[x][5] === cap));
    return { floor: f, items: [...best(w).slice(0, 3), ...best(a).slice(0, 2)] };
  }

  /* ---------- supplies ---------- */
  const bagUse = (s) => Object.values(s).reduce((a, b) => a + b, 0);
  const supplyCost = (s) => Object.entries(s).reduce((a, [k, n]) => a + SUPPLY[k][1] * n, 0);
  function setSupply(G, k, n) {
    n = Math.max(0, Math.min(BAG, n | 0));
    const s = { ...G.supplies, [k]: n };
    if (bagUse(s) > BAG) return false;
    G.supplies = s;
    return true;
  }
  // supplies are paid when the run starts. If gold is short, the most expensive go first
  function packFor(G) {
    const s = { ...G.supplies };
    while (supplyCost(s) > G.gold) {
      const k = ['tea', 'oil', 'bread'].find((q) => s[q] > 0);
      if (!k) break;
      s[k]--;
    }
    return s;
  }

  /* ---------- runs ---------- */
  function floorOf(G, f) {
    const v = G.layout[f] || 0;
    return LS.makeFloor(G.seed, f, v);
  }
  function startRun(G, f = G.floor) {
    const fl = floorOf(G, f),
      pack = packFor(G);
    G.gold -= supplyCost(pack);
    const run = new LS.Run({ heroes: G.heroes, order: G.order, orders: G.orders, supplies: pack }, fl);
    run.paid = pack;
    return run;
  }
  // experience is shared by everyone. Floors far below the party's level teach little
  function xpFor(G, run) {
    const f = run.f,
      lvl = levelFor(G.xp),
      over = Math.max(0, lvl - (f + 1)),
      k = over ? Math.max(0.1, Math.pow(0.45, over)) : 1,
      first = !G.cleared.includes(f),
      base = run.st.xp + (run.done === 'won' ? 25 + 14 * f : 6 + 3 * f);
    return Math.round(base * k * (run.done === 'won' && first ? 1 : run.done === 'won' ? 0.6 : 1));
  }
  // move the camp on after a run. Returns what happened, for the report
  function finish(G, run) {
    const won = run.done === 'won',
      f = run.f,
      first = won && !G.cleared.includes(f),
      out = { won, f, first, xp: xpFor(G, run), gold: 0, items: [], gems: 0, levels: 0, goal: null };
    const before = levelFor(G.xp);
    G.xp += out.xp;
    out.levels = levelFor(G.xp) - before;
    G.runs++;
    // supplies that were not used come back to camp. Used ones are gone
    const left = {};
    run.bag.forEach((b) => b.sup && (left[b.sup] = (left[b.sup] || 0) + 1));
    out.used = {};
    for (const k in run.paid) out.used[k] = run.paid[k] - (left[k] || 0);
    G.gold += LS.supplyCost(left);
    if (won) {
      G.wins++;
      out.gold = run.gold + (first ? 15 + 8 * f : 0);
      run.bag.forEach((b) => {
        if (!b.loot) return;
        if (b.loot.gem) out.gems += b.loot.gem;
        else {
          out.items.push(b.loot.gear);
          G.stash.push(b.loot.gear);
        }
      });
      out.gold += out.gems;
      G.gold += out.gold;
      if (first) G.cleared.push(f);
      if (first && f < TOP) {
        G.top = Math.max(G.top, f + 1);
        G.shop = makeShop(G);
      }
      if (f < TOP && G.floor === f) G.floor = Math.min(G.top, f + 1);
      const g = FLOORS[f].goal,
        ok = goalDone(g[0], run);
      out.goal = { name: g[1], ok, prize: 10 + 4 * f };
      if (ok && !(G.goals[f] > 0)) {
        G.goals[f] = 1;
        G.gold += out.goal.prize;
      } else if (ok) out.goal.prize = 0;
    } else {
      out.lostGold = run.gold;
      out.lostItems = run.found.length;
    }
    if (G.floor > G.top) G.floor = G.top;
    return out;
  }
  function goalDone(k, run) {
    const s = run.st;
    if (k === 'chests') return run.chests.every((c) => c.open);
    if (k === 'down') return s.down.length === 0;
    if (k === 'oil') return run.oil >= (run.f === 9 ? 25 : 50);
    if (k === 'quick') return run.t <= 120;
    if (k === 'back') return s.back >= 10;
    if (k === 'queen') return !!s.queen;
    return false;
  }

  /* ---------- the report: what decided the run, in plain words ---------- */
  const TIPS = {
    Biter: 'Biters swarm the closest hero. Luka’s Toll and Jon’s Fireball deal with groups.',
    'Gloom moth': 'Moths go for the lantern. Jasper shoots flying things first, and an Oil flask buys time.',
    Spitter: 'Spitters shoot from 4 tiles away. Charge in, or let Jasper and Jon answer from range.',
    Shade: 'Shades hunt the weakest hero and hit hardest in the dark. Keep the light high and Joma’s Taunt on.',
    Digger: 'Diggers come up behind the last hero in line. Put someone tough at the back.',
    Husk: 'Husks shrug off hits from the front. Liam’s Shadow step and Backstab get behind them.',
    Lidjaw: 'Lidjaws bite whoever opens them. Put Joma at the front of the line.',
    'Mother Mire': 'Mother Mire hatches Biters until she is beaten. Charge her, and bring fire for the Biters.',
    'The Wickwarden': 'The Wickwarden snuffs the light. Bring oil and tea, and keep Lukrecia’s Ward on.',
    Spikes: 'Hidden spikes hit the hero at the front. Jasper’s Sharp eyes spots them, and Joma can take the hit.',
    Fire: 'Something burned them.',
  };
  function report(G, run, res) {
    const s = run.st,
      won = run.done === 'won',
      F = FLOORS[run.f],
      lines = [],
      top = Object.entries(s.took).sort((a, b) => b[1] - a[1])[0],
      oilOutEarly = s.oilOut !== null && run.t - s.oilOut > 6,
      darkShare = s.hits ? s.dark / s.hits : 0;
    let head;
    if (won) head = res.first ? `Floor ${run.f} cleared!` : `Floor ${run.f} cleared again.`;
    else if (run.why === 'time') head = `The party got lost and tired on floor ${run.f}.`;
    else head = `Everyone sat down on floor ${run.f}.`;
    // the one or two things that decided it
    if (!won) {
      if (oilOutEarly) {
        const pct = Math.round(35 * Math.pow(1, 1.3));
        lines.push(`The oil ran out ${Math.round(run.t - s.oilOut)} seconds before the end, and in the dark the monsters hit up to ${pct}% harder.`);
      } else if (s.moths >= 12) lines.push(`Gloom moths drank ${Math.round(s.moths)} oil from the lantern.`);
      if (s.firstDown) {
        const d = s.firstDown;
        lines.push(`${HEROES[d.type].name} sat down first, worn out by ${d.by === 'Spikes' ? 'hidden spikes' : d.by + (d.by.endsWith('s') ? '' : 's')}${d.dark ? ' in the dark' : ''}.`);
      }
      if (darkShare > 0.35 && !oilOutEarly) lines.push(`${Math.round(darkShare * 100)}% of the hits landed on heroes standing in the dark, where they hurt more.`);
    } else {
      if (s.down.length === 0) lines.push('Nobody sat down.');
      else {
        const who = [...new Set(s.down)].map((j) => HEROES[j].name);
        lines.push(`${who.length > 1 ? who.slice(0, -1).join(', ') + ' and ' + who[who.length - 1] : who[0]} sat down for a while, but the party made it.`);
      }
      if (res.items.length || res.gems) lines.push(`Treasure: ${[...res.items.map((k) => GEAR[k][0]), res.gems ? res.gems + ' gold in gems' : ''].filter(Boolean).join(', ')}.`);
      if (s.full) lines.push(`${s.full} treasure${s.full > 1 ? 's were' : ' was'} left behind because the bag was full.`);
      if (oilOutEarly) lines.push('The oil ran out before the stairs, so the end was walked in the dark.');
    }
    if (!won && s.full) lines.push(`${s.full} treasure${s.full > 1 ? 's were' : ' was'} left behind because the bag was full.`);
    if (!won && s.traps >= 2) lines.push(`Hidden spikes went off ${s.traps} times.`);
    const tip = !won ? suggest(G, run) : null;
    return { head, lines: lines.slice(0, 3), tip, top: top ? top[0] : null, topTip: top ? TIPS[top[0]] : null };
  }
  // one concrete change to try, using only what the player already owns
  function suggest(G, run) {
    const s = run.st,
      o = G.orders,
      has = (k) => G.supplies[k] > 0,
      hero = (j) => G.heroes.find((h) => h.job === j),
      top = Object.entries(s.took).sort((a, b) => b[1] - a[1])[0],
      name = top && top[0],
      room = LS.BAG - bagUse(G.supplies),
      opts = [];
    if (s.oilOut !== null && run.t - s.oilOut > 6) {
      if (room > 0) opts.push({ t: 'Pack an extra Oil flask.', do: { supply: ['oil', G.supplies.oil + 1] } });
      if (o.leave < 50) opts.push({ t: 'Set "Head for the stairs" to 50% oil.', do: { orders: { leave: 50 } } });
      if (o.route === 'all') opts.push({ t: 'Try "Straight to the stairs".', do: { orders: { route: 'stairs' } } });
    }
    if (s.moths >= 12 && room > 0) opts.push({ t: 'Pack an extra Oil flask for the moths.', do: { supply: ['oil', G.supplies.oil + 1] } });
    if (name === 'Spikes' || s.traps >= 2) {
      const j = hero('archer');
      if (!j.on.includes('spot') && known(j).includes('spot')) opts.push({ t: 'Turn on Jasper’s Sharp eyes to spot the spikes.', do: { skill: ['archer', 'spot'] } });
      if (G.order[0] !== 'warden') opts.push({ t: 'Put Joma at the front, so he takes the spikes.', do: { front: 'warden' } });
    }
    if (name === 'Digger' && G.order[G.order.length - 1] !== 'warden' && G.order[G.order.length - 1] !== 'bell')
      opts.push({ t: 'Put Luka at the back of the line, where the Diggers come up.', do: { back: 'bell' } });
    if (name === 'Lidjaw' && G.order[0] !== 'warden') opts.push({ t: 'Put Joma at the front, so he opens the chests.', do: { front: 'warden' } });
    if (name === 'Spitter' && o.fight === 'hold') opts.push({ t: 'Set the fight order to "Charge in" so the Spitters get caught.', do: { orders: { fight: 'charge' } } });
    if ((name === 'Shade' || name === 'Husk' || name === 'Biter') && o.fight === 'charge') opts.push({ t: 'Set the fight order to "Stay together", so Joma can hold them.', do: { orders: { fight: 'hold' } } });
    if (name === 'Husk') {
      const l = hero('dancer');
      if (!l.on.includes('backstab') && known(l).includes('backstab')) opts.push({ t: 'Turn on Liam’s Backstab.', do: { skill: ['dancer', 'backstab'] } });
    }
    if (name === 'Shade') {
      const j = hero('warden');
      if (!j.on.includes('taunt')) opts.push({ t: 'Turn on Joma’s Taunt, so the Shades go for him.', do: { skill: ['warden', 'taunt'] } });
    }
    if (s.down.length && !has('tea') && room > 0) opts.push({ t: 'Pack a Wake-up tea to get the first tired hero back up.', do: { supply: ['tea', 1] } });
    if (s.down.length && o.heal < 70) opts.push({ t: 'Set "Heal below" to 70%.', do: { orders: { heal: 70 } } });
    if (s.down.length && G.supplies.bread < 2 && room > 0) opts.push({ t: 'Pack more Bread.', do: { supply: ['bread', G.supplies.bread + 1] } });
    const tips = gearTips(G);
    if (tips.length) {
      const t = tips[0];
      opts.push({ t: `${t.buy ? 'Buy' : 'Equip'} ${GEAR[t.k][0]} for ${HEROES[t.job].name}.`, do: { gear: t } });
    }
    if (G.heroes.some((h) => waiting(G, h))) opts.unshift({ t: 'Claim the level-ups waiting at camp.', do: { claim: 1 } });
    if (o.route === 'all') opts.push({ t: 'Try "Play it safe".', do: { orders: { route: 'safe' } } });
    if (o.route !== 'stairs') opts.push({ t: 'Try "Straight to the stairs".', do: { orders: { route: 'stairs' } } });
    return opts[0] || { t: 'Try the same floor with a new layout.', do: { layout: 1 } };
  }
  // carry out a suggestion (the report's Try this button, and the planner bot)
  function apply(G, d) {
    if (!d) return;
    if (d.supply) setSupply(G, d.supply[0], d.supply[1]) || (G.supplies.bread > 0 && (G.supplies.bread--, setSupply(G, d.supply[0], d.supply[1])));
    if (d.orders) Object.assign(G.orders, d.orders);
    if (d.skill) toggleSkill(G.heroes.find((h) => h.job === d.skill[0]), d.skill[1]);
    if (d.front) G.order = [d.front, ...G.order.filter((j) => j !== d.front)];
    if (d.back) G.order = [...G.order.filter((j) => j !== d.back), d.back];
    if (d.gear) equip(G, G.heroes[d.gear.i], d.gear.k, d.gear.buy ? 'shop' : 'stash');
    if (d.claim) G.heroes.forEach((h) => {
      while (claim(G, h));
    });
    if (d.layout) G.layout[G.floor] = (G.layout[G.floor] || 0) + 1;
  }

  Object.assign(LS, {
    MAXLVL,
    NEED,
    levelFor,
    newGame,
    waiting,
    claim,
    known,
    toggleSkill,
    pathReady,
    choosePath,
    worth,
    equip,
    unequip,
    price,
    sellPrice,
    sell,
    gearTips,
    makeShop,
    bagUse,
    supplyCost,
    setSupply,
    packFor,
    floorOf,
    startRun,
    xpFor,
    finish,
    goalDone,
    report,
    suggest,
    apply,
    TIPS,
  });
  if (typeof module !== 'undefined') module.exports = LS;
})(typeof window !== 'undefined' ? window : globalThis);
