/**
 * The catch moment's reaching arm, for whichever module draws the catching guard (round 9 art audit, D1: the guard's own
 * far arm reaches to Squatch's shoulder; a separate third arm was drawn over him before). catch-moment.js says where the
 * catcher stands and how his arm reaches; party-art.js drawPerson asks for a guard drawn standing there.
 */
let reachNow = null;
/** `at` { x, y } the catcher's feet, `arm` { a, len } (party-art.js look.reach), or null when no moment is on. */
export function setCatchReach(at, arm) {
  reachNow = at && arm ? { x: at.x, y: at.y, arm } : null;
}
/** The arm for a person drawn with his feet at (x, y), or null. */
export function catchReachAt(x, y) {
  return reachNow && Math.abs(reachNow.x - x) < 0.5 && Math.abs(reachNow.y - y) < 0.5 ? reachNow.arm : null;
}
