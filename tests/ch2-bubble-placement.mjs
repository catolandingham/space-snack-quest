/**
 * Chapter 2's speech bubbles keep off faces and signs (Brian, 2026-12-12: "one of the things we need to do is just an
 * overall audit on speech bubbles ... when you actually look at what we did in chapter 1 and how things are set up
 * now ..."; the audit is ~/Claude/snack-quest-shots/bubble-audit-2026-12-12/AUDIT.md). The rule for each line, taken
 * from Chapter 1's (src/modules/bubble-place.js): the bubble sits close above its speaker with the tail to the speaker,
 * stays fully on screen, and never covers the speaker, another character's face, a readable sign, a goal outline or
 * chip, or the thing the line is about.
 *
 * Part A sweeps every speech line of the main Chapter 2 scenes (the gas stop, the diner, the kitchen; each speaker with
 * each of his lines, Squatch and Mops at several places). The boxes of the faces and signs below are measured from the
 * drawing code in src/game/25-capture.js (JA the gas stop, ZA the diner, WA the kitchen, KA Rusty, eq Gloop, FA Blorp,
 * f2 a pump bot), not read from the fix, so the test also fails on main.
 * Part B sweeps the four Chapter 2 pieces (Dish Rush, Dodge Rusty, the soup note, the pump bell): every bubble each one
 * draws, against the boxes of that piece's faces, signs and goal outline (see tests/ch2-bubble-pieces.mjs's table in
 * Part B below).
 *   SSQ_PORT_OFFSET=30 SSQ_SHOTS=$(mktemp -d) node tests/ch2-bubble-placement.mjs
 * With SSQ_PICS=<folder> (and SSQ_SIDE=before or after) it also saves a picture of each named finding.
 */
import { readFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { startGame, root, sleep } from "./game-page.mjs";

const { tailPlan } = await import(pathToFileURL(join(root, "src", "modules", "bubble-tail.js")).href);
const g = await startGame({ port: 9140, name: "ch2-bubble-placement" });
const PICS = process.env.SSQ_PICS || "";
const SIDE = process.env.SSQ_SIDE || "now";
PICS && mkdirSync(PICS, { recursive: true });
const MAX_TAIL = 70; // a bubble closer than this to its speaker is never "floating"; farther is allowed only where no clean place is nearer (Chapter 1's gap is 16)

const hit = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
const box = (x0, y0, x1, y1) => ({ x: x0, y: y0, w: x1 - x0, h: y1 - y0 });
const inside = (p, b) => p.x > b.x && p.x < b.x + b.w && p.y > b.y && p.y < b.y + b.h;
const gapBetween = (a, b) => Math.hypot(Math.max(b.x - (a.x + a.w), 0, a.x - (b.x + b.w)), Math.max(b.y - (a.y + a.h), 0, a.y - (b.y + b.h)));
const distTo = (p, b) => Math.hypot(Math.max(b.x - p.x, 0, p.x - (b.x + b.w)), Math.max(b.y - p.y, 0, p.y - (b.y + b.h)));
// the tail wedge as points: along its sides and from its base to the tip
function tailPoints(bub, target) {
  const pl = tailPlan(bub, target),
    a = { x: pl.base.x - pl.along.x * 10, y: pl.base.y - pl.along.y * 10 },
    b = { x: pl.base.x + pl.along.x * 10, y: pl.base.y + pl.along.y * 10 },
    pts = [];
  for (let i = 1; i <= 12; i++) {
    const t = i / 12;
    for (const s of [pl.base, a, b]) pts.push({ x: s.x + (pl.tip.x - s.x) * t, y: s.y + (pl.tip.y - s.y) * t });
  }
  return { tip: pl.tip, pts };
}

/** One bubble: what is wrong with where it sits (empty when it is fine). `r` is what the page reported. */
function judge(r, allSigns, screen) {
  const signs = allSigns.filter((s) => !s[2] || r.on[s[2]]).map((s) => [s[0], s[1]]),
    bad = [],
    b = r.bubble,
    // the name tag sits on the bubble's top left corner, 30 high, up to about 130 wide
    whole = r.ear || r.noTag ? b : box(b.x, b.y - 24, Math.max(b.x + b.w, b.x + 16 + 110), b.y + b.h);
  if (b.x < 0 || b.y < 0 || b.x + b.w > screen.w || b.y + b.h > screen.h) bad.push("off the screen");
  for (const [who, f] of Object.entries(r.faces)) {
    if (who === r.who && !r.ear) hit(whole, f) && bad.push("covers its own speaker");
    else hit(whole, f) && bad.push("covers the face of " + who);
  }
  for (const [name, s] of signs) hit(whole, s) && bad.push("covers " + name);
  r.cap && bad.push("the goal label is drawn while the bubble shows");
  r.goal && hit(whole, r.goal) && bad.push("covers the goal outline");
  if (!r.target) return [...bad, "no tail target"];
  const tp = tailPoints(b, r.target);
  // (a face that already overlaps the speaker, a bot slid in front of the crate he hides in, cannot be kept clear of by a
  // tail that must reach him)
  const sp = r.faces[r.who] || null;
  for (const [who, f] of Object.entries(r.faces)) who !== r.who && !(sp && hit(f, sp)) && tp.pts.some((p) => inside(p, f)) && bad.push("its tail crosses the face of " + who);
  for (const [name, s] of signs) tp.pts.some((p) => inside(p, s)) && bad.push("its tail crosses " + name);
  r.goal && tp.pts.some((p) => inside(p, r.goal)) && bad.push("its tail crosses the goal outline");
  const tipGap = distTo(tp.tip, speakerBox(r));
  tipGap > (r.ear ? 40 : 12) && bad.push("the tail tip is " + Math.round(tipGap) + " px from the speaker");
  return bad;
}
/** The speaker's box (his head and body, or the door a heard line comes from). */
const speakerBox = (r) => (r.faces[r.who] && !r.ear ? r.faces[r.who] : box(r.target.x0, r.target.y0, r.target.x1, r.target.y1));
/** How far the bubble's edge is from its speaker: the length of the tail, near enough. */
const gapOf = (r, b = r.bubble) => gapBetween(b, speakerBox(r));

// ---------------------------------------------------------------------------------------------------------------------
// Part A: the main scenes
// ---------------------------------------------------------------------------------------------------------------------
// Readable signs and the things the lines are about, measured from the drawing code (picture pixels, 960 x 640).
const SIGNS = {
  gas: [
    ["the GLOOP'S GAS & GRUB sign", box(46, 66, 354, 116)],
    ["the OPEN door sign", box(276, 306, 324, 330)],
    ["the KITCHEN door sign", box(56, 282, 114, 298)],
    ["the FUEL machine sign", box(680, 280, 720, 296)],
    ["the pump with GAS and COINS ONLY", box(510, 300, 570, 420)],
  ],
  diner: [
    ["the GLOOP'S sign", box(545, 26, 695, 58)],
    ["the KITCHEN door sign", box(845, 222, 915, 238)],
    ["the EXIT door sign", box(28, 292, 68, 308)],
    ["the TIPS jar", box(340, 250, 380, 306)],
    ["the MARS card", box(718, 166, 782, 214)],
    ["the TV news", box(800, 70, 930, 160), "tv"],
    ["the Employee of the Month frame", box(90, 90, 170, 180), "flipFrame"],
  ],
  kitchen: [
    ["the ORDERS sign", box(610, 62, 690, 82)],
    ["the DINER sign", box(40, 200, 92, 220)],
  ],
};

// every line of Chapter 2's main scenes, by speaker (a line the code builds from numbers is added by hand)
// (2026-12-23) After Chapter 2's lines 25-capture.js holds only the bedtime pictures and Chapter 3's tally card (Chapter 3 itself is
// src/modules/ch3-game.js); nothing there is said in these rooms, so only the part before that marker is read. The marker must be there.
const wholeSrc = readFileSync(join(root, "src", "game", "25-capture.js"), "utf8");
const ch3At = wholeSrc.indexOf("Chapter 3 itself is src/modules/ch3-game.js.");
g.check("the Chapter 3 marker is in 25-capture.js, after Chapter 2's lines", ch3At > wholeSrc.indexOf("Rusty! Customers want gas!") && ch3At > 0);
const src = wholeSrc.slice(0, ch3At);
const LINES = {};
for (const m of src.matchAll(/\b(?:v|kV)\("(sq|mops|gloop|rust|cook|blorp|bot2?)", "((?:[^"\\]|\\.)*)"\s*[,)]/g)) (LINES[m[1]] ||= new Set()).add(m[2]);
LINES.gloop.add("The jar has 30 coins. Soup is 30. The tank is 30.");
LINES.mops.add("Cooking ticket 3. Hungry yet, kiddo?");
LINES.sq.add("I run on pretzels, not pennies.");
// (everyone in every room: a speaker who is in another room is heard through its door, the line with the ear icon)
const EVERYONE = ["sq", "mops", "gloop", "rust", "blorp", "cook", "bot", "bot2"];
const SPEAKERS = { gas: EVERYONE, diner: EVERYONE, kitchen: EVERYONE };
const SPOTS = {
  gas: { sq: [[690, 480], [190, 555], [330, 590], [690, 590]], mops: [[460, 480], [300, 470], [600, 560], [130, 560]] },
  diner: { sq: [[690, 480], [480, 470], [330, 470]], mops: [[480, 470], [360, 470], [700, 470], [130, 560], [48, 470]] },
  kitchen: { sq: [[480, 430], [170, 545], [660, 450], [300, 520]], mops: [[880, 500], [480, 470], [170, 545]] },
};
const SCENES = [
  ["g1", "gas"],
  ["back", "gas"],
  ["g2", "diner"],
  ["g4", "diner"],
  ["g2", "diner", { tv: true, flipFrame: true }], // with the news on and the frame flipped, their words are signs too
  ["wash1", "kitchen"],
  ["g3", "kitchen"],
];
// the findings of the audit, as pictures: [id, phase, who, text, spot]
const PIC_KEYS = [
  ["diner-mops-covers-gloop", "g2", "mops", "Balanced on my head. Don't bump me.", 0],
  ["diner-gloop-ooh-my-show", "g2", "gloop", "Ooh, my show!"],
  ["diner-gloop-broadcast", "g2", "gloop", "That broadcast. Pump bots! Check the back!"],
  ["lot-squatch-on-coins-sign", "g1", "sq", "We don't have coins...", 0],
  ["lot-gloop-covers-own-sign", "g1", "gloop", "Rusty! Customers want gas!"],
  ["lot-rusty-on-cap", "g1", "rust", "Nobody touches my pump! Not without coins."],
  ["lot-mops-full-tank", "g1", "mops", "Full tank.", 0],
  ["lot-mops-bots-on-ramp", "g1", "mops", "Bots on the ramp. Squatch, sing from the crate!", 0],
  ["kitchen-cook-wookie", "wash1", "cook", "A WOOKIE!"],
  // lines the wrap moves above (or beside) the speaker, and lines that stay below (the 2026-12-13 wrap)
  ["moved-diner-mops-twenty-years", "g2", "mops", "Twenty years of floors. Pots are easy.", 0],
  ["moved-diner-mops-hes-hungry", "g4", "mops", "Soup instead of gas. He's hungry.", 0],
  ["moved-lot-squatch-glued-pot", "g1", "sq", "This pot is GLUED with grease!", 0],
  ["moved-lot-bot-fill-er-up", "g1", "bot2", "Fill 'er up! HOLD STILL!"],
  ["three-lines-diner-mops-balanced-left-wall", "g2", "mops", "Balanced on my head. Don't bump me.", 4],
  ["three-lines-diner-mops-put-us-off-right", "g2", "mops", "They put us off here. This is the gas stop.", 2],
  ["still-below-diner-squatch-secret", "g2", "sq", "Secret ingredient: sasquatch hair?! ...Gross. But I'll keep it secret.", 0],
  ["still-below-diner-mops-hungry-cook", "g2", "mops", "Hungry. I'll cook the tickets, then ask Gloop what the jar covers.", 2],
  ["still-below-diner-mops-employee-left-wall", "g2", "mops", "Employee of the Month: the mop. Every month.", 4],
  ["still-below-diner-mops-bots-ramp", "g4", "mops", "Bots on the ramp. Squatch, sing from the crate!", 2],
  ["still-below-diner-mops-pretzel-packing", "g4", "mops", "That's pretzel packing! Back in the barrel, uh, pretzels.", 2],
];

/** Runs in the page: puts one line up, draws it, and reports where everything is. */
function lineInPage([who, text, spot, room]) {
  const ss = window.__ss,
    n = ss.op,
    c2 = ss.ch2;
  (c2.bots || []).forEach((b) => b.hx != null && (b.x = b.hx)); // (the bots have settled)
  if ((who === "bot" || who === "bot2") && !(c2.bots && c2.bots.length)) c2.bots = [{ x: 330, y: 520, f: 1, look: 1 }, { x: 640, y: 540, f: -1, look: 1 }];
  // the bots are on the lot in the "g6" part and in the kitchen otherwise; the cook is in the kitchen
  if (who === "bot" || who === "bot2") c2.phase = room === "gas" ? "g6" : "wash1";
  if (who === "cook" && !c2.cook) (c2.cook = "scream"), (c2.cookX = 640), (c2.cookY = 530);
  if (spot) {
    const o = who === "mops" ? n.mo : n.sq;
    o.x = spot[0];
    o.y = spot[1];
  }
  n.q = [];
  n.cur = null;
  n.q.push({ k: "bub", b: { who, text, style: "say", ear: false } });
  for (let i = 0; i < 4; i++) {
    ss.tick(0.02);
    ss.drawFrame();
  }
  // (the pump bots shuffle a little in each frame they are drawn, after the bubble is placed: draw once more, so the
  // faces read below are the ones the bubble was placed against, to within a pixel or two)
  n.lastCap = null;
  ss.drawFrame();
  const lb = ss.lastBubble;
  if (!lb || lb.text !== text) return { missing: true };
  // the faces on screen (the same numbers the drawing code uses)
  const faces = {},
    gl = (x, y, s) => ({ x: x - 36 * s, y: y - 106 * s, w: 72 * s, h: 110 * s }),
    watch = n.room === "kitchen" && (c2.phase === "wash1" || c2.phase === "wash5") && (c2.warn > 0 || c2.peek > 0 || c2.eye > 0);
  if (n.room === "gas") faces.gloop = gl(200, 250, 0.7);
  else if (n.room === "diner") faces.gloop = gl(480, 290, 1.25);
  else if (n.room === "kitchen") faces.gloop = watch ? gl(650, 200, 1.45) : gl(744, 176, 1);
  if (n.room === "gas") faces.rust = { x: c2.rust.x - 30, y: 334, w: 60, h: 138 };
  if (n.room === "diner") faces.blorp = { x: 212, y: 324, w: 56, h: 150 };
  if (n.room === "kitchen" && c2.cook && c2.cook !== "gone") {
    const cx = c2.cookX || 640,
      cy = c2.cookY || 530;
    faces.cook = c2.cook === "down" ? { x: cx - 46, y: cy - 40, w: 92, h: 54 } : { x: cx - 16, y: cy - 112, w: 32, h: 86 };
  }
  (c2.bots || []).forEach((b, i) => {
    faces["bot" + (i ? 2 : "")] = { x: b.x - 26, y: b.y - 92, w: 52, h: 84 };
  });
  // Squatch and Mops: the engine's own head boxes (the speaker's is the bubble's head, the other's is in `others`)
  const oth = {};
  for (const o of lb.others || []) oth[o.who] = { x: o.x, y: o.y, w: o.w, h: o.h };
  // (the whole figure, head to feet: the bubble may cover neither the speaker nor the other one)
  const figure = (hd, feet) => ({ x: hd.x, y: hd.y, w: hd.w, h: Math.max(hd.h, feet - hd.y) });
  if (lb.head && (who === "sq" || who === "mops")) faces[who] = figure(lb.head, who === "sq" ? n.sq.y : n.mo.y);
  for (const k of ["sq", "mops"]) k !== who && oth[k] && (faces[k] = figure(oth[k], k === "sq" ? n.sq.y : n.mo.y));
  const ring = n.lastRing && Math.abs((n.T || 0) - (n.lastRing.T || 0)) < 0.25 && n.lastRing.box ? n.lastRing.box : null;
  const t = lb.target;
  // a speaker of the scene who is drawn at a point only (no head box of the engine's): his face box above is the truth
  return {
    who, text, ear: !!lb.ear, room, spot, on: { tv: !!c2.tv, flipFrame: !!c2.flipFrame },
    bubble: { x: lb.x, y: lb.y, w: lb.w, h: lb.h }, lines: lb.lines,
    target: t && { x0: t.x0, y0: t.y0, x1: t.x1, y1: t.y1 },
    faces,
    cap: n.lastCap ? { x: n.lastCap.box.x0, y: n.lastCap.box.y0, w: n.lastCap.box.x1 - n.lastCap.box.x0, h: n.lastCap.box.y1 - n.lastCap.box.y0 } : null,
    goal: ring && { x: ring.x0, y: ring.y0, w: ring.x1 - ring.x0, h: ring.y1 - ring.y0 },
  };
}

const failing = [];
let swept = 0;
const unavoidable = [],
  below = [],
  tooTall = [],
  threeLine = [];
const BELOW_MAX = Number(process.env.SSQ_BELOW_MAX || 49); // the placements below their speaker after the wrap (221 on main before it); lines that cannot fit above in three lines stay below, and the count may never rise
/**
 * Every place on the screen (a coarse search) where the line would pass judge(): how many, and the shortest tail among
 * them. A line the game places badly while such a place exists is a failure; one with none is listed, not counted.
 */
function cleanPlaces(r, signs) {
  const w = r.bubble.w,
    h = r.bubble.h;
  let n = 0,
    minGap = Infinity,
    at = null;
  for (let y = 20; y <= 630 - h; y += 10)
    for (let x = 10; x <= 950 - w; x += 10) {
      const b = { x, y, w, h };
      if (judge({ ...r, bubble: b }, signs, { w: 960, h: 640 }).length) continue;
      n++;
      const gp = r.ear ? 0 : gapOf(r, b);
      gp < minGap && ((minGap = gp), (at = { x, y }));
    }
  return { n, minGap, at };
}
for (const [phase, room, setup] of SCENES) {
  const { ctx, page, errors } = await g.open(`?ch=2&phase=${phase}`, { width: 390, height: 844 });
  for (let i = 0; i < 30; i++) await page.evaluate(() => window.__ss.tick(0.05));
  setup && (await page.evaluate((o) => Object.assign(window.__ss.ch2, o), setup));
  const info = await page.evaluate(() => ({ room: window.__ss.op.room, scene: window.__ss.op.scene }));
  if (info.room !== room) {
    g.check(`${phase}: the checkpoint is in the ${room}`, false, info);
    await ctx.close();
    continue;
  }
  for (const who of SPEAKERS[room]) {
    const spots = who === "sq" || who === "mops" ? SPOTS[room][who] : [null];
    for (const text of [...(LINES[who] || [])])
      for (const [si, spot] of spots.entries()) {
        const r = await page.evaluate(lineInPage, [who, text, spot, room]);
        if (r.missing) continue;
        swept++;
        // the speaker's face for a character the engine gives no box to is in `faces` (measured above)
        const signs = [...SIGNS[room], ...(r.cap ? [["the action label", r.cap]] : [])],
          bad = judge(r, signs, { w: 960, h: 640 }),
          gap = r.ear ? 0 : gapOf(r),
          item = { room, phase: phase + (setup ? "+words" : ""), who, text, spot };
        { const sb = speakerBox(r); !r.ear && r.bubble.y > sb.y + sb.h - 1 && below.push(`${room}/${phase} ${who} ${JSON.stringify(text)}${spot ? " at " + spot : ""}`); }
        r.lines === 3 && threeLine.push(`${room}/${phase} ${who} ${JSON.stringify(text)}${spot ? " at " + spot : ""}`);
        r.lines > 3 && tooTall.push(`${room}/${phase} ${who} ${JSON.stringify(text)}: ${r.lines} lines`);
        if (bad.length || gap > MAX_TAIL) {
          const c = cleanPlaces(r, signs);
          // a clean place within reach (a tail up to 120): the game must have found one about as near as it can be
          if (!c.n || c.minGap > 120) unavoidable.push({ ...item, bad: bad.length ? bad : ["the bubble floats " + Math.round(gap) + " px from the speaker, and no clean place is nearer than " + Math.round(c.minGap)] });
          else if (bad.length) failing.push({ ...item, dump: process.env.SSQ_VERBOSE && JSON.stringify({ f: r.faces, b: r.bubble }), bad: [...bad, `(a clean place: ${c.at.x},${c.at.y}; it was put at ${Math.round(r.bubble.x)},${Math.round(r.bubble.y)})`] });
          else if (gap > 120) failing.push({ ...item, bad: [`the bubble floats ${Math.round(gap)} px from the speaker, and a clean place is ${Math.round(c.minGap)} px away (${c.at.x},${c.at.y}; it was put at ${Math.round(r.bubble.x)},${Math.round(r.bubble.y)}, ${Math.round(r.bubble.w)} wide)`] });
        }
        if (PICS && PIC_KEYS.some((k) => k[1] === phase && k[2] === who && k[3] === text && (k[4] ?? 0) === si)) {
          const k = PIC_KEYS.find((q) => q[1] === phase && q[2] === who && q[3] === text && (q[4] ?? 0) === si);
          // (a closer picture: the canvas at twice the pixels; the line is drawn again after the resize)
          await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });
          await page.evaluate(() => {
            for (let i = 0; i < 3; i++) (window.__ss.tick(0.02), window.__ss.drawFrame());
          });
          const bb = await page.evaluate(() => {
            const r = document.querySelector("canvas").getBoundingClientRect();
            return { x: r.x, y: r.y, width: r.width, height: r.height };
          });
          await page.screenshot({ path: join(PICS, `${k[0]}-${SIDE}.png`), clip: bb });
          await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 });
        }
      }
  }
  g.check(`${phase}: no page errors`, errors.length === 0, errors);
  await ctx.close();
}
console.log(`  (${below.length} of ${swept} placements put the bubble below its speaker; ${[...new Set(below.map((b) => b.replace(/ at .*/, "")))].length} different lines)`);
process.env.SSQ_VERBOSE && [...new Set(below.map((b) => b.replace(/ at .*/, "")))].forEach((b) => console.log("  BELOW " + b));
console.log(`  (${threeLine.length} placements are three lines)`);
process.env.SSQ_VERBOSE && threeLine.forEach((b) => console.log("  THREE " + b));
g.check(`no more than ${BELOW_MAX} of the ${swept} placements put the bubble below its speaker (${below.length} do)`, below.length <= BELOW_MAX, below.slice(0, 3));
g.check(`no Chapter 2 scene bubble has more than three lines (${tooTall.length} do)`, tooTall.length === 0, tooTall.slice(0, 3));
console.log(`  (${unavoidable.length} placements have no clean place anywhere on the screen, so they are not counted)`);
process.env.SSQ_VERBOSE && unavoidable.forEach((f) => console.log(`  NO-PLACE ${f.room}/${f.phase} ${f.who} ${JSON.stringify(f.text)}${f.spot ? " at " + f.spot : ""}: ${[...new Set(f.bad)].join("; ")}`));
for (const f of failing) f.dump && console.log(f.dump);
for (const f of failing) console.log(`  FAIL-LINE ${f.room}/${f.phase} ${f.who} ${JSON.stringify(f.text)}${f.spot ? " at " + f.spot : ""}: ${[...new Set(f.bad)].join("; ")}`);
g.check(`every Chapter 2 scene line keeps off faces and signs, on screen, tail to the speaker (${swept} placements swept, ${failing.length} failing)`, swept > 200 && failing.length === 0, failing.slice(0, 3));


