/**
 * Chapter 3's temple, played as one piece (pieces/temple.html, src/modules/ch3-temple.js), with real touch taps at
 * 390x844, the way a phone plays it:
 *   - nothing moves on by itself: each step waits for its tap (the line, HIDE, SING, each mirror, each line of the talk, EXIT),
 *   - SING sends the rovers away from the mirrors (they roll over to the echo spot to listen),
 *   - Mops turns the first mirror, then the second, and the sunlight opens the door,
 *   - a rover that is not listening sees Mops at a mirror: its cone is drawn red over him, the old shoo lines play, and the
 *     same step starts again (Mops back by the way in, rovers home); then it can be won,
 *   - SKIP closes the piece and the story still plays the temple's lines (the star map, the song talk), then goes on,
 *   - the story goes on to the next beat (back on the pad, where the ramp piece opens: pieces/ramp.html, tests/ch3-ramp.mjs),
 *   - every word the piece draws is a line the old temple room already had, word for word,
 *   - every tap target is at least 44 px, and no yellow shows while there is nothing to tap.
 *   node tests/ch3-temple.mjs
 */
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { startGame, root, sleep } from "./game-page.mjs";

const g = await startGame({ port: 9185, name: "ch3-temple" });
const PHONE = { width: 390, height: 844 };
const touch = async (page) => page.setViewport({ ...PHONE, deviceScaleFactor: 1, isMobile: true, hasTouch: true });

// Every word the old temple room put on screen (src/game/30-ch3.js before the piece, its spots' "VERB · thing" and the
// goal chips), plus the buttons and labels the other pieces already use. Read from git so the list cannot drift.
let oldTemple = "";
try {
  oldTemple = execFileSync("git", ["show", "4e57787b:src/game/30-ch3.js"], { cwd: root, encoding: "utf8" });
} catch (e) {}
const APPROVED = [
  "Echo spot's over there.",
  "HANDS OFF THE MIRRORS, GOAT.", "Just... dusting.", "Back. Out.",
  "They're... WALTZING?!", "One-two-three, one-two-three.",
  "SINGING WELCOME?!", '"Singing welcome." Huh.',
  "My map! You two are something.",
  "Sasquatches on Mars? Sure, they buy all my pretzels.", "A whole family. Like ME. Singing out loud!",
  "Will you still sing our song there?", "Maybe. They'll have their own songs.", "...",
  "Ship leaves at sunset.", "...Huh. Look at that.",
  "Squatch: hide in the echo spot", "Squatch: sing the rovers away from the mirrors", "Mops: turn the first mirror", "Mops: turn the second mirror", "Mops: go out the temple door",
];
const LABELS = ["HIDE · echo spot", "SING · song", "TURN · mirror", "EXIT · temple", "NO SINGING", "SINGING", "WELCOME", "PHOBOS", "MARS"];
const CHROME = ["NEXT", "SKIP", "Squatch", "Mops", "Zip", "Rover", "!", "♪", "Z"];
const oldHas = (t) => {
  if (!oldTemple) return true;
  if (oldTemple.includes(t)) return true;
  const [verb, thing] = t.split(" · ");
  return !!thing && oldTemple.includes(`"${verb}"`) && oldTemple.includes(`"${thing}"`);
};
g.check("the approved list is the old temple's own words (read from the old file)", !!oldTemple && APPROVED.concat(LABELS.slice(0, 7)).every(oldHas), APPROVED.concat(LABELS.slice(0, 7)).filter((t) => !oldHas(t)));
const ALLOWED = APPROVED.concat(LABELS, CHROME);
// A drawn string is fine when it is one of the allowed lines, or a piece of one cut where a bubble wraps (at spaces).
const allowedText = (t) => ALLOWED.some((a) => a === t || (` ${a} `).includes(` ${t} `));

// Records every string the temple page draws (only that frame's document).
const spyText = (page) =>
  page.evaluateOnNewDocument(() => {
    if (!/\/pieces\/temple\.html/.test(location.pathname)) return;
    const seen = (window.top.__templeText = window.top.__templeText || []);
    const orig = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function (t, ...r) {
      try {
        const s = String(t);
        if (!seen.includes(s)) seen.push(s);
      } catch (e) {}
      return orig.call(this, t, ...r);
    };
  });

