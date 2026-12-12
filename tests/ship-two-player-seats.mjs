/**
 * 2 PLAYER mode of the ship board games: two people face each other with the phone flat between them (Brian, 2026-12-12).
 * Player 2 sits at the TOP edge, so everything that belongs to player 2 must sit in the top half, turned 180 degrees;
 * player 1's things sit in the bottom half, unturned; VS MOPS mode turns nothing. Each game plays one turn for each side by
 * tapping, to prove taps still land after the drawing turned. Each game's checks are in tests/ship-seats/<game>.mjs.
 *   SSQ_PORT_OFFSET=51 SSQ_SHOTS=$(mktemp -d) node tests/ship-two-player-seats.mjs [game ...]
 * With SSQ_SHOTS set it also writes, per game, 2 PLAYER as seen normally, the same picture turned 180 (what the top player
 * sees), and VS MOPS.
 */
import { readdirSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { startGame, PORT_OFFSET, sleep } from "./game-page.mjs";

const shots = process.env.SSQ_SHOTS || join(tmpdir(), "ssq-seat-shots");
mkdirSync(shots, { recursive: true });
const dir = new URL("./ship-seats/", import.meta.url);
const only = process.argv.slice(2);
const names = readdirSync(dir).filter((n) => n.endsWith(".mjs")).map((n) => n.replace(/\.mjs$/, "")).filter((n) => !only.length || only.includes(n));

const asked = 9151;
const port = asked + PORT_OFFSET;
const g = await startGame({ port: asked, name: "ship-two-player-seats" });
const W = 390, H = 844;
let failed = 0;
const check = (label, ok, detail) => {
  console.log(`${ok ? "PASS" : "FAIL"} ${label}${ok || detail === undefined ? "" : " " + JSON.stringify(detail)}`);
  if (!ok) failed++;
};

// One page per game, phone sized, with the page's debug hook on (window.__game).
async function openGame(file) {
  const ctx = await g.browser.createBrowserContext();
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e && e.message ? e.message : e)));
  await page.setViewport({ width: W, height: H, deviceScaleFactor: 1 });
  await page.evaluateOnNewDocument(() => { window.SHIP_DEBUG = true; });
  await page.goto(`http://127.0.0.1:${port}/ship/${file}.html`, { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => !!window.__game, { timeout: 8000 });
  await sleep(300);
  return { ctx, page, errors };
}

// Helpers every game's file gets.
function helpers(page, game) {
  const h = {
    page, W, H, sleep,
    check: (label, ok, detail) => check(`${game}: ${label}`, ok, detail),
    // a tap the way a finger lands: pointer down then up at screen (x, y)
    tap: async (x, y) => { await page.mouse.click(x, y); await sleep(60); },
    seats: () => page.evaluate(() => window.__seats && window.__seats()),
    // wait until fn (run in the page) is true
    until: async (fn, ms = 8000, arg) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await page.evaluate(fn, arg)) return true; await sleep(60); } return false; },
    shot: async (label) => {
      const file = join(shots, `${game}-${label}.png`);
      const buf = await page.screenshot({ type: "png" });
      writeFileSync(file, buf);
      if (label.startsWith("two")) writeFileSync(join(shots, `${game}-${label}-turned-180.png`), await turn180(buf));
    },
    // the standard per-seat checks: seat 1 items in the top half turned 180, seat 0 items in the bottom half unturned
    // (ids in `anyHalf` are only checked for the turn, e.g. numbers on pits that run down the side of the board)
    seatRules: async (label, { two, anyHalf = [], must = [] }) => {
      const s = await h.seats();
      if (!s) { h.check(`${label}: the page reports its seats (window.__seats)`, false); return null; }
      h.check(`${label}: the page says it is in ${two ? "2 PLAYER" : "VS MOPS"} mode`, s.two === two, s.two);
      const items = s.items;
      for (const id of must) h.check(`${label}: reports "${id}"`, items.some((i) => i.id === id), items.map((i) => i.id));
      if (!two) {
        h.check(`${label}: nothing is turned (${items.length} items)`, items.length > 0 ? items.every((i) => i.rot === 0) : true, items.filter((i) => i.rot !== 0));
        return s;
      }
      const top = items.filter((i) => i.seat === 1), bot = items.filter((i) => i.seat === 0);
      h.check(`${label}: player 2's things are all turned 180`, top.length > 0 && top.every((i) => i.rot === 180), top.filter((i) => i.rot !== 180));
      h.check(`${label}: player 1's things are not turned`, bot.length > 0 && bot.every((i) => i.rot === 0), bot.filter((i) => i.rot !== 0));
      h.check(`${label}: player 2's edge things sit in the top half`, top.filter((i) => !anyHalf.includes(i.id.replace(/-\d+$/, ""))).every((i) => i.y < H / 2), top.filter((i) => i.y >= H / 2));
      h.check(`${label}: player 1's edge things sit in the bottom half`, bot.filter((i) => !anyHalf.includes(i.id.replace(/-\d+$/, ""))).every((i) => i.y > H / 2), bot.filter((i) => i.y <= H / 2));
      return s;
    },
  };
  return h;
}

// the same picture turned 180 degrees (what the player at the top edge sees)
async function turn180(buf) {
  const p = await g.browser.newPage();
  const out = await p.evaluate(async (b64) => {
    const img = new Image();
    await new Promise((ok) => { img.onload = ok; img.src = "data:image/png;base64," + b64; });
    const c = document.createElement("canvas");
    c.width = img.width; c.height = img.height;
    const x = c.getContext("2d");
    x.translate(c.width, c.height); x.rotate(Math.PI); x.drawImage(img, 0, 0);
    return c.toDataURL("image/png").split(",")[1];
  }, Buffer.from(buf).toString("base64"));
  await p.close();
  return Buffer.from(out, "base64");
}

try {
  for (const name of names) {
    const mod = await import(new URL(`${name}.mjs`, dir));
    const { ctx, page, errors } = await openGame(name);
    const h = helpers(page, name);
    h.reopen = async () => { await page.goto(`http://127.0.0.1:${port}/ship/${name}.html`, { waitUntil: "domcontentloaded" }); await page.waitForFunction(() => !!window.__game, { timeout: 8000 }); await sleep(300); };
    try {
      await mod.run(h);
    } catch (e) {
      check(`${name}: ran to the end`, false, String(e && e.stack ? e.stack.split("\n").slice(0, 3).join(" | ") : e));
    }
    const noisy = errors.filter((t) => !/favicon/i.test(t));
    check(`${name}: no page errors`, noisy.length === 0, noisy);
    await ctx.close();
  }
} finally {
  await g.finish("ship-two-player-seats");
}
if (failed) process.exit(1);
