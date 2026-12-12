/**
 * The party's games start when Squatch talks to someone (Brian 2026-12-05; his clicks of 2026-12-06; the design note on
 * PR #173; src/modules/party-game-starts.js). Judged by what happens, phone size:
 *   - the five TALK words are exactly Brian's; the robot's invite line is exactly the approved one;
 *   - nothing starts by itself: standing right beside the octopus (the old "?" trigger) or beside anyone does nothing,
 *     and no goal chip or glow shows who is left;
 *   - the TALK button shows only while Squatch stands close to that person, and not far from them;
 *   - each of the five starts its own game when pressed (the friend dance, the octopus's hug, the snack close-up, the
 *     official dance by Isfred, and Hit Balloon through its hook, which the robot only has once the game is in the build);
 *   - the party's 3 minutes are floor time: the clock stands still during each game and runs on the floor;
 *   - a loss counts as done (GIVE UP in Spacesuit Parkour, which replaces the octopus's chase; Hit Balloon's loss), and a
 *     game is done after it, back on the floor;
 *   - the night ends when every game is done, or when the floor time runs out, and never in the middle of a game.
 *   node tests/party-talk-start.mjs
 */
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { startGame, sleep, root } from "./game-page.mjs";
import { quickParkour, parkourUp, giveUpParkour } from "./party-talk-helpers.mjs";

const OUT = join(root, "tests", "out", "party-stills");
mkdirSync(OUT, { recursive: true });
const PHONE = { width: 375, height: 812, isMobile: true, hasTouch: true, deviceScaleFactor: 1 };
const g = await startGame({ port: 9390, name: "party-talk-start" });
const hall = await import(join(root, "src", "modules", "party-hall.js"));
const free = await import(join(root, "src", "modules", "party-free.js"));
const starts = await import(join(root, "src", "modules", "party-game-starts.js"));
const lines = await import(join(root, "src", "modules", "party-lines.js"));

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
      cur: c ? c.k : "",
      text: c ? (c.b ? c.b.text : c.text || "") : "",
      x: Math.round(n.sq.x),
      y: Math.round(n.sq.y),
      act: n.act ? n.act.verb + (n.act.cap ? " · " + n.act.cap : "") : "",
      chip: window.__ss.chipNow(),
      ring: n.lastRing && n.T - n.lastRing.T < 0.3 ? n.lastRing.id : "",
      full: !!document.querySelector('canvas[aria-label="dance"]'),
    };
  });