// ---------------------------------------------------------------------------------------------------------------------
// Part B: the four pieces Chapter 2 opens (dishrush, dodgerusty, pumpbell, soupnote). Each has its own copy of ssBubble, so the
// page wraps it, forces each speech line the piece can show, and reads where the bubble went. The boxes it must keep off are
// worked out here from the piece's own state and the sizes in its art (a head, a body, the yellow goal outline, a sign).
// ---------------------------------------------------------------------------------------------------------------------
const PW = 390,
  PH = 844;
const PIECE_MAX_TAIL = 70;
function judgePiece(c) {
  const bad = [],
    b = c.rect,
    tag = c.named ? 24 : 0,
    whole = { x: b.x, y: b.y - tag, w: b.w, h: b.h + tag };
  (b.x < 0 || b.y - tag < 0 || b.x + b.w > PW || b.y + b.h > PH) && bad.push("is not fully on screen");
  const hd = c.headTruth;
  const inset = (r, d) => ({ x: r.x0 + d, y: r.y0 + d, w: r.x1 - r.x0 - 2 * d, h: r.y1 - r.y0 - 2 * d });
  if (hd) {
    hit(b, inset(hd, 2)) && bad.push("covers its own speaker"); // (its name tag may touch his head, as in Chapter 1)
    const cx = (hd.x0 + hd.x1) / 2,
      cy = (hd.y0 + hd.y1) / 2,
      far = Math.hypot(((c.head.x0 + c.head.x1) / 2) - cx, ((c.head.y0 + c.head.y1) / 2) - cy);
    far > 24 && bad.push("its tail aims " + Math.round(far) + " px from the speaker's head");
    const gp = gapBetween(b, { x: hd.x0, y: hd.y0, w: hd.x1 - hd.x0, h: hd.y1 - hd.y0 });
    gp > PIECE_MAX_TAIL && bad.push("floats " + Math.round(gp) + " px from its speaker");
    // the tail: from the bubble's edge nearest the head to the head's middle
    const ex = Math.max(b.x, Math.min(cx, b.x + b.w)),
      ey = Math.max(b.y, Math.min(cy, b.y + b.h));
    for (const t of c.truth) {
      if (cx > t.x0 && cx < t.x1 && cy > t.y0 && cy < t.y1) continue; // (the speaker himself)
      hit(whole, inset(t, 1)) && bad.push("covers " + t.n);
      let crossed = false;
      for (let i = 1; i <= 20; i++) {
        const px = ex + (cx - ex) * (i / 20),
          py = ey + (cy - ey) * (i / 20);
        px > t.x0 && px < t.x1 && py > t.y0 && py < t.y1 && (crossed = true);
      }
      crossed && bad.push("its tail crosses " + t.n);
    }
  } else
    for (const t of c.truth) hit(whole, inset(t, 1)) && bad.push("covers " + t.n);
  return [...new Set(bad)];
}
// runs in the page: wraps ssBubble, returns a function that reads the last call
const WRAP = () => {
  window.__calls = [];
  const orig = window.ssBubble;
  window.ssBubble = function (ctx, o) {
    const r = orig(ctx, o);
    window.__calls.push({ text: o.text, who: o.who || null, named: !!(o.name || o.who), head: o.head && { x0: o.head.x0, y0: o.head.y0, x1: o.head.x1, y1: o.head.y1 }, rect: r && { x: r.x, y: r.y, w: r.w, h: r.h } });
    return r;
  };
};
const pieceFails = [],
  pieceBelow = [];
