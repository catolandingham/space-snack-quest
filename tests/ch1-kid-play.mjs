/**
 * Chapter 1 played the way a kid plays it: phone size, touches only, from the first screen.
 * The robot taps through speech, presses whatever the action button offers, taps the floor to walk
 * to the next spot, and keeps out of the cones it can see. It reads the game only to steer.
 * While it plays it measures what a kid would see: the action button changing size, the page
 * jumping, Squatch standing inside furniture (or anyone else the room model checks: Mops, the pushed crate, the
 * robots, Isfred and the workers), a tap that stops at furniture, a goal ring on
 * Squatch himself, and errors. Each problem it meets is checked against KNOWN below: a problem
 * on that list passes with a note, a problem not on it fails.
 * The party night (src/modules/party.js) is played the same way: the sneak, the dress-up (dragging the pieces),
 * then the party in disguise (P6) until it ends, by closing time or by a FUR alarm and the run home; in the dance
 * it taps the screen, and at closing time it walks Squatch to Mops. Every party button is pressed.
 * The run ends at the Chapter 1 tally card (about 8 minutes). Not getting there fails the suite.
 *   npm run kid-video   plays it and saves tests/out/kid-play/chapter-1.mp4 for Brian to watch
 *   KID_MAX_S  most seconds to play (default 900)   KID_OUT  folder for kid-play.json and the log
 *   KID_SHOTS=1  saves pictures while playing and joins them into chapter-1.mp4 (needs ffmpeg)
 *   KID_AVOID=HIDE,DANCE  buttons (verbs) the robot leaves alone (default: none)
 *   KID_URL=?beat=party:P7  start somewhere else (for looking into one place; the run then cannot reach the tally)
 *   KID_CPU_THROTTLE=4  runs the page 4x slower, to prove the limits count game time (the wall cap KID_WALL_CAP_S catches a real hang)
 *   KID_START=evening:37  start from that debug link (localhost): the rest of Chapter 1 from there, to the tally
 *   KID_PART=day1|day2|escape|pickup  play one part (see PARTS below); npm test plays the four in turn
 *   KID_SIZE=390x844  the phone's size (default 375x812)
 */
