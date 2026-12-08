/* Behaviours of the final page that the mockups do not share: rollout clips, Chart | Table switches,
   and the list tooltip of a chart row. */
(function () {
  "use strict";
  var doc = document;
  var STATIC = /[?&]static\b/.test(location.search);            // screenshots: posters only, no motion
  var CALM = matchMedia("(prefers-reduced-motion: reduce)").matches;

  function ready(fn) { doc.readyState === "loading" ? doc.addEventListener("DOMContentLoaded", fn) : fn(); }

  ready(function () {
    // --- rollout clips: load a clip when it comes near the viewport, play it only while it is visible
    var clips = [].slice.call(doc.querySelectorAll("video.clip[data-src]"));
    if (clips.length && !STATIC) {
      if (CALM || !("IntersectionObserver" in window)) {
        clips.forEach(function (v) { v.controls = true; v.preload = "none"; v.src = v.getAttribute("data-src"); });
      } else {
        var io = new IntersectionObserver(function (entries) {
          entries.forEach(function (en) {
            var v = en.target;
            if (en.isIntersecting) {
              if (!v.getAttribute("src")) { v.src = v.getAttribute("data-src"); }
              var p = v.play(); if (p && p.catch) { p.catch(function () {}); }
            } else if (!v.paused) { v.pause(); }
          });
        }, { rootMargin: "120px 0px" });
        clips.forEach(function (v) { io.observe(v); });
        // where autoplay is refused (for example a phone in low-power mode), a tap starts the clip
        clips.forEach(function (v) { v.addEventListener("click", function () { if (!v.getAttribute("src")) { v.src = v.getAttribute("data-src"); } if (v.paused) { var p = v.play(); if (p && p.catch) { p.catch(function () {}); } } }); });
      }
    }

    // --- Chart | Table
    doc.querySelectorAll("[data-vt]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var id = btn.getAttribute("data-vt"), pane = btn.getAttribute("data-pane");
        var wrap = doc.querySelector('[data-vt-wrap="' + id + '"]');
        if (!wrap) return;
        wrap.querySelectorAll("[data-vt]").forEach(function (b) { var on = b === btn; b.classList.toggle("is-on", on); b.setAttribute("aria-pressed", on ? "true" : "false"); });
        wrap.querySelectorAll("[data-vt-pane]").forEach(function (p) { p.hidden = p.getAttribute("data-vt-pane") !== pane; });
      });
    });

    // (checks only) ?pane=table opens every table view
    if (/[?&]pane=table\b/.test(location.search)) { doc.querySelectorAll('[data-vt][data-pane="table"]').forEach(function (b) { b.click(); }); }

    // (checks only) ?qa=open opens every question of the Discussion
    if (/[?&]qa=open\b/.test(location.search)) { doc.querySelectorAll(".qa details").forEach(function (d) { d.open = true; }); }

    // --- list tooltip: data-tip='{"t": title, "r": [[name, value, isOurs], ...]}'
    var tip = doc.createElement("div"); tip.className = "viz-tip is-list"; tip.setAttribute("role", "status"); doc.body.appendChild(tip);
    function fill(el) {
      var d; try { d = JSON.parse(el.getAttribute("data-tip")); } catch (e) { return false; }
      tip.textContent = "";
      var h = doc.createElement("b"); h.textContent = d.t; tip.appendChild(h);
      d.r.forEach(function (r) {
        var row = doc.createElement("span"); row.className = "tr" + (r[2] ? " is-ours" : "");
        var n = doc.createElement("em"); n.textContent = r[0];
        var v = doc.createElement("strong"); v.textContent = r[1];
        row.appendChild(n); row.appendChild(v); tip.appendChild(row);
      });
      return true;
    }
    function place(x, y) {
      tip.classList.add("is-on");
      var w = tip.offsetWidth, h = tip.offsetHeight;
      var left = x + 16; if (left + w > innerWidth - 8) { left = x - w - 16; }
      tip.style.left = Math.max(8, left) + "px";
      tip.style.top = Math.max(8, Math.min(y - h / 2, innerHeight - h - 8)) + "px";
    }
    doc.querySelectorAll("[data-tip]").forEach(function (el) {
      var cur = false;
      el.addEventListener("pointerenter", function () { cur = fill(el); });
      el.addEventListener("pointermove", function (e) { if (cur) place(e.clientX, e.clientY); });
      el.addEventListener("pointerleave", function () { tip.classList.remove("is-on"); });
      el.addEventListener("focus", function () { if (fill(el)) { var r = el.getBoundingClientRect(); place(r.left + r.width * 0.55, r.top + r.height / 2); } });
      el.addEventListener("blur", function () { tip.classList.remove("is-on"); });
    });
  });

  // --- the objectives of the training steps share one font size: when the widest of them does not fit its box, all
  //     three get the size at which it does (not below 10.5px; below that a formula can be scrolled sideways)
  var eqs = [].slice.call(doc.querySelectorAll(".steps-eq .eq"));
  function fitEq() {
    var shown = eqs.filter(function (el) { el.style.fontSize = ""; return el.clientWidth > 0; }), k = 1;   // the other version is not displayed
    if (!shown.length) return;
    shown.forEach(function (el) { if (el.scrollWidth > el.clientWidth) k = Math.min(k, (el.clientWidth - 1) / el.scrollWidth); });
    if (k < 1) {
      var f = Math.max(10.5, Math.floor(parseFloat(getComputedStyle(shown[0]).fontSize) * k * 20) / 20) + "px";
      shown.forEach(function (el) { el.style.fontSize = f; });
    }
  }
  if (eqs.length) {
    doc.addEventListener("DOMContentLoaded", fitEq);           // after shared.js has rendered the math
    addEventListener("load", fitEq); addEventListener("resize", fitEq);
    if (doc.fonts && doc.fonts.ready) { doc.fonts.ready.then(fitEq); }
    fitEq();
  }
})();
