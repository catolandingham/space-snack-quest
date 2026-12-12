/**
 * The secret handshake, any time (src/modules/handshake-anytime.js; Brian 2026-12-12: "if someone gets all of them then it
 * becomes a mini game that can be played anytime"): once all 12 handshakes are found on this device, the title screen has one
 * extra button that opens Grok's page stand-alone (its own menu, Forever included) with a ✕ back to the title.
 *   (a) fewer than all found: no button is drawn, and a tap where it would be does nothing;
 *   (b) all found: the button is drawn, a tap opens the page with no embed mode, the page's menu shows, ✕ closes it and the
 *       title is as before;
 *   (c) at 390 x 844 and 844 x 390 the button overlaps no other title button (Credits, the four chapter cards) and sits on the
 *       picture; the ✕ never covers the page's own menu.
 *   node tests/handshake-anytime.mjs   (SSQ_SHOTS=<folder> saves phone pictures)
 */
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { startGame, root, sleep } from "./game-page.mjs";

const { HANDSHAKE_BUTTON, HANDSHAKE_ANYTIME_LABEL, TAP_MARGIN } = await import(pathToFileURL(join(root, "src", "modules", "handshake-anytime.js")).href);
const { CREDITS_BUTTON } = await import(pathToFileURL(join(root, "src", "modules", "credits.js")).href);
const { HANDSHAKE_IDS } = await import(pathToFileURL(join(root, "src", "modules", "handshake-goodbye.js")).href);
const g = await startGame({ port: 8981, name: "handshake-anytime" });
const SHOTS = process.env.SSQ_SHOTS || process.env.HS_SHOTS || "";
const PHONE = { width: 390, height: 844, isMobile: true, hasTouch: true };
const LAND = { width: 844, height: 390, isMobile: true, hasTouch: true };
const ALL = HANDSHAKE_IDS.join(","),
  MOST = HANDSHAKE_IDS.slice(0, -1).join(",");
const seed = (v) => (p) => p.evaluateOnNewDocument((v) => localStorage.setItem("ssq-handshakes-found", v), v);
const shot = async (page, name) => SHOTS && page.screenshot({ path: join(SHOTS, name) });
const CARDS = [0, 1, 2, 3].map((o) => ({ x: 40 + o * 225, y: 466, w: 205, h: 150 }));
const hit = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
// where a game position is on the screen
const screenOf = (page, b) =>
  page.evaluate((b) => {
    const r = document.querySelector("canvas").getBoundingClientRect();
    return { x: r.x + (b.x * r.width) / 960, y: r.y + (b.y * r.height) / 640, w: (b.w * r.width) / 960, h: (b.h * r.height) / 640, cx: r.x + ((b.x + b.w / 2) * r.width) / 960, cy: r.y + ((b.y + b.h / 2) * r.height) / 640, canvas: { x: r.x, y: r.y, w: r.width, h: r.height } };
  }, b);
// draws the title once and says whether the button's words were drawn
const drawnWords = (page) =>
  page.evaluate(() => {
    const ss = window.__ss, c = document.querySelector("canvas").getContext("2d"), said = [], fill = c.fillText;
    c.fillText = function (t, ...a) { said.push(String(t)); return fill.call(this, t, ...a); };
    ss.drawFrame();
    c.fillText = fill;
    return said;
  });
const titleUp = (page) => page.evaluate(() => (typeof window.__ss.state === "function" ? window.__ss.state() : window.__ss.game.state));
const frameCount = (page) => page.evaluate(() => document.querySelectorAll("iframe").length);

// ---- (a) 11 of 12 found: nothing drawn, a tap there does nothing ----
{
  const { page, errors } = await g.open("", PHONE, seed(MOST));
  await sleep(1200);
  const words = await drawnWords(page);
  g.check("(a) 11 of 12 found: the button's words are not drawn on the title", !words.includes(HANDSHAKE_ANYTIME_LABEL), words.filter((w) => /hand/i.test(w)));
  const at = await screenOf(page, HANDSHAKE_BUTTON);
  await page.touchscreen.tap(at.cx, at.cy);
  await sleep(500);
  // (a tap on the bare title there is the title's own "tap anywhere above the chapters starts the chapter", as it was before this feature)
  g.check("(a) a tap where it would be opens no page and the button never shows", (await frameCount(page)) === 0 && !(await drawnWords(page)).includes(HANDSHAKE_ANYTIME_LABEL), { frames: await frameCount(page) });
  g.check("(a) no page errors", errors.length === 0, errors);
  await page.close();
}
// no store at all, too
{
  const { page } = await g.open("", PHONE);
  await sleep(800);
  const words = await drawnWords(page);
  g.check("(a) nothing found: no button", !words.includes(HANDSHAKE_ANYTIME_LABEL));
  await page.close();
}