import { mkdirSync, rmSync, writeFileSync, readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { root, startGame, sleep as wallSleep } from "./game-page.mjs";
const sneak = await import(join(root, "tests", "party-sneak.mjs"));

// Problems Brian knows about. Take one off this list in the change that fixes it.
const KNOWN = {};

// KID_PART=day1|day2|escape|pickup plays one part, each with its own time (2026-11-27, the join: the whole chapter is
// longer than one run's time). day1: from the chapter's start until Day 2's morning begins; day2: from Day 2's morning
// (?beat=day2) until the escape begins; escape: from the escape (?beat=escape) until pickup day begins; pickup: from
// pickup day (?beat=pickup:start) to the tally card. With no KID_PART, KID_START or KID_URL, this file plays the four
// parts one after another (each in its own run) and fails if any part fails.
const PART = process.env.KID_PART || "";
// (Day 2 and its night are two parts since 2026-11-27: played at a kid's speed, the day to the end of night one took
// about 470 s and the escape night about 300 s more, so one 600 s run could never reach pickup day. day2 ends where the
// escape begins; escape: from ?beat=escape, after night one, until pickup day begins.)
const PARTS = { day1: { url: "?ch=1", until: "day2On" }, day2: { url: "?beat=day2", until: "escapeOn" }, escape: { url: "?beat=escape", until: "pickupOn" }, pickup: { url: "?beat=pickup:start", until: "" } };
if (!PART && !process.env.KID_START && !process.env.KID_URL) {
  let failed = 0;
  for (const part of Object.keys(PARTS)) {
    console.log(`\n--- ch1-kid-play, part ${part} ---`);
    const r = spawnSync(process.execPath, [process.argv[1]], { stdio: "inherit", env: { ...process.env, KID_PART: part, KID_OUT: join(process.env.KID_OUT || join(root, "tests", "out", "kid-play"), part) } });
    r.status !== 0 && failed++;
  }
  console.log(failed ? `ch1-kid-play: ${failed} of ${Object.keys(PARTS).length} parts failed` : `ch1-kid-play: all ${Object.keys(PARTS).length} parts passed`);
  process.exit(failed ? 1 : 0);
}
if (PART && !PARTS[PART]) throw new Error("KID_PART must be day1, day2, escape or pickup");
// (day1 gets 780 s since round 9, 2026-11-28: the party's stare steps, the catch moment before each LOCKUP and the
// fallen hat to pick up made a kid's day 1 about 560 to 620 s, so 600 s ran out in the party's cleanup)
// Every limit below counts GAME time, not wall time (2026-11-30): the game's own clock, the seconds its frame loop has stepped
// (it steps at most 0.25 s per frame, so a busy machine makes the game run slower than the wall clock). The same play gets the same
// result on a slow or fast machine. On a quiet machine game seconds and wall seconds are about equal, so every number here
// is the number it was when it counted wall seconds. A separate wall cap (WALL_CAP_S) only catches a real hang, and ends the
// run as "hung"; running out of game time ends it as "too slow in game time".
const MAX_S = +(process.env.KID_MAX_S || (PART === "day1" ? 780 : PART ? 600 : 900));
const WALL_CAP_S = +(process.env.KID_WALL_CAP_S || MAX_S * 4);
const OUT = process.env.KID_OUT || join(root, "tests", "out", "kid-play");
const SHOTS = process.env.KID_SHOTS === "1";
const AVOID = (process.env.KID_AVOID || "").split(",").filter(Boolean);
// what the pink slip says: Isfred's office code, as the game has it (src/modules/office-code.js)
const { OFFICE_CODE: SLIP_CODE } = await import(join(root, "src", "modules", "office-code.js"));
const [PW, PH] = (process.env.KID_SIZE || "375x812").split("x").map(Number);
const PHONE = { width: PW, height: PH, isMobile: true, hasTouch: true, deviceScaleFactor: 1 };
mkdirSync(OUT, { recursive: true });
if (SHOTS) (rmSync(join(OUT, "fr"), { recursive: true, force: true }), mkdirSync(join(OUT, "fr"), { recursive: true }));

const g = await startGame({ port: 8902, name: "ch1-kid-play" });
// KID_START=evening:37 starts from a debug link (localhost) instead of the chapter's start: the rest of Chapter 1 from there.
// The game clock: the game's frame loop steps min(0.25, seconds since the last frame) per frame (src/game/90-input-shell.js).
// This counts the same thing, once per animation frame, so the robot can read "game seconds so far" from the page.
const { page, errors } = await g.open(process.env.KID_URL || (process.env.KID_START ? "?beat=" + process.env.KID_START : PART ? PARTS[PART].url : "?ch=1"), PHONE, (pg) =>
  pg.evaluateOnNewDocument(() => {
    window.__gameT = 0;
    let lastTs = null,
      lastSeen = null;
    const raf = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (cb) =>
      raf((ts) => {
        if (ts !== lastSeen) {
          lastSeen = ts;
          if (lastTs !== null) window.__gameT += Math.min(0.25, Math.max(0, (ts - lastTs) / 1e3));
          lastTs = ts;
        }
        cb(ts);
      });
  }).then(() =>
    // KID_SKIP=1 (tests/skip-stretches.mjs): after each frame, a SKIP button that is up is pressed once per stretch, and
    // what it showed and where the press landed are kept in window.__skips (skip-stretches.js)
    process.env.KID_SKIP === "1"
      ? pg.evaluateOnNewDocument(() => {
          window.__skips = [];
          const raf = window.requestAnimationFrame.bind(window);
          window.requestAnimationFrame = (cb) =>
            raf((ts) => {
              cb(ts);
              try {
                const k = window.SSQ && window.SSQ.skip,
                  s = k && k.state(),
                  ss = window.__ss,
                  n = ss && ss.op;
                if (!s || !s.shown || window.__skips.some((q) => q.id === s.id)) return;
                const btn = document.getElementById("ss-skip");
                const rec = { id: s.id, label: s.label, el: s.el, text: btn ? btn.textContent : "", shownBtn: !!(btn && btn.style.display !== "none"), at: window.__gameT || 0 };
                k.press();
                const c = n.cur,
                  ev = (f) => {
                    try {
                      return f();
                    } catch {
                      return null;
                    }
                  };
                rec.end = {
                  cur: c ? c.k : "",
                  text: c ? (c.b && c.b.text) || c.text || "" : "",
                  ctrl: !!n.ctrl,
                  room: n.room,
                  step: n.ch1Step || "",
                  music: ss.music || "",
                  bay: ev(() => ({ step: n.ch1Bay.step, ship: n.ch1Bay.ship, papers: n.ch1Bay.papers.where })),
                  ev: ev(() => n.ch1Evening.step),
                  es: ev(() => ({ step: n.ch1Escape.step, robot: n.ch1Escape.robot && n.ch1Escape.robot.phase })),
                  pk: ev(() => ({ step: n.ch1Pickup.step, snipped: !!n.ch1Pickup.snipped })),
                  gift: ev(() => n.ch1MopsGift.step),
                  party: ev(() => ({ scene: n.ch1PartyNow.scene, wrung: n.ch1PartyNow.clean && n.ch1PartyNow.clean.wrung })),
                  morning: ev(() => n.ch1Morning.step),
                };
                rec.after = k.state().shown;
                window.__skips.push(rec);
              } catch (e) {
                window.__skips.push({ id: "error", text: String(e && e.stack) });
              }
            });
        })
      : null,
  ),
);
// KID_CPU_THROTTLE=4 makes the page run 4 times slower (a busy machine, on purpose): the game then steps fewer seconds per wall second.
if (+process.env.KID_CPU_THROTTLE > 1) await (await page.createCDPSession()).send("Emulation.setCPUThrottlingRate", { rate: +process.env.KID_CPU_THROTTLE });
// game seconds so far, kept current by every read of the screen (st) and every wait (sleep)
let GT = 0;
const gameNow = async () => (GT = await page.evaluate(() => window.__gameT || 0));
// Wait for ms of GAME time (not wall time). A wall cap of 30x (at least 3 s) only stops this wait hanging if frames stop.
const sleep = async (ms) => {
  const target = GT + ms / 1000;
  try {
    await page.waitForFunction((t) => (window.__gameT || 0) >= t, { polling: "raf", timeout: Math.max(3000, ms * 30) }, target);
  } catch {}
  await gameNow();
};
let kidMopRow = 0; // (the Mop-Off: which row of his half the robot swipes next)
const tap = async (x, y) => {
  await page.touchscreen.touchStart(x, y);
  await wallSleep(40);
  // a finger on the big button: its size while held counts too (2026-11-30: a held button shrank to 97x97)
  const held = await page.evaluate(([x, y]) => { const b = document.querySelector('[role="button"]'), r = b && b.getBoundingClientRect(); return r && x >= r.left && x <= r.right && y >= r.top && y <= r.bottom ? [Math.round(r.width), Math.round(r.height)].join("x") : ""; }, [x, y]).catch(() => "");
  held && (rects.btn.has(held) || rects.btn.set(held, `${now().toFixed(1)}s held down`));
  await page.touchscreen.touchEnd();
};
const st = () =>
  page.evaluate(() => {
    const ss = window.__ss,
      n = ss.op,
      c = n.cur;
    const rr = (e) => {
      if (!e) return null;
      const r = e.getBoundingClientRect();
      return [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)];
    };
    const b = document.querySelector('[role="button"]');
    const label = b
      ? [...b.childNodes]
          .filter((x) => x.nodeType === 3 || (x.nodeType === 1 && x.tagName !== "STYLE"))
          .map((x) => x.textContent)
          .join("")
          .trim()
      : "";
    const who = ss.ch.mops ? n.mo : n.sq;
    return {
      gt: window.__gameT || 0,
      state: ss.game.state,
      scene: n.scene || "",
      room: n.room || "",
      ctrl: !!n.ctrl,
      // A cutaway picture (the morning's beard wringing) waits for a tap like a card.
      up: !!(c && ["bub", "card", "panel", "fb", "wait", "cutaway"].includes(c.k)),
      cur: c ? c.k : "",
      curId: c ? c.id || "" : "",
      by: c && c.id === "jail" ? c.by || "?" : "",
      chip: ss.chipNow() || "",
      btn: label,
      btnR: rr(b),
      board: (() => { const sb = document.getElementById("ss-scoreboard"); return !!sb && getComputedStyle(sb).display !== "none"; })(),
      joyR: rr(document.querySelector('[aria-label="Move"]')),
      picR: rr(document.querySelector("canvas")),
      x: Math.round(who.x),
      y: Math.round(who.y),
      mops: !!ss.ch.mops,
      pose: n.sqPose,
      mini: n.ch1Mini || "",
      // The party night (src/modules/party.js): its scene, the FUR alarm, the dance, and Mops at closing time.
      party: (() => {
        const b = window.SSQ && window.SSQ.beat("ch1-party"),
          p = b && b.now();
        return p ? { scene: p.scene, alarm: p.alarm || "", song: p.song == null ? -1 : p.song, dance: !!p.dance, done: p.done ? Object.keys(p.done).length : 0, doneKeys: p.done ? Object.keys(p.done) : [], close: p.close ? p.close.phase : "", bag: p.snacks ? p.snacks.bag : 0, card: p.card ? b.cardTargets() : null, shot: p.shot ? p.shot.phase : "", clean: p.scene === "P9" ? p.clean : null, truth: b.truthTargets ? b.truthTargets() : null, mo: { x: Math.round(n.mo.x), y: Math.round(n.mo.y) }, mops: p.mops && p.mops.heart > 0 ? { x: Math.round(p.mops.x), y: Math.round(p.mops.y) } : null } : null;
      })(),
      // The party's snack close-up (drawn in the game picture): the bartender's turn, his paw, the pile, and where
      // each snack and LEAVE · bar are (game positions). And the group photo's Polaroid, which fills the screen.
      snack: (() => {
        const p = n.ch1PartyNow,
          c = p && p.snack;
        if (!c || !(c.zoom >= 1)) return null;
        const L = window.SSQ.beat("ch1-party").snackLayout().cut;
        return { phase: c.phase, t: c.t, busy: !!c.reach || c.fall >= 0, slots: (p.snacks.slots || []).slice(), at: L.snacks.map((q) => [q[1], q[2]]), leave: [L.close.x, L.close.y] };
      })(),
      polaroid: !!document.querySelector('canvas[aria-label="group photo"]'),
      // The evening's full-screen close-ups (src/modules/evening.js): the photo wall, the brochure, the order papers.
      evening: window.SSQ && window.SSQ.beat("ch1-evening") ? window.SSQ.beat("ch1-evening").viewTargets() : null,
      // The escape's close-ups (src/modules/escape.js): the keypad, the snack site, the snack counter.
      esc: (() => {
        const b = window.SSQ && window.SSQ.beat("ch1-escape"),
          e = b && b.active() && b.debug().state;
        if (!e || !e.cu) return null;
        const P = b.place;
        return { cu: e.cu, step: e.step, typed: e.typed || "", keys: Object.fromEntries([..."0123456789"].map((d) => [d, P.keyAt(d)])), ret: [P.SITE.schedule, P.SITE.sizes[2], P.SITE.inside[1], P.SITE.to[0]][e.sitePage || 0], snacks: P.SNACKS.at.filter((_, i) => !e.snacks.gone[i]), carry: !!e.snacks.carry };
      })(),
      // what a press can change on screen without the goal words changing (the plan drawn one picture a press, the walls
      // taken one thing a press): counted as something new, so the robot presses again (2026-11-27: it pressed DRAW ·
      // plan twice, saw nothing new, and wandered 20 s; TAKE · brochure the same)
      pressKey: (() => {
        const es = window.SSQ && window.SSQ.beat("ch1-escape"),
          e = es && es.active() && es.debug().state,
          p = n.ch1Pickup;
        return [e ? [e.step, e.cu || "", e.plan ? Object.keys(e.plan.has).length : 0].join(",") : "", p ? [p.step, Object.keys(p.walls || {}).length].join(",") : ""].join("|");
      })(),
      // everyone else the room model checks this frame (src/modules/room-model.js physicsNow): Mops, the pushed crate,
      // the modules' robots, Isfred and the workers, standing in a solid
      others: window.SSQ && window.SSQ.physicsNow ? window.SSQ.physicsNow().filter((q) => q.who !== "sq") : [],
      zoom: n.ch1Zoom ? n.ch1Zoom.id : "",
      zoomKey: n.ch1Zoom ? [n.ch1Zoom.id, n.ch1Zoom.bag || 0, n.ch1Packed || 0].join(":") : "",
      jailBy: n.jailBy || "",
      step: n.ch1Step || "",
      // (which day's beat is running, for KID_PART: Day 2's home morning, pickup day)
      day2On: !!(window.SSQ && window.SSQ.beat("ch1-home-morning") && window.SSQ.beat("ch1-home-morning").active()),
      escapeOn: !!(window.SSQ && window.SSQ.beat("ch1-escape") && window.SSQ.beat("ch1-escape").active()),
      pickupOn: !!(window.SSQ && window.SSQ.beat("ch1-pickup") && window.SSQ.beat("ch1-pickup").active()),
      // The Mop-Off's full-screen cutaway (round 9, fix 51: src/modules/mopoff-game.js): where Mops is, the next dirt.
      mopoff: window.SSQ && window.SSQ.beat("ch1-escape") && window.SSQ.beat("ch1-escape").mopoff ? window.SSQ.beat("ch1-escape").mopoff() : null,
      // the swipe-to-clean Mop-Off (the default since 2026-11-30): its phase, field, START and GO ON
      mopoffWash: window.SSQ && window.SSQ.beat("ch1-escape") && window.SSQ.beat("ch1-escape").mopoffWash ? window.SSQ.beat("ch1-escape").mopoffWash() : null,
      // The party's full-screen dress-up (src/modules/party.js): the pieces in the closet and the body spots.
      dress: window.SSQ && window.SSQ.beat("ch1-party") ? window.SSQ.beat("ch1-party").dressTargets() : null,
      // Pickup day's dress-up, the same full-screen drag and drop (Brian 2026-12-08): pieces, spots, each piece's own spot.
      pkDress: window.SSQ && window.SSQ.beat("ch1-pickup") && window.SSQ.beat("ch1-pickup").dressTargets ? window.SSQ.beat("ch1-pickup").dressTargets() : null,
      placed: ss.placedSpots().map((s) => ({ id: s.id || "", verb: s.verb || "", cap: s.cap || "", x: Math.round(s.x || 0), y: Math.round(s.y || 0), r: s.r || 0 })),
      // Furniture, plus Mops: the game does not let Squatch walk through him. (Not in the party hall: the party draws
      // that room itself, Mops is not in it until closing time, and then he is one of the party's own solids. A Mops who
      // is walking (following Squatch) is not solid in the game either (00-core.js walkSolids): until 2026-11-27 the robot
      // kept his box anyway and found itself boxed in at the big vent, Mops beside it, and wandered. Before,
      // the robot kept a box where Mops last stood at home, and would not cross it on the way back from the flyer.)
      solids: ss.solids().concat(!ss.ch.mops && !(window.SSQ && window.SSQ.beat("ch1-party") && window.SSQ.beat("ch1-party").ownsRoom()) && n.moPose !== "hidden" && n.moPose !== "sleep" && !n.mo.walking && n.mo.x > 20 && n.mo.x < 1000 ? [{ x0: n.mo.x - 46, x1: n.mo.x + 46, y0: n.mo.y - 46, y1: n.mo.y + 46, mops: true }] : []),
      bounds: ss.walkBounds(),
      cones: ss.conesDrawn().filter((k) => !k.room || k.room === n.room),
      // The goal ring the game really drew this frame (drawGoalMark keeps n.lastRing). A ring drawn on
      // Squatch's own feet is a ring around Squatch himself.
      selfSpot: !ss.ch.mops && !!n.lastRing && n.T - n.lastRing.T < 0.2 && Math.abs(n.lastRing.x - n.sq.x) < 2 && Math.abs(n.lastRing.y - n.sq.y) < 2,
    };
  });

