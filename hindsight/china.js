/* Hindsight: China from the end of 1978 to the end of 2001.
   Everything that makes this country different from Australia lives here: a planned economy to take apart, its own
   bills, events, headlines, rivals and words. The engine asks this file whenever the save's `land` is 'china'.
   History is real where it is scripted (dates and figures in the comments). News stories are parodies of real ones. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.HindsightChina = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const m = (key, per, quarters, delay) => ({ key, per, quarters, delay: delay || 0 });
  const spend = (add, quarters, label) => ({ key: 'govSpend', per: 0, add, quarters, label });
  const riot = { set: { unrest: 72 } }, cool = per => ({ key: 'unrest', per, quarters: 1, delay: 0 }), calm = s => s.unrest < 55 && s.quarter > 2;

  // ---------- the start ----------
  // Yearly figures, spread over the quarters. Growth: National Bureau of Statistics. Prices: retail index to 1986, then the CPI.
  // Unemployment: registered in cities, which leaves out laid-off state workers. Lending: one-year working capital loans.
  const yearly = a => a.flatMap((v, i) => { const n = a[i + 1] == null ? v : a[i + 1]; return [0, 1, 2, 3].map(q => Math.round((v + (n - v) * q / 4) * 100) / 100); });
  const start = {
    id: 'chn1978', title: 'China, 1978', land: 'china',
    tagline: 'A billion people, a planned economy and a door that has just been opened a crack.',
    brief: 'It is the winter of 1978. Nine people in ten are poor, the state sets every price, and a queue is a normal way to spend a morning. The Party has just agreed to try something else, and nobody is sure what. Bring China into the world economy by the end of 2001 without letting prices, or people, boil over.',
    decks: ['cn', 'cn-news'],
    state: {
      name: 'China', land: 'china', year: 1979, q: 1, endYear: 2001,
      regime: 'one-party', termYears: 5, nextElection: 1982,
      population: 963, popGrowth: 1.35, gdpPerHead: 0.38,
      cash: 5, target: 3, band: 2, rstar: 3, cbIndependent: false, credibility: 0.55,
      inflation: 0.7, expInflation: 1.5,
      gap: 0.4, unemployment: 5.3, nairu: 4.8, productivity: 3.4,
      taxRate: 31, govSpend: 26, transfers: 6, debt: 0, debtRate: 3,
      floating: false, closed: true, fx: 100, rfx: 100, worldRate: 6, worldGap: 0.2, tot: 100,
      commodityShare: 0.1, importShare: 0.05, tariff: 50, cab: -0.5, nfl: 0, usdPer100: 0.61,
      controls: 1, pent: 10, scarcity: 30, queues: 45, bite: 0.4,
      housePrice: 100, realWage: 100, inequality: 30, emissions: 100, emissionsMt: 1460, carbonIntensity: 1, renewables: 12,
      lifeExp: 66.5, meanSchool: 3.8, expSchool: 8.4, gni: 700, hdiPace: 0.0072,
      approval: 54, unrest: 12, gdpShare: 1.75, exportShare: 0.8, wealthShare: 1
    },
    scripted: [
      { id: 'cn-xiaogang', year: 1979, q: 2 }, { id: 'cn-onechild', year: 1980, q: 4 }, { id: 'cn-slump82', year: 1982, q: 1 },
      { id: 'cn-june', year: 1989, q: 2 }, { id: 'cn-ussr', year: 1991, q: 4 }, { id: 'cn-southern', year: 1992, q: 1 },
      { id: 'cn-bid', year: 1993, q: 3 }, { id: 'cn-asia', year: 1997, q: 3 }, { id: 'cn-flood', year: 1998, q: 3 }, { id: 'cn-games', year: 2001, q: 3 }
    ],
    ghost: {
      from: 1979,
      growth4:      yearly([7.6, 7.8, 5.1, 9.0, 10.8, 15.2, 13.4, 8.9, 11.7, 11.2, 4.2, 3.9, 9.3, 14.2, 13.9, 13.0, 11.0, 9.9, 9.2, 7.8, 7.7, 8.5, 8.3]),
      inflation:    yearly([2.0, 6.0, 2.4, 1.9, 1.5, 2.8, 8.8, 6.0, 7.2, 18.8, 18.2, 3.1, 3.6, 6.4, 14.6, 24.3, 16.8, 8.3, 2.8, -0.8, -1.4, 0.3, 0.7]),
      unemployment: yearly([5.4, 4.9, 3.8, 3.2, 2.3, 1.9, 1.8, 2.0, 2.0, 2.0, 2.6, 2.5, 2.3, 2.3, 2.6, 2.8, 2.9, 3.0, 3.1, 3.1, 3.1, 3.1, 3.6]),
      usd:          [1.555, 1.498, 1.705, 1.893, 1.976, 2.32, 2.937, 3.453, 3.722, 3.722, 3.765, 4.783, 5.323, 5.515, 5.762, 8.619, 8.351, 8.314, 8.29, 8.279, 8.278, 8.279, 8.277].flatMap(v => [0, 0, 0, 0].map(() => Math.round(1000 / v) / 1000))
    }
  };

  // ---------- bills ----------
  // camps: unions = workers and farmers, business = the provinces, treasury = the planners
  const has = k => s => !!s.flags[k], not = k => s => !s.flags[k];
  const BILLS = [
    // Lin 1992: about half of farm output growth from 1978 to 1984 came from letting families farm their own plots
    { id: 'cn-farms', area: 'Farms', name: 'Let families farm their own plots', cost: 2,
      when: not('farms'), blurb: 'Break up the communes. Each family gives the state its quota and keeps or sells the rest. Harvests jump within a few seasons and slow down after that. The village clinics the communes paid for will close.',
      now: s => { s.flags.farms = true; s.temp.approval += 1.5; },
      mods: [m('productivity', 0.11, 10, 1), m('scarcity', -1.7, 12, 1), m('inequality', -0.12, 12, 1), m('productivity', -0.05, 10, 24)] },
    { id: 'cn-grain', area: 'Farms', name: 'Pay farmers more for grain', cost: 1,
      when: not('grain'), blurb: 'Raise what the state pays by a fifth, as China did in 1979. Costs 1.2% of GDP a year, because city people will still get cheap bread.',
      now: s => { s.flags.grain = true; s.transfers += 1.2; s.temp.approval += 0.8; }, mods: [m('scarcity', -0.8, 8, 1), m('inequality', -0.08, 10)] },
    { id: 'cn-tve', area: 'Farms', name: 'Let villages run factories', cost: 2,
      when: s => s.flags.farms && !s.flags.tve, blurb: 'Farm families no longer need every pair of hands. Let townships make bricks, socks and fan belts. Millions leave the fields without leaving home.',
      now: s => { s.flags.tve = true; }, mods: [m('productivity', 0.077, 14, 2), m('nairu', -0.05, 14, 1), m('scarcity', -0.6, 8, 3), m('taxRate', -0.08, 16, 2)] },
    { id: 'cn-hukou', area: 'People', name: 'Let farmers move to the cities', cost: 2,
      when: s => s.flags.farms && !s.flags.hukou, blurb: 'Loosen the hukou, the permit that ties people to the place they were born. Workers go where the jobs are. City people complain about the trains.',
      now: s => { s.flags.hukou = true; s.temp.approval -= 0.8; }, mods: [m('productivity', 0.066, 14, 2), m('inequality', 0.075, 10), m('inequality', -0.08, 20, 12), m('importShare', 0.001, 12, 2)] },

    { id: 'cn-zones', area: 'Opening up', name: 'Open four special economic zones', cost: 2,
      when: not('zones'), blurb: 'Fence off Shenzhen and three other coastal towns, and let foreigners build factories inside with tax breaks. If it goes wrong, it only goes wrong there.',
      now: s => { s.flags.zones = true; }, mods: [m('productivity', 0.044, 14, 2), m('importShare', 0.002, 16, 1), m('tradeShift', 0.04, 14, 4), m('inequality', 0.105, 20, 2)] },
    { id: 'cn-coast', area: 'Opening up', name: 'Open fourteen more ports', cost: 2,
      when: s => s.flags.zones && !s.flags.coast, blurb: 'Take the zones\' rules to Shanghai, Tianjin, Guangzhou and eleven others. The coast takes off. The inland provinces watch it go.',
      now: s => { s.flags.coast = true; }, mods: [m('productivity', 0.072, 14, 2), m('importShare', 0.003, 16, 1), m('tradeShift', 0.05, 14, 4), m('inequality', 0.195, 24, 2)] },
    { id: 'cn-tariffs', area: 'Opening up', name: 'Cut tariffs by a third', cost: 2, repeat: true,
      when: s => s.tariff > 12 && (s.lastTariff == null || s.quarter - s.lastTariff >= 8), blurb: 'Cheaper machines and parts, and a fright for state factories that have never met a rival. Once every two years.',
      now: s => { const cut = Math.round(s.tariff / 3); s.lastTariff = s.quarter; s.tariff -= cut; s.temp.approval -= 0.5; s.mods.push(m('productivity', 0.003 * Math.min(14, cut), 8, 1), m('importShare', 0.001, 8), m('nairu', 0.02, 4)); } },
    { id: 'cn-devalue', area: 'Money', name: 'Devalue the yuan by a fifth', cost: 1, repeat: true,
      when: s => s.rfx > 30 && (s.lastDevalue == null || s.quarter - s.lastDevalue >= 4), blurb: 'The official rate is a polite fiction, and exporters pay for it. A cheaper yuan sells more abroad and makes imports dearer. Once a year.',
      now: s => { s.lastDevalue = s.quarter; s.fx *= 0.8; s.rfx *= 0.8; s.temp.supply += 5 * s.importShare * 4; s.temp.demand += 0.25; }, mods: [m('productivity', 0.011, 6, 1), m('importShare', 0.0006, 6)] },
    { id: 'cn-wto', area: 'Opening up', name: 'Join the World Trade Organization', cost: 3,
      when: s => s.flags.coast && s.controls < 0.35 && s.tariff <= 26 && s.year >= 1986 && !s.flags.wto, blurb: 'China asked to rejoin in 1986 and got in fifteen years later. Tariffs halve and foreign firms compete at home. In return the whole world is your customer.',
      now: s => { s.flags.wto = true; s.tariff = Math.round(s.tariff / 2); s.legacy += 25; }, mods: [m('productivity', 0.077, 16, 1), m('importShare', 0.004, 14, 1), m('tradeShift', 0.12, 14, 2), m('nairu', 0.03, 6), m('inequality', 0.075, 16)] },

    { id: 'cn-dual', area: 'Prices', name: 'Give everything two prices', cost: 2,
      when: s => s.controls > 0.9 && (s.flags.farms || s.flags.profits), blurb: 'Factories sell the quota at the state\'s price and anything extra at whatever people will pay. Shelves fill up. So do the pockets of anyone who can buy at one price and sell at the other.',
      now: s => free(s, 0.4), mods: [m('productivity', 0.055, 14, 1), m('scarcity', -0.8, 8), m('inequality', 0.09, 14)] },
    { id: 'cn-step', area: 'Prices', name: 'Free a few more prices', cost: 1, repeat: true,
      when: s => s.controls <= 0.9 && s.controls > 0.05 && (s.lastFree == null || s.quarter - s.lastFree >= 4), blurb: 'Buttons this year, bicycles next year, steel when nobody is looking. Each round lifts prices a bit and shortens the queues. Once a year.',
      now: s => { s.lastFree = s.quarter; free(s, Math.min(0.15, s.controls)); }, mods: [m('productivity', 0.017, 8, 1)] },
    { id: 'cn-bang', area: 'Prices', name: 'Free every price at once', cost: 3,
      when: s => s.controls > 0.2, blurb: 'Tear up the price list in one morning. It ends the queues. In August 1988 the mere announcement emptied shops and banks across the country, and the plan was shelved within weeks.',
      now: s => { const c = s.controls; free(s, c); s.expInflation += 2.5 + 0.25 * s.pent0; s.temp.demand += 0.8; s.unrest += 10; s.temp.approval -= 2; if (c > 0.8) s.nairu += 0.4; }, mods: [m('productivity', 0.066, 12, 2)] },

    { id: 'cn-profits', area: 'Factories', name: 'Let factories keep some profit', cost: 1,
      when: not('profits'), blurb: 'Until now every yuan went to Beijing, and so did every loss. Give managers a reason to care. The state\'s own income will shrink for years.',
      now: s => { s.flags.profits = true; }, mods: [m('productivity', 0.055, 12, 2), m('taxRate', -0.14, 28, 2)] },
    { id: 'cn-private', area: 'Factories', name: 'Make private business legal', cost: 2,
      when: s => !s.flags.private && s.quarter >= 4, blurb: 'Barbers, tailors and dumpling sellers first, then anyone. Marx had views on hiring more than seven people. Your bill leaves the number blank.',
      now: s => { s.flags.private = true; }, mods: [m('productivity', 0.072, 16, 2), m('nairu', -0.06, 14, 1), m('scarcity', -0.9, 8, 1), m('inequality', 0.135, 24, 2)] },
    // Hsieh and Song 2015: reform of state firms gave about a fifth of productivity growth from 1998 to 2007
    { id: 'cn-layoffs', area: 'Factories', name: 'Close the failing state factories', cost: 3,
      when: s => s.flags.profits && s.flags.private && !s.flags.layoffs, blurb: 'Keep the big ones, let go of the small ones. The banks stop lending to the dead. Tens of millions lose a job that came with a flat, a clinic and a school.',
      now: s => { s.flags.layoffs = true; s.unemployment += 1; s.temp.approval -= 5; s.unrest += 6; }, mods: [m('nairu', 0.32, 8), m('nairu', -0.13, 24, 8), m('productivity', 0.121, 14, 4), m('inequality', 0.15, 16)] },
    { id: 'cn-shares', area: 'Factories', name: 'Open a stock exchange', cost: 2,
      when: s => s.flags.private && s.controls < 0.75 && !s.flags.shares, blurb: 'Shanghai had one until 1949. Factories can raise money from savers, and savers can find out what a crash is.',
      now: s => { s.flags.shares = true; s.temp.demand += 0.4; }, mods: [m('productivity', 0.028, 12, 2), m('inequality', 0.09, 12)] },
    { id: 'cn-tax', area: 'Money', name: 'Rebuild the tax system', cost: 3,
      when: s => s.flags.profits && !s.flags.tax, blurb: 'One value-added tax, one set of rules, collected by Beijing and shared out. The state\'s income was sliding towards a tenth of GDP before this was done in 1994. The provinces liked it that way.',
      now: s => { s.flags.tax = true; s.temp.supply += 1; }, mods: [m('taxRate', 0.22, 20, 1), m('productivity', 0.022, 8, 2)] },
    { id: 'cn-bonds', area: 'Money', name: 'Sell government bonds', cost: 1,
      when: not('bonds'), blurb: 'When the budget falls short, borrow from savers instead of printing the difference. Deficits stop turning into inflation.',
      now: s => { s.flags.bonds = true; s.credibility = clamp(s.credibility + 0.04, 0, 1); } },
    { id: 'cn-bank', area: 'Money', name: 'Set up a real central bank', cost: 2,
      when: not('bank'), blurb: 'Split the People\'s Bank from the banks that lend. Interest rates start to bite, and people begin to believe you about prices. You still set the rate.',
      now: s => { s.flags.bank = true; s.bite = 0.9; }, mods: [m('credibility', 0.012, 16), m('productivity', 0.022, 10, 2)] },

    { id: 'cn-school', area: 'People', name: 'Nine years of school for every child', cost: 1,
      when: not('school'), blurb: 'Costs 0.8% of GDP a year. A child who starts today reaches the factory in ten years, able to read the manual.',
      now: s => { s.flags.school = true; s.temp.approval += 1; }, mods: [spend(0.8, 400, 'schools'), m('productivity', 0.033, 20, 16), m('inequality', -0.04, 24, 12)] },
    { id: 'cn-clinics', area: 'People', name: 'Bring back the village clinics', cost: 1,
      when: s => s.flags.farms && !s.flags.clinics, blurb: 'The communes paid for barefoot doctors. The communes are gone, and most villagers now pay for everything. Costs 0.6% of GDP a year.',
      now: s => { s.flags.clinics = true; s.temp.approval += 1.5; }, mods: [spend(0.6, 400, 'clinics'), m('inequality', -0.04, 16, 2)] },
    { id: 'cn-roads', area: 'Building', name: 'Roads, rail and power', cost: 1,
      when: not('roads'), blurb: 'Factories stand idle two days a week for want of electricity. Costs 2% of GDP a year for five years. Prices rise while you build.',
      now: s => { s.flags.roads = true; }, mods: [spend(2, 20, 'roads and power'), m('productivity', 0.055, 18, 8)] },
    { id: 'cn-homes', area: 'Building', name: 'Sell people the flats they live in', cost: 2,
      when: s => s.flags.private && s.controls < 0.6 && !s.flags.homes, blurb: 'The work unit stops handing out housing, and tenants can buy cheap. A nation of home owners is born overnight. So is a nation of builders.',
      now: s => { s.flags.homes = true; s.temp.demand += 0.7; s.debt = Math.max(-20, s.debt - 1.5); }, mods: [m('productivity', 0.033, 12, 2), m('inequality', 0.135, 16, 2), m('housePriceDrift', 0.05, 10, 2)] },
    { id: 'cn-safety', area: 'People', name: 'A safety net for the laid off', cost: 1,
      when: s => !s.flags.safety && (s.flags.private || s.flags.layoffs), blurb: 'A minimum income and unemployment insurance. Costs 0.7% of GDP a year. It buys calm.',
      now: s => { s.flags.safety = true; s.transfers += 0.7; s.temp.approval += 1.5; s.unrest = Math.max(0, s.unrest - 5); }, mods: [m('inequality', -0.09, 16)] },
    { id: 'cn-cities', area: 'Building', name: 'Clean the air and the rivers', cost: 1,
      when: s => s.year >= 1988 && !s.flags.clean, blurb: 'Filters on the chimneys, and no more dye works beside the reservoir. Costs 0.4% of GDP a year. People live longer.',
      now: s => { s.flags.clean = true; s.temp.approval += 0.8; }, mods: [spend(0.4, 400, 'clean air'), m('carbonIntensity', -0.006, 30, 2), m('productivity', -0.006, 8)] }
  ];
  // Freeing prices lets out the inflation that the price list was hiding
  function free(s, by) {
    by = Math.min(by, s.controls); const share = s.controls ? by / s.controls : 0;
    s.pent0 = s.pent; s.temp.supply += 1.25 * s.pent * share; s.pent *= 1 - share; s.controls = Math.round((s.controls - by) * 100) / 100;
  }
  const VOTERS = { 'cn-farms': 4, 'cn-grain': 3, 'cn-tve': 1.5, 'cn-hukou': 0.5, 'cn-zones': -0.5, 'cn-coast': -0.5, 'cn-tariffs': 0, 'cn-devalue': -1, 'cn-wto': 1, 'cn-dual': 0.5, 'cn-step': -1, 'cn-bang': -6, 'cn-profits': 1, 'cn-private': 1.5, 'cn-layoffs': -6,
    'cn-shares': 0.5, 'cn-tax': -0.5, 'cn-bonds': -0.5, 'cn-bank': 0, 'cn-school': 2.5, 'cn-clinics': 3, 'cn-roads': 1, 'cn-homes': 2.5, 'cn-safety': 2, 'cn-cities': 1.5 };
  const CAMPS = {
    'cn-farms': { unions: 16, treasury: -13, business: 4 }, 'cn-grain': { unions: 10, treasury: -7 }, 'cn-tve': { unions: 6, business: 13, treasury: -8 }, 'cn-hukou': { unions: 3, business: 7, treasury: -8 },
    'cn-zones': { business: 13, treasury: -11 }, 'cn-coast': { business: 15, treasury: -10, unions: -3 }, 'cn-tariffs': { business: 5, treasury: -5, unions: -3 }, 'cn-devalue': { business: 8, treasury: -4 }, 'cn-wto': { business: 14, treasury: -10, unions: -6 },
    'cn-dual': { business: 12, treasury: -10 }, 'cn-step': { business: 5, treasury: -4 }, 'cn-bang': { business: 10, treasury: -26, unions: -16 },
    'cn-profits': { business: 11, treasury: -7 }, 'cn-private': { business: 10, treasury: -14, unions: 3 }, 'cn-layoffs': { unions: -30, business: 6, treasury: 5 }, 'cn-shares': { business: 11, treasury: -12 },
    'cn-tax': { treasury: 18, business: -19 }, 'cn-bonds': { treasury: 8 }, 'cn-bank': { treasury: 6, business: -8 }, 'cn-school': { unions: 6, treasury: -2 }, 'cn-clinics': { unions: 10, treasury: -2 }, 'cn-roads': { business: 10, treasury: -5 },
    'cn-homes': { unions: 5, business: 8, treasury: -6 }, 'cn-safety': { unions: 13, treasury: -4 }, 'cn-cities': { unions: 5, business: -8 }
  };

  // ---------- events ----------
  const E = (id, o) => Object.assign({ id: 'cn-' + id, land: 'china', deck: 'cn', effects: {} }, o);
  const N = (id, o) => E(id, Object.assign({ deck: 'cn-news', once: true }, o));
  const P = (id, o) => E(id, Object.assign({ deck: 'cn-pressure' }, o));
  const STEP = (id, o) => P(id, Object.assign({ step: true }, o));
  const EVENTS = [
    // ---- what really happened, in the quarter it happened ----
    // November 1978: eighteen households in Xiaogang, Anhui, divided the commune's land and signed a secret agreement
    E('xiaogang', { scriptedOnly: true, title: 'Eighteen farmers have signed a secret contract',
      text: 'In Xiaogang village the families have split up the commune\'s land and promised, in thumbprints, to raise each other\'s children if anyone goes to prison for it. The harvest looks five times bigger than last year. What they did is illegal.',
      choices: [
        { label: 'Look the other way', hint: 'Harvests rise. Other villages notice', effects: { mods: [m('scarcity', -0.6, 6), m('productivity', 0.018, 6)], camps: { unions: 7, treasury: -4 } } },
        { label: 'Hold them up as an example', hint: 'Braver. The planners choke on their tea', effects: { mods: [m('scarcity', -1, 8), m('productivity', 0.023, 8)], approval: 2, camps: { unions: 12, treasury: -13, business: 4 } } },
        { label: 'Send them back to the commune', hint: 'Order is restored, and so is hunger', effects: { mods: [m('scarcity', 0.5, 4)], approval: -3, camps: { unions: -14, treasury: 12 } } }] }),
    // 25 September 1980: the open letter that made one child per family national policy
    E('onechild', { scriptedOnly: true, title: 'One child per family',
      text: 'The Party has asked every couple to stop at one. In many places it will be enforced harshly. The decision was made above you, and the workforce will feel it for the next fifty years.',
      effects: { mods: [m('popGrowth', -0.009, 76, 4)] } }),
    E('slump82', { scriptedOnly: true, title: 'The rich world is in recession', text: 'Interest rates in America have passed 15%. Orders for toys, shirts and shrimp dry up.', effects: { worldGap: -2.5, tot: -5 } }),
    // 3 to 4 June 1989. Estimates of the dead run from several hundred to several thousand
    E('june', { scriptedOnly: true, title: 'June 1989', sober: true,
      text: 'Students and workers have filled Tiananmen Square for weeks, angry about prices, corruption and having no say. On the night of 3 June the army cleared the streets around it by force. Hundreds of people were killed, perhaps thousands. It was not your decision. Foreign loans have stopped, and the planners want every reform undone.',
      effects: { demand: -1.7, worldGap: -0.6, approval: -5, camps: { treasury: 6 } },
      choices: [
        { label: 'Argue that the reforms must go on', hint: 'You may be alone in the room', effects: { camps: { treasury: -14, business: 9, unions: 4 }, mods: [m('productivity', 0.013, 8, 4)] } },
        { label: 'Slow everything down and wait', hint: 'Safer for you. Growth stalls', effects: { camps: { treasury: 10, business: -10 }, demand: -1, mods: [m('productivity', -0.023, 8)] } }] }),
    E('ussr', { scriptedOnly: true, title: 'The Soviet Union has closed down', text: 'The flag came down on Christmas Day. Somebody in the planning office asks who will answer their letters.', effects: { camps: { treasury: -5 } } }),
    // January and February 1992: Deng Xiaoping's southern tour
    E('southern', { scriptedOnly: true, title: 'An old man takes a train south',
      text: 'Deng Xiaoping is 87 and has no official job. He has gone to look at Shenzhen, and he likes it. "Development is the only hard truth," he says, and every province reads it as permission to borrow.',
      choices: [
        { label: 'Open the taps', hint: 'A boom. Prices will follow', effects: { demand: 1.8, mods: [m('productivity', 0.036, 10, 1)], camps: { business: 16, treasury: -10 }, approval: 2 } },
        { label: 'Open up, but keep a hand on the credit', hint: 'Slower, steadier', effects: { demand: 0.6, mods: [m('productivity', 0.027, 10, 1)], camps: { business: 6, treasury: 3 } } }] }),
    // 23 September 1993, Monaco: Sydney 45, Beijing 43
    E('bid', { scriptedOnly: true, title: 'Beijing loses the 2000 Olympics to Sydney, 43 votes to 45', text: 'Two votes. The fireworks have been put back in the shed.', effects: { approval: -1.2 } }),
    // Thailand floated the baht on 2 July 1997, a day after Hong Kong returned to China
    E('asia', { scriptedOnly: true, title: 'Asia\'s currencies are falling over',
      text: 'It started in Bangkok the day after Hong Kong came home. The baht, the ringgit, the rupiah and the won have dropped by a third or more. Your exports suddenly look expensive, and every bank in the world wants to know what the yuan will do.',
      effects: { worldGap: -3, tot: -4, demand: -0.5 },
      choices: [
        { label: 'Hold the yuan where it is', hint: 'Hurts exporters. The neighbours will remember it', effects: { mods: [m('tradeShift', -0.12, 6)], add: { credibility: 0.08, legacy: 15 }, approval: 2, camps: { business: -8, treasury: 9 } } },
        { label: 'Devalue with everyone else', hint: 'Saves orders. Starts another round', effects: { add: { credibility: -0.12 }, worldGap: -1.2, camps: { business: 9, treasury: -7 }, supply: 0.8 }, run: s => { s.fx *= 0.82; s.rfx *= 0.82; } }] }),
    // Summer 1998: the worst Yangtze floods since 1954, more than 3,000 dead
    E('flood', { scriptedOnly: true, title: 'The Yangtze bursts its banks',
      text: 'More than 3,000 people have died and fifteen million have lost their homes. Soldiers are holding the dykes with their backs.',
      effects: { supply: 0.7, demand: -0.8, approval: -1 },
      choices: [
        { label: 'Rebuild with the biggest public works in fifty years', hint: '1.5% of GDP a year for two years', effects: { mods: [spend(1.5, 8), m('productivity', 0.023, 10, 4)], approval: 4, camps: { business: 8, unions: 6, treasury: -5 } } },
        { label: 'Rebuild what broke', hint: '0.5% of GDP for a year', effects: { mods: [spend(0.5, 4)], camps: { treasury: 4 } } },
        { label: 'Ban logging upstream and plant trees', hint: 'Slow. The next flood is smaller', effects: { mods: [spend(0.4, 8), m('carbonIntensity', -0.003, 12)], approval: 1, camps: { business: -6 } } }] }),
    E('games', { scriptedOnly: true, title: 'Beijing wins the 2008 Olympics', text: 'The fireworks are back out of the shed.', effects: { approval: 3, demand: 0.3 } }),

    // ---- things that can happen in any year ----
    // August 1988: 500 boxes of matches in Nanjing, 200 kg of salt in Wuhan, 38.9 billion yuan out of the banks
    E('panic', { weight: 9, title: 'Nanjing man buys 500 boxes of matches', when: s => s.history[s.history.length - 1].inflationYoY > 8.5 && (s.lastPanic == null || s.quarter - s.lastPanic > 10),
      text: 'People have decided that anything is better than money. In Wuhan someone went home with 200 kilos of salt. Savings are pouring out of the banks to buy whatever is left on the shelf.',
      effects: { demand: 1, supply: 1.5, add: { unrest: 14 }, approval: -3 },
      choices: [
        { label: 'Link savings to inflation', hint: 'People put the money back. It costs the budget', effects: { add: { debt: 1, unrest: -10, expInflation: -2.5 }, demand: -0.9, camps: { unions: 5, treasury: 4 } }, run: s => { s.lastPanic = s.quarter; } },
        { label: 'Freeze prices again', hint: 'Quiet shops, then empty ones', effects: { supply: -3.5, add: { unrest: -6 }, camps: { treasury: 14, business: -14 } }, run: s => { s.lastPanic = s.quarter; s.controls = Math.min(1, s.controls + 0.3); s.pent += 3; } },
        { label: 'Slam the brakes on credit', hint: 'Works. So would a brick wall', effects: { demand: -2.6, add: { expInflation: -1.5, cash: 3 }, camps: { treasury: 10, business: -12, unions: -5 } }, run: s => { s.lastPanic = s.quarter; } }] }),
    E('drought', { title: 'No rain on the northern plain', text: 'The wheat is ankle high in May. Grain ships are leaving Canada and Australia.', effects: { supply: 0.7, demand: -0.3, add: { scarcity: 3 } } }),
    E('harvest', { title: 'The biggest harvest anyone can remember', when: s => !!s.flags.farms, once: true, text: 'Granaries are full. So are schools, temples and one cinema, because the grain had to go somewhere.', effects: { supply: -0.8, approval: 2, add: { scarcity: -4 } } }),
    E('oil', { until: 1986, once: true, title: 'Oil prices jump. For once, you sell the stuff', text: 'The wells at Daqing are the country\'s best exporter. The planners would like to buy steel mills with the money.', effects: { tot: 9, demand: 0.3 },
      choices: [
        { label: 'Buy twenty-two steel and chemical plants', hint: 'Impressive. Half will not be finished', effects: { demand: 1.3, mods: [spend(0.8, 6), m('productivity', 0.009, 6, 6)], camps: { treasury: 10, business: 5 } } },
        { label: 'Buy fertiliser and sewing machines', hint: 'Less to photograph. More to eat', effects: { mods: [m('scarcity', -0.8, 6), m('productivity', 0.018, 8, 1)], camps: { unions: 6, treasury: -5 } } }] }),
    E('fdi', { weight: 2, once: true, when: s => !!s.flags.zones, title: 'A carmaker wants to build in Shanghai', text: 'The engineers have visited and gone home pale. There are no suppliers, no paint and no phone. They would still like to talk, because you have a billion customers.',
      choices: [
        { label: 'Yes, if you teach us how', hint: 'Slower to sign. The knowledge stays', effects: { mods: [m('productivity', 0.027, 12, 3), m('importShare', 0.001, 8)], camps: { business: 8 } } },
        { label: 'Yes to everything', hint: 'Fast. They keep the drawings', effects: { demand: 0.7, mods: [m('productivity', 0.016, 8, 1), m('importShare', 0.002, 8), m('nairu', -0.02, 6)], camps: { business: 11, treasury: -7 } } },
        { label: 'We have bicycles', hint: 'True', effects: { approval: 1, camps: { treasury: 8, business: -9 } } }] }),
    E('handbags', { weight: 1.5, from: 1990, once: true, when: s => !!s.flags.coast, title: 'America says your goods are too cheap', text: 'Congress votes every summer on whether to double the tariffs on everything you make. It has never happened. It ruins every July.',
      choices: [
        { label: 'Buy some aeroplanes from them', hint: '0.3% of GDP. The vote goes well', effects: { mods: [spend(0.3, 4), m('worldGap', 0.15, 6)], camps: { treasury: -4 } } },
        { label: 'Find other customers', hint: 'Slow and steady', effects: { mods: [m('tradeShift', 0.03, 10, 3)], worldGap: -0.5 } }] }),
    E('surplus-cash', { weight: 2.5, when: s => s.deficit < -0.4 && s.quarter > 4, title: 'There is money left over', text: 'The budget is in surplus, which has caused some confusion. Three ministries have already spent it.',
      choices: [
        { label: 'Hospitals and schools', hint: 'People live longer and learn more', effects: { camps: { unions: 9 }, approval: 1.5, add: { lifeExp: 0.2, meanSchool: 0.06 }, mods: [spend(0.6, 8)] } },
        { label: 'Power stations', hint: 'The lights stay on, later', effects: { camps: { business: 9, treasury: 3 }, mods: [spend(0.6, 8), m('productivity', 0.018, 8, 4)] } },
        { label: 'Save it', hint: 'The planners frame the page', effects: { camps: { treasury: 14, business: -4 }, add: { debt: -1 } } }] }),

    // ---- The People's Ledger: parodies of real stories ----
    // Nian Guangjiu, Wuhu: a melon seed seller with more than a hundred workers. Deng's advice was to wait and see
    N('seeds', { until: 1987, weight: 2, title: 'Seed seller hires his twelfth worker. Philosophers called in',
      text: 'By one reading of Marx, a boss with seven workers is a craftsman and a boss with eight is a capitalist. The man sells roasted melon seeds under the brand name Idiot. He says the seeds are very good.',
      choices: [
        { label: 'Wait and see for a couple of years', hint: 'The sky may not fall', effects: { mods: [m('productivity', 0.023, 8, 1), m('nairu', -0.015, 6)], camps: { business: 8, treasury: -6 }, approval: 1 } },
        { label: 'Make him sack five of them', hint: 'Seven philosophers are satisfied', effects: { camps: { treasury: 9, business: -9 }, mods: [m('productivity', -0.009, 6)] } },
        { label: 'Try the seeds first', hint: 'They are very good', effects: { approval: 3, mods: [m('productivity', 0.013, 6, 1)], camps: { treasury: -3 } } }] }),
    // Qingdao, 1985: Zhang Ruimin had 76 faulty fridges smashed with sledgehammers. The firm became Haier
    N('fridges', { from: 1984, until: 1991, weight: 2, title: 'Factory boss hands out sledgehammers, 76 fridges die',
      text: 'The fridges had faults. The usual practice was to sell them to friends. This manager lined them up, gave each worker a hammer, and swung first. Several people cried. A fridge costs two years\' pay.',
      choices: [
        { label: 'Send a hammer to every state factory', hint: 'Quality improves. So does the noise', effects: { mods: [m('productivity', 0.032, 8, 1)], camps: { business: 6, unions: -5 } } },
        { label: 'Bill him for the fridges', hint: 'Rules are rules', effects: { add: { debt: -0.05 }, camps: { treasury: 6, business: -7 } } },
        { label: 'Ask if any of them still work', hint: 'One does', effects: { approval: 2 } }] }),
    // Changchun, 1983 to 1985: the clivia bubble. Pots went for over 10,000 yuan, a few for ten times that
    N('flower', { from: 1982, until: 1987, weight: 2, title: 'Pot plant sells for the price of a house. It isn\'t flowering',
      text: 'The city of Changchun has gone mad for clivias. Prices double between breakfast and lunch. Factory canteens have been turned into greenhouses, and somebody has hired a bodyguard for a leaf.',
      effects: { demand: 0.5 },
      choices: [
        { label: 'Put a cap on the price of plants', hint: 'The bubble pops. Many leaves are sold', effects: { demand: -0.8, approval: -2, camps: { treasury: 6, business: -5 } } },
        { label: 'Tax every sale', hint: 'You are the only one who makes money', effects: { add: { debt: -0.3 }, demand: -0.3, camps: { treasury: 9 } } },
        { label: 'Put one on your desk', hint: 'It is up 40% since you sat down', effects: { demand: 0.6, supply: 0.5, approval: 1, mods: [m('gap', -1.2, 1, 4)] } }] }),
    // Hainan, 1984 and 1985: an island with a duty-free allowance imported 89,000 vehicles and sold them to the mainland
    N('island', { from: 1983, until: 1987, weight: 2.4, title: 'Island with one main road imports 89,000 cars',
      text: 'It was allowed to buy foreign goods without duty, for its own use. The cars are leaving again by every boat that floats. The kindergarten has imported eleven minibuses and a television each.',
      effects: { mods: [m('tradeShift', -0.15, 3)] },
      choices: [
        { label: 'Sack the officials, keep the zones', hint: 'Someone had to go', effects: { camps: { treasury: 9, business: -7 }, add: { credibility: 0.03 }, approval: 1 } },
        { label: 'Shut down every special deal', hint: 'The planners cheer. Investors pack', effects: { camps: { treasury: 15, business: -17 }, mods: [m('productivity', -0.023, 8)] } },
        { label: 'Ask what else they could sell', hint: 'Enterprising people, on reflection', effects: { mods: [m('productivity', 0.018, 8, 2)], camps: { business: 9, treasury: -11 }, approval: -1 } }] }),
    // Beijing, 12 November 1987: 2,200 buckets on the first day
    N('chicken', { from: 1986, until: 1995, weight: 2, when: s => !!s.flags.zones, title: 'Fried chicken arrives. Queue can be seen from the Palace',
      text: 'The Kernel\'s first shop sold 2,200 buckets on its opening day. Couples are holding weddings there. A man from the planning office tried the coleslaw and has not returned to work.',
      choices: [
        { label: 'Welcome more foreign restaurants', hint: 'Jobs, buckets, know-how', effects: { mods: [m('productivity', 0.02, 8, 1), m('importShare', 0.001, 6)], approval: 2, camps: { business: 7, treasury: -5 } } },
        { label: 'Open a state rival called Comrade Duck', hint: 'The duck is ready when the plan says so', effects: { mods: [spend(0.05, 8)], camps: { treasury: 8 }, approval: -1 } },
        { label: 'Send someone to get the recipe', hint: 'Eleven herbs. Ten so far', effects: { approval: 2, mods: [m('productivity', 0.009, 6, 2)] } }] }),
    // Beijing, autumn 1989: a bumper crop and slack demand, so officials asked people to "buy the patriotic vegetable"
    N('cabbage', { from: 1984, until: 1992, weight: 2, title: '200 million kilos of cabbage, and nobody wants any',
      text: 'Every winter the city stacks cabbage on balconies, stairs and roofs. This year there is meat in the shops, and the cabbage has started to block a bus route.',
      choices: [
        { label: 'Declare it the Patriotic Vegetable', hint: 'It sells. People know what they are eating', effects: { approval: -1.5, camps: { treasury: 7 }, add: { scarcity: -1 } } },
        { label: 'Let the price fall', hint: 'Cheap soup. Cross farmers', effects: { supply: -0.6, camps: { unions: -7, business: 4 }, mods: [m('productivity', 0.009, 6)] } },
        { label: 'Pickle all of it', hint: 'A problem for next year', effects: { mods: [spend(0.1, 3)], approval: 1.5 } }] }),
    // May 1995: China moved to a five-day week
    N('saturday', { from: 1992, weight: 2, title: 'Government discovers Saturday',
      text: 'A study has found that people who rest for two days produce about as much as people who rest for one, and buy more ice cream. The six-day week may be over.',
      choices: [
        { label: 'Give them Saturday', hint: 'Shops and parks fill up', effects: { demand: 0.9, approval: 5, camps: { unions: 12, treasury: -5 }, add: { lifeExp: 0.05 } } },
        { label: 'Every second Saturday', hint: 'Nobody can remember which', effects: { demand: 0.4, approval: 1.5, camps: { unions: 3 } } },
        { label: 'Study it for another six days', hint: 'On the seventh, they strike', effects: { camps: { unions: -10, treasury: 5 }, approval: -2 } }] }),
    N('panda', { weight: 1.4, title: 'Foreign zoo offers a million dollars a year for a panda that sleeps',
      text: 'It does eat, for fourteen hours a day. The zoo has built it a house bigger than your minister\'s.',
      choices: [
        { label: 'Rent them out', hint: 'The hardest currency there is', effects: { mods: [m('tradeShift', 0.02, 8)], approval: 1, camps: { treasury: 5 } } },
        { label: 'Give it as a gift', hint: 'Friends are worth more', effects: { mods: [m('worldGap', 0.12, 6)], approval: 2 } },
        { label: 'Offer a very good goat', hint: 'They hang up', effects: { approval: 1.5, worldGap: -0.2 } }] }),
    N('perms', { until: 1988, weight: 1.6, title: 'Steelworks bans perms after helmets stop fitting',
      text: 'Young workers have discovered curls, flares and a singer from Taiwan. The night shift has started a disco in the slag yard. Productivity is up on Fridays and missing on Mondays.',
      choices: [
        { label: 'Let them have curls', hint: 'And bigger helmets', effects: { approval: 4, camps: { unions: 7, treasury: -8 }, demand: 0.3 } },
        { label: 'One regulation haircut', hint: 'Straight, sensible, resented', effects: { approval: -3, camps: { treasury: 9, unions: -7 } } }] }),
    N('pig', { weight: 1.6, title: 'Village reports 4,000 pigs. Inspector meets the same pig six times',
      text: 'It was being driven ahead of him in a cart. The county has beaten its pork target every year since 1974. The pig is said to be exhausted.',
      choices: [
        { label: 'Audit every county\'s numbers', hint: 'Growth looks worse. It was worse', effects: { add: { credibility: 0.05 }, approval: -1, camps: { treasury: -6, business: -5 }, mods: [m('productivity', 0.013, 8, 2)] } },
        { label: 'Congratulate the county', hint: 'Other counties buy carts', effects: { camps: { business: 8 }, add: { credibility: -0.03 } } },
        { label: 'Retire the pig with honours', hint: 'A nation weeps', effects: { approval: 4 } }] }),
    N('mooncakes', { from: 1984, weight: 1.6, title: 'Mooncake coupons are now worth more than money',
      text: 'Companies give them to officials, officials sell them to dealers, and dealers sell them back to the bakery, which has stopped making mooncakes because nobody comes to collect.',
      choices: [
        { label: 'Ban gifts to officials', hint: 'A quiet autumn', effects: { add: { credibility: 0.05 }, demand: -0.3, camps: { business: -7, unions: 6 }, approval: 2 } },
        { label: 'Tax the coupons', hint: 'The tax office accepts mooncakes', effects: { add: { debt: -0.15 }, camps: { treasury: 7, business: -4 } } },
        { label: 'Peg the yuan to the mooncake', hint: 'Very stable until October', effects: { approval: 2, add: { credibility: -0.05 } } }] }),
    N('english', { from: 1990, weight: 1.6, title: 'Ten thousand people shout English at a wall',
      text: 'Their teacher stands on the roof and says shyness is a kind of tariff. The wall has been told that it is a beautiful day, that it lost its luggage, and that it would like to speak to the manager.',
      choices: [
        { label: 'Put him in every school', hint: 'Louder schools, better exporters', effects: { add: { expSchool: 0.15 }, mods: [spend(0.05, 8), m('productivity', 0.013, 8, 4)], approval: 1 } },
        { label: 'Give the wall some peace', hint: 'It is a listed wall', effects: { approval: -1, camps: { treasury: 5 } } }] }),
    N('advert', { until: 1984, weight: 1.8, title: 'First advert on television. Viewers think it is the news',
      text: 'It was for wine with a ginseng root in it, and it ran for a minute and a half. The shop sold out by evening. Eleven people wrote in to ask what happens next.',
      choices: [
        { label: 'Allow more of them', hint: 'Demand rises. So does the volume', effects: { demand: 0.5, mods: [m('productivity', 0.013, 6, 1)], camps: { business: 7, treasury: -6 } } },
        { label: 'One a week, and it must be educational', hint: 'This week: ball bearings', effects: { approval: 1, camps: { treasury: 5 } } }] }),
    N('phone', { from: 1990, weight: 1.6, title: 'Man shouts into brick, is suddenly rich',
      text: 'The new mobile phone weighs half a kilo and costs more than a flat. People rent them by the hour to be seen with. Several do not contain a phone.',
      choices: [
        { label: 'Build a mobile network everywhere', hint: '0.4% of GDP for three years', effects: { mods: [spend(0.4, 12), m('productivity', 0.027, 10, 4)], camps: { business: 8, treasury: -5 } } },
        { label: 'Tax the bricks', hint: 'Including the ones without phones', effects: { add: { debt: -0.25 }, camps: { treasury: 6, business: -6 }, approval: 1 } }] }),
    N('bikes', { weight: 1.5, title: 'Nine million bicycles meet at one traffic light',
      text: 'The light changed on Tuesday. Everyone at the front was too polite to go first. Dumpling sellers have set up inside the jam, and two people have got engaged.',
      choices: [
        { label: 'Build a ring road', hint: 'It will be full by spring', effects: { mods: [spend(0.3, 8), m('productivity', 0.018, 8, 4)], camps: { business: 6, treasury: -4 } } },
        { label: 'Send in the bicycle police', hint: 'They are also in the jam', effects: { approval: 2 } },
        { label: 'Tax the dumplings', hint: 'The engagement is off', effects: { add: { debt: -0.1 }, approval: -3, camps: { treasury: 4, unions: -5 } } }] }),

    // ---- nights when the street boils over ----
    // Beijing, 19 May 1985: Hong Kong knocked China out of World Cup qualifying, 2-1, and the crowd rioted
    N('football', { from: 1981, weight: 2.6, when: calm, title: 'China lose 2-1 to Hong Kong. Beijing does not take it well',
      text: 'A draw would have done. Eighty thousand people have left the stadium, and so have most of the seats. A bus has been turned over so that people can stand on it and discuss the midfield.',
      effects: riot,
      choices: [
        { label: 'Sack the coach on live television', hint: 'It never helps. It always works', effects: { approval: 3, mods: [cool(-48)] } },
        { label: 'Call out the police', hint: 'Order by midnight', effects: { approval: -2, mods: [cool(-34)], camps: { unions: -6, treasury: 4 } } },
        { label: 'Promise to win the World Cup', hint: 'No date is given', effects: { approval: 4, mods: [cool(-38), spend(0.1, 40)] } }] }),
    N('coupons', { until: 1990, weight: 2.6, when: s => calm(s) && s.controls > 0.4, title: 'Printing error on cloth coupons entitles holder to 100 metres',
      text: 'It should have said one. By nine o\'clock every department store in the city was under siege. By ten, a queue had formed to join the queue. By noon there was no queue at all, only people.',
      effects: riot,
      choices: [
        { label: 'Honour the coupons', hint: 'Everyone gets curtains', effects: { approval: 4, add: { debt: 0.5, scarcity: 2 }, mods: [cool(-48)], camps: { unions: 8, treasury: -9 } } },
        { label: 'Cancel them and say sorry', hint: 'Mostly the first part', effects: { approval: -4, mods: [cool(-24)], camps: { treasury: 7, unions: -8 } } }] }),
    // Shenzhen, 10 August 1992: a million people, two days of queueing, forms gone in two hours
    N('forms', { from: 1984, weight: 6, when: s => calm(s) && !!s.flags.shares, title: 'A million people queue for shares. Forms run out by lunch',
      text: 'They slept in the street for two nights to enter a lottery for the right to buy shares. Then somebody saw the officials\' cousins leaving by the back door with a suitcase of forms.',
      effects: riot,
      choices: [
        { label: 'Print half a million more forms by dawn', hint: 'It is what the mayor did', effects: { approval: 1, mods: [cool(-46)], supply: 0.3, camps: { business: 5 } } },
        { label: 'Arrest the cousins', hint: 'Popular. Some of them are yours', effects: { approval: 4, mods: [cool(-44)], add: { credibility: 0.03 }, camps: { unions: 8, business: -7, treasury: -4 } } },
        { label: 'Close the exchange', hint: 'No shares, no queue', effects: { approval: -3, mods: [cool(-28), m('productivity', -0.013, 6)], camps: { treasury: 9, business: -13 } } }] }),
    N('melons', { from: 1983, weight: 2.2, when: calm, title: 'Watermelon market burned down in dispute over thumping',
      text: 'City inspectors said you may not thump a melon unless you mean to buy it. The farmers said nobody buys an unthumped melon. It is unclear who threw the first one.',
      effects: riot,
      choices: [
        { label: 'Legalise thumping', hint: 'A victory for the consumer', effects: { approval: 3, mods: [cool(-46), m('productivity', 0.005, 6)], camps: { unions: 8, treasury: -3 } } },
        { label: 'License the thumpers', hint: 'Three forms, one knuckle', effects: { approval: -2, add: { debt: -0.1 }, mods: [cool(-34)], camps: { treasury: 7, unions: -4 } } }] }),
    N('trains', { from: 1986, weight: 2.4, when: s => calm(s) && !!s.flags.hukou, title: 'Everyone goes home for New Year on the same train',
      text: 'Eighty million people have left for their villages. Forty thousand of them are inside one station, which holds six. The ticket window opened, looked, and closed.',
      effects: riot,
      choices: [
        { label: 'Put on trains, trucks and army lorries', hint: '0.1% of GDP. They get home for dumplings', effects: { approval: 5, mods: [cool(-50), spend(0.1, 4)], camps: { unions: 9 } } },
        { label: 'Ask them to celebrate at work', hint: 'Bold', effects: { approval: -5, mods: [cool(-22)], camps: { unions: -11, business: 6 } } }] }),

    // ---- two sides want opposite things ----
    P('bread', { weight: 1.3, title: 'The price of bread has not moved since 1965',
      text: 'It costs more to bake than to buy, so farmers are feeding loaves to pigs. The planners want to raise it before the subsidy eats the budget. City workers have worked out what that means.',
      choices: [
        { label: 'Raise it', hint: 'Saves 0.8% of GDP a year', effects: { camps: { treasury: 13, unions: -16 }, add: { transfers: -0.8 }, supply: 0.7, approval: -3 } },
        { label: 'Raise it, and give workers an allowance', hint: 'Fairer, and it saves half as much', effects: { camps: { treasury: 5, unions: -3 }, add: { transfers: -0.3 }, supply: 0.6 } },
        { label: 'Leave the bread alone', hint: 'The pigs thank you', effects: { camps: { unions: 10, treasury: -12 }, add: { transfers: 0.3 } } }] }),
    P('bonus', { weight: 5, once: true, when: s => !!s.flags.profits && (s.year === 1981 || s.year === 1993), title: 'Factory pays a bonus for the Year of the Rooster. And for the rooster',
      text: 'Managers can keep profits now, and they are giving them away. One plant has issued 40 kinds of bonus, including one for turning up. Prices are starting to notice.',
      choices: [
        { label: 'Tax big bonuses', hint: 'Cools spending', effects: { camps: { treasury: 11, unions: -15, business: -4 }, demand: -0.6, add: { taxRate: 0.3 } } },
        { label: 'Let them enjoy it', hint: 'People buy things. Prices climb', effects: { camps: { unions: 13, treasury: -11 }, demand: 0.8, supply: 0.3, approval: 2 } }] }),
    P('mills', { weight: 1.5, title: 'Every province wants a steel mill, an airport and a television factory',
      text: 'Twenty-nine governors are in the corridor with models. Three have brought the same model. The planners have counted the cement and would like a word before you do.',
      choices: [
        { label: 'Approve the lot', hint: 'A boom, then a bill', effects: { camps: { business: 16, treasury: -16 }, demand: 1.3, mods: [m('productivity', 0.013, 8, 3)], add: { debt: 1 } } },
        { label: 'Approve one each', hint: 'Fair, slow and annoying', effects: { camps: { business: -5, treasury: -4 }, demand: 0.4 } },
        { label: 'Send them home with the models', hint: 'Cement is saved', effects: { camps: { business: -17, treasury: 13 }, demand: -0.6 } }] }),
    P('coastal', { weight: 1.4, when: s => !!s.flags.zones, title: 'The inland provinces have drawn you a map',
      text: 'It shows where the new roads, ports and factories went. It is very easy to read, because all of it is on one side. The coast says rich places pull poor ones up. The interior asks when.',
      choices: [
        { label: 'Tax the coast to build the interior', hint: '0.6% of GDP a year moves west', effects: { camps: { business: -12, unions: 10, treasury: 5 }, mods: [m('inequality', -0.09, 14), m('productivity', -0.009, 6)] } },
        { label: 'Let some get rich first', hint: 'It is a policy, not a promise', effects: { camps: { business: 12, unions: -12 }, mods: [m('inequality', 0.06, 12), m('productivity', 0.016, 8)] } }] }),
    P('sons', { weight: 2, when: s => s.controls > 0.1 && s.controls < 0.9, title: 'Official\'s son sells the same steel four times before breakfast',
      text: 'He buys at the state price and sells at the market price. He has never seen the steel. Everyone knows his name, and it is being shouted in the street.',
      effects: { add: { unrest: 6 } },
      choices: [
        { label: 'Put him on trial', hint: 'The street cheers. His father does not', effects: { camps: { unions: 13, business: -10, treasury: -9 }, approval: 3, add: { credibility: 0.04, unrest: -8 } } },
        { label: 'Close the gap between the two prices', hint: 'Ends the trick. Lifts prices', effects: { camps: { treasury: -6, unions: 4 } }, run: s => free(s, 0.12) },
        { label: 'Say you will look into it', hint: 'You look into it for years', effects: { camps: { unions: -14, business: 7 }, approval: -3 } }] }),
    P('surname', { weight: 1.3, from: 1988, when: s => !!s.flags.zones, title: 'Is it surnamed Socialism or Capitalism?',
      text: 'A newspaper has asked this about the stock market, foreign factories and karaoke. The planners want an answer in writing. Shenzhen says it is too busy to read the question.',
      choices: [
        { label: 'Say a cat is a cat if it catches mice', hint: 'It has been said before. It worked', effects: { camps: { business: 13, treasury: -12 }, mods: [m('productivity', 0.016, 8)] } },
        { label: 'Hold study sessions', hint: 'Every Thursday, for a year', effects: { camps: { treasury: 13, business: -11 }, mods: [m('productivity', -0.016, 6)] } },
        { label: 'Ban the question', hint: 'No arguing. Get on with it', effects: { camps: { business: 4, treasury: -5 }, demand: 0.3 } }] }),
    P('river', { weight: 1.5, from: 1988, when: s => !!s.flags.tve && !s.flags.clean, title: 'The river is purple on weekdays',
      text: 'On Saturdays it is green, when the other factory runs. Four hundred jobs depend on the dye works. So does the reservoir.',
      choices: [
        { label: 'Shut the dye works', hint: 'Clean water, angry town', effects: { camps: { business: -13, unions: 5 }, add: { lifeExp: 0.06 }, mods: [m('nairu', 0.015, 4)], approval: 2 } },
        { label: 'Fine it every month', hint: 'It budgets for the fine', effects: { camps: { business: -4, treasury: 5 }, add: { debt: -0.1 } } },
        { label: 'Ask what colour people would prefer', hint: 'Blue, it turns out', effects: { camps: { business: 8, unions: -11 }, approval: -3 } }] }),
    P('army', { weight: 1, until: 1998, title: 'The army has opened a hotel, two nightclubs and an ice cream brand',
      text: 'The generals say it pays for boots. The ice cream is good. The planners say an army should have one job.',
      choices: [
        { label: 'Buy the army out of business', hint: 'Costs 0.4% of GDP a year. It has one job', effects: { camps: { treasury: 12, business: -4 }, add: { govSpend: 0.4 }, mods: [m('productivity', 0.013, 8, 1)] } },
        { label: 'Let them run it', hint: 'Room service is very punctual', effects: { camps: { treasury: -9, business: 7 } } }] }),

    // ---- what happens when a side has had enough ----
    STEP('bans', { title: 'The night shift has sat down', text: 'Nobody calls it a strike. The machines are off, the workers are playing cards, and the manager is hiding in the paint store. Two other plants have asked how it is done.',
      effects: { demand: -0.3, approval: -2, add: { unrest: 10 } },
      choices: [
        { label: 'Raise pay and fix the canteen', hint: 'Costs 0.4% of GDP a year', effects: { camps: { unions: 19, treasury: -10 }, add: { govSpend: 0.4, unrest: -6 }, supply: 0.3 } },
        { label: 'Send a lecture on discipline', hint: 'They deal the lecturer in', effects: { camps: { unions: -8, treasury: 6 }, add: { unrest: 4 } } }] }),
    STEP('general', { title: 'Walkouts in nine cities', fire: 67, text: 'Trams, docks, steel, noodles. The loudspeakers are playing cheerful music to empty streets, and then the streets stop being empty.',
      effects: { demand: -1.8, supply: 0.5, approval: -4 },
      choices: [
        { label: 'Go to the gates and settle', hint: 'Costs 0.8% of GDP a year', effects: { camps: { unions: 29, treasury: -18, business: -6 }, add: { govSpend: 0.8, unrest: -30 }, supply: 0.6 } },
        { label: 'Blame the factory managers', hint: 'Some of them deserve it', effects: { camps: { unions: 10, business: -17 }, add: { unrest: -12 }, demand: -0.6 } },
        { label: 'Lock the gates', hint: 'From which side?', effects: { camps: { unions: -14, treasury: 8 }, approval: -3, add: { unrest: 18 } } }] }),
    STEP('burning', { title: 'The streets are on fire', text: 'Trams on their sides, a savings bank with no windows, and a crowd that has stopped asking for anything in particular. Your car has gone. Your driver sent his apologies.',
      effects: { demand: -0.6, approval: -3 },
      choices: [
        { label: 'Cut prices, raise pay, say sorry', hint: '1.2% of GDP a year. The planners are appalled', effects: { camps: { unions: 34, treasury: -22 }, add: { transfers: 1.2, unrest: -38 }, supply: -1, approval: 3 } },
        { label: 'A curfew', hint: 'Quiet streets for a few months', effects: { camps: { unions: -14, treasury: 6 }, add: { unrest: -24 }, demand: -1, approval: -7 } },
        { label: 'Arrest the most hated officials', hint: 'There is a list. It is long', effects: { camps: { unions: 16, business: -20, treasury: -6 }, add: { unrest: -27, credibility: 0.03 }, approval: 3 } }] }),
    STEP('lenders', { title: 'The planners want their economy back', text: 'Nine senior men have written you a letter in very good calligraphy. It says the bird is out of the cage. They have already measured it for a smaller cage.',
      effects: { approval: -2, demand: -0.3 },
      choices: [
        { label: 'Give them a year of retrenchment', hint: 'Spending falls by 1.5% of GDP a year', effects: { camps: { treasury: 28, business: -18 }, add: { govSpend: -1.5 }, demand: -0.7 } },
        { label: 'Offer them a price freeze', hint: 'Prices stop. Shelves empty', effects: { camps: { treasury: 22, business: -13, unions: 3 }, supply: -2 }, run: s => { s.controls = Math.min(1, s.controls + 0.2); s.pent += 1.5; } },
        { label: 'Reply that birds need to fly', hint: 'They invented the metaphor. They hate it', effects: { camps: { treasury: -7, business: 9 }, mods: [m('productivity', 0.009, 8)], add: { credibility: -0.06 } } }] }),
    STEP('flight', { title: 'The provinces have stopped sending the money', text: 'Guangdong says the cheque is in the post. It has said this in four ways, and one of them was a poem.',
      effects: { demand: -0.8, approval: -1, add: { taxRate: -0.8 } },
      choices: [
        { label: 'Let them keep more of it', hint: 'Costs you 0.8% of GDP a year', effects: { camps: { business: 26, treasury: -13 }, add: { taxRate: -0.8 }, mods: [m('productivity', 0.013, 8)] } },
        { label: 'Swap three governors around', hint: 'None of them knows anyone in the new place', effects: { camps: { business: 6, treasury: 9 }, add: { taxRate: 0.8 }, demand: -0.4 } },
        { label: 'Send the auditors', hint: 'The auditors are given a very good lunch', effects: { camps: { business: -6, treasury: 6 }, add: { taxRate: 0.4 } } }] }),
    STEP('bankrun', { title: 'Savers are emptying the banks', fire: 70, text: 'There was a rumour that the notes were about to change colour. Tellers have run out of cash and started handing out apologies. The queue has discovered the back door.',
      effects: { demand: -1.4, supply: 1, approval: -5 },
      choices: [
        { label: 'Guarantee savings, and link them to prices', hint: 'Adds 4% of GDP to debt', effects: { camps: { unions: 14, business: 12, treasury: -4 }, add: { debt: 4, unrest: -28, expInflation: -2 }, demand: 0.4 } },
        { label: 'One withdrawal per family per month', hint: 'Stops the run. People will not forget', effects: { camps: { treasury: 14, unions: -16 }, add: { unrest: 8 }, approval: -5 } },
        { label: 'Fly cash to every branch', hint: 'Freshly printed, still warm', effects: { camps: { unions: 8, business: 14, treasury: -12 }, add: { unrest: -22, expInflation: 3 }, supply: 1 } }] }),
    STEP('warning', { title: 'The elders would like you to come for tea', text: 'None of them has had an official job for years. They can end yours before the pot is empty. "People are unhappy," says the oldest, and looks at the kettle.',
      choices: [
        { label: 'Ask for time to finish the job', hint: 'Every side trusts you a little less', effects: { camps: { unions: -4, business: -4, treasury: -4 }, add: { patience: -2 } } },
        { label: 'Offer cheaper bread and pork', hint: 'Costs 0.8% of GDP a year', effects: { camps: { unions: 8, treasury: -12 }, add: { transfers: 0.8, patience: -2 }, supply: -0.4, approval: 5 } }] }),

    // ---- the reckoning ----
    STEP('newgov', { paper: true, title: 'The Congress turns against reform. Reformer still here',
      text: s => `Only ${s.lastElection.tpp}% of delegates backed your line. The planners took the front row and most of the microphones. You keep your office because nobody else can find the light switch.`,
      choices: [
        { label: 'Write a humble report on your mistakes', hint: 'It runs to 200 pages. They like it', effects: { camps: { treasury: 16, business: -8 }, approval: -1, mods: [m('productivity', -0.013, 6)] } },
        { label: 'Send the delegates to see Shenzhen', hint: 'They come back with televisions', effects: { camps: { treasury: 7, business: 8 }, mods: [spend(0.1, 2)], approval: 1 } },
        { label: 'Carry on as if nothing happened', hint: 'Something happened', effects: { camps: { treasury: -11, business: 10 }, mods: [m('productivity', 0.009, 6)] } }] }),
    STEP('panel1', { paper: true, title: 'Academy sends the Vice-Premier a letter',
      text: 'Seven professors from the Academy have marked your year. They used a red pen, and for once it was not a compliment. This is your first warning. After three, the next one takes your job. A good year wipes one off.',
      choices: [
        { label: 'Publish a plan and stick to it', hint: 'It would be the first', effects: { add: { credibility: 0.02 }, approval: -1, camps: { treasury: 7 } } },
        { label: 'Say theory is grey and the tree of life is green', hint: 'Applause. Not from professors', effects: { approval: 1.5, camps: { treasury: -6, business: 3 } } }] }),
    STEP('panel2', { paper: true, title: '"We have seen better plans on cigarette packets"',
      text: 'The Academy has published its second warning and attached the packet. Two more like this and you will be managing a tractor plant.',
      effects: { approval: -1.5 },
      choices: [
        { label: 'Invite the professors to run a pilot city', hint: 'They ask what a city is', effects: { mods: [spend(0.05, 12), m('productivity', 0.005, 8, 2)], camps: { treasury: 7 } } },
        { label: 'Smoke the evidence', hint: 'Workers enjoy it', effects: { approval: 3, camps: { treasury: -9 } } }] }),
    STEP('panel3', { paper: true, title: 'Last warning. Tractor plant prepares a desk',
      text: 'Third warning. The plant is in the far northwest and the desk faces a wall. A B or better in December takes a warning off.',
      effects: { approval: -2 },
      choices: [
        { label: 'Ask the Academy what it would do', hint: 'Hit more of your targets, it says', effects: { camps: { treasury: 8, business: 4 }, add: { credibility: 0.02 } } },
        { label: 'Give every worker a bonus while you can', hint: '0.8% of GDP, once', effects: { add: { debt: 0.8 }, demand: 0.9, supply: 0.3, approval: 5, camps: { treasury: -14, unions: 7 } } }] }),
    STEP('uprising', { paper: true, title: 'The country has stopped taking orders',
      text: 'Factories, campuses and half the ministries are empty, and everyone is outside. The leadership is meeting in a guesthouse, and it wants to know what you will change. The Academy has added a warning to your file.',
      effects: { demand: -2, approval: -4, add: { credibility: -0.08 } },
      choices: [
        { label: 'Give people most of what they want', hint: '1.5% of GDP a year. The fires go out', effects: { add: { govSpend: 0.8, transfers: 0.7, unrest: -55 }, camps: { unions: 40, treasury: -22, business: -10 } } },
        { label: 'Put every side around one table', hint: 'Slower. Nobody gets what they want', effects: { add: { unrest: -42 }, approval: 4, camps: { unions: 20, business: 14, treasury: 8 }, demand: -0.6 } }] }),
    STEP('imf', { paper: true, title: 'Foreign bankers have checked in to the Peking Hotel',
      text: 'The state owes more than it can pay. Part of the debt is written off, and in return there are conditions, in three ring binders. The Academy has added a warning to your file.',
      effects: { demand: -2, approval: -8, add: { debt: -35, debtRate: -4, credibility: -0.15 } },
      choices: [
        { label: 'Take the loan and the binders', hint: 'Cuts worth 3% of GDP a year', effects: { add: { govSpend: -2, transfers: -1, unrest: 14 }, camps: { treasury: 25, unions: -28 } } },
        { label: 'Raise taxes instead', hint: 'Raises 3% of GDP a year', effects: { add: { taxRate: 3, unrest: 6 }, camps: { treasury: 18, business: -28 } } }] }),
    STEP('newmoney', { paper: true, title: 'Noodle shop repaints its menu twice before lunch',
      text: 'Older people have seen this before. In 1948 a sack of notes bought a sack of rice, and then it didn\'t. You have to launch a new currency. The Academy has added a warning to your file.',
      effects: { demand: -3, approval: -8, add: { inflation: -30, expInflation: -25 } },
      choices: [
        { label: 'New notes, and a hard limit on printing', hint: 'Brutal for a year, then calm', effects: { set: { expInflation: 7 }, add: { credibility: 0.25 }, demand: -1.5, camps: { treasury: 20, unions: -10 } } },
        { label: 'New notes with a nicer mountain', hint: 'Same policies, better view', effects: { set: { expInflation: 14 }, approval: 4, camps: { treasury: -12 } } }] })
  ];

  // ---------- the ticker ----------
  const W = (text, tag, effects, from, until) => ({ text, tag, effects: effects || {}, from: from || 0, until: until || 9999 });
  const WIRE = [
    W('Fizzy brown drink arrives from Atlanta. Hotel staff advise against heating it', 'Trade up', { worldGap: 0.1 }, 0, 1982),
    W('Foreign visitor asks for coffee. Search continues', '', {}, 0, 1986),
    W('Button seller in Wenzhou granted licence number one. Frames it', 'Productivity up', { mods: [m('productivity', 0.002, 6)] }, 1980, 1983),
    W('Village buys a television. Village watches the television. Village watches the test pattern', 'Mood up', { approval: 0.4 }, 0, 1985),
    W('Bicycle factory meets five-year target in four years, runs out of bells', 'Growth up', { demand: 0.1 }, 0, 1989),
    W('Escalator opens in department store. Families bring lunch', 'Mood up', { approval: 0.4 }, 0, 1988),
    W('Man queues for two hours, reaches front, asks what is being sold', '', {}, 0, 1988),
    W('Shoe factory makes 10,000 left shoes, reports 200% of plan', 'Productivity down', { mods: [m('productivity', -0.001, 5)] }, 0, 1990),
    W('Fishing village of Shenzhen counts its cranes. The wrong kind of cranes', 'Investment up', { demand: 0.15 }, 1981, 1992),
    W('Banner in Shekou says time is money. Banner was late', '', {}, 1981, 1990),
    W('Thermos sales hit a record. Nation remains hydrated', '', {}, 0, 1995),
    W('Army shirt sells for 3 yuan in village, 30 yuan in Paris', 'Exports up', { tot: 0.8 }, 1980),
    W('Foreign rock band plays Beijing. Audience claps politely, on the one', 'Mood up', { approval: 0.4 }, 1984, 1990),
    W('Ducks reported missing near famous restaurant', '', {}),
    W('Professor of Marxism wins 300 yuan on the lottery, revises syllabus', '', {}, 1987),
    W('Hot pot summit ends without agreement on sauce', '', {}),
    W('Tailor offers suit in one hour. Customer grows impatient', 'Productivity up', { mods: [m('productivity', 0.001, 5)] }, 1984),
    W('Sock town makes a third of the world\'s socks. Lighter town and button town jealous', 'Exports up', { tot: 0.8 }, 1990),
    W('Karaoke bar fined for telling the truth about a minister\'s singing', '', {}, 1988),
    W('Panda refuses to breed until housing improves', '', {}),
    W('Beeper craze: man with four pagers has nobody to call', 'Spending up', { demand: 0.1 }, 1990),
    W('Office tower builds a floor every three days. Lift arrives next year', 'Growth up', { demand: 0.15 }, 1984),
    W('Great Wall found to contain gift shop', 'Tourism up', { tot: 0.6 }, 1985),
    W('Granddad says things were harder before. Asked what, he says the bread', '', {}),
    W('Toy factory asks what a Hanukkah is. Orders two million', 'Exports up', { tot: 0.8 }, 1988),
    W('Village elects its own head. Head asks for a recount', 'Mood up', { approval: 0.5 }, 1988),
    W('Millionaire takes up golf. Golf course takes up village', 'Inequality up', { add: { inequality: 0.05 } }, 1992),
    W('Tea house installs computer. Nobody knows who it belongs to', '', {}, 1995),
    W('Man named one website after his cat. Bank values cat at $40 million', 'Investment up', { demand: 0.15 }, 1998),
    W('Millennium bug fails to appear. Officials claim victory', '', {}, 2000),
    W('Cadre\'s watch noticed in photograph. Photograph retired', 'Trust down', { add: { credibility: -0.005 } }, 1986),
    W('Tomb discovered under proposed car park. Under that, another tomb', '', {}),
    W('Old men\'s chess game enters ninth year. Both claim to be winning', '', {}),
    W('Fortune teller licensed as an economist. Accuracy unchanged', '', {}),
    W('Noodle stall opens at 5 am. State canteen opens a file on noodle stall', 'Growth up', { demand: 0.08 }, 0, 1992),
    W('Factory siren goes off early. Output rises before anyone is awake', '', {}, 0, 1995),
    W('Duck rides the 103 bus to the end of the line. Fare disputed', '', {}),
    W('First beauty salon in the province. Waiting list reaches next Tuesday week', 'Spending up', { demand: 0.08 }, 1981, 1987),
    W('Village donkey retires. Tractor gives short speech', 'Productivity up', { mods: [m('productivity', 0.001, 6)] }, 0, 1990),
    W('Colour television arrives in Chengdu. Neighbours arrive shortly after', 'Spending up', { demand: 0.08 }, 1981, 1990),
    W('Mah-jong returns to the park. So does everyone\'s uncle', 'Mood up', { approval: 0.4 }, 1981),
    W('Inspector finds perfect factory. Factory was a painting', 'Trust down', { add: { credibility: -0.004 } }, 0, 1996),
    W('Refrigerator delivered to fifth floor by eleven cousins', 'Spending up', { demand: 0.06 }, 1982, 1993),
    W('Pickle works exports its first jar. Customs opens it and regrets it', 'Exports up', { tot: 0.4 }),
    W('Blue suit still most popular colour. Second most popular colour: grey', '', {}, 0, 1986),
    W('Sparrow returns to Beijing, asks if it is safe now', 'Mood up', { approval: 0.4 }),
    W('Taxi driver learns English for \'no change\'', 'Tourism up', { tot: 0.4 }, 1985),
    W('Crane operator can see his village from work. It is now also cranes', 'Investment up', { demand: 0.12 }, 1990),
    W('Man returns to his street after a fortnight away. Street has gone', 'Growth up', { demand: 0.1 }, 1992),
    W('Bride requests three great things: watch, bicycle, sewing machine. Groom requests an extension', 'Spending up', { demand: 0.06 }, 0, 1986),
    W('Bride requests a flat, a car and a phone. Groom requests a transfer', 'Spending up', { demand: 0.08 }, 1997),
    W('Umbrella factory prays for rain. Farmers second the motion', 'Exports up', { tot: 0.4 }),
    W('Internet cafe opens. Homework reaches an all-time low', 'Technology up', { mods: [m('techBoost', 0.002, 5)] }, 1996),
    W('Copy of a watch keeps better time than the watch', 'Exports up', { tot: 0.5 }, 1988),
    W('Motorway opens. Both cars very pleased', 'Supply up', { mods: [m('productivity', 0.001, 6)] }, 1989, 1997),
    W('Old Zhang\'s dumplings now a chain. Old Zhang lost somewhere in the merger', 'Growth up', { demand: 0.08 }, 1993),
    W('Goldfish market up 30%. Goldfish unaware', '', {}, 1984),
    W('Telephone installed in village office. It rang once. It was a wrong number', 'Productivity up', { mods: [m('productivity', 0.001, 5)] }, 0, 1992),
    W('Statistician retires with 108% of his pension', 'Trust down', { add: { credibility: -0.004 } }),
    W('Kite festival cancelled by wind', '', {}),
    W('Tea price rises. Conversations get shorter', 'Prices up', { supply: 0.06 }, 1985)
  ].map((w, i) => Object.assign(w, { id: 'cn' + i }));

  // ---------- the rest of the class ----------
  // HDI in 1980, 1990 and 2000. 1990 and 2000 are the UN's (Human Development Report 2020, table 2); 1980 scales them back by the growth in the older series
  // (Human Development Report 2004, via the FAO). Last figure: roughly what is left after counting inequality.
  const WORLD = [
    ['South Korea', 0.661, 0.732, 0.823, 0.84], ['Chile', 0.67, 0.706, 0.756, 0.76], ['Mexico', 0.63, 0.656, 0.708, 0.74], ['Brazil', 0.587, 0.613, 0.685, 0.7], ['Malaysia', 0.589, 0.643, 0.723, 0.78],
    ['Peru', 0.578, 0.613, 0.679, 0.72], ['Colombia', 0.57, 0.603, 0.666, 0.7], ['Philippines', 0.568, 0.593, 0.632, 0.77], ['Sri Lanka', 0.584, 0.629, 0.691, 0.85], ['South Africa', 0.575, 0.627, 0.631, 0.6],
    ['Thailand', 0.528, 0.577, 0.652, 0.8], ['Turkey', 0.523, 0.583, 0.660, 0.77], ['Bolivia', 0.505, 0.551, 0.627, 0.65], ['Iran', 0.495, 0.565, 0.658, 0.74], ['Algeria', 0.492, 0.572, 0.637, 0.76], ['Tunisia', 0.49, 0.567, 0.651, 0.75],
    ['Nicaragua', 0.489, 0.497, 0.577, 0.7], ['Honduras', 0.477, 0.519, 0.566, 0.68], ['Egypt', 0.463, 0.548, 0.613, 0.74], ['Indonesia', 0.447, 0.523, 0.603, 0.82], ['Kenya', 0.437, 0.482, 0.461, 0.72], ['Ghana', 0.429, 0.465, 0.494, 0.72],
    ['Vietnam', 0.427, 0.483, 0.586, 0.83], ['Zambia', 0.421, 0.421, 0.425, 0.64], ['Morocco', 0.398, 0.457, 0.529, 0.72], ['Cameroon', 0.396, 0.448, 0.440, 0.66], ['India', 0.37, 0.429, 0.495, 0.72], ['Pakistan', 0.338, 0.402, 0.447, 0.69], ['Bangladesh', 0.338, 0.394, 0.478, 0.73], ['Nepal', 0.304, 0.387, 0.453, 0.73]
  ];
  const rival = (c, t) => t < 1990.5 ? c[1] + (c[2] - c[1]) * (t - 1980.5) / 10 : c[2] + (c[3] - c[2]) * (t - 1990.5) / 10;

  // Share of people living on less than US$1.90 a day (2011 prices), if incomes are spread log-normally. Set so that real growth
  // and a real Gini give the World Bank's figures: 88% in 1981 and 66% in 1990.
  const phi = z => { const t = 1 / (1 + 0.2316419 * Math.abs(z)), d = 0.3989423 * Math.exp(-z * z / 2) * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return z > 0 ? 1 - d : d; };
  const inv = p => { let a = -4, b = 4; for (let i = 0; i < 40; i++) { const c = (a + b) / 2; if (phi(c) < p) a = c; else b = c; } return (a + b) / 2; };
  function poverty(s) {
    const spread = Math.SQRT2 * inv((clamp(s.inequality, 15, 70) / 100 + 1) / 2);
    return clamp(100 * phi((0.6 - 0.62 * Math.log(s.gdpPerHead / s.startGdpPerHead)) / spread + spread / 2), 0, 99.5);
  }

  return {
    START: start, BILLS, VOTERS, CAMPS, EVENTS, WIRE, WORLD, rival, poverty,
    prefix: 'cn-', pressure: 'cn-pressure', judged: true, electionQ: 3,
    worries: ['inflation', 'jobs', 'queues'],
    letters: (w, n) => ({ title: `The paper's postbag is about ${w.name}`, text: `Of the last 100 letters to The People's Ledger, ${n} were about ${w.name}. One was in verse. The Premier wants to know what you'll do.` }),
    voted: v => `Party Congress: ${v}% of delegates backed reform. ${v >= 50 ? 'You keep the front row.' : 'The planners won. You stay.'}`,
    dismissed: 'The Academy voted seven to nil. A tractor plant in the far northwest has been told to expect a deputy manager.',
    // before the quarter is worked out: hidden inflation, queues, printed money and the exchange rate after inflation
    tick(s) {
      s.scarcity = clamp(s.scarcity, 2, 60);
      s.pent = Math.max(0, s.pent * 0.992 + 0.16 * s.controls * Math.max(0, s.gap));       // spending power with nothing to buy
      const want = clamp(s.controls * (0.9 * s.scarcity + 2.2 * s.pent + 2 * Math.max(0, s.gap)) + 0.12 * s.scarcity, 0, 100);
      s.queues += 0.35 * (want - s.queues);
      if (!s.flags.bonds) s.temp.supply += 0.07 * Math.max(0, (s.deficit || 0) - 1);        // no bonds: the shortfall is printed
      s.rfx *= 1 + ((s.inflation || 0) - 4) / 400;                                          // prices rising faster than abroad make exports dear again
      s.rfxSlow += 0.1 * (s.rfx - s.rfxSlow);
      s.temp.demand += 0.11 * clamp(s.productivity - (s.prodSlow ?? s.productivity), 0, 4) * (0.6 + 0.6 * (1 - s.controls));     // every province builds when growth looks easy
      s.importShare = clamp(s.importShare, 0.03, 0.3);
    },
    mood: s => -0.25 * Math.max(0, s.queues - 28) + 1 * clamp((s.gdpGrowth || 7) - 7, -5, 4),
    wagePass: 0.62, easing: 0.3, greener: 0.0125,
    target(s, key, row, t) {
      if (key === 'growth4') return { lo: 7, hi: row.gap < 1.2 ? null : row.trend + 2 };
      if (key === 'supply') return { lo: this.supplyAim(t) };
      if (key === 'queues') return { hi: this.queueAim };
      if (key === 'usd') return { lo: row.usd * 34 / row.rfx, hi: row.usd * 52 / row.rfx };
      if (key === 'cab') return { lo: -1.6 };
      if (key === 'realWage') return { lo: s.startRealWage * Math.pow(1 + this.wageAim, t) - 1.5 };
      if (key === 'gini') return { value: row.inequality / 100, hi: this.giniAim };
      if (key === 'poverty') return { hi: this.povertyAim(t) + 0.5 };
      return null;
    },
    awards(s, r, award) {
      award('cn-queue', r.queues <= 12, 'The queue has gone home', 'Shoppers in Beijing walked straight up to the counter and did not know what to do with their hands.', 25);
      award('cn-double', r.supply >= 200, 'Twice the size', 'The economy can make twice what it made when you arrived. Your target was ten years.', 30);
      award('cn-quad', r.supply >= 400, 'Four times over', 'Deng asked for an economy four times bigger by 2000. Here it is.', 80);
      award('cn-half', r.poverty <= 45, 'Half a billion people out of poverty', 'It has never happened this fast anywhere, to this many.', 60);
      award('cn-trader', r.exportShare >= 3, 'Made in China', 'It is on the bottom of three things out of every hundred that cross a border.', 25);
    },
    dials: { cash: { label: 'Bank interest rate' }, taxRate: { label: 'State income' }, govSpend: { label: 'State spending and building' }, transfers: { label: 'Cheap food and welfare' }, tariff: { label: 'Average tariff', max: 60 } },
    salary: 6000, payUnit: 10, fade: 0.016, giniRef: 36,
    life: s => 0.05 - (s.flags.farms && !s.flags.clinics ? 0.014 : 0) + (s.flags.clinics ? 0.008 : 0) + (s.flags.clean ? 0.006 : 0),
    school: s => 0.022 + (s.flags.school ? 0.014 : 0), expSchool: s => 0.012 + (s.flags.school ? 0.014 : 0),
    targets: ['hdi', 'unemployment', 'inflationYoY', 'growth4', 'supply', 'queues', 'usd', 'cab', 'debt', 'realWage', 'gini', 'poverty'],
    fair: 40,
    // Deng's goal, set in 1979: make the economy four times bigger by 2000, about 7.2% a year
    aims: { hdi: [0.004, 0.0066, 0.0088], growth: [3.8, 7, 9.3], wages: [1, 3.5, 6], growthWord: '7% or more', wageWord: '+3.5%', hdiWord: '+0.0066 or more' },
    supplyAim: t => 100 * Math.pow(1.068, t) - 2 - Math.min(5, t * 2), wageAim: 0.028, giniAim: 0.37, povertyAim: t => 91.5 - 2.35 * t, queueAim: 20,
    // what each side wants, 0 to 100
    pulls(s, tired) {
      const g = s.growth4 || 7;
      return {
        unions: 60 - tired + 2.6 * clamp((s.realWageGrowth || 0) - 2, -5, 4) - 3 * Math.max(0, s.unemployment - 5.5) - 0.35 * Math.max(0, s.queues - 25) - 0.8 * Math.max(0, s.inequality - 38),
        business: 58 - tired + 2.4 * clamp(g - 6.5, -4, 5) + 9 * (1 - s.controls) - 1.2 * Math.max(0, s.inflation - 9) - 2 * Math.max(0, s.cash - 9) - 1.5 * Math.max(0, s.taxRate - 31),
        treasury: 59 - tired - 4 * Math.max(0, s.deficit - 2.5) - 1.9 * Math.max(0, s.inflation - 5) - 7 * (1 - s.controls) - 1.2 * Math.max(0, g - 11) - 0.35 * Math.max(0, s.debt - 35)
      };
    },
    // the Politburo listens to the street and to the planners
    backing: s => 0.5 * s.approval + 0.5 * s.camps.treasury,
    vote: s => 50 + (0.5 * s.approval + 0.25 * s.camps.treasury + 0.25 * s.camps.business - 42) * 0.8,
    shares(s, size, rest) { const open = s.importShare / 0.05; return { gdpShare: s.gdpShare * size / rest * Math.pow(Math.max(0.2, s.rfx / 100), 0.45), exportShare: s.exportShare * Math.pow(size, 0.8) / rest * Math.pow(open, 0.55) * Math.pow(100 / Math.max(20, s.rfx), 0.2), wealthShare: 1 }; }
  };
});
