/**
 * The escape, Chapter 1 beats 43 to 52, rebuilt from the story pass of 2026-11-26 (Brian: "Build this pass: yes"; its
 * CHANGED and NEW lines are pending until he says yes as he watches). It follows night one (beat 42: 14-ch1-day2.js
 * ch1SixDays) and hands over to pickup day (beat 53: 14-ch1-day2.js ch1PackStart) with Squatch asleep the night before.
 * Walk by default: every walk between rooms is the player's (escape-doors.js); scripted moves are a few steps only.
 *   43   "Six days later" on the home calendar: six days crossed off, tomorrow DELIVERY (escape-home-art.js); NEXT.
 *   44a  the player is Mops (the switch announced): he mops the bay's cart tracks with his beard; he hums.
 *   44b  the Mop-Off (escape-mopoff.js): ROBOT SIDE and GOAT SIDE; the robots done in 15 seconds, streaky; his side
 *        cell by cell (sticky twice, the corners); their wheels across his clean side once; FAST and SPARKLE; the
 *        buzzer (round 7, q 130: no star card or star; STAR_CARD brings them back).
 *   44c  "HQ got the order form." ... "Must be Isfred. The manager." and the robot's mix-up (q 131) ... "The manager lied
 *        to me."
 *   44d  Mops walks home himself (past the Employee of the Month wall: "Employee of the Month. Ha."; a guest's "Hi, Mops!").
 *   45a  the switch back to Squatch; "Squatch. You were right." in short bubbles; his gulp; SHOW · brochure; Mops touches
 *        his crate's worn letter (the family stamp's scraped first letter): "...Mars."
 *   45b  the plan's talk (LOOK · crate, LOOK · calendar), then "Let's make a plan." and DRAW · plan at his desk, one
 *        crayon picture a tap with its words (round 7, q 132).
 *   46   the almost-slip.
 *   47   Squatch walks to the bay himself, Mops behind him; the night robot on its rounds (the one capture rule);
 *        "Goat-sized. You keep watch."; ROLL · ball at the vent.
 *   48   the player is Mops in the vent (escape-vent-art.js; the room is the locked picture vent-room-empty-v2.png): the
 *        big vent opens straight into his room (round 7, q 125: no crawl), LIGHT · lamp, LOOK · wall (the board close up, cropped
 *        from the locked picture, then by itself his beard writing the note with ink from a pot, 2026-12-05: no Mars letter), LOOK · toy bin, LOOK · stubs
 *        (ST crossed out for M), no Squatch eyes at the grille (Brian 2026-11-28 and 2026-11-30), TAKE · pink slip; every close-up with words waits for
 *        NEXT. At the end of the night (52) a wordless picture shows the note laid in the Guardian Box.
 *   49   out in the bay, Squatch again: "I hope he didn't read the order form." (a thought), "Mmf! Mmf mmf!", "You're gumbling again!", GRAB · pink slip, the fold, the plan's
 *        tick.
 *   50   Squatch walks to the office door ("CLOSED. Back at 9."); TYPE · code: the keypad and the folded slip (tap it
 *        bigger); a wrong code buzzes, "Shh! Try again."; the office code (office-code.js) opens it.
 *   51   the office (escape-office-art.js): LOOK · screens, LOOK · poster, SPIN · chair, LOOK · mug, LOOK · cabinet,
 *        LOOK · frame (a secret, 2 stars), each optional; the first try at the computer, a robot at the door, "Robot! Duck!", HIDE ·
 *        desk, it comes in, dusts and goes; USE · computer: "You do it. I'll watch the door.", the Universal Postal Service
 *        page (SCHEDULE A PICKUP, How big?, What's inside?; ONE SASQUATCH: "Not that one!"), "Pickup booked." /
 *        "Tomorrow's ship.", TAKE · label, the plan's tick, "We're really going." (round 7, q 124)
 *   52   "Squatch: go home"; entering the hall, Mops stops him at the snack bar: "Wait. It's a long way to Mars."; the snacks into his bag; his last snack cake on the Guardians'
 *        plate ("Their favorite. I think."); he walks home; OPEN · closet, PUT IN · box, "Mops can never see this.",
 *        "Big day tomorrow.", their song; bed; beat 53.
 * Its progress lives in the game-state field ch1Escape, and ch1Step is "es-<step>" at each step the player controls,
 * so the step restart (↺, 20-ch2.js) brings back the step he is on; the steps he does not control go back to the last
 * one he did (RESTART_TO). Words: escape-lines.js; places and times: escape-place.js; the snack's names:
 * snack-name.js. Every drawing and number is a PLACEHOLDER for Brian.
 */
import { bayDepthItems } from "./bay-depth.js";
import { HELD, personBox, robotStep, addRobots, thingsInFrontOf, VENT_BASELINES, OFFICE_BASELINES, depthItems, followGap, followSpot, freeFollow } from "./room-model.js";
import { cutoutDepthItems, pictureCutout, roomImage } from "./picture-cutout.js";
import { findPath } from "./tap-path.js";
// the night robot's straight roll toward (x, y): true there (escape.js roll and its patrol go round things with it)
function esRollStraight(r, x, y, speed, dt) {
  const d = Math.hypot(x - r.x, y - r.y);
  Math.abs(x - r.x) > 1 && (r.f = x < r.x ? -1 : 1);
  if (d <= speed * dt) return ((r.x = x), (r.y = y), true);
  r.x += ((x - r.x) * speed * dt) / d;
  r.y += ((y - r.y) * speed * dt) / d;
  return false;
}
import { withCameraLayer } from "./bay-camera.js";
import { drawBayVentPull, drawHallVentPull } from "./vent-pull.js";
import { tickVent, moveTufts, ventTufts } from "./party-vent.js";
import { createPartySound } from "./party-sound.js";
import { drawTuft } from "./party-art.js";
import { BAY_VENT } from "./evening-place.js";
import { HALL } from "./party-hall.js";
import { newNightVacuum, nightVacuumTick, nightVacuumCone, drawNightVacuum } from "./night-vacuum.js";
import { storyHeart } from "./mops-hearts.js";
import { escapeWords } from "./escape-lines.js";
import { OFFICE_CODE, BAY_DAY, BAY_NIGHT, ES_HOME, ES_BAY, ROBOT_SIGHT, VENT_ROOM, VENT_TUNNEL, ES_HALLWAY, KEYPAD, keyAt, OFFICE, officePicture, OFFICE_V3_PICTURE, SITE, ES_BAR, SNACKS, ES_PACE, WEEK, MOP_CALM, MOPOFF, NEWS, ROUTE_HOME, ROUTE_VENT, ROUTE_OFFICE, ROUTE_BAR, ROUTE_HOME_NIGHT, HALL_GUEST, PLAQUE, FOLLOW, ES_DOORS, ES_HALL_VACUUM } from "./escape-place.js";
import { freshFloor, goatCells, beardAt, mopCalm, goatClean, starFor, robotsAt, drawCalmFloor, drawMopFloor, robotsExit, drawStarCloseup, markPatch, drawScrub, drawBucketSuds } from "./escape-mopoff.js";
import { MOPOFF_GAME, newContest, contestStep, contestOverStep, contestStart, contestAim, contestToField, contestLayout, drawContest } from "./mopoff-game.js";
import { mopOff2On, newMopOff2, openMopOff2, mopOff2Advance, mopOff2Clean, mopOffBestPercent, startMopOffReplay } from "./mopoff2.js";
import { isfredMopoffSteps, drawIsfredMopoff, isfredMopoffSpeaker } from "./isfred-mopoff.js"; // (Isfred comes by after the Mop-Off: Brian 2026-11-28) // (the swipe-to-clean Mop-Off, the one that runs since 2026-11-30; ?mopoff=1 on a local page opens the retired old one)
import { openFullScreen, fullScreenOpen } from "./fullscreen.js";
import { drawMopBucketBack, drawMopBucketFront } from "./mop-bucket.js";
import { doorAt, doorTo, markDoor, freshTrail, followStep } from "./escape-doors.js";
import { drawWeek, drawStampTouch, drawPlan, drawGulpSweat } from "./escape-home-art.js";
import { keypadNear, drawOpeningSlide } from "./office-opening.js";
import { drawClosedSign, drawOfficeThings, drawSpinStars } from "./escape-office-art.js";
import { BOT, botAt, coneShows, botCone, visibleFan, fanSees, drawBotCone, botWatch, OFFICE_ROOM } from "./office-robot.js";
import { drawOfficeBall, ZOOM_DELAY as OFFICE_ZOOM_DELAY } from "./office-robot-art.js";
import { drawTunnel, drawDark, drawDeskThings, drawFoldCloseup } from "./escape-vent-art.js";
import { LUNCH_SOLIDS, LUNCH_BOUNDS } from "./lunch-sneak-place.js";
import { createGuestArt } from "./guests.js";
import {
  drawPinnedBrochure,
  thinkSlipVent,
  drawOpenVent,
  drawVentRoomPicture,
  drawLampBeam,
  drawVentDesk,
  drawSlipSmall,
  blurBehind,
  drawKeypad,
  drawSite,
  drawSnackCounter,
  drawHearts,
  markBox,
  escapeDrawnWords,
} from "./escape-art.js";
import { cutawaySteps } from "./cutaway.js";
import { coneFrom, lookAt, drawCones } from "./party-watch.js";
import { BAY_SOLIDS, SIGHT, bayPath, coneOnBody, watchTick, drawWatchCone, drawWatchMark, newGuard, guardTick, drawGuard } from "./bay-watch.js";
import { splitLine } from "./line-split.js";
import { nightPicture, nightPictureFor, noteNightPicture, isNightNow } from "./night-look.js";
import { partyLine, lockupCause } from "./party-lines.js";
import { adultPxFor } from "./room-sizes.js";
import { PEN, ROBOT_UNITS, newHallPen, penTick, robotAt, penRobotCone, janitorCone, janitorPhase, janitorHead, janitorHeadTop, penSolids, penCrateItems, drawPenRobot, coneOnFloor, penWatch, FLOOR_LINE } from "./hallway-pen.js";
import { drawPerson } from "./party-art.js";
import { sqPawAt } from "./lunch-sneak-art.js";
import { MORNING_THINGS } from "./home-morning-art.js";
import { drawNamedGlow } from "./named-glow.js";
import { drawBedtimeSquatch, drawBedBlanket, drawCrateFront, BED_POSES, BEDTIME_SPOTS } from "./bedtime-story.js";
import { drawOfficeFeedGlow, openOfficeFeeds, watchCameraFeeds } from "./camera-feeds.js";
import { ballRuleOf, withinBallRadius, ballCount } from "./ball-rule.js";

export const ESCAPE_ID = "ch1-escape";
// The steps the player controls (ch1Step "es-<step>"), in order. (jump() takes these, and "start".)
export const ESCAPE_STEPS = Object.freeze(["mop", "mopoff", "walkhome", "show", "crate", "cal", "drawplan", "sneak", "ball", "tunnel", "lamp", "wall", "toys", "stubs", "slip", "grab", "tohall", "pad", "computer", "duck", "site", "label", "tobar", "snacks", "food", "gohome", "closet", "box"]);
// The steps where the stick drives Mops (the rest drive Squatch).
const MOPS_STEPS = Object.freeze(["mop", "mopoff", "walkhome"]);
// The steps in the vent, where the player is Mops too (48).
const VENT_STEPS = Object.freeze(["tunnel", "lamp", "wall", "toys", "stubs", "slip"]);
// Where a step the player does not control goes back to on ↺ (its last step he controlled, or the start).
export const RESTART_TO = Object.freeze({
  card: "start",
  mopin: "mop",
  sides: "mopoff",
  buzzer: "mopoff",
  star: "mopoff",
  news: "mopoff",
  homeward: "mopoff",
  home: "walkhome",
  shown: "show",
  plan0: "show",
  planned: "drawplan",
  crated: "crate",
  caled: "cal",
  slip46: "cal",
  togoat: "sneak",
  crawl: "sneak",
  rolled: "ball",
  inside: "ball",
  lit: "lamp",
  walled: "wall",
  toyed: "toys",
  stubbed: "stubs",
  slipped: "slip",
  out: "slip",
  grabbed: "grab",
  open: "pad",
  spin: "computer",
  mugged: "computer",
  drawered: "computer",
  framed: "computer",
  hidden: "duck",
  duckcall: "computer",
  ghjk: "computer",
  notthat: "site",
  nope: "site", // (fix 60: a wrong choice's NO)
  booked: "site",
  labeled: "label",
  atbar: "tobar",
  guardians: "snacks",
  favorite: "food",
  hearts: "food",
  arrive: "gohome",
  boxview: "closet",
  bed: "closet",
});

