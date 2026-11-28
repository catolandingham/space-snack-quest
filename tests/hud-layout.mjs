/**
 * The HUD over the picture (Phase 3, Brian's HUD decisions of 2026-11-07).
 * (a) At 375 by 812 (a phone) and at desktop width, in states from every chapter: no two HUD boxes overlap,
 *     every HUD box sits on the picture, and every HUD text is at least 14 CSS px.
 * (b) On the phone the picture's top edge is within 16 px of the page top.
 * (c) Who: where both characters are playable there are two faces (the active one bright) and a tap on the
 *     other face switches; where no switch is possible no face shows at all (Brian 19a, 2026-11-23: "That
 *     doesn't do anything, the upper right"): not on the lot, not in the Chapter 1 morning.
 * (d) The ↺ button restarts the section when held; the old "Reset section" button is gone; the sound button
 *     is in the controls row under the picture.
 * (e) The stall hint: after 60 seconds with no progress the chip shows the method line; progress brings
 *     the goal line back. Every method line is a row in docs/PHASE-3-LINES-FOR-BRIAN.md.
 *   node tests/hud-layout.mjs
 */
import { startGame, sleep, readLines } from "./game-page.mjs";
import { setState } from "./chapter-states.mjs";
import { SNACK } from "../src/modules/snack-name.js";

const g = await startGame({ port: 8792, name: "hud-layout" });
const lines = readLines({ where: true });
const words = Object.values(lines).map((r) => r.words);

const STATES = [
  ["Chapter 1 S9, both faces", { kind: "ch1", call: "sceneS9", set: { op: { scene: "S9", room: "hall", sqPose: "stand", egg: null }, swap: false } }],
  ["Chapter 1 S12 hangar", { kind: "ch1", call: "sceneS12", set: { op: { scene: "S12", room: "hangar", sqPose: "stand" }, ch: { coolers: [false, false, false], tarp: true, crates: true }, trip: 0 } }],
  ["Chapter 2 g4 with soup (long chip)", { kind: "ch2", steps: [["set", { jar: 0, has: "soup" }], ["reset", "g4"]] }],
  ["Chapter 2 g6 on the lot (tank)", { kind: "ch2", steps: [["set", { jar: 30, has: "", fuel: true }], ["reset", "g6"]] }],
  ["Chapter 2 g3hide (the HIDE! countdown)", { kind: "ch2", steps: [["reset", "g3hide"]] }],
  ["Chapter 2 kitchen as Mops (both faces, glowing)", { kind: "ch2", steps: [["set", { cook: "gone" }], ["reset", "wash1"], ["set", { cook: "gone" }], ["swap", true]] }],
  ["Chapter 3 temple", { kind: "ch3", room: "temple", phase: "p3", mops: false, extra: {} }],
  ["Chapter 4 dock", { kind: "ch4", room: "port", phase: "m1", mops: false, extra: {}, found: [] }],
];
const KITCHEN = STATES.find((st) => st[0].startsWith("Chapter 2 kitchen as Mops"))[1];
const LOT = STATES.find((st) => st[0].startsWith("Chapter 2 g6 on the lot"))[1];
const HUD_IDS = ["ss-chapter", "ss-reset", "ss-sound", "ss-stars", "ss-chip", "ss-count", "ss-tank", "ss-pop", "ss-face-squatch", "ss-face-mops"];

async function measure(page) {
  return page.evaluate((ids) => {
    const pic = document.querySelector("canvas").getBoundingClientRect();
    const out = [];
    for (const id of ids) {
      const el = document.getElementById(id);
      if (!el) continue;
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height || getComputedStyle(el).display === "none") continue;
      out.push({ id, x0: r.left, y0: r.top, x1: r.right, y1: r.bottom, font: parseFloat(getComputedStyle(el).fontSize), text: el.textContent });
    }
    const bar = document.getElementById("ss-hudbar");
    const br = bar && getComputedStyle(bar).display !== "none" ? bar.getBoundingClientRect() : null;
    return { boxes: out, pic: { x0: pic.left, y0: pic.top, x1: pic.right, y1: pic.bottom }, bar: br && { x0: br.left, y0: br.top, x1: br.right, y1: br.bottom } };
  }, HUD_IDS);
}
const overlap = (a, b) => Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0) > 0.5 && Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0) > 0.5;

