/**
 * Chapter 4's van and house, played as two pieces (pieces/ch4-slip.html with src/modules/ch4-slip.js, and
 * pieces/ch4-house.html with src/modules/ch4-house.js), with real touch taps at 390x844, the way a phone plays it:
 *   - from the stand's end the story opens the van piece, then the house piece, then goes on to the port (Step 9),
 *   - nothing moves on by itself: every line and picture waits for NEXT; each of the three mops, the look under the
 *     seat, the roll, the door and the Guardian Box wait for their tap,
 *   - Mops's walk out is the one stretch with nothing to tap: it has no words, lasts a few seconds, and ends on the
 *     empty van, which then waits for NEXT,
 *   - the lines are the old van's and house's, in order, word for word (read from git), and the slip, the empty frame
 *     and the Guardian Box drawing are the old pictures, drawn by the game,
 *   - the house light is a delivery ship's headlights going past the window (Brian, 2026-12-12), never a searchlight: it
 *     washes over him and nothing happens, and it is never yellow,
 *   - the slip Mops finds is Chapter 1's own pink order sheet, drawn by Chapter 1's function (drawPinkSheet), not a copy,
 *   - the room is Zip's ship hold (the trip's room), not the van: the words and the drawing say "ship",
 *   - the air freshener and the photo secrets still work,
 *   - SKIP closes either piece; the story then shows what was not yet seen, so nothing is lost,
 *   - ↺ while the story is between the pieces opens the van piece again (the restart checkpoint),
 *   - every tap target is at least 44 px, no yellow shows while a line is up, and a label never covers anyone,
 *   - the old van and inside-room code is gone from src/game.
 *   node tests/ch4-house.mjs     (SSQ_SHOTS=<folder> also saves a still of each step at 2x)
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { startGame, root, sleep } from "./game-page.mjs";

const g = await startGame({ port: 9198, name: "ch4-house" });
const PHONE = { width: 390, height: 844 };
const SHOTS = process.env.SSQ_SHOTS || "";
SHOTS && mkdirSync(SHOTS, { recursive: true });
const touch = async (page) => page.setViewport({ ...PHONE, deviceScaleFactor: SHOTS ? 2 : 1, isMobile: true, hasTouch: true });
let shotN = 0;
const shot = async (page, name) => { if (!SHOTS) return; shotN++; await page.screenshot({ path: join(SHOTS, `${String(shotN).padStart(2, "0")}-${name}.png`), type: "png" }); };

// The old van and house, before the pieces (the stand's branch head, 632004d6), read from git so the lists cannot drift.
const OLD_REF = "632004d6";
const old4 = (() => { try { return execFileSync("git", ["show", `${OLD_REF}:src/game/40-ch4.js`], { cwd: root, encoding: "utf8" }); } catch (e) { return ""; } })();
const VAN = [
  ["mops", "Old habits."],
  ["mops", "His Guardian Box. Something fell out."],
  ["panel", "slip4"],
  ["mops", "...That's his paw."],
  ["mops", "He ordered them. To replace me."],
];
const HOUSE = [
  ["mom", "Eat up, Harry! Three dozen pretzels, and {family} forever."],
  ["sq", "It FIZZED! Mops, it..."],                       // new (outline, Brian 2026-12-13: "yes to all five")
  ["sq", "...Mops?"],                                     // new
  ["dad", "Sweetie? Sasquatches never hide!"],
  ["sq", "But Rule #1... The Guardians said stay hidden."],
  ["sq", "You sent them, right?"],
  ["mom", "Sweetie, we didn't know where you were."],
  ["sq", "...Then who were the Guardians?"],
  ["mom", "Brave Sasquatches stay hidden. \u2014 The Guardians"], // a Guardian note, word for word (home-morning-lines.js note-words)
  ["mom", "Somebody loved you very much."],               // new
  ["sq", "Mops wrote them. All of them."],                // new
  ["panel", "gbox4"],
  ["sq", "Big, furry... and a goat."],
  ["sq", "Mops? ...Mops?"],
  ["panel", "slip4"],
  ["sq", "He found it."],
  ["sq", "Mops."],
];
const NEW_HOUSE = ["It FIZZED! Mops, it...", "...Mops?", "Brave Sasquatches stay hidden. \u2014 The Guardians", "Somebody loved you very much.", "Mops wrote them. All of them."];
const PINE = ["mops", '"Pine-ish." Smells like raccoon.'];
const PHOTO = ["sq", "They saved me a spot."];
const esc = (t) => t.replace(/"/g, "'");
const oldHas = (t) => t.split(/\{family\}/).every((part) => !part.trim() || old4.includes(part) || old4.includes(esc(part)));
const LINES = VAN.concat(HOUSE).filter(([w, t]) => w !== "panel" && !NEW_HOUSE.includes(t)).concat([PINE, PHOTO]);
const noteWords = (() => { try { return readFileSync(join(root, "src/modules/home-morning-lines.js"), "utf8"); } catch (e) { return ""; } })();
g.check("the note Mom reads is an existing Guardian note, word for word (home-morning-lines.js note-words)", noteWords.includes("Brave Sasquatches stay hidden.") && noteWords.includes("\u2014 The Guardians") || noteWords.includes("— The Guardians"));
g.check("the van's and house's lines are in the old code, in this order (read from git)", !!old4 && LINES.every(([, t]) => oldHas(t)), LINES.filter(([, t]) => !oldHas(t)));
const order = (list) => list.filter(([w]) => w !== "panel").map(([, t]) => old4.indexOf('"' + t.split("{family}")[0]));
g.check("(and in the old order)", [order(VAN), order(HOUSE.slice(0, 1).concat(HOUSE.slice(3, 8)))].every((o) => o.every((v, i) => v > 0 && (i === 0 || v > o[i - 1]))), [order(VAN), order(HOUSE)]);
const NEW_LABELS = ["EAT · cake"]; // every must-do step has its outline and its label (2026-12-23)
const LABELS = ["MOP · floor", "LOOK · under the seat", "ROLL · ball", "EXIT · door", "GRAB · Guardian Box"];
const CHIPS = ["Mops: look under the seat", "Squatch: look under the seat"]; // the three chips with changed words are off screen (PROPOSED only, in the PR)
const NEW_CHIPS = [];
const SIGNS = ["PINE-ISH", "HARRY"];
// the old pictures' words (slip4, photo4, the Guardian Box drawing and its "+ MOPS!"), drawn by the game itself
const PICTURE = ["G" /* the letter on Chapter 1's Guardian Box */, "ORDER MORE ROBOTS", "(saved for)", "HARRY", "+ MOPS!", "MY GARDIANS", "MY GARDIAN", "S", "by Squatch age 6", "Happy birthday, Squatch!", "Eat your veggies.", "Brave Sasquatches", "stay hidden.", "\u2014 The Guardians"];
const oldSign = (t) => old4.includes(`"${t}"`) || (t.includes(" · ") && t.split(" · ").every((p) => old4.includes(`"${p}"`)));
g.check("every label, chip and sign the pieces draw is in the old code (read from git), apart from the three chips with one word swapped", LABELS.concat(CHIPS.filter((c) => !NEW_CHIPS.includes(c)), SIGNS).every(oldSign), LABELS.concat(CHIPS, SIGNS).filter((t) => !NEW_CHIPS.includes(t) && !oldSign(t)));
const CHROME = ["NEXT", "SKIP \u00b7 scene", "Squatch", "Mops", "Mom", "Dad"];

