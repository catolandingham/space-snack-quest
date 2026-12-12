/**
 * Code Breaker undo (Brian, 2026-12-12: "In Code Breaker, we want to be able to hit back and undo after you click one
 * into place."). The guess being built can be taken back: tap a filled slot to empty it, or the wordless back-arrow
 * button (id "undo") to remove the last peg. A submitted row cannot be undone, and the button is not there on an empty row.
 *   SSQ_PORT_OFFSET=45 SSQ_SHOTS=$(mktemp -d) node tests/codebreaker-undo.mjs
 */
import { mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { startGame, PORT_OFFSET, sleep } from "./game-page.mjs";

const shots = process.env.SSQ_SHOTS || join(tmpdir(), "ssq-undo-shots");
mkdirSync(shots, { recursive: true });
const asked = 9201;
const port = asked + PORT_OFFSET;
const g = await startGame({ port: asked, name: "codebreaker-undo" });
const W = 390, H = 844;
const check = (l, ok, d) => g.check(l, ok, d);
const ctx = await g.browser.createBrowserContext();
const page = await ctx.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(String(e && e.message ? e.message : e)));
await page.setViewport({ width: W, height: H, deviceScaleFactor: 2 });
await page.evaluateOnNewDocument(() => { window.SHIP_DEBUG = true; });
const open = async () => {
  await page.goto(`http://127.0.0.1:${port}/ship/codebreaker.html`, { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => !!window.__game, { timeout: 8000 });
  await sleep(300);
  await page.evaluate(() => { window.__game._S.timers = []; });
};
const S = () => page.evaluate(() => { const s = window.__game._S; return { screen: s.screen, step: s.hideStep, cur: s.cur.slice(), set: s.setCode.slice(), rows: s.rows.length, guess0: s.rows[0] && s.rows[0].guess.slice(), buttons: s.buttons.map((b) => ({ id: b.id, x: b.x, y: b.y, w: b.w, h: b.h })) }; });
const btn = async (id) => (await S()).buttons.find((b) => b.id === id);
const waitBtn = async (id) => { for (let i = 0; i < 100; i++) { const b = await btn(id); if (b) return b; await sleep(60); } return null; };
const press = async (id) => { const b = await waitBtn(id); check(`button "${id}" is there`, !!b); if (b) { await page.mouse.click(b.x + b.w / 2, b.y + b.h / 2); await sleep(120); } };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

try {
  // ---- VS MOPS, the guess row
  await open();
  await press("mode-mops");
  await sleep(300);
  check("empty row: no undo button", !(await btn("undo")));
  await press("light-0"); await press("light-2");
  check("two pegs placed", same((await S()).cur, [0, 2]), (await S()).cur);
  const u = await btn("undo");
  check("undo button shows once a peg is placed", !!u);
  check("undo is a 44 px or bigger target", u && u.w >= 44 && u.h >= 44, u);
  const chk = await btn("check"), pal = await btn("light-5");
  check("undo has the accessible name \"undo\" and is a see-through, tap-through overlay", await page.evaluate(() => { const e = document.querySelector('button[aria-label="undo"]'); return !!e && getComputedStyle(e).display !== "none" && getComputedStyle(e).pointerEvents === "none"; }));
  check("undo sits at thumb height, below the lights", u && pal && u.y > pal.y + pal.h - 2, { u, pal });
  await page.screenshot({ path: join(shots, "codebreaker-undo-two-pegs.png") });
  await press("undo");
  check("undo removes the most recently placed peg", same((await S()).cur, [0]), (await S()).cur);
  await press("light-3");
  await press("slot-0");
  check("tapping a filled slot removes that peg", same((await S()).cur, [3]), (await S()).cur);
  await press("undo");
  check("undo takes the last one out", (await S()).cur.length === 0);
  check("empty again: the undo button is gone", !(await btn("undo")));
  check("and its accessible name is hidden too", await page.evaluate(() => getComputedStyle(document.querySelector('button[aria-label="undo"]')).display === "none"));
  const rowsBefore = (await S()).rows;
  // a tap where the button was does nothing
  if (u) { await page.mouse.click(u.x + u.w / 2, u.y + u.h / 2); await sleep(120); }
  check("a tap where undo was does nothing on an empty row", (await S()).cur.length === 0 && (await S()).rows === rowsBefore);
  // a submitted row cannot be undone
  for (const id of ["light-0", "light-1", "light-2", "light-3"]) await press(id);
  await press("check");
  for (let i = 0; i < 100 && (await S()).rows < 1; i++) await sleep(60);
  const done = await S();
  check("CHECK scores the row", done.rows === 1, done);
  check("after CHECK the undo button is gone", !(await btn("undo")));
  check("the scored guess is untouched", same(done.guess0, [0, 1, 2, 3]), done.guess0);
  await page.evaluate(() => window.__game._S.timers.length && 0);

  // ---- 2 PLAYER: the code maker can undo while setting the code
  await open();
  await press("mode-two");
  await press("ready");
  check("the code-maker screen is up", await page.evaluate(() => window.__game._S.screen === "set"));
  check("no undo on the empty code", !(await btn("undo")));
  await press("light-1"); await press("light-4");
  check("code has two pegs", same((await S()).set, [1, 4]), (await S()).set);
  await page.screenshot({ path: join(shots, "codebreaker-undo-set-code.png") });
  await press("undo");
  check("2 PLAYER code setting: undo removes the last peg", same((await S()).set, [1]), (await S()).set);
  await press("light-5");
  await press("slot-0");
  check("2 PLAYER code setting: tapping a slot removes that peg", same((await S()).set, [5]), (await S()).set);
  await press("undo");
  check("2 PLAYER: empty again, no undo", (await S()).set.length === 0 && !(await btn("undo")));
  for (const id of ["light-0", "light-1", "light-2", "light-3"]) await press(id);
  await press("lock");
  await sleep(200);
  const pass = await S();
  check("after locking, the hand-over screen shows no undo and no code", pass.screen === "hide" && pass.step === "pass" && !pass.buttons.some((b) => b.id === "undo" || b.id.startsWith("slot-")) && pass.set.length === 0, pass);
  check("no page errors", errors.length === 0, errors);
} finally {
  await ctx.close();
  await g.finish("codebreaker-undo");
}
