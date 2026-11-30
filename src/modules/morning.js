/**
 * The morning (Chapter 1, walkthrough beats 1 and 2), rebuilt as a module: from Squatch waking up to Mops
 * leaving for work. Brian's order (docs/BRIAN-ASKS-OPEN.md "Build next" item 1, G 547 to 567) with his
 * answers of 2026-11-23 (Q1 to Q8 in the private MORNING-PLAN.md):
 *   cards (Joe's theme plays on the first, if sound is on); Squatch asleep and snoring, Mops mopping with his
 *   beard, round and round: along the floor to his bucket, a wring over it, back out (mop-loop.js); the wall
 *   speaker's ding-dong, then its party news wakes Squatch; Mops "Morning, Squatch."; Squatch "Party?"; Mops
 *   mops from where he stands along the floor to his bucket, leaving a wet streak (Brian 21a); the
 *   beard-wringing cutaway (the dunk plays by itself, Brian 30a; in the wringing picture a tap on his glowing
 *   beard makes it squirt and Mops says "Hey, stop that!", Brian 31a); the speaker announces Dog Zylan;
 *   the tap starts Brian's recording, the notes and Squatch getting out of bed; Mops "Floating in space!...";
 *   the kid sings (SING ALONG) or walks to Mops (TALK · Mops); the goodbye; Mops walks out; Squatch home alone
 *   (home-alone.js: the homework, and the closet, bed and calendar if the kid wants); "That evening…".
 * Every step waits for a tap (one bubble at a time), except a cutaway picture with no words and nothing to tap
 * (Brian 30a). Animations a tap started (the ding-dong and waking, the mopping, the stand-up, the beard shake,
 * the walk out) may lead straight to the next step. The NEXT button is the only "tap" cue (Brian 18a).
 * Its sounds (Brian 34A, the sound board's picks) play from tick() and the steps (morning-sound.js).
 *
 * Words come only from morning-lines.js. Game state is written only through the bridge's engine.set with
 * the fields bridge.js names (BEAT_WRITES), and the few hand-over functions (place, face, step).
 * The beat's own progress lives in the game state as ch1Morning, so the step restart (↺) keeps it.
 */
import { line } from "./morning-lines.js";
import { dropSteps } from "./skip.js";
import { autoLine } from "./auto-line.js";
import { cutawaySteps, drawCutaway, soundsBetween, beardTarget, closeUpSpeaker, SQUIRT, PAW } from "./cutaway.js";
import { beardSqueezedByPlayer } from "./beard-egg.js";
import { newButt, buttStart, tickButt } from "./bucket-butt.js";
import { setHomeBucketCarry, setHomeBucketAway } from "./mop-bucket.js";
import { createHomeAlone, HOME_THINGS } from "./home-alone.js";
import { MORNING_SOUND } from "./morning-sound.js";
import { createMopLoop, drawWet } from "./mop-loop.js";
import { mopsBeardLook } from "./mops-beard.js";
import { SING, SING_TIMES, nextLyric, offerAt, squatchBop, mopsBop, spinAt, spinTurn, spinPlan, drawMorningNote } from "./morning-dance.js";

// The wooden speaker in the locked home picture v6 (x 1141 to 1191, y 210 to 263 of 1280 x 830), in game
// positions. Nothing else types these numbers: the bubble placement asks for them through the bridge.
export const SPEAKER = Object.freeze({ x0: 856, y0: 162, x1: 893, y1: 203 });
// Where people stand, and how fast things move (game positions, pixels a second, seconds).
export const MORNING_PLACES = Object.freeze({
  bed: { x: 205, y: 470 }, // Squatch's feet while he is in the crate bed
  outOfBed: { x: 250, y: 574 }, // the floor in front of the bed, where getting up ends
  mops: { x: 690, y: 560 }, // beside the painted bucket
  mopFrom: { x: 830, y: 560 }, // the door end of the floor Mops mops; his loop starts here (mop-loop.js)
  wring: { x: 675, y: 528 }, // a step up to the painted bucket: from here his wrung beard reaches over its rim
  water: { x0: 545, x1: 586, y: 508 }, // the water in the painted bucket (locked home picture v6), for the drips
  beardTip: 50, // how far in front of Mops (game pixels) his beard sweeps the floor
  door: { x: 880, y: 458 }, // the right-wall opening Mops leaves by
  talkReach: 200, // how near Mops Squatch must stand for TALK · Mops
  talkGap: 180, // feet apart (left to right) when they talk, so their drawings do not overlap
  talkFloor: 595, // the floor line in front of the bucket, where Squatch steps back to
});
const PACE = Object.freeze({ wake: 0.45, rise: 0.5, standUp: 150, shake: 0.7, leave: 160, notesEvery: 0.5, noteLife: 2.4, mop: 70, mopAtLeast: 1, wetDries: 12 });

// Brian 31a: seconds after the beard's squirt that Mops says "Hey, stop that!" (the water has landed by then).
const STOP_AFTER = SQUIRT.fly + 0.3;
// Brian 2026-11-29, "A": seconds the glowing beard waits for a tap before it squirts by itself.
export const BEARD_WAIT = 3;

