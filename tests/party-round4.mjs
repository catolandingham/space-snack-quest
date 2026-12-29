/**
 * Party round four (Brian's answers of 2026-11-24, asks/video-notes-2026-11-24/ANSWERS.md): the "more to find"
 * card and the new ending after an alarm (src/modules/party-card.js, party-after-alarm.js), at phone size.
 *   - The card shows once he is under the bed: the whole screen, its own ↺, the game waiting behind it; its words
 *     word for word; four pictures (dance, snacks, Hit Balloon, parkour), the found ones filled in and the rest "?" tiles; two big buttons, or with
 *     everything found the other line and only "Done partying". It fits a phone and a computer screen.
 *   - "Party on": the guard comes in, sweeps the room and leaves; "They lost you."; Mops does not come; he
 *     comes out, puts back the pieces he lost at his closet and walks out through his door; the party carries on
 *     with what he found, the song and the clock (at least 60 seconds left); a later alarm brings the card again.
 *   - "Done partying" (P8a): the guard sweeps the room; Mops comes in while the guard is still there; their six lines
 *     word for word (the guard's name over his bubble, never blank); the guard leaves; no "They lost you."; Squatch
 *     comes out still in costume; Mops looks at the costume (it glows); the four lines; with no words Mops lifts the
 *     piece on his head off him (whichever piece it is; none: a pat), which plays itself; then beat 20.
 *   - ↺: the card's own ↺ restarts P7; ↺ in "Done partying" restarts it from under the bed.
 *   - (The group photo moment is gone: the games start when Squatch talks to someone, tests/party-talk-start.mjs.)
 * Stills at 375 x 812 go to tests/out/party-stills/ (r4-*.png).
 *   node tests/party-round4.mjs
 */
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { startGame, sleep, root } from "./game-page.mjs";

const OUT = join(root, "tests", "out", "party-stills");
mkdirSync(OUT, { recursive: true });
const PHONE = { width: 375, height: 812, isMobile: true, hasTouch: true, deviceScaleFactor: 1 };
const g = await startGame({ port: 9330, name: "party-round4" });
const hall = await import(join(root, "src", "modules", "party-hall.js"));
const free = await import(join(root, "src", "modules", "party-free.js"));
const card = await import(join(root, "src", "modules", "party-card.js"));
const lines = await import(join(root, "src", "modules", "party-lines.js"));
const L = (id) => lines.partyLine(id);

async function open(beat) {
  const o = await g.open("?beat=" + beat, PHONE);
  await sleep(1400);
  // the stare's teach card (shown once, fix 15) is checked in tests/party-stare.mjs; here it counts as already shown
  await o.page.evaluate(() => (window.__ss.op.taught = new Set(["party-stare"])));
  return o;
}
const st = (page) =>
  page.evaluate(() => {
    const n = window.__ss.op,
      c = n.cur,
      p = n.ch1PartyNow;
    return {
      now: window.SSQ.beat("ch1-party").now(),
      room: n.room,
      ctrl: !!n.ctrl,
      cur: c ? c.k : "",
      text: c ? (c.b ? c.b.text : c.text || "") : "",
      who: c && c.b ? c.b.who : "",
      x: Math.round(n.sq.x),
      y: Math.round(n.sq.y),
      act: n.act ? n.act.verb + (n.act.cap ? " · " + n.act.cap : "") : "",
      chip: window.__ss.chipNow(),
      note: (n.log || []).filter((l) => l.k === "safe").length,
      tv: !!n.tvOn,
      lit: !!(p && p.tv && p.tv.lit != null),
      mo: { x: Math.round(n.mo.x), y: Math.round(n.mo.y), pose: n.moPose },
      sqPose: n.sqPose,
      wardrobe: n.wardrobe,
      walks: (n.ch1Walks || []).map((w) => w.phase + ":" + w.room),
      full: (document.querySelector('canvas[aria-label="party card"]') && "party card") || "",
    };
  });
const set = (page, f, arg) => page.evaluate(`(${f})(window.__ss.op.ch1PartyNow, window.__ss.op, ${JSON.stringify(arg || null)})`);
const place = (page, x, y) => page.evaluate((p) => ((window.__ss.op.sq.x = p[0]), (window.__ss.op.sq.y = p[1])), [x, y]);
const walk = (page, x, y) => page.evaluate((p) => window.__ss.tapAt(p[0], p[1]), [x, y]);
const press = (page) => page.evaluate(() => (window.__ss.actionDown(), window.__ss.actionUp()));
const next = (page) => page.evaluate(() => window.__ss.opTap());
const until = async (page, f, ms = 15000, onWait) => {
  const t0 = Date.now();
  for (;;) {
    const s = await st(page);
    if (f(s)) return s;
    if (Date.now() - t0 > ms) return null;
    onWait && (await onWait(s));
    await sleep(100);
  }
};
const still = (page, name) => page.screenshot({ path: join(OUT, name + ".png") });
const bubbleName = (page) => page.evaluate(() => (window.__ss.lastBubble ? String(window.__ss.lastBubble.name) : "none"));
const played = (page) => page.evaluate(() => (window.SSQ.beat("ch1-party").now() || { sound: { played: [] } }).sound.played);
const targets = (page) => page.evaluate(() => window.SSQ.beat("ch1-party").cardTargets());
// Every word drawn on the card's own canvas over a few frames, with its size in screen pixels.
const cardWords = (page) =>
  page.evaluate(async () => {
    const cv = document.querySelector('canvas[aria-label="party card"]'),
      fill = CanvasRenderingContext2D.prototype.fillText,
      got = new Map();
    CanvasRenderingContext2D.prototype.fillText = function (t, ...r) {
      this.canvas === cv && got.set(String(t), Math.round(parseFloat((String(this.font).match(/(\d+(\.\d+)?)px/) || [0, 0])[1])));
      return fill.call(this, t, ...r);
    };
    await new Promise((ok) => setTimeout(ok, 250));
    CanvasRenderingContext2D.prototype.fillText = fill;
    return [...got.entries()];
  });
// The colour in the corner of each tile on the card (screen pixels): light when found, dark when not.
const tileLight = (page) =>
  page.evaluate(() => {
    const cv = document.querySelector('canvas[aria-label="party card"]'),
      k = cv.width / cv.getBoundingClientRect().width,
      T = window.SSQ.beat("ch1-party").cardTargets();
    return Object.fromEntries(T.tiles.map((t) => [t.id, cv.getContext("2d").getImageData(Math.round((t.x - t.s / 2 + 9) * k), Math.round((t.y - t.s / 2 + 9) * k), 1, 1).data[0] > 200]));
  });
