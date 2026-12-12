/* ===================================================================================================
   SEARCHLIGHT SNEAK (Space Snack Quest, Chapter 4, the Mars port). Piece 7 of the chapter pieces.
   Squatch crosses the Mars dock in three stretches to reach the gate. Searchlights sweep the dock; a trash can
   hides him completely. In stretch 3 a gate bot watches the gate and a song from a can can lure it away.
   Every number Brian might want to change is here. Times are seconds, distances are "dock units":
   the dock is 420 units wide and 720 tall (on an upright phone one unit is a little under one screen pixel).
   Angles are radians: 0 = looks right, 1.57 = down (toward where Squatch starts), 3.14 = left, -1.57 = up.
   =================================================================================================== */
const TUNING = {
  disguiseOn: false,      // the pilot rips the disguise off at the end of Leg 1 (PROPOSED STORY, audit/AUDIT.md): plain Squatch here. true = the goat disguise (no cones then, R1)
  // ---- Squatch ----
  walkSpeed: 78,          // how fast he walks (sneaking)
  squatchSize: 58,        // how tall he is drawn (feet to the top of his toy horns)
  hopInSec: 0.26,         // time to hop into a can (he still counts as out in the open until the lid is down)
  hopOutSec: 0.2,         // time to climb out (he counts as in the open as soon as he starts)
  hopReach: 46,           // how close to a can he has to stand to hop in
  footRadius: 9,          // how wide he is when he bumps into things

  // ---- the searchlights (the lit patch on the ground is exactly where he is seen) ----
  spotSec: 0.55,          // standing in a light this long means CAUGHT (a quick dive into a can in time saves him)
  forgetSec: 0.7,         // how long the warning meter takes to empty once he is out of the light
  lightPad: 4,            // the light only counts him once he is this far inside its edge (a fair edge)

  // ---- the gate bot (stretch 3) ----
  botConeLen: 300,        // how far the bot sees
  botConeHalf: 0.5,       // half the cone's width (0.5 is about 29 degrees each side)
  botSpotSec: 0.65,        // standing in the bot's cone this long means CAUGHT
  botTurnRate: 3.0,       // how fast the bot turns its head
  botFeel: 32,            // bumping right into the bot is a catch too
  botSpeed: 95,           // how fast the bot walks (to listen to a song, and back to its post)
  singSec: 1.6,           // how long one song lasts
  singDelaySec: 0.5,      // the bot starts toward the sound this long after the song starts
  singCooldownSec: 5,     // wait this long before the next song
  botListenSec: 4.6,      // the bot stands at the can, listening, blind, this long
  botListenDist: 95,      // ...this far from the can

  // ---- the run ----
  stretchSec: [28, 32, 36], // time to cross each stretch; when it runs out the dock patrol arrives (counts as a catch)
  warnSec: 8,             // the clock turns red this many seconds before the end
  secSpeed: 110,          // security walks in from the side this fast (dock units a second; Chapter 2: qSec)
  secReach: 26,           // ...and has him when this close
  secLeaveSpeed: 110,     // ...and walks off this fast when he is hidden ("They lost you.")
  parSec: 52,             // finish faster than this for the time bonus
  pointsPerStretch: 300,  // points for each stretch crossed
  timeBonusPerSec: 10,    // points for each second under par
  neverCaughtBonus: 250,  // the repo's "Never caught! +250"
  clearPauseSec: 0.55,    // the little "made it" beat at the end of a stretch before the next one slides in
  fadeSec: 0.35,          // the slide to the next stretch (each half)
  mopsLeaveSec: 1.4,      // Mops walking off after GO (decoration; play starts at once)

  // ---- screen ----
  world: { w: 420, h: 720 },
  hudH: 56,               // the top bar
  controlsH: 104,         // the bottom strip on an upright phone (SKIP, SING and HIDE)
  bigButton: 84,          // the HIDE / SING buttons' size (a rounded square)
  skipBtn: 44,
  buttonPx: 18,
  bubblePx: 18,
};

