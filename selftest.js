/* A check you can run in your own browser: open index.html?test
   It plays a few floors at high speed, checks the screen layout, reloads the page once
   to see that the save comes back, then puts your own save back as it was.
   Without ?test in the address this file does nothing. */
(function () {
  if (!/[?&]test\b/.test(location.search)) return;
  const KEY = 'lanternspire1',
    MEM = 'lanternspire-selftest';
  const errors = [];
  addEventListener('error', (e) => errors.push((e.error && e.error.stack) || e.message));
  addEventListener('unhandledrejection', (e) => errors.push('promise: ' + (e.reason && e.reason.stack || e.reason)));
  const oe = console.error;
  console.error = (...a) => {
    errors.push(a.map(String).join(' '));
    oe.apply(console, a);
  };

  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const $ = (q) => document.querySelector(q);
  const btn = (scope, text) => [...document.querySelectorAll(scope + ' button')].find((b) => b.textContent.includes(text));
  const inView = (el) => {
    if (!el) return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0 && r.left >= -1 && r.top >= -1 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1;
  };
  async function until(test, ms) {
    const t0 = performance.now();
    while (!test()) {
      if (performance.now() - t0 > ms) return false;
      await wait(100);
    }
    return true;
  }
  const lines = [];
  const ok = (pass, text) => lines.push((pass ? 'PASS ' : 'FAIL ') + text);
  const note = (text) => lines.push('     ' + text);

  function show(final) {
    const box = document.createElement('div');
    box.style.cssText =
      'position:fixed;inset:8px;z-index:99;overflow:auto;background:rgba(10,8,20,.96);color:#fff;font:13px/1.45 monospace;padding:12px;border-radius:10px;white-space:pre-wrap';
    const fails = lines.filter((l) => l.startsWith('FAIL')).length;
    box.textContent =
      `Lanternspire self-test, ${innerWidth}x${innerHeight}, ${navigator.userAgent}\n` +
      (final ? (fails ? `${fails} check(s) failed.\n\n` : 'Every check passed.\n\n') : '') +
      lines.join('\n');
    const close = document.createElement('button');
    close.textContent = 'Close';
    close.style.cssText = 'display:block;margin-top:12px;padding:8px 16px;background:#fff;color:#000;border-radius:8px';
    close.onclick = () => box.remove();
    box.append(close);
    document.body.append(box);
    console.log(box.textContent);
  }

  async function partOne() {
    const mine = localStorage.getItem(KEY);
    // keep a copy of the player's own save, so a closed tab mid-test loses nothing
    if (mine && !localStorage.getItem(MEM + '-backup')) localStorage.setItem(MEM + '-backup', mine);
    sessionStorage.setItem(MEM, JSON.stringify({ mine, lg: localStorage.getItem('lanternguard2'), lines: [] }));
    localStorage.removeItem(KEY);

    // the rules, run right here in the browser
    let bad = 0;
    for (let i = 0; i < 300; i++) {
      const f = 1 + (i % 10),
        fl = LS.makeFloor((i * 2654435761) >>> 0, f, 0);
      if (!LS.check(fl).ok) bad++;
    }
    ok(bad === 0, `300 random floors are fair (stairs reachable, every locked door has a reachable key): ${300 - bad}/300`);
    const G0 = LS.newGame(4242),
      a = LS.startRun(JSON.parse(JSON.stringify(G0)), 1).run().sig(),
      b = LS.startRun(JSON.parse(JSON.stringify(G0)), 1).run().sig();
    ok(a === b, 'Same seed and setup give exactly the same run');

    // the start screen
    Title.skip();
    await until(() => $('#menu.on'), 8000);
    await wait(1200);
    ok(!!$('#menu.on'), 'Start screen menu shows');
    const sky = $('#sky').getBoundingClientRect(),
      pb = Title.partyBox(),
      partyTop = sky.top + sky.height * pb.top,
      menuR = $('#menu').getBoundingClientRect();
    ok(menuR.bottom < partyTop, `Menu does not cover the party (menu ends at ${Math.round(menuR.bottom)}px, party starts at ${Math.round(partyTop)}px)`);
    ok([...document.querySelectorAll('#menu button')].every(inView), 'All menu buttons are on screen');
    ok(inView($('#logo')), 'Logo is on screen');

    // camp
    Game.newGame(777);
    await wait(500);
    ok(!!$('#camp.on') && inView($('#climb')), 'Camp shows and the Climb button is on screen');
    if (document.documentElement.scrollWidth > innerWidth + 1) ok(false, 'Camp scrolls sideways');

    // floors 1 and 2 at high speed, using Next floor
    $('#climb').click();
    Game.setSpeed(40);
    let frames = 0;
    const count = () => {
      frames++;
      if (Game.phase === 'run') requestAnimationFrame(count);
    };
    requestAnimationFrame(count);
    const t0 = performance.now();
    const r1 = await until(() => $('#over.on'), 90000);
    const secs = (performance.now() - t0) / 1000;
    ok(r1, `Floor 1 ends with a report: "${r1 ? $('#over h2').textContent : 'no report'}"`);
    note(`floor 1 took ${secs.toFixed(1)} s at 40x speed, about ${Math.round(frames / secs)} frames a second`);
    ok(inView($('#over button')), 'Report buttons are on screen');
    const next = btn('#over', 'Next floor');
    ok(!!next, 'Report offers Next floor after a win');
    if (next) {
      next.click();
      Game.setSpeed(40);
      await wait(300);
      ok(Game.phase === 'run' && Game.B && Game.B.f === 2, 'Next floor starts floor 2 at once');
      await until(() => $('#over.on'), 90000);
      note(`floor 2: "${$('#over h2').textContent}"`);
    }
    // a loss: a level 1 party on floor 7
    btn('#over', 'Camp') && btn('#over', 'Camp').click();
    await wait(300);
    Game.G.top = 7;
    Game.climb(7);
    Game.setSpeed(40);
    await until(() => $('#over.on'), 120000);
    const lost = !!btn('#over', 'Same floor again');
    ok(lost, `A loss shows the report: "${$('#over h2').textContent}"`);
    ok(lost && !!btn('#over', 'New layout'), 'After a loss the report offers Same floor again and New layout');
    const idea = $('#over') && [...$('#over').querySelectorAll('p')].map((p) => p.textContent).join(' ');
    note('report says: ' + (idea || '').slice(0, 300));
    btn('#over', 'Camp') && btn('#over', 'Camp').click();
    await wait(400);
    const want = { floor: Game.G.floor, cleared: Game.G.cleared.slice() };
    ok(!!localStorage.getItem(KEY), 'The climb is saved under its own name');
    ok(localStorage.getItem('lanternguard2') === JSON.parse(sessionStorage.getItem(MEM)).lg, 'Lanternguard’s own save is not touched');
    ok(errors.length === 0, `No errors so far (${errors.length})`);
    errors.slice(0, 5).forEach((e) => note(e.slice(0, 300)));
    const mem = JSON.parse(sessionStorage.getItem(MEM));
    mem.lines = lines.slice();
    mem.want = want;
    sessionStorage.setItem(MEM, JSON.stringify(mem));
    note('reloading the page to check the save...');
    show(false);
    await wait(1500);
    location.reload();
  }

  async function partTwo(mem) {
    lines.push(...mem.lines);
    Title.skip();
    await until(() => $('#menu.on'), 8000);
    await wait(800);
    const cont = btn('#menu', 'Continue');
    ok(!!cont, 'After reloading, the start screen offers Continue');
    if (cont) {
      cont.click();
      await wait(400);
      const G = Game.G;
      ok(G.floor === mem.want.floor && JSON.stringify(G.cleared) === JSON.stringify(mem.want.cleared), `The save came back: floor ${G.floor}, cleared [${G.cleared}]`);
    }
    ok(errors.length === 0, `No errors after reloading (${errors.length})`);
    errors.slice(0, 5).forEach((e) => note(e.slice(0, 300)));
    // put the player's own save back
    if (mem.mine) localStorage.setItem(KEY, mem.mine);
    else localStorage.removeItem(KEY);
    localStorage.removeItem(MEM + '-backup');
    sessionStorage.removeItem(MEM);
    note(mem.mine ? 'Your own save is back as it was.' : 'You had no save before, so the test save was removed.');
    Game.title();
    show(true);
  }

  // a test that was closed halfway: put the player's save back first
  const left = localStorage.getItem(MEM + '-backup');
  if (left && !sessionStorage.getItem(MEM)) {
    localStorage.setItem(KEY, left);
    localStorage.removeItem(MEM + '-backup');
  }
  addEventListener('load', () =>
    setTimeout(() => {
      const mem = JSON.parse(sessionStorage.getItem(MEM) || 'null');
      (mem && mem.lines && mem.lines.length ? partTwo(mem) : partOne()).catch((e) => {
        ok(false, 'The self-test itself broke: ' + e.stack);
        show(true);
      });
    }, 300),
  );
})();
