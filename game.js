/* Lanternspire: the page. The start screen, camp, watching a run, and the report. Rules live in tower.js, run.js and camp.js,
   characters in sprite.js and beasts.js, the 3D floor in view.js, sound in audio.js, words in words.js. */
const V = View,
  $ = (q) => document.querySelector(q),
  { HEROES, JOBS, SKILLS, GEAR, MON, FLOORS, TOP, SUPPLY, BAG, BIG } = LS,
  { sin, cos, PI, hypot, min, max } = Math,
  clamp = (v, a, b) => max(a, min(b, v));
const KEY = 'lanternspire1',
  VER = '0.1.0';
let G = null,
  B = null,
  phase = 'title',
  tab = 'party',
  speed = 1,
  paused = false,
  clock = 0,
  last = performance.now(),
  acc = 0,
  evAt = 0,
  fx = [],
  bubbles = [],
  vis = {},
  cw = 0,
  ch = 0,
  glOk = false,
  endAt = 0,
  lastRes = null,
  knownSig = -1,
  nextIdle = 8,
  roomsNamed = {},
  lastBoss = false;
const el = (h) => {
    const t = document.createElement('template');
    t.innerHTML = h.trim();
    return t.content.firstChild;
  },
  esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]),
  sfx = (k) => window.Snd && Snd.play(k),
  name = (job) => HEROES[job].name;

/* ---------- saving: only in this browser, under its own name ---------- */
function save() {
  try {
    localStorage[KEY] = JSON.stringify(G);
  } catch {}
}
function load() {
  try {
    const g = JSON.parse(localStorage[KEY] || 'null');
    if (g && g.v === 1 && Array.isArray(g.heroes)) return g;
  } catch {}
  return null;
}

/* ---------- looks: gear recolours the heroes, a few monsters are recoloured too ---------- */
const TINT = {
  iron: '#e8eef5',
  moon: '#8fd6ff',
  thorn: '#a6e06c',
  yew: '#d39a52',
  long: '#f0d48a',
  storm: '#86a8ff',
  ash: '#e9e2d2',
  sun: '#ffd25a',
  kind: '#ffb0cb',
  ladle: '#d9dde6',
  honey: '#f2b13a',
  gold: '#ffd25a',
  cow: '#c9a06a',
  brass: '#e6b54a',
  silver: '#e9eef8',
  coat: '#d6ae74',
  chain: '#c3cddb',
  plate: '#f0dc94',
  cloak: '#4b4678',
};
const swapOf = (gear) => {
  const o = {};
  if (gear && gear.weapon) o.weapon = TINT[gear.weapon];
  if (gear && gear.armor) o.plate = TINT[gear.armor];
  return o;
};
const MSWAP = {};
const artOf = (u) => (u.team ? (Spr.DEF[u.type] ? u.type : MON[u.type].art) : u.type);
const stills = {},
  still = (type, o = {}, css = '') => {
    const k = type + JSON.stringify(o),
      src = stills[k] || (stills[k] = Spr.still(type, o)),
      c = document.createElement('canvas');
    c.width = src.width;
    c.height = src.height;
    c.getContext('2d').drawImage(src, 0, 0);
    c.style.cssText = css;
    return c;
  };
const bust = (h, px = 52) =>
  still(h.job, { scale: 2, dir: 7.6, crop: [0.27, 0.28, 0.46, 0.46], swap: swapOf(h.gear) }, px ? `width:${px}px` : '');
const ico = (k) => (k && window.Icons && Icons.has.includes(k) ? Icons.icon(k, TINT[k]) : el('<span class="ico none"></span>'));

/* ---------- screens ---------- */
function show(id) {
  document.querySelectorAll('.screen').forEach((s) => s.classList.toggle('on', s.id === id));
}
function shut() {
  $('#over').classList.remove('on');
}
function card(html) {
  const o = $('#over');
  o.innerHTML = `<div class="card">${html}</div>`;
  o.classList.add('on');
  return o.firstChild;
}
const button = (t, f, cls = '') => {
  const b = el(`<button class="${cls}">${t}</button>`);
  b.onclick = (e) => {
    e.stopPropagation();
    wake();
    f(b);
  };
  return b;
};
function wake() {
  if (window.Snd) Snd.wake();
}

/* ---------- the start screen ---------- */
function title() {
  phase = 'title';
  show('title');
  shut();
  Snd.music('opening');
  const has = !!load();
  Title.start($('#sky'), { cleared: has ? load().cleared.length : 0, onLight: () => $('#logo').classList.add('on'), onDone: () => $('#menu').classList.add('on') });
  Logo.draw($('#logo'));
  const m = $('#menu');
  m.innerHTML = '';
  m.classList.remove('on');
  $('#logo').classList.remove('on');
  if (has) {
    const g = load();
    m.append(button(`Continue<small>Floor ${g.floor}, ${g.cleared.length} cleared</small>`, () => toCamp(load())));
  }
  m.append(
    button(
      'New climb',
      () => {
        if (!has) return toCamp(LS.newGame((Math.random() * 2 ** 31) >>> 0));
        const c = card(`<h2>Start a new climb?</h2><p>This erases your saved climb: ${load().cleared.length} floors cleared, level ${LS.levelFor(load().xp)}.</p><div class="acts"></div>`);
        c.querySelector('.acts').append(
          button('Keep my climb', shut),
          button(
            'Erase and start',
            () => {
              shut();
              try {
                localStorage.removeItem(KEY);
              } catch {}
              toCamp(LS.newGame((Math.random() * 2 ** 31) >>> 0));
            },
            'go',
          ),
        );
      },
      has ? 'alt' : '',
    ),
  );
  m.append(button('Songs', songs, 'alt'));
  $('#skipin').onclick = () => {
    wake();
    Title.skip();
  };
}
function songs() {
  const c = card(`<h2>Songs</h2><p>All the music is played live by the game. Tap a song to hear it.</p><ul class="songs"></ul><div class="acts"></div>`),
    ul = c.querySelector('ul');
  Snd.songs.forEach((s) => {
    const li = el(`<li><span><b>${esc(s.name)}</b><em>${esc(s.text)} · about ${Math.round(s.secs / 6) * 6 >= 60 ? Math.floor(s.secs / 60) + ' min ' + (s.secs % 60) + ' s' : s.secs + ' s'}</em></span></li>`);
    li.append(button(Snd.mode === s.id ? 'Playing' : 'Play', () => {
      Snd.music(s.id, true);
      songs();
    }, 'btn'));
    ul.append(li);
  });
  c.querySelector('.acts').append(
    button('Back', () => {
      shut();
      if (phase === 'title') Snd.music('opening');
    }),
  );
}