const spyText = (page) =>
  page.evaluateOnNewDocument(() => {
    if (!/\/pieces\/ch4-(slip|house)\.html/.test(location.pathname)) return;
    const seen = (window.top.__vhText = window.top.__vhText || []);
    const orig = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function (t, ...r) {
      try { const s = String(t); if (!seen.includes(s)) seen.push(s); } catch (e) {}
      return orig.call(this, t, ...r);
    };
  });
// `a` is the piece's test handle (__vn in the van, __hs in the house).
const pc = (page, expr) => page.evaluate(new Function(`const f = document.getElementById("ssq-piece"); const w = f && f.contentWindow; const a = w && (f.title === "ch4-slip" ? w.__vn : f.title === "ch4-house" ? w.__hs : null); return (${expr});`));
const pieceNow = (page) => page.evaluate(() => { const f = document.getElementById("ssq-piece"); return f ? f.title : ""; });
async function waitFor(page, expr, ms = 8000) { for (let t = 0; t < ms; t += 50) { if (await pc(page, expr)) return true; await sleep(50); } return false; }
async function waitPiece(page, id, ms = 10000) { for (let t = 0; t < ms; t += 100) { if ((await pieceNow(page)) === id && (await pc(page, "a && a.U.frame > 2"))) return true; await sleep(100); } return false; }
async function waitGone(page, ms = 8000) { for (let t = 0; t < ms; t += 100) { if (!(await pieceNow(page))) return true; await sleep(100); } return false; }
async function tap(page, id, i = 0) {
  if (id === "skip") await waitFor(page, "a && a.U.buttons.some((b) => b.id === 'skip')", 6000); // (the game's SKIP comes up 3 seconds into a scene: tests/scene-skip.mjs)
  const r = await pc(page, `a && a.U.${id === "next" || id === "skip" ? "buttons.find((b) => b.id === " + JSON.stringify(id) + ")" : "targets[" + JSON.stringify(id) + "] && a.U.targets[" + JSON.stringify(id) + "][" + i + "]"}`);
  if (!r) return false;
  await page.touchscreen.tap(r.x + r.w / 2, r.y + r.h / 2);
  await sleep(60);
  return true;
}
const yellowCount = (page) =>
  pc(page, `(() => { const c = f.contentDocument.querySelector("canvas"); const d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d.length; i += 16) if (Math.abs(d[i] - 255) < 14 && Math.abs(d[i + 1] - 207) < 18 && Math.abs(d[i + 2] - 51) < 30) n++; return n; })()`);
