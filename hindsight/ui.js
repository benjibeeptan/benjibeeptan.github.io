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
        el('h2', { text: st.title }), el('p', { class: 'tag', text: st.tagline }), el('span', { class: 'play', text: 'Play' }))));
    });
    const saved = loadSave();
    $('continue').hidden = !saved || saved.gameOver;
    if (saved && !saved.gameOver) {
      const st = STARTS.find(x => x.id === saved.startId);
      $('continueInfo').textContent = `${st ? st.title : saved.name}, up to ${qName(saved.year, saved.q)}`;
    }
  }
  $('btnContinue').addEventListener('click', () => { g = loadSave(); if (g) openGame(); });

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
    render();
    window.scrollTo(0, 0);
  }
  $('btnHome').addEventListener('click', showStart);

  // ---------- saves ----------
  function save() { try { localStorage.setItem(SAVE_KEY, H.save(g)); } catch (e) { /* private mode */ } }
  function loadSave() { try { const j = localStorage.getItem(SAVE_KEY); return j ? H.load(j) : null; } catch (e) { return null; } }

  // ---------- render ----------
  function render() {
    const last = g.history[g.history.length - 1];
    const st = STARTS.find(x => x.id === g.startId);
    $('country').textContent = g.name;
    $('date').textContent = g.gameOver ? 'The end' : qName(g.year, g.q);
    const a = $('approval');
    a.textContent = Math.round(g.approval) + '%';
    a.className = lastApproval == null ? '' : g.approval > lastApproval + 0.5 ? 'up' : g.approval < lastApproval - 0.5 ? 'down' : '';
    const pcLeft = Math.floor(g.politicalCapital - H.costOf(g, draft));
    $('pc').textContent = '●'.repeat(Math.max(0, pcLeft)) + '○'.repeat(Math.max(0, 10 - Math.max(0, pcLeft)));
    $('pc').setAttribute('aria-label', Math.max(0, pcLeft) + ' of 10');
    if (g.regime === 'democracy') { $('electionLabel').textContent = 'Next election'; $('election').textContent = 'Q2 ' + g.nextElection; }
    else { $('electionLabel').textContent = 'Regime'; $('election').textContent = 'One party'; }
    $('score').textContent = Math.round(last.score);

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
    if (ev && wasHidden && window.innerWidth <= 1080) $('event').scrollIntoView({ behavior: 'smooth', block: 'start' });
    if (ev) {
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
    if (g.quarter === 0) return 'Nothing has happened yet. Read the briefing, set your levers and press Next quarter.';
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
    const homesVsWages = last.housePrice / last.realWage;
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
  const CHARTS = [
    { key: 'unemployment', title: 'Unemployment', ghost: 'unemployment', hint: 'share of workers without a job', fmt: v => pct(v) },
    { key: 'inflationYoY', title: 'Inflation', ghost: 'inflation', band: [2, 3], hint: 'prices vs a year ago; target 2 to 3%', fmt: v => pct(v) },
    { key: 'cash', title: 'Cash rate', ghost: 'cash', hint: 'the central bank\'s interest rate', fmt: v => pct(v, 2) },
    { key: 'growth4', title: 'Economic growth', zero: true, hint: 'over the past year', fmt: v => pct(v) },
    { key: 'debt', title: 'Government debt', hint: 'share of GDP', fmt: v => Math.round(v) + '%' },
    { key: 'housePrice', key2: 'realWage', title: 'Homes vs wages', hint: 'house prices vs pay after inflation; start = 100', fmt: v => Math.round(v), two: true },
    { key: 'gini', title: 'Inequality', hint: 'Gini coefficient: 0 is equal, 1 is one person has it all', fmt: v => v.toFixed(3) },
    { key: 'emissionsMt', title: 'Emissions', target: 353, hint: 'million tonnes CO2e a year; dashed line is the 2030 target', fmt: v => Math.round(v) + ' Mt' }
  ];

  function series(key) {
    const h = g.history;
    if (key === 'growth4') return h.map((x, i) => {
      const w = h.slice(Math.max(1, i - 3), i + 1); if (!w.length) return { t: x.t, v: 0 };
      return { t: x.t, v: w.reduce((a, b) => a + b.gdpGrowth, 0) / w.length };
    });
    if (key === 'gini') return h.map(x => ({ t: x.t, v: x.inequality / 100 }));
    if (key === 'emissionsMt') return h.map(x => ({ t: x.t, v: x.emissions / 100 * (g.emissionsMt || 500) }));
    return h.map(x => ({ t: x.t, v: x[key] }));
  }
  function ghostSeries(st, key) {
    if (!st || !st.ghost || !st.ghost[key]) return null;
    return st.ghost[key].map((v, i) => ({ t: st.ghost.from + i / 4, v }));
  }

  function renderCharts(st) {
    const box = $('charts'); box.textContent = '';
    const t0 = g.history[0].t;
    const tNow = g.history[g.history.length - 1].t;
    const t1 = Math.max(t0 + 4, tNow + 0.5);
    CHARTS.forEach(c => {
      const a = series(c.key), b = c.two ? series(c.key2) : null;
      const gh = ghostSeries(st, c.ghost);
      const ghVis = gh ? gh.filter(p => p.t >= t0 && p.t <= tNow + 1e-6) : [];   // no peeking at the future
      const vals = a.map(p => p.v).concat(b ? b.map(p => p.v) : [], ghVis.map(p => p.v), c.band || [], c.zero ? [0] : [], c.target ? [c.target] : []);
      let lo = Math.min(...vals), hi = Math.max(...vals);
      const minSpan = c.key === 'gini' ? 0.04 : 2;
      if (hi - lo < minSpan) { const m = (hi + lo) / 2; lo = m - minSpan / 2; hi = m + minSpan / 2; }
      const pad = (hi - lo) * 0.12; lo -= pad; hi += pad;
      if (c.key !== 'growth4' && c.key !== 'inflationYoY' && lo < 0 && Math.min(...a.map(p => p.v)) >= 0) lo = 0;
      const X = t => ((t - t0) / (t1 - t0)) * 100, Y = v => 60 - ((v - lo) / (hi - lo)) * 60;
      const path = pts => pts.map((p, i) => (i ? 'L' : 'M') + X(p.t).toFixed(2) + ' ' + Y(p.v).toFixed(2)).join(' ');
      const ns = 'http://www.w3.org/2000/svg';
      const svg = document.createElementNS(ns, 'svg');
      svg.setAttribute('viewBox', '0 0 100 60'); svg.setAttribute('preserveAspectRatio', 'none');
      svg.setAttribute('role', 'img');
      const add = (tag, at) => { const n = document.createElementNS(ns, tag); for (const k in at) n.setAttribute(k, at[k]); svg.append(n); return n; };
      if (c.band) add('rect', { class: 'band', x: 0, width: 100, y: Y(c.band[1]), height: Y(c.band[0]) - Y(c.band[1]) });
      if (lo < 0 && hi > 0) add('line', { class: 'zero', x1: 0, x2: 100, y1: Y(0), y2: Y(0) });
      if (c.target) add('line', { class: 'ghost', x1: 0, x2: 100, y1: Y(c.target), y2: Y(c.target) });
      if (ghVis.length > 1) add('path', { class: 'ghost', d: path(ghVis) });
      if (b) add('path', { class: 'line2', d: path(b) });
      add('path', { class: 'line', d: path(a) });
      const now = a[a.length - 1].v;
      svg.setAttribute('aria-label', `${c.title}: ${c.fmt(now)} now`);
      const valEl = el('span', { class: 'val', text: c.fmt(now) });
      if (b) valEl.append(el('small', { text: ' / ' + c.fmt(b[b.length - 1].v) }));
      box.append(el('div', { class: 'chart' },
        el('header', {}, el('h3', { text: c.title }), valEl),
        el('p', { class: 'hint', text: c.hint }), svg));
    });
    const lg = $('legend'); lg.textContent = '';
    lg.append(el('i'), 'you', el('i', { class: 'm' }), 'wages (homes chart)');
    if (st && st.ghost) lg.append(el('i', { class: 'g' }), 'what really happened');
    lg.append(`  ·  ${Math.round(g.history[0].t)} to ${g.endYear}`);
  }

  // ---------- levers ----------
  const DIAL_HELP = {
    cash: s => s.cbIndependent ? 'The independent Reserve Bank sets this. Overriding it costs capital and trust.' : 'You set this yourself. Markets know it.',
    taxRate: () => 'Raising it costs political capital.',
    govSpend: () => 'Cutting it costs political capital.',
    transfers: () => 'JobSeeker, pensions and family payments. Cuts cost capital.',
    tariff: () => 'Taxes on imports.'
  };
  function renderDials() {
    const box = $('dials'); box.textContent = '';
    Object.entries(H.DIALS).forEach(([key, d]) => {
      const cur = key in draft ? draft[key] : g[key];
      const out = el('output', { text: fmtDial(key, cur) });
      if (key in draft && draft[key] !== g[key]) out.classList.add('changed');
      const input = el('input', { type: 'range', min: d.min, max: d.max, step: d.step, value: cur, id: 'dial-' + key, 'aria-describedby': 'why-' + key });
      input.disabled = !!g.gameOver;
      input.addEventListener('input', () => {
        const v = +input.value;
        if (Math.abs(v - g[key]) < 1e-9) delete draft[key]; else draft[key] = v;
        out.textContent = fmtDial(key, v);
        out.classList.toggle('changed', key in draft);
        renderCost(); renderPips();
      });
      box.append(el('div', { class: 'dial' },
        el('label', { for: 'dial-' + key, title: DIAL_HELP[key](g) }, el('span', { text: d.label }), out),
        input, key === 'cash' ? el('p', { class: 'why', id: 'why-' + key, text: DIAL_HELP[key](g) }) : el('span', { class: 'sr', id: 'why-' + key, text: DIAL_HELP[key](g) })));
    });
  }
  function fmtDial(key, v) { return key === 'cash' ? pct(v, 2) : key === 'tariff' ? Math.round(v) + '%' : pct(v); }
  function renderPips() {
    const pcLeft = Math.floor(g.politicalCapital - H.costOf(g, draft));
    $('pc').textContent = '●'.repeat(Math.max(0, pcLeft)) + '○'.repeat(Math.max(0, 10 - Math.max(0, pcLeft)));
  }
  function renderCost() {
    const cost = H.costOf(g, draft);
    const n = Object.keys(draft).length;
    const short = cost > g.politicalCapital;
    $('costNote').textContent = g.gameOver ? '' : short ? `Those moves need ${cost} political capital and you have ${Math.floor(g.politicalCapital)}.` :
      n ? `${n} change${n > 1 ? 's' : ''} ready, costing ${cost} political capital.` : 'Capital refills each quarter, faster when you\'re popular.';
    $('btnNext').disabled = short || !!g.pending || !!g.gameOver;
    $('btnYear').disabled = short || !!g.pending || !!g.gameOver;
  }

  function renderReforms() {
    const box = $('reforms'); box.textContent = '';
    const avail = H.availableReforms(g).map(r => r.id);
    H.REFORMS.forEach(r => {
      const done = g.flags['done_' + r.id];
      if (!done && !avail.includes(r.id)) return;
      const spare = g.politicalCapital - H.costOf(g, draft);
      const li = el('li', {}, el('b', { text: r.name }), el('p', { text: r.blurb }));
      if (done) li.append(el('span', { class: 'done', text: 'Done ' + done }));
      else {
        const b = el('button', { text: `Do it · ${r.cost}●`, onclick: () => { H.enact(g, r.id); save(); render(); } });
        b.disabled = r.cost > spare || !!g.gameOver || !!g.pending;
        li.append(b);
      }
      box.append(li);
    });
  }

  // ---------- turns ----------
  function advance(quarters) {
    for (const k in draft) H.setDial(g, k, draft[k]);
    draft = {};
    lastApproval = g.approval;
    for (let i = 0; i < quarters && !g.gameOver; i++) { H.step(g); if (g.pending) break; }
    save();
    render();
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
    $('endScrib').textContent = o.title === 'Made it' ? 'you made it' : 'game over';
    $('endTitle').textContent = o.title;
    const years = (g.history[g.history.length - 1].t - g.history[0].t);
    $('endText').textContent = `${o.text} You ran ${g.name} for ${years.toFixed(years % 1 ? 1 : 0)} years.`;
    const avg = k => h.reduce((a, x) => a + x[k], 0) / Math.max(1, h.length);
    const best = h.reduce((a, x) => (x.gdpGrowth > a.gdpGrowth ? x : a), h[0] || g.history[0]);
    const stats = [
      ['Living standards', Math.round(o.score) + ' / 100'],
      ['Average unemployment', pct(avg('unemployment'))],
      ['Average inflation', pct(avg('inflationYoY'))],
      ['Debt at the end', Math.round(g.debt) + '% of GDP'],
      ['Real wages', (g.realWage >= 100 ? '+' : '') + Math.round(g.realWage - 100) + '%'],
      ['Best quarter', best ? qName(best.year, best.q) : '-']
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
        hist.append(el('h3', { class: 'subh', text: `You vs history, ${qName(mine[0].year, mine[0].q)} to ${qName(mine[n - 1].year, mine[n - 1].q)}` }),
          el('table', { class: 'vs' }, el('thead', {}, el('tr', {}, el('th', { text: '' }), el('th', { text: 'You' }), el('th', { text: 'Real life' }))), tb));
      }
    }
  }
  $('btnAgain').addEventListener('click', () => { try { localStorage.removeItem(SAVE_KEY); } catch (e) {} showStart(); });
  $('btnLook').addEventListener('click', () => { $('ending').hidden = true; });
  $('btnShare').addEventListener('click', async () => {
    const o = g.gameOver;
    const text = `Hindsight: I ran ${g.name} from ${Math.round(g.history[0].t)} and ended with "${o.title}". Living standards ${Math.round(o.score)}/100, unemployment ${pct(g.unemployment)}, debt ${Math.round(g.debt)}% of GDP. ${location.href.split('#')[0]}`;
    try { await navigator.clipboard.writeText(text); $('shareNote').textContent = 'Copied. Paste it anywhere.'; }
    catch (e) { $('shareNote').textContent = text; }
  });

  showStart();
})();