/* ---------- camp ---------- */
// camp is taught a little at a time: each part opens on the floor where it starts to matter
const TABS = [
  { k: 'party', name: 'Party', at: 1, teach: 'Your six heroes. Claim level-ups here, and choose which skills are on.' },
  { k: 'bag', name: 'Bag', at: 2, teach: 'Supplies take bag space. More supplies means less room for treasure.' },
  { k: 'shop', name: 'Gear', at: 3, teach: 'Gear changes how a hero fights. Green means it beats what they wear now.' },
  { k: 'orders', name: 'Orders', at: 4, teach: 'Standing orders decide where the party goes and when it heads for the stairs.' },
  { k: 'line', name: 'Line', at: 5, teach: 'The marching order. The front opens chests and finds traps. Diggers come up at the back.' },
];
const open = (t) => G.top >= t.at || (t.k === 'shop' && G.stash.length);
function toCamp(g) {
  if (g) G = g;
  phase = 'camp';
  B = null;
  show('camp');
  shut();
  Snd.music('camp');
  save();
  camp();
}
function camp() {
  const F = FLOORS[G.floor],
    w = $('#camp'),
    y = w.scrollTop;
  const lv = LS.levelFor(G.xp),
    waitingN = G.heroes.filter((h) => LS.waiting(G, h)).length,
    tips = LS.gearTips(G);
  w.innerHTML = '';
  const wrap = el('<div class="wrap"></div>');
  w.append(wrap);
  const top = el(`<div class="top"><h1>Floor ${G.floor}: ${esc(F.name)}<small>Camp · party level ${lv}${G.cleared.includes(G.floor) ? ' · cleared' : ''}</small></h1><span class="pill g">${G.gold} gold</span></div>`);
  top.append(button('☰', menuCard, 'pill'));
  wrap.append(top);
  // which floor: any floor up to the highest one reached
  const fl = el('<div class="floors" aria-label="Choose a floor"></div>');
  for (let f = 1; f <= TOP; f++) {
    const b = button(String(f), () => {
      if (f > G.top) return;
      G.floor = f;
      save();
      camp();
    }, (f === G.floor ? 'on ' : '') + (G.cleared.includes(f) ? 'done ' : '') + (f > G.top ? 'lock' : ''));
    b.setAttribute('aria-label', `Floor ${f}${f > G.top ? ', not reached yet' : ''}`);
    fl.append(b);
  }
  if (G.top > 1) wrap.append(fl);
  const g = F.goal,
    gd = G.goals[G.floor];
  wrap.append(el(`<div class="hint"><b>On this floor:</b> ${esc(F.hint)}<div class="goal">Optional goal: ${esc(g[1])}${gd ? ' (done)' : ` (+${10 + 4 * G.floor} gold)`}${F.boss ? ' · Boss floor' : ''}</div></div>`));
  if (G.last && G.last.f === G.floor) {
    const L = G.last,
      d = el(`<div class="last ${L.won ? 'won' : ''}"><b>Last try:</b> ${esc(L.head)}${L.tip ? `<br>Idea: ${esc(L.tip.t)}` : ''}</div>`);
    if (L.tip && !L.tried)
      d.append(
        button('Do it', () => {
          LS.apply(G, L.tip.do);
          L.tried = 1;
          save();
          camp();
        }, 'btn go'),
      );
    wrap.append(d);
  }
  // tabs
  const tb = el('<div class="tabs" role="tablist"></div>');
  TABS.filter(open).forEach((t) => {
    const fresh = !G.seen[t.k],
      dot = (t.k === 'party' && waitingN) || (t.k === 'shop' && tips.length);
    const b = button(`${t.name}${dot ? '<span class="dot"></span>' : ''}${fresh && t.k !== 'party' ? '<span class="new">New</span>' : ''}`, () => {
      tab = t.k;
      G.seen[t.k] = 1;
      save();
      camp();
    }, tab === t.k ? 'on' : '');
    b.setAttribute('role', 'tab');
    tb.append(b);
  });
  wrap.append(tb);
  if (!TABS.find((t) => t.k === tab && open(t))) tab = 'party';
  const T = TABS.find((t) => t.k === tab);
  if (!G.seen[tab + 'T']) {
    const t = el(`<div class="teach">${esc(T.teach)}</div>`);
    t.append(button(' Got it', () => {
      G.seen[tab + 'T'] = 1;
      save();
      camp();
    }, 'btn'));
    wrap.append(t);
  }
  ({ party, bag, shop, orders, line })[tab](wrap, tips);
  // one tap to climb, with the setup unchanged
  const pack = LS.packFor(G),
    cost = LS.supplyCost(pack);
  const c = button(
    `Climb floor ${G.floor}<small>${cost ? `Supplies cost ${cost} gold` : 'No supplies packed'}${waitingN ? ` · ${waitingN} level-up${waitingN > 1 ? 's' : ''} waiting` : ''}</small>`,
    () => climb(),
  );
  c.id = 'climb';
  wrap.append(c);
  w.scrollTop = y;
}
function menuCard() {
  const c = card(`<h2>Menu</h2><p>Your climb saves by itself in this browser.</p><div class="acts"></div>`);
  c.querySelector('.acts').append(
    button('Songs', songs),
    button('Start screen', () => {
      shut();
      title();
    }),
    button('Sound: ' + (Snd.on.music ? 'on' : 'off'), () => {
      Snd.on.music = Snd.on.sfx = !Snd.on.music;
      menuCard();
    }),
    button('Back', shut, 'go'),
  );
}
function party(wrap, tips) {
  const n = G.heroes.filter((h) => LS.waiting(G, h)).length;
  if (n > 1)
    wrap.append(
      button(`Claim all level-ups (${n})`, () => {
        G.heroes.forEach((h) => {
          while (LS.claim(G, h));
        });
        sfx('gift');
        save();
        camp();
      }, 'btn go'),
    );
  G.heroes.forEach((h) => {
    const J = HEROES[h.job],
      wt = LS.waiting(G, h),
      c = el(`<div class="card hero"><div class="face"></div><div><h3>${J.name} <small>${J.role} · level ${h.lvl}</small></h3><div class="stat">${esc(J.blurb)}</div></div></div>`);
    c.querySelector('.face').append(bust(h));
    const body = c.children[1];
    if (wt)
      body.querySelector('h3').append(
        button(`Level up${wt > 1 ? ' ×' + wt : ''}`, () => {
          while (LS.claim(G, h));
          sfx('gift');
          save();
          camp();
        }, 'lvl'),
      );
    // skills: learned ones can be switched on and off for free
    const sk = el('<div class="row"></div>'),
      kn = LS.known(h),
      slots = LS.slotsAt(h.lvl);
    J.skills.forEach((k, i) => {
      const has = kn.includes(k),
        on = h.on.includes(k),
        b = button(`${esc(SKILLS[k][0])}`, () => {
          if (!has) return;
          LS.toggleSkill(h, k);
          save();
          camp();
        }, 'sk ' + (on ? 'on' : has ? '' : 'lock'));
      b.title = has ? SKILLS[k][1] : `Learned at level ${LS.SKILL_AT[i]}`;
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      if (window.Icons && Icons.skills.includes(k)) b.prepend(Icons.skill(k, h.job));
      sk.append(b);
    });
    body.append(sk);
    const on1 = h.on.map((k) => SKILLS[k]).filter(Boolean);
    body.append(el(`<div class="stat">${slots} skill${slots > 1 ? 's' : ''} on at once. ${on1.map((s) => `<b>${esc(s[0])}</b>: ${esc(s[1])}.`).join(' ')}</div>`));
    // gear slots
    if (open(TABS[2])) {
      const gr = el('<div class="row"></div>');
      ['weapon', 'armor', 'charm'].forEach((s) => {
        const k = h.gear[s],
          b = button(k ? esc(GEAR[k][0]) : s[0].toUpperCase() + s.slice(1), () => {
            if (!k) return;
            LS.unequip(G, h, s);
            save();
            camp();
          }, 'slot ' + (k ? 'full' : ''));
        b.prepend(ico(k));
        if (k) b.title = GEAR[k][3] + '. Tap to take it off.';
        gr.append(b);
      });
      const t = tips.find((q) => G.heroes[q.i] === h);
      if (t) {
        const b = button(`${t.buy ? 'Buy' : 'Wear'} ${esc(GEAR[t.k][0])}${t.buy ? ' · ' + LS.price(t.k) : ''}`, () => {
          LS.equip(G, h, t.k, t.buy ? 'shop' : 'stash');
          sfx('coin');
          save();
          camp();
        }, 'slot tip');
        b.prepend(ico(t.k));
        b.title = GEAR[t.k][3];
        gr.append(b);
      }
      body.append(gr);
    }
    // level 10: one of two paths
    if (h.lvl >= LS.MAXLVL) {
      const pr = el('<div class="row"></div>');
      Object.entries(J.paths).forEach(([p, [nm, tx]]) =>
        pr.append(
          button(`${esc(nm)}`, () => {
            LS.choosePath(h, p);
            save();
            camp();
          }, 'sk ' + (h.path === p ? 'on' : '')),
        ),
      );
      body.append(el(`<div class="stat"><b>Path:</b> ${h.path ? esc(J.paths[h.path].join(': ')) : 'pick one. You can change it at camp for free.'}</div>`));
      body.append(pr);
    }
    wrap.append(c);
  });
}
function bag(wrap) {
  const used = LS.bagUse(G.supplies),
    c = el(`<div class="card"><h3>Bag: ${BAG} spaces</h3><p>${BAG - used} left for treasure. Unused supplies come back to camp and you get their gold back.</p></div>`),
    bar = el('<div class="bagbar"></div>');
  for (let i = 0; i < BAG; i++) bar.append(el(`<i class="${i < used ? 'f' : ''}"></i>`));
  c.append(bar);
  wrap.append(c);
  Object.entries(SUPPLY).forEach(([k, [nm, p, tx]]) => {
    const d = el(`<div class="card"><h3>${esc(nm)} · ${p} gold each</h3><p>${esc(tx)}.</p></div>`),
      s = el('<div class="step"></div>');
    s.append(
      button('−', () => {
        LS.setSupply(G, k, G.supplies[k] - 1);
        save();
        camp();
      }),
      el(`<b>${G.supplies[k]}</b>`),
      button('+', (b) => {
        if (!LS.setSupply(G, k, G.supplies[k] + 1)) sfx('no');
        save();
        camp();
      }),
    );
    if (window.Icons && Icons.has.includes(k)) s.prepend(Icons.icon(k));
    d.append(s);
    wrap.append(d);
  });
}
function shop(wrap, tips) {
  wrap.append(el(`<div class="card"><h3>Shop</h3><p>New gear arrives when you reach a new floor. Only heroes who can use an item are offered it.</p></div>`));
  const row = (k, buy) => {
    const who = G.heroes.filter((h) => LS.worth(h, k)),
      d = el(`<div class="card"><div class="row" style="margin:0"><b style="flex:1">${esc(GEAR[k][0])}</b>${buy ? `<span class="pill">${LS.price(k)} gold</span>` : ''}</div><p>${esc(GEAR[k][3])}.</p></div>`);
    d.querySelector('.row').prepend(ico(k));
    const r = el('<div class="row"></div>');
    who.forEach((h) => {
      const w = LS.worth(h, k),
        tip = tips.some((t) => t.k === k && G.heroes[t.i] === h);
      r.append(
        button(`${buy ? 'Buy for' : 'Give to'} ${name(h.job)}${w === 'up' || w === 'new' ? '' : ' (swap)'}`, () => {
          if (!LS.equip(G, h, k, buy ? 'shop' : 'stash')) return sfx('no');
          sfx('coin');
          save();
          camp();
        }, 'btn ' + (tip ? 'tip' : '')),
      );
    });
    if (!who.length) r.append(el(`<span class="stat">Nobody needs it right now.</span>`));
    if (!buy) r.append(button(`Sell · ${LS.sellPrice(k)}`, () => {
      LS.sell(G, k);
      sfx('coin');
      save();
      camp();
    }, 'btn'));
    if (buy && G.gold < LS.price(k)) r.querySelectorAll('button').forEach((b) => (b.disabled = true));
    d.append(r);
    wrap.append(d);
  };
  if (G.stash.length) {
    wrap.append(el(`<h3 style="margin:10px 2px 6px">In camp</h3>`));
    G.stash.forEach((k) => row(k, 0));
  }
  wrap.append(el(`<h3 style="margin:10px 2px 6px">For sale</h3>`));
  G.shop.items.forEach((k) => row(k, 1));
}
const ORDERS = [
  ['route', 'Where to go', [['all', 'Explore everything'], ['loot', 'Treasure first'], ['stairs', 'Straight to the stairs'], ['safe', 'Play it safe']], 'Play it safe avoids sleeping monsters and heads up when hurt or at half oil.'],
  ['heal', 'Heal below', [[30, '30%'], [50, '50%'], [70, '70%']], 'Between fights, a hero this hurt eats bread, or Lukrecia stops the party to heal them. Resting burns oil.'],
  ['leave', 'Head for the stairs at', [[0, 'When done'], [25, '25% oil'], [50, '50% oil']], 'Once the oil is this low, the party goes for the stairs if it knows where they are.'],
  ['fight', 'In a fight', [['hold', 'Stay together'], ['charge', 'Charge in']], 'Stay together keeps everyone in the lantern light and out of the water. Charge in chases every monster.'],
];
function orders(wrap) {
  ORDERS.forEach(([k, nm, opts, tx]) => {
    const d = el(`<div class="card"><h3>${esc(nm)}</h3><p>${esc(tx)}</p></div>`),
      s = el('<div class="seg"></div>');
    opts.forEach(([v, t]) =>
      s.append(
        button(esc(t), () => {
          G.orders[k] = v;
          save();
          camp();
        }, G.orders[k] === v ? 'on' : ''),
      ),
    );
    d.append(s);
    wrap.append(d);
  });
}
function line(wrap) {
  const d = el(`<div class="card"><h3>Marching order</h3><p>Joma carries the lantern. The first hero opens chests and steps on hidden spikes first. Diggers come up behind the last.</p><ul class="line"></ul></div>`),
    ul = d.querySelector('ul');
  G.order.forEach((job, i) => {
    const h = G.heroes.find((q) => q.job === job),
      li = el(`<li><span>${i + 1}. ${name(job)}<em>${i === 0 ? 'front' : i === G.order.length - 1 ? 'back' : ''}</em></span></li>`);
    li.prepend(bust(h, 36));
    li.append(
      button('▲', () => {
        if (!i) return;
        [G.order[i - 1], G.order[i]] = [G.order[i], G.order[i - 1]];
        save();
        camp();
      }, 'btn'),
      button('▼', () => {
        if (i === G.order.length - 1) return;
        [G.order[i + 1], G.order[i]] = [G.order[i], G.order[i + 1]];
        save();
        camp();
      }, 'btn'),
    );
    ul.append(li);
  });
  wrap.append(d);
}

