const test = require("node:test");
const assert = require("node:assert");
const T = require("../tax.js");

test("weekly withholding matches the ATO instrument's worked examples (scale 2)", () => {
  assert.strictEqual(T.withholdingPerPay(1400, "week", "yes"), 267); // Example 1
  assert.strictEqual(T.withholdingPerPay(1600, "week", "yes"), 331);
  assert.strictEqual(T.withholdingPerPay(1700, "week", "yes"), 363); // Example 2, period 9
});

test("scale 2 is nil below $362 a week, and starts at $362", () => {
  assert.strictEqual(T.withholdingPerPay(361, "week", "yes"), 0);
  assert.strictEqual(T.withholdingPerPay(361.99, "week", "yes"), 0);
  // 362.99*0.15 - 54.3462 = 0.1023 -> $0
  assert.strictEqual(T.withholdingPerPay(362, "week", "yes"), 0);
  // 400.99*0.15-54.3462 = 5.80 -> $6
  assert.strictEqual(T.withholdingPerPay(400, "week", "yes"), 6);
});

test("scale 1 (no tax-free threshold) takes tax from the first dollar", () => {
  // 100.99*0.15-0.15 = 15.0 -> $15
  assert.strictEqual(T.withholdingPerPay(100, "week", "no"), 15);
  // 300.99*0.2084-11.0185 = 51.71 -> $52
  assert.strictEqual(T.withholdingPerPay(300, "week", "no"), 52);
  // 1000.99*0.32-71.6508 = 248.67 -> $249
  assert.strictEqual(T.withholdingPerPay(1000, "week", "no"), 249);
});

test("fortnightly is the weekly amount on half the pay, times two", () => {
  assert.strictEqual(T.withholdingPerPay(2800, "fortnight", "yes"), 267 * 2);
  assert.strictEqual(T.withholdingPerPay(601, "fortnight", "no"), 2 * T.weeklyWithholding(300.5, 1));
});

test("monthly uses x3/13 then x13/3", () => {
  // 6066.67 *3/13 = 1400.0 -> weekly 267 -> *13/3 = 1157
  assert.strictEqual(T.withholdingPerPay(6066.67, "month", "yes"), 1157);
});

test("no TFN: 47% with cents ignored", () => {
  assert.strictEqual(T.withholdingPerPay(500, "week", "notfn"), 235);
});

test("income tax brackets 2026-27", () => {
  assert.strictEqual(T.incomeTax(18200), 0);
  assert.strictEqual(T.incomeTax(45000), 4020);
  assert.strictEqual(T.incomeTax(135000), 31020);
  assert.strictEqual(T.incomeTax(190000), 51370);
  assert.strictEqual(Math.round(T.incomeTax(200000)), 55870);
});

test("LITO and Medicare levy", () => {
  assert.strictEqual(T.lito(30000), 700);
  assert.strictEqual(T.lito(45000), 325);
  assert.strictEqual(T.lito(66667), 0);
  assert.ok(Math.abs(T.lito(50000) - 250) < 1e-9);
  assert.strictEqual(T.medicare(28011), 0);
  assert.ok(Math.abs(T.medicare(30000) - 198.9) < 1e-9);
  assert.ok(Math.abs(T.medicare(40000) - 800) < 1e-9);
  // continuous at the top of the shade-in
  assert.ok(Math.abs(T.medicare(35013) - Math.min(700.2, 700.26)) < 0.1);
});

test("effective tax-free threshold with LITO is $22,866", () => {
  assert.strictEqual(T.taxPayable(22866).total, 0);
  assert.ok(T.taxPayable(22900).total > 0);
});

test("one job claiming the threshold: never a bill, at most a small refund (the offset is given at tax time)", () => {
  for (const wk of [300, 400, 600, 800, 1000, 1400, 2000, 3000]) {
    const r = T.year([{ kind: "payg", pay: wk, cycle: "week", weeks: 52, claim: "yes" }], { workExpenses: 0 });
    assert.ok(r.gap <= 0 || r.gap < 150, `${wk}/wk gap ${r.gap}`);
    assert.ok(r.gap > -1100, `${wk}/wk refund ${r.gap}`);
  }
});

test("above the offset range, a full year of withholding is close to the yearly tax", () => {
  for (const wk of [1400, 2000, 3000]) {
    const withheld = T.withholdingPerPay(wk, "week", "yes") * 52;
    const tax = T.taxPayable(wk * 52 - 1000 * 0).total;
    assert.ok(Math.abs(withheld - tax) < Math.max(120, tax * 0.03), `${wk}/wk: withheld ${withheld}, tax ${tax}`);
  }
});

test("two jobs both claiming the threshold leads to a bill", () => {
  const r = T.year([
    { kind: "payg", pay: 500, cycle: "week", weeks: 52, claim: "yes" },
    { kind: "payg", pay: 500, cycle: "week", weeks: 52, claim: "yes" }
  ]);
  assert.strictEqual(r.wages, 52000);
  assert.strictEqual(r.taxable, 51000);
  assert.strictEqual(r.claimsTFT, 2);
  assert.ok(r.gap > 3000, "gap " + r.gap);
  const fixed = T.year([
    { kind: "payg", pay: 500, cycle: "week", weeks: 52, claim: "yes" },
    { kind: "payg", pay: 500, cycle: "week", weeks: 52, claim: "no" }
  ]);
  assert.ok(fixed.gap < r.gap / 3, "fixed gap " + fixed.gap + " vs " + r.gap);
});

test("ABN income has nothing withheld and no standard deduction", () => {
  const r = T.year([{ kind: "abn", income: 10000, expenses: 500 }]);
  assert.strictEqual(r.deduction, 0);
  assert.strictEqual(r.taxable, 9500);
  assert.strictEqual(r.tax, 0);
  assert.strictEqual(r.gap, 0);
});

test("bar job + tutoring ABN (example)", () => {
  const r = T.year([
    { kind: "payg", pay: 420, cycle: "week", weeks: 48, claim: "yes" },
    { kind: "abn", income: 9000, expenses: 300 }
  ]);
  // wages 20160, deduction 1000, business 8700 -> taxable 27860
  assert.strictEqual(r.taxable, 27860);
  // tax 0.15*(27860-18200)=1449 - LITO 700 = 749, medicare 0
  assert.ok(Math.abs(r.tax - 749) < 1e-6);
  assert.strictEqual(r.withheld, T.withholdingPerPay(420, "week", "yes") * 48);
});

test("payslip tax overrides the table", () => {
  const r = T.year([{ kind: "payg", pay: 500, cycle: "week", weeks: 10, claim: "yes", taxPerPay: 40 }]);
  assert.strictEqual(r.withheld, 400);
  assert.strictEqual(r.rows[0].usedPayslip, true);
});

test("claimed expenses replace the standard deduction only when larger", () => {
  const job = [{ kind: "payg", pay: 1000, cycle: "week", weeks: 52, claim: "yes" }];
  assert.strictEqual(T.year(job, { workExpenses: 400 }).deduction, 1000);
  assert.strictEqual(T.year(job, { workExpenses: 1800 }).deduction, 1800);
  assert.strictEqual(T.year([{ kind: "payg", pay: 100, cycle: "week", weeks: 5, claim: "yes" }]).deduction, 500);
});

test("weeks left in the year", () => {
  assert.strictEqual(T.weeksLeft(new Date("2026-12-18T12:00:00")), 28);
  assert.strictEqual(T.weeksLeft(new Date("2027-07-02T12:00:00")), 0);
});
