/**
 * The player's serve has to work from a real finger and a real key, at phone size.
 * A short hold-and-release hits the waiting balloon and gets it over the line.
 * Walking stays locked until that hit.
 *   SSQ_PORT_OFFSET=5200 node tests/hit-balloon-serve.mjs
 */
import { createServer } from "node:http";
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { root, PORT_OFFSET } from "./game-page.mjs";
import { chromePath } from "./chrome-path.mjs";

let puppeteer;
try {
  puppeteer = (await import("puppeteer-core")).default;
} catch {
  console.error("puppeteer-core is not installed, so the serve test cannot start.");
  console.error("From the repo root: npm install --no-save puppeteer-core");
  process.exit(1);
}
const chrome = chromePath();
if (!existsSync(chrome)) {
  console.error(`Chrome was not found at ${chrome}.`);
  process.exit(1);
}

const pagePath = join(root, "hit-balloon.html");
const fails = [];
const check = (name, ok, detail) => {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${ok ? "" : " " + JSON.stringify(detail)}`);
  if (!ok) fails.push(name);
};

const port = 8796 + PORT_OFFSET;
const server = createServer((req, res) => {
  const path = new URL(req.url || "/", "http://127.0.0.1").pathname;
  if (path === "/hit-balloon.html") {
    res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
    res.end(readFileSync(pagePath));
    return;
  }
  res.writeHead(404);
  res.end();
});
await new Promise((resolve) => server.listen(port, "127.0.0.1", resolve));

const browser = await puppeteer.launch({
  executablePath: chrome,
  headless: "new",
  args: ["--no-sandbox", "--disable-gpu"],
});

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

try {
  const page = await browser.newPage();
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await page.goto(`http://127.0.0.1:${port}/hit-balloon.html?shot=1`, { waitUntil: "networkidle0" });
  await page.waitForFunction(() => window.__HB && window.__HB.PAW_Y);

  const cssOf = (lx, ly) => page.evaluate((x, y) => {
    const hb = window.__HB;
    const c = document.querySelector("canvas").getBoundingClientRect();
    return {
      x: c.left + (x * c.width) / hb.T.width,
      y: c.top + (y * c.height) / hb.T.height,
    };
  }, lx, ly);

  const snap = () => page.evaluate(() => {
    const hb = window.__HB;
    const p = hb.players[0];
    return {
      screen: hb.S.screen,
      wait: hb.S.serveWait,
      reason: hb.S.reason,
      crossed: hb.S.crossed,
      score: hb.S.score.slice(),
      x: p.x,
      bx: hb.ball.x,
      by: hb.ball.y,
      vy: hb.ball.vy,
      line: hb.lineYNow(),
      dist: Math.hypot(hb.ball.x - p.x, hb.ball.y - hb.PAW_Y),
      reach: hb.reachOf(0),
    };
  });

  // A real tap on PLAY, not a direct startMatch call.
  const play = await page.evaluate(() => {
    const hb = window.__HB;
    const b = hb.BUTTON;
    const c = document.querySelector("canvas").getBoundingClientRect();
    return {
      x: c.left + ((b.x + b.w / 2) * c.width) / hb.T.width,
      y: c.top + ((b.y + b.h / 2) * c.height) / hb.T.height,
    };
  });
  await page.touchscreen.tap(play.x, play.y);
  await sleep(250);
  const started = await snap();
  check(
    "a touch on PLAY starts his serve with the balloon in reach",
    started.screen === "play" && started.wait === true && started.vy === 0 && started.dist < started.reach - 20,
    started,
  );

  const parked = started.x;
  await page.keyboard.down("ArrowRight");
  await sleep(300);
  await page.keyboard.up("ArrowRight");
  await page.keyboard.down("ArrowLeft");
  await sleep(200);
  await page.keyboard.up("ArrowLeft");
  const locked = await snap();
  check(
    "arrow keys cannot walk or serve before the hit",
    locked.wait === true && locked.x === parked && locked.vy === 0 && locked.by === started.by,
    { started, locked },
  );

  // A short tap on the balloon: press and let go, the way a first try does.
  const balloon = await cssOf(locked.bx, locked.by);
  await page.touchscreen.tap(balloon.x, balloon.y);
  let served = null;
  for (let i = 0; i < 16; i++) {
    await sleep(150);
    served = await snap();
    if (served.crossed || served.reason || served.screen !== "play") break;
  }
  check(
    "a touch let-go hits the serve and clears the line",
    served.wait === false && served.crossed === true && served.reason !== "low" && served.score[0] === 0 && served.score[1] === 0,
    served,
  );

  // Walking unlocks once the serve is away.
  const after = served.x;
  await page.keyboard.down("ArrowRight");
  await sleep(250);
  await page.keyboard.up("ArrowRight");
  const walked = await snap();
  check("walking unlocks after the serve", walked.wait === false && walked.x > after + 5, { after, walked });

  await page.evaluate(() => window.__HB.startMatch());
  await sleep(150);
  const again = await snap();
  check("a new match waits under the balloon again", again.wait === true && again.vy === 0 && again.screen === "play", again);

  await page.keyboard.down(" ");
  await sleep(80);
  await page.keyboard.down("ArrowLeft");
  await sleep(70);
  await page.keyboard.up("ArrowLeft");
  await page.keyboard.up(" ");
  let keyed = null;
  for (let i = 0; i < 16; i++) {
    await sleep(150);
    keyed = await snap();
    if (keyed.crossed || keyed.reason || keyed.screen !== "play") break;
  }
  check(
    "a space let-go hits the serve and clears the line",
    keyed.wait === false && keyed.crossed === true && keyed.reason !== "low" && keyed.score[0] === 0 && keyed.score[1] === 0,
    keyed,
  );
} finally {
  await browser.close();
  await new Promise((resolve) => server.close(resolve));
}

if (fails.length) {
  console.log("Failed: " + fails.join(", "));
  process.exit(1);
}
console.log("hit-balloon serve checks passed");
