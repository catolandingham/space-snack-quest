/**
 * The phone layout A1 (Brian, 2026-11-28; src/modules/phone-layout.js): on a phone held upright the top bar starts
 * below the notch, the stick and the action button sit at thumb height at the bottom, above the home bar, nothing
 * covers the picture, and the picture is as wide as the screen. A computer looks as it did on main; a phone turned
 * sideways keeps its controls beside the picture and clear of the notch. A full-screen view's own ↺ moves in past
 * the notch.
 * The notch and the home bar are emulated with Chrome's Emulation.setSafeAreaInsetsOverride (the insets an
 * iPhone reports: 47 top and 34 bottom at 390 by 844, 44 and 34 at 375 by 812, 59 and 34 at 430 by 932, and 47 on
 * each side and 21 at the bottom at 844 by 390 sideways).
 *   node tests/phone-layout.mjs
 */
import { startGame, sleep } from "./game-page.mjs";
import { setState } from "./chapter-states.mjs";
import { isPhoneUp, PHONE, PHONE_CSS } from "../src/modules/phone-layout.js";
import { restartAt, RESTART } from "../src/modules/fullscreen.js";

const g = await startGame({ port: 9118, name: "phone-layout" });
// Both faces, the stars and a two-line goal: the fullest top bar there is.
const KITCHEN = { kind: "ch2", steps: [["set", { cook: "gone" }], ["reset", "wash1"], ["set", { cook: "gone" }], ["swap", true]] };
const HUD_IDS = ["ss-chapter", "ss-reset", "ss-sound", "ss-stars", "ss-chip", "ss-count", "ss-tank", "ss-pop", "ss-face-squatch", "ss-face-mops"];

// The layout math, with given insets.
g.check("an upright phone is a phone layout; a computer and a sideways phone are not", isPhoneUp(390, 844) && isPhoneUp(375, 812) && isPhoneUp(430, 932) && !isPhoneUp(844, 390) && !isPhoneUp(1280, 900) && !isPhoneUp(1100, 800));
g.check("the page rules clear the notch and the home bar with env(safe-area-inset-*), 8 px at least on a computer", /max\(8px,env\(safe-area-inset-top,0px\)\)/.test(PHONE_CSS) && /env\(safe-area-inset-bottom,0px\) \+ 12px/.test(PHONE_CSS));
const at = restartAt({ top: 47, right: 0, bottom: 34, left: 0 }),
  atSide = restartAt({ top: 0, right: 47, bottom: 21, left: 47 });
g.check("a full-screen view's ↺ sits below a 47 px notch, and past a 47 px notch on the left when sideways", at.y >= 47 && at.x === RESTART.x && atSide.x >= 47 && atSide.y === RESTART.y, { at, atSide });

async function openAt(query, vp, insets) {
  return g.open(query, vp, async (p) => {
    if (insets) await (await p.createCDPSession()).send("Emulation.setSafeAreaInsetsOverride", { insets });
  });
}
async function measure(page) {
  return page.evaluate((ids) => {
    const box = (el) => {
      if (!el || getComputedStyle(el).display === "none") return null;
      const r = el.getBoundingClientRect();
      return r.width && r.height ? { x0: r.left, y0: r.top, x1: r.right, y1: r.bottom } : null;
    };
    const hud = ids.map((id) => [id, box(document.getElementById(id))]).filter(([, b]) => b);
    return { hud, pic: box(document.querySelector("canvas")), bar: box(document.getElementById("ss-hudbar")), stick: box(document.querySelector('[aria-label="Move"]')), btn: box(document.querySelector('[role="button"]')), W: innerWidth, H: innerHeight, phone: document.documentElement.hasAttribute("data-ss-phone") };
  }, HUD_IDS);
}
const mid = (b) => [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2];
const overlap = (a, b) => Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0) > 0.5 && Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0) > 0.5;

