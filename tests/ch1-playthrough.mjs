/**
 * Plays the redesigned Chapter 1 from ?ch=1 to the tally card.
 *   node tests/ch1-playthrough.mjs
 *
 * The old key route (tests/routes/ch1.json) was the notice-sneak chapter. This suite drives the new
 * beats the way the story queue does: ticks, taps through bubbles, and presses each action when the
 * chapter hands control back. It checks the lines in order, a real walk off and walk in, the home
 * room (no vent, door cut, wardrobe), the spare jacket, and the ball notice rule.
 */
import { readFileSync } from "node:fs";
import { startGame } from "./game-page.mjs";
import { SNACK, FAMILY } from "../src/modules/snack-name.js";

const g = await startGame({ port: 8801, name: "ch1-playthrough" });
const { ctx, page, errors } = await g.open("?ch=1");

const home = await page.evaluate(() => {
  const ss = window.__ss;
  const n = ss.op;
  // The morning (src/modules/morning.js) up to the song, when the kid first has control at home.
  for (let i = 0; i < 400; i++) {
    if (n.cur && (n.cur.k === "card" || n.cur.k === "bub" || n.cur.k === "wait" || n.cur.k === "cutaway")) {
      n.bt = 1;
      ss.opTap();
    }
    ss.tick(0.05);
    if (n.ctrl && n.ch1Morning && n.ch1Morning.step === "song" && !n.cur) break;
  }
  ss.drawFrame();
  const cv = document.querySelector("canvas[width='960']") || document.querySelector("canvas");
  const k = cv.width / 960;
  const cx = cv.getContext("2d", { willReadFrequently: true });
  const px = (x, y) => Array.from(cx.getImageData(Math.round(x * k), Math.round(y * k), 1, 1).data);
  return {
    scene: ss.op.scene,
    wall: px(780, 200),
    gap: px(900, 300),
    floor: px(820, 560),
    state: ss.ch1State(),
  };
});
const rgb = (p) => p.slice(0, 3).join(",");
g.check("the opening is the home room", home.scene === "Q1" && home.state.room === "closet" && home.state.wardrobe === "closed", home.state);
g.check("the old white door slab is gone (wall, not pure white)", home.wall[0] > 220 && home.wall[0] < 255 && home.wall[2] < 250, rgb(home.wall));
g.check("the right wall is a door cut", home.gap[2] > home.gap[0] - 20 && Math.abs(home.gap[0] - 223) < 40, rgb(home.gap));
g.check("the home floor vent is gone", home.floor[2] < home.floor[0] + 30 && home.floor[0] > 160, rgb(home.floor));

const ball = await page.evaluate(() => {
  const ss = window.__ss;
  const R = ss.BALL_NOTICE_RADIUS;
  const S = ss.BALL_NOTICE_SECONDS;
  ss.op.scene = "Q4";
  ss.op.room = "hangar";
  ss.op.ch1D = true;
  ss.op.ch1Night = true;
  ss.op.ctrl = true;
  ss.op.ch1Alert = true;
  ss.op.sqPose = "ball";
  ss.op.q = [];
  ss.op.cur = null;
  ss.drawFrame();
  const cv = document.querySelector("canvas[width='960']") || document.querySelector("canvas");
  const cx = cv.getContext("2d", { willReadFrequently: true });
  const cone = Array.from(cx.getImageData(480, 500, 1, 1).data);
  const side = Array.from(cx.getImageData(80, 500, 1, 1).data);
  ss.ballNoticeReset();
  let pass = false;
  for (let i = 0; i < 8; i++) {
    const dist = Math.abs(i - 3.5) * 80;
    if (ss.ballNotice("pass", dist, 0.25, true)) pass = true;
  }
  ss.ballNoticeReset();
  let early = false;
  let linger = false;
  for (let t = 0; t < S; t += 0.5) {
    const hit = ss.ballNotice("linger", R - 10, 0.5, true);
    if (t + 0.5 < S - 0.01 && hit) early = true;
    if (t + 0.5 >= S - 0.01) linger = hit;
  }
  ss.ballNoticeReset();
  ss.ballNotice("leave", 40, 1.5, true);
  ss.ballNotice("leave", R + 20, 0.25, true);
  const afterLeave = ss.ballNotice("leave", 40, 0.5, true);
  let safer = true;
  const fails = [];
  for (let x = 280; x <= 680; x += 40) {
    for (let y = 360; y <= 620; y += 40) {
      const stand = ss.ch1CaughtAt(x, y, "stand");
      const dist = Math.hypot(x - ss.CH1_ROBOT.x, y - ss.CH1_ROBOT.y);
      ss.op.sqPose = "ball";
      ss.ballNoticeReset();
      let noticed = false;
      for (let t = 0; t < S; t += 0.5) noticed = ss.ballNotice("grid", dist, 0.5, stand);
      if (noticed && !stand) {
        safer = false;
        fails.push({ x, y, dist, stand });
      }
      if (dist > R && noticed) {
        safer = false;
        fails.push({ x, y, dist, stand, outside: true });
      }
    }
  }
  ss.ballNoticeReset();
  let blind = false;
  for (let t = 0; t < S + 1; t += 0.5) blind = ss.ballNotice("blind", 30, 0.5, false);
  const plant = ss.ch1CaughtAt(480, 424, "hidden");
  const closeStand = ss.ch1CaughtAt(480, 424, "stand");
  return { pass, early, linger, afterLeave, safer, blind, fails: fails.slice(0, 4), plant, closeStand, cone, side, radius: R, seconds: S };
});
g.check("a robot passing by in under 2s does not notice the ball", !ball.pass && !ball.early, ball);
g.check("a robot lingering 2s within 70px notices the ball", ball.linger && ball.radius === 70 && ball.seconds === 2, ball);
g.check("leaving the radius resets the ball timer", !ball.afterLeave, ball);
g.check("a ball is always at least as safe as standing", ball.safer && !ball.blind && !ball.plant && ball.closeStand, ball);
g.check("the night robot draws a vision cone", ball.cone[0] + ball.cone[1] > ball.side[0] + ball.side[1] + 15, { cone: ball.cone, side: ball.side });

