/* Lanternspire: the page. The start screen, camp, watching a climb, close-ups, the minimap, and the report.
   Rules live in tower.js, run.js and camp.js. World looks in world.js, drawing in view.js, people in sprite.js and beasts.js, sound in audio.js. */
const V = View,
  $ = (q) => document.querySelector(q),
  { HEROES, JOBS, SKILLS, SKILL_AT, GEAR, MON, FLOORS, TOP, SUPPLY, BIG, BLESS, slotOf } = LS,
  { sin, cos, PI, hypot, min, max, round, floor, abs, atan2 } = Math,
  clamp = (v, a, b) => max(a, min(b, v));
const KEY = 'lanternspire2',
  VER = '0.3.0',
  still2 = matchMedia('(prefers-reduced-motion: reduce)').matches;
let G = null,
  B = null,
  phase = 'title',
  tab = 'party',
  speed = 1,
  paused = false,
  hiddenPause = false,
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
  knownSig = -1,
  nextIdle = 8,
  intro = 0,
  world = null,
  lastBoss = false;
const el = (h) => {
    const t = document.createElement('template');
    t.innerHTML = h.trim();
    return t.content.firstChild;
  },
  esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]),
  sfx = (k) => window.Snd && Snd.play(k),
  name = (job) => HEROES[job].name;

/* ---------- saving: only in this browser ---------- */
const store = (k, v) => {
  try {
    localStorage[k] = JSON.stringify(v);
  } catch {}
};
const fetchKey = (k) => {
  try {
    return JSON.parse(localStorage[k] || 'null');
  } catch {
    return null;
  }
};
const save = () => G && store(KEY, G);
function load() {
  const g = fetchKey(KEY);
  return g && g.v === 2 && Array.isArray(g.heroes) ? g : null;
}
// how the game is set up. Kept apart from the save, so a new climb keeps it
const opt = { close: still2 ? 'off' : 'on', music: true, sfx: true, ...fetchKey(KEY + '-opt') };
function setOpt(k, v) {
  opt[k] = v;
  store(KEY + '-opt', opt);
  if (window.Snd) (Snd.on.music = opt.music), (Snd.on.sfx = opt.sfx);
}

/* ---------- looks: gear recolours the heroes ---------- */
const TINT = { iron: '#e8eef5', moon: '#8fd6ff', thorn: '#a6e06c', yew: '#d39a52', long: '#f0d48a', storm: '#86a8ff', ash: '#e9e2d2', sun: '#ffd25a', kind: '#ffb0cb', ladle: '#d9dde6', honey: '#f2b13a', gold: '#ffd25a', cow: '#c9a06a', brass: '#e6b54a', silver: '#e9eef8', coat: '#d6ae74', chain: '#c3cddb', plate: '#f0dc94', cloak: '#4b4678' };
const swapOf = (gear) => {
  const o = {};
  if (gear && gear.weapon) o.weapon = TINT[gear.weapon];
  if (gear && gear.armor) o.plate = TINT[gear.armor];
  return o;
};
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
    c.setAttribute('aria-hidden', 'true');
    return c;
  };
const bust = (h, px) => still(h.job, { scale: 2, dir: 7.6, crop: [0.27, 0.28, 0.46, 0.46], swap: swapOf(h.gear) }, px ? `width:${px}px` : '');
const mface = (k, px = 40) => still(Spr.DEF[k] ? k : MON[k].art, { scale: 2, dir: 7.6, anim: 'idle' }, `width:${px}px`);
const ico = (k) => (k && window.Icons && Icons.has.includes(k) ? Icons.icon(k, TINT[k]) : el('<span class="ico none"></span>'));
const jobOf = (k) => JOBS.find((j) => HEROES[j].skills.includes(k)) || 'boon',
  skico = (k) => (window.Icons && Icons.skills.includes(k) ? Icons.skill(k, jobOf(k)) : el('<span class="ico none"></span>'));
const BICO = { wick: 'b_wick', sight: 'b_hunter', warm: 'b_hearth', elbows: 'b_sharp', shoes: 'b_swift', hands: 'b_oak', whisper: 'b_vow', boot: 'b_mason', nose: 'b_spark', keepers: 'b_ledger' };

/* ---------- screens and small parts ---------- */
function show(id) {
  document.querySelectorAll('.screen').forEach((s) => s.classList.toggle('on', s.id === id));
}
const over = () => $('#over').classList.contains('on');
function shut() {
  $('#over').className = '';
  $('#over').innerHTML = '';
}
function card(html, cls = '') {
  const o = $('#over');
  o.innerHTML = `<div class="card" role="dialog">${html}</div>`;
  o.className = 'on ' + cls;
  return o.firstChild;
}
const button = (t, f, cls = '') => {
  const b = el(`<button class="${cls}">${t}</button>`);
  b.onclick = (e) => {
    e.stopPropagation();
    wake();
    sfx('pick');
    f(b);
  };
  return b;
};
const wake = () => window.Snd && Snd.wake();
function closeRow(c, text = 'Close') {
  const a = el('<div class="acts"></div>');
  a.append(button(text, shut));
  c.append(a);
  $('#over').onclick = (e) => e.target === $('#over') && $('#over').classList.contains('soft') && shut();
  return a;
}

/* ---------- the start screen ---------- */
function title() {
  phase = 'title';
  B = null;
  show('title');
  shut();
  document.body.className = 'title';
  Title.open();
  Snd.music('opening', true);
  const m = $('#menu'),
    g = load();
  m.innerHTML = '';
  if (g) m.append(button(`Continue<small>Floor ${g.floor} · level ${LS.level(g)}</small>`, () => toCamp(g), 'main'));
  m.append(
    button('New climb', () => {
      if (!g) return begin();
      const c = card(`<h2>Start again from floor 1?</h2><p>Your climb on floor ${g.floor} will be replaced.</p>`, 'soft'),
        a = closeRow(c, 'Keep my climb');
      a.prepend(button('Start again', begin, 'go'));
    }, g ? '' : 'main'),
  );
  const row = el('<div class="two"></div>');
  row.append(button('Story', book, 'alt'), button('Songs', songs, 'alt'), button('Settings', settings, 'alt'));
  m.append(row);
}
function begin() {
  shut();
  G = LS.newGame((Math.random() * 2 ** 31) | 0);
  save();
  // the first floor needs no preparing. The film walks straight into it
  film('door', () => climb(1));
}
// a cutscene, then whatever comes after it
function film(id, then) {
  if (!glOk) return then();
  phase = 'film';
  B = null;
  show('film');
  shut();
  document.body.className = 'film';
  opt.films = { ...opt.films, [id]: 1 };
  store(KEY + '-opt', opt);
  Film.play(Story.films[id], () => {
    $('#black').style.opacity = 0;
    then();
  });
}
// every film they have seen, to watch again
function book() {
  const c = card('<h2>Story</h2><p>Everything you have seen so far.</p><ul class="songs"></ul>', 'soft');
  Object.entries(Story.films).forEach(([id, f]) => {
    if (!(opt.films || {})[id]) return;
    const li = el(`<li><span><b>${esc(f.name)}</b></span></li>`),
      back = phase === 'camp' ? () => toCamp() : title;
    li.append(button('Watch', () => film(id, back), 'btn'));
    c.querySelector('ul').append(li);
  });
  closeRow(c);
}
let playing = null;
function songs() {
  const c = card('<h2>Songs</h2><p>All written for Lanternspire.</p><ul class="songs"></ul>', 'soft'),
    ul = c.querySelector('ul');
  Snd.songs.forEach((s) => {
    const li = el(`<li><span><b>${esc(s.name)}</b><em>${esc(s.text)}</em></span></li>`);
    li.append(
      button(playing === s.id ? 'Playing' : 'Play', () => {
        playing = s.id;
        Snd.music(s.id, true);
        Snd.heat(1, true);
        songs();
      }, 'btn' + (playing === s.id ? ' dark' : '')),
    );
    ul.append(li);
  });
  closeRow(c);
}
function settings() {
  const c = card('<h2>Settings</h2>', 'soft');
  const seg = (t, k, list, sub) => {
    const d = el(`<div class="set"><b>${t}</b>${sub ? `<p>${sub}</p>` : ''}<div class="seg"></div></div>`);
    list.forEach(([v, n]) =>
      d.querySelector('.seg').append(
        button(n, () => {
          setOpt(k, v);
          settings();
        }, opt[k] === v ? 'on' : ''),
      ),
    );
    c.append(d);
  };
  seg('Big move close-ups', 'close', [['on', 'Full'], ['short', 'Short'], ['off', 'Off']], 'When a hero does their big move, the camera flies in.');
  seg('Music', 'music', [[true, 'On'], [false, 'Off']]);
  seg('Sounds', 'sfx', [[true, 'On'], [false, 'Off']]);
  closeRow(c, 'Done');
}

