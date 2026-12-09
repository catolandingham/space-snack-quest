/**
 * Mops's beard after the snip is the engine's own beard at half length (Brian 2026-12-08, "1) A", mockup
 * A-half-length.png): read from the game's real pixels in the vent room after the snip. Three frames of the same moment,
 * the only change being how the engine is asked to draw his beard: none (N), the long beard (L) and as the game draws it
 * now (H). The beard is where a frame differs from N.
 *   - H has a beard, and it shows only where the long beard shows (same layering: behind the shirt and the head)
 *   - it starts where the long beard does, below his mouth, and the smile's pixels are untouched
 *   - from the chin line to its ragged tip it is about half the long beard's length
 *   - its dark outline is as thick as the long beard's
 *   - Mops is drawn once (no separate tuft over him)
 * The cut itself (Brian 2026-12-08: "It's hard to see when he's behind desk"; "He'll step out in front of the desk for
 * it"; "He bites it off"), played from pickup:snip and read from the real pixels:
 *   - from the stroke to the hug Mops stands in front of the desk, the desk never painted over him, all of him in the
 *     picture, clear of Squatch, the caddy and the toy box
 *   - his head goes down at the bite (his top edge drops)
 *   - his beard is the long beard just before the chomp and about half of it after
 *   - the cut half drops from the bite into his hoof: it ends low on his front, under his chin, inside his own outline
 *   node tests/beard-trim-half.mjs
 */
import { startGame } from "./game-page.mjs";

