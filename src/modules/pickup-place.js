/**
 * Where things are and how long things take on pickup day (Chapter 1, beats 53 to 61). Game positions are the 960 x 640
 * picture, read off the locked room pictures (docs/locked-rooms/: the pictures are 1280 x 830, so x * 0.75 and
 * y * 0.771). Every number here is a PLACEHOLDER for Brian to see in play.
 */
import { ES_HOME } from "./escape-place.js";

// The loading bay on pickup day: the locked picture with the ship docked and the mail room full of crates and bags
// (delivery-room-empty-pickup-v4.png, story pass 54; v4: the plant moved right of the bin, Brian's yes to question 75). After the ship has gone, the same bay with no ship (noship-v3, the plant moved too).
export const PK_BAY_PICKUP = "docs/locked-rooms/delivery-room-empty-pickup-v4.png";
export const PK_BAY_GONE = "docs/locked-rooms/delivery-room-empty-day-noship-v3.png";

// Home on pickup morning (home-room-empty-open-v7).
export const PK_HOME = Object.freeze({
  wake: Object.freeze({ x: 330, y: 556 }), // where he stands up, by the bed's foot
  // the wardrobe (open) and the Guardian Box in it (home-morning-art.js MORNING_THINGS.boxIn), where he stands for it
  closet: ES_HOME.closet,
  // the crate bed (the locked picture's crate, its posts included), and the one long white hair left on the wood
  crate: ES_HOME.crate,
  bedBox: Object.freeze({ x0: 80, y0: 396, x1: 290, y1: 548 }),
  floorAt: Object.freeze({ x: 760, y: 600 }), // a spot of bare floor in the locked picture (the floor's colour)
  hair: Object.freeze({ x: 196, y: 480 }),
  crateAt: Object.freeze({ x: 330, y: 520 }), // where Squatch stands to pack it
  // Mops's mop bucket (the locked picture's bucket: home-furniture.json "bucket")
  bucket: Object.freeze({ x0: 536, y0: 500, x1: 596, y1: 571 }),
  bucketAt: Object.freeze({ x: 640, y: 560 }),
  bucketPatch: Object.freeze({ x0: 520, y0: 440, x1: 612, y1: 580 }), // the bucket drawn over the painted one, handle and wheels included
  // his snack bag from the snack bar (beat 52), on the floor by the crate bed until he packs it (a Chapter 2 plant)
  snackBag: Object.freeze({ x0: 392, y0: 500, x1: 438, y1: 548 }),
  // the things on the walls (layers on the locked picture: his crayon chart of cake kinds, the brochure from beat 38);
  // they stay up on pickup day (round 9, fix 69)
  walls: Object.freeze([
    // the chart over his bed (cake-chart.js CAKE_CHART, the home picture's layer, in game positions)
    Object.freeze({ id: "chart", box: Object.freeze({ x0: 194, y0: 228, x1: 346, y1: 321 }), at: Object.freeze({ x: 270, y: 470 }) }),
    Object.freeze({ id: "brochure", box: ES_HOME.brochure, at: Object.freeze({ x: 320, y: 470 }) }),
  ]),
  wallR: 70,
  // the crate on its pallet once it is packed, out on the floor (its bottom middle), and its label
  packed: Object.freeze({ x: 470, y: 560 }),
  pushFrom: Object.freeze({ x: 660, y: 592 }), // Mops starts the push here (clear of the bucket's place), facing the door
  sq: Object.freeze({ x: 400, y: 556 }),
  mops: Object.freeze({ x: 640, y: 470 }),
  bed: ES_HOME.bed,
  bedFoot: ES_HOME.bedFoot,
  // 53: the STAY IN HERE poster painted on the locked picture by the door (home-alone.js has the same box); Mops eats it
  // (r6 2:21) and a pale square is left (a layer, a PLACEHOLDER), and where he stands to reach it
  poster: Object.freeze({ x0: 834, y0: 244, x1: 914, y1: 324 }),
  posterAt: Object.freeze({ x: 846, y: 470 }),
  posterR: 60,
  wallAt: Object.freeze({ x: 800, y: 330 }), // a spot of bare wall in the locked picture (the wall's colour)
  // 53: Mops lays his beard hair over Squatch in the crate on purpose (round 7, topic A): where the strands lie
  pile: Object.freeze([
    Object.freeze({ x: 120, y: 470, a: -0.4 }),
    Object.freeze({ x: 160, y: 455, a: 0.3 }),
    Object.freeze({ x: 205, y: 468, a: -0.1 }),
    Object.freeze({ x: 245, y: 452, a: 0.5 }),
    Object.freeze({ x: 140, y: 500, a: 0.1 }),
    Object.freeze({ x: 225, y: 498, a: -0.5 }),
  ]),
});