/* ---------- camp: full screen, and Auto has already done a decent job ---------- */
let sig = 0;
function toCamp(g) {
  if (g) G = g;
  LS.auto(G);
  save();
  phase = 'camp';
  B = null;
  show('camp');
  shut();
  document.body.className = 'camp';
  Snd.music('camp');
  camp();
  $('#camp').scrollTop = 0;
  if (G.offer) blessing();
}
function camp() {
  LS.auto(G);
  save();
  const root = $('#camp'),
    y = root.scrollTop,
    l = LS.level(G),
    F = FLOORS[G.floor],
    a = LS.NEED[l],
    b = LS.NEED[l + 1];
  root.innerHTML = '';
  const w = el('<div class="wrap"></div>');
  root.append(w);
  const top = el(`<header class="top"><h1><small>Floor ${G.floor} · ${esc(F.time)}</small>${esc(F.name)}</h1><div class="pill g">${G.gold} gold</div></header>`);
  top.prepend(button('☰', menu, 'ham'));
  top.firstChild.setAttribute('aria-label', 'Menu');
  w.append(top);
  w.append(el(`<div class="lv"><b>Party level ${l}</b><i><u style="width:${b ? clamp(((G.xp - a) / (b - a)) * 100, 0, 100) : 100}%"></u></i><span>${b ? `${G.xp - a} / ${b - a}` : 'as high as it goes for now'}</span></div>`));
  if (G.top > 1) {
    const f = el('<div class="floors"></div>');
    for (let i = 1; i <= G.top; i++)
      f.append(
        button(String(i), () => {
          G.floor = i;
          camp();
        }, (i === G.floor ? 'on' : '') + (G.full.includes(i) ? ' full' : G.cleared.includes(i) ? ' done' : '')),
      );
    w.append(f);
  }
  const chat = Words.camp(G.floor);
  if (chat.length) {
    const d = el('<section class="fire"></section>');
    chat.forEach(([job, s]) => {
      const p = el(`<p><span><b>${name(job)}</b>${esc(s)}</span></p>`);
      p.prepend(still(job, { scale: 2, dir: 7.6, crop: [0.24, 0.24, 0.52, 0.52] }));
      d.append(p);
    });
    w.append(d);
  }
  scoutCard(w);
  const best = LS.bestBuy(G),
    tabs = el('<nav class="tabs"></nav>');
  [['party', 'Party'], ['shop', 'Mr. Rips’s shop'], ['plan', 'Plan']].forEach(([k, t]) =>
    tabs.append(
      button(t + (k === 'shop' && best ? '<span class="dot"></span>' : ''), () => {
        tab = k;
        camp();
      }, tab === k ? 'on' : ''),
    ),
  );
  w.append(tabs);
  ({ party, shop, plan })[tab](w);
  w.append(button(`Climb to floor ${G.floor}<small>${esc(F.name)}</small>`, () => climb(G.floor), 'climb'));
  root.scrollTop = y;
}
function menu() {
  const c = card('<h2>Menu</h2><div class="acts col"></div>', 'soft'),
    a = c.querySelector('.acts');
  a.append(button('Story', book), button('Songs', songs), button('Settings', settings), button('Start screen', title));
  if (G.bless.length) c.insertBefore(el(`<div class="set"><b>Blessings</b>${G.bless.map((k) => `<p>${BLESS[k][0]}: ${BLESS[k][1]}</p>`).join('')}</div>`), a);
  closeRow(c);
}
// Liam looks, Luka explains. And "are we ready?" is honest: it plays the floor a few times, on other layouts
let ready = {};
function scoutCard(w) {
  const s = LS.scout(G),
    d = el(`<section class="scout"><div class="talk"><span class="who"></span><div><p><b>Liam:</b> “${esc(s.liam)}”</p><p><b>Luka:</b> “${esc(s.luka)}”</p></div></div><p class="spec">${esc(s.special)}</p><div class="mons"></div><div class="rdy"><b>Are we ready?</b> <span></span></div></section>`);
  d.querySelector('.who').append(still('bell', { scale: 2, dir: 7.6, crop: [0.24, 0.24, 0.52, 0.52] }), still('dancer', { scale: 2, dir: 0.4, crop: [0.24, 0.24, 0.52, 0.52] }));
  s.mons.forEach((m) => {
    const b = button(`<span>${esc(m.name)}</span>${m.good ? `<em>${m.good} ▲</em>` : ''}`, () => {
      const c = card(`<div class="mon"><h2>${esc(m.name)}</h2></div><p>${esc(m.text)}.</p>${m.good ? `<p><b class="up">▲ ${m.good}</b> hits it 30% harder.</p>` : ''}${m.bad ? `<p><b class="dn">▼ ${m.bad}</b> hits it 30% softer.</p>` : ''}`, 'soft');
      c.querySelector('.mon').prepend(mface(m.k, 96));
      closeRow(c);
    });
    b.prepend(mface(m.k, 44));
    d.querySelector('.mons').append(b);
  });
  w.append(d);
  const key = JSON.stringify([G.floor, LS.level(G), G.heroes, G.orders, G.pocket, G.bless]),
    out = d.querySelector('.rdy span'),
    draw = (v) => {
      const [t, say] = LS.feeling(v);
      out.innerHTML = `<b class="r${v > 0.86 ? 3 : v > 0.6 ? 2 : v > 0.3 ? 1 : 0}">${t}</b> ${say}`;
    };
  if (ready[key] !== undefined) return draw(ready[key]);
  out.textContent = 'Luka is thinking…';
  const me = ++sig;
  let i = 0,
    sum = 0;
  const step = () => {
    if (me !== sig || phase !== 'camp') return;
    sum += LS.practice(G, i++);
    if (i < 5) setTimeout(step, 30);
    else draw((ready[key] = sum / i));
  };
  setTimeout(step, 250);
}
function party(w) {
  const any = G.heroes.some((h) => Object.values(h.lock).some(Boolean)) || G.pocketLock,
    bar = el(`<div class="autobar"><span><b>Auto</b> ${G.auto ? 'sets everyone up for each floor. Change anything you like, and it stays.' : 'is off. Everything stays how you set it.'}</span></div>`);
  bar.append(
    button(G.auto ? 'On' : 'Off', () => {
      G.auto = !G.auto;
      camp();
    }, 'btn ' + (G.auto ? 'dark' : '')),
  );
  if (any && G.auto)
    bar.append(
      button('Reset to Auto', () => {
        G.heroes.forEach((h) => (h.lock = {}));
        G.pocketLock = false;
        camp();
      }, 'btn'),
    );
  w.append(bar);
  const l = LS.level(G);
  G.heroes.forEach((h) => {
    const H = HEROES[h.job],
      st = LS.Run.prototype.hero.call({ unit: (o) => o, lvl: l, bless: Object.fromEntries(G.bless.map((k) => [k, 1])) }, h, 0, 0, 0),
      d = el(`<article class="hero"><div class="face"></div><div class="info"><h3>${H.name} <small>${H.role}</small></h3><p>${st.max} health · ${round(st.atk)} attack</p></div><div class="sks"></div><div class="gear"></div></article>`);
    d.querySelector('.face').append(bust(h));
    d.querySelector('.face').onclick = () => heroCard(h);
    const sk = d.querySelector('.sks');
    H.skills.forEach((k) => {
      const on = h.on.includes(k),
        at = LS.opensAt(h.job, k),
        lock = l < at,
        b = button(`<span>${SKILLS[k][0]}</span>${lock ? `<em>level ${at}</em>` : ''}`, () => skillCard(h, k), 'skb' + (on ? ' on' : '') + (lock ? ' lock' : ''));
      b.prepend(skico(k));
      sk.append(b);
    });
    if (l >= LS.MAXLVL) {
      const p = button(`<span>Path: ${h.path ? H.paths[h.path][0] : 'choose'}</span>`, () => pathCard(h), 'skb path');
      sk.append(p);
    }
    const g = d.querySelector('.gear');
    LS.SLOTS.forEach((s) => {
      const k = h.gear[s],
        better = G.stash.some((q) => slotOf(q) === s && ['up', 'new'].includes(LS.worth(h, q))),
        b = button(`<span>${k ? GEAR[k][0] : { weapon: 'No weapon', armor: 'No armour', charm: 'No charm' }[s]}</span>`, () => gearCard(h, s), 'slot' + (k ? ' t' + GEAR[k][5] : ' empty') + (better ? ' better' : ''));
      b.prepend(ico(k));
      g.append(b);
    });
    w.append(d);
  });
}
function heroCard(h) {
  const H = HEROES[h.job],
    c = card(`<div class="mon"><h2>${H.name}<small>${H.role}</small></h2></div><p>${H.blurb}</p><div class="set"><b>Big move: ${BIG[h.job][0]}</b><p>${BIG[h.job][1]}. It charges as ${H.name} fights, and goes off by itself.</p></div>`, 'soft');
  c.querySelector('.mon').prepend(still(h.job, { scale: 2, dir: 7.6, swap: swapOf(h.gear) }, 'width:110px'));
  closeRow(c);
}
// tap any skill: what it does, when it opens, and a clear way to put it on
function skillCard(h, k) {
  const l = LS.level(G),
    at = LS.opensAt(h.job, k),
    on = h.on.includes(k),
    room = h.on.length < LS.slotsAt(l),
    c = card(`<div class="mon sm"><h2>${SKILLS[k][0]}<small>${name(h.job)}</small></h2></div><p>${SKILLS[k][1]}.</p>`, 'soft');
  c.querySelector('.mon').prepend(skico(k));
  if (l < at) c.append(el(`<div class="note">Opens when the party reaches <b>level ${at}</b>. You are level ${l}.</div>`));
  else if (on) c.append(el(`<div class="note good">${name(h.job)} is using this. To change it, tap the skill you want instead.</div>`));
  else {
    if (!room) c.append(el(`<div class="note">${name(h.job)} can use ${LS.slotsAt(l)} skills at once${l < 6 ? ' (3 from level 6)' : ''}. Which one should it replace?</div>`));
    const a = el('<div class="acts col"></div>');
    (room ? [null] : h.on).forEach((q) =>
      a.append(
        button(q ? `Instead of <b>${SKILLS[q][0]}</b><small>${SKILLS[q][1]}</small>` : 'Use it', () => {
          LS.setSkill(G, h, k, q);
          shut();
          camp();
        }, q ? '' : 'go'),
      ),
    );
    c.append(a);
  }
  closeRow(c);
}
function pathCard(h) {
  const c = card(`<h2>${name(h.job)}’s path</h2><p>You can change it whenever you like.</p><div class="acts col"></div>`, 'soft');
  Object.entries(HEROES[h.job].paths).forEach(([p, [n, t]]) =>
    c.querySelector('.acts').append(
      button(`<b>${n}</b><small>${t}</small>`, () => {
        LS.choosePath(G, h, p);
        shut();
        camp();
      }, h.path === p ? 'go' : ''),
    ),
  );
  closeRow(c);
}
function itemRow(k, text, btn) {
  const d = el(`<div class="item t${GEAR[k][5]}"><span><b>${GEAR[k][0]}</b><em>${GEAR[k][3]}</em>${text ? `<i>${text}</i>` : ''}</span></div>`);
  d.prepend(ico(k));
  if (btn) d.append(btn);
  return d;
}
function gearCard(h, s) {
  const cur = h.gear[s],
    c = card(`<h2>${name(h.job)}<small>${{ weapon: 'Weapon', armor: 'Armour', charm: 'Charm' }[s]}</small></h2>`, 'soft');
  if (cur)
    c.append(
      itemRow(cur, 'Wearing now', button('Take off', () => {
        LS.unequip(G, h, s);
        shut();
        camp();
      }, 'btn')),
    );
  const list = [...new Set(G.stash.filter((k) => slotOf(k) === s && LS.useful(h.job, k)))];
  list.sort((a, b) => GEAR[b][5] - GEAR[a][5]).forEach((k) =>
    c.append(
      itemRow(k, 'In your stash', button('Wear', () => {
        LS.equip(G, h, k);
        shut();
        camp();
      }, 'btn go')),
    ),
  );
  G.shop.items.filter((k) => slotOf(k) === s && LS.worth(h, k)).forEach((k) => c.append(itemRow(k, `Mr. Rips sells it for ${LS.price(k)} gold`, buyBtn(k, h))));
  if (!c.querySelector('.item')) c.append(el('<div class="note">Nothing here yet. Chests and Mr. Rips have some.</div>'));
  closeRow(c);
}
function buyBtn(k, h) {
  const p = LS.price(k),
    b = button(G.gold >= p ? `Buy ${p}` : `${p} gold`, () => {
      if (!LS.buy(G, k, h)) return;
      if (h) h.lock[slotOf(k)] = 0;
      sfx('coin');
      shut();
      camp();
    }, 'btn go');
  b.disabled = G.gold < p;
  return b;
}
const RIPS = ['Everything must go! Mostly me.', 'No refunds. No questions. No, really, no questions.', 'I found this fairly. Fairly recently.', 'For you? Same price as everybody.', 'It fell off a floor. Not this one.'];
function shop(w) {
  w.append(el(`<div class="rips"><b>Mr. E. Rips</b><p>“${RIPS[(G.runs + G.top) % RIPS.length]}”</p></div>`));
  if (!G.shop.items.length) w.append(el('<div class="note">Sold out. He brings new things each time you reach a new floor.</div>'));
  G.shop.items.forEach((k) => {
    const b = LS.bestFor(G, k),
      row = itemRow(k, b ? `Best for ${name(b.h.job)}${b.w === 'up' ? `, better than the ${GEAR[b.h.gear[slotOf(k)]][0]}` : ''}` : 'Nobody needs this right now', buyBtn(k, b && b.h));
    if (b) row.classList.add('hot');
    w.append(row);
  });
  const sp = LS.spare(G);
  if (sp.length) {
    const v = sp.reduce((a, k) => a + LS.sellPrice(k), 0),
      d = el(`<div class="autobar"><span><b>${sp.length} spare item${sp.length > 1 ? 's' : ''}</b> nobody needs: ${esc(sp.map((k) => GEAR[k][0]).join(', '))}</span></div>`);
    d.append(
      button(`Sell for ${v}`, () => {
        sp.forEach((k) => LS.sell(G, k));
        sfx('coin');
        camp();
      }, 'btn go'),
    );
    w.append(d);
  }
}
function plan(w) {
  const seg = (t, k, list) => {
    const d = el(`<div class="block"><h3>${t}</h3><div class="seg"></div><p></p></div>`);
    list.forEach(([v, n, text]) => {
      d.querySelector('.seg').append(
        button(n, () => {
          G.orders[k] = v;
          camp();
        }, G.orders[k] === v ? 'on' : ''),
      );
      if (G.orders[k] === v) d.querySelector('p').textContent = text;
    });
    w.append(d);
  };
  seg('In a fight', 'fight', [['hold', 'Stay together', 'Everyone fights near the lantern. Safer.'], ['charge', 'Charge in', 'Everyone runs at the monsters. Good against things that shoot.']]);
  seg('On the way', 'mood', [['brave', 'Brave', 'The party walks right through and fights what it meets.'], ['careful', 'Careful', 'The party sneaks around sleeping monsters when it can.']]);
  const d = el('<div class="block"><h3>In Joma’s pocket</h3><p>One thing for each floor. You only pay if it gets used.</p><div class="pock"></div></div>');
  Object.entries(SUPPLY).forEach(([k, [n, p, t]]) => {
    const b = button(`<span><b>${n}</b> <i>${p} gold</i><em>${t}</em></span>`, () => {
      G.pocket = k;
      G.pocketLock = true;
      camp();
    }, G.pocket === k ? 'on' : '');
    b.prepend(ico(k === 'rope' ? 'boots' : k === 'flare' ? 'ember' : k));
    d.querySelector('.pock').append(b);
  });
  w.append(d);
}
function blessing() {
  const c = card('<h2>The lantern has a gift</h2><p>Pick one. It stays with you up to floor 10.</p><div class="bless"></div>');
  G.offer.forEach((k) => {
    const b = button(`<b>${BLESS[k][0]}</b><small>${BLESS[k][1]}</small>`, () => {
      LS.takeBless(G, k);
      sfx('gift');
      shut();
      camp();
    });
    b.prepend(skico(BICO[k]));
    c.querySelector('.bless').append(b);
  });
}

