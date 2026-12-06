/**
 * The band's line when the dance starts (Brian 2026-11-30: "when you start the dance, it should say Storm Stop Slovenia").
 * His dance starts Stormtop-Sylvania (party-band-order.js), and the dance is a full-screen view, so the hall's bubble for
 * the band's shout is hidden under it. Here the band's own approved line, party-lines.js "band-song" ("Stormtop-vania
 * 1-2-3-4-5!", word for word), is drawn in the dance view over the band at the back, in the hall's sung-bubble look (pink,
 * two notes), for as long as the hall keeps an overheard line up (the engine's ambient rule: 1.4 s plus 0.035 s a letter),
 * from the moment the dance opens. One bubble; nothing else is said with it. The bubble at the band's own start stays gone
 * (PR #138: Funky Chunk has no words).
 * Placed above the band, clear of the row of marks at the top; on a screen where that does not fit (wide and short), beside
 * the band on the right, as the hall's band bubble sits (party.js bubbleBeside).
 */
import { partyLine } from "./party-lines.js";
import { danceBand } from "./party-dance.js";
import { drawBubbleTail } from "./bubble-tail.js";

const INK = "#1e2430",
  SONG_FILL = "#ffe3f1",
  NOTE = "#ff5fa8";

/** Seconds the band's line stays up from the dance's start (the engine's rule for an overheard line). */
export const danceBandLineSeconds = () => 1.4 + partyLine("band-song").length * 0.035;

/** Where the row of marks at the top of the dance ends (party-dance-art.js drawMarks), so the bubble keeps below it. */
function marksBottom(w, h) {
  const gap = Math.min(40, (w - 150) / 8);
  return Math.max(86, h * 0.105) + gap * 0.36 + 4;
}

/** Where the bubble goes on a `w` x `h` dance, and the band's middle head it points to (tests). */
export function danceBandLineAt(ctx, w, h) {
  const B = danceBand(w, h),
    size = Math.max(18, Math.min(28, Math.round(Math.min(w, h) * 0.05))),
    text = partyLine("band-song");
  ctx.save();
  ctx.font = `800 ${size}px system-ui, -apple-system, sans-serif`;
  const words = text.split(" "),
    lines = [];
  let cur = "";
  for (const wd of words) {
    const t = cur ? cur + " " + wd : wd;
    if (cur && ctx.measureText(t).width > w - 64) (lines.push(cur), (cur = wd));
    else cur = t;
  }
  cur && lines.push(cur);
  const tw = Math.max(...lines.map((l) => ctx.measureText(l).width));
  ctx.restore();
  const bw = Math.max(110, tw + 44),
    bh = lines.length * (size + 6) + 32,
    headTop = B.feet - B.tall,
    head = { x0: B.xs[1] - B.tall * 0.12, x1: B.xs[1] + B.tall * 0.12, y0: headTop, y1: headTop + B.tall * 0.22 },
    top = marksBottom(w, h) + 8;
  let x = Math.max(10, Math.min(w - bw - 10, B.xs[1] - bw / 2)),
    y = headTop - 22 - bh,
    target = head;
  if (y < top) {
    // beside the band, on the right, level with their heads (as in the hall)
    const right = B.xs[2] + B.tall * 0.3 + 18;
    if (right + bw <= w - 10) {
      x = right;
      y = Math.max(top, headTop);
      target = { x0: B.xs[2] - B.tall * 0.12, x1: B.xs[2] + B.tall * 0.12, y0: headTop, y1: headTop + B.tall * 0.22 };
    } else y = top;
  }
  return { x, y, w: bw, h: bh, size, lines, target };
}

/**
 * Draws the band's line over the dance `d` (party-dance.js) while it is up: from the dance opening (d.t 0) for
 * danceBandLineSeconds(), fading over its last 0.3 s. Returns what it drew ({ text, box, target, alpha }) or null.
 */
export function drawDanceBandLine(ctx, w, h, d) {
  const t = d ? d.t || 0 : 0,
    end = danceBandLineSeconds();
  if (!d || d.over || t >= end) return null;
  const at = danceBandLineAt(ctx, w, h),
    alpha = Math.max(0, Math.min(1, (end - t) / 0.3));
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.beginPath();
  ctx.roundRect(at.x, at.y, at.w, at.h, 26);
  ctx.fillStyle = SONG_FILL;
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = INK;
  ctx.stroke();
  const tail = drawBubbleTail(ctx, { x: at.x, y: at.y, w: at.w, h: at.h }, at.target, "speech", SONG_FILL, INK, 4);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "700 22px system-ui, -apple-system, sans-serif";
  ctx.fillStyle = NOTE;
  ctx.fillText("♪", at.x + 4, at.y + 4);
  ctx.fillText("♫", at.x + at.w - 4, at.y + at.h - 2);
  ctx.font = `800 ${at.size}px system-ui, -apple-system, sans-serif`;
  ctx.fillStyle = INK;
  at.lines.forEach((l, i) => ctx.fillText(l, at.x + at.w / 2, at.y + 16 + at.size / 2 + i * (at.size + 6)));
  ctx.restore();
  return { text: partyLine("band-song"), box: { x: at.x, y: at.y, w: at.w, h: at.h }, target: at.target, tail, alpha };
}
