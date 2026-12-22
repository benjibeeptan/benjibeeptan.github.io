/* Hindsight: the screen. All economics lives in engine.js. */
(function () {
  'use strict';
  const H = window.Hindsight, STARTS = window.HindsightStarts.STARTS;
  const SAVE_KEY = 'hindsight-v1';
  const $ = id => document.getElementById(id);
  const el = (tag, attrs = {}, ...kids) => {
    const n = document.createElement(tag);
    for (const k in attrs) {
      if (k === 'class') n.className = attrs[k];
      else if (k === 'text') n.textContent = attrs[k];
      else if (k.startsWith('on')) n.addEventListener(k.slice(2), attrs[k]);
      else n.setAttribute(k, attrs[k]);
    }
    kids.forEach(c => c != null && n.append(c));
    return n;
  };
  const pct = (x, d = 1) => (Math.round(x * 10 ** d) / 10 ** d).toFixed(d) + '%';
  const qName = (y, q) => `Q${q} ${y}`;

  let g = null;        // the game state
  let draft = {};      // dial moves not yet locked in
  let lastApproval = null;

  // ---------- start screen ----------
  function showStart() {
    $('game').hidden = true; $('start').hidden = false;
    document.title = 'Hindsight: run a country\'s economy to 2040';
    const list = $('startList'); list.textContent = '';
    STARTS.forEach(st => {
      list.append(el('li', {}, el('button', { onclick: () => newGame(st.id) },
        el('h2', { text: st.title }), el('p', { text: st.tagline }))));
    });
    $('startView').append($('street'));
    Street.setMood({ riot: true, gap: -3, unemployment: 7.4, approval: 20, realWageGrowth: -2, inflation: 3.8, unrest: 90, housing: 0.2, emissions: 105, growth: -1 });
    const saves = allSaves();
    const box = $('continue'); box.textContent = ''; box.hidden = !saves.length;
    saves.forEach(sv => {
      const st = STARTS.find(x => x.id === sv.game.startId);
      box.append(el('div', { class: 'saverow' },
        el('button', { class: 'stampbtn small', onclick: () => { g = sv.game; openGame(); } }, 'Continue'),
        el('span', { text: `${st ? st.title : sv.game.name}, up to ${qName(sv.game.year, sv.game.q)}` })));
    });
  }

  function newGame(id) {
    const st = STARTS.find(x => x.id === id);
    g = H.newGame(st);
    g.log.push({ year: g.year, q: g.q, text: st.brief });
    openGame();
  }
  function openGame() {
    draft = {}; lastApproval = null;
    $('start').hidden = true; $('game').hidden = false; $('ending').hidden = true;
    document.title = 'Hindsight: ' + g.name;
    $('pane').append($('street'));
    render();
    window.scrollTo(0, 0);
    if (!tourDone() && g.quarter === 0) startTour();
  }
  $('btnHome').addEventListener('click', showStart);

  // ---------- saves ----------
  // One save per starting file, so playing 2020 doesn't wipe your 2040 run.
  // A save is { v, at, game }; the old v1 key held the bare game. The last good save is kept as .bak.
  const SAVE_VERSION = 2;
  const keyFor = id => 'hindsight-save-' + id;
  function migrate(data) {
    if (data && !('v' in data) && Array.isArray(data.history)) data = { v: 1, at: 0, game: data };
    if (!data || typeof data.v !== 'number') throw new Error('it is not a Hindsight save');
    if (data.v > SAVE_VERSION) throw new Error('it is from a newer version of Hindsight');
    const s = data.game;
    if (!s || !Array.isArray(s.history) || !s.history.length || !s.startId || typeof s.year !== 'number') throw new Error('the save is missing its history');
    if (!STARTS.some(x => x.id === s.startId)) throw new Error('it is for a starting file this version does not have');
    H.repair(s, (STARTS.find(x => x.id === s.startId) || {}).state);
    return { v: SAVE_VERSION, at: data.at || Date.now(), game: s };
  }
  function save() {
    try {
      const k = keyFor(g.startId), prev = localStorage.getItem(k);
      if (prev) localStorage.setItem(k + '.bak', prev);
      localStorage.setItem(k, JSON.stringify({ v: SAVE_VERSION, at: Date.now(), game: JSON.parse(H.save(g)) }));
    } catch (e) { /* private browsing or full storage: play on without saving */ }
  }
  function loadSaveFor(id) {
    for (const k of [keyFor(id), keyFor(id) + '.bak']) {
      try { const j = localStorage.getItem(k); if (j) return migrate(JSON.parse(j)); } catch (e) { /* try the backup */ }
    }
    return null;
  }
  function allSaves() {
    const out = STARTS.map(st => loadSaveFor(st.id)).filter(x => x && !x.game.gameOver);
    try { const old = localStorage.getItem(SAVE_KEY); if (old) { const m = migrate(JSON.parse(old)); if (!m.game.gameOver && !out.some(x => x.game.startId === m.game.startId)) out.push(m); } } catch (e) {}
    return out.sort((a, b) => b.at - a.at);
  }
  function loadSave() { const a = allSaves(); return a.length ? a[0].game : null; }
  function clearSave(id) { [keyFor(id), keyFor(id) + '.bak'].forEach(k => { try { localStorage.removeItem(k); } catch (e) {} }); try { localStorage.removeItem(SAVE_KEY); } catch (e) {} }
  function exportSave() {
    const blob = new Blob([JSON.stringify({ v: SAVE_VERSION, at: Date.now(), game: JSON.parse(H.save(g)) })], { type: 'application/json' });
    const a = el('a', { href: URL.createObjectURL(blob), download: `hindsight-${g.startId}-${g.year}-q${g.q}.json` });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    Sound.play('paper');
  }
  $('btnExport').addEventListener('click', exportSave);
  $('fileSave').addEventListener('change', async e => {
    const f = e.target.files[0]; e.target.value = '';
    if (!f) return;
    try {
      if (f.size > 5e6) throw new Error('the file is too big to be a save');
      g = migrate(JSON.parse(await f.text())).game;
      g._endShown = false;
      save(); openGame();
    } catch (err) { $('loadNote').textContent = `That file didn't load: ${err.message}. Pick a .json file you saved from Hindsight.`; }
  });

  // ---------- render ----------
  function render() {
    const last = g.history[g.history.length - 1];
    const st = STARTS.find(x => x.id === g.startId);
    $('country').textContent = g.name;
    $('date').textContent = g.gameOver ? 'The end' : qName(g.year, g.q);
    const a = $('approval');
    countUp(a, v => Math.round(v) + '%', shownVal._appr, g.approval); shownVal._appr = g.approval;
    a.className = lastApproval == null ? '' : g.approval > lastApproval + 0.5 ? 'up' : g.approval < lastApproval - 0.5 ? 'down' : '';
    renderPips();
    if (g.regime === 'democracy') { $('electionLabel').textContent = 'Next election'; $('election').textContent = 'Q2 ' + g.nextElection; }
    else { $('electionLabel').textContent = 'Regime'; $('election').textContent = 'One party'; }
    countUp($('score'), v => v.toFixed(3), shownVal._hdi, last.hdi); shownVal._hdi = last.hdi;
    $('ordersFor').textContent = g.gameOver ? '' : `For ${qName(g.year, g.q)}`;
    $('memoDate').textContent = qName(g.year, g.q);
    const sm = Street.setMood(moodOf(g));
    Sound.setMood(sm, Math.min(1, Math.max(0, 0.5 + g.gap * 0.08 + (5 - g.unemployment) * 0.05)));
    $('streetCaption').textContent = Street.describe();

    renderBrief(last);
    renderCharts(st);
    renderDials();
    renderReforms();
    renderCost();
    const busy = !!g.pending || !!g.gameOver;
    $('btnNext').disabled = busy; $('btnYear').disabled = busy;
    if (g.gameOver) showEnding();
  }

  function renderBrief(last) {
    const ev = g.pending;
    const wasHidden = $('event').hidden;
    $('event').hidden = !ev;
    if (ev && wasHidden) Sound.play('telegram');
    if (ev && wasHidden && window.innerWidth <= 1080) $('event').scrollIntoView({ behavior: 'smooth', block: 'start' });
    if (ev) {
      $('eventWhen').textContent = qName(g.year, g.q);
      $('eventTitle').textContent = ev.title;
      $('eventText').textContent = ev.text;
      const box = $('eventChoices'); box.textContent = '';
      ev.choices.forEach((c, i) => box.append(el('button', { onclick: () => { H.choose(g, i); save(); render(); } },
        c.label, c.hint ? el('small', { text: c.hint }) : null)));
    }
    $('summary').textContent = summary(last);
    const adv = $('advisers'); adv.textContent = '';
    advisers(g).forEach(([who, line]) => adv.append(el('li', {}, el('b', { text: who }), line)));
    const news = $('news'); news.textContent = '';
    g.log.slice(-7).reverse().forEach(n => news.append(el('li', {}, el('time', { text: qName(n.year, n.q) }), n.text)));
  }

  function summary(h) {
    if (g.quarter === 0) return 'Nothing has happened yet. Read the briefing, set your levers and stamp your orders.';
    const grow = h.gdpGrowth;
    const growth = grow < -1 ? `The economy shrank (${pct(grow)} at an annual pace).` : grow > 4 ? `The economy is booming (${pct(grow)} at an annual pace).` : `The economy grew at a ${pct(grow)} annual pace.`;
    const cb = g.cbIndependent ? `The Reserve Bank has the cash rate at ${pct(h.cash, 2)}.` : `You have the cash rate at ${pct(h.cash, 2)}.`;
    return `${growth} Unemployment is ${pct(h.unemployment)} and prices are up ${pct(h.inflationYoY)} on a year ago. ${cb} The budget ${h.deficit > 0 ? 'deficit' : 'surplus'} is ${pct(Math.abs(h.deficit))} of GDP.`;
  }

  // three advisers who never agree
  function advisers(s) {
    const h = s.history, last = h[h.length - 1], yearAgo = h[Math.max(0, h.length - 5)];
    const out = [];
    const t = s.home;
    // Treasury
    let tr;
    if (last.deficit > 4) tr = `We borrowed ${pct(last.deficit)} of GDP this quarter. Fine in a crisis, dangerous as a habit.`;
    else if (last.debt > 70) tr = `Debt is ${Math.round(last.debt)}% of GDP. Lenders will start charging us more.`;
    else if (last.gap > 1.5 && last.deficit > 0) tr = `The economy is running hot and we're still in deficit. Trim spending and the Reserve Bank won't have to hike as hard.`;
    else if (last.gap < -3) tr = `Demand has fallen off a cliff. This is the moment to spend, not save.`;
    else if (last.debt < yearAgo.debt - 1) tr = `Debt is falling as a share of the economy. Keep the discipline.`;
    else tr = `The books are manageable. Don't promise anything we can't fund.`;
    out.push(['Margaret Holt, Treasury', tr]);
    // Unions
    let un;
    const jobless = Math.round(last.unemployment / 100 * s.population * 0.53 * 1000);
    const homesVsWages = last.homes / 100;
    if (last.unemployment > 6.5) un = `${jobless.toLocaleString('en-AU')} thousand people are out of work. Every quarter they stay out makes it harder to get back in.`;
    else if (s.realWageGrowth < -0.5) un = `Real wages fell again. People are working the same hours and buying less.`;
    else if (homesVsWages > 1.25) un = `House prices are up ${Math.round((homesVsWages - 1) * 100)}% more than wages since you took over. A whole generation is locked out.`;
    else if (s.transfers < t.transfers - 1) un = `You cut welfare and the people at the bottom feel it first.`;
    else un = `Workers are holding their ground. Don't let the Treasury talk you into cuts.`;
    out.push(['Dev Kaur, union movement', un]);
    // Business
    let bz;
    const reformsDone = Object.keys(s.flags).filter(k => k.startsWith('done_')).length;
    if (last.cash > 5.5) bz = `A ${pct(last.cash, 2)} cash rate is strangling investment. Nobody builds a factory at these rates.`;
    else if (s.taxRate > t.taxRate + 1.5) bz = `Taxes are up ${pct(s.taxRate - t.taxRate)} of GDP on your watch. Capital is heading offshore.`;
    else if (last.inflationYoY > 4) bz = `Costs are rising every month. Get inflation down before it gets into wage deals.`;
    else if (reformsDone === 0 && s.quarter > 6) bz = `It's been ${Math.round(s.quarter / 4)} years without a real reform. Planning rules and red tape are holding us back.`;
    else if (s.tariff > 8) bz = `Tariffs at ${Math.round(s.tariff)}% protect a few factories and make everything else dearer.`;
    else bz = `Confidence is decent. Give us stable rules and we'll invest.`;
    out.push(['Tom Reyes, business lobby', bz]);
    return out;
  }

  // ---------- charts ----------
  // Each sheet: the number, its target in words, and the target drawn on the chart.
  // Targets come from the engine, and many of them move with your reforms.
  const cents = v => Math.round(v * 100) + 'c';
  const signed = v => (v > 0 ? '+' : '') + v.toFixed(1) + '%';
  const CHARTS = [
    { key: 'hdi', title: 'HDI', span: 0.02, fmt: v => v.toFixed(3), aim: t => `at least ${t.lo.toFixed(3)}`, tip: 'Human Development Index: health, schooling and income' },
    { key: 'unemployment', title: 'Unemployment', ghost: 'unemployment', fmt: v => pct(v), aim: (t, r) => `NAIRU ${pct(r.nairu)}`, base: r => r.nairu, down: true, tip: 'Share of workers without a job. The NAIRU is as low as it can go without prices taking off' },
    { key: 'inflationYoY', title: 'Inflation', ghost: 'inflation', fmt: v => pct(v), aim: t => `${t.lo} to ${pct(t.hi, 0)}`, tip: 'Prices against a year ago' },
    { key: 'growth4', title: 'Growth', fmt: v => pct(v), aim: (t, r) => `trend ${pct(r.trend)}`, base: r => r.trend, tip: 'Real GDP over the past year. Trend is the speed limit your workers and productivity allow' },
    { key: 'realWage', title: 'Real wages', fmt: v => (v >= 100.05 ? '+' : '') + pct(v - 100), aim: t => t.lo < 100.05 ? 'no fall' : `at least +${pct(t.lo - 100)}`, tip: 'What pay can buy, compared with the day you started' },
    { key: 'cash', title: 'Cash rate', ghost: 'cash', fmt: v => pct(v, 2), aim: (t, r) => `rule says ${pct(r.rule)}`, tip: 'The central bank\'s rate. The rule is what inflation and jobs call for' },
    { key: 'usd', title: 'The dollar', ghost: 'usd', span: 0.1, fmt: v => 'US' + cents(v), aim: t => `fair value ${Math.round(t.lo * 100)} to ${cents(t.hi)}`, tip: 'US cents per dollar. Fair value moves with export prices' },
    { key: 'cab', title: 'Current account', ghost: 'cab', fmt: signed, aim: t => t.lo > -0.3 ? 'balance or better' : `above ${signed(t.lo)}`, tip: '% of GDP. Above the line, foreign debt stops growing' },
    { key: 'debt', title: 'Government debt', fmt: v => Math.round(v) + '%', aim: t => `under ${Math.round(t.hi)}%`, base: r => r.debtLimit, tip: '% of GDP' },
    { key: 'gini', title: 'Inequality (Gini)', span: 0.04, fmt: v => v.toFixed(3), aim: t => `under ${t.hi.toFixed(2)}`, tip: '0 is equal, 1 is one person with it all' },
    { key: 'emissionsMt', title: 'Emissions', span: 40, fmt: v => Math.round(v) + ' Mt', aim: t => `under ${Math.round(t.hi)} Mt`, tip: 'Million tonnes a year. The limit falls to 353 by 2030, 235 by 2035 and zero by 2050' }
  ];
  const shownVal = {};   // last value shown on each sheet, so numbers can count up

  const series = key => g.history.map(x => ({ t: x.t, v: key === 'gini' ? x.inequality / 100 : x[key] }));
  function ghostSeries(st, key) {
    if (!st || !st.ghost || !key || !st.ghost[key]) return null;
    return st.ghost[key].map((v, i) => ({ t: st.ghost.from + i / 4, v }));
  }
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  function countUp(node, fmt, from, to) {
    if (from == null || calm() || Math.abs(from - to) < 1e-9) { node.textContent = fmt(to); return; }
    const t0 = performance.now(), dur = 600;
    const tick = now => {
      const k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      node.textContent = fmt(from + (to - from) * e);
      if (k < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  function renderCharts(st) {
    const box = $('charts'); box.textContent = '';
    const hist = g.history, row = hist[hist.length - 1];
    const t0 = hist[0].t, tNow = row.t, t1 = Math.max(t0 + 4, tNow + 0.5);
    CHARTS.forEach(c => {
      const a = series(c.key);
      const bands = hist.map(r => H.target(g, c.key, r)), aim = bands[bands.length - 1];
      const gh = ghostSeries(st, c.ghost);
      const ghVis = gh ? gh.filter(p => p.t >= t0 && p.t <= tNow + 1e-6) : [];   // no peeking at the future
      const vals = a.map(p => p.v).concat(ghVis.map(p => p.v), aim.lo ?? [], aim.hi ?? []);
      let lo = Math.min(...vals), hi = Math.max(...vals);
      const minSpan = c.span || 2;
      if (hi - lo < minSpan) { const m = (hi + lo) / 2; lo = m - minSpan / 2; hi = m + minSpan / 2; }
      const pad = (hi - lo) * 0.14; lo -= pad; hi += pad;
      const X = t => ((t - t0) / (t1 - t0)) * 100, Y = v => Math.max(0, Math.min(60, 60 - ((v - lo) / (hi - lo)) * 60));
      const path = pts => pts.map((p, i) => (i ? 'L' : 'M') + X(p.t).toFixed(2) + ' ' + Y(p.v).toFixed(2)).join(' ');
      const ns = 'http://www.w3.org/2000/svg';
      const svg = document.createElementNS(ns, 'svg');
      svg.setAttribute('viewBox', '0 0 100 60'); svg.setAttribute('preserveAspectRatio', 'none');
      svg.setAttribute('role', 'img');
      const add = (tag, at) => { const n = document.createElementNS(ns, tag); for (const k in at) n.setAttribute(k, at[k]); svg.append(n); return n; };
      // the target zone, drawn as it stood each quarter, so you can see a reform move it
      const top = bands.map((b, i) => [X(hist[i].t), b.hi == null ? 0 : Y(b.hi)]), bot = bands.map((b, i) => [X(hist[i].t), b.lo == null ? 60 : Y(b.lo)]);
      top.push([100, top[top.length - 1][1]]); bot.push([100, bot[bot.length - 1][1]]);
      add('polygon', { class: 'band', points: top.concat(bot.reverse()).map(p => p.map(v => v.toFixed(2)).join(',')).join(' ') });
      if (ghVis.length > 1) add('path', { class: 'ghost', d: path(ghVis) });
      add('path', { class: 'line', d: path(a) });
      const cursor = add('line', { class: 'cursor', x1: 0, x2: 0, y1: 0, y2: 60, visibility: 'hidden' });
      const now = a[a.length - 1].v;
      svg.setAttribute('aria-label', `${c.title}: ${c.fmt(now)}, target ${c.aim(aim, row)}`);
      const num = el('span', {});
      countUp(num, c.fmt, shownVal[c.key], now); shownVal[c.key] = now;
      const readout = el('p', { class: 'readout', 'aria-hidden': 'true' });
      const wrap = el('div', { class: 'plot' }, svg, readout);
      const show = ev => {   // hover or touch: read the value at any quarter
        const r = svg.getBoundingClientRect();
        const cx = ((ev.touches ? ev.touches[0].clientX : ev.clientX) - r.left) / r.width;
        const t = t0 + cx * (t1 - t0);
        let i = Math.round((t - a[0].t) * 4); i = Math.max(0, Math.min(a.length - 1, i));
        const p = a[i], y = Math.floor(p.t + 1e-6), q = Math.round((p.t - y) * 4) + 1;
        cursor.setAttribute('x1', X(p.t)); cursor.setAttribute('x2', X(p.t)); cursor.setAttribute('visibility', 'visible');
        const real = gh && gh.find(x => Math.abs(x.t - p.t) < 0.01);
        readout.textContent = `${qName(y, q)}: ${c.fmt(p.v)}` + (real ? `, really ${c.fmt(real.v)}` : '');
        readout.classList.add('on');
      };
      const hide = () => { cursor.setAttribute('visibility', 'hidden'); readout.classList.remove('on'); };
      wrap.addEventListener('mousemove', show); wrap.addEventListener('touchmove', show, { passive: true });
      wrap.addEventListener('mouseleave', hide); wrap.addEventListener('touchend', hide);
      // has a reform (or a long slump) shifted this target since you started?
      let moved = '';
      if (c.base) {
        const was = c.base(hist[0]), is = c.base(row);
        if (Math.abs(is - was) >= 0.3) moved = ` (was ${pct(was, c.key === 'debt' ? 0 : 1)})`;
      }
      const word = { ok: 'on target', high: 'too high', low: 'too low' }[aim.status];
      box.append(el('div', { class: 'chart ' + aim.status, title: c.tip },
        el('div', { class: 'read' },
          el('h3', {}, c.title, noteButton(c.key)),
          el('p', { class: 'val' }, num, el('span', { class: 'mark', text: word })),
          el('p', { class: 'aim' }, 'Target: ' + c.aim(aim, row), moved ? el('em', { text: moved }) : null)),
        wrap));
    });
    $('hits').textContent = `${row.hits} of ${CHARTS.length} on target`;
    const lg = $('legend'); lg.textContent = '';
    lg.append(el('i', { class: 'b' }), 'target');
    if (st && st.ghost) lg.append(el('i', { class: 'g' }), 'real history');
  }

  // ---------- syllabus notes ----------
  function noteButton(key) {
    const n = window.HindsightNotes && HindsightNotes.get(key);
    if (!n) return null;
    return el('button', { class: 'notebtn', type: 'button', 'aria-label': 'Syllabus note: ' + n.t, title: 'Syllabus note', onclick: e => { e.stopPropagation(); openNote(key, e.currentTarget); } }, '?');
  }
  function openNote(key, from) {
    const n = HindsightNotes.get(key), box = $('note');
    $('noteTitle').textContent = n.t;
    $('noteText').textContent = n.x;
    $('noteSyl').textContent = `HSC syllabus (2009): ${n.s[0]}. New syllabus (2025): ${n.s[1]}.`;
    box.hidden = false;
    const r = from.getBoundingClientRect(), w = Math.min(340, window.innerWidth - 20);
    box.style.width = w + 'px';
    box.style.left = Math.max(10, Math.min(window.innerWidth - w - 10, r.left - w / 2)) + 'px';
    const below = r.bottom + 8, h = box.offsetHeight;
    box.style.top = (below + h < window.innerHeight - 10 ? below : Math.max(10, r.top - h - 8)) + 'px';
    Sound.play('paper');
    $('noteClose').focus();
    noteFrom = from;
  }
  let noteFrom = null;
  function closeNote() { if ($('note').hidden) return; $('note').hidden = true; if (noteFrom) noteFrom.focus(); }
  $('noteClose').addEventListener('click', closeNote);
  document.addEventListener('click', e => { if (!$('note').hidden && !$('note').contains(e.target)) closeNote(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeNote(); });

  // ---------- levers ----------
  const DIAL_HELP = {
    cash: s => s.cbIndependent ? 'The Reserve Bank sets this. Overriding it costs you credibility.' : 'You set this yourself. Markets know it.',
    taxRate: () => 'Raising it costs approval.',
    govSpend: () => 'Cutting it costs approval.',
    transfers: () => 'JobSeeker, pensions and family payments. Cuts cost approval.',
    tariff: () => 'Taxes on imports.'
  };
  let billTimer = 0;
  function renderDials() {
    const box = $('dials'); box.textContent = '';
    Object.entries(H.DIALS).forEach(([key, d]) => {
      const cur = key in draft ? draft[key] : g[key];
      const out = el('output', {});
      const label = v => {   // the old setting stays, struck out, until you stamp the change
        out.textContent = '';
        const moved = Math.abs(v - g[key]) > 1e-9;
        if (moved) out.append(el('small', { text: fmtDial(key, g[key]) }));
        out.append(fmtDial(key, v));
        out.classList.toggle('changed', moved);
        input.style.setProperty('--fill', (v - d.min) / (d.max - d.min) * 100 + '%');
      };
      const input = el('input', { type: 'range', min: d.min, max: d.max, step: d.step, value: cur, id: 'dial-' + key, 'aria-describedby': 'why-' + key });
      input.disabled = !!g.gameOver;
      label(cur);
      input.addEventListener('input', () => {
        const v = +input.value;
        if (Math.abs(v - g[key]) < 1e-9) delete draft[key]; else draft[key] = v;
        label(v);
        renderCost(); renderPips(); clearTimeout(billTimer); billTimer = setTimeout(renderReforms, 150);
        Sound.play('tick');
      });
      box.append(el('div', { class: 'dial' },
        el('div', { class: 'dialrow' }, el('label', { for: 'dial-' + key, title: DIAL_HELP[key](g) }, el('span', { text: d.label }), out), noteButton(key)),
        input, key === 'cash' ? el('p', { class: 'why', id: 'why-' + key, text: DIAL_HELP[key](g) }) : el('span', { class: 'sr', id: 'why-' + key, text: DIAL_HELP[key](g) })));
    });
  }
  function fmtDial(key, v) { return key === 'cash' ? pct(v, 2) : key === 'tariff' ? Math.round(v) + '%' : pct(v); }
  // what parliament will let through at your approval (after the moves you've lined up)
  const support = () => g.approval - H.costOf(g, draft);
  function renderPips() {
    const a = support();
    $('pc').textContent = a >= 45 ? 'Big reforms pass' : a >= 38 ? 'Medium reforms only' : a >= 30 ? 'Small reforms only' : 'Nothing gets through';
    $('pc').className = a >= 45 ? '' : 'warn';
  }
  // where the budget lands if you stamp these orders now
  function budgetForecast() {
    const last = g.history[g.history.length - 1], d = k => (k in draft ? draft[k] - g[k] : 0);
    return last.deficit + d('govSpend') + d('transfers') - d('taxRate');
  }
  function renderCost() {
    const cost = H.costOf(g, draft), n = Object.keys(draft).length, note = $('costNote');
    note.textContent = '';
    if (!g.gameOver) {
      const b = budgetForecast();
      const money = g.quarter === 0 && !n ? '' : `${n ? 'Budget after these changes' : 'Budget now'}: ${pct(Math.abs(b))} of GDP in ${b > 0 ? 'deficit' : 'surplus'}.`;
      const mood = !n ? 'Move any lever you like.' : cost ? `About ${cost} point${cost > 1 ? 's' : ''} off your approval.` : 'Nobody will march over this.';
      if (money) note.append(el('b', { class: b > 6 ? 'bad' : '', text: money }), ' ');
      note.append(mood);
    }
    $('btnNext').disabled = $('btnYear').disabled = !!g.pending || !!g.gameOver;
  }

  // what a bill does to your targets, read straight from its effects
  function billEffects(r) {
    const sum = {}; (r.mods || []).forEach(m => { if (m.per) sum[m.key] = (sum[m.key] || 0) + m.per * m.quarters; });
    const out = [], say = (v, d = 1) => (v > 0 ? '+' : '−') + Math.abs(v).toFixed(d);
    if (Math.abs(sum.nairu) >= 0.05) out.push([`NAIRU ${say(sum.nairu)}`, sum.nairu < 0]);
    if (Math.abs(sum.productivity) >= 0.05) out.push([`Trend growth ${say(sum.productivity)}`, sum.productivity > 0]);
    const lim = { 'sovereign-fund': 10, gst: 5, politicise: -15, cbi: 15 }[r.id];
    if (lim) out.push([`Debt limit ${lim > 0 ? '+' : '−'}${Math.abs(lim)}`, lim > 0]);
    if (Math.abs(sum.inequality) >= 0.5) out.push([`Gini ${say(sum.inequality / 100, 2)}`, sum.inequality < 0]);
    if (sum.carbonIntensity) out.push(['Emissions fall', true]);
    if (Math.abs(sum.housePriceDrift) >= 0.3) out.push([sum.housePriceDrift < 0 ? 'Homes cheaper' : 'Homes dearer', sum.housePriceDrift < 0]);
    return out;
  }
  const PLUMBING = ['float', 'peg', 'cbi', 'politicise'];   // rarely what you want first
  function renderReforms() {
    const box = $('reforms'), keep = box.scrollTop; box.textContent = '';
    const avail = H.availableReforms(g), have = support();
    const passable = avail.filter(r => H.needs(r) <= have).length;
    $('billsNote').textContent = `${passable} of ${avail.length} would pass today`;
    H.REFORMS.filter(r => avail.includes(r)).sort((a, b) => (H.needs(a) > have) - (H.needs(b) > have) || PLUMBING.includes(a.id) - PLUMBING.includes(b.id)).forEach(r => {
      const need = H.needs(r), short = have < need;
      const chips = el('p', { class: 'chips' }, ...billEffects(r).map(([t, good]) => el('span', { class: good ? 'good' : 'bad', text: t })));
      const b = el('button', { onclick: () => { H.enact(g, r.id); Sound.play('small'); save(); render(); },
        title: short ? `Needs ${need}% approval to get through parliament` : `Costs about ${Math.round(r.cost * 1.5)} points of approval` },
        short ? `Needs ${need}%` : 'Pass it');
      b.disabled = short || !!g.gameOver || !!g.pending;
      box.append(el('li', { class: short ? 'short' : '' }, el('b', {}, r.name, noteButton(r.id)), el('p', { text: r.blurb }), chips, b));
    });
    // passed bills go to the bottom of the pile
    H.REFORMS.filter(r => g.flags['done_' + r.id]).forEach(r => box.append(el('li', { class: 'law' },
      el('b', { text: r.name }), el('span', { class: 'done', text: 'Law ' + g.flags['done_' + r.id] }))));
    box.scrollTop = keep;
  }

  // ---------- turns ----------
  function advance(quarters) {
    for (const k in draft) H.setDial(g, k, draft[k]);
    draft = {};
    lastApproval = g.approval;
    const wins = g.termsWon || 0, wasBoom = moodOf(g).gap > 1.5;
    for (let i = 0; i < quarters && !g.gameOver; i++) { H.step(g); if (g.pending) break; }
    stamp();
    Sound.play('stamp');
    save();
    render();
    // the street celebrates with you
    if (g.gameOver) Sound.play(g.gameOver.title === 'Made it' ? 'good' : 'bad');
    else if ((g.termsWon || 0) > wins) { Street.celebrate('fireworks'); Sound.play('cheer'); Sound.play('pops'); }
    else if (!wasBoom && g.gap > 1.5 && g.approval > 55) { Street.celebrate('confetti'); Sound.play('cheer'); }
  }
  function stamp() {
    const s = $('stampfx'); s.classList.remove('go'); void s.offsetWidth; s.classList.add('go');
  }
  // what the street needs to know
  function moodOf(s) {
    const h = s.history, last = h[h.length - 1];
    const w = h.slice(-4);
    return { gap: s.gap, unemployment: s.unemployment, approval: s.approval, realWageGrowth: s.realWageGrowth || 0,
      inflation: last.inflationYoY, unrest: s.unrest, housing: Math.max(0, last.homes / 100 - 1.1),
      emissions: s.emissions, growth: w.reduce((a, x) => a + x.gdpGrowth, 0) / w.length };
  }
  $('btnNext').addEventListener('click', () => advance(1));
  $('btnYear').addEventListener('click', () => advance(4));

  // ---------- the end ----------
  function showEnding() {
    if (g._endShown) return;
    g._endShown = true;
    const o = g.gameOver, h = g.history.slice(1);
    const st = STARTS.find(x => x.id === g.startId);
    $('ending').hidden = false;
    $('endDate').textContent = `${g.name} · ${qName(g.year, g.q)} · price one dollar`;
    $('endTitle').textContent = headline(o);
    const years = (g.history[g.history.length - 1].t - g.history[0].t);
    $('endText').textContent = `${o.text} You ran ${g.name} for ${years.toFixed(years % 1 ? 1 : 0)} years.`;
    const avg = k => h.reduce((a, x) => a + x[k], 0) / Math.max(1, h.length);
    const stats = [
      ['HDI', `${g.history[0].hdi.toFixed(3)} to ${g.history[g.history.length - 1].hdi.toFixed(3)}`],
      ['Targets met, on average', `${avg('hits').toFixed(1)} of ${CHARTS.length}`],
      ['Average unemployment', pct(avg('unemployment'))],
      ['Average inflation', pct(avg('inflationYoY'))],
      ['Debt at the end', Math.round(g.debt) + '% of GDP'],
      ['Real wages', (g.realWage >= 100 ? '+' : '') + Math.round(g.realWage - 100) + '%']
    ];
    const box = $('endStats'); box.textContent = '';
    stats.forEach(([k, v]) => box.append(el('div', {}, el('span', { text: k }), el('b', { text: v }))));
    const hist = $('endHistory'); hist.textContent = '';
    if (st && st.ghost) {
      const n = Math.min(st.ghost.unemployment.length, h.length);
      if (n >= 4) {
        const mine = h.slice(0, n);
        const real = k => st.ghost[k].slice(0, n);
        const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
        const rows = [
          ['Average unemployment', pct(mean(mine.map(x => x.unemployment))), pct(mean(real('unemployment')))],
          ['Peak unemployment', pct(Math.max(...mine.map(x => x.unemployment))), pct(Math.max(...real('unemployment')))],
          ['Peak inflation', pct(Math.max(...mine.map(x => x.inflationYoY))), pct(Math.max(...real('inflation')))],
          ['Highest cash rate', pct(Math.max(...mine.map(x => x.cash)), 2), pct(Math.max(...real('cash')), 2)]
        ];
        const tb = el('tbody');
        rows.forEach(r => tb.append(el('tr', {}, ...r.map(c => el('td', { text: c })))));
        hist.append(el('h3', { class: 'vsh', text: `You vs history, ${qName(mine[0].year, mine[0].q)} to ${qName(mine[n - 1].year, mine[n - 1].q)}` }),
          el('table', { class: 'vs' }, el('thead', {}, el('tr', {}, el('th', { text: '' }), el('th', { text: 'You' }), el('th', { text: 'Real life' }))), tb));
      }
    }
  }
  function headline(o) {
    if (o.title === 'Made it') return o.score >= 60 ? 'Treasurer bows out a hero' : o.score >= 50 ? 'Treasurer makes it to the finish line' : 'Treasurer limps over the line';
    if (o.title === 'Lost the election') return 'Voters throw out the Treasurer';
    if (o.title === 'Default') return 'Nation defaults on its debts';
    if (o.title === 'Hyperinflation') return 'Prices spiral, government falls';
    if (o.title === 'Uprising') return 'Mass protests topple government';
    return o.title;
  }
  $('btnAgain').addEventListener('click', () => { clearSave(g.startId); showStart(); });
  $('btnLook').addEventListener('click', () => { $('ending').hidden = true; });
  $('btnShare').addEventListener('click', async () => {
    const o = g.gameOver;
    const text = `Hindsight: I ran ${g.name} from ${Math.round(g.history[0].t)} and ended with "${o.title}". HDI ${g.history[g.history.length - 1].hdi.toFixed(3)}, unemployment ${pct(g.unemployment)}, debt ${Math.round(g.debt)}% of GDP. ${location.href.split('#')[0]}`;
    try { await navigator.clipboard.writeText(text); $('shareNote').textContent = 'Copied. Paste it anywhere.'; }
    catch (e) { $('shareNote').textContent = text; }
  });

  // ---------- the walkthrough: Harriet shows you around ----------
  const TOUR_KEY = 'hindsight-tour-done';
  function tourDone() { try { return localStorage.getItem(TOUR_KEY) === '1'; } catch (e) { return false; } }
  function tourLines() {
    const st = STARTS.find(x => x.id === g.startId);
    const ghost = st && st.ghost;
    return [
      [null, "Congratulations, Treasurer. I'm Harriet Vance, head of the department. I've seen four Treasurers come and go from this office, so let me show you around before the cameras arrive."],
      [null, "Here's where things stand. " + (st ? st.brief : '')],
      ['window', "That window is the most honest report you'll get. When the economy is strong the street fills up with shoppers and people dancing. When it's weak, shops board up, the line outside the jobs office grows and people sleep rough by campfires."],
      ['dials', "This is your real job. Tax, spending, welfare and tariffs are yours to move. The Reserve Bank sets the cash rate. You can override it, but markets will stop believing your promises on inflation."],
      ['ledger', "These are the eleven numbers you'll be judged on. The yellow zone is the target, and the black line is you. Fixing one usually knocks another out. Press the little ? for the syllabus note." + (ghost ? " The dashed red pencil is what really happened." : '')],
      ['reformcol', "Bills are the big moves, and they can shift the targets themselves. Labour reform lowers the unemployment rate you can live with; competition lifts trend growth. They take years to pay off, so don't leave them too late."],
      ['tagCapital', "You can pull any lever whenever you like, but tax rises and cuts cost approval. Big reforms need enough support to get through parliament, so this shows what you can pass right now. You can be unpopular and still run a good economy. That trade-off is yours."],
      ['papers', "Your briefing lands here every quarter. Treasury, the unions and business will each tell you what to do. They will rarely agree."],
      ['btnNext', "When you're happy, stamp it. Each stamp moves time on by three months. Telegrams arrive when something happens, and you'll need to answer them before you carry on."],
      ['tagElection', "One last thing. There's an election every three years, and if you lose one you're out. Good luck, Treasurer."]
    ];
  }
  let tourI = 0, typing = 0, lines = [], dim = null;
  function startTour() {
    lines = tourLines(); tourI = 0;
    $('tour').hidden = false;
    if (!dim) { dim = el('div', { class: 'tourdim' }); }
    document.body.append(dim);
    drawPortrait();
    showLine();
    $('tourNext').focus();
  }
  function clearSpot() { document.querySelectorAll('.spot').forEach(n => n.classList.remove('spot')); }
  function showLine() {
    clearSpot();
    const [target, text] = lines[tourI];
    const t = target && $(target);
    if (t) { t.classList.add('spot'); t.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
    // keep the box out of the way of what it points at
    const box = document.querySelector('.tourbox');
    box.classList.toggle('top', !!t && t.getBoundingClientRect().bottom > window.innerHeight - 220 && t.getBoundingClientRect().top > 260);
    box.classList.toggle('left', !!t && t.getBoundingClientRect().left > window.innerWidth * 0.6 && window.innerWidth > 1180);
    $('tourStep').textContent = `${tourI + 1} of ${lines.length}`;
    $('tourNext').textContent = tourI === lines.length - 1 ? 'Get to work' : 'Next';
    const out = $('tourLine');
    clearInterval(typing);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { out.textContent = text; return; }
    let n = 0; out.textContent = '';
    typing = setInterval(() => {
      n += 2; out.textContent = text.slice(0, n);
      if (n % 6 === 0) Sound.play('key');
      if (n >= text.length) { clearInterval(typing); Sound.play('ding'); }
    }, 16);
  }
  function endTour() {
    clearInterval(typing); clearSpot(); $('tour').hidden = true; if (dim) dim.remove();
    try { localStorage.setItem(TOUR_KEY, '1'); } catch (e) {}
    $('btnNext').focus();
  }
  $('tourNext').addEventListener('click', () => {
    const text = lines[tourI][1];
    if ($('tourLine').textContent.length < text.length) { clearInterval(typing); $('tourLine').textContent = text; return; }
    if (++tourI >= lines.length) endTour(); else showLine();
  });
  $('tourSkip').addEventListener('click', endTour);
  $('btnTour').addEventListener('click', startTour);
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('tour').hidden) endTour(); });

  // things on the desk, drawn in code like everything else out the window
  function drawDesk() {
    const on = (id, fn) => { const c = $(id).getContext('2d'); fn((col, x, y, w = 1, h = 1) => { c.fillStyle = col; c.fillRect(x, y, w, h); }); };
    on('spPhone', P => { // the red phone, which never rings with good news
      P('#6e1f16', 5, 12, 24, 12); P('#b23a2a', 6, 11, 22, 11); P('#c9523f', 7, 11, 20, 2); P('#8e2c20', 3, 22, 28, 3); P('#b23a2a', 4, 21, 26, 2);
      P('#6e1f16', 2, 3, 30, 5); P('#c9523f', 3, 2, 28, 4); P('#e07a62', 5, 2, 24, 1); P('#b23a2a', 1, 4, 8, 7); P('#b23a2a', 25, 4, 8, 7); P('#8e2c20', 1, 9, 8, 2); P('#8e2c20', 25, 9, 8, 2);
      P('#8e2c20', 11, 7, 2, 4); P('#8e2c20', 21, 7, 2, 4);
      P('#ebe2c8', 12, 12, 10, 8); P('#d6c8a3', 12, 19, 10, 1); P('#231f1c', 15, 14, 4, 4); P('#ebe2c8', 16, 15, 2, 2);
      [[13, 13], [17, 13], [20, 14], [20, 17], [17, 18], [13, 17]].forEach(([x, y]) => P('#4b443c', x, y));
    });
    on('spMug', P => { // cold coffee
      P('#cfd6d2', 2, 6, 12, 15); P('#eef1ea', 3, 6, 4, 15); P('#9fa9a6', 12, 7, 2, 14); P('#3a2418', 3, 5, 10, 3); P('#5a3a26', 4, 5, 6, 1); P('#eef1ea', 2, 4, 12, 1); P('#cfd6d2', 2, 5, 1, 3); P('#cfd6d2', 13, 5, 1, 3);
      P('#cfd6d2', 14, 9, 4, 2); P('#9fa9a6', 16, 11, 2, 5); P('#cfd6d2', 14, 15, 3, 2); P('#34507a', 2, 12, 12, 2);
    });
    on('spStamp', P => { // rubber stamp and its ink pad
      P('#1a1310', 12, 13, 18, 8); P('#3a2a1d', 12, 12, 18, 7); P('#8e2c20', 14, 13, 14, 4); P('#b23a2a', 15, 13, 9, 1);
      P('#7a4a2a', 3, 1, 6, 5); P('#a86a3e', 3, 1, 3, 4); P('#5a3620', 5, 6, 2, 6); P('#a86a3e', 4, 6, 1, 6); P('#5a3620', 0, 12, 12, 5); P('#7a4a2a', 0, 12, 11, 3); P('#b23a2a', 0, 17, 12, 2);
    });
  }
  drawDesk();
  // pick a paper up to read it; click anywhere else to put it down
  document.querySelectorAll('#pile .doc').forEach(d => d.addEventListener('click', () => {
    const was = d.classList.contains('held');
    document.querySelectorAll('#pile .held').forEach(n => n.classList.remove('held'));
    if (!was) { d.classList.add('held'); Sound.play('paper'); }
  }));

  // Harriet, 32 x 32, drawn in code
  function drawPortrait() {
    const c = $('portrait').getContext('2d');
    const P = (col, x, y, w = 1, h = 1) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
    P('#7d8c99', 0, 0, 32, 32); P('#6f7e8b', 0, 22, 32, 10);
    // cardigan and blouse
    P('#2f3d55', 6, 23, 20, 9); P('#3b4c69', 7, 23, 6, 9); P('#e9e0c9', 13, 23, 6, 9);
    P('#f3eee0', 13, 24, 1, 1); P('#f3eee0', 15, 25, 1, 1); P('#f3eee0', 17, 24, 1, 1); // pearls
    // neck and face
    P('#d9a882', 14, 20, 4, 3); P('#e8bd96', 10, 9, 12, 12); P('#d9a882', 10, 18, 12, 3); P('#d9a882', 20, 10, 2, 10);
    // hair: grey, swept up into a bun
    P('#b9b6ae', 9, 6, 14, 4); P('#b9b6ae', 9, 9, 2, 7); P('#b9b6ae', 21, 9, 2, 6); P('#d4d1c9', 13, 2, 6, 5); P('#a19e96', 11, 7, 10, 1);
    // glasses
    P('#231f1c', 11, 13, 4, 1); P('#231f1c', 17, 13, 4, 1); P('#231f1c', 11, 13, 1, 3); P('#231f1c', 14, 13, 1, 3); P('#231f1c', 17, 13, 1, 3); P('#231f1c', 20, 13, 1, 3);
    P('#231f1c', 11, 15, 4, 1); P('#231f1c', 17, 15, 4, 1); P('#231f1c', 15, 13, 2, 1);
    P('#3a2a1d', 12, 14, 2, 1); P('#3a2a1d', 18, 14, 2, 1);
    // mouth: a thin, knowing smile
    P('#a8624f', 14, 18, 4, 1); P('#a8624f', 18, 17, 1, 1);
  }

  Street.mount($('street'));

  // ---------- sound switch and keys ----------
  function soundLabel() { document.querySelectorAll('.soundbtn').forEach(b => { b.textContent = Sound.on ? 'Sound on' : 'Sound off'; b.setAttribute('aria-pressed', String(Sound.on)); }); }
  document.querySelectorAll('.soundbtn').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); Sound.toggle(); soundLabel(); }));
  soundLabel();
  // browsers only allow sound after a click or key press
  ['pointerdown', 'keydown'].forEach(t => document.addEventListener(t, () => Sound.wake(), { passive: true }));
  document.addEventListener('keydown', e => {
    if ($('game').hidden || e.target.closest('input, textarea') || e.metaKey || e.ctrlKey || e.altKey || !$('tour').hidden) return;
    if (g && g.pending && /^[1-4]$/.test(e.key)) { const b = document.querySelectorAll('#eventChoices button')[+e.key - 1]; if (b) b.click(); }
    else if ((e.key === 'n' || e.key === 'N') && !$('btnNext').disabled) $('btnNext').click();
    else if ((e.key === 'y' || e.key === 'Y') && !$('btnYear').disabled) $('btnYear').click();
  });

  showStart();
})();
