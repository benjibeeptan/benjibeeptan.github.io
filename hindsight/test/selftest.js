// Self-tests for the Hindsight engine. Run: node selftest.js
const H = require('../engine.js');
const { STARTS } = require('../starts.js');
let fails = 0;
const ok = (cond, msg) => { console.log((cond ? '  pass ' : '  FAIL ') + msg); if (!cond) fails++; };
const max = (a, k) => Math.max(...a.map(h => h[k]));
const min = (a, k) => Math.min(...a.map(h => h[k]));
const at = (s, y, q) => s.history.find(h => h.year === y && h.q === q);
const noElections = s => { s.regime = 'test'; return s; };

// A plain lab country with no random events, for clean experiments.
const LAB = { id: 'lab', decks: [], state: { name: 'Lab', year: 2000, q: 1, endYear: 2012 } };
function lab(patch = {}, seed = 3) {
  const s = noElections(H.newGame(LAB, { seed }));
  Object.assign(s, patch);
  return s;
}
function run(s, n, each) { for (let i = 0; i < n && !s.gameOver; i++) { if (each) each(s, i); H.step(s); if (s.pending) H.choose(s, 0); } return s; }
function avg(nSeeds, make) { // average a path over seeds to wash out noise
  const runs = Array.from({ length: nSeeds }, (_, i) => make(i + 1).history);
  return runs[0].map((_, j) => {
    const o = {}; for (const k in runs[0][j]) o[k] = runs.reduce((a, r) => a + r[j][k], 0) / nSeeds; return o;
  });
}

console.log('\n1. Quiet world: a lab country left alone stays near balance');
{
  const h = avg(20, seed => run(lab({}, seed), 48));
  const last = h.slice(-8);
  ok(Math.abs(last.reduce((a, x) => a + x.inflation, 0) / 8 - 2.5) < 0.8, 'inflation settles near the 2.5% target');
  ok(Math.abs(last.reduce((a, x) => a + x.unemployment, 0) / 8 - 4.8) < 0.8, 'unemployment settles near the natural rate');
  ok(Math.abs(last.reduce((a, x) => a + x.gap, 0) / 8) < 1, 'output gap averages near zero');
}

console.log('\n2. Levers move things the right way (20-seed averages, 8 quarters on)');
{
  const base = avg(20, s => run(lab({}, s), 12));
  const tight = avg(20, s => { const g = lab({ cbIndependent: false }, s); g.cash = 6; return run(g, 12, x => { x.cash = 6; }); });
  const loose = avg(20, s => run(lab({ govSpend: 23 }, s), 12));
  const taxUp = avg(20, s => run(lab({ taxRate: 31 }, s), 12));
  const q = 8;
  ok(tight[q].inflation < base[q].inflation - 0.3, `higher cash rate lowers inflation (${tight[q].inflation.toFixed(2)} vs ${base[q].inflation.toFixed(2)})`);
  ok(tight[q].unemployment > base[q].unemployment + 0.2, 'higher cash rate raises unemployment');
  ok(tight[q].fx > base[q].fx + 3, 'higher cash rate lifts the currency');
  ok(loose[q].gap > base[q].gap + 0.5, 'more spending lifts output');
  ok(loose[q].debt > base[q].debt + 2, 'more spending adds to debt');
  ok(taxUp[q].gap < base[q].gap && taxUp[q].debt < base[q].debt, 'higher taxes cool output and cut debt');
  const boomTot = avg(20, s => { const g = lab({}, s); g.tot = 125; return run(g, 12); });
  ok(loose[q].cab < base[q].cab, `a spending boom sucks in imports (current account ${loose[q].cab.toFixed(2)} vs ${base[q].cab.toFixed(2)})`);
  ok(boomTot[2].cab > base[2].cab + 0.5, `high export prices lift the current account (${boomTot[2].cab.toFixed(2)} vs ${base[2].cab.toFixed(2)})`);
  ok(tight[q].cab < base[q].cab + 0.3 || tight[q].fx > base[q].fx, 'a high cash rate lifts the dollar, which hurts exports');
}

console.log('\n3. 1973 oil shock: stagflation, worse when nobody trusts the central bank');
{
  const shock = (cred, independent) => avg(20, seed => {
    const s = lab({ credibility: cred, cbIndependent: independent, cash: 5, inflation: 4, expInflation: 4 }, seed);
    s.scripted = [{ id: 'oil73', year: 2000, q: 2 }]; s.decks = [];
    return run(s, 20, x => { if (!independent) x.cash = 5; });
  });
  const lowTrust = shock(0.15, false), highTrust = shock(0.8, true);
  ok(max(lowTrust, 'inflationYoY') > 7, `inflation jumps (peak ${max(lowTrust, 'inflationYoY').toFixed(1)}%)`);
  ok(max(lowTrust, 'unemployment') > 5.3, `unemployment rises too (peak ${max(lowTrust, 'unemployment').toFixed(1)}%)`);
  ok(lowTrust[16].inflation > highTrust[16].inflation + 1, `inflation sticks with low trust (${lowTrust[16].inflation.toFixed(1)} vs ${highTrust[16].inflation.toFixed(1)} after 4 years)`);
}

