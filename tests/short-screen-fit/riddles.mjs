// Zip's Riddles: start screen, rules card, a riddle, a wrong answer, a right answer (NEXT), the echo riddle's first words, end card.
export const url = "/ship/riddles.html";
export async function run(h) {
  const { page } = h;
  const answer = (ok) => page.evaluate((ok) => "answer" + window.__game._S.choices.findIndex((c) => c.ok === ok && !c.tried), ok);
  await h.checkpoint("start screen", { need: ["play", "rules", "skip"] });
  await h.press("rules");
  await h.checkpoint("rules card", { need: ["rules-close"] });
  await h.press("rules-close");
  await h.press("play");
  await page.evaluate(() => window.__game._ask(1));
  await h.checkpoint("a riddle", { need: ["answer0", "answer1", "answer2", "skip", "help"] });
  await h.press(await answer(false));
  await h.checkpoint("a wrong answer", { need: ["skip", "help"] });
  await h.press(await answer(true));
  await h.checkpoint("a right answer", { need: ["next", "skip", "help"] });
  await page.evaluate(() => window.__game._ask(ZIP_RIDDLES.findIndex((r) => r.echo)));
  await h.checkpoint("before the echo riddle", { need: ["next", "skip", "help"] });
  await page.evaluate(() => { const S = window.__game._S; S.phase = "right"; S.n = 5; });
  await h.press("next");
  await h.checkpoint("end card", { need: ["again", "back"], settle: 700 });
}
