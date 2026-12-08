/* Small behaviours shared by every mockup: math rendering, table filters, copy button,
   chart tooltips, section highlighting in a nav, and an optional scroll reveal. */
(function () {
  "use strict";
  var doc = document, root = doc.documentElement;
  var STATIC = /[?&]static\b/.test(location.search);          // used for screenshots: no motion

  function ready(fn) { doc.readyState === "loading" ? doc.addEventListener("DOMContentLoaded", fn) : fn(); }

  ready(function () {
    // --- math (KaTeX auto-render; delimiters \( \) and \[ \])
    if (window.renderMathInElement) {
      window.renderMathInElement(doc.body, {
        delimiters: [{ left: "\\[", right: "\\]", display: true }, { left: "\\(", right: "\\)", display: false }],
        throwOnError: false
      });
    }

    // --- table filter buttons
    doc.querySelectorAll("[data-tabs]").forEach(function (wrap) {
      var tabs = wrap.querySelectorAll("[data-filter]");
      tabs.forEach(function (tab) {
        tab.addEventListener("click", function () {
          var f = tab.getAttribute("data-filter");
          tabs.forEach(function (t) { var on = t === tab; t.classList.toggle("is-on", on); t.setAttribute("aria-pressed", on ? "true" : "false"); });
          wrap.querySelectorAll("tbody[data-group]").forEach(function (tb) { tb.hidden = !(f === "all" || tb.getAttribute("data-group") === f); });
        });
      });
    });

    // --- copy buttons
    doc.querySelectorAll("[data-copy]").forEach(function (btn) {
      var label = btn.textContent;
      btn.addEventListener("click", function () {
        var el = doc.querySelector(btn.getAttribute("data-copy"));
        if (!el) return;
        var text = el.textContent;
        var done = function () { btn.textContent = "Copied"; setTimeout(function () { btn.textContent = label; }, 1600); };
        if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(text).then(done, function () {}); }
        else { var r = doc.createRange(); r.selectNodeContents(el); var s = getSelection(); s.removeAllRanges(); s.addRange(r); try { doc.execCommand("copy"); done(); } catch (e) {} }
      });
    });

    // --- chart tooltips (hover and keyboard focus show the same thing)
    var tip = doc.createElement("div"); tip.className = "viz-tip"; tip.setAttribute("role", "status");
    var tipV = doc.createElement("b"), tipL = doc.createElement("span"); tip.appendChild(tipV); tip.appendChild(tipL); doc.body.appendChild(tip);
    function showTip(el, x, y) {
      tipV.textContent = el.getAttribute("data-tip-value"); tipL.textContent = el.getAttribute("data-tip-label");
      tip.classList.add("is-on");
      var w = tip.offsetWidth, h = tip.offsetHeight;
      tip.style.left = Math.max(8, Math.min(x + 14, innerWidth - w - 8)) + "px";
      tip.style.top = Math.max(8, y - h - 12) + "px";
    }
    doc.querySelectorAll("[data-tip-value]").forEach(function (el) {
      el.addEventListener("pointermove", function (e) { showTip(el, e.clientX, e.clientY); });
      el.addEventListener("pointerleave", function () { tip.classList.remove("is-on"); });
      el.addEventListener("focus", function () { var r = el.getBoundingClientRect(); showTip(el, r.right, r.top); });
      el.addEventListener("blur", function () { tip.classList.remove("is-on"); });
    });

    // --- section highlighting: <a data-spy href="#id">
    var spies = [].slice.call(doc.querySelectorAll("a[data-spy]"));
    if (spies.length && "IntersectionObserver" in window) {
      var map = {};
      spies.forEach(function (a) { var id = a.getAttribute("href").slice(1); (map[id] = map[id] || []).push(a); });
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (!en.isIntersecting) return;
          spies.forEach(function (a) { a.classList.remove("is-on"); a.removeAttribute("aria-current"); });
          (map[en.target.id] || []).forEach(function (a) { a.classList.add("is-on"); a.setAttribute("aria-current", "true"); });
        });
      }, { rootMargin: "-35% 0px -60% 0px" });
      Object.keys(map).forEach(function (id) { var s = doc.getElementById(id); if (s) io.observe(s); });
    }

    // --- reading progress: <div data-progress>
    var bar = doc.querySelector("[data-progress]");
    if (bar) {
      var upd = function () { var h = root.scrollHeight - innerHeight; bar.style.setProperty("--p", h > 0 ? Math.min(1, scrollY / h) : 0); };
      addEventListener("scroll", upd, { passive: true }); addEventListener("resize", upd); upd();
    }

    // --- scroll reveal for elements with class "reveal";
    //     skipped for screenshots and reduced motion. An element starts once a clear part of it is on screen
    //     (40% of its height, or a quarter of the window for tall ones), so that the motion is actually seen;
    //     what already lies above the window is shown at once.
    var rev = doc.querySelectorAll(".reveal");
    var calm = STATIC || !("IntersectionObserver" in window) || matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (rev.length && !calm) {
      root.classList.add("has-reveal"); window.__reveal = true;
      var steps = []; for (var k = 0; k <= 40; k++) { steps.push(k / 40); }
      var io2 = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          var box = en.boundingClientRect, seen = en.intersectionRect.height;
          var enough = en.isIntersecting && seen >= Math.min(box.height * 0.4, innerHeight * 0.25) - 1;
          if (enough || box.bottom < 0) { en.target.classList.add("is-in"); io2.unobserve(en.target); }
        });
      }, { threshold: steps });
      rev.forEach(function (el) { io2.observe(el); });
      // groups that start as a whole (class "race": a task family of the Table 2 chart; class "split": the SAGC chart;
      // class "seq": a maze panel), once nearly all of the group is on screen (or, for a group taller than that, 60% of the window)
      var io3 = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          var whole = en.isIntersecting && (en.intersectionRatio >= 0.9 || en.intersectionRect.height >= innerHeight * 0.6);
          if (whole || en.boundingClientRect.bottom < 0) { en.target.classList.add("is-in"); io3.unobserve(en.target); }
        });
      }, { rootMargin: "0px 0px -6% 0px", threshold: steps });
      doc.querySelectorAll(".race, .split, .seq, .grow").forEach(function (el) { io3.observe(el); });
    }

    // --- header that changes once the page is scrolled: <header data-sticky>
    var st = doc.querySelector("[data-sticky]");
    if (st) {
      var on = function () { st.classList.toggle("is-stuck", scrollY > (parseInt(st.getAttribute("data-sticky"), 10) || 40)); };
      addEventListener("scroll", on, { passive: true }); on();
    }
  });
})();
