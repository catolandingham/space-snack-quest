/**
 * Where a speech bubble sits (round 9, fix 48; Brian 2026-11-28, his photo of the escape week: "Let's make a plan."
 * tagged Mops, but sitting over Squatch's face with its tail on him; then "let's just check on bubbles in general ... I
 * think they just might need to be moved closer"). One rule, CLAUDE.md rule 10 made exact:
 *   1. Close above the speaker's head: its bottom BUBBLE.gap over the top of his head, centred on it (the tail is
 *      short).
 *   2. Off every other head on screen: if it covers one, it moves beside the speaker's head (the side away from the
 *      other head first), level with it; failing that, as high above both as it must.
 *   3. On screen: kept inside the picture, BUBBLE.edge from its sides.
 * The older program draws the bubble and its tail (60-frame-draw.js); it asks this for the place when it knows the
 * speaker's head. Bubbles placed beside a speaker on purpose (Isfred and the band at the party, the wall speaker) keep
 * their place and only step off heads.
 */
export const BUBBLE = Object.freeze({ gap: 16, side: 12, edge: 10, top: 20, pad: 6 });

const bubbleHits = (a, b, pad) => a.x < b.x + b.w + pad && a.x + a.w + pad > b.x && a.y < b.y + b.h + pad && a.y + a.h + pad > b.y;
const bubbleClampX = (x, w, screen) => Math.max(BUBBLE.edge, Math.min(screen.w - w - BUBBLE.edge, x));
const bubbleClampY = (y, h, screen) => Math.max(BUBBLE.top, Math.min(screen.h - h - BUBBLE.edge, y));

/**
 * `box` { x, y, w, h } the bubble where the caller would put it; `head` { x, y, w, h } the speaker's head; `others` the
 * other heads on screen; `screen` { w, h }; `keep` true for a bubble placed beside its speaker on purpose. Returns
 * { x, y } (top left).
 */
export function placeBubble(box, head, others, screen, keep = false) {
  const w = box.w,
    h = box.h,
    all = [head, ...(others || [])].filter(Boolean),
    cx = head.x + head.w / 2,
    free = (p) => !all.some((q) => bubbleHits({ x: p.x, y: p.y, w, h }, q, BUBBLE.pad)) && p.y >= BUBBLE.top && p.y + h <= screen.h - BUBBLE.edge;
  const tries = [];
  if (keep) tries.push({ x: bubbleClampX(box.x, w, screen), y: bubbleClampY(box.y, h, screen) });
  // 1. close above his head
  tries.push({ x: bubbleClampX(cx - w / 2, w, screen), y: head.y - h - BUBBLE.gap });
  // 2. beside his head, the side away from the nearest other head first, level with it
  const near = (others || []).filter(Boolean).sort((a, b) => Math.abs(a.x + a.w / 2 - cx) - Math.abs(b.x + b.w / 2 - cx))[0];
  const right = { x: head.x + head.w + BUBBLE.side, y: bubbleClampY(head.y + head.h / 2 - h / 2, h, screen) },
    left = { x: head.x - BUBBLE.side - w, y: bubbleClampY(head.y + head.h / 2 - h / 2, h, screen) };
  const sides = near && near.x + near.w / 2 > cx ? [left, right] : [right, left];
  for (const p of sides) p.x >= BUBBLE.edge && p.x + w <= screen.w - BUBBLE.edge && tries.push(p);
  for (const p of tries) if (free(p)) return p;
  // 3. above every head it would cover, as little higher as it must
  const x = bubbleClampX(cx - w / 2, w, screen);
  let y = head.y - h - BUBBLE.gap;
  for (const q of all) bubbleHits({ x, y, w, h }, q, BUBBLE.pad) && (y = Math.min(y, q.y - h - BUBBLE.gap));
  return { x, y: bubbleClampY(y, h, screen) };
}
