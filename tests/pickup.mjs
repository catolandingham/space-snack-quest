/**
 * Pickup day (src/modules/pickup.js), Chapter 1 beats 53 to 61, at phone size, played the way the playthrough robot
 * plays: NEXT on every bubble and card, and at each step the player controls, the walker stands on the step's spot and
 * presses its button. Checked as the player meets them:
 *   53: OPEN · box (the note already lies in it, a pink corner showing), READ · note, its close-up; PACK · note covers the pink; the
 *       switch to Mops, straight to the poster (combine fix 6: no shed fur on the crate, no wipe step); EAT · poster (a pale square where the
 *       STAY IN HERE poster hung); PACK · box, PACK · bucket, four things off the walls (pale squares); the PA;
 *       PUT ON · label (FOR PICKUP.); GET IN · crate and Mops's hair laid over him on purpose; the push as Mops through
 *       the hall (the guests' "Hi, Mops!") and the hallway (the robot reads the label) to the mail room;
 *   54: no slat view: his eyes in his crate; one upgraded robot's lines; the first crate opened, scanned, up the ramp;
 *   55: KNOCK · crate, SPILL · bucket by the floor vent (the robot leaves the mail room to clean); CLIMB OUT · crate;
 *       ROLL · ball only while a robot's cone is near him (fixer 2 (j)); HIDE · mailbox (Brian's #118 B); the held moment; Mops leads the robots away;
 *       the sneak into the big vent; the vent room (round 9, fixes 74 and 76).
 *   56 to 61: played the same way to the tally card (the snip, the dress-up's button, three bleats, the last walk, the
 *       scanner, the beard slipping off in the room, the office, the one tape, the hold, the crew's walk down the
 *       stairs and BLEAT · crew).
 * Also: every line's words come from the lines files; ↺ in a step he controls brings it back, and between steps goes
 * back to the last one he did; the chapter reset forgets pickup day; a robot that sees him sneaking shows "?", then the
 * alarm and a guard; a guest's cone on him in costume ("?", BLEAT · guest, the beard slipping, PRESS · beard); the old
 * code is gone from src/game.
 *   node tests/pickup.mjs
 */
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { startGame, root } from "./game-page.mjs";

const M = (f) => join(root, "src", "modules", f);
const { PICKUP_LINES } = await import(M("pickup-lines.js"));
const { FAMILY } = await import(M("snack-name.js"));
const g = await startGame({ port: 9789, name: "pickup" });

// ---------- without a browser ----------
const ids = PICKUP_LINES.map((l) => l.id);
g.check("every pickup line has a unique id", new Set(ids).size === ids.length);
g.check("no line is marked approved without Brian's yes in its source", PICKUP_LINES.filter((l) => l.status === "approved").every((l) => /Brian/.test(l.source)));
g.check("every button reads VERB · thing", PICKUP_LINES.filter((l) => l.who === "button").every((l) => / · /.test(l.text)), PICKUP_LINES.filter((l) => l.who === "button" && !/ · /.test(l.text)));
{
  const pass = readFileSync(join(root, "docs", "CH1-STORY-WALKTHROUGH.md"), "utf8");
  g.check("the decided words stay word for word (\"More bleat. Less roar.\", the office lines)", ["More bleat. Less roar.", "Send in Mops for his Employee of the Month photo.", "I never ordered a replacement! Get me the security tapes."].every((w) => pass.includes(w) && PICKUP_LINES.some((l) => l.text === w)));
}
{
  // (Brian 2026-11-28, "Let's do both recommended placements": baby Squatch's two recordings, in the repo with their credit)
  const { existsSync } = await import("node:fs");
  const credits = readFileSync(join(root, "sounds", "CREDITS.txt"), "utf8");
  g.check("baby Squatch's recordings are in sounds/ with their credit line, word for word", existsSync(join(root, "sounds", "baby-babble.mp3")) && existsSync(join(root, "sounds", "baby-singing.mp3")) && credits.includes("baby-babble.mp3 and baby-singing.mp3: recorded by a family member, used with permission"));
}
const game = readdirSync(join(root, "src", "game")).map((f) => readFileSync(join(root, "src", "game", f), "utf8")).join("\n");
const gone = ["ch1PackStart", "ch1PackBox", "ch1PackBucket", "ch1ToPickup", "ch1PickupWatch", "ch1CostumeReady", "ch1Jacket", "ch1LastWalk", "ch1TakeDrawing", "ch1ToScanner", "ch1Leave()", "ch1AtScanner", "ch1Board", "ch1Trim", "drawPickupLoad", '"pack1"', '"keepsake"'];
g.check("the old beats 53 to 61 are gone from src/game", gone.every((f) => !game.includes(f)), gone.filter((f) => game.includes(f)));

const { page, errors } = await g.open("?beat=pickup", { width: 375, height: 812, isMobile: true, hasTouch: true });
await page.evaluate(() => window.__ss.lockedReady);