export function createMorning(bridge) {
  const E = () => bridge.engine();
  const sound = bridge.morningSound;
  // When the step sounds last played (not game state: ↺ starts them again with the step).
  const cue = { step: "", t: 0, k: 0, cut: "", el: 0 };
  const M = () => {
    const e = E();
    return (e && e.get("ch1Morning")) || null;
  };
  // The beat's progress, while the morning is on screen (Chapter 1, at home); otherwise null.
  const live = () => {
    const m = M(),
      e = E();
    return m && e.room() === "closet" && String(e.get("scene") || "")[0] === "Q" ? m : null;
  };
  const step = (name, extra) => E().set("ch1Morning", { ...(M() || {}), step: name, t: 0, ...(extra || {}) });
  const speakerTalking = () => {
    const c = E().current();
    return !!c && c.k === "bub" && c.who === "speaker";
  };
  // The ding-dong is ringing (the tap on the sleeping room rang it; the speaker's words wait for it).
  const ringing = (m) => !!m && m.step === "waking" && m.chimeAt != null && E().time() - m.chimeAt < MORNING_SOUND.wordsAfter;
  // Squatch snores while he sleeps, from the "This is Squatch" card on (the first card is the resort).
  const snoring = (m) => {
    if (!m || m.step !== "asleep") return false;
    const c = E().current();
    return !(c && c.k === "card" && c.id === "jupiter");
  };
  // The room with no words is up (Squatch asleep, waiting for the tap): Mops goes round his mopping loop.
  const quiet = (m) => {
    const c = E().current();
    return !!m && m.step === "asleep" && !!c && c.k === "wait";
  };
  // The tap on the sleeping room: the speaker's ding-dong (sound on), Squatch starts to sit up, and Mops stops
  // where he is (still mopping, on the spot).
  function ding() {
    const e = E();
    sound.chime();
    loop.hold(M());
    e.set("sqPose", "sit");
    step("waking", { chimeAt: e.time() });
  }
  // The tap on "Party?": Mops goes back to mopping, from where he stands along the floor to his bucket (Brian
  // 21a: the close-up "would only make sense if he was just mopping the floor just beforehand"). The tap came
  // anywhere in his loop, so he may stand on either side of the bucket spot: out along his stretch, or a step
  // past it at the wring spot. He faces the bucket all the way (from the wring spot he just steps back), and
  // if he is already at the spot he still mops two strokes there first (PACE.mopAtLeast).
  function mopAlong() {
    const e = E(),
      tip = e.pos("mops").x - MORNING_PLACES.beardTip,
      y = MORNING_PLACES.mops.y + 12; // just below his hooves, so the streak shows along his whole length
    e.set("moPose", "mop");
    e.face("mops", -1);
    step("mopping", { wet: { x0: tip, x1: tip + 24, y, dryAt: -1 } });
  }

  function faceEachOther() {
    const e = E(),
      sq = e.pos("sq"),
      mo = e.pos("mops");
    e.face("mops", sq.x < mo.x ? -1 : 1);
    e.face("sq", mo.x > sq.x ? 1 : -1);
  }
  // The Dog Zylan tap: Brian's recording (sound on only), the notes, and Squatch getting out of bed. Mops's song
  // line waits until the recording can be heard (it starts past the file's quiet first seconds, home-music.js).
  function songStarts() {
    bridge.homeMusic.start();
    step("standup", { notes: true, notesAt: E().time(), phase: "rise" });
  }
  function goodbye() {
    const e = E();
    return [e.say("mops", line("mops-work")), e.say("mops", line("mops-stay")), e.run(leave)];
  }
  // The song clock (home-music.js): seconds since the song started; game time when sound is off.
  const songNow = () => bridge.homeMusic.songTime();
  // Mops's song line has been tapped: Squatch walks over to stand beside Mops and the two bop to the music. SING ALONG
  // and its chip wait for the first lyric to be near (Brian 2026-11-29: "wait to give the option to sing until 'I'm
  // floating in space' lyric is about to come up").
  function bopStarts() {
    const e = E(),
      mo = e.pos("mops");
    e.set("ctrl", false);
    e.set("ch1Chip", "");
    e.set("sqPose", "stand");
    step("bop", { notes: true, phase: "walk", spot: { x: mo.x + SING.danceSide * SING.danceGap, y: SING.danceFloor }, moSpot: { x: mo.x, y: mo.y } });
  }
  // The kid tapped SING ALONG: Squatch's sung line comes up on the next lyric (a late tap waits for the next one), then
  // Mops's answer, then the cutaway of the two singing close together, then they dance in the room till the chorus ends.
  function sing() {
    const e = E(),
      m = M() || {},
      at = nextLyric(songNow());
    e.set("ctrl", false);
    e.set("act", null);
    e.still("sq");
    faceEachOther();
    step("sing", { notes: true, lyric: at, early: at != null && at < SING_TIMES.sung[2], spot: m.spot || { x: e.pos("sq").x, y: e.pos("sq").y }, moSpot: m.moSpot || { x: e.pos("mops").x, y: e.pos("mops").y } });
    e.queue([
      e.until(() => !M() || at == null || songNow() >= at - SING.lead),
      e.run(() => (faceEachOther(), e.set("sqPose", "sing"), M() && (M().sungAt = songNow()))),
      autoLine(e.say("sq", line("sq-sing"), "song")),
      e.run(() => (e.set("sqPose", "stand"), e.set("moPose", "sing"))),
      autoLine(e.say("mops", line("mops-sing"), "song")),
      e.run(() => e.set("moPose", "stand")),
      // Brian: "Maybe there's even a brief cutaway after we hit sing together of them close together singing and
      // swaying or dancing or something?" No words, nothing to tap: it plays by itself (30a).
      ...cutawaySteps("singalong"),
      e.run(spinStarts),
    ]);
  }
  // Back in the room: they spin on their spots till the chorus ends (the song's own bleat comes just after, at 40.9). If Squatch sang
  // in the first chorus, he sings his line again on the chorus's last lyric.
  function spinStarts() {
    const e = E(),
      m = M() || {},
      last = SING_TIMES.sung[SING_TIMES.sung.length - 1],
      now = songNow();
    const again = !!m.early && last != null && now < last - SING.lead;
    e.set("moPose", "stand");
    e.set("ch1Chip", ""); // (he has sung along: no goal left on screen while they dance)
    faceEachOther();
    step("spin", { notes: true, phase: "spin", from: now, ...spinPlan(now, again ? last : null), again, spot: m.spot, moSpot: m.moSpot, sungAt: m.sungAt });
  }
  // The spin is over (back on their spots): face each other, then the goodbye as before.
  function spinEnds() {
    const e = E(),
      m = M();
    m && m.spot && (e.place("sq", m.spot.x, m.spot.y), e.place("mops", m.moSpot.x, m.moSpot.y));
    e.set("sqPose", "stand");
    e.set("moPose", "stand");
    faceEachOther();
    step("goodbye", { notes: true, backTo: null, down: true });
    e.queue([...goodbye()]);
  }
  // The second sung line, on the chorus's last lyric.
  function singAgain() {
    const e = E();
    faceEachOther();
    e.set("sqPose", "sing");
    M() && (M().phase = "again");
    // after it they go on turning, a turn a bar
    e.queue([autoLine(e.say("sq", line("sq-sing"), "song")), e.run(() => (e.set("sqPose", "lie"), M() && Object.assign(M(), { phase: "after", ...spinPlan(songNow(), null) })))]);
  }
  function talk() {
    const e = E(),
      sq = e.pos("sq"),
      mo = e.pos("mops"),
      side = sq.x < mo.x ? -1 : 1;
    e.set("ctrl", false);
    e.set("act", null);
    e.still("sq");
    e.set("sqPose", "stand");
    // Too close to talk without standing inside Mops's drawing: Squatch steps back first (the tap started it).
    const back = Math.abs(sq.x - mo.x) < MORNING_PLACES.talkGap ? { x: mo.x + side * MORNING_PLACES.talkGap, y: Math.max(sq.y, MORNING_PLACES.talkFloor) } : null;
    back || faceEachOther();
    step("goodbye", { backTo: back, down: back ? false : true });
    e.queue([e.until(() => !M() || !M().backTo), ...goodbye()]);
  }
  // SKIP (skip.js; Brian 2026-11-29, B: at 3 s, the first viewing too). The sing-along, from Mops's song line to his goodbye:
  // the jump is what the spin's end does (the goodbye with both on their dancing spots), TALK · Mops's goal without its walk.
  function skipSong() {
    const e = E(),
      m = M();
    if (!m) return;
    const mo = e.pos("mops");
    m.spot = m.spot || { x: mo.x + SING.danceSide * SING.danceGap, y: SING.danceFloor };
    m.moSpot = m.moSpot || { x: mo.x, y: mo.y };
    m.singAt = null;
    // the song is where playing it out puts it for the goodbye (the chorus's end), never back to the top
    bridge.homeMusic.seek(SING_TIMES.chorusEnd);
    dropSteps(e, () => true);
    e.set("ctrl", false);
    e.set("act", null);
    e.set("ch1Chip", "");
    e.still("sq");
    e.stopWalk();
    spinEnds();
  }
  bridge.skip.register({
    id: "singalong",
    label: line("button-skip-song"),
    key: () => (live() && M().singAt != null && ["awake", "up", "bop", "song", "sing", "spin"].includes(M().step) ? "" + M().singAt : null),
    jump: skipSong,
  });
  function leave() {
    const e = E();
    e.set("ctrl", false);
    e.set("ch1Chip", "");
    e.set("moPose", "stand");
    e.face("mops", 1);
    e.moWalking(true);
    e.forgetSaved();
    // (Brian 2026-11-29: he takes his bucket to work, butting it out of the door with his head: bucket-butt.js)
    step("butt", { butt: newButt() });
  }
  // The bucket is out of the room, Mops goes out after it.
  let tookBucket = false; // (this file took it: only this file puts it back; Day 2's morning, home-morning.js, takes it its own way)
  function buttDone() {
    tookBucket = true;
    setHomeBucketCarry(0);
    setHomeBucketAway(true);
    E().moWalking(true);
    step("leave");
  }
  // Mops is out of the door: Squatch is home alone until he has done his homework.
  function gone() {
    const e = E();
    sound.play("door");
    e.set("moPose", "hidden");
    e.moWalking(false);
    home.start();
  }
  function evening() {
    const e = E();
    step("evening");
    e.queue([
      // Q8: the recording fades out on "That evening…", under a soft whoosh and two bell notes.
      e.run(() => (bridge.homeMusic.stop(), sound.play("evening"))),
      e.card("later", line("card-evening")),
      e.run(() => (e.set("ch1Morning", null), e.eveningStarts())),
    ]);
  }
  // Is Mops dancing now (the bop from Squatch's walk over to the sung bubble, and the spin)? His drawMops options, or null.
  function mopsDance(m) {
    const now = songNow();
    if (m.step === "spin") return m.phase === "again" ? null : { ...mopsBop(now), sway: 0, walk: m.walk || 0, f: (E().pos("mops").f || 1) * (m.turn == null ? 1 : m.turn) };
    if (m.step === "bop" || m.step === "song" || (m.step === "sing" && m.sungAt == null)) return mopsBop(now);
    return null;
  }
  // Squatch while he dances: the engine's own Squatch (engine.drawSquatch), stepping, lifted and tipped to the beat,
  // drawn in the room's back-to-front list (room-model.js addDepthSource) while the room leaves him out (pose "lie").
  function squatchDance(room, ctx) {
    const m = live(),
      e = E();
    if (!m || !ctx || room !== "closet" || e.get("sqPose") !== "lie" || !["bop", "song", "sing", "spin"].includes(m.step)) return [];
    const p = e.pos("sq"),
      k = e.squatchScale(),
      now = songNow(),
      b = squatchBop(now, k),
      spin = m.step === "spin";
    return [
      {
        y: p.y,
        d: () => {
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(spin ? 0 : b.tilt);
          ctx.translate(-p.x, -p.y);
          const f = (p.f || 1) * (spin && m.turn != null ? m.turn : 1),
            lift = spin ? m.hop || 0 : b.lift;
          e.drawSquatch(ctx, p.x, p.y - lift, k, { f, walk: spin ? m.walk || 0 : b.walk, singing: spin });
          ctx.restore();
          danced = { step: m.step, x: Math.round(p.x), y: Math.round(p.y), f: +f.toFixed(3), lift: +lift.toFixed(2), tilt: +(spin ? 0 : b.tilt).toFixed(3), arms: spin ? "up" : "swing", at: +now.toFixed(2) };
        },
      },
    ];
  }
  let danced = null; // what the last frame drew of Squatch dancing (tests)
  bridge.addDepthSource && bridge.addDepthSource(squatchDance);
  const home = createHomeAlone({ E, M, step, done: evening, sound });
  const loop = createMopLoop({ E, places: MORNING_PLACES, sound });

  // The sounds of the step on now: a stroke a step as he mops along, the beard shake, hooves as he walks out,
  // and each cutaway picture's own sounds. (The quiet room's swishes and drips are the loop's, mop-loop.js.)
  function stepSounds(m, dt) {
    const e = E(),
      c = e.current();
    if (m.step !== cue.step) ((cue.step = m.step), (cue.t = 0), (cue.k = 0), m.step === "shake" && sound.play("shake"));
    cue.t -= dt;
    // A stroke a step as he mops along (none in the last quarter second: he has reached the bucket), a hoof a
    // step as he walks out.
    const mo = e.pos("mops"),
      left = m.step === "mopping" ? Math.max(Math.hypot(mo.x - MORNING_PLACES.mops.x, mo.y - MORNING_PLACES.mops.y) / PACE.mop, PACE.mopAtLeast - m.t) : 1;
    const every = m.step === "mopping" ? MORNING_SOUND.mopEvery : m.step === "leave" ? MORNING_SOUND.hoofEvery : 0;
    every && cue.t <= 0 && left > 0.25 && (sound.play(m.step === "mopping" ? "mop" : "hoof", cue.k++), (cue.t += every));
    if (!c || c.k !== "cutaway") return;
    const key = c.id + ":" + c.panel;
    // A new picture (or the same one again after ↺): its time starts from 0.
    (key !== cue.cut || c.el < cue.el) && ((cue.cut = key), (cue.el = -0.001));
    soundsBetween(c.id, c.panel, cue.el, c.el).forEach((name) => sound.play(name));
    cue.el = c.el;
  }
  // A squirt (a tap on the glowing beard, or the wait running out): the sound, and the first one starts "Hey, stop that!".
  // A player's tap: Squatch's paw reaches in and squeezes first (PAW.lead s), and the water squirts as it squeezes (cause
  // before effect, Brian 2026-11-29); the self-squirt after 3 s has no paw.
  function squirt(m, c, byPlayer) {
    const first = !m.squirt,
      at = c.el + (byPlayer ? PAW.lead : 0);
    m.squirt = { at, start: c.el, byPlayer: !!byPlayer, said: true, taps: ((m.squirt && m.squirt.taps) || 0) + 1, sounded: !byPlayer };
    !byPlayer && sound.play("squirt");
    byPlayer && beardSqueezedByPlayer();
    first && stopThat(at);
  }
  // Brian 31a, the first squirt: the water flies and lands over the picture (nothing to tap meanwhile, and the
  // wringing sounds wait), then Mops says it, once ("Hey, stop that!"), over the picture; then the picture
  // comes back. The wait moves the picture's own time on, so the squirt is drawn flying.
  function stopThat(at) {
    const e = E();
    const wait = {
      ...e.until((dt) => {
        const o = wait.over;
        o.el = (o.el || 0) + (dt || 0);
        // The wringing sounds of this stretch are skipped, not saved up for when the picture comes back.
        cue.el = o.el;
        // (a player's tap: the water's sound comes as the paw squeezes, when the squirt starts)
        const sm = live();
        sm && sm.squirt && !sm.squirt.sounded && o.el >= sm.squirt.at && ((sm.squirt.sounded = true), sound.play("squirt"));
        return o.el - at >= STOP_AFTER;
      }),
      over: true,
    };
    // (Brian 2026-11-29, "A": the line stays up about 2 s and moves on by itself, and the scene goes on with it: the wringing
    // picture does not wait for NEXT after a squirt)
    e.cutIn([wait, { ...autoLine(e.say("mops", line("mops-stop"))), over: true }, e.run(() => dropSteps(e, (it) => it.k === "cutaway" && it.id === "beard" && it.panel === 1))]);
  }

  return {
    /** A new Chapter 1. With { restart: true } (the ↺ hold before the song): the morning again, without the cards. */
    start(opts) {
      tookBucket = false;
      setHomeBucketAway(false);
      setHomeBucketCarry(0);
      const e = E(),
        cards = !(opts && opts.restart);
      e.resetChapter();
      // With the cards, Joe's theme (from the title) carries on over the first card, then the room is quiet
      // (no Joe's theme) until the speaker plays the song. Without the cards (↺) it is quiet at once.
      cards ? bridge.homeMusic.release() : bridge.homeMusic.hold();
      sound.newMorning();
      Object.assign(cue, { step: "", t: 0, k: 0, cut: "", el: 0 });
      e.set("scene", "Q1");
      e.set("ctrl", false);
      e.set("ch1Chip", "");
      e.set("sqPose", "sleep");
      e.set("sqLift", -1);
      e.set("zzz", 0);
      e.set("moPose", "mop");
      e.place("sq", MORNING_PLACES.bed.x, MORNING_PLACES.bed.y);
      e.face("sq", 1);
      e.place("mops", MORNING_PLACES.mopFrom.x, MORNING_PLACES.mopFrom.y);
      e.face("mops", -1);
      e.still("sq");
      e.still("mops");
      e.set("ch1Morning", { step: "asleep", t: 0, notes: false });
      loop.start(M());
      e.queue([
        ...(cards ? [e.card("jupiter", line("card-jupiter")), e.run(() => bridge.homeMusic.hold()), e.card("squatch", line("card-squatch"))] : []),
        // The room, no words: Squatch asleep and snoring, Mops mopping round his loop. A tap rings the
        // speaker's ding-dong (the room waits for it; nothing here moves the story on).
        e.tapWait(),
        e.run(ding),
        e.until(() => !ringing(M())),
        e.say("speaker", line("speaker-party")),
        e.say("speaker", line("speaker-invite")),
        e.run(() => (e.set("moPose", "stand"), faceEachOther())),
        e.say("mops", line("mops-morning")),
        e.say("sq", line("sq-party")),
        // Brian 2026-11-29: the song starts earlier. The speaker's Dog Zylan line comes right after "Party?"; the song
        // starts and Squatch gets up; then Mops mops along to his bucket, the beard is washed, he shakes; then his song line.
        e.say("speaker", line("speaker-song")),
        e.run(songStarts),
        e.until(() => !M() || (M().step !== "standup" && bridge.homeMusic.audible())),
        e.run(mopAlong),
        e.until(() => !M() || M().step !== "mopping"),
        // (no SKIP here: Brian 2026-11-29, it would read as skipping the beard wash)
        ...cutawaySteps("beard"),
        // Back in the room: Mops shakes his beard fluffy, then stands still facing Squatch.
        e.run(() => (e.set("moPose", "shake"), step("shake"))),
        e.until(() => !M() || M().step !== "shake"),
        e.run(() => M() && (M().singAt = e.time())), // (the sing-along's SKIP run starts with Mops's song line: skipSong)
        e.say("mops", line("mops-song")),
        e.run(bopStarts),
        e.until(() => !M() || (M().step === "bop" && M().phase === "bop" && songNow() >= offerAt())),
        e.run(() => (step("song", { notes: true, spot: M() && M().spot, moSpot: M() && M().moSpot }), e.set("ch1Chip", line("chip-sing")), e.set("ctrl", true), e.chipNow())),
      ]);
    },
    /** Every frame, paused or not (animations and the music; never a new step). */
    tick(dt) {
      bridge.frame(dt || 0); // (the SKIP clock, and the lines that move on by themselves: bridge.js)
      const m = live(),
        e = E();
      // Left the morning some other way (another chapter, a debug jump): the recording fades out.
      if (!m) return void (bridge.homeMusic.stop("morning"), sound.snore(false), tookBucket && ((tookBucket = false), setHomeBucketAway(false), setHomeBucketCarry(0))); // (he is back: the bucket is where it was)
      m.t = (m.t || 0) + (dt || 0);
      {
        const cu = e.current();
        cu && cu.k === "cutaway" && cu.id === "beard" && cu.panel === 1 && !m.squirt && cu.el >= BEARD_WAIT && squirt(m, cu, false);
        // (the water's sound comes as the paw squeezes, not at the tap)
        cu && cu.k === "cutaway" && cu.id === "beard" && cu.panel === 1 && m.squirt && !m.squirt.sounded && cu.el >= m.squirt.at && ((m.squirt.sounded = true), sound.play("squirt"));
      }
      sound.snore(snoring(m));
      stepSounds(m, dt || 0);
      const music = bridge.homeMusic;
      const c = e.current();
      music.dip(!!c && c.k === "bub" && c.style === "song");
      music.load();
      loop.settle(m, dt || 0);
      // Squatch is drawn by this file only while he dances (and by home alone while he flops on the bed): anywhere else
      // (a ↺ back to another step) the room draws him again.
      // (only when this file set it: bedtime and home alone use "lie" for their own drawings)
      const dancing = ["bop", "song", "sing", "spin"].includes(m.step);
      if (m.drewSq && !dancing) (e.get("sqPose") === "lie" && e.set("sqPose", "stand"), (m.drewSq = false));
      dancing && (m.drewSq = true);
      switch (m.step) {
        case "asleep":
          e.set("zzz", (e.get("zzz") || 0) + (dt || 0));
          quiet(m) && loop.tick(m, dt || 0);
          break;
        case "waking":
          e.set("sqLift", Math.min(0, -1 + m.t / PACE.wake));
          break;
        case "mopping": {
          // Head down, beard sweeping, legs walking: the wet streak grows behind his beard.
          const done = e.step("mops", MORNING_PLACES.mops.x, MORNING_PLACES.mops.y, PACE.mop, dt || 0);
          e.face("mops", -1);
          m.wet && (m.wet.x0 = Math.min(m.wet.x0, e.pos("mops").x - MORNING_PLACES.beardTip));
          if (done && m.t >= PACE.mopAtLeast) {
            e.still("mops");
            m.wet && (m.wet.dryAt = e.time() + PACE.wetDries);
            m.step = "mopped";
          }
          break;
        }
        case "shake":
          m.t >= PACE.shake && (e.set("moPose", "stand"), (m.step = "awake"));
          break;
        case "standup":
          if (m.phase === "rise") {
            e.set("sqLift", Math.min(1, m.t / PACE.rise));
            if (m.t >= PACE.rise) {
              e.set("sqLift", 0);
              e.set("sqPose", "stand");
              e.place("sq", MORNING_PLACES.bed.x, MORNING_PLACES.bed.y);
              e.face("sq", 1);
              m.phase = "out";
            }
          } else if (e.step("sq", MORNING_PLACES.outOfBed.x, MORNING_PLACES.outOfBed.y, PACE.standUp, dt || 0)) {
            e.still("sq");
            m.step = "up";
          }
          break;
        case "goodbye":
          // Stepping back from Mops before the goodbye: straight down in front of the bucket, then across.
          if (m.backTo) {
            const sq = e.pos("sq"),
              to = m.down ? m.backTo : { x: sq.x, y: m.backTo.y };
            e.step("sq", to.x, to.y, PACE.standUp, dt || 0) && (m.down ? (e.still("sq"), faceEachOther(), (m.backTo = null)) : (m.down = true));
          }
          break;
        case "bop":
          // Squatch walks over to his dancing spot beside Mops, then bops there (this file draws him: pose "lie").
          if (m.phase === "walk") {
            e.set("sqPose", "stand");
            if (e.step("sq", m.spot.x, m.spot.y, SING.walk, dt || 0)) (e.still("sq"), (m.phase = "bop"), faceEachOther());
          } else e.set("sqPose", "lie");
          break;
        case "song":
        case "sing":
          // Mops stays put and keeps facing Squatch wherever the kid walks him. (After a ↺ during his walk out
          // the song step comes back: he is solid again.) Standing still, Squatch bops; walking, the room draws him.
          if (m.step === "song") {
            e.moWalking(false);
            const sq = e.pos("sq"),
              mo = e.pos("mops");
            e.face("mops", sq.x < mo.x ? -1 : 1);
            e.set("sqPose", e.walkPhase() || e.steering() ? "stand" : "lie");
          } else if (m.sungAt == null) e.set("sqPose", "lie");
          break;
        case "spin": {
          // Each turns round on his spot, together, in time with the song, till the chorus is over and they face each
          // other again.
          if (m.phase === "again") break; // his second sung line is up: they stand still for it
          const now = songNow(),
            last = SING_TIMES.sung[SING_TIMES.sung.length - 1],
            turns = (t) => (isFinite(m.period) ? (t - m.ref) / m.period : 0),
            p = spinAt(2 * Math.PI * turns(now), e.squatchScale());
          e.place("sq", m.spot.x, m.spot.y);
          e.place("mops", m.moSpot.x, m.moSpot.y);
          e.set("sqPose", "lie");
          Object.assign(m, { walk: p.walk, turn: p.turn, hop: p.hop });
          const prev = m.last == null ? now : m.last;
          m.last = now;
          if (m.again && m.phase === "spin" && now >= last - SING.lead) {
            // (the spin's turns end on this lyric: they face each other)
            Object.assign(m, { turn: 1, hop: 0 });
            singAgain();
            break;
          }
          const home = isFinite(m.period) ? Math.floor(turns(now)) > Math.floor(turns(prev)) : true;
          if (!e.current() && now >= SING_TIMES.chorusEnd && now - m.from >= spinTurn() && home && !(m.again && m.phase === "spin")) spinEnds();
          break;
        }
        case "butt": {
          // (to the bucket's left, head down, butt it along the floor, again, until it is out of the door)
          const b = m.butt,
            mp = e.pos("mops");
          e.face("mops", 1);
          const to = buttStart();
          let arrived = b.phase !== "to";
          if (b.phase === "to") arrived = e.step("mops", to.x, to.y, PACE.leave, dt || 0);
          else e.place("mops", b.mopsX, to.y);
          tickButt(b, dt || 0, arrived);
          e.moWalking(!!b.walking);
          setHomeBucketCarry(b.dx);
          b.done && buttDone();
          break;
        }
        case "leave":
          e.step("mops", MORNING_PLACES.door.x, MORNING_PLACES.door.y, PACE.leave, dt || 0) && gone();
          break;
        case "home":
          home.tick(dt);
          break;
      }
    },
    /** The spots the song step offers (SING ALONG anywhere, TALK · Mops beside him), or home alone's. */
    /** What its bubbles keep clear of (R10): the TV and the STAY IN HERE poster, while Mops talks in the room. */
    bubbleThings() {
      return live() ? [HOME_THINGS.tv, HOME_THINGS.poster] : [];
    },
    spots() {
      const m = live(),
        e = E();
      if (m && m.step === "home") return home.spots();
      if (!m || m.step !== "song" || !e.get("ctrl")) return null;
      const mo = e.pos("mops"),
        sq = e.pos("sq"),
        near = Math.hypot(sq.x - mo.x, sq.y - mo.y) < MORNING_PLACES.talkReach,
        [verb, cap] = line("button-talk").split(" \u00b7 ");
      // SING ALONG works anywhere (it happens where Squatch stands: no ring, the button pulses) except beside
      // Mops, where the button offers TALK · Mops instead.
      return [
        { id: "sing", verb: line("button-sing"), who: "sq", hot: true, when: !near, f: sing },
        { id: "talk", verb, cap, who: "sq", x: mo.x, y: mo.y, r: MORNING_PLACES.talkReach, at: [mo.x, mo.y - 170], f: talk },
      ];
    },
    /** True while the beat runs (from start() to "That evening…") and Chapter 1 is at home. */
    active() {
      return !!live();
    },
    /** True while the morning is before its song step (the ↺ hold then restarts the morning). */
    beforeSong() {
      const m = live();
      return !!m && ["asleep", "waking", "mopping", "mopped", "awake", "shake", "standup", "up", "bop"].includes(m.step);
    },
    /** True while Squatch is home alone and free to walk about (the calendar may be looked at then). */
    homeAlone() {
      return !!live() && home.free();
    },
    /** Drawn on the room picture under the people: the G box in the open closet (home alone). */
    drawOnRoom(ctx) {
      const m = live();
      if (!m) return;
      home.drawOnRoom(ctx);
      // The shine his beard leaves as he goes round in the quiet room; it dries from its old end.
      loop.drawShine(ctx, m);
      // The wet streak Mops's beard leaves on the floor after "Party?"; it dries away a while after he stops.
      const w = m.wet,
        t = E().time();
      if (w && (w.dryAt < 0 || t < w.dryAt)) {
        const a = w.dryAt < 0 ? 1 : Math.min(1, (w.dryAt - t) / 3);
        drawWet(ctx, [{ x: w.x0, a }, { x: w.x1, a }], w.y);
      }
    },
    /** How Mops's head and beard are drawn while he mops or wrings (the engine's drawMops options), or null. */
    mopsLook() {
      const m = live();
      // (butting the bucket: his head dropped, his drawing otherwise as he stands: bucket-butt.js)
      return (m && m.step === "butt" && m.butt && { headDrop: m.butt.drop || 0 }) || (m && loop.look(m)) || (m && E().get("moPose") === "stand" && mopsDance(m)) || mopsBeardLook();
    },
    /** True while Mops walks out (the goal chip hides). */
    leaving() {
      const m = live();
      return !!m && (m.step === "leave" || m.step === "butt");
    },
    /** Drawn over the room: the wet floor where Mops mops, sound lines and music notes at the speaker, and
     * Squatch while he flops on the bed (home alone). */
    draw(ctx) {
      const m = live(),
        e = E();
      if (!m) return;
      home.draw(ctx);
      const t = e.time();
      if (e.get("moPose") === "mop") {
        // The wet under his beard, wherever the beard is in its sweep.
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(loop.tipX(m), e.pos("mops").y + 8, 34, 5, 0, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(143,220,255,.45)";
        ctx.fill();
        ctx.restore();
      }
      loop.drawWring(ctx, m);
      const cx = (SPEAKER.x0 + SPEAKER.x1) / 2,
        cy = (SPEAKER.y0 + SPEAKER.y1) / 2;
      if (speakerTalking() || ringing(m)) {
        ctx.save();
        ctx.lineWidth = 3.5;
        ctx.lineCap = "round";
        ctx.strokeStyle = "#1e2430";
        for (let k = 0; k < 3; k++) {
          const r = 30 + k * 10 + 3 * Math.sin(t * 8 - k);
          ctx.globalAlpha = 0.9 - k * 0.22;
          ctx.beginPath();
          ctx.arc(cx, cy, r, Math.PI * 0.78, Math.PI * 1.22);
          ctx.stroke();
          // On the right only the smallest arc: the room's right wall is close.
          k === 0 && (ctx.beginPath(), ctx.arc(cx, cy, 24 + 2 * Math.sin(t * 8), -Math.PI * 0.22, Math.PI * 0.22), ctx.stroke());
        }
        ctx.restore();
      }
      if (m.notes) {
        const since = t - (m.notesAt || 0);
        for (let i = Math.max(0, Math.floor((since - PACE.noteLife) / PACE.notesEvery)); i * PACE.notesEvery <= since; i++) {
          const age = since - i * PACE.notesEvery;
          if (age < 0 || age > PACE.noteLife) continue;
          const k = age / PACE.noteLife;
          drawMorningNote(e, ctx, i, SPEAKER.x0 - 6 - age * 46, cy - age * 40 + Math.sin(age * 5 + i) * 8, 28, Math.min(1, age * 4) * (1 - k));
        }
      }
    },
    /** A cutaway picture of the morning, full screen. */
    drawCutaway(ctx, cutStep) {
      const m = M();
      drawCutaway(ctx, E(), cutStep, { now: E().time(), squirt: m && m.squirt });
    },
    /**
     * A tap on the picture (game positions). Brian 31a: on the wringing close-up, a tap on the beard makes it
     * squirt (every tap); the first time, Mops then says "Hey, stop that!". True when the tap was used here.
     */
    pictureTap(x, y) {
      const m = live(),
        c = E().current();
      if (!m || !c || c.k !== "cutaway" || c.id !== "beard" || c.panel !== 1) return false;
      const b = beardTarget();
      if (x < b.x0 || x > b.x1 || y < b.y0 || y > b.y1) return false;
      if (m.squirt && c.el - m.squirt.at < SQUIRT.fly + 0.1) return true; // still flying (or the paw is still squeezing)
      squirt(m, c, true);
      return true;
    },
    /** Where a speaker is when its bubble is over a close-up (31a): Mops's snout in the picture. */
    closeUpSpeaker(who) {
      return who === "mops" ? closeUpSpeaker().at : null;
    },
    /** The box a bubble over a close-up sits beside: right of Mops's head, over the wall. */
    closeUpBeside(who) {
      return who === "mops" ? closeUpSpeaker().beside : null;
    },
    /** The anchor the speaker's bubble points at (the bubble sits to the left of it). */
    speaker() {
      return SPEAKER;
    },
    /** Who speaks for the speaker's bubbles: the name tag. */
    speakerName() {
      return line("tag-speaker");
    },
    /** For tests: where the beat is and what it draws. */
    debug() {
      const m = M();
      const w = m && m.wet;
      return {
        step: m ? m.step : "",
        fx: !m ? "" : speakerTalking() || ringing(m) ? "lines" : m.notes ? "notes" : "",
        lift: E() ? E().get("sqLift") : 0,
        flop: m ? home.flop() : null,
        wet: w ? { x0: w.x0, x1: w.x1, y: w.y } : null,
        ...(m && E() ? loop.debug(m) : { loop: null, shine: null }),
        squirt: m && m.squirt ? { ...m.squirt } : null,
        beard: beardTarget(),
        // the sing-along (2026-11-29): the song clock, the lyric a tap waits for, when the sung line came up, the spin
        song: E() ? +songNow().toFixed(3) : -1,
        lyric: m && m.lyric != null ? m.lyric : null,
        sungAt: m && m.sungAt != null ? +m.sungAt.toFixed(3) : null,
        phase: m ? m.phase || "" : "",
        again: !!(m && m.again),
        dance: m && E() && E().get("sqPose") === "lie" ? danced : null,
        mopsDance: m && E() && E().get("moPose") === "stand" ? mopsDance(m) : null,
      };
    },
  };
}
