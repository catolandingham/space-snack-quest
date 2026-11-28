/**
 * Squatch ducked or balled behind the snack counter does not move (Brian, 2026-11-28: "When he's hiding behind the bar,
 * it seems like all of a sudden he can roll when he's in a ball shape. I don't think we want him to be able to do that.").
 * The lunch sneak says each frame whether he is ducked there and free; the older program's walk asks `holdStill`
 * (bridge.js) before it moves him, so the first push of the stick only stands him up where he is (lunch-sneak.js).
 */
let duckedHere = false;
export function setDuckHold(on) {
  duckedHere = !!on;
}
export function duckHolds() {
  return duckedHere;
}