console.log('\n4. 2008 global financial crisis: rate cuts and stimulus soften the blow');
{
  const gfc = (stim) => avg(20, seed => {
    const s = lab({ cash: 7, commodityShare: 0.35 }, seed);
    s.scripted = [{ id: 'gfc', year: 2000, q: 3 }];
    return run(s, 16, (x, i) => { if (stim && i === 3) { x.mods.push({ key: 'govSpend', add: 2.5, quarters: 6, delay: 0 }); } });
  });
  const none = gfc(false), stim = gfc(true);
  ok(max(none, 'unemployment') - none[0].unemployment > 0.8, `unemployment rises (+${(max(none, 'unemployment') - none[0].unemployment).toFixed(1)} pts)`);
  ok(min(none, 'cash') < 4.5, `central bank cuts hard (low ${min(none, 'cash').toFixed(2)}%)`);
  ok(min(none, 'fx') < 93, `currency falls (low ${min(none, 'fx').toFixed(0)})`);
  ok(max(stim, 'unemployment') < max(none, 'unemployment'), `stimulus lowers the unemployment peak (${max(stim, 'unemployment').toFixed(1)} vs ${max(none, 'unemployment').toFixed(1)})`);
}

console.log('\n5. COVID replay (Australia 2020) against what really happened');
{
  const g = STARTS.find(x => x.id === 'aus2020');
  const play = (choice) => avg(20, seed => {
    const s = noElections(H.newGame(g, { seed }));
    s.decks = ['history']; s.endYear = 2025;
    return H.fastForward(s, 30, (st, p) => p.id === 'covid' ? choice : 0);
  });
  const full = play(0), tight = play(2);
  const q2 = full.findIndex(h => h.year === 2020 && h.q === 2);
  ok(full[q2].gdpGrowth < -15, `output collapses in mid 2020 (${full[q2].gdpGrowth.toFixed(0)}% annualised; real: about -25%)`);
  ok(max(full, 'unemployment') > 6 && max(full, 'unemployment') < 8.5, `unemployment peaks near the real 7% (${max(full, 'unemployment').toFixed(1)}%)`);
  ok(max(tight, 'unemployment') > max(full, 'unemployment'), `no JobKeeper means more unemployment (${max(tight, 'unemployment').toFixed(1)}%)`);
  const y22 = full.filter(h => h.year === 2022);
  ok(max(y22, 'inflationYoY') > 4, `inflation surge in 2022 (peak ${max(y22, 'inflationYoY').toFixed(1)}%; real 7.8%)`);
  ok(min(y22, 'unemployment') < 4.8, `jobs boom by 2022 (low ${min(y22, 'unemployment').toFixed(1)}%; real 3.5%)`);
  ok(full.find(h => h.year === 2021).debt > 35, 'debt jumps after COVID spending');
  ok(min(full.filter(h => h.year === 2020), 'cash') < 0.3, 'cash rate cut to the floor in 2020');
}

console.log('\n6. Long runs to 2040 stay sane (40 seeds, both starts, no elections)');
for (const id of ['aus2020', 'today']) {
  const g = STARTS.find(x => x.id === id);
  let bad = 0, crashes = 0, scores = [], debts = [], events = 0;
  for (let seed = 1; seed <= 40; seed++) {
    const s = noElections(H.newGame(g, { seed }));
    try { H.fastForward(s, 120, () => 0); } catch (e) { crashes++; console.log(e); continue; }
    const h = s.history;
    if (h.some(x => Object.values(x).some(v => typeof v === 'number' && !isFinite(v)))) bad++;
    if (max(h, 'unemployment') > 20 || max(h, 'inflationYoY') > 25 || min(h, 'inflationYoY') < -5) bad++;
    if (Math.abs(max(h, 'cab')) > 12 || min(h, 'nfl') < -20 || max(h, 'nfl') > 120) bad++;
    scores.push(s.gameOver ? s.gameOver.score : 0); debts.push(h[h.length - 1].debt);
    events += s.log.filter(l => l.event).length;
  }
  const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
  ok(crashes === 0, `${id}: no crashes`);
  ok(bad === 0, `${id}: no runaway numbers (${bad} bad runs)`);
  ok(scores.every(x => x > 0), `${id}: every run reaches 2040`);
  console.log(`       score avg ${mean(scores).toFixed(1)} (min ${Math.min(...scores).toFixed(0)}, max ${Math.max(...scores).toFixed(0)}), end debt avg ${mean(debts).toFixed(0)}% of GDP, ${(events / 40).toFixed(1)} events a game`);
}

