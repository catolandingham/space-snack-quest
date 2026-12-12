# Makes the standard ship end card fit a short, wide screen (a phone on its side, 844x390): buttons move to a column on the right.
import sys
for p in sys.argv[1:]:
    s = open(p).read(); n0 = s
    a = s.index('  function drawEnd('); b = s.index('\n  }\n', a) + 4; body = s[a:b]
    rep = [
      ("const r = S.result, w = Math.min(W - 24, 460)", "const r = S.result, wideOK = W > H && H < 560, w = wideOK ? Math.min(W - 24, 760) : Math.min(W - 24, 460), cw = wideOK ? Math.round(w * 0.58) : w"),
      ("wrap(say1, w - 32 - 44,", "wrap(say1, cw - 32 - 44,"),
      ("const figH = Math.min(170, H * 0.22, w * 0.4), bh = 60, gap = 12;", "const bh = 60, gap = 12, figH = wideOK ? Math.max(70, Math.min(130, H - 20 - (16 + 24 + bubH + 22) - 64 - 24)) : Math.min(170, H * 0.22, w * 0.4);"),
      ("const h = top + figH + 56 + 3 * bh + 2 * gap + 24;", "const h = wideOK ? Math.max(top + figH + 64 + 24, 3 * bh + 2 * gap + 40) : top + figH + 56 + 3 * bh + 2 * gap + 24;"),
      ("const mx = x + w * 0.72, sx = x + w * 0.24,", "const ccx = x + cw / 2, mx = x + cw * 0.72, sx = x + cw * 0.24,"),
      ("maxW: w - 32, small: true,", "maxW: cw - 32, small: true,"),
      ("x + w - 16 - bw2)", "x + cw - 16 - bw2)"),
      ("text(title, W / 2, fy + 32,", "text(title, ccx, fy + 32,"),
      ("const by0 = fy + 64, bw = w - 48;", "const bx = wideOK ? x + cw + 4 : x + 24, bw = wideOK ? w - cw - 28 : w - 48, by0 = wideOK ? y + (h - (3 * bh + 2 * gap)) / 2 : fy + 64; // (a phone on its side: the buttons in a column on the right)"),
      ("button('again', x + 24, by0,", "button('again', bx, by0,"),
      ("button('switch', x + 24, by0 + bh + gap,", "button('switch', bx, by0 + bh + gap,"),
      ("button('back', x + 24, by0 + 2 * (bh + gap),", "button('back', bx, by0 + 2 * (bh + gap),"),
    ]
    for x, y in rep:
        if x not in body: print('MISSING', p, x); continue
        body = body.replace(x, y)
    s = s[:a] + body + s[b:]
    open(p, 'w').write(s); print('patched', p)
