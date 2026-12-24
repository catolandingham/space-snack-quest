/**
 * Chapter 4's stand, played as one piece (pieces/ch4-stand.html, src/modules/ch4-stand.js), with real touch taps at
 * 390x844, the way a phone plays it:
 *   - the stand opens as a piece from the story's stand beat (b2), and the catches and the sneaky star from the dock
 *     come through it unchanged,
 *   - nothing moves on by itself: every line and the poster picture wait for NEXT, Mops's READ and KNOCK wait for their
 *     tap, and each of the five hugs is its own tap (a tap too soon after the last one waits),
 *   - the thirteen lines are the old stand's lines plus the two approved new ones (2026-12-13, "yes to all five"), in order, word for word:
 *     Mops's "I saw this on Phobos. I should have said." after "...That's ME?", and Dad's "And a janitor! Broom's round the back, friend."
 *     in place of the "goats wait outside... Health rules" line,
 *   - Mops wheels the old crate (Squatch inside, his eyes over the top board) up to the door, and Squatch climbs out of it on "Come on out, kiddo.",
 *   - nothing hunts him after the hugs (cones off for good, as before),
 *   - the board is a plain menu (Brian, 2026-12-12: no flip, no birthday stack, no "Every year. Just in case."),
 *   - no cake at the stand (Brian, 2026-12-13: the family's cake is eaten inside, in the house: tests/ch4-house.mjs); after Dad's welcome the goat rule comes straight up,
 *   - his eyes show INSIDE the crate, in the dark gap under its top board (Chapter 1's crate), not above its top edge,
 *   - the poster says the crate was the family's (FAMILY.name) and Mops says "Your crib was their crate.", and the story says "ship", not "van",
 *   - SKIP closes the piece; the story then says the lines not yet read, so nothing is lost,
 *   - every tap target is at least 44 px, no yellow shows while there is nothing to tap, and the yellow label never
 *     covers anyone,
 *   - the old stand code is gone from src/game.
 *   node tests/ch4-stand.mjs
 */
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { startGame, root, sleep } from "./game-page.mjs";
import { FAMILY, SNACK } from "../src/modules/snack-name.js";

const g = await startGame({ port: 9194, name: "ch4-stand" });
const PHONE = { width: 390, height: 844 };
const touch = async (page) => page.setViewport({ ...PHONE, deviceScaleFactor: 1, isMobile: true, hasTouch: true });

