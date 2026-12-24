/**
 * The one meeting point between new code (real modules in src/modules/) and the older program
 * (the pieces in src/game/, which are slices of one function).
 *
 * New Chapter 1 beats register here by id, and the older program asks for a beat by id where that
 * beat has been rebuilt. When the first rebuilt beat needs engine functions from the older program
 * (walking, catching, drawing), a hand-over is added here for exactly those, and nothing more.
 *
 * The older program must guard every use (`window.SSQ && ...`): if the module script ever fails to
 * load, the game must still run as it did.
 */
import { createCh1Continue } from "./continue.js";
import { createHandshakeAnytime } from "./handshake-anytime.js";
import { eggWobble } from "./egg-run.js";
import { markEggFound, eggsFound, resetEggs, keepEggs, putEggs, tapEggHint, hookEggFound } from "./egg-found.js";
import { showChapterTally, showFinalScore, syncChapterTally } from "./chapter-tally.js";
import { syncScoreboard, hookScoreboard, boardLines, awardMopOff, awardSneak, chapterScoreStart, keepScore, putScore, clearScore, holdPlaythrough } from "./scoreboard.js";
import { menuScreen } from "./menu-screen.js";
import { watchShipTrip } from "./ship-trip.js";
import { installPieceHost } from "./piece-host.js";
import { installPlayLink } from "./play-link.js";
import { createHallAlarm } from "./hall-alarm.js";
import { createCh3Game } from "./ch3-game.js";
import { createCh3Rooms } from "./ch3-rooms.js";
import { createCh4Game } from "./ch4-game.js";
import { createCh4Rooms } from "./ch4-rooms.js";
import { createCh4Pictures } from "./ch4-pictures.js";
import { drawTagStar } from "./escape-mopoff.js";
import { bandPoints, bandOutline, OUTLINE } from "./outline.js";
import { GOAL_TARGETS } from "./goal-targets.js";
import { SEEN_TOO_LONG_SECONDS, CONE_FADE, distToCone, paintSightCone } from "./party-watch.js";
import { createGuestArt } from "./guests.js";
import { findPath } from "./tap-path.js";
import { thingTapAt, thingTapTick } from "./thing-tap.js";
import { clipToRoomFrame } from "./room-frame.js";
import { bayDepthDrawn } from "./bay-depth.js";
import { createHomeMusic } from "./home-music.js";
import { createMorningSound } from "./morning-sound.js";
import { MIX, buses } from "./sound-mix.js";
import { soundOut } from "./sound-out.js";
import { playBabyVoice, stopBabyVoice, babyVoiceNow, babyVoicesAsked } from "./baby-voice.js";
import { BOARD } from "./party-board-sounds.js";
import { lastCutaway } from "./cutaway.js";
import { SPEAKER } from "./morning.js";
import { placeLabel, THING_WORDS } from "./cap-place.js";
import { setCh2Engine, ch2PeopleNow } from "./ch2-goal-outline.js";
import { quietLine } from "./party-lines.js";
import { registerHitBalloon } from "./party-game-starts.js";
import { quietBedtimeLine } from "./bedtime-story-lines.js";
import { drawHomeMopBucket, lastHomeMopBucket, homeBucketAway, homeBucketCarry, homeBucketCarryAt, dropAwayBucket } from "./mop-bucket.js"; // (bedtime branch, 2026-11-26: Mops's mop bucket)
import { adultPxFor, doorAdultPx } from "./room-sizes.js";
import { showRoomScaleTable } from "./room-scale.js";
import { mopsBeardLook } from "./mops-beard.js";
import { syncMopsFace, mopsFaceSnipped } from "./mops-face.js";
import { drawSquatchJacket } from "./squatch-jacket.js";
import { drawDisguisedSquatch } from "./disguise-art.js";
import { buttonFont } from "./button-text.js";
import { drawSignText } from "./ch2-sign-text.js";
import { drawCh2Crate } from "./ch2-crate.js";
import { hudSide, hudGoalSide } from "./hud-side.js";
import { ballTaughtJump, ballTaughtReset, flagBallSpot } from "./ball-taught.js";
import { handshakeChapterReset } from "./handshake-goodbye.js";
import { drawBallWear, ballHidesWear, takeBallWearLog } from "./ball-wear.js";
import { drawGanitorTag, drawHallwayCrayon, ganitorTagsDrawn, hallwayCrayonDrawn, GANITOR_TAG, CRAYON_ON_WALL } from "./ganitor.js";
import { singingNow } from "./music-rules.js";
import { keepInSpan, seeCue, visitNow, playSound, soundsPlayed, hushNow, hushKey, unhush, musicOn } from "./music-picks.js";
import { drawBubbleTail } from "./bubble-tail.js";
import { placeBubble } from "./bubble-place.js";
import { createSpeechVoice } from "./speech-voice.js";
import { drawCreditsButton, creditsTap, creditsShown } from "./credits.js";
import { nightPicture, isNightNow, nightDrawn } from "./night-look.js";
import { officePicture } from "./escape-place.js";
import { hallPicture } from "./hall-v3.js";
import { keypadNear, drawOpeningKeypad } from "./office-opening.js";
import { furryArm } from "./home-morning-art.js";
import { snackWord } from "./snack-name.js";
import { drawStationStamp, crateStampDrawn, setCrayonSource } from "./crate-stamp.js";
import { setCameraSource, cameraUpFrom, cameraLayerDrawn } from "./bay-camera.js";
import { cakeChartDrawn } from "./cake-chart.js";
import { drawRestartRing } from "./restart-ring.js";
import { createSkip } from "./skip.js";
import { tickAutoLines } from "./auto-line.js";
import { tickGoating, goatingForTests } from "./mops-goating.js";
import { ventPullForPicture, ventPullDrawn } from "./vent-pull.js";
import { duckHolds } from "./duck-hold.js";
import { catchMomentSteps, drawCatchMoment, catchMomentNow } from "./catch-moment.js";
import { setPeopleDrawers, strokeBehindPeople, outlineChecks, pictureThingBox, thingPixels } from "./drawn-bounds.js";
import { drawLockupPicture } from "./lockup-pictures.js";
import { drawOutfit } from "./party-art.js";
import { partyWornNow } from "./party-outfit.js";
import { peopleDrawersNow, pushOut, depthItems, addDepthSource, addInFront, outOfBed } from "./room-model.js";
import { setRoomEngine, roomWaypoint, walkerSolids, freeSpot, homeDepthItems, homeDepthDrawn, physicsNow, physicsLog, clearPhysicsLog, HOME_BASELINES, afterMove } from "./room-model.js";