let pieceSwept = 0;
let currentPiece = "";
const shotTaken = new Set();
async function runPiece(name, query, drive) {
  currentPiece = name;
  const { ctx, page, errors } = await g.open("?ch=1", { width: PW, height: PH });
  const origin = new URL(page.url()).origin;
  await page.goto(`${origin}/pieces/${name}.html${query || ""}`, { waitUntil: "load" });
  await sleep(700);
  await page.evaluate(WRAP);
  const cases = await drive(page);
  for (const c of cases) {
    pieceSwept++;
    c.head && c.rect.y >= c.head.y1 - 1 && pieceBelow.push(`${name}/${c.where} ${JSON.stringify(c.text)}`);
    const bad = judgePiece(c);
    bad.length && pieceFails.push({ piece: name, text: c.text, who: c.who, where: c.where, bad, dump: { rect: c.rect, head: c.head, headTruth: c.headTruth } });
  }
  g.check(`${name}: no page errors`, errors.length === 0, errors);
  await ctx.close();
}
const grab = async (page) => {
  const c = await page.evaluate(() => { const c = window.__calls; window.__calls = []; return c.length ? c[c.length - 1] : null; });
  const k = PICS && c && PIECE_PICS.find((q) => q[0] === currentPiece && q[1] === c.text);
  if (k && !shotTaken.has(k[3])) (shotTaken.add(k[3]), await page.screenshot({ path: join(PICS, `${k[3]}-${SIDE}.png`) }));
  return c;
};
const force = async (page, set, arg, where, extra) => {
  await page.evaluate(set, arg);
  await sleep(160);
  const c = await grab(page);
  if (!c) return null;
  const more = extra ? await page.evaluate(extra, c) : {};
  return { ...c, where, ...more };
};