for (const [vname, viewport] of [
  ["375x812", { width: 375, height: 812, isMobile: true, hasTouch: true }],
  ["desktop 1100x800", { width: 1100, height: 800 }],
]) {
  const { ctx, page, errors } = await g.open("?ch=2", viewport);
  for (const [label, setup] of STATES) {
    await page.evaluate(setState, setup);
    await page.evaluate(() => {
      const n = window.__ss.op;
      n.stars = 1250; n.starOn = true;
      n.sparks.push({ x: 300, y: 80, t: 2.4, s: "Hidden in time! +100" });
      window.__ss.ch2.phase === "wash1" || window.__ss.ch2.phase === "g4" || (window.__ss.ch2.timer = 4);
      window.__ss.ch2.phase === "g3hide" && (window.__ss.ch2.timer = 4.5);
    });
    await sleep(350);
    // Past the star pill's pop (0.35 s of game time after the total goes up), which scales it for a moment.
    await page.waitForFunction(() => !document.getElementById("ss-stars").style.transform, { timeout: 5000 }).catch(() => {});
    await sleep(100);
    const m = await measure(page);
    const pairs = [];
    for (let i = 0; i < m.boxes.length; i++) for (let j = i + 1; j < m.boxes.length; j++) if (overlap(m.boxes[i], m.boxes[j])) pairs.push(m.boxes[i].id + " / " + m.boxes[j].id);
    g.check(`${vname}, ${label}: no two HUD boxes overlap`, m.boxes.length >= 4 && pairs.length === 0, { pairs, boxes: m.boxes.map((b) => [b.id, Math.round(b.x0), Math.round(b.y0), Math.round(b.x1), Math.round(b.y1)]) });
    // On a phone the HUD sits in the bar directly above the picture and covers none of it; wider, it sits on the picture.
    const home = m.bar || m.pic;
    const off = m.boxes.filter((b) => b.x0 < home.x0 - 0.5 || b.x1 > home.x1 + 0.5 || b.y0 < home.y0 - 0.5 || b.y1 > home.y1 + 0.5 || (m.bar && b.y1 > m.pic.y0 + 0.5));
    g.check(`${vname}, ${label}: every HUD box sits ${m.bar ? "in the bar above the picture, covering none of it" : "on the picture"}`, off.length === 0 && (vname !== "375x812" || !!m.bar), off);
    if (vname === "375x812" && label.startsWith("Chapter 2 kitchen")) {
      // The order window (game pixels 500..800 by 44..254) and Gloop's face in it are under no HUD element.
      const cover = await page.evaluate(() => {
        const r = document.querySelector("canvas").getBoundingClientRect(), k = r.width / 960;
        const win = { x0: r.left + 500 * k, x1: r.left + 800 * k, y0: r.top + 44 * k, y1: r.top + 254 * k };
        const hits = [];
        for (const el of document.querySelectorAll("#ss-hud *, #ss-hudbar *")) {
          const b = el.getBoundingClientRect(), st = getComputedStyle(el);
          if (!b.width || !b.height || st.display === "none" || st.visibility === "hidden") continue;
          if (Math.min(b.right, win.x1) - Math.max(b.left, win.x0) > 0.5 && Math.min(b.bottom, win.y1) - Math.max(b.top, win.y0) > 0.5) hits.push(el.id || el.tagName);
        }
        return { win, hits };
      });
      g.check("375x812, kitchen: the order window and Gloop's face are under no HUD element", cover.hits.length === 0, cover);
    }
    if (label.includes("g3hide")) g.check(`${vname}, ${label}: the countdown is measured`, m.boxes.some((b) => b.id === "ss-count" && /^HIDE! \d/.test(b.text)), m.boxes.map((b) => b.id));
    // Brian, 2026-11-28 (A1): the sound button is in the top-left zone, right beside ↺, a 44 px target, overlapping nothing.
    const sb = m.boxes.find((b) => b.id === "ss-sound"), rb = m.boxes.find((b) => b.id === "ss-reset");
    g.check(`${vname}, ${label}: the sound button sits beside ↺ in the top-left zone, 44 px, overlapping no HUD box`,
      !!sb && !!rb && sb.x1 - sb.x0 >= 44 && sb.y1 - sb.y0 >= 44 && Math.abs(sb.y0 - rb.y0) < 2 && sb.x0 >= rb.x1 - 1 && sb.x0 - rb.x1 < 12 && sb.x1 < m.pic.x1 * 0.6 && !m.boxes.some((b) => b !== sb && overlap(b, sb)), { sb, rb });
    const small = m.boxes.filter((b) => b.text && b.font < 14);
    g.check(`${vname}, ${label}: every HUD text is at least 14 CSS px`, small.length === 0, small);
  }
  // Cards and flashbacks fill the picture: no HUD box shows over them (the flashback's SKIP button included).
  for (const [what, cur] of [
    ["a LOCKUP card", { k: "card", id: "jail", text: "LOCKUP", cause: "A test.", restart: "A test." }],
    ["a flashback with SKIP", { k: "fb", pic: "fb1crate", cap: `A delivery crate of ${SNACK.name} came to Stormtop.` }],
  ]) {
    await page.evaluate((cur) => { const n = window.__ss.op; n.q = []; n.cur = cur; n.bt = 0; }, cur);
    await sleep(200);
    const vis = await page.evaluate(() => {
      const out = [];
      for (const el of document.querySelectorAll("#ss-hud *, #ss-hudbar *")) {
        const r = el.getBoundingClientRect(), st = getComputedStyle(el);
        let hidden = !r.width || !r.height;
        for (let p = el; p && !hidden; p = p.parentElement) { const ps = getComputedStyle(p); hidden = ps.display === "none" || ps.visibility === "hidden"; }
        hidden || el.id === "ss-where" || el.closest("#ss-sound") || out.push(el.id || el.tagName); // the sound button stays on every screen (Brian, 2026-11-28)
      }
      return out;
    });
    g.check(`${vname}: no HUD element shows over ${what}`, vis.length === 0, vis);
    await page.evaluate(() => { const n = window.__ss.op; n.cur = null; n.q = []; });
  }
  if (vname === "375x812") {
    const top = await page.evaluate(() => ({ pic: document.querySelector("canvas").getBoundingClientRect().top + window.scrollY, bar: document.getElementById("ss-hudbar").getBoundingClientRect().height }));
    g.check("375x812: the picture starts right under the HUD bar (top within the bar's height + 16 px of the page top)", top.pic <= top.bar + 16, top);
    const help = await page.evaluate(() => !!document.getElementById("ss-help"));
    g.check("375x812: no help line on a phone (removed in scene 1 review)", !help, { help });
  }
  // (d) Controls: no Reset section button; the sound button is in the HUD, not under the picture.
  const ctl = await page.evaluate(() => {
    const snd = document.getElementById("ss-sound");
    return {
      oldReset: [...document.querySelectorAll("button")].some((b) => /Reset section/.test(b.textContent || "") || b.getAttribute("aria-label") === "Reset section"),
      one: document.querySelectorAll("#ss-sound").length === 1, inHud: !!(snd && snd.closest("#ss-hud, #ss-hudbar")),
    };
  });
  g.check(`${vname}: the big "Reset section" button is gone`, !ctl.oldReset, ctl);
  g.check(`${vname}: the one sound button is in the HUD, not the controls row`, ctl.one && ctl.inHud, ctl);
  g.check(`${vname}: no page errors`, errors.length === 0, errors);
  await ctx.close();
}

