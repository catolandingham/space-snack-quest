/**
 * The catch bot the Otis tap tests share (it runs inside the page, as the run's own `drive` hook): it dodges what
 * comes, falls into the third gap, hops in Otis's room when it waits, and steers to the treats in the chase. It never
 * jumps at Otis and never taps him: the tests do that themselves.
 */
export const OTIS_BOT = `function (s) {
  if (s.phase === "room") {
    window.__roomPulse = ((window.__roomPulse || 0) + 1) % 8;
    return { jump: s.otis.roomWait && window.__roomPulse < 4 };
  }
  if (s.phase !== "play") return {};
  var duck = false, jump = false, left = false, right = false;
  var a = s.act, o = s.otis || {};
  window.__pulse = ((window.__pulse || 0) + 1) % 16;
  if (a) {
    if (a.kind === "turn") {
      if (window.__pulse === 1 && a.ahead < 130) { if (a.lane < 0) left = true; else right = true; }
    } else if (a.kind === "high" || a.kind === "duct" || a.kind === "swing") duck = true;
    else if (a.kind === "drop" || a.kind === "block") {
      if (window.__pulse === 1) { if (s.lane < a.lane) right = true; else if (s.lane > a.lane) left = true; }
    } else if (a.kind === "gap" && !o.stage) jump = false;
    else jump = !(s.perch > 0) || window.__pulse % 4 < 2;
  }
  if (o.stage === "chase" && !(a && a.ahead < 140 && a.kind !== "gap")) {
    if (o.treatLane != null && window.__pulse === 5) { if (s.lane < o.treatLane) right = true; else if (s.lane > o.treatLane) left = true; }
  }
  var bot = window.__otisBot;
  if (bot && o.stage === "chase") bot.onChase && bot.onChase(s);
  return { jump: jump, duck: duck, left: left, right: right };
}`;
