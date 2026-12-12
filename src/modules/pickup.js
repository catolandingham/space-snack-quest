/**
 * Pickup day, Chapter 1 beats 53 to 61, built from the story pass for beats 53 to 61 (2026-11-26, Snack Quest Chat; its
 * CHANGED and NEW lines are pending until Brian says yes as he watches; its eight questions are open, and pick A of each
 * is built as a placeholder: pickup-lines.js marks the lines that hang on one with `q`). It follows the escape (beat 52:
 * escape.js hands over here with Squatch asleep the night before) and hands over to Chapter 2 (the older program's
 * chapter end: the tally card, then the Gas Stop).
 *   53   OPEN · box: the Guardian Box close, the note Mops wrote in the vent already inside (he laid it there at the end of
 *        the night, escape.js) with a pink corner still showing under the old notes; READ · note, close; "They know!";
 *        PACK · note covers the pink ("Safe.");
 *        "The scanner stops fur." / "It lets hair through."; the player is Mops (announced): EAT · poster (combine fix 6:
 *        no shed fur on the crate and no wipe step): the STAY IN HERE poster ("We don't need this
 *        anymore.", a pale square left; "You ATE it." / "Delicious."); Squatch again: PACK · box, PACK · bucket, the
 *        things off the walls (pale squares), "It looks so empty.", the ship's PA, PUT ON · label (FOR PICKUP.),
 *        GET IN · crate; Mops lays his beard hair over him on purpose ("So today you're a pile of hair."); the player is
 *        Mops: PUSH · pallet through the hall and the hallway to the mail room (a bump: "Oof!", a guest's "?", his bleat).
 *   54   (round 7, #116 to #118 pick A) the room as it is, his eyes in his crate: one upgraded robot rolls down the ramp
 *        ("NO FUR. PROCEED."), tells Mops "UPGRADE INSTALLED." / "WE CHECK EVERY CORNER NOW." / "AND EVERY CRATE."
 *        ("...I told them to check the corners."); two passengers board; the old robots load at the ramp; the robot
 *        opens the first crate and looks in ("They LOOK inside now."), then scans it and sends it up the ramp.
 *   55   the player is Mops: the bucket off his crate, SPILL · bucket by the floor vent ("SPILL. CLEANING EVERY CORNER."),
 *        KNOCK · crate once the robot is out cleaning ("Squatch! Get out." / "They're opening the crates."), and he steps
 *        out of the mail room; Squatch: CLIMB OUT · crate, HIDE · mailbox (or ROLL · ball); from its slot he watches his
 *        crate read as its stamp is written, another robot calls the name gross, then opened, scanned and sent up the ramp. Round 9,
 *        fixes 74 and 76: Mops leads the robots to the bay's far left, and Squatch sneaks into the big wall vent past
 *        their backs (the robots solid, their cones catch).
 *   56   in the vent room (its locked picture): Mops comes in; "They open every crate now." / "But goats walk right
 *        through." / "So make me a goat."; the snip with no close-up ("Take it. You need it more."); PICK UP · boomerangs at
 *        the TOYS box, PICK UP · jacket at Mops's caddy, the dress-up (the party closet's full-screen drag and drop, dress-up.js; "Disguised enough"); BLEAT ·
 *        Mops three times; "Two goats." in the shiny steel panel; the optional Infinite Nerf in the TOYS box (fix 80).
 *   57   (cut, round 9 fix 76) they leave by the big vent into the bay as two goats.
 *   58   the bay: the week's box comes down the ramp, PICK UP · box (Mops takes the mail); at the arch the robot's cone:
 *        "TWO GOATS?", BLEAT · robot; the player is Mops: GO · ship ("It's attached."), "GOAT. PROCEED."; Squatch:
 *        BOARD · scanner, the scan line down to the peeling beard, PRESS · beard, "HAIR..." "...PROBABLY." "PROCEED.";
 *        CLIMB · ramp, "Weent.", and in the room, right under the camera's red light, the beard slips off and falls into
 *        his paws; the ship goes.
 *   59   the office (a cutscene): the frame close, the tripod and stool, Isfred's five lines; "Later that evening..."
 *   60   the one tape, from the camera's corner (#123 pick A): PLAY · tape (a goat, then a very tall goat; the beard falls;
 *        "My best worker."), ZOOM · in on the tall one: "That is not a goat." / "A Wookiee!" / "Get me that ship."
 *   61   the cargo hold: OPEN · box, BITE · cake ("No fizz."), the call, HIDE · crate; the crew member walks down the
 *        stairs ("Out of the way, goat."); the player is Mops: BLEAT · crew ("Nice try."); the lid lifts: "Found him.",
 *        "He's with me.", "Then you're both off."; the chapter's end (14-ch1-day2.js ch1ChapterEnd: the tally card, then
 *        Chapter 2's Gas Stop).
 * Its progress lives in the game-state field ch1Pickup, and ch1Step is "pk-<step>" at each step the player controls, so
 * the step restart (↺) brings back the step he is on; the steps he does not control go back to the last one he did
 * (PK_RESTART_TO). Words: pickup-lines.js; places and times: pickup-place.js; drawings: pickup-art.js. Every drawing and
 * number is a PLACEHOLDER for Brian.
 */
import { bayDepthItems } from "./bay-depth.js";
import { STAR_SPLIT } from "./star-split.js";
import { goodbyeBubbles } from "./goodbyes.js";
import { boxHit, addMovers, setCarry, addKeeper, robotStep, addRobots, followGap, followSpot, freeFollow } from "./room-model.js";
// a pickup-day robot's straight roll toward (x, y): true there (pickup.js roll goes round things with it)
function pkRollStraight(b, x, y, speed, dt) {
  const d = Math.hypot(x - b.x, y - b.y);
  Math.abs(x - b.x) > 1 && (b.f = x < b.x ? -1 : 1);
  if (d <= speed * dt) return ((b.x = x), (b.y = y), true);
  b.x += ((x - b.x) * speed * dt) / d;
  b.y += ((y - b.y) * speed * dt) / d;
  return false;
}
const pkRobotKeeps = (box) => box.id !== "walkway";
// the steps from GO · ship to the top of the ramp: Squatch and Mops are on the walkway, under the scanner
const PK_ON_RAMP = Object.freeze(["goship", "claw", "board", "scanning", "peel", "proceed", "ramp", "climbing"]);
import { pickupWords } from "./pickup-lines.js";
import { PK_HOME, PK_HALL, PK_HALLWAY, PK_BAY, PK_BAY_PICKUP, PK_BAY_GONE, PK_SIGHT, PK_PACE, PK_CRATE, ROUTE_PUSH, COSTUME, PK_OFFICE, PK_HOLD, PK_VENT } from "./pickup-place.js";
import { pictureCutout, roomImage } from "./picture-cutout.js";
import * as dressUp from "./dress-up.js";
import { openFullScreen, closeFullScreen, fullScreenOpen } from "./fullscreen.js";
import { drawDisguisedSquatch, disguiseDrawn } from "./disguise-art.js";
import { drawToyBoomerangs, drawInfiniteNerf, drawNerfCloseup, NERF_CLOSE_BOX, drawCleaningCaddy, drawShinyPanel, drawToyRecorder } from "./pickup-vent-art.js";
import { thingsInFrontOf, VENT_BASELINES } from "./room-model.js";
import { withCameraLayer, BAY_CAMERA } from "./bay-camera.js";
import { drawBayVentPull, drawHallVentPull } from "./vent-pull.js";
import { HALL } from "./party-hall.js";
import { tickVent, moveTufts, ventTufts } from "./party-vent.js";
import { createPartySound } from "./party-sound.js";
import { drawTuft } from "./party-art.js";
import { BAY_VENT } from "./evening-place.js";
import { storyHeart } from "./mops-hearts.js";
import { FLY_SECONDS, starCountAt } from "./party-dance-stars.js";
import { plus } from "./party-dance-art.js";
import { pictureThingBox, drawnBoxKept } from "./drawn-bounds.js";
import { eggOn, eggYields, eggFree, eggDoubleTap } from "./egg-run.js";
import { pkHomePicture, drawFloorPatch, drawPkCrate, drawBucket, drawPuddle, drawSnackBag, drawNewRobotBits, drawScanLine, drawArchLight, drawPaleSquare, drawWallPatch, drawCostumePiece, drawBrochureCorner, COSTUME_PIECES, COSTUME_KIT, costumeDressed, drawCrayonCloseup, drawTagBox, drawShipAway, drawPhotoCorner, drawTapeScreen, drawHold, drawBiteCloseup, drawLidView } from "./pickup-art.js";
import { OFFICE_PANELS } from "./escape-office-art.js";
import { drawPassengerCase, drawMailboxEyes, drawGoatBeard, drawCrew } from "./pickup-people-art.js";
import { setMopsBeardLook, mopsBeardLook, mopsBeardLen, SNIPPED_BEARD_LEN } from "./mops-beard.js";
import { drawBedtimeSquatch, drawBedBlanket, drawCrateFront, BED_POSES } from "./bedtime-story.js";
import { ES_HOME, ES_DOORS, FOLLOW, ES_BAY, VENT_ROOM } from "./escape-place.js";
import { doorAt, doorTo, markDoor, freshTrail, followStep } from "./escape-doors.js";
import { markBox, blurBehind, drawHearts, drawPinnedBrochure, esWords } from "./escape-art.js";
import { drawNoteCloseup, drawDeskThings } from "./escape-vent-art.js";
import { drawBoxCloseup, NOTE_BOX, BOX_INNER } from "./guardian-box-art.js";
import { MORNING_THINGS } from "./home-morning-art.js";
import { LUNCH_SOLIDS, LUNCH_BOUNDS } from "./lunch-sneak-place.js";
import { createGuestArt } from "./guests.js";
import { coneFrom } from "./party-watch.js";
import { BAY_SOLIDS, coneOnBody, robotConeShow, watchTick, drawWatchCone, drawWatchMark, newGuard, guardTick, drawGuard } from "./bay-watch.js";
import { splitLine } from "./line-split.js";
import { partyLine, lockupCause } from "./party-lines.js";
import { adultPxFor, doorAdultPx } from "./room-sizes.js";
import { ballRuleOf, withinBallRadius, ballCount } from "./ball-rule.js";
import { createGuardianBoard, GB_STEPS } from "./pickup-guardian-board.js";
import { drawRipPieces } from "./pickup-rip.js";

export const PICKUP_ID = "ch1-pickup";
// The steps the player controls (ch1Step "pk-<step>"), in order. (jump() takes these, and "start".)
export const PICKUP_STEPS = Object.freeze(["box", "note", "packnote", "poster", "pack", "bucket", "snacks", "label", "getin", "push", "spill", "knock", "climb", "sneak", "tovent", "snip", "horns", "jacket", "dress", "practice", "ventout", "pickbox", "toscan", "botbleat", "goship", "board", "peel", "ramp", "tape", "cake", "bite", "hide", "crewbleat"]);
// The steps where the stick drives Mops (the rest drive Squatch).
const PK_MOPS_STEPS = Object.freeze(["poster", "push", "spill", "knock", "goship", "crewbleat"]);
// Where a step the player does not control goes back to on ↺.
export const PK_RESTART_TO = Object.freeze({
  wake: "box",
  noted: "note",
  boxed: "packnote",
  ate: "poster",
  labeling: "label",
  emptied: "snacks",
  stroke: "snip",
  inside: "getin",
  arrive: "push",
  watch: "push",
  knocked: "knock",
  spilled: "spill",
  held: "sneak",
  led: "tovent",
  ventin: "tovent",
  // (Brian 2026-12-08: Mops head-butts the Guardian board off the wall before Squatch comes in, pickup-guardian-board.js)
  ...Object.fromEntries(GB_STEPS.map((s) => [s, "tovent"])),
  tosnip: "snip",
  snipped: "snip",
  dresstalk: "horns",
  dressed: "practice",
  practiced: "practice",
  mirror: "practice",
  keepsake: "push",
  boxed58: "pickbox",
  seen58: "toscan",
  bleated58: "botbleat",
  claw: "goship",
  scanning: "board",
  proceed: "peel",
  climbing: "ramp",
  gone: "ramp",
  photo: "tape",
  taping: "tape",
  biting: "bite",
  call: "hide",
  crewdown: "hide",
  crewed: "crewbleat",
  found: "crewbleat",
});
// The doorway walks: which route each walking step follows, and its goal line.
const PK_ROUTES = Object.freeze({ push: ROUTE_PUSH });
const PK_WALK_CHIP = Object.freeze({ push: "chip-push" });
// (round 9, fix 76: the vent room's steps the player controls, and their goal lines, for coming back from the Nerf)
const PK_VENT_CHIP = Object.freeze({ horns: "chip-horns", jacket: "chip-get-jacket", ventout: "chip-vent-out" });
// (Brian 2026-12-08: "no need for individual instructions on putting on boomerangs, etc. - obvious to just put on all
// 3": the dress-up has no goal line and no PUT ON button; it is the party closet's full-screen drag and drop)

