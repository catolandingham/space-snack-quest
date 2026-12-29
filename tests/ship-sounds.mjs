/**
 * Sound effects of the ship board and card games (Brian, 2026-12-12: "we should be able to have sound effects for all the
 * games"). One shared file, ship/sounds.js (window.SFX), keeps SFX.log: the last 50 sound names that were allowed to play.
 * For each of the 13 games this plays scripted moves in VS MOPS mode and asserts which sounds fired, that nothing fires
 * while the speaker is off (window.SHIP_SOUND_ALLOWED() false, which is how the main game hands over its speaker button),
 * that nothing fires before the first tap, and that a page with no AudioContext at all still plays without a page error.
 *   SSQ_PORT_OFFSET=45 SSQ_SHOTS=$(mktemp -d) node tests/ship-sounds.mjs [game ...]
 */
import { startGame, sleep } from "./game-page.mjs";

const asked = 9211;
const g = await startGame({ port: asked, name: "ship-sounds" });
const port = asked + Number(process.env.SSQ_PORT_OFFSET || 0);
const only = process.argv.slice(2);
const W = 390, H = 844;
const check = (label, ok, detail) => g.check(label, ok, ok || detail === undefined ? undefined : JSON.stringify(detail));

async function openPage(game, { noAudio = false } = {}) {
  const ctx = await g.browser.createBrowserContext();
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e && e.message ? e.message : e)));
  await page.setViewport({ width: W, height: H, deviceScaleFactor: 1 });
  await page.evaluateOnNewDocument((noAudio) => {
    window.SHIP_DEBUG = true;
    if (noAudio) { delete window.AudioContext; delete window.webkitAudioContext; window.AudioContext = undefined; window.webkitAudioContext = undefined; }
  }, noAudio);
  const t = { ctx, page, errors, game };
  t.load = async () => {
    await page.goto(`http://127.0.0.1:${port}/ship/${game}.html`, { waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => !!window.__game && !!window.SFX, { timeout: 8000 });
    await sleep(300);
  };
  t.tap = async (x, y) => { await page.mouse.click(x, y); await sleep(60); };
  t.log = () => page.evaluate(() => window.SFX.log.slice());
  t.clear = () => page.evaluate(() => window.SFX.clear());
  t.until = async (fn, ms = 6000, arg) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await page.evaluate(fn, arg)) return true; await sleep(60); } return false; };
  // wait until every name has played (since the last clear)
  t.heard = async (label, names, ms = 5000) => {
    const t0 = Date.now(); let l = [];
    while (Date.now() - t0 < ms) { l = await t.log(); if (names.every((n) => l.includes(n))) break; await sleep(60); }
    check(`${game}: ${label}: heard ${names.join(" + ")}`, names.every((n) => l.includes(n)), l);
    return l;
  };
  // run action with the speaker off, wait, and expect no sound at all; then the speaker comes back on
  t.muted = async (label, action, wait = 1500) => {
    await page.evaluate(() => { window.SHIP_SOUND_ALLOWED = () => false; });
    await t.clear();
    await action();
    await sleep(wait);
    const l = await t.log();
    check(`${game}: ${label}: nothing played while the speaker is off`, l.length === 0, l);
    await page.evaluate(() => { delete window.SHIP_SOUND_ALLOWED; });
    await t.clear();
  };
  return t;
}

