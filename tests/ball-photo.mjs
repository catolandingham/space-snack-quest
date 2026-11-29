/**
 * One Squatch look (round 9, group C): the gallery's "ball" photo (Mops with his trophy, Squatch rolled up in the back)
 * draws Squatch with the game's own ball drawing (the one the player sees when he rolls up), not a stand-in disc with two
 * dots. cutaway.js was checked too: it draws no Squatch (only Mops), so it has nothing to change.
 *   node tests/ball-photo.mjs
 */
import { readFileSync } from "node:fs";
import { drawPhoto } from "../src/modules/evening-art.js";

let fails = 0;
const check = (name, ok, detail) => (console.log((ok ? "PASS " : "FAIL ") + name + (ok ? "" : " " + JSON.stringify(detail))), ok || fails++);
// a canvas that accepts every call and records the round discs drawn
const arcs = [];
const fake = new Proxy({}, {
  get: (t, k) => (k === "arc" ? (...a) => arcs.push(a) : k === "createLinearGradient" ? () => ({ addColorStop() {} }) : k === "measureText" ? () => ({ width: 10 }) : t[k] !== undefined ? t[k] : () => {}),
  set: (t, k, v) => ((t[k] = v), true),
});
const balls = [];
const box = { x: 100, y: 50, w: 160, h: 120 };
drawPhoto(fake, "ball", box.x, box.y, box.w, box.h, () => {}, 0, (c, x, y, k) => balls.push({ x, y, k }));
check("the ball photo draws the game's own ball, once, inside the photo, at about the old size", balls.length === 1 && balls[0].x > box.x && balls[0].x < box.x + box.w && balls[0].y > box.y && balls[0].y < box.y + box.h && Math.abs(balls[0].k * 20 - box.h * 0.1) < 0.01, balls);
const src = readFileSync(new URL("../src/modules/evening.js", import.meta.url), "utf8");
check("the gallery hands the game's ball drawing to the photos (evening.js)", /drawPhoto\([^\n]*E\(\)\.ball\.drawOn/.test(src));
const cut = readFileSync(new URL("../src/modules/cutaway.js", import.meta.url), "utf8");
check("cutaway.js draws no stand-in Squatch (no squatch drawing in it)", !/drawSquatch|squatchHead|drawL2Ball/.test(cut));
if (fails) (console.log(`Failed: ${fails}`), process.exit(1));
console.log("ball-photo checks passed");