const spare = await page.evaluate(() => {
  const ss = window.__ss;
  const n = ss.op;
  n.room = "closet";
  n.scene = "Q8";
  n.ch1D = false;
  n.wardrobe = "open";
  n.costumeOn = false;
  n.moPose = "stand";
  n.mo.x = 430;
  n.mo.y = 510;
  n.mo.f = 1;
  n.sqPose = "stand";
  n.sq.x = 700;
  n.sq.y = 510;
  n.ch1Night = false;
  n.ctrl = false;
  n.q = [];
  n.cur = null;
  for (let i = 0; i < 16; i++) ss.tick(0.1);
  const cv = document.querySelector("canvas[width='960']") || document.querySelector("canvas");
  const k = cv.width / 960;
  const cx = cv.getContext("2d", { willReadFrequently: true });
  const blue = (p) => p[2] > 180 && p[0] < 100 && p[1] > 70 && p[1] < 180;
  const scan = (x0, y0, x1, y1) => {
    let nBlue = 0;
    let best = [0, 0, 0];
    for (let y = y0; y <= y1; y += 2) {
      for (let x = x0; x <= x1; x += 2) {
        const p = cx.getImageData(Math.round(x * k), Math.round(y * k), 1, 1).data;
        if (p[2] > best[2]) best = [p[0], p[1], p[2]];
        if (blue(p)) nBlue++;
      }
    }
    return { nBlue, best };
  };
  const px = (x, y) => Array.from(cx.getImageData(Math.round(x * k), Math.round(y * k), 1, 1).data).slice(0, 3);
  ss.drawFrame();
  const hung = scan(100, 190, 190, 280);
  const mops = scan(380, 430, 480, 500);
  const wall = px(850, 300);
  n.costumeOn = true;
  ss.drawFrame();
  const empty = scan(100, 190, 190, 280);
  const mopsStill = scan(380, 430, 480, 500);
  const canvases = Array.from(document.querySelectorAll("canvas")).map((c) => {
    const g = c.getContext("2d", { willReadFrequently: true });
    const d = g.getImageData(Math.min(c.width - 1, 400), Math.min(c.height - 1, 300), 1, 1).data;
    return { w: c.width, h: c.height, px: [d[0], d[1], d[2], d[3]] };
  });
  return { hung, empty, mops, mopsStill, room: n.room, scene: n.scene, state: ss.game.state, wall, cw: cv.width, ch: cv.height, cur: n.cur && n.cur.k, canvases };
});
g.check("the open wardrobe hangs a plain blue jacket", spare.hung.nBlue > 8, spare);
g.check(
  "once Squatch takes it, that hook is empty and Mops still wears his jacket",
  spare.empty.nBlue === 0 && spare.mops.nBlue > 4 && spare.mopsStill.nBlue > 4,
  spare,
);

