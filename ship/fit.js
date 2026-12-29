/* Fit: makes a ship page's canvas exactly the part of the screen the player can SEE, and lets a page whose layout needs a
 * taller picture than that shrink the whole picture to fit instead of dropping buttons off the bottom edge.
 * One copy, loaded by every ship page and the side pages (after the canvas, before the page's own script).
 *
 * Brian, 2026-12-12 (Brave on an iPhone, Hide the Snacks, the HIDE YOUR CRATES step): "I can't access the bottom option here,
 * fix this and audit elsewhere". The page area there was about 390 x 640 (the browser's address bar and tab strip above, its
 * toolbar below), and the READY button was below the bottom edge of the page, so it could not be tapped.
 *
 *   FIT.visible()             { w, h, inset }  what can be seen: the visual viewport (falling back to innerHeight/innerWidth),
 *                              less env(safe-area-inset-bottom), which is the browser toolbar a page drawn under it (viewport-fit=cover)
 *                              or the home bar would hide.
 *   FIT.setMin(tall, wide)    the shortest height the page's layout works at, upright and on its side (width / height >= 1.05).
 *                              On a shorter screen the canvas is narrower by the same ratio, the page lays out at its full width and
 *                              at least that height, and draws at scale FIT.last.k (< 1). On a normal phone k = 1: nothing changes.
 *   FIT.fit(canvas)           sizes the canvas to FIT.visible() now and again on resize, orientationchange and visual viewport
 *                              resize (the browser's toolbars sliding in and out), then fires a window "resize" so the page lays out again.
 *   window.__fit()            for tests: { k, w, h, inset, innerH, vvH }
 */
(function () {
  const F = { last: { k: 1 } };
  let probe = null, busy = false, canvas = null, timer = 0;
  const off = /[?&]fit=off\b/.test(location.search); // test switch: the page as it was before this file (CSS size only, no shrinking)
  const inFrame = (() => { try { return window.self !== window.top; } catch (e) { return true; } })();
  function insets() {
    if (inFrame) return { top: 0, right: 0, bottom: 0, left: 0 }; // a page inside the game's frame: the game's own page handles the screen edge
    if (!probe) {
      probe = document.createElement('div');
      probe.setAttribute('aria-hidden', 'true');
      probe.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px);visibility:hidden;pointer-events:none';
      (document.body || document.documentElement).appendChild(probe);
    }
    const cs = getComputedStyle(probe);
    return {
      top: Math.max(0, parseFloat(cs.paddingTop) || 0),
      right: Math.max(0, parseFloat(cs.paddingRight) || 0),
      bottom: Math.max(0, parseFloat(cs.paddingBottom) || 0),
      left: Math.max(0, parseFloat(cs.paddingLeft) || 0),
    };
  }
  F.visible = function () {
    const vv = !inFrame && window.visualViewport;
    let w = window.innerWidth, h = window.innerHeight;
    if (vv && vv.width > 0 && vv.height > 0) { w = Math.min(w || vv.width, vv.width); h = Math.min(h || vv.height, vv.height); }
    const ins = insets();
    return {
      w: Math.max(1, w - ins.left - ins.right),
      h: Math.max(1, h - ins.top - ins.bottom),
      inset: ins.bottom,
      insets: ins,
    };
  };
  // A page tells us the shortest height its layout works at (minTall upright, minWide on its side). A screen shorter than that
  // gets a canvas narrower by the same ratio (centred), so the page lays itself out at its full width and at least that height,
  // and the whole picture is drawn at scale k = visible height / that height. A screen tall enough has k = 1 and nothing changes.
  F.setMin = function (minTall, minWide) { F.minTall = minTall; F.minWide = minWide; F.fit(); };
  F.fit = function (cv) {
    canvas = cv || canvas || document.querySelector('canvas');
    if (!canvas || off) return;
    const v = F.visible();
    const need = v.w / v.h < 1.05 ? F.minTall : F.minWide;
    let k = need > 0 && v.h < need ? Math.max(0.5, v.h / need) : 1;
    const ch = k < 1 ? v.h - 8 : v.h; // a shrunk picture also keeps 8 px clear of the bottom edge, so a button drawn right at its bottom is still reachable
    if (k < 1) k = Math.max(0.5, ch / need);
    const cw = Math.floor(v.w * k), ins = v.insets || { top: 0, right: 0, bottom: 0, left: 0 };
    canvas.style.display = 'block';
    if (ins.top || ins.left || ins.right) {
      const extraX = Math.max(0, v.w - cw) / 2;
      canvas.style.margin = ins.top + 'px 0 0 ' + Math.round(ins.left + extraX) + 'px';
    } else {
      canvas.style.margin = '0 auto';
    }
    canvas.style.width = cw + 'px'; canvas.style.height = ch + 'px';
    F.last = Object.assign({}, v, { k });
  };
  // For tests, read only: every control a page is drawing right now, as a box in screen pixels (page units times k, plus the canvas's place).
  // list: boxes { id, x, y, w, h } in the page's own units; rules: the page's rules card ({ open, closeRect }) which covers the rest when open.
  F.report = function (cv, k, list, rules) {
    const r = cv.getBoundingClientRect(), v = F.visible();
    const src = rules && rules.open ? (rules.closeRect ? [{ id: 'rules-close', ...rules.closeRect }] : []) : list;
    return { k, ox: r.left, oy: r.top, canvasW: r.width, canvasH: r.height, visibleW: v.w, visibleH: v.h, rules: !!(rules && rules.open),
      controls: src.map((b) => ({ id: b.id, x: r.left + b.x * k, y: r.top + b.y * k, w: b.w * k, h: b.h * k })) };
  };
  function again() {
    if (busy || !canvas) return;
    busy = true;
    try { F.fit(canvas); } finally { busy = false; }
  }
  function onChange() {
    again();
    clearTimeout(timer); timer = setTimeout(again, 300); // a turned phone reports its new size a moment late
  }
  window.addEventListener('resize', again);
  window.addEventListener('orientationchange', onChange);
  if (window.visualViewport && !inFrame) window.visualViewport.addEventListener('resize', () => { onChange(); window.dispatchEvent(new Event('resize')); });
  window.FIT = F;
  window.__fit = () => ({ k: F.last.k, w: F.last.w, h: F.last.h, inset: F.last.inset, innerH: window.innerHeight, vvH: window.visualViewport ? window.visualViewport.height : null });
  // the page's one canvas (the first on the page) is fitted as soon as this file runs
  { const cv = document.querySelector('canvas'); if (cv) F.fit(cv); }
})();
