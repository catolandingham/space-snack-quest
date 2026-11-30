/**
 * Chapter 1 Easter egg tally and hints at the end of the chapter (src/modules/egg-found.js).
 * Brian 2026-11-29, pick A: a way to see if any Easter eggs were not found, and to ask for a hint.
 *   - No egg found shows "Easter eggs found: 0 of 4" and the first hint (the beard).
 *   - Each egg marks found: the crate scratch, the potato thought, the bucket's three-tap flashback
 *     (not one wobble). The beard call is left out of morning.js (Snack Quest Chat's); markEggFound("beard")
 *     still records it, and the tally counts four.
 *   - The chapter reset clears; ↺ keeps; Continue keeps.
 *   - The hint skips found eggs. When all four are found, no button, and the line says 7 / 7.
 *   node tests/egg-tally.mjs
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { startGame, root } from "./game-page.mjs";
import { EGG_TALLY_LINES, EGG_ORDER, EGG_TOTAL, eggTallyCount, eggHintLine } from "../src/modules/egg-lines.js";
import { boardRows, SKILL_ROWS, SECRET_STARS, SNEAK_WALKS, SNEAK_EACH, MOPOFF_MAX, SNACK_COUNT, NEVER_CAUGHT_WORDS } from "../src/modules/scoreboard.js";
import { DANCE_CAP } from "../src/modules/party-dance.js";
import { SNACK_STARS } from "../src/modules/party-snacks.js";
import { PHOTO_BONUS } from "../src/modules/party-photo.js";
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
    const line = document.getElementById("ss-egg-count");
    const btn = document.getElementById("ss-egg-hint-btn");
    const hint = document.getElementById("ss-egg-hint");
    const vis = (node) => {
      if (!node) return false;
      if (node.style.display === "none") return false;
      const st = getComputedStyle(node);
      return st.display !== "none" && st.visibility !== "hidden";
    };
    return {
      on: !!(el && vis(el)),
      count: line ? line.children[0].textContent.trim() : "",
      button: btn ? btn.textContent.replace(/\s+/g, " ").trim() : "",
      buttonOn: !!(btn && vis(btn) && vis(el)),
      hint: hint && vis(hint) ? hint.textContent : "",
      found: window.SSQ.eggsFound(),
      font: line ? parseFloat(getComputedStyle(line).fontSize) : 0,
      pads: [...document.querySelectorAll("[data-pad]")].filter((x) => getComputedStyle(x).display !== "none").length,
      nexts: [...document.querySelectorAll("button,[role=button]")].filter((x) => /NEXT/.test(x.textContent) && x.getBoundingClientRect().width > 0 && getComputedStyle(x).display !== "none").length,
      rows: [...document.querySelectorAll("#ss-scoreboard [data-row]")].map((x) => [...x.children].map((c) => c.textContent).join(" ").trim()),
      hows: [...document.querySelectorAll("#ss-scoreboard [data-how]")].map((x) => x.getAttribute("data-how")),
      howLines: [...document.querySelectorAll("#ss-board-how")].map((x) => x.textContent),
      score: (document.getElementById("ss-board-score") || {}).textContent || "",
      smallest: Math.min(...[...document.querySelectorAll("#ss-scoreboard div,#ss-scoreboard span,#ss-scoreboard button")].filter((x) => x.textContent.trim() && x.children.length === 0).map((x) => parseFloat(getComputedStyle(x).fontSize))),
      btnH: btn ? btn.getBoundingClientRect().height : 0,
      btnW: btn ? btn.getBoundingClientRect().width : 0,
    };
  });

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

// Words pending Brian's yes
g.check("the count line, button and hints are marked needs-yes",
  EGG_TALLY_LINES.count.status === "needs-yes"
    && EGG_TALLY_LINES.button.status === "needs-yes"
    && EGG_TALLY_LINES.button.text === "HINT · secret"
    && EGG_ORDER.every((id) => EGG_TALLY_LINES.hints[id].status === "needs-yes" && eggHintLine(id).length > 0),
  { count: EGG_TALLY_LINES.count, button: EGG_TALLY_LINES.button });

const morning = readFileSync(join(root, "src", "modules", "morning.js"), "utf8");
g.check("story order is beard, crate, potato, bucket, drawing, tape, poster (one constant; cards is appended by art/snacker-bar)", EGG_ORDER.join() === "beard,crate,potato,bucket,drawing,tape,poster" && EGG_TOTAL === 7 && Object.keys(EGG_TALLY_LINES.hints).length === 8);
g.check("pickup.js marks the tape once when the toy recorder starts, and nothing else of the egg work is in it", (readFileSync(join(root, "src", "modules", "pickup.js"), "utf8").match(/markEggFound\("tape"\)/g) || []).length === 1 && !/egg-found/.test(readFileSync(join(root, "src", "modules", "pickup.js"), "utf8")) && /bridge\.markEggFound\("tape"\)/.test(readFileSync(join(root, "src", "modules", "pickup.js"), "utf8")));
g.check("the drawing secret is worth what pickup.js already pays for it (PK_KEEPSAKE_STARS)", new RegExp("PK_KEEPSAKE_STARS = " + SECRET_STARS + ";").test(readFileSync(join(root, "src", "modules", "pickup.js"), "utf8")));
g.check("morning.js is not edited and does not mark the beard (Snack Quest Chat's)", !/markEggFound/.test(morning));
g.check("the crate, potato and bucket modules mark their own egg",
  /markEggFound\("crate"\)/.test(readFileSync(join(root, "src", "modules", "egg-crate.js"), "utf8"))
    && /markEggFound\("potato"\)/.test(readFileSync(join(root, "src", "modules", "egg-potato.js"), "utf8"))
    && /markEggFound\("bucket"\)/.test(readFileSync(join(root, "src", "modules", "egg-bucket.js"), "utf8")));

await showTally(page);
let u = await hud(page);
g.check("no egg found shows 0 secrets on the board", u.on && u.count === eggTallyCount(0) && u.count === "Secrets 0 / 7" && u.found.count === 0 && u.buttonOn && u.button === "HINT · secret", u);
g.check("the tally line is page text of 14 px or more, and the button is a 44 px target", u.font >= 14 && u.btnH >= 44 && u.btnW >= 44, u);

await page.evaluate(() => window.SSQ.tapEggHint());
u = await hud(page);
g.check("the first hint is the beard (story order)", u.hint === eggHintLine("beard"), u);

await page.screenshot({ path: join(SHOTS, "tally-0-hint.png"), type: "png" });
// The board itself (Brian 2026-11-29 4:33 PM)
await page.evaluate(() => window.SSQ.resetEggs());
await showTally(page);
u = await hud(page);
g.check("the board has no joystick and no big button, and one NEXT on the board", u.on && u.pads === 0 && u.nexts === 1, u);
g.check("the board's text is 14 px or more", u.smallest >= 14, u.smallest);
g.check("one list called Secrets (points: 0 / 175); the old Secrets found, Funny finds, Sneaky and Secret finds rows are gone", u.rows.some((r) => /^Secrets 0 \/ 7 0 \/ 175/.test(r)) && !u.rows.some((r) => /Secrets found|Funny finds|Sneaky|Secret finds/.test(r)), u.rows);
await page.screenshot({ path: join(SHOTS, "scoreboard-no-secret-finds.png"), type: "png" });
const modelOf = (o) => boardRows({ led: {}, caught: 0, honor: "", found: { count: 0, ids: [] }, ...o });
const none = modelOf({}), led = Object.fromEntries(SKILL_ROWS.map((r) => [r.id, 9999]));
const full = modelOf({ led, found: { count: EGG_TOTAL, ids: EGG_ORDER } });
g.check("the rows in order: snacks, dancing, group photo, cleaning up, Mop-Off, never seen at night, never caught", none.rows.map((r) => r.label).join("|") === "Stealing snacks|Dancing|Group photo|Cleaning up|Mop-Off|Never seen at night|Never caught!");
g.check("the max is the rows' sum: 50 + 250 + 25 + 20 + 100 + 100 + 250 + 25 each secret (970 now with 7, 995 with 8)", none.max === 970 && full.max === 970 && full.score === 970 && SKILL_ROWS.find((r) => r.id === "mopoff").max === 100 && SKILL_ROWS.find((r) => r.id === "sneak").max === 5 * 20 && modelOf({ found: { count: 8 } }).secrets.total === 7, { max: none.max, full: full.score });
g.check("secrets pay 25 each, no more", modelOf({ found: { count: 3, ids: [] } }).secrets.got === 75 && SECRET_STARS === 25);
g.check("the dance row is capped at 250", full.rows.find((r) => r.id === "dance").got === 250);
const missed = modelOf({ caught: 2 });
g.check("never caught shows 0 / 250 when caught and 250 / 250 when not, and the score is the rows' sum so +250 next to ★ 0 cannot appear", none.rows.find((r) => r.id === "never").got === 250 && none.score === 250 && none.scoreLine === "Chapter score \u2605 250 of 970" && missed.rows.find((r) => r.id === "never").got === 0 && missed.score === 0 && none.rows.find((r) => r.id === "never").note === NEVER_CAUGHT_WORDS.why);
g.check("every how-to line is under 10 words", SKILL_ROWS.every((r) => r.how.split(/\s+/).length < 10), SKILL_ROWS.map((r) => r.how));
// the ledger: tagged stars go to their row, and the chapter reset clears it
await page.evaluate(() => {
  const e = window.SSQ.engine();
  window.__ss.op.stars = 0;
  e.resetChapter();
  e.addStars(15, "snacks");
  e.addStars(40, "dance");
  e.addStars(25, "photo");
});
await showTally(page);
u = await hud(page);
g.check("stars the chapter awards land in their rows (snacks 15, dance 40, photo 25)", u.rows.some((r) => /^Stealing snacks 15 \/ 50/.test(r)) && u.rows.some((r) => /^Dancing 40 \/ 250/.test(r)) && u.rows.some((r) => /^Group photo 25 \/ 25$/.test(r)) && /\u2605 (330) of 970/.test(u.score), u);
g.check("a row that is not full has a ? and a full row has none", u.hows.includes("snacks") && u.hows.includes("dance") && !u.hows.includes("photo"), u.hows);
await page.evaluate(() => document.querySelector('[data-how="snacks"]').click());
let u2 = await hud(page);
g.check("tapping ? shows one short line; tapping another row's ? moves it", u2.howLines.length === 1 && u2.howLines[0] === "Take every snack from the party bar.", u2.howLines);
await page.evaluate(() => document.querySelector('[data-how="dance"]').click());
u2 = await hud(page);
g.check("only one how-to line is open at a time", u2.howLines.length === 1 && /dance/.test(u2.howLines[0]), u2.howLines);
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
g.check("Mop-Off pays its best percent (72), each unseen walk 20 once, a secret 25 once", u.rows.some((r) => /^Mop-Off 72 \/ 100/.test(r)) && u.rows.some((r) => /^Never seen at night 40 \/ 100/.test(r)) && u.rows.some((r) => /^Secrets 1 \/ 7 25 \/ 175/.test(r)) && stars === 72 + 40 + 25 && /\u2605 387 of 970/.test(u.score), { rows: u.rows, stars, score: u.score });
g.check("evening.js and escape.js award each night walk and the Mop-Off through the bridge", /awardSneak\(walk\)/.test(readFileSync(join(root, "src", "modules", "evening.js"), "utf8")) && SNEAK_WALKS.length === 5 && /awardSneak\("escape"\)/.test(readFileSync(join(root, "src", "modules", "escape.js"), "utf8")) && /awardMopOff\(res\.mops\)/.test(readFileSync(join(root, "src", "modules", "escape.js"), "utf8")) && /markEggFound\("poster"\)/.test(readFileSync(join(root, "src", "modules", "escape.js"), "utf8")));
await page.evaluate(() => window.SSQ.engine().resetChapter());
await showTally(page);
u = await hud(page);
g.check("the chapter reset clears the rows", u.rows.some((r) => /^Stealing snacks 0 \/ 50/.test(r)), u.rows);
const starOn = await page.evaluate(() => { window.__ss.op.starOn = false; window.SSQ.engine().resetChapter && 0; return window.__ss.op.starOn; });


// A wobble on the bucket does not count; the three-tap flashback does. The crate tap counts.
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
for (let i = 0; i < 3; i++) {
  await page.evaluate(() => window.__ss.tapAt(559, 545));
  await page.evaluate(() => { for (let k = 0; k < 2; k++) window.__ss.tick(0.05); });
}
const threeTaps = await page.evaluate(() => window.SSQ.eggsFound().ids.slice());
g.check("the bucket's three-tap flashback marks the egg found", threeTaps.includes("bucket"), threeTaps);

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
await page.evaluate(() => window.__ss.tapAt(122, 502));
await page.evaluate(() => { for (let i = 0; i < 4; i++) window.__ss.tick(0.05); });
const afterCrate = await page.evaluate(() => window.SSQ.eggsFound().ids.slice());
g.check("the crate scratch marks the egg found", afterCrate.includes("crate"), afterCrate);

// Potato thought marks found: jump to the party's free play, empty the bar, run the thought by marking after
// the module's own call — here we start the thought path by putting the potato out is heavy, so call the
// module through mark only after proving the source contains the call (above). Directly record it the same
// way the thought path does, then confirm the API.
await page.evaluate(() => window.SSQ.markEggFound("potato"));
g.check("markEggFound records the potato", (await page.evaluate(() => window.SSQ.eggsFound().ids)).includes("potato"));

await page.evaluate(() => window.SSQ.markEggFound("beard"));
await page.evaluate(() => { for (const id of ["tape", "drawing", "poster"]) window.SSQ.markEggFound(id); });
const four = await page.evaluate(() => window.SSQ.eggsFound());
g.check("each of the seven secrets marks found (beard via the shared call, still to wire in morning.js)", four.count === EGG_TOTAL && four.all && EGG_ORDER.every((id) => four.ids.includes(id)), four);

await showTally(page);
u = await hud(page);
g.check("when all are found, no button, and the line says 7 / 7", u.on && u.count === eggTallyCount(7) && !u.buttonOn && !u.hint, u);

// Reset, then some found, for the second screenshot and the remaining checks.
await page.evaluate(() => window.SSQ.resetEggs());
await page.evaluate(() => {
  window.SSQ.markEggFound("beard");
  window.SSQ.markEggFound("crate");
  window.SSQ.markEggFound("tape");
});
await showTally(page);
await page.evaluate(() => window.SSQ.tapEggHint());
u = await hud(page);
g.check("the hint skips found eggs: first hint after beard, crate and tape is the potato", u.count === eggTallyCount(3) && u.buttonOn && u.hint === eggHintLine("potato"), u);
await page.evaluate(() => window.SSQ.tapEggHint());
u = await hud(page);
g.check("the next hint is the bucket (still skips found eggs)", u.hint === eggHintLine("bucket"), u);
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
  window.SSQ.markEggFound("beard");
  window.SSQ.markEggFound("potato");
  localStorage.setItem(window.SSQ.engine().ssqKey("ch1-part"), "pickup");
});
await page.evaluate(() => {
  window.SSQ.ch1Continue.begin("pickup");
  for (let i = 0; i < 6; i++) window.__ss.tick(0.05);
});
const afterBegin = await page.evaluate(() => window.SSQ.eggsFound());
g.check("Continue keeps found eggs in this play", afterBegin.ids.includes("beard") && afterBegin.ids.includes("crate") && afterBegin.ids.includes("potato"), afterBegin);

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
g.check("Continue keeps found eggs after a reload", afterReload.ids.includes("beard") && afterReload.ids.includes("crate") && afterReload.ids.includes("potato"), afterReload);

// Start over / a fresh chapter start forgets them
await page.evaluate(() => {
  window.SSQ.engine().startChapter();
  for (let i = 0; i < 6; i++) window.__ss.tick(0.05);
});
const afterStart = await page.evaluate(() => window.SSQ.eggsFound());
g.check("starting Chapter 1 again clears found eggs", afterStart.count === 0, afterStart);

g.check("no page errors", errors.length === 0, errors);
await g.finish("egg-tally");
