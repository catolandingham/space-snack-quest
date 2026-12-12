# Builds /workspace/ship-trip/leg3/leg3.html from a frozen snapshot of leg2.html (work/leg2-snapshot.html, taken Dec 10 about 4:47 PM PT),
# which is itself Leg 1's file with Leg 2's changes. Neither Leg 1's nor Leg 2's file is touched. Every replacement must match exactly
# once, or the script stops. Then the shared SHIP UI block is re-inserted from shipui/ship-ui.js (shipui/insert.py does the same).
import re, sys, pathlib
SRC = "/workspace/ship-trip/leg3/work/leg2-snapshot.html"
OUT = "/workspace/ship-trip/leg3/leg3.html"
s = open(SRC, encoding="utf8").read()

def rep(old, new, count=1):
    global s
    n = s.count(old)
    if n != count:
        sys.exit("expected %d of %r, found %d" % (count, old[:90], n))
    s = s.replace(old, new)

def between(a, b, new):
    """replace from the start of anchor a up to (not including) anchor b"""
    global s
    i = s.find(a); j = s.find(b, i + len(a))
    if i < 0 or j < 0 or s.count(a) != 1:
        sys.exit("anchor problem: %r / %r (%d, %d, count %d)" % (a[:60], b[:60], i, j, s.count(a)))
    s = s[:i] + new + s[j:]

def part(name):
    return open("/workspace/ship-trip/leg3/work/parts/" + name, encoding="utf8").read()

# ---- title and header
rep("<title>Space Snack Quest · Ship trip · Leg 2</title>", "<title>Space Snack Quest · Ship trip · Leg 3</title>")
rep("Space Snack Quest: the ship trip, Leg 2 (the gas stop to Phobos). Built from Leg 1's file (same cabin, window, shelf, rules).",
    "Space Snack Quest: the ship trip, Leg 3 (Phobos to Mars). Built from Leg 1's file by way of Leg 2's (same cabin, window, shelf, rules).")

# ---- TUNING
rep("  cruiseSeconds: 120,         // time in the cabin for the gas stop to grow to its largest in the window",
    "  cruiseSeconds: 120,         // time in the cabin for Mars to grow to its largest in the window")
rep("  takeoffSeconds: 3.2,        // the wordless take-off cutaway", "  takeoffSeconds: 3.4,        // the wordless take-off cutaway")
rep("  spotCleanSeconds: 1.5,     // how long Mops scrubs the soup spill with his beard\n  routeShipSpeed: 1,          // (unused by the code; the route board's blip follows the trip)\n",
    "  humSeconds: 2.2,            // how long Squatch hums the rover back to sleep\n  pretzelPopSeconds: 0.9,     // how long the pretzel takes to hop out of the barrel and drop back\n")

# ---- WORDS and the shelf slots
between("/* Every word on screen. All PROPOSED until Brian approves them. (repo) marks the repo's own words. */", "const INK = \"#1e2430\";", part("words.js"))

# ---- scenery: Zip's ship, the Mars dock, the rover, the barrel, the note
rep("/* ===== APPROVED SCENERY END ===== */", part("scenery.js") + "/* ===== APPROVED SCENERY END ===== */")

# ---- game icons for the three new games
rep("  } else if (kind === \"bg\") {", part("icons.js") + "  } else if (kind === \"bg\") {")

# ---- sounds: a rover beep, Squatch's hum, a pretzel pop (instead of the wipe and the sparkle)
rep("    wipe() { for (let i = 0; i < 4; i++) setTimeout(() => S.noise(0.12, 0.12, 2600), i * 170); },\n    sparkle() { [1320, 1760, 2093].forEach((f, i) => setTimeout(() => S.blip(f, 0.09, \"sine\", 0.05), i * 70)); },",
    "    beep() { S.blip(1040, 0.06, \"square\", 0.06); setTimeout(() => S.blip(1380, 0.08, \"square\", 0.06), 110); },\n"
    "    hum() { [392, 440, 523, 440, 392, 330].forEach((f, i) => setTimeout(() => S.blip(f, 0.3, \"triangle\", 0.07), i * 330)); }, // a little made-up tune\n"
    "    pop() { S.blip(500, 0.08, \"sine\", 0.08, 900); setTimeout(() => S.blip(700, 0.08, \"sine\", 0.06, 300), 520); },")

