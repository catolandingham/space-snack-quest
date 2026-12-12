# Builds /workspace/ship-trip/leg2/leg2.html from a frozen snapshot of leg1.html (work/leg1-snapshot.html).
# Leg 1's file is never touched. Every replacement must match exactly once, or the script stops.
import re, sys
SRC = "/workspace/ship-trip/leg2/work/leg1-snapshot.html"
OUT = "/workspace/ship-trip/leg2/leg2.html"
s = open(SRC, encoding="utf8").read()

def rep(old, new, count=1):
    global s
    n = s.count(old)
    if n != count:
        sys.exit("expected %d of %r, found %d" % (count, old[:90], n))
    s = s.replace(old, new)

def between(a, b, new, keep_b=True):
    """replace from the start of anchor a up to (not including) anchor b"""
    global s
    i = s.find(a); j = s.find(b, i + len(a))
    if i < 0 or j < 0 or s.count(a) != 1:
        sys.exit("anchor problem: %r / %r (%d, %d, count %d)" % (a[:60], b[:60], i, j, s.count(a)))
    s = s[:i] + new + s[j:]

def part(name):
    return open("/workspace/ship-trip/leg2/work/parts/" + name, encoding="utf8").read()

# ---- title and header
rep("<title>Space Snack Quest · Ship trip · Leg 1</title>", "<title>Space Snack Quest · Ship trip · Leg 2</title>")
rep("Space Snack Quest: the ship trip, Leg 1 (Stormtop Station to the gas stop).", "Space Snack Quest: the ship trip, Leg 2 (the gas stop to Phobos). Built from Leg 1's file (same cabin, window, shelf, rules).")

# ---- TUNING: one new number
rep("  cueColor: \"#ffcf33\",", "  spotCleanSeconds: 1.5,     // how long Mops scrubs the soup spill with his beard\n  routeShipSpeed: 1,          // (unused by the code; the route board's blip follows the trip)\n  cueColor: \"#ffcf33\",")

# ---- WORDS and the shelf slots
between("/* Every word on screen. All PROPOSED until Brian approves them. */", "const INK = \"#1e2430\";", part("words.js"))

# ---- the cutscene's pictures are not used on Leg 2
between("/* ===== CUTSCENE ART START", "/* ===== APPROVED ART START", "")

# ---- scenery: Leg 2's ship, Phobos and the Phobos pad
rep("/* ===== APPROVED SCENERY END ===== */", part("scenery.js") + "/* ===== APPROVED SCENERY END ===== */")

# ---- game icons for the three new games
rep("  } else if (kind === \"bg\") {", part("icons.js") + "  } else if (kind === \"bg\") {")

# ---- a wipe sound
rep("    lid() { S.blip(240, 0.08, \"square\", 0.07, 420); },", "    lid() { S.blip(240, 0.08, \"square\", 0.07, 420); },\n    wipe() { for (let i = 0; i < 4; i++) setTimeout(() => S.noise(0.12, 0.12, 2600), i * 170); },\n    sparkle() { [1320, 1760, 2093].forEach((f, i) => setTimeout(() => S.blip(f, 0.09, \"sine\", 0.05), i * 70)); },")

# ---- startLeg: Leg 2
rep("  const leg = opts.leg || 1;\n  if (leg !== 1) console.warn(\"startLeg: only Leg 1 is built in this file; playing Leg 1.\");",
    "  const leg = opts.leg || 2;\n  if (leg !== 2) console.warn(\"startLeg: this file is Leg 2 (the gas stop to Phobos); playing Leg 2.\");")
rep("gamesPlayed: 0, crateOpen: 0, sitT: 0,", "gamesPlayed: 0, sitT: 0, spot: { clean: false, t: -1, sparkle: -1 },")
# the ostrich on Leg 2 sits higher and nearer the middle of the window
rep("    if (x > 0.42 && x < 0.8 && y < 0.75) continue; // keep the ostrich's patch clear so its shape reads",
    "    if (x > 0.22 && x < 0.72 && y < 0.62) continue; // keep the ostrich's patch clear so its shape reads (Leg 2: upper middle)")
rep("  const rnd = seeded(20261209);", "  const rnd = seeded(20261210);")

# ---- layout: the route board, the fuel gauge, the soup spill (instead of the sign, the steel panel, the crate)
between("    o.sign = port ?", "    o.skip = {", part("layout.js"))
rep("    sign: () => [(L.sign.x + L.sign.w / 2) / L.W, 0.05],\n    panel: () => [(L.panel.x + L.panel.w * 0.3) / L.W, 0.12],\n    crate: () => [(L.crate.x - L.cs * 0.25) / L.W, 0.1],",
    "    board: () => [clamp((L.board.x + L.board.w / 2) / L.W, 0.12, 0.88), 0.05],\n    gauge: () => [(L.gauge.x + L.gauge.w * 0.3) / L.W, 0.12],\n    spot: () => [SPOT_NX - (L.cs * 1.0) / L.W, SPOT_NY],")

