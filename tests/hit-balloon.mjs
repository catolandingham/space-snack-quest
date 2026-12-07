/**
 * Hit Balloon is a standalone page beside the game, so a phone can open it.
 * Render publishes the repo root (the same folder as index.html). This checks the
 * page is there, the build leaves it in place, a server of that folder returns it,
 * and it contains startHitBalloon.
 *   node tests/hit-balloon.mjs
 */
import { createServer } from "node:http";
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { root, PORT_OFFSET } from "./game-page.mjs";
import { buildHtml } from "../tools/build.mjs";

const pagePath = join(root, "hit-balloon.html");
const fails = [];
const check = (name, ok, detail) => {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${ok ? "" : " " + JSON.stringify(detail)}`);
  if (!ok) fails.push(name);
};

check("hit-balloon.html sits next to index.html", existsSync(pagePath) && existsSync(join(root, "index.html")));
const before = existsSync(pagePath) ? readFileSync(pagePath) : Buffer.alloc(0);
const text = before.toString("utf8");
check("the page contains startHitBalloon", text.includes("startHitBalloon"));

const built = await buildHtml();
const after = existsSync(pagePath) ? readFileSync(pagePath) : Buffer.alloc(0);
check(
  "the build leaves hit-balloon.html in the folder it publishes",
  before.length > 0 && before.equals(after) && typeof built === "string" && built.includes("<title>"),
);

const port = 8791 + PORT_OFFSET;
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
try {
  const res = await fetch(`http://127.0.0.1:${port}/hit-balloon.html`);
  const body = await res.text();
  check("the published page is served with HTTP 200", res.status === 200, res.status);
  check("the served page contains startHitBalloon", body.includes("startHitBalloon") && body.includes("HIT BALLOON"));
} finally {
  await new Promise((resolve) => server.close(resolve));
}

if (fails.length) {
  console.log("Failed: " + fails.join(", "));
  process.exit(1);
}
console.log("hit-balloon checks passed");
