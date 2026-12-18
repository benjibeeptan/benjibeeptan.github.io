/* Set Aside: page behaviour. The maths lives in tax.js. */
(function () {
  "use strict";
  var T = window.TAX;
  var KEY = "setaside.v1";
  var MAX_JOBS = 6;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");

  var $ = function (s, el) { return (el || document).querySelector(s); };
  var jobsEl = $("#jobs"), tpl = $("#job-tpl"), form = $("#form");
  var uid = 0;

  /* ---------- state ---------- */
  function blankJob(i) {
    return { id: ++uid, name: "", kind: "payg", pay: "", cycle: "week", weeks: "", claim: i === 0 ? "yes" : "unsure", taxPerPay: "", abnWeek: "", abnWeeks: "", expenses: "" };
  }
  var state = load() || { jobs: [blankJob(0)], wexp: "" };

  function load() {
    try {
      var s = JSON.parse(localStorage.getItem(KEY));
      if (!s || !Array.isArray(s.jobs) || !s.jobs.length) return null;
      s.jobs = s.jobs.slice(0, MAX_JOBS).map(function (j, i) { var b = blankJob(i); Object.keys(b).forEach(function (k) { if (k !== "id" && j[k] != null) b[k] = String(j[k]); }); return b; });
      s.wexp = s.wexp || "";
      return s;
    } catch (e) { return null; }
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify({ jobs: state.jobs.map(function (j) { var c = {}; for (var k in j) if (k !== "id") c[k] = j[k]; return c; }), wexp: state.wexp })); } catch (e) {}
  }

  /* ---------- helpers ---------- */
  function num(v) {
    if (v == null) return NaN;
    var s = String(v).replace(/[$,\s]/g, "");
    if (s === "") return NaN;
    return /^\d*\.?\d*$/.test(s) ? parseFloat(s) : NaN;
  }
  function money(v, cents) {
    var n = Math.abs(v);
    var s = cents ? n.toFixed(2) : String(Math.round(n));
    var parts = s.split(".");
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    return "$" + parts.join(".");
  }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function jobLabel(j, i) { return j.name && j.name.trim() ? j.name.trim() : "Job " + (i + 1); }
  var CYCLE_WORD = { week: "week", fortnight: "fortnight", month: "month" };

  /* ---------- render job cards ---------- */
  function renderJobs() {
    jobsEl.innerHTML = "";
    state.jobs.forEach(function (j, i) {
      var node = tpl.content.firstElementChild.cloneNode(true);
      node.dataset.id = j.id;
      $(".job-no", node).textContent = i + 1;
      var name = $(".job-name", node);
      name.placeholder = i === 0 ? "Name this job, e.g. Bar job" : (i === 1 ? "Name this job, e.g. Tutoring" : "Name this job");
      // unique ids for labels and radio groups
      node.querySelectorAll("[data-k]").forEach(function (el) {
        var k = el.dataset.k;
        if (el.type === "radio") {
          el.name = k + "-" + j.id;
          el.checked = j[k] === el.value;
        } else {
          el.id = k + "-" + j.id;
          el.value = j[k];
        }
      });
      node.querySelectorAll("[data-for]").forEach(function (l) { l.htmlFor = l.dataset.for + "-" + j.id; });
      $("[data-act=remove]", node).hidden = state.jobs.length < 2;
      $("[data-act=remove]", node).setAttribute("aria-label", "Remove " + jobLabel(j, i));
      jobsEl.appendChild(node);
      syncCard(node, j);
    });
    $("#add").hidden = state.jobs.length >= MAX_JOBS;
  }

  function syncCard(node, j) {
    node.querySelector("[data-show=payg]").hidden = j.kind !== "payg";
    node.querySelector("[data-show=abn]").hidden = j.kind !== "abn";
    var left = T.weeksLeft();
    var wh = node.querySelector("[data-hint=weeks]");
    wh.innerHTML = "Empty means the whole year (52)." + (left > 0 && left < 52 ? " Started recently? From now to 30 June 2027 is <b>" + left + " weeks</b>." : "");
    var ch = node.querySelector("[data-hint=claim]");
    var msg = {
      yes: "",
      no: "",
      unsure: "We'll assume yes, because most people tick it. You can check in myGov or ask payroll: it's question 8 on the tax file number declaration.",
      notfn: "Without your tax file number, an employer has to take out 47% of each pay. You'll get the extra back after you lodge, but give them your TFN now."
    }[j.claim] || "";
    ch.textContent = msg; ch.hidden = !msg;
    ["pay", "weeks", "taxPerPay", "abnWeek", "abnWeeks", "expenses"].forEach(function (k) {
      var el = node.querySelector("[data-k=" + k + "]");
      if (!el) return;
      var bad = el.value.trim() !== "" && (isNaN(num(el.value)) || ((k === "weeks" || k === "abnWeeks") && num(el.value) > 53));
      el.setAttribute("aria-invalid", bad ? "true" : "false");
    });
  }

  /* ---------- turn state into jobs for the maths ---------- */
  function toJobs(jobs) {
    var out = [];
    jobs.forEach(function (j, i) {
      if (j.kind === "abn") {
        var wk = num(j.abnWeek), n = num(j.abnWeeks);
        if (!(wk > 0)) return;
        if (isNaN(n)) n = 52;
        n = Math.min(53, Math.max(0, n));
        out.push({ kind: "abn", name: jobLabel(j, i), src: i, income: wk * n, expenses: num(j.expenses) || 0 });
      } else {
        var pay = num(j.pay), weeks = num(j.weeks);
        if (!(pay > 0)) return;
        if (isNaN(weeks)) weeks = 52;
        weeks = Math.min(53, Math.max(0, weeks));
        var tpp = num(j.taxPerPay);
        out.push({ kind: "payg", name: jobLabel(j, i), src: i, pay: pay, cycle: j.cycle, weeks: weeks,
          claim: j.claim === "unsure" ? "yes" : j.claim, taxPerPay: isNaN(tpp) ? "" : tpp });
      }
    });
    return out;
  }

  /* ---------- result ---------- */
  var resultEl = $("#result"), verdictEl = $("#verdict"), vsub = $("#vsub"), detail = $("#detail");
  var shownGap = null, liveTimer = null;

  function animateTo(el, from, to, fmt) {
    if (reduce.matches || from === null || from === to || !window.requestAnimationFrame) { el.textContent = fmt(to); return; }
    var t0 = performance.now(), d = 380;
    (function step(t) {
      var p = Math.min(1, (t - t0) / d), e = 1 - Math.pow(1 - p, 3);
      el.textContent = fmt(from + (to - from) * e);
      if (p < 1) requestAnimationFrame(step);
    })(t0);
  }

  function update() {
    save();
    var jobs = toJobs(state.jobs);
    var opts = { workExpenses: num(state.wexp) || 0 };
    var peek = $("#peek");
    if (!jobs.length) {
      resultEl.className = "result";
      verdictEl.textContent = "Add a job to see your result";
      vsub.textContent = "Put in what a job usually pays, and your result shows here as you type.";
      detail.hidden = true; shownGap = null;
      peek.className = "peek"; $("#peek-t").textContent = "Your result";
      return;
    }
    var r = T.year(jobs, opts);
    var gap = Math.round(r.gap);
    var mode = gap >= 50 ? "owe" : gap <= -50 ? "back" : "even";
    resultEl.className = "result " + mode;

    var prev = shownGap;
    if (mode === "owe") {
      verdictEl.innerHTML = "You'll owe about <span class=\"amt\"></span>";
    } else if (mode === "back") {
      verdictEl.innerHTML = "You'll get about <span class=\"amt\"></span> back";
    } else {
      verdictEl.innerHTML = "You're about even";
    }
    var amt = $(".amt", verdictEl);
    if (amt) animateTo(amt, prev === null ? null : Math.abs(prev), Math.abs(gap), function (v) { return money(v); });
    shownGap = gap;
    clearTimeout(liveTimer);
    liveTimer = setTimeout(function () {
      $("#live").textContent = (mode === "owe" ? "You'll owe about " + money(gap) : mode === "back" ? "You'll get about " + money(gap) + " back" : "You're about even") + " at tax time.";
    }, 900);

    var incomeTotal = r.wages + r.business;
    vsub.textContent = mode === "owe"
      ? "Your jobs will take out " + money(r.withheld) + ", but the tax on " + money(incomeTotal) + " is " + money(r.tax) + "."
      : mode === "back"
        ? "Your jobs will take out " + money(r.withheld) + " and your tax for the year is " + money(r.tax) + ". You get the difference after you lodge."
        : "Your jobs will take out " + money(r.withheld) + " and your tax for the year is " + money(r.tax) + ".";

    // bars
    var max = Math.max(r.tax, r.withheld, 1);
    var pct = function (v) { return (Math.max(0, v) / max * 100).toFixed(2) + "%"; };
    $("#b-tax").textContent = money(r.tax);
    $("#b-paid").textContent = money(r.withheld);
    $("#f-tax").style.width = pct(r.tax);
    var fPaid = $("#f-paid"), fGap = $("#f-gap");
    if (r.withheld >= r.tax) {
      fPaid.style.width = pct(r.tax);
      fGap.className = "fill extra"; fGap.style.left = pct(r.tax); fGap.style.width = pct(r.withheld - r.tax);
    } else {
      fPaid.style.width = pct(r.withheld);
      fGap.className = "fill gap"; fGap.style.left = pct(r.withheld); fGap.style.width = pct(r.tax - r.withheld);
    }
    if (r.withheld === 0) fGap.style.borderRadius = "99px"; else fGap.style.borderRadius = "";

    // weekly set-aside
    var left = T.weeksLeft();
    var abn = r.rows.filter(function (x) { return x.kind === "abn" && x.net > 0; });
    var abnCents = 0;
    if (r.business > 0) {
      var without = T.taxPayable(Math.max(0, r.taxable - r.business)).total;
      abnCents = Math.ceil((r.tax - without) / r.business * 100);
    }
    var saveEl = $("#save");
    if (mode === "owe") {
      var html = "";
      if (left > 0) {
        html = "<p class=\"small\">Put aside each week until 30 June</p><p class=\"big\">" + money(Math.ceil(gap / left)) + " a week</p><p class=\"small\">That covers it in the " + left + " weeks left in the financial year." + (abn.length && abnCents > 0 ? " Or keep " + abnCents + "¢ of every dollar from " + esc(abn.length === 1 ? abn[0].name : "your ABN work") + "." : "") + "</p>";
      } else {
        html = "<p class=\"small\">Keep this aside for your tax bill</p><p class=\"big\">" + money(gap) + "</p>";
      }
      saveEl.innerHTML = html; saveEl.hidden = false;
    } else { saveEl.hidden = true; }

    renderFixes(r, jobs, opts, gap, left, abnCents);
    renderTable(r);
    detail.hidden = false;

    // mobile peek
    peek.className = "peek " + mode + (peek.classList.contains("on") ? " on" : "");
    $("#peek-t").innerHTML = mode === "owe" ? "You'll owe about <span class=\"amt\">" + money(gap) + "</span>"
      : mode === "back" ? "About <span class=\"amt\">" + money(gap) + "</span> back" : "About even";
  }

  /* ---------- fixes ---------- */
  function scenarioGap(jobs, opts, change) {
    return Math.round(T.year(jobs.map(function (j, i) { var c = Object.assign({}, j); change(c, i); return c; }), opts).gap);
  }
  function deltaText(before, after) {
    var f = function (g) { return g >= 50 ? "owe " + money(g) : g <= -50 ? money(g) + " back" : "about even"; };
    return "Changes your result from " + f(before) + " to " + f(after) + ".";
  }

  function renderFixes(r, jobs, opts, gap, left, abnCents) {
    var list = [], total = r.wages + r.business;
    var payg = r.rows.filter(function (x) { return x.kind === "payg"; });
    var claimers = payg.filter(function (x) { return x.claim === "yes"; });
    var biggest = payg.slice().sort(function (a, b) { return b.income - a.income; })[0];
    var afterTft = gap;

    // 1. threshold claimed at more than one job
    if (claimers.length >= 2) {
      if (total > 18200) {
        var keep = claimers.slice().sort(function (a, b) { return b.income - a.income; })[0];
        var others = claimers.filter(function (x) { return x !== keep; });
        afterTft = scenarioGap(jobs, opts, function (c, i) { if (c.kind === "payg" && c.claim === "yes" && i !== keep.index && c.taxPerPay === "") c.claim = "no"; });
        // payslip overrides can't be re-worked, so only count jobs using the tables
        var names = others.map(function (x) { return esc(x.name); }).join(" and ");
        list.push({
          title: "Claim the tax-free threshold at " + esc(keep.name) + " only",
          body: "You've said " + claimers.length + " jobs apply it, so each one takes out too little. Give " + names + " a new withholding declaration saying you don't claim it there.",
          delta: afterTft !== gap ? deltaText(gap, afterTft) : "",
          copy: { label: "Copy a message for " + (others.length === 1 ? others[0].name : "your other employers"), text: msgStopTft(others.length === 1 ? others[0].name : "") }
        });
      } else {
        list.push({ title: "Claiming the threshold at every job is fine for you", body: "Your total income looks like " + money(total) + ", under $18,200, so the ATO lets you claim it at each job. If you start earning more, change it." });
      }
    }

    // 2. nobody claims it and you're due money back
    if (payg.length && claimers.length === 0 && gap <= -50 && biggest) {
      var after = scenarioGap(jobs, opts, function (c, i) { if (i === biggest.index && c.claim === "no" && c.taxPerPay === "") c.claim = "yes"; });
      if (biggest.claim === "no" && after !== gap) {
        list.push({ title: "You could claim the tax-free threshold at " + esc(biggest.name), body: "You're not claiming it anywhere, so you're paying more each week than you need to. You'd get the money in your pay instead of waiting for a refund.", delta: deltaText(gap, after) });
      }
    }

    // 3. no TFN
    payg.filter(function (x) { return x.claim === "notfn"; }).forEach(function (x) {
      list.push({ title: "Give " + esc(x.name) + " your tax file number", body: "Without it they take out 47% of each pay. You'd get most of it back after you lodge, but it's your money now." });
    });

    // 4. ask for extra tax to come out of a payslip job
    var remaining = claimers.length >= 2 && total > 18200 ? afterTft : gap;
    if (remaining >= 50 && biggest && left > 0) {
      var periodsLeft = Math.max(1, Math.floor(left * T.PERIODS_PER_WEEK[biggest.cycle]));
      var extra = Math.ceil(remaining / periodsLeft);
      var cyc = CYCLE_WORD[biggest.cycle];
      list.push({
        title: (remaining !== gap ? "Then ask " : "Or ask ") + esc(biggest.name) + " to take out an extra " + money(extra) + " a " + cyc,
        body: "Employers can take out more tax if you ask in writing. " + money(extra) + " from each of the next " + periodsLeft + " pays covers " + (remaining !== gap ? "what's left" : "it") + ".",
        copy: { label: "Copy an email for " + biggest.name, text: msgExtra(biggest.name, extra, cyc) }
      });
    }

    // 5. ABN income
    if (r.business > 0) {
      var b = r.rows.filter(function (x) { return x.kind === "abn"; });
      var name = b.length === 1 ? esc(b[0].name) : "your ABN work";
      var payg5 = r.business >= 4000 && r.tax >= 1000;
      list.push({
        title: abnCents > 0 ? "Keep " + abnCents + "¢ of every dollar from " + name : "No tax on " + name + " at this income",
        body: (abnCents > 0
          ? "No one takes tax out of ABN pay. Move " + abnCents + "¢ of each payment into a separate savings account as soon as it lands."
          : "Your total income is low enough that this work adds no tax. Keep records anyway, and put some aside if you start earning more.")
          + (payg5 ? " With this much business income the ATO may put you into PAYG instalments, which spread the bill across the year. You can also join them yourself in myGov." : "")
      });
    }

    // 6. HELP
    if (r.overHelp) list.push({ title: "Got a HELP debt? Add more", body: "Your income is over $69,528, so HELP repayments start. They aren't in this estimate." });

    var ul = $("#fixes");
    ul.innerHTML = "";
    list.forEach(function (f, i) {
      var li = document.createElement("li");
      li.innerHTML = "<strong>" + f.title + "</strong>" + f.body + (f.delta ? "<span class=\"delta\">" + f.delta + "</span>" : "") +
        (f.copy ? "<button type=\"button\" class=\"btn small copybtn\" data-copy=\"" + i + "\">" + esc(f.copy.label) + "</button><span class=\"copied\" aria-live=\"polite\"></span>" : "");
      ul.appendChild(li);
    });
    ul.onclick = function (e) {
      var btn = e.target.closest("[data-copy]");
      if (!btn) return;
      copy(list[+btn.dataset.copy].copy.text, btn.nextElementSibling);
    };
  }

  function msgStopTft(name) {
    return "Hi" + (name ? " " + name : "") + " payroll team,\n\n" +
      "I have another job where I claim the tax-free threshold, so I'd like to stop claiming it with you. " +
      "Could you send me a withholding declaration to fill in, or let me know how to update it in our payroll app?\n\n" +
      "Thanks,\n";
  }
  function msgExtra(name, extra, cyc) {
    return "Hi" + (name ? " " + name : "") + " payroll team,\n\n" +
      "I have more than one source of income this financial year and want to avoid a tax bill. " +
      "Could you please withhold an extra " + money(extra) + " of tax from each " + cyc + "ly pay, starting from my next pay? " +
      "Please treat this email as my written request to increase my PAYG withholding.\n\n" +
      "Thanks,\n";
  }

  function copy(text, note) {
    var done = function () { if (note) { note.textContent = "Copied"; setTimeout(function () { note.textContent = ""; }, 2400); } };
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(done, function () { fallback(text); done(); });
    } else { fallback(text); done(); }
  }
  function fallback(text) {
    var t = document.createElement("textarea");
    t.value = text; t.setAttribute("readonly", ""); t.style.position = "fixed"; t.style.opacity = "0";
    document.body.appendChild(t); t.select();
    try { document.execCommand("copy"); } catch (e) {}
    document.body.removeChild(t);
  }

  /* ---------- table ---------- */
  function renderTable(r) {
    var rows = [];
    var tr = function (a, b, cls) { rows.push("<tr" + (cls ? " class=\"" + cls + "\"" : "") + "><td>" + a + "</td><td>" + b + "</td></tr>"); };
    rows.push("<tr><th>Income</th><th>For the year</th></tr>");
    r.rows.forEach(function (x) {
      if (x.kind === "abn") {
        tr(esc(x.name) + " (ABN)", money(x.income));
        if (x.expenses) tr("Less business costs", "−" + money(x.expenses), "sub");
      } else {
        tr(esc(x.name), money(x.income));
        tr("Tax taken out: " + money(x.perPay) + " a " + CYCLE_WORD[x.cycle] + (x.usedPayslip ? " (your payslip)" : " (ATO tables, " + (x.claim === "yes" ? "with" : x.claim === "notfn" ? "no TFN" : "without") + " threshold)"), money(x.withheld), "sub");
      }
    });
    tr(r.usedStandard ? "Standard deduction" : "Work expenses you claim", "−" + money(r.deduction));
    tr("Taxable income", money(r.taxable), "sum");
    rows.push("<tr><th>Tax</th><th></th></tr>");
    tr("Income tax", money(r.incomeTax, true));
    if (r.lito) tr("Low income tax offset", "−" + money(r.lito, true));
    tr("Medicare levy", money(r.medicare, true));
    tr("Tax for the year", money(r.tax, true), "sum");
    tr("Taken out by your jobs", "−" + money(r.withheld, true));
    tr(r.gap >= 0 ? "You owe" : "You get back", money(r.gap, true), "sum");
    $("#table").innerHTML = rows.join("");
  }

  /* ---------- events ---------- */
  function findJob(el) {
    var card = el.closest(".job");
    if (!card) return null;
    var id = +card.dataset.id;
    for (var i = 0; i < state.jobs.length; i++) if (state.jobs[i].id === id) return { job: state.jobs[i], card: card, index: i };
    return null;
  }

  jobsEl.addEventListener("input", function (e) {
    var f = findJob(e.target), k = e.target.dataset.k;
    if (!f || !k) return;
    f.job[k] = e.target.value;
    syncCard(f.card, f.job);
    if (k === "name") { var rm = $("[data-act=remove]", f.card); rm.setAttribute("aria-label", "Remove " + jobLabel(f.job, f.index)); }
    update();
  });
  jobsEl.addEventListener("change", function (e) {
    if (e.target.type !== "radio") return;
    var f = findJob(e.target);
    if (!f) return;
    f.job[e.target.dataset.k] = e.target.value;
    syncCard(f.card, f.job);
    update();
  });
  jobsEl.addEventListener("click", function (e) {
    if (!e.target.closest("[data-act=remove]")) return;
    var f = findJob(e.target);
    if (!f || state.jobs.length < 2) return;
    state.jobs.splice(f.index, 1);
    renderJobs(); update();
    var next = jobsEl.querySelectorAll(".job")[Math.max(0, f.index - 1)];
    if (next) $(".job-name", next).focus();
  });
  $("#add").addEventListener("click", function () {
    if (state.jobs.length >= MAX_JOBS) return;
    state.jobs.push(blankJob(state.jobs.length));
    renderJobs(); update();
    var cards = jobsEl.querySelectorAll(".job");
    $(".job-name", cards[cards.length - 1]).focus();
  });
  $("#wexp").addEventListener("input", function (e) { state.wexp = e.target.value; update(); });
  $("#reset").addEventListener("click", function () {
    try { localStorage.removeItem(KEY); } catch (e) {}
    state = { jobs: [blankJob(0)], wexp: "" };
    $("#wexp").value = "";
    shownGap = null;
    renderJobs(); update();
    $(".job-name", jobsEl).focus();
  });
  form.addEventListener("submit", function (e) { e.preventDefault(); });

  $("#try").addEventListener("click", function () {
    var a = blankJob(0), b = blankJob(1), c = blankJob(2);
    a.name = "Bar job"; a.pay = "460"; a.cycle = "week"; a.weeks = "52"; a.claim = "yes";
    b.name = "Weekend café"; b.pay = "520"; b.cycle = "fortnight"; b.weeks = "40"; b.claim = "yes";
    c.name = "Tutoring"; c.kind = "abn"; c.abnWeek = "180"; c.abnWeeks = "40"; c.expenses = "150";
    state = { jobs: [a, b, c], wexp: "" };
    $("#wexp").value = "";
    shownGap = null;
    renderJobs(); update();
    $("#check").scrollIntoView({ behavior: reduce.matches ? "auto" : "smooth", block: "start" });
  });

  // mobile: a small bar with the result while you're filling in jobs
  (function () {
    var peek = $("#peek");
    if (!("IntersectionObserver" in window)) return;
    peek.hidden = false;
    var formIn = false, resIn = false;
    var set = function () { peek.classList.toggle("on", formIn && !resIn && !detail.hidden); };
    new IntersectionObserver(function (es) { es.forEach(function (e) { formIn = e.isIntersecting; }); set(); }, { rootMargin: "0px 0px -30% 0px" }).observe(form);
    new IntersectionObserver(function (es) { es.forEach(function (e) { resIn = e.isIntersecting; }); set(); }, { threshold: 0.15 }).observe(resultEl);
    var orig = update;
    update = function () { orig(); set(); };
  })();

  $("#wexp").value = state.wexp;
  renderJobs();
  update();
})();
