/**
 * The morning sing-along's timing and dancing (Brian, 2026-11-29: "can we wait to give the option to sing until 'I'm
 * floating in space' lyric is about to come up so that squatch says it when the song plays it?", "it feels so abrupt
 * when mops immediately has to go to work, maybe they can sing a bit more together"). morning.js runs the steps; this
 * file says when the lyrics come (from the song's own table, music-picks.js `sung`) and how Squatch and Mops move.
 *
 * No new drawing of either of them: every pose here is the game's own drawing of him (the engine's Squatch and Mops,
 * engine.drawSquatch and the room's drawMops options), moved, tilted or with its legs stepping, as the room already
 * moves them when they walk:
 *   - the bop: Squatch steps on the spot to the beat (his walking legs and arm swing), lifts a little between beats and
 *     tips a little to one side, then the other; Mops steps on the spot too, nods (his head lowered a little, as the
 *     mopping lowers it) and leans a very little with the beat.
 *   - the spin: each turns round on his spot, together, a turn a bar, with a little hop on the beat: his drawing narrowed
 *     to its edge and flipped and back (the room's own flip when someone turns round, drawn partway), Squatch with both
 *     arms up (his singing pose), Mops stepping. They end each turn facing each other.
 *     PLACEHOLDER: the "paw-and-hoof" hold is missing. The game has no Mops with a front hoof lifted at the room's size
 *     (drawMops has four legs on the floor, nothing else), and no Squatch arm reaching out to one, so they spin side by
 *     side without holding paw and hoof. (Going round each other was tried: the middle of it, where they pass, is on
 *     the painted bucket, and on Mops's other side the spin runs off the picture.)
 * Its own small file, with no imports from morning.js or cutaway.js (they import it: the music notes are shared).
 */
import { spanFor } from "./music-picks.js";
import { STAR_SPLIT } from "./star-split.js";

const span = () => spanFor("morning") || {};
/** The sung "I'm floating in space" times (seconds into the song), and where the chorus ends. */
export const SING_TIMES = Object.freeze({
  get sung() {
    return span().sung || [];
  },
  get chorusEnd() {
    return span().chorusEnd || 0;
  },
  get beat() {
    return 60 / (span().bpm || 116);
  },
  get beatAt() {
    return span().beatAt || 0;
  },
});
export const SING = Object.freeze({
  offerBefore: 2, // SING ALONG and its chip come up this long before the first lyric (Brian's brief: "about 2 s")
  lead: 0.05, // the sung bubble is put up this much before its lyric time (the frame it lands on is a little late)
  waitMost: 16, // a tap waits at most this long for its lyric (a tap after the second chorus sings at once)
  // Squatch's dancing spot: left of Mops (the side he comes from), past TALK · Mops's reach (200) and clear of the painted
  // bucket between them, a little in front of Mops (560).
  danceSide: -1,
  danceGap: 225,
  danceFloor: 600,
  walk: 150, // Squatch's pace to his dancing spot (game pixels a second)
  turnBeats: 4, // one turn of the spin is a bar
  cutaway: 4, // the cutaway's length (seconds; Brian 30a: 2 to 4)
  // "the right time" (Brian 2026-11-30: "we should get points for singing floating in space at the right time"): a SING ALONG
  // tap from this long before a lyric to this long after it is on time.
  onTimeBefore: 1.5,
  onTimeAfter: 0.4,
  stars: STAR_SPLIT.other.sing, // what an on-time tap pays, once (1 of the 42: Brian, 2026-12-01, the split)
});

/** The first lyric time at or after song time `s` (less the lead), or null when none is near enough (SING.waitMost). */
export function nextLyric(s) {
  for (const at of SING_TIMES.sung) if (at - SING.lead >= s - 1e-6) return at - s <= SING.waitMost ? at : null;
  return null;
}
/** The lyric time a tap at song time `s` is on time for (SING.onTimeBefore before it to SING.onTimeAfter after), or null. */
export function onBeat(s) {
  for (const at of SING_TIMES.sung) if (s >= at - SING.onTimeBefore && s <= at + SING.onTimeAfter) return at;
  return null;
}
/** Song time when SING ALONG is offered. */
export function offerAt() {
  const first = SING_TIMES.sung[0];
  return first == null ? 0 : first - SING.offerBefore;
}
/** Beats since the song's first beat at song time `s` (fractional). */
export function beatsAt(s) {
  return (s - SING_TIMES.beatAt) / SING_TIMES.beat;
}

/** Squatch's bop at song time `s`: { lift (px), tilt (radians), walk (the engine's leg phase) }. */
export function squatchBop(s, k = 3) {
  const b = beatsAt(s),
    u = b - Math.floor(b);
  return { lift: Math.sin(Math.PI * u) * 1.7 * k, tilt: Math.sin(Math.PI * b) * 0.06, walk: Math.PI * b };
}
/** Mops's bop at song time `s`: the room's drawMops options (legs stepping, a nod, a very small lean). */
export function mopsBop(s) {
  const b = beatsAt(s),
    u = b - Math.floor(b);
  return { walk: Math.PI * b, headDrop: 2.4 * Math.sin(Math.PI * u) ** 2, sway: Math.sin(Math.PI * b) * 0.03 };
}
/**
 * The spin after turning `a` radians (0: facing as they started): how much of his facing each one's drawing shows
 * (`turn`, from 1 through 0 to -1 and back: multiply the facing by it), the leg phase, and the hop (game pixels at the
 * room's size `k`).
 */
export function spinAt(a, k = 3) {
  const c = Math.cos(a),
    turn = Math.sign(c || 1) * Math.max(0.06, Math.abs(c));
  return { turn, walk: a * 2, hop: Math.abs(Math.sin(a * SING.turnBeats * 0.5)) * 2 * k };
}
/** Seconds one turn of the spin takes (a bar of the song). */
export function spinTurn() {
  return SING.turnBeats * SING_TIMES.beat;
}
/**
 * The spin's timing from song time `now` when it starts: { ref, period } (the angle is 2π (t - ref) / period). With
 * `until` (the lyric Squatch sings again on), whole turns that end exactly on it, so they are back on their spots
 * then; with too little time for a turn, they stay on their spots till it (period Infinity).
 */
export function spinPlan(now, until) {
  const turn = spinTurn();
  if (until == null) return { ref: now, period: turn };
  const n = Math.round((until - now) / turn);
  return n >= 1 ? { ref: now, period: (until - now) / n } : { ref: now, period: Infinity };
}

// The music notes the morning's speaker sends out (morning.js, Brian's notes from the speaker): the same glyphs and
// colours, so the cutaway's notes are the game's own.
export const NOTE_COLORS = Object.freeze(["#ff5fa8", "#3478f6", "#e07b00", "#2bc48a"]);
/** One note: `i` picks ♪ or ♫ and its colour; drawn with the engine's text (e.text). */
export function drawMorningNote(e, ctx, i, x, y, size, alpha) {
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  e.text(i % 2 ? "\u266b" : "\u266a", x, y, size, NOTE_COLORS[i % NOTE_COLORS.length], "center", 900);
  ctx.restore();
}
