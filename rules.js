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

// What the last ball of `drawn` won: the cards that just got a line or a bingo, and whether the bingo
// is a súper bingo. With `lineCalls` on 'first', a line is news only until some card has one. Worked
// out from the balls, not saved, so it holds after a reload, in another tab and after «Deshacer».
function ballNews(cards, drawn, { lineCalls, superBingo }) {
  const before = cardResults(cards, new Set(drawn.slice(0, -1)));
  const after = cardResults(cards, new Set(drawn));
  const lineTaken = before.lines.length + before.bingos.length > 0;
  const bingos = after.bingos.filter((card) => !before.bingos.includes(card));
  return {
    lines: lineCalls === 'first' && lineTaken ? [] : after.lines.filter((card) => !before.lines.includes(card)),
    bingos,
    isSuper: bingos.length > 0 && isSuperBingo(drawn.length, superBingo),
  };
}

if (typeof module !== 'undefined') module.exports = { cardResults, isSuperBingo, ballNews };