// What the robot can see of danger: any cone on screen, with a little room to spare.
const inDanger = (s, x, y) => {
  // While the player is Mops nobody's look can catch him (the one capture rule is Squatch's): pickup day's robots work
  // round him in the bay. Before 2026-11-27 the robot kept Mops out of their cones too, found no safe way to Squatch's
  // crate (beat 55, "Mops: get to Squatch's crate") and wandered until its time ran out.
  if (s.mops) return false;
  for (const c of s.cones) {
    // Mops's cone of hearts at closing time is not someone who could catch him.
    if (c.heart) continue;
    // Close to a watcher is never safe, whichever way it faces: a guard notices him this close (the pinned cone-feet
    // rule), and the robot keeps the same distance from any watcher it cannot name. A party guest or Isfred only sees
    // along their cone, so a kid can creep up behind them (the flyer on the counter's end, behind Isfred's back).
    const named = c.id && !/^guard/.test(c.id);
    if (!named && Math.hypot(x - c.ox, y - (c.oy + 28)) < 96) return true;
    for (const py of [y, y - 20]) {
      const d = Math.hypot(x - c.ox, py - c.oy);
      if (c.circle) {
        if (d < c.len + 26) return true;
        continue;
      }
      if (d > c.len + 36) continue;
      let a = Math.atan2(py - c.oy, x - c.ox) - c.a;
      for (; a > Math.PI; ) a -= 2 * Math.PI;
      for (; a < -Math.PI; ) a += 2 * Math.PI;
      if (Math.abs(a) < c.half + 0.16) return true;
    }
  }
  return false;
};
const inSolid = (s, x, y, pad = 8) => s.solids.some((b) => x > b.x0 - pad && x < b.x1 + pad && y > b.y0 - pad && y < b.y1 + pad);
const lineOk = (s, x0, y0, x1, y1, solidsToo = true) => {
  const d = Math.hypot(x1 - x0, y1 - y0),
    k = Math.max(1, Math.ceil(d / 8));
  for (let i = 1; i <= k; i++) {
    const x = x0 + ((x1 - x0) * i) / k,
      y = y0 + ((y1 - y0) * i) / k;
    if (inDanger(s, x, y) || (solidsToo && inSolid(s, x, y, 4))) return false;
  }
  return true;
};
// A kid learns where a cone sweeps. The robot remembers, for each bit of floor, when a cone was last
// on it. Floor a cone covered in the last REMEMBER seconds is "risky": the robot crosses it only
// just after the cone has left (the window has just opened), or once it is already on its way across.
const CELL = 16,
  REMEMBER = 8,
  JUST_LEFT = 1.0;
const memory = new Map();
function look(s) {
  const b = s.bounds || { x0: 60, x1: 900, y0: 380, y1: 590 };
  const W = Math.floor((b.x1 - b.x0) / CELL) + 1,
    H = Math.floor((b.y1 - b.y0) / CELL) + 1;
  const id = [s.room, b.x0, b.y0, W, H].join("|");
  let last = memory.get(id);
  last || memory.set(id, (last = new Float64Array(W * H).fill(-1e9)));
  const hot = new Uint8Array(W * H),
    t = GT;
  for (let j = 0; j < H; j++)
    for (let i = 0; i < W; i++) if (inDanger(s, b.x0 + i * CELL, b.y0 + j * CELL)) ((hot[j * W + i] = 1), (last[j * W + i] = t));
  const cell = (x, y) => Math.max(0, Math.min(H - 1, Math.round((y - b.y0) / CELL))) * W + Math.max(0, Math.min(W - 1, Math.round((x - b.x0) / CELL)));
  return { b, W, H, hot, last, t, cell, risky: (k) => !hot[k] && t - last[k] < REMEMBER, justLeft: (k) => !hot[k] && t - last[k] < JUST_LEFT };
}
// Where to tap next to get near (tx, ty) without crossing furniture or a cone. wait = stay here.
function nextStep(s, tx, ty, reach) {
  const v = look(s),
    { b, W, H } = v;
  const cx = (i) => b.x0 + i * CELL,
    cy = (j) => b.y0 + j * CELL;
  // Already on risky floor, or inside a cone right now: keep going, do not freeze there.
  const onMyWay = v.risky(v.cell(s.x, s.y)) || !!v.hot[v.cell(s.x, s.y)];
  const free = new Uint8Array(W * H);
  // Squatch can start a scene inside furniture (sitting on the bed) or inside a cone: let him step out.
  const mine = s.solids.filter((q) => s.x > q.x0 + 2 && s.x < q.x1 - 2 && s.y > q.y0 + 2 && s.y < q.y1 - 2);
  const hot = inDanger(s, s.x, s.y);
  const okCell = (x, y) => {
    const out = !s.solids.some((q) => !mine.includes(q) && x > q.x0 - 8 && x < q.x1 + 8 && y > q.y0 - 8 && y < q.y1 + 8);
    if (!out) return false;
    const k = v.cell(x, y);
    if (v.hot[k]) return hot && Math.hypot(x - s.x, y - s.y) < 120;
    return !v.risky(k) || onMyWay || v.justLeft(k);
  };
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) free[j * W + i] = okCell(cx(i), cy(j)) ? 1 : 0;
  const start = v.cell(s.x, s.y);
  const cost = new Float32Array(W * H).fill(Infinity),
    from = new Int32Array(W * H).fill(-1);
  cost[start] = 0;
  const open = [start];
  while (open.length) {
    let bi = 0;
    for (let k = 1; k < open.length; k++) if (cost[open[k]] < cost[open[bi]]) bi = k;
    const cur = open.splice(bi, 1)[0],
      ci = cur % W,
      cj = (cur - ci) / W;
    for (let dj = -1; dj <= 1; dj++)
      for (let di = -1; di <= 1; di++) {
        if (!di && !dj) continue;
        const ni = ci + di,
          nj = cj + dj;
        if (ni < 0 || nj < 0 || ni >= W || nj >= H) continue;
        const nk = nj * W + ni;
        if (!free[nk]) continue;
        const c2 = cost[cur] + (di && dj ? 1.414 : 1);
        if (c2 < cost[nk]) (cost[nk] === Infinity && open.push(nk), (cost[nk] = c2), (from[nk] = cur));
      }
  }
  let best = -1,
    bestD = Infinity,
    arrive = false;
  for (let k = 0; k < W * H; k++) {
    if (cost[k] === Infinity) continue;
    const d = Math.hypot(cx(k % W) - tx, cy((k - (k % W)) / W) - ty);
    const inside = d <= reach;
    // Prefer a cell inside the spot (cheapest walk); else the reachable cell nearest the spot.
    const score = inside ? cost[k] * CELL - 1e6 : d;
    if (score < bestD) ((bestD = score), (best = k), (arrive = inside));
  }
  if (best < 0 || best === start) return { wait: true, arrive };
  const path = [];
  for (let k = best; k !== -1 && k !== start; k = from[k]) path.push(k);
  path.reverse();
  let pickK = path[0];
  for (const k of path) if (lineOk(s, s.x, s.y, cx(k % W), cy((k - (k % W)) / W), !mine.length)) pickK = k;
  return { x: cx(pickK % W), y: cy((pickK - (pickK % W)) / W), arrive, last: pickK === best };
}