/* ---------- a climb ---------- */
const uc = { yaw: 0.6, pitch: 0.76, dist: 15.5 }; // where the player left the camera
let mapBig = false,
  shots = [],
  shot = null,
  doneBig = {},
  seenMix = {},
  fogCells = null;
function climb(f) {
  if (f) G.floor = f;
  LS.auto(G);
  save();
  B = LS.startRun(G, G.floor);
  phase = 'run';
  show('run');
  shut();
  document.body.className = 'run';
  fx = [];
  bubbles = [];
  vis = {};
  acc = evAt = endAt = 0;
  knownSig = -1;
  shots = [];
  shot = null;
  doneBig = {};
  seenMix = {};
  nextIdle = clock + 9;
  paused = lastBoss = mapBig = false;
  V.parts.length = 0;
  size();
  world = World.build(B.fl);
  if (glOk) V.setWorld(world);
  fogNow(true);
  const s = B.fl.start;
  Object.assign(V.cam, { x: s.x, z: s.y, gx: s.x, gz: s.y, y: 0.5 });
  // the floor opens from high up, then the camera comes down to the party
  intro = still2 ? 0 : 2.6;
  if (intro) Object.assign(V.cam, { yaw: uc.yaw + 0.9, pitch: 0.42, dist: 30 });
  Snd.music(FLOORS[B.f].boss ? 'boss' : 'climb', true);
  controls();
  partyStrip();
  hud();
  $('#cut').className = '';
  $('#map').className = '';
  banner(`Floor ${B.f}`, FLOORS[B.f].name, 3);
}
// closed tiles next to what they know are shown too, so trees and houses don't end in a wall of fog
function fogNow(now) {
  if (!glOk) return;
  const b = B,
    at = (x, y, a) => (x < 0 || y < 0 || x >= b.W || y >= b.H ? 0 : a[y * b.W + x]);
  V.setFog((x, y) => {
    const d = world.far[(y + V.PAD) * world.gw + x + V.PAD];
    if (d === 0 && b.tl(x, y) !== LS.T.WALL) return [at(x, y, b.known), at(x, y, b.vis)];
    let k = 0,
      v = 0;
    const R = min(3, d + 1);
    for (let j = -R; j <= R && !(k && v); j++)
      for (let i = -R; i <= R; i++) {
        if (at(x + i, y + j, b.known) && b.tl(x + i, y + j) !== LS.T.WALL) k = 1;
        if (at(x + i, y + j, b.vis)) v = 1;
      }
    return [k, v];
  }, now);
}
function props() {
  const b = B,
    l = [],
    kn = (p) => b.known[b.K(p.x, p.y)];
  b.chests.forEach((c) => (c.seen || kn(c)) && !(c.mimic && c.open) && l.push({ type: 'chest', x: c.x, y: c.y, open: c.open, rich: c.rich, empty: c.open }));
  if (b.key && !b.key.taken && kn(b.key)) l.push({ type: 'key', x: b.key.x, y: b.key.y });
  b.traps.forEach((p) => p.seen && l.push({ type: 'spike', x: p.x, y: p.y, open: p.fired }));
  return l;
}
function controls() {
  const c = $('#ctl');
  c.innerHTML = '';
  const add = (t, label, f, cls) => {
    const b = button(t, f, cls);
    b.setAttribute('aria-label', label);
    c.append(b);
  };
  add(paused ? '▶' : '❚❚', paused ? 'Play' : 'Pause', () => pause(!paused));
  add(speed + '×', 'Speed', () => {
    speed = speed === 1 ? 2 : speed === 2 ? 4 : 1;
    controls();
  });
  if (B && B.phase === 'clear' && !B.done) {
    const b = button('Go up now', () => {
      B.choose('up');
      controls();
    }, 'up');
    c.append(b);
  }
}
function pause(on) {
  paused = on;
  controls();
  if (!on) return shut();
  const c = card(`<h2>Paused</h2><p>Floor ${B.f}, ${esc(FLOORS[B.f].name)}</p><div class="acts col"></div>`),
    a = c.querySelector('.acts');
  a.append(
    button('Continue', () => pause(false), 'go'),
    button('Settings', () => {
      settings();
      $('#over .acts').lastChild.onclick = () => pause(true);
    }),
    button('Leave this floor<small>Back to camp. What you found here is lost</small>', () => toCamp()),
  );
}
let ctlPhase = '';
function hud() {
  if (!B) return;
  const L = B.left(),
    k = `<b>Floor ${B.f}</b> ${esc(FLOORS[B.f].name)}`;
  $('#hud').innerHTML = `<div class="ttl">${k}</div><div class="cnt"><span title="Monsters left"><i class="im"></i>${L.mons}<small> left</small></span><span title="Chests opened"><i class="ic"></i>${L.allChests - L.chests}<small>/${L.allChests}</small></span><span title="Explored"><i class="ix"></i>${L.seen}<small>%</small></span><span title="Gold"><i class="ig"></i>${B.gold}</span></div>`;
  const g = B.goal,
    say = { explore: 'Exploring', chest: 'Going to a chest', key: 'Getting the key', door: 'Opening the gate', stairs: 'Heading for the way up', hunt: 'Hunting' };
  const t = B.done || intro > 0 ? '' : B.mode === 'fight' ? '' : B.restT ? 'Catching their breath' : g ? say[g.k] || '' : '';
  $('#doing').textContent = t;
  $('#doing').style.opacity = t ? 1 : 0;
  if (B.phase !== ctlPhase) {
    ctlPhase = B.phase;
    controls();
  }
  partyBars();
}

/* ---------- the party strip: health, big move, and every skill with its cooldown ---------- */
const TIMED = { toll: 7, step: 4, ward: 6, flare: 8, shove: 5, revive: 1 };
function partyStrip() {
  const p = $('#party');
  p.innerHTML = '';
  B.u.filter((u) => !u.team).forEach((u) => {
    const h = G.heroes.find((q) => q.job === u.type),
      d = el(`<button data-id="${u.id}" aria-label="${u.name}"><div class="pic"><b></b></div><div class="hp"><i></i><u></u></div><div class="bg"><i></i></div><div class="cds"></div></button>`);
    d.querySelector('.pic').prepend(bust(h));
    d.querySelector('.pic b').textContent = u.name;
    h.on.forEach((k) => {
      const s = el(`<span data-k="${k}" class="${TIMED[k] ? '' : 'pas'}"><i></i></span>`);
      s.prepend(skico(k));
      d.querySelector('.cds').append(s);
    });
    d.onclick = () => {
      // tap a hero to look at them
      if (shot) return;
      follow = follow === u.id ? 0 : u.id;
    };
    p.append(d);
  });
}
let follow = 0;
function partyBars() {
  document.querySelectorAll('#party [data-id]').forEach((d) => {
    const u = B.u.find((q) => q.id === +d.dataset.id);
    if (!u) return;
    const f = u.out ? 0 : u.hp / u.max,
      hp = d.querySelector('.hp');
    hp.firstChild.style.width = f * 100 + '%';
    hp.className = 'hp ' + (f > 0.55 ? '' : f > 0.28 ? 'mid' : 'low');
    hp.lastChild.style.width = min(100, (u.shield / u.max) * 100) + '%';
    d.querySelector('.bg i').style.width = min(100, u.rage) + '%';
    d.classList.toggle('ready', u.rage >= 100 && !u.out);
    d.classList.toggle('out', u.out);
    d.classList.toggle('sel', follow === u.id);
    d.querySelectorAll('.cds span').forEach((s) => {
      const k = s.dataset.k,
        left = max(0, (u.cool[k] || 0) - B.t),
        full = (u.full && u.full[k]) || TIMED[k] || 1;
      s.firstElementChild.nextSibling.style.height = k === 'revive' && left ? '100%' : min(100, (left / full) * 100) + '%';
      s.classList.toggle('ok', !!TIMED[k] && !left);
    });
  });
}

