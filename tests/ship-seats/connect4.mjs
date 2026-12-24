// Stack Four (connect4). Squatch (red paw discs) is player 1 and Mops (blue horn discs) player 2. In 2 PLAYERS both stand below the board, upright.
// Nothing is turned (Brian, 2026-12-13: it is an upright rack, both players see it from the same side).
export async function run(h) {
  const { page } = h;
  const st = () => page.evaluate(() => { const s = window.__game.getState(); return { screen: s.screen, mode: s.mode, turn: s.turn, busy: s.busy, board: s.board, result: s.result, cols: s.cols, boardTop: s.boardTop, cell: s.cell, buttons: s.buttons }; });
  const press = async (id) => { const b = (await st()).buttons.find((x) => x.id === id); await h.tap(b.x + b.w / 2, b.y + b.h / 2); };
  const fast = () => page.evaluate(() => { const T = window.__game._tuning; T.endCardDelayMs = 300; T.endCardTapGuardMs = 100; T.mopsThinkMs = [100, 150]; T.gravity = 400; });
  const byId = (s, id) => s && s.items.find((i) => i.id === id);
  const drop = async (col) => { const s = await st(); await h.tap(s.cols[col], s.boardTop + s.cell * 3); };
  const settle = () => h.until(() => !window.__game.getState().busy, 4000);

  // ---- VS MOPS: nothing is turned
  await fast();
  await press("vs");
  h.check("VS MOPS starts", await h.until(() => window.__game.getState().screen === "play"));
  await h.sleep(400);
  await h.seatRules("VS MOPS", { two: false, must: ["animal-0", "animal-1"] });
  await h.shot("vs");

  // ---- 2 PLAYERS
  await h.reopen(); await fast();
  await press("two");
  h.check("2 PLAYERS starts", await h.until(() => { const s = window.__game.getState(); return s.screen === "play" && s.mode === "two"; }));
  await h.sleep(400);
  // Stack Four is an upright rack: both players look at it from the same side, so nothing is turned and both figures are below the board.
  const oneSide = async (label, must) => {
    const s = await h.seats();
    h.check(`${label}: the page says it is in 2 PLAYER mode`, s && s.two === true, s && s.two);
    for (const id of must) h.check(`${label}: reports "${id}"`, s.items.some((i) => i.id === id), s.items.map((i) => i.id));
    h.check(`${label}: every recorded item has rot 0 (${s.items.length} items)`, s.items.length > 0 && s.items.every((i) => i.rot === 0), s.items.filter((i) => i.rot !== 0));
    return s;
  };
  let s = await oneSide("2 PLAYER, player 1's turn", ["animal-0", "animal-1"]);
  const m = byId(s, "animal-1"), q = byId(s, "animal-0");
  const L = await page.evaluate(() => { const l = window.__game._layout(); return { boardTop: l.by, boardBottom: l.by + l.bh, bx: l.bx, bw: l.bw, fig: l.fig, feetY: l.feetY, sqX: l.sqX, moX: l.moX, nameY: l.nameY, floorTop: l.floorTop }; });
  const box = (x) => ({ x0: x - L.fig * 0.4, x1: x + L.fig * 0.4, y0: L.feetY - L.fig * 1.17, y1: L.feetY + 28 });
  const sq = box(L.sqX), mo = box(L.moX);
  h.check("Squatch's feet are below the board's bottom edge", q && q.y > L.boardBottom && sq.y0 > L.boardBottom, { q, L });
  h.check("Mops's feet are below the board's bottom edge, upright", m && m.y > L.boardBottom && mo.y0 > L.boardBottom && m.rot === 0, { m, L });
  h.check("Squatch is on the left and Mops on the right, and they do not overlap", L.sqX < L.moX && sq.x1 < mo.x0, { sq, mo });
  // the drawn feet: the lowest painted row of each figure, measured from the page's own drawing calls at this size
  const feet = await page.evaluate((fig) => {
    const low = (fn) => { const cv = document.createElement("canvas"); cv.width = 500; cv.height = 500; const c = cv.getContext("2d"); fn(c, 250, 300, fig, "idle"); const d = c.getImageData(0, 0, 500, 500).data; let lo = 0; for (let y = 0; y < 500; y++) for (let x = 0; x < 500; x++) if (d[(y * 500 + x) * 4 + 3] > 20) lo = y; return lo - 300; };
    const nameW = (t) => { const c = document.createElement("canvas").getContext("2d"); c.font = "bold 15px sans-serif"; return c.measureText(t).width; };
    return { sq: low(drawSquatch), mo: low(drawMops), sqName: nameW("SQUATCH"), moName: nameW("MOPS") };
  }, L.fig);
  const sqSole = L.feetY + feet.sq + L.fig * 0.017, moSole = L.feetY + feet.mo;   // (Squatch is drawn lowered by 0.017 of his height in 2 PLAYERS)
  h.check("both figures' feet are on one line (within 2 px)", Math.abs(sqSole - moSole) <= 2, { sqSole, moSole });
  h.check("the floor band's top edge is level with the feet", Math.abs(L.floorTop - Math.max(sqSole, moSole)) <= 3, { floorTop: L.floorTop, sqSole, moSole });
  const nameBox = (x, w) => ({ x0: x - w / 2 - 2, x1: x + w / 2 + 2, y0: L.nameY - 8, y1: L.nameY + 8 });
  const chipBox = (x, dir) => { const r = Math.max(14, L.fig * 0.12), cx = x + dir * L.fig * 0.5 * 0.78, cy = L.feetY - L.fig * 0.1; return { x0: cx - r, x1: cx + r, y0: cy - r, y1: cy + r }; };
  const hit = (a, b) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;
  const sqFig = { x0: L.sqX - L.fig * 0.5, x1: L.sqX + L.fig * 0.5, y0: L.feetY - L.fig * 1.2, y1: sqSole }, moFig = { x0: L.moX - L.fig * 0.8, x1: L.moX + L.fig * 0.6, y0: L.feetY - L.fig * 1.3, y1: moSole };
  h.check("Squatch's name touches neither his figure nor his piece chip", !hit(nameBox(L.sqX, feet.sqName), sqFig) && !hit(nameBox(L.sqX, feet.sqName), chipBox(L.sqX, 1)));
  h.check("Mops's name touches neither his figure nor his piece chip", !hit(nameBox(L.moX, feet.moName), moFig) && !hit(nameBox(L.moX, feet.moName), chipBox(L.moX, -1)));
  h.check("the names sit on the floor band, on the screen", L.nameY - 8 >= L.floorTop && L.nameY + 8 <= h.H, L);
  const gapUnder = L.feetY - L.fig * 1.17 - L.boardBottom;
  h.check("the gap between the board's bottom and the figures' tops is 129 px: room for the tallest bubble (78 px) with its tail and name tag, and no more", gapUnder >= 125 && gapUnder <= 132, gapUnder);
  h.check("both figures fit on the screen", sq.y1 <= h.H && mo.y1 <= h.H && sq.x0 >= 0 && mo.x1 <= h.W, { sq, mo });
  h.check("the board is clear of the top buttons' row and on the screen", L.boardTop > 70 && L.boardBottom < sq.y0, L);
  await h.shot("two-p1-turn");

  // ---- short screens (2026-12-23): nobody is drawn smaller than on the live game (120 there, whatever the height), and nothing is shrunk to make
  // the room. The rack keeps the size it had and moves up into the empty strip under SKIP's row; the opening words go over their heads.
  const LIVE_FIG = 120, COLS = 7, ROWS = 6;
  h.check("on a tall phone (390x844) Squatch and Mops are 120 or more, the live game's size", L.fig >= LIVE_FIG, L.fig);
  for (const [w, hh] of [[390, 740], [390, 700], [390, 667], [390, 640], [390, 600], [375, 667], [360, 640], [320, 568], [390, 520]]) {
    await page.setViewport({ width: w, height: hh, deviceScaleFactor: 1 });
    await h.sleep(300);
    const m = await page.evaluate(async () => {
      // what the page really draws: the size handed to each figure's drawing and the opening words, over a few frames
      const got = {}, words = [], keep = { drawSquatch: window.drawSquatch, drawMops: window.drawMops }, ft = CanvasRenderingContext2D.prototype.fillText;
      for (const n in keep) window[n] = function (c, x, y, size) { got[n] = size; return keep[n].apply(this, arguments); };
      CanvasRenderingContext2D.prototype.fillText = function (t, x, y) { if (/Get four|in a row/.test(String(t)) && this.canvas.isConnected) words.push({ t: String(t), x, y, w: this.measureText(String(t)).width }); return ft.apply(this, arguments); };
      await new Promise((ok) => { let i = 0; const f = () => (++i < 4 ? requestAnimationFrame(f) : ok()); requestAnimationFrame(f); });
      for (const n in keep) window[n] = keep[n];
      CanvasRenderingContext2D.prototype.fillText = ft;
      const l = window.__game._layout(), r = window.__game._controls();
      // where each figure's ink reaches from the point it is drawn at (its own drawing, on a spare canvas, at this size)
      const ink = (fn) => { const cv = document.createElement("canvas"); cv.width = 700; cv.height = 700; const c = cv.getContext("2d"); fn(c, 350, 450, l.fig, "idle"); const d = c.getImageData(0, 0, 700, 700).data; let x0 = 700, x1 = 0, y0 = 700, y1 = 0; for (let y = 0; y < 700; y++) for (let x = 0; x < 700; x++) if (d[(y * 700 + x) * 4 + 3] > 20) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } return { l: 350 - x0, r: x1 - 350, up: 450 - y0, down: y1 - 450 }; };
      return { got, words, k: r.k, buttons: r.controls.filter((c) => c.id === "skip" || c.id === "help"), sq: ink(drawSquatch), mo: ink(drawMops),
        l: { fig: l.fig, cell: l.cell, by: l.by, bh: l.bh, bx: l.bx, bw: l.bw, feetY: l.feetY, sqX: l.sqX, moX: l.moX, nameY: l.nameY, bannerUp: l.bannerUp, two: l.two } };
    });
    const at = `2 PLAYERS ${w}x${hh}`, l = m.l;
    h.check(`${at}: Squatch and Mops are drawn at 120 or more, the live game's size (not scaled down either)`, l.two && m.got.drawSquatch >= LIVE_FIG && m.got.drawMops >= LIVE_FIG && l.fig >= LIVE_FIG && m.k === 1, { got: m.got, fig: l.fig, k: m.k });
    // the rack as it was before the figures were kept at 120 (figures at 17% of the height, the rack from 84 px down)
    const was = Math.min((w - 16) / (COLS + 0.56), 110, (hh - 52 - Math.min(140, Math.max(84, hh * 0.17)) * 1.17 - 129 - 84) / (ROWS + 0.56 + 0.62));
    if (hh >= 600) h.check(`${at}: the rack is as big as it was (nothing was shrunk to make room for them)`, l.cell >= was - 0.2, { cell: l.cell, was });
    else h.check(`${at}: on this very short screen the rack gives up at most 3 px a hole`, l.cell >= was - 3, { cell: l.cell, was });
    const row = Math.max(...m.buttons.map((b) => b.y + b.h));
    h.check(`${at}: the drop row over the rack is clear of SKIP's row, and the rack is on the screen`, m.buttons.length === 2 && l.by - l.cell * 0.62 >= row + 6 && l.bx >= 0 && l.bx + l.bw <= w, { row, top: l.by - l.cell * 0.62, bx: l.bx, bw: l.bw });
    const gap = l.feetY - l.fig * 1.17 - (l.by + l.bh);
    h.check(`${at}: the gap under the rack is still 129 px, the room Mops's tallest bubble needs`, gap >= 125 && gap <= 132, gap);
    const sqR = Math.max(l.sqX + m.sq.r, l.sqX + l.fig * 0.5 * 0.78 + Math.max(14, l.fig * 0.12)); // (his disc chip sits at his right hand)
    h.check(`${at}: both are whole on the screen, apart from each other, with their names on the floor band`, l.sqX - m.sq.l >= 0 && l.moX + m.mo.r <= w && sqR < l.moX - m.mo.l && l.feetY + Math.max(m.sq.down, m.mo.down) <= hh && l.nameY + 8 <= hh, { sq: m.sq, mo: m.mo, l });
    if (hh < 706) {
      const t = m.words.find((q) => q.t === "Get four in a row!"), heads = l.feetY - Math.max(m.sq.up, m.mo.up);
      h.check(`${at}: the opening words are on one line over their heads, touching neither of them nor the rack`, !!t && m.words.every((q) => q.t === t.t) && Math.abs(t.y - l.bannerUp) < 0.5 && t.y + 13 <= heads - 2 && t.y - 13 >= l.by + l.bh + 10 && t.x - t.w / 2 - 3 >= 0 && t.x + t.w / 2 + 3 <= w, { words: m.words, heads, bottom: l.by + l.bh });
    }
  }
  await page.setViewport({ width: h.W, height: h.H, deviceScaleFactor: 1 });
  await h.sleep(300);

  // player 1 drops in column 3 (tap at the column on the screen); a tap outside the board does nothing
  await h.tap(L.moX, L.feetY - 40); await h.sleep(150);
  h.check("a tap off the board (on Mops, below it) drops nothing", (await st()).board.every((x) => x === 0));
  await drop(3);
  h.check("player 1's tap drops a red paw disc in column 3", await h.until(() => window.__game.getState().board[3] === 1));
  h.check("then it is player 2's turn", await h.until(() => { const g = window.__game.getState(); return !g.busy && g.turn === 2; }, 4000));
  s = await oneSide("2 PLAYER, player 2's turn", ["disc-3"]);
  const d3 = byId(s, "disc-3"), st3 = await st();
  h.check("Squatch's disc is upright and sits in column 3, bottom row", d3 && d3.rot === 0 && Math.abs(d3.x - st3.cols[3]) < 3, d3);
  await h.shot("two-p2-turn");
  await drop(4);
  h.check("player 2's tap drops a blue horn disc in column 4", await h.until(() => window.__game.getState().board[4] === 2));
  await settle();
  s = await oneSide("2 PLAYER, player 1's turn again", ["disc-4"]);
  const d4 = byId(s, "disc-4");
  h.check("Mops's disc is upright and sits in column 4", d4 && d4.rot === 0 && Math.abs(d4.x - st3.cols[4]) < 3, d4);
  // Squatch stacks column 3 (rows 0..3), Mops stacks column 4: Squatch wins with four in column 3
  for (const c of [3, 4, 3, 4, 3]) { await drop(c); await settle(); await h.sleep(60); }
  h.check("Squatch's four in a column ends the game", await h.until(() => window.__game.getState().result === "S", 4000), await st());
  h.check("the end card comes up", await h.until(() => window.__game.getState().screen === "over", 4000));
  await h.sleep(400);
  s = await h.seats();
  const res = s.items.filter((i) => i.id === "result");
  h.check("the end card shows the result once, upright", res.length === 1 && res[0].rot === 0, res);
  h.check("on the end card every recorded item still has rot 0", s.items.every((i) => i.rot === 0), s.items.filter((i) => i.rot !== 0));
  await h.shot("two-end");
  await press("again");
  h.check("PLAY AGAIN (shared, in the middle) starts a new game", await h.until(() => { const g = window.__game.getState(); return g.screen === "play" && g.board.every((x) => x === 0); }, 3000));
}
