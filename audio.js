/* Lanternspire: all sound is made here as it plays, note by note. Every song was written for this game. */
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
    // gentle glue first, then louder, then a limit nothing gets past
    out = ac.createDynamicsCompressor();
    out.threshold.value = -14;
    out.ratio.value = 4;
    const up = ac.createGain(),
      lim = ac.createDynamicsCompressor();
    up.gain.value = 1.5;
    lim.threshold.value = -5;
    lim.ratio.value = 20;
    lim.knee.value = 4;
    lim.attack.value = 0.002;
    lim.release.value = 0.12;
    out.connect(up).connect(lim).connect(ac.destination);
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
  // The score. Each bar: ch = chords, mel = [beat, note, length in beats]. 8 bars make a section.
  // a chord is five notes, low to high: the bass, the root, and three notes near the middle that move as little as possible
  const chord = (q) => {
    const m = /^([A-G])(#|b)?(m)?(7)?(?:\/([A-G])(#|b)?)?$/.exec(q),
      pc = (a, b) => ({ C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 })[a] + (b === '#' ? 1 : b === 'b' ? -1 : 0),
      r = pc(m[1], m[2]),
      set = [r, r + (m[3] ? 3 : 4), m[4] ? r + 10 : r + 7],
      b = m[5] ? pc(m[5], m[6]) : r,
      at = (p, lo) => lo + ((((p - lo) % 12) + 12) % 12);
    return [at(b, 33), at(r, 45), ...set.map((p) => at(p, 56)).sort((x, y) => x - y)];
  };
  const ch = (...k) => k[0].split(' ').map((q) => q.split('-').map(chord));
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
  // "Up We Go", the opening: a march that breaks into a run
  const OPEN = {
    bpm: 150,
    form: ['i', 'a', 'a', 'b', 'c', 'i', 'a', 'b', 'c', 'c'],
    i: {
      ch: ch('Bm Bm G A Bm Bm G F#'),
      mel: M('F#5:1.5 E5:0.5 F#5:0.5 B5:1.5 | r:4 | G5:1.5 F#5:0.5 G5:0.5 D6:1.5 | C#6:2 A5:2 | F#5:1.5 E5:0.5 F#5:0.5 B5:1.5 | r:3 A5:0.5 B5:0.5 | D6:1 C#6:0.5 B5:0.5 G5:1 B5:1 | A#5:2 F#5:1 C#6:1'),
    },
    a: {
      ch: ch('Bm G D A Bm G Em F#'),
      mel: M('B4:0.5 B4:0.5 D5:0.5 F#5:1 E5:0.5 D5:1 | D5:0.5 B4:1 D5:0.5 G5:1 F#5:1 | F#5:1 D5:0.5 A4:1 D5:0.5 F#5:1 | E5:2 C#5:1 A4:1 | B4:0.5 B4:0.5 D5:0.5 F#5:1 A5:0.5 B5:1 | B5:0.5 A5:0.5 G5:1 D5:1 G5:1 | G5:0.5 F#5:0.5 E5:1 B4:1 G5:1 | F#5:2 A#5:1 C#6:1'),
    },
    b: {
      ch: ch('G A D/F# G Em F#m G A'),
      mel: M('B4:1 D5:1 G5:1.5 F#5:0.5 | E5:1 C#5:1 A5:2 | F#5:1 A5:1 D6:1.5 C#6:0.5 | B5:3 A5:0.5 G5:0.5 | G5:1 B5:1 E6:1 D6:1 | C#6:1.5 A5:0.5 F#5:1 A5:1 | B5:0.5 C#6:0.5 D6:1 B5:1 D6:1 | E6:2 C#6:0.5 A5:0.5 C#6:0.5 E6:0.5'),
    },
    c: {
      ch: ch('G A F#m Bm G A D D-A'),
      mel: M('D5:1 E5:0.5 F#5:1 D5:0.5 B5:1 | A5:1.5 G5:0.5 F#5:0.5 E5:0.5 C#5:1 | F#5:1 A5:0.5 F#5:1 E5:0.5 C#5:1 | D5:3 B4:0.5 C#5:0.5 | D5:1 E5:0.5 F#5:1 G5:0.5 B5:1 | C#6:1.5 B5:0.5 A5:1 E5:1 | F#5:1 A5:1 D6:2 | r:1 C#6:0.5 D6:0.5 E6:1 C#6:1'),
    },
  };
  // "Soup for Six", camp: plucky and a bit silly. Nobody falls asleep to this
  const CAMP = {
    bpm: 116,
    swing: 0.24,
    form: ['a', 'a', 'b', 'a', 'c', 'b'],
    a: {
      ch: ch('F Dm Bb C F Dm Gm-C F'),
      mel: M('C5:0.5 F5:0.5 A5:0.5 F5:0.5 G5:1 A5:1 | F5:1 D5:0.5 F5:0.5 A5:2 | Bb5:0.5 A5:0.5 G5:0.5 F5:0.5 D5:1 F5:1 | G5:2 E5:1 C5:1 | C5:0.5 F5:0.5 A5:0.5 F5:0.5 G5:1 A5:1 | D6:1 C6:0.5 A5:0.5 F5:2 | G5:0.5 A5:0.5 Bb5:0.5 G5:0.5 E5:1 G5:1 | F5:3 r:1'),
    },
    b: {
      ch: ch('Bb C Am Dm Gm C F F-C'),
      mel: M('D6:1 Bb5:0.5 D6:0.5 F6:1 D6:1 | E6:1 C6:0.5 G5:0.5 C6:2 | C6:1 A5:0.5 C6:0.5 E6:1 C6:1 | D6:1 A5:1 F5:2 | Bb5:0.5 A5:0.5 G5:1 Bb5:1 D6:1 | C6:0.5 Bb5:0.5 G5:1 E5:1 G5:1 | A5:1 F5:0.5 A5:0.5 C6:1 A5:1 | F5:2 C5:1 E5:1'),
    },
    c: {
      ch: ch('Dm Am Bb F Gm Dm G7 C7'),
      mel: M('A5:1 r:0.5 A5:0.5 F5:1 D5:1 | E5:1 r:0.5 E5:0.5 C5:2 | D5:0.5 F5:0.5 Bb5:1 A5:1 G5:1 | A5:3 r:1 | Bb5:1 r:0.5 Bb5:0.5 G5:1 D5:1 | F5:1 r:0.5 F5:0.5 A5:2 | B5:0.5 A5:0.5 G5:0.5 F5:0.5 D5:1 G5:1 | E5:1 G5:1 Bb5:1 C6:1'),
    },
  };
  // "A Door With a Sky Behind It", the climb: a brisk walk. Drums, brass and guitar join in when there's trouble
  const CLIMB = {
    bpm: 132,
    form: ['a', 'b', 'a', 'c', 'b'],
    a: {
      ch: ch('Am G F G Am C Dm E'),
      mel: M('A4:0.5 C5:0.5 E5:1 E5:0.5 D5:0.5 C5:1 | D5:0.5 B4:0.5 G4:1 D5:1 B4:1 | C5:0.5 D5:0.5 F5:1 A5:1 G5:0.5 F5:0.5 | G5:2 D5:1 E5:1 | E5:0.5 F5:0.5 E5:0.5 C5:0.5 A5:1.5 G5:0.5 | G5:1 E5:1 C5:1 E5:1 | F5:0.5 E5:0.5 D5:1 A5:1 F5:1 | E5:2 G#5:1 B5:1'),
    },
    b: {
      ch: ch('F G Em Am F G A A'),
      mel: M('C6:1.5 B5:0.5 A5:1 F5:1 | B5:1.5 A5:0.5 G5:1 D5:1 | G5:1 B5:0.5 G5:0.5 E5:1 B4:1 | C5:1 E5:1 A5:2 | A5:0.5 B5:0.5 C6:1 F5:1 A5:1 | G5:0.5 A5:0.5 B5:1 D6:1 B5:1 | C#6:2 E6:1 C#6:1 | A5:3 r:1'),
    },
    c: {
      ch: ch('Dm Am Dm Am F C Bb E'),
      mel: M('r:1 D5:0.5 F5:0.5 A5:2 | E5:3 C5:1 | r:1 D5:0.5 F5:0.5 D6:2 | C6:2 A5:2 | A5:1 G5:0.5 F5:0.5 C6:2 | G5:2 E5:2 | D5:1 F5:1 Bb5:1 A5:1 | G#5:3 r:1'),
    },
  };
  // "Both Hands on the Door", the Snuffer: fast, loud, and a little sorry about it
  const BOSS = {
    bpm: 164,
    form: ['i', 'a', 'a', 'b', 'c', 'a', 'b'],
    i: { ch: ch('Em Em C D Em Em C B'), mel: M('E5:0.5 r:0.5 E5:0.5 r:0.5 G5:0.5 F#5:0.5 E5:1 | r:4 | E5:0.5 r:0.5 E5:0.5 r:0.5 G5:0.5 A5:0.5 G5:1 | F#5:2 D5:2 | E5:0.5 r:0.5 E5:0.5 r:0.5 G5:0.5 F#5:0.5 E5:1 | r:4 | C6:1 B5:1 A5:1 G5:1 | F#5:2 D#5:1 B4:1') },
    a: {
      ch: ch('Em Em C D Em G Am B'),
      mel: M('E5:1.5 B4:0.5 E5:0.5 F#5:0.5 G5:1 | F#5:1.5 E5:0.5 D5:1 B4:1 | C5:0.5 E5:0.5 G5:1 C6:1 B5:1 | A5:1 F#5:1 D5:2 | E5:0.5 G5:0.5 B5:1 E6:1.5 D6:0.5 | D6:1 B5:1 G5:2 | C6:0.5 B5:0.5 A5:1 E5:1 A5:1 | B5:2 D#5:1 F#5:1'),
    },
    b: {
      ch: ch('C D Bm Em C D E B'),
      mel: M('G5:1 C6:1 E6:2 | F#6:1.5 E6:0.5 D6:2 | D6:1 B5:0.5 D6:0.5 F#6:1 D6:1 | E6:3 B5:1 | C6:1 B5:0.5 A5:0.5 G5:1 C6:1 | D6:1 C6:0.5 B5:0.5 A5:1 D6:1 | E6:1 B5:1 G#5:1 B5:1 | D#6:3 r:1'),
    },
    c: {
      ch: ch('Am Em F C Am Em F# B'),
      mel: M('A5:2 C6:2 | B5:3 G5:1 | A5:1 G5:1 F5:1 C5:1 | E5:4 | A5:2 C6:1 D6:1 | E6:3 B5:1 | A#5:1 C#6:1 E6:1 C#6:1 | D#6:2 F#6:2'),
    },
  };
  // "That Counts", a floor cleared: plays once
  const CLEAR = {
    bpm: 144,
    once: 1,
    form: ['a'],
    a: { ch: ch('D G A D G Bm A D'), mel: M('A4:0.5 D5:0.5 F#5:0.5 A5:1 F#5:0.5 A5:1 | B5:1 G5:0.5 B5:0.5 D6:2 | C#6:0.5 B5:0.5 A5:1 E5:1 A5:1 | F#5:3 A5:0.5 A5:0.5 | B5:0.5 A5:0.5 G5:1 D5:1 G5:1 | F#5:0.5 E5:0.5 D5:1 B5:1 D6:1 | C#6:0.5 D6:0.5 E6:1 C#6:1 A5:1 | D6:4') },
  };
  // "Sit Down a Minute", worn out: more of a grumble than a sad song
  const WORN = {
    bpm: 108,
    swing: 0.24,
    form: ['a', 'b'],
    a: { ch: ch('Am Dm Am E Am Dm E Am'), mel: M('C5:1 A4:0.5 C5:0.5 E5:2 | D5:1 F5:0.5 D5:0.5 A4:2 | C5:0.5 B4:0.5 A4:1 E5:1 C5:1 | B4:3 r:1 | C5:1 A4:0.5 C5:0.5 A5:2 | F5:1 D5:0.5 F5:0.5 A5:1 F5:1 | E5:0.5 D5:0.5 B4:1 G#4:1 B4:1 | A4:3 r:1') },
    b: { ch: ch('F C G Am F C G C'), mel: M('A5:1 F5:0.5 A5:0.5 C6:2 | G5:1 E5:0.5 G5:0.5 C6:2 | B5:0.5 A5:0.5 G5:1 D5:1 G5:1 | A5:3 r:1 | A5:1 F5:0.5 A5:0.5 C6:1 A5:1 | G5:1 E5:1 C5:1 E5:1 | D5:0.5 E5:0.5 F5:0.5 G5:0.5 B5:1 G5:1 | C6:3 r:1') },
  };

  // Marigold's tune: eight notes anybody could hum. The rest of the tower's music is made of it
  const TA = { ch: ch('C G Am F C G F-G C'), mel: M('E5:1 D5:0.5 G4:0.5 C5:2 | D5:1 E5:0.5 A5:0.5 G5:2 | E5:1 D5:0.5 C5:0.5 A4:2 | C5:1 D5:0.5 F5:0.5 A5:2 | E5:1 D5:0.5 G4:0.5 C5:2 | D5:1 E5:0.5 A5:0.5 G5:2 | A5:1 G5:0.5 F5:0.5 D5:1 B4:1 | C5:4') },
    TB = { ch: ch('F G Em Am Dm G C C7'), mel: M('A5:1.5 G5:0.5 F5:1 C5:1 | B5:1.5 A5:0.5 G5:1 D5:1 | G5:1 E5:0.5 B4:0.5 E5:2 | C5:1 E5:1 A5:2 | F5:1 A5:0.5 C6:0.5 D6:2 | B5:1 G5:0.5 A5:0.5 B5:2 | C6:3 G5:1 | E5:2 r:2') },
    TC = { ch: ch('Am F C G Am F Dm G'), mel: M('A5:1 E5:0.5 A5:0.5 C6:2 | A5:1 F5:0.5 A5:0.5 C6:2 | G5:0.5 C6:0.5 E6:1 D6:1 C6:1 | B5:2 G5:2 | C6:1 B5:0.5 A5:0.5 E5:2 | F5:0.5 A5:0.5 C6:1 A5:2 | D6:1 C6:0.5 A5:0.5 F5:1 A5:1 | G5:2 B5:1 D6:1') };
  const TUNE = { bpm: 88, form: ['a', 'b'], a: TA, b: TB },
    // the same tune in the dark, slow and a little unsure
    HUSH = {
      bpm: 84,
      form: ['a', 'b'],
      a: { ch: ch('Am F C G Am F Dm E'), mel: M('C5:1 B4:0.5 E4:0.5 A4:2 | r:2 A4:1 C5:1 | E5:1 D5:0.5 G4:0.5 C5:2 | B4:3 r:1 | C5:1 B4:0.5 E4:0.5 A4:2 | r:2 C5:1 F5:1 | E5:1 D5:1 A4:2 | B4:3 r:1') },
      b: { ch: ch('F G Em Am F C Dm G'), mel: M('A4:1 C5:1 F5:2 | D5:2 B4:2 | G4:1 B4:1 E5:2 | C5:3 r:1 | A4:1 C5:1 F5:1 A5:1 | G5:2 E5:2 | F5:1 E5:1 D5:2 | D5:3 r:1') },
    },
    SPOON = { bpm: 96, form: ['i', 'a', 'b', 'a'], i: { ch: TA.ch, mel: M('r:4 | r:4 | r:4 | r:4 | E5:1 D5:0.5 G4:0.5 C5:2 | r:4 | D5:1 E5:0.5 A5:0.5 G5:2 | r:4') }, a: TA, b: TB },
    GLASS = { bpm: 92, form: ['a'], a: { ch: ch('Am Em F C Dm Am F E'), mel: M('A5:1 E5:1 r:2 | G5:1 E5:1 r:2 | A5:1 C6:1 r:2 | G5:1 E5:1 r:2 | F5:1 A5:1 r:2 | E5:1 C5:1 r:2 | A5:1 F5:1 r:2 | G#5:1 B5:1 r:2') } },
    // Liam's song, the one for sleeping
    LULL = {
      bpm: 80,
      swing: 0.2,
      form: ['a', 'a', 'b', 'a'],
      a: { ch: ch('F C Dm Bb F C Bb-C F'), mel: M('A4:1 C5:1 F5:1.5 E5:0.5 | G5:1 E5:1 C5:2 | D5:1 F5:1 A5:1.5 G5:0.5 | F5:1 D5:1 Bb4:2 | A4:1 C5:1 F5:1.5 E5:0.5 | G5:1 E5:1 C5:2 | D5:1 F5:1 E5:1 G5:1 | F5:4') },
      b: { ch: ch('Bb C Am Dm Gm C F F'), mel: M('Bb5:2 A5:1 F5:1 | G5:2 E5:1 C5:1 | E5:1 A5:1 C6:2 | A5:3 r:1 | Bb5:1 A5:1 G5:1 D5:1 | E5:1 G5:1 Bb5:2 | A5:3 C6:1 | F5:4') },
    },
    WINDOWS = { bpm: 104, form: ['a', 'b', 'c', 'a', 'b'], a: TA, b: TB, c: TC },
    ENDING = { bpm: 116, form: ['a', 'a', 'b', 'c', 'a', 'b', 'c', 'a'], a: TA, b: TB, c: TC };
  // the climb changes every twenty floors. Paper and pages: light and quick
  const CLIMB2 = {
      bpm: 126,
      swing: 0.18,
      form: ['a', 'b', 'a', 'c', 'b'],
      a: { ch: ch('Dm C Bb F Gm Dm C A'), mel: M('D5:0.5 F5:0.5 A5:1 G5:0.5 F5:0.5 D5:1 | E5:0.5 G5:0.5 C6:1 G5:1 E5:1 | D5:0.5 F5:0.5 Bb5:1 A5:0.5 G5:0.5 F5:1 | A5:2 C5:1 F5:1 | G5:0.5 A5:0.5 Bb5:1 D6:1 Bb5:1 | A5:1 F5:1 D5:2 | E5:0.5 F5:0.5 G5:1 C6:1 G5:1 | A5:2 C#5:1 E5:1') },
      b: { ch: ch('Bb C Dm F Bb C D D'), mel: M('F5:1 D5:0.5 F5:0.5 Bb5:2 | G5:1 E5:0.5 G5:0.5 C6:2 | A5:0.5 D6:0.5 F6:1 E6:0.5 D6:0.5 A5:1 | C6:3 A5:1 | Bb5:1 A5:0.5 G5:0.5 F5:1 D5:1 | G5:1 A5:0.5 Bb5:0.5 C6:1 E6:1 | F#6:2 D6:2 | A5:3 r:1') },
      c: { ch: ch('Gm Dm Gm Dm Bb F Em A'), mel: M('r:1 G5:0.5 Bb5:0.5 D6:2 | A5:3 F5:1 | r:1 G5:0.5 Bb5:0.5 D6:1 C6:1 | A5:4 | F5:1 Bb5:1 D6:2 | C6:2 A5:2 | G5:1 B5:1 E6:1 D6:1 | C#6:3 r:1') },
    },
    // snow and glass: more room between the notes
    CLIMB3 = {
      bpm: 118,
      form: ['a', 'c', 'b', 'a', 'b'],
      a: { ch: ch('Em C G D Em C Am B'), mel: M('E5:1.5 B4:0.5 G5:2 | E5:1 C5:1 G5:2 | D5:1.5 B4:0.5 B5:2 | A5:3 F#5:1 | E5:1.5 G5:0.5 B5:2 | C6:1 B5:1 G5:2 | A5:1 E5:1 C6:1 A5:1 | B5:3 r:1') },
      b: { ch: ch('C D Bm Em Am D G B'), mel: M('G5:1 C6:1 E6:1.5 D6:0.5 | D6:1 A5:1 F#5:2 | F#5:1 B5:1 D6:2 | B5:3 G5:1 | C6:1 B5:0.5 A5:0.5 E5:1 A5:1 | F#5:1 A5:1 D6:2 | B5:2 D6:1 G5:1 | F#5:2 D#5:2') },
      c: { ch: ch('Em Em C C Am Am B B'), mel: M('r:2 B5:2 | r:2 G5:2 | r:2 E5:1 G5:1 | C6:4 | r:2 A5:2 | r:2 C6:1 E6:1 | D#6:4 | r:4') },
    },
    // stars and fairgrounds: it struts
    CLIMB4 = {
      bpm: 138,
      swing: 0.2,
      form: ['a', 'b', 'a', 'c', 'b'],
      a: { ch: ch('C Am F G C E7 F G'), mel: M('G5:0.5 E5:0.5 C5:1 E5:0.5 G5:0.5 C6:1 | A5:0.5 C6:0.5 E6:1 C6:1 A5:1 | F5:0.5 A5:0.5 C6:1 A5:0.5 G5:0.5 F5:1 | D5:1 G5:1 B5:2 | C6:0.5 B5:0.5 G5:1 E5:0.5 G5:0.5 C6:1 | B5:1 G#5:0.5 B5:0.5 D6:2 | C6:0.5 A5:0.5 F5:1 A5:1 C6:1 | B5:2 D6:1 G5:1') },
      b: { ch: ch('F G Em Am Dm G C C'), mel: M('A5:1 C6:0.5 A5:0.5 F6:2 | D6:1 B5:0.5 D6:0.5 G6:1 D6:1 | E6:1 B5:0.5 G5:0.5 B5:2 | C6:1.5 B5:0.5 A5:2 | D6:0.5 C6:0.5 A5:1 F5:1 A5:1 | G5:0.5 A5:0.5 B5:1 D6:1 F6:1 | E6:2 C6:2 | G5:1 C6:1 r:2') },
      c: { ch: ch('Am E Am E F C D G'), mel: M('A5:0.5 r:0.5 A5:0.5 r:0.5 C6:1 A5:1 | B5:0.5 r:0.5 B5:0.5 r:0.5 G#5:2 | A5:0.5 r:0.5 C6:0.5 r:0.5 E6:1 C6:1 | B5:4 | A5:1 F5:0.5 A5:0.5 C6:2 | G5:1 E5:0.5 G5:0.5 C6:2 | A5:1 F#5:0.5 A5:0.5 D6:1 C6:1 | B5:3 r:1') },
    },
    // nearly there: her tune, out loud at last
    CLIMB5 = { bpm: 128, form: ['a', 'b', 'a', 'c', 'b'], a: TA, b: TB, c: TC };
  // "Not Without Us", the bosses of the upper half
  const BOSS2 = {
      bpm: 158,
      form: ['i', 'a', 'b', 'a', 'c', 'b'],
      i: { ch: ch('Dm Dm Bb C Dm Dm Bb A'), mel: M('D5:0.5 r:0.5 A5:0.5 r:0.5 G5:0.5 F5:0.5 D5:1 | r:4 | D5:0.5 r:0.5 Bb5:0.5 r:0.5 A5:0.5 G5:0.5 F5:1 | E5:2 G5:2 | D5:0.5 r:0.5 A5:0.5 r:0.5 G5:0.5 F5:0.5 D5:1 | r:4 | F5:1 G5:1 Bb5:1 D6:1 | C#6:2 A5:2') },
      a: { ch: ch('Dm C Bb F Gm Dm Bb A'), mel: M('A5:1 F5:0.5 A5:0.5 D6:1.5 C6:0.5 | C6:1 G5:1 E5:2 | F5:0.5 G5:0.5 Bb5:1 D6:1 Bb5:1 | A5:3 F5:1 | G5:1 Bb5:0.5 A5:0.5 G5:1 D5:1 | F5:1 A5:1 D6:2 | D6:1 C6:0.5 Bb5:0.5 F5:1 Bb5:1 | A5:2 C#6:1 E6:1') },
      b: { ch: ch('Bb C Am Dm Bb C D A'), mel: M('D6:1.5 C6:0.5 Bb5:1 F5:1 | E6:1.5 D6:0.5 C6:1 G5:1 | C6:1 A5:0.5 C6:0.5 E6:2 | F6:2 D6:2 | D6:1 Bb5:0.5 D6:0.5 F6:1 D6:1 | E6:1 C6:0.5 E6:0.5 G6:1 E6:1 | F#6:3 D6:1 | C#6:2 E6:2') },
      c: { ch: ch('Gm Dm Bb F Gm Dm E A'), mel: M('Bb5:2 D6:2 | A5:3 F5:1 | D6:2 Bb5:1 F5:1 | A5:4 | Bb5:1 A5:1 G5:1 D5:1 | F5:2 A5:2 | G#5:1 B5:1 D6:1 E6:1 | C#6:4') },
    },
    // the last one but one. Nobody wants to fight her
    KEEPER = { bpm: 100, form: ['a', 'b'], a: HUSH.a, b: HUSH.b },
    // the Long Night. Her tune turned inside out, the Night's own (c), and then her tune at full strength (d)
    NIGHT = {
      bpm: 168,
      form: ['i', 'a', 'b', 'c', 'd', 'a', 'c', 'd'],
      i: { ch: ch('Am Am F G Am Am F E'), mel: M('A5:0.5 r:0.5 A5:0.5 r:0.5 C6:0.5 B5:0.5 E5:1 | r:4 | A5:0.5 r:0.5 A5:0.5 r:0.5 C6:0.5 D6:0.5 C6:1 | B5:2 G5:2 | A5:0.5 r:0.5 A5:0.5 r:0.5 C6:0.5 B5:0.5 E5:1 | r:4 | F5:1 A5:1 C6:1 D6:1 | E6:2 G#5:1 B5:1') },
      a: { ch: ch('Am Em F C Dm Am F E'), mel: M('C6:1 B5:0.5 E5:0.5 A5:2 | B5:1 C6:0.5 F#5:0.5 G5:2 | A5:0.5 C6:0.5 F6:1 E6:1 C6:1 | E6:1.5 D6:0.5 C6:1 G5:1 | F5:1 A5:0.5 C6:0.5 D6:2 | E6:1 C6:0.5 B5:0.5 A5:2 | C6:1 A5:0.5 C6:0.5 F6:1 E6:1 | D6:1 B5:1 G#5:2') },
      b: { ch: ch('F G Em Am F G A E'), mel: M('C6:1.5 A5:0.5 F6:2 | D6:1.5 B5:0.5 G6:2 | E6:1 B5:0.5 E6:0.5 G6:1 E6:1 | E6:3 C6:1 | F6:1 E6:0.5 C6:0.5 A5:1 C6:1 | D6:1 B5:0.5 D6:0.5 G6:1 F6:1 | E6:2 C#6:2 | B5:2 E6:2') },
      c: { ch: ch('Dm Am E Am F C Dm E'), mel: M('F5:3 E5:1 | C6:4 | B5:2 G#5:2 | A5:4 | A5:3 G5:1 | E6:3 C6:1 | D6:2 F5:2 | G#5:2 B5:2') },
      d: { ch: TA.ch, mel: M('E6:1 D6:0.5 G5:0.5 C6:2 | D6:1 E6:0.5 A5:0.5 G5:2 | E6:1 D6:0.5 C6:0.5 A5:2 | C6:1 D6:0.5 F6:0.5 A5:2 | E6:1 D6:0.5 G5:0.5 C6:2 | D6:1 E6:0.5 G6:0.5 B5:2 | A5:1 C6:1 D6:1 B5:1 | C6:3 G5:1') },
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
      mg.gain.setTargetAtTime(on.music ? 0.85 * (LOUD[mode] || 1) : 0, ac.currentTime, 0.15);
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
      const late = S.swing && e % 4 >= 2 ? six * S.swing * 1.3 : 0;
      play1(
        e,
        bar,
        c,
        P.mel[bar % 8].filter((m) => m[0] * 4 === e),
        sec,
        next + late,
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
  // a wooden flute: a soft tone with a breath at the front and a slow shake at the end
  function flute(n, t, d, v) {
    const g = ac.createGain(),
      vib = ac.createOscillator(),
      vg = ac.createGain();
    vib.frequency.value = 5.4;
    vg.gain.setValueAtTime(0, t);
    vg.gain.linearRampToValueAtTime(hz(n) * 0.007, t + Math.max(0.12, d * 0.7));
    vib.connect(vg);
    vib.start(t);
    vib.stop(t + d + 0.2);
    [[1, 1, 'sine'], [2, 0.22, 'sine'], [3, 0.09, 'triangle']].forEach(([k, a, type]) => {
      const o = ac.createOscillator(),
        q = ac.createGain();
      o.type = type;
      o.frequency.value = hz(n) * k;
      vg.connect(o.frequency);
      q.gain.value = a;
      o.connect(q).connect(g);
      o.start(t);
      o.stop(t + d + 0.2);
    });
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(v, t + 0.03);
    g.gain.setTargetAtTime(v * 0.8, t + 0.05, 0.1);
    g.gain.setTargetAtTime(0, t + d * 0.94, 0.035);
    hiss(t, 0.07, v * 0.25, hz(n) * 2, 2, 'bandpass', { bus: mg });
    g.connect(mg);
    g.connect(room);
  }
  // a plucked string, a marimba bar, and a tuba
  const pluck = (n, t, v) => {
      note(hz(n), t, 0.32, v, 'triangle', { bus: mg, lp: 2600, a: 0.002 });
      note(hz(n) * 2, t, 0.1, v * 0.3, 'square', { bus: mg, lp: 3000, a: 0.002 });
    },
    marimba = (n, t, v) => {
      note(hz(n), t, 0.42, v, 'sine', { bus: mg, a: 0.002 });
      note(hz(n) * 3.98, t, 0.07, v * 0.35, 'sine', { bus: mg, a: 0.002 });
      note(hz(n), t, 0.2, v * 0.25, 'sine', { bus: room, a: 0.002 });
    },
    tuba = (n, t, d, v) => {
      note(hz(n), t, d, v, 'triangle', { bus: mg, lp: 700, a: 0.02 });
      note(hz(n), t, d, v * 0.35, 'sawtooth', { bus: mg, lp: 380, a: 0.02 });
    },
    // a field drum: tight, with a rattle
    march = (t, v) => {
      hiss(t, 0.09, v, 3400, 0.5, 'bandpass', { bus: mg });
      note(240, t, 0.06, v * 0.6, 'triangle', { to: 190, bus: mg, a: 0.002 });
      hiss(t, 0.06, v * 0.25, 3000, 0.5, 'bandpass', { bus: room });
    },
    tom = (n, t, v) => note(n, t, 0.3, v, 'sine', { to: n * 0.55, bus: mg, a: 0.002 });
  // ---------- how each song is played ----------
  const L4 = (d, six) => d * six * 4,
    low = (n) => (n > 42 ? n - 12 : n);
  const FIG = [1, 3, 2, 4, 3, 2, 4, 3];
  function openStep(e, bar, c, mel, sec, t, six, pass) {
    const b = bar % 8,
      first = bar < 8,
      big = sec === 'c',
      lift = sec === 'b',
      fill = b === 7 && e >= 8,
      B = low(c[0]);
    // the first eight bars are a march: field drums and brass, then everybody runs
    if (first) {
      if (e % 4 === 0 || e === 6 || e === 14 || e === 15) march(t, e % 8 === 0 ? 0.13 : 0.07);
      if (e === 0 || e === 8) drum(t, 0.2);
      if (b >= 4 && e % 2 === 0) hat(t, 0.02 + b * 0.004);
      if (fill) snare(t, 0.06 + (e - 8) * 0.016);
      if (e % 4 === 0) bass(B, t, six * 3, 0.1);
      if (b >= 4 && e % 2 === 0) guitar(B, t, six * 1.2, 0.13);
    } else {
      const four = big || sec === 'i';
      if (e === 0 || e === 8 || e === 10 || (four && e === 4) || (four && e === 12) || (!four && e === 6)) kick(t, 0.3);
      if (e === 4 || e === 12) snare(t, 0.2);
      if (fill && (e % 2 === 0 || e > 12)) snare(t, 0.09 + (e - 8) * 0.01);
      if (fill && e >= 12) tom(190 - (e - 12) * 24, t, 0.16);
      if (e % 2 === 0) hat(t, e % 4 === 2 ? 0.055 : 0.03, e === 14 ? 0.09 : 0.035);
      if (e === 0 && (b === 0 || (big && b === 4))) crash(t, 0.1);
      if (e % 2 === 0) bass(B + (e === 6 || e === 14 ? 12 : e === 12 ? 7 : 0), t, six * 1.7, 0.13);
      if (big || sec === 'i') e % 2 === 0 && guitar(B, t, six * 1.7, 0.2);
      else if (lift) e === 0 && guitar(B, t, six * 14, 0.2);
      else if ([0, 3, 6, 10, 12].includes(e)) guitar(B, t, six * 1.6, 0.22);
    }
    // a running harp of plucked notes under the tune
    if (!first && (big || lift)) pluck(c[FIG[e % 8]] + 12 + (e >= 8 && big ? 12 : 0), t, 0.026);
    if (e === 0 && !first) [c[2], c[3], c[4]].forEach((n) => strings(n + (big ? 12 : 0), t, six * 16, big ? 0.013 : 0.009, 2200, 0.12));
    mel.forEach(([, n, d]) => {
      const L = L4(d, six) * 0.94;
      if (sec === 'i') {
        brass(n - 12, t, L, 0.06);
        brass(n, t, L, 0.045);
      } else if (big) {
        strings(n, t, L, 0.036, 4600, 0.02);
        brass(n - 12, t, L, 0.045);
        piano(n + 12, t, L, 0.13);
        flute(n + 12, t, L, 0.022);
      } else if (lift) {
        strings(n, t, L, 0.03, 4000, 0.04);
        piano(n, t, L, 0.2);
      } else {
        piano(n, t, L, 0.26);
        if (pass || bar > 15) flute(n + 12, t, L, 0.03);
        strings(n, t, L, 0.012, 3600, 0.02);
      }
    });
  }
  function campStep(e, bar, c, mel, sec, t, six, pass) {
    const b = bar % 8,
      B = low(c[0]) + 12;
    if (e === 0 || e === 8) tuba(e && c[0] === c[1] - 12 ? B - 5 : B, t, six * 3, 0.15);
    if (e === 4 || e === 12) [c[2], c[3], c[4]].forEach((n) => pluck(n, t, 0.045));
    if (e === 14 && b % 2) pluck(c[4] + 12, t, 0.03);
    // spoons, a shaker, and one thump
    if (e % 4 === 2) hiss(t, 0.04, 0.022, 6200, 1, 'highpass', { bus: mg });
    if ((e === 4 || e === 12 || (b === 3 && e === 14)) && bar > 7) march(t, 0.035);
    if (e === 0) drum(t, 0.1);
    if (sec === 'b' && e % 2 === 0) marimba(c[2 + ((e / 2) % 3)] + 12, t, 0.03);
    mel.forEach(([, n, d]) => {
      const L = L4(d, six) * 0.85;
      if (sec === 'a') {
        marimba(n, t, 0.13);
        if (bar % 48 > 7) flute(n + 12, t, L, 0.03);
        else pluck(n, t, 0.06);
      } else if (sec === 'b') {
        flute(n, t, L, 0.085);
        marimba(n - 12, t, 0.07);
      } else {
        tuba(n - 24, t, L, 0.09);
        marimba(n, t, 0.12);
      }
    });
    if (b === 7 && e === 12) bell(c[4] + 24, t, 0.02);
  }
  function climbStep(e, bar, c, mel, sec, t, six, pass, lead) {
    const h = heat,
      b = bar % 8,
      hot = h > 0.38,
      B = low(c[0]),
      calm = sec === 'c' && !hot;
    // walking feet
    if (e === 0 || e === 8) hot ? kick(t, 0.28) : drum(t, 0.13);
    if (hot && (e === 6 || e === 10)) kick(t, 0.2);
    if (!calm && (e === 4 || e === 12)) hot ? snare(t, 0.17) : march(t, 0.055);
    if (!calm && !hot && (e === 7 || e === 14 || e === 15)) march(t, 0.025);
    if (e % 2 === 0) hat(t, hot ? (e % 4 === 2 ? 0.045 : 0.026) : 0.013);
    if (hot && b === 7 && e >= 12) snare(t, 0.12);
    if (hot && e === 0 && b % 4 === 0) crash(t, 0.06);
    // a plucked figure that never stops moving
    pluck(c[FIG[e % 8]] + (calm ? 12 : 0), t, e % 4 === 0 ? 0.05 : 0.027);
    if (hot) {
      if (e % 2 === 0) bass(B + (e === 14 ? 7 : 0), t, six * 1.6, 0.12);
      if (e === 0 || e === 3 || e === 6 || e === 10 || e === 12) guitar(B, t, six * 1.7, 0.12 + h * 0.08);
    } else if (e === 0 || e === 6 || e === 8) bass(B + (e === 6 ? 7 : 0), t, six * 3.4, 0.1);
    if (e === 0) [c[2], c[3], c[4]].forEach((n) => strings(n, t, six * 16, calm ? 0.012 : 0.007 + h * 0.005, 1700, 0.3));
    mel.forEach(([, n, d]) => {
      const L = L4(d, six) * 0.92;
      if (calm) {
        bell(n + 12, t, 0.05);
        piano(n, t, L, 0.18);
      } else {
        if (lead) lead(n, t, L, hot);
        else flute(n, t, L, hot ? 0.05 : 0.085);
        if (sec === 'b') strings(n, t, L, 0.018 + h * 0.012, 3400, 0.04);
        else marimba(n, t, 0.06);
      }
      if (hot) brass(n - 12, t, L, 0.02 + h * 0.03);
    });
  }
  function bossStep(e, bar, c, mel, sec, t, six) {
    const b = bar % 8,
      B = low(c[0]),
      half = sec === 'c',
      fill = b === 7 && e >= 8;
    if (half ? e === 0 || e === 10 : e % 4 === 0 || e === 14) kick(t, 0.31);
    if (half ? e === 8 : e === 4 || e === 12) snare(t, 0.21);
    if (fill && e % 2) snare(t, 0.12);
    if (fill && e >= 12) tom(210 - (e - 12) * 30, t, 0.18);
    if (!half || e % 2 === 0) hat(t, e % 4 === 2 ? 0.05 : 0.022);
    if (e === 0 && b % 4 === 0) crash(t, 0.1);
    if (e % 2 === 0) bass(B, t, six * 1.6, 0.13);
    if (half ? e === 0 : ![2, 5, 9, 13].includes(e) && (e % 2 === 0 || e === 3 || e === 11)) guitar(B, t, six * (half ? 14 : 1.1), 0.2);
    // a clock that won't stop ticking
    if (sec !== 'c') strings(c[2 + ([0, 1, 2, 1][e % 4])] + 12, t, six * 0.7, 0.011, 3000, 0.01);
    if (e === 0) [c[2], c[3], c[4]].forEach((n) => strings(n, t, six * 16, half ? 0.02 : 0.011, 1500, 0.1));
    mel.forEach(([, n, d]) => {
      const L = L4(d, six) * 0.94;
      if (half) {
        strings(n, t, L, 0.036, 3000, 0.12);
        strings(n - 12, t, L, 0.02, 2200, 0.12);
        bell(n, t, 0.05);
      } else {
        brass(n - 12, t, L, 0.06);
        strings(n, t, L, sec === 'b' ? 0.036 : 0.024, 4600, 0.02);
        if (sec === 'b') piano(n + 12, t, L, 0.16);
      }
    });
  }
  function clearStep(e, bar, c, mel, sec, t, six) {
    const b = bar % 8,
      B = low(c[0]),
      last = b === 7;
    if (!last || e === 0) {
      if (e === 0 || e === 8 || e === 6) kick(t, 0.28);
      if (e === 4 || e === 12) snare(t, 0.17);
      if (e % 2 === 0) hat(t, 0.04);
      if (e % 4 === 0) bass(B, t, six * 3.5, 0.12);
      if (e % 2 === 0) pluck(c[FIG[(e / 2) % 8]] + 12, t, 0.04);
    }
    if (e === 0 && (b === 0 || b === 4 || last)) crash(t, 0.1);
    if (e === 0) [c[2], c[3], c[4]].forEach((n) => strings(n + 12, t, six * (last ? 28 : 16), 0.012, 2600, 0.08));
    mel.forEach(([, n, d]) => {
      const L = L4(d, six);
      brass(n - 12, t, L, 0.06);
      brass(n, t, L, 0.035);
      flute(n + 12, t, L, 0.03);
      piano(n, t, L, 0.2);
    });
  }
  function wornStep(e, bar, c, mel, sec, t, six) {
    const B = low(c[0]) + 12;
    if (e === 0 || e === 8) tuba(e ? B - 5 : B, t, six * 3, 0.17);
    if (e === 4 || e === 12) [c[2], c[3], c[4]].forEach((n) => pluck(n, t, 0.045));
    if (e % 4 === 2) hiss(t, 0.04, 0.018, 6200, 1, 'highpass', { bus: mg });
    if (e === 0) drum(t, 0.09);
    mel.forEach(([, n, d]) => {
      const L = L4(d, six) * 0.8;
      sec === 'a' ? tuba(n - 12, t, L, 0.12) : flute(n, t, L, 0.085);
      marimba(n, t, sec === 'a' ? 0.05 : 0.08);
    });
  }
  // a music box, with the strings barely there
  function boxStep(e, bar, c, mel, sec, t, six) {
    if (e % 4 === 0) bell(c[FIG[(e / 4) % 8]] + 12, t, 0.018);
    if (e === 0) [c[0] + 12, c[2], c[4]].forEach((n) => strings(n, t, six * 16, 0.011, 1200, 0.5));
    mel.forEach(([, n, d]) => {
      bell(n + 12, t, 0.075);
      piano(n, t, L4(d, six), 0.1);
      if (bar > 7) flute(n, t, L4(d, six) * 0.92, 0.035);
    });
  }
  function hushStep(e, bar, c, mel, sec, t, six) {
    if (e === 0 || e === 8) piano(e ? c[1] : low(c[0]) + 12, t, six * 8, 0.12);
    if (e === 4 || e === 10) piano(c[e === 4 ? 2 : 3], t, six * 5, 0.07);
    if (e === 0) [c[1], c[2], c[4]].forEach((n) => strings(n, t, six * 16, 0.012, 1100, 0.6));
    mel.forEach(([, n, d]) => {
      piano(n, t, L4(d, six), 0.2);
      if (sec === 'b') strings(n, t, L4(d, six) * 0.95, 0.018, 2000, 0.2);
    });
  }
  // tok, tok, tok: a wooden spoon on a pot is the whole band, and then it isn't
  const tok = (t, v, f = 760) => {
    note(f, t, 0.09, v, 'sine', { bus: mg, a: 0.001 });
    note(f * 2.71, t, 0.04, v * 0.4, 'sine', { bus: mg, a: 0.001 });
    hiss(t, 0.02, v * 0.5, 2400, 1.5, 'bandpass', { bus: room });
  };
  function spoonStep(e, bar, c, mel, sec, t, six) {
    if (e === 0 || e === 4 || e === 8 || (e === 14 && bar % 2)) tok(t, 0.17, e === 14 ? 900 : 760);
    if (bar >= 4 && e % 8 === 4) pluck(c[3], t, 0.03);
    if (bar >= 8 && e === 0) tuba(low(c[0]) + 12, t, six * 6, 0.1), [c[2], c[4]].forEach((n) => strings(n, t, six * 16, 0.011, 1400, 0.4));
    if (bar >= 16 && e % 4 === 2) hiss(t, 0.04, 0.018, 6200, 1, 'highpass', { bus: mg });
    mel.forEach(([, n, d]) => {
      flute(n, t, L4(d, six) * 0.92, 0.075);
      if (bar >= 16) marimba(n, t, 0.06);
    });
  }
  // the same tune on both sides of the glass, never quite together
  function glassStep(e, bar, c, mel, sec, t, six) {
    if (e === 0) [c[1], c[2], c[3]].forEach((n) => strings(n, t, six * 16, 0.013, 1300, 0.5));
    if (e % 2 === 0) bell(c[FIG[(e / 2) % 8]] + 24, t, 0.009);
    mel.forEach(([, n, d]) => {
      piano(n, t, L4(d, six) * 1.6, 0.22);
      const x = t + six * 8;
      bell(n + 12, x, 0.05);
      flute(n, x, L4(d, six), 0.028);
    });
  }
  // one voice first, then everyone
  function lullStep(e, bar, c, mel, sec, t, six) {
    if (bar >= 8) {
      if (e % 4 === 0) pluck(c[FIG[(e / 4) % 8]], t, 0.035);
      if (e === 0) tuba(low(c[0]) + 12, t, six * 10, 0.07), [c[2], c[3], c[4]].forEach((n) => strings(n, t, six * 16, bar >= 16 ? 0.015 : 0.008, 1600, 0.5));
    }
    mel.forEach(([, n, d]) => {
      const L = L4(d, six) * 0.94;
      flute(n, t, L, 0.09);
      if (bar >= 16) strings(n, t, L, 0.025, 3000, 0.1), piano(n - 12, t, L, 0.12);
    });
  }
  // one new player for every few windows, until it is everybody
  function windowStep(e, bar, c, mel, sec, t, six) {
    const w = bar >> 1,
      B = low(c[0]);
    if (w >= 1 && e === 0) strings(c[1], t, six * 16, 0.012, 1200, 0.5);
    if (w >= 2 && e % 4 === 0) pluck(c[FIG[(e / 4) % 8]] + 12, t, 0.035);
    if (w >= 3 && e === 0) [c[2], c[3], c[4]].forEach((n) => strings(n, t, six * 16, 0.011, 1800, 0.3));
    if (w >= 4 && (e === 0 || e === 8)) tuba(B + 12, t, six * 6, 0.11);
    if (w >= 5 && (e === 4 || e === 12)) march(t, 0.05);
    if (w >= 6 && (e === 0 || e === 8)) kick(t, 0.22);
    if (w >= 7 && e % 2 === 0) hat(t, 0.03);
    if (w >= 8) {
      if (e === 0 || e === 6 || e === 8) bass(B, t, six * 4, 0.1);
      if (e === 4 || e === 12) snare(t, 0.12);
      if (e === 0 && bar % 8 === 0) crash(t, 0.09);
    }
    mel.forEach(([, n, d]) => {
      const L = L4(d, six) * 0.94;
      bell(n + 12, t, 0.06);
      if (w >= 1) piano(n, t, L, 0.2);
      if (w >= 2) flute(n, t, L, 0.05);
      if (w >= 4) strings(n, t, L, 0.03, 3600, 0.05);
      if (w >= 7) brass(n - 12, t, L, 0.045);
      if (w >= 9) strings(n + 12, t, L, 0.018, 4600, 0.05);
    });
  }
  // the song at the very end: Wren first, and then everybody she can hear
  function endStep(e, bar, c, mel, sec, t, six) {
    const b = bar % 8,
      full = bar >= 16,
      B = low(c[0]);
    if (bar >= 8) {
      if (e === 0 || e === 8 || (full && e === 10)) kick(t, full ? 0.26 : 0.16);
      if (e === 4 || e === 12) full ? snare(t, 0.15) : march(t, 0.05);
      if (e % 2 === 0) hat(t, e % 4 === 2 ? 0.04 : 0.02);
      if (e === 0 || e === 6 || e === 8 || e === 14) bass(B + (e === 14 ? 7 : 0), t, six * 3, 0.11);
      if (b === 7 && e >= 12 && full) snare(t, 0.1);
    }
    if (full && e === 0 && b === 0) crash(t, 0.09);
    if (e % 2 === 0) pluck(c[FIG[(e / 2) % 8]] + 12, t, 0.03);
    if (e === 0) [c[2], c[3], c[4]].forEach((n) => strings(n, t, six * 16, full ? 0.013 : 0.009, 2000, 0.2));
    mel.forEach(([, n, d]) => {
      const L = L4(d, six) * 0.94;
      flute(n, t, L, 0.07);
      piano(n, t, L, 0.2);
      if (bar >= 8) strings(n, t, L, 0.024, 3800, 0.05);
      if (full) brass(n - 12, t, L, 0.04);
      if (sec === 'c') bell(n + 12, t, 0.04), strings(n + 12, t, L, 0.016, 4600, 0.05);
    });
  }
  // a fight nobody wants: no guitar, no cheering
  function keeperStep(e, bar, c, mel, sec, t, six) {
    hushStep(e, bar, c, mel, sec, t, six);
    if (e === 0 || e === 6 || e === 8) drum(t, e === 6 ? 0.1 : 0.17);
    if (e % 4 === 0) bass(low(c[0]), t, six * 3.4, 0.07);
    if (e % 2 === 0) strings(c[2 + ((e / 2) % 3)] + 12, t, six * 1.4, 0.007, 2400, 0.01);
  }
  // the quiet songs turned up, so none of them drops away
  const LOUD = { camp: 1.6, worn: 1.3, tune: 1.7, hush: 1.15, spoon: 1.5, glass: 1.2, lull: 1.2, climb3: 1.35, climb2: 1.2, climb4: 1.1, keeper: 1.05, night: 0.95 };
  const with_ = (lead) => (e, bar, c, mel, sec, t, six, pass) => climbStep(e, bar, c, mel, sec, t, six, pass, lead);
  const SONGS = {
    opening: [OPEN, openStep, 'Up We Go', 'The opening song'],
    camp: [CAMP, campStep, 'Soup for Six', 'Camp, while you get ready'],
    climb: [CLIMB, climbStep, 'A Door With a Sky Behind It', 'On the way up. It grows when there’s trouble'],
    boss: [BOSS, bossStep, 'Both Hands on the Door', 'The Snuffer'],
    cleared: [CLEAR, clearStep, 'That Counts', 'A floor cleared'],
    worn: [WORN, wornStep, 'Sit Down a Minute', 'When everyone is worn out'],
    tune: [TUNE, boxStep, 'Eight Notes', 'Somebody’s tune', 15],
    climb2: [CLIMB2, with_((n, t, L, hot) => (pluck(n, t, 0.11), flute(n + 12, t, L, hot ? 0.03 : 0.045))), 'Handle With Care', 'Paper and pages', 21],
    hush: [HUSH, hushStep, 'By Candle', 'When somebody has something to say', 20],
    climb3: [CLIMB3, with_((n, t, L, hot) => (bell(n + 12, t, 0.07), flute(n, t, L, hot ? 0.05 : 0.04))), 'Snow Doesn’t Answer', 'Snow and glass', 41],
    spoon: [SPOON, spoonStep, 'Tok, Tok, Tok', 'A spoon and a pot', 50],
    boss2: [BOSS2, bossStep, 'Not Without Us', 'Bosses of the upper half', 50],
    glass: [GLASS, glassStep, 'The Wrong Way', 'Both sides of the glass', 60],
    climb4: [CLIMB4, with_((n, t, L, hot) => (marimba(n, t, 0.11), tuba(n - 12, t, L * 0.7, hot ? 0.04 : 0.06), flute(n, t, L, 0.04))), 'Every Star a Penny', 'Stars and fairgrounds', 61],
    climb5: [CLIMB5, with_((n, t, L, hot) => (flute(n, t, L, 0.07), piano(n, t, L, hot ? 0.12 : 0.16))), 'Up We Still Go', 'Nearly there', 81],
    lull: [LULL, lullStep, 'Liam’s Song', 'The one for sleeping', 90],
    keeper: [KEEPER, keeperStep, 'Not One Step', 'The Keeper', 99],
    night: [NIGHT, bossStep, 'Rule One', 'The Long Night', 100],
    windows: [WINDOWS, windowStep, 'Leave a Light On', 'All the windows', 100],
    ending: [ENDING, endStep, 'Back by Supper', 'The very end', 100],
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
      // the breath before a big move
      bigin: () => {
        hiss(T(), 0.7, 0.09, 300, 0.8, 'bandpass', { to: 6500 });
        [57, 64, 69, 76].forEach((n, i) => note(hz(n), T() + i * 0.05, 1, 0.05, 'sawtooth', { lp: 2400, wet: 1 }));
      },
      slam: () => {
        hiss(T(), 0.7, 0.32, 300, 0.4, 'lowpass', { to: 50 });
        note(92, T(), 0.6, 0.34, 'sine', { to: 28 });
        note(180, T(), 0.12, 0.1, 'square', { to: 50, lp: 600 });
      },
      bonk: () => {
        note(620, T(), 0.09, 0.12, 'sine', { to: 330 });
        note(1240, T(), 0.05, 0.05, 'triangle', { to: 700 });
      },
      gong: () => {
        [1, 1.48, 2.02, 2.74, 3.9].forEach((k, i) => note(147 * k, T(), 3 - i * 0.45, 0.17 / (i + 1), 'sine', { wet: 1 }));
        hiss(T(), 0.4, 0.1, 500, 0.5, 'lowpass');
      },
      shatter: () => {
        hiss(T(), 0.22, 0.09, 6500, 1.5);
        [2100, 2900, 3700].forEach((f, i) => note(f, T() + i * 0.03, 0.16, 0.025, 'sine', { to: f * 0.8 }));
      },
      freeze: () => [1800, 2400, 3000].forEach((f, i) => note(f, T() + i * 0.04, 0.3, 0.022, 'sine', { to: f * 1.2, wet: 1 })),
      splash: () => hiss(T(), 0.35, 0.1, 1800, 0.6, 'bandpass', { to: 500 }),
      gate: () => {
        hiss(T(), 1, 0.12, 180, 0.8, 'lowpass');
        note(70, T(), 0.9, 0.12, 'sawtooth', { to: 48, lp: 260 });
        note(98, T() + 0.8, 0.3, 0.2, 'sine', { to: 40 });
      },
      // a small question: two notes going up
      ask: () => [74, 81].forEach((n, i) => note(hz(n), T() + 0.3 + i * 0.2, 1, 0.07, 'triangle', { wet: 1 })),
      sit: () => note(300, T(), 0.25, 0.04, 'triangle', { to: 180 }),
      pour: () => [0, 0.06, 0.12].forEach((d, i) => note(500 + i * 90, T() + d, 0.1, 0.025, 'sine', { to: 300 })),
      snuff: () => {
        hiss(T(), 0.6, 0.12, 900, 0.6, 'bandpass', { to: 120 });
        note(140, T(), 0.8, 0.07, 'sawtooth', { to: 60, lp: 500 });
      },
      flare: () => {
        hiss(T(), 0.7, 0.1, 3200, 0.8, 'bandpass', { to: 900 });
        hiss(T() + 0.05, 1.6, 0.03, 700, 0.6, 'bandpass');
      },
      gift: () => [74, 78, 81, 86].forEach((n, i) => note(hz(n), T() + i * 0.08, 0.7, 0.05, 'sine', { wet: 1 })),
    };
  const lastAt = {};
  const play = (k) => {
    if (!ac || !on.sfx || ac.state !== 'running') return;
    const t = ac.currentTime;
    if (t - (lastAt[k] || -1) < 0.045) return;
    lastAt[k] = t;
    F[k] && F[k]();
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
    heat(v, now) {
      heat += (v - heat) * (now ? 1 : 0.08);
    },
    // which song belongs to a floor
    of(f, boss) {
      if (boss) return f === 100 ? 'night' : f === 99 ? 'keeper' : f >= 50 ? 'boss2' : 'boss';
      return 'climb' + (f <= 20 ? '' : Math.ceil(f / 20));
    },
    // no sound while nobody is looking at the page
    hush(q) {
      if (ac) q ? ac.suspend() : ac.resume();
    },
    on,
    songs: Object.entries(SONGS).map(([id, [S, , name, text, at = 0]]) => ({
      id,
      at,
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
