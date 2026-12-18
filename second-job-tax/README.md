# Set Aside: second job tax check

A free 2026–27 tax check for Australians with more than one job, or a job plus ABN work.
Each employer takes out tax as if it's your only job, and ABN pay has none taken out, so people
with two jobs often get a tax bill in July. Set Aside shows whether you'll owe or get a refund,
how much to put aside each week, and what to ask your employer to change.

Live: https://benjibeeptan.github.io/second-job-tax/

## How it works
- `tax.js` holds every rate and the maths. Tax taken out of each pay uses the ATO's Schedule 1
  formulas from 1 July 2026 (Taxation Administration (Withholding Schedules) Instrument 2026),
  scale 1 and scale 2, weekly, fortnightly and monthly, with the ATO's rounding rules.
- Yearly tax uses the 2026–27 resident rates, the low income tax offset, the Medicare levy
  (low-income threshold $28,011) and the $1,000 standard deduction for work-related expenses.
- `app.js` is the page. Nothing is sent anywhere; inputs stay in the browser's local storage.

## Tests
```
node --test test/tax.test.js
```
The tests check the withholding formulas against the worked examples in the ATO instrument,
the tax brackets, offset and levy, and whole-year scenarios.

## Updating each July
Copy the new Schedule 1 coefficients, tax rates, offset and Medicare threshold into `tax.js`,
change `year`, `start` and `end`, and update the tests and the sources list on the page.

Not tax advice, and not connected to the ATO. Found a mistake? Open an issue.
