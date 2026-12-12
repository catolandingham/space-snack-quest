/**
 * Card night's approved words, its ALL IN hint picture, and the guard's short flashlight beam (Brian, 2026-11-29/30).
 *   1. The lines stay exactly as written and are marked approved with his words ("Keep the lines as is, don't remove four aces").
 *   2. The ALL IN hint picture is the game's own capture of the main hall at night with the card game at the snack bar, whole room,
 *      nobody of ours in it (no Squatch); its riddle shows only from the second finish (the scoreboard's one rule, egg-hint-cards.mjs).
 *   3. The guard keeps a short flashlight beam while he plays: a busy watcher (half the shared length, same angle and width), from the
 *      light in his hand (not his eyes), on the floor only (never up the wall), drawn whole while on screen, built by the shared
 *      coneFrom with the `busy` option. A walk right past his face is caught; going round behind him is never seen by him.
 *   4. Backhall has only card night (one obstacle per walk).
 *      SSQ_PORT_OFFSET=7900 node tests/card-night.mjs
 */
import { readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { startGame, root } from "./game-page.mjs";
import { EGG_TALLY_LINES, EGG_LINES, EGG_NAMES, EGG_PICTURE_WORDS } from "../src/modules/egg-lines.js";
import { HINT_PICTURES } from "../src/modules/egg-hint-cards.js";
import { BUSY_LEN, coneFrom } from "../src/modules/party-watch.js";
import { guardBeam, snackerCones, CARD_PLAYERS, CARD_NIGHT, CARD_CLOCK, newSnacker } from "../src/modules/snacker.js";

const g = await startGame({ port: 9890, name: "card-night" });
const SIZE = { half: 0.42, len: 210 };
const FLOOR = 256; // the hall's wall foot: the floor starts here (room-floor.js), anything above is the wall

// 1. the lines
const poker = EGG_LINES.poker.map((l) => l.text).join("|");
g.check("1. the three poker lines are exactly Brian's words", poker === "A royal flush, right after four aces?|That's like getting hit by lightning while holding a winning lottery ticket.|And trusting a fart and it turning out okay.", poker);
g.check("1. each poker line is marked approved with his words", EGG_LINES.poker.every((l) => l.status === "approved" && /Keep the lines as is, don't remove four aces/.test(l.source)), EGG_LINES.poker);
g.check("1. the found name, the hint words and the riddle are his, approved", EGG_NAMES.cards.text === "The royal flush" && EGG_NAMES.cards.status === "approved" && EGG_PICTURE_WORDS.cards.text === "ALL IN" && EGG_TALLY_LINES.hints.cards.text === "Know when to hold 'em." && EGG_TALLY_LINES.hints.cards.status === "approved", "");

// 2. the ALL IN picture
const pic = HINT_PICTURES.cards;
const buf = readFileSync(join(root, pic.dir, pic.file));
g.check("2. the ALL IN picture is the game's own capture of the card night (a 960 x 640 file), not a locked empty room", pic.file === "hint-cards.png" && pic.captured === true && buf.readUInt32BE(16) === 960 && buf.readUInt32BE(20) === 640 && statSync(join(root, pic.dir, pic.file)).size > 5000, pic);
g.check("2. it is the whole room, at night", pic.night === true && pic.game[2] === 960 && pic.crop[2] === 1280, pic);
const tool = readFileSync(join(root, "tools", "hint-pictures.mjs"), "utf8");
g.check("2. the tool that draws it starts the walk home (backhall) with Squatch and Mops hidden, so no Squatch is in it", /jump\("backhall"\)/.test(tool) && /hint-cards\.png/.test(tool) && /sqPose = "hidden"/.test(tool), "");

// 3. the guard's short beam, from the shared cone code
const p = newSnacker();
const GUARD = CARD_PLAYERS.find((q) => q.id === "snacker-guard");
const sample = [];
for (let t = 0; t <= CARD_CLOCK.cycle; t += 0.05) {
  p.t = t;
  sample.push(guardBeam(p, coneFrom, SIZE));
}
const b0 = sample[0];
g.check("3. the guard's cone is the busy watcher's: half the shared length, the shared width, marked busy", sample.every((c) => c.busy === true && Math.abs(c.len - SIZE.len * BUSY_LEN) < 0.01 && c.half === SIZE.half) && BUSY_LEN === 0.5, b0);
g.check("3. it comes from the light in his hand, not from his eyes (a hand's reach in front of the seat, below the eyes)", b0.ox > GUARD.x + 8 && Math.abs(b0.oy - (GUARD.y - GUARD.eye)) > 8, { ox: b0.ox, oy: b0.oy, seat: [GUARD.x, GUARD.y], eye: GUARD.eye });
g.check("3. it is a soft flashlight beam, drawn whole whenever he is on screen", b0.beam === true && b0.onScreen === true, b0);
// floor only: every point of every beam, over the whole clock, is below the hall's wall foot and points down into the room
const arcPts = (c) => {
  const pts = [[c.ox, c.oy]];
  for (let k = 0; k <= 12; k++) {
    const a = c.a - c.half + (2 * c.half * k) / 12;
    pts.push([c.ox + Math.cos(a) * c.len, c.oy + Math.sin(a) * c.len]);
  }
  return pts;
};
const worst = sample.reduce((m, c) => Math.min(m, ...arcPts(c).map(([, y]) => y)), 1e9);
const upward = sample.filter((c) => Math.sin(c.a - c.half) <= 0 || Math.sin(c.a + c.half) <= 0).length;
g.check("3. floor only: at no point of his clock does the beam reach the wall (every point lower than the wall foot) or point upward", worst >= FLOOR && upward === 0, { highest: worst, floor: FLOOR, upward });
// caught right past his face, never from behind: a point in the beam is seen; the floor behind his stool never is, at any time
const inBeam = (c, x, y) => {
  const dx = x - c.ox, dy = y - c.oy, d = Math.hypot(dx, dy), da = Math.atan2(Math.sin(Math.atan2(dy, dx) - c.a), Math.cos(Math.atan2(dy, dx) - c.a));
  return d <= c.len && Math.abs(da) <= c.half;
};
const inFront = sample.some((c) => inBeam(c, c.ox + Math.cos(c.a) * c.len * 0.5, c.oy + Math.sin(c.a) * c.len * 0.5));
g.check("3. walking right past his face (in the beam) is seen", inFront, "");
// (behind him: on the far side of his seat from the cards he faces, up and away from them, where the floor walk round his back goes)
const away = { x: GUARD.x - CARD_NIGHT.cards.x, y: GUARD.y - CARD_NIGHT.cards.y },
  alen = Math.hypot(away.x, away.y);
const behindPts = [35, 55, 80, 110].map((d) => [GUARD.x + (away.x / alen) * d, GUARD.y + (away.y / alen) * d]);
const behindHit = sample.filter((c) => behindPts.some(([x, y]) => inBeam(c, x, y))).length;
g.check("3. going round behind him is never inside his beam, at any moment of the clock", behindHit === 0, { behindHit, behindPts });
g.check("3. the card-night cones come from snackerCones, which gives the guard this beam (and the guest and the bartender their own, near-only)", (() => { const cs = snackerCones(p, coneFrom, SIZE); const gc = cs.find((c) => c.id === "snacker-guard"); return gc.busy === true && gc.beam === true && cs.filter((c) => c.id !== "snacker-guard").every((c) => c.nearOnly && !c.busy); })(), "");

// 4. one obstacle per walk: backhall has only card night
const ev = readFileSync(join(root, "src", "modules", "evening.js"), "utf8");
const places = [...ev.matchAll(/s\.step === "backhall"/g)].length;
g.check("4. backhall's cones are card night's only (no jogger, vacuum or dancers on that step)", /s\.step === SNACKER\.step/.test(ev) && SNACKER_STEP_IS_BACKHALL(), { places });
function SNACKER_STEP_IS_BACKHALL() {
  return CARD_NIGHT.step === "backhall" && !/s\.step === "backhall"[^\n]*(Jogger|Vacuum|Dancer)/.test(ev);
}
// in the game: on that step only the three card players' cones exist
const { page, errors } = await g.open("?beat=evening:142", { width: 1100, height: 800 });
await new Promise((q) => setTimeout(q, 900));
const live = await page.evaluate(() => {
  const ss = window.__ss, n = ss.op, B = window.SSQ.beat("ch1-evening");
  n.q = []; n.cur = null;
  B.jump("backhall");
  for (let i = 0; i < 20; i++) ss.tick(0.05);
  n.sq.x = 300; n.sq.y = 430; n.sqPose = "stand"; n.ch1Evening.pose = "stand";
  ss.drawFrame();
  const cones = (B.debug().drew || {}).cones || [];
  return { ids: cones.map((c) => c.id).sort(), guard: cones.find((c) => c.id === "snacker-guard") || null, step: n.ch1Evening.step };
});
g.check("4. in the game, on backhall, the only cones are the three card players' (and the guard's beam is drawn although Squatch is far away)", live.step === "backhall" && live.ids.every((id) => ["snacker", "snacker-bartender", "snacker-guard"].includes(id)) && !!live.guard && live.guard.show > 0, live);
g.check("no page errors", errors.length === 0, errors.slice(0, 3));
await g.finish("card-night");