/* ---------- the run ---------- */
function climb(f) {
  if (f) G.floor = f;
  B = LS.startRun(G, G.floor);
  B.G = G;
  save();
  phase = 'run';
  show('run');
  shut();
  fx = [];
  bubbles = [];
  vis = {};
  acc = 0;
  evAt = 0;
  endAt = 0;
  knownSig = -1;
  roomsNamed = {};
  nextIdle = clock + 9;
  paused = false;
  lastBoss = false;
  V.parts.length = 0;
  size();
  setMapNow();
  const s = B.fl.start;
  Object.assign(V.cam, { x: s.x, z: s.y, gx: s.x, gz: s.y });
  Snd.music(FLOORS[B.f].boss ? 'climb' : 'climb', true);
  controls();
  partyStrip();
  hud();
  banner(`Floor ${B.f}`, FLOORS[B.f].name, 2.6);
}
const THEMES = {
  1: { floor: ['#8d8597', '#857e91', '#968fa0'], wall: '#6b6478', top: '#4d475a' },
  2: { floor: ['#7f8a86', '#77827e', '#88938e'], wall: '#5e6a66', top: '#454f4c' },
  3: { floor: ['#9a8f86', '#91877e', '#a39890'], wall: '#76695f', top: '#564b43' },
  4: { floor: ['#7d8ea1', '#758699', '#8697aa'], wall: '#5a6a7d', top: '#3f4d5d' },
  5: { floor: ['#a39472', '#9a8b6a', '#ac9d7a'], wall: '#7d6d4c', top: '#5a4d34' },
  6: { floor: ['#5f5a70', '#57526a', '#676278'], wall: '#4a4560', top: '#332f45' },
  7: { floor: ['#8f8a78', '#878270', '#979280'], wall: '#6e6855', top: '#4f4a3b' },
  8: { floor: ['#8a7a8f', '#827287', '#928297'], wall: '#685970', top: '#4a3e52' },
  9: { floor: ['#8b93a0', '#838b98', '#939ba8'], wall: '#686f7d', top: '#4b515d' },
  10: { floor: ['#9c8aa8', '#9482a0', '#a492b0'], wall: '#76628a', top: '#534264' },
};
function setMapNow() {
  const b = B,
    n = b.W * b.H,
    kind = new Uint8Array(n);
  for (let k = 0; k < n; k++) {
    if (!b.known[k]) continue;
    const t = b.tile[k];
    kind[k] = t === LS.T.WALL ? 3 : t === LS.T.WATER ? 2 : t === LS.T.STAIRS ? 4 : t === LS.T.DOOR ? 5 : 1;
  }
  V.setMap({ W: b.W, H: b.H, kind, seed: b.fl.id % 9973, theme: THEMES[b.f] });
}
function props() {
  const b = B,
    l = [],
    kn = (p) => b.known[b.K(p.x, p.y)];
  if (kn(b.fl.stairs)) l.push({ type: 'stairs', x: b.fl.stairs.x, y: b.fl.stairs.y, dir: stairDir() });
  b.chests.forEach((c) => (c.seen || kn(c)) && !(c.mimic && c.open) && l.push({ type: 'chest', x: c.x, y: c.y, open: c.open, rich: c.rich, empty: c.open }));
  if (b.key && !b.key.taken && kn(b.key)) l.push({ type: 'key', x: b.key.x, y: b.key.y });
  if (b.fl.door && !b.doorOpen && kn(b.fl.door)) {
    const d = b.fl.door;
    l.push({ type: 'door', x: d.x, y: d.y, across: b.tl(d.x - 1, d.y) === LS.T.WALL ? 0 : 1 });
  }
  b.traps.forEach((p) => p.seen && l.push({ type: 'spike', x: p.x, y: p.y, open: p.fired }));
  return l;
}
function stairDir() {
  const s = B.fl.stairs,
    R = B.fl.rooms[B.fl.topRoom],
    dx = s.x - (R.x0 + R.w / 2),
    dy = s.y - (R.y0 + R.h / 2);
  return Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : dy > 0 ? 0 : 2;
}
function controls() {
  const c = $('#ctl');
  c.innerHTML = '';
  const p = button(paused ? '▶' : '❚❚', () => {
    paused = !paused;
    controls();
  });
  p.setAttribute('aria-label', paused ? 'Play' : 'Pause');
  const s = button(speed + '×', () => {
    speed = speed === 1 ? 2 : speed === 2 ? 4 : 1;
    controls();
  });
  s.setAttribute('aria-label', 'Speed');
  c.append(p, s);
}
function hud() {
  if (!B) return;
  const o = Math.round((B.oil / B.maxOil) * 100),
    flasks = B.bag.filter((q) => q.sup === 'oil').length;
  $('#hud').innerHTML = `<div class="box" id="oil"><b>Floor ${B.f}</b> · ${esc(FLOORS[B.f].name)}<div class="bar"><i style="width:${o}%;${o < 25 ? 'background:#e0483f' : ''}"></i></div>Lantern ${o}%${flasks ? ` · ${flasks} flask${flasks > 1 ? 's' : ''}` : ''}</div><div class="box"><b>${B.gold}</b> gold<br>bag ${B.bag.length}/${BAG}</div>`;
  const g = B.goal,
    say = { explore: 'Exploring', chest: 'Going to a chest', key: 'Getting the key', door: 'Opening the door', stairs: 'Heading for the stairs' };
  $('#doing').textContent = B.done ? '' : B.mode === 'fight' ? 'Fighting' : B.restT ? 'Resting' : g ? say[g.k] || '' : '';
  partyBars();
}
function partyStrip() {
  const p = $('#party');
  p.innerHTML = '';
  B.order.forEach((job) => {
    const h = G.heroes.find((q) => q.job === job),
      d = el(`<div data-job="${job}"><div class="hp"><i></i></div>${name(job)}</div>`);
    d.prepend(bust(h, 34));
    p.append(d);
  });
}
function partyBars() {
  $('#party')
    .querySelectorAll('[data-job]')
    .forEach((d) => {
      const u = B.u.find((q) => !q.team && q.type === d.dataset.job);
      if (!u) return;
      d.classList.toggle('out', u.out);
      d.querySelector('.hp i').style.width = (u.out ? 0 : (u.hp / u.max) * 100) + '%';
      let z = d.querySelector('.zz');
      if (u.out && !z) d.append(el(`<span class="zz">${u.type === 'dancer' ? 'nap' : 'zz'}</span>`));
      if (!u.out && z) z.remove();
    });
}
let bannerT = 0;
function banner(a, b, d = 2) {
  $('#banner').innerHTML = `<b>${esc(a)}</b>${esc(b || '')}`;
  $('#banner').style.opacity = 1;
  bannerT = clock + d;
}

