/**
 * The hall alarm (Chapter 1), moved out of src/game/40-ch4.js when that file was retired (Chapter 4 is all pieces now).
 * It was never Chapter 4's: a bot that sees Squatch runs to the alarm and Squatch has until the end of the run to hide
 * (hidden for 2 seconds: "They lost you."; not hidden when time runs out: the one capture rule, src/game/25-capture.js),
 * and a bot that catches the ball or him standing in its cone says "FUR DETECTED!" and shoves him back (the fur alarm).
 * The code is the old code, line for line; only the names are plain words now. The older program hands over what it
 * needs once (`deps`: its own state objects and drawing and walking functions) and keeps the same short names for the
 * results (src/game/90-input-shell.js).
 *   FV            the alarm's state (window.__ss.hallAlarm)
 *   start         a bot sighting starts the alarm run (window.__ss.hallAlarmStart)
 *   tick          the alarm run, every frame
 *   noticeTick    the bots' look for Squatch, every frame
 *   furAlarm      "FUR DETECTED!": the shove, and the alarm run
 *   sees          a bot's light is on and it can look
 *   angle         which way a bot's cone points
 *   shake, bang   the bot's shake and "!" when the fur alarm goes off
 */
export function createHallAlarm(deps) {
  const { B, D, Dt, R0, ballNoticeReset, ballOrStand, capture, g, kV, le, lostYou, mV, n, p, sn, vt, w, x, yo } = deps;
  let FV = { on: !1, bot: null, hx: 0, hy: 0, pulled: -1, hideT: 0, chip: "", scene: "" };
  // The hall alarm (Chapter 1): a bot runs to the alarm, then Squatch has until the end of the run to hide.
  // Hidden for 2 seconds: "They lost you." Not hidden when time runs out: the one capture rule (25-capture.js).
  function start(l, why) {
    FV.on ||
      !n.ctrl ||
      n.T < (n.seeGrace || 0) ||
      (Object.assign(FV, { on: !0, bot: l, hx: l.x, hy: l.y, pulled: -1, hideT: 0, chip: n.chip, scene: n.scene, why: why || "hallbot" }),
      (n.chip = "Hide!"),
      (n.spotT = n.T),
      Dt("alarm", "", "robot sighting -> alarm run", "alarm"));
  }
  function tick(l) {
    if (!FV.on || !FV.bot) return;
    let o = FV.bot;
    if (n.scene !== FV.scene || n.room !== "hall" || (n.scene === "S4" && le.inCrate) || (!n.ctrl && p.state === "op" && n.cur)) {
      (n.chip === "Hide!" && (n.chip = FV.chip), (n.sirenT = -9), (o.x = FV.hx), (o.y = FV.hy), (FV.on = !1));
      return;
    }
    if (FV.pulled < 0) {
      mV(o, yo.x, yo.y + 40, 340, l) &&
        ((FV.pulled = n.T),
        (n.sirenT = n.T),
        D.alarm(),
        kV("pa", "WOOO-WOOO! SECURITY!"),
        Dt("alarm", "", "[alarm pulled " + (n.T - n.spotT).toFixed(2) + "s after sighting]", "alarm"));
      return;
    }
    (mV(o, FV.hx, FV.hy, 220, l),
      n.T - n.sirenT > 2.4 && (n.sirenT = n.T),
      n.sqPose === "hidden" ? (FV.hideT += l) : (FV.hideT = 0),
      (FV.hideT >= 2 || n.T - FV.pulled > 10) &&
        (Dt("alarm", "", FV.hideT >= 2 ? "alarm cooled (hid)" : "alarm caught", "alarm"),
        FV.hideT >= 2
          ? ((FV.on = !1), (n.sirenT = -9), n.chip === "Hide!" && (n.chip = FV.chip), lostYou())
          : capture(FV.why === "vent" ? "hallvent" : "hallbot")));
  }
  function furAlarm(l, o, i) {
    if ((B.freakT > n.T && (B.freakT = -9), n.T < B.freakT + 3)) return;
    ((B.freakT = n.T),
      (B.freak = { x: l, y: o }),
      D.alarm(),
      kV("bot", "FUR DETECTED! VACUUM MODE! *SHHLURP*"),
      kV("sq", "Hey! That's MY fur!"),
      n.sparks.push({ x: l - B.camX - 58, y: o - 70, t: 2.2, s: "!" }));
    let s = n.sq.x - l,
      q = n.sq.y - o,
      d = Math.hypot(s, q) || 1;
    ((n.sq.x = w(n.sq.x + (s / d) * 150, sn().x0, sn().x1)), (n.sq.y = w(n.sq.y + (q / d) * 70, sn().y0, sn().y1)), R0(n.sq), i && start(i));
  }
  function sees(l) {
    return l.light && !(n.scene === "S4" && l === B.bots[0] && !le.inCrate);
  }
  function angle(l) {
    return Math.PI / 2 + 0.85 * Math.sin(n.T * 0.8 + l.x * 0.013);
  }
  function noticeTick(dt) {
    if (!(n.room !== "hall" || !n.ctrl || n.sqPose === "hidden" || x.mops || FV.on)) {
      if (["S6", "S7", "S7b"].includes(n.scene) && n.T > (n.seeGrace || 0)) {
        for (let l of B.bots)
          if (l.on && sees(l)) {
            let o = angle(l),
              dist = Math.hypot(n.sq.x - l.x, n.sq.y - l.y),
              standing = dist < 70 || vt(n.sq.x, n.sq.y - 30, l.x, l.y - 50, o, 0.42, 210);
            if (ballOrStand("hall" + Math.round(l.x), dist, dt || 0, standing)) {
              furAlarm(l.x, l.y, l);
              return;
            }
          }
      } else ballNoticeReset("hall");
      if (n.scene === "S9" || (n.scene === "S11" && !x.doorOpen)) {
        let dist = Math.hypot(n.sq.x - x.lureBot.x, n.sq.y - x.lureBot.y);
        ballOrStand("lure", dist, dt || 0, dist < 100) && furAlarm(x.lureBot.x, x.lureBot.y, x.lureBot);
      } else ballNoticeReset("lure");
    }
  }
  function shake(l, o) {
    let i = n.T - B.freakT;
    return i > 1.2 || Math.hypot(l - B.freak.x, o - B.freak.y) > 2
      ? { x: 0, y: 0 }
      : { x: Math.sin(n.T * 60) * 4, y: -Math.abs(Math.sin(i * 9)) * 14 };
  }
  function bang(l, o) {
    n.T - B.freakT <= 1.6 && Math.hypot(l - B.freak.x, o - B.freak.y) <= 2 && g("!", l, o - 112, 36, "#e5533d", "center", 900);
  }
  return { FV, start, tick, noticeTick, furAlarm, sees, angle, shake, bang };
}
