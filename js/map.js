// Turns the page's own sections into a mind map. Add an <article> to a <section> in index.html,
// give it a spot in WIDE and TALL below and a drawing in doodles.js, and it appears on the map.
(function () {
  "use strict";
  var html = document.documentElement, main = document.getElementById("list"), mode = document.getElementById("mode");
  var still = window.matchMedia("(prefers-reduced-motion: reduce)");

  // Positions in map units. The name sits at 0,0. Bubbles are measured from their branch.
  var WIDE = {
    me: [-480, -175], unsw: [150, -205], school: [-30, -225], sport: [-205, -175], snowies: [-320, -58], dogs: [-285, 125],
    built: [500, -185], "paid-right": [-175, -185], "set-aside": [-30, -225], "second-look": [118, -215], csv: [252, -170], "same-shape": [345, -48], atar: [335, 125], finance: [182, 175], "eco-desk": [25, 155],
    games: [455, 215], hindsight: [205, 55], "big-fetch": [88, 192],
    "open-source": [135, 270], superset: [140, 125], listed: [-55, 140],
    work: [-450, 215], tutoring: [165, 145], iga: [-10, 165], gst: [-185, 125],
    "say-hi": [0, -285], linkedin: [-90, -125], github: [90, -125]
  };
  var TALL = {
    me: [-213, -430], unsw: [-125, -170], school: [0, -205], sport: [125, -170], snowies: [-85, 135], dogs: [85, 135],
    built: [213, -430], "paid-right": [-125, -160], "set-aside": [0, -205], "second-look": [125, -160], csv: [-125, 125], atar: [0, 155], finance: [125, 125], "eco-desk": [-78, -355], "same-shape": [78, -355],
    work: [-213, 310], tutoring: [-125, 140], iga: [0, 170], gst: [125, 140],
    "open-source": [213, 310], superset: [-80, 145], listed: [80, 145],
    games: [213, 660], hindsight: [-80, 145], "big-fetch": [80, 145],
    "say-hi": [-213, 660], linkedin: [-80, 145], github: [80, 145]
  };
  var ELL = [375, 190];           // the loop around the name

  function el(tag, cls, inner) { var e = document.createElement(tag); if (cls) e.className = cls; if (inner) e.innerHTML = inner; return e; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function seeded(s) { var h = 7; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return function () { h = (h * 1103515245 + 12345) & 0x7fffffff; return h / 0x7fffffff; }; }

  // ---- drawing helpers ----
  // a highlighter scribbled back and forth
  function scribble(id, color) {
    var r = seeded(id), rows = 5, d = "";
    for (var i = 0; i < rows; i++) {
      var y = 10 + i * 17, inset = i === 0 || i === rows - 1 ? 14 : 3;
      var a = inset + r() * 7, b = 100 - inset - r() * 7;
      d += (i ? "L" : "M") + (i % 2 ? b : a).toFixed(1) + " " + (y + r() * 5).toFixed(1) + "L" + (i % 2 ? a : b).toFixed(1) + " " + (y - 4 + r() * 5).toFixed(1);
    }
    return '<path d="' + d + '" fill="none" stroke="' + color + '" stroke-width="21" stroke-linejoin="round" stroke-linecap="square"/>';
  }
  function doodle(id) {
    var p = (window.DOODLES || {})[id] || {}, s = ' stroke="#0b0d1f" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"';
    return (p.w ? '<path d="' + p.w + '" fill="#fff"' + s + "/>" : "") + (p.k ? '<path d="' + p.k + '" fill="#0b0d1f"/>' : "") + (p.l ? '<path d="' + p.l + '" fill="none"' + s + "/>" : "");
  }
  // one fat highlighter stroke with ragged ends
  function swipe(id, color) {
    var r = seeded(id), top = "", bot = "";
    for (var i = 0; i <= 6; i++) { top += "L" + (i * 100 / 6).toFixed(1) + " " + (r() * 7).toFixed(1); bot = "L" + (i * 100 / 6).toFixed(1) + " " + (93 + r() * 7).toFixed(1) + bot; }
    return '<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path fill="' + color + '" d="M-2 20' + top + "L103 14L101 48L104 86" + bot + 'L-3 80L0 52z"/></svg>';
  }

  // ---- build the bubbles from the page ----
  var stage = el("nav"); stage.id = "stage"; stage.setAttribute("aria-label", "Mind map");
  var canvas = el("canvas"); canvas.setAttribute("aria-hidden", "true"); stage.appendChild(canvas);
  var ctx = canvas.getContext("2d");
  var nodes = [], by = {}, order = [];
  function add(n) { n.ox = n.oy = n.vx = n.vy = 0; n.g = 0; nodes.push(n); by[n.id] = n; n.a.draggable = false; n.a.id = "n-" + n.id; stage.appendChild(n.a); return n; }

  var rootA = el("a", "n root", '<span aria-hidden="true"><span class="hand">hi, I\'m Benji</span><b>' + "Benjamin".replace(/./g, "<i>$&</i>") + "</b><span class=\"two\"><small>Sydney. Off to<br>UNSW in 2027</small><b>" + "Tan".replace(/./g, "<i>$&</i>") + "</b></span></span>");
  rootA.href = "#home"; rootA.setAttribute("aria-label", "Benjamin Tan. Show the whole map");
  var root = add({ id: "home", kind: "root", a: rootA });
  var letters = [].slice.call(rootA.querySelectorAll("i"));

  [].forEach.call(main.querySelectorAll("section"), function (sec, hi) {
    var c = sec.dataset.c; sec.style.setProperty("--c", c);
    var a = el("a", "n hub", "<span>" + swipe(sec.id, c) + "<b></b><em></em></span>");
    a.querySelector("b").textContent = sec.dataset.short; a.querySelector("em").textContent = sec.dataset.note;
    a.href = "#" + sec.id; a.style.setProperty("--r", (hi % 2 ? 1.6 : -2.2) + "deg");
    var h = add({ id: sec.id, kind: "hub", a: a, c: c, up: root, kids: [] });
    [].forEach.call(sec.querySelectorAll("article"), function (art) {
      var lc = art.dataset.c; art.style.setProperty("--c", lc);
      var l = el("a", "n leaf", '<span><svg viewBox="0 0 100 88" aria-hidden="true">' + scribble(art.id, lc) + doodle(art.id) + '</svg><span class="lab"><span></span><em></em></span></span>');
      l.querySelector(".lab span").textContent = art.dataset.short; l.querySelector("em").textContent = art.dataset.note;
      l.href = "#" + art.id; l.style.setProperty("--c", lc);
      var n = add({ id: art.id, kind: "leaf", a: l, c: lc, up: h, art: art });
      h.kids.push(n); order.push(n);
      art.querySelector("h3").tabIndex = -1;
    });
  });
  var ARROW = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
  order.forEach(function (n, i) {
    var nx = order[(i + 1) % order.length], a = el("a", "next", "<span></span>" + ARROW);
    a.firstChild.textContent = "Next: " + nx.art.dataset.short; a.href = "#" + nx.id; n.art.appendChild(a);
  });
  var tip = el("p", "tip"); tip.textContent = (matchMedia("(hover: none)").matches ? "tap" : "click") + " anything, or drag it around"; stage.appendChild(tip);
  var zoom = el("div", "zoom", '<button type="button" aria-label="Zoom out">&minus;</button><button type="button" aria-label="Zoom in">+</button><a href="#home">Whole map</a>');
  stage.appendChild(zoom);
  var close = el("button", "close", '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M5 5l14 14M19 5 5 19"/></svg>');
  close.type = "button"; close.setAttribute("aria-label", "Close and go back to the map"); main.insertBefore(close, main.firstChild);
  document.body.insertBefore(stage, main);

  // ---- layout ----
  var W = 0, H = 0, tall = false, cam = { x: 0, y: 0, s: 1 }, aim = { x: 0, y: 0, s: 1 }, rate = 7;
  var hub = null, leaf = null;
  function place() {
    W = stage.clientWidth || innerWidth; H = stage.clientHeight || innerHeight;
    var dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = W * dpr; canvas.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    tall = W / H < 1; stage.classList.toggle("tall", tall); ELL = tall ? [385, 195] : [375, 190];
    var spots = tall ? TALL : WIDE;
    root.x = root.y = 0;
    nodes.forEach(function (n) {
      if (n === root) return;
      var p = spots[n.id] || [0, 170];
      n.x = p[0] + (n.kind === "leaf" ? n.up.x : 0); n.y = p[1] + (n.kind === "leaf" ? n.up.y : 0);
      n.a.classList.toggle("up", n.kind === "leaf" ? p[1] < -60 : n.kids.some(function (k) { return (spots[k.id] || [0, 0])[1] > 0; }) && !n.kids.some(function (k) { return (spots[k.id] || [0, 0])[1] < -60; }));
    });
  }
  // the part of the screen the map can use while the panel is open
  function room() {
    var r = { l: 0, t: 0, r: W, b: H };
    if (leaf) { if (tall && W <= 820) r.b = H * 0.36; else r.r = W - main.offsetWidth; }
    return r;
  }
  function fit(list, pad, max, r) {
    var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    list.forEach(function (n) {
      var w = n.kind === "root" ? ELL[0] : n.kind === "hub" ? 150 : 78, h = n.kind === "root" ? ELL[1] : n.kind === "hub" ? 34 : 60;
      var up = n.kind === "leaf" && n.a.classList.contains("up");
      x0 = Math.min(x0, n.x - w); x1 = Math.max(x1, n.x + w); y0 = Math.min(y0, n.y - h - (up ? 45 : 0)); y1 = Math.max(y1, n.y + h + (up || n.kind !== "leaf" ? 0 : 45));
    });
    var s = Math.min((r.r - r.l - pad[1] * 2) / (x1 - x0), (r.b - r.t - pad[0] - pad[2]) / (y1 - y0), max);
    look((x0 + x1) / 2, (y0 + y1) / 2, s, (r.l + r.r) / 2, r.t + pad[0] + (r.b - r.t - pad[0] - pad[2]) / 2);
  }
  // put map point x,y at screen point sx,sy
  function look(x, y, s, sx, sy) { aim.s = s; aim.x = x - (sx - W / 2) / s; aim.y = y - (sy - H / 2) / s; }
  function frameView() {
    var r = room();
    if (leaf) look(leaf.x, leaf.y, tall ? 1.15 : 1.45, (r.l + r.r) / 2, (r.t + r.b) / 2);
    else if (hub) fit([hub].concat(hub.kids), tall ? [40, 10, 110] : [50, 40, 80], 1.55, r);
    else fit(nodes, tall ? [14, 8, 100] : [16, 16, 44], 1.5, r);
  }

  // ---- drawing ----
  function sx(x) { return (x - cam.x) * cam.s + W / 2; }
  function sy(y) { return (y - cam.y) * cam.s + H / 2; }
  function branch(n) {
    if (n.g <= 0) return;
    var p = n.up, ax = p.x + p.ox, ay = p.y + p.oy, bx = n.x + n.ox, by_ = n.y + n.oy, dx = bx - ax, dy = by_ - ay;
    if (p === root) { var k = 1 / Math.sqrt(dx * dx / (ELL[0] * ELL[0]) + dy * dy / (ELL[1] * ELL[1])); ax += dx * k; ay += dy * k; dx = bx - ax; dy = by_ - ay; }
    var len = Math.sqrt(dx * dx + dy * dy) || 1, flat = Math.abs(dx) > Math.abs(dy);
    var c1x = ax + dx * (flat ? 0.5 : 0.08), c1y = ay + dy * (flat ? 0.02 : 0.5), c2x = bx - dx * (flat ? 0.35 : 0.05), c2y = by_ - dy * (flat ? 0.1 : 0.4);
    if (tall && p === root) {     // on phones the branches run up and down the middle, clear of the bubbles
      var side = (dx + ax) < 0 ? -1 : 1, lane = side * (Math.abs(by_) > 500 ? 7 : 20);
      ax = p.x + p.ox + lane; ay = p.y + p.oy + (by_ < 0 ? -1 : 1) * ELL[1]; c1x = lane; c1y = by_ + (by_ < 0 ? 60 : -60); c2x = lane; c2y = by_; len = Math.abs(by_ - ay) + Math.abs(bx - ax);
    }
    var fat = p === root ? 13 : 6.5, thin = p === root ? 6.5 : 2.6, q = Math.pow(cam.s, 0.8) / 1, steps = 26, L = [], R = [];
    for (var i = 0; i <= steps; i++) {
      var t = i / steps * n.g, u = 1 - t;
      var x = u * u * u * ax + 3 * u * u * t * c1x + 3 * u * t * t * c2x + t * t * t * bx, y = u * u * u * ay + 3 * u * u * t * c1y + 3 * u * t * t * c2y + t * t * t * by_;
      var tx = 3 * u * u * (c1x - ax) + 6 * u * t * (c2x - c1x) + 3 * t * t * (bx - c2x), ty = 3 * u * u * (c1y - ay) + 6 * u * t * (c2y - c1y) + 3 * t * t * (by_ - c2y);
      var m = Math.sqrt(tx * tx + ty * ty) || 1, nx = -ty / m, ny = tx / m;
      var wob = Math.sin(t * len / 26 + len) * 2.4 * Math.sin(t * Math.PI), w = (fat + (thin - fat) * t) / 2 * q * (1 + 0.14 * Math.sin(t * len / 11));
      var X = sx(x + nx * wob), Y = sy(y + ny * wob);
      L.push([X + nx * w, Y + ny * w]); R.push([X - nx * w, Y - ny * w]);
    }
    ctx.globalAlpha = dim(n) ? 0.22 : 1; ctx.fillStyle = n.c; ctx.beginPath();
    L.forEach(function (v, j) { ctx[j ? "lineTo" : "moveTo"](v[0], v[1]); });
    for (var j = R.length - 1; j >= 0; j--) ctx.lineTo(R[j][0], R[j][1]);
    ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1;
  }
  function dim(n) { return !!hub && n !== root && n !== hub && n.up !== hub; }
  function draw() {
    ctx.clearRect(0, 0, W, H);
    // squared exercise-book paper
    var step = 44 * cam.s; while (step < 30) step *= 2;
    ctx.strokeStyle = "rgba(255,255,255,.085)"; ctx.lineWidth = 1; ctx.beginPath();
    for (var x = ((sx(0) % step) + step) % step; x < W; x += step) { ctx.moveTo(Math.round(x) + 0.5, 0); ctx.lineTo(Math.round(x) + 0.5, H); }
    for (var y = ((sy(0) % step) + step) % step; y < H; y += step) { ctx.moveTo(0, Math.round(y) + 0.5); ctx.lineTo(W, Math.round(y) + 0.5); }
    ctx.stroke();
    nodes.forEach(function (n) { if (n.kind === "leaf") branch(n); });
    nodes.forEach(function (n) { if (n.kind === "hub") branch(n); });
    // biro loop round the name, twice and not quite closed
    if (root.g > 0) {
      ctx.strokeStyle = "#fff"; ctx.lineWidth = Math.max(1.6, 3.4 * cam.s); ctx.lineCap = "round"; ctx.beginPath();
      var turns = Math.PI * 4.25 * root.g;
      for (var a = 0; a <= turns; a += 0.06) {
        var k = 1 + 0.018 * Math.sin(a * 1.7 + 1) + 0.028 * (a / (Math.PI * 4)) * Math.sin(a * 0.9), t = a - 2.2;
        var X = sx(root.ox + Math.cos(t) * ELL[0] * k), Y = sy(root.oy + Math.sin(t) * ELL[1] * (k + 0.03 * Math.sin(a * 0.53)));
        ctx[a ? "lineTo" : "moveTo"](X, Y);
      }
      ctx.stroke();
    }
    nodes.forEach(function (n) {
      var lo = n.kind === "hub" ? (tall ? 0.49 : 0.66) : (tall ? 0.42 : 0.74);
      var k = n.kind === "root" ? cam.s * (tall ? 1.1 : 1) : clamp(cam.s, lo, 1.5);
      n.a.style.transform = "translate(" + sx(n.x + n.ox).toFixed(2) + "px," + sy(n.y + n.oy).toFixed(2) + "px) scale(" + k.toFixed(4) + ") translate(-50%,-50%)";
      if (n.kind === "leaf") n.a.classList.toggle("tiny", tall && cam.s < 0.62);
    });
  }

  // ---- motion: camera glides, dragged bubbles spring back, everything stops when settled ----
  var last = 0, running = false, held = null, intro = null, mouse = null;
  function wake() { if (!running) { running = true; last = 0; requestAnimationFrame(tick); } }
  function tick(now) {
    var dt = last ? Math.min((now - last) / 1000, 0.04) : 0.016, busy = false; last = now;
    if (!html.classList.contains("map")) { running = false; return; }
    if (intro !== null) { intro += dt; busy = grow(intro); if (!busy) intro = null; }
    var f = still.matches ? 1 : 1 - Math.exp(-dt * rate), ds = Math.log(aim.s / cam.s);
    if (Math.abs(ds) > 0.0004 || Math.abs(aim.x - cam.x) * cam.s > 0.15 || Math.abs(aim.y - cam.y) * cam.s > 0.15) {
      cam.s *= Math.exp(ds * f); cam.x += (aim.x - cam.x) * f; cam.y += (aim.y - cam.y) * f; busy = true;
    } else { cam.s = aim.s; cam.x = aim.x; cam.y = aim.y; }
    nodes.forEach(function (n) {
      if (n === held) { busy = true; return; }
      var tx = n.up && n.up !== root ? n.up.ox * 0.75 : n.up ? n.up.ox * 0.25 : 0, ty = n.up && n.up !== root ? n.up.oy * 0.75 : n.up ? n.up.oy * 0.25 : 0;
      if (still.matches) { n.ox = tx; n.oy = ty; return; }
      n.vx += ((tx - n.ox) * 170 - n.vx * 13) * dt; n.vy += ((ty - n.oy) * 170 - n.vy * 13) * dt;
      n.ox += n.vx * dt; n.oy += n.vy * dt;
      if (Math.abs(n.vx) + Math.abs(n.vy) > 0.6 || Math.abs(tx - n.ox) + Math.abs(ty - n.oy) > 0.15) busy = true; else { n.ox = tx; n.oy = ty; n.vx = n.vy = 0; }
    });
    draw();
    if (busy) requestAnimationFrame(tick); else running = false;
  }
  function ease(t) { t = clamp(t, 0, 1); return 1 - Math.pow(1 - t, 3); }
  // the opening: just the name, then the map grows out of it
  function grow(t) {
    var more = false;
    function set(n, from, dur) {
      n.g = ease((t - from) / dur); if (n.g < 1) more = true;
      if (n.g > 0.6 && n.a.classList.contains("wait")) { n.a.classList.remove("wait"); n.a.classList.add("pop"); }
    }
    set(root, 0.35, 1.1);
    if (t > 1.15 && rate !== 3.2 && !hub) { rate = 3.2; frameView(); }
    var i = 0;
    nodes.forEach(function (n) { if (n.kind === "hub") { set(n, 1.35 + i * 0.09, 0.6); n.kids.forEach(function (k, j) { set(k, 1.8 + i * 0.09 + j * 0.06, 0.5); }); i++; } });
    if (!more) rate = 7;
    return more;
  }
  function finish() { nodes.forEach(function (n) { n.g = 1; n.a.classList.remove("wait"); }); intro = null; rate = 7; }

  // ---- where are we? the address bar decides, so back, forward and shared links all work ----
  var OLD = { careers: "atar" }, cameFrom = null;
  function route(first) {
    if (!html.classList.contains("map")) return;
    var id = decodeURIComponent(location.hash.slice(1)); id = OLD[id] || id;
    var n = by[id] || root, was = leaf;
    leaf = n.kind === "leaf" ? n : null; hub = leaf ? n.up : n.kind === "hub" ? n : null;
    if (was) was.art.classList.remove("on");
    if (leaf) { leaf.art.classList.add("on"); main.scrollTop = 0; }
    html.classList.toggle("open", !!leaf);
    nodes.forEach(function (m) {
      m.a.classList.toggle("off", dim(m)); m.a.classList.toggle("on", m === leaf);
      m.a.classList.toggle("near", !!hub && (m === hub || m.up === hub));
      if (m === leaf || (m === hub && !leaf)) m.a.setAttribute("aria-current", "true"); else m.a.removeAttribute("aria-current");
    });
    if (!first || n !== root) finish();
    if (n !== root) tip.classList.add("gone");
    stage.scrollTop = stage.scrollLeft = 0;
    if (leaf) { cameFrom = leaf; leaf.art.querySelector("h3").focus({ preventScroll: true }); }
    else if (was && cameFrom) { cameFrom.a.focus({ preventScroll: true }); cameFrom = null; }
    frameView(); wake();
  }
  function go(id) { if (location.hash.slice(1) === id) route(); else location.hash = id; }
  function back() { go(leaf ? hub.id : "home"); }
  addEventListener("hashchange", function () { route(); });
  close.addEventListener("click", back);
  addEventListener("keydown", function (e) { if (e.key === "Escape" && html.classList.contains("map") && hub) back(); });
  // same link twice (for example "Whole map" after dragging away) should still recentre
  stage.addEventListener("click", function (e) {
    if (moved) { e.preventDefault(); moved = false; return; }
    var a = e.target.closest("a"); if (a && a.getAttribute("href") === (location.hash || "#home")) { e.preventDefault(); route(); }
  });
  // tabbing to a bubble that's off screen brings it into view
  stage.addEventListener("focusin", function (e) {
    var a = e.target.closest(".n"); if (!a || !a.matches(":focus-visible") || held) return;
    var n = by[a.id.slice(2)], r = room(), X = (n.x - aim.x) * aim.s + W / 2, Y = (n.y - aim.y) * aim.s + H / 2;
    if (X < r.l + 70 || X > r.r - 70 || Y < 70 || Y > r.b - 90) { look(n.x, n.y, aim.s, (r.l + r.r) / 2, (r.t + r.b) / 2); wake(); }
  });

  // ---- mouse and touch ----
  var pts = {}, count = 0, moved = false, startX = 0, startY = 0, pinch = 0;
  function zoomAt(x, y, k) {
    var s = clamp(aim.s * k, 0.3, 2.6), wx = aim.x + (x - W / 2) / aim.s, wy = aim.y + (y - H / 2) / aim.s;
    aim.s = s; aim.x = clamp(wx - (x - W / 2) / s, -1000, 1000); aim.y = clamp(wy - (y - H / 2) / s, -950, 950); wake();
  }
  function release() { if (held) { held.a.style.zIndex = ""; held = null; } stage.classList.remove("grab"); }
  stage.addEventListener("pointerdown", function (e) {
    if (e.button || e.target.closest(".zoom")) return;
    if (intro !== null) { finish(); frameView(); }
    pts[e.pointerId] = [e.clientX, e.clientY]; count = Object.keys(pts).length;
    if (count === 1) { moved = false; startX = e.clientX; startY = e.clientY; var a = e.target.closest(".n"); held = a ? by[a.id.slice(2)] : null; if (held) { held.gx = held.ox; held.gy = held.oy; } }
    else { release(); moved = true; pinch = 0; }
  });
  addEventListener("pointermove", function (e) {
    var p = pts[e.pointerId];
    if (!p) { if (e.pointerType === "mouse") lean(e.clientX, e.clientY); return; }
    var dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY;
    if (count === 1) {
      if (!moved && Math.abs(e.clientX - startX) + Math.abs(e.clientY - startY) < 6) return;
      if (!moved) { moved = true; dx = e.clientX - startX; dy = e.clientY - startY; stage.classList.add("grab"); tip.classList.add("gone"); if (held) held.a.style.zIndex = 5; }
      if (held) { held.ox += dx / cam.s; held.oy += dy / cam.s; held.vx = held.vy = 0; }
      else { aim.x = cam.x = clamp(cam.x - dx / cam.s, -1000, 1000); aim.y = cam.y = clamp(cam.y - dy / cam.s, -950, 950); aim.s = cam.s; }
      wake();
    } else if (count === 2) {
      var k = Object.keys(pts), a = pts[k[0]], b = pts[k[1]], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      aim.x -= dx / 2 / aim.s; aim.y -= dy / 2 / aim.s;
      if (pinch) zoomAt((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, d / pinch);
      pinch = d; rate = 24; wake();
    }
  });
  function up(e) {
    if (!pts[e.pointerId]) return;
    delete pts[e.pointerId]; count = Object.keys(pts).length; pinch = 0; rate = 7; release(); wake();
    if (!count && moved) setTimeout(function () { moved = false; }, 0);
  }
  addEventListener("pointerup", up); addEventListener("pointercancel", up);
  stage.addEventListener("wheel", function (e) {
    e.preventDefault(); if (intro !== null) { finish(); }
    zoomAt(e.clientX, e.clientY, Math.exp(-clamp(e.deltaY * (e.deltaMode ? 30 : 1), -80, 80) * (e.ctrlKey ? 0.012 : 0.0035)));
  }, { passive: false });
  var zb = zoom.querySelectorAll("button");
  zb[0].addEventListener("click", function () { zoomAt(W / 2, H / 2, 1 / 1.4); });
  zb[1].addEventListener("click", function () { zoomAt(W / 2, H / 2, 1.4); });

  // letters of the name stretch towards the cursor
  function lean(x, y) {
    if (still.matches) return;
    mouse = [x, y]; if (lean.q) return; lean.q = requestAnimationFrame(function () {
      lean.q = 0; var near = Math.abs(mouse[0] - sx(0)) < 480 * cam.s && Math.abs(mouse[1] - sy(0)) < 260 * cam.s;
      if (!near && !lean.on) return; lean.on = near;
      var box = letters.map(function (l) { var b = l.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; });
      letters.forEach(function (l, i) { var d = Math.hypot(mouse[0] - box[i][0], (mouse[1] - box[i][1]) * 1.3) / (170 * cam.s); l.style.setProperty("--w", near ? (46 * Math.exp(-d * d) - 9).toFixed(1) : 0); });
    });
  }

  // ---- list or map ----
  mode.hidden = false;
  mode.addEventListener("click", function () {
    var map = html.classList.toggle("map"); html.classList.remove("open");
    mode.textContent = map ? "Read it as a list" : "Back to the map";
    if (map) { place(); finish(); route(); } else scrollTo(0, 0);
  });
  addEventListener("resize", function () { if (!html.classList.contains("map")) return; place(); frameView(); cam.x = aim.x; cam.y = aim.y; cam.s = aim.s; wake(); });

  // ---- go ----
  place();
  var fresh = !by[OLD[location.hash.slice(1)] || location.hash.slice(1)] && !still.matches;
  if (fresh) {
    nodes.forEach(function (n) { if (n !== root) n.a.classList.add("wait"); });
    fit([root], [40, 20, 40], 3, room()); intro = 0;
    cam.x = aim.x; cam.y = aim.y; cam.s = aim.s;
    hub = leaf = null; wake();
  } else { finish(); fit(nodes, [16, 16, 26], 1.5, room()); cam.x = aim.x; cam.y = aim.y; cam.s = aim.s; route(true); }
})();