// The old stand, before the piece (main at 81560e86), read from git so the list cannot drift.
const OLD_REF = "81560e86";
const old4 = (() => { try { return execFileSync("git", ["show", `${OLD_REF}:src/game/40-ch4.js`], { cwd: root, encoding: "utf8" }); } catch (e) { return ""; } })();
// {name} and {family} are the snack's name from the game (window.SSQ.snack), never spelled here.
const LINES = [
  ["mops", "Stay behind the crate, kiddo. Let me look first."],
  ["mops", `...Lost in a ${FAMILY.name} crate.`],        // Brian's approved words, 2026-12-12 (the old: "...Lost in a {name} shipment.")
  ["mops", "Your crib was their crate."],            // approved (the old: "Your crib was a {name} crate.")
  ["sq", "...That's ME?"],
  ["mops", "I saw this on Phobos. I should have said."], // outline, NEW (Brian, 2026-12-13)
  ["mom", "Can I help you, goat?"],
  ["mops", "I think I found something of yours."],
  ["mops", "Come on out, kiddo."],
  ["mom", "Harry? ...HARRY! It's you!"],
  ["dad", "Come in, come in! {family}!"],
  ["dad", "And a janitor! Broom's round the back, friend."], // outline, NEW (Brian, 2026-12-13)
  ["sq", "Go wait on the ship, Mops. Just for a bit."], // approved (the old: "Go wait in the van, Mops. Just for a bit.")
  ["mops", "...Sure, kiddo."],
];
const oldHasLine = (t) => t.split(/\{name\}|\{family\}/).every((part) => !part.trim() || old4.includes(part));
const APPROVED = [`...Lost in a ${FAMILY.name} crate.`, "Your crib was their crate.", "Go wait on the ship, Mops. Just for a bit.", "I saw this on Phobos. I should have said.", "And a janitor! Broom's round the back, friend."]; // Brian's 2026-12-12 and 2026-12-13 answers
g.check("the thirteen lines are the old stand's (read from git), except the five Brian approved (2026-12-12 and 2026-12-13)", !!old4 && LINES.every(([, t]) => APPROVED.includes(t) || oldHasLine(t)) && APPROVED.every((t) => LINES.some((l) => l[1] === t) && !oldHasLine(t)), LINES.filter(([, t]) => !APPROVED.includes(t) && !oldHasLine(t)));
const SIGNS = ["MISSING", "HARRY", "MENU", "our baby HARRY", "Lost in a", "Please bring him home."];
const NEW_SIGNS = [`${FAMILY.name} crate.`]; // the poster's last line, approved 2026-12-12 (the old: "{NAME} shipment")
const LABELS = ["READ · poster", "KNOCK · door", "HUG! · Mom and Dad"];
const CHIPS = ["Mops: read the poster on the stand", "Mops: knock on the door", "Squatch: hug Mom and Dad"];
const oldSign = (t) => old4.includes(t) || old4.includes(t.replace("·", "\\xB7")) || (t.includes(" · ") && t.split(" · ").every((p) => old4.includes(`"${p}"`)));
g.check("every sign, label and chip the piece draws is in the old stand (read from git), apart from the approved poster line", SIGNS.concat(LABELS, CHIPS).every(oldSign), SIGNS.concat(LABELS, CHIPS).filter((t) => !oldSign(t)));
const CHROME = ["NEXT", "SKIP \u00b7 scene", "Squatch", "Mops", "Mom", "Dad"];

const spyText = (page) =>
  page.evaluateOnNewDocument(() => {
    if (!/\/pieces\/ch4-stand\.html/.test(location.pathname)) return;
    const seen = (window.top.__stText = window.top.__stText || []);
    const orig = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function (t, ...r) {
      try { const s = String(t); if (!seen.includes(s)) seen.push(s); } catch (e) {}
      return orig.call(this, t, ...r);
    };
  });
const st = (page, expr) => page.evaluate(new Function(`const f = document.getElementById("ssq-piece"); const a = f && f.title === "ch4-stand" && f.contentWindow && f.contentWindow.__st; return (${expr});`));
const pieceNow = (page) => page.evaluate(() => { const f = document.getElementById("ssq-piece"); return f ? f.title : ""; });
async function waitFor(page, expr, ms = 8000) { for (let t = 0; t < ms; t += 50) { if (await st(page, expr)) return true; await sleep(50); } return false; }
// (2026-12-12) the stand's piece is gone; the van's piece (ch4-slip) may already be up after it
async function waitGone(page, ms = 8000) { for (let t = 0; t < ms; t += 100) { if ((await pieceNow(page)) !== "ch4-stand") return true; await sleep(100); } return false; }
async function tap(page, id, i = 0) {
  if (id === "skip") await waitFor(page, "a && a.U.buttons.some((b) => b.id === 'skip')", 6000); // (the game's SKIP comes up 3 seconds into a scene: tests/scene-skip.mjs)
  const r = await st(page, `a && a.U.${id === "next" || id === "skip" ? "buttons.find((b) => b.id === " + JSON.stringify(id) + ")" : "targets[" + JSON.stringify(id) + "] && a.U.targets[" + JSON.stringify(id) + "][" + i + "]"}`);
  if (!r) return false;
  await page.touchscreen.tap(r.x + r.w / 2, r.y + r.h / 2);
  await sleep(60);
  return true;
}
const yellowCount = (page) =>
  st(page, `(() => { const c = f.contentDocument.querySelector("canvas"); const d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d.length; i += 16) if (Math.abs(d[i] - 255) < 14 && Math.abs(d[i + 1] - 207) < 18 && Math.abs(d[i + 2] - 51) < 30) n++; return n; })()`);
