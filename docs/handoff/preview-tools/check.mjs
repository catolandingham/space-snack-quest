// Live-check every preview link at phone size 390x844. node /workspace/ch2-previews/check.mjs
import { chromium } from "/workspace/ch2-previews/230/node_modules/playwright/index.mjs";
import { readFileSync } from "node:fs";
const BASE = "https://squatch-ch2-previews.netlify.app/";
const SHOTS = "/workspace/ch2-previews/shots";
const rows = readFileSync("/workspace/ch2-previews/site/.labels", "utf8").trim().split("\n").map((l) => l.split("|"));
const links = [["index", ""], ...rows.map(([n, , q]) => [`pr${n}`, `pr${n}/${q}`])];
const browser = await chromium.launch({ executablePath: "/home/box/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome" });
let bad = 0;
for (const [name, path] of links) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  const errors = [];
  page.on("console", (m) => m.type() === "error" && errors.push("console: " + m.text()));
  page.on("pageerror", (e) => errors.push("pageerror: " + e.message));
  page.on("response", (r) => r.status() >= 400 && errors.push(`HTTP ${r.status()} ${r.url()}`));
  const resp = await page.goto(BASE + path, { waitUntil: "load", timeout: 60000 });
  await page.waitForTimeout(name === "index" ? 1000 : 7000);
  const state = await page.evaluate(() => {
    const ss = window.__ss, c = ss && ss.op && ss.op.cur;
    const f = document.getElementById("ssq-piece");
    return {
      title: document.title,
      card: c ? (c.text || (c.b && c.b.text) || "") : null,
      chip: ss && ss.op ? ss.op.chip || null : null,
      piece: window.SSQ && window.SSQ.pieceUp ? window.SSQ.pieceUp() : null,
      pieceSrc: f ? f.getAttribute("src") : null,
      buttons: [...document.querySelectorAll("a.btn")].map((a) => [a.textContent, Math.round(a.getBoundingClientRect().height), getComputedStyle(a).fontSize]),
    };
  });
  await page.screenshot({ path: `${SHOTS}/${name}-390x844.png` });
  console.log(JSON.stringify({ name, url: BASE + path, status: resp.status(), errors, state }));
  if (resp.status() !== 200 || errors.length) bad++;
  await ctx.close();
}
await browser.close();
console.log(bad ? `PROBLEMS on ${bad} link(s)` : "PASS");