/* The three stretches of the dock. Each has:
     start      where Squatch starts
     exit       the yellow "go here" gate patch he has to reach
     cans       the trash cans he can hide in (x, y = where the can touches the ground)
     lights     each searchlight: tower = where its post stands; rx, ry = the lit patch's size;
                route = { pts: [[x,y],...], speed, wait } the lit patch goes to each point and back again (a loop if loop:true),
                waiting 'wait' seconds at each end; t0 = how far into its route it starts (seconds)
     things     crates and drums (they block his way, nothing else)
     bot        (stretch 3) the gate bot: post = where it stands; rounds = what it does, in a loop:
                { look: angle, sec } turn to that angle and hold; { sweep: [from, to], sec } turn to 'from', then sweep to 'to'
   PROPOSED ART: the whole layout of the dock, the towers, the crates and drums, the ship ramp, the gate. */
const PI = Math.PI;
const LOT = [
  { // 1: just off the ship. Two lights, one lane each, going opposite ways.
    start: [210, 676],
    exit: { x: 152, y: 34, w: 116, h: 56 },
    cans: [{ x: 92, y: 596 }, { x: 330, y: 540 }, { x: 96, y: 372 }, { x: 322, y: 318 }],
    lights: [
      { tower: [24, 490], rx: 64, ry: 38, route: { pts: [[66, 462], [210, 462], [354, 462]], speed: 86, wait: 0.4 }, t0: 0 },
      { tower: [396, 232], rx: 64, ry: 38, route: { pts: [[354, 228], [210, 228], [66, 228]], speed: 86, wait: 0.4 }, t0: 0 },
    ],
    things: [{ kind: "crates", x: 214, y: 560 }, { kind: "barrel", x: 214, y: 330 }, { kind: "barrel", x: 250, y: 336 }],
  },
  { // 2: the middle of the dock. Three lights, one of them circling.
    start: [210, 676],
    exit: { x: 152, y: 34, w: 116, h: 56 },
    cans: [{ x: 84, y: 604 }, { x: 336, y: 590 }, { x: 214, y: 470 }, { x: 74, y: 330 }, { x: 346, y: 300 }, { x: 214, y: 184 }],
    lights: [
      { tower: [24, 560], rx: 62, ry: 38, route: { pts: [[66, 536], [354, 536]], speed: 100, wait: 0.2 }, t0: 0 },
      { tower: [396, 396], rx: 62, ry: 38, route: { pts: [[354, 392], [66, 392]], speed: 100, wait: 0.2 }, t0: 1.2 },
      { tower: [396, 150], rx: 62, ry: 38, route: { pts: [[300, 210], [120, 210], [120, 280], [300, 280]], speed: 92, wait: 0, loop: true }, t0: 0 },
    ],
    things: [{ kind: "crates", x: 150, y: 470 }, { kind: "barrel", x: 290, y: 470 }, { kind: "crates", x: 300, y: 214 }],
  },
  { // 3: the gate. A light, and the gate bot beside the gate.
    start: [210, 676],
    exit: { x: 120, y: 34, w: 116, h: 56 },
    cans: [{ x: 90, y: 580 }, { x: 318, y: 560 }, { x: 214, y: 430 }, { x: 80, y: 300 }, { x: 334, y: 286 }],
    lights: [
      { tower: [24, 500], rx: 64, ry: 40, route: { pts: [[66, 470], [354, 470]], speed: 100, wait: 0.4 }, t0: 0 },
    ],
    things: [{ kind: "crates", x: 150, y: 230 }, { kind: "barrel", x: 214, y: 300 }],
    bot: { post: [300, 112], rounds: [{ sweep: [1.9, 3.5], sec: 3.2 }, { look: 0.3, sec: 1.1 }, { sweep: [3.5, 1.9], sec: 3.2 }, { look: 0.3, sec: 1.1 }] },
  },
];
