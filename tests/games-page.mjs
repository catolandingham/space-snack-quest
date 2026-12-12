/**
 * Brian's tester page, games/index.html (live at /games/): every link on it opens a game that starts, at 390x844.
 *   - the page has the headings, a title "Snack Quest games", no sideways scroll, big tap targets (44 px or more)
 *   - every link points at a file that exists, or at the game with a ?play= that the game knows
 *   - each target loads with no console error and shows a canvas; each ?play= link really starts its mini game
 *   - the phone's back button returns to the list
 *   node tests/games-page.mjs      (SSQ_SHOTS=<folder> saves one picture per target)
 */
import http from "node:http";
import { existsSync, mkdirSync, readFileSync, statSync } from "node:fs";
import { extname, join } from "node:path";
import { root, sleep, PORT_OFFSET } from "./game-page.mjs";
import { chromePath } from "./chrome-path.mjs";

const SHOTS = process.env.SSQ_SHOTS || join(root, "tests", "out", "games-page");
mkdirSync(SHOTS, { recursive: true });
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".mp3": "audio/mpeg", ".png": "image/png", ".jpg": "image/jpeg", ".json": "application/json", ".svg": "image/svg+xml", ".webp": "image/webp", ".ogg": "audio/ogg", ".wav": "audio/wav", ".css": "text/css" };
// A plain static server over the repo, folders served by their index.html like the live site does.
const server = http.createServer((req, res) => {
  let path = "/";
  try { path = decodeURIComponent(new URL(req.url || "/", "http://x").pathname); } catch {}
  let file = join(root, path);
  if (!file.startsWith(root)) { res.writeHead(403); res.end(); return; }
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, "index.html");
  if (!existsSync(file)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { "content-type": TYPES[extname(file)] || "application/octet-stream" });
  res.end(readFileSync(file));
});
const port = 9460 + PORT_OFFSET;
await new Promise((r) => server.listen(port, "127.0.0.1", r));
const origin = `http://127.0.0.1:${port}`;
const puppeteer = (await import("puppeteer-core")).default;
const browser = await puppeteer.launch({ executablePath: chromePath(), headless: "new", args: ["--no-sandbox", "--autoplay-policy=no-user-gesture-required", "--use-gl=swiftshader"] });
let bad = 0;
const check = (name, ok, detail) => { console.log((ok ? "PASS " : "FAIL ") + name); if (!ok) { bad++; if (detail !== undefined) console.log("   ", typeof detail === "string" ? detail : JSON.stringify(detail)); } };
const PHONE = { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 1 };

async function openPage(url) {
  const page = await browser.newPage();
  await page.setViewport(PHONE);
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e && e.message ? e.message : e)));
  page.on("console", (m) => { if (m.type() === "error" && !/favicon|Failed to load resource/i.test(m.text())) errors.push(m.text()); });
  await page.goto(url, { waitUntil: "domcontentloaded" });
  return { page, errors };
}

// ---- the list ----
const { page: list, errors: listErrors } = await openPage(origin + "/games/");
await sleep(300);
const info = await list.evaluate(() => ({
  title: document.title,
  heads: [...document.querySelectorAll("h2")].map((h) => h.textContent.trim()),
  links: [...document.querySelectorAll("a.game")].map((a) => ({ href: a.getAttribute("href"), name: a.querySelector("b").textContent.trim(), line: a.querySelector("span").textContent.trim(), h: a.getBoundingClientRect().height, w: a.getBoundingClientRect().width })),
  wide: document.documentElement.scrollWidth > innerWidth,
  yellow: /#(ff|f[a-f])[a-f0-9]{2}00|yellow|gold/i.test(document.documentElement.outerHTML),
}));
await list.screenshot({ path: join(SHOTS, "games-list.png"), fullPage: true });
check("the page title is Snack Quest games", info.title === "Snack Quest games", info.title);
check("the headings are the five groups, then Only inside the game", ["Ship trips", "Board and card games", "Party games", "Chapter games", "Extras", "Only inside the game"].every((h, i) => info.heads[i] === h) && info.heads.length === 6, info.heads);
check("no sideways scroll at 390 wide", !info.wide);
check("every link is a big tap target (44 px or more high)", info.links.every((l) => l.h >= 44), info.links.filter((l) => l.h < 44));
check("every link has a name and one short line", info.links.every((l) => l.name && l.line && l.line.length < 120));
check("no yellow on the page", !info.yellow);
check("the list loads with no console error", listErrors.length === 0, listErrors);

