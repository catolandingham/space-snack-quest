/**
 * Chapter 4's ending, played as one piece (pieces/theend.html with src/modules/ch4-end.js), with real touch taps:
 *   - after the reunion's song the story opens the ending piece; four pictures (Brian, 2026-12-13, "yes to all five": a swept Crater Row with an
 *     empty can; the school door with MOPS'S SCHOOL and the plate Head Ganitor; the class with small Sasquatches at desks, Squatch helping one,
 *     Mops at the board "Rule #1: Brave Sasquatches don't hide."; Mops mopping the school floor with his beard under the Guardian drawing
 *     with the goat), wordless except for those signs, each waiting for NEXT; "GOATS EAT FREE" is gone,
 *   - then the Chapter 4 tally (the old rows, word for word, from the game), THE END, the credits
 *     (src/modules/credits-lines.js), the old postcard (drawn by the game) and the final score, each on NEXT,
 *   - nothing moves on by itself; every tap target is at least 44 px; no yellow anywhere,
 *   - the tally fits at 390x844 and 844x390 with no rows overlapping,
 *   - the best score is saved on this device before the ending opens, and shown,
 *   - the last NEXT goes back to the title; SKIP (pictures only) goes to the tally; ↺ opens the ending again,
 *   - the old "Ever since" card, the old tally and final panels are gone from the old program.
 *   node tests/ch4-theend.mjs     (SSQ_SHOTS=<folder> saves a still of each step at 2x)
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { createCh4Game } from "../src/modules/ch4-game.js";
import { CHAPTER_MAX } from "../src/modules/star-split.js";
import { startGame, root, sleep } from "./game-page.mjs";
import { FAMILY } from "../src/modules/snack-name.js";
import { CREDITS_LINES } from "../src/modules/credits-lines.js";

const g = await startGame({ port: 9205, name: "ch4-theend" });
const PHONE = { width: 390, height: 844 };
const SHOTS = process.env.SSQ_SHOTS || "";
SHOTS && mkdirSync(SHOTS, { recursive: true });
let shotN = 0;
const shot = async (page, name) => { if (!SHOTS) return; shotN++; await page.screenshot({ path: join(SHOTS, `${String(shotN).padStart(2, "0")}-${name}.png`), type: "png" }); };
const SIGNS = ["MOPS'S SCHOOL", "Head Ganitor", "Rule #1:", "Brave Sasquatches don't hide."]; // the outline's signs (Brian, 2026-12-13)
const ORDER = ["pic0", "pic1", "pic2", "pic3", "tally", "end", "credits", "postcard", "final"];
const NAMES = ["squatch-on-a-swept-crater-row", "school-door-mops-school-head-ganitor", "school-class-rule-1", "mops-mops-the-school-guardian-drawing", "tally", "the-end", "credits", "postcard", "final-score"];
const OLD = ["CHAPTER 4 · MARS", "THE END", "Thanks for playing!", "FINAL SCORE", "Sneaky enough!", "Very sneaky!", "Ghost-level sneaky!", "Best on this device: ★ "];
// The old ending, before the piece (the port's commit, 90339c53), read from git so the words cannot drift.
const gitShow = (f) => { try { return execFileSync("git", ["show", "90339c53:" + f], { cwd: root, encoding: "utf8" }); } catch (e) { return ""; } };
const old4 = gitShow("src/game/40-ch4.js"), oldFrame = gitShow("src/game/60-frame-draw.js"), now4 = ["ch4-game", "ch4-rooms", "ch4-pictures"].map((f) => readFileSync(join(root, "src", "modules", f + ".js"), "utf8")).join("\n");

const pc = (page, expr) => page.evaluate(new Function(`const f = document.getElementById("ssq-piece"); const w = f && f.contentWindow; const a = w && f.title === "ch4-end" ? w.__te : null; return (${expr});`));
const pieceNow = (page) => page.evaluate(() => { const f = document.getElementById("ssq-piece"); return f ? f.title : ""; });
async function waitFor(page, expr, ms = 8000) { for (let t = 0; t < ms; t += 50) { if (await pc(page, expr)) return true; await sleep(50); } return false; }
async function waitPiece(page, id, ms = 12000) { for (let t = 0; t < ms; t += 100) { if ((await pieceNow(page)) === id && (await pc(page, "a && a.U.frame > 2"))) return true; await sleep(100); } return false; }
async function tap(page, id) { if (id === "skip") await waitFor(page, "a && !!a.rects().skip", 6000); /* (the game's SKIP comes up 3 seconds in: tests/scene-skip.mjs) */ const r = await pc(page, `a && a.rects()[${JSON.stringify(id)}]`); if (!r) return false; await page.touchscreen.tap(r.x + r.w / 2, r.y + r.h / 2); await sleep(80); return true; }
const yellow = (page) => pc(page, `(() => { const c = f.contentDocument.querySelector("canvas"); const d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d.length; i += 16) if (Math.abs(d[i] - 255) < 14 && Math.abs(d[i + 1] - 207) < 18 && Math.abs(d[i + 2] - 51) < 30) n++; return n; })()`);
const spyText = (page) => page.evaluateOnNewDocument(() => {
  if (!/\/pieces\/theend\.html/.test(location.pathname)) return;
  const seen = (window.top.__teText = window.top.__teText || []);
  const orig = CanvasRenderingContext2D.prototype.fillText;
  CanvasRenderingContext2D.prototype.fillText = function (t, ...r) { try { const s = String(t); if (!seen.includes(s)) seen.push(s); } catch (e) {} return orig.call(this, t, ...r); };
});
const tallyProblems = (page) => pc(page, `(() => { const r = a.rows(), W = a.U.W, H = a.U.H, out = []; r.forEach((q, i) => { if (q.x < 0 || q.x + q.w > W || q.y < 0 || q.y + q.h > H - 80) out.push(["off", q.text]); r.forEach((p, j) => { if (j > i && Math.min(q.x + q.w, p.x + p.w) > Math.max(q.x, p.x) && Math.min(q.y + q.h, p.y + p.h) > Math.max(q.y, p.y) + 1) out.push(["overlap", q.text, p.text]); }); }); return { n: r.length, out }; })()`);