const g = await startGame({ port: 9986, name: "beard-trim-half" });
// (the engine's handed-over functions are frozen; this page leaves that one object unfrozen so the test can wrap drawMopsOn)
const unfrozen = (page) => page.evaluateOnNewDocument(() => {
  const freeze = Object.freeze;
  Object.freeze = (o) => (o && typeof o.drawMopsOn === "function" ? o : freeze(o));
});
const { page, errors } = await g.open("?beat=pickup:ventout", { width: 390, height: 844 }, unfrozen);
await page.evaluate(() => window.__ss.lockedReady);
const r = await page.evaluate(() => {
  const ss = window.__ss,
    e = window.SSQ.engine(),
    L = () => e.get("ch1Pickup"),
    cv = document.querySelector("canvas"),
    cx = cv.getContext("2d");
  for (let i = 0; i < 12; i++) ss.tick(0.05);
  const real = e.drawMopsOn;
  let mode = "",
    calls = [];
  // the vent room draws Mops through the engine's drawMopsOn: record each call and, for N and L, change only the beard
  e.drawMopsOn = (ctx, x, y, k, o) => {
    ctx === cx && calls.push({ x, y, k, f: (o && o.f) || 1, o: { ...(o || {}) } });
    const opts = mode === "N" ? { ...o, noBeard: true, beardLen: 1 } : mode === "L" ? { ...o, noBeard: false, beardLen: 1 } : o;
    return real(ctx, x, y, k, opts);
  };
  const frame = (m) => ((mode = m), (calls = []), ss.drawFrame(), { px: cx.getImageData(0, 0, cv.width, cv.height).data, calls });
  const N = frame("N"),
    Lg = frame("L"),
    H = frame("");
  e.drawMopsOn = real;
  const W = cv.width,
    Hh = cv.height,
    mo = H.calls.filter((c) => c.k > 0.5), allCalls = H.calls.length;
  const dif = (A, B, i) => Math.abs(A[i] - B[i]) + Math.abs(A[i + 1] - B[i + 1]) + Math.abs(A[i + 2] - B[i + 2]) > 24;
  const box = (A) => {
    let n = 0,
      x0 = W,
      x1 = 0,
      y0 = Hh,
      y1 = 0;
    const mask = new Uint8Array(W * Hh);
    for (let k = 0; k < W * Hh; k++)
      if (dif(A.px, N.px, k * 4)) {
        mask[k] = 1;
        n++;
        const x = k % W,
          y = (k / W) | 0;
        (x0 = Math.min(x0, x)), (x1 = Math.max(x1, x)), (y0 = Math.min(y0, y)), (y1 = Math.max(y1, y));
      }
    return { n, x0, x1, y0, y1, mask };
  };
  const bl = box(Lg),
    bh = box(H);
  let outside = 0;
  // the long beard's area: each row filled between its first and last beard pixel, one pixel wider (its white can match
  // a pale wall behind it, so the bare difference has holes)
  const span = [];
  for (let y = bl.y0; y <= bl.y1; y++) {
    let a = W,
      z = -1;
    for (let x = bl.x0; x <= bl.x1; x++) bl.mask[y * W + x] && ((a = Math.min(a, x)), (z = Math.max(z, x)));
    span[y] = [a - 1, z + 1];
  }
  const inLong = (x, y) => [y - 1, y, y + 1].some((q) => span[q] && x >= span[q][0] && x <= span[q][1]);
  const outAt = [];
  for (let k = 0; k < W * Hh; k++) bh.mask[k] && !inLong(k % W, (k / W) | 0) && (outside++, outAt.length < 20 && outAt.push([k % W, (k / W) | 0]));
  const m = mo[0] || { x: 0, y: 0, k: 1, f: 1, o: {} };
  // his smile (60-frame-draw.js: from (19.5, -25) to (23.2, -24.8) through (21.3, -23.4), his units, feet at 0)
  const mx0 = Math.round(m.x + m.f * 19 * m.k),
    mx1 = Math.round(m.x + m.f * 23.7 * m.k),
    my0 = Math.round(m.y - 25.6 * m.k),
    my1 = Math.round(m.y - 22.9 * m.k);
  let mouthChanged = 0,
    mouthInk = 0;
  for (let y = my0; y <= my1; y++)
    for (let x = Math.min(mx0, mx1); x <= Math.max(mx0, mx1); x++) {
      const i = (y * W + x) * 4;
      dif(H.px, Lg.px, i) && mouthChanged++;
      H.px[i] < 60 && H.px[i + 1] < 60 && mouthInk++;
    }
  // the outline's thickness: the dark run at the beard's outer edge, on the row a third of the way down H's beard
  const ink = (P, x, y) => P[(y * W + x) * 4] < 70 && P[(y * W + x) * 4 + 1] < 70 && P[(y * W + x) * 4 + 2] < 90;
  const edge = (P, b, y) => {
    let best = 0,
      run = 0;
    for (let x = b.x0 - 2; x <= b.x1 + 2; x++) (run = ink(P, x, y) ? run + 1 : 0), (best = Math.max(best, run));
    // the edge run: the first dark run met coming in from the side away from his body
    const dir = m.f < 0 ? 1 : -1,
      from = m.f < 0 ? b.x0 - 2 : b.x1 + 2;
    let x = from,
      w = 0;
    while (!ink(P, x, y) && Math.abs(x - from) < b.x1 - b.x0 + 4) x += dir;
    while (ink(P, x, y)) (w++, (x += dir));
    return w;
  };
  const row = Math.round(bh.y0 + (bh.y1 - bh.y0) / 3);
  return {
    step: L().step,
    snipped: !!L().snipped,
    look: window.SSQ.mopsBeardLook(),
    mops: mo.map((c) => ({ x: c.x, y: c.y, k: +c.k.toFixed(3), f: c.f, beardLen: c.o.beardLen, noBeard: !!c.o.noBeard })),
    L: { n: bl.n, x0: bl.x0, x1: bl.x1, y0: bl.y0, y1: bl.y1 },
    H: { n: bh.n, x0: bh.x0, x1: bh.x1, y0: bh.y0, y1: bh.y1 },
    outside, outAt,
    mouth: { y: my1, changed: mouthChanged, ink: mouthInk },
    chin: m.y - 25 * m.k,
    outline: { L: edge(Lg.px, bl, row), H: edge(H.px, bh, row) },
    face: window.SSQ.mopsFaceSnipped(), allCalls,
  };
});

