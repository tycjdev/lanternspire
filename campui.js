/* Lanternspire: the camp screen. The floor strip, the scouting card, and the four tabs: Party, Shop (with Wick's bench), Blessings and Plan.
   The rules behind every button are in camp.js. */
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
  gifts();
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
  w.append(el(`<div class="lv"><b>Party level ${l}</b><i><u style="width:${b ? clamp(((G.xp - a) / (b - a)) * 100, 0, 100) : 100}%"></u></i><span>${b ? `${G.xp - a} / ${b - a}` : 'as high as it goes'}</span></div>`));
  if (G.top > 1) {
    // ten floors at a time. The row above picks which ten
    if (G.top > 10) {
      const now = floor((G.floor - 1) / 10),
        c = el('<div class="chaps"></div>');
      for (let i = 0; i * 10 < G.top; i++)
        c.append(
          button(`${i * 10 + 1}–${i * 10 + 10}`, () => {
            G.floor = min(G.top, i * 10 + 10);
            if (G.top > i * 10 + 10) G.floor = i * 10 + 1;
            camp();
          }, i === now ? 'on' : ''),
        );
      w.append(c);
      requestAnimationFrame(() => (c.scrollLeft = max(0, c.children[now].offsetLeft - c.clientWidth / 2)));
    }
    const f = el('<div class="floors"></div>'),
      from = floor((G.floor - 1) / 10) * 10 + 1;
    for (let i = from; i <= min(G.top, from + 9); i++)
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
  const list = [['party', 'Party'], ['shop', LS.wickHere(G) ? 'Shop' : 'Mr. Rips’s shop'], ['plan', 'Plan']];
  if (LS.blessings(G).length || G.top > 4) list.splice(2, 0, ['gift', 'Blessings']);
  if (!list.some((q) => q[0] === tab)) tab = 'party';
  tabs.classList.toggle('four', list.length > 3);
  const bf = LS.bestForge(G),
    forge = bf && G.embers >= LS.forgeCost(bf.k);
  list.forEach(([k, t]) =>
    tabs.append(
      button(t + (k === 'shop' && (best || forge) ? '<span class="dot"></span>' : ''), () => {
        tab = k;
        camp();
      }, tab === k ? 'on' : ''),
    ),
  );
  w.append(tabs);
  ({ party, shop, plan, gift: giftTab })[tab](w);
  w.append(button(`Climb to floor ${G.floor}<small>${esc(F.name)}</small>`, () => climb(G.floor), 'climb'));
  root.scrollTop = y;
}
function menu() {
  const c = card('<h2>Menu</h2><div class="acts col"></div>', 'soft'),
    a = c.querySelector('.acts');
  a.append(button('Story', book), button('Songs', songs), button('Settings', settings), button('Start screen', title));
  closeRow(c);
}
// Liam looks, Luka explains. And "are we ready?" is honest: it plays the floor a few times, on other layouts
let ready = {};
function scoutCard(w) {
  const s = LS.scout(G),
    d = el(`<section class="scout"><div class="talk"><span class="who"></span><div><p><b>Liam:</b> “${esc(s.liam)}”</p><p><b>Luka:</b> “${esc(s.luka)}”</p></div></div><p class="spec">${esc(s.special)}</p><div class="mons"></div>${LS.learned(G, G.floor) ? `<p class="spec">They have been here before: ${LS.learned(G, G.floor) * 3}% stronger and tougher on this floor.</p>` : ''}<div class="rdy"><b>Are we ready?</b> <span></span></div></section>`);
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
      st = LS.Run.prototype.hero.call({ unit: (o) => o, lvl: l, bless: Object.fromEntries(LS.blessings(G).map((k) => [k, 1])) }, h, 0, 0, 0),
      d = el(`<article class="hero"><div class="face"></div><div class="info"><h3>${H.name} <small>${H.role}</small></h3><p>${st.max} health · ${round(st.atk)} attack</p></div><div class="sks"></div><div class="gear"></div></article>`);
    d.querySelector('.face').append(bust(h));
    d.querySelector('.face').onclick = () => heroCard(h);
    const sk = d.querySelector('.sks');
    // four skills fit on the card. Once there are more, the card shows the ones in use and a way to all of them
    const many = LS.known(G, h).length > 4 || l >= LS.PATH_LVL;
    if (many) sk.classList.add('three');
    (many ? h.on : H.skills).forEach((k) => {
      const on = h.on.includes(k),
        at = LS.opensAt(h.job, k),
        lock = l < at,
        b = button(`<span>${SKILLS[k][0]}</span>${lock ? `<em>level ${at}</em>` : ''}`, () => skillCard(h, k), 'skb' + (on ? ' on' : '') + (lock ? ' lock' : ''));
      b.prepend(skico(k));
      sk.append(b);
    });
    if (many) {
      const all = button(`<span>All skills</span>`, () => allSkills(h), 'skb more');
      all.prepend(el(`<i>${LS.known(G, h).length}</i>`));
      sk.append(all);
    }
    if (l >= LS.PATH_LVL) sk.append(button(`<span>Path: <b>${h.path ? H.paths[h.path][0] : 'choose one'}</b></span>${h.lock.path ? '' : '<em>tap to choose</em>'}`, () => pathCard(h), 'skb path'));
    const g = d.querySelector('.gear');
    LS.SLOTS.forEach((s) => {
      const k = h.gear[s],
        better = G.stash.some((q) => slotOf(q) === s && ['up', 'new'].includes(LS.worth(h, q))),
        b = button(`<span>${k ? GEAR[k][0] : { weapon: 'No weapon', armor: 'No armour', charm: 'No charm' }[s]}</span>`, () => gearCard(h, s), 'slot' + (k ? tier(k) : ' empty') + (better ? ' better' : ''));
      b.prepend(ico(k));
      g.append(b);
    });
    w.append(d);
  });
}
function heroCard(h) {
  const H = HEROES[h.job],
    c = card(`<div class="mon"><h2>${H.name}<small>${H.role}</small></h2></div><p>${H.blurb}</p><div class="set"><b>Big move: ${BIG[h.job][0]}</b><p>${BIG[h.job][1]}. It charges as ${H.name} fights, and goes off by itself.${LS.level(G) >= LS.GREAT_AT ? ` <b>${LS.GREAT[h.job]}.</b>` : ''}</p></div>${setLine(h)}`, 'soft');
  c.querySelector('.mon').prepend(still(h.job, { scale: 2, dir: 7.6, ...dressed(h.job) }, 'width:110px'));
  if (G.top > 1) {
    const a = el('<div class="acts"></div>');
    a.append(button('Hats and capes', () => wardrobe(h.job)));
    c.append(a);
  }
  closeRow(c);
}
// the three pieces made for this hero, and what they do together
function setLine(h) {
  if (LS.level(G) < 10) return '';
  const S = LS.SETS.find((q) => q[0] === h.job),
    on = LS.SLOTS.filter((s) => h.gear[s] && LS.partOf(h.gear[s]).base.startsWith('S:' + h.job)).length;
  return `<div class="set"><b>Set: ${S[1]} (${on} of 3)</b><p>${S[2].join(', ')}. Each one waits on its own floor.</p><p class="${on > 1 ? 'up' : ''}">With 2: ${S[3]}.</p><p class="${on > 2 ? 'up' : ''}">With 3: ${S[4]}.</p></div>`;
}
// every skill this hero has or will have, in the order they open
function allSkills(h) {
  const l = LS.level(G),
    n = LS.slotsAt(l),
    c = card(`<h2>${name(h.job)}’s skills<small>Using ${h.on.length} of ${n}. Tap one to use it.</small></h2>`, 'soft');
  LS.skillsOf(h)
    .slice()
    .sort((a, b) => a[1] - b[1])
    .forEach(([k, at]) => {
      const on = h.on.includes(k),
        b = button(`<span><b>${SKILLS[k][0]}</b><em>${SKILLS[k][1]}</em></span><i>${on ? 'On' : l < at ? 'Level ' + at : ''}</i>`, () => skillCard(h, k), 'skrow' + (on ? ' on' : l < at ? ' lock' : ''));
      b.prepend(skico(k));
      c.append(b);
    });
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
    if (!room) c.append(el(`<div class="note">${name(h.job)} can use ${LS.slotsAt(l)} skills at once${l < 6 ? ' (3 from level 6)' : l < 16 ? ' (4 from level 16)' : l < 30 ? ' (5 from level 30)' : ''}. Which one should it replace?</div>`));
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
  const c = card(`<h2>${name(h.job)}’s path</h2><p>A way of playing, with five skills of its own. You can change it whenever you like.</p><div class="acts col"></div>`, 'soft');
  Object.entries(HEROES[h.job].paths).forEach(([p, [n, t]]) =>
    c.querySelector('.acts').append(
      button(`<b>${n}</b><small>${t}.</small>`, () => {
        LS.choosePath(G, h, p);
        shut();
        camp();
      }, h.path === p ? 'go' : ''),
    ),
  );
  closeRow(c);
}
function itemRow(k, text, btn) {
  const d = el(`<div class="item${tier(k)}"><span>${GEAR[k][6] ? `<small>${RARE[GEAR[k][6]]}</small>` : ''}<b>${GEAR[k][0]}</b><em>${GEAR[k][3]}</em>${text ? `<i>${text}</i>` : ''}</span></div>`);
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
  if (cur && LS.wickHere(G)) {
    const up = LS.canForge(G, cur),
      d = el(`<div class="autobar"><span>${up ? `<b>Wick can make it stronger:</b> ${GEAR[LS.stronger(cur)][3].split('. ')[0]}` : 'As strong as anything gets on this floor. Wick can do more on higher floors.'}</span></div>`);
    if (up) {
      const b = button(`${LS.forgeCost(cur)} embers`, () => {
        if (LS.forge(G, h, s)) sfx('gift');
        camp();
        gearCard(h, s);
      }, 'btn go');
      b.disabled = G.embers < LS.forgeCost(cur);
      d.append(b);
    }
    c.append(d);
  }
  const list = [...new Set(G.stash.filter((k) => slotOf(k) === s && LS.useful(h.job, k)))];
  list.sort((a, b) => LS.gearScore(h.job, b) - LS.gearScore(h.job, a)).forEach((k) =>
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
  const head = el(`<div class="rips"><span><b>Mr. E. Rips</b><p>“${RIPS[(G.runs + G.top) % RIPS.length]}”</p></span></div>`);
  head.prepend(still('rips', { scale: 2, dir: 7.6, crop: [0.2, 0.12, 0.6, 0.6] }));
  w.append(head);
  if (!G.shop.items.length) w.append(el('<div class="note">Sold out. He brings new things each time you reach a new floor.</div>'));
  // what somebody needs comes first
  const wanted = G.shop.items.filter((k) => LS.bestFor(G, k));
  [...wanted, ...G.shop.items.filter((k) => !wanted.includes(k))].forEach((k) => {
    const b = LS.bestFor(G, k),
      row = itemRow(k, b ? `Best for ${name(b.h.job)}${b.w === 'up' ? `, better than the ${GEAR[b.h.gear[slotOf(k)]][0]}` : ''}` : 'Nobody needs this right now', buyBtn(k, b && b.h));
    row.classList.add(b ? 'hot' : 'meh');
    w.append(row);
  });
  if (G.shop.order && LS.orderFor(G)) {
    const p = LS.orderPrice(G),
      d = el('<div class="autobar"><span><b>Something from under the counter.</b> Always Rare, and stronger than anything on the shelf. He won’t say what it is.</span></div>'),
      go = button(`Buy ${p}`, () => {
        const o = LS.order(G);
        if (!o) return;
        sfx('gift');
        const c = card('<h2>From under the counter</h2>', 'soft');
        c.append(itemRow(o.k, `He says it’s for ${name(o.h.job)}`));
        const a = el('<div class="acts"></div>');
        a.append(
          button(`Give it to ${name(o.h.job)}`, () => {
            LS.equip(G, o.h, o.k);
            o.h.lock[slotOf(o.k)] = 0;
            shut();
            camp();
          }, 'go'),
        );
        c.append(a);
      }, 'btn');
    go.disabled = G.gold < p;
    d.append(go);
    w.append(d);
  }
  rollRow(w);
  const sp = LS.spare(G);
  if (sp.length) {
    const v = sp.reduce((a, k) => a + LS.sellPrice(k), 0),
      d = el(`<div class="autobar"><span><b>${sp.length} spare item${sp.length > 1 ? 's' : ''}</b> nobody needs: ${esc(sp.map((k) => GEAR[k][0]).join(', '))}</span></div>`);
    d.append(
      button(`Sell for ${v}`, () => {
        sp.forEach((k) => LS.sell(G, k));
        sfx('coin');
        camp();
      }, 'btn' + (LS.wickHere(G) ? '' : ' go')),
    );
    if (LS.wickHere(G))
      d.append(
        button(`Melt for ${sp.reduce((a, k) => a + LS.meltWorth(G, k), 0)} embers`, () => {
          sp.forEach((k) => LS.melt(G, k));
          sfx('fire');
          camp();
        }, 'btn go'),
      );
    w.append(d);
  }
  if (LS.wickHere(G)) bench(w);
  funRows(w);
}
const WICKS = ['I used to put lights out. Now look at me.', 'Hold still. Not you. The sword.', 'A little hotter. There.', 'It’s not magic. It’s a very small fire and a lot of patience.', 'Who dented this? It was the baby. It’s always the baby.'];
// Wick's bench: embers make anything stronger, up to what this part of the tower allows
function bench(w) {
  const d = el(`<section class="bench"><div class="rips"><span><b>Wick’s bench</b><p>“${WICKS[(G.runs + G.top) % WICKS.length]}”</p></span><div class="pill">${G.embers} embers</div></div></section>`),
    b = LS.bestForge(G);
  d.querySelector('.rips').prepend(still('wick', { scale: 2, dir: 7.6, crop: [0.2, 0.12, 0.6, 0.6] }));
  w.append(d);
  if (!b) d.append(el('<div class="note">Everything they wear is as strong as it gets for now. Higher floors let Wick do more.</div>'));
  else {
    const row = itemRow(LS.stronger(b.k), `${name(b.h.job)}’s, now ${GEAR[b.k][3].split('. ')[0]}`),
      go = button(`${LS.forgeCost(b.k)} embers`, () => {
        if (LS.forge(G, b.h, b.s)) sfx('gift');
        camp();
      }, 'btn go');
    row.querySelector('span').prepend(el('<small>Helps most right now</small>'));
    go.disabled = G.embers < LS.forgeCost(b.k);
    row.append(go);
    d.append(row);
    if (G.embers >= LS.forgeCost(b.k) * 2) {
      const all = el(`<div class="autobar"><span>Let Wick decide, and use all the embers.</span></div>`);
      all.append(
        button('Use them all', () => {
          for (let i = 0, q; i < 400 && (q = LS.bestForge(G)); i++) if (!LS.forge(G, q.h, q.s)) break;
          sfx('gift');
          camp();
        }, 'btn go'),
      );
      d.append(all);
    }
  }
  if (G.shop.embers) {
    const p = LS.bagPrice(G),
      bag = el(`<div class="autobar"><span><b>A bag of ${LS.EMBERS} embers.</b> Mr. Rips has ${G.shop.embers} left until the next new floor.</span></div>`),
      go = button(`Buy ${p}`, () => {
        if (LS.buyEmbers(G)) sfx('coin');
        camp();
      }, 'btn');
    go.disabled = G.gold < p;
    bag.append(go);
    d.append(bag);
  }
}
/* ---------- changing what a Rare item does: pay, look at two new ones, take one or keep the old ---------- */
function rollRow(w) {
  const l = LS.rollList(G);
  if (!l.length && !G.roll) return;
  const p = LS.rollPrice(G),
    d = el(`<div class="autobar"><span><b>Change what a Rare item does.</b> ${G.roll ? 'He’s still holding one up. Pick what it should do.' : 'See two new effects, and take one or keep the old. A bit dearer each time, until the next new floor.'}</span></div>`),
    go = button(G.roll ? 'Pick' : `${p} gold`, () => (G.roll ? rollPick() : rollChoose()), G.roll ? 'btn go' : 'btn');
  go.disabled = !G.roll && G.gold < p;
  d.append(go);
  w.append(d);
}
function rollChoose() {
  const p = LS.rollPrice(G),
    c = card(`<h2>Which one?<small>${p} gold. The item stays just as strong.</small></h2>`, 'soft');
  LS.rollList(G).forEach((q) =>
    c.append(
      itemRow(q.k, q.job ? `${name(q.job)} is wearing it` : 'In your stash', button('This one', () => {
        if (!LS.roll(G, q.job, q.s, q.k)) return;
        sfx('coin');
        save();
        rollPick();
      }, 'btn go')),
    ),
  );
  closeRow(c);
}
function rollPick() {
  const q = G.roll,
    c = card(`<h2>What should it do?<small>${q.job ? name(q.job) + '’s' : 'From your stash'}</small></h2>`),
    done = (i) => () => {
      LS.pickRoll(G, i);
      if (i < 2) sfx('gift');
      shut();
      camp();
    };
  q.to.forEach((k, i) => c.append(itemRow(k, '', button('Take it', done(i), 'btn go'))));
  c.append(itemRow(q.k, 'The way it is now', button('Keep it', done(9), 'btn')));
}
/* ---------- just for fun: nothing in here makes anybody stronger ---------- */
function funRows(w) {
  const fresh = ['hat', 'cape', 'lamp'].some((kind) => LS.onShow(G, kind).some((k) => !LS.owns(G, kind, k))),
    s = LS.secret(G),
    n = G.secrets || 0,
    d = el('<section class="fun"><h3>Just for fun</h3><p>None of this makes anybody stronger. Mr. Rips says that’s the point.</p></section>'),
    row = (t, b) => {
      const r = el(`<div class="autobar"><span>${t}</span></div>`);
      b.forEach((q) => r.append(q));
      d.append(r);
    };
  if (G.top > 1) row(`<b>Hats, capes and lantern colours.</b> ${fresh ? 'Try them on first. Trying is free.' : 'You have everything he has brought so far.'}`, [button('Dress up', () => wardrobe(), 'btn go')]);
  const fp = LS.feastPrice(G),
    f = button(LS.isFed(G) ? 'Everyone’s full' : `${fp} gold`, feastCard, 'btn');
  f.disabled = LS.isFed(G) || G.gold < fp;
  row('<b>A feast for eight.</b> Everybody sits down and eats, and talks with their mouth full.', [f]);
  if (s || n) {
    const l = [];
    if (n) l.push(button('Look', curtain, 'btn'));
    if (s) {
      const b = button(`${s.price} gold`, () => {
        const q = LS.buySecret(G);
        if (!q) return;
        sfx('gift');
        save();
        secretCard(q, camp);
      }, 'btn');
      b.disabled = G.gold < s.price;
      l.push(b);
    }
    row(`<b>Behind the curtain.</b> ${s ? 'Something old. He won’t say what, and he seems to hope you won’t ask.' : 'Empty for now. He looks relieved.'}${n ? ` You have ${n} of ${LS.SECRETS.length}.` : ''}`, l);
  }
  w.append(d);
}
function feastCard() {
  const q = LS.feast(G);
  if (!q) return;
  sfx('gift');
  save();
  const c = card(`<h2>${q[0]}</h2><section class="fire"></section>`, 'soft');
  Words.talk(q[1]).forEach(([job, s]) => {
    const p = el(`<p><span><b>${name(job)}</b>${esc(s)}</span></p>`);
    p.prepend(still(job, { scale: 2, dir: 7.6, crop: [0.24, 0.24, 0.52, 0.52] }));
    c.querySelector('.fire').append(p);
  });
  const a = el('<div class="acts"></div>');
  a.append(button('Lovely', () => (shut(), camp()), 'go'));
  c.append(a);
}
const KINDS = { hat: ['Hats', () => LS.HATS], cape: ['Capes', () => LS.CAPES], lamp: ['Lantern', () => LS.LAMPS] };
function secretCard(q, then) {
  const [kind, k] = q[4].split(':'),
    c = card(`<h2>${q[0]}</h2><p>${esc(q[2])}</p><div class="rips"><span><b>Mr. E. Rips</b><p>“${esc(q[3])}”</p></span></div><div class="note good">${{ hat: 'A new hat', cape: 'A new cape', lamp: 'A new lantern colour' }[kind]}: <b>${KINDS[kind][1]()[k][0]}</b>. You’ll find it under Dress up.</div>`, 'soft');
  c.querySelector('.rips').prepend(still('rips', { scale: 2, dir: 7.6, crop: [0.2, 0.12, 0.6, 0.6] }));
  const a = el('<div class="acts"></div>');
  a.append(button('Thank you', () => (shut(), then()), 'go'));
  c.append(a);
}
function curtain() {
  const c = card(`<h2>From behind the curtain<small>${G.secrets} of ${LS.SECRETS.length}. Tap one to look again.</small></h2><div class="acts col"></div>`, 'soft');
  LS.SECRETS.slice(0, G.secrets).forEach((q) => c.querySelector('.acts').append(button(`<b>${q[0]}</b>`, () => secretCard(q, curtain))));
  closeRow(c);
}
// trying things on. Nothing is bought until the button at the bottom is pressed
let fit = null;
function wardrobe(job, keep) {
  const was = (j) => (G.look && G.look[j]) || {};
  if (!keep) fit = { job: job || 'warden', kind: 'hat', pick: null };
  const at = keep && $('#over .card') ? $('#over .card').scrollTop : 0;
  const c = card('<h2>Dress up</h2><div class="who"></div><div class="fit"><div class="big"></div><div class="note2"></div></div><div class="seg"></div><div class="rack"></div>', 'soft wear'),
    list = KINDS[fit.kind][1](),
    on = fit.kind === 'lamp' ? G.lamp || 'warm' : was(fit.job)[fit.kind] || null,
    cur = fit.pick === null ? on : fit.pick || null,
    own = !cur || LS.owns(G, fit.kind, cur);
  const look = { ...was(fit.job) };
  if (fit.kind !== 'lamp') look[fit.kind] = cur;
  const pic = (l, o) => {
    const cc = l.cape && LS.CAPES[l.cape];
    return still(fit.job, { scale: 2, dir: 7.6, ...o, look: `${l.hat || ''}|${l.cape ? 1 : ''}`, swap: { ...swapOf(G.heroes.find((h) => h.job === fit.job).gear), ...Spr.dressSwap(l.hat, cc && cc.slice(3, 5)) } });
  };
  G.heroes.forEach((h) => {
    const b = button('', () => ((fit.job = h.job), (fit.pick = null), wardrobe(0, 1)), h.job === fit.job ? 'on' : '');
    b.append(bust(h));
    b.setAttribute('aria-label', name(h.job));
    b.setAttribute('aria-pressed', h.job === fit.job);
    if (fit.kind !== 'lamp') c.querySelector('.who').append(b);
  });
  const big = c.querySelector('.big');
  if (fit.kind === 'lamp') {
    const q = LS.LAMPS[cur || 'warm'];
    big.append(el(`<i class="flame${q[3] ? '' : ' all'}" style="--c:${q[4]}"></i>`));
  } else big.append(pic(look, { crop: [0.1, 0.1, 0.8, 0.86] }), pic(look, { dir: 3.5, crop: [0.1, 0.1, 0.8, 0.86] }));
  const say = c.querySelector('.note2'),
    q = cur && list[cur];
  say.append(el(`<b>${q ? q[0] : `${name(fit.job)}, as ${{ hat: 'usual', cape: 'usual' }[fit.kind]}`}</b>`));
  if (!own) {
    const b = button(`Buy for ${q[1]}`, () => {
      if (!LS.getFancy(G, fit.kind, cur)) return;
      LS.dress(G, fit.job, fit.kind, cur);
      sfx('gift');
      fit.pick = null;
      camp();
      wardrobe(0, 1);
    }, 'btn go');
    b.disabled = G.gold < q[1];
    say.append(el(`<small>${G.gold < q[1] ? `You have ${G.gold} gold.` : `Just trying it on. You have ${G.gold} gold.`}</small>`), b);
  } else say.append(el(`<small>${fit.kind === 'lamp' ? 'The lantern lights the whole floor in this colour.' : q ? 'Yours. Everybody can wear one, not just one hero.' : ''}</small>`));
  Object.entries(KINDS).forEach(([k, [t]]) => c.querySelector('.seg').append(button(t, () => ((fit.kind = k), (fit.pick = null), wardrobe(0, 1)), k === fit.kind ? 'on' : '')));
  const rack = c.querySelector('.rack');
  [...(fit.kind === 'lamp' ? [] : [null]), ...LS.onShow(G, fit.kind)].forEach((k) => {
    const has = !k || LS.owns(G, fit.kind, k),
      b = button(`<em>${k ? list[k][0] : 'None'}</em><small>${has ? (k === on ? 'On' : '') : list[k][1] + ' gold'}</small>`, () => {
        if (has) {
          LS.dress(G, fit.job, fit.kind, k);
          fit.pick = null;
          sfx('pick');
          camp();
        } else fit.pick = k;
        wardrobe(0, 1);
      }, (k === cur ? 'on' : '') + (has ? '' : ' shop'));
    b.prepend(fit.kind === 'lamp' ? el(`<i class="flame${LS.LAMPS[k][3] ? '' : ' all'}" style="--c:${LS.LAMPS[k][4]}"></i>`) : pic({ [fit.kind]: k }, fit.kind === 'hat' ? { crop: [0.22, 0.08, 0.58, 0.58] } : { dir: 3.5, crop: [0.16, 0.2, 0.68, 0.68] }));
    rack.append(b);
  });
  closeRow(c);
  c.scrollTop = at;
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
/* ---------- blessings: one for good from each boss, and small ones from the lantern ---------- */
// whatever is waiting to be chosen, one card at a time
function gifts() {
  const f = LS.giftDue(G);
  if (f) return giftCard(f, gifts);
  if (G.offer) blessing();
}
function giftCard(f, then) {
  const who = BLESS[`w${f}a`][5],
    had = G.gifts[f],
    c = card(`<h2>${who === 'Mama and Papa' ? 'A gift from Mama and Papa' : `${who}’s gift`}</h2><p>Pick one. It stays with you all the way to the top, and you can swap it for the other one at camp whenever you like.</p><div class="bless"></div>`, had ? 'soft' : '');
  ['a', 'b'].forEach((p) => {
    const k = `w${f}${p}`,
      b = button(`<b>${BLESS[k][0]}</b><small>${BLESS[k][1]}</small>`, () => {
        LS.gift(G, f, p);
        sfx('gift');
        shut();
        camp();
        if (then) then();
      }, had === p ? 'on' : '');
    b.prepend(bico(k));
    c.querySelector('.bless').append(b);
  });
  if (had) closeRow(c);
}
function blessing() {
  const c = card(`<h2>The lantern has a gift</h2><p>Pick one. It stays with you until you beat the boss on floor ${LS.untilBoss(G.floor)}.</p><div class="bless"></div>`);
  G.offer.forEach((k) => {
    const b = button(`<b>${BLESS[k][0]}</b><small>${BLESS[k][1]}</small>`, () => {
      LS.takeBless(G, k);
      sfx('gift');
      shut();
      camp();
    });
    b.prepend(bico(k));
    c.querySelector('.bless').append(b);
  });
}
function giftTab(w) {
  const boss = LS.WINDOW.filter(([f]) => G.gifts[f]),
    n = LS.nextBless(G.top);
  if (boss.length) {
    const d = el('<div class="block"><h3>For good, from the people upstairs</h3><p>One of the two from each boss. Tap to swap, it’s free.</p><div class="pairs"></div></div>');
    boss.forEach(([f, who]) => {
      const row = el(`<div class="pair"><small>Floor ${f}, ${who}</small></div>`);
      ['a', 'b'].forEach((p) => {
        const k = `w${f}${p}`,
          b = button(`<span><b>${BLESS[k][0]}</b><em>${BLESS[k][1]}</em></span>`, () => {
            LS.gift(G, f, p);
            camp();
          }, G.gifts[f] === p ? 'on' : '');
        b.prepend(bico(k));
        b.setAttribute('aria-pressed', G.gifts[f] === p);
        row.append(b);
      });
      d.querySelector('.pairs').append(row);
    });
    w.append(d);
  }
  const d = el(`<div class="block"><h3>From the lantern</h3><p>${G.top > 90 ? 'These stay to the very top.' : `These stay until you beat floor ${LS.untilBoss(G.top)}.`}</p><div class="mine"></div></div>`);
  G.bless.forEach((k) => {
    const r = el(`<div class="item"><span><b>${BLESS[k][0]}</b><em>${BLESS[k][1]}</em></span></div>`);
    r.prepend(bico(k));
    d.querySelector('.mine').append(r);
  });
  if (!G.bless.length) d.querySelector('.mine').append(el('<div class="note">None yet.</div>'));
  w.append(d);
  const f = [n, LS.untilBoss(G.top) < 100 ? LS.untilBoss(G.top) : 0].filter(Boolean).sort((a, b) => a - b)[0];
  if (f) w.append(el(`<div class="note">Next gift: clear floor ${f}.</div>`));
}