// From P7's start: run home and hide under the bed; the guard looks round, Mops comes in and sends him off (their
// lines are tapped through, as a kid does), and then the card (Brian 2026-11-25, "Card after Mops sends the guard
// off"). `before` sets the party's state first. The lines seen on the way are kept in `toCard.talk`.
async function toCard(page, before) {
  before && (await set(page, before));
  await walk(page, hall.SPOTS.doorway.x, 605);
  let s = await until(page, (q) => q.room === "closet" && q.act === "HIDE · bed", 12000);
  if (!s) return null;
  await press(page);
  toCard.talk = [];
  return until(page, (q) => q.now && !!q.now.card, 40000, async (q) => {
    if (q.cur !== "bub") return;
    if (!toCard.talk.length || toCard.talk[toCard.talk.length - 1][1] !== q.text) (await sleep(150), toCard.talk.push([q.who, q.text, await bubbleName(page)]));
    await next(page);
  });
}
// Since the story pass 28-52, E2: "Done partying" goes on into Mops cleaning the hall (P9), then home and truth or fib
// (P9b). This suite is about the talk and the TV: on the way it taps each line and card, has the cleanup done at once
// (tests/party-cleanup.mjs plays it), and answers truth or fib with `pick`.
const onTheWay = (page, pick = "fib") => async (q) => {
  if (q.cur === "bub" || q.cur === "card") return void (await sleep(120), await next(page));
  if (q.now && q.now.scene === "P9" && q.ctrl && !q.cur) return void (await page.evaluate(() => window.SSQ.beat("ch1-party").finishCleanup()));
  if (q.now && q.now.truthOpen) await page.evaluate((id) => window.SSQ.beat("ch1-party").truthChoose(id), pick);
};
// Lines shown in order until `stop`, tapping NEXT on each: [who, text, name over the bubble].
async function readLines(page, stop, ms = 40000) {
  const seen = [];
  await until(page, (q) => stop(q, seen), ms, async (q) => {
    if (q.cur !== "bub") return;
    if (!seen.length || seen[seen.length - 1][1] !== q.text) {
      await sleep(150);
      seen.push([q.who, q.text, await bubbleName(page), q.lit]);
    }
    await next(page);
  });
  return seen;
}

// ---------- the card's layout, on a phone and on a computer ----------
for (const [w, h] of [[375, 812], [1100, 800], [320, 568]])
  for (const all of [false, true]) {
    const Lo = card.cardLayout(w, h, all),
      boxes = [...Lo.tiles.map((t) => ({ x0: t.x - Lo.tile / 2, x1: t.x + Lo.tile / 2, y0: t.y - Lo.tile / 2, y1: t.y + Lo.tile / 2 })), ...Lo.buttons.map((b) => ({ x0: b.x, x1: b.x + b.w, y0: b.y, y1: b.y + b.h }))],
      inside = boxes.every((b) => b.x0 >= 8 && b.x1 <= w - 8 && b.y0 >= Lo.title.y + Lo.title.size * 1.6 && b.y1 <= h - 8),
      apart = boxes.every((a, i) => boxes.every((b, j) => i >= j || a.x1 <= b.x0 || b.x1 <= a.x0 || a.y1 <= b.y0 || b.y1 <= a.y0));
    g.check(`the card fits a ${w} x ${h} screen${all ? " (everything found)" : ""}: four tiles (two rows of two) and ${all ? "one button" : "two buttons"}, on the screen, under the title, none overlapping, each button a big target`, Lo.tiles.length === 4 && Lo.tiles[0].y === Lo.tiles[1].y && Lo.tiles[2].y === Lo.tiles[3].y && Lo.tiles[0].x === Lo.tiles[2].x && Lo.tiles[1].x === Lo.tiles[3].x && Lo.buttons.length === (all ? 1 : 2) && inside && apart && Lo.buttons.every((b) => b.h >= 60 && b.w >= 200) && Lo.tile >= 76, { tile: Lo.tile, buttons: Lo.buttons });
  }
g.check("the card's four tiles, in order: the dance, the snacks, Hit Balloon and parkour (Brian 2026-12-08; no photo, no conga, not the hallway)", card.CARD_THINGS.join(",") === "dance,snacks,balloon,parkour");
// each tile is found by its game's own done-flag (party-game-starts.js finishGame): Isfred's official dance, the snacks, Hit
// Balloon, and the octopus's run (Spacesuit Parkour sets done.octopus when it ends)
for (const [flag, tile] of [["official", "dance"], ["snacks", "snacks"], ["balloon", "balloon"], ["octopus", "parkour"]]) {
  const f = card.found({ [flag]: true });
  g.check(`done.${flag} finds the ${tile} tile and no other`, f.got[tile] && Object.keys(f.got).filter((k) => f.got[k]).length === 1 && !f.all, f.got);
}
{
  // each game, when played, finds its tile: the party's own finishGame (party-game-starts.js) for every TALK game
  const starts = await import(join(root, "src", "modules", "party-game-starts.js"));
  const want = { official: "dance", snacks: "snacks", balloon: "balloon", octopus: "parkour" };
  for (const gm of starts.GAMES) {
    const p = {};
    starts.finishGame(p, gm.id);
    if (gm.id === "dance" || gm.id === "photo") { // no tile of their own: the card's four are checked above
      g.check(gm.id === "dance" ? "playing the teal dancer's dance (finishGame) finds no tile (the dance tile is Isfred's official dance only)" : "playing the group photo (finishGame) finds no tile (the card has no photo tile, Brian 2026-12-08)", !Object.values(card.found(p.done).got).some(Boolean), p.done);
      continue;
    }
    g.check(`playing ${gm.id} (finishGame) turns the ${want[gm.id]} tile found`, !!want[gm.id] && card.found(p.done).got[want[gm.id]], p.done);
  }
}
g.check("done.dance alone (the teal dancer's dance) leaves the dance tile as \"?\" and finds nothing", !card.found({ dance: true }).got.dance && !Object.values(card.found({ dance: true }).got).some(Boolean) && !card.found({ dance: true }).all);
g.check("the old ids find nothing (photo, conga)", !Object.values(card.found({ photo: true, conga: true }).got).some(Boolean));
g.check("all five games done: every tile found", card.found({ official: true, snacks: true, balloon: true, octopus: true }).all);