console.log('\n7. Long careers: most last, and good ones leave more behind');
{
  const g = STARTS.find(x => x.id === 'today');
  let passiveLegacy = 0, smartLegacy = 0, passiveSurvive = 0, smartSurvive = 0, smartTerms = 0;
  for (let seed = 1; seed <= 40; seed++) {
    const p = H.newGame(g, { seed }); H.fastForward(p, 120, () => 0);
    passiveLegacy += p.legacy / 40;
    if (p.gameOver.title === 'Made it') passiveSurvive++;
    const s = H.newGame(g, { seed });
    while (!s.gameOver) {
      // a sensible player: well-evidenced reforms as soon as parliament will pass them, one a quarter, and a tax rise only while the deficit is large
      for (const id of [['housing', 'competition', 'infra', 'renewables', 'education'].find(id => H.availableReforms(s).some(r => r.id === id))])
        if (s.approval > 46 && H.availableReforms(s).some(r => r.id === id)) H.enact(s, id);
      if (s.debt > 45 && s.deficit > 3 && s.approval > 50) H.setDial(s, 'taxRate', s.taxRate + 0.5);
      H.step(s);
      while (s.pending) {      // picks whatever helps the camps that like them least
        const value = c => Object.entries(c.camps || {}).reduce((a, [k, v]) => a + v * (s.camps[k] < 40 ? 2.5 : s.camps[k] < 55 ? 1.2 : 0.6), 0), v = s.pending.choices.map(value);
        H.choose(s, v.indexOf(Math.max(...v)));
      }
    }
    smartLegacy += s.legacy / 40;
    if (s.gameOver.title === 'Made it') smartSurvive++;
    smartTerms += s.log.filter(l => /Re-elected/.test(l.text)).length;
  }
  console.log(`       do-nothing reaches 2040: ${passiveSurvive}/40, sensible player: ${smartSurvive}/40 (avg ${(smartTerms / 40).toFixed(1)} wins)`);
  // surviving is meant to be likely, so players see the downturns through: skill shows in the legacy
  ok(smartSurvive >= 24, 'a sensible player usually sees it through to 2040');
  ok(smartLegacy > passiveLegacy * 1.15, `and leaves a bigger legacy: ${smartLegacy.toFixed(0)} against ${passiveLegacy.toFixed(0)}`);
}

console.log('\n8. Parliament: big reforms need approval, small moves are free');
{
  const s = noElections(H.newGame(STARTS.find(x => x.id === 'today'), { seed: 2 }));
  s.approval = 35;
  ok(!H.enact(s, 'carbon').ok, 'a big reform fails below 45% approval');
  ok(H.setDial(s, 'govSpend', s.govSpend + 2).ok, 'dials can always be moved');
  s.approval = 60; const before = s.approval;
  ok(H.enact(s, 'carbon').ok && s.approval < before, 'it passes with enough support, and costs some approval');
}

console.log('\n9. Saves round-trip exactly');
{
  const g = STARTS.find(x => x.id === 'today');
  const a = H.newGame(g, { seed: 11 }); H.fastForward(a, 10, () => 0);
  const b = H.load(H.save(a));
  H.fastForward(a, 20, () => 1); H.fastForward(b, 20, () => 1);
  ok(JSON.stringify(a.history) === JSON.stringify(b.history), 'a loaded save replays the same future');
}

console.log('\n10. A save from before the trade and HDI updates repairs itself');
{
  const st = STARTS.find(x => x.id === 'aus2020');
  const a = noElections(H.newGame(st, { seed: 3 })); H.fastForward(a, 9, () => 0);
  const old = JSON.parse(H.save(a));
  const newer = ['nfl', 'cab', 'usdPer100', 'usd', 'tradeBal', 'cpi', 'lifeExp', 'meanSchool', 'expSchool', 'gni', 'startGni', 'hdiPace', 'potentialGrowth', 'worldIndex', 'fxSlow', 'gdpShare', 'exportShare', 'wealthShare', 'startTrade', 'purse', 'legacy', 'reviews', 'awards', 'streaks', 'pledge', 'bulletins'];
  newer.forEach(k => delete old[k]); delete old.home.nfl; delete old.home.tradeBal;
  old.history.forEach(r => ['cab', 'nfl', 'tradeBal', 'usd', 'tot', 'nairu', 'trend', 'rule', 'hdi', 'homes', 'debtLimit', 'emissionsMt', 'growth4', 'hits', 'fair', 'gdpShare', 'exportShare', 'wealthShare', 'rating'].forEach(k => delete r[k]));
  const finite = s => s.history.every(r => Object.values(r).every(v => typeof v === 'string' || (typeof v === 'number' && isFinite(v)))) && ['approval', 'gap', 'nfl', 'cab', 'fx', 'cpi', 'lifeExp', 'gni'].every(k => isFinite(s[k]));
  const b = H.load(JSON.stringify(old), st.state); H.setDial(b, 'taxRate', 22); H.setDial(b, 'govSpend', 26);
  H.fastForward(b, 12, () => 0);
  ok(finite(b), 'old save plays on with no bad numbers after big budget moves');
  // the older bug had already turned most of the save into nulls
  ['approval', 'gap', 'unemployment', 'inflation', 'fx', 'cash', 'debt', 'emissions'].forEach(k => { old[k] = null; });
  const r0 = old.history[old.history.length - 1];
  old.history.push(Object.fromEntries(Object.keys(r0).map(k => [k, k === 't' ? r0.t + 0.25 : k === 'year' || k === 'q' ? r0[k] : null])));
  const c = H.load(JSON.stringify(old), st.state); H.fastForward(c, 12, () => 0);
  ok(finite(c), 'a save already full of NaN recovers from its last good quarter');
}

