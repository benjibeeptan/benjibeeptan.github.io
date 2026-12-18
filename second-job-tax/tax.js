/* Set Aside: tax maths for 2026-27 (1 July 2026 to 30 June 2027), Australian residents.
 * Every figure below is copied from an official source, listed next to it.
 * Works in the browser (window.TAX) and in Node (module.exports) for the tests.
 */
(function (root) {
  "use strict";

  var Y = {
    year: "2026–27",
    start: "2026-07-01",
    end: "2027-06-30",

    // Resident tax rates 2026-27. Treasury Laws Amendment (Cost of Living Tax Cuts) Act 2025 cut 16% to 15% from 1 July 2026.
    brackets: [
      { from: 0, rate: 0 },
      { from: 18200, rate: 0.15 },
      { from: 45000, rate: 0.30 },
      { from: 135000, rate: 0.37 },
      { from: 190000, rate: 0.45 }
    ],

    // Low income tax offset: $700, less 5c per $1 from $37,500 to $45,000, then 1.5c per $1 to $66,667.
    lito: { max: 700, t1: 37500, t2: 45000, t3: 66667, r1: 0.05, r2: 0.015, mid: 325 },

    // Medicare levy 2%. Low-income threshold for singles $28,011 (raised from $27,222, 2026 Budget);
    // the same figure is built into the 2026-27 withholding formulas. Shade-in at 10c per $1 above it.
    medicare: { rate: 0.02, lower: 28011, shade: 0.10 },

    // $1,000 standard deduction for work-related expenses from 2026-27 (Treasury Laws Amendment (Tax Reform No. 1) Act 2026).
    // Only for labour income (wages), not business income. Lower of $1,000 or labour income.
    standardDeduction: 1000,

    // Compulsory HELP repayment starts above $69,528 in 2026-27 (ATO). Not modelled, only flagged.
    helpThreshold: 69528,

    // PAYG withholding, Schedule 1 (Taxation Administration (Withholding Schedules) Instrument 2026, from 1 July 2026).
    // y = a*x - b, x = weekly earnings with cents ignored plus 99 cents. Each row: [weekly earnings less than, a, b].
    scale1: [ // tax-free threshold NOT claimed
      [188, 0.1500, 0.1500],
      [371, 0.2084, 11.0185],
      [515, 0.1790, 0.1066],
      [932, 0.3227, 74.1674],
      [2246, 0.3200, 71.6508],
      [3303, 0.3900, 228.8816],
      [Infinity, 0.4700, 493.1893]
    ],
    scale2: [ // tax-free threshold claimed
      [362, 0, 0],
      [538, 0.1500, 54.3462],
      [673, 0.2500, 108.2135],
      [721, 0.1700, 54.3473],
      [865, 0.1790, 60.8377],
      [1282, 0.3227, 185.1935],
      [2596, 0.3200, 181.7319],
      [3653, 0.3900, 363.4627],
      [Infinity, 0.4700, 655.7704]
    ],
    noTfnRate: 0.47 // resident who hasn't given a TFN: 47% of each payment, cents ignored
  };

  function floor(v) { return Math.floor(v + 1e-9); }
  // ATO rounding: nearest dollar, 50 cents rounds up
  function roundDollar(v) { return Math.floor(v + 0.5 + 1e-9); }

  /* ---------- PAYG withholding per pay ---------- */
  function weeklyWithholding(weeklyEarnings, scale) {
    var x = floor(weeklyEarnings) + 0.99;
    var rows = scale === 2 ? Y.scale2 : Y.scale1;
    for (var i = 0; i < rows.length; i++) {
      if (x < rows[i][0]) {
        var y = rows[i][1] * x - rows[i][2];
        return y > 0 ? roundDollar(y) : 0;
      }
    }
    return 0;
  }

  // claim: "yes" (tax-free threshold claimed), "no", or "notfn"
  function withholdingPerPay(pay, cycle, claim) {
    if (!(pay > 0)) return 0;
    if (claim === "notfn") return floor(pay * Y.noTfnRate);
    var scale = claim === "yes" ? 2 : 1;
    if (cycle === "week") return weeklyWithholding(pay, scale);
    if (cycle === "fortnight") return weeklyWithholding(pay / 2, scale) * 2;
    // monthly: add a cent if it ends in 33 cents, x3 /13 to get the weekly figure, then x13 /3 back
    var cents = Math.round(pay * 100) % 100;
    var m = cents === 33 ? pay + 0.01 : pay;
    var w = weeklyWithholding(m * 3 / 13, scale);
    return roundDollar(w * 13 / 3);
  }

  var PERIODS_PER_WEEK = { week: 1, fortnight: 0.5, month: 12 / 52 };

  /* ---------- Yearly tax ---------- */
  function incomeTax(taxable) {
    var t = floor(Math.max(0, taxable)), tax = 0, b = Y.brackets;
    for (var i = 1; i < b.length; i++) {
      var top = i + 1 < b.length ? b[i + 1].from : Infinity;
      if (t > b[i].from) tax += (Math.min(t, top) - b[i].from) * b[i].rate;
    }
    return tax;
  }

  function lito(taxable) {
    var t = floor(taxable), L = Y.lito;
    if (t <= L.t1) return L.max;
    if (t <= L.t2) return L.max - (t - L.t1) * L.r1;
    if (t <= L.t3) return Math.max(0, L.mid - (t - L.t2) * L.r2);
    return 0;
  }

  function medicare(taxable) {
    var t = floor(taxable), M = Y.medicare;
    if (t <= M.lower) return 0;
    return Math.min((t - M.lower) * M.shade, t * M.rate);
  }

  // Tax for the year on a taxable income, after the offset, plus Medicare levy
  function taxPayable(taxable) {
    var gross = incomeTax(taxable);
    var off = Math.min(gross, lito(taxable)); // non-refundable
    var levy = medicare(taxable);
    return { incomeTax: gross, lito: off, medicare: levy, total: Math.max(0, gross - off) + levy };
  }

  /* ---------- A whole year ----------
   * jobs: [{ kind:"payg", name, pay, cycle:"week"|"fortnight"|"month", weeks, claim:"yes"|"no"|"notfn", taxPerPay? }
   *        { kind:"abn",  name, income (for the year), expenses }]
   * opts: { workExpenses } claimed work-related expenses (replaces the $1,000 standard deduction if bigger)
   */
  function year(jobs, opts) {
    opts = opts || {};
    var wages = 0, business = 0, withheld = 0, rows = [];
    jobs.forEach(function (j, i) {
      var r = { index: i, name: j.name || "", kind: j.kind };
      if (j.kind === "abn") {
        r.income = Math.max(0, +j.income || 0);
        r.expenses = Math.min(r.income, Math.max(0, +j.expenses || 0));
        r.net = r.income - r.expenses;
        r.withheld = 0;
        business += r.net;
      } else {
        var periods = Math.max(0, +j.weeks || 0) * PERIODS_PER_WEEK[j.cycle || "week"];
        r.periods = periods;
        r.income = (+j.pay || 0) * periods;
        r.tablePerPay = withholdingPerPay(+j.pay || 0, j.cycle || "week", j.claim);
        r.usedPayslip = j.taxPerPay != null && j.taxPerPay !== "" && isFinite(+j.taxPerPay) && +j.taxPerPay >= 0;
        r.perPay = r.usedPayslip ? +j.taxPerPay : r.tablePerPay;
        r.withheld = r.perPay * periods;
        r.claim = j.claim;
        r.cycle = j.cycle || "week";
        wages += r.income;
        withheld += r.withheld;
      }
      rows.push(r);
    });

    var std = Math.min(Y.standardDeduction, wages);
    var claimed = Math.max(0, +opts.workExpenses || 0);
    var deduction = Math.max(std, Math.min(claimed, wages));
    var usedStandard = deduction === std && std > 0 && claimed <= std;
    var taxable = Math.max(0, floor(wages + business - deduction));
    var t = taxPayable(taxable);

    return {
      rows: rows, wages: wages, business: business, deduction: deduction, usedStandard: usedStandard,
      taxable: taxable, incomeTax: t.incomeTax, lito: t.lito, medicare: t.medicare, tax: t.total,
      withheld: withheld, gap: t.total - withheld, // positive = you'll owe, negative = refund
      claimsTFT: rows.filter(function (r) { return r.kind === "payg" && r.claim === "yes"; }).length,
      overHelp: taxable > Y.helpThreshold
    };
  }

  // Weeks left in the financial year from a date (inclusive of the current week)
  function weeksLeft(today) {
    var end = new Date(Y.end + "T23:59:59");
    var start = new Date(Y.start + "T00:00:00");
    var d = today || new Date();
    if (d < start) return 52;
    var w = Math.ceil((end - d) / (7 * 864e5));
    return Math.max(0, w);
  }

  var api = {
    Y: Y, weeklyWithholding: weeklyWithholding, withholdingPerPay: withholdingPerPay,
    incomeTax: incomeTax, lito: lito, medicare: medicare, taxPayable: taxPayable,
    year: year, weeksLeft: weeksLeft, PERIODS_PER_WEEK: PERIODS_PER_WEEK, roundDollar: roundDollar
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.TAX = api;
})(this);
