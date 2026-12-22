/* Hindsight: your Treasurer. A 36 x 42 pixel portrait drawn in code from a small "look" object,
   so a save only has to remember a few numbers. */
(function (root) {
  'use strict';
  const SKIN = [['#f6d7bd', '#e0b092', '#fde8d6'], ['#eabf98', '#cf9a70', '#f6d5b5'], ['#d6a074', '#b57f55', '#e6b88f'], ['#b47a4e', '#935f39', '#c99166'], ['#8c5a38', '#6d4327', '#a5704a'], ['#5e3b27', '#452a1b', '#78503a']];
  const HAIR = [['#1d1a1c', '#0f0d0f', '#3a363c'], ['#4a2e1e', '#33200f', '#69452f'], ['#7d4e2b', '#5b3619', '#a06c42'], ['#c9984a', '#a07430', '#e6bf73'], ['#b5522a', '#8a3a1a', '#d67a4a'], ['#b9b6ae', '#918e86', '#dcd9d0'], ['#f0ede4', '#c9c5b8', '#ffffff'], ['#3f6fa8', '#2b4d78', '#6a9bd2'], ['#b4487e', '#84305a', '#da77a7']];
  const CLOTH = [['#2a3246', '#1b2131', '#3d4862'], ['#3b3b40', '#27272b', '#54545b'], ['#5b4632', '#3f2f20', '#7a6148'], ['#3d5540', '#2a3d2d', '#567559'], ['#7a2f35', '#561e23', '#9c4a50'], ['#a89a7d', '#85785e', '#c8bb9e'], ['#2f6470', '#204650', '#47858f'], ['#5d4478', '#412e56', '#7d619b']];
  const TIE = [['#b23a2a', '#852718'], ['#2f5fa0', '#1f4272'], ['#d9a63a', '#a87b20'], ['#3f8a5a', '#2a6240'], ['#7a4aa0', '#583274'], ['#e07a9a', '#b35573'], ['#1c1a1d', '#000000'], ['#e8e2d2', '#bdb59f']];
  const WALL = ['#7d8c99', '#a5573f', '#5f7f6a', '#c2a25c', '#6d6390', '#3f4d5c'];
  const PARTS = {
    skin: { label: 'Skin', colours: SKIN.map(c => c[0]) },
    hair: { label: 'Hair', names: ['Side part', 'Buzz cut', 'Quiff', 'Curls', 'Afro', 'Bob', 'Long', 'Bun', 'Ponytail', 'Mullet', 'Thinning', 'Bald', 'Hijab', 'Turban', 'Slicked back'] },
    hairColour: { label: 'Hair colour', colours: HAIR.map(c => c[0]) },
    eyes: { label: 'Eyes', names: ['Steady', 'Wide awake', 'Tired', 'Suspicious', 'Lashes'] },
    brows: { label: 'Eyebrows', names: ['Level', 'Raised', 'Worried', 'Furious', 'Heavy'] },
    mouth: { label: 'Mouth', names: ['Calm', 'Smile', 'Grin', 'Smirk', 'Stern'] },
    beard: { label: 'Facial hair', names: ['None', 'Stubble', 'Moustache', 'Goatee', 'Beard'] },
    glasses: { label: 'Glasses', names: ['None', 'Round', 'Square', 'Half moon', 'Sunglasses'] },
    suit: { label: 'Outfit', names: ['Suit and tie', 'Open collar', 'Blazer and pearls', 'Bow tie', 'Turtleneck', 'Cardigan', 'Hi-vis vest', 'Finance bro', 'Zhongshan suit'] },
    suitColour: { label: 'Outfit colour', colours: CLOTH.map(c => c[0]) },
    tie: { label: 'Tie and trim', colours: TIE.map(c => c[0]) },
    pin: { label: 'Pinned on', names: ['Nothing', 'Flag', 'Flower', 'Pocket square', 'Lanyard'] },
    wall: { label: 'Backdrop', colours: WALL }
  };
  const count = k => (PARTS[k].names || PARTS[k].colours).length;
  const fix = look => { const o = {}; for (const k in PARTS) { const v = look && look[k]; o[k] = Number.isInteger(v) && v >= 0 && v < count(k) ? v : 0; } return o; };
  function random() {
    const pick = n => Math.floor(Math.random() * n), o = {};
    for (const k in PARTS) o[k] = pick(count(k));
    if (Math.random() < 0.75) o.hairColour = pick(7);
    if (Math.random() < 0.6) o.beard = 0;
    if (Math.random() < 0.55) o.glasses = 0;
    if (Math.random() < 0.5) o.pin = 0;
    if (PARTS.hair.names[o.hair] === 'Hijab') o.beard = 0;
    return o;
  }

  function draw(canvas, look) {
    const L = fix(look); canvas.width = 36; canvas.height = 42;
    const c = canvas.getContext('2d'), P = (col, x, y, w = 1, h = 1) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
    const [sk, sd, sl] = SKIN[L.skin], [h, hd, hl] = HAIR[L.hairColour], [s, ss, sh] = CLOTH[L.suitColour], [t, td] = TIE[L.tie], ink = '#231c1a';
    const style = PARTS.hair.names[L.hair], suit = PARTS.suit.names[L.suit];
    P(WALL[L.wall], 0, 0, 36, 42); c.globalAlpha = 0.13; P('#ffffff', 0, 0, 36, 12); P('#000000', 0, 30, 36, 12); P('#000000', 28, 0, 8, 42); c.globalAlpha = 1;

    // hair that falls behind the head
    if (style === 'Afro') { P(hd, 7, 6, 22, 16); P(hd, 9, 3, 18, 21); P(hd, 12, 2, 12, 3); }
    if (style === 'Long') { P(hd, 8, 11, 20, 24); P(h, 8, 12, 4, 22); P(h, 24, 12, 4, 22); P(hl, 9, 14, 1, 15); }
    if (style === 'Bob') { P(hd, 8, 11, 20, 16); P(h, 8, 12, 3, 14); P(h, 25, 12, 3, 14); }
    if (style === 'Mullet') { P(hd, 9, 14, 18, 18); P(h, 9, 22, 4, 10); P(h, 23, 22, 4, 10); }
    if (style === 'Ponytail') { P(hd, 25, 9, 5, 5); P(h, 27, 11, 4, 14); P(hd, 28, 22, 3, 6); P(hl, 28, 12, 1, 8); }
    if (style === 'Bun') { P(hd, 14, 2, 8, 6); P(h, 14, 3, 7, 4); P(h, 15, 2, 5, 1); P(hl, 16, 3, 2, 1); }
    if (style === 'Hijab') { P(td, 8, 8, 20, 26); P(t, 7, 12, 22, 20); }

    // neck, shoulders, outfit
    P(sd, 14, 26, 8, 6); P(sk, 14, 28, 6, 4);
    P(ss, 4, 33, 28, 9); P(ss, 7, 31, 22, 3); P(ss, 2, 36, 32, 6);
    P(s, 5, 34, 26, 8); P(s, 8, 32, 20, 3); P(s, 3, 37, 30, 5); P(sh, 8, 32, 5, 1); P(sh, 5, 34, 2, 1); P(ss, 7, 38, 1, 4); P(ss, 28, 38, 1, 4);
    const shirt = '#f1ece0', shirtS = '#cfc8b6';
    const lapels = () => { P(ss, 11, 32, 2, 6); P(ss, 12, 36, 2, 4); P(ss, 23, 32, 2, 6); P(ss, 22, 36, 2, 4); P(sh, 10, 32, 1, 5); P(sh, 25, 32, 1, 5); };
    if (suit === 'Suit and tie' || suit === 'Bow tie' || suit === 'Hi-vis vest') {
      P(shirt, 13, 31, 10, 7); P(shirt, 14, 37, 8, 5); P(shirtS, 13, 31, 1, 5); P(shirt, 13, 30, 3, 2); P(shirt, 20, 30, 3, 2); P(sd, 16, 30, 4, 1);
      lapels();
      if (suit === 'Bow tie') { P(t, 13, 32, 4, 3); P(t, 19, 32, 4, 3); P(td, 17, 32, 2, 3); P(td, 13, 34, 3, 1); P(td, 20, 34, 3, 1); P(ink, 17, 37, 2, 1); P(ink, 17, 40, 2, 1); }
      else { P(t, 16, 32, 4, 2); P(t, 16, 34, 3, 8); P(t, 15, 37, 5, 5); P(td, 19, 32, 1, 2); P(td, 19, 37, 1, 5); P(td, 16, 34, 3, 1); }
    }
    if (suit === 'Open collar') { P(shirt, 12, 30, 12, 8); P(shirt, 14, 37, 8, 5); P(sk, 15, 30, 6, 4); P(sk, 16, 34, 4, 2); P(sd, 15, 30, 6, 1); P(shirtS, 14, 31, 1, 4); P(shirtS, 21, 31, 1, 4); P(shirtS, 18, 37, 1, 5); lapels(); }
    if (suit === 'Blazer and pearls') { P(t, 13, 32, 10, 10); P(td, 13, 32, 10, 1); P(sk, 14, 30, 8, 3); P(sd, 14, 30, 8, 1); lapels(); [[13, 31], [14, 32], [16, 33], [18, 33], [20, 33], [21, 32], [22, 31]].forEach(([x, y]) => { P('#fbf7ec', x, y); }); }
    if (suit === 'Finance bro') {        // the midtown uniform: a fleece vest over a pale blue shirt, and a gilet logo nobody can read
      const b = '#a9c6e6', bs = '#7fa2c8', bl = '#cfe0f2';
      P(bs, 3, 36, 30, 6); P(b, 4, 34, 7, 8); P(b, 25, 34, 7, 8); P(bl, 5, 34, 3, 1); P(bs, 9, 35, 1, 7); P(bs, 26, 35, 1, 7);
      P(ss, 9, 32, 18, 10); P(s, 10, 32, 15, 10); P(sh, 10, 32, 4, 1); [35, 38, 41].forEach(y => { P(ss, 10, y, 6, 1); P(ss, 20, y, 6, 1); });
      P(b, 14, 30, 8, 7); P(b, 15, 36, 6, 3); P(sk, 16, 30, 4, 4); P(sd, 16, 30, 4, 1); P(b, 13, 29, 3, 3); P(b, 20, 29, 3, 3); P(bl, 13, 29, 2, 1); P(bs, 15, 32, 1, 2); P(bs, 20, 32, 1, 2);
      P('#d9d4c6', 17, 38, 1, 4); P('#8f8a7e', 18, 38, 1, 4); P('#f1ece0', 22, 35, 3, 1); P('#f1ece0', 23, 36, 1, 1);
    }
    if (suit === 'Zhongshan suit') {     // four pockets, five buttons, a buttoned-up collar
      P(ss, 13, 28, 10, 4); P(s, 13, 28, 8, 3); P(sh, 14, 28, 5, 1); P('#f1ece0', 15, 27, 6, 1); P(ss, 17, 30, 1, 12); P(ss, 13, 31, 4, 1); P(ss, 19, 31, 4, 1);
      [33, 36, 39].forEach(y => P(sh, 18, y, 1, 1)); [[9, 35], [22, 35]].forEach(([x, y]) => { P(ss, x, y, 6, 1); P(sh, x, y + 1, 6, 1); P(ss, x, y + 2, 1, 4); P(ss, x + 5, y + 2, 1, 4); P(sh, x + 2, y + 2, 1, 1); });
    }
    if (suit === 'Turtleneck') { P(ss, 13, 27, 10, 5); P(s, 13, 27, 8, 4); P(sh, 14, 28, 6, 1); P(ss, 13, 31, 10, 1); P(sh, 14, 27, 1, 4); }
    if (suit === 'Cardigan') { P(shirt, 13, 31, 10, 11); P(shirtS, 13, 31, 1, 11); P(shirt, 13, 30, 3, 2); P(shirt, 20, 30, 3, 2); P(sd, 16, 30, 4, 1); P(sh, 11, 32, 2, 10); P(ss, 13, 34, 1, 8); P(sh, 23, 32, 2, 10); P(ss, 22, 34, 1, 8); P(t, 23, 36, 1, 1); P(t, 23, 39, 1, 1); }
    if (suit === 'Hi-vis vest') { P('#f07a24', 5, 33, 8, 9); P('#f07a24', 23, 33, 8, 9); P('#ffd23a', 5, 37, 8, 2); P('#ffd23a', 23, 37, 8, 2); P('#e8e8e0', 5, 38, 8, 1); P('#e8e8e0', 23, 38, 8, 1); P('#c55a10', 12, 33, 1, 9); P('#c55a10', 23, 33, 1, 9); }
    const pin = PARTS.pin.names[L.pin];
    if (pin === 'Flag') { P('#e9e0c9', 25, 36, 4, 3); P('#2f5fa0', 25, 36, 2, 3); P('#b23a2a', 27, 37, 2, 1); }
    if (pin === 'Flower') { P('#e0566a', 26, 35, 3, 3); P('#f6c04a', 27, 36, 1, 1); P('#3f8a5a', 27, 38, 1, 2); }
    if (pin === 'Pocket square') { P(t, 25, 37, 4, 2); P('#f1ece0', 26, 36, 2, 1); }
    if (pin === 'Lanyard') { P('#2f5fa0', 13, 32, 1, 6); P('#2f5fa0', 22, 32, 1, 6); P('#2f5fa0', 14, 37, 1, 1); P('#2f5fa0', 21, 37, 1, 1); P('#f1ece0', 15, 38, 6, 4); P('#8f9a98', 16, 39, 2, 2); P(ink, 19, 39, 1, 1); }

    // head: ears, face, shade on one side
    if (style !== 'Hijab') { P(sd, 9, 18, 2, 4); P(sk, 9, 18, 1, 3); P(sd, 25, 18, 2, 4); }
    P(sk, 12, 9, 12, 18); P(sk, 11, 11, 14, 14); P(sk, 13, 27, 10, 1); P(sd, 23, 11, 2, 14); P(sd, 22, 25, 2, 2); P(sd, 13, 27, 10, 1); P(sd, 12, 26, 1, 1); P(sl, 13, 13, 6, 1); P(sl, 12, 21, 2, 2);
    // nose
    P(sd, 18, 19, 1, 3); P(sd, 17, 21, 2, 1); P(sl, 17, 19, 1, 2);
    // eyes
    const eyes = PARTS.eyes.names[L.eyes], white = '#fbf6ec';
    [[13, 1], [20, 0]].forEach(([x, left]) => {
      if (eyes === 'Wide awake') { P(white, x, 16, 3, 3); P(ink, x + 1, 17, 1, 2); }
      else if (eyes === 'Tired') { P(sd, x, 16, 3, 1); P(white, x, 17, 3, 1); P(ink, x + 1, 17, 1, 1); P(sd, x, 19, 3, 1); }
      else if (eyes === 'Suspicious') { P(ink, x, 17, 3, 1); P(white, left ? x : x + 2, 17, 1, 1); }
      else { P(white, x, 17, 3, 2); P(ink, x + 1, 17, 1, 2); if (eyes === 'Lashes') { P(ink, x, 16, 3, 1); P(ink, left ? x - 1 : x + 3, 16, 1, 1); } }
    });
    const bald = style === 'Bald' || style === 'Hijab' || style === 'Turban', br = L.hairColour === 6 ? '#b7b2a4' : hd, brow = PARTS.brows.names[L.brows];
    void bald;
    if (brow === 'Level') { P(br, 13, 15, 3, 1); P(br, 20, 15, 3, 1); }
    if (brow === 'Raised') { P(br, 13, 14, 3, 1); P(br, 20, 13, 3, 1); }
    if (brow === 'Worried') { P(br, 13, 15, 1, 1); P(br, 14, 14, 2, 1); P(br, 20, 14, 2, 1); P(br, 22, 15, 1, 1); }
    if (brow === 'Furious') { P(br, 12, 14, 2, 1); P(br, 14, 15, 2, 1); P(br, 20, 15, 2, 1); P(br, 22, 14, 2, 1); }
    if (brow === 'Heavy') { P(br, 12, 14, 4, 2); P(br, 20, 14, 4, 2); }
    // facial hair goes under the mouth
    const beard = PARTS.beard.names[L.beard];
    if (beard === 'Stubble') { c.globalAlpha = 0.32; P(hd, 12, 23, 12, 4); P(hd, 11, 22, 2, 3); P(hd, 23, 22, 2, 3); c.globalAlpha = 1; }
    if (beard === 'Beard') { P(h, 11, 20, 2, 5); P(h, 23, 20, 2, 5); P(h, 12, 22, 12, 5); P(h, 13, 27, 10, 2); P(h, 15, 29, 6, 1); P(hd, 21, 23, 3, 4); P(hd, 14, 28, 8, 1); P(hl, 13, 24, 1, 2); }
    if (beard === 'Moustache' || beard === 'Goatee') { P(h, 14, 22, 8, 2); P(h, 13, 23, 2, 1); P(h, 21, 23, 2, 1); P(hd, 17, 22, 2, 1); }
    if (beard === 'Goatee') { P(h, 15, 25, 6, 3); P(hd, 16, 28, 4, 1); P(h, 14, 24, 1, 2); P(h, 21, 24, 1, 2); }
    const lip = L.skin > 3 ? '#3a1d17' : '#9c5244', mouth = PARTS.mouth.names[L.mouth];
    if (mouth === 'Calm') P(lip, 16, 24, 5, 1);
    if (mouth === 'Smile') { P(lip, 16, 25, 5, 1); P(lip, 15, 24, 1, 1); P(lip, 21, 24, 1, 1); }
    if (mouth === 'Grin') { P(lip, 15, 23, 7, 3); P('#fbf6ec', 16, 24, 5, 1); }
    if (mouth === 'Smirk') { P(lip, 16, 24, 4, 1); P(lip, 20, 23, 2, 1); }
    if (mouth === 'Stern') { P(lip, 16, 24, 5, 1); P(lip, 15, 25, 1, 1); P(lip, 21, 25, 1, 1); }

    // hair over the forehead
    const cap = y => { P(h, 11, y + 2, 14, 11 - y); P(h, 13, y, 10, 3); P(h, 10, y + 4, 2, 13 - y); P(hd, 24, y + 4, 2, 13 - y); P(hd, 22, y + 1, 3, 3); P(hl, 14, y + 1, 5, 1); };
    if (style === 'Side part') { cap(6); P(h, 11, 12, 9, 2); P(h, 11, 14, 4, 1); P(hd, 20, 11, 4, 1); P(hd, 19, 8, 1, 4); }
    if (style === 'Slicked back') { P(h, 11, 7, 14, 4); P(h, 13, 5, 10, 3); P(h, 10, 9, 2, 8); P(hd, 24, 9, 2, 8); P(hd, 12, 10, 12, 1); [13, 16, 19, 22].forEach((x, i) => { P(i % 2 ? hd : hl, x, 5 + (i === 0 || i === 3 ? 1 : 0), 1, 5); }); P(hl, 14, 6, 5, 1); P(hd, 11, 11, 1, 2); P(hd, 23, 11, 1, 2); }
    if (style === 'Buzz cut') { P(hd, 11, 9, 14, 3); P(hd, 13, 8, 10, 1); P(hd, 10, 11, 1, 5); P(hd, 25, 11, 1, 5); P(h, 12, 9, 9, 2); }
    if (style === 'Quiff') { P(h, 10, 9, 2, 7); P(hd, 24, 9, 2, 7); P(h, 11, 8, 14, 4); P(h, 13, 6, 12, 3); P(h, 16, 4, 9, 3); P(h, 19, 3, 5, 2); P(hl, 18, 5, 4, 1); P(hl, 14, 7, 4, 1); P(hd, 12, 11, 12, 1); P(hd, 24, 5, 1, 5); P(hd, 13, 9, 7, 1); }
    if (style === 'Curls') { cap(6); [[10, 7], [13, 4], [17, 3], [21, 5], [24, 8], [11, 11], [15, 11], [19, 11], [23, 12]].forEach(([x, y], i) => { P(h, x, y, 4, 4); P(i % 2 ? hl : hd, x + 1, y + 1, 1, 1); P(hd, x + 3, y + 3, 1, 1); }); }
    if (style === 'Afro') { P(h, 9, 5, 18, 7); P(h, 11, 3, 14, 4); P(h, 7, 9, 4, 11); P(h, 25, 9, 4, 11); P(h, 11, 11, 14, 2); [[11, 5], [16, 4], [20, 6], [13, 8], [9, 11], [26, 13], [18, 9], [23, 8], [8, 16]].forEach(([x, y]) => P(hl, x, y)); }
    if (style === 'Bob') { cap(6); P(h, 11, 11, 14, 3); P(h, 9, 11, 3, 14); P(h, 24, 11, 3, 14); P(hd, 25, 13, 2, 12); P(hd, 12, 14, 12, 1); P(hl, 10, 13, 1, 9); }
    if (style === 'Long') { cap(6); P(h, 11, 10, 6, 3); P(h, 9, 11, 3, 18); P(h, 24, 11, 3, 18); P(hd, 25, 13, 2, 16); P(h, 19, 10, 6, 2); }
    if (style === 'Bun') { cap(7); P(hd, 14, 7, 8, 1); P(h, 11, 11, 4, 2); P(h, 21, 11, 4, 2); }
    if (style === 'Ponytail') { cap(6); P(h, 11, 11, 10, 2); P(h, 11, 13, 3, 1); P('#b23a2a', 25, 10, 2, 3); }
    if (style === 'Mullet') { cap(6); P(h, 11, 11, 14, 2); P(h, 13, 13, 2, 1); P(h, 17, 13, 2, 1); P(h, 21, 13, 2, 1); P(h, 9, 14, 2, 10); P(hd, 25, 14, 2, 10); }
    if (style === 'Thinning') { P(h, 10, 13, 2, 6); P(hd, 24, 13, 2, 6); P(h, 11, 11, 1, 3); P(hd, 24, 11, 1, 3); P(hd, 13, 8, 9, 1); P(sl, 14, 10, 5, 1); P(h, 14, 9, 1, 1); P(h, 18, 9, 1, 1); P(h, 21, 9, 1, 1); }
    if (style === 'Bald') { P(sk, 13, 8, 10, 2); P(sl, 14, 9, 5, 2); P(sd, 22, 9, 2, 2); }
    if (style === 'Hijab') { P(t, 11, 7, 14, 4); P(t, 9, 9, 3, 20); P(t, 24, 9, 3, 20); P(t, 11, 11, 2, 2); P(t, 23, 11, 2, 2); P(td, 12, 11, 12, 1); P(td, 25, 11, 2, 18); P(t, 10, 27, 16, 6); P(td, 12, 29, 12, 1); P(td, 14, 32, 14, 1); P(t, 12, 33, 13, 3); P(td, 11, 12, 1, 14); P(sl, 13, 13, 6, 1); }
    if (style === 'Turban') { P(t, 9, 5, 18, 8); P(t, 11, 3, 14, 3); P(td, 9, 11, 18, 2); P(td, 10, 8, 8, 1); P(td, 18, 6, 8, 1); P(td, 16, 9, 1, 2); P(td, 22, 8, 4, 1); P(td, 15, 4, 6, 1); }

    // glasses last
    const gl = PARTS.glasses.names[L.glasses];
    if (gl === 'Round') [12, 19].forEach(x => { P('#7a6032', x + 1, 15, 3, 1); P('#7a6032', x + 1, 19, 3, 1); P('#7a6032', x, 16, 1, 3); P('#7a6032', x + 4, 16, 1, 3); });
    if (gl === 'Round') P('#7a6032', 17, 17, 2, 1);
    if (gl === 'Square') { [12, 19].forEach(x => { P(ink, x, 15, 5, 1); P(ink, x, 19, 5, 1); P(ink, x, 15, 1, 5); P(ink, x + 4, 15, 1, 5); }); P(ink, 17, 16, 2, 1); }
    if (gl === 'Half moon') { [12, 19].forEach(x => { P('#5a5f66', x, 19, 5, 1); P('#5a5f66', x, 18, 1, 1); P('#5a5f66', x + 4, 18, 1, 1); }); P('#5a5f66', 17, 18, 2, 1); }
    if (gl === 'Sunglasses') { P(ink, 12, 16, 5, 3); P(ink, 19, 16, 5, 3); P(ink, 11, 16, 14, 1); P('#5a6472', 13, 17, 2, 1); P('#5a6472', 20, 17, 2, 1); }
  }
  const api = { PARTS, random, draw, fix, count };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.HindsightFace = api;
})(typeof self !== 'undefined' ? self : this);
