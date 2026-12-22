/* Hindsight: the street outside your office window.
   A small isometric (2:1, the "45 degree" view) pixel scene drawn in code. How the
   street looks comes from the economy: a boom fills it with shoppers, dancers and
   lit windows; a slump boards up shops and leaves people sleeping rough by campfires.
   Fire, confetti and fireworks are pixelfx effects (MIT, github.com/patch-gg/pixelfx),
   bundled in pfx.js. The 3x5 font is pixelfx's "mini" font. */
(function () {
  'use strict';
  const W = 400, H = 200;          // native pixels; the canvas is scaled up with crisp pixels
  const TW = 16, TH = 8;           // half a tile: 32 x 16 tiles

  // ---------- colours (one light, from the top left; ramps shift cool in shadow) ----------
  const hex = h => { h = h.replace('#', ''); const n = parseInt(h, 16); return (255 << 24) | ((n & 255) << 16) | (((n >> 8) & 255) << 8) | (n >> 16); };
  const mix = (a, b, t) => {
    const ch = (c, s) => (c >>> s) & 255;
    const m = s => Math.round(ch(a, s) * (1 - t) + ch(b, s) * t);
    return (255 << 24) | (m(16) << 16) | (m(8) << 8) | m(0);
  };
  const C = {
    asphalt: hex('3b3a40'), asphaltLit: hex('46454b'), line: hex('c9b884'),
    path: hex('a99f8c'), pathDark: hex('8f8676'), kerb: hex('6f6a62'),
    grass: hex('6c7a45'), grassDark: hex('65733f'), dirt: hex('7b6a52'),
    winOff: hex('2f3443'), winOn: hex('f0c766'), winWarm: hex('e8a25a'),
    board: hex('7a5a3a'), boardDark: hex('5a4129'),
    skin: [hex('f0c9a0'), hex('c9915f'), hex('8d5a3b'), hex('e2b48a')],
    cloth: [hex('b23a2a'), hex('3d5a80'), hex('6b7a3a'), hex('d9a441'), hex('5b4a6b'), hex('2f6f6a'), hex('c46d3b'), hex('e6dcc6')],
    dull: [hex('5c5a58'), hex('4c4f57'), hex('6a5f52'), hex('4f5547')],
    pants: [hex('2a2d3a'), hex('3e3a34'), hex('2f3d55')],
    tent: [hex('4f7a74'), hex('8a6d4a'), hex('6b6f7c')], blanket: [hex('6b5d8a'), hex('8a4b3a'), hex('55705a')],
    car: [hex('b23a2a'), hex('e6dcc6'), hex('3d5a80'), hex('d9a441'), hex('2f6f6a')],
    sign: hex('e9e0c9'), ink: hex('231f1c'), red: hex('b23a2a')
  };
  const BUILD = [ // facade, shade side, roof, awning
    { f: hex('9a5a43'), s: hex('6e3f37'), r: hex('5a3a33'), a: hex('b23a2a') },
    { f: hex('c2a475'), s: hex('8f7a62'), r: hex('7a6a55'), a: hex('3d5a80') },
    { f: hex('d8cba6'), s: hex('a1977f'), r: hex('8a8070'), a: hex('6b7a3a') },
    { f: hex('5f877f'), s: hex('41605d'), r: hex('3a4f4c'), a: hex('d9a441') },
    { f: hex('8a8478'), s: hex('625f5a'), r: hex('555048'), a: hex('b23a2a') },
    { f: hex('b07a52'), s: hex('80553f'), r: hex('6a4a38'), a: hex('2f6f6a') }
  ];

  // ---------- tiny pixel font (pixelfx "mini", 3x5) ----------
  const MINI = {
    A: '.#.|#.#|###|#.#|#.#', B: '##.|#.#|##.|#.#|##.', C: '.##|#..|#..|#..|.##', D: '##.|#.#|#.#|#.#|##.',
    E: '###|#..|##.|#..|###', F: '###|#..|##.|#..|#..', G: '.##|#..|#.#|#.#|.##', H: '#.#|#.#|###|#.#|#.#',
    I: '###|.#.|.#.|.#.|###', J: '..#|..#|..#|#.#|.#.', K: '#.#|#.#|##.|#.#|#.#', L: '#..|#..|#..|#..|###',
    M: '#.#|###|###|#.#|#.#', N: '##.|#.#|#.#|#.#|#.#', O: '.#.|#.#|#.#|#.#|.#.', P: '##.|#.#|##.|#..|#..',
    Q: '.#.|#.#|#.#|##.|.##', R: '##.|#.#|##.|#.#|#.#', S: '.##|#..|.#.|..#|##.', T: '###|.#.|.#.|.#.|.#.',
    U: '#.#|#.#|#.#|#.#|###', V: '#.#|#.#|#.#|#.#|.#.', W: '#.#|#.#|###|###|#.#', X: '#.#|#.#|.#.|#.#|#.#',
    Y: '#.#|#.#|.#.|.#.|.#.', Z: '###|..#|.#.|#..|###', 0: '###|#.#|#.#|#.#|###', 1: '.#.|##.|.#.|.#.|###',
    2: '##.|..#|.#.|#..|###', 3: '##.|..#|.#.|..#|##.', 4: '#.#|#.#|###|..#|..#', 5: '###|#..|##.|..#|##.',
    6: '.##|#..|###|#.#|###', 7: '###|..#|.#.|.#.|.#.', 8: '###|#.#|###|#.#|###', 9: '###|#.#|###|..#|##.',
    '$': '.#.|###|##.|.##|###', '%': '#.#|..#|.#.|#..|#.#', '!': '#|#|#|.|#', ' ': '.|.|.|.|.', '-': '...|...|###|...|...'
  };

  // ---------- the buffer ----------
  const buf = new Uint32Array(W * H);
  let base = new Uint32Array(W * H);  // sky, ground and buildings, redrawn only when the mood changes
  const px = (x, y, c) => { x |= 0; y |= 0; if (x >= 0 && y >= 0 && x < W && y < H) buf[y * W + x] = c; };
  const blend = (x, y, c, a) => { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= W || y >= H) return; const i = y * W + x; buf[i] = mix(buf[i], c, a); };
  const rect = (x, y, w, h, c) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) px(x + i, y + j, c); };
  // fill a convex polygon column by column, so edges stay pixel-exact
  function poly(pts, c) {
    let x0 = Infinity, x1 = -Infinity;
    pts.forEach(p => { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); });
    for (let x = Math.ceil(x0); x < Math.ceil(x1); x++) {
      const cx = x + 0.5; let lo = Infinity, hi = -Infinity;
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i], b = pts[(i + 1) % pts.length];
        if ((cx - a[0]) * (cx - b[0]) > 0 || a[0] === b[0]) continue;
        const y = a[1] + (b[1] - a[1]) * (cx - a[0]) / (b[0] - a[0]);
        lo = Math.min(lo, y); hi = Math.max(hi, y);
      }
      for (let y = Math.round(lo); y < Math.round(hi); y++) px(x, y, c);
    }
  }
  function text(s, x, y, c) {
    for (const ch of s.toUpperCase()) {
      const g = MINI[ch] || MINI[' ']; const rows = g.split('|');
      rows.forEach((r, j) => [...r].forEach((v, i) => { if (v === '#') px(x + i, y + j, c); }));
      x += rows[0].length + 1;
    }
    return x;
  }
  const textW = s => [...s.toUpperCase()].reduce((a, ch) => a + (MINI[ch] || MINI[' ']).split('|')[0].length + 1, -1);

  // ---------- isometric projection ----------
  const OX = 150, OY = 84;
  const P = (gx, gy, z = 0) => [OX + (gx - gy) * TW, OY + (gx + gy) * TH - z];
  function tile(gx, gy, w, d, c) { poly([P(gx, gy), P(gx + w, gy), P(gx + w, gy + d), P(gx, gy + d)], c); }
  // a box: left face looks at the street (+y), right face (+x) is in shade
  function box(gx, gy, w, d, h, cf, cs, ct) {
    const A = P(gx, gy + d), B = P(gx + w, gy + d), Cc = P(gx + w, gy);
    poly([A, B, [B[0], B[1] - h], [A[0], A[1] - h]], cf);
    poly([B, Cc, [Cc[0], Cc[1] - h], [B[0], B[1] - h]], cs);
    poly([P(gx, gy, h), P(gx + w, gy, h), P(gx + w, gy + d, h), P(gx, gy + d, h)], ct);
  }
  // a quad on the street-facing side of a box: u along x (tiles), v up (pixels)
  function onFront(gx, gy, d, u0, u1, v0, v1, c) {
    const a = P(gx + u0, gy + d, v0), b = P(gx + u1, gy + d, v0), e = P(gx + u1, gy + d, v1), f = P(gx + u0, gy + d, v1);
    poly([a, b, e, f], c);
  }
  function onSide(gx, gy, w, u0, u1, v0, v1, c) { // u along -y from the front corner
    const d0 = P(gx + w, gy + u0, v0), d1 = P(gx + w, gy + u1, v0), d2 = P(gx + w, gy + u1, v1), d3 = P(gx + w, gy + u0, v1);
    poly([d0, d1, d2, d3], c);
  }

  // ---------- the town ----------
  // buildings along the back of the street, gy -2..0
  const LOTS = [
    { gx: -3.2, w: 2.0, h: 52 }, { gx: -1.0, w: 1.8, h: 40 }, { gx: 1.0, w: 2.2, h: 64, sign: 'BANK' },
    { gx: 3.4, w: 1.6, h: 44, jobs: true }, { gx: 5.2, w: 2.0, h: 56 }, { gx: 7.4, w: 1.8, h: 38 }, { gx: 9.4, w: 2.4, h: 60 }
  ];
  LOTS.forEach((l, i) => { l.st = BUILD[i % BUILD.length]; l.gy = -2; l.d = 1.8; });

  // a seeded random so the town is the same every visit
  let seed = 7;
  const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };

  // ---------- mood ----------
  let mood = { m: 0, unemp: 5, unrest: 10, housing: 0, smog: 0, inflation: 2.5, growth: 2, approval: 50 };
  let moodKey = '';

  function drawSky() {
    // flat bands, dithered only where two meet
    const boom = Math.max(0, mood.m), slump = Math.max(0, -mood.m);
    const top = mix(mix(hex('8fb3c9'), hex('6f8fb5'), boom * 0.5), hex('8a8f96'), slump * 0.8);
    const mid = mix(mix(hex('c5d6d6'), hex('f2c28a'), boom * 0.7), hex('a7a8a6'), slump * 0.8);
    const low = mix(mix(hex('e3dcc4'), hex('f4a874'), boom * 0.6), hex('b9b4a6'), slump * 0.7);
    const bands = [top, mid, low];
    for (let y = 0; y < 110; y++) {
      const f = y / 110 * (bands.length - 1), k = Math.floor(f), t = f - k;
      for (let x = 0; x < W; x++) {
        const dz = ((x + y) & 1) ? 0.33 : 0.66;  // a two-step dither near each band edge
        const c = k >= bands.length - 1 ? bands[bands.length - 1] : (t > 0.85 || (t > 0.7 && dz < t - 0.35)) ? bands[k + 1] : bands[k];
        buf[y * W + x] = c;
      }
    }
    // haze from emissions sits on the horizon
    if (mood.smog > 0.05) for (let y = 40; y < 110; y++) for (let x = 0; x < W; x++)
      blend(x, y, hex('9a8a66'), Math.min(0.55, mood.smog * (y - 40) / 70));
    // a far skyline, low contrast
    seed = 3;
    for (let x = 0; x < W; x += 6 + Math.floor(rnd() * 8)) {
      const h = 14 + Math.floor(rnd() * 26), w = 6 + Math.floor(rnd() * 10);
      rect(x, 92 - h, w, h + 20, mix(hex('9aa4ad'), low, 0.45));
    }
  }

  function drawGround() {
    for (let gx = -10; gx < 20; gx++) for (let gy = -8; gy < 12; gy++) {
      let c = ((gx + gy) & 1) ? C.grass : C.grassDark;
      if (gy >= 0 && gy < 1) c = ((gx & 1) ? C.path : C.pathDark);
      else if (gy >= 1 && gy < 3) c = (gx & 1) ? C.asphalt : C.asphaltLit;
      else if (gy >= 3 && gy < 4) c = ((gx & 1) ? C.path : C.pathDark);
      tile(gx, gy, 1, 1, c);
    }
    // kerbs and the centre line
    for (let gx = -10; gx < 20; gx++) {
      tile(gx, 0.94, 1, 0.08, C.kerb); tile(gx, 2.94, 1, 0.08, C.kerb);
      tile(gx + 0.2, 1.96, 0.45, 0.08, C.line);
    }
  }

  function drawBuildings() {
    const boardFrac = clamp01((mood.unemp - 5.5) / 5);            // shops shut as jobs go
    const lit = clamp01(0.35 + mood.m * 0.5);
    LOTS.forEach((l, i) => {
      const s = l.st;
      box(l.gx, l.gy, l.w, l.d, l.h, s.f, s.s, s.r);
      // parapet line
      onFront(l.gx, l.gy, l.d, 0, l.w, l.h - 3, l.h - 2, s.s);
      // upper windows
      seed = 50 + i * 13;
      for (let v = 22; v < l.h - 6; v += 10) for (let u = 0.15; u < l.w - 0.2; u += 0.42) {
        const on = rnd() < lit;
        onFront(l.gx, l.gy, l.d, u, u + 0.22, v, v + 6, on ? (rnd() < 0.3 ? C.winWarm : C.winOn) : C.winOff);
      }
      for (let v = 22; v < l.h - 6; v += 10) for (let u = 0.2; u < l.d - 0.2; u += 0.5)
        onSide(l.gx, l.gy, l.w, u, u + 0.24, v, v + 6, rnd() < lit * 0.8 ? mix(C.winOn, s.s, 0.4) : mix(C.winOff, s.s, 0.3));
      // the shopfront
      const shut = !l.sign && !l.jobs && (i * 0.37 % 1) < boardFrac;
      if (shut) {
        onFront(l.gx, l.gy, l.d, 0.15, l.w - 0.15, 2, 14, C.board);
        for (let v = 4; v < 14; v += 3) onFront(l.gx, l.gy, l.d, 0.15, l.w - 0.15, v, v + 1, C.boardDark);
        const [sx, sy] = P(l.gx + l.w / 2, l.gy + l.d, 11);
        rect(sx - 11, sy - 1, 22, 7, C.sign); text('LEASE', sx - 9, sy, C.red);
      } else {
        onFront(l.gx, l.gy, l.d, 0.15, l.w - 0.15, 2, 14, lit > 0.45 ? mix(C.winOn, s.f, 0.25) : mix(C.winOff, C.winOn, 0.35));
        onFront(l.gx, l.gy, l.d, l.w * 0.45, l.w * 0.6, 0, 12, s.s);   // door
        // striped awning
        for (let k = 0; k < 8; k++) {
          const u0 = 0.05 + (l.w - 0.1) * k / 8, u1 = 0.05 + (l.w - 0.1) * (k + 1) / 8;
          onFront(l.gx, l.gy, l.d, u0, u1, 14, 18, k & 1 ? C.sign : s.a);
        }
      }
      if (l.sign || l.jobs) {
        const label = l.sign || 'JOBS';
        const [sx, sy] = P(l.gx + l.w / 2, l.gy + l.d, l.h - 10);
        const w = textW(label) + 4;
        rect(sx - (w >> 1), sy, w, 7, C.ink); text(label, sx - (w >> 1) + 2, sy + 1, l.jobs ? C.winOn : C.sign);
      }
    });
    // inflation shows up as price signs in shop windows
    if (mood.inflation > 4) {
      LOTS.forEach((l, i) => { if (i % 2) { const [sx, sy] = P(l.gx + 0.5, l.gy + l.d, 9); rect(sx - 1, sy - 1, 13, 7, C.red); text('$$$', sx, sy, C.sign); } });
    }
  }

  // ---------- people, cars and props ----------
  let people = [], cars = [], props = [], fires = [];
  function pick(a) { return a[Math.floor(rnd() * a.length)]; }
  function person(kind, gx, gy, extra = {}) {
    const poor = kind === 'sleep' || kind === 'sit' || kind === 'queue';
    return Object.assign({ kind, gx, gy, dir: rnd() < 0.5 ? -1 : 1, speed: 0.25 + rnd() * 0.2, phase: rnd() * 10,
      skin: pick(C.skin), top: poor ? pick(C.dull) : pick(C.cloth), legs: pick(C.pants), bag: rnd() < 0.5 ? pick(C.cloth) : 0 }, extra);
  }
  function populate() {
    seed = 99; people = []; cars = []; props = []; fires = [];
    const m = mood.m, u = mood.unemp;
    const walkers = Math.round(6 + Math.max(0, m) * 14 + Math.max(0, mood.growth) * 1.5);
    for (let i = 0; i < walkers; i++) people.push(person(rnd() < 0.3 + Math.max(0, m) * 0.4 ? 'shop' : 'walk', -3 + rnd() * 15, rnd() < 0.5 ? 0.3 + rnd() * 0.5 : 3.25 + rnd() * 0.5));
    if (m > 0.35) { // street party
      const n = Math.round((m - 0.3) * 18);
      for (let i = 0; i < n; i++) people.push(person(rnd() < 0.5 ? 'dance' : 'cheer', 4.6 + rnd() * 3.5, 3.2 + rnd() * 0.6));
    }
    // the jobs office queue grows with unemployment
    const q = Math.round(Math.max(0, u - 3.5) * 1.6);
    for (let i = 0; i < q; i++) people.push(person('queue', 4.0 + i * 0.28, 0.35 + (i % 2) * 0.12));
    // rough sleepers and campfires in a slump
    if (m < -0.15 || u > 6.5) {
      const n = Math.round(Math.max(-m, (u - 6) / 4) * 7);
      for (let i = 0; i < n; i++) people.push(person(rnd() < 0.55 ? 'sleep' : 'sit', -2.5 + i * 1.4 + rnd() * 0.4, 0.2 + rnd() * 0.15));
      const nf = Math.min(3, 1 + Math.floor(n / 3));
      for (let i = 0; i < nf; i++) {
        const gx = -1.6 + i * 4.2, gy = 4.6;
        fires.push({ gx, gy });
        for (let k = 0; k < 3; k++) people.push(person('sit', gx - 0.35 + k * 0.35, gy + (k === 1 ? -0.35 : 0.3)));
      }
    }
    // tents on the grass when housing is out of reach
    const tents = Math.min(5, Math.round(Math.max(0, mood.housing) * 6));
    for (let i = 0; i < tents; i++) props.push({ kind: 'tent', gx: 6 + i * 1.3, gy: 4.9 + (i % 2) * 0.5, c: pick(C.tent) });
    // a protest march when unrest boils over
    if (mood.unrest > 40) for (let i = 0; i < Math.round((mood.unrest - 30) / 6); i++)
      people.push(person('protest', -3 + i * 0.5, 2.0 + (i % 2) * 0.45, { dir: 1, speed: 0.22 }));
    // traffic
    const nc = Math.round(3 + Math.max(0, mood.growth) * 0.8 + Math.max(0, m) * 3);
    for (let i = 0; i < nc; i++) cars.push({ gx: -4 + rnd() * 18, lane: i % 2, speed: (0.9 + rnd() * 0.5) * (i % 2 ? -1 : 1), c: pick(C.car) });
    // lamps and trees along the front
    for (let gx = -3; gx < 13; gx += 3) props.push({ kind: 'lamp', gx: gx + 0.5, gy: 3.85 });
    for (let gx = -2; gx < 13; gx += 3) props.push({ kind: 'tree', gx: gx + 0.6, gy: 4.4 });
  }

  function drawPerson(p, t) {
    const [x0, y0] = P(p.gx, p.gy);
    const x = Math.round(x0), y = Math.round(y0);
    const step = Math.floor((t * 4 + p.phase) % 2);
    if (p.kind === 'sleep') { // lying under a blanket
      rect(x - 4, y - 2, 8, 2, p.blanketC || (p.blanketC = pick(C.blanket)));
      rect(x + 3, y - 3, 2, 2, p.skin); return;
    }
    if (p.kind === 'sit') { // hunched, knees up
      rect(x - 1, y - 6, 3, 2, p.skin); rect(x - 1, y - 4, 3, 3, p.top); rect(x - 2, y - 2, 2, 2, p.legs); rect(x + 1, y - 1, 2, 1, p.legs); return;
    }
    let hop = 0, arms = 0;
    if (p.kind === 'cheer') { hop = step ? 2 : 0; arms = 2; }
    if (p.kind === 'dance') { hop = Math.round(Math.abs(Math.sin(t * 5 + p.phase)) * 2); arms = step ? 1 : 3; }
    const yy = y - hop;
    // legs
    if (p.kind === 'walk' || p.kind === 'shop' || p.kind === 'protest') {
      px(x - 1, yy - 1, p.legs); px(x + 1, yy - 1, p.legs);
      px(x - 1 + step, yy - 2, p.legs); px(x + 1 - step, yy - 2, p.legs);
      px(x, yy - 3, p.legs);
    } else { rect(x - 1, yy - 3, 1, 3, p.legs); rect(x + 1, yy - 3, 1, 3, p.legs); px(x, yy - 3, p.legs); }
    // body and head
    rect(x - 1, yy - 7, 3, 4, p.top);
    rect(x - 1, yy - 10, 3, 3, p.skin);
    px(x - 1, yy - 10, mix(p.skin, C.ink, 0.5)); // hair
    px(x, yy - 10, mix(p.skin, C.ink, 0.5)); px(x + 1, yy - 10, mix(p.skin, C.ink, 0.5));
    // arms
    if (arms === 2) { px(x - 2, yy - 9 - step, p.top); px(x + 2, yy - 9 - (1 - step), p.top); px(x - 2, yy - 8, p.top); px(x + 2, yy - 8, p.top); }
    else if (arms) { px(x - 2, yy - 6 - arms, p.top); px(x + 2, yy - 4 - (4 - arms), p.top); }
    else { px(x - 2, yy - 6, p.top); px(x + 2, yy - 6, p.top); }
    if (p.kind === 'shop' && p.bag) rect(x + 2, yy - 5, 2, 3, p.bag);
    if (p.kind === 'protest') { px(x + 2, yy - 7, C.boardDark); px(x + 2, yy - 8, C.boardDark); rect(x + 1, yy - 13, 5, 4, C.sign); px(x + 2, yy - 12, C.red); px(x + 4, yy - 11, C.red); }
  }

  function drawCar(c) {
    const gy = c.lane ? 1.25 : 2.2;
    const [x, y] = P(c.gx, gy);
    // a tiny iso car: body, roof, wheels
    box(c.gx, gy, 0.9, 0.5, 4, c.c, mix(c.c, C.ink, 0.35), mix(c.c, hex('ffffff'), 0.2));
    box(c.gx + 0.2, gy + 0.05, 0.45, 0.4, 7, mix(c.c, hex('9fb3c9'), 0.5), mix(c.c, C.ink, 0.45), mix(c.c, hex('ffffff'), 0.3));
    px(x + 2, y + 1, C.ink); px(x + 10, y + 5, C.ink);
  }

  function drawProp(o, t) {
    const [x0, y0] = P(o.gx, o.gy); const x = Math.round(x0), y = Math.round(y0);
    if (o.kind === 'lamp') {
      rect(x, y - 16, 1, 16, hex('3b3a40')); rect(x - 1, y - 17, 3, 2, hex('3b3a40'));
      const on = mood.m < 0.6; // evening glow
      px(x, y - 15, on ? C.winOn : hex('8a8a8a'));
    } else if (o.kind === 'tree') {
      rect(x, y - 7, 1, 7, hex('5a4129'));
      const g = [hex('4d6a3a'), hex('6b8a45'), hex('88a556')];
      [[0, -12, 4], [-2, -10, 3], [2, -10, 3]].forEach(([dx, dy, r], k) => {
        for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (i * i + j * j <= r * r) px(x + dx + i, y + dy + j, i + j < -1 ? g[2] : i + j > 1 ? g[0] : g[1]);
      });
    } else if (o.kind === 'tent') {
      for (let j = 0; j < 7; j++) { rect(x - j, y - 7 + j, 1 + j * 2, 1, j < 3 ? mix(o.c, hex('ffffff'), 0.15) : o.c); }
      rect(x - 1, y - 3, 2, 3, mix(o.c, C.ink, 0.6));
    }
  }

  // ---------- effects (pixelfx) ----------
  const hasFx = typeof window.PFX !== 'undefined';
  const fxFrame = hasFx ? PFX.createFrame(W, H) : null;
  const fireFrame = hasFx ? PFX.createFrame(128, 128, -64, -112) : null;
  const fireImg = hasFx ? new ImageData(128, 128) : null;
  let fireFx = hasFx ? PFX.createFx(PFX.campfire, { x: 0, y: 0 }) : null;
  let bursts = [];
  function celebrate(kind) {
    if (!hasFx) return;
    if (kind === 'fireworks') for (let i = 0; i < 3; i++) bursts.push({ fx: PFX.createFx(PFX.firework, { x: 110 + i * 90, y: 60, seed: i + 1 }), delay: i * 0.9 });
    else bursts.push({ fx: PFX.createFx(PFX.confetti, { x: 220, y: 150, seed: 3 }), delay: 0 });
  }

  // ---------- the loop ----------
  let canvas, ctx, img, raf = 0, last = 0, t = 0, running = false;
  const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  function rebuildBase() {
    drawSky(); drawGround(); drawBuildings();
    base = buf.slice();
  }

  function frame(dt) {
    t += dt;
    buf.set(base);
    // move people and cars
    people.forEach(p => {
      if (p.kind === 'walk' || p.kind === 'shop' || p.kind === 'protest') {
        p.gx += p.dir * p.speed * dt;
        if (p.gx > 13) p.gx = -4; if (p.gx < -4) p.gx = 13;
      }
    });
    cars.forEach(c => { c.gx += c.speed * dt; if (c.gx > 14) c.gx = -5; if (c.gx < -5) c.gx = 14; });
    // painter's order: things further back first
    const things = [];
    people.forEach(p => things.push({ z: p.gx + p.gy, draw: () => drawPerson(p, t) }));
    cars.forEach(c => things.push({ z: c.gx + (c.lane ? 1.25 : 2.2) + 0.5, draw: () => drawCar(c) }));
    props.forEach(o => things.push({ z: o.gx + o.gy, draw: () => drawProp(o, t) }));
    fires.forEach(f => things.push({ z: f.gx + f.gy, draw: () => drawFire(f, dt) }));
    things.sort((a, b) => a.z - b.z).forEach(o => o.draw());
    if (fires.length && fireFx) fireFx.update(dt / Math.max(1, fires.length));
    // overlay effects
    if (hasFx && bursts.length) {
      PFX.clearFrame(fxFrame);
      bursts.forEach(b => { if (b.delay > 0) b.delay -= dt; else { b.fx.update(dt); b.fx.draw(fxFrame); } });
      bursts = bursts.filter(b => b.delay > 0 || !b.fx.done());
      PFX.composite(fxFrame, img.data, buf);
    } else {
      new Uint32Array(img.data.buffer).set(buf);
    }
    ctx.putImageData(img, 0, 0);
  }

  function drawFire(f) {
    const [x, y] = P(f.gx, f.gy);
    if (!fireFx) { rect(x - 2, y - 4, 4, 4, C.winWarm); return; }
    PFX.clearFrame(fireFrame); fireFx.draw(fireFrame);
    PFX.composite(fireFrame, fireImg.data, null);
    // shrink to street scale: sample every 3rd pixel, glow kept soft
    const d = fireImg.data, S = 3;
    for (let j = 0; j < 128; j += S) for (let i = 0; i < 128; i += S) {
      const k = (j * 128 + i) * 4, a = d[k + 3] / 255;
      if (a < 0.08) continue;
      const c = (255 << 24) | (d[k + 2] << 16) | (d[k + 1] << 8) | d[k];
      blend(Math.round(x + (i - 64) / S), Math.round(y + (j - 112) / S), c, a);
    }
  }

  function loop(now) {
    if (!running) return;
    const dt = Math.min(0.1, (now - last) / 1000 || 0.016); last = now;
    frame(dt);
    raf = requestAnimationFrame(loop);
  }

  function clamp01(x) { return Math.max(0, Math.min(1, x)); }

  const Street = {
    mount(el) {
      canvas = el; canvas.width = W; canvas.height = H;
      ctx = canvas.getContext('2d'); img = ctx.createImageData(W, H);
      rebuildBase(); populate(); frame(0);
      document.addEventListener('visibilitychange', () => document.hidden ? Street.stop() : Street.start());
      Street.start();
    },
    start() { if (running || reduce || !canvas) return; running = true; last = performance.now(); raf = requestAnimationFrame(loop); },
    stop() { running = false; cancelAnimationFrame(raf); },
    // s: the game state's latest numbers
    setMood(raw) {
      const n = (v, d) => (typeof v === 'number' && isFinite(v)) ? v : d;
      const s = { gap: n(raw.gap, 0), unemployment: n(raw.unemployment, 5), approval: n(raw.approval, 50), realWageGrowth: n(raw.realWageGrowth, 0),
        inflation: n(raw.inflation, 2.5), unrest: n(raw.unrest, 10), housing: n(raw.housing, 0), emissions: n(raw.emissions, 100), growth: n(raw.growth, 0) };
      const m = Math.max(-1, Math.min(1, (s.gap * 0.18) - (s.unemployment - 5) * 0.22 + (s.approval - 50) / 60 + (s.realWageGrowth || 0) * 0.08 - Math.max(0, s.inflation - 4) * 0.08));
      mood = { m, unemp: s.unemployment, unrest: s.unrest, housing: s.housing, smog: Math.max(0, (s.emissions - 80) / 80), inflation: s.inflation, growth: s.growth, approval: s.approval };
      const key = [Math.round(m * 10), Math.round(s.unemployment * 2), Math.round(s.unrest / 10), Math.round(s.housing * 6), Math.round(mood.smog * 8), s.inflation > 4].join('|');
      if (key !== moodKey) { moodKey = key; if (canvas) { rebuildBase(); populate(); frame(0); } }
      return m;
    },
    celebrate,
    describe() { // for screen readers
      const m = mood.m;
      return m > 0.35 ? 'The street is packed: people shopping, cheering and dancing.' :
        m < -0.3 ? 'The street is grim: shops boarded up, a long line outside the jobs office, people sleeping rough by campfires.' :
        m < 0 ? 'The street is quiet. A few shops have closed.' : 'An ordinary day on the street: people going to work and shopping.';
    }
  };
  window.Street = Street;
})();