/* ---------- the minimap ---------- */
function minimap() {
  const c = $('#map'),
    big = mapBig,
    px = big ? min(cw - 40, ch - 190, 560) : cw < 560 ? 104 : 148,
    d = min(devicePixelRatio || 1, 2);
  if (c.width !== round(px * d)) {
    c.width = c.height = round(px * d);
    c.style.width = c.style.height = px + 'px';
  }
  const g = c.getContext('2d'),
    b = B,
    L = b.bearer || b.u[0],
    sc = big ? (px * 0.95) / max(b.W, b.H) : px / 30,
    m = 0.5;
  g.setTransform(d, 0, 0, d, 0, 0);
  g.clearRect(0, 0, px, px);
  g.save();
  g.translate(px / 2, px / 2);
  // up on the map is always away from the camera
  g.rotate(big ? 0 : V.cam.yaw);
  g.scale(sc, sc);
  g.translate(-(big ? (b.W - 1) / 2 : L.px), -(big ? (b.H - 1) / 2 : L.py));
  const E = world.env,
    css = (v, k = 1) => `rgb(${v.map((q) => round(clamp(q * k, 0, 1) * 255)).join()})`,
    ground = World.W[b.f].ground[0],
    w = css(E.wb);
  for (let y = 0; y < b.H; y++)
    for (let x = 0; x < b.W; x++) {
      const k = b.K(x, y);
      if (!b.known[k] || b.tile[k] === LS.T.WALL) continue;
      g.globalAlpha = b.vis[k] ? 1 : 0.6;
      g.fillStyle = b.tile[k] === LS.T.WATER ? w : b.tile[k] === LS.T.DOOR ? '#8a4a2a' : ground;
      g.fillRect(x - m - 0.03, y - m - 0.03, 1.06, 1.06);
    }
  g.globalAlpha = 1;
  const dot = (x, y, r, col) => {
    g.beginPath();
    g.arc(x, y, r, 0, 7);
    g.fillStyle = col;
    g.fill();
    g.lineWidth = 1.2 / sc;
    g.strokeStyle = '#17122c';
    g.stroke();
  };
  const u1 = 1 / sc;
  b.chests.forEach((q) => {
    if (!q.seen || q.open) return;
    g.fillStyle = '#17122c';
    g.fillRect(q.x - 4 * u1, q.y - 4 * u1, 8 * u1, 8 * u1);
    g.fillStyle = '#ffd35c';
    g.fillRect(q.x - 2.8 * u1, q.y - 2.8 * u1, 5.6 * u1, 5.6 * u1);
  });
  if (b.key && b.key.seen && !b.key.taken) dot(b.key.x, b.key.y, 3.4 * u1, '#ffffff');
  if (b.stairsSeen || b.hintStairs) {
    const s = b.fl.stairs,
      r = (6.5 + sin(clock * 4) * 1) * u1;
    g.save();
    g.translate(s.x, s.y);
    g.rotate(big ? 0 : -V.cam.yaw);
    g.beginPath();
    g.moveTo(0, -r);
    g.lineTo(r * 0.85, r * 0.7);
    g.lineTo(-r * 0.85, r * 0.7);
    g.closePath();
    g.fillStyle = '#fff3a8';
    g.fill();
    g.lineWidth = 1.6 * u1;
    g.strokeStyle = '#17122c';
    g.stroke();
    g.restore();
  }
  b.u.forEach((u) => u.team && !u.gone && !u.hidden && (b.seen(u) || (u.spotted && b.phase === 'clear')) && dot(u.px, u.py, (MON[u.type].big ? 5 : 2.8) * u1, '#ef4b4b'));
  b.u.forEach((u) => !u.team && u !== L && dot(u.px, u.py, 2.3 * u1, u.out ? '#8d86a8' : '#7fd8ff'));
  dot(L.px, L.py, 3.6 * u1, '#ffffff');
  g.restore();
}
$('#map').addEventListener('click', () => {
  mapBig = !mapBig;
  $('#map').className = mapBig ? 'big' : '';
  minimap();
});

let bannerT = 0;
function banner(a, b, d = 2) {
  $('#banner').innerHTML = `<b>${esc(a)}</b>${esc(b || '')}`;
  $('#banner').className = 'on';
  bannerT = clock + d;
}

/* ---------- found the way up: go, or stay? ---------- */
function askUp() {
  // the music stops and waits too, so nobody misses that it is their turn
  Snd.music(null);
  sfx('ask');
  const L = B.ask,
    hs = B.u.filter((u) => !u.team),
    up = hs.filter((u) => !u.out),
    hp = round((up.reduce((a, u) => a + u.hp / u.max, 0) / up.length) * 100),
    b = B.bank,
    big = World.W[B.f];
  const c = card(
    `<h2>You found the way up!</h2><p>It’s ${esc(FLOORS[B.f].find)}. Floor ${B.f} is cleared, and what you have is safe: <b>${b.gold} gold${b.found.length ? ` and ${b.found.length} item${b.found.length > 1 ? 's' : ''}` : ''}</b>.</p>
    <div class="nums"><div><b>${L.mons}</b>monster${L.mons === 1 ? '' : 's'} left</div><div><b>${L.chests}</b>chest${L.chests === 1 ? '' : 's'} left</div><div><b>${L.seen}%</b>explored</div><div class="${hp < 45 ? 'bad' : ''}"><b>${hp}%</b>party health</div></div>
    <div class="acts two"></div>`,
    'low',
  );
  const a = c.querySelector('.acts');
  a.append(
    button('Go up<small>Keep everything. Get ready at camp</small>', () => pickUp('up'), 'go'),
    button('Stay and clear it<small>More loot and experience. If everyone sits down, you lose what you find from now on</small>', () => pickUp('clear'), 'risk'),
  );
}
function pickUp(k) {
  shut();
  if (k === 'clear') Snd.music(FLOORS[B.f].boss ? 'boss' : 'climb', true);
  B.choose(k);
  controls();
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
  if (phase === 'film') Film.resize();
});
// drag to turn, pinch or scroll to zoom
const pts = new Map();
let pinch = 0;
$('#gl').addEventListener('pointerdown', (e) => {
  wake();
  intro = min(intro, 0.3);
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
    if (pinch) uc.dist = clamp(uc.dist * (pinch / d), 8, 26);
    pinch = d;
    return;
  }
  uc.yaw -= (e.clientX - p.x) * 0.008;
  uc.pitch = clamp(uc.pitch + (e.clientY - p.y) * 0.004, 0.4, 1.25);
  p.x = e.clientX;
  p.y = e.clientY;
});
const lift = (e) => {
  pts.delete(e.pointerId);
  pinch = 0;
};
$('#gl').addEventListener('pointerup', lift);
$('#gl').addEventListener('pointercancel', lift);
$('#gl').addEventListener(
  'wheel',
  (e) => {
    e.preventDefault();
    uc.dist = clamp(uc.dist * (1 + Math.sign(e.deltaY) * 0.1), 8, 26);
  },
  { passive: false },
);
addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && over() && $('#over').classList.contains('soft')) shut();
  if (phase === 'run' && e.key === ' ' && B && !B.ask && !B.done && e.target.tagName !== 'BUTTON') {
    pause(!paused);
    e.preventDefault();
  }
});
// the game stops, and goes quiet, when nobody is looking
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    Snd.hush(true);
    if (phase === 'run' && B && !B.done && !B.ask && !paused) {
      pause(true);
      hiddenPause = true;
    }
  } else {
    Snd.hush(false);
    last = performance.now();
  }
});

/* ---------- close-ups: the camera flies in when somebody does their big move ---------- */
const FOE_SHOT = {
  lights: ['The Snuffer', 'Lights out', 'Stay near the lantern!'],
  call: ['The Snuffer', 'Moths, please'],
};
function wantShot(o) {
  if (opt.close === 'off') return cutIn(o, 1.5);
  if (shots.length < 2) shots.push(o);
}
function cutIn(o, d) {
  const c = $('#cut');
  c.innerHTML = '';
  c.className = o.foe ? 'foe' : '';
  const h = !o.foe && G.heroes.find((q) => q.job === o.type);
  c.append(h ? still(o.type, { scale: 3, dir: 7.7, anim: o.type === 'warden' || o.type === 'dancer' ? 'atk' : 'cast', t: 0.35, crop: [0.18, 0.12, 0.64, 0.64], swap: swapOf(h.gear) }) : still(artOf({ team: 1, type: o.type }), { scale: 3, dir: 7.7, anim: 'atk', t: 0.2 }));
  c.append(el(`<div><small>${esc(o.who)}</small><b>${esc(o.move)}</b></div>`));
  void c.offsetWidth;
  c.classList.add('on');
  c.off = clock + d;
}
function shotStep(real) {
  if (!shot && shots.length && !B.ask) {
    const o = shots.shift(),
      u = B.u.find((q) => q.id === o.id);
    if (!u || (u.gone && o.foe)) return;
    const quick = opt.close === 'short' || speed >= 4 || doneBig[o.type];
    doneBig[o.type] = 1;
    shot = { ...o, u, t: 0, a: quick ? 0.55 : 0.95, b: quick ? 0.85 : 1.25 };
    shot.yaw = clearView(u);
    cutIn(o, shot.a + 0.2);
    sfx(o.foe ? 'boss' : 'bigin');
  }
  if (!shot) return;
  shot.t += real;
  if (shot.t > shot.a + shot.b) shot = null;
}
// the best side to film somebody from: their face, nothing tall in the way, few people in front, and not too far to turn
function clearView(u) {
  const face = atan2(u.face[0], u.face[1]),
    turn = (a, b) => abs(((((a - b) % (2 * PI)) + 3 * PI) % (2 * PI)) - PI);
  let best = null,
    bs = 1e9;
  for (let i = -8; i <= 8; i++) {
    const y = uc.yaw + i * 0.24,
      dx = sin(y),
      dz = cos(y),
      f = turn(y, face);
    let s = abs(i) * 0.12 + abs(f - 0.6) * 0.5;
    for (let d = 1; d <= 6; d++)
      for (const q of [-0.8, 0, 0.8]) {
        const t = B.tl(round(u.px + dx * d + dz * q), round(u.py + dz * d - dx * q));
        if (t === LS.T.WALL) s += d < 4 ? 1.1 : 0.5;
      }
    B.u.forEach((o) => {
      if (o === u || o.gone) return;
      const a = (o.px - u.px) * dx + (o.py - u.py) * dz,
        c = abs((o.px - u.px) * dz - (o.py - u.py) * dx);
      if (a > 0.1 && a < 6 && c < 1.1) s += 0.7;
    });
    if (s < bs) (bs = s), (best = y);
  }
  return best;
}
// how fast time runs during a close-up: nearly still while the hero shows off, then almost normal for the hit
const slow = () => (!shot ? 1 : shot.t < shot.a ? 0.05 : shot.foe ? 0.5 : 0.8);
function cameraGoals(real) {
  const c = V.cam,
    b = B,
    bb = b.bearer || b.u[0];
  c.k = 1;
  c.gh = 0.35;
  c.cut = 0.34;
  c.gap = 2;
  if (shot) {
    const v = vis[shot.u.id] || {},
      two = shot.t >= shot.a,
      at = shot.at || shot;
    const dash = shot.type === 'dancer' && two;
    c.gx = two && !dash ? shot.u.px * 0.35 + at.x * 0.65 : v.x ?? shot.u.px;
    c.gz = two && !dash ? shot.u.py * 0.35 + at.y * 0.65 : v.y ?? shot.u.py;
    c.gy = two ? shot.yaw + 0.25 : shot.yaw;
    c.gp = two ? 0.55 : 0.24;
    c.gd = two ? (dash ? 9 : 12.5) : shot.foe ? 9.5 : 6;
    c.gh = two ? 0 : shot.foe ? 0.7 : 0.25;
    c.k = two ? 1.25 : 1.5;
    c.cut = two ? 0.42 : 0.6;
    c.gap = 0.7;
    return;
  }
  const u = follow && b.u.find((q) => q.id === follow),
    // between fights the camera looks a little ahead. In a fight it finds the middle of it
    hs = b.heroes(),
    f = b.mode === 'fight' ? b.foesAll().filter((m) => m.awake && b.seen(m) && LS.hyp(m, bb) < 9) : [];
  let x = 0,
    y = 0,
    n = 0;
  (u ? [u] : [...hs, ...hs.filter((h) => h === bb), ...f]).forEach((q) => ((x += q.px), (y += q.py), n++));
  if (n) (c.gx = x / n + (f.length || u ? 0 : b.head[0] * 1)), (c.gz = y / n + (f.length || u ? 0 : b.head[1] * 1));
  c.gy = uc.yaw;
  c.gp = uc.pitch;
  c.gd = uc.dist;
  c.k = intro > 0 ? 0.3 : 0.75;
}

