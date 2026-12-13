// Grok's secret handshake page (side-games/handshake.html), opened by a double tap on Mops at a goodbye. The game opens it as
// ?embed=1&move=N: the only buttons are the three line buttons (#pick) that come up after the player copies the move. Opened on its own
// the page also has its top menu (12 moves, Next morning, Forever). Both are read from the page (getBoundingClientRect, screen px).
export const url = "/side-games/handshake.html?embed=1&move=4";
export const ready = () => !!window.HS && !!document.getElementById("stage");
export async function controls(page) {
  return page.evaluate(() => {
    const out = [];
    const add = (id, el) => { const r = el.getBoundingClientRect(); if (r.width > 0 && r.height > 0) out.push({ id, x: r.left, y: r.top, w: r.width, h: r.height }); };
    const menu = document.getElementById("menu"), pick = document.getElementById("pick");
    if (getComputedStyle(menu).display !== "none") [...menu.querySelectorAll("button")].forEach((b, i) => add(b.id || "menu-" + (i + 1), b));
    if (getComputedStyle(pick).display !== "none") [...pick.querySelectorAll("button")].forEach((b, i) => add("pick-" + i, b));
    return { k: window.FIT ? window.FIT.last.k : 1, ox: 0, oy: 0, controls: out };
  });
}
export async function run(h) {
  const { page } = h;
  // the game's own way in: move 4 plays, the copy turn is passed (the test stands in for the finger), and the three lines come up
  await page.evaluate(() => { window.copyTurn = async () => true; });
  await h.until(() => window.HS.state.phase === "pick", 25000);
  await h.checkpoint("pick the line (opened by the game)", { need: ["pick-0", "pick-1", "pick-2"], settle: 120 });
  // every move's own three lines (the longest words wrap to two lines), shown one after another
  const moves = await page.evaluate(() => Object.keys(PICK).map(Number));
  for (const n of moves) {
    await page.evaluate((n) => { hidePick(); window.copyTurn = async () => false; pickOnce(n).catch(() => {}); }, n);
    await h.checkpoint(`pick the line, move ${n}`, { need: ["pick-0", "pick-1", "pick-2"], settle: 60 });
  }
  await page.evaluate(() => { hidePick(); runId++; });
  // the page opened on its own: the top menu
  const o = new URL(page.url());
  await page.goto(`${o.origin}/side-games/handshake.html${o.search.includes("fit=off") ? "?fit=off" : ""}`, { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => !!window.HS, { timeout: 10000 });
  await h.checkpoint("the page on its own: the move menu", { need: ["morning", "forever", "menu-1", "menu-12"], settle: 400 });
}
