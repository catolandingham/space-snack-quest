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

// ---------- the other pictures of him draw what he wears now (Brian 2026-12-04) ----------
const SHADES_HAT = { head: "tophat", face: "shades", body: "", legs: "" };
const WITH_SHIRT = { head: "tophat", face: "shades", body: "shirt", legs: "" };
// Counts the pixels near `hex` on the page's canvases (`sel`), inside rect {x,y,w,h} in 960-wide game units (or all of it).
const COUNT = `(sel, hex, tol, rect) => {
  const c = document.querySelector(sel), k = c.width / (rect && rect.unit || 960), ctx = c.getContext("2d");
  const r = rect || { x: 0, y: 0, w: c.width / k, h: c.height / k };
  const d = ctx.getImageData(Math.round(r.x * k), Math.round(r.y * k), Math.max(1, Math.round(r.w * k)), Math.max(1, Math.round(r.h * k))).data;
  const t = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  let n = 0;
  for (let i = 0; i < d.length; i += 4) Math.abs(d[i] - t[0]) <= tol && Math.abs(d[i + 1] - t[1]) <= tol && Math.abs(d[i + 2] - t[2]) <= tol && n++;
  return n;
}`;

// 2 and 3: caught at home, the guard's hand on his shoulder, then the LOCKUP card
{
  const o = await g.open("?beat=party:P7", PHONE);
  const { page } = o;
  await page.evaluate(() => window.__ss.lockedReady);
  await sleep(800);
  const r = await page.evaluate(
    (outfit, COUNT) => {
      const count = eval(COUNT),
        ss = window.__ss,
        n = ss.op,
        S = window.SSQ,
        out = {};
      for (let i = 0; i < 900 && !(n.room === "closet" && n.ch1PartyNow.alarm && n.ch1PartyNow.alarm.homeGuard && n.ch1PartyNow.alarm.homeGuard.door > 1); i++) {
        n.room === "hall" && n.ctrl && i % 10 === 0 && ss.tapAt(477, 605);
        ss.tick(1 / 30);
      }
      const p = n.ch1PartyNow;
      p.outfit = outfit;
      p.lostPieces = [];
      for (let i = 0; i < 180 && !(n.cur && n.cur.id === "jail"); i++) {
        const G = p.alarm && p.alarm.homeGuard;
        if (G && n.ctrl) {
          const d = 150 + 20 * Math.sin(i / 7);
          G.a = 0.15 * Math.sin(i / 9) + Math.PI;
          n.sq.x = G.x + Math.cos(G.a) * d;
          n.sq.y = G.y + Math.sin(G.a) * d * 0.3;
          n.sq.moving = true;
        }
        ss.tick(1 / 30);
        const m = S.catchMomentNow && S.catchMomentNow();
        if (m && !out.face) {
          ss.drawFrame();
          const q = S.catchMomentNow();
          if (q && q.hand && q.hand.reach >= 1) {
            const box = { x: q.sx - 60, y: q.sy - 200, w: 120, h: 140 };
            out.face = count("canvas", "#1e2430", 12, box);
            p.outfit = { ...outfit, face: "" };
            ss.drawFrame();
            out.noface = count("canvas", "#1e2430", 12, box);
            p.outfit = outfit;
          }
        }
      }
      ss.drawFrame();
      out.card = !!(n.cur && n.cur.id === "jail");
      out.hat = count("canvas", "#e5533d", 6);
      out.orange = count("canvas", "#ff8a3d", 10);
      p.outfit = { ...outfit, body: "shirt" };
      ss.drawFrame();
      out.orangeShirt = count("canvas", "#ff8a3d", 10);
      return out;
    },
    SHADES_HAT,
    COUNT,
  );
  g.check("catch moment: his shades stay on over the startled face (more dark ink than the same picture with no shades)", r.face != null && r.face - r.noface >= 15, r);
  g.check("LOCKUP card: he is behind the bars in his top hat", r.card && r.hat > 20, r);
  g.check("LOCKUP card: no orange shirt when he has none on", r.card && r.orange === 0, r);
  g.check("LOCKUP card: the orange shirt is there when he wears it", r.card && r.orangeShirt > 30, r);
  await o.page.close();
}

