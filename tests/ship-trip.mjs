/**
 * The ship between chapters: each leg opens from that chapter's tally and lands in the next chapter,
 * on a phone (390x844) and an iPad (1024x768). Every shelf game starts and comes back. SKIP works.
 *   node tests/ship-trip.mjs
 */
import { startGame, sleep } from "./game-page.mjs";

const GAMES = ["tictactoe", "connect4", "mancala", "checkers", "dots", "backgammon", "hidesnacks", "codebreaker", "crazyeights", "reversi", "morris", "yacht"];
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
  return { audio, audioAfter, started, quietAgain };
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

  // The hold cutscene: the rip sits between "Nice try." and the new "Found him." line.
  {
    const { page, ctx } = await g.open("?ch=2&debug=1", PHONE, watch);
    try {
      const origin = page.url().split("/").slice(0, 3).join("/");
      await page.goto(origin + "/ship/leg1.html?host=1", { waitUntil: "domcontentloaded" });
      await page.evaluate(() => {
        window.SHIP_DEBUG = true;
        window.__shipLeg = startLeg(document.querySelector("canvas"), { leg: 1, onEnd() {}, onSecret() {} });
      });
      const line = async (i) => {
        await page.evaluate((i) => window.__shipLeg.jumpCut(i), i);
        await sleep(250);
        return page.evaluate(() => window.__shipLeg.debug().cut);
      };
      const before = await line(21);
      const rip = await line(22);
      await sleep(500);
      const mine = await line(23);
      const found = await line(24);
      g.check(
        "the hold cutscene rips the disguise off between Nice try and Found him",
        before.text === "Nice try." && rip.text === "Hold still, goat." && rip.who === "crew" && mine.text === "My disguise!" && mine.who === "sq" && found.text === "That is no goat. Found him.",
        { before, rip, mine, found },
      );
    } catch (e) {
      g.check("the hold cutscene rips the disguise off between Nice try and Found him", false, String(e && e.message ? e.message : e));
    }
    await ctx.close();
  }

  // Chapter 2 draws him plain: the rip turns the disguise off, and so does skipping the ride.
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
      await page.evaluate(() => document.getElementById("ssq-ship-leg").contentWindow.__shipLeg.jumpCut(21));
      await sleep(80);
      const nice = await page.evaluate(() => !!window.__ss.op.costumeOn);
      await page.evaluate(() => document.getElementById("ssq-ship-leg").contentWindow.__shipLeg.jumpCut(22));
      await sleep(80);
      const ripped = await page.evaluate(() => !!window.__ss.op.costumeOn);
      g.check("the rip turns the costume off, and Nice try has not", nice === true && ripped === false, { nice, ripped });
      const readySkip = await until(page, (s) => s && s.phase === "cut" && (s.buttons || []).some((b) => b.id === "skip"), 8000, "skip the cutscene");
      const skip = readySkip.buttons.find((b) => b.id === "skip");
      await tap(page, "ssq-ship-leg", skip.x + skip.w / 2, skip.y + skip.h / 2);
      const landed = await until(page, (s) => s && s.phase === "arrived" && (s.buttons || []).some((b) => b.id === "next"), 12000, "next after rip");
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
      g.check(`${name}: all 12 shelf games start and SKIP returns to the ship`, bad.length === 0, bad);
    }
    await ctx.close();
  }

  // The ostrich hook: one card, it waits, and the find is remembered. PROPOSED words.
  {
    const { page, ctx } = await g.open("?ch=2&debug=1", PHONE, watch);
    await page.evaluate(() => window.SSQ.onShipOstrichSecret(1));
    const text = await page.$eval("#ssq-ship-secret", (el) => el.innerText);
    g.check("the ostrich secret shows a card that names Battle Ostriches", /ostrich/i.test(text) && /BATTLE OSTRICHES/.test(text) && /STAY ON THE SHIP/.test(text), text);
    await sleep(600);
    const still = await page.$("#ssq-ship-secret");
    g.check("the ostrich card waits (it does not move on by itself)", !!still);
    await page.click("#ssq-ship-secret button");
    g.check("STAY ON THE SHIP closes the card", (await page.$("#ssq-ship-secret")) === null);
    const found = await page.evaluate(() => window.SSQ.shipOstrichesFound());
    g.check("the ostrich find is remembered on this device", found.includes("1"), found);
    await ctx.close();
  }
} catch (e) {
  g.check("ship trip suite ran", false, String(e && e.stack ? e.stack : e));
}

await g.finish("ship-trip");
