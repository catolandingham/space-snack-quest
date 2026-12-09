/**
 * The snack bar's counter on Day 2 (N9; Brian 2026-12-04: "food should actually disappear from counter on day 1 and
 * be gone on day 2 if player took it all"). At the party each snack he takes leaves the hall's pyramid at once
 * (party-snacks-art.js drawPyramid draws the pile as it stands). On Day 2 the counter's end shows the same pile as
 * the party left it: the snacks he did not take, in their places, drawn the party's way. Every snack taken, or the
 * pile knocked over, and the counter is empty. Nobody remarks on it (no words). The approved drawing only: the
 * party's own snack shapes at the party's own size and places; no new art.
 * The party's record (party-snacks.js snackRecord) keeps the pile; a record without it (a Continue or a test jump
 * straight into Day 2, with no party played) draws the pile with that many taken from the top down.
 */
import { fullStack, kindOf, SNACK_COUNT } from "./party-snacks-stack.js";
import { drawSnack, hallSlotAt, SNACK_SIZE } from "./party-snacks-art.js";
import { PYRAMID } from "./party-hall.js";

/** The party's snack record on Day 2 (or null when there is none). */
export function day2CounterRecord(bridge) {
  const party = bridge && bridge.beat ? bridge.beat("ch1-party") : null;
  return party && party.snackRecord ? party.snackRecord() : null;
}

/** The pile on the counter on Day 2: slot i holds snack id, or -1 for a gap (all -1 when every snack is gone). */
export function day2CounterPile(record) {
  if (!record) return fullStack();
  if (record.all || record.toppled) return fullStack().map(() => -1);
  if (Array.isArray(record.slots) && record.slots.length === SNACK_COUNT) return record.slots.slice();
  // (no pile in the record: the snacks taken come off the top, so what is left still stands)
  const taken = Math.max(0, Math.min(SNACK_COUNT, SNACK_COUNT - (record.left == null ? SNACK_COUNT : record.left)));
  return fullStack().map((id, i) => (i < taken ? -1 : id));
}

/** Draws the Day 2 pile on the hall's counter (game positions, under the hall's other things). Returns how many it drew. */
export function drawDay2Counter(ctx, record) {
  const slots = day2CounterPile(record);
  let n = 0;
  // bottom row first, so each snack sits in front of the ones it stands on (as the party's pyramid)
  for (let i = slots.length - 1; i >= 0; i--) if (slots[i] >= 0) (drawSnack(ctx, kindOf(slots[i]), hallSlotAt(i).x, hallSlotAt(i).y, SNACK_SIZE.hall), n++);
  return n;
}

/** Where the pile stands (its foot): the depth it is drawn at in a room's back-to-front list. */
export const DAY2_COUNTER_Y = PYRAMID.y;