// The crate on its pallet as it is drawn anywhere (game pixels at a room's grown-up size 1: a home-sized crate).
// (ahead: the gap between Mops's feet and the crate's near side. Round 9, fix 70 asked for a body's width (72); at 72
// the kid robot's push stuck in the bay and the hallway, so it stays 40 until the room model's push-out (group A))
export const PK_CRATE = Object.freeze({ w: 150, h: 96, pallet: 14, ahead: 40 });

// Walking between rooms (escape-place.js ES_DOORS): the push to the mail room, the sneak home, the last walk.
export const ROUTE_PUSH = Object.freeze({ closet: "hall", hall: "passage", passage: "hangar" });

// The party hall by day (53, 57): the guests there. Each looks round, its cone sweeping slowly (`sweep` radians either
// side of `a`, `period` seconds a sweep). In 53 they only wave at Mops.
export const PK_HALL = Object.freeze({
  guests: Object.freeze([
    Object.freeze({ id: "g1", kind: "teal", x: 600, y: 440, a: Math.PI * 0.75, sweep: 0.55, period: 5 }),
    Object.freeze({ id: "g2", kind: "teal", x: 250, y: 470, a: 0.25, sweep: 0.5, period: 6 }),
  ]),
  hiNear: 170, // this near a guest, Mops gets a "Hi, Mops!"
  // 53: a bump while pushing (the crate stopped by a solid) says "Oof!"; again only after this long
  bumpEvery: 2.2,
});
// The costume's rule (decided 2026-11-24): too long without PRESS · beard and the beard slips; fur this long is a catch.
// (58's peel at the arch uses it; beat 57's hall walk, where guests' cones used it, is cut: round 9, fix 76.)
export const COSTUME = Object.freeze({ slipAfter: 3.0, furCatch: 2.5, popFor: 2.0 });

// The hallway by day (hallway-room-empty-v7, the office opening): the office door and the crooked photo on the photo wall.
export const PK_HALLWAY = Object.freeze({
  // (hallway v7, round 9 fix 59: the opening; the sign hangs on its closing line, the flash comes through the gap)
  door: Object.freeze({ x0: 431, y0: 552, x1: 529, y1: 600 }),
  sign: Object.freeze({ x0: 448, y0: 548, x1: 514, y1: 582 }),
  under: Object.freeze({ x0: 440, y0: 588, x1: 522, y1: 598 }),
  // The crooked photo, one small tilted frame (2nd row, 11th column of the wall): the box of its dark frame line traced from the locked
  // picture's pixels (picture x 825 to 869, y 173 to 210, times 0.75 across and 640 / 830 down). tests/egg-drawing.mjs traces it again.
  photo: Object.freeze({ x0: 618.75, y0: 133.4, x1: 651.75, y1: 161.9 }),
  robot: Object.freeze({ x: 560, y: 360 }), // 53: the robot that reads the label as the crate rolls by
});

