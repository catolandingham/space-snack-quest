/**
 * How every Chapter 4 scene looks on a phone (2026-12-23), measured on what is really drawn at each moment that waits for the
 * player (tests/ch4-walk.mjs), at 390x844, 390x740, 390x640 and 844x390:
 *   - Squatch is big enough: at least 10% of the picture at the dock, 12 to 14% at the stand, 13% or more in the house and the
 *     reunion (the hold has only Mops in it: 13% or more upright, 10% sideways); Mom is 1.15 and Dad 1.25 times his height, and the stand's door is taller than Dad,
 *   - nobody in the dock or the house is smaller than before that pass, on any screen from a small phone to a big one (CLAUDE.md: never shrink a character),
 *   - everyone is fully inside the picture,
 *   - every must-do step has its yellow outline and its "VERB · thing" label, both on screen, and nothing else is yellow,
 *   - every bubble is just above its speaker's head, covers no face, stays on screen, one at a time, with no goal chip,
 *   - the crate at the dock and the stand carries Chapter 1's stamp; each shared thing has one drawing (src/modules/ch4-art.js),
 *   - the dock's three hops: rushing them is seen by a light, waiting for the dark gets him through,
 *   - the paper confetti at the gate falls and is gone, and the house has no blank picture frame.
 *   node tests/ch4-look.mjs
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { startGame, root } from "./game-page.mjs";
import { CH4_PIECES, openPiece, walkPiece } from "./ch4-walk.mjs";
import { FAMILY } from "../src/modules/snack-name.js";
import { CH4_STAND } from "../src/modules/ch4-art.js";

const g = await startGame({ port: 9212, name: "ch4-look" });
const SIZES = [[390, 844], [390, 740], [390, 640], [844, 390]]; // (390x740: a phone with the browser's bars up)
// Squatch's height as a share of the picture: [least, most] upright at 390x844, and the least on the other two screens
const TALL = { searchlight: [0.1, 0.14, 0.1], "ch4-stand": [0.12, 0.14, 0.12], "ch4-slip": [0.13, 0.22, 0.1], "ch4-house": [0.13, 0.22, 0.13], "ch4-reunion": [0.13, 0.24, 0.13] };
const GAME_SKIP = "SKIP \u00b7 scene"; // the game's own SKIP button on a scene page (tests/scene-skip.mjs): a button, not a step's label
const STEPS = {
  searchlight: ["HIDE · trash can", "GO · gate", "MOP · fur"],
  "ch4-stand": ["READ · poster", "KNOCK · door", "HUG! · Mom and Dad"],
  "ch4-slip": ["MOP · floor", "LOOK · under the seat"],
  "ch4-house": ["EAT · cake", "ROLL · ball", "GRAB · Guardian Box", "EXIT · door"],
  "ch4-reunion": ["GO · Mops", "SING · song"],
  "ch4-end": [],
};
const over = (a, b) => Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) > 1 && Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) > 1;
const faceBox = (f) => ({ x: f.x0, y: f.y0, w: f.x1 - f.x0, h: f.y1 - f.y0 });
const inside = (b, m, slack = 1) => b.x >= -slack && b.y >= -slack && b.x + b.w <= m.W + slack && b.y + b.h <= m.H + slack;
/** Who a drawn person is: the piece's own name for the head nearest to the top of the drawn box. */
const nameOf = (m, p) => {
  if (p.who === "mops") return "mops";
  const near = m.faces.filter((f) => f.who !== "mops").map((f) => [Math.abs((f.x0 + f.x1) / 2 - (p.box.x + p.box.w / 2)) + Math.abs(f.y0 - p.box.y), f.who]).sort((a, b) => a[0] - b[0])[0];
  return near ? near[1].replace("squatch", "sq") : "sq";
};
/** Yellow dots on the page's canvas: inside the goal's label, near the goal's own box, and anywhere else. */
const yellow = (page, m) =>
  page.evaluate((label, goal) => {
    const c = document.getElementById("ssq-piece").contentDocument.querySelector("canvas"), k = c.width / c.clientWidth, d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data;
    const near = (r, x, y, e) => r && x > r.x - e && x < r.x + r.w + e && y > r.y - e && y < r.y + r.h + e;
    const out = { label: 0, band: 0, other: 0 };
    for (let i = 0; i < d.length; i += 4) {
      if (Math.abs(d[i] - 255) > 6 || Math.abs(d[i + 1] - 207) > 8 || Math.abs(d[i + 2] - 51) > 12) continue;
      const x = ((i / 4) % c.width) / k, y = Math.floor(i / 4 / c.width) / k;
      out[near(label, x, y, 3) ? "label" : near(goal, x, y, 26) ? "band" : "other"]++;
    }
    return out;
  }, m.labels[m.goal] || null, m.rects[m.goal] || null);