console.log('\n11. Targets and the HDI');
{
  const st = STARTS.find(x => x.id === 'today');
  const s = noElections(H.newGame(st, { seed: 5 }));
  ok(Math.abs(H.hdi(s) - 0.961) < 0.003, `HDI starts near the UN's 0.961 (${H.hdi(s).toFixed(3)})`);
  ok(Math.abs(H.hdi(STARTS.find(x => x.id === 'aus2020').state) - 0.951) < 0.003, 'and near 0.951 in 2020');
  const poor = H.hdi({ lifeExp: 64, meanSchool: 5, expSchool: 9, gni: 3000 });
  ok(poor > 0.4 && poor < 0.65, `a poor new country starts far lower (${poor.toFixed(3)})`);
  const run = ids => { let n = 0, d = 0, t = 0; for (let k = 1; k <= 20; k++) { const g = noElections(H.newGame(st, { seed: k })); g.approval = 90; ids.forEach(id => { g.approval = 90; H.enact(g, id); }); H.fastForward(g, 24, () => 0); const r = g.history[g.history.length - 1]; n += r.nairu / 20; d += r.debtLimit / 20; t += r.trend / 20; } return { n, d, t }; };
  const none = run([]), jobs = run(['labour-dereg', 'skills']), money = run(['gst', 'competition']);
  ok(jobs.n < none.n - 0.6, `labour reforms lower full employment (${none.n.toFixed(1)}% to ${jobs.n.toFixed(1)}%)`);
  ok(money.d > none.d && money.t > none.t + 0.2, 'tax and competition reform lift the debt limit and trend growth');
  const g = noElections(H.newGame(st, { seed: 9 })); H.fastForward(g, 40, () => 0);
  const hs = g.history.map(r => r.hdi);
  ok(Math.max(...hs) - Math.min(...hs) < 0.03, `Australia's HDI barely moves in ten years (${hs[0].toFixed(3)} to ${hs[hs.length - 1].toFixed(3)})`);
}

console.log('\n12. Doing the job well pays, whatever voters think');
{
  const st = STARTS.find(x => x.id === 'today');
  const play = (ids, seed, tweak) => { const g = noElections(H.newGame(st, { seed })); g.approval = 90;
    ids.forEach(id => { g.approval = 90; H.enact(g, id); }); if (tweak) tweak(g); H.fastForward(g, 40, () => 1); return g; };
  const mean = f => { let t = 0; for (let k = 1; k <= 20; k++) t += f(k) / 20; return t; };
  const good = ['education', 'infra', 'competition', 'skills', 'dental', 'gst'], fund = g => H.setDial(g, 'taxRate', g.taxRate + 2.5);
  const wreck = g => { H.setDial(g, 'govSpend', 12); H.enact(g, 'politicise'); H.setDial(g, 'cash', 0); };
  const rank = g => H.rankOf(g);
  ok(mean(k => play(good, k, fund).purse) > mean(k => play([], k).purse), 'a reformer earns more than a do-nothing Treasurer');
  ok(mean(k => play(good, k, fund).legacy) > mean(k => play([], k).legacy) + 60, 'and leaves a bigger legacy');
  ok(mean(k => rank(play(good, k, fund))) < mean(k => rank(play([], k))) - 1, 'and climbs the world table');
  ok(mean(k => rank(play([], k, wreck))) > mean(k => rank(play([], k))) + 1, 'gutting services and printing money drops the country down it');
  const g = play([], 4);
  ok(g.reviews.length === 10 && g.reviews.every(r => r.months >= 0 && r.months <= 6 && r.marks.length === 7), 'one review a year, bonus between 0 and 6 months');
  const start = H.newGame(STARTS[0], { seed: 1 }), t = H.newGame(st, { seed: 1 });
  ok(H.rankOf(t) >= 7 && H.rankOf(t) <= 10, `Australia starts 2027 near its real 8th place (${H.rankOf(t)})`);
  ok(Math.abs(t.history[0].fair - 0.880) < 0.01, `inequality takes the HDI to about 0.880 (${t.history[0].fair.toFixed(3)})`);
  const a = noElections(H.newGame(st, { seed: 6 })), b = noElections(H.newGame(st, { seed: 6 })); H.fastForward(a, 4, () => 1); H.fastForward(b, 4, () => 1);
  b.inflation += 6; b.expInflation += 3; b.credibility = 0.2; H.step(a); if (a.pending) H.choose(a, 1); H.step(b); if (b.pending) H.choose(b, 1);
  H.fastForward(a, 4, () => 1); H.fastForward(b, 4, () => 1);
  ok(b.realWage < a.realWage && H.hdi(b) < H.hdi(a), 'a burst of inflation cuts real wages and pulls the HDI down');
}