const tp = (page, expr) => page.evaluate(new Function(`const f = document.getElementById("ssq-piece"); const a = f && f.title === "temple" && f.contentWindow && f.contentWindow.__tp; return (${expr});`));
const pieceNow = (page) => page.evaluate(() => { const f = document.getElementById("ssq-piece"); return f ? f.title : ""; });
async function waitFor(page, expr, ms = 8000) {
  for (let t = 0; t < ms; t += 50) {
    if (await tp(page, expr)) return true;
    await sleep(50);
  }
  return false;
}
// A real touch on the middle of a target the piece reports (a NEXT, a thing to tap, SKIP).
async function tap(page, id) {
  const r = await tp(page, `a && a.rects()[${JSON.stringify(id)}]`);
  if (!r) return false;
  await page.touchscreen.tap(r.x + r.w / 2, r.y + r.h / 2);
  await sleep(60);
  return true;
}
async function openTemple(beforeGoto) {
  const run = await g.open("?scene=P3", PHONE, async (page) => { await touch(page); beforeGoto && (await beforeGoto(page)); });
  const up = await (async () => { for (let i = 0; i < 100; i++) { if ((await pieceNow(run.page)) === "temple" && (await tp(run.page, "a && a.U.frame > 2"))) return true; await sleep(100); } return false; })();
  return { ...run, up };
}
// Yellow pixels (the go-here gold, #ffcf33) in the piece's canvas right now.
const yellowCount = (page) =>
  tp(page, `(() => { const c = f.contentDocument.querySelector("canvas"); const d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d.length; i += 16) if (Math.abs(d[i] - 255) < 14 && Math.abs(d[i + 1] - 207) < 18 && Math.abs(d[i + 2] - 51) < 30) n++; return n; })()`);