/* ---------- turning what happens into things you see and hear ---------- */
const P3 = (x, y, up = 0) => [x, V.groundY(x, y) + up, y];
const add = (o) => fx.push(o);
function say(u, s, d = 2.8) {
  if (!s || !u) return;
  bubbles = bubbles.filter((b) => b.id !== u.id);
  if (bubbles.length >= 2) bubbles.shift();
  bubbles.push({ id: u.id, s, t: clock, d });
}
const num = (e, s, c, o = {}) => add({ k: 'num', x: e.x + (Math.random() - 0.5) * 0.9, y: e.y + (Math.random() - 0.5) * 0.7, s: String(s), c, t: B.t, d: 0.9, ...o });
const glow = (x, y, r, c, i, d) => add({ k: 'light', x, y, r, c, i, t: B.t, d });
const dust = (x, y, n = 12, r = 0.3) => V.burst(n, ...P3(x, y, 0.08), { c: [[0.85, 0.78, 0.66], [0.72, 0.64, 0.54]], v: 1.6, up: 0.9, g: 1.4, s: 0.11, l: 0.7, r });
function events() {
  const b = B,
    by = (id) => b.u.find((u) => u.id === id);
  for (; evAt < b.ev.length; evAt++) {
    const e = b.ev[evAt],
      u = e.id ? by(e.id) : e.a ? by(e.a) : null;
    switch (e.k) {
      case 'say': {
        const s = Words.line(e.why, e.job, b.f);
        if (s && (e.why !== 'explore' || Math.random() < 0.3)) say(u, s, e.why === 'explore' ? 2.2 : 3);
        break;
      }
      case 'swing':
        if (u) (u.act = b.t), (u.actD = 0.4), (u.cast = 0);
        sfx('swing');
        break;
      case 'shot': {
        const t = by(e.to);
        if (u) {
          (u.act = b.t), (u.actD = 0.45), (u.cast = e.c !== 'arrow');
          add({ k: 'shot', a: P3(u.px, u.py, 0.75), to: t, b: P3(e.x, e.y, 0.5), c: e.ice ? 'ice' : e.c, t: b.t, d: e.c === 'arrow' ? 0.4 : 0.5, arc: e.c === 'arrow' ? 0.4 : 0.6 });
        }
        sfx(e.c === 'arrow' ? 'arrow' : e.c === 'fire' ? 'fire' : e.c === 'spit' ? 'spit' : 'heal');
        break;
      }
      case 'cast':
        if (u) (u.act = b.t), (u.actD = 0.5), (u.cast = 1);
        break;
      case 'dmg': {
        if (u) u.hurtT = b.t;
        const big = e.src === 'big' || e.src === 'mix';
        num(e, e.v, e.team ? (e.tag === 'Back' || big ? '#ffd35c' : e.tag === 'Armor' ? '#b9b2cc' : '#fff') : '#ff9d8f', { z: big ? 20 : e.tag === 'Back' || e.tag === 'Weak' ? 16 : 0 });
        sfx(e.tag === 'Armor' ? 'clang' : 'hit');
        break;
      }
      case 'miss':
        num(e, 'Miss', '#cfe3ff');
        break;
      case 'mix':
        num(e, e.name, { 'Frozen!': '#aee9ff', 'Shatter!': '#e6fbff', 'Melted!': '#ffb46a', 'Steam!': '#ffffff', 'Dazzled!': '#fff3a0' }[e.name], { z: e.first ? 22 : 15, d: 1.3, up: 0.5 });
        if (e.name === 'Shatter!') V.burst(16, ...P3(e.x, e.y, 0.5), { c: [[0.75, 0.95, 1], [1, 1, 1]], add: 1, v: 2.4, up: 2, g: 6, s: 0.09, l: 0.6 });
        if (e.name === 'Steam!') V.burst(10, ...P3(e.x, e.y, 0.3), { c: [0.9, 0.93, 1], v: 0.6, up: 1, g: -0.3, s: 0.2, l: 1, r: 0.5 });
        sfx(e.name === 'Shatter!' ? 'shatter' : e.name === 'Frozen!' ? 'freeze' : 'poof');
        if (e.first && Math.random() < 0.8) {
          const w = Words.mix(e.name);
          if (w) say(b.u.find((q) => q.type === w[0] && !q.out), w[1], 2.6);
        }
        break;
      case 'heal':
        num(e, '+' + e.v, '#9cf28a');
        V.burst(e.big ? 16 : 6, ...P3(e.x, e.y, 0.2), { c: [[0.6, 1, 0.6], [1, 1, 0.7]], add: 1, v: 0.35, up: 1.4, g: 0, s: 0.07, l: 0.8 });
        sfx('heal');
        break;
      case 'ward':
        add({ k: 'ring', x: e.x, y: e.y, r: 0.8, c: [0.7, 0.95, 1, 1], t: b.t, d: 0.5 });
        break;
      case 'ready':
        if (u) V.burst(10, ...P3(u.px, u.py, 0.2), { c: [1, 0.85, 0.35], add: 1, v: 0.3, up: 1.6, g: 0, s: 0.07, l: 0.7, r: 0.4 });
        break;
      case 'gone':
        V.burst(MON[e.type].big ? 60 : 16, ...P3(e.x, e.y, 0.4), { c: [[0.55, 0.5, 0.65], [0.85, 0.82, 0.95]], v: MON[e.type].big ? 2.6 : 1.1, up: 1.4, g: 1, s: 0.12, l: 0.8 });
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
        V.burst(e.rich ? 30 : 14, ...P3(e.x, e.y, 0.35), { c: [[1, 0.85, 0.35], [1, 1, 0.7]], add: 1, v: 0.7, up: 2.2, g: 2, s: 0.08, l: 0.9 });
        num(e, '+' + e.gold + ' gold', '#ffd35c', { d: 1.4 });
        if (e.item) num(e, e.item.gear ? GEAR[e.item.gear][0] : e.item.gem + ' gold gem', '#bff0ff', { d: 2, up: 0.5 });
        glow(e.x, e.y, 2.6, [1.3, 1, 0.5], 1, 0.9);
        sfx('coin');
        break;
      case 'mimic':
        sfx('boss');
        dust(e.x, e.y);
        break;
      case 'key':
        num(e, 'Got the key!', '#ffd35c', { d: 1.6, z: 18 });
        sfx('gift');
        break;
      case 'door':
        dust(e.x, e.y, 40, 2.5);
        banner('The gate is open', '', 1.6);
        sfx('gate');
        break;
      case 'trap':
        if (e.seen) break;
        sfx('clang');
        V.burst(10, ...P3(e.x, e.y, 0.1), { c: [0.85, 0.88, 0.95], v: 1, up: 1.5, s: 0.07, l: 0.4 });
        if (e.dud) num(e, 'Lucky!', '#ffd35c');
        break;
      case 'ring':
        [0, 0.12].forEach((q) => add({ k: 'ring', x: e.x, y: e.y, r: e.r, t: b.t + q, d: 0.6 }));
        sfx('ring');
        break;
      case 'big':
        if (u) {
          u.act = b.t;
          u.actD = 1.1;
          u.cast = e.type === 'warden' || e.type === 'dancer' ? 0 : 1;
          bigFx(e, u);
          wantShot({ id: u.id, type: e.type, who: name(e.type), move: BIG[e.type][0] + '!', x: e.x, y: e.y, at: e.at });
        }
        break;
      case 'slam':
        for (let i = 0; i < 3; i++) add({ k: 'ring', x: e.x, y: e.y, r: e.r + i * 0.7, c: [1, 0.9, 0.6, 1], t: b.t + i * 0.09, d: 0.55 });
        dust(e.x, e.y, 60, 1.6);
        V.burst(36, ...P3(e.x, e.y, 0.1), { c: [[0.6, 0.52, 0.46], [0.75, 0.68, 0.6]], v: 3.2, up: 3.4, g: 9, s: 0.14, l: 0.8, r: 2 });
        glow(e.x, e.y, 5, [1.4, 1.1, 0.6], 1.3, 0.5);
        sfx('slam');
        break;
      case 'rain':
        V.burst(9, ...P3(e.x, e.y, 0.3), { c: [[0.7, 0.93, 1], [1, 1, 1]], add: 1, v: 1.5, up: 1.6, g: 3, s: 0.08, l: 0.5 });
        glow(e.x, e.y, 1.8, [0.6, 0.9, 1.3], 1, 0.35);
        sfx('arrow');
        break;
      case 'bonk':
        V.burst(12, ...P3(e.x, e.y, 0.7), { c: [[1, 0.95, 0.5], [0.6, 0.85, 1]], add: 1, v: 2, up: 1.6, g: 3, s: 0.1, l: 0.4 });
        num(e, ['Mine!', 'Bonk!', 'Mine!', 'Boop!'][floor(Math.random() * 4)], '#fff3a0', { z: 20, up: 0.6 });
        sfx('bonk');
        break;
      case 'gong':
        for (let i = 0; i < 4; i++) add({ k: 'ring', x: e.x, y: e.y, r: e.r + i * 0.6, c: [1, 0.86, 0.4, 1], t: b.t + i * 0.13, d: 0.7 });
        glow(e.x, e.y, 6, [1.4, 1.1, 0.5], 1.2, 0.8);
        dust(e.x, e.y, 30, 2);
        sfx('gong');
        break;
      case 'boom':
        V.burst(16, ...P3(e.x, e.y, 0.4), { c: [[1, 0.6, 0.2], [1, 0.85, 0.4]], add: 1, v: 1.6, up: 1.4, g: 1, s: 0.1, l: 0.5 });
        glow(e.x, e.y, 2.4, [1.5, 0.7, 0.25], 1.2, 0.5);
        sfx('boom');
        break;
      case 'sun':
        V.burst(90, ...P3(e.x, e.y, 0.5), { c: [[1, 0.9, 0.5], [1, 0.6, 0.2], [1, 1, 0.85]], add: 1, v: 4.2, up: 2.6, g: 1.5, s: 0.14, l: 0.9 });
        for (let i = 0; i < 3; i++) add({ k: 'ring', x: e.x, y: e.y, r: 2.6 + i, c: [1, 0.7, 0.25, 1], t: b.t + i * 0.08, d: 0.6 });
        glow(e.x, e.y, 7, [1.7, 1, 0.4], 1.6, 1);
        sfx('boom');
        sfx('slam');
        break;
      case 'flare':
        glow(e.x, e.y, 4, [1.3, 1.1, 0.7], 0.8, 0.6);
        sfx('fire');
        break;
      case 'step':
        V.burst(10, ...P3(e.x0, e.y0, 0.4), { c: [0.6, 0.85, 1], add: 1, v: 0.5, up: 0.8, g: 0, s: 0.08, l: 0.4 });
        break;
      case 'splash':
        V.burst(18, ...P3(e.x, e.y, 0.15), { c: [[0.45, 0.75, 1], [0.8, 0.95, 1]], v: 1.7, up: 2, g: 7, s: 0.09, l: 0.55 });
        sfx('splash');
        break;
      case 'wake':
        if (u) num({ x: u.px, y: u.py }, '!', '#ffde59', { z: 22, d: 0.7, up: 0.4 });
        if (u && (u.type === 'keeper' || u.type === 'queen') && !u.shown) {
          u.shown = 1;
          wantShot({ id: u.id, type: u.type, foe: 1, who: u.type === 'keeper' ? 'He puts out lights' : 'She keeps hatching', move: u.name, x: u.px, y: u.py });
        }
        break;
      case 'surface':
        V.burst(16, ...P3(e.x, e.y, 0.05), { c: [[0.5, 0.36, 0.26], [0.62, 0.46, 0.32]], v: 1, up: 2.4, s: 0.1, l: 0.6 });
        sfx('dig');
        break;
      case 'wind':
        add({ k: 'warn', u, t: b.t, d: e.d });
        break;
      case 'smash':
        dust(e.x, e.y, 22, 0.6);
        add({ k: 'ring', x: e.x, y: e.y, r: 1.4, c: [1, 0.8, 0.6, 1], t: b.t, d: 0.4 });
        sfx('slam');
        break;
      case 'hatch':
        sfx('spit');
        break;
      case 'snuff':
        sfx('snuff');
        num(e, 'Pinch', '#b7a6ff', { z: 20, d: 1.2 });
        break;
      case 'lights':
      case 'call':
        sfx('snuff');
        if (e.k === 'lights' || !doneBig.keeper2) {
          if (e.k === 'call') doneBig.keeper2 = 1;
          wantShot({ id: e.id, type: 'keeper', foe: 1, who: FOE_SHOT[e.k][0], move: FOE_SHOT[e.k][1], x: e.x, y: e.y });
        }
        if (e.k === 'lights') banner('Lights out', 'Stay near the lantern', 2);
        break;
      case 'hook': {
        const t = by(e.to);
        if (t) add({ k: 'hook', a: u, to: t, t: b.t, d: 1 });
        sfx('swing');
        break;
      }
      case 'unseal':
        banner('The door is free', '', 2);
        break;
      case 'full':
        banner('The whole floor is clear!', 'Back to the way up', 2.4);
        sfx('gift');
        break;
      case 'spot':
        if (e.what === 'stairs') {
          banner('There’s the way up!', 'It’s ' + FLOORS[b.f].find, 2);
          sfx('gift');
        }
        break;
      case 'story': {
        const s = Words.story(b.f);
        s.forEach(([job, t], i) => setTimeout(() => B === b && !b.done && say(b.u.find((q) => q.type === job && !q.out), t, 3.2), i * 2600));
        nextIdle = clock + 9 + s.length * 2.6;
        break;
      }
      case 'end':
        endAt = clock + (e.how === 'won' ? 1.9 : 2.2);
        shots = [];
        Snd.music(e.how === 'won' ? 'cleared' : 'worn', true);
        break;
    }
  }
}
// what each big move looks like while it is happening
function bigFx(e, u) {
  const T = B.t,
    x = e.at.x,
    y = e.at.y;
  if (e.type === 'warden') add({ k: 'thing', m: 'bigShield', t: T, d: 1.25, f: (p) => [u.px, 5.5 * (1 - clamp(p / 0.44, 0, 1) ** 2) + 0.05, u.py + 0.1, V.cam.yaw * 0.6, p > 0.8 ? (1 - p) * 5 : 1, 0] });
  if (e.type === 'archer') {
    const f = e.hits;
    for (let i = 0; i < 26; i++) {
      const h = i < f.length ? f[i] : { x: x + (Math.random() - 0.5) * 6, y: y + (Math.random() - 0.5) * 6 },
        w = 0.35 + (i < f.length ? i * 0.07 : Math.random() * 0.8);
      add({ k: 'thing', m: 'bigArrow', t: T + w, d: 0.95, f: (p) => [h.x, max(0.05, 8 * (1 - p / 0.42)), h.y, i, p > 0.85 ? (1 - p) * 6.6 : 1, 0.12] });
    }
  }
  if (e.type === 'lamp') {
    add({ k: 'thing', m: 'bigSun', t: T, d: 0.86, f: (p) => [x, 1 + 4.4 * (1 - p * p), y, p * 5, 0.4 + p * 1.1, 0] });
    glow(x, y, 6, [1.6, 1, 0.45], -1.2, 0.86);
  }
  if (e.type === 'mender') {
    e.hits.forEach((h, i) => add({ k: 'beam', id: h.id, t: T + 0.25 + i * 0.07, d: 1.4 }));
    for (let i = 0; i < 3; i++) add({ k: 'ring', x, y, r: 4.5, c: [1, 0.97, 0.7, 0.9], t: T + 0.5 + i * 0.16, d: 0.9 });
    glow(x, y, 8, [1.3, 1.2, 0.8], -1.2, 1.5);
  }
  if (e.type === 'dancer') u.dash = { p: e.hits.map((h) => ({ x: h.x, y: h.y })), t: T + 0.2, d: 0.16 * (e.hits.length - 1) };
  if (e.type === 'bell') add({ k: 'thing', m: 'bigBell', t: T, d: 1.7, f: (p) => [u.px, 1.9 + 5 * (1 - clamp(p / 0.3, 0, 1)) ** 2, u.py, 0.4, p > 0.88 ? (1 - p) * 8 : 1, p > 0.3 ? sin((p - 0.3) * 16) * 0.45 * (1 - p) : 0] });
}
// the others chat a little on the way
function chatter() {
  if (!B || B.mode !== 'walk' || B.done || clock < nextIdle || bubbles.length) return;
  const l = Words.idle(B.f, B.heroes().map((u) => u.type));
  nextIdle = clock + 8 + Math.random() * 7;
  if (!l) return;
  l.forEach(([job, t], i) => setTimeout(() => B && !B.done && B.mode === 'walk' && say(B.u.find((q) => q.type === job && !q.out), t, 3), i * 2100));
}