console.log('\n13. The three camps, and the road to ruin');
{
  const pick = (s, k) => { let b = 0, bv = -1e9; s.pending.choices.forEach((c, i) => { const v = (c.camps || {})[k] || 0; if (v > bv) { bv = v; b = i; } }); return b; };
  const balance = s => { let b = 0, bv = -1e9; s.pending.choices.forEach((c, i) => { let v = 0; for (const k in c.camps || {}) v += c.camps[k] * (s.camps[k] < 40 ? 2.5 : s.camps[k] < 55 ? 1.2 : 0.6); if (v > bv) { bv = v; b = i; } }); return b; };
  const ruined = how => { let n = 0; for (let k = 1; k <= 30; k++) { const s = H.newGame(STARTS[k % 2], { seed: k }); let hit = 0, on = 0; while (!s.gameOver) { H.step(s); on = s.unrest > 65 ? on + 1 : 0; if (on >= 2) hit = 1; /* one bad night is news, two quarters is ruin */ if (s.pending) H.choose(s, how(s)); } n += hit; } return n; };
  const t = ruined(s => pick(s, 'treasury')), b = ruined(balance);
  ok(t >= 15, `always siding with the Treasury usually ends in ruin (${t}/30)`);
  ok(b <= 5, `keeping all three on side usually avoids it (${b}/30)`);
  const s = noElections(H.newGame(STARTS[0], { seed: 2 })); H.fastForward(s, 8, () => 1);
  const before = JSON.stringify(s), m = H.whatMoves(s, 'realWage');
  ok(JSON.stringify(s) === before, 'asking what moves a number changes nothing');
  ok(m.find(x => x.id === 'minwage').d > 0, 'the model says a higher minimum wage lifts real wages');
  ok(H.whatMoves(s, 'inflationYoY', 2).find(x => x.id === 'minwage').d > 0, 'and pushes prices up');
  ok(H.whatMoves(s, 'unemployment').find(x => x.id === 'govSpend' && x.dir === 1).d < 0, 'and that spending cuts unemployment');
  s.approval = 60; H.enact(s, 'minwage'); ok(!H.availableReforms(s).some(r => r.id === 'minwage'), 'the minimum wage can go up once a year');
  const o = JSON.parse(H.save(s)); delete o.camps; delete o.crisis; delete o.patience; H.repair(o, STARTS[0].state); if (o.pending) H.choose(o, 0); H.step(o);
  ok(o.camps && o.camps.unions > 0 && isFinite(o.unrest), 'saves from before the camps still load');
  const q = H.newGame(STARTS[1], { seed: 3 }); q.nextElection = 2099; q.snap = true; q.approval = 20; H.step(q);
  ok(!q.gameOver && q.pending && q.pending.id === 'newgov' && /thrown out/.test(q.pending.title), 'losing a snap election changes the government, not the Treasurer');
}

console.log('\n14. What voters think, and what reform does to prices');
{
  const s = noElections(H.newGame(STARTS[0], { seed: 4 })); H.fastForward(s, 6, () => 1);
  const copy = () => JSON.parse(JSON.stringify(s)), after = (id, n, key) => { const c = copy(); c.approval = 60; if (id) H.enact(c, id); for (let i = 0; i < n; i++) { H.step(c); c.pending = null; } return key(c); };
  for (const id of ['dental', 'education', 'infra', 'minwage', 'renewables']) { const c = copy(); c.approval = 60; H.enact(c, id); ok(c.approval > 60, `${id} is popular the day it passes`); }
  for (const id of ['dental', 'education']) ok(after(id, 4, c => c.approval) > after(null, 4, c => c.approval), `${id} still helps a year on`);
  for (const id of ['gst', 'privatise', 'carbon', 'labour-dereg']) { const c = copy(); c.approval = 60; H.enact(c, id); ok(c.approval < 57, `${id} costs you`); }
  ok(H.REFORMS.every(r => isFinite(H.voters(r))), 'every bill has a voter verdict');
  const m = H.whatMoves(s, 'inflationYoY'), of = id => m.find(x => x.id === id);
  for (const id of ['competition', 'labour-dereg', 'dereg-finance', 'skills']) ok(of(id).later < -0.02 && of(id).later > -0.8, `${id} eases prices by year six (${of(id).later.toFixed(2)})`);
  ok(of('infra').d > 0 && of('infra').later < 0, 'infrastructure heats prices first and cools them later');
}