/**
 * The game-state fields a rebuilt beat may write, through engine().set(field, value). Anything else it
 * changes goes through a named hand-over function (place, face, step, still, moWalking). A beat that tries
 * to write another field stops with an error; tests/module-build.mjs checks the morning (and its home-alone
 * part) and the party night against this list.
 */
// (the evening, evening.js, also keeps the older program's record of night one: the crayon drawing on the wall, the
// brochure, the paw print, the posted yellow copy, the pink sheet in the vent, the lights; and ch1D, the loading bay; the escape, escape.js, the night, the ball and the journey;
// pickup day, pickup.js, the costume, the ship, the office, the keepsake drawing)
// ("taught": the zoom-in cards already shown this play-through, the engine's teach() set; the party's stare card,
// Brian 2026-11-28, shows once like every teach card)
export const ROLL_GOALS = Object.freeze(["Squatch: roll up!", "Squatch: roll into a ball by the vent"]);
export const BEAT_WRITES = Object.freeze(["ch1Rolled", "ch1Morning", "ch1PartyNow", "ch1HomeMorning", "ch1MopsGift", "ch1Lunch", "ch1Bay", "ch1Evening", "ch1Sneak", "ch1Step", "cur", "q", "ch1Chip", "ctrl", "scene", "act", "sqPose", "moPose", "sqLift", "zzz", "wardrobe", "ch1Crayon", "ch1Brochure", "ch1Paw", "ch1Signed", "ch1Mailed", "ch1PinkSucked", "ch1Lights", "ch1D", "ch1Escape", "ch1Night", "ch1DidBall", "ch1Journey", "ch1Pickup", "costumeOn", "ch1Ship", "ch1Office", "ch1Keepsake", "ch1Eggs", "ch1Shake", "taught", "walkTo"]);
// (cur and q: SKIP leaves out the steps of a stretch, skip.js dropSteps)
// (walkTo: a tap's walk, started by the reach rule's taps, act-spot.js; fix 33, Brian 2026-11-28)

