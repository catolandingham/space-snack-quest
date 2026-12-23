/**
 * ZIP'S RIDDLES, the shelf game on ship rides 2 and 3 (ship/riddles.html, words in ship/riddles-data.js). Played with real
 * mouse taps; what is on screen is read from the words the page draws and from its pixels.
 *   - all 81 riddles, their answers and Zip's lines are the ones in pieces/zipriddles.html, word for word (and never change by accident)
 *   - a wrong answer greys out and costs nothing; a right one shows that riddle's own reply; a round is 5; the end card's buttons work
 *   - no riddle comes back until all 81 have been asked, also when the game is opened again
 *   - Zip's head, the lettering, the answers and the gaps are big enough, and nothing is cut off at 390x844, 390x640 and 844x390
 *   - it opens from the shelf of ride 2, the shelf of ride 3 and the games page, and comes back
 *   node tests/ship-riddles.mjs      (SSQ_SHOTS=<folder> saves the pictures there)
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import vm from "node:vm";
import { startGame, root, sleep, PORT_OFFSET } from "./game-page.mjs";

const PORT = 9420;
const g = await startGame({ port: PORT, name: "ship-riddles" });
const origin = `http://127.0.0.1:${PORT + PORT_OFFSET}`;
const SHOTS = process.env.SSQ_SHOTS || join(root, "tests", "out", "ship-riddles");
mkdirSync(SHOTS, { recursive: true });

// ---- the words ----
const run = (code, names) => vm.runInNewContext(`${code}\n;JSON.stringify({ ${names} })`);
const { ZIP_RIDDLES: DATA, ZIP_SAYS: SAYS } = JSON.parse(run(readFileSync(join(root, "ship", "riddles-data.js"), "utf8"), "ZIP_RIDDLES, ZIP_SAYS"));
g.check("there are 81 riddles, no two alike", DATA.length === 81 && new Set(DATA.map((r) => r.q)).size === 81, DATA.length);
g.check("each has a question, a right answer and two wrong ones, all different", DATA.every((r) => r.q && r.show && r.wrong.length === 2 && new Set([r.show, ...r.wrong]).size === 3));
const HASH = "16439019deb706f5"; // the words as they were copied on 2026-12-23; a wording change the owner asks for changes this line too
const hash = createHash("sha256").update(JSON.stringify([DATA, SAYS])).digest("hex").slice(0, 16);
g.check("no riddle, answer or reply has changed since it was copied", hash === HASH, hash);
const OLD = join(root, "pieces", "zipriddles.html");
if (existsSync(OLD)) {
  const src = readFileSync(OLD, "utf8"), cut = (a, b) => src.slice(src.indexOf(a), src.indexOf(b, src.indexOf(a)) + b.length);
  const old = JSON.parse(run(cut("const RIDDLES = [", "\n];"), "RIDDLES")).RIDDLES;
  const off = old.map((r, i) => (JSON.stringify(r) === JSON.stringify(DATA[i]) ? null : r.q)).filter(Boolean);
  g.check("every riddle matches pieces/zipriddles.html word for word", old.length === DATA.length && off.length === 0, off);
  const line = (k) => JSON.parse((src.match(new RegExp(`^  ${k}: (.*),$`, "m")) || [])[1] || "null");
  const offSays = Object.keys(SAYS).filter((k) => JSON.stringify(line(k)) !== JSON.stringify(SAYS[k]));
  g.check("Zip's other lines match pieces/zipriddles.html word for word", offSays.length === 0, offSays);
} else console.log("NOTE pieces/zipriddles.html is gone: ship/riddles-data.js is the only copy of the riddles");

// ---- helpers ----
const errors = [];
const { ctx, page } = await g.open("?ch=2", { width: 390, height: 844 }, async (p) => {
  p.on("pageerror", (e) => errors.push(String(e && e.message ? e.message : e)));
  await p.evaluateOnNewDocument(() => { // write down every word a canvas draws, with its real size and place on the screen
    window.SHIP_DEBUG = true; window.__drawn = [];
    const P = CanvasRenderingContext2D.prototype, fill = P.fillText;
    P.fillText = function (s, x, y, ...r) {
      const c = this.canvas;
      if (c.isConnected && s !== "") {
        const m = this.getTransform(), k = c.getBoundingClientRect().width / c.width, w = this.measureText(s).width, a = this.textAlign;
        const left = (x - (a === "center" ? w / 2 : a === "right" || a === "end" ? w : 0)) * m.a + m.e;
        window.__drawn.push({ s: String(s), px: parseFloat(this.font.match(/([\d.]+)px/)[1]) * Math.hypot(m.a, m.b) * k, x0: left * k, x1: (left + w * m.a) * k, y: (y * m.d + m.f) * k });
      }
      return fill.call(this, s, x, y, ...r);
    };
  });
});
let view = page; // the page or the frame the game is in
const drawn = () => view.evaluate(async () => { const f = () => new Promise((r) => requestAnimationFrame(r)); await f(); window.__drawn.length = 0; await f(); await f(); const l = window.__drawn.slice(); return l; });
const words = async () => (await drawn()).map((d) => d.s).join(" ");
const read = () => view.evaluate(() => {
  const c = document.querySelector("canvas"), G = c && c.__zr; if (!G) return null;
  const S = G._S, L = G._L(), k = FIT.last.k || 1;
  return { screen: S.screen, phase: S.phase, n: S.n, firstTry: S.firstTry, asked: S.round.slice(-1)[0], round: S.round.slice(), seen: G._seen().length, reply: S.reply, choices: S.choices, zip: { x: L.zip.x * k, top: L.zip.top * k, k: L.zip.k * k },
    boxes: L.answers.map((b) => ({ x: b.x * k, y: b.y * k, w: b.w * k, h: b.h * k })), buttons: S.buttons.map((b) => ({ id: b.id, x: b.x * k, y: b.y * k, w: b.w * k, h: b.h * k })) };
});
const pixel = (x, y) => view.evaluate((x, y) => { const c = document.querySelector("canvas"), k = c.width / c.getBoundingClientRect().width; return [...c.getContext("2d").getImageData(Math.round(x * k), Math.round(y * k), 1, 1).data].slice(0, 3).join(","); }, x, y);
const GREEN = "43,196,138", WHITE = "255,255,255", GREY = "74,82,112";
const frames = (n = 2) => view.evaluate(async (n) => { for (let i = 0; i < n; i++) await new Promise((r) => requestAnimationFrame(r)); }, n);
async function tap(id) {
  const b = (await read()).buttons.find((x) => x.id === id);
  if (!b) throw new Error(`no "${id}" button: ` + JSON.stringify((await read()).buttons.map((x) => x.id)));
  await page.mouse.click(b.x + b.w / 2, b.y + b.h / 2); await frames().catch(() => {}); // (the exit buttons take the game's frame away)
}
const pick = async (ok) => { const s = await read(), i = s.choices.findIndex((c) => c.ok === ok && !c.tried); await page.mouse.click(s.boxes[i].x + s.boxes[i].w / 2, s.boxes[i].y + s.boxes[i].h / 2); await frames(); return i; };
const openAt = async (w, h) => { await page.setViewport({ width: w, height: h, deviceScaleFactor: 1 }); await page.goto(origin + "/ship/riddles.html", { waitUntil: "load" }); await page.waitForFunction(() => !!document.querySelector("canvas").__zr); await frames(); };
const ask = async (i) => { await view.evaluate((i) => document.querySelector("canvas").__zr._ask(i), i); await frames(3); };
const ECHO = DATA.findIndex((r) => r.echo), LONG = DATA.reduce((m, r, i) => (r.q.length > DATA[m].q.length ? i : m), 0), REPLY = DATA.reduce((m, r, i) => ((r.right || "").length > (DATA[m].right || "").length ? i : m), 0);

// ---- how it plays ----
await openAt(390, 844);
{
  let w = await words();
  g.check("the menu has the title, PLAY, HOW TO PLAY and SKIP", ["ZIP'S RIDDLES", "PLAY", "HOW TO PLAY", "SKIP · game"].every((x) => w.includes(x)), w);
  await tap("rules"); w = await words();
  g.check("HOW TO PLAY opens the rules card with GOT IT", w.includes("GOT IT") && w.includes("Zip asks a riddle. Tap the answer.") && w.includes("Wrong? Try again."), w);
  await openAt(390, 844);
  await tap("play"); await ask(LONG); await frames(3);
  const s0 = await read();
  w = await words();
  g.check("Zip asks the riddle and its three answers are up", w.includes(DATA[LONG].q) && [DATA[LONG].show, ...DATA[LONG].wrong].every((x) => w.includes(x)), w);
  g.check("nothing says NEXT or TRY AGAIN before an answer", !/NEXT|TRY AGAIN/.test(w), w);
  const bad = await pick(false), s1 = await read(); w = await words();
  const b = s1.boxes[bad], other = s1.boxes[(bad + 1) % 3];
  g.check("a wrong answer turns grey, the others stay white", (await pixel(b.x + 20, b.y + b.h / 2)) === GREY && (await pixel(other.x + 20, other.y + other.h / 2)) === WHITE, [await pixel(b.x + 20, b.y + b.h / 2), await pixel(other.x + 20, other.y + other.h / 2)]);
  g.check("a wrong answer costs nothing: the same riddle stays, and it says TRY AGAIN", s1.phase === "ask" && s1.n === s0.n && s1.asked === LONG && w.includes("TRY AGAIN") && w.includes(DATA[LONG].q), { s1, w });
  await page.mouse.click(b.x + b.w / 2, b.y + b.h / 2); await frames().catch(() => {}); // (the exit buttons take the game's frame away)
  g.check("tapping the grey answer again does nothing", JSON.stringify((await read()).choices) === JSON.stringify(s1.choices));
  await pick(false); g.check("both wrong: the right one is still there to tap", (await read()).buttons.filter((x) => x.id.startsWith("answer")).length === 1);
  const right = await pick(true), s2 = await read(); w = await words();
  g.check("a right answer shows that riddle's own reply, word for word", w.includes(DATA[LONG].right) && !w.includes(DATA[LONG].q), w);
  g.check("the right answer turns green, and so is NEXT", (await pixel(s2.boxes[right].x + 20, s2.boxes[right].y + s2.boxes[right].h / 2)) === GREEN && (await (async () => { const n = s2.buttons.find((x) => x.id === "next"); return pixel(n.x + 30, n.y + n.h / 2); })()) === GREEN);
  g.check("a riddle that took two goes does not count as right first try", s2.firstTry === 0);
  await ask(ECHO); await frames(3); w = await words();
  g.check("the echo riddle starts with Zip's grumble and NEXT, no answers yet", w.includes(SAYS.echoPre) && w.includes("NEXT") && !w.includes(DATA[ECHO].show), w);
  await tap("next"); g.check("then the echo riddle itself", (await words()).includes(DATA[ECHO].q));
  await pick(true); g.check("and Zip's echo reply", (await words()).includes(SAYS.echoRight));
}

// ---- all 81, by hand: rounds of 5, no repeats, every reply ----
await page.evaluate(() => sessionStorage.clear());
await openAt(390, 844);
{
  const asked = [], wrongReply = [], wrongEnd = []; let rounds = 0, again = 0, points = null;
  await tap("play");
  while (asked.length < 81) {
    const roundStart = asked.length;
    for (let i = 0; i < 5; i++) {
      let s = await read();
      if (s.phase === "pre") { await tap("next"); s = await read(); }
      asked.push(s.asked);
      if (s.n !== i + 1) wrongEnd.push(`riddle ${i + 1} of the round says ${s.n}`);
      if (i === 1) await pick(false); // one wrong in every round
      await pick(true);
      const r = DATA[s.asked], w = await words();
      if (!(r.echo ? [SAYS.echoRight] : r.right ? [r.right] : SAYS.right).some((x) => w.includes(x))) wrongReply.push({ q: r.q, w });
      if (i === 0 && w.includes("Right again")) wrongReply.push({ first: r.q, w }); // ("again" needs a right answer before it)
      await tap("next");
    }
    rounds++;
    const e = await read(), w = await words();
    if (e.screen !== "end" || !w.includes("4/5 RIGHT FIRST TRY")) wrongEnd.push({ after: asked.length - roundStart, screen: e.screen, w });
    if (rounds === 1) {
      const btn = Object.fromEntries(e.buttons.map((x) => [x.id, x]));
      await sleep(550);
      g.check("the end card has PLAY AGAIN in green and BACK TO SHIP in white", w.includes("PLAY AGAIN") && w.includes("BACK TO SHIP") && (await pixel(btn.again.x + 30, btn.again.y + 30)) === GREEN && (await pixel(btn.back.x + 30, btn.back.y + 30)) === WHITE, w);
    }
    if (asked.length >= 81) break;
    await sleep(480);
    if (rounds === 8) { await openAt(390, 844); await tap("play"); again++; } else await tap("again"); // opened again half way through: still no repeats
    if ((await read()).screen !== "play") throw new Error("the next round did not start");
  }
  const first = asked.slice(0, 81);
  g.check("a round is 5 riddles, then the end card with how many were right first try", wrongEnd.length === 0, wrongEnd.slice(0, 3));
  g.check("no riddle comes back until all 81 have been asked (the game was opened twice)", new Set(first).size === 81 && again === 1, first.filter((x, i) => first.indexOf(x) !== i));
  const last = asked.slice(80);
  g.check("the round that finishes the 81 has no riddle twice either", new Set(last).size === last.length, last);
  g.check("every right answer got its own reply", wrongReply.length === 0, wrongReply.slice(0, 3));
  await sleep(480); await tap("back");
  points = await page.evaluate(() => window.__lastResult);
  g.check("BACK TO SHIP hands back a finished round", points && points.won === true && points.passed === true && points.points === 80, points);
}

// ---- sizes, and nothing cut off ----
for (const [w, h] of [[390, 844], [390, 640], [844, 390]]) {
  const at = `${w}x${h}`, small = [], out = [], tight = [], yellow = [];
  const look = async (name) => {
    await sleep(350); // (the bubble has faded in, the end card's buttons are awake)
    const list = await drawn(), s = await read();
    for (const d of list) { if (d.px < 13.95) small.push([name, d.s, d.px]); if (d.x0 < 0 || d.x1 > w || d.y - d.px / 2 < 0 || d.y + d.px / 2 > h) out.push([name, d.s, d]); }
    for (const b of s.buttons) if (b.x < 0 || b.y < 0 || b.x + b.w > w || b.y + b.h > h) out.push([name, b.id]);
    const n = await view.evaluate(() => { const c = document.querySelector("canvas"), d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data; let y = 0; const seen = new Set(); for (let i = 0; i < d.length; i += 4) { if (d[i] > 240 && Math.abs(d[i + 1] - 207) < 14 && d[i + 2] < 90) y++; if (i % 4000 === 0) seen.add(d[i] + "," + d[i + 1] + "," + d[i + 2]); } return { y, colours: seen.size }; });
    if (n.y > 0 || n.colours < 5) yellow.push([name, n]);
    await page.screenshot({ path: join(SHOTS, `${name}-${at}.png`) });
    return { list, s };
  };
  await openAt(w, h);
  await look("menu"); await tap("play");
  // the longest question, the longest reply, and every riddle's words at this size
  await ask(LONG); await sleep(1300);
  let { list, s } = await look("riddle");
  const qpx = Math.min(...list.filter((d) => DATA[LONG].q.includes(d.s)).map((d) => d.px)), apx = Math.min(...list.filter((d) => [DATA[LONG].show, ...DATA[LONG].wrong].includes(d.s)).map((d) => d.px));
  g.check(`${at}: the riddle and the answers are 16 px or more`, qpx >= 16 && apx >= 16, { qpx, apx });
  s.boxes.forEach((b, i) => { if (b.h < 48) tight.push(["low", i, b.h]); if (i && b.y - (s.boxes[i - 1].y + s.boxes[i - 1].h) < 8) tight.push(["close", i, b.y - (s.boxes[i - 1].y + s.boxes[i - 1].h)]); });
  g.check(`${at}: each answer is 48 px tall or more, with 8 px or more between`, tight.length === 0, tight);
  // Zip's head on the real pixels: from the tip of his ears down to his chin
  const head = await view.evaluate((z) => {
    const c = document.querySelector("canvas"), W = c.width, d = c.getContext("2d").getImageData(0, 0, W, c.height).data, x0 = Math.round(z.x - 18 * z.k), x1 = Math.round(z.x + 18 * z.k);
    let top = 1e9, tipX = 0, chin = 0;
    const ink = (x, y) => { const i = (y * W + x) * 4; return Math.abs(d[i] - 30) < 6 && Math.abs(d[i + 1] - 36) < 6 && Math.abs(d[i + 2] - 48) < 6; };
    for (let y = 0; y < c.height; y++) for (let x = x0; x < x1; x++) { const i = (y * W + x) * 4; if (d[i] === 154 && d[i + 1] === 163 && d[i + 2] === 173) { if (y < top) { top = y; tipX = x; } } if (d[i] === 195 && d[i + 1] === 201 && d[i + 2] === 209) chin = Math.max(chin, y); }
    const mid = Math.round(z.x), n = Math.ceil(4 * z.k); let up = top, down = chin; for (let i = 1; i <= n; i++) { if (ink(tipX, top - i)) up = top - i; if (ink(mid, chin + i)) down = chin + i; } // (his outline is part of him)
    return down - up + 1;
  }, s.zip);
  g.check(`${at}: Zip's head is ${at === "390x844" ? "15% of the screen or more" : "15% of the screen or more here too"}`, head >= h * 0.15, { head, share: head / h });
  await pick(false); await look("wrong"); await pick(true); await look("right");
  await ask(REPLY); await pick(true); await look("longest-reply"); g.check(`${at}: the longest reply is up`, (await words()).includes(DATA[REPLY].right));
  await ask(ECHO); await look("echo");
  // every one of the 81, its question and its reply: inside the screen, clear of the top row, not over Zip's eyes
  const spill = await view.evaluate(async () => {
    const G = document.querySelector("canvas").__zr, f = () => new Promise((r) => requestAnimationFrame(r)), bad = [];
    const judge = async (i, what) => {
      await f(); window.__drawn.length = 0; await f(); await f();
      const r = ZIP_RIDDLES[i], k = FIT.last.k || 1, L = G._L(), all = window.__drawn.slice(), line = G._S.line, lines = all.filter((d) => line.includes(d.s) && Math.abs(d.px - 18 * k) < 0.3);
      const low = Math.max(...lines.map((d) => d.y + d.px / 2)), high = Math.min(...lines.map((d) => d.y - d.px / 2));
      if (!lines.length || low > (L.zip.top + 14 * L.zip.k) * k || high < (L.skip.y + L.skip.h) * k) bad.push([what, i, low, high]);
      for (const d of all) if (d.x0 < 0 || d.x1 > innerWidth) bad.push([what, i, d.s]);
      if (what === "asks") L.answers.forEach((b, n) => { const d = all.find((d) => d.s === G._S.choices[n].text); if (!d || d.x0 < b.x * k + 6 || d.x1 > (b.x + b.w) * k - 6) bad.push(["answer", i, d && d.s]); });
    };
    for (let i = 0; i < ZIP_RIDDLES.length; i++) {
      G._ask(i); if (G._S.phase === "pre") G._S.phase = "ask"; await judge(i, "asks");
      if (ZIP_RIDDLES[i].right) { G._S.reply = ZIP_RIDDLES[i].right; G._S.phase = "right"; await judge(i, "replies"); }
    }
    return bad;
  });
  g.check(`${at}: all 81 riddles, answers and replies fit`, spill.length === 0, spill.slice(0, 5));
  await view.evaluate(() => { const S = document.querySelector("canvas").__zr._S; S.n = 5; S.firstTry = 4; S.phase = "right"; });
  await frames(); await tap("next"); await sleep(300); await look("end");
  await tap("help"); await look("rules");
  g.check(`${at}: no word is under 14 px`, small.length === 0, small.slice(0, 5));
  g.check(`${at}: no word or button is cut off by the screen`, out.length === 0, out.slice(0, 5));
  g.check(`${at}: no blank page and no yellow`, yellow.length === 0, yellow);
}

// ---- from the shelf of ride 2 and ride 3, and back ----
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 });
const leg = () => page.evaluate(() => { const f = document.getElementById("ssq-ship-leg"), c = f && f.contentDocument && f.contentDocument.querySelector("canvas"); return c && c.__leg ? f.contentWindow.__shipLeg ? f.contentWindow.__shipLeg.debug() : c.__leg : null; });
g.check("ride 1's shelf does not have it (that ride is not Zip's ship)", !/riddles/i.test(readFileSync(join(root, "ship", "leg1.html"), "utf8")));
for (const n of [2, 3]) {
  await page.goto(`${origin}/?ship=${n}`, { waitUntil: "domcontentloaded" }); view = page;
  for (let i = 0; i < 100 && !(await leg().catch(() => null)); i++) await sleep(100);
  await page.evaluate(() => { const s = document.getElementById("ssq-ship-leg").contentDocument.querySelector("canvas").__leg; s.talked = true; s.phase = "shelf"; s.shelfSeen = true; });
  await sleep(500);
  const frame = page.frames().find((f) => /leg\d\.html/.test(f.url()));
  view = frame; const list = await drawn(); view = page;
  const tile = list.find((d) => d.s === "ZIP'S RIDDLES");
  g.check(`ride ${n}'s shelf shows ZIP'S RIDDLES`, !!tile, list.map((d) => d.s));
  await page.screenshot({ path: join(SHOTS, `shelf-ride${n}-390x844.png`) });
  if (!tile) continue;
  await page.mouse.click((tile.x0 + tile.x1) / 2, tile.y);
  await page.waitForFunction(() => { try { return !!document.getElementById("ssq-ship-game").contentDocument.querySelector("canvas").__zr; } catch (e) { return false; } }, { timeout: 8000 });
  await sleep(300);
  view = page.frames().find((f) => /riddles\.html/.test(f.url()));
  g.check(`ride ${n}: tapping it opens the game over the cabin`, (await words()).includes("ZIP'S RIDDLES"));
  if (n === 2) await tap("skip");
  else { // play a whole round and go back with the button
    await tap("play");
    for (let q = 0; q < 5; q++) { if ((await read()).phase === "pre") await tap("next"); await pick(true); await tap("next"); }
    await sleep(550); await tap("back");
  }
  view = page;
  await page.waitForFunction(() => !document.getElementById("ssq-ship-game"), { timeout: 5000 }).catch(() => {});
  let back = null;
  for (let q = 0; q < 60; q++) { back = await leg(); if (back.phase === "cabin" && (back.buttons || []).some((b) => b.id === "doneplaying")) break; await sleep(100); }
  g.check(`ride ${n}: ${n === 2 ? "SKIP" : "BACK TO SHIP"} returns to the cabin with DONE PLAYING`, back.phase === "cabin" && back.buttons.some((b) => b.id === "doneplaying"), back.phase);
  await page.screenshot({ path: join(SHOTS, `back-in-cabin-ride${n}.png`) });
}
g.check("the games page links to it", /href="\.\.\/ship\/riddles\.html"><b>Zip's Riddles<\/b>/.test(readFileSync(join(root, "games", "index.html"), "utf8"))); // (tests/games-page.mjs opens every link and comes back)
g.check("no page errors", errors.length === 0, errors);
await ctx.close();
await g.finish("ship-riddles");