const run = await page.evaluate(
  async ({ L }) => {
    const ss = window.__ss,
      n = ss.op,
      B = window.SSQ.beat("ch1-pickup"),
      d = () => B.debug(),
      S = () => d().state,
      W = Object.fromEntries(L.map((l) => [l.id, l.text]));
    const out = { said: [], acts: [], steps: [], marks: {}, cu: {} };
    const tick = (s = 0.05) => ss.tick(s);
    // the boomerangs' red (disguise-art.js DG_RED, #e23b3b) on the game's canvas: only the rip's flying boomerangs paint it once he is plain
    const redNow = () => {
      const cv = [...document.querySelectorAll("canvas")].sort((a, b) => b.width * b.height - a.width * a.height)[0];
      const data = cv.getContext("2d").getImageData(0, 0, cv.width, cv.height).data;
      let k = 0;
      for (let i = 0; i < data.length; i += 4) if (Math.abs(data[i] - 226) <= 4 && Math.abs(data[i + 1] - 59) <= 4 && Math.abs(data[i + 2] - 59) <= 4) k++;
      return k;
    };
    const say = () => (n.cur && n.cur.k === "bub" ? n.cur.b.text : n.cur && n.cur.k === "card" ? n.cur.text : "");
    // NEXT on whatever is up, until control comes back or the step changes to `until`
    const nextAll = (stopStep, max = 400) => {
      for (let i = 0; i < max; i++) {
        if (stopStep && S() && S().step === stopStep && n.ctrl && !n.cur) return true;
        // the rip's pieces in the air (pickup-rip.js), drawn by the hold between "Hold still, goat." and "My disguise!"
        const sl = S();
        if (sl && sl.place === "hold" && sl.ripAt >= 0 && sl.ripAt != null) {
          ss.drawFrame();
          const r = d().drew || {};
          r.rip != null && (out.ripSeen = out.ripSeen || []).push({ crew: r.crew, sq: { x: Math.round(n.sq.x), y: Math.round(n.sq.y) }, k: r.rip, costume: !!n.costumeOn, drawn: r.costume, said: out.said[out.said.length - 1], red: redNow() });
        }
        if (n.cur) {
          n.cur.k === "panel" && n.cur.id === "tally" && (out.tally = true);
          const s = say();
          !out.tally && s && out.said[out.said.length - 1] !== s && out.said.push(s);
          // (Brian 2026-12-11) the rip in the hold: the costume switch, and whether the hold draws him dressed, at each of its lines
          if ([W["crew-hold-still"], W["sq-my-disguise"], W["crew-no-goat"], W["crew-both-off"]].includes(s) && S() && S().place === "hold") {
            ss.drawFrame();
            (out.ripLines = out.ripLines || {})[s] = { costume: !!n.costumeOn, drawn: (d().drew || {}).costume, red: redNow() };
          }
          n.cur.k === "panel" && n.cur.id === "tally" && out.tallyCostume == null && (out.tallyCostume = !!n.costumeOn);
          s === W["robot-ars-gross"] && S() && (out.grossBy = (S().bots[S().talker] || {}).id);
          S() && S().mirrorOn && n.room === "duct" && !(out.panel && out.panel.show) && (ss.drawFrame(), (out.panel = d().drew && d().drew.panel));
          ss.drawFrame();
          (n.bt = 1), ss.opTap();
          tick(0.1);
        } else tick(0.1);
        if (!stopStep && n.ctrl && !n.cur && n.q.length === 0) return true;
      }
      return false;
    };
    // the walker stands on the step's first spot; a button is pressed
    const play = (label) => {
      tick();
      const sp = ss.spotsNow().filter((s) => s && (s.r > 0 || s.box) && !s.extra)[0];
      if (!sp) return (out.acts.push(label + ": no spot"), false);
      const who = sp.who === "mo" ? n.mo : n.sq;
      who.x = sp.x;
      who.y = sp.y;
      ss.drawFrame();
      tick();
      if (!sp.verb) return (out.acts.push("WALK · " + sp.id), true);
      const a = ss.offerNow();
      if (!a || !a.f) return (out.acts.push(label + ": no button"), false);
      out.acts.push(a.verb + " · " + a.cap);
      a.f();
      tick();
      return true;
    };
    // ---- 53 ----
    // (fix 61: asleep under the blanket Mops tucked round him; he sits up and it slides off)
    out.wake = [];
    for (let i = 0; i < 40 && !(n.ctrl && S().step === "box"); i++) (ss.drawFrame(), out.wake.push(d().drew ? d().drew.blanket : null), tick(0.1));
    ss.drawFrame();
    ss.drawFrame();
    out.note0 = { step: S().step, room: n.room, chip: n.ch1Chip, mark: !!d().drew.mark, walls: d().drew.walls };
    // (Brian 2026-12-05: the note is already in the Guardian Box when he opens it: no note on the pillow)
    out.pillowNote = d().drew.next === "pk-note";
    play("box");
    ss.drawFrame();
    out.cu.box = d().drew.box;
    out.noteStep = { step: S().step, chip: n.ch1Chip };
    play("note");
    ss.drawFrame();
    out.cu.note = d().drew.note;
    nextAll("packnote");
    ss.drawFrame();
    out.cu.pack = d().drew.box;
    play("packnote");
    out.stepsSeen = [];
    for (let i = 0; i < 400; i++) {
      out.stepsSeen[out.stepsSeen.length - 1] !== S().step && out.stepsSeen.push(S().step);
      ss.drawFrame();
      if (nextAll("poster", 1)) break;
    }
    out.stepsSeen[out.stepsSeen.length - 1] !== S().step && out.stepsSeen.push(S().step);
    out.mopDriving = d().driving;
    out.hairCu = S().cu;
    ss.drawFrame();
    out.poster0 = { step: S().step, driving: d().driving, chip: n.ch1Chip, mark: d().drew.next, poster: d().drew.poster };
    play("poster");
    nextAll("pack");
    ss.drawFrame();
    out.posterGone = d().drew.poster === false && S().posterEaten;
    play("pack");
    play("bucket");
    ss.drawFrame();
    out.bagOnFloor = !!S() && S().step === "snacks";
    play("snacks");
    out.snacksPacked = S().packed.snacks;
    ss.drawFrame();
    out.wallsLeft = d().drew.walls;
    nextAll("label");
    play("label");
    // (fix 69: the label is pressed on, shown; then GET IN · crate, the climb-in shown)
    out.label = { step: S().step, packed: S().packed.label };
    for (let i = 0; i < 4; i++) tick(0.1);
    ss.drawFrame();
    out.label.drawn = d().drew.labeling === true;
    nextAll("getin", 200);
    out.label.after = S().packed.label;
    play("getin");
    out.climb = { saidIn: false, drawn: [] };
    for (let i = 0; i < 300 && S().step !== "push"; i++) {
      ss.drawFrame();
      const c = d().drew && d().drew.climbIn;
      c != null && out.climb.drawn.push(c);
      say() === W["mops-in"] && (out.climb.inBy = n.cur.b && n.cur.b.who);
      const s0 = say();
      s0 && out.said[out.said.length - 1] !== s0 && out.said.push(s0);
      n.cur && ((n.bt = 1), ss.opTap());
      tick(0.1);
    }
    nextAll("push");
    out.pile = S().pile;
    ss.drawFrame();
    out.pileDrawn = d().drew.pile;
    out.push0 = { room: n.room, driving: d().driving, sqPose: n.sqPose, crate: S().crate };
    // the push: walk to each doorway (the robot stands in it), through the hall and the hallway, to the mail room
    // (fix 70: the crate's drawing inputs in each room, and Mops's gap behind it)
    const looks = [];
    for (let k = 0; k < 6 && S().step === "push"; k++) {
      const room = n.room;
      ss.drawFrame();
      const dl = d().drew && d().drew.crateLook;
      dl && looks.push({ ...dl, perPerson: +(dl.k / (room === "closet" ? 3 : B.sqScale(room))).toFixed(3), gap: B.crateGap() });
      if (room === "hall") {
        // past the first guest first (a guest waves at Mops)
        n.mo.x = 560;
        n.mo.y = 470;
        tick();
        tick();
      }
      if (room === "passage") {
        n.mo.x = 560;
        n.mo.y = 420;
        tick();
        tick();
      }
      play("push " + room);
      for (let j = 0; j < 6; j++) tick();
    }
    out.pushLog = n.log.filter((e) => e.k === "live").map((e) => e.text);
    out.looks = looks;
    // ---- 54 ----
    for (let i = 0; i < 30 && S().step !== "watch"; i++) (n.cur && ((n.bt = 1), ss.opTap()), tick(0.1));
    ss.drawFrame();
    out.watch0 = { cu: S().cu, eyes: !!d().drew, bots: S().bots.map((b) => b.id), pass: (S().passengers || []).length };
    nextAll("knock", 1200);
    out.slatSaid = out.said.slice();
    out.crateOne = S().things && S().things.crate.where;
    out.newBots = S().bots.filter((b) => b.kind === "new").length;
    // ---- 55 ----
    // (fix 71: the bucket off his crate, to the floor vent, SPILL · bucket, the robot rolls out; then KNOCK · crate)
    const sp0 = () => (ss.spotsNow().filter((q) => q && (q.r > 0 || q.box) && !q.extra)[0] || {}).id;
    out.order = [sp0()];
    out.spill0 = { driving: d().driving, step: S().step, chip: n.ch1Chip, bucketOff: S().bucketOff };
    play("bucket");
    tick();
    out.order.push(sp0());
    out.spill1 = { chip: n.ch1Chip, bucketOff: S().bucketOff };
    play("spill");
    nextAll("knock", 800);
    out.order.push(sp0());
    {
      const b = S().bots.find((q) => q.id === "new0");
      out.knock0 = { driving: d().driving, step: S().step, chip: n.ch1Chip, botX: Math.round(b.x), phase: b.phase, said: out.said.slice() };
    }
    play("knock");
    nextAll("climb", 800);
    for (let i = 0; i < 120; i++) tick(0.1);
    const nb = S().bots.find((b) => b.id === "new0");
    out.cleaning = { phase: nb.phase, x: Math.round(nb.x), y: Math.round(nb.y), spill: !!S().spill };
    play("climb");
    tick();
    out.ballOffered = ss.spotsNow().some((s) => s && s.verb === "ROLL");
    {
      // (2026-11-28, the kid-play robot's stop at "hide in the mailbox": a tap on the mailbox walks him there)
      const mb = B.place.PK_BAY.mailboxAt;
      out.walkMail = { from: [Math.round(n.sq.x), Math.round(n.sq.y)], mops: [Math.round(n.mo.x), Math.round(n.mo.y)] };
      ss.tapAt(mb.x, mb.y, true);
      for (let i = 0; i < 200; i++) tick();
      out.walkMail.to = [Math.round(n.sq.x), Math.round(n.sq.y)];
      out.walkMail.reached = Math.hypot(n.sq.x - mb.x, n.sq.y - mb.y) <= B.place.PK_BAY.mailboxR;
    }
    play("sneak");
    nextAll("tovent", 1600);
    out.heldSteps = d().steps.slice(-6);
    out.hidAt = { x: Math.round(n.sq.x), y: Math.round(n.sq.y) };
    out.his = S().things.his.where;
    // (round 9, fix 74) Mops has led the robots to the bay's far left; they face him, their backs to the vent
    out.lead = { step: S().step, chip: n.ch1Chip, mops: Math.round(n.mo.x), bots: S().bots.map((b) => ({ id: b.id, x: Math.round(b.x), a: b.a })), robotsSolid: ss.solids().filter((b) => /^robot /.test(b.id || "")).length };
    play("tovent");
    for (let j = 0; j < 6; j++) tick();
    out.ventRoom = { room: n.room, place: S().place, step: S().step };
    // ---- 56 to 61: played the same way, to the tally card ----
    const seen = {};
    let waited = 0;
    for (let i = 0; i < 3000; i++) {
      if (n.cur && n.cur.k === "panel" && n.cur.id === "tally") {
        out.tally = true;
        out.tallyCostume == null && (out.tallyCostume = !!n.costumeOn);
        break;
      }
      const sl = S();
      sl && (sl.beardOff && (out.slipSeen = true), sl.cu === "slip" && (out.slipCu = sl.cu));
      if (n.cur || !n.ctrl || n.q.length) {
        nextAll("", 60);
        continue;
      }
      const st = S();
      if (!st || !B.active()) break;
      ss.drawFrame();
      const dr = d().drew || {};
      st.snipped && n.room === "duct" && (out.snipVent = out.snipVent || dr.mopsBeardLen === 0.5);
      seen[st.step] = seen[st.step] || { room: n.room, cu: st.cu, chip: n.ch1Chip, mark: !!dr.mark, mirror: dr.mirror, dress: dr.dress && dr.dress.meter, tape: dr.tape && dr.tape.next, crew: dr.crew, place: st.place, loose: dr.loose, at: { x: Math.round(n.sq.x), y: Math.round(n.sq.y) } };
      // the dress-up (the party closet's full-screen drag and drop, Brian 2026-12-08): each piece dragged onto its own spot
      const dt = st.step === "dress" && B.dressTargets();
      if (dt) {
        const cv = document.querySelector('canvas[aria-label="dress-up"]'),
          ev = (type, p) => cv.dispatchEvent(new PointerEvent(type, { clientX: p.x, clientY: p.y, pointerId: 7, bubbles: true })),
          pc = dt.pieces[0];
        if (pc) (ev("pointerdown", pc), ev("pointermove", dt.spots[pc.spot]), ev("pointerup", dt.spots[pc.spot]), out.acts.push("DRESS " + pc.id + " · " + pc.spot));
        for (let j = 0; j < 4; j++) tick();
        continue;
      }
      // (nothing to press yet, e.g. the week's box still coming down the ramp: wait a moment)
      if (!ss.spotsNow().some((q) => q && (q.r > 0 || q.box) && !q.extra)) {
        for (let j = 0; j < 4; j++) tick(0.1);
        if ((waited = (waited || 0) + 1) > 60) break;
        continue;
      }
      waited = 0;
      if (!play(st.step + " " + n.room)) out.acts.pop();
      for (let j = 0; j < 4; j++) tick();
    }
    out.seen = seen;
    out.costume = n.costumeOn;
    out.costumeAfter = !!n.costumeOn;
    out.end = { step: S() && S().step, scene: n.scene, room: n.room, ch1Step: n.ch1Step, active: B.active(), cur: n.cur && (n.cur.id || n.cur.k) };
    out.allSaid = out.said;
    out.steps = d().steps;
    return out;
  },
  { L: PICKUP_LINES },
);
const W = Object.fromEntries(PICKUP_LINES.map((l) => [l.id, l.text]));
const B_HOME = (await import(M("pickup-place.js"))).PK_HOME;
const out_ok = (r) => r.spill0.driving === "mops" && r.spill0.step === "spill" && r.spill0.chip === W["chip-spill"] && !r.spill0.bucketOff && r.spill1.bucketOff && r.order.join() === "pk-bucket,pk-spill,pk-knock" && r.acts.indexOf("WALK · pk-bucket") < r.acts.indexOf("SPILL · bucket") && r.acts.indexOf("SPILL · bucket") < r.acts.indexOf("KNOCK · crate");
g.check("53 (fix 61): he wakes under the blanket (all of it over him), it slides off as he sits up; the two small framed drawings that came from nowhere are gone", run.wake.filter((c) => c != null)[0] === 1 && run.wake.some((c) => c > 0 && c < 1) && !readFileSync(M("pickup-art.js"), "utf8").includes("drawKidDrawing"), run.wake);
g.check("combine fix 6 (Brian 2026-11-28, \"B remove\"): no shed fur on the crate (a source check: its drawing, its places and its draw call are gone); the snack bag shows what is in it", !B_HOME.tufts && !/drawPkTuft/.test(readFileSync(M("pickup-art.js"), "utf8") + readFileSync(M("pickup.js"), "utf8")) && /what is in it, poking out of the top/.test(readFileSync(M("pickup-art.js"), "utf8")));
g.check("(g) the chip follows the step with the big button: BLEAT · robot with \"Squatch: bleat at the robot\", PRESS · beard with \"Squatch: press the beard back on\", BITE · cake with \"Squatch: bite the cake\" (pending words)", ["BLEAT · robot", "PRESS · beard", "BITE · cake"].every((a) => run.acts.includes(a)) && run.seen.botbleat && run.seen.botbleat.chip === W["chip-bleat-robot"] && run.seen.peel && run.seen.peel.chip === W["chip-press-beard"] && run.seen.bite && run.seen.bite.chip === W["chip-bite"], { botbleat: run.seen.botbleat && run.seen.botbleat.chip, peel: run.seen.peel && run.seen.peel.chip, bite: run.seen.bite && run.seen.bite.chip });
g.check("53 (Brian 2026-12-05): home in the morning, the Guardian Box's outline and OPEN · box (no note on his pillow); opened, the note is already inside, on top of the old ones, a pink corner still showing; then READ · note", run.note0.room === "closet" && run.note0.chip === W["chip-box"] && run.note0.mark && !run.pillowNote && run.acts[0] === "OPEN · box" && run.cu.box && run.cu.box.noteInside && run.cu.box.pinkShows && run.noteStep.step === "note" && run.noteStep.chip === W["chip-note"] && run.acts[1] === "READ · note", { n: run.note0, b: run.cu.box, s: run.noteStep, a: run.acts.slice(0, 3) });
g.check("53 (fix 64): the note close-up shows the Guardian note, signed, with nothing over its words (no hoof and pencil left over the signature)", run.cu.note && run.cu.note.signed && !("hoof" in run.cu.note), run.cu.note);
g.check("53: \"They know!\" and \"They're not mad.\"", run.said.includes(W["sq-know"]) && run.said.includes(W["sq-not-mad"]));
g.check("53: after reading, the box shows the pink corner again, then PACK · note covers it", run.cu.pack && run.cu.pack.pinkShows && run.acts.includes("PACK · note"), run.cu.pack);
g.check("53: \"Safe.\", then the player is Mops (fix 73: no \"The scanner stops fur.\" / \"It lets hair through.\")", run.said.includes(W["sq-safe"]) && !run.said.includes(W["mops-scanner"]) && !run.said.includes(W["mops-hair-ok"]) && run.mopDriving === "mops");
g.check("combine fix 6 (Brian 2026-11-28, \"A\"): after the note goes in the box, the switch to Mops goes straight to the poster step: no wipe step, no MOP · crate, its lines marked removed", !run.stepsSeen.includes("mop") && run.stepsSeen[run.stepsSeen.length - 1] === "poster" && !run.acts.some((a) => /pk-tuft|MOP · crate/.test(a)) && !/PICKUP_STEPS = Object\.freeze\(\[[^\]]*"mop"/.test(readFileSync(M("pickup.js"), "utf8")) && ["switch-mop", "chip-mop", "button-mop"].every((id) => PICKUP_LINES.find((l) => l.id === id).status === "removed") && run.hairCu === "", { steps: run.stepsSeen, cu: run.hairCu });
g.check("53 (r6 2:21): as Mops, EAT · poster on the outlined STAY IN HERE poster; his line, Squatch's, \"Tastes like a rule.\"; a pale square where it hung", run.poster0.step === "poster" && run.poster0.driving === "mops" && run.poster0.chip === W["chip-poster"] && run.poster0.mark === "pk-poster" && run.poster0.poster === true && run.acts.includes("EAT · poster") && [W["mops-dont-need"], W["sq-you-ate"], W["mops-delicious"]].every((w) => run.said.includes(w)) && run.posterGone, run.poster0);
g.check("53 (fix 73): no hair over the crate: Mops does not lay his beard hair over him, no \"So today you're a pile of hair.\"", !run.pile && !run.pileDrawn && !run.said.includes(W["mops-pile"]) && run.said.includes(W["mops-in"]), { pile: run.pile, drawn: run.pileDrawn });
{
  // (Brian 2026-11-30: the pickup-day goodbye saying, goodbyes.js: after "In you go." and the climb in, before "Not a sound.", one bubble at a time)
  const { goodbyeBubbles } = await import(join(root, "src", "modules", "goodbyes.js"));
  const pair = goodbyeBubbles("pickup").map(([, t]) => t),
    at = pair.map((t) => run.said.indexOf(t));
  g.check("53 (goodbye sayings): the pickup day's pair, \"Out of sight...\" then \"...till you're home tonight.\", comes in that order between \"In you go.\" and \"Not a sound.\"", pair.length === 2 && pair[0] === "Out of sight..." && pair[1] === "...till you're home tonight." && at[0] > run.said.indexOf(W["mops-in"]) && at[1] === at[0] + 1 && run.said.indexOf(W["mops-sound"]) === at[1] + 1, { pair, said: run.said });
}
g.check("53 (fix 69): PACK · box, PACK · bucket, PACK · snacks, PUT ON · label, GET IN · crate; the things on the walls stay up (no TAKE)", ["PACK · box", "PACK · bucket", "PACK · snacks", "PUT ON · label", "GET IN · crate"].every((a) => run.acts.includes(a)) && !run.acts.some((a) => a.startsWith("TAKE")) && run.wallsLeft.join() === "chart,brochure" && !run.said.includes(W["sq-empty"]), run.acts);
g.check("53 (fix 69): the label is shown being pressed on (it is on only after), then the climb-in is shown over a second before he is gone; \"In you go.\" over Mops; the PA, \"Not a sound.\"", run.label.step === "labeling" && !run.label.packed && run.label.drawn && run.label.after && run.climb.drawn.length >= 6 && run.climb.drawn[run.climb.drawn.length - 1] >= 0.9 && run.climb.inBy === "mops" && [W["pa-ship"], W["mops-in"], W["mops-sound"]].every((w) => run.said.includes(w)), { label: run.label, climb: run.climb });
g.check("53: the push: the player is Mops, Squatch hidden in the crate", run.push0.driving === "mops" && run.push0.sqPose === "hidden" && run.push0.crate === "push", run.push0);
g.check("53 (fix 70): one crate drawing on the whole push: the same look (his crate bed's) and the same size next to the people in every room (the gap behind it is NOT changed yet)", run.looks.length >= 2 && run.looks.every((q) => q.bed && q.label && q.bucket && q.perPerson === run.looks[0].perPerson), run.looks);
g.check("53: a guest waves at Mops in the hall; the hallway robot reads the label", run.pushLog.includes(W["guest-hi"]) && run.pushLog.includes(W["robot-label"]), run.pushLog);
g.check("54 (r6 3:34): no slat view: the room, his eyes in his crate; one upgraded robot, two passengers boarding", run.watch0.cu === "" && run.watch0.bots.filter((b) => b === "new0").length === 1 && run.watch0.pass === 2 && run.newBots === 1, run.watch0);
g.check("54 (#117): the upgrade lines and Mops's \"...I told them to check the corners.\"; the first crate opened, scanned, up the ramp; no hat, no mail bag", [W["scan-no-fur"], W["bot-upgrade"], W["bot-corners"], W["bot-every-crate"], W["mops-told"], W["sq-look-inside"]].every((w) => run.slatSaid.includes(w)) && run.crateOne === "ship" && !run.slatSaid.some((w) => /HAT|hat\.|NEW RULE/.test(w)), { crateOne: run.crateOne });
g.check("55 (fix 71): as Mops the bucket comes off his crate first (outlined, a walk), then the floor vent's SPILL · bucket, then the crate's KNOCK · crate", out_ok(run), { order: run.order, spill0: run.spill0, spill1: run.spill1 });
g.check("55 (fix 71): KNOCK · crate only once the robot is out of the mail room cleaning, and \"Squatch! Get out.\" / \"They're opening the crates.\" after the spill line", run.knock0.step === "knock" && run.knock0.chip === W["chip-knock"] && run.knock0.phase === "clean" && run.knock0.botX < 400 && run.knock0.said.includes(W["bot-spill"]) && !run.knock0.said.includes(W["mops-get-out"]) && run.said.includes(W["mops-get-out"]) && run.said.includes(W["mops-opening"]), run.knock0);
g.check("55 (#118): SPILL · bucket by the floor vent: \"SPILL. CLEANING EVERY CORNER.\"; the robot cleans round the puddle, out of the mail room", run.acts.includes("SPILL · bucket") && run.said.includes(W["bot-spill"]) && run.cleaning.phase === "clean" && run.cleaning.x < 400 && run.cleaning.spill, run.cleaning);
g.check("55: CLIMB OUT · crate; no ROLL · ball where he climbs out (no robot's cone near him there: Brian 2026-11-28 \"A\", fixer 2 (j), tests/ball-button.mjs); HIDE · mailbox, his eyes in its slot (he stays in the mail room)", run.acts.includes("CLIMB OUT · crate") && !run.ballOffered && run.acts.includes("HIDE · mailbox") && run.hidAt.x > 700, run.hidAt);
g.check("55 (D; fix 73): the held moment: the stamp read as written, \"ONE BOX. ONE BUCKET.\", then \"NO FUR. PROCEED.\" (no \"HAIR. PROCEED.\"), up the ramp", [W["bot-ars-loading"], W["bot-one-box"], W["scan-no-fur"]].every((w) => run.said.includes(w)) && run.said.lastIndexOf(W["scan-no-fur"]) > run.said.indexOf(W["bot-one-box"]) && !run.said.includes("HAIR. PROCEED.") && W["bot-ars-loading"] === FAMILY.FADED + ". LOADING." && run.his === "ship", { his: run.his });
g.check("55 (fix 72): after the stamp's \"LOADING.\", another robot says the stamp \"SOUNDS GROSS.\", its bubble over that robot", run.said.indexOf(W["robot-ars-gross"]) === run.said.indexOf(W["bot-ars-loading"]) + 1 && W["robot-ars-gross"] === FAMILY.FADED + " SOUNDS GROSS." && run.grossBy && run.grossBy !== "new0", { by: run.grossBy });
g.check("55 (fix 73): the idea in three lines, \"They open every crate now.\" / \"But goats walk right through.\" / \"So make me a goat.\"; none of the hair lines", [W["sq-open-every"], W["mops-goats-through"], W["sq-make-goat"]].every((w) => run.said.includes(w)) && run.said.indexOf(W["sq-open-every"]) + 2 === run.said.indexOf(W["sq-make-goat"]) && ![W["sq-hair-through"], W["sq-they-looked"], W["mops-need-goat"]].some((w) => run.said.includes(w)), run.end);
g.check("56 (fix 79): no SNIP button in the playthrough; \"Take it. You need it more.\" is said", !run.acts.includes("SNIP · beard") && run.said.includes(W["mops-take-beard"]));
g.check("56 (Brian 2026-12-08): the dress-up is the party closet's drag and drop, no PUT ON buttons: the beard, the boomerangs and the jacket dragged on; PRACTICE · bleat three times", ["DRESS beard · chin", "DRESS horns · head", "DRESS jacket · body", "PRACTICE · bleat"].every((a) => run.acts.includes(a)) && !run.acts.some((a) => /^PUT ON · (beard|boomerangs|jacket)/.test(a)) && run.acts.filter((a) => a === "PRACTICE · bleat").length === 3 && run.seen.dress && run.seen.dress.chip === "", run.acts);
g.check("56: \"More bleat. Less roar.\" answers his roar; the shiny panel: \"Two goats.\"", [W["sq-bleat-1"], W["sq-bleat-2"], W["mops-less-roar"], W["sq-cant-bleat"], W["mops-goat-today"], W["mops-close-enough"], W["mops-two-goats"], W["mops-not-one"]].every((w) => run.said.includes(w)));
g.check("74 (round 9): after the mailbox Mops leads the robots to the bay's far left; they face him (backs to the big vent); then \"Squatch: sneak into the big vent\", the robots solid", run.lead.step === "tovent" && run.lead.chip === W["chip-to-vent"] && run.lead.mops < 400 && run.lead.bots.every((b) => b.x < 520 && Math.abs(b.a - Math.PI) < 0.01) && run.lead.robotsSolid === run.lead.bots.length, run.lead);
g.check("76 (round 9): through the big vent into the vent room; the three lines and the snip there; PICK UP · boomerangs at the toy box, PICK UP · jacket at Mops's things, the dress-up; \"Two goats.\" in the shiny panel (the two of them in it); out by the big vent to the bay as two goats; no beat 57 (no last walk, no guests, no plate)", run.ventRoom.room === "duct" && run.ventRoom.place === "vent" && run.acts.indexOf("PICK UP · boomerangs") >= 0 && run.acts.indexOf("PICK UP · jacket") > run.acts.indexOf("PICK UP · boomerangs") && run.acts.indexOf("DRESS beard · chin") > run.acts.indexOf("PICK UP · jacket") && run.panel && run.panel.show && run.seen.ventout && run.seen.ventout.room === "duct" && run.seen.pickbox && run.seen.pickbox.room === "hangar" && ((run.ripLines || {})[W["crew-hold-still"]] || {}).costume === true && !run.seen.lastwalk && !run.acts.includes("LOOK · plate") && ![W["guest-hi-57"], W["guest-other-mops"], W["sq-came"], W["mops-good-wall"]].some((w) => run.said.includes(w)), { vent: run.ventRoom, panel: run.panel, out: run.seen.ventout, acts: run.acts });
g.check("58 (outside play check): once the scan says PROCEED., the goal line moves to the ramp with the button (\"Squatch: climb the ramp\")", run.seen.ramp && run.seen.ramp.chip === W["chip-ramp"], run.seen.ramp);
g.check("58: PICK UP · box, the robot's \"TWO GOATS?\", BLEAT · robot, PRESS · beard, CLIMB · ramp", ["PICK UP · box", "BLEAT · robot", "PRESS · beard", "CLIMB · ramp"].every((a) => run.acts.includes(a)) && run.said.includes(W["bot-two-goats"]), run.acts);
g.check("58 (fixes 81, 82): Mops walks into the arch (no GO · ship): \"GOAT. PROCEED.\", the robot's \"WE WILL NOTE...\", his \"My beard is not company equipment.\"; none of the removed lines; then the scanner in three bubbles", run.acts.includes("WALK · pk-go-ship") && !run.acts.includes("GO · ship") && [W["scan-goat"], W["bot-company-equipment"], W["mops-beard-not-equipment"], W["scan-hair-58"], W["scan-probably"], W["scan-proceed"], W["sq-weent"]].every((w) => run.said.includes(w)) && run.said.indexOf(W["scan-goat"]) < run.said.indexOf(W["bot-company-equipment"]) && !["HAND OVER YOUR TOOL.", "It's attached.", "A BEARD IS NOT A MOP."].some((w) => run.said.includes(w)), run.acts);
{
  const A = { x0: 345, y0: 302, x1: 587, y1: 416 }, p = run.seen.peel || {};
  g.check("58 (fixes 81, 83): Squatch walks into the arch (no BOARD · scanner button); the beard moment only with him inside it, in the room: no close-up, the loose corner and its \"!\", PRESS · beard", run.acts.includes("WALK · pk-board") && !run.acts.includes("BOARD · scanner") && p.cu === "" && p.loose === true && p.at.x > A.x0 && p.at.x < A.x1 && p.at.y > A.y0 && p.at.y < A.y1 + 10 && run.acts.includes("PRESS · beard"), p);
}
g.check("59: Isfred's five lines, word for word, then \"Later that evening...\"", ["isfred-photo", "bot-not-here", "isfred-not-here", "bot-replaced-shipment", "isfred-tapes", "card-later"].every((id) => run.said.includes(W[id])));
g.check("60 (#123, #130): one tape: PLAY · tape, \"My best worker.\", ZOOM · in; \"That is not a goat.\" / \"A Wookiee!\"; no NEXT, no star", ["PLAY · tape", "ZOOM · in"].every((a) => run.acts.includes(a)) && !run.acts.includes("NEXT · tape") && [W["isfred-best"], W["isfred-not-goat"], W["isfred-wookiee"], W["isfred-ship"]].every((w) => run.said.includes(w)) && !run.allSaid.some((w) => /Star Ganitor|STARS DO NOT/.test(w)), run.acts);
g.check("60 (round 9, fix 53): the tape shows the Mop-Off first: \"They went over it once. Mops got every spot.\", \"That's the difference of someone who cares.\", then \"My best worker.\"", ((i) => i[0] >= 0 && i[0] < i[1] && i[1] < i[2])(["isfred-tape-once", "isfred-tape-cares", "isfred-best"].map((id) => run.said.indexOf(W[id]))), run.said.filter((w) => /once|cares|best/.test(w)));
g.check("58 (r6 7:46): the beard slips off in the room, no close-up", run.slipSeen === true && !run.slipCu, { slip: run.slipSeen, cu: run.slipCu });
g.check("61: OPEN · box, BITE · cake, \"No fizz.\", the call, HIDE · crate, \"That is no goat. Found him.\", \"He's with me.\"", ["OPEN · box", "BITE · cake", "HIDE · crate"].every((a) => run.acts.includes(a)) && [W["sq-no-fizz"], W["ship-call"], W["ship-wookiee"], W["sq-sasquatch"], W["crew-no-goat"], W["mops-with-me"], W["crew-both-off"]].every((w) => run.said.includes(w)), run.acts);
g.check("61 (r6 9:15, F): the crew member walks down the stairs (\"Out of the way, goat.\"); the player is Mops: BLEAT · crew, \"Nice try.\", then the lid", run.acts.includes("BLEAT · crew") && run.seen.crewbleat && run.seen.crewbleat.chip === W["chip-crew"] && [W["crew-out-of-way"], W["crew-nice-try"], W["crew-no-goat"]].every((w) => run.said.includes(w)) && run.said.indexOf(W["crew-nice-try"]) < run.said.indexOf(W["crew-no-goat"]), run.seen.crewbleat);
{
  // The rip (Brian 2026-12-11, "go ahead"): where the plain "Found him." was, in this order and by these speakers (the lines
  // file): "Nice try." / "Hold still, goat." (crew) / "My disguise!" (Squatch) / "That is no goat. Found him." (crew), then
  // "You can stay, goat." and "He's with me." as before. The plain "Found him." is never said.
  const at = ["crew-nice-try", "crew-hold-still", "sq-my-disguise", "crew-no-goat", "crew-stay", "mops-with-me", "crew-both-off"].map((id) => run.said.indexOf(W[id]));
  const by = Object.fromEntries(PICKUP_LINES.filter((l) => ["crew-hold-still", "sq-my-disguise", "crew-no-goat"].includes(l.id)).map((l) => [l.id, l.who]));
  g.check("61 (the rip, Brian 2026-12-11): \"Nice try.\", \"Hold still, goat.\", \"My disguise!\", \"That is no goat. Found him.\", then \"You can stay, goat.\" and \"He's with me.\", each its own line, in order; no plain \"Found him.\"", at.every((i, k) => i >= 0 && (k === 0 || i === at[k - 1] + 1)) && !run.said.includes("Found him.") && by["crew-hold-still"] === "ups" && by["sq-my-disguise"] === "sq" && by["crew-no-goat"] === "ups", { at, by });
  const rs = run.ripSeen || [], rl0 = run.ripLines || {};
  g.check("61 (the rip): after \"Hold still, goat.\" the hold draws the jacket, boomerangs and beard in the air (the game's own pieces, pickup-rip.js), flying off over several frames", rs.length >= 3 && rs.some((r) => r.k > 0.2 && r.k < 0.9) && rs.some((r) => r.k < 0.6 && r.red > ((rl0[W["sq-my-disguise"]] || {}).red || 0) + 15) && rs.every((r) => r.said === W["crew-hold-still"]) && /drawSquatchJacket/.test(readFileSync(M("pickup-rip.js"), "utf8")) && /drawBoomerang/.test(readFileSync(M("pickup-rip.js"), "utf8")) && /drawGoatBeard/.test(readFileSync(M("pickup-rip.js"), "utf8")), rs);
  // (Brian 2026-12-11) the crew walks to Squatch's side first, stays within about 90 px of him through the rip, and no piece flies toward him
  const { RIP_PIECES, drawRipPieces } = await import(M("pickup-rip.js"));
  const near = rs.length > 0 && rs.every((r) => r.crew && Math.hypot(r.crew.x - r.sq.x, r.crew.y - r.sq.y) <= 90 && r.crew.x < r.sq.x);
  g.check("61 (the rip): the crew stands beside Squatch (within 90 px, on his left) during the rip, and every piece flies up and away from him (to the right), none toward him", near && RIP_PIECES.every((p) => p.to.x > 0 && p.to.y < 0) && RIP_PIECES[0].id === "beard", { near, last: rs[rs.length - 1] });
  const rl = run.ripLines || {};
  const line = (id) => rl[W[id]] || {};
  g.check("61 (the rip): dressed at \"Hold still, goat.\"; from the rip on the costume is off and the hold draws him plain (\"My disguise!\", \"Found him.\", \"Then you're both off.\"), and it stays off through the tally card", line("crew-hold-still").costume === true && line("crew-hold-still").drawn === true && rs.length > 0 && rs.every((r) => r.costume === false && r.drawn === false) && ["sq-my-disguise", "crew-no-goat", "crew-both-off"].every((id) => line(id).costume === false && line(id).drawn === false) && run.tallyCostume === false && run.costumeAfter === false, { rl, tally: run.tallyCostume, after: run.costumeAfter });
}
g.check("Chapter 2 plants (pending): PACK · snacks after the bucket; the snipped beard drawn at half length in the vent room", run.bagOnFloor && run.snacksPacked && run.snipVent === true, { bag: run.bagOnFloor, packed: run.snacksPacked, snip: run.snipVent });
g.check("the end of Chapter 1: the tally card", run.tally === true, run.end);
// every bubble and card shown is a pickup line (or a piece of one), the Guardian note's or the frame's words
// (escape-lines.js), a switch card, or the chapter's own end; nothing else is said
{
  const { ESCAPE_LINES } = await import(M("escape-lines.js"));
  const { GOODBYES } = await import(M("goodbyes.js"));
  const known = [...PICKUP_LINES.filter((l) => l.status !== "removed"), ...ESCAPE_LINES].map((l) => l.text).concat(GOODBYES.flatMap((x) => [x.mops, x.sq])); // (the goodbye sayings, goodbyes.js)
  const stray = run.allSaid.filter((s) => !known.some((t) => t === s || t.includes(s)) && !/^You are (MOPS|SQUATCH) now/.test(s) && !/^LOCKUP|Chapter|Never caught/.test(s));
  g.check("every line shown comes from the lines files (no words made up in the code)", stray.length === 0, stray);
}
// ---------- ↺, the chapter reset, the robots' capture rule, the costume's rule (a fresh page: still Chapter 1) ----------
const page2 = (await g.open("?beat=pickup", { width: 375, height: 812, isMobile: true, hasTouch: true })).page;
await page2.evaluate(() => window.__ss.lockedReady);
const more = await page2.evaluate(() => {
  const ss = window.__ss,
    n = ss.op,
    B = window.SSQ.beat("ch1-pickup"),
    S = () => n.ch1Pickup; // (the live state: a change here is a change in the game)
  const tick = (s = 0.05) => ss.tick(s);
  const out = { restart: {}, cut: {} };
  // each of these steps he controls: jumped to, changed, then ↺ brings back its start
  for (const step of ["label", "sneak", "tovent", "horns", "dress", "ventout", "tape"]) {
    ((n.q = []), (n.cur = null), (n.ch1Escape = null), B.jump(step));
    for (let i = 0; i < 300 && !(n.ctrl && !n.cur && S().step === step); i++) ((n.cur && ((n.bt = 1), ss.opTap())), tick(0.1));
    for (let i = 0; i < 4; i++) tick(); // (the step's start is saved on its first frame with control)
    const at = { x: Math.round(n.sq.x), y: Math.round(n.sq.y) };
    step === "label" && (S().packed.label = true);
    step === "dress" && (S().dress.chin = ["beard"]);
    step === "tape" && (S().tape.next = "zoom");
    n.sq.x += 40;
    ss.sectionReset();
    for (let i = 0; i < 4; i++) tick();
    out.restart[step] = { step: S().step, ctrl: n.ctrl, back: Math.round(n.sq.x) === at.x && Math.round(n.sq.y) === at.y, label: S().packed.label, dress: S().dress ? ["head", "chin", "body"].reduce((k, s) => k + (S().dress[s] || []).length, 0) : 0, next: S().tape ? S().tape.next : "" };
  }
  // the steps he does not control go back to the last one he did (pickup.js PK_RESTART_TO)
  for (const [step, from] of [["stroke", "snip"], ["emptied", "snacks"], ["watch", "push"], ["held", "sneak"], ["led", "tovent"], ["mirror", "practice"], ["climbing", "ramp"], ["crewdown", "hide"], ["found", "crewbleat"]]) {
    ((n.q = []), (n.cur = null), B.jump(from));
    tick();
    (n.q = []), (n.cur = null);
    S().step = step;
    n.ch1Step = "";
    n.q = [{ k: "wait", t: 0 }];
    ss.sectionReset();
    for (let i = 0; i < 4; i++) tick();
    out.cut[step] = S().step;
  }
  // 55 (2026-11-28, the kid-play robot's stop at "hide in the mailbox"): after the knock Mops steps out of the mail room,
  // and a tap on the mailbox walks Squatch from where he climbs out to it
  ((n.q = []), (n.cur = null), B.jump("knock"));
  for (let i = 0; i < 4; i++) tick();
  n.mo.x = B.place.PK_BAY.knockAt.x;
  n.mo.y = B.place.PK_BAY.knockAt.y;
  tick();
  {
    const a = ss.offerNow();
    a && a.f && a.f();
    for (let i = 0; i < 600 && !(S().step === "climb" && n.ctrl && !n.cur); i++) (n.cur && (ss.drawFrame(), (n.bt = 1), ss.opTap()), tick(0.1));
    const c = ss.offerNow();
    c && c.f && c.f();
    tick();
    const mb = B.place.PK_BAY.mailboxAt;
    out.climbFree = { step: S().step, mops: [Math.round(n.mo.x), Math.round(n.mo.y)], from: [Math.round(n.sq.x), Math.round(n.sq.y)] };
    ss.tapAt(mb.x, mb.y, true);
    for (let i = 0; i < 200; i++) tick();
    out.climbFree.to = [Math.round(n.sq.x), Math.round(n.sq.y)];
    out.climbFree.reached = Math.hypot(n.sq.x - mb.x, n.sq.y - mb.y) <= B.place.PK_BAY.mailboxR;
  }
  // 55: walking out into the bay, into an old robot's cone at the ramp: "?", "!", the FUR alarm, a guard
  ((n.q = []), (n.cur = null), B.jump("sneak"));
  for (let i = 0; i < 4; i++) tick();
  const ob = S().bots.find((b) => b.id === "old0");
  n.sq.x = ob.x + Math.cos(ob.a) * 90;
  n.sq.y = ob.y + Math.sin(ob.a) * 90 + 30;
  let mark = "";
  for (let i = 0; i < 200 && !S().guard; i++) (tick(), (mark = mark || (S().bots.find((b) => b.mark === "?") ? "?" : "")));
  out.alarm = { registered: mark, guard: !!S().guard, alarmOn: B.alarmOn() };
  // 74: on the sneak to the big vent, walking into a robot's cone: "?", the FUR alarm, a guard (the one capture rule)
  ((n.q = []), (n.cur = null), B.jump("tovent"));
  for (let i = 0; i < 4; i++) tick();
  {
    const ob = S().bots.find((b) => b.id === "old1");
    n.sq.x = ob.x + Math.cos(ob.a) * 90;
    n.sq.y = ob.y + Math.sin(ob.a) * 90 + 30;
    let mk = "";
    for (let i = 0; i < 200 && !S().guard; i++) (tick(), (mk = mk || (S().bots.find((b) => b.mark === "?") ? "?" : "")));
    out.ventAlarm = { registered: mk, guard: !!S().guard, solid: ss.solids().some((b) => b.id === "robot old1") };
  }
  // (2026-11-28, outside play check (d)) every robot in the bay watches under one rule: at the knock and the climb he is
  // in his crate (the robot is not looking: fix 71, no cone on his crate); in the open out of costume (sneak, tovent)
  // a cone on him is the FUR alarm (above); in the goat costume a cone on him puts "?" over that robot and the costume
  // holds (no guard, no lockup); out of its cone the "?" goes
  out.botWatch = {};
  {
    const coneOf = (b) => ({ ox: b.x, oy: b.y - 20, a: b.a != null ? b.a : b.f > 0 ? 0 : Math.PI, half: B.place.PK_SIGHT.half, len: B.place.PK_SIGHT.len });
    const onHim = (b) => window.SSQ.beat("ch1-pickup").coneOnHim(b);
    for (const step of ["knock", "climb"]) {
      ((n.q = []), (n.cur = null), B.jump(step));
      for (let i = 0; i < 20; i++) tick(0.1);
      out.botWatch[step] = { pose: n.sqPose, onCrate: S().bots.filter((b) => onHim(b)).map((b) => b.id) };
    }
    for (const step of ["pickbox", "toscan", "botbleat", "board", "ramp"]) {
      const r = {};
      for (const id of ["r0", "old0", "old1"]) {
        ((n.q = []), (n.cur = null), B.jump(step));
        for (let i = 0; i < 300 && !(n.ctrl && !n.cur && S().step === step); i++) ((n.cur && ((n.bt = 1), ss.opTap())), tick(0.1));
        const b = S().bots.find((x) => x.id === id),
          c = coneOf(b);
        n.sq.x = c.ox + Math.cos(c.a) * 90;
        n.sq.y = c.oy + Math.sin(c.a) * 90 + 30;
        for (let i = 0; i < 30; i++) tick();
        const seen = { look: !!b.look, on: onHim(b), guard: !!S().guard, step: S().step };
        n.sq.x = c.ox - Math.cos(c.a) * 300;
        n.sq.y = c.oy + 200;
        for (let i = 0; i < 4; i++) tick();
        r[id] = { ...seen, after: !!b.look };
      }
      out.botWatch[step] = r;
    }
  }
  // 76: in the vent room a tap on the TOYS box walks him there from where the hug left him (the kid-play robot's stop:
  // the older program never moved Squatch in the vent, 60-frame-draw.js, since only Mops had been in it)
  ((n.q = []), (n.cur = null), B.jump("horns"));
  for (let i = 0; i < 4; i++) tick();
  {
    const V = B.place.PK_VENT;
    n.sq.x = V.hugSq.x;
    n.sq.y = V.hugSq.y;
    ss.tapAt(V.toysAt.x, V.toysAt.y, true);
    for (let i = 0; i < 200; i++) tick();
    out.toToys = { at: [Math.round(n.sq.x), Math.round(n.sq.y)], reached: Math.hypot(n.sq.x - V.toysAt.x, n.sq.y - V.toysAt.y) <= V.toysR, solids: ss.solids().map((b) => b.id || "") };
  }
  // 76: out of the big vent into the bay, a tap on the floor by the week's box walks him there (the kid-play robot's
  // stop: Mops came out first, on his left, and stood in his way)
  ((n.q = []), (n.cur = null), B.jump("ventout"));
  for (let i = 0; i < 4; i++) tick();
  {
    const V = B.place.PK_VENT;
    n.sq.x = V.exitAt.x;
    n.sq.y = V.exitAt.y;
    for (let i = 0; i < 6; i++) tick();
    const to = { x: B.place.PK_BAY.box.x + 40, y: B.place.PK_BAY.box.y + 10 };
    out.outBay = { room: n.room, step: S().step, from: [Math.round(n.sq.x), Math.round(n.sq.y)] };
    ss.tapAt(to.x, to.y, true);
    for (let i = 0; i < 400; i++) tick();
    out.outBay.to = [Math.round(n.sq.x), Math.round(n.sq.y)];
    out.outBay.reached = Math.hypot(n.sq.x - to.x, n.sq.y - to.y) <= 60;
  }
  // the toy tape recorder (Brian 2026-11-28, then 2026-12-04 "Move to desk"): a tap-only secret on Mops's desk (tests/tape-desk.mjs
  // has the placement and the no-prompt checks); a tap on it plays baby Squatch singing, Mops's eyes go soft, one heart; a tap
  // again stops it; a restart stops it too
  ((n.q = []), (n.cur = null), B.jump("jacket"));
  for (let i = 0; i < 4; i++) tick();
  {
    const V = B.place.PK_VENT,
      tapIt = () => {
        ss.drawFrame();
        const bx = B.debug().drew.recorder.tapBox;
        ss.tapAt((bx.x0 + bx.x1) / 2, (bx.y0 + bx.y1) / 2, true);
        tick();
        ss.tapAt((bx.x0 + bx.x1) / 2, (bx.y0 + bx.y1) / 2, true); // (a double tap, the crooked photo's rule: Brian 2026-12-07)
        tick();
      };
    n.sq.x = V.toysAt.x;
    n.sq.y = V.toysAt.y;
    tick();
    out.tape = { spot: !!ss.spotsNow().find((q) => q.id === "pk-tape") };
    tapIt();
    ss.drawFrame();
    const d1 = B.debug().drew;
    const asked = window.SSQ.babyAsked();
    Object.assign(out.tape, { on: S().tapeOn, song: asked.length ? asked[asked.length - 1].name : "", now: window.SSQ.babyNow(), soft: !!d1.softEyes, hearts: S().heartsAt >= 0, said: !!n.cur });
    tapIt();
    Object.assign(out.tape, { offAfter: !S().tapeOn, nowAfter: window.SSQ.babyNow() });
    tapIt();
    ((n.q = []), (n.cur = null), B.jump("horns"));
    for (let i = 0; i < 4; i++) tick();
    out.tape.afterRestart = window.SSQ.babyNow();
  }
  // the art audit (2026-11-28, D3 and D3b): Mops's tear at the snip and the tape's soft-eyes glisten sit on his face,
  // inside his face box (his units from his feet, facing right: round his eye, above the snipped beard's chin at y -23)
  {
    const FACE = { x0: 12, x1: 27, y0: -36, y1: -21 },
      onFace = (p) => !!p && !!p.x && ((ux, uy) => ux > FACE.x0 && ux < FACE.x1 && uy > FACE.y0 && uy < FACE.y1)((p.x - p.mx) / (p.f * p.q), (p.y - p.my) / p.q);
    ((n.q = []), (n.cur = null), B.jump("snip"));
    // (Brian 2026-12-08, "maybe only one tear?": the tear shows once he is out in front of the desk, stroking his beard)
    for (let i = 0; i < 200 && S().strokeAt == null; i++) tick();
    for (let i = 0; i < 4; i++) tick();
    ss.drawFrame();
    const sm = B.debug().drew.snipMoment;
    const tear = sm && sm.tear ? { ...sm.tear, mx: sm.mx, my: sm.my, q: sm.q, f: sm.f } : null;
    ((n.q = []), (n.cur = null), B.jump("jacket"));
    for (let i = 0; i < 4; i++) tick();
    n.sq.x = B.place.PK_VENT.toysAt.x;
    n.sq.y = B.place.PK_VENT.toysAt.y;
    tick();
    ss.drawFrame();
    const rb = B.debug().drew.recorder.tapBox;
    ss.tapAt((rb.x0 + rb.x1) / 2, (rb.y0 + rb.y1) / 2, true);
    tick();
    ss.tapAt((rb.x0 + rb.x1) / 2, (rb.y0 + rb.y1) / 2, true);
    tick();
    ss.drawFrame();
    const soft = B.debug().drew.softEyes;
    ss.tapAt((rb.x0 + rb.x1) / 2, (rb.y0 + rb.y1) / 2, true);
    tick();
    ss.tapAt((rb.x0 + rb.x1) / 2, (rb.y0 + rb.y1) / 2, true);
    tick();
    out.face = { tear, tearOn: onFace(tear), soft, softOn: onFace(soft) };
  }
  // 80: the Infinite Nerf in the TOYS box: optional (no outline), PICK UP · blaster opens its close-up (foam balls fired
  // and sucked back), Squatch's line, a tap closes it and the step he was on goes on
  ((n.q = []), (n.cur = null), B.jump("horns"));
  for (let i = 0; i < 4; i++) tick();
  {
    ss.drawFrame();
    const nerf = ss.spotsNow().find((q) => q.id === "pk-nerf");
    out.nerf = { offered: nerf ? nerf.verb + " · " + nerf.cap : "", extra: !!(nerf && nerf.extra), drawn: !!B.debug().drew.nerf, mark: B.debug().drew.next };
    nerf && nerf.f();
    const balls = [];
    let said = "";
    for (let i = 0; i < 40; i++) (tick(0.05), ss.drawFrame(), B.debug().drew.nerfCu && (balls.push(B.debug().drew.nerfCu.balls.length), (out.nerfNozzle = B.debug().drew.nerfCu.nozzle), (out.nerfThings = B.bubbleThings ? B.bubbleThings().length : -1)), n.cur && n.cur.k === "bub" && (said = n.cur.b.text));
    out.nerf.cu = S().cu;
    out.nerf.balls = Math.max(0, ...balls);
    out.nerf.said = said;
    for (let i = 0; i < 40 && (n.cur || S().cu); i++) ((n.bt = 1), ss.opTap(), tick(0.1));
    Object.assign(out.nerf, { after: S().step, cuAfter: S().cu, ctrl: n.ctrl });
  }
  // 53 (fixes 75, 77; Brian 2026-11-30: no button, no glow): on the push through the hallway, as Mops, nothing points to the
  // crooked photo. A single tap on it does nothing; a double tap shows the drawing behind it; TAKE · drawing takes it
  // (bonus stars); he carries on pushing
  ((n.q = []), (n.cur = null), B.jump("push"));
  for (let i = 0; i < 4; i++) tick();
  window.SSQ.engine().enterRoom("passage", "QB");
  const H = B.place.PK_HALLWAY;
  n.mo.x = 635;
  n.mo.y = 345;
  tick();
  ss.drawFrame();
  const stars0 = n.stars || 0;
  const liftSpot = ss.spotsNow().find((q) => q.verb === "LIFT");
  out.photo = { glow: !!B.debug().drew.photoGlow, lift: liftSpot ? liftSpot.verb + " · " + liftSpot.cap : "", offer: (ss.offerNow() || {}).verb || "", takeFirst: ss.spotsNow().some((q) => q.verb === "TAKE") };
  const pc = { x: (H.photo.x0 + H.photo.x1) / 2, y: (H.photo.y0 + H.photo.y1) / 2 };
  ss.tapAt(pc.x, pc.y);
  tick(0.6);
  out.photo.cuAfterOne = S().cu;
  ss.tapAt(pc.x, pc.y);
  tick(0.1);
  ss.tapAt(pc.x, pc.y);
  tick();
  const take = ss.spotsNow().find((q) => q.verb === "TAKE");
  Object.assign(out.photo, { cu: S().cu, take: take ? take.verb + " · " + take.cap : "" });
  take && take.f();
  // (the "+25" flies to the star count, and is added as it lands)
  tick();
  ss.drawFrame();
  out.photo.fly = B.debug().drew.keepFly || null;
  out.photo.starsMid = (n.stars || 0) - stars0;
  for (let i = 0; i < 40; i++) ((n.cur && ((n.bt = 1), ss.opTap())), tick(0.1));
  Object.assign(out.photo, { kept: S().kept, after: S().step, cuAfter: S().cu, stars: (n.stars || 0) - stars0, crate: S().crate });
  // 58 (fix 81): as Mops at the arch there is no button; his feet inside the arch start the scan
  ((n.q = []), (n.cur = null), B.jump("goship"));
  for (let i = 0; i < 4; i++) tick();
  const offer0 = ss.offerNow();
  out.walkIn = { button: !!(offer0 && offer0.f), stepBefore: S().step };
  for (let i = 0; i < 6; i++) tick();
  out.walkIn.still = S().step;
  n.mo.x = B.place.PK_BAY.rampFoot.x;
  n.mo.y = B.place.PK_BAY.rampFoot.y;
  tick();
  tick();
  out.walkIn.after = S().step;
  // 58 (fix 83): the beard's loose corner left too long: the robot sees fur, the one catch
  ((n.q = []), (n.cur = null), B.jump("peel"));
  for (let i = 0; i < 4; i++) tick();
  out.peelSlow = { cu: S().cu, step: S().step };
  for (let i = 0; i < 70 && !(n.cur || n.q.length); i++) tick(0.1);
  out.peelSlow.caught = JSON.stringify(n.log.slice(-6)).includes("delivery room") || JSON.stringify(n.cur || {}).includes("delivery room") || JSON.stringify(n.q || []).includes("delivery room");
  // 59 (round 9, group B NEW): in the office each bubble points over its own speaker's head (Isfred at 430, the robot
  // at 280, both standing on 500), above the head, nearer its speaker than the other one
  ((n.q = []), (n.cur = null), B.jump("isfred"));
  for (let i = 0; i < 4; i++) tick();
  out.office = { room: n.room, isfred: B.speakerAt("official"), robot: B.speakerAt("robot") };
  // 56 (fix 79): the snip, played from its start: every frame in the room, no close-up, Squatch driving
  ((n.q = []), (n.cur = null), B.jump("snip"));
  out.snip = [];
  for (let i = 0; i < 200 && ["stroke", "tosnip", "snipped"].includes(S().step); i++) {
    ss.drawFrame();
    const dr = B.debug().drew || {};
    out.snip.push({ step: S().step, cu: S().cu, held: !!S().held, hug: !!S().hug, drawn: !!dr.snipMoment, said: n.cur && n.cur.b ? n.cur.b.text : "", driving: B.debug().driving, f: n.mo.f, drop: dr.snipMoment && dr.snipMoment.pose ? dr.snipMoment.pose.headDrop : 0 });
    n.cur && ((n.bt = 1), ss.opTap());
    tick(0.1);
  }
  out.snipAfter = S().step;
  // 61 (round 9, group B, from a play review): in the cargo hold the crate is solid; walking at it from the left stops
  // at its side
  ((n.q = []), (n.cur = null), B.jump("cake"));
  for (let i = 0; i < 4; i++) tick();
  {
    const C = B.place.PK_HOLD ? B.place.PK_HOLD.crate : null;
    const solids = window.SSQ.engine().roomSolids ? window.SSQ.engine().roomSolids() : [];
    out.hold = { place: S().place, crateSolid: solids.some((b) => b && b.id === "hold crate"), C, others: solids.filter((b) => b && b.id !== "hold crate").map((b) => b.id || [b.x0, b.y0, b.x1, b.y1].join(",")) };
    // (part 2: a walk across the hold from the left wall to the right goes straight, nothing of the bay in the way)
    n.sq.x = 120;
    n.sq.y = 588;
    n.sqPose = "stand";
    // (Mops stands at 670 and is solid to him: out of the way for this walk)
    const mo0 = n.moPose;
    n.moPose = "hidden";
    n.walkTo = { x: 860, y: 588, room: n.room, lx: 120, ly: 588, lt: n.T };
    for (let i = 0; i < 160 && n.walkTo; i++) tick();
    out.hold.walked = Math.round(n.sq.x);
    out.hold.walkY = Math.round(n.sq.y);
    n.moPose = mo0;
  }
  // the chapter reset forgets pickup day
  n.ch1Keepsake = true;
  window.SSQ.engine().resetChapter();
  out.reset = n.ch1Pickup === null && !n.ch1Keepsake; // (the keepsake's stars too: review, 2026-11-28)
  return out;
});
g.check("↺ in a step he controls starts that step again, him back where it started (the label off, the costume back on the shelf, the tape at its start)", Object.entries(more.restart).every(([k, r]) => r.step === k && r.ctrl && r.back) && more.restart.label.label === false && more.restart.dress.dress === 0 && more.restart.tape.next === "play", more.restart);
g.check("↺ in a step he does not control goes back to the last step he did", more.cut.stroke === "stroke" && more.cut.emptied === "snacks" && more.cut.watch === "push" && more.cut.held === "sneak" && more.cut.led === "tovent" && more.cut.mirror === "practice" && more.cut.climbing === "ramp" && more.cut.crewdown === "hide" && more.cut.found === "crewbleat", more.cut);
g.check("74: on the sneak to the big vent the robots are solid, and walking into one's cone shows \"?\", then the FUR alarm and a guard", more.ventAlarm.registered === "?" && more.ventAlarm.guard && more.ventAlarm.solid, more.ventAlarm);
g.check("76: in the vent room a tap on the TOYS box walks Squatch there from the hug", more.toToys.reached, more.toToys);
g.check("76: out by the big vent, in the bay, a tap by the week's box walks Squatch there (Mops not in his way)", more.outBay.room === "hangar" && more.outBay.reached, more.outBay);
g.check("the toy tape recorder on Mops's desk in the vent room: a tap-only secret (no spot, no button), a double tap on it plays baby Squatch singing (sounds/baby-singing.mp3), Mops's eyes soft, one heart, no words; a double tap again stops it; a restart stops it", !more.tape.spot && more.tape.on && more.tape.song === "singing" && more.tape.now === "singing" && more.tape.soft && more.tape.hearts && !more.tape.said && more.tape.offAfter && more.tape.nowAfter === "" && more.tape.afterRestart === "", more.tape);
g.check("art audit D3, D3b: Mops's tear at the snip and the tape's soft-eyes glisten land on his face (from his eye)", more.face.tearOn && more.face.softOn, more.face);
g.check("80: the Infinite Nerf in the TOYS box: optional (PICK UP · Infinite Nerf, no outline); its close-up fires foam balls and sucks them back; \"Infinite Nerf. Maybe the greatest invention in the galaxy.\"; a tap closes it, back to the step", more.nerf.offered === W["button-pick-nerf"] && more.nerf.extra && more.nerf.drawn && more.nerf.mark === "pk-horns" && more.nerf.cu === "nerf" && more.nerf.balls >= 1 && more.nerf.said === W["sq-infinite-nerf"] && more.nerf.after === "horns" && more.nerf.cuAfter === "" && more.nerf.ctrl, more.nerf);
{
  // Brian 2026-11-29: the vacuum part is a straight stick, not a curved hose, so the blaster points down for the stick
  // to reach the floor; and his bubble keeps clear of the blaster.
  const V = await import(new URL("../src/modules/pickup-vent-art.js", import.meta.url).href);
  g.check("80: the vacuum stick is straight (no curved hose)", V.NERF_STICK.from.y === V.NERF_STICK.to.y && V.NERF_STICK.to.x - V.NERF_STICK.from.x >= 100, V.NERF_STICK);
  g.check("80: in the close-up the blaster points down and the stick's nozzle is on the floor", V.NERF_CLOSE.tilt > 0.2 && more.nerfNozzle && more.nerfNozzle.y >= 430 && more.nerfNozzle.y <= 546, { tilt: V.NERF_CLOSE.tilt, nozzle: more.nerfNozzle });
  g.check("80: in the close-up his bubble keeps clear of the blaster (it is one of the things bubbles avoid)", more.nerfThings >= 3, more.nerfThings);
}
g.check("(d) the bay's robots watch under one rule: at the knock and the climb he is in his crate and no robot's cone is on it; in the goat costume (the last walk) every robot's cone on him puts \"?\" over it and the costume holds (no guard); out of its cone the \"?\" goes", ["knock", "climb"].every((k) => more.botWatch[k].pose === "hidden" && more.botWatch[k].onCrate.length === 0) && ["pickbox", "toscan", "botbleat", "board", "ramp"].every((k) => Object.values(more.botWatch[k]).every((r) => r.on && r.look && !r.guard && !r.after)), more.botWatch);
g.check("55: a robot that sees him shows \"?\" first, then the FUR alarm and a guard (no music: the alarm is on)", more.alarm.registered === "?" && more.alarm.guard && more.alarm.alarmOn, more.alarm);
g.check("53 (fixes 75, 77; Brian 2026-11-30): on the push through the hallway, as Mops: no glow and no LIFT · photo button; one tap on the photo does nothing, a double tap shows the drawing close, TAKE · drawing, bonus stars, then he carries on pushing", !more.photo.glow && more.photo.lift === "" && more.photo.offer !== "LIFT" && more.photo.cuAfterOne === "" && !more.photo.takeFirst && more.photo.cu === "crayon" && more.photo.take === "TAKE · drawing" && more.photo.kept === true && more.photo.after === "push" && more.photo.cuAfter === "" && more.photo.stars > 0 && more.photo.crate === "push", more.photo);
g.check("53 (keepsake stars, as fix 14): the drawing's bonus stars fly up to the star count and are added only as they land", !!more.photo.fly && more.photo.fly.k < 1 && more.photo.starsMid === 0 && more.photo.stars > 0, { fly: more.photo.fly, mid: more.photo.starsMid, stars: more.photo.stars });
g.check("53 (fix 77): skipping the drawing still finishes the push (the main run walks past it)", !run.acts.includes("LIFT · photo") && run.watch0 && run.watch0.bots.length > 0);
g.check("58 (fix 81): at the arch as Mops no button shows; nothing happens until his feet are inside it, then the scan starts", more.walkIn.stepBefore === "goship" && !more.walkIn.button && more.walkIn.still === "goship" && more.walkIn.after === "claw", more.walkIn);
g.check("58 (fix 83): the loose corner left too long (no close-up) ends in the one catch", more.peelSlow.step === "peel" && more.peelSlow.cu === "" && more.peelSlow.caught, more.peelSlow);
{
  const o = more.office, head = 500 - 146;
  g.check("59 (NEW, group B): the office bubbles sit over each speaker, above the head (Isfred at 430, the robot at 280)", o.room === "office" && o.isfred.x === 430 && o.robot.x === 280 && o.isfred.y < head && o.robot.y < head && o.isfred.y > head - 60, o);
}
// (Brian 2026-12-08, "He bites it off": no turning his back; his head goes down to the beard, one chomp; the pixels are read in beard-trim-half.mjs)
g.check("56 (fix 79; Brian 2026-12-08, \"He bites it off\"): the cut plays in the room (no close-up, Squatch stays the player): the stroke drawn, his head down to the beard facing us (never turned away), the cut half held with \"Take it. You need it more.\", then the hug, then the dress-up talk", more.snip.length > 10 && more.snip.every((q) => q.cu === "" && q.driving === "") && more.snip.some((q) => q.step === "stroke" && q.drawn) && more.snip.some((q) => q.step === "tosnip" && q.drop >= 8) && more.snip.filter((q) => ["tosnip", "snipped"].includes(q.step)).every((q) => q.f === -1) && more.snip.some((q) => q.held && q.said === "Take it. You need it more.") && more.snip.some((q) => q.hug) && ["dresstalk", "dress"].includes(more.snipAfter), { n: more.snip.length, after: more.snipAfter, sample: more.snip.filter((q, i) => i % 8 === 0) });
g.check("61 (group B, play review): in the cargo hold their crate is solid (its drawn base)", more.hold.place === "hold" && more.hold.crateSolid, more.hold);
g.check("55 (kid-play stop, 2026-11-28): after the knock Mops steps out of the mail room, and a tap on the mailbox walks Squatch there from where he climbs out", run.walkMail && run.walkMail.reached && more.climbFree && more.climbFree.step === "sneak" && more.climbFree.reached, { run: run.walkMail, jumped: more.climbFree });
g.check("61 (group B, play review, part 2): in the cargo hold only the hold's own things are solid (none of the bay's furniture), and a walk along the floor clear of the crate goes all the way", more.hold.place === "hold" && more.hold.others.length === 0 && more.hold.walked > 840, more.hold);
g.check("the chapter reset forgets pickup day", more.reset);
g.check("no page errors", errors.length === 0, errors);
console.log(JSON.stringify({ acts: run.acts, end: run.end }));
await g.finish("pickup");
