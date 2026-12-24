/* Hindsight: the screen. All economics lives in engine.js. */
(function () {
  'use strict';
  const H = window.Hindsight, Face = window.HindsightFace, STARTS = window.HindsightStarts.STARTS;
  const LANDS = window.HindsightLands || {};
  let land = null;      // the words, papers and pictures of the country on screen. Null means Australia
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

  // ---------- the country's own words ----------
  // Most text is shared. While another country is on screen, its dictionary swaps the words that would be wrong there,
  // as they are written, and puts the originals back when you leave.
  const WORDED = ['game', 'creator', 'career'], NAMES = ['title', 'aria-label', 'placeholder'], was = new Map();
  const skip = n => n.nodeType === 3 && n.parentElement && n.parentElement.closest('[data-as-is]');
  function word(n) {
    if (!land || skip(n)) return;
    const t = n.nodeValue, s = t && land.tr(t); if (t && s !== t) { was.set(n, [t, s]); n.nodeValue = s; }
  }
  function wordTree(root) {
    if (root.nodeType === 3) return word(root);
    if (root.nodeType !== 1) return;
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); while (w.nextNode()) word(w.currentNode);
    [root, ...root.querySelectorAll('[title],[aria-label],[placeholder]')].forEach(e => NAMES.forEach(a => { const t = e.getAttribute(a), s = t && land.tr(t); if (t && s !== t) { const o = was.get(e) || {}; o[a] = [t, s]; was.set(e, o); e.setAttribute(a, s); } }));
  }
  const watcher = new MutationObserver(list => { if (land) list.forEach(m => { if (m.type === 'childList') m.addedNodes.forEach(wordTree); else if (m.type === 'attributes') wordTree(m.target); else word(m.target); }); });
  function setLand(id) {
    const next = LANDS[id] || null; if (next === land) return;
    watcher.disconnect();
    was.forEach((o, n) => { if (Array.isArray(o)) { if (n.nodeValue === o[1]) n.nodeValue = o[0]; } else for (const a in o) if (n.getAttribute(a) === o[a][1]) n.setAttribute(a, o[a][0]); }); was.clear();
    land = next; document.body.dataset.land = land ? id : '';
    if (!land) return;
    WORDED.forEach(k => { wordTree($(k)); watcher.observe($(k), { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: NAMES }); });
  }
  const landIdOf = start => (STARTS.find(x => x.id === start) || {}).land || '';
  const inWords = (start, t) => { const L = LANDS[landIdOf(start)]; return L ? L.tr(t) : t; };
  const campName = k => land ? land.camps[k] : { unions: 'Unions', business: 'Business', treasury: 'Treasury' }[k];
  let draft = {};      // dial moves not yet locked in
  let lastApproval = null;

  // ---------- start screen ----------
  function showStart() {
    setLand(''); $('game').hidden = true; $('start').hidden = false;
    document.title = 'Hindsight: run a country\'s economy to 2040';
    const list = $('startList'); list.textContent = '';
    STARTS.forEach(st => {
      list.append(el('li', {}, el('button', { onclick: () => signUp({ start: st.id }) },
        el('h2', { text: st.title }), el('p', { text: st.tagline }))));
    });
    $('startView').append($('street'));
    Street.setMood({ riot: true, gap: -3, unemployment: 7.4, approval: 20, realWageGrowth: -2, inflation: 3.8, unrest: 90, housing: 0.2, emissions: 105, growth: -1 });
    Sound.setMood(-0.5, 0.5, 'home');
    const best = readBest();
    $('best').hidden = !best;
    if (best) $('best').textContent = `Best legacy so far: ${best.legacy}, ${H.rank(best.legacy).title}`;
    const saves = allSaves(), gone = readClosed().filter(c => !c.hidden);
    const box = $('continue'); box.textContent = ''; box.hidden = !saves.length && !gone.length;
    $('pickWord').textContent = box.hidden ? 'Choose your file' : 'Start a new career';
    $('startView').parentNode.classList.toggle('busy', !box.hidden);
    saves.forEach(sv => box.append(fileCard(recordOf(sv.game), 'Continue', () => { g = sv.game; if (g.you) openGame(); else signUp({ game: g }); }, () => clearSave(sv.game))));
    gone.forEach(c => box.append(fileCard(c, 'Look back', () => showCareer(c), () => hideClosed(c.run))));
    if (!box.hidden) $('best').hidden = true;
  }
  // One Treasurer, one card: the face, the name, what they are remembered for, and whether they are still in the job.
  function fileCard(r, word, open, bin) {
    const st = STARTS.find(x => x.id === r.start), who = nameOf(r), pic = el('canvas', { class: 'mug-shot' }); Face.draw(pic, r.you && r.you.look);
    return el('div', { class: 'filecard' + (r.how ? ' closed' : '') },
      el('button', { class: 'fileopen', type: 'button', title: word, 'aria-label': `${word}: ${who}`, onclick: () => { Sound.play('paper'); open(); } }, pic,
        el('span', { class: 'fileinfo' }, el('b', { text: who }), el('span', { text: `${inWords(r.start, H.rank(r.legacy).title)} · ${r.legacy}` }),
          el('small', { text: `${st ? st.title : 'Old file'} · ${r.how ? (HOW[r.how] || 'gone') + ' in' : 'now in'} ${qName(r.year, r.q)}` })),
        el('em', { class: 'filestamp', text: r.how ? 'Closed' : 'Ongoing' })),
      binButton('Delete', `Delete ${who}'s file`, bin));
  }
  // Deleting can't be undone, so the first click only asks.
  function binButton(word, label, run) {
    let sure = false;
    const reset = () => { sure = false; b.textContent = word; b.setAttribute('aria-label', label); b.classList.remove('sure'); };
    const b = el('button', { class: 'bin', type: 'button', 'aria-label': label, onblur: reset, onclick: () => {
      if (sure) { Sound.play('stamp'); run(); showStart(); const next = document.querySelector('#continue button, #startList button'); if (next) next.focus(); return; }
      sure = true; b.textContent = 'For good?'; b.setAttribute('aria-label', label + ' for good? Press again to confirm'); b.classList.add('sure'); b.focus();
    } }, word);
    return b;
  }

  function newGame(id, you) {
    const st = STARTS.find(x => x.id === id);
    g = H.newGame(st); g.run = newRun(); g.you = you;
    g.log.push({ year: g.year, q: g.q, text: st.brief }); save();
    openGame();
  }

  // ---------- your Treasurer ----------
  const nameOf = r => (r.you && r.you.name) || 'A Treasurer with no name';
  const surname = () => { const f = g && g.you && g.you.name, n = f && (land && land.names.includes(f) ? f.split(' ')[0] : f.trim().split(/\s+/).pop()); return n && n.length <= 14 ? n : null; };
  const named = t => surname() ? t.replace(/\b([Tt]he )?Treasurer\b(?!\s+(in the world|of the))/, surname()) : t;      // the papers use your name, once a headline
  const drawYou = () => { Face.draw($('youPic'), g.you && g.you.look); $('youName').textContent = g.you ? g.you.name : 'You'; };
  const SUGGEST = ['Penny Surplus', 'Cash Ledgerwood', 'Wilma Banks', 'Bill Passmore', 'Iris Levy', 'Grant Funding', 'Rhoda Budget', 'Max Bonds', 'Dolly Float', 'Frank Audit', 'Anita Loan', 'Norm Deviation'];
  let form = null;      // { start | game | edit, look, idea }
  function signUp(o) {
    const had = o.game && o.game.you, st = STARTS.find(x => x.id === (o.start || o.game.startId));
    setLand(landIdOf(o.start || o.game.startId));
    const names = land ? land.names : SUGGEST;
    form = { ...o, look: Face.fix(had ? had.look : dressed(Face.random())), idea: names[Math.floor(Math.random() * names.length)] };
    $('cvName').value = had ? had.name : ''; $('cvName').placeholder = form.idea; $('cvFor').textContent = st ? st.title : '';
    $('cvSign').textContent = o.edit ? 'Save changes' : 'Sign and start'; $('creator').hidden = false; $('start').inert = true;
    buildForm(); Sound.play('paper'); $('creator').scrollTop = 0; if (matchMedia('(hover: hover)').matches) $('cvName').focus({ preventScroll: true });
  }
  const dressed = look => { if (land && land.suit) look.suit = Math.max(0, Face.PARTS.suit.names.indexOf(land.suit)); if (land && land.hair && !land.hair.includes(look.hairColour)) look.hairColour = land.hair[Math.floor(Math.random() * land.hair.length)]; return look; };
  function buildForm() {
    const box = $('cvParts'); box.textContent = '';
    for (const k in Face.PARTS) {
      const part = Face.PARTS[k], n = Face.count(k), row = el('div', { class: 'cvrow', role: 'group', 'aria-label': part.label }, el('span', { class: 'cvlabel', text: part.label }));
      if (part.names) {
        const say = el('b', { 'aria-live': 'polite', text: part.names[form.look[k]] }), go = d => { form.look[k] = (form.look[k] + d + n) % n; say.textContent = part.names[form.look[k]]; Sound.play('key'); drawForm(); };
        row.append(el('span', { class: 'cvstep' }, el('button', { type: 'button', 'aria-label': `Previous ${part.label.toLowerCase()}`, onclick: () => go(-1) }, '◀'), say, el('button', { type: 'button', 'aria-label': `Next ${part.label.toLowerCase()}`, onclick: () => go(1) }, '▶')));
      } else {
        const set = el('span', { class: 'cvswatches' });
        part.colours.forEach((c, i) => set.append(el('button', { type: 'button', style: `--c:${c}`, 'aria-label': `${part.label} ${i + 1} of ${n}`, 'aria-pressed': String(form.look[k] === i), onclick: e => {
          form.look[k] = i; set.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === e.currentTarget))); Sound.play('key'); drawForm(); } })));
        row.append(set);
      }
      box.append(row);
    }
    drawForm();
  }
  function drawForm() { Face.draw($('cvPic'), form.look); $('cvEcho').textContent = $('cvName').value.trim() || form.idea; }
  function closeForm() { if ($('game').hidden) setLand(''); $('creator').hidden = true; $('start').inert = false; form = null; }
  $('cvName').addEventListener('input', drawForm);
  $('cvRandom').addEventListener('click', () => { form.look = dressed(Face.random()); Sound.play('small'); buildForm(); });
  $('cvBack').addEventListener('click', closeForm);
  $('creator').addEventListener('submit', e => {
    e.preventDefault(); if (!form) return;
    const f = form, you = { name: $('cvName').value.trim().replace(/\s+/g, ' ').slice(0, 28) || f.idea, look: f.look };
    closeForm(); Sound.play('stamp');
    if (f.edit) { g.you = you; save(); drawYou(); showCareer(recordOf(g)); } else if (f.game) { g = f.game; g.you = you; save(); openGame(); } else newGame(f.start, you);
  });

  // everything worth remembering about a career, small enough to keep after the file closes
  function recordOf(s) {
    const h = s.history, a = h[0], z = h[h.length - 1];
    return { run: s.run, start: s.startId, how: s.gameOver ? s.gameOver.title : null, year: s.year, q: s.q, legacy: Math.round(s.legacy), you: s.you || null, country: s.name, years: Math.round((z.t - a.t) * 4) / 4, from: a.year + (a.q === 4 ? 1 : 0),
      won: s.log.filter(l => /Re-elected|front row/.test(l.text)).length, lost: s.govsLost || 0, riots: s.riots || 0, bills: Object.keys(s.flags).filter(k => k.startsWith('done_')).length, awards: Object.keys(s.awards || {}).length, purse: s.purse,
      rank0: H.rankOf(s, a), rank1: H.rankOf(s, z), best: (s.reviews || []).reduce((m, r) => !m || r.months > m.months ? { grade: r.grade, year: r.year, months: r.months } : m, null), pay: Math.round((s.realWage / (s.startRealWage || 100) - 1) * 100), jobs: z.unemployment };
  }
  function showCareer(r) {
    setLand(landIdOf(r.start));
    const k = H.rank(r.legacy), box = $('crStats'); box.textContent = '';
    Face.draw($('crPic'), r.you && r.you.look); $('crName').textContent = nameOf(r);
    $('crRole').textContent = `Treasurer of ${r.country || 'Australia'}${r.from ? ', ' + r.from + (r.how ? ' to ' + r.year : ' to now') : ''}`;
    $('crStamp').textContent = r.how ? 'Closed' : 'Ongoing'; $('crStamp').classList.toggle('closed', !!r.how);
    $('crRank').textContent = k.title; $('crNext').textContent = r.how ? `Final legacy ${r.legacy}. ${(HOW[r.how] || 'Gone')[0].toUpperCase()}${(HOW[r.how] || 'gone').slice(1)}.` : `Legacy ${r.legacy}.${k.next ? ` ${k.next.at - r.legacy} more to become "${k.next.title}".` : ''}`;
    const add = (n, t) => n == null || Number.isNaN(n) ? null : box.append(el('div', {}, el('b', { text: String(n) }), el('span', { text: t })));
    if (r.years != null) {
      add(r.years, r.years === 1 ? 'year in the job' : 'years in the job'); add(r.bills, r.bills === 1 ? 'bill passed' : 'bills passed'); add(r.riots, r.riots === 1 ? 'riot survived' : 'riots survived');
      add(r.won, r.won === 1 ? 'election won' : 'elections won'); add(r.lost, r.lost === 1 ? 'government outlasted' : 'governments outlasted'); add(r.awards, r.awards === 1 ? 'record broken' : 'records broken');
      add(place(r.rank1), `in the world, from ${place(r.rank0)}`); add((r.pay > 0 ? '+' : r.pay < 0 ? '−' : '') + Math.abs(r.pay) + '%', 'on real wages'); if (r.best) add(r.best.grade, `best report card, ${r.best.year}`);
    }
    $('crEdit').hidden = !!r.how || !g || g.run !== r.run || $('game').hidden;
    $('career').hidden = false; $('crClose').focus({ preventScroll: true }); Sound.play('paper');
  }
  $('youBtn').addEventListener('click', () => showCareer(recordOf(g)));
  const closeCareer = () => { $('career').hidden = true; if ($('game').hidden) setLand(''); };
  $('crClose').addEventListener('click', closeCareer);
  $('career').addEventListener('click', e => { if (e.target === $('career')) closeCareer(); });
  $('crEdit').addEventListener('click', () => { $('career').hidden = true; signUp({ game: g, edit: true }); });
  document.addEventListener('keydown', e => { if (e.key !== 'Escape') return; if (!$('creator').hidden) closeForm(); else if (!$('career').hidden) closeCareer(); });

  function openGame() {
    setLand(g.land);
    draft = {}; glassBroken = false; lastApproval = null; campsWas = {}; closeGuide();
    $('start').hidden = true; $('game').hidden = false; $('ending').hidden = true; $('review').hidden = true; $('slips').textContent = '';
    Object.keys(shownVal).forEach(k => delete shownVal[k]);
    document.title = 'Hindsight: ' + g.name;
    $('pane').append($('street')); drawYou(); $('feed').textContent = '';
    render();
    window.scrollTo(0, 0);
    if (!tourDone() && g.quarter === 0) startTour();
  }
  $('btnHome').addEventListener('click', showStart);

  // ---------- saves ----------
  // One save per Treasurer. (Before v15 it was one per starting file; those still load and move across.)
  // A save is { v, at, game }; the old v1 key held the bare game. The last good save is kept as .bak.
  const SAVE_VERSION = 2;
  const keyFor = id => 'hindsight-save-' + id;
  const newRun = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  function migrate(data) {
    if (data && !('v' in data) && Array.isArray(data.history)) data = { v: 1, at: 0, game: data };
    if (!data || typeof data.v !== 'number') throw new Error('it is not a Hindsight save');
    if (data.v > SAVE_VERSION) throw new Error('it is from a newer version of Hindsight');
    const s = data.game;
    if (!s || !Array.isArray(s.history) || !s.history.length || !s.startId || typeof s.year !== 'number') throw new Error('the save is missing its history');
    if (!STARTS.some(x => x.id === s.startId)) throw new Error('it is for a starting file this version does not have');
    H.repair(s, (STARTS.find(x => x.id === s.startId) || {}).state);
    if (!s.run) s.run = newRun();
    return { v: SAVE_VERSION, at: data.at || Date.now(), game: s };
  }
  // A finished career is finished: the file is closed for good, along with its backup and any older copy.
  const CLOSED_KEY = 'hindsight-closed';
  function readClosed() { try { const c = JSON.parse(localStorage.getItem(CLOSED_KEY)); return Array.isArray(c) ? c : []; } catch (e) { return []; } }
  function closeFile(s) {
    clearSave(s);
    const list = readClosed().filter(c => c.run !== s.run);
    list.unshift(recordOf(s));
    try { localStorage.setItem(CLOSED_KEY, JSON.stringify(list.slice(0, 40))); } catch (e) {}
  }
  // the run ids stay on record, so a downloaded copy of a closed file still won't open
  function hideClosed(run) { try { localStorage.setItem(CLOSED_KEY, JSON.stringify(readClosed().map(c => c.run === run ? { ...c, hidden: true } : c))); } catch (e) {} }
  const HOW = { 'Made it': 'retired', 'Lost the election': 'voted out', 'Default': 'gone after the default', 'Hyperinflation': 'gone after prices spiralled', 'Uprising': 'driven out by protests', 'Sacked': 'sacked', 'Dismissed': 'dismissed by the economists' };
  function save() {
    keepBest();
    if (g.gameOver) return closeFile(g);
    try {
      const k = keyFor(g.run), prev = localStorage.getItem(k);
      if (prev) localStorage.setItem(k + '.bak', prev);
      localStorage.setItem(k, JSON.stringify({ v: SAVE_VERSION, at: Date.now(), game: JSON.parse(H.save(g)) }));
      dropOld(g);
    } catch (e) { /* private browsing or full storage: play on without saving */ }
  }
  function read(key) {
    for (const k of [key, key + '.bak']) {
      try { const j = localStorage.getItem(k); if (j) return migrate(JSON.parse(j)); } catch (e) { /* try the backup */ }
    }
    return null;
  }
  function allSaves() {
    const keys = new Set(), out = [];
    try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith(keyFor(''))) keys.add(k.replace(/\.bak$/, '')); } } catch (e) {}
    keys.add(SAVE_KEY);
    keys.forEach(k => {
      const x = read(k); if (!x || out.some(o => o.game.run === x.game.run)) return;
      if (k !== keyFor(x.game.run)) { try { localStorage.setItem(keyFor(x.game.run), JSON.stringify(x)); [k, k + '.bak'].forEach(o => localStorage.removeItem(o)); } catch (e) {} }      // an older save moves to its own key
      if (x.game.gameOver) return closeFile(x.game);      // a file finished in an earlier version is closed here too
      out.push(x);
    });
    return out.sort((a, b) => b.at - a.at);
  }
  function dropOld(s) { [keyFor(s.startId), SAVE_KEY].forEach(k => { try { const o = JSON.parse(localStorage.getItem(k)); if (o && (o.game || o).run === s.run) [k, k + '.bak'].forEach(x => localStorage.removeItem(x)); } catch (e) {} }); }
  function clearSave(s) { [keyFor(s.run), keyFor(s.run) + '.bak'].forEach(k => { try { localStorage.removeItem(k); } catch (e) {} }); dropOld(s); }
  function exportSave() {
    const blob = new Blob([JSON.stringify({ v: SAVE_VERSION, at: Date.now(), game: JSON.parse(H.save(g)) })], { type: 'application/json' });
    const a = el('a', { href: URL.createObjectURL(blob), download: `hindsight-${(g.you ? g.you.name : g.startId).toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${g.year}-q${g.q}.json` });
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
      const s = migrate(JSON.parse(await f.text())).game, over = readClosed().find(c => c.run === s.run);
      if (over || s.gameOver) throw new Error(`that Treasurer is ${HOW[(over || s.gameOver).how || s.gameOver.title] || 'gone'} and the file is closed`);
      g = s;
      g._endShown = false;
      if (g.you) { save(); openGame(); } else signUp({ game: g });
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
    if (land) { $('electionLabel').textContent = land.election[0]; $('election').textContent = land.election[1](g); }
    else if (g.regime === 'democracy') { $('electionLabel').textContent = 'Next election'; $('election').textContent = g.snap ? 'This quarter' : 'Q2 ' + g.nextElection; }
    else { $('electionLabel').textContent = 'Regime'; $('election').textContent = 'One party'; }
    const place = H.rankOf(g, last);
    $('score').textContent = place + H.nth(place);
    $('score').className = shownVal._place == null || place === shownVal._place ? '' : place < shownVal._place ? 'up' : 'down';
    shownVal._place = place;
    countUp($('legacy'), v => String(Math.round(v)), shownVal._leg, g.legacy); shownVal._leg = g.legacy;
    $('tagLegacy').title = `${H.rank(g.legacy).title}. Points for good years, records and reforms. Voters can't take it away`;
    countUp($('purse'), money, shownVal._purse, g.purse); shownVal._purse = g.purse;
    renderWorld(last); renderPledge(last); renderShelf();
    $('ordersFor').textContent = g.gameOver ? '' : `For ${qName(g.year, g.q)}`;
    $('memoDate').textContent = qName(g.year, g.q);
    const sm = Street.setMood(moodOf(g));
    Sound.setMood(sm, Math.min(1, Math.max(0, 0.5 + g.gap * 0.08 + (5 - g.unemployment) * 0.05)), tuneFor(sm));
    $('streetCaption').textContent = Street.describe();
    renderTicker();

    renderBrief(last);
    renderHdi(last);
    renderCharts(st);
    renderDials();
    renderReforms();
    renderCost();
    const busy = !!g.pending || !!g.gameOver;
    $('btnNext').disabled = busy; $('btnYear').disabled = busy;
    showBulletins();
    if (g.gameOver) showEnding(); else showReview();
  }

  // ---------- how the country, and you, are doing ----------
  const money = v => land ? land.money(v) : !v ? '$0' : v >= 1e6 ? '$' + (v / 1e6).toFixed(2) + 'm' : '$' + Math.round(v / 1000) + 'k';
  const place = n => n + H.nth(n);

  // the headline number: human development, its ingredients, and who is just ahead
  // the ticker over the street: one headline a quarter
  function renderTicker() {
    const w = g.wire, t = $('ticker'); t.hidden = !w; if (!w) return;
    if (t.dataset.now === w.text) return; t.dataset.now = w.text;
    t.title = w.more || w.text; const run = el('span', { text: w.text });
    t.textContent = ''; t.append(el('b', { text: 'Latest' }), run, w.tag ? el('em', { text: w.tag }) : '');
  }
  function renderHdi(row) {
    const box = $('hdi'), start = g.history[0]; box.textContent = '';
    const table = H.standings(g, row), me = table.findIndex(x => x.you), fair = H.rankOf(g, row, 'fair');
    const from = Math.max(0, Math.min(table.length - 3, me - 1));
    const ladder = el('ol', { class: 'ladder' }, ...table.slice(from, from + 3).map(x =>
      el('li', { class: x.you ? 'you' : '' }, el('span', { text: x.rank + '. ' + x.name }), el('b', { text: x.v.toFixed(3) }))));
    const num = el('span', {});
    countUp(num, v => v.toFixed(3), shownVal._hdi, row.hdi); shownVal._hdi = row.hdi;
    const change = row.hdi - start.hdi;
    const parts = land ? land.hdiParts(g, row) : [
      ['Health', (g.lifeExp - 60) / 28, `${g.lifeExp.toFixed(1)} years`],
      ['Schooling', (g.meanSchool - 5) / 10, `${g.meanSchool.toFixed(1)} years`],
      ['Income', Math.log(g.gni / 10000) / Math.log(7.5), `$${Math.round(g.gni / 1000)}k a head`],
      ['Fairness', Math.max(0, 1 - (row.inequality - 22) / 26), `Gini ${(row.inequality / 100).toFixed(3)}`]
    ];
    box.append(
      el('div', { class: 'hdihead' },
        el('div', {}, el('h3', {}, 'Human Development Index', noteButton('hdi')),
          el('p', { class: 'big' }, num, el('small', { class: change >= 0 ? 'good' : 'bad', text: g.history.length > 1 ? ` ${change >= 0 ? '+' : '−'}${Math.abs(change).toFixed(3)} since you started` : ` ${place(H.rankOf(g))} in the world` }))),
        ),
      el('div', { class: 'hdibody' },
        el('div', { class: 'parts' }, ...parts.map(([n, v, t]) => el('div', { class: 'part', title: t },
          el('span', { text: n }), el('i', {}, (() => { const f = el('em'); f.style.width = Math.max(3, Math.min(100, v * 100)) + '%'; return f; })()), el('b', { text: t })))),
        ladder),
      el('p', { class: 'fairline' }, `Counting inequality: ${row.fair.toFixed(3)}, ${place(fair)}`, noteButton('gini')));
  }

  function renderWorld(row) {
    const s0 = g.history[0], box = $('worldList'); box.textContent = '';
    const arrow = (a, b, eps) => a > b + eps ? 'up' : a < b - eps ? 'down' : '';
    const items = [
      ['Of world output', row.gdpShare.toFixed(2) + '%', arrow(row.gdpShare, s0.gdpShare, 0.005)],
      ['Of world exports', row.exportShare.toFixed(2) + '%', arrow(row.exportShare, s0.exportShare, 0.005)],
      ...(land ? land.world(g, row, s0, arrow) : [['Of world wealth', row.wealthShare.toFixed(2) + '%', arrow(row.wealthShare, s0.wealthShare, 0.005)]]),
      ['Foreign debt', Math.round(row.nfl) + '% of GDP', arrow(-row.nfl, -s0.nfl, 0.5)],
      ['Credit rating', row.rating, '']
    ];
    items.forEach(([k, v, d]) => box.append(el('div', {}, el('dt', { text: k }), el('dd', { class: d, text: v }))));
  }

  // what you told voters you'd fix, with the score so far
  function renderPledge(row) {
    const p = g.pledge, box = $('pledge'); box.hidden = !p; if (!p) return;
    const v = { inflation: row.inflationYoY, jobs: row.unemployment, housing: row.homes, debt: row.debt, climate: row.emissionsMt, queues: row.queues }[p.kind];
    const ok = v <= p.goal + (p.kind === 'debt' || p.kind === 'climate' ? 0.49 : 0.05), say = { inflation: pct(v), jobs: pct(v), housing: 'homes ' + (v > p.from ? 'rising' : 'steady'), debt: Math.round(v) + '%', climate: Math.round(v) + ' Mt', queues: Math.round(v || 0) + ' minutes' }[p.kind];
    box.textContent = '';
    box.append(el('b', { text: p.bold ? 'You promised' : 'Voters want' }), el('p', { text: `${p.text[0].toUpperCase()}${p.text.slice(1)} by December ${p.year}.` }), el('p', { class: ok ? 'good' : 'bad', text: `Now: ${say}${ok ? ', on track' : ', not yet'}` }));
  }

  // things your savings buy, lined up on the windowsill
  const SHELF = [
    [600000, 'fern', 'A fern'], [1200000, 'radio', 'A walnut radio'], [2000000, 'clock', 'A brass carriage clock'],
    [3200000, 'globe', 'An antique globe'], [4800000, 'bust', 'A marble bust of yourself'], [7500000, 'goldphone', 'A gold telephone']
  ];
  function renderShelf() {
    const box = $('shelf'), own = (land ? land.shelf : SHELF).filter(x => g.purse >= x[0]);
    if (g.shelf != null && own.length > g.shelf) { const n = own[own.length - 1]; g.bulletins.push({ kind: 'award', title: 'Bought with your bonus', text: `${n[2]} for the windowsill.` }); }
    g.shelf = own.length;
    const kind = land ? 'land' : 'home'; if (box.childElementCount === own.length && box.dataset.kind === kind) return; box.dataset.kind = kind;
    box.textContent = '';
    own.forEach(([, id, name]) => { const c = el('canvas', { width: 18, height: 20, title: name }); box.append(c); drawTrophy(id, c.getContext('2d')); });
  }
  function drawTrophy(id, c) {
    const P = (col, x, y, w = 1, h = 1) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
    if (land) return land.trophy(id, P);
    if (id === 'fern') { P('#8a4b3a', 5, 14, 8, 6); P('#b5654c', 5, 14, 3, 6); P('#6e3a2c', 4, 13, 10, 2); [[8, 3, 2, 10], [4, 5, 2, 7], [12, 5, 2, 7], [2, 7, 2, 4], [14, 7, 2, 4], [6, 4, 2, 9], [10, 4, 2, 9]].forEach((r, i) => P(i % 2 ? '#4d6a3a' : '#7c9a50', ...r)); }
    if (id === 'radio') { P('#5a3620', 1, 7, 16, 13); P('#8a5a34', 2, 8, 14, 11); P('#d9b45a', 3, 10, 7, 7); P('#8a5a34', 3, 12, 7, 1); P('#8a5a34', 3, 14, 7, 1); P('#ebe2c8', 11, 10, 4, 3); P('#b23a2a', 13, 10, 1, 3); P('#231f1c', 11, 15, 2, 2); P('#231f1c', 14, 15, 2, 2); }
    if (id === 'clock') { P('#c9a04a', 3, 5, 12, 15); P('#f0d080', 3, 5, 3, 15); P('#8a6a2a', 13, 5, 2, 15); P('#c9a04a', 7, 2, 4, 3); P('#2a211b', 8, 3, 2, 1); P('#f3eee0', 5, 8, 8, 8); P('#231f1c', 9, 9, 1, 4); P('#231f1c', 9, 12, 3, 1); P('#8a6a2a', 2, 18, 14, 2); }
    if (id === 'globe') { P('#3d6a8a', 4, 3, 10, 10); P('#3d6a8a', 5, 2, 8, 12); P('#5b8fb0', 5, 3, 3, 5); P('#7a8a4a', 6, 5, 4, 3); P('#7a8a4a', 10, 8, 3, 4); P('#c9a04a', 14, 4, 1, 9); P('#c9a04a', 8, 14, 2, 3); P('#5a3620', 4, 17, 10, 3); P('#8a5a34', 4, 17, 10, 1); }
    if (id === 'bust') { P('#d8d4ca', 6, 2, 6, 8); P('#f3f0e8', 6, 2, 3, 8); P('#a8a49a', 11, 4, 1, 6); P('#a8a49a', 7, 5, 1, 1); P('#a8a49a', 10, 5, 1, 1); P('#a8a49a', 8, 8, 2, 1); P('#d8d4ca', 7, 10, 4, 2); P('#d8d4ca', 3, 12, 12, 4); P('#f3f0e8', 3, 12, 4, 4); P('#6f6a62', 5, 16, 8, 4); P('#8f8a80', 5, 16, 8, 1); }
    if (id === 'goldphone') { P('#8a6a2a', 3, 10, 12, 9); P('#d9b045', 4, 10, 10, 8); P('#f6dc85', 4, 10, 4, 2); P('#c9a04a', 1, 5, 16, 3); P('#f6dc85', 2, 4, 14, 2); P('#c9a04a', 1, 7, 4, 3); P('#c9a04a', 13, 7, 4, 3); P('#f3eee0', 7, 12, 4, 4); P('#8a6a2a', 8, 13, 2, 2); P('#8a6a2a', 2, 18, 14, 2); }
  }

  // slips of paper that slide in: records broken, promises kept
  function showBulletins() {
    const list = g.bulletins || [], r = (g.reviews || [])[g.reviews.length - 1];
    if (!list.length || (r && !r.seen && !g.gameOver)) return;   // the yearly review goes first
    g.bulletins = []; save();
    list.slice(-3).forEach((b, i) => setTimeout(() => {
      const slip = el('button', { class: 'slip ' + b.kind, type: 'button', title: 'Put it away', onclick: () => slip.remove() },
        el('b', { text: b.title }), el('span', { text: b.text }), b.points ? el('em', { text: `+${b.points} legacy` }) : null);
      $('slips').append(slip);
      while ($('slips').childElementCount > 3) $('slips').firstChild.remove();
      Sound.play(b.kind === 'broken' ? 'bad' : 'ding');
      if (b.points >= 25) { Street.celebrate(b.points >= 50 ? 'fireworks' : 'confetti'); Sound.play('cheer'); }
      setTimeout(() => slip.remove(), 11000);
    }, 500 + i * 700));
  }

  // ---------- December: the paper marks your year ----------
  const MARK = { 0: ['Missed', 'bad'], 0.5: ['Close', 'meh'], 1: ['Met', 'good'], 2: ['Outstanding', 'great'] };
  // what the papers wrote: worst marks first, and a kind word if you earned one
  const PRESS = {
    hdi: ['We used to compare ourselves with Norway. Now we compare ourselves with last year, and lose.', 'People here live longer, learn more and earn more. This paper has nothing to add, which is annoying.'],
    jobs: ['The only line moving in this country is the one outside the jobs office.', 'Anyone who wants a job has one. Some people have two and a podcast.'],
    prices: ['A trolley of groceries now needs a guarantor.', 'Inflation is so calm that our economics editor has moved to gardening.'],
    growth: ['The economy has the pulse of a garden gnome.', 'The economy is growing so well that even the gloomy economist smiled. It was brief.'],
    wages: ['Workers got a pay rise. It bought them slightly less lunch.', 'Pay packets are winning. The barbecue shop has sold out.'],
    external: ['We owe the rest of the world so much that it has started sending birthday cards.', 'The country pays its way in the world, and has stopped apologising for the coffee.'],
    budget: ['The Treasurer spends as if the bill goes to the next Treasurer. It does.', 'A surplus. Staff at the Treasury have been told to stop hugging.']
  };
  const MASTHEADS = ['The Daily Ledger', 'Morning Radio', 'The Evening Post-Mortem'];
  function press(box, marks, badAt, goodAt, most) {
    const low = g.history[g.history.length - 1].inflationYoY < g.target - g.band, PR = land ? land.press : PRESS, heads = land ? land.mastheads : MASTHEADS;
    const bad = marks.filter(x => x.mark <= badAt).sort((a, b) => a.mark - b.mark).map(x => x.key === 'prices' && low ? land ? land.flat : 'Prices have stopped moving. So has everybody else.' : PR[x.key][0]);
    const good = marks.filter(x => x.mark >= goodAt).sort((a, b) => b.mark - a.mark).map(x => PR[x.key][1]);
    const list = bad.slice(0, good.length ? most - 1 : most).concat(good.slice(0, bad.length ? 1 : most - 1));
    box.textContent = ''; box.hidden = !list.length;
    list.forEach((t, i) => box.append(el('blockquote', {}, `\u201c${t}\u201d`, el('cite', { text: heads[i % 3] }))));
  }
  function reviewWords(r) {
    const m = Object.fromEntries(r.marks.map(x => [x.key, x])), top = r.marks.filter(x => x.mark === 2).map(x => x.key);
    const list = a => a.length > 1 ? a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1] : a[0];
    let head;
    if (r.place === 1 && r.was > 1) head = `${g.name} is the best place on earth to live`;
    else if (r.overtook.length && r.months >= 2.9) head = `${g.name} overtakes ${list(r.overtook.slice(0, 2))}`;
    else if (r.brave) head = 'Unloved, and right';
    else if (r.months >= 4.8) head = 'Is this the best Treasurer in the world?';
    else if (top.includes('prices') && r.months >= 2.9) head = `Inflation at ${m.prices.got}, and nobody noticed`;
    else if (r.months >= 3.9) head = 'The economy is purring';
    else if (r.months >= 2.9) head = 'A steady hand at Treasury';
    else if (m.prices.mark === 0) head = m.prices.got.startsWith('-') || parseFloat(m.prices.got) < 2 ? 'Prices stall on the Treasurer\'s watch' : `Prices up ${m.prices.got}, patience down`;
    else if (m.jobs.mark === 0) head = 'Where did the jobs go?';
    else if (r.months >= 2) head = 'Could do better';
    else head = 'Who is running this economy?';
    const good = r.marks.filter(x => x.mark >= 1).map(x => x.label.toLowerCase()), poor = r.marks.filter(x => x.mark < 1).sort((a, b) => a.mark - b.mark).map(x => x.label.toLowerCase());
    let text = good.length >= 5 ? `Markets have little to complain about: ${good.length} of 7 marks met.` : good.length ? `There was good news on ${list(good.slice(0, 2))}.` : 'It is hard to find a number that went right.';
    if (poor.length) text += ` The weak spot${poor.length > 1 ? 's were' : ' was'} ${list(poor.slice(0, 2))}.`;
    if (r.brave) text += ` Only ${r.approval}% of voters approve. The numbers say they are wrong, so the hard choices loading applies.`;
    else if (r.idle) text += ' You changed nothing all year, and the economists marked you down for it.';
    else if (r.approval >= 55 && r.months < 2) text += ` Voters still like you. Economists do not.`;
    if (r.passed.length) text += ` ${list(r.passed.slice(0, 2))} moved ahead of us in the world table.`;
    return [head, text];
  }
  function showReview() {
    const r = (g.reviews || [])[g.reviews.length - 1];
    if (!r || r.seen || !$('review').hidden) return;
    const row = g.history.filter(h => h.year === r.year).pop();
    const [head, text] = reviewWords(r);
    $('rvDate').textContent = `${g.name} · December ${r.year} · Treasurer's report card`;
    $('rvTitle').textContent = head; $('rvText').textContent = text;
    const mk = $('rvMarks'); mk.textContent = '';
    r.marks.forEach(m => mk.append(el('tr', {}, el('td', {}, m.label, m.weight > 1 ? el('small', { text: ' counts double' }) : null), el('td', { text: m.got }), el('td', { class: 'aim', text: 'aim ' + m.aim }), el('td', { class: MARK[m.mark][1], text: MARK[m.mark][0] }))));
    const tb = $('rvTable'); tb.textContent = '';
    const table = H.standings(g, row), me = table.findIndex(x => x.you);
    const from = Math.max(0, Math.min(table.length - 7, me - 3));
    table.slice(from, from + 7).forEach(x => tb.append(el('li', { class: x.you ? 'you' : '', value: x.rank }, el('span', { text: `${x.rank}. ${x.name}` }),
      x.you && r.place !== r.was ? el('em', { class: r.place < r.was ? 'good' : 'bad', text: r.place < r.was ? `up ${r.was - r.place}` : `down ${r.place - r.was}` }) : null, el('b', { text: x.v.toFixed(3) }))));
    const pay = $('rvPay'); pay.textContent = '';
    const line = (k, v, c) => { const dd = el('dd', { class: c || '' }); pay.append(el('div', {}, el('dt', { text: k }), dd)); return dd; };
    const sign$ = land ? land.dollar : '$', unit = land ? land.unit : 100, dol = v => sign$ + (Math.round(v / unit) * unit).toLocaleString('en-AU');
    line('Salary').textContent = dol(H.salaryOf(g));
    countUp(line(`Performance pay, ${r.months} month${r.months === 1 ? '' : 's'}`, '', 'good'), dol, 0, r.bonus);
    countUp(line('Your savings'), dol, r.purse - r.bonus, r.purse);
    press($('rvPress'), r.marks.map(x => ({ key: x.key, mark: x.mark, got: x.got })), r.months < 2.9 ? 0.5 : 0, 2, r.months < 2 ? 3 : 2);
    $('rvWho').textContent = g.you ? g.you.name : 'the Treasurer';
    $('rvGrade').textContent = r.grade; $('rvGrade').className = 'grade ' + (r.months >= 2.9 ? 'good' : r.months >= 2 ? '' : 'bad');
    const k = H.rank(r.legacy);
    $('rvNext').textContent = (r.months < 2 && r.strikes ? `Warning ${r.strikes} of 3. ` : '') + `Legacy ${r.legacy}: ${k.title}.` + (k.next ? ` ${k.next.at - r.legacy} points to "${k.next.title}".` : '');
    $('review').hidden = false;
    Sound.play(r.months >= 2.9 ? 'good' : r.months >= 2 ? 'paper' : 'groan');
    if (r.months >= 3.9) { Street.celebrate('confetti'); Sound.play('cheer'); }
    $('review').firstElementChild.scrollTop = 0;
    $('rvGo').focus({ preventScroll: true });
  }
  $('rvGo').addEventListener('click', () => {
    g.reviews[g.reviews.length - 1].seen = true; $('review').hidden = true;
    Sound.play('stamp'); save(); showBulletins(); $(g.pending ? 'eventChoices' : 'btnNext').focus?.();
  });

  // your best run on this computer
  function readBest() { try { return JSON.parse(localStorage.getItem('hindsight-best')); } catch (e) { return null; } }
  function keepBest() { try { const b = readBest(); if (g.legacy > 0 && (!b || g.legacy > b.legacy)) localStorage.setItem('hindsight-best', JSON.stringify({ legacy: g.legacy, purse: g.purse, start: g.startId })); } catch (e) {} }

  // ---------- what your decision did ----------
  // A small slip in the corner of the window once you've chosen. It clears itself, or goes as soon as you stamp the next quarter.
  const FEED = {
    unions: ['Unions'], business: ['Business'], treasury: ['Treasury'], legacy: ['Legacy'], queues: ['Queues', v => sign(v, 0) + ' min'], poverty: ['Poverty', v => sign(v, 1) + ' pts'],
    deficit: ['Budget', v => sign(-v, Math.abs(v) < 0.095 ? 2 : 1) + '% of GDP'], approval: ['Approval', v => sign(v, 0)], unrest: ['Unrest', v => sign(v, 0)], unemployment: ['Unemployment', v => sign(v, 1) + ' pts'], inflationYoY: ['Inflation', v => sign(v, 1) + ' pts'],
    growth4: ['Growth', v => sign(v, 1) + ' pts'], realWage: ['Real wages', v => sign(v, 1) + '%'], debt: ['Government debt', v => sign(v, 1) + '% of GDP'], cab: ['Current account', v => sign(v, 1) + '% of GDP'], usd: ['The dollar', v => sign(v * 100, 1) + 'c'],
    homes: ['Home prices', v => sign(v, 1) + '%'], inequality: ['Inequality', v => sign(v, 1) + ' pts'], emissionsMt: ['Emissions', v => sign(v, 0) + ' Mt'], supply: ['Supply', v => sign(v, 1) + '%'], hdi: ['HDI', v => sign(v, 3)]
  };
  const sign = (v, d) => { const t = Math.abs(v).toFixed(d); return (+t === 0 ? 'under ' + (1 / 10 ** d) : (v > 0 ? '+' : '−') + t); };
  let feedTimer = 0;
  function showFeed(title, note, list) {
    const box = $('feed'); clearTimeout(feedTimer); box.textContent = ''; box.classList.remove('settled');
    box.append(el('p', { class: 'feedhead' }, el('b', { text: title }), note ? el('span', { text: note }) : null));
    // who it pleased goes on one line, then a line for each number
    const camps = list.filter(x => x.kind === 'camp'), rows = list.filter(x => x.kind !== 'camp');
    if (camps.length) box.append(el('p', { class: 'feedrow camps', style: '--i:0' }, ...camps.map(x => el('span', { class: x.good ? 'good' : 'bad' }, campName(x.key) + ' ', el('b', { text: sign(x.d, 0) })))));
    rows.forEach((x, i) => {
      let [name, say] = FEED[x.key], v = say ? say(x.d) : sign(x.d, 0);
      if (land && x.key === 'usd') { name = 'The yuan'; v = sign(x.d / g.usd * 100, 0) + '%'; }
      box.append(el('p', { class: 'feedrow ' + (x.good == null ? '' : x.good ? 'good' : 'bad'), style: `--i:${i + 1}` }, name + ' ', el('b', { text: v }), x.later ? el('small', { text: 'in a few years' }) : null));
      if (i < 3) setTimeout(() => Sound.play('key'), 160 + i * 130);
    });
    if (!list.length) box.append(el('p', { class: 'feedrow', style: '--i:0' }, 'Nothing much changes'));
    // it stays to be studied until the next decision or the stamp. On a phone it follows you for a moment, then goes back to the window
    feedTimer = setTimeout(() => box.classList.add('settled'), 6000 + list.length * 450);
  }
  $('feed').addEventListener('click', () => { clearTimeout(feedTimer); $('feed').textContent = ''; });

  let campsWas = {};
  function renderBrief(last) {
    const ev = g.pending;
    const wasHidden = $('event').hidden;
    $('event').hidden = !ev;
    if (ev && wasHidden) Sound.play('telegram');
    document.body.classList.toggle('sober', !!ev && !!(H.EVENTS.find(e => e.id === ev.id) || {}).sober);
    if (ev) {
      $('eventWhen').textContent = qName(g.year, g.q);
      $('eventTitle').textContent = named(ev.title);
      $('eventText').textContent = ev.text;
      const box = $('eventChoices'); box.textContent = '';
      ev.choices.forEach((c, i) => box.append(el('button', { onclick: () => { const did = H.decide(g, s => H.choose(s, i)); save(); render(); showFeed(c.label, ev.id === 'poll' ? null : c.hint, did); } },
        c.label, ev.id === 'poll' && c.hint ? el('small', { text: c.hint }) : null)));      // only a promise to voters states its terms: everything else is a judgement call
      const burning = H.EVENTS.find(e => e.id === ev.id && e.step);
      const kin = H.EVENTS.find(e => e.id === ev.id), paper = !!kin && (kin.paper || kin.deck.endsWith('news'));
      $('event').classList.toggle('crisis', !!burning && !paper); $('event').classList.toggle('newsprint', paper);
      $('eventFrom').textContent = paper ? 'The Daily Ledger' : 'Telegram'; $('eventUrgent').textContent = kin && kin.sober ? '' : paper ? ' · late edition' : ' · urgent';
    }
    if (ev && wasHidden) {      // a telegram nobody can see just looks like a stuck game
      const r = $('event').getBoundingClientRect();
      if (window.innerWidth <= 1080 || r.top < 0 || r.bottom > window.innerHeight) $('event').scrollIntoView({ behavior: 'smooth', block: r.height > window.innerHeight - 20 || window.innerWidth <= 1080 ? 'start' : 'center' });
    }
    $('summary').textContent = summary(last);
    const adv = $('advisers'); adv.textContent = '';
    const job = H.jobSafety(g);
    $('jobline').textContent = g.gameOver || !job.level ? '' : `${job.n === 3 ? 'Three warnings' : job.word === '1 warning' ? 'One warning' : 'Two warnings'}: ${job.why}.`;
    $('jobline').className = 'jobline lv' + job.level; $('jobline').hidden = !job.level || !!g.gameOver;
    advisers(g).forEach(([who, line], i) => {
      const k = ['treasury', 'unions', 'business'][i], v = g.camps[k], m = v < 27 ? ['Furious', 'bad'] : v < 42 ? ['Angry', 'bad'] : v < 52 ? ['Restless', 'mid'] : v < 68 ? ['With you', 'good'] : ['Big fan', 'good'];
      const was = campsWas[k], dir = was == null || Math.abs(v - was) < 2 ? '' : v > was ? ' ▲' : ' ▼';
      adv.append(el('li', {}, el('b', {}, who, el('span', { class: 'campmood ' + m[1], text: m[0] + dir })), el('i', { class: 'campbar ' + m[1], role: 'img', 'aria-label': `${who}: ${Math.round(v)} out of 100`, style: `--v:${Math.round(v)}%` }), line));
    });
    const news = $('news'); news.textContent = '';
    g.log.slice(-7).reverse().forEach(n => news.append(el('li', {}, el('time', { text: qName(n.year, n.q) }), n.text)));
  }

  function summary(h) {
    if (g.quarter === 0) return 'Nothing has happened yet. Read the briefing, set your levers and stamp your orders.';
    const grow = h.gdpGrowth;
    const growth = Math.abs(grow) < 0.05 ? 'The economy stood still.' : grow < 0 ? `The economy shrank (${pct(grow)} at an annual pace).` : grow > (land ? 11 : 4) ? `${H.target(g, 'growth4', h).status !== 'low' ? 'The economy is booming' : 'The economy picked up this quarter'} (${pct(grow)} at an annual pace).` : `The economy grew at a ${pct(grow)} annual pace.`;
    const cb = g.cbIndependent ? `The Reserve Bank has the cash rate at ${pct(h.cash, 2)}.` : `You have the cash rate at ${pct(h.cash, 2)}.`;
    return `${growth} Unemployment is ${pct(h.unemployment)} and prices are up ${pct(h.inflationYoY)} on a year ago. ${cb} ${Math.abs(h.deficit) < 0.05 ? 'The budget is balanced.' : `The budget ${h.deficit > 0 ? 'deficit' : 'surplus'} is ${pct(Math.abs(h.deficit))} of GDP.`}${Math.abs(h.gap) >= 1 ? ` Demand is ${pct(Math.abs(h.gap))} ${h.gap > 0 ? 'above' : 'below'} what the country can make.` : ''}${land ? land.summary(g, h) : ''}`;
  }

  // three advisers who never agree
  function advisers(s) {
    const h = s.history, last = h[h.length - 1], yearAgo = h[Math.max(0, h.length - 5)];
    if (land) return land.advisers(s, last, yearAgo);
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
  const signed = v => { const r = Math.round(v * 10) / 10; return r === 0 ? '0.0%' : (r > 0 ? '+' : '−') + Math.abs(r).toFixed(1) + '%'; };
  // Each group has a colour, and each number its own icon and way of being drawn.
  const GROUPS = { growth: 'Growth', money: 'Prices and money', people: 'Jobs and pay', world: 'Trade and the world', budget: 'The budget', planet: 'Climate' };
  const ICONS = {   // 11 by 11 pixels, one hex number a row
    supply: '006 006 006 126 36e 7ff 7ff 5b7 5b7 7ff 7ff', growth4: '00f 007 00f 01d 238 670 7e0 5c0 080 000 7ff', inflationYoY: '020 060 060 0f0 1f0 1f8 3d8 39c 30c 198 0f0', cash: '020 0f8 3fe 7ff 000 2da 2da 2da 2da 000 7ff',
    unemployment: '000 0f8 088 7ff 7ff 7ff 7df 000 7df 7ff 7ff', realWage: '000 7ff 401 571 489 4a9 489 571 401 7ff 000', usd: '020 0f8 1fc 320 320 1f8 0fc 026 026 1fc 0f8',
    cab: '010 030 070 0f0 1f0 3f0 010 7ff 3fe 1fc 000', debt: '000 03f 021 0ff 081 3ff 201 7ff 401 401 7ff', queues: '000 318 318 000 7bd 7bd 7bd 7bd 294 294 294', poverty: '124 092 124 000 7ff 7ff 3fe 3fe 1fc 0f8 1fc', emissionsMt: '0c6 1ce 08c 000 088 088 19c 19c 7fe 7fe 7fe'
  };
  function icon(key) {
    const ns = 'http://www.w3.org/2000/svg', v = document.createElementNS(ns, 'svg'), p = document.createElementNS(ns, 'path'); let d = '';
    ICONS[key].split(' ').forEach((h, y) => { const b = parseInt(h, 16); for (let x = 0; x < 11; x++) if (b >> (10 - x) & 1) d += `M${x} ${y}h1v1h-1z`; });
    p.setAttribute('d', d); v.setAttribute('viewBox', '0 0 11 11'); v.setAttribute('aria-hidden', 'true'); v.setAttribute('shape-rendering', 'crispEdges'); v.append(p);
    return el('span', { class: 'tab', title: key === 'poverty' ? 'Poverty' : GROUPS[CHARTS.find(c => c.key === key).group] }, v);
  }
  const CHARTS = [
    { key: 'hdi', title: 'HDI', span: 0.02, fmt: v => v.toFixed(3), aim: t => `at least ${t.lo.toFixed(3)}`, tip: 'Human Development Index: health, schooling and income' },
    { key: 'growth4', group: 'growth', kind: 'bars', title: 'Growth', fmt: v => pct(v), words: { high: 'risking a bust' }, bare: true, aim: (t, r) => `Trend: ${pct(r.trend)}`, base: r => r.trend, tip: 'Real GDP over the past year. Trend is the speed limit your workers and productivity allow' },
    { key: 'supply', group: 'growth', kind: 'line', title: 'Aggregate supply', fmt: v => (v >= 100 ? '+' : '') + pct(v - 100), words: { low: 'falling behind' }, aim: t => `at least +${pct(Math.max(0, t.lo - 100), t.lo >= 200 ? 0 : 1)}`, tip: 'Everything the economy could make with full employment, compared with the day you started. The dashed line is demand: what it is actually making' },
    { key: 'inflationYoY', group: 'money', kind: 'line', title: 'Inflation', ghost: 'inflation', fmt: v => pct(v), aim: t => `${t.lo} to ${pct(t.hi, 0)}`, tip: 'Prices against a year ago' },
    { key: 'cash', group: 'money', kind: 'step', title: 'Cash rate', ghost: 'cash', fmt: v => pct(v, 2), aim: (t, r) => `rule says ${pct(r.rule)}`, tip: 'The central bank\'s rate. The rule is what inflation and jobs call for' },
    { key: 'unemployment', group: 'people', kind: 'line', title: 'Unemployment', ghost: 'unemployment', fmt: v => pct(v), aim: (t, r) => `NAIRU ${pct(r.nairu)}`, base: r => r.nairu, down: true, words: { low: 'too tight' }, tip: 'Share of workers without a job. The NAIRU is as low as it can go without prices taking off' },
    { key: 'realWage', words: { low: 'falling behind' }, group: 'people', kind: 'line', title: 'Real wages', fmt: v => (v >= 100.05 ? '+' : '') + pct(v - 100), aim: t => t.lo < 100.05 ? 'no fall' : `at least +${pct(t.lo - 100)}`, tip: 'What pay can buy, compared with the day you started' },
    { key: 'usd', group: 'world', kind: 'line', title: 'The dollar', ghost: 'usd', span: 0.1, fmt: v => 'US' + cents(v), aim: t => `worth ${Math.round(t.lo * 100)} to ${cents(t.hi)}`, tip: 'US cents per dollar. Fair value moves with export prices' },
    { key: 'cab', group: 'world', kind: 'bars', title: 'Current account', ghost: 'cab', bare: true, fmt: signed, aim: t => t.lo > -0.3 ? 'balance or surplus' : `deficit under ${pct(-t.lo)}`, words: { low: 'too big' }, tip: '% of GDP. Surpluses always count as on target. A small deficit is fine too: it only matters once foreign debt grows faster than the economy' },
    { key: 'debt', group: 'budget', kind: 'area', title: 'Government debt', fmt: v => v < -0.5 ? Math.round(-v) + '% saved' : Math.round(Math.abs(v)) + '%', aim: t => `under ${Math.round(t.hi)}%`, base: r => r.debtLimit, tip: '% of GDP' },
    { key: 'emissionsMt', group: 'planet', kind: 'area', title: 'Emissions', span: 40, fmt: v => Math.round(v) + ' Mt', aim: t => `under ${Math.round(t.hi)} Mt`, tip: 'Million tonnes a year. The limit falls to 353 by 2030, 235 by 2035 and zero by 2050' },
    { key: 'queues', group: 'money', kind: 'area', title: 'Queues', span: 12, fmt: v => Math.round(v) + ' min', aim: t => `under ${Math.round(t.hi)} minutes`, words: { high: 'too long' }, tip: 'The average wait for meat, cloth and soap. Queues grow when goods are short and prices are fixed' },
    { key: 'poverty', group: 'planet', kind: 'area', title: 'Poverty', span: 6, fmt: v => pct(v), aim: t => `under ${pct(t.hi)}`, tip: 'Share of people living on less than US$1.90 a day in 2011 prices, the World Bank measure' },
    { key: 'gini', title: 'Inequality (Gini)', span: 0.04, fmt: v => v.toFixed(3), aim: t => `under ${t.hi.toFixed(2)}`, tip: '0 is equal, 1 is one person with it all' }
  ];
  // the sheets this country is judged on, with its own words where they differ
  const charts = () => CHARTS.filter(c => H.targetsOf(g).includes(c.key)).map(c => land && land.aims[c.key] ? { ...c, ...land.aims[c.key] } : c);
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
    charts().filter(c => c.key !== 'hdi' && c.key !== 'gini').forEach(c => {
      const a = series(c.key);
      const bands = hist.map(r => H.target(g, c.key, r)), aim = bands[bands.length - 1];
      const gh = ghostSeries(st, c.ghost);
      const ghVis = gh ? gh.filter(p => p.t >= t0 && p.t <= tNow + 1e-6) : [];   // no peeking at the future
      const vals = a.map(p => p.v).concat(c.key === 'supply' ? hist.map(r => r.supply * (1 + r.gap / 100)) : []).concat(ghVis.map(p => p.v), c.key === 'cash' && g.cbIndependent ? [] : [aim.lo ?? [], aim.hi ?? []].flat());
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
      if (!(c.key === 'cash' && g.cbIndependent)) add('polygon', { class: 'band', points: top.concat(bot.reverse()).map(p => p.map(v => v.toFixed(2)).join(',')).join(' ') });
      if (ghVis.length > 1) add('path', { class: 'ghost', d: path(ghVis) });
      if (c.kind === 'bars') {        // growth and the current account: up or down from zero
        const w = Math.max(0.6, Math.min(5, 25 / (t1 - t0) * 0.72)), z = Y(Math.max(lo, Math.min(hi, 0)));
        a.forEach(p => { const y = Y(p.v); add('rect', { class: 'bar', x: (X(p.t) - (p === a[0] ? 0 : w / 2)).toFixed(2), width: w.toFixed(2), y: Math.min(y, z).toFixed(2), height: Math.max(0.8, Math.abs(y - z)).toFixed(2) }); });
        if (lo < 0 && hi > 0) add('line', { class: 'zero', x1: 0, x2: 100, y1: z, y2: z });
      } else if (c.kind === 'area') { // debt and emissions: a pile
        add('path', { class: 'pile', d: `${path(a)}L${X(a[a.length - 1].t).toFixed(2)} 60L0 60Z` });
        add('path', { class: 'line', d: path(a) });
      } else if (c.kind === 'step') { // the cash rate moves in steps
        add('path', { class: 'line', d: a.map((p, i) => i ? `H${X(p.t).toFixed(2)}V${Y(p.v).toFixed(2)}` : `M${X(p.t).toFixed(2)} ${Y(p.v).toFixed(2)}`).join('') });
      } else add('path', { class: 'line', d: path(a) });
      if (c.key === 'supply') add('path', { class: 'demand', d: path(hist.map(r => ({ t: r.t, v: r.supply * (1 + r.gap / 100) }))) });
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
        readout.textContent = `${qName(y, q)}: ${c.fmt(p.v)}` + (real ? `, really ${c.fmt(real.v)}` : '') + (c.key === 'supply' ? `, demand ${c.fmt(p.v * (1 + hist[i].gap / 100))}` : '');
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
      const theirs = c.key === 'cash' && g.cbIndependent;      // the Reserve Bank's number, not yours
      const above = !land && c.key === 'growth4' && aim.status === 'ok' && now > row.trend + 1;
      const word = above ? 'above trend' : theirs ? 'Bank\'s call' : (c.words || {})[aim.status] || { ok: 'on target', high: 'too high', low: 'too low' }[aim.status];
      box.append(el('div', { class: `chart ${theirs ? 'theirs' : aim.status} g-${c.group}`, title: c.tip }, icon(c.key),
        el('div', { class: 'read' },
          el('h3', {}, c.title, noteButton(c.key)),
          el('p', { class: 'val' }, num, el('span', { class: 'mark', text: word })),
          el('p', { class: 'aim' }, theirs ? (Math.abs(row.rule - now) < 0.4 ? 'Likely to stay put' : `Likely to ${row.rule > now ? 'rise' : 'fall'} next`) : c.bare || moved ? '' : el('span', { class: 'pre', text: 'Target: ' }), theirs ? '' : c.aim(aim, row), moved ? el('em', { text: moved }) : null)),
        wrap));
      const card = box.lastChild; card.tabIndex = 0; card.setAttribute('role', 'button'); card.setAttribute('aria-label', `${c.title}: ${c.fmt(now)}. See what moves it`);
      card.addEventListener('click', e => { if (!e.target.closest('.notebtn')) openGuide(c, card); });
      card.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target === card) { e.preventDefault(); openGuide(c, card); } });
    });
    $('hits').textContent = `${H.scored(g).filter(k => H.target(g, k, row).status === 'ok').length} of ${H.scored(g).length} on target`;
    const lg = $('legend'); lg.textContent = '';
    lg.append(el('i', { class: 'b' }), 'target');
    if (st && st.ghost) lg.append(el('i', { class: 'g' }), 'real history');
  }

  // ---------- syllabus notes ----------
  const noteFor = key => (land && land.notes[key]) || (window.HindsightNotes && HindsightNotes.get(key));
  function noteButton(key) {
    const n = noteFor(key);
    if (!n) return null;
    return el('button', { class: 'notebtn', type: 'button', 'aria-label': 'Syllabus note: ' + n.t, title: 'Syllabus note', onclick: e => { e.stopPropagation(); openNote(key, e.currentTarget); } }, '?');
  }
  function openNote(key, from) {
    const n = noteFor(key), box = $('note');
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
  // ---------- how to move a number ----------
  // Click a metric and the Treasury's model runs the country two years ahead with each lever and bill
  // changed, one at a time, then lists what matters most from where you are now.
  const HOW_TO = {
    hdi: 'Longer lives, more schooling and higher real incomes. It moves slowly, so start early.',
    supply: 'It grows with more workers, more skills, more capital and better ways of working. Spending cannot buy it directly.',
    growth4: 'Demand gives a quick lift that fades. Education, infrastructure, skills and competition raise the trend, and that lasts.',
    inflationYoY: 'Prices rise when demand outruns supply. Cool demand, or make the economy able to produce more.',
    cash: 'The Reserve Bank lifts it when inflation is high and cuts it when jobs are scarce. Fix those and the rate follows.',
    unemployment: 'More demand creates jobs, down to the NAIRU. To go lower without inflation, bring the NAIRU itself down.',
    realWage: 'Pay has to rise faster than prices. Keep inflation low and jobs tight, then lift productivity. The minimum wage gives a small, quick push.',
    usd: 'It follows interest rates, export prices and trust in the country. You steer it mostly by not scaring investors.',
    cab: 'A country runs a deficit when it invests more than it saves. Save more at home (super, a tighter budget) or sell more abroad. Both cost you something else.',
    debt: 'It falls when the budget is near balance and the economy grows faster than the interest bill.',
    gini: 'Jobs, welfare, a higher minimum wage and affordable homes narrow the gap.',
    emissionsMt: 'Growth adds to it. A carbon price and renewables cut the pollution in each dollar, a little more every year.'
  };
  const COST_WORDS = { unemployment: ['', 'more unemployment'], inflationYoY: ['prices too flat', 'higher inflation'], supply: ['less supply', ''], cab: ['a weaker current account', ''], debt: ['', 'more government debt'],
    queues: ['', 'longer queues'], poverty: ['', 'more poverty'], realWage: ['lower real wages', ''], inequality: ['', 'a wider income gap'], emissionsMt: ['', 'more emissions'], hdi: ['a lower HDI', ''] };
  let guideFrom = null;
  function closeGuide() {
    const box = $('guide'); if (box.hidden) return; box.hidden = true;
    document.querySelectorAll('.hint-up,.hint-down').forEach(n => n.classList.remove('hint-up', 'hint-down'));
    document.querySelectorAll('.chart.asked').forEach(n => n.classList.remove('asked'));
    if (guideFrom && guideFrom.isConnected) guideFrom.focus({ preventScroll: true });
  }
  function openGuide(c, card) {
    if (g.pending || g.gameOver || !$('review').hidden) return;
    const again = !$('guide').hidden && card.classList.contains('asked'); closeGuide(); if (again) return;
    closeNote(); card.classList.add('asked'); guideFrom = card; Sound.play('paper');
    if (billArea) { billArea = ''; renderReforms(); }
    const box = $('guide'), body = $('guideBody'), st = H.target(g, c.key).status, theirs = c.key === 'cash' && g.cbIndependent;
    box.className = 'guide g-' + (c.group || 'growth');
    $('guideTitle').textContent = 'What moves ' + ({ hdi: 'human development', gini: 'inequality', usd: land ? 'the yuan' : 'the dollar', cab: 'the current account' }[c.key] || c.title.toLowerCase());
    $('guideText').textContent = (c.key === 'supply' ? (Math.abs(g.gap) < 0.15 ? 'Demand matches supply right now. ' : `Demand (the dashed line) is ${pct(Math.abs(g.gap))} ${g.gap > 0 ? 'above supply, which pushes prices up' : 'below supply, which leaves people out of work'}. `) : '') + ((land && land.howTo[c.key]) || HOW_TO[c.key]);
    const all = H.whatMoves(g, c.key), top = Math.max(1e-9, ...all.map(m => Math.abs(m.d)));
    const real = all.filter(m => Math.abs(m.d) >= top * 0.16);
    const goodUp = !['unemployment', 'inflationYoY', 'debt', 'gini', 'emissionsMt', 'cash', 'queues', 'poverty'].includes(c.key);
    const first = st === 'low' ? 1 : st === 'high' ? -1 : goodUp ? 1 : -1, have = support();
    body.textContent = '';
    [first, -first].forEach((way, n) => {
      const list = real.filter(m => Math.sign(m.d) === way).slice(0, n ? 2 : 5); if (!list.length) return;
      body.append(el('h4', { text: way > 0 ? 'Pushes it up' : 'Brings it down' }));
      const ul = el('ul');
      list.forEach(m => {
        const bill = m.kind === 'bill' && H.REFORMS.find(r => r.id === m.id), need = bill && H.needs(bill);
        const dial = m.kind === 'dial' && document.getElementById('dial-' + m.id), li = bill && document.querySelector(`#reforms li[data-id="${m.id}"]`);
        const node = dial ? dial.closest('.dial') : li, force = Math.max(1, Math.ceil(Math.abs(m.d) / top * 3));
        if (!n && node) node.classList.add(way === first ? 'hint-up' : 'hint-down');
        ul.append(el('li', {}, el('button', { type: 'button', onclick: () => { closeGuide(); if (node) { node.scrollIntoView({ block: 'center', behavior: 'smooth' }); node.classList.add('hint-up'); setTimeout(() => node.classList.remove('hint-up'), 2500); } } },
          el('b', { text: bill ? m.name : `${m.dir > 0 ? 'Raise' : 'Cut'} ${m.name[0].toLowerCase()}${m.name.slice(1)}`.replace('jobSeeker', 'JobSeeker') }),
          el('span', { class: 'force', 'aria-label': ['small', 'medium', 'big'][force - 1] + ' effect' }, ...[1, 2, 3].map(i => el('i', { class: i <= force ? 'on' : '' }))),
          bill && need > have ? el('small', { text: land ? `Needs ${need}% backing to pass` : `Needs ${need}% approval to pass` }) : null,
          m.costs.length ? el('small', { class: 'cost', text: 'Costs you: ' + m.costs.slice(0, 2).map(x => COST_WORDS[x.key][x.up ? 1 : 0]).join(', ') }) : null)));
      });
      body.append(ul);
    });
    // some bills take years, and a few turn around: building roads heats the economy before it cools it
    const far = all.filter(m => m.kind === 'bill'), most = Math.max(1e-9, ...all.map(m => Math.abs(m.later)));
    const slow = far.filter(m => Math.sign(m.later) === first && Math.abs(m.later) >= most * 0.2 && (Math.sign(m.d) !== first || Math.abs(m.later) > Math.abs(m.d) * 1.4))
      .sort((a, b) => Math.abs(b.later) - Math.abs(a.later)).slice(0, 3);
    if (slow.length) body.append(el('h4', { text: first > 0 ? 'Pushes it up by year six' : 'Brings it down by year six' }),
      el('p', { class: 'slow', text: slow.map(m => m.name + (Math.sign(m.d) === -first && Math.abs(m.d) >= top * 0.16 ? ' (the opposite at first)' : '')).join('. ') + '.' }));
    $('guideFoot').textContent = theirs ? 'You don\'t set this one, so it never counts against you.' : 'Squares and costs show the next two years, from where the economy is today.';
    const trade = noteButton('tradeoffs'); if (trade) $('guideFoot').append(' Why everything has a cost ', trade);
    box.hidden = false;
    const r = card.getBoundingClientRect(), w = Math.min(360, window.innerWidth - 20); box.style.width = w + 'px';
    const left = r.left - w - 10 > 0 ? r.left - w - 10 : Math.max(10, (window.innerWidth - w) / 2);
    box.style.left = left + 'px'; box.style.top = Math.max(10, Math.min(r.top - 20, window.innerHeight - box.offsetHeight - 10)) + 'px';
    $('guideClose').focus({ preventScroll: true });
  }
  $('hdi').addEventListener('click', e => { if (!e.target.closest('.notebtn')) openGuide(CHARTS[0], $('hdi')); });
  $('guideClose').addEventListener('click', closeGuide);
  document.addEventListener('click', e => { if (!$('guide').hidden && !e.target.closest('#guide,.chart,.hdi')) closeGuide(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeGuide(); });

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
  // The cash rate belongs to the Reserve Bank. It sits behind glass: one click cracks it
  // and says what it costs, a second breaks it. A new pane goes in every quarter.
  let glassBroken = false;
  function glassBox(input) {
    input.disabled = true;
    const sign = el('span', { class: 'sign' }, el('b', { text: 'Reserve Bank only' }), el('i', { text: 'Break glass to override' }));
    const pane = el('button', { class: 'glass', type: 'button', 'aria-label': 'The cash rate is behind glass. Break it to override the Reserve Bank' }, sign);
    pane.addEventListener('click', e => {
      if (!pane.classList.contains('cracked')) {
        pane.classList.add('cracked'); Sound.play('crack');
        const r = pane.getBoundingClientRect(), x = e.clientX ? e.clientX - r.left : r.width / 2, y = e.clientY ? e.clientY - r.top : r.height / 2;
        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); let d = '';
        for (let i = 0; i < 11; i++) {
          let px = x, py = y, an = i / 11 * 6.28 + Math.random() * 0.4; d += `M${x} ${y}`;
          for (let k = 0; k < 4; k++) { an += (Math.random() - 0.5) * 0.7; const l = 12 + Math.random() * 38; px += Math.cos(an) * l; py += Math.sin(an) * l; d += `L${px.toFixed(1)} ${py.toFixed(1)}`; }
        }
        const path = document.createElementNS('http://www.w3.org/2000/svg', 'path'); path.setAttribute('d', d); svg.append(path); pane.prepend(svg);
        sign.textContent = ''; sign.append(el('b', { text: 'This will cost you credibility' }), el('i', { text: 'Click again to break it' }));
        pane.setAttribute('aria-label', 'Overriding the Reserve Bank costs you credibility on inflation. Press again to break the glass');
      } else {
        glassBroken = true; Sound.play('smash'); input.disabled = false;
        const row = pane.parentElement; row.classList.replace('cased', 'smashed');
        for (let i = 0; i < 16; i++) {
          const sh = el('i', { class: 'shard' }), w = 8 + Math.random() * 20;
          sh.style.cssText = `left:${Math.random() * 94}%;top:${Math.random() * 70}%;width:${w}px;height:${w * (0.6 + Math.random())}px;--x:${(Math.random() - 0.5) * 120}px;--r:${(Math.random() - 0.5) * 540}deg;clip-path:polygon(${Math.random() * 50}% 0,100% ${Math.random() * 70}%,${Math.random() * 60}% 100%)`;
          row.append(sh); setTimeout(() => sh.remove(), 1000);
        }
        pane.remove(); input.focus({ preventScroll: true });
      }
    });
    return pane;
  }
  function renderDials() {
    const box = $('dials'); box.textContent = '';
    Object.keys(H.DIALS).forEach(key => {
      const d = H.dialOf(g, key), help = (land && land.dialHelp[key]) || DIAL_HELP[key];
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
      const glass = key === 'cash' && g.cbIndependent && !glassBroken && !g.gameOver ? glassBox(input) : null;
      box.append(el('div', { class: 'dial' + (glass ? ' cased' : key === 'cash' && glassBroken ? ' smashed' : '') },
        el('div', { class: 'dialrow' }, el('label', { for: 'dial-' + key, title: help(g) }, el('span', { text: d.label }), out), noteButton(key)),
        input, key === 'cash' ? el('p', { class: 'why', id: 'why-' + key, text: help(g) }) : el('span', { class: 'sr', id: 'why-' + key, text: help(g) }), glass));
    });
  }
  function fmtDial(key, v) { return key === 'cash' ? pct(v, 2) : key === 'tariff' ? Math.round(v) + '%' : pct(v); }
  // what parliament will let through at your approval (after the moves you've lined up)
  const support = () => H.backing(g) - H.costOf(g, draft) * (land ? 0.5 : 1);
  function renderPips() {
    const a = support();
    const job = H.jobSafety(g);
    $('pc').textContent = job.word; $('pc').className = job.level ? 'warn lv' + job.level : '';
    $('tagCapital').title = `Your own job: ${job.why}. A D or an F in December earns a warning, and so does a default, an uprising or runaway prices. The fourth ends your career.`;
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
      note.append(n ? mood : el('span', { class: 'hint', text: mood }));
    }
    $('btnNext').disabled = $('btnYear').disabled = !!g.pending || !!g.gameOver;
  }

  // what a bill does to your targets, read straight from its effects
  function billEffects(r) {
    const sum = {}; (r.mods || []).forEach(m => { if (m.per) sum[m.key] = (sum[m.key] || 0) + m.per * m.quarters; });
    const out = [], say = (v, d = 1) => (v > 0 ? '+' : '−') + Math.abs(v).toFixed(d);
    const cash = { billionaires: ['Budget +0.45%, then fading', true], 'gas-tax': ['Budget +0.35% a year', true], 'basic-income': ['Budget −1.5% a year', false], 'fast-rail': ['Budget −0.3% a year', false] }[r.id];
    if (cash) out.push(cash);
    if (Math.abs(sum.nairu) >= 0.05) out.push([`NAIRU ${say(sum.nairu)}`, sum.nairu < 0]);
    if (Math.abs(sum.productivity) >= 0.05) out.push([`Supply ${say(sum.productivity * 6)}%`, sum.productivity > 0]);      // roughly, after ten years
    if (r.id === 'migration-up') out.push(['Supply +6%', true], ['Skill gaps close', true], [g.flags.housing ? 'Rents up a bit' : 'Rents up', false]);
    if (r.id === 'migration-down') out.push(['Supply −6%', false], ['Jobs go unfilled', false], ['Rents ease', true]);
    if (land) { if (land.budget[r.id]) out.push(land.budget[r.id]); const cost = (r.mods || []).filter(m => m.add > 0 && m.quarters > 40).reduce((a, m) => a + m.add, 0); if (cost) out.push([`Budget −${cost}% a year`, false]); }
    const lim = { 'sovereign-fund': 10, gst: 5, politicise: -15, cbi: 15 }[r.id];
    if (lim) out.push([`Debt limit ${lim > 0 ? '+' : '−'}${Math.abs(lim)}`, lim > 0]);
    if (Math.abs(sum.tradeShift) >= 0.2) out.push([`Current account ${say(sum.tradeShift)}`, sum.tradeShift > 0]);
    if (r.id === 'super') out.push(['Real wages −2.4%', false], ['Budget cost', false]);
    const gap = (sum.inequality || 0) + ({ billionaires: -0.5, 'basic-income': -0.6 }[r.id] || 0); if (Math.abs(gap) >= 0.5) out.push([`Gini ${say(gap / 100, 2)}`, gap < 0]);
    if (['education', 'dental', 'infra'].includes(r.id)) out.unshift(['HDI up', true]);
    if (sum.carbonIntensity) out.push(['Emissions fall', true]);
    const by = H.BILL_CAMPS[r.id] || {};
    for (const [k, w] of ['treasury', 'unions', 'business'].map(k => [k, campName(k)])) if (Math.abs(by[k]) >= 8) out.push([`${w} ${by[k] > 0 ? 'happy' : 'angry'}`, by[k] > 0]);
    if (land) out.unshift(...land.chips(r));
    if (r.id === 'rent-freeze') out.unshift(['Rents down, then up', false]);
    if (r.id === 'minwage') out.unshift(['Low pay up', true], ['Prices up', false]);
    if (r.id === 'infra') out.push(['Prices up, then down', true]);
    else if (r.id === 'gst') out.push(['Prices jump once', false]);
    else if (['competition', 'labour-dereg', 'dereg-finance', 'tariff-cut', 'skills'].includes(r.id)) out.push(['Prices ease later', true]);
    if (Math.abs(sum.housePriceDrift) >= 0.2) out.push([sum.housePriceDrift < 0 ? 'Homes cheaper' : 'Homes dearer', sum.housePriceDrift < 0]);
    const v = H.voters(r);
    if (Math.abs(v) >= 1) out.unshift([v >= 2.5 ? 'Voters love it' : v > 0 ? 'Voters like it' : v <= -4 ? 'Voters hate it' : 'Voters grumble', v > 0]);
    return out;
  }
  const PLUMBING = ['float', 'peg', 'cbi', 'politicise'];   // rarely what you want first
  let billArea = '';      // which pile of bills you're looking through
  function renderReforms() {
    const box = $('reforms'), keep = box.scrollTop; box.textContent = '';
    const avail = H.availableReforms(g), have = support();
    const areas = [...new Set(avail.map(r => r.area))].sort(), bar = $('billsBar'); if (!areas.includes(billArea)) billArea = '';
    bar.textContent = ''; ['', ...areas].forEach(a => bar.append(el('button', { type: 'button', 'aria-pressed': String(a === billArea), onclick: () => { billArea = a; Sound.play('key'); renderReforms(); $('reforms').scrollTop = 0; const on = bar.querySelector('[aria-pressed="true"]'); if (on) on.focus({ preventScroll: true }); } }, a || 'All')));
    const passable = avail.filter(r => H.needs(r) <= have).length;
    $('billsNote').textContent = `${passable} of ${avail.length} would pass today`; const why = land && land.backing ? land.backing(g, Math.round(have), avail.length - passable) : null; $('backing').hidden = !why; $('backing').textContent = ''; if (why) $('backing').append(el('b', { text: why[0] }), ' ' + why[1], why[2] ? el('em', { text: ' ' + why[2] }) : '');
    $('billsNote').title = 'Supply figures are what the economy can make after ten years, compared with not passing the bill';
    H.REFORMS.filter(r => avail.includes(r) && (!billArea || r.area === billArea)).sort((a, b) => (H.needs(a) > have) - (H.needs(b) > have) || PLUMBING.includes(a.id) - PLUMBING.includes(b.id)).forEach(r => {
      const need = H.needs(r), short = have < need;
      const chips = el('p', { class: 'chips' }, ...billEffects(r).map(([t, good]) => el('span', { class: good ? 'good' : 'bad', text: t })));
      const b = el('button', { onclick: () => { const did = H.decide(g, s => H.enact(s, r.id)); Sound.play('small'); save(); render(); showFeed(r.name, null, did); },
        title: short ? land ? `Needs ${need}% backing. Half of it is your approval, half is what the planners think of you` : `Needs ${need}% approval to get through parliament` : H.voters(r) > 0 ? `Lifts approval by about ${H.voters(r)} points` : H.voters(r) < 0 ? `Costs about ${-H.voters(r)} points of approval` : 'Voters will not notice' },
        short ? `Needs ${need}%` : 'Pass it');
      b.disabled = short || !!g.gameOver || !!g.pending;
      box.append(el('li', { class: short ? 'short' : '', 'data-id': r.id }, el('b', {}, r.name, noteButton(r.id)), el('p', { text: r.blurb }), chips, b));
    });
    // passed bills go to the bottom of the pile
    H.REFORMS.filter(r => g.flags['done_' + r.id] && (!billArea || r.area === billArea)).forEach(r => box.append(el('li', { class: 'law' },
      el('b', { text: r.name }), el('span', { class: 'done', text: 'Law ' + g.flags['done_' + r.id] }))));
    box.scrollTop = keep;
  }

  // ---------- turns ----------
  function advance(quarters) {
    clearTimeout(feedTimer); $('feed').textContent = '';      // the last decision's results don't cover the next one
    campsWas = { ...g.camps };
    for (const k in draft) H.setDial(g, k, draft[k]);
    draft = {}; glassBroken = false; closeGuide();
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
    else if (!wasBoom && g.gap > 1.5) { Street.celebrate('confetti'); Sound.play('cheer'); }
  }
  function stamp() {
    const s = $('stampfx'); s.classList.remove('go'); void s.offsetWidth; s.classList.add('go');
  }
  // what the street needs to know
  // which tune: jazz when it's booming, calm when it's about right, blues in a slump, chaos in ruin
  function tuneFor(m) {
    if (g.pending && (H.EVENTS.find(e => e.id === g.pending.id) || {}).sober) return 'slump';
    if (g.unrest > 65 || m < -0.8) return 'ruin';      // the same reading that draws the street, so the two can't disagree
    return m > 0.35 ? 'boom' : m < -0.25 ? 'slump' : 'calm';
  }
  function moodOf(s) {
    const h = s.history, last = h[h.length - 1];
    const w = h.slice(-4);
    const r = { land: s.land, state: s, sober: !!(s.pending && (H.EVENTS.find(e => e.id === s.pending.id) || {}).sober), gap: s.gap, unemployment: s.unemployment, realWageGrowth: s.realWageGrowth || 0,
      inflation: last.inflationYoY, unrest: s.unrest, housing: Math.max(0, last.homes / 100 - 1.1),
      emissions: s.emissions, growth: w.reduce((a, x) => a + x.gdpGrowth, 0) / w.length };
    if (s.quarter === 0) { r.growth = s.land ? 6 : last.trend || 2; r.realWageGrowth = s.land ? 1.2 : 0; }      // nothing has been measured yet, so an ordinary day
    return r;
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
    $('endTitle').textContent = named(headline(o)); Face.draw($('endPic'), g.you && g.you.look); $('endWho').textContent = g.you ? g.you.name : 'The Treasurer';
    const years = (g.history[g.history.length - 1].t - g.history[0].t);
    const rv = g.reviews || [], marksAvg = rv.length ? rv.reduce((a, r) => a + r.months, 0) / rv.length : 0;
    const lost = g.govsLost || 0, verdict = (lost ? ` You outlasted ${lost} government${lost > 1 ? 's' : ''}.` : '') + (marksAvg < 1.8 && rv.length ? ' Few economists will miss you.'
      : marksAvg >= 3.9 ? ' Universities are already teaching your budgets.' : '');
    const sum = {}; rv.forEach(r => r.marks.forEach(x => { sum[x.key] = (sum[x.key] || 0) + x.mark / rv.length; }));
    press($('endPress'), Object.keys(sum).map(k => ({ key: k, mark: sum[k] })), 0.62, 1.15, 3);
    $('endText').textContent = `${o.text} You ran ${g.name} for ${years.toFixed(years % 1 ? 1 : 0)} years.${verdict}`;
    const avg = k => h.reduce((a, x) => a + x[k], 0) / Math.max(1, h.length);
    const stats = [
      ['Legacy', `${g.legacy}: ${H.rank(g.legacy).title}`],
      ['Your savings', money(g.purse)],
      ['World rank', `${place(H.rankOf(g, g.history[0]))} to ${place(H.rankOf(g))}`],
      ['Average unemployment', pct(avg('unemployment'))],
      ['Average inflation', pct(avg('inflationYoY'))],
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
        const by = { mean, max: a => Math.max(...a) }, rows = land ? land.history.map(([w, mk, rk, how]) => [w, pct(by[how](mine.map(x => x[mk]))), pct(by[how](real(rk)))]) : [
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
    if (o.title === 'Dismissed') return 'Economists show the Treasurer the door';
    if (o.title === 'Sacked') return 'Treasurer sacked before breakfast';
    if (o.title === 'Default') return 'Nation defaults on its debts';
    if (o.title === 'Hyperinflation') return 'Prices spiral, government falls';
    if (o.title === 'Uprising') return 'Mass protests topple government';
    return o.title;
  }
  $('btnAgain').addEventListener('click', () => { clearSave(g); showStart(); });
  $('btnLook').addEventListener('click', () => { $('ending').hidden = true; });
  $('btnShare').addEventListener('click', async () => {
    const o = g.gameOver;
    const text = `Hindsight: I ran ${g.name} from ${Math.round(g.history[0].t)} and finished as "${inWords(g.startId, H.rank(g.legacy).title)}" (legacy ${g.legacy}). ${place(H.rankOf(g))} in the world for human development, unemployment ${pct(g.unemployment)}, debt ${Math.round(g.debt)}% of GDP. ${location.href.split('#')[0]}`;
    try { await navigator.clipboard.writeText(text); $('shareNote').textContent = 'Copied. Paste it anywhere.'; }
    catch (e) { $('shareNote').textContent = text; }
  });

  // ---------- the walkthrough: Harriet shows you around ----------
  const TOUR_KEY = 'hindsight-tour-done';
  function tourDone() { try { return localStorage.getItem(land ? land.tourKey : TOUR_KEY) === '1'; } catch (e) { return false; } }
  function tourLines() {
    const st = STARTS.find(x => x.id === g.startId);
    const ghost = st && st.ghost;
    if (land) return land.tour(g, g.you ? g.you.name : 'Vice-Premier', st ? st.brief : '');
    return [
      [null, `Congratulations, ${g.you ? g.you.name.split(" ")[0] : "Treasurer"}. I'm Harriet Vance, head of the department. I've seen four Treasurers come and go from this office, so let me show you around before the cameras arrive.`],
      [null, "Here's where things stand. " + (st ? st.brief : '')],
      ['window', "That window is the most honest report you'll get. When the economy is strong the street fills up with shoppers and people dancing. When it's weak, shops board up, the line outside the jobs office grows and people sleep rough by campfires."],
      ['tagPurse', "The job is hard, and people won't always love you for it. We understand that, so we pay for results. Every December your year is marked. Hit the targets and the bonus is three months' pay; beat them and it's six. Some choices are ugly. If they're right for the economy, they'll be worth it."],
      ['dials', "This is your real job. Tax, spending, welfare and tariffs are yours to move. The Reserve Bank sets the cash rate. It's behind glass for a reason: you can break it and set the rate yourself, but markets will stop believing your promises on inflation."],
      ['ledger', "Start with human development at the top: how long people live, how much they learn and what they can afford. It ranks us against the world, and we count how fairly it's shared. Below it, the shaded band is the target. Click any number to see which levers and bills move it. The little ? is the syllabus note." + (ghost ? " The dashed red pencil is what really happened." : '')],
      ['reformcol', "Bills are the big moves, and they can shift the targets themselves. Labour reform lowers the unemployment rate you can live with; competition lifts trend growth. They take years to pay off, so don't leave them too late."],
      ['tagCapital', "This is how safe your own job is. You can be unpopular and still run a good economy, but only up to a point. A panel of economists marks every year. A D or an F earns a warning, a B or better wipes one off, and the fourth warning is the end."],
      ['papers', "Treasury, the unions and business all want something from you, and rarely the same thing. The bars show how each one feels. Let one get furious and it acts: strikes, companies leaving, a run on the banks. Fixing that usually upsets somebody else."],
      ['btnNext', "When you're happy, stamp it. Each stamp moves time on by three months. Telegrams arrive when something happens, and you'll need to answer them before you carry on."],
      ['tagElection', "One last thing. There's an election every three years. Lose it and the government goes, but you stay and work for whoever wins, starting with their promises. Voters can make your life hard. Only the economists can end it. Good luck, Treasurer."]
    ];
  }
  let tourI = 0, typing = 0, lines = [], dim = null;
  function startTour() {
    lines = tourLines(); tourI = 0;
    $('tour').hidden = false;
    if (!dim) dim = el('div', { class: 'tourdim' }, el('i'));
    document.body.append(dim); followSpot();
    drawPortrait();
    showLine();
    $('tourNext').focus();
  }
  // The dark is the shadow of a clear box laid over whatever is being talked about, so every section lights up
  // wherever it sits on the page. It is measured each frame because the page may still be scrolling.
  let lit = null, spotRun = 0;
  function followSpot() {
    cancelAnimationFrame(spotRun);
    const go = () => {
      if (!dim || !dim.isConnected) return;
      const hole = dim.firstChild, W = innerWidth, H1 = innerHeight; let [x, y, x1, y1] = [W / 2, -40, W / 2, -40];
      if (lit) {
        const r = lit.getBoundingClientRect(), pad = 6; [x, y, x1, y1] = [r.left - pad, r.top - pad, r.right + pad, r.bottom + pad];
        for (let n = lit.parentElement; n && n !== document.body; n = n.parentElement) if (/auto|scroll|hidden/.test(getComputedStyle(n).overflowY)) { const c = n.getBoundingClientRect(); y = Math.max(y, c.top - pad); y1 = Math.min(y1, c.bottom + pad); }
        x = Math.max(4, x); y = Math.max(4, y); x1 = Math.min(W - 4, x1); y1 = Math.min(H1 - 4, y1);
      }
      hole.style.cssText = `left:${x}px;top:${y}px;width:${Math.max(0, x1 - x)}px;height:${Math.max(0, y1 - y)}px`; hole.classList.toggle('on', !!lit);
      spotRun = requestAnimationFrame(go);
    };
    go();
  }
  function showLine() {
    const [target, text] = lines[tourI];
    const t = target && $(target);
    lit = t || null;
    if (t) { t.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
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
    clearInterval(typing); lit = null; $('tour').hidden = true; if (dim) dim.remove();
    try { localStorage.setItem(land ? land.tourKey : TOUR_KEY, '1'); } catch (e) {}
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
    on('spMug', P => { // the last Treasurer's coffee, still hot
      const dark = '#14100c', shade = '#8f9a98', mid = '#c6cec9', lit = '#eef1ea';
      P(dark, 20, 6, 6, 2); P(dark, 25, 7, 2, 9); P(dark, 20, 15, 6, 2); P(mid, 20, 7, 5, 2); P(shade, 24, 8, 2, 7); P(mid, 20, 14, 4, 2);   // handle
      P(dark, 1, 1, 20, 21); P(dark, 2, 22, 18, 1); P(mid, 2, 2, 18, 19); P(mid, 3, 21, 16, 1);
      P(lit, 3, 5, 5, 16); P('#ffffff', 4, 6, 1, 12); P(shade, 17, 5, 3, 16); P(shade, 4, 21, 15, 1);
      P(lit, 2, 1, 18, 1); P('#2a180f', 3, 2, 16, 3); P('#5f3b24', 4, 2, 10, 1); P('#7d5234', 5, 2, 4, 1); P(lit, 2, 5, 16, 1);                 // rim and coffee
      [[4, 9], [5, 9], [6, 10], [7, 11], [8, 10], [9, 10], [10, 12], [11, 13], [12, 12], [13, 14], [14, 16], [15, 17]].forEach(([x, y]) => P('#b23a2a', x, y, 1, 2));
      P('#b23a2a', 12, 18, 5, 1); P('#b23a2a', 16, 14, 1, 5);                                                                                // a chart, heading down
      P('#4a2d1a', 0, 23, 22, 2); P('#6d4528', 0, 23, 20, 1);                                                                                // coaster
    });
    on('spStamp', P => { // rubber stamp and its ink pad
      P('#1a1310', 12, 13, 18, 8); P('#3a2a1d', 12, 12, 18, 7); P('#8e2c20', 14, 13, 14, 4); P('#b23a2a', 15, 13, 9, 1);
      P('#7a4a2a', 3, 1, 6, 5); P('#a86a3e', 3, 1, 3, 4); P('#5a3620', 5, 6, 2, 6); P('#a86a3e', 4, 6, 1, 6); P('#5a3620', 0, 12, 12, 5); P('#7a4a2a', 0, 12, 11, 3); P('#b23a2a', 0, 17, 12, 2);
    });
  }
  drawDesk();
  // three wisps of steam, redrawn ten times a second while the desk is on screen
  function steam(t) {
    const c = $('spSteam'), x = c.getContext('2d'), H0 = c.height; x.clearRect(0, 0, c.width, H0);
    [[6, 0, 27], [11, 2.1, 36], [15, 4.4, 24]].forEach(([cx, ph, tall]) => {
      for (let y = 0; y < tall; y++) {
        const up = y / tall, puff = Math.sin(y * 0.33 - t * 2.1 + ph * 3) * 0.5 + 0.5, a = (1 - up) * (0.3 + 0.7 * puff);
        if (a < 0.14) continue;
        x.fillStyle = `rgba(255,240,216,${a > 0.6 ? 0.72 : a > 0.34 ? 0.5 : 0.28})`;
        x.fillRect(Math.round(cx + Math.sin(y * 0.2 - t * 1.3 + ph) * (0.6 + up * 3.4)), H0 - 1 - y, a > 0.6 ? 3 : 2, 1);
      }
    });
  }
  steam(1.2);
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) setInterval(() => { if (!document.hidden && !$('start').hidden) steam(performance.now() / 1000); }, 100);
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
    if (land) return land.portrait(P);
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
  // Aa: a size up for anyone who wants it, remembered on this device
  const bigText = on => { document.documentElement.classList.toggle('bigtext', on); document.querySelectorAll('.aabtn').forEach(b => b.setAttribute('aria-pressed', String(on))); };
  try { bigText(localStorage.getItem('hindsight-text') === 'big'); } catch (e) { /* no storage: normal size */ }
  document.querySelectorAll('.aabtn').forEach(b => b.addEventListener('click', () => {
    const on = !document.documentElement.classList.contains('bigtext'); bigText(on); Sound.play('small');
    try { localStorage.setItem('hindsight-text', on ? 'big' : 'normal'); } catch (e) { /* it lasts until you leave */ }
  }));
  document.querySelectorAll('.soundbtn').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); Sound.toggle(); soundLabel(); }));
  soundLabel();
  // browsers only allow sound after a click or key press
  ['pointerdown', 'pointerup', 'click', 'keydown'].forEach(t => document.addEventListener(t, () => Sound.wake(), { passive: true }));      // phones only allow sound once the finger lifts
  document.addEventListener('keydown', e => {
    if ($('game').hidden || e.target.closest('input, textarea') || e.metaKey || e.ctrlKey || e.altKey || !$('tour').hidden) return;
    if (!$('review').hidden) { if (e.key === 'n' || e.key === 'N') $('rvGo').click(); return; }
    if (g && g.pending && /^[1-4]$/.test(e.key)) { const b = document.querySelectorAll('#eventChoices button')[+e.key - 1]; if (b) b.click(); }
    else if ((e.key === 'n' || e.key === 'N') && !$('btnNext').disabled) $('btnNext').click();
    else if ((e.key === 'y' || e.key === 'Y') && !$('btnYear').disabled) $('btnYear').click();
  });

  showStart();
})();