// 4: the truth-or-fib buttons
for (const [name, outfit] of [["no shirt", SHADES_HAT], ["shirt", WITH_SHIRT]]) {
  const o = await g.open("?beat=party:P9", PHONE);
  const { page } = o;
  await sleep(1200);
  await page.evaluate((outfit) => {
    window.__ss.op.ch1PartyNow.outfit = outfit;
    window.__ss.op.ch1PartyNow.lostPieces = [];
    window.SSQ.beat("ch1-party").restart();
  }, outfit);
  await sleep(500);
  const got = await page.evaluate(
    (COUNT) => {
      const count = eval(COUNT),
        ss = window.__ss,
        n = ss.op;
      for (let i = 0; i < 4000 && !window.SSQ.beat("ch1-party").truthTargets(); i++) {
        n.cur && ss.opTap();
        n.ctrl && !n.cur && window.SSQ.beat("ch1-party").finishCleanup();
        ss.tick(1 / 30);
      }
      const sel = 'canvas[aria-label="truth or fib"]';
      if (!document.querySelector(sel)) return null;
      return { hat: count(sel, "#e5533d", 6), orange: count(sel, "#ff8a3d", 10) };
    },
    COUNT,
  );
  g.check(`truth or fib, ${name}: both pictures show his top hat`, !!got && got.hat > 100, got);
  g.check(`truth or fib, ${name}: ${name === "shirt" ? "the shirt is there" : "no orange shirt"}`, !!got && (name === "shirt" ? got.orange > 100 : got.orange === 0), got);
  await page.close();
}

// 6: the little Polaroid shows what he wore at the click, not what he wears now
{
  const photo = await import(join(root, "src", "modules", "party-photo.js"));
  const c = await g.open("?beat=party:P6", PHONE);
  await sleep(1200);
  const stored = await c.page.evaluate((at) => {
    const ss = window.__ss,
      q = ss.op.ch1PartyNow;
    q.outfit = { head: "tophat", face: "shades", body: "shirt", legs: "" };
    q.lostPieces = ["body"];
    q.bandAt = q.bandAt || [0, 1, 2, 3].map(() => ({ x: 0, y: 0 }));
    q.shot = { phase: "count", t: 5, n: 1, in: true, got: false };
    ss.op.sq.x = at.x;
    ss.op.sq.y = at.y;
    for (let i = 0; i < 6; i++) ss.tick(1 / 30);
    return q.shot;
  }, photo.PHOTO_ROW.squatch);
  g.check("the photo click stores what he wore then (the shirt was already lost: not in it)", !!stored.got && !!stored.worn && stored.worn.head === "tophat" && stored.worn.eyes === "shades" && stored.worn.body === "", stored);
  await c.page.close();
  const o = await g.open("?beat=party:P9", PHONE);
  const { page } = o;
  await sleep(1200);
  // (a photo taken in the top hat and shades, no shirt; by the time he looks he wears the shirt)
  const seen = await page.evaluate(
    (COUNT) => {
      const count = eval(COUNT),
        ss = window.__ss,
        n = ss.op,
        q = n.ch1PartyNow;
      q.shot = { phase: "done", got: true, worn: { head: "tophat", face: "shades", body: "", legs: "" } };
      q.outfit = { head: "", face: "", body: "shirt", legs: "" };
      q.lostPieces = [];
      window.SSQ.beat("ch1-party").restart();
      for (let i = 0; i < 4000 && !window.SSQ.beat("ch1-party").truthTargets(); i++) {
        n.cur && ss.opTap();
        n.ctrl && !n.cur && window.SSQ.beat("ch1-party").finishCleanup();
        ss.tick(1 / 30);
      }
      const bed = { x: 0, y: 0, w: 960, h: 640 },
        P = () => ss.op.ch1PartyNow;
      P().keptPhoto = "bed";
      ss.drawFrame();
      const a = count("canvas", "#2b2f3c", 6, bed);
      P().shot.worn = { head: "", face: "", body: "shirt", legs: "" };
      ss.drawFrame();
      const b = count("canvas", "#2b2f3c", 6, bed);
      return { scene: P().scene, withHat: a, noHat: b, orangeNow: count("canvas", "#ff8a3d", 10, bed) };
    },
    COUNT,
  );
  g.check("little Polaroid: draws the top hat he wore at the click, though he wears none now", seen.withHat - seen.noHat >= 4, seen);
  await page.close();
}