// the findings of the audit that are pieces, as pictures: [piece, text, where, file name]
const PIECE_PICS = [
  ["dishrush", "I'll cook. You keep washing.", "mops", "dishrush-mops-tail-at-nobody"],
  ["dodgerusty", "Past Rusty. Stay hidden, kiddo.", "intro0", "dodgerusty-mops-tail-at-nobody"],
  ["pumpbell", "Ding? A customer!", "lured", "pumpbell-bubble-on-goal-outline"],
];

// ---- dishrush: Mops cooks facing right at the oven; Squatch washes at the tub; Gloop looks out of the window
await runPiece("dishrush", "", async (page) => {
  const out = [];
  const lines = await page.evaluate(() => [["mops", WORDS.intro], ["gloop", WORDS.gloopWarn[0]], ["gloop", WORDS.gloopSeen], ["gloop", WORDS.gloopWin], ["gloop", WORDS.gloopTime]]);
  for (const [who, text] of lines) {
    const c = await force(
      page,
      ([who, text]) => { window.__dishrush.ui.bubble = { who, text, t0: performance.now() / 1000, dur: 99, prio: 9 }; },
      [who, text],
      who,
      (c0) => {
        const who = c0.who, d = window.__dishrush, L = d.layout(), S = (x, y) => [L.ox + x * L.s, L.oy + y * L.s], bx = (n, a, b, c2, e) => { const p = S(a, b), q = S(c2, e); return { n, x0: p[0], y0: p[1], x1: q[0], y1: q[1] }; };
        const k = (DR_SCENE.mopsSize / 53) * 1.15, fl = DR_SCENE.floor, mx = DR_SCENE.ovenX;
        // (he is drawn facing right: the head is on the right of his middle)
        const face = bx("Mops's face", mx + 17 * k - 10 * k, fl - 29 * k - 10 * k, mx + 17 * k + 10 * k, fl - 29 * k + 8 * k);
        return { truth: [bx("Mops", mx - 24 * k, fl - 54 * k, mx + 24 * k, fl), bx("Squatch", DR_SCENE.sqX - 26, fl - DR_SCENE.sqSize, DR_SCENE.sqX + 26, fl), ...(who === "mops" ? [bx("the order board's words", 12, 18, 140, 78)] : [])], mopsFace: face };
      },
    );
    c && out.push({ ...c, text, headTruth: who === "mops" ? c.mopsFace : null });
  }
  return out;
});