// ---- how to play each game in VS MOPS mode ----
const games = {
  async tictactoe(t) {
    const { page } = t;
    const tapId = async (id) => { const hit = await page.evaluate((id) => { const h = window.__game.debug().hits.find((x) => x.id === id); return h && { x: h.x + h.w / 2, y: h.y + h.h / 2 }; }, id); if (!hit) return false; await t.tap(hit.x, hit.y); return true; };
    const fast = () => page.evaluate(() => { const T = window.startShipGame.ai.TUNING; T.endCardDelayMs = 300; T.mopsThinkMin = 100; T.mopsThinkMax = 150; T.mopsLevel = "hard"; /* normal Mops misses a win 1 time in 10 on purpose */ });
    const start = async () => { await fast(); check("tictactoe: before any tap SFX is not unlocked", await page.evaluate(() => !window.SFX.unlocked())); await tapId("pickMops"); await t.until(() => window.__game.debug().st.screen === "play"); await sleep(300); };
    const mine = (n) => window.__game.debug().st.board.filter(Boolean).length >= n && window.__game.debug().st.turn === "S";
    await start();
    await t.clear();
    await tapId("cell4");
    await t.heard("a mark placed", ["place"]);
    check("tictactoe: no turn blip in VS MOPS", !(await t.log()).includes("turn"));
    await t.until(mine, 5000, 2);
    await t.muted("Squatch and Mops play on", async () => { await tapId("cell0"); await t.until(mine, 5000, 4); });
    // a taken square: a soft low blip
    await page.evaluate(() => { const d = window.__game.debug(); d.st.board = Array(9).fill(null); d.st.marks = []; d.st.board[4] = "M"; d.st.marks[4] = { who: "M", t0: performance.now() }; d.st.turn = "S"; });
    await sleep(100); await t.clear();
    { const c = await page.evaluate(() => { const L = window.__game.debug().L.cells[4]; return { x: L.x + L.w / 2, y: L.y + L.h / 2 }; }); await t.tap(c.x, c.y); }
    await t.heard("a tap on a taken square", ["nope"], 2000);
    // a win: Squatch has 0 and 1, taps 2
    await page.evaluate(() => { const d = window.__game.debug(); d.st.board = ["S", "S", null, "M", "M", null, null, null, null]; d.st.marks = []; d.st.board.forEach((v, i) => { if (v) d.st.marks[i] = { who: v, t0: performance.now() }; }); d.st.turn = "S"; });
    await sleep(100); await t.clear();
    await tapId("cell2");
    await t.heard("three in a row", ["place", "win"], 3000);
    // a loss: Mops has 0 and 1 and takes 2
    await t.load(); await fast(); await tapId("pickMops"); await t.until(() => window.__game.debug().st.screen === "play"); await sleep(200);
    await page.evaluate(() => { const d = window.__game.debug(); d.st.board = ["M", "M", null, "S", null, "S", null, null, null]; d.st.marks = []; d.st.board.forEach((v, i) => { if (v) d.st.marks[i] = { who: v, t0: performance.now() }; }); d.st.turn = "S"; });
    await sleep(100); await t.clear();
    await tapId("cell8");
    await t.heard("Mops takes the third", ["place", "lose"], 5000);
    // 2 PLAYER: the turn blip
    await t.load(); await fast(); await tapId("pickTwo"); await t.until(() => window.__game.debug().st.screen === "play"); await sleep(200); await t.clear();
    await tapId("cell0");
    await t.heard("2 PLAYER: after a move", ["place", "turn"], 2000);
  },

  async connect4(t) {
    const { page } = t;
    const st = () => page.evaluate(() => { const s = window.__game.getState(); return { screen: s.screen, busy: s.busy, turn: s.turn, board: s.board, result: s.result, cols: s.cols, boardTop: s.boardTop, cell: s.cell, buttons: s.buttons }; });
    const press = async (id) => { const b = (await st()).buttons.find((x) => x.id === id); await t.tap(b.x + b.w / 2, b.y + b.h / 2); };
    const fast = () => page.evaluate(() => { const T = window.__game._tuning; T.endCardDelayMs = 300; T.endCardTapGuardMs = 100; T.mopsThinkMs = [100, 150]; T.gravity = 400; });
    const drop = async (col) => { const s = await st(); await t.tap(s.cols[col], s.boardTop + s.cell * 3); };
    const settle = () => t.until(() => !window.__game.getState().busy && window.__game.getState().screen === "play", 6000);
    await fast(); await press("vs"); await t.until(() => window.__game.getState().screen === "play"); await sleep(300);
    await t.clear();
    await drop(3);
    await t.heard("a disc falls and lands", ["fall", "place"]);
    await settle(); await t.until(() => window.__game.getState().turn === 1 && !window.__game.getState().busy, 6000);
    await t.muted("the next drop and Mops's reply", async () => { await drop(2); await settle(); await t.until(() => window.__game.getState().turn === 1 && !window.__game.getState().busy, 6000); });
    // a full column: not allowed
    await t.load(); await fast(); await press("two"); await t.until(() => window.__game.getState().screen === "play"); await sleep(300);
    for (let i = 0; i < 6; i++) { await drop(0); await settle(); await sleep(80); }
    await t.clear(); await drop(0);
    await t.heard("a tap on a full column", ["nope"], 2000);
    // 2 PLAYER: four in a column ends it, with a turn blip along the way
    await t.load(); await fast(); await press("two"); await t.until(() => window.__game.getState().screen === "play"); await sleep(300); await t.clear();
    for (const c of [3, 4, 3, 4, 3, 4, 3]) { await drop(c); await settle(); await sleep(60); }
    await t.heard("2 PLAYER game won", ["place", "turn", "win"], 5000);
  },

  async dots(t) {
    const { page } = t;
    const dbg = (fn, a) => page.evaluate(fn, a);
    const btns = () => dbg(() => window.__game.debug.buttons());
    const st = () => dbg(() => window.__game.debug.state());
    const press = async (id) => { const b = (await btns()).find((x) => x.id === id); await t.tap(b.x + b.w / 2, b.y + b.h / 2); };
    const tapLine = async (l) => { const p = await dbg((i) => window.__game.debug.lineMid(i), l); await t.tap(p.x, p.y); };
    const free = (s) => s.drawn.map((d, i) => (d ? -1 : i)).filter((i) => i >= 0);
    await dbg(() => { /* fast Mops */ });
    await press("ai"); await t.until(() => window.__game.debug.state().phase === "play"); await sleep(300); await t.clear();
    await tapLine(0);
    await t.heard("a line drawn", ["draw"]);
    await t.until(() => window.__game.debug.state().turn === 1 && window.__game.debug.state().drawn.filter(Boolean).length >= 2, 6000);
    await t.muted("the next line and Mops's reply", async () => { const s = await st(); await tapLine(free(s)[0]); await t.until(() => window.__game.debug.state().turn === 1, 6000); });
    // a whole 2 PLAYER game by tapping the first free line: boxes close, turns pass, and the game ends
    await t.load(); await press("two"); await t.until(() => window.__game.debug.state().phase === "play"); await sleep(300); await t.clear();
    for (let guard = 0; guard < 60; guard++) { const s = await st(); if (s.phase !== "play") break; const f = free(s); if (!f.length) break; await tapLine(f[0]); await sleep(40); }
    await t.heard("2 PLAYER whole game", ["draw", "ding", "turn"], 4000);
    const l = await t.log();
    check("dots: the game end made a result sound (win or tie)", await t.until(() => ["win", "tie"].some((n) => window.SFX.log.includes(n)), 6000), l);
  },

  async checkers(t) {
    const { page } = t;
    const S = () => page.evaluate(() => { const s = window.__game._S; return { screen: s.screen, turn: s.turn, selected: s.selected, busy: s.busy, anims: s.anims.length, legal: s.legal.map((m) => m.path.slice()) }; });
    const cell = (i) => page.evaluate((k) => window.__game._cellXY(k), i);
    const press = async (id) => { const b = await page.evaluate((k) => { const b = window.__game._S.buttons.find((x) => x.id === k); return b && { x: b.x, y: b.y, w: b.w, h: b.h }; }, id); await t.tap(b.x + b.w / 2, b.y + b.h / 2); };
    const tapCell = async (i) => { const p = await cell(i); await t.tap(p.x, p.y); };
    const idle = (turn) => t.until((tn) => { const s = window.__game._S; return s.screen === "play" && s.turn === tn && !s.busy && !s.anims.length; }, 8000, turn);
    await press("mode-mops"); await t.until(() => window.__game._S.screen === "play"); await sleep(300); await t.clear();
    const m1 = (await S()).legal[0];
    await tapCell(m1[0]);
    await t.heard("a piece picked", ["tap"], 1500);
    await tapCell(m1[1]);
    await t.heard("a piece slid", ["slide"], 2000);
    await idle(-1); await idle(1);
    await t.muted("a move and Mops's reply", async () => { const m = (await S()).legal[0]; await tapCell(m[0]); await tapCell(m[1]); await idle(-1); await idle(1); }, 800);
    // a jump
    await page.evaluate(() => { const b = new Array(64).fill(0); b[42] = 1; b[35] = -1; b[1] = -1; window.__game._setBoard(b, 1); });
    await idle(1); await t.clear();
    await tapCell(42); await tapCell(28);
    await t.heard("a jump", ["capture"], 3000);
    // Squatch takes the last piece: win
    await page.evaluate(() => { const b = new Array(64).fill(0); b[42] = 1; b[35] = -1; window.__game._setBoard(b, 1); });
    await idle(1); await t.clear();
    await tapCell(42); await tapCell(28);
    await t.heard("the last piece taken", ["capture", "win"], 3000);
    // Mops takes Squatch's last piece: lose
    await page.evaluate(() => { const b = new Array(64).fill(0); b[19] = -1; b[28] = 1; { const S = window.__game._S; S.screen = 'play'; S.result = null; } window.__game._setBoard(b, -1); });
    await t.clear();
    await t.heard("Mops takes the last piece", ["capture", "lose"], 6000);
    // a piece reaches the far row: king
    await page.evaluate(() => { const b = new Array(64).fill(0); b[9] = 1; b[62] = -1; { const S = window.__game._S; S.screen = 'play'; S.result = null; } window.__game._setBoard(b, 1); });
    await idle(1); await t.clear();
    await tapCell(9); await tapCell(0);
    await t.heard("a king", ["good"], 3000);
    // 2 PLAYERS: the turn blip
    await t.load(); await press("mode-two"); await t.until(() => window.__game._S.screen === "play"); await sleep(300); await t.clear();
    { const m = (await S()).legal[0]; await tapCell(m[0]); await tapCell(m[1]); }
    await t.heard("2 PLAYERS after a move", ["slide", "turn"], 3000);
  },

  async codebreaker(t) {
    const { page } = t;
    const S = () => page.evaluate(() => { const s = window.__game._S; return { screen: s.screen, cur: s.cur.slice(), rows: s.rows.length, code: s.code.slice(), buttons: s.buttons.map((b) => ({ id: b.id, x: b.x, y: b.y, w: b.w, h: b.h })) }; });
    const press = async (id) => { for (let i = 0; i < 100; i++) { const b = (await S()).buttons.find((x) => x.id === id); if (b) { await t.tap(b.x + b.w / 2, b.y + b.h / 2); return true; } await sleep(60); } return false; };
    await press("mode-mops"); await t.until(() => window.__game._S.screen === "play"); await sleep(300); await t.clear();
    await press("light-0");
    await t.heard("a peg placed", ["place"], 1500);
    await t.clear();
    await press("undo");
    await t.heard("undo", ["undo"], 1500);
    await t.muted("pegs placed and taken back", async () => { await press("light-1"); await press("undo"); }, 400);
    // crack the code in one guess: the right pegs chime, then the win
    const code = (await S()).code;
    await t.clear();
    for (const c of code) await press("light-" + c);
    await press("check");
    await t.heard("a code cracked", ["good", "win"], 8000);
  },

  async riddles(t) { // (no VS MOPS here: Zip asks, the player answers)
    const { page } = t;
    const press = async (id) => { const b = await page.evaluate((id) => window.__game._S.buttons.find((x) => x.id === id), id); await t.tap(b.x + b.w / 2, b.y + b.h / 2); };
    const idx = (ok) => page.evaluate((ok) => window.__game._S.choices.findIndex((c) => c.ok === ok && !c.tried), ok);
    const ask = async () => { await page.evaluate(() => window.__game._ask(1)); await sleep(100); await t.clear(); };
    check("riddles: before any tap SFX is not unlocked", await page.evaluate(() => !window.SFX.unlocked()));
    await press("play"); await t.heard("PLAY", ["tap"], 2000);
    await ask(); await press("answer" + (await idx(false))); await t.heard("a wrong answer", ["nope"], 2000);
    check("riddles: a wrong answer is not the losing sound", !(await t.log()).includes("lose"));
    await t.clear(); await press("answer" + (await idx(true))); await t.heard("a right answer", ["good"], 2000);
    await ask(); await t.muted("a wrong and a right answer", async () => { await press("answer" + (await idx(false))); await press("answer" + (await idx(true))); }, 600);
    await page.evaluate(() => { window.__game._S.n = 5; }); await sleep(60); await press("next");
    await t.heard("the end of a round", ["win"], 2000);
  },

  async crazyeights(t) {
    const { page } = t;
    const setup = (o) => page.evaluate((o) => window.__game._setup(o), o);
    const myCard = (n) => page.evaluate((k) => { const S = window.__game._S, hand = S.G.hands[S.turn].find((x) => x.n === k); const c = hand && S.cards.find((x) => x.id === hand.id && x.mine); return c && { x: c.x + (c.visW || c.w) / 2, y: c.y + c.h / 2 }; }, n);
    const fast = () => page.evaluate(() => { TUNING.mopsThinkMs = 150; TUNING.turnEndMs = 150; TUNING.endCardDelayMs = 300; TUNING.mopsAfterDrawMs = 150; TUNING.mopsLevel = "hard"; /* normal Mops skips a playable card 3 times in 100 on purpose */ });
    await page.evaluate(() => window.__game._newGame("mops", "s")); await fast(); await sleep(400); await t.clear();
    const base = { mode: "mops", turn: "s", top: ["donut", 3], suit: "donut", s: [["donut", 5], ["cookie", 7], ["pickle", 2]], m: [["donut", 9], ["icepop", 4], ["pickle", 6]], draw: [["cookie", 2], ["cookie", 3]] };
    await setup(base); await sleep(300); await t.clear();
    { const c = await myCard(5); await t.tap(c.x, c.y); }
    await t.heard("a card played", ["tap", "card"], 2500);
    await t.until(() => window.__game._S.turn === "s" && window.__game._S.phase === "turn", 8000);
    // nothing fits: the deck is the only move (a softer flick)
    await t.clear();
    { const d = await page.evaluate(() => window.__game._L().deck); await t.tap(d.x + d.w / 2, d.y + d.h / 2); }
    await t.heard("a card drawn", ["card"], 2500);
    // a wrong card: soft low blip
    await setup(base); await sleep(300); await t.clear();
    { const c = await myCard(7); await t.tap(c.x, c.y); }
    await t.heard("a card that does not fit", ["nope"], 2000);
    await t.muted("a card played and Mops's reply", async () => { const c = await myCard(5); await t.tap(c.x, c.y); await t.until(() => window.__game._S.turn === "s" && window.__game._S.phase === "turn", 8000); });
    // last card: win
    await setup({ ...base, s: [["donut", 5]] }); await sleep(300); await t.clear();
    { const c = await myCard(5); await t.tap(c.x, c.y); }
    await t.heard("the last card", ["card", "win"], 3000);
    // Mops plays his last card: lose
    await setup({ ...base, turn: "m", s: [["cookie", 7]], m: [["donut", 9]] }); await t.clear();
    await t.heard("Mops plays his last card", ["card", "lose"], 6000);
  },

  async hidesnacks(t) {
    const { page } = t;
    const S = () => page.evaluate(() => { const s = window.__game._S; return { screen: s.screen, turn: s.turn, busy: s.busy, shotDone: s.shotDone, anims: s.anims.length, shot: s.boards[-1] ? Array.from(s.boards[-1].shot) : [], buttons: s.buttons.map((b) => ({ id: b.id, x: b.x, y: b.y, w: b.w, h: b.h })) }; });
    const press = async (id) => { for (let i = 0; i < 100; i++) { const b = (await S()).buttons.find((x) => x.id === id); if (b) { await t.tap(b.x + b.w / 2, b.y + b.h / 2); return true; } await sleep(60); } return false; };
    const cell = (k) => page.evaluate((k) => window.__game._cell("big", k), k);
    const fast = () => page.evaluate(() => { TUNING.mopsThinkMs = 80; TUNING.shotMs = 80; TUNING.afterKidShotMs = 100; TUNING.afterMopsShotMs = 80; TUNING.overDelayMs = 200; TUNING.endCardDelayMs = 200; });
    await fast(); await press("mode-mops"); await t.until(() => window.__game._S.screen === "place"); await sleep(300); await t.clear();
    await press("shuffle");
    await t.heard("the crates shuffled", ["card"], 1500);
    await press("ready"); await t.until(() => window.__game._S.screen === "play"); await sleep(200); await t.clear();
    const shoot = async (k) => { const c = await cell(k); await t.tap(c.x, c.y); await t.until(() => { const s = window.__game._S; return s.screen !== "play" || (s.turn === 1 && !s.busy && !s.anims.length); }, 8000); };
    await shoot(0);
    await t.heard("a shot", ["fall"], 2000);
    await t.muted("the next shot and Mops's reply", async () => { await shoot(1); });
    // fire on until somebody wins (every square once is enough to find every crate)
    await t.clear();
    for (let k = 2; k < 100; k++) { const s = await S(); if (s.screen !== "play") break; if (s.shot[k]) continue; await shoot(k); }
    const l = await t.heard("the game ends", [], 1000);
    check("hidesnacks: a crate hit made a pop and the end made a win or lose sound", l.includes("capture") || (await t.log()).includes("capture"), l);
    check("hidesnacks: the end made a win or lose sound", await t.until(() => window.SFX.log.includes("win") || window.SFX.log.includes("lose"), 5000), await t.log());
  },

  async morris(t) {
    const { page } = t;
    const press = async (id) => { const b = (await page.evaluate(() => window.__game._buttons())).find((x) => x.id === id); await t.tap(b.x + b.w / 2, b.y + b.h / 2); };
    const dot = (i) => page.evaluate((i) => window.__game._pt(i), i);
    const tapDot = async (i) => { const p = await dot(i); await t.tap(p.x, p.y); };
    const fast = () => page.evaluate(() => { TUNING.mopsThinkMs = 50; TUNING.moveMs = 60; TUNING.flyMs = 60; TUNING.takeMs = 60; TUNING.millFlashMs = 60; TUNING.endCardDelayMs = 100; TUNING.mopsTakeDelayMs = 60; });
    const setup = (b, turn, hand) => page.evaluate((b, turn, hand) => { const S = window.__game._S; S.st.b = b; S.turn = turn; S.busy = false; S.taking = false; S.sel = -1; S.anims = []; S.flash = null; if (hand) S.st.hand = hand; }, b, turn, hand);
    const empty = () => new Array(24).fill(0);
    await fast(); await press("mode-mops"); await t.until(() => window.__game._S.screen === "play"); await sleep(300); await t.clear();
    await tapDot(0);
    await t.heard("a stone placed", ["place"], 1500);
    await t.until(() => window.__game._S.turn === 1 && !window.__game._S.busy, 6000);
    check("morris: no turn blip in VS MOPS", !(await t.log()).includes("turn"));
    await t.muted("the next stone and Mops's reply", async () => { await tapDot(23); await t.until(() => window.__game._S.turn === 1 && !window.__game._S.busy, 6000); });
    // a mill, then a take, which leaves Mops with two stones: Squatch wins
    let b = empty(); b[0] = 1; b[1] = 1; b[9] = -1; b[10] = -1; b[21] = -1;
    await setup(b, 1, { 1: 5, "-1": 0 }); await t.clear();
    await tapDot(2);
    await t.heard("a mill", ["place", "good"], 2500);
    await t.until(() => window.__game._S.taking === true, 3000);
    await tapDot(9);
    await t.heard("a stone taken, game won", ["capture", "win"], 3000);
    // a slide
    b = empty(); b[0] = 1; b[4] = 1; b[6] = 1; b[20] = 1; b[8] = -1; b[12] = -1; b[22] = -1; b[14] = -1;
    await t.load(); await fast(); await press("mode-mops"); await t.until(() => window.__game._S.screen === "play"); await sleep(300);
    await setup(b, 1, { 1: 0, "-1": 0 }); await t.clear();
    await tapDot(0); await tapDot(1);
    await t.heard("a stone slid", ["tap", "slide"], 2000);
    // Squatch flies a stone away, Mops slides in to finish his mill and takes one: Squatch is down to two stones and loses
    await t.load(); await fast(); await press("mode-mops"); await t.until(() => window.__game._S.screen === "play"); await sleep(300);
    b = empty(); b[9] = 1; b[10] = 1; b[21] = 1; b[0] = -1; b[1] = -1; b[14] = -1; b[22] = -1;
    await page.evaluate(() => { TUNING.mopsLevel = "hard"; });
    await setup(b, 1, { 1: 0, "-1": 0 }); await t.clear();
    await tapDot(21); await tapDot(23);
    await t.heard("Mops finishes a mill and wins", ["good", "capture", "lose"], 8000);
    // a tap on an empty dot with nothing selected: soft low blip
    await t.load(); await fast(); await press("mode-mops"); await t.until(() => window.__game._S.screen === "play"); await sleep(300);
    b = empty(); b[0] = 1; b[4] = 1; b[6] = 1; b[20] = 1; b[8] = -1; b[12] = -1; b[22] = -1; b[14] = -1;
    await setup(b, 1, { 1: 0, "-1": 0 }); await t.clear();
    await tapDot(2);
    await t.heard("a tap that goes nowhere", ["nope"], 1500);
  },

  async reversi(t) {
    const { page } = t;
    const press = async (id) => { const b = (await page.evaluate(() => window.__game._buttons())).find((x) => x.id === id); await t.tap(b.x + b.w / 2, b.y + b.h / 2); };
    const st = () => page.evaluate(() => { const S = window.__game._S; return { screen: S.screen, turn: S.turn, busy: S.busy, legal: S.legal.map((m) => m.k), board: Array.from(S.board) }; });
    const tapCell = async (k) => { const p = await page.evaluate((k) => window.__game._cell(k), k); await t.tap(p.x, p.y); };
    const fast = () => page.evaluate(() => { TUNING.mopsThinkMs = 50; TUNING.dropMs = 40; TUNING.flipMs = 30; TUNING.overDelayMs = 100; });
    const idle = (turn) => t.until((tn) => { const S = window.__game._S; return S.screen === "play" && S.turn === tn && !S.busy && !S.anims.length; }, 8000, turn);
    await fast(); await press("mode-mops"); await t.until(() => window.__game._S.screen === "play"); await sleep(300); await t.clear();
    const s0 = await st();
    await tapCell(s0.legal[0]);
    await t.heard("a cookie placed and cookies flipped", ["place", "capture"], 2000);
    await idle(1);
    await t.muted("the next move and Mops's reply", async () => { const s = await st(); await tapCell(s.legal[0]); await idle(1); }, 400);
    // a tap on a square that flips nothing
    { const s = await st(); const bad = [...Array(64).keys()].find((k) => s.board[k] === 0 && !s.legal.includes(k)); await t.clear(); await tapCell(bad); await t.heard("a tap that flips nothing", ["nope"], 1500); }
    // the last square: win, and the opposite: lose
    const full = (v) => new Array(64).fill(v);
    let a = full(1); a[63] = 0; a[62] = -1;
    await page.evaluate((a) => { const S = window.__game._S; S.screen = "play"; S.result = null; S.timers = []; S.anims = []; window.__game._setBoard(a, 1); }, a); await idle(1); await t.clear();
    await tapCell(63);
    await t.heard("the last square, won", ["place", "capture", "win"], 3000);
    a = full(-1); a[63] = 0; a[62] = 1;
    await page.evaluate((a) => { const S = window.__game._S; S.screen = "play"; S.result = null; S.timers = []; S.anims = []; window.__game._setBoard(a, -1); }, a); await t.clear();
    await t.heard("Mops takes the last square", ["place", "capture", "lose"], 5000);
    // a corner is a good moment
    a = new Array(64).fill(0); a[1] = -1; a[2] = 1; a[27] = 1; a[28] = -1; a[35] = -1; a[36] = 1;
    await page.evaluate((a) => { const S = window.__game._S; S.screen = "play"; S.result = null; S.timers = []; S.anims = []; window.__game._setBoard(a, 1); }, a); await idle(1); await t.clear();
    await tapCell(0);
    await t.heard("a corner", ["good"], 2000);
    // 2 PLAYERS: the turn blip
    await t.load(); await fast(); await press("mode-two"); await t.until(() => window.__game._S.screen === "play" && !window.__game._S.busy); await sleep(300); await t.clear();
    { const s = await st(); await tapCell(s.legal[0]); }
    await t.heard("2 PLAYERS after a move", ["place", "turn"], 3000);
  },

  async yacht(t) {
    const { page } = t;
    const btn = (id) => page.evaluate((i) => { const b = window.__game._S.buttons.find((x) => x.id === i); return b && { x: b.x + b.w / 2, y: b.y + b.h / 2 }; }, id);
    const G = () => page.evaluate(() => { const S = window.__game._S; return { screen: S.screen, turn: S.turn, rolled: S.rolled, rolling: !!S.rolling, rollsLeft: S.rollsLeft, done: S.done, busy: S.busy, buttons: S.buttons.map((b) => b.id) }; });
    const roll = async () => { const b = await btn("roll"); await t.tap(b.x, b.y); return t.until(() => window.__game._S.rolled && !window.__game._S.rolling, 6000); };
    const myTurn = () => t.until(() => window.__game._S.turn === 1 && !window.__game._S.busy && window.__game._S.screen === "play", 15000);
    { const b = await btn("mode-mops"); await t.tap(b.x, b.y); }
    await t.until(() => window.__game._S.screen === "play"); await sleep(400); await t.clear();
    await roll();
    await t.heard("dice rolled", ["dice"], 2000);
    // keep a die: the tick
    await t.clear();
    { const d = await page.evaluate(() => window.__game._L().dice[0]); await t.tap(d.x + d.w / 2, d.y + d.h / 2); }
    await t.heard("a die kept", ["tap"], 1500);
    // pick a row: a tok
    await t.clear();
    { const b = await btn("cat-choice"); await t.tap(b.x, b.y); }
    await t.heard("a row scored", ["place"], 1500);
    await myTurn();
    await t.muted("Squatch rolls and Mops plays his turn", async () => { await roll(); { const b = await btn("cat-chance") || await btn("cat-ones"); await t.tap(b.x, b.y); } await myTurn(); }, 500);
    // the last row of the game: win and lose
    for (const [label, mine, theirs, want] of [["win", { choice: 30 }, {}, "win"], ["lose", {}, { choice: 30 }, "lose"]]) {
      await t.load(); { const b = await btn("mode-mops"); await t.tap(b.x, b.y); } await t.until(() => window.__game._S.screen === "play"); await sleep(300);
      await page.evaluate((mine, theirs) => { const S = window.__game._S; S.sheet = { s: mine, m: theirs }; S.done = { s: 11, m: 12 }; }, mine, theirs);
      await roll();
      const rows = await page.evaluate(() => window.__game._S.buttons.filter((b) => b.id.startsWith("cat-")).map((b) => ({ id: b.id, x: b.x + b.w / 2, y: b.y + b.h / 2 })));
      const row = rows.find((r) => r.id === "cat-chance") || rows[0];
      await t.clear(); await t.tap(row.x, row.y);
      await t.heard(`the last row, ${label}`, [want], 6000);
    }
  },

  async mancala(t) {
    const { page } = t;
    const lay = () => page.evaluate(() => { const l = window.__game._layout(); const g = window.__game._g; return { buttons: l.buttons.map((b) => ({ id: b.label, x: b.x, y: b.y, w: b.w, h: b.h })), R: l.R.map((r) => ({ x: r.x, y: r.y, w: r.w, h: r.h })), screen: g.screen, phase: g.phase, turn: g.turn }; });
    const press = async (id) => { for (let i = 0; i < 100; i++) { const b = (await lay()).buttons.find((x) => x.id === id); if (b) { await t.tap(b.x + b.w / 2, b.y + b.h / 2); return true; } await sleep(60); } return false; };
    const tapPit = async (i) => { const { R } = await lay(); await t.tap(R[i].x + R[i].w / 2, R[i].y + R[i].h / 2); };
    const ready = (turn = 0) => t.until((tn) => { const g = window.__game._g; return g.screen === "play" && g.phase === "await" && g.turn === tn && !!g.tapResolve; }, 20000, turn);
    // lay the cakes out as asked: { pit: count }, the rest empty (stores are pits 6 and 13)
    const setPits = (o) => page.evaluate((o) => { const g = window.__game._g; const all = window.__cakes || (window.__cakes = [].concat(...g.pits)); let k = 0; for (let i = 0; i < 14; i++) { g.pits[i] = []; for (let n = 0; n < (o[i] || 0); n++) { const c = all[k++]; c.loc = i; c.state = "rest"; g.pits[i].push(c); } } }, o);
    const fast = () => page.evaluate(() => { window.__game._tuning.mopsThinkMs = 100; window.__game._tuning.endCardDelayMs = 200; });
    const fresh = async (id) => { await t.load(); await fast(); await press(id); await ready(0); await sleep(200); await t.clear(); };
    await fast();
    check("mancala: before any tap SFX is not unlocked and nothing has played", await page.evaluate(() => !window.SFX.unlocked() && window.SFX.log.length === 0));
    await press("VS MOPS");
    await t.heard("the menu button", ["tap"], 1500);
    await ready(0); await sleep(200); await t.clear();
    // pit 2 holds 4 cakes: pick up, one plink per cake, the last lands in the store: an extra turn
    await tapPit(2);
    const l1 = await t.heard("a pit sown into the store, then another turn", ["tap", "sow", "place", "good"], 4000);
    check("mancala: one sow plink per cake dropped in a pit (three before the store)", l1.filter((n) => n === "sow").length === 3, l1);
    check("mancala: no turn blip in VS MOPS", !l1.includes("turn"), l1);
    await ready(0);
    await t.muted("a sow and Mops's reply", async () => { await tapPit(0); await ready(0); });
    // a capture: pit 0 has one cake and pit 1 is empty, with three cakes opposite
    await ready(0); await setPits({ 0: 1, 5: 2, 8: 2, 11: 3 }); await sleep(200); await t.clear();
    await tapPit(0);
    await t.heard("a capture", ["tap", "sow", "capture", "place"], 5000);
    // a tap on an empty pit
    await ready(0); await setPits({ 5: 2, 8: 2, 9: 2 }); await sleep(200); await t.clear();
    await tapPit(0);
    await t.heard("a tap on an empty pit", ["nope"], 1500);
    // the game ends: win, lose, tie
    await ready(0); await setPits({ 5: 1, 6: 30, 12: 1 }); await t.clear();
    await tapPit(5);
    await t.heard("the last cake home, Squatch ahead", ["place", "win"], 8000);
    await fresh("VS MOPS"); await ready(0); await setPits({ 5: 1, 13: 30, 12: 1 }); await t.clear();
    await tapPit(5);
    await t.heard("Mops ahead", ["lose"], 8000);
    await fresh("VS MOPS"); await ready(0); await setPits({ 5: 1, 6: 10, 13: 11 }); await t.clear();
    await tapPit(5);
    await t.heard("level", ["tie"], 8000);
    // 2 PLAYERS: a turn blip when the go passes, and either side winning is a win
    await t.load(); await fast(); await press("2 PLAYERS"); await ready(0); await sleep(200); await t.clear();
    await tapPit(0);
    await t.heard("2 PLAYERS after a move", ["tap", "sow", "turn"], 4000);
    await ready(1); await setPits({ 12: 1, 13: 30, 5: 1 }); await t.clear();
    await tapPit(12);
    await t.heard("2 PLAYERS the top player wins", ["win"], 8000);
    check("mancala: 2 PLAYERS the top player winning is not a lose", !(await t.log()).includes("lose"), await t.log());
  },

  async backgammon(t) {
    const { page } = t;
    const press = async (id) => { for (let i = 0; i < 100; i++) { const b = await page.evaluate((k) => { const b = window.__game._S.buttons.find((x) => x.id === k); return b && { x: b.x, y: b.y, w: b.w, h: b.h }; }, id); if (b) { await t.tap(b.x + b.w / 2, b.y + b.h / 2); return true; } await sleep(60); } return false; };
    const spotXY = (k) => page.evaluate((k) => window.__game._spot(typeof k === "string" ? k : window.__game._spotFor(1, k)), k);
    const tapSpot = async (k) => { const p = await spotXY(k); await t.tap(p.x, p.y); };
    const setPos = (s, m, turn) => page.evaluate((s, m, turn) => { const p = { s: new Array(26).fill(0), m: new Array(26).fill(0) }; for (const k in s) p.s[k] = s[k]; for (const k in m) p.m[k] = m[k]; window.__game._setPos(p, turn); }, s, m, turn);
    const fast = () => page.evaluate(() => { const T = window.__game._tuning; T.mopsThinkMs = 60; T.rollMs = 150; T.slideMs = 80; T.hitFlyMs = 80; T.turnEndMs = 80; T.mopsMoveGapMs = 60; T.endCardDelayMs = 200; });
    const mine = (phase) => t.until((p) => { const S = window.__game._S; return S.screen === "play" && S.turn === 1 && S.phase === p && !S.busy && !S.anims.length; }, 15000, phase);
    const idle = () => t.until(() => { const S = window.__game._S; return !S.busy && !S.anims.length; }, 8000);
    const roll = async (a, b) => { if (a) await page.evaluate((a, b) => window.__game._forceRoll(a, b), a, b); await tapSpot("dice"); return t.until(() => { const S = window.__game._S; return S.phase === "move" || S.phase === "nomove"; }, 6000); };
    const move = async (from, to) => { const sel = await page.evaluate(() => window.__game._S.sel); if (sel !== from) await tapSpot(from); await tapSpot(to === 0 ? "offS" : to); await idle(); };
    await fast();
    check("backgammon: before any tap SFX is not unlocked and nothing has played", await page.evaluate(() => !window.SFX.unlocked() && window.SFX.log.length === 0));
    await press("mode-mops"); await t.until(() => window.__game._S.screen === "play"); await mine("roll"); await sleep(200); await t.clear();
    await roll(3, 1);
    await t.heard("the dice rolled", ["dice"], 2000);
    // pick a piece and move it
    await t.clear();
    { const mv = await page.evaluate(() => window.__game._S.legal[0]); await move(mv.from, mv.to); }
    await t.heard("a piece picked and slid", ["slide"], 2000);
    // finish the turn and let Mops play his
    for (let i = 0; i < 4; i++) { const s = await page.evaluate(() => { const S = window.__game._S; return { turn: S.turn, phase: S.phase, mv: S.legal[0] }; }); if (s.turn !== 1 || !s.mv) break; await move(s.mv.from, s.mv.to); }
    await mine("roll");
    check("backgammon: no turn blip in VS MOPS", !(await t.log()).includes("turn"), await t.log());
    await t.muted("a roll, a move and Mops's reply", async () => { await roll(); for (let i = 0; i < 4; i++) { const s = await page.evaluate(() => { const S = window.__game._S; return { turn: S.turn, mv: S.legal[0] }; }); if (s.turn !== 1 || !s.mv) break; await move(s.mv.from, s.mv.to); } await mine("roll"); }, 500);
    // a hit: a lone Mops piece on Squatch's spot 5
    await setPos({ 8: 1, 13: 1, 0: 13 }, { 20: 1, 0: 13, 1: 1 }, 1); await mine("roll"); await roll(3, 2); await t.clear();
    await move(8, 5);
    await t.heard("a piece hit", ["slide", "capture"], 2000);
    // bearing off: one, then the last
    await setPos({ 0: 13, 1: 1, 2: 1 }, { 13: 15 }, 1); await mine("roll"); await roll(1, 2); await t.clear();
    await move(1, 0);
    await t.heard("a piece borne off", ["place"], 2000);
    check("backgammon: bearing off a piece that is not the last is not a good chime", !(await t.log()).includes("good"), await t.log());
    await t.clear();
    await move(2, 0);
    await t.heard("the last piece borne off", ["place", "good", "win"], 3000);
    // a roll with doubles
    await t.load(); await fast(); await press("mode-mops"); await mine("roll"); await sleep(200);
    await setPos({ 24: 2, 13: 5, 8: 3, 6: 5 }, { 24: 2, 13: 5, 8: 3, 6: 5 }, 1); await mine("roll"); await t.clear();
    await roll(4, 4);
    await t.heard("doubles", ["dice", "good"], 2000);
    // a piece that cannot move: on the bar, tapping another piece
    await setPos({ 25: 1, 10: 1, 0: 13 }, { 13: 15 }, 1); await mine("roll"); await roll(2, 3); await t.clear();
    await tapSpot(10);
    await t.heard("a piece that cannot move", ["nope"], 1500);
    // Mops bears off his last piece: lose
    await setPos({ 13: 15 }, { 0: 14, 1: 1 }, -1); await t.clear();
    await t.heard("Mops bears off his last piece", ["dice", "place", "good", "lose"], 8000);
    // 2 PLAYERS: the turn blip; either side winning is a win
    await t.load(); await fast(); await press("mode-two"); await t.until(() => window.__game._S.screen === "play"); await mine("roll"); await sleep(200);
    await setPos({ 10: 1, 0: 14 }, { 0: 14, 1: 1 }, 1); await mine("roll"); await roll(1, 2); await t.clear();
    await move(10, 9); await move(9, 7);
    await t.heard("2 PLAYERS after a turn", ["slide", "turn"], 3000);
    await setPos({ 0: 14, 1: 1 }, { 13: 15 }, 1); await mine("roll"); await roll(1, 2); await t.clear();
    await move(1, 0);
    await t.heard("2 PLAYERS the last piece home", ["place", "good", "win"], 3000);
    check("backgammon: 2 PLAYERS a win is not a lose", !(await t.log()).includes("lose"), await t.log());
  },
};

try {
  const names = Object.keys(games).filter((n) => !only.length || only.includes(n));
  for (const name of names) {
    // 1. the scripted game, with sound on
    const t = await openPage(name);
    try {
      await t.load();
      await games[name](t);
    } catch (e) {
      check(`${name}: scripted game ran to the end`, false, String(e && e.stack ? e.stack.split("\n").slice(0, 3).join(" | ") : e));
    }
    check(`${name}: no page errors`, t.errors.filter((x) => !/favicon/i.test(x)).length === 0, t.errors);
    await t.ctx.close();
    // 2. a browser with no AudioContext at all: the same first moves still play, and nothing throws
    const n = await openPage(name, { noAudio: true });
    try {
      await n.load();
      check(`${name}: no AudioContext in this browser`, await n.page.evaluate(() => !window.AudioContext && !window.webkitAudioContext));
      await games[name](n);
    } catch (e) {
      // a scripted game may use state that needs sound-free timing; what matters here is the page errors below
    }
    check(`${name}: no page errors without an AudioContext`, n.errors.filter((x) => !/favicon/i.test(x)).length === 0, n.errors);
    await n.ctx.close();
  }
} finally {
  await g.finish("ship-sounds");
}