/* ---------- size and camera control ---------- */
function size() {
  cw = innerWidth;
  ch = innerHeight;
  if (glOk) V.size(cw, ch);
  const hi = $('#hi'),
    d = min(devicePixelRatio || 1, 2);
  hi.width = cw * d;
  hi.height = ch * d;
  hi.style.width = cw + 'px';
  hi.style.height = ch + 'px';
  hi.getContext('2d').setTransform(d, 0, 0, d, 0, 0);
}
addEventListener('resize', () => {
  size();
  if (phase === 'title') Title.resize();
});
// drag to turn, pinch or scroll to zoom. No camera buttons, no shaking
const pts = new Map();
let pinch = 0;
$('#gl').addEventListener('pointerdown', (e) => {
  wake();
  $('#gl').setPointerCapture(e.pointerId);
  pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pts.size === 2) {
    const [a, b] = [...pts.values()];
    pinch = hypot(a.x - b.x, a.y - b.y);
  }
});
$('#gl').addEventListener('pointermove', (e) => {
  const p = pts.get(e.pointerId);
  if (!p) return;
  if (pts.size === 2) {
    p.x = e.clientX;
    p.y = e.clientY;
    const [a, b] = [...pts.values()],
      d = hypot(a.x - b.x, a.y - b.y);
    if (pinch) V.cam.gd = clamp(V.cam.gd * (pinch / d), 8, 30);
    pinch = d;
    return;
  }
  V.cam.gy -= (e.clientX - p.x) * 0.008;
  V.cam.gp = clamp(V.cam.gp + (e.clientY - p.y) * 0.004, 0.45, 1.2);
  p.x = e.clientX;
  p.y = e.clientY;
});
const up = (e) => {
  pts.delete(e.pointerId);
  pinch = 0;
};
$('#gl').addEventListener('pointerup', up);
$('#gl').addEventListener('pointercancel', up);
$('#gl').addEventListener(
  'wheel',
  (e) => {
    e.preventDefault();
    V.cam.gd = clamp(V.cam.gd * (1 + Math.sign(e.deltaY) * 0.1), 8, 30);
  },
  { passive: false },
);
addEventListener('keydown', (e) => {
  if (phase !== 'run') return;
  if (e.key === ' ') {
    paused = !paused;
    controls();
    e.preventDefault();
  }
});