const all = {};
for (const id of Object.keys(CH4_PIECES)) for (const [width, height] of SIZES) {
  const at = `${id} ${width}x${height}`;
  const marks = [];
  const moments = await walkPiece(g, id, { width, height }, async (page, m) => { marks.push(await yellow(page, m)); });
  all[at] = moments;
  g.check(`${at}: it plays from the first line to the last with no page error`, moments.length >= 9 && moments.errors.length === 0, { n: moments.length, errors: moments.errors });
  const off = moments.flatMap((m) => m.people.filter((p) => p.box && !inside(p.box, m)).map((p) => [m.n, p.who, p.box]));
  g.check(`${at}: everyone is fully inside the picture at every stop`, off.length === 0, off);

  if (TALL[id]) {
    const share = [], small = [], ratio = [];
    for (const m of moments) {
      const who = {};
      for (const p of m.people) if (p.box) who[nameOf(m, p)] = p;
      const lead = id === "ch4-slip" ? who.mops : who.sq;
      if (lead) share.push(lead.box.h / m.H);
      if (!who.sq) continue;
      for (const [n, r] of [["mom", 1.15], ["dad", 1.25]]) if (who[n]) (who[n].box.h > who.sq.box.h || small.push([m.n, n])), Math.abs(who[n].size / who.sq.size - r) > 0.02 && ratio.push([m.n, n, who[n].size / who.sq.size]);
    }
    const [lo, hi, other] = TALL[id], least = Math.min(...share), most = Math.max(...share), up = height === 844;
    g.check(`${at}: ${id === "ch4-slip" ? "Mops" : "Squatch"} is ${up ? `${Math.round(lo * 100)} to ${Math.round(hi * 100)}%` : `at least ${Math.round(other * 100)}%`} of the picture's height`, share.length > 0 && least >= (up ? lo : other) && (!up || most <= hi), [least, most]);
    console.log(`NOTE ${at}: ${id === "ch4-slip" ? "Mops" : "Squatch"} ${(least * 100).toFixed(1)} to ${(most * 100).toFixed(1)}%`);
    if (["ch4-stand", "ch4-house", "ch4-reunion"].includes(id)) g.check(`${at}: Mom and Dad are taller than Squatch, 1.15 and 1.25 times`, small.length === 0 && ratio.length === 0 && moments.some((m) => m.faces.some((f) => f.who === "dad")), { small, ratio });
  }

  const steps = moments.filter((m) => m.at !== "next");
  const bare = steps.filter((m, i) => { const y = marks[moments.indexOf(m)]; return !m.labels[m.goal] || !inside(m.labels[m.goal], m) || y.label < 400 || y.band < 60; });
  g.check(`${at}: every must-do step has its outline and its label, both on screen`, bare.length === 0, bare.map((m) => [m.n, m.goal, m.labels, marks[moments.indexOf(m)]]));
  const words = new Set(steps.flatMap((m) => m.texts));
  g.check(`${at}: the labels are the ones the steps should have (${STEPS[id].join(", ") || "none"})`, STEPS[id].every((l) => words.has(l)) && [...words].filter((t) => / · /.test(t) && t !== GAME_SKIP).every((t) => STEPS[id].includes(t)), [...words].filter((t) => / · /.test(t)));
  const stray = moments.filter((m, i) => marks[i].other > 12 || (m.at === "next" && marks[i].band + marks[i].label + marks[i].other > 12));
  g.check(`${at}: nothing else is yellow`, stray.length === 0, stray.map((m) => [m.n, m.goal, marks[moments.indexOf(m)]]));

  const wrong = [];
  for (const m of moments) {
    if (m.bubbles.length > 1) wrong.push([m.n, "two bubbles"]);
    for (const b of m.bubbles) {
      const tag = { x: b.box.x + 16, y: b.box.y - 24, w: b.who === "worker" ? 0 : { sq: 88, mops: 68, zip: 52 }[b.who] || 60, h: 26 }; // the name tag on its top edge
      const h = b.head, gap = h.y0 - (b.box.y + b.box.h), cx = (h.x0 + h.x1) / 2;
      if (gap < 0) wrong.push([m.n, b.text, "not above the head", gap]);
      if (gap > h.y1 - h.y0) wrong.push([m.n, b.text, "more than a head away", gap]);
      if (cx < b.box.x - (h.x1 - h.x0) / 2 || cx > b.box.x + b.box.w + (h.x1 - h.x0) / 2) wrong.push([m.n, b.text, "to one side"]);
      if (!inside(b.box, m, 0) || tag.y < 0) wrong.push([m.n, b.text, "off the screen"]);
      for (const f of m.faces) if (over(b.box, faceBox(f)) || over(tag, faceBox(f))) wrong.push([m.n, b.text, "covers " + f.who]);
      if (!(b.who === "sq" && m.people.every((p) => p.who === "mops")) && !m.faces.some((f) => Math.abs(f.x0 - h.x0) < 1 && Math.abs(f.y0 - h.y0) < 1)) wrong.push([m.n, b.text, "points at nobody"]); // (before he climbs out, Squatch speaks from inside the crate)
      if (m.chip) wrong.push([m.n, b.text, "a goal chip is up"]);
    }
  }
  if (id !== "ch4-end") g.check(`${at}: every bubble is just above its speaker's head, covers no face, and is alone`, wrong.length === 0 && moments.some((m) => m.bubbles.length), wrong);
}