// 7: Mops comments on a piece Squatch wore IN THE PHOTO (Brian 2026-12-06): the shirt, else hat, shades, bow tie,
// scarf, mustache, tutu, boots; none: no comment, and the close-up goes straight to his feet.
{
  const L = await import(join(root, "src", "modules", "party-lines.js"));
  const C = await import(join(root, "src", "modules", "party-cleanup.js"));
  const line = (id) => L.partyLine(id);
  const NONE = { head: "", face: "", body: "", legs: "" };
  const cases = [
    ["hat, no shirt", { head: "tophat", face: "", body: "", legs: "" }, "tophat", "mops-my-tophat", "mops-nice-tophat", "head"],
    ["shirt and hat", { head: "tophat", face: "", body: "shirt", legs: "" }, "shirt", "mops-my-shirt", "mops-nice-shirt", "body"],
    ["shades and boots", { head: "", face: "shades", body: "", legs: "boots" }, "shades", "mops-my-shades", "mops-nice-shades", "eyes"],
    ["boots only", { head: "", face: "", body: "", legs: "boots" }, "boots", "mops-my-boots", "mops-nice-boots", "feet"],
    ["nothing", NONE, "", "", "", ""],
  ];
  for (const [name, worn, pieceId, myId, niceId, spot] of cases) {
    const o = await g.open("?beat=party:P9", PHONE);
    const { page } = o;
    await sleep(1200);
    const r = await page.evaluate(
      ([worn, FIND]) => {
        const ss = window.__ss,
          n = ss.op,
          B = () => window.SSQ.beat("ch1-party");
        let q = n.ch1PartyNow;
        // (he wore `worn` in the photo; by now he wears the full outfit, which must not matter)
        q.outfit = { head: "tophat", face: "shades", body: "shirt", legs: "boots" };
        q.lostPieces = [];
        B().restart();
        q = n.ch1PartyNow;
        for (let i = 0; i < 60; i++) ss.tick(1 / 30);
        // (the party restart clears the photo: he joined it, wearing `worn`, and the Polaroid lies on the floor)
        q.shot = { phase: "done", got: true, worn };
        q.clean.find = { ...FIND };
        B().cleanAll();
        q.clean.phase = "find";
        n.cur && ss.opTap();
        const c = () => B().now().clean,
          out = { lines: [] };
        // go to the Polaroid on the floor and pick it up
        const f = c().find;
        ss.tapAt(f.x, f.y + 30);
        for (let i = 0; i < 4000 && !(n.act && /PICK UP/.test(n.act.verb)); i++) {
          n.cur && ss.opTap();
          ss.tick(1 / 30);
        }
        out.act = n.act ? n.act.verb : "";
       
        if (!n.act) return out;
        ss.actionDown();
        ss.actionUp();
        for (let i = 0; i < 600 && !c().close; i++) ss.tick(1 / 30);
        for (let i = 0; i < 300 && n.cur; i++) (n.cur && ss.opTap(), ss.tick(1 / 30));
        out.close = c().close;
        out.piece = c().closePiece;
        out.targets = c().targets;
        ss.drawFrame();
        const T = out.targets;
        if (T && out.close === "piece") {
          ss.tapAt(T.piece.x, T.piece.y);
          for (let i = 0; i < 200 && !(n.cur && n.cur.b); i++) ss.tick(1 / 30);
          out.mine = n.cur && n.cur.b ? n.cur.b.text : "";
          for (let i = 0; i < 300 && (c().close === "piece" || c().close === "said" || n.cur); i++) (n.cur && ss.opTap(), ss.tick(1 / 30));
          out.afterTap = c().close;
        }
        return out;
      },
      [worn, C.findFor({ shot: { got: true } })],
    );
    g.check(`photo wearing ${name}: the Polaroid can be picked up`, /PICK UP/.test(r.act || ""), r);
    if (!pieceId) {
      g.check(`photo wearing ${name}: no piece step, straight to his feet`, r.close === "feet" && r.piece === "", r);
    } else {
      g.check(`photo wearing ${name}: the piece step is for the ${pieceId}`, r.close === "piece" && r.piece === pieceId, r);
      const spotY = { head: -47, eyes: -31, body: -14, feet: -5.5 }[spot];
      const T = r.targets || {};
      g.check(`photo wearing ${name}: the highlight box is at his ${spot}${spot === "feet" ? ", just above the feet box" : ""}`, !!T.piece && (spot === "feet" ? T.piece.y1 <= T.feet.y0 + 1 && T.piece.y < T.feet.y : Math.abs((T.feet.y - T.piece.y) / ((T.feet.y1 - T.feet.y0) / 12) - (-1 - spotY)) < 3), T);
      g.check(`photo wearing ${name}: Mops says "${line(myId)}" at the tap, then the feet step`, r.mine === line(myId) && r.afterTap === "feet", r);
    }
    // TELL, with the photo: the nice line (or none)
    const said = await page.evaluate(() => {
      const ss = window.__ss,
        n = ss.op,
        B = () => window.SSQ.beat("ch1-party"),
        seen = [];
      B().finishCleanup();
      for (let i = 0; i < 6000 && !B().truthTargets(); i++) {
        n.cur && ss.opTap();
        n.ctrl && !n.cur && B().finishCleanup();
        ss.tick(1 / 30);
      }
      B().truthChoose("tell");
      for (let i = 0; i < 6000; i++) {
        if (n.cur && n.cur.b) {
          const t = n.cur.b.text;
          seen[seen.length - 1] !== t && seen.push(t);
          if (t === "Here's why you have to hide.") break;
        }
        n.cur && ss.opTap();
        ss.tick(1 / 30);
        if (seen.length > 14) break;
      }
      return seen;
    });
    const nice = said.filter((t) => /^Nice /.test(t));
    g.check(`photo wearing ${name}: after TELL Mops says ${niceId ? `"${line(niceId)}"` : "no nice line"}`, JSON.stringify(nice) === JSON.stringify(niceId ? [line(niceId)] : []), said);
    await page.close();
  }
}
await g.finish("closeup-outfit");