const labelHits = (page) => pc(page, `(() => { const L = a.labels(), K = a.keepClear(); let n = 0; for (const id in L) for (const b of K) { const l = L[id]; const w = Math.min(l.x + l.w, b.x + b.w) - Math.max(l.x, b.x), h = Math.min(l.y + l.h, b.y + b.h) - Math.max(l.y, b.y); if (w > 0 && h > 0) n++; } return { n, labels: Object.keys(L).length }; })()`);
// How tall each main character is drawn, as a share of the screen's height (Dec 12: Squatch, Mops and the family were 7 to 9
// percent, a lot of empty room; the stand's and the reunion's cast read well at 12 percent and more). The piece's drawers are
// wrapped to note each call; each call is then redrawn alone on a scratch canvas and its pixels measured. A ball is not measured.
const MIN_SHARE = 0.12;
async function castShares(page) {
  await pc(page, `(() => { if (!w.__hooked) { w.__hooked = 1; for (const nm of ["drawSquatch", "drawMops"]) { const o = w[nm]; w["__o" + nm] = o; w[nm] = function (ctx, x, y, size, mood) { w.__calls.push({ nm, size, mood: String(mood || "") }); return o.apply(this, arguments); }; } } w.__calls = []; })()`);
  await sleep(150);
  return pc(page, `(() => { const seen = new Map(); for (const c of w.__calls) seen.set(c.nm + c.size.toFixed(1), c); const out = [];
    for (const c of seen.values()) { if (/ball/.test(c.mood)) continue; const cv = document.createElement("canvas"); cv.width = 700; cv.height = 700; const x = cv.getContext("2d"); w["__o" + c.nm](x, 350, 600, c.size, c.mood); const d = x.getImageData(0, 0, 700, 700).data; let t = 700, b = -1; for (let j = 0; j < 700; j++) for (let i = 0; i < 700; i++) if (d[(j * 700 + i) * 4 + 3] > 20) { if (j < t) t = j; if (j > b) b = j; } out.push({ who: c.nm, size: Math.round(c.size), share: +(((b - t + 1) / window.innerHeight)).toFixed(3) }); }
    return out; })()`);
}
const lineUp = (page) => pc(page, "a.core.lineUp() && [a.core.lineUp().who, a.core.lineUp().text]");
const panelUp = (page) => pc(page, "a.S.panel");
// Read one line or picture: it must still be up after a wait (never moves on by itself), then NEXT.
async function readOne(page, wait = 600, name) {
  const p = await panelUp(page);
  const l = p ? ["panel", p] : await lineUp(page);
  if (!l) return null;
  await sleep(wait);
  const p2 = await panelUp(page), l2 = p2 ? ["panel", p2] : await lineUp(page);
  name && (await shot(page, name));
  await tap(page, "next");
  await sleep(220);
  return l2 && l2[1] === l[1] ? l : ["MOVED ON BY ITSELF", l[1]];
}
async function tapBig(page) {
  const r = await page.evaluate(() => { const b = document.querySelector('[role="button"]'); if (!b) return null; const q = b.getBoundingClientRect(); return { x: q.x + q.width / 2, y: q.y + q.height / 2 }; });
  if (r) await page.touchscreen.tap(r.x, r.y);
  return r;
}
const storyNow = (page) => page.evaluate(() => { const c = window.__ss.op.cur; return c ? (c.b ? c.b.text : c.k === "panel" ? "panel:" + c.id : "") : ""; });
const targetsOk = (page) => pc(page, "Object.values(a.rects()).every((r) => r.w >= 44 && r.h >= 44)");
async function openAt(scene, beforeGoto) {
  const run = await g.open("?ch=4", PHONE, async (page) => { await touch(page); beforeGoto && (await beforeGoto(page)); });
  const { page } = run;
  await sleep(1500);
  await page.evaluate((scene) => {
    const ss = window.__ss, n = ss.op;
    ss.op.q = []; ss.op.cur = null;
    ss.ch4Start(); n.found.add("sneak-m1");
    window.__starsBefore = n.stars;
    ss[scene]();
  }, scene);
  const family = await page.evaluate(() => window.SSQ.snack("family"));
  const fill = (list) => list.map(([w, t]) => [w, t.replace("{family}", family)]);
  return { ...run, family, van: fill(VAN), house: fill(HOUSE) };
}

