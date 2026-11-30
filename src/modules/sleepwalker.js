/**
 * The sleepwalker (fix 50, the first of the late-night obstacles; fix 2: "it should be a little bit more difficult for him
 * to get out of the bush and navigate to getting the brochure", Brian 2026-11-28: "yes to 1"; DECISIONS "Round 9 shared
 * engine"). A tourist in pajamas shuffles back and forth across the night loading bay, below the plant and the bin, on
 * the walk to the bin. His eyes are shut ("z z z" over him) and open every few seconds: only then does his cone show, and
 * only then can he see Squatch. Seen, the one capture rule (evening.js raise: he runs to the alarm, security comes).
 * No words: the z's and the sounds only. The robots there stay asleep (decision 125 A).
 * Brian 2026-11-28: "people out late night for a snack or something else ... more cones that they always have to hide
 * from. And that could kind of add some humor as well." His drawing: Brian 2026-11-29, his pick A: striped pajamas, a floppy striped nightcap with a pom-pom drooping to one side, eyes shut and arms stretched out in front while he sleeps (eyes open when his cone shows), drawn 1.2 times the bay's adult ("I'd almost be inclined to just draw the sleepwalker a little bit bigger"); his cone starts at his drawn head.
 */
import { drawPerson } from "./party-art.js";
import { adultPxFor } from "./room-sizes.js";

/** The numbers (one table): his walk, his pace, how long his eyes stay shut and open, and how he looks. */
export const SLEEPWALKER = Object.freeze({
  id: "sleepwalker",
  y: 476, // his walk, below the plant and the bin (feet); his head clears the bin's yellow goal outline (he is drawn 1.2 times the adult)
  x0: 140,
  x1: 420,
  speed: 26, // px a second: a slow shuffle
  shut: 3.2, // seconds his eyes stay shut
  open: 1.6, // seconds they stay open (his cone shows, he can see)
  // Brian 2026-11-29, his pick A: striped pajamas, a floppy striped nightcap with a pom-pom drooping to the back, eyes shut and
  // arms stretched out in front while he sleeps; nothing yellow, nothing like a guard's flat blue cap
  look: Object.freeze({ skin: "#f0c8a0", shirt: "#f3f0ee", pants: "#f3f0ee", stripe: "#cf5a6a", shoes: "#a8556a", hair: "#6b4a2c", nightcap: Object.freeze({ fill: "#f3f0ee", stripe: "#cf5a6a", band: "#f8f6f2", pom: "#ffffff" }) }),
  // Brian 2026-11-29: "I'd almost be inclined to just draw the sleepwalker a little bit bigger": 1.2 times the bay's adult
  scale: 1.2,
  // his arms stretched straight out in front (drawPerson's armUp for the near arm, reach for the far one)
  arms: Object.freeze({ armUp: 0.6, reach: Object.freeze({ a: -Math.PI / 2, len: 29 }) }),
});

/** How tall he is drawn: 1.2 times the bay's adult. */
export function sleeperHeight(adult = adultPxFor("hangar")) {
  return adult * SLEEPWALKER.scale;
}
/** How far above his feet his eyes are drawn (drawPerson's head is at 84 of 100). */
export const SLEEPER_EYE = 0.83;

/** A fresh sleepwalker (kept in the evening's own state, so ↺ and the chapter reset clear him). */
export function newSleeper() {
  return { x: SLEEPWALKER.x0 + 60, f: 1, t: 0 };
}

/** True while his eyes are open. */
export function sleeperAwake(p) {
  const S = SLEEPWALKER;
  return !!p && p.t % (S.shut + S.open) >= S.shut;
}

/** One step: he shuffles to one end of his walk, turns, shuffles back; his eye clock runs. */
export function sleeperTick(p, dt) {
  if (!p) return;
  const S = SLEEPWALKER;
  p.t += dt;
  // (his eyes open: he stands still and looks the way he faces)
  if (sleeperAwake(p)) return;
  p.x += p.f * S.speed * dt;
  p.x >= S.x1 && ((p.x = S.x1), (p.f = -1));
  p.x <= S.x0 && ((p.x = S.x0), (p.f = 1));
}

/** His cone while his eyes are open (coneFrom's shape, looking the way he faces), else null. */
export function sleeperCone(p, coneFrom, size) {
  // (his cone starts at his drawn head: his eyes are 0.83 of his drawn height up, not the 28 px every other person's cone has)
  return sleeperAwake(p) ? { ...coneFrom(SLEEPWALKER.id, p.x, SLEEPWALKER.y, p.f > 0 ? -0.2 : Math.PI + 0.2, size), oy: SLEEPWALKER.y - SLEEPER_EYE * sleeperHeight(), sleeper: true } : null;
}

/** Draws him at `at` ({ x, y }, his feet), `h` a grown-up's height in this room, with his z's while his eyes are shut. */
export function drawSleeper(ctx, p, at, h, t) {
  const awake = sleeperAwake(p);
  h *= SLEEPWALKER.scale;
  // asleep: eyes shut, arms stretched out in front, leaning a little; awake: eyes open, arms down
  drawPerson(ctx, at.x, at.y, h, { ...SLEEPWALKER.look, ...(awake ? {} : { ...SLEEPWALKER.arms, eyesShut: true, lean: 0.05 }) }, p.f, t);
  if (awake) return;
  // three z's drawn as lines (a drawing, not a word), rising and fading
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (let i = 0; i < 3; i++) {
    const k = (t * 0.6 + i / 3) % 1,
      x = at.x + (at.x > 215 ? 1 : -1) * (22 + k * 18), // (always on the side away from the bin and its outline)
      y = at.y - h * 0.84 - k * 8,
      w = 5 + k * 4;
    ctx.globalAlpha = 1 - k;
    for (const [lw, col] of [[4, "rgba(30,36,48,.75)"], [2, "rgba(255,255,255,.95)"]]) {
      ctx.lineWidth = lw;
      ctx.strokeStyle = col;
      ctx.beginPath();
      ctx.moveTo(x - w, y - w);
      ctx.lineTo(x + w, y - w);
      ctx.lineTo(x - w, y + w);
      ctx.lineTo(x + w, y + w);
      ctx.stroke();
    }
  }
  ctx.restore();
}
