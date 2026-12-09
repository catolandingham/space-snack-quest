/**
 * The round 9 line review, approved by Brian on 2026-11-28 ("All as suggested", Snack Quest Chat): the word swaps, the
 * lines split into two or three bubbles (same words), the LOCKUP card's cause on two lines, "mops-know" out of the
 * fight, and his crayon Guardians in a thought bubble while he asks "And why can't the Guardians and I be together?".
 * Six of its swaps were put back to Brian's own words on 2026-11-30 (RESTORED below): the batch never showed him the old words.
 *   node tests/line-review-fixes.mjs
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { startGame, sleep, root } from "./game-page.mjs";

const M = (f) => join(root, "src", "modules", f);
const src = (f) => readFileSync(M(f), "utf8");
const mod = (f) => import(pathToFileURL(M(f)).href);
const g = await startGame({ port: 9871, name: "line-review-fixes" });

// ---------- the words, in the lines files ----------
const find = (list, id) => list.find((l) => l.id === id) || {};
const { PARTY_LINES } = await mod("party-lines.js");
const { EVENING_LINES } = await mod("evening-lines.js");
const { BAY_LINES } = await mod("loading-bay-lines.js");
const { HOME_MORNING_LINES } = await mod("home-morning-lines.js");
const { ESCAPE_LINES } = await mod("escape-lines.js");
const { PICKUP_LINES } = await mod("pickup-lines.js");
const { LUNCH_LINES } = await mod("lunch-sneak-lines.js");
const { bedLine } = await mod("bedtime-story-lines.js");
const { SNACK } = await mod("snack-name.js");
const WANT = [
  [PARTY_LINES, "isfred-hello", "Let's give a big hello"],
  [PARTY_LINES, "isfred-hello-2", "to our friends from Bleep-Bloop Robotics!"],
  [PARTY_LINES, "isfred-helpers", "Soon their helper robots will be here."],
  [PARTY_LINES, "isfred-helpers-2", "They'll do the janitor work."],
  [EVENING_LINES, "sq-floors", "These floors won't mop themselves..."],
  [BAY_LINES, "robot-copies", "Left one of the copies in the office."],
  [BAY_LINES, "robot-copies-2", "What do I do with the other two?"],
  [BAY_LINES, "mops-manager", "Quick! Someone's coming!"],
  [BAY_LINES, "isfred-attraction", "He's why the tourists come here."],
  [HOME_MORNING_LINES, "pa-morning", "Good morning, Stormtop!"],
  [HOME_MORNING_LINES, "pa-morning-2", "Ganitor Mops to the party hall."],
  [HOME_MORNING_LINES, "pa-morning-3", "The new robot janitors arrive today!"],
  [ESCAPE_LINES, "robot-efficient", "WE ARE MUCH FASTER."],
  [ESCAPE_LINES, "robot-hq", "THE BOSSES ONLY COUNT FAST."],
  [ESCAPE_LINES, "robot-order", "The bosses got the order form."],
  [ESCAPE_LINES, "button-stubs", "LOOK · papers"],
  [ESCAPE_LINES, "chip-slip-take", "Mops: take the pink slip"],
  [PICKUP_LINES, "button-push", "PUSH · crate"],
  [PICKUP_LINES, "mops-delicious", "Tastes like a rule."],
];
const wrong = WANT.filter(([list, id, text]) => find(list, id).text !== text || find(list, id).status !== "approved" || !/All as suggested/.test(find(list, id).source || "")).map(([, id]) => id);
g.check("every approved word swap and split is in its lines file, approved, with the line review as its source", wrong.length === 0, wrong);
// Brian's own words, put back 2026-11-30 after the batch rewrote them ("All as suggested" never showed him the old words).
// A line approved in his own words is never rewritten in a batch review (CLAUDE.md, Conventions).
const RESTORED = [
  [PARTY_LINES, "banner-1", "ROBOTICS DELEGATION!"],
  [PARTY_LINES, "sq-juke", "I gotta juke this fool."],
  [PARTY_LINES, "mops-wookiee", "Sure. I'm hiding a Wookiee in here."],
  [PARTY_LINES, "guard-poker", "You coming to poker night?"],
  [PARTY_LINES, "mops-thumbs", "You know I don't have opposable thumbs."],
  [LUNCH_LINES, "mops-one-snack", "...you know the rule, grab one snack."],
];
// (mops-one-snack went with the Day 2 snack, N9, Brian 2026-12-04: "What if we just dropped getting snack on day 2
// enitrely?": it is marked removed, its words and its restored source kept)
const goneN9 = (list, id) => id === "mops-one-snack" && find(list, id).status === "removed" && /N9/.test(find(list, id).source || "");
const unrestored = RESTORED.filter(([list, id, text]) => find(list, id).text !== text || (find(list, id).status !== "approved" && !goneN9(list, id)) || !/^Brian's own words \(.+\), restored 2026-11-30($|; removed: Brian 2026-12-04 \(N9\))/.test(find(list, id).source || "")).map(([, id]) => id);
g.check("the six lines the batch rewrote are Brian's own words again, approved, source \"Brian's own words (date), restored 2026-11-30\"", unrestored.length === 0, unrestored);
g.check("the batch's old-to-new rewrites of those words are gone (no thumbs-to-cards, no hairy guy, no card-night invite, no dodge, no ROBOT VISITORS)", !RESTORED.some(([list, id]) => /hold the cards|big hairy|card night|dodge this guy|ROBOT VISITORS|That's the rule/.test(find(list, id).text)));
g.check("the bedtime snack line is two bubbles, same words", bedLine("mops-moon-pie") === `You came to me in a ${SNACK.name} crate.` && bedLine("mops-moon-pie-2") === `You've loved ${SNACK.name} ever since.`);
g.check("mops-know is out of the fight (removed in the evening's lines, not said in evening.js)", find(EVENING_LINES, "mops-know").status === "removed" && !/eveningWords\("mops-know"\)/.test(src("evening.js")));
g.check("the fight keeps \"You're one of a kind. Like me.\"", find(EVENING_LINES, "mops-one-kind").text === "You're one of a kind. Like me." && /eveningWords\("mops-one-kind"\)/.test(src("evening.js")));
g.check("kept as is: Mops's \"Floating in space! It's our favorite song!\"", /Floating in space! It's our favorite song!/.test(src("morning-lines.js")));

// ---------- each split is said bubble after bubble ----------
const inOrder = (f, ids) => {
  const s = src(f),
    at = ids.map((id) => s.indexOf(`"${id}")`));
  return at.every((a, i) => a > 0 && (i === 0 || a > at[i - 1]));
};
g.check("Isfred's two lines are each said as two bubbles (party.js)", inOrder("party.js", ["isfred-hello", "isfred-hello-2", "isfred-helpers", "isfred-helpers-2"]));
g.check("the robot's copies line is two bubbles (loading-bay.js)", inOrder("loading-bay.js", ["robot-copies", "robot-copies-2"]));
g.check("the bedtime snack line is two bubbles (bedtime-story.js)", inOrder("bedtime-story.js", ["mops-moon-pie", "mops-moon-pie-2"]));
g.check("the morning PA is three bubbles (home-morning.js)", inOrder("home-morning.js", ["pa-morning", "pa-morning-2", "pa-morning-3"]));

// ---------- the LOCKUP card (Brian 2026-11-29, "good, but let's reduce down number of words in jail scene", his pick A): "LOCKUP", one line "{who} saw him." ----------
{
  const { page, errors } = await g.open("?beat=party:P8c", { width: 375, height: 812, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
  await sleep(1200);
  const cause = "A robot saw him.";
  const got = await page.evaluate(async (cause) => {
    window.requestAnimationFrame = () => 0;
    window.SSQ.engine().catchSquatch(cause);
    const ss = window.__ss;
    const fill = CanvasRenderingContext2D.prototype.fillText,
      seen = [];
    CanvasRenderingContext2D.prototype.fillText = function (t, x, y, ...r) {
      seen.push({ t: String(t), y: Math.round(y) });
      return fill.call(this, t, x, y, ...r);
    };
    for (let i = 0; i < 40 && !(ss.op.cur && ss.op.cur.k === "card"); i++) ss.tick(0.05);
    ss.drawFrame();
    CanvasRenderingContext2D.prototype.fillText = fill;
    return { card: ss.op.cur && ss.op.cur.k, seen };
  }, cause);
  const texts = got.seen.map((q) => q.t);
  g.check("the LOCKUP card shows \"LOCKUP\" and one line, \"A robot saw him.\": no \"Security caught him.\", no \"Holding pen\" subtitle, no \"This part starts over.\"", got.card === "card" && texts.includes("LOCKUP") && texts.includes(cause) && !texts.some((t) => /Security caught him|Holding pen|starts over/.test(t)), { card: got.card, texts: texts.slice(0, 14) });
  g.check("the card code no longer carries the where, the restart line or the Holding pen subtitle", !/Holding pen|LOCKUP_RESTART|cd\.restart/.test(readFileSync(join(root, "src", "game", "60-frame-draw.js"), "utf8") + readFileSync(join(root, "src", "game", "25-capture.js"), "utf8")));
  g.check("no page errors (the card)", errors.length === 0, errors);
  await page.close();
}

// ---------- the crayon Guardians thought while he asks why they can't be together ----------
{
  const { page, errors } = await g.open("?beat=party:P8c", { width: 375, height: 812, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
  await sleep(1400);
  const ASK = PARTY_LINES.find((l) => l.id === "sq-why-guardians").text;
  // (P8c opens at home with the party on; his question is put up as his bubble, as party-talk.js says it)
  const q0 = await page.evaluate(() => ({ room: window.__ss.op.room, th: window.SSQ.beat("ch1-party").bubbleThings() }));
  const before = q0.th.length ? q0 : null;
  await page.evaluate((ASK) => {
    const e = window.SSQ.engine();
    e.queue([e.say("sq", ASK)]);
  }, ASK);
  await sleep(500);
  const found = await page.evaluate((ASK) => {
    const c = window.__ss.op.cur;
    return c && c.b && c.b.text === ASK ? { th: window.SSQ.beat("ch1-party").bubbleThings(), bubble: window.__ss.lastBubble ? { ...window.__ss.lastBubble } : null } : null;
  }, ASK);
  g.check("the talk at home says his question (party-talk.js)", /h\.say\("sq", "sq-why-guardians"\)/.test(src("party-talk.js")));
  g.check("his question shows as his bubble at home", !!found);
  const box = found && found.th[0],
    bub = found && found.bubble;
  g.check("his crayon Guardians show in a thought bubble while he asks it", !!box && box.x1 - box.x0 > 100, found);
  const overlap = box && bub && !(bub.x + bub.w <= box.x0 || bub.x >= box.x1 || bub.y + bub.h <= box.y0 || bub.y >= box.y1);
  g.check("his speech bubble keeps off the thought bubble", !!bub && !overlap, { box, bub });
  g.check("no thought bubble before his question", before === null, before);
  // and it is gone with the line
  await page.evaluate(() => window.__ss.opTap());
  await sleep(300);
  const after = await page.evaluate(() => window.SSQ.beat("ch1-party").bubbleThings());
  g.check("the thought goes with the line", after.length === 0, after);
  g.check("no page errors (the talk)", errors.length === 0, errors);
  await page.close();
}
await g.finish("line-review-fixes");
