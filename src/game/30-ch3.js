// Chapter 3, Phobos (scenes P0 to P4): state, hotspots, scenes, room drawing, and the Chapter 3 tally.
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
        miss: 0,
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
        miss: 0,
      });
    }
    function go(l) {
      return { ox: l.x, oy: l.y - 40, a: l.f > 0 ? 0.15 : Math.PI - 0.15 };
    }
    function a6(l) {
      let o = Q.rov[0];
      if (!o) return;
      if (o.alert > 0) {
        o.alert -= l;
        return;
      }
      o.pause > 0
        ? ((o.pause -= l), o.pause <= 0 && (o.f = -o.f))
        : ((o.x += o.f * 55 * l), (o.x > 640 || o.x < 480) && ((o.x = w(o.x, 480, 640)), (o.pause = 1.8)));
      let i = go(o),
        s = n.sq;
      // Seen: the rover stops for a moment and security comes (the one capture rule, 25-capture.js).
      n.ctrl &&
        !x.mops &&
        !ch2.sec &&
        n.sqPose !== "hidden" &&
        ballOrStand("rover1", Math.hypot(s.x - i.ox, s.y - i.oy), l, vt(s.x, s.y - 40, i.ox, i.oy, i.a, 0.55, 200)) &&
        (bf(o.x, o.y, "rover"), (o.alert = 0.5), sSec("rover1"));
    }
    function o6(l) {
      (de() || (n.room === "pad" && Q.phase === "p1" && a6(l), qSec(l)), n.ctrl && (n.act = i6()));
    }
    // The goal chip for Chapter 3: one table, read every frame from the phase and who is in control.
    // Every line names who acts. The first time a mechanic appears the chip names the step; after that it
    // names only the goal (the chip rule, docs/PHASE-1-LINES-FOR-BRIAN.md). Wording waits for Brian's yes
    // (docs/PHASE-2-LINES-FOR-BRIAN.md). A key with no line shows no new chip.
    const CH3_CHIPS = {
      p1: "Squatch: hide in a barrel",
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
          id: "barrel",
          verb: "HIDE",
          cap: "barrel",
          who: "sq",
          x: OV.x,
          y: OV.y,
          r: 80,
          at: [OV.x, OV.y - 100],
          when: padSq && i === "p1" && n.sqPose !== "hidden",
          hot: !0,
          f: () => {
            (dn(OV.x, OV.y, 70), n.pulse.delete("barrel"), f6());
          },
        }),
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
    function f6() {
      ((n.ctrl = !1),
        (n.act = null),
        J([
          uV(0.3),
          N(() => {
            (Ta("sneak-p1"), (Q.zip = !0), (Q.zipX = gf.x));
          }),
          cV((l) => ((Q.zipX = Math.max(230, Q.zipX - 150 * l)), Q.zipX <= 230)),
          v("zip", "Hot pretzels! Mars deliveries daily!"),
          cV((l) => mV(n.mo, Af.x + 140, 520, 180, l)),
          N(u6),
        ]));
    }
    function u6() {
      ((n.scene = "P2"), (Q.phase = "p2"), switchTo("mops"), (n.mo.f = -1), n.pulse.clear(), n.pulse.add("zip"), (n.ctrl = !0));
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
      for (let s of Q.rov) i.push({ y: s.y, d: () => h2(s, !de() && (s.look <= 0 || Q.phase === "p1")) });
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