// Brian 19a: the Chapter 1 morning (Squatch only) shows no face at all, on the picture or under a card.
{
  const { ctx, page, errors } = await g.open("?ch=1", { width: 375, height: 812, isMobile: true, hasTouch: true });
  const shown = () => page.evaluate(() => ["ss-face-squatch", "ss-face-mops", "ss-faces"].filter((id) => { const el = document.getElementById(id); if (!el || getComputedStyle(el).visibility === "hidden") return false; let v = el; while (v) { if (getComputedStyle(v).display === "none") return false; v = v.parentElement; } return true; }));
  await page.click("canvas");
  await page.waitForFunction(() => window.__ss.game.state === "op", { timeout: 15000 });
  const seen = [];
  for (let i = 0; i < 14; i++) {
    const st = await page.evaluate(() => { const n = window.__ss.op; return { k: n.cur ? n.cur.k : "", ctrl: !!n.ctrl, hud: getComputedStyle(document.getElementById("ss-hud") || document.body).display }; });
    seen.push({ ...st, faces: await shown() });
    await page.evaluate(() => { const n = window.__ss.op; n.cur && ((n.bt = 1), window.__ss.opTap()); for (let j = 0; j < 20; j++) window.__ss.tick(0.05); });
    await sleep(120);
  }
  // Squatch alone at home, free to walk: still no face.
  await page.evaluate(() => { const n = window.__ss.op; n.q = []; n.cur = null; n.ctrl = true; window.__ss.tick(0.05); });
  await sleep(200);
  seen.push({ k: "free", faces: await shown() });
  g.check("Brian 19a: no face shows anywhere in the Chapter 1 morning (cards, bubbles, walking about)", seen.every((x) => x.faces.length === 0), seen);
  g.check("Chapter 1 morning: no page errors", errors.length === 0, errors);
  await ctx.close();
}