// ---------- the card, nothing found yet; then "Party on" ----------
{
  const { page, errors } = await open("party:P7");
  // the party as it was: song 2 with 10 seconds played, one piece lost
  // (the hat he lost lies on the hall's floor)
  let s = await toCard(page, (p) => ((p.song = 1), (p.songT = 10), (p.lostPieces = ["head"]), (p.fallen = [{ id: p.outfit.head, x: 500, y: 400, rot: 0.6, to: "floor" }])));
  g.check("under the bed in P7, the card fills the screen (the stick and the button are hidden)", !!s && s.full === "party card" && s.now.pose === "bed" && (await page.evaluate(() => [document.querySelector('[aria-label="Move"]'), document.querySelector('[role="button"]')].filter(Boolean).every((el) => getComputedStyle(el).visibility === "hidden"))), s && [s.full, s.now.pose]);
  const top = await page.evaluate(() => (document.elementFromPoint(34, 34) || { getAttribute: () => "" }).getAttribute("aria-label"));
  g.check("the card keeps its own ↺ (the top-left corner is the card)", top === "party card", top);
  const words = await cardWords(page),
    text = words.map((w) => w[0]),
    title = text.filter((t) => t !== "?" && t !== L("button-party-on") && t !== L("button-keep")).join(" ");
  g.check('its words: "There\'s more to find at the party!", "Party on", "Done partying"', title === "There's more to find at the party!" && text.includes("Party on") && text.includes("Done partying") && !text.includes("Back to the party") && !text.includes("Keep going"), text);
  g.check("every word on the card is at least 18 pixels tall on a phone", words.every((w) => w[1] >= 18), words);
  let T = await targets(page);
  g.check("with nothing found, all four things are \"?\" tiles (dark), none filled in", Object.values(T.got).every((v) => !v) && Object.values(await tileLight(page)).every((v) => !v) && text.includes("?"), [T.got, await tileLight(page)]);
  await still(page, "r4-card-nothing-found");
  // the game waits behind the card: Mops stands where he sent the guard off, Squatch stays under the bed, nothing runs
  // (before 2026-11-25 the guard waited behind it; now he has gone)
  const a0 = await page.evaluate(() => { const n = window.__ss.op; return [Math.round(n.mo.x), Math.round(n.mo.y), n.moPose, n.ch1PartyNow.pose, !!n.cur, !!n.ch1PartyNow.alarm]; });
  await sleep(1500);
  const a1 = await page.evaluate(() => { const n = window.__ss.op; return [Math.round(n.mo.x), Math.round(n.mo.y), n.moPose, n.ch1PartyNow.pose, !!n.cur, !!n.ch1PartyNow.alarm]; });
  g.check("the game waits behind the card (Mops in the room, Squatch under the bed, the guard gone, nothing moving)", JSON.stringify(a0) === JSON.stringify(a1) && a0[2] === "stand" && a0[3] === "bed" && !a0[5], [a0, a1]);
  // "Party on", with a finger
  await page.touchscreen.tap(T.back.x, T.back.y);
  s = await until(page, (q) => !q.full, 2000);
  g.check("a tap on \"Party on\" closes the card (still P7)", !!s && s.now.scene === "P7" && s.now.choice === "back", s && [s.now.scene, s.now.choice]);
  // (Brian 2026-11-25: with no words Mops heads back out to work, and Squatch sneaks out after him)
  s = await until(page, (q) => q.mo.pose === "hidden", 8000, async (q) => q.cur === "bub" && (await next(page)));
  g.check("with no words, Mops heads back out to work through the door (Squatch still under the bed till then)", !!s && s.now.pose === "bed" && s.cur !== "bub", s && [s.now.pose, s.mo]);
  await still(page, "r4-back-mops-goes-to-work");
  // (Brian 2026-11-28, fix 6: nothing re-dresses him by itself; a piece that fell stays off, lying glowing in the hall, until he picks it up)
  s = await until(page, (q) => q.sqPose === "stand" && q.now.pose === "stand", 12000);
  await sleep(1500);
  s = await st(page);
  g.check("he comes out from under the bed and does not stop at his closet (it stays shut): the lost piece is still off", !!s && s.wardrobe !== "open" && s.now.gone.length === 1, s && [s.wardrobe, s.now.gone]);
  const lying = await page.evaluate(() => window.__ss.op.ch1PartyNow.fallen.length);
  g.check("the piece he lost still lies on the hall's floor, to pick up", lying === 1, lying);
  await still(page, "r4-back-disguise-still-off");
  g.check("Mops has gone (he is nowhere in the room), and \"They lost you.\" was not said (Mops sent the guard off)", (s.mo.pose === "hidden" || s.mo.x > 960 || s.mo.x < 0) && s.note === 0, [s.mo, s.note]);
  // out through his door, and the party goes on
  await page.evaluate(() => {
    window.__w = [];
    window.__wT = setInterval(() => { const n = window.__ss.op; window.__w.push([n.room, n.sq.x, n.sq.y]); }, 50);
  });
  s = await until(page, (q) => q.now && q.now.scene === "P6" && q.ctrl, 15000);
  const jumps = await page.evaluate(() => { clearInterval(window.__wT); const w = window.__w; let n = 0; for (let i = 1; i < w.length; i++) w[i][0] === w[i - 1][0] && Math.hypot(w[i][1] - w[i - 1][1], w[i][2] - w[i - 1][2]) > 60 && n++; return n; });
  g.check("he walks back out through his door (a walk, no jump) into the party, with control", !!s && s.room === "hall" && s.walks.slice(-3).join(",").includes("edge:closet") && jumps === 0, s && [s.room, s.walks.slice(-3), jumps]);
  g.check("the party carries on from where it was: the same song and clock, the band playing, the lost piece still off", !!s && s.now.song === 1 && s.now.songT >= 10 && s.now.songT < 40 && s.now.sound.song === 1 && s.now.gone.length === 1 && !s.now.alarm, s && [s.now.song, s.now.songT, s.now.sound.song, s.now.gone]);
  await sleep(600);
  await still(page, "r4-back-at-the-party");
  // a later alarm brings the same card, now with what he has found since
  await set(page, (p) => ((p.done.official = true), (p.done.octopus = true), (p.lostPieces = ["head"])));
  await place(page, 770, 455);
  s = await until(page, (q) => q.now && q.now.scene === "P7" && ["ring", "search"].includes(q.now.alarm), 15000);
  g.check("seen again with fur showing: the alarm again (P7)", !!s);
  s = await toCard(page);
  T = await targets(page);
  const light = await tileLight(page);
  g.check("a later alarm brings the same card, the dance and parkour (the octopus's run) now filled in and the other two still \"?\"", !!s && T.got.dance && T.got.parkour && !T.got.snacks && !T.got.balloon && light.dance && light.parkour && !light.snacks && !light.balloon, [T && T.got, light]);
  await still(page, "r4-card-two-found");
  g.check("no errors on the way back to the party", errors.length === 0, errors);
  await page.close();
}
{
  // The clock: coming back with less than a minute of party left, there is a minute again; with more, nothing changes.
  const { page } = await open("party:P7");
  let s = await toCard(page, (p) => ((p.song = 2), (p.songT = 50)));
  const T = await targets(page);
  await page.touchscreen.tap(T.back.x, T.back.y);
  s = await until(page, (q) => q.now && q.now.scene === "P6" && q.ctrl, 40000);
  const left = s ? (2 - s.now.song) * free.SONG_SECONDS + (free.SONG_SECONDS - s.now.songT) : -1;
  g.check("coming back with 10 seconds of party left, there are 60 again (a placeholder)", !!s && left <= free.BACK_MIN_SECONDS && left > free.BACK_MIN_SECONDS - 3, left);
  g.check("with nothing lost he goes straight out (the closet stays shut)", !!s && s.wardrobe !== "open", s && s.wardrobe);
  await page.close();
}

