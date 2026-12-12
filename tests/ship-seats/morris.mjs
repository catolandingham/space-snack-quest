// Nine Men's Morris, 2 PLAYER mode: Squatch (player 1) at the bottom edge, Mops (player 2) at the top edge.
// Belongs to a player: their animal, their tray of pieces still to place (paw / hoof prints), the "MILL! TAKE ONE." sign on their turn,
// Mops's speech bubble, and the result on the end card. The board and the pieces on it are shared and stay as they are.
export async function run(h) {
  const { page } = h;
  const H = h.H;
  const btn = async (id) => (await page.evaluate(() => window.__game._buttons())).find((b) => b.id === id);
  const press = async (id) => { const b = await btn(id); await h.tap(b.x + b.w / 2, b.y + b.h / 2); };
  const st = () => page.evaluate(() => { const S = window.__game._S; return { screen: S.screen, mode: S.mode, turn: S.turn, busy: S.busy, taking: S.taking, b: S.st.b.slice(), hand: { ...S.st.hand }, taken: { ...S.taken } }; });
  const dot = (i) => page.evaluate((i) => window.__game._pt(i), i);
  const tapDot = async (i) => { const p = await dot(i); await h.tap(p.x, p.y); };
  const fast = () => page.evaluate(() => { TUNING.mopsThinkMs = 50; TUNING.moveMs = 60; TUNING.flyMs = 60; TUNING.takeMs = 60; TUNING.millFlashMs = 60; TUNING.endCardDelayMs = 100; });
  const setup = (b, turn, hand) => page.evaluate((b, turn, hand) => {
    const S = window.__game._S; S.st.b = b; S.turn = turn; S.busy = false; S.taking = false; S.sel = -1; S.anims = []; S.flash = null;
    if (hand) S.st.hand = hand;
  }, b, turn, hand);
  const empty = () => new Array(24).fill(0);
  const item = (s, id) => s && s.items.filter((i) => i.id === id);

  // VS MOPS: nothing is turned
  await fast();
  await press("mode-mops");
  h.check("VS MOPS starts", await h.until(() => window.__game._S.screen === "play"));
  await h.sleep(200);
  await h.seatRules("VS MOPS", { two: false, must: ["animal-0", "animal-1", "tray-0", "tray-1"] });
  await h.shot("vs");

  // 2 PLAYER
  await h.reopen();
  await fast();
  await press("mode-two");
  h.check("2 PLAYER starts", await h.until(() => window.__game._S.screen === "play" && window.__game._S.mode === "two"));
  await h.sleep(250);
  const s1 = await h.seatRules("2 PLAYER, player 1's turn", { two: true, anyHalf: ["bubble"], must: ["animal-0", "animal-1", "tray-0", "tray-1", "bubble"] });
  const mops = item(s1, "animal-1")[0], sq = item(s1, "animal-0")[0];
  h.check("Mops stands on the top edge, turned 180", mops && mops.y < 60 && mops.rot === 180, mops);
  h.check("Squatch stands on the bottom edge, upright", sq && sq.y > H - 60 && sq.rot === 0, sq);
  h.check("each tray is at its own player's edge (Mops's turned, Squatch's upright)", item(s1, "tray-1")[0].rot === 180 && item(s1, "tray-1")[0].y < H / 2 && item(s1, "tray-0")[0].rot === 0 && item(s1, "tray-0")[0].y > H / 2);
  const bub = item(s1, "bubble")[0];
  h.check("Mops's speech bubble is Mops's and turned 180 (drawn about the middle of the screen, so it reports the middle; the picture shows where it sits)", bub && bub.seat === 1 && bub.rot === 180, bub);
  const L = await page.evaluate(() => { const l = window.__game._L(); return { skip: l.skip, by: l.by, bs: l.bs, trayM: l.trayM }; });
  await h.shot("two-p1-turn");

  // player 1 (Squatch) taps dot 0: a piece lands there and the turn passes
  const t0 = await st();
  h.check("it starts with Squatch to act", t0.turn === 1 && !t0.busy, t0);
  // a tap on Mops's tray does nothing
  await h.tap(L.trayM.x + 30, L.trayM.y + L.trayM.h / 2); await h.sleep(150);
  h.check("a tap on Mops's tray does nothing", JSON.stringify((await st()).b) === JSON.stringify(t0.b));
  await tapDot(0);
  h.check("player 1's tap on dot 0 puts a Squatch piece there", await h.until(() => window.__game._S.st.b[0] === 1, 3000), (await st()).b);
  h.check("then it is Mops's turn", await h.until(() => window.__game._S.turn === -1 && !window.__game._S.busy, 4000), await st());
  await h.sleep(150);
  const s2 = await h.seatRules("2 PLAYER, player 2's turn", { two: true, anyHalf: ["bubble"], must: ["animal-0", "animal-1", "tray-0", "tray-1"] });
  h.check("Squatch's tray shows one piece fewer, still at the bottom, upright", (await st()).hand[1] === 8 && item(s2, "tray-0")[0].rot === 0 && item(s2, "tray-0")[0].y > H / 2);
  await h.shot("two-p2-turn");
  // a tap on Squatch's occupied dot does nothing for Mops; a tap on an empty dot places a Mops piece
  await tapDot(0); await h.sleep(150);
  h.check("player 2's tap on Squatch's piece changes nothing", (await st()).b[0] === 1 && (await st()).turn === -1);
  await tapDot(23);
  h.check("player 2's tap on dot 23 puts a Mops piece there", await h.until(() => window.__game._S.st.b[23] === -1, 3000), (await st()).b);
  h.check("then it is Squatch's turn again", await h.until(() => window.__game._S.turn === 1 && !window.__game._S.busy, 4000), await st());

  // Mops makes a mill: his "MILL! TAKE ONE." sign shows at his edge, turned; a tap on a Squatch piece takes it
  let b = empty(); b[0] = -1; b[1] = -1; b[9] = 1; b[10] = 1; b[21] = 1;
  await setup(b, -1, { 1: 5, "-1": 7 });
  await tapDot(2);
  h.check("Mops's mill: he is to take a piece", await h.until(() => window.__game._S.taking === true && window.__game._S.turn === -1, 3000), await st());
  await h.sleep(250);
  const s3 = await h.seats();
  const chipTop = item(s3, "chip");
  h.check("the take sign is at Mops's edge: turned 180, top half", chipTop.length === 1 && chipTop[0].seat === 1 && chipTop[0].rot === 180 && chipTop[0].y < H / 2, chipTop);
  const chipBox = chipTop[0];
  h.check("the sign sits clear of SKIP and the board", chipBox && chipBox.y - 26 > L.skip.y + L.skip.h && chipBox.y + 26 < L.trayM.y, { chipBox, skip: L.skip, tray: L.trayM });
  await h.shot("two-p2-mill");
  await tapDot(1); await h.sleep(150);
  h.check("tapping his own piece does not take it", (await st()).taking === true);
  await tapDot(21);
  h.check("Mops's tap takes Squatch's piece", await h.until(() => window.__game._S.st.b[21] === 0, 3000), (await st()).b);
  h.check("then it is Squatch's turn", await h.until(() => window.__game._S.turn === 1 && !window.__game._S.busy, 4000), await st());

  // Squatch makes a mill: the sign is at the bottom, upright
  b = empty(); b[9] = 1; b[10] = 1; b[2] = -1; b[23] = -1; b[5] = -1;
  await setup(b, 1, { 1: 5, "-1": 5 });
  await tapDot(11);
  h.check("Squatch's mill: he is to take a piece", await h.until(() => window.__game._S.taking === true && window.__game._S.turn === 1, 3000), await st());
  await h.sleep(250);
  const s4 = await h.seats();
  const chipBot = item(s4, "chip");
  h.check("the take sign is at Squatch's edge: upright, bottom half", chipBot.length === 1 && chipBot[0].seat === 0 && chipBot[0].rot === 0 && chipBot[0].y > H / 2, chipBot);
  await h.shot("two-p1-mill");
  await tapDot(2);
  h.check("Squatch's tap takes Mops's piece", await h.until(() => window.__game._S.st.b[2] === 0, 3000), (await st()).b);

  // the end card: each result at its own edge, buttons in the middle
  await page.evaluate(() => {
    const S = window.__game._S;
    S.result = { winner: 1, won: true, mode: "two", why: "pieces", points: 100 };
    S.bubble = { text: "You got me. Good game, kiddo.", until: Infinity, at: 0, prio: 9 };
    S.screen = "end"; S.endShownAt = -1e9; S.busy = true; S.sMood = "cheer"; S.mMood = "bow"; S.sMoodUntil = Infinity; S.mMoodUntil = Infinity;
  });
  await h.sleep(300);
  const e = await h.seats();
  const res = item(e, "result");
  h.check("the end card shows a result at each edge: Mops's turned at the top, Squatch's upright at the bottom", res.length === 2 && res.some((i) => i.seat === 1 && i.rot === 180 && i.y < H / 2) && res.some((i) => i.seat === 0 && i.rot === 0 && i.y > H / 2), res);
  const bs = await page.evaluate(() => window.__game._buttons());
  const again = bs.find((x) => x.id === "again"), back = bs.find((x) => x.id === "back"), sw = bs.find((x) => x.id === "switch");
  const topY = Math.min(...res.map((i) => i.y)), botY = Math.max(...res.map((i) => i.y));
  h.check("the three buttons sit between the two results", [again, sw, back].every((x) => x && x.y > topY && x.y + x.h < botY), { bs, topY, botY });
  await h.shot("two-end");
  await h.tap(again.x + again.w / 2, again.y + again.h / 2);
  h.check("PLAY AGAIN starts a new 2 PLAYER game, the loser (Mops) first", await h.until(() => window.__game._S.screen === "play" && window.__game._S.mode === "two" && window.__game._S.turn === -1, 3000), await st());
}
