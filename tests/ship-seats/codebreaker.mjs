// Code Breaker. Hidden-information game: the code maker sets a secret code behind a "look away" screen, then the phone is
// handed over ("PASS TO ..."). Face-to-face does not suit it (the screen must be handed over to keep the code secret),
// so 2 PLAYER stays pass-the-phone and nothing is turned. The test plays a turn for each side and asserts that no item
// is ever reported turned 180 (the page reports nothing per-seat, which is also fine).
export async function run(h) {
  const { page } = h;
  const S = () => page.evaluate(() => { const s = window.__game._S; return { screen: s.screen, mode: s.mode, step: s.hideStep, cracker: s.cracker, rows: s.rows.length, cur: s.cur.length, set: s.setCode.length, done: s.done, buttons: s.buttons.map((b) => ({ id: b.id, x: b.x, y: b.y, w: b.w, h: b.h })) }; });
  const press = async (id, timeout = 6000) => {
    let b = null;
    const t0 = Date.now();
    while (Date.now() - t0 < timeout) { b = (await S()).buttons.find((x) => x.id === id); if (b) break; await h.sleep(60); }
    h.check(`button "${id}" is on screen`, !!b);
    if (b) await h.tap(b.x + b.w / 2, b.y + b.h / 2);
  };
  const noTurn = async (label) => {
    const s = await h.seats();
    h.check(`${label}: nothing is turned 180 (pass-the-phone, one upright view)`, !s || s.items.every((i) => i.rot === 0), s && s.items);
  };
  const fast = () => page.evaluate(() => { window.__game._S.timers = []; });
  await fast();

  // VS MOPS
  await press("mode-mops");
  h.check("VS MOPS starts", await h.until(() => window.__game._S.mode === "mops" && window.__game._S.screen !== "start"));
  await noTurn("VS MOPS");
  await h.shot("vs");

  // 2 PLAYER
  await h.reopen();
  await press("mode-two");
  h.check("2 PLAYER starts on the look-away screen", await h.until(() => window.__game._S.screen === "hide" && window.__game._S.hideStep === "look" && window.__game._S.mode === "two"));
  await noTurn("look away");
  await h.shot("two-look-away");
  await press("ready");
  h.check("the code maker's screen comes up", await h.until(() => window.__game._S.screen === "set"));
  for (const id of ["light-0", "light-1", "light-2", "light-3"]) await press(id);
  h.check("the code maker's four lights landed", (await S()).set === 4, await S());
  await noTurn("set code");
  await h.shot("two-set-code");
  await press("lock");
  h.check("locking hands the phone over (PASS TO ...)", await h.until(() => window.__game._S.screen === "hide" && window.__game._S.hideStep === "pass"));
  await noTurn("pass");
  await h.shot("two-pass");
  await press("ready");
  h.check("the cracker's screen comes up", await h.until(() => window.__game._S.screen === "play"));
  const first = (await S()).cracker;
  for (const id of ["light-0", "light-1", "light-2", "light-3"]) await press(id);
  h.check("player 1's guess lights landed", (await S()).cur === 4);
  await press("check");
  h.check("CHECK scores the row", await h.until(() => window.__game._S.rows.length === 1, 4000));
  await noTurn("play");
  await h.shot("two-play");

  // the other side's round: force the first round over (debug), then walk the same hand-over
  await page.evaluate(() => { const s = window.__game._S; s.code = s.code.length ? s.code : [0, 1, 2, 3]; });
  await page.evaluate(() => window.__game._newGame("two", -1));
  h.check("round 2 starts on the look-away screen", await h.until(() => window.__game._S.screen === "hide" && window.__game._S.hideStep === "look"));
  await press("ready");
  for (const id of ["light-0", "light-1", "light-2", "light-3"]) await press(id);
  await press("lock");
  h.check("hand-over for the other side", await h.until(() => window.__game._S.screen === "hide" && window.__game._S.hideStep === "pass"));
  await press("ready");
  h.check("the other side's play screen", await h.until(() => window.__game._S.screen === "play" && window.__game._S.cracker === -1));
  for (const id of ["light-0", "light-1", "light-2", "light-3"]) await press(id);
  await press("check");
  h.check("the other side's CHECK scores a row", await h.until(() => window.__game._S.rows.length === 1, 4000));
  await noTurn("play, other side");
  await h.shot("two-play-other");

  // end card
  await page.evaluate(() => { const s = window.__game._S; s.result = { won: true, winner: 1, mode: "two", points: 10, s: 3, m: 4, bestS: 4, bestM: 4 }; s.screen = "end"; s.endShownAt = performance.now() - 5000; });
  await h.sleep(300);
  await noTurn("end card");
  await h.shot("two-end");
}