/* ---------- turning run events into things you see and hear ---------- */
const P3 = (x, y, upY = 0) => [x, V.groundY(x, y) + upY, y];
const add = (o) => fx.push(o);
function say(u, s, d = 2.8) {
  if (!s || !u) return;
  bubbles = bubbles.filter((b) => b.id !== u.id);
  if (bubbles.length >= 2) bubbles.shift();
  bubbles.push({ id: u.id, s, t: clock, d });
}
function events() {
  const b = B,
    by = (id) => b.u.find((u) => u.id === id);
  for (; evAt < b.ev.length; evAt++) {
    const e = b.ev[evAt];
    const u = e.id ? by(e.id) : e.a ? by(e.a) : null;
    switch (e.k) {
      case 'say': {
        const s = Words.line(e.why, e.job);
        if (s && (e.why !== 'explore' || Math.random() < 0.35)) say(u, s, e.why === 'explore' ? 2.2 : 3);
        break;
      }
      case 'swing':
        if (u) (u.act = b.t), (u.actD = 0.4), (u.cast = 0);
        sfx('swing');
        break;
      case 'shot': {
        if (u) (u.act = b.t), (u.actD = 0.45), (u.cast = e.c !== 'arrow');
        if (u) add({ k: 'shot', a: P3(u.x, u.y, 0.7), b: P3(e.x, e.y, 0.5), c: e.c, t: b.t, d: e.c === 'arrow' ? 0.38 : 0.5, arc: e.c === 'arrow' ? 0.4 : 0.6 });
        sfx(e.c === 'arrow' ? 'arrow' : e.c === 'fire' ? 'fire' : e.c === 'spit' ? 'spit' : 'heal');
        break;
      }
      case 'cast':
        if (u) (u.act = b.t), (u.actD = 0.5), (u.cast = 1);
        break;
      case 'dmg': {
        const t = by(e.id);
        if (t) t.hurtT = b.t;
        add({ k: 'num', x: e.x, y: e.y, s: String(e.v), c: e.team ? (e.tag === 'Back' ? '#ffd35c' : '#fff') : '#ff9d8f', t: b.t, d: 0.9, tag: e.tag });
        sfx(e.tag === 'Armor' ? 'clang' : 'hit');
        break;
      }
      case 'heal':
        add({ k: 'num', x: e.x, y: e.y, s: '+' + e.v, c: '#9cf28a', t: b.t, d: 1 });
        V.burst(8, ...P3(e.x, e.y, 0.3), { c: [0.6, 1, 0.6], add: 1, v: 0.4, up: 1.2, g: 0, s: 0.07, l: 0.7 });
        sfx('heal');
        break;
      case 'gone':
        V.burst(16, ...P3(e.x, e.y, 0.4), { c: [[0.55, 0.5, 0.65], [0.8, 0.78, 0.9]], v: 1.1, up: 1.4, g: 1, s: 0.12, l: 0.8 });
        sfx('poof');
        break;
      case 'down':
        sfx('sit');
        break;
      case 'up':
        V.burst(14, ...P3(e.x, e.y, 0.4), { c: [1, 0.9, 0.5], add: 1, v: 0.6, up: 1.5, g: 0, s: 0.08, l: 0.8 });
        sfx('gift');
        break;
      case 'chest':
        V.burst(e.rich ? 26 : 14, ...P3(e.x, e.y, 0.35), { c: [[1, 0.85, 0.35], [1, 1, 0.7]], add: 1, v: 0.7, up: 2, g: 2, s: 0.08, l: 0.9 });
        add({ k: 'num', x: e.x, y: e.y, s: '+' + e.gold + ' gold', c: '#ffd35c', t: b.t, d: 1.4 });
        sfx('coin');
        break;
      case 'mimic':
        sfx('boss');
        break;
      case 'key':
        sfx('gift');
        break;
      case 'door':
        sfx('clang');
        break;
      case 'trap':
        if (!e.seen) {
          sfx('clang');
          V.burst(10, ...P3(e.x, e.y, 0.1), { c: [0.85, 0.88, 0.95], v: 1, up: 1.5, s: 0.07, l: 0.4 });
        }
        break;
      case 'flask':
        sfx('pour');
        break;
      case 'tea':
      case 'rest':
        break;
      case 'ring':
        add({ k: 'ring', x: e.x, y: e.y, r: e.r, t: b.t, d: 0.6 });
        sfx('ring');
        break;
      case 'big': {
        sfx('big');
        if (u) {
          u.act = b.t;
          u.actD = 0.8;
          u.cast = 1;
          say(u, BIG[e.type][0] + '!', 1.6);
        }
        if (e.type === 'dancer' && u) u.dash = { p: e.hits.map((h) => ({ x: h.x, y: h.y })), t: b.t, d: 0.5 + e.hits.length * 0.16 };
        break;
      }
      case 'boom':
        V.burst(18, ...P3(e.x, e.y, 0.4), { c: [[1, 0.6, 0.2], [1, 0.85, 0.4]], add: 1, v: 1.6, up: 1.4, g: 1, s: 0.1, l: 0.5 });
        add({ k: 'light', x: e.x, y: e.y, r: 2.2, c: [1.5, 0.7, 0.25], i: 1.2, t: b.t, d: 0.5 });
        sfx('boom');
        break;
      case 'sun':
        V.burst(40, ...P3(e.x, e.y, 0.5), { c: [[1, 0.9, 0.5], [1, 0.6, 0.2]], add: 1, v: 2.6, up: 2, g: 1, s: 0.12, l: 0.8 });
        sfx('boom');
        break;
      case 'flare':
        sfx('fire');
        break;
      case 'step':
        V.burst(10, ...P3(e.x0, e.y0, 0.4), { c: [1, 0.8, 0.4], add: 1, v: 0.3, up: 0.6, g: 0, s: 0.08, l: 0.4 });
        break;
      case 'wake':
        break;
      case 'surface':
        V.burst(16, ...P3(e.x, e.y, 0.05), { c: [[0.5, 0.36, 0.26], [0.62, 0.46, 0.32]], v: 1, up: 2, s: 0.1, l: 0.6 });
        sfx('dig');
        break;
      case 'hatch':
        sfx('spit');
        break;
      case 'snuff':
        sfx('snuff');
        banner('The light dims', 'The Wickwarden snuffs the lantern', 1.6);
        break;
      case 'call':
        sfx('boss');
        break;
      case 'sip':
        V.burst(5, ...P3(e.x, e.y, 0.9), { c: [1, 0.7, 0.3], add: 1, v: 0.3, up: 0.4, g: 0, s: 0.06, l: 0.5 });
        break;
      case 'dark':
        banner('The lantern is out', 'Monsters hit harder in the dark', 2);
        break;
      case 'unseal':
        banner('The way up is open', '', 2);
        break;
      case 'spot':
        if (e.what === 'stairs') sfx('pick');
        break;
      case 'end':
        endAt = clock + (e.how === 'won' ? 1.6 : 2);
        if (e.how === 'won') {
          sfx('dawn');
          Snd.music('cleared', true);
        } else {
          sfx('lose');
          Snd.music('worn', true);
        }
        break;
    }
  }
}
// Luka names rooms, and the others chat a little on the way
function chatter() {
  if (!B || B.mode !== 'walk' || B.done) return;
  const L = B.leader();
  if (!L) return;
  const ri = B.fl.room[B.K(L.x, L.y)];
  if (ri >= 0 && !roomsNamed[ri]) {
    roomsNamed[ri] = 1;
    const luka = B.u.find((u) => u.type === 'bell' && !u.out),
      R = LS.ROOM_K[B.fl.rooms[ri].k];
    if (luka && R && Math.random() < 0.3 && !bubbles.length) {
      say(luka, Words.pick(Words.ROOMNAME).replace('{n}', R.luka), 3);
      nextIdle = clock + 7;
      return;
    }
  }
  if (clock > nextIdle && !bubbles.length) {
    const hs = B.heroes(),
      u = hs[Math.floor(Math.random() * hs.length)];
    if (u) say(u, Words.pick(Words.IDLE[u.type]), 3);
    nextIdle = clock + 9 + Math.random() * 8;
  }
}

