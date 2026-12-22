/* Hindsight economic engine.
   Runs one country quarter by quarter. No DOM, so the same file runs in the
   browser (window.Hindsight) and in Node (require). All rates are % a year,
   ratios are % of GDP, the output gap is % of potential output. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Hindsight = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // ---------- small helpers ----------
  const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
  const round = (x, d = 1) => Math.round(x * 10 ** d) / 10 ** d;

  // Seeded random numbers (mulberry32), so a save replays the same events.
  function rng(seed) {
    let a = seed >>> 0;
    const next = () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    return { next, get state() { return a; }, set state(v) { a = v >>> 0; } };
  }
  function gauss(r) {
    const u = Math.max(1e-9, r.next()), v = r.next();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  }

  // ---------- the country ----------
  // A start is a partial state; everything it leaves out comes from here.
  const BASE = {
    name: 'Country', year: 2026, q: 1, endYear: 2040,
    regime: 'democracy',          // 'democracy' | 'one-party'
    termYears: 3, nextElection: null,
    population: 25, popGrowth: 1.3,         // millions, % a year
    gdpPerHead: 100,                         // thousands of local dollars, real
    // money
    cash: 3, target: 2.5, rstar: 0.75, cbIndependent: true, credibility: 0.7,
    inflation: 2.5, expInflation: 2.5,
    // output and jobs
    gap: 0, unemployment: 5, nairu: 4.8, productivity: 1.0, laborShare: 1.0,
    // budget (all % of GDP at full employment)
    taxRate: 27, govSpend: 19, transfers: 8, debt: 40, debtRate: 3,
    // trade and resources
    floating: true, fx: 100, worldRate: 3, worldGap: 0, tot: 100,
    commodityShare: 0.3, importShare: 0.22, tariff: 3,
    tradeBal: 0, nfl: 40, cab: -1, usdPer100: 0.69, usd: 0.69,          // trade balance and current account (% of GDP), net foreign liabilities
    // people and planet
    housePrice: 100, realWage: 100, inequality: 33, emissions: 100,
    carbonIntensity: 1, renewables: 30,
    approval: 50, unrest: 10, politicalCapital: 4,
    // engine bookkeeping
    seed: 1, flags: {}, mods: [], history: [], log: [], quarter: 0,
    eventsSeen: {}, gameOver: null, pending: null,
    temp: { demand: 0, supply: 0, approval: 0, fxPrem: 0 },
    rateLag: 0, ghost: null, techBoost: 0, housePriceDrift: 0,
    // human development: the UN's three ingredients, and how fast voters expect the index to rise
    lifeExp: 84.2, meanSchool: 13, expSchool: 20.6, gni: 59000, hdiPace: 0.0008,
    cpi: 100, potentialGrowth: 1.7
  };

  function newGame(start, opts = {}) {
    const s = JSON.parse(JSON.stringify(BASE));
    Object.assign(s, JSON.parse(JSON.stringify(start.state)));
    s.startId = start.id;
    s.seed = opts.seed ?? Math.floor(Math.random() * 2 ** 31);
    s.rngState = s.seed;
    s.decks = start.decks || ['world'];
    if (s.regime === 'democracy' && s.nextElection == null)
      s.nextElection = s.year + s.termYears;
      s.termsWon = (s.termsWon || 0) + 1;
    s.potential = 100; // index of potential output, start = 100
    s.startGdpPerHead = s.gdpPerHead;
    s.startRealWage = s.realWage;
    s.scripted = (start.scripted || []).map(e => ({ ...e }));
    s.startGni = s.gni;
    s.potentialGrowth = s.popGrowth * 0.6 + s.productivity - 0.05;
    record(s);
    return s;
  }

  // ---------- levers ----------
  // Dials can be moved every quarter. Unpopular moves
  // cost approval straight away.
  const DIALS = {
    cash:      { label: 'Cash rate', min: 0, max: 20, step: 0.25, unit: '%' },
    taxRate:   { label: 'Tax take', min: 10, max: 50, step: 0.5, unit: '% of GDP' },
    govSpend:  { label: 'Government spending', min: 8, max: 40, step: 0.5, unit: '% of GDP' },
    transfers: { label: 'Welfare and JobSeeker', min: 2, max: 20, step: 0.5, unit: '% of GDP' },
    tariff:    { label: 'Average tariff', min: 0, max: 40, step: 1, unit: '%' }
  };

  // Moves are free to make. Unpopular ones cost approval points straight away.
  function dialCost(s, key, from, to) {
    const d = to - from;
    if (key === 'cash') return d > 0.5 && !s.cbIndependent ? 1 : 0;   // you hiked rates yourself: voters blame you
    if (key === 'taxRate') return d > 0 ? Math.ceil(d) : 0;          // raising tax hurts
    if (key === 'govSpend' || key === 'transfers') return d < 0 ? Math.ceil(-d) : 0; // cuts hurt
    if (key === 'tariff') return Math.abs(d) >= 5 ? 1 : 0;
    return 0;
  }

  function setDial(s, key, value) {
    const d = DIALS[key];
    if (!d) throw new Error('No dial ' + key);
    value = clamp(Math.round(value / d.step) * d.step, d.min, d.max);
    const cost = dialCost(s, key, s[key], value);
    if (key === 'cash' && s.cbIndependent && value !== s[key]) {
      // leaning on an independent central bank: it moves, but trust falls
      s.credibility = clamp(s.credibility - 0.15, 0, 1);
      s.override = true;
      s.log.push(note(s, 'You overrode the central bank. Markets noticed.'));
    }
    s.approval = clamp(s.approval - cost, 5, 90);
    s[key] = value;
    return { ok: true, cost };
  }

  // Reforms are one-off moves. Effects can land now (now) or over time
  // (mods: change `key` by `per` each quarter for `quarters`, after `delay`).
  const REFORMS = [
    { id: 'float', area: 'Money', name: 'Float the currency', cost: 3,
      when: s => !s.floating,
      blurb: 'Let markets set the exchange rate. Shocks hit the currency instead of jobs.',
      now: s => { s.floating = true; s.credibility = clamp(s.credibility + 0.05, 0, 1); } },
    { id: 'peg', area: 'Money', name: 'Peg the currency', cost: 2,
      when: s => s.floating,
      blurb: 'Fix the exchange rate. Imports get predictable, but you lose your own interest rate.',
      now: s => { s.floating = false; } },
    { id: 'cbi', area: 'Money', name: 'Make the central bank independent', cost: 3,
      when: s => !s.cbIndependent,
      blurb: 'Hand the cash rate to experts with an inflation target. Slow to build trust.',
      now: s => { s.cbIndependent = true; },
      mods: [{ key: 'credibility', per: 0.02, quarters: 12 }] },
    { id: 'politicise', area: 'Money', name: 'Take back the cash rate', cost: 1,
      when: s => s.cbIndependent,
      blurb: 'Set interest rates yourself. Easy money before elections, but nobody believes your inflation promises.',
      now: s => { s.cbIndependent = false; s.credibility = clamp(s.credibility - 0.3, 0, 1); } },
    { id: 'sez', area: 'Markets', name: 'Special economic zones', cost: 3,
      when: s => s.flags.planned && !s.flags.sez,
      blurb: 'Open coastal cities to foreign firms and private enterprise.',
      now: s => { s.flags.sez = true; },
      mods: [{ key: 'productivity', per: 0.25, quarters: 24, delay: 2 },
             { key: 'inequality', per: 0.15, quarters: 40 }] },
    { id: 'dereg-finance', area: 'Markets', name: 'Deregulate banking', cost: 2,
      when: s => !s.flags.finDereg,
      blurb: 'Let banks lend and compete freely. Faster growth, and a bigger chance of a crash later.',
      now: s => { s.flags.finDereg = true; s.temp.demand += 1; },
      mods: [{ key: 'productivity', per: 0.05, quarters: 8 }, { key: 'housePriceDrift', per: 0.25, quarters: 8 }] },
    { id: 'privatise', area: 'Markets', name: 'Sell state-owned companies', cost: 3,
      when: s => !s.flags.privatised,
      blurb: 'A one-off cash windfall and leaner firms, but job losses in the towns that host them.',
      now: s => { s.flags.privatised = true; s.debt = Math.max(0, s.debt - 6); s.temp.approval -= 4; },
      mods: [{ key: 'productivity', per: 0.03, quarters: 12 }, { key: 'nairu', per: 0.05, quarters: 6 }] },
    { id: 'wages-accord', area: 'Jobs', name: 'Wages accord with the unions', cost: 2,
      when: s => s.regime === 'democracy' && !s.flags.accord,
      blurb: 'Unions hold back pay claims in return for a social wage. Inflation cools without a recession.',
      now: s => { s.flags.accord = true; s.expInflation -= 1; },
      mods: [{ key: 'transfers', per: 0.1, quarters: 8 }] },
    { id: 'labour-dereg', area: 'Jobs', name: 'Enterprise bargaining (looser labour laws)', cost: 3,
      when: s => !s.flags.labourDereg,
      blurb: 'Easier to hire and fire. More jobs over time, weaker pay for the bottom.',
      now: s => { s.flags.labourDereg = true; s.temp.approval -= 5; },
      mods: [{ key: 'nairu', per: -0.06, quarters: 16 }, { key: 'inequality', per: 0.08, quarters: 16 }] },
    { id: 'jobguarantee', area: 'Jobs', name: 'Wage subsidy scheme (JobKeeper)', cost: 1,
      when: s => s.gap < -3 && !s.flags.wageSubsidy,
      blurb: 'Pay firms to keep workers on during a crisis. Expensive, and it keeps people attached to jobs.',
      now: s => { s.flags.wageSubsidy = true; s.mods.push({ key: 'transfers', per: 0, set: 4, quarters: 4, label: 'wage subsidy' }); } },
    { id: 'tariff-cut', area: 'Trade', name: 'Free trade deal', cost: 2,
      when: s => s.tariff > 2,
      blurb: 'Halve tariffs with your biggest partners. Cheaper goods, factories under pressure.',
      now: s => { s.tariff = Math.round(s.tariff / 2); s.temp.approval -= 2; },
      mods: [{ key: 'productivity', per: 0.04, quarters: 12 }] },
    { id: 'infra', area: 'Build', name: 'Infrastructure blitz', cost: 1,
      when: s => !s.flags.infra,
      blurb: 'Roads, rail and power. Costs 1.5% of GDP a year for four years, lifts growth after.',
      now: s => { s.flags.infra = true; },
      mods: [{ key: 'govSpend', per: 0, add: 1.5, quarters: 16, label: 'infrastructure' },
             { key: 'productivity', per: 0.02, quarters: 20, delay: 8 }] },
    { id: 'education', area: 'Build', name: 'Free university and TAFE', cost: 2,
      when: s => !s.flags.education,
      blurb: 'Costs 0.8% of GDP a year. Pays off slowly, a decade out.',
      now: s => { s.flags.education = true; },
      mods: [{ key: 'govSpend', per: 0, add: 0.8, quarters: 60, label: 'education' },
             { key: 'productivity', per: 0.015, quarters: 24, delay: 20 },
             { key: 'nairu', per: -0.02, quarters: 15, delay: 10 },
             { key: 'inequality', per: -0.05, quarters: 24, delay: 12 }] },
    { id: 'skills', area: 'Jobs', name: 'Retraining and job matching', cost: 1,
      when: s => !s.flags.skills,
      blurb: 'Retrain people whose industries are shrinking and match them to vacancies. Costs 0.3% of GDP a year for five years.',
      now: s => { s.flags.skills = true; },
      mods: [{ key: 'govSpend', per: 0, add: 0.3, quarters: 20, label: 'skills' },
             { key: 'nairu', per: -0.04, quarters: 14, delay: 2 }] },
    { id: 'carbon', area: 'Planet', name: 'Carbon price', cost: 3,
      when: s => !s.flags.carbon,
      blurb: 'Make polluters pay. Emissions fall, power bills rise, revenue comes in.',
      now: s => { s.flags.carbon = true; s.taxRate += 1; s.temp.supply += 0.6; s.temp.approval -= 4; },
      mods: [{ key: 'carbonIntensity', per: -0.007, quarters: 40 }] },
    { id: 'renewables', area: 'Planet', name: 'Renewables build-out', cost: 1,
      when: s => !s.flags.renewables,
      blurb: 'Public money for solar, wind and storage: 1% of GDP a year for five years.',
      now: s => { s.flags.renewables = true; },
      mods: [{ key: 'govSpend', per: 0, add: 1, quarters: 20, label: 'renewables' },
             { key: 'renewables', per: 1.5, quarters: 24, delay: 2 },
             { key: 'carbonIntensity', per: -0.004, quarters: 30, delay: 4 }] },
    { id: 'housing', area: 'Build', name: 'Zoning reform and public housing', cost: 2,
      when: s => !s.flags.housing,
      blurb: 'Let cities build up. House prices stop running ahead of wages, eventually.',
      now: s => { s.flags.housing = true; s.temp.approval -= 2; },
      mods: [{ key: 'housePriceDrift', per: -0.15, quarters: 16, delay: 4 }] },
    { id: 'migration-up', area: 'People', name: 'Raise migration', cost: 1,
      when: s => s.popGrowth < 2.2,
      blurb: 'More workers, more demand, more pressure on rents.',
      now: s => { s.popGrowth += 0.5; s.temp.approval -= 1; },
      mods: [{ key: 'housePriceDrift', per: 0.2, quarters: 4 }] },
    { id: 'migration-down', area: 'People', name: 'Cut migration', cost: 1,
      when: s => s.popGrowth > 0.4,
      blurb: 'Fewer arrivals. Rents ease, labour shortages bite.',
      now: s => { s.popGrowth -= 0.5; s.temp.approval += 1; },
      mods: [{ key: 'housePriceDrift', per: -0.2, quarters: 4 }, { key: 'nairu', per: -0.03, quarters: 4 }] },
    { id: 'gst', area: 'Tax', name: 'Introduce a GST', cost: 3,
      when: s => !s.flags.gst,
      blurb: 'A broad tax on spending, with income tax cuts and extra welfare to soften it. Prices jump once, and the tax system wastes less.',
      now: s => { s.flags.gst = true; s.taxRate += 1.2; s.transfers += 0.5; s.temp.supply += 2.5; s.temp.approval -= 6; },
      mods: [{ key: 'productivity', per: 0.02, quarters: 12, delay: 2 }] },
    { id: 'competition', area: 'Markets', name: 'National competition policy', cost: 2,
      when: s => !s.flags.competition,
      blurb: 'Open protected industries (power, ports, telcos) to competition. Lower prices and faster productivity over a decade.',
      now: s => { s.flags.competition = true; s.expInflation -= 0.2; s.temp.approval -= 1; },
      mods: [{ key: 'productivity', per: 0.03, quarters: 16, delay: 2 }] },
    { id: 'qe', area: 'Money', name: 'Quantitative easing', cost: 1,
      when: s => s.cash <= 0.5 && s.gap < -1 && !s.flags.qe,
      blurb: 'The cash rate is at the floor, so the central bank buys government bonds instead. Cheaper loans and a lower dollar, and asset prices rise.',
      now: s => { s.flags.qe = true; s.debtRate -= 0.6; s.temp.demand += 0.9; s.temp.fxPrem -= 4; },
      mods: [{ key: 'housePriceDrift', per: 0.12, quarters: 6 }] },
    { id: 'defend-dollar', area: 'Money', name: 'Defend the dollar', cost: 1, repeat: true,
      when: s => s.fx < 88,
      blurb: 'The central bank sells its foreign reserves to buy your currency. It slows a crash, for a while.',
      now: s => { s.temp.fxPrem += 6; s.credibility = Math.min(0.95, s.credibility + 0.02); } },
    { id: 'firb', area: 'Markets', name: 'Tighten foreign investment rules', cost: 1,
      when: s => !s.flags.firb,
      blurb: 'Fewer foreign buyers for homes and farms. Less pressure on house prices, less capital coming in to build things.',
      now: s => { s.flags.firb = true; s.temp.fxPrem -= 2; s.temp.approval += 2; },
      mods: [{ key: 'housePriceDrift', per: -0.1, quarters: 8 }, { key: 'productivity', per: -0.01, quarters: 8 }] },
    { id: 'sovereign-fund', area: 'Trade', name: 'Sovereign wealth fund', cost: 2,
      when: s => s.commodityShare > 0.2 && !s.flags.fund,
      blurb: 'Bank part of resource revenue. Steadier currency, a nest egg for later.',
      now: s => { s.flags.fund = true; } }
  ];

  // Big reforms need enough approval to get through parliament.
  const NEEDS = { 1: 30, 2: 38, 3: 45 };
  function needs(r) { return NEEDS[r.cost] || 40; }

  function availableReforms(s) {
    return REFORMS.filter(r => (r.repeat || !s.flags['done_' + r.id]) && (!r.when || r.when(s)));
  }

  function enact(s, id) {
    const r = REFORMS.find(x => x.id === id);
    if (!r) throw new Error('No reform ' + id);
    if (r.when && !r.when(s)) return { ok: false, reason: 'Not available now' };
    if (s.approval < needs(r)) return { ok: false, reason: `Needs ${needs(r)}% approval to get through parliament`, needs: needs(r) };
    s.approval = clamp(s.approval - r.cost * 1.5, 5, 90);   // every big change upsets someone
    if (r.now) r.now(s);
    (r.mods || []).forEach(m => s.mods.push({ ...m, delay: m.delay || 0 }));
    if (!r.repeat) s.flags['done_' + id] = s.year + ' Q' + s.q;
    s.log.push(note(s, r.name + '.'));
    return { ok: true, cost: r.cost };
  }

  // ---------- one quarter ----------
  function applyMods(s) {
    s.extra = { govSpend: 0, transfers: 0 };
    s.housePriceDrift = s.housePriceDrift || 0;
    s.mods = s.mods.filter(m => {
      if (m.delay > 0) { m.delay--; return true; }
      if (m.add != null) s.extra[m.key] += m.add;          // temporary spending
      else if (m.set != null) s.extra[m.key] += m.set;
      else {
        s[m.key] += m.per;
        if (m.key === 'nairu' && s.home) {   // a reform moves full employment for good, it doesn't drift back
          s.home.nairu = Math.max(2.5, s.home.nairu + m.per);
          s.nairu = Math.max(2.5, s.nairu);
        }
      }
      m.quarters--;
      return m.quarters > 0;
    });
  }

  // the rate the inflation rule calls for right now, before the bank smooths it
  function ruleRate(s) {
    return clamp(s.rstar + s.expInflation + 1.5 * (yoy(s) - s.target) + 0.5 * s.gap, 0.1, 20);
  }

  function taylor(s) {
    // what an independent central bank does
    const neutral = s.rstar + s.expInflation;
    // it sees shocks as they land (temp.demand), not a quarter late
    const infl = yoy(s);   // central banks look at inflation over the year, not one noisy quarter
    const r = neutral + 1.5 * (infl - s.target) + 0.5 * (s.gap + 1.5 * Math.min(0, s.temp.demand));
    const floor = 0.1;
    const w = s.temp.demand < -2 ? 0.8 : 0.2;   // emergency cuts are fast
    const next = Math.min((1 - w) * s.cash + w * r, s.cash + 1);   // hikes come in steps, not leaps
    return clamp(next, floor, 20);
  }

  function step(s) {
    if (s.gameOver) return s;
    if (s.pending) throw new Error('Answer the event first');
    repair(s);
    const R = rng(0); R.state = s.rngState;
    applyMods(s);

    // world: other countries' cycle and commodity prices wander
    s.worldGap = 0.8 * s.worldGap + 0.35 * gauss(R);
    s.tot = 100 + 0.9 * (s.tot - 100) + 2.5 * gauss(R);

    // central bank
    if (s.cbIndependent && s.floating && !s.override) s.cash = round(Math.round(taylor(s) * 4) / 4, 2);
    s.override = false;
    if (!s.floating) s.cash = Math.max(s.cash, s.worldRate + 0.5 * (s.debt > 80 ? 2 : 0)); // a peg ties your hands

    const realRate = s.cash - s.expInflation;
    s.rateLag = 0.7 * s.rateLag + 0.3 * (realRate - s.rstar);

    // fiscal stance vs a neutral budget
    const spend = s.govSpend + s.extra.govSpend;
    const trans = s.transfers + s.extra.transfers;
    const stance = 0.9 * (spend - BASE_FISCAL.govSpend(s)) + 0.6 * (trans - BASE_FISCAL.transfers(s))
                 - 0.5 * (s.taxRate - BASE_FISCAL.taxRate(s));

    // exchange rate: interest gap and commodity prices push it around
    const fxPrev = s.fx;
    if (s.floating) {
      const fund = s.flags.fund ? 0.5 : 1;
      const target = 100 + 4 * (s.cash - s.worldRate) + 0.6 * fund * s.commodityShare * (s.tot - 100)
                   - 0.15 * Math.max(0, s.debt - 90) - 25 * (0.7 - s.credibility) * (s.credibility < 0.4 ? 1 : 0)
                   + 0.25 * s.cab - 0.08 * Math.max(0, s.nfl - 60)   // big deficits and foreign debt weigh on the dollar
                   + s.temp.fxPrem;
      s.fx = s.fx + 0.35 * (target - s.fx) + 1.5 * gauss(R);
    }
    const fxGap = s.fx - 100;

    // demand: output gap
    s.gap = 0.82 * s.gap
          - 0.13 * s.rateLag
          + 0.18 * stance                          // fiscal
          + 0.12 * s.worldGap * (0.5 + s.importShare)
          + 0.04 * s.commodityShare * (s.tot - 100) / 10 * 4
          - 0.012 * fxGap * s.importShare * 4
          - 0.03 * (s.tariff - 3) * 0.3
          + s.temp.demand
          + 0.25 * gauss(R);
    s.gap = clamp(s.gap, -25, 12);

    // jobs (Okun) with hysteresis: long slumps raise the floor
    s.unemployment = 0.65 * s.unemployment + 0.35 * (s.nairu - 0.45 * s.gap);
    if (s.unemployment > s.nairu + 1 && !s.mods.some(m => m.label === 'wage subsidy')) s.nairu += 0.015 * (s.unemployment - s.nairu);
    else s.nairu += 0.006 * (BASE_FISCAL.nairuHome(s) - s.nairu);
    s.unemployment = clamp(s.unemployment, 1.5, 35);

    // prices (Phillips curve with expectations and imported prices)
    const fxChange = (s.fx - fxPrev) / fxPrev * 100;
    s.inflation = 0.45 * s.inflation + 0.55 * s.expInflation
                + 0.28 * s.gap
                - 0.35 * fxChange * s.importShare * 4 * 0.5
                + 0.05 * (s.tariff - 3)
                + s.temp.supply
                + 0.2 * gauss(R);
    s.inflation = clamp(s.inflation, -8, 400);
    s.expInflation = s.credibility * s.target + (1 - s.credibility) * (0.7 * s.expInflation + 0.3 * s.inflation);

    // central bank trust grows slowly while inflation behaves
    const miss = Math.abs(s.inflation - s.target);
    if (s.cbIndependent) s.credibility += miss < 1.5 ? 0.006 : -0.01 * Math.min(miss, 8) / 4;
    else s.credibility += miss < 1 ? 0.002 : -0.006;
    s.credibility = clamp(s.credibility, 0.05, 0.95);

    // supply side: growth of potential output
    const ageing = s.year > 2030 ? 0.15 : 0.05;
    const tech = (s.techBoost || 0);
    s.potentialGrowth = s.popGrowth * 0.6 + s.productivity + tech - ageing
                      - 0.02 * Math.max(0, s.tariff - 5) - 0.01 * Math.max(0, s.taxRate - 35) * 2;
    s.potential *= 1 + s.potentialGrowth / 400;
    s.population *= 1 + s.popGrowth / 400;
    const gdpGrowthQ = (1 + s.potentialGrowth / 400) * (1 + s.gap / 100) / (1 + (s.prevGap ?? s.gap) / 100) - 1;
    s.gdpGrowth = ((1 + gdpGrowthQ) ** 4 - 1) * 100;
    s.prevGap = s.gap;
    s.gdpPerHead *= (1 + gdpGrowthQ) / (1 + s.popGrowth / 400);

    // budget
    const revenue = s.taxRate * (1 + 0.012 * s.gap);
    const autoTransfers = 0.35 * Math.max(0, s.unemployment - s.nairu);
    const premium = Math.max(0, (s.debt - 70) * 0.06) + (s.credibility < 0.3 ? 2 : 0) + (s.flags.default ? 6 : 0);
    s.debtRate = 0.94 * s.debtRate + 0.06 * (Math.max(s.cash, 0.5) + 0.8 + premium);
    s.interest = s.debt * s.debtRate / 100;
    s.deficit = spend + trans + autoTransfers + s.interest - revenue;
    if (s.flags.fund && s.tot > 105) s.deficit -= 0.03 * (s.tot - 105);  // fund banks the windfall
    const nomGrowth = s.gdpGrowth + s.inflation;
    s.debt = Math.max(0, s.debt + s.deficit / 4 - s.debt * nomGrowth / 400);

    // trade and the balance of payments
    const tradeTarget = s.home.tradeBal + 0.25 * s.commodityShare * (s.tot - 100) + 0.3 * s.worldGap
                      - 0.35 * s.gap - 0.05 * (s.fx - 100) + 0.05 * (s.tariff - s.home.tariff)
                      + 0.06 * (s.nfl - s.home.nfl);              // owing more abroad pushes the country to export more
    s.home.tradeBal += 0.03 * (0.3 - s.home.tradeBal);  // commodity windfalls do not last forever
    s.tradeBal = 0.7 * s.tradeBal + 0.3 * tradeTarget
               + 0.06 * (s.fx - fxPrev);   // J-curve: a fall in the dollar makes imports dearer before exports pick up
    s.netIncome = s.nfl * (s.worldRate + 1.5) / 100;     // interest and dividends paid to foreign owners
    s.cab = s.tradeBal - s.netIncome;
    s.usd = s.usdPer100 * s.fx / 100;                    // what one local dollar buys in US dollars
    s.finAccount = -s.cab;                               // the money that flows in to pay for it
    s.nfl = Math.max(-50, s.nfl - s.cab / 4 - s.nfl * nomGrowth / 400);

    // people: wages, homes, fairness
    const wageGrowth = s.expInflation + s.productivity * 0.9 - 0.35 * (s.unemployment - s.nairu)
                     + (s.flags.accord ? -0.3 : 0);
    s.realWageGrowth = wageGrowth - s.inflation;
    s.realWage *= 1 + s.realWageGrowth / 400;
    const hpGrowth = 1.6 + s.inflation * 0.6 - 1.6 * (s.cash - s.inflation - s.rstar) + s.popGrowth * 1.5
                   + 0.4 * s.gap + s.housePriceDrift * 4 + 1.5 * gauss(R);
    s.housePrice *= 1 + hpGrowth / 400;
    s.housePriceDrift *= 0.97;                           // buyers and builders adjust in time
    s.cpi *= 1 + s.inflation / 400;
    s.inequality += 0.01 * (s.unemployment - 5) - 0.02 * (trans - BASE_FISCAL.transfers(s)) + 0.08 * s.techBoost
                  + 0.01 * (s.housePrice - 100 * s.realWage / s.startRealWage) / 20;
    s.inequality = clamp(s.inequality, 20, 65);

    // planet
    const growthFactor = (1 + gdpGrowthQ);
    s.carbonIntensity = clamp(s.carbonIntensity * (1 - 0.0025) - 0.0004 * (s.renewables - 30) / 10, 0.05, 2);
    s.emissions = s.emissions * growthFactor * (s.carbonIntensity / (s.prevIntensity || s.carbonIntensity));
    s.prevIntensity = s.carbonIntensity;

    // health, schooling and income: slow things, so the HDI is slow too
    const services = clamp(0.01 * (spend - BASE_FISCAL.govSpend(s)), -0.04, 0.03);
    s.lifeExp = clamp(s.lifeExp + 0.015 + services - 0.012 * Math.max(0, s.unemployment - 7) / 2 - 0.0006 * Math.max(0, s.unrest - 40), 20, 90);
    s.meanSchool = clamp(s.meanSchool + 0.008 + services * 0.15 + (s.flags.education ? 0.006 : 0), 0, 15);
    s.gni = s.startGni * s.gdpPerHead / s.startGdpPerHead;

    // politics
    const misery = s.unemployment + Math.max(0, s.inflation);
    const housingPain = Math.max(0, homesVsWages(s) / 100 - 1) * 25;
    const approvalTarget = 58 - 2.2 * (misery - 7) + 2.5 * clamp(s.realWageGrowth, -6, 4)
                         - housingPain - 0.4 * Math.max(0, s.unrest - 30) + s.temp.approval * 4
                         - 2 * (s.termsWon || 0);   // voters tire of any government
    s.approval = clamp(s.approval + 0.3 * (approvalTarget - s.approval) + 1.2 * gauss(R), 5, 90);
    s.unrest = clamp(s.unrest + 0.12 * ((misery - 8) * 3 + (s.inequality - 33) * 1.2 + (40 - s.approval) * 0.5 - (s.unrest - 10)), 0, 100);
    s.politicalCapital = clamp(s.politicalCapital + 0.5 + s.approval / 50, 0, 10);

    // temporary pushes fade
    s.temp.demand *= 0.5; s.temp.supply *= 0.5; s.temp.approval *= 0.6; s.temp.fxPrem *= 0.6;
    if (Math.abs(s.temp.demand) < 0.01) s.temp.demand = 0;

    s.rngState = R.state;
    record(s);           // this quarter's results
    checkEnd(s);         // elections happen in the quarter just played

    // calendar: move on to the next quarter
    s.quarter++;
    s.q++; if (s.q > 4) { s.q = 1; s.year++; }
    if (!s.gameOver && s.year > s.endYear) end(s, 'Made it', 'You reached the end of ' + s.endYear + '.');
    if (!s.gameOver) drawEvent(s);
    return s;
  }

  // A neutral budget for this country: the start's settings.
  const BASE_FISCAL = {
    govSpend: s => s.home.govSpend, transfers: s => s.home.transfers,
    taxRate: s => s.home.taxRate, nairuHome: s => s.home.nairu
  };

  function record(s) {
    if (!s.home) s.home = { govSpend: s.govSpend, transfers: s.transfers, taxRate: s.taxRate, nairu: s.nairu, tariff: s.tariff,
      tradeBal: s.cab + s.nfl * (s.worldRate + 1.5) / 100, nfl: s.nfl };
    if (s.quarter === 0 && !s.history.length) s.tradeBal = s.home.tradeBal;
    // before the first quarter is played, label the row as the quarter before
    let y = s.year, q = s.q;
    if (s.quarter === 0 && !s.history.length) { q--; if (q < 1) { q = 4; y--; } }
    s.history.push({
      t: y + (q - 1) / 4, year: y, q,
      gdpGrowth: round(s.gdpGrowth ?? 0, 2), gap: round(s.gap, 2), unemployment: round(s.unemployment, 2),
      inflation: round(s.inflation, 2), inflationYoY: round(yoy(s), 2), cash: round(s.cash, 2), debt: round(s.debt, 1),
      deficit: round(s.deficit ?? 0, 2), fx: round(s.fx, 1), housePrice: round(s.housePrice, 1),
      realWage: round(s.realWage, 1), gdpPerHead: round(s.gdpPerHead, 2), emissions: round(s.emissions, 1),
      inequality: round(s.inequality, 1), approval: round(s.approval, 1), unrest: round(s.unrest, 1),
      credibility: round(s.credibility, 2), score: round(score(s), 1),
      cab: round(s.cab, 2), tradeBal: round(s.tradeBal, 2), nfl: round(s.nfl, 1),
      usd: round(s.usdPer100 * s.fx / 100, 3), tot: round(s.tot, 1),
      nairu: round(s.nairu, 2), trend: round(s.potentialGrowth, 2), rule: round(ruleRate(s), 2),
      hdi: round(hdi(s), 4), homes: round(homesVsWages(s), 1),
      debtLimit: debtLimit(s), emissionsMt: round(s.emissions / 100 * (s.emissionsMt || 500), 0)
    });
    const row = s.history[s.history.length - 1];
    row.growth4 = growth4(s.history, s.history.length - 1);
    row.hits = TARGETS.filter(k => target(s, k, row).status === 'ok').length;
  }

  // inflation over the last four quarters, the way the news reports it
  function yoy(s) {
    const prev = s.history.slice(-3).map(h => h.inflation);
    const all = prev.concat([s.inflation]);
    return all.reduce((a, b) => a + b, 0) / all.length;
  }

  // ---------- targets ----------
  // What good looks like for each number. Most of them move: reforms lower the
  // unemployment rate the economy can live with, lift trend growth or raise the
  // safe debt limit, and a long slump does the opposite.
  const TARGETS = ['hdi', 'unemployment', 'inflationYoY', 'growth4', 'cash', 'usd', 'cab', 'debt', 'realWage', 'gini', 'emissionsMt'];

  // Human Development Index, the UN's own formula: the geometric mean of
  // health, education and income, each scaled between fixed goalposts.
  function hdi(s) {
    const health = clamp((s.lifeExp - 20) / 65, 0, 1);
    const school = (Math.min(1, s.meanSchool / 15) + Math.min(1, s.expSchool / 18)) / 2;
    const income = clamp(Math.log(Math.max(s.gni, 101) / 100) / Math.log(750), 0, 1);
    return Math.cbrt(health * school * income);
  }
  // what a home costs in wages, with the start as 100
  function homesVsWages(s) {
    const w0 = s.startRealWage || 100;
    return s.housePrice / (s.cpi / 100) / (s.realWage / w0);
  }
  function growth4(h, i) {
    const w = h.slice(Math.max(1, i - 3), i + 1);
    return w.length ? round(w.reduce((a, b) => a + b.gdpGrowth, 0) / w.length, 2) : h[i].trend;
  }
  function debtLimit(s) {
    return 50 + (s.flags.fund ? 10 : 0) + (s.flags.gst ? 5 : 0) - (s.cbIndependent ? 0 : 15);
  }
  // Australia's legislated path: 43% below 2005 by 2030, at least 62% below by 2035, net zero by 2050
  function emissionsPath(s, t) {
    const pts = [[s.history[0].t, s.history[0].emissions / 100 * (s.emissionsMt || 500)], [2030.75, 353], [2035.75, 235], [2050.75, 0]];
    for (let i = 1; i < pts.length; i++) if (t <= pts[i][0]) {
      const [t0, v0] = pts[i - 1], [t1, v1] = pts[i];
      return v0 + (Math.min(v0, v1) - v0) * Math.max(0, (t - t0) / (t1 - t0));
    }
    return 0;
  }
  // The target band for one number in one quarter: { lo, hi, value, status }.
  // lo or hi is null when only one side matters.
  function target(s, key, row) {
    row = row || s.history[s.history.length - 1];
    let lo = null, hi = null, value = row[key];
    if (key === 'hdi') lo = Math.min(0.99, s.history[0].hdi + s.hdiPace * (row.t - s.history[0].t)) - 0.0005;
    else if (key === 'unemployment') { lo = row.nairu - 0.6; hi = row.nairu + 0.4; }
    else if (key === 'inflationYoY') { lo = s.target - 0.5; hi = s.target + 0.5; }
    else if (key === 'growth4') { lo = row.trend - 0.6; hi = row.trend + 1; }
    else if (key === 'cash') { lo = Math.max(0, row.rule - 0.75); hi = row.rule + 0.75; }
    else if (key === 'usd') {
      const fair = s.usdPer100 * (1 + 0.6 * s.commodityShare * (row.tot - 100) / 100);
      lo = fair * 0.93; hi = fair * 1.07;
    } else if (key === 'cab') lo = -Math.max(0, row.nfl) * (row.trend + s.target) / 100 - 0.25;   // the deficit that keeps foreign debt from growing
    else if (key === 'debt') hi = row.debtLimit;
    else if (key === 'realWage') lo = s.startRealWage * (1 + 0.005 * (row.t - s.history[0].t)) - 0.05;   // pay should outrun prices
    else if (key === 'gini') { value = row.inequality / 100; hi = 0.32; }
    else if (key === 'emissionsMt') hi = emissionsPath(s, row.t) * 1.01;
    const status = !ok(value) ? 'ok' : lo != null && value < lo ? 'low' : hi != null && value > hi ? 'high' : 'ok';
    return { lo, hi, value, status };
  }

  function note(s, text) { return { year: s.year, q: s.q, text }; }

  // ---------- events ----------
  // effects: { demand, supply, approval, fxPrem, tot, set:{key:value}, add:{key:delta}, mods:[...] }
  function applyEffects(s, e) {
    if (!e) return;
    if (e.demand) s.temp.demand += e.demand;
    if (e.supply) s.temp.supply += e.supply;
    if (e.approval) s.temp.approval += e.approval;
    if (e.fxPrem) s.temp.fxPrem += e.fxPrem;
    if (e.tot) s.tot += e.tot;
    if (e.worldGap) s.worldGap += e.worldGap;
    if (e.add) for (const k in e.add) s[k] += e.add[k];
    if (e.set) for (const k in e.set) s[k] = e.set[k];
    if (e.flags) Object.assign(s.flags, e.flags);
    if (e.mods) e.mods.forEach(m => s.mods.push({ ...m, delay: m.delay || 0 }));
    if (e.pc) s.approval = clamp(s.approval + e.pc * 1.5, 5, 90);
  }

  function drawEvent(s) {
    const R = rng(0); R.state = s.rngState;
    // scripted history first (it happens whatever you do)
    const due = s.scripted.find(e => !e.done && e.year === s.year && e.q === s.q);
    let ev = due ? EVENTS_BY_ID[due.id] : null;
    if (due) due.done = true;
    if (!ev && R.next() < 0.33) {
      const pool = EVENTS.filter(e => s.decks.includes(e.deck) && !e.scriptedOnly
        && (!e.once || !s.eventsSeen[e.id]) && (!e.when || e.when(s))
        && (!e.from || s.year >= e.from) && (!e.until || s.year <= e.until));
      // events you have seen get rarer, so the same headline doesn't keep coming back
      const w = e => (e.weight || 1) / (1 + 2 * (s.eventsSeen[e.id] || 0));
      const total = pool.reduce((a, e) => a + w(e), 0);
      let pick = R.next() * total;
      for (const e of pool) { pick -= w(e); if (pick <= 0) { ev = e; break; } }
    }
    s.rngState = R.state;
    if (!ev) return;
    s.eventsSeen[ev.id] = (s.eventsSeen[ev.id] || 0) + 1;
    applyEffects(s, ev.effects);
    if (ev.choices) s.pending = { id: ev.id, title: ev.title, text: ev.text, choices: ev.choices.map(c => ({ label: c.label, hint: c.hint })) };
    else s.log.push({ year: s.year, q: s.q, text: ev.title + '. ' + ev.text, event: ev.id });
  }

  function choose(s, index) {
    if (!s.pending) return s;
    const ev = EVENTS_BY_ID[s.pending.id];
    const c = ev.choices[index];
    applyEffects(s, c.effects);
    s.log.push({ year: s.year, q: s.q, text: ev.title + '. You chose: ' + c.label + '.', event: ev.id });
    s.pending = null;
    return s;
  }

  const EVENTS = [
    // world deck: can happen in any era
    { id: 'hack', deck: 'world', title: 'Supermarket giant hacked',
      text: 'Ransomware shuts the biggest supermarket chain\'s tills and warehouses for a week. Shelves empty, panic buying spreads.',
      effects: { supply: 0.4, demand: -0.3, approval: -1 },
      choices: [
        { label: 'Fund a national cyber agency', hint: '0.3% of GDP a year', effects: { mods: [{ key: 'govSpend', add: 0.3, quarters: 12 }], approval: 2 } },
        { label: 'Leave it to the company', hint: 'Free, but it could happen again', effects: { approval: -2, flags: { cyberWeak: true } } }] },
    { id: 'mineral', deck: 'world', once: true, title: 'Huge lithium find',
      text: 'Geologists confirm one of the world\'s largest lithium deposits in the outback.',
      effects: { tot: 6 },
      choices: [
        { label: 'Tax it hard (resource rent tax)', hint: 'Revenue now, miners angry', effects: { add: { taxRate: 0.8 }, approval: -1, pc: -1 } },
        { label: 'Fast-track the mines', hint: 'Boom and a strong dollar', effects: { add: { commodityShare: 0.05 }, demand: 1.2, mods: [{ key: 'productivity', per: 0.02, quarters: 8 }] } },
        { label: 'Refine it here', hint: 'Slower, builds an industry', effects: { mods: [{ key: 'govSpend', add: 0.6, quarters: 16 }, { key: 'productivity', per: 0.015, quarters: 20, delay: 8 }] } }] },
    { id: 'climate-council', deck: 'world', from: 2000, title: 'Climate Council demands deeper cuts',
      text: 'A new report says your emissions are well off track. Students strike in every capital city.',
      when: s => !s.flags.carbon && s.emissions > 85,
      effects: { approval: -2 },
      choices: [
        { label: 'Legislate a 2035 target', hint: 'Bills up a bit, young voters happy', effects: { supply: 0.3, approval: 3, mods: [{ key: 'carbonIntensity', per: -0.006, quarters: 24 }] } },
        { label: 'Promise a review', hint: 'Nothing happens', effects: { approval: -3, add: { unrest: 4 } } }] },
    { id: 'drought', deck: 'world', title: 'Drought',
      text: 'The worst dry spell in decades. Farm output falls and food prices rise.',
      effects: { supply: 0.6, demand: -0.6, approval: -1 } },
    { id: 'bushfires', deck: 'world', from: 2000, title: 'Black summer fires',
      text: 'Fires burn millions of hectares. Smoke covers the cities for weeks.',
      effects: { demand: -0.7, approval: -3 },
      choices: [
        { label: 'Recovery fund', hint: '1% of GDP for a year', effects: { mods: [{ key: 'govSpend', add: 1, quarters: 4 }], approval: 3 } },
        { label: 'Thoughts and prayers', hint: 'Cheap', effects: { approval: -4 } }] },
    { id: 'china-boom', deck: 'world', from: 1995, title: 'Commodity boom',
      text: 'Factories overseas are hungry for iron ore and coal. Prices double.',
      effects: { tot: 14, demand: 0.8 } },
    { id: 'commodity-bust', deck: 'world', title: 'Commodity prices crash',
      text: 'Your biggest buyers slow down and export prices tumble.',
      effects: { tot: -14, demand: -0.8 } },
    { id: 'bank-run', deck: 'world', title: 'A big bank wobbles',
      when: s => s.flags.finDereg || s.housePrice > 140,
      weight: 1.5,
      text: 'Bad property loans pile up at one of the big banks. Depositors queue outside branches.',
      effects: { demand: -1.5, approval: -2 },
      choices: [
        { label: 'Guarantee all deposits', hint: 'Calm returns, debt risk on you', effects: { add: { debt: 4 }, demand: 1.2, approval: 1 } },
        { label: 'Let it fail', hint: 'Moral hazard avoided, recession risk', effects: { demand: -2.5, add: { unrest: 6 } } }] },
    { id: 'strike', deck: 'world', title: 'National strike',
      when: s => s.unrest > 40 || s.realWageGrowth < -2,
      weight: 2,
      text: 'Unions walk out over falling real pay. Ports and trains stop.',
      effects: { demand: -0.6, supply: 0.4, approval: -2 },
      choices: [
        { label: 'Give a pay rise to public workers', hint: 'Inflation risk', effects: { add: { govSpend: 0.4, unrest: -12 }, supply: 0.3 } },
        { label: 'Hold firm', hint: 'Could drag on', effects: { add: { unrest: 6 }, demand: -0.5 } }] },
    { id: 'scandal', deck: 'world', title: 'Minister caught in a scandal',
      text: 'Your treasurer\'s travel expenses make the front page.',
      effects: { approval: -3, pc: -1 } },
    { id: 'olympics', deck: 'world', once: true, title: 'You win the Olympics bid',
      text: 'The city will host the Games in seven years. Stadiums to build, crowds to come.',
      effects: { approval: 3, mods: [{ key: 'govSpend', add: 0.4, quarters: 20 }] } },
    { id: 'world-recession', deck: 'world', title: 'Global recession',
      text: 'Your trading partners slide into recession at the same time.',
      effects: { worldGap: -3, tot: -6 } },
    { id: 'downgrade', deck: 'world', weight: 3, title: 'Credit rating cut',
      when: s => s.debt > 55 && s.deficit > 3.5 && !s.flags.downgraded,
      text: 'A ratings agency strips your top credit rating. Borrowing will cost the government, and the banks, more.',
      effects: { add: { debtRate: 0.5 }, fxPrem: -3, approval: -3, flags: { downgraded: true } } },
    { id: 'dollar-crash', deck: 'world', weight: 3, title: 'The dollar plunges',
      when: s => s.cab < -4.5 || s.nfl > 70,
      text: 'Foreign investors worry about how much the country owes the rest of the world. The dollar drops ten cents in a week.',
      effects: { fxPrem: -9 },
      choices: [
        { label: 'Defend it with foreign reserves', hint: 'Slows the fall for now', effects: { fxPrem: 5, pc: -1 } },
        { label: 'Let it fall', hint: 'Exports get cheaper, imports dearer: watch the J-curve', effects: {} }] },
    { id: 'fta', deck: 'world', once: true, title: 'Free trade agreement on the table',
      text: 'A big Asian economy offers to drop its tariffs on your farm goods and services if you drop yours on its manufactured goods.',
      effects: {},
      choices: [
        { label: 'Sign it', hint: 'Exports up, some factories close', effects: { add: { tariff: -1 }, tot: 3, approval: -1, mods: [{ key: 'productivity', per: 0.02, quarters: 8 }] } },
        { label: 'Protect local jobs', hint: 'Popular in the regions', effects: { approval: 1 } }] },
    { id: 'tariff-war', deck: 'world', from: 2016, once: true, title: 'Trade war',
      text: 'The two largest economies slap tariffs on each other. Your exports get caught in the middle.',
      effects: { worldGap: -1.2, tot: -4 },
      choices: [
        { label: 'Retaliate with tariffs', hint: 'Popular, costly', effects: { add: { tariff: 5 }, approval: 2 } },
        { label: 'Find new markets', hint: 'Slow and steady', effects: { mods: [{ key: 'worldGap', per: 0.1, quarters: 6 }] } }] },

    // history deck: scripted events, mostly
    { id: 'covid', deck: 'history', scriptedOnly: true, title: 'COVID-19 lockdowns',
      text: 'A new virus spreads worldwide. Borders close and cities lock down. Economists expect the sharpest fall in output since the Great Depression.',
      effects: { demand: -7, worldGap: -5, add: { popGrowth: -1.2 }, mods: [{ key: 'popGrowth', per: 0.12, quarters: 10, delay: 4 }] },
      choices: [
        { label: 'JobKeeper, double JobSeeker, HomeBuilder', hint: 'About 10% of GDP over two years', effects: { mods: [{ key: 'transfers', add: 5, quarters: 4, label: 'wage subsidy' }, { key: 'transfers', add: 1.5, quarters: 3, delay: 4 }, { key: 'govSpend', add: 1.5, quarters: 8 }], approval: 6, flags: { wageSubsidy: true } } },
        { label: 'Double JobSeeker only', hint: 'About 2% of GDP for a year', effects: { mods: [{ key: 'transfers', add: 2, quarters: 4 }], approval: 2 } },
        { label: 'Keep the budget tight', hint: 'Debt stays low, jobs suffer', effects: { approval: -6, add: { unrest: 8 } } }] },
    { id: 'vaccine', deck: 'history', scriptedOnly: true, title: 'Vaccines arrive',
      text: 'Vaccines roll out and borders begin to reopen. Spending floods back.',
      effects: { demand: 5, worldGap: 2.5, approval: 2 } },
    { id: 'delta', deck: 'history', scriptedOnly: true, title: 'Delta lockdowns',
      text: 'A faster variant gets loose. Sydney and Melbourne lock down for months.',
      effects: { demand: -2.5, approval: -2 } },
    { id: 'supply-chains', deck: 'history', scriptedOnly: true, title: 'Shipping jams',
      text: 'Ports are clogged and container prices are up tenfold. Everything from cars to couches is late and dearer.',
      effects: { supply: 1.6, demand: 2, mods: [{ key: 'inflation', per: 0.3, quarters: 3 }] } },
    { id: 'ukraine', deck: 'history', scriptedOnly: true, title: 'War in Ukraine',
      text: 'Russia invades Ukraine. Oil, gas and grain prices spike around the world.',
      effects: { supply: 2.4, tot: 12, mods: [{ key: 'inflation', per: 0.4, quarters: 3 }] } },
    { id: 'oil73', deck: 'history', scriptedOnly: true, title: 'OPEC oil embargo',
      text: 'Arab oil producers cut supply. The price of oil quadruples.',
      effects: { supply: 6, worldGap: -3, demand: -2, mods: [{ key: 'inflation', per: 1, quarters: 4, label: 'wage-price spiral' }] } },
    { id: 'gfc', deck: 'history', scriptedOnly: true, title: 'Global financial crisis',
      text: 'Lehman Brothers collapses. Credit markets freeze worldwide.',
      effects: { worldGap: -4, demand: -1.8, tot: -10, approval: -2 } },
    { id: 'reform-china', deck: 'history', scriptedOnly: true, title: 'Third Plenum',
      text: 'The Party meets to decide the direction of the country after a decade of upheaval. The door to reform is open.',
      effects: { pc: 3 } },

    // future deck: made-up technology and politics, 2026 to 2040
    { id: 'agents', deck: 'future', once: true, from: 2026, title: 'AI agents hit the office',
      text: 'Software agents can now do a junior analyst\'s week in an afternoon. Firms rush to adopt.',
      effects: { mods: [{ key: 'techBoost', per: 0.04, quarters: 16 }, { key: 'nairu', per: 0.06, quarters: 8 }] },
      choices: [
        { label: 'Retraining fund', hint: '0.4% of GDP for 3 years', effects: { mods: [{ key: 'govSpend', add: 0.4, quarters: 12 }, { key: 'nairu', per: -0.05, quarters: 8, delay: 4 }] } },
        { label: 'Tax AI profits', hint: 'Revenue, slower adoption', effects: { add: { taxRate: 0.5 }, mods: [{ key: 'techBoost', per: -0.02, quarters: 8 }] } },
        { label: 'Let the market sort it', hint: 'Fastest growth, most disruption', effects: { mods: [{ key: 'techBoost', per: 0.02, quarters: 8 }, { key: 'inequality', per: 0.1, quarters: 12 }] } }] },
    { id: 'fusion', deck: 'future', once: true, from: 2033, title: 'Fusion plant goes live',
      text: 'The first commercial fusion plant connects to a grid overseas. Energy costs could fall for decades.',
      effects: { mods: [{ key: 'carbonIntensity', per: -0.01, quarters: 20 }, { key: 'techBoost', per: 0.02, quarters: 10 }], tot: -6 } },
    { id: 'robots', deck: 'future', once: true, from: 2030, title: 'Humanoid robots go on sale',
      text: 'Robots that can stack shelves and lay bricks cost less than a year\'s wages.',
      effects: { mods: [{ key: 'techBoost', per: 0.03, quarters: 12 }, { key: 'nairu', per: 0.08, quarters: 8 }] },
      choices: [
        { label: 'Robot levy funds a dividend', hint: 'Fairer, slower', effects: { add: { taxRate: 0.6, transfers: 0.6 }, mods: [{ key: 'inequality', per: -0.1, quarters: 8 }] } },
        { label: 'Welcome them', hint: 'Cheaper building, angry tradies', effects: { mods: [{ key: 'housePriceDrift', per: -0.1, quarters: 8 }], approval: -2 } }] },
    { id: 'quantum-hack', deck: 'future', once: true, from: 2032, title: 'Quantum computer cracks bank encryption',
      text: 'A lab demonstrates it can break the encryption banks use. Payments freeze while systems are patched.',
      when: s => true,
      effects: { demand: -1.4, approval: -2, fxPrem: -3 } },
    { id: 'ozone-tax', deck: 'future', from: 2028, title: 'Carbon border tax',
      text: 'Your biggest customers start taxing imports by their carbon content.',
      when: s => !s.flags.carbon,
      effects: { tot: -5, worldGap: -0.5 } },
    { id: 'heat-wave', deck: 'future', from: 2027, title: 'Record heatwave',
      text: 'Fifty degrees in the west. The power grid buckles.',
      effects: { supply: 0.5, demand: -0.4, approval: -2 } },
    { id: 'pandemic2', deck: 'future', once: true, from: 2031, weight: 0.5, title: 'New pandemic',
      text: 'A new respiratory virus spreads fast. Not as bad as COVID, but borders close again.',
      effects: { demand: -3.5, worldGap: -2 },
      choices: [
        { label: 'Same playbook as 2020', hint: '2% of GDP for a year', effects: { mods: [{ key: 'transfers', add: 2, quarters: 4 }], approval: 3 } },
        { label: 'Stay open', hint: 'Cheaper, riskier', effects: { approval: -4, demand: 1 } }] },
    { id: 'green-hydrogen', deck: 'future', once: true, from: 2029, title: 'Green hydrogen deal',
      text: 'Japan and Korea offer long contracts for clean hydrogen, if you can make it at scale.',
      effects: {},
      choices: [
        { label: 'Build the hubs', hint: '1% of GDP for 4 years, new export', effects: { mods: [{ key: 'govSpend', add: 1, quarters: 16 }, { key: 'commodityShare', per: 0.003, quarters: 20, delay: 8 }, { key: 'carbonIntensity', per: -0.004, quarters: 20, delay: 8 }] } },
        { label: 'Pass', hint: 'Someone else gets it', effects: {} }] },
    { id: 'housing-crisis', deck: 'future', from: 2026, title: 'Rents hit a record',
      when: s => s.housePrice > 115,
      text: 'Median rents now eat half of a young worker\'s pay. Tent cities appear in parks.',
      effects: { approval: -3, add: { unrest: 4 } } }
  ];
  const EVENTS_BY_ID = Object.fromEntries(EVENTS.map(e => [e.id, e]));

  // ---------- ending, scoring ----------
  function checkEnd(s) {
    if (s.inflation > 50) return end(s, 'Hyperinflation', 'Prices doubled in a year. Your government fell.');
    if (s.unrest >= 100) return end(s, 'Uprising', 'Mass protests forced you out.');
    if (s.debt > 140 && s.debtRate > 9) {
      s.flags.default = true;
      return end(s, 'Default', 'Lenders stopped rolling over your debt. The IMF is in charge now.');
    }
    if (s.regime === 'democracy' && s.year === s.nextElection && s.q === 2) {
      const R = rng(0); R.state = s.rngState;
      const tpp = 50 + (s.approval - 45) * 0.45 + 1.5 * gauss(R);
      s.rngState = R.state;
      s.lastElection = { year: s.year, tpp: round(tpp, 1), won: tpp >= 50 };
      s.log.push(note(s, `Election: you got ${round(tpp, 1)}% of the two-party vote. ${tpp >= 50 ? 'Re-elected.' : 'Thrown out.'}`));
      if (tpp < 50) return end(s, 'Lost the election', `You won ${round(tpp, 1)}% after the count.`);
      s.nextElection = s.year + s.termYears;
      s.termsWon = (s.termsWon || 0) + 1;
      s.politicalCapital = clamp(s.politicalCapital + 3, 0, 10); // fresh mandate
    }
    if (s.regime === 'one-party' && s.approval < 18 && s.unrest > 70)
      return end(s, 'Removed by the Party', 'The Politburo replaced you.');
  }
  function end(s, title, text) { s.gameOver = { title, text, score: round(score(s), 1) }; }

  // Living standards score, 0 to 100. Starts near 50.
  function score(s) {
    const incomeGain = Math.log(s.gdpPerHead / s.startGdpPerHead) * 100; // % gain in real income per head
    const wageGain = Math.log(s.realWage / s.startRealWage) * 100;
    return clamp(50 + 0.5 * incomeGain + 0.4 * wageGain
      - 1.2 * Math.max(0, s.unemployment - 5)
      - 0.8 * Math.max(0, Math.abs(s.inflation - 2.5) - 1)
      - 0.06 * Math.max(0, s.debt - 60)
      - 0.3 * (s.inequality - 33)
      - 0.08 * Math.max(0, s.emissions - 100) + 0.05 * Math.max(0, 100 - s.emissions), 0, 100);
  }

  // ---------- saves ----------
  function save(s) { return JSON.stringify(s); }
  function load(json, startState) { return repair(JSON.parse(json), startState); }

  // Saves made by an older version can lack fields added later, and one bad
  // number spreads to everything in a quarter. repair() fills gaps from the
  // start's own settings (then the defaults), and if a value has gone bad it
  // uses the last good quarter in the history.
  const HIST_KEYS = ['gdpGrowth', 'gap', 'unemployment', 'inflation', 'cash', 'debt', 'deficit', 'fx', 'housePrice',
    'realWage', 'gdpPerHead', 'emissions', 'inequality', 'approval', 'unrest', 'credibility', 'cab', 'tradeBal', 'nfl', 'usd'];
  const ok = v => typeof v === 'number' && isFinite(v);
  function repair(s, startState) {
    const fixed = [];
    if (!s || typeof s !== 'object') return s;
    const src = startState || {};
    const hist = Array.isArray(s.history) ? s.history : (s.history = []);
    // the last history row where the core numbers are sound
    let good = null;
    for (let i = hist.length - 1; i >= 0; i--) {
      const r = hist[i];
      if (ok(r.unemployment) && ok(r.inflation) && ok(r.gap) && ok(r.approval)) { good = r; break; }
    }
    const fallback = k => (good && ok(good[k])) ? good[k] : ok(src[k]) ? src[k] : BASE[k];
    for (const k of Object.keys(BASE)) {
      const d = BASE[k];
      if (typeof d === 'number' && !ok(s[k])) { s[k] = fallback(k); fixed.push(k); }
      else if (s[k] === undefined) { s[k] = JSON.parse(JSON.stringify(d)); fixed.push(k); }
    }
    for (const k of ['gdpGrowth', 'deficit', 'interest', 'netIncome', 'finAccount', 'realWageGrowth', 'prevGap', 'fxPrev']) {
      if (s[k] !== undefined && !ok(s[k])) { s[k] = k === 'prevGap' ? s.gap : k === 'fxPrev' ? s.fx : (good && ok(good[k]) ? good[k] : 0); fixed.push(k); }
    }
    if (!ok(s.expInflation)) s.expInflation = s.inflation;
    if (!ok(s.potential)) { s.potential = 100; fixed.push('potential'); }
    if (s.usd === undefined || !ok(s.usd)) s.usd = s.usdPer100 * s.fx / 100;
    if (s.home && typeof s.home === 'object') {
      const h = s.home;
      for (const k of ['govSpend', 'transfers', 'taxRate', 'nairu', 'tariff'])
        if (!ok(h[k])) { h[k] = ok(src[k]) ? src[k] : s[k]; fixed.push('home.' + k); }
      if (!ok(h.nfl)) { h.nfl = ok(src.nfl) ? src.nfl : s.nfl; fixed.push('home.nfl'); }
      if (!ok(h.tradeBal)) {
        const cab0 = ok(src.cab) ? src.cab : s.cab;
        h.tradeBal = cab0 + h.nfl * (s.worldRate + 1.5) / 100; fixed.push('home.tradeBal');
      }
    }
    if (!ok(s.tradeBal) || (fixed.includes('nfl') && s.home)) s.tradeBal = s.home ? s.home.tradeBal : 0;
    if (s.temp) for (const k of Object.keys(s.temp)) if (!ok(s.temp[k])) s.temp[k] = 0;
    if (Array.isArray(s.mods)) s.mods = s.mods.filter(m => m && Object.values(m).every(v => typeof v !== 'number' || ok(v)));
    if (!ok(s.startGni)) s.startGni = ok(src.gni) ? src.gni : BASE.gni;
    if (hist.length && !ok(hist[0].nairu)) backfill(s, src);
    // history rows: fill gaps so charts do not drop to zero or show NaN
    for (const r of hist) for (const k of Object.keys(r)) {
      if (r[k] === null || (typeof r[k] === 'number' && !isFinite(r[k]))) { if (good && ok(good[k])) r[k] = good[k]; }
    }
    for (const r of hist) for (const k of HIST_KEYS) {
      if (!ok(r[k])) {
        const v = (good && ok(good[k])) ? good[k] : ok(s[k]) ? s[k] : null;
        if (v !== null && (r[k] !== undefined || ['cab', 'tradeBal', 'nfl', 'usd'].includes(k))) { r[k] = v; }
      }
    }
    for (const r of hist) if (!ok(r.score)) r.score = good && ok(good.score) ? good.score : 50;
    if (fixed.length) s.repaired = (s.repaired || 0) + 1;
    return s;
  }

  // Older saves have no HDI, full-employment or home price columns. Rebuild them
  // from the numbers those saves do have.
  function backfill(s, src) {
    const h = s.history, w0 = s.startRealWage || 100, years = (h[h.length - 1].t - h[0].t) || 0;
    let cpi = 100;
    const at = k => ok(src[k]) ? src[k] : BASE[k];
    h.forEach((r, i) => {
      const age = r.t - h[0].t;
      if (i && ok(r.inflation)) cpi *= 1 + r.inflation / 400;
      r.nairu = s.home ? s.home.nairu : s.nairu;
      r.trend = round(s.potentialGrowth, 2);
      r.debtLimit = debtLimit(s);
      if (!ok(r.tot)) r.tot = round(s.tot, 1);
      if (ok(r.housePrice) && ok(r.realWage)) r.homes = round(r.housePrice / (cpi / 100) / (r.realWage / w0), 1);
      if (ok(r.emissions)) r.emissionsMt = round(r.emissions / 100 * (s.emissionsMt || 500), 0);
      if (ok(r.gdpGrowth)) r.growth4 = growth4(h, i);
      const infl = ok(r.inflationYoY) ? r.inflationYoY : s.target;
      r.rule = round(clamp(s.rstar + s.target + 1.5 * (infl - s.target) + 0.5 * (r.gap || 0), 0.1, 20), 2);
      const people = { lifeExp: at('lifeExp') + 0.06 * age, meanSchool: at('meanSchool') + 0.032 * age, expSchool: at('expSchool'),
        gni: at('gni') * (ok(r.gdpPerHead) && s.startGdpPerHead ? r.gdpPerHead / s.startGdpPerHead : 1) };
      r.hdi = round(hdi(people), 4);
    });
    s.cpi = cpi;
    s.lifeExp = at('lifeExp') + 0.06 * years; s.meanSchool = at('meanSchool') + 0.032 * years; s.expSchool = at('expSchool');
    s.gni = s.startGni * (s.startGdpPerHead ? s.gdpPerHead / s.startGdpPerHead : 1);
    h.forEach(r => { r.hits = TARGETS.filter(k => target(s, k, r).status === 'ok').length; });
  }

  // Advance several quarters (fast forward), stopping on events that need a choice.
  function fastForward(s, quarters, autoChoose) {
    for (let i = 0; i < quarters && !s.gameOver; i++) {
      step(s);
      if (s.pending) {
        if (autoChoose) choose(s, autoChoose(s, s.pending));
        else break;
      }
    }
    return s;
  }

  // What it would cost to move several dials at once (for the UI preview).
  function costOf(s, changes) {
    let c = 0; for (const k in changes) c += dialCost(s, k, s[k], changes[k]); return c;
  }

  return { newGame, step, choose, setDial, enact, availableReforms, fastForward, costOf, yoy, needs,
           save, load, repair, score, hdi, target, TARGETS, DIALS, REFORMS, EVENTS, rng, taylor };
});