// ---------- nobody smaller than before the pass of 2026-12-23 (the old pages' own size rule, in git at 010187ac) ----------
for (const [id, viewH, share] of [["ch4-house", 600, 1], ["searchlight", 720, 0.6818]]) { // (share: the dock's people are drawn 1.47 to 1.5 times as big now, so its scale may be that much less)
  const { ctx, page, hook } = await openPiece(g, id, { width: 390, height: 844 });
  const less = [];
  for (const [W, H] of [[320, 568], [360, 700], [390, 664], [390, 700], [390, 740], [390, 790], [390, 844], [430, 932], [740, 360], [844, 390], [820, 1180], [1024, 1366], [1366, 1024], [2560, 1440]]) {
    await page.setViewport({ width: W, height: H, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
    await page.waitForFunction((W, H) => { const w = document.getElementById("ssq-piece").contentWindow; return w.innerWidth === W && w.innerHeight === H; }, { timeout: 4000 }, W, H);
    const k = await page.evaluate(async (hook) => { const w = document.getElementById("ssq-piece").contentWindow; await new Promise((ok) => w.requestAnimationFrame(() => w.requestAnimationFrame(ok))); return w[hook].U.k; }, hook);
    const was = Math.min(W / 400, (H - 140) / viewH) * share;
    if (!(k >= was - 0.001)) less.push([`${W}x${H}`, k, was]);
  }
  g.check(`${id}: nobody is smaller than before on any of 14 screen sizes`, less.length === 0, less);
  await ctx.close();
}

// ---------- the stand's door, and the crate's words ----------
{
  const dad = Math.max(...all["ch4-stand 390x844"].flatMap((m) => m.people.map((p) => (p.box ? p.box.h : 0))));
  const { ctx, page } = await openPiece(g, "ch4-stand", { width: 390, height: 844 });
  const k = await page.evaluate(() => document.getElementById("ssq-piece").contentWindow.__st.rects && document.getElementById("ssq-piece").contentWindow.__st.U.k);
  const door = await page.evaluate(() => { const a = document.getElementById("ssq-piece").contentWindow.__st; return a.D.door.h * a.U.k; });
  g.check("the stand's door is taller than Dad", door > dad && door > CH4_STAND.door.h * 0.5, { door, dad, k });
  await ctx.close();
}
for (const id of ["searchlight", "ch4-stand"]) {
  const { ctx, page, hook } = await openPiece(g, id, { width: 390, height: 844 });
  const got = await page.evaluate((hook) => {
    const w = document.getElementById("ssq-piece").contentWindow, a = w[hook], n0 = window.SSQ.crateStampDrawn().stamps;
    const draw = w.CH4_ART.crate, at = [];
    w.CH4_ART.crate = (...q) => { const r = draw(...q); at.push({ eyes: r.eyes, y0: r.y0, y1: r.y1, x0: r.x0, x1: r.x1 }); return r; };
    a.tick ? a.tick(0) : 0;
    const c = w.document.querySelector("canvas"), q = at[0], k = c.width / c.clientWidth, m = c.getContext("2d");
    let red = 0;
    const d = m.getImageData(0, 0, c.width, c.height).data;
    for (let i = 0; i < d.length; i += 4) if (d[i] > 180 && d[i + 1] < 75 && d[i + 2] < 65 && Math.floor(i / 4 / c.width) / k > 844 * 0.45) red++;
    return { calls: at.length, crate: q, red, stamps: window.SSQ.crateStampDrawn().stamps - n0, last: window.SSQ.crateStampDrawn().last };
  }, hook);
  g.check(`${id}: the crate is Chapter 1's, with its stamp in red on it, and its dark gap inside its own box`, got.calls === 1 && got.red > 60 && got.stamps === 1 && !!got.last && got.crate.eyes.y > got.crate.y0 && got.crate.eyes.y < got.crate.y1, got);
  g.check(`${id}: the stamp reads what Chapter 1's crate reads (${FAMILY.FADED})`, JSON.stringify(got.last).includes(FAMILY.FADED.replace(/^_/, "")), got.last);
  await ctx.close();
}

// ---------- the dock's three hops ----------
{
  const { ctx, page } = await openPiece(g, "searchlight", { width: 390, height: 844 });
  const r = await page.evaluate(() => {
    const a = document.getElementById("ssq-piece").contentWindow.__sl, D = a.D, start = (t0, h) => {
      const c = a.core0(a.T, "x"), S = c.S, from = h > 0 ? D.cans[h - 1] : D.start;
      Object.assign(S, { step: "play", lt: t0 }); Object.assign(S.sq, { x: from.x, y: from.y, at: h - 1, hidden: h > 0 });
      return c;
    };
    let rushed = 0, n = 0;
    const gap = [0, 0, 0];
    for (let t0 = 0; t0 < 11.1; t0 += 0.2, n++) { const c = start(t0, 0), S = c.S; for (let i = 0; i < 2000 && S.step === "play" && !(S.sq.at === 2 && !S.sq.walk); i++) { if (!S.sq.walk) c.tapCan(S.sq.at + 1); c.tick(1 / 30); } if (S.seen) rushed++; }
    for (let h = 0; h < 3; h++) for (let t0 = 0, run = 0; t0 < 22.2; t0 += 0.1) { const c = start(t0, h); c.tapCan(h); for (let i = 0; i < 600 && c.S.step === "play" && c.S.sq.walk; i++) c.tick(1 / 30); run = c.S.seen ? 0 : run + 0.1; gap[h] = Math.max(gap[h], run); }
    return { rushed, n, gap };
  });
  g.check("the dock: running from can to can without looking is always seen, and every hop has a dark stretch of 2.5 s or more to go in", r.rushed === r.n && r.gap.every((s) => s >= 2.5), r);
  await ctx.close();
}

// ---------- one drawing per thing; no confetti, no blank frame ----------
{
  const src = (f) => readFileSync(join(root, f), "utf8"), page = (n) => src(`pieces/${n}.html`);
  const slip = page("ch4-slip"), house = page("ch4-house"), place = (s) => { const i = s.indexOf("function holdPlace("); return i < 0 ? "" : s.slice(i, s.indexOf("\n}\n", i)); };
  g.check("the ship's hold is drawn the same in both pages that show it", place(slip).length > 400 && place(slip) === place(house));
  const uses = { crate: ["searchlight", "ch4-stand"], can: ["searchlight", "theend"], stand: ["ch4-stand", "reunion", "theend"], ship: ["searchlight", "reunion"], gate: ["searchlight", "reunion"], tower: ["searchlight", "reunion"], gbox: ["ch4-slip", "ch4-house"], cake: ["ch4-house"] };
  const miss = Object.entries(uses).flatMap(([t, l]) => l.filter((n) => !new RegExp(`art\\(\\)\\.${t}\\(`).test(page(n))).map((n) => `${n}: ${t}`));
  g.check("the crate, can, stand, ship, gate, light tower, Guardian Box and cake come from the one shared drawing in every page that shows them", miss.length === 0, miss);
  const rooms = src("src/modules/ch4-rooms.js");
  g.check("the old dock and stand rooms (seen after a SKIP) use the same can, stand, ship, gate and tower", ["Can", "Stand", "Ship", "Gate", "Tower"].every((t) => rooms.includes(`drawCh4${t}(`)));
  const cheer = all["searchlight 390x844"].at(-1);
  g.check("the cheer at the gate is the dock's last line, as before", cheer.texts.some((t) => /beard!|JANITOR/.test(t)));
  const first = all["ch4-house 390x844"][0];
  g.check("the house's middle frame says HARRY from the start (no blank frame)", first.texts.includes("HARRY"), first.texts);
}

{
  // the cheer: confetti is in the air just after the gate opens, sinks, and none is left lying about as dots
  let n = [0];
  await walkPiece(g, "searchlight", { width: 390, height: 844 }, async (page, m) => {
    if (m.goal === "fur2") n = await page.evaluate(() => {
      const a = document.getElementById("ssq-piece").contentWindow.__sl, out = [];
      a.click("fur2");
      for (let i = 0; i < 400 && a.S.step !== "cheer"; i++) a.tick(0.05);
      for (let i = 0; i < 80; i++) { a.tick(0.05); out.push(a.U.confetti); }
      return out;
    });
  });
  g.check("the gate's confetti flies when the gate opens, and is all gone within 3 seconds while the line still waits", Math.max(...n) > 15 && n.slice(60).every((c) => c === 0), n);
}

await g.finish("ch4-look");