/* ---------- drawing a run ---------- */
const ang = (a, b, k) => {
  let d = (b - a) % (PI * 2);
  if (d > PI) d -= PI * 2;
  if (d < -PI) d += PI * 2;
  return a + d * k;
};
function unitView(u, T, dt) {
  const b = B,
    hero = !u.team,
    v = vis[u.id] || (vis[u.id] = { yaw: Math.atan2(u.face[0], u.face[1]), a: 0 });
  // monsters are only drawn when the party can see them
  const want = hero ? 1 : u.gone ? (T - u.goneT < 0.6 ? 1 : 0) : b.seen(u) || (u.born && T - u.born < 0.4) ? 1 : 0;
  v.a += (want - v.a) * min(1, dt * 8 + (hero ? 1 : 0));
  if (v.a < 0.02 || (u.under && !hero)) return null;
  v.yaw = ang(v.yaw, Math.atan2(u.face[0], u.face[1]), 1 - Math.exp(-dt * 16));
  let x = u.x,
    y = u.y,
    lift = 0,
    anim = 'idle',
    t = (clock * 0.48 + u.id * 0.37) % 1,
    flash = 0,
    a = v.a;
  if (u.from && T < u.from.t + u.from.d) {
    const p = clamp((T - u.from.t) / u.from.d, 0, 1);
    x = u.from.x + (u.x - u.from.x) * p;
    y = u.from.y + (u.y - u.from.y) * p;
  }
  if (u.from && T < u.from.t + u.from.d + 0.09) {
    anim = 'walk';
    t = ((T - u.from.t) / max(0.3, u.from.d) + u.id * 0.5) % 1;
  }
  if (u.act !== undefined && T - u.act < u.actD) {
    anim = u.cast && hero ? 'cast' : 'atk';
    t = (T - u.act) / u.actD;
    if (!u.cast && u.range === 1) {
      const q = sin(clamp((t - 0.2) / 0.5, 0, 1) * PI) * 0.16;
      x += u.face[0] * q;
      y += u.face[1] * q;
    }
  } else if (u.hurtT !== undefined && T - u.hurtT < 0.2 && anim === 'idle') {
    anim = 'hurt';
    t = (T - u.hurtT) / 0.2;
  }
  if (u.hurtT !== undefined && T - u.hurtT < 0.1) flash = 0.6;
  if (u.stun > T && !u.out) {
    anim = 'hurt';
    t = 0.6;
  }
  if (u.type === 'moth') lift += 0.35 + sin(clock * 3 + u.id) * 0.06;
  if (u.type === 'mender') lift += 0.04 + sin(clock * 2 + 1) * 0.03;
  if (hero && u.out) {
    // tired: sits down while the fight goes on, then shuffles along at the back
    if (anim === 'walk') a *= 0.7;
    else {
      anim = 'down';
      t = clamp((T - u.outT) / 0.75, 0, 0.999);
    }
  }
  if (u.gone) {
    anim = 'down';
    t = clamp((T - u.goneT) / 0.55, 0, 0.999);
    a *= 1 - clamp((T - u.goneT - 0.3) / 0.3, 0, 1);
  }
  if (u.dash && T < u.dash.t + u.dash.d) {
    const n = u.dash.p.length - 1,
      q = clamp((T - u.dash.t) / u.dash.d, 0, 0.999) * n,
      i = Math.floor(q),
      f = min(1, (q - i) * 2.2),
      A = u.dash.p[i],
      Z = u.dash.p[i + 1];
    x = A.x + (Z.x - A.x) * f;
    y = A.y + (Z.y - A.y) * f;
    v.yaw = Math.atan2(Z.x - A.x, Z.y - A.y);
    anim = 'atk';
    t = 0.2 + (q - i) * 0.5;
  }
  if (b.done === 'won' && hero && !u.out) {
    anim = 'win';
    t = (clock * 1.5 + u.id * 0.3) % 1;
  }
  // heroes in the same tile stand a little apart
  if (hero && b.mode === 'walk') {
    const i = b.u.filter((q) => !q.team && q.x === u.x && q.y === u.y).indexOf(u);
    if (i > 0) {
      x += cos(i * 2.1) * 0.22;
      y += sin(i * 2.1) * 0.22;
    }
  }
  u.vx = x;
  u.vy = y;
  const art = artOf(u),
    sw = hero ? swapOf((G.heroes.find((h) => h.job === u.type) || {}).gear) : MSWAP[u.type];
  return {
    type: art,
    x,
    y,
    Y: V.groundY(x, y),
    lift,
    yaw: v.yaw,
    anim,
    t,
    a,
    flash,
    flashC: u.team ? [1, 0.95, 0.85] : [1, 0.5, 0.45],
    scale: u.type === 'keeper' ? 1.15 : u.egg ? 0.8 : u.type === 'dancer' ? 1 : 1,
    pal: V.pal(hero ? 'h' + u.type : 'm' + u.type, art, sw),
    fly: u.type === 'moth',
  };
}
const WARM = [1.35, 0.9, 0.46],
  FIREC = [1.5, 0.62, 0.2],
  FLARE = [1.3, 1.12, 0.74],
  PINC = [1.1, 0.95, 0.7];
