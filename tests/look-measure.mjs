/**
 * Measuring what is really drawn, for the look tests of the side pages (tests/ch2-sidegames-look.mjs, tests/ship-rides-look.mjs).
 * Not a suite. Runs inside the page: wraps the page's own drawing functions and, for one frame, repeats each call on an empty
 * canvas with the same transform and reads its set pixels, so a size or a place is the drawing's own, not a typed box.
 */

/** Installed in the page (or a piece's frame: pass its window). Afterwards w.__drawnNow() resolves to a list of
 *  { fn, x0, y0, x1, y1, w, h, args } in screen pixels, one per call in the next frame. */
export function installMeasure(w, names) {
  let on = false, list = [];
  for (const fn of names) {
    const own = w[fn];
    if (typeof own !== "function" || own.__measured) continue;
    const wrap = function (ctx, ...a) {
      if (on && ctx && ctx.canvas === w.document.querySelector("canvas")) {
        const c = w.document.createElement("canvas");
        c.width = ctx.canvas.width; c.height = ctx.canvas.height;
        const c2 = c.getContext("2d", { willReadFrequently: true });
        c2.setTransform(ctx.getTransform());
        own.call(this, c2, ...a);
        const d = c2.getImageData(0, 0, c.width, c.height).data;
        let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
        // (alpha over 120: the drawing itself, not its soft shadow on the ground)
        for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (d[(y * c.width + x) * 4 + 3] > 120) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
        const r = w.document.querySelector("canvas").getBoundingClientRect(), k = r.width / c.width;
        if (x1 >= 0) list.push({ fn, x0: r.left + x0 * k, y0: r.top + y0 * k, x1: r.left + (x1 + 1) * k, y1: r.top + (y1 + 1) * k, w: (x1 + 1 - x0) * k, h: (y1 + 1 - y0) * k, args: a.filter((v) => typeof v !== "object" && typeof v !== "function") });
      }
      return own.call(this, ctx, ...a);
    };
    wrap.__measured = true;
    w[fn] = wrap;
  }
  // the bubble: where ssBubble put it; its name tag (24 above it, by its left end) is a second box in "tag"
  if (typeof w.ssBubble === "function" && !w.ssBubble.__measured) {
    const own = w.ssBubble;
    w.ssBubble = function (ctx, o) { const b = own(ctx, o); if (on) list.push({ fn: "bubble", x0: b.x, y0: b.y, x1: b.x + b.w, y1: b.y + b.h, w: b.w, h: b.h, text: o.text, tag: { x0: b.x + 14, y0: b.y - 24, x1: b.x + 86, y1: b.y } }); return b; };
    w.ssBubble.__measured = true;
  }
  w.__drawnNow = () => new Promise((res) => w.requestAnimationFrame(() => { list = []; on = true; w.requestAnimationFrame(() => { const l = list; on = false; res(l); }); }));
}

/** Share of the smaller box two boxes have in common (0 = apart). */
export const overlap = (a, b) => {
  const w = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0), h = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0);
  return w > 0 && h > 0 ? (w * h) / Math.min((a.x1 - a.x0) * (a.y1 - a.y0), (b.x1 - b.x0) * (b.y1 - b.y0)) : 0;
};
export const box = (r) => ({ x0: r.x, y0: r.y, x1: r.x + r.w, y1: r.y + r.h });