const labelHits = (page) => st(page, `(() => { const L = a.labels(), K = a.keepClear(); let n = 0; for (const id in L) for (const b of K) { const l = L[id]; const w = Math.min(l.x + l.w, b.x + b.w) - Math.max(l.x, b.x), h = Math.min(l.y + l.h, b.y + b.h) - Math.max(l.y, b.y); if (w > 0 && h > 0) n++; } return { n, labels: Object.keys(L).length }; })()`);
const lineUp = (page) => st(page, "a.core.lineUp() && [a.core.lineUp().who, a.core.lineUp().text]");
// Read one line: it must still be up after a wait (never moves on by itself), then NEXT.
async function readOne(page, wait = 700) {
  const l = await lineUp(page);
  if (!l) return null;
  await sleep(wait);
  const still = await lineUp(page);
  await tap(page, "next");
  await sleep(200);
  return still && still[1] === l[1] ? l : ["MOVED ON BY ITSELF", l[1]];
}
async function tapBig(page) {
  const r = await page.evaluate(() => { const b = document.querySelector('[role="button"]'); if (!b) return null; const q = b.getBoundingClientRect(); return { x: q.x + q.width / 2, y: q.y + q.height / 2 }; });
  if (r) await page.touchscreen.tap(r.x, r.y);
  return r;
}
const storyLine = (page) => page.evaluate(() => { const c = window.__ss.op.cur; return c && c.b ? c.b.text : ""; });
async function openStand(beforeGoto, caught = 0) {
  const run = await g.open("?ch=4", PHONE, async (page) => { await touch(page); beforeGoto && (await beforeGoto(page)); });
  const { page } = run;
  await sleep(1500);
  await page.evaluate((caught) => {
    const ss = window.__ss, n = ss.op;
    ss.op.q = []; ss.op.cur = null;
    ss.ch4Start(); ss.ch4.caught = caught; caught === 0 && n.found.add("sneak-m1");
    window.__starsBefore = n.stars;
    ss.sceneM2();
  }, caught);
  const up = await (async () => { for (let i = 0; i < 100; i++) { if ((await pieceNow(page)) === "ch4-stand" && (await st(page, "a && a.U.frame > 2"))) return true; await sleep(100); } return false; })();
  const snack = await page.evaluate(() => ({ name: window.SSQ.snack("name"), family: window.SSQ.snack("family") }));
  const want = LINES.map(([w, t]) => [w, t.replace("{name}", snack.name).replace("{family}", snack.family)]);
  return { ...run, up, snack, want };
}

