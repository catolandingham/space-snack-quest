/**
 * Where a speech bubble sits (round 9, fix 48; Brian 2026-11-28, his photo of the escape week: "Let's make a plan."
 * tagged Mops, but sitting over Squatch's face with its tail on him; then "let's just check on bubbles in general ... I
 * think they just might need to be moved closer"). One rule, CLAUDE.md rule 10 made exact:
 *   1. Close above the speaker's head: its bottom BUBBLE.gap over the top of his head, centred on it (the tail is
 *      short).
 *   2. Off every other head on screen: if it covers one, it moves beside the speaker's head (the side away from the
 *      other head first), level with it; failing that, as high above both as it must.
 *   3. On screen: kept inside the picture, BUBBLE.edge from its sides.
 *   4. Off the things that matter now (R10, the outside play review 2026-11-28: the first morning's "Floating in space!
 *      It's our favorite song!" covered the TV and the STAY IN HERE poster): the goal's thing and the things the scene
 *      names (`things`, gathered by bridge.js bubbleThingsNow). The places above are tried clear of those first, with
 *      two more above his head shifted left and right, then the free place nearest his head beside the things and heads
 *      in the way; when none is free, rules 1 to 3 alone decide. The line never changes.
 * The older program draws the bubble and its tail (60-frame-draw.js); it asks this for the place when it knows the
 * speaker's head. Bubbles placed beside a speaker on purpose (Isfred and the band at the party, the wall speaker) keep
 * their place unless it covers a head or a named thing (fixer 2 (b), 2026-11-28: the morning's wall speaker covered the
 * TV). Every speaker goes through this rule: bridge.js bubbleHead gives the head of a speaker a beat draws (its
 * speakerBox, or a head-sized box under its speakerAt point).
 */
import { tailPlan } from "./bubble-tail.js";
import { narrowerWraps } from "./bubble-wrap.js";

export const BUBBLE = Object.freeze({ gap: 16, side: 12, edge: 10, top: 20, pad: 6, tag: 24 });

const bubbleHits = (a, b, pad) => a.x < b.x + b.w + pad && a.x + a.w + pad > b.x && a.y < b.y + b.h + pad && a.y + a.h + pad > b.y;
const bubbleClampX = (x, w, screen) => Math.max(BUBBLE.edge, Math.min(screen.w - w - BUBBLE.edge, x));
const bubbleClampY = (y, h, screen) => Math.max(BUBBLE.top, Math.min(screen.h - h - BUBBLE.edge, y));

/**
 * `box` { x, y, w, h } the bubble where the caller would put it; `head` { x, y, w, h } the speaker's head; `others` the
 * other heads on screen; `screen` { w, h }; `keep` true for a bubble placed beside its speaker on purpose; `things` boxes
 * { x0, x1, y0, y1 } to keep clear of when it can (rule 4); `wrap` (Chapter 2 only, see bubbleNarrow) { lines, m, lh, ph } the
 * line as the game wrapped it. Returns { x, y } (top left), plus { w, h, lines } when the same words were wrapped narrower.
 */
export function placeBubble(box, head, others, screen, keep = false, things = [], wrap = null) {
  const list = (things || []).filter(Boolean),
    rect = (b) => ({ x: b.x0, y: b.y0, w: b.x1 - b.x0, h: b.y1 - b.y0, light: b.light }),
    clear = list.map(rect);
  // A scene that marks its faces `hard` (Chapter 2's gas stop, diner and kitchen, src/modules/ch2-bubbles.js) gets rule 4
  // checked on the tail too, and, where no place is clear, the least bad one: faces first, then signs and the goal, then
  // a short tail (bubbleBest).
  // (the speaker's own face is in the list too: it is `head`, whose body the bubble keeps off and whose tag it may touch)
  const same = (b) => Math.abs(b.x0 - head.x) < 1 && Math.abs(b.y0 - head.y) < 1 && Math.abs(b.x1 - head.x - head.w) < 1 && Math.abs(b.y1 - head.y - head.h) < 1;
  if (list.some((b) => b.hard)) {
    const soft = list.filter((b) => !b.hard).map(rect),
      hard = list.filter((b) => b.hard && !same(b)).map(rect),
      at = bubbleBest(box, head, others, screen, keep, soft, hard);
    // Chapter 2 (the only scene that marks faces `hard`, and the only caller that passes `wrap`): a bubble that could only go
    // below its speaker is tried narrower first
    return (wrap && at.y >= head.y + head.h - 1 && bubbleNarrow(box, head, others, screen, keep, soft, hard, wrap)) || at;
  }
  if (clear.length) {
    const p = bubbleTry(box, head, others, screen, keep, clear);
    if (p) return p;
  }
  return bubbleTry(box, head, others, screen, keep, []) || bubbleAbove(box, head, others, screen);
}

