/**
 * Classic shelf rules and the NORMAL / HARD buttons.
 *   SSQ_PORT_OFFSET=4100 node tests/ship-classic-level.mjs
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { startGame, PORT_OFFSET, sleep } from "./game-page.mjs";

const shots = process.env.SSQ_SHOTS || join(tmpdir(), "ssq-shots");
mkdirSync(shots, { recursive: true });
const root = new URL("../ship/", import.meta.url);
const read = (name) => readFileSync(new URL(name, root), "utf8");
let failed = 0;
const check = (label, ok, detail) => {
  console.log(`${ok ? "PASS" : "FAIL"} ${label}${ok || detail === undefined ? "" : " " + JSON.stringify(detail)}`);
  if (!ok) failed++;
};

const yacht = read("yacht.html");
const eights = read("crazyeights.html");
const ttt = read("tictactoe.html");
const reversi = read("reversi.html");
const morris = read("morris.html");
check("Yacht has the 12 classic rows", yacht.includes("'ones'") && yacht.includes("'little'") && yacht.includes("'big'") && yacht.includes("rounds: 12"));
check("Crazy Eights is a 52-card deck", eights.includes("maxNumber: 13"));
check("Big Tic-tac-toe is in the file", ttt.includes("BIG ENGINE START") && ttt.includes("BIG · 9 BOARDS"));
check("each brought-in game has NORMAL and HARD buttons", ["tictactoe.html", "crazyeights.html", "yacht.html", "reversi.html", "morris.html", "hidesnacks.html", "codebreaker.html", "backgammon.html"].every((n) => read(n).includes("lvl-hard") && read(n).includes("NORMAL")));

function loadReversi() {
  const html = reversi;
  const eng = html.slice(html.indexOf("const RV = (function"), html.indexOf("/* ---------- END ENGINE"));
  const tun = html.slice(html.indexOf("const TUNING = {"), html.indexOf("/* ---------------------- words"));
  return new Function(tun + eng + "; return { RV, TUNING };")();
}
const { RV, TUNING } = loadReversi();
check("Reversi HARD does not move at random", TUNING.mops.hard.randomChance === 0 && TUNING.mops.hard.giftChance === 0 && TUNING.mops.hard.depth >= 4, TUNING.mops.hard);
check("Morris HARD does not slip", morris.includes("mistakeChance: 0") && morris.includes("depth: 4"));
check("Code Breaker HARD is a real search", read("codebreaker.html").includes("smart: true"));
check("Hide the Snacks HARD always thinks", read("hidesnacks.html").includes("smartChance: 1"));

let seed = 12345;
const rng = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
function kidMove(b, N) {
  const moves = RV.legalMoves(b, N, 1);
  if (!moves.length) return -1;
  const corners = moves.filter((m) => RV.isCorner(N, m.k));
  if (corners.length && rng() < 0.5) return corners[Math.floor(rng() * corners.length)].k;
  if (rng() < 0.6) {
    const mx = Math.max(...moves.map((m) => m.flips.length));
    const top = moves.filter((m) => m.flips.length === mx);
    return top[Math.floor(rng() * top.length)].k;
  }
  return moves[Math.floor(rng() * moves.length)].k;
}
function play(cfg) {
  const N = TUNING.boardSize, b = RV.newBoard(N);
  let side = 1;
  while (!RV.over(b, N)) {
    if (!RV.hasMove(b, N, side)) { side = -side; continue; }
    const k = side === 1 ? kidMove(b, N) : RV.mopsMove(b, N, -1, cfg, rng);
    RV.apply(b, N, k, side);
    side = -side;
  }
  const c = RV.count(b);
  return c[1] - c[-1];
}
const nGames = 160;
let wins = 0;
for (let i = 0; i < nGames; i++) if (play(TUNING.mops.normal) > 0) wins++;
const rate = wins / nGames;
check("a kid against normal Reversi wins about half", rate >= 0.35 && rate <= 0.65, { wins, nGames, rate: Math.round(rate * 1000) / 10 });

const asked = 9107;
const port = asked + PORT_OFFSET;
const g = await startGame({ port: asked, name: "classic-level" });
const phone = { width: 390, height: 844 };
try {
  const { page, ctx } = await g.open("?debug=1", phone);
  await page.goto(`http://127.0.0.1:${port}/ship/tictactoe.html`, { waitUntil: "domcontentloaded" });
  await sleep(400);
  const buttons = await page.evaluate(() => {
    const cv = document.querySelector("canvas");
    const hits = cv && cv.__tttTest ? cv.__tttTest.hits : [];
    return hits.filter((h) => h.id === "lvl-normal" || h.id === "lvl-hard" || h.id === "varClassic" || h.id === "pickMops");
  });
  const levels = buttons.filter((b) => b.id.startsWith("lvl-"));
  check("phone Tic-tac-toe shows NORMAL and HARD at 44 px", levels.length === 2 && levels.every((b) => b.w >= 44 && b.h >= 44), buttons);
  await page.screenshot({ path: join(shots, "ship-ttt-levels-phone.png") });
  const sheet = await page.evaluate(() => {
    const c = document.createElement("canvas");
    c.width = 780; c.height = 420;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#1a1440"; ctx.fillRect(0, 0, 780, 420);
    const sq = ["cheer", "facepalm", "scratch", "think", "worry", "sad", "peek", "sit", "fidget"];
    const mo = ["gloat", "groan", "rear", "bow", "shrug", "bleat", "headbutt"];
    sq.forEach((m, i) => { drawSquatch(ctx, 40 + (i % 5) * 78, 150 + Math.floor(i / 5) * 150, 70, m); });
    mo.forEach((m, i) => { drawMops(ctx, 430 + (i % 4) * 86, 160 + Math.floor(i / 4) * 170, 80, m); });
    return c.toDataURL("image/png");
  });
  const bin = Buffer.from(sheet.split(",")[1], "base64");
  writeFileSync(join(shots, "ship-proposed-poses.png"), bin);
  check("pose still was drawn", bin.length > 1000, bin.length);

  await page.goto(`http://127.0.0.1:${port}/index.html?debug=1`, { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => window.__ss && window.__ss.op);
  await page.evaluate(() => {
    sessionStorage.setItem("ssq-ship-leg", "1");
    localStorage.setItem("ssq-ship-ostrich", "1");
    window.__ss.ch2.resetHold = { on: false, t: 1, fired: true };
    window.__ss.tick(0.05);
  });
  const after = await page.evaluate(() => ({
    leg: sessionStorage.getItem("ssq-ship-leg"),
    ostrich: localStorage.getItem("ssq-ship-ostrich"),
    frame: !!document.getElementById("ssq-ship-leg"),
  }));
  check("↺ clears the saved ride and leaves the ostrich find", after.leg === null && after.ostrich === "1" && after.frame === false, after);
  await page.evaluate(() => window.__ss.startOpening());
  const chapter = await page.evaluate(() => localStorage.getItem("ssq-ship-ostrich"));
  check("a chapter reset forgets the ostrich find", chapter === null, chapter);
  const duringGame = await page.evaluate(() => {
    const frame = document.createElement("iframe");
    frame.id = "ssq-ship-game";
    document.body.appendChild(frame);
    sessionStorage.setItem("ssq-ship-leg", "2");
    window.__ss.ch2.resetHold = { on: false, t: 1, fired: true };
    window.__ss.tick(0.05);
    return { game: !!document.getElementById("ssq-ship-game"), leg: sessionStorage.getItem("ssq-ship-leg") };
  });
  check("a reset during a shelf game clears the ride and removes the game", duringGame.game === false && duringGame.leg === null, duringGame);
  await ctx.close();
} catch (e) {
  check("phone screens and reset", false, String(e && e.message ? e.message : e));
}
await g.finish("ship-classic-level");
if (failed) process.exit(1);