const tapGame = async (s, gx, gy) => {
  const r = s.picR;
  await tap(r[0] + (gx * r[2]) / 960, r[1] + (gy * r[3]) / 640);
};
const t0 = Date.now();
const wallNow = () => (Date.now() - t0) / 1000;
const now = () => GT;
const log = [];
const say = (s, what) => {
  const line = `${now().toFixed(1)}s ${s.scene}/${s.room} [${s.chip}] btn="${s.btn}" at ${s.x},${s.y} :: ${what}`;
  log.push(line);
  console.log(line);
};
const rects = { btn: new Map(), pic: new Map(), joy: new Map() };
const seen = { others: new Map(), inSolid: [], blocked: new Set(), selfRing: new Set(), caught: [], scenes: [], silent: [] };
const firstChip = new Map();
let lastChip = "",
  lastScene = "",
  loopScene = "", // the scene on the robot's previous look
  lastCaughtAt = -1e9;
const presses = new Map(),
  done = new Set(),
  directTried = new Set();
let lastKey = "",
  lastChange = 0,
  wander = 0,
  progress = 0,
  end = "game-time",
  shot = 0,
  shooting = SHOTS,
  jailUp = false,
  waitSince = 0,
  hidAt = 0,
  stillAt = "",
  stillTaps = 0;
let cardSeen = 0;
(async () => {
  while (shooting) {
    try {
      await page.screenshot({ path: join(OUT, "fr", String(shot++).padStart(5, "0") + ".jpg"), type: "jpeg", quality: 60 });
    } catch {}
    await wallSleep(110);
  }
})();

let lastGameAdvance = Date.now(),
  lastGT = -1;