// ---------- 1. The whole stand, tap by tap ----------
{
  const { ctx, page, errors, up, want } = await openStand(spyText, 0);
  g.check("the stand opens as a piece from the story's stand beat", up);
  g.check("no yellow while a line is up and there is nothing to tap", (await yellowCount(page)) === 0, await yellowCount(page));
  const r0 = await st(page, "a.rects()");
  g.check("NEXT is at least 44 px, and SKIP is not up yet (the game's rule: 3 seconds in; tests/scene-skip.mjs)", r0.next && r0.next.w >= 44 && r0.next.h >= 44 && !r0.skip, r0);
  const got = [await readOne(page, 1500)];
  g.check("Squatch is behind the crate (only his eyes), and Mops does not go to the poster by himself", await waitFor(page, "a.S.sq.hidden && !a.S.mo.walk && a.S.step === 'poster'", 6000));
  await sleep(1200);
  g.check("(1.2 s later Mops is still waiting; the poster is the goal, and nothing else on the board can be tapped)", await st(page, "a.S.step === 'poster' && a.core.goal() === 'poster' && a.core.taps().length === 0"));
  // EYES (Brian, 2026-12-12): inside the crate, in the dark gap under its top board, like Chapter 1's crate (pickup-art.js drawPkCrate): y0 + 0.18 h
  const eyes = await st(page, "a.eyes()");
  g.check("his eyes are drawn INSIDE the crate box, at 0.18 of its height under the top edge, centred on it", !!eyes && eyes.y > eyes.crate.y0 && eyes.y < eyes.crate.y1 && Math.abs(eyes.y - (eyes.crate.y0 + 0.18 * (eyes.crate.y1 - eyes.crate.y0))) < 0.5 && Math.abs(eyes.x - (eyes.crate.x0 + eyes.crate.x1) / 2) < 0.5, eyes);
  g.check("the goal shows yellow (its band and label)", (await yellowCount(page)) > 50);
  const hits = [await labelHits(page)];
  const r1 = await st(page, "a.rects()");
  g.check("every tap target is at least 44 px", Object.values(r1).every((r) => r.w >= 44 && r.h >= 44), r1);
  g.check("the menu board cannot be tapped: it has no flip and no birthday stack", (await st(page, "a.click('menu')")) === false && !(await st(page, "!!a.U.targets.menu")));
  await tap(page, "poster");
  g.check("READ · poster: Mops walks to it, and the MISSING picture waits for NEXT", await waitFor(page, "a.S.panel === 'poster'", 6000) && (await sleep(1000), await st(page, "a.S.panel === 'poster'")));
  await tap(page, "next");
  for (let i = 0; i < 4; i++) got.push(await readOne(page)); // "Lost in...", "Your crib...", "...That's ME?", Mops's new "I saw this on Phobos. I should have said."
  g.check("Mops does not knock by himself; the door is the goal", (await sleep(1000), await st(page, "a.S.step === 'knock' && a.core.goal() === 'door' && a.S.door === 0")));
  hits.push(await labelHits(page));
  await tap(page, "door");
  g.check("KNOCK · door: Mops walks over and knocks, the door opens, and Mom comes out", await waitFor(page, "a.S.step === 'door' && a.S.mom.on && a.S.door >= 1", 9000));
  got.push(await readOne(page)); // Mom: "Can I help you, goat?"
  const crate0 = await st(page, "({ x: a.S.crate.x, y: a.S.crate.y })");
  g.check("Mops wheels the old crate forward to the door (it moves, Mops pushes it, Squatch stays inside with his eyes over the top board), and then says \"I think I found something of yours.\"", await waitFor(page, "a.S.step === 'wheeled' && !!a.core.lineUp() && a.core.lineUp().idx === 6", 12000));
  const crate1 = await st(page, "({ x: a.S.crate.x, y: a.S.crate.y, hidden: a.S.sq.hidden, sqx: a.S.sq.x, mox: a.S.mo.x })");
  g.check("the crate really moved (about 80 px right), Squatch is still in it and went with it, Mops is at its side", crate1.x - crate0.x > 40 && crate1.hidden && Math.abs(crate1.sqx - crate1.x) < 1 && crate1.mox < crate1.x - 70, { crate0, crate1 });
  const eyes2 = await st(page, "a.eyes()");
  g.check("his eyes are still in the dark gap under the top board, now at the crate's new place", !!eyes2 && Math.abs(eyes2.y - (eyes2.crate.y0 + 0.18 * (eyes2.crate.y1 - eyes2.crate.y0))) < 0.5);
  for (let i = 0; i < 2; i++) got.push(await readOne(page));
  g.check("Squatch comes out from behind the crate, and Dad steps out beside Mom", await waitFor(page, "a.S.step === 'harry' && !a.S.sq.hidden && a.S.dad.on", 9000));
  got.push(await readOne(page));
  g.check("then the hug is the goal, and no hug happens by itself", (await sleep(1500), await st(page, "a.S.step === 'hug' && a.S.hugs === 0 && a.core.goal() === 'hug'")));
  hits.push(await labelHits(page));
  g.check("the yellow label never covers Mops, Squatch, Mom or Dad (poster, door, hug)", hits.every((h) => h && h.labels === 1 && h.n === 0), hits);
  const hugs = [];
  for (let i = 0; i < 5; i++) { await tap(page, "hug"); hugs.push(await st(page, "a.S.hugs")); await sleep(700); hugs.push(await st(page, "a.S.hugs + ':' + a.S.step")); }
  g.check("HUG! five times: each tap is one hug, and nothing moves on until the fifth", JSON.stringify(hugs) === JSON.stringify([1, "1:hug", 2, "2:hug", 3, "3:hug", 4, "4:hug", 5, "5:after"]), hugs);
  g.check("a tap right on top of the last hug does not count twice", await st(page, "(() => { const S = a.S; const was = { step: S.step, hugs: S.hugs, last: S.lastHug }; S.step = 'hug'; S.hugs = 1; S.lastHug = S.t; const r = a.click('hug'); const n = S.hugs; Object.assign(S, { step: was.step, hugs: was.hugs, lastHug: was.last }); return r === false && n === 1; })()"));
  got.push(await readOne(page)); // Dad's welcome: "Come in, come in! ..."
  const sizes = await st(page, "({ sq: a.size.squatch, mom: a.size.mom, dad: a.size.dad })");
  g.check("Squatch is drawn at his normal size beside Mom and Dad (the shared squatch art at 64, Mom 1.15 and Dad 1.25 of it)", !!sizes && Math.abs(sizes.mom / sizes.sq - 1.15) < 0.001 && Math.abs(sizes.dad / sizes.sq - 1.25) < 0.001, sizes);
  // THE CAKE MOVED INSIDE (Brian, 2026-12-13: the cake should be eaten inside and should fizz, not outside): after Dad's welcome the stand goes straight on to the goat rule
  g.check("no cake at the stand: after Dad's welcome the goat rule comes straight up (no cake step, no plate, no yellow goal, no dead pause)", (await waitFor(page, "a.S.step === 'after' && !!a.core.lineUp() && a.core.lineUp().idx === 10", 1500)) && (await st(page, "a.core.goal() === null && a.S.cake === undefined && a.U.targets.cake === undefined && !a.S.ate")), await st(page, "({ step: a.S.step, line: a.core.lineUp() && a.core.lineUp().idx })"));
  g.check("(no cake code is left in the stand piece)", !/drawCake|tapCake|onFizz|fizzSeconds|S_SPOT\.cake|sqCake/.test(readFileSync(join(root, "pieces", "ch4-stand.html"), "utf8")));
  for (let i = 0; i < 3; i++) got.push(await readOne(page));
  g.check("the thirteen lines are the old stand's plus the two new approved ones, in order, each waiting for NEXT", JSON.stringify(got) === JSON.stringify(want), got);
  g.check("after the last line the piece closes", await waitGone(page));
  const drawn = await page.evaluate(() => window.top.__stText || []);
  const allowed = want.map((l) => l[1]).concat(SIGNS, LABELS, CHIPS, CHROME, [`Lost in a`, ...NEW_SIGNS, `— ${(await page.evaluate(() => window.SSQ.snack("family")))}, Crater Row`, await page.evaluate(() => window.SSQ.snack("FAMILY"))]);
  const ok = (t) => allowed.some((a) => a === t || (` ${a} `).includes(` ${t} `));
  g.check("every word the piece drew is an old stand line, sign, label or button, word for word", drawn.length > 10 && drawn.every(ok), drawn.filter((t) => !ok(t)));
  g.check("the poster's fourth line and Mops's line at it are drawn with the family's name filled in, no braces left", drawn.includes(`${FAMILY.name} crate.`) && got.some((l) => l[1] === `...Lost in a ${FAMILY.name} crate.`) && drawn.some((t) => t !== `${FAMILY.name} crate.` && t.includes(FAMILY.name.split(" ")[0]) && ` ...Lost in a ${FAMILY.name} crate. `.includes(` ${t} `)) && !drawn.some((t) => /[{}]/.test(t)), drawn.filter((t) => /crate|Lost|[{}]/.test(t)));
  await sleep(800);
  const after = await page.evaluate(() => { const n = window.__ss.op; return { found: [...n.found].filter((f) => /sneak-m1|poster4|menu/.test(f)), caught: window.__ss.ch4.caught, starsUp: n.stars - window.__starsBefore, q: n.q.length }; });
  g.check("the dock's sneaky star and the catch count come through the stand unchanged; the poster is kept and there is no menu secret", after.found.includes("sneak-m1") && after.found.includes("poster4") && !after.found.includes("menu") && after.caught === 0 && after.starsUp === 0, after); // the menu secret paid 50 stars; the fizz pays nothing (no star count changes)
  g.check("the story goes on to the van (its piece opens: tests/ch4-house.mjs)", await (async () => { for (let i = 0; i < 80; i++) { const r = await page.evaluate(() => window.__ss.ch4.phase); if (r === "m3i") return true; await sleep(100); } return false; })());
  g.check("nothing hunts him after the hugs (cones off for good)", await page.evaluate(() => window.__ss.op.log.some((l) => /cones off for good: hugged on Mars/.test(l.text))));
  g.check("no page errors on the whole stand", errors.length === 0, errors);
  await ctx.close();
}

