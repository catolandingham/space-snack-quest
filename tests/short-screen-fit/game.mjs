// The main game (index.html): the title screen, the opening card, Chapter 1 scenes and one scene from each later chapter, the sing-along's SKIP.
// Everything the player can press is page text (the HUD's buttons, the joystick and the big action button, which are the NEXT and the verb buttons);
// the picture is one canvas, read as "board-canvas" (it must be fully on the screen, but it may sit under the HUD buttons). The picture is
// 3:2 and as wide as the page, so on a phone held sideways the game puts the stick and the button beside it (src/game/90-input-shell.js, "I").
// Run as a touch phone (isMobile + hasTouch): the game only does the sideways layout on a touch screen, and puppeteer's default desktop
// window reports a landscape screen whatever its size.
import { setState } from "../chapter-states.mjs";
import { toMorningSong, sleep } from "../game-page.mjs";

export const url = "/?";
export const ready = () => !!window.__ss && !!window.__ss.op;

export async function controls(page) {
  return page.evaluate(() => {
    const out = [];
    const add = (id, el) => {
      const cs = getComputedStyle(el), r = el.getBoundingClientRect();
      if (r.width > 1 && r.height > 1 && cs.visibility !== "hidden" && cs.display !== "none" && cs.pointerEvents !== "none") out.push({ id, x: r.left, y: r.top, w: r.width, h: r.height });
    };
    for (const el of document.querySelectorAll("button, [data-pad]")) add(el.id || (el.hasAttribute("data-pad") ? (el.getAttribute("aria-label") === "Move" ? "pad-move" : "pad-button") : "button"), el);
    add("board-canvas", document.querySelector("canvas"));
    return { k: 1, ox: 0, oy: 0, controls: out };
  });
}

export async function run(h) {
  const { page, size } = h;
  const land = size.w > size.h;
  // a phone: the screen is the window (and turned for the wide sizes), with touch
  const phone = async (query) => {
    await page.setViewport({ width: size.w, height: size.layoutH, deviceScaleFactor: 1, isMobile: true, hasTouch: true, isLandscape: land });
    await page.goto(`${new URL(page.url()).origin}/${query}`, { waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => !!window.__ss && !!window.__ss.op, { timeout: 15000 });
    await sleep(500);
  };
  const state = async (label, setup, need = ["pad-move", "pad-button", "board-canvas"]) => {
    await page.evaluate(setState, setup);
    await sleep(500);
    await h.checkpoint(label, { need, settle: 300 });
  };
  await phone("?");
  await h.checkpoint("title screen (sound, the picture)", { need: ["ss-sound", "board-canvas"] });
  // Chapter 1's opening card: the NEXT button
  await phone("?ch=1");
  for (let i = 0; i < 8 && !(await page.evaluate(() => !!(window.__ss.op.cur))); i++) await page.evaluate(() => window.__ss.tick(0.05));
  await h.checkpoint("Chapter 1 opening card (NEXT, stick)", { need: ["pad-move", "pad-button", "board-canvas"], settle: 400 });
  // scenes: the controls in the HUD and the pad
  await state("Chapter 1, S9 hall, both faces", { kind: "ch1", call: "sceneS9", set: { op: { scene: "S9", room: "hall", sqPose: "stand", egg: null }, swap: false } });
  await state("Chapter 1, S1 lunch held (verb button)", { kind: "ch1", call: "sceneS1", set: { op: { scene: "S1", room: "closet", lunch: "held" } } });
  await state("Chapter 1, S11 keypad (Mops)", { kind: "ch1", call: "sceneS11", set: { op: { scene: "S11", room: "hall" }, ch: { doorOpen: false }, swap: true } });
  await state("Chapter 1, S12 hangar", { kind: "ch1", call: "sceneS12", set: { op: { scene: "S12", room: "hangar", sqPose: "stand" }, ch: { coolers: [false, false, false], tarp: true, crates: true }, trip: 0 } });
  // a card over the picture
  await page.evaluate(() => { const n = window.__ss.op; n.q = []; n.cur = { k: "card", id: "jail", text: "LOCKUP", cause: "A test.", restart: "A test." }; n.bt = 0; });
  await h.checkpoint("a LOCKUP card (NEXT)", { need: ["board-canvas"], settle: 400 });
  await page.evaluate(() => { const n = window.__ss.op; n.cur = null; n.q = []; });
  // later chapters (the HUD's longest chip, the fuel tank, the temple, the dock)
  await state("Chapter 2, g4 with soup (long chip)", { kind: "ch2", steps: [["set", { jar: 0, has: "soup" }], ["reset", "g4"]] });
  await state("Chapter 2, g6 on the lot (tank)", { kind: "ch2", steps: [["set", { jar: 30, has: "", fuel: true }], ["reset", "g6"]] });
  await state("Chapter 3, temple", { kind: "ch3", room: "temple", phase: "p3", mops: false, extra: {} }, ["ss-sound", "board-canvas"]);
  await state("Chapter 4, dock", { kind: "ch4", room: "port", phase: "m1", mops: false, extra: {}, found: [] }, ["ss-sound", "board-canvas"]);
  // SKIP comes up 3 s into the sing-along; the walk there takes real time, so it is checked at the two tightest sizes only
  if (size.name === "390x640" || size.name === "740x360") {
    await phone("?ch=1");
    await toMorningSong(page);
    await h.until(() => !!document.getElementById("ss-skip") && getComputedStyle(document.getElementById("ss-skip")).display !== "none", 9000);
    await h.checkpoint("the sing-along (SKIP, NEXT, stick)", { need: ["ss-skip", "pad-move", "pad-button", "board-canvas"], settle: 500 });
  }
}
