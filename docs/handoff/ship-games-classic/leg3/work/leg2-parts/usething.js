    if (id === "board" || id === "gauge") { // (wall things: Mops stands level with Squatch, so his bubble never hides him)
      const [nx, ny] = spots[id](), off = (L.cs * 1.2) / L.W;
      let x = nx + (st.mo.nx >= nx ? off : -off); if (x > 0.9) x = nx - off; if (x < 0.1) x = nx + off;
      walkMo(x, ny + 0.03, () => faceMopsToSq());
    }
    if (id === "board") return walkSq(...spots.board(), () => { setSq("peek happy", 2.2); faceMopsToSq(); setMo("talk", 2); say("mops", WORDS.board); });
    if (id === "gauge") return walkSq(...spots.gauge(), () => { setSq("cheer", 1.6); faceMopsToSq(); setMo("gloat", 2); say("mops", WORDS.gauge); });
    if (id === "spot") { // Mops can't help himself: he scrubs the soup spill with his (short) beard, then it shines
      st.bubble = null;
      const goRight = st.mo.nx < SPOT_NX; // Mops comes at it from his own side and faces it; Squatch watches from the other side
      walkSq(SPOT_NX + (goRight ? 1 : -1) * (L.cs * 1.0) / L.W, SPOT_NY, () => { setSq("peek", 2); });
      walkMo(SPOT_NX + (goRight ? -1 : 1) * (L.cs * 0.42) / L.W, SPOT_NY, () => {
        st.mo.face = goRight ? "right" : "left"; setMo("headbutt", TUNING.spotCleanSeconds + 0.1); st.spot.t = 0; snd.wipe();
      });
      return;
    }
