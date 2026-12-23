/* Lanternspire: all sound is made here as it plays. The sound engine and instruments come from Lanternguard;
   the six songs are new and written for this game: an opening with a band, a warm camp tune, a climbing piece that
   grows with the danger, a boss song, a short fanfare for a cleared floor, and a gentle one for a worn-out party. */
(function () {
  let ac,
    out,
    wet,
    noise,
    on = { sfx: true, music: true },
    mode = null,
    step = 0,
    next = 0,
    heat = 0,
    bus;
  const hz = (n) => 440 * 2 ** ((n - 69) / 12);
  function wake() {
    if (ac) {
      if (ac.state === 'suspended') ac.resume();
      return;
    }
    try {
      ac = new AudioContext();
    } catch {
      return;
    }
    out = ac.createDynamicsCompressor();
    out.connect(ac.destination);
    bus = ac.createGain();
    bus.gain.value = 0.8;
    bus.connect(out);
    wet = ac.createDelay(1);
    wet.delayTime.value = 0.29;
    const fb = ac.createGain(),
      lp = ac.createBiquadFilter(),
      w = ac.createGain();
    fb.gain.value = 0.36;
    w.gain.value = 0.3;
    lp.frequency.value = 2100;
    wet.connect(lp).connect(fb).connect(wet);
    lp.connect(w).connect(bus);
    noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    setInterval(tick, 50);
  }
  function note(f, t, d, v, type = 'triangle', o = {}) {
    const s = ac.createOscillator(),
      g = ac.createGain();
    s.type = type;
    s.frequency.setValueAtTime(f, t);
    if (o.to) s.frequency.exponentialRampToValueAtTime(o.to, t + d);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v, t + (o.a || 0.006));
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    let n = s;
    if (o.lp) {
      const q = ac.createBiquadFilter();
      q.frequency.value = o.lp;
      n.connect(q);
      n = q;
    }
    n.connect(g).connect(o.bus || out);
    if (o.wet) g.connect(wet);
    s.start(t);
    s.stop(t + d + 0.02);
  }
  function hiss(t, d, v, f, q = 1, type = 'bandpass', o = {}) {
    const s = ac.createBufferSource(),
      b = ac.createBiquadFilter(),
      g = ac.createGain();
    s.buffer = noise;
    s.loop = true;
    b.type = type;
    b.frequency.setValueAtTime(f, t);
    if (o.to) b.frequency.exponentialRampToValueAtTime(o.to, t + d);
    b.Q.value = q;
    g.gain.setValueAtTime(v, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    s.connect(b)
      .connect(g)
      .connect(o.bus || out);
    s.start(t, Math.random());
    s.stop(t + d + 0.02);
  }
  // The score: six new songs, written for Lanternspire. Nothing here comes from Lanternguard's music.
  // Each bar: ch = broken chords (low to high, 5 notes), mel = [beat, note, length in beats]. 8 bars make a section.
  const C = {
    Dm: [38, 50, 57, 62, 65],
    Bb: [34, 46, 53, 58, 62],
    F: [41, 53, 57, 60, 65],
    C: [36, 48, 55, 60, 64],
    Gm: [43, 55, 58, 62, 67],
    A: [45, 57, 61, 64, 69],
    Asus: [45, 57, 62, 64, 69],
    Am: [45, 57, 60, 64, 69],
    G: [43, 55, 59, 62, 67],
    D: [38, 50, 57, 62, 66],
    DF: [42, 50, 57, 62, 66],
    Em: [40, 52, 59, 64, 67],
    Bm: [47, 54, 59, 62, 66],
    Cmaj7: [36, 48, 55, 59, 64],
    B: [47, 54, 59, 63, 66],
    B7: [47, 51, 57, 59, 63],
    FA: [45, 53, 57, 60, 65],
    E: [40, 52, 56, 59, 64],
    Esus: [40, 52, 57, 59, 64],
  };
  const ch = (...k) => k.map((q) => (Array.isArray(q) ? q.map((x) => C[x]) : [C[q]]));
  const M = (s) =>
    s.split('|').map((bar) =>
      bar
        .trim()
        .split(/\s+/)
        .filter(Boolean)
        .reduce(
          (o, tok) => {
            const [n, d] = tok.split(':'),
              len = +d;
            if (n !== 'r') o.out.push([o.b, NOTE(n), len]);
            o.b += len;
            return o;
          },
          { b: 0, out: [] },
        ).out,
    );
  const NOTE = (s) => {
    const m = /^([A-G])(#|b)?(\d)$/.exec(s),
      base = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1]];
    return 12 * (+m[3] + 1) + base + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
  };
  // "Lanternspire", the opening: one quiet piano line in the dark, then the band when the lantern lights
  const OPEN = {
    bpm: 120,
    form: ['i', 'a', 'b', 'c', 'b'],
    i: {
      ch: ch('Dm', 'Bb', 'F', 'C', 'Dm', 'Bb', 'Gm', 'A'),
      mel: M('D5:1.5 E5:0.5 F5:1 A5:1 | G5:1.5 F5:0.5 D5:2 | C5:1 F5:1 A5:1.5 G5:0.5 | E5:3 C5:1 | D5:1 F5:1 A5:1 D6:1 | C6:1.5 Bb5:0.5 A5:1 F5:1 | G5:1 Bb5:1 A5:1 G5:1 | A5:4'),
    },
    a: {
      ch: ch('Dm', 'Bb', 'F', 'C', 'Dm', 'Bb', 'Gm', 'A'),
      mel: M('D5:1.5 E5:0.5 F5:1 A5:1 | G5:1.5 F5:0.5 D5:2 | C5:1 F5:1 A5:1.5 G5:0.5 | E5:3 C5:1 | D5:1 F5:1 A5:1 D6:1 | C6:1.5 Bb5:0.5 A5:1 F5:1 | G5:1 Bb5:1 A5:1 G5:1 | A5:2 E5:1 C#5:1'),
    },
    b: {
      ch: ch('Bb', 'C', 'Am', 'Dm', 'Gm', 'C', 'F', ['Asus', 'A']),
      mel: M('F5:0.5 G5:0.5 A5:1 Bb5:1.5 A5:0.5 | G5:1 E5:1 C6:2 | A5:1.5 G5:0.5 E5:1 C5:1 | D5:3 F5:0.5 G5:0.5 | Bb5:1.5 A5:0.5 G5:1 D6:1 | C6:1 Bb5:0.5 A5:0.5 G5:2 | A5:1.5 Bb5:0.5 C6:1 F6:1 | E6:2 C#6:1 A5:1'),
    },
    c: {
      ch: ch('Bb', 'FA', 'Gm', 'Dm', 'Bb', 'C', 'Dm', 'A'),
      mel: M('D6:2 C6:1 Bb5:1 | A5:4 | Bb5:2 A5:1 G5:1 | F5:4 | D5:1 F5:1 Bb5:1 D6:1 | E6:2 C6:2 | D6:1.5 C6:0.5 A5:1 F5:1 | E5:4'),
    },
  };
  // "Hearthside", camp: warm and easy, with a little bounce so it never drags
  const CAMP = {
    bpm: 92,
    form: ['a', 'b', 'c', 'd'],
    a: {
      ch: ch('G', 'DF', 'Em', 'C', 'G', 'Bm', 'C', 'D'),
      mel: M('B4:1 D5:1 G5:1.5 F#5:0.5 | E5:1 D5:2 A4:1 | B4:1 E5:1 G5:1 A5:1 | G5:3 E5:1 | D5:1.5 B4:0.5 D5:1 G5:1 | F#5:1.5 E5:0.5 D5:1 B4:1 | C5:1 E5:1 A5:1.5 G5:0.5 | F#5:2 A5:1 D5:1'),
    },
    b: {
      ch: ch('G', 'DF', 'Em', 'C', 'G', 'Bm', 'C', ['D', 'D']),
      mel: M('B5:1 A5:0.5 G5:0.5 D5:2 | E5:1 F#5:1 A5:2 | G5:1.5 F#5:0.5 E5:1 B4:1 | C5:1 E5:1 G5:2 | B5:1.5 A5:0.5 G5:1 B5:1 | A5:2 F#5:1 D5:1 | E5:1 G5:1 C6:1 B5:1 | A5:3 r:1'),
    },
    c: {
      ch: ch('C', 'D', 'Bm', 'Em', 'Am', 'D', 'G', 'G'),
      mel: M('E5:2 G5:2 | F#5:2 A5:2 | B5:3 A5:1 | G5:4 | A5:1 G5:1 E5:1 C5:1 | D5:1 E5:1 F#5:1 A5:1 | G5:4 | r:2 D5:1 B4:1'),
    },
    d: {
      ch: ch('G', 'DF', 'Em', 'C', 'G', 'Bm', 'C', 'D'),
      mel: M('B4:1 D5:1 G5:1.5 F#5:0.5 | E5:1 D5:2 A4:1 | B4:1 E5:1 G5:1 A5:1 | B5:3 G5:1 | D5:1.5 B4:0.5 D5:1 G5:1 | F#5:1.5 E5:0.5 D5:1 B4:1 | C5:1 E5:1 A5:1.5 B5:0.5 | G5:4'),
    },
  };
  // "Up the Dark Stair", the climb: curious and careful. It builds as the oil runs low and in fights
  const CLIMB = {
    bpm: 100,
    form: ['a', 'b', 'c', 'a', 'd'],
    a: {
      ch: ch('Em', 'C', 'Am', 'B', 'Em', 'G', 'Am', 'B'),
      mel: M('B4:1.5 G4:0.5 E5:2 | D5:1 C5:0.5 B4:0.5 G4:2 | A4:1 C5:1 E5:1 D5:1 | D#5:3 B4:1 | E5:1 G5:1 F#5:1 E5:1 | D5:2 B4:2 | C5:1 E5:1 A5:1 G5:1 | F#5:4'),
    },
    b: {
      ch: ch('C', 'G', 'Am', 'Em', 'C', 'G', 'Am', 'B7'),
      mel: M('G5:2 E5:1 G5:1 | D5:2 B4:2 | C5:1 E5:1 A5:2 | G5:3 r:1 | E5:1 G5:1 C6:1.5 B5:0.5 | A5:1 G5:1 D5:2 | E5:1 F#5:1 G5:1 A5:1 | B5:4'),
    },
    c: {
      ch: ch('Cmaj7', 'Bm', 'Am', 'B', 'Cmaj7', 'Bm', 'Am', 'B7'),
      mel: M('r:2 E4:1 G4:1 | F#4:3 D4:1 | A4:2 C5:1 B4:1 | D#5:4 | r:2 G4:1 B4:1 | A4:3 F#4:1 | C5:1.5 B4:0.5 A4:1 F#4:1 | B4:4'),
    },
    d: {
      ch: ch('Em', 'C', 'Am', 'B', 'Em', 'C', 'Am', 'B7'),
      mel: M('E5:0.5 F#5:0.5 G5:1 B5:2 | A5:1 G5:0.5 F#5:0.5 E5:2 | A5:1 C6:1 B5:1 A5:1 | B5:2 F#5:2 | G5:1 B5:1 E6:1.5 D6:0.5 | C6:2 G5:2 | A5:1 C6:1 B5:1 A5:1 | B5:4'),
    },
  };
  // "The Wickwarden", the boss: the full band, fast and loud
  const BOSS = {
    bpm: 144,
    form: ['a', 'b', 'a', 'c'],
    a: {
      ch: ch('Dm', 'Dm', 'Bb', 'C', 'Dm', 'F', 'Gm', 'A'),
      mel: M('D5:0.5 D5:0.5 F5:1 A5:1 G5:1 | F5:1 E5:0.5 D5:0.5 A4:2 | Bb4:1 D5:1 F5:1 Bb5:1 | A5:2 G5:1 E5:1 | D5:0.5 F5:0.5 A5:1 D6:1.5 C6:0.5 | A5:1 F5:1 C6:2 | Bb5:1 A5:1 G5:1 F5:1 | E5:2 C#5:1 A4:1'),
    },
    b: {
      ch: ch('Bb', 'C', 'Dm', 'Dm', 'Bb', 'C', ['A', 'A'], 'A'),
      mel: M('F5:1 G5:1 A5:2 | G5:1 A5:1 C6:2 | D6:3 C6:1 | A5:4 | F5:1 G5:1 Bb5:2 | C6:1 D6:1 E6:2 | C#6:2 E6:2 | A6:4'),
    },
    c: {
      ch: ch('Gm', 'Gm', 'Dm', 'Dm', 'Bb', 'C', 'A', 'A'),
      mel: M('G5:2 Bb5:2 | D6:2 C6:1 Bb5:1 | A5:2 F5:2 | D5:4 | Bb5:1 A5:1 G5:1 F5:1 | E5:1 G5:1 C6:2 | C#6:2 A5:2 | E5:2 A5:2'),
    },
  };
  // "One Floor Higher", floor cleared: short, bright, once
  const CLEAR = {
    bpm: 132,
    once: 1,
    form: ['a'],
    a: {
      ch: ch('F', 'Bb', 'C', 'F', 'Dm', 'Bb', 'C', 'F'),
      mel: M('C5:0.5 F5:0.5 A5:1 C6:2 | Bb5:1 A5:0.5 G5:0.5 F5:2 | G5:1 A5:1 Bb5:1 G5:1 | A5:1 C6:1 F6:2 | D6:1.5 C6:0.5 A5:1 F5:1 | Bb5:1.5 A5:0.5 G5:1 F5:1 | E5:1 G5:1 C6:1 E6:1 | F6:4'),
    },
  };
  // "Back at Camp", worn out: gentle, and turning hopeful by the end
  const WORN = {
    bpm: 76,
    form: ['a', 'b'],
    a: {
      ch: ch('Am', 'F', 'C', 'G', 'Am', 'F', 'Dm', 'Esus'),
      mel: M('E5:2 D5:1 C5:1 | C5:2 A4:2 | G4:1 C5:1 E5:1.5 D5:0.5 | D5:4 | E5:1 A5:1 G5:1 E5:1 | F5:2 E5:1 C5:1 | D5:1 F5:1 A5:1 G5:1 | E5:4'),
    },
    b: {
      ch: ch('F', 'G', 'Em', 'Am', 'F', 'G', 'C', 'C'),
      mel: M('A5:2 G5:1 F5:1 | G5:2 D5:2 | E5:1 G5:1 B5:1.5 A5:0.5 | A5:4 | A5:1.5 G5:0.5 F5:1 E5:1 | D5:1 E5:1 F5:1 G5:1 | E5:2 G5:2 | C6:4'),
    },
  };

  // A piano made from scratch: each key is a stack of slightly stretched overtones on two strings a hair out of tune, bright at first, then mellow.
  const RATE = 32000,
    keys = {};
  let mg, room, amp;
  function key(n) {
    const k = Math.round(n / 3) * 3;
    if (!keys[k]) {
      const f = hz(k),
        len = Math.floor(RATE * (k > 84 ? 2 : k > 60 ? 3.2 : 4.2)),
        buf = ac.createBuffer(1, len, RATE),
        d = buf.getChannelData(0),
        base = 3.4 * 2 ** ((60 - k) / 22);
      let top = 0;
      for (let h = 1; h <= 14; h++) {
        const F = f * h * Math.sqrt(1 + 0.00035 * h * h);
        if (F > 13000) break;
        const amp = (Math.abs(Math.sin((Math.PI * h) / 8.3)) / h ** 1.25) * Math.exp((-h * Math.max(0, k - 60)) / 160),
          dec = Math.exp(-1 / ((RATE * base) / (1 + h * 0.55))),
          dec2 = Math.exp(-1 / ((RATE * base * 2.2) / (1 + h * 0.4)));
        [
          [-0.00022, 0.55, dec],
          [0.00026, 0.45, dec2],
        ].forEach(([det, mix, q]) => {
          const w = (2 * Math.PI * F * (1 + det)) / RATE,
            c = 2 * Math.cos(w);
          let y1 = Math.sin(-w),
            y2 = Math.sin(-2 * w),
            e = amp * mix;
          for (let i = 0; i < len; i++) {
            const y = c * y1 - y2;
            y2 = y1;
            y1 = y;
            d[i] += y * e;
            e *= q;
          }
        });
      }
      let lp = 0;
      for (let i = 0; i < RATE * 0.03; i++) {
        lp += (Math.random() * 2 - 1 - lp) * 0.12;
        d[i] += lp * 0.22 * (1 - i / (RATE * 0.03));
      }
      for (let i = 0; i < len; i++) {
        d[i] *= Math.min(1, i / 60) * Math.min(1, (len - i) / 4000);
        top = Math.max(top, Math.abs(d[i]));
      }
      for (let i = 0; i < len; i++) d[i] /= top;
      keys[k] = buf;
    }
    return [keys[k], 2 ** ((n - k) / 12)];
  }
  function hall() {
    mg = ac.createGain();
    mg.gain.value = 0;
    mg.connect(bus);
    amp = ac.createWaveShaper();
    const cv = new Float32Array(1025);
    for (let i = 0; i < 1025; i++) cv[i] = Math.tanh((i / 512 - 1) * 5);
    amp.curve = cv;
    amp.oversample = '2x';
    const cab = ac.createBiquadFilter(),
      cut = ac.createBiquadFilter(),
      ag = ac.createGain();
    cab.type = 'lowpass';
    cab.frequency.value = 3100;
    cut.type = 'highpass';
    cut.frequency.value = 110;
    ag.gain.value = 0.085;
    amp.connect(cab).connect(cut).connect(ag).connect(mg);
    room = ac.createConvolver();
    const len = Math.floor(ac.sampleRate * 2.6),
      ir = ac.createBuffer(2, len, ac.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = ir.getChannelData(c);
      let lp = 0;
      for (let i = 0; i < len; i++) {
        const x = i / len;
        lp += (Math.random() * 2 - 1 - lp) * (0.5 - 0.4 * x);
        d[i] = lp * (1 - x) ** 2.6 * Math.min(1, i / 500);
      }
    }
    room.buffer = ir;
    const w = ac.createGain();
    w.gain.value = 0.5;
    room.connect(w).connect(mg);
    for (let k = 33, i = 0; k <= 102; k += 3, i++) setTimeout(() => key(k), 40 + i * 25);
  }
  function piano(n, t, d, v) {
    const [buf, r] = key(n),
      s = ac.createBufferSource(),
      g = ac.createGain(),
      q = ac.createBiquadFilter(),
      p = ac.createStereoPanner();
    t = Math.max(ac.currentTime, t + (Math.random() - 0.4) * 0.012);
    v *= 0.92 + Math.random() * 0.16;
    s.buffer = buf;
    s.playbackRate.value = r;
    q.frequency.value = 900 + v * 14000;
    p.pan.value = Math.max(-0.5, Math.min(0.5, (n - 64) / 50));
    g.gain.setValueAtTime(v, t);
    g.gain.setValueAtTime(v, t + d);
    g.gain.setTargetAtTime(0, t + d, 0.16);
    s.connect(q).connect(g).connect(p);
    p.connect(mg);
    p.connect(room);
    s.start(t);
    s.stop(t + d + 1);
  }
  function strings(n, t, d, v, lp = 1500, a = 0.35) {
    const g = ac.createGain(),
      q = ac.createBiquadFilter(),
      vib = ac.createOscillator(),
      vg = ac.createGain();
    q.frequency.value = lp;
    q.Q.value = 0.3;
    vib.frequency.value = 5.1 + Math.random() * 0.5;
    vg.gain.setValueAtTime(0, t);
    vg.gain.linearRampToValueAtTime(hz(n) * 0.0045, t + Math.min(d, 0.7));
    vib.connect(vg);
    vib.start(t);
    vib.stop(t + d + 0.9);
    [-0.0035, 0.0003, 0.0038].forEach((x) => {
      const o = ac.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = hz(n) * (1 + x);
      vg.connect(o.frequency);
      o.connect(q);
      o.start(t);
      o.stop(t + d + 0.9);
    });
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(v, t + Math.min(a, d * 0.6));
    g.gain.setValueAtTime(v, t + Math.max(d - 0.05, Math.min(a, d * 0.6)));
    g.gain.setTargetAtTime(0, t + d, 0.16);
    q.connect(g);
    g.connect(mg);
    g.connect(room);
  }
  function drum(t, v) {
    note(92, t, 0.55, v, 'sine', { to: 48, bus: mg, a: 0.004 });
    hiss(t, 0.09, v * 0.35, 260, 0.7, 'lowpass', { bus: room });
  }


  function tick() {
    if (!mg) hall();
    if (mg.on !== on.music) {
      mg.on = on.music;
      mg.gain.setTargetAtTime(on.music ? 0.6 : 0, ac.currentTime, 0.15);
    }
    if (!mode || !on.music || ac.state !== 'running') {
      next = ac.currentTime + 0.1;
      return;
    }
    while (next < ac.currentTime + 0.16) {
      const [S, play1] = SONGS[mode],
        n = step++,
        e = n % 16,
        bar = Math.floor(n / 16),
        len = S.form.length * 8;
      // a song marked once plays its form and then rests
      if (S.once && bar >= len) {
        mode = null;
        return;
      }
      const sec = S.form[Math.floor(bar / 8) % S.form.length],
        pass = Math.floor(bar / len),
        P = S[sec],
        cs = P.ch[bar % 8],
        c = cs[e >= 8 && cs[1] ? 1 : 0];
      let six = 60 / S.bpm / 4;
      if (S.bpm < 100 && bar % 8 === 7 && e > 7) six *= 1 + (e - 7) * 0.014;
      play1(
        e,
        bar,
        c,
        P.mel[bar % 8].filter((m) => m[0] * 4 === e),
        sec,
        next,
        six,
        pass,
      );
      next += six;
    }
  }
  // the band for the opening: overdriven guitar (root, fifth, octave), picked bass and drums
  function guitar(n, t, d, v) {
    const g = ac.createGain(),
      q = ac.createBiquadFilter();
    q.frequency.value = d < 0.15 ? 900 : 3400;
    [0, 7, 12].forEach((x, i) => {
      const o = ac.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = hz(n + x) * (1 + (i - 1) * 0.0016);
      o.connect(q);
      o.start(t);
      o.stop(t + d + 0.08);
    });
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(v, t + 0.004);
    g.gain.setValueAtTime(v, t + d * 0.7);
    g.gain.linearRampToValueAtTime(0, t + d + 0.05);
    q.connect(g).connect(amp);
  }
  function bass(n, t, d, v) {
    note(hz(n), t, d, v, 'sawtooth', { bus: mg, lp: 620, a: 0.004 });
    note(hz(n), t, d, v * 0.8, 'sine', { bus: mg, a: 0.004 });
  }
  const kick = (t, v) => {
      note(125, t, 0.2, v, 'sine', { to: 46, bus: mg, a: 0.002 });
      hiss(t, 0.015, v * 0.3, 3000, 0.8, 'bandpass', { bus: mg });
    },
    snare = (t, v) => {
      hiss(t, 0.16, v, 2600, 0.4, 'bandpass', { bus: mg });
      hiss(t, 0.1, v * 0.35, 2600, 0.4, 'bandpass', { bus: room });
      note(205, t, 0.1, v * 0.8, 'triangle', { to: 165, bus: mg, a: 0.002 });
    },
    hat = (t, v, d = 0.035) => hiss(t, d, v, 8500, 0.7, 'highpass', { bus: mg }),
    crash = (t, v) => hiss(t, 1.5, v, 5200, 0.3, 'highpass', { bus: mg });
  function brass(n, t, d, v) {
    const g = ac.createGain(),
      q = ac.createBiquadFilter();
    q.Q.value = 0.8;
    q.frequency.setValueAtTime(500, t);
    q.frequency.linearRampToValueAtTime(3600, t + 0.05);
    q.frequency.setTargetAtTime(1900, t + 0.06, 0.15);
    [-0.002, 0.002].forEach((x) => {
      const o = ac.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = hz(n) * (1 + x);
      o.connect(q);
      o.start(t);
      o.stop(t + d + 0.3);
    });
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(v, t + 0.022);
    g.gain.setTargetAtTime(v * 0.7, t + 0.05, 0.12);
    g.gain.setTargetAtTime(0, t + d, 0.05);
    q.connect(g);
    g.connect(mg);
    g.connect(room);
  }
  const bell = (n, t, v) => {
    note(hz(n), t, 0.9, v, 'sine', { bus: mg, a: 0.002 });
    note(hz(n) * 2.76, t, 0.25, v * 0.35, 'sine', { bus: mg, a: 0.002 });
  };
  // ---------- how each song is played ----------
  const L4 = (d, six) => d * six * 4;
  // the opening: piano alone for three bars, then the band comes in as the lantern lights
  function openStep(e, bar, c, mel, sec, t, six, pass) {
    const b = bar % 8,
      alone = sec === 'i' && b < 3,
      big = sec === 'b' || sec === 'c',
      low = c[0] < 36 ? c[0] + 12 : c[0],
      fill = b === 7 && e > 7;
    if (alone) {
      mel.forEach(([, n, d]) => piano(n, t, L4(d, six) + 0.3, 0.22));
      if (e === 0) piano(c[0] + 12, t, six * 16, 0.08);
      return;
    }
    if (sec === 'i' && b === 3 && e === 0) crash(t, 0.13);
    // the band: kick, snare, hats, picked bass and driving guitar
    if (e === 0 || e === 6 || e === 8 || (big && e === 14)) kick(t, 0.3);
    if (e === 4 || e === 12 || (fill && e % 2 === 0)) snare(t, fill && e !== 12 ? 0.12 : 0.2);
    if (e % 2 === 0) hat(t, e % 4 === 2 ? 0.06 : 0.035);
    if (e === 0 && b % 4 === 0) crash(t, big ? 0.1 : 0.07);
    if (e % 2 === 0) bass(low - (low > 45 ? 12 : 0) + (e === 14 && !big ? 7 : 0), t, six * 1.9, 0.13);
    if (big) {
      if (e % 2 === 0) guitar(low, t, six * 1.6, 0.22);
    } else if (e === 0 || e === 6 || e === 12) guitar(low, t, six * (e === 12 ? 3.6 : 5.4), 0.27);
    // running piano and a string pad keep it moving
    if (e % 2 === 0) piano(c[[1, 3, 4, 2, 3, 4, 3, 4][e / 2]] + 12, t, six * 2, big ? 0.12 : 0.09);
    if (e === 0) [c[2], c[3], c[4]].forEach((n) => strings(n + (big ? 12 : 0), t, six * 16, big ? 0.012 : 0.009, 2000, 0.25));
    mel.forEach(([, n, d]) => {
      const L = L4(d, six);
      strings(n, t, L, big ? 0.032 : 0.026, 4200, 0.03);
      piano(n, t, L, big ? 0.28 : 0.23);
      if (big) {
        piano(n - 12, t, L, 0.15);
        brass(n - 12, t, L, 0.03);
      }
    });
  }
  // camp: a rolling left hand, a singing right hand and a soft groove. Each section changes the colour a little
  function campStep(e, bar, c, mel, sec, t, six, pass) {
    const b = bar % 8,
      full = sec === 'b' || sec === 'd',
      swell = 1 + Math.sin((b / 7) * Math.PI) * 0.15;
    // the left hand
    const pat = sec === 'c' ? [0, 2, 3, 4, 3, 2, 1, 2] : [0, 1, 2, 3, 4, 3, 2, 3];
    if (e % 2 === 0) piano(c[pat[e / 2]] + (e === 0 ? 0 : 0), t, six * (e ? 4 : 12), (e ? 0.085 : 0.16) * swell);
    if (full && e % 2 === 1 && e % 4 === 3) piano(c[3] + 12, t, six * 1.5, 0.05);
    // a gentle heartbeat of a drum and a shaker, so it never feels sleepy
    if (sec !== 'a' || pass > 0) {
      if (e === 0 || e === 10) drum(t, 0.1);
      if (e % 4 === 2) hiss(t, 0.05, 0.012, 6500, 0.8, 'highpass', { bus: mg });
    }
    if (e === 0 && sec !== 'a') [c[0] + 12, c[2], c[4]].forEach((n) => strings(n, t, six * 16, 0.01 * swell, 1300, 0.6));
    mel.forEach(([, n, d]) => {
      const L = L4(d, six);
      piano(n + (pass % 2 && sec === 'a' ? 12 : 0), t, L + 0.2, 0.24 * swell);
      if (full) strings(n - 12, t, L, 0.012, 2200, 0.12);
      if (sec === 'd') piano(n - 12, t, L, 0.09);
    });
    // a little bell on the last bar of each section
    if (b === 7 && (e === 8 || e === 12)) bell(c[4] + 12, t, 0.03);
  }
  // the climb: a ticking piano figure that never quite rests. Heat (danger, low oil) brings in pulse and strings
  function climbStep(e, bar, c, mel, sec, t, six, pass) {
    const h = heat,
      b = bar % 8,
      fig = sec === 'c' ? [0, 2, 1, 2, 3, 2, 1, 2] : [1, 3, 2, 3, 4, 3, 2, 3];
    if (e % 2 === 0) piano(c[fig[e / 2]] + (pass % 2 ? 12 : 0), t, six * 2.2, e % 8 === 0 ? 0.13 : 0.08);
    if (e === 0) {
      piano(c[0], t, six * 14, 0.17);
      strings(c[0] + 12, t, six * 16, 0.009 + h * 0.012, 700 + h * 900, 0.5);
    }
    // a low pulse that gets busier as the danger rises
    if (e === 0 || e === 8 || (h > 0.35 && (e === 6 || e === 14)) || (h > 0.65 && e % 4 === 2)) drum(t, 0.1 + h * 0.08);
    if (h > 0.3 && e % 2 === 1) strings(c[1 + (e % 4)] + 12, t, six * 0.8, 0.004 + h * 0.008, 2400, 0.02);
    if (h > 0.55 && e % 4 === 0) bass(c[0] < 40 ? c[0] + 12 : c[0], t, six * 3, 0.05 + h * 0.05);
    mel.forEach(([, n, d]) => {
      const L = L4(d, six);
      piano(n, t, L, 0.2);
      strings(n, t, L, 0.012 + h * 0.016, 2400 + h * 1600, 0.06);
      if (h > 0.6) strings(n - 12, t, L, 0.012, 1800, 0.08);
    });
    if (b === 7 && e === 12 && sec !== 'c') bell(c[3] + 24, t, 0.025);
  }
  function bossStep(e, bar, c, mel, sec, t, six, pass) {
    const b = bar % 8,
      low = c[0] < 36 ? c[0] + 12 : c[0],
      fill = b === 7 && e > 7;
    if (e % 4 === 0 || e === 6 || e === 14) kick(t, 0.32);
    if (e === 4 || e === 12 || (fill && e % 2 === 1)) snare(t, 0.2);
    hat(t, e % 2 ? 0.025 : 0.055);
    if (e === 0 && (b === 0 || b === 4)) crash(t, 0.1);
    bass(low - (low > 45 ? 12 : 0), t, six * 0.9, 0.12);
    if (e % 2 === 0) guitar(low, t, six * 1.2, 0.2);
    if (e === 0) [c[2], c[3], c[4]].forEach((n) => strings(n, t, six * 16, 0.012, 1800, 0.08));
    mel.forEach(([, n, d]) => {
      const L = L4(d, six);
      brass(n - 12, t, L, 0.05);
      strings(n, t, L, 0.03, 4200, 0.02);
      piano(n, t, L, 0.24);
    });
  }
  function clearStep(e, bar, c, mel, sec, t, six) {
    const b = bar % 8,
      low = c[0] < 36 ? c[0] + 12 : c[0];
    if (e === 0 || e === 8 || (b === 7 && e === 0)) kick(t, 0.28);
    if (e === 4 || e === 12) snare(t, 0.16);
    if (e % 2 === 0) hat(t, 0.04);
    if (e === 0 && (b === 0 || b === 7)) crash(t, 0.1);
    if (e % 4 === 0 && b < 7) bass(low - 12, t, six * 3.5, 0.12);
    if (e % 2 === 0 && b < 7) piano(c[1 + ((e / 2) % 4)] + 12, t, six * 2, 0.1);
    if (e === 0) [c[2], c[3], c[4]].forEach((n) => strings(n + 12, t, six * (b === 7 ? 30 : 16), 0.012, 2600, 0.1));
    mel.forEach(([, n, d]) => {
      const L = L4(d, six);
      brass(n - 12, t, L + (b === 7 ? 1 : 0), 0.055);
      piano(n, t, L + 0.3, 0.26);
      bell(n + 12, t, 0.025);
    });
  }
  function wornStep(e, bar, c, mel, sec, t, six, pass) {
    const b = bar % 8,
      i = [0, 2, 3, 4, 3, 2, 1, 2];
    if (e % 2 === 0) piano(c[i[e / 2]], t, six * (e ? 5 : 14), e ? 0.09 : 0.16);
    if (e === 0 && (sec === 'b' || pass)) [c[2], c[3], c[4]].forEach((n) => strings(n, t, six * 16, 0.009, 1200, 0.8));
    mel.forEach(([, n, d]) => {
      const L = L4(d, six);
      piano(n, t, L + 0.4, 0.24);
      if (sec === 'b') strings(n, t, L, 0.012, 2600, 0.25);
    });
  }


  const SONGS = {
    opening: [OPEN, openStep, 'Lanternspire', 'The opening song'],
    camp: [CAMP, campStep, 'Hearthside', 'Camp, while you prepare'],
    climb: [CLIMB, climbStep, 'Up the Dark Stair', 'Climbing. It grows with the danger and as the oil runs low'],
    boss: [BOSS, bossStep, 'The Wickwarden', 'The keeper of the stairs'],
    cleared: [CLEAR, clearStep, 'One Floor Higher', 'A floor cleared'],
    worn: [WORN, wornStep, 'Back at Camp', 'When the party is worn out'],
  };
  const T = () => ac.currentTime,
    F = {
      hit: () => {
        hiss(T(), 0.08, 0.1, 900, 0.8);
        note(170, T(), 0.08, 0.07, 'square', { to: 70, lp: 900 });
      },
      clang: () => {
        note(820, T(), 0.12, 0.03, 'square', { to: 610 });
        hiss(T(), 0.06, 0.07, 3800, 2);
      },
      swing: () => hiss(T(), 0.12, 0.035, 700, 1.4, 'bandpass', { to: 2600 }),
      arrow: () => {
        hiss(T(), 0.1, 0.05, 2600, 2, 'bandpass', { to: 900 });
        note(300, T(), 0.05, 0.04, 'triangle', { to: 160 });
      },
      fire: () => hiss(T(), 0.3, 0.06, 500, 0.9, 'bandpass', { to: 1500 }),
      spit: () => note(260, T(), 0.13, 0.05, 'sine', { to: 95 }),
      boom: () => {
        hiss(T(), 0.5, 0.24, 420, 0.5, 'lowpass', { to: 70 });
        note(110, T(), 0.35, 0.2, 'sine', { to: 34 });
      },
      coin: () => {
        note(1180, T(), 0.07, 0.028, 'square');
        note(1760, T() + 0.06, 0.14, 0.028, 'square');
      },
      heal: () => [660, 880, 1100].forEach((f, i) => note(f, T() + i * 0.06, 0.3, 0.035, 'sine', { wet: 1 })),
      ring: () =>
        [1, 2.02, 2.74, 4.1].forEach((k, i) => note(330 * k, T(), 1.7 - i * 0.3, 0.07 / (i + 1), 'sine', { wet: 1 })),
      lan: () => {
        note(105, T(), 0.35, 0.24, 'triangle', { to: 52 });
        note(740, T(), 0.3, 0.03, 'triangle', { to: 500 });
      },
      place: () => {
        hiss(T(), 0.06, 0.09, 420, 1);
        note(210, T(), 0.08, 0.07, 'triangle', { to: 140 });
      },
      pick: () => note(520, T(), 0.06, 0.03, 'triangle', { to: 660 }),
      no: () => note(170, T(), 0.13, 0.05, 'square', { to: 120, lp: 700 }),
      step: () => {},
      brk: () => {
        hiss(T(), 0.25, 0.16, 700, 0.7, 'bandpass', { to: 200 });
        note(190, T(), 0.16, 0.06, 'sawtooth', { to: 60, lp: 700 });
      },
      die: () => note(240, T(), 0.22, 0.05, 'sawtooth', { to: 60, lp: 800 }),
      dig: () => hiss(T(), 0.3, 0.1, 240, 0.8, 'lowpass'),
      night: () => [62, 58, 55, 50].forEach((n, i) => note(hz(n), T() + i * 0.2, 1.1, 0.09, 'triangle', { wet: 1 })),
      dawn: () =>
        [62, 66, 69, 74, 78].forEach((n, i) => note(hz(n), T() + i * 0.13, 0.9, 0.08, 'triangle', { wet: 1 })),
      lose: () => [57, 53, 50, 45].forEach((n, i) => note(hz(n), T() + i * 0.28, 1.2, 0.09, 'triangle', { wet: 1 })),
      big: () => {
        [50, 57, 62, 69].forEach((n, i) => note(hz(n), T() + i * 0.035, 0.9, 0.06, 'sawtooth', { lp: 1900, wet: 1 }));
        hiss(T(), 0.5, 0.05, 900, 1, 'bandpass', { to: 5200 });
      },
      boss: () => {
        [38, 39, 45].forEach((n) => note(hz(n), T(), 1.8, 0.11, 'sawtooth', { lp: 520 }));
      },
      poof: () => {
        hiss(T(), 0.22, 0.07, 1400, 0.8, 'bandpass', { to: 500 });
        note(520, T(), 0.16, 0.03, 'sine', { to: 900 });
      },
      sit: () => note(300, T(), 0.25, 0.04, 'triangle', { to: 180 }),
      pour: () => [0, 0.06, 0.12].forEach((d, i) => note(500 + i * 90, T() + d, 0.1, 0.025, 'sine', { to: 300 })),
      snuff: () => {
        hiss(T(), 0.6, 0.12, 900, 0.6, 'bandpass', { to: 120 });
        note(140, T(), 0.8, 0.07, 'sawtooth', { to: 60, lp: 500 });
      },
      gift: () => [74, 78, 81, 86].forEach((n, i) => note(hz(n), T() + i * 0.08, 0.7, 0.05, 'sine', { wet: 1 })),
    };
  const lastAt = {};
  const play = (k) => {
    if (!ac || !on.sfx || ac.state !== 'running') return;
    const t = ac.currentTime;
    if (t - (lastAt[k] || -1) < 0.045) return;
    lastAt[k] = t;
    F[k]();
  };
  window.Snd = {
    wake,
    play,
    music(m, again) {
      if (m !== mode || again) {
        mode = m;
        if (ac && mg) {
          const g = mg,
            t = ac.currentTime;
          g.gain.cancelScheduledValues(t);
          g.gain.setTargetAtTime(0, t, 0.25);
          setTimeout(() => g.disconnect(), 1800);
          mg = null;
        }
        step = 0;
        if (ac) next = ac.currentTime + 0.25;
      }
    },
    heat(v) {
      heat += (v - heat) * 0.08;
    },
    on,
    songs: Object.entries(SONGS).map(([id, [S, , name, text]]) => ({
      id,
      name,
      text,
      secs: Math.round((S.form.length * 32 * 60) / S.bpm),
    })),
    get mode() {
      return mode;
    },
    get pos() {
      return mode ? step / (SONGS[mode][0].form.length * 128) : 0;
    },
    get state() {
      return ac ? ac.state : 'off';
    },
  };
})();
