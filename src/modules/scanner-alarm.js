/**
 * The fur scanner sees fur (Brian, 2026-11-30, playtest: "If you walk thru the fur scanner it should set off the
 * alarm."). When the player walks Squatch himself into the arch's field (between its posts, under its bar), the arch
 * flashes its red stop (loading-bay-art.js drawScannerStop), says its approved ear line "FUR. STOP."
 * (loading-bay-lines.js "scanner-stop") and is the one who saw him in the one capture rule (party-alarm.js): the alarm,
 * security comes, time to hide, "They lost you" if hidden, the LOCKUP card if caught ("Fur Scanner saw him.", the arch's
 * own name over its bubbles). No new capture path: the beat raises the alarm with the scanner as its witness.
 *
 * Only where he walks there freely with the ship docked: the Day 2 loading bay's sneak step (loading-bay.js). The night
 * bay, the escape and pickup day keep the walkway under the arch solid (bay-watch.js BAY_SOLIDS "walkway"), so he cannot
 * walk into it there; pickup day's walk through the arch in the goat disguise is the story's own scripted pass
 * (pickup.js beat 58) and is not touched.
 */

/** The witness id the alarm keeps for the scanner (party-alarm.js startAlarm `witness.id`). */
export const SCANNER_ID = "scanner";

/**
 * True when feet (x, y) stand in the arch's field: between its posts and from just under its bar down to its foot.
 * `arch` is the bay's measured arch (loading-bay-place.js BAY.arch). The same box the bay uses for a robot or a worker
 * under the arch (loading-bay.js underArch).
 */
export function inScannerField(arch, p) {
  const F = arch.field;
  return p.x > F.x0 && p.x < F.x1 && p.y > F.y0 + 4 && p.y < arch.foot + 8;
}

/**
 * Where the scanner stands as the alarm's witness: on the floor just in front of the arch's foot, in the middle, clear
 * of the arch's floor box the guards walk round (so the rule's run to the wall alarm has a way). The "!" the rule draws
 * over its witness then sits inside the arch, under its bar.
 */
export function scannerWitness(arch) {
  return { id: SCANNER_ID, x: Math.round((arch.field.x0 + arch.field.x1) / 2), y: arch.foot + 32 };
}
