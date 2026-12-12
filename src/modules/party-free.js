/**
 * P6, the party in disguise (party plan P6; restart: just inside his door, the same outfit, the song that was
 * playing, the stars from snacks kept). Free play with no goal chips and no outlines after he walks in ("Optional
 * things: They discover them", 2026-11-22). The guests mill between the dance floor, the bar and the photo spot,
 * stopping to dance. Nothing starts by itself (Brian 2026-12-05): Squatch sways on the floor, walks up to someone and
 * presses TALK, and that person's game starts (party-game-starts.js: six games, a loss counts, back on the floor
 * after each). The band plays three songs and the room's light changes with each. Closing time (P8b) comes when all
 * the games are done, or when the floor clock runs out: COOL_HAT_SECONDS in all (a tuning pin: name and value
 * unchanged), counting only floor time, so it stands still during a game (Brian 2026-12-06, clicked).
 * In a whole disguise no cone is drawn (Brian 2026-11-30) and a guest whose sight holds him shows "?" only; nobody ever looks twice: nothing tips, and a piece
 * comes off only in the two big moments, the snack pyramid crashing and the octopus's second hug (Brian 2026-11-24,
 * "Lose it all"). Once a piece is gone and fur shows, guests act as in P2: "?" then "!", and the one capture rule
 * (party-alarm.js) starts P7. The octopus is in party-octopus.js, the snack bar in party-snacks.js (TALK · bartender
 * opens it), the dance in party-dance.js (TALK · dancer and TALK · Isfred open it).
 */
import { drawDanceWords } from "./dance-words.js";
import { drawDanceBandLine } from "./dance-band-line.js";
import { drawDanceStars } from "./party-dance-stars.js";
import { partyLine } from "./party-lines.js";
import { MILL, DANCE_SPOT, SNACK_SPOT, PYRAMID, HALL, stepTo, stepClear, CLEAR_OF_SQUATCH } from "./party-hall.js";
import { coneSees, lookAt, towardStage, SEEN_TOO_LONG_SECONDS } from "./party-watch.js";
import { startAlarm, ALARM } from "./party-alarm.js";
import { tickVent, TUFT_PUFF } from "./party-vent.js";
import { furShows, anyWorn, wornNow, partyWornLayers, tickPieces, knockNext, knockOff, nextSpot, pickUpPiece } from "./party-outfit.js";
import { BAND_FADE, bandTrackNow } from "./party-band-order.js";
import { tickPhoto, startPhoto, goBack, photoActive, photoOpen, drawGroupPolaroid, PHOTO, PHOTO_ROW, POLAROID_LABEL } from "./party-photo.js";
import { talkSpots, allDone, tripOn, finishGame, startBalloon, beginBalloon, endBalloon } from "./party-game-starts.js";
import { tickOctopus, chasing, inParkour, OCT, lunge } from "./party-octopus.js";
import { startPartyParkour, parkourLive, leaveParkour, PARKOUR_BACK } from "./party-parkour.js";
import { inHallwayZone, startBounce, tickBounce } from "./party-hallway.js";
import { openSnacks, tickTopple, snackRecord, SNACK_LOOK_SECONDS } from "./party-snacks.js";
import { snackFrame, snackTouch, snackShut } from "./party-snacks-play.js";
import { newDance, danceClose, danceTried, DANCE } from "./party-dance.js";
import { drawDanceCloseUp, drawCloseButton } from "./party-dance-art.js";
import { drawDanceEnd } from "./party-dance-end.js";
import { danceFrame, danceTouch } from "./party-dance-play.js";
import { openFullScreen, closeFullScreen } from "./fullscreen.js";