// ---- every link resolves ----
const PLAY = ["dance", "official", "snacks", "photo", "octopus"];
const missing = [];
for (const l of info.links) {
  const u = new URL(l.href, origin + "/games/");
  const rel = u.pathname.replace(/^\//, "");
  if (u.pathname === "/") {
    const id = u.searchParams.get("play");
    if (!PLAY.includes(id) || u.searchParams.get("ch") !== "1") missing.push(l.href);
  } else if (!existsSync(join(root, rel))) missing.push(l.href);
}
check(`all ${info.links.length} links point at a real file or a known ?play=`, missing.length === 0, missing);
const dup = info.links.map((l) => l.href).filter((h, i, a) => a.indexOf(h) !== i);
check("no link is listed twice", dup.length === 0, dup);

// ---- every target loads, shows a canvas, and (for ?play=) starts its game ----
const slug = (href) => href.replace(/^\.\.\//, "").replace(/[^a-z0-9]+/gi, "-").replace(/-$/, "");
const started = {
  dance: (p) => p.dance && p.dance.kind === "friend",
  official: (p) => p.dance && p.dance.kind === "official",
  snacks: (p) => !!p.snack,
  photo: (p) => !!p.shot,
  octopus: (p) => p.oct && p.oct.mode === "parkour",
};
const ONLY = process.env.GP_ONLY ? new RegExp(process.env.GP_ONLY) : null; // (a batch of links, to keep one run short)
for (const l of info.links) {
  if (ONLY && !ONLY.test(l.href)) continue;
  const url = new URL(l.href, origin + "/games/").href;
  const play = new URL(url).searchParams.get("play");
  const { page, errors } = await openPage(url);
  let ok = false, detail = "";
  if (play) {
    for (let i = 0; i < 100 && !ok; i++) {
      await sleep(300);
      ok = await page.evaluate((id, src) => { try { const p = window.__ss.op.ch1PartyNow; return !!p && new Function("p", "return " + src)(p); } catch (e) { return false; } }, play, started[play].toString().replace(/^\(?p\)? => /, ""));
    }
    detail = "the party game did not start";
  } else {
    await sleep(1200);
    ok = await page.evaluate(() => !!document.querySelector("canvas"));
    detail = "no canvas";
  }
  await sleep(500);
  await page.screenshot({ path: join(SHOTS, slug(l.href) + ".png") });
  const wide = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
  check(`${l.name}: opens and ${play ? "starts its game" : "shows its canvas"}, with no console error`, ok && errors.length === 0, ok ? errors : detail);
  if (!play) check(`${l.name}: no sideways scroll at 390 wide`, !wide || /spacesuit|leg\d|hit-balloon/.test(l.href), "sideways scroll");
  await page.close();
}

// ---- the phone's back button comes back to the list ----
{
  const { page } = await openPage(origin + "/games/");
  await page.click('a[href="../ship/yacht.html"]');
  await page.waitForFunction(() => location.pathname.endsWith("/ship/yacht.html"), { timeout: 5000 });
  await sleep(300);
  await page.goBack();
  await page.waitForFunction(() => location.pathname === "/games/", { timeout: 5000 }).catch(() => {});
  const back = await page.evaluate(() => location.pathname);
  check("a game opens in the same tab and the back button returns to the list", back === "/games/", back);
  await page.close();
  const { page: p2 } = await openPage(origin + "/games/");
  await p2.click('a[href="../?ch=1&play=dance"]');
  await p2.waitForFunction(() => location.pathname === "/" , { timeout: 5000 });
  await sleep(2500);
  await p2.goBack();
  await p2.waitForFunction(() => location.pathname === "/games/", { timeout: 5000 }).catch(() => {});
  const back2 = await p2.evaluate(() => location.pathname);
  check("a party game opens in the same tab and the back button returns to the list", back2 === "/games/", back2);
  await p2.close();
}
await browser.close();
server.close();
console.log(bad ? `games-page: ${bad} FAILED` : "games-page checks passed");
process.exit(bad ? 1 : 0);
