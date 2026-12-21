/* Tough Crowd: the audience.
   Pure logic (Crowd) is separate from drawing (CrowdView) so it can be tested in Node.
   Each person has an attention level from 0 to 1. Good delivery earns attention back;
   habits that coaches warn about cost it, scaled by each person's personality. */
(function (root) {
  'use strict';

  // traits: how strongly each habit costs this person attention (0..1)
  //   drag = slow pace, rush = fast pace, mono = flat voice, quiet = too soft,
  //   filler = ums, silence = long dead air, fade = attention fading over time anyway
  const PEOPLE = [
    { id: 'priya', name: 'Priya', row: 0, col: 1, skin: '#a86b44', hair: '#1d120c', top: '#e85d75', hairStyle: 'bun',
      traits: { drag: .3, rush: .3, mono: .3, quiet: .3, filler: .3, silence: .3, fade: .15 }, note: 'front row, wants you to do well' },
    { id: 'sam', name: 'Sam', row: 0, col: 2, skin: '#f0c8a0', hair: '#c9772f', top: '#3f7fd9', hairStyle: 'short',
      traits: { drag: .3, rush: .9, mono: .4, quiet: .5, filler: .4, silence: .4, fade: .3 }, note: 'gets lost when you rush' },
    { id: 'lena', name: 'Lena', row: 1, col: 0, skin: '#6b4430', hair: '#0f0a08', top: '#f2b134', hairStyle: 'long',
      traits: { drag: .4, rush: .4, mono: .4, quiet: 1, filler: .4, silence: .4, fade: .3 }, note: 'back row, can\'t hear you if you go soft' },
    { id: 'jacko', name: 'Jacko', row: 1, col: 3, skin: '#e8b48a', hair: '#5a3a22', top: '#5fbf7f', hairStyle: 'messy',
      traits: { drag: 1, rush: .2, mono: .9, quiet: .4, filler: .6, silence: .7, fade: .7 }, note: 'reaches for his phone the moment you drag' },
    { id: 'mei', name: 'Mei', row: 0, col: 0, skin: '#f3d2b0', hair: '#141414', top: '#9b6ad6', hairStyle: 'bob',
      traits: { drag: .4, rush: .4, mono: .5, quiet: .4, filler: 1, silence: .4, fade: .3 }, note: 'counts every um' },
    { id: 'theo', name: 'Theo', row: 1, col: 1, skin: '#c58c5c', hair: '#2a1a10', top: '#d9643f', hairStyle: 'short',
      traits: { drag: .8, rush: .3, mono: 1, quiet: .4, filler: .3, silence: .5, fade: .5 }, note: 'nods off if your voice goes flat' },
    { id: 'ruby', name: 'Ruby', row: 1, col: 2, skin: '#f5cfb5', hair: '#b8442b', top: '#2bb5a0', hairStyle: 'long',
      traits: { drag: .5, rush: .5, mono: .5, quiet: .5, filler: .5, silence: .5, fade: .4 }, note: 'a fair, average listener' },
    { id: 'hart', name: 'Ms Hart', row: -1, col: 3, skin: '#e9c2a0', hair: '#8a8a8a', top: '#38404f', hairStyle: 'bun', teacher: true,
      traits: { drag: .3, rush: .3, mono: .3, quiet: .5, filler: .5, silence: 1, fade: .1 }, note: 'marking you, watches the clock' }
  ];

  function Crowd(people) {
    this.people = (people || PEOPLE).map(p => Object.assign({}, p, { att: 0.8, fx: null, fxUntil: 0, state: 'engaged', causes: {} }));
    this.t = 0;
    this.timeline = [];      // [{t, room}]
    this.causes = {};        // total attention lost by cause, for the coach
    this.events = [];        // [{t, kind}]
    this.lastSample = -1;
  }
  const clamp = v => Math.max(0, Math.min(1, v));

  Crowd.prototype.lose = function (p, cause, amt) {
    amt = Math.max(0, amt); if (!amt) return;
    p.att = clamp(p.att - amt);
    p.causes[cause] = (p.causes[cause] || 0) + amt;
    this.causes[cause] = (this.causes[cause] || 0) + amt;
  };
  Crowd.prototype.flash = function (p, fx, secs) { p.fx = fx; p.fxUntil = this.t + secs; };

  /* sig (all optional; null means "unknown", so no reaction):
       speaking: bool, wpm: number|null, loudRel: dB vs normal level|null,
       pitchRange: semitones over last 10 s|null, silence: seconds of current silence,
       overTime: bool */
  Crowd.prototype.update = function (dt, sig) {
    this.t += dt;
    for (const p of this.people) {
      const tr = p.traits;
      // everyone drifts a little over time; you have to keep earning attention
      this.lose(p, 'time', tr.fade * 0.004 * dt);
      if (sig.speaking) {
        if (sig.wpm != null && sig.wpm > 0) {
          if (sig.wpm < 105) this.lose(p, 'drag', tr.drag * 0.025 * dt * (105 - sig.wpm) / 30);
          else if (sig.wpm > 175) { this.lose(p, 'rush', tr.rush * 0.025 * dt * (sig.wpm - 175) / 30); if (tr.rush > .6 && p.fx == null) this.flash(p, 'confused', 2); }
          else p.att = clamp(p.att + 0.006 * dt);          // comfortable pace
        }
        if (sig.pitchRange != null) {
          if (sig.pitchRange < 3) this.lose(p, 'mono', tr.mono * 0.02 * dt * (3 - sig.pitchRange) / 1.5);
          else if (sig.pitchRange > 6) p.att = clamp(p.att + 0.008 * dt);
        }
        if (sig.loudRel != null && sig.loudRel < -8) {
          this.lose(p, 'quiet', tr.quiet * 0.03 * dt * Math.min(2, (-8 - sig.loudRel) / 4 + 0.5));
          if (tr.quiet > .7 && p.fx == null) this.flash(p, 'ear', 2);
        }
      } else if (sig.silence > 4) {
        this.lose(p, 'silence', tr.silence * 0.04 * dt);
        if (p.teacher && p.fx == null) this.flash(p, 'clock', 2.5);
      }
      if (sig.overTime && p.teacher && p.fx == null && Math.random() < dt / 6) this.flash(p, 'clock', 2.5);
      if (p.fx && this.t > p.fxUntil) p.fx = null;
      p.state = p.att > 0.72 ? 'engaged' : p.att > 0.48 ? 'neutral' : p.att > 0.26 ? 'restless' : 'gone';
    }
    if (Math.floor(this.t) !== this.lastSample) { this.lastSample = Math.floor(this.t); this.timeline.push({ t: this.lastSample, room: this.room() }); }
  };

  // one-off moments
  Crowd.prototype.event = function (kind, info) {
    this.events.push({ t: this.t, kind, info });
    for (const p of this.people) {
      const tr = p.traits;
      if (kind === 'filler') { this.lose(p, 'filler', tr.filler * 0.06); if (tr.filler > .7 || Math.random() < tr.filler * .5) this.flash(p, 'wince', 1.2); }
      if (kind === 'goodPause') { p.att = clamp(p.att + 0.05 + (1 - p.att) * 0.08); this.flash(p, 'lean', 1.6); }
      if (kind === 'midPause') { this.lose(p, 'hesitation', 0.012); }
      if (kind === 'question') { if (p.teacher || Math.random() < .3) this.flash(p, 'confused', 1.5); this.lose(p, 'uptalk', 0.01); }
    }
  };

  Crowd.prototype.room = function () { return this.people.reduce((a, p) => a + p.att, 0) / this.people.length; };

  // for the coach: when attention was lowest and what cost the most
  Crowd.prototype.summary = function () {
    const tl = this.timeline;
    const avg = tl.length ? tl.reduce((a, x) => a + x.room, 0) / tl.length : this.room();
    let low = tl[0] || { t: 0, room: this.room() };
    for (const x of tl) if (x.room < low.room) low = x;
    const causes = Object.entries(this.causes).filter(([k]) => k !== 'time').sort((a, b) => b[1] - a[1]);
    return { avg, low, end: this.room(), causes, gone: this.people.filter(p => p.state === 'gone').map(p => p.name) };
  };

  Crowd.PEOPLE = PEOPLE;

  /* ---------------- drawing ---------------- */
  const NS = 'http://www.w3.org/2000/svg';
  function el(tag, attrs, parent) { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; }
  const HAIR = {
    short: 'M-17,-6 C-18,-24 18,-24 17,-6 C12,-15 -10,-16 -17,-6Z',
    messy: 'M-18,-4 L-16,-20 L-9,-17 L-6,-26 L1,-19 L7,-26 L10,-17 L17,-21 L18,-4 C10,-14 -10,-14 -18,-4Z',
    long: 'M-19,16 C-24,-28 24,-28 19,16 L13,16 C15,-6 10,-14 0,-14 C-10,-14 -15,-6 -13,16Z',
    bob: 'M-19,6 C-22,-26 22,-26 19,6 L14,6 C14,-8 8,-14 0,-14 C-8,-14 -14,-8 -14,6Z',
    bun: 'M-17,-6 C-18,-24 18,-24 17,-6 C12,-15 -10,-16 -17,-6Z M-6,-26 a7,7 0 1,0 12,0 a7,7 0 1,0 -12,0'
  };
  const MOUTH = {
    smile: 'M-6,7 Q0,12 6,7', flat: 'M-5,8 L5,8', frown: 'M-6,10 Q0,5 6,10', open: 'M-4,7 Q0,14 4,7 Q0,9 -4,7Z',
    o: 'M-3,8 a3,3.5 0 1,0 6,0 a3,3.5 0 1,0 -6,0', smirk: 'M-5,8 Q2,10 6,5'
  };

  function CrowdView(svg, crowd) {
    this.svg = svg; this.crowd = crowd; this.g = {};
    svg.setAttribute('viewBox', '0 0 640 300');
    svg.innerHTML = '';
    // room: back wall, whiteboard, clock, desks
    el('rect', { x: 0, y: 0, width: 640, height: 300, fill: '#dfe6dc' }, svg);
    el('rect', { x: 0, y: 228, width: 640, height: 72, fill: '#b98a5e' }, svg);
    el('rect', { x: 120, y: 14, width: 300, height: 70, rx: 3, fill: '#f7f9f4', stroke: '#8c9a90', 'stroke-width': 3 }, svg);
    el('text', { x: 134, y: 40, 'font-size': 13, fill: '#3b6fd6', 'font-family': 'inherit' }, svg).textContent = 'Period 3: Speeches';
    el('text', { x: 134, y: 62, 'font-size': 11, fill: '#7a8a80', 'font-family': 'inherit' }, svg).textContent = '3 to 5 min each';
    const clock = el('g', { transform: 'translate(560,46)' }, svg);
    el('circle', { r: 20, fill: '#fff', stroke: '#38404f', 'stroke-width': 3 }, clock);
    this.hand = el('line', { x1: 0, y1: 0, x2: 0, y2: -14, stroke: '#38404f', 'stroke-width': 2.5, 'stroke-linecap': 'round' }, clock);
    el('line', { x1: 0, y1: 0, x2: 9, y2: 0, stroke: '#38404f', 'stroke-width': 3, 'stroke-linecap': 'round' }, clock);
    // seats: back row first so the front row overlaps it
    const pos = p => p.teacher ? [590, 200] : [110 + p.col * 130 + (p.row ? 40 : 0), p.row ? 150 : 205];
    const order = crowd.people.slice().sort((a, b) => (b.row === 1) - (a.row === 1) || (a.teacher ? 1 : 0) - (b.teacher ? 1 : 0));
    for (const p of order) {
      const [x, y] = pos(p), s = p.row === 1 ? 0.82 : 1;
      const wrap = el('g', { transform: `translate(${x},${y}) scale(${s})`, class: 'person', 'data-id': p.id }, svg);
      el('title', {}, wrap).textContent = p.name + ': ' + p.note;
      const body = el('g', { class: 'body' }, wrap);
      el('path', { d: 'M-26,40 C-26,14 26,14 26,40 L26,60 L-26,60Z', fill: p.top }, body);
      const head = el('g', { class: 'head' }, body);
      el('circle', { cx: 0, cy: 0, r: 17, fill: p.skin }, head);
      el('path', { d: HAIR[p.hairStyle], fill: p.hair }, head);
      const eyes = el('g', { class: 'eyes' }, head);
      el('ellipse', { cx: -6, cy: -1, rx: 2.2, ry: 2.6, fill: '#1b1b1b', class: 'eye' }, eyes);
      el('ellipse', { cx: 6, cy: -1, rx: 2.2, ry: 2.6, fill: '#1b1b1b', class: 'eye' }, eyes);
      const brows = el('g', { class: 'brows' }, head);
      el('path', { d: 'M-9,-7 L-3,-7', stroke: p.hair, 'stroke-width': 2, 'stroke-linecap': 'round', class: 'bl' }, brows);
      el('path', { d: 'M3,-7 L9,-7', stroke: p.hair, 'stroke-width': 2, 'stroke-linecap': 'round', class: 'br' }, brows);
      const mouth = el('path', { d: MOUTH.smile, stroke: '#5a2a22', 'stroke-width': 2, fill: 'none', 'stroke-linecap': 'round' }, head);
      const phone = el('g', { class: 'phone', opacity: 0 }, body);
      el('rect', { x: -6, y: 24, width: 12, height: 18, rx: 2, fill: '#222' }, phone);
      el('rect', { x: -4.5, y: 26, width: 9, height: 13, fill: '#7fd0ff' }, phone);
      const hand = el('ellipse', { cx: 20, cy: -2, rx: 5, ry: 7, fill: p.skin, class: 'earhand', opacity: 0 }, body);
      const bubble = el('text', { x: 18, y: -22, 'font-size': 20, 'font-weight': 800, fill: '#d9643f', opacity: 0 }, wrap);
      // desk in front
      if (!p.teacher) el('rect', { x: -40, y: 48, width: 80, height: 12, rx: 2, fill: '#c99a6a', stroke: '#9c7246' }, wrap);
      else el('rect', { x: -34, y: 30, width: 22, height: 28, rx: 2, fill: '#fff', stroke: '#999', transform: 'rotate(-8)' }, body); // clipboard
      this.g[p.id] = { wrap, body, head, eyes, mouth, phone, hand, bubble, brows };
    }
  }
  CrowdView.prototype.render = function (secs) {
    if (this.hand) this.hand.setAttribute('transform', `rotate(${(secs || 0) * 6})`);
    const t = this.crowd.t;
    for (const p of this.crowd.people) {
      const g = this.g[p.id]; if (!g) continue;
      let lean = 0, tilt = 0, drop = 0, mouth = 'flat', eyesY = 1, phone = 0, ear = 0, bubble = '', browUp = 0;
      if (p.state === 'engaged') { lean = -4; mouth = 'smile'; browUp = 1; }
      if (p.state === 'restless') { tilt = Math.sin(t * 1.7 + p.col) * 7; mouth = 'flat'; }
      if (p.state === 'gone') {
        if (p.traits.mono >= .9 || p.teacher) { drop = 8; tilt = 14; eyesY = 0.15; mouth = 'o'; bubble = p.teacher ? '' : 'z'; }
        else { drop = 6; phone = 1; eyesY = 0.6; mouth = 'flat'; }
        if (p.teacher) { eyesY = 1; drop = 0; tilt = 0; mouth = 'frown'; }
      }
      if (p.fx === 'lean') { lean = -8; browUp = 2; mouth = 'o'; }
      if (p.fx === 'wince') { mouth = 'smirk'; tilt = -6; }
      if (p.fx === 'confused') { mouth = 'frown'; tilt = 10; bubble = '?'; browUp = -1; }
      if (p.fx === 'ear') { ear = 1; tilt = 8; mouth = 'frown'; }
      if (p.fx === 'clock') { tilt = -18; mouth = 'flat'; }
      const blink = (Math.floor(t * 10 + p.col * 7) % 37 === 0) ? 0.1 : 1;
      g.body.setAttribute('transform', `translate(0,${drop + lean * .3}) scale(1,${1 + lean * -0.004})`);
      g.head.setAttribute('transform', `translate(0,${lean}) rotate(${tilt})`);
      g.eyes.setAttribute('transform', `translate(0,-1) scale(1,${eyesY * blink}) translate(0,1)`);
      g.mouth.setAttribute('d', MOUTH[mouth]);
      g.brows.setAttribute('transform', `translate(0,${-browUp * 1.5})`);
      g.phone.setAttribute('opacity', phone);
      g.hand.setAttribute('opacity', ear);
      g.bubble.textContent = bubble; g.bubble.setAttribute('opacity', bubble ? 1 : 0);
    }
  };

  const api = { Crowd, CrowdView, PEOPLE };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.TCrowd = api;
})(typeof self !== 'undefined' ? self : this);
