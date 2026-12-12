/**
 * One shared drawing for every ship page, and Mops sitting with his legs on his body.
 *   SSQ_PORT_OFFSET=4200 node tests/ship-characters.mjs
 */
import { readFileSync, readdirSync, writeFileSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { startGame, PORT_OFFSET, sleep } from "./game-page.mjs";

const shots = process.env.SSQ_SHOTS || join(tmpdir(), "ssq-shots");
mkdirSync(shots, { recursive: true });

const ship = new URL("../ship/", import.meta.url);
const pages = readdirSync(ship).filter((n) => n.endsWith(".html"));
let failed = 0;
const check = (label, ok, detail) => {
  console.log(`${ok ? "PASS" : "FAIL"} ${label}${ok || detail === undefined ? "" : " " + JSON.stringify(detail)}`);
  if (!ok) failed++;
};
const chars = readFileSync(new URL("characters.js", ship), "utf8");
check("the shared file draws both characters", chars.includes("function drawSquatch") && chars.includes("function drawMops"));
check("sitting legs start on the body", chars.includes("top = -10") && chars.includes("ey = -6"));
check(
  "no ship page keeps its own copy",
  pages.every((n) => !readFileSync(new URL(n, ship), "utf8").includes("function drawSquatch(") && readFileSync(new URL(n, ship), "utf8").includes('src="characters.js"')),
  pages.length,
);

const asked = 9111;
const port = asked + PORT_OFFSET;
const g = await startGame({ port: asked, name: "ship-characters" });
try {
  const { page, ctx, errors } = await g.open("?debug=1", { width: 390, height: 844 });
  await page.goto(`http://127.0.0.1:${port}/ship/tictactoe.html`, { waitUntil: "domcontentloaded" });
  await sleep(300);
  const sit = await page.evaluate(() => {
    const c = document.createElement("canvas");
    c.width = 360;
    c.height = 420;
    const ctx = c.getContext("2d", { willReadFrequently: true });
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, 360, 420);
    drawMops(ctx, 180, 360, 200, "sit");
    const d = ctx.getImageData(0, 0, 360, 420).data;
    const ink = [];
    for (let y = 0; y < 420; y++) {
      let n = 0;
      for (let x = 120; x < 250; x++) {
        const i = (y * 360 + x) * 4;
        if (d[i] < 250 || d[i + 1] < 250 || d[i + 2] < 250) n++;
      }
      ink.push(n > 6);
    }
    const foot = 360;
    let lowest = -1;
    for (let y = 0; y < 420; y++) {
      for (let x = 80; x < 280; x++) {
        const i = (y * 360 + x) * 4;
        if (d[i] < 180 && d[i + 1] < 180 && d[i + 2] < 180) lowest = y;
      }
    }
    return { gap: foot - lowest, lowest, url: c.toDataURL("image/png") };
  });
  writeFileSync(join(shots, "mops-sit-fixed.png"), Buffer.from(sit.url.split(",")[1], "base64"));
  check("Mops sitting rests on the floor (lowest ink to the foot line)", sit.gap >= -8 && sit.gap <= 14, sit);

  await page.goto(`http://127.0.0.1:${port}/ship/leg1.html?host=1`, { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => window.SSQShipRip && window.SSQShipRip.drawSquatchJacket, { timeout: 8000 });
  const rip = await page.evaluate(() => Object.keys(window.SSQShipRip));
  check("the rip uses the game's jacket, horns and beard", rip.includes("drawSquatchJacket") && rip.includes("drawBoomerang") && rip.includes("drawMopsBeardShape"), rip);
  const noisy = errors.filter((t) => !/favicon/i.test(t));
  check("no page errors", noisy.length === 0, noisy);
  await ctx.close();
} catch (e) {
  check("phone drawing", false, String(e && e.message ? e.message : e));
}
await g.finish("ship-characters");
if (failed) process.exit(1);
