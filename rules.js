// The rules for a line, a bingo and a súper bingo. They use no page and no saved state, so Node can
// test them: node --test .github/rules.test.mjs. The app loads this file before app.js.

// Cards with every number out (bingos), and with at least one full row but not all (lines).
function cardResults(cards, drawnSet) {
  const lines = [];
  const bingos = [];
  cards.forEach((card) => {
    const fullRows = card.rows.filter((row) => row.every((n) => drawnSet.has(n))).length;
    if (fullRows === card.rows.length) bingos.push(card);
    else if (fullRows > 0) lines.push(card);
  });
  return { lines, bingos };
}

// A bingo with `limit` balls out, or fewer. A limit of 0 turns it off.
function isSuperBingo(ballsOut, limit) {
  return ballsOut <= limit;
}

// A first-line prize is taken once the caller confirms that a player holds a qualifying card.
function ballNews(cards, drawn, { lineCalls, superBingo, reviews = [] }) {
  const before = cardResults(cards, new Set(drawn.slice(0, -1)));
  const after = cardResults(cards, new Set(drawn));
  const lineTaken = reviews.some((review) => review.kind === 'lines' && review.held && review.draw < drawn.length);
  const bingos = after.bingos.filter((card) => !before.bingos.includes(card));
  return {
    lines: lineCalls === 'first' && lineTaken ? [] : after.lines.filter((card) => !before.lines.includes(card)),
    bingos,
    isSuper: bingos.length > 0 && isSuperBingo(drawn.length, superBingo),
  };
}

if (typeof module !== 'undefined') module.exports = { cardResults, isSuperBingo, ballNews };
