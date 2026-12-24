/**
 * The ship between chapters: each leg opens from that chapter's tally and lands in the next chapter,
 * on a phone (390x844) and an iPad (1024x768). Every shelf game starts and comes back. SKIP works.
 *   node tests/ship-trip.mjs
 */
import { readFileSync } from "node:fs";
import { startGame, sleep } from "./game-page.mjs";

const GAMES = ["tictactoe", "connect4", "mancala", "checkers", "dots", "hidesnacks", "codebreaker", "crazyeights", "reversi", "morris", "yacht", "backgammon", "riddles"];
const LEGS = [
  { n: 1, panel: "tally", start: "sceneG0", scene: "G", file: "leg1.html" },
  { n: 2, panel: "tally2", start: "sceneP0", scene: "P", file: "leg2.html" },
  { n: 3, panel: "tally3", start: "sceneM0", scene: "M", file: "leg3.html" },
];
const PHONE = { width: 390, height: 844 };
const IPAD = { width: 1024, height: 768 };

const g = await startGame({ port: 8933, name: "ship-trip" });
const logs = [];
function watch(page) {
  page.on("console", (m) => {
    if (m.type() === "error") logs.push(m.text());
  });
  page.on("pageerror", (e) => logs.push(String(e && e.message ? e.message : e)));
}

async function tap(page, id, x, y) {
  await page.evaluate(
    (id, x, y) => {
      const w = document.getElementById(id).contentWindow;
      const cv = w.document.querySelector("canvas");
      const r = cv.getBoundingClientRect();
      const base = { bubbles: true, cancelable: true, clientX: r.left + x, clientY: r.top + y, pointerId: 1, pointerType: "touch", isPrimary: true };
      cv.dispatchEvent(new w.PointerEvent("pointerdown", { ...base, button: 0, buttons: 1 }));
      cv.dispatchEvent(new w.PointerEvent("pointerup", { ...base, button: 0, buttons: 0 }));
    },
    id,
    x,
    y,
  );
}

async function legReady(page) {
  await page.waitForFunction(
    () => {
      try {
        const w = document.getElementById("ssq-ship-leg") && document.getElementById("ssq-ship-leg").contentWindow;
        return !!(w && w.__shipLeg && w.__shipLeg.debug);
      } catch (e) {
        return false;
      }
    },
    { timeout: 8000 },
  );
}

async function debug(page) {
  return page.evaluate(() => document.getElementById("ssq-ship-leg").contentWindow.__shipLeg.debug());
}

async function until(page, ok, ms, why) {
  const t0 = Date.now();
  let last = null;
  while (Date.now() - t0 < ms) {
    last = await debug(page);
    if (ok(last)) return last;
    await sleep(80);
  }
  throw new Error(why + " last=" + JSON.stringify(last && { phase: last.phase, talked: last.talked, buttons: (last.buttons || []).map((b) => b.id) }));
}

async function openFromTally(page, leg) {
  await page.evaluate((leg) => {
    const n = window.__ss.op;
    n.scene = "Q9";
    n.cur = { k: "panel", id: leg.panel };
    n.q = [{ k: "do", f: () => window.__ss[leg.start]() }];
    n.bt = 1;
    n.ctrl = false;
  }, leg);
  await page.evaluate(() => window.__ss.tick(0.05));
  await page.evaluate(() => {
    window.__ss.op.bt = 1;
    window.__ss.opTap();
  });
  // Starting the ride loads its page in a frame. That load can end this very call; the ride is still up.
  await page.evaluate(() => window.__ss.tick(0.05)).catch(() => {});
  await sleep(300);
}

// How a shelf game page draws Squatch: jacket blue in his idle drawing, beard white in "fidget", and whether "fidget" differs from idle.
async function gameLook(page, frameId) {
  return page.evaluate((frameId) => {
    const w = frameId ? document.getElementById(frameId).contentWindow : window;
    const c = w.document.createElement("canvas");
    c.width = 300;
    c.height = 300;
    const x = c.getContext("2d", { willReadFrequently: true });
    const px = (mood) => {
      x.clearRect(0, 0, 300, 300);
      w.drawSquatch(x, 150, 260, 200, mood);
      return x.getImageData(0, 0, 300, 300).data;
    };
    const count = (d, r, g, b) => {
      let k = 0;
      for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200 && d[i] === r && d[i + 1] === g && d[i + 2] === b) k++;
      return k;
    };
    const idle = px("idle"), fid = px("fidget"), lap = px("lap"), scr = px("scratch");
    let fidgetDiff = 0;
    for (let i = 0; i < idle.length; i++) if (idle[i] !== fid[i] || idle[i] !== lap[i] || idle[i] !== scr[i]) fidgetDiff++;
    return { dressed: !!w.SHIP_SQUATCH_DRESSED, jacket: count(idle, 52, 120, 246), beard: count(fid, 244, 245, 248) + count(lap, 244, 245, 248), fidgetDiff };
  }, frameId);
}