// ---------- 2. SKIP early: the story says every line not yet read ----------
{
  const { ctx, page, errors, up, want } = await openStand(null, 2);
  g.check("(skip run) the stand opens", up);
  await readOne(page);
  await waitFor(page, "a.S.step === 'poster'", 6000);
  await tap(page, "skip");
  g.check("SKIP closes the piece", await waitGone(page));
  const said = [];
  for (let i = 0; i < 40 && said.length < 12; i++) {
    const t = await storyLine(page);
    if (t && said[said.length - 1] !== t) said.push(t);
    await tapBig(page);
    await sleep(450);
  }
  g.check("after a SKIP the story says the twelve lines not yet read, in order", JSON.stringify(said) === JSON.stringify(want.slice(1).map((l) => l[1])), said);
  g.check("(the catches from the dock come through: 2)", (await page.evaluate(() => window.__ss.ch4.caught)) === 2);
  g.check("no page errors after a SKIP", errors.length === 0, errors);
  await ctx.close();
}

// ---------- 3. SKIP late: nothing is said twice ----------
{
  const { ctx, page, errors, up, want } = await openStand(null, 0);
  g.check("(late skip run) the stand opens", up);
  await st(page, "(() => { a.S.heard = 13; return true; })()");
  await tap(page, "skip");
  g.check("SKIP at the very end closes the piece and the story says nothing again; it goes on to the van", (await waitGone(page)) && (await (async () => { for (let i = 0; i < 80; i++) { const r = await page.evaluate(() => [window.__ss.ch4.phase === "m3i" ? "van" : "", window.__ss.op.cur && window.__ss.op.cur.b ? window.__ss.op.cur.b.text : ""]); if (r[1] && want.some((l) => l[1] === r[1])) return false; if (r[0] === "van") return true; await sleep(100); } return false; })()));
  g.check("no page errors after a late SKIP", errors.length === 0, errors);
  await ctx.close();
}