{
  // The first alarm of a play shows the hand pulling the alarm (a close-up). A kid who is already under his bed by
  // then still gets the card, after the close-up, once the search has come home; the alarm is never left stuck.
  const { page } = await open("party:P6");
  await set(page, (p) => (p.lostPieces = ["head"]));
  await place(page, 770, 455);
  let s = await until(page, (q) => q.now && q.now.scene === "P7", 6000);
  await place(page, hall.SPOTS.doorway.x, 585);
  await walk(page, hall.SPOTS.doorway.x, 605);
  s = await until(page, (q) => q.room === "closet" && q.act === "HIDE · bed", 12000);
  const early = s ? s.now.alarm : "";
  await press(page);
  s = await until(page, (q) => q.now && !!q.now.card, 40000, async (q) => q.cur === "bub" && (await sleep(150), await next(page)));
  g.check("under the bed before the alarm's own close-up has played: the card still comes, once Mops has sent the guard off", !!s && ["shout", "run", "pull"].includes(early) && !s.now.alarm && s.full === "party card", [early, s && s.now.alarm, s && s.full]);
  await page.close();
}

// ---------- everything found: the other line, one button ----------
{
  const { page } = await open("party:P7");
  const s = await toCard(page, (p) => (p.done = { official: true, snacks: true, balloon: true, octopus: true }));
  const words = await cardWords(page),
    text = words.map((w) => w[0]),
    T = await targets(page);
  g.check('everything found: "You found everything at the party!" with only "Done partying"', !!s && text.filter((t) => t !== L("button-keep")).join(" ") === "You found everything at the party!" && text.includes("Done partying") && !text.includes("Party on") && !text.includes("Back to the party") && !text.includes("?") && T.all && !T.back && !!T.keep, text);
  g.check("all four pictures are filled in", Object.values(await tileLight(page)).every(Boolean), await tileLight(page));
  await still(page, "r4-card-everything-found");
  // the card's own ↺, held with a finger: P7 starts over
  await page.touchscreen.touchStart(34, 34);
  await sleep(1000);
  await page.touchscreen.touchEnd();
  await sleep(700);
  const r = await st(page);
  g.check("holding the card's own ↺ restarts P7: the card gone, the alarm ringing, Squatch back on the dance floor", !r.full && r.now.scene === "P7" && r.room === "hall" && ["ring", "search"].includes(r.now.alarm) && !r.now.card, [r.full, r.now.scene, r.room, r.now.alarm]);
  await page.close();
}

// ---------- "Done partying": the guard, Mops, the talk, the hat ----------
const GUARD_TALK = [
  ["guard", L("guard-alarm")],
  ["guard", L("guard-ran")],
  ["mops", L("mops-wookiee")],
  ["guard", L("guard-ridiculous")],
  ["guard", L("guard-poker")],
  ["mops", L("mops-thumbs")],
];
const HOME_TALK = [
  ["mops", L("mops-squatch")],
  ["mops", L("mops-did-you-go")],
  ["sq", L("sq-stayed-in")],
  ["mops", L("mops-went")],
  ["sq", L("sq-sorry-fib")],
  ["mops", L("mops-never-hide")],
  ["sq", L("sq-someone")],
  ["sq", L("sq-except")],
  ["mops", L("mops-have-me")],
];
// After the hat: Squatch's two questions and Mops's two answers (Brian 2026-11-24, night), then the TV.
const WHY_TALK = [
  ["sq", L("sq-why-hide")],
  ["sq", L("sq-why-guardians")],
  ["mops", L("mops-waiting")],
  ["mops", L("mops-heres-why")],
];
const after = await import(join(root, "src", "modules", "party-after-alarm.js"));
const talk = await import(join(root, "src", "modules", "party-talk.js"));
g.check(
  "the four lines after the hat are Brian's, word for word, approved and quiet (no meh)",
  JSON.stringify(WHY_TALK.map((l) => l[1])) === JSON.stringify(["But why do I have to hide from everyone but you?", "And why can't the Guardians and I be together?", "I've been waiting to show you this.", "Here's why you have to hide."]) &&
    ["sq-why-hide", "sq-why-guardians", "mops-waiting", "mops-heres-why"].every((id) => { const l = lines.PARTY_LINES.find((x) => x.id === id); return l && l.status === "approved" && l.quiet === true && l.source === "Brian 2026-11-24, Snack Quest Chat"; }),
);
// The game's own clock is stopped; only these ticks move it. Ticks until f(p, n) is true; returns the seconds, or -1.
const tickUntil = (page, f, max = 20) =>
  page.evaluate(`(() => { window.requestAnimationFrame = () => 0; const f = ${f}; for (let i = 0; i <= ${Math.round(max * 60)}; i++) { const n = window.__ss.op, p = n.ch1PartyNow; if (f(p, n)) { window.__ss.drawFrame(); return i / 60; } window.__ss.tick(1 / 60); } window.__ss.drawFrame(); return -1; })()`);
// How many pixels of the game picture in a box (game positions) are within `tol` of a colour.
const pixels = (page, box, hex, tol = 24) =>
  page.evaluate(
    ([b, hex, tol]) => {
      const c = document.querySelector("canvas"),
        k = c.width / 960,
        d = c.getContext("2d").getImageData(Math.round(b.x0 * k), Math.round(b.y0 * k), Math.round((b.x1 - b.x0) * k), Math.round((b.y1 - b.y0) * k)).data,
        want = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
      let n = 0;
      for (let i = 0; i < d.length; i += 4) Math.abs(d[i] - want[0]) <= tol && Math.abs(d[i + 1] - want[1]) <= tol && Math.abs(d[i + 2] - want[2]) <= tol && n++;
      return n / (k * k);
    },
    [box, hex, tol],
  );
