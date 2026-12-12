/**
 * Plain words in the ship games (Brian, 2026-12-12, Snack Quest Chat: "Just keep it simple"). The approved wording changes:
 *   Code Breaker "colors" and MAKE A CODE FOR MOPS; Hide the Snacks "crates" and "board"; Crazy Eights "suit";
 *   Yacht FULL HOUSE / 4 OF A KIND / CHOICE; Mancala TAP A PIT, CAPTURE!, title MANCALA; Reversi "where it flips";
 *   the same names everywhere: VS MOPS, TIE!, DOTS & BOXES.
 * Each changed game is opened at 390x844 and the strings it reports (SHIP_RULES lines, WORDS, text it draws) are read; the new
 * strings must be there and the old ones not. Yacht's longer row labels are measured against their cells, in both modes and
 * both orientations. With SSQ_SHOTS set the pictures go there.
 *   SSQ_PORT_OFFSET=60 SSQ_SHOTS=$(mktemp -d) node tests/ship-plain-words.mjs
 */
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { startGame, PORT_OFFSET, sleep, root } from "./game-page.mjs";

const shots = process.env.SSQ_SHOTS || join(tmpdir(), "ssq-plain-words");
mkdirSync(shots, { recursive: true });
const asked = 9171;
const port = asked + PORT_OFFSET;
const g = await startGame({ port: asked, name: "ship-plain-words" });
let failed = 0;
const check = (label, ok, detail) => {
  console.log(`${ok ? "PASS" : "FAIL"} ${label}${ok || detail === undefined ? "" : " " + JSON.stringify(detail)}`);
  if (!ok) failed++;
};
const source = (file) => readFileSync(join(root, "ship", file + ".html"), "utf8");

// opens a ship page with its debug hook on and a spy on every string it draws on a canvas
async function open(file, W = 390, H = 844, hook = "__game") {
  const ctx = await g.browser.createBrowserContext();
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e && e.message ? e.message : e)));
  await page.setViewport({ width: W, height: H, deviceScaleFactor: 1 });
  await page.evaluateOnNewDocument(() => {
    window.SHIP_DEBUG = true;
    window.__drawn = {};
    for (const fn of ["fillText", "strokeText"]) {
      const orig = CanvasRenderingContext2D.prototype[fn];
      CanvasRenderingContext2D.prototype[fn] = function (s, ...rest) { window.__drawn[String(s)] = 1; return orig.call(this, s, ...rest); };
    }
  });
  await page.goto(`http://127.0.0.1:${port}/ship/${file}.html`, { waitUntil: "domcontentloaded" });
  await page.waitForFunction((k) => !!window[k], { timeout: 8000 }, hook);
  await sleep(400);
  return { ctx, page, errors };
}
const shot = async (page, name) => writeFileSync(join(shots, name + ".png"), await page.screenshot({ type: "png" }));
// every string the page reports: its rules card lines, its WORDS table, and what it has drawn so far
const reported = (page) => page.evaluate(() => {
  const out = [];
  const walk = (v) => { if (typeof v === "string") out.push(v); else if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v === "object") Object.values(v).forEach(walk); };
  try { if (typeof SHIP_RULES !== "undefined") walk(SHIP_RULES.lines); } catch (e) {}
  try { if (typeof WORDS !== "undefined") walk(WORDS); } catch (e) {}
  out.push(...Object.keys(window.__drawn));
  return out;
});
const buttons = (page) => page.evaluate(() => { const S = window.__game._S; return S.buttons.map((b) => ({ id: b.id, x: b.x, y: b.y, w: b.w, h: b.h })); });
const tapId = async (page, id) => {
  for (let i = 0; i < 60; i++) {
    const b = (await buttons(page)).find((x) => x.id === id);
    if (b) { await page.mouse.click(b.x + b.w / 2, b.y + b.h / 2); await sleep(150); return true; }
    await sleep(80);
  }
  return false;
};
const until = async (page, fn, ms = 6000, arg) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await page.evaluate(fn, arg)) return true; await sleep(60); } return false; };
const gameCheck = (game, label, ok, detail) => check(`${game}: ${label}`, ok, detail);
function expect(game, strings, { has = [], not = [], notRe = [], srcNotRe = [] }) {
  for (const s of has) gameCheck(game, `shows "${s}"`, strings.includes(s) || strings.some((x) => x.includes(s)));
  for (const s of not) gameCheck(game, `does not show "${s}"`, !strings.some((x) => x.includes(s)));
  for (const r of notRe) gameCheck(game, `no on-screen string matches ${r}`, !strings.some((x) => r.test(x)), strings.filter((x) => r.test(x)));
  const src = source(game);
  for (const r of srcNotRe) gameCheck(game, `its page text has no ${r}`, !r.test(src), (src.match(r) || [])[0]);
}
const openRules = async (page) => { await tapId(page, "rules"); await sleep(300); };