g.check("after the snip, in the vent room, the game asks the engine for its own beard at half length", r.snipped && r.look && r.look.beardLen === 0.5 && !r.look.noBeard, r.look);
g.check("Mops is drawn once, by the engine, with beardLen 0.5 (no tuft drawn over him)", r.mops.length === 1 && r.mops[0].beardLen === 0.5 && !r.mops[0].noBeard, r.mops);
g.check("his trimmed beard is drawn: real pixels where the beardless Mops has none", r.H.n > 200, r.H);
g.check("it shows only where the long beard shows (behind his shirt and head, as the long beard is)", r.outside <= Math.max(4, r.H.n * 0.02), { outside: r.outside, n: r.H.n, at: r.outAt });
g.check("it starts where the long beard starts, under his head and mouth (the old tuft started higher, over his smile)", Math.abs(r.H.y0 - r.L.y0) <= 2, { H: r.H.y0, L: r.L.y0 });
g.check("his smile shows as it does with the long beard: no pixel of his mouth changes", r.mouth.changed === 0 && r.mouth.ink > 0, r.mouth);
const ratio = (r.H.y1 - r.chin) / (r.L.y1 - r.chin);
console.log("measured", JSON.stringify({ mops: r.mops[0], long: r.L, trimmed: r.H, chin: Math.round(r.chin), ratio: +ratio.toFixed(3), outline: r.outline }));
g.check("from the chin line to its ragged tip it is about half the long beard's length (0.42 to 0.58)", ratio >= 0.42 && ratio <= 0.58, { ratio: +ratio.toFixed(3), H: r.H, L: r.L, chin: r.chin });
g.check("its ragged tip keeps the long beard's width (same tip, not a squeezed one)", Math.abs(r.H.x1 - r.H.x0 - (r.L.x1 - r.L.x0)) <= 3, { H: r.H.x1 - r.H.x0, L: r.L.x1 - r.L.x0 });
g.check("its outline is as thick as the long beard's", r.outline.H > 0 && Math.abs(r.outline.H - r.outline.L) <= 1, r.outline);
g.check("the HUD's Mops face shows the snipped beard", r.face === true, r.face);
g.check("no page errors", errors.length === 0, errors);