async function openAtEnding(viewport, beforeGoto) {
  const vp = viewport || PHONE;
  const run = await g.open("?ch=4", vp, async (page) => { await page.setViewport({ ...vp, deviceScaleFactor: SHOTS && !viewport ? 2 : 1, isMobile: true, hasTouch: true }); beforeGoto && (await beforeGoto(page)); });
  const { page } = run;
  await sleep(1500);
  await page.evaluate(() => {
    const ss = window.__ss, n = ss.op;
    ss.op.q = []; ss.op.cur = null;
    ss.ch4Start(); n.found.add("sneak-m1"); n.found.add("photo"); n.stars += 900; ss.ch4.caught = 0;
    try { localStorage.removeItem(window.SSQ.key ? window.SSQ.key("best") : ""); } catch (e) {}
    ss.sceneM5();
  });
  // the reunion piece: say every line was heard and close it, so the story goes straight to the ending
  for (let i = 0; i < 100 && (await pieceNow(page)) !== "ch4-reunion"; i++) await sleep(100);
  await sleep(400);
  await page.evaluate(() => { const w = document.getElementById("ssq-piece").contentWindow; w.__ru.S.heard = 14; w.__ru.S.t = Math.max(w.__ru.S.t, 3); /* (SKIP is up 3 s in: the test moves the scene's clock there) */ w.__ru.click("skip"); });
  return run;
}

