/* Hindsight: study notes. Each chart, lever and reform links to the NSW HSC Economics syllabus.
   2009 = Economics Stage 6 Syllabus (2009), Year 12 topics (last HSC 2027).
   2025 = Economics 11-12 Syllabus (2025), Year 12 focus areas (first HSC 2028). */
(function () {
  'use strict';
  const T = {
    issues: ['Topic 3: Economic issues', 'Economic issues in the Australian economy'],
    policy: ['Topic 4: Economic policies and management', 'Economic management of the Australian economy'],
    place: ["Topic 2: Australia's place in the global economy", 'Australia and the global economy'],
    global: ['Topic 1: The global economy', 'Australia and the global economy']
  };
  const N = {
    // ---- charts ----
    unemployment: { t: 'Unemployment', s: T.issues, x: 'The share of people who want work and can\'t find it. Okun\'s law links it to growth: when output runs below its potential, unemployment rises. The target is the NAIRU, the lowest rate the economy can keep without inflation speeding up. Labour reforms and training can lower it. Long slumps push it up (hysteresis), which is why wage subsidies like JobKeeper exist.' },
    inflationYoY: { t: 'Inflation', s: T.issues, x: 'How much prices rose over the year. Demand-pull inflation comes from spending running ahead of what the economy can make; cost-push comes from shocks like oil or a GST. Expectations matter: if people expect high inflation, they build it into wage deals. The target band is 2 to 3%.' },
    cash: { t: 'Cash rate and monetary policy', s: T.policy, x: 'The interest rate the central bank sets for overnight loans between banks. Raising it slows borrowing and spending, lifts the dollar and pulls inflation down, with a lag of a year or more. An independent central bank with an inflation target is more believable, so it needs to move rates less.' },
    growth4: { t: 'Economic growth', s: T.issues, x: 'The change in real GDP over the past year. Short-run growth depends on demand (spending by households, firms, government and the rest of the world). Long-run growth depends on supply: more workers and higher productivity. Two quarters of falling output is the common rule of thumb for a recession.' },
    debt: { t: 'Government debt and fiscal policy', s: T.policy, x: 'What the government owes, as a share of the economy. Deficits add to it; growth and inflation shrink it as a share. In a downturn, automatic stabilisers (falling tax revenue, rising welfare) push the budget into deficit by themselves. Very high debt raises interest costs and can crowd out private investment.' },
    realWage: { t: 'Real wages', s: T.issues, x: 'What pay can actually buy: wage growth minus inflation. If pay rises 3% and prices rise 5%, real wages fall by about 2%. In the long run they follow productivity. The start of your game is 100, so 104 means the average wage buys 4% more than when you took over.' },
    hdi: { t: 'Human Development Index', s: T.global, x: 'The United Nations measure of development, from 0 to 1. It combines life expectancy, years of schooling and income per person, so a rich country with poor health scores lower. Above 0.800 is very high. Australia was 0.961 in 2025, eighth in the world. In this game income mixes output per person with what wages can buy, so inflation that outruns pay pulls the HDI down. Health, schooling and infrastructure spending lift it over years.' },
    gini: { t: 'Inequality (Gini coefficient)', s: T.issues, x: 'A measure of how evenly income is shared, from 0 (everyone has the same) to 1 (one person has it all). It is read off the Lorenz curve. The UN also publishes an HDI adjusted for inequality: Australia drops from 0.961 to 0.880. Progressive taxes and welfare lower the Gini; unemployment, deregulation and new technology can raise it. Australia sits around 0.33.' },
    emissionsMt: { t: 'Emissions and sustainability', s: T.issues, x: 'Greenhouse gases in million tonnes a year. Pollution is a negative externality: the people causing it don\'t pay its full cost. A carbon price makes them pay (market-based); renewables subsidies and regulation are the other tools. The dashed line is the 2030 target, 43% below 2005.' },
    cab: { t: 'Current account and the balance of payments', s: T.place, x: 'The current account is the trade balance (exports minus imports) plus net primary income (interest and dividends paid to foreign owners, less what comes back in). A deficit has to be paid for by money flowing in on the capital and financial account, so the two always add to zero. Australia has run deficits for most of its history, because it imports capital to fund investment.' },
    usd: { t: 'The exchange rate', s: T.place, x: 'What one dollar buys in US dollars. Higher interest rates and higher export prices (terms of trade) push it up. A falling dollar makes exports cheaper overseas and imports dearer here, but the trade balance often gets worse before it gets better: the J-curve. The blue line is the terms of trade, export prices divided by import prices.' },

    // ---- levers ----
    taxRate: { t: 'Tax and the budget', s: T.policy, x: 'Raising taxes takes money out of the economy (contractionary fiscal policy) and closes the deficit. The tax mix matters too: taxes on income discourage work more than taxes on spending or land.' },
    govSpend: { t: 'Government spending', s: T.policy, x: 'Spending on services and infrastructure adds directly to demand, so it works fast in a recession (the multiplier). Spending on infrastructure and education also lifts supply in the long run.' },
    transfers: { t: 'Welfare payments', s: T.policy, x: 'JobSeeker, pensions and family payments. They redistribute income (lowering the Gini) and rise by themselves in a downturn, which makes them an automatic stabiliser.' },
    tariff: { t: 'Protection and tariffs', s: T.global, x: 'A tax on imports. It shields local industries but raises prices for everyone, invites retaliation and slows productivity. Australia cut its tariffs from the 1980s onwards and signed free trade agreements.' },

    // ---- reforms ----
    skills: { t: 'Labour market policies', s: T.policy, x: 'Training and job matching reduce structural unemployment, where people\'s skills don\'t match the vacancies. That lowers the NAIRU, the unemployment rate the economy can have without inflation speeding up.' },
    float: { t: 'Floating the dollar', s: T.place, x: 'Australia floated in December 1983. A floating currency absorbs shocks: when export prices fall, the dollar falls too and cushions the hit to jobs.' },
    cbi: { t: 'Central bank independence', s: T.policy, x: 'Inflation targeting began in Australia in 1993 and the Reserve Bank\'s independence was formalised in 1996. It makes promises about inflation believable.' },
    qe: { t: 'Unconventional monetary policy', s: T.policy, x: 'When the cash rate is near zero, the central bank can buy bonds (quantitative easing) to push down longer interest rates. The RBA did this from 2020.' },
    'defend-dollar': { t: 'Currency intervention', s: T.place, x: 'The central bank buys its own currency with foreign reserves to slow a sharp fall. It only works for a while if the reasons for the fall remain.' },
    gst: { t: 'Tax reform: the GST', s: T.policy, x: 'Australia brought in a 10% GST in July 2000, with income tax cuts. Prices rose once by about 2.5%, then inflation went back to normal.' },
    competition: { t: 'Microeconomic reform', s: T.policy, x: 'National Competition Policy (1995) opened electricity, gas, ports and telecommunications to competition. Microeconomic reform lifts productivity and the economy\'s speed limit. More supply also takes pressure off prices, but over years, not quarters.' },
    'labour-dereg': { t: 'Labour market reform', s: T.policy, x: 'Enterprise bargaining moved wage setting from central awards to individual workplaces from the 1990s. It can lower the natural rate of unemployment, but it can also widen inequality.' },
    'wages-accord': { t: 'The Prices and Incomes Accord', s: T.policy, x: 'From 1983, unions held back wage claims in return for Medicare, superannuation and tax cuts. It brought inflation down without as many lost jobs.' },
    'tariff-cut': { t: 'Trade liberalisation', s: T.global, x: 'Cutting tariffs moves resources into industries where the country has a comparative advantage. Cheaper imports raise living standards; some workers have to retrain.' },
    carbon: { t: 'Carbon pricing', s: T.policy, x: 'A market-based fix for a negative externality. Australia had a carbon price from 2012 to 2014.' },
    'dereg-finance': { t: 'Financial deregulation', s: T.place, x: 'From the Campbell Report (1981) to the float, banks were freed to set rates and compete. Credit grew fast, and so did the risk of a bust.' },
    sez: { t: 'Special economic zones', s: T.global, x: 'China opened Shenzhen and other zones from 1980 to foreign firms and markets. Growth followed, and so did inequality.' },
    firb: { t: 'Foreign investment', s: T.place, x: 'Foreign investment funds the current account deficit and builds mines, factories and homes. Rules on who can buy limit the pressure on house prices, at the cost of some capital.' },
    'sovereign-fund': { t: 'Managing a resources boom', s: T.place, x: 'Saving part of resource revenue (like Norway) smooths the exchange rate and stops a boom hollowing out other industries (Dutch disease).' }
  };
  window.HindsightNotes = { get: k => N[k] || null, all: N };
})();