const HORN = "#c9ad84"; // Mops's horns (the older program's drawing of him)
const TV_OFF = "#59657d"; // the TV's screen, off; on, it flickers between two pale blues
const tvLit = async (page) => (await pixels(page, { x0: after.TV.screen.x - 30, x1: after.TV.screen.x + 30, y0: after.TV.screen.y - 16, y1: after.TV.screen.y + 16 }, "#a7e2ff", 40)) > 400;
const tvDark = async (page) => (await pixels(page, { x0: after.TV.screen.x - 30, x1: after.TV.screen.x + 30, y0: after.TV.screen.y - 16, y1: after.TV.screen.y + 16 }, TV_OFF, 12)) > 400;
const atButton = (page, hex, r = 4, tol = 12) => pixels(page, { x0: after.TV.button.x - r, x1: after.TV.button.x + r, y0: after.TV.button.y - r, y1: after.TV.button.y + r }, hex, tol);
g.check(
  "the lines are Brian's, word for word",
  JSON.stringify(GUARD_TALK.map((l) => l[1])) === JSON.stringify(["Someone pulled the fur alarm.", "They saw someone run in here.", "Sure. I'm hiding a Wookiee in here.", "Ha! You're right. That's ridiculous.", "You coming to poker night?", "You know I don't have opposable thumbs."]) &&
    JSON.stringify(HOME_TALK.slice(-4).map((l) => l[1])) === JSON.stringify(["You never have to hide from me.", "Everyone out there has someone.", "Everyone except me.", "You have me."]),
);
// The talk at home after the hat (Brian 2026-11-25, "Worry comes after You have me"): his worry, flyer held up, and
// Mops's answer, then the two questions.
const ROBOT_TALK = [
  ["sq", L("sq-robots-coming")],
  ["mops", L("mops-need-me")],
];
// Plays "Done partying" from the card to beat 20; returns what happened. `outfit` is what he wears, `lost` what is gone.
async function keepGoing(name, outfit, lost) {
  const { page, errors } = await open("party:P7");
  let s = await toCard(page, `(p) => ((p.outfit = ${JSON.stringify(outfit)}), (p.lostPieces = ${JSON.stringify(lost)}))`);
  const out = { errors, talk: toCard.talk.slice() };
  // (since 2026-11-25 Mops sends the guard off before the card, while Squatch is under the bed)
  out.guardFirst = !!s && s.now.pose === "bed" && !s.now.alarm && s.mo.pose === "stand";
  const T = await targets(page);
  await page.touchscreen.tap(T.keep.x, T.keep.y);
  s = await until(page, (q) => !q.full, 2000);
  out.closed = !!s && s.now.scene === "P8a";
  out.noNote = !!s && s.note === 0;
  // Mops cleans the hall first (done at once here), then he comes home; Squatch comes out and fetches the flyer from
  // his bed (it glows), then Mops looks at him
  s = await until(page, (q) => q.now && q.now.flyer === "take", 40000, onTheWay(page));
  out.fetch = !!s && s.now.flyerGlow !== undefined;
  name && (await still(page, `r4-keep-${name}-takes-the-flyer`));
  s = await until(page, (q) => q.now.mopsHearts, 20000);
  out.cameOut = !!s && s.sqPose === "stand" && s.now.pose === "stand" && JSON.stringify(s.now.worn) === JSON.stringify(Object.fromEntries(Object.entries(outfit).map(([k, v]) => [k, lost.includes(k) ? "" : v])));
  out.look = !!s && s.cur !== "bub" && Math.abs(s.mo.x - s.x) < 260 && s.now.flyer === "paw";
  await sleep(300);
  name && (await still(page, `r4-keep-${name}-mops-looks`));
  // Mops asks, Squatch fibs (the truth's road is tests/party-cleanup.mjs), and the lines after it
  const asked = await readLines(page, (q) => q.now && q.now.truthOpen);
  await page.evaluate(() => window.SSQ.beat("ch1-party").truthChoose("fib"));
  out.home = asked.concat(await readLines(page, (q, seen) => seen.length >= HOME_TALK.length - asked.length && q.cur !== "bub"));
  // the lift (or the pat) plays itself: no taps from here
  s = await until(page, (q) => q.now && q.now.lift && q.now.lift.k > 0.45, 8000);
  out.lift = s ? s.now.lift : null;
  out.liftNoBubble = !!s && s.cur !== "bub";
  out.wornDuring = s ? s.now.worn : null;
  name && (await still(page, `r4-keep-${name}-lift`));
  // after the lift: his worry with the flyer held up, Mops's answer, then the two questions and two answers
  // (the six follow one another with no pause between them: read together, then split)
  const six = await readLines(page, (q, seen) => seen.length >= 6 && q.cur !== "bub");
  out.robots = six.slice(0, 2);
  out.why = six.slice(2);
  s = await st(page);
  out.tvOffForTalk = [...out.robots, ...out.why].every((l) => l[3] === false) && !s.lit && !!s.now;
  // the piece he lifted off lies on the floor between them (Mops does not carry it about)
  out.hatDown = s.now.lift && (s.now.lift.id ? s.now.lift.set === 1 && s.now.lift.rest.y + after.AFTER.hatUp >= s.y && s.now.lift.rest.y + after.AFTER.hatUp <= s.y + 12 && s.now.lift.rest.y < 600 && s.now.lift.rest.x > s.x + 40 && s.now.lift.rest.x < s.mo.x - 40 : s.now.lift.set == null);
  const hatRest = s.now.lift && s.now.lift.rest;
  // No words and no taps from here: Mops walks to the TV, presses its button with a horn, the TV comes on.
  const mopsWas = s.mo;
  out.walkBegan = (await tickUntil(page, '(p) => p && p.tv && p.tv.phase === "walk"', 4)) >= 0;
  await tickUntil(page, "() => false", 0.3);
  s = await st(page);
  out.walk = { tv: s.lit, bub: s.cur === "bub", dark: await tvDark(page), horn: await atButton(page, HORN), glow: await atButton(page, "#ffcf33", 16, 40), red: await atButton(page, "#e5533d", 4, 30), moved: Math.hypot(s.mo.x - mopsWas.x, s.mo.y - mopsWas.y) };
  out.jump = await page.evaluate(() => {
    // Mops walks there: no step of his is a jump (and Squatch stays where he is)
    const n = window.__ss.op,
      p = n.ch1PartyNow;
    let max = 0,
      was = [n.mo.x, n.mo.y],
      sq0 = [n.sq.x, n.sq.y];
    for (let i = 0; i < 1200 && p.tv && p.tv.phase === "walk"; i++) (window.__ss.tick(1 / 60), (max = Math.max(max, Math.hypot(n.mo.x - was[0], n.mo.y - was[1]))), (was = [n.mo.x, n.mo.y]));
    return { max, sq: Math.hypot(n.sq.x - sq0[0], n.sq.y - sq0[1]), phase: p.tv && p.tv.phase };
  });
  const hornBefore = await (async () => (await tickUntil(page, "() => true", 0), atButton(page, HORN)))();
  s = await st(page);
  out.atTv = { hornBefore, tv: s.lit, hatStayed: JSON.stringify(s.now.lift && s.now.lift.rest) === JSON.stringify(hatRest) };
  await tickUntil(page, `(p) => p.tv.phase === "press" && p.tv.k >= ${after.TV.peak}`, 4);
  s = await st(page);
  out.press = { horn: await atButton(page, HORN), tv: s.lit, lit: await tvLit(page), bub: s.cur === "bub", heard: (await played(page)).slice(-3), now: !!s.now };
  name === "tophat" && (await still(page, "r4-keep-horn-press"));
  out.onAfter = await tickUntil(page, '(p) => p.tv.phase === "on"', 4);
  await tickUntil(page, "() => false", 0.4);
  s = await st(page);
  out.on = { tv: s.lit, lit: await tvLit(page), now: !!s.now, bub: s.cur === "bub", horn: await atButton(page, HORN), mopsDown: s.mo.y };
  name === "tophat" && (await still(page, "r4-keep-tv-on"));
  // then beat 20 as today: its first panel, the party night over
  out.heldFor = await tickUntil(page, '(p, n) => !p || p.scene === "done" || (n.cur && (n.cur.k === "panel" || n.cur.k === "card" || n.cur.k === "cutaway"))', 8);
  s = await st(page);
  out.tv = s.tv && (!s.now || s.now.scene === "done") && (await page.evaluate(() => { const c = window.__ss.op.cur; return !!c && c.k === "cutaway" && c.id === "tvtape" && c.panel === 0; }));
  name === "tophat" && (await page.evaluate(() => window.__ss.drawFrame()), await still(page, "r4-keep-tv-story-first-picture"));
  // the TV story fills the whole picture (Brian 2026-11-25: "the more fullscreen TV"): its first card is dark in all four corners
  out.full = await page.evaluate(() => {
    const c = document.querySelector("canvas"),
      k = c.width / 960,
      x = c.getContext("2d");
    return [[30, 30], [930, 30], [30, 600], [930, 600]].map(([a, b]) => Array.from(x.getImageData(Math.round(a * k), Math.round(b * k), 1, 1).data).slice(0, 3));
  });
  await page.close();
  return out;
}
{
  const o = await keepGoing("tophat", { head: "tophat", face: "shades", body: "shirt", legs: "boots" }, []);
  g.check("before the card, Mops comes in and sends the guard off while Squatch is under the bed: the six lines, word for word, in order, each from its speaker", o.guardFirst && JSON.stringify(o.talk.map((l) => [l[0], l[1]])) === JSON.stringify(GUARD_TALK), o.talk);
  g.check("played bubbles, literal words (rule 9, Brian's own words): the Wookiee line, the poker night invitation and the thumbs line were each shown, in order", JSON.stringify(o.talk.map((l) => l[1]).slice(2).filter((t, k) => k !== 1)) === JSON.stringify(["Sure. I'm hiding a Wookiee in here.", "You coming to poker night?", "You know I don't have opposable thumbs."]), o.talk);
  g.check("over the guard's bubble, a name (\"A guard\"), never blank; over Mops's, \"Mops\"", o.talk.filter((l) => l[0] === "mops").every((l) => l[2] === "Mops") && o.talk.filter((l) => l[0] === "guard").every((l) => l[2] === "A guard"), o.talk.map((l) => l[2]));
  g.check("a tap on \"Done partying\" closes the card: the ending (P8a), and no \"They lost you.\" was said", o.closed && o.noNote);
  g.check("Squatch comes out still in costume and takes the flyer from his bed; Mops turns to him and hearts float up (no glow; Brian 2026-11-26, #48), before any line", o.fetch && o.cameOut && o.look, [o.fetch, o.cameOut, o.look]);
  g.check("Mops and Squatch: Mops asks, Squatch fibs (story pass 28-52, E2), and the approved lines after it, word for word, in order", JSON.stringify(o.home.map((l) => [l[0], l[1]])) === JSON.stringify(HOME_TALK), o.home);
  g.check("with no words, Mops lifts the hat off him: it leaves his head and plays itself", o.lift && o.lift.id === "tophat" && o.liftNoBubble && o.wornDuring && o.wornDuring.head === "tophat", [o.lift, o.liftNoBubble]);
  g.check("the hat he lifted off is set down on the floor between them, and stays there when Mops walks to the TV", o.hatDown && o.atTv.hatStayed, [o.hatDown, o.atTv]);
  g.check("after the hat: \"But look. Robots are coming to do your job.\" and \"Nobody is replacing me. They need me here.\", word for word, each from its speaker", JSON.stringify(o.robots.map((l) => [l[0], l[1]])) === JSON.stringify(ROBOT_TALK), o.robots);
  g.check("then Squatch's two questions and Mops's two answers, word for word, in order, each from its speaker, with the TV still off", JSON.stringify(o.why.map((l) => [l[0], l[1]])) === JSON.stringify(WHY_TALK) && o.tvOffForTalk, [o.why, o.tvOffForTalk]);
  g.check("Mops answers only the first question: nothing he says names the Guardians", o.why.filter((l) => l[0] === "mops").every((l) => !/guardian/i.test(l[1])) && o.why.filter((l) => l[0] === "mops").length === 2);
  g.check("then, with no words, Mops walks to the TV (no jump; Squatch stays put); its button glows and the screen is still dark", o.walkBegan && !o.walk.tv && !o.walk.bub && o.walk.dark && o.walk.glow > 8 && o.walk.red > 8 && o.walk.horn === 0 && o.jump.max > 0 && o.jump.max <= 8 && o.jump.sq < 1 && o.jump.phase === "press", [o.walk, o.jump]);
  g.check("he presses the TV's button with his horn: the horn is drawn on the button at the press (and was not there as he walked up), with its click", o.press.horn >= 12 && o.walk.horn === 0 && o.atTv.hornBefore === 0 && o.press.heard.includes("click") && !o.press.bub, [o.atTv, o.press]);
  g.check("the TV comes on at the press, not before (the screen is drawn lit), and stays on while he stands back down", !o.atTv.tv && o.press.tv && o.press.lit && o.on.tv && o.on.lit && o.on.now && !o.on.bub && Math.abs(o.on.mopsDown - after.TV.stand.y) < 1, [o.atTv, o.press, o.on]);
  g.check("the lit TV is held a moment (a clear last frame), then beat 20 (the TV story), and the party night is over", o.heldFor >= 1 && o.heldFor <= 4 && o.tv, [o.heldFor, o.tv]);
  // (since 2026-11-26, #39, the story starts with Squatch putting the tape in: its wall above, the shelf below)
  g.check("the TV story starts full screen: its first picture, the tape going in, fills all four corners (tests/tv-story.mjs checks the pictures)", o.full.slice(0, 2).every((c) => Math.abs(c[0] - 0xe9) < 12 && Math.abs(c[1] - 0xe3) < 12 && Math.abs(c[2] - 0xd6) < 12) && o.full.slice(2).every((c) => Math.abs(c[0] - 0xcd) < 12 && Math.abs(c[1] - 0xbb) < 12 && Math.abs(c[2] - 0x98) < 12), o.full);
  g.check("no errors in \"Done partying\"", o.errors.length === 0, o.errors);
}
{
  // whichever piece he wears on his head: boots there
  const o = await keepGoing("boots-on-head", { head: "boots", face: "stache", body: "tutu", legs: "shades" }, []);
  g.check("boots on his head: it is the boots Mops lifts off", o.lift && o.lift.id === "boots" && o.tv && JSON.stringify(o.home.map((l) => l[1])) === JSON.stringify(HOME_TALK.map((l) => l[1])), [o.lift, o.tv]);
}
{
  // nothing on his head (the hat was knocked off at the party): a gentle pat
  const o = await keepGoing("no-hat", { head: "tophat", face: "shades", body: "shirt", legs: "boots" }, ["head"]);
  g.check("nothing on his head: a gentle pat (nothing is lifted or set down), then the six lines, the TV and beat 20", o.lift && o.lift.id === "" && o.liftNoBubble && o.cameOut && o.hatDown && o.robots.length === 2 && o.why.length === 4 && o.press.lit && o.tv, [o.lift, o.cameOut, o.tv]);
}

