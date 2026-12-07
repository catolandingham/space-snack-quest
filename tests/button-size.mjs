/**
 * The big ACTION button keeps one size whatever it says (Brian 2026-11-30, "This is fine" to fixing it: at 390x844 the
 * kid robot saw the button change size during play). At a phone (390x844, touch) and a computer (1100x800), the button
 * is shown each of the longest real labels, the short ones (ACTION, NEXT, the pulsing !NEXT) and the faded "~", and
 * pressed and let go; its box (from getBoundingClientRect, as the kid robot measures it) is the same every time, no word
 * splits across two lines, the text is 14 px or more and fits across, and "~" stays faded. The cause was the press: a held
 * button shrank to 93% (scale(0.93)), which the robot measured as 97x97 beside 104x104; a press now darkens it instead.
 *   node tests/button-size.mjs
 */
import { startGame, sleep } from "./game-page.mjs";

// The longest labels the game offers (src/modules/*-lines.js and the older program), plus the short and faded ones.
const LABELS = [
  "ACTION", "~", "NEXT", "!NEXT", "!SIGN", "HIDE · crate", "LEAVE · bar", "TALK · bartender", "TALK · dancer", "TALK · octopus", "TALK · Isfred", "TALK · robot",
  "PICK UP · Infinite Nerf", "PICK UP · boomerangs", "STOP · tape recorder", "PLAY AGAIN · Mop-Off", "GO BACK · to the form",
  "RETURN · empty crate", "LOOK · under the seat", "LEAVE · hiding spot", "GRAB · Guardian Box", "LEAVE SOUP · crate",
];

const g = await startGame({ port: 9891, name: "button-size" });
// A phone upright, a phone on its side (the button is 96 px there, not 104), and a computer.
for (const size of [{ width: 390, height: 844, isMobile: true, hasTouch: true }, { width: 844, height: 390, isMobile: true, hasTouch: true }, { width: 1100, height: 800 }]) {
  const vname = `${size.width}x${size.height}`;
  const { page, errors, ctx } = await g.open("?ch=1", size);
  await page.evaluate(() => window.__ss.lockedReady);
  await sleep(800);
  const r = await page.evaluate(async (labels) => {
    const btn = () => document.querySelector('[role="button"][data-pad]');
    // The page's own label state (the one the game's onVerb sets), found from the button through React's tree.
    const b = btn();
    const fk = Object.keys(b).find((k) => k.startsWith("__reactFiber"));
    let setLabel = null;
    for (let f = b[fk]; f && !setLabel; f = f.return) {
      if (!(f.memoizedProps && typeof f.memoizedProps.label === "string")) continue;
      let p = f.return;
      while (p && typeof p.type !== "function") p = p.return;
      for (let h = p && p.memoizedState; h; h = h.next) if (h.queue && h.queue.dispatch && h.memoizedState === f.memoizedProps.label) (setLabel = h.queue.dispatch);
      break;
    }
    if (!setLabel) return { error: "no label state found" };
    // Hold the game still (no line, no step) so its frame loop sets its own label once ("~") and then leaves ours alone.
    const n = window.__ss.op;
    n.q = [];
    n.cur = null;
    n.ctrl = false;
    await new Promise((res) => setTimeout(res, 100));
    const split = (el) => {
      const out = [];
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      for (let t = walker.nextNode(); t; t = walker.nextNode()) {
        if (t.parentNode && t.parentNode.tagName === "STYLE") continue;
        const re = /\S+/g;
        let m;
        while ((m = re.exec(t.data))) {
          const rg = document.createRange();
          rg.setStart(t, m.index);
          rg.setEnd(t, m.index + m[0].length);
          const tops = new Set([...rg.getClientRects()].map((q) => Math.round(q.top)));
          tops.size > 1 && out.push(m[0]);
        }
      }
      return out;
    };
    const box = (e) => { const q = e.getBoundingClientRect(); return [q.width, q.height].map((v) => Math.round(v * 10) / 10).join("x"); };
    const seen = [];
    for (const label of labels) {
      setLabel(label);
      await new Promise((res) => setTimeout(res, 80));
      const e = btn();
      const text = [...e.childNodes].filter((x) => !(x.nodeType === 1 && x.tagName === "STYLE")).map((x) => x.textContent).join("").trim();
      const fonts = [...e.querySelectorAll("*")].filter((x) => x.tagName !== "STYLE" && x.textContent.trim()).map((x) => parseFloat(getComputedStyle(x).fontSize));
      fonts.push(parseFloat(getComputedStyle(e).fontSize));
      const textEls = [e, ...e.querySelectorAll("*")].filter((x) => x.tagName !== "STYLE");
      const row = {
        label,
        text,
        box: box(e),
        split: split(e),
        font: Math.min(...fonts.filter((v) => v > 0 && Number.isFinite(v))),
        wide: textEls.some((x) => x.scrollWidth > x.clientWidth + 1 || x.scrollHeight > x.clientHeight + 1),
        opacity: Number(getComputedStyle(e).opacity),
      };
      // pressed (finger down), as the kid robot can catch it mid-tap
      e.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerType: "touch" }));
      await new Promise((res) => setTimeout(res, 60));
      row.pressed = box(e);
      row.pressedLook = getComputedStyle(e).filter;
      e.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, pointerType: "touch" }));
      await new Promise((res) => setTimeout(res, 60));
      seen.push(row);
    }
    return { seen };
  }, LABELS);
  if (r.error) {
    g.check(`${vname}: the button's label can be set`, false, r.error);
    await ctx.close();
    continue;
  }
  const boxes = new Set(r.seen.flatMap((q) => [q.box, q.pressed]));
  g.check(`${vname}: the big button has one size for every label, pressed or not (${[...boxes].join(", ")})`, boxes.size === 1, r.seen.map((q) => `${q.label}: ${q.box} / pressed ${q.pressed}`));
  g.check(`${vname}: a press still shows (the button goes darker while held)`, r.seen.every((q) => /brightness\(0\.[0-8]/.test(q.pressedLook)), r.seen.map((q) => `${q.label}: ${q.pressedLook}`));
  g.check(`${vname}: no label splits a word across two lines`, r.seen.every((q) => q.split.length === 0), r.seen.filter((q) => q.split.length).map((q) => `${q.label}: ${q.split.join(", ")}`));
  g.check(`${vname}: every label is 14 px or more and fits inside the button`, r.seen.every((q) => q.font >= 14 && !q.wide), r.seen.filter((q) => q.font < 14 || q.wide).map((q) => `${q.label}: ${q.font}px wide=${q.wide}`));
  const shown = (l) => r.seen.find((q) => q.label === l);
  g.check(`${vname}: "~" is the faded button (opacity under 0.5, it reads ACTION), every other label is full strength`, shown("~").opacity < 0.5 && shown("~").text === "ACTION" && r.seen.filter((q) => q.label !== "~").every((q) => q.opacity === 1), r.seen.map((q) => `${q.label}: ${q.opacity}`));
  g.check(`${vname}: the words are the label's own ("!" only makes it pulse)`, r.seen.filter((q) => q.label !== "~").every((q) => q.text === q.label.replace(/^!/, "")), r.seen.map((q) => `${q.label} -> ${q.text}`));
  g.check(`${vname}: no page errors`, errors.length === 0, errors.slice(0, 3));
  await ctx.close();
}
await g.finish("button-size");