// ---- (b) all found: button, tap, page stand-alone, ✕ ----
for (const [name, vp] of [["390x844", PHONE], ["844x390", LAND]]) {
  const { page, errors } = await g.open("", { ...vp, deviceScaleFactor: 2 }, seed(ALL));
  await sleep(1500);
  const words = await drawnWords(page);
  g.check(`(b) ${name}: all 12 found: the button is drawn`, words.includes(HANDSHAKE_ANYTIME_LABEL), words);
  vp === PHONE && (await shot(page, "1-title-with-button.png"));
  // (c) no overlap with the other title buttons, and the button is on the picture
  const me = await screenOf(page, HANDSHAKE_BUTTON);
  const others = [{ id: "Credits", ...CREDITS_BUTTON }, ...CARDS.map((c, i) => ({ id: "chapter " + (i + 1), ...c }))];
  const clash = others.filter((o) => hit(HANDSHAKE_BUTTON, o)).map((o) => o.id);
  const sc = await Promise.all(others.map((o) => screenOf(page, o)));
  const clashOnScreen = others.filter((o, i) => hit({ x: me.x, y: me.y, w: me.w, h: me.h }, sc[i])).map((o) => o.id);
  g.check(`(c) ${name}: the button overlaps no other title button`, !clash.length && !clashOnScreen.length, { clash, clashOnScreen });
  g.check(`(c) ${name}: the button is wholly on the screen, and its tap margin (${TAP_MARGIN} game px) stays clear of the chapter cards and Credits`, me.x >= 0 && me.x + me.w <= vp.width && me.y + me.h <= vp.height && HANDSHAKE_BUTTON.y + HANDSHAKE_BUTTON.h + TAP_MARGIN <= CARDS[0].y && HANDSHAKE_BUTTON.x - TAP_MARGIN > CREDITS_BUTTON.x + CREDITS_BUTTON.w, me);
  // a finger just off the button's edge (inside the margin) still opens it
  const sx = me.canvas.w / 960;
  await page.touchscreen.tap(me.x + me.w + (TAP_MARGIN - 3) * sx, me.cy);
  await sleep(1500);
  const o = await page.evaluate(() => {
    const f = document.getElementById("ssq-handshake-anytime");
    if (!f) return null;
    let d = null;
    try { d = f.contentDocument; } catch {}
    const btn = [...document.querySelectorAll("button")].find((b) => b.getAttribute("aria-label") === "close");
    const r = (el) => (el ? el.getBoundingClientRect().toJSON() : null);
    return { src: f.getAttribute("src"), search: f.contentWindow.location.search, menuShown: !!d && getComputedStyle(d.getElementById("menu")).display !== "none", forever: !!d && !!d.getElementById("forever"), morningHidden: !!d && !!d.getElementById("morning") && getComputedStyle(d.getElementById("morning")).display === "none", buttons: d ? d.querySelectorAll("#menu button").length : 0, frame: r(f), close: r(btn), menu: d ? r(d.getElementById("menu")) : null };
  });
  g.check(`(b) ${name}: a tap on it opens the handshake page stand-alone (no embed mode)`, !!o && /side-games\/handshake\.html$/.test(o.src) && !/embed/.test(o.search), o && [o.src, o.search]);
  g.check(`(b) ${name}: the page shows its own menu with the 12 moves and Forever, and "Next morning" is hidden`, !!o && o.menuShown && o.forever && o.buttons === 14 && o.morningHidden, o && [o.menuShown, o.forever, o.buttons, o.morningHidden]);
  g.check(`(b) ${name}: the ✕ does not cover the page`, !!o && !!o.close && o.close.top >= o.frame.bottom - 1, o && [o.close, o.frame]);
  vp === PHONE && (await shot(page, "2-mini-game-open.png"));
  // the page is playable: Forever starts from its own menu
  await page.evaluate(() => document.getElementById("ssq-handshake-anytime").contentDocument.getElementById("forever").click());
  await sleep(800);
  const started = await page.evaluate(() => { const w = document.getElementById("ssq-handshake-anytime").contentWindow; return w.HS ? w.HS.state.phase : null; });
  g.check(`(b) ${name}: Forever starts from the page's own menu`, !!started && started !== "idle", started);
  await page.evaluate(() => [...document.querySelectorAll("button")].find((b) => b.getAttribute("aria-label") === "close").click());
  await sleep(500);
  g.check(`(b) ${name}: ✕ closes the page and the title screen is back`, (await frameCount(page)) === 0 && (await titleUp(page)) === "title", { frames: await frameCount(page), state: await titleUp(page) });
  const again = await drawnWords(page);
  g.check(`(b) ${name}: the button is still there after closing, and opens again`, again.includes(HANDSHAKE_ANYTIME_LABEL));
  await page.touchscreen.tap(me.cx, me.cy);
  await sleep(600);
  g.check(`(b) ${name}: a second tap opens it again`, (await frameCount(page)) === 1);
  g.check(`(b) ${name}: no page errors`, errors.length === 0, errors);
  await page.close();
}

await g.finish("handshake-anytime");