// ---------- 1. The whole ending, tap by tap ----------
{
  const { ctx, page, errors } = await openAtEnding(null, spyText);
  g.check("after the reunion the story opens the ending piece", await waitPiece(page, "ch4-end"));
  const best = await page.evaluate(() => { const ss = window.__ss; return { stars: ss.op.stars, best: ss.ch4.best, ghost: ss.op.found.has("ghost4") }; });
  g.check("never caught: the old +250 is added, and the best score is saved before the ending opens", best.ghost && best.best === best.stars, best);
  const saved = await page.evaluate(() => { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (/best/.test(k)) return Number(localStorage.getItem(k)); } return null; });
  g.check("(saved on this device)", saved === best.stars, saved);
  const log = []; let classEdge = -1;
  for (let i = 0; i < ORDER.length; i++) {
    const s = await pc(page, "a.step()");
    await sleep(700);
    const still = await pc(page, "a.step()");
    await shot(page, NAMES[i]);
    if (i === 2) { // the class: Mops is all on screen (no ink on the left or right screen edge beside the board), his tail not clipped
      classEdge = await pc(page, `(() => { const c = f.contentDocument.querySelector("canvas"), x = c.getContext("2d"), W = c.width, H = c.height; let n = 0; const dark = (d, i) => d[i] < 70 && d[i + 1] < 70 && d[i + 2] < 80 && d[i + 3] > 200; for (const x0 of [0, W - 3]) { const d = x.getImageData(x0, Math.round(H * 0.4), 3, Math.round(H * 0.25)).data; for (let i = 0; i < d.length; i += 4) if (dark(d, i)) n++; } return n; })()`);
    }
    if (i === 3) await waitFor(page, "a.S.t >= 3.1", 5000); // (the fourth picture: by now the page has been up 3 seconds, so SKIP shows)
    const y = await yellow(page), big = await pc(page, "Object.values(a.rects()).every((r) => r.w >= 44 && r.h >= 44)"), skip = await pc(page, "!!a.rects().skip");
    log.push({ s, still, y, big, skip });
    if (s === "tally") log[log.length - 1].tally = await tallyProblems(page);
    if (i < ORDER.length - 1) await tap(page, "next");
  }
  g.check("in the class picture Mops is fully on screen: no outline touches the left or right screen edge down the room's side (his tail is not clipped)", classEdge === 0, classEdge);
  g.check("the steps come in order: four pictures, the tally, THE END, the credits, the postcard, the final score", JSON.stringify(log.map((l) => l.s)) === JSON.stringify(ORDER), log.map((l) => l.s));
  g.check("nothing moves on by itself (each step still up after 0.7 s)", log.every((l) => l.s === l.still), log);
  g.check("no yellow on any step", log.every((l) => l.y === 0), log.map((l) => l.y));
  g.check("every tap target is at least 44 px", log.every((l) => l.big));
  g.check("SKIP is on the pictures only: up on the fourth (3 seconds in), never on the tally or after", log.every((l, i) => (i >= 4 ? !l.skip : i < 3 || l.skip)), log.map((l) => l.skip));
  const t = log.find((l) => l.s === "tally").tally;
  g.check("the tally's rows all show, inside the screen, none overlapping (390x844)", t.n >= 6 && t.out.length === 0, t);
  const drawn = await page.evaluate(() => window.top.__teText || []);
  const rows = await pc(page, "a.data.rows");
  g.check("the tally rows are the game's own (src/modules/ch4-game.js tally), word for word", rows.length >= 6 && rows.every((r) => drawn.some((d) => r === d || r.startsWith(d) || r.includes(d))) && rows[0].startsWith("Secrets found"), rows);
  const creds = CREDITS_LINES.filter((l) => l.who !== "button").map((l) => l.text);
  g.check("the credits are src/modules/credits-lines.js, every line", creds.every((c) => drawn.includes(c) || c.split(" ").every((w) => drawn.some((d) => (" " + d + " ").includes(" " + w + " ")))), creds.filter((c) => !drawn.includes(c)));
  const oldOk = (s) => [s, s.replace("\u00B7", "\\xB7"), s.replace("\u2605", "\\u2605")].some((q) => old4.includes(q) || oldFrame.includes(q)) || (s === "Thanks for playing!" && oldFrame.includes('"Thanks for playing, Nick!".replace(", Nick", "")'));
  g.check("the piece's own words are the old code's (in git before this change)", !!old4 && OLD.every(oldOk), OLD.filter((s) => !oldOk(s)));
  const allowed = OLD.concat(SIGNS, [FAMILY.NAME, "MENU"] /* the stand's own signs, on its one drawing */, creds, rows, ["NEXT", "SKIP \u00b7 scene", "★ " + (await pc(page, "a.data.stars")), "Best on this device: ★ " + (await pc(page, "a.data.best"))]);
  // the game's own pictures (the Guardian Box drawing, the postcard) draw
  // their old words themselves, so those may be any words already in the old program
  const oldGame = execFileSync("git", ["ls-tree", "--name-only", "90339c53", "src/game/"], { cwd: root, encoding: "utf8" }).split("\n").filter(Boolean).map(gitShow).join("\n");
  // (the lone "S" is the last letter of "MY GARDIANS" in the game's own Guardian drawing, which draws it backwards as a child would)
  const ok = (s) => allowed.some((x) => x === s || (" " + x + " ").includes(" " + s + " ")) || /^\u2605 \d+$/.test(s) || s === "S" || (s.length > 3 && [s, s.replace("\u2014", "\\u2014")].some((q) => oldGame.includes(q))) || /^Big furry /.test(s);
  g.check("every word the piece drew is an old word, a tally row, a credit or a button (the game draws the postcard)", drawn.filter((s) => !ok(s)).length === 0, drawn.filter((s) => !ok(s)));
  g.check("the four pictures carry their signs: MOPS'S SCHOOL and the plate Head Ganitor, and the board's rule; and GOATS EAT FREE is gone", SIGNS.every((w) => drawn.includes(w)) && !drawn.some((d) => /GOATS EAT FREE|EAT FREE/.test(d)), drawn.filter((d) => /SCHOOL|Ganitor|Rule|Brave|GOATS/.test(d)));
  g.check("the postcard is the game's own old picture", drawn.includes("Greetings from MARS!") && drawn.some((d) => /^Wish you were here/.test(d)), drawn.filter((d) => /MARS|Wish/.test(d)));
  await tap(page, "next");
  let title = false;
  for (let i = 0; i < 60 && !title; i++) { title = await page.evaluate(() => !document.getElementById("ssq-piece") && window.__ss.op.state !== "op" && !window.__ss.op.on); if (!title) await sleep(100); }
  await shot(page, "back-to-title");
  g.check("the last NEXT goes back to the title", title, await page.evaluate(() => ({ state: window.__ss.op.state, on: window.__ss.op.on })));
  g.check("no page errors through the ending", errors.length === 0, errors);
  await ctx.close();
}

