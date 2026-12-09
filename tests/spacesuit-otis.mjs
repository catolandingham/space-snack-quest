/**
 * Otis, the FOREVER Easter egg in Spacesuit Parkour (Brian, Dec 7 2026): the third gap drops Squatch into Otis's room,
 * then we chase Otis; a catch offers "Head home" or "Keep running" (the octopus stays down in the hole); an escape brings it back.
 *   SSQ_PORT_OFFSET=7200 node tests/spacesuit-otis.mjs
 * The page's frames are stepped by the test (1/30 s each), so every run here plays the same way every time.
 */
import http from "node:http";
import { existsSync, readFileSync, statSync } from "node:fs";
import { join, normalize } from "node:path";
import { chromePath } from "./chrome-path.mjs";
import { PORT_OFFSET, root } from "./game-page.mjs";

const port = 8979 + PORT_OFFSET;
const TYPES = { html: "text/html", js: "text/javascript", png: "image/png", jpg: "image/jpeg", mp3: "audio/mpeg" };

const fails = [];
const check = (label, ok, detail) => {
  console.log(`${ok ? "PASS" : "FAIL"} ${label}${detail === undefined || ok ? "" : " " + JSON.stringify(detail)}`);
  if (!ok) fails.push(label);
};

const { FEEL_FOREVER: F } = await import("../src/modules/spacesuit-feel.js");
const { OTIS_WORDS, OTIS_GAP, OTIS_CHASE, OTIS_SCORE, otisBonus } = await import("../src/modules/spacesuit-otis.js");
const otisSrc = readFileSync(join(root, "src/modules/spacesuit-otis.js"), "utf8");
const feelSrc = readFileSync(join(root, "src/modules/spacesuit-feel.js"), "utf8");

// ---- Words, numbers and scoring, without a browser.
check("Otis's words are Brian's, word for word", OTIS_WORDS.line === "Otis, come back!" && OTIS_WORDS.home === "Head home" && OTIS_WORDS.keep === "Keep running" && Object.keys(OTIS_WORDS).length === 3, OTIS_WORDS);
check("the feel page's words take Otis's lines from that one table", feelSrc.includes("otisLine: OTIS_WORDS.line") && feelSrc.includes("headHome: OTIS_WORDS.home") && feelSrc.includes("keepRunning: OTIS_WORDS.keep") && !feelSrc.includes('"Otis, come back!"'));
check("the egg is the third gap", OTIS_GAP === 3);
check("the catch distance is inside the reach he can close, and the escape is farther than his dash", OTIS_CHASE.catchAt > OTIS_CHASE.closest && OTIS_CHASE.escapeAt > OTIS_CHASE.dash);
{
  const plain = F.foreverScore(80, 20);
  const home = F.foreverScore(80, 20, { home: true });
  const together = F.foreverScore(80, 20, { together: 41.6 });
  check("Head home adds a flat together bonus on top of the FOREVER total", home.otis === OTIS_SCORE.home && home.total === plain.total + OTIS_SCORE.home, { plain, home });
  check("Keep running counts each second together again (x2), rounded", together.otis === 42 && together.total === plain.total + 42 && otisBonus({ together: 10 }) === 10 * (OTIS_SCORE.together - 1), together);
  check("finishing together and distance together score differently", otisBonus({ home: true }) !== otisBonus({ together: 1 }) && otisBonus({ together: 0 }) === 0 && plain.otis === 0);
}
const SEEDS = [777, 4242, 99, 31337, 2026, 5, 12345, 808, 1, 64];
const gapsOf = (seed) => {
  const c = F.foreverCourse(seed);
  F.growForever(c, 60000);
  return c.pieces.filter((p) => p.kind === "gap");
};
{
  const at = SEEDS.map((seed) => +F.foreverSecondsAt(gapsOf(seed)[2].s).toFixed(1));
  check("on every seed the third gap comes within two minutes of running", at.every((t) => t > 30 && t < 120), at);
}