const ch1Speakers = [
  ...new Set([...readFileSync(new URL("../src/game/12-ch1-redesign.js", import.meta.url), "utf8").matchAll(/\bv\("([a-z0-9]+)"/g)].map((m) => m[1])),
];
const bubbles = await page.evaluate(() => {
  const ss = window.__ss;
  const n = ss.op;
  const setups = {
    mops: { scene: "Q1", room: "closet", sq: [400, 520], mo: [520, 500] },
    sq: { scene: "Q1", room: "closet", sq: [400, 520], mo: [520, 500], pose: "stand" },
    official: { scene: "Q2", room: "hangar", ch1D: true, ch1Ship: true, ch1Night: false },
    tourist: { scene: "Q2", room: "hangar", ch1D: true, ch1Ship: true, scene2: "Q3", room2: "hall" },
    ups: { scene: "Q2", room: "hangar", ch1D: true, ch1Ship: true, crew: "", crew2: "tease", night2: true },
    scanner: { scene: "Q9", room: "hangar", ch1D: true, ch1Ship: true, ch1Night: false, ch1Office: false },
    robot: { scene: "Q9", room: "hall", ch1D: false, ch1Office: true },
  };
  const cv = document.querySelector("canvas[width='960']") || document.querySelector("canvas");
  const k = cv.width / 960;
  const cx = cv.getContext("2d", { willReadFrequently: true });
  const pix = (x, y) => {
    const d = cx.getImageData(Math.round(x * k), Math.round(y * k), 1, 1).data;
    return [d[0], d[1], d[2]];
  };
  const placed = (who, extra) => {
    n.q = [];
    n.cur = null;
    n.ctrl = false;
    n.scene = extra.scene;
    n.room = extra.room;
    n.ch1D = !!extra.ch1D;
    n.ch1Ship = !!extra.ch1Ship;
    n.ch1Night = !!extra.ch1Night;
    n.ch1Office = !!extra.ch1Office;
    n.ch1Crew = extra.crew || "";
    n.ch1PartyNow = null;
    n.sqPose = extra.pose || "stand";
    n.moPose = "stand";
    n.sq.x = (extra.sq || [400, 520])[0];
    n.sq.y = (extra.sq || [400, 520])[1];
    n.mo.x = (extra.mo || [520, 500])[0];
    n.mo.y = (extra.mo || [520, 500])[1];
    if (n.room === "hall") ss.hall.camX = 0;
    for (let i = 0; i < 8; i++) ss.tick(0.1);
    ss.drawFrame();
    const at = ss.bubbleAt(who);
    let marks = 0;
    const probe = pix(at.x, at.y + 40);
    for (let dy = 16; dy <= 88; dy += 12)
      for (let dx = -16; dx <= 16; dx += 16) {
        const p = pix(at.x + dx, at.y + dy);
        if (Math.abs(p[0] - probe[0]) + Math.abs(p[1] - probe[1]) + Math.abs(p[2] - probe[2]) > 36) marks++;
      }
    return { who, at, marks, top: at.y < 80 && Math.abs(at.x - 480) < 40 };
  };
  const out = [];
  for (const who of ["mops", "sq", "official", "tourist", "ups", "scanner", "robot"]) out.push(placed(who, setups[who]));
  out.push(placed("tourist", { scene: "Q3", room: "hall", ch1D: false }));
  out.push(placed("ups", { scene: "Q4", room: "hangar", ch1D: true, ch1Night: true, crew: "" }));
  out.push(placed("ups", { scene: "Q5", room: "hangar", ch1D: true, ch1Night: true, crew: "tease" }));
  out.push(placed("official", { scene: "Q9", room: "hall", ch1D: false, ch1Office: true }));
  return out;
});
const missingSpeaker = ch1Speakers.filter((who) => who !== "pa" && !bubbles.some((b) => b.who === who));
g.check(
  "every Chapter 1 speaker has a bubble on a drawn figure",
  missingSpeaker.length === 0 && bubbles.every((b) => !b.top && b.marks > 0),
  { missingSpeaker, bubbles },
);

// The party in disguise (P6, src/modules/party-free.js): three songs share the pinned 3 minutes
// (COOL_HAT_SECONDS), and closing time (P8b, the wall speaker's line) comes after the third, not sooner, with no
// "Cool hat!". The test sets the party's clock just short of the end, as the older check did.
const hat = await page.evaluate(() => {
  const ss = window.__ss;
  const n = ss.op;
  const b = window.SSQ.beat("ch1-party");
  n.q = [];
  n.cur = null;
  n.log = [];
  b.jump("P6");
  const p = n.ch1PartyNow;
  // He stands behind the crowd at the front of the hall, where nobody is looking.
  n.sq.x = 600;
  n.sq.y = 585;
  ss.tick(0.05);
  Object.assign(p, { song: 2, songT: 60 - 0.3, ft: 180 - 0.3 });
  ss.tick(0.2);
  const before = b.now().scene;
  ss.tick(0.2);
  ss.tick(0.05);
  // (closing time opens with the cheer, the band's bow and the lights a step darker, about 4.6 s: Brian 2026-11-26)
  for (let i = 0; i < 120 && !(n.cur && n.cur.k === "bub"); i++) ss.tick(0.05);
  const said = n.log.filter((e) => e.k === "bub").map((e) => e.text).concat(n.cur && n.cur.b ? [n.cur.b.text] : []);
  return { before, after: b.now() && b.now().scene, said };
});
const free = await import(new URL("../src/modules/party-free.js", import.meta.url).href);
g.check(
  "the party in disguise lasts its 3 minutes (three songs), then closing time, not sooner, with no \"Cool hat!\"",
  free.COOL_HAT_SECONDS === 180 && free.SONG_SECONDS * 3 === 180 && hat.before === "P6" && hat.after === "P8b" && hat.said.includes("The party's over. Good night, Stormtop!") && !hat.said.includes("Cool hat!"),
  hat,
);
// The balloon (and the balloon kid), the octopus's two-hug alarm, the SNAP photo button and the snack bar cut-in
// went with the old free play on purpose (party rebuild, half two). Their replacements in P6 are checked in
// tests/party-free.mjs: the octopus's hugs knock a piece off, the camera's flash pays the photo bonus once, and
// the snack close-up (five snacks topple the pyramid; the bartender's two catches).

const play = await page.evaluate(() => {
  const ss = window.__ss;
  const n = ss.op;
  ss.startOpening();
  ss.ch.caught = 0;
  ss.s1.caught = 0;
  n.stars = 0;
  n.found.delete("ghost1");
  const texts = () => n.log.filter((e) => e.k === "bub" || e.k === "card" || e.k === "panel").map((e) => e.text);
  let last = "";
  let still = 0;
  let acts = [],
    esRoom = "";
  let end = "stuck";
  // (round 7 added beats: the camera going up, the photos, the robots waking, the plan at the desk, the office robot)
  for (let i = 0; i < 16000; i++) {
    if (n.ch1Calendar) {
      ss.tick(0.3);
      ss.opTap();
      continue;
    }
    // The party's full-screen dress-up: drag a piece onto each bare spot, then GO · party, with the finger's own
    // pointer events on the view (src/modules/fullscreen.js).
    const dress = window.SSQ.beat("ch1-party") && window.SSQ.beat("ch1-party").dressTargets();
    if (dress) {
      const cv = document.querySelector('canvas[aria-label="dress-up"]');
      const ev = (type, p) => cv.dispatchEvent(new PointerEvent(type, { clientX: p.x, clientY: p.y, pointerId: 7, bubbles: true }));
      if (dress.go) ev("pointerdown", dress.go);
      else {
        const spot = ["head", "face", "body", "legs"].find((k) => !dress.outfit[k]);
        (ev("pointerdown", dress.pieces[0]), ev("pointermove", dress.spots[spot]), ev("pointerup", dress.spots[spot]));
        acts.push("DRESS " + dress.pieces[0].id + " · " + spot);
      }
      ss.tick(0.05);
      still = 0;
      continue;
    }
    // Pickup day's dress-up is the same full-screen drag and drop (Brian 2026-12-08): each piece onto its own spot.
    const pkDress = window.SSQ.beat("ch1-pickup") && window.SSQ.beat("ch1-pickup").dressTargets && window.SSQ.beat("ch1-pickup").dressTargets();
    if (pkDress) {
      const cv = document.querySelector('canvas[aria-label="dress-up"]');
      const ev = (type, p) => cv.dispatchEvent(new PointerEvent(type, { clientX: p.x, clientY: p.y, pointerId: 7, bubbles: true }));
      const pc = pkDress.pieces[0];
      if (pc) (ev("pointerdown", pc), ev("pointermove", pkDress.spots[pc.spot]), ev("pointerup", pkDress.spots[pc.spot]), acts.push("DRESS " + pc.id + " · " + pc.spot));
      ss.tick(0.05);
      still = 0;
      continue;
    }
    const cur = n.cur;
    if (cur && cur.k === "panel" && cur.id === "tally") {
      ss.drawFrame();
      end = "tally";
      break;
    }
    if (cur && (cur.k === "bub" || cur.k === "card" || cur.k === "panel" || cur.k === "wait" || cur.k === "cutaway")) {
      if (cur.k === "panel" || n.room === "duct" || n.ch1Zoom) ss.drawFrame();
      n.bt = 1;
      ss.opTap();
      ss.tick(0.05);
      still = 0;
      continue;
    }
    if (n.scene === "O1" && n.ctrl && n.moved < 120) {
      n.moved = 200;
      ss.tick(0.05);
      still = 0;
      continue;
    }
    // The morning's song step: sing along (SING ALONG works where Squatch stands, so it has no ring).
    if (n.ctrl && !n.cur && n.ch1Morning && n.ch1Morning.step === "song") {
      const sing = ss.offerNow();
      if (!sing || sing.verb !== "SING ALONG") {
        end = "no-sing " + (sing && sing.verb);
        break;
      }
      acts.push(sing.verb);
      sing.f();
      ss.tick(0.05);
      still = 0;
      continue;
    }
    // The party in disguise and closing time (src/modules/party-free.js, party-endings.js).
    const pb = window.SSQ.beat("ch1-party"),
      pn = pb && pb.now();
    if (pn && pn.dance) {
      // The full-screen dance: he taps the glowing spot (the dance notes where it is); it ends with the song.
      const cv = document.querySelector('canvas[aria-label="dance"]'),
        dn = n.ch1PartyNow && n.ch1PartyNow.dance,
        gl = dn && dn.live && dn.seen && dn.seen.glow;
      cv && gl && i % 4 === 0 && cv.dispatchEvent(new PointerEvent("pointerdown", { clientX: gl.x, clientY: gl.y, pointerId: 8, bubbles: true }));
      cv && gl && i % 4 === 0 && cv.dispatchEvent(new PointerEvent("pointerup", { clientX: gl.x, clientY: gl.y, pointerId: 8, bubbles: true }));
      // (the routine over, two buttons wait: "Back to the party", since the party's clock stops during a game)
      const eb = dn && dn.over && dn.seen && dn.seen.end && dn.seen.end.back;
      cv && eb && i % 4 === 0 && (cv.dispatchEvent(new PointerEvent("pointerdown", { clientX: eb.x, clientY: eb.y, pointerId: 8, bubbles: true })), cv.dispatchEvent(new PointerEvent("pointerup", { clientX: eb.x, clientY: eb.y, pointerId: 8, bubbles: true })));
      ss.tick(0.1);
      still = 0;
      continue;
    }
    if (pn && pn.scene === "P6" && pn.done.dance && n.ctrl && !n.cur) {
      // After the dance he enjoys the party until closing time, the way a careful kid does: he stands where no cone
      // reaches, and steps somewhere else when someone looks his way or turns for a second look.
      const cones = pb.cones();
      const inCone = (c, x, y) => {
        const dx = x - c.ox,
          dy = y - 20 - c.oy;
        let a = Math.atan2(dy, dx) - c.a;
        while (a > Math.PI) a -= 2 * Math.PI;
        while (a < -Math.PI) a += 2 * Math.PI;
        return Math.abs(a) <= c.half + 0.08 && Math.hypot(dx, dy) <= c.len + 16;
      };
      const seen = (x, y) => cones.some((c) => inCone(c, x, y));
      const curious = pn.curious && pn.curious.phase !== "wait";
      if (seen(n.sq.x, n.sq.y) || curious || n.sq.y < 400) {
        // (clear of the vent, the plants, the hallway doorway and the octopus's place by the snacks)
        const SAFE = [[600, 585], [320, 585], [560, 470], [420, 470], [250, 585], [520, 585], [130, 585]];
        const far = (x, y) => !curious || !pn.curious || Math.hypot(x - n.sq.x, y - n.sq.y) > 120;
        const to = SAFE.find(([x, y]) => !seen(x, y) && far(x, y)) || SAFE.find(([x, y]) => !seen(x, y));
        to && ((n.sq.x = to[0]), (n.sq.y = to[1]));
      }
      n.sqPose = "stand";
      ss.tick(0.2);
      still = 0;
      continue;
    }
    if (pn && pn.scene === "P8b" && pn.mops && n.ctrl && !n.cur) {
      // Closing time: Mops has come in mopping; Squatch walks over to him, and they go home together.
      n.sq.x = pn.mops.x - 50;
      n.sq.y = pn.mops.y + 4;
      acts[acts.length - 1] === "WALK · Mops" || acts.push("WALK · Mops");
      ss.tick(0.05);
      still = 0;
      continue;
    }
    if (pn && pn.scene === "P8b" && !n.cur && !pn.mops) {
      // The band packs up and everyone leaves, two by two (he has control meanwhile and stays where he is).
      ss.tick(0.1);
      still = 0;
      continue;
    }
    // The evening's close-ups (src/modules/evening.js): the brochure's X, the paw on the order's box.
    const evb = window.SSQ.beat("ch1-evening");
    if (evb && evb.viewOpen()) {
      const did = evb.viewAct();
      did === "MARK · box" && acts.push(did);
      ss.tick(0.05);
      still = 0;
      continue;
    }
    // (hidden through the evening's alarm after the loud post: he waits in the crate until they lose him)
    if (n.ch1Evening && n.ch1Evening.alarm && n.ch1Evening.pose === "hidden") {
      ss.tick(0.05);
      still = 0;
      continue;
    }
    // The escape's close-ups (src/modules/escape.js): a tap on the keypad's keys, the site's button, the snacks.
    const eb = window.SSQ.beat("ch1-escape"),
      es = eb && eb.active() ? eb.debug().state : null;
    // The retired old Mop-Off (?mopoff=1 only, mopoff-game.js): tap Mops to start, a finger on the next dirt, then the
    // result card away (as tests/mopoff-cutaway.mjs plays it)
    // The swipe-to-clean Mop-Off (the default since 2026-11-30): START on its rules card, a finger swiped along his half
    // row by row (pointer events on its canvas), then GO ON once the end board is up
    const mw = eb && eb.mopoffWash ? eb.mopoffWash() : null;
    if (mw) {
      if (mw.canStart) (document.getElementById("mopoff2-start").click(), acts.push("MOP-OFF · start"));
      else if (mw.canGoOn) (document.getElementById("mopoff2-goon").click(), acts.push("MOP-OFF · done"));
      else if ((mw.phase === "ready" || mw.phase === "play") && mw.field) {
        const cv = document.querySelector('canvas[aria-label="Mop-Off"]'),
          F = mw.field,
          row = (window.__mopRow = ((window.__mopRow || 0) + 1) % 18),
          y = 30 + row * 38,
          pt = (type, x) => cv.dispatchEvent(new PointerEvent(type, { pointerId: 1, pointerType: "touch", isPrimary: true, bubbles: true, cancelable: true, clientX: F.x + x * F.k, clientY: F.y + y * F.k }));
        pt("pointerdown", 205);
        for (let x = 205; x <= 385; x += 15) (pt("pointermove", x), ss.tick(1 / 60));
        pt("pointerup", 385);
      }
      for (let k = 0; k < 6; k++) ss.tick(1 / 30);
      still = 0;
      continue;
    }
    const mo = eb && eb.mopoff ? eb.mopoff() : null;
    if (mo) {
      if (mo.phase === "ready") (eb.mopoffTap("down", mo.mops.x, mo.mops.y), eb.mopoffTap("up", mo.mops.x, mo.mops.y), acts.push("MOP-OFF · start"));
      else if (mo.phase === "play" && mo.dirty) (eb.mopoffTap("down", mo.dirty.x, mo.dirty.y), eb.mopoffTap("up", mo.dirty.x, mo.dirty.y));
      else if (mo.closes) (eb.mopoffTap("down", 10, 400), acts.push("MOP-OFF · done"));
      for (let k = 0; k < 6; k++) ss.tick(1 / 30);
      still = 0;
      continue;
    }
    if (es && es.cu && n.ctrl && !n.cur && n.q.length === 0) {
      const P = eb.place;
      ss.drawFrame(); // (a kid sees the close-up before he taps it)
      if (es.step === "pad") {
        for (const d of P.OFFICE_CODE) (ss.tapAt(P.keyAt(d).x, P.keyAt(d).y, false), ss.tick(0.05));
        acts.push("TYPE · " + P.OFFICE_CODE);
      } else if (es.step === "site") {
        esRoom = n.room;
        // (round 7, q: 124: the Universal Postal Service page, one tap a page: SCHEDULE A PICKUP, BIG, GOAT STUFF)
        const pg = es.sitePage || 0,
          b = [P.SITE.schedule, P.SITE.sizes[2], P.SITE.inside[1], P.SITE.to[0]][pg];
        ss.tapAt((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, false);
        acts.push("TAP · " + ["SCHEDULE A PICKUP", "BIG", "GOAT STUFF", "MARS"][pg]);
      } else if (es.step === "drawplan") {
        // (round 7, q: 132: the plan at his desk, one picture a tap)
        const o = ss.offerNow();
        o && (o.f(), acts.push(o.verb + (o.cap ? " · " + o.cap : "")));
      } else if (es.step === "label") {
        // the printed label (51): his paw takes it
        ss.tapAt(480, 600, false);
        acts.push("TAKE · label");
      } else if (es.step === "snacks" || es.step === "food") {
        const i = P.SNACKS.kinds.findIndex((_, k) => !es.snacks.gone[k]);
        if (i >= 0 && !es.snacks.carry) (ss.tapAt(P.SNACKS.at[i].x, P.SNACKS.at[i].y, false), acts.push(es.step === "food" ? "LEAVE · food" : "TAKE · snack"));
        for (let k = 0; k < 12; k++) ss.tick(0.05);
      }
      ss.tick(0.05);
      still = 0;
      continue;
    }
    if (n.ctrl && !n.cur && n.q.length === 0 && (n.scene || "")[0] === "Q") {
      if (n.scene === "Q5") {
        const rolls = ss.spotsNow().filter((s) => s && s.verb === "ROLL");
        if (rolls.length !== 1 || !(rolls[0].r > 0) || rolls[0].x < 100) return { end: "vent-roll", rolls, acts, texts: texts(), state: ss.ch1State(), shown: [], tally: [] };
      }
      // (round 7, q: 128: the photos are the goal now, so the route looks at them; past photo 5 the hallway robot
      // comes through: he rolls up and waits for it to pass)
      if (n.ch1Evening && n.ch1Evening.step === "dodge") {
        const o = ss.offerNow();
        o && o.verb === "ROLL" && n.ch1Evening.pose === "stand" && (o.f(), acts.push("ROLL · ball"));
        ss.tick(0.05);
        still = 0;
        continue;
      }
      // Optional bedroom inspections are tested separately; this route follows the story goal.
      // A spot with a place to stand: a circle (r) or a box (the home-alone desk). A doorway the party walks him
      // through has no button: standing in it is the action.
      const spots = ss.spotsNow().filter((s) => s && (s.verb || s.r > 0 || s.box) && (s.r > 0 || s.box) && s.id !== "home-calendar");
      const spot = spots[0];
      // (a moment with nothing to do while a short animation plays, e.g. the vent room's bleats: wait it out)
      // (the office robot's visit goes on while he is rolled up in the knee-hole, a few seconds: wait it out)
      if (!spot && (window.__ptNoSpot = (window.__ptNoSpot || 0) + 1) < (n.ch1Escape && n.ch1Escape.step === "hidden" ? 400 : 100)) {
        ss.tick(0.05);
        continue;
      }
      window.__ptNoSpot = 0;
      if (!spot) {
        end = "no-spot " + n.scene + (n.ch1Evening ? " ev:" + n.ch1Evening.step + ":" + n.ch1Evening.pose + ":" + !!n.ch1Evening.alarm + ":" + n.ctrl : "");
        break;
      }
      // (the spot names who stands there: Squatch, or Mops when the player is Mops: the escape's 44a to 44d)
      const who = spot.who === "mo" ? n.mo : n.sq;
      // (a reach spot, act-spot.js fix 33, has no floor point: it works from anywhere in its box; stand just in front
      // of the thing, inside the box)
      const stand = spot.reach && spot.thing ? { x: (spot.thing.x0 + spot.thing.x1) / 2, y: Math.min(spot.box.y1 - 2, spot.thing.y1 + 6) } : spot;
      who.x = stand.x;
      who.y = stand.y;
      spot.who === "mo" || (n.sqPose = "stand");
      ss.drawFrame();
      ss.tick(0.05);
      if (!spot.verb) {
        acts[acts.length - 1] === "WALK · " + spot.id || acts.push("WALK · " + spot.id);
        ss.tick(0.05);
        still = 0;
        continue;
      }
      const act = ss.offerNow();
      if (!act || !act.f) {
        end = "no-act " + n.scene + " " + (act && act.verb);
        break;
      }
      acts.push(act.verb + (act.cap ? " · " + act.cap : ""));
      act.f();
      ss.tick(0.05);
      still = 0;
      continue;
    }
    ss.tick(0.05);
    const mark = n.scene + "|" + (n.cur && n.cur.k) + "|" + texts().length + "|" + (n.ch1Trail || []).length;
    if (mark === last) {
        if (++still > 800) {
        end = "frozen " + mark;
        break;
      }
    } else {
      last = mark;
      still = 0;
    }
  }
  const shown = ss.shown();
  return {
    end,
    acts,
    texts: texts(),
    state: ss.ch1State(),
    shown: [...shown, ...(window.SSQ.beat("ch1-escape") ? window.SSQ.beat("ch1-escape").debug().words : [])].filter((s) => /IDEAS FOR GUARDIANS|HAVE YOU SEEN|SCHEDULE A PICKUP|PULL DOWN|Brave Sasquatches|ORDER MORE ROBOTS|MARS LOST|MY GARDIANS|TIED TOGETHER|169556/.test(s)),
    tally: ss.chTally(),
    vent: n.ch1VentLunch || 0,
    paw: n.ch1Paw || 0,
    sucked: n.ch1PinkSucked || 0,
    // the lunch sneak (lunch-sneak.js): no snack behind the counter on Day 2 (N9), so no snack cake taken there
    one: n.ch1Lunch && ("pie" in n.ch1Lunch || "pies" in n.ch1Lunch) ? 1 : 0,
    lights: n.ch1Lights || 0,
    // the escape (escape.js): the slip ends in the Guardian Box, his last snack cake on the Guardians' plate, the computer's room
    escape: n.ch1Escape ? { slip: n.ch1Escape.slip, plate: n.ch1Escape.snacks.onPlate.length, bag: n.ch1Escape.snacks.bag, typed: n.ch1Escape.typed } : null,
    siteRoom: esRoom,
    brochure: !!n.ch1Brochure,
    boxed: !!(n.ch1HomeMorning && n.ch1HomeMorning.gift === "box"), // the gift in the Guardian Box (home-morning.js)
    // pickup day (pickup.js): he climbed out of his crate in the mail room; it rode on the ship
    pickup: n.ch1Pickup ? { climbed: !!n.ch1Pickup.climbed, crate: n.ch1Pickup.crate, packed: n.ch1Pickup.packed } : null,
    paper: n.ch1PaperLog || [],
    // the loading bay (loading-bay.js): where the day's two stuck copies went
    bayPapers: n.ch1Bay && n.ch1Bay.papers ? n.ch1Bay.papers.where : "",
    officeCode: window.SSQ.beat("ch1-escape").place.OFFICE_CODE,
    order: window.SSQ.beat("ch1-evening").debug().cutIns.includes("order"),
  };
});
g.check("Chapter 1 reaches the tally card", play.end === "tally", { end: play.end, acts: play.acts, scene: play.state.scene });
// The party night (src/modules/party.js): the peek, the plant, home through his door, the dress-up, out through his
// door; the party in disguise (the dance), closing time, and walking home with Mops.
// (round 9 combine: no ROLL in the bay, fix 30; ROLL behind the bar, 36; the Mop-Off cutaway, 51; ROLL at "Robot! Duck!", 55; the vent room's horns and jacket, out by the big vent, 76)
const wantActs = ["SING ALONG", "DO · homework", "PEEK · door", "HIDE · plant", "GRAB · flyer", "HIDE · plant", "WALK · go-home", "SAVE · flyer", "OPEN · closet", "DRESS beanie · head", "DRESS tophat · face", "DRESS frog · body", "WALK · go-party", "TALK · dancer", "WALK · Mops", "PUT · rocket", "STAMP · note", "PICK UP · rocket", "OPEN · closet", "PUT IN · box", "WALK · bag", "TAKE · lunch", "WALK · lu-door", "GIVE · lunch", "WALK · lu-back", "WALK · bay-hall-door", "WALK · bay-door", "HIDE · plant", "PEEK · form", "TAKE · copies", "EAT · copies", "TALK · Squatch", "SPIT · bin", "PICK UP · box", "GIVE · box", "WALK · bay-home", "WALK · bay-walk", "ROLL · ball", "LOOK · photos", "ROLL · ball", "WALK · ev-hall", "HIDE · bar", "ROLL · ball", "GREET · kid", "TALK · family", "WALK · ev-home", "OPEN · box", "BITE · cake", "HOLD UP · brochure", "SHOW · brochure", "ASK · again", "SLEEP · bed", "WALK · ev-out", "WALK · ev-hallway", "WALK · ev-bay", "GRAB · copies", "MARK · box", "POST · mailbox", "HIDE · crate", "WALK · ev-bayout", "WALK · ev-hall", "WALK · ev-home", "SLEEP · bed", "WALK · es-patch", "MOP-OFF · start", "MOP-OFF · done", "WALK · es-door", "SHOW · brochure", "LOOK · crate", "LOOK · calendar", "DRAW · plan", "DRAW · plan", "DRAW · plan", "WALK · es-door", "WALK · es-vent", "ROLL · ball", "LIGHT · lamp", "LOOK · wall", "LOOK · toy bin", "LOOK · papers", "TAKE · pink slip", "GRAB · pink slip", "WALK · es-door", "TYPE · code", "TYPE · 169556", "USE · computer", "HIDE · desk", "USE · computer", "TAP · SCHEDULE A PICKUP", "TAP · BIG", "TAP · GOAT STUFF", "TAP · MARS", "TAKE · label", "WALK · es-door", "TAKE · snack", "TAKE · snack", "TAKE · snack", "TAKE · snack", "LEAVE · food", "WALK · es-door", "OPEN · closet", "PUT IN · box", "OPEN · box", "READ · note", "PACK · note", "EAT · poster", "PACK · box", "PACK · bucket", "PACK · snacks", "PUT ON · label", "GET IN · crate", "WALK · pk-door", "WALK · pk-row", "WALK · pk-bucket", "SPILL · bucket", "KNOCK · crate", "CLIMB OUT · crate", "HIDE · mailbox", "WALK · pk-vent", "PICK UP · boomerangs", "PICK UP · jacket", "DRESS beard · chin", "DRESS horns · head", "DRESS jacket · body", "PRACTICE · bleat", "PRACTICE · bleat", "PRACTICE · bleat", "WALK · pk-vent-out", "WALK · pk-box", "PICK UP · box", "WALK · pk-to-scan", "BLEAT · robot", "WALK · pk-go-ship", "WALK · pk-board", "PRESS · beard", "CLIMB · ramp", "PLAY · tape", "ZOOM · in", "OPEN · box", "BITE · cake", "HIDE · crate", "BLEAT · crew"];
g.check("the player does the new actions in order", JSON.stringify(play.acts) === JSON.stringify(wantActs), play.acts);
const must = [
  "Stormtop Cloud Resort, floating above Jupiter.",
  "This is Squatch. He's a Sasquatch.",
  "\u266A I'm floating in space! \u266A",
  "\u266A Weeee-eenn-nnttt! \u266A",
  "Mmf mmf... mm-mmf... mmf!",
  "Robots?",
  // The party plan trims the welcome to three Isfred lines (src/modules/party-lines.js), with the teach card
  // between (no count-in when the band starts: Brian 2026-11-28, 2026-11-30).
  "Stay out of their sight!",
  "Let's give a big hello",
  "to our friends from Bleep-Bloop Robotics!",
  "Soon their helper robots will be here.",
  "They'll do the janitor work.",
  // his worry, right after the robots line (Brian 2026-11-25)
  "Robots for janitor work? That's Mops's job!",
  "And now... put your hands together for the Croc Boys!",
  // watching the band, before P4 (Brian 2026-12-06: replaces "I have to show Mops." and the dance wish)
  "I better grab that flyer and save it for Mops.",
  // at home after the flyer sneak (Brian 2026-11-25, showing-5 note 2: "Phew", the flyer under the bed, two thoughts)
  "Phew, made it!",
  "That party looked so fun.",
  "I'll sneak back in a costume and dance!",
  // Closing time and the walk home with Mops (party-endings.js); the raid and Mops finding the flyer went with
  // the old free play.
  "The party's over. Good night, Stormtop!",
  "Everyone out there has someone.",
  "You have me.",
  "The Guardians came! They always come when I'm scared.",
  "He forgot his lunch!",
  "My lunch! You're the best.",
  // the loading bay, rebuilt from the story pass of 2026-11-26 (loading-bay-lines.js): a few lines from each beat
  "Universal Postal Service ship arriving!",
  `The ${SNACK.name} ship!`,
  "Hide when I say hide.",
  "Quick! Someone's coming!",
  "NO FUR. PROCEED.",
  "Fur in the vents... that was me.",
  "It's made of hair.",
  "Mops, don't worry.",
  "Here's the code to unlock the door.",
  "Left one of the copies in the office.",
  "What do I do with the other two?",
  "I'll take care of it.",
  "Delicious.",
  "You're gumbling! (goat mumbling)",
  "I can't understand you with paper in your mouth.",
  "Ptoo!",
  "They never forget.",
  "Big hairball.",
  "What's the difference between fur and hair?",
  "Paperwork.",
  // (round 7, 2026-11-27: the brochure scene as Mops, the M moment, the fight)
  "Behind the bar. Quick.",
  "You missed a corner.",
  "The Great Red Storm is passing!",
  "Red like Mars.",
  `The ${FAMILY.NAME}!`,
  "The only goat janitor in the whole galaxy.",
  `Hey. What were you saying about ${FAMILY.name}?`,
  "A family of Wookiees makes them.",
  "You can only get them at their stand.",
  "In fact, I've got a brochure here.",
  "Take this home.",
  "We'll talk tonight.",
  "No fizz.",
  "We always thought it said STARS.",
  "Maybe it's MARS!",
  "That evening…",
  "Mops! Look. Maybe my crate says MARS.",
  "The man said Wookiees. You're not a Wookiee.",
  "...The Guardians are different.",
  "Why won't you help me find my family?",
  "I AM your family.",
  "Maybe my REAL family wouldn't make me hide!",
  "Go to bed.",
  "These floors won't mop themselves.",
  "These floors won't mop themselves...",
  "The pink slip!",
  "If they replace Mops...",
  "MAIL SCANNED.",
  "PAWATURE ACCEPTED.",
  "No! The pink one!",
  "It's done.",
  // (the escape rebuilt from the story pass of 2026-11-26: escape-lines.js; "Six days later" is drawn on the home
  // calendar now, tests/escape-mops.mjs)
  "ROBOT SIDE. GOAT SIDE.",
  "The manager lied to me.",
  "Squatch was right.",
  "They're replacing me.",
  `Let's go find that ${FAMILY.name} stand.`,
  "It was on the form. I... never mind.",
  "Didn't a copy get sucked into a vent?",
  "Goat-sized. You keep watch.",
  "I hope he didn't read the order form.",
  "Mmf! Mmf mmf!",
  "You're gumbling again!",
  "Get it before he sees it.",
  "This time, take all the snacks you want.",
  "What about the Guardians?",
  "Squatch! Get out.",
  `${FAMILY.FADED} SOUNDS GROSS.`,
  "They open every crate now.",
  "Take it. You need it more.",
  "The spare jacket. The beard. And the boomerangs.",
  "More bleat. Less roar.",
  "...PROBABLY.",
  "Send in Mops for his Employee of the Month photo.",
  "Mops isn't here.",
  "Not here? He can't live off the station!",
  "He was replaced by the new robot shipment.",
  "I never ordered a replacement! Get me the security tapes.",
  "Later that evening...",
  "A Wookiee!",
  "Call from Stormtop.",
  "He's with me.",
];
let at = -1;
const order = must.map((line) => {
  const i = play.texts.indexOf(line, at + 1);
  if (i > at) at = i;
  return [line, i];
});
g.check("the story lines show in cartoon order", order.every(([, i]) => i >= 0), order.filter(([, i]) => i < 0).map(([line]) => line));
g.check(
  // (Brian 2026-12-11: the crew rips the costume off in the hold, so at the chapter's end it is off)
  "Squatch hid in his crate on pickup day, climbed out (the crate rode on without him), then wore the costume, and the hold's rip took it off",
  play.state.didBall === true && play.pickup && play.pickup.climbed === true && play.pickup.crate === "ship" && ["DRESS jacket · body", "PRESS · beard"].every((a) => play.acts.includes(a)) && play.state.costume === false,
  { state: play.state, pickup: play.pickup },
);
const walks = walkChanges(play.state.trail);
g.check("every room change walks off and walks in", walks >= 12, { walks, sample: play.state.trail.slice(0, 8) });
const doors = doorUses(play.state.walks);
const offPicture = (play.state.walks || []).filter((w) => w.x < 0 || w.x > 960 || w.y < 0 || w.y > 640);
g.check("walks stay on the picture", offPicture.length === 0, offPicture.slice(0, 6));
g.check(
  "the office computer is in the office (R84) and the walks still use the hall doors",
  // (the evening, evening.js, and pickup day, pickup.js, walk him home through their own doorways now, logged at the
  // doorway he left by, so no walk home through the hall's door is the older program's any more: the walks over to
  // the hall are what is counted)
  play.siteRoom === "office" && doors.overHall >= 2,
  { siteRoom: play.siteRoom, doors, walks, log: (play.state.walks || []).filter((w) => w.phase !== "off").map((w) => w.phase[0] + ":" + w.room + ":" + w.x + "," + w.y) },
);
const paper = play.paper || [];
const pawsAt = paper.indexOf("paws");
const ventAt = paper.indexOf("vent");
g.check(
  "the copies end in the bin in the bay (the bay keeps where they are, loading-bay.js), and the vent is only after the paw check",
  pawsAt >= 0 &&
    play.bayPapers === "bin" &&
    (ventAt < 0 || ventAt > pawsAt) &&
    play.vent === 0 &&
    play.paw === 1 &&
    play.sucked === 1 &&
    play.one === 0 &&
    play.lights === 1 &&
    // (the old keypad's code and the brochure in his paw were the older program's; the escape's keypad, typed below,
    // and the brochure pinned on the home wall, tests/escape-home.mjs, are the joined game's)
    play.officeCode === "169556" &&
    play.escape &&
    play.escape.typed === "169556" &&
    play.boxed &&
    play.escape.plate === 1 &&
    play.escape.bag === 4 &&
    play.escape.slip === "box" &&
    !!play.pickup &&
    play.pickup.packed.box &&
    play.pickup.packed.bucket,
  { paper, vent: play.vent, paw: play.paw, bayPapers: play.bayPapers, sucked: play.sucked, one: play.one, lights: play.lights, code: play.code, officeCode: play.officeCode, brochure: play.brochure, escape: play.escape, boxed: play.boxed, pickup: play.pickup },
);
g.check(
  "the paw-order close-up opened (its words are measured in tests/evening.mjs), and the Guardian box is drawn (the vent board is the locked picture's own pixels: tests/mars-letter-out.mjs)",
  // (ORDER MORE ROBOTS is on the pink sheet in the evening's paw-order close-up, src/modules/evening.js; the Guardian
  // Box: its close-up on pickup day, opened with OPEN · box, src/modules/pickup.js)
  play.order && play.acts.includes("OPEN · box") && !!play.pickup && play.pickup.packed.box,
  { shown: play.shown, order: play.order },
);
g.check("the snack site's buttons are drawn", play.shown.includes("SCHEDULE A PICKUP"), play.shown);
// The red FUR alarm is part of the locked party hall picture now (its words are in the picture, not drawn text):
// it shows on the back wall, by the hallway doorway, during the party.
const { HALL } = await import(new URL("../src/modules/party-hall.js", import.meta.url).href);
const red = await page.evaluate((a) => {
  const ss = window.__ss;
  const n = ss.op;
  n.q = [];
  n.cur = null;
  window.SSQ.beat("ch1-party").jump("P2");
  // past the fade into the room
  for (let i = 0; i < 30; i++) ss.tick(0.05);
  ss.drawFrame();
  const cv = document.querySelector("canvas[width='960']") || document.querySelector("canvas");
  const k = cv.width / 960;
  const cx = cv.getContext("2d", { willReadFrequently: true });
  let reds = 0,
    all = 0;
  for (let y = a.y0 + 2; y < a.y1 - 2; y += 2)
    for (let x = a.x0 + 2; x < a.x1 - 2; x += 2) {
      const p = cx.getImageData(Math.round(x * k), Math.round(y * k), 1, 1).data;
      all++;
      p[0] > 170 && p[1] < 110 && p[2] < 110 && reds++;
    }
  return { room: n.room, reds, all };
}, HALL.alarm);
g.check("the red FUR alarm shows on the party hall's back wall", red.room === "hall" && red.reds > red.all * 0.25, red);
g.check("a clean chapter still earns the never-caught bonus", play.tally.some((line) => line.includes("Squatch got through this whole chapter without being caught")), play.tally);

// The balloon that stayed in later hall scenes went with the old free play on purpose (party rebuild, half two),
// and so did the snack bar cut-in: the snack close-up is checked in tests/party-free.mjs.
g.check("no page errors", errors.length === 0, errors);
// (the keypad's wrong key and the code are checked in tests/escape.mjs)
await ctx.close();
await g.finish("ch1-playthrough");

function doorUses(walks) {
  const use = { backHall: 0, backHome: 0, overHall: 0, overDelivery: 0 };
  for (let i = 0; i < walks.length - 1; i++) {
    const a = walks[i],
      b = walks[i + 1];
    if (a.phase !== "edge" || b.phase !== "in") continue;
    if (a.room === "hangar" && b.room === "hall" && a.x < 160 && b.x > 800) use.backHall++;
    if (a.room === "hall" && b.room === "closet" && a.y > 560 && b.x > 800) use.backHome++;
    // (the walks the escape and pickup day let him do himself log the doorway he left by at both ends: escape-doors.js;
    // the hall's bottom door is at y 556 there)
    if (a.room === "closet" && b.room === "hall" && a.x > 800 && (b.y > 550 || b.x > 800)) use.overHall++;
    if (a.room === "hall" && b.room === "hangar" && a.x > 800 && b.x < 160) use.overDelivery++;
  }
  return use;
}
function walkChanges(trail) {
  let changes = 0;
  for (let i = 1; i < trail.length; i++) {
    if (trail[i].room === trail[i - 1].room) continue;
    const before = trail.slice(Math.max(0, i - 6), i);
    const after = trail.slice(i, Math.min(trail.length, i + 6));
    const moved = (pts) =>
      pts.length >= 2 && Math.hypot(pts[pts.length - 1].x - pts[0].x, pts[pts.length - 1].y - pts[0].y) > 30;
    if (moved(before) && moved(after)) changes++;
  }
  return changes;
}
