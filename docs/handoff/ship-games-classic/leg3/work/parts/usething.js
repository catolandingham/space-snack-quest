  function useThing(id) {
    if (spots[id] && id !== "bench" && id !== "board" && id !== "barrel" && id !== "spot") moBeside(...spots[id]());
    if (id === "shelf") return walkSq(...spots.shelf(), () => {
      setSq("peek", 1);
      openShelf();
    });
    if (id === "board" || id === "barrel") { // (wall things: Mops stands level with Squatch, so his bubble never hides him)
      const [nx, ny] = spots[id](), off = (L.cs * 1.2) / L.W;
      let x = nx + (st.mo.nx >= nx ? off : -off); if (x > 0.9) x = nx - off; if (x < 0.1) x = nx + off;
      walkMo(x, ny + 0.03, () => faceMopsToSq());
    }
    if (id === "board") return walkSq(...spots.board(), () => { setSq("peek happy", 2.2); faceMopsToSq(); setMo("talk", 2); say("mops", WORDS.board); });
    if (id === "barrel") return walkSq(...spots.barrel(), () => { // he peeks in (Chapter 3: he hid in one), a pretzel hops out and drops back
      setSq("peek", 1.4); st.pop = 0; snd.pop();
      setTimeout(() => { if (!stopped && st.phase === "cabin") { faceMopsToSq(); setMo("talk", 2); say("mops", WORDS.barrel); setSq("facepalm", 1.2); } }, 900);
    });
    if (id === "spot") { // the rover asleep in the hold wakes up; Squatch hums it back to sleep (the song from Chapters 2 and 3)
      if (st.spot.t >= 0) return;
      st.bubble = null;
      const left = st.sq.nx < SPOT_NX;
      walkSq(SPOT_NX + (left ? -1 : 1) * (L.cs * 0.78) / L.W, SPOT_NY, () => {
        st.sq.faceRover = left ? 1 : -1; st.spot.t = 0; snd.beep(); setSq("worry", 0.5);
        setTimeout(() => { if (!stopped && st.phase === "cabin") { setSq("happy", TUNING.humSeconds); snd.hum(); } }, 500);
      });
      return;
    }
    if (id === "bench") return walkSq(...spots.bench(), () => {
      if (!st.talked) { setSq("sit", 1.2); snd.tap(); return; }
      sitDown();
    });
    if (id === "mops") {
      if (!st.talked) return startTalk();
      const dir = st.mo.nx > st.sq.nx ? -1 : 1;
      return walkSq(st.mo.nx + dir * (L.cs * 1.15) / L.W, st.mo.ny, () => { faceMopsToSq(); setMo("rear", 1.4); say("mops", WORDS.bleat); setSq("cheer", 1.2); });
    }
    if (id === "squatch") {
      // he fiddles with the itchy beard: off into his lap, or pressed back on
      if (st.sq.beard) { setSq("scratch", 1.1); setTimeout(() => { if (!stopped && st.phase === "cabin") { st.sq.beard = false; setSq("lap"); } }, 1100); }
      else { st.sq.beard = true; setSq("happy", 0.8); snd.tap(); }
    }
  }
