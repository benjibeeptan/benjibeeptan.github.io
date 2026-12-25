// The small "Try it" forms. They use the same rate table and tax maths as the full tools.
(function () {
  "use strict";
  function $(id) { return document.getElementById(id); }
  function picked(form, name) { return form.querySelector("input[name=" + name + "]:checked").value; }
  function start(form, update) { if (!form) return; form.addEventListener("change", update); form.hidden = false; update(); }

  // Paid Right: /paid-right/rates.js
  var R = window.RATES, table = R && R.awards && R.awards.retail && R.awards.retail.levels.L1.rates, pay = $("demo");
  if (table) start(pay, function () {
    var v = table[picked(pay, "age")][+picked(pay, "when")];
    if (typeof v === "number") $("rate").textContent = "$" + v.toFixed(2);
  });

  // Set Aside: /second-job-tax/tax.js
  var T = window.TAX, tax = $("sa-demo");
  if (T) start(tax, function () {
    var gap = Math.round(T.year([
      { kind: "payg", pay: 500, cycle: "week", weeks: 52, claim: "yes" },
      { kind: "payg", pay: +picked(tax, "sa-b"), cycle: "week", weeks: 52, claim: picked(tax, "sa-c") }
    ]).gap);
    $("sa-out").textContent = "$" + Math.abs(gap).toLocaleString("en-AU");
    $("sa-word").textContent = gap >= 0 ? "to pay in July" : "back after you lodge";
  });

  // Superset: before and after the fix, numbers from the test in the pull request
  var ss = $("ss-demo");
  start(ss, function () {
    var fixed = picked(ss, "ss") === "new";
    $("ss-out").textContent = fixed ? "3 July" : "March 7";
    $("ss-word").textContent = fixed ? "right" : "wrong, and no warning";
    $("ss-rev").textContent = fixed ? "37,200" : "7,800";
    $("ss-bar").style.width = fixed ? "100%" : "21%";
  });
})();
