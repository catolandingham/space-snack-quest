/**
 * The dance's stars and sounds (party-dance.js is the rules, party-dance-art.js the drawings). party-free.js calls
 * these each frame and for each tap while the dance is open. `h` is the party's helpers (see party-free.js
 * createFreePlay). Stars are added the way the photo's are (the engine's addStars), under the cap in
 * party-dance.js (dancePays); what the dance has paid in each song is kept on the party's state as p.dancePay.
 * Every sound goes through the party's sounds (the master volume; silent with sound off).
 */
import { tickDance, danceTap, dancePays, DANCE_CAP, danceAgain, spotNow, spotOnScreen, ringLeft, ringRadius } from "./party-dance.js";
import { danceEndAt, danceEndButtons } from "./party-dance-end.js";
import { fullScreenOpen } from "./fullscreen.js";
import { flyStars, startShown, tickStars } from "./party-dance-stars.js";
import { STAR_SPLIT, wholeStars } from "./star-split.js";

// What each thing that can happen sounds like.
const SOUNDS = Object.freeze({ hit: ["robot"], wrong: ["uhoh"], slow: ["uhoh"], perfect: ["cheer", "sparkle"], round: ["clap"], over: ["pop"] });

function settle(p, ev, h) {
  const d = p.dance,
    pay = p.dancePay || (p.dancePay = {});
  for (const what of ev) {
    for (const name of SOUNDS[what] || []) h.sound.one(name);
    if (what !== "hit" && what !== "perfect") continue;
    dancePays(pay, d.song || 0, what, d.level || 0);
    // the dance keeps its own points under DANCE_CAP; the player is paid whole stars (3 of the 42) as the share completes
    const stars = wholeStars(pay.paid || 0, DANCE_CAP, STAR_SPLIT.party.dance) - (pay.starsPaid || 0);
    if (stars <= 0) continue;
    pay.starsPaid = (pay.starsPaid || 0) + stars;
    h.E().addStars(stars, "dance");
    // shown where it happens: "+5" by the spot he just hit, the bonus over his head
    // Brian 2026-11-28 (B1): each "+N" flies up into the star count and the count ticks up as it lands
    if (what === "hit") ((d.fx[d.fx.length - 1].stars = stars), flyStars(d, "hit", d.fx[d.fx.length - 1].spot, stars));
    else (d.fx.push({ kind: "bonus", t: -0.25, stars }), flyStars(d, "bonus", 0, stars));
  }
}
/**
 * One frame of the dance: a ring that closes costs him that spot. It also notes on the dance where the glowing
 * spot is on the screen now (`seen.glow`: { x, y, r, ring, left }, or null), for the tests and the play-through
 * robots, which tap it as a kid would.
 */
export function danceFrame(p, dt, h) {
  const d = p.dance;
  if (!d) return;
  startShown(d);
  settle(p, tickDance(d, dt), h);
  tickStars(d, dt);
  const view = fullScreenOpen(),
    spot = spotNow(d),
    size = view ? view.size() : { w: 375, h: 812 },
    at = spot ? spotOnScreen(size.w, size.h, d, spot) : null;
  d.seen = { glow: at ? { ...at, left: ringLeft(d), ring: ringRadius(at.r, ringLeft(d)) } : null, end: d.over ? Object.fromEntries(danceEndButtons(size.w, size.h).map((b) => [b.id, { x: b.x + b.w / 2, y: b.y + b.h / 2 }])) : null };
}
/**
 * A tap on the dance at screen point (x, y); `size` is the dance view's { w, h }. Once the routine is over a tap
 * on a button answers it: "again" starts the routine one speed faster (and the speed is kept on the party's state,
 * p.danceLevel, for his next visit), "back" is returned for the caller to close the dance. Returns "back" or "".
 */
export function danceTouch(p, x, y, size, h) {
  const d = p.dance;
  if (!d) return "";
  startShown(d);
  if (d.over) {
    const b = danceEndAt(size.w, size.h, x, y);
    if (b === "again") (danceAgain(d), (p.danceLevel = d.level), h.sound.one("cheer"));
    return b === "back" ? "back" : "";
  }
  settle(p, danceTap(d, x, y, size.w, size.h), h);
  return "";
}