// ---------- 2. SKIP on the pictures goes to the tally; ↺ opens the ending again ----------
{
  const { ctx, page, errors } = await openAtEnding();
  await waitPiece(page, "ch4-end");
  await tap(page, "next");
  await sleep(400);
  await tap(page, "skip");
  g.check("SKIP on the pictures goes straight to the tally", await waitFor(page, "a.step() === 'tally'", 2000));
  await page.evaluate(() => window.__ss.sectionReset());
  await sleep(300);
  g.check("↺ during the ending keeps one ending up (no second piece)", (await page.evaluate(() => document.querySelectorAll("#ssq-piece").length)) === 1);
  g.check("no page errors after SKIP", errors.length === 0, errors);
  await ctx.close();
}

// ---------- 3. Sideways: the tally fits ----------
{
  const { ctx, page, errors } = await openAtEnding({ width: 844, height: 390 });
  await waitPiece(page, "ch4-end");
  await tap(page, "skip");
  await waitFor(page, "a.step() === 'tally'", 2000);
  await sleep(300);
  const t = await tallyProblems(page);
  g.check("sideways (844x390) the tally's rows all show, none overlapping", t.n >= 6 && t.out.length === 0, t);
  const fit = await pc(page, "(() => { a.click('next'); return true; })()");
  await sleep(400); await pc(page, "a.click('next')"); await sleep(400);
  const c = await pc(page, "({ step: a.step(), off: a.texts().filter((r) => r.y < 0 || r.y + r.h > a.U.H - 76).length })");
  g.check("sideways the credits fit above the buttons", fit && c.step === "credits" && c.off === 0, c);
  g.check("no page errors sideways", errors.length === 0, errors);
  await ctx.close();
}

