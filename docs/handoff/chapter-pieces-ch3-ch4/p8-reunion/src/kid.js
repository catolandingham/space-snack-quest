/* =====================================================================
   A PRETEND KID: plays the rules the way a first-time 11-year-old might, for the win-rate test and the page's auto-play hook.
   profile: { know: [p for guide, call, none] chance he remembers a move right, perStep: that drops this much per move over 3,
   sigma: ms of timing wobble, bias: ms late, lapse: chance a move is just forgotten, extra: chance of a stray tap per move, mash: true = random taps }
   ===================================================================== */
const RD_KIDS = {
  typical: { know: [0.97, 0.90, 0.80], perStep: 0.030, sigma: 62, bias: 12, lapse: 0.03, extra: 0.04 },
  sharp:   { know: [1, 0.97, 0.93], perStep: 0.012, sigma: 40, bias: 5, lapse: 0.01, extra: 0.01 },
  rough:   { know: [0.9, 0.78, 0.62], perStep: 0.04, sigma: 95, bias: 25, lapse: 0.08, extra: 0.08 },
  masher:  { mash: true },
  idle:    { idle: true },
};
const RD_SHOW = { guide: 0, call: 1, none: 2 };
function rdGauss(rnd) { let u = 0, v = 0; while (!u) u = rnd(); while (!v) v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
// returns a function kid(dt) to call every step before core.update; it taps through `tap(move, time)`.
function rdMakeKid(core, T, rnd, prof, tapFn) {
  const S = core.S, planned = new Map();
  let mashNext = 0;
  return function kid(dt) {
    if (S.phase !== "play" || prof.idle) return;
    const dn = T.dances[S.d];
    if (prof.mash) { if (S.t >= mashNext) { tapFn(RD_MOVES[Math.floor(rnd() * 4)], S.t); mashNext = S.t + 0.35 + rnd() * 0.3; } return; }
    for (const r of S.rounds) for (const st of r.steps) {
      const key = S.d + ":" + r.i + ":" + st.slot;
      if (!planned.has(key) && S.t >= st.callAt) { // he sees the move when it is danced; decide now what he will do in his turn
        const nSteps = r.steps.length, pk = Math.max(0.2, prof.know[RD_SHOW[dn.show]] - prof.perStep * Math.max(0, nSteps - 3));
        const knows = rnd() < pk;
        const mv = knows ? st.move : RD_MOVES[Math.floor(rnd() * 4)];
        const lapse = rnd() < prof.lapse;
        planned.set(key, { when: st.at + (prof.bias + rdGauss(rnd) * prof.sigma) / 1000, mv, lapse, extra: rnd() < prof.extra, done: false });
      }
      const p = planned.get(key);
      if (p && !p.done && S.t >= p.when) { p.done = true; if (!p.lapse) tapFn(p.mv, p.when); if (p.extra) tapFn(RD_MOVES[Math.floor(rnd() * 4)], p.when + 0.21 + rnd() * 0.1); }
    }
  };
}