// ---------- 1. From the stand's end, through the van and the house, to the port ----------
{
  const { ctx, page, errors, family, van, house } = await openAt("sceneM2", spyText);
  g.check("(the stand's piece is up)", await (async () => { for (let i = 0; i < 100; i++) { if ((await pieceNow(page)) === "ch4-stand" && (await page.evaluate(() => { const f = document.getElementById("ssq-piece"); return !!(f && f.contentWindow && f.contentWindow.__st); }))) return true; await sleep(100); } return false; })());
  await page.evaluate(() => { const w = document.getElementById("ssq-piece").contentWindow; w.__st.S.heard = 13; w.__st.S.t = Math.max(w.__st.S.t, 3); /* (SKIP is up 3 s in: the test moves the scene's clock there) */ w.__st.click("skip"); });
  g.check("at the stand's end the story opens the van piece", await waitPiece(page, "ch4-slip"));
  await shot(page, "van-mops-comes-in");
  const got = [];
  g.check("Mops walks in and waits: the floor is the goal, and nothing is mopped by itself", await waitFor(page, "a.S.step === 'mop' && !a.S.mo.walk", 6000) && (await sleep(1500), await pc(page, "a.S.step === 'mop' && a.S.cleaned === 0 && a.core.goal() === 'dirt' && a.core.taps().includes('pine')")));
  g.check("the goal shows yellow (its band and label)", (await yellowCount(page)) > 50);
  { const c = await castShares(page); g.check(`Mops in the van is drawn at least ${MIN_SHARE * 100} percent of the screen tall`, c.length === 1 && c[0].who === "drawMops" && c[0].share >= MIN_SHARE, c); }
  await shot(page, "van-mop-goal");
  const hits = [await labelHits(page)];
  g.check("every tap target in the van is at least 44 px", await targetsOk(page), await pc(page, "a.rects()"));
  await tap(page, "pine");
  const pine = await readOne(page, 600, "van-pine-line");
  g.check("the air freshener flips (a funny find) and Mops says his old line", JSON.stringify(pine) === JSON.stringify(PINE), pine);
  const mops = [];
  for (let i = 0; i < 3; i++) {
    await tap(page, "dirt");
    const walking = await pc(page, "a.S.mo.walk || a.S.mopping >= 0");
    const twice = await pc(page, "a.click('dirt')");
    await waitFor(page, `a.S.cleaned === ${i + 1}`, 6000);
    i === 1 && (await shot(page, "van-mopping"));
    await sleep(700);
    mops.push([walking, twice, await pc(page, "a.S.cleaned + ':' + a.S.step")]);
  }
  g.check("MOP · floor three times: each tap is one mop (a tap while he walks or mops does nothing), and nothing moves on until the third", JSON.stringify(mops) === JSON.stringify([[true, false, "1:mop"], [true, false, "2:mop"], [true, false, "3:mopped"]]), mops);
  g.check("no yellow while a line is up and there is nothing to tap", (await yellowCount(page)) === 0, await yellowCount(page));
  got.push(await readOne(page, 600, "van-old-habits"));
  g.check("the Guardian Box shows under the seat once the floor is clean, and LOOK · under the seat is the goal (he does not look by himself)", (await sleep(1200), await pc(page, "a.S.step === 'seat' && a.S.peek && a.core.goal() === 'seat'")));
  hits.push(await labelHits(page));
  await shot(page, "van-look-goal");
  await tap(page, "seat");
  g.check("Mops walks to the seat and pulls the box out", await waitFor(page, "a.S.step === 'found' && a.S.boxUp", 6000));
  got.push(await readOne(page, 600, "van-something-fell-out"));
  got.push(await readOne(page, 900, "van-slip-picture"));
  got.push(await readOne(page, 600, "van-thats-his-paw"));
  got.push(await readOne(page, 600, "van-to-replace-me"));
  g.check("the van's lines and the slip picture are the old ones, in order, each waiting for NEXT", JSON.stringify(got) === JSON.stringify(van), got);
  // the walk out: no words, a few seconds, no NEXT until the empty van
  const t0 = Date.now(), seen = [];
  let nextAt = 0, midShot = false;
  for (let i = 0; i < 200; i++) {
    const s = await pc(page, "({ step: a.S.step, line: !!a.core.lineUp(), panel: a.S.panel, next: a.U.buttons.some((b) => b.id === 'next'), gone: a.S.mo.gone, x: a.S.mo.x })");
    seen.push(s);
    if (!midShot && s.step === "walkoff" && s.x > 320) { midShot = true; await shot(page, "van-mops-walks-out"); }
    if (s.next) { nextAt = Date.now() - t0; break; }
    await sleep(50);
  }
  await shot(page, "van-empty");
  g.check("Mops walks out with no words: no line, no picture and no NEXT while he goes", seen.slice(0, -1).every((s) => !s.line && !s.panel && !s.next) && seen.some((s) => s.step === "walkoff") && seen[seen.length - 1].gone, seen.filter((s, i) => i % 10 === 0));
  g.check("the walk out lasts a few seconds (3 to 8), then the empty van waits for NEXT", nextAt >= 3000 && nextAt <= 8000, nextAt);
  g.check("(the empty van does not move on by itself)", (await sleep(1500), await pc(page, "a.S.step === 'empty' && !a.S.ending")));
  await tap(page, "next");
  g.check("then the house piece opens", await waitPiece(page, "ch4-house"));
  await shot(page, "house-squatch-comes-in");
  const hgot = [];
  g.check("Squatch walks in, Mom speaks (the old line)", await waitFor(page, "a.S.step === 'talk' && !!a.core.lineUp()", 6000));
  hgot.push(await readOne(page, 600, "house-eat-up"));
  // THE CAKE (Brian, 2026-12-13: the cake should be eaten inside and should fizz, not outside): right after Mom's "Eat up, Harry!"
  g.check("after Mom's line the family's cake on the table is the goal, with its yellow band and its label EAT · cake; the headlights wait", (await waitFor(page, "a.S.step === 'cake' && a.S.cake === 'plate' && a.core.goal() === 'cake' && !!a.labels().cake && !!a.U.targets.cake && a.S.beam < 0", 4000)) && (await yellowCount(page)) > 30);
  g.check("(it does not eat itself: still on the plate 1.5 s later)", (await sleep(1500), await pc(page, "a.S.cake === 'plate' && a.S.step === 'cake' && !a.S.ate")));
  g.check("the cake's tap target is at least 44 px and sits on the table", await pc(page, "(() => { const r = a.rects().cake, t = a.D.table, k = a.U.k; return !!r && r.w >= 44 && r.h >= 44 && r.x >= a.U.ox + t.x * k - 4 && r.x + r.w <= a.U.ox + (t.x + t.w) * k + 4 && r.y + r.h <= a.U.oy + (t.y + t.h + 10) * k; })()"));
  g.check("the cake's label covers nobody", await labelHits(page).then((h) => h.labels === 1 && h.n === 0));
  await shot(page, "house-cake-goal");
  const sq0 = await pc(page, "({ x: a.S.sq.x, y: a.S.sq.y })");
  await tap(page, "cake");
  g.check("tap the cake: Squatch walks to the table first (his normal walk), and the cake stays on the plate until he gets there", await waitFor(page, "a.S.cake === 'walk' && a.S.sq.walk", 2000) && (await sleep(700), await pc(page, "a.S.cake === 'walk' && !a.S.ate && a.held().ease === 0")));
  await shot(page, "house-cake-walking");
  g.check("he walks (not jumps) the whole way: his position changes smoothly and ends within reach of the table", await (async () => { const xs = []; for (let i = 0; i < 60 && (await pc(page, "a.S.cake === 'walk'")); i++) { xs.push(await pc(page, "Math.hypot(a.S.sq.x, a.S.sq.y)")); await sleep(100); } const steps = xs.slice(1).map((v, i) => Math.abs(v - xs[i])); return xs.length > 5 && Math.max(...steps) < 20; })());
  g.check("he lifts it only once he is at the table: then it fizzes", await waitFor(page, "a.S.cake === 'fizz' && a.S.ate", 6000));
  const fizzAt = Date.now();
  g.check("(he is within arm's reach of the plate when he lifts it: his chest is no further than his own height from it, and he stands beside the table, not on it)", await pc(page, "(() => { const z = 64 * 1.75, p = a.D.plate, t = a.D.table, d = Math.hypot(a.S.sq.x - p.x, (a.S.sq.y - 0.45 * z) - (p.y - 25)); return d <= z && a.S.sq.x - 0.3 * z >= t.x + t.w - 12; })()"), await pc(page, "({ sq: a.S.sq, plate: a.D.plate, table: a.D.table })"));
  g.check("(he did not start at the table: the cake would have jumped across the room)", Math.hypot((await pc(page, "a.S.sq.x")) - sq0.x, (await pc(page, "a.S.sq.y")) - sq0.y) > 100);
  // THE CAKE'S STAGING (coordinator, 2026-12-13): lifted UP beside his head and held about 0.6 s, then a bite, then the fizz
  g.check("he lifts the cake up and holds it beside his head for about 0.6 s", await waitFor(page, "a.held().phase === 'hold'", 3000));
  const holdAt = Date.now();
  await shot(page, "house-cake-hold-up");
  const hold = await pc(page, "a.held()");
  const hit = (A, B) => Math.min(A.x + A.w, B.x + B.w) - Math.max(A.x, B.x) > 0 && Math.min(A.y + A.h, B.y + B.h) - Math.max(A.y, B.y) > 0;
  g.check("at the hold-up frame the cake's box does not touch his eye box and is at least 60 percent of his head's width (about 70)", !hit(hold.box, hold.eyes) && hold.box.w >= 0.6 * hold.headW && hold.box.w <= 0.8 * hold.headW, hold);
  await waitFor(page, "a.held().phase !== 'hold'", 2000);
  g.check("(the hold lasts about 0.6 s)", Math.abs((Date.now() - holdAt) / 1000 - 0.6) < 0.45, (Date.now() - holdAt) / 1000);
  g.check("then a bite: the cake goes to his cheek side and a bite is gone from it, without covering his eyes", await waitFor(page, "a.held().phase === 'fizz' && a.held().bite === 1", 3000) && (await pc(page, "(() => { const h = a.held(); return !(h.box.x < h.eyes.x + h.eyes.w && h.box.x + h.box.w > h.eyes.x && h.box.y < h.eyes.y + h.eyes.h && h.box.y + h.box.h > h.eyes.y); })()")));
  await sleep(700);
  await shot(page, "house-cake-fizz");
  const frames = [];
  for (let i = 0; i < 14; i++) { frames.push(await pc(page, "({ b: a.fizz(), h: a.held(), phase: a.held().phase })")); await sleep(90); }
  const inside = (p, r) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
  g.check("during the fizz at most 12 bubbles are on screen, and no bubble centre lies inside the cake's box or his eye box", frames.every((f) => f.b.length <= 12 && f.b.every((p) => !inside(p, f.h.box) && !inside(p, f.h.eyes))) && frames.some((f) => f.b.length > 0), frames.filter((f) => f.b.some((p) => inside(p, f.h.box) || inside(p, f.h.eyes))).length);
  g.check("the bubbles go up and away from his face (they are all above the cake's top, in a narrow column)", frames.every((f) => f.b.every((p) => p.y < f.h.box.y && Math.abs(p.x - (f.h.box.x + f.h.box.w / 2)) < 40)));
  const fizzPix = await pc(page, `(() => { const c = f.contentDocument.querySelector("canvas"), x = c.getContext("2d"); const d = x.getImageData(0, 0, c.width, c.height).data; let w = 0, p = 0; for (let i = 0; i < d.length; i += 4) { if (d[i] > 250 && d[i + 1] > 250 && d[i + 2] > 250) w++; if (d[i] > 250 && Math.abs(d[i + 1] - 158) < 40 && Math.abs(d[i + 2] - 200) < 40 && d[i + 1] < 225) p++; } return { w, p }; })()`);
  g.check("while it fizzes, white bubbles and pink sparkles are drawn", fizzPix && fizzPix.w > 150 && fizzPix.p > 0, fizzPix);
  g.check("while it fizzes nothing else is asked (no goal, no line), and the headlights have not come yet", await pc(page, "a.S.cake === 'fizz' && a.core.goal() === null && !a.core.lineUp() && a.S.beam < 0"));
  g.check("(still fizzing: the whole cake is the tuned 4 s, not a blink)", await pc(page, "a.S.cake === 'fizz'"));
  g.check("when the fizz ends the cake is eaten and he says \"It FIZZED! Mops, it...\"", await waitFor(page, "a.S.step === 'fizzed' && a.S.cake === 'eaten' && !!a.core.lineUp()", 7000));
  const took = (Date.now() - fizzAt) / 1000, tuned = await pc(page, "({ f: a.T.fizzSeconds, c: a.T.calmSeconds })");
  g.check("the cake takes the tuned time (fizzSeconds 4: lift, hold, bite, fizz)", tuned.f === 4 && took >= tuned.f - 0.3 && took < tuned.f + 2.5, { took, tuned });
  hgot.push(await readOne(page, 600, "house-it-fizzed"));
  g.check("he turns toward the door (facing left) and then says \"...Mops?\"", await waitFor(page, "a.S.step === 'talkMops' && a.S.sq.f === -1 && !!a.core.lineUp()", 4000));
  hgot.push(await readOne(page, 600, "house-mops-question"));
  const roll = await waitFor(page, "a.S.step === 'roll' && a.S.cake === 'eaten' && a.S.beam >= 0 && a.core.goal() === 'roll'", 7000);
  g.check("then, after the quiet moment (calmSeconds 1.2), the ship's headlights pass and ROLL · ball is the goal", roll && tuned.c === 1.2, { tuned });
  await shot(page, "house-cake-after");
  g.check("the cake is gone from the table's plate (nothing tappable is left but the photo secret)", await pc(page, "a.U.targets.cake === undefined && a.S.cake === 'eaten'"));
  g.check("(the ship's headlights pass the window; ROLL · ball is the goal)", await waitFor(page, "a.S.step === 'roll' && a.S.beam >= 0 && a.core.goal() === 'roll'", 4000));
  hits.push(await labelHits(page));
  { const c = await castShares(page); g.check(`Squatch, Mom and Dad in the house are each drawn at least ${MIN_SHARE * 100} percent of the screen tall, and Mom and Dad stay taller than him (1.15 and 1.25)`, c.length === 3 && (c.sort((a, b) => a.size - b.size), true) && c.every((q) => q.who === "drawSquatch" && q.share >= MIN_SHARE) && c[0].size < c[1].size && c[1].size < c[2].size && Math.abs(c[1].size / c[0].size - 1.15) < 0.02 && Math.abs(c[2].size / c[0].size - 1.25) < 0.02, c.sort((a, b) => a.size - b.size)); }
  g.check("every tap target in the house is at least 44 px", await targetsOk(page), await pc(page, "a.rects()"));
  // the headlights never catch him: two ships' passes across the window and nothing happens
  const sweep = [];
  let beamShot = false;
  for (let i = 0; i < 80; i++) {
    const s = await pc(page, "({ beam: a.S.beam, step: a.S.step, ball: a.S.sq.ball })");
    sweep.push(s);
    if (!beamShot && s.beam > 1.2 && s.beam < 1.7) { beamShot = true; await shot(page, "house-headlights-in-window"); }
    await sleep(90);
  }
  const wraps = sweep.filter((s, i) => i > 0 && s.beam < sweep[i - 1].beam).length;
  const caught = await page.evaluate(() => ({ caught: window.__ss.ch4.caught, lock: (window.__ss.op.log || []).some((l) => /LOCKUP|caught/i.test(l.text || "")), piece: document.getElementById("ssq-piece") && document.getElementById("ssq-piece").title }));
  g.check("the ship's headlights pass the window (twice) and nothing happens: no catch, no LOCKUP, the goal is still ROLL", wraps >= 1 && sweep.every((s) => s.step === "roll" && !s.ball) && caught.caught === 0 && !caught.lock && caught.piece === "ch4-house", { wraps, caught });
  const hsrc = readFileSync(join(root, "pieces", "ch4-house.html"), "utf8");
  const lit = hsrc.slice(hsrc.indexOf("if (lit) {"), hsrc.indexOf("if (lit) {") + 1200);
  g.check("the headlights are two soft round white lights in the window, nothing cast on the floor, never yellow", (lit.match(/for \(const dx of \[-22, 22\]\)/) || []).length === 1 && /rgba\(255,255,255/.test(lit) && !/#ffcf33|#ffd|#ff[ce]/i.test(lit) && /function drawBeam\(\) \{ \/\*/.test(hsrc));
  await tap(page, "photo");
  g.check("the photo secret: the empty frame picture waits for NEXT", await waitFor(page, "a.S.panel === 'photo4'", 2000));
  const photoPic = await readOne(page, 700, "house-photo-picture");
  const photo = await readOne(page, 600, "house-saved-me-a-spot");
  g.check("then Squatch's old photo line", JSON.stringify(photo) === JSON.stringify(PHOTO) && photoPic && photoPic[1] === "photo4", [photoPic, photo]);
  await tap(page, "roll");
  g.check("ROLL · ball: he rolls into a ball, the headlights go, and Dad speaks", await waitFor(page, "a.S.sq.ball && a.S.beam < 0 && !!a.core.lineUp()", 4000));
  hgot.push(await readOne(page, 600, "house-never-hide"));
  for (let i = 0; i < 4; i++) hgot.push(await readOne(page, 500, i === 0 ? "house-rule-1" : i === 3 ? "house-who-were-the-guardians" : null));
  g.check("he does not leave: GRAB · Guardian Box, on the floor by the door, is the goal", (await sleep(1200), await pc(page, "a.S.step === 'fetch' && a.core.goal() === 'gbox' && a.S.gbox === 'floor' && a.S.room === 'house'")));
  hits.push(await labelHits(page));
  g.check("(the box's tap target is at least 44 px)", await targetsOk(page), await pc(page, "a.rects()"));
  await shot(page, "house-fetch-the-box");
  await tap(page, "gbox");
  g.check("he walks round the table, picks the box up and carries it, then tips its notes onto the table", await waitFor(page, "a.S.gbox === 'table' && a.S.notesT > 0", 14000));
  await sleep(1300);
  await shot(page, "house-notes-on-the-table");
  g.check("Mom reads one note aloud, word for word", await waitFor(page, "a.S.step === 'read' && !!a.core.lineUp()", 5000));
  hgot.push(await readOne(page, 600, "house-mom-reads-a-note"));
  hgot.push(await readOne(page, 600, "house-somebody-loved-you"));
  g.check("then a half-written note with the foot stamp lands on top, and he says \"Mops wrote them. All of them.\"", await waitFor(page, "a.S.step === 'talkHalf' && a.S.halfT >= 1 && !!a.core.lineUp()", 5000));
  hgot.push(await readOne(page, 600, "house-half-written-note"));
  hgot.push(await readOne(page, 700, "house-guardian-drawing-with-goat"));
  hgot.push(await readOne(page, 600, "house-big-furry-and-a-goat"));
  g.check("then EXIT · door is the goal (he does not leave by himself)", (await sleep(1200), await pc(page, "a.S.step === 'door' && a.core.goal() === 'door' && a.S.room === 'house'")));
  hits.push(await labelHits(page));
  await shot(page, "house-exit-goal");
  await tap(page, "door");
  g.check("EXIT · door: he walks out, and comes into the ship's hold; Mops is gone", await waitFor(page, "a.S.room === 'hold' && a.S.step === 'lookAround'", 9000));
  hgot.push(await readOne(page, 600, "van-mops-mops"));
  g.check("GRAB · Guardian Box is the goal (he does not pick it up by himself)", (await sleep(1200), await pc(page, "a.S.step === 'box' && a.core.goal() === 'box'")));
  hits.push(await labelHits(page));
  await shot(page, "van-grab-goal");
  g.check("the yellow label never covers anyone (mop, look, roll, door, box)", hits.every((h) => h && h.labels === 1 && h.n === 0), hits);
  await tap(page, "box");
  g.check("he walks to the seat; the slip picture comes up", await waitFor(page, "a.S.panel === 'slip4'", 6000));
  for (let i = 0; i < 3; i++) hgot.push(await readOne(page, 700, ["van-slip-again", "van-he-found-it", "van-mops"][i]));
  g.check("the house's and van's lines and pictures are the old ones, in order, each waiting for NEXT", JSON.stringify(hgot) === JSON.stringify(house), hgot);
  g.check("after the last line the house piece closes (and the reunion piece opens)", await (async () => { for (let t = 0; t < 8000; t += 100) { const id = await page.evaluate(() => { const f = document.getElementById("ssq-piece"); return f ? f.title : ""; }); if (id !== "ch4-house") return true; await sleep(100); } return false; })());
  const drawn = await page.evaluate(() => window.top.__vhText || []);
  const allowed = van.concat(house).map((l) => l[1]).concat([PINE[1], PHOTO[1]], LABELS, NEW_LABELS, CHIPS, SIGNS, PICTURE, CHROME);
  const ok = (t) => allowed.some((x) => x === t || (" " + x + " ").includes(" " + t + " ")); // a bubble wraps a line at its spaces
  g.check("every word the pieces drew is an old line, label, chip, sign, picture word or button, word for word", drawn.length > 20 && drawn.every(ok), drawn.filter((t) => !ok(t)));
  g.check("the game drew the old pictures (the slip's words, the frame's, the Guardian Box drawing's)", ["ORDER MORE ROBOTS", "(saved for)", "+ MOPS!"].every((t) => drawn.includes(t)) && !drawn.includes("BLEEP-BLOOP BOTS"), drawn);
  const after = await page.evaluate(() => { const n = window.__ss.op; return { found: [...n.found].filter((f) => /pine|photo|sneak-m1/.test(f)), starsUp: n.stars - window.__starsBefore, slip: window.__ss.ch4.slip, box: window.__ss.ch4.box, gone: window.__ss.ch4.gone }; });
  g.check("the air freshener and the photo are counted, the dock's sneaky star is kept, and the story knows Mops found the slip and left", after.found.length === 3 && after.starsUp > 0 && after.slip && after.box, after);
  let port = "";
  for (let i = 0; i < 80 && !port; i++) { const id = await page.evaluate(() => { const f = document.getElementById("ssq-piece"); return f ? f.title : ""; }); if (id === "ch4-reunion") port = id; else await sleep(100); }
  await shot(page, "port-reunion-piece");
  g.check("the story goes on to the port (Step 9): the reunion piece opens", port === "ch4-reunion" && (await page.evaluate(() => window.__ss.op.scene)) === "M5", { port, scene: await page.evaluate(() => window.__ss.op.scene) });
  g.check("no page errors from the stand's end to the port", errors.length === 0, errors);
  await ctx.close();
}

// ---------- 2. SKIP in the van: the story shows the rest, then the house ----------
{
  const { ctx, page, errors, van } = await openAt("sceneM3");
  g.check("(skip run) the van piece opens from the van beat", await waitPiece(page, "ch4-slip"));
  await waitFor(page, "a.S.step === 'mop'", 6000);
  await tap(page, "skip");
  g.check("SKIP closes the van piece", await waitGone(page));
  const said = [];
  for (let i = 0; i < 40 && said.length < 5; i++) {
    const t = await storyNow(page);
    if (t && said[said.length - 1] !== t) said.push(t);
    await tapBig(page);
    await sleep(450);
  }
  g.check("after a SKIP the story shows the van's lines and the slip, in order", JSON.stringify(said) === JSON.stringify(van.map((l) => (l[0] === "panel" ? "panel:" + l[1] : l[1]))), said);
  g.check("then the house piece opens", await waitPiece(page, "ch4-house"));
  g.check("no page errors after a SKIP in the van", errors.length === 0, errors);
  await ctx.close();
}

// ---------- 3. SKIP in the house: the story shows the rest, then the port ----------
{
  const { ctx, page, errors, house } = await openAt("sceneM4");
  g.check("(skip run) the house piece opens from the house beat", await waitPiece(page, "ch4-house"));
  await waitFor(page, "!!a.core.lineUp()", 6000);
  await readOne(page, 300);
  await tap(page, "skip");
  g.check("SKIP closes the house piece", await waitGone(page));
  const said = [];
  for (let i = 0; i < 60 && said.length < 16; i++) {
    const t = await storyNow(page);
    if (t && said[said.length - 1] !== t) said.push(t);
    await tapBig(page);
    await sleep(450);
  }
  g.check("after a SKIP the story shows the sixteen steps not yet seen, in order", JSON.stringify(said) === JSON.stringify(house.slice(1).map((l) => (l[0] === "panel" ? "panel:" + l[1] : l[1]))), said);
  let port = "";
  for (let i = 0; i < 40 && !port; i++) { const id = await page.evaluate(() => { const f = document.getElementById("ssq-piece"); return f ? f.title : ""; }); if (id === "ch4-reunion") port = id; else { await tapBig(page); await sleep(300); } }
  g.check("then the story goes on to the port (the reunion piece opens)", port === "ch4-reunion", port);
  g.check("no page errors after a SKIP in the house", errors.length === 0, errors);
  await ctx.close();
}

// ---------- 4. ↺ between the pieces opens the van piece again (the restart checkpoint) ----------
{
  const { ctx, page, errors } = await openAt("sceneM3");
  await waitPiece(page, "ch4-slip");
  await waitFor(page, "a.S.step === 'mop'", 6000);
  await tap(page, "skip");
  await waitGone(page);
  await sleep(300);
  const before = await page.evaluate(() => ({ phase: window.__ss.ch4.phase, line: window.__ss.op.cur && window.__ss.op.cur.b ? window.__ss.op.cur.b.text : "" }));
  await page.evaluate(() => window.__ss.sectionReset());
  g.check("↺ while the van's lines are being shown opens the van piece again", before.phase === "m3i" && (await waitPiece(page, "ch4-slip")), before);
  const twice = await page.evaluate(() => { window.__ss.sectionReset(); return document.querySelectorAll("#ssq-piece").length; });
  g.check("(↺ while the piece is up does not open a second one)", twice === 1, twice);
  g.check("no page errors on a restart", errors.length === 0, errors);
  await ctx.close();
}

// ---------- 4b. Zip's ship hold, headlights, and Chapter 1's own pink sheet ----------
{
  const slip = readFileSync(join(root, "pieces", "ch4-slip.html"), "utf8"), house = readFileSync(join(root, "pieces", "ch4-house.html"), "utf8");
  const pics = readFileSync(join(root, "src", "modules", "ch4-pictures.js"), "utf8"), rooms = readFileSync(join(root, "src", "modules", "ch4-rooms.js"), "utf8"), game = readFileSync(join(root, "src", "modules", "ch4-game.js"), "utf8");
  const leg3 = readFileSync(join(root, "ship", "leg3.html"), "utf8");
  g.check("the slip picture is drawn by Chapter 1's own function: ch4-pictures imports drawPinkSheet from escape-art.js and calls it; no cream BLEEP-BLOOP receipt is left", /import \{ drawPinkSheet \} from "\.\/escape-art\.js"/.test(pics) && /drawPinkSheet\(/.test(pics) && !/BLEEP-BLOOP|GANITOR|ORDER RECEIPT/.test(pics + rooms + game + slip + house));
  g.check("the hold is drawn from Zip's hold in the trip (ship/leg3.html drawRoom): the same wall, trim and floor colours", ["#e6c49a", "#c4a06a", "#a8743a", "#6b4428", "#8f7a58"].every((c) => leg3.includes(c) && slip.includes(c) && house.includes(c)));
  g.check("the three changed chips (mop the ship floor, hide from the headlights, go out to the ship) are not on screen: those goals show no chip; and nothing in the hold is a mop (Mops mops with his beard)", !/mop the ship floor|hide from the headlights|go out to the ship/.test(slip + house) && /dirt: ""/.test(slip) && /roll: "", door: ""/.test(house) && !/drawMop\(|mop handle|mopHandle|string head/i.test(slip + house));
  const old3 = slip + house + game;
  g.check("no 'van' and no troopers are left in the van piece, the house piece or the story's lines, and the house is lit by headlights", !/\bvan\b|[Vv]an's|[Tt]rooper/.test(old3) && /headlights/.test(house));
}

// ---------- 5. The old van and inside-room code is gone ----------
{
  const src = ["ch4-game", "ch4-rooms", "ch4-pictures"].map((f) => readFileSync(join(root, "src", "modules", f + ".js"), "utf8")).join("\n");
  const gone = ["function O6", "function w6", "function N6", "function R6", "function Y6", "function I6", 'id: "vmop"', 'id: "pine"', 'id: "roll"', 'id: "photo"', 'id: "iexit"', 'cap: "Guardian Box"', "m4a:", '"m3:seat"', "H.scrub", "H.beam", "Old habits.\")])"];
  g.check("the old van's and house's spots, steps, chips and rooms are gone from src/game", gone.every((t) => !src.includes(t)), gone.filter((t) => src.includes(t)));
  g.check("the van and house beats open their pieces with the fallback pattern", /window\.SSQ\.beat\("ch4-slip"\)/.test(src) && /window\.SSQ\.beat\("ch4-house"\)/.test(src) && (src.match(/\(b && b\.open\(done\)\) \|\| done\(null\)/g) || []).length >= 2);
  const all = ["00-core.js", "60-frame-draw.js"].map((f) => readFileSync(join(root, "src", "game", f), "utf8")).join("");
  g.check("no room called van or inside is left in the old program", !/n\.room === "van"|n\.room === "inside"/.test(all + src));
}

await g.finish("ch4-house");
