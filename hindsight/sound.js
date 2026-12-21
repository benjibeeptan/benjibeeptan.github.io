/* Hindsight: sound. Everything is synthesised with Web Audio, so there are no files to load.
   Three layers: music that follows the economy, street ambience under the window,
   and office sound effects (typewriter, stamp, telegram, crowd). */
(function () {
  'use strict';
  const PREF = 'hindsight-sound';
  let on = true;
  try { const p = localStorage.getItem(PREF); if (p != null) on = p === '1'; } catch (e) {}
  let a = null, master, music, sfx, noiseBuf, verb;
  let mood = 0, busy = 0.5;       // -1 slump .. 1 boom, street busyness 0..1
  let musicTimer = 0, nextBeat = 0, beat = 0;
  const amb = {};

  function ctx() {
    if (a) { if (a.state === 'suspended') a.resume(); return a; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    a = new AC();
    master = a.createGain(); master.gain.value = on ? 0.9 : 0;
    const comp = a.createDynamicsCompressor(); comp.threshold.value = -18; comp.ratio.value = 3;
    master.connect(comp); comp.connect(a.destination);
    music = gain(0.32, master); ambBus = gain(0.5, master); sfx = gain(0.7, master);
    // a short room so the office doesn't sound like a vacuum
    verb = a.createConvolver(); verb.buffer = impulse(1.6); const wet = gain(0.18, master); verb.connect(wet);
    // one second of white noise, reused for every noisy sound
    noiseBuf = a.createBuffer(1, a.sampleRate, a.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return a;
  }
  let ambBus;
  function gain(v, to) { const g = a.createGain(); g.gain.value = v; if (to) g.connect(to); return g; }
  function impulse(sec) {
    const n = a.sampleRate * sec, b = a.createBuffer(2, n, a.sampleRate);
    for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3); }
    return b;
  }
  function noise(dur, { type = 'bandpass', freq = 2000, q = 1, vol = 0.2, at = 0, to = sfx, attack = 0.002, sweep = 0 } = {}) {
    const t = a.currentTime + at, src = a.createBufferSource(); src.buffer = noiseBuf;
    src.playbackRate.value = 0.5 + Math.random();
    const f = a.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(freq, t); f.Q.value = q;
    if (sweep) f.frequency.exponentialRampToValueAtTime(freq * sweep, t + dur);
    const g = a.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(to); src.start(t, Math.random() * 0.5); src.stop(t + dur + 0.05);
  }
  function tone(freq, dur, { type = 'sine', vol = 0.1, at = 0, slide = 0, to = sfx, attack = 0.005, wet = 0 } = {}) {
    const t = a.currentTime + at, o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(freq * slide, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(to); if (wet) { const w = gain(wet, verb); g.connect(w); }
    o.start(t); o.stop(t + dur + 0.05);
  }

  // ---------- office sound effects ----------
  const FX = {
    key() { noise(0.035, { type: 'highpass', freq: 2500 + Math.random() * 1500, vol: 0.12 }); noise(0.05, { freq: 300, q: 2, vol: 0.06 }); },
    ding() { tone(2093, 0.9, { vol: 0.05, wet: 0.4 }); tone(4186, 0.5, { vol: 0.015 }); },
    stamp() {
      tone(90, 0.18, { type: 'sine', vol: 0.5, slide: 0.5 });           // the thud on the desk
      noise(0.08, { type: 'lowpass', freq: 900, vol: 0.35 });            // rubber on paper
      noise(0.25, { freq: 3000, q: 0.6, vol: 0.05, at: 0.04, sweep: 0.5 }); // the sheet settles
    },
    small() { tone(140, 0.1, { vol: 0.25, slide: 0.6 }); noise(0.05, { type: 'lowpass', freq: 1200, vol: 0.2 }); },
    paper() { noise(0.3, { freq: 2500, q: 0.5, vol: 0.06, sweep: 1.8, attack: 0.08 }); },
    tick() { noise(0.02, { type: 'highpass', freq: 5000, vol: 0.04 }); },
    telegram() { // teleprinter chatter, then the bell
      for (let i = 0; i < 14; i++) noise(0.025, { type: 'highpass', freq: 1800 + Math.random() * 800, vol: 0.08, at: i * 0.045 + Math.random() * 0.01 });
      tone(1318, 1.2, { vol: 0.08, at: 0.72, wet: 0.5 }); tone(1760, 0.9, { vol: 0.04, at: 0.72 });
    },
    cheer() { // a crowd roar that swells and fades
      for (let k = 0; k < 4; k++) noise(2.2, { freq: 700 + k * 450, q: 0.8, vol: 0.07, attack: 0.5, at: k * 0.05, to: sfx });
      for (let i = 0; i < 10; i++) tone(900 + Math.random() * 900, 0.12, { type: 'triangle', vol: 0.015, at: 0.4 + Math.random() * 1.2, slide: 1.3 }); // whistles
    },
    pops() { for (let i = 0; i < 6; i++) { noise(0.4, { type: 'lowpass', freq: 400, vol: 0.25, at: i * 0.55 + Math.random() * 0.2 }); noise(0.6, { type: 'highpass', freq: 4000, vol: 0.03, at: i * 0.55 + 0.1, attack: 0.05 }); } },
    good() { [523, 659, 784].forEach((f, i) => tone(f, 0.5, { type: 'triangle', vol: 0.06, at: i * 0.1, wet: 0.3, to: sfx })); },
    bad() { tone(196, 1.1, { type: 'sawtooth', vol: 0.03, slide: 0.75 }); tone(185, 1.1, { type: 'triangle', vol: 0.06, slide: 0.75 }); },
    groan() { noise(1.6, { freq: 300, q: 1.2, vol: 0.08, attack: 0.3, sweep: 0.6 }); }
  };

  // ---------- music: a slow archive piano that changes key with the economy ----------
  const MAJOR = [[0, 4, 7], [7, 11, 14], [9, 12, 16], [5, 9, 12]];      // I V vi IV
  const STEADY = [[0, 4, 7], [9, 12, 16], [5, 9, 12], [7, 11, 14]];     // I vi IV V
  const MINOR = [[9, 12, 16], [5, 9, 12], [0, 4, 7], [7, 11, 14]];      // vi IV I V, sits in A minor
  const SCALE_MAJ = [0, 2, 4, 7, 9, 12, 14, 16], SCALE_MIN = [9, 11, 12, 16, 19, 21, 24];
  const ROOT = 196; // G3
  const hz = n => ROOT * Math.pow(2, n / 12);
  function piano(freq, t, dur, vol) {
    // two detuned partials and a soft attack: an old upright through a radio
    [1, 2.001, 3.003].forEach((m, i) => {
      const o = a.createOscillator(), g = a.createGain(), f = a.createBiquadFilter();
      o.type = i ? 'sine' : 'triangle'; o.frequency.value = freq * m;
      f.type = 'lowpass'; f.frequency.value = 1400 + mood * 900;
      const v = vol / (1 + i * 2.5);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.012);
      g.gain.exponentialRampToValueAtTime(v * 0.35, t + 0.3); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(f); f.connect(g); g.connect(music); const w = gain(0.5, verb); g.connect(w);
      o.start(t); o.stop(t + dur + 0.05);
    });
  }
  function schedule() {
    if (!a) return;
    const spb = 60 / (66 + mood * 14);        // slower and heavier in a slump
    while (nextBeat < a.currentTime + 1.2) {
      const prog = mood > 0.3 ? MAJOR : mood < -0.25 ? MINOR : STEADY;
      const bar = Math.floor(beat / 4) % 4, b = beat % 4, chord = prog[bar];
      if (b === 0) { // the chord, low and soft
        piano(hz(chord[0] - 12), nextBeat, spb * 4, 0.05);
        chord.forEach((n, i) => piano(hz(n), nextBeat + i * 0.03, spb * 3.5, 0.03));
      }
      // a sparse melody: busier when times are good
      const p = 0.25 + Math.max(0, mood) * 0.4;
      if (Math.random() < p) {
        const sc = mood < -0.25 ? SCALE_MIN : SCALE_MAJ;
        const n = sc[Math.floor(Math.random() * sc.length)] + 12;
        piano(hz(n), nextBeat + (Math.random() < 0.3 ? spb / 2 : 0), spb * 2, 0.035);
      }
      // a brushed shaker on the off-beat in a boom
      if (mood > 0.35) noise(0.06, { type: 'highpass', freq: 6000, vol: 0.015, at: nextBeat - a.currentTime + spb / 2, to: music });
      nextBeat += spb; beat++;
    }
  }

  // ---------- street ambience ----------
  function loopNoise(filterType, freq, q, vol) {
    const src = a.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
    const f = a.createBiquadFilter(); f.type = filterType; f.frequency.value = freq; f.Q.value = q;
    const g = gain(vol, ambBus); src.connect(f); f.connect(g); src.start();
    return { g, f };
  }
  function startAmbience() {
    amb.traffic = loopNoise('lowpass', 220, 0.7, 0.0);       // the hum of cars
    amb.crowd = loopNoise('bandpass', 900, 0.9, 0.0);        // people talking
    // the crowd murmur rises and falls
    const lfo = a.createOscillator(), lg = a.createGain(); lfo.frequency.value = 0.17; lg.gain.value = 0.02;
    lfo.connect(lg); lg.connect(amb.crowd.g.gain); lfo.start();
    amb.crackle = setInterval(() => { // vinyl dust, and fires crackling when times are bad
      if (!a || !on) return;
      if (Math.random() < 0.5) noise(0.012, { type: 'highpass', freq: 3000, vol: 0.02, to: ambBus });
      if (mood < -0.3 && Math.random() < 0.6) noise(0.03, { type: 'bandpass', freq: 1500 + Math.random() * 2500, q: 3, vol: 0.05, to: ambBus });
      if (busy > 0.6 && Math.random() < 0.04) tone(520 + Math.random() * 300, 0.25, { type: 'square', vol: 0.008, to: ambBus, slide: 0.9 }); // a distant horn
    }, 120);
    setAmbience();
  }
  function setAmbience() {
    if (!amb.traffic) return;
    const t = a.currentTime;
    amb.traffic.g.gain.setTargetAtTime(0.05 + busy * 0.12, t, 1.5);
    amb.crowd.g.gain.setTargetAtTime(Math.max(0, mood) * 0.06 + busy * 0.02, t, 1.5);
  }

  const Sound = {
    get on() { return on; },
    // call from a click, so the browser lets audio start
    wake() {
      if (!on) return;
      if (!ctx()) return;
      if (!musicTimer) { nextBeat = a.currentTime + 0.3; musicTimer = setInterval(schedule, 250); startAmbience(); }
    },
    toggle() {
      on = !on;
      try { localStorage.setItem(PREF, on ? '1' : '0'); } catch (e) {}
      if (on) { Sound.wake(); master.gain.setTargetAtTime(0.9, a.currentTime, 0.2); }
      else if (a) master.gain.setTargetAtTime(0, a.currentTime, 0.1);
      return on;
    },
    play(name) { if (!on || !a) return; try { FX[name](); } catch (e) { /* sound is optional */ } },
    setMood(m, b) { mood = m; busy = b; if (a) setAmbience(); },
    pause() { if (a && a.state === 'running') a.suspend(); },
    resume() { if (a && on && a.state === 'suspended') a.resume(); }
  };
  document.addEventListener('visibilitychange', () => document.hidden ? Sound.pause() : Sound.resume());
  window.Sound = Sound;
})();
