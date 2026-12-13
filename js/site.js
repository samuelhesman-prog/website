/* Sam Hesman: shared behaviour. Plain JavaScript, no libraries.
   - Fun mode pill in the footer of the two home pages
   - The scribe easter egg (triple-click "Academic" on the academic home page)
   - Sideways shelves that drift on their own (data-autoscroll)
   - Work page filters and the tap-a-word verse */
(function () {
  'use strict';
  var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var page = document.querySelector('.page');
  function el(html) { var t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; }

  /* ---------- Fun mode ---------- */
  var DOOR = '<svg width="112" height="160" viewBox="0 0 28 40" shape-rendering="crispEdges"><rect x="0" y="4" width="28" height="36" fill="#6B6F78"/><rect x="2" y="2" width="24" height="4" fill="#6B6F78"/><rect x="4" y="0" width="20" height="2" fill="#6B6F78"/><rect x="3" y="6" width="22" height="34" fill="#6A3F22"/><rect x="5" y="4" width="18" height="2" fill="#6A3F22"/><rect x="8" y="6" width="1" height="34" fill="#4E2D17"/><rect x="13" y="6" width="2" height="34" fill="#4E2D17"/><rect x="19" y="6" width="1" height="34" fill="#4E2D17"/><rect x="17" y="24" width="2" height="2" fill="#C9A227"/></svg>';
  var LUTHER = '<svg width="80" height="100" viewBox="0 0 16 20" shape-rendering="crispEdges" overflow="visible"><rect x="4" y="0" width="8" height="2" fill="#8A6A48"/><rect x="5" y="2" width="6" height="5" fill="#F1C9A5"/><rect x="6" y="4" width="1" height="1" fill="#111"/><rect x="9" y="4" width="1" height="1" fill="#111"/><rect x="3" y="7" width="10" height="10" fill="#4A3A2C"/><rect x="7" y="7" width="2" height="10" fill="#3A2C20"/><rect x="4" y="17" width="3" height="3" fill="#000"/><rect x="9" y="17" width="3" height="3" fill="#000"/><g style="transform-box:fill-box;transform-origin:0% 100%;animation:hammer 12s linear forwards"><rect x="13" y="6" width="1" height="5" fill="#8A5A2B"/><rect x="12" y="5" width="3" height="2" fill="#9AA3B2"/></g><rect x="12" y="10" width="2" height="2" fill="#F1C9A5"/></svg>';
  var LUTHER_RUN = '<svg width="80" height="100" viewBox="0 0 16 20" shape-rendering="crispEdges"><rect x="4" y="0" width="8" height="2" fill="#8A6A48"/><rect x="5" y="2" width="6" height="5" fill="#F1C9A5"/><rect x="9" y="4" width="1" height="1" fill="#111"/><rect x="10" y="5" width="1" height="1" fill="#111"/><rect x="3" y="7" width="10" height="10" fill="#4A3A2C"/><rect x="12" y="8" width="3" height="2" fill="#F1C9A5"/><rect x="2" y="17" width="3" height="3" fill="#000"/><rect x="10" y="17" width="4" height="3" fill="#000"/></svg>';
  var POPE = '<svg width="84" height="124" viewBox="0 0 16 24" shape-rendering="crispEdges"><rect x="5" y="0" width="6" height="2" fill="#F4F4F4"/><rect x="4" y="2" width="8" height="4" fill="#F4F4F4"/><rect x="7" y="1" width="2" height="5" fill="#E0B43A"/><rect x="5" y="6" width="6" height="5" fill="#F1C9A5"/><rect x="9" y="8" width="1" height="1" fill="#111"/><rect x="3" y="11" width="10" height="10" fill="#F4F4F4"/><rect x="7" y="11" width="2" height="10" fill="#E0B43A"/><rect x="12" y="12" width="3" height="2" fill="#F1C9A5"/><rect x="3" y="21" width="3" height="3" fill="#B3262E"/><rect x="10" y="21" width="3" height="3" fill="#B3262E"/></svg>';
  var THESIS = 'Soli<br>Deo<br>Gloria';
  var HOUSE = '<svg width="160" height="136" viewBox="0 0 40 34" shape-rendering="crispEdges"><rect x="16" y="2" width="8" height="2" fill="#7A2E2A"/><rect x="12" y="4" width="16" height="2" fill="#7A2E2A"/><rect x="8" y="6" width="24" height="2" fill="#7A2E2A"/><rect x="4" y="8" width="32" height="2" fill="#7A2E2A"/><rect x="2" y="10" width="36" height="2" fill="#7A2E2A"/><rect x="5" y="12" width="30" height="22" fill="#E8DCC4"/><rect x="9" y="16" width="7" height="6" fill="#6CC4E8"/><rect x="24" y="16" width="7" height="6" fill="#6CC4E8"/><rect x="17" y="22" width="6" height="12" fill="#4A3A2C"/><rect x="28" y="2" width="4" height="6" fill="#6B6F78"/></svg>';
  var LADDER_UP = '<svg width="24" height="140" viewBox="0 0 6 35" shape-rendering="crispEdges"><rect x="0" y="0" width="1" height="35" fill="#C9A227"/><rect x="5" y="0" width="1" height="35" fill="#C9A227"/><rect x="1" y="3" width="4" height="1" fill="#C9A227"/><rect x="1" y="9" width="4" height="1" fill="#C9A227"/><rect x="1" y="15" width="4" height="1" fill="#C9A227"/><rect x="1" y="21" width="4" height="1" fill="#C9A227"/><rect x="1" y="27" width="4" height="1" fill="#C9A227"/><rect x="1" y="33" width="4" height="1" fill="#C9A227"/></svg>';
  var ADJUSTER = '<svg width="64" height="80" viewBox="0 0 16 20" shape-rendering="crispEdges" overflow="visible"><rect x="4" y="0" width="8" height="2" fill="#1F3A68"/><rect x="11" y="1" width="3" height="1" fill="#1F3A68"/><rect x="5" y="2" width="6" height="5" fill="#F1C9A5"/><rect x="9" y="4" width="1" height="1" fill="#111"/><rect x="4" y="7" width="8" height="6" fill="#C7B28A"/><rect x="4" y="13" width="8" height="4" fill="#1F3A68"/><rect x="4" y="17" width="3" height="3" fill="#3A2C20"/><rect x="9" y="17" width="3" height="3" fill="#3A2C20"/><rect x="12" y="8" width="3" height="4" fill="#F4EFE6"/></svg>';
  var LADDER_CARRY = '<svg width="116" height="20" viewBox="0 0 29 5" shape-rendering="crispEdges"><rect x="0" y="0" width="29" height="1" fill="#C9A227"/><rect x="0" y="4" width="29" height="1" fill="#C9A227"/><rect x="2" y="1" width="1" height="3" fill="#C9A227"/><rect x="8" y="1" width="1" height="3" fill="#C9A227"/><rect x="14" y="1" width="1" height="3" fill="#C9A227"/><rect x="20" y="1" width="1" height="3" fill="#C9A227"/><rect x="26" y="1" width="1" height="3" fill="#C9A227"/></svg>';

  var fun = document.getElementById('fun');
  var stage = null, funTimers = [];
  function clearFun() {
    funTimers.forEach(clearTimeout); funTimers = [];
    if (stage) { stage.remove(); stage = null; }
    if (fun) fun.setAttribute('aria-pressed', 'false');
  }
  function lutherShow() {
    stage = el('<div class="stage" aria-hidden="true">' +
      '<div class="door-wrap" style="position:absolute;right:6%;bottom:0;width:112px;height:160px">' + DOOR +
      '<div class="thesis moving" style="animation:sheetin 12s linear forwards">' + THESIS + '</div></div>' +
      '<div class="mover moving" style="animation:lwalk 12s linear forwards"><div class="bob">' + LUTHER + '</div></div></div>');
    document.body.appendChild(stage);
    funTimers.push(setTimeout(function () {
      // The theses stay pinned; Luther runs past with the pope in pursuit.
      stage.querySelector('.door-wrap .thesis').outerHTML = '<div class="thesis">' + THESIS + '</div>';
      var walk = stage.querySelector('.mover'); if (walk) walk.remove();
      stage.appendChild(el('<div class="mover moving" style="animation:run 5s linear forwards"><div class="bobfast">' + LUTHER_RUN + '</div></div>'));
      stage.appendChild(el('<div class="mover moving" style="animation:run 5s linear .9s forwards;left:-110px"><div class="bobfast">' + POPE + '</div></div>'));
    }, 12300));
    funTimers.push(setTimeout(clearFun, 18800));
  }
  function hailShow() {
    var hail = '';
    for (var i = 0; i < 24; i++) {
      hail += '<span style="position:absolute;top:24px;left:' + (12 + (i * 37) % 200) + 'px;width:5px;height:5px;background:#E6EEF5;animation:fall ' +
        (0.7 + (i % 5) * 0.08).toFixed(2) + 's linear ' + ((i * 0.13) % 0.9).toFixed(2) + 's infinite"></span>';
    }
    stage = el('<div class="stage" aria-hidden="true">' +
      '<div style="position:absolute;right:40px;bottom:0;width:160px;height:136px">' + HOUSE + '</div>' +
      '<div class="moving" style="position:absolute;right:0;bottom:0;width:240px;height:210px;animation:hailwin 14s linear forwards">' +
        '<div style="position:absolute;left:20px;top:0;width:200px;height:26px;border-radius:14px;background:#4A5263"></div>' + hail + '</div>' +
      '<div class="moving" style="position:absolute;left:calc(100% - 214px);bottom:0;animation:ladder 14s linear forwards">' + LADDER_UP + '</div>' +
      '<div class="mover moving" style="animation:adjx 14s linear forwards">' +
        '<div style="animation:look 14s linear forwards"><div class="bob">' + ADJUSTER + '</div></div>' +
        '<div style="position:absolute;left:-26px;top:26px;animation:carry 14s linear forwards">' + LADDER_CARRY + '</div></div></div>');
    document.body.appendChild(stage);
    funTimers.push(setTimeout(clearFun, 14200));
  }
  if (fun) {
    fun.addEventListener('click', function () {
      if (fun.getAttribute('aria-pressed') === 'true') { clearFun(); return; }
      stopEgg();
      fun.setAttribute('aria-pressed', 'true');
      if (fun.dataset.side === 'pro') hailShow(); else lutherShow();
    });
  }

  /* ---------- Scribe easter egg ---------- */
  var QUILL = '<div><svg width="150" height="150" viewBox="0 0 100 100"><defs><linearGradient id="qv" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFFDF6"/><stop offset="1" stop-color="#CFC6B4"/></linearGradient></defs><path d="M94 4 C70 6 44 22 30 50 C26 58 23 66 20 74 C30 64 40 58 52 52 C44 60 36 68 28 78 C50 70 70 52 84 30 C90 20 93 12 94 4 Z" fill="url(#qv)"/><path d="M60 22 L44 40 M70 22 L50 46 M78 26 L56 52 M82 32 L62 58" stroke="#B9AF9C" stroke-width=".8" fill="none"/><path d="M94 4 Q56 40 14 90" stroke="#9A8F7C" stroke-width="1.6" fill="none" stroke-linecap="round"/><path d="M16 86 L9 97 L20 90 Z" fill="#2A2420"/></svg></div>';
  var TRAIL = '<svg width="100%" height="16" viewBox="0 0 400 16" preserveAspectRatio="none"><path d="M0 8 Q10 2 20 8 T40 8 T60 8 T80 8 T100 8 T120 8 T140 8 T160 8 T180 8 T200 8 T220 8 T240 8 T260 8 T280 8 T300 8 T320 8 T340 8 T360 8 T380 8 T400 8" stroke="#C9B48A" stroke-width="2" fill="none" vector-effect="non-scaling-stroke" opacity=".8"/></svg>';
  var eggTimers = [], eggBits = [], clicks = [];
  function dropBits() { eggBits.forEach(function (b) { b.remove(); }); eggBits = []; }
  function stopEgg() {
    eggTimers.forEach(clearTimeout); eggTimers = []; dropBits();
    document.querySelectorAll('.eggstrike,.eggcorr,.eggapp').forEach(function (n) { n.remove(); });
    if (page) page.removeAttribute('data-egg');
  }
  function quill(vh) {
    dropBits();
    var t = el('<div class="inktrail" aria-hidden="true" style="top:calc(' + vh + 'vh + 138px)">' + TRAIL + '</div>');
    var q = el('<div class="quill" aria-hidden="true" style="top:' + vh + 'vh">' + QUILL + '</div>');
    document.body.appendChild(t); document.body.appendChild(q); eggBits.push(t, q);
  }
  function startEgg() {
    var logo = document.querySelector('.logo');
    var at = function (ms, fn) { eggTimers.push(setTimeout(fn, ms)); };
    page.setAttribute('data-egg', 'sc');
    at(4000, function () { page.setAttribute('data-egg', 'q1'); quill(10); });
    at(5700, function () { page.setAttribute('data-egg', 'q2'); quill(38); });
    at(7400, function () { page.setAttribute('data-egg', 'q3'); quill(66); });
    at(9100, function () {
      dropBits(); page.setAttribute('data-egg', 'fix');
      logo.appendChild(el('<span class="eggstrike" aria-hidden="true"></span>'));
      logo.appendChild(el('<span class="eggcorr" aria-hidden="true">Σαμουήλ</span>'));
      document.body.appendChild(el('<div class="eggapp" aria-hidden="true"><span style="font-weight:600">Sam]</span> Σαμουηλ 𝔓<sup>46</sup> (?) &nbsp;|&nbsp; <span style="font-weight:600">Hesman]</span> <em>om.</em> B*</div>'));
    });
    at(15600, function () { page.setAttribute('data-egg', 'out'); });
    at(16500, stopEgg);
  }
  var acad = document.getElementById('acad-toggle');
  if (acad && page) {
    acad.addEventListener('click', function () {
      var now = Date.now();
      clicks = clicks.filter(function (t) { return now - t < 1500; }); clicks.push(now);
      if (clicks.length < 3) return;
      clicks = [];
      if (still || (fun && fun.getAttribute('aria-pressed') === 'true') || page.hasAttribute('data-egg')) return;
      startEgg();
    });
  }

  /* ---------- Drifting shelves ---------- */
  var rows = Array.prototype.slice.call(document.querySelectorAll('[data-autoscroll]'));
  if (rows.length && !still) {
    rows.forEach(function (r) {
      r._held = false;
      r.addEventListener('mouseenter', function () { r._held = true; });
      r.addEventListener('mouseleave', function () { r._held = false; });
      r.addEventListener('touchstart', function () { r._held = true; }, { passive: true });
      r.addEventListener('focusin', function () { r._held = true; });
    });
    setInterval(function () {
      if (document.hidden) return;
      rows.forEach(function (r) {
        if (r._held || r.hasAttribute('data-paused') || !r.offsetParent) return;
        var max = r.scrollWidth - r.clientWidth;
        if (max <= 0) return;
        var p = r._pos;
        if (p === undefined || Math.abs(p - r.scrollLeft) > 2) p = r.scrollLeft;
        p += 0.6; if (p >= max) p = 0;
        r._pos = p; r.scrollLeft = p;
      });
    }, 30);
  }

  /* ---------- Filters (Work page) ---------- */
  document.querySelectorAll('[data-filters]').forEach(function (bar) {
    var target = document.getElementById(bar.dataset.filters);
    bar.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-filter]'); if (!b) return;
      bar.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      var f = b.dataset.filter;
      target.querySelectorAll('[data-kind]').forEach(function (card) {
        card.hidden = !(f === 'all' || card.dataset.kind === f);
      });
    });
  });

  /* ---------- Tap a word (academic home) ---------- */
  var verse = document.getElementById('verse');
  if (verse) {
    var out = { lex: document.getElementById('v-lex'), gloss: document.getElementById('v-gloss'), parse: document.getElementById('v-parse') };
    verse.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-lex]'); if (!b) return;
      verse.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      out.lex.textContent = b.dataset.lex; out.gloss.textContent = b.dataset.gloss; out.parse.textContent = b.dataset.parse;
    });
  }

  /* ---------- Essay footnotes: preview on hover or tap ---------- */
  var refs = document.querySelectorAll('.essay-body a.footnote-ref');
  if (refs.length) {
    var pop = null, popFor = null;
    var closePop = function () { if (pop) { pop.remove(); pop = null; popFor = null; } };
    var openPop = function (a) {
      if (popFor === a) return;
      closePop();
      var li = document.getElementById(a.getAttribute('href').slice(1)); if (!li) return;
      pop = document.createElement('div'); pop.className = 'fn-pop'; pop.setAttribute('role', 'note');
      pop.innerHTML = li.innerHTML;
      pop.querySelectorAll('.footnote-back').forEach(function (x) { x.remove(); });
      document.body.appendChild(pop); popFor = a;
      var r = a.getBoundingClientRect(), w = pop.offsetWidth;
      var left = Math.min(Math.max(16, r.left + window.scrollX - w / 2), window.scrollX + document.documentElement.clientWidth - w - 16);
      pop.style.left = left + 'px'; pop.style.top = (r.bottom + window.scrollY + 8) + 'px';
    };
    var hover = window.matchMedia && window.matchMedia('(hover: hover)').matches;
    refs.forEach(function (a) {
      if (hover) {
        a.addEventListener('mouseenter', function () { openPop(a); });
        a.addEventListener('mouseleave', function () { setTimeout(function () { if (pop && !pop.matches(':hover')) closePop(); }, 150); });
      } else {
        a.addEventListener('click', function (e) { if (popFor !== a) { e.preventDefault(); openPop(a); } });
      }
      a.addEventListener('focus', function () { openPop(a); });
      a.addEventListener('blur', function () { setTimeout(function () { if (pop && !pop.contains(document.activeElement)) closePop(); }, 150); });
    });
    document.addEventListener('mouseover', function (e) { if (pop && hover && !pop.contains(e.target) && e.target !== popFor && !(popFor && popFor.contains(e.target))) closePop(); });
    document.addEventListener('click', function (e) { if (pop && !pop.contains(e.target) && !(popFor && popFor.contains(e.target))) closePop(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closePop(); });
  }
})();
