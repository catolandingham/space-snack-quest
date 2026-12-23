// Chapter 2's gas stop, diner and kitchen, plus the sight cones, security and section restart every chapter uses. This block lived in 20-ch2.js until that file was removed. The lot, the dishes, the note, the bell and the ride are modules. This is the world they return to.
    let we = { x: 540, y: 420 },
      ht = { x: 690, y: 480 },
      Sa = { x: 85, y: 410 },
      po = { x: 300, y: 400 },
      C0 = { x: 820, y: 250 },
      _e = { x: 190, y: 560 },
      TA = { x: 700, y: 575 },
      KV = { x: 480, y: 430 },
      Hn = { x: 800, y: 430 },
      la = { x: 912, y: 430 },
      xe = { x: 170, y: 540 },
      Ln = { x: 880, y: 560 },
      xt = { x: 690, y: 190 },
      Ul = { x: 480, y: 430 },
      Dl = { x: 360, y: 430 },
      Ma = { x: 240, y: 430 },
      oa = { x: 130, y: 430 },
      B0 = { x: 720, y: 430 },
      Cl = { x: 880, y: 460 },
      mf = { x: 90, y: 560 },
      ch2 = {
        phase: "",
        caught: 0,
        start: 0,
        rust: { x: 450, f: -1, pause: 0, alert: 0, chase: !1, nap: !1 },
        done: 0,
        held: -1,
        scrub: 0,
        peekT: 0,
        peek: 0,
        warn: 0,
        jar: 0,
        reg: 0,
        has: "",
        bots: [],
        botsIn: !1,
        argueT: 0,
        out: -1,
        outT: 0,
        sqBowl: "",
        rustBowl: !1,
        flipFrame: !1,
        flipCard: !1,
        cloche: !1,
        hose: !1,
        fuel: !1,
        timer: 0,
        tv: !1,
        greasy: !1,
        mopN: 0,
      };
    function SA() {
      Object.assign(ch2, {
        phase: "",
        caught: 0,
        start: n.stars,
        rust: { x: 450, f: -1, pause: 0, alert: 0, chase: !1, nap: !1 },
        done: 0,
        held: -1,
        scrub: 0,
        peekT: 0,
        peek: 0,
        warn: 0,
        jar: 0,
        reg: 0,
        has: "",
        bots: [],
        botsIn: !1,
        argueT: 0,
        out: -1,
        outT: 0,
        sqBowl: "",
        rustBowl: !1,
        flipFrame: !1,
        flipCard: !1,
        cloche: !1,
        hose: !1,
        fuel: !1,
        timer: 0,
        tv: !1,
        greasy: !1,
        mopN: 0,
      });
    }
    function vt(l, o, i, s, q, d, A) {
      let T = l - i,
        R = o - s,
        P = Math.hypot(T, R);
      if (P > A || P < 1) return !1;
      let _ = Math.atan2(R, T) - q;
      for (; _ > Math.PI;) _ -= 2 * Math.PI;
      for (; _ < -Math.PI;) _ += 2 * Math.PI;
      return Math.abs(_) < d && _h(i, s, l, o);
    }
    function _h(l, o, i, s) {
      for (let q of ih()) {
        if (q.person) continue; // a guest's feet don't hide anyone
        let d = q.y0 - 90,
          ub = q.y1 + (n.room === "gas" ? 72 : 0);
        if (l > q.x0 && l < q.x1 && o > q.y0 && o < q.y1) continue;
        for (let A = 1; A < 16; A++) {
          let T = A / 16,
            R = l + (i - l) * T,
            P = o + (s - o) * T;
          if (R > q.x0 && R < q.x1 && P > d && P < ub) return !1;
        }
      }
      return !0;
    }
    function bf(l, o, i = "bot") {
      (n.sparks.push({ x: (n.room === "hall" ? l - B.camX : l) - 58, y: o - 70, t: 2.2, s: "!" }), kV(i, "FUR DETECTED!"), D.alarm());
    }
    function ch2InCone(eye, ox, oy, a, half, len) { return vt(n.sq.x, n.sq.y - eye, ox, oy, a, half, len); }
    // Chapter 2 only. Other chapters keep the colours in Fh and seenCone. Yellow when ch2InCone says he is in it.
    function ch2ConeLook(l, o, i, s, q, eye) {
      if ((eye = eye || 40) && ((n.scene || "")[0] !== "G" || !(window.SSQ && window.SSQ.paintSightCone))) return !1;
      let seen = !sqAway() && n.sqPose !== "hidden" && n.sqPose !== "ball" && n.sq.x > -100 && ch2InCone(eye, l, o, i, s, q);
      return (window.SSQ.paintSightCone(e, seen, window.SSQ.coneDist(n.sq.x, n.sq.y - eye, l, o, i, s, q)), !0);
    }
    function Fh(l, o, i, s, q, d, A) {
      (e.beginPath(),
        e.moveTo(l, o),
        e.arc(l, o, q, i - s, i + s),
        e.closePath(),
        ch2ConeLook(l, o, i, s, q) ||
          (d === "sec"
            ? ((e.fillStyle = A ? "rgba(229,40,30,.40)" : "rgba(229,83,61,.32)"),
              e.fill(),
              (e.strokeStyle = "rgba(170,30,20,.85)"),
              (e.lineWidth = 2.5),
              e.stroke())
            : ((e.fillStyle = A ? "rgba(229,83,61,.20)" : "rgba(130,160,255,.13)"),
              e.fill(),
              e.setLineDash([3, 6]),
              (e.strokeStyle = "rgba(70,90,160,.6)"),
              (e.lineWidth = 1.5),
              e.stroke(),
              e.setLineDash([]))));
    }
    function Bl(l, o, i, s, q, d) {
      (conesDrawn.push({ ox: l, oy: o, a: i, half: s, len: q, room: n.room, cam: n.room === "hall" ? B.camX : 0 }),
        e.save(), window.SSQ && window.SSQ.clipCone && window.SSQ.clipCone(e), e.beginPath(), e.moveTo(l, o), e.arc(l, o, q, i - s, i + s), e.closePath(), (e.fillStyle = d), e.fill(), e.restore()); // (to the room's wall, R9)
    }
    // A sight cone drawn as the area that really sees (Phase 3, T19 addition): the same origin, facing,
    // width and length as before, cut short where a pump, crate or wall blocks the sight line (_h), so
    // the shaded area is exactly where a standing Squatch is seen. tests/cone-match.mjs checks it.
    function seenCone(l, o, i, s, q, d, stroke, preview, eye) {
      conesDrawn.push({ ox: l, oy: o, a: i, half: s, len: q, blocked: !0, room: n.room, cam: n.room === "hall" ? B.camX : 0 });
      let N = 40;
      (e.save(), window.SSQ && window.SSQ.clipCone && window.SSQ.clipCone(e), e.beginPath()); // (to the room's wall, R9)
      e.moveTo(l, o);
      for (let k = 0; k <= N; k++) {
        let t = i - s + (2 * s * k) / N,
          cx = Math.cos(t),
          cy = Math.sin(t),
          lo = 0,
          hi = q;
        if (!_h(l, o, l + cx * q, o + cy * q))
          for (let j = 0; j < 9; j++) {
            let mid = (lo + hi) / 2;
            _h(l, o, l + cx * mid, o + cy * mid) ? (lo = mid) : (hi = mid);
          }
        else lo = q;
        e.lineTo(l + cx * lo, o + cy * lo);
      }
      (e.closePath(), (preview || !ch2ConeLook(l, o, i, s, q, eye)) && ((e.fillStyle = d), e.fill(), stroke && ((e.lineWidth = 3), (e.strokeStyle = stroke), e.stroke())), e.restore());
    }
    function Jh() {
      return { ox: ch2.rust.x, oy: 400, a: ch2.rust.f > 0 ? 0.5 : Math.PI - 0.5 };
    }
    function sSec(l, who, from) {
      ch2.sec ||
        ((ch2.sec = { x: from ? from.x : 980, y: from ? from.y : 520, hide: 0, mode: "come", by: l || "diner", who: who || "", scene: n.scene, room: n.room }),
        who !== "quiet" && kV("bot", "SECURITY!"),
        D.alarm());
    }
    // Chapter 1 outside the party (Brian's one capture rule; K#159 "when the robots spot you, shouldn't they
    // set off the security alarm every time and you have to hide"): the alarm sounds and a guard walks in
    // through a door. Hidden or rolled up, he gets away ("They lost you."); reached, the LOCKUP card.
    // No "SECURITY!" bubble here: sSec's bubble goes to the "bot" speaker (the UPS mailbox at night), not to
    // whoever saw him, and a line for the right speaker needs Brian's yes. The alarm sound still plays.
    const CH1_SEC_DOOR = { hangar: { x: -30, y: 335 }, hall: { x: 948, y: 336 }, passage: { x: 990, y: 520 } };
    function ch1CallSecurity(by) {
      sSec(by, "quiet", CH1_SEC_DOOR[n.room]);
    }
    // Chapter 2's security, also used in Chapters 3 and 4: it walks to Squatch; if he is hidden it leaves
    // ("They lost you."), and if it reaches him the one capture rule runs (capture in 25-capture.js).
    function qSec(l) {
      let s = ch2.sec;
      if (s && s.scene && s.scene !== n.scene) return void (ch2.sec = null);
      // Chapter 1: the guard stays in the room he came into, and waits while the story has control.
      if (s && (n.scene || "")[0] === "Q" && s.room && s.room !== n.room) return void (ch2.sec = null);
      if (!s || de() || ((n.scene || "")[0] === "Q" && !n.ctrl)) return;
      if (n.sqPose === "hidden" || (n.sqPose === "ball" && (n.room === "kitchen" || (n.scene || "")[0] === "Q"))) {
        ((s.hide += l), (s.mode = "leave"), (s.x += (s.x < 480 ? -240 : 240) * l));
        s.hide > 1.6 && (s.x < -70 || s.x > 1030) && ((ch2.sec = null), lostYou());
        return;
      }
      s.hide = 0;
      let dx = n.sq.x - s.x,
        dy = n.sq.y - s.y,
        d = Math.hypot(dx, dy) || 1;
      ((s.x += (dx / d) * 170 * l), (s.y += (dy / d) * 130 * l), d < 48 && capture(s.by === "diner" && s.who === "blorp" ? "blorp" : s.by || ""));
    }
    function sectionReset() {
      if (p.state === "title" || !n.scene) return;
      if (ch2.resetHold) ((ch2.resetHold.on = !1), (ch2.resetHold.fired = !0));
      if (p.state !== "op") return;
      restartSection();
    }
    function armReset(l) {
      l ? (ch2.resetHold && ch2.resetHold.on) || (ch2.resetHold = { on: !0, t: 0, fired: !1 }) : ch2.resetHold && (ch2.resetHold.on = !1);
    }
    function gKnown(l) {
      return (
        l === "back" ||
        l === "g1door" ||
        l === "g6" ||
        l === "g6d" ||
        l === "g3" ||
        l === "g3hide" ||
        l === "g3h" ||
        l === "wash1" ||
        l === "wash5" ||
        l === "g4" ||
        l === "g2" ||
        l === "g4k" ||
        l === "g4l" ||
        l === "g1"
      );
    }
    function noteSection() {
      if (p.state !== "op") return;
      if ((n.scene || "")[0] === "Q") return noteCh1Step();
      let scene = n.scene || "",
        phase = ch2.phase || "",
        ch1 = /^(S|O)\d/.test(scene),
        chG = scene.startsWith("G"),
        chLate = /^(P|M)\d/.test(scene);
      if (ch1 && gKnown(phase)) return;
      if (!ch1 && !(chG && gKnown(phase)) && !chLate) return;
      let id = scene + "|" + phase;
      if (ch2.noted === id) return;
      ((ch2.noted = id),
        (ch2.check = {
          id,
          scene,
          room: n.room,
          phase,
          sq: { x: n.sq.x, y: n.sq.y, f: n.sq.f },
          mo: { x: n.mo.x, y: n.mo.y, f: n.mo.f },
          sqPose: n.sqPose,
          moPose: n.moPose,
          mops: !!x.mops,
          spot: x.spot,
          cam: B.camX || 0,
          peekT: ch2.peekT || 0,
          timer: ch2.timer || 0,
          cook: ch2.cook || "",
          pulse: [...n.pulse],
          bots: n.room === "hall" ? B.bots.map((b) => ({ ...b })) : null,
        }));
    }
    // Redesigned Chapter 1 (Q scenes): ↺ restarts the step the player is on (Brian, K29: restart the
    // current scene). The state is saved on the first frame a new step hands control to the player:
    // every op field named ch1..., the scene, room, both characters and the glows. Functions are not
    // saved (a step's "what comes next" is set again by the step itself).
    function noteCh1Step() {
      if (!n.ctrl || n.cur || n.q.length) return;
      let id = n.scene + "|" + n.room + "|" + (n.ch1Step || "");
      if (ch2.qCheck && ch2.qCheck.id === id) return;
      let ch1 = {},
        skip = [];
      for (let k of Object.keys(n)) {
        if (!k.startsWith("ch1") || typeof n[k] === "function") continue;
        let v = n[k];
        if (v && typeof v === "object")
          try {
            v = JSON.parse(JSON.stringify(v));
          } catch (e) {
            skip.push(k);
            continue;
          }
        ch1[k] = v;
      }
      ch2.qCheck = {
        id,
        scene: n.scene,
        room: n.room,
        ch1,
        skip,
        sq: { x: n.sq.x, y: n.sq.y, f: n.sq.f },
        mo: { x: n.mo.x, y: n.mo.y, f: n.mo.f },
        sqPose: n.sqPose,
        moPose: n.moPose,
        cam: B.camX || 0,
        pulse: [...n.pulse],
      };
    }
    function restoreCh1Step(c) {
      if (!c || c.id !== n.scene + "|" + n.room + "|" + (n.ch1Step || "")) return !1;
      // A flag the step set after it began goes back to unset; anything that could not be saved is left alone.
      for (let k of Object.keys(n)) k.startsWith("ch1") && typeof n[k] !== "function" && !(k in c.ch1) && !c.skip.includes(k) && (n[k] = void 0);
      for (let k of Object.keys(c.ch1)) {
        let v = c.ch1[k];
        n[k] = v && typeof v === "object" ? JSON.parse(JSON.stringify(v)) : v;
      }
      ((n.ch1ZoomNext = null),
        (n.room = c.room),
        (n.sq.x = c.sq.x),
        (n.sq.y = c.sq.y),
        (n.sq.f = c.sq.f || 1),
        (n.mo.x = c.mo.x),
        (n.mo.y = c.mo.y),
        (n.mo.f = c.mo.f || -1),
        (n.sqPose = c.sqPose || "stand"),
        (n.moPose = c.moPose || "stand"),
        (n.walkTo = null),
        (B.camX = c.cam || 0),
        n.pulse.clear());
      for (let id of c.pulse) n.pulse.add(id);
      ((n.seeGrace = n.T + 3), chipNow());
      return !0;
    }
    function restoreCheck(c) {
      if (!c) return !1;
      ((n.scene = c.scene),
        (n.room = c.room),
        (ch2.phase = c.phase),
        (n.sq.x = c.sq.x),
        (n.sq.y = c.sq.y),
        (n.sq.f = c.sq.f || 1),
        (n.mo.x = c.mo.x),
        (n.mo.y = c.mo.y),
        (n.mo.f = c.mo.f || -1),
        (n.sqPose = c.sqPose || "stand"),
        (n.moPose = c.moPose || "stand"),
        switchTo(c.mops ? "mops" : "squatch"),
        (x.spot = c.spot == null ? -1 : c.spot),
        n.room === "hall" && (B.camX = c.cam || 0),
        (ch2.peekT = c.peekT || 0),
        (ch2.timer = c.timer || 0),
        (ch2.cook = c.cook || ""),
        n.pulse.clear());
      for (let id of c.pulse || []) n.pulse.add(id);
      c.bots && (B.bots = c.bots.map((b) => ({ ...b })));
      ch2.noted = c.id;
      return !0;
    }
    function clearRun() {
      ((n.q = []),
        (n.cur = null),
        (n.live = []),
        (n.sq.moving = !1),
        (n.mo.moving = !1),
        (n.act = null),
        (n.ctrl = !0),
        (n.hopOut = -1),
        (ch2.sec = null),
        (n.walkTo = null),
        FV.on && FV.bot && ((FV.bot.x = FV.hx), (FV.bot.y = FV.hy)),
        FV.on && n.chip === "Hide!" && (n.chip = FV.chip),
        (FV.on = !1),
        (n.sirenT = -9),
        (ch2.rust.chase = !1),
        (ch2.rust.alert = 0),
        (ch2.rust.x = 450),
        (ch2.rust.f = -1),
        (ch2.rust.pause = 1.2),
        (ch2.rust.nap = !1),
        (ch2.peek = 0),
        (ch2.eye = 0),
        (ch2.warn = 0),
        (ch2.dishT = 0),
        (ch2.rumbleT = 0),
        (ch2.rumbled = 0),
        (ch2.cookT = 0),
        (ch2.cook = ""),
        (ch2.cookTold = 0),
        (ch2.argueT = 9),
        (ch2.out = -1),
        (ch2.timer = 0),
        (ch2.botsIn = !1),
        (ch2.sqStash = null),
        (x.sing = !1),
        n.pulse.clear(),
        String(n.scene || "").startsWith("G") && (n.chip = ""));
      // The party night's full-screen views (the dress-up, the alarm close-up) close on a restart too.
      partyBeat() && partyBeat().closeViews();
    }
    // The goal chip for Chapter 2: one table, read every frame from the phase, the room and who is in control.
    // Every line names who acts. No line names a place in another room. The first time a mechanic appears
    // the chip names the step (g1, g3hide); after that it names only the goal, so discovery stays with the player. Wording waits for Brian's yes
    // (docs/PHASE-1-LINES-FOR-BRIAN.md).
    const CH2_CHIPS = {
      lot: "Squatch: cross the lot to the crate",
      g1: "Squatch: hide behind the crate by the pump",
      g1door: "Mops: walk to the diner door and go in",
      back: "Squatch: sneak in the KITCHEN door",
      g2: "Mops: ask Gloop for work at the counter",
      wash1: "Squatch: wash the dishes at the sink",
      g3: "Squatch: hide in the crate before the bots look!",
      g3hide: "Squatch: hide in the crate before the bots look!",
      g3h: "Squatch: stay out of sight",
      g4: "Mops: take the tip jar",
      "g4:coins": "Mops: buy soup at the counter",
      "g4:soup": "Mops: take the soup through the kitchen door",
      g4k: "Mops: carry the soup to Squatch's crate",
      g4l: "Mops: carry the soup to Squatch's crate",
      "diner:kitchen": "Mops: go back through the kitchen door",
      wash5: "Squatch: wash the next dishes",
      "wash5:mop": "Mops: mop the greasy pot at the sink",
      "kitchen:mops": "Mops: tap Squatch's picture (top right) to switch back",
      g6d: "Mops: grab the new tip jar",
      "g6d:coins": "Mops: take the coins out the EXIT door",
      "g6:mops": "Mops: give the coins to Rusty at the pump",
      g6: "Squatch: lure the bots away from the ship",
      "g6:sing": "Squatch: stop singing before they reach you",
      "g6:run": "Squatch: run to the ship and get on board",
    };
    function ch2ChipKey() {
      let ph = ch2.phase || "";
      if (sqAway()) return "diner:kitchen";
      if (ph === "g4") return ch2.has === "soup" ? "g4:soup" : ch2.has === "coins" ? "g4:coins" : "g4";
      if (ph === "wash5" && x.mops && ch2.greasy) return "wash5:mop";
      if (x.mops && n.room === "kitchen" && (ph === "wash1" || ph === "wash5" || ph === "g3" || ph === "g3hide")) return "kitchen:mops";
      if (ph === "g6d") return ch2.has === "coins" ? "g6d:coins" : "g6d";
      if (ph === "g6")
        return x.mops ? "g6:mops" : x.sing ? "g6:sing" : (ch2.bots || []).some((o) => o.look > 0) ? "g6:run" : "g6";
      return ph;
    }
    function ch2Chip() {
      return CH2_CHIPS[ch2ChipKey()] || "";
    }
    function applyG(l) {
      let ok = placeG(l);
      return (ok && (n.chip = ch2Chip()), ok);
    }
    function placeG(l) {
      if (l === "back" || l === "g1door") {
        ((n.scene = "G2b"),
          (n.room = "gas"),
          (ch2.phase = "back"),
          (n.sqPose = "hidden"),
          (x.spot = 60),
          switchTo("squatch"),
          (n.sq.x = ht.x),
          (n.sq.y = ht.y),
          (n.mo.x = -200),
          n.pulse.add("backd"));
        return !0;
      }
      // g6d, or g6 before the tank is filled: back to Mops with the coins at the pump, or to the diner's
      // jar if he has no coins. Only a full tank puts Squatch at the lure (review, 2026-11-07).
      if ((l === "g6" || l === "g6d") && !ch2.fuel) {
        if (l === "g6" && ch2.has === "coins") {
          ((n.scene = "G6"),
            (n.room = "gas"),
            (ch2.phase = "g6"),
            switchTo("mops"),
            (n.mo = { x: po.x, y: po.y + 70, f: 1, walk: 0, moving: !1 }),
            (n.moPose = "stand"),
            (n.sqPose = "hidden"),
            (x.spot = -1),
            (n.sq.x = -200),
            (n.sq.y = 470),
            (ch2.bots = [
              { x: 700, y: 500, hx: 700, f: -1, look: 0 },
              { x: 900, y: 520, hx: 900, f: -1, look: 0 },
            ]));
          return !0;
        }
        ((n.scene = "G6"),
          (n.room = "diner"),
          (ch2.phase = "g6d"),
          switchTo("mops"),
          (n.mo = { x: 600, y: 500, f: -1, walk: 0, moving: !1 }),
          (n.moPose = "stand"),
          (n.sqPose = "hidden"),
          (x.spot = -1),
          (n.sq.x = -200),
          ch2.has === "coins" || n.pulse.add("jar"));
        return !0;
      }
      if (l === "g6" || l === "g6d") {
        // Tank full: Rusty has been asleep since he was paid, and stays asleep (as on main); bots go home.
        ch2.rust.nap = !0;
        for (let b of ch2.bots || []) ((b.x = b.hx), (b.look = 0));
        ((n.scene = "G6"),
          (n.room = "gas"),
          (ch2.phase = "g6"),
          (n.sqPose = "stand"),
          (x.spot = -1),
          switchTo("squatch"),
          (n.sq.x = Sa.x),
          (n.sq.y = 470),
          n.pulse.add("lure"));
        return !0;
      }
      if (l === "g3" || l === "g3hide" || l === "g3h") {
        ((n.scene = "G3"), (n.room = "kitchen"), (n.sqPose = "stand"), (x.spot = -1), switchTo("squatch"), (n.sq.x = 300), (n.sq.y = 520), V2());
        return !0;
      }
      if (l === "g4l") ((l = "wash5"), (ch2.has = ""), (ch2.sqBowl = "counter"));
      if (l === "wash1" || l === "wash5") {
        ((n.scene = l === "wash1" ? "G2k" : "G5k"),
          (n.room = "kitchen"),
          (ch2.phase = l),
          (n.sqPose = "stand"),
          (x.spot = -1),
          switchTo("squatch"),
          (n.sq.x = l === "wash1" ? KV.x : xe.x + 60),
          (n.sq.y = l === "wash1" ? KV.y : 520),
          (ch2.peek = 0),
          (ch2.peekT = l === "wash1" ? 7 : 4.5),
          (ch2.warn = 0),
          (ch2.eye = 0),
          (ch2.cook = ""),
          (ch2.cookT = 0),
          (n.mo.x = 700),
          (n.mo.y = 500),
          n.pulse.add("rail"));
        return !0;
      }
      if (l === "g4") {
        ((n.scene = "G4"),
          (n.room = "diner"),
          (ch2.phase = "g4"),
          (n.sqPose = "hidden"),
          (x.spot = 63),
          (n.sq.x = xe.x),
          (n.sq.y = xe.y),
          switchTo("mops"),
          (n.mo.x = 600),
          (n.mo.y = 500),
          (n.mo.f = -1),
          (ch2.eye = 0),
          n.pulse.add("counter"));
        return !0;
      }
      if (l === "g2") {
        ((n.scene = "G2"),
          (n.room = "diner"),
          (ch2.phase = "g2"),
          switchTo("mops"),
          (n.mo = { x: mf.x + 40, y: 560, f: 1, walk: 0, moving: !1 }),
          (n.moPose = "stand"),
          (n.sqPose = "hidden"),
          (x.spot = 60),
          (n.sq.x = ht.x),
          (n.sq.y = ht.y),
          n.pulse.add("counter"));
        return !0;
      }
      if (l === "g4k" || l === "g4l") {
        ((n.scene = "G4"),
          (n.room = "kitchen"),
          (ch2.phase = l),
          switchTo("mops"),
          (n.mo = { x: 150, y: 520, f: 1, walk: 0, moving: !1 }),
          (n.moPose = "stand"),
          (n.sqPose = "hidden"),
          (x.spot = 63),
          (n.sq.x = xe.x),
          (n.sq.y = xe.y),
          (ch2.bots = [
            { x: 420, y: 520, hx: 420, f: 1, look: 0 },
            { x: 560, y: 520, hx: 560, f: -1, look: 0 },
          ]),
          (ch2.botsIn = !1),
          (ch2.argueT = 9),
          (ch2.out = -1),
          l === "g4l" && (ch2.sqBowl = "crate"),
          n.pulse.add("kcrate"));
        return !0;
      }
      if (l === "g1") {
        ((n.scene = "G1"),
          (n.room = "gas"),
          (ch2.phase = "g1"),
          (n.sqPose = "stand"),
          (x.spot = -1),
          switchTo("squatch"),
          (n.sq.x = 760),
          (n.sq.y = 540),
          (n.sq.f = -1),
          (n.mo.x = 850),
          (n.mo.y = 545),
          n.pulse.add("crateg"));
        return !0;
      }
      return !1;
    }
    function reSec() {
      let scene = n.scene || "",
        phase = ch2.phase || "";
      clearRun();
      if (scene.startsWith("S") || scene.startsWith("O") || scene.startsWith("Q")) {
        // The party night restarts the scene Squatch is in (party:P1 to party:P5, src/modules/party.js).
        if (partyBeat() && partyBeat().active()) return void partyBeat().restart();
        // The party and the night keep their own restarts; every other Q scene goes back to the start of its step.
        if (scene[0] === "Q" && scene !== "QA" && scene !== "Q4") {
          // The morning before its song step has no saved start (the kid has had no control): play it again
          // from the room, without the opening cards (src/modules/morning.js).
          let beat = window.SSQ && window.SSQ.beat("ch1-morning");
          if (beat && beat.beforeSong()) return void beat.start({ restart: !0 });
          if (hmBeat() && hmBeat().restart()) return; // Day 2 before he is up: the home morning starts again
          if (luBeat() && luBeat().restart()) return; // the lunch sneak between its steps: back to the last one
          if (bayBeat() && bayBeat().restart()) return; // the loading bay's cutscene: the part he is in starts again
          if (evBeat() && evBeat().restart()) return; // the evening (evening.js) between its steps: back to the last one
          if (esBeat() && esBeat().restart()) return; // the escape between its steps, the same
          if (pkBeat() && pkBeat().restart()) return; // pickup day, the same
          if (restoreCh1Step(ch2.qCheck)) return void (n.ctrl = !0);
          return void (n.cur || n.q.length || (n.ctrl = !0));
        }
        if (CH1_CHECKPOINTS[scene]) return (CH1_CHECKPOINTS[scene](), (n.ctrl = !0), void 0);
        // A later Chapter 1 scene must not fall back to the saved opening. That
        // left a party catch in the bedroom with no way forward.
        let saved = ch2.check,
          own = saved && saved.scene === scene,
          oldCh1 = saved && (scene.startsWith("S") || scene.startsWith("O")) && (saved.scene.startsWith("S") || saved.scene.startsWith("O"));
        ((own || oldCh1) && restoreCheck(saved), (n.ctrl = !0));
        return;
      }
      if (scene.startsWith("P") || scene.startsWith("M")) {
        let table = scene[0] === "P" ? CH3_CHECKPOINTS[Q.phase] : CH4_CHECKPOINTS[H.phase];
        (ch2.check && ch2.check.scene === scene && restoreCheck(ch2.check), table && table(), (n.ctrl = !0));
        return;
      }
      if (scene.startsWith("G")) {
        if (applyG(phase)) return;
        (ch2.check && String(ch2.check.scene || "").startsWith("G") && restoreCheck(ch2.check), (n.ctrl = !0));
        return;
      }
      (ch2.check && restoreCheck(ch2.check), (n.ctrl = !0));
    }
    function MA(l) {
      let o = ch2.rust;
      if (o.nap) {
        ((o.f = 1), qSec(l));
        return;
      }
      if (o.alert > 0) {
        o.alert -= l;
        return;
      }
      o.pause > 0
        ? ((o.pause -= l), o.pause <= 0 && (o.f = -o.f))
        : ((o.x += o.f * 55 * l), (o.x > 600 || o.x < 330) && ((o.x = w(o.x, 330, 600)), (o.pause = 1.8)));
      let i = Jh(),
        s = n.sq,
        rustSees = ch2InCone(40, i.ox, i.oy, i.a, 0.85, 280);
      (n.ctrl &&
        !x.mops &&
        n.sqPose !== "hidden" &&
        !ch2.sec &&
        ballOrStand("rust", Math.hypot(s.x - i.ox, s.y - i.oy), l, rustSees) &&
        ((ch2.sec = { x: o.f > 0 ? 980 : -40, y: 520, hide: 0, mode: "come", by: "rust" }),
        kV("rust", "SECURITY! A Squatch on the lot!"),
        kV("sq", "Troopers. I can hide.", "whisper"),
        D.alarm()),
        qSec(l));
    }
    function Zh(l) {
      return { ox: l.x, oy: l.y - 40, a: l.f > 0 ? 0 : Math.PI, len: 230 };
    }
    function EA(l) {
      if (
        ch2.phase === "g4k" &&
        ((ch2.argueT -= l),
        ch2.argueT <= 0 &&
          (ch2.out < 0
            ? ((ch2.out = ch2.outT++ % 2), (ch2.argueT = 2.6), kV(ch2.out ? "bot2" : "bot", "Hmph!"), (ch2.bots[ch2.out].f = ch2.out ? 1 : -1))
            : ((ch2.bots[0].f = 1),
              (ch2.bots[1].f = -1),
              (ch2.out = -1),
              (ch2.argueT = 2.4),
              kV(ch2.outT % 2 ? "bot" : "bot2", ch2.outT % 2 ? "You watch the crate." : "No, YOU watch the crate."))),
        n.ctrl && x.mops && n.room === "kitchen" && ch2.out >= 0)
      ) {
        let o = Zh(ch2.bots[ch2.out]);
        vt(n.mo.x, n.mo.y - 40, o.ox, o.oy, o.a, 0.6, o.len) &&
          shoo(
            () => {
              ((n.mo.x = Ln.x), (n.mo.y = Ln.y), (ch2.out = -1), (ch2.argueT = 2), (ch2.bots[0].f = 1), (ch2.bots[1].f = -1));
            },
            [v(ch2.out ? "bot2" : "bot", "No goats with food past here! Shoo!"), v("mops", "Just passing through.")],
          );
      }
      if (ch2.phase === "g6") {
        for (let o of ch2.bots)
          if (x.sing && n.sqPose === "hidden" && x.spot === 61) {
            if (((o.look = 6.5), (o.x = Math.max(_e.x + 80, o.x - 60 * l)), (o.f = -1), o.x <= _e.x + 82 && n.ctrl)) {
              OA();
              return;
            }
          } else o.look > 0 ? (o.look -= l) : ((o.x = Math.min(o.hx, o.x + 50 * l)), (o.f = o.x < o.hx ? 1 : -1));
        if (n.ctrl && !x.mops && n.sqPose !== "hidden") {
          for (let o of ch2.bots) {
            let sees = ch2InCone(40, o.x, o.y - 40, o.f > 0 ? 0 : Math.PI, 0.6, 230);
            if (o.look <= 0 && ballOrStand("pump" + o.hx, Math.hypot(n.sq.x - o.x, n.sq.y - o.y), l, sees)) {
              if (!ch2.sec) {
                ((ch2.sec = { x: o.f > 0 ? 980 : -40, y: 520, hide: 0, mode: "come", by: "pump" }),
                  kV("bot", "SQUATCH ON THE LOT! Report him or fuel him!"),
                  kV("bot2", "Fill 'er up! HOLD STILL!"),
                  kV("sq", "I run on " + (window.SSQ && window.SSQ.snack ? window.SSQ.snack("FAMILY") : "CAKES") + "! (Back out the door!)", "whisper"),
                  D.alarm());
              }
              return;
            }
          }
        }
      }
    }
    // The bots reach the crate while Squatch sings: caught (the one capture rule; Reset puts the lure back).
    function OA() {
      capture("lure");
    }
    // How long Gloop's warning at the kitchen window lasts before she looks (it was 1.1 to 1.5 seconds; Phase 3, T20).
    const WINDOW_WARN = 2.5;
    // True from the warning until Gloop's look ends: she fills the window and its frame flashes.
    function windowWatch() {
      return n.room === "kitchen" && (ch2.phase === "wash1" || ch2.phase === "wash5") && (ch2.warn > 0 || ch2.peek > 0 || ch2.eye > 0);
    }
    function wA(l) {
      if (ch2.phase !== "wash1" && ch2.phase !== "wash5") return;
      (ch2.dishT > 0 && (ch2.dishT -= l), ch2.rumbleT > 0 && (ch2.rumbleT -= l));
      let o = ch2.phase === "wash5";
      if (ch2.cook === "down") {
        ch2.cookT = (ch2.cookT || 0) + l;
        ch2.cookT > 5.15 && !ch2.rumbled && ((ch2.rumbled = 1), (ch2.rumbleT = 1.7), D.splash());
        ch2.cookT > 6 && ((ch2.cook = "wake"), (ch2.cookT = 0), (ch2.cookX = ch2.cookX || 640), (ch2.cookY = 530));
      }
      if (ch2.cook === "wake") {
        ((ch2.cookT += l), (ch2.cookY = 530 - Math.min(1, ch2.cookT / 0.8) * 50));
        ch2.cookT > 0.8 && ((ch2.cook = "scream"), (ch2.cookT = 0), kV("cook", "AAAAH!"));
      }
      if (ch2.cook === "scream") {
        ch2.cookT += l;
        ch2.cookT > 0.7 && ((ch2.cook = "run"), kV("cook", "Out the door!"));
      }
      if (ch2.cook === "run") {
        ((ch2.cookX = (ch2.cookX || 640) - 240 * l), (ch2.cookY = 420));
        ch2.cookX < 80 && ((ch2.cook = "gone"), ch2.cookTold || ((ch2.cookTold = 1), kV("gloop", "The janitor is cooking and washing?")));
      }
      if (ch2.warn > 0) {
        ((ch2.warn -= l), ch2.warn <= 0 && (ch2.peek = 2.2));
        return;
      }
      if (ch2.peek > 0 || ch2.eye > 0) {
        ch2.peek > 0 && (ch2.peek -= l);
        let i = n.sq,
          seen = n.ctrl && n.sqPose !== "hidden" && n.sqPose !== "ball" && ch2InCone(50, xt.x, xt.y + 30, 1.95, 0.75, 520);
        if (seen) {
          ch2.eye || ((ch2.eye = 0.9), kV("gloop", "What is that by the sink?!"));
          if ((ch2.eye -= l) <= 0) {
            ((ch2.eye = 0), (ch2.peek = 0), sSec("sink"));
            let down = ch2.cook === "down" || ch2.cook === "wake" || ch2.cook === "scream" || ch2.cook === "run" || ch2.cook === "gone";
            down
              ? (ch2.peekT = 6)
              : ((n.ctrl = !1),
                (n.act = null),
                J([
                  v("cook", "A WOOKIE!"),
                  N(() => {
                    ((ch2.cook = "down"), (ch2.cookT = 0), (ch2.cookX = 640), (ch2.cookY = 530));
                  }),
                  v("mops", "I'll cook. You keep washing."),
                  N(() => {
                    ((ch2.cook = "down"),
                      (ch2.cookT = 0),
                      (ch2.cookX = 640),
                      (ch2.cookY = 530),
                      (ch2.peek = 0),
                      (ch2.peekT = 6),
                      (ch2.eye = 0),
                      (n.mo.x = 700),
                      (n.mo.y = 500),
                      (n.mo.f = -1),
                      (n.moPose = "stand"),
                      switchTo("squatch"),
                      (n.ctrl = !0));
                  }),
                ]));
            return;
          }
        } else ch2.eye = 0;
        ch2.peek <= 0 &&
          !ch2.eye &&
          ((ch2.peekT = o ? 4 + Math.random() : 6 + Math.random() * 2),
          n.sqPose === "hidden" && x.spot === 62 && ((n.sqPose = "stand"), (x.spot = -1)));
        return;
      }
      // The warning (task T20): Gloop comes to the window and its frame flashes for WINDOW_WARN seconds before she looks.
      n.ctrl && ((ch2.peekT -= l), ch2.peekT <= 0 && ((ch2.warn = WINDOW_WARN), kV("gloop", "Order up?"), D.open()));
    }
    function NA(l) {
      n.scene.startsWith("G") &&
        ((n.chip = ch2Chip()),
        n.room === "gas" && !de() && MA(l),
        de() || (EA(l), wA(l), GA(l)),
        n.room !== "gas" && qSec(l),
        ch2.phase === "g3hide" &&
          n.ctrl &&
          ((ch2.timer -= l),
          ch2.timer <= 0 &&
            n.sqPose !== "hidden" &&
            capture("bots3")),
        n.ctrl && (n.act = RA()));
    }
    function dn(l, o, i) {
      ((x.spot = i), (n.sqPose = "hidden"), (n.sq.x = l), (n.sq.y = o), (n.sq.moving = !1), D.hide());
    }
    // Chapter 2's spots, in the order the picker tries them (see spot in 00-core.js).
    function ch2Spots() {
      let l = n.sq,
        o = n.mo,
        i = ch2.phase,
        gasSq = n.room === "gas" && !x.mops,
        diner = n.room === "diner" && x.mops,
        kitSq = n.room === "kitchen" && !x.mops,
        kitMo = n.room === "kitchen" && x.mops,
        wash = i === "wash1" || i === "wash5",
        q = i === "wash1" ? 0 : 3;
      return [
        spot({
          id: "ddoor",
          verb: "ENTER",
          cap: "diner door",
          who: "mo",
          x: po.x,
          y: po.y + 70,
          r: 90,
          at: [po.x, po.y - 20],
          when: n.room === "gas" && x.mops && i === "g1door",
          hot: !0,
          f: () => {
            ((n.chip = ""), Wh(!0));
          },
        }),
        spot({
          id: "crateg",
          verb: "HIDE",
          cap: "crate",
          who: "sq",
          x: ht.x,
          y: ht.y,
          r: 80,
          at: [ht.x, ht.y - 100],
          when: gasSq && i === "g1" && n.sqPose !== "hidden",
          hot: !0,
          f: () => {
            (dn(ht.x, ht.y, 60), n.pulse.delete("crateg"), zA());
          },
        }),
        spot({ id: "backd", verb: "ENTER", cap: "kitchen door", who: "sq", x: Sa.x, y: Sa.y + 40, r: 90, at: [Sa.x, Sa.y - 100], when: gasSq && i === "back", hot: !0, f: DA }),
        spot({
          id: "lure",
          verb: "HIDE",
          cap: "crate",
          who: "sq",
          x: _e.x,
          y: _e.y,
          r: 80,
          at: [_e.x, _e.y - 100],
          when: gasSq && i === "g6" && n.sqPose !== "hidden",
          hot: !0,
          f: () => {
            (dn(_e.x, _e.y, 61), n.pulse.delete("lure"));
          },
        }),
        spot({ id: "ship", verb: "BOARD", cap: "ship", who: "sq", x: C0.x - 40, y: 500, r: 90, at: [C0.x - 40, 360], when: gasSq && i === "g6" && ch2.fuel && n.sqPose !== "hidden", hot: !0, f: YA }),
        spot({
          id: "sing",
          verb: x.sing ? "STOP" : "SING",
          cap: x.sing ? "singing" : "lure song",
          who: "sq",
          at: [_e.x, _e.y - 110],
          when: gasSq && i === "g6" && n.sqPose === "hidden" && x.spot === 61,
          hot: !x.sing,
          f: x.sing
            ? () => {
                ((x.sing = !1), (n.sqPose = "hidden"));
              }
            : () => {
                let bell = window.SSQ && window.SSQ.beat && window.SSQ.beat("ch2-bell");
                if (bell && bell.open((res) => res && res.won && YA())) return;
                ((x.sing = !0), D.snore());
              },
        }),
        spot({
          id: "rusty",
          verb: "GIVE",
          cap: "coins",
          who: "mo",
          x: ch2.rust.x,
          y: 470,
          r: 110,
          at: [ch2.rust.x, 330],
          when: n.room === "gas" && x.mops && i === "g6" && ch2.has === "coins",
          hot: !0,
          f: QA,
        }),
        spot({
          id: "cloche",
          verb: "LIFT",
          cap: "lid",
          who: "mo",
          x: Ma.x,
          y: Ma.y,
          r: 70,
          at: [Ma.x, 270],
          when: diner && !ch2.cloche,
          f: () => {
            ((ch2.cloche = !0), ee("funny", "pea", Ma.x, 260), TV([v("blorp", "Don't rush me.")]));
          },
        }),
        spot({
          id: "frame",
          verb: "FLIP",
          cap: "picture",
          who: "mo",
          x: oa.x,
          y: oa.y,
          r: 70,
          at: [oa.x, 120],
          when: diner && !ch2.flipFrame,
          f: () => {
            ((ch2.flipFrame = !0), ee("funny", "employee", oa.x, 120), TV([v("mops", "Employee of the Month: the mop. Every month.")]));
          },
        }),
        spot({
          id: "postcard",
          verb: "FLIP",
          cap: "postcard",
          who: "mo",
          x: B0.x,
          y: B0.y,
          r: 70,
          at: [B0.x, 170],
          when: diner && !ch2.flipCard,
          f: () => {
            ((ch2.flipCard = !0),
              ee("secret", "postcard", B0.x, 170),
              TV([{ k: "panel", id: "postcard" }, v("mops", "Big furry " + (window.SSQ && window.SSQ.snack ? window.SSQ.snack("family") : "Cakes") + "... on Mars. Hm.")]));
          },
        }),
        spot({ id: "counter", verb: "ASK", cap: "for work", who: "mo", x: Ul.x, y: Ul.y, r: 80, at: [Ul.x, 210], when: diner && i === "g2", hot: !0, f: UA }),
        spot({
          id: "jar",
          verb: "GRAB",
          cap: "tip jar",
          who: "mo",
          x: Dl.x,
          y: Dl.y,
          r: 70,
          at: [Dl.x, 290],
          when: diner && (i === "g4" || i === "g6d") && ch2.jar > 0 && !ch2.has,
          hot: !0,
          f: () => {
            ((ch2.jar = 0), (ch2.has = "coins"), D.pickup(), n.pulse.delete("jar"), n.pulse.add(ch2.phase === "g6d" ? "dfront" : "counter"));
          },
        }),
        spot({
          id: "counter",
          verb: "ASK",
          cap: "Gloop",
          who: "mo",
          x: Ul.x,
          y: Ul.y,
          r: 90,
          at: [Ul.x, 210],
          when: diner && i === "g4" && !ch2.has,
          hot: !0,
          f: () => {
            ((n.ctrl = !1),
              J([
                v("gloop", "The jar has " + ch2.jar + " coins. Soup is 30. The tank is 30."),
                v("mops", "Soup instead of gas. Squatch is hungry."),
                N(() => {
                  n.ctrl = !0;
                }),
              ]));
          },
        }),
        spot({
          id: "counter",
          verb: "BUY",
          cap: "soup 30",
          who: "mo",
          x: Ul.x,
          y: Ul.y,
          r: 80,
          at: [Ul.x, 210],
          when: diner && i === "g4" && ch2.has === "coins",
          hot: !0,
          f: () => {
            ((n.ctrl = !1),
              n.pulse.delete("counter"),
              J([
                v("mops", "One soup, to go."),
                v("gloop", "30 coins. Soup's on, sweetie."),
                v("mops", "Soup instead of gas. He's hungry."),
                v("mops", "Balanced on my head. Don't bump me."),
                N(() => {
                  (ch2.has === "coins" && ((ch2.has = "soup"), (ch2.jar = 0), (ch2.reg += 30)),
                    n.act && n.act.verb === "BUY" && ((n.act = null), p.verb.endsWith("BUY") && ((p.verb = ""), t.onVerb(""))),
                    D.grab(),
                    n.pulse.add("kdoor"),
                    (n.ctrl = !0));
                }),
              ]));
          },
        }),
        spot({ id: "kdoor", verb: "ENTER", cap: "kitchen", who: "mo", x: Cl.x, y: Cl.y + 40, r: 90, at: [Cl.x - 20, 300], when: diner && i === "g4" && ch2.has === "soup", hot: !0, f: LA }),
        spot({ id: "dfront", verb: "EXIT", cap: "the lot", who: "mo", x: 48, y: 470, r: 70, at: [48, 250], when: diner && i === "g6d" && ch2.has === "coins", hot: !0, f: l2 }),
        spot({
          id: "kdoor",
          verb: "BACK",
          cap: "kitchen",
          who: "mo",
          x: Cl.x,
          y: Cl.y + 40,
          r: 90,
          at: [Cl.x - 20, 300],
          when: diner && kitchenPhase(i),
          hot: !0,
          f: () => {
            roomLine("Mops goes back to the kitchen.");
            beginRoomWalk({
              outWho: "mo",
              exitX: 1010,
              exitY: 520,
              fromLeft: !0,
              ctrlAfter: !0,
              arrive: () => {
                (n.room = "kitchen"), (n.mo.x = 110), (n.mo.y = 500), (n.mo.f = 1);
              },
            });
          },
        }),
        spot({
          id: "range",
          verb: "COOK",
          cap: "ticket",
          who: "mo",
          x: Hn.x,
          y: 500,
          r: 110,
          at: [Hn.x, 360],
          when: kitMo,
          hot: !0,
          f: () => {
            ((ch2.cooked = (ch2.cooked || 0) + 1), kV("mops", "Cooking ticket " + ch2.cooked + "."), D.grab());
          },
        }),
        spot({
          id: "kfront",
          verb: "FRONT",
          cap: "diner",
          who: "mo",
          x: 53,
          y: 500,
          r: 100,
          at: [53, 250],
          when: kitMo,
          hot: !0,
          f: () => {
            roomLine("Mops goes out front.");
            beginRoomWalk({
              outWho: "mo",
              exitX: -40,
              exitY: 500,
              fromLeft: !1,
              entryX: 760,
              entryY: 520,
              ctrlAfter: !0,
              arrive: () => {
                (n.room = "diner"), (n.mo.x = 760), (n.mo.y = 520), (n.mo.f = -1);
              },
            });
          },
        }),
        spot({
          id: "roll",
          verb: "ROLL",
          cap: "into a ball",
          who: "sq",
          at: [l.x, l.y - 150],
          when: kitSq && wash && (ch2.warn > 0 || ch2.peek > 0) && n.sqPose !== "hidden" && n.sqPose !== "ball",
          hot: !0,
          f: () => {
            ((n.sqPose = "ball"), (n.duckHold = !0), (n.sq.moving = !1), D.hide());
          },
        }),
        spot({
          id: "recipe",
          verb: "OPEN",
          cap: "recipe",
          who: "sq",
          x: la.x,
          y: la.y,
          r: 80,
          at: [la.x, 160],
          when: kitSq && wash && !n.found.has("recipe"),
          f: () => {
            (ee("secret", "recipe", la.x, 160),
              TV([{ k: "panel", id: "recipe" }, v("sq", "Secret ingredient: sasquatch hair?! ...Gross. But I'll keep it secret.")]));
          },
        }),
        spot({
          id: "rail",
          verb: "GRAB",
          cap: "dish",
          who: "sq",
          x: 660,
          y: 430,
          r: 80,
          at: [660, 120],
          when: kitSq && wash && ch2.held < 0 && ch2.done < q + 3,
          hot: !0,
          f: () => {
            ((ch2.held = ch2.done + 1),
              (ch2.scrub = 0),
              D.grab(),
              n.pulse.delete("rail"),
              n.pulse.add("sink"),
              TV([{ k: "panel", id: "tk" + ch2.held }]));
          },
        }),
        spot({ id: "sink", verb: "SCRUB", cap: "dish", who: "sq", x: KV.x, y: KV.y, r: 80, at: [KV.x, 270], when: kitSq && wash && ch2.held > 0, hot: !0, f: $h }),
        spot({
          id: "kcrate",
          verb: "HIDE",
          cap: "crate",
          who: "sq",
          x: xe.x,
          y: xe.y,
          r: 80,
          at: [xe.x, xe.y - 110],
          when: kitSq && i === "g3hide" && n.sqPose !== "hidden",
          hot: !0,
          f: () => {
            (dn(xe.x, xe.y, 63), n.pulse.delete("kcrate"), HA());
          },
        }),
        spot({ id: "sink", verb: "MOP", cap: "pot", who: "mo", x: KV.x, y: KV.y, r: 90, at: [KV.x, 270], when: kitMo && ch2.greasy, hot: !0, f: BA }),
        spot({ id: "kcrate", verb: "LEAVE SOUP", cap: "crate", who: "mo", x: xe.x, y: xe.y, r: 100, at: [xe.x + 10, xe.y - 108], when: kitMo && i === "g4k", hot: !0, f: PA }),
      ];
    }
    function RA() {
      return pick(ch2Spots());
    }
    function Ws() {
      (Ml(2),
        SA(),
        (pa.bot = "Pump Bot"),
        (n.fbPic = ""),
        (n.scene = "G0"),
        (n.room = "gas"),
        (n.live = []),
        switchTo("squatch"),
        (x.spot = -1),
        (x.sing = !1),
        (x.costume = !1),
        n.pulse.clear(),
        (n.chip = ""),
        (n.ctrl = !1),
        (B.nextBeat = "Ch3"),
        (n.sq = { x: 760, y: 540, f: -1, walk: 0, moving: !1 }),
        (n.mo = { x: 850, y: 545, f: -1, walk: 0, moving: !1 }),
        (n.sqPose = "stand"),
        (n.moPose = "stand"),
        (window.SSQ && window.SSQ.beat("ch2-lot") && ((ch2.phase = "lot"), (n.chip = ch2Chip()), window.SSQ.beat("ch2-lot").open(() => zA()))) ||
          J([
            { k: "card", id: "ch2", text: "Chapter 2 \xB7 Gas Stop" },
            v("mops", "They put us off here. This is the gas stop."),
            N(() => ((n.scene = "G1"), (ch2.phase = "g1"), n.pulse.add("crateg"), (n.ctrl = !0))),
          ]));
    }
    function zA() {
      ((n.ctrl = !1),
        (n.act = null),
        J([
          uV(0.4),
          v("gloop", "Rusty! Customers want gas!"),
          v("rust", "Nobody touches my pump! Not without coins."),
          v("sq", "We don't have coins...", "whisper"),
          v("mops", "Then we earn some. Leave it to me."),
          N(() => {
            (Ta("sneak-g1"), switchTo("mops", "g1-door"), (ch2.phase = "g1door"), (n.chip = ch2Chip()), (n.ctrl = !0), (n.mo.moving = !1));
          }),
        ]));
    }
    function Wh(live) {
      let arrive = () => {
        (roomLine("Mops goes inside."),
          (n.scene = "G2"),
          (ch2.phase = "g2"),
          (n.room = "diner"),
          (n.live = []),
          switchTo("mops"),
          (n.mo.x = mf.x + 40),
          (n.mo.y = 560),
          (n.mo.f = 1),
          (n.mo.walk = 0),
          (n.mo.moving = !1),
          (n.moPose = "stand"),
          n.pulse.clear(),
          n.pulse.add("counter"),
          (n.ctrl = !0));
      };
      // The diner door from play walks out and in. A scene jump (sceneG2) just arrives.
      live
        ? beginRoomWalk({ outWho: "mo", exitX: po.x, exitY: po.y, fromLeft: !0, entryX: mf.x + 40, entryY: 560, ctrlAfter: !0, arrive })
        : arrive();
    }
    function UA() {
      ((n.ctrl = !1),
        n.pulse.delete("counter"),
        J([
          v("mops", "Got any work? We need gas money."),
          v("gloop", "Dishwasher quit. Sink's in the back. Tips go in the jar."),
          v("mops", "Squatch... the kitchen has a back door.", "whisper"),
          N(() => {
            ((n.scene = "G2b"),
              (ch2.phase = "back"),
              (n.room = "gas"),
              switchTo("squatch", "g2-back"),
              (n.mo.x = -200),
              (n.sqPose = "hidden"),
              (x.spot = 60),
              (n.sq.x = ht.x),
              (n.sq.y = ht.y),
              n.pulse.clear(),
              n.pulse.add("backd"),
              (n.ctrl = !0));
          }),
        ]));
    }
    function DA() {
      ((n.ctrl = !1),
        (n.act = null),
        n.pulse.clear(),
        D.open(),
        roomLine("Squatch sneaks into the kitchen."),
        beginRoomWalk({
          outWho: "sq",
          exitX: -40,
          exitY: 470,
          fromLeft: !0,
          entryX: 120,
          entryY: 470,
          ctrlAfter: !1,
          arrive: () => {
            (n.room = "kitchen"), (n.scene = "G2k"), (n.sq.x = 120), (n.sq.y = 470), (n.sqPose = "stand"), (x.spot = -1);
          },
        }),
        J([
          cV(() => !n.roomWalk),
          v("sq", "Dishes! I'm GREAT at dishes."),
          N(() => {
            let beat = window.SSQ && window.SSQ.beat && window.SSQ.beat("ch2-diner");
            if (
              beat &&
              beat.open(() => ((ch2.phase = "wash1"), (ch2.done = 3), (ch2.held = -1), (ch2.jar = 30), J([v("blorp", "*sniff* ...It's SPOTLESS!"), v("gloop", "That goat washes FAST."), v("sq", "She thinks the goat did it.", "whisper"), N(e2)])))
            ) {
              ((ch2.phase = "wash1"), (n.chip = ch2Chip()));
              return;
            }
            ((ch2.phase = "wash1"), (ch2.peekT = 7), n.pulse.add("rail"), (n.ctrl = !0), (n.chip = ch2Chip()));
          }),
        ]));
    }
    function $h() {
      if ((ch2.scrub++, D.splash(), (ch2.dishN = Math.min(3, ch2.scrub)), (ch2.dishT = 1.05), ch2.scrub < 3)) return;
      if (ch2.phase === "wash5" && ch2.held === 6 && ch2.mopN < 3) {
        CA();
        return;
      }
      ((ch2.done = ch2.held),
        (ch2.held = -1),
        (ch2.scrub = 0),
        D.pickup(),
        n.pulse.delete("sink"),
        ch2.done === 2 && kV("blorp", "*sniff* ...It's SPOTLESS!"));
      let l = ch2.phase === "wash1" ? 3 : 6;
      if (ch2.done < l) {
        n.pulse.add("rail");
        return;
      }
      ((ch2.dishT = 0),
        (n.ctrl = !1),
        (ch2.warn = 0),
        (ch2.peek = 0),
        (n.act = null),
        J(
          l === 3
            ? [
                v("gloop", "That goat washes FAST."),
                N(() => {
                  ((ch2.jar = 30), D.pickup());
                }),
                v("sq", "She thinks the goat did it.", "whisper"),
                N(e2),
              ]
            : [
                v("gloop", "That goat washes FAST."),
                N(() => {
                  ((ch2.jar = 30), D.pickup());
                }),
                N(n2),
              ],
        ));
    }
    function CA() {
      ((ch2.dishT = 0),
        (ch2.scrub = 0),
        (ch2.greasy = !0),
        (n.ctrl = !1),
        (n.act = null),
        (n.sq.moving = !1),
        (ch2.warn = 0),
        (ch2.peek = 0),
        (ch2.peekT = 99),
        n.pulse.delete("sink"),
        J([
          v("sq", "This pot is GLUED with grease!"),
          v("sq", "Paws won't do it. Mops! Bring the mop!", "whisper"),
          N(() => {
            (D.open(),
              (n.sq.x = KV.x - 110),
              (n.sq.f = 1),
              (n.mo = { x: Ln.x + 10, y: 470, f: -1, walk: 0, moving: !1 }),
              (n.moPose = "stand"));
          }),
          v("mops", "Stand back, kiddo."),
          N(() => {
            (switchTo("mops", "g5-mop"), n.pulse.add("sink"), (n.ctrl = !0));
          }),
        ]));
    }
    function BA() {
      (ch2.mopN++,
        D.splash(),
        of(KV.x + E(-30, 30), 300, "#8fdcff"),
        !(ch2.mopN < 3) &&
          ((n.ctrl = !1),
          (n.act = null),
          (n.mo.moving = !1),
          (ch2.greasy = !1),
          n.pulse.delete("sink"),
          D.pickup(),
          J([
            v("mops", "Twenty years of floors. Pots are easy."),
            v("sq", "Shiny!"),
            cV((l) => mV(n.mo, 760, 520, 200, l)),
            N(() => {
              ((n.mo.x = 760),
                (n.mo.y = 520),
                (n.mo.f = -1),
                switchTo("squatch"),
                (ch2.peekT = 4),
                (ch2.scrub = 2),
                $h(),
                !de() && !n.q.length && (n.ctrl = !0));
            }),
          ])));
    }
    function V2() {
      ((ch2.bots = [
        { x: -40, y: 520, hx: 420, f: 1, look: 0 },
        { x: -120, y: 520, hx: 600, f: 1, look: 0 },
      ]),
        (ch2.botsIn = !0),
        (ch2.timer = 5.5),
        (ch2.phase = "g3hide"),
        n.pulse.add("kcrate"),
        (n.ctrl = !0));
    }
    function e2() {
      ((n.scene = "G3"),
        (ch2.phase = "g3"),
        J([
          v("gloop", "Ooh, my show!"),
          N(() => {
            ch2.tv = !0;
          }),
          v("tv", "WOOKIE SPOTTED IN SPACE! Last seen near Stormtop.", "pa"),
          v("gloop", "That broadcast. Pump bots! Check the back!"),
          N(V2),
        ]));
    }
    function GA(l) {
      if (ch2.botsIn) for (let o of ch2.bots) o.x = Math.min(o.hx, o.x + 150 * l);
    }
    function HA() {
      ((n.ctrl = !1),
        (n.act = null),
        (ch2.phase = "g3h"),
        J([
          cV(() => ch2.bots.every((l) => l.x >= l.hx)),
          N(() => {
            ((ch2.bots[0].f = 1), (ch2.bots[1].f = -1));
          }),
          v("bot", "You watch the crate."),
          v("bot2", "No, YOU watch the crate."),
          v("sq", "They're looking for ME.", "whisper"),
          N(() => {
            Ta("sneak-g3");
          }),
          N(t2),
        ]));
    }
    function t2() {
      ((n.scene = "G4"),
        (ch2.phase = "g4"),
        (n.room = "diner"),
        switchTo("mops", "g3-front"),
        (ch2.tv = !1),
        (n.mo = { x: 600, y: 500, f: -1, walk: 0, moving: !1 }),
        n.pulse.clear(),
        (n.ctrl = !1),
        J([
          v("mops", "I'm hungry. Let's ask Gloop what the jar covers."),
          N(() => {
            (n.pulse.add("jar"), n.pulse.add("counter"), (n.ctrl = !0));
          }),
        ]));
    }
    function LA() {
      ((n.ctrl = !1),
        (n.act = null),
        n.pulse.clear(),
        D.open(),
        roomLine("Mops brings the soup into the kitchen."),
        beginRoomWalk({
          outWho: "mo",
          exitX: 1010,
          exitY: 520,
          fromLeft: !0,
          entryX: 150,
          entryY: 520,
          ctrlAfter: !0,
          arrive: () => {
            (n.room = "kitchen"), (n.mo.x = 150), (n.mo.y = 520), (n.mo.f = 1), n.pulse.add("kcrate");
          },
          // EA counts argueT whenever the phase is g4k, even with control off. Arm it when the
          // walk ends, so the 2.4 s before the bots speak is the same as it was before the walk.
          done: () => {
            (ch2.phase = "g4k"), (ch2.argueT = 2.4), (ch2.out = -1);
          },
        }));
    }
    function PA() {
      ((n.ctrl = !1),
        (n.act = null),
        n.pulse.clear(),
        (ch2.has = ""),
        (ch2.sqBowl = "crate"),
        (ch2.phase = "g4l"),
        (ch2.botsIn = !1),
        D.grab(),
        (ch2.out = -1),
        (ch2.bots[0].f = 1),
        (ch2.bots[1].f = -1),
        (function () {
          let tail = [
            v("sq", "Soup! And a note...", "whisper"),
            v("mops", "...Eat up, kiddo.", "whisper"),
            N(() => {
              Ta("sneak-g4");
            }),
            v("gloop", "Bots! Go watch the dock."),
            cV((l) => {
              let o = !0;
              for (let i of ch2.bots) ((i.f = -1), (i.x -= 160 * l), i.x > -60 && (o = !1));
              return o;
            }),
            N(a2),
          ];
          let note = window.SSQ && window.SSQ.beat && window.SSQ.beat("ch2-note");
          if (!(note && note.open(() => J(tail)))) J([uV(0.5), { k: "panel", id: "note2" }, v("sq", "THE GUARDIANS FOUND ME IN SPACE!", "whisper"), { k: "panel", id: "stamp" }].concat(tail));
        })());
    }
    function a2() {
      ((n.scene = "G5k"),
        (ch2.bots = []),
        (ch2.botsIn = !1),
        (n.room = "kitchen"),
        switchTo("squatch", "g4-wash"),
        (n.mo = { x: 700, y: 500, f: -1, walk: 0, moving: !1 }),
        (n.moPose = "stand"),
        (ch2.sqBowl = "counter"),
        (n.sqPose = "stand"),
        (x.spot = -1),
        (n.sq.x = xe.x + 60),
        (n.sq.y = 520),
        (ch2.phase = "wash5"),
        (ch2.peekT = 4.5),
        n.pulse.clear(),
        n.pulse.add("rail"),
        (n.ctrl = !1),
        J([
          v("mops", "Hungry. I'll cook the tickets, then ask Gloop what the jar covers."),
          v("gloop", "The janitor is on those tickets."),
          N(() => {
            n.ctrl = !0;
          }),
        ]));
    }
    function n2() {
      ((n.scene = "G6"),
        (ch2.phase = "g6d"),
        (n.room = "diner"),
        (n.sqPose = "hidden"),
        (x.spot = -1),
        (n.sq.x = -200),
        switchTo("mops", "g5-jar"),
        (n.mo = { x: 600, y: 500, f: -1, walk: 0, moving: !1 }),
        n.pulse.clear(),
        (n.ctrl = !1),
        J([
          v("mops", "New jar. Thirty coins. Tank time."),
          N(() => {
            (n.pulse.add("jar"), (n.ctrl = !0));
          }),
        ]));
    }
    function l2() {
      ((n.ctrl = !1),
        (n.act = null),
        n.pulse.clear(),
        D.open(),
        roomLine("Mops goes out to the pump."),
        (n.room = "gas"),
        (ch2.phase = "g6"),
        (n.mo.x = po.x),
        (n.mo.y = po.y + 70),
        (n.mo.f = 1),
        (ch2.bots = [
          { x: 700, y: 500, hx: 700, f: -1, look: 0 },
          { x: 900, y: 520, hx: 900, f: -1, look: 0 },
        ]),
        (ch2.rust.x = 460),
        (ch2.rust.f = -1),
        (ch2.rust.pause = 0),
        (n.sqPose = "hidden"),
        (n.sq.x = -200),
        (n.sq.y = 470),
        (n.ctrl = !0));
    }
    function QA() {
      ((n.ctrl = !1),
        (n.act = null),
        (ch2.has = ""),
        (ch2.rust.nap = !0),
        J([
          v("rust", "Coins? Pump's yours."),
          N(() => {
            ((ch2.fuel = !0), D.zap());
          }),
          { k: "panel", id: "fuel" },
          v("mops", "Full tank."),
          v("mops", "Bots on the ramp. Squatch, sing from the crate!"),
          N(() => {
            ((n.sq.x = Sa.x), (n.sq.y = 470), (n.sqPose = "stand"), switchTo("squatch", "g6-lure"), n.pulse.add("lure"), (n.ctrl = !0));
          }),
        ]));
    }
    function YA() {
      ((n.ctrl = !1), (n.act = null), n.pulse.clear(), (x.sing = !1), Ta("sneak-g6"));
      let go = () =>
        J([
          N(() => {
            (ch2.caught === 0 && !n.found.has("ghost2") && (n.found.add("ghost2"), (n.stars += 250)), (B.nextBeat = "Ch3"));
          }),
          { k: "panel", id: "tally2" },
          N(aq),
        ]);
      let ride = window.SSQ && window.SSQ.beat && window.SSQ.beat("ch2-ride");
      if (ride && ride.open(go)) return;
      J([
        He(n.sq, C0.x - 40, 470, 170),
        v("sq", "Next stop: Phobos!"),
        N(() => {
          ((n.sqPose = "hidden"), (n.sq.x = C0.x - 40));
        }),
        He(n.mo, C0.x, 480, 170),
        v("mops", "The board says Phobos. Then Mars."),
        N(() => {
          n.moPose = "hidden";
        }),
        N(() => {
          (ch2.caught === 0 && !n.found.has("ghost2") && (n.found.add("ghost2"), (n.stars += 250)), (B.nextBeat = "Ch3"));
        }),
        { k: "panel", id: "tally2" },
        N(aq),
      ]);
    }
    function o2() {
      let l = ["postcard", "recipe"],
        o = ["pea", "employee"],
        i = ["sneak-g1", "sneak-g3", "sneak-g4", "sneak-g6"],
        s = ch2.caught;
      return [
        "Secrets found " + l.filter((q) => n.found.has(q)).length + "/" + l.length,
        "Funny finds " + o.filter((q) => n.found.has(q)).length + "/" + o.length,
        "Sneaky! " + i.filter((q) => n.found.has(q)).length + "/" + i.length,
        "Times caught " + s,
        ...(s === 0 ? [NEVER_CAUGHT, NEVER_CAUGHT_WHY] : [NEVER_CAUGHT_TODO]),
        "Chapter score \u2605 " + (n.stars - ch2.start),
        "Total \u2605 " + n.stars,
      ];
    }
    // Which room a Chapter 2 speaker is in. "" means the room the player sees (Gloop shows through a window in every room).
    function speakerRoom(l) {
      if (l === "rust") return "gas";
      if (l === "blorp") return "diner";
      if (l === "cook") return "kitchen";
      if (l === "bot" || l === "bot2") return ch2.bots && ch2.bots.length ? (ch2.phase === "g6" ? "gas" : "kitchen") : "";
      if (l === "sq") return sqAway() ? "kitchen" : "";
      return "";
    }
    // Where a voice from another room is heard: the door on that side.
    const EAR_DOORS = {
      kitchen: { diner: { x: 60, y: 330 }, gas: { x: 60, y: 330 } },
      diner: { kitchen: { x: 880, y: 330 }, gas: { x: 90, y: 340 } },
      gas: { diner: { x: 345, y: 340 }, kitchen: { x: 125, y: 340 } },
    };
    function earAt(l) {
      if (!n.scene.startsWith("G")) return null;
      let room = speakerRoom(l);
      if (room && room !== n.room) return (EAR_DOORS[n.room] && EAR_DOORS[n.room][room]) || { x: 60, y: 330 };
      let who = l === "sq" ? n.sq : l === "mops" ? n.mo : null;
      return who && (who.x < -100 || who.x > c + 100) ? { x: who.x < 0 ? 40 : c - 40, y: 330 } : null;
    }
    function IA(l) {
      if (!n.scene.startsWith("G")) return null;
      if (l === "cook") return { x: ch2.cookX || 640, y: (ch2.cookY || 530) - 110 };
      if (l === "gloop")
        // In the kitchen her lines sit just right of the order window, so the tickets in the pass stay readable.
        return n.room === "kitchen" ? { x: xt.x + 70, y: xt.y - 20 } : n.room === "gas" ? { x: 210, y: 180 } : { x: 480, y: 150 };
      if (l === "rust") return { x: ch2.rust.x, y: 360 };
      if (l === "blorp") return { x: Ma.x, y: 330 };
      if (l === "bot" || l === "bot2") {
        let o = ch2.bots[l === "bot" ? 0 : 1];
        return o ? { x: o.x, y: o.y - 90 } : { x: c / 2, y: 200 };
      }
      return null;
    }
    function KA(l, o, i, s, q) {
      let d = q ? -14 : 0;
      (e.save(),
        e.translate(l, o + d),
        e.scale(2.1, 2.1),
        m(-8, -6, 7, 20, 2),
        r("#2b3a67", 2),
        m(1, -6, 7, 20, 2),
        r("#2b3a67", 2),
        m(-14, -36, 28, 32, 9),
        r("#ff8a3d", 2.5),
        m(-9, -30, 18, 18, 3),
        r("#2b3a67", 2),
        F(-5, -28, 1.5, "#ffcf33"),
        F(5, -28, 1.5, "#ffcf33"),
        L(0, -48, 12),
        r("#f0bf93", 2.5),
        X(i * 3, -42, 7, 2.6),
        r("#7a4a2a", 1.2),
        F(i * 4 - 3, -51, 1.7, y),
        F(i * 4 + 4, -51, 1.7, y),
        m(-13, -64, 26, 10, 4),
        r("#e5533d", 2),
        m(i > 0 ? 6 : -20, -58, 14, 4, 2),
        r("#e5533d", 1.5),
        g("R", 0, -59, 6, "#ffffff", "center", 900),
        ch2.rustBowl && (X(0, -14, 11, 5), r("#ffffff", 2), X(0, -16, 9, 3), r("#b83a1d", 0)),
        e.restore(),
        q && g("!", l, o - 160, 40, "#e5533d", "center", 900));
    }
    let Ao = !1,
      $s = {},
      XA = {
        blorp: "EEK! A Squatch near my soup!",
        zip: "Whoa! A Squatch! ...Pretzel?",
        gloop: "A Squatch?! Back from the counter!",
        mom: "Is that... a very hairy goat?",
        dad: "Shoo, shaggy! Health rules!",
      },
      // The chip drawn on the last frame, for tests ("" when none).
      chipDrawn = "";
    function i2() {
      return n.on && p.state === "op" && !(n.cur && n.cur.k !== "bub");
    }
    function pf(l, o, i, s, q = !1) {
      if (Ao || !i2()) return;
      let d = q ? 300 : 165,
        A = (s >= 0 ? 0.3 : Math.PI - 0.3) + (q ? 0.12 : 0.28) * Math.sin(n.T * 0.9 + o * 0.013),
        T = o + s * 12,
        R = i - 60,
        P = n.T - ($s[l] ?? -9) < 1.6;
      if (
        (x.mops || Fh(T, R, A, q ? 0.3 : 0.42, d, q ? "sec" : "civ", P),
        q ||
          P ||
          !n.ctrl ||
          sqAway() ||
          n.sqPose === "hidden" ||
          n.sq.x < -100 ||
          n.T - ($s[l] ?? -9) < 3.5 ||
          !ch2InCone(40, T, R, A, 0.42, d))
      )
        return;
      $s[l] = n.T;
      let _ = n.room === "hall" ? o - B.camX : o;
      (n.sparks.push({ x: _ - 58, y: i - 200, t: 2.2, s: "!" }),
        kV(l, XA[l] || "!!"),
        l === "gloop" || l === "blorp" ? n.scene.startsWith("G") && sSec("diner", l) : l !== "zip" && false);
      let $ = n.sq.x - o,
        gV = n.sq.y - i,
        oe = Math.hypot($, gV) || 1,
        ve = sn();
      n.sqHop ||
        (n.sqHop = {
          x0: n.sq.x,
          y0: n.sq.y,
          x1: w(n.sq.x + ($ / oe) * 70, ve.x0, ve.x1),
          y1: w(n.sq.y + (gV / oe) * 40, ve.y0, ve.y1),
          t: 0,
          dur: 0.25,
        });
      n.log.push({ who: "", text: "[seen by " + l + "]", kind: "t" });
    }
    function _A(l, o, i) {
      if (Ao || !i2() || n.sq.x < -100) return;
      let s = i >= 0 ? 0.25 : Math.PI - 0.25,
        q = l + i * 12,
        d = o - 70,
        A = n.T - (n.heartT ?? -9) < 1.2;
      if (
        (Bl(q, d, s, 0.45, 190, A ? "rgba(255,95,168,.30)" : "rgba(255,170,200,.22)"),
        n.sqPose === "hidden" || n.T - (n.heartT ?? -9) < 2.5 || !vt(n.sq.x, n.sq.y - 40, q, d, s, 0.45, 190))
      )
        return;
      n.heartT = n.T;
      let T = n.room === "hall" ? l - B.camX : l;
      n.sparks.push({ x: T, y: o - 190, t: 1.6, s: "\u2665" });
    }
    function eq(l, o, i) {
      (i >= 1 && ch2.peek <= 0 && pf("gloop", l, o, -1),
        e.save(),
        e.translate(l, o),
        e.scale(i, i),
        XV(0, -30, 34, 34, 10, 3, n.T),
        wV("#7ad35a", 3),
        m(-18, -22, 36, 26, 6),
        r("#ffffff", 2.5));
      for (let s of [-10, 10]) (C([s, -58, s * 1.4, -78], y, 3), L(s * 1.4, -82, 8), r("#ffffff", 2.5), F(s * 1.4 + 1, -81, 3, y));
      (e.beginPath(),
        e.arc(0, -40, 10, 0.2, Math.PI - 0.2),
        (e.strokeStyle = y),
        (e.lineWidth = 2.5),
        e.stroke(),
        m(-20, -104, 40, 18, 8),
        r("#ffffff", 2.5),
        e.restore());
    }
    function FA(l, o) {
      (pf("blorp", l, o, l > 480 ? -1 : 1),
        C([l - 16, o, l - 10, o - 60], y, 4),
        C([l + 16, o, l + 10, o - 60], y, 4),
        X(l, o - 64, 28, 8),
        r("#e5533d", 3),
        X(l, o - 96, 26, 26),
        r("#a98bff", 3),
        C([l, o - 122, l + 6, o - 140], y, 3),
        F(l + 6, o - 142, 4, "#ffcf33"),
        X(l - 8, o - 100, 5, 6),
        r("#ffffff", 1.5),
        X(l + 10, o - 100, 5, 6),
        r("#ffffff", 1.5),
        F(l - 7, o - 99, 2, y),
        F(l + 11, o - 99, 2, y));
    }
    function f2(l, o, i) {
      if (o) {
        let A = Zh(l);
        seenCone(A.ox, A.oy, A.a, 0.6, A.len, i ? "rgba(229,83,61,.28)" : "rgba(255,207,51,.28)");
      }
      let { x: s, y: q, f: d } = l;
      (X(s, q, 30, 9),
        r("rgba(30,36,48,.18)", 0),
        m(s - 26, q - 70, 52, 62, 12),
        r("#e5533d", 3),
        m(s - 18, q - 60, 36, 22, 4),
        r("#8fdcff", 2.5),
        F(s + d * 8 - 4, q - 50, 3, y),
        F(s + d * 8 + 6, q - 50, 3, y),
        g("PUMP", s, q - 24, 10, "#ffffff", "center", 900),
        L(s - 14, q - 4, 7),
        r("#59657d", 2),
        L(s + 14, q - 4, 7),
        r("#59657d", 2),
        C([s, q - 70, s, q - 86], y, 3),
        F(s, q - 88, 4, l.look > 0 ? "#ffcf33" : "#2bc48a"));
    }
    function tq(l, o, i, s) {
      (Ys(l, o), i && ga(l, o - 58));
    }
    function kitchenPhase(ph) {
      // Phases whose work happens in the kitchen.
      return ["wash1", "wash5", "g3", "g3hide", "g3h", "g4k", "g4l"].includes(ph);
    }
    function sqAway() {
      // True while Mops is out front and Squatch is still back in the kitchen.
      return n.room === "diner" && !!x.mops && kitchenPhase(ch2.phase);
    }
    function soupOnHead() {
      // A steaming bowl of soup with a spoon, resting on Mops' head. Mops is drawn at scale he * 1.15;
      // his head is a circle at (17, -29), radius about 8.5, so its top is 37.5 units above his feet.
      let S = he * 1.15,
        f = n.mo.f || 1,
        hx = n.mo.x + 17 * S * f,
        top = n.mo.y - 37.5 * S,
        by = top + Math.sin(n.T * 3) * 1.5,
        cy = by - 20;
      n.soupAt = { x: hx - 28, w: 56, bottom: by, headTop: top };
      for (let i of [-12, 0, 12]) {
        let pts = [];
        for (let j = 0; j <= 6; j++) pts.push(hx + i + Math.sin(n.T * 4 + j + i) * 3, cy - 12 - j * 5);
        (C(pts, y, 5), C(pts, "#ffffff", 2.5));
      }
      (C([hx + 6 * f, cy - 4, hx + 24 * f, cy - 30], y, 7),
        C([hx + 6 * f, cy - 4, hx + 24 * f, cy - 30], "#c9ced8", 4),
        e.beginPath(),
        e.ellipse(hx, cy, 28, 20, 0, 0, Math.PI),
        e.closePath(),
        r("#ffffff", 3),
        X(hx, cy, 28, 7),
        r("#f2b84b", 3),
        L(hx - 8, cy - 1, 2.5),
        r("#e07b00", 0),
        L(hx + 9, cy + 1, 2),
        r("#7ad35a", 0));
    }
    function yn(l) {
      (n.moPose !== "hidden" &&
        n.mo.x > -100 &&
        l.push({
          y: n.mo.y,
          d: () => {
            Fe(n.mo.x, n.mo.y, he * 1.15, {
              f: n.mo.f,
              walk: n.mo.moving ? n.mo.walk : 0,
              mop: !(n.room === "kitchen" && !ch2.greasy && (ch2.phase === "wash5" || n.scene === "G5k")),
            });
            let o = n.mo.x + n.mo.f * 34,
              i = n.mo.y - 60;
            if (ch2.has === "coins") for (let s = 0; s < 4; s++) (X(o, i - s * 5, 10, 4), r("#ffcf33", 2));
            (ch2.has === "chili" && (X(o, i, 16, 8), r("#ffffff", 2.5), X(o, i - 3, 13, 4), r("#b83a1d", 0)),
              ch2.has === "soup" && soupOnHead());
          },
        }),
        n.sqPose === "ball" &&
          n.sq.x > -100 &&
          !sqAway() &&
          l.push({
            y: n.sq.y,
            d: () => {
              drawL2Ball(n.sq.x, n.sq.y - 16);
            },
          }),
        n.sqPose !== "hidden" &&
          n.sqPose !== "ball" &&
          n.sq.x > -100 &&
          !sqAway() &&
          l.push({
            y: n.sq.y,
            d: () => {
              Re(n.sq.x, n.sq.y, he * 1, { walk: n.sq.moving ? n.sq.walk : 0, f: n.sq.f });
            },
          }),
        n.sqPose === "hidden" &&
          x.spot === 62 &&
          l.push({
            y: n.sq.y,
            d: () => {
              (e.save(), e.translate(n.sq.x, n.sq.y), e.scale(1, 0.62), Re(0, 0, he, { f: n.sq.f, eyes: "closed" }), e.restore());
            },
          }));
    }
    function JA() {
      ((e.fillStyle = "#1e2430"), e.fillRect(0, 0, c, b));
      for (let A = 0; A < 26; A++) F((A * 113) % c, (A * 37) % 260, 1.6, "#ffffff");
      ((e.fillStyle = "#9c8f80"), e.fillRect(0, 370, c, b - 370), C([0, 370, c, 370], y, 4));
      for (let A = 0; A < 8; A++) (X(60 + A * 120, 600 - (A % 3) * 40, 22, 6), r("#8a7f74", 0));
      (m(30, 120, 340, 260, 10), r("#ffe3c4", 5), m(46, 66, 308, 50, 10), r("#2b3a67", 4));
      let l = Math.sin(n.T * 3) > -0.6;
      ((window.SSQ && window.SSQ.drawSignText ? window.SSQ.drawSignText(e, "GLOOP'S GAS & GRUB", 200, 92, l ? "#ff5fa8" : "#9c4f78") : g("GLOOP'S GAS & GRUB", 200, 92, 22, l ? "#ff5fa8" : "#9c4f78", "center", 900)),
        m(140, 170, 120, 80, 6),
        r("#8fdcff", 4),
        eq(200, 250, 0.7),
        m(140, 170, 120, 80, 6),
        r(null, 4),
        m(po.x - 36, 290, 72, 90, 4),
        r("#e5533d", 4),
        (window.SSQ && window.SSQ.drawSignText ? window.SSQ.drawSignText(e, "OPEN", po.x, 318, "#ffffff") : g("OPEN", po.x, 318, 12, "#ffffff", "center", 900)),
        m(Sa.x - 54, 300, 108, 80, 4),
        r("#a8743a", 4),
        (window.SSQ && window.SSQ.drawSignText ? window.SSQ.drawSignText(e, "KITCHEN", Sa.x, 322, y) : g("KITCHEN", Sa.x, 290, 10, y, "center", 900)));
      let o = C0;
      (m(o.x - 130, o.y - 90, 260, 120, 50), r("#dfe4ea", 5));
      for (let A of [-60, 0, 60]) (L(o.x + A, o.y - 40, 14), r("#8fdcff", 3));
      (e.beginPath(),
        e.moveTo(o.x - 34, o.y + 30),
        e.lineTo(o.x + 34, o.y + 30),
        e.lineTo(o.x + 50, o.y + 130),
        e.lineTo(o.x - 50, o.y + 130),
        e.closePath(),
        r("#b5bcc8", 3));
      let i = o.x - 120,
        s = o.y + 10;
      (m(i - 33, s - 30, 66, 54, 6),
        r("#59657d", 3),
        (window.SSQ && window.SSQ.drawSignText ? window.SSQ.drawSignText(e, "FUEL", i, s - 14, "#ffffff") : g("FUEL", i, s + 28, 10, "#ffffff", "center", 900)),
        m(i - 10, s - 2, 20, 16, 2),
        r(ch2.fuel ? "#2bc48a" : Math.sin(n.T * 5) > 0 ? "#e5533d" : "#59657d", 2));
      let q = [];
      (q.push({
        y: we.y,
        d: () => {
          (m(we.x - 42, we.y - 120, 84, 120, 8),
            r("#e5533d", 4),
            m(we.x - 28, we.y - 106, 56, 30, 4),
            r("#fff3d6", 2.5),
            (window.SSQ && window.SSQ.drawSignText ? window.SSQ.drawSignText(e, "GAS", we.x, we.y - 91, "#e5533d") : g("GAS", we.x, we.y - 91, 14, "#e5533d", "center", 900)),
            (window.SSQ && window.SSQ.drawSignText ? window.SSQ.drawSignText(e, "COINS\nONLY", we.x, we.y - 50, "#ffffff") : g("COINS ONLY", we.x, we.y - 56, 8, "#ffffff", "center", 900)));
          let A = ch2.hose ? n.mo.x + n.mo.f * 30 : ch2.fuel ? -1 : we.x + 46,
            T = ch2.hose ? n.mo.y - 60 : we.y - 50;
          A > 0 &&
            (e.beginPath(),
            e.moveTo(we.x + 42, we.y - 70),
            e.quadraticCurveTo((we.x + A) / 2, Math.max(we.y + 20, T + 60), A, T),
            (e.strokeStyle = y),
            (e.lineWidth = 6),
            e.stroke(),
            m(A - 6, T - 10, 12, 20, 3),
            r("#59657d", 2));
        },
      }),
        q.push({ y: ht.y, d: () => tq(ht.x, ht.y, n.sqPose === "hidden" && x.spot === 60, "crateg") }),
        (ch2.phase === "g6" || n.scene === "G6") &&
          q.push({
            y: _e.y,
            d: () => {
              (tq(_e.x, _e.y, n.sqPose === "hidden" && x.spot === 61, "lure"),
                x.sing && x.spot === 61 && Pt(_e.x + 30, _e.y - 110 - ((n.T * 30) % 30)));
            },
          }),
        q.push({ y: TA.y, d: () => {} }));
      let d = ch2.rust;
      q.push({
        y: 470,
        d: () => {
          if (!x.mops && !d.nap && !de()) {
            let A = Jh();
            seenCone(A.ox, A.oy, A.a, 0.85, 280, ch2.sec ? "rgba(229,83,61,.34)" : "rgba(255,207,51,.26)");
          }
          KA(d.x, 470, d.f, d.nap, !!ch2.sec);
          if (ch2.sec) {
            (m(ch2.sec.x - 16, ch2.sec.y - 70, 32, 54, 8), r("#3478f6", 3), g("SEC", ch2.sec.x, ch2.sec.y - 78, 12, "#ffffff", "center", 900));
          }
        },
      });
      for (let A of ch2.bots) q.push({ y: A.y, d: () => f2(A, A.look <= 0, A.look <= 0) });
      (yn(q), q.sort((A, T) => A.y - T.y).forEach((A) => A.d()));
    }
    function ZA() {
      ((e.fillStyle = "#ffe9d6"), e.fillRect(0, 0, c, 380));
      for (let o = 0; o < c; o += 40)
        for (let i = 380; i < b; i += 40) ((e.fillStyle = ((o + i - 380) / 40) % 2 ? "#e0c595" : "#d1b27f"), e.fillRect(o, i, 40, 40));
      if (
        (C([0, 380, c, 380], y, 4),
        g("GLOOP'S", 620, 44, 26, "#ff5fa8", "center", 900),
        m(oa.x - 80, 84, 160, 150, 4),
        r("#c9a227", 4),
        m(oa.x - 72, 92, 144, 134, 2),
        r("#fffaf0", 2),
        ch2.flipFrame
          ? ((window.SSQ && window.SSQ.drawSignText ? window.SSQ.drawSignText(e, "EMPLOYEE\nOF THE\nMONTH", oa.x, 128, y) : (g("EMPLOYEE", oa.x, 108, 9, y, "center", 900), g("OF THE MONTH", oa.x, 120, 7, y, "center", 900))),
            C([oa.x, 168, oa.x, 206], "#a8743a", 4),
            XV(oa.x, 202, 14, 6, 10, 3, 0),
            wV("#dfe4ea", 2))
          : (e.save(), e.translate(oa.x, 159), e.rotate(0.3), m(-30, -36, 60, 72, 2), r("#d9c7a3", 2.5), e.restore()),
        m(800, 70, 130, 90, 8),
        r("#2b3a67", 4),
        m(810, 80, 110, 70, 4),
        r(ch2.tv ? "#8fdcff" : "#1e2430", 2),
        ch2.tv &&
          (g("NEWS", 865, 96, 12, "#e5533d", "center", 900),
          XV(865, 128, 14, 14, 9, 3, 0),
          wV("#8b4a1c", 2),
          g("?", 865, 128, 14, "#ffffff", "center", 900)),
        m(Cl.x - 58, 240, 116, 140, 4),
        r("#cfd8e3", 4),
        L(Cl.x, 280, 16),
        r("#8fdcff", 3),
        (window.SSQ && window.SSQ.drawSignText ? window.SSQ.drawSignText(e, "KITCHEN", Cl.x, 322, y) : g("KITCHEN", Cl.x, 230, 10, y, "center", 900)),
        m(18, 260, 64, 120, 4),
        r("#e5533d", 4),
        (window.SSQ && window.SSQ.drawSignText ? window.SSQ.drawSignText(e, "EXIT", 50, 300, "#ffffff") : g("EXIT", 48, 300, 12, "#ffffff", "center", 900)),
        eq(480, 290, 1.25),
        m(640, 210, 90, 56, 6),
        r("#59657d", 3),
        g("$", 685, 238, 18, "#ffcf33", "center", 900),
        e.save(),
        e.translate(B0.x + 30, 190),
        e.rotate(-0.12),
        m(ch2.flipCard ? -72 : -38, -22, ch2.flipCard ? 144 : 76, 44, 3),
        r(ch2.flipCard ? "#fff3d6" : "#ff8a3d", 2.5),
        ch2.flipCard
          ? ((window.SSQ && window.SSQ.drawSignText ? window.SSQ.drawSignText(e, "Greetings", 0, -11, y) : g("Greetings", 0, -6, 8, y, "center", 900)), (window.SSQ && window.SSQ.drawSignText ? window.SSQ.drawSignText(e, "from MARS!", 0, 12, "#e5533d") : g("from MARS!", 0, 6, 8, "#e5533d", "center", 900)))
          : (window.SSQ && window.SSQ.drawSignText ? window.SSQ.drawSignText(e, "MARS", 0, 0, "#ffffff") : g("MARS", 0, 0, 11, "#ffffff", "center", 900)),
        e.restore(),
        ch2.reg)
      )
        for (let o = 0; o < ch2.reg / 10; o++) (X(672 + o * 6, 204 - o * 3, 8, 3), r("#ffcf33", 1.5));
      (m(150, 320, 660, 60, 6),
        r("#e5533d", 4),
        m(140, 306, 680, 18, 6),
        r("#fff3d6", 3),
        m(Dl.x - 30, 250, 60, 56, 8),
        r("rgba(200,235,255,.7)", 3),
        (window.SSQ && window.SSQ.drawSignText ? window.SSQ.drawSignText(e, "TIPS", Dl.x, 262, y) : g("TIPS", Dl.x, 262, 9, y, "center", 900)));
      for (let o = 0; o < ch2.jar / 10; o++) (X(Dl.x, 298 - o * 6, 12, 4), r("#ffcf33", 1.5));
      (X(Ma.x, 304, 30, 7),
        r("#ffffff", 2.5),
        ch2.cloche
          ? (F(Ma.x, 299, 4, "#2bc48a"),
            e.save(),
            e.translate(Ma.x - 40, 270),
            e.rotate(-0.5),
            e.beginPath(),
            e.arc(0, 0, 22, Math.PI, 0),
            e.closePath(),
            r("#dfe4ea", 3),
            e.restore())
          : (e.beginPath(), e.arc(Ma.x, 302, 26, Math.PI, 0), e.closePath(), r("#dfe4ea", 3), F(Ma.x, 274, 4, y)));
      let l = [];
      (l.push({ y: 470, d: () => FA(Ma.x, 470) }), yn(l), l.sort((o, i) => o.y - i.y).forEach((o) => o.d()));
    }
    function WA() {
      ((e.fillStyle = "#e8f4ff"), e.fillRect(0, 0, c, 380));
      for (let d = 0; d < c; d += 48) C([d, 0, d, 380], "#d2e4f3", 2);
      ((e.fillStyle = "#cfd8e3"),
        e.fillRect(0, 380, c, b - 380),
        C([0, 380, c, 380], y, 4),
        ch2.rumbleT > 0 && (X(n.sq.x, n.sq.y - 36, 16, 9), r("#f2b84b", 2)),
        ch2.greasy &&
          x.mops &&
          (m(n.mo.x - 30, n.mo.y - 78, 60, 24, 6), r("#8fdcff", 3), (window.SSQ && window.SSQ.drawSignText ? window.SSQ.drawSignText(e, "MOP", n.mo.x, n.mo.y - 66, "#1e2430") : g("MOP", n.mo.x, n.mo.y - 66, 14, "#1e2430", "center", 800))),
        !x.mops &&
          (ch2.phase === "wash1" || ch2.phase === "wash5") &&
          (m(n.sq.x + 16, n.sq.y - 52, 14, 9, 3), r("#f2c14e", 2), m(n.sq.x + 6, n.sq.y - 34, 12, 8, 4), r("#e7b08a", 2)),
        X(66, 404, 40, 6),
        r("rgba(30,36,48,.16)", 0),
        X(530, 408, 340, 6),
        r("rgba(30,36,48,.14)", 0),
        X(860, 406, 70, 5),
        r("rgba(30,36,48,.14)", 0),
        m(16, 100, 100, 280, 6),
        r("#e5533d", 4),
        m(22, 124, 88, 150, 4),
        r("#c94432", 2),
        (window.SSQ && window.SSQ.drawSignText ? window.SSQ.drawSignText(e, "DINER", 66, 210, "#ffffff") : g("DINER", 66, 210, 16, "#ffffff", "center", 900)),
        m(128, 286, 820, 94, 4),
        r("#c5ced8", 3),
        m(128, 286, 820, 28, 3),
        r("#e7eef4", 3),
        m(128, 360, 820, 20, 2),
        r("#8b97a6", 2),
        m(360, 214, 140, 72, 4),
        r("#d5e4f0", 3));
      (m(500, 44, 300, 210, 8),
        r("#2c3544", 5),
        m(514, 58, 272, 180, 4),
        r("#ffd7a0", 3),
        g("ORDERS", 650, 72, 16, "#1e2430", "center", 900),
        e.save(),
        e.beginPath(),
        e.rect(514, 58, 272, 180),
        e.clip(),
        windowWatch() ? (e.translate(650, 200), e.scale(1.45, 1.45)) : (e.translate(744, 176), e.scale(1, 1)),
        XV(0, -30, 34, 34, 10, 3, n.T),
        wV("#7ad35a", 3),
        m(-18, -22, 36, 26, 6),
        r("#ffffff", 2.5));
      for (let horn of [-10, 10])
        (C([horn, -58, horn * 1.4, -78], y, 3), L(horn * 1.4, -82, 8), r("#ffffff", 2.5), F(horn * 1.4 + 1, -81, 3, y));
      (e.beginPath(),
        e.arc(0, -40, 10, 0.2, Math.PI - 0.2),
        (e.strokeStyle = y),
        (e.lineWidth = 2.5),
        e.stroke(),
        m(-16, -50, 32, 12, 3),
        r("#ffffff", 2.5),
        e.restore(),
        windowWatch() &&
          (e.save(),
          (e.lineWidth = 14),
          (e.strokeStyle = Math.floor(n.T * 4) % 2 ? "#ffcf33" : "#e5533d"),
          e.strokeRect(500, 44, 300, 210),
          e.restore(),
          g("!", 822, 90, 44, "#e5533d", "center", 900)),
        m(520, 236, 260, 16, 3),
        r("#a8743a", 3),
        C([540, 252, 540, 286], "#a8743a", 4),
        C([760, 252, 760, 286], "#a8743a", 4),
        m(560, 298, 96, 18, 3),
        r("#e6c48a", 2),
        C([590, 302, 630, 312], "#8b97a6", 2));
      (m(748, 290, 112, 22, 3),
        r("#2a3344", 3),
        [
          [768, 296],
          [804, 296],
          [768, 306],
          [804, 306],
        ].forEach(([bx, by]) => {
          (L(bx, by, 6), r("#1e2430", 2), L(bx, by, 2), r("#8b97a6", 0));
        }),
        [762, 786, 810, 834].forEach((kx) => {
          (L(kx, 322, 4), r("#e7eef4", 2));
        }),
        m(756, 330, 96, 42, 4),
        r("#2a3344", 3),
        m(786, 338, 36, 20, 2),
        r("#1e2430", 2),
        m(798, 360, 14, 4, 1),
        r("#c5ced8", 1),
        (ch2.cooked || 0) > 0 && (L(786, 298, 4), r("#e5533d", 0)));
      (m(880, 286, 68, 8, 2),
        r("#a8743a", 2),
        C([890, 286, 890, 270], "#a8743a", 4),
        C([938, 286, 938, 270], "#a8743a", 4),
        m(882, 262, 64, 10, 2),
        r("#a8743a", 2),
        [-22, 0, 22].forEach((dx, i) => {
          (m(914 + dx - 7, 234, 14, 28, 3),
            r("#f4fbff", 2),
            m(914 + dx - 5, 240, 10, 16, 2),
            r(n.found.has("recipe") ? ["#e5533d", "#ffcf33", "#2bc48a"][i] : "rgba(232,244,255,.85)", 1),
            m(914 + dx - 6, 230, 12, 6, 2),
            r("#c5ced8", 1));
        }));
      let l = ch2.phase === "wash5" || n.scene === "G5k" || n.scene === "G6" ? 3 : 0,
        o = Math.max(0, l + 3 - Math.max(ch2.done, ch2.held > 0 ? ch2.held : 0) - (ch2.cooked || 0)),
        shown = Math.min(3, o),
        pitch = 72,
        cardW = 64,
        cardH = 74,
        right = 692;
      shown > 0 && C([right - (shown - 1) * pitch - cardW / 2 - 8, 96, right + cardW / 2 + 8, 96], "#3d4c63", 8);
      for (let d = 0; d < shown; d++) {
        let tx = right - (shown - 1 - d) * pitch,
          num = l + 3 - o + d + 1;
        (m(tx - cardW / 2, 104, cardW, cardH, 4),
          r("#fffaf0", 3),
          C([tx, 96, tx, 104], y, 3),
          g("#" + num, tx, 132, 30, y, "center", 900),
          d === 0 && (m(tx - 14, 156, 28, 8, 4), r("#1e2430", 0)));
      }
      if (shown > 0) {
        let hx = right - (shown - 1) * pitch - cardW / 2 - 18, hy = 148;
        (C([hx + 36, 188, hx, hy], "#7ad35a", 8), L(hx, hy, 8), r("#e7b08a", 3));
      }
      (n.act && n.act.verb === "GRAB" && (m(400, 248, 88, 28, 10), r("#2bc48a", 3), g("GRAB", 444, 262, 16, "#ffffff", "center", 900)),
        ch2.rumbleT > 0 && (X(n.sq.x, n.sq.y - 18, 22, 10), r("#f2b84b", 2)));
      (C([KV.x, 316, KV.x, 298, KV.x + 26, 298], "#8b97a6", 5),
        L(KV.x + 26, 304, 5),
        r("#8fdcff", 2),
        m(KV.x - 50, 320, 100, 22, 6),
        r("#8fdcff", 3));
      let i = Math.max(0, l + 3 - ch2.done - (ch2.held > 0 ? 1 : 0));
      for (let d = 0; d < Math.min(3, i); d++) (X(KV.x - 90, 324 - d * 8, 22, 6), r("#d9c7a3", 2), F(KV.x - 96, 322 - d * 8, 3, "#8b5a3c"));
      if (ch2.held === 6 && ch2.phase === "wash5")
        if (
          (m(KV.x - 30, 296, 60, 34, 8),
          r("#8a93a3", 3),
          C([KV.x - 30, 304, KV.x - 46, 300], y, 4),
          C([KV.x + 30, 304, KV.x + 46, 300], y, 4),
          ch2.mopN < 3)
        ) {
          for (let [d, A, T] of [
            [-14, 6, 7],
            [6, 12, 9],
            [16, 2, 5],
            [-4, -2, 5],
          ])
            (X(KV.x + d, 300 + A, T, T * 0.7), r("#6b4a1c", 0));
          g("GREASY", KV.x - 86, 262, 22, "#6b4a1c", "center", 900);
        } else for (let d = 0; d < 3; d++) g("\u2726", KV.x - 20 + d * 20, 292 - (d % 2) * 8, 14, "#3478f6", "center", 900);
      else if (ch2.held > 0) {
        (X(KV.x, 324, 22, 6), r(ch2.scrub ? "#ffffff" : "#d9c7a3", 2));
        for (let d = 0; d < 3; d++) F(KV.x - 18 + d * 14, 312 - ((n.T * 20 + d * 7) % 16), 4, "rgba(255,255,255,.9)");
      }
      for (let d = 0; d < ch2.done; d++) (m(KV.x + 70 + (d % 3) * 14, 290 - Math.floor(d / 3) * 14, 6, 30, 3), r("#ffffff", 2));
      ch2.sqBowl === "counter" && (X(KV.x + 108, 324, 14, 6), r("#ffffff", 2));
      ch2.peek > 0 &&
        !x.mops &&
        (seenCone(xt.x, xt.y + 30, 1.95, 0.75, 520, "rgba(229,83,61,.45)", 0, 0, 50), g("GLOOP", xt.x, 160, 14, "#b91c1c", "center", 800));
      // R99: "Order up?" is a faint dashed preview of where her look will land, not the real cone. It leaves conesDrawn alone.
      ch2.warn > 0 && !(ch2.peek > 0) && !x.mops && (e.save(), e.setLineDash([12, 10]), seenCone(xt.x, xt.y + 30, 1.95, 0.75, 520, "rgba(229,83,61,.10)", "rgba(185,28,28,.55)", !0), conesDrawn.pop(), e.restore());
      let s = [];
      s.push({
        y: xe.y,
        d: () => {
          (tq(xe.x, xe.y, n.sqPose === "hidden" && x.spot === 63, "kcrate"),
            ch2.sqBowl === "crate" &&
              (X(xe.x + 10, xe.y - 92, 16, 6), r("#ffffff", 2), m(xe.x - 26, xe.y - 98, 16, 10, 2), r("#fff3d6", 1.5)),
            n.act &&
              n.act.verb === "LEAVE SOUP" &&
              (m(128, 300, 108, 32, 8),
              r("#fffaf0", 3),
              g("LEAVE SOUP", 182, 316, 16, "#1e2430", "center", 800),
              C([182, 332, 170, 360], "#1e2430", 3)));
        },
      });
      let q = ch2.phase === "g4k";
      for (let d = 0; d < ch2.bots.length; d++) {
        let A = ch2.bots[d];
        s.push({ y: A.y, d: () => f2(A, q && ch2.out === d, !0) });
      }
      (ch2.cook &&
        ch2.cook !== "gone" &&
        s.push({
          y: ch2.cookY || 530,
          d: () => {
            ((ch2.cookX = ch2.cookX || 640),
              (ch2.cookY = ch2.cookY || 530),
              ch2.cook === "down"
                ? (X(ch2.cookX, ch2.cookY, 46, 14), r("#7ad35a", 3), g("out cold", ch2.cookX, ch2.cookY - 28, 12, "#1e2430", "center", 800))
                : (m(ch2.cookX - 14, ch2.cookY - 78, 28, 52, 10),
                  r("#7ad35a", 3),
                  L(ch2.cookX, ch2.cookY - 96, 14),
                  r("#d5f0b0", 3),
                  ch2.cook === "scream" && g("AAAAH!", ch2.cookX, ch2.cookY - 120, 18, "#b91c1c", "center", 900)));
          },
        }),
        yn(s),
        s.sort((d, A) => d.y - A.y).forEach((d) => d.d()));
      n.act &&
        n.act.verb === "LEAVE SOUP" &&
        (m(128, 300, 108, 32, 8),
        r("#fffaf0", 3),
        g("LEAVE SOUP", 182, 316, 16, "#1e2430", "center", 800),
        C([182, 332, 170, 360], "#1e2430", 3));
    }
    function $A(l) {
      if (l.startsWith("tk")) {
        let o = +l.slice(2);
        (e.save(),
          e.translate(480, 320),
          e.rotate(-0.03),
          m(-150, -200, 300, 400, 6),
          r("#fffaf0", 5),
          g("ORDER #" + o, 0, -150, 30, y, "center", 900),
          C([-120, -120, 120, -120], y, 2));
        let i = ["", "Chili bowl", "Soup bowl", "Big cake plate", "Chili bowl", "Space salad", "Pie dish"][o] || "Plate";
        return (g(i, 0, -70, 26, "#e5533d", "center", 900), g("WASH IT!", 0, 120, 30, "#3478f6", "center", 900), e.restore(), !0);
      }
      if (l === "postcard") {
        (e.save(),
          e.translate(480, 320),
          e.rotate(-0.04),
          m(-260, -170, 520, 340, 10),
          r("#fff3d6", 5),
          g("Greetings from MARS!", 0, -120, 34, "#e5533d", "center", 900),
          g("Big furry " + (window.SSQ && window.SSQ.snack ? window.SSQ.snack("family") : "Cakes") + "!", 0, -60, 26, y, "center", 800));
        for (let o = 0; o < 3; o++) (X(-60 + o * 4, 50 - o * 16, 70, 18), r("#e8a548", 3));
        return (
          XV(-56, 4, 30, 12, 10, 4, 0),
          wV("#8b4a1c", 2),
          g("Wish you were here \u2014 B.", 120, 130, 20, "#59657d", "center", 700),
          e.restore(),
          !0
        );
      }
      if (l === "recipe")
        return (
          e.save(),
          e.translate(480, 320),
          m(-230, -190, 460, 380, 10),
          r("#fffaf0", 5),
          g("GLOOP'S CHILI", 0, -140, 32, "#e5533d", "center", 900),
          ["2 cups moon beans", "1 comet pepper", "a pinch of sasquatch hair", "(DON'T TELL)"].forEach((o, i) =>
            g(o, 0, -70 + i * 48, i === 2 ? 26 : 22, i === 2 ? "#b91c1c" : y, "center", i === 2 ? 900 : 700),
          ),
          e.restore(),
          !0
        );
      if (l === "stamp") {
        (e.save(),
          e.translate(480, 320),
          m(-220, -160, 440, 320, 8),
          r("#fffaf0", 5),
          g("the note", 0, -110, 18, "#8a93a3", "center", 700));
        let s = Math.min(1, (n.panelT || 0) / 2.4);
        (e.save(),
          e.translate(30, -70 + 150 * s),
          m(-26, -8, 52, 34, 14),
          r("#e7d3b0", 3),
          e.restore(),
          (e.globalAlpha = s),
          L(24, 36, 18),
          r("#8b4a1c", 0),
          L(6, 14, 7),
          r("#8b4a1c", 0),
          L(42, 14, 7),
          r("#8b4a1c", 0),
          L(24, 8, 6),
          r("#8b4a1c", 0),
          e.restore());
        return !0;
      }
      if (l === "note2") {
        (e.save(),
          e.translate(480, 320),
          e.rotate(0.03),
          m(-220, -150, 440, 300, 8),
          r("#fffaf0", 5),
          g("You're not alone", 0, -70, 36, y, "center", 900),
          g("out here.", 0, -20, 36, y, "center", 900),
          g("\u2014 The Guardians", 60, 60, 26, y, "center", 800));
        for (let [o, i] of [
          [130, 100],
          [150, 90],
          [165, 100],
          [178, 112],
        ])
          (X(o, i, 5, 6), r("#8b4a1c", 0));
        return (X(150, 116, 14, 11), r("#8b4a1c", 0), e.restore(), !0);
      }
      return l === "fuel"
        ? (e.save(),
          e.translate(480, 320),
          m(-220, -160, 440, 320, 16),
          r("#59657d", 5),
          g("FUEL", 0, -110, 30, "#ffffff", "center", 900),
          e.beginPath(),
          e.arc(0, 60, 130, Math.PI, 0),
          (e.strokeStyle = "#dfe4ea"),
          (e.lineWidth = 18),
          e.stroke(),
          e.beginPath(),
          e.arc(0, 60, 130, Math.PI, Math.PI * 2),
          (e.strokeStyle = "#2bc48a"),
          (e.lineWidth = 18),
          e.stroke(),
          C([0, 60, 110, 0], "#e5533d", 6),
          g("FULL", 0, 110, 34, "#2bc48a", "center", 900),
          e.restore(),
          !0)
        : l === "tally2"
          ? (e.save(),
            e.translate(480, 320),
            m(-260, -230, 520, 460, 16),
            r("#fff3d6", 5),
            g("CHAPTER 2 \xB7 GAS STOP", 0, -190, 28, y, "center", 900),
            o2().forEach((o, i) => tallyLine(o, 0, -145 + i * 50, 24, 460, o.startsWith("Never caught!") || o === NEVER_CAUGHT_WHY ? "#2bc48a" : y)),
            e.restore(),
            !0)
          : !1;
    }