// The loading bay on pickup day (delivery-room-empty-pickup-v4): the walkway (ramp and scanner arch), the plant, the
// bin, the mail room and its row of crates (layers on the picture: a crate, then his crate). Round 7 (topic A, #118
// pick A): one upgraded robot works the mail room; the old ones load at the ramp; passengers board; Mops spills the
// bucket by the floor vent, out in the bay; Squatch hides inside the robot mailbox (painted in the locked picture; Brian's #118 B).
export const PK_BAY = Object.freeze({
  arch: Object.freeze({ x0: 345, y0: 302, x1: 587, y1: 416 }),
  archFront: Object.freeze({ x: 466, y: 446 }),
  rampFoot: Object.freeze({ x: 466, y: 404 }),
  rampTop: Object.freeze({ x: 466, y: 232 }),
  // where things are scanned: put down at the foot of the ramp, under the arch
  scanAt: Object.freeze({ x: 466, y: 444 }),
  // the plant right of the bin since v4 (the same spot as the Day 2 bay's, loading-bay-place.js BAY.plant)
  plant: Object.freeze({ x0: 249, y0: 254, x1: 339, y1: 372 }),
  plantAt: Object.freeze({ x: 294, y: 386 }),
  plantR: 60,
  eyes: Object.freeze({ x: 294, y: 318 }),
  bin: Object.freeze({ x: 212, y: 318 }),
  door: Object.freeze({ x: 50, y: 330 }), // in from the hallway
  // the mail room's row (bottom middles), left to right; his crate third (the kid can count)
  row: Object.freeze([Object.freeze({ kind: "crate", x: 822, y: 560 }), Object.freeze({ kind: "his", x: 894, y: 560 })]),
  mailIn: Object.freeze({ x: 700, y: 462 }), // the mail room's opening
  // where Mops leaves his crate: in the mail room's opening, the crate just through it (it then slides to the row's third
  // place). (It was x 848, y 584, inside the mail room: no crate pushed in front of him fits past the mailbox and the
  // low wall to get there, and the crate went through both; Brian r6 3:19.)
  pushTo: Object.freeze({ x: 640, y: 462 }),
  pushR: 40,
  knockAt: Object.freeze({ x: 850, y: 584 }),
  knockR: 56,
  climbOut: Object.freeze({ x: 884, y: 584 }),
  // after the knock Mops steps out of the mail room by its opening (the row of crates, the low wall and he would box
  // Squatch in at the climb-out place), to wait outside its low wall
  mopsOut: Object.freeze([Object.freeze({ x: 742, y: 584 }), Object.freeze({ x: 742, y: 514 }), Object.freeze({ x: 700, y: 462 }), Object.freeze({ x: 622, y: 540 })]), // (in the bay's walking bounds: x up to 900, y up to 590)
  // 54: Mops waits at the mail room's opening while the robot tells him about its upgrade
  mopsWait: Object.freeze({ x: 760, y: 500 }),
  // 55: the spill: Mops stands right of the floor vent (the vent outlined), the puddle between; the robot cleans round it
  vent: Object.freeze({ x0: 134, y0: 527, x1: 197, y1: 554 }),
  spillAt: Object.freeze({ x: 250, y: 580 }),
  spillR: 50,
  puddle: Object.freeze({ x: 196, y: 590, rx: 46, ry: 16 }),
  // 55 (Brian, #118 B, 2026-11-27: his idea): the robot mailbox painted in the mail room; he hides inside it, his eyes
  // in its slot; it stays quiet while he is in it (no "MAIL SCANNED.")
  mailbox: Object.freeze({ x0: 846, y0: 384, x1: 910, y1: 476 }),
  mailboxAt: Object.freeze({ x: 878, y: 508 }),
  mailboxR: 46,
  slotEyes: Object.freeze({ x: 878, y: 421 }),
  // the robots: the old two load at the ramp (facing it); the upgraded one comes down the ramp and works the mail room
  oldLine: Object.freeze([Object.freeze({ x: 610, y: 470 }), Object.freeze({ x: 392, y: 480 })]),
  botsBack: Object.freeze([Object.freeze({ x: 748, y: 604 }), Object.freeze({ x: 800, y: 580 })]),
  // 54: two passengers come in from the hallway and board while the robot talks (they never see him: he is in the crate)
  // (round the front of the bin, the plant, the open crate and the floor vent, all painted in the picture, so nobody
  // walks over them)
  board: Object.freeze([Object.freeze({ x: 60, y: 340 }), Object.freeze({ x: 90, y: 584 }), Object.freeze({ x: 450, y: 584 }), Object.freeze({ x: 466, y: 446 }), Object.freeze({ x: 466, y: 404 }), Object.freeze({ x: 466, y: 240 })]),
  passengers: Object.freeze([Object.freeze({ id: "backpack", delay: 0 }), Object.freeze({ id: "camera", delay: 1.6 })]),
  // a carry from the row out through the opening to the scan place (round the mail room's walls), and back
  carry: Object.freeze([Object.freeze({ x: 790, y: 520 }), Object.freeze({ x: 700, y: 462 }), Object.freeze({ x: 600, y: 452 }), Object.freeze({ x: 500, y: 446 })]),
  // 58: the week's box comes down the ramp to here; the robot at the foot of the ramp; Mops waits at the top
  box: Object.freeze({ x: 380, y: 548 }),
  boxR: 60,
  rampBot: Object.freeze({ x: 600, y: 452 }),
  mopsTop: Object.freeze({ x: 500, y: 250 }),
  // (the camera, upper right by the speaker box, is bay-camera.js BAY_CAMERA: one place for Day 2, the escape and here)
});
// The robots' sight (bay-watch.js SIGHT; the night robot's): new robots carrying a crate look where they roll.
export const PK_SIGHT = Object.freeze({ len: 200, half: 0.42 });