// (c) Faces and (d) the ↺ hold, on a phone.
{
  const { ctx, page, errors } = await g.open("?ch=2", { width: 375, height: 812, isMobile: true, hasTouch: true });
  const faces = () => page.evaluate(() => {
    // The button is the 44 px touch target; the face picture inside is 40 (two faces) or 30 (one face).
    const f = (id) => { const el = document.getElementById(id); const st = el && getComputedStyle(el); const im = el && el.firstChild; return el && st.display !== "none" ? { w: Math.round(im.getBoundingClientRect().width), tw: Math.round(el.getBoundingClientRect().width), th: Math.round(el.getBoundingClientRect().height), op: parseFloat(getComputedStyle(im).opacity), right: Math.round(el.getBoundingClientRect().right) } : null; };
    return { sq: f("ss-face-squatch"), mo: f("ss-face-mops"), mops: window.__ss.ch.mops };
  });
  await page.evaluate(setState, KITCHEN);
  await sleep(300);
  let s = await faces();
  g.check("kitchen as Mops: two faces, Mops bright and Squatch dim", !!(s.sq && s.mo && s.mo.op === 1 && s.sq.op < 1 && s.mops), s);
  g.check("each face is a touch target at least 44 by 44", s.sq.tw >= 44 && s.sq.th >= 44 && s.mo.tw >= 44 && s.mo.th >= 44, s);
  const dial = await page.evaluate(() => { const r = document.getElementById("ss-reset").getBoundingClientRect(); return { w: r.width, h: r.height }; });
  g.check("↺ is a touch target at least 44 by 44", dial.w >= 44 && dial.h >= 44, dial);
  await page.evaluate(() => document.getElementById("ss-face-squatch").dispatchEvent(new PointerEvent("pointerdown", { bubbles: true })));
  await sleep(200);
  s = await faces();
  g.check("a tap on Squatch's face switches to Squatch", !!(s.sq && s.sq.op === 1 && !s.mops), s);
  await page.evaluate(setState, LOT);
  await sleep(300);
  const one = await faces();
  const box = await page.evaluate(() => { const el = document.getElementById("ss-faces"); return el && getComputedStyle(el).display !== "none" ? el.getBoundingClientRect().width : 0; });
  g.check("Brian 19a: on the lot (no switching) no face shows, and the faces zone takes no room", !one.sq && !one.mo && box === 0, { one, box });

  // The ↺ hold restarts the section.
  await page.evaluate(() => { const ss = window.__ss; ss.ch2.resetHold = null; ss.op.sq.x = 700; });
  await page.evaluate(() => document.getElementById("ss-reset").dispatchEvent(new PointerEvent("pointerdown", { bubbles: true })));
  await sleep(1000);
  const held = await page.evaluate(() => ({ fired: !!(window.__ss.ch2.resetHold && window.__ss.ch2.resetHold.fired), x: Math.round(window.__ss.op.sq.x) }));
  await page.evaluate(() => document.getElementById("ss-reset").dispatchEvent(new PointerEvent("pointerup", { bubbles: true })));
  g.check("holding ↺ restarts the section", held.fired && held.x !== 700, held);

  // (e) The stall hint.
  await page.evaluate(setState, LOT);
  await sleep(3600); // the "★ = points for finds" hint has had its 3.5 seconds
  const goal = await page.evaluate(() => document.getElementById("ss-chip").textContent);
  await page.evaluate(() => window.__ss.stallFor(61));
  await sleep(250);
  const method = await page.evaluate(() => ({ chip: document.getElementById("ss-chip").textContent, line: window.__ss.methodLine() }));
  g.check("after 60 s with no progress the chip shows the method line", method.chip === method.line && method.line !== goal && method.line !== "", { goal, method });
  await page.evaluate(() => { window.__ss.op.found.add("progress-test"); });
  await sleep(250);
  const back = await page.evaluate(() => document.getElementById("ss-chip").textContent);
  g.check("progress brings the goal line back", back === goal, { back, goal });
  await page.evaluate(() => { window.__ss.stallFor(30); });
  await sleep(250);
  g.check("30 s without progress is not a stall", (await page.evaluate(() => document.getElementById("ss-chip").textContent)) === goal);
  // The stall clock pauses under a card and a bubble, ignores hiding and face swaps, and resets on progress.
  await page.evaluate(setState, LOT);
  await page.evaluate(() => window.__ss.stallFor(10));
  await sleep(300);
  const clk = {};
  clk.running = await page.evaluate(() => window.__ss.stallT());
  await page.evaluate(() => { const n = window.__ss.op; n.cur = { k: "card", id: "test", text: "test" }; });
  let a0 = await page.evaluate(() => window.__ss.stallT());
  await sleep(600);
  clk.card = (await page.evaluate(() => window.__ss.stallT())) - a0;
  await page.evaluate(() => { const n = window.__ss.op; n.cur = { k: "bub", b: { who: "sq", text: "Test.", style: "say" } }; n.bt = 0; });
  a0 = await page.evaluate(() => window.__ss.stallT());
  await sleep(600);
  clk.bubble = (await page.evaluate(() => window.__ss.stallT())) - a0;
  clk.chipUnderBubble = await page.evaluate(() => { window.__ss.lostYou(); return getComputedStyle(document.getElementById("ss-chip")).display === "none"; });
  await page.evaluate(() => { const n = window.__ss.op; n.cur = null; n.q = []; n.ctrl = true; });
  a0 = await page.evaluate(() => window.__ss.stallT());
  await page.evaluate(() => { const n = window.__ss.op; n.sqPose = "hidden"; window.__ss.ch.spot = 61; });
  await sleep(400);
  clk.hidden = (await page.evaluate(() => window.__ss.stallT())) - a0;
  await page.evaluate(() => { window.__ss.op.found.add("progress-clock"); });
  await sleep(150);
  clk.afterProgress = await page.evaluate(() => window.__ss.stallT());
  g.check("the stall clock does not run under a card", clk.running >= 10 && Math.abs(clk.card) < 0.05, clk);
  g.check("the stall clock does not run under a bubble, and no note shows over the bubble", Math.abs(clk.bubble) < 0.05 && clk.chipUnderBubble, clk);
  g.check("hiding does not reset the stall clock", clk.hidden > 0.2, clk);
  g.check("progress resets the stall clock", clk.afterProgress < 0.3, clk);
  await page.evaluate(() => { const n = window.__ss.op; n.sqPose = "stand"; window.__ss.ch.spot = -1; });
  const all = await page.evaluate(() => window.__ss.METHOD_LINES);
  const missing = all.filter((t) => !words.includes(t));
  g.check("every method line is a row in the lines file, word for word", missing.length === 0, missing);
  g.check("every method line starts with Squatch: or Mops:", all.every((t) => /^(Squatch|Mops): /.test(t)), all);
  g.check("faces, ↺ and stall: no page errors", errors.length === 0, errors);
  await ctx.close();
}
await g.finish("hud-layout");