/** The overlap area of the bubble `r` (its name tag included) and `q`. */
const bubbleOverlap = (r, q) => Math.max(0, Math.min(r.x + r.w, q.x + q.w) - Math.max(r.x, q.x)) * Math.max(0, Math.min(r.y + r.h, q.y + q.h) - Math.max(r.y, q.y));

/**
 * How bad a place is, as one number whose size says what is wrong: over a face (or the speaker's own head, another head,
 * the goal's box) is the worst, then a bubble far from its speaker, then over a sign or a named thing, then a tail that
 * crosses one, then the distance itself. Small means clean.
 */
export function bubbleCost(p, w, h, head, others, soft, hard, screen) {
  const body = { x: p.x, y: p.y, w, h },
    withTag = { x: p.x, y: p.y - BUBBLE.tag, w, h: h + BUBBLE.tag };
  let cost = 0;
  // (the speaker's own head and every other head, and the whole of each down to his feet when the caller says where they
  // are, `feet`: neither the bubble nor its name tag may cover it)
  const figure = (q) => (q.feet > q.y + q.h ? { x: q.x, y: q.y, w: q.w, h: q.feet - q.y, light: q.light } : q);
  // (a `light` face, one of the pump bots in a crowd, is covered before a bubble flies off across the screen: 8e4, under the 2e5 of a far one)
  for (const q of [head, ...(others || [])].filter(Boolean).map(figure).concat(hard)) cost += bubbleOverlap(withTag, q) > 0 ? (q.light ? 8e4 : 1e7) + bubbleOverlap(withTag, q) : 0;
  for (const q of soft) cost += bubbleOverlap(withTag, q) > 0 ? 1e5 + bubbleOverlap(withTag, q) : 0;
  const hx0 = head.x,
    hx1 = head.x + head.w,
    hy0 = head.y,
    hy1 = head.y + head.h,
    gap = Math.hypot(Math.max(hx0 - (p.x + w), 0, p.x - hx1), Math.max(hy0 - (p.y + h), 0, p.y - hy1));
  // the tail: from the bubble's edge to the head box, as the bubble-tail.js wedge; each sample inside a face or a thing counts
  const pl = tailPlan(body, { x0: hx0, y0: hy0, x1: hx1, y1: hy1 }),
    stop = [...(others || []).filter(Boolean).map(figure), ...hard, ...soft];
  let crossed = 0;
  for (let i = 1; i <= 16; i++) {
    const t = i / 16;
    for (const o of [-10, 0, 10]) {
      const sx = pl.base.x + pl.along.x * o,
        sy = pl.base.y + pl.along.y * o,
        px = sx + (pl.tip.x - sx) * t,
        py = sy + (pl.tip.y - sy) * t;
      if (stop.some((q) => px > q.x - 4 && px < q.x + q.w + 4 && py > q.y - 4 && py < q.y + q.h + 4)) crossed++; // (4 px of margin: the samples are a few px apart)
    }
  }
  cost += crossed ? 3e4 + crossed : 0;
  // (a bubble far from its speaker is worse than one that clips a sign, but not than one over a face)
  cost += gap > 120 && !head.ear ? 2e5 + gap : 0; // (a heard line's tail may run far: it points at the door the voice comes from)
  // below his head, the tail comes up at him: a little worse than beside or above
  cost += p.y + h > hy1 ? 40 : 0;
  return cost + gap + Math.abs(p.x + w / 2 - (hx0 + hx1) / 2) * 0.1;
}

