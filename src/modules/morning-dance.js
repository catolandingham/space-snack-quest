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
 *   - the spin: the two go round each other, always facing each other, Squatch with both arms up (his singing pose).
 *     PLACEHOLDER: the "paw-and-hoof" hold is missing. The game has no Mops with a front hoof lifted at the room's size
 *     (drawMops has four legs on the floor, nothing else), so they go round without holding paw and hoof.
 * Its own small file, with no imports from morning.js or cutaway.js (they import it: the music notes are shared).
 */
import { spanFor } from "./music-picks.js";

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
  danceGap: 205, // Squatch's feet left of Mops's while they bop: just past TALK · Mops's reach (200), clear of his drawing
  danceFloor: 575, // the floor line Squatch bops on (a little in front of Mops, 560)
  walk: 150, // Squatch's pace to his dancing spot (game pixels a second)
  turnBeats: 4, // one turn of the spin is a bar
  cutaway: 4, // the cutaway's length (seconds; Brian 30a: 2 to 4)
});

/** The first lyric time at or after song time `s` (less the lead), or null when none is near enough (SING.waitMost). */
export function nextLyric(s) {
  for (const at of SING_TIMES.sung) if (at - SING.lead >= s - 1e-6) return at - s <= SING.waitMost ? at : null;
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
 * Where the two are in the spin after turning `a` radians round the middle of their dancing spots (`sq`, `mo`, feet;
 * 0 is where they started): Squatch and Mops opposite each other, facing each other, the one in front a little lower.
 */
export function spinAt(a, sq, mo) {
  const cx = (sq.x + mo.x) / 2,
    cy = (sq.y + mo.y) / 2,
    r = Math.abs(mo.x - sq.x) / 2,
    dy = (sq.y - mo.y) / 2,
    c = Math.cos(a),
    sn = Math.sin(a),
    side = Math.sign(mo.x - sq.x) || 1;
  const sqAt = { x: cx - side * r * c, y: cy + dy * c + 14 * sn },
    moAt = { x: cx + side * r * c, y: cy - dy * c - 14 * sn };
  return { sq: sqAt, mo: moAt, sqF: moAt.x >= sqAt.x ? 1 : -1, moF: sqAt.x >= moAt.x ? 1 : -1, walk: a * 2 };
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
export function drawNote(e, ctx, i, x, y, size, alpha) {
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  e.text(i % 2 ? "\u266b" : "\u266a", x, y, size, NOTE_COLORS[i % NOTE_COLORS.length], "center", 900);
  ctx.restore();
}
