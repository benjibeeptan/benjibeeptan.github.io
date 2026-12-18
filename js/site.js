// Homepage behaviour. Everything here is optional: without it the page is complete and readable.
(function () {
  "use strict";
  var doc = document.documentElement;
  var body = document.body;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");

  // ---- Paid Right demo: reads the same rate table the checker uses (/paid-right/rates.js) ----
  var form = document.getElementById("demo");
  var out = document.getElementById("rate");
  var shown = null;
  function money(v) { return "$" + v.toFixed(2); }
  function setupDemo() {
    var R = window.RATES;
    var table = R && R.awards && R.awards.retail && R.awards.retail.levels.L1.rates;
    if (!form || !table) return;
    function update() {
      var age = form.querySelector("input[name=age]:checked").value;
      var col = +form.querySelector("input[name=when]:checked").value;
      var v = table[age][col];
      if (typeof v !== "number") return;
      if (shown === null || reduce.matches || !window.gsap) {
        out.textContent = money(v);
      } else {
        var o = { v: shown };
        window.gsap.to(o, { v: v, duration: 0.28, ease: "power3.out", overwrite: true,
          onUpdate: function () { out.textContent = money(o.v); },
          onComplete: function () { out.textContent = money(v); } });
      }
      shown = v;
    }
    form.addEventListener("change", update);
    form.hidden = false;
    update();
  }


  // ---- Set Aside demo: uses the same tax maths as the checker (/second-job-tax/tax.js) ----
  function setupTaxDemo() {
    var f = document.getElementById("sa-demo"), out = document.getElementById("sa-out"), word = document.getElementById("sa-word");
    var T = window.TAX;
    if (!f || !T) return;
    var last = null;
    function fmt(v) { return "$" + Math.round(Math.abs(v)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ","); }
    function update() {
      var b = +f.querySelector("input[name=sa-b]:checked").value;
      var c = f.querySelector("input[name=sa-c]:checked").value;
      var g = Math.round(T.year([
        { kind: "payg", pay: 500, cycle: "week", weeks: 52, claim: "yes" },
        { kind: "payg", pay: b, cycle: "week", weeks: 52, claim: c }
      ]).gap);
      word.textContent = g >= 0 ? "to pay in July" : "back after you lodge";
      if (last === null || reduce.matches || !window.gsap) out.textContent = fmt(g);
      else {
        var o = { v: last };
        window.gsap.to(o, { v: g, duration: 0.3, ease: "power3.out", overwrite: true,
          onUpdate: function () { out.textContent = fmt(o.v); }, onComplete: function () { out.textContent = fmt(g); } });
      }
      last = g;
    }
    f.addEventListener("change", update);
    f.hidden = false;
    update();
  }

  // ---- Colour themes: the whole page shifts to each project's colours as it reaches the middle of the screen ----
  function setupThemes() {
    var scenes = document.querySelectorAll("[data-scene]");
    if (!("IntersectionObserver" in window)) return;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) body.setAttribute("data-theme", e.target.getAttribute("data-scene"));
      });
    }, { rootMargin: "-50% 0px -50% 0px" });
    scenes.forEach(function (s) { io.observe(s); });
  }

  function loadScript(src) {
    return new Promise(function (ok, fail) {
      var s = document.createElement("script");
      s.src = src; s.async = false; s.onload = ok; s.onerror = fail;
      document.head.appendChild(s);
    });
  }

  // ---- Motion (GSAP + ScrollTrigger), only for people who haven't asked for reduced motion ----
  function splitLetters(el) {
    var label = el.textContent.replace(/\s+/g, " ").trim();
    var letters = [];
    el.querySelectorAll(".row").forEach(function (row) {
      var text = row.textContent;
      row.textContent = "";
      row.setAttribute("aria-hidden", "true");
      for (var i = 0; i < text.length; i++) {
        var l = document.createElement("span");
        l.className = "l";
        l.textContent = text[i];
        row.appendChild(l);
        letters.push(l);
      }
    });
    var sr = document.createElement("span");
    sr.className = "sr-only";
    sr.textContent = label;
    el.prepend(sr);
    return letters;
  }

  function splitChars(el) {
    var chars = [];
    Array.prototype.slice.call(el.childNodes).forEach(function (n) {
      if (n.nodeType !== 3) return;
      var frag = document.createDocumentFragment();
      for (var i = 0; i < n.textContent.length; i++) {
        var c = document.createElement("span");
        c.className = "c";
        c.setAttribute("aria-hidden", "true");
        c.textContent = n.textContent[i];
        frag.appendChild(c);
        chars.push(c);
      }
      // keep the full number for screen readers
      var sr = document.createElement("span");
      sr.className = "sr-only";
      sr.textContent = n.textContent;
      frag.appendChild(sr);
      el.replaceChild(frag, n);
    });
    return chars;
  }

  function initMotion() {
    var gsap = window.gsap, ScrollTrigger = window.ScrollTrigger;
    gsap.registerPlugin(ScrollTrigger);
    doc.classList.add("motion");
    var desktop = window.matchMedia("(min-width: 861px)").matches;

    // reading progress
    gsap.to(".progress", { scaleX: 1, ease: "none",
      scrollTrigger: { trigger: doc, start: 0, end: "max", scrub: 0.3 } });

    // hero: the name rises out of its rows, then the rest settles in
    var name = document.getElementById("name");
    var letters = splitLetters(name);
    var intro = gsap.timeline({ defaults: { ease: "expo.out" } });
    intro.from(letters, { yPercent: 112, duration: 1.1, clearProps: "transform", stagger: { amount: 0.42, ease: "power2.out" } })
      .from(".kicker", { y: 14, opacity: 0, duration: 0.7 }, 0.15)
      .from(".lede", { y: 22, opacity: 0, duration: 0.8 }, 0.45)
      .from(".tally li", { y: 16, opacity: 0, duration: 0.7, stagger: 0.07 }, 0.55)
      .from(".top", { opacity: 0, duration: 0.6 }, 0.3)
      .from(".cue", { opacity: 0, duration: 0.6 }, 0.9);
    doc.classList.remove("anim");

    gsap.fromTo(".cue i", { scaleY: 0, transformOrigin: "50% 0%" },
      { scaleY: 1, duration: 1.1, ease: "power2.inOut", repeat: -1, repeatDelay: 0.5 });

    // scrolling away squeezes the name narrower (variable font width axis) and lifts it
    gsap.to(name, { "--wd": 50, yPercent: -10, ease: "none",
      scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });

    // pointer: letters near the cursor stretch wider and spring back
    if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
      var hero = document.querySelector(".hero");
      var cur = letters.map(function () { return 850; });
      var target = cur.slice();
      var raf = 0;
      var tick = function () {
        raf = 0;
        var moving = false;
        for (var i = 0; i < letters.length; i++) {
          var d = target[i] - cur[i];
          if (Math.abs(d) > 0.5) { cur[i] += d * 0.16; moving = true; } else cur[i] = target[i];
          letters[i].style.setProperty("--w", cur[i].toFixed(1));
          letters[i].style.setProperty("--lw", ((cur[i] - 850) * 0.6).toFixed(1));
        }
        if (moving) raf = requestAnimationFrame(tick);
      };
      hero.addEventListener("pointermove", function (e) {
        var reach = Math.max(window.innerWidth * 0.16, 140);
        for (var i = 0; i < letters.length; i++) {
          var r = letters[i].getBoundingClientRect();
          var dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
          var p = Math.max(0, 1 - Math.sqrt(dx * dx + dy * dy) / reach);
          target[i] = 850 + 50 * p * p * (3 - 2 * p);
        }
        if (!raf) raf = requestAnimationFrame(tick);
      });
      hero.addEventListener("pointerleave", function () {
        for (var i = 0; i < target.length; i++) target[i] = 850;
        if (!raf) raf = requestAnimationFrame(tick);
      });
    }

    // each project's left column settles in once
    gsap.utils.toArray(".stage").forEach(function (stage) {
      gsap.from(stage.querySelectorAll(".tag, .stat-cap"), { y: 24, opacity: 0, duration: 0.8, ease: "expo.out", stagger: 0.1,
        scrollTrigger: { trigger: stage, start: "top 78%", once: true } });
    });
    gsap.utils.toArray(".copy").forEach(function (copy) {
      gsap.from(copy.querySelectorAll("h2, h2 ~ p, .links, .demo"), { y: 28, opacity: 0, duration: 0.9, ease: "expo.out", stagger: 0.08,
        scrollTrigger: { trigger: copy.querySelector("h2"), start: "top 85%", once: true } });
    });

    // 01 Paid Right: three pay bars grow, then one comes up short
    var pay = gsap.timeline({ scrollTrigger: { trigger: "#paid-right .bars", start: "top 85%", end: desktop ? "top 25%" : "top 35%", scrub: 0.6 } });
    pay.from("#paid-right .bar", { scaleY: 0, ease: "power2.out", stagger: 0.12, duration: 0.5 })
      .fromTo("#paid-right .bar.short", { scaleY: 1 }, { scaleY: 0.64, ease: "power3.inOut", duration: 0.5 }, ">")
      .fromTo("#paid-right .bar .fill", { opacity: 1 }, { opacity: 0, duration: 0.3 }, "<0.1")
      .from("#paid-right .bar-note", { opacity: 0, y: 10, duration: 0.25 }, ">-0.1")
      .from("#paid-right .stat", { opacity: 0, y: 30, duration: 0.4 }, 0.2);

    // 02 Set Aside: each job's small amount fills in, then the real tax runs past them
    var sa = gsap.timeline({ scrollTrigger: { trigger: "#set-aside .ledger", start: "top 85%", end: desktop ? "top 30%" : "top 40%", scrub: 0.6 } });
    sa.from("#set-aside .lg-bar", { scaleX: 0, ease: "power2.out", stagger: 0.15, duration: 0.5 })
      .from("#set-aside .lg-gap", { scaleX: 0, transformOrigin: "0 50%", ease: "power3.inOut", duration: 0.6 }, ">")
      .from("#set-aside .lg-row b, #set-aside .lg-note", { opacity: 0, duration: 0.3, stagger: 0.08 }, 0.2)
      .from("#set-aside .stat", { opacity: 0, y: 30, duration: 0.4 }, ">-0.2");

    // 03 Second Look: the losses count up, then the warning signs get marked
    var num = document.getElementById("scam-num");
    var count = { v: 0 };
    num.textContent = "$0.00";
    gsap.to(count, { v: 2.18, ease: "power1.out",
      onUpdate: function () { num.textContent = "$" + count.v.toFixed(2); },
      scrollTrigger: { trigger: "#second-look .stat", start: "top 90%", end: desktop ? "top 35%" : "top 45%", scrub: 0.5 } });

    var marks = gsap.timeline({ scrollTrigger: { trigger: "#second-look .phone", start: "top 75%", end: "bottom 55%", scrub: 0.5 } });
    marks.from("#second-look .bubble", { y: 30, opacity: 0, duration: 0.4 });
    [1, 2].forEach(function (n) {
      marks.fromTo('#second-look .mark[data-flag="' + n + '"]', { backgroundSize: "0% 100%" }, { backgroundSize: "100% 100%", ease: "power2.inOut", duration: 0.5 })
        .from('#second-look .flags li[data-flag="' + n + '"]', { x: -16, opacity: 0, duration: 0.35 }, "<0.25");
    });

    // 04 Bank CSV checker: the wrong number falls apart and the real amount lands
    var wrong = document.getElementById("wrong");
    var chars = splitChars(wrong);
    var keep = chars.slice(0, 3), drop = chars.slice(3);
    var csv = gsap.timeline({ scrollTrigger: { trigger: "#csv .csvnum", start: desktop ? "top 70%" : "top 80%", end: desktop ? "top 15%" : "top 30%", scrub: 0.6 } });
    csv.from(chars, { yPercent: -60, opacity: 0, duration: 0.3, stagger: 0.015 })
      .to(drop, { yPercent: 140, rotation: function () { return gsap.utils.random(-40, 40); }, opacity: 0, ease: "power2.in", duration: 0.5,
        stagger: { amount: 0.35, from: "end" } }, "+=0.15")
      .to(keep, { opacity: 0, y: -10, duration: 0.3 }, "<0.3")
      .from("#right", { y: 40, opacity: 0, ease: "expo.out", duration: 0.5 }, ">-0.1")
      .from("#csv .csvrow", { y: 20, opacity: 0, duration: 0.4 }, "<");

    // the also section
    gsap.from(".also-grid > div", { y: 24, opacity: 0, duration: 0.8, ease: "expo.out", stagger: 0.09,
      scrollTrigger: { trigger: ".also-grid", start: "top 85%", once: true } });

    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { ScrollTrigger.refresh(); });
  }

  setupThemes();
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", setupDemo); else setupDemo();
  setupTaxDemo();
  if (!reduce.matches) {
    var g = loadScript("/js/gsap.min.js"), st = loadScript("/js/ScrollTrigger.min.js");
    Promise.all([g, st]).then(initMotion)
      .catch(function () { doc.classList.remove("motion", "anim"); });
  }
})();
