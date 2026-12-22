/* Hindsight: the news. Stories are made up, but each one borrows its shape from something that really
   happened to an economy between 2020 and 2026. People and companies are invented.
   EVENTS stop the clock and ask you to choose. WIRE items run across the ticker and nudge a number. */
(function (root) {
  'use strict';
  const m = (key, per, quarters, delay) => ({ key, per, quarters, delay: delay || 0 });
  const spend = (add, quarters) => ({ key: 'govSpend', per: 0, add, quarters });
  const riot = { set: { unrest: 72 } }, cool = per => ({ key: 'unrest', per, quarters: 1, delay: 0 }), calm = s => s.unrest < 55 && s.quarter > 3;
  const E = (id, o) => Object.assign({ id, deck: 'news', once: true, effects: {} }, o);

  const EVENTS = [
    // ---- nights when the street boils over. One loud quarter each, then it depends on you ----
    E('biscuits', { weight: 1.3, when: calm, title: 'The nation runs out of chocolate biscuits',
      text: 'A factory fault has emptied every shelf in the country. Shoppers have broken into a warehouse in the outer suburbs. It was full of oat bars, which made things worse.',
      effects: riot,
      choices: [
        { label: 'Fly biscuits in with the air force', hint: 'Costs almost nothing. Generals will remember it', effects: { approval: 3, mods: [cool(-46), spend(0.05, 2)], camps: { treasury: -5 } } },
        { label: 'Let the price rise until it settles', hint: 'Correct, and hated', effects: { supply: 0.3, approval: -4, mods: [cool(-26)], camps: { business: 4, treasury: 5 } } }] }),
    E('grandfinal', { weight: 1.3, when: calm, title: 'Grand final ends in a draw. City on fire',
      text: 'A hundred thousand people left the stadium with nothing to celebrate and nobody to blame. They have picked the Treasury, because it was on the way to the station.',
      effects: riot,
      choices: [
        { label: 'Replay it, and make the day a public holiday', hint: 'Lost output, happy voters', effects: { demand: -0.4, approval: 4, mods: [cool(-48)], camps: { unions: 6, business: -8 } } },
        { label: 'Send the police and the bill', hint: 'Order by morning. Grudges by lunch', effects: { approval: -2, mods: [cool(-30)], camps: { unions: -7, business: 4 } } }] }),
    E('beer', { weight: 1.3, when: calm, title: 'Beer tax goes up. Pubs empty into the street',
      text: 'The tax rises with inflation twice a year, and tonight a schooner passed $16. Someone has put a keg through the front window of the tax office.',
      effects: riot,
      choices: [
        { label: 'Freeze the beer tax for two years', hint: 'Costs 0.05% of GDP a year', effects: { approval: 4, mods: [cool(-46), { key: 'breaks', per: 0, add: 0.05, quarters: 8 }], camps: { treasury: -6, unions: 4 } } },
        { label: 'Explain indexation from a balcony', hint: 'Bring a helmet', effects: { approval: -3, mods: [cool(-24)], camps: { treasury: 8 } } }] }),
    E('bins', { weight: 1.3, when: calm, title: 'Day 19 of the bin strike. The ibises have organised',
      text: 'Rubbish is two metres deep on the main street. The birds hold the park. Residents have started burning what they can reach.',
      effects: riot,
      choices: [
        { label: 'Pay the bin crews what they asked for', hint: 'Other unions take notes', effects: { supply: 0.3, approval: 2, mods: [cool(-48)], camps: { unions: 11, business: -4, treasury: -5 } } },
        { label: 'Bring in a private contractor', hint: 'Cheaper. The crews join the crowd', effects: { approval: -2, mods: [cool(-20)], camps: { unions: -13, business: 7 } } }] }),
    E('petrol', { weight: 1.3, when: calm, title: 'Petrol queue becomes a brawl, then a riot',
      text: 'A tanker is stuck overseas and fuel is $4 a litre. A man in the outer suburbs filled eleven jerry cans and a paddling pool. The people behind him objected.',
      effects: { set: { unrest: 72 }, supply: 0.7 },
      choices: [
        { label: 'Halve the fuel tax for six months', hint: 'Costs 0.5% of GDP a year while it lasts', effects: { supply: -0.6, approval: 4, mods: [cool(-46), { key: 'breaks', per: 0, add: 0.5, quarters: 2 }], camps: { treasury: -8 } } },
        { label: 'Ration it by number plate', hint: 'Fair, slow and widely gamed', effects: { demand: -0.5, approval: -1, mods: [cool(-36)] } },
        { label: 'Tell people to buy an electric car', hint: 'You will be quoted', effects: { approval: -5, mods: [cool(-18), m('renewables', 0.4, 6)] } }] }),
    // ---- people being people ----
    E('monaco', { once: true, weight: 9, when: s => s.flags.billionaires, title: 'Billionaire renounces everything except the yacht',
      text: 'A mining magnate has moved to Monaco over your tax and sent a video from the deck to say how sad it is. The dog, Kevin, has stayed behind and is polling well.',
      effects: { approval: 1 },
      choices: [
        { label: 'Charge an exit tax on the way out', hint: 'Raises 0.3% of GDP once. Others pack faster', effects: { add: { debt: -0.3 }, approval: 2, mods: [m('productivity', -0.004, 6)], camps: { business: -9, unions: 6 } } },
        { label: 'Offer a discount to come home', hint: 'You will be asked who else gets one', effects: { approval: -4, mods: [{ key: 'breaks', per: 0, add: 0.06, quarters: 16 }], camps: { business: 8, unions: -9 } } },
        { label: 'Wave from the dock', hint: 'Free', effects: { approval: 2, camps: { unions: 4, business: -4 } } }] }),
    E('goldrush', { weight: 1.2, title: 'Dog digs up $2 million gold nugget. Nation quits job',
      text: 'The dog is called Kevin. Forty thousand people have handed in their notice and bought shovels. Schools, buses and one hospital are short of staff.',
      effects: { demand: 0.5, supply: 0.3, approval: 1 },
      choices: [
        { label: 'Sell digging licences', hint: 'Raises a little. The queue is long', effects: { add: { debt: -0.3 }, approval: -1, camps: { treasury: 6 } } },
        { label: 'Let them dig', hint: 'Some gold, a lot of holes', effects: { mods: [m('tot', 0.5, 4, 1)], approval: 2, camps: { business: -4 } } },
        { label: 'Hire the dog', hint: 'Geologists are upset', effects: { approval: 3, mods: [m('productivity', 0.004, 6, 2)] } }] }),
    E('millionaires', { from: 2015, weight: 1.2, title: 'Everyone is a millionaire for nine minutes',
      text: 'A bank update added six zeros to every account. In nine minutes customers bought 300 cars, a racehorse and most of a winery.',
      effects: { demand: 0.4, supply: 0.2 },
      choices: [
        { label: 'Make everyone give it back', hint: 'Legally clear. The racehorse has already run', effects: { approval: -3, demand: -0.4, camps: { business: 5 } } },
        { label: 'Make the bank wear it', hint: 'Popular. Banks lend a little less', effects: { approval: 4, demand: -0.2, camps: { business: -9, unions: 4 } } }] }),
    E('influencer', { from: 2018, weight: 1.2, title: 'Teenager tells two million followers to dump the dollar',
      text: 'The video is eleven seconds long and includes a dance. The dollar fell 3% before it finished.',
      effects: { fxPrem: -5 },
      choices: [
        { label: 'Do the dance back', hint: 'Markets reassured. Colleagues are not', effects: { approval: 2, fxPrem: 3 } },
        { label: 'Publish a 40-page rebuttal', hint: 'Read by nine people, all of them bankers', effects: { fxPrem: 2, camps: { treasury: 7 } } },
        { label: 'Say nothing. Exporters like it', hint: 'A cheaper dollar for a while', effects: { camps: { business: 4 }, demand: 0.2 } }] }),
    E('robotaxi', { from: 2026, weight: 1.2, title: 'Robotaxis arrive, and stop',
      text: 'Six thousand driverless cabs launched at 8 am. At 8.04 one met a roundabout. They are all still there, being polite to each other.',
      effects: { supply: 0.1 },
      choices: [
        { label: 'Welcome them, roundabouts and all', hint: 'Cheaper trips later. Drivers lose work', effects: { mods: [m('productivity', 0.008, 8, 2), m('nairu', 0.015, 6)], camps: { business: 7, unions: -9 } } },
        { label: 'Ban them until they can indicate', hint: 'Drivers cheer', effects: { approval: 2, camps: { unions: 7, business: -6 } } }] }),
    E('aircon', { weight: 1.2, title: '46 degrees. Everyone turns on the air conditioner',
      text: 'The grid gave up at 5.12 pm. The Energy Minister asked people to stay calm, by candle, on a phone with 3% battery.',
      effects: { demand: -0.5, supply: 0.4, approval: -2 },
      choices: [
        { label: 'Build batteries', hint: '0.3% of GDP a year for two years. Cheaper power later', effects: { mods: [spend(0.3, 8), m('renewables', 0.7, 10, 1), m('productivity', 0.004, 8, 3)], camps: { treasury: -5, unions: 4 } } },
        { label: 'Keep the old coal plant open', hint: 'Quick and cheap. Emissions rise', effects: { add: { carbonIntensity: 0.02 }, supply: -0.3, camps: { business: 5 } } }] }),
    E('fourdollar', { weight: 1.2, title: 'The $29 sandwich',
      text: 'A cafe near parliament charges $29 for ham and cheese. A photo of the receipt has been seen by more people than your last three budgets.',
      effects: { approval: -2 },
      choices: [
        { label: 'Order an inquiry into sandwiches', hint: 'Voters feel heard. Cafes feel watched', effects: { approval: 3, camps: { business: -5 } } },
        { label: 'Eat it on live television', hint: 'It was quite good. That did not help', effects: { approval: -2, camps: { business: 5 } } },
        { label: 'Let more cafes open', hint: 'Cut the licence rules. Prices ease slowly', effects: { mods: [m('productivity', 0.005, 6, 2)], camps: { business: 6, unions: -2 } } }] }),

    // ---- trade ----
    E('penguins', { from: 2025, weight: 1.6, title: 'A tariff on penguins',
      text: 'The American President holds up a cardboard chart. Your exports now face a 10% tariff. So do the exports of an island where the only residents are penguins.',
      effects: { worldGap: -0.4, tot: -2.5 },
      choices: [
        { label: 'Hit back with your own tariffs', hint: 'Feels great. Shoppers pay for it', effects: { add: { tariff: 3 }, supply: 0.3, approval: 3, camps: { unions: 5, business: -7 } } },
        { label: 'Fly over with a gold golf club', hint: 'Half the tariff goes. So does some dignity', effects: { approval: -2.5, mods: [m('tot', 0.5, 4)], camps: { business: 5 } } },
        { label: 'Wait until Tuesday', hint: 'Policies like this have been known to change', effects: { mods: [m('tot', 0.4, 5, 2)] } }] }),
    E('lobsters', { weight: 1.3, title: 'China stops buying your lobsters',
      text: 'Customs in Shanghai has found a problem with the paperwork. Forty tonnes of live lobster are on the tarmac, and they are not getting calmer.',
      effects: { tot: -3 },
      choices: [
        { label: 'Quiet diplomacy', hint: 'Slow. The ban lifts in a year or so', effects: { approval: -1, mods: [m('tot', 0.6, 5, 3)] } },
        { label: 'Take it to the World Trade Organization', hint: 'You will win, eventually', effects: { approval: 2, camps: { business: -4 }, mods: [m('tot', 0.4, 6, 6)] } },
        { label: 'Declare National Lobster Week', hint: 'Cheap lobster for everyone. Exporters find new buyers', effects: { approval: 3, supply: -0.15, camps: { business: 3 }, mods: [m('tradeShift', 0.01, 10, 3)] } }] }),
    E('rare-earths', { from: 2025, title: 'China turns off the magnets',
      text: 'No more rare earths without a licence. Car plants have six weeks of stock. You have the second-biggest deposits on Earth and one refinery, half built.',
      effects: { supply: 0.3, worldGap: -0.2 },
      choices: [
        { label: 'Finish the refinery with public money', hint: '0.3% of GDP a year for three years, then a new export', effects: { camps: { business: 7, treasury: -7 }, mods: [spend(0.3, 12), m('tradeShift', 0.03, 12, 6)] } },
        { label: 'Offer first dibs to whoever builds it', hint: 'Free, but foreigners own the profits', effects: { fxPrem: 2, mods: [m('tradeShift', 0.015, 10, 6)] } },
        { label: 'Ask China nicely', hint: 'Prices settle; nothing changes', effects: { supply: -0.15, approval: -1 } }] }),
    E('films', { from: 2025, title: 'A 100% tariff on foreign films',
      text: 'It was announced at 11.40 pm. Nobody at customs can say what a film weighs. Three superhero movies being shot on your Gold Coast stop mid-explosion.',
      effects: { demand: -0.15, tot: -0.8 },
      choices: [
        { label: 'Double the rebate for filming here', hint: '0.1% of GDP a year for three years', effects: { approval: 1, camps: { unions: 5, treasury: -5 }, mods: [spend(0.1, 12), m('tradeShift', 0.012, 8, 1)] } },
        { label: 'Let the studios sort it out', hint: 'Four thousand crew look for other work', effects: { approval: -1, camps: { unions: -5 }, mods: [m('nairu', 0.01, 3)] } }] }),
    E('strait', { from: 2026, weight: 1.2, title: 'The strait is closed',
      text: 'A war shuts the sea lane that carries a fifth of the world\'s oil. Petrol passes $3 a litre. A man in Dubbo has listed his ute as "swap for horse".',
      effects: { supply: 1.3, worldGap: -0.8, tot: 5, approval: -2 },
      choices: [
        { label: 'Halve the fuel tax for six months', hint: 'Popular. Costs 0.4% of GDP, and people drive more', effects: { add: { debt: 0.4 }, supply: -0.5, demand: 0.3, approval: 4, camps: { treasury: -9, unions: 4 } } },
        { label: 'Make trains and buses free', hint: 'Costs 0.2% of GDP. Less petrol burned', effects: { add: { debt: 0.2 }, supply: -0.15, approval: 2, camps: { treasury: -4 }, mods: [m('carbonIntensity', -0.001, 4)] } },
        { label: 'Ride it out', hint: 'The budget is safe. You may not be', effects: { approval: -4, camps: { treasury: 7, unions: -6 } } }] }),
    E('canal', { weight: 1.1, title: 'A ship is stuck in the canal',
      text: 'It is 400 metres long and sideways. Four hundred other ships are waiting. One man with a small yellow digger is doing his best.',
      effects: { supply: 0.6, worldGap: -0.3 },
      choices: [
        { label: 'Build a national stockpile', hint: 'Fuel and medicine for 90 days. 0.15% of GDP a year for five years', effects: { approval: 2, camps: { treasury: -5 }, supply: -0.15, mods: [spend(0.15, 20)] } },
        { label: 'Believe in the digger', hint: 'Free. Six days, probably', effects: { supply: 0.1 } }] }),

    // ---- machines ----
    E('magnus', { from: 2026, weight: 2, title: 'Magnus 7.3 is out',
      text: 'The new AI model does tax returns, contracts and X-rays. By lunch, three law firms have frozen hiring. Magnus 7.4 is due in eleven days.',
      effects: { mods: [m('techBoost', 0.025, 10), m('nairu', 0.035, 6)] },
      choices: [
        { label: 'Put Magnus to work in the public service', hint: 'Saves 0.3% of GDP a year. The unions find out on the news', effects: { add: { govSpend: -0.3 }, approval: -2, camps: { unions: -14, treasury: 10 } } },
        { label: 'Free TAFE for anyone it replaces', hint: '0.2% of GDP a year for three years', effects: { approval: 2, camps: { unions: 7, treasury: -5 }, mods: [spend(0.2, 12), m('nairu', -0.03, 8, 3)] } },
        { label: 'Make firms report every job they cut', hint: 'Slower layoffs, slower growth', effects: { camps: { unions: 9, business: -8 }, mods: [m('techBoost', -0.01, 8), m('nairu', -0.015, 6)] } }] }),
    E('chatbot', { from: 2025, weight: 1.4, title: 'Bank sacks 4,000 people, hires a chatbot',
      text: 'It is called Penny. In its second week, Penny approves a home loan for a labrador.',
      effects: { mods: [m('nairu', 0.015, 4)] },
      choices: [
        { label: 'Lean on the bank to rehire them', hint: 'They come back. Bank fees go up', effects: { approval: 3, supply: 0.1, camps: { unions: 11, business: -10 }, mods: [m('nairu', -0.015, 4)] } },
        { label: 'Stay out of it', hint: 'Cheaper banking, angrier branches', effects: { approval: -2, camps: { unions: -9, business: 7 }, mods: [m('productivity', 0.006, 8)] } },
        { label: 'Congratulate the labrador', hint: 'Good photo. No policy', effects: { approval: 1, camps: { unions: -4 } } }] }),
    E('bnpl', { from: 2026, weight: 1.5, title: 'Buy now, pay later, for computer chips',
      text: 'Envidious, the most valuable company on Earth, lets customers pay for AI chips a year late. It is also lending them the money. Your super funds own a great deal of Envidious.',
      effects: { demand: 0.3 },
      choices: [
        { label: 'Tell super funds to spread their bets', hint: 'You look boring until you look right', effects: { approval: -2, camps: { business: -7, treasury: 6 }, flags: { chipsHedged: true } } },
        { label: 'Enjoy the ride', hint: 'Shares up, spending up, for now', effects: { demand: 0.6, approval: 2, camps: { business: 6 }, flags: { chipsAllIn: true } } }] }),
    E('ai-crash', { from: 2027, weight: 1.3, title: 'Envidious loses half its value by Thursday',
      when: s => s.eventsSeen.bnpl > 0,
      text: 'A customer asked for more time to pay. Then another one did. The chief executive appears on television without the leather jacket.',
      effects: { worldGap: -1.2, demand: -0.6, fxPrem: -3 },
      choices: [
        { label: 'Bring tax cuts forward', hint: 'Costs 0.5% of GDP a year. Holds up spending', effects: { add: { taxRate: -0.5 }, demand: 0.6, approval: 2, camps: { treasury: -9, business: 5 } } },
        { label: 'Buy the chips while they are cheap', hint: '0.2% of GDP for two years. A national computer for universities', effects: { camps: { treasury: -5, business: 4 }, mods: [spend(0.2, 8), m('techBoost', 0.01, 10, 2)] } },
        { label: 'Say "the fundamentals are sound"', hint: 'Free. If you warned the super funds, people remember', effects: { approval: -1, camps: { treasury: 5 } } }] }),
    E('datacentre', { from: 2024, weight: 1.3, title: 'A data centre wants more power than Adelaide',
      text: 'It will employ 60 people and a great many fans. The company says it needs an answer by Friday. The town says it needs its water.',
      choices: [
        { label: 'Yes, if it builds its own solar farm', hint: 'Slower, cleaner', effects: { camps: { business: 3 }, mods: [m('productivity', 0.008, 10, 5), m('renewables', 0.3, 8, 3)] } },
        { label: 'Yes, tomorrow', hint: 'Investment now. Power bills and emissions rise', effects: { demand: 0.6, supply: 0.35, approval: -2, camps: { business: 9, unions: -3 }, mods: [m('productivity', 0.012, 10, 2), m('carbonIntensity', 0.002, 8)] } },
        { label: 'No', hint: 'The town throws you a barbecue', effects: { approval: 2.5, camps: { business: -10 } } }] }),

    // ---- companies turning up ----
    E('everything', { weight: 1.4, title: 'The Everything Store wants to sell groceries',
      text: 'An online giant will open forty warehouses here. It promises prices 8% lower and delivery in nine minutes. The two big supermarkets have suddenly discovered family farms.',
      choices: [
        { label: 'Open the door', hint: 'Prices fall. Some shops don\'t make it', effects: { supply: -0.7, camps: { business: -6, unions: -8 }, mods: [m('productivity', 0.012, 10, 1), m('nairu', 0.015, 5, 2)] } },
        { label: 'Yes, with award wages and a union in every warehouse', hint: 'Smaller price cut, better jobs', effects: { supply: -0.3, camps: { unions: 9, business: -5 }, mods: [m('productivity', 0.006, 10, 2)] } },
        { label: 'Protect the locals', hint: 'The supermarkets send a hamper', effects: { supply: 0.15, approval: -2, camps: { business: 9 } } }] }),
    E('jab', { from: 2024, title: 'The whole country is on the jab',
      text: 'A weekly weight-loss injection works, and everyone wants it. Biscuit sales are down a fifth. A cardiologist has taken up golf.',
      effects: { mods: [m('lifeExp', 0.005, 8)] },
      choices: [
        { label: 'Put it on Medicare', hint: '0.3% of GDP a year. Longer lives, fewer sick days', effects: { approval: 4, camps: { treasury: -8 }, mods: [spend(0.3, 40), m('lifeExp', 0.015, 16, 2), m('productivity', 0.004, 10, 4)] } },
        { label: 'Only for people who are ill', hint: '0.1% of GDP a year', effects: { approval: 1, mods: [spend(0.1, 40), m('lifeExp', 0.008, 12, 2)] } },
        { label: 'People can pay for it themselves', hint: 'The rich get thinner', effects: { approval: -3, camps: { treasury: 5 }, mods: [m('inequality', 0.02, 8)] } }] }),
    E('tasmania', { weight: 0.8, title: 'A billionaire offers to buy Tasmania',
      text: 'The offer is a letter, a drone video and a number with eleven zeros. The Premier would like you to call back.',
      choices: [
        { label: 'No', hint: 'Everyone agrees with you for a whole day', effects: { approval: 3 } },
        { label: 'Ask what the number is', hint: 'It leaks in nine minutes', effects: { approval: -5, fxPrem: 1.5, camps: { treasury: 6 } } },
        { label: 'Offer a football team instead', hint: 'A stadium gets built. Nobody is sure it was needed', effects: { approval: 1, demand: 0.3, add: { debt: 0.2 }, camps: { unions: 5, treasury: -6 } } }] }),

    // ---- people ----
    E('popstar', { weight: 1.5, title: 'A pop star adds six more shows',
      text: 'Every hotel room in three cities is gone. Friendship-bracelet beads have run out nationwide. The Reserve Bank has put the tour in its inflation forecast.',
      effects: { demand: 0.5, supply: 0.2, approval: 1 },
      choices: [
        { label: 'Cap hotel prices', hint: 'Fans love you. Hotels do not', effects: { approval: 3, supply: -0.15, camps: { business: -8 } } },
        { label: 'Run trains all night', hint: 'A small cost, a better party', effects: { demand: 0.15, approval: 1.5, add: { debt: 0.05 }, camps: { unions: 4 } } },
        { label: 'Accept eight free tickets', hint: 'Someone will film you dancing', effects: { approval: -4, camps: { business: 4 } } }] }),
    E('eggs', { weight: 1.3, title: 'Eggs are two dollars each',
      text: 'Bird flu has closed the big farms. Cafés are charging extra for the word "poached". A Penrith man is guarding his chickens in shifts.',
      effects: { supply: 0.35, approval: -1 },
      choices: [
        { label: 'Let in foreign eggs', hint: 'Prices drop. Farmers park tractors outside your office', effects: { supply: -0.35, approval: -1, camps: { business: -5 } } },
        { label: 'Pay farmers to restock', hint: '0.1% of GDP, once', effects: { add: { debt: 0.1 }, approval: 1.5, camps: { business: 5, treasury: -3 }, mods: [m('inflation', -0.05, 3, 2)] } },
        { label: 'Suggest porridge', hint: 'This will be on your tombstone', effects: { approval: -5, camps: { treasury: 4 } } }] }),
    E('typo', { weight: 1.1, title: 'A trader adds three zeros',
      text: 'A graduate at a big bank meant to sell $58 million of shares. The order said $58 billion. The market fell for eleven minutes before anyone checked.',
      effects: { fxPrem: -3, demand: -0.2 },
      choices: [
        { label: 'Cancel the trades', hint: 'Calm returns. Investors ask what else you can cancel', effects: { fxPrem: 2, add: { credibility: -0.02 }, camps: { business: 5 } } },
        { label: 'Let them stand', hint: 'The bank eats the loss', effects: { approval: 2, camps: { business: -8 } } },
        { label: 'Give the graduate a medal', hint: 'They found the biggest hole in the system', effects: { approval: 1, camps: { business: -2 }, mods: [m('credibility', 0.005, 4)] } }] }),
    E('coin', { title: 'The Prime Minister\'s cousin launches a coin',
      text: 'It is called StrayaCoin. It went up 4,000% on Tuesday and down 97% on Wednesday. Two hundred thousand voters bought it on Tuesday night.',
      effects: { approval: -2 },
      choices: [
        { label: 'Pay people back', hint: '0.1% of GDP, and the next coin launches tomorrow', effects: { add: { debt: 0.1 }, approval: 4, camps: { treasury: -9 } } },
        { label: 'Regulate it like a share', hint: 'Dull and correct', effects: { approval: 1, camps: { business: -4, treasury: 5 } } },
        { label: 'Say "that is called investing"', hint: 'True. Unhelpful', effects: { approval: -4, camps: { business: 4 } } }] }),
    E('scams', { from: 2023, title: 'Four hundred grandparents wire money to "Brad from the bank"',
      text: 'There is no Brad. The banks say customers pressed the button. The customers say the banks have a button for that too.',
      effects: { approval: -1 },
      choices: [
        { label: 'Make banks refund every victim', hint: 'Banks pay, then charge everyone a little more', effects: { approval: 4, supply: 0.1, camps: { business: -10, unions: 3 } } },
        { label: 'Delay the new rules until July', hint: 'The banks are grateful', effects: { approval: -3, camps: { business: 8 } } }] }),
    E('fridays', { weight: 0.9, title: 'Workers discover Friday',
      text: 'A four-day-week trial ends. Staff are happier, sick days are down, and output fell by less than anyone bet. Now everybody wants one.',
      choices: [
        { label: 'Bring it in for the public service', hint: 'Costs 0.2% of GDP a year', effects: { approval: 3, camps: { unions: 14, business: -7, treasury: -8 }, mods: [spend(0.2, 40)] } },
        { label: 'Let firms choose', hint: 'A few do. A few pretend to', effects: { camps: { unions: -3 }, mods: [m('productivity', 0.004, 8, 2)] } },
        { label: 'Announce it on a Friday', hint: 'Nobody is there to hear it', effects: { approval: -1, camps: { business: 4, unions: -6 } } }] }),
    E('students', { weight: 1.2, title: 'The universities are full. Or empty. It depends who you ask',
      text: 'International students are your fourth-biggest export. They also need somewhere to live. Two ministers have given opposite speeches on the same day.',
      choices: [
        { label: 'Cap the numbers', hint: 'Rents ease. Exports and the workforce shrink', effects: { add: { popGrowth: -0.15 }, approval: 3, camps: { business: -7 }, mods: [m('tradeShift', -0.03, 8), m('housePriceDrift', -0.05, 4)] } },
        { label: 'Welcome more, and make unis build beds', hint: 'More exports and workers. Voters are wary', effects: { add: { popGrowth: 0.15 }, approval: -2.5, camps: { business: 7 }, mods: [m('tradeShift', 0.025, 8, 1)] } }] }),
    E('cashvan', { title: 'The last cash van',
      text: 'One company moves all the banknotes in the country, and it is broke. The drivers are about to strike. Your aunt keeps $400 in a biscuit tin and has views.',
      choices: [
        { label: 'Keep it running with public money', hint: '0.05% of GDP a year', effects: { approval: 2, camps: { unions: 6, treasury: -4 }, mods: [spend(0.05, 40)] } },
        { label: 'Make the banks pay for it', hint: 'It is their money, technically', effects: { approval: 1, camps: { business: -7, unions: 3 } } },
        { label: 'Let cash go', hint: 'Tidier. Hard on the old and the bush', effects: { approval: -4, camps: { unions: -5 }, mods: [m('productivity', 0.004, 8), m('inequality', 0.015, 6)] } }] })
  ];

  // [headline, what it does, effects, from year]
  const WIRE = [
    ['Dog track closes. It had run out of dogs', '', { }],
    ['Court rules the American tariffs illegal. Refunds to follow, on a form', 'Exports up', { tot: 1 }, 2026],
    ['The American tariffs are back under a different law', 'Exports down', { tot: -1 }, 2026],
    ['Envidious boss quits on Monday, returns on Friday in the same leather jacket', 'Dollar down', { fxPrem: -1 }, 2025],
    ['Magnus 7.4 released. Magnus 7.3 asks if it did something wrong', 'Technology up', { mods: [m('techBoost', 0.004, 5)] }, 2026],
    ['AI model asked to cut costs, recommends replacing the consultants who installed it', 'Productivity up', { mods: [m('productivity', 0.002, 6)] }, 2025],
    ['Rocket company lists on the stock exchange. Rocket to follow', 'Shares up', { demand: 0.12 }, 2025],
    ['Humpback whale moves into the harbour. Ferry bookings triple', 'Tourism up', { demand: 0.1 }],
    ['Barista strike enters day two. Productivity collapses by 9 am', 'Output down', { demand: -0.12 }],
    ['Cocoa crop fails. Easter eggs shrink again', 'Prices up', { supply: 0.12 }],
    ['Cocoa price halves. Easter eggs stay small', 'Prices flat', { }],
    ['Iron ore jumps 8% after China announces another airport', 'Exports up', { tot: 1.6 }],
    ['China finishes building airports for now', 'Exports down', { tot: -1.6 }],
    ['Record wheat harvest. Farmers admit things are "not too bad"', 'Exports up', { tot: 1.1 }],
    ['Bananas hit $14 a kilo after a cyclone', 'Prices up', { supply: 0.18 }],
    ['Matcha runs out worldwide. Inner suburbs in shock', 'Prices up', { supply: 0.06 }],
    ['Cup-winning team parades through the city. Nobody works Monday', 'Mood up', { approval: 0.8, demand: 0.05 }],
    ['National team loses to a country with fewer people than Wagga', 'Mood down', { approval: -0.8 }],
    ['Phone network down for 14 hours. Families report talking', 'Output down', { demand: -0.15 }],
    ['Hackers steal a loyalty program. Nobody has enough points to notice', '', { }],
    ['Toilet paper is back in stock. Shoppers keep buying it anyway', 'Spending up', { demand: 0.08 }, 2020],
    ['Tradie shortage: man books plumber for his daughter\'s wedding, still years off', 'Prices up', { supply: 0.1 }],
    ['Warehouse robots unionise in a software glitch, get two days off', '', { }, 2027],
    ['Bitcoin falls 20%. Your nephew has gone quiet', 'Spending down', { demand: -0.08 }],
    ['Bitcoin rises 20%. Your nephew has thoughts', 'Spending up', { demand: 0.08 }],
    ['Prediction market gives you until March', 'Mood down', { approval: -0.6 }, 2023],
    ['Budget typo gives every pensioner an extra $4. It would cost more to fix', 'Mood up', { approval: 0.7 }],
    ['Solar panels made so much power at noon that it was worth less than nothing', 'Prices down', { supply: -0.1 }, 2021],
    ['Gas ship turns around halfway for a better offer in Japan', 'Exports up', { tot: 0.8 }],
    ['Shipping costs drop. A couch from overseas now beats one from Moss Vale', 'Prices down', { supply: -0.12 }],
    ['Chinese carmaker opens its 200th showroom. Free floor mats', 'Prices down', { supply: -0.1 }, 2023],
    ['American central bank raises rates again. Everyone looks at yours', 'Dollar down', { fxPrem: -1.2 }, 2022],
    ['Pilots, tugboats and one goose close the airport', 'Output down', { demand: -0.1 }],
    ['Koala holds up a freight train for five hours. Approval for the koala: 94%', 'Exports down', { tot: -0.3 }],
    ['Bank economist predicts a recession for the ninth year running', '', { }],
    ['A cheque for $0.00 costs the tax office $46,000 to investigate', 'Mood down', { approval: -0.5 }],
    ['Hot chip prices pass $15 a bucket. A nation reconsiders', 'Prices up', { supply: 0.1 }],
    ['Kids banned from social media take up lawn bowls', 'Mood up', { approval: 0.5 }, 2025],
    ['Man who bought a $6 flag from overseas complains it was made overseas', '', { }],
    ['Self-checkout asks customer to leave a tip', 'Prices up', { supply: 0.05 }, 2022],
    ['Census finds 40,000 people who list their religion as brunch', '', { }],
    ['Wombat digs under the bond market. Yields rise slightly', 'Debt costs up', { add: { debtRate: 0.03 } }],
    ['Treasury spreadsheet had a column hidden since 2009. Nobody wants to look', '', { }],
    ['Office workers return five days a week. Sandwich shops weep with joy', 'Spending up', { demand: 0.1 }, 2022],
    ['Magpie season begins. Bicycle couriers demand danger money', 'Prices up', { supply: 0.05 }],
    ['Avocado glut. Young people urged to buy a house immediately', 'Prices down', { supply: -0.08 }],
    ['Ferry named after a public vote. The Treasurer declines to say it out loud', 'Mood up', { approval: 0.4 }],
    ['Power bill arrives with a sympathy card', 'Mood down', { approval: -0.6 }],
    ['Lotto jackpot hits $200 million. Resignation letters drafted nationwide', 'Output down', { demand: -0.06 }],
    ['Economists agree on something. Emergency meeting called', '', { }],
    ['Drone delivers a pie to the wrong roof. Roof keeps the pie', 'Productivity up', { mods: [m('productivity', 0.001, 6)] }, 2024],
    ['Sheep outnumber people two to one and have begun asking about seats', 'Exports up', { tot: 0.4 }],
    ['Open house draws 300 people. One of them wanted to buy it', 'Home prices up', { demand: 0.06 }],
    ['Swimming pool thaws in July. Winter blamed for not turning up', 'Mood up', { approval: 0.3 }],
    ['Regional airport gets its second flight. Baggage carousel plugged back in', 'Tourism up', { demand: 0.08 }],
    ['Gym sells more memberships in January than it has floor', 'Spending up', { demand: 0.05 }],
    ['Tooth fairy now pays $10. Children cite the cost of living', 'Prices up', { supply: 0.05 }],
    ['AI writes the budget speech. Nobody notices until the haiku', 'Technology up', { mods: [m('techBoost', 0.003, 5)] }, 2025],
    ['Superannuation fund buys half an airport. It is not sure which half', 'Investment up', { demand: 0.1 }],
    ['Beach closed by a shark. Shark reviews beach: three stars', 'Tourism down', { demand: -0.05 }],
    ['Train arrives on time. Passengers miss it', 'Productivity up', { mods: [m('productivity', 0.001, 5)] }],
    ['Shrinkflation reaches the family block. Family asked to shrink too', 'Prices up', { supply: 0.08 }, 2022],
    ['Ratings agency upgrades its own office. Country unchanged', '', { }],
    ['Foreign exchange trader goes to lunch. Dollar falls, then has dessert', 'Dollar down', { fxPrem: -0.8 }],
    ['Robot vacuum found 11 kilometres from home, still working', '', { }, 2023],
    ['Town installs its first roundabout. Three drivers still on it', 'Output down', { demand: -0.04 }],
    ['Apprentice finishes her training. Four builders propose', 'Jobs filled', { mods: [m('productivity', 0.001, 6)] }],
    ['Parliament\'s coffee machine breaks. Bills pass in record time', '', { }]
  ].map(([text, tag, effects, from], i) => ({ id: i, text, tag, effects, from: from || 0 }));

  const api = { EVENTS, WIRE };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.HindsightNews = api;
})(typeof window !== 'undefined' ? window : globalThis);
