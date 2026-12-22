/* Hindsight: how China looks and sounds on screen. Words, papers, advisers, charts, study notes and the tutorial.
   ui.js asks HindsightLands[land] for these and falls back to the Australian ones. */
(function () {
  'use strict';
  const pct = (x, d = 1) => x.toFixed(d) + '%';
  const yuan = v => '¥' + (1 / v).toFixed(2);

  // Shared text is written for Australia. These swap the words that would be wrong in Beijing, longest first.
  const WORDS = [
    [/Department of the Treasury/g, 'State Council · Finance and the economy'], [/Bills for parliament/g, 'Bills for the Politburo'], [/\bparliament\b/g, 'the Politburo'], [/the the Politburo/g, 'the Politburo'],
    [/Harriet Vance, Permanent Secretary/g, 'Qian Shouzhang, State Planning Commission'],
    [/the Reserve Bank\b/g, "the People's Bank"], [/The Reserve Bank\b/g, "The People's Bank"], [/Reserve Bank/g, "People's Bank"], [/Deputy Treasurer/g, 'Deputy'], [/Treasurers\b/g, 'Vice-Premiers'], [/Treasurer\b/g, 'Vice-Premier'],
    [/at Treasury\b/g, 'at the State Council'], [/the Treasury\b/g, 'the planners'], [/The Treasury\b/g, 'The planners'], [/\bTreasury\b/g, 'Planners'],
    [/The Daily Ledger/g, "The People's Ledger · 人民账本"], [/price one dollar/g, 'price five fen'], [/Prime Minister/g, 'Premier'],
    [/Voters can't/g, "Politics can't"], [/\bvoters\b/g, 'people'], [/\bVoters\b/g, 'People'], [/\b([Cc])ash rate\b/g, (m, c) => (c === 'C' ? 'I' : 'i') + 'nterest rate'],
    [/elections? won/g, m => m.startsWith('elections') ? 'congresses won' : 'congress won'], [/governments? outlasted/g, m => m.startsWith('governments') ? 'congresses survived' : 'congress survived'], [/You outlasted (\d+) governments?/g, 'You survived $1 hostile congress'],
    [/\bunions\b/g, 'workers'], [/\bMarkets have\b/g, 'The Academy has'], [/^Approved$/g, '批准']
  ];
  const tr = t => { let s = t; for (const [a, b] of WORDS) s = s.replace(a, b); return s; };

  const advisers = (s, last, yearAgo) => {
    const jobless = Math.round(last.unemployment / 100 * s.population * 0.11 * 10) / 10;      // city workforce, as the official figures count it
    const plan = last.deficit > 3 ? `We are ${pct(last.deficit)} of GDP short. ${s.flags.bonds ? 'Savers will lend it, for now.' : 'The mint has asked how many shifts you would like.'}`
      : last.inflationYoY > 7 ? 'Prices are out of the cage. In my day a price knew its place.'
      : s.controls < 0.4 ? 'You have freed the prices. I still have the old list, in case you want it back.'
      : last.gap > 2.5 ? 'Everything is being built at once and there is one lot of cement. Slow down.'
      : last.queues > 35 ? 'Queues are a sign of confidence. People believe there will be something at the front.' : 'The figures meet the plan. I wrote the figures. I also wrote the plan.';
    const work = last.queues > 38 ? `The wait for pork is ${Math.round(last.queues)} minutes. Some of us bring a stool.`
      : s.realWageGrowth < 0 ? 'Prices rise on Monday and wages rise next year. You can do the sum.'
      : last.unemployment > 6 ? `${jobless} million people in the cities have no work, and that is only the ones who filled in the form.`
      : last.inequality > 38 ? 'My cousin in Shenzhen has a car. My cousin in Gansu has a photograph of it.'
      : !s.flags.farms ? 'Eight hundred million of us work the land, and we do not get to keep what we grow.' : 'There is meat on Sundays now. My mother still hides it from the neighbours.';
    const prov = s.cash > 9 ? `Loans at ${pct(last.cash, 1)}? My steel mill is half a steel mill.`
      : !s.flags.zones ? 'Give us one small town by the sea and leave us alone for ten years. You will see.'
      : last.rfx > 62 ? 'Our shirts cost too much overseas. The shirts are fine. It is the yuan.'
      : s.controls > 0.7 ? 'I have 400 workers and no say in what a nail costs.'
      : s.flags.tax ? 'You take the tax and send back advice.' : last.growth4 > 9 ? 'We built a hotel in ninety days. We are looking for guests.' : 'We are ready to grow. We only need land, loans, power and for you not to visit.';
    return [['Yao Jihua, the planners', plan], ['Lao Dong, workers and farmers', work], ['Fa Cai, the provinces', prov]];
  };

  const tour = (g, first, brief) => [
    [null, `${first}, come in, mind the bucket. The roof leaks, but only on people who sit there. I am Qian Shouzhang. I have kept the nation's accounts for thirty years, on this abacus. Everyone calls me Old Qian. They have done since I was twenty.`],
    [null, 'Here is where we stand. ' + brief],
    ['window', 'I trust that window more than any report, because I write the reports. Grey coats and a long queue mean the plan is working. If you see red lanterns, noodle stalls and people smiling for no reason, something else is working.'],
    ['charts', 'The prices in our shops are not prices. They are opinions, and ours are from 1965. When a price is too low, people pay with their feet instead: that is the Queues sheet. Behind it hides all the inflation we have not admitted to. Free the prices and it comes out. Free them all at once and it comes out all at once.'],
    ['dials', 'These levers are yours. The bank does what you tell it, though until it becomes a real bank it mostly nods. Spend more than you collect and we print the rest, unless you have set up bonds. I have seen what comes after that. I had a sack of money once. I kept the sack.'],
    ['reformcol', 'Now the interesting part. Every big idea in the country is in this pile, and one leads to the next. Farms first, if you ask me: hungry people make poor engineers. Try the strange ones somewhere small. We call it crossing the river by feeling the stones.'],
    ['ledger', 'At the top is human development: how long people live, how long they stay in school and what they can buy. Below it, the shaded band is the target. Click a number and I will show you what moves it. The red dashes are what really happened. Do not ask me how I know.'],
    ['papers', 'Three groups want your ear. The planners want order. The workers and farmers want dinner. The provinces want you to look the other way. Please one and you will hear from the other two. If anyone turns furious, expect a visit.'],
    ['tagElection', 'Every five years the Party holds a Congress. Keep the people and the planners fairly content and it will clap for you. Lose it and the cautious ones take the front row. You stay, because somebody has to do the sums.'],
    ['tagCapital', 'The Academy marks your year each December. A D or an F earns a warning, a B or better wipes one off, and the fourth sends you to run a tractor plant in the far northwest. My last boss writes to me from there. He says the tractors are good listeners.'],
    ['btnNext', 'When you are ready, stamp it. One stamp, three months. The country is poor and patient, and it will not stay either for long. My tea is getting cold. Begin.']
  ];

  // Old Qian, 32 x 32: grey hair, black-rimmed glasses, a grey Zhongshan suit with two pens, an enamel mug and an abacus
  function portrait(P) {
    P('#a98f63', 0, 0, 32, 32); P('#9a8157', 0, 21, 32, 11); P('#7c6544', 0, 20, 32, 1);
    P('#8c2f24', 23, 2, 8, 11); P('#b23a2a', 24, 3, 6, 9); P('#e9cf8a', 26, 5, 2, 1); P('#e9cf8a', 25, 7, 4, 1); P('#e9cf8a', 26, 9, 2, 1);          // a certificate on the wall
    P('#4d545c', 5, 24, 20, 8); P('#5f6770', 6, 23, 18, 9); P('#6f7882', 7, 23, 5, 1); P('#454b53', 15, 24, 1, 8); P('#454b53', 5, 28, 1, 4); P('#454b53', 24, 28, 1, 4);
    P('#6f7882', 11, 22, 4, 2); P('#6f7882', 16, 22, 4, 2); P('#454b53', 15, 22, 1, 2);                                                              // turned-down collar
    P('#454b53', 8, 27, 5, 1); P('#454b53', 17, 27, 5, 1); P('#d9d4c4', 9, 26, 1, 2); P('#2f5fa0', 11, 26, 1, 2); P('#d8d2c0', 15, 25, 1, 1); P('#d8d2c0', 15, 29, 1, 1);
    P('#cf9f72', 13, 19, 5, 4); P('#e3b88a', 10, 8, 11, 12); P('#cf9f72', 19, 9, 2, 10); P('#cf9f72', 11, 18, 9, 2); P('#e3b88a', 9, 12, 1, 3); P('#cf9f72', 21, 12, 1, 3); P('#edc9a0', 11, 9, 4, 2);
    P('#c9c6bd', 10, 5, 11, 3); P('#c9c6bd', 9, 7, 2, 5); P('#aeaba2', 20, 7, 2, 5); P('#dedbd2', 12, 4, 6, 1); P('#dedbd2', 12, 5, 4, 1); P('#aeaba2', 13, 7, 7, 1);
    P('#231f1c', 10, 12, 5, 1); P('#231f1c', 16, 12, 5, 1); P('#231f1c', 10, 13, 1, 2); P('#231f1c', 14, 13, 1, 2); P('#231f1c', 16, 13, 1, 2); P('#231f1c', 20, 13, 1, 2); P('#231f1c', 11, 15, 3, 1); P('#231f1c', 17, 15, 3, 1); P('#231f1c', 15, 13, 1, 1);
    P('#f0e2cc', 11, 13, 3, 2); P('#f0e2cc', 17, 13, 3, 2); P('#2a211b', 12, 13, 1, 2); P('#2a211b', 18, 13, 1, 2); P('#aeaba2', 11, 11, 3, 1); P('#aeaba2', 17, 10, 3, 1);        // one eyebrow up
    P('#cf9f72', 15, 15, 1, 2); P('#9c5f48', 13, 18, 4, 1); P('#9c5f48', 17, 17, 1, 1);
    P('#f1eee4', 24, 23, 6, 7); P('#d2cdbd', 28, 23, 2, 7); P('#2f5fa0', 24, 22, 6, 1); P('#f1eee4', 30, 25, 1, 3); P('#b23a2a', 26, 25, 2, 2);                                      // mug
    P('#5a3620', 0, 26, 6, 6); P('#8a5a34', 0, 26, 6, 1); P('#8a5a34', 0, 28, 6, 1); [[1, 27], [3, 27], [2, 29], [4, 29], [1, 30], [4, 30]].forEach(([x, y]) => P('#231f1c', x, y));  // abacus
    P('#ffffff', 26, 19, 1, 2); P('#efe6d2', 27, 17, 1, 2);
  }

  const T = ['Topic 1: The global economy (case study of an economy other than Australia)', 'Australia and the global economy (economic development)'];
  const note = (t, x) => ({ t, x, s: T });
  const NOTES = {
    hdi: note('Economic development in China', "Growth is a rise in what a country makes. Development is a rise in how well people live. The UN's index puts China at 0.499 in 1990 and 0.588 in 2000, so it was still a developing economy after twenty years of rapid growth. Income rose fastest, health slowest."),
    growth4: note("China's economic growth", 'China grew by about 9.7% a year from 1979 to 2001. Early on it came from farms and village industry, later from investment, exports and people moving to cities. It came in bursts: 15% in 1984, 4% in 1989 and 1990, 14% in 1992.'),
    supply: note('Productive capacity', "In 1979 Deng Xiaoping set the goal of making the economy four times bigger by 2000, which takes about 7% a year. That can't be done by spending more. It needs better incentives, new machines, skills and labour moving to where it is used best."),
    inflationYoY: note('Inflation in a planned economy', 'When the state fixes prices, extra demand shows up as shortages and forced saving instead of higher prices. Freeing prices lets that suppressed inflation out. China had two big bursts: about 19% in 1988 and 24% in 1994.'),
    queues: note('Price ceilings and shortages', 'A price held below equilibrium means people want more than is made. The gap has to be closed some other way: ration coupons, connections or time in a queue. Moving towards market prices is a gain in allocative efficiency, and it hurts whoever had been getting the cheap goods.'),
    unemployment: note('Unemployment in China', 'Officially about 2 to 5%, counting only registered people in the cities. It leaves out farmers without enough work and, later, millions laid off by state firms who were still on the books. Treat it with care in an essay.'),
    realWage: note('Living standards', 'Pay after inflation. Farm incomes jumped first, when families could sell their own crops. City wages rose more slowly and lost ground when prices surged in 1988 and 1994.'),
    usd: note('The yuan', 'The official rate was 1.68 yuan a dollar in 1978, far dearer than the yuan was worth, which held exports back. It was cut in steps to 8.62 when the rates were unified in 1994, then held near 8.28 for a decade. It is a fixed exchange rate, protected by controls on moving money overseas.'),
    cab: note("China's trade with the world", 'Trade was about 10% of GDP in 1978 and about 40% by 2001. Foreign firms brought parts, had them assembled by low-cost workers and sold the result abroad. This is globalisation: trade, investment and technology moving together.'),
    debt: note("China's public debt", 'The state owed almost nothing in 1978. When factories began to keep their profits, government income fell from about a third of GDP to about a tenth by the mid-1990s, and it began to borrow.'),
    poverty: note('Poverty reduction', "The share of people living on less than US$1.90 a day fell from 88% in 1981 to 66% in 1990 and about a third by the early 2000s, on World Bank figures. No country has moved so many people so fast. Farm reform did much of the early work."),
    gini: note('Income inequality in China', "Under the plan incomes were low and fairly equal, with a Gini of about 0.30. By 2001 it was over 0.40. Three gaps explain most of it: coast and interior, city and village, educated and not. The Kuznets curve suggests inequality rises first in development, then falls."),
    cash: note('Monetary policy under a plan', "Loans were handed out by quota and state firms knew they would be bailed out, so interest rates barely changed what they did. After the People's Bank became a real central bank in 1984, rates and credit limits began to matter."),
    taxRate: note('Government revenue', "Before reform the state's income was mostly the profits of its own factories. The 1994 reform replaced that with a value-added tax shared between Beijing and the provinces."),
    govSpend: note('Public investment', 'Roads, rail, power and housing. It lifts demand at once and supply later. China invested over 35% of GDP for much of this period.'),
    transfers: note('Subsidies', 'Cheap grain and cooking oil for city people. The state bought high and sold low, so every rise in the price paid to farmers cost the budget more.'),
    tariff: note('Trade protection', 'The average tariff was above 50% in the early 1980s and about 15% by the time China joined the World Trade Organization in December 2001.'),
    'cn-farms': note('The household responsibility system', 'From 1979 land was contracted to families, who kept what they grew above a quota. One well-known study credits the change with about half of the growth in farm output from 1978 to 1984. It is a clear example of incentives lifting productivity.'),
    'cn-grain': note('Agricultural price policy', "The state raised grain prices by 20% in 1979. Higher prices moved income to the countryside, where most of the poor lived. Shop prices didn't rise with them, so the subsidy bill did."),
    'cn-tve': note('Township and village enterprises', 'Factories owned by local governments that grew from 28 million workers in 1978 to 135 million in 1996. They soaked up workers no longer needed on farms.'),
    'cn-hukou': note('Structural change and migration', 'The hukou ties services to the place where you are registered. As it loosened, rural workers moved to jobs where they could make several times as much. That is labour moving to its most productive use.'),
    'cn-zones': note('Special economic zones', 'Shenzhen, Zhuhai, Shantou and Xiamen opened in 1980 with lower taxes and lighter rules for foreign investors. Shenzhen went from a small border town to a city of millions.'),
    'cn-coast': note('Foreign direct investment', 'Fourteen ports opened in 1984. Transnational firms brought capital, technology and customers. The benefits gathered on the coast, which widened regional inequality.'),
    'cn-tariffs': note('Trade liberalisation', 'Lower protection exposes local firms to competition and gives exporters cheaper parts. Some workers lose their jobs before new ones appear: structural unemployment.'),
    'cn-devalue': note('Devaluation', 'A government with a fixed rate can lower it. Exports get cheaper overseas and imports dearer at home, so it helps the trade balance and adds to inflation.'),
    'cn-wto': note('The World Trade Organization', 'China joined on 11 December 2001 after fifteen years of talks. It cut tariffs and opened services in return for reliable access to world markets.'),
    'cn-dual': note('Dual-track pricing', 'From 1984 goods had a plan price up to the quota and a market price above it. Output rose without a sudden shock, and the gap between the two prices was an open door for corruption.'),
    'cn-step': note('Gradual reform', 'China freed prices a few at a time. By 1992 markets set most of them. Economists compare this with the "shock therapy" used in Russia.'),
    'cn-bang': note('Shock therapy', 'In August 1988 the leadership announced it would free most prices within five years. People emptied the shops and withdrew 38.9 billion yuan of savings, and the plan was dropped in weeks. Expectations can cause inflation before any price changes.'),
    'cn-profits': note('State enterprise reform', 'From 1979 factories could keep part of their profit. Managers had a reason to cut waste. The state lost its main source of income.'),
    'cn-private': note('Private enterprise', 'Household businesses were allowed from about 1980 and private firms with more than seven workers from 1988. The private sector went on to create most new city jobs.'),
    'cn-layoffs': note('Closing state-owned enterprises', 'The 1997 policy was "grasp the large, let go of the small". More than 25 million workers were laid off. Research credits state-sector reform with about a fifth of productivity growth from 1998 to 2007.'),
    'cn-shares': note('Financial markets', 'Shanghai and Shenzhen opened stock exchanges in 1990. They let firms raise money from savers, and gave savers something riskier than a bank account.'),
    'cn-tax': note('Tax reform', 'In 1994 a single value-added tax replaced a tangle of deals with each province. The central government\'s share of revenue rose from 22% to 56% in a year.'),
    'cn-bonds': note('Financing a deficit', 'China sold its first treasury bonds of the reform era in 1981. Borrowing from savers takes money out of circulation. Printing it adds to demand and prices.'),
    'cn-bank': note('Creating a central bank', "In 1984 the People's Bank handed its everyday lending to separate banks and became a central bank. Monetary policy needs that split."),
    'cn-school': note('Investment in human capital', 'The 1986 law set nine years of schooling for every child. Education lifts productivity, incomes and the HDI, with a long lag.'),
    'cn-clinics': note('Rural health care', 'The commune system paid for cooperative clinics that covered about 90% of villagers. Coverage fell below 10% in the 1980s. Growth did not improve health by itself.'),
    'cn-roads': note('Infrastructure', 'Power cuts and slow freight held factories back through the 1980s. Public investment raises productive capacity for every firm that uses it.'),
    'cn-homes': note('Housing reform', 'Work units stopped giving out flats in 1998 and tenants could buy theirs at low prices. It created a housing market, a building boom and a new source of inequality.'),
    'cn-safety': note('Social safety nets', 'City minimum incomes began in Shanghai in 1993. A safety net makes structural change easier to bear, because people who lose out are caught.'),
    'cn-cities': note('Environmental costs of growth', 'Pollution is a negative externality. The World Bank put the cost of air and water pollution in China at several per cent of GDP in the 1990s, most of it through illness.')
  };

  const LAND = {
    tr, advisers, tour, portrait, tourKey: 'hindsight-tour-china', notes: NOTES,
    money: v => '¥' + Math.round(v).toLocaleString('en-AU'), dollar: '¥', unit: 10,
    // why a bill will or won't pass, said out loud beside the bills
    backing: (g, have, blocked) => {
      const p = Math.round(g.camps.treasury), a = Math.round(g.approval), low = p < a;
      const fix = !blocked ? '' : low ? (g.deficit > 3 ? `The planners are blocking you. Shrink your ${g.deficit.toFixed(1)}% deficit to win them back.` : 'The planners are blocking you. Side with them on something.') : 'The public is against you. Shorten the queues and lift pay.';
      return [`Backing ${have}%:`, `half your approval (${a}%), half the planners (${p}%).`, fix];
    },
    camps: { unions: 'Workers', business: 'Provinces', treasury: 'Planners' },
    vote: g => g.nextElection + ' Congress', election: ['Party Congress', g => `Q3 ${g.nextElection}`],
    names: ['Li Run', 'Yu Suan', 'Huo Bi', 'Gu Piao', 'Fu Zhai', 'Qian Duoduo', 'Cai Wuli', 'Jin Rong', 'Wen Jian', 'Shi Chang'],      // profit, budget, currency, shares, in debt, lots of money, broke, finance, steady, market
    hair: [0, 0, 1, 5],      // first suggestions only; the player can pick any
    suit: 'Zhongshan suit',
    shelf: [[8000, 'thermos', 'A thermos with peonies on it'], [17000, 'watch', 'A Shanghai wristwatch'], [30000, 'radio', 'A transistor radio'], [48000, 'sewing', 'A sewing machine'], [72000, 'tv', 'A colour television'], [100000, 'brick', 'A mobile phone the size of a brick']],
    trophy(id, P) {
      if (id === 'thermos') { P('#b23a2a', 5, 5, 8, 14); P('#d9604c', 5, 5, 3, 14); P('#8e2c20', 11, 5, 2, 14); P('#d9d4c4', 6, 2, 6, 3); P('#a8a49a', 10, 2, 2, 3); P('#f3c3c9', 7, 10, 4, 4); P('#e07a9a', 8, 11, 2, 2); P('#5c7a40', 6, 13, 2, 1); P('#d9d4c4', 5, 18, 8, 1); P('#231f1c', 13, 8, 2, 1); P('#231f1c', 14, 8, 1, 6); P('#231f1c', 13, 13, 2, 1); }
      if (id === 'watch') { P('#5a3620', 7, 1, 4, 18); P('#8a5a34', 7, 1, 2, 18); P('#c9c6bd', 4, 6, 10, 9); P('#dedbd2', 5, 5, 8, 11); P('#f3f0e8', 6, 7, 6, 7); P('#231f1c', 9, 8, 1, 3); P('#231f1c', 9, 10, 2, 1); P('#b23a2a', 14, 10, 1, 1); }
      if (id === 'radio') { P('#2f4f6a', 1, 8, 16, 11); P('#3d6a8a', 2, 9, 14, 9); P('#d9d4c4', 3, 10, 7, 7); P('#8f8a80', 3, 12, 7, 1); P('#8f8a80', 3, 14, 7, 1); P('#ebe2c8', 11, 10, 4, 2); P('#b23a2a', 13, 10, 1, 2); P('#231f1c', 12, 14, 3, 3); P('#a8a49a', 14, 1, 1, 8); }
      if (id === 'sewing') { P('#5a3620', 0, 16, 18, 4); P('#8a5a34', 0, 16, 18, 1); P('#1d1a1c', 2, 5, 12, 3); P('#1d1a1c', 11, 5, 4, 11); P('#1d1a1c', 2, 8, 3, 4); P('#1d1a1c', 1, 14, 15, 2); P('#c9a04a', 6, 6, 4, 1); P('#c9a04a', 12, 9, 1, 4); P('#c9c6bd', 3, 12, 1, 3); P('#c9c6bd', 15, 7, 2, 5); }
      if (id === 'tv') { P('#5a3620', 0, 5, 18, 13); P('#8a5a34', 1, 6, 16, 11); P('#231f1c', 2, 7, 11, 9); P('#3d6a8a', 3, 8, 9, 7); P('#d9a63a', 3, 12, 9, 3); P('#b23a2a', 6, 9, 3, 4); P('#ebe2c8', 14, 8, 2, 2); P('#ebe2c8', 14, 11, 2, 1); P('#a8a49a', 5, 0, 1, 5); P('#a8a49a', 11, 1, 1, 4); P('#231f1c', 2, 18, 2, 2); P('#231f1c', 14, 18, 2, 2); }
      if (id === 'brick') { P('#2b2a2e', 5, 5, 8, 15); P('#4a484f', 5, 5, 3, 15); P('#2b2a2e', 6, 0, 2, 5); P('#7c9a50', 6, 7, 6, 2); [[6, 11], [8, 11], [10, 11], [6, 13], [8, 13], [10, 13], [6, 15], [8, 15], [10, 15]].forEach(([x, y]) => P('#d9d4c4', x, y)); P('#231f1c', 7, 18, 4, 1); }
    },
    mastheads: ["The People's Ledger", 'Loudspeaker, 6 a.m.', 'The Evening Abacus'],
    flat: 'Prices have stopped moving. The economics desk has gone fishing, and caught nothing either.',
    press: {
      hdi: ['A villager asked what the reforms have done for him. We are still looking into it.', 'Grandparents complain that children are taller, healthier and able to correct their spelling.'],
      jobs: ['The jobs office has opened a second window. There was a queue for the opening.', 'Factories are so short of hands that one has started training the manager.'],
      prices: ['A shopper paid for eggs on Monday and was asked for more on the way out.', 'The price of cabbage has not moved all year. It has been sent a certificate.'],
      growth: ['Output met the plan after the plan was moved closer.', 'The economy is growing faster than our presses can print the number.'],
      wages: ['Workers got a raise. The dumplings got a bigger one.', 'Pay is up. The bicycle shop has had to order bells.'],
      external: ['We owe foreigners a great deal of money, and they have learned to pronounce it.', 'The world is buying what we make. It has begun to ask what else we have.'],
      budget: ['The state spends like a wedding and earns like a funeral.', 'The books balance. An auditor was seen to hum.']
    },
    aims: {
      growth4: { bare: false, aim: () => 'at least 7%', base: null, words: { high: 'overheating', low: 'too slow' }, tip: 'Real GDP over the past year. Making the economy four times bigger by 2000 takes about 7% a year' },
      supply: { tip: 'Everything the economy could make with everyone in work, compared with the day you started. The dashed line is demand. The goal is four times bigger by 2000' },
      usd: { title: 'The yuan', fmt: v => yuan(v), aim: t => `${yuan(t.hi)} to ${yuan(t.lo)}`, words: { high: 'overvalued', low: 'too cheap' }, tip: 'Yuan per US dollar, set by you. When the line falls, the yuan is worth less. It becomes overvalued when prices here rise faster than abroad' },
      unemployment: { tip: 'Registered in the cities, as the official figures count it. The NAIRU is as low as it can go without prices taking off' }
    },
    howTo: {
      hdi: 'Longer lives, more schooling and higher real incomes. Schools and clinics are slow. Start early.',
      supply: 'It grows when people have a reason to work better, and when workers and machines move to where they are most useful. Nearly every bill here is about one of those.',
      growth4: 'Spending gives a quick lift that turns into inflation. Farms, private firms, ports and schools raise the speed the country can keep up.',
      inflationYoY: 'It rises when demand outruns supply, when prices are freed and when the state prints money to cover a deficit. Bonds and a real central bank help you hold it.',
      queues: 'Goods are short and the price is not allowed to say so. Grow more, then let prices move. The longer you wait, the more inflation is stored up behind the counter.',
      unemployment: 'Village factories and private firms create most new jobs. Closing state factories destroys them first and helps later.',
      realWage: 'Pay has to rise faster than prices. It follows what workers can make, so better farms and factories come first.',
      usd: 'You set the official rate. If prices rise faster here than abroad, exports get dear and the yuan needs to fall. Do it a step at a time.',
      cab: 'Exports pay for the machines you import. A yuan priced right and open ports bring in foreign money. Overspending sends it out.',
      debt: 'It falls when the budget is near balance and the economy grows fast. Without a new tax system, the state\'s income keeps shrinking.',
      poverty: 'Growth does most of it, and farm growth does the most. It falls more slowly when the gap between rich and poor widens.',
      gini: 'Better farm prices, schools, clinics and a safety net narrow the gap. Opening only the coast widens it.'
    },
    dialHelp: {
      cash: s => s.flags.bank ? 'You set this. Banks and factories now feel it.' : 'You set this. State factories hardly notice yet.',
      transfers: () => 'Cheap grain, pensions and relief. Cuts cost approval.', govSpend: () => 'Factories, dams, the army and offices. Cutting it costs approval.'
    },
    hdiParts: (g, row) => [
      ['Health', (g.lifeExp - 55) / 22, `${g.lifeExp.toFixed(1)} years`], ['Schooling', (g.meanSchool - 2) / 7, `${g.meanSchool.toFixed(1)} years`],
      ['Income', Math.log(g.gni / 450) / Math.log(12), `$${(Math.round(g.gni / 10) * 10).toLocaleString('en-AU')} a head`], ['Fairness', Math.max(0, 1 - (row.inequality - 22) / 26), `Gini ${(row.inequality / 100).toFixed(3)}`]],
    world: (g, row, s0, arrow) => [['In poverty', `${Math.round(row.poverty / 100 * g.population).toLocaleString('en-AU')} million`, arrow(-row.poverty, -s0.poverty, 0.1)]],
    summary: (g, h) => h.queues < 1.5 ? ' Nobody queues at the shops any more.' : ` The wait at the shops is about ${Math.round(h.queues)} minutes.`,
    chips(r) {
      const x = { 'cn-farms': [['Queues much shorter', true], ['Village clinics close', false]], 'cn-grain': [['Queues shorter', true]], 'cn-tve': [['Queues shorter', true], ['State income slips', false]], 'cn-private': [['Queues shorter', true]],
        'cn-dual': [['Prices jump once', false], ['Queues shorter', true]], 'cn-step': [['Prices up a bit', false], ['Queues shorter', true]], 'cn-bang': [['Prices leap', false], ['Queues vanish', true], ['Panic likely', false]],
        'cn-devalue': [['Exports up', true], ['Import prices up', false]], 'cn-profits': [['State income shrinks', false]], 'cn-tax': [['State income recovers', true]], 'cn-bonds': [['No more printing', true]], 'cn-bank': [['Interest rates bite', true]],
        'cn-school': [['HDI up', true]], 'cn-clinics': [['HDI up', true]], 'cn-cities': [['Longer lives', true]], 'cn-layoffs': [['Millions laid off first', false]], 'cn-wto': [['Exports up', true]], 'cn-coast': [['Exports up', true]] }[r.id];
      return x || [];
    },
    budget: { 'cn-grain': ['Budget −1.2% a year', false], 'cn-safety': ['Budget −0.7% a year', false], 'cn-roads': ['Budget −2% for five years', false] },
    history: [['Average growth', 'gdpGrowth', 'growth4', 'mean'], ['Peak inflation', 'inflationYoY', 'inflation', 'max'], ['Average unemployment', 'unemployment', 'unemployment', 'mean']],
    startWord: 'Vice-Premier'
  };
  window.HindsightLands = Object.assign(window.HindsightLands || {}, { china: LAND });
})();