// ---------- ↺ in "Done partying" ----------
{
  const { page } = await open("party:P8a");
  // (it goes straight on into the talk, and the flyer is near the bed now: read the restart point right after a ↺)
  await page.evaluate(() => window.__ss.sectionReset());
  let s = await st(page);
  g.check("the ending's restart point: from under the bed, Mops in the room, the guard gone, no card, the flyer still under the bed", s.now.scene === "P8a" && s.room === "closet" && !s.now.alarm && !s.now.card && s.now.choice === "keep" && s.mo.pose === "stand" && s.now.flyer === "bed", [s.now.scene, s.now.pose, s.now.alarm, s.mo, s.now.flyer]);
  s = await until(page, (q) => q.cur === "bub", 30000);
  await next(page);
  await sleep(300);
  await page.evaluate(() => window.__ss.sectionReset());
  await sleep(600);
  s = await st(page);
  g.check("↺ at its first line: \"Done partying\" starts over from under the bed (no line up but the wall speaker's first one, the flyer back under the bed)", s.now.scene === "P8a" && (s.cur !== "bub" || s.text === L("pa-mops-hall")) && s.mo.pose === "stand" && !s.now.alarm && (s.now.pose === "bed" || s.now.flyer === "bed"), [s.now.scene, s.now.pose, s.cur, s.mo.pose, s.now.flyer]);
  s = await until(page, (q) => q.cur === "bub", 30000);
  g.check("and it plays again: its first line, the wall speaker calling Mops to the hall (story pass 28-52, E2)", !!s && s.text === L("pa-mops-hall"), s && s.text);
  await page.close();
}

