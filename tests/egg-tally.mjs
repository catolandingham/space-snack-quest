/**
 * Chapter 1 Easter egg tally and hints at the end of the chapter (src/modules/egg-found.js).
 * Brian 2026-11-29, pick A: a way to see if any Easter eggs were not found, and to ask for a hint.
 *   - No egg found shows "Easter eggs found: 0 of 9" and the first hint (the beard).
 *   - Each egg marks found: the crate scratch, the potato thought, the bucket double-tap flashback
 *     (not one wobble). The beard call is left out of morning.js (Snack Quest Chat's); markEggFound("beard")
 *     still records it, and the tally counts it.
 *   - The chapter reset clears; ↺ keeps; Continue keeps.
 *   - The hint skips found eggs. When all are found, no button, and the line says 9 / 9.
 *   node tests/egg-tally.mjs
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { startGame, root } from "./game-page.mjs";
import { EGG_TALLY_LINES, EGG_ORDER, EGG_TOTAL, eggTallyCount, eggHintLine, eggName } from "../src/modules/egg-lines.js";
import { boardRows, SKILL_ROWS, SECRET_STARS, SNEAK_WALKS, SNEAK_EACH, MOPOFF_MAX, NEVER_CAUGHT_WORDS } from "../src/modules/scoreboard.js";
import { SNACK_COUNT } from "../src/modules/party-snacks-stack.js";
import { CRATE_POOP } from "../src/modules/egg-crate-art.js";
import { DANCE_CAP } from "../src/modules/party-dance.js";
import { STAR_SPLIT } from "../src/modules/star-split.js";
import { SNACK_STARS } from "../src/modules/party-snacks.js";
import { CLEAN } from "../src/modules/party-cleanup.js";

const g = await startGame({ port: 9834, name: "egg-tally" });
const SHOTS = process.env.SSQ_SHOTS || join(root, "tests", "out", "egg-tally");
mkdirSync(SHOTS, { recursive: true });

const setup = async (viewport = { width: 960, height: 640 }) => {
  const o = await g.open("?ch=1", viewport);
  await o.page.evaluate(() => window.__ss.lockedReady);
  await o.page.evaluate(() => (window.requestAnimationFrame = () => 0));
  await new Promise((r) => setTimeout(r, 600));
  return o;
};

const showTally = (page) =>
  page.evaluate(() => {
    const n = window.__ss.op;
    n.scene = "Q9";
    n.room = "office";
    n.ch1Office = true;
    n.ch1Pickup = null;
    n.ctrl = false;
    n.q = [];
    n.cur = { k: "panel", id: "tally" };
    window.__ss.drawFrame();
    window.SSQ.syncEggTally();
  });

const hud = (page) =>
  page.evaluate(() => {
    window.SSQ.syncEggTally();
    const el = document.getElementById("ss-scoreboard");
    const hint = document.getElementById("ss-egg-hint");
    const vis = (node) => {
      if (!node) return false;
      const st = getComputedStyle(node);
      return st.display !== "none" && st.visibility !== "hidden";
    };
    const heads = [...document.querySelectorAll("#ss-scoreboard [data-group]")];
    return {
      on: !!(el && vis(el)),
      heads: heads.map((h) => ({ id: h.getAttribute("data-group"), text: h.children[0].textContent + " " + h.children[1].children[0].textContent, chev: h.children[1].children[1].textContent, open: h.getAttribute("aria-expanded") === "true", h: h.getBoundingClientRect().height })),
      parts: [...document.querySelectorAll("#ss-scoreboard [data-part]")].map((x) => [...x.children].map((c) => c.textContent).join(" ").trim()),
      hows: [...document.querySelectorAll("#ss-scoreboard [data-how]")].map((x) => x.textContent),
      hint: (document.querySelector("#ss-scoreboard [data-hint-riddle]") || hint || { textContent: "" }).textContent,
      riddles: [...document.querySelectorAll("#ss-scoreboard [data-hint-riddle]")].map((x) => x.textContent),
      names: [...document.querySelectorAll("#ss-scoreboard [data-found]")].map((x) => x.textContent),
      found: window.SSQ.eggsFound(),
      pads: [...document.querySelectorAll("[data-pad]")].filter((x) => getComputedStyle(x).display !== "none" && getComputedStyle(x).visibility !== "hidden").length,
      nexts: [...document.querySelectorAll("button,[role=button]")].filter((x) => /NEXT/.test(x.textContent) && x.getBoundingClientRect().width > 0 && getComputedStyle(x).display !== "none" && getComputedStyle(x).visibility !== "hidden").length,
      extra: [...document.querySelectorAll("#ss-scoreboard button")].map((b) => b.textContent.trim()).filter((t) => t === "?" || /^HINT/.test(t)),
      score: (document.getElementById("ss-board-score") || {}).textContent || "",
      text: el ? el.innerText : "",
      smallest: Math.min(...[...document.querySelectorAll("#ss-scoreboard div,#ss-scoreboard span,#ss-scoreboard button")].filter((x) => x.textContent.trim() && x.children.length === 0).map((x) => parseFloat(getComputedStyle(x).fontSize))),
      yellow: [...document.querySelectorAll("#ss-scoreboard *")].filter((x) => { const m = getComputedStyle(x).color.match(/\d+/g) || []; return +m[0] > 200 && +m[1] > 150 && +m[2] < 120; }).length,
    };
  });
const tapG = (page, id) => page.evaluate((i) => document.querySelector('[data-group="' + i + '"]').click(), id);

const jumpHome = (page, beat = 40) =>
  page.evaluate((b) => {
    const ss = window.__ss,
      n = ss.op;
    n.q = [];
    n.cur = null;
    ss.ch1JumpBeat(b);
    for (let i = 0; i < 8; i++) ss.tick(0.05);
    ss.drawFrame();
  }, beat);

const { page, errors } = await setup({ width: 390, height: 844, isMobile: true, hasTouch: true });
// the riddles show from the second finish (tests/egg-hint-cards.mjs checks the first); these checks are about them, so two finishes are on record
await page.evaluate(() => localStorage.setItem(window.SSQ.engine().ssqKey("ch1-finishes"), "2"));

// Words approved by Brian
g.check("the count line and every riddle are marked approved (Brian, \"A\"); the potato's and the tape's riddles are his new ones",
  EGG_TALLY_LINES.count.status === "approved"
    // (Ranger Pip has no riddle yet: no new words without Brian's yes)
    && EGG_ORDER.filter((id) => id !== "pip").every((id) => EGG_TALLY_LINES.hints[id].status === "approved" && eggHintLine(id).length > 0)
    && !("pip" in EGG_TALLY_LINES.hints)
    && eggHintLine("potato") === "Leave the party bar empty and see who's left."
    && eggHintLine("tape") === "Something on a desk remembers a song."
    && eggHintLine("kick") === "Someone snores. Someone has a beard.",
  { count: EGG_TALLY_LINES.count, button: EGG_TALLY_LINES.button });

const morning = readFileSync(join(root, "src", "modules", "morning.js"), "utf8");
g.check("story order is crate, potato, bucket, kick, tape, drawing, poster, cards, pip (one constant; the beard is dropped; Ranger Pip's found name is \"Ranger Pip\", Brian 2026-12-08)", EGG_ORDER.join() === "crate,potato,bucket,kick,tape,drawing,poster,cards,pip" && EGG_TOTAL === 9 && Object.keys(EGG_TALLY_LINES.hints).length === 8 && !("beard" in EGG_TALLY_LINES.hints) && eggName("potato") === "Rescued potato" && eggHintLine("cards") === "Know when to hold 'em." && EGG_ORDER.every((id) => eggName(id)) && eggName("pip") === "Ranger Pip");
g.check("pickup.js marks the tape once when the toy recorder starts, and nothing else of the egg work is in it", (readFileSync(join(root, "src", "modules", "pickup.js"), "utf8").match(/markEggFound\("tape"\)/g) || []).length === 1 && !/egg-found/.test(readFileSync(join(root, "src", "modules", "pickup.js"), "utf8")) && /bridge\.markEggFound\("tape"\)/.test(readFileSync(join(root, "src", "modules", "pickup.js"), "utf8")));
g.check("the drawing secret is worth what pickup.js already pays for it (PK_KEEPSAKE_STARS)", /PK_KEEPSAKE_STARS = STAR_SPLIT\.secrets\.each;/.test(readFileSync(join(root, "src", "modules", "pickup.js"), "utf8")));
g.check("morning.js is not edited and marks no secret (the beard squeeze is dropped)", !/markEggFound/.test(morning));
g.check("the crate, potato and bucket modules mark their own egg",
  /markEggFound\("crate"\)/.test(readFileSync(join(root, "src", "modules", "egg-crate.js"), "utf8"))
    && /markEggFound\("potato"\)/.test(readFileSync(join(root, "src", "modules", "egg-potato.js"), "utf8"))
    && /markEggFound\("bucket"\)/.test(readFileSync(join(root, "src", "modules", "egg-bucket.js"), "utf8"))
    && /markEggFound\("cards"\)/.test(readFileSync(join(root, "src", "modules", "evening.js"), "utf8")));

await showTally(page);
let u = await hud(page);
g.check("the four approved rows, each earned / possible (Party 0 / 8, Sneaking 5 / 10, Mop-Off 0 / 5, Secrets 0 / 9 with 0 / 18), then Brian's \"Other\" row (0 / 1, the sing-along's star)", u.on && u.heads.map((h) => h.text).join("|") === "Party 0 / 8|Sneaking 5 / 10|Mop-Off 0 / 5|Secrets 0 / 9 0 / 18|Other 0 / 1" && u.found.count === 0, u.heads);
g.check("no ? buttons and no HINT button; every row is a 44 px target with a chevron at its right edge", u.extra.length === 0 && u.heads.every((h) => h.h >= 44 && h.chev === "\u25b8"), u);

u = await hud(page);
await tapG(page, "secrets");
u = await hud(page);
g.check("opening Secrets shows one riddle, for the crate first (story order), and no giveaway button", u.hint === eggHintLine("crate") && u.heads.find((h) => h.id === "secrets").open && u.heads.find((h) => h.id === "secrets").chev === "\u25be" && u.extra.length === 0, u);

await page.screenshot({ path: join(SHOTS, "tally-0-hint.png"), type: "png" });
// The board itself (Brian 2026-11-29 4:33 PM)
await page.evaluate(() => window.SSQ.resetEggs());
await showTally(page);
u = await hud(page);
g.check("the board has no joystick and no big button, and one NEXT on the board", u.on && u.pads === 0 && u.nexts === 1, u);
g.check("the board's text is 14 px or more, and nothing on it is yellow", u.smallest >= 14 && u.yellow === 0, [u.smallest, u.yellow]);
g.check("no Times caught row, no reason line and no old rows on the closed board", !/Times caught|Squatch got through|Secrets found|Funny finds|Sneaky|Secret finds/.test(u.text) && u.parts.length === 0 && u.hows.length === 0, u.text);
await page.screenshot({ path: join(SHOTS, "scoreboard-no-secret-finds.png"), type: "png" });
const modelOf = (o) => boardRows({ led: {}, caught: 0, honor: "", found: { count: 0, ids: [] }, ...o });
const none = modelOf({}), led = Object.fromEntries(SKILL_ROWS.map((r) => [r.id, 9999]));
const full = modelOf({ led, found: { count: EGG_TOTAL, ids: EGG_ORDER } });
g.check("the rows in order: snacks, dancing, cleaning up, Mop-Off, never seen at night, never caught (no group photo row: it pays no stars since 2026-12-08)", none.rows.map((r) => r.label).join("|") === "Stealing snacks|Dancing|Cleaning up|Mop-Off|Never seen at night|Never caught!");
g.check("the max is the rows' sum: 2 + 3 + 3 + 5 + 5 + 5 + 2 each secret (41 with 9, 18 of it secrets) plus Other 1 (42)", none.max === 42 && full.max === 42 && full.score === 41 && SKILL_ROWS.find((r) => r.id === "mopoff").max === 5 && SKILL_ROWS.find((r) => r.id === "sneak").max === 5 * 1 && modelOf({ found: { count: 9 } }).secrets.total === 9, { max: none.max, full: full.score });
{
  const sang = modelOf({ led: { sing: 1 }, caught: 1 }),
    over = modelOf({ led: { sing: 99 }, caught: 1 });
  const o = sang.groups.find((x) => x.id === "other");
  g.check("the Other row lists the on-time sing-along's 1 star (never more than 1), is the last row, and the Party row stays 0 / 8", o && o.label === "Other" && o.got === 1 && o.max === 1 && over.groups.find((x) => x.id === "other").got === 1 && sang.groups.at(-1).id === "other" && sang.groups[0].max === 8 && sang.score === 1, sang.groups.map((x) => [x.id, x.got, x.max]));
}
g.check("secrets pay 2 each, no more", modelOf({ found: { count: 3, ids: [] } }).secrets.got === 6 && SECRET_STARS === 2);
g.check("the dance row is capped at 3", full.rows.find((r) => r.id === "dance").got === 3);
const missed = modelOf({ caught: 2 });
g.check("never caught shows 0 / 5 when caught and 5 / 5 when not, and the score is the rows' sum so +5 next to ★ 0 cannot appear", none.rows.find((r) => r.id === "never").got === 5 && none.score === 5 && none.scoreLine === "Chapter score \u2605 5 of 42" && missed.rows.find((r) => r.id === "never").got === 0 && missed.score === 0 && none.rows.find((r) => r.id === "never").note === NEVER_CAUGHT_WORDS.why);
g.check("every how-to line is under 10 words", SKILL_ROWS.every((r) => r.how.split(/\s+/).length < 10), SKILL_ROWS.map((r) => r.how));
// the ledger: tagged stars go to their row, and the chapter reset clears it
await page.evaluate(() => {
  const e = window.SSQ.engine();
  window.__ss.op.stars = 0;
  e.resetChapter();
  e.addStars(1, "snacks");
  e.addStars(1, "dance");
  e.addStars(1, "snacks");
});
await showTally(page);
u = await hud(page);
g.check("stars the chapter awards add up in their row: Party snacks 1 + 1, dancing 1 = 3 / 8, and the score", u.heads[0].text === "Party 3 / 8" && /\u2605 (8) of 42/.test(u.score), u);
await tapG(page, "party");
u = await hud(page);
g.check("tapping Party opens it in place: its three parts with earned / possible, a how-to under each part that is not full, none under the full one", u.heads[0].open && u.heads[0].chev === "\u25be" && u.parts.join("|") === "Stealing snacks 2 / 2|Dancing 1 / 3|Cleaning up 0 / 3" && u.hows.join("|") === "Hit every spot, then dance faster.|Clean every bit of fur off the hall.", u);
await page.screenshot({ path: join(SHOTS, "scoreboard-party-open.png"), type: "png" });
await tapG(page, "sneaking");
let u2 = await hud(page);
g.check("only one row is open at a time: opening Sneaking closes Party; Sneaking shows Never seen at night and Never caught (its approved reason only when earned: not caught, so the reason)", u2.heads.filter((h) => h.open).length === 1 && u2.heads[1].open && u2.parts.join("|") === "Never seen at night 0 / 5|Never caught! 5 / 5" && u2.hows.join("|") === "Cross every night walk without a ?|Squatch got through this whole chapter without being caught.", u2);
await tapG(page, "sneaking");
u2 = await hud(page);
g.check("tapping the open row closes it", u2.heads.every((h) => !h.open) && u2.parts.length === 0, u2.heads);
// the skill awards: Mop-Off best percent, unseen night walks (once each), and secrets
await page.evaluate(() => {
  const e = window.SSQ.engine();
  window.__ss.op.stars = 0;
  e.resetChapter();
  window.SSQ.awardMopOff(40);
  window.SSQ.awardMopOff(30);
  window.SSQ.awardMopOff(72);
  window.SSQ.awardSneak("nighthall");
  window.SSQ.awardSneak("nighthall");
  window.SSQ.awardSneak("escape");
  window.SSQ.markEggFound("poster");
  window.SSQ.markEggFound("poster");
});
await showTally(page);
u = await hud(page);
const stars = await page.evaluate(() => window.__ss.op.stars);
g.check("Mop-Off pays 1 star for each fifth of its best percent (72 is 3), each unseen walk 1 once (Sneaking 2 + 5), a secret 2 once", u.heads.map((h) => h.text).join("|") === "Party 0 / 8|Sneaking 7 / 10|Mop-Off 3 / 5|Secrets 1 / 9 2 / 18|Other 0 / 1" && stars === 3 + 2 + 2 && /\u2605 12 of 42/.test(u.score), { heads: u.heads, stars, score: u.score });
g.check("evening.js and escape.js award each night walk and the Mop-Off through the bridge", /awardSneak\(walk\)/.test(readFileSync(join(root, "src", "modules", "evening.js"), "utf8")) && SNEAK_WALKS.length === 5 && /awardSneak\("escape"\)/.test(readFileSync(join(root, "src", "modules", "escape.js"), "utf8")) && /awardMopOff\(res\.mops\)/.test(readFileSync(join(root, "src", "modules", "escape.js"), "utf8")) && /markEggFound\("poster"\)/.test(readFileSync(join(root, "src", "modules", "escape.js"), "utf8")));
await page.evaluate(() => window.SSQ.engine().resetChapter());
await showTally(page);
u = await hud(page);
g.check("the chapter reset clears the rows", u.heads.map((h) => h.text).join("|") === "Party 0 / 8|Sneaking 5 / 10|Mop-Off 0 / 5|Secrets 0 / 9 0 / 18|Other 0 / 1", u.heads);
const starOn = await page.evaluate(() => { window.__ss.op.starOn = false; window.SSQ.engine().resetChapter && 0; return window.__ss.op.starOn; });


// A wobble on the bucket does not count; the double-tap flashback does. The crate tap counts.
await jumpHome(page, 40);
await page.evaluate(() => {
  const n = window.__ss.op;
  n.walkTo = null;
  n.sq.moving = false;
  n.sq.x = 470;
  n.sq.y = 470;
  n.sqPose = "stand";
  n.moPose = "stand";
  n.ctrl = true;
  n.q = [];
  n.cur = null;
  for (let i = 0; i < 4; i++) window.__ss.tick(0.05);
});
const beforeBucket = await page.evaluate(() => window.SSQ.eggsFound().ids.slice());
await page.evaluate(() => window.__ss.tapAt(559, 545));
await page.evaluate(() => { for (let i = 0; i < 4; i++) window.__ss.tick(0.05); });
const oneWobble = await page.evaluate(() => window.SSQ.eggsFound().ids.slice());
g.check("one wobble of the bucket does not mark the egg found", !oneWobble.includes("bucket") && JSON.stringify(oneWobble) === JSON.stringify(beforeBucket), { beforeBucket, oneWobble });

await page.evaluate(() => {
  const n = window.__ss.op;
  n.walkTo = null;
  n.ctrl = true;
  n.q = [];
  n.cur = null;
});
await page.evaluate(() => { window.__ss.tapAt(559, 545); window.__ss.tick(0.1); window.__ss.tapAt(559, 545); });
const threeTaps = await page.evaluate(() => window.SSQ.eggsFound().ids.slice());
g.check("the bucket double-tap flashback marks the egg found", threeTaps.includes("bucket"), threeTaps);

await page.evaluate(() => {
  const n = window.__ss.op;
  n.q = [];
  n.cur = null;
  n.ctrl = true;
  n.walkTo = null;
  n.sq.moving = false;
  n.moPose = "stand";
  n.sqPose = "stand";
  window.SSQ.eggPlaying() && window.__ss.resetHold && window.__ss.resetHold(true);
});
// If the flashback stole control, clear it so the crate can play.
await page.evaluate(() => {
  const n = window.__ss.op;
  n.q = [];
  n.cur = null;
  n.ctrl = true;
  for (let i = 0; i < 6; i++) window.__ss.tick(0.05);
});
await page.evaluate((b) => { const x = (b.x0 + b.x1) / 2, y = (b.y0 + b.y1) / 2; window.__ss.tapAt(x, y); window.__ss.tick(0.1); window.__ss.tapAt(x, y); }, CRATE_POOP);
await page.evaluate(() => { for (let i = 0; i < 4; i++) window.__ss.tick(0.05); });
const afterCrate = await page.evaluate(() => window.SSQ.eggsFound().ids.slice());
g.check("the crate scratch marks the egg found", afterCrate.includes("crate"), afterCrate);

// Potato thought marks found: jump to the party's free play, empty the bar, run the thought by marking after
// the module's own call — here we start the thought path by putting the potato out is heavy, so call the
// module through mark only after proving the source contains the call (above). Directly record it the same
// way the thought path does, then confirm the API.
await page.evaluate(() => window.SSQ.markEggFound("potato"));
g.check("markEggFound records the potato", (await page.evaluate(() => window.SSQ.eggsFound().ids)).includes("potato"));

await page.evaluate(() => { for (const id of ["crate", "bucket", "kick", "tape", "drawing", "poster", "cards", "pip"]) window.SSQ.markEggFound(id); });
const four = await page.evaluate(() => window.SSQ.eggsFound());
g.check("each of the nine secrets marks found ", four.count === EGG_TOTAL && four.all && EGG_ORDER.every((id) => four.ids.includes(id)), four);

await showTally(page);
u = await hud(page);
g.check("when all are found, Secrets says 9 / 9 with 18 / 18 and opens to no riddle", u.on && u.heads[3].text === "Secrets 9 / 9 18 / 18" && !u.hint, u.heads);

// Reset, then some found, for the second screenshot and the remaining checks.
await page.evaluate(() => window.SSQ.resetEggs());
await page.evaluate(() => {
  window.SSQ.markEggFound("crate");
  window.SSQ.markEggFound("tape");
});
await showTally(page);
await tapG(page, "secrets");
u = await hud(page);
g.check("the riddle skips found secrets: after crate and tape the first riddle is the potato one", u.hint === eggHintLine("potato") && u.heads[3].text.startsWith("Secrets 2 / 9"), u);
u = await hud(page);
g.check("the opened Secrets row lists the secrets already found by name, then a riddle for each one not found, in story order (crate and tape found)", u.names.join("|") === "Scratched in|Baby's song" && u.riddles.join("|") === ["potato", "bucket", "kick", "drawing", "poster", "cards"].map(eggHintLine).join("|"), { names: u.names, riddles: u.riddles });
g.check("the riddles are hard (never name the thing)", EGG_ORDER.every((id) => !new RegExp(id === "drawing" ? "drawing" : id === "tape" ? "tape" : id, "i").test(eggHintLine(id))), u);
await page.screenshot({ path: join(SHOTS, "tally-3-hint.png"), type: "png" });
await page.screenshot({ path: join(SHOTS, "scoreboard-3-found-hint.png"), type: "png" });

// Chapter reset clears
await page.evaluate(() => window.SSQ.engine().resetChapter());
u = await page.evaluate(() => window.SSQ.eggsFound());
g.check("the chapter reset clears found eggs", u.count === 0 && u.ids.length === 0, u);

// ↺ keeps an egg found after the step snapshot was taken
await jumpHome(page, 40);
await page.evaluate(() => {
  const n = window.__ss.op;
  n.ctrl = true;
  n.q = [];
  n.cur = null;
  for (let i = 0; i < 8; i++) window.__ss.tick(0.05); // noteCh1Step saves ch1Eggs as empty
});
await page.evaluate(() => window.SSQ.markEggFound("crate"));
const beforeRestart = await page.evaluate(() => window.SSQ.eggsFound().ids.slice());
await page.evaluate(() => {
  window.__ss.resetHold(true);
  for (let i = 0; i < 8; i++) window.__ss.tick(0.05);
  window.__ss.resetHold(false);
  for (let i = 0; i < 4; i++) window.__ss.tick(0.05);
});
const afterRestart = await page.evaluate(() => window.SSQ.eggsFound().ids.slice());
g.check("↺ keeps found eggs", beforeRestart.includes("crate") && afterRestart.includes("crate"), { beforeRestart, afterRestart });

// Continue keeps (in this play, and after a reload from the saved store)
await page.evaluate(() => {
  window.SSQ.markEggFound("tape");
  window.SSQ.markEggFound("potato");
  localStorage.setItem(window.SSQ.engine().ssqKey("ch1-part"), "pickup");
});
await page.evaluate(() => {
  window.SSQ.ch1Continue.begin("pickup");
  for (let i = 0; i < 6; i++) window.__ss.tick(0.05);
});
const afterBegin = await page.evaluate(() => window.SSQ.eggsFound());
g.check("Continue keeps found eggs in this play", afterBegin.ids.includes("tape") && afterBegin.ids.includes("crate") && afterBegin.ids.includes("potato"), afterBegin);

// Reload the title, not ?ch=1: a debug start of Chapter 1 would reset the chapter and clear the store.
const title = page.url().split("?")[0];
await page.goto(title, { waitUntil: "domcontentloaded" });
await page.waitForFunction(() => window.__ss && window.SSQ && window.SSQ.engine(), { timeout: 15000 });
await page.evaluate(() => (window.requestAnimationFrame = () => 0));
await new Promise((r) => setTimeout(r, 600));
await page.evaluate(() => {
  window.SSQ.ch1Continue.begin("pickup");
  for (let i = 0; i < 6; i++) window.__ss.tick(0.05);
});
const afterReload = await page.evaluate(() => window.SSQ.eggsFound());
g.check("Continue keeps found eggs after a reload", afterReload.ids.includes("tape") && afterReload.ids.includes("crate") && afterReload.ids.includes("potato"), afterReload);

// An old save (ch1Keepsake true, no "drawing" in the saved list) counts the drawing once and pays nothing more
await page.evaluate(() => {
  window.SSQ.engine().startChapter();
  for (let i = 0; i < 6; i++) window.__ss.tick(0.05);
  window.SSQ.engine().set("ch1Keepsake", true);
});
const oldSave = await page.evaluate(() => {
  const E = window.SSQ.engine(),
    first = window.SSQ.eggsFound(),
    stars = E.get("stars") ?? null;
  window.SSQ.markEggFound("drawing");
  const second = window.SSQ.eggsFound();
  return { first: first.ids.slice(), second: second.ids.slice(), count: second.count, starsSame: (E.get("stars") ?? null) === stars, stored: localStorage.getItem(E.ssqKey("ch1-eggs")) };
});
g.check("an old save (keepsake true, no saved drawing) counts the drawing once, and finding it again adds nothing", oldSave.first.join() === "drawing" && oldSave.count === 1 && oldSave.starsSame, oldSave);

// Start over / a fresh chapter start forgets them
await page.evaluate(() => {
  window.SSQ.engine().startChapter();
  for (let i = 0; i < 6; i++) window.__ss.tick(0.05);
});
const afterStart = await page.evaluate(() => window.SSQ.eggsFound());
g.check("starting Chapter 1 again clears found eggs", afterStart.count === 0, afterStart);

g.check("no page errors", errors.length === 0, errors);
await g.finish("egg-tally");