console.log('\n15. Migration and aggregate supply');
{
  const base = noElections(H.newGame(STARTS[1], { seed: 2 })); H.fastForward(base, 4, () => 1);
  const go = (id, n) => { const c = JSON.parse(JSON.stringify(base)); c.dry = true; c.approval = 60; if (id) ok(H.enact(c, id).ok, id + ' passes'); for (let i = 0; i < n; i++) H.step(c); return c.history[c.history.length - 1]; };
  const no = go(null, 40), up = go('migration-up', 40), cut = go('migration-down', 40), up1 = go('migration-up', 4), no1 = go(null, 4);
  ok(up.supply > no.supply * 1.03 && cut.supply < no.supply * 0.97, `more migrants, more supply (${(up.supply / no.supply * 100 - 100).toFixed(1)}% after ten years)`);
  ok(up.gdpPerHead > no.gdpPerHead && cut.gdpPerHead < no.gdpPerHead, `and a little more per person (${(up.gdpPerHead / no.gdpPerHead * 100 - 100).toFixed(1)}%)`);
  ok(up.debt < no.debt && cut.debt > no.debt, 'cutting migration leaves more debt');
  ok(up.unemployment <= no.unemployment + 0.05 && cut.unemployment >= no.unemployment - 0.05, 'migrants do not cost jobs');
  ok(Math.abs(up.inflationYoY - no.inflationYoY) < 0.3 && Math.abs(up1.inflationYoY - no1.inflationYoY) < 0.3, 'inflation barely moves either way');
  ok(up.homes > no.homes, 'homes get dearer unless you build');
  ok(H.target(base, 'supply', { ...no, supply: 100 }).status === 'low', 'supply that stops growing is off target');
  const old = JSON.parse(JSON.stringify(base)); old.history.forEach(r => delete r.supply); delete old.home.popGrowth; delete old.home.productivity; H.repair(old, STARTS[1].state);
  ok(old.history.every(r => isFinite(r.supply)) && Math.abs(old.history[0].supply - 100) < 0.5, 'older saves get their supply line rebuilt');
}

console.log('\n16. The current account, and what it costs');
{
  const base = noElections(H.newGame(STARTS[1], { seed: 2 })); H.fastForward(base, 4, () => 1);
  const go = tweak => { const c = JSON.parse(JSON.stringify(base)); c.dry = true; c.approval = 60; if (tweak) tweak(c); for (let i = 0; i < 24; i++) H.step(c); return c.history[c.history.length - 1]; };
  const no = go(), sup = go(c => H.enact(c, 'super')), exp = go(c => H.enact(c, 'exporters')), cut = go(c => { c.govSpend -= 1; }), all = go(c => { c.approval = 90; H.enact(c, 'super'); c.approval = 90; H.enact(c, 'exporters'); });
  ok(sup.cab > no.cab + 0.6 && sup.realWage < no.realWage - 1.5, `super lifts the current account ${(sup.cab - no.cab).toFixed(1)} points and costs ${(no.realWage - sup.realWage).toFixed(1)}% of pay`);
  ok(exp.cab > no.cab + 0.4 && exp.debt > no.debt, 'export industries help, and cost the budget');
  ok(cut.cab > no.cab + 0.3 && cut.debt < no.debt, 'a tighter budget helps too');
  ok(all.nfl < no.nfl - 3, 'together they bring foreign debt down');
  const m = H.whatMoves(base, 'cab');
  ok(m.find(x => x.id === 'super').costs.some(c => c.key === 'realWage'), 'the guide names what super costs');
  ok(m.find(x => x.id === 'govSpend' && x.dir === -1).costs.some(c => c.key === 'unemployment'), 'and what cutting spending costs');
}

console.log('\n17. The economists, the news, and staying in the job');
{
  const N = require('../news.js');
  const ids = H.EVENTS.map(e => e.id); ok(new Set(ids).size === ids.length, 'every event id is unique');
  ok(N.EVENTS.every(e => e.title && e.text && e.choices.length > 1 && e.choices.every(c => c.label && c.hint && c.effects)), `${N.EVENTS.length} news stories, each with real choices`);
  const known = new Set(Object.keys(H.newGame(STARTS[1], { seed: 1 })).concat('tradeShift', 'techBoost', 'breaks')), keys = [];
  H.EVENTS.concat(N.WIRE.map(w => ({ effects: w.effects }))).forEach(e => [e.effects].concat((e.choices || []).map(c => c.effects)).filter(Boolean).forEach(f => { (f.mods || []).forEach(m => keys.push(m.key)); Object.keys(f.add || {}).forEach(k => keys.push(k)); }));
  ok(keys.every(k => known.has(k)), 'every effect lands on a number that exists: ' + (keys.filter(k => !known.has(k)).join(', ') || 'yes'));
  // every choice of every event, played once, leaves a sane country
  let sane = 0, all = 0;
  for (const e of H.EVENTS) if (e.choices) for (let i = 0; i < e.choices.length; i++) {
    const s = H.newGame(STARTS[1], { seed: 9 }); H.step(s); s.lastElection = { tpp: 47 }; if (s.pending) H.choose(s, 0);
    s.pending = { id: e.id, title: e.title, text: '', choices: e.choices }; H.choose(s, i);
    for (let q = 0; q < 6 && !s.gameOver; q++) { H.step(s); if (s.pending) H.choose(s, 0); }
    all++; if (['inflation', 'gap', 'debt', 'fx', 'cab', 'approval', 'realWage', 'potential'].every(k => isFinite(s[k])) && s.inflation < 40 && s.unemployment < 20) sane++; else console.log('   odd:', e.id, i, s.inflation, s.unemployment);
  }
  ok(sane === all, `all ${all} choices leave a sane country`);
  const ends = {}; let wires = 0, qs = 0, tel = 0;
  for (let k = 1; k <= 30; k++) { const s = H.newGame(STARTS[k % 2], { seed: k }); while (!s.gameOver) { H.step(s); qs++; if (s.wire) wires++; while (s.pending) { tel++; H.choose(s, k % s.pending.choices.length); } } ends[s.gameOver.title] = (ends[s.gameOver.title] || 0) + 1; }
  ok(!ends['Lost the election'] && !ends.Sacked, 'voters never end a game: ' + JSON.stringify(ends));
  ok(wires / qs > 0.95 && tel / qs > 0.6, `a headline every quarter, and ${(tel / qs * 4).toFixed(1)} decisions a year`);
  const bad = H.newGame(STARTS[1], { seed: 5 }); let warned = 0, n = 0; bad.govSpend += 9; bad.transfers += 8;
  while (!bad.gameOver && n++ < 90) { H.step(bad); while (bad.pending) { if (/^panel/.test(bad.pending.id)) warned++; H.choose(bad, bad.pending.choices.length - 1); } }
  ok(bad.gameOver.title === 'Dismissed' && warned >= 2, `a reckless Treasurer is warned (${warned}), then dismissed in ${bad.year}`);
  const u = H.newGame(STARTS[1], { seed: 5 }); H.step(u); u.pending = null; u.unrest = 100; u.camps.unions = 0; u.approval = 10; H.step(u); ok(!u.gameOver && u.strikes >= 1 && u.pending && u.pending.id === 'uprising', 'an uprising is a warning you live through');
  const good = H.newGame(STARTS[1], { seed: 5 }); good.strikes = 0; ok(H.jobSafety(good).word === 'Safe' && (good.strikes = 3, H.jobSafety(good).word === 'Last warning'), 'the job tag counts warnings');
}