{
  // ↺ after the TV has come on: "Done partying" starts over with the TV off and no button drawn
  const { page } = await open("party:P8a");
  let s = await until(page, (q) => q.now && q.now.tv && q.lit, 90000, onTheWay(page));
  g.check("(Done partying played through to the TV coming on)", !!s && s.lit && (await tvLit(page)), s && s.now.tv);
  await page.evaluate(() => window.__ss.sectionReset());
  await sleep(600);
  s = await st(page);
  // (Mops is in the room, or still outside while his bucket rolls in ahead of him: bucket-butt.js, Brian 2026-11-30)
  const coming = await page.evaluate(() => { const b = window.__ss.op.ch1PartyNow && window.__ss.op.ch1PartyNow.bucketIn; return !!b && (b.phase === "enter" || b.phase === "to"); });
  g.check("↺ once the TV is on: the talk after the cleanup (P9b) starts over at home, the TV off again", s.now.scene === "P9b" && !s.lit && !s.now.tv && !s.now.lift && (s.mo.pose === "stand" || coming) && (await tvDark(page)), [s.now.scene, s.lit, s.now.tv, s.mo.pose, coming]);
  await page.close();
}
{
  // ↺ in the middle of the new part: while the hat is being set down, and again in the middle of the horn press.
  // Each time "Done partying" starts over clean, and the third time it plays through to beat 20.
  const { page, errors } = await open("party:P8a");
  const play = (stop, ms = 90000) => until(page, stop, ms, onTheWay(page));
  let s = await play((q) => q.now && q.now.lift && q.now.lift.set != null && q.now.lift.set < 1);
  g.check("(the hat is on its way down to the floor)", !!s, s && s.now.lift);
  await page.evaluate(() => window.__ss.sectionReset());
  await sleep(600);
  s = await st(page);
  g.check("↺ while the hat is being set down: the talk at home (P9b) starts over (nothing lifted, no TV, the flyer back on the bed)", s.now.scene === "P9b" && !s.now.lift && !s.now.tv && s.now.flyer === "bed", [s.now.pose, s.now.lift, s.now.tv, s.now.flyer]);
  s = await play((q) => q.now && q.now.tv && q.now.tv.phase === "press" && q.now.tv.k > 0.1);
  g.check("(Mops is in the middle of the horn press)", !!s, s && s.now.tv);
  await page.evaluate(() => window.__ss.sectionReset());
  await sleep(600);
  s = await st(page);
  // (the talk starts at once: Mops steps from where he sent the guard off to his place beside the middle)
  g.check("↺ in the middle of the horn press: the talk at home starts over, the TV off, Mops coming home through the door (or on his way in)", s.now.scene === "P9b" && !s.now.lift && !s.now.tv && !s.lit && s.mo.x >= talk.TALK_SPOTS.sq.x + talk.TALK.beside - 2 && (await tvDark(page)), [s.now.pose, s.now.tv, s.mo]);
  s = await play((q) => q.tv && (!q.now || q.now.scene === "done"), 120000);
  g.check("and played once more it runs clean to beat 20 (no left-over wait from the runs before)", !!s && errors.length === 0, [!!s, errors.slice(0, 2)]);
  await page.close();
}
{
  // The first alarm's close-up (the hand on the alarm) can start while he is walking in through his own door. He
  // must still have control at home when it is over, to hide: before, the close-up put control back to "off" (he
  // was mid-walk when it began) and he stood there with no button until the guard came.
  let staged = null;
  for (const wait of [700, 450, 950, 250]) {
    const { page } = await open("party:P6");
    await set(page, (p) => (p.lostPieces = ["head"]));
    await place(page, 470, 420);
    let s = await until(page, (q) => q.now && q.now.scene === "P7", 8000);
    if (!s) { await page.close(); continue; }
    await sleep(wait);
    await walk(page, hall.SPOTS.doorway.x, 605);
    // the moment the close-up opens: was he in the middle of the scripted walk home?
    const at = await page.evaluate(async () => {
      const n = window.__ss.op;
      for (let i = 0; i < 300; i++) {
        if (document.querySelector('canvas[aria-label="fur alarm"]')) return { ctrl: !!n.ctrl, cur: n.cur ? n.cur.k : "", room: n.room, y: Math.round(n.sq.y) };
        await new Promise((r) => setTimeout(r, 20));
      }
      return null;
    });
    if (at && !at.ctrl && at.cur === "until") {
      // (a kid cannot press anything while the close-up fills the screen: wait for it to end)
      const over = await page.evaluate(async () => {
        for (let i = 0; i < 300; i++) {
          if (!document.querySelector('canvas[aria-label="fur alarm"]')) return true;
          await new Promise((r) => setTimeout(r, 20));
        }
        return false;
      });
      s = await until(page, (q) => q.room === "closet" && q.ctrl && q.act === "HIDE · bed", 1500);
      staged = { wait, at, got: !!s, closeUpOver: over, alarm: s && s.now.alarm };
      if (s) {
        await press(page);
        s = await until(page, (q) => q.full === "party card", 40000, async (q) => q.cur === "bub" && (await sleep(150), await next(page)));
        staged.card = !!s;
      }
      await page.close();
      break;
    }
    await page.close();
  }
  g.check("(staged: the alarm's close-up opened while he was walking in through his door)", !!staged, staged);
  g.check("when the close-up is over he has control at home and HIDE · bed is offered; he hides and the card comes", !!staged && staged.got && staged.closeUpOver && staged.card, staged);
}

