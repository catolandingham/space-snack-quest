/**
 * Where a dance's stars go (Brian 2026-11-28, Snack Quest Chat, his pick B1): each scored "+N" star flies from where
 * it was won up into the star count at the top left, and the count ticks up as it lands. The dance's close-up
 * covers the page's own star count, so the count is drawn again here at the real place of the page's (#ss-stars),
 * and it shows the stars that have landed, not the ones still flying. No words of its own. Screen pixels.
 */
import { plus } from "./party-dance-art.js";
import { danceSquatch, onScreen, spotStanding } from "./party-dance.js";

/** Seconds a "+N" takes to fly to the count. */
export const FLY_SECONDS = 1;
const INK = "#1e2430";

/** Over his head on him standing straight (where the routine's bonus starts its flight). */
export function bonusStanding(w, h) {
  const at = danceSquatch(w, h, null);
  return { ...onScreen({ ...at, rot: 0 }, 0, -66), size: Math.max(40, at.scale * 7) };
}
/** The page's star count as a number (0 when there is none). */
function pageStars() {
  const el = typeof document !== "undefined" && document.getElementById("ss-stars"),
    m = el && /\d+/.exec(el.textContent || "");
  return m ? +m[0] : 0;
}
/** Where the count sits on a `w` x `h` screen: the page's own pill when it shows, else the top left. */
export function starCountAt(w, h) {
  const el = typeof document !== "undefined" && document.getElementById("ss-stars"),
    r = el && el.getBoundingClientRect();
  return r && r.width > 0 ? { x: r.left, y: r.top, w: r.width, h: r.height } : { x: 64, y: 8, w: 70, h: 28 };
}
/** A routine's stars (`d.shown` is the count as the player has seen it land; set once, from the page). */
export function flyStars(d, kind, spot, stars) {
  if (d.shown === undefined) d.shown = pageStars() - stars; // the page already has these stars
  (d.fly || (d.fly = [])).push({ kind, spot, stars, t: kind === "bonus" ? -0.25 : 0 });
}
/** Starts the count at what the page shows (before anything is won). */
export function startShown(d) {
  d.shown === undefined && (d.shown = pageStars());
}
/** One frame: the flights go on; a "+N" that reaches the count adds its stars to what is shown. */
export function tickStars(d, dt) {
  const keep = [];
  for (const f of d.fly || []) {
    f.t += dt;
    f.t >= FLY_SECONDS ? ((d.shown = (d.shown || 0) + f.stars), (d.landAt = d.t || 0)) : keep.push(f);
  }
  d.fly = keep;
}
/** Draws the count (always) and the "+N" flights over the dance. Returns what it drew: { shown, flying } (tests). */
export function drawDanceStars(ctx, w, h, d) {
  if (!d) return null;
  const c = starCountAt(w, h),
    to = { x: c.x + c.w / 2, y: c.y + c.h / 2 },
    pop = Math.max(0, 1 - ((d.t || 0) - (d.landAt === undefined ? -9 : d.landAt)) / 0.3);
  for (const f of d.fly || []) {
    if (f.t < 0) continue;
    const from = f.kind === "bonus" ? bonusStanding(w, h) : spotStanding(w, h, f.spot),
      size = f.kind === "bonus" ? from.size : Math.max(28, from.r * 1.05),
      k = f.t / FLY_SECONDS,
      e = k * k * (3 - 2 * k);
    plus(ctx, from.x + (to.x - from.x) * e, from.y + (to.y - from.y) * e, f.stars, size + (16 - size) * e, 1);
  }
  ctx.save();
  ctx.translate(to.x, to.y);
  ctx.scale(1 + 0.28 * Math.sin(pop * Math.PI), 1 + 0.28 * Math.sin(pop * Math.PI));
  ctx.beginPath();
  ctx.roundRect(-c.w / 2, -c.h / 2, c.w, c.h, c.h / 2);
  ctx.fillStyle = "#fff6dc";
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.font = "900 14px system-ui, -apple-system, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#b45309";
  ctx.fillText("★ " + (d.shown || 0), 0, 1);
  ctx.restore();
  return { shown: d.shown || 0, flying: (d.fly || []).length, to };
}