# ---- startLeg: Leg 3
rep("  const leg = opts.leg || 2;\n  if (leg !== 2) console.warn(\"startLeg: this file is Leg 2 (the gas stop to Phobos); playing Leg 2.\");",
    "  const leg = opts.leg || 3;\n  if (leg !== 3) console.warn(\"startLeg: this file is Leg 3 (Phobos to Mars); playing Leg 3.\");")
rep("gamesPlayed: 0, sitT: 0, spot: { clean: false, t: -1, sparkle: -1 },", "gamesPlayed: 0, sitT: 0, spot: { t: -1, hums: 0 }, pop: -1,")
# the ostrich on Leg 3 sits upper left of the middle (Phobos is low on the left, Mars grows on the right)
rep("    if (x > 0.22 && x < 0.72 && y < 0.62) continue; // keep the ostrich's patch clear so its shape reads (Leg 2: upper middle)",
    "    if (x > 0.12 && x < 0.56 && y < 0.62) continue; // keep the ostrich's patch clear so its shape reads (Leg 3: upper left of the middle)")
rep("  const rnd = seeded(20261210);", "  const rnd = seeded(20261211);")

# ---- layout: the star map, the barrel (instead of the route board, the fuel gauge)
between("    // Leg 2 (PROPOSED): the route board", "    o.skip = {", part("layout.js"))
rep("    gauge: () => [(L.gauge.x + L.gauge.w * 0.3) / L.W, 0.12],\n    spot: () => [SPOT_NX - (L.cs * 1.0) / L.W, SPOT_NY],",
    "    barrel: () => [clamp((L.barrel.x - L.cs * 0.3) / L.W, 0.1, 0.9), 0.08],\n    spot: () => [SPOT_NX - (L.cs * 0.78) / L.W, SPOT_NY],")

# ---- things to tap
between("  function useThing(id) {", "  function sitDown() {", part("usething.js"))
rep("    if (inRect(p, pad(L.gauge, 6))) return useThing(\"gauge\");\n    if (!st.spot.clean && st.spot.t < 0 && inRect(p, pad(spotRect(), 4))) return useThing(\"spot\");",
    "    if (inRect(p, pad(L.barrel, 6))) return useThing(\"barrel\");\n    if (st.spot.t < 0 && inRect(p, pad(spotRect(), 6))) return useThing(\"spot\");")
rep("  function spotRect() { const cx = fx(SPOT_NX), cy = fy(SPOT_NY), w = Math.max(84, L.cs * 0.95), h = Math.max(46, L.cs * 0.32); return { x: cx - w / 2, y: cy - h / 2, w, h }; }",
    "  function spotRect() { const cx = fx(SPOT_NX), by = fy(SPOT_NY), k = L.cs / 125, w = 70 * k, h = 88 * k; return { x: cx - w / 2, y: by - h, w, h }; } // the rover")

# ---- the ostrich's place
rep("    const w = L.win, side = Math.min(w.w, w.h) * 0.52;\n    const ox = w.x + w.w * 0.47 - side * 0.5, oy = w.y + w.h * 0.05;",
    "    const w = L.win, side = Math.min(w.w, w.h) * 0.5;\n    const ox = w.x + w.w * 0.33 - side * 0.5, oy = w.y + w.h * 0.06;")

# ---- update: the hum and the pretzel
rep("      if (st.spot.t >= 0) { st.spot.t += dt; if (st.spot.t >= TUNING.spotCleanSeconds) { st.spot.t = -1; st.spot.clean = true; st.spot.sparkle = 0; snd.sparkle(); setMo(\"gloat\", 2); say(\"mops\", WORDS.spot); } }\n      if (st.spot.sparkle >= 0 && (st.spot.sparkle += dt) > 1.2) st.spot.sparkle = -1;",
    "      if (st.spot.t >= 0) { st.spot.t += dt; if (st.spot.t >= 0.5 + TUNING.humSeconds) { st.spot.t = -1; st.spot.hums++; faceMopsToSq(); setMo(\"think\", 2.6); say(\"mops\", WORDS.spot); } }\n      if (st.pop >= 0 && (st.pop += dt) > TUNING.pretzelPopSeconds) st.pop = -1;")

# ---- the window: Phobos shrinking behind, Mars growing ahead
between("    // Leg 2: the gas stop shrinking behind (left); ahead (right) Phobos grows", "    // the ostrich runs across", part("window.js"))

