
// ---------------------------------------------------------------- music
// Gentle arrangements of public-domain carols, synthesized live with Web Audio:
// celesta melody, harp arpeggios, warm string pad, soft bass and a large reverb.
export const Music = (() => {
  const TUNES = [
    { name: 'Silent Night', unit: 0.36, bar: 6, pick: 0, oct: 12,
      mel: 'G4:3 A4:1 G4:2 E4:6 G4:3 A4:1 G4:2 E4:6 D5:4 D5:2 B4:6 C5:4 C5:2 G4:6 A4:4 A4:2 C5:3 B4:1 A4:2 G4:3 A4:1 G4:2 E4:6 A4:4 A4:2 C5:3 B4:1 A4:2 G4:3 A4:1 G4:2 E4:6 D5:4 D5:2 F5:3 D5:1 B4:2 C5:6 E5:6 C5:3 G4:1 E4:2 G4:3 F4:1 D4:2 C4:12',
      ch: 'C C C C G G7 C C F F C C F F C C G G7 C C C G7 C C' },
    { name: 'What Child Is This', unit: 0.3, bar: 6, pick: 1, oct: 12,
      mel: 'A4:1 C5:2 D5:1 E5:1.5 F5:.5 E5:1 D5:2 B4:1 G4:1.5 A4:.5 B4:1 C5:2 A4:1 A4:1.5 G#4:.5 A4:1 B4:2 G#4:1 E4:2 A4:1 C5:2 D5:1 E5:1.5 F5:.5 E5:1 D5:2 B4:1 G4:1.5 A4:.5 B4:1 C5:1.5 B4:.5 A4:1 G#4:1.5 F#4:.5 G#4:1 A4:6 ' +
           'G5:3 G5:1.5 F#5:.5 E5:1 D5:2 B4:1 G4:1.5 A4:.5 B4:1 C5:2 A4:1 A4:1.5 G#4:.5 A4:1 B4:2 G#4:1 E4:3 G5:3 G5:1.5 F#5:.5 E5:1 D5:2 B4:1 G4:1.5 A4:.5 B4:1 C5:1.5 B4:.5 A4:1 G#4:1.5 F#4:.5 G#4:1 A4:6',
      ch: 'Am G Am E Am G Am,E Am C G Am E C G Am,E Am' },
    { name: 'Jingle Bells', unit: 0.5, bar: 4, pick: 0, oct: 12,
      mel: 'E4:1 E4:1 E4:2 E4:1 E4:1 E4:2 E4:1 G4:1 C4:1.5 D4:.5 E4:4 F4:1 F4:1 F4:1.5 F4:.5 F4:1 E4:1 E4:1 E4:.5 E4:.5 E4:1 D4:1 D4:1 E4:1 D4:2 G4:2 ' +
           'E4:1 E4:1 E4:2 E4:1 E4:1 E4:2 E4:1 G4:1 C4:1.5 D4:.5 E4:4 F4:1 F4:1 F4:1 F4:1 F4:1 E4:1 E4:1 E4:.5 E4:.5 G4:1 G4:1 F4:1 D4:1 C4:4',
      ch: 'C C C C F C D7 G C C C C F C G7 C' },
    { name: 'We Wish You a Merry Christmas', unit: 0.48, bar: 3, pick: 1, oct: 0,
      mel: 'G4:1 C5:1 C5:.5 D5:.5 C5:.5 B4:.5 A4:1 A4:1 A4:1 D5:1 D5:.5 E5:.5 D5:.5 C5:.5 B4:1 G4:1 G4:1 E5:1 E5:.5 F5:.5 E5:.5 D5:.5 C5:1 A4:1 G4:.5 G4:.5 A4:1 D5:1 B4:1 C5:3',
      ch: 'C F D7 G E7 Am F,G C' },
  ];
  const CH = { C: [0, 4, 7], G: [7, 11, 14], G7: [7, 11, 14, 17], F: [5, 9, 12], Am: [9, 12, 16], E: [4, 8, 11], E7: [4, 8, 11, 14], D7: [2, 6, 9, 12] };
  const SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const midi = n => { const m = /^([A-G])([#b]?)(\d)$/.exec(n); return 12 * (+m[3] + 1) + SEMI[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0); };
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);

  let ctx = null, master, comp, verb, dly, bus, on = false, idx = Math.floor(Math.random() * TUNES.length), nextT = 0, timer;

  function impulse(sec) {
    const len = ctx.sampleRate * sec, b = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < len; i++) { const k = i / len; d[i] = (Math.random() * 2 - 1) * Math.pow(1 - k, 3.2) * (k < 0.01 ? k / 0.01 : 1); } }
    return b;
  }
  function init() {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0;
    comp = ctx.createDynamicsCompressor(); comp.threshold.value = -18; comp.ratio.value = 3;
    master.connect(comp).connect(ctx.destination);
    bus = ctx.createGain(); bus.connect(master);
    verb = ctx.createConvolver(); verb.buffer = impulse(4.5);
    const wet = ctx.createGain(); wet.gain.value = 0.55; verb.connect(wet).connect(master);
    dly = ctx.createDelay(1); dly.delayTime.value = 0.42; const fb = ctx.createGain(); fb.gain.value = 0.28;
    const dlp = ctx.createBiquadFilter(); dlp.type = 'lowpass'; dlp.frequency.value = 2600;
    dly.connect(dlp).connect(fb).connect(dly); const dw = ctx.createGain(); dw.gain.value = 0.22; dlp.connect(dw).connect(verb); dw.connect(master);
  }
  function out(node, dry, rv, d) {   // route a voice to dry / reverb / delay
    const g = ctx.createGain(); g.gain.value = dry; node.connect(g).connect(bus);
    const r = ctx.createGain(); r.gain.value = rv; node.connect(r).connect(verb);
    if (d) { const e = ctx.createGain(); e.gain.value = d; node.connect(e).connect(dly); }
  }
  function osc(type, f, t, end) { const o = ctx.createOscillator(); o.type = type; o.frequency.value = f; o.start(t); o.stop(end); return o; }
  function env(t, a, peak, decay, end) { const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.setTargetAtTime(0, t + a, decay); g.gain.setValueAtTime(0, end); return g; }

  function celesta(t, f, v) {
    const end = t + 4, g = env(t, 0.004, 0.16 * v, 0.9, end);
    osc('sine', f, t, end).connect(g);
    const g2 = env(t, 0.002, 0.05 * v, 0.18, end); osc('sine', f * 4.01, t, end).connect(g2); g2.connect(g);
    const g3 = env(t, 0.003, 0.03 * v, 0.5, end); osc('triangle', f * 2, t, end).connect(g3); g3.connect(g);
    const g4 = env(t, 0.01, 0.05 * v, 1.6, end + 1); osc('sine', f / 2, t, end + 1).connect(g4);   // warm body
    out(g, 0.8, 0.5, 0.6); out(g4, 0.8, 0.3, 0);
  }
  function harp(t, f, v) {
    const end = t + 3, lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(3000, t); lp.frequency.exponentialRampToValueAtTime(600, t + 1.2);
    const g = env(t, 0.006, 0.075 * v, 0.7, end);
    osc('triangle', f, t, end).connect(lp); osc('sine', f * 2, t, end).connect(lp); lp.connect(g); out(g, 0.7, 0.6, 0);
  }
  function pad(t, notes, dur) {
    const end = t + dur + 3, lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 750; lp.Q.value = 0.3;
    const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.022, t + Math.min(1.4, dur * 0.4));
    g.gain.setValueAtTime(0.022, t + dur); g.gain.setTargetAtTime(0, t + dur, 0.7);
    for (const m of notes) for (const d of [-7, 7]) { const o = osc('sawtooth', hz(m), t, end); o.detune.value = d; o.connect(lp); }
    lp.connect(g); out(g, 0.6, 0.8, 0);
  }
  function bass(t, m, dur) {
    const end = t + dur + 2, g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.09, t + 0.08);
    g.gain.setTargetAtTime(0.05, t + 0.1, 0.8); g.gain.setTargetAtTime(0, t + dur, 0.4);
    osc('sine', hz(m), t, end).connect(g); out(g, 0.8, 0.25, 0);
  }
  let choirBus = null;
  function choir(t, notes, dur) {   // soft 'aah' voices on their own bus; only audible where a scene asks for them
    if (!choirBus) { choirBus = ctx.createGain(); choirBus.gain.value = ambLv.choir || 0; out(choirBus, 0.5, 0.9, 0); }
    if (choirBus.gain.value < 0.01 && (ambLv.choir || 0) < 0.01) return;
    const end = t + dur + 2.5, sum = ctx.createGain(), g = ctx.createGain();
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.03, t + Math.min(0.9, dur * 0.35)); g.gain.setValueAtTime(0.03, t + dur); g.gain.setTargetAtTime(0, t + dur, 0.6);
    for (const [f, q, a] of [[720, 7, 1], [1150, 9, 0.6], [2600, 10, 0.18]]) { const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = q; const k = ctx.createGain(); k.gain.value = a; sum.connect(bp).connect(k).connect(g); }
    const lfo = osc('sine', 5.2, t, end), lg = ctx.createGain(); lg.gain.value = 6; lfo.connect(lg);
    for (const m of notes) for (const d of [-9, 0, 9]) { const o = osc('sawtooth', hz(m), t, end); o.detune.value = d; lg.connect(o.detune); o.connect(sum); }
    g.connect(choirBus);
  }
  function sparkle(t) {   // occasional wind-chime glints
    const pent = [0, 2, 4, 7, 9], m = 84 + pent[Math.floor(Math.random() * 5)] + 12 * Math.floor(Math.random() * 2);
    const end = t + 4, g = env(t, 0.002, 0.025, 1.2, end); osc('sine', hz(m), t, end).connect(g); out(g, 0.3, 1, 0.8);
  }

  function play(tune, t0) {
    const u = tune.unit;
    let t = t0;
    for (const tok of tune.mel.trim().split(/\s+/)) {
      const [n, d] = tok.split(':'); const dur = +d * u;
      if (n !== 'R') celesta(t + (Math.random() - 0.5) * 0.012, hz(midi(n) + tune.oct), 0.75 + Math.random() * 0.25 + Math.min(0.2, dur * 0.1));
      t += dur;
    }
    const melEnd = t;
    // accompaniment, one chord per bar (or two per bar when written "A,B")
    let bt = t0 + tune.pick * u;
    for (const bar of tune.ch.trim().split(/\s+/)) {
      const parts = bar.split(','), seg = tune.bar / parts.length;
      for (const name of parts) {
        const c = CH[name], st = bt;
        pad(st, c.map(x => 55 + ((x + 5) % 12)), seg * u);       // close voicing around G3..F#4
        bass(st, 36 + (c[0] % 12), seg * u);
        choir(st, c.map(x => 55 + ((x + 5) % 12)), seg * u);
        const arp = [0, 1, 2, 3, 2, 1];
        for (let k = 0; k < seg; k++) {
          const i = arp[k % arp.length], m = 48 + c[0] % 12 + (i === 3 ? 12 : c[i] - c[0]);
          harp(st + k * u + 0.01, hz(m), k === 0 ? 1 : 0.7);
        }
        bt += seg * u;
      }
    }
    for (let s = t0 + 2; s < melEnd; s += 3 + Math.random() * 6) sparkle(s);
    return Math.max(melEnd, bt) + 3.5;   // breathe between carols
  }
  // ---- ambience: wind, fire crackle, distant sleigh bells, a steam train, fireworks
  let amb = null, ambOn = true, ambLv = {}, windBoost = 0, musicLv = 1;
  function noise(sec, brown) {
    const n = ctx.sampleRate * sec, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0); let l = 0;
    for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; if (brown) { l = (l + 0.02 * w) / 1.02; d[i] = l * 3.5; } else d[i] = w; }
    return b;
  }
  function loopSrc(buf) { const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; s.start(); return s; }
  function filt(type, f, q = 0.7) { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; }
  function gain(v = 0) { const g = ctx.createGain(); g.gain.value = v; return g; }
  function initAmb() {
    const A = amb = { bus: gain(0), nextBells: 0, nextChuff: 0, chuffN: 0, nextWhistle: 0 };
    A.bus.connect(comp);
    A.white = noise(3, false); A.brown = noise(5, true);
    A.windBP = filt('bandpass', 400, 0.6); A.wind = gain(); loopSrc(A.brown).connect(A.windBP).connect(A.wind).connect(A.bus);
    A.whBP = filt('bandpass', 1100, 9); A.whistle = gain(); loopSrc(A.white).connect(A.whBP).connect(A.whistle).connect(A.bus);
    A.fire = gain(); loopSrc(A.brown).connect(filt('lowpass', 160)).connect(A.fire).connect(A.bus);
    A.crackle = gain(); A.crackleIn = filt('highpass', 900); A.crackleIn.connect(A.crackle).connect(A.bus);
    A.verb = ctx.createConvolver(); A.verb.buffer = impulse(3.5); A.verb.connect(gain(0.8)).connect(A.bus);
    A.far = filt('lowpass', 4500); A.far.connect(A.bus); A.far.connect(A.verb);
  }
  function crack(t, v, dest) {
    const s = ctx.createBufferSource(); s.buffer = amb.white; const g = ctx.createGain(), dur = 0.004 + v * v * 0.02;
    g.gain.setValueAtTime(0.12 + v * v * 0.7, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(g).connect(dest || amb.crackleIn); s.start(t, Math.random() * 2, dur + 0.01);
  }
  function jingle(t0, lv) {
    const pan = ctx.createStereoPanner(); pan.pan.setValueAtTime(Math.random() * 1.6 - 0.8, t0); pan.pan.linearRampToValueAtTime(Math.random() * 1.6 - 0.8, t0 + 3.5);
    const g = ctx.createGain(); g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(lv * 0.05, t0 + 1); g.gain.linearRampToValueAtTime(0, t0 + 3.6);
    g.connect(pan).connect(amb.far);
    for (let i = 0; i < 24; i++) {
      const t = t0 + Math.random() * 3.4, f0 = 2300 + Math.random() * 1500;
      for (const [m, a, d] of [[1, 1, 0.2], [1.51, 0.6, 0.13], [2.37, 0.4, 0.08]]) {
        const o = ctx.createOscillator(); o.frequency.value = f0 * m; const e = ctx.createGain();
        e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(a * 0.3, t + 0.002); e.gain.exponentialRampToValueAtTime(0.0001, t + d);
        o.connect(e).connect(g); o.start(t); o.stop(t + d + 0.05);
      }
    }
  }
  function trainSound(t, lv) {
    if (amb.nextChuff < t) amb.nextChuff = t;
    while (amb.nextChuff < t + 0.7) {
      const c = amb.nextChuff, k = amb.chuffN++ % 4, s = ctx.createBufferSource(); s.buffer = amb.white;
      const g = ctx.createGain(), a = [1, 0.55, 0.8, 0.5][k] * lv * 0.22;
      g.gain.setValueAtTime(0, c); g.gain.linearRampToValueAtTime(a, c + 0.02); g.gain.exponentialRampToValueAtTime(0.001, c + 0.24);
      s.connect(filt('lowpass', 650)).connect(g).connect(amb.far); s.start(c, Math.random() * 2, 0.3);
      amb.nextChuff = c + 0.37;
    }
    if (t > amb.nextWhistle) {
      if (amb.nextWhistle > 0) {
        const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(lv * 0.045, t + 0.25); g.gain.setValueAtTime(lv * 0.045, t + 1.3); g.gain.linearRampToValueAtTime(0, t + 2); g.connect(amb.far);
        for (const f of [466, 587, 698]) { const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.setValueAtTime(f * 0.97, t); o.frequency.linearRampToValueAtTime(f, t + 0.3); o.connect(g); o.start(t); o.stop(t + 2.1); }
      }
      amb.nextWhistle = t + 5 + Math.random() * 20;
    }
  }
  function pumpAmb() {
    const A = amb, t = ctx.currentTime, L = ambLv, w = Math.min(1.2, (L.wind || 0) + windBoost);
    const gust = 0.5 + 0.5 * Math.sin(t * 0.13 + Math.sin(t * 0.37) * 2);
    A.wind.gain.setTargetAtTime(w * (0.25 + 0.55 * gust), t, 0.7);
    A.windBP.frequency.setTargetAtTime(250 + 450 * gust, t, 0.8);
    A.whistle.gain.setTargetAtTime(w * Math.max(0, gust - 0.6) * 0.05, t, 0.8);
    A.whBP.frequency.setTargetAtTime(900 + 600 * Math.random(), t, 1.5);
    const f = L.fire || 0;
    A.fire.gain.setTargetAtTime(f * 0.45, t, 0.5); A.crackle.gain.setTargetAtTime(f * 0.55, t, 0.3);
    if (f > 0.02) { const n = Math.floor(Math.random() * 7 * f + Math.random() * 1.5); for (let i = 0; i < n; i++) crack(t + Math.random() * 0.5, Math.random()); }
    if ((L.bells || 0) > 0.02 && t > A.nextBells) { if (A.nextBells > 0) jingle(t + 0.1, L.bells); A.nextBells = t + 3 + Math.random() * 10; }
    if ((L.train || 0) > 0.02) trainSound(t, L.train);
    if ((L.church || 0) > 0.02 && t > (A.nextToll || 0)) { if (A.nextToll) toll(t + 0.1, L.church); A.tollN = (A.tollN || 0) + 1; A.nextToll = t + (A.tollN % 6 === 0 ? 16 : 3.4); }
  }
  // little sound effects for the easter eggs, sent through the distant ambience bus
  function sfxOk() { return ctx && amb && ambOn && ctx.state === 'running'; }
  function tone(t, f, dur, vol, type = 'sine', f1 = f) {
    const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(0.06, dur * 0.3)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(amb.far); o.start(t); o.stop(t + dur + 0.05);
  }
  function toll(t, lv) {
    const g = gain(lv * 0.05); g.connect(amb.far);
    for (const [m, a, d] of [[0.5, 0.6, 5], [1, 1, 4], [1.19, 0.5, 3], [1.5, 0.4, 2.5], [2, 0.45, 2], [2.66, 0.25, 1.4]]) {
      const o = ctx.createOscillator(); o.frequency.value = 196 * m; const e = ctx.createGain();
      e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(a, t + 0.005); e.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(e).connect(g); o.start(t); o.stop(t + d + 0.1);
    }
  }
  function pump() {
    if (!ctx || ctx.state !== 'running') return;
    if (amb) pumpAmb();
    if (on && ctx.currentTime > nextT - 6) {
      const t0 = Math.max(nextT, ctx.currentTime + 0.2);
      nextT = play(TUNES[idx], t0); idx = (idx + 1) % TUNES.length;
    }
  }
  return {
    get on() { return on; },
    get ambient() { return ambOn; },
    get state() { return ctx ? ctx.state + ' t=' + ctx.currentTime.toFixed(1) + ' next=' + nextT.toFixed(1) + ' amb=' + JSON.stringify(ambLv) : 'none'; },
    ensure() {
      if (!ctx) init();
      ctx.resume();
      if (!amb) { initAmb(); amb.bus.gain.setTargetAtTime(ambOn ? 0.9 : 0, ctx.currentTime, 1); }
      if (!timer) timer = setInterval(pump, 400);
    },
    start() {
      this.ensure(); on = true;
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setTargetAtTime(0.6, ctx.currentTime, 0.8); pump();
    },
    stop() {
      if (!ctx) return; on = false;
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setTargetAtTime(0, ctx.currentTime, 0.3);
    },
    setAmbientOn(v) { ambOn = v; if (amb) amb.bus.gain.setTargetAtTime(v ? 0.9 : 0, ctx.currentTime, 0.5); },
    setAmbience(l) { ambLv = l || {}; if (choirBus) choirBus.gain.setTargetAtTime(ambLv.choir || 0, ctx.currentTime, 1.5); },
    level(v) { if (!ctx || Math.abs(v - musicLv) < 0.01) return; musicLv = v; bus.gain.setTargetAtTime(v, ctx.currentTime, 0.8); },
    weather(w) { windBoost = w * 0.7; },
    hoot() {   // a tawny owl: hoo ... hoo-hoo-hoooo
      if (!sfxOk()) return; const t = ctx.currentTime + 0.05;
      tone(t, 420, 0.5, 0.05, 'sine', 380);
      for (const [d, f, l] of [[0.9, 400, 0.18], [1.15, 410, 0.18], [1.4, 420, 0.9]]) tone(t + d, f, l, 0.045, 'sine', f * 0.88);
    },
    cuckoo() {
      if (!sfxOk()) return; const t = ctx.currentTime + 0.05;
      for (let i = 0; i < 3; i++) { tone(t + i * 0.9, 784, 0.28, 0.05, 'triangle', 770); tone(t + i * 0.9 + 0.3, 622, 0.45, 0.05, 'triangle', 610); }
    },
    chime() {
      if (!sfxOk()) return; const t = ctx.currentTime + 0.05;
      [0, 4, 7, 12, 16, 19].forEach((m, i) => tone(t + i * 0.09, hz(84 + m), 1.6, 0.02, 'sine'));
    },
    whoosh() {   // a thrown snowball, then the soft thump
      if (!sfxOk()) return; const t = ctx.currentTime;
      const s = ctx.createBufferSource(); s.buffer = amb.white; const bp = filt('bandpass', 900, 1.2), g = gain(0);
      bp.frequency.setValueAtTime(500, t); bp.frequency.exponentialRampToValueAtTime(1600, t + 0.9);
      g.gain.linearRampToValueAtTime(0.05, t + 0.5); g.gain.linearRampToValueAtTime(0, t + 1.0);
      s.connect(bp).connect(g).connect(amb.far); s.start(t, Math.random(), 1.1);
      const s2 = ctx.createBufferSource(); s2.buffer = amb.brown; const g2 = gain(0); const lp = filt('lowpass', 300);
      g2.gain.setValueAtTime(0, t + 1.05); g2.gain.linearRampToValueAtTime(0.5, t + 1.06); g2.gain.exponentialRampToValueAtTime(0.001, t + 1.4);
      s2.connect(lp).connect(g2).connect(amb.far); s2.start(t + 1.0, Math.random(), 0.5);
    },
    bells() { if (!ctx || ctx.state !== 'running' || !amb) return; for (let i = 0; i < 3; i++) jingle(ctx.currentTime + 0.05 + i * 0.6, 1.4); },
    boom(delay, size) {
      if (!ctx || !amb || !ambOn || ctx.state !== 'running') return;
      const t = ctx.currentTime + delay, s = ctx.createBufferSource(); s.buffer = amb.brown;
      const lp = filt('lowpass', 400); lp.frequency.setValueAtTime(500, t); lp.frequency.exponentialRampToValueAtTime(70, t + 1.6);
      const g = ctx.createGain(), a = Math.min(1, size) * 0.8;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a, t + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t + 2.4);
      s.connect(lp).connect(g).connect(amb.far); s.start(t, Math.random() * 2, 2.6);
      if (Math.random() < 0.45) for (let i = 0; i < 40; i++) crack(t + 0.4 + Math.random() * 1.6, Math.random() * 0.5 * size, amb.far);
    },
  };
})();
