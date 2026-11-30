/**
 * Round 9, fix 55 (Brian 2026-11-28): the office.
 *   "when the robot comes into the office and Sasquatch has to duck down, his eyes disappear. And that's just kind of
 *   weird. Let's just have him turn into the ball.": no frame with only his eyes; rolled up, his ball is drawn.
 *   "I wonder if we could actually have like the desk be redone so that there's like an opening under the desk":
 *   office v3 (docs/locked-rooms/office-room-empty-v3.png, Brian 2026-11-29: "Yes to office and hall v3") is on for
 *   everyone, no URL switch: HIDE · desk rolls him into the knee-hole.
 *   "the isFred bar Ness human becomes more of a nameplate on the desk that he can look at" and "we want to make the
 *   poster interactive as well": LOOK · nameplate and LOOK · cat poster open their close-ups and close on NEXT.
 *   node tests/office-hide.mjs
 */
import { existsSync } from "node:fs";
import { join } from "node:path";
import { startGame, root } from "./game-page.mjs";

const g = await startGame({ port: 9926, name: "office-hide" });
const PHONE = { width: 812, height: 375, isMobile: true, hasTouch: true, deviceScaleFactor: 1 };
const play = async (q) => {
  const { page } = await g.open("?beat=escape:computer" + q, PHONE);
  await new Promise((r) => setTimeout(r, 900));
  return page.evaluate((places) => {
    window.__officePlaces = places;
    const ss = window.__ss, n = ss.op, es = window.SSQ.beat("ch1-escape");
    const d = () => es.debug();
    const S = () => n.ch1Escape || {};
    const tick = (k = 1) => { for (let i = 0; i < k; i++) { n.cur && (n.cur.k === "bub" || n.cur.k === "card" || n.cur.k === "cutaway") && (n.bt || 0) > 0.6 && ((n.bt = 1), ss.opTap()); ss.tick(0.05); } };
    const until = (f, secs) => { for (let i = 0; i < secs * 20 && !f(); i++) tick(); return f(); };
    const press = () => { ss.tick(0.05); const o = ss.offerNow(); if (!o) return ""; o.f(); return o.verb + " · " + o.cap; };
    const out = { step0: S().step };
    until(() => S().step === "computer" && n.ctrl, 10);
    // the two new close-ups (before the computer)
    const look = (id) => {
      const O = window.__officePlaces[id].at;
      n.sq.x = O.x; n.sq.y = O.y;
      const p = press();
      tick(2);
      const open = n.cur && n.cur.k === "cutaway" ? n.cur.id : "";
      ss.drawFrame();
      const panel = window.SSQ.cutaway.last && window.SSQ.cutaway.last();
      for (let i = 0; i < 32; i++) ss.tick(0.05); // (no NEXT yet: the joke plays out)
      ss.drawFrame();
      const later = window.SSQ.cutaway.last && window.SSQ.cutaway.last();
      until(() => S().step === "computer" && n.ctrl, 5);
      return { press: p, open, fall0: panel && panel.fall, fall1: later && later.fall, closed: S().step === "computer" && n.ctrl && !n.cur };
    };
    out.name = look("nameplate");
    out.hang = look("hang");
    // the duck: heading for the computer, the robot at the door, then the hide
    const C = window.__officePlaces.sq;
    n.sq.x = C.x; n.sq.y = C.y;
    press();
    until(() => S().step === "duck" && n.ctrl, 10);
    out.chip = n.ch1Chip;
    const H = window.__officePlaces.hide.at;
    n.ch1Chip === "Squatch: hide under the desk" && ((n.sq.x = H.x), (n.sq.y = H.y));
    out.hide = press();
    out.pose = n.sqPose;
    out.eyesOnly = false;
    out.balls = 0;
    for (let i = 0; i < 260 && !(S().step === "computer" && n.ctrl); i++) {
      tick();
      ss.drawFrame();
      const dr = d().drew || {};
      n.sqPose === "ball" && (dr.ball ? out.balls++ : (out.eyesOnly = true));
      out.knee = out.knee || (dr.ball && dr.ball.knee) || false;
    }
    out.after = { step: S().step, pose: n.sqPose };
    return out;
  }, JSON.parse(JSON.stringify(P.OFFICE)));
};
const P = await import(join(root, "src", "modules", "escape-place.js"));
const W = Object.fromEntries((await import(join(root, "src", "modules", "escape-lines.js"))).ESCAPE_LINES.map((l) => [l.id, l.text]));
g.check("office v3 is locked: its picture is in docs/locked-rooms and is the picture the game uses", existsSync(join(root, P.OFFICE_V3_PICTURE)) && P.OFFICE_V3_PICTURE === "docs/locked-rooms/office-room-empty-v3.png");
const v3 = await play("");
g.check("with no URL switch: HIDE · desk with the goal words \"hide under the desk\"; he rolls into the knee-hole", v3.chip === W["chip-hide-desk"] && v3.hide === W["button-hide-desk"] && v3.pose === "ball" && v3.knee && !v3.eyesOnly, v3);
g.check("while the robot is in, his ball is drawn every frame, never his eyes alone; then he stands at the computer", v3.balls > 20 && !v3.eyesOnly && v3.after.step === "computer" && v3.after.pose === "stand", v3);
g.check("LOOK · nameplate opens his name, close, and NEXT closes it", v3.name.press === W["button-nameplate"] && v3.name.open === "esname" && v3.name.closed, v3.name);
g.check("LOOK · cat poster opens the poster, close: the cat holds on, slips, and hangs from the words; NEXT closes it", v3.hang.press === W["button-hang"] && v3.hang.open === "eshang" && v3.hang.fall0 === 0 && v3.hang.fall1 === 1 && v3.hang.closed, v3.hang);
const used = await (await g.open("?beat=escape:computer", PHONE)).page.evaluate(async () => {
  const fake = new Image();
  let u = window.SSQ.nightPicture("office", fake);
  for (let k = 0; k < 40 && u === fake; k++) (await new Promise((r) => setTimeout(r, 50)), (u = window.SSQ.nightPicture("office", fake)));
  return u !== fake ? u.src.split("/").pop() : "";
});
g.check("with no URL switch the office draws the v3 picture", used.startsWith("office-room-empty-v3.png"), used);
await g.finish("office-hide");
