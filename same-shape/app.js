(() => {
'use strict';
const $ = id => document.getElementById(id);
const COLS = 240, SITE = 'https://benjibeeptan.github.io/same-shape/';
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const PROMPTS = {
  year: { chip: 'My 2026', lead: 'My 2026 looks like', ask: 'Draw how your 2026 went', x: MONTHS, y: ['great', 'grim'] },
  life: { chip: 'My whole life', lead: 'My life so far looks like', ask: 'Draw your whole life so far', x: ['born', 'now'], y: ['best times', 'hardest times'], ages: true },
  day: { chip: 'My energy at work', lead: 'My energy at work looks like', ask: 'Draw your energy through a workday', x: ['9 am', '5 pm'], y: ['buzzing', 'asleep'] },
  bank: { chip: 'My bank balance', lead: 'My bank balance looks like', ask: 'Draw your bank balance this month', x: ['payday', 'next payday'], y: ['rich', 'broke'] },
  exam: { chip: 'My motivation', lead: 'My motivation looks like', ask: 'Draw your motivation before a deadline', x: ['plenty of time', 'due tonight'], y: ['on it', 'nope'] },
  any: { chip: 'Any line', lead: 'This line looks like', ask: 'Draw any line at all', x: ['', ''], y: ['', ''] },
};
const bump = (x, c, w) => Math.exp(-((x - c) ** 2) / (2 * w * w));
const SHAPES = {
  'Rollercoaster': x => .15 + .7 * bump(x, .2, .08) + .45 * bump(x, .52, .07) + .75 * bump(x, .86, .09),
  'Hockey stick': x => .12 + .78 * x ** 7,
  'One big spike': x => .14 + .74 * bump(x, .45, .05),
  'Down, then back': x => .86 - .7 * bump(x, .55, .15),
  'Flat line': () => .5,
};
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const cv = $('paper'), cx = cv.getContext('2d');
let W = 0, H = 0, prompt = 'year', ys = new Array(COLS).fill(null), phase = 'idle', pen = null, last = null;
let hits = [], hit = null, revealAt = 0, reqId = 0, guess = '', lastGuess = 0, ready = false, hover = null, raf = 0, auto = 0, seed = 0, undo = [], mine = false, age = 0, notes = [], noting = false, noteAt = -1;

/* ---------- talking to the matcher ---------- */
const worker = new Worker('worker.js');
worker.onerror = () => fail();
worker.onmessage = ({ data: m }) => {
  if (m.type === 'error') return fail();
  if (m.type === 'ready') {
    ready = true;
    m.geo.map(([n], i) => [n.replace(/^the /, ''), i]).sort((a, b) => a[0].localeCompare(b[0]))
      .forEach(([n, i]) => $('where').add(new Option(n === 'world' ? 'World total' : n, i)));
    m.topics.forEach(t => $('topic').add(new Option(t, t)));
    return;
  }
  if (m.id !== reqId) return;
  if (m.type === 'guess') { if (phase === 'drawing' && m.results[0]) { guess = cap(title(m.results[0])) + '?'; draw(); } return; }
  hits = m.results;
  if (m.hit) hits = [m.hit, ...hits.filter(h => h.code !== m.hit.code)].slice(0, 9);
  if (!hits.length) { say('Nothing there has numbers in that shape. Try a wider search.'); phase = 'drawing'; hit = null; layout(); return; }
  show(0, true);
};
function fail() { say('The world data did not load. Check your connection and refresh the page.'); }
function say(t) { $('hint').textContent = t; }
const TIP = 'Take your time. Lift the pen and come back as often as you like.';

/* ---------- the drawing ---------- */
const ends = () => { let a = -1, b = -1; for (let i = 0; i < COLS; i++) if (ys[i] != null) { if (a < 0) a = i; b = i; } return [a, b]; };
function solid() { // the drawn stretch with any skipped gaps joined up
  const [a, b] = ends(), out = [];
  for (let i = a, p = a; i <= b; i++) {
    if (ys[i] != null) { p = i; out.push(ys[i]); continue; }
    let n = i; while (ys[n] == null) n++;
    out.push(ys[p] + (ys[n] - ys[p]) * (i - p) / (n - p));
  }
  return out;
}
const box = (w, h, k = 1) => ({ l: 18 * k, r: w - 18 * k, t: 34 * k, b: h - (PROMPTS[prompt].x.length > 2 || PROMPTS[prompt].ages ? 82 : 50) * k });
function put(px, py) {
  const B = box(W, H), c = Math.max(0, Math.min(COLS - 1, Math.round((px - B.l) / (B.r - B.l) * (COLS - 1))));
  const y = Math.max(0, Math.min(1, (B.b - py) / (B.b - B.t)));
  if (last && last.c !== c) { const d = Math.sign(c - last.c); for (let i = last.c + d; i !== c + d; i += d) ys[i] = last.y + (y - last.y) * (i - last.c) / (c - last.c); }
  else ys[c] = y;
  last = { c, y }; pen = { x: px, y: py };
}
function clear() {
  cancelAnimationFrame(auto); auto = 0; undo = []; mine = false; notes = []; stopNote(); ys.fill(null); hit = null; hits = []; guess = ''; pen = last = hover = null; phase = 'idle'; reqId++;
  if (location.hash) history.replaceState(null, '', location.pathname + location.search);
  say(TIP); layout();
}
const query = extra => ({ id: ++reqId, ys: solid(), geo: +$('where').value, topic: $('topic').value, ...extra });
function finish() {
  const [a, b] = ends();
  if (a < 0) return;
  if (b - a < COLS * .3) { phase = 'drawing'; pen = null; layout(); say('That one is too short to match. Draw a bit further across.'); return; }
  stopNote(); phase = 'thinking'; pen = null; worker.postMessage(query()); layout(); say(ready ? '' : 'Loading 60 years of world data…');
}
let moved = false;
function edit() { // back to the drawing, keeping everything drawn so far
  undo.push(snap()); if (undo.length > 60) undo.shift();
  mine = true; reqId++; hit = null; hits = []; hover = null; phase = 'drawing'; last = null; say(TIP); layout();
}
const snap = () => ({ ys: ys.slice(), notes: notes.slice() });
const back = () => { ({ ys, notes } = undo.pop()); };
const at = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
cv.addEventListener('pointerdown', e => {
  if (e.button) return;
  if (noting && phase !== 'shown' && ends()[0] >= 0) { e.preventDefault(); return askNote(column(at(e)[0])); }
  e.preventDefault(); cv.classList.add('mouse'); cv.focus({ preventScroll: true });
  if (!mine) clear(); // examples and shared lines make way; your own line is never wiped by a touch
  edit(); cv.setPointerCapture(e.pointerId); moved = false; put(...at(e)); draw();
});
cv.addEventListener('pointermove', e => {
  if (phase === 'drawing' && last && cv.hasPointerCapture(e.pointerId)) {
    const c0 = last.c;
    for (const p of (e.getCoalescedEvents?.() || []).concat(e)) put(...at(p));
    if (last.c !== c0) moved = true;
    live(); draw();
  } else if (phase === 'shown' && e.pointerType === 'mouse') { hover = at(e)[0]; draw(); }
});
cv.addEventListener('pointerleave', () => { if (hover != null) { hover = null; draw(); } });
// Lifting the pen never ends the drawing. Only the button (or Enter) does.
const lift = () => {
  if (phase !== 'drawing' || !last) return;
  const { c } = last, before = undo.at(-1);
  // A tap on a finished stretch would leave a one-point spike, so ignore it. Taps in empty space join up like dots.
  if (!moved && before && before.ys[c] != null) back();
  // Starting or stopping a whisker short of the edge still means the whole year.
  const [a, b] = ends(), R = COLS - 1;
  if (b - a > 20) { if (a && a < 10) ys.fill(ys[a], 0, a); if (b < R && R - b < 10) ys.fill(ys[b], b + 1); }
  last = pen = null; guess = ''; reqId++; layout();
};
cv.addEventListener('pointerup', lift); cv.addEventListener('pointercancel', lift);
function live() {
  const n = performance.now(), [a, b] = ends();
  if (!ready || n - lastGuess < 380 || b - a < COLS * .4) return;
  lastGuess = n; worker.postMessage(query({ quick: true, count: 1, seed: seed++ }));
}
cv.addEventListener('keydown', e => {
  const k = e.key; cv.classList.remove('mouse');
  if (k === 'Enter') { e.preventDefault(); return noting && ends()[0] >= 0 ? askNote(ends()[1]) : finish(); }
  if (k === 'Escape') return clear();
  if (!/^Arrow/.test(k)) return;
  e.preventDefault();
  if (!mine) clear();
  edit();
  const B = box(W, H), [, b] = ends(), y = b < 0 ? .5 : ys[b];
  if (k === 'ArrowLeft') { for (let i = Math.max(0, b - 5); i <= b; i++) ys[i] = null; return layout(); }
  const ny = Math.max(0, Math.min(1, y + (k === 'ArrowUp' ? .07 : k === 'ArrowDown' ? -.07 : 0)));
  last = b < 0 ? null : { c: b, y };
  put(B.l + Math.min(COLS - 1, b < 0 ? 0 : b + 6) / (COLS - 1) * (B.r - B.l), B.b - ny * (B.b - B.t));
  last = null; pen = null; layout();
});
function play(target, a, b, then) { // draws a line by itself: the examples and shared links
  clear(); phase = 'drawing';
  const t0 = performance.now(), D = calm.matches ? 1 : 1100;
  const tick = t => {
    const n = Math.min(1, Math.max(0, t - t0) / D), e = Math.round(a + (b - a) * n), B = box(W, H);
    for (let i = a; i <= e; i++) ys[i] = target(i);
    pen = { x: B.l + e / (COLS - 1) * (B.r - B.l), y: B.b - ys[e] * (B.b - B.t) }; draw();
    if (n < 1) auto = requestAnimationFrame(tick); else { auto = 0; pen = null; then(); }
  };
  auto = requestAnimationFrame(tick);
}

/* ---------- notes on the line ---------- */
const column = px => { const B = box(W, H), [a, b] = ends(); return Math.max(a, Math.min(b, Math.round((px - B.l) / (B.r - B.l) * (COLS - 1)))); };
const whenAt = i => { // "March", "age 12", or nothing for the other prompts
  const P = PROMPTS[prompt], f = i / (COLS - 1);
  if (P.x.length > 2) return new Date(2026, Math.min(11, Math.floor(f * 12)), 1).toLocaleDateString('en-AU', { month: 'long' });
  return P.ages && age ? `age ${Math.round(f * age)}` : '';
};
function stopNote() { noting = false; noteAt = -1; $('notebar').hidden = true; }
function askNote(i) {
  const near = notes.find(n => Math.abs(n.i - i) < 9);
  noteAt = near ? near.i : i; const w = whenAt(noteAt);
  $('notelabel').textContent = w ? `What happened ${w.startsWith('age') ? 'at' : 'in'} ${w}?` : 'What happened here?';
  $('notetext').value = near ? near.t : ''; $('notebar').hidden = false; $('notetext').focus(); draw();
}
$('note').onclick = () => { const on = !noting; stopNote(); noting = on; say(on ? 'Tap your line where something happened.' : TIP); layout(); };
$('notebar').onsubmit = e => {
  e.preventDefault(); const t = $('notetext').value.trim();
  undo.push(snap()); notes = notes.filter(n => n.i !== noteAt); if (t) notes.push({ i: noteAt, t });
  noteAt = -1; $('notebar').hidden = true;
  if (notes.length >= 8) { stopNote(); say('That is all the notes that fit. Undo one to swap it.'); } else say('Tap somewhere else to add another, or press Find my match.');
  layout();
};
$('notetext').onkeydown = e => { if (e.key === 'Escape') { stopNote(); say(TIP); layout(); cv.focus(); } };

/* ---------- words and numbers ---------- */
const poss = p => p + (/s$/.test(p) ? '’' : '’s');
const title = h => `${poss(h.place)} ${h.noun}`;
const y1 = h => h.y0 + h.values.length - 1;
function num(v, h) {
  const a = Math.abs(v), sign = v < 0 ? '−' : '', cur = h.fmt === 'usd' ? '$' : '';
  const big = [[1e12, ' trillion'], [1e9, ' billion'], [1e6, ' million']].find(([n]) => a >= n * .9995);
  const s = big ? (a / big[0]).toFixed(a / big[0] < 100 ? 1 : 0) + big[1] : a >= 100 ? Math.round(a).toLocaleString('en-AU') : a >= 10 || !a ? a.toFixed(1) : a >= 1 ? a.toFixed(h.fmt === 'pct' ? 1 : 2) : a.toPrecision(2);
  return sign + cur + s.replace(/\.0(?= |$)/, '') + (h.fmt === 'pct' ? '%' : '');
}
function peaks(h) {
  let hi = 0, lo = 0; h.values.forEach((v, i) => { if (v > h.values[hi]) hi = i; if (v < h.values[lo]) lo = i; });
  return { hi, lo };
}
function story(h) {
  const n = h.values.length - 1, { hi, lo } = peaks(h), v = i => num(h.values[i], h), y = i => h.y0 + i;
  if (h.flat) return `It was ${v(0)} in ${y(0)} and ${v(n)} in ${y(n)}. Not much happened.`;
  const mid = [[hi, 'peaked at'], [lo, 'bottomed out at']].filter(([i]) => i > 0 && i < n).sort((a, b) => a[0] - b[0]).map(([i, w]) => `${w} ${v(i)} in ${y(i)}`);
  return `It started at ${v(0)} in ${y(0)}${mid.length ? ', ' + mid.join(', ') : ''} and ended at ${v(n)} in ${y(n)}.`;
}
const cap = t => t[0].toUpperCase() + t.slice(1);
function measured(u) {
  if (u === '%') return '';
  if (u === 'by residents') return ' Counted as applications by residents.';
  if (u === 'a year') return ' Counted per year.';
  if (u.startsWith('per ')) return ` Counted ${u}.`;
  return u.startsWith('%') ? ` Measured as ${u.replace(/^% of/, 'a % of')}.` : ` Measured in ${u}.`;
}
const pct = h => Math.max(0, Math.min(99, Math.floor(h.r * 100)));
function verdict(h) {
  if (h.flat) return 'You drew a flat line, so here is something that barely moved.';
  const p = pct(h);
  return p >= 95 ? `${p}% match.` : p >= 82 ? `${p}% match, wobbles and all.` : `${p}% match. Nothing fits this one closely, so take that as a compliment.`;
}
const source = h => h.code[0] === '@'
  ? 'https://ourworldindata.org/grapher/share-elec-by-source'
  : `https://data.worldbank.org/indicator/${h.code.toUpperCase().replaceAll('_', '.')}?locations=${h.iso}`;

/* ---------- finding out why ---------- */
// Gemini's own site can't be opened with a question filled in, but Google's AI Mode (which runs on Gemini) can.
function why(h) {
  const n = h.values.length - 1, { hi, lo } = peaks(h), v = i => num(h.values[i], h), y = i => h.y0 + i, up = h.values[n] > h.values[0];
  const unit = h.unit === '%' ? '' : h.fmt === 'pct' ? ` (${h.unit})` : ` (measured in ${h.unit})`, when = `between ${h.y0} and ${y1(h)}`;
  let q;
  if (h.flat) q = `Why did ${title(h)}${unit} barely change ${when}?`;
  else {
    const mid = [[hi, 'peak'], [lo, 'low point']].filter(([i]) => i > 0 && i < n).sort((a, b) => a[0] - b[0]).map(([i, w]) => `a ${w} of ${v(i)} in ${y(i)}`);
    q = `What happened to ${title(h)}${unit} ${when}, and why? It went from ${v(0)} to ${v(n)}` + (mid.length ? `, with ${mid.join(' and ')}.` : '.');
  }
  return 'https://www.google.com/search?udm=50&q=' + encodeURIComponent(q);
}
const FULL = { 'the USA': 'the United States', 'the UK': 'the United Kingdom', 'the UAE': 'the United Arab Emirates', Georgia: 'Georgia (country)' };
function wiki(h) {
  const p = FULL[h.place] || h.place, c = h.code;
  const t = h.iso === '1W' ? cap(h.noun)
    : /^(ag_|er_)/.test(c) && !/frst/.test(c) ? `Agriculture in ${p}` : c[0] === '@' || /^eg_/.test(c) ? `Energy in ${p}`
    : /^st_/.test(c) ? `Tourism in ${p}` : /^is_(air|rrs)/.test(c) ? `Transport in ${p}` : /^it_/.test(c) ? `Telecommunications in ${p}`
    : /^(sp_|sm_)/.test(c) ? `Demographics of ${p}` : `Economy of ${p}`;
  return [t, 'https://en.wikipedia.org/w/index.php?search=' + encodeURIComponent(t)];
}

/* ---------- showing a result ---------- */
function show(i, fresh) {
  hit = hits[i]; phase = 'shown'; guess = ''; say(''); revealAt = performance.now();
  $('lead').textContent = PROMPTS[prompt].lead;
  $('who').textContent = title(hit);
  $('when').textContent = `from ${hit.y0} to ${y1(hit)}.`;
  $('verdict').textContent = verdict(hit);
  $('story').textContent = story(hit) + measured(hit.unit);
  $('source').href = source(hit);
  $('source').textContent = hit.code[0] === '@' ? 'Check it at Our World in Data' : 'Check it at the World Bank';
  $('why').href = why(hit);
  [$('wiki').textContent, $('wiki').href] = wiki(hit); $('wiki').textContent = 'Wikipedia: ' + $('wiki').textContent;
  if (fresh) {
    $('others').replaceChildren(...hits.map((h, k) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'other';
      const v = h.values, lo = Math.min(...v), hi = Math.max(...v), P = v.map((x, j) => `${(4 + j / (v.length - 1) * 112).toFixed(1)} ${(40 - (h.flat ? .5 : (x - lo) / (hi - lo)) * 34).toFixed(1)}`).join('L');
      b.innerHTML = `<svg viewBox="0 0 120 46" aria-hidden="true"><path d="M${P}"/></svg><span><b></b><small></small></span>`;
      b.querySelector('b').textContent = cap(title(h));
      b.querySelector('small').textContent = `${h.y0} to ${y1(h)}` + (h.flat ? '' : `, ${pct(h)}%`);
      b.onclick = () => { show(k); if (cv.getBoundingClientRect().top < 0) $('stage').scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth' }); };
      const row = document.createElement('div'), a = document.createElement('a'); row.className = 'row';
      a.className = 'ask'; a.textContent = 'Why?'; a.href = why(h); a.target = '_blank'; a.rel = 'noopener'; a.setAttribute('aria-label', `Ask Google what happened to ${title(h)}, opens in a new tab`);
      row.append(b, a); return row;
    }));
  }
  [...$('others').children].forEach((b, k) => b.firstChild.setAttribute('aria-pressed', k === i));
  history.replaceState(null, '', link());
  layout();
}
function layout() {
  const on = phase === 'shown';
  document.body.classList.toggle('shown', on);
  $('intro').inert = on; $('result').inert = !on; $('after').hidden = !on;
  const [a] = ends();
  $('doing').hidden = on; $('go').disabled = a < 0 || phase === 'thinking'; $('undo').disabled = !undo.length; $('wipe').disabled = a < 0; $('note').disabled = a < 0 || phase === 'thinking'; $('note').setAttribute('aria-pressed', noting);
  $('agebox').hidden = !PROMPTS[prompt].ages; cv.classList.toggle('noting', noting);
  draw();
}

/* ---------- painting ---------- */
let css = {};
function colours() {
  const s = getComputedStyle(document.documentElement), g = document.createElement('i'); document.body.append(g);
  for (const k of ['paper', 'ink', 'soft', 'grid', 'pen', 'mark']) { g.style.color = `var(--${k})`; css[k] = getComputedStyle(g).color; }
  g.remove(); css.hand = s.getPropertyValue('--hand'); css.head = s.getPropertyValue('--head');
}
const wob = i => Math.sin(i * 12.9898) * .5 + Math.sin(i * 4.1) * .5;
function paint(c, w, h, k, C, done) {
  const B = box(w, h, k), X = i => B.l + i / (COLS - 1) * (B.r - B.l), Y = v => B.b - v * (B.b - B.t);
  c.save(); c.fillStyle = C.paper; c.fillRect(0, 0, w, h);
  c.strokeStyle = C.grid; c.lineWidth = k; c.beginPath();
  const g = 24 * k; for (let x = B.l % g; x < w; x += g) { c.moveTo(x, 0); c.lineTo(x, h); } for (let y = B.b % g; y < h; y += g) { c.moveTo(0, y); c.lineTo(w, y); } c.stroke();
  const P = PROMPTS[prompt], hand = n => { c.font = `${n * k}px ${C.hand}`; };
  const text = (t, x, y, al, col, halo) => {
    c.textAlign = al; if (halo) { c.strokeStyle = C.paper; c.lineWidth = 6 * k; c.lineJoin = 'round'; c.strokeText(t, x, y); }
    c.fillStyle = col; c.fillText(t, x, y);
  };
  const months = P.x.length > 2 ? P.x : null, ages = P.ages ? age : 0, two = months || P.ages, yearY = B.b + (two ? 66 : 32) * k;
  if (months) { // a column per month, with the one under the pen lit up
    const cw = (B.r - B.l) / months.length, on = pen && !done ? Math.floor((pen.x - B.l) / cw) : -1, small = w < 700 * k;
    months.forEach((m, i) => {
      const x = B.l + i * cw;
      if (i % 2) { c.globalAlpha = .55; c.fillStyle = C.grid; c.fillRect(x, 0, cw, B.b + 8 * k); c.globalAlpha = 1; }
      if (i === on) { c.fillStyle = C.mark; c.beginPath(); c.roundRect(x + k, B.b + 13 * k, cw - 2 * k, 26 * k, 7 * k); c.fill(); }
      c.font = small ? `650 ${12 * k}px "Schibsted Grotesk",sans-serif` : `${28 * k}px ${C.hand}`;
      c.textAlign = 'center'; c.fillStyle = C.ink; c.fillText(m, x + cw / 2, B.b + (small ? 31 : 34) * k);
    });
  }
  if (ages) { // birth to now, marked at round ages, with the age under the pen lit up
    const step = [1, 2, 5, 10, 20].find(n => ages / n <= (w < 700 * k ? 7 : 12)) || 20, A = g => B.l + g / ages * (B.r - B.l), on = pen && !done ? Math.max(0, Math.min(ages, Math.round((pen.x - B.l) / (B.r - B.l) * ages))) : -1;
    hand(26);
    for (let g = 0; g < ages; g += step) {
      if (g / step % 2) { c.globalAlpha = .55; c.fillStyle = C.grid; c.fillRect(A(g), 0, Math.min(A(g + step), B.r) - A(g), B.b + 8 * k); c.globalAlpha = 1; }
      if (g && B.r - A(g) > 92 * k && !(on >= 0 && Math.abs(A(on) - A(g)) < 44 * k)) text(g, A(g), B.b + 34 * k, 'center', C.ink);
    }
    if (on < 0 || A(on) - B.l > 74 * k) text('born', B.l, B.b + 34 * k, 'left', C.ink);
    if (on < 0 || B.r - A(on) > 84 * k) text(`${ages} now`, B.r, B.b + 34 * k, 'right', C.ink);
    if (on >= 0) {
      const t = `age ${on}`, tw = c.measureText(t).width + 16 * k, x = Math.max(B.l, Math.min(B.r - tw, A(on) - tw / 2));
      c.fillStyle = C.mark; c.beginPath(); c.roundRect(x, B.b + 13 * k, tw, 28 * k, 7 * k); c.fill(); text(t, x + tw / 2, B.b + 34 * k, 'center', C.ink);
    }
  }
  c.strokeStyle = C.soft; c.lineWidth = 1.5 * k; c.beginPath(); c.moveTo(B.l, B.b + 8 * k); c.lineTo(B.r, B.b + 8 * k); c.stroke();
  const [a, b] = ends(), prog = done ? 1 : phase === 'shown' ? (calm.matches ? 1 : Math.min(1, (performance.now() - revealAt) / 1100)) : 0;
  const ease = 1 - (1 - prog) ** 2;
  c.textBaseline = 'alphabetic'; hand(24);
  if (!(hit && prog) && !months && !ages) { text(P.x[0], B.l, B.b + 32 * k, 'left', C.soft); text(P.x[1], B.r, B.b + 32 * k, 'right', C.soft); }
  if (!hit) { text(P.y[0], B.l, 24 * k, 'left', C.soft); text(P.y[1], B.l, B.b - 2 * k, 'left', C.soft, true); }

  let real = null; const taken = [];
  if (hit && a >= 0) {
    const q = solid(), v = hit.values, n = v.length, mean = z => z.reduce((s, x) => s + x, 0) / z.length;
    const mq = mean(q), mv = mean(v), sd = (z, m) => Math.sqrt(mean(z.map(x => (x - m) ** 2)));
    const s = hit.flat ? 1 / Math.abs(mv) : sd(q, mq) / (sd(v, mv) || 1);
    real = v.map((x, i) => ({ x: X(a) + i / (n - 1) * (X(b) - X(a)), y: Math.max(8 * k, Math.min(B.b + 6 * k, Y(mq + (x - mv) * s))) }));
    c.save(); c.beginPath(); c.rect(0, 0, X(a) - 12 * k + (X(b) - X(a) + 24 * k) * ease, h); c.clip();
    c.strokeStyle = C.mark; c.lineWidth = 17 * k; c.lineJoin = 'round'; c.lineCap = 'round'; c.beginPath(); real.forEach((p, i) => i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)); c.stroke();
    c.restore();
  }
  if (a >= 0) {
    if (!hit && !auto) { c.fillStyle = C.pen; ys.forEach((y, i) => { if (y != null && ys[i - 1] == null && ys[i + 1] == null) { c.beginPath(); c.arc(X(i), Y(y), 5 * k, 0, 7); c.fill(); } }); }
    const q = solid(); c.strokeStyle = C.pen; c.lineCap = 'round';
    for (let i = 1; i < q.length; i++) {
      c.lineWidth = (3 + wob(a + i) * .7) * k; c.beginPath(); c.moveTo(X(a + i - 1), Y(q[i - 1])); c.lineTo(X(a + i), Y(q[i])); c.stroke();
    }
  }
  if (real) {
    const n = real.length, shown = p => p.x <= X(a) + (X(b) - X(a)) * ease + 1;
    c.fillStyle = C.ink; if (n <= 40) for (const p of real) if (shown(p)) { c.beginPath(); c.arc(p.x, p.y, 2.4 * k, 0, 7); c.fill(); }
    c.globalAlpha = Math.max(0, prog * 3 - 2);
    hand(24); text(two ? `really ${hit.y0}` : hit.y0, Math.max(B.l, X(a)), yearY, 'left', C.ink); text(two ? `really ${y1(hit)}` : y1(hit), X(b), yearY, 'right', C.ink);
    const { hi, lo } = peaks(hit), tag = (i, dy) => {
      const t = num(hit.values[i], hit) + (i && i < n - 1 ? ` in ${hit.y0 + i}` : ''), tw = c.measureText(t).width / 2, p = real[i];
      const tx = Math.max(B.l + tw, Math.min(B.r - tw, p.x)), ty = Math.max(22 * k, Math.min(B.b + 2 * k, p.y + dy * k));
      taken.push([tx - tw, ty - 20 * k, tx + tw, ty + 6 * k]); text(t, tx, ty, 'center', C.ink, true);
    };
    if (!hit.flat) { hand(26); tag(hi, -18); tag(lo, 34); }
    c.globalAlpha = 1;
    if (hover != null && !done && prog === 1) {
      const i = Math.max(0, Math.min(n - 1, Math.round((hover - X(a)) / (X(b) - X(a)) * (n - 1)))), p = real[i], t = `${hit.y0 + i}: ${num(hit.values[i], hit)}`;
      c.strokeStyle = C.ink; c.lineWidth = 1.5; c.beginPath(); c.arc(p.x, p.y, 8, 0, 7); c.stroke();
      c.font = '600 15px "Schibsted Grotesk",sans-serif'; const tw = c.measureText(t).width + 20, tx = Math.max(4, Math.min(w - tw - 4, p.x - tw / 2)), ty = p.y > 70 ? p.y - 50 : p.y + 20;
      c.fillStyle = C.ink; c.beginPath(); c.roundRect(tx, ty, tw, 30, 6); c.fill(); c.textAlign = 'left'; c.fillStyle = C.paper; c.fillText(t, tx + 10, ty + 20);
    }
  }
  if (a >= 0 && (notes.length || noteAt >= 0) && !auto) { // what the person wrote, like on a whiteboard
    const q = solid(); hand(27);
    for (const n of notes) if (n.i >= a && n.i <= b) taken.push([X(n.i) - 7 * k, Y(q[n.i - a]) - 7 * k, X(n.i) + 7 * k, Y(q[n.i - a]) + 7 * k]);
    for (const n of [...notes].sort((x, y) => x.i - y.i)) {
      if (n.i < a || n.i > b) continue;
      const px = X(n.i), py = Y(q[n.i - a]), tw = c.measureText(n.t).width / 2, tx = Math.max(B.l + tw, Math.min(B.r - tw, px));
      const clash = y => y < 22 * k || y > B.b || taken.some(z => tx - tw < z[2] + 6 * k && tx + tw > z[0] - 6 * k && y - 20 * k < z[3] && y + 6 * k > z[1]);
      const spots = [-26, 44, -54, 72, -82, 100, -110, 128, -138, 156].map(d => py + d * k).filter(y => !clash(y));
      const crossed = y => q.some((v, j) => Math.abs(X(a + j) - tx) < tw + 3 * k && Y(v) > y - 22 * k && Y(v) < y + 8 * k);
      const ty = spots.find(y => Math.abs(y - py) < 84 * k && !crossed(y)) ?? spots[0] ?? Math.max(22 * k, py - 26 * k);
      taken.push([tx - tw, ty - 20 * k, tx + tw, ty + 6 * k]);
      c.strokeStyle = C.pen; c.lineWidth = 1.5 * k; c.beginPath(); c.moveTo(px, py); c.lineTo(px, ty < py ? ty + 8 * k : ty - 20 * k); c.stroke();
      c.fillStyle = C.paper; c.beginPath(); c.arc(px, py, 5.5 * k, 0, 7); c.fill(); c.lineWidth = 2.5 * k; c.stroke();
      text(n.t, tx, ty, 'center', C.pen, true);
    }
    if (noteAt >= a && noteAt <= b && !done) { c.strokeStyle = C.ink; c.lineWidth = 3 * k; c.beginPath(); c.arc(X(noteAt), Y(q[noteAt - a]), 11 * k, 0, 7); c.stroke(); }
  }
  c.restore(); return prog;
}
function idleArt(t) { // a pencilled example until someone draws
  const B = box(W, H), n = calm.matches ? 1 : Math.min(1, (t % 5200) / 2600), f = SHAPES.Rollercoaster;
  cx.save(); cx.strokeStyle = css.soft; cx.globalAlpha = .45; cx.lineWidth = 2; cx.setLineDash([3, 7]); cx.lineCap = 'round'; cx.beginPath();
  for (let i = 0; i <= 120 * n; i++) { const x = B.l + i / 120 * (B.r - B.l), y = B.b - f(i / 120) * .8 * (B.b - B.t); i ? cx.lineTo(x, y) : cx.moveTo(x, y); }
  cx.stroke(); cx.restore();
  cx.font = `${W < 600 ? 34 : 46}px ${css.hand}`; cx.textAlign = 'center'; cx.lineWidth = 8; cx.lineJoin = 'round'; cx.strokeStyle = css.paper; cx.fillStyle = css.pen;
  const words = PROMPTS[prompt].ask, y = H * .43; cx.strokeText(words, W / 2, y); cx.fillText(words, W / 2, y);
  return !calm.matches;
}
function draw() { if (!raf) raf = requestAnimationFrame(frame); }
function frame(t) {
  raf = 0; if (!W) return;
  const d = devicePixelRatio || 1; cx.setTransform(d, 0, 0, d, 0, 0);
  const age = paint(cx, W, H, 1, css); let more = phase === 'shown' && age < 1;
  if (phase === 'idle' && ends()[0] < 0) more = idleArt(t) && onScreen;
  if (pen && phase === 'drawing') {
    cx.fillStyle = css.pen; cx.beginPath(); cx.arc(pen.x, pen.y, 4, 0, 7); cx.fill();
    if (guess) {
      cx.font = `28px ${css.hand}`; const tw = cx.measureText(guess).width / 2; cx.textAlign = 'center'; cx.strokeStyle = css.paper; cx.lineWidth = 7; cx.lineJoin = 'round'; cx.fillStyle = css.ink;
      const x = Math.max(tw + 8, Math.min(W - tw - 8, pen.x)), y = pen.y > 90 ? pen.y - 42 : pen.y + 70; cx.strokeText(guess, x, y); cx.fillText(guess, x, y);
    }
  }
  if (phase === 'thinking') { cx.font = `30px ${css.hand}`; cx.textAlign = 'center'; cx.fillStyle = css.ink; cx.strokeStyle = css.paper; cx.lineWidth = 8; cx.strokeText('looking…', W / 2, 40); cx.fillText('looking…', W / 2, 40); }
  if (more) draw();
}
let onScreen = true;
new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; if (onScreen) draw(); }).observe(cv);
new ResizeObserver(() => {
  const r = cv.getBoundingClientRect(), d = devicePixelRatio || 1; W = r.width; H = r.height; cv.width = Math.round(W * d); cv.height = Math.round(H * d); draw();
}).observe(cv);