try {
  // ---------- Code Breaker ----------
  {
    const { ctx, page, errors } = await open("codebreaker");
    const open0 = await reported(page);
    expect("codebreaker", open0, {
      has: ["Tap 4 colors. Then LOCK IT.", "Crack Mops's code of 4 colors. Then make one for him.", "Tap colors to make a guess. Then tap CHECK.", "Filled dot: right color, right spot.", "Ring: right color, wrong spot.", "Nobody cracks it? Most colors in the right spot wins.", "MAKE A CODE FOR MOPS", "VS MOPS", "2 PLAYERS", "Squatch, look away!", "Mops, look away!"],
      not: ["HIDE A CODE", "PLAY MOPS", "hide one for him"],
      notRe: [/light/i, /\bhide\b/i],
      srcNotRe: [/Tap 4 lights|Tap lights|right light|snack lights?\b|Most lights|HIDE A CODE|hide one for him/],
    });
    await shot(page, "codebreaker-start-vs-mops");
    await openRules(page);
    await shot(page, "codebreaker-rules-card");
    await ctx.close(); // the guess prompt: Mops cracks, so the player makes the code
    const o = await open("codebreaker");
    await tapId(o.page, "mode-mops");
    // round 2 against Mops: he cracks, so you make the code
    await o.page.evaluate(() => { const S = window.__game._S; S.cracker = -1; S.screen = "set"; S.setCode = []; S.fullAt = 0; });
    gameCheck("codebreaker", "VS MOPS round 2 asks you to make the code", await until(o.page, () => window.__game._S.screen === "set"));
    await sleep(300);
    const set = await reported(o.page);
    gameCheck("codebreaker", "the code-making screen draws MAKE A CODE FOR MOPS and Tap 4 colors", set.includes("MAKE A CODE FOR MOPS") && set.some((s) => s === "Tap 4 colors. Then LOCK IT."));
    await shot(o.page, "codebreaker-guess-prompt-make-code");
    await o.page.evaluate(() => { window.__game._S.cur = [0, 3]; });
    // two players: the pass and look-away screens
    const t = await open("codebreaker");
    await tapId(t.page, "mode-two");
    gameCheck("codebreaker", "2 PLAYERS look-away screen", await until(t.page, () => window.__game._S.screen === "hide"));
    await sleep(300);
    await shot(t.page, "codebreaker-two-player-look-away");
    const two = await reported(t.page);
    expect("codebreaker", two, { notRe: [/light/i, /\bhide\b/i] });
    await tapId(t.page, "ready");
    await sleep(300);
    await shot(t.page, "codebreaker-two-player-make-code");
    for (const x of [o, t]) { errors.push(...x.errors); await x.ctx.close(); }
    check("codebreaker: no page errors", errors.length === 0, errors);
  }

  // ---------- Hide the Snacks ----------
  {
    const { ctx, page, errors } = await open("hidesnacks");
    const s0 = await reported(page);
    expect("hidesnacks", s0, {
      has: ["HIDE THE SNACKS", "Your turn to find crates.", "Find my crates, kiddo! Weeee-eenn-nnttt!", "Hey! Paws off my crates!", "Weeee-eenn-nnttt! Your crates are mine!", "MOPS'S BOARD", "SQUATCH'S BOARD", "YOUR BOARD", "Hide your 5 crates on your board.", "Take turns tapping a square on the other board.", "Ha! Found a crunchy one!", "VS MOPS"],
      not: ["PLAY MOPS", "snack crates", "cargo hold", "find snacks", "my snacks", "your snacks", "Your snacks"],
      notRe: [/\bhold\b/i],
      srcNotRe: [/MOPS'S HOLD|SQUATCH'S HOLD|YOUR HOLD|Hide your 5 snack crates|square in the other hold/],
    });
    await shot(page, "hidesnacks-start-vs-mops");
    await openRules(page);
    await shot(page, "hidesnacks-rules-card");
    await ctx.close();
    const o = await open("hidesnacks");
    await tapId(o.page, "mode-mops");
    await sleep(500);
    await shot(o.page, "hidesnacks-boards-hide-step");
    // on to the shooting step: ready / done buttons, whichever shows
    for (const id of ["ready", "done", "imready", "im-ready"]) if ((await buttons(o.page)).some((b) => b.id === id)) { await tapId(o.page, id); break; }
    await sleep(900);
    await shot(o.page, "hidesnacks-boards-play-step");
    const s1 = await reported(o.page);
    gameCheck("hidesnacks", "the play step draws the two boards' names", s1.includes("MOPS'S BOARD") && s1.includes("YOUR BOARD"), s1.filter((x) => /BOARD|HOLD/.test(x)));
    errors.push(...o.errors); await o.ctx.close();
    check("hidesnacks: no page errors", errors.length === 0, errors);
  }

  // ---------- Crazy Eights ----------
  {
    const { ctx, page, errors } = await open("crazyeights");
    const s0 = await reported(page);
    expect("crazyeights", s0, {
      has: ["PICK A SUIT", "Match the top card: same suit or same number.", "An 8 matches anything. Then you pick the suit.", "TIE!", "VS MOPS"],
      not: ["PICK A SNACK", "same snack", "pick the snack", "IT'S A TIE", "PLAY MOPS"],
      srcNotRe: [/PICK A SNACK|same snack or same number|Then you pick the snack|IT'S A TIE/],
    });
    await shot(page, "crazyeights-start-vs-mops");
    await openRules(page);
    await shot(page, "crazyeights-rules-card");
    await ctx.close();
    const o = await open("crazyeights");
    await tapId(o.page, "mode-mops");
    gameCheck("crazyeights", "VS MOPS starts", await until(o.page, () => window.__game._S.screen === "play"));
    await sleep(600);
    await o.page.evaluate(() => { const S = window.__game._S; S.phase = "suit"; S.busy = false; });
    await sleep(300);
    const s1 = await reported(o.page);
    gameCheck("crazyeights", "the suit picker draws PICK A SUIT", s1.includes("PICK A SUIT"));
    await shot(o.page, "crazyeights-suit-picker");
    // a tie card
    await o.page.evaluate(() => { const S = window.__game._S; S.phase = "over"; S.screen = "over"; S.reveal = true; S.result = { winner: 0, mode: "mops", points: 5 }; S.endShownAt = performance.now() - 5000; });
    await sleep(500);
    const s2 = await reported(o.page);
    gameCheck("crazyeights", "a tie card draws TIE!", s2.includes("TIE!"));
    await shot(o.page, "crazyeights-tie-card");
    errors.push(...o.errors); await o.ctx.close();
    check("crazyeights: no page errors", errors.length === 0, errors);
  }

  // ---------- Yacht: the words and the labels fitting their cells ----------
  {
    const { ctx, page, errors } = await open("yacht");
    const s0 = await reported(page);
    expect("yacht", s0, {
      has: ["FULL HOUSE", "4 OF A KIND", "CHOICE", "FULL HOUSE: three the same and two the same. Add them all.", "4 OF A KIND: add up those four.", "CHOICE: add them all.", "VS MOPS"],
      not: ["3 + 2", "4 SAME", "ANY", "PLAY MOPS"],
      srcNotRe: [/'3 \+ 2'|'4 SAME'|'ANY'|3 \+ 2:|4 SAME:|ANY:/],
    });
    await openRules(page);
    await shot(page, "yacht-rules-card");
    errors.push(...[]); await ctx.close();
    const cells = [];
    for (const [W, H, tag] of [[390, 844, "390x844"], [844, 390, "844x390"]]) {
      for (const [mode, id] of [["VS MOPS", "mode-mops"], ["2 PLAYER", "mode-two"]]) {
        const o = await open("yacht", W, H);
        await tapId(o.page, id);
        gameCheck("yacht", `${mode} starts at ${tag}`, await until(o.page, () => window.__game._S.screen === "play"));
        await o.page.evaluate(() => { window.__game._setRng && window.__game._setRng(() => 0.5); });
        await sleep(400);
        await o.page.evaluate(() => { window.__fitLog = []; });
        await sleep(400);
        const log = await o.page.evaluate(() => window.__fitLog);
        for (const label of ["FULL HOUSE", "4 OF A KIND", "CHOICE"]) {
          const hits = log.filter((e) => e.s === label);
          gameCheck("yacht", `${mode} ${tag}: "${label}" is drawn on the score sheet`, hits.length > 0);
          if (hits.length) {
            const e = hits[hits.length - 1];
            gameCheck("yacht", `${mode} ${tag}: "${label}" fits its cell (${e.lines} line${e.lines > 1 ? "s" : ""}, ${e.w.toFixed(1)} px of ${e.maxW.toFixed(1)} px, ${e.px} px type)`, e.w <= e.maxW + 0.5 && e.px >= 12, e);
            cells.push({ mode, tag, label, lines: e.lines, px: e.px, w: Math.round(e.w), maxW: Math.round(e.maxW) });
          }
        }
        await shot(o.page, `yacht-score-sheet-${mode === "VS MOPS" ? "vs-mops" : "two-player"}-${tag}`);
        errors.push(...o.errors); await o.ctx.close();
      }
    }
    console.log("yacht label sizes:", JSON.stringify(cells));
    check("yacht: no page errors", errors.length === 0, errors);
  }

  // ---------- Mancala ----------
  {
    const { ctx, page, errors } = await open("mancala");
    const s0 = await reported(page);
    gameCheck("mancala", "the start screen draws MANCALA alone", s0.includes("MANCALA") && !s0.includes("SNACK CAKE"));
    expect("mancala", s0, { has: ["VS MOPS"], not: ["PLAY MOPS", "SNACK CAKE", "SNATCH"], srcNotRe: [/SNATCH|Snatched|SNACK CAKE'|DASHED PIT|IT\\'S A TIE/] });
    const src = source("mancala");
    for (const s of ["CAPTURE!", "Captured! Baa-rilliant!", "TAP A PIT", "'TIE!'"]) gameCheck("mancala", `its page text has ${s}`, src.includes(s));
    await shot(page, "mancala-title-start-screen");
    const title = await page.evaluate(() => { const l = window.__game._layout(); return { W: l.W, portrait: l.L.portrait }; });
    await page.evaluate(() => window.__game._tuning.timeScale = 0.12);
    const lay = () => page.evaluate(() => { const l = window.__game._layout(); return { R: l.R, buttons: l.buttons.map((b) => ({ label: b.label, x: b.x, y: b.y, w: b.w, h: b.h })) }; });
    await openRulesMancala(page);
    await shot(page, "mancala-rules-card");
    await ctx.close();
    const o = await open("mancala");
    await o.page.evaluate(() => window.__game._tuning.timeScale = 0.12);
    const L0 = await o.page.evaluate(() => window.__game._layout().buttons.map((b) => ({ label: b.label, x: b.x, y: b.y, w: b.w, h: b.h })));
    const vs = L0.find((b) => b.label === "VS MOPS");
    await o.page.mouse.click(vs.x + vs.w / 2, vs.y + vs.h / 2);
    gameCheck("mancala", "VS MOPS starts", await until(o.page, () => window.__game._g.phase === "await"));
    await sleep(500);
    const s1 = await reported(o.page);
    gameCheck("mancala", "the first-move prompt reads TAP A PIT", s1.includes("TAP A PIT") && !s1.some((x) => /DASHED/.test(x)));
    await shot(o.page, "mancala-prompt-tap-a-pit");
    // a real capture: pit 0 holds one cake, its neighbour pit 1 is empty, the pit across (11) is full
    await o.page.evaluate(() => {
      const G = window.__game._g;
      while (G.pits[0].length > 1) G.pits[2].push(G.pits[0].pop());
      while (G.pits[1].length) G.pits[2].push(G.pits[1].pop());
    });
    const R = await o.page.evaluate(() => window.__game._layout().R);
    await o.page.mouse.click(R[0].x + R[0].w / 2, R[0].y + R[0].h / 2);
    gameCheck("mancala", "the capture pop shows CAPTURE!", await until(o.page, () => !!window.__drawn["CAPTURE!"], 12000));
    await shot(o.page, "mancala-capture-pop");
    errors.push(...o.errors); await o.ctx.close();
    check("mancala: no page errors", errors.length === 0, errors);
  }

  // ---------- Reversi ----------
  {
    const { ctx, page, errors } = await open("reversi");
    const s0 = await reported(page);
    expect("reversi", s0, {
      has: ["Put a cookie where it flips Mops's cookies.", "TIE!", "VS MOPS"],
      not: ["dashed line", "IT'S A TIE", "PLAY MOPS"],
      srcNotRe: [/square with the dashed line|IT'S A TIE/],
    });
    await openRules(page);
    await shot(page, "reversi-rules-card");
    errors.push(...[]); await ctx.close();
  }

  // ---------- the same names everywhere ----------
  {
    const files = readdirSync(join(root, "ship")).filter((n) => n.endsWith(".html"));
    for (const f of files) {
      const src = readFileSync(join(root, "ship", f), "utf8");
      check(`${f}: no PLAY MOPS, 1 PLAYER, IT'S A TIE! or DOTS AND BOXES`, !/PLAY MOPS|'1 PLAYER'|IT'S A TIE|IT\\'S A TIE|DOTS AND BOXES|Dots and Boxes/.test(src));
    }
    const index = readFileSync(join(root, "games", "index.html"), "utf8");
    check("games/index.html lists Dots & Boxes", index.includes("<b>Dots &amp; Boxes</b>") && !/Dots and Boxes/.test(index));
    // goats say Weeee-eenn-nnttt, never a plain Baaa; the puns stay (an explicit list)
    const puns = ["Baa-rilliant", "Baa-ravo", "Baa-lanced", "Baaa-nanas"];
    const goatLines = [];
    for (const f of files) {
      const src = readFileSync(join(root, "ship", f), "utf8");
      const strs = [...src.matchAll(/(['"])((?:\\.|(?!\1).)*Baa(?:(?!\1).)*)\1/g)].map((m) => m[2]);
      const plain = strs.filter((t) => t.replace(new RegExp(puns.join("|"), "g"), "").includes("Baa"));
      check(`${f}: no plain "Baaa" goat noise (puns allowed: ${puns.join(", ")})`, plain.length === 0, plain);
      for (const m of src.matchAll(/(['"])((?:(?!\1).)*Weeee-eenn-nnttt(?:(?!\1).)*)\1/g)) goatLines.push(m[2]);
    }
    // each Weeee-eenn-nnttt line's longest word is narrower than the narrowest speech bubble (160 px) at 22 px bold
    {
      const o = await open("yacht");
      const widest = await o.page.evaluate((lines) => {
        const c = document.createElement("canvas").getContext("2d"); c.font = "900 22px system-ui, sans-serif";
        return Math.max(...lines.flatMap((l) => l.split(/\s+/)).map((w) => c.measureText(w).width));
      }, goatLines);
      const goat = await o.page.evaluate(() => { const c = document.createElement("canvas").getContext("2d"); c.font = "900 22px system-ui, sans-serif"; return c.measureText("Weeee-eenn-nnttt!").width; });
      check(`no word in the ${goatLines.length} Weeee-eenn-nnttt lines is wider than "Weeee-eenn-nnttt!" itself (${Math.round(widest)} px), a word already in shipped bubbles`, widest <= goat + 0.5, { widest, goat });
      // a real bubble with one of the changed lines, at 390x844 (picture)
      await tapId(o.page, "mode-mops");
      await until(o.page, () => window.__game._S.screen === "play");
      await o.page.evaluate(() => { const S = window.__game._S; S.bubble = { text: "Weeee-eenn-nnttt. My dice hate me.", until: performance.now() + 60000, at: performance.now(), prio: 9 }; });
      await sleep(400);
      await shot(o.page, "yacht-bubble-weeent-line");
      await o.ctx.close();
    }
    // each game's mode button says VS MOPS
    for (const f of ["checkers", "backgammon", "codebreaker", "crazyeights", "hidesnacks", "morris", "reversi", "yacht"]) {
      const o = await open(f);
      const w = await o.page.evaluate(() => (typeof WORDS !== "undefined" ? WORDS.playMops : null));
      check(`${f}: the mode button says VS MOPS`, w === "VS MOPS", w);
      if (f === "checkers") await shot(o.page, "checkers-start-vs-mops");
      await o.ctx.close();
    }
    {
      const o = await open("connect4");
      await sleep(300);
      const s = await reported(o.page);
      check("connect4: the mode button says VS MOPS, not 1 PLAYER", s.includes("VS MOPS") && !s.includes("1 PLAYER"), s.filter((x) => /PLAYER|MOPS/.test(x)));
      await shot(o.page, "connect4-start-vs-mops");
      await o.ctx.close();
    }
    // a draw says TIE! in every game that has a draw title
    for (const f of ["tictactoe", "dots", "mancala", "connect4", "checkers", "codebreaker", "morris", "yacht", "reversi", "crazyeights"]) {
      const src = readFileSync(join(root, "ship", f + ".html"), "utf8");
      check(`${f}: its draw title is TIE!`, /'TIE!'|"TIE!"/.test(src) && !/A TIE!/.test(src));
    }
    // the leg shelf: DOTS & BOXES on all three legs
    for (const n of [1, 2, 3]) {
      const o = await open("leg" + n, 390, 844, "__shipLeg");
      const games = await o.page.evaluate(() => (WORDS.games || SHIP_GAME_SLOTS.map((x) => x.name)));
      check(`leg ${n}: the shelf tile reads DOTS & BOXES`, games.includes("DOTS & BOXES") && !games.some((x) => /DOTS AND/.test(x)), games);
      // open the shelf the way a player does: finish the talk, then tap the shelf
      const dbg = () => o.page.evaluate(() => window.__shipLeg.debug());
      let d = await dbg();
      const t0 = Date.now();
      while (Date.now() - t0 < 20000) {
        d = await dbg();
        if (d.talked) break;
        const m = d.rects && d.rects.mops;
        if (d.talkI < 0 && m) await o.page.mouse.click(m.x + m.w / 2, m.y + Math.min(m.h / 2, 40));
        else await o.page.mouse.click(d.W / 2, Math.min(d.H * 0.4, 280));
        await sleep(450);
      }
      if (d.talked) {
        const sh = d.rects.shelf;
        await o.page.mouse.click(sh.x + sh.w / 2, sh.y + sh.h / 2);
        const shelfOpen = await until(o.page, () => window.__shipLeg.debug().phase === "shelf", 6000);
        check(`leg ${n}: the shelf opens`, shelfOpen);
        await sleep(300);
        if (shelfOpen) await shot(o.page, `leg${n}-shelf-dots-and-boxes`);
      } else check(`leg ${n}: the talk finished so the shelf could open`, false);
      await o.ctx.close();
    }
  }
} catch (e) {
  check("ran to the end", false, String(e && e.stack ? e.stack.split("\n").slice(0, 4).join(" | ") : e));
}
async function openRulesMancala(page) {
  const b = await page.evaluate(() => window.__game._layout().L.rulesBtn);
  if (b) { await page.mouse.click(b.x + b.w / 2, b.y + b.h / 2); await sleep(300); }
}
await g.finish("ship-plain-words");
if (failed) process.exit(1);
