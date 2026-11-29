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
export const BUBBLE = Object.freeze({ gap: 16, side: 12, edge: 10, top: 20, pad: 6 });

const bubbleHits = (a, b, pad) => a.x < b.x + b.w + pad && a.x + a.w + pad > b.x && a.y < b.y + b.h + pad && a.y + a.h + pad > b.y;
const bubbleClampX = (x, w, screen) => Math.max(BUBBLE.edge, Math.min(screen.w - w - BUBBLE.edge, x));
const bubbleClampY = (y, h, screen) => Math.max(BUBBLE.top, Math.min(screen.h - h - BUBBLE.edge, y));

/**
 * `box` { x, y, w, h } the bubble where the caller would put it; `head` { x, y, w, h } the speaker's head; `others` the
 * other heads on screen; `screen` { w, h }; `keep` true for a bubble placed beside its speaker on purpose; `things` boxes
 * { x0, x1, y0, y1 } to keep clear of when it can (rule 4). Returns { x, y } (top left).
 */
export function placeBubble(box, head, others, screen, keep = false, things = []) {
  const clear = (things || []).filter(Boolean).map((b) => ({ x: b.x0, y: b.y0, w: b.x1 - b.x0, h: b.y1 - b.y0 }));
  if (clear.length) {
    const p = bubbleTry(box, head, others, screen, keep, clear);
    if (p) return p;
  }
  return bubbleTry(box, head, others, screen, keep, []) || bubbleAbove(box, head, others, screen);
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