let bestMemo = { key: "", at: null };

/**
 * The cheapest place by bubbleCost: first within reach of the speaker (the places a short tail allows), by a coarse scan
 * and then a finer one round the best; only when nothing there is clean, over the whole screen. The answer is kept while
 * the same inputs come back (a bubble stays where it opened while nobody moves).
 */
function bubbleBest(box, head, others, screen, keep, soft, hard) {
  const w = box.w,
    h = box.h,
    key = JSON.stringify([w, h, head, others, soft, hard, screen, keep]);
  if (bestMemo.key === key) return bestMemo.at;
  const cost = (x, y) => bubbleCost({ x, y }, w, h, head, others, soft, hard, screen),
    xmax = Math.max(BUBBLE.edge, screen.w - w - BUBBLE.edge),
    ymax = Math.max(BUBBLE.top, screen.h - h - BUBBLE.edge);
  let at = null;
  // the place rules 1 to 3 would give is tried first: where it is clean, it stays (Chapter 1's own places)
  const first = bubbleTry(box, head, others, screen, keep, [...soft, ...hard]) || bubbleTry(box, head, others, screen, keep, hard);
  if (first && cost(first.x, first.y) < 1e4) at = first;
  else {
    let best = null;
    const consider = (x, y) => {
      x = Math.max(BUBBLE.edge, Math.min(xmax, x));
      y = Math.max(BUBBLE.top, Math.min(ymax, y));
      const c = cost(x, y);
      (!best || c < best.c) && (best = { x, y, c });
    };
    const scan = (x0, x1, y0, y1) => {
      for (let y = y0; y <= y1; y += 8) for (let x = x0; x <= x1; x += 8) consider(x, y);
      const c0 = { x: best.x, y: best.y };
      for (let y = c0.y - 8; y <= c0.y + 8; y += 2) for (let x = c0.x - 8; x <= c0.x + 8; x += 2) consider(x, y);
    };
    // within reach: the bubble's edge within 80 of the head
    scan(Math.max(BUBBLE.edge, head.x - w - 80), Math.min(xmax, head.x + head.w + 80), Math.max(BUBBLE.top, head.y - h - 80), Math.min(ymax, head.y + head.h + 80));
    best.c >= 1e4 && scan(BUBBLE.edge, xmax, BUBBLE.top, ymax);
    at = { x: best.x, y: best.y };
  }
  bestMemo = { key, at };
  return at;
}

let narrowMemo = { key: "", at: null };

/**
 * The same words wrapped narrower (up to three lines, bubble-wrap.js), the widest that sits above the speaker or beside him
 * clear of every face, sign and thing, with its tail clean (bubbleCost under 3e4), kept on screen. A wrap that leaves one short
 * word alone on its last line is taken only when no other width fits. Returns { x, y, w, h, lines }, or null (it stays below).
 */
function bubbleNarrow(box, head, others, screen, keep, soft, hard, wrap) {
  const key = JSON.stringify([wrap.lines, wrap.lh, wrap.ph, head, others, soft, hard, screen, keep, box.x, box.y]);
  if (narrowMemo.key === key) return narrowMemo.at;
  let at = null;
  const wraps = narrowerWraps(wrap);
  for (const pass of [false, true]) {
    for (const c of wraps) {
      if (c.orphan && !pass) continue;
      const b = { x: box.x, y: box.y, w: c.w, h: c.h },
        p = bubbleTry(b, head, others, screen, keep, [...soft, ...hard]);
      if (p && p.y < head.y + head.h - 1 && bubbleCost(p, c.w, c.h, head, others, soft, hard, screen) < 3e4) {
        at = { x: p.x, y: p.y, w: c.w, h: c.h, lines: c.lines };
        break;
      }
    }
    if (at) break;
  }
  narrowMemo = { key, at };
  return at;
}

