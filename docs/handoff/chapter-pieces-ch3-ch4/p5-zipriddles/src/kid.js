/* A pretend player, for the win-rate test (and the page's test hooks). Not used in play.
   prof: know = chance he knows the answer, by level (1 easy, 2 medium, 3 hard); typeIf = chance he types a riddle he knows
   (by level); tapSpeed = seconds per typed letter; read = seconds to read; slowGuess = chance that, not knowing it, he
   keeps thinking and may run the clock out; guess = chance he can wave off one silly button before guessing. */
const ZR_KIDS = {
  typical: { know: [0.86, 0.6, 0.34], typeIf: [0.3, 0.12, 0.0], tapSpeed: 0.75, read: 4, think: [3, 9], slowGuess: 0.18, wave: 0.3, slip: 0.04 },
  sharp:   { know: [0.95, 0.8, 0.55], typeIf: [0.55, 0.3, 0.1], tapSpeed: 0.6, read: 3, think: [2, 7], slowGuess: 0.1, wave: 0.45, slip: 0.02 },
  rushed:  { know: [0.8, 0.5, 0.26], typeIf: [0.1, 0.0, 0.0], tapSpeed: 0.9, read: 2, think: [1, 4], slowGuess: 0.05, wave: 0.1, slip: 0.12 },
  slow:    { know: [0.8, 0.5, 0.26], typeIf: [0.25, 0.1, 0.0], tapSpeed: 1.0, read: 6, think: [6, 16], slowGuess: 0.4, wave: 0.2, slip: 0.04 },
};
// Returns step(dt): call it each frame BEFORE core.update. hooks (optional): { pick(i), type(word), next() } for the page's own calls.
function zrMakeKid(core, T, rnd, prof, hooks) {
  const S = core.S; hooks = hooks || {};
  const pickF = hooks.pick || core.pick, nextF = hooks.next || core.next;
  let plan = null, planFor = "", waitNext = 0;
  const gauss = () => { let u = 0, v = 0; while (!u) u = rnd(); while (!v) v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
  const rr = (a, b) => a + rnd() * (b - a);
  function makePlan() {
    const r = S.cur, L = r.lvl - 1, knows = rnd() < prof.know[L];
    const lenText = r.q.length, readT = prof.read * (lenText / 80) + 0.5;
    let at, kind, idx = -1, word = "";
    if (knows) {
      const wantType = hooks.canType !== false && core.canType(r) && rnd() < prof.typeIf[L];
      const n = zrNorm(r.a).length, typeT = readT + 1 + n * prof.tapSpeed;
      if (wantType && typeT < T.riddleSeconds - 2) { kind = "type"; at = typeT + Math.abs(gauss()) * 0.6; word = r.a; }
      else { kind = "pick"; at = readT + rr(0.5, 2.5); idx = S.choices.findIndex((c) => c.ok); }
      if (kind === "pick" && rnd() < prof.slip) idx = S.choices.findIndex((c) => !c.ok); // a finger slip
    } else {
      kind = "pick";
      const open = [0, 1, 2]; // maybe waves one silly button off
      if (rnd() < prof.wave) { const w = S.choices.map((c, i) => i).filter((i) => !S.choices[i].ok); open.splice(open.indexOf(w[Math.floor(rnd() * w.length)]), 1); }
      idx = open[Math.floor(rnd() * open.length)];
      at = readT + rr(prof.think[0], prof.think[1]);
      if (rnd() < prof.slowGuess) at = rnd() < 0.5 ? T.riddleSeconds + 5 : at + rr(8, 14); // keeps thinking (may time out)
    }
    return { kind, at, idx, word, t: 0, typed: 0 };
  }
  return function step(dt) {
    if (S.phase === "intro" || S.phase === "pre") { waitNext += dt; if (waitNext > 0.8) { waitNext = 0; nextF(); } return; }
    if (S.phase === "result") { waitNext += dt; if (waitNext > 0.8) { waitNext = 0; plan = null; nextF(); } return; }
    if (S.phase !== "ask") return;
    if (!plan || planFor !== S.q) { plan = makePlan(); planFor = S.q; }
    plan.t += dt;
    if (plan.t < plan.at) return;
    if (plan.kind === "pick") { pickF(plan.idx); return; }
    // type: toType, key in, submit
    if (hooks.type) { hooks.type(plan.word); return; }
    core.toType(); for (const ch of zrNorm(plan.word)) core.typeKey(ch); core.submit();
  };
}
