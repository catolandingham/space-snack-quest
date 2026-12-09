/**
 * Draws the Spacesuit Parkour design stills with the game's own Squatch, hat, glasses,
 * horns, and octopus picture. Not a game. Not a test.
 *
 *   SSQ_PORT_OFFSET=2300 node docs/spacesuit-parkour/render-stills.mjs
 */
import http from "node:http";
import { existsSync, mkdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { chromePath } from "../../tests/chrome-path.mjs";
import { PORT_OFFSET, root } from "../../tests/game-page.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const port = 9317 + PORT_OFFSET;
const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".png": "image/png",
  ".css": "text/css",
  ".json": "application/json",
};

function startServer() {
  const server = http.createServer((req, res) => {
    let pathname = "/";
    try {
      pathname = decodeURIComponent(new URL(req.url || "/", "http://127.0.0.1").pathname);
    } catch {
      res.writeHead(400);
      res.end();
      return;
    }
    const file = normalize(join(root, pathname));
    if (!file.startsWith(root) || !existsSync(file) || !statSync(file).isFile()) {
      console.error("404", pathname);
      res.writeHead(404);
      res.end();
      return;
    }
    const ext = file.slice(file.lastIndexOf("."));
    res.writeHead(200, { "content-type": TYPES[ext] || "application/octet-stream" });
    res.end(readFileSync(file));
  });
  return new Promise((resolve) => server.listen(port, "127.0.0.1", () => resolve(server)));
}

const server = await startServer();
const puppeteer = (await import("puppeteer-core")).default;
const chrome = chromePath();
if (!existsSync(chrome)) {
  console.error("Chrome was not found at " + chrome);
  process.exit(1);
}
const browser = await puppeteer.launch({
  executablePath: chrome,
  headless: "new",
  args: ["--no-sandbox", "--disable-gpu"],
});
try {
  const page = await browser.newPage();
  page.on("pageerror", (err) => console.error("PAGE", err));
  page.on("console", (msg) => {
    if (msg.type() === "error") console.error("CONSOLE", msg.text());
  });
  await page.setViewport({ width: 1400, height: 900, deviceScaleFactor: 1 });
  await page.goto("http://127.0.0.1:" + port + "/docs/spacesuit-parkour/render-stills.html", {
    waitUntil: "networkidle0",
    timeout: 30000,
  });
  await page.waitForFunction("window.__ready === true", { timeout: 20000 });
  const failed = await page.evaluate(() => window.__error || "");
  if (failed) throw new Error(failed);
  const report = await page.evaluate(() => window.__report);
  console.log(JSON.stringify(report, null, 2));
  mkdirSync(here, { recursive: true });
  const ids = await page.evaluate(() => [...document.querySelectorAll("canvas")].map((c) => c.id));
  for (const id of ids) {
    const el = await page.$("#" + id);
    await el.screenshot({ path: join(here, id + ".png") });
    console.log("wrote", id + ".png");
  }
} finally {
  await browser.close();
  await new Promise((resolve) => server.close(resolve));
}