# ---- the talk: a 4th field can take the beard off
rep("    if (st.talkI === 4) { st.sq.beard = false; setSq(\"lap\"); } // he takes the itchy beard off and holds it\n    if (st.talkI === 5) setMo(\"stand\");",
    "    if (WORDS.talk[st.talkI][3] === \"beardoff\") { st.sq.beard = false; if (who !== \"sq\") setSq(\"lap\"); } // he takes the itchy beard off and holds it")

# ---- things to tap
rep("    if (spots[id] && id !== \"bench\") moBeside(...spots[id]());", "    if (spots[id] && id !== \"bench\" && id !== \"board\" && id !== \"gauge\" && id !== \"spot\") moBeside(...spots[id]());")
between("    if (id === \"sign\") return walkSq(", "    if (id === \"bench\") return walkSq(", part("usething.js"))
rep("    if (inRect(p, pad(L.sign, 8))) return useThing(\"sign\");\n    if (inRect(p, pad(L.panel, 6))) return useThing(\"panel\");\n    if (inRect(p, pad(crateRect(), 6))) return useThing(\"crate\");",
    "    if (inRect(p, pad(L.board, 8))) return useThing(\"board\");\n    if (inRect(p, pad(L.gauge, 6))) return useThing(\"gauge\");\n    if (!st.spot.clean && st.spot.t < 0 && inRect(p, pad(spotRect(), 4))) return useThing(\"spot\");")
rep("  function crateRect() { return { x: L.crate.x, y: L.crate.y, w: L.crate.w, h: L.crate.h }; }",
    "  function spotRect() { const cx = fx(SPOT_NX), cy = fy(SPOT_NY), w = Math.max(84, L.cs * 0.95), h = Math.max(46, L.cs * 0.32); return { x: cx - w / 2, y: cy - h / 2, w, h }; }")
rep("    if (st.phase === \"cut\") { cutTap(); return; }\n", "")

# ---- the ostrich's place
rep("    const w = L.win, side = Math.min(w.w, w.h) * 0.62;\n    const ox = w.x + w.w * 0.6 - side * 0.5, oy = w.y + w.h * 0.08;",
    "    const w = L.win, side = Math.min(w.w, w.h) * 0.52;\n    const ox = w.x + w.w * 0.47 - side * 0.5, oy = w.y + w.h * 0.05;")

# ---- no cutscene on Leg 2: from the bench straight to the landing
between("  /* ---------------------------------------------- the end-of-trip cutscene", "  /* ---------------------------------------------- update ----", "")
rep("    if (ph === \"cut\") { updateCut(dt); return; }\n", "")
rep("      if (st.crateOpen > 0) st.crateOpen = Math.max(0, st.crateOpen - dt);",
    "      if (st.spot.t >= 0) { st.spot.t += dt; if (st.spot.t >= TUNING.spotCleanSeconds) { st.spot.t = -1; st.spot.clean = true; st.spot.sparkle = 0; snd.sparkle(); setMo(\"gloat\", 2); say(\"mops\", WORDS.spot); } }\n      if (st.spot.sparkle >= 0 && (st.spot.sparkle += dt) > 1.2) st.spot.sparkle = -1;")
rep("      if (ph === \"seating\" && st.sitT > 0 && (st.sitT += dt) > 1.0) startCut();",
    "      if (ph === \"seating\" && st.sitT > 0 && (st.sitT += dt) > 1.0) { st.phase = \"landing\"; st.t = 0; st.thumped = false; snd.rumbleOn(); }")

# ---- the window: the gas stop shrinking behind, Phobos (and Mars beyond it) growing ahead
between("    // Stormtop (the dome on Jupiter, from the opening card) shrinking behind (left), the gas stop growing ahead (right)", "    // the ostrich runs across", part("window.js"))

# ---- the room
rep("    ctx.fillStyle = \"#93a7c4\"; ctx.fillRect(0, 0, W, L.floorTop);", "    ctx.fillStyle = \"#a7c4bd\"; ctx.fillRect(0, 0, W, L.floorTop); // PROPOSED: a different ship, so a sea-green cabin (Leg 1's was blue)")
rep("    ctx.fillStyle = \"#7d91b0\"; ctx.fillRect(0, L.floorTop - 14, W, 14);", "    ctx.fillStyle = \"#86a69e\"; ctx.fillRect(0, L.floorTop - 14, W, 14);")
rep("g.addColorStop(0, \"#56647f\"); g.addColorStop(1, \"#3c4760\");", "g.addColorStop(0, \"#5b6876\"); g.addColorStop(1, \"#3f4955\");")
between("    // the NO FUR sign: a tuft of fur crossed out, no words", "    // bench with two seat belts", part("room.js"))
rep("    rrPath(ctx, b.x, b.y - b.h * 1.15, b.w, b.h * 0.85, 12); fillStroke(ctx, \"#e5533d\", 4);\n    rrPath(ctx, b.x - 4, b.y - b.h * 0.5, b.w + 8, b.h * 0.7, 10); fillStroke(ctx, \"#c8402c\", 4);",
    "    rrPath(ctx, b.x, b.y - b.h * 1.15, b.w, b.h * 0.85, 12); fillStroke(ctx, \"#3d7be0\", 4);\n    rrPath(ctx, b.x - 4, b.y - b.h * 0.5, b.w + 8, b.h * 0.7, 10); fillStroke(ctx, \"#2f62b8\", 4);")
