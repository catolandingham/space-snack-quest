/**
 * The group photo is back, started by TALK · camera tourist (Brian 2026-12-11, Snack Quest Chat: "Yes, photo back -
 * trigger idea is perfect"; src/modules/party-photo.js, party-game-starts.js). Judged by what happens, phone size:
 *   - the button's words are Brian's, the old photo words are back as they were, and the photo pays no stars;
 *   - the TALK button shows only close to the camera tourist, who stands by his tripod from the start; nothing starts by
 *     itself and no goal chip or glow shows before the press;
 *   - pressing it runs every step in order: pose, call ("Group photo!"), camera, gather, join, count ("Say cheese!", the
 *     gap glowing, JOIN · photo), flash, the Polaroid if he joined, then everyone walks back, and it is done;
 *   - joining the gap before the click shows the Polaroid; not joining shows none, and a miss counts as done;
 *   - it pays no stars, it runs once, and the party's floor clock stands still while it runs;
 *   - ↺ in the middle of it leaves the party working (and the photo can be started again);
 *   - the other five TALK games still start.
 *   node tests/party-photo-talk.mjs
 */
import { readFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { startGame, sleep, root } from "./game-page.mjs";

const OUT = join(root, "tests", "out", "party-stills");
mkdirSync(OUT, { recursive: true });
const PHONE = { width: 375, height: 812, isMobile: true, hasTouch: true, deviceScaleFactor: 1 };
const g = await startGame({ port: 9396, name: "party-photo-talk" });
const hall = await import(join(root, "src", "modules", "party-hall.js"));
const free = await import(join(root, "src", "modules", "party-free.js"));
const starts = await import(join(root, "src", "modules", "party-game-starts.js"));
const lines = await import(join(root, "src", "modules", "party-lines.js"));
const photo = await import(join(root, "src", "modules", "party-photo.js"));

async function open(beat = "party:P6") {
  const o = await g.open("?beat=" + beat, PHONE);
  await o.page.evaluate(() => (window.__ss.op.taught = new Set(["party-stare"])));
  await sleep(1400);
  return o;
}
const st = (page) =>
  page.evaluate(() => {
    const n = window.__ss.op,
      c = n.cur;
    return {
      now: window.SSQ.beat("ch1-party").now(),
      ctrl: !!n.ctrl,
      text: c ? (c.b ? c.b.text : c.text || "") : "",
      x: Math.round(n.sq.x),
      y: Math.round(n.sq.y),
      act: n.act ? n.act.verb + (n.act.cap ? " · " + n.act.cap : "") : "",
      chip: window.__ss.chipNow(),
      ring: n.lastRing && n.T - n.lastRing.T < 0.3 ? n.lastRing.id : "",
      stars: n.stars || 0,
      polaroid: !!document.querySelector('canvas[aria-label="group photo"]'),
      sway: 0,
    };
  });
const set = (page, f, arg) => page.evaluate(`(${f})(window.__ss.op.ch1PartyNow, window.__ss.op, ${JSON.stringify(arg || null)})`);
const place = (page, x, y) => page.evaluate((p) => ((window.__ss.op.sq.x = p[0]), (window.__ss.op.sq.y = p[1])), [x, y]);
const press = (page) => page.evaluate(() => (window.__ss.actionDown(), window.__ss.actionUp()));
const until = async (page, f, ms = 8000, onWait) => {
  const t0 = Date.now();
  for (;;) {
    const s = await st(page);
    if (f(s)) return s;
    if (Date.now() - t0 > ms) return null;
    onWait && (await onWait(s));
    await sleep(60);
  }
};
const holdStill = (page) =>
  set(
    page,
    (p, n, a) => {
      Object.values(p.people).forEach((q) => ((q.task = ""), (q.wait = 9999)));
      Object.assign(p.oct, { mode: "snacks" });
      Object.assign(p.people["octopus-guest"], { x: a[0], y: a[1], task: "octopus" });
    },
    [hall.OCTOPUS_SNACKS.x, hall.OCTOPUS_SNACKS.y],
  );
const nearCamera = async (page) => {
  const c = await page.evaluate(() => window.__ss.op.ch1PartyNow.people.camera);
  await place(page, c.x + 66, c.y + 6);
};
const bandOn = (page) => page.evaluate(() => window.__ss.op.ch1PartyNow.band);
const far = (page) => place(page, 120, 570);
const word = (id) => lines.partyLine(id);

// ---------- the words, the pay, the list ----------
g.check("TALK · camera tourist is the one new word", word("button-talk-camera") === "TALK · camera tourist");
g.check("the old photo words are back as they were", word("band-group-photo") === "Group photo!" && word("guest-cheese") === "Say cheese!" && word("button-join") === "JOIN · photo" && word("chip-join-photo") === "Squatch: join the group photo");
g.check("those four lines are no longer marked removed", ["band-group-photo", "guest-cheese", "button-join", "chip-join-photo"].every((id) => !lines.PARTY_LINES.find((l) => l.id === id).removed));
g.check("six games: the camera tourist is the sixth, and the pinned clock is still 180", starts.GAMES.length === 6 && starts.GAMES[5].who === "camera" && starts.GAMES[5].id === "photo" && free.COOL_HAT_SECONDS === 180, starts.GAMES.map((q) => q.who));
const photoSrc = readFileSync(join(root, "src", "modules", "party-photo.js"), "utf8");
g.check("the photo's file pays no stars (no addStars, no bonus number)", !/addStars|PHOTO_BONUS|STAR_SPLIT/.test(photoSrc));
g.check("the old 'seen for standing in the gap' rule stays out", !("photoSeen" in photo) && !/photoSeen/.test(readFileSync(join(root, "src", "modules", "party-free.js"), "utf8")));

// ---------- the button shows only close to the tourist ----------
{
  const { page, errors } = await open();
  await holdStill(page);
  await far(page);
  await sleep(500);
  let s = await st(page);
  g.check("far from everyone: no TALK button, no chip, no glow, no photo", !s.act.startsWith("TALK") && !s.chip && !s.ring && !s.now.shot, [s.act, s.chip, s.ring, s.now.shot]);
  g.check("the tourist stands in the hall with his tripod from the start", await page.evaluate(() => !!window.__ss.op.ch1PartyNow.people.camera) && photo.tripodOut({}));
  await nearCamera(page);
  s = await until(page, (q) => q.act === "TALK · camera tourist", 3000);
  g.check("standing close to the camera tourist: TALK · camera tourist", !!s, s && s.act);
  g.check("no goal chip and no glow on the tourist at the start", !!s && !s.chip && !s.ring, s && [s.chip, s.ring]);
  await sleep(2500);
  s = await st(page);
  g.check("nothing starts by itself: standing there for a while, no photo", !s.now.shot && s.act.startsWith("TALK"), [s.now.shot, s.act]);
  await far(page);
  s = await until(page, (q) => !q.act.startsWith("TALK"), 3000);
  g.check("stepping away: the button is gone", !!s, s && s.act);
  g.check("no page errors", errors.length === 0, errors);
  await page.close();
}

// ---------- the whole photo, joining the gap ----------
const run = async (join_) => {
  const { page, errors } = await open();
  await holdStill(page);
  await nearCamera(page);
  await until(page, (q) => q.act === "TALK · camera tourist", 3000);
  const before = await st(page);
  const clock = (q) => q.now.song * free.SONG_SECONDS + q.now.songT;
  await press(page);
  const cheese = { n: 0, overlap: 0, box: null },
    phases = [],
    texts = new Set(),
    seen = { claps: false, countAct: "", countChip: "", gatherAct: "", clock: [], flash: false };
  let joined = false,
    s;
  const t0 = Date.now();
  for (;;) {
    s = await st(page);
    const ph = s.now.shot ? s.now.shot.phase : "none";
    phases[phases.length - 1] !== ph && phases.push(ph);
    s.text && texts.add(s.text);
    s.now.shot && seen.clock.push(clock(s));
    ph === "gather" && !seen.gatherAct && s.act && (seen.gatherAct = s.act);
    ph === "count" && s.act === "JOIN · photo" && (seen.countAct = s.act);
    ph === "count" && s.chip && (seen.countChip = s.chip);
    s.now.flash > 0 && (seen.flash = true);
    if (ph === "count") {
      const b = await page.evaluate(() => (window.__ss.lastBubble && window.__ss.lastBubble.text === "Say cheese!" && performance.now() - window.__ss.lastBubble.at < 150 ? { x: window.__ss.lastBubble.x, y: window.__ss.lastBubble.y, w: window.__ss.lastBubble.w, h: window.__ss.lastBubble.h } : null));
      if (b) {
        cheese.n++;
        const ring = { x0: photo.PHOTO_ROW.squatch.x - 36, x1: photo.PHOTO_ROW.squatch.x + 36, y0: photo.PHOTO_ROW.squatch.y - 14, y1: photo.PHOTO_ROW.squatch.y + 14 };
        b.x < ring.x1 && b.x + b.w > ring.x0 && b.y < ring.y1 && b.y + b.h > ring.y0 && cheese.overlap++;
        cheese.box = b;
      }
    }
    if (ph === "count" && s.act === "JOIN · photo" && join_ && !joined) {
      joined = true;
      await press(page);
    }
    if (ph === "polaroid" || ph === "done" || Date.now() - t0 > 60000) break;
    if (ph === "back" && !join_) break;
    await sleep(50);
  }
  return { page, errors, before, phases, texts, seen, s, clock, cheese };
};

{
  const r = await run(true);
  const { page } = r;
  // the "Say cheese!" bubble must not cover the gap's ring (the one thing to see in the count): sampled over the count
  g.check('"Say cheese!" is up in the count and its box does not overlap the gap ring\'s box', r.cheese && r.cheese.n > 0 && r.cheese.overlap === 0, r.cheese);
  const lived = await page.evaluate(() => (window.__ss.op.log || []).filter((l) => l.k === "live").map((l) => l.text));
  r.texts.clear();
  lived.forEach((t) => r.texts.add(t));
  const order = ["pose", "call", "camera", "gather", "join", "count", "flash", "polaroid"];
  const idx = order.map((k) => r.phases.indexOf(k));
  g.check("pressing it runs every step, in order: pose, call, camera, gather, join, count, flash, polaroid", idx.every((v, i) => v >= 0 && (i === 0 || v > idx[i - 1])), r.phases);
  g.check("it starts at the pose (the old settle step is not there)", r.phases[0] === "pose", r.phases);
  g.check('one Croc Boy calls "Group photo!"', r.texts.has("Group photo!"), [...r.texts]);
  g.check('"Say cheese!" is said at the count', r.texts.has("Say cheese!"), [...r.texts]);
  g.check("before the count no JOIN button shows (only in the count)", !/JOIN/.test(r.seen.gatherAct), r.seen.gatherAct);
  g.check("in the count the button is JOIN · photo and the chip is the old words", r.seen.countAct === "JOIN · photo" && r.seen.countChip === "Squatch: join the group photo", [r.seen.countAct, r.seen.countChip]);
  g.check("the click flashes", r.seen.flash);
  g.check("the floor clock stands still from the press to the Polaroid", Math.max(...r.seen.clock) - Math.min(...r.seen.clock) < 0.05 && Math.abs(r.seen.clock[0] - (r.before.now.song * free.SONG_SECONDS + r.before.now.songT)) < 0.5, [Math.min(...r.seen.clock), Math.max(...r.seen.clock)]);
  const s = await until(page, (q) => q.polaroid, 4000);
  g.check("he joined the gap before the click: the Polaroid fills the screen", !!s && r.s.now.shot.got === true, [!!s, r.s.now.shot]);
  await sleep(900);
  await page.touchscreen.tap(190, 400);
  const e = await until(page, (q) => !q.polaroid && q.now.shot && q.now.shot.phase === "done", 25000);
  g.check("a tap closes it, everyone walks back, and it is done: done.photo, band playing, he has control", !!e && e.now.done.photo === true && e.ctrl && (await bandOn(page)) === true, e && [e.now.done, e.ctrl]);
  g.check("it paid no stars", e.stars === r.before.stars, [r.before.stars, e.stars]);
  await page.evaluate(() => window.SSQ.beat("ch1-party").restart());
  await sleep(600);
  const kept = await st(page);
  g.check("↺ after the photo keeps it: done, and the Polaroid he is in is still on record for Mops", kept.now.done.photo === true && kept.now.shot && kept.now.shot.phase === "done" && kept.now.shot.got === true, [kept.now.done, kept.now.shot]);
  await nearCamera(page);
  await holdStill(page);
  await sleep(600);
  const again = await st(page);
  g.check("it runs once: no TALK · camera tourist any more", !again.act.startsWith("TALK"), again.act);
  g.check("no page errors", r.errors.length === 0, r.errors);
  await page.close();
}

// ---------- not joining: no Polaroid, and a miss counts as done ----------
{
  const r = await run(false);
  const { page } = r;
  g.check("not joining: the click comes and the photo is taken without him", r.phases.includes("flash") && !r.phases.includes("polaroid") && r.s.now.shot && r.s.now.shot.got === false, r.phases);
  const e = await until(page, (q) => q.now.shot && q.now.shot.phase === "done", 25000);
  g.check("no Polaroid shows, and a miss counts as done", !!e && !e.polaroid && e.now.done.photo === true && e.ctrl, e && [e.polaroid, e.now.done]);
  g.check("it paid no stars either way", e.stars === r.before.stars, [r.before.stars, e.stars]);
  await page.close();
}

// ---------- the night's end includes it ----------
{
  const { page } = await open();
  await holdStill(page);
  await page.evaluate(() => window.SSQ.registerHitBalloon({ start: () => {} }));
  await set(page, (p) => (p.done = { dance: true, octopus: true, snacks: true, official: true, balloon: true }));
  await sleep(1500);
  let s = await st(page);
  g.check("five of six done (all but the photo): the party goes on", s.now.scene === "P6", s.now.scene);
  await set(page, (p) => (p.done.photo = true));
  s = await until(page, (q) => q.now.scene === "P8b", 4000);
  g.check("all six done: closing time starts", !!s, s && s.now.scene);
  await page.close();
}
{
  // never in the middle of the photo
  const { page } = await open();
  await holdStill(page);
  await nearCamera(page);
  await until(page, (q) => q.act === "TALK · camera tourist", 3000);
  await press(page);
  await until(page, (q) => q.now.shot, 2000);
  await page.evaluate((a) => ((window.__ss.op.ch1PartyNow.song = 2), (window.__ss.op.ch1PartyNow.songT = a - 0.3)), free.SONG_SECONDS);
  await sleep(2500);
  const s = await st(page);
  g.check("the floor time nearly up but the photo is on: it goes on and the night waits", s.now.scene === "P6" && !!s.now.shot, [s.now.scene, s.now.shot]);
  await page.close();
}

// ---------- ↺ in the middle ----------
{
  const { page, errors } = await open();
  await holdStill(page);
  await nearCamera(page);
  await until(page, (q) => q.act === "TALK · camera tourist", 3000);
  await press(page);
  await until(page, (q) => q.now.shot && q.now.shot.phase === "gather", 15000);
  await page.evaluate(() => window.SSQ.beat("ch1-party").restart());
  await sleep(700);
  let s = await st(page);
  g.check("↺ mid-photo: back inside his door, P6, no photo running, he has control, the clock runs", s.now.scene === "P6" && !s.now.shot && s.ctrl && !s.polaroid && Math.hypot(s.x - hall.SPOTS.doorway.x, s.y - hall.SPOTS.doorway.y) < 3, [s.now.scene, s.now.shot, s.ctrl, s.x, s.y]);
  g.check("↺ mid-photo: the photo is not counted as done, and the band plays", !s.now.done.photo && (await bandOn(page)) === true, s.now.done);
  await holdStill(page);
  await nearCamera(page);
  s = await until(page, (q) => q.act === "TALK · camera tourist", 3000);
  g.check("after ↺ the tourist offers the photo again", !!s, s && s.act);
  await press(page);
  s = await until(page, (q) => q.now.shot && q.now.shot.phase === "call", 4000);
  g.check("and it plays again from the pose", !!s);
  g.check("no page errors", errors.length === 0, errors);
  await page.close();
}

// ---------- the other five still start ----------
{
  const { page, errors } = await open();
  await holdStill(page);
  const beside = async (who) => {
    const at = await page.evaluate((w) => {
      const p = window.__ss.op.ch1PartyNow;
      return w === "bartender" ? { x: 780, y: 497 } : w === "isfred" ? { x: p.isfred.x - 70, y: p.isfred.y + 30 } : { x: p.people[w].x - 66, y: p.people[w].y + 6 };
    }, who);
    await place(page, at.x, at.y);
  };
  const cases = [
    ["teal", "TALK · dancer"],
    ["isfred", "TALK · Isfred"],
    ["bartender", "TALK · bartender"],
    ["robot", "TALK · robot"],
  ];
  for (const [who, words] of cases) {
    who === "robot" && (await page.evaluate(() => window.SSQ.registerHitBalloon({ start: () => {} })));
    await far(page);
    await beside(who);
    const s = await until(page, (q) => q.act === words, 3000);
    g.check(`${words} still shows beside them`, !!s, s && s.act);
  }
  await set(page, (p, n, a) => ((p.people["octopus-guest"].x = a[0]), (p.people["octopus-guest"].y = a[1]), (p.oct.mode = "snacks")), [hall.OCTOPUS_SNACKS.x, hall.OCTOPUS_SNACKS.y]);
  await place(page, hall.OCTOPUS_SNACKS.x - 60, hall.OCTOPUS_SNACKS.y - 10);
  const s = await until(page, (q) => q.act === "TALK · octopus", 3000);
  g.check("TALK · octopus still shows beside him", !!s, s && s.act);
  // pressing TALK · dancer still opens the dance, and TALK buttons are not offered during the photo
  await far(page);
  await beside("teal");
  await until(page, (q) => q.act === "TALK · dancer", 3000);
  await press(page);
  const d = await until(page, (q) => q.now.dance, 3000);
  g.check("TALK · dancer still opens the dance", !!d, d && d.now.dance);
  g.check("no page errors", errors.length === 0, errors);
  await page.close();
}
{
  const { page } = await open();
  await holdStill(page);
  await nearCamera(page);
  await until(page, (q) => q.act === "TALK · camera tourist", 3000);
  await press(page);
  await until(page, (q) => q.now.shot, 2000);
  await place(page, 520, 450);
  const t = await page.evaluate(() => window.__ss.op.ch1PartyNow.people.teal);
  await place(page, t.x - 66, t.y + 6);
  await sleep(500);
  const s = await st(page);
  g.check("during the photo no other TALK button is offered", !s.act.startsWith("TALK"), s.act);
  await page.close();
}

await g.finish("party-photo-talk");
