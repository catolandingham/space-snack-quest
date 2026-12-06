/**
 * Draws the v2 approval pictures.
 *   SSQ_PORT_OFFSET=4000 node docs/spacesuit-parkour/drawings-v2/render.mjs
 */
import http from "node:http";
import { existsSync, mkdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { chromePath } from "../../../tests/chrome-path.mjs";
import { PORT_OFFSET, root } from "../../../tests/game-page.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const port = 8780 + PORT_OFFSET;
const ids = [
  "squatch-run",
  "squatch-jump",
  "squatch-duck",
  "octopus-chase",
  "phone-spiral",
  "dip-swoop",
  "airlock-1-locker",
  "airlock-2-red",
  "airlock-3-vent",
  "airlock-4-open",
  "start-party",
];

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".png": "image/png",
};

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
    res.writeHead(404);
    res.end();
    return;
  }
  const ext = file.slice(file.lastIndexOf("."));
  res.writeHead(200, { "content-type": TYPES[ext] || "application/octet-stream" });
  res.end(readFileSync(file));
});
await new Promise((resolve) => server.listen(port, "127.0.0.1", resolve));

const puppeteer = (await import("puppeteer-core")).default;
const browser = await puppeteer.launch({ executablePath: chromePath(), headless: "new", args: ["--no-sandbox", "--disable-gpu"] });
const page = await browser.newPage();
page.on("pageerror", (err) => console.error("PAGE", err.message));
await page.setViewport({ width: 1200, height: 900, deviceScaleFactor: 1 });
await page.goto(`http://127.0.0.1:${port}/docs/spacesuit-parkour/drawings-v2/render.html`, { waitUntil: "networkidle0" });
await page.waitForFunction(() => window.__ready, { timeout: 15000 });
const err = await page.evaluate(() => window.__err || "");
if (err) console.error("draw error", err);
mkdirSync("/opt/cursor/artifacts", { recursive: true });
for (const id of ids) {
  const el = await page.$("#" + id);
  const file = join(here, id + ".png");
  await el.screenshot({ path: file });
  await el.screenshot({ path: join("/opt/cursor/artifacts", "parkour-v2-" + id + ".png") });
  console.log("wrote", id);
}
await browser.close();
await new Promise((resolve) => server.close(resolve));
console.log("drawings v2 ok");
