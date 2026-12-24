/* Hindsight: sound. The effects are synthesised with Web Audio; the music is eight MP3s in music/.
   Three layers: music that follows the economy, street ambience under the window,
   and office sound effects (typewriter, stamp, telegram, crowd). */
(function () {
  'use strict';
  const PREF = 'hindsight-sound';
  let on = true;
  try { const p = localStorage.getItem(PREF); if (p != null) on = p === '1'; } catch (e) {}
  let a = null, master, music, sfx, noiseBuf, verb;
  let mood = 0, busy = 0.5;       // -1 slump .. 1 boom, street busyness 0..1
  let started = false, touched = false;      // audio is set up; the player has clicked something
  const amb = {};

  function ctx() {
    if (a) { if (a.state !== 'running') a.resume().catch(() => {}); return a; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    a = new AC();
    master = a.createGain(); master.gain.value = on ? 0.9 : 0;
    const comp = a.createDynamicsCompressor(); comp.threshold.value = -18; comp.ratio.value = 3;
    master.connect(comp); comp.connect(a.destination);
    music = gain(0.62, master); ambBus = gain(0.5, master); sfx = gain(0.7, master);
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
    crack() { noise(0.05, { type: 'highpass', freq: 3500, vol: 0.4 }); for (let i = 0; i < 5; i++) noise(0.03, { type: 'highpass', freq: 5000 + Math.random() * 2500, vol: 0.12, at: 0.03 + i * 0.03 }); },
    smash() {   // a hit, then glass falling on the desk
      noise(0.18, { type: 'highpass', freq: 2500, vol: 0.5 }); tone(110, 0.12, { vol: 0.3, slide: 0.5 });
      for (let i = 0; i < 16; i++) tone(2200 + Math.random() * 4200, 0.12 + Math.random() * 0.25, { vol: 0.035, at: 0.05 + Math.random() * 0.7, wet: 0.3 });
      for (let i = 0; i < 10; i++) noise(0.03, { type: 'highpass', freq: 6000, vol: 0.09, at: 0.1 + Math.random() * 0.8 });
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

  // ---------- music: eight original tunes that share one melody ----------
  // Written for the game (sources in music/src). Each file has half a second of the loop
  // repeated at both ends, so an MP3 decoder's padding can't be heard at the join.
  // Two tunes for every state of the economy; they take turns.
  const PAD = 0.5;
  const TUNES = {
    home: { mood: 'home', len: 156.73469, bar: 240 / 98, cues: [0] },                 // What's it coming to: the main screen only
    boom: { mood: 'boom', len: 117.73585, bar: 240 / 106, cues: [0, 4, 20, 36] },   // Surplus: funky jazz
    boom2: { mood: 'boom', len: 124.44444, bar: 240 / 108, cues: [0, 4, 20] },      // Everybody's hiring: soul
    calm: { mood: 'calm', len: 125.21739, bar: 240 / 92, cues: [0, 4, 20] },        // Quiet quarter: piano
    calm2: { mood: 'calm', len: 128.57143, bar: 240 / 112, cues: [0, 4, 20] },      // Open for business: tack piano and clarinet
    slump: { mood: 'slump', len: 185.80644, bar: 240 / 62, cues: [0, 12, 24] },     // Closing down sale: slow blues
    slump2: { mood: 'slump', len: 168, bar: 3, cues: [0, 4, 28] },                  // Queue round the block: soul sax
    ruin: { mood: 'ruin', len: 74.21052, bar: 240 / 152, cues: [0, 8, 31], rounds: 2 },        // Run on the banks: chaos
    ruin2: { mood: 'ruin', len: 116.57143, bar: 240 / 140, cues: [0, 4, 20, 40] }   // Last orders: a bar fight
  };
  const PAIRS = { home: ['home'], boom: ['boom', 'boom2'], calm: ['calm2', 'calm'], slump: ['slump2', 'slump'], ruin: ['ruin', 'ruin2'] };   // Run on the banks opens and goes round twice, so it is heard a bit more
  const turn = {};                 // which of the pair is next
  let swapTimer = 0;
  const LADDER = ['ruin', 'slump', 'calm', 'boom'];
  const files = {}, bufs = {};
  let want = 'home', now = null, changing = 0, wantTimer = 0;
  // onHead gets the first few seconds as soon as they land, so the opening tune needn't wait for the whole file
  const HEAD = 170000, RATE = 14000;      // bytes, and bytes per second at 112 kbps
  function fetchTune(name, onHead) {
    if (!files[name]) files[name] = fetch(`music/${name}.mp3?v=9`).then(r => { if (!r.ok) throw new Error(r.status); return onHead && r.body ? readAll(r.body.getReader(), onHead) : r.arrayBuffer(); }).catch(e => { delete files[name]; throw e; });
    return files[name];
  }
  async function readAll(reader, onHead) {
    const parts = []; let n = 0, told = false;
    const join = () => { const all = new Uint8Array(n); let i = 0; parts.forEach(p => { all.set(p, i); i += p.length; }); return all.buffer; };
    for (;;) {
      const { done, value } = await reader.read();
      if (done) return join();
      parts.push(value); n += value.length;
      if (!told && n >= HEAD) { told = true; onHead(join(), n); }
    }
  }
  // start on the opening seconds, then hand over to the full recording at the same spot
  async function playHead(name, data, bytes) {
    let b; try { b = await a.decodeAudioData(data); } catch (e) { return; }      // the full file is on its way
    if (now || want !== name || !on) return;
    const at = a.currentTime + 0.03, src = a.createBufferSource(), g = gain(0, music);
    src.buffer = b; src.connect(g); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(1, at + 0.2);
    src.start(at, PAD); src.stop(at + Math.min(b.duration, bytes / RATE) - PAD - 0.3);
    const mine = now = { name, src, g, t0: at };
    let full; try { full = await tune(name); } catch (e) { if (now === mine) now = null; return; }
    if (now !== mine) return;
    const T = TUNES[name], t = Math.max(a.currentTime, at + 0.2) + 0.05, s2 = a.createBufferSource(), g2 = gain(0, music);
    s2.buffer = full; s2.loop = true; s2.loopStart = PAD; s2.loopEnd = PAD + T.len; s2.connect(g2);
    s2.start(t, PAD + (t - at) % T.len);
    g.gain.setValueAtTime(1, t); g.gain.linearRampToValueAtTime(0, t + 0.03); src.stop(t + 0.04);
    g2.gain.setValueAtTime(0, t); g2.gain.linearRampToValueAtTime(1, t + 0.03);
    now = { name, src: s2, g: g2, t0: at };
  }
  async function tune(name) {      // decoded audio is big, so only the last two tunes stay in memory
    if (bufs[name]) return bufs[name];
    const data = await fetchTune(name), b = await a.decodeAudioData(data.slice(0));
    Object.keys(bufs).forEach(k => { if (!now || k !== now.name) delete bufs[k]; });
    return (bufs[name] = b);
  }
  // have the next tune of every mood ready, so a change never waits for a download
  function stockUp() { LADDER.reduce((p, n) => p.then(() => fetchTune(PAIRS[n][((turn[n] == null ? -1 : turn[n]) + 1) % 2])).catch(() => {}), new Promise(r => setTimeout(r, 3000))); }
  // play a mood: the next tune of its pair, then the other one when that has been round once
  function playTune(mood, swap) {
    if (now && TUNES[now.name].mood === mood && !swap) { changing++; return; }      // already right: drop any change still loading
    const i = turn[mood] = ((turn[mood] == null ? -1 : turn[mood]) + 1) % PAIRS[mood].length;
    return playFile(PAIRS[mood][i]);
  }
  async function playFile(name) {
    const ticket = ++changing;
    let b; try { b = await tune(name); } catch (e) { if (ticket === changing) wantTimer = setTimeout(() => { if (on && !document.hidden) playTune(want); }, 5000); return; }      // no music offline: the rest still works, and it tries again
    if (ticket !== changing || (now && now.name === name)) return;
    const T = TUNES[name], t = a.currentTime, old = now;
    let at = t + 0.05;
    if (old) {
      const O = TUNES[old.name], worse = T.mood !== 'home' && LADDER.indexOf(T.mood) < LADDER.indexOf(O.mood), g = old.g.gain;
      const beat = O.bar / 4, fresh = t < old.t0;
      at = fresh ? t + 0.1 : old.t0 + Math.ceil((t - old.t0 + 0.1) / beat) * beat;      // the next beat: the street has already changed, so don't wait for the bar
      g.cancelScheduledValues(t); g.setValueAtTime(fresh ? 0 : 1, t);
      if (fresh) old.src.stop(t + 0.05);
      else if (worse) {        // bad news: the record drags to a stop
        const stop = at;
        old.src.playbackRate.setValueAtTime(1, stop); old.src.playbackRate.linearRampToValueAtTime(0.05, stop + 0.6);
        g.setValueAtTime(1, stop + 0.3); g.linearRampToValueAtTime(0, stop + 0.65);
        old.src.stop(stop + 0.7); at = stop + 0.6;
      } else { g.setTargetAtTime(0, Math.max(t, at - 0.2), 0.3); old.src.stop(at + 2); }
    }
    const src = a.createBufferSource(), g = gain(0, music); src.buffer = b; src.loop = true;
    src.loopStart = PAD; src.loopEnd = PAD + T.len; src.connect(g);
    const cue = T.cues[Math.floor(Math.random() * T.cues.length)] * T.bar;
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(1, at + (name === 'calm' ? 1.2 : name === 'home' ? (old ? 1.2 : 0.2) : 0.08));
    src.start(at, PAD + cue);
    now = { name, src, g, t0: at };
    if (touched) stockUp();
    clearTimeout(swapTimer);
    swapTimer = setTimeout(() => { if (on && !document.hidden && now && now.name === name) playTune(want, true); }, (at - t + Math.max(60, T.len * (T.rounds || 1) - cue)) * 1000);
  }
  function setTune(name) {
    if (!PAIRS[name] || (name === want && now)) return;
    want = name;
    if (!started) return;
    // wait a moment, so clicking through quarters fast doesn't chop the music up
    clearTimeout(wantTimer); wantTimer = setTimeout(() => { if (on && !document.hidden) playTune(want); }, now ? 350 : 0);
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
      if (!a || !on || a.state !== 'running') return;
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
    // Load the opening tune with the page and line it up. Most browsers hold the sound until the first
    // click, and then it starts at once; one that knows the player lets it start straight away.
    ready() {
      if (!on || started || document.hidden || !ctx()) return;
      started = true; startAmbience();
      if (want === 'home') fetchTune('home', (data, n) => playHead('home', data, n)).catch(() => {});
      playTune(want);
    },
    // call from a click, so the browser lets audio start
    wake() {
      if (!on || !ctx()) return;
      if (!started) Sound.ready();
      if (!touched) { touched = true; stockUp(); }
    },
    toggle() {
      on = !on;
      try { localStorage.setItem(PREF, on ? '1' : '0'); } catch (e) {}
      if (on) { Sound.wake(); if (a && now && TUNES[now.name].mood !== want) playTune(want); master.gain.setTargetAtTime(0.9, a.currentTime, 0.2); }
      else if (a) master.gain.setTargetAtTime(0, a.currentTime, 0.1);
      return on;
    },
    play(name) { if (!on || !a) return; try { FX[name](); } catch (e) { /* sound is optional */ } },
    setMood(m, b, name) { mood = m; busy = b; if (a) setAmbience(); if (name) setTune(name); },
    get tune() { return now ? now.name : null; },
    get mood() { return now ? TUNES[now.name].mood : null; },
    pause() { if (a && a.state === 'running') a.suspend(); },
    resume() { if (a && on && a.state !== 'running') a.resume().catch(() => {}); if (a && on && now && TUNES[now.name].mood !== want) playTune(want); }
  };
  document.addEventListener('visibilitychange', () => document.hidden ? Sound.pause() : Sound.resume());
  window.Sound = Sound;
  Sound.ready();
})();