// His crate as it is drawn on the push (round 9, fix 70: the crate bed's look, the same in every room).
const PK_PUSHED_LOOK = Object.freeze({ bed: true, label: true, bucket: true });
// The optional drawing behind the crooked photo: its bonus stars (round 9, fix 75; PLACEHOLDER, as the party photo's 25).
const PK_KEEPSAKE_STARS = STAR_SPLIT.secrets.each; // the drawing is one of the 9 secrets
// His eye, in his units from his feet, facing right: the middle of the closed eye's arc the older program draws
// (60-frame-draw.js, from (17.5, -29) to (21, -29), its top at -30.4). The tear and the soft-eyes glisten start here.
const PK_MOPS_EYE = Object.freeze({ x: 19.3, y: -29.6 });
// How long his crate takes to slide from the mail room's opening into its place in the row (seconds). PLACEHOLDER.
const PK_SLIDE = 0.6;
export function createPickup(bridge) {
  const E = () => bridge.engine();
  const psound = createPartySound(() => bridge.engine());
  const pic = (src) => (typeof Image !== "undefined" ? roomImage(src) : null);
  const pics = { pickup: pic(PK_BAY_PICKUP), gone: pic(PK_BAY_GONE), vent: pic(VENT_ROOM.picture) };
  const L = () => {
    const e = E();
    return e ? e.get("ch1Pickup") : null;
  };
  const live = () => {
    const l = L(),
      e = E();
    return l && e && l.step && l.step !== "done" ? l : null;
  };
  // The room model (room-model.js): while Mops pushes his crate, his walk keeps the crate's reach off things too, and
  // the crate's floor is checked with everyone else's.
  const pushing = () => {
    const l = live();
    return !!(l && l.step === "push" && l.crate === "push" && E().get("moPose") !== "hidden");
  };
  // (the crate's floor, as crateFoot counts it: from `near` to `far` ahead of his feet, 18 behind them and 6 in front)
  setCarry((who, room) => {
    if (who !== "mops" || !pushing()) return null;
    const k = crateK(room);
    return { reach: (PK_CRATE.w + PK_CRATE.ahead + 4) * k - 25, f: E().pos("mops").f || 1, near: (PK_CRATE.ahead - 4) * k, far: (PK_CRATE.w + PK_CRATE.ahead + 4) * k, up: 18, down: 6 };
  });
  addKeeper((who) => who === "mops" && pushing() && lastMops && lastMops.room === E().room() && keepCrateClear(L(), lastMops, lastMops.f || 1));
  addRobots(() => {
    const l = live();
    return l && l.bots ? l.bots.map((b) => ({ who: "robot " + b.id, room: "hangar", x: b.x, y: b.y, keep: pkRobotKeeps })) : [];
  });
  addMovers(() => (pushing() ? [{ who: "crate", room: E().room(), ...pushedCrate(), box: crateFoot(pushedCrate()) }] : []));
  const guests = createGuestArt();
  // once snipped, the older program draws Mops's own beard at half length (mops-beard.js; Brian 2026-12-08, "1) A")
  setMopsBeardLook(() => {
    const l = live();
    return l && l.snipped ? { beardLen: SNIPPED_BEARD_LEN, snipped: true } : null;
  });
  let looseDrawn = false,
    drew = null,
    hallTufts = [], // the tufts the hall's floor vent drew this frame (hallVent), for the tests
    record = { steps: [], sounds: [] },
    lastMops = null,
    moMoving = false,
    driving = "";

  // ---------- small helpers ----------
  const sfx = (name) => (record.sounds.push(name), E().sfx(name));
  const pick = (name) => (record.sounds.push(name), bridge.playSoundPick(name));
  const go = (step, extra) => {
    Object.assign(L(), { step, t0: 0 }, extra || {});
    record.steps.push(step);
  };
  const chip = (id) => (E().set("ch1Chip", id ? pickupWords(id) : ""), E().chipNow());
  const control = (chipId) => {
    const e = E();
    e.set("ch1Step", "pk-" + L().step);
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
  // (round 9, fix 78a: at home the older program draws Mops at the room's scale, 3, not 1.15 times it, as evening.js
  // mopsScale does; at 1.15 times, his snipped beard was drawn above his chin: "after the janitor's beard got trimmed,
  // it moved up")
  const moScale = (room) => (room === "closet" ? sqScale(room) : sqScale(room) * 1.15);
  const botK = () => adultPxFor("hangar") / 47;
  const wait = (s) => E().until((dt) => (L().t0 += dt || 0) >= s);
  const at = (p, q, r) => Math.hypot(p.x - q.x, p.y - q.y) <= r;
  // A line split into bubbles of a readable length (line-split.js), each waiting for NEXT. `ear`: overheard.
  function sayP(who, id, style, ear) {
    const e = E();
    return splitLine(pickupWords(id)).map((part) => e.say(who, part, style || "say", !!ear));
  }
  const by = (i) => E().run(() => (L().talker = i));
  const gboard = createGuardianBoard({ E, L, go, sayP, sfx, pick, wait, bridgeWalk });
  const fresh = (extra) => ({
    step: "",
    t0: 0,
    cu: "",
    cuAt: -1,
    cover: 0,
    heartsAt: -1,
    posterEaten: false,
    furVent: {}, // the floor vent's fur rule (party-vent.js keeps its state here: cleared by ↺ and the chapter reset with the rest of ch1Pickup)
    slipAt: -1,
    beardOff: false,
    bucketOff: false,
    spill: null,
    passengers: null,
    packed: { box: false, bucket: false, snacks: false, label: false, top: false },
    walls: {},
    crate: "bed", // where his crate is: "bed" (home), "push", "row", "carry", "scan", "up", "ship"
    crateAt: null,
    trail: null,
    route: "",
    waved: {},
    bump: { still: 0, at: -10, by: "" },
    robotRead: false,
    bots: [],
    things: null,
    light: "",
    scan: null,
    talker: 0,
    guard: null,
    pose: "stand",
    faceT: 0,
    lidOpen: 0,
    roarAt: -1,
    crumbAt: -1,
    gulpAt: -1,
    scanSq: -1,
    place: "",
    box: null,
    watch: null,
    fur: false,
    furT: 0,
    ...(extra || {}),
  });
  // The bay's row in the mail room: a crate, then his crate (pickup-place.js PK_BAY.row).
  const freshThings = () => Object.fromEntries(PK_BAY.row.map((r) => [r.kind, { x: r.x, y: r.y, where: "row", open: 0 }]));
  const robot = (id, kind, p, f) => ({ id, kind, x: p.x, y: p.y, f: f || -1, a: null, route: [], speed: PK_PACE.roll, carry: "", seenT: 0, mark: "", phase: "idle" });

  // ---------- beat 53: the note ----------
  /** The escape is over: Squatch asleep at home the night before pickup day (escape.js handOff hands over here). */
  function start() {
    const e = E();
    record = { steps: [], sounds: [] };
    e.set("ch1Pickup", fresh());
    busy();
    driving = "";
    e.playAs("squatch");
    e.set("ch1D", false);
    e.set("ch1Night", false);
    e.set("costumeOn", false);
    e.enterRoom("closet", "QB");
    e.set("wardrobe", "closed");
    // (round 9, fix 61: asleep under the blanket Mops tucked round him the night before; he sits up and it slides off)
    e.set("sqPose", "lie");
    e.place("sq", PK_HOME.bed.x, PK_HOME.bed.y);
    e.set("moPose", "stand");
    e.place("mops", PK_HOME.mops.x, PK_HOME.mops.y);
    e.face("mops", -1);
    go("wake", { bed: { up: 0 } });
    e.queue([
      wait(1.0),
      e.until((dt) => (L().bed.up = Math.min(1, L().bed.up + (dt || 0) / 0.6)) >= 1),
      e.run(() => {
        L().bed = null;
        e.set("sqPose", "stand");
        e.place("sq", PK_HOME.wake.x, PK_HOME.wake.y);
        e.face("sq", -1);
        // (the closet stands open to the Guardian Box: the note is already in it, put there at the end of the night, escape.js)
        e.set("wardrobe", "open");
        go("box");
        control("chip-box");
      }),
    ]);
  }
  // OPEN · box: the Guardian Box, close; the new note already lies on top of the old ones, one pink corner still showing
  function openBox() {
    busy();
    sfx("open");
    go("note", { cu: "box", cover: 0 });
    control("chip-note");
  }
  // READ · note: the note, close (the one the player saw Mops write in the vent, in the same hand); his two lines; Mops's heart
  function readNote() {
    const e = E();
    busy();
    sfx("pickup");
    go("noted", { cu: "note", cuAt: e.time() });
    e.queue([
      e.tapWait(),
      e.run(() => (L().cu = "")),
      ...sayP("sq", "sq-know"),
      ...sayP("sq", "sq-not-mad"),
      e.run(() => (storyHeart("pk-not-mad") && (L().heartsAt = e.time()), (L().t0 = 0))),
      wait(PK_PACE.hold + 0.6),
      e.run(() => {
        L().heartsAt = -1;
        go("packnote", { cu: "box", cover: 0 });
        control("chip-pack-note");
      }),
    ]);
  }
  // PACK · note: the new note comes down on top and the pink is gone ("Safe."); Mops's two lines; the switch to Mops
  function packNote() {
    const e = E();
    busy();
    sfx("pickup");
    go("boxed", { cu: "box", cover: 0 });
    e.queue([
      e.until((dt) => (L().cover = Math.min(1, L().cover + (dt || 0) / 0.8)) >= 1),
      ...sayP("sq", "sq-safe", "whisper"),
      // (Brian 2026-11-28, combine fix 6: no shed fur on the crate and no wipe step; straight on to the poster as Mops)
      e.run(() => ((L().cu = ""), e.set("wardrobe", "closed"))),
      e.run(() => asMops("switch-poster", () => (go("poster"), control("chip-poster")))),
    ]);
  }
  // The switch to Mops, announced ("You are MOPS now." and why), then `then` once the card is gone.
  function asMops(whyId, then) {
    const e = E();
    driving = "mops";
    e.playAs("mops", pickupWords(whyId));
    e.queue([e.run(then)]);
  }
  function asSquatch(whyId, then) {
    const e = E();
    driving = "";
    e.playAs("squatch", pickupWords(whyId));
    e.queue([e.run(then)]);
  }
  // A thing painted in the locked home picture: the box of what is really painted inside `near` (drawn-bounds.js; round 9,
  // fix 68: the outline round the bucket sat down and to the right of it, a typed box), or `typed` until the picture loads.
  const grow = (b, k) => ({ x0: b.x0 - k, y0: b.y0 - k, x1: b.x1 + k, y1: b.y1 + k });
  // the bucket's goal line goes round the game's own drawn bucket (the home picture, v7, has none painted in it), else the typed box
  const bucketDrawn = () => {
    const d = bridge.homeBucketDrawn && bridge.homeBucketDrawn();
    return d && !d.away && d.x1 > d.x0 ? { x0: d.x0, y0: d.y0, x1: d.x1, y1: d.y1 } : PK_HOME.bucket;
  };
  const painted = (id, near, typed) => pictureThingBox("pk-home:" + id, pkHomePicture(), near) || typed;
  // EAT · poster: "We don't need this anymore." He eats it; a pale square where it hung. Then Squatch packs.
  function eatPoster() {
    const e = E();
    busy();
    e.face("mops", 1);
    go("ate");
    e.queue([
      ...sayP("mops", "mops-dont-need"),
      e.run(() => ((L().posterEaten = true), sfx("slurp"))),
      wait(0.5),
      ...sayP("sq", "sq-you-ate"),
      ...sayP("mops", "mops-delicious"),
      e.run(() => asSquatch("switch-pack", () => (go("pack"), control("chip-pack")))),
    ]);
  }
  function packBox() {
    busy();
    sfx("pickup");
    L().packed.box = true;
    go("bucket");
    control("chip-pack");
  }
  function packBucket() {
    busy();
    sfx("pickup");
    L().packed.bucket = true;
    go("snacks");
    control("chip-pack");
  }
  // PACK · snacks (a Chapter 2 plant): the snack bag from the snack bar goes into the crate, seen going in; then the PA
  // (round 9, fix 69: the things on the walls stay up on pickup day; Brian: "I'm fine either way")
  function packSnacks() {
    const e = E();
    busy();
    sfx("pickup");
    L().packed.snacks = true;
    go("emptied");
    e.queue([...sayP("pa", "pa-ship", "pa", true), e.run(() => (go("label"), control("chip-label")))]);
  }
  // PUT ON · label (fix 69): shown: he faces the crate and presses the FOR PICKUP label onto its front with his paw
  // (Brian: "we don't actually see the label being going on or him getting into the crate.")
  function putLabel() {
    const e = E();
    busy();
    e.face("sq", -1);
    go("labeling", { labelK: 0 });
    e.queue([
      e.until((dt) => (L().labelK = Math.min(1, L().labelK + (dt || 0) / PK_PACE.label)) >= 1),
      e.run(() => ((L().packed.label = true), sfx("grab"))),
      wait(0.4),
      e.run(() => (go("getin"), control("chip-get-in"))),
    ]);
  }
  // GET IN · crate (fix 69): Mops comes over: "In you go." over him; Squatch climbs over the rim and down into the crate
  // (shown); "Not a sound."; the bucket on top; the push
  function getIn() {
    const e = E();
    busy();
    go("inside");
    e.queue([
      ...bridgeWalk("mops", [{ x: PK_HOME.crateAt.x + 120, y: PK_HOME.crateAt.y }]),
      e.run(() => e.face("mops", -1)),
      ...sayP("mops", "mops-in"),
      e.run(() => {
        const s = e.pos("sq");
        Object.assign(L(), { climbIn: { k: 0, x: s.x, y: s.y } });
        e.set("sqPose", "hidden");
        // (off the picture while this draws him climbing in: the room does not draw him too)
        e.place("sq", -400, -400);
        sfx("hide");
      }),
      e.until((dt) => (L().climbIn.k = Math.min(1, L().climbIn.k + (dt || 0) / PK_PACE.climbIn)) >= 1),
      // (inside the crate: off the picture, so no room draws him; his bubbles point at the crate: speakerAt)
      e.run(() => (L().climbIn = null)),
      // (Brian 2026-11-30: the day's goodbye saying, goodbyes.js, the first half fits him just out of sight)
      ...goodbyeBubbles("pickup").map(([who, text]) => e.say(who, text)),
      ...sayP("mops", "mops-sound"),
      e.run(() => ((L().packed.top = true), sfx("grab"))),
      e.run(() => asMops("switch-push", startPush)),
    ]);
  }
  // A scripted walk of a few steps along `pts` (Mops never solid while he walks).
  function bridgeWalk(who, pts) {
    const e = E();
    return [
      ...pts.map((to) => e.until((dt) => (who === "mops" && e.moWalking(true), e.step(who, to.x, to.y, PK_PACE.walk, dt || 0)))),
      e.run(() => (who === "mops" && e.moWalking(false), e.still(who))),
    ];
  }
  // PUSH · pallet: the crate rolls out of the bed onto the floor, in front of Mops; the player walks him to the mail room
  function startPush() {
    const e = E(),
      l = L();
    l.crate = "push";
    e.place("mops", PK_HOME.pushFrom.x, PK_HOME.pushFrom.y);
    e.face("mops", 1);
    go("push", { route: "push" });
    control("chip-push");
  }

  // ---------- walking between rooms (the push, the sneak home) ----------
  function throughDoor(d) {
    const e = E(),
      l = L(),
      walker = driving === "mops" ? "mops" : "sq";
    const sq = e.pos("sq"),
      away = walker === "mops" && e.get("sqPose") === "hidden";
    away && e.place("sq", e.pos("mops").x, e.pos("mops").y);
    e.walkOff();
    away && e.place("sq", d.at.x, d.at.y);
    e.enterRoom(d.to, "QB");
    away && e.place("sq", sq.x, sq.y);
    e.set("ch1D", d.to === "hangar");
    e.place(walker, d.at.x, d.at.y);
    e.face(walker, d.f);
    if (walker === "sq" && e.get("moPose") !== "hidden") (((q) => e.place("mops", q.x, q.y))(followSpot(d.to, d.at, d.f)), e.face("mops", d.f), (l.trail = freshTrail()));
    sfx("open");
  }
  const walking = (l) => l.step === "push";
  const routeOf = (l) => PK_ROUTES[l.step] || {};
  function walkTick(l, dt) {
    const e = E(),
      who = driving === "mops" ? "mops" : "sq",
      p = e.pos(who),
      room = e.room();
    who === "sq" && followTick(l, dt);
    // 53: the push: guests wave at Mops; a bump; the hallway robot reads the label
    if (l.step === "push") pushTick(l, dt, room, p);
    if (l.step === "push" && room === "hangar" && at(p, PK_BAY.pushTo, PK_BAY.pushR)) return arriveRow();
    const d = doorAt(room, p);
    if (!d) return;
    const route = routeOf(l);
    if (route[room] === d.to || route[d.to] === room) (throughDoor(d), control(PK_WALK_CHIP[l.step]));
  }
  // Mops a step behind Squatch (his trail), while he walks
  function followTick(l, dt) {
    const e = E();
    if (e.get("moPose") === "hidden" || !l.trail) return;
    const to = freeFollow(followStep(l.trail, e.pos("sq"), e.pos("mops"), followGap(e.room())));
    e.moWalking(true);
    to ? e.step("mops", to.x, to.y, FOLLOW.speed, dt) : e.still("mops");
  }
  function pushTick(l, dt, room, m) {
    const e = E(),
      t = e.time();
    if (room === "hall") {
      for (const g of PK_HALL.guests) if (!l.waved[g.id] && at(m, g, PK_HALL.hiNear)) ((l.waved[g.id] = 1), e.ambient("tourist", pickupWords("guest-hi")));
      // a bump: he steers and the crate does not move (a table leg, a spill, a guest in the way)
      const moved = lastMops && Math.hypot(m.x - lastMops.x, m.y - lastMops.y) > 0.3;
      l.bump.still = e.steering() && !moved ? l.bump.still + dt : 0;
      if (l.bump.still > 0.25 && t - l.bump.at > PK_HALL.bumpEvery) {
        const g = PK_HALL.guests.slice().sort((a, b) => Math.hypot(a.x - m.x, a.y - m.y) - Math.hypot(b.x - m.x, b.y - m.y))[0];
        Object.assign(l.bump, { at: t, by: g.id, still: 0 });
        sfx("pop");
        e.ambient("sq", pickupWords("crate-oof"));
        e.ambient("mops", pickupWords("mops-weent"));
        pick("mops-bleat");
      }
    }
    if (room === "passage" && !l.robotRead && at(m, PK_HALLWAY.robot, 200)) ((l.robotRead = true), e.ambient("robot", pickupWords("robot-label")));
  }
  // The crate is in the mail room, second in the row. Mops waits at the opening; the room is shown as it is, his eyes in
  // his crate (r6 3:34: no slat view). One upgraded robot comes down the ramp (round 7, #117 and #118 pick A).
  function arriveRow() {
    const e = E(),
      l = L();
    busy();
    sfx("grab");
    const c = pushedCrate();
    l.crate = "row";
    l.things = freshThings();
    // (one last shove: the crate slides from where he left it in the opening to its place in the row)
    l.slideHis = { x: c.x, y: c.y, t: 0 };
    l.bots = [...oldBots(), robot("new0", "new", PK_BAY.rampTop, 1)];
    l.passengers = PK_BAY.passengers.map((q) => ({ id: q.id, wait: q.delay, at: 0, x: PK_BAY.board[0].x, y: PK_BAY.board[0].y, gone: false }));
    e.face("mops", -1);
    go("arrive");
    e.queue([...bridgeWalk("mops", [PK_BAY.mopsWait]), e.run(() => (e.face("mops", -1), watchRobot()))]);
  }
  // the old robots load at the ramp, facing it
  const oldBots = () => PK_BAY.oldLine.map((p, i) => Object.assign(robot("old" + i, "old", p, p.x > PK_BAY.archFront.x ? -1 : 1), { a: Math.atan2(PK_BAY.archFront.y - 30 - p.y, PK_BAY.archFront.x - p.x) }));
  const newIx = () => L().bots.findIndex((b) => b.id === "new0");

  // ---------- beat 54: the upgraded robot opens a crate ----------
  const moveTo = (b, to) => (b.route = [{ ...to }]);
  // a robot rolls along its route; true at its end. A thing it carries goes with it.
  // (round the bay's things where a leg of its route would cross one, room-model.js robotStep; the robots ride the
  // scanner's walkway on purpose, so it is not one of theirs)
  function roll(b, dt) {
    const to = b.route[0];
    if (!to) return true;
    robotStep("pk-" + b.id, b, to.x, to.y, b.speed, dt, "hangar", pkRollStraight, pkRobotKeeps) && b.route.shift();
    return !b.route.length;
  }
  const bots = (...ids) => L().bots.filter((b) => ids.includes(b.id));
  const rollAll = (ids) => E().until((dt) => bots(...ids).map((b) => roll(b, dt || 0)).every(Boolean));
  // where the robot stands at a crate in the row: behind it, looking down into it (never on the mail bags in front)
  const atCrate = (th) => ({ x: th.x - 30, y: th.y - 42 });
  // the robot carries one crate from the row out through the opening to the scan place under the arch
  function carrySteps(kind) {
    const e = E(),
      th = () => L().things[kind];
    return [
      e.run(() => (bots("new0")[0].route = [atCrate(th())])),
      rollAll(["new0"]),
      e.run(() => ((th().where = "carry"), (bots("new0")[0].route = PK_BAY.carry.map((q) => ({ ...q }))))),
      e.until((dt) => {
        const b = bots("new0")[0],
          done = roll(b, dt || 0);
        Object.assign(th(), { x: b.x + 20 * b.f, y: b.y - 4 });
        return done;
      }),
      e.run(() => (Object.assign(th(), { where: "scan", ...PK_BAY.scanAt }), (bots("new0")[0].a = -Math.PI / 2))),
    ];
  }
  function scanSteps(color) {
    const e = E();
    return [
      e.run(() => (L().scan = { k: 0 })),
      e.until((dt) => (L().scan.k = Math.min(1, L().scan.k + (dt || 0) / PK_PACE.scan)) >= 1),
      e.run(() => ((L().scan = null), (L().light = color), sfx(color === "red" ? "bzzt" : "bleep"))),
    ];
  }
  // a thing goes up the ramp onto the ship
  function upRamp(kind) {
    const e = E(),
      th = () => L().things[kind];
    return [
      e.run(() => (th().where = "up")),
      e.until((dt) => {
        const t = th();
        t.y -= (dt || 0) * 90;
        return t.y <= PK_BAY.rampTop.y;
      }),
      e.run(() => ((th().where = "ship"), (L().light = ""))),
    ];
  }
  // the robot back to the row, to wait by his crate
  const backToRow = () => [E().run(() => Object.assign(bots("new0")[0], { a: null, route: [PK_BAY.carry[2], PK_BAY.carry[1], PK_BAY.botsBack[0]].map((q) => ({ ...q })) })), rollAll(["new0"])];
  function watchRobot() {
    const e = E();
    go("watch");
    e.set("ch1Ship", true);
    e.queue([
      // down the ramp and through the arch: it passes
      e.run(() => (bots("new0")[0].route = [{ ...PK_BAY.rampFoot }, { ...PK_BAY.archFront }])),
      rollAll(["new0"]),
      e.run(() => (L().light = "green")),
      ...sayP("scanner", "scan-no-fur", "say", true),
      e.run(() => ((L().light = ""), (bots("new0")[0].route = [{ ...PK_BAY.mailIn }, { x: 712, y: 468 }]))),
      rollAll(["new0"]),
      e.run(() => ((bots("new0")[0].f = 1), (L().talker = newIx()))),
      ...sayP("robot", "bot-upgrade"),
      ...sayP("robot", "bot-corners"),
      ...sayP("robot", "bot-every-crate"),
      ...sayP("mops", "mops-told"),
      // the first crate in the row: open, looked into
      e.run(() => (bots("new0")[0].route = [{ x: 760, y: 512 }, atCrate(PK_BAY.row[0])])),
      rollAll(["new0"]),
      e.run(() => ((bots("new0")[0].a = Math.PI / 3), (L().things.crate.open = 1), sfx("open"))),
      ...sayP("sq", "sq-look-inside", "whisper"),
      e.run(() => ((L().things.crate.open = 0), sfx("pickup"))),
      ...carrySteps("crate"),
      ...scanSteps("green"),
      ...upRamp("crate"),
      ...backToRow(),
      e.run(() => (go("spill"), control("chip-spill"))),
    ]);
  }

  // ---------- beat 55: Mops gets him out ----------
  // (round 9, fix 71: the robot first, then the knock. Brian: "Mops should walk over and knock on the crate when the
  // robo janitor is not in the room looking at them." The bucket off his crate (a walk), to the floor vent, SPILL ·
  // bucket, the robot rolls out to clean; then KNOCK · crate.)
  function takeBucket() {
    const e = E();
    L().bucketOff = true;
    sfx("grab");
    control("chip-spill");
    e.chipNow();
  }
  // where the bucket stands on top of his crate in the row (drawPkCrate's bucket, about 40 k wide)
  const bucketBox = () => {
    const t = L().things && L().things.his,
      k = crateK("hangar");
    if (!t) return null;
    const cx = t.x + PK_CRATE.w * k * 0.22,
      top = t.y - (PK_CRATE.pallet + PK_CRATE.h) * k;
    return { x0: cx - 24 * k, y0: top - 44 * k, x1: cx + 24 * k, y1: top };
  };
  // SPILL · bucket by the floor vent: the robot must clean every corner, so it leaves the mail room; then the knock
  function spillBucket() {
    const e = E(),
      l = L();
    busy();
    pick("clang");
    sfx("slip");
    l.spill = { at: e.time() };
    go("spilled");
    e.queue([
      e.run(() => (L().talker = newIx())),
      ...sayP("robot", "bot-spill", "say", true),
      e.run(() => Object.assign(bots("new0")[0], { a: null, phase: "toclean", speed: PK_PACE.rush, route: [PK_BAY.carry[1], { x: 520, y: 470 }, { x: 330, y: 560 }, cleanSpot(0)].map((q) => ({ ...q })) })),
      // Mops steps back out of its way; once it is cleaning, far from the mail room, he goes to knock
      ...bridgeWalk("mops", [{ x: 330, y: 612 }]),
      e.until(() => bots("new0")[0].phase === "clean"),
      e.run(() => (go("knock"), control("chip-knock"))),
    ]);
  }
  function knock() {
    const e = E();
    busy();
    sfx("key");
    go("knocked");
    // (then he steps out of the mail room through its opening: knocking, he stood in the one gap under the row of crates,
    // and Squatch, climbing out in front of his crate, was boxed in by the crates, the wall and Mops and could not reach the
    // mailbox; the kid-play robot stopped there, 2026-11-28)
    e.queue([...sayP("mops", "mops-get-out"), ...sayP("mops", "mops-opening"), ...bridgeWalk("mops", PK_BAY.mopsOut), e.run(() => (e.face("mops", 1), asSquatch("switch-out", () => (go("climb"), control("chip-climb")))))]);
  }
  // the cleaning: round and round the puddle, its cone on the puddle (every corner)
  const cleanSpot = (u) => ({ x: PK_BAY.puddle.x + Math.cos(u) * (PK_BAY.puddle.rx + 34), y: PK_BAY.puddle.y + Math.sin(u) * (PK_BAY.puddle.ry + 22) });
  function cleanTick(l, dt) {
    const b = l.bots.find((q) => q.id === "new0");
    if (!b || !l.spill) return;
    if (b.phase === "toclean") roll(b, dt) && ((b.phase = "clean"), (b.u = 0));
    if (b.phase !== "clean") return;
    b.u = (b.u || 0) + dt * 0.9;
    const p = cleanSpot(b.u);
    b.f = p.x < b.x ? -1 : 1;
    Object.assign(b, p);
    b.a = Math.atan2(PK_BAY.puddle.y - b.y, PK_BAY.puddle.x - b.x);
  }
  function climbOut() {
    const e = E(),
      l = L();
    sfx("hide");
    e.set("sqPose", "stand");
    e.place("sq", PK_BAY.climbOut.x, PK_BAY.climbOut.y);
    e.face("sq", -1);
    l.pose = "stand";
    go("sneak", { climbed: true });
    control("chip-mailbox");
  }
  function rollUp() {
    const e = E(),
      l = L();
    e.still("sq");
    e.stopWalk && e.stopWalk();
    l.pose = "ball";
    e.set("sqPose", "ball");
    e.set("ch1DidBall", true);
    sfx("hide");
  }
  // The new robots' sight while he sneaks (bay-watch.js: the drawn cone on him for SIGHT.register seconds, "?" meanwhile);
  // rolled up, the ball rule (R43): only a robot within 70 of him, its cone on him, for 2 s.
  const botCone = (b) => coneFrom("pk-" + b.id, b.x, b.y - 20, b.a != null ? b.a : b.f > 0 ? 0 : Math.PI, { half: PK_SIGHT.half, len: PK_SIGHT.len });
  function botSees(b, dt) {
    const e = E(),
      s = e.pos("sq"),
      k = sqScale("hangar"),
      l = L();
    if (l.pose === "ball") {
      const B = ballRuleOf(e);
      b.seenT = 0;
      b.near = ballCount(b.near || 0, coneOnBody(botCone(b), s, k) && withinBallRadius(s.x, s.y, b.x, b.y, B.radius), dt);
      b.mark = b.near > 0 ? "?" : "";
      return b.near >= B.seconds;
    }
    b.near = 0;
    b.mark = watchTick(b, botCone(b), s, k, e.get("sqPose") !== "stand", dt);
    return b.mark === "!";
  }
  // (2026-11-28, an outside play check (d): on the last walk the robots' cones lay on him and nothing happened) In
  // the goat costume every robot watches the same way: its cone on him for SIGHT.register seconds puts a "?" over it,
  // and the costume holds (they see a goat: "Two goats."); only the fur showing is a catch (the peel, the ramp).
  const PK_COSTUME_WATCH = Object.freeze(["pickbox", "toscan", "botbleat", "goship", "board", "ramp"]);
  function costumeLookTick(l, dt) {
    const e = E(),
      s = e.pos("sq"),
      k = sqScale("hangar");
    for (const b of l.bots || []) b.look = !!watchTick(b, botCone(b), s, k, false, dt);
  }
  // 55: while he is out, the robot cleans by the vent and the old robots load; any robot that sees him: the FUR
  // alarm, a guard (the one capture rule).
  function sneakTick(l, dt) {
    const e = E();
    if (l.guard && e.get("ctrl")) guardFrame(l, dt);
    if (!l.guard && e.get("ctrl") && !e.current() && e.get("sqPose") !== "hidden")
      for (const b of l.bots) if (botSees(b, dt)) return alarm(b);
  }
  // The two floor vents, the bay's (its swirl is drawn in this picture) and the party hall's (its swirl drawn over the hall's
  // picture, hallVent below): the party's vent rule, party-vent.js. Too close, a tuft of fur lifts off him and drifts in;
  // staying, the fur goes in and the FUR alarm rings; in the bay's sneak a guard comes in toward where he stands, the one
  // capture rule ("by the vent"). Always, in every step of the day, whenever he can walk (the player has him, not Mops) and
  // stands near one (Brian, 2026-12-07, "Always, with 3 pauses": the goat-costume walk too, where the rule's fur still comes
  // off him; the hall's too, Brian 2026-12-04 "A" and 2026-12-08 "Build it, still first"); paused while he is hidden or
  // rolled up, while a scene plays itself, and while the alarm rings. (In the hall he is in the crate Mops pushes: hidden.)
  const floorVentIn = (room) => (room === "hangar" ? BAY_VENT.floor : room === "hall" ? HALL.vent : null);
  function ventTick(l, dt) {
    const e = E(),
      s = e.pos("sq"),
      room = e.room(),
      at = floorVentIn(room),
      F = l.furVent || (l.furVent = {}),
      // only the bay's sneak has a place to hide (the mailbox, the ball): there the alarm sends the guard and the one capture
      // rule. In every other step, and in the hall, the FUR alarm only rings (the bleep and the alarm's sound, no guard, no
      // catch): nothing to hide in, so no lockup he could not have avoided. It rings at most once in 8 seconds.
      hide = (l.step === "sneak" || l.step === "tovent") && room === "hangar",
      quiet = !hide && l.furRangAt != null && e.time() - l.furRangAt < 8;
    // (a new room: the tufts in the air are gone and his time near a vent starts over; the stuck ones stay on their grate)
    F.vent && F.room !== room && ((F.vent.tufts = []), (F.vent.t = 0));
    F.room = room;
    moveTufts(F, dt);
    const v = tickVent(F, dt, s, !quiet && !!at && !!e.get("ctrl") && !e.current() && e.playing() !== "mops" && !l.guard && e.get("sqPose") === "stand" && l.pose === "stand", false, at || BAY_VENT.floor, sqScale(at ? room : "hangar"));
    v === "warn" && psound.one("suction");
    if (v === "fur") {
      psound.one("suckIn");
      bridge.alarmSound();
      sfx("bleep");
      if (!hide) return void (l.furRangAt = e.time());
      l.guard = newGuard(s);
      l.furCaught = true; // (the card names the vent, not a robot: "A guard saw him by the vent." from the party's approved ids)
    }
  }
  // The one capture rule: a robot sees him; the FUR alarm; a guard comes in from the hallway toward where he was seen.
  function alarm(b) {
    const e = E(),
      l = L();
    b.mark = "!";
    bridge.alarmSound();
    sfx("bleep");
    l.guard = newGuard(e.pos("sq"));
  }
  function guardFrame(l, dt) {
    const e = E(),
      res = guardTick(l.guard, e.pos("sq"), sqScale("hangar"), e.get("sqPose") !== "stand", dt);
    if (res === "caught") {
      l.guard = null;
      e.catchSquatch(l.furCaught ? lockupCause("who-guard", "where-vent") : pickupWords("lockup-cause"));
      l.furCaught = false;
    } else if (res === "lost") {
      l.guard = null;
      l.furCaught = false;
      L().bots.forEach((b) => ((b.mark = ""), (b.seenT = 0)));
      e.lostYou(partyLine("note-lost"));
    }
  }
  // HIDE · mailbox (Brian's #118 B): inside the robot mailbox, his eyes in its slot; it stays quiet. The robot finishes the spill and comes back for his crate; he
  // watches it read, opened, scanned and sent up the ramp without him (the held moment).
  function hideMailbox() {
    const e = E(),
      l = L();
    busy();
    sfx("hide");
    l.pose = "stand";
    e.set("sqPose", "hidden");
    e.place("sq", PK_BAY.mailboxAt.x, PK_BAY.mailboxAt.y);
    go("held");
    e.queue([
      wait(PK_PACE.clean),
      e.run(() => Object.assign(bots("new0")[0], { phase: "back", a: null, speed: PK_PACE.roll, route: [{ x: 330, y: 560 }, { x: 520, y: 470 }, PK_BAY.carry[1], { x: 760, y: 512 }, atCrate(PK_BAY.row[1])].map((q) => ({ ...q })) })),
      rollAll(["new0"]),
      e.run(() => ((bots("new0")[0].a = Math.PI / 3), (L().talker = newIx()))),
      ...sayP("robot", "bot-ars-loading", "say", true),
      // (fix 72: another robot, its bubble over it)
      e.run(() => (L().talker = L().bots.findIndex((b) => b.id === "old0"))),
      ...sayP("robot", "robot-ars-gross", "say", true),
      e.run(() => (L().talker = newIx())),
      ...carrySteps("his"),
      e.run(() => ((L().things.his.open = 1), sfx("open"))),
      ...sayP("robot", "bot-one-box", "say", true),
      ...scanSteps("yellow"),
      e.run(() => ((L().light = "green"), sfx("bleep"))),
      ...sayP("scanner", "scan-no-fur", "say", true),
      e.run(() => ((L().things.his.open = 0), sfx("pickup"))),
      ...upRamp("his"),
      ...sayP("sq", "sq-on-ship", "whisper"),
      e.run(leadAway),
    ]);
  }
  // ---------- round 9, fixes 74 and 76: Mops leads the robots away; the sneak into the big vent ----------
  // (Brian: "you don't have to go through the janitors or anything ... That doesn't make sense", his r6 4:27 note
  // "Mops should lead the robots well away", and "let's move it to the vent")
  // Mops bleats and walks off to the bay's far left; the robots roll after him and gather round him there, their backs
  // to the big wall vent. No words.
  function leadAway() {
    const e = E(),
      l = L();
    busy();
    l.spill = null; // (the robot has cleaned it up)
    sfx("baa");
    go("led");
    for (const b of l.bots) {
      const to = PK_VENT.lead.bots[b.id];
      to && Object.assign(b, { phase: "lead", a: null, speed: PK_PACE.roll, route: [{ ...to }], mark: "" });
    }
    let i = 0;
    e.queue([
      e.until((dt) => {
        const pts = PK_VENT.lead.mops;
        e.moWalking(true);
        if (i < pts.length && e.step("mops", pts[i].x, pts[i].y, PK_PACE.walk, dt || 0)) i++;
        const rolled = L().bots.map((b) => roll(b, dt || 0)).every(Boolean);
        return i >= pts.length && rolled;
      }),
      e.run(() => (e.moWalking(false), e.still("mops"), e.face("mops", 1), facedAway())),
      wait(0.6),
      e.run(toVent),
    ]);
  }
  // the robots gathered round Mops, looking at him (left), their backs to the vent
  function facedAway() {
    for (const b of L().bots) Object.assign(b, { phase: "idle", a: Math.PI, f: -1, route: [] });
  }
  // Squatch out of the mailbox; the big vent is the goal (the bay's sneak rules: the robots are solid, their cones catch)
  function toVent() {
    const e = E(),
      l = L();
    e.set("sqPose", "stand");
    e.place("sq", PK_BAY.mailboxAt.x, PK_BAY.mailboxAt.y);
    e.face("sq", -1);
    l.pose = "stand";
    go("tovent");
    control("chip-to-vent");
  }
  // in through the big vent: the vent room (its locked picture); Mops comes in after him; 73's three lines, then 56
  function ventIn() {
    const e = E(),
      l = L();
    busy();
    sfx("hide");
    l.guard = null;
    e.enterRoom("duct", "QB");
    Object.assign(l, { place: "vent", got: { horns: false, jacket: false } });
    e.place("sq", PK_VENT.sqIn.x, PK_VENT.sqIn.y);
    e.face("sq", 1);
    go("ventin");
    // (Brian 2026-12-08: Squatch waits at the grate while Mops head-butts the Guardian board off the wall; then he comes in)
    gboard.start(ventTalk);
  }
  function ventTalk() {
    const e = E();
    e.queue([
      ...bridgeWalk("mops", [PK_VENT.mopsTo]),
      ...bridgeWalk("sq", [PK_VENT.sqIn]),
      e.run(() => (e.face("mops", -1), e.face("sq", 1))),
      // (round 9, fix 73: no hair trick; Brian: "can't we just have him in the crate?")
      ...sayP("sq", "sq-open-every"),
      ...sayP("mops", "mops-goats-through"),
      ...sayP("sq", "sq-make-goat"),
      e.run(costume),
    ]);
  }
  // ---------- beat 56: the goat costume ----------
  // (round 9, fix 79, his pick "A1": no close-up; Brian: "So when he cuts it, it's more of an emotional hit point.")
  // (Brian 2026-12-08: "Are we not showing him cutting his beard? It's hard to see when he's behind desk." He picked
  // "He'll step out in front of the desk for it" and "He bites it off": Mops walks out in front of the desk, Squatch
  // beside him; head bowed, he strokes his long beard, a tear at his eye; facing us, his head goes down to it, one chomp,
  // and his beard is half length, the cut half dropping into his hoof; a pause; "Take it. You need it more."; one heart;
  // Squatch hugs him. After the dress-up talk they walk back to where they were.)
  function costume() {
    const e = E();
    busy();
    e.set("sqPose", "stand");
    e.set("moPose", "stand");
    // (round 9, fix 76: in the vent room)
    e.place("sq", PK_VENT.snipSq.x, PK_VENT.snipSq.y);
    e.place("mops", PK_VENT.mopsTo.x, PK_VENT.mopsTo.y);
    e.face("mops", -1);
    e.face("sq", 1);
    go("stroke", { strokeAt: null, cutAt: null, chompAt: null, held: false });
    e.queue([
      // (round the desk's left end, not through it: Mops leads, Squatch follows once Mops is in front of the desk)
      ...routeWalk("mops", [PK_VENT.cutRoute.mopsBehind, PK_VENT.cutRoute.mopsFront, PK_VENT.cutMops], "sq", [PK_VENT.cutRoute.sqFront, PK_VENT.cutSq], 2),
      // (wait counts from the step's start, t0: each pause here starts its own count, so the walk out does not eat the
      // stroke and the line does not eat the hug)
      e.run(() => (e.face("mops", -1), e.face("sq", 1), (L().strokeAt = e.time()), (L().t0 = 0))),
      wait(PK_PACE.stroke),
      e.run(() => go("tosnip", { cutAt: e.time() })),
      wait(PK_PACE.lower),
      // one chomp: his beard is half length and the cut half drops into his hoof
      e.run(() => (sfx("grab"), Object.assign(L(), { snipped: true, held: true }), go("snipped", { chompAt: e.time() }))),
      wait(PK_PACE.chomp + PK_PACE.lift + PK_PACE.settle),
      ...sayP("mops", "mops-take-beard"),
      // (Squatch reacts to the beard before Mops goes on to the rest of the disguise: Brian 2026-12-08, "Squatch should
      // react to beard before ganitor points out other things to get")
      ...sayP("sq", "sq-your-beard"),
      ...sayP("mops", "mops-grows"),
      e.run(() => (storyHeart("pk-take-beard") && (L().heartsAt = e.time()), (L().held = false))),
      ...bridgeWalk("sq", [PK_VENT.cutHugSq]),
      e.run(() => ((L().hug = true), e.face("sq", 1), sfx("hide"), (L().t0 = 0))),
      wait(1.2),
      e.run(() => ((L().hug = false), (L().heartsAt = -1), dressTalk())),
    ]);
  }
  // Two walkers along their own waypoints: `lead` ("mops" or "sq") goes first and the other starts once the leader
  // has passed `after` of his waypoints (so they never walk into each other), then both still
  function routeWalk(lead, leadPath, other, otherPath, after) {
    const e = E();
    let i = 0,
      j = 0;
    return [
      e.run(() => ((i = 0), (j = 0))),
      e.until((dt) => {
        e.moWalking(true);
        const go1 = (who, path, k) => (k < path.length && e.step(who, path[k].x, path[k].y, PK_PACE.walk, dt || 0) ? k + 1 : k);
        i = go1(lead, leadPath, i);
        i >= after && (j = go1(other, otherPath, j));
        return i >= leadPath.length && j >= otherPath.length;
      }),
      e.run(() => (e.moWalking(false), e.still("mops"), e.still("sq"))),
    ];
  }
  // How Mops holds his head and beard during the cut (the engine's drawMops headDrop, sweep and mouth; his units): bowed
  // as he strokes his beard (it sways gently), down to it for the bite with his mouth open, closed at the chomp, then up.
  const CUT_BOW = 4,
    CUT_DOWN = 10;
  function cutPose(l, t) {
    const ease = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));
    if (l.step === "stroke") {
      if (l.strokeAt == null) return { headDrop: 0, sweep: 0, mouth: "" };
      const u = t - l.strokeAt;
      return { headDrop: CUT_BOW * ease(u / 0.6), sweep: Math.sin((u / 1.2) * Math.PI * 2) * 2.2 * ease(u / 0.6), mouth: "" };
    }
    if (l.step === "tosnip") {
      const u = ease((t - (l.cutAt || 0)) / PK_PACE.lower);
      return { headDrop: CUT_BOW + (CUT_DOWN - CUT_BOW) * u, sweep: 0, mouth: u > 0.55 ? "o" : "" };
    }
    if (l.step === "snipped" && l.chompAt != null) {
      const u = t - l.chompAt - PK_PACE.chomp;
      return { headDrop: CUT_DOWN * (1 - ease(u / PK_PACE.lift)), sweep: 0, mouth: "" };
    }
    return { headDrop: 0, sweep: 0, mouth: "" };
  }
  function dressTalk() {
    const e = E();
    go("dresstalk");
    e.queue([
      ...sayP("mops", "mops-wardrobe"),
      // (back from in front of the desk, where the story had them: Mops behind the desk, Squatch on the floor strip)
      // (round the desk's left end again: Squatch leads, Mops follows once Squatch is past the front of the desk)
      ...routeWalk("sq", [PK_VENT.cutRoute.sqFront, PK_VENT.hugSq], "mops", [PK_VENT.cutRoute.mopsFront, PK_VENT.cutRoute.mopsBehind, PK_VENT.mopsTo], 1),
      e.run(() => (e.face("mops", -1), e.face("sq", 1), go("horns"), control("chip-horns"))),
    ]);
  }
  // (round 9, fix 76: "remember, you can get like the horns from the toy box": PICK UP · boomerangs at the TOYS box; the
  // spare plain blue jacket from Mops's cleaning things: PICK UP · jacket at his caddy; then the dress-up)
  function pickHorns() {
    sfx("grab");
    L().got.horns = true;
    go("jacket");
    control("chip-get-jacket");
  }
  function pickJacket() {
    sfx("grab");
    L().got.jacket = true;
    startDress();
  }
  // (round 9, fix 80: the Infinite Nerf in the TOYS box, optional: a close-up, two foam balls fired and sucked back up,
  // Squatch's line, a tap closes it; the step he was on goes on)
  // (Brian 2026-11-28, "Let's do both recommended placements": the old toy tape recorder; Brian 2026-12-04, "Move to desk":
  // it rests on Mops's desk top and is a tap-only secret, no button, no yellow, no finger margin. A double tap on the drawn recorder (Brian 2026-12-07, as the crooked photo; one tap does nothing)
  // plays baby Squatch singing, Mops's eyes go soft, one heart; no words; a double tap again stops it)
  function toyTape() {
    const e = E(),
      l = L();
    sfx("key");
    if (l.tapeOn) return tapeOff(l);
    Object.assign(l, { tapeOn: true, tapeAt: e.time(), heartsAt: e.time() });
    bridge.playBaby && bridge.playBaby("singing");
    bridge.markEggFound && bridge.markEggFound("tape"); // a secret find (the scoreboard counts it)
  }
  // the recorder's tap box: the box of what is really drawn (drawn-bounds.js), the reels still, no finger margin
  const recorderBox = () => drawnBoxKept("pk-recorder", (c) => drawToyRecorder(c, PK_VENT.recorder, false, 0), { x0: PK_VENT.recorder.x0 - 6, y0: PK_VENT.recorder.y0 - 6, x1: PK_VENT.recorder.x1 + 6, y1: PK_VENT.recorder.y1 + 6 });
  bridge.addEgg &&
    bridge.addEgg({
      id: "tape",
      tapAt(e, x, y) {
        const l = live(),
          b = recorderBox();
        if (!l || l.place !== "vent" || e.room() !== "duct" || l.cu || !b || !eggOn(b, x, y, 0) || eggYields(e, x, y) || !eggFree(e)) return false;
        if (eggDoubleTap(e, "tape") !== "double") return true; // (the double-tap rule, as the crooked photo: one tap does nothing)
        toyTape();
        return true;
      },
      running: () => false,
    });
  function tapeOff(l) {
    l.tapeOn = false;
    l.heartsAt = -1;
    bridge.stopBaby && bridge.stopBaby();
  }
  function openNerf() {
    const e = E(),
      l = L();
    busy();
    sfx("grab");
    const back = l.step;
    Object.assign(l, { cu: "nerf", nerfAt: e.time(), nerfSeen: true });
    e.queue([wait(0.6), ...sayP("sq", "sq-infinite-nerf"), e.tapWait(), e.run(() => ((L().cu = ""), go(back), control(PK_VENT_CHIP[back])))]);
  }
  // The dress-up (Brian 2026-12-08: "the way he puts on clothes should be the same as how it's done for party - it's
  // not normal drag and drop now"): the party closet's own full-screen dress-up (dress-up.js) with pickup day's kit
  // (pickup-art.js COSTUME_KIT): drag a piece from the panel and drop it on him, it snaps to the spot nearest the drop
  // (silly results allowed: boomerangs on his chin stay there, and the meter fills only for a piece on its own spot);
  // drag one off to take it back. No goal line and no button (Brian 2026-12-08: "no need for individual instructions
  // on putting on boomerangs, etc. - obvious to just put on all 3"). With all three on their own spots: a ta-da hop,
  // then he is dressed. The outfit lives in the state (l.dress), so ↺ (a restart) brings back the empty dress-up.
  const DRESS_TADA = 0.6; // the ta-da hop's length (seconds), as the party's
  let dressView = null; // { outfit (the l.dress it is showing), drag, pop, tada }
  function startDress() {
    go("dress", { cu: "dress", dress: dressUp.newOutfit(COSTUME_KIT) });
    control("");
    openDress();
  }
  const dressLayout = () => {
    const o = fullScreenOpen();
    return o ? dressUp.layout(o.size().w, o.size().h, COSTUME_KIT) : null;
  };
  // the view follows the state's outfit: a restart puts a fresh one in the state, and the view starts over with it
  const dressSt = () => {
    const l = live();
    if (!l || !l.dress || !dressView) return null;
    if (dressView.outfit !== l.dress) Object.assign(dressView, { outfit: l.dress, drag: null, pop: null, tada: 0 });
    return dressView;
  };
  function openDress() {
    dressView = { outfit: L().dress, drag: null, pop: null, tada: 0 };
    openFullScreen({
      label: "dress-up",
      // holding ↺ restarts the dress-up with nothing on (the page's ↺ is under the full-screen view)
      restart: () => E().restartPart && E().restartPart(),
      // (the keys that would walk him in the room under the view do nothing while it is open)
      key: (code) => /^(Arrow|Key[WASD]$|Space$|Enter$)/.test(code),
      draw(ctx, w, h, t) {
        const st = dressSt();
        if (!st) return;
        const Ld = dressUp.layout(w, h, COSTUME_KIT);
        st.pop && (st.pop.t -= 1 / 60);
        dressUp.draw(ctx, Ld, st, t, Math.min(1, st.tada));
      },
      pointer(kind, x, y) {
        const st = dressSt(),
          Ld = dressLayout();
        if (!st || !Ld || st.tada > 0) return;
        const r = dressUp.pointer(st, Ld, kind, x, y);
        // (the party's sounds: a piece goes on, and the ta-da when he is dressed)
        r === "wear" && sfx("pickup");
        r === "wear" && costumeDressed(st.outfit) && (psound.one("tada"), (st.tada = 0.001));
      },
    });
  }
  // every frame: the view is open exactly while the dress-up is (a restart, a jump or the end closes it); the ta-da
  // hop runs on the game's clock, and when it ends he is dressed
  function dressViewTick(l, dt) {
    const st = dressSt();
    if (st && st.tada > 0 && (st.tada += (dt || 0) / DRESS_TADA) >= 1) return dressed();
    const want = !!(l && l.step === "dress" && l.cu === "dress" && l.dress);
    const o = fullScreenOpen(),
      ours = !!o && !!dressView && o.el && o.el.getAttribute("aria-label") === "dress-up";
    if (want && !ours) openDress();
    else if (!want && dressView) ((dressView = null), ours && closeFullScreen());
  }
  function dressed() {
    const e = E();
    dressView = null;
    closeFullScreen();
    busy();
    e.set("costumeOn", true);
    go("dressed", { cu: "", bleats: 0 });
    e.queue([wait(0.6), e.run(() => (go("practice"), control("chip-bleat")))]);
  }
  // PRACTICE · bleat: the first is a roar with a squeak on the end; the second is closer; the third is a bleat, more or less
  function practice() {
    const e = E(),
      l = L();
    busy();
    l.bleats++;
    l.roarAt = e.time();
    go("practiced");
    if (l.bleats === 1) {
      pick("squatch-roar");
      return e.queue([...sayP("sq", "sq-bleat-1"), ...sayP("mops", "mops-less-roar"), ...sayP("sq", "sq-cant-bleat"), ...sayP("mops", "mops-goat-today"), e.run(() => (go("practice"), control("chip-bleat")))]);
    }
    // the second try is halfway between a roar and a bleat, and Mops shakes his head (Brian 2026-12-08: the wordless
    // "baa" with sound lines read as nothing; he picked "Give it words")
    if (l.bleats === 2) {
      const f = e.pos("mops").f || -1,
        shake = [-f, f, -f, f].flatMap((d) => [e.run(() => e.face("mops", d)), wait(0.18)]);
      pick("squatch-roar");
      return e.queue([...sayP("sq", "sq-bleat-2"), ...shake, e.run(() => (go("practice"), control("chip-bleat")))]);
    }
    pick("mops-bleat");
    e.queue([
      ...sayP("sq", "sq-bleat-3"),
      ...sayP("mops", "mops-close-enough"),
      // (round 9, fix 76: the shiny steel panel on the vent room's wall: two goats)
      e.run(() => go("mirror")),
      ...bridgeWalk("mops", [PK_VENT.panelMops]),
      ...bridgeWalk("sq", [PK_VENT.panelSq]),
      e.run(() => (e.face("sq", -1), e.face("mops", -1), (L().mirrorOn = true))),
      ...sayP("mops", "mops-two-goats"),
      e.run(() => storyHeart("pk-two-goats") && (L().heartsAt = e.time())),
      ...sayP("mops", "mops-not-one"),
      ...sayP("sq", "sq-itches"),
      e.run(ventOut),
    ]);
  }

  // ---------- round 9, fix 76: out through the big vent, two goats (beat 57, the last walk out the front way, is cut) ----------
  function ventOut() {
    const e = E(),
      l = L();
    l.heartsAt = -1;
    l.mirrorOn = false;
    l.trail = freshTrail();
    go("ventout");
    control("chip-vent-out");
  }
  // The crayon drawing hidden behind the crooked photo, close (optional; round 7, #128 pick A); then TAKE · drawing takes it off the wall
  // (round 9, fixes 75 and 77: on the push through the hallway, as Mops, an optional bonus: he stops, the drawing shows, TAKE · drawing,
  // stars, and he carries on pushing. Brian: "So when the janitor is pushing the box through, then is when you get a chance to get the
  // drawing." Since 2026-11-30 a double tap on the photo starts it, egg-drawing.js; no button, no glow.)
  function liftPhoto() {
    const e = E();
    busy();
    sfx("grab");
    e.still("mops");
    go("push", { cu: "crayon", cuAt: e.time() });
    control("chip-push");
  }
  const l0 = () => L();
  // the keepsake's "+2" lands on the star count: paid once (ch1Keepsake), whatever happens after. The secret itself is recorded at the take (takeKeepsake)
  function pickupStarsLand(l) {
    const e = E();
    if (!l.keepFly || e.time() - l.keepFly.at < FLY_SECONDS) return;
    e.get("ch1Keepsake") || (e.addStars(l.keepFly.stars), e.set("ch1Keepsake", true));
    l.keepFly = null;
  }
  // the "+2" on its way from the drawing to the star count (top left: the page's own count, in game pixels)
  function drawKeepFly(ctx, l) {
    const e = E(),
      k = Math.min(1, (e.time() - l.keepFly.at) / FLY_SECONDS),
      cv = typeof document !== "undefined" && (document.querySelector("canvas[width='960']") || document.querySelector("canvas")),
      r = cv && cv.getBoundingClientRect(),
      c = starCountAt(0, 0),
      to = r && r.width ? { x: ((c.x + c.w / 2 - r.left) * 960) / r.width, y: ((c.y + c.h / 2 - r.top) * 640) / r.height } : { x: 100, y: 20 },
      from = { x: 480, y: 300 },
      u = k * k * (3 - 2 * k);
    plus(ctx, from.x + (to.x - from.x) * u, from.y + (to.y - from.y) * u, l.keepFly.stars, 56 + (20 - 56) * u, 1);
    return { k: +k.toFixed(2), to };
  }
  function takeKeepsake() {
    const e = E();
    busy();
    sfx("pickup");
    // (the bonus once: a ↺ on the push offers the photo again, but its stars are not paid twice)
    // (the stars fly from the drawing up to the star count and are added as they land: round 9, the keepsake's stars,
    // as fix 14's dance stars do; pickupStarsLand pays them once)
    // recorded like the other eight secrets: in the game state and in the saved list at once (a repeat is ignored); its 2 stars are
    // not paid by the scoreboard's find callback (it skips "drawing") but when the "+2" lands, once
    bridge.markEggFound && bridge.markEggFound("drawing");
    e.get("ch1Keepsake") || (l0().keepFly = { at: e.time(), stars: PK_KEEPSAKE_STARS });
    go("keepsake", { cu: "crayon", kept: true, starsAt: e.time() });
    e.queue([...sayP("sq", "sq-comes-with"), ...sayP("mops", "mops-tied"), e.run(() => ((L().cu = ""), go("push"), control("chip-push")))]);
  }

  // ---------- beat 58: through the scanner ----------
  // out of the big vent into the bay, the two of them (58 begins)
  function toBay() {
    const e = E(),
      l = L();
    l.tapeOn && tapeOff(l);
    sfx("hide");
    e.enterRoom("hangar", "QB");
    e.set("ch1D", true);
    e.set("sqPose", "stand");
    e.set("moPose", "stand");
    e.place("sq", PK_VENT.outSq.x, PK_VENT.outSq.y);
    e.place("mops", PK_VENT.outMops.x, PK_VENT.outMops.y);
    e.face("sq", -1);
    e.face("mops", -1);
    e.set("ch1Ship", true);
    l.place = "bay";
    l.things = null;
    l.bots = [Object.assign(robot("r0", "new", PK_BAY.rampBot, -1), { a: Math.PI * 0.92 }), robot("old0", "old", { x: 760, y: 520 }, 1), robot("old1", "old", { x: 820, y: 600 }, 1)];
    l.box = { x: PK_BAY.rampTop.x, y: PK_BAY.rampTop.y, where: "ramp" };
    l.trail = freshTrail();
    go("pickbox");
    control("chip-box58");
  }
  function pickBox() {
    const e = E();
    busy();
    sfx("grab");
    L().box.where = "sq";
    go("boxed58");
    e.queue([...sayP("sq", "sq-my-box"), e.run(() => (L().box.where = "mops")), ...sayP("mops", "mops-mail"), e.run(() => (go("toscan"), control("chip-scanner")))]);
  }
  // at the foot of the ramp, the robot's cone holds him: "?"
  function heldAtRamp() {
    const e = E();
    busy();
    const r = bots("r0")[0];
    r.mark = "?";
    L().talker = 0;
    go("seen58");
    e.queue([...sayP("robot", "bot-two-goats"), e.run(() => (go("botbleat"), control("chip-bleat-robot")))]);
  }
  function bleatRobot() {
    const e = E();
    busy();
    // (his practiced bleat, the one practice ended on: Brian 2026-12-08, "Ramp uses his practiced bleat")
    pick("mops-bleat");
    go("bleated58", { roarAt: e.time() });
    e.queue([
      ...sayP("sq", "sq-bleat-3"),
      ...sayP("robot", "bot-odd-goat"),
      ...sayP("mops", "mops-cousin"),
      ...sayP("robot", "bot-compute"),
      e.run(() => ((bots("r0")[0].mark = ""), asMops("switch-board-mops", () => (go("goship"), control("chip-go-ship"))))),
    ]);
  }
  // 58 (round 9, fixes 81 and 82): Mops walks into the arch himself; his feet inside it start the scan, no button
  // (Brian: "You should just be able to walk through the scanner and not have anything else happen."). The scanner
  // passes him; the robot notes the beard; he says it is his and walks on (Brian: "he says, my beard is not company
  // equipment, and just walks on.").
  const inArch = (p) => p.x >= PK_BAY.arch.x0 + 30 && p.x <= PK_BAY.arch.x1 - 30 && p.y >= PK_BAY.arch.y0 && p.y <= PK_BAY.arch.y1 + 8;
  function mopsThrough() {
    const e = E(),
      l = L();
    busy();
    e.still("mops");
    go("claw");
    e.queue([
      ...bridgeWalk("mops", [PK_BAY.rampFoot]),
      e.run(() => ((L().light = "green"), sfx("bleep"))),
      ...sayP("scanner", "scan-goat", "say", true),
      e.run(() => ((L().light = ""), (L().talker = 0))),
      ...sayP("robot", "bot-company-equipment"),
      ...sayP("mops", "mops-beard-not-equipment"),
      ...bridgeWalk("mops", [PK_BAY.mopsTop]),
      e.run(() => asSquatch("switch-board-sq", () => (go("board"), control("chip-board")))),
    ]);
    l.mopsBox = true;
  }
  // 58 (round 9, fixes 81 and 83): Squatch walks into the arch himself (no button); in the room, no close-up, the scan
  // light sweeps down him; at his chin one corner of the beard flaps loose with a small "!"; PRESS · beard (the big
  // button, or a tap on him) presses it back; the scanner's three bubbles; he walks on. Too slow and the robot by the
  // ramp sees the fur: the one catch (the same rule as the last walk's slipped beard, COSTUME). Brian: "I think it's a
  // close-up of Sasquatch's beard or something like that. It doesn't work at all."
  function board() {
    const e = E();
    busy();
    e.still("sq");
    go("scanning", { scanSq: 0 });
    e.queue([
      ...bridgeWalk("sq", [PK_BAY.rampFoot]),
      e.until((dt) => (L().scanSq = Math.min(1, L().scanSq + (dt || 0) / PK_PACE.scanDown)) >= 1),
      e.run(() => (sfx("slip"), go("peel", { cu: "", pressed: false, peelT: 0 }), control("chip-press-beard"))),
    ]);
  }
  function pressPeel() {
    const e = E();
    busy();
    sfx("grab");
    go("proceed", { pressed: true });
    e.queue([
      wait(0.5),
      e.run(() => (L().light = "yellow")),
      ...sayP("scanner", "scan-hair-58", "say", true),
      ...sayP("scanner", "scan-probably", "say", true),
      e.run(() => ((L().light = "green"), sfx("bleep"))),
      ...sayP("scanner", "scan-proceed", "say", true),
      // (the scan is over: the goal line moves on to the ramp with the button; an outside play check, 2026-11-28)
      e.run(() => ((L().light = ""), (L().scanSq = -1), go("ramp"), control("chip-ramp"))),
    ]);
  }
  // CLIMB · ramp: halfway up, "Weent.", and in the room, right under the camera's red light, the beard slips off and
  // falls into his paws (r6 7:46: no close-up); he goes on up holding it
  function climbRamp() {
    const e = E(),
      half = { x: PK_BAY.rampFoot.x, y: (PK_BAY.rampFoot.y + PK_BAY.rampTop.y) / 2 };
    busy();
    go("climbing");
    e.queue([
      ...bridgeWalk("sq", [half]),
      ...sayP("sq", "sq-weent", "whisper"),
      e.run(() => ((L().slipAt = e.time()), (L().t0 = 0), sfx("slip"))),
      wait(PK_PACE.slip),
      e.run(() => (L().beardOff = true)),
      ...bridgeWalk("sq", [PK_BAY.rampTop]),
      e.run(() => {
        e.set("sqPose", "hidden");
        e.set("moPose", "hidden");
        e.place("sq", -400, -400);
        e.place("mops", -400, -400);
        go("gone", { place: "gone", goneAt: e.time(), bots: [] });
        L().t0 = 0;
      }),
      wait(PK_PACE.gone),
      e.run(toOffice),
    ]);
  }

  // ---------- beat 59: where's Mops? (a cutscene) ----------
  // The office on photo day: the frame on the desk, close, then the camera on its tripod, the stool, Isfred, the new robot.
  function toOffice(noFrame) {
    const e = E();
    busy();
    // (the walk log follows his feet: he leaves the bay from the top of the ramp, and nobody is drawn in the office)
    e.set("sqPose", "hidden");
    e.place("sq", PK_BAY.rampTop.x, PK_BAY.rampTop.y);
    e.enterRoom("office", "QB");
    e.set("ch1D", false);
    e.set("ch1Ship", false);
    // (the office's own drawing draws Isfred and a robot while ch1Office is on: 12-ch1-redesign.js drawCh1OfficeRoom)
    e.set("ch1Office", true);
    e.set("sqPose", "hidden");
    e.set("moPose", "hidden");
    // (nobody of theirs is in the office; Squatch's place, hidden, is where the tape's big button works)
    e.place("sq", 480, 560);
    e.place("mops", -400, -400);
    go("photo", { place: "", bots: [], box: null, cu: noFrame === true ? "" : "frame", cuAt: e.time() });
    L().t0 = 0;
    e.queue([
      wait(noFrame === true ? 0 : PK_PACE.hold + 0.6),
      e.run(() => (L().cu = "")),
      ...sayP("official", "isfred-photo"),
      ...sayP("robot", "bot-not-here"),
      ...sayP("official", "isfred-not-here"),
      ...sayP("robot", "bot-replaced-shipment"),
      ...sayP("official", "isfred-tapes"),
      e.card("later", pickupWords("card-later")),
      e.run(() => (go("tape", { cu: "tape", tape: { k: 0, zoom: "", next: "play" } }), control("chip-tapes"))),
    ]);
  }

  // ---------- beat 60: the security tape ----------
  // One clip from the bay's camera, upper right (round 7, #123 pick A): PLAY · tape, then ZOOM · in on the tall goat.
  // The one to press now is bright. (The Mop-Off's star is cut, #130: no star zoom and no "Star Ganitor.")
  const TAPE_BUTTON = Object.freeze({ play: "button-play", zoom: "button-zoom" });
  function tapePress(id) {
    const e = E(),
      tp = L().tape;
    if (id !== tp.next) return;
    busy();
    sfx("key");
    go("taping");
    const back = (next) => e.run(() => ((L().tape.next = next), go("tape"), control("chip-tapes")));
    // (round 9, fix 53) first the Mop-Off on the tape: the robots high-fiving over their streaky side, his side
    // sparkling; Isfred's two lines; then the ramp clip and "My best worker."
    const roll = () => e.until((dt) => (L().tape.k = Math.min(1, L().tape.k + (dt || 0) / PK_PACE.tape)) >= 1);
    if (id === "play")
      return e.queue([
        e.run(() => ((L().tape.clip = "mopoff"), (L().tape.k = 0))),
        roll(),
        ...sayP("official", "isfred-tape-once"),
        ...sayP("official", "isfred-tape-cares"),
        e.run(() => ((L().tape.clip = ""), (L().tape.k = 0))),
        roll(),
        ...sayP("official", "isfred-best"),
        back("zoom"),
      ]);
    tp.zoom = "tall";
    e.queue([...sayP("official", "isfred-not-goat"), ...sayP("official", "isfred-wookiee"), ...sayP("official", "isfred-ship"), e.run(toHold)]);
  }

  // ---------- beat 61: the call to the ship ----------
  // The cargo hold: their crate, stamp side out; the beard off and in his lap (it itches); this week's box on the crate.
  function toHold() {
    const e = E(),
      l = L();
    busy();
    e.set("ch1Office", false);
    e.place("sq", PK_HOLD.sq.x, PK_HOLD.sq.y);
    e.enterRoom("hangar", "QB");
    e.set("ch1D", true);
    e.set("costumeOn", true);
    Object.assign(l, { place: "hold", crate: "ship", cu: "", tape: null, crewAt: null, bots: [], things: null, box: { ...PK_HOLD.crate, where: "crate" } });
    e.set("sqPose", "stand");
    e.set("moPose", "stand");
    e.place("sq", PK_HOLD.sq.x, PK_HOLD.sq.y);
    e.place("mops", PK_HOLD.mops.x, PK_HOLD.mops.y);
    e.face("sq", 1);
    e.face("mops", -1);
    go("cake");
    control("chip-hold");
  }
  function openCake() {
    busy();
    sfx("open");
    L().box.where = "open";
    go("bite", { cu: "bite", bitten: false });
    control("chip-bite"); // (fixer 2 (g): the chip names the step, BITE · cake)
  }
  function biteCake() {
    const e = E();
    busy();
    sfx("slurp");
    go("biting", { bitten: true });
    e.queue([
      wait(0.6),
      ...sayP("sq", "sq-no-fizz"),
      e.run(() => (L().cu = "")),
      ...sayP("sq", "sq-fizzy-mars"),
      e.run(() => storyHeart("pk-going") && (L().heartsAt = e.time())),
      ...sayP("mops", "mops-going-there"),
      e.run(() => ((L().heartsAt = -1), go("call"), sfx("bleep"))),
      ...sayP("ups", "ship-call", "say", true),
      ...sayP("ups", "ship-tapes", "say", true),
      ...sayP("ups", "ship-wookiee", "say", true),
      ...sayP("ups", "ship-search", "say", true),
      ...sayP("sq", "sq-where"),
      ...sayP("mops", "mops-mean-you"),
      ...sayP("sq", "sq-sasquatch"),
      e.run(() => (go("hide"), control("chip-hide-crate"))),
    ]);
  }
  // HIDE · crate: he hides (his eyes in the crate); the crew member walks down the stairs toward it (r6 9:15) and stops
  // at Mops: "Out of the way, goat."; the player is Mops (round 7, topic F).
  const crewTo = (to) =>
    E().until((dt) => {
      const c = L().crewAt,
        d = Math.hypot(to.x - c.x, to.y - c.y),
        v = PK_PACE.walk * (dt || 0);
      Math.abs(to.x - c.x) > 1 && (c.f = to.x < c.x ? -1 : 1);
      if (d <= v) return (Object.assign(c, { x: to.x, y: to.y }), true);
      c.x += ((to.x - c.x) * v) / d;
      c.y += ((to.y - c.y) * v) / d;
      return false;
    });
  function hideCrate() {
    const e = E();
    busy();
    sfx("hide");
    e.set("sqPose", "hidden");
    go("crewdown", { crewAt: { ...PK_HOLD.crewTop, f: 1 } });
    L().t0 = 0;
    e.queue([
      wait(0.4),
      e.run(() => sfx("key")),
      crewTo(PK_HOLD.crewFoot),
      e.run(() => sfx("key")),
      // Mops steps between him and the crate
      ...bridgeWalk("mops", [PK_HOLD.mopsBlock]),
      e.run(() => e.face("mops", -1)),
      crewTo(PK_HOLD.crewStop),
      ...sayP("ups", "crew-out-of-way"),
      e.run(() => asMops("switch-crew", () => (go("crewbleat"), control("chip-crew")))),
    ]);
  }
  // BLEAT · crew: it fails ("Nice try."); he walks round Mops to the crate; inside, the lid lifts: "Found him."
  function bleatCrew() {
    const e = E();
    busy();
    pick("mops-bleat");
    go("crewed");
    e.queue([
      ...sayP("mops", "mops-bleat-crew"),
      ...sayP("ups", "crew-nice-try"),
      ...bridgeWalk("mops", [{ x: PK_HOLD.mopsBlock.x + 40, y: PK_HOLD.mopsBlock.y + 50 }]),
      crewTo(PK_HOLD.crewLid),
      e.run(() => (go("found", { cu: "lid", lift: 0 }), (L().t0 = 0))),
      e.until((dt) => (L().lift = Math.min(1, L().lift + (dt || 0) / PK_PACE.lid)) >= 1),
      e.run(() => (L().t0 = 0)),
      wait(0.4),
      e.run(() => {
        Object.assign(L(), { cu: "", crew: true });
        e.set("sqPose", "stand");
        e.place("sq", PK_HOLD.crate.x + 110, PK_HOLD.crate.y + 16);
        e.face("sq", -1);
      }),
      // The rip (Brian 2026-12-11, Snack Quest Chat, "go ahead"): where the plain "Found him." was, the crew pulls the
      // disguise off him. The jacket, the two boomerangs and the beard fly away (pickup-rip.js, the game's own
      // drawings) and the costume switch goes off for the rest of the chapter, the tally card included. "Nice try." is
      // already said at the bleat (#133), so it is not said twice here. Each line waits for a tap.
      // he steps over to Squatch's side first (walk only, no extra tap), so the disguise comes off him, away from the crew
      crewTo(PK_HOLD.crewRip),
      e.run(() => (L().crewAt.f = 1)),
      ...sayP("ups", "crew-hold-still"),
      e.run(() => (e.set("costumeOn", false), (L().ripAt = e.time()), (L().t0 = 0), sfx("grab"))),
      wait(PK_PACE.rip),
      e.run(() => (L().ripAt = -1)),
      ...sayP("sq", "sq-my-disguise"),
      ...sayP("ups", "crew-no-goat"),
      ...sayP("ups", "crew-stay"),
      // Mops steps between them
      ...bridgeWalk("mops", [{ x: PK_HOLD.crate.x - 60, y: PK_HOLD.crate.y + 40 }]),
      e.run(() => e.face("mops", -1)),
      ...sayP("mops", "mops-with-me"),
      e.run(() => storyHeart("pk-with-me") && (L().heartsAt = e.time())),
      ...sayP("ups", "crew-both-off"),
      e.run(chapterEnd),
    ]);
  }
  // The end of Chapter 1: the older program's tally card, then Chapter 2's Gas Stop (14-ch1-day2.js ch1ChapterEnd).
  function chapterEnd() {
    const e = E();
    L().heartsAt = -1;
    L().step = "done";
    record.steps.push("done");
    chip("");
    e.chapterEnd();
  }

  // 54: two passengers come in from the hallway and walk up the ramp onto the ship
  function passengerTick(l, dt) {
    const B = PK_BAY.board;
    for (const p of l.passengers) {
      if (p.gone) continue;
      if ((p.wait -= dt) > 0) continue;
      const to = B[p.at + 1];
      if (!to) {
        p.gone = true;
        continue;
      }
      const d = Math.hypot(to.x - p.x, to.y - p.y),
        v = PK_PACE.board * dt;
      p.f = to.x < p.x - 1 ? -1 : 1;
      if (d <= v) ((p.x = to.x), (p.y = to.y), p.at++);
      else ((p.x += ((to.x - p.x) * v) / d), (p.y += ((to.y - p.y) * v) / d));
    }
    l.passengers.every((p) => p.gone) && (l.passengers = null);
  }
  // ---------- every frame ----------
  function tick(dt) {
    const l = live(),
      e = E();
    // (the toy tape's song ends with the vent room, a restart, or its own end: baby-voice.js keeps it outside the state)
    if (bridge.babyNow && bridge.babyNow() === "singing" && !(l && l.tapeOn && e.room() === "duct")) bridge.stopBaby();
    dressViewTick(l, dt);
    if (!l) {
      if (driving && e) ((driving = ""), e.playAs("squatch"));
      return;
    }
    if (l.tapeOn && (e.room() !== "duct" || e.time() - l.tapeAt >= PK_VENT.recorderSeconds)) tapeOff(l);
    dt = dt || 0;
    const free = e.get("ctrl") && !e.current();
    // the pushed crate is solid: a step that would put it in something is taken back (room-model.js)
    l.step === "push" && l.crate === "push" && lastMops && lastMops.room === e.room() && keepCrateClear(l, lastMops, lastMops.f || 1);
    const m = e.pos("mops");
    moMoving = !!lastMops && Math.hypot(m.x - lastMops.x, m.y - lastMops.y) > 0.3;
    if (free && walking(l)) walkTick(l, dt);
    l.slideHis && (l.slideHis.t += dt) >= PK_SLIDE && (l.slideHis = null);
    lastMops = { ...m, room: e.room() };
    // 54: the passengers walk in and board; 55: the robot cleans round the spill; the sneak to the mailbox
    if (l.passengers) passengerTick(l, dt);
    pickupStarsLand(l);
    if (E().room() === "hangar" && l.spill) cleanTick(l, dt);
    ventTick(l, dt);
    if ((l.step === "sneak" || l.step === "tovent") && free) sneakTick(l, dt);
    if (PK_COSTUME_WATCH.includes(l.step) && e.room() === "hangar" && e.get("costumeOn") && e.get("sqPose") === "stand") costumeLookTick(l, dt);
    else for (const b of l.bots || []) b.look = false;
    if (free && l.pose === "ball" && (l.step === "sneak" || l.step === "tovent") && e.steering()) ((l.pose = "stand"), e.set("sqPose", "stand"));
    // (round 9, fixes 74 and 76) into the big vent; in the vent room Mops a step behind him; out by the grille
    if (l.step === "tovent" && free && !l.guard && l.pose === "stand" && at(e.pos("sq"), ES_BAY.ventStand, ES_BAY.ventReach - 10)) ventIn();
    if (l.step === "ventout" && free) (followTick(l, dt), at(e.pos("sq"), PK_VENT.exitAt, PK_VENT.exitR) && toBay());
    if (l.cu && free) (e.still("sq"), l.step === "push" && e.still("mops"));
    // 58: the week's box comes down the ramp; at the foot of the ramp the robot's cone holds him
    if (l.box && l.box.where === "ramp") {
      l.box.y += dt * 110;
      l.box.x += ((PK_BAY.box.x - PK_BAY.rampTop.x) / (PK_BAY.box.y - PK_BAY.rampTop.y)) * dt * 110;
      l.box.y >= PK_BAY.box.y && Object.assign(l.box, { ...PK_BAY.box, where: "floor" });
    }
    if (l.step === "toscan" && free && at(e.pos("sq"), PK_BAY.archFront, 50)) heldAtRamp();
    if (l.step === "spill" && free && !l.bucketOff && at(e.pos("mops"), PK_BAY.knockAt, PK_BAY.knockR)) takeBucket();
    if (l.step === "goship" && free && inArch(e.pos("mops"))) mopsThrough();
    if (l.step === "board" && free && inArch(e.pos("sq"))) board();
    if (l.step === "peel" && free && (l.peelT = (l.peelT || 0) + dt) >= COSTUME.slipAfter + COSTUME.furCatch) ((l.peelT = 0), e.catchSquatch(pickupWords("lockup-cause")));
    // 58: Mops stays a step behind him in the bay until the scanner (he carries the mail)
    if (free && (l.step === "pickbox" || l.step === "toscan") && l.trail && e.get("moPose") !== "hidden") {
      const to = freeFollow(followStep(l.trail, e.pos("sq"), e.pos("mops"), followGap(e.room())));
      e.moWalking(true);
      to ? e.step("mops", to.x, to.y, FOLLOW.speed, dt) : e.still("mops");
    }
  }

  // ---------- spots ----------
  function spot(id, wordsId, place, thing, f, who = "sq") {
    const [verb, cap] = pickupWords(wordsId).split(" · ");
    return { id, verb, cap, who, ...place, at: thing ? [(thing.x0 + thing.x1) / 2, thing.y0] : undefined, thing, f };
  }
  function hot(id, wordsId, f, who = "sq") {
    const e = E(),
      p = e.pos(who === "mo" ? "mops" : "sq"),
      [verb, cap] = pickupWords(wordsId).split(" · ");
    return { id, verb, cap, who, hot: true, x: p.x, y: p.y, r: 40, at: [p.x, p.y - 70], f };
  }
  const walkSpot = (id, who, p, r) => ({ id, who, x: p.x, y: p.y, r });
  const hisCrateBox = () => {
    const t = L().things && L().things.his;
    return t ? { x0: t.x - 40, y0: t.y - 64, x1: t.x + 40, y1: t.y } : null;
  };
  function spots() {
    const l = live(),
      e = E();
    if (!l || !e.get("ctrl")) return [];
    if (l.step === "note" && l.cu === "box") return [{ ...hot("pk-note", "button-note", readNote), thing: NOTE_BOX }];
    if (l.step === "packnote" && l.cu === "box") return [{ ...hot("pk-pack-note", "button-pack-note", packNote), thing: BOX_INNER }];
    if (l.step === "tape" && l.cu === "tape") {
      const id = l.tape.next,
        [verb, cap] = pickupWords(TAPE_BUTTON[id]).split(" · ");
      return [{ id: "pk-tape-" + id, verb, cap, who: "sq", hot: true, x: 480, y: 560, r: 40, f: () => tapePress(id) }];
    }
    if (l.step === "bite" && l.cu === "bite") return [hot("pk-bite", "button-bite", biteCake)];
    if (l.step === "push" && l.cu === "crayon") return [hot("pk-keepsake", "button-take-keepsake", takeKeepsake, "mo")];
    if (l.cu) return [];
    if (l.step === "practice") return [hot("pk-practice", "button-bleat-mops", practice)];
    // (round 9, fixes 74, 76 and 80) the sneak into the big vent; in the vent room the horns, the jacket, the way out, and
    // the optional Infinite Nerf in the TOYS box
    if (l.step === "tovent" && l.pose === "stand") return [{ ...walkSpot("pk-vent", "sq", ES_BAY.ventStand, ES_BAY.ventReach - 10), thing: ES_BAY.vent }, { ...hot("pk-ball", "button-ball", rollUp), extra: true }];
    if (l.place === "vent" && e.room() === "duct") {
      const nerf = !l.nerfSeen ? [{ ...spot("pk-nerf", "button-pick-nerf", { x: PK_VENT.toysAt.x, y: PK_VENT.toysAt.y, r: PK_VENT.toysR }, nerfBox(), openNerf), extra: true }] : [];
      if (l.step === "horns") return [spot("pk-horns", "button-pick-horns", { x: PK_VENT.toysAt.x, y: PK_VENT.toysAt.y, r: PK_VENT.toysR }, VENT_ROOM.toys, pickHorns), ...nerf];
      if (l.step === "jacket") return [spot("pk-jacket", "button-pick-jacket", { x: PK_VENT.caddyAt.x, y: PK_VENT.caddyAt.y, r: PK_VENT.caddyR }, PK_VENT.caddy, pickJacket), ...nerf];
      if (l.step === "ventout") return [{ ...walkSpot("pk-vent-out", "sq", PK_VENT.exitAt, PK_VENT.exitR - 6), thing: VENT_ROOM.grille }, ...nerf];
    }
    if (l.step === "pickbox" && l.box && l.box.where === "ramp") return [walkSpot("pk-box", "sq", { x: PK_BAY.box.x + 40, y: PK_BAY.box.y + 10 }, 20)];
    if (l.step === "pickbox" && l.box && l.box.where === "floor") return [spot("pk-pick-box", "button-pick-box", { x: l.box.x + 40, y: l.box.y + 10, r: PK_BAY.boxR }, { x0: l.box.x - 24, y0: l.box.y - 28, x1: l.box.x + 34, y1: l.box.y }, pickBox)];
    if (l.step === "toscan") return [{ ...walkSpot("pk-to-scan", "sq", PK_BAY.archFront, 40), thing: PK_BAY.arch }];
    if (l.step === "botbleat") return [hot("pk-bleat-robot", "button-bleat-robot", bleatRobot)];
    if (l.step === "goship") return [{ ...walkSpot("pk-go-ship", "mo", PK_BAY.rampFoot, 30), thing: PK_BAY.arch }];
    if (l.step === "board") return [{ ...walkSpot("pk-board", "sq", PK_BAY.rampFoot, 30), thing: PK_BAY.arch }];
    if (l.step === "peel") return [hot("pk-peel", "button-press-beard", pressPeel)];
    if (l.step === "ramp") return [hot("pk-ramp", "button-ramp", climbRamp)];
    const holdCrate = { x0: PK_HOLD.crate.x - 90, y0: PK_HOLD.crate.y - 132, x1: PK_HOLD.crate.x + 90, y1: PK_HOLD.crate.y };
    if (l.step === "cake") return [spot("pk-cake", "button-open-cake", { x: PK_HOLD.sq.x, y: PK_HOLD.sq.y, r: 80 }, { x0: PK_HOLD.crate.x - 30, y0: PK_HOLD.crate.y - 184, x1: PK_HOLD.crate.x + 70, y1: PK_HOLD.crate.y - 132 }, openCake)];
    if (l.step === "crewbleat") return [hot("pk-bleat-crew", "button-bleat-crew", bleatCrew, "mo")];
    if (l.step === "hide") return [spot("pk-hide", "button-hide-crate", { x: PK_HOLD.sq.x, y: PK_HOLD.sq.y, r: 80 }, holdCrate, hideCrate)];
    if (l.step === "box") return [spot("pk-box", "button-open-box", { x: PK_HOME.closet.x, y: PK_HOME.closet.y, r: 90 }, MORNING_THINGS.boxIn, openBox)];
    if (l.step === "poster") return [spot("pk-poster", "button-poster", { x: PK_HOME.posterAt.x, y: PK_HOME.posterAt.y, r: PK_HOME.posterR }, painted("poster", grow(PK_HOME.poster, 5), PK_HOME.poster), eatPoster, "mo")];
    if (l.step === "pack") return [spot("pk-pack-box", "button-pack-box", { x: PK_HOME.crateAt.x, y: PK_HOME.crateAt.y, r: 90 }, PK_HOME.crate, packBox)];
    if (l.step === "bucket") return [spot("pk-pack-bucket", "button-pack-bucket", { x: PK_HOME.bucketAt.x, y: PK_HOME.bucketAt.y, r: 70 }, bucketDrawn(), packBucket)];
    if (l.step === "snacks") return [spot("pk-pack-snacks", "button-pack-snacks", { x: PK_HOME.crateAt.x, y: PK_HOME.crateAt.y, r: 90 }, PK_HOME.snackBag, packSnacks)];
    if (l.step === "label") return [spot("pk-label", "button-label", { x: PK_HOME.crateAt.x, y: PK_HOME.crateAt.y, r: 90 }, PK_HOME.crate, putLabel)];
    if (l.step === "getin") return [spot("pk-get-in", "button-get-in", { x: PK_HOME.crateAt.x, y: PK_HOME.crateAt.y, r: 90 }, PK_HOME.crate, getIn)];
    if (l.step === "push" && e.room() === "hangar") return [walkSpot("pk-row", "mo", PK_BAY.pushTo, PK_BAY.pushR)]; // (fixer 2 (h): its trigger's own reach)
    if (l.step === "spill" && !l.bucketOff) return [{ ...walkSpot("pk-bucket", "mo", PK_BAY.knockAt, PK_BAY.knockR), thing: bucketBox() }];
    if (l.step === "spill") return [spot("pk-spill", "button-spill", { x: PK_BAY.spillAt.x, y: PK_BAY.spillAt.y, r: PK_BAY.spillR }, PK_BAY.vent, spillBucket, "mo")];
    if (l.step === "knock") return [spot("pk-knock", "button-knock", { x: PK_BAY.knockAt.x, y: PK_BAY.knockAt.y, r: PK_BAY.knockR + 10 }, hisCrateBox(), knock, "mo")];
    if (l.step === "climb") return [hot("pk-climb", "button-climb", climbOut)];
    if (l.step === "sneak" && l.pose === "stand") {
      const out = [];
      !l.guard && out.push(spot("pk-mailbox", "button-mailbox", { x: PK_BAY.mailboxAt.x, y: PK_BAY.mailboxAt.y, r: PK_BAY.mailboxR }, PK_BAY.mailbox, hideMailbox));
      // he can always roll up where he stands (the ball fools a look)
      const s = e.pos("sq");
      at(s, PK_BAY.mailboxAt, PK_BAY.mailboxR) || out.push({ ...hot("pk-ball", "button-ball", rollUp), extra: true });
      return out;
    }
    const door = walking(l) && doorTo(e.room(), routeOf(l)[e.room()]);
    // (the crooked photo's drawing has no button: a double tap on the photo finds it, egg-drawing.js; Brian 2026-11-30)
    // (fixer 2 (h): the doorway's box, as doorAt triggers the walk through it, not a 20 px circle)
    if (door) return [{ ...walkSpot("pk-door", driving === "mops" ? "mo" : "sq", { x: (door.box.x0 + door.box.x1) / 2, y: (door.box.y0 + door.box.y1) / 2 }, 20), box: door.box }];
    return [];
  }

  // ---------- drawing ----------
  // where his crate is drawn while Mops pushes it: in front of Mops, the way he faces
  // One size for his crate in every room, the size of the row's crates in the bay (Brian r6 3:07: "Crate is way too
  // large"): it was sized against home by the room rule, but home draws its people at three times their scale, so
  // the pushed crate came out about twice the size of the crates it joins.
  // (home draws its people at three times their scale, not the room rule: there the crate goes by that)
  // (the crate's 0.55 was tuned against home's door rule, doorAdultPx("closet"); the room table sets home's people at
  // 3 but the crate keeps its size, and elsewhere it follows the room's people)
  // (round 9, fix 70: kept; it is already the room's people scale in every room, the same crate to people everywhere)
  const crateK = (room) => ((room === "closet" ? 3 : sqScale(room)) / ((doorAdultPx("closet") * 0.8) / 45)) * 0.55;
  // The floor his crate stands on while pushed (its pallet's width, a strip at its bottom), for the room's solids.
  function crateFoot(c) {
    const half = (PK_CRATE.w / 2 + 4) * c.k;
    return { x0: c.x - half, x1: c.x + half, y0: c.y - 22, y1: c.y + 2 };
  }
  // The solids his crate keeps out of: the room's (the engine's, with the beat's), people's feet included, not Mops's own.
  function crateSolids() {
    const e = E(),
      m = e.pos("mops");
    return (e.roomSolids ? e.roomSolids() : []).filter((b) => b && !(b.person && Math.abs((b.x0 + b.x1) / 2 - m.x) < 2 && Math.abs((b.y0 + b.y1) / 2 - m.y) < 6));
  }
  /**
   * Normal physics for the push (Brian r6 3:07 to 3:19: "he shouldn't be able to just push it through the bar", "pushes
   * right through the robot", "through the other crates and over the wall"): a step (or a turn) that would put the
   * crate in something solid does not happen; along a wall he slides on the way that is free. True when it stopped him.
   */
  function keepCrateClear(l, was, wasF) {
    const e = E(),
      m = e.pos("mops"),
      solids = crateSolids(),
      fits = (x, y, f) => !boxHit(crateFoot({ ...pushedCrateAt(x, y, f) }), solids);
    if (fits(m.x, m.y, m.f || 1)) return false;
    // (a turn that would swing the crate into something: he keeps facing the way he was)
    const f = fits(m.x, m.y, wasF) ? wasF : null;
    if (f != null) return (e.face("mops", f), false);
    const tries = [
      [m.x, was.y, m.f || 1],
      [was.x, m.y, m.f || 1],
      [was.x, was.y, wasF],
    ];
    const ok = tries.find(([x, y, q]) => fits(x, y, q)) || [was.x, was.y, wasF];
    e.place("mops", ok[0], ok[1]);
    e.face("mops", ok[2]);
    l.crateStops = (l.crateStops || 0) + 1;
    return true;
  }
  // The hold's crate's floor (drawPkCrate at PK_HOLD.crate, k 1.1 as drawHoldNow draws it): its pallet's width.
  function holdCrateFoot() {
    const half = (PK_CRATE.w / 2 + 4) * 1.1;
    return { id: "hold crate", x0: PK_HOLD.crate.x - half, x1: PK_HOLD.crate.x + half, y0: PK_HOLD.crate.y - 22, y1: PK_HOLD.crate.y + 2 };
  }
  function pushedCrate() {
    const m = E().pos("mops");
    return pushedCrateAt(m.x, m.y, m.f || 1);
  }
  function pushedCrateAt(x, y, f) {
    const k = crateK(E().room());
    return { x: x + f * ((PK_CRATE.w / 2 + PK_CRATE.ahead) * k), y: y + 4, k };
  }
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
  // the bay's people and robots, back to front
  function bayPeople(ctx, l) {
    const e = E(),
      t = e.time(),
      s = e.pos("sq"),
      m = e.pos("mops"),
      list = [];
    if (e.get("moPose") !== "hidden") list.push({ y: m.y, f: () => (e.drawMopsOn(ctx, m.x, m.y, moScale("hangar"), { f: m.f || 1, walk: moMoving ? t * 8 : 0, beardLen: mopsBeardLen(l.snipped) })) });
    if (e.get("sqPose") === "ball" || l.pose === "ball") list.push({ y: s.y, f: () => e.ball.drawOn(ctx, s.x, s.y - 16, 1) });
    else if (e.get("sqPose") === "stand" && s.x > -100) {
      const c = !!e.get("costumeOn");
      const slipping = l.slipAt >= 0 && l.slipAt != null,
        loose = c && l.step === "peel" && !l.pressed && e.room() === "hangar";
      list.push({
        y: s.y,
        f: () => (drawDisguisedSquatch(e, ctx, s.x, s.y, sqScale("hangar"), { f: s.f || 1, walk: e.walkPhase(), jacket: c, goatBeard: c && !slipping && !loose, horns: c }), slipping && fallingBeard(ctx, s, Math.min(1, (t - l.slipAt) / PK_PACE.slip)), loose && looseCorner(ctx, t)),
      });
    }
    for (const b of l.bots || []) list.push({ y: b.y, f: () => drawBot(ctx, b, t) });
    for (const p of l.passengers || []) p.gone || p.wait > 0 || list.push({ y: p.y, f: () => (drawPassengerCase(ctx, p.x, p.y, adultPxFor("hangar"), p.f || 1, p.id === "camera" ? "#3478f6" : "#e5533d", t), guests.drawId(ctx, p.id, p.x, p.y, adultPxFor("hangar"), t)) });
    // 55: the bucket in Mops's paw, from the knock to the spill
    if (l.bucketOff && !l.spill && e.get("moPose") !== "hidden") list.push({ y: m.y + 1, f: () => drawBucket(ctx, m.x + 22 * (m.f || 1), m.y - 6, 0.55) });
    for (const [kind, th] of Object.entries(l.things || {})) if (th.where !== "ship") list.push({ y: th.y + (th.where === "carry" ? 2 : 0), f: () => drawThing(ctx, kind, th, l) });
    list.push(...bayDepthItems(ctx, l.place === "gone" ? pics.gone : pics.pickup)); // the picture's plant and bin over whoever is behind them
    list.sort((a, b) => a.y - b.y).forEach((p) => p.f());
  }
  // the goat costume on whole (no fur showing: not slipping, not loose at the peel): the robots draw no cone then
  function costumeWhole(l) {
    const e = E();
    return !!e.get("costumeOn") && e.get("sqPose") === "stand" && !(l.slipAt >= 0 && l.slipAt != null) && !(l.step === "peel" && !l.pressed && e.room() === "hangar");
  }
  function drawBot(ctx, b, t) {
    const e = E(),
      k = botK();
    // a robot's cone shows only when Squatch is close enough to be caught and not in a whole costume (bay-watch.js
    // robotConeShow; Brian 2026-12-04, DECISIONS Cones), yellow while it is on him: the same test as sight
    const c = botCone(b),
      sq = e.pos("sq"),
      show = robotConeShow(c, sq, sqScale("hangar"), costumeWhole(L())),
      inside = !!(e.get("sqPose") === "stand" && coneOnBody(c, sq, sqScale("hangar")));
    if (show > 0) {
      drawWatchCone(ctx, c, inside, false, show);
      e.noteCone({ id: c.id, ox: c.ox, oy: c.oy, a: c.a, half: c.half, len: c.len });
    }
    e.drawRobot(ctx, b.x, b.y, false, k);
    b.kind === "new" && drawNewRobotBits(ctx, b.x, b.y, k, b.f, t);
    const mark = b.mark || (b.look ? "?" : "");
    mark && drawWatchMark(ctx, b.x, b.y - 70, mark, b.mark ? Math.min(1, (b.seenT || 0) / 0.5) : 1, t);
  }
  function drawThing(ctx, kind, th, l) {
    const k = crateK("hangar");
    const sl = kind === "his" && l.slideHis,
      u = sl ? Math.min(1, sl.t / PK_SLIDE) : 1;
    sl && (th = { ...th, x: sl.x + (th.x - sl.x) * u, y: sl.y + (th.y - sl.y) * u });
    drawPkCrate(ctx, th.x, th.y, k, { bed: kind === "his", label: kind === "his", bucket: kind === "his" && l.packed.top && !l.bucketOff, open: th.open || 0, eyes: kind === "his" && l.crate === "row" && ["arrive", "watch", "knock", "knocked", "spill", "spilled", "climb"].includes(l.step) });
  }
  const m0 = () => E().pos("mops");
  function drawBay(ctx, l) {
    if (l.place === "hold") return drawHoldNow(ctx, l);
    const e = E(),
      t = e.time(),
      p = l.place === "gone" ? pics.gone : pics.pickup;
    // (the bay's one security camera, upper right by the speaker box: bay-camera.js, the same layer as Day 2 and the escape)
    p && p.complete && p.naturalWidth ? ctx.drawImage(withCameraLayer(l.place === "gone" ? "delivery-noship" : "delivery-pickup", p), 0, 0, 960, 640) : ((ctx.fillStyle = "#8a8fa0"), ctx.fillRect(0, 0, 960, 640));
    drawBayVentPull(ctx, t); // the floor vent pulls air in; the big wall vent shows no swirl (Brian 2026-11-28; vent-pull.js)
    const out = { room: "hangar", camera: BAY_CAMERA.game };
    drawArchLight(ctx, PK_BAY.arch, l.light, t);
    out.light = l.light;
    // 55: the spill by the floor vent: the puddle and the bucket on its side
    if (l.spill && l.place !== "bay") out.spill = drawPuddle(ctx, PK_BAY.puddle, t);
    looseDrawn = false;
    bayPeople(ctx, l);
    out.loose = looseDrawn;
    if (l.scan) {
      const th = Object.values(l.things || {}).find((q) => q.where === "scan");
      th && drawScanLine(ctx, { x0: th.x - 44, y0: th.y - 70, x1: th.x + 44, y1: th.y }, l.scan.k);
      out.scan = +l.scan.k.toFixed(2);
    }
    // 55: he hides in the mailbox: his eyes in its slot, for as long as he is in it: the watch ("held") and while Mops leads the robots away ("led"; toVent steps him out). The audit of 2026-12-04 found them gone from "led".
    if (e.get("sqPose") === "hidden" && (l.step === "held" || l.step === "led")) (drawMailboxEyes(ctx, PK_BAY.slotEyes.x, PK_BAY.slotEyes.y, 1, t), (out.eyes = "mailbox"));
    // his fur drifting into the floor vent (party-vent.js ventTufts; the drawn tufts are read by the tests)
    out.tufts = ventTufts(l.furVent || {}, BAY_VENT.floor);
    for (const tf of out.tufts) drawTuft(ctx, tf.x, tf.y, tf.s, tf.rot);
    if (l.guard) out.guard = drawGuard(ctx, l.guard, e.pos("sq"), sqScale("hangar"), e.get("sqPose") !== "stand", t).inside;
    // the goal's outline
    if (e.get("ctrl") && !e.current() && !l.cu) {
      const sp = spots().find((q) => q.thing && !q.extra);
      sp && (out.mark = markBox(ctx, sp.thing, t));
      walking(l) && markDoor(ctx, doorTo("hangar", routeOf(l).hangar), t);
      l.step === "push" && (out.mark = markBox(ctx, { x0: PK_BAY.row[1].x - 40, y0: PK_BAY.row[1].y - 64, x1: PK_BAY.row[1].x + 40, y1: PK_BAY.row[1].y }, t));
    }
    // 58: the week's box (on the ramp, on the floor, under Mops's arm)
    if (l.box && l.box.where !== "sq" && l.box.where !== "mops") out.box = drawTagBox(ctx, l.box.x, l.box.y, 1);
    if (l.box && l.box.where === "mops" && e.get("moPose") !== "hidden") drawTagBox(ctx, m0().x + 18, m0().y - 30, 0.7);
    if (l.scanSq >= 0 && l.step === "scanning") {
      const s = e.pos("sq"),
        k = sqScale("hangar");
      drawScanLine(ctx, { x0: s.x - 26 * k, y0: s.y - 70 * k, x1: s.x + 26 * k, y1: s.y - 70 * k + 40 * k }, l.scanSq);
      out.scanSq = +l.scanSq.toFixed(2);
    }
    if (l.place === "gone") out.shipAway = (drawShipAway(ctx, Math.min(1, (t - l.goneAt) / PK_PACE.gone)), true);
    // the push: his crate in front of Mops
    if (l.crate === "push") {
      const c = pushedCrate();
      drawPkCrate(ctx, c.x, c.y, c.k, PK_PUSHED_LOOK);
    }
    // the close-ups
    if (l.slipAt >= 0 && l.slipAt != null) out.slip = l.beardOff ? "paws" : "falling";
    return out;
  }
  // 58: the goat beard slipping off his chin and falling into his paws (0 to 1), in the room: the costume beard on its
  // elastic (pickup-people-art.js), turning as it drops from under his chin to his paws
  function fallingBeard(ctx, s, k) {
    const q = sqScale("hangar"),
      f = s.f || 1;
    drawGoatBeard(ctx, s.x + 2 * q * f + k * 6 * q * f, s.y - 44 * q + k * 22 * q, q, k * 1.4 * f);
  }
  // 61: the cargo hold (a drawing of its own, a PLACEHOLDER), their crate, the two of them, the crew once found
  function drawHoldNow(ctx, l) {
    const e = E(),
      t = e.time(),
      s = e.pos("sq"),
      m = e.pos("mops"),
      out = { room: "hangar", place: "hold" };
    drawHold(ctx, t);
    const k = 1.1;
    out.crate = drawPkCrate(ctx, PK_HOLD.crate.x, PK_HOLD.crate.y, k, { bed: true, label: true, bucket: !l.crew, open: l.crew ? 1 : 0, eyes: e.get("sqPose") === "hidden" && ["crewdown", "crewbleat", "crewed"].includes(l.step) });
    l.box && l.box.where === "crate" && drawTagBox(ctx, PK_HOLD.crate.x + 10, PK_HOLD.crate.y - 136, 1.6);
    // (the hold is close up: the two of them drawn bigger than in the bay)
    const sk = sqScale("hangar") * 2.2,
      mk = moScale("hangar") * 2.2;
    e.get("moPose") !== "hidden" && (e.drawMopsOn(ctx, m.x, m.y, mk, { f: m.f || -1, walk: moMoving ? t * 8 : 0, beardLen: mopsBeardLen(l.snipped) }), l.snipped && (out.mopsBeardLen = SNIPPED_BEARD_LEN));
    if (e.get("sqPose") === "stand") {
      // in the disguise until the rip; plain after it (the costume switch, off from "Hold still, goat." on)
      const c = !!e.get("costumeOn");
      drawDisguisedSquatch(e, ctx, s.x, s.y, sk, { f: s.f || 1, jacket: c, horns: c, goatBeard: false });
      // the brochure in the jacket's pocket (a Chapter 2 plant: it rides with him, not in the Box); it goes with the jacket
      c && drawBrochureCorner(ctx, s.x - 8 * sk * (s.f || 1), s.y - 13 * sk, sk * 0.6);
      // the beard, off, in his lap (until the rip): the costume beard on its elastic (pickup-people-art.js)
      if (c) drawGoatBeard(ctx, s.x + 4 * sk * (s.f || 1), s.y - 22 * sk, sk, -1.3 * (s.f || 1));
      out.costume = c;
    }
    // the rip: the jacket, the boomerangs and the beard flying off him (pickup-rip.js)
    if (l.ripAt >= 0 && l.ripAt != null) {
      const k = (t - l.ripAt) / PK_PACE.rip;
      drawRipPieces(ctx, s.x, s.y, sk, s.f || 1, k) && (out.rip = +k.toFixed(2));
    }
    // the crew member: the ship's flight crew (pickup-people-art.js), a grown-up drawn 2.2 times the bay's size like the two of them
    if (l.crewAt) (drawCrew(ctx, l.crewAt.x, l.crewAt.y, adultPxFor("hangar") * PK_HOLD.crewK, l.crewAt.f || 1, t), (out.crew = { x: Math.round(l.crewAt.x), y: Math.round(l.crewAt.y) }));
    if (l.heartsAt >= 0) drawHearts(ctx, m.x, m.y - 50 * mk, t - l.heartsAt);
    if (e.get("ctrl") && !e.current() && !l.cu) {
      const sp = spots().find((q) => q.thing);
      sp && (out.mark = markBox(ctx, sp.thing, t));
    }
    if (l.cu === "bite") (drawBiteCloseup(ctx, !!l.bitten), (out.bite = !!l.bitten));
    if (l.cu === "lid") (drawLidView(ctx, l.lift || 0), (out.lid = +(l.lift || 0).toFixed(2)));
    return out;
  }
  /** The room pickup day draws itself: the loading bay. */
  function drawRoom(ctx) {
    const l = live();
    if (!l) return false;
    if (E().room() === "hangar") return ((drew = { step: l.step, ...drawBay(ctx, l) }), true);
    if (E().room() === "duct" && l.place === "vent") return ((drew = { step: l.step, ...drawVentDay(ctx, l), disguise: disguiseDrawn() }), true);
    return false;
  }
  // The Infinite Nerf's box, on the TOYS box's rim (fix 80)
  const nerfBox = () => {
    const n = PK_VENT.nerf;
    return { x0: n.x - 56 * n.k, y0: n.y - 94 * n.k, x1: n.x + 122 * n.k, y1: n.y + 4 * n.k };
  };
  // Round 9, fix 76: the vent room by day, pickup day (its locked picture, the lamp off), what is on it, the two of them
  // back to front with the desk over whoever stands behind it, the snip moment, the hearts; the close-ups over it.
  function drawVentDay(ctx, l) {
    const e = E(),
      t = e.time(),
      s = e.pos("sq"),
      m = e.pos("mops"),
      ks = sqScale("duct"),
      km = moScale("duct"),
      p = gboard.picture(l) || pics.vent, // (v3 on pickup day: the Guardian board is a picture of its own, pickup-guardian-board.js)
      out = { room: "duct", place: "vent" };
    out.picture = !!(p && p.complete && p.naturalWidth);
    out.picture ? ctx.drawImage(p, 0, 0, 960, 640) : ((ctx.fillStyle = "#c3cad6"), ctx.fillRect(0, 0, 960, 640));
    const gbWall = gboard.drawWall(ctx, l, p);
    drawDeskThings(ctx); // (the lamp off by day: its picture as it is)
    out.panel = drawShinyPanel(ctx, e, PK_VENT.panel, !!l.mirrorOn, !!l.snipped);
    out.nerf = drawInfiniteNerf(ctx, PK_VENT.nerf.x, PK_VENT.nerf.y, PK_VENT.nerf.k, -1);
    out.recorder = { ...drawToyRecorder(ctx, PK_VENT.recorder, !!l.tapeOn, t), tapBox: recorderBox() };
    // (in front of the toys: they poke up out of the box)
    out.boomerangs = !(l.got && l.got.horns) && drawToyBoomerangs(ctx, VENT_ROOM.toys);
    const list = [],
      front = []; // (who is drawn here, for the goal outline: only their real pixels cover it, drawn-bounds.js)
    e.get("moPose") !== "hidden" && front.push({ who: "mops", x: m.x, y: m.y, draw: (c) => e.drawMopsOn(c, m.x, m.y, km, { f: m.f || 1, beardLen: mopsBeardLen(l.snipped) }) });
    e.get("moPose") !== "hidden" &&
      list.push({
        y: m.y,
        who: "mops",
        f: () => {
          if (gboard.drawMops(ctx, l, m, km)) return; // (posed by the Guardian board scene, pickup-guardian-board.js)
          const cut = ["stroke", "tosnip", "snipped"].includes(l.step),
            pose = cut ? cutPose(l, t) : null;
          e.drawMopsOn(ctx, m.x, m.y, km, { f: m.f || 1, walk: moMoving ? t * 8 : 0, beardLen: mopsBeardLen(l.snipped), ...(pose || {}) });
          l.snipped && (out.mopsBeardLen = SNIPPED_BEARD_LEN);
          cut && (out.snipMoment = { ...snipMoment(ctx, l, m, km, t, pose.headDrop), pose: { headDrop: +pose.headDrop.toFixed(2), sweep: +pose.sweep.toFixed(2), mouth: pose.mouth }, beardLen: mopsBeardLen(l.snipped) });
        },
      });
    if (e.get("sqPose") === "stand") {
      const c = !!e.get("costumeOn");
      front.push({ who: "sq", x: s.x, y: s.y, draw: (cx) => drawDisguisedSquatch(e, cx, s.x, s.y, ks, { f: s.f || 1, jacket: c, goatBeard: c, horns: c }) });
      list.push({ y: s.y, who: "sq", f: () => drawDisguisedSquatch(e, ctx, s.x, s.y, ks, { f: s.f || 1, walk: e.walkPhase(), jacket: c, goatBeard: c, horns: c }) });
    }
    // Mops's caddy on the floor in front of them, at its own depth: over whoever stands behind it, under whoever walks in
    // front of it (Brian 2026-12-08: on the walk round the desk's end Squatch passes in front of it)
    const C = PK_VENT.caddy,
      all = list.concat(gboard.depthItems(ctx, l, p)).sort((a, b) => a.y - b.y); // (with the Guardian board on the floor)
    all.filter((q) => q.y <= C.y1).forEach((q) => q.f());
    out.caddy = drawCleaningCaddy(ctx, C, !(l.got && l.got.jacket));
    all.filter((q) => q.y > C.y1).forEach((q) => q.f());
    // the desk drawn again over whoever stands behind it (room-model.js VENT_BASELINES)
    out.deskOver = [];
    const ppl = list.map((q) => ({ who: q.who, x: q.who === "sq" ? s.x : m.x, y: q.who === "sq" ? s.y : m.y, half: 27 * (q.who === "sq" ? ks : km) }));
    if (out.picture)
      for (const q of thingsInFrontOf(VENT_BASELINES, ppl)) {
        const r = q.p;
        // (only the desk's own pixels, cut along its edge: the gap under the top between its legs is the wall and floor, so Mops's
        // legs show there, his feet on the floor behind the desk and its top across his body: Brian 2026-11-29, "Re mops, A")
        // (if the picture can't be read, nothing is painted over him: a whole box of the picture would paint the wall over
        // his body and legs too, Brian 2026-12-08: "look at how ganitor is cut off")
        const cut = pictureCutout(p, { x0: r.x, y0: r.y, x1: r.x + r.w, y1: r.y + r.h });
        if (!cut) continue;
        ctx.drawImage(cut, cut.at.x, cut.at.y, cut.at.w, cut.at.h);
        out.deskOver.push(...q.over);
      }
    out.gb = { ...gbWall, ...gboard.drawFront(ctx, l, p) };
    if (l.heartsAt >= 0) drawHearts(ctx, m.x, m.y - 46 * km, t - l.heartsAt);
    // (the tape playing: his eyes go soft, a glisten at his eye)
    if (l.tapeOn && e.get("moPose") !== "hidden") out.softEyes = softEyes(ctx, m, km);
    if (l.roarAt >= 0 && t - l.roarAt < PK_PACE.shake) out.roar = roarLines(ctx, headBox("sq"), t - l.roarAt);
    // the goal's outline
    if (e.get("ctrl") && !e.current() && !l.cu) {
      const sp = spots().find((q) => q.thing && !q.extra);
      sp && (out.mark = markBox(ctx, sp.thing, t, 6, undefined, front));
      out.next = sp ? sp.id : "";
    }
    if (l.cu === "dress") out.dress = { meter: COSTUME_KIT.meter(l.dress), full: !!fullScreenOpen() };
    if (l.cu === "nerf") out.nerfCu = drawNerfCloseup(ctx, t - (l.nerfAt || 0));
    return out;
  }
  /** Over the rooms the older program draws (home, the hall, the hallway): pickup day's things. */
  function draw(ctx) {
    const l = live(),
      e = E();
    if (!l) return;
    const room = e.room(),
      t = e.time(),
      m = e.pos("mops");
    if (room === "hangar" || (room === "duct" && l.place === "vent")) return;
    drew = { step: l.step, room, ...(drewHome || {}) };
    // the hall's floor vent, drawn over the hall's picture before the people (hallVent): the tufts it drew this frame
    room === "hall" && ((drew.tufts = hallTufts.map((q) => ({ x: Math.round(q.x), y: Math.round(q.y), s: q.s, stuck: !!q.stuck }))), (hallTufts = []));
    const crateNow = l.crate === "push" && e.get("moPose") !== "hidden" ? pushedCrate() : null;
    // the hall by day: its guests (53), each with a cone (they only wave at Mops); a guest standing in front of the
    // pushed crate (feet lower on the floor) is drawn after it, so the crate never covers him (the join, physics left 2)
    const hallGuest = (g) => {
      guests.drawId(ctx, g.kind, g.x, g.y, adultPxFor("hall"), t);
      const bumped = l.bump.by === g.id && t - l.bump.at < 1.6;
      bumped && drawWatchMark(ctx, g.x, g.y - adultPxFor("hall") * 1.2, "?", 1, t);
      return { id: g.id, mark: bumped ? "?" : "" };
    };
    const inFront = (g) => !!crateNow && g.y > crateNow.y;
    const hallPush = room === "hall" && l.step === "push";
    hallPush && (drew.guests = PK_HALL.guests.filter((g) => !inFront(g)).map(hallGuest));
    // the hallway robot that reads the label as the crate rolls by
    // (the robot and the crate back to front, by where each stands on the floor: room-model.js)
    const hallwayBot = room === "passage" && l.step === "push" ? () => e.drawRobot(ctx, PK_HALLWAY.robot.x, PK_HALLWAY.robot.y, false, adultPxFor("passage") / 47) : null;
    hallwayBot && (!crateNow || crateNow.y > PK_HALLWAY.robot.y) && hallwayBot();
    // the push: his crate on its pallet in front of Mops
    if (crateNow) (drew.crate = drawPkCrate(ctx, crateNow.x, crateNow.y, crateNow.k, PK_PUSHED_LOOK)), (drew.crateLook = { k: +crateNow.k.toFixed(3), room, ...PK_PUSHED_LOOK });
    hallwayBot && crateNow && crateNow.y <= PK_HALLWAY.robot.y && hallwayBot();
    hallPush && drew.guests.push(...PK_HALL.guests.filter(inFront).map(hallGuest));
    // the walks: the next doorway's outline
    if (walking(l) && e.get("ctrl")) {
      const d = doorTo(room, routeOf(l)[room]);
      markDoor(ctx, d, t);
      drew.door = d ? d.to : "";
    }
    // the one highlight on the next thing
    if (e.get("ctrl") && !e.current() && !l.cu) {
      const sp = spots().find((q) => q.thing && !q.extra);
      sp && (drew.mark = markBox(ctx, sp.thing, t));
      drew.next = sp ? sp.id : "";
    }
    // (round 9, fix 78 (b): no mirror at home any more; the dress-up and "Two goats." are in the vent room, fix 76)
    if (l.roarAt >= 0 && t - l.roarAt < PK_PACE.shake && room === "closet") drew.roar = roarLines(ctx, headBox("sq"), t - l.roarAt);
    // 56 on (a Chapter 2 plant): his beard at half length, to the chapter's end (the older program draws him with mopsBeardLook)
    l.snipped && e.get("moPose") !== "hidden" && room !== "hangar" && (drew.mopsBeardLen = (mopsBeardLook() || {}).beardLen || 1);
    if (l.heartsAt >= 0) drawHearts(ctx, m.x, m.y - 46 * moScale(room), t - l.heartsAt);
    // 59, 60: the office on photo day: the camera on its tripod and the stool; the robot is one of the new ones
    if (room === "office") {
      drawPhotoCorner(ctx);
      drawNewRobotBits(ctx, PK_OFFICE.robot.x, PK_OFFICE.robot.y, adultPxFor("office") / 47, 1, t);
      if (l.cu === "frame") (OFFICE_PANELS.esframe[0](ctx), (drew.frame = true));
      if (l.cu === "tape") drew.tape = (drawTapeScreen(ctx, e, l.tape, t), { ...l.tape });
    }
    // close-ups over the blurred room
    if (l.cu === "note") (blurBehind(ctx), (drew.note = drawNoteCloseup(ctx, 4, t, false)));
    if (l.cu === "box") (blurBehind(ctx), (drew.box = drawBoxCloseup(ctx, l.cover, t, l.step === "note")));
    // the goal's outline round the note lying in the box (yellow: go here and act)
    l.cu === "box" && l.step === "note" && (drew.mark = markBox(ctx, NOTE_BOX, t));
    l.cu === "box" && l.step === "packnote" && !(l.cover > 0) && (drew.mark = markBox(ctx, BOX_INNER, t));
    // fix 79: the snip in the room: stroking his beard (eyes wet), turned away, the long beard held out, the hug
    if (room === "closet" && ["stroke", "tosnip", "snipped"].includes(l.step)) drew.snipMoment = snipMoment(ctx, l, m, moScale(room), t);
    if (l.cu === "dress") drew.dress = { meter: COSTUME_KIT.meter(l.dress), full: !!fullScreenOpen() };
    if (l.cu === "crayon") (drawCrayonCloseup(ctx, t - l.cuAt), (drew.crayon = true));
    if (l.keepFly) drew.keepFly = drawKeepFly(ctx, l);
  }
  // Home: the things on the room, under the people (the older program calls this as it draws the home picture)
  let drewHome = null;
  function drawOnRoom(ctx) {
    const l = live(),
      e = E();
    drewHome = null;
    if (!l || !e || e.room() !== "closet") return;
    const d = {};
    // the things on the walls, or the pale squares where they hung
    // (the chart is the home picture's own layer, cake-chart.js, there since the first minute; once taken, a pale square)
    // (round 9, fix 61: the two small framed drawings only pickup day drew, from nowhere, are gone: the locked picture's
    // blank papers show; fix 69: the chart and the brochure stay up)
    PK_HOME.walls.forEach((w) => w.id === "brochure" && drawPinnedBrochure(ctx, w.box));
    d.walls = PK_HOME.walls.map((w) => w.id);
    // the crate bed: the fur, the white hair (the note is in the Guardian Box now); once it is pushed out, the floor where it stood
    if (l.crate !== "bed") drawFloorPatch(ctx, PK_HOME.bedBox, PK_HOME.floorAt);
    else {
      // fix 61: asleep under the blanket, sitting up as it slides off (the bedtime story's look, home-morning.js's wake)
      if (l.bed && e.get("sqPose") === "lie") {
        const q = l.bed.up * l.bed.up * (3 - 2 * l.bed.up),
          A = BED_POSES.lie,
          B = BED_POSES.sit;
        drawBedtimeSquatch(ctx, { x: A.x + (B.x - A.x) * q, y: A.y + (B.y - A.y) * q, a: A.a * (1 - q), eyes: q > 0 ? "" : "closed" }, (e.squatchScale && e.squatchScale()) || 3);
        d.blanket = drawBedBlanket(ctx, 1 - q) ? +(1 - q).toFixed(2) : 0;
        drawCrateFront(ctx);
      }
      l.packed.box && markPacked(ctx, l);
      l.step === "labeling" && (d.labeling = pressLabel(ctx, l.labelK, e.time()));
      l.climbIn && (d.climbIn = climbInto(ctx, l.climbIn, e));
    }
    // the STAY IN HERE poster, eaten: a pale square where it hung
    l.posterEaten && drawWallPatch(ctx, PK_HOME.poster, PK_HOME.wallAt);
    d.poster = !l.posterEaten;
    // his snack bag on the floor by the crate bed, until he packs it
    l.crate === "bed" && !l.packed.snacks && drawSnackBag(ctx, PK_HOME.snackBag);
    // the bucket packed: the floor where it stood (the painted bucket and the bucket drawn over it)
    if (l.packed.bucket) drawFloorPatch(ctx, PK_HOME.bucketPatch, PK_HOME.floorAt);
    drewHome = d;
  }
  // the beard slipped: it hangs off one side by its elastic, his brown chin fur showing where it was
  function slippedBeard(ctx, t) {
    const h = headBox("sq");
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(h.x + h.w / 2, h.y + h.h * 1.05, h.w * 0.3, h.h * 0.26, 0, 0, Math.PI * 2);
    ctx.fillStyle = "#6b4428";
    ctx.fill();
    ctx.restore();
    drawGoatBeard(ctx, h.x + h.w * 0.9, h.y + h.h * 0.95, h.w / 40, -0.9 + Math.sin(t * 5) * 0.1);
    return true;
  }
  // 58 (fix 83): in the arch, one corner of his beard flapping loose at his chin, a small "!" over it
  function looseCorner(ctx, t) {
    slippedBeard(ctx, t);
    const h = headBox("sq");
    drawWatchMark(ctx, h.x + h.w * 1.1, h.y - 6, "!", 0.6, t);
    looseDrawn = true;
    return true;
  }
  // fix 79: Mops's beard moment: one tear at his eye through the stroke and the bite (Brian 2026-12-08, "He bites it off": no hoof mark;
  // his bowed head and the beard's gentle sway are the stroke, cutPose); at the chomp the cut half (pickup-art.js
  // drawCostumePiece's beard) drops from where it was bitten into his hoof in front of him; while Squatch hugs him, the hearts.
  function softEyes(ctx, m, q) {
    const f = m.f || 1,
      x = m.x + f * PK_MOPS_EYE.x * q,
      y = m.y + PK_MOPS_EYE.y * q;
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(x, y, 2.6 * q, 1.8 * q, 0, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(124,196,255,.85)";
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x - f * 0.8 * q, y - 0.6 * q, 0.7 * q, 0, Math.PI * 2);
    ctx.fillStyle = "#ffffff";
    ctx.fill();
    ctx.restore();
    return { x: Math.round(x), y: Math.round(y), mx: m.x, my: m.y, q, f };
  }
  // where the cut half rests in his hoof, and where it starts its drop (the bite, half way down the long beard), his units
  const CUT_HOLD = Object.freeze({ x: 11, y: -7 }),
    CUT_FROM = Object.freeze({ x: 19, y: -12 });
  function snipMoment(ctx, l, m, q, t, drop = 0) {
    const f = m.f || 1;
    // (a tear at his eye, before and after; it moves down with his head)
    const tx = m.x + f * PK_MOPS_EYE.x * q,
      ty = m.y + (PK_MOPS_EYE.y + 2.6 + drop) * q;
    // (Brian 2026-12-08, "maybe only one tear?": one tear, from the stroke through the bite, gone by "Take it.")
    const tearOn = !l.hug && (l.step === "stroke" ? l.strokeAt != null : l.step === "tosnip" || (l.step === "snipped" && l.chompAt != null && t - l.chompAt < PK_PACE.chomp + PK_PACE.lift + PK_PACE.settle));
    if (tearOn) {
      ctx.save();
      ctx.beginPath();
      // (from his eye, running down: an art audit, 2026-11-28, D3, found it between his horns at a fixed offset)
      ctx.moveTo(tx, ty - 3 * q);
      ctx.quadraticCurveTo(tx + 2.4 * q, ty + 1.5 * q, tx, ty + 3 * q);
      ctx.quadraticCurveTo(tx - 2.4 * q, ty + 1.5 * q, tx, ty - 3 * q);
      ctx.fillStyle = "#7cc4ff";
      ctx.fill();
      ctx.restore();
    }
    let piece = null;
    if (l.held) {
      const u = l.chompAt == null ? 1 : Math.min(1, Math.max(0, (t - l.chompAt) / PK_PACE.drop)),
        k = u * u,
        px = m.x + f * (CUT_FROM.x + (CUT_HOLD.x - CUT_FROM.x) * k) * q,
        py = m.y + (CUT_FROM.y + (CUT_HOLD.y - CUT_FROM.y) * k) * q;
      drawCostumePiece(ctx, "beard", px, py, q * 0.16);
      piece = { x: Math.round(px), y: Math.round(py), inHoof: u >= 1 };
    }
    return { step: l.step, held: !!l.held, piece, hug: !!l.hug, tear: tearOn ? { x: Math.round(tx), y: Math.round(ty) } : null, mx: m.x, my: m.y, q, f };
  }
  // his first bleat comes out a roar: lines round his mouth
  function roarLines(ctx, h, age) {
    ctx.save();
    ctx.globalAlpha = 1 - age / PK_PACE.shake;
    ctx.strokeStyle = "#1e2430";
    ctx.lineWidth = 3;
    for (let i = 1; i <= 3; i++) (ctx.beginPath(), ctx.arc(h.x + h.w, h.y + h.h * 0.8, 10 + i * 10 + age * 30, -0.6, 0.6), ctx.stroke());
    ctx.restore();
    return true;
  }
  // what is packed in the crate bed, drawn on it: the Box on top, the bucket beside it, the label on its front
  function markPacked(ctx, l) {
    const c = PK_HOME.crate;
    ctx.save();
    ctx.fillStyle = "rgb(52,120,246)";
    ctx.strokeStyle = "#1e2430";
    ctx.lineWidth = 3;
    ctx.fillRect(c.x0 + 40, c.y0 + 2, 52, 28);
    ctx.strokeRect(c.x0 + 40, c.y0 + 2, 52, 28);
    ctx.restore();
    l.packed.bucket && drawBucket(ctx, c.x0 + 150, c.y0 + 24, 0.9);
    l.packed.snacks && drawSnackBag(ctx, { x0: c.x0 + 100, y0: c.y0 - 4, x1: c.x0 + 136, y1: c.y0 + 30 });
    if (l.packed.label) {
      ctx.save();
      ctx.fillStyle = "#fffdf8";
      ctx.fillRect(c.x0 + 56, c.y1 - 42, 94, 22);
      ctx.strokeRect(c.x0 + 56, c.y1 - 42, 94, 22);
      ctx.restore();
      esWords(ctx, pickupWords("label"), c.x0 + 103, c.y1 - 31, 9, "#1e2430", "center", 900);
    }
  }

  // fix 69: the FOR PICKUP label pressed onto the crate's front by his paw (k 0 to 1: it comes in, his paw pats it flat)
  function pressLabel(ctx, k, t) {
    const c = PK_HOME.crate,
      x = c.x0 + 103,
      y = c.y1 - 31,
      u = Math.min(1, k * 1.6);
    ctx.save();
    ctx.globalAlpha = 0.4 + 0.6 * u;
    ctx.translate(x, y);
    ctx.scale(1.25 - 0.25 * u, 1.25 - 0.25 * u);
    ctx.fillStyle = "#fffdf8";
    ctx.strokeStyle = "#1e2430";
    ctx.lineWidth = 3;
    ctx.fillRect(-47, -11, 94, 22);
    ctx.strokeRect(-47, -11, 94, 22);
    ctx.restore();
    esWords(ctx, pickupWords("label"), x, y, 9, "#1e2430", "center", 900);
    // his paw, patting it flat
    const press = Math.sin(Math.min(1, k) * Math.PI);
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(x + 30, y - 2 + press * 4, 13, 11, 0, 0, Math.PI * 2);
    ctx.fillStyle = "#7a4a2a";
    ctx.fill();
    ctx.strokeStyle = "#1e2430";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
    return true;
  }
  // fix 69: Squatch climbing into the crate bed: up over its front, then down inside it, drawn only above its rim
  function climbInto(ctx, c, e) {
    const b = PK_HOME.crate,
      k = c.k,
      inX = (b.x0 + b.x1) / 2,
      rim = b.y0 + 28,
      up = Math.min(1, k / 0.45),
      down = Math.max(0, (k - 0.45) / 0.55),
      x = c.x + (inX - c.x) * up,
      y = c.y - Math.sin(up * Math.PI * 0.5) * 30 + (rim + 70 - (c.y - 30)) * down;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, 960, down > 0 ? rim : 640);
    ctx.clip();
    e.drawSquatch(ctx, x, y, sqScale("closet"), { f: -1 });
    ctx.restore();
    return +k.toFixed(2);
  }

  // ---------- taps on the close-ups ----------
  function tap(x, y) {
    const l = live();
    if (!l || !l.cu) return false;
    if (l.cu === "box" && l.step === "note") return (readNote(), true);
    if (l.cu === "box" && l.step === "packnote") return (packNote(), true);
    if (l.cu === "tape" && l.step === "tape") {
      const b = PK_OFFICE.buttons.find((q) => x >= q.x0 && x <= q.x1 && y >= q.y0 && y <= q.y1);
      b && tapePress(b.id);
      return true;
    }
    if (l.cu === "bite" && l.step === "bite") return (biteCake(), true);
    // (the dress-up is a full-screen view: its taps go to the view, never here)
    return true;
  }

  // ---------- a jump (the localhost link, tests, ↺) ----------
  /** Straight to `step` ("start", or one of PICKUP_STEPS), with everything before it done. */
  function jump(step) {
    const e = E();
    if (step !== "start" && step !== "isfred" && !PICKUP_STEPS.includes(step) && !PK_RESTART_TO[step]) return;
    busy();
    e.set("ch1Rolled", true); // (ball-taught.js: pickup day comes after the teaching beat, so a jump here counts as taught)
    e.set("ch1Journey", false);
    // Day 2's morning is long over (a jump from a link or a test: the home morning's ↺ must not take over)
    const hm = e.get("ch1HomeMorning");
    e.set("ch1HomeMorning", { ...(hm || {}), step: "done", gift: "box", boxOut: false, door: false, bag: "taken", heart: -1 });
    if (step === "start") return start();
    if (gboard.owns(step)) return jumpBoard(step);
    if (!PICKUP_STEPS.includes(step) && step !== "isfred") step = PK_RESTART_TO[step];
    const i = PICKUP_STEPS.indexOf(step);
    const done = (s) => i > PICKUP_STEPS.indexOf(s);
    const l = fresh({
      posterEaten: done("poster"),
      snipped: done("snip"),
      packed: { box: done("pack"), bucket: done("bucket"), snacks: done("snacks"), label: done("label"), top: done("getin") },
      walls: {},
      crate: done("getin") ? "push" : "bed",
    });
    e.set("ch1Pickup", l);
    e.set("ch1D", false);
    e.set("ch1Night", false);
    e.set("costumeOn", false);
    e.set("wardrobe", step === "box" || step === "note" || step === "packnote" ? "open" : "closed");
    e.set("sqPose", "stand");
    e.set("moPose", "stand");
    driving = PK_MOPS_STEPS.includes(step) ? "mops" : "";
    e.playAs(driving ? "mops" : "squatch");
    if (step === "isfred") return (Object.assign(L(), { crate: "ship" }), toOffice(true)); // (59 from Isfred's first line)
    if (i <= PICKUP_STEPS.indexOf("getin")) {
      e.enterRoom("closet", "QB");
      e.place("sq", step === "note" || step === "packnote" ? PK_HOME.closet.x : step === "box" ? PK_HOME.wake.x : PK_HOME.crateAt.x, step === "note" || step === "packnote" ? PK_HOME.closet.y : step === "box" ? PK_HOME.wake.y : PK_HOME.crateAt.y);
      e.place("mops", step === "poster" ? PK_HOME.posterAt.x - 120 : PK_HOME.mops.x, step === "poster" ? PK_HOME.posterAt.y + 40 : PK_HOME.mops.y);
      e.face("mops", -1);
      go(step, step === "packnote" || step === "note" ? { cu: "box" } : {});
      return control({ note: "chip-note", box: "chip-box", packnote: "chip-pack-note", poster: "chip-poster", pack: "chip-pack", bucket: "chip-pack", snacks: "chip-pack", label: "chip-label", getin: "chip-get-in" }[step]);
    }
    if (step === "tape") return (Object.assign(L(), { crate: "ship" }), toOffice());
    if (step === "cake" || step === "bite" || step === "hide" || step === "crewbleat") {
      Object.assign(L(), { crate: "ship" });
      toHold();
      if (step !== "cake") (L().box.where = "open");
      if (step === "bite") return (go("bite", { cu: "bite", bitten: false }), control("chip-bite"));
      if (step === "hide") return (go("hide"), control("chip-hide-crate"));
      if (step === "crewbleat") {
        e.set("sqPose", "hidden");
        e.place("mops", PK_HOLD.mopsBlock.x, PK_HOLD.mopsBlock.y);
        e.face("mops", -1);
        return (go("crewbleat", { crewAt: { ...PK_HOLD.crewStop, f: 1 } }), control("chip-crew"));
      }
      return;
    }
    if (i >= PICKUP_STEPS.indexOf("snip")) return jumpLater(step);
    if (step === "push") {
      e.enterRoom("closet", "QB");
      e.set("sqPose", "hidden");
      e.place("sq", -400, -400);
      return startPush();
    }
    // the bay: his crate in the row (the first crate gone up the ramp); the old robots at the ramp; the upgraded robot
    // back by the row (knock), or cleaning by the vent (after the spill)
    e.enterRoom("hangar", "QB");
    e.set("ch1D", true);
    e.set("ch1Ship", true);
    Object.assign(L(), { crate: "row", things: freshThings() });
    L().things.crate.where = "ship";
    L().bots = [...oldBots(), robot("new0", "new", PK_BAY.botsBack[0], -1)];
    e.set("sqPose", "hidden");
    e.place("sq", PK_BAY.row[1].x, PK_BAY.row[1].y);
    if (step === "spill") return (e.place("mops", PK_BAY.mopsWait.x, PK_BAY.mopsWait.y), go("spill"), control("chip-spill"));
    L().bucketOff = true;
    // (after the spill: the puddle, the robot cleaning round it, Mops stepped back)
    L().spill = { at: e.time() };
    Object.assign(L().bots[L().bots.length - 1], { phase: "clean", u: 0, ...cleanSpot(0) });
    e.place("mops", 330, 612);
    if (step === "knock") return (go("knock"), control("chip-knock"));
    if (step === "climb") return (go("climb"), control("chip-climb"));
    if (step === "sneak") return climbOut();
    // the sneak to the big vent: the crate is on the ship; Mops and the robots at the bay's far left (fix 74)
    L().things.his.where = "ship";
    L().spill = null;
    e.place("mops", PK_VENT.lead.mops[PK_VENT.lead.mops.length - 1].x, PK_VENT.lead.mops[PK_VENT.lead.mops.length - 1].y);
    e.face("mops", 1);
    for (const b of L().bots) Object.assign(b, PK_VENT.lead.bots[b.id] || {});
    facedAway();
    toVent();
  }

  // Mops and the Guardian board (pickup-guardian-board.js): the vent room before the snip, everything before it done
  function jumpBoard(step) {
    const e = E();
    e.set("ch1Pickup", fresh({ posterEaten: true, packed: { box: true, bucket: true, snacks: true, label: true, top: true }, crate: "ship", place: "vent", got: { horns: false, jacket: false } }));
    ["ch1D", "ch1Night", "costumeOn"].forEach((k) => e.set(k, false));
    e.set("wardrobe", "closed");
    e.playAs((driving = "") || "squatch");
    e.enterRoom("duct", "QB");
    e.place("sq", PK_VENT.exitAt.x, PK_VENT.exitAt.y);
    e.place("mops", PK_VENT.mopsIn.x, PK_VENT.mopsIn.y);
    gboard.jump(step, ventTalk);
  }
  // 56 to 58: the costume, the last walk, the scanner (everything before done: the crate is on the ship)
  function jumpLater(step) {
    const e = E(),
      l = L();
    Object.assign(l, { crate: "ship" });
    const i = PICKUP_STEPS.indexOf(step);
    e.set("costumeOn", i > PICKUP_STEPS.indexOf("dress"));
    // (round 9, fix 76: the snip, the dress-up and the bleats are in the vent room)
    if (i <= PICKUP_STEPS.indexOf("ventout")) {
      e.enterRoom("duct", "QB");
      const after = (k) => i > PICKUP_STEPS.indexOf(k);
      Object.assign(l, { place: "vent", snipped: after("snip"), got: { horns: after("horns"), jacket: after("jacket") }, cu: "", mirrorOn: false, tapeOn: false });
      e.set("sqPose", "stand");
      e.set("moPose", "stand");
      e.place("sq", PK_VENT.snipSq.x, PK_VENT.snipSq.y);
      e.place("mops", PK_VENT.mopsTo.x, PK_VENT.mopsTo.y);
      e.face("mops", -1);
      e.face("sq", 1);
      if (step === "snip") return costume();
      if (step === "horns") return (go("horns"), control("chip-horns"));
      if (step === "jacket") return (go("jacket"), control("chip-get-jacket"));
      if (step === "dress") return startDress();
      if (step === "practice") return (go("practice", { bleats: 0 }), control("chip-bleat"));
      return ventOut();
    }
    e.enterRoom("hangar", "QB");
    e.set("ch1D", true);
    e.set("ch1Ship", true);
    Object.assign(l, { place: "bay", things: null, bots: [Object.assign(robot("r0", "new", PK_BAY.rampBot, -1), { a: Math.PI * 0.92 }), robot("old0", "old", { x: 760, y: 520 }, 1), robot("old1", "old", { x: 820, y: 600 }, 1)], box: { ...PK_BAY.box, where: step === "pickbox" ? "floor" : "mops" } });
    e.place("sq", step === "pickbox" ? PK_BAY.door.x + 80 : step === "toscan" ? PK_BAY.box.x : PK_BAY.archFront.x - 40, step === "pickbox" ? PK_BAY.door.y + 100 : step === "toscan" ? PK_BAY.box.y + 30 : PK_BAY.archFront.y + 20);
    e.place("mops", step === "pickbox" ? PK_BAY.door.x + 20 : PK_BAY.archFront.x + 30, step === "pickbox" ? PK_BAY.door.y + 110 : PK_BAY.archFront.y + 40);
    if (["board", "peel", "ramp"].includes(step)) e.place("mops", PK_BAY.mopsTop.x, PK_BAY.mopsTop.y);
    if (step === "peel" || step === "ramp") (e.place("sq", PK_BAY.rampFoot.x, PK_BAY.rampFoot.y), (l.scanSq = step === "peel" ? 1 : -1));
    l.trail = freshTrail();
    step === "botbleat" && (l.bots[0].mark = "?");
    go(step, step === "peel" ? { cu: "", pressed: false, peelT: 0 } : {});
    control({ pickbox: "chip-box58", toscan: "chip-scanner", botbleat: "chip-bleat-robot", goship: "chip-go-ship", board: "chip-board", peel: "chip-press-beard", ramp: "chip-ramp" }[step]);
  }

  return {
    start,
    jump,
    /** ↺ in a part where the player has no control: back to its last step he controlled. True when it did. */
    restart() {
      const l = live();
      if (!l || PICKUP_STEPS.includes(l.step)) return false;
      const to = PK_RESTART_TO[l.step];
      if (!to) return false;
      jump(to);
      return true;
    },
    /**
     * The crooked photo's box on the push through the hallway (game positions), while the drawing behind it can still be found, else
     * null. Nothing points to it: egg-drawing.js finds it by a double tap on this box.
     */
    photoBox() {
      const l = live(),
        e = E();
      return l && l.step === "push" && e.room() === "passage" && !l.kept && !l.cu && !e.get("ch1Keepsake") ? PK_HALLWAY.photo : null;
    },
    /** A double tap on the crooked photo: the close-up of the drawing behind it (TAKE · drawing is in it). */
    liftPhoto() {
      return !!this.photoBox() && (liftPhoto(), true);
    },
    /** True from the morning of pickup day until it hands over. */
    active() {
      return !!live();
    },
    /** True while pickup day draws the room on screen (the loading bay; the hall on a walk: only its walls and solids). */
    ownsRoom() {
      const l = live(),
        r = l && E().room();
      return r === "hangar" || (r === "hall" && walking(l)) || (r === "duct" && l.place === "vent");
    },
    /** True in the ship's cargo hold (drawn in the bay's room): the bay's furniture is not there (bridge.js roomFurniture). */
    ownFurnitureOnly() {
      const l = live();
      return !!l && l.place === "hold" && E().room() === "hangar";
    },
    /** True while this bay robot's cone is on Squatch (tests: the one sight rule). */
    coneOnHim(b) {
      return coneOnBody(botCone(b), E().pos("sq"), sqScale("hangar"));
    },
    /**
     * The party hall's floor vent, over the hall's picture the older program draws (bridge.js ventPull): its swirl (vent-pull.js)
     * and his fur drifting into it or stuck on its grate (party-vent.js). True when it drew (pickup day is on, in the hall).
     */
    hallVent(ctx, t) {
      const l = live();
      if (!l || E().room() !== "hall") return false;
      drawHallVentPull(ctx, t);
      hallTufts = ventTufts(l.furVent || {}, HALL.vent);
      for (const tf of hallTufts) drawTuft(ctx, tf.x, tf.y, tf.s, tf.rot);
      return true;
    },
    /** True while a robot has seen him and security is out (no music then: bridge.js refineCue). */
    alarmOn() {
      const l = live();
      return !!(l && l.guard);
    },
    alarmKey() {
      return live() || null;
    },
    /**
     * (fixer 2 (b), 2026-11-28) In the vent room Squatch and Mops are drawn big (sqScale / moScale "duct"), so the older
     * program's head boxes miss them (Mops's bubbles sat on his horns): their heads from what is really drawn, the top of
     * the drawing (Mops's head and horns on the side he faces). Null elsewhere (bridge.js bubbleHead).
     */
    speakerBox(who) {
      const l = live(),
        e = E();
      if (!l || e.room() !== "duct" || (who !== "sq" && who !== "mops")) return null;
      if (who === "mops" && e.get("moPose") === "hidden") return null;
      if (who === "sq" && e.get("sqPose") !== "stand") return null;
      const p = e.pos(who),
        f = p.f || (who === "sq" ? 1 : -1),
        k = who === "sq" ? sqScale("duct") : moScale("duct"),
        c = !!e.get("costumeOn"),
        // (kept per 8 px of his feet, so a walk while he talks does not redraw him each frame: the review's note)
        q8 = (v) => Math.round(v / 8) * 8,
        key = ["pk-head", who, q8(p.x), q8(p.y), f, k.toFixed(2), c, !!l.snipped].join(" "),
        draw = (ctx) => (who === "sq" ? drawDisguisedSquatch(e, ctx, q8(p.x), q8(p.y), k, { f, jacket: c, goatBeard: c, horns: c }) : e.drawMopsOn(ctx, q8(p.x), q8(p.y), k, { f, beardLen: mopsBeardLen(l.snipped) })),
        b = drawnBoxKept(key, draw, { x0: p.x - 300, y0: Math.max(0, p.y - 400), x1: p.x + 300, y1: p.y + 10 });
      if (!b) return null;
      const h = (b.y1 - b.y0) * (who === "sq" ? 0.42 : 0.5);
      if (who === "sq") return { x0: b.x0, y0: b.y0, x1: b.x1, y1: b.y0 + h };
      const w = (b.x1 - b.x0) * 0.6;
      return f < 0 ? { x0: b.x0, y0: b.y0, x1: b.x0 + w, y1: b.y0 + h } : { x0: b.x1 - w, y0: b.y0, x1: b.x1, y1: b.y0 + h };
    },
    /**
     * What its bubbles keep clear of (bridge.js bubbleThingsNow): in the vent room, the HAVE YOU SEEN? flyers; in the
     * Infinite Nerf close-up, the blaster (Brian 2026-11-29: "move up the bubble so it doesn't cover the blaster").
     */
    bubbleThings() {
      const l = live();
      if (!l || E().room() !== "duct") return [];
      return l.cu === "nerf" ? [...PK_VENT.flyers, NERF_CLOSE_BOX] : PK_VENT.flyers;
    },
    /** Where a speaker's bubble points, in the rooms and close-ups pickup day draws (bridge.js speakerAt). */
    speakerAt(who) {
      const l = live(),
        e = E();
      if (!l) return null;
      const room = e.room();
      if (who === "sq" && e.get("sqPose") === "hidden") {
        if (room === "hangar" && (l.step === "held" || l.step === "led")) return { x: PK_BAY.slotEyes.x, y: PK_BAY.slotEyes.y - 20 };
        if (l.crate === "push") {
          const c = pushedCrate();
          return { x: c.x, y: c.y - 100 * c.k };
        }
        if (room === "hangar" && l.things) return { x: l.things.his.x, y: l.things.his.y - 70 };
        return { x: PK_HOME.crate.x0 + 100, y: PK_HOME.crate.y0 - 20 };
      }
      if (room === "hangar" && who === "robot") {
        const b = l.bots[l.talker || 0];
        if (b) return { x: b.x, y: b.y - 80 };
      }
      if (room === "hangar" && who === "scanner") return { x: (PK_BAY.arch.x0 + PK_BAY.arch.x1) / 2, y: PK_BAY.arch.y0 - 10 };
      if (room === "hall" && who === "tourist") {
        const m = e.pos("mops"),
          g = PK_HALL.guests.slice().sort((a, b) => Math.hypot(a.x - m.x, a.y - m.y) - Math.hypot(b.x - m.x, b.y - m.y))[0];
        return { x: g.x, y: g.y - adultPxFor("hall") * 1.3 };
      }
      if (room === "passage" && who === "robot") return { x: PK_HALLWAY.robot.x, y: PK_HALLWAY.robot.y - 80 };
      // (round 9, NEW in group B: the office's bubbles sit over each speaker's head, clear of it, never over the other
      // one; they stand on y 500 in 12-ch1-redesign.js drawCh1OfficeRoom: Isfred at 430, the robot at 280)
      if (room === "office" && who === "robot") return { x: 280, y: PK_OFFICE.standY - adultPxFor("office") * 1.15 };
      if (room === "office" && who === "official") return l.cu === "tape" ? { x: 480, y: 640 } : { x: 430, y: PK_OFFICE.standY - adultPxFor("office") * 1.15 };
      if (room === "hangar" && l.place === "hold" && who === "ups") return l.crewAt ? { x: l.crewAt.x, y: l.crewAt.y - adultPxFor("hangar") * (PK_HOLD.crewK + 0.15) } : { x: 120, y: 120 };
      // beside the crew (the rip): Squatch's bubble rides high and to his right so it never covers the crew's face
      if (room === "hangar" && l.place === "hold" && who === "sq" && l.crewAt && !l.cu) return { x: e.pos("sq").x + 70, y: l.crewAt.y - adultPxFor("hangar") * (PK_HOLD.crewK + 0.15) };
      // over a close-up (the snip, the dress-up, the plate, the drawing, the peel): the bubbles go along the bottom
      if (l.cu && (who === "sq" || who === "mops")) return { x: who === "sq" ? 330 : 630, y: 640 };
      return null;
    },
    tick,
    spots,
    tap,
    draw,
    drawOnRoom,
    /** True when the home picture's bed or bucket is gone (pushed out, packed): the older program does not draw it over him. */
    gone(id) {
      const l = live();
      return !!(l && E().room() === "closet" && ((id === "bed" && l.crate !== "bed") || (id === "bucket" && l.packed.bucket)));
    },
    drawRoom,
    bounds() {
      const l = live();
      return l && E().room() === "hall" && walking(l) ? LUNCH_BOUNDS : null;
    },
    /** What feet cannot walk through in the rooms pickup day owns: the bay's things and the mail room's row; the hall's. */
    solids() {
      const l = live(),
        r = l && E().room();
      // (the guests stand in the hall on the push and the last walk; on the walk home in 55 the hall is empty)
      if (r === "hall" && walking(l)) return [...LUNCH_SOLIDS.map((b) => ({ ...b })), ...PK_HALL.guests.map((g) => ({ x0: g.x - 25, x1: g.x + 25, y0: g.y - 14, y1: g.y + 8, person: 1 }))];
      // (round 9, fix 76: the vent room: the TOYS box at the back of its floor)
      if (r === "duct" && l.place === "vent") return [{ id: "toys", x0: VENT_ROOM.toys.x0 - 4, x1: VENT_ROOM.toys.x1 + 4, y0: 400, y1: 446 }]; // (Mops's caddy sits in front of the floor strip people walk on: never in the way)
      // (the ship's hold is drawn in the bay's room: none of the bay's things are there; and while he boards, up
      // through the scanner onto the ramp, the walkway is the way he goes, not a thing to keep off)
      // (round 9, group B, from a play review: in the hold their crate is solid, its drawn base, drawHoldNow's k 1.1)
      if (r === "hangar" && l.place === "hold") return [holdCrateFoot()];
      if (r === "hangar") {
        const ramp = PK_ON_RAMP.includes(l.step),
          row = Object.entries(l.things || {})
          .filter(([, th]) => th.where === "row")
          .map(([, th]) => ({ id: "row", x0: th.x - 60, x1: th.x + 60, y0: th.y - 20, y1: th.y + 8 }));
        // (round 9, fix 74, Brian: "I just walked right through": the robots are solid while he walks)
        // (on the sneaks, 55 and 74; at 58 the robots work round the ramp and the arch and the two goats walk among them)
        const robots = E().get("ctrl") && driving !== "mops" && (l.step === "sneak" || l.step === "tovent") ? (l.bots || []).map((b) => ({ id: "robot " + b.id, x0: b.x - 26, x1: b.x + 26, y0: b.y - 14, y1: b.y + 8, person: 1 })) : [];
        return [...BAY_SOLIDS.filter((b) => !(ramp && b.id === "walkway")).map((b) => ({ ...b })), { id: "open crate", x0: 232, x1: 370, y0: 470, y1: 509 }, ...row, ...robots];
      }
      return [];
    },
    /** Feet nobody walks through in rooms another drawing owns: the hallway robot that reads the label on the push. */
    extraSolids(r) {
      const l = live();
      if (!(l && l.step === "push" && r === "passage")) return [];
      const q = PK_HALLWAY.robot;
      return [{ id: "hallway robot", x0: q.x - 25, x1: q.x + 25, y0: q.y - 14, y1: q.y + 8, person: 1 }];
    },
    /** Pickup day comes after he rubbed his crayon out of the crate bed's stamp (39b): none in the stamp. */
    crayonGone() {
      return !!E().get("ch1Pickup");
    },
    /** Tests: the places. */
    place: Object.freeze({ PK_HOME, PK_HALL, PK_HALLWAY, PK_BAY, PK_VENT, ES_DOORS, PK_SIGHT, PK_PACE }),
    /**
     * Tests and the robot: the dress-up's pieces on the panel, his spots, and what is on each, in page pixels, while
     * it is open (as the party's dressTargets). `spot` on a piece is its own spot.
     */
    dressTargets() {
      const l = live(),
        Ld = dressLayout();
      if (!l || !l.dress || !Ld || !dressView || l.step !== "dress") return null;
      return {
        pieces: Ld.slots.filter((q) => !dressUp.worn(l.dress, q.id)).map((q) => ({ id: q.id, x: q.x, y: q.y, w: q.w, spot: COSTUME_PIECES.find((p) => p.id === q.id).spot })),
        sq: { x: Ld.sq.x, y: Ld.sq.y, scale: Ld.sq.scale },
        panel: { ...Ld.closet },
        spots: Object.fromEntries(Object.keys(COSTUME_KIT.spots).map((n) => [n, dressUp.spotAt(Ld, n)])),
        meter: COSTUME_KIT.meter(l.dress),
        stacks: Object.fromEntries(Object.keys(COSTUME_KIT.spots).map((n) => [n, (l.dress[n] || []).slice()])),
        meterBox: { x0: Ld.meter.x0, x1: Ld.meter.x1, title: Ld.meter.title, y: Ld.meter.y, size: Math.max(20, Math.round(Ld.h * 0.03)) },
        tada: dressView.tada,
      };
    },
    /** Tests: the state, what the last frame drew, the steps so far. */
    debug() {
      const l = L();
      return { state: l ? JSON.parse(JSON.stringify(l)) : null, active: !!live(), drew, steps: record.steps.slice(), sounds: record.sounds.slice(), driving };
    },
    sqScale,
    /** The gap from Mops's feet to his pushed crate's near side, in Mops's own size (his drawn body reaches about 22). */
    crateGap() {
      const c = pushedCrate(),
        m = E().pos("mops");
      return +((Math.abs(c.x - m.x) - (PK_CRATE.w / 2) * c.k) / moScale(E().room())).toFixed(1);
    },
  };
}