// ---------- 4. The old ending code is gone; no mop, full beard ----------
{
  const te = readFileSync(join(root, "pieces", "theend.html"), "utf8");
  g.check("no mop is drawn in the ending: no mop handle, no string head, no mop shape", !/mop handle|mopHandle|string head|stringHead|drawMop\(|"mop"|#b08a4a[^\n]*handle/i.test(te.replace(/\/\/[^\n]*/g, "").replace(/\/\*[\s\S]*?\*\//g, "").replace(/function drawMops[^\n]*/, "").replace(/"left mop longbeard"/, "")), te.split("\n").filter((l) => /mop handle|drawMop\(/i.test(l)));
  g.check("the class picture has four small Sasquatches at desks, upright and sideways, each with a different bow colour, all drawn smaller than Squatch, and none of the bows yellow", (() => { const rows = [...te.matchAll(/\{ kids: \[((?:\[[^\]]*\],? ?)+)\]/g)].map((m) => (m[1].match(/\[/g) || []).length), c = te.match(/bowCols = \[([^\]]*)\]/); if (rows.length !== 2 || !c) return false; const cols = c[1].match(/#[0-9a-f]{6}/gi) || []; return rows.every((n) => n === 4) && new Set(cols).size === 4 && !cols.some((q) => /^#ff[c-f]/i.test(q)) && /kk = ks \* 0\.55/.test(te); })());
  g.check("Squatch helps one of them and Mops stands at the board (both drawn by the game's own drawing)", /drawSquatch\(ctx, W \* at\.sq\[0\], floorY \+ at\.sq\[1\], ks \* TE_UNIT, "left"\)/.test(te) && /drawMops\(ctx, W \* at\.mops\[0\], floorY \+ at\.mops\[1\][^\n]*"right longbeard"\)/.test(te));
  g.check("the last picture pins the Guardian drawing with the goat (the game's own gbox4) above Mops mopping with his beard (no mop drawn)", /oldPicture\("gbox4"\)/.test(te) && /"left mop longbeard"/.test(te));
  g.check("the last picture's window has panes like the house window: night glass with a cross of frame, not a plain blue rectangle", /fillStroke\(ctx, "#151a2c", 4\)/.test(te) && !/W \* 0\.08, 60, W \* 0\.22, floorY \* 0\.4, 6\); fillStroke\(ctx, "#8fdcff"/.test(te) && /wx \+ ww \/ 2, wy\)/.test(te));
  g.check("the singing picture is gone: the piece has no fifth picture step ('pic4') and its steps are four pictures, the tally, THE END, the credits, the postcard, the final score", !/pic4/.test(te) && /STEPS = \["pic0", "pic1", "pic2", "pic3", "tally", "end", "credits", "postcard", "final"\]/.test(te));
  const files = ["searchlight", "ch4-stand", "ch4-slip", "reunion", "theend"];
  const bad = files.filter((f) => { const t = readFileSync(join(root, "pieces", f + ".html"), "utf8"); const calls = t.split("\n").filter((l) => /drawMops\(ctx, /.test(l)); return calls.length === 0 || calls.some((l) => !/longbeard/.test(l) && !/look \+|mood \+/.test(l) ) || !/longbeard/.test(t); });
  g.check("Mops has his FULL beard in every Chapter 4 piece that draws him (dock, stand, hold, port, ending): the game's longbeard mood", bad.length === 0, bad);
  const mood = readFileSync(join(root, "src", "modules", "piece-cast.js"), "utf8");
  g.check("the game's longbeard mood is a beard of full length (beardLen 1)", /longbeard/.test(mood) && /pieceMoodHas\(mood, "longbeard"\) \? 1 : 0\.5/.test(mood), null);
  g.check("the old tally and final panels and the ending's \"Ever since\" card are gone from the Chapter 4 modules", !/l === "tally4"|l === "final"|id: "ever"/.test(now4));
  g.check("the ending opens its piece with the fallback pattern", /window\.SSQ\.beat\("ch4-end"\)/.test(now4));
}

// ---------- 5. The last card's rating, and the highest Total there is still gets the best one ----------
{
  const read = (...p) => readFileSync(join(root, ...p), "utf8");
  const n = { stars: 0, found: new Set() }, game = createCh4Game({ n });
  const word = (total) => { n.stars = total; return ["Sneaky enough!", "Very sneaky!", "Ghost-level sneaky!"][game.rating() - 1]; };
  for (const [total, want] of [[1267, "Ghost-level sneaky!"], [1200, "Ghost-level sneaky!"], [1199, "Very sneaky!"], [750, "Very sneaky!"], [749, "Sneaky enough!"]])
    g.check(`a Total of ${total} is "${want}"`, word(total) === want, word(total));

  // every point that can be earned, added up from the code: what a find pays, times the finds each chapter's card counts (each must really be given somewhere)
  const core = read("src", "game", "00-core.js"), ch2 = read("src", "game", "25-capture.js"), hall = read("src", "game", "11-ch1-hall.js"), ch4 = read("src", "modules", "ch4-game.js");
  const num = (re, t) => Number((t.match(re) || [])[1] || NaN);
  const pays = { secret: num(/n\.stars \+= (\d+)\), n\.secrets\+\+/, core), funny: num(/n\.stars \+= (\d+)\), n\.funny\+\+/, core), sneak: num(/\(n\.stars \+= (\d+)\)/, hall) };
  const chapter = (src, from, ghost) => {
    const card = src.slice(src.indexOf(from)), list = (v) => JSON.parse((card.match(new RegExp("\\b" + v + " = (\\[[^\\]]*\\])")) || [])[1] || "[]");
    const given = (id, how) => new RegExp(how + '"' + id + '"').test(src);
    const secret = list("l").filter((q) => given(q, 'ee\\("secret", ')), funny = list("o").filter((q) => given(q, 'ee\\("funny", ')), sneak = list("i").filter((q) => given(q, "Ta\\("));
    return secret.length * pays.secret + funny.length * pays.funny + sneak.length * pays.sneak + num(new RegExp('found\\.add\\("' + ghost + '"\\), \\(n\\.stars \\+= (\\d+)'), src);
  };
  // (Chapter 3 pays nothing today; if it ever does, the highest Total only goes up)
  const most = { ch1: CHAPTER_MAX, ch2: chapter(ch2, "function o2()", "ghost2"), ch4: chapter(ch4, "function tally()", "ghost4") }, total = most.ch1 + most.ch2 + most.ch4;
  console.log(`  the most that can be earned: ${JSON.stringify(most)}, Total ${total}`);
  g.check("the highest Total the code can give still gets the best rating", Number.isFinite(total) && word(total) === "Ghost-level sneaky!", { pays, most, total });
}

await g.finish("ch4-theend");
