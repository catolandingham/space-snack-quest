
/* ===== ENGINE START (Crazy Eights rules + Mops's brain; no drawing; test/sim.mjs uses this too) =====
   A card is { id, s, n }: s = its snack ('donut', 'cookie', 'icepop', 'pickle'), n = its rank: 1 = A, 2-10, 11 = J, 12 = Q, 13 = K
   (the classic 52-card deck: the four snacks stand in for the four suits).
   A game G = { draw: [] (face down, top = last), pile: [] (face up, top = last), hands: { s: [], m: [] }, suit (the snack
   to match now: the top card's, or the one picked after an 8), stuck (turns in a row with nothing played and nothing
   to draw), drawn: { s, m } (cards drawn so far), voids: { s: {}, m: {} } (snacks a side had to draw on) }.
   Side 's' = Squatch, 'm' = Mops. */
const CE = (() => {
  const SUITS = ['donut', 'cookie', 'icepop', 'pickle'];
  let WILD = 8, MAXN = 13, RESHUFFLE = false;
  const rankLabel = n => n === 1 ? 'A' : n === 11 ? 'J' : n === 12 ? 'Q' : n === 13 ? 'K' : String(n);
  function makeDeck() { const d = []; let id = 0; for (const s of SUITS) for (let n = 1; n <= MAXN; n++) d.push({ id: id++, s, n }); return d; }
  function shuffle(a, rnd) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  // deals handSize cards each, one at a time, first to `first`; turns up the first card (classic: an 8 goes back into the deck, the next card is turned)
  function newGame(rnd, opt) {
    WILD = opt.wild || 8; MAXN = opt.maxNumber || 13; RESHUFFLE = !!opt.reshuffle;
    const G = { draw: shuffle(makeDeck(), rnd), pile: [], hands: { s: [], m: [] }, suit: null, stuck: 0, drawn: { s: 0, m: 0 }, voids: { s: {}, m: {} }, deal: [] };
    const order = opt.first === 'm' ? ['m', 's'] : ['s', 'm'];
    for (let i = 0; i < (opt.handSize || 7); i++) for (const side of order) { const c = G.draw.pop(); G.hands[side].push(c); G.deal.push({ side, id: c.id }); }
    let k = G.draw.length - 1; while (k > 0 && G.draw[k].n === WILD) k--;
    const t = G.draw.splice(k, 1)[0]; G.pile.push(t); G.suit = t.s;
    return G;
  }
  const top = G => G.pile[G.pile.length - 1];
  const other = side => side === 's' ? 'm' : 's';
  const fits = (G, c) => c.n === WILD || c.s === G.suit || c.n === top(G).n;
  const playable = (G, side) => G.hands[side].filter(c => fits(G, c));
  function play(G, side, card, suit) {
    const h = G.hands[side], i = h.findIndex(c => c.id === card.id);
    if (i < 0) throw new Error('card not in hand');
    h.splice(i, 1); G.pile.push(card);
    G.suit = card.n === WILD ? (suit || card.s) : card.s;
    if (card.n !== WILD) delete G.voids[side][card.s];
    G.stuck = 0;
  }
  function setSuit(G, suit) { G.suit = suit; }
  const canDraw = G => G.draw.length > 0 || (RESHUFFLE && G.pile.length > 1);
  // draws one card for `side`. { card, fits, reshuffled }; card null = nothing to draw (classic: when the deck runs out you pass;
  // with opt.reshuffle the pile is turned over into a new deck instead)
  function drawOne(G, side, rnd) {
    let reshuffled = false;
    if (!G.draw.length) {
      if (!RESHUFFLE || G.pile.length <= 1) { G.stuck++; return { card: null, fits: false, reshuffled }; }
      const t = G.pile.pop(); G.draw = shuffle(G.pile, rnd); G.pile = [t]; reshuffled = true;
    }
    G.voids[side][G.suit] = G.drawn[side] + 1;       // they had nothing of this snack
    const card = G.draw.pop(); G.hands[side].push(card); G.drawn[side]++;
    return { card, fits: fits(G, card), reshuffled };
  }
  // a side is (probably) out of a snack: they had to draw on it, and have drawn at most one more card since
  const isVoid = (G, side, s) => G.voids[side][s] !== undefined && G.drawn[side] - G.voids[side][s] <= 1;
  // the game is over when a hand is empty, or both sides in a row had nothing to play and nothing to draw (a blocked game: the fewer cards win)
  function result(G) {
    if (!G.hands.s.length) return 's';
    if (!G.hands.m.length) return 'm';
    if (G.stuck >= 2) { const a = G.hands.s.length, b = G.hands.m.length; return a < b ? 's' : b < a ? 'm' : 'tie'; }
    return null;
  }
  // how many cards of a snack are still unseen by `side` (not on the pile, not in his own hand)
  function unseen(G, side, s) { let n = 0; for (let k = 1; k <= MAXN; k++) if (k !== WILD) n++; for (const c of G.pile) if (c.s === s && c.n !== WILD) n--; for (const c of G.hands[side]) if (c.s === s && c.n !== WILD) n--; return n; }
  // the snack to call after an 8
  function pickSuit(G, side, lvl, rnd, without) {
    if (lvl.randomSuit && rnd() < lvl.randomSuit) return SUITS[Math.floor(rnd() * 4)];
    const h = G.hands[side].filter(c => c.n !== WILD && (!without || c.id !== without.id)), opp = other(side);
    let best = SUITS[0], bv = -1e9;
    for (const s of SUITS) {
      let v = h.filter(c => c.s === s).length * 3 + rnd() * 0.5;
      if (lvl.count) { if (isVoid(G, opp, s)) v += G.hands[opp].length <= 2 ? 9 : 3; v -= unseen(G, side, s) * 0.25; }
      if (v > bv) { bv = v; best = s; }
    }
    return best;
  }
  // Mops's (or any computer player's) choice: { card, suit } to play, or null to draw
  function choose(G, side, lvl, rnd) {
    const P = playable(G, side);
    if (!P.length) return null;
    if (lvl.missPlay && rnd() < lvl.missPlay) return null;                 // didn't spot it (a believable slip): draws instead
    const opp = other(side), oppN = G.hands[opp].length;
    if (lvl.mistake && rnd() < lvl.mistake) {                               // plays whatever fits, no plan
      const c = P[Math.floor(rnd() * P.length)];
      return { card: c, suit: c.n === WILD ? pickSuit(G, side, { randomSuit: Math.max(0.5, lvl.randomSuit || 0) }, rnd, c) : null };
    }
    const non8 = P.filter(c => c.n !== WILD), eights = P.filter(c => c.n === WILD);
    let best = null, bv = -1e9;
    for (const c of non8) {
      const rest = G.hands[side].filter(x => x.id !== c.id);
      let v = rest.filter(x => x.n !== WILD && x.s === c.s).length * 2 + rest.filter(x => x.n !== WILD && x.n === c.n).length;
      if (lvl.count) { if (isVoid(G, opp, c.s)) v += oppN <= 2 ? 10 : 3; v -= unseen(G, side, c.s) * 0.2; }
      v += rnd() * 0.3;
      if (v > bv) { bv = v; best = c; }
    }
    if (eights.length) {
      const keep = rnd() < (lvl.save8 || 0);
      // a counting player spends an 8 early only to switch to a snack the other side can't follow when they are nearly out
      let use = !best || !keep;
      if (lvl.count && best && oppN <= 2) { const s = pickSuit(G, side, lvl, rnd, eights[0]); if (isVoid(G, opp, s) && !isVoid(G, opp, best.s)) use = true; }
      if (use) { const c = eights[0]; return { card: c, suit: pickSuit(G, side, lvl, rnd, c) }; }
    }
    return { card: best, suit: null };
  }
  return { SUITS, rankLabel, get WILD() { return WILD; }, newGame, top, other, fits, playable, play, setSuit, canDraw, drawOne, isVoid, result, pickSuit, choose, shuffle };
})();
/* ===== ENGINE END ===== */