export function createEscape(bridge) {
  const E = () => bridge.engine();
  const psound = createPartySound(() => bridge.engine());
  watchCameraFeeds(E); // the office's video feeds close themselves when the office is gone (camera-feeds.js)
  const pic = (src) => (typeof Image !== "undefined" ? roomImage(src) : null);
  const pics = { day: pic(BAY_DAY), night: pic(BAY_NIGHT), vent: pic(VENT_ROOM.picture), office: pic(OFFICE_V3_PICTURE) };
  const L = () => {
    const e = E();
    return e ? e.get("ch1Escape") : null;
  };
  const live = () => {
    const l = L(),
      e = E();
    return l && e && e.get("ch1Day2") && l.step && l.step !== "done" ? l : null;
  };
  let shadowAt = null,
    drew = null,
    hallTufts = [], // the tufts the hall's floor vent drew this frame (hallVent), for the tests
    record = { steps: [], sounds: [] },
    lastMops = null,
    moMoving = false,
    framePaid = false, // the poster secret's 2 stars are paid once an escape (a ↺ does not take stars back, so it must not pay again)
    driving = ""; // "mops" while the stick drives Mops (the escape switched him in; a chapter reset switches back)
  const guests = createGuestArt();
  // the night robot, for the room model's check of everyone (room-model.js addRobots)
  addRobots(() => {
    const l = live();
    return l && l.robot ? [{ who: "night robot", room: "hangar", x: l.robot.x, y: l.robot.y }] : [];
  });

  // ---------- small helpers ----------
  // A sound effect (synth.js, through the older program), remembered for the tests.
  const sfx = (name) => (record.sounds.push(name), E().sfx(name));
  const go = (step, extra) => {
    Object.assign(L(), { step, t0: 0 }, extra || {});
    record.steps.push(step);
  };
  const chip = (id) => (E().set("ch1Chip", id ? escapeWords(id) : ""), E().chipNow());
  const control = (chipId) => {
    const e = E();
    e.set("ch1Step", "es-" + L().step);
    chip(chipId);
    e.set("ctrl", true);
  };
  const busy = () => {
    const e = E();
    e.set("ctrl", false);
    e.set("act", null);
    e.set("ch1Chip", "");
    e.still("sq");
    e.stopWalk && e.stopWalk();
    e.chipNow();
  };
  const sqScale = (room) => (adultPxFor(room || E().room()) * 0.8) / 45;
  const moScale = (room) => sqScale(room) * 1.15;
  const wait = (s) => E().until((dt) => (L().t0 += dt || 0) >= s);
  const fresh = (extra) => ({
    step: "",
    t0: 0,
    slip: "vent",
    pose: "stand",
    glow: "",
    think: null,
    crawl: null,
    robot: null,
    pen: null,
    typed: "",
    buzzAt: -1,
    okAt: -1,
    door: false,
    cu: "",
    bookAt: -1,
    snacks: { gone: {}, bag: 0, plate: false, onPlate: [], carry: null },
    heartsAt: -1,
    grabAt: -1,
    floor: null,
    ct: 0,
    paint: 1,
    talker: 0,
    star: "",
    route: "",
    trail: null,
    waved: false,
    plaque: false,
    brochure: "wall",
    gulpAt: -1,
    touchAt: -1,
    plan: null,
    planAt: -1,
    vent: "",
    furVent: {}, // the floor vent's fur rule (party-vent.js keeps its state here: cleared by ↺ and the chapter reset with the rest of ch1Escape)
    lamp: true,
    foldAt: -1,
    folded: false,
    found: {},
    ducked: false,
    officeBot: null,
    ghjkAt: -1,
    labelAt: -1,
    label: false,
    slipBig: false,
    ...(extra || {}),
  });
  /** Day 2's morning and lunch are over, the pink sheet is in the vent, the brochure is pinned up at home. */
  function settle() {
    const e = E(),
      hm = e.get("ch1HomeMorning");
    e.set("ch1HomeMorning", { ...(hm || {}), step: "done", gift: "box", boxOut: false, door: false, bag: "taken", heart: -1 });
    e.set("ch1Brochure", false); // (the older program would draw it in his paw: it is on the wall now)
  }

  // ---------- beat 43: "Six days later", on the home calendar ----------
  /** Night one is over (14-ch1-day2.js ch1SixDays hands over here). */
  function start() {
    const e = E();
    record = { steps: [], sounds: [] };
    framePaid = false;
    settle();
    e.set("ch1Escape", fresh());
    busy();
    e.playAs("squatch");
    e.set("ch1D", false);
    e.set("ch1Night", false);
    e.set("sqPose", "stand");
    e.set("wardrobe", "closed");
    e.enterRoom("closet", "QB");
    e.place("sq", ES_HOME.sq.x, ES_HOME.sq.y);
    e.set("moPose", "hidden");
    // the week on the calendar: six days get an X, one at a time; tomorrow says DELIVERY (the one highlight); NEXT
    go("card", { cu: "cal", calAt: e.time() });
    // (NEXT is up from the start; the days are crossed off while it waits)
    e.queue([e.tapWait(), e.run(() => ((L().cu = ""), toWork()))]);
  }

  // ---------- beat 44a: Mops at work (the player is Mops) ----------
  /** Mops, the player, in the bay by day: the switch is announced, then he mops the cart tracks clean. */
  function toWork() {
    const e = E();
    e.enterRoom("hangar", "QB");
    e.set("ch1D", true);
    e.set("ch1Night", false);
    e.set("sqPose", "hidden");
    e.place("sq", -400, -400);
    e.set("moPose", "stand");
    e.place("mops", MOP_CALM.start.x, MOP_CALM.start.y);
    e.face("mops", 1);
    go("mopin", { floor: freshFloor(), night: false });
    e.queue([e.run(() => asMops("switch-work", () => (go("mop"), control("chip-mop"), hum())))]);
  }
  // The switch to Mops, announced ("You are MOPS now." and why), then `then` once the card is gone.
  function asMops(whyId, then) {
    const e = E();
    driving = "mops";
    e.playAs("mops", escapeWords(whyId));
    e.queue([e.run(then)]);
  }
  function asSquatch(whyId, then) {
    const e = E();
    driving = "";
    e.playAs("squatch", escapeWords(whyId));
    e.queue([e.run(then)]);
  }
  // he hums their song as he mops (a line that fades by itself, and his bleat)
  function hum() {
    const e = E();
    e.ambient("mops", escapeWords("mops-hum"));
    record.sounds.push("mops-bleat");
    bridge.playSoundPick("mops-bleat");
  }

  // ---------- beat 44b: the Mop-Off ----------
  function robotsIn() {
    const e = E();
    busy();
    go("sides", { zipAt: e.time(), paint: 0, talker: 0 });
    e.queue([
      e.until(() => e.time() - L().zipAt >= MOPOFF.zip),
      e.until((dt) => (L().paint = Math.min(1, L().paint + (dt || 0) / 0.9)) >= 1),
      ...sayParts("robot", "robot-sides"),
      e.run(mopoffBegin),
    ]);
  }
  // (round 9, fix 51, Brian 2026-11-28: "I think we can do a total cutaway here versus trying to incorporate it into
  // the scene"): the contest is a full-screen view of a zoomed part of the bay (mopoff-game.js). Its state is the
  // escape's (l.game), stepped here with game time; the view only draws it and passes the finger on.
  let mopView = null;
  function mopoffBegin() {
    go("mopoff", { game: mopOff2On() ? newMopOff2() : newContest() });
    control("chip-mopoff");
    mopoffOpen();
  }
  function mopoffArt() {
    const e = E(),
      z = MOPOFF_GAME.W / MOPOFF_GAME.crop.w;
    return { bay: pics.day, mops: (c, x, y, k, o) => e.drawMopsOn(c, x, y, k, o), robot: (c, x, y, k) => e.drawRobot(c, x, y, false, k), mopsK: moScale("hangar") * z, robotK: (adultPxFor("hangar") / 47) * z };
  }
  function mopoffOpen() {
    mopView && mopView.close();
    if (live().game.wash) {
      const S = live().game;
      return void (mopView = openMopOff2({ S, alive: () => !!live() && live().step === "mopoff" && live().game === S, restart: () => jump("mopoff"), onGoOn: mopoffDone }));
    }
    mopView = openFullScreen({
      label: "Mop-Off",
      draw(ctx, w, h, t) {
        const l = live();
        if (!l || l.step !== "mopoff" || !l.game) return mopoffClose();
        mopDrew = drawContest(ctx, l.game, w, h, t, mopoffArt());
      },
      pointer(kind, x, y) {
        const l = live(),
          G = l && l.game;
        if (!G || !mopView) return;
        const sz = mopView.size();
        mopoffTap(G, kind, contestToField(sz.w, sz.h, x, y));
      },
      restart: () => jump("mopoff"),
    });
  }
  let mopDrew = null;
  // A finger on the cutaway: the first tap starts the clock; while it plays, Mops walks to the finger; on the result
  // card a tap goes back to the room.
  function mopoffTap(G, kind, f) {
    if (kind === "down" && G.phase === "ready") (contestStart(G), sfx("pickup"));
    if (kind === "down" && G.phase === "over") return void (G.overAt >= MOPOFF_GAME.over.tapAfter && mopoffDone());
    kind !== "up" && G.phase === "play" && contestAim(G, f.x, f.y);
  }
  function mopoffClose() {
    const v = mopView;
    mopView = null;
    v && v.close();
  }
  const MOPOFF_SOUNDS = Object.freeze({ ring: "pickup", plus2: "pop", tick: "key", "robots-done": "bleep", bump: "bleep", buzzer: "bzzt" });
  function mopoffTick(l, dt) {
    if (!l.game) return;
    if (l.game.wash) return void ((mopView && mopView.el && mopView.el.isConnected) || mopoffOpen(), mopOff2Advance(l.game, dt));
    // (reopened if another view took the screen; a long frame after the tab was hidden does not jump the clock)
    (mopView && mopView.el && mopView.el.isConnected) || mopoffOpen();
    dt = Math.min(dt, 0.1);
    for (const ev of contestStep(l.game, dt)) sfx(MOPOFF_SOUNDS[ev]);
    contestOverStep(l.game, dt);
  }
  // Back in the room after the result card: the floor as the contest left it (his side's cells clean where his
  // field is), then the buzzer's lines.
  function mopoffDone() {
    const l = live();
    if (!l || !l.game || !l.game.result) return;
    const G = l.game,
      W = MOPOFF_GAME,
      R = MOPOFF.goat,
      F = MOPOFF.floor;
    for (const c of goatCells()) {
      if (G.wash) {
        const ok = mopOff2Clean(G, (c.x0 - R.x0) / (R.x1 - R.x0), (c.y0 - F.y0) / (F.y1 - F.y0), (c.x1 - R.x0) / (R.x1 - R.x0), (c.y1 - F.y0) / (F.y1 - F.y0)) >= 0.9;
        ((l.floor.dirt[c.id] = ok ? 0 : 1), ok && l.floor.sparkles.push({ x: (c.x0 + c.x1) / 2, y: (c.y0 + c.y1) / 2, at: E().time() - 1 }));
        continue;
      }
      const fx0 = W.line + ((c.x0 - R.x0) / (R.x1 - R.x0)) * (W.W - W.line),
        fx1 = W.line + ((c.x1 - R.x0) / (R.x1 - R.x0)) * (W.W - W.line),
        fy0 = ((c.y0 - F.y0) / (F.y1 - F.y0)) * W.H,
        fy1 = ((c.y1 - F.y0) / (F.y1 - F.y0)) * W.H;
      let n = 0,
        clean = 0;
      for (let k = 0; k < G.d.length; k++) {
        const x = (k % (W.W / W.cell)) * W.cell + 5,
          y = Math.floor(k / (W.W / W.cell)) * W.cell + 5;
        if (x < fx0 || x >= fx1 || y < fy0 || y >= fy1 || !G.w[k]) continue;
        n++;
        G.d[k] <= 0 && clean++;
      }
      const ok = !n || clean / n >= 0.9;
      l.floor.dirt[c.id] = ok ? 0 : 1;
      ok && l.floor.sparkles.push({ x: (c.x0 + c.x1) / 2, y: (c.y0 + c.y1) / 2, at: E().time() - 1 });
    }
    const res = G.result;
    l.game = null;
    mopoffClose();
    buzzer(res);
  }
  const STAR_CARD = false; // q: 130
  // q: 131. true: the robot hears "Isfred" as "is Fred" (option A); false: Mops just says "Must be Isfred. The manager."
  const ISFRED_JOKE = true;
  function buzzer(res) {
    const e = E(),
      clean = goatClean(L().floor);
    bridge.awardMopOff && bridge.awardMopOff(res.mops); // the Mop-Off's score: its best MOPS percent
    busy();
    go("buzzer", { star: STAR_CARD ? starFor(clean) : "", clean: +clean.k.toFixed(2), talker: 1, buzzAt: e.time(), ct: MOPOFF.robotsDone, result: res });
    e.queue([
      wait(MOPOFF.hold),
      ...sayParts("robot", res && res.wash ? "robot-time-w" : "robot-time"),
      // (not when every bit of his side is clean: then it is not true)
      ...(res.mops < 100 && !res.wash ? sayParts("robot", "robot-goat") : []), // (the new Mop-Off's board already says how clean he got)
      ...sayParts("robot", "robot-hq"),
      // (round 7, r5 10:47, q: 130: no Star Ganitor card or star; STAR_CARD true brings them back)
      ...(STAR_CARD ? [e.run(() => (go("star", { cu: "star", starAt: e.time(), star: L().star }), sfx("pickup"))), e.until(() => e.time() - L().starAt >= 0.6), e.tapWait()] : []),
      ...isfredMopoffSteps(e, L), // Isfred comes by, sees their side, says Brian's two lines, and goes (isfred-mopoff.js)
      e.run(() => ((L().cu = ""), news())),
    ]);
  }

  // ---------- beat 44c: "HQ got the order" ----------
  function news() {
    const e = E();
    go("news", { talker: 0 });
    const by = (i) => e.run(() => (L().talker = i));
    e.queue([
      ...bayPath(e.pos("mops"), NEWS.mops).map((to) => e.until((dt) => (e.moWalking(true), e.step("mops", to.x, to.y, ES_PACE.walk, dt || 0)))),
      e.run(() => (e.moWalking(false), e.still("mops"), e.face("mops", -1))),
      by(0),
      ...sayParts("robot", "robot-enjoy"),
      by(1),
      ...sayParts("robot", "robot-order"),
      by(0),
      ...sayParts("robot", "robot-more"),
      by(1),
      ...sayParts("robot", "robot-no-ganitor"),
      ...sayParts("mops", "mops-who"),
      // (round 7, r5 10:49 and 10:54, q: 131: not "Stormtop did."; Mops works it out, and a robot mishears the name)
      ...sayParts("mops", "mops-isfred"),
      ...(ISFRED_JOKE ? [by(0), ...sayParts("robot", "robot-is-fred"), ...sayParts("mops", "mops-no-isfred"), by(0), ...sayParts("robot", "robot-said")] : []),
      ...sayParts("mops", "mops-form"),
      ...sayParts("mops", "mops-replace"),
      ...sayParts("mops", "mops-sent"),
      ...sayParts("mops", "mops-lied"),
      e.run(() => (record.sounds.push("mops-bleat"), bridge.playSoundPick("mops-bleat"))),
      e.run(walkHome),
    ]);
  }

  // ---------- beat 44d: walk home (the player is still Mops) ----------
  function walkHome() {
    const e = E();
    go("homeward", { bots: "gone", homeAt: e.time() });
    e.queue([...sayParts("mops", "mops-right"), ...sayParts("mops", "mops-tell"), e.run(() => (go("walkhome", { route: "home" }), control("chip-home")))]);
  }
  // Through a doorway (escape-doors.js): into the next room, the walker at the door's place, his follower behind him.
  function throughDoor(d) {
    const e = E(),
      l = L(),
      walker = driving === "mops" ? "mops" : "sq";
    // (the walk log follows Squatch's feet: while he is hidden at home and Mops walks, it follows the walker's)
    const sq = e.pos("sq"),
      away = walker === "mops" && sq.x < 0;
    away && e.place("sq", e.pos("mops").x, e.pos("mops").y);
    e.walkOff();
    away && e.place("sq", d.at.x, d.at.y);
    e.enterRoom(d.to, "QB");
    away && e.place("sq", sq.x, sq.y);
    e.set("ch1D", d.to === "hangar");
    e.set("ch1Night", !!l.night);
    e.place(walker, d.at.x, d.at.y);
    e.face(walker, d.f);
    if (walker === "sq" && e.get("moPose") !== "hidden") (((q) => e.place("mops", q.x, q.y))(followSpot(d.to, d.at, d.f)), e.face("mops", d.f), (l.trail = freshTrail()));
    // into the bay at night: the night robot on its rounds (47)
    if (d.to === "hangar" && l.step === "sneak" && !l.robot) l.robot = freshRobot();
    sfx("open");
  }
  function walkTick(l, dt) {
    const e = E(),
      who = driving === "mops" ? "mops" : "sq",
      p = e.pos(who),
      room = e.room(),
      route = routeOf(l);
    // Mops behind Squatch, along his trail
    if (who === "sq" && e.get("moPose") !== "hidden" && l.trail) {
      const to = freeFollow(followStep(l.trail, p, e.pos("mops"), followGap(room)));
      // (a follower is never solid: standing a step behind him, he would box Squatch in and a tap's walk would find
      // no way round; found recording the walk out of the bay, 2026-11-26)
      e.moWalking(true);
      to ? e.step("mops", to.x, to.y, FOLLOW.speed, dt) : e.still("mops");
    }
    // (round 7, r5 11:22, q: 128: no LOOK · plaque; walking past the Employee of the Month wall he says his line)
    if (l.step === "walkhome" && room === "passage" && !l.plaque && p.x > PLAQUE.x0 && p.x < PLAQUE.x1) ((l.plaque = true), e.ambient("mops", escapeWords("mops-plaque")));
    // a guest in the hall by day waves at Mops
    if (l.step === "walkhome" && room === "hall" && !l.waved && Math.hypot(p.x - HALL_GUEST.x, p.y - HALL_GUEST.y) < HALL_GUEST.near) ((l.waved = true), e.ambient("tourist", escapeWords("guest-hi")));
    const d = doorAt(room, p);
    if (!d) return;
    // home: the walk ends there (44d: Mops comes in)
    if (l.step === "walkhome" && d.to === "closet") return arriveHome(d);
    if (l.step === "gohome" && d.to === "closet") return arriveNight(d);
    // only the doors on the way (and back the way he came)
    if (route[room] === d.to || route[d.to] === room) (throughDoor(d), control(WALK_CHIP[l.step]));
  }
  function arriveHome(d) {
    throughDoor(d);
    busy();
    homeTalk();
  }

  // ---------- beats 45 and 46: home that night ----------
  // A line in bubbles of at most twelve words each (line-split.js; Brian 2026-11-26): the same words, cut only where a
  // sentence ends. `onPart(i, part)` runs before each part (the brochure's outline comes on with the part that names it).
  function sayParts(who, id, style, onPart) {
    const e = E(),
      parts = splitLine(escapeWords(id));
    return parts.flatMap((part, i) => [...(onPart ? [e.run(() => onPart(i, part))] : []), style ? e.say(who, part, style) : e.say(who, part)]);
  }
  // ---------- beat 45a: "You were right" ----------
  // Mops walks in (the player brought him to the door); Squatch is by his crate bed with the brochure, soft from a week
  // of looking. The switch back to Squatch is announced; Mops says it in short bubbles; SHOW · brochure.
  function homeTalk() {
    const e = E();
    e.set("ch1D", false);
    e.set("sqPose", "stand");
    e.place("sq", ES_HOME.sq.x, ES_HOME.sq.y);
    e.face("sq", 1);
    e.set("ch1Brochure", true); // (in his paw: the older program draws it there, 14-ch1-day2.js)
    e.set("moPose", "stand");
    go("home", { mopping: false, night: true, brochure: "paw" });
    e.queue([
      e.until((dt) => (e.moWalking(true), e.step("mops", ES_HOME.mops.x, ES_HOME.mops.y, ES_PACE.mopsIn, dt || 0))),
      e.run(() => (e.moWalking(false), e.still("mops"), e.face("mops", -1))),
      e.run(() =>
        asSquatch("switch-home", () =>
          e.queue([
            ...sayParts("mops", "mops-you-right"),
            ...sayParts("mops", "mops-replacing"),
            ...sayParts("mops", "mops-ship"),
            // a gulp and one sweat drop, no words (he sent that order)
            e.run(() => (L().gulpAt = e.time())),
            e.until(() => e.time() - L().gulpAt >= ES_PACE.gulp),
            ...sayParts("mops", "mops-brochure"),
            e.run(() => (go("show"), control("chip-show"))),
          ]),
        ),
      ),
    ]);
  }
  function showBrochure() {
    const e = E();
    busy();
    e.face("sq", 1);
    go("shown", { brochure: "up", heartsAt: e.time() });
    sfx("pickup");
    e.queue([
      ...sayParts("mops", "mops-pancake-go"),
      // Mops looks at the crate, and touches the worn letter with a hoof (a week ago he would not look)
      e.run(() => (L().heartsAt = -1)),
      e.until((dt) => (e.moWalking(true), e.step("mops", ES_HOME.stamp.x, ES_HOME.stamp.y, ES_PACE.mopsIn, dt || 0))),
      e.run(() => (e.moWalking(false), e.still("mops"), e.face("mops", -1), (L().touchAt = e.time()))),
      e.until(() => e.time() - L().touchAt >= ES_PACE.touch),
      ...sayParts("mops", "mops-mars"),
      e.run(plan),
    ]);
  }

  // ---------- beat 45b: the plan, in crayon ----------
  // Each step of the plan is found by looking at one outlined thing in the room (LOOK · crate, LOOK · calendar), and
  // each adds a crayon picture to the sheet Squatch draws on; the talk gives the other two.
  function plan() {
    const e = E();
    go("plan0", { plan: { has: {}, ticks: {} } });
    e.queue([...sayParts("sq", "sq-how"), ...sayParts("mops", "mops-crate"), e.run(() => (go("crate"), control("chip-crate-look")))]);
  }
  // (round 7, q: 132: PLAN_AT_DESK false brings back the old pop-up pictures during the talk, option B's nearest)
  const PLAN_AT_DESK = true;
  const planShow = (add) => (PLAN_AT_DESK ? wait(0) : E().run(() => (Object.assign(L().plan.has, add), (L().cu = "plan"), (L().planAt = E().time()), sfx("pickup"))));
  function lookCrate() {
    const e = E();
    busy();
    go("crated");
    e.queue([planShow({ crate: true }), e.until(() => e.time() - L().planAt >= 0.4), ...sayParts("sq", "sq-leave"), ...sayParts("mops", "mops-empties"), e.run(() => ((L().cu = ""), go("cal"), control("chip-cal-look")))]);
  }
  function lookCalendar() {
    const e = E();
    busy();
    go("caled");
    e.queue([
      planShow({ ship: true }),
      e.until(() => e.time() - L().planAt >= 0.4),
      ...sayParts("mops", "mops-book"),
      planShow({ computer: true }),
      ...sayParts("mops", "mops-computer"),
      ...sayParts("sq", "sq-office"),
      ...sayParts("sq", "sq-locked"),
      planShow({ door: true }),
      ...sayParts("mops", "mops-code"),
      ...sayParts("mops", "mops-pen"),
      e.run(() => (L().cu = "")),
      // (round 7, r5 12:19: "he should go to his desk and say let's make a plan")
      ...(PLAN_AT_DESK ? [...sayParts("mops", "mops-plan"), e.run(() => (go("drawplan", { plan: { has: {}, ticks: {} } }), control("chip-desk")))] : [e.run(almostSlip)]),
    ]);
  }
  // the crayon plan small in the top right corner, over the room (round 7, q: 132)
  function planMini(ctx, l) {
    return { at: drawPlan(ctx, 690, 14, 250, l.plan, PLAN_WORDS), has: { ...l.plan.has }, ticks: { ...l.plan.ticks }, mini: true };
  }
  const PLAN_WORDS = Object.freeze({ door: escapeWords("plan-1"), computer: escapeWords("plan-2"), crate: escapeWords("plan-3") });
  // DRAW · plan at his desk (round 7, q: 132): each tap draws one picture on the sheet, with its crayon words; the third
  // finishes it, and the talk goes on (beat 46)
  const PLAN_ORDER = Object.freeze([{ door: true }, { computer: true }, { crate: true, ship: true }]);
  function drawPlanStep() {
    const e = E(),
      l = L();
    if (l.step !== "drawplan") return;
    const n = Object.keys(l.plan.has).filter((k) => k !== "ship").length;
    if (n >= 3) return;
    Object.assign(l.plan.has, PLAN_ORDER[n]);
    Object.assign(l, { cu: "plan", planAt: e.time() });
    sfx("key");
    if (n + 1 < 3) return;
    busy();
    go("planned");
    e.queue([e.until(() => e.time() - L().planAt >= 1.0), e.tapWait(), e.run(() => ((L().cu = ""), almostSlip()))]);
  }

  // ---------- beat 46: the almost-slip ----------
  function almostSlip() {
    const e = E();
    go("slip46");
    e.queue([
      ...sayParts("mops", "mops-ate"),
      ...sayParts("mops", "mops-bin"),
      ...sayParts("sq", "sq-slip"),
      ...sayParts("mops", "mops-hm"),
      // what he remembers comes first, then he says it (the vent is shown before the line names it)
      e.run(() => think("sq", "vent")),
      wait(ES_PACE.think),
      e.run(() => (L().think = null)),
      ...sayParts("sq", "sq-vent"),
      ...sayParts("mops", "mops-lost"),
      ...sayParts("mops", "mops-know"),
      e.run(() => e.set("ch1Brochure", false)),
      e.run(toBay),
    ]);
  }
  function think(who, kind) {
    Object.assign(L(), { think: { who, kind, at: E().time() }, t0: 0 });
  }

  // ---------- beat 47: to the vent, and the ball ----------
  // The player walks Squatch from home to the bay himself, Mops behind him (47; escape-doors.js); the night robot
  // patrols the bay. At the vent Mops goes in, and Squatch rolls up to keep watch.
  function toBay() {
    const e = E();
    go("sneak", { route: "vent", trail: freshTrail(), night: true });
    e.moWalking(true); // (he follows: never solid, see walkTick)
    e.set("ch1Night", true);
    control("chip-sneak");
  }
  // at the vent: Mops comes over (round the bay's things), "Goat-sized. You keep watch.", and crawls in
  function toVent() {
    const e = E();
    busy();
    e.face("sq", -1);
    go("togoat");
    const way = bayPath(e.pos("mops"), ES_BAY.mopsVent);
    e.queue([
      ...way.map((to) => e.until((dt) => (e.moWalking(true), e.step("mops", to.x, to.y, ES_PACE.walk, dt || 0)))),
      e.run(() => (e.moWalking(false), e.still("mops"), e.face("mops", 1))),
      ...sayParts("mops", "mops-goat-sized"),
      e.run(() => go("crawl", { crawl: { dir: "in", k: 0 } })),
      e.until((dt) => ((L().crawl.k += (dt || 0) / ES_PACE.crawl), L().crawl.k >= 1)),
      e.run(() => {
        e.set("moPose", "hidden");
        L().crawl = null;
        go("ball");
        e.face("sq", -1);
        control("chip-ball");
      }),
    ]);
  }
  const freshRobot = () => ({ x: ES_BAY.patrol.x0, y: ES_BAY.patrol.y, f: 1, phase: "patrol", t: 0, seenT: 0, near: 0, route: [] });
  function rollUp() {
    const e = E(),
      l = L();
    e.still("sq");
    e.stopWalk && e.stopWalk();
    l.pose = "ball";
    e.set("sqPose", "ball");
    e.set("ch1DidBall", true); // (the chapter's record that he hid as a ball: 90-input-shell.js ch1State)
    sfx("hide");
  }
  const atVent = () => Math.hypot(E().pos("sq").x - ES_BAY.ventStand.x, E().pos("sq").y - ES_BAY.ventStand.y) <= ES_BAY.ventReach;
  // The night robot: its cone, its patrol, and the one capture rule when it sees him (bay-watch.js: its drawn cone on
  // him as he is drawn here, for SIGHT.register seconds, a "?" filling in meanwhile).
  const robotCone = (r) => coneFrom("es-robot", r.x, r.y, r.f > 0 ? lookAt(r.x, r.y, ES_BAY.ventStand) : Math.PI, { half: SIGHT.half, len: SIGHT.len });
  const sqHidden = () => L().pose === "ball" || E().get("sqPose") !== "stand";
  // Rolled up, the ball rule (R43): seen only by a robot that stays within 70 of him, its cone on him, for 2 s.
  function robotSees(r, dt) {
    const e = E(),
      s = e.pos("sq"),
      k = sqScale("hangar");
    if (L().pose === "ball") {
      const B = ballRuleOf(e);
      r.seenT = 0; // (a count from before he rolled up never carries over)
      r.near = ballCount(r.near, coneOnBody(robotCone(r), s, k) && withinBallRadius(s.x, s.y, r.x, r.y, B.radius), dt);
      r.mark = r.near > 0 ? "?" : "";
      r.mark && (L().sneakQ = true); // a "?" on this sneak: no unseen-walk points (scoreboard.js)
      r.markK = r.near / B.seconds;
      return r.near >= B.seconds;
    }
    r.near = 0;
    r.mark = watchTick(r, robotCone(r), s, k, sqHidden(), dt);
    r.mark && (L().sneakQ = true);
    r.markK = (r.seenT || 0) / SIGHT.register;
    return r.mark === "!";
  }
  // Rolls along a route of corners; true at its end.
  // (round the bay's things where a leg would cross one: room-model.js robotStep)
  function roll(r, speed, dt) {
    const to = r.route[0];
    if (!to) return true;
    robotStep("es-night-robot", r, to.x, to.y, speed, dt, "hangar", esRollStraight) && r.route.shift();
    return !r.route.length;
  }
  function robotTick(l, dt) {
    const e = E(),
      r = l.robot,
      P = ES_BAY.patrol;
    r.t += dt;
    if (r.phase === "patrol") {
      // (to and fro along the front of the walkway, through the room model like every robot's roll)
      const end = r.f > 0 ? P.x1 : P.x0;
      robotStep("es-night-robot", r, end, P.y, P.speed, dt, "hangar", esRollStraight) && (r.f = end === P.x1 ? -1 : 1);
      if (e.get("ctrl") && !e.current() && robotSees(r, dt)) Object.assign(r, { phase: "bang", t: 0, saw: { ...e.pos("sq") } });
      else if (!e.get("ctrl") || e.current()) ((r.seenT = 0), (r.mark = ""));
    } else if (r.phase === "bang") {
      // "!" (robots: DECISIONS sight cones, 2026-11-22), then it rolls off round the bin to pull the FUR alarm
      r.mark = "!";
      r.t >= 0.5 && Object.assign(r, { phase: "run", t: 0, route: ES_BAY.toAlarm.map((q) => ({ ...q })) });
    } else if (r.phase === "run") {
      if (roll(r, ROBOT_SIGHT.run, dt)) {
        // the alarm: a guard comes in (the one capture rule; bay-watch.js), toward where the robot saw him
        Object.assign(r, { phase: "pull", t: 0, mark: "" });
        bridge.alarmSound();
        sfx("bleep");
        l.guard = newGuard(r.saw || e.pos("sq"));
      }
    } else if (r.phase === "pull") {
      // it waits by the alarm until security has gone ("They lost you."), then goes back to its patrol
      !l.guard && r.t > 1 && Object.assign(r, { phase: "back", t: 0, route: [...ES_BAY.toAlarm.slice(0, -1).reverse(), { x: P.x0, y: P.y }].map((q) => ({ ...q })) });
    } else if (r.phase === "back") {
      roll(r, P.speed * 2, dt) && Object.assign(r, { phase: "patrol", t: 0, f: 1, seenT: 0 });
    } else if (r.phase === "dock") {
      // once he is rolled up by the vent, the robot ends its rounds: into the mail room, where it docks and powers down
      roll(r, P.speed * 1.5, dt) && Object.assign(r, { phase: "asleep", t: 0, mark: "" });
    }
  }
  // The two floor vents, the bay's (its swirl is drawn in this picture) and the party hall's (its swirl drawn over the
  // hall's picture, hallVent below): the party's vent rule, party-vent.js. Too close, a tuft of fur lifts off him and drifts
  // in; staying, the fur goes in and the FUR alarm rings. In the bay's sneak the night robot goes to pull it and a guard
  // comes in toward where he stands, the one capture rule ("by the vent"). Always, in every step of the night, whenever he
  // can walk (the player has him, not Mops) and stands near one (Brian, 2026-12-07, "Always, with 3 pauses"; the hall's on
  // the bar trip too, Brian 2026-12-04 "A" and 2026-12-08 "Build it, still first"), the robot patrolling or not (with no
  // robot out, only the guard comes); paused while he is hidden or rolled up, while a scene plays itself, and while an
  // alarm rings (a guard out, or the robot banging, running or pulling).
  const floorVentIn = (room) => (room === "hangar" ? BAY_VENT.floor : room === "hall" ? HALL.vent : null);
  function ventTick(l, dt) {
    const e = E(),
      s = e.pos("sq"),
      room = e.room(),
      at = floorVentIn(room),
      F = l.furVent || (l.furVent = {}),
      // only the bay's sneak has a place to hide (the ball): there the alarm sends the robot and the guard, the one capture
      // rule. In every other step, and in the hall, the FUR alarm only rings (the bleep and the alarm's sound, no guard, no
      // catch): nothing to hide behind, so no lockup he could not have avoided. It rings at most once in 8 seconds.
      hide = l.step === "sneak" && room === "hangar",
      quiet = !hide && l.furRangAt != null && e.time() - l.furRangAt < 8;
    // (a new room: the tufts in the air are gone and his time near a vent starts over; the stuck ones stay on their grate)
    F.vent && F.room !== room && ((F.vent.tufts = []), (F.vent.t = 0));
    F.room = room;
    moveTufts(F, dt);
    const v = tickVent(F, dt, s, !quiet && !!at && !!e.get("ctrl") && !e.current() && e.playing() !== "mops" && !l.guard && l.pose === "stand" && e.get("sqPose") === "stand" && !(l.robot && ["bang", "run", "pull"].includes(l.robot.phase)), false, at || BAY_VENT.floor, sqScale(at ? room : "hangar"));
    v === "warn" && psound.one("suction");
    if (v === "fur") {
      psound.one("suckIn");
      bridge.alarmSound();
      sfx("bleep");
      if (!hide) return void (l.furRangAt = e.time());
      l.robot && Object.assign(l.robot, { phase: "pull", t: 0, mark: "" });
      l.guard = newGuard(s);
      l.furCaught = true; // (the card names the vent, not a robot: "A guard saw him by the vent." from the party's approved ids)
    }
  }
  // The guard, every frame while he is out (bay-watch.js guardTick): caught, the LOCKUP card; lost, "They lost you.".
  function guardFrame(l, dt) {
    const e = E(),
      res = guardTick(l.guard, e.pos("sq"), sqScale("hangar"), sqHidden(), dt);
    if (res === "caught") {
      l.guard = null;
      e.catchSquatch(l.furCaught ? lockupCause("who-guard", "where-vent") : escapeWords("lockup-cause"));
      l.furCaught = false;
    } else if (res === "lost") {
      l.guard = null;
      l.furCaught = false;
      e.lostYou(partyLine("note-lost"));
    }
  }
  // ---------- beat 48: Mops's secret desk (the player is Mops) ----------
  // Rolled up at the vent: the picture goes inside; the switch to Mops is announced. Round 7 (r5 13:29, q: 125): the big
  // vent opens straight into his room, no crawl (VENT_CRAWL true brings back the tunnel he crawls himself).
  const VENT_CRAWL = false; // q: 125
  function inside() {
    const e = E();
    busy();
    if (!VENT_CRAWL) {
      go("inside", { slip: "desk", pose: "ball", vent: "room", lamp: false });
      e.enterRoom("duct", "QB");
      e.set("sqPose", "hidden");
      e.place("sq", VENT_ROOM.eyes.x, VENT_ROOM.eyes.y + 40);
      e.set("moPose", "stand");
      e.place("mops", VENT_ROOM.mopsIn.x, VENT_ROOM.mopsIn.y);
      e.face("mops", 1);
      return e.queue([e.run(() => asMops("switch-vent", () => roomIn()))]);
    }
    go("inside", { slip: "desk", pose: "ball", vent: "tunnel", lamp: false });
    e.enterRoom("duct", "QB");
    e.set("sqPose", "hidden");
    e.place("sq", VENT_ROOM.eyes.x, VENT_ROOM.eyes.y + 40);
    e.set("moPose", "stand");
    e.place("mops", VENT_TUNNEL.finds[0].x - 180, VENT_TUNNEL.y);
    e.face("mops", 1);
    e.queue([e.run(() => asMops("switch-vent", () => (go("tunnel"), control("chip-crawl"))))]);
  }
  // the end of the tunnel: into the dark room
  function roomIn() {
    const e = E();
    busy();
    e.place("mops", VENT_ROOM.mopsIn.x, VENT_ROOM.mopsIn.y);
    e.face("mops", 1);
    go("lamp", { vent: "room" });
    control("chip-lamp");
  }
  function lightLamp() {
    const e = E();
    busy();
    go("lit", { lamp: true });
    sfx("key");
    // the room lit, held still a breath before anything can be tapped
    e.queue([wait(ES_PACE.lampHold), e.run(() => (go("wall"), control("chip-wall")))]);
  }
  const DESK_HOLD = 0.5;
  const BITE = 0.35; // (fix 54) seconds his head is down for the bite
  function lookWall() {
    const e = E();
    busy();
    go("walled");
    // (round 7, r5 13:44, q: 133: every close-up here waits for NEXT; a short hold first swallows a second quick tap on
    // the button, so the close-up cannot be passed before it is seen)
    e.queue([wait(DESK_HOLD), ...cutawaySteps("eswall"), ...cutawaySteps("esbeard"), e.run(() => (go("toys"), control("chip-toys")))]);
  }
  function lookToys() {
    const e = E();
    busy();
    go("toyed");
    e.queue([wait(DESK_HOLD), ...cutawaySteps("estoys"), e.run(() => (go("stubs"), control("chip-stubs")))]);
  }
  function lookStubs() {
    const e = E();
    busy();
    go("stubbed");
    e.queue([wait(DESK_HOLD), ...cutawaySteps("esstubs"), ...sayParts("mops", "mops-one-kind"), e.run(() => (go("slip"), control("chip-slip-take")))]);
  }
  function takeSlip() {
    const e = E();
    busy();
    go("slipped");
    // (round 9, fix 54, Brian 2026-11-28: no close-up of the slip, "He should just do a quick bite at it and then carry
    // it out of the vent": his head dips, a chomp, and it is in his mouth at the room's size; he never looks at it)
    e.queue([
      e.run(() => ((L().biteAt = e.time()), sfx("grab"))),
      e.until(() => e.time() - L().biteAt >= BITE),
      e.run(() => ((L().slip = "mops"), e.face("mops", -1))),
      // and goes back the way he came, saying nothing (Brian 2026-11-28: "Mops just grabs the slip with a bite and
      // leaves")
      e.until((dt) => (e.moWalking(true), e.step("mops", VENT_ROOM.mopsIn.x, VENT_ROOM.mopsIn.y, ES_PACE.walk, dt || 0))),
      e.run(crawlOut),
    ]);
  }

  // ---------- beat 49: "You're gumbling again!" ----------
  function crawlOut() {
    const e = E();
    e.moWalking(false);
    e.enterRoom("hangar", "QB");
    e.set("ch1D", true);
    e.set("ch1Night", true);
    e.set("sqPose", "ball");
    e.place("sq", ES_BAY.ventStand.x, ES_BAY.ventStand.y);
    e.set("moPose", "stand");
    e.place("mops", ES_BAY.mopsVent.x, ES_BAY.mopsVent.y);
    e.face("mops", -1);
    go("out", { crawl: { dir: "out", k: 0 }, slip: "mops", vent: "" });
    e.queue([
      e.until((dt) => ((L().crawl.k += (dt || 0) / ES_PACE.crawl), L().crawl.k >= 1)),
      e.run(() => ((L().crawl = null), (L().pose = "stand"), e.set("sqPose", "stand"), e.face("sq", -1))),
      e.run(() =>
        asSquatch("switch-out", () =>
          // (round 7, r5 14:24, q: 133: his worry, now that Mops is out)
          e.queue([...sayParts("sq", "sq-notice", "whisper"), ...sayParts("mops", "mops-mmf"), ...sayParts("sq", "sq-gumbling"), ...sayParts("sq", "sq-get-it", "whisper"), e.run(() => (go("grab"), control("chip-grab")))]),
        ),
      ),
    ]);
  }
  // GRAB · pink slip: from Mops's mouth, gently; folded so the paw print is inside and the pen corner shows
  function grab() {
    const e = E();
    busy();
    go("grabbed", { grabAt: e.time() });
    sfx("grab");
    e.queue([
      e.until(() => e.time() - L().grabAt >= ES_PACE.grab),
      e.run(() => ((L().slip = "paw"), (L().cu = "fold"), (L().foldAt = e.time()))),
      e.until(() => e.time() - L().foldAt >= ES_PACE.fold),
      e.run(() => ((L().cu = ""), (L().folded = true))),
      ...sayParts("mops", "mops-got-it"),
      ...sayParts("sq", "sq-carry"),
      ...planTick("door"),
      e.run(toHallway),
    ]);
  }
  // The crayon plan, small in the corner, gets a crayon tick on one picture (no words: it plays by itself). Round 7
  // (r6 0:54, q: 132): no full-screen pop-up later in the chapter.
  function planTick(id) {
    const e = E();
    return [
      e.run(() => {
        const l = L();
        l.plan = l.plan || { has: { crate: true, ship: true, computer: true, door: true }, ticks: {} };
        Object.assign(l.plan.has, { crate: true, ship: true, computer: true, door: true });
        l.plan.ticks[id] = true;
        Object.assign(l, { cu: "planmini", planAt: e.time() });
        sfx("pickup");
      }),
      e.until(() => e.time() - L().planAt >= ES_PACE.planPop),
      e.run(() => (L().cu = "")),
    ];
  }
  // ---------- beat 50: the office keypad ----------
  // The player walks Squatch back out of the bay to the office door in the hallway, Mops behind him.
  function toHallway() {
    const e = E();
    go("tohall", { route: "office", trail: freshTrail() });
    e.moWalking(true); // (he follows: never solid, see walkTick)
    control("chip-door");
  }
  // TYPE · code: the keypad, close, with the folded slip beside it (its pen corner showing; a tap makes it bigger)
  function openPad() {
    const e = E();
    e.still("sq");
    e.stopWalk && e.stopWalk();
    e.face("sq", 1);
    e.still("mops");
    e.moWalking(false);
    go("pad", { cu: "pad", typed: "", slipBig: false });
    control("chip-code");
  }
  function press(d) {
    const e = E(),
      l = L();
    if (l.cu !== "pad" || l.okAt >= 0 || (l.buzzAt >= 0 && e.time() - l.buzzAt < KEYPAD.buzz)) return;
    if (OFFICE_CODE[l.typed.length] !== d) {
      // a wrong key: a buzz, the screen flashes red and clears; Mops whispers; try again (nothing worse)
      l.typed += d;
      l.buzzAt = e.time();
      sfx("bzzt");
      e.ambient("mops", escapeWords("mops-shh"), "whisper");
      return;
    }
    l.typed += d;
    sfx("key");
    if (l.typed === OFFICE_CODE) {
      l.okAt = e.time();
      busy();
      go("open", { cu: "pad" });
      e.queue([
        e.until(() => e.time() - L().okAt >= KEYPAD.open),
        e.run(() => (Object.assign(L(), { cu: "", door: true }), sfx("open"))),
        e.until((dt) => {
          e.moWalking(true);
          const a = e.step("mops", ES_HALLWAY.doorIn.x - 40, ES_HALLWAY.doorIn.y - 30, ES_PACE.walk, dt || 0);
          return e.step("sq", ES_HALLWAY.doorIn.x, ES_HALLWAY.doorIn.y, ES_PACE.walk, dt || 0) && a;
        }),
        e.run(() => {
          e.moWalking(false);
          e.enterRoom("office", "QB");
          e.set("ch1Night", true);
          e.place("sq", OFFICE.door.x + 20, OFFICE.door.y);
          e.place("mops", OFFICE.door.x - 40, OFFICE.door.y);
          e.face("sq", 1);
          e.set("moPose", "stand");
        }),
        // Mops keeps watch at the door
        e.until((dt) => (e.moWalking(true), e.step("mops", OFFICE.watch.x, OFFICE.watch.y, ES_PACE.walk, dt || 0))),
        e.run(() => (e.moWalking(false), e.face("mops", -1), go("computer", { trail: null }), control("chip-computer"))),
      ]);
    }
  }

  // ---------- beat 51: the manager's office ----------
  // The fun things, each optional and quick (once each).
  function spinChair() {
    const e = E();
    busy();
    L().found.chair = true;
    go("spin", { spinAt: e.time() });
    sfx("hide");
    e.queue([e.until(() => e.time() - L().spinAt >= ES_PACE.spin), e.run(() => (go("computer"), control("chip-computer")))]);
  }
  function lookMug() {
    const e = E();
    busy();
    L().found.mug = true;
    go("mugged");
    e.queue([...cutawaySteps("esmug"), e.run(() => (go("computer"), control("chip-computer")))]);
  }
  function openDrawer() {
    const e = E();
    busy();
    L().found.drawer = true;
    go("drawered");
    sfx("pickup");
    e.queue([...cutawaySteps("esdrawer"), ...sayParts("sq", "sq-no-fizz", "whisper"), ...sayParts("sq", "sq-one-snack"), e.run(() => (go("computer"), control("chip-computer")))]);
  }
  // (round 7, r5 15:01, q: 124) the wall of screens shows the bay; the NO FUR poster makes him gulp.
  // LOOK · screens (and a tap on the wall) opens the feeds. Closing them says the two lines, then back to the computer.
  function lookScreens() {
    const e = E();
    if (L().found.screens) return;
    busy();
    L().found.screens = true;
    go("screened");
    e.face("sq", -1);
    openOfficeFeeds(() => {
      if (!L() || L().step !== "screened") return;
      E().queue([...sayParts("sq", "sq-tv"), ...sayParts("mops", "mops-cameras"), E().run(() => (go("computer"), control("chip-computer")))]);
    });
  }
  function lookPoster() {
    const e = E();
    busy();
    L().found.poster = true;
    go("postered");
    e.queue([e.run(() => (L().gulpAt = e.time())), e.until(() => e.time() - L().gulpAt >= ES_PACE.gulp), e.run(() => (go("computer"), control("chip-computer")))]);
  }
  function lookFrame() {
    const e = E();
    busy();
    L().found.frame = true;
    go("framed");
    e.queue([
      ...cutawaySteps("esframe"),
      // a gulp and one sweat drop; he looks at Mops's back in the doorway (a secret: 2 stars)
      e.run(() => ((L().gulpAt = e.time()), e.face("sq", -1), framePaid || ((framePaid = true), bridge.markEggFound && bridge.markEggFound("poster")), sfx("pickup"))),
      e.until(() => e.time() - L().gulpAt >= ES_PACE.gulp),
      e.run(() => (go("computer"), control("chip-computer"))),
    ]);
  }
  // Once, as he heads for the computer, a robot rolls up to the open door: "Robot! Duck!" (round 7, r6 0:37, q: 133:
  // the robot is seen coming in; its cone shows once it is in the room). Brian's goal spec of 2026-11-29: after the line
  // he comes in on his own (office-robot.js), whether or not Squatch has hidden; hiding is the player's job.
  function duckCall() {
    const e = E();
    busy();
    L().ducked = true;
    L().robotIn = e.time();
    go("duckcall");
    sfx("bleep");
    // (Brian, 2026-11-29: "let's do a second after ganitor says robot duck, and then swatch can duck"): a second after the line the
    // picture zooms in on Squatch for his thought (about 2.5 s, by itself); only then does the robot start, so his time to hide is
    // what it was.
    e.queue([
      ...sayParts("mops", "mops-duck"),
      wait(OFFICE_ZOOM_DELAY),
      ...cutawaySteps("esduck"),
      e.run(() => (go("duck"), startVisit(), control("chip-hide-desk"))),
    ]);
  }
  // ---------- the office robot (office-robot.js; the spec of 2026-11-29) ----------
  // His visit lives in the escape's own state (ch1Escape.officeBot), so a ↺ and the chapter reset clear all of it: his clock,
  // what he has seen, the alarm and the guard.
  function startVisit() {
    L().officeBot = { t: 0, seenT: 0, mark: "", alarm: false, saw: null, guard: null, fan: null };
  }
  // The robot's visit, every frame the player has control (nothing moves while a line or a cutaway is up): his clock, his
  // cone (the fan the drawing and the sight share), the one capture rule when he sees Squatch standing, then out.
  function officeBotTick(l, dt) {
    const e = E(),
      b = l.officeBot;
    if (!b || (l.step !== "duck" && l.step !== "hidden") || e.room() !== "office") return;
    // rolled up in the knee-hole he cannot move (no stick, no tap takes him out; tap() below)
    pinKnee(l);
    if (!e.get("ctrl") || e.current()) return;
    const s = e.pos("sq"),
      k = sqScale("office"),
      hidden = sqHidden();
    b.guard || (b.t += dt);
    const p = botAt(b.t);
    if (!p) return endVisit();
    if (coneShows(p)) {
      b.fan = visibleFan(botCone(p));
      if (!b.alarm && botWatch(b, b.fan, s, k, hidden, dt) === "!") {
        // the FUR alarm and security (bay-watch.js guard, in at the office door): the same rule as every other watcher
        Object.assign(b, { alarm: true, saw: { x: s.x, y: s.y } });
        bridge.alarmSound();
        sfx("bleep");
        b.guard = newGuard(b.saw, OFFICE_ROOM);
      }
    } else ((b.fan = null), (b.seenT = 0), (b.mark = ""));
    if (b.guard) {
      const res = guardTick(b.guard, s, k, hidden, dt);
      if (res === "caught") {
        b.guard = null;
        e.catchSquatch(escapeWords("lockup-cause-office"));
      } else if (res === "lost") {
        b.guard = null;
        b.mark = "";
        e.lostYou(partyLine("note-lost"));
      }
    }
  }
  // Rolled up he stays put: the stick and a tap on the floor are undone every frame (here and again when the picture is drawn,
  // after the older program has moved him), and he stays a ball.
  function pinKnee(l) {
    const e = E();
    if (!l || l.step !== "hidden" || !l.inKnee) return;
    e.still("sq");
    e.stopWalk && e.stopWalk();
    e.set("walkTo", null);
    e.set("sqPose", "ball");
    e.place("sq", OFFICE.kneeAt.x, OFFICE.kneeAt.y);
  }
  // He has gone out: Squatch (if he hid) stands up, and the computer is next.
  function endVisit() {
    const e = E(),
      l = L();
    l.officeBot = null;
    l.inKnee = false;
    if (e.get("sqPose") === "ball") (e.set("sqPose", "stand"), e.place("sq", OFFICE.hide.at.x, OFFICE.hide.at.y));
    go("computer");
    control("chip-computer");
  }
  // Where the robot is drawn this frame: at the door while Mops warns him (no cone yet), then where his visit has him.
  function officeBotNow(l) {
    if (l.step === "duckcall") return { p: { ...BOT.way[0], phase: "door", moving: false }, b: null };
    const b = l.officeBot,
      p = b && botAt(b.t);
    return p ? { p, b } : l.step === "duck" ? { p: { ...BOT.way[0], phase: "door", moving: false }, b: null } : null;
  }
  function drawOfficeRobot(ctx, now, s, ks, t) {
    const e = E(),
      { p, b } = now,
      k = adultPxFor("office") / 47,
      shows = !!b && coneShows(p) && !!b.fan,
      inside = shows && !sqHidden() && fanSees(b.fan, s, ks);
    const out = { x: Math.round(p.x), y: Math.round(p.y), k: +k.toFixed(4), mail: false, cone: shows, phase: p.phase, inside, mark: (b && b.mark) || "", seen: b ? +(b.seenT || 0).toFixed(2) : 0, t: b ? +b.t.toFixed(2) : 0 };
    shows && ((out.fan = drawBotCone(ctx, b.fan, inside)), (out.box = null));
    return {
      out,
      draw: () => {
        e.drawRobot(ctx, p.x, p.y, out.mail, k);
        b && b.mark && drawWatchMark(ctx, p.x + 18, p.y - adultPxFor("office") * 1.25, b.mark, (b.seenT || 0) / SIGHT.register, t);
      },
    };
  }
  // (round 9, fix 55, Brian 2026-11-28: "when the robot comes into the office and Sasquatch has to duck down, his eyes
  // disappear. And that's just kind of weird. Let's just have him turn into the ball."): rolled up, never eyes alone.
  // On the office v3 picture HIDE · desk rolls him into the open knee-hole, where he stays (no stick, no tap moves him)
  // until the robot has gone.
  function hideDesk() {
    const e = E();
    busy();
    e.place("sq", OFFICE.kneeAt.x, OFFICE.kneeAt.y);
    e.still && e.still("sq");
    e.set("sqPose", "ball");
    go("hidden", { inKnee: true });
    sfx("hide");
    control("");
  }
  // (fix 55) the nameplate and the HANG IN THERE poster: optional close-ups, wordless, NEXT to close
  function lookNameplate() {
    const e = E();
    busy();
    L().found.nameplate = true;
    go("named");
    e.queue([...cutawaySteps("esname"), e.run(() => (go("computer"), control("chip-computer")))]);
  }
  function lookHang() {
    const e = E();
    busy();
    L().found.hang = true;
    go("hung");
    e.queue([...cutawaySteps("eshang"), e.run(() => (go("computer"), control("chip-computer")))]);
  }
  // USE · computer (round 7, r5 15:23, q: 124): the Universal Postal Service page. Mops: "You do it. I'll watch the
  // door." Then three pages, one tap each: SCHEDULE A PICKUP; How big?; What's inside?
  function openSite() {
    const e = E();
    // the first time: before he can touch it, a robot comes to the open door
    if (!L().ducked) return duckCall();
    busy();
    e.face("sq", 1);
    // (round 7: Mops says it in the room, over his head, before the page opens: over the page his bubble hid its name)
    go("ghjk", { cu: "", sitePage: 0, siteSize: "" });
    e.queue([...sayParts("mops", "mops-door"), e.run(() => (sfx("key"), go("site", { cu: "site" }), control("chip-computer")))]);
  }
  // A tap on the page (or the big button: the outlined choice) moves it on.
  function siteTap(choice) {
    const l = L();
    if (l.step !== "site" || l.bookAt >= 0) return;
    if (l.sitePage === 0) return void (choice === "schedule" && ((l.sitePage = 1), sfx("key")));
    // (round 9, fix 60: a wrong choice is stamped NO and Mops says why; only BIG, GOAT STUFF and MARS go on)
    if (SITE.wrong[choice]) return wrongPick(choice);
    if (l.sitePage === 1) return void (choice === "size-big" && ((l.siteSize = choice), (l.sitePage = 2), (l.siteNo = {}), sfx("key")));
    if (l.sitePage === 2) return void (choice === "in-goat" && ((l.siteInside = choice), (l.sitePage = 3), (l.siteNo = {}), sfx("key")));
    // (q: 135: then "Where to?": MARS, the one lit choice, books it)
    if (choice === "to-mars") return returnCrate();
  }
  // the big button in the close-up: the outlined choice on each page (BIG, GOAT STUFF, MARS)
  const siteNext = () => siteTap(["schedule", "size-big", "in-goat", "to-mars"][L().sitePage || 0]);
  // A wrong choice (fix 60): the choice shakes and the NO is stamped on it; the page stays up, the NO on it, while Mops
  // says why (it waits for NEXT); then the player picks again on the same page (the outside play check, 2026-11-28: the
  // page closed while he talked and looked as if it needed USE · computer again).
  function wrongPick(choice) {
    const e = E(),
      l = L();
    busy();
    l.siteNo = { ...(l.siteNo || {}), [choice]: e.time() };
    sfx("bzzt");
    go("nope", { cu: "site" });
    e.queue([e.until(() => e.time() - L().siteNo[choice] >= SITE.no.shake), e.run(() => go("notthat", { cu: "site" })), ...sayParts("mops", SITE.wrong[choice]), e.run(() => (go("site", { cu: "site" }), control("chip-computer")))]);
  }
  function returnCrate() {
    const e = E();
    if (L().bookAt >= 0) return;
    busy();
    go("booked", { cu: "site", bookAt: e.time() });
    sfx("pickup");
    e.queue([
      e.until(() => e.time() - L().bookAt >= SITE.booked),
      e.run(() => ((L().labelAt = e.time()), sfx("key"))),
      e.until(() => e.time() - L().labelAt >= ES_PACE.label),
      e.run(() => (go("label"), control("chip-label"))),
    ]);
  }
  function takeLabel() {
    const e = E();
    busy();
    go("labeled", { cu: "", label: true });
    sfx("grab");
    e.queue([
      ...planTick("computer"),
      e.run(() => (L().heartsAt = e.time())),
      ...sayParts("sq", "sq-going"),
      ...sayParts("mops", "mops-going"),
      e.run(() => (L().heartsAt = -1)),
      e.run(toBar),
    ]);
  }
  // ---------- beat 52: all the snacks, and one secret ----------
  // The player walks Squatch out of the office, through the hallway, to the party hall's snack bar; Mops behind him.
  function toBar() {
    const e = E();
    go("tobar", { route: "bar", trail: freshTrail(), door: true });
    e.moWalking(true); // (he follows: never solid, see walkTick)
    control("chip-bar");
  }
  // behind the counter: Mops breaks his own one-snack rule
  function atBar() {
    const e = E();
    busy();
    e.face("sq", -1);
    go("atbar");
    // (R6, outside play review 2026-11-28: Mops's walk down to the aisle passed through Squatch standing in the strip by
    // the hallway door, his feet inside Squatch's: Squatch steps left out of his way first, still in the strip)
    const s = e.pos("sq"),
      aside = ES_BAR.mops.x - ES_BAR.aside;
    e.queue([
      ...(s.x > aside ? [e.until((dt) => e.step("sq", aside, s.y, ES_PACE.walk, dt || 0)), e.run(() => (e.still("sq"), e.face("sq", 1)))] : []),
      // (into the aisle from its top, not round the counter's far side past him)
      e.until((dt) => (e.moWalking(true), e.step("mops", ES_BAR.top.x, ES_BAR.top.y, ES_PACE.walk, dt || 0))),
      e.until((dt) => (e.moWalking(true), e.step("mops", ES_BAR.mops.x, ES_BAR.mops.y, ES_PACE.walk, dt || 0))),
      e.run(() => (e.moWalking(false), e.still("mops"), e.face("mops", 1))),
      ...sayParts("mops", "mops-long"),
      ...sayParts("mops", "mops-all"),
      e.run(() => (go("snacks", { cu: "snacks" }), control("chip-snacks"))),
    ]);
  }
  function takeSnack(i) {
    const l = L(),
      s = l.snacks;
    if (s.carry || s.gone[i]) return;
    // his last snack cake is kept for the Guardians' plate: the bag takes the others
    const cake = SNACKS.kinds.lastIndexOf("cake");
    if (l.step === "snacks" && i === cake) i = SNACKS.kinds.findIndex((_, j) => j !== cake && !s.gone[j]);
    if (l.step === "food") i = cake;
    if (i < 0 || s.gone[i]) return;
    s.carry = { i, k: 0, to: l.step === "food" ? "plate" : "bag" };
  }
  // (r6 1:22: over the counter close-up his bubble comes from his paw at the bottom, not from where he stands in the
  // hall: while he talks there he is taken off the hall's floor, so the bubble's tail goes to speakerAt, then put back)
  function atPaw(lines) {
    const e = E(),
      keep = { ...e.pos("sq") };
    return [e.run(() => e.place("sq", -400, -400)), ...lines(), e.run(() => e.place("sq", keep.x, keep.y))];
  }
  function snackTick(l, dt) {
    const e = E(),
      s = l.snacks,
      c = s.carry;
    if (!c) return;
    c.k += dt / SNACKS.carry;
    if (c.k < 1) return;
    s.carry = null;
    s.gone[c.i] = 1;
    c.to === "plate" ? s.onPlate.push(c.i) : s.bag++;
    sfx("hide");
    if (l.step === "snacks" && s.bag >= SNACKS.forBag) {
      busy();
      go("guardians");
      e.queue([...atPaw(() => [...sayParts("sq", "sq-what-guardians"), ...sayParts("sq", "sq-leave-food")]), e.run(() => ((L().snacks.plate = true), go("food"), control("chip-food")))]);
    } else if (l.step === "food") {
      // his last snack cake on their plate: "Their favorite. I think."; Mops says nothing, one heart
      busy();
      go("favorite");
      e.queue([...atPaw(() => sayParts("sq", "sq-favorite")), e.run(() => go("hearts", { cu: "", heartsAt: e.time() })), e.until(() => e.time() - L().heartsAt >= ES_PACE.hearts), e.run(toHome)]);
    }
  }
  // home: the player walks him there
  function toHome() {
    const e = E();
    go("gohome", { route: "homeN", trail: freshTrail(), heartsAt: -1 });
    e.moWalking(true); // (he follows: never solid, see walkTick)
    control("chip-home-night");
  }
  function arriveNight(d) {
    const e = E();
    throughDoor(d);
    busy();
    go("arrive");
    e.queue([
      // Mops goes over by the TV, his back to the closet
      e.until((dt) => (e.moWalking(true), e.step("mops", ES_HOME.mopsNight.x, ES_HOME.mopsNight.y, ES_PACE.walk, dt || 0))),
      e.run(() => (e.moWalking(false), e.face("mops", 1), go("closet"), control("chip-slip"))),
    ]);
  }
  function openCloset() {
    const e = E();
    e.still("sq");
    e.stopWalk && e.stopWalk();
    e.face("sq", -1);
    e.set("wardrobe", "open");
    sfx("pickup");
    go("box");
    control("chip-slip");
  }
  function putIn() {
    const e = E();
    busy();
    go("boxview");
    e.queue([
      ...cutawaySteps("esbox"),
      ...sayParts("sq", "sq-never", "whisper"),
      e.run(() => {
        L().slip = "box";
        e.set("wardrobe", "closed");
        go("bed");
      }),
      ...sayParts("mops", "mops-big-day"),
      // their song, back (it was missing on the night of the fight)
      ...sayParts("sq", "sq-sing"),
      e.run(() => (record.sounds.push("mops-bleat"), bridge.playSoundPick("mops-bleat"))),
      ...sayParts("mops", "mops-sing"),
      e.until((dt) => e.step("sq", ES_HOME.bedFoot.x, ES_HOME.bedFoot.y, ES_PACE.walk, dt || 0)),
      // (round 9, fix 61: the last night tucks him in like the other nights: he lies down, Mops steps in and pulls the
      // blanket up, then steps back. Brian: "the last night that Squatch goes to bed, it doesn't do the blanket thing")
      e.run(() => {
        e.set("sqPose", "lie");
        e.place("sq", ES_HOME.bed.x, ES_HOME.bed.y);
        L().bed = { cover: 0 };
        L().t0 = 0;
      }),
      e.until((dt) => (e.moWalking(true), e.step("mops", BEDTIME_SPOTS.tuck.x, BEDTIME_SPOTS.tuck.y, ES_PACE.walk, dt || 0))),
      e.run(() => (e.moWalking(false), e.face("mops", -1), sfx("grab"))),
      e.until((dt) => (L().bed.cover = Math.min(1, L().bed.cover + (dt || 0) / ES_PACE.tuck)) >= 1),
      e.until((dt) => (e.moWalking(true), e.step("mops", BEDTIME_SPOTS.mops.x, BEDTIME_SPOTS.mops.y, ES_PACE.walk, dt || 0))),
      // the note he wrote in the vent goes into the Guardian Box for Squatch to find (Brian 2026-12-05): a wordless picture
      // that plays by itself, so what he finds in the morning has its cause
      ...cutawaySteps("esnotebox"),
      e.run(() => (e.moWalking(false), e.still("mops"), sfx("snore"), (L().t0 = 0))),
      wait(ES_PACE.lie * 2),
      e.run(handOff),
    ]);
  }
  function handOff() {
    const e = E();
    L().step = "done";
    record.steps.push("done");
    e.set("sqPose", "stand");
    chip("");
    // beat 53: pickup day (pickup.js)
    const pk = bridge.beat("ch1-pickup");
    pk ? pk.start() : e.chapterEnd();
  }

  // True on a walk between rooms the player walks himself (the hall's walls and solids are then the escape's).
  const routeOf = (l) => ({ home: ROUTE_HOME, office: ROUTE_OFFICE, bar: ROUTE_BAR, homeN: ROUTE_HOME_NIGHT })[l.route] || ROUTE_VENT;
  const walking = (l) => ["walkhome", "sneak", "tohall", "tobar", "gohome"].includes(l.step);
  // In the hall the escape keeps the lunch sneak's solids and floor for the whole bar visit, not only the walks: in
  // between (Mops's walk into the aisle, the snacks) the older program's hall came back with its own solids, among them
  // a person box at (900, 340) from the old Chapter 1 hall scenes that nobody draws now, right at the aisle's top
  // (the combine's kid-play: "mops in 874,326,926,350 at 893,333 (es-tobar)"; R6 had read that box as Squatch's feet).
  const inHall = (l) => walking(l) || ["atbar", "snacks", "guardians", "food", "favorite", "hearts"].includes(l.step);
  const WALK_CHIP = Object.freeze({ walkhome: "chip-home", sneak: "chip-sneak", tohall: "chip-door", tobar: "chip-bar", gohome: "chip-home-night" });

  // ---------- every frame ----------
  function tick(dt) {
    const l = live(),
      e = E();
    if (!l) {
      // the escape ended (a chapter reset, or beat 53) while the stick drove Mops: it drives Squatch again
      if (driving && e) ((driving = ""), e.playAs("squatch"));
      mopView && mopoffClose(); // (the Mop-Off's cutaway ends with the escape: a chapter reset)
      return;
    }
    dt = dt || 0;
    const free = e.get("ctrl") && !e.current();
    // Mops walking, for his legs (the escape draws him in the rooms it owns)
    const m = e.pos("mops");
    moMoving = !!lastMops && Math.hypot(m.x - lastMops.x, m.y - lastMops.y) > 0.3;
    lastMops = m;
    // the player is Mops, mopping: his head down and his beard on the floor while he walks (44a, 44b)
    l.mopping = free && moMoving && l.step === "mop";
    if (free && l.step === "mop" && mopCalm(l.floor, beardAt(m.x, m.y, m.f), e.time()) >= MOP_CALM.patches.length) robotsIn();
    if (l.step === "mopoff") mopoffTick(l, dt);
    else if (mopView) mopoffClose();
    if (free && walking(l)) walkTick(l, dt);

    ventTick(l, dt);
    // 47: at the vent, with nothing after him, Mops comes over and goes in
    if (free && l.step === "sneak" && e.room() === "hangar" && l.pose === "stand" && atVent() && l.robot && l.robot.phase === "patrol" && !l.guard) toVent();
    // 52: behind the snack counter
    // (round 7, r5 15:47, q: 133: the goal is home; passing the snack bar on the way in, Mops stops him)
    if (free && l.step === "tobar" && e.room() === "hall") atBar();
    // 48: in the room, the toy bin and the grille make a wall on his left (nobody walks over anything)
    if (e.room() === "duct" && l.vent === "room" && m.x < VENT_ROOM.wallX) e.place("mops", VENT_ROOM.wallX, m.y);
    // 48: the end of the tunnel
    if (free && l.step === "tunnel" && m.x >= VENT_TUNNEL.end) roomIn();
    if (l.robot && e.room() === "hangar" && l.robot.phase !== "asleep") robotTick(l, dt);
    // 51: the office robot's visit (office-robot.js)
    l.officeBot && officeBotTick(l, dt);
    // the penned robot, and on the way back the janitor, in the hallway (hallway-pen.js): their clocks, their cones, then the one
    // capture rule (the alarm, then the LOCKUP card naming who saw him)
    // a retry after a catch (the LOCKUP card is gone and he has control again): the pen starts over, its rhythm from its start
    if (l.pen && l.pen.caught && free) l.pen = null;
    if (l.pen && e.room() !== "passage") l.pen.away = true;
    if (PEN.steps.includes(l.step) && e.room() === "passage" && !(l.pen && l.pen.caught)) {
      const h = (l.pen = l.pen || newHallPen()),
        jan = PEN.backSteps.includes(l.step);
      // each walk back begins with the clock at the gap's start (a walk straight in is the window). Only when he has just come in
      // from another room (the robot is out of sight): never a jump of the robot in front of him.
      if (jan && h.sync !== l.step) {
        h.away && ((h.t = PEN.start), (h.j = 0));
        h.sync = l.step;
        h.away = false;
      }
      penTick(h, dt, () => sfx("bleep"), jan);
      if (jan && free && !h.said && h.j >= PEN.janitor.sayAfter) ((h.said = true), (h.sayT = h.j), e.ambient(PEN.janitor.who, escapeWords(PEN.janitor.line), "ear"));
      if (jan && free && h.said && !h.said2 && h.j >= (h.sayT || PEN.janitor.sayAfter) + PEN.janitor.gap2) ((h.said2 = true), e.ambient(PEN.janitor.who, escapeWords(PEN.janitor.line2), "ear"));
      const size = { half: SIGHT.half, len: SIGHT.len },
        sq = e.pos("sq"),
        ks = sqScale("passage");
      [
        [penRobotCone(h, coneFrom, size, adultPxFor("passage") / ROBOT_UNITS.tall), h.rw, "robot"],
        [jan ? janitorCone(h, coneFrom, size, lookAt) : null, h.jw, "guard"],
      ].forEach(([c, w, who]) => {
        if (!(free && c)) return void (w.seenT = 0);
        if (penWatch(w, c, sq, ks, sqHidden(), dt) === "!" && !h.caught) {
          h.caught = who;
          bridge.alarmSound();
          e.catchSquatch(hallCause(who));
        }
      });
    }
    // 52: the tiny vacuum on the walk home from the bar (night-vacuum.js, as on night one's walk back through the hallway):
    // its slanted line across the hall, the beep and spin at each end; its cone (the shared one) on him, it beeps and spins
    // at him, and after the shared time the one capture rule (the alarm, the LOCKUP card: "A robot saw him.")
    if (l.vacuum && l.vacuum.caught && free) l.vacuum = null; // (a retry after a catch: it starts over, from the middle of its line)
    if (l.step === "gohome" && e.room() === "hall" && !(l.vacuum && l.vacuum.caught)) {
      const v = (l.vacuum = l.vacuum || newNightVacuum(ES_HALL_VACUUM)),
        c = nightVacuumCone(v, coneFrom, { half: SIGHT.half, len: SIGHT.len }),
        sees = free && !sqHidden() && !!c && coneOnFloor(c, e.pos("sq"), sqScale("hall"));
      nightVacuumTick(v, dt, sees) && sfx("bleep");
      if (v.ready) {
        v.caught = true;
        bridge.alarmSound();
        e.catchSquatch(hallCause("robot"));
      }
    }
    // the guard walks while the player has control (as the older program's security did: it waits for a line)
    if (l.guard && e.room() === "hangar" && free) guardFrame(l, dt);
    // Steering steps him out of a ball (as in the lunch sneak).
    if (free && l.pose === "ball" && (l.step === "ball" || PEN.steps.includes(l.step)) && e.steering()) {
      l.pose = "stand";
      e.set("sqPose", "stand");
    }
    // rolled up at the vent with nothing after him: the robot ends its rounds and docks in the mail room (it rolls past
    // him, not near enough to notice a ball), then the picture goes inside the vent
    if (l.step === "ball" && free && l.pose === "ball" && atVent() && l.robot && l.robot.phase === "patrol" && !l.guard) {
      busy();
      go("rolled");
      l.sneakQ || (bridge.awardSneak && bridge.awardSneak("escape")); // the escape-week sneak crossed unseen
      const r = l.robot;
      Object.assign(r, { phase: "dock", t: 0, route: [{ x: Math.max(r.x, ES_BAY.patrol.x0), y: ES_BAY.patrol.y }, ...ES_BAY.toDock].map((q) => ({ ...q })) });
    }
    if (l.step === "rolled" && l.robot && l.robot.phase === "asleep" && (l.t0 += dt) >= ES_PACE.ballWait) inside();
    // a close-up is open: he stays where he is (the stick does not walk him off behind it)
    if (l.cu && free) e.still("sq");
    if (l.step === "food" || l.step === "snacks") snackTick(l, dt);
    // a wrong try on the keypad: after the buzz the screen clears
    if (l.cu === "pad" && l.buzzAt >= 0 && e.time() - l.buzzAt >= KEYPAD.buzz) ((l.buzzAt = -1), (l.typed = ""));
  }

  // ---------- spots ----------
  function spot(id, wordsId, place, thing, f) {
    const [verb, cap] = escapeWords(wordsId).split(" · ");
    return { id, verb, cap, who: "sq", ...place, at: thing ? [(thing.x0 + thing.x1) / 2, thing.y0] : undefined, thing, f };
  }
  const slipBox = () => ({ x0: VENT_ROOM.slip.x - 58, y0: VENT_ROOM.slip.y - 60, x1: VENT_ROOM.slip.x + 58, y1: VENT_ROOM.slip.y + 4 });
  const mouthBox = () => {
    const m = E().pos("mops"),
      k = moScale("hangar");
    return { x0: m.x - 34 * k, x1: m.x + 4 * k, y0: m.y - 44 * k, y1: m.y - 18 * k };
  };
  function spots() {
    const l = live(),
      e = E();
    if (!l || !e.get("ctrl")) return [];
    // in a close-up the big button does the next thing too (for a keyboard, or a kid who presses it): the site's big
    // button, the next snack (TAKE · snack, then LEAVE · food); the keypad takes the keyboard's digits
    if (l.cu) {
      const s = e.pos("sq"),
        left = SNACKS.kinds.findIndex((_, i) => !l.snacks.gone[i]),
        hot = (id, wordsId, f) => [{ id, verb: escapeWords(wordsId).split(" · ")[0], cap: escapeWords(wordsId).split(" · ")[1], who: "sq", hot: true, x: s.x, y: s.y, r: 40, f }];
      if (l.step === "site") return hot("es-site", "button-computer", siteNext);
      if (l.step === "label") return hot("es-label", "button-label", takeLabel);
      if (l.step === "drawplan" && l.cu === "plan") return hot("es-desk", "button-draw", drawPlanStep); // (round 7, q: 132: the next picture)
      if (l.step === "snacks" && left >= 0 && !l.snacks.carry) return hot("es-snack", "button-snack", () => takeSnack(left));
      if (l.step === "food" && left >= 0 && !l.snacks.carry) return hot("es-food", "button-food", () => takeSnack(left));
      return [];
    }
    // Where to walk next, with no button (walking there is the action; the playthrough robot stands there too): the
    // next dirty patch or cell under his beard (44a, 44b), the next doorway on a walk between rooms (44d, 47)
    const m = e.pos("mops"),
      f = m.f || 1,
      walkSpot = (id, who, p, r) => ({ id, who, x: p.x, y: p.y, r });
    if (l.step === "mop") {
      const p = MOP_CALM.patches.find((_, i) => !l.floor.calm[i]);
      if (p) return [walkSpot("es-patch", "mo", { x: p.x - 24 * f, y: p.y }, MOP_CALM.r)];
    }
    if (l.step === "mopoff") {
      const cells = goatCells(),
        c = cells.find((q) => l.floor.dirt[q.id] > 0 && q.id !== l.floor.last) || cells.find((q) => q.id !== l.floor.last);
      // (fixer 2 (h): the spot is the whole cell, where his feet stand to mop it, not a 14 px circle)
      return [{ ...walkSpot("es-cell", "mo", { x: (c.x0 + c.x1) / 2 - 24 * f, y: (c.y0 + c.y1) / 2 }, 14), box: { x0: c.x0 - 24 * f, x1: c.x1 - 24 * f, y0: c.y0, y1: c.y1 } }];
    }
    // 47: in the bay, the vent is where he is going; 48: the tunnel's far end
    if (l.step === "sneak" && e.room() === "hangar" && l.pose === "stand" && !l.guard && !(l.robot && l.robot.phase !== "patrol")) return [walkSpot("es-vent", "sq", ES_BAY.ventStand, ES_BAY.ventReach)]; // (its trigger's own reach, atVent)
    // (fixer 2 (h): the tunnel's far end, all of it past VENT_TUNNEL.end, as the tick's trigger; doorways: their box,
    // as doorAt; not 16 to 20 px circles)
    if (l.step === "tunnel") return [{ ...walkSpot("es-tunnel", "mo", { x: VENT_TUNNEL.end + 24, y: VENT_TUNNEL.y }, 16), box: { x0: VENT_TUNNEL.end, x1: VENT_TUNNEL.end + 60, y0: VENT_TUNNEL.top, y1: VENT_TUNNEL.floor } }];
    const door = walking(l) && doorTo(e.room(), routeOf(l)[e.room()]);
    const doorSpot = door ? [{ ...walkSpot("es-door", driving === "mops" ? "mo" : "sq", { x: (door.box.x0 + door.box.x1) / 2, y: (door.box.y0 + door.box.y1) / 2 }, 20), box: door.box }] : [];
    // 45a, 45b: SHOW · brochure where he stands; LOOK · crate; LOOK · calendar
    if (l.step === "show") {
      const s = e.pos("sq"),
        [verb, cap] = escapeWords("button-show").split(" · ");
      return [{ id: "es-show", verb, cap, who: "sq", hot: true, x: s.x, y: s.y, r: 40, at: [s.x, s.y - 70], f: showBrochure }];
    }
    if (l.step === "crate") return [spot("es-crate", "button-crate", { x: ES_HOME.crateAt.x, y: ES_HOME.crateAt.y, r: 90 }, ES_HOME.crate, lookCrate)];
    if (l.step === "drawplan") return [spot("es-desk", "button-draw", { x: ES_HOME.desk.x, y: ES_HOME.desk.y, r: ES_HOME.desk.r }, ES_HOME.desk.box, drawPlanStep)];
    if (l.step === "cal") return [spot("es-cal", "button-calendar", { x: ES_HOME.calAt.x, y: ES_HOME.calAt.y, r: 60 }, ES_HOME.calendar, lookCalendar)];
    // 44d: his own Employee of the Month photo in the hallway, optional, once
    if (doorSpot.length) return [...doorSpot, ...penBallSpot(l, e)];
    if (l.step === "sneak" && e.room() === "hangar" && l.pose === "stand" && (l.guard || (l.robot && l.robot.phase !== "patrol"))) {
      const s = e.pos("sq"),
        [verb, cap] = escapeWords("button-ball").split(" · ");
      return [{ id: "es-ball-any", verb, cap, who: "sq", hot: true, x: s.x, y: s.y, r: 40, at: [s.x, s.y - 70], f: rollUp }];
    }
    // 48: the vent's things, one at a time, each where Mops stands to reach it
    const at = VENT_ROOM.at,
      vent = (id, wordsId, x, thing, f) => ({ ...spot(id, wordsId, { x, y: at.y, r: at.r }, thing, f), who: "mo" });
    if (l.step === "lamp") return [vent("es-lamp", "button-lamp", at.lamp, VENT_ROOM.lamp, lightLamp)];
    if (l.step === "wall") return [vent("es-wall", "button-wall", at.wall, VENT_ROOM.wall, lookWall)];
    if (l.step === "toys") return [vent("es-toys", "button-toys", at.toys, VENT_ROOM.toys, lookToys)];
    if (l.step === "stubs") return [vent("es-stubs", "button-stubs", at.stubs, VENT_ROOM.stubs, lookStubs)];
    if (l.step === "slip") return [vent("es-slip", "button-slip-take", at.slip, slipBox(), takeSlip)];
    if (l.step === "ball" && l.pose === "stand") {
      const s = e.pos("sq"),
        [verb, cap] = escapeWords("button-ball").split(" · ");
      // ROLL · ball by the vent (the goal: its outline, goal-targets.js "hangar:es-ball"); while the robot is after him
      // or a guard is out, wherever he stands (C20), so he can always hide
      if (l.guard || (l.robot && l.robot.phase !== "patrol")) return [{ id: "es-ball-any", verb, cap, who: "sq", hot: true, x: s.x, y: s.y, r: 40, at: [s.x, s.y - 70], f: rollUp }];
      return [{ id: "es-ball", verb, cap, who: "sq", x: ES_BAY.ventStand.x, y: ES_BAY.ventStand.y, r: ES_BAY.ventReach, at: [ES_BAY.ventStand.x, ES_BAY.ventStand.y - 70], thing: ES_BAY.vent, f: rollUp }];
    }
    if (l.step === "grab" && e.room() === "hangar") {
      const m = e.pos("mops");
      return [spot("es-grab", "button-grab", { x: m.x + 30, y: m.y, r: 90 }, mouthBox(), grab)];
    }
    // 50: TYPE · code at the keypad by the office door
    if (l.step === "tohall" && e.room() === "passage") return [spot("es-pad", "button-code", { x: ES_HALLWAY.sq.x, y: ES_HALLWAY.sq.y, r: 70 }, keypadNear(E().pos("sq")) ? ES_HALLWAY.keypad : ES_HALLWAY.door, openPad), ...penBallSpot(l, e)]; // (the goal first: at the keypad the code wins over the ball, as the ball rule has it)
    // 51: the computer (the goal), and the fun things, each once
    if (l.step === "duck" && e.room() === "office") {
      return [spot("es-hide", "button-hide-desk", { x: OFFICE.hide.at.x, y: OFFICE.hide.at.y, r: 70 }, OFFICE.knee, hideDesk)];
    }
    if (l.step === "computer" && e.room() === "office") {
      const O = OFFICE,
        fun = [
          ["screens", "button-screens", lookScreens],
          ["poster", "button-poster", lookPoster],
          ["chair", "button-chair", spinChair],
          ["mug", "button-mug", lookMug],
          ["drawer", "button-drawer", openDrawer],
          ["frame", "button-frame", lookFrame],
          ["nameplate", "button-nameplate", lookNameplate],
          ["hang", "button-hang", lookHang],
        ]
          .filter(([id]) => !l.found[id])
          .map(([id, w, f]) => ({ ...spot("es-" + id, w, { x: O[id].at.x, y: O[id].at.y, r: O.r }, id === "nameplate" ? O[id].thingV3 : O[id].thing, f), extra: true }));
      return [spot("es-computer", "button-computer", { x: O.sq.x, y: O.sq.y, r: 90 }, O.monitor, openSite), ...fun];
    }
    if (l.step === "closet" && e.room() === "closet") return [spot("es-closet", "button-closet", { x: ES_HOME.closet.x, y: ES_HOME.closet.y, r: 90 }, ES_HOME.wardrobe, openCloset)];
    if (l.step === "box" && e.room() === "closet") return [spot("es-box", "button-box", { x: ES_HOME.closet.x, y: ES_HOME.closet.y, r: 90 }, MORNING_THINGS.boxIn, putIn)];
    return [];
  }

  // ---------- drawing ----------
  // Squatch and Mops in a room the escape draws itself (the bay, the vent), at that room's size.
  function people(ctx, l, room) {
    const e = E(),
      t = e.time(),
      s = e.pos("sq"),
      m = e.pos("mops"),
      ks = sqScale(room),
      km = moScale(room);
    const list = [];
    if (e.get("moPose") !== "hidden" && !l.crawl)
      list.push({ y: m.y, f: () => (e.drawMopsOn(ctx, m.x, m.y, km, { f: m.f || 1, walk: l.mopping || moMoving ? t * 8 : 0, headDown: !!l.mopping, sweep: l.mopping ? Math.sin(t * 6) * 4 : 0 }), mopsSlip(ctx, l, m, km)) });
    if (room === "hangar" && e.get("sqPose") !== "hidden" && s.x > -100) {
      // rolled up: the L2 ball sitting on the floor, its shadow under it (on the floor, in front of the wall)
      if (l.pose === "ball" || e.get("sqPose") === "ball") list.push({ y: s.y, f: () => (ballShadow(ctx, s.x, s.y), e.ball.drawOn(ctx, s.x, s.y - 16, 1)) });
      else list.push({ y: s.y, f: () => (e.drawSquatch(ctx, s.x, s.y, ks, { f: s.f || 1, walk: e.walkPhase() }), pawSlip(ctx, l, s, ks)) });
    }
    // (and what other modules put in this room's back-to-front list: room-model.js depthItems, round 9)
    for (const q of depthItems([], null, null, ctx)) list.push({ y: q.y, f: () => q.d() });
    room === "hangar" && list.push(...bayDepthItems(ctx, e.get("ch1Night") ? pics.night : pics.day)); // the picture's plant and bin over whoever is behind them
    list.sort((a, b) => a.y - b.y).forEach((p) => p.f());
  }
  // The box of someone's head as the room draws them (the same as the older program's bubbles use: 60-frame-draw.js
  // speakerHead), for placing a thought above it.
  function headBox(who) {
    const e = E(),
      room = e.room();
    if (who === "mops") {
      const m = e.pos("mops"),
        q = moScale(room),
        hx = m.x + 14 * q * (m.f || 1);
      return { x: hx - 22 * q, y: m.y - 82 * q, w: 44 * q, h: 40 * q };
    }
    const s = e.pos("sq"),
      q = sqScale(room);
    return { x: s.x - 20 * q, y: s.y - 78 * q, w: 40 * q, h: 36 * q };
  }
  // The ball's shadow on the floor (so it sits on the floor, not in the wall behind it).
  function ballShadow(ctx, x, y) {
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(x, y + 1, 24, 7, 0, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(20,24,36,.35)";
    ctx.fill();
    ctx.restore();
    shadowAt = { x, y };
  }
  // The slip in his paw, in the rooms the older program draws him in, right after him in the room's back-to-front list
  // (room-model.js addDepthSource; round 9, Brian's photo of "Squatch: hide the pink slip": Squatch behind Mops, the slip
  // he holds drawn over Mops).
  const HELD_ROOMS = ["closet", "passage"];
  function slipHeld(room, ctx) {
    const l = L(),
      e = E();
    if (!l || !ctx || !HELD_ROOMS.includes(room) || (room === "closet" && l.step === "bed") || e.get("sqPose") !== "stand") return [];
    if (l.slip !== "paw" || l.cu) return [];
    const s = e.pos("sq");
    return [{ y: s.y + HELD, d: () => pawSlip(ctx, l, s, sqScale(room)) }];
  }
  bridge.addDepthSource && bridge.addDepthSource(slipHeld);
  // The slip in Mops's mouth, and in Squatch's paw.
  function mopsSlip(ctx, l, m, k) {
    if (l.slip !== "mops") return;
    const f = m.f || 1;
    drawSlipSmall(ctx, m.x + f * 22 * k, m.y - 30 * k, Math.max(0.9, k * 0.7), 0.3 * f);
  }
  function pawSlip(ctx, l, s, k) {
    if (l.slip !== "paw" || l.cu) return;
    const p = sqPawAt(s.x, s.y, s.f || 1, k);
    drawSlipSmall(ctx, p.x, p.y + 4, Math.max(0.9, k * 0.6), 0.1);
  }
  // The robots in the bay by day, where each is now (44b, 44c).
  function botsNow(l) {
    const e = E(),
      M = MOPOFF,
      wait = M.robotLanes.map((y, i) => ({ x: M.line - 40 - i * 10, y }));
    if (l.step === "sides") {
      const k = Math.min(1, (e.time() - l.zipAt) / M.zip),
        at = wait.map((w, i) => ({ x: 980 + (w.x - 980) * k + i * 30 * (1 - k), y: w.y }));
      // the first one paints the line down the floor
      k >= 1 && l.paint < 1 && (at[0] = { x: M.line, y: M.floor.y0 + (M.floor.y1 - M.floor.y0) * l.paint });
      return at;
    }
    if (l.step === "mopoff") return wait; // (the contest itself is the cutaway: mopoff-game.js)
    if (l.step === "buzzer" || l.step === "star") return robotsAt(M.robotsDone);
    if (l.step === "news") return [...NEWS.bots, wait[2]];
    // after the talk they stay where they stood, then roll out through the bay's left door (Brian, 2026-11-28: "all the robots and stuff disappear")
    if (l.step === "homeward") {
      const out = robotsExit([...NEWS.bots, wait[2]], Math.min(1, (e.time() - l.homeAt) / MOPOFF.exit.dur));
      return out.every((b) => b.gone) ? [] : out;
    }
    return [];
  }
  function drawBay(ctx, l) {
    const e = E(),
      t = e.time(),
      night = !!e.get("ch1Night"),
      p = night ? pics.night : pics.day;
    // (with the security camera Isfred had put up on Day 2: round 7, q: 123, bay-camera.js)
    p && p.complete && p.naturalWidth ? ctx.drawImage(withCameraLayer(night ? "delivery-night" : "delivery-noship", p), 0, 0, 960, 640) : ((ctx.fillStyle = "#8a8fa0"), ctx.fillRect(0, 0, 960, 640));
    night && noteNightPicture("hangar"); // (the bay's night look is its locked night picture)
    drawBayVentPull(ctx, t); // the floor vent pulls air in; the big wall vent shows no swirl (Brian 2026-11-28; vent-pull.js)
    const out = { room: "hangar", night };
    // his fur drifting into the floor vent (party-vent.js ventTufts; the drawn tufts are read by the tests)
    out.tufts = ventTufts(l.furVent || {}, BAY_VENT.floor);
    for (const tf of out.tufts) drawTuft(ctx, tf.x, tf.y, tf.s, tf.rot);
    // the grille swung open while Mops goes in or comes out; him, half in the dark hole
    if (l.crawl) {
      drawOpenVent(ctx, ES_BAY.vent);
      const v = ES_BAY.vent,
        k = l.crawl.dir === "in" ? l.crawl.k : 1 - l.crawl.k,
        km = moScale("hangar"),
        x = ES_BAY.mopsVent.x + (((v.x0 + v.x1) / 2) - ES_BAY.mopsVent.x) * k,
        y = ES_BAY.mopsVent.y + (v.y1 - 8 - ES_BAY.mopsVent.y) * k;
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, k > 0.6 ? 0 : 0, 960, k > 0.6 ? v.y1 : 640);
      ctx.clip();
      e.drawMopsOn(ctx, x, y, km * (1 - k * 0.25), { f: 1, walk: t * 10 });
      mopsSlip(ctx, l, { x, y, f: 1 }, km);
      ctx.restore();
      out.crawl = +k.toFixed(2);
    }
    // 44a and 44b: the floor he mops (escape-mopoff.js), the robots, the two bars
    if (l.floor && (l.step === "mopin" || l.step === "mop")) {
      out.floor = drawCalmFloor(ctx, l.floor, t);
      const next = MOP_CALM.patches.find((_, i) => !l.floor.calm[i]);
      next && e.get("ctrl") && !e.current() && markPatch(ctx, next, t);
    } else if (l.floor && !night && ["sides", "mopoff", "buzzer", "star", "news", "homeward", "walkhome"].includes(l.step)) {
      // the floor stays as the buzzer left it until he leaves the bay (Brian, 2026-11-28: "all their mess disappears, which is a bit odd")
      const fade = l.step === "buzzer" || l.step === "star" || l.step === "news" || l.step === "homeward" || l.step === "walkhome" ? Math.max(0, 1 - (t - (l.buzzAt == null ? t - 9 : l.buzzAt)) / MOPOFF.fade) : 1;
      out.floor = drawMopFloor(ctx, l.floor, { ct: l.step === "sides" ? 0 : l.ct, paint: l.paint, fade, flash: Math.max(0, 1 - (t - (l.bumpAt || -9)) / 0.35) }, t);
    }
    // (round 7, r5 10:24: his bucket beside his side, suds in it, and soap swishes under his beard as he scrubs)
    if (l.floor && !night && ["mopin", "mop", "sides", "mopoff", "buzzer", "news", "homeward", "walkhome"].includes(l.step)) {
      const Bk = MOPOFF.bucket;
      drawMopBucketBack(ctx, Bk.cx, Bk.floor, Bk.k);
      drawMopBucketFront(ctx, Bk.cx, Bk.floor, Bk.k, { water: true });
      drawBucketSuds(ctx, Bk, t);
      out.bucket = true;
      const m = e.pos("mops");
      if (moMoving && l.step === "mop") {
        const bd = beardAt(m.x, m.y, m.f);
        drawScrub(ctx, bd.x, bd.y, t);
        out.scrub = true;
      }
    }
    const bots = botsNow(l);
    // robots always show their cones (they are not looking for anyone by day)
    bots.forEach((b, i) => {
      const c = coneFrom("es-bot" + i, b.x, b.y, (b.f || -1) > 0 ? 0 : Math.PI, { half: SIGHT.half, len: SIGHT.len * 0.6 });
      drawWatchCone(ctx, c, false);
      e.drawRobot(ctx, b.x, b.y, false, adultPxFor("hangar") / 47);
    });
    out.robots = bots.length;
    out.isfred = drawIsfredMopoff(ctx, e, l, t); // (after the Mop-Off: isfred-mopoff.js)
    // a walk between rooms: the next doorway's outline (44d, 50)
    walking(l) && e.get("ctrl") && markDoor(ctx, doorTo("hangar", routeOf(l).hangar), t);
    // 47: in the bay the vent is where he is going
    l.step === "sneak" && e.get("ctrl") && !e.current() && (out.ventMark = markBox(ctx, ES_BAY.vent, t));
    // the night robot on patrol, its cone (dashed, yellow while he is in it), and its "!"
    const r = l.robot;
    if (r) {
      const c = robotCone(r),
        s = e.pos("sq"),
        awake = r.phase !== "asleep" && r.phase !== "dock";
      // its cone is yellow exactly when it is on him as he is drawn here (bay-watch.js: the same test as its sight)
      if (awake) {
        const inside = !sqHidden() && coneOnBody(c, s, sqScale("hangar"));
        drawWatchCone(ctx, c, inside);
        e.noteCone({ id: c.id, ox: c.ox, oy: c.oy, a: c.a, half: c.half, len: c.len });
        out.cones = [{ ...c, inside }];
      }
      ctx.save();
      // docked in the mail room it powers down (its light out): drawn dimmer, with no cone
      r.phase === "asleep" && (ctx.globalAlpha = 0.75);
      e.drawRobot(ctx, r.x, r.y, false, adultPxFor("hangar") / 47);
      ctx.restore();
      drawWatchMark(ctx, r.x, r.y - 70, r.mark, r.markK || 0, t);
      out.robot = { x: Math.round(r.x), y: Math.round(r.y), phase: r.phase, mark: r.mark || "" };
    }
    // the slip in Mops's mouth is outlined while he is to grab it (it moves with him, so it is not a goal-targets entry)
    l.step === "grab" && e.get("ctrl") && markBox(ctx, mouthBox(), t, 6, []); // (a thing a person holds keeps its whole line)
    // (the vent's outline while he is to roll up by it is the goal outline: goal-targets.js "hangar:es-ball")
    people(ctx, l, "hangar");
    // security, as the party's guard, with his flashlight cone the whole time he is out (bay-watch.js)
    if (l.guard) {
      const gd = drawGuard(ctx, l.guard, e.pos("sq"), sqScale("hangar"), sqHidden(), t);
      out.guard = { x: Math.round(l.guard.x), y: Math.round(l.guard.y), phase: l.guard.phase, mark: l.guard.mark || "", coneInside: gd.inside };
    }
    out.ballShadow = shadowAt;
    shadowAt = null;
    // the star on his GANITOR tag, close (44b); the slip folded in his paw (49); the crayon plan's tick
    if (l.cu === "star") out.star = drawStarCloseup(ctx, l.star, t - l.starAt);
    if (l.cu === "fold") (blurBehind(ctx), (out.fold = drawFoldCloseup(ctx, t - l.foldAt)));
    if (l.cu === "plan") (blurBehind(ctx), (out.plan = { at: drawPlan(ctx, 180, 90, 600, l.plan, PLAN_WORDS), has: { ...l.plan.has }, ticks: { ...l.plan.ticks } }));
    if (l.cu === "planmini") out.plan = planMini(ctx, l);
    return out;
  }
  function drawVent(ctx, l) {
    const e = E(),
      t = e.time(),
      m = e.pos("mops"),
      out = { room: "duct", vent: l.vent || "room" };
    // 48: the tunnel, side view, Mops crawling through it
    if (l.vent === "tunnel") {
      out.tunnel = drawTunnel(ctx, t, m.x);
      e.drawMopsOn(ctx, m.x, m.y, VENT_TUNNEL.scale, { f: m.f || 1, walk: moMoving ? t * 8 : 0, headDown: true });
      return out;
    }
    // the room: its locked picture (the room drawn the same way until the picture has loaded), then what changes on it
    // (at night, after the lamp, the room's night look: night-look.js, the one rule; the people are drawn over it, lit)
    const p = pics.vent && nightPicture("duct", pics.vent, !!l.night && l.lamp !== false);
    p && p.complete && p.naturalWidth ? ctx.drawImage(p, 0, 0, 960, 640) : drawVentRoomPicture(ctx);
    out.night = !!(p && p.nightLook);
    out.picture = !!(p && p.complete && p.naturalWidth);
    // r9 fix 49 (Brian 2026-11-28, "didn't we take the eyes out of the grate when Mops is in the vent?"): no Squatch eyes in the grille
    // Mops, then the desk painted again over him when he stands behind it (room-model.js: depth by the feet, the desk's
    // floor line at its front legs), then what lies on the desk, which is in front of him too
    const moOn = e.get("moPose") !== "hidden";
    moOn && e.drawMopsOn(ctx, m.x, m.y, VENT_ROOM.scale, { f: m.f || 1, walk: moMoving ? t * 8 : 0, headDown: l.step === "slipped" && l.biteAt != null && t - l.biteAt < BITE });
    mopsSlip(ctx, l, m, VENT_ROOM.scale);
    out.deskOver = [];
    for (const q of moOn ? thingsInFrontOf(VENT_BASELINES, [{ who: "mops", x: m.x, y: m.y, half: 27 * VENT_ROOM.scale }]) : []) {
      // only the desk's own pixels, cut along its edge, as pickup day does (Brian 2026-11-29, "Re mops, A": his legs show
      // in the gap under the top); a picture that can't be read paints nothing over him (Brian 2026-12-08, "fix both")
      const r = q.p,
        cut = p && pictureCutout(p, { x0: r.x, y0: r.y, x1: r.x + r.w, y1: r.y + r.h });
      if (!cut) continue;
      ctx.drawImage(cut, cut.at.x, cut.at.y, cut.at.w, cut.at.h);
      out.deskOver.push(...q.over);
    }
    l.lamp !== false && drawLampBeam(ctx);
    drawDeskThings(ctx);
    const d = drawVentDesk(ctx, t, { slip: l.slip === "desk" ? "desk" : "", glowSlip: false });
    // before the lamp: dark (after it, the room's own night look, drawn with its picture above)
    if (l.lamp === false) drawDark(ctx);
    out.lamp = l.lamp !== false;
    // the one highlight on the next thing (over the dark: it stays bright)
    if (e.get("ctrl") && !e.current() && !l.cu) {
      const sp = spots()[0];
      sp && sp.thing && (out.mark = markBox(ctx, sp.thing, t, 6, e.get("moPose") !== "hidden" ? [personBox("mops", m.x, m.y, VENT_ROOM.scale)] : []));
      out.next = sp ? sp.id : "";
    }
    return { ...out, sheet: d.sheet, mopsBack: (m.f || 1) > 0 };
  }
  /** The rooms the escape draws itself: the loading bay (by day and at night) and the inside of the vent. */
  function drawRoom(ctx) {
    const l = live();
    if (!l) return false;
    const room = E().room();
    if (room === "hangar") return ((drew = { step: l.step, ...drawBay(ctx, l) }), true);
    if (room === "duct") return ((drew = { step: l.step, ...drawVent(ctx, l) }), true);
    return false;
  }
  // ---------- the penned robot and the janitor (hallway-pen.js) ----------
  // The LOCKUP card's words: the short card, who saw him ("A robot saw him." / "The guard saw him.", escape-lines.js)
  const hallCause = (who) => escapeWords(who === "guard" ? "lockup-hall-guard" : "lockup-hall-robot");
  // One floor-line-sorted list: the crates, the robot, the janitor, Squatch (or his ball); the cones over the crates
  // (the crates trap his body, not his eyes); then Squatch again over the cones, unless something stands in front of him.
  function drawHallPen(ctx, l, e, s, t) {
    const h = l.pen,
      adult = adultPxFor("passage"),
      k = adult / ROBOT_UNITS.tall,
      ks = sqScale("passage"),
      jan = PEN.backSteps.includes(l.step),
      r = robotAt(h.t),
      J = PEN.janitor,
      jp = janitorPhase(h.t),
      size = { half: SIGHT.half, len: SIGHT.len },
      hidden = sqHidden(),
      rc = penRobotCone(h, coneFrom, size, k),
      jc = jan ? janitorCone(h, coneFrom, size, lookAt) : null,
      glance = jp.phase === "look" || (jp.phase === "turn" && jp.u > PEN.leg + J.gap - J.turn / 2);
    const squatch = () => (hidden ? e.ball && l.pose === "ball" && e.ball.drawOn(ctx, s.x, s.y - 16 * (ks / 1.65), ks / 1.65) : e.drawSquatch(ctx, s.x, s.y, ks, { f: s.f || 1, walk: e.walkPhase() }));
    const list = [...penCrateItems(ctx), { y: r.y, d: () => drawPenRobot(ctx, (c, x, y, m, q) => e.drawRobot(c, x, y, m, q), r, k, t) }];
    // the guard (party-art.js drawPerson, as the party draws him): leaning toward the robot as he laughs, upright as he glances down the hall
    jan && list.push({ y: J.y, d: () => drawPerson(ctx, J.x, J.y, adult * J.tall, { ...J.look, lean: glance ? 0 : 0.1 + Math.sin(t * 13) * 0.025 }, glance ? -1 : 1, 0) });
    list.push({ y: s.y, d: squatch });
    list.sort((p, q) => p.y - q.y).forEach((q) => q.d());
    // the cones as the bay's robot's are drawn (bay-watch.js drawWatchCone): whole, dashed, yellow while the same test that
    // catches him (coneOnBody) says it is on him, so what the cone covers is what sees him
    const drawn = [rc, jc].filter(Boolean).map((c) => {
      const inside = !hidden && coneOnFloor(c, s, ks);
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, FLOOR_LINE, 960, 640 - FLOOR_LINE); // (on the floor only, never up the wall)
      ctx.clip();
      drawWatchCone(ctx, c, inside);
      ctx.restore();
      e.noteCone({ id: c.id, ox: c.ox, oy: c.oy, a: c.a, half: c.half, len: c.len });
      return { ...c, inside };
    });
    // "?" filling in over whoever is registering him, "!" once he is seen
    const markOf = (w) => (w.seenT >= SIGHT.register ? "!" : w.seenT > 0 ? "?" : "");
    markOf(h.rw) && drawWatchMark(ctx, r.x, r.y - adult * 1.15, markOf(h.rw), h.rw.seenT / SIGHT.register, t);
    jan && markOf(h.jw) && drawWatchMark(ctx, J.x, J.y - janitorHeadTop(adult) - 10, markOf(h.jw), h.jw.seenT / SIGHT.register, t);
    // Squatch again over the cones, unless a crate, the robot or the janitor is drawn in front of him
    const box = { x0: s.x - 40, x1: s.x + 40, y0: s.y - 150, y1: s.y };
    const hit = (x0, y0, x1, y1) => x1 > box.x0 && x0 < box.x1 && y1 > box.y0 && y0 < box.y1;
    const behind = PEN.crates.some((c) => c.y + c.h > s.y && hit(c.x, c.y, c.x + c.w, c.y + c.h)) || (r.y > s.y && hit(r.x - 40, r.y - 110, r.x + 80, r.y)) || (jan && J.y > s.y && hit(J.x - 40, J.y - 110, J.x + 40, J.y));
    behind || squatch();
    return {
      robot: { x: Math.round(r.x), y: Math.round(r.y), leg: r.leg, turning: r.turning, bumps: r.bumps },
      janitor: jan ? { phase: jp.phase, said: h.said } : null,
      cones: drawn.map((c) => ({ id: c.id, ox: c.ox, oy: c.oy, a: c.a, half: c.half, len: c.len, inside: c.inside })),
      sees: { robot: !!rc && !hidden && coneOnFloor(rc, s, ks), janitor: !!jc && !hidden && coneOnFloor(jc, s, ks) },
      squatchOver: !behind,
    };
  }
  // ROLL · ball in the hallway while the pen is there, wherever he stands (the one capture rule's hide; he cannot move as a ball)
  function penBallSpot(l, e) {
    if (!PEN.steps.includes(l.step) || e.room() !== "passage" || l.pose !== "stand") return [];
    const s = e.pos("sq"),
      [verb, cap] = escapeWords("button-ball").split(" · ");
    return [{ id: "es-ball-hall", verb, cap, who: "sq", hot: true, x: s.x, y: s.y, r: 40, at: [s.x, s.y - 70], f: rollUp }];
  }
  /** Over the rooms the older program draws (home, the hallway, the office, the hall): the escape's things. */
  function draw(ctx) {
    const l = live(),
      e = E();
    if (!l) return;
    const room = e.room(),
      t = e.time(),
      s = e.pos("sq"),
      m = e.pos("mops");
    if (room === "hangar" || room === "duct") return;
    drew = { step: l.step, room };
    // the hall's floor vent, drawn over the hall's picture before the people (hallVent): the tufts it drew this frame
    room === "hall" && ((drew.tufts = hallTufts.map((q) => ({ x: Math.round(q.x), y: Math.round(q.y), s: q.s, stuck: !!q.stuck }))), (hallTufts = []));
    // things in the room (under the night tint, like the room)
    // home: the brochure on the wall (in his paw from 45a to 46); his crate bed's stamp (the home picture's layer, crate-stamp.js)
    room === "closet" && l.brochure !== "paw" && l.brochure !== "up" && drawPinnedBrochure(ctx, ES_HOME.brochure);
    room === "closet" && (drew.stamp = drawStampTouch(ctx, l.touchAt >= 0));
    // the slip in his paw: in the rooms whose people are drawn in one back-to-front list it is in that list with him
    // (slipHeld, round 9); in the others (the office, the hall) over the room, as before
    !HELD_ROOMS.includes(room) && room !== "office" && pawSlip(ctx, l, s, sqScale(room));
    if (room === "passage" && l.door) drawOpeningSlide(ctx, 1, false);
    // 50: the sign on the office door; 51: the office's things, his stars after the spin, the passing light, his eyes
    // under the desk
    room === "passage" && !l.door && (drew.sign = drawClosedSign(ctx));
    room === "passage" && l.step === "tohall" && e.get("ctrl") && !e.current() && (drew.mark = markBox(ctx, keypadNear(s) ? ES_HALLWAY.keypad : ES_HALLWAY.door, t));
    // the penned robot, his crates and the janitor (hallway-pen.js): one back-to-front list by the feet, then the cones over
    // the crates (the crates trap his body, not his eyes), then Squatch again over the cones (the cone is on the floor)
    if (room === "passage" && PEN.steps.includes(l.step) && l.pen) drew.pen = drawHallPen(ctx, l, e, s, t);
    if (room === "office") {
      pinKnee(l);
      // One back-to-front list by the feet (round 9 fix 56, Brian 2026-11-28: "look at the physical issue with him
      // standing over the screen here"): Squatch (the office picture's own drawing leaves him to the escape:
      // ownsOfficePeople), Mops, the robot, and the desk with its computer painted again over whoever stands behind
      // it (picture-cutout.js), then the mug and the frame, which stand on the cabinet and the desk.
      const list = [],
        ks = sqScale("office"),
        km = moScale("office"),
        sqUp = !["hidden", "ball"].includes(e.get("sqPose")) && s.x > -40,
        moUp = e.get("moPose") !== "hidden",
        who = [];
      drew.sqStands = sqUp; // (tests: rolled up he is the ball only, his own drawing is not drawn)
      sqUp && (list.push({ y: s.y, d: () => (e.drawSquatch(ctx, s.x, s.y, ks, { f: s.f || 1, walk: e.walkPhase() }), pawSlip(ctx, l, s, ks)) }), who.push({ who: "sq", x: s.x, y: s.y, half: 22 * ks }));
      if (moUp) {
        list.push({ y: m.y, d: () => e.drawMopsOn(ctx, m.x, m.y, km, { f: m.f || 1, walk: moMoving ? t * 8 : 0 }) });
        who.push({ who: "mops", x: m.x, y: m.y, half: 27 * km });
        drew.mops = { x: Math.round(m.x), y: Math.round(m.y) };
      }
      // the robot at the door from Mops's warning on (no cone yet); a short beat after the line he rolls in on his own, round
      // the chair (office-robot.js), his cone on the floor under everyone, and the guard if the alarm has gone
      const now = officeBotNow(l);
      if (now) {
        const ro = drawOfficeRobot(ctx, now, s, ks, t);
        drew.officeRobot = ro.out;
        list.push({ y: now.p.y, d: ro.draw });
        const g = now.b && now.b.guard;
        g && list.push({ y: g.y, d: () => (drew.officeGuard = { x: Math.round(g.x), y: Math.round(g.y), phase: g.phase, inside: drawGuard(ctx, g, s, ks, sqHidden(), t).inside }) });
      }
      const pic = pics.office && nightPicture("office", officePicture(pics.office), isNightNow(e.get));
      drew.deskOver = [];
      list.push(...cutoutDepthItems(OFFICE_BASELINES, who, pic, drew.deskOver));
      list.push({ y: OFFICE_BASELINES.desk.back + 0.01, d: () => drawOfficeThings(ctx) });
      list.sort((a, b) => a.y - b.y).forEach((q) => q.d(ctx));
      l.step === "spin" && drawSpinStars(ctx, headBox("sq"), t - l.spinAt, t);
      // (fix 55: rolled up, his ball, never his eyes alone)
      // (in the knee-hole: bigger, with a light outline, nothing worn on it: office-robot-art.js)
      if (e.get("sqPose") === "ball" && e.ball) {
        if (l.inKnee) drew.ball = { ...drawOfficeBall(ctx, e.ball), knee: true };
        else ((drew.ball = { x: Math.round(s.x), y: Math.round(s.y), knee: false }), e.ball.drawOn(ctx, s.x, s.y - 16 * (ks / 1.65), ks / 1.65));
      }
      l.gulpAt >= 0 && t - l.gulpAt < ES_PACE.gulp && (drew.sweat = drawGulpSweat(ctx, headBox("sq"), t - l.gulpAt));
      if (e.get("ctrl") && !e.current() && !l.cu) {
        const sp = spots().filter((q) => q.thing && !q.extra)[0];
        sp && (drew.mark = markBox(ctx, sp.thing, t));
        drew.fun = spots().filter((q) => q.extra).map((q) => q.id);
        // the monitor wall is optional until he looks: a soft white glow, never the yellow goal line (camera-feeds.js)
        !l.found.screens && (drew.feeds = drawOfficeFeedGlow(ctx, t));
      }
      l.heartsAt >= 0 && storyHeart("es-label") && drawHearts(ctx, m.x, m.y - 46 * moScale("office"), t - l.heartsAt);
    }
    // the walks between rooms: the next doorway's outline (44d, 47)
    if (walking(l) && e.get("ctrl")) {
      const route = routeOf(l),
        d = doorTo(room, route[room]);
      markDoor(ctx, d, t);
      drew.door = d ? d.to : "";
    }
    // 52: the counter's aisle is where he is going
    room === "hall" && l.step === "tobar" && e.get("ctrl") && (drew.mark = markBox(ctx, ES_BAR.aisle, t));
    // 52: the tiny vacuum on the walk home from the bar, its cone on the floor under it; Squatch again over both unless he
    // stands behind it (the older program drew him first)
    if (room === "hall" && l.step === "gohome" && l.vacuum) {
      const v = l.vacuum,
        s = e.pos("sq"),
        ks = sqScale("hall"),
        c = nightVacuumCone(v, coneFrom, { half: SIGHT.half, len: SIGHT.len }),
        inside = !sqHidden() && coneOnFloor(c, s, ks);
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, HALL.floorTop, 960, 640 - HALL.floorTop); // (on the floor only, never up the wall)
      ctx.clip();
      drawWatchCone(ctx, c, inside);
      ctx.restore();
      e.noteCone({ id: c.id, ox: c.ox, oy: c.oy, a: c.a, half: c.half, len: c.len });
      drawNightVacuum(ctx, v);
      const over = !sqHidden() && e.get("sqPose") === "stand" && v.y < s.y;
      over && e.drawSquatch(ctx, s.x, s.y, ks, { f: s.f || 1, walk: e.walkPhase() });
      drew.vacuum = { x: Math.round(v.x), y: Math.round(v.y), spin: v.spin || 0, beeped: v.beeped || 0, n: v.n, cone: { ox: Math.round(c.ox), oy: Math.round(c.oy), a: +c.a.toFixed(3), len: c.len, half: c.half }, inside, squatchOver: over };
    }
    // the guest in the hall by day, who waves at Mops (44d)
    if (room === "hall" && l.step === "walkhome") (guests.drawId(ctx, HALL_GUEST.kind, HALL_GUEST.x, HALL_GUEST.y, adultPxFor("hall"), t), (drew.guest = true));
    // night: the room the older program draws has its night look already (night-look.js, from ch1Night: its picture
    // under the tint, its lights kept bright; the people drawn over it stay lit)
    if (l.night) drew.night = isNightNow(e.get);
    // the brochure's outline while Mops talks about it (over the tint: the one highlight stays bright)
    // fix 61: him asleep in the crate bed under the blanket (the bedtime story's look), the crate's front over him
    if (room === "closet" && l.bed && e.get("sqPose") === "lie") {
      drawBedtimeSquatch(ctx, { ...BED_POSES.lie, eyes: "closed" }, (e.squatchScale && e.squatchScale()) || 3);
      drew.blanket = drawBedBlanket(ctx, l.bed.cover) ? +l.bed.cover.toFixed(2) : 0;
      drawCrateFront(ctx, isNightNow(e.get));
    }
    if (room === "closet") {
      // (a thing a line names: the soft white glow, not the yellow of where to act; Brian 2026-11-28, two kinds of light: "a soft white glow for things")
      l.glow === "brochure" && drawNamedGlow(ctx, ES_HOME.brochure, t, 6);
      drew.brochure = { glow: l.glow === "brochure" };
    }
    if (room === "closet" && e.get("ctrl") && !e.current()) {
      // the one highlight on the next thing to look at (45a: the brochure in his paw; 45b: the crate, the calendar)
      if (l.step === "show") {
        const p = sqPawAt(s.x, s.y, s.f || 1, sqScale("closet"));
        drew.mark = markBox(ctx, { x0: p.x - 6, y0: p.y - 70, x1: p.x + 30, y1: p.y - 36 }, t, 6, []); // (in his paw)
      }
      l.step === "crate" && (drew.mark = markBox(ctx, ES_HOME.crate, t));
      l.step === "cal" && (drew.mark = markBox(ctx, ES_HOME.calendar, t));
      l.step === "drawplan" && !l.cu && (drew.mark = markBox(ctx, ES_HOME.desk.box, t));
    }
    // 45a: a gulp and one sweat drop (he sent that order); the brochure held up, big; hearts over Mops
    if (room === "closet" && l.gulpAt >= 0 && t - l.gulpAt < ES_PACE.gulp) drew.sweat = drawGulpSweat(ctx, headBox("sq"), t - l.gulpAt);
    if (room === "closet" && l.step === "shown" && l.heartsAt >= 0) {
      storyHeart("es-brochure") && drawHearts(ctx, m.x, m.y - 46 * moScale("closet"), t - l.heartsAt);
      t - l.heartsAt < ES_PACE.brochureUp && (drew.brochureUp = drawPinnedBrochure(ctx, ES_HOME.brochureUp, true));
    }
    // the thought pictures, above the thinker's head with a clear gap (thought-place.js, through drawThought)
    if (l.think && room === "closet") {
      const who = l.think.who,
        head = headBox(who),
        a = Math.min(1, (t - l.think.at) / 0.3),
        kind = l.think.kind;
      const box = thinkSlipVent(ctx, head, a, t - l.think.at);
      drew.think = { who, kind, box, head };
    }
    // hearts over Mops at the snack counter (he says nothing)
    if (l.heartsAt >= 0 && l.step === "hearts" && room === "hall" && storyHeart("es-favorite")) drawHearts(ctx, m.x, m.y - 46 * moScale("hall"), t - l.heartsAt);
    // the plan's tick, small in the corner (round 7, q: 132: no full-screen pop-up)
    if (l.cu === "planmini") drew.plan = planMini(ctx, l);
    // the close-ups over the blurred room
    if (l.cu && l.cu !== "planmini") {
      blurBehind(ctx);
      if (l.cu === "cal") drew.week = drawWeek(ctx, t - l.calAt, t);
      else if (l.cu === "plan") drew.plan = { at: drawPlan(ctx, 180, 90, 600, l.plan, PLAN_WORDS), has: { ...l.plan.has }, ticks: { ...l.plan.ticks } };
      else if (l.cu === "pad") {
        const buzz = l.buzzAt >= 0 ? Math.max(0, 1 - (t - l.buzzAt) / KEYPAD.buzz) : 0;
        drew.pad = drawKeypad(ctx, { typed: l.typed, buzz, ok: l.okAt >= 0, t, big: !!l.slipBig });
      } else if (l.cu === "site") drew.site = drawSite(ctx, { booked: l.bookAt >= 0 ? t - l.bookAt : -1, t, page: l.sitePage || 0, size: l.siteSize || "", label: l.labelAt >= 0 ? t - l.labelAt : -1, nos: l.siteNo || {} });
      else if (l.cu === "snacks") {
        const st = { ...l.snacks, next: l.step === "food" ? "plate" : l.step === "snacks" ? "snack" : "" };
        drew.snacks = drawSnackCounter(ctx, st, t);
      }
    }
  }

  // ---------- taps on the close-ups ----------
  /** A tap on the picture (game positions; 14-ch1-day2.js ch1WorldTap). True when the escape used it. */
  function tap(x, y) {
    const l = live();
    // Rolled up in the knee-hole (the spec of 2026-11-29): a tap does nothing, because he cannot move as a ball.
    if (l && l.step === "hidden" && l.inKnee && E().room() === "office" && E().get("ctrl") && !E().current()) {
      return true;
    }
    // The computer (56, with 33's rule here; play check 2026-11-28): a tap on the monitor in reach acts; out of reach
    // it walks him to his place in front of the desk (round the desk), and the next tap acts.
    if (l && !l.cu && l.step === "computer" && E().room() === "office" && E().get("ctrl") && !E().current()) {
      const wall = OFFICE.screens.thing;
      // a tap on the wall is LOOK · screens (the same path as the button)
      if (!l.found.screens && x >= wall.x0 && x <= wall.x1 && y >= wall.y0 && y <= wall.y1) return (lookScreens(), true);
      const e = E(),
        m = OFFICE.monitor,
        sp = spots().find((q) => q.id === "es-computer"),
        s = e.pos("sq");
      // (a finger a little off still counts, but not as far as the poster on the wall beside it: kid-play, 2026-11-28)
      if (sp && x > m.x0 - 6 && x < m.x1 + 6 && y > m.y0 - 6 && y < m.y1 + 6) {
        if (Math.hypot(s.x - sp.x, s.y - sp.y) < sp.r) return (sp.f(), true);
        const walk = { x: sp.x, y: sp.y, room: "office", lx: s.x, ly: s.y, lt: e.time(), at: e.time() },
          path = findPath(s, walk, e.roomBounds(), e.roomSolids());
        path && path.length && ((walk.path = path), (walk.x = path[path.length - 1].x), (walk.y = path[path.length - 1].y));
        e.set("walkTo", walk);
        return true;
      }
    }
    if (!l || !l.cu) return false;
    if (l.cu === "pad" && l.step === "pad" && x < KEYPAD.pad.x0) return ((l.slipBig = !l.slipBig), true); // the slip, bigger (or back)
    if (l.cu === "pad" && l.step === "pad") {
      for (const d of ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0"]) {
        const k = keyAt(d);
        if (Math.hypot(x - k.x, y - k.y) <= KEYPAD.r + 6) return (press(d), true);
      }
      return true;
    }
    if (l.cu === "site" && l.step === "site") {
      const on = (b) => x >= b.x0 && x <= b.x1 && y >= b.y0 && y <= b.y1,
        page = l.sitePage || 0,
        hit = page === 0 ? (on(SITE.schedule) ? "schedule" : "") : ([null, SITE.sizes, SITE.inside, SITE.to][page].find(on) || {}).id || "";
      hit ? siteTap(hit) : E().sfx("bzzt");
      return true;
    }
    if (l.cu === "site" && l.step === "label") return (y > 520 && takeLabel(), true);
    if (l.cu === "snacks" && (l.step === "snacks" || l.step === "food")) {
      for (let i = 0; i < SNACKS.kinds.length; i++) if (!l.snacks.gone[i] && Math.hypot(x - SNACKS.at[i].x, y - SNACKS.at[i].y) <= SNACKS.r + 8) return (takeSnack(i), true);
      // the Guardians' plate: a tap on it puts the next snack left on it
      const P = SNACKS.plate,
        left = SNACKS.kinds.findIndex((_, i) => !l.snacks.gone[i]);
      l.step === "food" && left >= 0 && Math.hypot(x - P.x, y - (P.y - 30)) <= P.r + 20 && takeSnack(left);
      return true;
    }
    return true;
  }

  // ---------- a jump (the localhost link, tests, ↺) ----------
  /**
   * Straight to `step` ("start", or one of ESCAPE_STEPS' main steps: ball, grab, pad, computer, snacks, closet), with
   * everything before it done. The older program has set Day 2 (ch1Day2) already.
   */
  function jump(step) {
    const e = E();
    // (an unknown step changes nothing: the game keeps its control)
    if (step !== "start" && !ESCAPE_STEPS.includes(step) && !RESTART_TO[step]) return;
    busy();
    settle();
    e.set("ch1Rolled", true); // (ball-taught.js: the escape comes after the teaching beat, so a jump here counts as taught)
    e.set("ch1Journey", false); // (a restart in the middle of a walk between rooms: that walk is over)
    if (step === "start") return start();
    // the player is Mops in 44a to 44d (no card on a jump: he is put straight back where he was)
    if (MOPS_STEPS.includes(step)) {
      e.set("ch1Escape", fresh({ floor: freshFloor(), night: false }));
      e.set("sqPose", "hidden");
      e.place("sq", -400, -400);
      e.set("moPose", "stand");
      e.enterRoom("hangar", "QB");
      e.set("ch1D", true);
      e.set("ch1Night", false);
      driving = "mops";
      e.playAs("mops");
      const l = L();
      if (step === "mop") return (e.place("mops", MOP_CALM.start.x, MOP_CALM.start.y), e.face("mops", 1), go("mop"), control("chip-mop"));
      l.floor.calm = l.floor.calm.map(() => 1);
      if (step === "mopoff") return (e.place("mops", MOPOFF.goat.x1 - 20, 500), e.face("mops", -1), (l.paint = 1), mopoffBegin());
      // walkhome: after the contest (a jump does not know his star: the middle one)
      Object.keys(l.floor.dirt).forEach((k) => (l.floor.dirt[k] = 0));
      e.place("mops", NEWS.mops.x, NEWS.mops.y);
      e.face("mops", -1);
      go("walkhome", { route: "home", star: "star-great", ct: MOPOFF.robotsDone });
      return control("chip-home");
    }
    // 48: in the vent, the player as Mops (the tunnel, or the room at the thing he is on)
    if (VENT_STEPS.includes(step)) {
      e.set("ch1Escape", fresh({ night: true, star: "star-great", slip: "desk", pose: "ball", vent: step === "tunnel" ? "tunnel" : "room", lamp: step !== "tunnel" && step !== "lamp", plan: { has: { crate: true, ship: true, computer: true, door: true }, ticks: {} } }));
      e.enterRoom("duct", "QB");
      e.set("ch1Night", true);
      e.set("sqPose", "hidden");
      e.place("sq", VENT_ROOM.eyes.x, VENT_ROOM.eyes.y + 40);
      e.set("moPose", "stand");
      driving = "mops";
      e.playAs("mops");
      const x = step === "tunnel" ? VENT_TUNNEL.finds[0].x - 180 : step === "lamp" ? VENT_ROOM.mopsIn.x : VENT_ROOM.at[step] || VENT_ROOM.mopsIn.x;
      e.place("mops", x, step === "tunnel" ? VENT_TUNNEL.y : VENT_ROOM.at.y);
      e.face("mops", 1);
      go(step);
      const chips = { tunnel: "chip-crawl", lamp: "chip-lamp", wall: "chip-wall", toys: "chip-toys", stubs: "chip-stubs", slip: "chip-slip-take" };
      return control(chips[step]);
    }
    driving = "";
    e.playAs("squatch");
    // 47: home at night, after the plan, Mops beside him; the walk to the vent is his
    if (step === "sneak") {
      e.set("ch1Escape", fresh({ night: true, star: "star-great", plan: { has: { crate: true, ship: true, computer: true, door: true }, ticks: {} } }));
      e.enterRoom("closet", "QB");
      e.set("ch1Night", true);
      e.set("sqPose", "stand");
      e.set("moPose", "stand");
      e.place("sq", ES_HOME.sq.x, ES_HOME.sq.y);
      e.place("mops", ES_HOME.mops.x, ES_HOME.mops.y);
      e.face("sq", 1);
      return toBay();
    }
    // 45a, 45b: home at night, Mops just in, the brochure in Squatch's paw
    if (step === "show" || step === "crate" || step === "cal" || step === "drawplan") {
      e.set("ch1Escape", fresh({ night: true, star: "star-great", brochure: "paw", plan: { has: {}, ticks: {} } }));
      e.enterRoom("closet", "QB");
      e.set("sqPose", "stand");
      e.set("moPose", "stand");
      e.set("ch1Brochure", true);
      e.place("sq", ES_HOME.sq.x, ES_HOME.sq.y);
      e.face("sq", 1);
      const mo = step === "show" ? ES_HOME.mops : ES_HOME.stamp;
      e.place("mops", mo.x, mo.y);
      e.face("mops", -1);
      step === "cal" && (L().plan.has.crate = true);
      go(step);
      return control(step === "show" ? "chip-show" : step === "crate" ? "chip-crate-look" : step === "drawplan" ? "chip-desk" : "chip-cal-look");
    }
    const at = { site: "computer", duck: "computer", label: "computer", tobar: "computer", food: "snacks", gohome: "snacks", box: "closet" }[step] || step;
    const i = ["ball", "grab", "tohall", "pad", "computer", "snacks", "closet"].indexOf(at);
    if (i < 0) return;
    e.set("ch1Escape", fresh({ slip: i >= 1 ? "paw" : "vent", night: true, star: "star-great" })); // (a jump does not know his star)
    e.set("sqPose", "stand");
    e.set("moPose", "stand");
    e.set("wardrobe", "closed");
    if (at === "ball" || at === "grab") {
      e.enterRoom("hangar", "QB");
      e.set("ch1D", true);
      e.set("ch1Night", true);
      e.place("sq", ES_BAY.ventStand.x, ES_BAY.ventStand.y);
      e.face("sq", -1);
      if (at === "ball") (e.set("moPose", "hidden"), go("ball", { robot: freshRobot() }));
      else (e.place("mops", ES_BAY.mopsVent.x, ES_BAY.mopsVent.y), e.face("mops", -1), go("grab", { slip: "mops", robot: { ...freshRobot(), ...ES_BAY.toDock[ES_BAY.toDock.length - 1], phase: "asleep" } }));
      return control(at === "ball" ? "chip-ball" : "chip-grab");
    }
    if (at === "tohall") {
      e.enterRoom("hangar", "QB");
      e.set("ch1D", true);
      e.set("ch1Night", true);
      e.place("sq", ES_BAY.ventStand.x - 40, ES_BAY.ventStand.y + 10);
      e.place("mops", ES_BAY.mopsVent.x - 30, ES_BAY.mopsVent.y + 10);
      e.face("sq", -1);
      e.face("mops", -1);
      Object.assign(L(), { folded: true, robot: { ...freshRobot(), ...ES_BAY.toDock[ES_BAY.toDock.length - 1], phase: "asleep" } });
      return toHallway();
    }
    if (at === "pad") {
      e.enterRoom("passage", "QB");
      e.place("sq", ES_HALLWAY.sq.x, ES_HALLWAY.sq.y);
      e.place("mops", ES_HALLWAY.mops.x, ES_HALLWAY.mops.y);
      e.face("sq", -1);
      e.face("mops", -1);
      go("pad", { cu: "pad" });
      return control("chip-code");
    }
    if (at === "computer") {
      e.enterRoom("office", "QB");
      e.place("sq", OFFICE.door.x + 20, OFFICE.door.y);
      e.place("mops", OFFICE.watch.x, OFFICE.watch.y);
      e.face("sq", 1);
      e.face("mops", -1);
      go("computer", { door: true });
      // straight to the site (Mops has tried the keys, the robot's light has been by)
      if (step === "site") return (Object.assign(L(), { ducked: true, sitePage: 0, siteSize: "" }), e.place("sq", OFFICE.sq.x, OFFICE.sq.y), go("site", { cu: "site" }), control("chip-computer"));
      // the label taken: out to the snack bar
      if (step === "tobar") return (Object.assign(L(), { ducked: true, label: true }), e.place("sq", OFFICE.sq.x, OFFICE.sq.y), toBar());
      // the robot's light coming by: hide under the desk
      if (step === "duck") return (Object.assign(L(), { ducked: true }), e.place("sq", OFFICE.sq.x, OFFICE.sq.y), go("duck"), startVisit(), control("chip-hide-desk"));
      // the crate booked, the label printed
      if (step === "label") return (Object.assign(L(), { ducked: true, sitePage: 3, siteSize: "size-big", bookAt: e.time() - 5, labelAt: e.time() - 5 }), e.place("sq", OFFICE.sq.x, OFFICE.sq.y), go("label", { cu: "site" }), control("chip-label"));
      return control("chip-computer");
    }
    if (at === "snacks") {
      e.enterRoom("hall", "QB");
      e.place("sq", ES_BAR.sq.x, ES_BAR.sq.y);
      e.place("mops", ES_BAR.mops.x, ES_BAR.mops.y);
      e.face("sq", -1);
      e.face("mops", 1);
      if (step === "food") return (Object.assign(L().snacks, { bag: SNACKS.forBag, plate: true, gone: Object.fromEntries([...Array(SNACKS.forBag).keys()].map((k) => [k, 1])) }), go("food", { cu: "snacks" }), control("chip-food"));
      if (step === "gohome") return (e.place("sq", ES_BAR.top.x, ES_BAR.top.y + 40), e.place("mops", ES_BAR.top.x - 40, ES_BAR.top.y + 40), toHome());
      go("snacks", { cu: "snacks" });
      return control("chip-snacks");
    }
    e.enterRoom("closet", "QB");
    e.place("sq", ES_HOME.sq.x, ES_HOME.sq.y);
    e.place("mops", ES_HOME.mopsNight.x, ES_HOME.mopsNight.y);
    e.face("mops", 1);
    go("closet");
    control("chip-slip");
  }

  return {
    start,
    jump,
    /**
     * ↺ in a part where the player has no control (no step start was saved for it): back to its last step he
     * controlled (RESTART_TO). True when it did. In a step he controls, false: the step restart brings it back.
     */
    restart() {
      const l = live();
      if (!l || ESCAPE_STEPS.includes(l.step)) return false;
      const to = RESTART_TO[l.step];
      if (!to) return false;
      jump(to);
      return true;
    },
    /** The gold star on Mops's GANITOR tag: from the Mop-Off's star (44b) to the end of the chapter (bridge.js). */
    tagStar() {
      const l = L();
      return !!(l && l.star && !["", "card", "mopin", "mop", "sides", "mopoff", "buzzer"].includes(l.step));
    },
    /** True from "Six days later" until he is in bed and beat 53 starts. */
    active() {
      return !!live();
    },
    /** True while the escape draws the room on screen (the loading bay, the inside of the vent). */
    ownsRoom() {
      const l = live(),
        r = l && E().room();
      // (the office, and the hall on a walk between rooms: only for their walls and solids; the older program draws
      // them: drawRoom says no)
      return r === "hangar" || r === "duct" || r === "office" || (r === "hall" && inHall(l));
    },
    /**
     * The party hall's floor vent, over the hall's picture the older program draws (bridge.js ventPull): its swirl (vent-pull.js)
     * and his fur drifting into it or stuck on its grate (party-vent.js). True when it drew (the escape is on, in the hall).
     */
    hallVent(ctx, t) {
      const l = live();
      if (!l || E().room() !== "hall") return false;
      drawHallVentPull(ctx, t);
      hallTufts = ventTufts(l.furVent || {}, HALL.vent);
      for (const tf of hallTufts) drawTuft(ctx, tf.x, tf.y, tf.s, tf.rot);
      return true;
    },
    /** True while the night robot has seen him and security is out (no music then: bridge.js refineCue). */
    alarmOn() {
      const l = live();
      return !!(l && ((l.robot && ["bang", "run", "pull"].includes(l.robot.phase)) || l.guard));
    },
    alarmKey() {
      return live() || null;
    },
    /** Where a speaker's bubble points, in the rooms and close-ups the escape draws (bridge.js speakerAt). */
    speakerAt(who) {
      const l = live(),
        e = E();
      if (!l) return null;
      const room = e.room();
      if (room === "duct") {
        if (who === "sq") return { x: VENT_ROOM.eyes.x, y: VENT_ROOM.eyes.y - 20 };
        if (who === "mops") return { x: e.pos("mops").x, y: e.pos("mops").y - 46 * VENT_ROOM.scale };
      }
      if (room === "hangar" && who === "official") return isfredMopoffSpeaker(l, who);
      if (room === "hangar" && who === "robot") {
        const b = botsNow(l)[l.talker || 0];
        if (b) return { x: b.x, y: b.y - 80 };
      }
      if (room === "hall" && who === "tourist") return { x: HALL_GUEST.x, y: HALL_GUEST.y - 150 };
      // the guard by the pen, on the way back: his bubble over his head
      if (room === "passage" && who === PEN.janitor.who && PEN.backSteps.includes(l.step)) return janitorHead(adultPxFor("passage"));
      // over the crayon plan (45b): the bubbles go under the sheet, clear of its pictures
      if (room === "closet" && l.cu === "plan" && (who === "sq" || who === "mops")) return { x: who === "sq" ? 330 : 630, y: 640 };
      if (room === "hall" && who === "sq" && l.cu === "snacks") return { x: SNACKS.rest.x, y: SNACKS.rest.y };
      return null;
    },
    /** The name over the guard's bubble: none here, the game already has "Guard" for him (src/game/00-core.js). */
    speakerName(who) {
      return "";
    },
    tick,
    spots,
    tap,
    /** True while the keypad close-up takes keys (the older program sends the keyboard's digits to key()). */
    padOpen() {
      const l = live();
      return !!(l && l.cu === "pad" && l.step === "pad");
    },
    /** One digit from the keyboard on the keypad close-up. */
    key(d) {
      this.padOpen() && press(String(d));
    },
    draw,
    drawRoom,
    bounds() {
      const l = live();
      return l && E().room() === "hall" && inHall(l) ? LUNCH_BOUNDS : null;
    },
    /** What feet cannot walk through in the rooms the escape owns: the bay's things (bay-watch.js), the office's. */
    solids() {
      const l = live(),
        r = l && E().room();
      if (r === "hall" && inHall(l)) {
        const g = HALL_GUEST,
          guest = l.step === "walkhome" ? [{ x0: g.x - 25, x1: g.x + 25, y0: g.y - 14, y1: g.y + 8, person: 1 }] : [];
        return [...LUNCH_SOLIDS.map((b) => ({ ...b })), ...guest];
      }
      // (by day there is no ship, so no walkway: 44 draws the bay without its ramp)
      if (r === "hangar") return BAY_SOLIDS.filter((b) => b.id !== "walkway" || E().get("ch1Night")).map((b) => ({ ...b }));
      return r === "office" ? OFFICE.solids.map((b) => ({ ...b })) : [];
    },
    /** The pen's crates in the hallway (and the janitor on the way back). */
    extraSolids(r) {
      const l = live();
      if (!l || r !== "passage" || !PEN.steps.includes(l.step)) return [];
      return penSolids(PEN.backSteps.includes(l.step));
    },
    /** Tests: the code, the places. */
    /** Every escape beat comes after he rubbed his crayon out of the crate bed's stamp (39b): none in the stamp. */
    crayonGone() {
      return !!E().get("ch1Escape");
    },
    place: Object.freeze({ OFFICE_CODE, BAY: ES_BAY, ES_BAY, HALLWAY: ES_HALLWAY, ES_HALLWAY, OFFICE, BAR: ES_BAR, HOME: ES_HOME, KEYPAD, SITE, SNACKS, VENT_ROOM, keyAt, MOP_CALM, MOPOFF, PLAQUE, ES_DOORS }),
    /** Tests: the state, what the last frame drew, the steps so far. */
    debug() {
      const l = L();
      return { state: l ? JSON.parse(JSON.stringify(l)) : null, active: !!live(), drew, mopDrew, steps: record.steps.slice(), sounds: record.sounds.slice(), words: escapeDrawnWords() };
    },
    /** The Mop-Off's cutaway (fix 51), for the tests and the kid robot: its state, and on the screen where Mops is,
     * the nearest dirty cell of his side, and whether a tap now closes the result card. Null when it is not open. */
    mopoff() {
      const l = live(),
        G = l && l.step === "mopoff" && l.game;
      if (!G || G.wash || !mopView) return null;
      const sz = mopView.size(),
        Lo = contestLayout(sz.w, sz.h),
        W = MOPOFF_GAME,
        cols = W.W / W.cell,
        scr = (x, y) => ({ x: Math.round(Lo.x + x * Lo.k), y: Math.round(Lo.y + y * Lo.k) });
      let best = null,
        bd = 1e9;
      for (let k = 0; k < G.d.length; k++) {
        if (G.d[k] <= 0) continue;
        const x = (k % cols) * W.cell + 5,
          y = Math.floor(k / cols) * W.cell + 5;
        // (not the cells under his beard now: the next ones to walk to)
        if (x < W.line || Math.hypot(x - G.mops.x, y - G.mops.y) < 50) continue;
        const d = Math.hypot(x - G.mops.x, y - G.mops.y);
        d < bd && ((bd = d), (best = { x, y }));
      }
      return { phase: G.phase, t: +G.t.toFixed(2), mops: scr(G.mops.x, G.mops.y), dirty: best && scr(best.x, best.y), closes: G.phase === "over" && G.overAt >= W.over.tapAfter, result: G.result, view: { w: sz.w, h: sz.h } };
    },
    /**
     * The swipe-to-clean Mop-Off now (tests and the kid robot): its phase, where on the screen its field is (mopoff2-art.js
     * layout: x, y, k, fw, fh; field units to screen), its START and GO ON buttons when they show (screen boxes), and the
     * result. Null when it is not open.
     */
    mopoffWash() {
      const l = live(),
        G = l && l.step === "mopoff" && l.game;
      if (!G || !G.wash || !mopView) return null;
      const box = (id) => {
        const el = document.getElementById(id),
          r = el && getComputedStyle(el).display !== "none" && el.offsetParent !== null ? el.getBoundingClientRect() : null;
        return r && r.width > 0 ? { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height } : null;
      };
      const lay = window.__mopoff2Drew && window.__mopoff2Drew.layout;
      // (canStart, canGoOn: what a tap on START or GO ON would do now, by the game's own state; the boxes are where they show)
      return { wash: true, phase: G.phase, t: +G.t.toFixed(2), overAt: G.overAt, result: G.result, field: lay ? { x: lay.x, y: lay.y, k: lay.k } : null, canStart: G.phase === "intro", canGoOn: G.phase === "over" && G.overAt >= 0.3, start: box("mopoff2-start"), goOn: box("mopoff2-goon"), again: box("mopoff2-again") };
    },
    /** The swipe-to-clean Mop-Off's hooks for other branches and the tests (mopoff2.js): his best percent, and the Continue tile's replay. */
    mopoff2: () => ({ bestPercent: mopOffBestPercent, replay: startMopOffReplay }),
    /** A finger on the Mop-Off's cutaway at screen (x, y) (tests): "down", "move" or "up". */
    mopoffTap(kind, x, y) {
      const l = live(),
        G = l && l.game;
      if (!G || G.wash || !mopView) return;
      const sz = mopView.size();
      mopoffTap(G, kind, contestToField(sz.w, sz.h, x, y));
    },
  };
}