function lights() {
  const f = 1 + sin(clock * 9) * 0.025 + sin(clock * 23) * 0.02,
    l = [];
  (B.L || []).forEach((q) => {
    const u = q.lantern ? B.bearer : null;
    l.push({
      x: u && u.vx !== undefined ? u.vx : q.x,
      y: u && u.vy !== undefined ? u.vy : q.y,
      r: q.r + 0.4,
      i: f * (q.lantern ? 1.15 : 0.9),
      c: q.lantern ? WARM : q.fire ? FIREC : q.pin ? PINC : FLARE,
      h: q.lantern ? 1.25 : 1,
    });
  });
  // the stairs glow a little, once found
  if (B.stairsSeen) l.push({ x: B.fl.stairs.x, y: B.fl.stairs.y, r: 1.6, i: 0.6, c: [1.2, 0.95, 0.6], h: 1.4 });
  fx.forEach((q) => {
    if (q.k !== 'light' || B.t < q.t) return;
    const p = (B.t - q.t) / q.d;
    if (p < 1) l.push({ x: q.x, y: q.y, r: q.r, i: q.i * (1 - p), c: q.c, h: 1 });
  });
  return l.slice(0, 20);
}
function fxDraw(T) {
  const quads = [];
  fx = fx.filter((f) => T < f.t + f.d);
  for (const f of fx) {
    const p = (T - f.t) / f.d;
    if (p < 0) continue;
    if (f.k === 'shot') {
      const q = [0, 1, 2].map((i) => f.a[i] + (f.b[i] - f.a[i]) * p);
      q[1] += sin(p * PI) * f.arc;
      const C2 = { arrow: [1, 0.95, 0.8], fire: [1, 0.66, 0.25], spit: [0.78, 0.95, 0.4], spark: [0.6, 1, 0.85] }[f.c] || [1, 1, 1];
      if (f.c === 'arrow') {
        const D = [0, 1, 2].map((i) => f.b[i] - f.a[i]),
          L = hypot(...D) || 1;
        for (let i = 0; i < 6; i++) V.puff({ x: q[0] - (D[0] / L) * i * 0.06, y: q[1] - (D[1] / L) * i * 0.06, z: q[2] - (D[2] / L) * i * 0.06, c: i > 3 ? [1, 1, 1] : [0.72, 0.52, 0.34], s: 0.06, l: 0.02 });
      } else {
        quads.push({ k: 0, p: q, r: f.c === 'fire' ? 0.6 : 0.4, c: [...C2, 1], t: 0, g: 9 });
        V.puff({ x: q[0], y: q[1], z: q[2], vy: 0.3, c: C2, add: 1, s: 0.1, l: 0.35 });
      }
    }
    if (f.k === 'ring') quads.push({ k: 1, p: P3(f.x, f.y, 0.05), r: 0.5 + f.r * p, c: [1, 0.9, 0.5, 1], t: p, flat: 1, g: 24 });
  }
  return quads;
}
function overlay(T) {
  const hx = $('#hi').getContext('2d');
  hx.clearRect(0, 0, cw, ch);
  if (!B) return;
  fx.forEach((f) => {
    if (f.k !== 'num') return;
    const p = (T - f.t) / f.d;
    if (p < 0 || p > 1) return;
    const q = V.project(f.x, V.groundY(f.x, f.y) + 1.1 + p * 0.6, f.y);
    word(f.s, q.x, q.y, f.s.length > 4 ? 12 : 14, f.c, 1 - p * p);
  });
  bubbles = bubbles.filter((b) => clock < b.t + b.d);
  bubbles.forEach((b) => {
    const u = B.u.find((q) => q.id === b.id);
    if (!u || u.vx === undefined) return;
    const q = V.project(u.vx, V.groundY(u.vx, u.vy) + 1.55, u.vy);
    bubble(`${u.name}: ${b.s}`, q.x, q.y);
  });
}
function word(s, x, y, z, col, a = 1) {
  const hx = $('#hi').getContext('2d');
  hx.globalAlpha = a;
  hx.font = `900 ${z}px Pop, sans-serif`;
  hx.textAlign = 'center';
  hx.lineJoin = 'round';
  hx.lineWidth = z * 0.3;
  hx.strokeStyle = '#1a1428';
  hx.strokeText(s, x, y);
  hx.fillStyle = col;
  hx.fillText(s, x, y);
  hx.globalAlpha = 1;
}
function bubble(s, x, y) {
  const hx = $('#hi').getContext('2d');
  hx.font = '700 13px Pop, sans-serif';
  const words = s.split(' '),
    rows = [''];
  words.forEach((w) => {
    const l = rows[rows.length - 1];
    if (hx.measureText(l + ' ' + w).width > min(200, cw * 0.55) && l) rows.push(w);
    else rows[rows.length - 1] = l ? l + ' ' + w : w;
  });
  const w = max(...rows.map((r) => hx.measureText(r).width)) + 22,
    h = rows.length * 17 + 12;
  x = clamp(x, w / 2 + 6, cw - w / 2 - 6);
  y = clamp(y, h + 70, ch - 120);
  hx.fillStyle = '#fff8ea';
  hx.beginPath();
  if (hx.roundRect) hx.roundRect(x - w / 2, y - h - 8, w, h, 10);
  else hx.rect(x - w / 2, y - h - 8, w, h);
  hx.moveTo(x - 7, y - 9);
  hx.lineTo(x + 7, y - 9);
  hx.lineTo(x, y);
  hx.fill();
  hx.fillStyle = '#22203a';
  hx.textAlign = 'center';
  rows.forEach((r, i) => hx.fillText(r, x, y - h + 8 + i * 17));
}

