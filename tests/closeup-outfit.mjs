/**
 * The snack bar's close-up draws only what he is wearing (Brian 2026-12-04: "every picture of Squatch draws only
 * what he is wearing; the shirt is not required"; src/modules/party-view.js, party-snacks-paw.js, sleeve-art.js):
 *   - with no shirt on, his arm is his own fur (#6b4428), with no orange (#ff8a3d) in the sleeve;
 *   - with the shirt on, the arm is the orange sleeve as before;
 *   - a shirt the alarm took (p.lostPieces has "body") is not drawn either: fur arm.
 * Checked in the picture, at phone size, along the sleeve's middle line (the points drawSnackPaw returns).
 */
import { join } from "node:path";
import { startGame, sleep, root } from "./game-page.mjs";

const PHONE = { width: 375, height: 812, isMobile: true, hasTouch: true, deviceScaleFactor: 2 };
const FUR = "#6b4428",
  SHIRT = "#ff8a3d";
const g = await startGame({ port: 9211, name: "closeup-outfit" });
const hall = await import(join(root, "src", "modules", "party-hall.js"));
const { CUT, BAR, slotAt } = await import(join(root, "src", "modules", "party-snacks.js"));
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const like = (a, b, tol = 14) => hex(a).every((v, j) => Math.abs(v - hex(b)[j]) <= tol);

// Opens the party at P6 with this outfit, stands him at the bar and opens the close-up. Returns the page and the
// colours along the middle of his sleeve (away from the cuff and the bag).
async function sleeveWith(outfit, lost) {
  const o = await g.open("?beat=party:P6", PHONE);
  await sleep(1200);
  const { page } = o;
  await page.evaluate(([outfit, lost, spot, BAR, slot]) => {
    window.requestAnimationFrame = () => 0;
    const p = window.__ss.op.ch1PartyNow;
    p.outfit = outfit;
    p.lostPieces = lost;
    window.__ss.op.sq.x = spot.x - 10;
    window.__ss.op.sq.y = spot.y + 10;
    for (let i = 0; i < 12; i++) window.__ss.tick(1 / 60);
    window.__ss.drawFrame();
    window.__ss.actionDown();
    window.__ss.actionUp();
    for (let i = 0; i < 480; i++) {
      const c = window.__ss.op.ch1PartyNow.snack;
      if (c && c.zoom >= 1) break;
      window.__ss.tick(1 / 60);
    }
    // wait for her back to turn, then tap the top snack: the paw reaches in (the sleeve is then well inside the picture)
    for (let i = 0; i < 1500; i++) {
      const c = window.__ss.op.ch1PartyNow.snack;
      if (c && c.phase === "back" && !c.reach && c.t >= BAR.away + 0.5) break;
      window.__ss.tick(1 / 60);
    }
    window.__ss.ch1Pointer("down", slot.x, slot.y);
    for (let i = 0; i < 20; i++) window.__ss.tick(1 / 60);
    window.__ss.drawFrame();
  }, [outfit, lost, hall.SNACK_SPOT, BAR, slotAt(0)]);
  const cols = await page.evaluate((bag) => {
    const w = window.SSQ.beat("ch1-party").snackDrawn(),
      paw = w && w.paw;
    if (!paw) return null;
    const c = document.querySelector("canvas"),
      k = c.width / 960,
      ctx = c.getContext("2d"),
      pts = paw.sleeve.filter((q) => q.y < 637 && Math.hypot(q.x - paw.cuff.x, q.y - paw.cuff.y) > 40 && !(q.x > bag.x0 - 10 && q.x < bag.x1 + 10 && q.y > bag.y0));
    return pts.map((q) => {
      const d = ctx.getImageData(Math.round(q.x * k), Math.round(q.y * k), 1, 1).data;
      return "#" + [d[0], d[1], d[2]].map((v) => v.toString(16).padStart(2, "0")).join("");
    });
  }, CUT.bag);
  return { o, cols };
}

const bare = { head: "tophat", face: "", body: "", legs: "boots" },
  dressed = { head: "tophat", face: "", body: "shirt", legs: "boots" };
const cases = [
  ["no shirt", bare, []],
  ["shirt worn", dressed, []],
  ["shirt lost to the alarm", dressed, ["body"]],
];
for (const [name, outfit, lost] of cases) {
  const { o, cols } = await sleeveWith(outfit, lost);
  const worn = name === "shirt worn";
  g.check(`${name}: the sleeve was drawn and sampled`, !!cols && cols.length >= 4, cols && cols.length);
  if (cols) {
    const orange = cols.filter((c) => like(c, SHIRT)).length,
      fur = cols.filter((c) => like(c, FUR, 8)).length;
    g.check(
      worn ? "with the shirt on his arm is the orange sleeve" : `${name}: his arm is his fur, no orange in the sleeve`,
      worn ? orange === cols.length : fur === cols.length && orange === 0,
      { orange, fur, n: cols.length },
    );
  }
  await o.page.close();
}
await g.finish("closeup-outfit");