// Writes into the party's state (the test sets a place or a clock, never the result it checks).
const set = (page, f, arg) => page.evaluate(`(${f})(window.__ss.op.ch1PartyNow, window.__ss.op, ${JSON.stringify(arg || null)})`);
const place = (page, x, y) => page.evaluate((p) => ((window.__ss.op.sq.x = p[0]), (window.__ss.op.sq.y = p[1])), [x, y]);
const press = (page) => page.evaluate(() => (window.__ss.actionDown(), window.__ss.actionUp()));
const next = (page) => page.evaluate(() => window.__ss.opTap());
const until = async (page, f, ms = 8000, onWait) => {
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
// Squatch beside a person, on the room's side of them (a step short of where guests keep clear of him)
const beside = async (page, who) => {
  const at = await page.evaluate((w) => {
    const p = window.__ss.op.ch1PartyNow;
    return w === "bartender" ? { x: 780, y: 497 } : w === "isfred" ? { x: p.isfred.x - 70, y: p.isfred.y + 30 } : { x: p.people[w].x - 66, y: p.people[w].y + 6 };
  }, who);
  await place(page, at.x, at.y);
};
// Puts every guest still, so a test standing beside one is not walked away from
// (the octopus waits at the snacks, where the game puts him)
const holdStill = (page) =>
  set(page, (p, n, a) => {
    Object.values(p.people).forEach((q) => ((q.task = ""), (q.wait = 9999)));
    Object.assign(p.oct, { mode: "snacks" });
    Object.assign(p.people["octopus-guest"], { x: a[0], y: a[1], task: "octopus" });
  }, [hall.OCTOPUS_SNACKS.x, hall.OCTOPUS_SNACKS.y]);

// ---------- the words ----------
const word = (id) => lines.partyLine(id);
g.check("TALK · dancer is Brian's word", word("button-talk-dancer") === "TALK · dancer");
g.check("TALK · octopus is Brian's word", word("button-talk-octopus") === "TALK · octopus");
g.check("TALK · bartender is Brian's word", word("button-talk-bartender") === "TALK · bartender");
g.check("TALK · Isfred is Brian's word", word("button-talk-isfred") === "TALK · Isfred");
g.check("TALK · robot is Brian's word", word("button-talk-robot") === "TALK · robot");
g.check("the robot's invite line is the approved one, word for word", word("robot-invite") === "Hey, you look like you'd be good at fight balloon! Get on that stage");
g.check("the six games are the dancer, the octopus, the bartender, Isfred, the robot and the camera tourist, and the pinned clock is still 180", starts.GAMES.map((q) => q.who).join() === "teal,octopus-guest,bartender,isfred,robot,camera" && free.COOL_HAT_SECONDS === 180);

// ---------- nothing starts by itself, no glow ----------
{
  const { page, errors } = await open();
  await holdStill(page);
  await set(page, (p) => ((p.ft = 500), (p.song = 0), (p.songT = 0)));
  const oc = (await st(page)).now.people["octopus-guest"];
  await set(page, (p) => ((p.oct.mode = "snacks"), p.oct.qT = 0));
  await place(page, oc.x - 66, oc.y + 4);
  let chips = 0,
    rings = 0,
    started = "";
  for (let i = 0; i < 40; i++) {
    const s = await st(page);
    s.chip && chips++;
    s.ring && rings++;
    (s.now.oct.mode !== "snacks" || s.now.dance || s.now.snack || s.now.shot) && (started = JSON.stringify([s.now.oct.mode, !!s.now.dance, !!s.now.snack, s.now.shot]));
    await sleep(150);
  }
  g.check("standing right beside the octopus for six seconds, long after the first minute: he does not start, nothing opens", started === "", started);
  g.check("no goal chip and no glow shows who is left", chips === 0 && rings === 0, { chips, rings });
  const s = await st(page);
  g.check("no group photo and no conga start by themselves, and the song is still the first", !s.now.shot && !(s.now.conga && s.now.conga.on) && s.now.song === 0, [s.now.shot, s.now.conga, s.now.song]);
  g.check("no page errors", errors.length === 0, errors);
  await page.close();
}

// ---------- the button shows only close to that person ----------
{
  const { page, errors } = await open();
  await holdStill(page);
  await set(page, (p) => (p.oct.mode = "snacks"));
  const oc = await page.evaluate(() => window.__ss.op.ch1PartyNow.people["octopus-guest"]);
  // far from everyone: the bottom-left corner of the floor
  await place(page, 120, 570);
  await sleep(500);
  let s = await st(page);
  g.check("far from everyone, no TALK button", !s.act.startsWith("TALK"), s.act);
  const cases = [
    ["teal", "TALK · dancer"],
    ["isfred", "TALK · Isfred"],
    ["bartender", "TALK · bartender"],
  ];
  for (const [who, words] of cases) {
    await beside(page, who);
    s = await until(page, (q) => q.act === words, 3000);
    g.check(`standing close to ${who}: the button is ${words}`, !!s, s ? s.act : await st(page).then((q) => ({ ...q, now: undefined })));
    await place(page, 120, 570);
    s = await until(page, (q) => !q.act.startsWith("TALK"), 3000);
    g.check(`stepping away from ${who}: the button is gone`, !!s, s && s.act);
  }
  await place(page, hall.OCTOPUS_SNACKS.x - 60, hall.OCTOPUS_SNACKS.y - 10);
  await set(page, (p, n, a) => ((p.people["octopus-guest"].x = a[0]), (p.people["octopus-guest"].y = a[1])), [hall.OCTOPUS_SNACKS.x, hall.OCTOPUS_SNACKS.y]);
  s = await until(page, (q) => q.act === "TALK · octopus", 3000);
  g.check("standing close to the octopus, waiting at the snacks: TALK · octopus", !!s, s && s.act);
  await still(page, "talk-button-octopus");
  await place(page, 120, 570);
  s = await until(page, (q) => !q.act.startsWith("TALK"), 3000);
  g.check("stepping away from the octopus: the button is gone", !!s, s && s.act);
  await page.evaluate(() => window.SSQ.registerHitBalloon(null));
  await beside(page, "robot");
  await sleep(500);
  s = await st(page);
  g.check("the robot has no TALK button while Hit Balloon is not in the game", !s.act.startsWith("TALK"), s.act);
  await page.evaluate(() => window.SSQ.registerHitBalloon({ start: (cb) => (window.__balloonEnd = cb) }));
  s = await until(page, (q) => q.act === "TALK · robot", 3000);
  g.check("once Hit Balloon is in the game, standing close to the robot: TALK · robot", !!s, s && s.act);
  g.check("no page errors", errors.length === 0, errors);
  await page.close();
}

// ---------- each of the five starts its own game ----------
{
  const { page, errors } = await open();
  await holdStill(page);
  const back = async () => {
    // "Back to the party" on the dance's end screen
    await page.waitForFunction(() => ((d) => d && d.over && d.seen && d.seen.end)(window.__ss.op.ch1PartyNow.dance), { timeout: 8000 });
    const at = await page.evaluate(() => window.__ss.op.ch1PartyNow.dance.seen.end.back);
    await page.touchscreen.tap(at.x, at.y);
  };
  // 1: the friend dance
  await beside(page, "teal");
  await until(page, (q) => q.act === "TALK · dancer", 3000);
  await press(page);
  let s = await until(page, (q) => q.full && q.now.dance, 3000);
  g.check("TALK · dancer opens the dance screen, as the friend's challenge", !!s && s.now.dance, s && s.now.dance);
  const kind1 = await page.evaluate(() => window.__ss.op.ch1PartyNow.dance.kind);
  g.check("it is the friend dance", kind1 === "friend", kind1);
  await still(page, "talk-friend-dance");
  await set(page, (p) => ((p.dance.over = true), (p.dance.level = p.dance.level || 0)));
  await back();
  s = await until(page, (q) => !q.full && q.ctrl && !q.now.dance, 4000);
  g.check("a routine over (a miss counts), the friend dance is done and he is back on the floor with control", !!s && s.now.done.dance === true && s.now.scene === "P6", s && s.now.done);
  // 2: the official dance
  await beside(page, "isfred");
  await until(page, (q) => q.act === "TALK · Isfred", 3000);
  await press(page);
  s = await until(page, (q) => q.full && q.now.dance, 3000);
  const kind2 = s && (await page.evaluate(() => window.__ss.op.ch1PartyNow.dance.kind));
  g.check("TALK · Isfred opens the same dance screen as his official show", !!s && kind2 === "official", kind2);
  await set(page, (p) => ((p.dance.over = true), (p.dance.level = p.dance.level || 0)));
  await back();
  s = await until(page, (q) => !q.full && q.ctrl && !q.now.dance, 4000);
  g.check("the official dance is done on its own, and he is back on the floor", !!s && s.now.done.official === true && s.now.scene === "P6", s && s.now.done);
  // 3: the snack bar
  await beside(page, "bartender");
  await until(page, (q) => q.act === "TALK · bartender", 3000);
  await press(page);
  s = await until(page, (q) => !!q.now.snack, 5000);
  g.check("TALK · bartender opens the snack close-up", !!s && s.now.snack, s && s.now.snack);
  await still(page, "talk-snack-close-up");
  await page.close();
  // 4: the octopus
  const o = await open();
  const pg = o.page;
  await holdStill(pg);
  await set(pg, (p) => (p.oct.mode = "snacks"));
  await set(pg, (p, n, a) => ((p.people["octopus-guest"].x = a[0]), (p.people["octopus-guest"].y = a[1])), [hall.OCTOPUS_SNACKS.x, hall.OCTOPUS_SNACKS.y]);
  await place(pg, hall.OCTOPUS_SNACKS.x - 60, hall.OCTOPUS_SNACKS.y - 10);
  await until(pg, (q) => q.act === "TALK · octopus", 3000);
  await press(pg);
  s = await until(pg, (q) => q.cur === "bub", 3000);
  g.check("TALK · octopus: he says \"*hic* Fellow tourist!\"", !!s && s.text === "*hic* Fellow tourist!", s && s.text);
  await next(pg);
  s = await until(pg, (q) => q.now.oct.mode === "hug", 4000);
  g.check("then he lunges and hugs him (the trip's first part)", !!s && s.now.oct.hugs === 1, s && s.now.oct);
  await pg.close();
  // 5: Hit Balloon, through its hook
  const r = await open();
  const pr = r.page;
  await holdStill(pr);
  await pr.evaluate(() => (window.SSQ.registerHitBalloon({ start: (cb) => ((window.__balloonEnd = cb), (window.__balloonStarted = (window.__balloonStarted || 0) + 1)) })));
  await beside(pr, "robot");
  await until(pr, (q) => q.act === "TALK · robot", 3000);
  await press(pr);
  s = await until(pr, (q) => q.cur === "bub", 3000);
  g.check("TALK · robot: the robot says the approved invite line, word for word", !!s && s.text === "Hey, you look like you'd be good at fight balloon! Get on that stage", s && s.text);
  await next(pr);
  await sleep(600);
  const started = await pr.evaluate(() => window.__balloonStarted || 0);
  g.check("then Hit Balloon starts through its hook, once", started === 1, started);
  g.check("no page errors", errors.length === 0 && o.errors.length === 0 && r.errors.length === 0, [errors, o.errors, r.errors]);
  await pr.close();
}

// ---------- the real Hit Balloon page, in a frame ----------
{
  const { page, errors } = await open();
  await holdStill(page);
  await beside(page, "robot");
  await until(page, (q) => q.act === "TALK · robot", 3000);
  await press(page);
  let s = await until(page, (q) => q.cur === "bub", 3000);
  g.check("the real build: TALK · robot says the invite line first", !!s && s.text === "Hey, you look like you'd be good at fight balloon! Get on that stage", s && s.text);
  await next(page);
  await page.waitForSelector("#ssq-hit-balloon", { timeout: 5000 });
  const fr = page.frames().find((f) => f.url().includes("hit-balloon.html"));
  g.check("Hit Balloon opens in a frame over the party, without its own intro", !!fr && /cut=0/.test(fr.url()), fr && fr.url());
  await fr.waitForSelector("canvas#hit-balloon", { timeout: 8000 });
  const on = await page.evaluate(() => !!window.__ss.op.ch1PartyNow.balloon);
  g.check("while it plays the party knows a game is on", on);
  const t0 = await page.evaluate(() => window.__ss.op.ch1PartyNow.songT);
  await sleep(1500);
  const t1 = await page.evaluate(() => window.__ss.op.ch1PartyNow.songT);
  g.check("the clock did not move during Hit Balloon", t1 === t0, [t0, t1]);
  // the page says it is over (what its NEXT button does): a loss counts and he is back on the floor
  await fr.evaluate(() => window.parent.postMessage({ ssqHitBalloon: { won: false, score: [1, 7] } }, "*"));
  s = await until(page, (q) => q.ctrl && q.now.done.balloon, 4000);
  g.check("Hit Balloon over (a loss): it counts as done, he is back on the floor with control", !!s && s.now.scene === "P6" && !(await page.evaluate(() => window.__ss.op.ch1PartyNow.balloon)), s && [s.now.done, s.now.scene]);
  g.check("the frame is gone", (await page.$("#ssq-hit-balloon")) === null);
  g.check("no page errors with the real page", errors.length === 0, errors);
  await page.close();
}

// ---------- Hit Balloon that does not load, and the clock from the press ----------
{
  const { page, errors } = await open();
  await holdStill(page);
  await page.setRequestInterception(true);
  page.on("request", (r) => (r.url().includes("hit-balloon.html") ? r.abort() : r.continue()));
  await beside(page, "robot");
  await until(page, (q) => q.act === "TALK · robot", 3000);
  await press(page);
  const flag = await page.evaluate(() => !!window.__ss.op.ch1PartyNow.balloon);
  g.check("the clock stops from the press on TALK · robot (before the invite line is done)", flag);
  const a = await page.evaluate(() => window.__ss.op.ch1PartyNow.songT);
  await sleep(900);
  const b = await page.evaluate(() => window.__ss.op.ch1PartyNow.songT);
  g.check("the floor clock did not move while the invite line was up", a === b, [a, b]);
  await until(page, (q) => q.cur === "bub", 3000);
  await next(page);
  const s = await until(page, (q) => q.ctrl && q.now.done.balloon, 14000);
  g.check("the page never loads: the frame goes after about 8 s, it counts as done, he has control, nothing new is said", !!s && (await page.$("#ssq-hit-balloon")) === null && !(await page.evaluate(() => window.__ss.op.ch1PartyNow.balloon)), s && s.now.done);
  g.check("no page errors when the page does not load", errors.length === 0, errors);
  await page.close();
}
{
  // the module alone: no "ready" in time, or an error, ends it as a loss exactly once; a result after that is ignored
  const bal = await import(join(root, "src", "modules", "party-balloon.js"));
  const mk = () => {
    const w = { fns: {}, timers: [], addEventListener(t, f) { this.fns[t] = f; }, removeEventListener(t) { delete this.fns[t]; }, setTimeout(f, ms) { this.timers.push([f, ms]); return this.timers.length; }, clearTimeout() {} };
    const fr = { listeners: {}, addEventListener(t, f) { this.listeners[t] = f; }, setAttribute() {}, style: {}, removed: 0, remove() { this.removed++; }, contentWindow: {} };
    const d = { createElement: () => fr, body: { appendChild() {} } };
    return { w, fr, d };
  };
  let { w, fr, d } = mk();
  const got = [];
  bal.mountHitBalloon(d, w, (r) => got.push(r));
  g.check("the load wait is about 8 seconds", w.timers[0] && w.timers[0][1] === 8000, w.timers);
  w.timers[0][0]();
  w.fns.message && w.fns.message({ data: { ssqHitBalloon: { won: true } }, source: fr.contentWindow });
  g.check("no ready in time: the frame goes and it ends once, as a loss", got.length === 1 && got[0] === "loss" && fr.removed === 1, [got, fr.removed]);
  ({ w, fr, d } = mk());
  const got2 = [];
  bal.mountHitBalloon(d, w, (r) => got2.push(r));
  fr.listeners.error();
  g.check("an error in the frame ends it as a loss", got2.length === 1 && got2[0] === "loss" && fr.removed === 1, got2);
  ({ w, fr, d } = mk());
  const got3 = [];
  const leave = bal.mountHitBalloon(d, w, (r) => got3.push(r));
  w.fns.message({ data: { ssqHitBalloon: { ready: true } }, source: fr.contentWindow });
  w.fns.message({ data: { ssqHitBalloon: { won: true } }, source: fr.contentWindow });
  g.check("ready then a win: ends once as a win", got3.length === 1 && got3[0] === "win" && typeof leave === "function", got3);
}
{
  // TALK · bartender: the clock stops while he walks to the bar
  const { page } = await open();
  await holdStill(page);
  await beside(page, "bartender");
  await until(page, (q) => q.act === "TALK · bartender", 3000);
  await press(page);
  const on = await page.evaluate(() => !!window.__ss.op.ch1PartyNow.trip || !!window.__ss.op.ch1PartyNow.snack);
  g.check("the clock stops from the press on TALK · bartender (the walk to the bar)", on);
  await page.close();
}

// ---------- the clock counts floor time only ----------
{
  const { page } = await open();
  await holdStill(page);
  const clock = (q) => q.now.song * free.SONG_SECONDS + q.now.songT;
  const c0 = clock(await st(page));
  await sleep(2500);
  const c1 = clock(await st(page));
  g.check("on the floor the clock runs", c1 - c0 > 2 && c1 - c0 < 3.5, [c0, c1]);
  // during the friend dance
  await beside(page, "teal");
  await until(page, (q) => q.act === "TALK · dancer", 3000);
  await press(page);
  await until(page, (q) => q.full, 3000);
  const d0 = clock(await st(page));
  await sleep(3000);
  const d1 = clock(await st(page));
  g.check("during a dance the clock stands still", Math.abs(d1 - d0) < 0.05, [d0, d1]);
  await page.close();
}
{
  const { page } = await open();
  await holdStill(page);
  const clock = (q) => q.now.song * free.SONG_SECONDS + q.now.songT;
  await beside(page, "bartender");
  await until(page, (q) => q.act === "TALK · bartender", 3000);
  await press(page);
  await until(page, (q) => !!q.now.snack, 5000);
  const a = clock(await st(page));
  await sleep(2500);
  const b = clock(await st(page));
  g.check("during the snack close-up the clock stands still", Math.abs(b - a) < 0.05, [a, b]);
  await page.close();
}
{
  const { page } = await open();
  await holdStill(page);
  const clock = (q) => q.now.song * free.SONG_SECONDS + q.now.songT;
  await set(page, (p, n, a) => ((p.oct.mode = "snacks"), (p.people["octopus-guest"].x = a[0]), (p.people["octopus-guest"].y = a[1])), [hall.OCTOPUS_SNACKS.x, hall.OCTOPUS_SNACKS.y]);
  await place(page, hall.OCTOPUS_SNACKS.x - 60, hall.OCTOPUS_SNACKS.y - 10);
  await until(page, (q) => q.act === "TALK · octopus", 3000);
  await press(page);
  // the hug and his lines (the floor clock runs while he talks; the trip starts when his arms are out and he chases)
  await until(page, (q) => q.cur === "bub", 3000);
  await next(page);
  await until(page, (q) => q.now.oct.mode === "hug", 4000);
  await sleep(1500);
  // his thought, then Spacesuit Parkour (it replaces the top-down chase, party-parkour.js)
  await quickParkour(page);
  await until(page, (q) => q.cur === "bub", 4000);
  await next(page);
  const s1 = await until(page, (q) => q.now.oct.mode === "parkour", 4000);
  g.check("Spacesuit Parkour begins", !!s1 && (await parkourUp(page)), s1 && s1.now.oct);
  const a = clock(await st(page));
  await sleep(2000);
  const b = clock(await st(page));
  g.check("while Spacesuit Parkour is up the clock stands still", Math.abs(b - a) < 0.05, [a, b]);
  await page.close();
}
{
  const { page } = await open();
  await holdStill(page);
  await page.evaluate(() => window.SSQ.registerHitBalloon({ start: (cb) => (window.__balloonEnd = cb) }));
  const clock = (q) => q.now.song * free.SONG_SECONDS + q.now.songT;
  await beside(page, "robot");
  await until(page, (q) => q.act === "TALK · robot", 3000);
  await press(page);
  await until(page, (q) => q.cur === "bub", 3000);
  await next(page);
  await page.waitForFunction(() => !!window.__balloonEnd, { timeout: 4000 });
  const a = clock(await st(page));
  await sleep(2500);
  const b = clock(await st(page));
  g.check("during Hit Balloon the clock stands still", Math.abs(b - a) < 0.05, [a, b]);
  await page.evaluate(() => window.__balloonEnd("loss"));
  const s = await until(page, (q) => q.ctrl && q.now.done.balloon, 3000);
  g.check("a Hit Balloon loss counts as done, and he is back on the floor with control", !!s && s.now.scene === "P6" && !s.now.balloon, s && [s.now.done, s.now.scene]);
  await sleep(1500);
  const c = clock(await st(page));
  g.check("back on the floor the clock runs again", c - b > 1, [b, c]);
  await page.close();
}

// ---------- a loss counts ----------
{
  const { page } = await open();
  await holdStill(page);
  // Spacesuit Parkour lost and given up (GIVE UP): the octopus counts as done
  await set(page, (p, n, a) => ((p.oct.said = true), (p.oct.mode = "snacks"), (p.people["octopus-guest"].x = a[0]), (p.people["octopus-guest"].y = a[1])), [hall.OCTOPUS_SNACKS.x, hall.OCTOPUS_SNACKS.y]);
  await place(page, hall.OCTOPUS_SNACKS.x - 60, hall.OCTOPUS_SNACKS.y - 10);
  await quickParkour(page);
  await until(page, (q) => q.act === "TALK · octopus", 3000);
  await press(page);
  await until(page, (q) => q.now.oct.mode === "parkour", 3000);
  const gave = await giveUpParkour(page);
  const s = await st(page);
  g.check("GIVE UP in Spacesuit Parkour (a loss) counts the octopus as done, back on the floor", gave && s.now.done.octopus && s.ctrl, s && s.now.done);
  await page.close();
}

// ---------- the night ends at the right times ----------
{
  // every game in the build done (five without Hit Balloon, the photo included): the night ends
  const { page } = await open();
  await holdStill(page);
  await page.evaluate(() => window.SSQ.registerHitBalloon(null));
  await set(page, (p) => (p.done = { dance: true, octopus: true, snacks: true, photo: true }));
  await sleep(1200);
  let s = await st(page);
  g.check("four of five done: the party goes on", s.now.scene === "P6", s.now.scene);
  await set(page, (p) => (p.done.official = true));
  s = await until(page, (q) => q.now.scene === "P8b", 4000);
  g.check("all the games in the game done: closing time starts (the ending the game already has)", !!s, s && s.now.scene);
  await page.close();
}
{
  const { page } = await open();
  await holdStill(page);
  await page.evaluate(() => window.SSQ.registerHitBalloon({ start: () => {} }));
  await set(page, (p) => (p.done = { dance: true, octopus: true, snacks: true, official: true, photo: true }));
  await sleep(1500);
  let s = await st(page);
  g.check("with Hit Balloon in the game, five of six done: the party goes on", s.now.scene === "P6", s.now.scene);
  await set(page, (p) => (p.done.balloon = true));
  s = await until(page, (q) => q.now.scene === "P8b", 4000);
  g.check("all six done: closing time starts", !!s, s && s.now.scene);
  await page.close();
}
{
  // the floor time runs out with games left
  const { page } = await open();
  await holdStill(page);
  await page.evaluate((a) => ((window.__ss.op.ch1PartyNow.song = 2), (window.__ss.op.ch1PartyNow.songT = a - 0.4)), free.SONG_SECONDS);
  const s = await until(page, (q) => q.now.scene === "P8b", 4000);
  g.check("the third song's floor time up with games left: closing time starts", !!s && !s.now.done.dance, s && s.now.done);
  await page.close();
}
{
  // never in the middle of a game: the clock is paused in a dance, and closing waits for the dance to be left
  const { page } = await open();
  await holdStill(page);
  await beside(page, "teal");
  await until(page, (q) => q.act === "TALK · dancer", 3000);
  await press(page);
  await until(page, (q) => q.full, 3000);
  await page.evaluate((a) => ((window.__ss.op.ch1PartyNow.song = 2), (window.__ss.op.ch1PartyNow.songT = a - 0.3)), free.SONG_SECONDS);
  await sleep(2500);
  let s = await st(page);
  g.check("the floor time is nearly up but he is in a dance: the dance goes on, the night waits", s.full && s.now.scene === "P6", [s.full, s.now.scene]);
  await set(page, (p) => (p.dance.over = true));
  await page.waitForFunction(() => ((d) => d && d.over && d.seen && d.seen.end)(window.__ss.op.ch1PartyNow.dance), { timeout: 6000 });
  const at = await page.evaluate(() => window.__ss.op.ch1PartyNow.dance.seen.end.back);
  await page.touchscreen.tap(at.x, at.y);
  s = await until(page, (q) => q.now.scene === "P8b", 5000);
  g.check("back on the floor with the time up, the night ends", !!s, s && s.now.scene);
  await page.close();
}

// ---------- the sway ----------
g.check("on the floor he sways a few pixels either way, slowly, back and forth", starts.swayX(0) === 0 && Math.max(...Array.from({ length: 60 }, (_, i) => starts.swayX(i / 10))) > 3 && Math.min(...Array.from({ length: 60 }, (_, i) => starts.swayX(i / 10))) < -3 && starts.SWAY.amp <= 6);

await g.finish("party-talk-start");
