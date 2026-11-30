/**
 * Where each room's floor starts for feet (Brian 2026-11-29, the vent room: Squatch stood with his feet well above the floor
 * line, up on the back wall beside the TOYS box). One table, from each room's own data: the row where the wall meets the floor in its
 * locked picture (`line`), and the highest a pair of feet may be (`feet`: the line, less the baseboard a person's
 * feet may overlap). The older program's walk bounds (src/game/00-core.js) and every standing spot must keep to it;
 * tests/walk-areas.mjs checks both, for every room, so a new room or spot that puts feet on a wall fails there.
 *   hall, hallway ("passage") and office: picture row 332 of 830, drawn 640 high (CH1_WALL_FOOT 256)
 *   loading bay ("hangar"): BAY.floorTop (loading-bay-place.js)
 *   home ("closet"): the home picture's floor, 372
 *   vent ("duct"): the vent room's floor line in docs/locked-rooms/vent-room-empty-v1.png, row 470
 */
export const ROOM_FLOOR = Object.freeze({
  hall: Object.freeze({ line: 256, feet: 256 }),
  passage: Object.freeze({ line: 256, feet: 256 }),
  office: Object.freeze({ line: 256, feet: 256 }),
  hangar: Object.freeze({ line: 320, feet: 320 }),
  closet: Object.freeze({ line: 372, feet: 372 }),
  duct: Object.freeze({ line: 470, feet: 446 }),
});
/**
 * Raised floors: a place whose floor really is above the room's floor line, named, with its own walk area (Brian 2026-11-29's
 * sweep: Isfred and the Croc Boys stand on the party stage at y 256 to 258 where the hall floor line is 300, and Mops stands on
 * the ship's deck at y 250 where the bay's is 320). Feet inside one of these boxes are on a floor, not on a wall.
 */
export const RAISED_FLOORS = Object.freeze({
  hall: Object.freeze([Object.freeze({ id: "party-stage", x0: 248, y0: 236, x1: 480, y1: 300 })]), // party-hall.js HALL.stage
  hangar: Object.freeze([Object.freeze({ id: "ship-deck", x0: 380, y0: 200, x1: 552, y1: 270 })]), // the ship at the top of the ramp (pickup-place.js PK_BAY.rampTop)
});
/** The raised floor of `room` that (x, y) is on, or null. */
export function raisedFloorAt(room, x, y) {
  return (RAISED_FLOORS[room] || []).find((b) => x >= b.x0 && x <= b.x1 && y >= b.y0 && y <= b.y1) || null;
}
/** True when feet at (x, y) are on the floor of `room`: below its floor line, or on one of its named raised floors. */
export function feetOnFloor(room, x, y) {
  const f = ROOM_FLOOR[room];
  return !f || y >= f.feet || !!raisedFloorAt(room, x, y);
}
/** The highest feet may stand in `room` (game y), or 0 for a room with no entry. */
export function feetFloor(room) {
  return (ROOM_FLOOR[room] || { feet: 0 }).feet;
}