// (The group photo moment is gone since feat/party-talk-start: the games start when Squatch talks to someone,
// tests/party-talk-start.mjs.)

// ---------- a guest's "?" is small and never over or near Squatch's head or hat (Brian 2026-11-25) ----------
// Brian: "The big question marks are a bit confusing - it's over his top hat?". Squatch, top hat on, stands right by a
// guest who sees him (below him, beside him on either side, below and to one side); one frame is drawn and the "?"
// read off the canvas: one "?", by that guest, small, and QUESTION.clear or more from Squatch's box, hat included.
{
  const { page, errors } = await open("party:P6");
  await page.evaluate(() => (window.requestAnimationFrame = () => 0));
  const view = await import(join(root, "src", "modules", "party-view.js"));
  const Q = view.QUESTION;
  const sizes = await page.evaluate(() => window.SSQ.engine().hallSizes());
  const rows = [];
  for (const id of ["camera", "backpack", "teal"]) {
    const g0 = (await st(page)).now.people[id];
    for (const [dx, dy] of [[0, 40], [0, 60], [-50, 10], [50, 10], [-40, 45], [40, 45], [0, -20]]) {
      const r = await page.evaluate(
        (id, dx, dy) => {
          const n = window.__ss.op,
            p = n.ch1PartyNow,
            g = p.people[id];
          n.sq.x = g.x + dx;
          n.sq.y = g.y + dy;
          // (a "?" filled all the way: since 2026-11-25 it starts at half size and grows, party-question.js)
          p.qs = { [id]: { k: 1, a: 1 } };
          p.pose = "stand";
          const P = CanvasRenderingContext2D.prototype,
            fill = P.fillText,
            c = document.querySelector("canvas"),
            k = c.width / 960,
            marks = [];
          P.fillText = function (t, x, y, ...r) {
            if (t === "?") {
              const m = this.getTransform();
              marks.push({ x: (m.a * x + m.c * y + m.e) / k, y: (m.b * x + m.d * y + m.f) / k, size: (parseFloat((this.font.match(/(\d+(\.\d+)?)px/) || [])[1]) * m.d) / k });
            }
            return fill.call(this, t, x, y, ...r);
          };
          window.__ss.drawFrame();
          P.fillText = fill;
          return { marks, g: { x: g.x, y: g.y }, sq: { x: n.sq.x, y: n.sq.y }, hat: window.SSQ.beat("ch1-party").now().worn.head };
        },
        id,
        dx,
        dy,
      );
      const k = sizes.squatch,
        box = { x0: r.sq.x - 22 * k, x1: r.sq.x + 22 * k, y0: r.sq.y - Q.top * k, y1: r.sq.y + 2 },
        // (drawMark: the words are 0.85 of the mark's size, 0.04 of it below its middle; its white oval is 0.46 by 0.56
        // of the size each side of the middle, and its outline 0.07)
        f = r.marks[0],
        m = f && { x: f.x, size: f.size / 0.85, y: f.y - (0.04 * f.size) / 0.85 },
        hx = m ? m.size * 0.5 : 0,
        hy = m ? m.size * 0.6 : 0,
        gap = m ? Math.hypot(Math.max(0, box.x0 - (m.x + hx), m.x - hx - box.x1), Math.max(0, box.y0 - (m.y + hy), m.y - hy - box.y1)) : -1;
      rows.push({ id, dx, dy, n: r.marks.length, hat: r.hat, gap: Math.round(gap), size: m && Math.round(m.size), byGuest: m ? Math.round(Math.abs(m.x - r.g.x)) : -1, aboveFeet: m ? m.y < r.g.y : false });
    }
  }
  g.check("in every place by a guest who sees him (top hat on), one \"?\" is drawn", rows.every((r) => r.n === 1 && r.hat === "tophat"), rows.filter((r) => r.n !== 1));
  g.check(`it keeps ${Q.clear} or more from Squatch, his top hat included (never over or near his head)`, rows.every((r) => r.gap >= Q.clear), rows.filter((r) => r.gap < Q.clear));
  g.check("it stays by its own guest (within 90 across, above his feet)", rows.every((r) => r.byGuest <= 90 && r.aboveFeet), rows.filter((r) => !(r.byGuest <= 90 && r.aboveFeet)));
  g.check(`it is small: about ${Math.round(Q.size * 100)}% of a grown-up's height (it was 64%)`, rows.every((r) => Math.abs(r.size - sizes.adult * Q.size) <= 2), [rows[0].size, sizes.adult]);
  g.check("no page errors (the \"?\" by the guest)", errors.length === 0, errors);
  await page.close();
}
await g.finish("party-round4");