// ---- dodgerusty: three lots; Mops stands beside Squatch and talks, facing left; Rusty shouts when he spots him
await runPiece("dodgerusty", "", async (page) => {
  const out = [];
  for (const stretch of [0, 1, 2]) {
    for (const [where, set] of [
      ["intro0", (st) => { const S = document.getElementById("game").__dr._S; S.stretch = st; S.state = "intro"; S.introStep = 0; }],
      ["intro1", (st) => { const S = document.getElementById("game").__dr._S; S.stretch = st; S.state = "intro"; S.introStep = 1; }],
      ["won0", (st) => { const S = document.getElementById("game").__dr._S; S.stretch = st; S.state = "won"; S.endStep = 0; }],
      ["won2", (st) => { const S = document.getElementById("game").__dr._S; S.stretch = st; S.state = "won"; S.endStep = 2; }],
      ["shout", (st) => { const S = document.getElementById("game").__dr._S; S.stretch = st; S.state = "play"; S.sec = { x: 0, y: 0 }; S.shoutT = 2; }],
    ]) {
      if (where.startsWith("won") && !(await page.evaluate((st) => !!LOT[st].mops, stretch))) continue; // (only the last lot has Mops waiting at the crates)
      await page.evaluate(set, stretch);
      await sleep(200);
      const call = await grab(page);
      if (!call) continue;
      const truth = await page.evaluate((where, stretch) => {
        const d = document.getElementById("game").__dr, S = d._S, ts = d._toScreen, bx = (n, a, b, c2, e) => { const p = ts(a, b), q = ts(c2, e); return { n, x0: p.x, y0: p.y, x1: q.x, y1: q.y }; };
        const D = LOT[stretch], sz = TUNING.squatchSize, k = (sz / 53) * 1.15, list = [];
        S.sq && list.push(bx("Squatch", S.sq.x - 20, S.sq.y - sz - 6, S.sq.x + 20, S.sq.y + 4));
        S.rusty && where !== "shout" && list.push(bx("Rusty", S.rusty.x - 22, S.rusty.y - TUNING.rustySize - 6, S.rusty.x + 22, S.rusty.y + 4));
        D.exit && list.push(bx("the goal box", D.exit.x, D.exit.y, D.exit.x + D.exit.w, D.exit.y + D.exit.h));
        S.crateRect && list.push(bx("the crates", S.crateRect.x, S.crateRect.y, S.crateRect.x + S.crateRect.w, S.crateRect.y + S.crateRect.h));
        // Mops draws facing left: his head is 17k left of his middle, 29k above his hooves
        let mx, my;
        if (where.startsWith("intro")) (mx = D.start[0] + (D.start[0] > 250 ? -MOPS_ASIDE : MOPS_ASIDE)), (my = D.start[1] - 2);
        else if (where.startsWith("won")) (mx = D.mops[0]), (my = D.mops[1]);
        let head = null;
        if (mx != null) { const a = ts(mx - 17 * k - 10 * k, my - 29 * k - 10 * k), b2 = ts(mx - 17 * k + 10 * k, my - 29 * k + 8 * k); head = { x0: a.x, y0: a.y, x1: b2.x, y1: b2.y }; }
        else if (S.rusty) { const a = ts(S.rusty.x - 12, S.rusty.y - TUNING.rustySize), b2 = ts(S.rusty.x + 12, S.rusty.y - TUNING.rustySize * 0.55); head = { x0: a.x, y0: a.y, x1: b2.x, y1: b2.y }; }
        return { truth: list, headTruth: head };
      }, where, stretch);
      out.push({ ...call, where: where + stretch, ...truth });
    }
  }
  return out;
});

