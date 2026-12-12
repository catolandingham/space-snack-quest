/**
 * Chapter 4's reunion at the port, played as one piece (pieces/reunion.html with src/modules/ch4-reunion.js), with real
 * touch taps at 390x844, the way a phone plays it:
 *   - from the house's end (the slip found, the Guardian Box taken, Mops gone) the story opens the reunion piece,
 *   - nothing moves on by itself: every line waits for NEXT, the walk to Mops waits for a tap on Mops, every dance move
 *     waits for a tap, and each dance's end waits for NEXT,
 *   - the lines are the old port's and dance's (src/game/40-ch4.js g2, z6 and the song U6; the file is src/modules/ch4-game.js now), in order, word for word (read
 *     from git), and every word the piece draws is one of them, a chip, a sign or a button,
 *   - the dance plays like Chapter 1's party dance: a spot on Squatch glows with a closing ring; a tap on it is a hit;
 *     a miss (a tap somewhere else on him, or the ring closing) is a stumble and then the SAME spot again, so all four
 *     dances can always be won; Mops joins the fourth,
 *   - SKIP closes the piece at any time; the story then shows the lines not yet seen, so nothing is lost,
 *   - ↺ while the story is on the port opens the piece again (the restart checkpoint m5i),
 *   - stars and catches carry over; every tap target is at least 44 px; no yellow while a line is up; no bubble covers
 *     anyone; the characters are drawn large enough to read their faces,
 *   - the old port walk, the old four-press DANCE and its spots and chips are gone from src/game.
 *   node tests/ch4-reunion.mjs     (SSQ_SHOTS=<folder> also saves a still of each step at 2x)
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { startGame, root, sleep } from "./game-page.mjs";

const g = await startGame({ port: 9204, name: "ch4-reunion" });
const PHONE = { width: 390, height: 844 };
const SHOTS = process.env.SSQ_SHOTS || "";
SHOTS && mkdirSync(SHOTS, { recursive: true });
const touch = async (page) => page.setViewport({ ...PHONE, deviceScaleFactor: SHOTS ? 2 : 1, isMobile: true, hasTouch: true });
let shotN = 0;
const shot = async (page, name) => { if (!SHOTS) return; shotN++; await page.screenshot({ path: join(SHOTS, `${String(shotN).padStart(2, "0")}-${name}.png`), type: "png" }); };

// The old port, apology and dance, before the piece (the house's branch head, 52ecd30a), read from git so the lists cannot drift.
const OLD_REF = "52ecd30a";
const old4 = (() => { try { return execFileSync("git", ["show", `${OLD_REF}:src/game/40-ch4.js`], { cwd: root, encoding: "utf8" }); } catch (e) { return ""; } })();
const PORT = [
  ["sq", "No more hiding."],
  ["sq", "MOPS! I'll always come get you."],
  ["mops", "You ordered robots, kiddo."],
  ["sq", "I'm sorry. I was scared to go without you."],
  ["sq", "So I made you stay behind."],
  ["sq", "You were my Guardian the whole time."],
  ["mops", "...Brave Sasquatches don't hide. I was wrong about that."],
  ["dad", "Forget the rules. Any goat who raised our son eats {family} with us."],
  ["sq", "Harry to my family. Squatch to my goat."],
];
const SONG = [
  ["sq", "♪ I'm floating in space... ♪"],
  ["mops", "♪ Baaa! ♪"],
  ["sq", "♪ ...but I'm not alone. ♪"],
  ["mops", "♪ Baaa-aa! ♪"],
  ["sq", "♪ Wherever you mop... ♪"],
  ["mops", "♪ Baaa! ♪"],
  ["sq", "♪ ...is my home. ♪"],
];
const ALL = PORT.concat(SONG);
// the old code writes the notes as ♪ escapes
const inOld = (t) => t.split("{family}").every((part) => !part.trim() || old4.includes(part) || old4.includes(part.replace(/♪/g, "\\u266A")));
g.check("the port's and song's lines are in the old code (read from git)", !!old4 && ALL.every(([, t]) => inOld(t)), ALL.filter(([, t]) => !inOld(t)));
const at = (t, from) => { const p = t.split("{family}")[0]; return Math.max(old4.indexOf('"' + p, from), old4.indexOf('"' + p.replace(/\u266A/g, "\\u266A"), from)); };
let from = 0;
const order = ALL.map(([, t]) => { const i = at(t, from); from = i > 0 ? i + 1 : from; return i; });
g.check("(and in the old order)", order.every((v, i) => v > 0 && (i === 0 || v > order[i - 1])), order);
const CHIPS = ["Squatch: go get Mops", "Squatch: dance with Mops"];
const SIGNS = ["GATE", "→ CRATER ROW", "ZIP", "Baaa!"];
const oldSign = (t) => old4.includes(`"${t}"`) || old4.includes(`"${t.replace("→", "\\u2192")}`) || old4.includes(`s: "${t}"`);
g.check("every chip, sign and spark the piece draws is in the old code (read from git)", CHIPS.concat(SIGNS).every(oldSign), CHIPS.concat(SIGNS).filter((t) => !oldSign(t)));
const CHROME = ["NEXT", "SKIP", "Squatch", "Mops", "Mom", "Dad"];

const spyText = (page) =>
  page.evaluateOnNewDocument(() => {
    if (!/\/pieces\/reunion\.html/.test(location.pathname)) return;
    const seen = (window.top.__ruText = window.top.__ruText || []);
    const orig = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function (t, ...r) {
      try { const s = String(t); if (!seen.includes(s)) seen.push(s); } catch (e) {}
      return orig.call(this, t, ...r);
    };
  });
const pc = (page, expr) => page.evaluate(new Function(`const f = document.getElementById("ssq-piece"); const w = f && f.contentWindow; const a = w && f.title === "ch4-reunion" ? w.__ru : null; return (${expr});`));
const pieceNow = (page) => page.evaluate(() => { const f = document.getElementById("ssq-piece"); return f ? f.title : ""; });
async function waitFor(page, expr, ms = 8000) { for (let t = 0; t < ms; t += 50) { if (await pc(page, expr)) return true; await sleep(50); } return false; }
async function waitPiece(page, id, ms = 10000) { for (let t = 0; t < ms; t += 100) { if ((await pieceNow(page)) === id && (await pc(page, "a && a.U.frame > 2"))) return true; await sleep(100); } return false; }
async function waitGone(page, ms = 8000) { for (let t = 0; t < ms; t += 100) { if ((await pieceNow(page)) !== "ch4-reunion") return true; await sleep(100); } return false; }
async function tapXY(page, x, y) { await page.touchscreen.tap(x, y); await sleep(60); }
async function tap(page, id) {
  const r = await pc(page, `a && (a.U.buttons.find((b) => b.id === ${JSON.stringify(id)}) || (a.U.targets[${JSON.stringify(id)}] && a.U.targets[${JSON.stringify(id)}][0]))`);
  if (!r) return false;
  await tapXY(page, r.x + r.w / 2, r.y + r.h / 2);
  return true;
}
const yellowCount = (page) =>
  pc(page, `(() => { const c = f.contentDocument.querySelector("canvas"); const d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d.length; i += 16) if (Math.abs(d[i] - 255) < 14 && Math.abs(d[i + 1] - 207) < 18 && Math.abs(d[i + 2] - 51) < 30) n++; return n; })()`);
// a bubble never covers anyone (it may sit over the speaker's own head box only through its tail)
const bubbleHits = (page) => pc(page, `(() => { const b = a.bubbleBox(); if (!b) return 0; let n = 0; for (const k of a.keepClear()) { const w = Math.min(b.x + b.w, k.x + k.w) - Math.max(b.x, k.x), h = Math.min(b.y + b.h, k.y + k.h) - Math.max(b.y, k.y); if (w > 2 && h > 2) n++; } return n; })()`);
const lineUp = (page) => pc(page, "a.core.lineUp() && [a.core.lineUp().who, a.core.lineUp().text]");
async function readOne(page, wait = 600, name, hits) {
  const l = await lineUp(page);
  if (!l) return null;
  await sleep(wait);
  const l2 = await lineUp(page);
  hits && hits.push(await bubbleHits(page));
  name && (await shot(page, name));
  await tap(page, "next");
  await sleep(220);
  return l2 && l2[1] === l[1] ? l : ["MOVED ON BY ITSELF", l[1]];
}
const storyNow = (page) => page.evaluate(() => { const c = window.__ss.op.cur; return c ? (c.b ? c.b.text : c.k === "panel" ? "panel:" + c.id : c.k === "card" ? "card:" + c.id : "") : ""; });
async function tapBig(page) {
  const r = await page.evaluate(() => { const b = document.querySelector('[role="button"]'); if (!b) return null; const q = b.getBoundingClientRect(); return { x: q.x + q.width / 2, y: q.y + q.height / 2 }; });
  if (r) await page.touchscreen.tap(r.x, r.y);
  return r;
}
const targetsOk = (page) => pc(page, "Object.values(a.rects()).every((r) => r.w >= 44 && r.h >= 44)");
// The house piece is up: say it was all heard and SKIP it, so the story goes on from the house's end.
async function fromHouseEnd(page) {
  for (let i = 0; i < 100; i++) { if ((await pieceNow(page)) === "ch4-house" && (await page.evaluate(() => { const f = document.getElementById("ssq-piece"); return !!(f && f.contentWindow && f.contentWindow.__hs); }))) break; await sleep(100); }
  await page.evaluate(() => { const w = document.getElementById("ssq-piece").contentWindow; w.__hs.S.heard = 12; w.__hs.S.photo = true; w.__hs.click("skip"); });
}
async function openAtHouse(beforeGoto, viewport) {
  const run = await g.open("?ch=4", viewport || PHONE, async (page) => { viewport ? await page.setViewport({ ...viewport, deviceScaleFactor: 1, isMobile: true, hasTouch: true }) : await touch(page); beforeGoto && (await beforeGoto(page)); });
  const { page } = run;
  await sleep(1500);
  await page.evaluate(() => {
    const ss = window.__ss, n = ss.op;
    ss.op.q = []; ss.op.cur = null;
    ss.ch4Start(); n.found.add("sneak-m1"); n.stars += 40; ss.ch4.caught = 1;
    window.__before = { stars: n.stars, caught: ss.ch4.caught };
    ss.sceneM4();
  });
  await fromHouseEnd(page);
  const family = await page.evaluate(() => window.SSQ.snack("family"));
  const fill = (list) => list.map(([w, t]) => [w, t.replace("{family}", family)]);
  return { ...run, family, port: fill(PORT), song: fill(SONG) };
}
// Tap the glowing spot (a real touch) and wait for the hit.
async function hitSpot(page) {
  if (!(await waitFor(page, "!!a.core.spotNow()", 8000))) return false;
  const s = await pc(page, "a.U.spot && { x: a.U.spot.x, y: a.U.spot.y }");
  await tapXY(page, s.x, s.y);
  return waitFor(page, "a.S.D.stage === 'hit' || a.S.D.stage === 'cheer'", 2000);
}

// ---------- 1. From the house's end: the walk, the apology, the family, four dances, the song, then the ending ----------
{
  const { ctx, page, errors, port, song } = await openAtHouse(spyText);
  g.check("at the house's end the story opens the reunion piece", await waitPiece(page, "ch4-reunion"));
  await page.evaluate(() => (window.__before = { stars: window.__ss.op.stars, caught: window.__ss.ch4.caught }));
  await shot(page, "squatch-comes-in");
  const got = [], hits = [];
  g.check("Squatch walks in from the gate and says the old line", await waitFor(page, "a.S.step === 'talk0' && !!a.core.lineUp()", 8000));
  g.check("no yellow while a line is up", (await yellowCount(page)) === 0, await yellowCount(page));
  got.push(await readOne(page, 700, "no-more-hiding", hits));
  g.check("then Mops is the goal (a yellow band on him), and Squatch does not walk by himself", (await sleep(1500), await pc(page, "a.S.step === 'find' && a.core.goal() === 'mops' && !a.S.sq.walk")) && (await yellowCount(page)) > 30);
  g.check("every tap target is at least 44 px", await targetsOk(page), await pc(page, "a.rects()"));
  await shot(page, "go-get-mops");
  const size = await pc(page, "(() => { const p = a.people(); return { sq: Math.round(p.sq.h), mops: Math.round(p.mops.h), H: a.U.H }; })()");
  g.check("the characters are drawn large enough to read their faces (Squatch over a fifth of the screen's height)", size.sq >= size.H * 0.2, size);
  await tap(page, "mops");
  const walk = [];
  for (let i = 0; i < 80; i++) { const s = await pc(page, "({ step: a.S.step, x: a.S.sq.x, line: !!a.core.lineUp() })"); walk.push(s); if (s.line) break; if (i === 8) await shot(page, "the-walk"); await sleep(60); }
  g.check("a tap on Mops: Squatch walks over to him (no words on the way), then speaks", walk.some((s) => s.step === "walk") && walk.slice(0, -1).every((s) => !s.line) && walk[walk.length - 1].line, walk.filter((s, i) => i % 8 === 0));
  got.push(await readOne(page, 700, "mops-i-will-always-come-get-you", hits));
  g.check("Mops turns round to face him before he speaks", await waitFor(page, "a.S.mo.turned && !!a.core.lineUp()", 3000));
  const names = ["you-ordered-robots", "im-sorry", "so-i-made-you-stay-behind", "you-were-my-guardian", "i-was-wrong-about-that"];
  for (let i = 0; i < 5; i++) got.push(await readOne(page, 600, names[i], hits));
  g.check("Mops's hearts rise after his last line (no words, nothing to tap)", await waitFor(page, "a.S.step === 'hearts' && a.S.hearts > 0.4 && !a.core.lineUp() && !a.U.buttons.some((b) => b.id === 'next')", 2000));
  await shot(page, "mops-hearts");
  g.check("then Mom and Dad walk in, and Dad speaks", await waitFor(page, "a.S.step === 'talk7' && !!a.core.lineUp() && a.S.mom.on && a.S.dad.on", 8000));
  got.push(await readOne(page, 700, "forget-the-rules", hits));
  got.push(await readOne(page, 700, "harry-to-my-family", hits));
  g.check("the port's lines are the old ones, in order, each waiting for NEXT", JSON.stringify(got) === JSON.stringify(port), got);
  g.check("no bubble covers anyone", hits.every((n) => n === 0), hits);

  // the dance
  g.check("then the dance: the leader (Mom) strikes the pose first, then a spot glows on Squatch", await waitFor(page, "a.S.step === 'dance' && a.S.D.d === 0 && a.S.D.stage === 'show'", 6000) && (await waitFor(page, "!!a.core.spotNow()", 4000)));
  await shot(page, "dance-1-mom-leads");
  const first = await pc(page, "a.core.spotNow()");
  g.check("the glowing spot is a target of at least 44 px", await pc(page, "a.U.spot.r * 2 >= 44"));
  // a miss by a tap on him away from the spot: a stumble, then the same spot again
  const away = await pc(page, `(() => { const s = a.U.spot, b = a.U.targets.him[0]; const cands = [[b.x + b.w / 2, b.y + b.h - 8], [b.x + 8, b.y + b.h / 2], [b.x + b.w - 8, b.y + b.h / 2]]; const c = cands.find(([x, y]) => Math.hypot(x - s.x, y - s.y) > s.r + 6); return { x: c[0], y: c[1] }; })()`);
  await tapXY(page, away.x, away.y);
  g.check("a tap on him away from the spot is a miss: he stumbles", await waitFor(page, "a.S.D.stage === 'miss' && a.S.D.misses === 1", 1500));
  await shot(page, "dance-miss-stumble");
  g.check("after the stumble the SAME spot glows again (a miss retries the same move)", (await waitFor(page, "!!a.core.spotNow()", 3000)) && (await pc(page, "a.core.spotNow()")) === first && (await pc(page, "a.S.D.i")) === 0);
  // a tap off him does nothing
  await tapXY(page, 30, 200);
  g.check("a tap that is not on him does nothing", await pc(page, "a.S.D.stage === 'glow' && a.S.D.misses === 1"));
  const danceLog = [];
  for (let d = 0; d < 4; d++) {
    if (d > 0) {
      g.check(`(dance ${d + 1} starts after NEXT)`, await waitFor(page, `a.S.step === 'dance' && a.S.D.d === ${d}`, 4000));
      d === 1 && (await waitFor(page, "!!a.core.spotNow()", 4000), await shot(page, "dance-2-dad-leads"));
      d === 2 && (await waitFor(page, "!!a.core.spotNow()", 4000), await shot(page, "dance-3-both-lead"));
      d === 3 && (await waitFor(page, "!!a.core.spotNow()", 4000), await shot(page, "dance-4-mops-joins"));
    }
    if (d === 1) {
      // the ring closes with no tap: a miss, then the same spot again
      await waitFor(page, "!!a.core.spotNow()", 4000);
      const s1 = await pc(page, "a.core.spotNow()");
      const timed = await waitFor(page, "a.S.D.stage === 'miss'", 7000);
      const again = (await waitFor(page, "!!a.core.spotNow()", 3000)) && (await pc(page, "a.core.spotNow()")) === s1;
      g.check("the ring closing with no tap is a miss too, then the same spot glows again", timed && again);
    }
    const n = await pc(page, `a.T.dances[${d}].spots.length`);
    let ok = 0;
    for (let i = 0; i < n; i++) { if (await hitSpot(page)) ok++; if (d === 0 && i === 1) await shot(page, "dance-hit-pose"); }
    const cheer = await waitFor(page, "a.S.D.stage === 'cheer'", 3000);
    d === 3 && (await sleep(300), await shot(page, "dance-4-cheer"));
    const done = await waitFor(page, "a.S.step === 'danceDone' && a.U.buttons.some((b) => b.id === 'next')", 4000);
    await sleep(800);
    const held = await pc(page, "a.S.step === 'danceDone'");
    d === 0 && (await shot(page, "dance-1-done-next"));
    danceLog.push({ d, ok, n, cheer, done, held, danced: await pc(page, "a.S.danced") });
    await tap(page, "next");
  }
  g.check("all four dances are danced, each move needing its tap, each dance ending on a cheer and a NEXT that waits", danceLog.every((l) => l.ok === l.n && l.cheer && l.done && l.held) && danceLog[3].danced === 4, danceLog);
  g.check("Mops joins the fourth dance (he hops with Squatch's moves)", await pc(page, "a.T.dances[3].lead === 'all'"));
  const sung = [];
  g.check("then the song: the old lines", await waitFor(page, "a.S.step === 'song' && !!a.core.lineUp()", 4000));
  for (let i = 0; i < 7; i++) sung.push(await readOne(page, 500, i === 0 ? "song-floating-in-space" : i === 1 ? "song-baaa" : null, hits));
  g.check("the song's seven lines are the old ones, in order, each waiting for NEXT", JSON.stringify(sung) === JSON.stringify(song), sung);
  g.check("no bubble covers anyone (the song too)", hits.every((n) => n === 0), hits);
  g.check("after the last line the piece closes", await waitGone(page));
  const drawn = await page.evaluate(() => window.top.__ruText || []);
  const allowed = port.concat(song).map((l) => l[1]).concat(CHIPS, SIGNS, CHROME);
  const ok = (t) => allowed.some((x) => x === t || (" " + x + " ").includes(" " + t + " "));
  g.check("every word the piece drew is an old line, chip, sign or button, word for word", drawn.length > 10 && drawn.every(ok), drawn.filter((t) => !ok(t)));
  const after = await page.evaluate(() => ({ stars: window.__ss.op.stars, caught: window.__ss.ch4.caught, found: [...window.__ss.op.found].filter((f) => /sneak-m1|photo/.test(f)), before: window.__before }));
  g.check("the stars, the catches and the earlier finds carry over (the dance pays nothing, as the old dance paid nothing)", after.stars === after.before.stars && after.caught === after.before.caught && after.found.includes("sneak-m1"), after);
  let next = "";
  for (let i = 0; i < 60 && !next; i++) { const t = (await storyNow(page)) || (await pieceNow(page)); if (t) next = t; else await sleep(100); }
  g.check("the story goes on to the ending piece (no line said twice)", next === "ch4-end", next);
  g.check("no page errors from the house's end to the ending", errors.length === 0, errors);
  await ctx.close();
}

// ---------- 2. SKIP in the dance: the story shows the song, then the ending ----------
{
  const { ctx, page, errors, song } = await openAtHouse();
  g.check("(skip run) the reunion piece opens", await waitPiece(page, "ch4-reunion"));
  await page.evaluate(() => {}); // the dance: play the talk fast, by the piece's own clock
  await pc(page, "(() => { a.S.heard = 9; a.S.cur = null; a.S.step = 'fadeIn'; return true; })()");
  await waitFor(page, "a.S.step === 'dance'", 4000);
  await tap(page, "skip");
  g.check("SKIP closes the piece at the dance", await waitGone(page));
  const said = [];
  for (let i = 0; i < 40 && said.length < 8; i++) {
    const t = (await storyNow(page)) || ((await pieceNow(page)) === "ch4-end" ? "piece:ch4-end" : "");
    if (t && said[said.length - 1] !== t) said.push(t);
    await tapBig(page);
    await sleep(400);
  }
  g.check("after a SKIP the story shows the song (the lines not yet seen), in order, then the ending", JSON.stringify(said.slice(0, 7)) === JSON.stringify(song.map((l) => l[1])) && said[7] === "piece:ch4-end", said);
  g.check("no page errors after a SKIP", errors.length === 0, errors);
  await ctx.close();
}

// ---------- 3. SKIP at once: every line is shown by the story ----------
{
  const { ctx, page, errors, port } = await openAtHouse();
  await waitPiece(page, "ch4-reunion");
  await tap(page, "skip");
  g.check("(skip at once) SKIP closes the piece", await waitGone(page));
  const said = [];
  for (let i = 0; i < 40 && said.length < 3; i++) {
    const t = await storyNow(page);
    if (t && said[said.length - 1] !== t) said.push(t);
    await tapBig(page);
    await sleep(400);
  }
  g.check("then the story shows the port's lines from the first, in order", JSON.stringify(said) === JSON.stringify(port.slice(0, 3).map((l) => l[1])), said);
  g.check("no page errors on an early SKIP", errors.length === 0, errors);
  await ctx.close();
}

// ---------- 4. ↺ on the port opens the piece again (the restart checkpoint) ----------
{
  const { ctx, page, errors } = await openAtHouse();
  await waitPiece(page, "ch4-reunion");
  await tap(page, "skip");
  await waitGone(page);
  await sleep(300);
  const before = await page.evaluate(() => ({ phase: window.__ss.ch4.phase }));
  await page.evaluate(() => window.__ss.sectionReset());
  g.check("↺ while the port's lines are being shown opens the reunion piece again", before.phase === "m5i" && (await waitPiece(page, "ch4-reunion")), before);
  const twice = await page.evaluate(() => { window.__ss.sectionReset(); return document.querySelectorAll("#ssq-piece").length; });
  g.check("(↺ while the piece is up does not open a second one)", twice === 1, twice);
  g.check("no page errors on a restart", errors.length === 0, errors);
  await ctx.close();
}

// ---------- 5. Sideways: the dance still fits, its spot is still a 44 px target ----------
{
  const { ctx, page, errors } = await openAtHouse(null, { width: 844, height: 390 });
  await waitPiece(page, "ch4-reunion");
  await pc(page, "(() => { a.S.heard = 9; a.S.cur = null; a.S.step = 'fadeIn'; return true; })()");
  await waitFor(page, "!!a.core.spotNow()", 6000);
  const fit = await pc(page, "(() => { const p = a.people(), W = a.U.W, H = a.U.H; return { all: Object.values(p).every((b) => b.x >= -8 && b.x + b.w <= W + 8 && b.y >= 50 && b.y + b.h <= H - 70), spot: a.U.spot.r * 2 >= 44 }; })()");
  g.check("sideways (844x390) everyone in the dance is on the screen and the spot is a 44 px target", fit.all && fit.spot, fit);
  g.check("(and it can be danced: a hit by touch)", await hitSpot(page));
  g.check("no page errors sideways", errors.length === 0, errors);
  await ctx.close();
}

// ---------- 6. The old port walk and the four-press DANCE are gone ----------
{
  const src = ["ch4-game", "ch4-rooms", "ch4-pictures"].map((f) => readFileSync(join(root, "src", "modules", f + ".js"), "utf8")).join("\n");
  const gone = ["function z6", "function v6", "function d2", "let U6", 'id: "dance"', 'id: "sing"', "m5d", "H.wook", "H.follow", "H.met", "H.dance", "WOOKIE?!", "Squatch: go get Mops", "Squatch: dance with Mops"];
  g.check("the old port walk, the four-press DANCE, its spots and chips are gone from src/game", gone.every((t) => !src.includes(t)), gone.filter((t) => src.includes(t)));
  g.check("the port opens its piece with the fallback pattern", /window\.SSQ\.beat\("ch4-reunion"\)/.test(src) && /\(b && b\.open\(done\)\) \|\| done\(null\)/.test(src.slice(src.indexOf("function openPort"))));
  const cap = readFileSync(join(root, "src", "game", "25-capture.js"), "utf8");
  g.check("the port has a restart checkpoint (m5i) that opens its piece again", /m5i: \(\) => \(window\.SSQ && window\.SSQ\.pieceUp && window\.SSQ\.pieceUp\(\) \? 0 : g2\(\)\)/.test(cap));
}

await g.finish("ch4-reunion");