// R73 (Brian approved a 3 to 4 minute party; this slice uses 3 minutes). A tuning pin: name and value unchanged.
export const COOL_HAT_SECONDS = 180;
// The three songs share the party's length.
export const SONG_SECONDS = COOL_HAT_SECONDS / 3;
// PLACEHOLDER for Brian: coming back to the party after hiding at home, at least this much of it is left.
export const BACK_MIN_SECONDS = 60;
// PLACEHOLDERS for Brian:
//   mill, stops  how slowly guests mill and how long they stop to dance
//   shake        how long he shakes when a piece is knocked off
//   clearOf      guests walking go round Squatch this far from him (nobody walks through anybody); giveWay  how long a
//                group waits when he stands on the spot it is heading for, before it heads for another
export const FREE = Object.freeze({ mill: 38, stops: [5, 7, 6, 8], shake: 0.4, clearOf: CLEAR_OF_SQUATCH, giveWay: 1.5 });
// Who mills together: the dancing pair, the robot (his partner the octopus heads for the snacks), the glancer. The
// camera tourist stays with his camera.
const UNITS = Object.freeze([["teal", "stilt"], ["robot"], ["backpack"]]);
// The snack pyramid on the counter, as the thing the GRAB · snacks label names (game positions).
export const PYRAMID_BOX = Object.freeze({ x0: PYRAMID.x - 34, x1: PYRAMID.x + 34, y0: PYRAMID.y - 44, y1: PYRAMID.y + 6 });
const step = stepTo;
const inSpot = (s) => ((s.x - DANCE_SPOT.x) / DANCE_SPOT.rx) ** 2 + ((s.y - DANCE_SPOT.y) / DANCE_SPOT.ry) ** 2 <= 1;
/** Which "where-*" line names where he is (the LOCKUP card). */
export function whereOf(s) {
  if (inSpot(s)) return "where-dance";
  if (s.x > 740 && s.y > 340) return "where-bar";
  return "where-hall";
}

/**
 * `h` is the party's own helpers: { E, sq, say, chip, control, cones (p), nearestGuest (p, s), personAt (p, id),
 * witness (who can raise the alarm, and the LOCKUP line naming them), raise (p), sound, guests (the approved art),
 * toClosing () (P8b) }.
 */