// ---------- 1. A clean run: each step waits for its tap; SING, the mirrors, the door, the talk, out; the story goes on ----------
{
  const { ctx, page, errors, up } = await openTemple(spyText);
  g.check("the temple opens as a piece from the story (?scene=P3)", up);
  const steps = [];
  const stepNow = () => tp(page, "a.S.step");
  // the first line waits
  await sleep(1500);
  g.check("Mops's first line waits for NEXT (1.5 s later it is still up)", (await stepNow()) === "arrive" && (await tp(page, "a.core.lineUp() && a.core.lineUp().text")) === "Echo spot's over there.");
  g.check("no yellow while a line is up and there is nothing to tap", (await yellowCount(page)) === 0, await yellowCount(page));
  const rects = await tp(page, "a.rects()");
  g.check("NEXT and SKIP are at least 44 px", ["next", "skip"].every((k) => rects[k] && rects[k].w >= 44 && rects[k].h >= 44), rects);
  await tap(page, "next");
  await sleep(1200);
  g.check("after NEXT the echo spot is the goal, and Squatch does not hide by himself", (await stepNow()) === "hide" && (await tp(page, "a.core.goal()")) === "hide" && !(await tp(page, "a.S.sq.hidden")));
  g.check("the goal shows yellow (its band and label)", (await yellowCount(page)) > 50);
  // the sign: one tap wobbles, a double tap wipes it (a funny find)
  const sr = await tp(page, "a.rects().sign");
  await page.touchscreen.tap(sr.x + sr.w / 2, sr.y + sr.h / 2);
  await sleep(500);
  g.check("one tap on the sign only wobbles it", !(await tp(page, "a.S.signWiped")));
  await page.touchscreen.tap(sr.x + sr.w / 2, sr.y + sr.h / 2);
  await sleep(90);
  await page.touchscreen.tap(sr.x + sr.w / 2, sr.y + sr.h / 2);
  await sleep(200);
  g.check("a double tap wipes the sign and Squatch whispers its line", (await tp(page, "a.S.signWiped")) && (await tp(page, "a.core.lineUp() && a.core.lineUp().text")) === "SINGING WELCOME?!");
  await tap(page, "next");
  const allRects = await tp(page, "a.rects()");
  g.check("every tap target is at least 44 px (HIDE, sign)", Object.values(allRects).every((r) => r.w >= 44 && r.h >= 44), allRects);
  await tap(page, "hide");
  g.check("HIDE · echo spot: he walks in and only his eyes show", await waitFor(page, "a.S.sq.hidden && a.S.step === 'sing'"));
  await sleep(1500);
  g.check("then SING is the goal, and the rovers stay on guard until he sings", (await tp(page, "a.core.goal()")) === "sing" && (await tp(page, "a.S.rov.every((r) => r.state === 'guard')")) && (await tp(page, "a.S.song")) === 0);
  const home = await tp(page, "a.S.rov.map((r) => [r.x, r.y])");
  await tap(page, "sing");
  await sleep(1800);
  const away = await tp(page, "a.S.rov.map((r) => [r.x, r.y, r.state])");
  g.check("SING sends the rovers away from the mirrors, over to the echo spot", away.every((r, i) => r[2] === "listen" && r[0] < home[i][0] - 40), { home, away });
  g.check("while they listen, the first mirror is the goal", (await tp(page, "a.core.goal()")) === "m1");
  await tap(page, "m1");
  g.check("TURN · mirror: Mops turns the first mirror", await waitFor(page, "a.S.m1", 5000));
  g.check("then the second mirror is the goal", (await tp(page, "a.core.goal()")) === "m2");
  await tap(page, "m2");
  g.check("TURN · mirror: Mops turns the second mirror and the door opens", await waitFor(page, "a.S.m2 && a.S.doorOpen >= 1", 6000));
  g.check("no shoo in a quick run", (await tp(page, "a.S.catches")) === 0);
  // the talk: one line at a time, each waits
  const talk = [], room = {};
  for (let i = 0; i < 60 && (await tp(page, "a.S.step")) === "door"; i++) {
    const l = await tp(page, "a.core.lineUp() && [a.core.lineUp().who, a.core.lineUp().text]");
    if (l) {
      talk.push(l);
      room[l[1]] = await tp(page, "({ zip: a.S.zip.on, rovers: a.S.rov.filter((r) => !r.gone).length, sq: [a.S.sq.x, a.S.sq.y], sqHidden: a.S.sq.hidden, mo: [a.S.mo.x, a.S.mo.y] })");
      await sleep(700);
      const still = await tp(page, "a.core.lineUp() && a.core.lineUp().text");
      if (still !== l[1]) { talk.push(["MOVED ON BY ITSELF", l[1]]); break; }
      await tap(page, "next");
    }
    await sleep(250);
  }
  const want = [["zip", "My map! You two are something."], ["card", "starmap"], ["zip", "Sasquatches on Mars? Sure, they buy all my pretzels."], ["zip", "Ship leaves at sunset."], ["sq", "A whole family. Like ME. Singing out loud!"], ["mops", "Will you still sing our song there?"], ["sq", "Maybe. They'll have their own songs."], ["mops", "..."]];
  g.check("the door talk: Zip, his star map, then (Zip and the rovers gone) the song talk, in order, each waiting for NEXT", JSON.stringify(talk) === JSON.stringify(want), talk);
  g.check("\"Squatch, stay hid. Someone's coming.\" is gone", !talk.some((l) => /stay hid/.test(l[1])));
  const beside = (r) => !r.sqHidden && Math.abs(r.sq[0] - r.mo[0]) >= 60 && Math.abs(r.sq[1] - r.mo[1]) <= 12;
  g.check("when Zip talks, Squatch has stepped out of the arch and stands beside Mops, a body-width and more apart", ["My map! You two are something.", "Ship leaves at sunset."].every((t) => room[t] && beside(room[t])), room);
  g.check("the three song lines (and the last \"...\") are said side by side with nobody else in the room: no Zip, no rovers", ["A whole family. Like ME. Singing out loud!", "Will you still sing our song there?", "Maybe. They'll have their own songs.", "..."].every((t) => room[t] && !room[t].zip && room[t].rovers === 0 && beside(room[t])), room);
  g.check("after the talk Zip and the rovers leave, and EXIT · temple is the goal", await waitFor(page, "a.S.step === 'exit' && a.core.goal() === 'exit'", 6000));
  await tap(page, "exit");
  let back = null;
  for (let i = 0; i < 80 && !back; i++) {
    await sleep(100);
    if ((await pieceNow(page)) !== "temple") back = await page.evaluate(() => { const ss = window.__ss; for (let k = 0; k < 6; k++) ss.tick(0.05); const n = ss.op; const f = document.getElementById("ssq-piece"); return { scene: n.scene, phase: ss.ch3.phase, piece: f ? f.title : "", found: [...n.found] }; });
  }
  g.check("EXIT · temple: the piece closes and the story goes on to the pad, where the ramp piece opens", !!back && back.scene === "P4" && back.piece === "ramp", back);
  g.check("the story keeps the finds and the clean-temple star (sign, sneak-p3)", !!back && back.found.includes("sign") && back.found.includes("sneak-p3"), back);
  const drawn = await page.evaluate(() => window.__templeText || []);
  const odd = drawn.filter((t) => t.trim() && !allowedText(t));
  g.check("every word the piece drew is an approved line from the old temple (or a button or label already in the game)", drawn.length > 10 && odd.length === 0, odd);
  g.check("clean run: no page errors", errors.length === 0, errors);
  await ctx.close();
}

