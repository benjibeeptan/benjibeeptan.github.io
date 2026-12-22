/* Hindsight starting points. Numbers are approximate quarter-end figures from
   public sources (ABS, RBA, Treasury budget papers), rounded for play.
   ghost: what really happened, drawn as a faint line ("you vs history"). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./china.js'));
  else root.HindsightStarts = factory(root.HindsightChina);
})(typeof self !== 'undefined' ? self : this, function (China) {
  'use strict';

  const STARTS = [
    {
      id: 'aus2020', title: 'Australia, 2020',
      tagline: 'A virus is spreading overseas. The cash rate is already near zero.',
      brief: 'It is early 2020. Bushfires have just burned through summer, wages are flat and the Reserve Bank has cut rates three times. Within weeks a pandemic will shut the country. Get Australia through COVID, the inflation that follows, and on to 2040.',
      decks: ['world', 'history', 'future'],
      state: {
        name: 'Australia', year: 2020, q: 1, endYear: 2040,
        regime: 'democracy', termYears: 3, nextElection: 2022,
        population: 25.6, popGrowth: 1.4, gdpPerHead: 78,
        cash: 0.75, target: 2.5, rstar: 0.5, cbIndependent: true, credibility: 0.8,
        inflation: 1.8, expInflation: 2.0,
        gap: -0.5, unemployment: 5.1, nairu: 4.6, productivity: 0.9,
        taxRate: 25.5, govSpend: 16.5, transfers: 8.5, debt: 30, debtRate: 2.2,
        floating: true, fx: 96, worldRate: 1.5, worldGap: -0.3, tot: 104,
        commodityShare: 0.35, importShare: 0.22, tariff: 2, cab: 1.8, nfl: 47, usdPer100: 0.69,
        housePrice: 100, realWage: 100, inequality: 33, emissions: 100,
        carbonIntensity: 1, renewables: 24, emissionsMt: 497, lifeExp: 83.8, meanSchool: 12.7, expSchool: 20.6, gni: 54000, giniStart: 0.33, approval: 41, unrest: 14, politicalCapital: 4
      },
      scripted: [
        { id: 'covid', year: 2020, q: 2 },
        { id: 'vaccine', year: 2020, q: 4 },
        { id: 'delta', year: 2021, q: 3 },
        { id: 'supply-chains', year: 2021, q: 4 },
        { id: 'ukraine', year: 2022, q: 1 }
      ],
      // quarter-end, approximate: unemployment %, CPI % over the year, cash rate %
      ghost: {
        from: 2020,
        unemployment: [5.2, 7.0, 6.9, 6.6, 5.7, 4.9, 4.6, 4.2, 4.0, 3.8, 3.5, 3.5, 3.5, 3.6, 3.6, 3.9, 3.8, 4.1, 4.1, 4.0, 4.1, 4.3, 4.5, 4.3],
        inflation:    [2.2, -0.3, 0.7, 0.9, 1.1, 3.8, 3.0, 3.5, 5.1, 6.1, 7.3, 7.8, 7.0, 6.0, 5.4, 4.1, 3.6, 3.8, 2.8, 2.4, 2.4, 2.1, 3.2, 3.6],
        cab:          [1.5, 3.4, 2.4, 2.9, 3.5, 4.2, 5.2, 1.8, 0.6, 3.4, 2.4, 0.9, 0.5, -0.4, -0.2, -0.8, -0.9, -1.6, -2.5, -1.9, -2.2, -2.2, -2.6, -2.3],
        usd:          [0.66, 0.67, 0.72, 0.76, 0.77, 0.75, 0.73, 0.72, 0.72, 0.70, 0.66, 0.67, 0.67, 0.67, 0.64, 0.66, 0.66, 0.66, 0.67, 0.64, 0.63, 0.64, 0.66, 0.66],
        cash:         [0.25, 0.25, 0.25, 0.1, 0.1, 0.1, 0.1, 0.1, 0.1, 0.85, 2.35, 3.1, 3.6, 4.1, 4.1, 4.35, 4.35, 4.35, 4.35, 4.35, 4.1, 3.85, 3.6, 3.6]
      }
    },
    {
      id: 'today', title: 'Today to 2040',
      tagline: 'Rates at an 18-year high, AI arriving at work, fourteen years to go.',
      brief: 'It is the start of 2027. The Reserve Bank has the cash rate at 4.85% and inflation is still above target. AI agents are moving into offices, the climate clock is ticking and an election is due in 2028. Nobody knows what happens next, including us.',
      decks: ['world', 'future'],
      state: {
        name: 'Australia', year: 2027, q: 1, endYear: 2040,
        regime: 'democracy', termYears: 3, nextElection: 2028,
        population: 27.8, popGrowth: 1.5, gdpPerHead: 104,
        cash: 4.85, target: 2.5, rstar: 0.75, cbIndependent: true, credibility: 0.6,
        inflation: 3.5, expInflation: 3.0,
        gap: 0.3, unemployment: 4.8, nairu: 4.5, productivity: 0.8,
        taxRate: 26.5, govSpend: 18, transfers: 8.5, debt: 36, debtRate: 3.6,
        floating: true, fx: 97, worldRate: 3.25, worldGap: 0, tot: 100,
        commodityShare: 0.33, importShare: 0.22, tariff: 2, cab: -2.1, nfl: 38, usdPer100: 0.68,
        housePrice: 100, realWage: 100, inequality: 34, emissions: 100,
        carbonIntensity: 1, renewables: 42, emissionsMt: 430, lifeExp: 84.3, meanSchool: 13.05, expSchool: 20.6, gni: 59000, giniStart: 0.33, approval: 46, unrest: 16, politicalCapital: 4
      },
      scripted: []
    },
    China.START
  ];

  return { STARTS };
});