// ---------- 4. The old stand code is gone ----------
{
  const src = ["ch4-game", "ch4-rooms", "ch4-pictures"].map((f) => readFileSync(join(root, "src", "modules", f + ".js"), "utf8")).join("\n");
  const gone = ["Locals are scared", "function E6", "function k6", 'id: "poster"', 'id: "sdoor"', 'id: "hug"', 'id: "menu"', 'l === "poster4"', 'l === "menu4"', "m2h:", '"m2:knock"', 'ringOf("sdoor")', 'ringOf("poster")', '"PRETZELS"'];
  g.check("the old stand's spots, steps, chips, pictures and crate are gone from src/game", gone.every((t) => !src.includes(t)), gone.filter((t) => src.includes(t)));
  g.check("the stand beat opens the piece with the fallback pattern", /window\.SSQ\.beat\("ch4-stand"\)/.test(src) && /b && b\.open\(done\)/.test(src));
}

// ---------- 5. The words (the cake is eaten in the house now: tests/ch4-house.mjs) ----------
{
  const stand = readFileSync(join(root, "pieces", "ch4-stand.html"), "utf8");
  const game = readFileSync(join(root, "src", "modules", "ch4-game.js"), "utf8");
  const rooms = readFileSync(join(root, "src", "modules", "ch4-rooms.js"), "utf8");
  const both = stand + game + rooms;
  // The family's name comes from the game (snack-name.js) everywhere in the page: it is typed in nowhere, and the two places that had it typed in
  // (Mops's line at the poster, the poster's own fourth line) ask for the given name, so the words on screen are the same.
  g.check("the stand's page never types the family's name in: Mops's poster line and the poster's fourth line use the given name", !stand.includes(FAMILY.name) && !stand.includes(FAMILY.NAME) && stand.includes('text: "...Lost in a {family} crate."') && stand.includes('"Lost in a", "{family} crate.", "Please bring him home."'), { typed: stand.split("\n").map((l, i) => (l.includes(FAMILY.name) || l.includes(FAMILY.NAME) ? i + 1 : 0)).filter(Boolean) });
  g.check("no BDAY, HARRY'S board, birthday stack, 'every year' or flip is left at the stand (the piece, the story's fallback, the old rooms)", !/BDAY|HARRY'S|BIRTHDAY|every year|Every year|menuFlip|stackFlip|tapMenu/.test(both));
  g.check("no 'van', no station snack name and no 'shipment' left in the stand's words or the story's stand and van lines", !/\bvan\b|shipment/.test(both) && !both.includes(SNACK.NAME) && !both.includes(SNACK.name) && !/snack\("name"/.test(game));
}

// (The door is not on the list since 2026-12-23: the people are twice the size and stand in front of it, and a bubble sits just above its
// speaker's head, so it may cross the doorway. It may never cross a face, the poster, the menu or the sign; tests/ch4-look.mjs checks the faces and the gap.)
// ---------- 7. Every line's bubble, name tag and tail keep off the poster, the menu, the stand's sign, the crate and every face (Brian, 2026-12-12) ----------
{
  const { ctx, page, up } = await openStand(null, 0);
  g.check("(the stand is up for the bubble sweep)", up);
  const A = (js) => st(page, js);
  const bad = [];
  let n = 0, hugAt = 0, doorLine = null;
  for (let i = 0; i < 4000; i++) {
    const r = await A(`(() => { if (!a) return null; a.tick(0.05); const l = a.core.lineUp(); return { l: l && [l.who, l.text], goal: a.core.goal(), panel: a.S.panel }; })()`);
    if (!r) break;
    if (r.l) {
      n++;
      const h = await A(`(() => { const who = ${JSON.stringify(r.l[0])}, b = a.U.bubbleRect, hd = a.headOf(who), ko = a.keepOut(who), W = a.U.W, H = a.U.H;
        const hit = (p, q) => p.x < q.x + q.w && p.x + p.w > q.x && p.y < q.y + q.h && p.y + p.h > q.y;
        const c2 = document.createElement("canvas").getContext("2d"); c2.font = "800 17px system-ui, sans-serif"; const tag = { x: b.x + 16, y: b.y - 24, w: c2.measureText({ sq: "Squatch", mops: "Mops", mom: "Mom", dad: "Dad" }[who]).width + 22, h: 26 }, hc = { x: (hd.x0 + hd.x1) / 2, y: (hd.y0 + hd.y1) / 2 };
        const P = { x: Math.max(b.x, Math.min(b.x + b.w, hc.x)), y: Math.max(b.y, Math.min(b.y + b.h, hc.y)) };
        const tail = { x: Math.min(P.x, hc.x) - 2, y: Math.min(P.y, hc.y) - 2, w: Math.abs(P.x - hc.x) + 4, h: Math.abs(P.y - hc.y) + 4 };
        const own = [["poster", a.D.poster], ["menu", a.D.menu]].map(([name, r]) => ({ name: "own:" + name, x: a.U.ox + r.x * a.U.k, y: a.U.oy + r.y * a.U.k, w: r.w * a.U.k, h: r.h * a.U.k })); // (measured from the stand's own table, not from keepOut)
        const hits = []; for (const o of own) { if (hit(b, o)) hits.push("bubble:" + o.name); if (hit(tag, o)) hits.push("tag:" + o.name); } for (const o of ko) { if (hit(b, o)) hits.push("bubble:" + o.name); if (hit(tag, o)) hits.push("tag:" + o.name); if (hit(tail, o) && o.name !== "goal") hits.push("tail:" + o.name); }
        if (b.x < 0 || b.y - 24 < 0 || b.x + b.w > W || b.y + b.h > H) hits.push("offscreen");
        return hits; })()`);
      h && h.length && bad.push({ n, who: r.l[0], text: r.l[1].slice(0, 30), h });
      /found something of yours/.test(r.l[1]) && (doorLine = { who: r.l[0], hits: h });
      await A(`a.click("next")`); await sleep(30); continue;
    }
    if (r.panel) { await A(`a.click("next")`); continue; }
    if (r.goal) { if (r.goal === "hug") { if (Date.now() - hugAt < 700) { await sleep(50); continue; } hugAt = Date.now(); } await A(`a.click(${JSON.stringify(r.goal)})`); await sleep(20); }
  }
  g.check("the sweep saw at least 20 lines", n >= 20, n);
  g.check("the door line \"I think I found something of yours.\" was in the sweep, and its bubble, tag and tail clear Mom's WHOLE body (not only her face)", !!doorLine && doorLine.who === "mops" && doorLine.hits.length === 0, doorLine);
  g.check("no bubble, name tag or tail covers the MISSING poster, the MENU board, the stand's sign, the crate, or Mops, Squatch, Mom or Dad", bad.length === 0, bad);
  console.log("NOTE stand bubble sweep: " + n + " lines, " + bad.length + " with a hit");
  await ctx.close();
}

// ---------- 8. no outline line across the mouth of a bubble's tail (Brian, 2026-12-10 and 2026-12-12; main's PR #279) ----------
// The seam patch that covers the bubble's own outline reached only 1.5 px past the edge, which left a hairline. It now reaches lw / 2 + 1.2, never past a
// third of a short tail. Every Chapter 4 piece's tail copy (ssTail) and the engine's (bubble-tail.js) must carry the new line, not `o = 1.5`.
{
  const files = ["pieces/searchlight.html", "pieces/ch4-stand.html", "pieces/ch4-slip.html", "pieces/ch4-house.html", "pieces/reunion.html", "pieces/theend.html", "src/modules/bubble-tail.js"];
  const old = [], missing = [];
  for (const f of files) {
    const src = readFileSync(join(root, f), "utf8"), copies = [...src.matchAll(/function (?:ssTail|drawBubbleTail)\b[\s\S]*?\n\}/g)].map((m) => m[0]);
    copies.length === 0 && missing.push(f + " (no tail function)");
    for (const c of copies) { /\bo = 1\.5\b/.test(c) && old.push(f); /o = Math\.min\(lw \/ 2 \+ 1\.2, Math\.max\(1\.5, Math\.hypot\(tip\.x - base\.x, tip\.y - base\.y\) \* 0\.35\)\)/.test(c) || missing.push(f); }
  }
  g.check("the tail's seam patch is the new one in every Chapter 4 piece and the engine (no old `o = 1.5` left)", old.length === 0 && missing.length === 0, { old, missing });
}

await g.finish("ch4-stand");