export function createBridge() {
  const ch2Drawn = new Map(); // (Chapter 2 outlines drawn: ch2GoalOutline)
  const beats = new Map();
  // His crayon in the crate bed's stamp is there until a rebuilt beat says he has rubbed it out (the evening's 39b, and
  // every beat after it: crayonGone()).
  setCrayonSource(() => ![...beats.values()].some((b) => b.crayonGone && b.crayonGone()));
  // The Easter eggs (egg-crate.js, egg-potato.js, egg-bucket.js): optional taps for curious players, asked before the one tap rule.
  const eggs = [];
  // Where the speakers' heads are in a full-screen picture a line is said over (cutaway id: { heads: { who: box },
  // clear: [boxes the bubble keeps off] }): the bubble sits over the speaker drawn in the picture, not the room's.
  const overPlaces = new Map();
  // Per-frame hooks of modules that are not beats (home-looks.js): called from frame(), paused or not.
  const frameHooks = [];
  const guests = createGuestArt();
  // The engine functions the older program hands over (see handOver), and the fields beats have written.
  let engine = null;
  const written = new Set();
  // The bay's security camera is up from Day 2's beat 30 on (round 7, q: 123; bay-camera.js)
  setCameraSource(() => !!engine && cameraUpFrom(engine.get));
  const homeMusic = createHomeMusic(() => engine);
  const morningSound = createMorningSound(() => engine);
  // The SKIP button for long stretches where the player waits (skip.js; Brian 2026-11-29). Beats register their stretches.
  const skip = createSkip(() => engine);
  // (a guest's line: which guest says it, for the guest's own voice)
  const speechVoice = createSpeechVoice(() => engine, () => {
    const party = beats.get("ch1-party");
    return party && party.talker ? party.talker() : "";
  });
  // At home, while the TV story is on the screen, the music's cue is "tv"; while the bedtime story plays and the night
  // after it is still dark (the home morning's start), "bedtime" (music-picks.js: Joe's theme with its singing,
  // 2026-11-26); through the rest of the home morning, what it says (quiet for the PA, then "day2am").
  const boardAsked = []; // the board sounds asked for (tests)
  let musicCueNow = ""; // the cue the music last followed (refined), for tests
  const refineCue = (cue) => {
    // While a beat's alarm is on (the one capture rule: FUR!, the alarm, the search), no music; after it, the music
    // stays quiet in this place until a visit to another place (music-picks.js hushNow; Brian 2026-11-26).
    for (const [id, b] of beats) if (b.alarmOn && b.alarmOn()) return (hushNow(undefined, b.alarmKey ? b.alarmKey() : null, id), "");
    // the part that had the alarm started again (its state is a new one: a restart after the LOCKUP card, or ↺): a new
    // visit, so the music comes back
    const h = hushKey();
    if (h && h.owner) {
      const b = beats.get(h.owner);
      (!b || !b.alarmKey || b.alarmKey() !== h.key) && unhush();
    }
    if (cue !== "home") return cue;
    const tv = beats.get("ch1-tv-story"),
      bed = beats.get("ch1-bedtime-story"),
      hm = beats.get("ch1-home-morning"),
      // the home morning's own music: the bedtime music while the night is dark, quiet as it comes up and through the
      // PA, then "Morning" from the speaker (home-morning.js musicCue; null when it has no say)
      morning = hm && hm.musicCue ? hm.musicCue() : null,
      ev = beats.get("ch1-evening");
    // (the bedtime story's walk to bed and climb in are quiet: the TV story's music has ended with the film, and the
    // bedtime music starts as Squatch asks; Brian 2026-11-26, video note 0:03)
    if (tv && tv.showing && tv.showing()) return "tv";
    if (bed && bed.quietNow && bed.quietNow()) return "";
    // (Day 2's night one at home after the fight: no song tonight, story pass beat 41: their song is their bond, and its
    // absence is felt)
    if (ev && ev.nightNow && ev.nightNow()) return "";
    return bed && bed.showing && bed.showing() ? "bedtime" : morning != null ? morning : cue;
  };
  const api = {
    version: 1,
    /**
     * The older program hands over, once at start, the small engine functions rebuilt beats use: the story
     * queue (queue, say, card, run, until, tapWait, current), people (pos, place, face, step, still,
     * moWalking), state (get, and set for the BEAT_WRITES fields only), the chip, the chapter reset, the
     * evening start, forgetting the step restart's saved start, sound (soundState, audioCtx, masterGain, and the
     * music and effects levels under it: musicGain, fxGain), drawing (drawMops, squatchScale, text) and the clock.
     * cutIn(items) puts story steps in front of the one up now, which comes back after them (Brian 31a).
     * A later hand-over replaces an earlier one (the page made a new game).
     */
    handOver(e) {
      if (!e || typeof e !== "object") throw new Error("handOver needs the engine functions");
      e = hookScoreboard(hookEggFound(e));
      engine = Object.freeze({
        ...e,
        roomSolids: e.roomSolids ? () => dropAwayBucket(e.roomSolids()) : undefined, // (no wall where Mops took the bucket from)
        set(field, value) {
          if (!BEAT_WRITES.includes(field)) throw new Error(`a beat may not write ${field} (bridge.js BEAT_WRITES)`);
          written.add(field);
          const was = field === "sqPose" ? e.get("sqPose") : null;
          e.set(field, value);
          // (standing up from a bed pose inside the bed: feet to the floor in front of it, room-model.js, fix 40b)
          field === "sqPose" && was !== value && outOfBed(engine, was);
        },
      });
      setRoomEngine(engine);
      // (an outline is covered only by the real pixels of someone in front of its thing: drawn-bounds.js, fix 67)
      setPeopleDrawers(() => ch2PeopleNow() || peopleDrawersNow());
      setCh2Engine(engine);
    },
    /** True while Squatch is ducked behind the snack counter: the walk leaves him where he is (duck-hold.js). */
    holdStill: duckHolds,
    /** The room model (room-model.js): the next corner of a scripted step round the room's solids, or null (straight). */
    roomWaypoint,
    /** The room model: feet that ended in a solid go back out the side they came in by; Squatch and Mops keep apart. */
    /** Out of a solid, back the way he came (room-model.js); after his step, a tap's walk to a thing ends in its reach (thing-tap.js). */
    pushOut(who, p, solids) {
      const r = pushOut(who, p, solids);
      engine && thingTapTick(engine);
      return r;
    },
    /**
     * Clips `ctx` to the inside of the room picture's frame while a Chapter 1 room picture is up (Q scenes and the party
     * night), so the older program's cones stop at the room's wall (room-frame.js, R9). The caller saves and restores.
     * (The frame is in screen positions: in the hall that holds because Chapter 1 never moves the hall's camera, camX 0,
     * 15-ch1-scene1.js enterRoom.)
     */
    /**
     * Paints the current path in Chapter 1's sight-cone look (party-watch.js paintSightCone): dashed and pale while
     * Squatch is outside, solid yellow once `seen`. `edge` is how far he is from the cone (0 inside).
     */
    paintSightCone,
    /** How far a point is from a cone (0 when it is inside). See party-watch.js distToCone. */
    coneDist: distToCone,
    clipCone(ctx) {
      const party = beats.get("ch1-party"),
        ch1 = !!engine && (/^Q/.test(engine.get("scene") || "") || !!(party && party.active && party.active()));
      ch1 && ["closet", "hall", "passage", "hangar", "office"].includes(engine.room()) && clipToRoomFrame(ctx);
    },
    /** Tests: which of the loading bay picture's things (bay-depth.js) were painted again since the last call. */
    bayDepthDrawn,
    /** A tap at world position (x, y) on a Chapter 1 thing with a yellow line: in reach it acts, else he walks there (thing-tap.js, fix 33). */
    thingTap(x, y) {
      return !!engine && (eggs.some((g) => g.tapAt(engine, x, y)) || thingTapAt(engine, x, y));
    },
    /** A full-screen picture a line is said over: where its speakers' heads are, and what the bubble keeps off (egg-crate.js). */
    addOverPlace(id, place) {
      overPlaces.set(id, place);
    },
    /** An Easter egg (egg-run.js): { id, tapAt(engine, x, y), running() }. Its tap is asked first, and takes only a tap on its own small thing. */
    addEgg(egg) {
      if (!egg || typeof egg.tapAt !== "function" || eggs.some((g) => g.id === egg.id)) throw new Error("addEgg needs one new egg with tapAt");
      eggs.push(egg);
    },
    /** Tests: the Easter eggs' ids, and whether one is playing now. */
    eggIds() {
      return eggs.map((g) => g.id);
    },
    eggPlaying() {
      return eggs.some((g) => g.running());
    },
    /** Tests: the thought an Easter egg has up (egg.thought(), the potato), or null. */
    eggThought(id) {
      const g = eggs.find((q) => q.id === id);
      return g && g.thought ? g.thought() : null;
    },
    /** Tests: what an Easter egg last drew (egg.drawn()). */
    eggDrawn(id) {
      const g = eggs.find((q) => q.id === id);
      return g ? g.drawn() : null;
    },
    /** Tests: an Easter egg's own state, `what` one of its test readers (the potato's out, carrying), or null. */
    eggState(id, what) {
      const g = eggs.find((q) => q.id === id);
      return g && typeof g[what] === "function" && !["tapAt", "running"].includes(what) ? g[what]() : null;
    },
    /** Chapter 1 Easter egg finds (egg-found.js): the tally card and the record this playthrough. */
    markEggFound,
    eggsFound,
    resetEggs,
    keepEggs,
    putEggs,
    tapEggHint,
    syncEggTally: (state) => (syncScoreboard(state), syncChapterTally()),
    /** The end-of-chapter tally as page text (chapter-tally.js): the older program calls it every frame its tally panel is up. */
    showChapterTally: (title, lines) => showChapterTally(title, lines, () => engine && engine.press && engine.press()),
    // The final score on the same board, for when the ending's page cannot open (ch4-end-cards.js).
    showFinalScore: (card) => showFinalScore(card, () => engine && engine.press && engine.press()),
    /** Menu and result screens hide the joystick and ACTION/NEXT (menu-screen.js). */
    menuScreen,
    /** Tests: the scoreboard's lines as text. */
    boardLines,
    /** Skill points (scoreboard.js): the Mop-Off's best percent, one unseen night walk, . */
    awardMopOff,
    // (the chapter reset, ch1ResetState, calls this: the scoreboard's start, and the secret handshake forgets this playthrough's picks)
    chapterScoreStart: (n) => (handshakeChapterReset(), chapterScoreStart(n)),
    keepScore,
    putScore,
    clearScore,
    holdPlaythrough,
    awardSneak,
    /** The room model: right after a walker's own step (a pushed crate keeps out of things). */
    afterMove,
    /** The room model: a walker's own solids (grown by how much wider than a feet box his body is). */
    walkerSolids,
    /** The room model: the free floor nearest a place, for a walker in the room now. */
    freeSpot,
    /** The room model: the home room's things as items in the people's back-to-front list (drawn at their floor lines). */
    homeDepthItems,
    /** The room's back-to-front list's extra things: the home room's (with `paint`) and every module's (room-model.js). */
    depthItems,
    addDepthSource,
    /** The room model: who is drawn in front of a home thing while climbing over it (the morning's climb out of the crate bed). */
    addInFront,
    homeBaselines: HOME_BASELINES,
    /** Tests: the room model's record (moves through solids), where everyone stands now, the home things drawn over whom. */
    physicsNow,
    physicsLog,
    clearPhysicsLog,
    homeDepthDrawn,
    /** Tools only: the one-scale-per-room proposal (room-scale.js), on or off in this page, for its picture sheet. */
    showRoomScaleTable,
    /** The handed-over engine functions, or null before the older program has started. */
    engine() {
      return engine;
    },
    /** Every game-state field a beat has written so far (tests). */
    beatWrites() {
      return [...written];
    },
    /**
     * Mops's GANITOR name tag (ganitor.js), drawn by his drawing (60-frame-draw.js Fe) in his own units on `ctx`, at his
     * scale `scale` (game pixels to one of his units).
     */
    /** How the older program draws Mops's beard now (mops-beard.js: once snipped on pickup day, { beardLen: 0.5 }), or null. */
    mopsBeardLook() {
      // (the HUD's Mops face follows the snip: mops-face.js)
      syncMopsFace(engine && engine.drawMopsOn);
      return mopsBeardLook();
    },
    /** Tests: whether the HUD's Mops face shows the snipped beard. */
    mopsFaceSnipped,
    /** The spare jacket on Squatch, drawn as a jacket (round 9, fix 78 (c); squatch-jacket.js). */
    squatchJacket(ctx, q, T, R, shoulderY, handX, handY) {
      return drawSquatchJacket(ctx, q, T, R, shoulderY, handX, handY);
    },
    /** Squatch in the goat disguise, the boomerangs on his head and Mops's beard on his chin (disguise-art.js). */
    drawDisguisedSquatch(ctx, x, y, k, opts) {
      return drawDisguisedSquatch(engine, ctx, x, y, k, opts);
    },
    /** The big action button's font size for a long label: the longest word fits, 14 to 16 px (button-text.js). */
    buttonFont,
    /** Chapter 2's sign, door and frame words, drawn at a size that fits (ch2-sign-text.js). */
    drawSignText,
    /** Chapter 2's one crate, Chapter 1's own (ch2-crate.js). */
    drawCh2Crate,
    /** The goal beside the picture on a phone held on its side. See hud-side.js. */
    hudSide,
    hudGoalSide,
    /** The older program's hooks (ball-taught.js): a debug jump to a beat, and the chapter reset, set or clear "rolling taught". */
    ballTaughtJump,
    ballTaughtReset,
    /** Tests: what the goal outlines drawn since the last call checked (drawn-bounds.js outlineChecks). */
    outlineChecks,
    /**
     * What he wears, drawn by the older program's Squatch (60-frame-draw.js). Nothing while he is a ball
     * (ball-wear.js): the ball is his fur. A picture of him standing passes s.picture.
     */
    drawBallWear,
    /** True while the live Squatch is a ball, so party clothes are left off too (party-art.js drawOutfit). */
    ballHidesWear,
    /** Tests: which worn pieces were asked for, and whether each one was drawn. */
    takeBallWearLog,
    drawGanitorTag(ctx, scale) {
      const drew = drawGanitorTag(ctx, scale);
      // the gold star he won in the Mop-Off stays on his tag for the rest of the chapter (escape-mopoff.js)
      const es = beats.get("ch1-escape");
      es && es.tagStar && es.tagStar() && drawTagStar(ctx, GANITOR_TAG);
      return drew;
    },
    /** Tests: Mops's name tags drawn since the last call ({ readable, scale }). */
    ganitorTags() {
      return ganitorTagsDrawn();
    },
    /** Tests: what the hallway's crayon card drew last (ganitor.js), or null. */
    hallwayCrayonDrawn() {
      return hallwayCrayonDrawn();
    },
    /** Squatch's crayon card on the hallway wall, "ME" and "MOPS THE GANITOR" (ganitor.js), for 14-ch1-day2.js. */
    drawHallwayCrayon(ctx) {
      // (round 7, q: 128: the drawing stays hidden behind the crooked photo; nothing is drawn on the wall)
      return CRAYON_ON_WALL ? drawHallwayCrayon(ctx) : null;
    },
    /** The morning's music at home (its pick in music-picks.js: Floating in Space). See home-music.js. */
    homeMusic,
    /**
     * True while the home room's speaker really plays music: the morning's song, or the room's music after it (the
     * next song, music-picks.js PLAYS_ON). Its music notes show only then (Brian 2026-11-30: "floating in space stopped
     * playing, but music is still coming out of the speaker"). With sound off nothing is heard either way, so the notes
     * follow the story, as before.
     */
    speakerPlaying() {
      if (!engine || !engine.soundState || engine.soundState() !== "on") return true;
      return homeMusic.sounding() || musicOn();
    },
    /**
     * The music element, every frame it plays: the file and stretch its cue plays, and how loud now (music-picks.js).
     * At home while the TV story is on the screen the cue is "tv".
     */
    musicSpan(el, cue) {
      return keepInSpan(el, refineCue(cue));
    },
    /**
     * The one FUR alarm of Chapter 1 (Brian 2026-11-26, the red alert whoop: party-board-sounds.js BOARD.alarm), for
     * the older program's alarm sound. The music stops with it (hushNow). True once played; false while sound is off
     * (the older program then plays nothing either).
     */
    alarmSound() {
      const b = buses(engine);
      if (!b) return false;
      // (the music stops with the alarm, and stays quiet here until another place: music-picks.js hushNow; the older
      // program calls this each time its alarm sounds)
      hushNow();
      BOARD.alarm({ c: b.ctx, o: b.fx }, b.ctx.currentTime + 0.01);
      return true;
    },
    /**
     * One of the party's made-up sounds by its name (party-board-sounds.js BOARD: "tada", "twinkle"), at the effects level under
     * the master volume. Nothing plays while sound is off. True once played.
     */
    boardSound(name) {
      boardAsked.push(name);
      const b = buses(engine);
      if (!b || !BOARD[name]) return false;
      BOARD[name]({ c: b.ctx, o: b.fx }, b.ctx.currentTime + 0.01);
      return true;
    },
    /** Tests: every board sound asked for so far, in order (asked even while sound is off, when nothing plays). */
    boardAsked() {
      return boardAsked.slice();
    },
    /** Tests: the single-tap wobble of secret `id` now ({ k, w }), or null when it is still (egg-run.js). */
    eggWobbleNow(id) {
      return eggWobble(engine, id);
    },
    /** The older program's music cue, every frame once its music has started: where the music is (music-picks.js). */
    musicCue(cue) {
      seeCue((musicCueNow = refineCue(cue)));
      return cue;
    },
    /** Tests: the cue the music follows for the older program's cue `cue` (after the TV and bedtime stories'). */
    refinedCue(cue) {
      return refineCue(cue);
    },
    /** Tests: the cue the music follows now (after the TV story's and the bedtime story's), and where it is. */
    musicNow() {
      const v = visitNow();
      return { ...v, visitCue: v.cue, cue: musicCueNow };
    },
    /**
     * Plays one of the game's sounds that are not music by its name (music-picks.js SOUND_PICKS: Mops's bleat),
     * at the effects level under the master volume. The same player as the morning's bleat (music-picks.js
     * playSound); nothing plays while sound is off. True once asked for.
     */
    playSoundPick(name, v = 1) {
      const b = buses(engine);
      return !!b && playSound(b.ctx, b.fx, name, b.ctx.currentTime + 0.05, v);
    },
    /** Baby Squatch's recordings (baby-voice.js): "babble" or "singing", the music dipped under it; stop; which one plays; tests. */
    playBaby(name) {
      return playBabyVoice(engine, name);
    },
    stopBaby: stopBabyVoice,
    babyNow: babyVoiceNow,
    babyAsked: babyVoicesAsked,
    /** Tests: every sound pick asked for so far ({ name, at, started }). */
    soundPicksPlayed() {
      return soundsPlayed();
    },
    /** The morning's and home alone's made-up sounds (snoring, the ding-dong, mopping...). See morning-sound.js. */
    morningSound,
    /** How loud music and sound effects are under the master volume; the engine reads it. See sound-mix.js. */
    mix: MIX,
    /** The limiter between the engine's master volume and the speaker (one per audio context). See sound-out.js. */
    soundOut,
    /**
     * A speech bubble opens: its tick, and Mops's meh on his first line in a scene. His gentle lines
     * ("You have me.", party-lines.js `quiet`; his bedtime line, bedtime-story-lines.js) never get the meh. See
     * morning-sound.js. Everyone else's speech gets a muffled "wah-wah" voice under it (never a sung line or a
     * thought). See speech-voice.js.
     */
    bubbleSound(b, scene) {
      morningSound.bubble(b, scene, homeMusic.debug().playing, quietLine(b) || quietBedtimeLine(b));
      speechVoice.speak(b);
    },
    /** The title screen's Credits button (drawn by the older program's title) and a tap on it. See credits.js. */
    credits: Object.freeze({
      // (the secret handshake's button rides the same two calls: it is drawn and tapped only once every handshake is found; handshake-anytime.js)
      drawButton: (ctx) => (drawCreditsButton(ctx), api.handshakeAnytime && api.handshakeAnytime.draw(ctx)),
      tap: (x, y) => creditsTap(x, y) || !!(api.handshakeAnytime && api.handshakeAnytime.tap(x, y)),
      shown: creditsShown,
    }),
    /** The voices under speech bubbles (tests read what played). See speech-voice.js. */
    speechVoice,
    /**
     * A bubble's tail, drawn after the older program draws the bubble: pointed to the speaker's head, or a thought's
     * three circles to the thinker. Returns what it drew (tests). See bubble-tail.js.
     */
    drawBubbleTail,
    /**
     * Where a bubble sits (bubble-place.js): close over the speaker, off heads, and, unless it is placed beside its
     * speaker on purpose, off the goal's thing and the things the scene names (R10).
     */
    placeBubble(box, head, others, screen, keep = false, wrap = null) {
      // (fixer 2 (b), 2026-11-28: a bubble placed beside its speaker on purpose keeps off the named things too: the
      // morning's wall speaker covered the TV)
      // (`wrap`: the line as the game wrapped it; used only while a live beat asks for narrower wraps, Chapter 2's ch2-bubbles.js)
      const narrow = wrap && [...beats.values()].some((b) => b.bubbleWrap && (!b.active || b.active()));
      return placeBubble(box, head, others, screen, keep, this.bubbleThingsNow(), narrow ? wrap : null);
    },
    /**
     * The order the big button tries a beat's spots in (fixer 2, 2026-11-28; the older program offers the first one in
     * reach, 00-core.js pick). One rule for every beat:
     *   (j) ROLL · ball takes the big button only while a watcher's cone is near him (drawn last frame, within
     *       CONE_FADE.gone of his feet), in the beat's own order (a hiding place listed first still wins). The rest of
     *       the time, while the step has another thing to do, it is not offered, so the button names the yellow thing,
     *       or stays plain ACTION until he reaches it (Brian 2026-11-28, "A").
     *       A ball that is the step itself stays, wherever he stands in its reach, even when another spot is in the
     *       list: the goal asks him to roll ("Squatch: roll up!", "Squatch: roll into a ball by the vent"). A ball that
     *       is the only thing to do stays too (the hairball, the aisle). This is also the one place the game teaches
     *       rolling: the evening's hallway robot (beat 37, "Squatch: roll up!").
     *   (k) Until he has rolled up once (n.ch1Rolled, set here the first time he presses ROLL · ball), no OTHER ball is
     *       offered, cone or no cone (Brian 2026-11-29, "I'm good with C": ROLL · ball never shows until the game has
     *       taught rolling once; after that it may show anywhere it works). All of it is in ball-taught.js: cleared by the chapter reset and by a jump
     *       to beat 37 or earlier, set by a jump past it; a ↺ restart keeps it.
     *   (f) an optional extra (`extra: true`) comes after the step's goal spots: with both in reach, the goal wins.
     *       On a roll-up step the ball is that goal, so it is tried first.
     */
    orderSpots(list) {
      if (!Array.isArray(list) || !engine) return list;
      const isBall = (o) => !!o && o.verb === "ROLL" && /ball/i.test(o.cap || "");
      if (!list.some((o) => isBall(o) || (o && o.extra))) return list;
      // (the cones the frame drew, from the older program's list, as the tests read them: __ss is there in every build)
      const ss = typeof window !== "undefined" ? window.__ss : null,
        sq = engine.pos("sq"),
        room = engine.room(),
        near = !!(ss && ss.conesDrawn && sq) && ss.conesDrawn().some((c) => (!c.room || c.room === room) && distToCone(sq.x, sq.y, c.ox, c.oy, c.a, c.half, c.len) <= CONE_FADE.gone),
        goal = list.some((o) => o && o.verb && !o.extra && !isBall(o) && o.when !== false),
        // (the goal line names the step: rolling up, not "hide" or "get the pink slip")
        rollStep = ROLL_GOALS.includes(engine.get("ch1Chip") || ""),
        rolled = !!engine.get("ch1Rolled"),
        // (a ball that is the step itself stays; any other ball waits until rolling has been taught, then for a cone)
        kept = list.filter((o) => !isBall(o) || rollStep || !goal || (rolled && near)),
        withFlag = kept.map((o) => flagBallSpot(o, rolled, isBall, engine.set));
      if (rollStep) {
        const balls = withFlag.filter(isBall),
          rest = withFlag.filter((o) => !isBall(o));
        return [...balls, ...rest.filter((o) => !(o && o.extra)), ...rest.filter((o) => o && o.extra)];
      }
      return goal ? [...withFlag.filter((o) => !(o && o.extra) || isBall(o)), ...withFlag.filter((o) => o && o.extra && !isBall(o))] : withFlag;
    },
    /**
     * The head box { x, y, w, h } a bubble sits over and points to (fixer 2 (b), 2026-11-28: every speaker through the
     * one rule, bubble-place.js). `own` is the older program's box for Squatch and Mops. A live beat that draws the
     * speaker says where: its speakerBox(who) (the drawn head), else its speakerAt(who) point just over the head (a
     * head-sized box under it); the morning's wall speaker is its own box. In a close-up the older program decides.
     */
    bubbleHead(who, own) {
      if (!engine) return own || null;
      const cu = engine.current && engine.current();
      if (cu && cu.over) {
        // (current() says only that a picture is behind; the story step itself names it)
        const raw = engine.get && engine.get("cur"),
          op = raw && raw.over && overPlaces.get(raw.over.id),
          b = op && op.heads[who];
        return b ? { x: b.x0, y: b.y0, w: b.x1 - b.x0, h: b.y1 - b.y0 } : own || null;
      }
      for (const b of beats.values()) {
        const q = b.speakerBox && (!b.active || b.active()) ? b.speakerBox(who) : null;
        if (q) return { x: q.x0, y: q.y0, w: q.x1 - q.x0, h: q.y1 - q.y0 };
      }
      const at = this.speakerAt(who);
      if (at) return { x: at.x - 20, y: at.y + 6, w: 40, h: 36 };
      if (who === "speaker" && engine.room() === "closet") return { x: SPEAKER.x0, y: SPEAKER.y0, w: SPEAKER.x1 - SPEAKER.x0, h: SPEAKER.y1 - SPEAKER.y0 };
      return own || null;
    },
    /**
     * The small box a heard-through-a-door line points its tail to (Chapter 2's gas stop, diner and kitchen: the older
     * program's door point `at`), so the line is placed by the one rule like any other; null elsewhere, where it keeps
     * its old place (ch2-bubbles.js earBox).
     */
    earHead(at) {
      for (const b of beats.values()) {
        const q = b.earBox && (!b.active || b.active()) ? b.earBox(at) : null;
        if (q) return q;
      }
      return null;
    },
    /** The boxes a bubble keeps clear of now: the goal's thing (its yellow line this frame) and each live beat's bubbleThings(). */
    bubbleThingsNow() {
      if (!engine) return [];
      const out = [],
        ring = engine.get("lastRing");
      ring && ring.box && Math.abs((engine.time() || 0) - (ring.T || 0)) < 0.25 && out.push(ring.box);
      for (const b of beats.values()) if (b.bubbleThings && (!b.active || b.active())) out.push(...(b.bubbleThings() || []));
      const cu = engine.get && engine.get("cur"),
        op = cu && cu.over && overPlaces.get(cu.over.id);
      op && out.push(...op.clear);
      return out.filter(Boolean);
    },
    /** The wall speaker in the home room, for placing its bubble. See morning.js. */
    speakerBox() {
      return SPEAKER;
    },
    /**
     * (bedtime branch, 2026-11-26) Mops's mop bucket in the home room (Brian: "Let's go with it moving forward"), drawn
     * over the painted bucket of the locked picture, under the people, and again over Squatch when he stands behind it.
     * Returns its box, or null while not ready (the painted bucket shows). See mop-bucket.js.
     */
    drawHomeBucket(ctx, front) {
      return drawHomeMopBucket(ctx, front, !!engine && isNightNow(engine.get));
    },
    /** True while Mops has the home bucket at work: it is not in the room (no tap, no wall, no avoid box). */
    homeBucketAway,
    homeBucketCarry,
    /** Tests: where the home bucket is rolled to now ({ dx, dy, rot }). */
    homeBucketCarryAt,
    /** Tests: where the home bucket was last drawn. */
    homeBucketDrawn: lastHomeMopBucket,
    /** The full-screen cutaway (tests read what its last frame drew). See cutaway.js. */
    cutaway: Object.freeze({ last: lastCutaway }),
    /**
     * The night look (Brian, 2026-11-26: every room looks different at night). The older program draws each locked
     * room picture, and cuts pieces of it, from nightPicture(id, img): at night the room's night picture or its tinted
     * one, by day `img` itself. nightNow() says whether the story is at night; nightDrawn() (tests) which rooms drew
     * their night look since the last call. See night-look.js.
     */
    nightPicture(id, img) {
      // (round 9, fix 55: office v3 in place of v2, locked 2026-11-29: escape-place.js)
      id === "office" && (img = officePicture(img));
      // (round 9, fix 37: hall v3 in place of v2, locked 2026-11-29: hall-v3.js)
      id === "hall" && (img = hallPicture(img));
      return nightPicture(id, img, !!engine && isNightNow(engine.get));
    },
    nightNow() {
      return !!engine && isNightNow(engine.get);
    },
    nightDrawn,
    /** After the older program draws a locked picture: the pull of the vents in it (vent-pull.js; Brian 2026-11-28). */
    // (round 9, fix 59: the hallway v7 has no painted keypad; it shows beside the office's opening only while
    // Squatch is near it: office-opening.js)
    /** Day 2's cut-ins: the one close-up arm (round 9, fix 62: the home morning's PUT IN · box arm), up from below. */
    drawPawArm(ctx, paw) {
      furryArm(ctx, { x: paw.x, y: paw.y + 20 }, { x: paw.x + 120, y: 760 });
    },
    // (the hall's picture: a beat that is on there draws the hall floor vent's swirl and his fur, its `hallVent`)
    ventPull: (ctx, id, T) => (ventPullForPicture(ctx, id, T), id === "hallway" && engine && keypadNear(engine.pos("sq")) && drawOpeningKeypad(ctx), id === "hall" && [...beats.values()].some((b) => b.hallVent && b.hallVent(ctx, T || 0))),
    /** Tests: which vents' pull was drawn (vent-pull.js). */
    ventPullDrawn,
    /**
     * The station's snack, named in one place (snack-name.js; Brian 2026-11-26, question 86): snack("name") for
     * sentence text, "one" for one of them, "NAME" and "ONE" in capitals. The older program guards each use and shows
     * a plain word ("snacks") if the module script ever fails.
     */
    snack: snackWord,
    /**
     * The station's stamp on a crate the older program draws (its crate, the old calendar): a blue star and the snack's
     * name in thin blue letters, centred at (x, y), `s` times its size. See crate-stamp.js.
     */
    /**
     * The catch moment in front of every LOCKUP card (catch-moment.js; Brian 2026-11-28): its story steps, with whoever
     * caught him from the beat that is on (`catcher()`), and its drawing over the picture.
     */
    catchMoment() {
      return catchMomentSteps(engine, () => {
        for (const b of beats.values()) {
          const c = b.catcher && b.catcher();
          if (c) return c;
        }
        return null;
      });
    },
    drawCatch(ctx) {
      drawCatchMoment(ctx, engine);
    },
    /** The LOCKUP card's rotating picture and saying (lockup-pictures.js, round 9). */
    drawLockup(ctx, card, sq, base) {
      // in the party he is drawn in what he wears now (Brian 2026-12-04), at the scale the card's drawer used
      const w = base && partyWornNow(engine);
      return drawLockupPicture(ctx, card, w ? (x, y, k, o) => (sq(x, y, k, o), drawOutfit(ctx, x, y, base * k, w, (o && o.f) || 1, { picture: true })) : sq);
    },
    /** Tests: the catch moment up now, or null. */
    catchMomentNow,
    drawSnackStamp(ctx, x, y, s) {
      return drawStationStamp(ctx, x, y, s);
    },
    /** Tests: the layers for the snack's name (the crate bed's stamp over the home pictures, the hall tin's lid). */
    crateStampDrawn,
    /** Tests: the bay camera's layer (round 7, q: 123): how many pictures had it, and the last one's id. */
    cameraLayerDrawn,
    /** The HUD calls this each frame: the ring that fills around the ↺ while it is held (restart-ring.js). */
    drawRestartRing(btn, hold, dt) {
      skip.hold(hold); // (a fired restart starts a SKIP run's 3 seconds again: skip.js)
      return drawRestartRing(btn, hold, dt);
    },
    /** The one per-frame hook modules have (the morning's tick calls it every frame): the SKIP clock, the lines that move on by themselves, and Mops's rare goating line. */
    frame(dt) {
      skip.tick(dt);
      tickAutoLines(engine);
      tickGoating(engine, dt, api); // (Mops's rare "I'm goating in space." while he stands idle: mops-goating.js)
      if (engine) for (const f of frameHooks) f(engine, dt);
    },
    /** Tests: the goating Easter egg's odds and counts (mops-goating.js). */
    goating: goatingForTests,
    /** A module that is not a beat asks to be called every frame: fn(engine, dt) (home-looks.js). */
    addFrameHook(fn) {
      typeof fn === "function" && frameHooks.push(fn);
    },
    /** SKIP (skip.js): beats register their long stretches; the older program's frame update ticks it. */
    skip,
    /** Tests: the crayon chart over his bed, as the home pictures' layer last drew it (cake-chart.js). */
    cakeChartDrawn,
    /**
     * What the older program still runs, handed what it uses once (src/game/90-input-shell.js): Chapter 1's hall alarm
     * (hall-alarm.js), Chapter 3 (ch3-game.js: its order, state and tally; ch3-rooms.js: its room), and what is left of Chapter 4 (ch4-game.js: state, openers, final score; ch4-rooms.js: the old stand
     * and port; ch4-pictures.js: the old full-screen pictures). Each takes its dependencies and returns its functions.
     */
    hallAlarm: createHallAlarm,
    ch3Game: createCh3Game,
    ch3Rooms: createCh3Rooms,
    ch4Game: createCh4Game,
    ch4Rooms: createCh4Rooms,
    ch4Pictures: createCh4Pictures,
    /** Register a rebuilt beat. Ids are unique; registering one twice is a mistake, so it throws. */
    registerBeat(id, beat) {
      if (typeof id !== "string" || !id) throw new Error("registerBeat needs an id");
      if (!beat || typeof beat !== "object") throw new Error(`registerBeat(${id}) needs a beat object`);
      if (beats.has(id)) throw new Error(`beat ${id} is registered twice`);
      beats.set(id, beat);
    },
    /** The rebuilt beat with this id, or null while the older program still runs it. */
    beat(id) {
      return beats.get(id) || null;
    },
    /**
     * The rebuilt beat that draws the room on screen now (the party night, the lunch sneak, the bay's 36b and the evening in the
     * hall; the loading bay, the evening and the escape in the loading bay; the escape in the vent), or null: the older program asks it for the room's picture, and in the hall for its
     * walls (bounds) and what feet cannot walk through (solids).
     */
    hallOwner() {
      for (const b of beats.values()) if (b.ownsRoom && b.ownsRoom()) return b;
      return null;
    },
    /**
     * Where a speaker's bubble points, from the rebuilt beat that places it (Isfred beside him at the party, the wall
     * speakers, Squatch's eyes in a plant...), or null: the older program's own place for that speaker. Only a beat that is on now (active) answers.
     */
    speakerAt(who) {
      for (const b of beats.values()) {
        const at = b.speakerAt && (!b.active || b.active()) ? b.speakerAt(who) : null;
        if (at) return at;
      }
      return null;
    },
    /** The name over a speaker's bubble, from the rebuilt beat that names that speaker, or "". */
    speakerName(who) {
      for (const b of beats.values()) {
        // (only a beat that names speakers by who they are: the morning's speakerName() names its own wall speaker)
        const name = b.speakerName && b.speakerName.length >= 1 && b.speakerName(who);
        if (name) return name;
      }
      return "";
    },
    /** A bubble that sits beside its speaker instead of over him, from the rebuilt beat that says so, or null. */
    bubbleBeside(who) {
      for (const b of beats.values()) {
        const at = b.bubbleBeside && b.bubbleBeside(who);
        if (at) return at;
      }
      return null;
    },
    /**
     * Whether one of the older program's room furniture boxes (00-core.js CH1_FURNITURE) is solid now: a ship-only one
     * once the ship is in (`ship`) or the beat drawing the room has it docked; none while that beat draws another place
     * in the room (pickup day's cargo hold is drawn in the bay's room: round 9, group B, from the coordinator's play
     * review, "only the hold's own things are solid there").
     */
    roomFurniture(i, ship) {
      const o = this.hallOwner();
      if (o && o.ownFurnitureOnly && o.ownFurnitureOnly()) return false;
      return !i.ship || !!ship || !!(o && o.docked && o.docked());
    },
    /** Feet nobody walks through that a rebuilt beat adds to a room the older program draws (00-core.js). */
    extraSolids(room) {
      const out = [];
      for (const b of beats.values()) b.extraSolids && out.push(...b.extraSolids(room));
      return out;
    },
    /** Ids of every rebuilt beat, in the order they were registered. */
    beatIds() {
      return [...beats.keys()];
    },
    /**
     * Draws the one highlight (outline.js: the dashed gold line) round the real thing a Chapter 1 goal needs (GOAL_TARGETS), pulsing
     * gently. `picture` is the locked room picture on screen (traced things come from it). `avoid` is a list of
     * boxes (the people standing there): the outline is not drawn inside them, so it never draws over Squatch
     * (Brian, 2026-11-23: "The dash outline drawing over him doesn't work."). Returns the box outlined, or null
     * when this goal has no outline.
     */
    drawGoalOutline(ctx, room, spotId, picture, time, avoid) {
      const target = GOAL_TARGETS[room + ":" + spotId];
      if (!target) return null;
      // the party draws the hall on its own locked picture: trace from that one (the older program's last room
      // picture is another room's, so the plant's outline was traced from the wrong picture and drew nothing)
      const party = beats.get("ch1-party"),
        own = party && party.roomPicture ? party.roomPicture() : null;
      own && (picture = own);
      const alpha = 0.85 + 0.15 * Math.sin((time || 0) * 4); // always clearly visible (Brian G#430: "I can't really see it")
      // (`avoid` is no longer used: only someone really drawn in front of the thing covers its line, round 9 fix 67;
      // a box round a person cut half the poster's line away as Mops walked up to it)
      // the thing's real drawn bounds this frame (the game's own drawing, or the locked picture's pixels inside the typed search box):
      // the dashed rubber band goes round the hull of these pixels (Brian 2026-12-05, "Band"). The bottom of
      // their box is also the thing's foot line (where it meets the floor), for who stands in front of it. A flat rect's foot is its bottom.
      let drawn = null;
      let M = null;
      let dx = 0; // (a thing that walks, Rusty: traced where it was drawn once, the line moved to where it is now)
      if (target.rect) drawn = target.rect;
      else if (target.source) {
        // a thing the game draws: its own set pixels give the box, so its foot line is its lowest real pixel, not the search box's bottom
        const src = target.source();
        M = src ? thingPixels(room + ":" + spotId + ":px:drawn" + (target.sig ? ":" + target.sig() : ""), src, target.trace) : null;
        drawn = M && M.box;
        if (drawn && target.shift) (dx = target.shift()), (drawn = { ...drawn, x0: drawn.x0 + dx, x1: drawn.x1 + dx });
      } else if (picture && picture.complete && picture.naturalWidth) drawn = pictureThingBox(room + ":" + spotId + ":foot:" + picture.src, picture, target.trace);
      if (!drawn) return target.rect || target.trace; // (nothing readable yet: no line, never a typed box round a drawn thing)
      strokeBehindPeople(ctx, { x0: drawn.x0, y0: drawn.y0, x1: drawn.x1, y1: drawn.y1, foot: drawn.y1 }, (c) => {
        c.save();
        c.globalAlpha = alpha;
        c.setLineDash([OUTLINE.dash, OUTLINE.dash * 0.7]);
        c.lineWidth = OUTLINE.width;
        c.strokeStyle = OUTLINE.color;
        dx && c.translate(dx, 0);
        if (target.rect) c.strokeRect(drawn.x0, drawn.y0, drawn.x1 - drawn.x0, drawn.y1 - drawn.y0);
        else {
          M = M || thingPixels(room + ":" + spotId + ":px:" + picture.src, picture, target.trace);
          M && bandOutline(c, bandPoints(M, 4));
        }
        c.restore();
      });
      return target.shift ? drawn : target.rect || target.trace;
    },
    /**
     * Chapter 2's goal, outlined round its thing (ch2-goal-outline.js) by the same code as Chapter 1's (drawGoalOutline).
     * `spot` is the goal's spot (its id and the room's name pick the thing). Always true, so the older
     * program draws no circle on the floor. Notes each outline drawn (tests: ch2Outlines).
     */
    ch2GoalOutline(ctx, room, spot, time) {
      const box = api.drawGoalOutline(ctx, room, spot.id, null, time, []);
      box && ch2Drawn.set(room + ":" + spot.id, { room, id: spot.id, box, time });
      return true; // (a spot with no thing to outline draws nothing: Chapter 2 has no circle on the floor)
    },
    /** Tests: the Chapter 2 outlines drawn so far, newest time last: [{ room, id, box, time }]. */
    ch2Outlines() {
      return [...ch2Drawn.values()];
    },
    /** Where a "VERB · thing" label goes: next to its thing, clear of Squatch and other things. See cap-place.js. */
    placeLabel,
    /** Whether Chapter 1 shows "VERB · thing" words beside the things (false: the gold line alone, #110). See cap-place.js. */
    thingWords: THING_WORDS,
    /**
     * True where no "VERB · thing" words are drawn beside things: Chapter 1 (its scenes S, O and Q, and the party night,
     * whose scenes are P like Chapter 3's, so it asks the party beat) and, since 2026-12-23, Chapter 2 (its scenes G),
     * while THING_WORDS is false.
     */
    noThingWords(scene) {
      if (THING_WORDS) return false;
      const party = beats.get("ch1-party");
      return /^[GSOQ]/.test(scene || "") || !!(party && party.active && party.active());
    },
    /** Tap to walk around furniture: the corners to walk through. See tap-path.js. */
    findPath,
    /** How tall a grown-up is drawn in a room (85% of its door; the party hall 40% bigger). See room-sizes.js. */
    adultPxFor,
    /** 85% of a room's door, with no party-hall growth. See room-sizes.js. */
    doorAdultPx,
    /** True while singing is on (no background music then). See music-rules.js. */
    singingNow,
    /** Seconds a guest watches Squatch with "?" before it turns into "!". See party-watch.js. */
    seenTooLong: SEEN_TOO_LONG_SECONDS,
    /** The approved guest pictures (guests.js), for the party's own drawing. */
    guests,
    /** The approved guest who stands in place of one of the older program's guest kinds, or null. See guests.js. */
    guestId(kind) {
      return guests.idFor(kind);
    },
    /** Draws an approved party guest; false while its picture is not ready (the caller draws its own). */
    drawGuest(ctx, kind, x, y, adultPx, time) {
      return guests.draw(ctx, kind, x, y, adultPx, time);
    },
    /** Hit Balloon's hand-over to the party (party-game-starts.js): { start(onEnd) } once the game is in the build. */
    registerHitBalloon,
  };
  api.ch1Continue = createCh1Continue(api);
  api.handshakeAnytime = createHandshakeAnytime(api); // the title's Secret Handshake button once all are found (handshake-anytime.js)
  watchShipTrip(api); // the ship between chapters (ship-trip.js): onShipOstrichSecret, and a watch on the music tick
  installPlayLink(api); // ?play=<party game>: the tester page (games/index.html)
  installPieceHost(api); // side pieces (piece-host.js): startPiece, drawn by the game's Squatch and Mops
  return Object.freeze(api);
}

