/**
 * Brian 2026-11-28, Snack Quest Chat, his pick B1 (fix 14): a scored "+N" star flies up into the star count and the
 * count ticks up only as it lands; after a top-speed routine the dance says "That's as fast as it goes! Keep
 * dancing for fun." and the green button reads "Keep dancing", which starts another top-speed routine.
 *   node tests/party-dance-stars.mjs
 */
import { join, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const load = (f) => import(pathToFileURL(join(root, "src", "modules", f)).href);
const fails = [];
const check = (label, ok, detail) => {
  console.log(`${ok ? "PASS" : "FAIL"} ${label}${ok || detail === undefined ? "" : " " + JSON.stringify(detail).slice(0, 400)}`);
  ok || fails.push(label);
};
const D = await load("party-dance.js"),
  S = await load("party-dance-stars.js"),
  E = await load("party-dance-end.js");
// a drawing surface that only notes the words it is asked to write
const stub = () => {
  const texts = [];
  const ctx = new Proxy({ texts }, { get: (t, k) => (k in t ? t[k] : k === "fillText" ? (text, x, y) => texts.push({ text, x, y }) : k === "measureText" ? () => ({ width: 10 }) : () => ({ addColorStop() {} })), set: () => true });
  return { ctx, texts };
};
const W = 375,
  H = 812;
const d = D.newDance(1);
d.shown = 100; // the page's count when the dance opened
S.flyStars(d, "hit", "headL", 5);
const a = stub();
const r0 = S.drawDanceStars(a.ctx, W, H, d);
const plus0 = a.texts.find((t) => t.text === "+5");
check("a scored +5 is drawn by its spot, and the count still reads 100", !!plus0 && r0.shown === 100 && a.texts.some((t) => t.text === "★ 100"), [plus0, r0]);
S.tickStars(d, 0.5);
const b = stub();
const r1 = S.drawDanceStars(b.ctx, W, H, d);
const plus1 = b.texts.find((t) => t.text === "+5");
const to = r1.to;
check("half way up: the +5 is nearer the count than it started, and the count has not risen", !!plus1 && Math.hypot(plus1.x - to.x, plus1.y - to.y) < Math.hypot(plus0.x - to.x, plus0.y - to.y) && r1.shown === 100, [plus0, plus1, to]);
S.tickStars(d, 0.6);
const c = stub();
const r2 = S.drawDanceStars(c.ctx, W, H, d);
check("when it lands the count rises by 5 and the +5 is gone", r2.shown === 105 && r2.flying === 0 && !c.texts.some((t) => t.text === "+5") && c.texts.some((t) => t.text === "★ 105"), [r2, c.texts]);
// the routine's bonus flies too, after its short wait
S.flyStars(d, "bonus", 0, 25);
S.tickStars(d, 0.1);
check("the bonus waits a moment, then flies; the count has not risen yet", d.shown === 105 && d.fly.length === 1);
S.tickStars(d, 1.3);
check("the bonus lands: 130", d.shown === 130 && d.fly.length === 0, d.shown);
// top speed
const top = D.DANCE_SPEEDS.length - 1;
check("after a routine below top speed the green button still shows the next speed's word", E.againWords(0) === "Faster!" && E.againWords(1) === "Super fast!" && E.againWords(2) === "Top speed!" && E.topLines(2).length === 0);
check("after a top-speed routine the green button reads \"Keep dancing\"", E.againWords(top) === "Keep dancing", E.againWords(top));
check("after a top-speed routine the line is shown on two rows", E.topLines(top).join(" ") === "That's as fast as it goes! Keep dancing for fun." && E.topLines(top).length === 2, E.topLines(top));
const e = stub();
E.drawDanceEnd(e.ctx, W, H, "", top);
check("the dance's end draws the line and the new button words", e.texts.some((t) => t.text === "Keep dancing") && e.texts.some((t) => t.text === "That's as fast as it goes!") && e.texts.some((t) => t.text === "Keep dancing for fun."), e.texts.map((t) => t.text));
const f = D.newDance(top);
f.over = true;
D.danceAgain(f);
check("pressing it starts another top-speed routine", f.level === top && !f.over && f.i === 0);
if (fails.length) (console.log(`${fails.length} FAILED`), process.exit(1));
console.log("party-dance-stars checks passed");