// ---- pumpbell: Mops at the pump, two bots, Squatch hiding; the yellow outline marks the next hiding place
await runPiece("pumpbell", "", async (page) => {
  const out = [];
  await page.evaluate(() => { const pb = window.__pb; pb.manual(true); pb.core.start(); pb.step(0.05, 2); const S = pb.S; S.phase = "play"; S.sq.state = "hid"; S.cover = 0; pb.step(0.05, 2); });
  const lines = await page.evaluate(() => [["mops", WORDS.intro], ["bot0", WORDS.lured[0]], ["bot1", WORDS.lured[1]], ["bot0", WORDS.wrong[0]], ["bot1", WORDS.spotted], ["mops", WORDS.mopsWin], ["sq", WORDS.squatchWin]]);
  for (const [who, text] of lines) {
    await page.evaluate(([who, text]) => { const pb = window.__pb; pb.U.bubble = { who: who === "bot0" ? "bot0" : who, text, until: 1e12 }; pb.step(0.01, 1); window.__calls = []; pb.step(0.01, 1); }, [who, text]);
    const call = await grab(page);
    if (!call) continue;
    const truth = await page.evaluate((who) => {
      const pb = window.__pb, L = pb.L, S = pb.S, sx = (x) => L.ox + x * L.s, sy = (y) => L.oy + y * L.s, body = (n, o, hw, up) => ({ n, x0: sx(o.x - hw), y0: sy(o.y - up), x1: sx(o.x + hw), y1: sy(o.y) }), list = [];
      pb.U.yellow.forEach((y) => list.push({ n: "the yellow goal outline", x0: y.x, y0: y.y, x1: y.x + y.w, y1: y.y + y.h }));
      list.push(body("the pump", PB_PUMP, 25, 138), { n: "Gloop's sign", x0: sx(56), y0: sy(484), x1: sx(184), y1: sy(528) });
      S.bots.forEach((b, i) => list.push(body("a pump bot", b, 20, 70)));
      S.sq && list.push(body("Squatch", S.sq, 22, 74));
      let head = null;
      if (who === "mops") { const m = { x: PB_PUMP.x - 68, y: PB_PUMP.y + 4 }; head = { x0: sx(m.x + 5), y0: sy(m.y - 78), x1: sx(m.x + 40), y1: sy(m.y - 45) }; }
      else if (who === "sq") head = { x0: sx(S.sq.x - 20), y0: sy(S.sq.y - 70), x1: sx(S.sq.x + 20), y1: sy(S.sq.y - 37) };
      else { const b = S.bots[who === "bot1" ? 1 : 0]; head = { x0: sx(b.x - 18), y0: sy(b.y - 60), x1: sx(b.x + 18), y1: sy(b.y - 36) }; }
      return { truth: list, headTruth: head, yellow: pb.U.yellow.length };
    }, who);
    out.push({ ...call, where: text.startsWith("Ding") ? "lured" : who, ...truth, text });
  }
  g.check("pumpbell: the yellow goal outline was up while its lines were drawn", out.some((c) => c.yellow > 0), out.map((c) => c.yellow));
  return out;
});

// ---- soupnote: Mops talks beside the counter while the player builds the note
await runPiece("soupnote", "", async (page) => {
  await sleep(500);
  const call = await grab(page);
  if (!call) return [];
  return [{ ...call, where: "mops", truth: [], headTruth: { x0: call.head.x0, y0: call.head.y0, x1: call.head.x1, y1: call.head.y1 } }];
});

console.log(`  (${pieceBelow.length} of ${pieceSwept} piece lines put the bubble below its speaker; the pieces have their own copy of the bubble code and are not changed here)`);
process.env.SSQ_VERBOSE && pieceBelow.forEach((b) => console.log("  PIECE-BELOW " + b));
for (const f of pieceFails) console.log(`  FAIL-PIECE ${f.piece}/${f.where} ${JSON.stringify(f.text)}: ${f.bad.join("; ")}${process.env.SSQ_VERBOSE ? " " + JSON.stringify(f.dump) : ""}`);
g.check(`every speech line a Chapter 2 piece draws keeps off faces and signs, on screen, tail to the speaker (${pieceSwept} lines, ${pieceFails.length} failing)`, pieceSwept >= 12 && pieceFails.length === 0, pieceFails.slice(0, 3));

await g.finish("ch2-bubble-placement");