export function createFreePlay(h) {
  const E = () => h.E();
  let danceView = null;

  /** P6 begins (walking in after the dress-up, or a restart just inside his door). */
  function start(p, keep) {
    Object.assign(p, {
      ft: 0,
      song: keep.song || 0,
      songT: 0,
      done: { ...(keep.done || {}) },
      snacks: keep.snacks || { bag: 0, taken: [], toppled: false, chain: -1 },
      looks: {},
      lostPieces: [],
      flying: [],
      fallen: [],
      clap: 0,
      stare: null,
      flash: 0,
      shake: 0,
      flyer: "bed",
      // the photo, once taken (done, with whether he is in it), is kept by a restart: Mops finds the Polaroid (party-cleanup.js)
      shot: keep.shot && keep.shot.phase === "done" ? { phase: "done", t: 0, n: 0, in: false, got: !!keep.shot.got } : null,
      // the dance's speed he reached, and what it has paid (a restart keeps both: no farming by restarting)
      danceLevel: keep.danceLevel || 0,
      dancePay: keep.dancePay || {},
    });
    for (const g of Object.values(p.people)) Object.assign(g, { task: "", wait: 0, face: null, dance: 1 });
    UNITS.forEach((u, i) => (p.people[u[0]].spot = -1 - i));
    // (which of the band's tracks plays is party.js's every frame: party-band-order.js)
  }

  /**
   * Back to the party after hiding at home (Brian 2026-11-24): P6 goes on from where it was, with what he found, the
   * song and the clock, his disguise as it was (a piece that fell still lies where it fell: Brian 2026-11-28, the hat that "magically reappeared"), and at least BACK_MIN_SECONDS left on the clock.
   */
  function resume(p) {
    // (leftDoor: he walks back in through his own door, which takes him home again only once he has walked away
    // from it: party-home-early.js)
    Object.assign(p, { leftDoor: false, scene: "P6", phase: "free", alarm: null, band: true, lights: true, lost: false, calmed: false, choice: "", mopsIn: false, seenBy: "", seenT: 0, stare: null, bounce: null, pose: "stand" });
    for (const g of Object.values(p.people)) Object.assign(g, { task: "", wait: 0 });
    p.oct && Object.assign(p.oct, { mode: "back", arms: 0 });
    // an alarm in the middle of the group photo: it is over, and the band walks back to the stage first
    photoActive(p) && ((p.band = false), goBack(p));
    const left = (2 - p.song) * SONG_SECONDS + (SONG_SECONDS - p.songT);
    left < BACK_MIN_SECONDS && ((p.song = 2), (p.songT = SONG_SECONDS - BACK_MIN_SECONDS));
    // the band's track at once (party.js keeps it right every frame after)
    h.sound.song(p.band ? bandTrackNow(p) : -1);
    E().forgetSaved();
    h.chip("");
    h.control(true);
  }

  // ---------- the guests mill ----------
  function mill(p, dt) {
    const used = new Set(UNITS.map((u) => p.people[u[0]].spot));
    UNITS.forEach((u, i) => {
      const lead = p.people[u[0]];
      if (u.some((id) => p.people[id].task)) return;
      if (lead.spot < 0 || (lead.wait <= 0 && lead.arrived)) {
        // the next place: one no other group is at, chosen in a fixed order
        let k = lead.spot < 0 ? (i * 2 + 1) % MILL.length : lead.spot;
        for (let n = 0; n < MILL.length; n++) {
          k = (k + 1 + i) % MILL.length;
          if (!used.has(k)) break;
        }
        used.delete(lead.spot);
        used.add(k);
        lead.spot = k;
        lead.arrived = false;
        lead.stops = (lead.stops || 0) + 1;
      }
      const m = MILL[lead.spot];
      let all = true,
        left = 0;
      u.forEach((id, j) => {
        const g = p.people[id],
          x = u.length === 2 ? m.x + (j ? 36 : -36) : m.x,
          y = m.y + (j ? 4 : 0),
          moving = Math.hypot(x - g.x, y - g.y) > 1;
        moving && (g.face = Math.atan2(y - g.y, x - g.x));
        all = stepClear(g, x, y, FREE.mill, dt, h.sq(), FREE.clearOf) && all;
        left += Math.hypot(x - g.x, y - g.y);
        g.dance = moving ? 0 : 1;
      });
      // he stands on (or right by) their spot: when they stop getting closer for a moment, they give up on it and head
      // for another
      if (all || left < (lead.best ?? Infinity) - 1) ((lead.best = all ? Infinity : left), (lead.blockT = 0));
      else lead.blockT = (lead.blockT || 0) + dt;
      if (lead.blockT > FREE.giveWay) return void ((lead.blockT = 0), (lead.best = Infinity), (lead.arrived = true), (lead.wait = 0));
      if (all && !lead.arrived) ((lead.arrived = true), (lead.wait = FREE.stops[(lead.stops + i) % FREE.stops.length]));
      if (all) {
        lead.wait -= dt;
        // stopped: partners face each other, a guest alone faces the band
        u.forEach((id, j) => {
          const g = p.people[id],
            to = u.length === 2 ? p.people[u[1 - j]] : null;
          g.face = to ? lookAt(g.x, g.y, { x: to.x, y: to.y - 28 }) : towardStage(g.x, g.y);
        });
      }
    });
    const cam = p.people.camera;
    cam && !cam.task && (cam.face = towardStage(cam.x, cam.y));
  }

  // ---------- sight ----------
  // In a whole disguise nobody knows him: a cone that holds him shows "?" over that guest and nothing more, however
  // long he stays (Brian 2026-11-24: "No yellow in disguise"; "Lose it all"). Once fur shows it is P2's rule again:
  // "?" and, if he stays in that cone too long, "FUR!".
  function sight(p, dt, s, can) {
    const all = can ? h.cones(p).filter((c) => coneSees(c, s)) : [];
    // Whoever was already looking at him keeps looking (the "?" stays over the same head); with several cones on
    // him, the time he has been seen does not start over when another guest's cone catches him too.
    const seen = all.find((c) => c.id === p.seenBy && h.witness[c.id]) || all.find((c) => h.witness[c.id]) || all[0] || null;
    if (!seen) return ((p.seenBy = ""), (p.seenT = 0));
    p.seenT = furShows(p) && p.seenBy ? p.seenT + dt : 0;
    p.seenBy = seen.id;
    p.seenT >= SEEN_TOO_LONG_SECONDS && alarm(p, seen.id, s, whereOf(s));
  }
  /** The one capture rule starts (P7): whoever saw him shouts FUR! and runs to the wall alarm. */
  function alarm(p, seerId, s, where, phase) {
    const id = h.witness[seerId] ? seerId : h.nearestGuest(p, s).id,
      w = h.personAt(p, id);
    endToys(p);
    // the alarm is the look's consequence, so no "?" stays up over that guest
    ((p.seenBy = ""), (p.seenT = 0));
    // the guests back away from where they stand now, and drift back there after
    for (const g of Object.values(p.people)) {
      const dx = g.x - 480,
        dy = g.y - 450,
        d = Math.hypot(dx, dy) || 1;
      Object.assign(g, { hx: g.x, hy: g.y, ax: (dx / d) * ALARM.backAway, ay: (dy / d) * ALARM.backAway * 0.6, task: "alarm", dance: 0 });
    }
    startAlarm(p, { id, x: w.x, y: w.y }, where, h.witness[id]);
    phase && (p.alarm.phase = phase);
    toP7(p);
  }
  function toP7(p) {
    p.scene = "P7";
    p.band = false;
    h.sound.song(-1);
    E().forgetSaved();
    h.raise(p);
  }
  function endToys(p) {
    p.dance && closeDance(p, true);
    snackShut(p, h);
    // Hit Balloon (its own page, once it is in the build) ends with the alarm too, and so does Spacesuit Parkour
    endBalloon(p);
    inParkour(p.oct) && leaveParkour();
    p.trip = false;
    // the group photo ends where it is (the Polaroid closes; everyone walks back once the party goes on)
    if (photoActive(p)) (p.shot.phase === "polaroid" && closeFullScreen(), goBack(p));
    // the octopus drops his arms and lets go
    (chasing(p.oct) || inParkour(p.oct)) && (p.oct.mode === "hug" && h.control(true), Object.assign(p.oct, { mode: "back", arms: 0 }));
  }

  // ---------- the dance ----------
  // `kind`: "friend" (TALK · dancer: the teal guest's challenge) or "official" (TALK · Isfred: his show for the room);
  // the same dance screen and rules, each counts on its own (party-game-starts.js).
  function openDance(p, kind = "friend") {
    const e = E();
    h.control(false);
    // at the speed he reached last time (Brian 2026-11-25: leaving and coming back keeps his speed)
    p.dance = newDance(p.danceLevel || 0);
    p.dance.song = p.song;
    p.dance.kind = kind;
    h.sound.one("cheer");
    danceView = openFullScreen({
      label: "dance",
      restart: () => e.restartPart(),
      draw(ctx, w, hgt, t) {
        const q = h.P();
        if (!q || !q.dance) return;
        drawDanceCloseUp(ctx, w, hgt, h.guests, partyWornLayers(q), t, q.dance, q.song);
        // the band's Stormtop line as the dance starts (Brian 2026-11-30; dance-band-line.js)
        drawDanceBandLine(ctx, w, hgt, q.dance);
        drawDanceWords(ctx, w, hgt, q.dance);
        drawDanceStars(ctx, w, hgt, q.dance);
        q.dance.over && drawDanceEnd(ctx, w, hgt, "", q.dance.level);
        drawCloseButton(ctx, danceClose(w));
      },
      pointer(kind, x, y) {
        const q = h.P();
        if (kind !== "down" || !q || !q.dance) return;
        // the way out: the close button in the corner (the dance counts once he has hit his first three spots)
        const cb = danceClose(danceView ? danceView.size().w : 375);
        if (Math.hypot(x - cb.x, y - cb.y) < cb.r) return void closeDance(q);
        // a tap on the glowing spot, on him, or nowhere; once the routine is over, "Dance again" or "Back to the
        // party" (party-dance-play.js)
        danceTouch(q, x, y, danceView ? danceView.size() : { w: 375, h: 812 }, h) === "back" && closeDance(q);
      },
    });
  }
  // `forAlarm`: the alarm closes it (control stays off for the capture rule). Otherwise the guests clap and he has
  // control again. The dance counts once he has hit his first three spots, or once the routine is over (a miss still
  // finishes it: it cannot be lost).
  function closeDance(p, forAlarm) {
    const tried = danceTried(p.dance) || !!p.dance.over,
      kind = p.dance.kind === "official" ? "official" : "dance";
    closeFullScreen();
    danceView = null;
    p.dance = null;
    if (forAlarm) return;
    tried && (finishGame(p, kind), (p.clap = DANCE.clap), h.sound.one("clap"));
    h.control(true);
  }

  // ---------- the group photo ----------
  // TALK · camera tourist is pressed (party-photo.js): the band stops and the Croc Boys pose, the crowd claps; the call, the
  // camera, the rows and the count follow one at a time. The party's clock stands still from this press (tripOn).
  function beginPhoto(p) {
    p.band = false;
    // the song ends on a fade, not a record scratch (Brian 2026-11-26)
    h.sound.song(-1, BAND_FADE);
    startPhoto(p);
    p.clap = PHOTO.pose;
    h.sound.one("clap");
  }
  // JOIN · photo: he walks into the gap left for him in the front row and stands there, facing the camera.
  function join(p) {
    const e = E();
    h.control(false);
    e.walkOff();
    e.queue([
      e.until((dt) => !h.P() || !photoOpen(h.P()) || e.step("sq", PHOTO_ROW.squatch.x, PHOTO_ROW.squatch.y, PHOTO.join, dt)),
      e.run(() => {
        const q = h.P();
        if (!q || q.scene !== "P6") return;
        // too late (the click came while he walked): he just has control again
        if (!photoOpen(q)) return void h.control(true);
        e.still("sq");
        e.face("sq", 1);
        q.shot.in = true;
        h.chip("");
      }),
    ]);
  }
  // The Polaroid of the group fills the screen; a tap closes it, and everyone walks back.
  function openPolaroid(p) {
    const e = E();
    let shown = 0;
    const art = {
      adult: e.hallSizes().adult,
      sqScale: e.hallSizes().squatch,
      squatch: (ctx, x, y, scale) => e.drawSquatch(ctx, x, y, scale, { f: 1 }),
      guest: (ctx, id, x, y, tall) => h.guests.drawId(ctx, id, x, y, tall, 0),
    };
    openFullScreen({
      label: POLAROID_LABEL,
      restart: () => e.restartPart(),
      draw(ctx, w, hgt, t) {
        const q = h.P();
        if (!q || !q.shot) return;
        shown = t;
        drawGroupPolaroid(ctx, w, hgt, art, partyWornLayers(q), t / 0.5);
      },
      pointer(kind) {
        const q = h.P();
        if (kind !== "down" || shown < PHOTO.closeAfter || !q || !q.shot || q.shot.phase !== "polaroid") return;
        closeFullScreen();
        goBack(q);
        h.control(true);
      },
    });
  }

  // ---------- every frame ----------
  function tick(p, dt, s, free, paused) {
    const e = E(),
      scale = e.hallSizes().squatch;
    tickPieces(p, dt);
    p.flash = Math.max(0, p.flash - dt);
    if (p.scene === "P7") return;
    if (paused) return;
    p.ft += dt;
    // The floor clock (Brian 2026-12-06, clicked): the party's 3 minutes count only the time on the floor, so it stands
    // still while a game is on (party-game-starts.js tripOn). The songs share it.
    tripOn(p) || (p.songT += dt);
    // Spacesuit Parkour is up over the game (party-parkour.js): the party waits under it. (A run that is not up any
    // more, as after a reload, leaves him on the floor and the octopus walking back to his snacks.)
    if (inParkour(p.oct)) {
      if (parkourLive()) return;
      Object.assign(p.oct, { mode: "back", arms: 0 });
      h.control(true);
    }
    p.dance && danceFrame(p, dt, h);
    // the routine is over (a miss still finishes it): the friend's or Isfred's dance counts, he can dance again or go back
    p.dance && p.dance.over && finishGame(p, p.dance.kind === "official" ? "official" : "dance");
    // The night ends when every game is done, or when the third song's floor time is up. It waits for a push back at
    // the hallway doorway and its line to finish, for a hug to let go, for the pyramid's crash and the stare to be
    // over, and for any game still on (one moment at a time); then the ending the game already has plays.
    const idle = !tripOn(p) && !p.bounce && !crashing(p);
    if (idle && (allDone(p) || (p.song >= 2 && p.songT >= SONG_SECONDS))) return void h.toClosing();
    // the next song (the lights change); the floor time is the same 3 minutes
    if (p.songT >= SONG_SECONDS && p.song < 2) ((p.song += 1), (p.songT = 0));
    p.clap = Math.max(0, p.clap - dt);
    p.shake = Math.max(0, p.shake - dt);
    p.stare && (p.stare.t -= dt) <= 0 && (p.stare = null);
    mill(p, dt);
    const stand = free && p.pose === "stand" && !p.dance && !p.snack;
    // the group photo (party-photo.js), once TALK · camera tourist has started it
    const ph = tickPhoto(p, dt, s);
    // the call comes from the stage; everyone in place: the count, the gap glows, and only now JOIN · photo
    ph === "call" && e.ambient("band", partyLine("band-group-photo"));
    ph === "cheese" && (h.chip("chip-join-photo"), h.sound.one("beep"), (p.talker = "camera"), e.ambient("tourist", partyLine("guest-cheese")));
    (ph === "click" || ph === "photo") && E().get("ch1Chip") === partyLine("chip-join-photo") && h.chip("");
    ph === "beep" && h.sound.one("beep");
    if (ph === "click" || ph === "photo") ((p.flash = PHOTO.flash), h.sound.one("flash"));
    ph === "photo" && (h.sound.one("cheer"), h.sound.one("zzzt"));
    ph === "click" && p.shot.in && h.control(true);
    ph === "close-up" && openPolaroid(p);
    // everyone is back and the band is on the stage: the song goes on, and the photo is done (a miss counts)
    ph === "done" && (finishGame(p, "photo"), (p.band = true), h.sound.song(bandTrackNow(p)));
    // the octopus (nothing starts him: Squatch walks up and presses TALK · octopus, which sets `talk`; he stands in the photo's row with the others until it is over)
    // (he does not start, or move in, while the pyramid is crashing or everyone is staring: one moment at a time)
    const oc = photoActive(p) && p.shot.phase !== "back" ? "" : tickOctopus(p, dt, s, { canChase: stand && !crashing(p), hidden: p.pose !== "stand" });
    if (oc === "notice") {
      h.sound.one("hiccup");
      // The first time (Brian 2026-11-25, showing-5 note 7): his line, then he lunges and gives Squatch a first,
      // harmless hug; only after it does Squatch think what those arms will do, and what to do about it; then the
      // real chase. Later chases start straight away.
      if (!p.oct.said) {
        p.oct.said = true;
        h.control(false);
        p.talker = "octopus-guest";
        e.queue([h.say("tourist", "octopus-hic"), e.run(() => h.P() && lunge(h.P()))]);
      } else goParkour(p);
    }
    // A hug holds him for a squeeze (a squish, a shake, hearts; the first one tips his hat). The first is just a
    // hug: he is let go and the chase goes on. The second one (and any after it) knocks a piece off as he is let go.
    if (oc === "hug") (h.control(false), h.sound.one("squish"), (p.shake = OCT.squeeze));
    if (oc === "letgo" && p.oct.mode === "ready") {
      // After the first hug: Squatch's thought, then Spacesuit Parkour (Brian, Dec 7 2026: it replaces the top-down
      // chase). Its opening has his "I gotta juke this fool", so the party does not say it first.
      e.queue([
        h.say("sq", "sq-arms", "whisper"),
        e.run(() => {
          const q = h.P();
          // (an alarm may have moved the night on meanwhile)
          if (!q || q.scene !== "P6" || !q.oct || q.oct.mode !== "ready") return;
          goParkour(q);
        }),
      ]);
    } else if (oc === "letgo" || oc === "off") {
      h.control(true);
      // (a second hug that knocks a piece off ends his game: a loss counts as done, Brian 2026-12-05)
      oc === "off" && (knock(p, s, scale), h.chip(""), finishGame(p, "octopus"));
    }
    // his 20 seconds are up: a bored sigh, his arms drop, and he walks back to the snacks
    oc === "bored" && (h.sound.one("huff"), h.chip(""));
    // he tires in his last seconds (a huff); when he gives up (bored, or Squatch hid) "Escaped!" pops over Squatch with
    // stars, and only now does the octopus count as found (Brian 2026-11-28: "Octopus, yes. Goal line, yes.")
    oc === "tired" && h.sound.one("huff");
    (oc === "bored" || oc === "hid") && (finishGame(p, "octopus"), (p.oct.escAt = E().time()), h.sound.one("tada"));
    // (he gave up because Squatch hid: the chase is over)
    p.oct && !chasing(p.oct) && p.oct.chipOn && E().get("ch1Chip") === partyLine("chip-octopus-escape") && h.chip("");
    p.oct && (p.oct.chipOn = chasing(p.oct));
    // the hallway doorway: he cannot go that way yet
    // (the rest of this frame is skipped, so no alarm starts in the same frame as the push back)
    if (stand && inHallwayZone(s) && !p.bounce) return void bounceBack(p, s);
    // The vent (party-vent.js): in costume, staying too close it sucks his next piece in (Brian 2026-11-25, R108);
    // with nothing left on at all, the no-disguise fur rule, as in P2. The plants do nothing to a disguise.
    {
      // (the vent works from his first minute too: standing at it is his own choice; Brian 2026-11-28, "the vent
      // doesn't suck at the clothes either". The first-minute grace was a review's, not his, and stays for the rest)
      const v = tickVent(p, dt, s, stand, anyWorn(p), HALL.vent, scale);
      v === "warn" && (h.sound.one("suction"), h.sound.one("fwip"), anyWorn(p) || h.sound.one(TUFT_PUFF));
      if (v === "piece") {
        const spot = nextSpot(p);
        spot && (knockOff(p, spot, s, scale, "vent", { x: HALL.vent.x, y: HALL.vent.y }), (p.shake = FREE.shake), h.sound.one(TUFT_PUFF), h.sound.one("pieceOff"));
      }
      if (v === "fur") return void (h.sound.one(TUFT_PUFF), alarm(p, h.nearestGuest(p, s).id, s, "where-vent"));
    }
    // the snack bar: the close-up (party-snacks-play.js), and the pyramid's chain
    snackFrame(p, dt, h, alarm);
    const tp = tickTopple(p, dt);
    tp === "crash" && h.sound.one("crash");
    if (tp === "cup") {
      h.sound.one("crash");
      // the pyramid's flying cup knocks a piece off (a big moment, like the octopus's second hug and the vent), and
      // everyone stares
      knock(p, s, scale);
      p.stare = { t: SNACK_LOOK_SECONDS, at: { x: s.x, y: s.y } };
      h.sound.one("gasp");
    }
    sight(p, dt, s, stand);
  }
  // True from the pyramid starting to fall until everyone has stopped staring (party-snacks.js keeps the chain's
  // progress in p.snacks.chain, 0 to 1, and this file the stare).
  const crashing = (p) => !!p.stare || (!!p.snacks && p.snacks.chain >= 0 && p.snacks.chain < 1);
  // A big moment knocks his next piece off: it flies off him on screen, with its sound and a short shake.
  function knock(p, s, scale) {
    if (!knockNext(p, s, scale)) return;
    p.shake = FREE.shake;
    h.sound.one("pieceOff");
  }
  // He walks into the hallway doorway: pushed back a short way, quickly, with a small bump (a sound, a hop, a mark
  // where he hit), and then he thinks his line. Every time he tries (Brian 2026-11-24).
  function bounceBack(p, s) {
    const e = E();
    h.control(false);
    p.bounced = (p.bounced || 0) + 1;
    startBounce(p, s);
    h.sound.one("bump");
    e.queue([
      e.until((dt) => {
        const q = h.P();
        if (!q || !q.bounce) return true;
        const at = tickBounce(q, dt);
        e.place("sq", at.x, at.y);
        return at.done;
      }),
      e.run(() => h.sound.one("uhoh")),
      h.say("sq", "sq-hallway", "whisper"),
      // the push back is over only once his line is read: until then nothing else in the party starts
      e.run(() => {
        const q = h.P();
        q && ((q.bounce = null), q.scene === "P6" && h.control(true));
      }),
    ]);
  }

  // ---------- the kid's actions ----------

  function spots(p) {
    const out = [];
    if (p.scene !== "P6" || p.pose !== "stand" || p.dance || p.snack) return out;
    // While the octopus is after him: no TALK, no snacks, no dance (Brian 2026-11-25): just get away.
    if (chasing(p.oct)) return out;
    // The group photo: the one thing offered is his place in the row (no TALK), from anywhere in the hall, once the count starts.
    if (photoActive(p)) {
      if (photoOpen(p)) {
        const [verb, cap] = partyLine("button-join").split(" · "),
          at = PHOTO_ROW.squatch,
          tall = 50 * E().hallSizes().squatch;
        out.push({ id: "photo", verb, cap, who: "sq", x: at.x, y: at.y, r: 900, thing: { x0: at.x - 24, x1: at.x + 24, y0: at.y - tall, y1: at.y }, f: () => join(h.P()) });
      }
      return out;
    }
    // TALK · someone: the only way a game starts (Brian 2026-12-05). A button shows only while he stands close to that
    // person (party-game-starts.js); no glow shows who is left (Brian 2026-12-06).
    out.push(
      ...talkSpots(p, {
        tall: E().hallSizes().adult,
        busy: crashing(p),
        furShows: furShows(p),
        snacksLeft: snackRecord(p.snacks).left,
        go: { dance: () => openDance(h.P(), "friend"), official: () => openDance(h.P(), "official"), octopus: () => (h.P().oct.talk = true), snacks: () => grab(h.P()), balloon: () => talkBalloon(h.P()), photo: () => talkPhoto(h.P()) },
      }),
    );
    // A piece that fell lies where it fell, glowing (party-view.js): PICK UP puts it back on (Brian 2026-11-28: "we couldn't pick it back up")
    (p.fallen || []).forEach((fl, i) => {
      if (fl.to !== "floor") return;
      const [verb, cap] = partyLine(fl.id === "tophat" ? "button-pick-hat" : "button-pick-piece").split(" · ");
      out.push({ id: "piece" + i, verb, cap, who: "sq", x: fl.x, y: fl.y, r: 46, thing: { x0: fl.x - 16, x1: fl.x + 16, y0: fl.y - 16, y1: fl.y + 16 }, f: () => pickUp(h.P(), fl) });
    });
    return out;
  }
  // PICK UP · piece: he steps to it, and it flies off the floor back onto him (the cause of it being worn again).
  function pickUp(p, fl) {
    const e = E();
    h.control(false);
    e.walkOff();
    e.queue([
      e.until((dt) => e.step("sq", fl.x, fl.y, 240, dt)),
      e.run(() => {
        const q = h.P();
        q && (q.fallen || []).includes(fl) && pickUpPiece(q, fl, h.sq(), e.hallSizes().squatch) && e.sfx("pickup");
        h.control(true);
      }),
    ]);
  }
  // Spacesuit Parkour (party-parkour.js), in what he has on now. A win puts him back at the snack bar (the goodbye
  // played in the run); GIVE UP leaves him where he was. Either way he is back on the floor with control.
  function goParkour(p) {
    h.control(false);
    h.chip("");
    startPartyParkour(p, partyWornLayers(p), (result) => {
      const q = h.P();
      if (!q || q !== p) return;
      if (result && result.won) {
        E().place("sq", PARKOUR_BACK.sq.x, PARKOUR_BACK.sq.y);
        E().face("sq", -1);
      }
      h.control(true);
    });
  }
  // TALK · robot: the robot's approved invite line, then Hit Balloon (party-game-starts.js: its hook). The party's clock waits
  // while it plays; a win or a loss counts, and he is back on the floor.
  function talkBalloon(p) {
    const e = E();
    if (!beginBalloon(p)) return;
    h.control(false);
    p.talker = "robot";
    e.queue([
      h.say("tourist", "robot-invite"),
      e.run(() => {
        const q = h.P();
        if (!q || q.scene !== "P6") return;
        startBalloon(q, () => h.P() && h.control(true)) || (q.balloon ? endBalloon(q) : 0, h.control(true));
      }),
    ]);
  }
  // TALK · camera tourist: the photo plays (party-photo.js): the Croc Boys pose, the call, the camera, the rows, the count.
  function talkPhoto(p) {
    if (!p || p.scene !== "P6" || p.shot || (p.done && p.done.photo)) return;
    // the octopus waits at the snacks until the photo is over (he walks back there if he was on the way)
    p.oct && Object.assign(p.oct, { mode: "back", arms: 0 });
    beginPhoto(p);
  }
  // TALK · bartender: he steps up to the bar and the snack close-up opens.
  function grab(p) {
    const e = E();
    h.control(false);
    p.trip = true;
    e.walkOff();
    e.queue([
      e.until((dt) => e.step("sq", SNACK_SPOT.x, SNACK_SPOT.y, 240, dt)),
      e.run(() => {
        const q = h.P();
        if (!q || q.scene !== "P6" || !q.trip) return;
        q.trip = false;
        openSnacks(q);
        e.sfx("open");
      }),
    ]);
  }
  /** A finger in the snack close-up. True when the close-up took it. */
  function pointer(p, kind, x, y) {
    if (!p.snack) return false;
    return snackTouch(p, kind, x, y, h);
  }
  return { start, resume, tick, spots, pointer, alarm, closeDance, inSpot };
}