between("    // the cargo crate (snack cakes inside)", "  function drawCharacters() {", part("spill.js"))

# ---- the shelf in the room: two boards for nine games (newest on the top board, at the left)
rep("""    const bw = (s.w - 16) / SHIP_GAME_SLOTS.length;
    SHIP_GAME_SLOTS.forEach((g, i) => {
      const bh = s.h - 16 - (i % 2) * 8, bx = s.x + 8 + i * bw, by = s.y + s.h - 12 - bh;""",
"""    const two = L.port, perRow = two ? Math.ceil(SHIP_GAME_SLOTS.length / 2) : SHIP_GAME_SLOTS.length, rowH = two ? (s.h - 14) / 2 : s.h - 2;
    if (two) { rrPath(ctx, s.x, s.y + rowH - 10, s.w, 12, 4); fillStroke(ctx, "#9b5d3a", 4); } // PROPOSED: on a phone, a second board for nine games
    const bw = (s.w - 16) / perRow;
    SHIP_GAME_SLOTS.forEach((g, i) => {
      const row = i < perRow ? 0 : 1, j = row ? i - perRow : i, base = row ? s.y + s.h - 12 : s.y + rowH - 10;
      const bh = rowH - 14 - (j % 2) * (two ? 6 : 8), bx = s.x + 8 + j * bw, by = base - bh;""")

# ---- the card's map: gas stop, Phobos, Mars
between("    // a little map: Stormtop, then the gas stop, then Mars (pictures for kids who don't read yet)", "    const px = font(L.port ? 20 : 24, 900);", part("cardmap.js"))

# ---- the shelf: nine games, newest first, sized to fit
between("  function drawShelf() {", "  function drawStub() {", part("shelf.js"))
rep("    ctx.fillText(WORDS.games[st.game.i], W / 2, H * 0.16 + 100 + px * 1.4);", "    ctx.fillText(g.name, W / 2, H * 0.16 + 100 + px * 1.4);")

# ---- take-off from the gas stop and landing on Phobos
between("  function drawTakeoff(t) {", "  function cueTarget() {", part("cutaways.js"))

# ---- draw(): no cutscene, one SKIP label
rep("    else if (st.phase === \"cut\") drawCut(t);\n", "")
rep("      const watch = st.phase === \"takeoff\" || st.phase === \"landing\" || st.phase === \"cut\", el = st.phase === \"cut\" ? st.cut.all : st.t;",
    "      const watch = st.phase === \"takeoff\" || st.phase === \"landing\", el = st.t;")
rep("        const label = st.phase === \"cut\" ? WORDS.skipScene : WORDS.skip, r = ssSkipRect(ctx, L.W, label);\n        ssDrawSkip(ctx, r, label); st.buttons.push({ id: \"skip\", ...r, act: st.phase === \"cut\" ? endCut : finish });",
    "        const label = WORDS.skip, r = ssSkipRect(ctx, L.W, label);\n        ssDrawSkip(ctx, r, label); st.buttons.push({ id: \"skip\", ...r, act: finish });")
rep("    // SKIP, always in the bottom-left corner\n", "")

# ---- the test peek
rep("      cut: st.cut && { i: st.cut.i, place: CUT_SHOTS[st.cut.i].place, who: WORDS.cut[st.cut.i][0], text: WORDS.cut[st.cut.i][1], t: st.cut.t }, cutDone: !!st.cutDone,\n",
    "      leg: 2, spot: { ...st.spot }, mo: { nx: st.mo.nx, ny: st.mo.ny, mood: st.mo.mood, moving: st.mo.moving },\n")
rep("      rects: L && { shelf: L.shelf, sign: L.sign, panel: L.panel, crate: crateRect(), bench: benchRect(), mops: moRect(), squatch: sqRect(), win: L.win },",
    "      rects: L && { shelf: L.shelf, board: L.board, gauge: L.gauge, spot: spotRect(), bench: benchRect(), mops: moRect(), squatch: sqRect(), win: L.win },")

# ---- stand-alone page
rep("/* Opened on its own, the page plays Leg 1 and shows a small end card.", "/* Opened on its own, the page plays Leg 2 and shows a small end card.")
rep("      leg: 1,\n      onSecret:", "      leg: 2,\n      onSecret:")

# ---- nothing of the cutscene may remain
for w in ["cutSprite", "startCut", "endCut", "cutTap", "drawCut", "CUT_SHOTS", "CUT_ART", "L.sign", "L.panel", "L.crate", "crateOpen", "WORDS.games", "WORDS.cut"]:
    if w in s:
        i = s.find(w); sys.exit("leftover %s near: %s" % (w, s[max(0, i - 120):i + 60]))
open(OUT, "w", encoding="utf8").write(s)
print("wrote", OUT, len(s), "bytes")