console.log('\n18. What the playtest bots found, fixed');
{
  const go = (tweak, n, seeds = 16) => avg(seeds, k => { const s = H.newGame(STARTS[1], { seed: k }); s.dry = true; H.step(s); if (tweak) tweak(s); for (let i = 0; i < n; i++) H.step(s); return s; });
  const base = go(null, 40), end = h => h[h.length - 1];
  const tar = go(s => H.setDial(s, 'tariff', 17), 40), yr = tar[6].inflationYoY - base[6].inflationYoY, late = end(tar).inflationYoY - end(base).inflationYoY;
  ok(yr > 0.4 && late < 0.2, `a tariff lifts prices once (${yr.toFixed(1)} points in year one, ${late.toFixed(1)} ten years on)`);
  ok(end(tar).supply < end(base).supply - 1 && Math.abs(end(tar).cab - end(base).cab) < 0.6, 'it makes the country poorer and barely moves the current account');
  ok(end(tar).debt < end(base).debt, 'but it does raise money');
  const boom = go(s => { s.tot += 20; }, 3); ok(end(boom).usd / base[4].usd > 1.04, `dearer exports lift the dollar (${((end(boom).usd / base[4].usd - 1) * 100).toFixed(0)}%)`);
  const rich = go(s => H.setDial(s, 'govSpend', s.govSpend + 3), 40); ok(rich[9].gap > base[9].gap + 1 && end(rich).gap < base[40].gap + 0.75, 'spending fires up demand at first, then higher rates crowd most of it out');
  ok(base[40].trend > 1.5 && base[40].trend < 2.4, `trend growth is near the RBA's 2% (${base[40].trend.toFixed(1)}%)`);
  ok(end(base).emissionsMt < base[0].emissionsMt * 0.95, 'emissions drift down on their own, too slowly for the target');
  const y = []; const g = H.newGame(STARTS[1], { seed: 4 }); while (!g.gameOver) { H.step(g); while (g.pending) H.choose(g, 0); y.push(g.unemployment); } ok(Math.min(...y) > 2, 'someone is always between jobs');
}
console.log('\n19. Decisions report back, and a Treasurer is someone');
{
  const g = H.newGame(STARTS[1], { seed: 12 }); H.step(g); if (g.pending) H.choose(g, 0); g.approval = 70;
  const twin = JSON.parse(JSON.stringify(g)), did = H.decide(g, s => H.enact(s, 'infra')); H.enact(twin, 'infra');
  ok(JSON.stringify(twin) === JSON.stringify(g), 'looking ahead changes nothing in the real game');
  ok(did.some(x => x.kind === 'camp') && did.some(x => x.key === 'deficit' && !x.good), 'infrastructure reports who liked it and what it costs');
  let bad = 0, empty = 0, n = 0; for (const e of H.EVENTS) (e.choices || []).forEach((c, i) => { const s = H.newGame(STARTS[1], { seed: 3 }); H.step(s); s.pending = { id: e.id, title: '', choices: e.choices }; const r = H.decide(s, x => H.choose(x, i)); n++; if (r.some(x => !isFinite(x.d))) bad++; if (!r.length) empty++; });
  ok(!bad && empty <= 6, `${n} choices report real changes (${empty} change nothing measurable)`);
  const F = require('../face.js'); let odd = 0; for (let i = 0; i < 300; i++) { const l = F.random(); if (JSON.stringify(F.fix(l)) !== JSON.stringify(l)) odd++; }
  ok(!odd && F.fix({ hair: 999, skin: 'x' }).hair === 0 && F.fix(null).suit === 0, 'every random face is valid, and a damaged one falls back');
  const old = JSON.parse(H.save(g)); delete old.you; delete old.riots; delete old.lean; delete old.wageTrend; delete old.tariffSlow; const b = H.load(JSON.stringify(old), STARTS[1].state); H.step(b); ok(b.you === null && isFinite(b.realWage) && isFinite(b.gap) && isFinite(b.inflation), 'a save from before all this still plays');
}

