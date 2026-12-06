/**
 * Fix 43 (round 9; Brian 2026-11-28, his pick "1) for costume": "otherwise kid gets confused why he can't put on
 * costumes later on in the game"). After the TV story, before the bedtime story: the costume lies in a heap by Mops; he
 * takes it in his mouth, walks to the crate bed, tosses it onto the closet top, says "No more costumes. Ever." (waits
 * for NEXT) and walks back; then the bedtime story starts as before. From then on the hat pokes over the closet top,
 * Day 2 too, and nothing at the closet offers a costume piece.
 *   node tests/costume-away.mjs     (STILLS=<dir> also writes two stills)
 */
import { startGame } from "./game-page.mjs";

const g = await startGame({ port: 9971, name: "costume-away" });
const { page } = await g.open("?ch=1", { width: 375, height: 812, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
await page.evaluate(() => window.__ss.lockedReady);
const shot = async (name) => process.env.STILLS && page.screenshot({ path: `${process.env.STILLS}/${name}.jpg`, type: "jpeg", quality: 70 });

// The party's outfit as the kid chose it (the hat lost in the hall: fix 6's hat is in the pile too), then beat 20.
const tv = await page.evaluate(() => {
  const n = window.__ss.op,
    ss = window.__ss;
  n.ch1PartyNow = { scene: "done", outfit: { head: "tophat", face: "shades", body: "shirt", legs: "" } };
  n.q = [];
  n.cur = null;
  window.SSQ.engine().tvStory();
  for (let i = 0; i < 400; i++) {
    ss.tick(0.05);
    const c = n.cur;
    if (c && c.k === "card" && c.text === "Now") return true;
    c && ["card", "cutaway", "bub", "panel"].includes(c.k) && ((n.bt = 1), ss.opTap());
  }
  return false;
});
g.check("the TV story plays to its Now card", tv);

const run = await page.evaluate(() => {
  const ss = window.__ss,
    n = ss.op,
    away = window.SSQ.beat("ch1-costume-away"),
    bed = window.SSQ.beat("ch1-bedtime-story"),
    out = { phases: [], line: "", lineWho: "", held: false, top: null, mopsBack: null, bedPhase: "", awayAfter: false, toppedBeforeLine: false };
  (n.bt = 1), ss.opTap();
  // (2026-12-04, src/modules/hall-jokes.js: the TV story's two Hypo-Alien-Genic bubbles come right after the Now card, before Mops's costume line; tapped through here, checked in tests/hall-jokes.mjs)
  for (let k = 0, gone = 0; k < 400 && gone < 2; k++) {
    ss.tick(0.05);
    if (n.cur && n.cur.k === "bub" && /^(Why can YOUR hair be here\?|Goat hair\. Hypo-Alien-Genic\.)$/.test(n.cur.b.text)) (gone++, (n.bt = 1), ss.opTap());
  }
  for (let i = 0; i < 1200; i++) {
    ss.tick(0.05);
    i % 4 === 0 && ss.drawFrame();
    const d = away.debug(),
      c = n.cur;
    d.phase && out.phases[out.phases.length - 1] !== d.phase && out.phases.push(d.phase);
    if (c && c.k === "bub" && !out.line) {
      out.line = (c.b && c.b.text) || c.text || "";
      out.lineWho = (c.b && c.b.who) || "";
      out.toppedBeforeLine = d.phase === "top";
      ss.drawFrame();
      out.top = away.debug().top;
      // it waits for NEXT
      for (let k = 0; k < 120; k++) ss.tick(0.05);
      out.held = n.cur === c;
      return out;
    }
  }
  return out;
});
g.check("Mops bites the heap, carries it, tosses it, and it lands on the closet top (in that order)", JSON.stringify(run.phases) === JSON.stringify(["floor", "bite", "carry", "toss", "top"]), JSON.stringify(run.phases));
g.check("then Mops says, word for word: No more costumes. Ever.", run.line === "No more costumes. Ever." && run.toppedBeforeLine, JSON.stringify(run));
g.check("the line waits for NEXT", run.held);
g.check("the pile is drawn on the closet top, the hat on top, with every chosen piece (the lost hat too)", !!run.top && run.top.pile[run.top.pile.length - 1] === "tophat" && ["shades", "shirt", "tophat"].every((p) => run.top.pile.includes(p)), JSON.stringify(run.top));
await shot("43-closet-top-day1");

const after = await page.evaluate(() => {
  const ss = window.__ss,
    n = ss.op,
    away = window.SSQ.beat("ch1-costume-away"),
    bed = window.SSQ.beat("ch1-bedtime-story");
  (n.bt = 1), ss.opTap();
  let mopsBack = null;
  for (let i = 0; i < 600 && !(bed.debug().phase === "walk"); i++) ss.tick(0.05);
  mopsBack = { x: Math.round(n.mo.x), y: Math.round(n.mo.y) };
  return { bedPhase: bed.debug().phase, mopsBack, away: away.debug().away, steps: away.debug().steps };
});
g.check("Mops walks back to where the bedtime story starts him, and the bedtime story begins", after.bedPhase === "walk" && Math.abs(after.mopsBack.x - 790) < 3 && Math.abs(after.mopsBack.y - 560) < 3, JSON.stringify(after));
g.check("the costume stays put away (ch1PartyNow.away)", after.away && after.steps.includes("back"));

// Day 2 at home: the hat over the taller closet's top; no costume piece on him or offered anywhere at the closet.
await page.goto(page.url().replace(/\?.*$/, "") + "?beat=day2", { waitUntil: "load" });
await page.evaluate(() => window.__ss.lockedReady);
const day2 = await page.evaluate(() => {
  const ss = window.__ss,
    n = ss.op,
    away = window.SSQ.beat("ch1-costume-away");
  for (let i = 0; i < 40; i++) ss.tick(0.05);
  ss.drawFrame();
  const spots = (window.SSQ.spotsNow ? window.SSQ.spotsNow() : []) || [];
  const words = [...document.querySelectorAll("button, #ss-chip")].map((b) => b.textContent).join(" | ");
  return { top: away.debug().top, day2: !!n.ch1Day2, costumeOn: !!n.costumeOn, words, room: window.SSQ.engine().room() };
});
g.check("Day 2: the hat pokes over the taller closet's top", day2.day2 && day2.room === "closet" && !!day2.top && day2.top.y < 120 && day2.top.pile.includes("tophat"), JSON.stringify(day2.top));
g.check("Day 2: no costume on him and no costume piece offered", !day2.costumeOn && !/costume|DRESS|PUT ON|hat\b/i.test(day2.words), day2.words);
await shot("43-closet-top-day2");

await g.finish("costume-away");