// Colours in Otis's drawings: none is yellow (yellow means "go here and act"; his red toy and navy collar are fine).
{
  const hexes = [...new Set(otisSrc.match(/#[0-9a-fA-F]{6}\b/g) || [])];
  const yellowish = hexes.filter((h) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
    if (mx - mn < 0.25) return false;
    let hue = mx === r ? ((g - b) / (mx - mn)) % 6 : mx === g ? (b - r) / (mx - mn) + 2 : (r - g) / (mx - mn) + 4;
    hue = (hue * 60 + 360) % 360;
    return hue > 40 && hue < 75;
  });
  check("no yellow in Otis's room, Otis, the treats or the paw", yellowish.length === 0, yellowish);
  check("the room reuses the locked Squatch and octopus drawings, not new ones", otisSrc.includes("paintIntroHero(") && otisSrc.includes("paintIntroOctopus(") && !/drawSquatch|squatch\.png/i.test(otisSrc));
}

// ---- In the page.
const server = http.createServer((req, res) => {
  const file = normalize(join(root, decodeURIComponent(new URL(req.url || "/", "http://127.0.0.1").pathname)));
  if (!file.startsWith(root) || !existsSync(file) || !statSync(file).isFile()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { "content-type": TYPES[file.split(".").pop()] || "application/octet-stream" });
  res.end(readFileSync(file));
});
await new Promise((r) => server.listen(port, "127.0.0.1", r));
const puppeteer = (await import("puppeteer-core")).default;
const browser = await puppeteer.launch({ executablePath: chromePath(), headless: "new", args: ["--no-sandbox", "--disable-gpu"] });

// mode: "catch" steers to treats and taps Otis when his leash shows; "escape" never jumps at him; "allgaps" jumps every gap.
// In Otis's room every mode presses JUMP each time the room waits (unless window.__noRoomTaps).
const DRIVE = `function (s) {
  if (s.phase === "room") {
    window.__roomPulse = ((window.__roomPulse || 0) + 1) % 8;
    return { jump: !window.__noRoomTaps && s.otis.roomWait && window.__roomPulse < 4 };
  }
  if (s.phase !== "play") return {};
  var duck = false, jump = false, left = false, right = false;
  var a = s.act, o = s.otis || {};
  window.__pulse = ((window.__pulse || 0) + 1) % 16;
  var mode = window.__mode;
  if (a) {
    if (a.kind === "turn") {
      if (window.__pulse === 1 && a.ahead < 130) { if (a.lane < 0) left = true; else right = true; }
    } else if (a.kind === "high" || a.kind === "duct" || a.kind === "swing") duck = true;
    else if (a.kind === "drop" || a.kind === "block") {
      if (window.__pulse === 1) { if (s.lane < a.lane) right = true; else if (s.lane > a.lane) left = true; }
    } else if (a.kind === "gap" && !o.stage && mode !== "allgaps") jump = false;
    else jump = !(s.perch > 0) || window.__pulse % 4 < 2;
  }
  if (o.stage === "chase" && mode === "catch" && !(a && a.ahead < 140 && a.kind !== "gap")) {
    if (o.treatLane != null && window.__pulse === 5) { if (s.lane < o.treatLane) right = true; else if (s.lane > o.treatLane) left = true; }
  }
  if (o.stage === "chase" && mode === "bump") duck = false;
  if (o.stage === "chase" && mode === "escape") jump = jump && !(o.lead <= OTIS_CATCH + 6);
  return { jump: jump, duck: duck, left: left, right: right };
}`.replace("OTIS_CATCH", String(OTIS_CHASE.catchAt));

async function open(width, height) {
  const ctx = await browser.createBrowserContext();
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.setViewport({ width, height, deviceScaleFactor: 1, isMobile: width < 500, hasTouch: width < 500 });
  await page.evaluateOnNewDocument(() => {
    window.__rafQ = [];
    window.requestAnimationFrame = (f) => { window.__rafQ.push(f); return 1; };
    window.cancelAnimationFrame = () => {};
    window.__now = 1000;
    window.__step = (n) => {
      for (let i = 0; i < n; i++) {
        window.__now += 1000 / 30;
        const q = window.__rafQ;
        window.__rafQ = [];
        q.forEach((f) => f(window.__now));
      }
    };
  });
  await page.goto(`http://127.0.0.1:${port}/side-games/spacesuit-parkour-feel.html?test=1`, { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => window.startSpacesuitFeel);
  return { ctx, page, errors };
}

async function boot(page, seed, from, mode) {
  await page.evaluate((seed, from, mode, drive) => {
    if (window.__game) window.__game.stop();
    localStorage.clear();
    window.__mode = mode;
    window.__state = null;
    window.__result = null;
    window.__noRoomTaps = false;
    window.__tapped = false;
    window.__seen = { afterOcto: 0, grabAfter: 0, lineSize: 0, roomWaits: [], chaseOcto: false, line: false, sniff: false, treatDrop: 0, hitPush: 0, maxLead: 0, stages: [], barkNext: null, keepHeight: 0, catchQueued: null, inBlock: 0, sides: {} };
    let last = null;
    window.__game = startSpacesuitFeel(document.getElementById("game"), {
      forever: true, seed, from, look: true, drive: (0, eval)("(" + drive + ")"),
      onTick: (s) => {
        const w = window.__seen;
        if (w.stages[w.stages.length - 1] !== s.otis.stage) w.stages.push(s.otis.stage);
        if (s.otis.gap && s.octopus) w.afterOcto++;
        if (s.otis.gap && s.phase === "grab") w.grabAfter++;
        if (s.otis.line) w.lineSize = Math.max(w.lineSize || 0, s.otis.lineSize);
        if (s.otis.roomWait && w.roomWaits[w.roomWaits.length - 1] !== s.otis.roomTaps) w.roomWaits.push(s.otis.roomTaps);
        if (s.otis.stage === "chase" && s.phase === "play") {
          if (s.octopus) w.chaseOcto = true;
          if (s.otis.line) w.line = true;
          if (s.otis.sniff) w.sniff = true;
          w.maxLead = Math.max(w.maxLead, s.otis.lead);
          if (last && last.otis.stage === "chase" && s.otis.treats > last.otis.treats) w.treatDrop = Math.max(w.treatDrop, last.otis.lead - s.otis.lead);
          if (last && last.otis.stage === "chase" && s.hits.length > last.hits.length) w.hitPush = Math.max(w.hitPush, s.otis.lead - last.otis.lead);
        }
        // The piece he barks away is the next one coming, not one behind a nearer block.
        if (last && s.otis.barked && !last.otis.barked) {
          const moved = s.x - last.x;
          const next = last.upcoming.find((p) => p.ahead - moved >= 20);
          w.barkNext = { barked: s.otis.barked, next: next && next.id };
        }
        if (s.otis.stage === "together" && s.otis.together < 0.5) w.keepHeight = Math.max(w.keepHeight, s.height);
        if (s.phase === "catch" && last && last.phase === "play") w.catchQueued = s.jumpQueued;
        if (s.otis.stage === "together" && s.phase === "play") {
          // Otis's own choice of side: Otis in Squatch's own lane as Squatch himself runs into the block or drop is Squatch's miss.
          if (s.otis.inBlock && !s.otis.selfBlocked) {
            w.inBlock++;
            if (!w.inBlockAt) w.inBlockAt = { x: Math.round(s.x), lane: s.lane, laneX: +s.laneX.toFixed(2), side: +s.otis.side.toFixed(2), bump: +s.bump.toFixed(2), hits: s.hits.slice(-2) };
          }
          const k = String(Math.round(s.otis.side));
          w.sides[k] = (w.sides[k] || 0) + 1;
        }
        // Close enough to grab, the catch bot taps Otis on the screen (a real pointer press on the canvas).
        if (window.__mode === "catch" && s.otis.reach && s.otis.tapBox && !window.__tapped) {
          window.__tapped = true;
          const c = document.getElementById("game"), r = c.getBoundingClientRect();
          const o = { clientX: r.left + s.otis.tapBox.x, clientY: r.top + s.otis.tapBox.y, pointerId: 1, bubbles: true };
          c.dispatchEvent(new PointerEvent("pointerdown", o));
          c.dispatchEvent(new PointerEvent("pointerup", o));
        }
        last = s;
        window.__state = s;
      },
      onEnd: (r) => { window.__result = r; },
    });
  }, seed, from, mode, DRIVE);
}

// Steps frames until cond (a function of the state) holds, up to max seconds; returns the state, or null.
async function stepUntil(page, cond, max) {
  return page.evaluate((cond, frames) => {
    const f = (0, eval)("(" + cond + ")");
    for (let i = 0; i < frames; i++) {
      window.__step(1);
      if (window.__state && f(window.__state)) return window.__state;
    }
    return null;
  }, String(cond), Math.round(max * 30));
}

const pick = (s) => s && { phase: s.phase, stage: s.otis.stage, gap: s.otis.gap, lead: Math.round(s.otis.lead), octopus: s.octopus, buttons: s.buttons, seconds: s.seconds, tally: s.tally };

async function clickTarget(page, key) {
  const pt = await page.evaluate((k) => ({ x: window.__state.targets[k + "X"], y: window.__state.targets[k + "Y"] }), key);
  await page.mouse.click(pt.x, pt.y);
  await page.evaluate(() => window.__step(2));
}

const G = Object.fromEntries(SEEDS.map((seed) => [seed, gapsOf(seed)]));

{
  const { ctx, page, errors } = await open(1100, 800);

  // Falling into the first gap still ends the run, as before.
  await boot(page, 777, G[777][0].s - 900, "escape");
  const fell = await stepUntil(page, (s) => s.phase !== "play", 40);
  check("falling into the first gap of a FOREVER run still ends it (no room)", fell && fell.phase !== "room" && fell.otis.stage === "" && !fell.otis.gap, pick(fell));

  // Jumping every gap: no room.
  await boot(page, 777, G[777][2].s - 900, "allgaps");
  const over = await stepUntil(page, `(s) => s.phase !== "play" || s.x > ${G[777][2].s + 400}`, 40);
  check("jumping over the third gap opens nothing: the run goes on", over && over.phase === "play" && over.otis.stage === "", pick(over));

  // Falling into the third gap opens his room.
  await boot(page, 777, G[777][2].s - 900, "catch");
  await page.evaluate(() => { window.__noRoomTaps = true; });
  const room = await stepUntil(page, (s) => s.phase === "room", 40);
  check("falling into the third gap drops Squatch into Otis's room instead of ending the run", room && room.otis.stage === "room" && room.otis.gap === 3 && Math.abs(room.x - G[777][2].s) < 140, pick(room));
  const key = (k) => page.evaluate((k) => { window.dispatchEvent(new KeyboardEvent("keydown", { code: k, key: k === "Space" ? " " : k })); window.dispatchEvent(new KeyboardEvent("keyup", { code: k, key: k === "Space" ? " " : k })); window.__step(2); return window.__state.otis.roomTaps; }, k);
  await page.evaluate(() => window.__step(10));
  const early = [await key("Space"), await key("ArrowUp")];
  check("JUMP before the room is ready does nothing (the octopus and Otis come first)", early.join() === "0,0" && (await page.evaluate(() => window.__state.phase)) === "room", early);
  const wait1 = await stepUntil(page, (s) => s.otis.roomWait, 10);
  const held1 = await page.evaluate(() => { window.__step(150); return window.__state; });
  check("then the room waits for JUMP: five seconds later it is still waiting, nothing moved on", wait1 && held1.phase === "room" && held1.otis.roomWait && held1.otis.roomTaps === 0 && held1.otis.roomT === wait1.otis.roomT, { t1: wait1 && wait1.otis.roomT, t2: held1.otis.roomT });
  check("the octopus never shows behind him in the room", room && room.octopus === false && held1.octopus === false);
  check("Enter is not JUMP in the room", (await key("Enter")) === 0);
  await clickTarget(page, "jump");
  const t1 = await page.evaluate(() => window.__state.otis.roomTaps);
  const wait2 = await stepUntil(page, (s) => s.otis.roomWait, 3);
  const held2 = await page.evaluate(() => { window.__step(90); return window.__state.otis; });
  check("a tap on JUMP hops him onto the octopus, then the room waits again", t1 === 1 && wait2 && held2.roomWait && held2.roomTaps === 1, { t1, held2 });
  const t2 = await key("Space");
  const wait3 = await stepUntil(page, (s) => s.otis.roomWait, 3);
  const held3 = await page.evaluate(() => { window.__step(90); return window.__state.otis; });
  check("Space (JUMP) hops him onto Otis, then it waits for the last JUMP", t2 === 2 && wait3 && held3.roomWait && held3.roomTaps === 2, { t2, held3 });
  const t3 = await key("ArrowUp");
  const chase = await stepUntil(page, (s) => s.otis.stage === "chase" && s.phase === "play", 4);
  check("the third JUMP leaps him out; Otis leaps out after him and the chase starts", t3 === 3 && !!chase, { t3, chase: pick(chase) });
  const caught = await stepUntil(page, (s) => s.phase === "otis" || s.otis.stage === "gone", 90);
  const seen = await page.evaluate(() => window.__seen);
  check("a careful player catches Otis (one tap on him when his leash shows)", caught && caught.phase === "otis" && caught.otis.stage === "catch", pick(caught));
  check("the octopus is gone for the whole chase", seen.chaseOcto === false && seen.stages.join(",").startsWith(",room,chase,catch"), seen);
  check("the room waited three times, once for each JUMP", JSON.stringify(seen.roomWaits) === "[0,1,2]", seen.roomWaits);
  check('"Otis, come back!" shows when he runs off', seen.line === true);
  check("Otis stops to sniff in the chase", seen.sniff === true);
  check("a treat closes the gap on Otis", seen.treatDrop >= OTIS_CHASE.treatPull - 1, seen);
  await page.evaluate(() => window.__step(15));
  let card = await page.evaluate(() => window.__state);
  check("the catch offers two buttons, Head home and Keep running", JSON.stringify(card.buttons) === JSON.stringify(["Head home", "Keep running"]), card.buttons);
  const afterKeys = await page.evaluate(async () => {
    for (const k of ["Space", "Enter", "ArrowUp", "ArrowLeft"]) { window.dispatchEvent(new KeyboardEvent("keydown", { code: k, key: k === "Space" ? " " : k })); window.dispatchEvent(new KeyboardEvent("keyup", { code: k, key: k === "Space" ? " " : k })); window.__step(3); }
    window.__step(150);
    return window.__state.phase;
  });
  check("the choice waits: Space, Enter, arrows and five seconds do not pick one", afterKeys === "otis", afterKeys);
  await clickTarget(page, "home");
  const home = await stepUntil(page, (s) => s.tally && s.tally.showTotal, 20);
  check("Head home ends the run with the together bonus on the FOREVER total", home && home.otis.stage === "home" && home.tally.otis === OTIS_SCORE.home && home.tally.total === home.tally.run + home.tally.bonus + OTIS_SCORE.home, pick(home));
  check("the FOREVER card after Head home has RUN AGAIN and GIVE UP", home && JSON.stringify(home.buttons) === JSON.stringify(["RUN AGAIN", "GIVE UP"]), home && home.buttons);
  const stored = await page.evaluate(() => Number(localStorage.getItem("ssq_parkour_forever_best_time")));
  check("the stored FOREVER best includes Otis's bonus", home && stored === home.tally.total, { stored, total: home && home.tally.total });
  check("after Head home the octopus does not come back behind the card", home && home.octopus === false, pick(home));
  await clickTarget(page, "again");
  const again = await stepUntil(page, (s) => s.phase === "play", 10);
  check("RUN AGAIN after the egg starts clean: no Otis, no treats, nothing barked", again && again.otis.stage === "" && again.otis.treatsAhead === 0 && again.otis.treats === 0 && !again.otis.barked && again.octopus === true, again && { ...pick(again), otis: again.otis });

  // GIVE UP in the middle of the chase passes with no points, as everywhere else.
  await boot(page, 777, G[777][2].s - 900, "catch");
  await stepUntil(page, (s) => s.otis.stage === "chase" && s.phase === "play", 60);
  await page.evaluate(() => window.__step(30));
  await clickTarget(page, "give");
  const gave = await page.evaluate(() => { for (let i = 0; i < 90 && !window.__result; i++) window.__step(1); return window.__result; });
  check("GIVE UP in the chase passes with no points", gave && gave.won === false && gave.passed === true && gave.points === 0, gave);

  // Keep running: Otis runs beside him, barks one obstacle away, and the together seconds count double.
  await boot(page, 777, G[777][2].s - 900, "catch");
  await stepUntil(page, (s) => s.phase === "otis", 120);
  await page.evaluate(() => window.__step(15));
  const caughtSeen = await page.evaluate(() => window.__seen);
  check("the tap that grabs him is not also a jump (none queued)", caughtSeen.catchQueued === false, caughtSeen.catchQueued);
  const lt = await page.evaluate(() => window.__state.targets);
  await clickTarget(page, "keep");
  const tog = await stepUntil(page, (s) => s.otis.stage === "together" && s.phase === "play", 3);
  check("Keep running: they run on together, and the octopus stays in the hole (no chaser)", tog && tog.octopus === false, pick(tog));
  check("in landscape the two choices sit side by side, 80+ px tall", lt.homeY === lt.keepY && lt.homeH >= 80 && lt.homeW >= 200 && lt.keepX > lt.homeX, lt);
  const bark = await stepUntil(page, (s) => !!s.otis.barked, 20);
  check("Otis barks one obstacle away", !!bark, pick(bark));
  const barkSeen = await page.evaluate(() => window.__seen);
  check("the one he barks away is the next thing coming", barkSeen.barkNext && barkSeen.barkNext.barked === barkSeen.barkNext.next, barkSeen.barkNext);
  check("no jump left over from the catch fires when they run on", barkSeen.keepHeight === 0, barkSeen.keepHeight);
  const barkedId = bark && bark.otis.barked;
  const end = await stepUntil(page, (s) => s.tally && s.tally.showTotal, 240);
  check("Keep running scores the seconds together (x2) on the FOREVER total", end && end.otis.stage === "together" && end.otis.together > 3 && end.tally.otis === Math.round(end.otis.together) && end.tally.total === end.tally.run + end.tally.bonus + end.tally.otis, end && { ...pick(end), together: end.otis.together });
  check("only one obstacle is barked away", end && end.otis.barked === barkedId);
  const runSeen = await page.evaluate(() => window.__seen);
  check("with Otis caught the octopus never comes back, and the run ends the FOREVER way with no octopus grab", runSeen.afterOcto === 0 && runSeen.grabAfter === 0 && end && end.phase === "forever", { afterOcto: runSeen.afterOcto, grabAfter: runSeen.grabAfter, phase: end && end.phase });
  check("running together, Otis never runs through a block or a drop (he takes the clear side, or tucks in behind)", runSeen.inBlock === 0 && Object.keys(runSeen.sides).length >= 2, { inBlock: runSeen.inBlock, at: runSeen.inBlockAt, sides: runSeen.sides });
  check("no page errors in landscape", errors.length === 0, errors);
  await ctx.close();
}

{
  // A player who never goes for him: Otis gets away, the octopus comes back from behind, and the run goes on as plain
  // FOREVER.
  const { ctx, page, errors } = await open(375, 812);
  const outs = [];
  for (const seed of [777, 2026, 5]) {
    await boot(page, seed, G[seed][2].s - 900, "escape");
    const gone = await stepUntil(page, (s) => s.otis.stage === "gone" || s.phase === "otis" || (s.phase !== "play" && s.phase !== "room"), 140);
    const seen = await page.evaluate(() => window.__seen);
    const after = gone && gone.otis.stage === "gone" ? await page.evaluate(() => { window.__step(90); return window.__state; }) : null;
    const s2 = await page.evaluate(() => window.__seen);
    outs.push({ seed, stage: gone && gone.otis.stage, phase: after && after.phase, octopus: after && after.octopus, afterOcto: s2.afterOcto, maxLead: Math.round(seen.maxLead), hitPush: Math.round(seen.hitPush), lineSize: seen.lineSize });
  }
  check("if he gets too far ahead he escapes, the octopus comes back behind Squatch and the run goes on", outs.every((o) => o.stage === "gone" && o.phase === "play" && o.octopus === true && o.afterOcto > 0 && o.maxLead >= OTIS_CHASE.escapeAt - 2), outs);
  check("on a 375 px phone the \"Otis, come back!\" bubble's words are big (22 px or more)", outs.every((o) => o.lineSize >= 22), outs.map((o) => o.lineSize));

  await boot(page, 777, G[777][2].s - 900, "bump");
  await stepUntil(page, (s) => s.otis.stage === "chase" && s.hits.length > 0, 100);
  const bumped = await stepUntil(page, (s) => s.otis.stage !== "chase" || s.phase !== "play", 100);
  const bumpSeen = await page.evaluate(() => window.__seen);
  check("in the chase a hit is not a loss: it lets Otis pull further ahead", bumpSeen.hitPush >= OTIS_CHASE.hitPush - 1 && bumped && bumped.otis.stage === "gone" && bumped.phase === "play", { hitPush: bumpSeen.hitPush, end: pick(bumped) });

  // A careful player catches him on most seeds, in portrait too.
  const catches = [];
  let portraitCard = null;
  for (const seed of SEEDS) {
    await boot(page, seed, G[seed][2].s - 900, "catch");
    const r = await stepUntil(page, (s) => s.phase === "otis" || s.otis.stage === "gone" || (s.phase !== "play" && s.phase !== "room" && s.phase !== "catch"), 140);
    catches.push(r && r.phase === "otis" ? "caught" : r ? r.otis.stage || r.phase : "timeout");
    if (r && r.phase === "otis" && !portraitCard) {
      await page.evaluate(() => window.__step(15));
      portraitCard = await page.evaluate(() => window.__state);
    }
  }
  const caughtN = catches.filter((c) => c === "caught").length;
  check("a careful player catches Otis on most seeds (at least 6 of 10)", caughtN >= 6, catches);
  const t = portraitCard && portraitCard.targets;
  check("in portrait both buttons sit on the screen, big for a thumb (one above the other, 70+ px tall, most of the width)", !!t && t.homeY < t.keepY && t.homeY > 0 && t.keepY < 812 && t.homeH >= 70 && t.keepH >= 70 && t.homeW >= 300 && t.keepW >= 300 && t.keepY - t.homeY >= t.homeH, t);
  check("no page errors in portrait", errors.length === 0, errors);
  await ctx.close();
}

await browser.close();
server.close();
console.log(fails.length ? `${fails.length} FAILED` : "ALL PASSED");
process.exit(fails.length ? 1 : 0);
