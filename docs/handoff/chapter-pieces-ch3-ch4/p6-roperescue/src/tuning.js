/* =====================================================================
   ROPE RESCUE  (Space Snack Quest, Chapter 3, Phobos, low gravity)
   Every number Brian might want to change. Times are in seconds, distances in "field units"
   (the field is 400 wide and 600 tall; Squatch is about 54 tall, Mops about 62).
   ===================================================================== */
const TUNING = {
  disguiseOn: false,      // the pilot rips the disguise off at the end of Leg 1 (PROPOSED STORY, audit/AUDIT.md): plain Squatch here. true = the goat disguise (no cones then, R1)
  // --- gravity and the rope ---
  gravity: 210,               // how hard Phobos pulls (field units per second per second). Earth would feel like about 900.
  ropes: [[66, 410], [200, 392], [334, 420]],  // each rope: [x where it hangs from the rail, how long it is]
  railY: 34,                  // the rail the ropes hang from
  minRope: 46,                // the shortest he can climb up to
  climbSpeed: 55,             // how fast he climbs or slides
  climbBoost: 1,              // 1 = pulling in on the rope speeds the swing up (real physics); 0 = no speed-up
  push: 78,                  // how hard a finger pulls him sideways on the rope (field units per second per second)
  ropeDamping: 0.16,          // swing slows down by itself, per second
  maxAngle: 1.3,             // the rope never swings further than this from straight down (radians; 1.57 = level)
  maxSpin: 3.2,               // fastest swing (radians a second)
  grabRadius: 26,             // a hand this close to a rope grabs it
  grabCoolSeconds: 0.45,      // after letting go he cannot re-grab that same rope for this long
  airSteer: 55,               // a little sideways steering with the finger while he floats
  airDrag: 0.05,              // the air up here is thin: just a whisper of drag
  wallX: 12,                  // the hangar's side posts: the rope bumps them
  ceilingY: 62,               // hands cannot go higher than this (the rail is in the way)
  leapSeconds: 0.9,           // how long his bound from the ground to a rope's end takes
  // --- Mops, drifting away ---
  mops: {
    y0: 150,                  // where he starts (height; smaller = higher)
    rise: 8.5,                // how fast he floats up, per second. This is the clock.
    cx: 200, ax: 125, wx: 0.5,   // his drift sideways: middle, how far each way, how fast (radians a second)
    ay: 44, wy: 0.7,            // his bobbing up and down
    easeSeconds: 8, easeStart: 0.4,   // he starts floating up slowly (this fraction of full speed) and speeds up over this many seconds: time to learn
    escapeY: 4,               // when he gets this high he is gone: you lose
    catchRadius: 28,          // a hand this close to him is a catch
    size: 62,
    sightLength: 210, sightHalfAngle: 0.62, // Mops's eyes: when Squatch is in his cone, hearts, and he paddles toward him
    closeSight: 70,           // anything closer than this he sees whichever way he faces
    paddle: 22,               // how fast Mops paddles toward Squatch when he sees him (field units a second)
    paddleMax: 70,            // and the furthest that pulls him off his path
    settle: 0.45,             // how fast he drifts back to his path afterwards (per second)
  },
  // --- points ---
  pointsWin: 300, pointsPerSecondLeft: 8, pointsLeapCatch: 150, pointsHop: 40,
  // --- screen ---
  minTextPx: 14,              // no words smaller than this
  previewSeconds: 1.9,        // the dotted path that shows where he would fly if he let go right now (0 = off)
  barkSeconds: 1.8,           // how long a short line during play stays up
  winLineSeconds: 2.2,        // each of the two win lines
  winCardAfter: 5.2,          // the win scene plays this long before its card (which then waits for a tap)
  loseCardAfter: 2.0,
  pulseAfterMs: 3000,         // a green button that has waited this long gets the game's soft pulsing ring
  volume: 0.8,
};
