/**
 * On Robot wins, Back to the party tells the story the player passed with no points.
 * PLAY AGAIN starts another match and does not call onEnd.
 *   SSQ_PORT_OFFSET=4300 node tests/hit-balloon-pass.mjs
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
  console.error("puppeteer-core is not installed, so the pass test cannot start.");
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

const port = 8794 + PORT_OFFSET;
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
try {
  const page = await browser.newPage();
  const ended = [];
  page.on("console", async (msg) => {
    const args = [];
    for (const a of msg.args()) {
      try { args.push(await a.jsonValue()); } catch { args.push(null); }
    }
    if (args[0] === "Hit Balloon ended:") ended.push(args[1]);
  });
  await page.setViewport({ width: 1100, height: 800, deviceScaleFactor: 1 });
  await page.goto(`http://127.0.0.1:${port}/hit-balloon.html?shot=1`, { waitUntil: "networkidle0" });
  await page.waitForFunction(() => window.__HB && window.__HB.LOSS_GIVEUP);

  const click = async (box) => {
    const at = await page.evaluate((b) => {
      const c = document.querySelector("canvas").getBoundingClientRect();
      const s = c.width / 960;
      return { x: c.left + (b.x + b.w / 2) * s, y: c.top + (b.y + b.h / 2) * s };
    }, box);
    await page.mouse.click(at.x, at.y);
  };

  await page.evaluate(() => {
    const hb = window.__HB;
    hb.S.score = [1, 5];
    hb.S.screen = "end";
    hb.S.ended = false;
    hb.S.pointWinner = 1;
  });
  await new Promise((r) => setTimeout(r, 200));
  const again = await page.evaluate(() => window.__HB.LOSS_AGAIN);
  await click(again);
  await new Promise((r) => setTimeout(r, 200));
  const afterAgain = await page.evaluate(() => ({
    screen: window.__HB.S.screen,
    score: window.__HB.S.score.slice(),
    ended: window.__HB.S.ended,
  }));
  check("PLAY AGAIN starts a new match", afterAgain.screen === "play" && afterAgain.score[0] === 0 && afterAgain.score[1] === 0, afterAgain);
  check("PLAY AGAIN does not end the game", ended.length === 0, ended);

  const beforeServe = await page.evaluate(() => {
    const hb = window.__HB;
    hb.players[0].walkTarget = 700;
    hb.keys.right = true;
    return { x: hb.players[0].x, y: hb.ball.y, wait: hb.S.serveWait };
  });
  await new Promise((r) => setTimeout(r, 500));
  const heldServe = await page.evaluate(() => {
    const hb = window.__HB;
    hb.keys.right = false;
    return { x: hb.players[0].x, y: hb.ball.y, wait: hb.S.serveWait, vy: hb.ball.vy };
  });
  check(
    "the serve waits in place and walking is locked",
    beforeServe.wait === true && heldServe.wait === true && heldServe.y === beforeServe.y && heldServe.x === beforeServe.x && heldServe.vy === 0,
    { beforeServe, heldServe },
  );
  await page.evaluate(() => {
    const hb = window.__HB;
    hb.players[0].tilt = 8;
    hb.startCharge(0);
  });
  await new Promise((r) => setTimeout(r, 400));
  const served = await page.evaluate(() => {
    const hb = window.__HB;
    hb.releaseHit(0);
    return { wait: hb.S.serveWait, vy: hb.ball.vy, screen: hb.S.screen };
  });
  check("releasing the aim hits the serve and unlocks walking", served.wait === false && served.vy < 0 && served.screen === "play", served);

  await page.evaluate(() => {
    const hb = window.__HB;
    hb.S.score = [0, 5];
    hb.S.screen = "end";
    hb.S.ended = false;
    hb.S.pointWinner = 1;
  });
  await new Promise((r) => setTimeout(r, 200));
  const go = await page.evaluate(() => window.__HB.LOSS_GIVEUP);
  await click(go);
  // Back to the party hauls the rig up first (about 2 seconds, tests/hit-balloon-stage.mjs); onEnd comes when that is done.
  await new Promise((r) => setTimeout(r, 300));
  check("onEnd waits for the rig to go up", ended.length === 0, ended);
  for (let i = 0; i < 40 && !ended.length; i++) await new Promise((r) => setTimeout(r, 100));
  const result = ended[0];
  check(
    "Back to the party passes with no points",
    !!result && result.won === false && result.passed === true && result.points === 0,
    result,
  );
} finally {
  await browser.close();
  await new Promise((resolve) => server.close(resolve));
}

if (fails.length) {
  console.log("Failed: " + fails.join(", "));
  process.exit(1);
}
console.log("hit-balloon pass checks passed");