async function playLeg(page, leg) {
  await openFromTally(page, leg);
  await legReady(page);
  await until(page, (d) => d && d.phase === "card", 8000, "card");
  let d = await debug(page);
  const ok = d.buttons.find((b) => b.id === "ok");
  const audio = await page.evaluate(() => (document.getElementById("ssq-ship-leg").contentWindow.__shipOpenAudio || []).length);
  await tap(page, "ssq-ship-leg", ok.x + ok.w / 2, ok.y + ok.h / 2);
  await until(page, (s) => s && s.phase === "cabin", 4000, "cabin");
  // The speaker is off, so the tap that closed the card must not start a sound engine.
  const audioAfter = await page.evaluate(() => (document.getElementById("ssq-ship-leg").contentWindow.__shipOpenAudio || []).length);
  // Speaker on: the next tap may start an engine. Speaker off again: that engine goes quiet.
  await page.evaluate(() => window.__ss.soundToggle());
  await tap(page, "ssq-ship-leg", 40, 80);
  await sleep(150);
  const started = await page.evaluate(() => {
    const list = document.getElementById("ssq-ship-leg").contentWindow.__shipOpenAudio || [];
    return list.some((ac) => ac.state === "running");
  });
  await page.evaluate(() => window.__ss.soundToggle());
  await page.evaluate(() => window.__ss.tick(0.05));
  const quietAgain = await page.evaluate(() => {
    const list = document.getElementById("ssq-ship-leg").contentWindow.__shipOpenAudio || [];
    return list.every((ac) => ac.state !== "running");
  });
  const t0 = Date.now();
  while (Date.now() - t0 < 15000) {
    d = await debug(page);
    if (d.talked) break;
    const m = d.rects && d.rects.mops;
    if (d.talkI < 0 && m) await tap(page, "ssq-ship-leg", m.x + m.w / 2, m.y + Math.min(m.h / 2, 40));
    else await tap(page, "ssq-ship-leg", d.W / 2, Math.min(d.H * 0.4, 280));
    await sleep(450);
  }
  if (!d.talked) throw new Error("talk never finished");
  d = await debug(page);
  const shelf = d.rects.shelf;
  await tap(page, "ssq-ship-leg", shelf.x + shelf.w / 2, shelf.y + shelf.h / 2);
  d = await until(page, (s) => s && s.phase === "shelf", 8000, "shelf");
  const shelfCount = d.buttons.filter((b) => /^game\d+$/.test(b.id)).length;
  const gameBtn = d.buttons.find((b) => b.id === "game0");
  await tap(page, "ssq-ship-leg", gameBtn.x + gameBtn.w / 2, gameBtn.y + gameBtn.h / 2);
  await page.waitForFunction(
    () => {
      try {
        const w = document.getElementById("ssq-ship-game") && document.getElementById("ssq-ship-game").contentWindow;
        const cv = w && w.document.querySelector("canvas");
        return !!(cv && cv.getBoundingClientRect().width > 0);
      } catch (e) {
        return false;
      }
    },
    { timeout: 8000 },
  );
  await sleep(300);
  const look = await gameLook(page, "ssq-ship-game");
  const size = await page.evaluate(() => {
    const r = document.getElementById("ssq-ship-game").contentWindow.document.querySelector("canvas").getBoundingClientRect();
    return { w: r.width, h: r.height };
  });
  await tap(page, "ssq-ship-game", size.w - 24, 28);
  await page.waitForFunction(() => !document.getElementById("ssq-ship-game"), { timeout: 5000 });
  d = await until(page, (s) => s && s.phase === "cabin" && s.buttons.some((b) => b.id === "doneplaying"), 8000, "done playing");
  const done = d.buttons.find((b) => b.id === "doneplaying");
  await tap(page, "ssq-ship-leg", done.x + done.w / 2, done.y + done.h / 2);
  if (leg.n === 1) {
    d = await until(page, (s) => s && s.phase === "cut", 8000, "cutscene");
    d = await until(page, (s) => s && s.buttons.some((b) => b.id === "skip"), 8000, "skip scene");
    const skip = d.buttons.find((b) => b.id === "skip");
    await tap(page, "ssq-ship-leg", skip.x + skip.w / 2, skip.y + skip.h / 2);
  }
  d = await until(page, (s) => s && s.phase === "arrived" && (s.buttons || []).some((b) => b.id === "next"), 12000, "next");
  const next = d.buttons.find((b) => b.id === "next");
  await tap(page, "ssq-ship-leg", next.x + next.w / 2, next.y + next.h / 2);
  await page.waitForFunction((letter) => String(window.__ss.op.scene || "").startsWith(letter), { timeout: 8000 }, leg.scene);
  await page.waitForFunction(() => !document.getElementById("ssq-ship-leg"), { timeout: 4000 });
  return { audio, audioAfter, started, quietAgain, shelfCount, look };
}