// ---------- the cut, played from its start (pickup:snip) ----------
const cut = await g.open("?beat=pickup:snip", { width: 390, height: 844 }, unfrozen);
await cut.page.evaluate(() => window.__ss.lockedReady);
const c = await cut.page.evaluate(() => {
  const ss = window.__ss,
    n = ss.op,
    e = window.SSQ.engine(),
    B = window.SSQ.beat("ch1-pickup"),
    P = B.place.PK_VENT,
    PL = B.place.PK_PACE.lower,
    S = () => n.ch1Pickup,
    cv = document.querySelector("canvas"),
    cx = cv.getContext("2d"),
    W = cv.width,
    Hh = cv.height;
  const real = e.drawMopsOn;
  let mode = "",
    calls = [];
  e.drawMopsOn = (ctx, x, y, k, o) => {
    ctx === cx && calls.push({ x, y, k, o: { ...(o || {}) } });
    return real(ctx, x, y, k, mode === "N" ? { ...o, noBeard: true, beardLen: 1 } : mode === "L" ? { ...o, beardLen: 1 } : o);
  };
  const grab = (m = "") => ((mode = m), (calls = []), ss.drawFrame(), { px: cx.getImageData(0, 0, W, Hh).data, calls, drew: B.debug().drew || {} });
  const dif = (A, Bp, i) => Math.abs(A[i] - Bp[i]) + Math.abs(A[i + 1] - Bp[i + 1]) + Math.abs(A[i + 2] - Bp[i + 2]) > 24;
  const box = (A, Bp) => {
    let n0 = 0,
      x0 = W,
      x1 = -1,
      y0 = Hh,
      y1 = -1;
    for (let k = 0; k < W * Hh; k++)
      if (dif(A, Bp, k * 4)) {
        n0++;
        const x = k % W,
          y = (k / W) | 0;
        (x0 = Math.min(x0, x)), (x1 = Math.max(x1, x)), (y0 = Math.min(y0, y)), (y1 = Math.max(y1, y));
      }
    return { n: n0, x0, x1, y0, y1 };
  };
  // Mops as the frame shows him (the frame minus the same frame without him), and Mops drawn alone with the same call
  const without = (who, fn) => {
    const key = who === "mops" ? "moPose" : "sqPose",
      was = e.get(key);
    e.set(key, "hidden");
    const r = fn();
    e.set(key, was);
    return r;
  };
  // his tears: separate blobs of the tear's blue (#7cc4ff) where the frame differs from the frame without him
  const tearBlobs = (A, Bp) => {
    const blue = new Uint8Array(W * Hh);
    for (let k = 0; k < W * Hh; k++) {
      const i = k * 4;
      blue[k] = dif(A, Bp, i) && Math.abs(A[i] - 124) + Math.abs(A[i + 1] - 196) + Math.abs(A[i + 2] - 255) < 60 ? 1 : 0;
    }
    let blobs = 0;
    const sizes = [];
    for (let k = 0; k < W * Hh; k++)
      if (blue[k]) {
        let size = 0;
        const stack = [k];
        blue[k] = 0;
        while (stack.length) {
          const q = stack.pop(),
            x = q % W;
          size++;
          for (const d of [q - 1, q + 1, q - W, q + W, q - W - 1, q - W + 1, q + W - 1, q + W + 1])
            if (d >= 0 && d < W * Hh && Math.abs((d % W) - x) <= 1 && blue[d]) (blue[d] = 0), stack.push(d);
        }
        size >= 4 && (blobs++, sizes.push(size));
      }
    return { blobs, sizes };
  };
  const mopsNow = () => {
    const on = grab(),
      off = without("mops", () => grab()),
      sqOff = without("sq", () => grab()),
      call = on.calls.find((q) => q.k > 0.5),
      alone = document.createElement("canvas");
    alone.width = W;
    alone.height = Hh;
    const ac = alone.getContext("2d");
    real(ac, call.x, call.y, call.k, call.o);
    const ad = ac.getImageData(0, 0, W, Hh).data;
    let drawn = 0,
      shown = 0;
    for (let k = 0; k < W * Hh; k++) if (ad[k * 4 + 3] > 200) (drawn++, dif(on.px, off.px, k * 4) && shown++);
    return { mo: box(on.px, off.px), sq: box(on.px, sqOff.px), tears: tearBlobs(on.px, off.px), drawn, shown, call: { x: call.x, y: call.y, k: call.k, headDrop: call.o.headDrop || 0 }, deskOver: (on.drew.deskOver || []).slice(), sm: on.drew.snipMoment || null };
  };
  // the beard: where the frame with his beard differs from the frame without it (N); L is the long beard in the same pose
  const beardNow = () => {
    const N = grab("N"),
      Lg = grab("L"),
      H = grab(""),
      call = H.calls.find((q) => q.k > 0.5);
    mode = "";
    const bh = box(H.px, N.px),
      bl = box(Lg.px, N.px),
      chin = call.y + (-25 + (call.o.headDrop || 0)) * call.k;
    return { H: bh, L: bl, chin, ratio: +((bh.y1 - chin) / (bl.y1 - chin)).toFixed(3) };
  };
  // the cut half: the frame with it minus the frame without it
  const pieceNow = () => {
    const on = grab(),
      was = S().held;
    S().held = false;
    const off = grab();
    S().held = was;
    return box(on.px, off.px);
  };
  const tick = () => ss.tick(0.05);
  const out = { frames: [], walkOut: null };
  let trace = null;
  const until = (ok, max = 600) => {
    for (let i = 0; i < max && !ok(); i++) (n.cur && S().step === "snipped" && !S().held ? ((n.bt = 1), ss.opTap()) : 0, tick(), trace && trace());
    return ok();
  };
  // he walks out from behind the desk, round its left end (played from the cut's first frame: every frame's feet)
  ((n.q = []), (n.cur = null), B.jump("snip"));
  out.start = { mops: { x: n.mo.x, y: n.mo.y }, step: S().step };
  out.walkOut = [];
  out.walkTears = 0;
  let midWalk = null;
  trace = () => {
    out.walkOut.push({ mo: [Math.round(n.mo.x), Math.round(n.mo.y)], sq: [Math.round(n.sq.x), Math.round(n.sq.y)] });
    if (out.walkOut.length % 6 === 0 && S().strokeAt == null) {
      const f = mopsNow();
      out.walkTears = Math.max(out.walkTears, f.tears.blobs);
      out.walkOut.length === 12 && (midWalk = f.tears);
    }
  };
  until(() => S().strokeAt != null);
  trace = null;
  out.midWalk = midWalk;
  out.arrived = { ...mopsNow(), step: S().step, place: { mops: { x: n.mo.x, y: n.mo.y }, sq: { x: n.sq.x, y: n.sq.y } } };
  // the stroke (head bowed, beard swaying)
  until(() => e.time() - S().strokeAt > 1);
  out.stroke = { ...mopsNow(), beard: beardNow(), step: S().step };
  // the bite: his head down, just before the chomp
  until(() => S().step === "tosnip" && e.time() - S().cutAt >= PL - 0.12);
  out.down = { ...mopsNow(), beard: beardNow(), step: S().step };
  // the chomp
  until(() => S().step === "snipped");
  out.chomp = { ...mopsNow(), piece: pieceNow(), step: S().step };
  // a moment later: his head up, the half beard, the cut half in his hoof
  until(() => S().step === "snipped" && e.time() - S().chompAt >= 1.2);
  out.after = { ...mopsNow(), beard: beardNow(), piece: pieceNow(), step: S().step, said: n.cur && n.cur.b ? n.cur.b.text : "" };
  // "Take it. You need it more." and on through the hug
  until(() => !!(n.cur && n.cur.b && n.cur.b.text === "Take it. You need it more."));
  out.take = { ...mopsNow(), held: !!S().held };
  out.hugLog = [];
  for (let i = 0; i < 400 && !S().hug; i++) (out.hugLog.push(S().step + (n.cur ? "*" : "") + Math.round(n.sq.x)), n.cur && ((n.bt = 1), ss.opTap()), tick());
  out.hug = { ...mopsNow(), hug: !!S().hug };
  // the walk back after the dress-up talk, round the desk's end again
  out.walkBack = [];
  for (let i = 0; i < 800 && S().step !== "horns"; i++) (n.cur && ((n.bt = 1), ss.opTap()), tick(), out.walkBack.push({ mo: [Math.round(n.mo.x), Math.round(n.mo.y)], sq: [Math.round(n.sq.x), Math.round(n.sq.y)] }));
  out.back = { step: S().step, mo: [n.mo.x, n.mo.y], sq: [n.sq.x, n.sq.y] };
  e.drawMopsOn = real;
  out.P = { cutMops: P.cutMops, cutSq: P.cutSq, caddy: P.caddy, desk: window.SSQ.VENT_BASELINES ? window.SSQ.VENT_BASELINES.desk : null };
  return out;
});
// The desk's footprint for a walk (room-model.js VENT_BASELINES.desk: x 552 to 930, its `back` line 598): feet between
// x 552 and 930 must be either on the floor behind it (no lower than where Mops stands there, mopsTo y 520) or in front of
// it (below its back line). Feet in between are walking through the desk. (Taken literally, "from the desk's top to its
// back line" would include his own place behind the desk, y 520, where the story has him stand.)
const DESK = { x0: 552, x1: 930, behind: 520, back: 598 };
const throughDesk = (p) => p[0] >= DESK.x0 && p[0] <= DESK.x1 && p[1] > DESK.behind + 2 && p[1] < DESK.back;
const DESK_BACK = 598, // room-model.js VENT_BASELINES.desk.back: feet above it are behind the desk
  CADDY = { x0: 448, y0: 476, x1: 524, y1: 512 },
  TOYS = { x0: 200, y0: 380, x1: 320, y1: 466 };