// The ship's cargo hold (61; a drawing of its own: no locked picture exists): their crate, stamp side out, a small
// round window with stars.
export const PK_HOLD = Object.freeze({
  crate: Object.freeze({ x: 480, y: 560 }),
  sq: Object.freeze({ x: 300, y: 566 }),
  mops: Object.freeze({ x: 670, y: 570 }),
  window: Object.freeze({ x: 760, y: 200, r: 64 }),
  stairs: Object.freeze({ x0: 40, y0: 120, x1: 200, y1: 560 }),
  // 61: the crew member comes down the stairs (r6 9:15), stops in front of Mops, then goes to the crate
  crewTop: Object.freeze({ x: 90, y: 300 }),
  crewK: 2.2, // his height in grown-up heights of the bay: the hold is close up, 2.2 times, as Mops and Squatch are drawn here
  crewFoot: Object.freeze({ x: 190, y: 566 }),
  crewStop: Object.freeze({ x: 250, y: 578 }), // where Mops stops him
  mopsBlock: Object.freeze({ x: 360, y: 578 }), // Mops steps between him and the crate
  crewLid: Object.freeze({ x: 330, y: 578 }), // at the crate, lifting the lid
  crewRip: Object.freeze({ x: 520, y: 578 }), // beside Squatch (590) for the rip and the lines after it, facing him (2026-12-11)
});

// The office on photo day (59) and that evening (60): the frame on the desk, the camera on its tripod, a stool, Isfred,
// the new robot; the tape screen.
export const PK_OFFICE = Object.freeze({
  standY: 500, // where Isfred (x 430) and the robot (x 280) stand in the office cutscene (12-ch1-redesign.js)
  frame: Object.freeze({ x0: 846, y0: 396, x1: 884, y1: 444 }),
  isfred: Object.freeze({ x: 430, y: 520 }),
  robot: Object.freeze({ x: 280, y: 520 }),
  tripod: Object.freeze({ x: 640, y: 560 }),
  stool: Object.freeze({ x: 760, y: 570 }),
  // the tape close-up: the screen and its two big buttons (round 7: one clip, #123)
  screen: Object.freeze({ x0: 120, y0: 40, x1: 840, y1: 470 }),
  buttons: Object.freeze([Object.freeze({ id: "play", x0: 200, y0: 500, x1: 440, y1: 610 }), Object.freeze({ id: "zoom", x0: 520, y0: 500, x1: 760, y1: 610 })]),
});

// Timing (seconds) and speeds (game pixels a second).
export const PK_PACE = Object.freeze({
  walk: 150,
  roll: 70, // a robot carrying
  rush: 170, // 55: the robot hurrying out to the spill
  newIn: 2.2, // the new robots roll down the ramp
  scan: 1.4, // the blue scan line goes in
  stroke: 2.4, // 56 (round 9, fix 79): Mops, head bowed, strokes his beard (two slow sways) before he bites it
  // 56 (Brian 2026-12-08, "He bites it off"): his head goes down to the beard, one chomp, the cut half drops into his
  // hoof, a pause so it registers
  lower: 0.8,
  chomp: 0.35,
  drop: 0.3,
  lift: 0.5,
  settle: 1.0,
  label: 0.9, // 53 (round 9, fix 69): his paw presses the FOR PICKUP label on
  climbIn: 1.1, // 53 (fix 69): he climbs over the rim and down into the crate
  hold: 1.2, // a held picture (the empty plate)
  eyes: 2.4,
  clean: 2.5, // 55: the robot cleans every corner of the spill this long after he is hidden, then comes back
  board: 70, // 54: a passenger walking to the ship
  snip: 1.2,
  shake: 0.6,
  scanDown: 1.8, // 58: the scan line from the horns down to the beard
  rampUp: 2.4,
  slip: 2.0, // 58: the beard slips off and falls, in the room, under the camera's red light
  gone: 2.4, // 58: the ship slides away; the empty bay
  tape: 4.0, // 60: the tape plays (the goat, then the very tall goat, the beard falls)
  lid: 1.0,
  rip: 1.1, // 61 (Brian 2026-12-11): the jacket, the boomerangs and the beard fly off him after "Hold still, goat." (a placeholder)
  crewDown: 1.6, // 61: the crew member walks down the stairs
});