/* ---------- drawing a climb ---------- */
function unitView(u, T, dt, q) {
  const b = B,
    hero = !u.team,
    v = vis[u.id] || (vis[u.id] = { yaw: atan2(u.face[0], u.face[1]), a: 0, w: 0 });
  // monsters are only drawn when the party can see them
  const want = hero ? 1 : u.gone ? (T - u.goneT < 0.6 ? 1 : 0) : b.seen(u) || (u.born && T - u.born < 0.4) ? 1 : 0;
  v.a += (want - v.a) * min(1, dt * 6 + (hero ? 1 : 0));
  let x = u.ox + (u.px - u.ox) * q,
    y = u.oy + (u.py - u.oy) * q;
  // the star of a close-up turns to the camera first
  const star0 = shot && shot.u === u && shot.t < shot.a * 0.85 && !u.dash,
    face = star0 ? shot.yaw + 0.4 : atan2(u.face[0], u.face[1]);
  let dy = (face - v.yaw) % (PI * 2);
  if (dy > PI) dy -= PI * 2;
  if (dy < -PI) dy += PI * 2;
  v.yaw += dy * (1 - Math.exp(-(star0 ? 0.017 : dt) * 11));
  v.x = x;
  v.y = y;
  if (v.a < 0.02 || (u.under && !hero)) return null;
  const sp = hypot(u.vx, u.vy);
  let lift = 0,
    anim = 'idle',
    t = (clock * 0.48 + u.id * 0.37) % 1,
    flash = 0,
    a = v.a;
  // legs move as fast as the ground does
  if (sp > 0.35 && !u.jump) {
    v.w = (v.w + sp * dt * 0.62) % 1;
    anim = 'walk';
    t = v.w;
  }
  if (u.act !== undefined && T - u.act < u.actD) {
    anim = u.cast && hero ? 'cast' : 'atk';
    t = (T - u.act) / u.actD;
    if (!u.cast && u.range === 1) {
      const p = sin(clamp((t - 0.2) / 0.5, 0, 1) * PI) * 0.18;
      x += u.face[0] * p;
      y += u.face[1] * p;
    }
  } else if (u.wind) {
    anim = 'atk';
    t = 0.2;
  } else if (u.hurtT !== undefined && T - u.hurtT < 0.2 && anim === 'idle') {
    anim = 'hurt';
    t = (T - u.hurtT) / 0.2;
  }
  if (u.hurtT !== undefined && T - u.hurtT < 0.1) flash = 0.6;
  if ((u.stun > T || u.ice > T) && !u.out) {
    anim = 'hurt';
    t = 0.6;
  }
  if (u.jump) lift += sin(clamp((T - u.jump.t) / u.jump.d, 0, 1) * PI) * 0.4;
  if (u.type === 'moth') lift += 0.45 + sin(clock * 3 + u.id) * 0.08;
  if (u.type === 'mender') lift += 0.05 + sin(clock * 2 + 1) * 0.03;
  if (hero && u.out) {
    // tired: sits down while the fight goes on, then shuffles along at the back
    if (anim === 'walk') a *= 0.75;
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
  if (u.dash && T >= u.dash.t && T < u.dash.t + u.dash.d) {
    const n = u.dash.p.length - 1,
      k = clamp((T - u.dash.t) / u.dash.d, 0, 0.999) * n,
      i = floor(k),
      f = min(1, (k - i) * 1.6),
      A = u.dash.p[i],
      Z = u.dash.p[i + 1];
    x = A.x + (Z.x - A.x) * f;
    y = A.y + (Z.y - A.y) * f;
    lift = sin(f * PI) * 0.9;
    v.yaw = atan2(Z.x - A.x, Z.y - A.y);
    anim = 'atk';
    t = 0.2 + (k - i) * 0.5;
    v.x = x;
    v.y = y;
    V.puff({ x, y: V.groundY(x, y) + 0.4 + lift, z: y, c: [1, 0.95, 0.6], add: 1, s: 0.16, l: 0.35 });
  }
  if (b.done === 'won' && hero && !u.out) {
    anim = 'win';
    t = (clock * 1.5 + u.id * 0.3) % 1;
  }
  if (u.ice > T) (flash = 0.55), (u.tint = [0.7, 0.93, 1]);
  else if (u.dazz > T) (flash = max(flash, 0.25)), (u.tint = [1, 1, 0.7]);
  else u.tint = null;
  if (u.wet > T && Math.random() < dt * 3) V.puff({ x: x + (Math.random() - 0.5) * 0.4, y: V.groundY(x, y) + 0.7, z: y, vy: -0.2, g: 3, c: [0.5, 0.8, 1], s: 0.05, l: 0.4 });
  if (u.burn > T && Math.random() < dt * 12) V.puff({ x: x + (Math.random() - 0.5) * 0.4, y: V.groundY(x, y) + 0.3 + Math.random() * 0.4, z: y, vy: 1, c: [1, 0.55, 0.2], add: 1, s: 0.09, l: 0.4 });
  const art = artOf(u),
    sw = hero ? swapOf((G.heroes.find((h) => h.job === u.type) || {}).gear) : undefined,
    // during a close-up everybody else falls into shadow
    star = !shot || shot.t > shot.a || shot.u === u;
  // nobody stands in front of the star
  if (!star) {
    const dx = sin(V.cam.yaw),
      dz = cos(V.cam.yaw),
      p = (x - shot.u.px) * dx + (y - shot.u.py) * dz,
      c = abs((x - shot.u.px) * dz - (y - shot.u.py) * dx);
    if (p > 0 && c < 1.3) a *= 0.12;
  }
  return { type: art, x, y, Y: V.groundY(x, y), lift, yaw: v.yaw, anim, t, a, flash, flashC: u.tint || (u.team ? [1, 0.95, 0.85] : [1, 0.5, 0.45]), scale: u.type === 'keeper' ? 1.45 : u.type === 'queen' ? 1.25 : u.type === 'brute' ? 1.15 : u.egg ? 0.8 : 1, pal: V.pal(hero ? 'h' + u.type : 'm' + u.type, art, sw), fly: u.type === 'moth', dim: star ? 1 : 0.4 };
}
const WARM = [1.35, 0.92, 0.5];
function lights() {
  const f = 1 + sin(clock * 9) * 0.025 + sin(clock * 23) * 0.02,
    // the lantern matters at night, and is only a small glow by day
    n = 0.12 + world.env.night * 1.0,
    l = [],
    cam = V.cam;
  (B.L || []).forEach((q) => {
    const v = q.lantern && B.bearer ? vis[B.bearer.id] : null;
    if (q.pin && world.env.night < 0.5) return;
    l.push({ x: v ? v.x : q.x, y: v ? v.y : q.y, r: q.lantern ? q.r + 0.6 : q.r, i: f * n * (q.lantern ? 1.1 : q.pin ? 0.35 : 0.9), c: WARM, h: 1.25 });
  });
  if (shot) l.push({ x: vis[shot.u.id]?.x ?? shot.u.px, y: vis[shot.u.id]?.y ?? shot.u.py, r: 2.6, i: 0.8, c: shot.foe ? [1.3, 0.4, 0.5] : [1.2, 1, 0.7], h: 1.2 });
  if (B.stairsSeen) l.push({ x: B.fl.stairs.x, y: B.fl.stairs.y, r: 2.2, i: 0.6, c: [1.2, 0.95, 0.6], h: 1.4 });
  fx.forEach((q) => {
    if (q.k !== 'light' || B.t < q.t) return;
    const p = (B.t - q.t) / q.d;
    if (p < 1) l.push({ x: q.x, y: q.y, r: q.r, i: q.i > 0 ? q.i * (1 - p) : -q.i * p, c: q.c, h: 1 });
  });
  world.glow
    .map((g) => [hypot(g.x - cam.x, g.y - cam.z), g])
    .filter((q) => q[0] < 13 && B.known[B.K(clamp(round(q[1].x), 0, B.W - 1), clamp(round(q[1].y), 0, B.H - 1))])
    .sort((a, b) => a[0] - b[0])
    .forEach(([, g]) => l.length < 20 && l.push({ ...g, i: g.lamp && B.dim > 0 ? 0.15 : 0.8 }));
  return l.slice(0, 20);
}
function fxDraw(T) {
  const quads = [],
    extra = [];
  fx = fx.filter((f) => T < f.t + f.d);
  for (const f of fx) {
    const p = (T - f.t) / f.d;
    if (p < 0) continue;
    if (f.k === 'thing') {
      const [x, y, z, yaw, s, r] = f.f(p);
      extra.push([f.m, x, V.groundY(x, z) + y, z, yaw, s, r]);
    }
    if (f.k === 'shot') {
      if (f.to && !f.to.gone) f.b = P3(f.to.px, f.to.py, 0.5);
      const q = [0, 1, 2].map((i) => f.a[i] + (f.b[i] - f.a[i]) * p);
      q[1] += sin(p * PI) * f.arc;
      const C2 = { arrow: [1, 0.95, 0.8], ice: [0.6, 0.9, 1], fire: [1, 0.66, 0.25], spit: [0.78, 0.95, 0.4], spark: [1, 0.96, 0.6] }[f.c] || [1, 1, 1];
      if (f.c === 'arrow' || f.c === 'ice') {
        const D = [0, 1, 2].map((i) => f.b[i] - f.a[i]),
          L = hypot(...D) || 1;
        for (let i = 0; i < 7; i++) V.puff({ x: q[0] - (D[0] / L) * i * 0.06, y: q[1] - (D[1] / L) * i * 0.06, z: q[2] - (D[2] / L) * i * 0.06, c: f.c === 'ice' ? C2 : i > 4 ? [1, 1, 1] : [0.72, 0.52, 0.34], add: f.c === 'ice' ? 1 : 0, s: 0.06, l: 0.02 });
      } else {
        quads.push({ k: 0, p: q, r: f.c === 'fire' ? 0.65 : 0.42, c: [...C2, 1], t: 0, g: 9 });
        V.puff({ x: q[0], y: q[1], z: q[2], vy: 0.3, c: C2, add: 1, s: 0.1, l: 0.35 });
      }
    }
    if (f.k === 'ring') quads.push({ k: 1, p: P3(f.x, f.y, 0.08), r: 0.5 + f.r * p, c: f.c || [1, 0.9, 0.5, 1], t: p, flat: 1, g: 40 });
    if (f.k === 'warn' && f.u && !f.u.gone && f.u.wind) quads.push({ k: 0, p: P3(f.u.px + f.u.face[0], f.u.py + f.u.face[1], 0.07), r: 0.8 + p * 1.1, c: [1, 0.25, 0.15, 0.5 + p * 0.5], t: 0, flat: 1, g: 20 });
    if (f.k === 'hook') {
      const q = p < 0.7 ? p / 0.7 : 1,
        a = P3(f.a.px, f.a.py, 1.3),
        z = P3(f.to.px, f.to.py, 0.6);
      for (let i = 0; i < 14; i++) V.puff({ x: a[0] + ((z[0] - a[0]) * i * q) / 13, y: a[1] + ((z[1] - a[1]) * i * q) / 13, z: a[2] + ((z[2] - a[2]) * i * q) / 13, c: i > 11 ? [1, 0.85, 0.4] : [0.75, 0.7, 0.9], s: 0.09, l: 0.02 });
    }
    if (f.k === 'beam') {
      const u = B.u.find((q) => q.id === f.id);
      if (!u) continue;
      const k = sin(p * PI);
      quads.push({ k: 3, p: P3(u.px, u.py, 2.4), r: 0.75, h: 2.5, up: 1, c: [1, 0.96, 0.65, k * 0.9], t: 0, g: 40 });
      quads.push({ k: 0, p: P3(u.px, u.py, 0.06), r: 1.1, c: [1, 0.95, 0.6, k], flat: 1, g: 16 });
      if (Math.random() < 0.5) V.puff({ x: u.px + (Math.random() - 0.5) * 0.8, y: V.groundY(u.px, u.py) + Math.random(), z: u.py + (Math.random() - 0.5) * 0.4, vy: 1.6, c: [1, 0.98, 0.7], add: 1, s: 0.07, l: 0.7 });
    }
  }
  // the way up glows once it has been seen
  if (B.stairsSeen) quads.push({ k: 3, p: P3(B.fl.stairs.x, B.fl.stairs.y, 3), r: 0.9, h: 3.4, up: 1, c: [1, 0.9, 0.55, 0.34 + sin(clock * 2) * 0.08], t: 0, g: 40 });
  if (B.key && B.key.seen && !B.key.taken) quads.push({ k: 0, p: P3(B.key.x, B.key.y, 0.6), r: 0.9, c: [1, 0.85, 0.4, 0.5], t: 0, g: 12 });
  // monsters burrowing make a moving lump
  B.u.forEach((u) => u.under && !u.gone && B.vis[B.K(u.x, u.y)] && V.puff({ x: u.px + (Math.random() - 0.5) * 0.5, y: V.groundY(u.px, u.py) + 0.05, z: u.py + (Math.random() - 0.5) * 0.5, vy: 0.9, g: 4, c: [0.55, 0.42, 0.3], s: 0.13, l: 0.4 }));
  return { quads, extra };
}
// small things in the air: pollen, fireflies, petals
function air(dt) {
  const d = World.W[B.f].dust,
    c = V.cam;
  if (!d || Math.random() > dt * 9) return;
  const a = Math.random() * 6.28,
    r = Math.random() * 9;
  V.puff({ x: c.x + cos(a) * r, y: c.y + 0.4 + Math.random() * 2.6, z: c.z + sin(a) * r, vx: 0.25 * (world.env.wind || 1), vy: 0.12, vz: 0.1, c: d, add: world.env.night > 0.4 ? 1 : 0.4, a: 0.8, s: 0.05, l: 3.4, in: 1 });
}
function overlay(T) {
  const hx = $('#hi').getContext('2d');
  hx.clearRect(0, 0, cw, ch);
  if (!B) return;
  if (shot) {
    // dark bars top and bottom, and speed lines behind the hero
    if (shot.t < shot.a) {
      const n = 26,
        X = cw / 2,
        Y = ch * 0.5,
        R = hypot(cw, ch) * 0.62;
      hx.fillStyle = shot.foe ? 'rgba(255,90,100,.28)' : 'rgba(255,240,190,.26)';
      for (let i = 0; i < n; i++) {
        const a = (i / n) * 6.283 + ((i * 7) % 5) * 0.05,
          k = floor(clock * 14 + i * 3) % 3,
          r0 = R * (0.6 + k * 0.08),
          w = 0.012 + ((i * 13) % 7) * 0.003;
        hx.beginPath();
        hx.moveTo(X + cos(a) * r0, Y + sin(a) * r0);
        hx.lineTo(X + cos(a - w) * R * 1.1, Y + sin(a - w) * R * 1.1);
        hx.lineTo(X + cos(a + w) * R * 1.1, Y + sin(a + w) * R * 1.1);
        hx.fill();
      }
    }
  }
  // health bars over anyone who is hurt
  if (!shot || shot.t > shot.a)
    B.u.forEach((u) => {
      const v = vis[u.id];
      if (!v || v.a < 0.5 || u.gone || u.out || u.hidden || u.under || (u.hp >= u.max && !u.shield)) return;
      const big = u.team && MON[u.type].big,
        q = V.project(v.x, V.groundY(v.x, v.y) + (big ? 2.4 : u.type === 'brute' ? 1.75 : u.type === 'dancer' ? 1.05 : 1.45), v.y),
        w = big ? 74 : 26;
      hx.fillStyle = '#17122c';
      hx.fillRect(q.x - w / 2 - 1.5, q.y - 1.5, w + 3, big ? 9 : 6);
      hx.fillStyle = u.team ? '#ef5350' : '#7ad46a';
      hx.fillRect(q.x - w / 2, q.y, (w * max(0, u.hp)) / u.max, big ? 6 : 3);
      if (u.shield > 0) {
        hx.fillStyle = '#9fe3ff';
        hx.fillRect(q.x - w / 2, q.y - 1, w * min(1, u.shield / u.max), 2);
      }
      if (u.stun > B.t) word('✦', q.x + sin(clock * 6) * 9, q.y - 4, 11, '#ffe27a');
    });
  fx.forEach((f) => {
    if (f.k !== 'num') return;
    const p = (T - f.t) / f.d;
    if (p < 0 || p > 1) return;
    const q = V.project(f.x, V.groundY(f.x, f.y) + 1.15 + (f.up || 0) + p * 0.6, f.y);
    word(f.s, q.x, q.y, f.z || (f.s.length > 4 ? 13 : 14), f.c, 1 - p * p * p);
  });
  bubbles = bubbles.filter((b) => clock < b.t + b.d);
  boxes = [];
  if (!shot)
    bubbles.forEach((b) => {
      const v = vis[b.id],
        u = B.u.find((q) => q.id === b.id);
      if (!v || !u || v.x === undefined) return;
      const q = V.project(v.x, V.groundY(v.x, v.y) + 1.6, v.y);
      bubble(u.name, b.s, q.x, q.y);
    });
}
// the dark bars of a close-up go over everything
function bars() {
  if (!shot) return;
  const hx = $('#hi').getContext('2d'),
    h = ch * 0.085 * clamp(min(shot.t, shot.a + shot.b - shot.t) * 5, 0, 1);
  hx.fillStyle = '#0b0818';
  hx.fillRect(0, 0, cw, h);
  hx.fillRect(0, ch - h, cw, h);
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
// two people talking at once: the second bubble moves above the first
let boxes = [];
function bubble(who, s, x, y) {
  const hx = $('#hi').getContext('2d');
  hx.font = '700 13px Pop, sans-serif';
  const rows = [''];
  s.split(' ').forEach((w) => {
    const l = rows[rows.length - 1];
    if (hx.measureText(l + ' ' + w).width > min(210, cw * 0.55) && l) rows.push(w);
    else rows[rows.length - 1] = l ? l + ' ' + w : w;
  });
  const w = max(...rows.map((r) => hx.measureText(r).width), 40) + 22,
    h = rows.length * 17 + 26;
  x = clamp(x, w / 2 + 6, cw - w / 2 - 6);
  y = clamp(y, h + 60, ch - 130);
  for (const o of boxes)
    if (abs(o.x - x) < (o.w + w) / 2 + 4 && y - 8 > o.y - o.h - 12 && y - h - 8 < o.y - 4) {
      const above = o.y - o.h - 6;
      if (above - h > 50) y = above;
      else x = clamp(o.x + ((x < o.x ? -1 : 1) * (o.w + w + 10)) / 2, w / 2 + 6, cw - w / 2 - 6);
    }
  boxes.push({ x, y, w, h });
  hx.fillStyle = '#fff8ea';
  hx.beginPath();
  if (hx.roundRect) hx.roundRect(x - w / 2, y - h - 8, w, h, 10);
  else hx.rect(x - w / 2, y - h - 8, w, h);
  hx.moveTo(x - 7, y - 9);
  hx.lineTo(x + 7, y - 9);
  hx.lineTo(x, y);
  hx.fill();
  hx.textAlign = 'center';
  hx.fillStyle = '#b0622a';
  hx.font = '900 11px Pop, sans-serif';
  hx.fillText(who, x, y - h + 6);
  hx.font = '700 13px Pop, sans-serif';
  hx.fillStyle = '#22203a';
  rows.forEach((r, i) => hx.fillText(r, x, y - h + 23 + i * 17));
}

/* ---------- the clock ---------- */
let lastHud = 0,
  lastMap = 0,
  dimNow = 1;
function frame(now) {
  requestAnimationFrame(frame);
  const real = clamp((now - last) / 1000, 0, 0.05);
  last = now;
  clock += real;
  try {
    if (phase === 'title') Title.frame(real);
    if (phase === 'film') return Film.frame(real);
    if (phase !== 'run' || !B) return;
    let run = 0;
    const live = !paused && !over();
    if (live) {
      intro = max(0, intro - real);
      shotStep(real);
      run = intro > 0.9 ? 0 : real * (shot ? 1 : speed) * slow();
      acc += run;
      let n = 0;
      while (acc >= LS.DT && n++ < 12) {
        acc -= LS.DT;
        if (B.done) {
          B.t += LS.DT;
          B.u.forEach((u) => ((u.ox = u.px), (u.oy = u.py), (u.vx = u.vy = 0)));
        } else B.tick();
        if (B.ask) {
          acc = 0;
          break;
        }
      }
      if (n >= 12) acc = 0;
      events();
      chatter();
      air(real);
      if (B.ask && !shot && !shots.length) askUp();
    }
    if (clock - lastHud > 0.12) {
      lastHud = clock;
      hud();
      minimap();
      const foes = B.foesAll().filter((m) => m.awake).length;
      Snd.heat(clamp(B.mode === 'fight' ? 0.5 + foes * 0.07 : 0.1, 0, 1));
    }
    // the fog rolls back as they walk
    if (B.sg !== knownSig && clock - lastMap > 0.12) {
      knownSig = B.sg;
      lastMap = clock;
      fogNow();
    }
    if (bannerT && clock > bannerT) {
      $('#banner').className = '';
      bannerT = 0;
    }
    const c = $('#cut');
    if (c.off && clock > c.off) {
      c.classList.remove('on');
      c.off = 0;
    }
    const q = clamp(acc / LS.DT, 0, 1),
      T = max(0, B.t - LS.DT + acc),
      us = B.u.map((u) => unitView(u, T, live ? run || real * 0.05 : 0, q)).filter(Boolean);
    document.body.classList.toggle('shot', !!shot);
    cameraGoals(real);
    dimNow += ((shot && shot.t < shot.a ? 0.42 : 1) - dimNow) * min(1, real * 9);
    if (glOk) {
      V.setProps(props());
      const f = fxDraw(T);
      if (!B.doorOpen) B.fl.doors.forEach((d) => f.extra.push(['gate', d.x, V.groundY(d.x, d.y), d.y, B.fl.gate.hor ? PI / 2 : 0, 1.0, 0]));
      V.frame({ lights: lights(), units: us, tiles: [], quads: f.quads, extra: f.extra, dim: dimNow }, live ? max(run, real * 0.15) : 0, real);
      overlay(T);
      bars();
    }
    if (endAt && clock > endAt && !over()) {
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
// the first time the Snuffer lets go of the door, they talk
function talk(lines, done) {
  let i = 0;
  const o = $('#over'),
    step = () => {
      if (i >= lines.length) return shut(), done();
      const [who, s] = lines[i++],
        c = card(`<div class="say"><span><b>${who === 'wick' ? 'The Snuffer' : name(who)}</b>${esc(s)}</span></div><p class="nx">Tap to go on</p>`, 'low');
      c.firstChild.prepend(still(who === 'wick' ? 'boss' : who, { scale: 2, dir: 7.6, crop: who === 'wick' ? [0.2, 0.05, 0.6, 0.6] : [0.24, 0.24, 0.52, 0.52] }));
      const b = button('Skip', () => ((i = 1e9), step()), 'btn skip');
      c.append(b);
      o.onclick = () => (sfx('pick'), step());
    };
  step();
}
function report() {
  if (B.f === TOP && B.done === 'won' && !G.told) {
    G.told = 1;
    save();
    return talk(Words.END, report);
  }
  $('#over').onclick = null;
  const run = B,
    before = LS.level(G),
    res = LS.finish(G, run),
    rep = LS.report(G, run, res),
    won = res.won,
    end = won && run.f === TOP,
    now = LS.level(G);
  save();
  const opened = [];
  if (now > before)
    JOBS.forEach((j) => HEROES[j].skills.forEach((k, i) => SKILL_AT[i] > before && SKILL_AT[i] <= now && opened.push(k)));
  const loot = [`<div><b>+${res.gold}</b>gold</div>`, `<div><b>+${res.xp}</b>experience</div>`, `<div><b>${run.st.mons}</b>chased off</div>`];
  const c = card(`<h2>${esc(end ? 'The way to floor 11 is open' : rep.head)}</h2><div class="nums">${loot.join('')}</div>
    ${now > before ? `<div class="note good"><b>Party level ${now}!</b> Everyone is stronger.${opened.length ? ` New skills: ${opened.map((k) => SKILLS[k][0]).join(', ')}.` : ''}${before < 6 && now >= 6 ? ' Everyone can use 3 skills now.' : ''}</div>` : ''}
    <div class="got"></div>
    <ul>${rep.lines.map((l) => `<li>${esc(l)}</li>`).join('')}${!won ? '<li>What you found on this floor is lost, but the experience is kept.</li>' : ''}${res.goal ? `<li>${res.goal.ok ? '★' : '☆'} ${esc(res.goal.name)}${res.goal.prize ? ` <b>+${res.goal.prize} gold</b>` : ''}</li>` : ''}</ul>
    ${rep.topTip && !won ? `<p>${esc(rep.topTip)}</p>` : ''}
    ${rep.tip ? `<div class="try"><span><b>Try this:</b> ${esc(rep.tip.t)}</span></div>` : ''}
    ${end ? '<p>That’s everything built so far. The tower keeps going, all the way to 100. You can play any floor again from camp.</p>' : ''}
    <div class="acts"></div>`);
  const cast = el('<div class="cast"></div>');
  G.heroes.forEach((h, i) => cast.append(still(h.job, { scale: 2, dir: i < 3 ? 0.5 : 7.5, anim: won ? 'win' : 'down', t: won ? 0.5 : 0.99, swap: swapOf(h.gear) })));
  c.prepend(cast);
  res.items.forEach((k) => c.querySelector('.got').append(itemRow(k, '')));
  const a = c.querySelector('.acts');
  if (rep.tip && rep.tip.do)
    c.querySelector('.try').append(
      button('Do it', (b) => {
        LS.apply(G, rep.tip.do);
        save();
        b.textContent = 'Done';
        b.disabled = true;
      }, 'btn go'),
    );
  if (won) {
    a.append(button('Camp', () => toCamp(), 'go'));
    if (run.f < TOP && !G.offer) a.append(button(`Straight to floor ${run.f + 1}`, () => climb(run.f + 1)));
  } else a.append(button('Try again', () => climb(run.f), 'go'), button('Camp', () => toCamp()));
}

/* ---------- start ---------- */
function boot() {
  setOpt('close', opt.close);
  try {
    glOk = V.ready = V.init($('#gl')) !== false;
  } catch (e) {
    glOk = false;
    console.warn(e);
  }
  if (!glOk) {
    $('#err').textContent = 'This browser can’t draw the 3D floors (it has no WebGL2).';
    $('#err').style.display = 'block';
  }
  size();
  // the first visit opens with the eighth morning. After that it waits under Story
  if ((opt.films || {}).dawn) title();
  else film('dawn', title);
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
  get shot() {
    return shot;
  },
  saved: load,
  uc,
  climb,
  film,
  toCamp,
  title,
  report,
  setSpeed: (s) => (speed = s),
  newGame: (seed) => toCamp(LS.newGame(seed)),
};
boot();
