// Snack Cake Mancala. Pits 0-5 and store 6 are player 1's (bottom), pits 7-12 and store 13 are player 2's (top).
// The board runs down the middle in two columns, so pit numbers belong to a seat by their turn, not by being in a half;
// the animal, the stores, the lifted-cakes count and the tap prompt sit at each player's own edge.
export async function run(h) {
  const { page } = h;
  const lay = () => page.evaluate(() => { const l = window.__game._layout(); return { R: l.R, buttons: l.buttons.map((b) => ({ label: b.label, x: b.x, y: b.y, w: b.w, h: b.h })) }; });
  const st = () => page.evaluate(() => { const g = window.__game._g; return { phase: g.phase, turn: g.turn, mode: g.mode, screen: g.screen, pits: g.pits.map((p) => p.length), hint: g.hintShown }; });
  const press = async (label) => { const b = (await lay()).buttons.find((x) => x.label === label); await h.tap(b.x + b.w / 2, b.y + b.h / 2); };
  await page.evaluate(() => { window.__game._tuning.timeScale = 0.12; });

  // VS MOPS: nothing is turned
  await press("VS MOPS");
  h.check("VS MOPS starts", await h.until(() => window.__game._g.phase === "await"));
  await h.seatRules("VS MOPS", { two: false, must: ["animal-0", "animal-1", "store-6", "store-13"] });
  await h.shot("vs");

  // 2 PLAYERS
  await h.reopen();
  await page.evaluate(() => { window.__game._tuning.timeScale = 0.12; });
  await press("2 PLAYERS");
  h.check("2 PLAYERS starts and waits for player 1", await h.until(() => window.__game._g.phase === "await" && window.__game._g.mode === "two"));
  const s = await h.seatRules("2 PLAYER, player 1's turn", { two: true, anyHalf: ["pit"], must: ["animal-0", "animal-1", "store-6", "store-13", "hint"] });
  const byId = (id) => s && s.items.find((i) => i.id === id);
  h.check("Mops stands on the top edge, turned 180", byId("animal-1") && byId("animal-1").y < 60 && byId("animal-1").rot === 180, byId("animal-1"));
  h.check("Squatch stands on the bottom edge, not turned", byId("animal-0") && byId("animal-0").y > H(h) - 60 && byId("animal-0").rot === 0, byId("animal-0"));
  h.check("player 2's store count is turned and at the top; player 1's at the bottom, upright", byId("store-13").y < H(h) / 2 && byId("store-13").rot === 180 && byId("store-6").y > H(h) / 2 && byId("store-6").rot === 0);
  h.check("the tap prompt is at player 1's edge, upright", byId("hint") && byId("hint").seat === 0 && byId("hint").y > H(h) / 2 && byId("hint").rot === 0, byId("hint"));
  await h.shot("two-p1-turn");

  // player 1 taps pit 0 (its 4 cakes end in pit 4, so the turn passes)
  let { R } = await lay();
  const mid = (r) => [r.x + r.w / 2, r.y + r.h / 2];
  await h.tap(...mid(R[0]));
  h.check("player 1's tap on pit 0 scoops it", await h.until(() => window.__game._g.pits[0].length === 0 && window.__game._g.phase === "anim", 4000));
  const handSeat = await h.seats();
  h.check("while it flies, the lifted-cakes count is player 1's (upright)", handSeat.items.some((i) => i.id === "hand" && i.seat === 0 && i.rot === 0), handSeat.items.filter((i) => i.id === "hand"));
  h.check("then it is player 2's turn", await h.until(() => window.__game._g.phase === "await" && window.__game._g.turn === 1, 15000), await st());

  await page.evaluate(() => { window.__game._g.hintShown = true; }); // (the prompt shows on the first move only; show it again for player 2)
  await h.sleep(250);
  const s2 = await h.seatRules("2 PLAYER, player 2's turn", { two: true, anyHalf: ["pit"], must: ["hint"] });
  const hint2 = s2 && s2.items.find((i) => i.id === "hint");
  h.check("the tap prompt moved to player 2's edge, turned 180", hint2 && hint2.seat === 1 && hint2.y < H(h) / 2 && hint2.rot === 180, hint2);
  await h.shot("two-p2-turn");

  // player 2 taps pit 12 (top of the left column); a tap on one of player 1's pits does nothing
  ({ R } = await lay());
  const before = (await st()).pits.slice();
  await h.tap(...mid(R[1]));
  await h.sleep(300);
  h.check("a tap on player 1's pit during player 2's turn does nothing", (await st()).pits[1] === before[1] && (await st()).phase === "await");
  await h.tap(...mid(R[12]));
  h.check("player 2's tap on pit 12 scoops it", await h.until(() => window.__game._g.pits[12].length === 0 && window.__game._g.phase === "anim", 4000));
  const hand2 = await h.seats();
  h.check("while it flies, the lifted-cakes count is player 2's (turned 180)", hand2.items.some((i) => i.id === "hand" && i.seat === 1 && i.rot === 180), hand2.items.filter((i) => i.id === "hand"));
  h.check("then it is player 1's turn again", await h.until(() => window.__game._g.phase === "await" && window.__game._g.turn === 0, 15000), await st());

  // the end card: both results turned for their player
  await page.evaluate(() => { const g = window.__game._g; g.result = { sq: 30, mo: 18, winner: 0 }; g.phase = "over"; g.screen = "over"; });
  await h.sleep(250);
  const e = await h.seats();
  const res = e.items.filter((i) => i.id === "result");
  h.check("the end card shows a result at each edge: player 1's upright at the bottom, player 2's turned at the top", res.length === 2 && res.some((i) => i.seat === 1 && i.rot === 180 && i.y < H(h) / 2) && res.some((i) => i.seat === 0 && i.rot === 0 && i.y > H(h) / 2), res);
  await h.shot("two-end");
}
function H(h) { return h.H; }