// Round 9, fixes 74 and 76 (Brian 2026-11-28: "let's move it to the vent"): after the mailbox Mops leads the robots
// well away to the bay's far left and Squatch sneaks into the big wall vent (escape-place.js ES_BAY.ventStand); the
// dress-up happens in the vent room (its locked picture, escape-place.js VENT_ROOM), and they leave by the big vent as
// two goats. The vent room's floor strip is y 400 to 470 (00-core.js), the TOYS box is VENT_ROOM.toys, the desk on the
// right. Every place is a PLACEHOLDER.
export const PK_VENT = Object.freeze({
  // the bay: where Mops leads the robots (they gather round him, their backs to the vent)
  lead: Object.freeze({
    mops: Object.freeze([Object.freeze({ x: 560, y: 560 }), Object.freeze({ x: 300, y: 580 })]),
    bots: Object.freeze({ old0: Object.freeze({ x: 380, y: 540 }), old1: Object.freeze({ x: 400, y: 600 }), new0: Object.freeze({ x: 450, y: 570 }) }),
  }),
  // in the vent room: Squatch comes in by the grille, Mops after him
  sqIn: Object.freeze({ x: 330, y: 466 }),
  mopsIn: Object.freeze({ x: 190, y: 466 }),
  // (Brian 2026-11-29, "Re mops, A": he stood on the desk: his feet are on the floor behind it now, the desk top cutting across his legs and body)
  mopsTo: Object.freeze({ x: 660, y: 520 }),
  // the snip: Squatch left, Mops right, facing each other; the hug where Squatch steps in
  snipSq: Object.freeze({ x: 400, y: 466 }),
  hugSq: Object.freeze({ x: 540, y: 466 }),
  // (Brian 2026-12-08, "He'll step out in front of the desk for it": for the cut, from the stroke through the hug, Mops
  // stands on the floor in front of the desk (feet below its floor line, VENT_BASELINES back 598, so it is never painted
  // over him), facing Squatch, his beard clear of everything; Squatch right of the caddy; on a 390 x 844 phone the whole
  // room shows, so both are fully in view. After the dress-up talk they walk back to mopsTo and hugSq.)
  cutMops: Object.freeze({ x: 830, y: 614 }),
  cutSq: Object.freeze({ x: 600, y: 610 }),
  cutHugSq: Object.freeze({ x: 710, y: 610 }),
  // (Brian 2026-12-08, "they walk through the desk": the walks out and back go round the desk's left end, room-model.js
  // VENT_BASELINES.desk x 552 to 930: Mops along the floor behind it to past its end, then down in front of it; Squatch
  // down the open floor left of the desk. Going out Mops leads and Squatch follows; coming back Squatch leads.)
  cutRoute: Object.freeze({
    mopsBehind: Object.freeze({ x: 520, y: 520 }),
    mopsFront: Object.freeze({ x: 520, y: 614 }),
    sqFront: Object.freeze({ x: 500, y: 612 }),
  }),
  // the TOYS box: where he stands to reach in (the horns; the Infinite Nerf, fix 80)
  toysAt: Object.freeze({ x: 300, y: 468 }),
  toysR: 56,
  nerf: Object.freeze({ x: 292, y: 404, k: 0.5 }), // its grip's bottom, its size: toy-sized, sitting on the box's rim
  // an old toy tape recorder resting on the desk top's right end, right of the lamp (Mops stands mid-desk and would hide it anywhere to the left) (Brian 2026-12-04, "Move to desk": a tap-only secret;
  // the locked picture's desk top is the bar at y 418 to 439, so its feet are at y 419; baby Squatch singing on it)
  recorder: Object.freeze({ x0: 868, y0: 396, x1: 908, y1: 419 }),
  recorderSeconds: 12.5, // sounds/baby-singing.mp3
  // Mops's cleaning caddy on the floor in front, the spare jacket folded on top
  caddy: Object.freeze({ x0: 448, y0: 476, x1: 524, y1: 512 }),
  caddyAt: Object.freeze({ x: 486, y: 462 }),
  caddyR: 56,
  // the shiny steel panel on the back wall, right of the TOYS box, under the IDEAS board; where they stand to see in it
  panel: Object.freeze({ x0: 352, y0: 262, x1: 470, y1: 398 }),
  panelSq: Object.freeze({ x: 580, y: 462 }),
  panelMops: Object.freeze({ x: 790, y: 520 }),
  // the two HAVE YOU SEEN? flyers pinned on the detective wall (painted in vent-room-empty-v2): bubbles keep off them
  // (fixer 2 (b): the bleat practice's bubble sat over one)
  flyers: Object.freeze([Object.freeze({ x0: 640, y0: 58, x1: 728, y1: 160 }), Object.freeze({ x0: 785, y0: 214, x1: 871, y1: 317 })]),
  // out by the big vent's grille (left wall)
  exitAt: Object.freeze({ x: 170, y: 466 }),
  exitR: 40,
  // the bay again: they come out by the big vent
  // (Squatch first, on Mops's left, so Mops is never in his way as he walks off left toward the box)
  outSq: Object.freeze({ x: 770, y: 330 }),
  outMops: Object.freeze({ x: 850, y: 330 }),
});