try {
  for (const viewport of [PHONE, IPAD]) {
    const name = viewport.width === 390 ? "phone" : "iPad";
    for (const leg of LEGS) {
      logs.length = 0;
      const { page, errors, ctx } = await g.open("?ch=2&debug=1", viewport, watch);
      try {
        const heard = await playLeg(page, leg);
        const scene = await page.evaluate(() => window.__ss.op.scene);
        g.check(`${name} leg ${leg.n} plays from the tally through a shelf game and lands in chapter ${leg.scene === "G" ? 2 : leg.scene === "P" ? 3 : 4}`, scene.startsWith(leg.scene), { scene, heard });
        const lk = heard.look;
        // (Brian 2026-12-11: the rip is in Chapter 1's hold, so Leg 1's games draw him plain too)
        g.check(`${name} leg ${leg.n}'s shelf game draws Squatch plain, never fidget, lap or scratch`, !lk.dressed && lk.jacket === 0 && lk.beard === 0 && lk.fidgetDiff === 0, lk);
        const want = { 1: 5, 2: 9, 3: 13 }[leg.n];
        g.check(`${name} leg ${leg.n} shelf shows ${want} games (backgammon on Leg 3 only, the riddles on Legs 2 and 3)`, heard.shelfCount === want, heard.shelfCount);
        g.check(`${name} leg ${leg.n} stays quiet while the speaker is off`, heard.audio === 0 && heard.audioAfter === 0, heard);
        g.check(`${name} leg ${leg.n} follows the speaker button after the ride has started`, heard.started === true && heard.quietAgain === true, heard);
        const noisy = [...errors, ...logs].filter((t) => !/favicon/i.test(t));
        g.check(`${name} leg ${leg.n} has no console errors`, noisy.length === 0, noisy);
      } catch (e) {
        g.check(`${name} leg ${leg.n} plays through`, false, String(e && e.message ? e.message : e));
      }
      await ctx.close();
    }
  }

  // SKIP on the trip itself: during take-off it ends the ride and the next chapter begins.
  {
    const { page, ctx } = await g.open("?ch=2&debug=1", PHONE, watch);
    try {
      await openFromTally(page, LEGS[1]);
      await legReady(page);
      const d = await until(page, (s) => s && s.phase === "takeoff" && s.buttons.some((b) => b.id === "skip"), 8000, "skip trip");
      const skip = d.buttons.find((b) => b.id === "skip");
      await tap(page, "ssq-ship-leg", skip.x + skip.w / 2, skip.y + skip.h / 2);
      await page.waitForFunction(() => String(window.__ss.op.scene || "").startsWith("P"), { timeout: 8000 });
      g.check("SKIP on the trip ends Leg 2 and Chapter 3 begins", true);
    } catch (e) {
      g.check("SKIP on the trip ends Leg 2 and Chapter 3 begins", false, String(e && e.message ? e.message : e));
    }
    await ctx.close();
  }

  // Leg 1 no longer replays the search (Brian 2026-12-11, "go ahead"): the rip plays once, in Chapter 1's hold. Every line
  // of Leg 1's cutscene, read one by one: none of the hold's lines, and no hold, cockpit or bathroom shot.
  {
    const { page, ctx } = await g.open("?ch=2&debug=1", PHONE, watch);
    try {
      const origin = page.url().split("/").slice(0, 3).join("/");
      await page.goto(origin + "/ship/leg1.html?host=1", { waitUntil: "domcontentloaded" });
      await page.evaluate(() => {
        window.SHIP_DEBUG = true;
        window.__shipLeg = startLeg(document.querySelector("canvas"), { leg: 1, onEnd() {}, onSecret() {} });
      });
      const lines = [];
      for (let i = 0; i < 40; i++) {
        await page.evaluate((i) => window.__shipLeg.jumpCut(i), i);
        await sleep(40);
        const c = await page.evaluate(() => window.__shipLeg.debug().cut);
        if (lines.length && c.i === lines[lines.length - 1].i) break;
        lines.push(c);
      }
      const HOLD = ["Call from Stormtop.", "A Wookiee snuck on board.", "We are stopping to search.", "Out of the way, goat.", "Nice try.", "Hold still, goat.", "My disguise!", "That is no goat. Found him.", "Found him.", "He's with me.", "Then you're both off."];
      const texts = lines.map((c) => c.text), places = [...new Set(lines.map((c) => c.place))];
      g.check(
        "Leg 1 has no hold cutscene: none of the search's lines and no hold, cockpit or bathroom shot",
        lines.length > 0 && !texts.some((t) => HOLD.includes(t)) && !places.some((p) => ["hold", "cockpit", "bath"].includes(p)),
        { texts, places },
      );
    } catch (e) {
      g.check("Leg 1 has no hold cutscene: none of the search's lines and no hold, cockpit or bathroom shot", false, String(e && e.message ? e.message : e));
    }
    await ctx.close();
  }

  // 2026-12-11: Mops is in the bathroom for Isfred's three lines. After the last one he walks back out to his seat beside
  // Squatch, with no words and no tap, and the landing starts when he gets there.
  {
    const name = "Leg 1: when the landing starts, Mops is back at his seat beside Squatch (not in the bathroom)";
    const { page, ctx } = await g.open("?ch=2&debug=1", PHONE, watch);
    try {
      const origin = page.url().split("/").slice(0, 3).join("/");
      await page.goto(origin + "/ship/leg1.html?host=1", { waitUntil: "domcontentloaded" });
      await page.evaluate(() => {
        window.SHIP_DEBUG = true;
        window.__shipLeg = startLeg(document.querySelector("canvas"), { leg: 1, onEnd() {}, onSecret() {} });
      });
      const last = await page.evaluate(() => { let n = 0; for (let i = 0; i < 40; i++) { window.__shipLeg.jumpCut(i); const d = window.__shipLeg.debug(); if (d.cut.i !== i) break; n = i; } return n; });
      await page.evaluate((i) => window.__shipLeg.jumpCut(i), last);
      await sleep(600);
      const W = await page.evaluate(() => window.__shipLeg.debug().W);
      await page.mouse.click(W - 20, 20); // the last line's tap (not the SKIP button)
      let sawBack = false, atLanding = null;
      for (let i = 0; i < 200 && !atLanding; i++) {
        await sleep(50);
        const d = await page.evaluate(() => { const x = window.__shipLeg.debug(); return { phase: x.phase, mo: x.mo, sq: x.sq, returning: x.returning }; });
        if (d.returning && !d.mo.hidden && d.mo.moving) sawBack = true;
        if (d.phase === "landing") atLanding = d;
      }
      const m = atLanding && atLanding.mo, q = atLanding && atLanding.sq;
      g.check(name, !!atLanding && sawBack && !m.hidden && !m.moving && m.ny === 0 && Math.abs(m.nx - q.nx) > 0.04 && Math.abs(m.nx - q.nx) < 0.5, { sawBack, mo: m, sq: q && { nx: q.nx, ny: q.ny } });
    } catch (e) {
      g.check(name, false, String(e && e.message ? e.message : e));
    }
    await ctx.close();
  }

  // Chapter 2 draws him plain: the rip in Chapter 1's hold turns the disguise off, and so does arriving in Chapter 2 (an old save
  // that reaches the ride still dressed, or a skipped ride).
  async function dressedDraw(page) {
    return page.evaluate(() => {
      const n = window.__ss.op;
      const c = document.createElement("canvas");
      c.width = 400;
      c.height = 480;
      const ctx = c.getContext("2d", { willReadFrequently: true });
      const draw = (on) => {
        ctx.clearRect(0, 0, 400, 480);
        window.SSQ.engine().drawSquatch(ctx, 200, 440, 7, { f: 1, jacket: on, goatBeard: on, horns: on });
        const d = ctx.getImageData(0, 0, 400, 480).data;
        let jacket = 0;
        for (let i = 0; i < d.length; i += 4) {
          if (Math.abs(d[i] - 52) <= 5 && Math.abs(d[i + 1] - 120) <= 5 && Math.abs(d[i + 2] - 246) <= 5) jacket++;
        }
        return jacket;
      };
      // The same three switches Chapter 2 uses: jacket, horns and beard, on only while costumeOn is set.
      const asChapter = draw(!!n.costumeOn);
      return { scene: n.scene, costume: !!n.costumeOn, asChapter, dressed: draw(true) };
    });
  }
  {
    const { page, ctx } = await g.open("?ch=2&debug=1", PHONE, watch);
    try {
      await page.evaluate(() => {
        const n = window.__ss.op;
        n.scene = "Q9";
        n.costumeOn = true;
        window.__ss.tick(0.05);
      });
      const stillDressed = await page.evaluate(() => ({ scene: window.__ss.op.scene, costume: !!window.__ss.op.costumeOn }));
      g.check("Chapter 1 keeps the costume on", stillDressed.scene === "Q9" && stillDressed.costume === true, stillDressed);
      await openFromTally(page, LEGS[0]);
      await legReady(page);
      await page.evaluate(() => { window.__ss.op.costumeOn = true; });
      await page.evaluate(() => document.getElementById("ssq-ship-leg").contentWindow.__shipLeg.jumpCut(0));
      const readySkip = await until(page, (s) => s && s.phase === "cut" && (s.buttons || []).some((b) => b.id === "skip"), 8000, "skip the cutscene");
      const skip = readySkip.buttons.find((b) => b.id === "skip");
      await tap(page, "ssq-ship-leg", skip.x + skip.w / 2, skip.y + skip.h / 2);
      const landed = await until(page, (s) => s && s.phase === "arrived" && (s.buttons || []).some((b) => b.id === "next"), 12000, "next after the cutscene");
      const next = landed.buttons.find((b) => b.id === "next");
      await tap(page, "ssq-ship-leg", next.x + next.w / 2, next.y + next.h / 2);
      await page.waitForFunction(() => String(window.__ss.op.scene || "").startsWith("G"), { timeout: 8000 });
      await page.evaluate(() => window.__ss.tick(0.05));
      const drawn = await dressedDraw(page);
      g.check("Chapter 2 draws him plain after the ride", drawn.scene.startsWith("G") && drawn.costume === false && drawn.asChapter === 0 && drawn.dressed > 40, drawn);
    } catch (e) {
      g.check("Chapter 2 draws him plain after the ride", false, String(e && e.message ? e.message : e));
    }
    await ctx.close();
  }
  {
    const { page, ctx } = await g.open("?ch=2&debug=1", PHONE, watch);
    try {
      await page.evaluate(() => {
        window.__ss.op.scene = "Q9";
        window.__ss.op.costumeOn = true;
        window.__ss.tick(0.05);
      });
      await openFromTally(page, LEGS[0]);
      const frameReady = await legReady(page);
      void frameReady;
      const d = await until(page, (s) => s && s.buttons && s.buttons.some((b) => b.id === "skip") && s.phase !== "cut", 8000, "skip the ride");
      const skip = d.buttons.find((b) => b.id === "skip");
      await tap(page, "ssq-ship-leg", skip.x + skip.w / 2, skip.y + skip.h / 2);
      await page.waitForFunction(() => String(window.__ss.op.scene || "").startsWith("G"), { timeout: 8000 });
      await page.evaluate(() => window.__ss.tick(0.05));
      const drawn = await dressedDraw(page);
      g.check("Chapter 2 draws him plain after SKIP", drawn.scene.startsWith("G") && drawn.costume === false && drawn.asChapter === 0 && drawn.dressed > 40, drawn);
    } catch (e) {
      g.check("Chapter 2 draws him plain after SKIP", false, String(e && e.message ? e.message : e));
    }
    await ctx.close();
  }
  {
    const { page, ctx } = await g.open("?ch=2&debug=1", PHONE, watch);
    try {
      await page.evaluate(() => {
        window.__ss.op.costumeOn = true;
        window.__ss.tick(0.05);
      });
      const drawn = await dressedDraw(page);
      g.check("Chapter 2 draws him plain when the ride is not opened (?ship off)", drawn.scene.startsWith("G") && drawn.costume === false && drawn.asChapter === 0 && drawn.dressed > 40, drawn);
    } catch (e) {
      g.check("Chapter 2 draws him plain when the ride is not opened (?ship off)", false, String(e && e.message ? e.message : e));
    }
    await ctx.close();
  }

  // Every shelf game, phone and iPad: it starts, SKIP brings back { passed, not won, no points }.
  {
    const { page, ctx } = await g.open("?ch=2&debug=1", PHONE, watch);
    const origin = page.url().split("/").slice(0, 3).join("/");
    const plainBad = [];
    for (const viewport of [PHONE, IPAD]) {
      const name = viewport.width === 390 ? "phone" : "iPad";
      await page.setViewport(viewport);
      const bad = [];
      for (const id of GAMES) {
        const errs = [];
        const onErr = (e) => errs.push(String(e && e.message ? e.message : e));
        page.on("pageerror", onErr);
        await page.goto(origin + "/ship/" + id + ".html?host=1", { waitUntil: "domcontentloaded" });
        await page.evaluate(() => {
          window.__shipTestEnd = null;
          window.startShipGame(document.querySelector("canvas"), { onEnd: (r) => (window.__shipTestEnd = r) });
        });
        await sleep(400);
        if (viewport === PHONE) {
          const lk = await gameLook(page, null);
          if (lk.dressed || lk.jacket !== 0 || lk.beard !== 0 || lk.fidgetDiff !== 0) plainBad.push({ id, lk });
        }
        const size = await page.evaluate(() => {
          const r = document.querySelector("canvas").getBoundingClientRect();
          return { w: r.width, h: r.height };
        });
        await page.mouse.click(size.w - 24, 28);
        const end = await page
          .waitForFunction(() => window.__shipTestEnd, { timeout: 4000 })
          .then(() => page.evaluate(() => window.__shipTestEnd))
          .catch(() => null);
        page.off("pageerror", onErr);
        if (!end || end.passed !== true || end.points !== 0) bad.push({ id, end, errs });
        else if (errs.length) bad.push({ id, end, errs });
      }
      g.check(`${name}: all 13 shelf games start and SKIP returns to the ship`, bad.length === 0, bad);
    }
    g.check("every shelf game opened with no leg draws Squatch plain, never fidget, lap or scratch", plainBad.length === 0, plainBad);
    await ctx.close();
  }

  // Every leg: Squatch is plain (his goat disguise came off in Chapter 1's hold, Brian 2026-12-11; Legs 2 and 3 since the
  // same day, Leg 1 now too). No lap-beard: drawSquatch's "plain" stops it, the talk never puts him in his lap, and a tap on
  // him does nothing.
  for (const n of [1, 2, 3]) {
    const { page, ctx } = await g.open("?ch=2&debug=1", PHONE, watch);
    try {
      const origin = page.url().split("/").slice(0, 3).join("/");
      await page.goto(origin + "/ship/leg" + n + ".html?host=1", { waitUntil: "domcontentloaded" });
      // The same drawing, off screen: the beard's white (#f4f5f8) shows in "lap", never in "lap plain".
      const drawn = await page.evaluate(() => {
        const c = document.createElement("canvas");
        c.width = 300;
        c.height = 300;
        const x = c.getContext("2d", { willReadFrequently: true });
        const count = (mood) => {
          x.clearRect(0, 0, 300, 300);
          drawSquatch(x, 150, 260, 200, mood);
          const d = x.getImageData(0, 0, 300, 300).data;
          let k = 0;
          for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200 && d[i] === 244 && d[i + 1] === 245 && d[i + 2] === 248) k++;
          return k;
        };
        return { lap: count("lap"), lapPlain: count("lap plain"), fidgetPlain: count("fidget plain"), plain: count("stand plain") };
      });
      g.check(`leg ${n}: drawSquatch with "plain" draws no lap-beard`, drawn.lap > 20 && drawn.lapPlain === 0 && drawn.fidgetPlain === 0 && drawn.plain === 0, drawn);
      await page.evaluate((n) => {
        window.SHIP_DEBUG = true;
        window.__shipLeg = startLeg(document.querySelector("canvas"), { leg: n, onEnd() {}, onSecret() {} });
        window.__tapLeg = (px, py) => {
          const cv = document.querySelector("canvas");
          const r = cv.getBoundingClientRect();
          const base = { bubbles: true, cancelable: true, clientX: r.left + px, clientY: r.top + py, pointerId: 1, pointerType: "touch", isPrimary: true };
          cv.dispatchEvent(new PointerEvent("pointerdown", { ...base, button: 0, buttons: 1 }));
          cv.dispatchEvent(new PointerEvent("pointerup", { ...base, button: 0, buttons: 0 }));
        };
      }, n);
      const dbg = () => page.evaluate(() => window.__shipLeg.debug());
      const wait = async (ok, ms, why) => {
        const t0 = Date.now();
        while (Date.now() - t0 < ms) {
          const d = await dbg();
          if (ok(d)) return d;
          await sleep(80);
        }
        throw new Error(why);
      };
      // The ride's own canvas: no beard white round his paws (Mops's beard, the same white, is left out).
      const pawWhite = (sq0, mo0) => page.evaluate((sq, mo) => {
        const cv = document.querySelector("canvas");
        const k = cv.width / cv.getBoundingClientRect().width;
        const x0 = Math.round(sq.x * k), y0 = Math.round((sq.y + sq.h * 0.35) * k), w = Math.round(sq.w * k), h = Math.round(sq.h * 0.65 * k);
        const data = cv.getContext("2d").getImageData(x0, y0, w, h).data;
        let hits = 0;
        for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) {
          const cx = (x0 + xx) / k, cy = (y0 + yy) / k;
          if (mo && cx >= mo.x && cx <= mo.x + mo.w && cy >= mo.y && cy <= mo.y + mo.h) continue;
          const i = (yy * w + xx) * 4;
          if (data[i] === 244 && data[i + 1] === 245 && data[i + 2] === 248) hits++;
        }
        return hits;
      }, sq0, mo0);
      const moods = new Set();
      let d = await wait((s) => s.phase === "card", 8000, "card");
      const ok = d.buttons.find((b) => b.id === "ok");
      await page.evaluate((x, y) => window.__tapLeg(x, y), ok.x + ok.w / 2, ok.y + ok.h / 2);
      await wait((s) => s.phase === "cabin", 4000, "cabin");
      const t0 = Date.now();
      while (Date.now() - t0 < 15000) {
        d = await dbg();
        moods.add(d.sq.mood);
        if (d.talked) break;
        const m = d.rects && d.rects.mops;
        if (d.talkI < 0 && m) await page.evaluate((x, y) => window.__tapLeg(x, y), m.x + m.w / 2, m.y + Math.min(m.h / 2, 40));
        else await page.evaluate((x, y) => window.__tapLeg(x, y), d.W / 2, Math.min(d.H * 0.4, 280));
        await sleep(300);
      }
      if (!d.talked) throw new Error("talk never finished");
      await sleep(1500);
      d = await dbg();
      moods.add(d.sq.mood);
      const pawsAfterTalk = await pawWhite(d.rects.squatch, d.rects.mops);
      const sq = d.rects.squatch;
      await page.evaluate((x, y) => window.__tapLeg(x, y), sq.x + sq.w / 2, sq.y + sq.h * 0.6);
      for (let i = 0; i < 20; i++) {
        await sleep(100);
        d = await dbg();
        moods.add(d.sq.mood);
      }
      const paws = await pawWhite(d.rects.squatch, d.rects.mops);
      // In the cabin, on the ride's own canvas: none of the disguise's colours over his whole drawing (the jacket's blue, the
      // two boomerangs' red and blue), Mops (whose shirt is the same blue) left out.
      const worn = await page.evaluate((sq, mo) => {
        const cv = document.querySelector("canvas");
        const k = cv.width / cv.getBoundingClientRect().width;
        const x0 = Math.round(sq.x * k), y0 = Math.round(sq.y * k), w = Math.round(sq.w * k), h = Math.round(sq.h * k);
        const data = cv.getContext("2d").getImageData(x0, y0, w, h).data;
        const want = [[52, 120, 246], [226, 59, 59], [61, 140, 240]];
        let hits = 0;
        for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) {
          const cx = (x0 + xx) / k, cy = (y0 + yy) / k;
          if (mo && cx >= mo.x && cx <= mo.x + mo.w && cy >= mo.y && cy <= mo.y + mo.h) continue;
          const i = (yy * w + xx) * 4;
          if (want.some(([r, g2, b]) => Math.abs(data[i] - r) <= 3 && Math.abs(data[i + 1] - g2) <= 3 && Math.abs(data[i + 2] - b) <= 3)) hits++;
        }
        return hits;
      }, d.rects.squatch, d.rects.mops);
      g.check(`leg ${n}: in the cabin, Squatch wears no jacket and no boomerangs`, worn === 0, { worn, sq: d.rects.squatch });
      const list = [...moods];
      g.check(`leg ${n}: Squatch never reaches the lap or scratch pose (talk and a tap on him)`, !list.some((m) => /lap|scratch|fidget/.test(m)) && !("beard" in d.sq), { list, sq: d.sq });
      g.check(`leg ${n}: no beard white round Squatch's paws after the talk and after a tap`, pawsAfterTalk === 0 && paws === 0, { pawsAfterTalk, paws });
    } catch (e) {
      g.check(`leg ${n}: Squatch is drawn plain`, false, String(e && e.message ? e.message : e));
    }
    await ctx.close();
  }

  // Nothing moves on by itself, and yellow means only "go here and act" (Brian, 2026-12-11).
  // Dots & Boxes: no yellow hint line shows after the player waits.
  {
    const { page, ctx } = await g.open("?ch=2&debug=1", PHONE, watch);
    try {
      const origin = page.url().split("/").slice(0, 3).join("/");
      await page.goto(origin + "/ship/dots.html?host=1", { waitUntil: "domcontentloaded" });
      await page.evaluate(() => window.startShipGame(document.querySelector("canvas"), { onEnd() {} }));
      await sleep(400);
      // VS MOPS, the top mode card on a phone held upright
      await page.mouse.click(PHONE.width / 2, Math.round(PHONE.height * 0.135 + Math.min(150, PHONE.height * 0.17) + 76 + 40));
      await sleep(300);
      await page.mouse.move(2, PHONE.height - 2);
      await sleep(11000); // the old hint showed 7 s after the last line drawn, Mops's included
      // The gold band pulses and blends with the board, so look at several frames and count any yellowish pixel.
      let gold = 0;
      for (let f = 0; f < 10; f++) {
        gold = Math.max(gold, await page.evaluate(() => {
          const cv = document.querySelector("canvas");
          const d = cv.getContext("2d").getImageData(0, 0, cv.width, cv.height).data;
          let k = 0;
          for (let i = 0; i < d.length; i += 4) if (d[i] > 220 && d[i + 1] > 170 && d[i + 2] < 150 && d[i] - d[i + 2] > 110) k++;
          return k;
        }));
        await sleep(150);
      }
      g.check("Dots & Boxes shows no yellow hint line after 11 s of waiting", gold < 20, { gold });
    } catch (e) {
      g.check("Dots & Boxes shows no yellow hint line after 11 s of waiting", false, String(e && e.message ? e.message : e));
    }
    await ctx.close();
  }
  // Reversi: when Mops has no move, NO MOVES! and PASS wait for a tap; it is not Squatch's turn again until then.
  {
    const { page, ctx } = await g.open("?ch=2&debug=1", PHONE, watch);
    try {
      const origin = page.url().split("/").slice(0, 3).join("/");
      await page.goto(origin + "/ship/reversi.html?host=1", { waitUntil: "domcontentloaded" });
      await page.evaluate(() => window.startShipGame(document.querySelector("canvas"), { onEnd() {} }));
      await sleep(300);
      const set = await page.evaluate(() => {
        const api = document.querySelector("canvas").__rv, RV = api._RV, N = 8;
        let seed = 7;
        const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
        for (let tries = 0; tries < 200000; tries++) {
          const b = new Int8Array(N * N);
          for (let i = 0; i < N * N; i++) { const r = rnd(); b[i] = r < 0.3 ? 1 : r < 0.42 ? -1 : 0; }
          for (const m of RV.legalMoves(b, N, 1)) {
            const a = Int8Array.from(b);
            RV.apply(a, N, m.k, 1);
            if (!RV.hasMove(a, N, -1) && RV.hasMove(a, N, 1)) {
              api._S.screen = "play";
              api._S.mode = "mops";
              api._setBoard(Array.from(b), 1);
              return { k: m.k, at: api._cell(m.k) };
            }
          }
        }
        return null;
      });
      if (!set) throw new Error("no test position found");
      await sleep(600); // let a frame redraw the buttons for the play screen before tapping
      const r = await page.evaluate(() => { const b = document.querySelector("canvas").getBoundingClientRect(); return { x: b.left, y: b.top }; });
      await page.mouse.click(r.x + set.at.x, r.y + set.at.y);
      await sleep(3500);
      const waiting = await page.evaluate(() => {
        const S = document.querySelector("canvas").__rv._S;
        return { passFor: S.passFor, turn: S.turn, screen: S.screen, pass: (S.buttons || []).find((b) => b.id === "pass") || null };
      });
      g.check("Reversi: when Mops has no move, PASS waits for a tap (no turn change after 3.5 s)", waiting.passFor === -1 && waiting.screen === "play" && !!waiting.pass, waiting);
      if (waiting.pass) {
        const p = waiting.pass;
        await page.mouse.click(r.x + p.x + p.w / 2, r.y + p.y + p.h / 2);
        await sleep(300);
        const after = await page.evaluate(() => { const S = document.querySelector("canvas").__rv._S; return { passFor: S.passFor, turn: S.turn }; });
        g.check("Reversi: tapping PASS gives Squatch his turn", after.passFor === 0 && after.turn === 1, after);
      }
    } catch (e) {
      g.check("Reversi: when Mops has no move, PASS waits for a tap", false, String(e && e.message ? e.message : e));
    }
    await ctx.close();
  }

  // The ostrich hook (Brian, 2026-12-11: card off until he decides). With OSTRICH_CARD_ON false,
  // finding the ostrich records the find once, shows no card, and opens no window.
  {
    const { page, ctx } = await g.open("?ch=2&debug=1", PHONE, watch);
    const src = readFileSync(new URL("../src/modules/ship-trip.js", import.meta.url), "utf8");
    g.check("OSTRICH_CARD_ON is false in ship-trip.js", /export const OSTRICH_CARD_ON = false;/.test(src));
    let newTargets = 0;
    const onTarget = () => newTargets++;
    ctx.on("targetcreated", onTarget);
    await page.evaluate(() => {
      window.__opens = 0;
      window.open = () => { window.__opens++; return null; };
      window.SSQ.onShipOstrichSecret(1);
      window.SSQ.onShipOstrichSecret(1);
    });
    await sleep(600);
    g.check("with the card off, finding the ostrich shows no card", (await page.$("#ssq-ship-secret")) === null);
    const opens = await page.evaluate(() => window.__opens);
    ctx.off("targetcreated", onTarget);
    g.check("with the card off, no window or tab is opened", opens === 0 && newTargets === 0, { opens, newTargets });
    const found = await page.evaluate(() => window.SSQ.shipOstrichesFound());
    g.check("the ostrich find is recorded once on this device", found.length === 1 && found[0] === "1", found);
    await ctx.close();
  }
} catch (e) {
  g.check("ship trip suite ran", false, String(e && e.stack ? e.stack : e));
}

await g.finish("ship-trip");