const apart = (a, b) => a.x1 < b.x0 || b.x1 < a.x0 || a.y1 < b.y0 || b.y1 < a.y0;
const inFront = (f) => f && f.call.y > DESK_BACK && !f.deskOver.some((q) => q.over && q.over.includes("mops")) && f.shown >= f.drawn * 0.9;
console.log("cut", JSON.stringify({ start: c.start, arrived: { place: c.arrived.place, mo: c.arrived.mo, sq: c.arrived.sq, shown: c.arrived.shown, drawn: c.arrived.drawn }, top: { arrived: c.arrived.mo.y0, stroke: c.stroke.mo.y0, down: c.down.mo.y0, after: c.after.mo.y0 }, beard: { stroke: c.stroke.beard.ratio, down: c.down.beard.ratio, after: c.after.beard.ratio }, piece: { chomp: c.chomp.piece, after: c.after.piece } }));
const outBad = c.walkOut.filter((q) => throughDesk(q.mo) || throughDesk(q.sq)),
  backBad = c.walkBack.filter((q) => throughDesk(q.mo) || throughDesk(q.sq));
console.log("walks", JSON.stringify({ out: c.walkOut.filter((_, i) => i % 6 === 0), back: c.walkBack.filter((_, i) => i % 8 === 0) }));
g.check("the walk out goes round the desk's left end: at no frame are Mops's or Squatch's feet inside the desk", c.walkOut.length > 20 && outBad.length === 0, { frames: c.walkOut.length, bad: outBad.slice(0, 6) });
g.check("the walk back goes round it too, and ends where the story had them (Mops behind the desk, Squatch on the floor strip)", c.walkBack.length > 20 && backBad.length === 0 && c.back.step === "horns" && c.back.mo[0] === 660 && c.back.mo[1] === 520 && c.back.sq[0] === 540 && c.back.sq[1] === 466, { frames: c.walkBack.length, bad: backBad.slice(0, 6), end: c.back });
for (const [name, f] of [["the stroke", c.stroke], ["the head down", c.down], ["the chomp", c.chomp], ["the cut half in his hoof", c.after]])
  g.check(`${name}: exactly one tear shows at his eye (one blob of the tear's blue)`, f.tears.blobs === 1, f.tears);
