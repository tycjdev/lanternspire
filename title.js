/* Lanternspire: the start screen. Night, and the tower fills the screen. It is drawn pixel by pixel into a small
   buffer and scaled up. The camera climbs past dark windows, sees one lit window far above the clouds, and drifts back
   down to the party at the door. Every cleared floor lights a window, so the tower shows how far the player has climbed. */
(function (root) {
  const { floor, sin, cos, min, max, abs, hypot, round } = Math;
  const hash = (a, b, c = 0) => {
    let n = (a * 374761 + b * 668265 + c * 69069) | 0;
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  };
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
  const dith = (x, y) => BAYER[(y & 3) * 4 + (x & 3)];
  const ease = (t) => (t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t));
  const PH = 256,
    WH = 1180;
  const LIGHT_AT = 4.8,
    CLIMB = [LIGHT_AT + 1.2, LIGHT_AT + 10.2],
    HOLD = LIGHT_AT + 12.6,
    DOWN = LIGHT_AT + 19.5;

  // ---------- the heroes, small, painted with sprite.js ----------
  let heroCache = null;
  function heroFrames() {
    if (heroCache || !root.Spr) return heroCache;
    const out = {},
      s = 0.34;
    for (const job of ['warden', 'archer', 'lamp', 'bell', 'dancer', 'mender']) {
      const d = Spr.DEF[job],
        w = round(d.cell * s),
        P = new Spr.Painter(w, w, s, d.foot),
        pal = Spr.palette(job),
        fr = {};
      for (const [anim, n] of [
        ['idle', 4],
        ['walk', 8],
        ['win', 4],
      ]) {
        fr[anim] = [];
        for (let i = 0; i < n; i++) {
          // facing the tower door, three quarters away from the viewer
          const dir = job === 'dancer' && anim === 'walk' ? 4.4 : job === 'warden' ? 3.6 : 4.4 + (['archer', 'lamp', 'bell', 'mender'].indexOf(job) - 1.5) * 0.25;
          const px = Spr.draw(P, job, anim, anim === 'walk' ? i / n : i / n, dir, 12),
            img = new Uint8ClampedArray(w * w * 4);
          for (let p = 0; p < px.length; p += 4) shade(px, pal, p, img, job === 'mender' ? 0 : 1);
          fr[anim].push(img);
        }
      }
      out[job] = { w, fr };
    }
    return (heroCache = out);
  }
  // same lighting rule as sprite.js uses for its stills
  const KL = (() => {
    const l = [-0.5, 0.68, 0.53],
      n = hypot(...l);
    return l.map((v) => v / n);
  })();
  function shade(px, pal, i, img, soft) {
    const id = px[i],
      a = px[i + 3];
    if (!a) return;
    const nx = (px[i + 1] - 128) / 127,
      ny = (px[i + 2] - 128) / 127,
      nz = Math.sqrt(max(0, 1 - nx * nx - ny * ny)),
      l = nx * KL[0] + ny * KL[1] + nz * KL[2],
      s = a < 150 ? 0 : a < 220 ? 1 : l > 0.93 ? 4 : l > 0.66 ? 3 : l > (soft && id === 6 ? -0.25 : 0.18) ? 2 : 1,
      j = (s * 32 + id) * 4;
    img[i] = pal[j];
    img[i + 1] = pal[j + 1];
    img[i + 2] = pal[j + 2];
    img[i + 3] = 255;
  }

  // ---------- the world: sky, tower, forest. Built once per size and per number of floors cleared ----------
  function world(PW, cleared) {
    const W = PW,
      buf = new Uint8ClampedArray(W * WH * 3),
      gy = WH - 30,
      cx = W >> 1,
      tw = (y) => 14 + (y / WH) * 9;
    const put = (x, y, c) => {
      if (x < 0 || y < 0 || x >= W || y >= WH) return;
      const o = (y * W + x) * 3;
      buf[o] = c[0];
      buf[o + 1] = c[1];
      buf[o + 2] = c[2];
    };
    const SKY = [hex('#05040f'), hex('#0b0920'), hex('#151033'), hex('#211845'), hex('#2a1d4d')];
    for (let y = 0; y < WH; y++)
      for (let x = 0; x < W; x++) {
        // the sky deepens upward; the lower part glows a little purple over the forest
        const q = (y / WH) ** 1.6 * (SKY.length - 1) + dith(x, y) * 0.9,
          c = SKY[min(SKY.length - 1, floor(q))];
        put(x, y, c);
        const st = hash(x, y, 7);
        if (st > 0.9965 - (y > WH * 0.6 ? 0.003 : 0) && y < gy - 80) put(x, y, st > 0.9993 ? [230, 230, 255] : [150, 150, 200]);
      }
    // distant hills, then two rows of pines
    for (let x = 0; x < W; x++) {
      const h = gy - 46 - round(sin(x * 0.03) * 8 + sin(x * 0.011 + 2) * 12);
      for (let y = h; y < WH; y++) put(x, y, hex('#17132e'));
    }
    const pine = (px, py, h, c) => {
      for (let j = 0; j < h; j++) {
        const w = round((j / h) * h * 0.32) + (j % 4 === 3 ? -1 : 0);
        for (let i = -w; i <= w; i++) put(px + i, py - h + j, c);
      }
    };
    for (let i = 0; i < W / 6 + 4; i++) pine(round(i * 6 + hash(i, 1) * 5 - 4), gy - 6, 18 + round(hash(i, 2) * 14), hex('#120f25'));
    // the tower
    const top = (y) => cx - tw(y),
      STONE = [hex('#231d3a'), hex('#2b2446'), hex('#342c52'), hex('#3e3560')];
    for (let y = 0; y < gy; y++) {
      const w = tw(y);
      for (let x = floor(cx - w); x <= cx + w; x++) {
        const u = (x - (cx - w)) / (2 * w),
          row = floor(y / 4),
          brick = floor((x + (row % 2) * 4) / 8),
          seam = y % 4 === 0 || (x + (row % 2) * 4) % 8 === 0,
          lit = 1 - u, // the moon is up and to the left
          k = min(3, floor(lit * 2.4 + hash(brick, row, 3) * 0.9 + dith(x, y) * 0.4));
        put(x, y, seam ? STONE[max(0, k - 1)] : STONE[k]);
      }
      // a darker shadow line down the right side
      put(round(cx + w), y, hex('#15112a'));
    }
    // the door
    for (let y = gy - 16; y < gy; y++)
      for (let x = cx - 6; x <= cx + 6; x++) {
        const dx = x - cx,
          arch = y - (gy - 16) < 6 && hypot(dx, y - (gy - 10)) > 6;
        if (!arch) put(x, y, abs(dx) >= 5 || y === gy - 1 ? hex('#3e3560') : hex('#0a0814'));
      }
    // ground in front of the door
    for (let y = gy; y < WH; y++) for (let x = 0; x < W; x++) put(x, y, (x + y) % 7 === 0 ? hex('#1b1733') : hex('#141128'));
    return { W, buf, gy, cx, tw, windows: windows(gy, cx, tw, cleared) };
  }
  // one window per floor, low on the tower. Cleared floors are lit
  function windows(gy, cx, tw, cleared) {
    const out = [];
    for (let k = 1; k <= 34; k++) {
      const y = gy - 40 - (k - 1) * 22;
      if (y < 380) break;
      out.push({ k, x: cx + (k % 2 ? -5 : 5), y, lit: k <= cleared });
    }
    // far above the clouds, one window is lit. It is never explained
    out.push({ k: 0, x: cx + 2, y: 128, lit: 1, far: 1 });
    // a dark window where something looks out, then ducks
    out.push({ k: -1, x: cx - 4, y: 610, eyes: 1 });
    return out;
  }

  // ---------- one frame ----------
  let state = null;
  function render(o, t, PW, cleared) {
    const Wd = (o.wd && o.wd.W === PW && o.wd.cleared === cleared && o.wd) || (o.wd = { ...world(PW, cleared), cleared });
    const out = o.img || (o.img = new Uint8ClampedArray(PW * PH * 4));
    if (out.length !== PW * PH * 4) o.img = null;
    const img = o.img || (o.img = new Uint8ClampedArray(PW * PH * 4));
    const gy = Wd.gy,
      cx = Wd.cx,
      bottom = WH - PH,
      lit = t >= LIGHT_AT ? min(1, (t - LIGHT_AT) / 0.6) : 0;
    // the camera: waits at the door, climbs to the top, holds, and drifts back down
    let vy = bottom;
    if (t > CLIMB[0]) vy = bottom - (bottom - 0) * ease((t - CLIMB[0]) / (CLIMB[1] - CLIMB[0]));
    if (t > HOLD) vy = bottom * ease((t - HOLD) / (DOWN - HOLD));
    if (t > DOWN) vy = bottom;
    vy = round(vy);
    o.vy = vy;
    // the lantern, held up by Joma
    const party = cx - 22,
      lan = { x: party + 1, y: gy - 13 };
    const night = 0.62;
    for (let y = 0; y < PH; y++) {
      const wy = y + vy;
      for (let x = 0; x < PW; x++) {
        const s = (wy * PW + x) * 3,
          d = (y * PW + x) * 4;
        let r = Wd.buf[s],
          g = Wd.buf[s + 1],
          b = Wd.buf[s + 2];
        // the warm light of the lantern, the only warm light near the ground
        if (lit && abs(wy - lan.y) < 70) {
          const q = hypot(x - lan.x, (wy - lan.y) * 1.15);
          if (q < 64) {
            const k = (1 - q / 64) ** 2 * lit * (0.9 + 0.1 * sin(t * 13 + q * 0.2)) + (dith(x, wy) - 0.5) * 0.05;
            r += 190 * k;
            g += 110 * k;
            b += 40 * k;
          }
        }
        img[d] = r * (lit ? 1 : night);
        img[d + 1] = g * (lit ? 1 : night);
        img[d + 2] = b * (lit ? 1 : night);
        img[d + 3] = 255;
      }
    }
    const px = (x, y, c, a = 1) => {
      y -= vy;
      if (x < 0 || y < 0 || x >= PW || y >= PH) return;
      const d = (y * PW + x) * 4;
      img[d] += (c[0] - img[d]) * a;
      img[d + 1] += (c[1] - img[d + 1]) * a;
      img[d + 2] += (c[2] - img[d + 2]) * a;
    };
    // windows
    for (const w of Wd.windows) {
      if (w.y < vy - 10 || w.y > vy + PH + 10) continue;
      const on = w.lit,
        fl = on ? 0.85 + 0.15 * sin(t * 3 + w.k) : 0;
      for (let j = -3; j <= 2; j++)
        for (let i = -1; i <= 1; i++) {
          const arch = j === -3 && i !== 0;
          if (arch) continue;
          px(w.x + i, w.y + j, on ? (j < 0 ? hex('#ffe9a8') : hex('#ffc256')) : hex('#08060f'));
        }
      if (on) {
        // a soft glow around a lit window
        for (let j = -7; j <= 6; j++)
          for (let i = -6; i <= 6; i++) {
            const q = hypot(i, j * 0.9);
            if (q > 2 && q < 7) px(w.x + i, w.y + j, [255, 190, 90], ((1 - q / 7) ** 2 * 0.5 + (dith(i + 9, j + 9) - 0.5) * 0.08) * fl);
          }
      }
      // something with eyes looks out as the camera climbs past, then ducks
      if (w.eyes) {
        const e = t - (CLIMB[0] + 2.6);
        if (e > 0 && e < 1.1) {
          const dy = e > 0.7 ? round((e - 0.7) * 10) : 0;
          if (dy < 3) {
            px(w.x - 1, w.y - 1 + dy, [255, 214, 90]);
            px(w.x + 1, w.y - 1 + dy, [255, 214, 90]);
          }
        }
      }
    }
    // clouds drift across the middle of the tower, in front of it
    const cy0 = 330;
    if (vy < cy0 + 90 && vy + PH > cy0 - 90)
      for (let y = max(0, cy0 - 80 - vy); y < min(PH, cy0 + 80 - vy); y++) {
        const wy = y + vy;
        for (let x = 0; x < PW; x++) {
          const u = x * 0.035 + t * 0.06,
            n = (sin(u * 1.3 + wy * 0.05) + sin(u * 0.7 - wy * 0.09 + 1.7) + sin(u * 2.9 + wy * 0.13)) / 3,
            band = 1 - abs(wy - cy0) / 80,
            k = n * 0.6 + band * 0.9 - 0.35;
          if (k > 0.12 + dith(x, wy) * 0.25) {
            const d = (y * PW + x) * 4,
              c = k > 0.5 ? [70, 62, 110] : k > 0.3 ? [52, 45, 88] : [38, 32, 68];
            img[d] = c[0];
            img[d + 1] = c[1];
            img[d + 2] = c[2];
          }
        }
      }
    // the party at the door. Liam is already heading in, alone
    const H = heroFrames();
    if (H && gy + 6 > vy && gy - 30 < vy + PH) {
      const spots = { warden: party, archer: party - 9, lamp: party - 17, bell: party + 8, mender: party - 26, dancer: party + 16 };
      const walk = clamp((t - (HOLD + 2)) / (DOWN - HOLD), 0, 1);
      for (const job of ['mender', 'lamp', 'archer', 'warden', 'bell', 'dancer']) {
        const h = H[job];
        let x = spots[job],
          y = gy + 1,
          f = h.fr.idle[floor(t * 3 + job.length) % h.fr.idle.length];
        if (job === 'dancer') {
          x = round(spots.dancer + (cx - 8 - spots.dancer) * walk);
          if (walk > 0 && walk < 1) f = h.fr.walk[floor(t * 9) % h.fr.walk.length];
        }
        if (job === 'mender') y -= 1 + round(sin(t * 2) * 0.6);
        blit(img, PW, f, h.w, x - (h.w >> 1), y - vy - h.w + 4, lit ? 1 : 0.45);
      }
      // the lantern itself
      if (lit) for (let j = -2; j <= 1; j++) for (let i = -1; i <= 1; i++) px(lan.x + i, lan.y + j, abs(i) + abs(j) < 2 ? [255, 246, 200] : [255, 190, 80]);
      else px(lan.x, lan.y, [80, 60, 40]);
    }
    return img;
  }
  const clamp = (v, a, b) => max(a, min(b, v));
  function blit(img, PW, src, w, x0, y0, k) {
    for (let y = 0; y < w; y++)
      for (let x = 0; x < w; x++) {
        const s = (y * w + x) * 4;
        if (!src[s + 3]) continue;
        const X = x0 + x,
          Y = y0 + y;
        if (X < 0 || Y < 0 || X >= PW || Y >= PH) continue;
        const d = (Y * PW + X) * 4;
        img[d] = src[s] * k;
        img[d + 1] = src[s + 1] * k;
        img[d + 2] = src[s + 2] * k;
      }
  }

  // ---------- the page side ----------
  let cv, g, t = 0, on = false, started = false, opts = {}, sawIntro = false, fired = {};
  function size() {
    if (!cv) return;
    const asp = innerWidth / innerHeight,
      PW = clamp(round(PH * asp), 110, 480);
    cv.width = PW;
    cv.height = PH;
    state = state || {};
    state.PW = PW;
  }
  function start(canvas, o) {
    cv = canvas;
    g = cv.getContext('2d');
    opts = o || {};
    on = true;
    fired = {};
    state = {};
    size();
    // the first time, wait for a tap so the music can start with the picture
    started = sawIntro;
    t = sawIntro ? DOWN + 1 : 0;
    const skip = document.getElementById('skipin');
    if (skip) skip.textContent = sawIntro ? '' : 'Tap anywhere to begin';
    const go = () => {
      if (started) return;
      started = true;
      t = 0;
      sawIntro = true;
      if (root.Snd) {
        Snd.wake();
        Snd.music('opening', true);
      }
      if (skip) skip.textContent = 'Tap to skip';
    };
    cv.onclick = go;
    if (skip) skip.onclick = () => (started ? skipTo() : go());
    if (sawIntro) {
      opts.onLight && opts.onLight();
      opts.onDone && opts.onDone();
      fired = { light: 1, done: 1 };
    }
  }
  function skipTo() {
    t = DOWN + 1;
  }
  function frame(dt) {
    if (!on || !cv || !state) return;
    if (started) t += dt;
    if (t >= LIGHT_AT && !fired.light) {
      fired.light = 1;
      opts.onLight && opts.onLight();
    }
    if (t >= DOWN && !fired.done) {
      fired.done = 1;
      opts.onDone && opts.onDone();
      const skip = document.getElementById('skipin');
      if (skip) skip.textContent = '';
    }
    const img = render(state, started ? t : 0, state.PW, opts.cleared || 0);
    const im = g.createImageData(state.PW, PH);
    im.data.set(img);
    g.putImageData(im, 0, 0);
  }
  root.Title = {
    start,
    frame,
    resize: size,
    skip: () => skipTo(),
    stop: () => (on = false),
    render: (t, PW, cleared) => render({}, t, PW, cleared),
    PH,
    times: { LIGHT_AT, CLIMB, HOLD, DOWN },
    // where the party stands on screen once the camera is back down, as parts of the canvas
    partyBox: () => ({ top: (PH - 60) / PH, bottom: (PH - 24) / PH }),
  };
})(typeof window !== 'undefined' ? window : globalThis);