# ---- the room: Zip's cargo hold
rep("    ctx.fillStyle = \"#a7c4bd\"; ctx.fillRect(0, 0, W, L.floorTop); // PROPOSED: a different ship, so a sea-green cabin (Leg 1's was blue)",
    "    ctx.fillStyle = \"#d9c7a8\"; ctx.fillRect(0, 0, W, L.floorTop); // PROPOSED: Zip's ship, so a warm tan cargo hold (Leg 1's cabin was blue, Leg 2's sea-green)")
rep("    ctx.fillStyle = \"#86a69e\"; ctx.fillRect(0, L.floorTop - 14, W, 14);", "    ctx.fillStyle = \"#bba684\"; ctx.fillRect(0, L.floorTop - 14, W, 14);")
rep("g.addColorStop(0, \"#5b6876\"); g.addColorStop(1, \"#3f4955\");", "g.addColorStop(0, \"#6b625c\"); g.addColorStop(1, \"#4a4440\");")
rep("    if (two) { rrPath(ctx, s.x, s.y + rowH - 10, s.w, 12, 4); fillStroke(ctx, \"#9b5d3a\", 4); } // PROPOSED: on a phone, a second board for nine games",
    "    if (two) { rrPath(ctx, s.x, s.y + rowH - 10, s.w, 12, 4); fillStroke(ctx, \"#9b5d3a\", 4); } // PROPOSED: on a phone, a second board (six games on each)")
between("    // the route board (PROPOSED;", "  function drawBubble() {", part("room.js"))

# ---- the card's map: Phobos, Mars
between("    // a little map: the gas stop, then Phobos, then Mars", "    const px = font(L.port ? 20 : 24, 900);", part("cardmap.js"))

# ---- the shelf: twelve games, newest first, sized to fit
between("  function drawShelf() {", "  function drawStub() {", part("shelf.js"))

# ---- take-off from Phobos and landing at the Mars dock
between("  function drawTakeoff(t) {", "  function cueTarget() {", part("cutaways.js"))

# ---- the test peek
rep("      leg: 2, spot: { ...st.spot }, mo:", "      leg: 3, spot: { ...st.spot }, pop: st.pop, roverAwake: st.spot.t >= 0 && st.spot.t < TUNING.humSeconds * 0.8, mo:")
rep("      rects: L && { shelf: L.shelf, board: L.board, gauge: L.gauge, spot: spotRect(), bench: benchRect(), mops: moRect(), squatch: sqRect(), win: L.win },",
    "      rects: L && { shelf: L.shelf, board: L.board, barrel: L.barrel, spot: spotRect(), bench: benchRect(), mops: moRect(), squatch: sqRect(), win: L.win },")

# ---- stand-alone page
rep("/* Opened on its own, the page plays Leg 2 and shows a small end card.", "/* Opened on its own, the page plays Leg 3 and shows a small end card.")
rep("      leg: 2,\n      onSecret:", "      leg: 3,\n      onSecret:")

# ---- nothing of Leg 2's own things may remain in the code
for w in ["L.gauge", "drawGasStop(ctx, w.x", "spotCleanSeconds", "snd.wipe", "snd.sparkle", "WORDS.gauge", "sk.clean", "drawRideShip(ctx, sx", "drawGasLot(ctx, s, now"]:
    if w in s:
        i = s.find(w); sys.exit("leftover %s near: %s" % (w, s[max(0, i - 120):i + 60]))

# ---- the shared SHIP UI block, fresh from shipui/ship-ui.js (as shipui/insert.py does)
block = pathlib.Path("/workspace/ship-trip/shipui/ship-ui.js").read_text().strip()
pat = re.compile(r"/\* ===== SHIP UI START.*?/\* ===== SHIP UI END ===== \*/", re.S)
if len(pat.findall(s)) != 1: sys.exit("SHIP UI block not found once")
s = pat.sub(lambda m: block, s)
# ---- Squatch and Mops must be Leg 1's approved drawings, byte for byte (and the approved yellow too)
leg1 = open("/workspace/ship-trip/leg1/leg1.html", encoding="utf8").read()
for a, b in [("/* ===== APPROVED ART START", "/* ===== APPROVED ART END ===== */"), ("/* ===== APPROVED YELLOW START", "/* ===== APPROVED YELLOW END ===== */")]:
    blk = lambda t: t[t.index(a):t.index(b) + len(b)]
    if blk(s) != blk(leg1): sys.exit("the %s block differs from leg1.html" % a)
open(OUT, "w", encoding="utf8").write(s)
print("wrote", OUT, len(s), "bytes")