// One capture rule for every chapter (Brian's D1, 2026-11-07): the capture table, capture(), shoo(), "They lost you.", and the checkpoint tables for Chapters 1, 3 and 4.
    // The rule: someone sees Squatch, security comes, and he has time to hide. If he hides, security leaves and
    // "They lost you." shows. If security reaches him, capture() shows the LOCKUP card (who saw him and where),
    // the captor's joke, and the section restarts from its checkpoint with coins and stars kept.
    // A bot that sees Mops shoos him (Brian's D9): his plain lines, then back to his place. No LOCKUP, no stars.
    // Every catch in every chapter goes through capture() or shoo(). tests/capture-rule.mjs checks that.
    // Wording waits for Brian's yes (docs/PHASE-1-LINES-FOR-BRIAN.md rows 8.x, docs/PHASE-3-LINES-FOR-BRIAN.md rows 19.x).
    const CAPTURES = {
      // Chapter 1 (the lobby rows are the night out, D15: docs/CHAPTER-1-LINES-FOR-BRIAN.md)
      lobbyvent: { cause: "Fur went into the vent. Alarm.", joke: () => kh() },
      lobbykid: { cause: "A kid saw Squatch in the lobby. Security caught him.", joke: () => kh() },
      lobbyexec: { cause: "A man in a suit saw Squatch in the lobby. Security caught him.", joke: () => kh() },
      lobbyclerk: { cause: "The snack clerk saw Squatch in the lobby. Security caught him.", joke: () => kh() },
      deck: { cause: "A tourist saw Squatch on the deck. Security caught him.", joke: () => kh() },
      vent: { cause: "The vent alarm saw Squatch on the deck. Security caught him.", joke: () => kh() },
      s6: { cause: "A tourist saw Squatch in the hall. Security caught him.", joke: () => kh() },
      hallbot: { cause: "A bot saw Squatch in the hall. Security caught him.", joke: () => kh() },
      delivery: { cause: "A robot saw him.", joke: () => kh() },
      hallvent: { cause: "The vent alarm saw Squatch in the hall. Security caught him.", joke: () => kh() },
      lure9: { cause: "The bot saw Squatch in the box. Security caught him.", joke: () => kh() },
      lure11: { cause: "The bot saw Squatch behind the plant. Security caught him.", joke: () => kh() },
      // Chapter 2
      pump: { cause: "A pump bot saw Squatch on the lot. Security caught him.", joke: () => [v("bot", "Report him or fuel him?"), v("sq", (window.SSQ && window.SSQ.snack ? window.SSQ.snack("family") : "Cakes") + ". Park the nozzle.")] },
      diner: { cause: "Gloop saw Squatch at the counter. Security caught him.", joke: () => [v("gloop", "Counter's closed. Lockup's open."), v("sq", "I'll take it to go.")] },
      blorp: { cause: "Blorp saw Squatch in the diner. Security caught him.", joke: () => [v("gloop", "Counter's closed. Lockup's open."), v("sq", "I'll take it to go.")] },
      sink: { cause: "Gloop saw Squatch at the sink. Security caught him.", joke: () => [v("gloop", "The window caught the sink."), v("sq", "Next time I roll.")] },
      rust: { cause: "Rusty saw Squatch by the pump. Security caught him.", joke: () => [v("rust", "Parked you. Still no coins."), v("sq", "I'll take the pen over the pump.")] },
      lure: {
        cause: "A pump bot saw Squatch in the crate. Security caught him.",
        joke: () => [v("bot2", "WOOKIE?!"), v("mops", "Just a fuzzy mop! Over here! Very fuzzy."), v("bot", "...Back to the pump.")],
      },
      bots3: {
        cause: "A pump bot saw Squatch in the kitchen. Security caught him.",
        joke: () => [v("bot", "WOOKIE?!"), v("gloop", "That's the dish goat, you rust buckets!"), v("bot2", "...Re-scanning.")],
      },
      // (the ramp's two catches, the barrel and the ramp, are in its piece since 2026-12-11: pieces/ramp.html, the same lines)
    };
    // The LOCKUP card's last line, on the card in every chapter.
    function lockupCause(by) {
      return (CAPTURES[by] && CAPTURES[by].cause) || "Security caught Squatch.";
    }
    // Counts a catch for the chapter's ghost bonus (no catches = +250). Stars are never taken away.
    function countCatch() {
      let s = n.scene || "";
      s[0] === "G"
        ? ch2.caught++
        : s[0] === "P"
          ? Q.caught++
          : s[0] === "M"
            ? (H.caught++, H.miss++)
            : s === "S1L"
              ? aV.caught++
              : x.caught++;
      x.ghost = !1;
    }
    function stopChases() {
      ((ch2.sec = null), aV.sec && (aV.sec.mode = "caught"));
      FV.on && FV.bot && ((FV.bot.x = FV.hx), (FV.bot.y = FV.hy));
      ((FV.on = !1), (n.sirenT = -9), n.chip === "Hide!" && (n.chip = FV.chip));
    }
    // The one capture: LOCKUP card with the cause, the captor's joke, then the section restarts.
    function capture(by) {
      // Once per catch: nothing new while its card is up or waiting.
      if ((n.cur && n.cur.id === "jail") || n.q.some((q) => q.id === "jail")) return;
      let c = CAPTURES[by];
      ((n.jailBy = by),
        (n.ctrl = !1),
        (n.act = null),
        (n.sq.moving = !1),
        (n.mo.moving = !1),
        (x.sing = !1),
        stopChases(),
        countCatch(),
        D.caught(),
        Dt("caught", "", by, "caught"),
        J([
          ...((window.SSQ && window.SSQ.catchMoment && window.SSQ.catchMoment()) || []), { k: "card", id: "jail", text: "LOCKUP", by, cause: lockupCause(by) },
          ...(c ? c.joke() : []),
          N(restartSection),
        ]));
    }
    // A bot sees Mops (Brian's D9): his lines, then back to his place. It counts for the ghost bonus as before.
    function shoo(place, lines) {
      ((n.ctrl = !1),
        (n.act = null),
        (n.sq.moving = !1),
        (n.mo.moving = !1),
        (x.sing = !1),
        countCatch(),
        D.caught(),
        Dt("shoo", "", "shoo", "shoo"),
        J([
          ...lines,
          N(() => {
            (place(), (n.ctrl = !0));
          }),
        ]));
    }
    // Security left without finding him.
    function lostYou() {
      (hudNote("They lost you.", 2.5), Dt("safe", "", "They lost you.", "safe"));
    }
    // Restart the current section from its checkpoint; coins, the register, stars and finds are kept.
    function restartSection() {
      // g4l restarts at wash5 with the soup already left in the crate: the soup is not handed back.
      let dropSoup = (n.scene || "")[0] === "G" && ch2.phase === "g4l",
        jar = ch2.jar,
        reg = ch2.reg,
        has = ch2.has,
        stars = n.stars,
        found = new Set(n.found);
      (reSec(), (ch2.jar = jar), (ch2.reg = reg), (ch2.has = dropSoup ? "" : has), (n.stars = stars), (n.found = found));
    }
    // The chapter bonus for no catches (the old "GHOST BONUS"). Only a catch clears it (a capture, or a bot
    // shooing Mops); being seen and getting away does not. Amount and rule unchanged (Brian, 2026-11-07).
    const NEVER_CAUGHT = "Never caught! +250",
      NEVER_CAUGHT_WHY = "Squatch got through this whole chapter without being caught.",
      NEVER_CAUGHT_TODO = "Get through without a catch for +250";
    // One tally line; the "never caught" reason is smaller and wraps to fit the card.
    function tallyLine(o, x, y0, size, width, col) {
      if (o !== NEVER_CAUGHT_WHY) return g(o, x, y0, size, col, "center", 800);
      let s = Math.round(size * 0.75),
        ls = zt(o, width, s);
      ls.forEach((t, j) => g(t, x, y0 + (j - (ls.length - 1) / 2) * (textFloor(s) + 2), s, col, "center", 700));
    }
    // What each +100 sneaky find was for (it used to say only "+100 SNEAKY!"). Amounts and rules unchanged.
    const SNEAKY_LABELS = {
      "sneak-g1": "Hidden by the pump! +100",
      "sneak-g3": "Hidden in time! +100",
      "sneak-g4": "Soup delivered unseen! +100",
      "sneak-g6": "Lured the bots away! +100",
      "sneak-p1": "Hidden in the barrel! +100",
      "sneak-p3": "Safe through the temple! +100",
      "sneak-p4": "Got past the rover! +100",
      "sneak-m1": "Safe to the gate! +100",
    };
    // The zoom-in card (the opening's "This is Squatch" technique, reused): the first time an idea appears,
    // the room goes dark except a spotlight on the thing, with one line beside it. Once per play-through.
    // Words wait for Brian's yes (docs/PHASE-3-LINES-FOR-BRIAN.md, rows 24.x).
    const TEACH = {
      hide1: "Squatch can hide under the bed. Nobody sees him there.",
      switch1: "Tap a face to switch. Then you play that one.",
    };
    function teach(id, at) {
      (n.taught || (n.taught = new Set()), n.taught.has(id)) ||
        (n.taught.add(id), Dt("teach", "", id, "teach"), J([{ k: "card", id: "focus", text: TEACH[id], teach: id, ...at }]));
    }
    // Security for Chapters 3 and 4 is the same figure as Chapter 2's (see qSec): it walks in from the side.
    function drawSec() {
      let s = ch2.sec;
      if (!s || s.scene !== n.scene || n.room === "gas") return;
      // Chapter 1's guard is the party guard (alien in a hat) with a sight cone, walking toward Squatch.
      if ((n.scene || "")[0] === "Q") {
        let face = Math.atan2(n.sq.y - 20 - (s.y - 28), n.sq.x - s.x);
        return (
          seenCone(s.x, s.y - 28, face, STAND_CONE_HALF, STAND_CONE_LEN, "rgba(255,234,120,.62)", "rgba(160,100,10,.95)"),
          drawCh1Alien(s.x, s.y, "hat", alienHere(), Math.cos(face) < 0 ? -1 : 1)
        );
      }
      if (n.room === "hall") return;
      (m(s.x - 16, s.y - 70, 32, 54, 8), r("#3478f6", 3), g("SEC", s.x, s.y - 78, 12, "#ffffff", "center", 900));
    }
    // Checkpoint tables. Chapter 2's is applyG, above. A scene or phase with no entry restarts from the
    // state saved when that scene began (noteSection). Each entry puts the section back the way it starts.
    // S4, S7 and S7b: the state saved when the scene began (bots included), the crate light and alarm reset,
    // and three seconds before a bot can see Squatch again, so a second alarm cannot fire at once.
    function ch1Saved(scene) {
      ch2.check && ch2.check.scene === scene && restoreCheck(ch2.check);
      n.seeGrace = n.T + 3;
    }
    const CH1_CHECKPOINTS = {
      // The night out starts over at the closet door, notice unread (D15).
      O4: () => ch(),
      S1L: () => Sh(),
      S4: () => {
        ch1Saved("S4");
        Object.assign(le, { inCrate: !1, light: 0, botsOut: !1, left: !1, dolly: !1 });
        n.pulse.add("crate");
      },
      S6: () => Bh(),
      S7: () => ch1Saved("S7"),
      S7b: () => ch1Saved("S7b"),
      S9: () => Fs(),
      S11: () => Js(),
      // Redesigned Chapter 1 night: back at the bin, yellow copy not mailed yet.
      Q4: () => ch1RestartNight(),
    };
    const CH3_CHECKPOINTS = {
      p2: () => {
        let o = Q.rov[0];
        ((n.sq.x = 880), (n.sq.y = 560), (n.sqPose = "stand"), (x.spot = -1), o && ((o.x = 600), (o.f = -1), (o.pause = 0), (o.alert = 0)));
      },
      p3: () => window.SSQ && window.SSQ.pieceUp && window.SSQ.pieceUp() ? 0 : s2(), // (a restart in the temple opens its piece again)
      p4: () => window.SSQ && window.SSQ.pieceUp && window.SSQ.pieceUp() ? 0 : q2(), // (a restart on the ramp opens its piece again)
    };
    const CH4_CHECKPOINTS = {
      m1: () => (window.SSQ && window.SSQ.pieceUp && window.SSQ.pieceUp() ? 0 : nq()), // (a restart on the dock opens its piece again)
      m2i: () => (window.SSQ && window.SSQ.pieceUp && window.SSQ.pieceUp() ? 0 : b2()), // (and at the stand, its piece)
      m3i: () => (window.SSQ && window.SSQ.pieceUp && window.SSQ.pieceUp() ? 0 : p2()), // (the van, its piece)
      m4i: () => (window.SSQ && window.SSQ.pieceUp && window.SSQ.pieceUp() ? 0 : A2()), // (the house, its piece)
      m5i: () => (window.SSQ && window.SSQ.pieceUp && window.SSQ.pieceUp() ? 0 : g2()), // (the port: the reunion and the dance, its piece)
      m5e: () => (window.SSQ && window.SSQ.pieceUp && window.SSQ.pieceUp() ? 0 : D6()), // (the ending, its piece)
    };
    // Chapter 3, Phobos (scenes P0 to P4): state, hotspots, scenes, room drawing, and the Chapter 3 tally. This block lived in 30-ch3.js until that file was removed. The temple, the ramp, the float, the rope and boarding are pieces (src/modules/ch3-*.js); what is left here is the pad before the ride, the chapter's chain of scenes, its chips and spots, and the tally rows.
    function V6(l) {
      if ((C([60, 440, 900, 440], y, 4), g("STORMTOP \xB7 NIGHT", 120, 460, 16, "#59657d", "left", 800), l === "fb2cry")) {
        (m(410, 360, 140, 80, 10),
          r("#8a93a3", 4),
          C([420, 360, 480, 300, 540, 360], y, 3),
          Re(480, 380, 0.9, { f: 1, eyes: "closed" }),
          m(410, 380, 140, 60, 10),
          r("#8a93a3", 4),
          g("MOP", 480, 412, 18, "#ffffff", "center", 900));
        for (let [o, i] of [
          [-30, -50],
          [30, -56],
        ])
          (X(480 + o, 380 + i, 5, 8), r("#8fdcff", 2));
        (g("WAAAH!", 480, 250, 34, "#e5533d", "center", 900), Fe(740, 440, 1.5, { f: -1, mouth: "o" }));
      }
      (l === "fb2write" &&
        (Fe(520, 440, 1.7, { f: -1 }),
        m(330, 360, 120, 80, 4),
        r("#fffaf0", 3),
        g("Brave Sasquatches", 390, 384, 11, y, "center", 800),
        g("stay hidden.", 390, 400, 11, y, "center", 800),
        g("\u2014 The Guardians", 395, 424, 10, y, "center", 800),
        C([440, 330, 470, 380], "#3478f6", 4)),
        l === "fb2note" &&
          (Xn(360, 330, 240, 110, ""),
          Re(480, 380, 0.9, { f: 1 }),
          m(410, 250, 140, 70, 4),
          r("#fffaf0", 3),
          g("Brave Sasquatches", 480, 272, 14, y, "center", 900),
          g("stay hidden.", 480, 290, 14, y, "center", 900),
          g("\u2014 The Guardians", 490, 310, 11, y, "center", 800)));
    }
    let OV = { x: 400, y: 500 },
      Af = { x: 230, y: 440 },
      e6 = { x: 830, y: 250 },
      gf = { x: 600, y: 250 },
      Pe = { x: 620, y: 470 },
      La = { x: 150, y: 450 },
      G0 = { x: 310, y: 450 },
      Q = {
        phase: "",
        caught: 0,
        start: 0,
        rov: [],
        mug: !1,
        log: !1,
        zip: !1,
        zipX: 230,
      };
    function t6() {
      Object.assign(Q, {
        phase: "",
        caught: 0,
        start: n.stars,
        rov: [],
        mug: !1,
        log: !1,
        zip: !0,
        zipX: 230,
      });
    }
    function go(l) {
      return { ox: l.x, oy: l.y - 40, a: l.f > 0 ? 0.15 : Math.PI - 0.15 };
    }
    function o6(l) {
      (de() || qSec(l), n.ctrl && (n.act = i6()));
    }
    // The goal chip for Chapter 3: one table, read every frame from the phase and who is in control.
    // Every line names who acts. The first time a mechanic appears the chip names the step; after that it
    // names only the goal (the chip rule, docs/PHASE-1-LINES-FOR-BRIAN.md). Wording waits for Brian's yes
    // (docs/PHASE-2-LINES-FOR-BRIAN.md). A key with no line shows no new chip.
    const CH3_CHIPS = {
      p2: "Mops: ask Zip for a ride to Mars",
    };
    function ch3ChipKey() {
      return Q.phase || "";
    }
    // Chapter 3's spots, in the order the picker tries them (see spot in 00-core.js).
    function ch3Spots() {
      let i = Q.phase,
        padSq = n.room === "pad" && !x.mops,
        padMo = n.room === "pad" && x.mops && i === "p2";
      return [
        spot({
          id: "mug",
          verb: "LIFT",
          cap: "mug",
          who: "mo",
          x: La.x,
          y: La.y,
          r: 70,
          at: [La.x, 330],
          when: padMo && !Q.mug,
          f: () => {
            ((Q.mug = !0), ee("funny", "mug", La.x, 320), TV([v("mops", `"World's Okayest Raccoon." Honest.`)]));
          },
        }),
        spot({
          id: "dlog",
          verb: "FLIP",
          cap: "delivery log",
          who: "mo",
          x: G0.x,
          y: G0.y,
          r: 70,
          at: [G0.x, 330],
          when: padMo && !Q.log,
          f: () => {
            ((Q.log = !0), ee("secret", "deliverylog", G0.x, 320), TV([{ k: "panel", id: "dlog" }, v("mops", "..." + (window.SSQ && window.SSQ.snack ? window.SSQ.snack("family") : "Cakes") + " stand. Every Tuesday.")]));
          },
        }),
        spot({ id: "zip", verb: "ASK", cap: "Zip", who: "mo", x: Af.x, y: Af.y + 40, r: 120, at: [Af.x, 280], when: padMo, hot: !0, f: s6 }),
      ];
    }
    function i6() {
      return pick(ch3Spots());
    }
    function aq() {
      (Ml(3),
        t6(),
        (Q.zip = !1),
        (ch2.bots = []),
        (pa.bot = "Security"),
        (n.fbPic = ""),
        (n.scene = "P0"),
        (n.room = "pad"),
        (n.live = []),
        switchTo("squatch"),
        (x.spot = -1),
        (x.sing = !1),
        (x.costume = !1),
        n.pulse.clear(),
        (n.ctrl = !1),
        (B.nextBeat = "Ch4"),
        (n.sq = { x: 880, y: 560, f: -1, walk: 0, moving: !1 }),
        (n.mo = { x: 900, y: 500, f: -1, walk: 0, moving: !1 }),
        (n.sqPose = "stand"),
        (n.moPose = "stand"),
        (Q.rov = [{ x: 600, y: 500, hx: 640, hf: -1, f: -1, look: 0, pause: 0, alert: 0 }]));
      let go = () =>
        J([
          v("sq", "Phobos! Mars is RIGHT next door!"),
          v("mops", "Folks here jump at a Squatch. Keep your head down."),
          v("sq", "Which way to the " + (window.SSQ && window.SSQ.snack ? window.SSQ.snack("family") : "Cakes") + " stand?"),
          { k: "panel", id: "brochure" },
          v("mops", "The address is under the coffee."),
          N(() => {
            ((n.scene = "P2"), (Q.phase = "p2"), (Q.zip = !0), (Q.zipX = 230), switchTo("mops"), (n.mo.f = -1), n.pulse.clear(), n.pulse.add("zip"), (n.ctrl = !0));
          }),
        ]);
      let found = window.SSQ && window.SSQ.beat && window.SSQ.beat("ch3-found");
      if (!(found && found.open(go))) go();
    }
    function s6() {
      ((n.ctrl = !1), (n.act = null), n.pulse.clear());
      let go = () =>
        J([
          v("mops", "Could you take us to the " + (window.SSQ && window.SSQ.snack ? window.SSQ.snack("family") : "Cakes") + " stand?"),
          v("zip", "My star map's locked in the old temple."),
          v("zip", "Door only opens for sunlight. Rovers guard the mirrors."),
          v("sq", "I'll sing to the rovers.", "whisper"),
          v("mops", "You sing, I turn."),
          N(s2),
        ]);
      if (!(window.SSQ && window.SSQ.beat && window.SSQ.beat("ch3-riddles") && window.SSQ.beat("ch3-riddles").open(go))) go();
    }
    // The temple is a piece (src/modules/ch3-temple.js, pieces/temple.html): hide, sing the rovers over, turn the two
    // mirrors, the door, Zip's star map and the song talk. It reports what happened; the finds, the sneaky star and any
    // shoo count here with the old rules. After SKIP, or if the piece cannot open, the temple's lines play here instead.
    function s2() {
      ((n.ctrl = !1), (n.act = null), n.pulse.clear(), (n.scene = "P3"), (Q.phase = "p3"), (Q.zip = !1), (Q.rov = []), (x.sing = !1), switchTo("squatch"));
      let lines = () =>
          J([
            N(() => ((Q.zip = !0), (Q.zipX = 230))),
            v("zip", "My map! You two are something."),
            { k: "panel", id: "starmap" },
            v("zip", "Sasquatches on Mars? Sure, they buy all my pretzels."),
            v("sq", "A whole family. Like ME. Singing out loud!", "whisper"),
            v("mops", "Will you still sing our song there?", "whisper"),
            v("sq", "Maybe. They'll have their own songs.", "whisper"),
            v("mops", "..."),
            v("zip", "Ship leaves at sunset. Rovers, load up!"),
            N(q2),
          ]),
        done = (res) => {
          for (let i = 0; i < ((res && res.catches) || 0); i++) countCatch();
          if (!(res && res.played)) return lines();
          for (let f of res.found || []) ee(f === "mural" ? "secret" : "funny", f, 480, 200);
          (res.catches || Ta("sneak-p3"), q2());
        },
        b = window.SSQ && window.SSQ.beat && window.SSQ.beat("ch3-temple");
      if (!(b && b.open(done))) lines();
    }
    // After the temple: the pad, the ramp, Mops's float, the rope rescue and boarding are pieces (src/modules/ch3-ramp.js:
    // pieces/ramp.html, then pieces/roperescue.html once, then pieces/ramp.html part "board"). They report what happened; any
    // catch, the sneaky star, the never-caught +250 and the tally count here with the old rules. If the first page cannot
    // open, the old lines play here instead.
    function q2() {
      ((n.ctrl = !1),
        (n.act = null),
        n.pulse.clear(),
        (n.scene = "P4"),
        (n.room = "pad"),
        (Q.phase = "p4"),
        (Q.zip = !1),
        (Q.zipX = gf.x),
        (Q.rov = []),
        switchTo("squatch"),
        (x.sing = !1),
        (x.spot = -1),
        (n.sqPose = "stand"),
        (n.moPose = "stand"),
        (n.sq.x = OV.x - 160),
        (n.sq.y = 520),
        (n.sq.f = 1),
        (n.mo.x = OV.x - 100),
        (n.mo.y = 540),
        (n.mo.f = 1));
      let end = () =>
          J([
            N(() => {
              ((n.sqPose = "hidden"), (n.moPose = "hidden"), Q.caught === 0 && !n.found.has("ghost3") && (n.found.add("ghost3"), (n.stars += 250)), (B.nextBeat = "Ch4"));
            }),
            { k: "panel", id: "tally3" },
            N(nq),
          ]),
        lines = () =>
          J([
            v("mops", "Rover's on the ramp. Go on. Sing it."),
            v("mops", "...It's still our song. For now."),
            v("mops", "I'll... get some air."),
            v("mops", "Whoa. Low gravity."),
            v("sq", "MOPS?!"),
            v("zip", "Rovers, cargo hold!"),
            v("sq", "I'll always come get you."),
            v("mops", "...I know, kiddo."),
            N(end),
          ]),
        done = (res) => {
          for (let i = 0; i < ((res && res.catches) || 0); i++) countCatch();
          if (!(res && res.opened)) return lines();
          (res.played && !res.catches && Ta("sneak-p4"), end());
        },
        b = window.SSQ && window.SSQ.beat && window.SSQ.beat("ch3-ramp");
      if (!(b && b.open(done))) lines();
    }
    function r2() {
      let l = ["deliverylog", "mural"],
        o = ["mug", "sign"],
        i = ["sneak-p1", "sneak-p3", "sneak-p4"],
        s = Q.caught;
      return [
        "Secrets found " + l.filter((q) => n.found.has(q)).length + "/" + l.length,
        "Funny finds " + o.filter((q) => n.found.has(q)).length + "/" + o.length,
        "Sneaky! " + i.filter((q) => n.found.has(q)).length + "/" + i.length,
        "Times caught " + s,
        ...(s === 0 ? [NEVER_CAUGHT, NEVER_CAUGHT_WHY] : [NEVER_CAUGHT_TODO]),
        "Chapter score \u2605 " + (n.stars - Q.start),
        "Total \u2605 " + n.stars,
      ];
    }
    function h6(l) {
      if (!n.scene.startsWith("P")) return null;
      if (l === "zip" && n.room === "pad" && !Q.zip) return { x: gf.x, y: 220 };
      if (l === "zip") return { x: Q.zipX, y: 300 };
      if (l === "rover" || l === "rover2") {
        let o = Q.rov[l === "rover" ? 0 : 1];
        return o ? { x: o.x, y: o.y - 90 } : { x: c / 2, y: 200 };
      }
      return null;
    }
    function c2(l, o, i) {
      (pf("zip", l, o, i),
        e.save(),
        e.translate(l, o),
        e.scale(1.6, 1.6),
        e.beginPath(),
        e.moveTo(-i * 10, -14),
        e.quadraticCurveTo(-i * 40, -20, -i * 36, -46),
        (e.lineWidth = 12),
        (e.strokeStyle = y),
        e.stroke(),
        (e.lineWidth = 8),
        (e.strokeStyle = "#9aa3ad"),
        e.stroke());
      for (let s of [0.4, 0.7]) F(-i * (10 + 26 * s), -14 - 26 * s, 4, "#3b414a");
      (m(-14, -40, 28, 36, 10), r("#9aa3ad", 2.5), m(-10, -30, 20, 16, 4), r("#e5533d", 2), g("Z", 0, -22, 9, "#ffffff", "center", 900));
      for (let s of [-12, 12])
        (e.beginPath(), e.moveTo(s - 6, -60), e.lineTo(s, -74), e.lineTo(s + 6, -60), e.closePath(), r("#9aa3ad", 2));
      (L(0, -54, 15),
        r("#c3c9d1", 2.5),
        X(i * 2, -56, 13, 5),
        r("#3b414a", 0),
        F(i * 2 - 5, -56, 2.2, "#ffffff"),
        F(i * 2 + 6, -56, 2.2, "#ffffff"),
        F(i * 6, -48, 2.5, y),
        e.restore());
    }
    function h2(l, o) {
      if (o) {
        let d = go(l);
        // The same width and length the rover checks on the pad: 0.55 and 200 (the temple's and the ramp's rovers are in their pieces).
        seenCone(d.ox, d.oy, d.a, 0.55, 200, l.alert > 0 ? "rgba(229,83,61,.3)" : "rgba(255,207,51,.26)");
      }
      let { x: i, y: s, f: q } = l;
      (X(i, s, 34, 9),
        r("rgba(30,36,48,.18)", 0),
        m(i - 32, s - 40, 64, 32, 8),
        r("#b5bcc8", 3),
        e.beginPath(),
        e.arc(i, s - 40, 24, Math.PI, 0),
        e.closePath(),
        r("#8fdcff", 3),
        L(i + q * 12, s - 50, 6),
        r("#ffcf33", 2),
        g("ROVER", i, s - 22, 9, y, "center", 900));
      for (let d of [-20, 0, 20]) (L(i + d, s - 4, 7), r("#59657d", 2));
      (C([i - q * 18, s - 60, i - q * 22, s - 80], y, 2.5),
        F(i - q * 22, s - 82, 4, l.look > 0 ? "#ffcf33" : "#2bc48a"),
        l.alert > 0 && g("!", i, s - 110, 40, "#e5533d", "center", 900));
    }
    function d6(l, o, i, s) {
      (ringOf(s),
        X(l, o - 2, 40, 10),
        r("#7a4a2a", 3),
        m(l - 40, o - 92, 80, 90, 14),
        r("#c98a4b", 3.5),
        C([l - 40, o - 70, l + 40, o - 70], "#7a4a2a", 4),
        C([l - 40, o - 26, l + 40, o - 26], "#7a4a2a", 4),
        X(l, o - 92, 40, 10),
        r("#e8b06a", 3),
        g("PRETZELS", l, o - 48, 11, "#7a4a2a", "center", 900),
        i && ga(l, o - 92));
    }
    function xo(l, o, i) {
      (e.save(),
        e.translate(l, o),
        e.scale(i, i),
        (e.strokeStyle = "#a8743a"),
        (e.lineWidth = 6),
        e.beginPath(),
        e.arc(-8, 0, 10, 0, Math.PI * 2),
        e.stroke(),
        e.beginPath(),
        e.arc(8, 0, 10, 0, Math.PI * 2),
        e.stroke(),
        e.beginPath(),
        e.moveTo(-14, 12),
        e.lineTo(0, -6),
        e.lineTo(14, 12),
        e.stroke(),
        e.restore());
    }
    function m6() {
      ((e.fillStyle = "#151a2c"), e.fillRect(0, 0, c, b));
      for (let s = 0; s < 34; s++) F((s * 131) % c, (s * 41) % 300, 1.6, "#ffffff");
      (Ut("mars", 560, 120, 70), (e.fillStyle = "#8a8378"), e.fillRect(0, 380, c, b - 380), C([0, 380, c, 380], y, 4));
      for (let s = 0; s < 9; s++) (X(80 + s * 110, 610 - (s % 3) * 50, 24, 7), r("#766f65", 0));
      (m(80, 170, 300, 60, 10),
        r("#ffcf33", 4),
        g("ZIP'S PRETZELS", 230, 192, 24, "#7a4a2a", "center", 900),
        g("Mars deliveries daily!", 230, 216, 14, "#e5533d", "center", 800),
        xo(110, 200, 0.8),
        xo(350, 200, 0.8),
        C([100, 230, 100, 380], y, 4),
        C([360, 230, 360, 380], y, 4),
        e.beginPath(),
        e.moveTo(84, 230),
        e.lineTo(376, 230),
        e.lineTo(360, 262),
        e.lineTo(100, 262),
        e.closePath(),
        r("#e5533d", 3),
        Q.zip && n.room === "pad" && (ringOf("zip"), c2(Q.zipX, 380, 1)),
        m(90, 360, 280, 60, 6),
        r("#fff3d6", 4));
      for (let s = 0; s < 5; s++) xo(200 + s * 30, 352, 0.7);
      (Q.mug
        ? (m(La.x - 14, 330, 28, 30, 5),
          r("#ffffff", 2.5),
          g("OK", La.x, 345, 10, "#e5533d", "center", 900),
          e.save(),
          e.translate(La.x - 30, 356),
          e.rotate(-0.4),
          m(-14, -4, 28, 8, 2),
          r("#ffffff", 1.5),
          e.restore())
        : (e.beginPath(), e.moveTo(La.x - 20, 360), e.lineTo(La.x, 324), e.lineTo(La.x + 20, 360), e.closePath(), r("#ffffff", 2.5)),
        e.save(),
        e.translate(G0.x, 342),
        e.rotate(Q.log ? 0 : 0.12),
        m(-16, -22, 32, 40, 3),
        r("#a8743a", 2.5),
        m(-12, -16, 24, 30, 1),
        r("#fffaf0", 1.5));
      for (let s = 0; s < 3; s++) C([-8, -8 + s * 8, 8, -8 + s * 8], "#59657d", 1.5);
      e.restore();
      let l = e6;
      (m(l.x - 110, l.y - 80, 220, 110, 46), r("#dfe4ea", 5));
      for (let s of [-50, 0, 50]) (L(l.x + s, l.y - 34, 12), r("#8fdcff", 3));
      (e.beginPath(),
        e.moveTo(l.x - 30, l.y + 30),
        e.lineTo(l.x + 30, l.y + 30),
        e.lineTo(l.x + 44, l.y + 130),
        e.lineTo(l.x - 44, l.y + 130),
        e.closePath(),
        r("#b5bcc8", 3));
      let o = gf;
      (m(o.x - 90, o.y - 40, 150, 100, 20),
        r("#ffcf33", 4),
        g("ZIP", o.x - 15, o.y + 10, 22, "#7a4a2a", "center", 900),
        xo(o.x + 34, o.y + 10, 0.6),
        e.beginPath(),
        e.moveTo(Pe.x - 30, o.y + 60),
        e.lineTo(Pe.x + 30, o.y + 60),
        e.lineTo(Pe.x + 44, Pe.y),
        e.lineTo(Pe.x - 44, Pe.y),
        e.closePath(),
        r("#c98a4b", 3));
      let i = [];
      (i.push({
        y: OV.y,
        d: () => {
          (d6(OV.x, OV.y, n.sqPose === "hidden" && x.spot === 70, "barrel"),
            x.sing && x.spot === 70 && Pt(OV.x + 30, OV.y - 120 - ((n.T * 30) % 30)));
        },
      }));
      for (let s of Q.rov) i.push({ y: s.y, d: () => h2(s, !de() && s.look <= 0) });
      (yn(i), i.sort((s, q) => s.y - q.y).forEach((s) => s.d()));
    }
    function p6(l) {
      if (l === "route")
        return (
          e.save(),
          e.translate(480, 320),
          m(-280, -170, 560, 340, 16),
          r("#1e2430", 5),
          g("ROUTE BOARD", 0, -120, 22, "#8fdcff", "center", 900),
          g("NEXT STOP:", 0, -50, 30, "#ffffff", "center", 900),
          g("PHOBOS", 0, 10, 56, "#ffcf33", "center", 900),
          g("(moon of Mars)", 0, 70, 24, "#8fdcff", "center", 700),
          e.restore(),
          !0
        );
      if (l === "dlog")
        return (
          e.save(),
          e.translate(480, 320),
          m(-230, -220, 460, 440, 10),
          r("#a8743a", 5),
          m(-200, -190, 400, 390, 4),
          r("#fffaf0", 3),
          g("ZIP'S DELIVERIES", 0, -150, 26, y, "center", 900),
          [
            ["PHOBOS \xB7 Rover garage", "2 dozen"],
            ["MARS \xB7 Crater Caf\xE9", "1 dozen"],
            ["MARS \xB7 " + (window.SSQ && window.SSQ.snack ? window.SSQ.snack("family") : "Cakes") + " stand", "3 dozen, every Tuesday"],
          ].forEach((o, i) => {
            (g(o[0], -170, -80 + i * 80, 20, i === 2 ? "#e5533d" : y, "left", 900),
              g(o[1], -170, -52 + i * 80, 16, "#59657d", "left", 700));
          }),
          e.restore(),
          !0
        );
      if (l === "starmap") {
        (e.save(), e.translate(480, 320), m(-300, -200, 600, 400, 16), r("#1b2140", 5));
        for (let o = 0; o < 30; o++) F(-280 + ((o * 97) % 560), -180 + ((o * 53) % 360), 1.6, "#ffffff");
        (L(-180, 40, 30),
          r("#9c8f80", 3),
          g("PHOBOS", -180, 96, 18, "#ffffff", "center", 900),
          e.setLineDash([10, 10]),
          C([-150, 30, 110, -10], "#ffcf33", 4),
          e.setLineDash([]),
          Ut("mars", 170, -20, 80),
          g("MARS", 170, 90, 22, "#ffffff", "center", 900),
          xo(-40, -10, 1));
        for (let o = 0; o < 3; o++) (X(170, 10 - o * 10, 26, 7), r("#e8a548", 2));
        return (XV(170, -14, 10, 5, 8, 3, 0), wV("#8b4a1c", 1.5), e.restore(), !0);
      }
      return l === "tally3"
          ? (window.SSQ && window.SSQ.showChapterTally && window.SSQ.showChapterTally("CHAPTER 3 \xB7 PHOBOS", r2())) ||
              (e.save(),
              e.translate(480, 320),
              m(-260, -230, 520, 460, 16),
              r("#fff3d6", 5),
              g("CHAPTER 3 \xB7 PHOBOS", 0, -190, 28, y, "center", 900),
              r2().forEach((o, i) => tallyLine(o, 0, -130 + i * 50, 24, 460, o.startsWith("Never caught!") || o === NEVER_CAUGHT_WHY ? "#2bc48a" : y)),
              e.restore(),
              !0)
          : !1;
    }
