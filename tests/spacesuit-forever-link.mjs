/**
 * The feel page's straight-to-FOREVER test link (Brian, Dec 7 2026): ?forever=1 skips the opening and starts a FOREVER
 * run at once; without it (or with any other value) the page plays the opening first, exactly as before.
 *   SSQ_PORT_OFFSET=7600 node tests/spacesuit-forever-link.mjs
 * FOREVER itself (the Otis egg, boosts, patterns) is tested by spacesuit-otis, spacesuit-boost and spacesuit-feel
 * through the same `forever: true` start; this suite checks the link reaches that start and nothing else changes.
 */
import http from "node:http";
import { existsSync, readFileSync, statSync } from "node:fs";
import { join, normalize } from "node:path";
import { chromePath } from "./chrome-path.mjs";
import { PORT_OFFSET, root, sleep } from "./game-page.mjs";

const port = 9137 + PORT_OFFSET;
const TYPES = { html: "text/html", js: "text/javascript", png: "image/png", jpg: "image/jpeg", mp3: "audio/mpeg", json: "application/json" };
const fails = [];
const check = (label, ok, detail) => {
  console.log(`${ok ? "PASS" : "FAIL"} ${label}${detail === undefined || ok ? "" : " " + JSON.stringify(detail)}`);
  if (!ok) fails.push(label);
};

const page = readFileSync(join(root, "side-games/spacesuit-parkour-feel.html"), "utf8");
check("the link is a URL only: the page adds no words or buttons for it", !/fillText|createElement\("button"\)|innerText|textContent/.test(page));

const server = http.createServer((req, res) => {
  const file = normalize(join(root, decodeURIComponent(new URL(req.url || "/", "http://127.0.0.1").pathname)));
  if (!file.startsWith(root) || !existsSync(file) || !statSync(file).isFile()) return res.writeHead(404), res.end();
  res.writeHead(200, { "content-type": TYPES[file.split(".").pop()] || "application/octet-stream" });
  res.end(readFileSync(file));
});
await new Promise((ok) => server.listen(port, "127.0.0.1", ok));
const puppeteer = (await import("puppeteer-core")).default;
const browser = await puppeteer.launch({ executablePath: chromePath(), headless: "new", args: ["--no-sandbox", "--disable-gpu"] });
const errors = [];
const open = async (query) => {
  const p = await browser.newPage();
  await p.setViewport({ width: 375, height: 812, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  p.on("pageerror", (e) => errors.push(query + ": " + String(e)));
  await p.goto(`http://127.0.0.1:${port}/side-games/spacesuit-parkour-feel.html${query}`, { waitUntil: "domcontentloaded" });
  await p.waitForFunction(() => window.__game && window.__game.snapshot);
  return p;
};
const snap = (p) => p.evaluate(() => { const s = window.__game.snapshot(); return { phase: s.phase, forever: s.forever, intro: s.intro, cardTitle: s.cardTitle, buttons: s.buttons, otis: s.otis.stage }; });

try {
  for (const query of ["", "?forever=0", "?forever=yes", "?foo=1"]) {
    const p = await open(query);
    await sleep(1500);
    const s = await snap(p);
    check(`the page ${query || "with no parameter"} plays the opening first, as before`, s.phase === "intro" && s.intro && s.forever === false, s);
    await p.close();
  }

  const p = await open("?forever=1");
  const first = await snap(p);
  check("?forever=1 skips the opening: the first frame is already a FOREVER run", first.phase !== "intro" && first.intro === "" && first.forever === true, first);
  check("?forever=1 starts on the run itself, not on a card", first.buttons.length === 0 && first.cardTitle === "", first);
  const skip = await p.evaluate(() => [...document.querySelectorAll("button")].filter((b) => b.offsetParent).length);
  check("no skip button (the opening's) shows on the FOREVER link", skip === 0, skip);
  // Left alone, the octopus catches him: the card must be FOREVER's own, so this is a real FOREVER run.
  await p.waitForFunction(() => { const s = window.__game.snapshot(); return s.buttons && s.buttons.length > 0; }, { timeout: 30000 });
  const end = await snap(p);
  check("left alone the run ends on FOREVER's own card (\"What a run!\")", end.forever === true && end.cardTitle === "What a run!", end);
  await p.close();
  check("no page errors", errors.length === 0, errors);
} finally {
  await browser.close();
  server.close();
}
console.log(fails.length ? `\n${fails.length} FAILED` : "\nALL PASSED");
process.exit(fails.length ? 1 : 0);