/* ---------- the clock ---------- */
let lastHud = 0,
  lastMap = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const real = min(0.05, (now - last) / 1000);
  last = now;
  clock += real;
  try {
    if (phase === 'title') Title.frame(real);
    if (phase !== 'run' || !B) return;
    let run = 0;
    if (!paused && !$('#over').classList.contains('on')) {
      run = real * speed;
      acc += run;
      let n = 0;
      while (acc >= LS.DT && n++ < 16) {
        acc -= LS.DT;
        if (B.done) B.t += LS.DT;
        else B.tick();
      }
      events();
      chatter();
    }
    if (clock - lastHud > 0.15) {
      lastHud = clock;
      hud();
      const foes = B.foesAll().filter((m) => m.awake && !m.gone).length,
        boss = B.foesAll().some((m) => m.type === 'keeper' && m.awake && !m.gone);
      if (boss !== lastBoss) {
        lastBoss = boss;
        Snd.music(boss ? 'boss' : 'climb');
      }
      Snd.heat(clamp((B.mode === 'fight' ? 0.35 + foes * 0.07 : 0.1) + B.dark() * 0.45, 0, 1));
    }
    // the floor appears as the light reaches it
    if (B.grew !== knownSig && clock - lastMap > 0.2) {
      knownSig = B.grew;
      lastMap = clock;
      setMapNow();
    }
    if (bannerT && clock > bannerT) {
      $('#banner').style.opacity = 0;
      bannerT = 0;
    }
    const T = B.t + min(LS.DT, acc),
      us = B.u.map((u) => unitView(u, T, run || real * 0.2)).filter(Boolean);
    // the camera follows the lantern, smoothly
    const bb = B.bearer;
    if (bb && bb.vx !== undefined) {
      V.cam.gx = bb.vx;
      V.cam.gz = bb.vy;
    }
    V.setProps(props());
    if (glOk)
      V.frame({ night: 1, indoor: 1, lights: lights(), units: us, tiles: [], quads: fxDraw(T), sky: 'clear', sunA: 0.9 }, run, real);
    overlay(T);
    if (endAt && clock > endAt && !$('#over').classList.contains('on')) {
      endAt = 0;
      report();
    }
  } catch (e) {
    oops(e);
  }
}
function oops(e) {
  console.error(e);
  const d = $('#err');
  d.textContent = 'Something went wrong: ' + (e && e.message);
  d.style.display = 'block';
}
addEventListener('error', (e) => oops(e.error || e));

/* ---------- the report ---------- */
function report() {
  const run = B,
    res = LS.finish(G, run),
    rep = LS.report(G, run, res),
    won = res.won,
    end = won && run.f === TOP;
  G.last = { f: run.f, won, head: rep.head, tip: rep.tip };
  lastRes = res;
  save();
  const hs = G.heroes,
    goal = res.goal;
  const html = `<h2>${esc(end ? 'The Wickwarden steps aside. Floor 10 is yours.' : rep.head)}</h2>
    <div class="nums"><div><b>${run.st.mons}</b>monsters chased off</div><div><b>${Math.round((run.oil / run.maxOil) * 100)}%</b>oil left</div><div><b>+${res.xp}</b>experience</div></div>
    <ul>${rep.lines.map((l) => `<li>${esc(l)}</li>`).join('')}${won ? `<li>You bring home <b>${res.gold} gold</b>.</li>` : res.lostGold || res.lostItems ? `<li>The loot from this run is lost (${res.lostGold} gold${res.lostItems ? ` and ${res.lostItems} item${res.lostItems > 1 ? 's' : ''}` : ''}). The experience is kept.</li>` : '<li>The experience is kept.</li>'}${res.levels ? `<li><b>Level up waiting at camp!</b></li>` : ''}${goal ? `<li>Goal, ${esc(goal.name)}: ${goal.ok ? (goal.prize ? `done! +${goal.prize} gold` : 'done again') : 'not this time'}.</li>` : ''}</ul>
    ${rep.topTip && !won ? `<p>${esc(rep.topTip)}</p>` : ''}
    ${rep.tip ? `<div class="try"><b>Try this:</b> ${esc(rep.tip.t)}</div>` : ''}
    ${end ? '<p>That is the end of this test. The tower keeps going up, but floors 11 to 100 are not built yet. You can play any floor again from camp.</p>' : ''}
    <div class="acts"></div>`;
  const c = card(html);
  const cast = el('<div class="cast"></div>');
  hs.forEach((h, i) => cast.append(still(h.job, { scale: 2, dir: i < 3 ? 0.5 : 7.5, anim: won ? 'win' : 'down', t: won ? 0.5 : 0.99, swap: swapOf(h.gear) })));
  c.prepend(cast);
  const a = c.querySelector('.acts');
  if (rep.tip)
    c.querySelector('.try').append(
      button('Do it', (b) => {
        LS.apply(G, rep.tip.do);
        G.last.tried = 1;
        save();
        b.textContent = 'Done';
        b.disabled = true;
      }, 'btn go'),
    );
  if (won && run.f < TOP) {
    a.append(button(`Next floor (${run.f + 1})`, () => climb(run.f + 1), 'go'));
    a.append(button('Camp', () => toCamp()));
  } else if (won) {
    a.append(button('Camp', () => toCamp(), 'go'));
  } else {
    a.append(button('Same floor again', () => climb(run.f), 'go'));
    a.append(
      button('New layout', () => {
        G.layout[run.f] = (G.layout[run.f] || 0) + 1;
        climb(run.f);
      }),
    );
    a.append(button('Camp', () => toCamp()));
  }
  a.querySelector('button').focus({ preventScroll: true });
}

/* ---------- start ---------- */
function boot() {
  try {
    glOk = V.init($('#gl'));
  } catch (e) {
    glOk = false;
    console.warn(e);
  }
  if (!glOk) $('#err').textContent = 'This browser has no WebGL2, so the tower floors cannot be drawn.';
  size();
  title();
  requestAnimationFrame(frame);
  addEventListener('pointerdown', wake, { once: true });
  addEventListener('keydown', wake, { once: true });
}
window.Game = {
  get G() {
    return G;
  },
  get B() {
    return B;
  },
  get phase() {
    return phase;
  },
  climb,
  toCamp,
  title,
  report,
  setSpeed: (s) => (speed = s),
  newGame: (seed) => toCamp(LS.newGame(seed)),
};
boot();
