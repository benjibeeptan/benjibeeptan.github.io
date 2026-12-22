/* Hindsight economic engine.
   Runs one country quarter by quarter. No DOM, so the same file runs in the
   browser (window.Hindsight) and in Node (require). All rates are % a year,
   ratios are % of GDP, the output gap is % of potential output. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./news.js'), require('./china.js'));
  else root.Hindsight = factory(root.HindsightNews, root.HindsightChina);
})(typeof self !== 'undefined' ? self : this, function (News, China) {
  'use strict';

  // ---------- small helpers ----------
  const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
  const round = (x, d = 1) => Math.round(x * 10 ** d) / 10 ** d;

  // A country with its own rules, bills and events keeps them in its own file. No `land` means the Australian ones.
  const LANDS = { china: China };
  const landOf = s => LANDS[s.land] || null;
  const judged = s => s.regime === 'democracy' || !!(landOf(s) || {}).judged;      // economists mark you, and losing a vote doesn't end the game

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
    camps: { unions: 56, business: 56, treasury: 56 },   // how the three lobbies feel about you, 0 to 100
    tradeShift: 0,                                       // lasting changes to what the country saves and sells abroad, % of GDP
    strikes: 0, wire: null, wireSeen: {}, wireAt: {}, eventAt: {}, falls: {},     // warnings from the panel of economists, the ticker, governments and crises that have fallen on you
    // a country that isn't fully a market yet: how much of the price list the state sets, the inflation hidden behind it, how short
    // goods are, how long the queues get, how hard interest rates bite, and the exchange rate after inflation
    land: null, band: 0.5, controls: 0, pent: 0, scarcity: 0, queues: 0, bite: 1, closed: false, rfx: 100, rfxSlow: 100,
    crisis: {}, patience: 0, snap: false,                // crises under way, the Prime Minister's patience, a snap election called
    temp: { demand: 0, supply: 0, approval: 0, fxPrem: 0 },
    you: null, riots: 0, rioting: false,                 // the player's Treasurer, and how many riots they have sat through
    acted: 0, rateLag: 0, lean: 0, ghost: null, techBoost: 0, housePriceDrift: 0,
    // human development: the UN's three ingredients, and how fast voters expect the index to rise
    lifeExp: 84.2, meanSchool: 13, expSchool: 20.6, gni: 59000, hdiPace: 0.0014,
    cpi: 100, potentialGrowth: 1.7,
    // your own career: savings, yearly reviews, records, and what voters asked you to fix
    worldIndex: 100, fxSlow: 100, gdpShare: 1.6, exportShare: 1.3, wealthShare: 2.5,   // % of the world: IMF, WTO and UBS figures, roughly
    purse: 0, legacy: 0, reviews: [], awards: {}, streaks: {}, pledge: null, lastPoll: 0, bulletins: []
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
    s.potential = 100; // index of potential output, start = 100
    s.startGdpPerHead = s.gdpPerHead;
    s.startRealWage = s.realWage;
    s.scripted = (start.scripted || []).map(e => ({ ...e }));
    s.startGni = s.gni; s.fxSlow = s.fx;
    s.potentialGrowth = s.popGrowth * 0.85 + s.productivity - 0.05;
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

  const dialOf = (s, key) => ({ ...DIALS[key], ...(((landOf(s) || {}).dials || {})[key] || {}) });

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
    if (!DIALS[key]) throw new Error('No dial ' + key);
    const d = dialOf(s, key);
    value = clamp(Math.round(value / d.step) * d.step, d.min, d.max);
    const cost = dialCost(s, key, s[key], value);
    if (key === 'cash' && s.cbIndependent && value !== s[key]) {
      // leaning on an independent central bank: it moves, but trust falls
      s.credibility = clamp(s.credibility - 0.15, 0, 1);
      s.override = true;
      s.log.push(note(s, 'You overrode the central bank. Markets noticed.'));
    }
    s.approval = clamp(s.approval - cost, 5, 90);
    const d1 = value - s[key];      // every move pleases someone and annoys someone else
    if (key === 'govSpend' || key === 'transfers') sway(s, { unions: 3 * d1, treasury: -2.5 * d1 });
    if (key === 'taxRate') sway(s, { business: -4 * d1, treasury: 2.5 * d1 });
    if (key === 'tariff') sway(s, { unions: 0.5 * d1, business: -0.6 * d1 });
    s[key] = value; s.acted = s.year;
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
      mods: [{ key: 'productivity', per: 0.02, quarters: 12 }, { key: 'nairu', per: 0.03, quarters: 6 }] },
    { id: 'wages-accord', area: 'Jobs', name: 'Wages accord with the unions', cost: 2,
      when: s => s.regime === 'democracy' && !s.flags.accord,
      blurb: 'Unions hold back pay claims in return for a social wage. Inflation cools without a recession.',
      now: s => { s.flags.accord = true; s.expInflation -= 1; },
      mods: [{ key: 'transfers', per: 0.1, quarters: 8 }] },
    { id: 'minwage', area: 'Jobs', name: 'Raise the minimum wage', cost: 1, repeat: true,
      when: s => s.lastMinWage == null || s.quarter - s.lastMinWage >= 4,
      blurb: 'Lift the legal minimum by 5%. The lowest paid take home more and the gap narrows. It pushes prices up, more so when inflation is already high, and if jobs are already scarce some small firms stop hiring. Once a year.',
      now: s => {
        const slack = Math.max(0, s.unemployment - s.nairu);      // it bites when workers are easy to replace
        s.lastMinWage = s.quarter; s.realWage *= 1.006; if (ok(s.wageTrend)) s.wageTrend *= 1.006; s.inequality -= 0.35; s.temp.approval += 1.2;
        s.temp.supply += 0.35 + 0.15 * clamp(s.inflation - 3, 0, 4);     // when prices are already running, other wages chase it
        s.nairu += 0.01 + 0.06 * Math.min(3, slack);
      } },
    { id: 'labour-dereg', area: 'Jobs', name: 'Enterprise bargaining (looser labour laws)', cost: 3,
      when: s => !s.flags.labourDereg,
      blurb: 'Easier to hire and fire. More jobs over time, weaker pay for the bottom.',
      now: s => { s.flags.labourDereg = true; s.temp.approval -= 5; },
      mods: [{ key: 'nairu', per: -0.04, quarters: 16 }, { key: 'productivity', per: 0.012, quarters: 12, delay: 2 }, { key: 'inequality', per: 0.08, quarters: 16 }] },
    { id: 'jobguarantee', area: 'Jobs', name: 'Wage subsidy scheme (JobKeeper)', cost: 1,
      when: s => s.gap < -3 && !s.flags.wageSubsidy,
      blurb: 'Pay firms to keep workers on during a crisis. Expensive, and it keeps people attached to jobs.',
      now: s => { s.flags.wageSubsidy = true; s.temp.approval += 1.5; s.mods.push({ key: 'transfers', per: 0, set: 4, quarters: 4, label: 'wage subsidy' }); } },
    { id: 'tariff-cut', area: 'Trade', name: 'Free trade deal', cost: 2,
      when: s => s.tariff > 2,
      blurb: 'Halve tariffs with your biggest partners. Cheaper goods, factories under pressure.',
      now: s => { const cut = s.tariff - Math.round(s.tariff / 2); s.tariff -= cut; s.temp.approval -= 2;
        s.mods.push({ key: 'productivity', per: 0.006 * Math.min(8, cut), quarters: 12, delay: 0 }); } },
    { id: 'infra', area: 'Build', name: 'Infrastructure blitz', cost: 1,
      when: s => !s.flags.infra,
      blurb: 'Roads, rail and power. Costs 1.5% of GDP a year for four years, lifts growth after. Prices rise while you build and ease once it is finished.',
      now: s => { s.flags.infra = true; s.temp.approval += 0.8; },
      mods: [{ key: 'govSpend', per: 0, add: 1.5, quarters: 16, label: 'infrastructure' },
             { key: 'productivity', per: 0.02, quarters: 20, delay: 8 }] },
    { id: 'education', area: 'Build', name: 'Free university and TAFE', cost: 2,
      when: s => !s.flags.education,
      blurb: 'Costs 0.8% of GDP a year. Pays off slowly, a decade out.',
      now: s => { s.flags.education = true; s.temp.approval += 1.6; },
      mods: [{ key: 'govSpend', per: 0, add: 0.8, quarters: 60, label: 'education' },
             { key: 'productivity', per: 0.015, quarters: 24, delay: 20 },
             { key: 'nairu', per: -0.02, quarters: 15, delay: 10 },
             { key: 'inequality', per: -0.05, quarters: 24, delay: 12 }] },
    { id: 'dental', area: 'People', name: 'Dental and mental health in Medicare', cost: 2,
      when: s => !s.flags.dental,
      blurb: 'Free check-ups and care for everyone. Costs 0.7% of GDP a year. People live longer and miss less work.',
      now: s => { s.flags.dental = true; s.temp.approval += 2; },
      mods: [{ key: 'govSpend', per: 0, add: 0.7, quarters: 60, label: 'dental' },
             { key: 'productivity', per: 0.006, quarters: 16, delay: 6 },
             { key: 'inequality', per: -0.04, quarters: 20, delay: 2 }] },
    { id: 'skills', area: 'Jobs', name: 'Retraining and job matching', cost: 1,
      when: s => !s.flags.skills,
      blurb: 'Retrain people whose industries are shrinking and match them to vacancies. Costs 0.3% of GDP a year for five years.',
      now: s => { s.flags.skills = true; s.temp.approval += 0.4; },
      mods: [{ key: 'govSpend', per: 0, add: 0.3, quarters: 20, label: 'skills' },
             { key: 'nairu', per: -0.03, quarters: 14, delay: 2 }] },
    { id: 'carbon', area: 'Planet', name: 'Carbon price', cost: 3,
      when: s => !s.flags.carbon,
      blurb: 'Make polluters pay. Emissions fall, power bills rise, revenue comes in.',
      now: s => { s.flags.carbon = true; s.taxRate += 1; s.temp.supply += 1; s.temp.approval -= 4; },
      mods: [{ key: 'carbonIntensity', per: -0.007, quarters: 40 }] },
    { id: 'renewables', area: 'Planet', name: 'Renewables build-out', cost: 1,
      when: s => !s.flags.renewables,
      blurb: 'Public money for solar, wind and storage: 1% of GDP a year for five years.',
      now: s => { s.flags.renewables = true; s.temp.approval += 0.6; },
      mods: [{ key: 'govSpend', per: 0, add: 1, quarters: 20, label: 'renewables' },
             { key: 'renewables', per: 1.5, quarters: 24, delay: 2 },
             { key: 'carbonIntensity', per: -0.004, quarters: 30, delay: 4 }] },
    { id: 'housing', area: 'Build', name: 'Zoning reform and public housing', cost: 2,
      when: s => !s.flags.housing,
      blurb: 'Let cities build up. Rents and prices ease over a decade, and more people can live near good jobs.',
      now: s => { s.flags.housing = true; s.temp.approval -= 0.8; },
      mods: [{ key: 'housePriceDrift', per: -0.06, quarters: 16, delay: 4 }, { key: 'productivity', per: 0.01, quarters: 16, delay: 4 }, { key: 'inequality', per: -0.02, quarters: 24, delay: 6 }] },
    { id: 'migration-up', area: 'People', name: 'Raise migration', cost: 1, repeat: true,
      when: s => s.popGrowth < 2.2 && intakeOpen(s),
      blurb: 'More young, skilled workers. The economy can make more, and skill gaps close. They also spend and need homes from day one, so rents rise first, less so if you have already let cities build. Once a year.',
      now: s => intake(s, 1) },
    { id: 'migration-down', area: 'People', name: 'Cut migration', cost: 1, repeat: true,
      when: s => s.popGrowth > 0.4 && intakeOpen(s),
      blurb: 'Fewer arrivals. Rents ease and voters approve. Then jobs go unfilled, the workforce ages faster and the economy can make less. Once a year.',
      now: s => intake(s, -1) },
    { id: 'gst', area: 'Tax', name: 'Raise the GST to 15%', cost: 3,
      when: s => !s.flags.gst,
      blurb: 'Tax spending more and income less, with extra welfare to soften it. Prices jump once, and the tax system wastes less.',
      now: s => { s.flags.gst = true; s.taxRate += 1.2; s.transfers += 0.5; s.temp.supply += 2.5; s.temp.approval -= 6; },
      mods: [{ key: 'productivity', per: 0.015, quarters: 12, delay: 2 }] },
    { id: 'competition', area: 'Markets', name: 'National competition policy', cost: 2,
      when: s => !s.flags.competition,
      blurb: 'Open protected industries (power, ports, telcos) to competition. Lower prices and faster productivity over a decade.',
      now: s => { s.flags.competition = true; s.expInflation -= 0.2; s.temp.approval -= 1; },
      mods: [{ key: 'productivity', per: 0.022, quarters: 16, delay: 2 }, { key: 'tradeShift', per: 0.02, quarters: 14, delay: 4 }] },
    // ---- v16 bills. Each size is taken from the study named beside it ----
    // PBO ECR-2025-3463: 10% on wealth over $1b raises $14.1b in year one, falling in a straight line to $1.4b in year ten as fortunes shrink, move or hide.
    // Jakobsen et al. (AER): 1 point more wealth tax means about 2% fewer very rich residents and 0.1% less output, so ten points cost roughly 1%.
    { id: 'billionaires', area: 'Tax', name: 'Billionaire tax', cost: 2,
      when: s => !s.flags.billionaires,
      blurb: 'Take 10% a year of every fortune above $1 billion. It raises 0.45% of GDP in the first year, then less each year as fortunes shrink, hide or board a plane. By year ten there is little left to tax.',
      now: s => { s.flags.billionaires = true; s.inequality -= 0.5; },
      mods: [8, 16, 24, 32, 40].map(q => ({ key: 'breaks', per: 0, add: -0.09, quarters: q, label: 'billionaire tax' }))
        .concat([{ key: 'inequality', per: -0.03, quarters: 24 }, { key: 'productivity', per: -0.014, quarters: 12, delay: 2 }]) },
    // Senate inquiry 2026: a 25% levy is put at $80b to $120b over ten years, and up to $17b in a year of high prices.
    { id: 'gas-tax', area: 'Tax', name: 'Gas export tax', cost: 2,
      when: s => s.commodityShare > 0.2 && !s.flags.gasTax,
      blurb: 'A 25% tax on gas sold overseas. It raises about 0.35% of GDP a year. Gas companies pay most of it, and they take out full-page ads about it. Some new projects never start.',
      now: s => { s.flags.gasTax = true; s.temp.fxPrem -= 1; },
      mods: [{ key: 'breaks', per: 0, add: -0.35, quarters: 400, label: 'gas export tax' }, { key: 'productivity', per: -0.005, quarters: 12, delay: 2 }] },
    // Grattan 2018: up to $17b a year more GDP, just under 1%. NSW Treasury: home prices and rents up to 6% lower in the long run.
    { id: 'land-tax', area: 'Tax', name: 'Swap stamp duty for land tax', cost: 3,
      when: s => !s.flags.landTax,
      blurb: 'Stop taxing people for moving house and tax the land a little every year instead. People move for better jobs and downsize when they want to. Home owners will tell you what they think.',
      now: s => { s.flags.landTax = true; },
      mods: [{ key: 'productivity', per: 0.0125, quarters: 12, delay: 2 }, { key: 'housePriceDrift', per: -0.024, quarters: 12, delay: 2 }] },
    // Productivity Commission 2024: $4.7b a year on top of what is spent now.
    { id: 'childcare', area: 'People', name: 'Three days of childcare for every child', cost: 1,
      when: s => !s.flags.childcare,
      blurb: 'Costs 0.16% of GDP a year. Parents who want to work can, and the children who start school furthest behind catch up a bit.',
      now: s => { s.flags.childcare = true; s.temp.approval += 1.2; },
      mods: [{ key: 'govSpend', per: 0, add: 0.16, quarters: 400, label: 'childcare' }, { key: 'productivity', per: 0.006, quarters: 16, delay: 3 }, { key: 'inequality', per: -0.025, quarters: 20, delay: 3 }] },
    // Diamond, McQuade and Qian 2019, San Francisco: landlords cut rental supply 15% and rents rose 5.1% across the city.
    { id: 'rent-freeze', area: 'People', name: 'Two-year rent freeze', cost: 1,
      when: s => !s.flags.rentFreeze,
      blurb: 'No rent rises for two years. Renters stay put and cheer. Some landlords sell up or stop building, so rents climb faster once it ends.',
      now: s => { s.flags.rentFreeze = true; s.temp.supply -= 0.5; s.temp.approval += 1.6; },
      mods: [{ key: 'inflation', per: -0.15, quarters: 6 }, { key: 'inequality', per: -0.05, quarters: 8 }, { key: 'inflation', per: 0.25, quarters: 6, delay: 8 }, { key: 'housePriceDrift', per: 0.024, quarters: 10, delay: 6 }, { key: 'inequality', per: 0.05, quarters: 8, delay: 8 }, { key: 'productivity', per: -0.006, quarters: 8, delay: 4 }] },
    // Carry et al. 2026 on France: hours down 6%, output per hour up 2%, output down 1%. Without the payroll tax cuts employment would have fallen 3.8%.
    { id: 'short-week', area: 'Jobs', name: 'Four-day week', cost: 3,
      when: s => !s.flags.shortWeek,
      blurb: 'Same weekly pay, one less day. People work harder in the hours they have, but not by enough to cover the lost day, so output slips and some small firms hire fewer people. Everyone else is at the beach.',
      now: s => { s.flags.shortWeek = true; s.temp.supply += 0.8; s.temp.approval += 1.5; s.lifeExp += 0.1; },
      mods: [{ key: 'productivity', per: -0.014, quarters: 10 }, { key: 'nairu', per: 0.03, quarters: 8 }] },
    // High Speed Rail Authority: $70b to $90b, first trains about 2037. That is close to 3% of GDP.
    { id: 'fast-rail', area: 'Build', name: 'High-speed rail', cost: 2,
      when: s => !s.flags.fastRail && s.year < 2036,
      blurb: 'Sydney to Newcastle in an hour. Costs 0.3% of GDP a year for ten years, and nobody rides it until the end. Then two cities start to work like one.',
      now: s => { s.flags.fastRail = true; s.temp.approval += 0.6; },
      mods: [{ key: 'govSpend', per: 0, add: 0.3, quarters: 40, label: 'high-speed rail' }, { key: 'productivity', per: 0.02, quarters: 12, delay: 38 }, { key: 'carbonIntensity', per: -0.002, quarters: 12, delay: 38 }] },
    // Vivalt et al. 2024, US$1,000 a month: people receiving it were about 2 points less likely to work.
    { id: 'basic-income', area: 'People', name: 'Basic income', cost: 3,
      when: s => !s.flags.basicIncome && s.transfers <= 16,
      blurb: 'A payment for every adult, no questions asked. Costs 4% of GDP a year, and income tax pays for 2.5% of it. The gap between rich and poor shrinks a lot. A few people work less.',
      now: s => { s.flags.basicIncome = true; s.transfers += 4; s.taxRate += 2.5; s.temp.approval += 1; s.inequality -= 0.6; },
      mods: [{ key: 'inequality', per: -0.05, quarters: 20 }, { key: 'productivity', per: -0.02, quarters: 12, delay: 1 }] },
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
    // Super: 3 points of wages is about 1.4% of GDP. Households save about 30% less elsewhere (Treasury 2011), and
    // about 80% comes out of pay rises within two or three years (Grattan 2020). The tax breaks cost the budget.
    { id: 'super', area: 'Trade', name: 'Raise compulsory super', cost: 2,
      when: s => !s.flags.super,
      blurb: 'Employers put another 3% of pay into super, phased in over three years. The country saves more, so it borrows less from abroad. Workers pay for most of it with smaller pay rises, and the tax breaks cost the budget.',
      now: s => { s.flags.super = true; s.temp.approval -= 0.5; },
      mods: [{ key: 'tradeShift', per: 0.075, quarters: 12, delay: 1 }, { key: 'realWage', per: -0.2, quarters: 12, delay: 1 }, { key: 'wageTrend', per: -0.2, quarters: 12, delay: 1 }, { key: 'breaks', per: 0, add: 0.25, quarters: 400, label: 'super tax breaks' }] },
    { id: 'exporters', area: 'Trade', name: 'Back new export industries', cost: 1,
      when: s => !s.flags.exporters,
      blurb: 'Process minerals here, help new exporters find buyers. Costs 0.4% of GDP a year for five years, and exports follow slowly. The Treasury says you are picking winners, and workers leave better firms to join the ones you picked.',
      now: s => { s.flags.exporters = true; },
      mods: [{ key: 'govSpend', per: 0, add: 0.4, quarters: 20, label: 'export industries' }, { key: 'tradeShift', per: 0.05, quarters: 16, delay: 4 }, { key: 'productivity', per: -0.004, quarters: 10, delay: 2 }] },
    { id: 'sovereign-fund', area: 'Trade', name: 'Sovereign wealth fund', cost: 2,
      when: s => s.commodityShare > 0.2 && !s.flags.fund,
      blurb: 'Bank part of resource revenue and invest it overseas. A steadier currency and less owed abroad, but less to spend at home.',
      now: s => { s.flags.fund = true; },
      mods: [{ key: 'tradeShift', per: 0.025, quarters: 12, delay: 1 }, { key: 'breaks', per: 0, add: 0.2, quarters: 400, label: 'fund deposits' }] }
  ];

  // Migration. The evidence: more migrants raise output and, a little, output per person (IMF WEO April 2020, ch. 4;
  // Productivity Commission 2016; Treasury, Shaping a Nation, 2018), with no clear effect on inflation overall because
  // they add to demand and supply together (RBA, November 2023). The strain is on housing.
  const intakeOpen = s => s.lastIntake == null || s.quarter - s.lastIntake >= 4;
  function intake(s, d) {
    s.lastIntake = s.quarter; s.popGrowth += 0.5 * d; s.temp.approval -= d; s.temp.demand += 0.2 * d;
    s.mods.push({ key: 'housePriceDrift', per: (s.flags.housing ? 0.04 : 0.1) * d, quarters: 4, delay: 0 },
      { key: 'nairu', per: -0.015 * d, quarters: 6, delay: 2 }, { key: 'productivity', per: 0.005 * d, quarters: 10, delay: 3 });
  }

  // Big reforms need enough approval to get through parliament.
  const NEEDS = { 1: 30, 2: 38, 3: 45 };
  function needs(r) { return NEEDS[r.cost] || 40; }
  // who has to agree: parliament follows the polls, the Politburo also listens to the planners
  const backing = s => landOf(s) ? landOf(s).backing(s) : s.approval;

  function availableReforms(s) {
    return REFORMS.filter(r => (r.land || null) === (s.land || null) && (r.repeat || !s.flags['done_' + r.id]) && (!r.when || r.when(s)));
  }

  // What voters think of a bill on the day it passes: free dental is popular, a new tax on food is not.
  const BILL_VOTERS = {
    dental: 3, education: 2.5, jobguarantee: 3, infra: 1.5, minwage: 1.5, firb: 1.5, renewables: 1, 'migration-down': 1, 'wages-accord': 1, 'sovereign-fund': 1, skills: 0.5, exporters: 0.5, super: -1,
    billionaires: 3, 'gas-tax': 3, childcare: 2.5, 'rent-freeze': 3, 'short-week': 2.5, 'fast-rail': 1.5, 'basic-income': 0.5, 'land-tax': -4,
    cbi: 0, qe: 0, 'defend-dollar': 0, competition: -0.5, housing: -1, peg: -1, sez: -1, politicise: -1,
    float: -1.5, 'dereg-finance': -1.5, 'tariff-cut': -1.5, 'migration-up': -1.5, privatise: -4.5, 'labour-dereg': -4.5, gst: -4.5, carbon: -4.5
  };
  for (const k in LANDS) { LANDS[k].BILLS.forEach(b => REFORMS.push({ land: k, ...b })); Object.assign(BILL_VOTERS, LANDS[k].VOTERS); }
  function voters(r) { return BILL_VOTERS[r.id] == null ? -r.cost * 1.5 : BILL_VOTERS[r.id]; }

  function enact(s, id, force) {
    const r = REFORMS.find(x => x.id === id);
    if (!r) throw new Error('No reform ' + id);
    if (r.when && !r.when(s)) return { ok: false, reason: 'Not available now' };
    if (!force && backing(s) < needs(r)) return { ok: false, reason: landOf(s) ? `Needs ${needs(r)}% backing in the Politburo` : `Needs ${needs(r)}% approval to get through parliament`, needs: needs(r) };
    s.approval = clamp(s.approval + voters(r), 5, 90);
    if (r.now) r.now(s);
    (r.mods || []).forEach(m => s.mods.push({ ...m, delay: m.delay || 0 }));
    sway(s, BILL_CAMPS[id]);
    if (!r.repeat) s.flags['done_' + id] = s.year + ' Q' + s.q;
    if (!r.repeat) s.legacy += r.cost * 5;   // history remembers who changed things
    s.log.push(note(s, r.name + '.'));
    s.acted = s.year;
    return { ok: true, cost: r.cost };
  }

  // ---------- the three camps ----------
  // Unions, business and the Treasury all want something from you, and usually not the same thing.
  // Neglect one for long enough and it acts: strikes, capital flight, lenders walking away.
  const BILL_CAMPS = {
    privatise: { unions: -14, business: 10, treasury: 8 }, 'wages-accord': { unions: 16, business: -4 }, 'labour-dereg': { unions: -20, business: 14 },
    'dereg-finance': { business: 10 }, minwage: { unions: 11, business: -9 }, 'tariff-cut': { unions: -8, business: 7 }, infra: { unions: 6, business: 6, treasury: -7 }, education: { unions: 6, treasury: -5 },
    dental: { unions: 6, treasury: -5 }, super: { unions: 8, business: -9, treasury: -3 }, exporters: { business: 8, treasury: -9, unions: 4 }, skills: { unions: 5, business: 4 }, carbon: { business: -12, treasury: 6 }, renewables: { treasury: -6 }, housing: { unions: 4, business: 3 },
    gst: { unions: -9, business: 5, treasury: 14 }, competition: { unions: -5, business: -5, treasury: 5 }, firb: { business: -8 }, 'sovereign-fund': { treasury: 9 },
    billionaires: { unions: 11, business: -17, treasury: 3 }, 'gas-tax': { unions: 7, business: -12, treasury: 9 }, 'land-tax': { treasury: 7, business: 4, unions: -3 }, childcare: { unions: 7, business: 3, treasury: -4 }, 'rent-freeze': { unions: 9, business: -12, treasury: -4 },
    'short-week': { unions: 17, business: -18, treasury: -4 }, 'fast-rail': { unions: 7, business: 5, treasury: -10 }, 'basic-income': { unions: 12, business: -11, treasury: -12 },
    politicise: { treasury: -18, business: -10 }, cbi: { treasury: 12, business: 6 }, jobguarantee: { unions: 10, business: 6, treasury: -6 },
    'migration-up': { business: 6, unions: -3 }, 'migration-down': { business: -6, unions: 2 }
  };
  for (const k in LANDS) Object.assign(BILL_CAMPS, LANDS[k].CAMPS);
  function sway(s, by) { if (by && s.camps) for (const k in by) s.camps[k] = clamp(s.camps[k] + by[k], 0, 100); }
  function driftCamps(s) {
    const c = s.camps, h = s.home || s, tired = Math.min(12, s.quarter / 4), pull = landOf(s) ? landOf(s).pulls(s, tired) : {     // the honeymoon wears off
      unions: 60 - tired + 4 * clamp(s.realWageGrowth, -4, 3) - 3 * Math.max(0, s.unemployment - s.nairu - 0.5) + (s.flags.accord ? 5 : 0),
      business: 60 - tired - 3 * Math.max(0, s.taxRate - h.taxRate) - 1.5 * Math.max(0, s.inflation - 4) - 2 * Math.max(0, s.cash - 5) - 0.8 * Math.max(0, s.tariff - 10) + 2 * clamp(s.gap, -3, 2),
      treasury: 60 - tired - 4 * Math.max(0, s.deficit - 3) - 0.4 * Math.max(0, s.debt - debtLimit(s)) - 20 * Math.max(0, 0.5 - s.credibility) + 3 * clamp(-s.deficit, 0, 2)
    };
    for (const k in pull) c[k] = clamp(c[k] + 0.05 * (pull[k] - c[k]), 0, 100);
  }
  // How safe your own job is, from the things that can end it.
  function jobSafety(s) {
    if (s.gameOver) return { level: 3, word: 'Gone', why: s.gameOver.title };
    if (judged(s)) {      // your job rests on the economists' marks, not the polls
      const n = s.strikes;
      return { level: n >= 3 ? 2 : n ? 1 : 0, word: ['Safe', '1 warning', '2 warnings', 'Last warning'][Math.min(3, n)], n,
        why: n >= 3 ? 'one more D or F from the economists and you are out' : 'a B or better in December wipes one off' };
    }
    const c = s.camps, low = Object.keys(c).filter(k => c[k] < 30), soon = s.regime === 'democracy' && s.nextElection - s.year <= 1;
    const risk = Math.max(0, 40 - s.approval) * (soon ? 3 : 1.6) + Math.max(0, s.unrest - 35) * 1.2 + low.length * 12 + s.patience * 10;
    const why = s.unrest > 65 ? 'the streets are burning' : s.patience >= 2 ? 'the Prime Minister is losing patience' : s.approval < 40 && soon ? 'an election is close and voters are unhappy'
      : low.length ? { unions: 'the unions are furious', business: 'business is pulling its money out', treasury: 'the Treasury has lost faith in you' }[low[0]] : s.approval < 40 ? 'voters are unhappy' : 'nobody is after it today';
    return risk >= 48 ? { level: 2, word: 'By a thread', why } : risk >= 18 ? { level: 1, word: 'Shaky', why } : { level: 0, word: 'Safe', why };
  }
  const local = (s, id) => landOf(s) ? landOf(s).prefix + id : id;      // each country tells the same crisis its own way
  // Crises come in steps, and each step gives you a way out that annoys somebody else.
  function crisis(s) {
    const c = s.camps, x = s.crisis, since = k => x[k] == null ? 99 : s.quarter - x[k];
    if (c.unions > 50 && s.unrest < 40) { delete x.bans; delete x.general; }
    let id = null;
    if (s.unrest > 65 && since('burning') > 2) id = 'burning';
    else if (s.patience >= 2 && since('warning') > 8) id = 'warning';
    else if (c.unions < 26 && x.bans != null && since('bans') >= 2 && since('general') > 3) id = 'general';
    else if (c.unions < 36 && x.bans == null) id = 'bans';
    else if (since('bankrun') > 8 && ((c.treasury < 20 && since('lenders') >= 2 && since('lenders') < 40) || (c.business < 18 && since('flight') >= 2 && since('flight') < 40))) id = 'bankrun';
    else if (c.treasury < 27 && since('lenders') > 7) id = 'lenders';
    else if (c.business < 27 && since('flight') > 7) id = 'flight';
    if (!id) return false;
    x[id] = s.quarter; raise(s, EVENTS_BY_ID[local(s, id)]); return true;
  }
  // Now and then two camps want opposite things and you have to pick. It happens more when someone is already angry.
  function showdown(s) {
    if (s.quarter < 4) return false;
    const R = rng(0); R.state = s.rngState; const c = s.camps, sore = Math.max(0, 45 - Math.min(c.unions, c.business, c.treasury)) / 100;
    let ev = null;
    if (R.next() < 0.36 + sore) {
      const pool = EVENTS.filter(e => e.deck === (landOf(s) ? landOf(s).pressure : 'pressure') && !e.step && !tooSoon(s, e) && (!e.when || e.when(s)) && (!e.from || s.year >= e.from) && (!e.until || s.year <= e.until)), w = e => (e.weight || 1) / (1 + 4 * (s.eventsSeen[e.id] || 0));
      let pick = R.next() * pool.reduce((a, e) => a + w(e), 0);
      for (const e of pool) { pick -= w(e); if (pick <= 0) { ev = e; break; } }
    }
    s.rngState = R.state;
    if (ev) raise(s, ev);
    return !!ev;
  }

  // ---------- what moves a number ----------
  // Runs the country forward two years with one thing changed and everything else (luck included)
  // the same, so the answer reflects today's economy. Returns moves sorted by how much they matter.
  function whatMoves(s, key, quarters = 8, later = 24) {
    const read = r => r;
    const run = tweak => {
      const h = s.history, c = JSON.parse(JSON.stringify({ ...s, history: [], log: [], reviews: [], bulletins: [], pending: null, offer: null }));
      c.history = h.slice(); c.dry = true; c.approval = 60; c.endYear = 2999;
      if (tweak) tweak(c);
      const at = [];
      for (let i = 1; i <= later; i++) { step(c); if (i === quarters || i === later) at.push(read(c.history[c.history.length - 1])); }
      return at;
    };
    const base = run(null), out = [];
    const add = (kind, id, dir, name, tweak) => { const r = run(tweak), v = x => key === 'gini' ? x.inequality : x[key], d = v(r[0]) - v(base[0]); if (ok(d)) out.push({ kind, id, dir, name, d, later: v(r[1]) - v(base[1]), costs: sideEffects(s, key, base[0], r[0]) }); };
    const size = { taxRate: 1, govSpend: 1, transfers: 1, tariff: 5, cash: 1 };
    for (const k in DIALS) if (k !== 'cash' || !s.cbIndependent) for (const dir of [1, -1]) {
      const d = dialOf(s, k), v = s[k] + dir * size[k]; if (v < d.min || v > d.max) continue;
      add('dial', k, dir, d.label, c => { c[k] = v; });
    }
    availableReforms(s).filter(r => r.id !== 'peg' && r.id !== 'politicise').forEach(r => add('bill', r.id, 1, r.name, c => { enact(c, r.id, true); }));
    return out.sort((a, b) => Math.abs(b.d) - Math.abs(a.d));
  }

  // Runs a decision for real, then compares two copies of the country, one with it and one without, luck held
  // equal. Returns what changed: relationships at once, numbers within a year, or later for slow burners.
  const FELT = { deficit: [0.04, -1], approval: [1, 1], unrest: [5, -1], unemployment: [0.08, -1], inflationYoY: [0.1, 0], growth4: [0.15, 1], realWage: [0.15, 1], debt: [0.3, -1], cab: [0.1, 1], usd: [0.008, 0],
    homes: [0.7, -1], inequality: [0.06, -1], emissionsMt: [1.5, -1], supply: [0.15, 1], hdi: [0.0004, 1], queues: [1.5, -1], poverty: [0.4, -1] };
  function decide(s, act) {
    const copy = () => { const c = JSON.parse(JSON.stringify({ ...s, history: [], log: [], reviews: [], bulletins: [], pending: null, offer: null })); c.history = s.history.slice(); c.dry = true; c.endYear = 2999; return c; };
    const ahead = c => { const at = {}; for (let i = 1; i <= 16; i++) { step(c); if (i === 1 || i === 4 || i === 16) at[i] = c.history[c.history.length - 1]; } return at; };
    const was = copy(), legacy = s.legacy; act(s); const now = copy(), out = [];
    for (const k in s.camps) { const d = Math.round(s.camps[k]) - Math.round(was.camps[k]); if (d) out.push({ kind: 'camp', key: k, d, good: d > 0 }); }
    if (s.legacy > legacy) out.push({ kind: 'legacy', key: 'legacy', d: s.legacy - legacy, good: true });
    const a = ahead(was), b = ahead(now), nums = [];
    for (const k in FELT) {
      if (landOf(s) && (k === 'homes' || k === 'emissionsMt')) continue;
      const [size, way] = FELT[k], soon = k === 'approval' || k === 'unrest' || k === 'usd' ? 1 : 4, d = b[soon][k] - a[soon][k], far = b[16][k] - a[16][k];
      const use = Math.abs(d) >= size ? d : Math.abs(far) >= size * 1.6 && soon === 4 ? far : null;
      if (use == null || !ok(use)) continue;
      const good = way ? way * use > 0 : k === 'inflationYoY' && !(Math.abs(a[soon][k] - s.target) <= s.band && Math.abs(b[soon][k] - s.target) <= s.band) ? Math.abs(b[soon][k] - s.target) < Math.abs(a[soon][k] - s.target) : null;
      nums.push({ kind: 'number', key: k, d: use, good, later: use !== d, much: Math.abs(use) / size * (use === d ? 1 : 0.5) });
    }
    nums.sort((x, y) => y.much - x.much);
    const bud = nums.findIndex(x => x.key === 'deficit'), owe = b[4].debt - a[4].debt;      // the same money shouldn't show twice, and a one-off cost shows up as debt, not as a yearly deficit
    if (bud >= 0) { const drop = nums[bud].d * owe < 0 && Math.abs(owe) > 0.1 ? 'deficit' : 'debt', i = nums.findIndex(x => x.key === drop); if (i >= 0) nums.splice(i, 1);
      if (drop === 'deficit' && !nums.some(x => x.key === 'debt')) nums.unshift({ kind: 'number', key: 'debt', d: owe, good: owe < 0, later: false, much: 9 }); }
    return out.concat(nums.slice(0, 5));
  }

  // Objectives pull against each other. These are the other numbers a move makes noticeably worse, biggest first.
  const NOTICE = { unemployment: [0.12, -1], inflationYoY: [0.12, 0], supply: [0.4, 1], cab: [0.12, 1], debt: [0.7, -1], realWage: [0.35, 1], inequality: [0.15, -1], emissionsMt: [5, -1], hdi: [0.0005, 1], queues: [2, -1], poverty: [0.6, -1] };
  function sideEffects(s, key, a, b) {
    const out = [];
    for (const k in NOTICE) {
      if (k === key || (k === 'inequality' && key === 'gini') || !ok(b[k]) || (landOf(s) && k === 'emissionsMt')) continue;
      const [size, good] = NOTICE[k], d = b[k] - a[k];
      const worse = good ? -good * d : Math.abs(b[k] - s.target) - Math.abs(a[k] - s.target);
      if (worse >= size) out.push({ key: k, up: d > 0, much: worse / size });
    }
    return out.sort((x, y) => y.much - x.much);
  }

  // ---------- one quarter ----------
  function applyMods(s) {
    s.extra = { govSpend: 0, transfers: 0, breaks: 0 };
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
    return clamp(s.rstar + s.lean + s.expInflation + 1.5 * (yoy(s) - s.target) + 0.5 * s.gap, 0.1, 20);
  }

  function taylor(s) {
    // what an independent central bank does. If prices keep missing the target it works out that its idea of a normal rate is off
    const neutral = s.rstar + s.lean + s.expInflation;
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
    if (s.cbIndependent) s.lean = clamp(s.lean + 0.1 * clamp(yoy(s) - s.target, -2, 2), -2.5, 4);
    s.override = false;
    if (!ok(s.wageTrend)) s.wageTrend = s.realWage;
    if (!ok(s.tariffSlow)) { s.tariffSlow = s.tariffPast = s.tariff; s.taxPast = s.taxRate; }
    if (!s.floating && !s.closed) s.cash = Math.max(s.cash, s.worldRate + 0.5 * (s.debt > 80 ? 2 : 0)); // a peg ties your hands, unless money can't leave
    const L = landOf(s); if (L) L.tick(s);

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
      const target = 100 + 3.5 * (s.cash - s.worldRate) + 0.12 * (s.tariff - s.home.tariff) + 1.9 * fund * s.commodityShare * (s.tot - 100)      // the RBA's model: export prices up 1%, dollar up about 0.6%
                   - 0.15 * Math.max(0, s.debt - 90) - 25 * (0.7 - s.credibility) * (s.credibility < 0.4 ? 1 : 0)
                   + 0.25 * s.cab - 0.08 * Math.max(0, s.nfl - 60)   // big deficits and foreign debt weigh on the dollar
                   + s.temp.fxPrem;
      s.fx = s.fx + 0.35 * (target - s.fx) + 1.5 * gauss(R);
    }
    const fxGap = s.closed ? s.rfx - s.rfxSlow : s.fx - 100;

    // demand: output gap
    s.gap = 0.82 * s.gap
          - 0.13 * s.rateLag * s.bite
          + 0.18 * stance                          // fiscal
          + 0.12 * s.worldGap * (0.5 + s.importShare)
          + 0.04 * s.commodityShare * (s.tot - 100) / 10 * 4
          - 0.012 * fxGap * s.importShare * 4
          - 0.01 * (s.tariff - s.home.tariff)
          + s.temp.demand
          + 0.25 * gauss(R);
    s.gap = clamp(s.gap, -25, 12);

    // jobs (Okun) with hysteresis: long slumps raise the floor
    const jobless = s.nairu - 0.45 * s.gap;      // someone is always between jobs, so the last few are the hardest to employ
    s.unemployment = 0.65 * s.unemployment + 0.35 * (jobless < 3.4 ? 3.4 - (3.4 - jobless) * 0.4 : jobless);
    if (s.unemployment > s.nairu + 1 && !s.mods.some(m => m.label === 'wage subsidy')) s.nairu += 0.015 * (s.unemployment - s.nairu);
    else s.nairu += 0.006 * (BASE_FISCAL.nairuHome(s) - s.nairu);
    s.unemployment = clamp(s.unemployment, 1.5, 35);

    // Microeconomic reform works on prices slowly. When firms get more out of each worker, or more people can
    // work without a wage scramble, unit costs lag behind until pay and spending catch up with the new capacity.
    if (!ok(s.prodSlow)) s.prodSlow = s.productivity;
    if (!ok(s.nairuSlow)) s.nairuSlow = s.home.nairu;
    s.prodSlow += 0.05 * (s.productivity - s.prodSlow); s.nairuSlow += 0.05 * (s.home.nairu - s.nairuSlow);
    const easing = (L ? L.easing : 1) * (0.9 * (s.productivity - s.prodSlow) + 0.35 * (s.nairuSlow - s.home.nairu));

    // prices (Phillips curve with expectations and imported prices)
    const fxChange = (s.fx - fxPrev) / fxPrev * 100;
    s.inflation = 0.45 * s.inflation + 0.55 * s.expInflation
                + (s.gap > 0 ? (0.28 * s.gap + 0.02 * Math.max(0, s.gap - 2) ** 2) * (1 - 0.6 * s.controls) : s.gap * (s.inflation < 1 ? 0.12 : 0.28))   // overheating bites harder; nobody likes cutting pay, so deflation is slow
                - (s.closed ? 0 : 0.35 * fxChange * s.importShare * 4 * 0.5)
                + 0.1 * (s.tariff - s.tariffSlow)          // a tariff lifts prices once, it doesn't keep lifting them
                + s.temp.supply - easing
                + 0.2 * gauss(R);
    s.inflation = clamp(s.inflation, -8, 400);
    s.tariffSlow += 0.3 * (s.tariff - s.tariffSlow);
    s.expInflation = s.credibility * s.target + (1 - s.credibility) * (0.7 * s.expInflation + 0.3 * s.inflation);

    // central bank trust grows slowly while inflation behaves
    const miss = Math.abs(s.inflation - s.target);
    if (s.cbIndependent) s.credibility += miss < 1.5 ? 0.006 : -0.01 * Math.min(miss, 8) / 4;
    else s.credibility += miss < 2 * s.band ? 0.002 : -0.006;
    s.credibility = clamp(s.credibility, 0.05, 0.95);

    // supply side: growth of potential output
    const ageing = s.year > 2030 ? 0.15 : 0.05;
    s.techBoost = (s.techBoost || 0) * 0.98;             // a new technology lifts growth for years, not for ever
    const tech = s.techBoost;
    // Extra arrivals are mostly of working age, so they add a bit more than their share to what the country can make.
    s.productivity += (L ? L.fade : 0.02) * (s.home.productivity - s.productivity);   // a reform is a big step up, not faster growth for ever
    s.potentialGrowth = s.home.popGrowth * 0.85 + 1.1 * (s.popGrowth - s.home.popGrowth) + s.productivity + tech - ageing
                      - 0.024 * (s.tariff - s.tariffPast) - 0.03 * (s.taxRate - s.taxPast)   // both make the country a bit poorer than it would be, once
                      - 0.02 * Math.max(0, s.taxRate - 35);
    s.tariffPast += 0.05 * (s.tariff - s.tariffPast); s.taxPast += 0.05 * (s.taxRate - s.taxPast);
    s.potential *= 1 + s.potentialGrowth / 400;
    s.population *= 1 + s.popGrowth / 400;
    const gdpGrowthQ = (1 + s.potentialGrowth / 400) * (1 + s.gap / 100) / (1 + (s.prevGap ?? s.gap) / 100) - 1;
    s.gdpGrowth = ((1 + gdpGrowthQ) ** 4 - 1) * 100;
    s.prevGap = s.gap;
    s.gdpPerHead *= (1 + gdpGrowthQ) / (1 + s.popGrowth / 400);

    // budget
    const revenue = s.taxRate * (1 + 0.012 * s.gap);
    const autoTransfers = 0.35 * Math.max(0, s.unemployment - s.nairu);
    const premium = Math.max(0, (s.debt - 70) * 0.06) + (s.credibility < 0.3 ? 2 : 0) + (s.flags.default ? 6 : 0)
                  + clamp((86 - ratingPoints(s)) * 0.015, -0.2, 1);   // a better credit rating means cheaper debt
    s.debtRate = 0.94 * s.debtRate + 0.06 * (Math.max(s.cash, 0.5) + 0.8 + premium);
    s.interest = s.debt * s.debtRate / 100;
    s.deficit = spend + trans + autoTransfers + s.interest - revenue + s.extra.breaks
              - 0.2 * (s.popGrowth - s.home.popGrowth);      // young workers pay more tax than they draw
    s.deficit -= 0.1 * s.commodityShare * (s.tot - 100)                  // miners pay more tax when prices are high
               + 0.6 * s.importShare * ((s.tariff - 0.012 * s.tariff ** 2) - (s.home.tariff - 0.012 * s.home.tariff ** 2));   // tariffs raise money, less so as imports dry up
    if (s.flags.fund && s.tot > 105) s.deficit -= 0.03 * (s.tot - 105);  // fund banks the windfall
    const nomGrowth = s.gdpGrowth + s.inflation;
    s.debt = Math.max(-60, s.debt + s.deficit / 4 - s.debt * nomGrowth / 400);      // below zero, the country has savings

    // trade and the balance of payments
    const tradeTarget = s.home.tradeBal + 0.25 * s.commodityShare * (s.tot - 100) + 0.3 * s.worldGap
                      - 0.35 * s.gap - (s.closed ? 0.025 * (s.rfx - 100) : 0.05 * (s.fx - 100)) + 0.015 * (s.tariff - s.home.tariff)      // a dearer dollar undoes most of what a tariff does for trade
                      + s.tradeShift - 0.3 * (s.govSpend - s.home.govSpend + s.transfers - s.home.transfers - s.taxRate + s.home.taxRate)   // when the government saves more, the country borrows less abroad
                      + 0.06 * (s.nfl - s.home.nfl);              // owing more abroad pushes the country to export more
    s.home.tradeBal += 0.03 * (0.3 - s.home.tradeBal);  // commodity windfalls do not last forever
    s.tradeBal = 0.7 * s.tradeBal + 0.3 * tradeTarget
               + (s.closed ? 0 : 0.06 * (s.fx - fxPrev));   // J-curve: a fall in the dollar makes imports dearer before exports pick up
    s.netIncome = s.nfl * (s.worldRate + 1.5) / 100;     // interest and dividends paid to foreign owners
    s.cab = s.tradeBal - s.netIncome;
    s.usd = s.usdPer100 * s.fx / 100;                    // what one local dollar buys in US dollars
    s.finAccount = -s.cab;                               // the money that flows in to pay for it
    s.nfl = Math.max(-50, s.nfl - s.cab / 4 - s.nfl * nomGrowth / 400);

    // people: wages, homes, fairness
    const passed = L ? L.wagePass : 0.9;                 // how much of what workers make reaches their pay
    const wageGrowth = s.expInflation + s.productivity * passed - 0.35 * (s.unemployment - s.nairu)
                     + 0.12 * (s.wageTrend / s.realWage - 1) * 100      // pay lost to a burst of inflation is won back over years
                     + (s.flags.accord ? -0.3 : 0);
    s.wageTrend *= 1 + s.productivity * passed / 400;
    s.realWageGrowth = wageGrowth - s.inflation;
    s.realWage *= 1 + s.realWageGrowth / 400;
    const hpGrowth = 1.6 + s.inflation * 0.6 - 1.6 * (s.cash - s.inflation - s.rstar) + s.popGrowth * 1.5
                   + 0.4 * s.gap + s.housePriceDrift * 4 + 1.5 * gauss(R)
                   - 0.06 * (Math.max(0, homesVsWages(s) - 115) + Math.min(0, homesVsWages(s) - 85));      // buyers run out of money, or bargains bring them back
    s.housePrice *= 1 + hpGrowth / 400;
    s.housePriceDrift *= 0.97;                           // buyers and builders adjust in time
    s.cpi *= 1 + s.inflation / 400;
    s.inequality += 0.01 * (s.unemployment - 5) - 0.02 * (trans - BASE_FISCAL.transfers(s)) + 0.08 * s.techBoost
                  + (L ? 0 : 0.01 * (s.housePrice - 100 * s.realWage / s.startRealWage) / 20);
    s.inequality = clamp(s.inequality, 20, 65);

    // planet
    const growthFactor = (1 + gdpGrowthQ);
    s.carbonIntensity = clamp(s.carbonIntensity * (1 - (L ? L.greener : 0.008)) - 0.0004 * (s.renewables - 30) / 10, 0.05, 2);
    s.emissions = s.emissions * growthFactor * (s.carbonIntensity / (s.prevIntensity || s.carbonIntensity));
    s.prevIntensity = s.carbonIntensity;

    // health, schooling and income: slow things, so the HDI is slow too
    const services = clamp(0.01 * (spend - BASE_FISCAL.govSpend(s)), -0.04, 0.03);
    s.lifeExp = clamp(s.lifeExp + (L ? L.life(s) : 0.02) + services - 0.012 * Math.max(0, s.unemployment - 7) / 2 - 0.0006 * Math.max(0, s.unrest - 40) + (s.flags.dental ? 0.012 : 0) + (s.flags.infra ? 0.006 : 0), 20, 90);
    s.meanSchool = clamp(s.meanSchool + (L ? L.school(s) : 0.012) + services * 0.15 + (s.flags.education ? 0.012 : 0), 0, 15);
    if (L) s.expSchool = Math.min(18, s.expSchool + L.expSchool(s));
    // income counts what the country makes and what a wage can buy, so inflation that outruns pay drags the HDI down
    s.gni = s.startGni * Math.sqrt(s.gdpPerHead / s.startGdpPerHead * s.realWage / s.startRealWage);

    // the rest of the world keeps growing too
    s.worldIndex *= 1 + (2.5 + 0.4 * s.worldGap) / 400;
    s.fxSlow = 0.85 * s.fxSlow + 0.15 * s.fx;

    // politics
    const misery = s.unemployment + Math.max(0, s.inflation);
    const housingPain = L ? 0 : Math.max(0, homesVsWages(s) / 100 - 1) * 25;
    const approvalTarget = 58 - 2.2 * (misery - 7) + 2.5 * clamp(s.realWageGrowth, -6, 4)
                         - housingPain - 0.4 * Math.max(0, s.unrest - 30) + s.temp.approval * 4
                         + (L ? L.mood(s) : 0)
                         - (L ? 1.2 : 2.6) * (s.termsWon || 0);   // voters tire of any government
    s.approval = clamp(s.approval + 0.3 * (approvalTarget - s.approval) + 1.2 * gauss(R), 5, 90);
    driftCamps(s);
    // angry unions fill the streets, and a street on fire shuts shops and scares investors
    s.unrest = clamp(s.unrest + 0.12 * ((misery - 8) * 3 + (s.inequality - (L ? L.giniRef : 33)) * 1.2 + (40 - s.approval) * 0.5 + 1.7 * Math.max(0, 48 - s.camps.unions) - (s.unrest - 10)), 0, 100);
    if (s.unrest > 65) { s.temp.demand -= 0.3; s.temp.fxPrem -= 1; }
    s.patience = s.approval < 27 || Object.values(s.camps).every(v => v < 32) ? s.patience + 1 : Math.max(0, s.patience - 1);
    s.politicalCapital = clamp(s.politicalCapital + 0.5 + s.approval / 50, 0, 10);

    // temporary pushes fade
    s.temp.demand *= 0.5; s.temp.supply *= 0.5; s.temp.approval *= 0.6; s.temp.fxPrem *= 0.6;
    if (Math.abs(s.temp.demand) < 0.01) s.temp.demand = 0;

    s.rngState = R.state;
    record(s);           // this quarter's results
    if (s.dry) { s.quarter++; if (++s.q > 4) { s.q = 1; s.year++; } return s; }     // a what-if run, not the real thing
    career(s);           // pay, records and, in December, your review
    checkEnd(s);         // elections happen in the quarter just played

    // calendar: move on to the next quarter
    s.quarter++;
    s.q++; if (s.q > 4) { s.q = 1; s.year++; }
    if (!s.gameOver && s.year > s.endYear) end(s, 'Made it', 'You reached the end of ' + s.endYear + '.');
    if (!s.gameOver) { settlePledge(s); s.wire = null; if (!reckoning(s) && !poll(s)) {
      const due = s.scripted.some(e => isDue(s, e)), live = judged(s);
      if (due || !live || !crisis(s)) { drawEvent(s); if (!s.pending && live && !due) showdown(s); }
    } s.quiet = s.pending ? 0 : (s.quiet || 0) + 1; if (s.unrest > 65 && !s.rioting) s.riots++; s.rioting = s.unrest > 65; if (!s.wire && !(s.pending && (EVENTS.find(e => e.id === s.pending.id) || {}).sober)) wire(s); }      // no jokes over a tragedy
    return s;
  }

  // A neutral budget for this country: the start's settings.
  const BASE_FISCAL = {
    govSpend: s => s.home.govSpend, transfers: s => s.home.transfers,
    taxRate: s => s.home.taxRate, nairuHome: s => s.home.nairu
  };

  function record(s) {
    if (!s.home) s.home = { govSpend: s.govSpend, transfers: s.transfers, taxRate: s.taxRate, nairu: s.nairu, tariff: s.tariff, popGrowth: s.popGrowth, productivity: s.productivity,
      tradeBal: s.cab + s.nfl * (s.worldRate + 1.5) / 100, nfl: s.nfl };
    if (s.quarter === 0 && !s.history.length) s.tradeBal = s.home.tradeBal;
    if (!ok(s.startTrade)) s.startTrade = s.tradeBal;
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
      fair: round(fairHdi(s), 4), ...worldShares(s), rating: rating(s),
      supply: round(s.potential, 2), nairu: round(s.nairu, 2), trend: round(s.potentialGrowth, 2), rule: round(ruleRate(s), 2),
      hdi: round(hdi(s), 4), homes: round(homesVsWages(s), 1),
      debtLimit: debtLimit(s), emissionsMt: round(s.emissions / 100 * (s.emissionsMt || 500), 0),
      ...(landOf(s) ? { queues: round(s.queues, 1), poverty: round(landOf(s).poverty(s), 1), rfx: round(s.rfx, 1), controls: round(s.controls, 2), pent: round(s.pent, 1) } : {})
    });
    const row = s.history[s.history.length - 1];
    row.growth4 = growth4(s.history, s.history.length - 1);
    row.hits = scored(s).filter(k => target(s, k, row).status === 'ok').length;
  }

  // inflation over the last four quarters, the way the news reports it
  function yoy(s) {
    const prev = s.history.slice(-3).map(h => h.inflation);
    const all = prev.concat([s.inflation]);
    return all.reduce((a, b) => a + b, 0) / all.length;
  }

  // ---------- your career ----------
  // Pay follows results, not polls. Modelled on Singapore's National Bonus for
  // ministers: equal-weighted indicators, about three months' pay for hitting
  // them all, up to six for beating them.
  const SALARY = 400000;
  const salaryOf = s => landOf(s) ? landOf(s).salary : SALARY;
  function career(s) {
    const h = s.history, r = h[h.length - 1], is = k => target(s, k, r).status === 'ok';
    s.purse += salaryOf(s) / 4;
    // records: how long each number has been where it should be
    const run = (k, yes) => { s.streaks[k] = yes ? (s.streaks[k] || 0) + 1 : 0; return s.streaks[k]; };
    const infl = run('inflation', is('inflationYoY')), jobs = run('jobs', r.unemployment <= r.nairu + 0.4);
    const sweet = run('sweet', is('inflationYoY') && r.unemployment <= r.nairu + 0.4 && (landOf(s) ? is('growth4') : r.growth4 >= r.trend - 0.3));
    const award = (id, yes, title, text, points = 15) => {
      if (!yes || s.awards[id]) return;
      s.awards[id] = 'Q' + s.q + ' ' + s.year; s.legacy += points;
      s.bulletins.push({ kind: 'award', title, text, points });
      s.log.push(note(s, title + '. ' + text));
    };
    if (s.quarter >= 2) {
      award('sweet', sweet >= 1, 'The sweet spot', `Prices, jobs and growth are all on target in the same quarter: inflation ${round(r.inflationYoY, 1)}%, unemployment ${round(r.unemployment, 1)}%, growth ${round(r.growth4, 1)}%. Most Treasurers never see it.`);
      award('sweet4', sweet >= 4, 'A golden year', 'Four quarters in a row with prices, jobs and growth on target. Other countries are sending people to take notes.', 40);
      award('infl8', infl >= 8, 'Two years of steady prices', `Inflation has sat inside ${s.target - s.band} to ${s.target + s.band}% for eight straight quarters. Economists call it boring. They mean it kindly.`, 25);
      award('jobs8', jobs >= 8, 'Full employment, two years running', 'Anyone who wants a job can find one.', 25);
      award('surplus', s.quarter >= 4 && r.deficit < 0, 'Back in black', 'The budget is in surplus. There are commemorative mugs.');
      award('wages10', r.realWage >= 110 * (s.startRealWage || 100) / 100, 'A real pay rise', 'The average wage now buys 10% more than when you took the job.', 25);
      const place = rankOf(s, r), home = rankOf(s, h[0]);
      award('up', place < home && s.quarter >= 4, 'Climbing the world table', `Human development now ranks ${place}${nth(place)} in the world, up from ${home}${nth(home)} when you started.`, 20);
      award('top3', place <= 3, 'Top three in the world', 'Only two countries on earth offer a better life.', 50);
      award('first', place === 1, 'Best country in the world', 'Number one for human development. Nobody lives longer, learns more and earns more.', 100);
      award('fair5', rankOf(s, r, 'fair') <= 5, 'Shared by everyone', 'Adjusted for inequality, your country is in the world\'s top five.', 40);
      award('climate', !landOf(s) && r.year >= 2030 && is('emissionsMt'), 'Climate target met', 'Emissions are on the path to net zero.', 25);
      award('all9', r.hits >= 9, 'Nine on target', 'Nine of your numbers are where they should be.', 25);
      if (landOf(s)) landOf(s).awards(s, r, award);
    }
    if (s.q === 4) review(s);
  }

  // Each December the year's numbers are marked: 0 missed, 0.5 close, 1 met, 2 outstanding.
  const AIMS = { hdi: [0.0003, 0.00115, 0.0024], growth: [1.2, 2.45, 3.2], wages: [0.2, 0.95, 1.9], growthWord: '2.5% or more', wageWord: '+1%', hdiWord: '+0.0012 or more' };
  function review(s) {
    const h = s.history, yr = h.slice(1).filter(r => r.year === s.year);
    if (!yr.length) return;
    const last = yr[yr.length - 1], before = h[h.length - 1 - yr.length], avg = k => yr.reduce((a, r) => a + r[k], 0) / yr.length;
    const infl = avg('inflationYoY'), jobs = avg('unemployment'), full = avg('nairu'), grow = avg('gdpGrowth');
    const pay = (last.realWage / before.realWage - 1) * 100, def = avg('deficit'), slump = avg('gap') < -2;
    const lo = s.target - s.band, hi = s.target + s.band, A = landOf(s) ? landOf(s).aims : AIMS, inBand = x => x >= lo - 0.05 && x <= hi + 0.05;
    const full0 = h[0].nairu;   // outstanding means better than the country could manage when you arrived
    const gain = last.hdi - before.hdi, place = rankOf(s, last), was = rankOf(s, before), owed = last.nfl - before.nfl;
    const strong = target(s, 'cab', last).status === 'ok';
    const marks = [
      { key: 'hdi', label: 'Human development', weight: 2, got: (gain >= 0 ? '+' : '−') + Math.abs(gain).toFixed(4), aim: A.hdiWord,
        mark: gain >= A.hdi[2] || (place <= was - 2 && gain > A.hdi[1] * 0.87) ? 2 : gain >= A.hdi[1] ? 1 : gain >= A.hdi[0] ? 0.5 : 0 },
      { key: 'jobs', label: 'Unemployment', got: round(jobs, 1) + '%', aim: `${round(full, 1)}% or so`,
        mark: jobs > full + 1 ? 0 : jobs > full + 0.5 ? 0.5 : infl > hi + s.band ? 0.5 : jobs <= full0 - 0.3 && inBand(infl) ? 2 : 1 },
      { key: 'prices', label: 'Inflation', got: round(infl, 1) + '%', aim: `${lo} to ${hi}%`,
        mark: yr.every(r => inBand(r.inflationYoY)) ? 2 : inBand(infl) ? 1 : infl > lo - 2 * s.band && infl < hi + 2 * s.band ? 0.5 : 0 },
      { key: 'growth', label: 'Growth', got: round(grow, 1) + '%', aim: A.growthWord,
        mark: grow >= A.growth[2] && infl <= hi + s.band ? 2 : grow >= A.growth[1] ? 1 : grow >= A.growth[0] ? 0.5 : 0 },
      { key: 'wages', label: 'Real wages', got: (pay > 0 ? '+' : '') + round(pay, 1) + '%', aim: A.wageWord,
        mark: pay >= A.wages[2] ? 2 : pay >= A.wages[1] ? 1 : pay >= A.wages[0] ? 0.5 : 0 },
      { key: 'external', label: 'External stability', got: `${last.rating}, foreign debt ${owed > 0 ? '+' : '−'}${round(Math.abs(owed), 1)}`, aim: 'foreign debt steady',
        mark: strong && owed <= -1.5 && last.rating === 'AAA' ? 2 : strong && owed <= 0.5 ? 1 : owed <= 2 ? 0.5 : 0 },
      { key: 'budget', label: 'Budget', got: def > 0 ? round(def, 1) + '% deficit' : round(-def, 1) + '% surplus', aim: slump ? 'support jobs' : 'under 3% deficit',
        mark: last.debt > last.debtLimit ? 0 : def <= 0 ? 2 : def <= 3 || slump ? 1 : def <= 5 ? 0.5 : 0 }
    ];
    let months = marks.reduce((a, m) => a + m.mark * (m.weight || 1) * 3 / 8, 0);
    // unpopular and right: the department pays extra for it
    const brave = last.approval < 42 && months >= 2.7;
    if (brave) months = Math.min(6, months + 1);
    // drifting while numbers are off target costs marks: a steady hand is only a virtue when things are going well
    const idle = s.acted !== s.year && last.hits < 8 && s.quarter > 3;
    if (idle) months = Math.max(0, months - 0.4);
    months = round(months, 1);
    const grade = months >= 4.8 ? 'A+' : months >= 3.9 ? 'A' : months >= 2.9 ? 'B' : months >= 2 ? 'C' : months >= 1.2 ? 'D' : 'F';
    const unit = landOf(s) ? landOf(s).payUnit : 100, bonus = Math.round(salaryOf(s) / 12 * months / unit) * unit;
    s.purse += bonus; s.legacy += Math.round(months * 10);
    const table = standings(s, last), then = standings(s, before);
    const overtook = then.filter(x => x.rank < was && table.find(y => y.name === x.name).rank > place).map(x => x.name);
    const passed = then.filter(x => x.rank > was && table.find(y => y.name === x.name).rank < place).map(x => x.name);
    if (judged(s)) {
      if (months < 2) { s.strikes++; s.warned = true; } else if (months >= 2.9 && s.strikes > 0) { s.strikes--; s.bulletins.push({ kind: 'kept', title: 'Warning withdrawn', text: s.strikes ? `The economists liked this year. ${s.strikes} of 3 warnings left on your file.` : 'The economists liked this year. Your file is clean.' }); }
    }
    s.reviews.push({ strikes: s.strikes, year: s.year, place, was, passed, overtook, marks, months, grade, bonus, brave, idle, approval: round(last.approval, 0), purse: s.purse, legacy: s.legacy, seen: false });
  }
  const nth = n => (n % 10 === 1 && n % 100 !== 11 ? 'st' : n % 10 === 2 && n % 100 !== 12 ? 'nd' : n % 10 === 3 && n % 100 !== 13 ? 'rd' : 'th');
  const RANKS = [[0, 'Unknown quantity'], [90, 'Caretaker'], [240, 'Safe pair of hands'], [460, 'Reformer'], [720, 'Treasurer of the decade'], [980, 'World\'s greatest Treasurer'], [1280, 'On the banknotes']];
  function rank(points) {
    let i = 0; while (i + 1 < RANKS.length && points >= RANKS[i + 1][0]) i++;
    return { title: RANKS[i][1], next: RANKS[i + 1] ? { title: RANKS[i + 1][1], at: RANKS[i + 1][0] } : null };
  }

  // ---------- what voters are worried about ----------
  const WORRIES = {
    inflation: { name: 'the cost of living', now: r => r.inflationYoY, bad: (r, s) => (r.inflationYoY - s.target - s.band - 0.2) * (landOf(s) ? 0.8 : 1.2), goal: (r, s) => round(Math.max(s.target + s.band, r.inflationYoY - 1.5), 1), say: v => `inflation at ${round(v, 1)}% or lower` },
    jobs: { name: 'finding work', now: r => r.unemployment, bad: r => (r.unemployment - r.nairu - 0.6) * 1.6, goal: r => round(Math.max(r.nairu + 0.4, r.unemployment - 0.8), 1), say: v => `unemployment at ${round(v, 1)}% or lower` },
    housing: { name: 'house prices and rent', now: r => r.homes, bad: r => (r.homes - 107) / 13, goal: r => r.homes * 1.01, say: () => 'home prices rising no faster than wages' },
    debt: { name: 'government debt', now: r => r.debt, bad: r => (r.debt - r.debtLimit + 4) / 6, goal: r => Math.round(r.debt), say: v => `debt at ${Math.round(v)}% of GDP or lower` },
    queues: { name: 'queueing', now: r => r.queues, bad: r => (r.queues - 24) / 9, goal: r => Math.round(Math.max(20, r.queues - 6)), say: v => `queues at ${Math.round(v)} minutes or less` },
    climate: { name: 'climate change', now: r => r.emissionsMt, bad: (r, s) => (r.emissionsMt / Math.max(40, target(s, 'emissionsMt', r).hi) - 1.1) * 1.5, goal: r => Math.round(r.emissionsMt * 0.99), say: v => `emissions at ${v} Mt or lower` }
  };
  const AUS_WORRIES = ['inflation', 'jobs', 'housing', 'debt', 'climate'];
  // Each January, if something is bothering people, a poll lands on your desk.
  function poll(s) {
    if (s.q !== 1 || !judged(s) || s.quarter < 4 || s.pledge) return false;
    if (s.scripted.some(e => isDue(s, e))) return false;
    const r = s.history[s.history.length - 1];
    const ranked = (landOf(s) ? landOf(s).worries : AUS_WORRIES).map(k => [k, WORRIES[k].bad(r, s) - (s.lastWorry === k ? 1.2 : 0)]).sort((a, b) => b[1] - a[1]);
    const [kind, heat] = ranked[0];
    if (heat < (s.year - s.lastPoll < 2 ? 1 : 0.12)) return false;   // most years, one poll is enough
    s.lastPoll = s.year;
    const w = WORRIES[kind], goal = w.goal(r, s);
    s.lastWorry = kind;
    s.offer = { kind, goal, from: w.now(r) };
    const share = Math.round(clamp(34 + heat * 9, 34, 71));
    s.pending = { id: 'poll', title: `Voters worry about ${w.name}`,
      ...(landOf(s) ? landOf(s).letters(w, share) : {}),
      ...(landOf(s) ? {} : { text: `${share}% of ${s.name === 'Australia' ? 'Australians' : 'people'} in the January poll say ${w.name} ${kind === 'housing' ? 'are' : 'is'} what they are most concerned about. The Prime Minister wants to know what you'll do.` }),
      choices: [{ label: 'Promise to fix it this year', hint: `Goal: ${w.say(goal)} by December. Approval up if you do, down if you don't` },
        { label: 'Say you\'ll do your best', hint: 'A smaller lift if it gets fixed, nothing lost if not' }] };
    return true;
  }
  function settlePledge(s) {
    const p = s.pledge;
    if (!p || s.year < p.year + 1) return;
    const r = s.history[s.history.length - 1], w = WORRIES[p.kind], v = w.now(r), kept = v <= p.goal + (p.kind === 'debt' || p.kind === 'climate' ? 0.49 : 0.05);
    s.pledge = null;
    const pts = kept ? (p.bold ? 7 : 3) : (p.bold ? -4 : 0);
    s.approval = clamp(s.approval + pts, 5, 90); s.temp.approval += pts / 4;
    if (kept && p.bold) s.legacy += 10;
    const text = kept ? `Voters asked for ${w.say(p.goal)}, and they got it. Approval up ${pts} points.` : p.bold ? `You promised ${w.say(p.goal)}. It didn't happen, and voters noticed. Approval down ${-pts} points.` : `Voters wanted ${w.say(p.goal)}. It didn't happen.`;
    s.bulletins.push({ kind: kept ? 'kept' : 'broken', title: kept ? 'Promise kept' : p.bold ? 'Promise broken' : 'Still worried', text });
    s.log.push(note(s, text));
  }

  // ---------- targets ----------
  // What good looks like for each number. Most of them move: reforms lower the
  // unemployment rate the economy can live with, lift trend growth or raise the
  // safe debt limit, and a long slump does the opposite.
  const TARGETS = ['hdi', 'unemployment', 'inflationYoY', 'growth4', 'supply', 'cash', 'usd', 'cab', 'debt', 'realWage', 'gini', 'emissionsMt'];

  // The cash rate is the Reserve Bank's job, so it only counts once you have taken it over.
  const targetsOf = s => landOf(s) ? landOf(s).targets : TARGETS;
  const scored = s => s.cbIndependent ? targetsOf(s).filter(k => k !== 'cash') : targetsOf(s);

  // Human Development Index, the UN's own formula: the geometric mean of
  // health, education and income, each scaled between fixed goalposts.
  function hdi(s) {
    const health = clamp((s.lifeExp - 20) / 65, 0, 1);
    const school = (Math.min(1, s.meanSchool / 15) + Math.min(1, s.expSchool / 18)) / 2;
    const income = clamp(Math.log(Math.max(s.gni, 101) / 100) / Math.log(750), 0, 1);
    return Math.min(0.998, Math.cbrt(health * school * income));
  }
  // the same index marked down for inequality (the UN's IHDI): a rich country with a high Gini loses more
  function fairHdi(s) {
    const income = clamp(0.186 * Math.pow(s.inequality / 33.5, 2), 0, 0.7);
    return hdi(s) * Math.cbrt(0.97 * 0.97 * (1 - income));
  }

  // ---------- the rest of the world ----------
  // Human Development Report 2026: HDI in 2020 and 2025, average yearly growth
  // since 2010 (%), and how much each country keeps after inequality.
  const WORLD = [
    ['Iceland', 0.965, 0.975, 0.27, 0.920], ['Norway', 0.969, 0.973, 0.18, 0.930], ['Switzerland', 0.962, 0.971, 0.18, 0.895], ['Hong Kong', 0.950, 0.970, 0.40, 0.846],
    ['Denmark', 0.954, 0.964, 0.32, 0.895], ['Germany', 0.955, 0.963, 0.18, 0.876], ['Sweden', 0.951, 0.962, 0.31, 0.888], ['Netherlands', 0.946, 0.960, 0.25, 0.896],
    ['Belgium', 0.938, 0.956, 0.25, 0.893], ['Ireland', 0.949, 0.956, 0.31, 0.892], ['Finland', 0.946, 0.950, 0.21, 0.895], ['UAE', 0.920, 0.950, 0.51, 0.874],
    ['Singapore', 0.944, 0.949, 0.40, 0.812], ['South Korea', 0.931, 0.948, 0.37, 0.866], ['United Kingdom', 0.929, 0.948, 0.21, 0.873], ['New Zealand', 0.940, 0.941, 0.16, 0.862],
    ['United States', 0.925, 0.940, 0.15, 0.824], ['Canada', 0.932, 0.938, 0.14, 0.865], ['Luxembourg', 0.929, 0.938, 0.21, 0.852], ['Malta', 0.901, 0.936, 0.54, 0.854],
    ['Slovenia', 0.918, 0.936, 0.30, 0.889], ['Cyprus', 0.908, 0.935, 0.50, 0.849], ['Japan', 0.922, 0.930, 0.18, 0.859], ['Austria', 0.922, 0.926, 0.11, 0.858],
    ['Spain', 0.902, 0.926, 0.38, 0.813], ['France', 0.908, 0.924, 0.27, 0.836]
  ];
  // real values to 2025, then each country's own trend at half speed (it gets harder near the top)
  function rivalHdi(c, t) {
    if (t <= 2025) return c[1] + (c[2] - c[1]) * clamp((t - 2020) / 5, 0, 1);
    return Math.min(0.997, c[2] + c[2] * c[3] / 100 * 0.5 * (t - 2025) * (1 - 0.012 * (t - 2025)));
  }
  // the table for one quarter, best first. kind: 'hdi' or 'fair'
  function standings(s, row, kind) {
    row = row || s.history[s.history.length - 1]; kind = kind || 'hdi';
    const L = landOf(s), all = L ? L.WORLD.map(c => ({ name: c[0], v: L.rival(c, row.t) * (kind === 'fair' ? c[4] : 1) }))
      : WORLD.map(c => ({ name: c[0], v: rivalHdi(c, row.t) * (kind === 'fair' ? c[4] / c[2] : 1) }));
    all.push({ name: s.name, v: row[kind], you: true });
    all.sort((a, b) => b.v - a.v);
    all.forEach((x, i) => { x.rank = i + 1; });
    return all;
  }
  const rankOf = (s, row, kind) => standings(s, row, kind).find(x => x.you).rank;

  // slices of the world economy, as percentages
  function worldShares(s) {
    const size = s.potential / 100 * (1 + s.gap / 100), rest = s.worldIndex / 100, fx0 = (s.history[0] || s).fx, dollar = s.fxSlow / fx0;
    const nfl0 = s.home ? s.home.nfl : s.nfl;
    if (landOf(s)) { const v = landOf(s).shares(s, size, rest); for (const k in v) v[k] = round(v[k], 3); return v; }
    return {
      gdpShare: round(s.gdpShare * size / rest * Math.sqrt(dollar), 3),
      exportShare: round(s.exportShare * Math.pow(size, 0.8) / rest * (1 + 0.025 * (s.tradeBal - s.startTrade)) * Math.pow(s.tot / 100, 0.4) * Math.pow(dollar, -0.2) * (1 - 0.012 * (s.tariff - s.home.tariff)), 3),
      wealthShare: round(s.wealthShare * Math.sqrt(size * s.housePrice / s.cpi) / rest * Math.sqrt(dollar) * (1 - (s.nfl - nfl0) / 250), 3)
    };
  }

  // how safe lenders think the country is, 0 to 100
  function ratingPoints(s) {
    return clamp(100 - 0.8 * Math.max(0, s.debt - 40) - 0.6 * Math.max(0, s.nfl - 50) - 5 * Math.max(0, -s.cab - 2.5)
      - 50 * Math.max(0, 0.55 - s.credibility) - 2 * Math.max(0, (s.deficit || 0) - 3), 0, 100);
  }
  function rating(s) {
    const p = ratingPoints(s);
    return p >= 88 ? 'AAA' : p >= 80 ? 'AA+' : p >= 71 ? 'AA' : p >= 60 ? 'A' : p >= 48 ? 'BBB' : p >= 35 ? 'BB' : 'B';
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
    const L = landOf(s), own = L && L.target(s, key, row, row.t - s.history[0].t);
    if (own) { lo = own.lo ?? null; hi = own.hi ?? null; if (own.value != null) value = own.value; return { lo, hi, value, status: !ok(value) ? 'ok' : lo != null && value < lo ? 'low' : hi != null && value > hi ? 'high' : 'ok' }; }
    if (key === 'hdi') lo = Math.min(0.99, s.history[0].hdi + s.hdiPace * (row.t - s.history[0].t)) - 0.0005;
    else if (key === 'unemployment') { lo = row.nairu - 0.6; hi = row.nairu + 0.4; }
    else if (key === 'inflationYoY') { lo = s.target - s.band; hi = s.target + s.band; }
    else if (key === 'growth4') {       // fast growth is only a worry once the economy has run out of spare workers
      lo = row.trend - 0.6; hi = ok(row.gap) && row.gap < 1 ? null : row.trend + 1;
    }
    else if (key === 'supply') {        // keep the economy's capacity growing a touch faster than it was the day you arrived
      lo = s.history[0].supply * Math.pow(1 + (s.history[0].trend + 0.1) / 100, row.t - s.history[0].t) - 0.2;
      if (s.eventsSeen && s.eventsSeen.covid) lo -= 2.2 * clamp((row.t - 2020.25) / 1.5, 0, 1);      // closed borders cost workers, and that wasn't you
    }
    else if (key === 'cash') { lo = Math.max(0, row.rule - 0.75); hi = row.rule + 0.75; }
    else if (key === 'usd') {
      const fair = s.usdPer100 * (1 + 1.9 * (s.flags.fund ? 0.5 : 1) * s.commodityShare * (row.tot - 100) / 100);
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
    sway(s, e.camps);
    if (e.pc) s.approval = clamp(s.approval + e.pc * 1.5, 5, 90);
  }

  // history that got pushed aside by a warning or a poll still happens, a quarter late
  const isDue = (s, e) => !e.done && (e.year < s.year || (e.year === s.year && e.q <= s.q)) && e.year * 4 + e.q > s.year * 4 + s.q - 4;
  function drawEvent(s) {
    const R = rng(0); R.state = s.rngState;
    // scripted history first (it happens whatever you do)
    const due = s.scripted.find(e => isDue(s, e));
    let ev = due ? EVENTS_BY_ID[due.id] : null;
    if (due) due.done = true;
    if (!ev && R.next() < 0.68 || (s.quiet || 0) >= 2) {
      const pool = EVENTS.filter(e => (s.decks.includes(e.deck) || (e.deck === 'news' && !s.land && s.regime === 'democracy')) && !e.scriptedOnly
        && !tooSoon(s, e) && (!e.when || e.when(s))
        && (!e.from || s.year >= e.from) && (!e.until || s.year <= e.until));
      // events you have seen get rarer, so the same headline doesn't keep coming back
      const w = e => (e.weight || 1) / (1 + 2 * (s.eventsSeen[e.id] || 0));
      const total = pool.reduce((a, e) => a + w(e), 0);
      let pick = R.next() * total;
      for (const e of pool) { pick -= w(e); if (pick <= 0) { ev = e; break; } }
    }
    s.rngState = R.state;
    if (ev) raise(s, ev);
  }
  // Some stories can only happen once. The rest wait four years before anyone tries them again.
  const REST = 16;
  function tooSoon(s, e) { return !!s.eventsSeen[e.id] && (e.once || s.quarter - (s.eventAt[e.id] ?? -REST) < REST); }
  // One small headline a quarter for the ticker. They repeat only when the pile runs out, oldest first.
  function wire(s) {
    const R = rng(0); R.state = s.rngState;
    const open = (landOf(s) || News).WIRE.filter(w => s.year >= w.from && !(w.until < s.year)), least = Math.min(...open.map(w => s.wireSeen[w.id] || 0)), fresh = open.filter(w => (s.wireSeen[w.id] || 0) === least), pool = least ? fresh.sort((a, b) => (s.wireAt[a.id] ?? 0) - (s.wireAt[b.id] ?? 0)).slice(0, Math.ceil(fresh.length / 3)) : fresh;
    const w = pool[Math.floor(R.next() * pool.length)];
    s.rngState = R.state; if (!w) return;
    s.wireSeen[w.id] = least + 1; s.wireAt[w.id] = s.quarter; s.wire = { text: w.text, tag: w.tag };
    applyEffects(s, w.effects); s.log.push({ year: s.year, q: s.q, text: w.text + '.', event: 'wire' });
  }
  function raise(s, ev) {
    if (ev.fire) s.unrest = Math.max(s.unrest + 12, ev.fire);      // the street goes up while you decide
    s.eventsSeen[ev.id] = (s.eventsSeen[ev.id] || 0) + 1; s.eventAt[ev.id] = s.quarter;
    applyEffects(s, ev.effects);
    if (!ev.choices) s.wire = { text: ev.title, tag: '', more: ev.text };
    if (ev.choices) s.pending = { id: ev.id, title: ev.title, text: typeof ev.text === 'function' ? ev.text(s) : ev.text, choices: ev.choices.map(c => ({ label: c.label, hint: c.hint, camps: c.effects.camps })) };
    else s.log.push({ year: s.year, q: s.q, text: ev.title + '. ' + ev.text, event: ev.id });
  }

  function choose(s, index) {
    if (!s.pending) return s;
    if (s.pending.id === 'poll') {
      const o = s.offer, bold = index === 0;
      s.pledge = { kind: o.kind, goal: o.goal, from: o.from, bold, year: s.year, text: WORRIES[o.kind].say(o.goal), name: WORRIES[o.kind].name };
      s.log.push({ year: s.year, q: s.q, text: s.pending.title + '. ' + (bold ? 'You promised to fix it this year.' : 'You said you would do your best.'), event: 'poll' });
      s.pending = null; s.offer = null;
      return s;
    }
    const ev = EVENTS_BY_ID[s.pending.id];
    const c = ev.choices[index];
    applyEffects(s, c.effects); if (c.run) c.run(s);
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
        { label: 'Tax it hard (resource rent tax)', hint: 'Revenue now, miners angry', effects: { camps: { unions: 5, business: -12, treasury: 9 }, add: { taxRate: 0.8 }, approval: -1, pc: -1 } },
        { label: 'Fast-track the mines', hint: 'Boom and a strong dollar', effects: { camps: { business: 9 }, add: { commodityShare: 0.05 }, demand: 1.2, mods: [{ key: 'productivity', per: 0.02, quarters: 8 }] } },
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
        { label: 'Guarantee all deposits', hint: 'Calm returns, debt risk on you', effects: { camps: { business: 10, treasury: -9 }, add: { debt: 4 }, demand: 1.2, approval: 1 } },
        { label: 'Let it fail', hint: 'Moral hazard avoided, recession risk', effects: { camps: { unions: -5, business: -14, treasury: 6 }, demand: -2.5, add: { unrest: 6 } } }] },
    { id: 'strike', deck: 'world', title: 'National strike',
      when: s => s.unrest > 40 || s.realWageGrowth < -2,
      weight: 2,
      text: 'Unions walk out over falling real pay. Ports and trains stop.',
      effects: { demand: -0.6, supply: 0.4, approval: -2 },
      choices: [
        { label: 'Give a pay rise to public workers', hint: 'Inflation risk', effects: { camps: { unions: 14, treasury: -10 }, add: { govSpend: 0.4, unrest: -12 }, supply: 0.3 } },
        { label: 'Hold firm', hint: 'Could drag on', effects: { camps: { unions: -12, business: 4 }, add: { unrest: 6 }, demand: -0.5 } }] },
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

    // cheap imports: someone is selling below cost, and someone here loses a job over it
    { id: 'tomatoes', deck: 'world', once: true, weight: 1.4, title: 'Italian tomatoes flood the shelves',
      text: 'Canned tomatoes from Italy are selling here for less than they cost to make. The last cannery in the valley says it has six months left.',
      effects: { supply: -0.1 },
      choices: [
        { label: 'Put a dumping duty on canned tomatoes', hint: 'Saves the cannery; dinner costs a bit more', effects: { camps: { unions: 6, business: -3 }, add: { tariff: 1 }, supply: 0.25, approval: 2 } },
        { label: 'Let shoppers have cheap tomatoes', hint: 'Lower prices; the town loses its biggest employer', effects: { camps: { unions: -8, business: 3 }, supply: -0.3, approval: -1.5, mods: [{ key: 'nairu', per: 0.02, quarters: 4 }] } },
        { label: 'Help the cannery modernise', hint: '0.1% of GDP for two years', effects: { approval: 1, mods: [{ key: 'govSpend', add: 0.1, quarters: 8 }, { key: 'productivity', per: 0.01, quarters: 6, delay: 4 }] } }] },
    { id: 'evs', deck: 'world', once: true, from: 2022, weight: 1.6, title: 'Electric cars at half price',
      text: 'Ships full of subsidised electric cars are unloading at the docks. Buyers love the price. Local parts makers say nobody can compete with it.',
      effects: {},
      choices: [
        { label: 'Put a 30% duty on them', hint: 'Protects parts makers; cars cost more and emissions fall slower', effects: { camps: { unions: 8, business: -5 }, add: { tariff: 2 }, supply: 0.4, approval: 1, mods: [{ key: 'carbonIntensity', per: 0.001, quarters: 8 }] } },
        { label: 'Let them in', hint: 'Cheaper cars and lower emissions; some factories close', effects: { camps: { unions: -8, business: 4 }, supply: -0.5, mods: [{ key: 'carbonIntensity', per: -0.004, quarters: 14 }, { key: 'nairu', per: 0.02, quarters: 5 }] } },
        { label: 'Only if they build a factory here', hint: 'Slow to arrive, brings jobs and know-how', effects: { mods: [{ key: 'productivity', per: 0.015, quarters: 10, delay: 5 }, { key: 'nairu', per: -0.02, quarters: 6, delay: 5 }] } }] },
    { id: 'steel', deck: 'world', once: true, weight: 1.4, title: 'Cheap steel lands at the docks',
      text: 'A country with too many steel mills is dumping the surplus on you. Builders are thrilled. The steelworks, with 3,000 jobs, is losing a million dollars a day.',
      effects: {},
      choices: [
        { label: 'Dumping duty on steel', hint: 'Keeps the mill open; building costs rise', effects: { camps: { unions: 9, business: -7 }, add: { tariff: 2 }, supply: 0.4, approval: 2, mods: [{ key: 'housePriceDrift', per: 0.05, quarters: 4 }] } },
        { label: 'Buy the steelworks', hint: 'Adds 1% of GDP to debt; popular in the region', effects: { camps: { unions: 12, business: -6, treasury: -10 }, add: { debt: 1 }, approval: 3, mods: [{ key: 'productivity', per: -0.01, quarters: 6 }] } },
        { label: 'Let it close and retrain the workers', hint: 'Unpopular now, better growth later', effects: { camps: { unions: -12, treasury: 6 }, approval: -4, add: { unrest: 3 }, mods: [{ key: 'govSpend', add: 0.2, quarters: 6 }, { key: 'productivity', per: 0.015, quarters: 8, delay: 2 }] } }] },
    { id: 'wine', deck: 'world', once: true, from: 1990, title: 'A 200% tariff on your wine',
      text: 'Your biggest customer accuses your winemakers of dumping. Containers of shiraz are turning around at sea.',
      effects: { tot: -4, demand: -0.3 },
      choices: [
        { label: 'Take it to the World Trade Organization', hint: 'Takes years, usually works', effects: { mods: [{ key: 'tot', per: 0.8, quarters: 6, delay: 5 }] } },
        { label: 'Hit back with your own tariffs', hint: 'Popular for a week', effects: { add: { tariff: 3 }, approval: 2, worldGap: -0.6 } },
        { label: 'Pay to find new buyers', hint: '0.1% of GDP for two years', effects: { mods: [{ key: 'govSpend', add: 0.1, quarters: 8 }, { key: 'tot', per: 0.5, quarters: 6, delay: 2 }] } }] },
    { id: 'gouging', deck: 'world', weight: 1.4, title: 'Supermarkets accused of price gouging',
      when: s => s.inflation > 3.3,
      text: 'Two chains sell most of the country\'s groceries, and their profit margins are up again. The word \'gouging\' is trending.',
      effects: { approval: -1 },
      choices: [
        { label: 'Give the competition watchdog real teeth', hint: 'Slower, brings prices down', effects: { camps: { unions: 3, business: -8 }, approval: 1, supply: -0.2, mods: [{ key: 'productivity', per: 0.01, quarters: 6 }] } },
        { label: 'Cap grocery prices', hint: 'Very popular; shelves may empty', effects: { camps: { unions: 8, business: -16 }, approval: 4, supply: -0.8, demand: -0.4, mods: [{ key: 'productivity', per: -0.02, quarters: 6 }, { key: 'inflation', per: 0.4, quarters: 2, delay: 3 }] } },
        { label: 'Leave it to shoppers', hint: 'Free', effects: { approval: -2 } }] },
    { id: 'nurses', deck: 'world', weight: 1, title: 'Nurses are leaving for better pay overseas',
      when: s => s.realWage < s.startRealWage * (1 + 0.004 * (s.quarter / 4)),
      text: 'Hospitals are short 9,000 nurses. The union wants 15% over three years.',
      effects: { approval: -1 },
      choices: [
        { label: 'Pay the 15%', hint: 'Popular; other unions will want the same', effects: { camps: { unions: 12, treasury: -10 }, add: { govSpend: 0.3 }, supply: 0.4, approval: 3 } },
        { label: 'Offer 6% and more training places', hint: 'Cheaper, some still leave', effects: { add: { govSpend: 0.1 }, approval: 0.5, mods: [{ key: 'nairu', per: -0.01, quarters: 8, delay: 4 }] } },
        { label: 'Refuse', hint: 'Saves money, waiting lists grow', effects: { camps: { unions: -12, treasury: 6 }, approval: -3, add: { unrest: 4 } } }] },

    // what success brings
    { id: 'chipmaker', deck: 'world', from: 2000, once: true, weight: 5, title: 'A chip maker wants to move in',
      when: s => ['AAA', 'AA+'].includes(rating(s)) && s.unrest < 28 && (s.streaks.inflation || 0) >= 3,
      text: 'One of the world\'s biggest chip makers is choosing a home for a new plant. Your steady prices and top credit rating put you on a shortlist of two.',
      effects: {},
      choices: [
        { label: 'Win it with a tax holiday', hint: 'Costs 0.2% of GDP for three years; exports and know-how follow', effects: { fxPrem: 2, mods: [{ key: 'govSpend', add: 0.2, quarters: 12 }, { key: 'productivity', per: 0.03, quarters: 12, delay: 4 }, { key: 'nairu', per: -0.02, quarters: 8, delay: 4 }] } },
        { label: 'Offer good workers and stable rules, no handouts', hint: 'Cheaper, smaller plant', effects: { mods: [{ key: 'productivity', per: 0.015, quarters: 12, delay: 4 }] } }] },
    { id: 'summit', deck: 'world', once: true, weight: 5, title: 'The world wants your recipe',
      when: s => (s.streaks.sweet || 0) >= 2,
      text: 'Low inflation, plenty of jobs and solid growth, all at once. Finance ministers from twenty countries ask to meet in your capital to find out how.',
      effects: { approval: 2 },
      choices: [
        { label: 'Host the summit', hint: 'Investors take notice; the dollar rises', effects: { fxPrem: 3, tot: 3, approval: 2, worldGap: 0.4 } },
        { label: 'Use it to open their markets', hint: 'New export deals, slower to arrive', effects: { mods: [{ key: 'tot', per: 0.7, quarters: 8, delay: 2 }] } }] },
    { id: 'surplus-cash', deck: 'world', weight: 4, title: 'Money left over',
      when: s => s.deficit < -0.3 && s.quarter > 4,
      text: 'The budget is in surplus and everyone has an idea for it.',
      effects: {},
      choices: [
        { label: 'Hospitals and schools', hint: 'Lifts human development for years', effects: { camps: { unions: 9, treasury: -4 }, approval: 1.5, add: { lifeExp: 0.15, meanSchool: 0.05 }, mods: [{ key: 'govSpend', add: 0.6, quarters: 8 }] } },
        { label: 'Pay down debt', hint: 'Safer credit rating, nobody cheers', effects: { camps: { treasury: 14, unions: -5 }, add: { debt: -1.5 } } },
        { label: 'Tax cuts', hint: 'Popular; watch inflation', effects: { camps: { business: 11, treasury: -8 }, add: { taxRate: -0.6 }, approval: 3 } }] },

    // pressure: two camps want opposite things
    { id: 'wageclaim', deck: 'pressure', weight: 1.4, title: 'The unions want 6%',
      text: 'Dev Kaur says pay has to catch up and 400,000 public workers are ready to walk. Margaret Holt says 2.5% is all the budget can stand. Both are in your waiting room.',
      effects: {},
      choices: [
        { label: 'Give them the 6%', hint: 'Costs 0.4% of GDP a year and feeds inflation', effects: { camps: { unions: 15, treasury: -15, business: -5 }, add: { govSpend: 0.4 }, supply: 0.5, approval: 1 } },
        { label: 'Back the Treasury: 2.5%, final', hint: 'Inflation stays down', effects: { camps: { unions: -19, treasury: 12, business: 4 }, supply: -0.2 } },
        { label: 'Meet in the middle at 4%', hint: 'Nobody thanks you', effects: { camps: { unions: -5, treasury: -5 }, add: { govSpend: 0.2 }, supply: 0.2 } }] },
    { id: 'razor', deck: 'pressure', weight: 1.4, title: 'Treasury hands you the razor', when: s => s.deficit > 0.5,
      text: 'Margaret Holt slides a list across the desk: hospitals, regional rail, 9,000 public service jobs. "Someone has to pay for all this," she says. "Pick who."',
      effects: {},
      choices: [
        { label: 'Sign the cuts', hint: 'Saves 0.6% of GDP a year', effects: { camps: { treasury: 15, unions: -18, business: 3 }, add: { govSpend: -0.6 }, approval: -2 } },
        { label: 'Raise company tax instead', hint: 'Brings in 0.6% of GDP a year', effects: { camps: { treasury: 11, business: -17, unions: 5 }, add: { taxRate: 0.6 } } },
        { label: 'Hand the list back', hint: 'Lenders hear about these things', effects: { camps: { treasury: -17, unions: 4 }, add: { credibility: -0.03 } } }] },
    { id: 'carplant', deck: 'pressure', once: true, title: 'The last car plant is closing',
      text: 'The owners give it until Friday. 2,300 jobs in one town, and the football club, the pub and the primary school go with them.',
      effects: {},
      choices: [
        { label: 'Pay to keep it open', hint: '0.2% of GDP a year for five years', effects: { camps: { unions: 13, treasury: -13, business: 2 }, mods: [{ key: 'govSpend', add: 0.2, quarters: 20 }], approval: 1 } },
        { label: 'Let it go', hint: 'Free, and the town will never vote for you again', effects: { camps: { unions: -16, treasury: 8 }, approval: -2, mods: [{ key: 'nairu', per: 0.02, quarters: 5 }] } },
        { label: 'Make the owners fund a proper exit', hint: 'Other investors are watching', effects: { camps: { business: -14, unions: 7 }, fxPrem: -1 } }] },
    { id: 'wharf', deck: 'pressure', title: 'Robots for the wharf',
      text: 'The port company wants to run its cranes from an office. Exports would move a third faster. The wharfies have already parked a truck across the gate.',
      effects: {},
      choices: [
        { label: 'Back the port company', hint: 'Exports and productivity rise', effects: { camps: { business: 13, unions: -19 }, mods: [{ key: 'productivity', per: 0.015, quarters: 12, delay: 1 }] } },
        { label: 'Back the wharfies', hint: 'Jobs saved, freight costs more', effects: { camps: { unions: 13, business: -15 }, supply: 0.4 } },
        { label: 'Send it to an umpire', hint: 'Slow, and both sides sulk', effects: { camps: { unions: -5, business: -6 } } }] },
    { id: 'bankprofit', deck: 'pressure', title: 'Banks post a record profit',
      text: 'It works out at $1,400 for every person in the country, announced the same week as another round of mortgage defaults. The front pages want blood.',
      effects: {},
      choices: [
        { label: 'Slap a levy on them', hint: 'Raises 0.4% of GDP a year', effects: { camps: { business: -18, unions: 10, treasury: 8 }, add: { taxRate: 0.4 }, approval: 3 } },
        { label: 'Say profits are a sign of strength', hint: 'They remember their friends', effects: { camps: { business: 10, unions: -12 }, approval: -3 } },
        { label: 'Order an inquiry', hint: 'Buys you a year', effects: { camps: { business: -7, unions: -2 }, approval: 1 } }] },
    { id: 'airline', deck: 'pressure', title: 'The national airline is out of cash',
      text: 'It has nine days of fuel money. The chief executive, who was paid $21 million last year, would like a word.',
      effects: {},
      choices: [
        { label: 'Bail it out', hint: 'Adds 1% of GDP to debt', effects: { camps: { business: 11, unions: 6, treasury: -16 }, add: { debt: 1 }, approval: -1 } },
        { label: 'Let it go under', hint: 'Planes stop on Monday', effects: { camps: { treasury: 11, unions: -14, business: -9 }, demand: -0.7, approval: -2 } },
        { label: 'Buy it back for the public', hint: 'Adds 1.5% of GDP to debt', effects: { camps: { unions: 13, business: -14, treasury: -12 }, add: { debt: 1.5 }, approval: 3 } }] },
    { id: 'sweetener', deck: 'pressure', weight: 3, title: 'The Prime Minister wants a sweetener', when: s => s.nextElection != null && s.nextElection - s.year <= 1 && s.year <= s.nextElection,
      text: '"$900 in every bank account before polling day," the Prime Minister says. "You find the money. That\'s what you\'re for."',
      effects: {},
      choices: [
        { label: 'Send the cheques', hint: 'Voters love it, prices follow', effects: { camps: { treasury: -18, unions: 3 }, add: { debt: 0.8 }, demand: 1.1, supply: 0.4, approval: 5 } },
        { label: 'Refuse', hint: 'The Prime Minister will remember', effects: { camps: { treasury: 14 }, approval: -2, add: { patience: 1 } } }] },
    { id: 'march', deck: 'pressure', weight: 3, title: 'Eighty thousand people march on Parliament', when: s => s.camps.unions < 44,
      text: 'Nurses, teachers and wharfies fill the lawn. They can see your window from there. Somebody has made a puppet of you.',
      effects: { add: { unrest: 5 } },
      choices: [
        { label: 'Go down and talk to them', hint: 'You will have to promise something', effects: { camps: { unions: 13, treasury: -8, business: -4 }, add: { transfers: 0.3, unrest: -6 }, approval: 1 } },
        { label: 'Draw the blinds', hint: 'They go home angry', effects: { camps: { unions: -12, treasury: 3 }, add: { unrest: 5 } } },
        { label: 'Ban marches near Parliament', hint: 'Order, for now', effects: { camps: { unions: -20, business: 6 }, add: { unrest: 11 }, approval: -2 } }] },
    { id: 'leak', deck: 'pressure', weight: 2.5, title: 'Someone in Treasury is leaking', when: s => s.camps.treasury < 42,
      text: 'The real deficit forecast is on the front page, and it isn\'t the one you read out in Parliament.',
      effects: { approval: -2 },
      choices: [
        { label: 'Hunt down the leaker', hint: 'Good officials start updating their CVs', effects: { camps: { treasury: -15 }, add: { credibility: -0.05 } } },
        { label: 'Admit it and publish everything', hint: 'A bad week, then trust', effects: { camps: { treasury: 13 }, approval: -3, add: { credibility: 0.04 } } }] },
    { id: 'onhold', deck: 'pressure', weight: 2.5, title: 'Forty factories on hold', when: s => s.camps.business < 42,
      text: 'Tom Reyes says his members have frozen every new project until they hear something they like.',
      effects: { demand: -0.4 },
      choices: [
        { label: 'Cut company tax', hint: 'Costs 0.6% of GDP a year', effects: { camps: { business: 17, unions: -9, treasury: -10 }, add: { taxRate: -0.6 } } },
        { label: 'Call their bluff', hint: 'They might not be bluffing', effects: { camps: { business: -13, unions: 5 }, demand: -0.8 } }] },

    // steps of a crisis: these come when a camp has had enough
    { id: 'bans', deck: 'pressure', step: true, title: 'Trains stop at midnight',
      text: 'The unions have started rolling stoppages. Dev Kaur rings you at home: "This is the polite version."',
      effects: { demand: -0.3, approval: -2, add: { unrest: 10 } },
      choices: [
        { label: 'Make them a real offer', hint: 'Costs 0.3% of GDP a year', effects: { camps: { unions: 18, treasury: -11, business: -5 }, add: { govSpend: 0.3, unrest: -6 }, supply: 0.3 } },
        { label: 'Hold the line', hint: 'If they get angrier, expect a general strike', effects: { camps: { unions: -8, treasury: 6, business: 5 }, add: { unrest: 4 } } }] },
    { id: 'general', deck: 'pressure', step: true, title: 'General strike', fire: 67,
      text: 'No trains, no ports, no teachers, no bins. The unions say nobody goes back until you do something about it. The first windows went in on Main Street last night.',
      effects: { demand: -1.8, supply: 0.5, approval: -4 },
      choices: [
        { label: 'Sit down and settle', hint: 'Costs 0.7% of GDP a year; the Treasury will be livid', effects: { camps: { unions: 28, treasury: -20, business: -10 }, add: { govSpend: 0.7, unrest: -28 }, supply: 0.6 } },
        { label: 'Wait them out', hint: 'Someone runs out of money first', effects: { camps: { unions: -3, treasury: 6 }, demand: -1, add: { unrest: 9 } } },
        { label: 'Send in the police', hint: 'Business cheers. The street doesn\'t', effects: { camps: { unions: -14, business: 10 }, approval: -3, add: { unrest: 20 } } }] },
    { id: 'burning', deck: 'pressure', step: true, title: 'The streets are on fire',
      text: 'Barricades on Main Street, a bank with no windows, and a police line that is getting shorter. The Prime Minister is on line one. The unions are on line two.',
      effects: { demand: -0.6, approval: -3 },
      choices: [
        { label: 'Give the unions what they want', hint: '1% of GDP a year. Peace, and a very angry Treasury', effects: { camps: { unions: 34, treasury: -24, business: -12 }, add: { govSpend: 1, unrest: -36, credibility: -0.08 }, supply: 0.7, approval: 3 } },
        { label: 'Curfew and soldiers', hint: 'Quiet streets for a few months', effects: { camps: { unions: -14, business: 6 }, add: { unrest: -24 }, demand: -1, approval: -7 } },
        { label: 'Call a snap election', hint: 'Win it and the street goes home. Lose it and you get a new boss', effects: { add: { unrest: -12 } }, run: s => { s.snap = true; } }] },
    { id: 'lenders', deck: 'pressure', step: true, title: 'Lenders want to see a plan',
      text: 'Three senior Treasury officials resigned this morning. By lunch nobody wanted to buy your bonds.',
      effects: { fxPrem: -5, approval: -2, add: { debtRate: 0.7 } },
      choices: [
        { label: 'Emergency budget: deep cuts', hint: 'Saves 1.2% of GDP a year', effects: { camps: { treasury: 28, unions: -22 }, add: { govSpend: -1.2, debtRate: -0.4 }, approval: -5 } },
        { label: 'Emergency budget: tax the top end', hint: 'Raises 1.2% of GDP a year', effects: { camps: { treasury: 22, business: -24, unions: 4 }, add: { taxRate: 1.2, debtRate: -0.3 }, approval: -2 } },
        { label: 'Tell the lenders to wait', hint: 'The dollar will take it badly', effects: { camps: { treasury: -8 }, fxPrem: -8, add: { credibility: -0.12, debtRate: 0.6 }, supply: 0.5 } }] },
    { id: 'flight', deck: 'pressure', step: true, title: 'The money is leaving',
      text: 'Two of the ten biggest companies are moving their head offices overseas. Tom Reyes says he tried to warn you.',
      effects: { demand: -1.3, fxPrem: -4, approval: -2, mods: [{ key: 'productivity', per: -0.01, quarters: 8 }] },
      choices: [
        { label: 'Offer them a tax holiday', hint: 'Costs 1% of GDP a year', effects: { camps: { business: 27, unions: -14, treasury: -14 }, add: { taxRate: -1 } } },
        { label: 'Build it yourselves with public money', hint: 'Adds 1% of GDP a year to spending', effects: { camps: { unions: 13, treasury: -17, business: 5 }, add: { govSpend: 1 } } },
        { label: 'Good riddance', hint: 'Popular for about a week', effects: { camps: { business: -6, unions: 6 }, approval: 2, demand: -0.9 } }] },
    { id: 'bankrun', deck: 'pressure', step: true, title: 'A run on the banks', fire: 70,
      text: 'It started with one branch and a rumour. By noon there are queues around every block and the machines are empty. By dark, people have stopped queueing.',
      effects: { demand: -2.2, fxPrem: -5, approval: -5 },
      choices: [
        { label: 'Guarantee every deposit', hint: 'Adds 5% of GDP to debt', effects: { camps: { business: 20, unions: 5, treasury: -4 }, add: { debt: 5, unrest: -26 }, demand: 0.8 } },
        { label: 'Freeze withdrawals for a month', hint: 'Stops the run. People will not forget', effects: { camps: { business: 8, unions: -16, treasury: 14 }, add: { unrest: 10 }, approval: -5 } },
        { label: 'Bring in outside lenders and take their terms', hint: 'Cuts worth 1.5% of GDP a year', effects: { camps: { treasury: 34, business: 14, unions: -26 }, add: { govSpend: -1.5, debtRate: -0.8, unrest: -10 }, approval: -5 } }] },
    { id: 'warning', deck: 'pressure', step: true, title: 'The Prime Minister wants a word',
      text: '"I\'ve had the party room on the phone all night," the Prime Minister says. "I can\'t sack you, the economists would eat me alive. But I can make every bill you bring me a misery."',
      effects: {},
      choices: [
        { label: 'Ask for time to finish the job', hint: 'Every camp trusts you a little less', effects: { camps: { unions: -4, business: -4, treasury: -4 }, add: { patience: -2 } } },
        { label: 'Offer voters a tax cut', hint: 'Costs 0.8% of GDP a year', effects: { camps: { treasury: -14, business: 6 }, add: { taxRate: -0.8, patience: -2 }, approval: 5, demand: 0.3 } }] },

    // the reckoning: raised by checkEnd and the December review, never drawn at random
    { id: 'newgov', deck: 'pressure', step: true, paper: true, title: 'Government thrown out. Treasurer still here',
      text: s => `You won ${s.lastElection.tpp}% of the vote, which is not enough. The Prime Minister cried on television. The new one has read your file, sighed, and asked you to stay, because nobody else knows how any of this works.`,
      effects: { fxPrem: -1 },
      choices: [
        { label: 'Give the new government the tax cut it promised', hint: 'Costs 0.8% of GDP a year. A warm start', effects: { add: { taxRate: -0.8 }, approval: 4, demand: 0.3, camps: { business: 8, treasury: -10 } } },
        { label: 'Give it the health spending it promised', hint: 'Costs 0.6% of GDP a year', effects: { add: { govSpend: 0.6 }, approval: 4, camps: { unions: 9, treasury: -9 } } },
        { label: 'Explain that there is no money', hint: 'True, and a very short honeymoon', effects: { approval: -4, camps: { treasury: 11 } } }] },
    { id: 'panel1', deck: 'pressure', step: true, paper: true, title: 'Economists send the Treasurer a letter',
      text: 'Seven professors have marked your year, and they used a red pen. This is your first warning. After three, the next one takes your job. A good year wipes one off.',
      effects: {},
      choices: [
        { label: 'Publish a plan and stick to it', hint: 'Markets like a plan', effects: { add: { credibility: 0.02 }, approval: -1, camps: { treasury: 6 } } },
        { label: 'Say economists never agree on anything', hint: 'Gets a laugh. They agree on this', effects: { approval: 1.5, camps: { treasury: -7 } } }] },
    { id: 'panel2', deck: 'pressure', step: true, paper: true, title: '"We have seen better budgets on napkins"',
      text: 'The panel has published its second warning and released the napkin for comparison. Two more like this and you are finished.',
      effects: { approval: -1.5 },
      choices: [
        { label: 'Hire two of them', hint: '0.05% of GDP a year. They bring a spreadsheet', effects: { mods: [{ key: 'govSpend', add: 0.05, quarters: 20 }, { key: 'productivity', per: 0.003, quarters: 8, delay: 2 }], camps: { treasury: 9 } } },
        { label: 'Frame the napkin', hint: 'Voters enjoy it. The Treasury does not', effects: { approval: 3, camps: { treasury: -10 } } }] },
    { id: 'panel3', deck: 'pressure', step: true, paper: true, title: 'Last warning for the Treasurer',
      text: 'Third warning. The panel meets again in December, and one member has already measured your office for curtains. A B or better this year takes a warning off.',
      effects: { approval: -2, fxPrem: -1 },
      choices: [
        { label: 'Ask them what they would do', hint: 'They say: hit more of your targets. They are not wrong', effects: { camps: { treasury: 8, business: 4 }, add: { credibility: 0.02 } } },
        { label: 'Hand out cash while you still can', hint: '0.8% of GDP, once', effects: { add: { debt: 0.8 }, demand: 0.9, supply: 0.3, approval: 5, camps: { treasury: -14, unions: 5 } } }] },
    { id: 'uprising', deck: 'pressure', step: true, paper: true, title: 'Parliament is on fire',
      text: 'Not a figure of speech. The Prime Minister left by helicopter. A caretaker cabinet is meeting in a primary school, and it wants to know what you plan to do. The economists have added a warning to your file.',
      effects: { demand: -2, fxPrem: -6, approval: -4, add: { credibility: -0.08 } },
      choices: [
        { label: 'Give the street most of what it wants', hint: '1.5% of GDP a year. The fires go out', effects: { add: { govSpend: 0.8, transfers: 0.7, unrest: -55 }, camps: { unions: 40, treasury: -22, business: -12 } } },
        { label: 'A unity government, everyone at one table', hint: 'Slower. Nobody gets what they want', effects: { add: { unrest: -42 }, approval: 4, camps: { unions: 20, business: 14, treasury: 8 }, demand: -0.6 } }] },
    { id: 'imf', deck: 'pressure', step: true, paper: true, title: 'The IMF has checked in to the Hyatt',
      text: 'Nobody would lend you another dollar, so the lender of last resort is here with twelve suitcases. Part of the debt is written off. The economists have added a warning to your file.',
      effects: { demand: -2, fxPrem: -10, approval: -8, add: { debt: -35, debtRate: -4, credibility: -0.15 } },
      choices: [
        { label: 'Take the loan and the conditions', hint: 'Cuts worth 3% of GDP a year', effects: { add: { govSpend: -2, transfers: -1, unrest: 14 }, camps: { treasury: 25, unions: -28 } } },
        { label: 'Raise taxes instead', hint: 'Raises 3% of GDP a year', effects: { add: { taxRate: 3, unrest: 6 }, camps: { treasury: 18, business: -28 } } },
        { label: 'Send them home and print money', hint: 'You will need bigger banknotes', effects: { add: { inflation: 9, expInflation: 7, credibility: -0.25 }, camps: { treasury: -30, unions: 6 } } }] },
    { id: 'newmoney', deck: 'pressure', step: true, paper: true, title: 'Bakery prints new prices at lunchtime',
      text: 'And again at three. Wages are paid daily, by the kilo. The old money is finished, and you have to launch a new one. The economists have added a warning to your file.',
      effects: { demand: -3, approval: -8, add: { inflation: -30, expInflation: -25 } },
      choices: [
        { label: 'A new dollar, and a central bank nobody can lean on', hint: 'Brutal for a year, then calm', effects: { set: { cbIndependent: true, expInflation: 7 }, add: { credibility: 0.2 }, demand: -1.5, camps: { treasury: 20, business: 14, unions: -14 } } },
        { label: 'A new dollar with a koala on it', hint: 'Same policies, nicer picture', effects: { set: { expInflation: 14 }, approval: 4, camps: { treasury: -12 } } }] },

    // history deck: scripted events, mostly
    { id: 'covid', deck: 'history', scriptedOnly: true, title: 'COVID-19 lockdowns',
      text: 'A new virus spreads worldwide. Borders close and cities lock down. Economists expect the sharpest fall in output since the Great Depression.',
      effects: { demand: -6.2, worldGap: -4, add: { popGrowth: -1.2, unemployment: 0.9 }, mods: [{ key: 'gap', per: 1.4, quarters: 1, delay: 1 }, { key: 'popGrowth', per: 0.22, quarters: 10, delay: 5 }, { key: 'popGrowth', per: -0.2, quarters: 5, delay: 17 }] },   // borders shut, then the students and workers came back at once
      choices: [
        { label: 'JobKeeper, double JobSeeker, HomeBuilder', hint: 'About 12% of GDP over two years', effects: { mods: [{ key: 'transfers', add: 7, quarters: 4, label: 'wage subsidy' }, { key: 'transfers', add: 2.5, quarters: 3, delay: 4 }, { key: 'govSpend', add: 1.5, quarters: 8 }], approval: 6, flags: { wageSubsidy: true } } },
        { label: 'Double JobSeeker only', hint: 'About 2% of GDP for a year', effects: { mods: [{ key: 'transfers', add: 2, quarters: 4 }], approval: 2 } },
        { label: 'Keep the budget tight', hint: 'Debt stays low, jobs suffer', effects: { camps: { unions: -14, treasury: 10 }, approval: -6, add: { unrest: 8 } } }] },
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
        { label: 'Retraining fund', hint: '0.4% of GDP for 3 years', effects: { camps: { unions: 7, treasury: -5 }, mods: [{ key: 'govSpend', add: 0.4, quarters: 12 }, { key: 'nairu', per: -0.05, quarters: 8, delay: 4 }] } },
        { label: 'Tax AI profits', hint: 'Revenue, slower adoption', effects: { camps: { unions: 8, business: -12 }, add: { taxRate: 0.5 }, mods: [{ key: 'techBoost', per: -0.02, quarters: 8 }] } },
        { label: 'Let the market sort it', hint: 'Fastest growth, most disruption', effects: { camps: { unions: -12, business: 9 }, mods: [{ key: 'techBoost', per: 0.02, quarters: 8 }, { key: 'inequality', per: 0.1, quarters: 12 }] } }] },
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
  EVENTS.push(...News.EVENTS);
  for (const k in LANDS) EVENTS.push(...LANDS[k].EVENTS);
  const EVENTS_BY_ID = Object.fromEntries(EVENTS.map(e => [e.id, e]));

  // ---------- ending, scoring ----------
  // Voters choose the government. A panel of economists decides whether you keep the Treasury: a D or an F in
  // December earns a warning, a B or better wipes one, and the fourth ends it.
  const OUT = 4;
  function reckoning(s) {
    let id = s.falling || null; s.falling = null;
    if (!id && s.warned) id = 'panel' + Math.min(3, s.strikes);
    s.warned = false;
    if (!id || !EVENTS_BY_ID[local(s, id)]) return false;
    if (id === 'newgov') { s.legacy = Math.max(0, s.legacy - 10); s.patience = 0; s.approval = 46; s.unrest = Math.max(0, s.unrest - 15); for (const k in s.camps) s.camps[k] += 0.3 * (52 - s.camps[k]); }
    raise(s, EVENTS_BY_ID[local(s, id)]); return true;
  }

  function checkEnd(s) {
    const L = landOf(s);
    if (judged(s)) {      // disasters don't end the game on their own: they cost you a warning, and you have to live through them
      const since = k => s.falls[k] == null ? 99 : s.quarter - s.falls[k];
      const hit = s.inflation > 50 && since('newmoney') > 8 ? 'newmoney' : s.debt > 140 && s.debtRate > 9 && since('imf') > 12 ? 'imf' : s.unrest >= 99 && since('uprising') > 6 ? 'uprising' : null;
      if (hit) { s.falls[hit] = s.quarter; s.falling = hit; s.strikes++; }
      if (s.strikes >= OUT) return end(s, 'Dismissed', L ? L.dismissed : 'The panel of economists voted seven to nil. They brought charts.');
    }
    if (!judged(s) && s.inflation > 50) return end(s, 'Hyperinflation', 'Prices doubled in a year. Your government fell.');
    if (!judged(s) && s.unrest >= 100) return end(s, 'Uprising', 'Mass protests forced you out.');
    if (!judged(s) && s.debt > 140 && s.debtRate > 9) {
      s.flags.default = true;
      return end(s, 'Default', 'Lenders stopped rolling over your debt. The IMF is in charge now.');
    }
    if (judged(s) && ((s.year === s.nextElection && s.q === (L ? L.electionQ : 2)) || s.snap)) {
      s.snap = false;
      const R = rng(0); R.state = s.rngState;
      const tpp = (L ? L.vote(s) : 50 + (s.approval - 45) * 0.45) + 1.5 * gauss(R);
      s.rngState = R.state;
      s.lastElection = { year: s.year, tpp: round(tpp, 1), won: tpp >= 50 };
      s.log.push(note(s, L ? L.voted(round(tpp, 1)) : `Election: you got ${round(tpp, 1)}% of the two-party vote. ${tpp >= 50 ? 'Re-elected.' : 'The government is out. You stay.'}`));
      s.nextElection = s.year + s.termYears;
      if (tpp < 50) { s.falling = s.falling || 'newgov'; s.termsWon = 0; s.govsLost = (s.govsLost || 0) + 1; return; }
      s.termsWon = (s.termsWon || 0) + 1;
      s.politicalCapital = clamp(s.politicalCapital + 3, 0, 10); // fresh mandate
    }
    if (!judged(s) && s.regime === 'one-party' && s.approval < 18 && s.unrest > 70)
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
      for (const k of ['govSpend', 'transfers', 'taxRate', 'nairu', 'tariff', 'popGrowth', 'productivity'])
        if (!ok(h[k])) { h[k] = ok(src[k]) ? src[k] : k === 'productivity' ? BASE[k] : s[k]; fixed.push('home.' + k); }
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
    if (!ok(s.startTrade)) s.startTrade = s.tradeBal;
    if (hist.length && !ok(hist[0].nairu)) backfill(s, src);
    if (hist.length && !ok(hist[hist.length - 1].supply)) {      // rebuild the supply line from trend growth, ending where the game is now
      let v = s.potential; for (let i = hist.length - 1; i >= 0; i--) { hist[i].supply = round(v, 2); v /= 1 + (ok(hist[i].trend) ? hist[i].trend : s.potentialGrowth) / 400; }
    }
    if (hist.length && !ok(hist[0].fair)) {      // columns added with the world table
      const now = { fair: round(fairHdi(s), 4), ...worldShares(s), rating: rating(s) };
      hist.forEach(r => { Object.assign(r, now); if (ok(r.hdi)) r.fair = round(r.hdi * now.fair / hdi(s), 4); });
    }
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
      const people = { lifeExp: at('lifeExp') + 0.08 * age, meanSchool: at('meanSchool') + 0.048 * age, expSchool: at('expSchool'),
        gni: at('gni') * (ok(r.gdpPerHead) && s.startGdpPerHead ? r.gdpPerHead / s.startGdpPerHead : 1) };
      r.hdi = round(hdi(people), 4);
    });
    s.cpi = cpi;
    s.lifeExp = at('lifeExp') + 0.08 * years; s.meanSchool = at('meanSchool') + 0.048 * years; s.expSchool = at('expSchool');
    s.gni = s.startGni * (s.startGdpPerHead ? s.gdpPerHead / s.startGdpPerHead : 1);
    s.worldIndex = 100 * Math.pow(1.025, years); s.fxSlow = s.fx;
    h.forEach(r => { r.hits = scored(s).filter(k => target(s, k, r).status === 'ok').length; });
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
           save, load, repair, score, hdi, target, TARGETS, scored, whatMoves, decide, jobSafety, BILL_CAMPS, voters, rank, SALARY, salaryOf, dialOf, targetsOf, backing, judged, landOf, standings, rankOf, nth, DIALS, REFORMS, EVENTS, rng, taylor };
});