while (now() < MAX_S) {
  const s = await st();
  GT = s.gt;
  // a real hang: the wall cap, or the game's clock not moving for 60 wall seconds
  if (GT > lastGT) ((lastGT = GT), (lastGameAdvance = Date.now()));
  if (wallNow() > WALL_CAP_S || Date.now() - lastGameAdvance > 60000) {
    end = "hung";
    say(s, `HUNG: ${wallNow().toFixed(0)} wall s, game clock ${GT.toFixed(1)} s`);
    break;
  }
  // (the end-of-chapter scoreboard is a menu screen: it hides the joystick and the big button and has its own NEXT, Brian 2026-11-29, menu-screen.js; a sample there is not the game's controls)
  if (!s.board) for (const [k, r] of [
    ["btn", s.btnR && [s.btnR[2], s.btnR[3]]],
    ["pic", s.picR && [s.picR[1]]],
    ["joy", s.joyR && [s.joyR[1]]],
  ])
    if (r) rects[k].has(r.join("x")) || rects[k].set(r.join("x"), `${now().toFixed(1)}s ${s.scene} "${s.btn}"`);
  if (s.ctrl && !s.mops && !s.zoom && s.pose === "stand" && inSolid(s, s.x, s.y, -6)) {
    // (which box: a person's feet or a thing, so a finding says what he stood in)
    const b = s.solids.find((q) => s.x > q.x0 + 6 && s.x < q.x1 - 6 && s.y > q.y0 + 6 && s.y < q.y1 - 6);
    seen.inSolid.push(`${now().toFixed(1)}s ${s.scene} at ${s.x},${s.y} in ${b ? (b.person ? "a person's feet " : b.id || "") + [b.x0, b.y0, b.x1, b.y1].map(Math.round).join(",") : "?"}`);
  }
  for (const q of s.others || []) {
    // (more than 6 px in, as for Squatch below: feet brushing an edge are not standing in it)
    const b = q.solid;
    if (Math.min(q.x - b.x0, b.x1 - q.x, q.y - b.y0, b.y1 - q.y) <= 6) continue;
    const k = `${s.scene}/${q.room}: ${q.who} in ${q.solid.id || [q.solid.x0, q.solid.y0, q.solid.x1, q.solid.y1].join(",")}`;
    seen.others.has(k) || seen.others.set(k, `${now().toFixed(1)}s ${k} at ${q.x},${q.y} (${s.step || s.chip})`);
  }
  if (s.ctrl && s.selfSpot) seen.selfRing.add(`${s.scene}: ${s.chip}`);
  if (s.by && !jailUp) {
    seen.caught.push(`${now().toFixed(1)}s ${s.scene} by ${s.by}`);
    say(s, "CAUGHT by " + s.by);
    lastCaughtAt = GT;
    // The part starts over, so everything in it is to do again.
    for (const k of [...done]) if (k.startsWith(s.scene + "|")) done.delete(k);
  }
  jailUp = !!s.by;
  look(s);
  // A part that starts over with no LOCKUP card on screen is its own finding.
  if (firstChip.get(s.scene) === undefined && s.chip) firstChip.set(s.scene, s.chip);
  if (s.chip && s.chip !== lastChip) {
    if (s.chip === firstChip.get(s.scene) && lastScene === s.scene && lastChip && !s.by && GT - lastCaughtAt > 6)
      (seen.silent.push(`${now().toFixed(1)}s ${s.scene}: back to "${s.chip}" from "${lastChip}" with no LOCKUP card (last captor: ${s.jailBy || "none"})`), say(s, "STARTED OVER with no card"));
    lastChip = s.chip;
    lastScene = s.scene;
  }
  const tag = s.scene + ": " + s.chip;
  if (!seen.scenes.length || seen.scenes[seen.scenes.length - 1][1] !== tag) seen.scenes.push([Math.round(now()), tag]);
  // (one day at a time: the part ends when the next day's beat begins)
  if (PART && PARTS[PART].until && s[PARTS[PART].until]) {
    end = "tally";
    say(s, `PART ${PART} done: the next day has begun`);
    break;
  }
  if (s.curId === "tally") {
    end = "tally";
    say(s, "TALLY CARD: Chapter 1 finished");
    await sleep(1500);
    break;
  }
  // The robot reads the screen, then taps a moment later. If the tally card came up in between, the tap
  // closed it and Chapter 2 began. Chapter 2 is only queued after the tally card (end of ch1 in
  // 14-ch1-day2.js), so arriving in Chapter 2 straight from Q9 means the tally was shown.
  if (String(s.scene).startsWith("G") && loopScene === "Q9") {
    end = "tally";
    say(s, "TALLY CARD: Chapter 1 finished (closed by the robot's last tap; now in Chapter 2)");
    break;
  }
  loopScene = s.scene;
  // Hit Balloon is a page of its own in a frame over the party (TALK · robot); the robot does not play it. It finishes the game
  // the way the page's NEXT button does (a loss counts), and the party takes over again.
  const hbFrame = page.frames().find((f) => f.url().includes("hit-balloon.html"));
  if (hbFrame) {
    say(s, "Hit Balloon is up in its frame: the robot ends it (a loss counts)");
    await hbFrame.evaluate(() => window.parent.postMessage({ ssqHitBalloon: { won: false, score: [0, 7] } }, "*")).catch(() => {});
    await wallSleep(600);
    continue;
  }
  // Spacesuit Parkour is up over the party (after the octopus's hug, src/modules/party-parkour.js); the robot does not
  // steer the run. It taps SKIP on the opening, lets the octopus catch him, and taps GIVE UP (a loss counts), and the
  // party takes over again. (tests/parkour-in-story.mjs wins it.)
  const run = await page.evaluate(() => (window.__parkourRun && window.__parkourRun.game ? window.__parkourRun.game.snapshot() : null)).catch(() => null);
  if (run) {
    say(s, "Spacesuit Parkour is up: " + run.phase);
    if (run.phase === "lose" || run.phase === "forever") await page.touchscreen.tap(Math.round(run.targets.giveX), Math.round(run.targets.giveY)).catch(() => {});
    else {
      const skipBtn = await page.$("#ss-parkour-skip");
      skipBtn && (await skipBtn.evaluate((b) => b.style.display !== "none")) && (await skipBtn.tap().catch(() => {}));
    }
    lastChange = GT;
    await wallSleep(600);
    continue;
  }
  const pk = s.party ? [s.party.scene, s.party.alarm, s.party.song, s.party.done, s.party.close, s.party.bag, !!s.party.card, s.polaroid].join(":") : "";
  const key = [s.scene, s.room, s.chip, s.mops, s.zoomKey, s.pressKey, done.size, seen.caught.length, s.dress ? JSON.stringify(s.dress.outfit) : "", s.pkDress ? JSON.stringify(s.pkDress.stacks) : "", pk].join("|");
  if (key !== lastKey) ((lastKey = key), (lastChange = GT), progress++);
  if (GT - lastChange > 75) {
    end = "stuck";
    say(s, "STUCK 75s. Spots: " + JSON.stringify(s.placed) + " mini=" + s.mini + " cur=" + s.cur + " ctrl=" + s.ctrl + " zoom=" + s.zoom + " step=" + s.step);
    break;
  }
  // The Mop-Off fills the phone: START on its rules card, then a finger swiped along Mops's half, row by row, as a kid
  // would; GO ON once the end board is up.
  if (s.mopoffWash) {
    const m = s.mopoffWash;
    if (m.canStart && m.start) (say(s, "MOP-OFF: START"), await tap(m.start.x, m.start.y));
    else if (m.canGoOn && m.goOn) (say(s, `MOP-OFF: MOPS ${m.result.mops}% to the robots' ${m.result.robots}%`), await tap(m.goOn.x, m.goOn.y));
    else if ((m.phase === "ready" || m.phase === "play") && m.field) {
      const F = m.field,
        row = (kidMopRow = (kidMopRow + 1) % 18),
        y = F.y + (30 + row * 38) * F.k;
      await page.touchscreen.touchStart(F.x + 205 * F.k, y);
      for (let x = 205; x <= 385; x += 30) (await page.touchscreen.touchMove(F.x + x * F.k, y), await sleep(25));
      await page.touchscreen.touchEnd();
    }
    await sleep(150);
    continue;
  }
  // The retired old Mop-Off (?mopoff=1 only): tap Mops to start, then keep a finger on the next dirt; tap the result card away.
  if (s.mopoff) {
    const m = s.mopoff;
    if (m.phase === "ready") (say(s, "MOP-OFF: tap to start"), await tap(m.mops.x, m.mops.y));
    else if (m.phase === "play" && m.dirty) await tap(m.dirty.x, m.dirty.y);
    else if (m.closes) (say(s, `MOP-OFF: ${m.result.win ? "MOPS WINS!" : "ROBOTS WIN"} ${m.result.mops}% to ${m.result.robots}%`), await tap(m.view.w / 2, m.view.h - 60));
    await sleep(300);
    continue;
  }
  // The dress-up fills the phone: drag a piece from the closet onto the next bare spot on Squatch, the way a kid
  // drags with a finger; when the meter is full, tap GO · party.
  if (s.dress) {
    const d = s.dress;
    if (d.go) {
      say(s, "DRESS: GO · party");
      await tap(d.go.x, d.go.y);
      await sleep(500);
      continue;
    }
    const spot = ["head", "face", "body", "legs"].find((k) => !d.outfit[k]);
    const piece = d.pieces[0];
    if (spot && piece) {
      say(s, `DRESS: drag ${piece.id} to ${spot}`);
      const to = d.spots[spot];
      await page.touchscreen.touchStart(piece.x, piece.y);
      for (let k = 1; k <= 8; k++) (await page.touchscreen.touchMove(piece.x + ((to.x - piece.x) * k) / 8, piece.y + ((to.y - piece.y) * k) / 8), await sleep(30));
      await page.touchscreen.touchEnd();
      await sleep(350);
    }
    continue;
  }
  // Pickup day's dress-up: drag each piece from the panel onto its own spot on Squatch, with a finger.
  if (s.pkDress && s.pkDress.pieces.length) {
    const piece = s.pkDress.pieces[0],
      to = s.pkDress.spots[piece.spot];
    say(s, `DRESS: drag ${piece.id} to ${piece.spot}`);
    await page.touchscreen.touchStart(piece.x, piece.y);
    for (let k = 1; k <= 8; k++) (await page.touchscreen.touchMove(piece.x + ((to.x - piece.x) * k) / 8, piece.y + ((to.y - piece.y) * k) / 8), await sleep(30));
    await page.touchscreen.touchEnd();
    await sleep(350);
    continue;
  }
  // The party's dance fills the screen: he taps the spot that glows on Squatch (the dance notes where it is).
  if (s.party && s.party.dance) {
    const gl = await page.evaluate(() => ((d) => (d && d.live && d.seen && d.seen.glow) || null)(window.__ss.op.ch1PartyNow && window.__ss.op.ch1PartyNow.dance));
    gl && (await tap(gl.x, gl.y));
    // One routine a visit (Brian 2026-11-25): then two buttons. A kid dances once more, faster, then goes back.
    const end = await page.evaluate(() => ((d) => (d && d.over && d.seen && d.seen.end ? { ...d.seen.end, level: d.level } : null))(window.__ss.op.ch1PartyNow && window.__ss.op.ch1PartyNow.dance));
    if (end) {
      const b = end.level >= 1 ? end.back : end.again;
      say(s, end.level >= 1 ? "TAP Back to the party" : "TAP Dance again");
      await sleep(700);
      await tap(b.x, b.y);
    }
    await sleep(400);
    continue;
  }
  // The evening's close-ups fill the screen: a kid looks, then taps what it shows. In the gallery he taps on through the
  // photos (the crooked photo's drawing is a secret); on the brochure he taps its X; on the order papers he puts his paw on
  // the box.
  if (s.evening) {
    const v = s.evening;
    if (!v.ready) {
      await sleep(200);
      continue;
    }
    await sleep(900);
    if (v.kind === "gallery") {
      // (Brian 2026-11-30: the drawing behind the crooked photo has no button; a kid taps NEXT on every photo)
      say(s, "TAP next photo");
      await tap(v.next.x, v.next.y);
    } else if (v.kind === "brochure" || v.kind === "crate") {
      // (round 7: the brochure in Mops's keeping, and the brochure beside the crate's stamp: each waits for a tap)
      say(s, "TAP the close-up's X");
      await tap(v.close.x, v.close.y);
    } else if (v.kind === "order") {
      // the choice: a kid picks MARK · box (the story goes on; PUT BACK · bin is the short ending, tested elsewhere)
      if (v.choose) (say(s, "TAP MARK · box"), await tap(v.mark.x, v.mark.y));
      else if (v.ending) (say(s, "TAP the ending"), await tap(v.ending === "last" ? v.goBack.x : v.tap.x, v.ending === "last" ? v.goBack.y : v.tap.y));
      else {
        say(s, "PAW on the order box");
        await page.touchscreen.touchStart(v.box.x, v.box.y);
        await sleep(500);
        await page.touchscreen.touchEnd();
      }
    }
    await sleep(500);
    continue;
  }
  // The group photo's Polaroid fills the screen until it is tapped: a kid looks, then taps it.
  if (s.polaroid) {
    say(s, "TAP the Polaroid");
    await sleep(1500);
    await tap(187, 430);
    await sleep(600);
    continue;
  }
  // Truth or fib at home after the cleanup (story pass 28-52, E2): two big buttons on the whole screen; a kid tells.
  if (s.party && s.party.truth) {
    say(s, "TAP TELL · the truth");
    await sleep(1200);
    await tap(s.party.truth.tell.x, s.party.truth.tell.y);
    await sleep(600);
    continue;
  }
  // The "more to find" card after an alarm: a finger on one of its two big buttons. The first time a kid goes back
  // to the party; the next time he keeps going.
  if (s.party && s.party.card) {
    const want = cardSeen++ ? "keep" : "back",
      b = s.party.card[want] || s.party.card.keep;
    say(s, "CARD: " + (s.party.card[want] ? want : "keep"));
    await sleep(1200);
    await tap(b.x, b.y);
    await sleep(700);
    continue;
  }
  if (s.up) {
    await tapGame(s, 480, 320);
    await sleep(220);
    continue;
  }
  // The cleanup after the party (story pass 28-52, E2): the player is Mops. A kid mops about until something is
  // outlined (the bucket, a tuft, the find, the doorway home), goes to it, presses what the button offers, and in the
  // Polaroid close-up taps what is outlined. Nobody watches him here.
  // (in the close-up he has no walking control: only the taps)
  if (s.party && s.party.scene === "P9" && s.party.clean && (s.ctrl || s.party.clean.close)) {
    const c = s.party.clean,
      m = s.party.mo;
    if (c.close) {
      const b = c.close === "shirt" ? c.targets.shirt : c.close === "feet" ? c.targets.feet : null;
      b && (say(s, "TAP the outlined " + c.close + " in the Polaroid"), await tapGame(s, b.x, b.y));
      await sleep(600);
      continue;
    }
    if (s.btn && s.btn !== "ACTION") {
      say(s, "PRESS " + s.btn);
      await tap(s.btnR[0] + s.btnR[2] / 2, s.btnR[1] + s.btnR[3] / 2);
      await sleep(500);
      continue;
    }
    // (a tuft is mopped by the beard, which hangs in front of him: come at it from the left)
    const t = c.beard >= 1 ? { x: c.bucket.x, y: c.bucket.y } : c.found ? { x: 477, y: 625 } : c.phase === "find" ? { x: c.find.x, y: c.find.y + 30 } : c.lit ? { x: (c.lit.x0 + c.lit.x1) / 2 - 30, y: (c.lit.y0 + c.lit.y1) / 2 + 4 } : { x: [90, 760][wander % 2], y: 320 + ((wander * 53) % 260) };
    c.lit && !c.found && c.beard < 1 && c.phase !== "find" && m.x > t.x - 10 && (await tapGame(s, t.x - 60, t.y), await sleep(700));
    c.lit || c.beard >= 1 || c.found || c.phase === "find" || wander++;
    say(s, `MOPS toward ${Math.round(t.x)},${Math.round(t.y)}`);
    await tapGame(s, t.x, t.y);
    await sleep(c.lit ? 1200 : 1500);
    continue;
  }
  // The snack close-up: a tap on the top snack left (nothing stands on it) while the bartender's back is turned
  // and stays turned a while; with three in the bag, LEAVE · bar. (A kid who pulls from the middle brings the pile
  // down: tools/party-robot.mjs plays that.)
  if (s.snack) {
    if (s.party.bag >= 3 && !s.snack.busy) {
      say(s, "TAP LEAVE · bar");
      await tapGame(s, s.snack.leave[0], s.snack.leave[1]);
      await sleep(500);
      continue;
    }
    const top = s.snack.slots.findIndex((id) => id >= 0);
    if (top >= 0 && !s.snack.busy && s.snack.phase === "back" && s.snack.t > 0.5 && s.snack.t < 2.4) {
      say(s, "TAP a snack (slot " + top + ")");
      await tapGame(s, s.snack.at[top][0], s.snack.at[top][1]);
      await sleep(900);
      continue;
    }
    if (top < 0 && !s.snack.busy) {
      await tapGame(s, s.snack.leave[0], s.snack.leave[1]);
      await sleep(500);
      continue;
    }
    await sleep(150);
    continue;
  }
  // A visible NEXT closes an inspection even while walking controls are paused.
  // Read and touch the actual button; do not bypass the close-up or mutate story state.
  if (!s.ctrl && s.btn === "NEXT" && s.btnR) {
    say(s, "PRESS NEXT");
    await tap(s.btnR[0] + s.btnR[2] / 2, s.btnR[1] + s.btnR[3] / 2);
    await sleep(350);
    continue;
  }
  if (!s.ctrl) {
    await sleep(200);
    continue;
  }
  // (ROLL · ball works anywhere in the lunch sneak and the night's loading bay, so it is on the button nearly all the
  // time; a kid who has a hiding place to go to goes there: the robot leaves the ball alone, except where rolling up
  // is the goal itself: ROLL_STEPS)
  // (the steps where rolling up is the goal: the hairball in the hallway, the evening's robot
  // in the hallway, the escape night's wait by the vent)
  // (and pickup day's climb-out, 55, where he comes out of his crate beside the robots: rolled up he waits for them to
  // carry crate two to the ramp, as the showing tool does; before 2026-11-27 the robot never rolled there and was caught
  // the moment it stepped away)
  // (pk-sneak left the list on 2026-11-28: since round 9 fix 71 the robot is already out cleaning by the floor vent when
  // he climbs out, and the old robots stand idle by the ramp, so nothing passes him and the mailbox is the way. With the
  // ball allowed there, the robot rolled up at the climb-out spot, held still 20 s because the bay's cones are always on
  // screen, stepped out, rolled again, and stopped 75 s at "Squatch: hide in the mailbox".)
  // (bay-cargo left the list too: round 9 fix 30 deleted the cargo sneak.)
  const ROLL_STEPS = ["bay-walkby", "ev-dodge", "ev-rollup", "es-ball"];
  // (and wherever the game offers the ball because he has just been seen, its hot ROLL · ball: the escape's bay at night,
  // "es-ball-any". Before 2026-11-27 the robot left that alone too, so in beat 47 every sighting ran on to the guard and
  // the LOCKUP card: caught 39 times from KID_START=bay:pa)
  const seenBall = s.placed.some((p) => /ball-any$/.test(p.id));
  const avoid = (v) => AVOID.some((a) => v.startsWith(a)) || (v === "ROLL · ball" && !ROLL_STEPS.includes(s.step) && !seenBall);
  // The lunch sneak's hall (src/modules/lunch-sneak.js): the glowing hallway doorway is the goal, offered whenever no
  // alarm is on; the plant and the crates are cover a kid uses when someone looks his way, not things to do. Before
  // 2026-11-27 the robot pressed every HIDE it stood by first and then held still 20 s while the guests' cones were on
  // screen (they always are), plant, crate, plant, crate, until its 75 s without progress ran out: the stall at "take
  // Mops his lunch in the hallway". It now walks for the doorway (its path keeps out of the cones and waits for them),
  // and hides only in an alarm, when the doorway is not offered.
  const luDoor = s.placed.some((p) => p.id === "lu-door");
  // The party's FUR alarm: the chip says "run home and hide!", and a kid runs home. (Since round 9 fix 4 a plant in the
  // alarm hands back to the party where he hid; with a costume piece gone into the vent he is seen again the moment he
  // steps out, and before 2026-11-28 the robot hid in the plant, stepped out, and hid again for 400 s.)
  const runHome = !!(s.party && s.room === "hall" && /run home and hide/.test(s.chip));
  // (a TALK button for a game he has already played is left alone: replaying is allowed for a person, but a robot
  // that replays one game forever never lets the party's floor clock run, since the clock stops during a game)
  const TALKED = { "TALK · dancer": "dance", "TALK · octopus": "octopus", "TALK · bartender": "snacks", "TALK · Isfred": "official", "TALK · robot": "balloon" };
  const talkedAlready = (st) => !!st.party && !!TALKED[st.btn] && (st.party.doneKeys || []).includes(TALKED[st.btn]);
  const coverOnly = (v) => (luDoor || runHome) && (v.startsWith("HIDE") || v === "ROLL · ball");
  // The escape's close-ups: the office keypad (type the number on the pink slip beside it, one key at a time), the
  // snack site (its big button), the snack counter (each snack in turn).
  // (when the step has moved on with its close-up still open, the booked crate's TAKE · label, the button is pressed
  // as anywhere: before 2026-11-27 the robot waited here for a tap it had no rule for, 75 s, and stopped)
  const escTap = s.esc && (s.esc.step === "pad" || s.esc.step === "site" || ((s.esc.step === "snacks" || s.esc.step === "food") && !s.esc.carry && s.esc.snacks.length));
  if (s.esc && (escTap || !s.btn || s.btn === "ACTION")) {
    const E = s.esc;
    if (E.step === "pad") {
      const d = SLIP_CODE[E.typed.length] || SLIP_CODE[0];
      say(s, "KEY " + d);
      await tapGame(s, E.keys[d].x, E.keys[d].y);
    } else if (E.step === "site") {
      say(s, "TAP the outlined choice on the pickup page");
      await tapGame(s, (E.ret.x0 + E.ret.x1) / 2, (E.ret.y0 + E.ret.y1) / 2);
    } else if ((E.step === "snacks" || E.step === "food") && !E.carry && E.snacks.length) {
      say(s, "TAP a snack");
      await tapGame(s, E.snacks[0].x, E.snacks[0].y);
    }
    await sleep(450);
    continue;
  }
  // The flyer sneak (party P4; Brian 2026-11-25, "End of the bar, moving cones"): the cones sweep on a fixed
  // rhythm, the same every play, which a kid learns by watching; the robot knows that rhythm (the game's own cones
  // over time, tests/party-sneak.mjs) and times its way: it waits where no cone reaches, then goes. Its finger is on
  // the planned place for the moment it is, every tenth of a second.
  // The group photo has been taken: the whole row walks off, and so does a kid (still in his place 2 s after the click,
  // they see him, #46). Before 2026-11-28 the robot's wander held still there (the row's cones on every side of its
  // map), was seen, and caught, and the photo came round again.
  if (s.party && s.ctrl && (s.party.shot === "flash" || s.party.shot === "back") && Math.hypot(s.x - 602, s.y - 356) < 44) {
    say(s, "STEP OUT of the photo row");
    await tapGame(s, 602, 460);
    await sleep(700);
    continue;
  }
  const p4 = s.party && s.party.scene === "P4" && s.room === "hall" && !s.party.alarm ? await page.evaluate(() => window.__ss.op.ch1PartyNow.flyer) : "";
  if ((p4 === "stage" || p4 === "paw") && (p4 === "paw" || s.btn !== "GRAB · flyer")) {
    const H = await import(join(root, "src", "modules", "party-hall.js"));
    const to = p4 === "stage" ? H.FLYER.reach : { x: H.HALL_DOOR.x, y: H.HALL_DOOR.y - 50, r: 30 };
    const t0p = await page.evaluate(() => window.__ss.op.ch1PartyNow.sweepT || 0),
      tl = await sneak.coneTimeline(page, t0p + 75),
      plan = sneak.planSneak(tl, { x: s.x, y: s.y }, t0p + 0.3, to, { hidden: s.pose === "hidden" });
    say(s, plan ? `TIME the cones to the ${p4 === "stage" ? "flyer" : "door"} (${(plan[plan.length - 1].t - t0p).toFixed(1)} s)` : "NO timed way now");
    if (plan)
      for (let k = 0; k < 900; k++) {
        const q = await page.evaluate(() => { const n = window.__ss.op, p = n.ch1PartyNow; return p ? { t: p.sweepT || 0, x: n.sq.x, y: n.sq.y, alarm: !!p.alarm, ctrl: !!n.ctrl, room: n.room } : null; });
        if (!q || q.alarm || q.room !== "hall" || q.t > plan[plan.length - 1].t + 1.5) break;
        const at = plan.find((w) => w.t >= q.t + 0.1) || plan[plan.length - 1];
        Math.hypot(at.x - q.x, at.y - q.y) > 6 && q.ctrl && (await tapGame(s, at.x, at.y));
        if (at === plan[plan.length - 1] && Math.hypot(q.x - at.x, q.y - at.y) < 14) break;
        await sleep(90);
      }
    p4 === "paw" && (await tapGame(s, H.HALL_DOOR.x, H.HALL_DOOR.y + 12));
    await sleep(300);
    continue;
  }
  // Night one's walk home through the hallway (evening.js step backway): the tiny vacuum drives one slanted line, the
  // same every play, beeping and spinning at each end (night-vacuum.js). Its cone sweeps the back wall, the middle and
  // the front in turn, so a kid walks when it has just turned at the back end and is driving away toward the front: the
  // wall is clear for about six seconds, and the walk takes under five. Walking at once (as the robot did before the
  // vacuum had a beat) is the same retry every time, since the vacuum starts from the same place on each retry.
  if (s.step === "ev-backway" && s.room === "passage" && s.x > 700 && s.pose === "stand") {
    const vac = await page.evaluate(() => { const e = window.__ss.op.ch1Evening; return e && e.vacuum && !e.alarm ? { dir: e.vacuum.dir, bump: e.vacuum.bump, u: e.vacuum.u } : null; });
    if (vac && !(vac.dir < 0 && !vac.bump && vac.u > 0.6)) {
      say(s, "WAIT for the vacuum to turn at the back and drive away from the wall");
      await sleep(120);
      continue;
    }
  }
  // Night one's loading bay (src/modules/evening.js): the night robot's look is the same every play (down 2 s, at the
  // back wall 4 s, R64), which a kid learns by watching. Seen, he rolls up at once where he is (ROLL · ball) and holds
  // still. To cross the robot's column he waits on its far side, at the front, until it has just turned to the back
  // wall, then walks along the front.
  const night = s.room === "hangar" ? await page.evaluate(() => ((b, n) => (b && n ? { step: n.step, alarm: !!n.alarm, look: b.place.nightLook(n.nightT || 0).phase, t: n.nightT || 0 } : null))(window.SSQ.beat("ch1-evening"), window.__ss.op.ch1Evening)) : null;
  if (night && night.alarm && s.btn === "ROLL · ball" && s.pose === "stand") {
    say(s, "PRESS ROLL · ball (seen in the bay)");
    await tap(s.btnR[0] + s.btnR[2] / 2, s.btnR[1] + s.btnR[3] / 2);
    await sleep(400);
    continue;
  }
  if (night && !night.alarm && (night.step === "post" || night.step === "back") && s.pose === "stand") {
    const west = night.step === "back", // going home: from the mail room's side to the door's side
      far = west ? s.x > 560 : s.x < 400;
    if (far) {
      const wait = west ? { x: 650, y: 585 } : { x: 330, y: 585 };
      if (Math.hypot(s.x - wait.x, s.y - wait.y) > 20) {
        say(s, `WALK to the corner by the robot's column (${wait.x},${wait.y})`);
        const st2 = nextStep(s, wait.x, wait.y, 12);
        await tapGame(s, st2.wait ? wait.x : st2.x, st2.wait ? wait.y : st2.y);
        await sleep(500);
        continue;
      }
      // wait for the turn to the back wall, then along the front
      const q = await page.evaluate(() => ((b, n) => b.place.nightLook(n.nightT).phase)(window.SSQ.beat("ch1-evening"), window.__ss.op.ch1Evening));
      if (q !== "turn") {
        await sleep(60);
        continue;
      }
      say(s, "CROSS the robot's column along the front (it looks at the back wall)");
      const to = west ? { x: 300, y: 585 } : { x: 640, y: 585 };
      await tapGame(s, to.x, to.y);
      for (let i = 0; i < 40; i++) {
        await sleep(100);
        const q2 = await st();
        if (west ? q2.x < 330 : q2.x > 610) break;
      }
      continue;
    }
  }
  // The escape's bay at night (47, "sneak to the big vent"): the night robot patrols in front of the walkway, looking up
  // at the vent while it goes right and the way it goes while it goes left (escape-place.js ES_BAY.patrol), the same
  // every play, which a kid learns by watching. The way to the vent is round the walkway's right end, through the gap
  // by the mail room, then along the back wall. The robot waits at the front by that gap until the robot goes left
  // past the middle, then goes up the gap and along. To get to the gap it goes along the front while the robot looks
  // up. (Until 2026-11-27 it walked straight for the vent and the robot saw it every time, roll, wait, wander, until
  // its time ran out.)
  const esc47 = s.room === "hangar" && s.pose === "stand" && s.ctrl && s.placed.some((p) => p.id === "es-vent") ? await page.evaluate(() => { const r = window.__ss.op.ch1Escape && window.__ss.op.ch1Escape.robot; return r ? { x: r.x, f: r.f, phase: r.phase } : null; }) : null;
  if (esc47 && esc47.phase === "patrol") {
    const GAP = { x: 636, y: 585 },
      atGap = Math.abs(s.x - GAP.x) < 24 && s.y > 560,
      inGap = s.x > 600 && s.x < 660 && s.y < 560;
    if (inGap || (atGap && esc47.f < 0 && esc47.x < 480)) {
      say(s, "UP the gap by the mail room and along the back wall to the vent (the robot looks the other way)");
      await tapGame(s, GAP.x, 330);
      for (let i = 0; i < 30; i++) {
        await sleep(100);
        const q = await st();
        if (q.y < 345 || q.room !== s.room) break;
      }
      await tapGame(s, 846, 322);
      await sleep(1500);
      continue;
    }
    if (!atGap) {
      if (s.y < 570 && !(s.x > 560 && s.x < 660)) {
        // first down to the front edge, while the robot looks up at the vent
        if (esc47.f > 0 && esc47.x < 420) (say(s, "DOWN to the front while the robot looks up"), await tapGame(s, s.x, 585), await sleep(1200));
        else await sleep(150);
        continue;
      }
      say(s, "ALONG the front to the gap by the mail room");
      await tapGame(s, GAP.x, GAP.y);
      await sleep(900);
      continue;
    }
    await sleep(150);
    continue;
  }
  // Hidden (or rolled up) with a cone on screen: stay put, the way a kid holds still while someone is looking.
  if ((s.pose === "hidden" || s.pose === "under" || s.pose === "ball") && (s.cones.length || (s.party && s.party.alarm)) && GT - (hidAt || (hidAt = GT)) < 20) {
    await sleep(250);
    continue;
  }
  if (s.pose !== "hidden" && s.pose !== "under" && s.pose !== "ball") hidAt = 0;
  // (with three snacks in his bag he has had enough of the snack bar: he does not open it again)
  const verb = s.btn && s.btn !== "ACTION" && !avoid(s.btn) && !coverOnly(s.btn) && !(s.btn === "TALK · bartender" && s.party && s.party.bag >= 3) && !talkedAlready(s) ? s.btn : "";
  const vkey = s.scene + "|" + verb;
  // Press what is offered, but not the same thing over and over when nothing new came of it.
  const pr = presses.get(vkey) || { count: 0, at: -1 };
  if (verb && (pr.count < 2 || pr.at !== progress)) {
    presses.set(vkey, { count: pr.count + 1, at: progress });
    // (a place with no button, a walk-through doorway, is never done by pressing something else: "".startsWith is
    // always true, so before 2026-11-26 every HIDE or ROLL press marked the doorways done (the party's way home, the
    // lunch sneak's hallway), and the robot hid in a plant over and over until its time ran out)
    // Every party game's button is "TALK · someone", so matching the verb alone marked all five games done the moment
    // he talked to one of them, and he then wandered the hall until stuck. Other verbs still match the way they did.
    for (const p of s.placed) {
      if (!p.verb) continue;
      const label = p.cap ? p.verb + " · " + p.cap : p.verb;
      if (p.verb === "TALK" ? verb === label : verb.startsWith(p.verb)) done.add(s.scene + "|" + (p.id || p.verb + p.cap));
    }
    say(s, "PRESS " + verb);
    await tap(s.btnR[0] + s.btnR[2] / 2, s.btnR[1] + s.btnR[3] / 2);
    await sleep(500);
    continue;
  }
  // Closing time: Mops has come in mopping and his hearts point at Squatch; a kid walks Squatch over to him.
  if (s.party && s.party.mops && !s.placed.length) {
    const m = s.party.mops;
    say(s, `WALK to Mops (${m.x},${m.y})`);
    const step = nextStep(s, m.x, Math.max(s.bounds.y0, Math.min(s.bounds.y1, m.y)), 40);
    if (!step.wait) await tapGame(s, step.x, step.y);
    else await tapGame(s, m.x, m.y);
    await sleep(600);
    continue;
  }
  // (a spot is avoided by its whole button words, "ROLL · ball": until 2026-11-28 its verb alone never matched, and the
  // robot walked 12 s to the ball spot on its own feet at pickup day's climb-out)
  const open = s.placed.filter((p) => p.x && !avoid(p.cap ? p.verb + " · " + p.cap : p.verb) && !(runHome && p.verb && coverOnly(p.verb)) && !done.has(s.scene + "|" + (p.id || p.verb + p.cap)));
  if (open.length) {
    const p = open.sort((a, b) => Math.hypot(a.x - s.x, a.y - s.y) - Math.hypot(b.x - s.x, b.y - s.y))[0];
    const pk = s.scene + "|" + (p.id || p.verb + p.cap);
    // First, what a kid does: tap the thing itself. If Squatch stops short of it, that is a finding.
    const v = look(s);
    const calm = (x0, y0, x1, y1) => {
      const k = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 8));
      for (let i = 0; i <= k; i++) if (v.risky(v.cell(x0 + ((x1 - x0) * i) / k, y0 + ((y1 - y0) * i) / k))) return false;
      return true;
    };
    // Pushing his crate (pickup day, 53), Mops is a crate longer than the robot's own map of the room knows: a kid taps
    // the doorway and lets the game's walk take him round the tables, and taps it again when he stops. (Until 2026-11-27
    // the robot's own short steps, a new one every fifth of a second, each started the game's way round afresh, and
    // he stood shuffling by the hall's table for 75 s.)
    if (s.mops && s.step === "pk-push" && !p.verb) {
      say(s, `TAP the doorway and let him walk (${p.x},${p.y})`);
      await tapGame(s, p.x, p.y);
      let prev = "";
      for (let i = 0; i < 40; i++) {
        await sleep(250);
        const s2 = await st();
        if (s2.room !== s.room || s2.step !== s.step || !s2.ctrl) break;
        const pos = s2.x + "," + s2.y;
        if (pos === prev) break;
        prev = pos;
      }
      continue;
    }
    const py = Math.max(p.y, s.bounds.y0);
    if (!directTried.has(pk) && lineOk(s, s.x, s.y, p.x, py, false) && calm(s.x, s.y, p.x, py)) {
      directTried.add(pk);
      say(s, `TAP ${p.verb} · ${p.cap} (${p.x},${p.y})`);
      await tapGame(s, p.x, p.y);
      let prev = "",
        still = 0,
        got = false,
        s2 = s;
      for (let i = 0; i < 40 && still < 4; i++) {
        await sleep(150);
        s2 = await st();
        // (or the step moved on: the vent's tunnel ends where its far end is reached, into the room, 48)
        // (or he went through the doorway he was sent to: the room changed; until 2026-11-27 the robot then read his
        // place in the next room, the hallway's (860, 332), as stopped short of the bay's doorway)
        if (!s2.ctrl || s2.up || s2.scene !== s.scene || s2.step !== s.step || s2.room !== s.room) { got = true; break; }
        // (a doorway with no button is reached only by walking into it: "".startsWith is always true, so it waits for
        // the walk; stepping in before it ended stopped him short of the lunch sneak's hallway doorway every time)
        if ((p.verb && s2.btn.startsWith(p.verb)) || Math.hypot(s2.x - p.x, s2.y - p.y) < Math.max(40, (p.r || 0) - 10)) { got = true; break; }
        const pos = s2.x + "," + s2.y;
        still = pos === prev ? still + 1 : 0;
        prev = pos;
      }
      if (!got && process.env.KID_DEBUG) console.log("  debug-short", await page.evaluate(() => { const n = window.__ss.op; return JSON.stringify({ sq: [n.sq.x, n.sq.y], mo: [n.mo.x, n.mo.y, n.moPose, !!n.mo.walking], walkTo: n.walkTo, solids: window.__ss.solids().map((b) => [b.id || "", Math.round(b.x0), Math.round(b.y0), Math.round(b.x1), Math.round(b.y1)]), phys: window.SSQ.physicsNow ? window.SSQ.physicsNow() : null }); }));
      if (!got) (seen.blocked.add(`${s.scene}: a tap on "${p.verb} · ${p.cap}" at ${p.x},${p.y} leaves Squatch at ${s2.x},${s2.y}`), say(s2, "STOPPED SHORT of " + p.verb + " · " + p.cap));
      continue;
    }
    const step = nextStep(s, p.x, Math.max(s.bounds.y0, Math.min(s.bounds.y1, p.y)), Math.max(28, (p.r || 70) - 30));
    // A doorway with no button right beside him (his feet a step from its opening) that no safe way leads into (the
    // grid keeps clear of the walls round it): a kid just taps the doorway.
    if (step.wait && !p.verb && Math.hypot(p.x - s.x, p.y - s.y) < 110) {
      say(s, `TAP the doorway beside him (${p.x},${p.y})`);
      await tapGame(s, p.x, p.y);
      await sleep(900);
      continue;
    }
    if (step.wait) {
      waitSince = waitSince || GT || 1e-3;
      if (GT - waitSince > 12) {
        waitSince = 0;
        done.add(pk);
        say(s, `GAVE UP on ${p.verb} · ${p.cap} for now (no safe way found)`);
      }
      await sleep(200);
      continue;
    }
    waitSince = 0;
    // A step that does not move him (a tap right beside him can be too short to walk), again and again: a kid taps the
    // place itself.
    const here = s.x + "," + s.y + "|" + pk;
    stillTaps = here === stillAt ? stillTaps + 1 : 0;
    stillAt = here;
    if (stillTaps >= 12) {
      stillTaps = 0;
      say(s, `NOT MOVING: tap ${p.verb} · ${p.cap} itself (${p.x},${p.y})`);
      // KID_DEBUG=1: what the game has for the walk when he does not move
      process.env.KID_DEBUG && console.log("  debug", await page.evaluate(() => { const n = window.__ss.op; return JSON.stringify({ sq: [n.sq.x, n.sq.y], mo: [n.mo.x, n.mo.y, n.mo.f], walkTo: n.walkTo, cur: n.cur && n.cur.k, ctrl: n.ctrl, mops: window.__ss.ch.mops, pose: [n.sqPose, n.moPose] }); }));
      await tapGame(s, p.x, p.y);
      await sleep(600);
      continue;
    }
    await tapGame(s, step.x, step.y);
    await sleep(step.last ? 350 : 220);
    continue;
  }
  if (s.placed.length && GT - lastChange > 20) {
    for (const k of [...done]) if (k.startsWith(s.scene + "|")) done.delete(k);
    directTried.clear();
    say(s, "RETRY everything in this scene");
    lastChange = GT - 1;
    await sleep(300);
    continue;
  }
  // At the party in disguise, the spotlight on the dance floor (drawn on the floor) is somewhere a kid goes to see.
  const pts = s.party && s.party.scene === "P6" ? [[470, 372], [760, 470], [480, 540], [240, 560], [470, 372], [600, 420]] : [[760, 470], [480, 540], [240, 560], [820, 560], [600, 420]];
  const w = pts[wander++ % pts.length];
  const step = nextStep(s, w[0], w[1], 30);
  say(s, `WANDER toward ${w}`);
  if (!step.wait) await tapGame(s, step.x, step.y);
  await sleep(1200);
}
shooting = false;
await sleep(300);
const fin = await st();
const found = {
  "button-size": rects.btn.size > 1 ? [...rects.btn].map(([k, v]) => `${k} at ${v}`) : [],
  "page-jump": rects.pic.size > 1 || rects.joy.size > 1 ? [...rects.pic].map(([k, v]) => `picture top ${k} at ${v}`) : [],
  "squatch-in-furniture": seen.inSolid.slice(0, 20),
  "someone-else-in-furniture": [...seen.others.values()].slice(0, 20),
  "tap-stops-at-furniture": [...seen.blocked],
  "ring-on-squatch": [...seen.selfRing],
  "start-over-without-card": seen.silent,
  "script-error": errors.slice(0, 10),
  "not-finished": end === "tally" ? [] : [`stopped (${end === "game-time" ? "too slow in game time" : end}) in ${fin.scene}/${fin.room}: ${fin.chip}`],
};
const out = { end, seconds: Math.round(now()), wallSeconds: Math.round(wallNow()), final: { scene: fin.scene, room: fin.room, chip: fin.chip }, caught: seen.caught, scenes: seen.scenes, found, shots: shot };
writeFileSync(join(OUT, "kid-play.json"), JSON.stringify(out, null, 1));
process.env.KID_SKIP === "1" && writeFileSync(join(OUT, "skips.json"), JSON.stringify(await page.evaluate(() => window.__skips || []), null, 1));
writeFileSync(join(OUT, "kid-play-log.txt"), log.join("\n"));
console.log(`Played ${out.seconds}s game time (${out.wallSeconds}s wall), ended: ${end}, caught ${seen.caught.length} times, last scene ${fin.scene} (${fin.chip})`);
for (const [name, list] of Object.entries(found)) {
  if (!list.length) {
    g.check(`kid play: no ${name}`, true);
    if (KNOWN[name]) console.log(`NOTE ${name} is on the known list but did not happen this run. If it is fixed, take it off the list.`);
  } else if (KNOWN[name]) console.log(`KNOWN ${name} (${list.length}): ${KNOWN[name]}\n   e.g. ${list.slice(0, 3).join("\n        ")}`);
  else g.check(`kid play: no ${name}`, false, list.slice(0, 5));
}
if (SHOTS && shot > 10) {
  // Join the pictures into a video that plays at the speed the robot played.
  const fps = Math.max(1, shot / Math.max(1, out.seconds)).toFixed(2);
  const mp4 = join(OUT, "chapter-1.mp4");
  const ff = spawnSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", fps, "-i", join(OUT, "fr", "%05d.jpg"), "-vf", "pad=ceil(iw/2)*2:ceil(ih/2)*2", "-r", "10", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "30", mp4]);
  console.log(ff.status === 0 ? `Video: ${mp4}` : "Video not made (is ffmpeg installed?)");
}
await g.finish("ch1-kid-play");