console.log('\n20. China, 1978');
{
  const CN = STARTS.find(x => x.id === 'chn1978'), quiet = { ...CN, decks: [], state: { ...CN.state, scripted: [] } }, last = s => s.history[s.history.length - 1];
  const play = (act, n = 40, st = quiet) => { const s = H.newGame(st, { seed: 9 }); act(s); while (s.quarter < n && !s.gameOver) { H.step(s); while (s.pending) H.choose(s, 0); } return s; };
  const base = play(() => {}), law = (...ids) => s => ids.forEach(i => { const r = H.enact(s, 'cn-' + i, true); if (r && r.ok === false) throw Error(i + ': ' + r.why); });
  ok(H.landOf(base) && H.availableReforms(base).every(r => r.id.startsWith('cn-')), 'only Chinese bills come before the Politburo');
  ok(H.availableReforms(H.newGame(STARTS[1], { seed: 1 })).every(r => !r.id.startsWith('cn-')), 'and none of them reach Canberra');
  const farms = play(law('farms')); ok(last(farms).supply > last(base).supply + 2 && last(farms).poverty < last(base).poverty - 1 && last(farms).queues < last(base).queues, `family farming feeds people (poverty ${last(base).poverty.toFixed(0)}% to ${last(farms).poverty.toFixed(0)}%)`);
  const bang = play(law('bang'), 6), slow = play(() => {}, 6); ok(last(bang).inflationYoY > last(slow).inflationYoY + 5 && last(bang).queues < last(slow).queues / 2, `freeing every price at once ends the queues and lets the inflation out (${last(bang).inflationYoY.toFixed(0)}%)`);
  const zones = play(law('zones')); ok(last(zones).supply > last(base).supply, 'the zones raise supply');
  const deval = play(law('devalue'), 8), same = play(() => {}, 8); ok(last(deval).usd < last(same).usd * 0.9 || last(deval).usd > last(same).usd * 1.1, 'a devaluation moves the yuan'); ok(last(deval).cab > last(same).cab, 'and helps the current account');
  let bad = 0, n = 0; for (const e of H.EVENTS.filter(e => e.id.startsWith('cn-'))) (e.choices || []).forEach((c, i) => { const s = H.newGame(CN, { seed: 3 }); H.step(s); s.pending = { id: e.id, title: '', choices: e.choices }; n++; try { const r = H.decide(s, x => H.choose(x, i)); if (!Array.isArray(r)) bad++; for (let k = 0; k < 4; k++) { H.step(s); while (s.pending) H.choose(s, 0); } if (Object.values(last(s)).some(v => typeof v === 'number' && !isFinite(v))) bad++; } catch (x) { bad++; console.log('    ' + e.id, x.message); } });
  ok(!bad && n > 90, `all ${n} choices in China run cleanly`);
  const seen = new Set(), full = H.newGame(CN, { seed: 21 }); let congress = 0;
  while (!full.gameOver) { const was = full.nextElection; H.step(full); while (full.pending) { seen.add(full.pending.id); H.choose(full, 0); } if (full.nextElection !== was) congress++; if (full.quarter % 3 === 0) { const r = H.availableReforms(full).find(r => H.backing(full) >= H.needs(r)); if (r && !full.gameOver) H.enact(full, r.id); } }
  ok(seen.has('cn-xiaogang') && (full.year < 1990 || seen.has('cn-june')), 'the history that happened, happens'); ok(congress >= 1, `the Party Congress comes round (${congress})`);
  const half = H.newGame(CN, { seed: 5 }); for (let i = 0; i < 20; i++) { H.step(half); while (half.pending) H.choose(half, 0); }
  const back = H.load(H.save(half), CN.state), a = JSON.parse(JSON.stringify(back)); for (let i = 0; i < 8; i++) for (const s of [half, a]) { H.step(s); while (s.pending) H.choose(s, 0); }
  ok(last(half).gdpGrowth === last(a).gdpGrowth && last(half).queues === last(a).queues, 'a saved game carries on exactly where it stopped');
  let quietDay = null; for (let k = 1; k < 40 && quietDay === null; k++) { const s = H.newGame(CN, { seed: k }); while (!s.gameOver && !(s.pending && s.pending.id === 'cn-june')) { while (s.pending) H.choose(s, 0); H.step(s); } if (!s.gameOver) quietDay = s.wire === null; }
  ok(quietDay === true, 'no joke headline runs above it');
  const june = H.EVENTS.find(e => e.id === 'cn-june'); ok(june.sober && !/joke|lol/i.test(june.text), 'June 1989 is marked to be told straight');
}

console.log(fails ? `\n${fails} FAILED` : '\nAll passed');
process.exit(fails ? 1 : 0);
