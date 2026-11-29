/**
 * Round 9, fix 55 (Brian 2026-11-28): the office.
 *   "when the robot comes into the office and Sasquatch has to duck down, his eyes disappear. And that's just kind of
 *   weird. Let's just have him turn into the ball.": no frame with only his eyes; rolled up, his ball is drawn.
 *   "I wonder if we could actually have like the desk be redone so that there's like an opening under the desk":
 *   office v3 (docs/picture-candidates/office-room-empty-v3.png) waits for his yes; with it on (?officev3=1 on a
 *   local page) HIDE · desk rolls him into the knee-hole.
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
    for (let i = 0; i < 140 && !(S().step === "computer" && n.ctrl); i++) {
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
g.check("office v3 is drawn and waits for Brian's yes (the game keeps v2 until then)", existsSync(join(root, P.OFFICE_V3_PICTURE)) && P.OFFICE_V3 === false);
const v2 = await play("");
g.check("v2: \"Robot! Duck!\" then the chip says roll up and ROLL · ball rolls him up where he stands", v2.chip === W["chip-ball-office"] && v2.hide === W["button-ball"] && v2.pose === "ball", v2);
g.check("v2: while the robot is in, his ball is drawn every frame, never his eyes alone; then he stands at the computer", v2.balls > 20 && !v2.eyesOnly && v2.after.step === "computer" && v2.after.pose === "stand", v2);
g.check("LOOK · nameplate opens his name, close, and NEXT closes it", v2.name.press === W["button-nameplate"] && v2.name.open === "esname" && v2.name.closed, v2.name);
g.check("LOOK · cat poster opens the poster, close: the cat holds on, slips, and hangs from the words; NEXT closes it", v2.hang.press === W["button-hang"] && v2.hang.open === "eshang" && v2.hang.fall0 === 0 && v2.hang.fall1 === 1 && v2.hang.closed, v2.hang);
const v3 = await play("&officev3=1");
g.check("v3 (behind the switch): HIDE · desk with the goal words \"hide under the desk\"; he rolls into the knee-hole", v3.chip === W["chip-hide-desk"] && v3.hide === W["button-hide-desk"] && v3.pose === "ball" && v3.knee && !v3.eyesOnly, v3);
await g.finish("office-hide");
