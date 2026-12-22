/* Hindsight: a street in a Chinese city, 1979 to 2001, seen from the same window.
   It starts with grey courtyard houses, state shops and bicycles. Stalls, neon, cranes and towers arrive with the reforms and the money.
   Characters are baked from Fusion Pixel Font by TakWolf (SIL Open Font License 1.1, github.com/TakWolf/fusion-pixel-font). */
(function () {
  'use strict';
  const GLYPHS = {"8":{"百":"fe,10,7c,44,7c,44,7c,0","货":"2e,d8,4e,38,44,54,ee,0","银":"7e,92,fe,52,fe,54,7a,0","行":"5e,80,5e,c4,44,44,4c,0","招":"5e,ea,52,60,de,52,de,0","工":"0,7c,10,10,10,10,fe,0","面":"fe,10,fe,aa,ba,aa,fe,0","茶":"44,fe,38,54,ba,10,b6,0","理":"fe,6a,7e,ea,7e,c8,3e,0","发":"a4,fe,20,5c,54,88,b6,0","酒":"be,14,be,36,a2,be,be,0","楼":"6a,dc,6a,d0,fe,54,7a,0","电":"20,fc,a4,fc,a4,fa,3c,0","器":"ee,aa,7c,fe,6c,aa,ee,0","书":"24,fa,28,fc,24,2c,20,0","店":"8,7e,48,4e,5c,52,9e,0","服":"7e,52,70,5e,7a,54,ba,0","装":"28,be,68,bc,fe,68,b6,0","出":"10,54,54,7c,92,92,fe,0","租":"ec,54,fc,54,fc,d4,5e,0","粮":"a4,5e,f2,5e,fa,d4,5a,0","厂":"7e,40,40,40,40,40,80,0","公":"28,28,44,92,10,24,fa,0","平":"7c,10,54,18,fe,10,10,0","涨":"b4,16,b4,2e,74,96,b6,0","资":"9e,28,96,7c,44,10,64,0","罢":"fe,aa,fe,38,fe,44,fa,0","福":"de,c,ec,40,fe,d6,5e,0","人":"10,10,10,28,28,44,82,0","民":"fc,84,fc,90,fc,88,e4,0","大":"10,fe,10,10,28,24,c2,0","饭":"5e,70,9e,52,5a,54,6a,0","邮":"2e,fa,ac,fa,aa,fe,8,0","局":"7c,44,7e,42,7a,4a,b4,0","照":"de,aa,fe,b2,ee,0,aa,0","相":"5e,f2,5e,72,de,52,5e,0","网":"fe,82,d6,aa,d6,82,86,0","吧":"3e,ea,aa,be,e0,22,1e,0","时":"4,fe,a4,f4,ac,e4,c,0","间":"be,2,ba,aa,ba,aa,ba,0","就":"26,f4,5e,74,24,b4,6a,0","是":"7c,44,fe,10,5c,50,be,0","金":"38,44,ba,10,ba,54,fe,0","钱":"6a,9c,e8,5c,ea,44,6a,0","效":"24,f6,5a,8a,5a,24,da,0","率":"10,fe,54,20,54,fe,10,0","生":"10,50,7c,90,7c,10,fe,0","命":"38,44,ba,6c,aa,ee,8,0","改":"e8,2e,34,d4,88,a8,d6,0","革":"28,fe,28,7c,54,fe,10,0","开":"7c,28,28,fe,28,48,88,0","放":"24,f6,4a,7a,54,54,ba,0","好":"2e,22,f4,5e,64,34,cc,0","安":"10,fe,92,7c,28,18,e6,0","全":"38,44,ba,10,7c,10,fe,0","产":"10,7e,24,7e,40,40,80,0"},"10":{"百":"3fe,40,1fc,104,104,1fc,104,104,1fc,0","货":"a6,1b8,2a2,fe,84,a4,a4,58,386,0","大":"20,20,3fe,20,20,50,50,88,306,0","楼":"aa,a8,3fe,98,1aa,1fe,2a4,29c,e2,0","银":"13e,1e2,23e,3e2,be,3e8,aa,a4,f2,0","行":"13e,200,80,17e,304,104,104,104,11c,0","改":"20,3be,a4,c4,394,214,288,398,66,0","革":"88,3fe,88,f8,20,1fc,124,3fe,20,0","开":"3fe,88,88,88,3fe,88,108,108,208,0","放":"110,3fe,124,104,1d4,254,248,58,1a6,0","人":"20,20,20,20,50,50,88,104,202,0","民":"1fc,104,104,1fc,110,1fe,110,10a,3c6,0","福":"17e,100,3bc,a4,fe,14a,37e,1ca,17e,0","招":"17e,10a,392,126,100,1be,322,122,33e,0","工":"1fc,20,20,20,20,20,20,20,3fe,0","时":"4,384,2be,284,3a4,294,284,384,c,0","间":"27e,102,fa,28a,2fa,28a,28a,2fa,206,0","就":"8a,3ca,3e,3c8,248,3d4,94,2a4,2a6,0","是":"1fc,104,1fc,104,3fe,20,13c,1a0,27e,0","金":"70,88,104,2fa,20,1fc,20,a8,3fe,0","钱":"114,1be,210,3be,110,394,108,19a,126,0","喜":"20,3fe,20,1fc,88,50,3fe,104,1fc,0","春":"1fc,20,1fc,40,3fe,88,1fc,28a,f8,0"}};

  let K, X, S;       // the drawing tools, this file's colours, and what the street should show
  const colours = () => { const h = K.hex; return {
    brick: h('7f8583'), brickS: h('5d6466'), brickL: h('969c98'), tile: h('4c585c'), tileL: h('66747a'), tileD: h('374145'), green: h('3f7560'), greenL: h('5c9a7c'), greenD: h('2b5445'), gold: h('d9a63a'), goldL: h('f0cd6e'), goldD: h('a87b20'),
    red: h('b3312a'), redL: h('d2503f'), redD: h('7e221f'), wood: h('6b4128'), woodD: h('4a2c1c'), cream: h('ded3b4'), creamS: h('aaa088'), conc: h('a8a59a'), concS: h('7d7b74'), ink: h('231f1c'), stone: h('cfc8b6'), stoneS: h('9b9482'),
    blue: h('3a5273'), navy: h('2c3b52'), olive: h('5a6644'), grey: h('6b7074'), glass: h('7fa9b8'), glassS: h('557f92'), glassL: h('a9cbd2'), pink: h('f06a9a'), cyan: h('62d0d8'), white: h('f3eee0'), jade: h('4f8f8a') }; };

  // ---------- Chinese lettering ----------
  function glyph(ch, x, y, c, size, slope) {
    const g = GLYPHS[size][ch]; if (!g) return;
    g.split(',').forEach((r, j) => { const b = parseInt(r, 16); for (let i = 0; i < size; i++) if (b >> (size - 1 - i) & 1) K.px(x + i, y + j + (slope ? (i >> 1) * slope : 0), c); });
  }
  const across = (s, x, y, c, size) => [...s].forEach((ch, i) => glyph(ch, x + i * size, y, c, size));
  // a board hanging down the front of a shop
  function board(s, x, y, back, ink, edge) {
    const h = s.length * 8 + 3; K.rect(x, y, 11, h, edge || X.ink); K.rect(x + 1, y + 1, 9, h - 2, back);
    [...s].forEach((ch, i) => glyph(ch, x + 2, y + 2 + i * 8, ink, 8));
  }
  // a board lying flat across the top of a building
  function plate(s, gx, gy, z, back, ink, size = 8) {
    const [x, y] = K.P(gx, gy, z), w = s.length * size + 3; K.rect(x - (w >> 1), y, w, size + 3, X.ink); K.rect(x - (w >> 1) + 1, y + 1, w - 2, size + 1, back); across(s, x - (w >> 1) + 2, y + 2, ink, size);
  }
  // a red slogan painted along the wall, following its slant
  function slogan(s, gx, gy, z) {
    const [x, y] = K.P(gx, gy, z), w = s.length * 9 + 3;
    for (let i = 0; i < w; i++) for (let j = 0; j < 11; j++) K.px(x + i, y + (i >> 1) + j, j === 0 || j === 10 ? X.redD : X.red);
    [...s].forEach((ch, i) => { const k = 2 + i * 9; glyph(ch, x + k, y + (k >> 1) + 2, X.goldL, 8, 1); });
  }

  // ---------- roofs with a curve in them ----------
  // u runs along the building, v from the eaves up to the ridge. The slope steepens near the top and the corners turn up.
  function roof(gx, gy, w, d, z, rise, [mid, light, dark], over = 0.22) {
    const wide = w + over * 2, half = d / 2 + over;
    for (let v = 0; v <= 1; v += 0.4 / rise / 1.6) {
      const lift = z + rise * Math.pow(v, 1.7);
      for (let u = 0; u <= wide; u += 0.028) {
        const e = Math.abs(2 * u / wide - 1), up = 4.5 * Math.pow(e, 7) * (1 - v), [x, y] = K.P(gx - over + u, gy + d + over - v * half, lift + up);
        const k = Math.floor(u * 6.2) + 0.0, f = u * 6.2 - k;
        K.px(x, y, v < 0.05 ? light : f < 0.3 ? dark : v > 0.75 ? light : mid);
      }
    }
    // the gable end, in shade
    const a = K.P(gx + w + over, gy + d + over * 0.6, z), b = K.P(gx + w + over, gy - over * 0.6, z), c = K.P(gx + w + over, gy + d / 2, z + rise);
    K.poly([a, b, c], K.mix(dark, X.ink, 0.25));
    // ridge, with a curl at each end
    for (let u = -over; u <= w + over; u += 0.03) { const [x, y] = K.P(gx + u, gy + d / 2, z + rise); K.px(x, y - 1, light); K.px(x, y, dark); K.px(x, y - 2, light); }
    [[-over, -1], [w + over, 1]].forEach(([u, s]) => { const [x, y] = K.P(gx + u, gy + d / 2, z + rise); K.rect(x - (s < 0 ? 0 : 1), y - 5, 2, 4, dark); K.px(x + s, y - 6, dark); });
  }
  const GREY = () => [X.tile, X.tileL, X.tileD], JADE = () => [X.green, X.greenL, X.greenD], GOLD = () => [X.gold, X.goldL, X.goldD];

  function lantern(x, y, big) {
    const r = big ? 3 : 2;
    for (let j = -r; j <= r; j++) for (let i = -r - 1; i <= r + 1; i++) if (i * i / ((r + 1.3) ** 2) + j * j / ((r + 0.4) ** 2) <= 1) K.px(x + i, y + j, i < -r * 0.3 ? X.redL : i > r * 0.6 ? X.redD : X.red);
    K.rect(x - 1, y - r - 1, 3, 1, X.goldL); K.rect(x - 1, y + r, 3, 1, X.goldL); K.px(x, y + r + 1, X.gold); K.px(x, y + r + 2, X.gold);
  }

  // ---------- buildings ----------
  function windows(l, seed, lit, frame) {
    K.seed(seed); const c = K.C;
    for (let v = 21; v < l.h - 7; v += 10) for (let u = 0.16; u < l.w - 0.2; u += 0.44) {
      const on = K.rnd() < lit; K.onFront(l.gx, l.gy, l.d, u - 0.03, u + 0.27, v - 1, v + 7, frame); K.onFront(l.gx, l.gy, l.d, u, u + 0.24, v, v + 6, on ? K.rnd() < 0.3 ? c.winWarm : c.winOn : c.winOff);
    }
    for (let v = 21; v < l.h - 7; v += 10) for (let u = 0.2; u < l.d - 0.2; u += 0.5) K.onSide(l.gx, l.gy, l.w, u, u + 0.24, v, v + 6, K.rnd() < lit * 0.8 ? K.mix(c.winOn, l.s, 0.4) : K.mix(c.winOff, l.s, 0.3));
  }
  function shop(l, open, awning) {
    K.onFront(l.gx, l.gy, l.d, 0.12, l.w - 0.12, 1, 14, open ? K.mix(K.C.winOn, l.f, S.lit > 0.45 ? 0.2 : 0.55) : X.wood);
    for (let u = 0.12; u < l.w - 0.1; u += 0.28) K.onFront(l.gx, l.gy, l.d, u, u + 0.05, 1, 14, X.redD);
    if (awning) for (let k = 0; k < 9; k++) K.onFront(l.gx, l.gy, l.d, 0.04 + (l.w - 0.08) * k / 9, 0.04 + (l.w - 0.08) * (k + 1) / 9, 14, 18, k & 1 ? X.white : awning);
  }
  // a work unit's flats: balconies, washing, and a coal stove pipe out of each window
  function flats(l) {
    K.box(l.gx, l.gy, l.w, l.d, l.h, l.f, l.s, X.concS); windows(l, 50 + l.i * 13, S.lit, K.mix(l.f, X.ink, 0.3));
    K.seed(80 + l.i);
    for (let v = 19; v < l.h - 8; v += 10) {
      K.onFront(l.gx, l.gy, l.d, 0.05, l.w - 0.05, v, v + 1, l.s); K.onFront(l.gx, l.gy, l.d, 0.05, l.w - 0.05, v + 1, v + 3, K.mix(l.f, X.white, 0.25));
      for (let u = 0.2; u < l.w - 0.3; u += 0.21) if (K.rnd() < 0.42) K.onFront(l.gx, l.gy, l.d, u, u + 0.12, v + 1, v + 5, K.pick(S.rich ? [X.pink, X.goldL, X.cyan, X.white, X.redL] : [X.blue, X.white, X.olive, X.navy]));
    }
    shop(l, true, l.a);
  }
  function lots() {
    const o = [
      { kind: 'flats', gx: -7.8, w: 2.1, h: 46, f: X.conc, s: X.concS, a: X.jade }, { kind: 'yard', gx: -5.4, w: 1.9, h: 20 },
      { kind: 'store', gx: -3.2, w: 2.2, h: 50, f: X.cream, s: X.creamS }, { kind: 'tea', gx: -0.7, w: 1.7, h: 28 },
      { kind: 'bank', gx: 1.3, w: 2.1, h: 52, f: X.stone, s: X.stoneS }, { kind: 'jobs', gx: 3.7, w: 1.5, h: 24, f: X.brick, s: X.brickS },
      { kind: 'noodles', gx: 5.5, w: 1.9, h: 21 }, { kind: 'flats', gx: 7.7, w: 1.9, h: 44, f: K.hex('9c6a50'), s: K.hex('704a3c'), a: X.redL }, { kind: 'works', gx: 9.9, w: 2.6, h: 32, f: K.hex('8f5746'), s: K.hex('663d36') }];
    o.forEach((l, i) => { l.i = i; l.gy = -2; l.d = 1.8; });
    return o;
  }
  const front = l => [l.gx, l.gy, l.d];
  function building(l) {
    const { box, onFront, rect, P } = K;
    if (l.kind === 'flats') { flats(l); if (S.neon) { const [x, y] = P(l.gx + l.w - 0.15, l.gy + l.d, l.h - 2); board(l.i ? '酒楼' : '照相', x - 9, y, l.i ? X.redD : X.navy, l.i ? X.goldL : X.cyan, l.i ? X.pink : X.cyan); } return; }
    if (l.kind === 'yard' || l.kind === 'noodles' || l.kind === 'tea') {
      const two = l.kind === 'tea', grey = l.kind === 'yard';
      box(l.gx, l.gy, l.w, l.d, l.h, grey ? X.brick : K.hex('8d3a2c'), grey ? X.brickS : K.hex('5f2620'), X.tileD);
      if (grey) { // a courtyard wall: brick courses, a red gate with brass studs, and couplets either side
        for (let v = 2; v < l.h; v += 3) onFront(...front(l), 0, l.w, v, v + 0.8, X.brickS);
        onFront(...front(l), 0.62, 1.28, 0, 15, X.redD); onFront(...front(l), 0.68, 0.94, 0, 14, X.red); onFront(...front(l), 0.97, 1.22, 0, 14, X.red);
        [[0.78, 9], [0.78, 5], [1.08, 9], [1.08, 5]].forEach(([u, v]) => onFront(...front(l), u, u + 0.07, v, v + 1.4, X.goldL));
        onFront(...front(l), 0.48, 0.58, 2, 14, X.redL); onFront(...front(l), 1.32, 1.42, 2, 14, X.redL); onFront(...front(l), 0.16, 0.36, 7, 13, K.C.winOn); onFront(...front(l), 1.54, 1.74, 7, 13, K.C.winOn);
        const [x, y] = P(l.gx + 0.95, l.gy + l.d, 22); lantern(x - 8, y + 5); lantern(x + 9, y + 13);
        roof(l.gx, l.gy, l.w, l.d, l.h - 1, 15, GREY()); return;
      }
      shop(l, true);
      for (let u = 0; u < l.w; u += l.w / 4 - 0.02) onFront(...front(l), u, u + 0.08, 0, l.h - 2, X.red);
      onFront(...front(l), 0, l.w, 14, 16, X.green); onFront(...front(l), 0, l.w, 16, 17, X.goldL);
      if (two) { for (let u = 0.14; u < l.w - 0.2; u += 0.3) onFront(...front(l), u, u + 0.2, 19, 25, K.C.winWarm); roof(l.gx, l.gy + 0.2, l.w, l.d, 15.5, 4, JADE(), 0.26); }
      roof(l.gx, l.gy, l.w, l.d, l.h - 1, 15, two ? JADE() : GREY());
      const [x, y] = P(l.gx + l.w / 2, l.gy + l.d, l.h - 3);
      if (two) { [-15, -5, 5, 15].forEach(k => lantern(x + k, y + 12 + (k >> 1), true)); plate('茶', l.gx + l.w / 2, l.gy + l.d, l.h + 11, X.redD, X.goldL, 8); }
      else { plate('面', l.gx + l.w / 2, l.gy + l.d, l.h + 8, X.white, X.red, 8); [-12, 12].forEach(k => lantern(x + k, y + 9 + (k >> 1))); }
      return;
    }
    if (l.kind === 'store') { // the department store, where the queue is
      box(l.gx, l.gy, l.w, l.d, l.h, l.f, l.s, X.creamS); windows(l, 77, S.lit, X.creamS);
      for (let u = 0; u < l.w; u += 0.44) onFront(...front(l), u, u + 0.06, 18, l.h, X.white);
      onFront(...front(l), 0, l.w, l.h - 4, l.h - 2, X.red); shop(l, S.stock > 0.3, S.rich ? X.redL : null);
      if (S.stock <= 0.3) for (let u = 0.2; u < l.w - 0.2; u += 0.35) onFront(...front(l), u, u + 0.2, 6, 7, X.creamS);     // bare shelves
      const [x, y] = P(l.gx + l.w / 2, l.gy + l.d, l.h + 13); rect(x - 23, y + 12, 1, 5, X.ink); rect(x + 22, y + 12, 1, 5, X.ink);
      plate('百货大楼', l.gx + l.w / 2, l.gy + l.d, l.h + 13, X.red, X.goldL, 10);
      if (S.neon) { const [a, b] = P(l.gx + 0.05, l.gy + l.d, l.h - 6); board(S.rich ? '电器' : '服装', a, b, X.navy, X.cyan, X.pink); }
      return;
    }
    if (l.kind === 'bank') { // built with advice from Moscow
      box(l.gx, l.gy, l.w, l.d, l.h, l.f, l.s, X.stoneS); windows(l, 91, S.lit * 0.7, X.stoneS);
      onFront(...front(l), 0.1, l.w - 0.1, 0, 17, K.mix(l.s, X.ink, 0.35)); for (let u = 0.12; u < l.w - 0.1; u += 0.36) { onFront(...front(l), u, u + 0.16, 0, 17, X.white); onFront(...front(l), u + 0.11, u + 0.16, 0, 17, l.s); }
      onFront(...front(l), 0, l.w, 17, 19, X.white); onFront(...front(l), 0, l.w, l.h - 3, l.h, X.white);
      const m = l.gx + l.w / 2, a = l.gy + 1.5, z = l.h, q = [P(m - 0.45, a, z), P(m + 0.45, a, z), P(m + 0.45, a - 0.9, z)]; K.poly([q[0], q[1], [q[1][0], q[1][1] - 9], [q[0][0], q[0][1] - 9]], l.f); K.poly([q[1], q[2], [q[2][0], q[2][1] - 9], [q[1][0], q[1][1] - 9]], l.s); K.poly([P(m - 0.45, a - 0.9, z + 9), P(m + 0.45, a - 0.9, z + 9), P(m + 0.45, a, z + 9), P(m - 0.45, a, z + 9)], X.white);
      const [x, y] = P(m, l.gy + 1.5, l.h + 21); rect(x, y, 1, 9, X.gold); [[0, -5, 1, 2], [-1, -3, 3, 1], [-4, -2, 9, 1], [-3, -1, 7, 1], [-2, 0, 5, 1], [-3, 1, 3, 1], [1, 1, 3, 1], [-3, 2, 1, 1], [3, 2, 1, 1]].forEach(([a, b, w, h]) => rect(x + a, y + b, w, h, X.redL));
      plate('人民银行', m, l.gy + l.d, l.h - 5, X.redD, X.goldL, 8); return;
    }
    if (l.kind === 'jobs') { box(l.gx, l.gy, l.w, l.d, l.h, l.f, l.s, X.concS); for (let v = 2; v < l.h; v += 3) onFront(...front(l), 0, l.w, v, v + 0.7, l.s); onFront(...front(l), 0.5, 0.95, 0, 13, X.jade); onFront(...front(l), 0.15, 0.4, 6, 13, K.C.winOn); onFront(...front(l), 1.05, 1.35, 6, 13, K.C.winOn); onFront(...front(l), 0, l.w, l.h - 2, l.h, X.stone); plate('招工', l.gx + l.w / 2, l.gy + l.d, l.h + 4, X.navy, X.goldL, 8); return; }
    // the works: a saw-tooth roof, a tall chimney and a slogan about time
    box(l.gx, l.gy, l.w, l.d, l.h, l.f, l.s, X.concS);
    for (let k = 0; k < 4; k++) { const u = l.gx + k * l.w / 4, a = P(u, l.gy + l.d, l.h), b = P(u + l.w / 4, l.gy + l.d, l.h), c = P(u, l.gy + l.d, l.h + 9), a2 = P(u, l.gy, l.h), c2 = P(u, l.gy, l.h + 9), b2 = P(u + l.w / 4, l.gy, l.h); K.poly([c, c2, b2, b], K.hex('5c6a70')); K.poly([a, b, c], l.f); }
    for (let u = 0.15; u < l.w - 0.2; u += 0.5) { onFront(...front(l), u, u + 0.34, 5, 14, S.busy > 0.35 ? K.C.winOn : K.C.winOff); onFront(...front(l), u + 0.15, u + 0.19, 5, 14, l.s); }
    const [cx, cy] = P(l.gx + 2.1, l.gy + 0.6, l.h); rect(cx - 3, cy - 34, 7, 38, K.hex('8f5746')); rect(cx + 2, cy - 34, 2, 38, K.hex('5f3a33')); rect(cx - 3, cy - 32, 7, 2, X.white); rect(cx - 3, cy - 26, 7, 2, X.white);
    slogan(S.flags.zones ? '时间就是金钱' : '安全生产', l.gx + 0.12, l.gy + l.d, l.h - 3);
  }

  // rows of low grey roofs at first. Towers take over from the back
  function behind() {
    const air = K.mix(S.riot ? K.hex('5d4152') : K.hex('c0c2b8'), K.hex('9a8a66'), Math.min(0.6, K.mood.smog)), rise = S.level;
    K.BACK.forEach((l, i) => {
      const back = l.haze > 0.4, tall = ((i * 37) % 100) / 100 < rise * (back ? 1.25 : 0.62), f = c => K.mix(c, air, l.haze * (tall ? 0.9 : 1));
      if (!tall) {
        const h = 24 + (i * 7) % 12 + (back ? 18 : 6); K.box(l.gx, l.gy, l.w, l.d, h, f(X.brick), f(X.brickS), f(X.tileD));
        for (let u = 0.2; u < l.w - 0.25; u += 0.45) K.onFront(l.gx, l.gy, l.d, u, u + 0.2, h - 10, h - 4, K.mix(i % 3 ? K.C.winOff : K.C.winOn, air, l.haze));
        roof(l.gx, l.gy, l.w, l.d, h - 1, 13, GREY().map(f), 0.12); return;
      }
      const h = l.h * 0.7 + 14 + rise * (back ? 46 : 26) + (i * 11) % 14, glass = i % 3 !== 1 && rise > 0.45, a = glass ? X.glass : i % 2 ? X.white : X.conc, b = glass ? X.glassS : X.concS;
      K.box(l.gx, l.gy, l.w, l.d, h, f(a), f(b), f(X.concS)); K.seed(300 + i * 17);
      for (let v = 8; v < h - 4; v += glass ? 5 : 8) { if (glass) K.onFront(l.gx, l.gy, l.d, 0, l.w, v, v + 1, f(X.glassS)); for (let u = 0.12; u < l.w - 0.15; u += 0.34) { const lit = K.rnd() < S.lit * 0.7; if (!glass || lit) K.onFront(l.gx, l.gy, l.d, u, u + 0.2, v + 1, v + 4.5, K.mix(lit ? K.C.winOn : glass ? X.glassL : K.C.winOff, air, l.haze * 0.8)); } }
      if (glass && i % 2) { const [x, y] = K.P(l.gx + l.w / 2, l.gy + l.d / 2, h); K.rect(x, y - 14, 1, 14, f(X.concS)); K.px(x, y - 15, X.redL); }
      if (S.neon && !back && i % 2 === 0) { const [x, y] = K.P(l.gx + l.w - 0.3, l.gy + l.d, h - 5); board(['饭店', '电器', '酒楼'][i % 3], x - 6, y, [X.redD, X.navy, X.greenD][i % 3], [X.goldL, X.cyan, X.pink][i % 3]); }
    });
    // tower cranes, once the coast is open and somebody is building
    for (let k = 0; k < S.cranes; k++) {
      const [x, y] = K.P([-3.6, 3.6, 8.2, 0.2][k], -4.6, 0), top = y - 92 - k * 5, c = K.hex('d98a2c'), d = K.hex('9a5c18');
      for (let j = top; j < y - 20; j++) { K.px(x, j, c); K.px(x + 3, j, d); if (j % 4 === 0) { K.px(x + 1, j, c); K.px(x + 2, j + 1, d); } }
      for (let i = -14; i < 40; i++) { const yy = top + (i >> 3); K.px(x + i, yy, c); K.px(x + i, yy - 3, i % 3 ? d : c); if (i % 4 === 0) { K.px(x + i + 1, yy - 1, d); K.px(x + i + 2, yy - 2, d); } }
      K.rect(x, top - 9, 2, 8, c); K.rect(x - 14, top - 1, 5, 5, X.concS); for (let j = 0; j < 22; j++) K.px(x + 30, top + 4 + j, X.ink); K.rect(x + 28, top + 26, 5, 2, d);
    }
  }
  // misty hills with a pagoda, for anyone tall enough to see over the roofs
  function hills() {
    const ch = [[70, 16, 0.021, 0.72], [80, 13, 0.034, 0.5], [90, 10, 0.05, 0.3]], tone = S.riot ? K.hex('4a3550') : K.hex('6f8790'), air = S.riot ? K.hex('8a4a48') : K.hex('d5d8cc');
    ch.forEach(([y0, a, f, haze], n) => { for (let x = 0; x < K.W; x++) { const y = y0 - a * (Math.sin(x * f + n * 2) + 0.5 * Math.sin(x * f * 2.7 + n)); for (let j = Math.round(y); j < 112; j++) K.px(x, j, K.mix(tone, air, Math.min(0.95, haze + (j - y) / 70))); } });
    const x = 96, c = K.mix(X.tileD, air, 0.35); for (let k = 0; k < 6; k++) { const w = 15 - k * 2, y = 64 - k * 7; K.rect(x - (w >> 1) + 2, y, w - 4, 6, K.mix(X.redD, air, 0.4)); K.rect(x - (w >> 1), y - 1, w, 2, c); K.px(x - (w >> 1) - 1, y - 2, c); K.px(x + (w >> 1) + 1, y - 2, c); } K.rect(x, 20, 1, 8, c);
    if (S.level > 0.72) { const g = K.mix(K.hex('b5708a'), air, 0.35), s = K.mix(X.concS, air, 0.35), ball = (cx, cy, r) => { for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (i * i + j * j <= r * r) K.px(cx + i, cy + j, i + j < 0 ? K.mix(g, X.white, 0.25) : g); }; const tx = 212; K.rect(tx - 1, 20, 3, 80, s); K.rect(tx, 4, 1, 18, s); ball(tx, 62, 7); ball(tx, 34, 5); ball(tx, 22, 2); for (let j = 0; j < 30; j++) { K.px(tx - 3 - (j >> 2), 68 + j, s); K.px(tx + 3 + (j >> 2), 68 + j, s); } }
  }

  // ---------- props ----------
  function gate() { // a memorial arch: three bays, painted beams, golden roofs
    const gx = 4.7, gy = 5.6, posts = [0, 1.05, 2.75, 3.8], tall = [27, 36, 36, 27];
    posts.forEach((u, i) => { K.box(gx + u - 0.13, gy - 0.16, 0.36, 0.42, 4, X.stone, X.stoneS, X.white); K.box(gx + u, gy, 0.14, 0.16, tall[i], X.red, X.redD, X.redL); });
    const beam = (a, b, z) => { K.onFront(gx, gy - 0.16, 0.34, a, b, z, z + 3, X.green); K.onFront(gx, gy - 0.16, 0.34, a, b, z + 3, z + 4, X.goldL); K.onFront(gx, gy - 0.16, 0.34, a, b, z + 4, z + 8, K.hex('2f5fa0')); for (let u = a + 0.1; u < b - 0.05; u += 0.24) K.onFront(gx, gy - 0.16, 0.34, u, u + 0.09, z + 5, z + 7, X.goldL); };
    beam(0, 1.05, 17); beam(2.75, 3.8, 17); beam(1.05, 2.75, 23);
    roof(gx - 0.02, gy - 0.22, 1.08, 0.6, 26, 7, GOLD(), 0.14); roof(gx + 2.76, gy - 0.22, 1.08, 0.6, 26, 7, GOLD(), 0.14); roof(gx + 0.95, gy - 0.26, 1.9, 0.7, 34, 9, GOLD(), 0.18);
    plate('福', gx + 1.9, gy + 0.2, 33, K.hex('2f5fa0'), X.goldL, 8);
  }
  function pavilion(gx, gy) {
    K.box(gx - 0.1, gy - 0.1, 1.5, 1.5, 3, X.stone, X.stoneS, X.white); [[0, 0], [1.16, 0], [0, 1.16], [1.16, 1.16]].forEach(([a, b]) => K.box(gx + a, gy + b, 0.12, 0.12, 19, X.red, X.redD, X.redL));
    K.onFront(gx, gy, 1.28, 0, 1.28, 16, 19, X.green); K.onFront(gx, gy, 1.28, 0, 1.28, 5, 6, X.redL); roof(gx - 0.05, gy - 0.05, 1.4, 1.4, 19, 13, JADE(), 0.26);
    const [x, y] = K.P(gx + 0.65, gy + 0.65, 33); K.rect(x - 1, y - 4, 3, 3, X.goldL); K.px(x, y - 6, X.gold); K.px(x, y - 5, X.gold);
  }
  function tree(o) {
    const [x0, y0] = K.P(o.gx, o.gy), x = Math.round(x0), y = Math.round(y0), h = K.hex;
    const g = S.q === 2 && o.blossom ? [h('c96a86'), h('eb9db2'), h('fbd3dc')] : S.q === 4 ? [h('a8741f'), h('d9a63a'), h('f0cd6e')] : S.q === 1 ? [h('5b6448'), h('74805a'), h('8f9a70')] : [h('43603a'), h('5c7a40'), h('7c9a50')];
    K.rect(x, y - 9, 2, 9, h('5a4129')); K.px(x - 1, y - 7, h('5a4129')); K.rect(x - 4, y, 9, 1, K.C.grassDark);
    (o.big ? [[0, -18, 6], [-4, -14, 5], [5, -13, 5], [0, -12, 5]] : [[0, -13, 4], [-3, -10, 3], [3, -10, 3]]).forEach(([dx, dy, r]) => { for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (i * i + j * j <= r * r + 1) K.px(x + dx + i, y + dy + j, i + j < -r * 0.6 ? g[2] : i + j > r * 0.5 ? g[0] : g[1]); });
  }
  function stall(o, t) { // steam, stools and a striped roof
    const [x0, y0] = K.P(o.gx, o.gy), x = Math.round(x0), y = Math.round(y0);
    K.sprite('stall' + o.n, () => {
      K.box(o.gx, o.gy, 0.95, 0.42, 6, X.wood, X.woodD, K.hex('a9825a'));
      const [bx, by] = K.P(o.gx + 0.3, o.gy + 0.2, 7); K.rect(bx - 3, by - 3, 7, 3, K.hex('d3b374')); K.rect(bx - 3, by - 5, 7, 2, K.hex('e6cd95')); K.rect(bx - 3, by - 3, 7, 1, K.hex('a5834a')); K.rect(bx + 7, by + 1, 4, 3, X.white); K.rect(bx + 8, by, 2, 1, X.redL);
      [[0.03, 0.4], [0.9, 0.4], [0.9, 0.03]].forEach(([a, b]) => { const [px, py] = K.P(o.gx + a, o.gy + b); K.rect(px, py - 17, 1, 17, X.woodD); });
      const c = [X.red, K.hex('2f5fa0'), X.green][o.n % 3]; for (let k = 0; k < 8; k++) { const u = -0.08 + k * 0.14, a = K.P(o.gx + u, o.gy + 0.55, 15), b = K.P(o.gx + u + 0.14, o.gy + 0.55, 15), e = K.P(o.gx + u + 0.14, o.gy - 0.1, 21), f = K.P(o.gx + u, o.gy - 0.1, 21); K.poly([a, b, e, f], k & 1 ? X.white : c); }
    });
    for (let k = 0; k < 5; k++) { const a = (t * 0.6 + k / 5 + o.gx) % 1; K.blend(x + 5 + Math.round(Math.sin(a * 6 + k) * 2), y - 12 - a * 17, X.white, 0.6 * (1 - a)); K.blend(x + 6 + Math.round(Math.sin(a * 6 + k) * 2), y - 13 - a * 17, X.white, 0.45 * (1 - a)); }
  }
  function lion(o, t) { // two people and a lot of fringe
    const [x0, y0] = K.P(o.gx + Math.sin(t * 0.7) * 0.5, o.gy), x = Math.round(x0), y = Math.round(y0), hop = Math.round(Math.abs(Math.sin(t * 5)) * 3), nod = Math.round(Math.sin(t * 7) * 2);
    const fur = [X.redL, X.goldL, X.white];
    for (let i = 0; i < 15; i++) { const w = Math.round(Math.sin(i * 0.7 + t * 8)), yy = y - 9 - hop * (i < 8 ? 0 : 1) - (i >> 1) + w; K.rect(x - 14 + i, yy + 3, 1, 7, i % 4 === 0 ? X.goldL : i % 4 === 2 ? X.red : X.redL); K.px(x - 14 + i, yy + 10, X.white); }
    [-11, -6, 2, 6].forEach((k, i) => { K.rect(x + k, y - 3 + (((t * 6 | 0) + i) & 1), 2, 4, X.goldL); K.px(x + k, y + 1, X.ink); });
    const hx = x + 1, hy = y - 21 - hop + nod; K.rect(hx, hy, 11, 10, X.red); K.rect(hx + 1, hy - 1, 9, 1, X.goldL); K.rect(hx - 1, hy + 1, 1, 8, fur[2]); K.rect(hx + 11, hy + 1, 1, 7, fur[2]); K.rect(hx + 2, hy + 2, 3, 3, X.white); K.rect(hx + 7, hy + 2, 3, 3, X.white); K.px(hx + 3, hy + 3, X.ink); K.px(hx + 8, hy + 3, X.ink);
    K.rect(hx + 5, hy - 4, 2, 3, X.goldL); K.rect(hx + 1, hy + 7, 9, nod > 0 ? 4 : 2, X.redD); K.rect(hx + 1, hy + 6, 9, 1, X.white); K.rect(hx + 5, hy + 5, 2, 1, X.pink);
    if ((t * 9 | 0) % 3) for (let k = 0; k < 6; k++) K.px(x + 20 + (k * 7 + (t * 23 | 0)) % 13, y - 2 - (k * 5 + (t * 31 | 0)) % 11, k & 1 ? X.goldL : X.redL);      // firecrackers
  }

  const Kit = {
    // what the numbers mean for this street, worked out once each time they change
    settle(m) {
      const s = m.state || { flags: {}, q: 2, year: 1979, queues: 45, gdpPerHead: 1, startGdpPerHead: 1 }, last = s.history && s.history[s.history.length - 1];
      const level = Math.max(0, Math.min(1, Math.log(s.gdpPerHead / s.startGdpPerHead) / Math.log(5.5)));
      if (m.sober || (s.year === 1989 && s.q > 1)) m.riot = false;      // some of history isn't scenery
      const open = (s.flags.zones ? 1 : 0) + (s.flags.coast ? 1 : 0) + (s.flags.homes ? 1 : 0) + (s.flags.private ? 0.5 : 0);
      S = { level, flags: s.flags, q: s.q, queues: last && last.queues != null ? last.queues : s.queues, stock: 1 - (s.queues || 0) / 60, rich: level > 0.45, neon: level > 0.22 && !!s.flags.private, cranes: m.riot ? 0 : Math.min(4, Math.round(open * (0.6 + level) + Math.max(0, m.m) * 1.2)), stalls: s.flags.private ? 3 + Math.round(level * 3) : s.flags.farms ? 2 : 0,
        lit: m.riot ? 0.38 : Math.max(0.15, Math.min(1, 0.3 + m.m * 0.4 + level * 0.25)), busy: Math.max(0, Math.min(1, 0.5 + m.m * 0.5)), riot: m.riot, sober: m.sober, m: m.m };
    },
    key: () => [Math.round(S.level * 12), S.q, Math.round(S.queues / 4), S.neon, S.cranes, S.stalls, S.sober, !!S.flags.zones].join(','),
    base(tools) {
      K = tools; X = X || colours(); K.drawSky(); hills(); K.drawGround();
      // grey paving where the lawn would be, with a lotus pond let into it
      for (let gx = -13; gx < 24; gx++) for (let gy = 4; gy < 13; gy++) { const lawn = gx < 3 && gy > 4 && gx > -9; if (!lawn) K.tile(gx, gy, 1, 1, (gx + gy) & 1 ? K.hex('9a9689') : K.hex('928e82')); }
      const [px, py] = K.P(1.35, 6.05), pond = K.hex('5b8a8c'); for (let j = -11; j <= 11; j++) for (let i = -25; i <= 25; i++) { const d = i * i / 625 + j * j / 121; if (d <= 1) K.px(px + i, py + j, d > 0.86 ? X.stone : d > 0.78 ? X.stoneS : (i + j * 3) % 11 === 0 ? K.hex('7aa6a4') : pond); }
      [[-12, -3], [-6, 4], [4, -5], [11, 2], [2, 6], [15, -2]].forEach(([i, j], n) => { K.rect(px + i, py + j, 5, 2, X.green); K.px(px + i + 1, py + j - 1, X.greenL); if (n % 2 === 0 && S.q === 3) { K.rect(px + i + 1, py + j - 3, 3, 2, X.pink); K.px(px + i + 2, py + j - 4, X.white); } });
      behind(); lots().forEach(building);
      if (S.riot) slogan('涨工资', 1.45, -0.2, 34);
    },
    populate(tools) {
      K = tools; const m = S.m, { people, cars, props, person, pick, rnd } = K, dull = [X.blue, X.navy, X.blue, X.olive, X.grey, X.grey], bright = K.C.cloth, coat = () => rnd() < S.level * 1.1 ? pick(bright) : pick(dull);
      const add = (kind, gx, gy, e) => people.push(person(kind, gx, gy, Object.assign({ top: coat(), skin: pick([K.hex('eec39a'), K.hex('e2b48a'), K.hex('d6a072')]), legs: pick([X.navy, X.grey, K.C.pants[0]]) }, e)));
      props.push({ kind: 'gate', gx: 5.6, gy: 6.4 }, { kind: 'pavilion', gx: -3.6, gy: 5.5 }, { kind: 'lions', gx: 4.2, gy: 6.4 });
      for (let gx = -6; gx < 14; gx += 3) props.push({ kind: 'lamp', gx: gx + 0.5, gy: 3.85 });
      for (let gx = -8; gx < 14; gx += 3) props.push({ kind: 'tree', gx: gx + 1.4, gy: 4.35, blossom: gx % 2 });
      [[-5.6, 6.4], [-1.2, 5.4], [-0.6, 7.6], [3.3, 7.4], [-2.6, 9], [0.4, 9.4], [9.8, 5.6], [11.2, 6.6], [9.6, 9], [1.4, 11]].forEach(([gx, gy], i) => props.push({ kind: 'tree', gx, gy, big: i % 3 !== 1, blossom: i % 2 }));
      if (S.q === 1) for (let gx = -6; gx < 13; gx += 3.1) props.push({ kind: 'string', gx, gy: 3.2 });
      if (S.q === 4) [[-4.9, 0.6], [0.5, 0.6], [7.9, 0.62], [3.3, 3.45], [-1.2, 3.45]].forEach(([gx, gy], i) => props.push({ kind: 'cabbage', gx, gy, n: i }));
      const where = [[2.3, 3.35], [-3.2, 3.35], [6.4, 3.35], [-0.6, 3.35], [9.2, 3.35], [-5.8, 3.35]]; if (!S.riot) for (let i = 0; i < S.stalls; i++) { const [gx, gy] = where[i]; props.push({ kind: 'stall', gx, gy, n: i }); for (let k = 0; k < 2; k++) add('sit', gx + 0.2 + k * 0.5, gy + 0.62); }
      if (S.riot) { K.riot(); // the same trouble, moved to fit these buildings
        [...K.fires, ...props].forEach(f => { if (f.wall && f.gx > 5) { const roofline = f.z > 50; f.gy = roofline ? -1.1 : -0.15; f.z = roofline ? 34 : 9; } else if (!f.wall && (f.gx === 3.8 || f.gx === 3.4)) f.gx -= 2.3; }); return; }
      if (S.sober) { for (let i = 0; i < 5; i++) add('walk', -3 + rnd() * 14, 0.4 + rnd() * 0.3, { speed: 0.1 }); return; }
      // the line outside the department store, and the one for work
      for (let i = 0; i < Math.min(24, Math.round(S.queues / 2.6)); i++) add('queue', -2.3 + i * 0.25, 0.3 + (i % 2) * 0.13);
      for (let i = 0; i < Math.round(Math.max(0, K.mood.unemp - 4.6) * 2.4); i++) add('queue', 4.2 + i * 0.26, 0.62 + (i % 2) * 0.12);
      for (let i = 0; i < Math.round(11 + Math.max(0, m) * 14 + S.level * 8); i++) add(rnd() < 0.25 + S.level * 0.5 ? 'shop' : 'walk', -4 + rnd() * 16, rnd() < 0.35 ? 0.3 + rnd() * 0.5 : 3.2 + rnd() * 0.5);
      for (let i = 0; i < Math.round(5 + Math.max(0, m) * 8); i++) add(rnd() < 0.5 ? 'walk' : 'shop', -4 + rnd() * 14, 7.2 + rnd() * 1.4, { speed: 0.12 + rnd() * 0.1 });
      for (let i = 0; i < 6; i++) add('taichi', -1.9 + (i % 3) * 0.62, 5.2 + (i >> 1 >> 0) * 0.42 + (i % 3) * 0.08, { top: X.white, phase: i % 3 * 0.12 });
      if (m > 0.35) { props.push({ kind: 'lion', gx: 0.7, gy: 4.6 }); for (let i = 0; i < Math.round((m - 0.2) * 20); i++) add(rnd() < 0.5 ? 'cheer' : 'dance', -0.6 + rnd() * 3.2, i % 3 ? 4.05 + rnd() * 0.3 : 5 + rnd() * 0.3); }
      if (m < -0.3) for (let i = 0; i < Math.round(-m * 6); i++) add('sit', -5 + i * 1.7, 0.75);
      if (K.mood.unrest > 40) for (let i = 0; i < Math.round((K.mood.unrest - 30) / 6); i++) add('protest', -3 + i * 0.5, 2.0 + (i % 2) * 0.45, { dir: 1, speed: 0.22 });
      // bicycles first; vans, taxis and the trolleybus later
      const bikes = Math.round(17 - S.level * 9), motors = Math.round(1 + S.level * 6 + Math.max(0, m));
      for (let i = 0; i < bikes; i++) cars.push({ bike: true, gx: -4 + (i * 1.13 + rnd() * 0.7) % 18, lane: i % 2, off: rnd() * 0.55 - 0.2, speed: (0.42 + rnd() * 0.22) * (i % 2 ? -1 : 1), top: coat(), skin: K.hex('e2b48a'), load: rnd() < 0.2 });
      for (let i = 0; i < motors; i++) cars.push({ kind: i === 0 ? 'bus' : S.rich && i % 3 ? 'van' : 'sedan', gx: -4 + i * 18 / motors + rnd(), lane: i % 2, speed: (0.7 + rnd() * 0.3) * (i % 2 ? -1 : 1), c: S.rich ? pick([X.redL, X.white, K.hex('3d5a80'), K.hex('d9b23a')]) : pick([X.ink, X.navy, X.olive]) });
    },
    vehicle(tools, c, t) {
      K = tools; const { P, rect, px, box, mix } = K, gy = c.lane ? 1.3 : 2.25;
      if (c.bike) {
        const [x0, y0] = P(c.gx, gy + c.off), x = Math.round(x0), y = Math.round(y0), d = c.lane ? -1 : 1, k = Math.floor(t * 5 + c.gx * 3) & 1;
        [[-4, -2], [3, 1]].forEach(([a, b]) => { px(x + a, y + b - 2, X.ink); px(x + a - 1, y + b - 1, X.ink); px(x + a + 1, y + b - 1, X.ink); px(x + a, y + b, X.ink); });
        px(x - 2, y - 3, X.grey); px(x - 1, y - 3, X.grey); px(x, y - 2, X.grey); px(x + 1, y - 2, X.grey); px(x + d * 3 + (d < 0 ? 0 : 0), y - 5, X.grey);
        px(x, y - 4 + k, X.navy); px(x + 1, y - 3 - k, X.navy); rect(x - 1, y - 9, 3, 5, c.top); px(x + 2 * d, y - 7, c.top); px(x + 3 * d, y - 6, c.skin); rect(x - 1, y - 12, 3, 3, c.skin); rect(x - 1, y - 12, 3, 1, X.ink);
        if (c.load) { rect(x - 5 * d - 1, y - 6, 3, 4, X.greenL); rect(x - 5 * d - 1, y - 6, 3, 1, X.white); }
        return true;
      }
      if (c.kind === 'bus') { // cream over red, poles up
        const w = 2.1, o = [c.gx - 0.6, gy]; box(...o, w, 0.55, 6, X.red, X.redD, X.redL); box(o[0], gy, w, 0.55, 14, X.cream, X.creamS, X.white); K.onFront(...o, 0.55, 0, w, 1, 6, X.red); K.onSide(...o, w, 0, 0.55, 1, 6, X.redD);
        for (let u = 0.1; u < w - 0.15; u += 0.3) K.onFront(...o, 0.55, u, u + 0.22, 7.5, 12, K.C.winOff); K.onSide(...o, w, 0.08, 0.47, 7, 12, X.glassS); [0.35, 1.6].forEach(u => { const [x, y] = P(o[0] + u, gy + 0.55); rect(x - 1, y - 1, 4, 3, X.ink); });
        const [a, b] = P(o[0] + 0.7, gy + 0.25, 14); for (let i = 0; i < 12; i++) { px(a - i, b - i, X.ink); px(a + 3 - i, b + 1 - i, X.ink); } return true;
      }
      const tall = c.kind === 'van' ? 9 : 7, col = c.kind === 'van' ? K.hex('e3b92f') : c.c;      // the yellow bread-loaf taxi
      if (c.kind === 'van') { box(c.gx, gy, 1.05, 0.5, tall, col, mix(col, X.ink, 0.35), mix(col, X.white, 0.3)); K.onFront(c.gx, gy, 0.5, 0.12, 0.92, 4.5, 7.5, K.C.winOff); K.onSide(c.gx, gy, 1.05, 0.06, 0.44, 4.5, 7.5, X.glassS); } else { box(c.gx, gy, 1.05, 0.5, 4, col, mix(col, X.ink, 0.35), mix(col, X.white, 0.2)); box(c.gx + 0.28, gy + 0.05, 0.45, 0.4, tall, mix(col, X.glassL, 0.5), mix(col, X.ink, 0.45), mix(col, X.white, 0.25)); }
      [0.2, 0.8].forEach(u => { const [x, y] = P(c.gx + u, gy + 0.5); rect(x - 1, y - 1, 3, 2, X.ink); });
      return true;
    },
    person(tools, p, t) {
      if (p.kind !== 'taichi') return false;
      K = tools; const [x0, y0] = K.P(p.gx, p.gy), x = Math.round(x0), y = Math.round(y0), a = Math.sin(t * 0.9 + p.phase), r = Math.round(a * 2);
      K.rect(x - 2, y - 3, 1, 3, X.ink); K.rect(x + 2, y - 3, 1, 3, X.ink); K.rect(x - 1, y - 4, 3, 1, X.ink); K.rect(x - 1, y - 8, 3, 4, p.top); K.rect(x - 1, y - 11, 3, 3, p.skin); K.rect(x - 1, y - 11, 3, 1, X.grey);
      K.rect(x - 4, y - 7 - r, 3, 1, p.top); K.px(x - 5, y - 7 - r, p.skin); K.rect(x + 2, y - 7 + r, 3, 1, p.top); K.px(x + 5, y - 7 + r, p.skin); return true;
    },
    prop(tools, o, t) {
      K = tools; const { P, rect, px } = K, [x0, y0] = P(o.gx, o.gy), x = Math.round(x0), y = Math.round(y0);
      if (o.kind === 'gate') K.sprite('gate', gate);
      else if (o.kind === 'pavilion') K.sprite('pav', () => pavilion(o.gx, o.gy));
      else if (o.kind === 'tree') K.sprite('t' + o.gx + ',' + o.gy, () => tree(o));
      else if (o.kind === 'stall') stall(o, t);
      else if (o.kind === 'lion') lion(o, t);
      else if (o.kind === 'lions') [[4.35, 6.15], [8.75, 6.15]].forEach(([a, b], i) => { K.sprite('ls' + i, () => { K.box(a - 0.18, b - 0.18, 0.4, 0.4, 5, X.stone, X.stoneS, X.white); const [lx, ly] = P(a, b, 5); rect(lx - 2, ly - 6, 5, 6, X.stone); rect(lx + 1, ly - 5, 2, 5, X.stoneS); rect(lx - 3, ly - 10, 6, 5, X.stone); rect(lx - 3, ly - 11, 5, 1, X.stoneS); px(lx - 2, ly - 8, X.ink); px(lx + 1, ly - 8, X.ink); rect(lx - 1, ly - 6, 2, 1, X.ink); }); });
      else if (o.kind === 'string') { // new year lanterns, right across the road
        const a = P(o.gx, 3.2, 30), b = P(o.gx, 0.8, 30), n = 24; rect(a[0], a[1], 1, 30, X.woodD); rect(b[0], b[1], 1, 30, X.woodD);
        for (let i = 0; i <= n; i++) { const f = i / n, xx = Math.round(a[0] + (b[0] - a[0]) * f), yy = Math.round(a[1] + (b[1] - a[1]) * f + 7 * Math.sin(Math.PI * f)); px(xx, yy, X.ink); if (i % 6 === 3) lantern(xx + Math.round(Math.sin(t * 1.6 + i + o.gx) * 0.8), yy + 5); }
      }
      else if (o.kind === 'cabbage') K.sprite('cab' + o.n, () => { [[0, 0], [5, 2], [10, 5], [15, 7], [3, -3], [8, 0], [13, 3], [6, -4], [11, -1], [8, -7]].forEach(([a, b]) => { rect(x + a - 2, y + b - 3, 5, 4, X.greenL); rect(x + a - 1, y + b - 4, 3, 1, X.greenL); rect(x + a - 1, y + b - 3, 2, 3, X.white); px(x + a + 2, y + b, X.green); }); });
      else if (o.kind === 'banner') { // a cloth across the road
        const s = { 'FAIR PAY': '涨工资', 'ON STRIKE': '罢工', UNION: '公平' }[o.s] || '公平', w = s.length * 9 + 5, by = y - 15 + Math.round(Math.sin(t * 2 + o.gx) * 0.8);
        for (let i = 0; i < w; i++) for (let j = 0; j < 12; j++) px(x + i, by - (i >> 1) + j, j === 0 || j === 11 ? X.creamS : X.white); [...s].forEach((ch, i) => { const k = 3 + i * 9; glyph(ch, x + k, by - (k >> 1) + 2, X.red, 8, -1); }); rect(x - 1, by - 2, 1, 18, X.woodD); rect(x + w, by - 2 - (w >> 1), 1, 18, X.woodD);
      }
      else return false;
      return true;
    },
    describe(m) {
      if (S.sober) return 'The street is almost empty.';
      if (m.riot) return 'The street is burning: barricades, banners and a police line.';
      const time = S.q === 1 ? ' New Year lanterns are up.' : S.q === 4 ? ' The winter cabbage has arrived.' : '';
      if (m.m > 0.35) return 'The street is packed. A lion is dancing by the arch.' + time;
      if (S.queues > 28) return 'Bicycle bells, grey coats and a long queue outside the department store.' + time;
      if (m.m < -0.3) return 'The street is slow. People sit on the kerb and wait for work.' + time;
      return (S.rich ? 'Taxis, neon and cranes. Nobody has time to look up.' : S.stalls ? 'Bicycles, steam from the stalls and people with something to sell.' : 'Bicycles roll past the old grey houses.') + time;
    }
  };
  window.StreetKits = Object.assign(window.StreetKits || {}, { china: Kit });
})();