// ---------- 2. A shoo, then the same step again ----------
{
  const { ctx, page, errors, up } = await openTemple();
  g.check("retry run: the temple opens", up);
  await tap(page, "next");
  await waitFor(page, "a.core.goal() === 'hide'");
  await tap(page, "hide");
  await waitFor(page, "a.S.step === 'sing'");
  // Mops goes for the first mirror without a song: the rover there is on guard and its cone covers the mirror
  await tap(page, "m1");
  const seen = await waitFor(page, "a.core.lineUp() && a.core.lineUp().text === 'HANDS OFF THE MIRRORS, GOAT.'", 6000);
  const cause = await tp(page, "(() => { const r = a.S.rov.find((o) => o.alert > 0); return r ? { rover: r.state, mops: [Math.round(a.S.mo.x), Math.round(a.S.mo.y)] } : null; })()");
  g.check("a rover that is not listening sees Mops at the mirror: the shoo line, and the rover is marked (its cone turns red)", seen && !!cause, cause);
  const shoo = [];
  for (let i = 0; i < 6; i++) {
    const t = await tp(page, "a.core.lineUp() && a.core.lineUp().text");
    if (!t) break;
    shoo.push(t);
    await tap(page, "next");
    await sleep(150);
  }
  g.check("the shoo is the old temple's three lines", JSON.stringify(shoo) === JSON.stringify(["HANDS OFF THE MIRRORS, GOAT.", "Just... dusting.", "Back. Out."]), shoo);
  const after = await tp(page, "({ step: a.S.step, mo: [a.S.mo.x, a.S.mo.y], start: [" + "a.S.mo.x === 330 && a.S.mo.y === 552" + "], home: a.S.rov.every((r) => r.state === 'guard' && r.x === r.home.x), catches: a.S.catches, hidden: a.S.sq.hidden, goal: a.core.goal() })");
  g.check("the same step starts again: Mops back by the way in, rovers home, Squatch still hidden, SING is the goal", after.step === "sing" && after.start[0] && after.home && after.hidden && after.goal === "sing" && after.catches === 1, after);
  await tap(page, "sing");
  await sleep(1500);
  await tap(page, "m1");
  await waitFor(page, "a.S.m1", 5000);
  await tap(page, "m2");
  g.check("after the retry the step can be won (the door opens)", await waitFor(page, "a.S.doorOpen >= 1", 6000));
  // SKIP from the middle of the talk: the story plays the talk itself
  await tap(page, "skip");
  await sleep(300);
  const lines = new Set();
  let end = null;
  for (let i = 0; i < 120 && !end; i++) {
    const s = await page.evaluate(() => { const ss = window.__ss, n = ss.op; for (let k = 0; k < 4; k++) ss.tick(0.05); return { piece: !!document.getElementById("ssq-piece"), scene: n.scene, text: n.cur && n.cur.b ? n.cur.b.text : "", caught: ss.ch3.caught }; });
    s.text && lines.add(s.text);
    if (s.scene === "P4") end = s;
    else { await page.keyboard.press("Enter"); await sleep(30); }
  }
  g.check("SKIP closes the piece; the story plays the temple's lines (star map, song talk) and goes on to the pad", !!end && lines.has("My map! You two are something.") && lines.has("Will you still sing our song there?") && end.scene === "P4", { end, lines: [...lines] });
  g.check("a SKIP after a shoo still counts that shoo as a catch (the never-caught bonus stays honest)", !!end && end.caught === 1, end);
  g.check("retry run: no page errors", errors.length === 0, errors);
  await ctx.close();
}

// ---------- 3. SKIP right away, and the beat is registered ----------
{
  const { ctx, page, errors, up } = await openTemple();
  g.check("skip run: the temple opens", up);
  g.check("the beat is registered as ch3-temple and the piece is in the host's list", await page.evaluate(() => !!window.SSQ.beat("ch3-temple")));
  await tap(page, "skip");
  await sleep(300);
  const after = await page.evaluate(() => { const n = window.__ss.op; return { piece: !!document.getElementById("ssq-piece"), scene: n.scene, text: n.cur && n.cur.b ? n.cur.b.text : "", q: n.q.length }; });
  g.check("SKIP at once: the piece closes and the story's own temple lines start (Zip's line first)", !after.piece && after.scene === "P3" && (after.text === "My map! You two are something." || after.q > 0), after);
  g.check("skip run: no page errors", errors.length === 0, errors);
  await ctx.close();
}

// ---------- 4. The old temple room is gone from src/game ----------
{
  // (2026-12-12) 30-ch3.js is gone: Chapter 3's block is the end of 25-capture.js, from its "Chapter 3, Phobos" comment.
  const src = (() => { const all = readFileSync(join(root, "src", "game", "25-capture.js"), "utf8"); return all.slice(all.indexOf("// Chapter 3, Phobos (scenes P0 to P4)")); })();
  g.check("the old temple room's code is gone (no b6 room, no mirror spots, no rover listening rule)", !/function b6\(/.test(src) && !/id: "m1"/.test(src) && !/id: "alcove"/.test(src) && !/function n6\(/.test(src) && !/function q6\(/.test(src));
  g.check("the old scene opens the temple beat with a fallback", /window\.SSQ\.beat\("ch3-temple"\)/.test(src) && /if \(!\(b && b\.open\(done\)\)\) lines\(\);/.test(src));
}
await g.finish("ch3-temple");
