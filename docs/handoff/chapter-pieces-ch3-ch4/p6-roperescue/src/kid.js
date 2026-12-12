/* A pretend player, for the win-rate test (and the page's test hooks). Not used in play.
   prof: reaction = how late his picture of Mops is (s); noise = how far off he judges Mops's spot (field units);
   lead = how well he aims ahead of Mops (0 none, 1 perfect); hesitate = chance each look that he waits instead of acting;
   pump = chance each look that he pushes the right way on the rope; every = how often he looks (s); firstDelay = time to read the
   screen before his first move; keyNoise = how wobbly his finger is (0 steady); sloppyRelease = chance he lets go too early or late (shows up as a miss). */
const RR_KIDS = {
  typical: { reaction: 0.5, noise: 26, lead: 0.45, hesitate: 0.3, pump: 0.7, every: 0.24, firstDelay: 1.6, sloppyRelease: 0.45, wrongRope: 0.15, keyNoise: 0.35 },
  careful: { reaction: 0.25, noise: 12, lead: 0.75, hesitate: 0.12, pump: 0.9, every: 0.14, firstDelay: 1.0, sloppyRelease: 0.2, wrongRope: 0.05, keyNoise: 0.15 },
  rushed:  { reaction: 0.7, noise: 40, lead: 0.25, hesitate: 0.45, pump: 0.55, every: 0.3, firstDelay: 2.2, sloppyRelease: 0.65, wrongRope: 0.3, keyNoise: 0.5 },
};
function rrMakeKid(core, T, rnd, prof, hooks) {
  const S = core.S;
  const leapTo = (hooks && hooks.leap) || core.leap, letGo = (hooks && hooks.letGo) || core.letGo;
  const gauss = () => { let u = 0, v = 0; while (!u) u = rnd(); while (!v) v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
  let acc = 0, bias = { x: gauss() * prof.noise * 0.5, y: gauss() * prof.noise * 0.5 }, keys = { dx: 0, dy: 0 }, groundSince = 0, releaseWait = 0;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const wob = (v) => (S.sq.mode === 'ground' ? 0 : clamp(v + gauss() * (prof.keyNoise || 0) * 0.5, -1, 1));
  function perceived() {
    const past = core.mopsAt(Math.max(0, S.t - prof.reaction)), m = S.mops;
    const v = { x: m.vx || 0, y: m.vy || 0 };
    const lead = prof.lead * (prof.reaction + 0.9);
    return { x: past.x + (v.x) * lead + bias.x + gauss() * prof.noise * 0.4, y: past.y + v.y * lead + bias.y + gauss() * prof.noise * 0.4 };
  }
  return function kid(dt) {
    if (S.phase !== "play") return;
    const q = S.sq;
    acc += dt; if (acc < prof.every) { core.setKeys(wob(keys.dx), wob(keys.dy)); return; } acc = 0;
    if (q.mode === "ground") {
      groundSince += prof.every; if (groundSince < (S.stats.leaps ? 0.5 : prof.firstDelay)) return;
      groundSince = 0;
      const P = perceived(); let best = 0, bd = 1e9; for (const r of core.ropes) { const d = Math.abs(r.ax - P.x); if (d < bd) { bd = d; best = r.i; } }
      if (rnd() < prof.wrongRope) best = Math.floor(rnd() * core.ropes.length);
      leapTo(best); keys = { dx: 0, dy: 0 }; return;
    }
    groundSince = 0;
    if (rnd() < prof.hesitate) return;                       // a look where he does nothing new
    const P = perceived();
    if (q.mode === "fly") {
      keys = { dx: clamp((P.x - q.x) / 80, -0.6, 0.6), dy: 0 }; core.setKeys(keys.dx, 0); return;
    }
    const r = core.ropes[q.rope], ax = r.ax, ay = r.ay;
    const D = Math.hypot(P.x - ax, P.y - ay), th = Math.atan2(P.x - ax, P.y - ay);
    let dx = 0, dy = 0;
    // length: climb to where Mops is (his distance from the rail)
    const want = clamp(D, T.minRope, r.len);
    dy = q.r > want + 8 ? 1 : q.r < want - 8 ? -1 : 0;
    // swing: build the swing toward Mops's side, in time with the rope
    const reach = Math.abs(th) > Math.abs(q.th) - 0.1;
    if (reach) { dx = Math.abs(q.om) < 0.04 ? Math.sign(th || 1) : Math.sign(q.om); if (rnd() > prof.pump) dx = -dx; }
    else dx = 0;
    keys = { dx, dy }; core.setKeys(wob(dx), wob(dy));
    // let go when the path would catch Mops, or would reach a rope that is nearer to him
    if (releaseWait > 0) { releaseWait -= prof.every; return; }
    const pred = core.predictRelease(2.4, (t) => { const m = core.mopsAt(t); return { x: m.x + bias.x * 0.5, y: m.y + bias.y * 0.5 }; });
    let go = false;
    if (pred.kind === "catch") go = true;
    else if (pred.kind === "rope" && pred.rope !== q.rope) { const here = Math.abs(core.ropes[q.rope].ax - P.x), there = Math.abs(core.ropes[pred.rope].ax - P.x); go = there < here - 50 && Math.abs(th) > Math.abs(q.th) * 0.9 && Math.abs(th) > 0.9; }
    if (go && rnd() > prof.sloppyRelease * 0.5) { letGo(); keys = { dx: 0, dy: 0 }; core.setKeys(0, 0); releaseWait = 0.4; }
  };
}