/** The first place of rules 1 and 2 clear of every head and of `clear`, or null. */
function bubbleTry(box, head, others, screen, keep, clear) {
  const w = box.w,
    h = box.h,
    all = [head, ...(others || [])].filter(Boolean),
    cx = head.x + head.w / 2,
    free = (p) => ![...all, ...clear].some((q) => bubbleHits({ x: p.x, y: p.y, w, h }, q, BUBBLE.pad)) && p.y >= BUBBLE.top && p.y + h <= screen.h - BUBBLE.edge;
  const tries = [];
  if (keep) tries.push({ x: bubbleClampX(box.x, w, screen), y: bubbleClampY(box.y, h, screen) });
  // 1. close above his head (and, keeping clear of a thing, above it shifted so its tail end still sits over his head)
  tries.push({ x: bubbleClampX(cx - w / 2, w, screen), y: head.y - h - BUBBLE.gap });
  if (clear.length) {
    const k = Math.max(0, w / 2 - 30);
    tries.push({ x: bubbleClampX(cx - w / 2 - k, w, screen), y: head.y - h - BUBBLE.gap }, { x: bubbleClampX(cx - w / 2 + k, w, screen), y: head.y - h - BUBBLE.gap });
  }
  // 2. beside his head, the side away from the nearest other head first, level with it
  const near = (others || []).filter(Boolean).sort((a, b) => Math.abs(a.x + a.w / 2 - cx) - Math.abs(b.x + b.w / 2 - cx))[0];
  const right = { x: head.x + head.w + BUBBLE.side, y: bubbleClampY(head.y + head.h / 2 - h / 2, h, screen) },
    left = { x: head.x - BUBBLE.side - w, y: bubbleClampY(head.y + head.h / 2 - h / 2, h, screen) };
  const sides = near && near.x + near.w / 2 > cx ? [left, right] : [right, left];
  for (const p of sides) p.x >= BUBBLE.edge && p.x + w <= screen.w - BUBBLE.edge && tries.push(p);
  for (const p of tries) if (free(p)) return p;
  if (!clear.length) return null;
  // 4. still on a thing: the free place nearest his head among the edges of the things and heads in the way (left of,
  //    right of, or just above each), so the tail stays short
  const xs = [cx - w / 2, head.x - BUBBLE.side - w, head.x + head.w + BUBBLE.side],
    ys = [head.y - h - BUBBLE.gap, head.y + head.h / 2 - h, head.y + head.h / 2 - h / 2];
  for (const q of [...all, ...clear]) xs.push(q.x - BUBBLE.pad - w, q.x + q.w + BUBBLE.pad), ys.push(q.y - BUBBLE.pad - h, q.y + q.h + BUBBLE.pad);
  const gapTo = (p) => Math.hypot(Math.max(head.x - (p.x + w), 0, p.x - (head.x + head.w)), Math.max(head.y - (p.y + h), 0, p.y - (head.y + head.h)));
  let best = null;
  for (const x0 of xs)
    for (const y0 of ys) {
      const p = { x: bubbleClampX(x0, w, screen), y: bubbleClampY(y0, h, screen) };
      // (never lower than his head: a bubble below it covers the face of a speaker drawn head-forward, as Mops is; a
      // bubble placed beside its speaker on purpose, a wall speaker high on the wall, may go under it: fixer 2 (b))
      free(p) && (keep || p.y + h <= head.y + head.h) && (!best || gapTo(p) < gapTo(best)) && (best = p);
    }
  return best;
}

/** 3. Above every head it would cover, as little higher as it must. */
function bubbleAbove(box, head, others, screen) {
  const w = box.w,
    h = box.h,
    all = [head, ...(others || [])].filter(Boolean),
    cx = head.x + head.w / 2;
  const x = bubbleClampX(cx - w / 2, w, screen);
  let y = head.y - h - BUBBLE.gap;
  for (const q of all) bubbleHits({ x, y, w, h }, q, BUBBLE.pad) && (y = Math.min(y, q.y - h - BUBBLE.gap));
  return { x, y: bubbleClampY(y, h, screen) };
}
