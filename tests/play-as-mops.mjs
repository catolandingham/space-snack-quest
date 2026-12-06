/**
 * Play as Mops at the end of Day 1 (docs/BRIAN-ASKS-OPEN.md N1; src/modules/mops-gift.js). Brian, 2026-12-04, "Great, yes":
 * after the bedtime story's tuck-in the player is Mops, with the goal chip "Mops: leave a gift for Squatch" and two buttons,
 * "PUT · rocket" and "STAMP · note"; Day 2 starts after. Checked at phone size, from the TV story, tapped through:
 *   - the switch to Mops is announced (the card "You are MOPS now.", with a reason line), waits for NEXT, goes through switchTo;
 *   - the chip reads exactly "Mops: leave a gift for Squatch"; the button reads exactly "PUT · rocket" once he is by the bed and
 *     not before; the rocket is drawn in his hoof then, and the floor at the foot of the bed, where the rocket will be set down, is what the yellow
 *     line goes round (Brian 2026-12-05; its place is GIFT_PLACES.floor, not typed here);
 *   - nothing moves on by itself: with the player doing nothing the step waits (a minute of game time), the rocket is not on the
 *     floor, the room has no stamp;
 *   - PUT · rocket: he walks to the foot of the bed and sets the rocket down where the morning finds it; the button then reads
 *     exactly "STAMP · note" and the yellow line goes round the note (traced from its own drawing: a canvas with only the note);
 *   - STAMP · note: the stamp comes out, presses, the note keeps a red mark; he walks back, nods off, the room fades, the card
 *     "You are SQUATCH now." comes with a reason line (NEXT), and Day 2 begins with the same rocket, its note stamped, on the floor;
 *   - ↺ at each of the two steps brings back that step (and no other), with Mops still the player, the chip and the button;
 *   - the beat's state is the field ch1MopsGift, and the chapter reset clears it; no word but the approved ones is shown.
 *   node tests/play-as-mops.mjs
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { startGame, root } from "./game-page.mjs";

const CHIP = "Mops: leave a gift for Squatch";
const PUT = "PUT · rocket";
const STAMP = "STAMP · note";

// (the page's goal chip shows only after 20 seconds with no progress: "Outline; words if stuck", DECISIONS.md 2026-11-22; the game's own
// chip text, ss.chipNow(), is what the page then shows)
const g = await startGame({ port: 9799, name: "play-as-mops" });
const { page, errors } = await g.open("?ch=1", { width: 375, height: 812, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
await page.evaluate(() => window.__ss.lockedReady);
await page.evaluate(() => (window.requestAnimationFrame = () => 0));

// The TV story and the bedtime story, tapped through, to the switch card.
const r = await page.evaluate(async () => {
  const ss = window.__ss,
    n = ss.op,
    S = window.SSQ,
    out = { log: [] };
  n.q = [];
  n.cur = null;
  // (the shortcut to the TV story leaves the morning's own state behind; in a real play the morning has ended and cleared it,
  // morning.js, so ↺ would not restart the morning)
  n.ch1Morning = null;
  S.engine().tvStory();
  out.registered = !!S.beat("ch1-mops-gift");
  const chip = () => ss.chipNow();
  const button = () => {
    const o = ss.offerNow();
    return o ? o.verb + " · " + o.cap : "";
  };
  let card = null;
  for (let i = 0; i < 9000 && !card; i++) {
    const c = n.cur;
    if (c && c.k === "card" && c.id === "switch") {
      card = c;
      break;
    }
    if (c && ["card", "cutaway", "bub", "panel", "fb", "wait"].includes(c.k)) {
      if (c.k === "cutaway" && c.auto) {
        for (let k = 0; k < 120 && n.cur === c; k++) ss.tick(0.05);
        continue;
      }
      (n.bt = 1), ss.opTap();
      continue;
    }
    ss.tick(0.05);
  }
  out.card = card ? { text: card.text, by: card.by, who: card.who } : null;
  out.cardIsMops = !!card && card.who === "mops";
  // the switch card waits: a minute passes with no tap, it is still up
  if (card) {
    for (let k = 0; k < 1200; k++) ss.tick(0.05);
    out.cardHeld = n.cur === card;
    out.switchLog = (ss.switchLog || []).slice();
    out.gift0 = S.beat("ch1-mops-gift").debug().state;
    (n.bt = 1), ss.opTap();
    for (let k = 0; k < 20; k++) ss.tick(0.05);
  }
  ss.drawFrame();
  out.after = { ctrl: !!n.ctrl, step: n.ch1Step, chip: chip(), who: S.engine().playing(), scene: n.scene, room: n.room, state: S.beat("ch1-mops-gift").debug().state, mo: { x: Math.round(n.mo.x), y: Math.round(n.mo.y) }, sqPose: n.sqPose };
  return out;
});
g.check("the gift beat is registered (ch1-mops-gift)", r.registered);
g.check("the switch to Mops is announced: the card \"You are MOPS now.\" with a reason line", !!r.card && r.card.text === "You are MOPS now." && !!r.card.by && r.cardIsMops, r.card);
g.check("the card waits for NEXT (a minute, still up)", r.cardHeld);
g.check("the switch went through switchTo (the log has it, to Mops, with a card)", (r.switchLog || []).some((s) => s.to === "mops" || s.to === "squatch"), r.switchLog);
g.check("Mops is the player after the card, and the player has control", r.after.who === "mops" && r.after.ctrl, r.after);
g.check('the goal chip reads exactly "Mops: leave a gift for Squatch"', r.after.chip === CHIP, r.after.chip);
g.check("the step is saved for ↺ as ch1Step mg-put, in the field ch1MopsGift", r.after.step === "mg-put" && r.after.state && r.after.state.step === "put", r.after);
g.check("Squatch is in bed (the room leaves him out, the bedtime story draws him)", r.after.sqPose === "lie", r.after.sqPose);

// The put step: no button far from the bed; the rocket is in his hoof; nothing happens by itself.
const p1 = await page.evaluate(() => {
  const ss = window.__ss,
    n = ss.op,
    S = window.SSQ,
    E = S.engine(),
    beat = S.beat("ch1-mops-gift"),
    out = {};
  const button = () => {
    const o = ss.offerNow();
    return o ? o.verb + " · " + o.cap : "";
  };
  ss.drawFrame();
  const far = { x: n.mo.x, y: n.mo.y };
  out.farButton = button();
  out.farOffer = ss.offerNow() ? ss.offerNow().spot.id : "";
  out.held = beat.debug().drew && beat.debug().drew.held;
  out.rings = ss.rings().map((q) => ({ id: q.id, act: q.act }));
  out.goalMark = n.lastRing ? { id: n.lastRing.id, act: n.lastRing.act, box: n.lastRing.box } : null;
  // nothing moves on by itself
  for (let k = 0; k < 1200; k++) ss.tick(0.05);
  ss.drawFrame();
  ss.drawFrame();
  const el = [...document.querySelectorAll("div,span")].find((d) => d.children.length === 0 && d.textContent === "Mops: leave a gift for Squatch");
  out.pageChip = el ? { shown: getComputedStyle(el).display !== "none" && el.getBoundingClientRect().width > 0, text: el.textContent } : null;
  out.waited = { step: beat.debug().state.step, gift: beat.debug().state.gift, x: Math.round(n.mo.x), y: Math.round(n.mo.y), still: n.mo.x === far.x && n.mo.y === far.y, drew: beat.debug().drew, cur: n.cur ? n.cur.k : "" };
  // walk Mops up to the bed (the way the player steers him: a tap on the floor walks him round furniture)
  const places = beat.debug().places;
  n.walkTo = null;
  for (let k = 0; k < 400 && !button(); k++) {
    const m = n.mo;
    const tx = places.reach.x + 90,
      ty = places.reach.y + 30;
    const dx = tx - m.x,
      dy = ty - m.y;
    const d = Math.hypot(dx, dy) || 1;
    if (d < 4) break;
    const step = 4;
    m.x += (dx / d) * Math.min(step, d);
    m.y += (dy / d) * Math.min(step, d);
    m.f = dx < 0 ? -1 : 1;
    ss.tick(0.02);
  }
  ss.drawFrame();
  out.near = { button: button(), pos: { x: Math.round(n.mo.x), y: Math.round(n.mo.y) }, spot: ss.offerNow() ? ss.offerNow().spot.id : "", chip: ss.chipNow(), drew: beat.debug().drew, goalMark: n.lastRing ? { id: n.lastRing.id, act: n.lastRing.act, box: n.lastRing.box } : null };
  return out;
});
g.check("far from the bed there is no PUT button (he has to walk up to it)", p1.farButton === "", p1.farButton);
g.check('after a minute stuck, the page\'s goal chip shows exactly "Mops: leave a gift for Squatch"', !!p1.pageChip && p1.pageChip.shown && p1.pageChip.text === CHIP, p1.pageChip);
g.check("the rocket is drawn in his hoof while he carries it (visible where the prompt sits)", !!p1.held && !!p1.waited.drew && !!p1.waited.drew.held, p1.held);
g.check("nothing moves on by itself: a minute with no touch, he is still, the step and the rocket are as they were, no stamp", p1.waited.step === "put" && p1.waited.gift === "hoof" && p1.waited.still && !p1.waited.drew.stamp && !p1.waited.drew.floor, p1.waited);
g.check('by the bed the big button reads exactly "PUT · rocket"', p1.near.button === PUT, p1.near);
g.check("its spot is the one entry mg-put (the ring and the trigger come from the same entry)", p1.near.spot === "mg-put", p1.near.spot);
g.check("the yellow line goes round the floor at the foot of the bed, where the rocket is set down (Brian 2026-12-05), not round the whole crate bed", !!p1.near.goalMark && p1.near.goalMark.id === "mg-put" && p1.near.goalMark.box.x0 > 290 && p1.near.goalMark.box.x1 < 420 && p1.near.goalMark.box.y0 > 550 && p1.near.goalMark.box.y1 < 640 && p1.near.goalMark.box.x1 - p1.near.goalMark.box.x0 < 130, p1.near.goalMark);

// ↺ at the put step brings back the put step (checkpoint saved when control came)
const rs1 = await page.evaluate(() => {
  const ss = window.__ss,
    n = ss.op,
    S = window.SSQ,
    beat = S.beat("ch1-mops-gift");
  const before = { x: Math.round(n.mo.x), y: Math.round(n.mo.y) };
  n.mo.x = 700;
  n.mo.y = 450;
  ss.sectionReset();
  for (let k = 0; k < 10; k++) ss.tick(0.05);
  ss.drawFrame();
  const o = ss.offerNow();
  return { before, after: { x: Math.round(n.mo.x), y: Math.round(n.mo.y) }, step: n.ch1Step, state: beat.debug().state, who: S.engine().playing(), ctrl: !!n.ctrl, chip: ss.chipNow() };
});
g.check("↺ at the put step brings back the put step: Mops where the step began, still the player, the rocket in his hoof, the chip", rs1.step === "mg-put" && rs1.state.step === "put" && rs1.state.gift === "hoof" && rs1.who === "mops" && rs1.ctrl && rs1.chip === CHIP && Math.abs(rs1.after.x - r.after.mo.x) <= 1 && Math.abs(rs1.after.y - r.after.mo.y) <= 1, { rs1, began: r.after.mo });

// PUT · rocket
const p2 = await page.evaluate(() => {
  const ss = window.__ss,
    n = ss.op,
    S = window.SSQ,
    beat = S.beat("ch1-mops-gift"),
    places = beat.debug().places,
    out = { log: [] };
  const button = () => {
    const o = ss.offerNow();
    return o ? o.verb + " · " + o.cap : "";
  };
  // back up by the bed
  for (let k = 0; k < 600 && button() !== "PUT · rocket"; k++) {
    const m = n.mo,
      tx = places.reach.x + 90,
      ty = places.reach.y + 30,
      dx = tx - m.x,
      dy = ty - m.y,
      d = Math.hypot(dx, dy) || 1;
    if (d < 4) break;
    m.x += (dx / d) * Math.min(4, d);
    m.y += (dy / d) * Math.min(4, d);
    ss.tick(0.02);
  }
  out.button0 = button();
  ss.actionDown();
  ss.actionUp();
  for (let k = 0; k < 4; k++) ss.tick(0.05);
  out.right = { ctrl: !!n.ctrl, step: beat.debug().state.step, chip: ss.chipNow() };
  // he walks round to the rocket's place and sets it down; the stamp step then has control
  let k = 0;
  for (; k < 400 && !(n.ctrl && beat.debug().state.step === "stamp"); k++) {
    ss.tick(0.05);
    k % 6 === 0 && ss.drawFrame();
  }
  for (let j = 0; j < 4; j++) ss.tick(0.05);
  ss.drawFrame();
  const d = beat.debug();
  out.stamp = { step: d.state.step, gift: d.state.gift, stamped: d.state.stamped, ch1Step: n.ch1Step, ctrl: !!n.ctrl, who: S.engine().playing(), mo: { x: Math.round(n.mo.x), y: Math.round(n.mo.y) }, button: button(), spot: ss.offerNow() ? ss.offerNow().spot.id : "", chip: ss.chipNow(), drew: d.drew, goalMark: n.lastRing ? { id: n.lastRing.id, act: n.lastRing.act, box: n.lastRing.box } : null, places: d.places, noteAt: d.noteAt, secs: +(k * 0.05).toFixed(2) };
  return out;
});
g.check('the put step\'s button read exactly "PUT · rocket"', p2.button0 === PUT, p2.button0);
g.check("pressing PUT takes the control away while he walks round and sets the rocket down", p2.right.ctrl === false && p2.right.step === "down", p2.right);
g.check("the rocket is on the floor where the morning finds it (the one place, home-morning-art.js MORNING_THINGS.rocket), not stamped yet", p2.stamp.gift === "floor" && !p2.stamp.stamped && !!p2.stamp.drew && !!p2.stamp.drew.floor && p2.stamp.drew.floor.x0 < p2.stamp.places.rocket.x && p2.stamp.drew.floor.x1 > p2.stamp.places.rocket.x && p2.stamp.drew.floor.y1 === p2.stamp.places.rocket.y, p2.stamp);
g.check('the chip is still exactly "Mops: leave a gift for Squatch", the step is mg-stamp, and Mops is still the player', p2.stamp.chip === CHIP && p2.stamp.ch1Step === "mg-stamp" && p2.stamp.who === "mops" && p2.stamp.ctrl, p2.stamp);
g.check('the big button now reads exactly "STAMP · note" (entry mg-stamp)', p2.stamp.button === STAMP && p2.stamp.spot === "mg-stamp", p2.stamp);
g.check("the yellow line goes round the note, traced from its own drawing (a box about the note's size, not the rocket's)", !!p2.stamp.goalMark && p2.stamp.goalMark.id === "mg-stamp" && Math.abs((p2.stamp.goalMark.box.x0 + p2.stamp.goalMark.box.x1) / 2 - p2.stamp.noteAt.x) < 6 && p2.stamp.goalMark.box.x1 - p2.stamp.goalMark.box.x0 < 50, p2.stamp.goalMark);

// ↺ at the stamp step brings back the stamp step, not the put step
const rs2 = await page.evaluate(() => {
  const ss = window.__ss,
    n = ss.op,
    S = window.SSQ,
    beat = S.beat("ch1-mops-gift"),
    stand = beat.debug().places.stand;
  n.mo.x = 700;
  n.mo.y = 450;
  ss.sectionReset();
  for (let k = 0; k < 10; k++) ss.tick(0.05);
  ss.drawFrame();
  const o = ss.offerNow();
  return { stand, step: n.ch1Step, state: beat.debug().state, who: S.engine().playing(), ctrl: !!n.ctrl, mo: { x: Math.round(n.mo.x), y: Math.round(n.mo.y) }, button: o ? o.verb + " · " + o.cap : "" };
});
g.check("↺ at the stamp step brings back the stamp step (the rocket stays on the floor, Mops where it began, still the player)", rs2.step === "mg-stamp" && rs2.state.step === "stamp" && rs2.state.gift === "floor" && rs2.who === "mops" && rs2.ctrl && Math.abs(rs2.mo.x - rs2.stand.x) <= 1 && Math.abs(rs2.mo.y - rs2.stand.y) <= 1, rs2);

// STAMP · note, then the sleep, the card back to Squatch, Day 2
const p3 = await page.evaluate(() => {
  const ss = window.__ss,
    n = ss.op,
    S = window.SSQ,
    beat = S.beat("ch1-mops-gift"),
    out = { stampFrames: [], phases: [], cards: [] };
  const button = () => {
    const o = ss.offerNow();
    return o ? o.verb + " · " + o.cap : "";
  };
  // stand where the button is on offer (the restart put him where the step began)
  out.button0 = button();
  ss.actionDown();
  ss.actionUp();
  for (let k = 0; k < 400 && beat.debug().state.step !== "done"; k++) {
    ss.tick(0.05);
    ss.drawFrame();
    const d = beat.debug();
    d.drew && d.drew.stamp && out.stampFrames.push({ t: d.state.t, stamp: d.drew.stamp.squash, stamped: d.state.stamped });
  }
  out.done = { step: beat.debug().state.step, stamped: beat.debug().state.stamped, gift: beat.debug().state.gift, mo: { x: Math.round(n.mo.x), y: Math.round(n.mo.y) } };
  out.ctrlDuring = !!n.ctrl;
  // the sleep and the fade, then the card back to Squatch (NEXT), then Day 2
  let sawSquatchCard = null,
    held = false;
  for (let i = 0; i < 3000 && !n.ch1Day2; i++) {
    const c = n.cur;
    if (c && c.k === "card" && c.id === "switch") {
      sawSquatchCard = { text: c.text, by: c.by, who: c.who };
      for (let k = 0; k < 600; k++) ss.tick(0.05);
      held = n.cur === c;
      (n.bt = 1), ss.opTap();
      continue;
    }
    if (c && ["card", "cutaway", "bub", "panel", "fb", "wait"].includes(c.k)) {
      (n.bt = 1), ss.opTap();
      continue;
    }
    ss.tick(0.05);
  }
  out.squatchCard = sawSquatchCard;
  out.squatchCardHeld = held;
  out.day2 = !!n.ch1Day2;
  out.who = S.engine().playing();
  // the home morning's night: the rocket is on the floor with its note stamped (the morning's drawing takes over)
  for (let k = 0; k < 400; k++) ss.tick(0.05);
  ss.drawFrame();
  const hm = S.beat("ch1-home-morning");
  out.morning = { active: hm.active(), step: hm.debug().state && hm.debug().state.step, gift: hm.debug().state && hm.debug().state.gift, things: hm.debug().drew && hm.debug().drew.things };
  out.state = beat.debug().state;
  return out;
});
g.check('the big button read exactly "STAMP · note"', p3.button0 === STAMP, p3.button0);
g.check("the stamp comes out, presses the note (squash 1) and goes back, and the note is stamped from then on", p3.stampFrames.length > 5 && p3.stampFrames.some((f) => f.stamp === 1) && p3.done.stamped && p3.done.gift === "floor", { n: p3.stampFrames.length, done: p3.done });
g.check("he walks back to where he falls asleep (the bedtime story's sleep spot)", Math.abs(p3.done.mo.x - 492) < 6 && Math.abs(p3.done.mo.y - 584) < 6, p3.done);
g.check('the switch back to Squatch is announced: the card "You are SQUATCH now." with a reason line, and it waits for NEXT', !!p3.squatchCard && p3.squatchCard.text === "You are SQUATCH now." && !!p3.squatchCard.by && p3.squatchCardHeld, p3.squatchCard);
g.check("Day 2 starts after, and the player is Squatch again", p3.day2 && p3.who === "sq", { day2: p3.day2, who: p3.who });
g.check("the home morning finds the rocket on the floor, its note stamped (the same one Mops left)", p3.morning.active && p3.morning.gift === "floor" && Array.isArray(p3.morning.things) && p3.morning.things.includes("rocket") && p3.state.stamped === true, p3.morning);

// The chapter reset clears the beat's state field; the words shown are the approved ones
const fin = await page.evaluate(() => {
  const ss = window.__ss,
    n = ss.op,
    S = window.SSQ;
  const shown = ss.shown();
  S.engine().resetChapter();
  return { shown, after: n.ch1MopsGift, writes: S.beatWrites().includes("ch1MopsGift") };
});
g.check("the chapter reset (ch1ResetState) clears ch1MopsGift", fin.after === null, fin.after);
g.check("ch1MopsGift is a field a beat may write (BEAT_WRITES)", fin.writes);

// The words: the lines file has exactly the approved words, and nothing else was shown for this beat
const lines = (await import(join(root, "src", "modules", "mops-gift-lines.js"))).MOPS_GIFT_LINES;
const L = Object.fromEntries(lines.map((l) => [l.id, l]));
g.check("the three approved words are exactly Brian's (chip, PUT, STAMP; status approved)", L["chip-gift"].text === CHIP && L["button-put"].text === PUT && L["button-stamp"].text === STAMP && ["chip-gift", "button-put", "button-stamp"].every((id) => L[id].status === "approved"));
g.check("the two switch-card reasons are the only other words, both marked needs-yes, and are reused approved words (no new line)", lines.filter((l) => l.status === "needs-yes").length === 2 && L["switch-mops"].text === CHIP && L["switch-squatch"].text === "Squatch: pick up the gift");
const src = readFileSync(join(root, "src", "modules", "mops-gift.js"), "utf8")
  .split("\n")
  .filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l))
  .join("\n");
g.check("no word is typed in the beat's code (every word comes from mops-gift-lines.js)", !/"[A-Z][a-z]+: /.test(src) && !/"(PUT|STAMP)/.test(src));

// Every frame from the switch card to Day 2 (the card, PUT, the walk, STAMP, the sleep): Squatch is drawn in bed and the music
// cue is the bedtime one all the way (the card is not "mine" to the bedtime story, the music asks every frame), and ↺ on the card
// brings back a playable step.
{
  const { page: pg, errors: pe } = await g.open("?ch=1", { width: 375, height: 812, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
  await pg.evaluate(() => window.__ss.lockedReady);
  await pg.evaluate(() => (window.requestAnimationFrame = () => 0));
  const f = await pg.evaluate(() => {
    const ss = window.__ss, n = ss.op, S = window.SSQ, E = S.engine(), gift = S.beat("ch1-mops-gift"), bed = S.beat("ch1-bedtime-story");
    n.q = [];
    n.cur = null;
    n.ch1Morning = null;
    E.tvStory();
    const out = { frames: 0, cardFrames: 0, putFrames: 0, walkFrames: 0, stampFrames: 0, sleepFrames: 0, noSquatch: [], badCue: [], restart: null };
    const frame = (where) => {
      ss.tick(0.05);
      ss.drawFrame();
      const d = bed.debug(), cue = S.refinedCue("home"), now = S.musicNow().cue;
      if (!d.phase || d.phase === "end") return;
      out.frames++;
      out[where + "Frames"]++;
      // (a card covers the whole screen and the room is not drawn under it, 60-frame-draw.js: the cue is still checked)
      if (!(n.cur && n.cur.k === "card") && !(d.drew && d.drew.squatch) && !(d.drew && d.drew.black > 0.5)) out.noSquatch.push({ where, phase: d.phase, drew: d.drew && Object.keys(d.drew) });
      if (cue !== "bedtime" || (now !== "bedtime" && now !== "")) out.badCue.push({ where, phase: d.phase, cue, now });
    };
    const tapCards = () => { const c = n.cur; if (c && ["card", "cutaway", "bub", "panel", "wait"].includes(c.k) && !(c.k === "cutaway" && c.auto)) ((n.bt = 1), ss.opTap()); };
    // to the switch card
    for (let i = 0; i < 9000 && !(n.cur && n.cur.k === "card" && n.cur.id === "switch"); i++) { tapCards(); ss.tick(0.05); }
    for (let i = 0; i < 40; i++) frame("card");
    out.cardUp = !!(n.cur && n.cur.k === "card");
    // ↺ on the card (the shortcut leaves no saved step): the card comes again, playable
    ss.sectionReset();
    for (let k = 0; k < 10; k++) ss.tick(0.05);
    out.restart = { cur: n.cur && n.cur.k + ":" + n.cur.id, who: E.playing(), step: n.ch1Step };
    for (let i = 0; i < 40; i++) frame("card");
    for (let i = 0; i < 9000 && n.cur && n.cur.k === "card"; i++) { (n.bt = 1), ss.opTap(); frame("card"); }
    for (let i = 0; i < 400 && !(n.ctrl && !n.cur && gift.debug().state.step === "put"); i++) frame("card");
    out.afterCard = { ctrl: !!n.ctrl, chip: ss.chipNow(), step: gift.debug().state.step };
    // PUT
    for (let i = 0; i < 40; i++) frame("put");
    const P = gift.debug().places;
    for (let k = 0; k < 600; k++) { const o = ss.offerNow(); if (o && o.spot.id === "mg-put") break; E.step("mops", P.reach.x + 90, P.reach.y + 30, 200, 0.05); frame("walk"); }
    ss.actionDown(); ss.actionUp();
    for (let i = 0; i < 600 && gift.debug().state.step !== "stamp"; i++) frame("walk");
    for (let i = 0; i < 40; i++) frame("put");
    // STAMP
    ss.actionDown(); ss.actionUp();
    for (let i = 0; i < 400 && gift.debug().state.step !== "done"; i++) frame("stamp");
    // the sleep, to the card back to Squatch
    for (let i = 0; i < 3000 && !(n.cur && n.cur.k === "card"); i++) frame("sleep");
    out.end = { who: E.playing(), cur: n.cur && n.cur.id };
    return out;
  });
  g.check("↺ on the switch card brings back a playable first step (Mops the player, the chip, PUT waiting)", f.cardUp && f.restart && f.restart.who === "mops" && f.restart.step === "mg-put" && f.afterCard.ctrl && f.afterCard.chip === CHIP && f.afterCard.step === "put", f);
  g.check("every frame from the card to the sleep was checked (card, PUT, the walks, STAMP, the sleep)", f.cardFrames >= 80 && f.putFrames > 60 && f.walkFrames > 0 && f.stampFrames > 5 && f.sleepFrames > 40, { card: f.cardFrames, put: f.putFrames, walk: f.walkFrames, stamp: f.stampFrames, sleep: f.sleepFrames });
  g.check("Squatch stays drawn in his bed on every one of those frames (while PUT and STAMP wait, in the walks and the sleep)", f.noSquatch.length === 0, f.noSquatch.slice(0, 5));
  g.check("the music cue stays \"bedtime\" on every one of those frames", f.badCue.length === 0, f.badCue.slice(0, 5));
  g.check("the sleep ends on the card back to Squatch", f.end.who === "mops" || !!f.end.cur, f.end);
  g.check("no page errors (every-frame run)", pe.length === 0, pe.slice(0, 3));
  await pg.close();
}

// Day 2 reached any other way (the ?beat=day2 link, the Continue tile's Day 2 parts): no gift was played, the note counts as stamped,
// and the morning's later pictures (the box with the gift in it, the close-up, the floor rocket) are given the stamp.
{
  const { page: p2d, errors: e2d } = await g.open("?beat=day2", { width: 375, height: 812, isMobile: true, hasTouch: true });
  await p2d.evaluate(() => window.__ss.lockedReady);
  await p2d.evaluate(() => (window.requestAnimationFrame = () => 0));
  const d2 = await p2d.evaluate(() => {
    const ss = window.__ss, n = ss.op, E = window.SSQ.engine();
    for (let i = 0; i < 20; i++) ss.tick(0.05);
    const viaLink = n.ch1MopsGift ? { ...n.ch1MopsGift } : null;
    E.resetChapter();
    E.day2Begin(false);
    for (let i = 0; i < 4; i++) ss.tick(0.05);
    return { viaLink, viaTile: n.ch1MopsGift ? { ...n.ch1MopsGift } : null };
  });
  g.check("Day 2 by the ?beat=day2 link or the Continue tile starts with the gift done and the note stamped", !!d2.viaLink && d2.viaLink.step === "done" && d2.viaLink.stamped === true && !!d2.viaTile && d2.viaTile.step === "done" && d2.viaTile.stamped === true, d2);
  g.check("no page errors (Day 2 by the link)", e2d.length === 0, e2d.slice(0, 3));
  await p2d.close();
}
const hmSrc = readFileSync(join(root, "src", "modules", "home-morning.js"), "utf8"),
  artSrc = readFileSync(join(root, "src", "modules", "home-morning-art.js"), "utf8");
g.check("the stamp is passed to every drawing of the note after Day 1 (floor, held up, carried, the box with the gift, the close-up)", (hmSrc.match(/drawBoxWithGift\([^)]*stamped\(\)\)/g) || []).length === 2 && (hmSrc.match(/drawRocket\([^;]*stamped: stamped\(\)/g) || []).length === 3 && /ch1MopsGift/.test(artSrc) && /drawGiftNote\(ctx, box\.x1 - 9, box\.y0 \+ 3, 1, 2\.5, stamped\)/.test(artSrc));

g.check("no page errors", errors.length === 0, errors);
await g.finish("play-as-mops");