/* ---------- sharing ---------- */
const A64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
function link() {
  const [a, b] = ends(), q = solid(); let s = '';
  for (let i = 0; i < 48; i++) s += A64[Math.round(q[Math.round(i / 47 * (q.length - 1))] * 63)];
  return `#${prompt}${PROMPTS[prompt].ages && age ? '-' + age : ''}.${a}.${b}.${s}.${hit.code}.${hit.iso}.${hit.y0}.${hit.values.length}`;
}
function openLink() {
  const p = location.hash.slice(1).split('.'), [id, years] = (p[0] || '').split('-'); p[0] = id; if (p.length !== 8 || !Object.hasOwn(PROMPTS, p[0]) || !/^[\w-]{48}$/.test(p[3])) return;
  const a = +p[1], b = +p[2], v = [...p[3]].map(c => A64.indexOf(c) / 63);
  if (!(a >= 0 && b < COLS && b - a >= COLS * .3 && Number.isInteger(a) && Number.isInteger(b))) return;
  const f = i => { const x = (i - a) / (b - a) * 47, j = Math.min(46, x | 0); return v[j] + (v[j + 1] - v[j]) * (x - j); };
  if (PROMPTS[id].ages) setAge(years);
  pick(p[0]);
  play(f, a, b, () => { phase = 'thinking'; draw(); worker.postMessage({ type: 'lookup', id: ++reqId, code: p[4], iso: p[5], y0: +p[6], len: +p[7], ys: solid() }); $('sent').hidden = false; });
}
async function card() {
  const S = 1200, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d');
  const C = { paper: '#fdfdfb', ink: '#0b0d1f', soft: '#4a4e66', grid: '#e3e8f7', pen: '#2232d6', mark: '#ff8d7a', hand: css.hand, head: css.head };
  await Promise.all([document.fonts.load('900 80px Anybody'), document.fonts.load('60px "Nanum Pen Script"'), document.fonts.load('600 30px "Schibsted Grotesk"')]).catch(() => {});
  x.fillStyle = C.paper; x.fillRect(0, 0, S, S);
  const wrap = (t, w) => { const L = ['']; for (const q of t.split(' ')) { const n = (L.at(-1) + ' ' + q).trim(); if (x.measureText(n).width > w && L.at(-1)) L.push(q); else L[L.length - 1] = n; } return L; };
  x.fillStyle = C.ink; x.font = '600 44px "Schibsted Grotesk",sans-serif'; x.fillText(PROMPTS[prompt].lead, 64, 108);
  let size = 104, lines; do { size -= 4; x.font = `900 ${size}px Anybody,sans-serif`; lines = wrap(title(hit), S - 150); } while ((lines.length > 2 || lines.some(l => x.measureText(l).width > S - 150)) && size > 44);
  let y = 128; for (const l of lines) { x.fillStyle = C.mark; x.beginPath(); x.roundRect(52, y + size * .22, x.measureText(l).width + 26, size * .92, [14, 6, 18, 8]); x.fill(); x.fillStyle = C.ink; x.fillText(l, 64, y + size); y += size * 1.14; }
  x.font = '600 40px "Schibsted Grotesk",sans-serif'; x.fillText(`from ${hit.y0} to ${y1(hit)}` + (hit.flat ? '' : `. ${pct(hit)}% match.`), 64, y + 58);
  const top = Math.round(y + 96), ch = S - top - 150; x.save(); x.beginPath(); x.rect(0, top, S, ch); x.clip(); x.translate(0, top); paint(x, S, ch, 1.65, C, true); x.restore();
  x.fillStyle = '#2232d6'; x.fillRect(0, S - 150, S, 150);
  x.fillStyle = '#fff'; x.font = '600 34px "Schibsted Grotesk",sans-serif'; x.fillText('Blue: what I drew', 64, S - 88); x.fillStyle = C.mark; x.fillText('Highlighter: what really happened', 64, S - 40);
  x.textAlign = 'right'; x.fillStyle = '#fff'; x.font = '800 36px Anybody,sans-serif'; x.fillText('Same Shape', S - 64, S - 88); x.font = '26px "Schibsted Grotesk",sans-serif'; x.fillText('benjibeeptan.github.io/same-shape', S - 64, S - 42);
  return new Promise(r => c.toBlob(r, 'image/png'));
}
const save = (blob, name) => { const u = URL.createObjectURL(blob), a = document.createElement('a'); a.href = u; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 5000); };
const phone = matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [new File([''], 'a.png', { type: 'image/png' })] });
if (phone) $('save').textContent = 'Share picture';
$('save').onclick = async () => {
  const b = await card(), f = new File([b], 'same-shape.png', { type: 'image/png' });
  if (phone) { try { await navigator.share({ files: [f], text: `${PROMPTS[prompt].lead} ${title(hit)}, ${hit.y0} to ${y1(hit)}. ${SITE}` }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  save(b, 'same-shape.png'); toast('Picture saved to your downloads.');
};
$('copy').onclick = async () => { const u = SITE + link(); try { await navigator.clipboard.writeText(u); toast(notes.length ? 'Link copied. It opens your drawing and its match. Your notes stay private: they only appear in the picture.' : 'Link copied. It opens your drawing and its match.'); } catch { toast(u); } };
$('csv').onclick = () => save(new Blob([`year,"${title(hit).replaceAll('"', '""')} (${hit.unit})"\n` + hit.values.map((v, i) => `${hit.y0 + i},${+v.toPrecision(5)}`).join('\n') + '\n'], { type: 'text/csv' }), 'same-shape.csv');
const toast = t => { $('toast').textContent = t; };
$('go').onclick = finish;
$('undo').onclick = () => { if (!undo.length) return; back(); stopNote(); reqId++; phase = ends()[0] < 0 ? 'idle' : 'drawing'; layout(); };
$('wipe').onclick = () => { undo.push(snap()); ys.fill(null); notes = []; stopNote(); reqId++; phase = 'idle'; layout(); };
$('tweak').onclick = () => { $('sent').hidden = true; edit(); undo.pop(); layout(); $('stage').scrollIntoView({ block: 'nearest' }); };
$('again').onclick = () => { $('sent').hidden = true; clear(); toast(''); $('stage').scrollIntoView({ block: 'nearest' }); };

/* ---------- controls ---------- */
function setAge(v) { const n = Math.round(+v); age = n >= 2 && n <= 110 ? n : 0; if (+$('age').value !== n) $('age').value = age || ''; draw(); }
$('age').oninput = e => { setAge(e.target.value); if (hit) history.replaceState(null, '', link()); };
$('age').onkeydown = e => { if (e.key === 'Enter') e.target.blur(); };
function pick(id) { prompt = id; for (const b of $('chips').children) b.setAttribute('aria-pressed', b.dataset.id === id); cv.setAttribute('aria-label', `${PROMPTS[id].ask}. Drag across the paper, or use the arrow keys. Press Enter or the Find my match button when you are finished.`); if (hit) show(hits.indexOf(hit)); else layout(); }
for (const [id, p] of Object.entries(PROMPTS)) { const b = document.createElement('button'); b.type = 'button'; b.dataset.id = id; b.textContent = p.chip; b.onclick = () => pick(id); $('chips').append(b); }
for (const [n, f] of Object.entries(SHAPES)) { const b = document.createElement('button'); b.type = 'button'; b.textContent = n; b.onclick = () => { $('sent').hidden = true; play(i => f(i / (COLS - 1)), 0, COLS - 1, finish); }; $('shapes').append(b); }
for (const id of ['where', 'topic']) $(id).onchange = () => { if (phase === 'shown') finish(); };
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { colours(); draw(); });
addEventListener('hashchange', openLink);
colours(); pick('year'); say(TIP); layout();
document.fonts.load('30px "Nanum Pen Script"').then(draw, draw);
if (location.hash) openLink();
})();
