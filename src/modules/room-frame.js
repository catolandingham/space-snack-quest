/**
 * The room's picture: every locked Chapter 1 room picture (home, the hall, the hallway, the loading bay, the office) is
 * drawn inside the same dark rounded frame, with the grey page round it. Measured from the pictures as the game draws
 * them (960 x 640): the frame's line is at x 30 and 930, y 47 and 616; the inside starts 4 px in.
 * R9 (outside play review, 2026-11-28): Mops's pink heart cone on the Day 2 walk home spilled past the hallway's right
 * wall into the grey. Every cone is clipped to this (clipToRoomFrame), so a cone stops at the room's wall.
 */
export const ROOM_FRAME = Object.freeze({ x0: 34, y0: 51, x1: 926, y1: 612 });

/** Clips `ctx` to the inside of the room's frame (call between ctx.save() and ctx.restore()). */
export function clipToRoomFrame(ctx) {
  const f = ROOM_FRAME;
  ctx.beginPath();
  ctx.rect(f.x0, f.y0, f.x1 - f.x0, f.y1 - f.y0);
  ctx.clip();
}