g.check("no tear while he walks out, and it is gone by \"Take it.\" and the hug", c.walkTears === 0 && c.take.tears.blobs === 0 && c.hug.tears.blobs === 0, { walk: c.walkTears, take: c.take.tears, hug: c.hug.tears });
g.check("the cut starts with Mops behind the desk and he walks out in front of it", c.start.mops.y < DESK_BACK && c.arrived.call.y > DESK_BACK, { start: c.start, arrived: c.arrived.call });
for (const [name, f] of [["the stroke", c.stroke], ["the head down", c.down], ["the chomp", c.chomp], ["the cut half in his hoof", c.after], ["Take it", c.take], ["the hug", c.hug]])
  g.check(`${name}: Mops is in front of the desk, not covered by it (at least 90% of his own pixels show)`, inFront(f), { y: f.call.y, deskOver: f.deskOver, shown: f.shown, drawn: f.drawn });
g.check("during the cut all of Mops and Squatch is in the picture, clear of each other, the caddy and the toy box", [c.stroke, c.down, c.after].every((f) => f.mo.x0 > 0 && f.mo.x1 < 959 && f.mo.y1 < 639 && f.sq.x0 > 0 && f.sq.y1 < 639 && apart(f.mo, f.sq) && apart(f.mo, CADDY) && apart(f.sq, CADDY) && apart(f.mo, TOYS) && apart(f.sq, TOYS)), { mo: c.stroke.mo, sq: c.stroke.sq, down: c.down.mo, after: c.after.mo });
g.check("as he strokes it his head is bowed a little (his top edge lower than when he arrived)", c.stroke.mo.y0 - c.arrived.mo.y0 >= 8, { arrived: c.arrived.mo.y0, stroke: c.stroke.mo.y0 });
g.check("at the bite his head goes down to the beard (his top edge at least 30 pixels lower than when he arrived)", c.down.mo.y0 - c.arrived.mo.y0 >= 30 && c.down.call.headDrop >= 9, { arrived: c.arrived.mo.y0, down: c.down.mo.y0, headDrop: c.down.call.headDrop });
g.check("after the chomp his head comes back up", Math.abs(c.after.mo.y0 - c.arrived.mo.y0) <= 3, { arrived: c.arrived.mo.y0, after: c.after.mo.y0 });
g.check("before the chomp his beard is the long beard (same pixels as the long beard, stroking and head down)", [c.stroke, c.down].every((f) => f.beard.H.n > 200 && f.beard.H.y1 === f.beard.L.y1 && f.beard.H.n === f.beard.L.n), { stroke: c.stroke.beard, down: c.down.beard });
g.check("after the chomp his beard is about half the long beard (0.42 to 0.58 from the chin)", c.after.beard.ratio >= 0.42 && c.after.beard.ratio <= 0.58, c.after.beard);
g.check("at the chomp the cut half appears, and drops (it ends lower than it starts)", c.chomp.piece.n > 40 && c.after.piece.n > 40 && c.after.piece.y1 > c.chomp.piece.y1, { chomp: c.chomp.piece, after: c.after.piece });
const hoofOk = (() => {
  const p = c.after.piece,
    m = c.after.mo,
    chin = c.after.beard.chin;
  return p.x0 >= m.x0 && p.x1 <= m.x1 && p.y0 > chin && p.y1 <= m.y1 && p.y1 > m.y0 + (m.y1 - m.y0) * 0.7 && apart(p, c.after.sq);
})();
g.check("the cut half rests in his hoof: inside his own outline, below his chin, low on his front, not on Squatch", hoofOk, { piece: c.after.piece, mops: c.after.mo, chin: c.after.beard.chin });
g.check("he holds it as he says \"Take it. You need it more.\"", c.take.held === true, c.take.held);
g.check("then the hug, still in front of the desk", c.hug.hug === true, c.hugLog.filter((_, i) => i % 5 === 0).join(" "));
g.check("no page errors in the cut", cut.errors.length === 0, cut.errors);
await g.finish("beard-trim-half");