for (const [name, w, h, top, bottom] of [
  ["390x844", 390, 844, 47, 34],
  ["375x812", 375, 812, 44, 34],
  ["430x932", 430, 932, 59, 34],
]) {
  const { ctx, page, errors } = await openAt("?ch=2", { width: w, height: h, isMobile: true, hasTouch: true }, { top, bottom, left: 0, right: 0 });
  await page.evaluate(setState, KITCHEN);
  await page.evaluate(() => ((window.__ss.op.stars = 1250), (window.__ss.op.starOn = true)));
  await sleep(500);
  const m = await measure(page);
  g.check(`${name}: the page is in the phone layout, with the HUD in the bar above the picture`, m.phone && !!m.bar && m.hud.length >= 5, m);
  const high = m.hud.filter(([, b]) => b.y0 < top - 0.5);
  g.check(`${name}: the top bar starts below the ${top} px notch, and so does every HUD box in it`, m.bar.y0 >= top - 0.5 && high.length === 0, { bar: m.bar, high });
  const [sx, sy] = mid(m.stick),
    [bx, by] = mid(m.btn);
  g.check(`${name}: the stick's and the action button's centres sit in the bottom third, at thumb height`, sy > (h * 2) / 3 && by > (h * 2) / 3, { sy, by, third: (h * 2) / 3 });
  g.check(`${name}: the controls end above the ${bottom} px home bar, with the ${PHONE.thumbGap} px gap`, Math.max(m.stick.y1, m.btn.y1) <= h - bottom - PHONE.thumbGap + 0.5 && Math.max(m.stick.y1, m.btn.y1) >= h - bottom - PHONE.thumbGap - 13, { stick: m.stick, btn: m.btn });
  g.check(`${name}: the stick is on the left and the action button in the right corner`, sx < w * 0.3 && bx > w * 0.7, { sx, bx });
  const onPic = [["bar", m.bar], ["stick", m.stick], ["button", m.btn], ...m.hud].filter(([, b]) => overlap(b, m.pic));
  g.check(`${name}: nothing overlaps the picture (bar, HUD, stick, button)`, onPic.length === 0, onPic);
  g.check(`${name}: the picture is as wide as the screen, 3 by 2`, Math.abs(m.pic.x1 - m.pic.x0 - w) < 1 && Math.abs((m.pic.x1 - m.pic.x0) / (m.pic.y1 - m.pic.y0) - 1.5) < 0.02, m.pic);
  g.check(`${name}: no page errors`, errors.length === 0, errors);
  await ctx.close();
}

// A phone with no notch reported (Safari with its bars showing): the page keeps its 8 px top edge.
{
  const { ctx, page } = await openAt("?ch=2", { width: 390, height: 844, isMobile: true, hasTouch: true }, null);
  await page.evaluate(setState, KITCHEN);
  await sleep(300);
  const m = await measure(page);
  g.check("390x844 with no notch: the bar starts 8 px down and the controls still sit at the bottom", Math.abs(m.bar.y0 - 8) < 0.5 && mid(m.stick)[1] > (844 * 2) / 3, { bar: m.bar, stick: m.stick });
  await ctx.close();
}

// A computer: the same places as on main (measured on main 8c227a7b at 1280 by 900, this state).
{
  const { ctx, page } = await openAt("?ch=2", { width: 1280, height: 900 }, null);
  await page.evaluate(setState, KITCHEN);
  await sleep(300);
  const m = await measure(page);
  const want = { pic: [168, 66, 1112, 696], stick: [174, 706], btn: [652, 718] },
    got = { pic: [m.pic.x0, m.pic.y0, m.pic.x1, m.pic.y1].map(Math.round), stick: [m.stick.x0, m.stick.y0].map(Math.round), btn: [m.btn.x0, m.btn.y0].map(Math.round) };
  g.check("1280x900: the picture, the stick and the action button are where they are on main", JSON.stringify(got) === JSON.stringify(want) && !m.phone && !m.bar, { got, want });
  await ctx.close();
}

// A phone turned sideways: not the phone layout; the controls sit beside the picture, clear of the notch on either side.
{
  const { ctx, page } = await openAt("?ch=2", { width: 844, height: 390, isMobile: true, hasTouch: true, isLandscape: true }, { top: 0, bottom: 21, left: 47, right: 47 });
  await page.evaluate(setState, KITCHEN);
  await sleep(300);
  const m = await measure(page);
  g.check("844x390 sideways: the stick and the button sit beside the picture, past the 47 px notch on each side", !m.phone && !m.bar && m.stick.x1 <= m.pic.x0 && m.btn.x0 >= m.pic.x1 && m.stick.x0 >= 47 && m.btn.x1 <= 844 - 47, m);
  g.check("844x390 sideways: the picture and the controls end above the 21 px home bar", Math.max(m.pic.y1, m.stick.y1, m.btn.y1) <= 390 - 21 + 0.5, m);
  await ctx.close();
}

// A full-screen view (the dress-up closet) on a 390 by 844 phone: its ↺ is drawn below the notch, not under it.
{
  const { ctx, page, errors } = await openAt("?beat=party:P5&dress=1", { width: 390, height: 844, isMobile: true, hasTouch: true }, { top: 47, bottom: 34, left: 0, right: 0 });
  await page.waitForFunction(() => !!document.querySelector('canvas[aria-label="dress-up"]'), { timeout: 15000 });
  await sleep(400);
  const px = await page.evaluate((y) => {
    const cv = document.querySelector('canvas[aria-label="dress-up"]'),
      k = cv.width / cv.getBoundingClientRect().width,
      c = cv.getContext("2d");
    const at = (x, y) => Array.from(c.getImageData(Math.round(x * k), Math.round(y * k), 1, 1).data.slice(0, 3));
    // the disc's fill (#fffaf0) just inside its left edge, and its dark ring
    return { fill: at(10 + 8, y + 24), ring: at(10 + 2, y + 24) };
  }, at.y);
  g.check("dress-up at 390x844: the view's own ↺ is drawn below the 47 px notch", px.fill.join() === "255,250,240" && px.ring.every((v) => v < 90), px);
  g.check("dress-up at 390x844: no page errors", errors.length === 0, errors);
  await ctx.close();
}

await g.finish("phone-layout");
