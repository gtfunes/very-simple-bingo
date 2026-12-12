// Tests for the win rules in rules.js, the same file the app loads. Run from the repository root:
// node --test .github/rules.test.mjs
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { test } from 'node:test';

const { cardResults, isSuperBingo, ballNews } = createRequire(import.meta.url)('../rules.js');

const A = { label: 'A', rows: [[1, 2, 3], [4, 5, 6], [7, 8, 9]] };
const B = { label: 'B', rows: [[11, 12, 13], [14, 15, 16], [17, 18, 19]] };
const C = { label: 'C', rows: [[3, 21, 22], [23, 24, 25], [26, 27, 28]] };
const cards = [A, B, C];
const all = (card) => card.rows.flat();
const labels = (list) => list.map((card) => card.label).join(',');
const news = (drawn, settings = {}) => {
  const { lines, bingos, isSuper } = ballNews(cards, drawn, { lineCalls: 'first', superBingo: 0, ...settings });
  return { lines: labels(lines), bingos: labels(bingos), isSuper };
};

test('a card with no full row has nothing', () => {
  const { lines, bingos } = cardResults(cards, new Set([1, 2, 4, 5, 7, 8]));
  assert.equal(labels(lines), '');
  assert.equal(labels(bingos), '');
});

test('a full row is a line, and only rows count', () => {
  assert.equal(labels(cardResults(cards, new Set([4, 5, 6])).lines), 'A');
  // 1, 4 and 7 are a column of card A.
  assert.equal(labels(cardResults(cards, new Set([1, 4, 7])).lines), '');
});

test('every number out is a bingo, and that card is no longer a line', () => {
  const { lines, bingos } = cardResults(cards, new Set([...all(A), 11, 12, 13]));
  assert.equal(labels(bingos), 'A');
  assert.equal(labels(lines), 'B');
});

test('with no cards, a ball wins nothing', () => {
  assert.deepEqual(ballNews([], [1, 2, 3], { lineCalls: 'all', superBingo: 60 }), { lines: [], bingos: [], isSuper: false });
});

test('the first line is news', () => {
  assert.deepEqual(news([1, 2, 3]), { lines: 'A', bingos: '', isSuper: false });
});

test('a ball that completes no row is not news', () => {
  assert.deepEqual(news([1, 2, 30]), { lines: '', bingos: '', isSuper: false });
});

test('two cards that get the first line with the same ball are both news', () => {
  assert.equal(news([1, 2, 21, 22, 3]).lines, 'A,C');
});

test('an unclaimed first line leaves later cards eligible', () => {
  const drawn = [1, 2, 3, 11, 12, 13];
  const reviews = [{ kind: 'lines', draw: 3, held: false }];
  assert.equal(news(drawn, { reviews }).lines, 'B');
});

test('a confirmed first line stops later first-line calls and preserves all-line calls', () => {
  const drawn = [1, 2, 3, 11, 12, 13];
  const reviews = [{ kind: 'lines', draw: 3, held: true }];
  assert.equal(news(drawn, { reviews }).lines, '');
  assert.equal(news(drawn, { reviews, lineCalls: 'all' }).lines, 'B');
});

test('undoing the confirmed line leaves the next card eligible', () => {
  const drawn = [1, 2, 11, 12, 13];
  assert.equal(news(drawn).lines, 'B');
});

test('a second row on a card that has a line is not news', () => {
  const drawn = [1, 2, 3, 4, 5, 6];
  assert.equal(news(drawn).lines, '');
  assert.equal(news(drawn, { lineCalls: 'all' }).lines, '');
});

test('a bingo is news after the line is taken, also with «Solo la primera»', () => {
  assert.deepEqual(news(all(A)), { lines: '', bingos: 'A', isSuper: false });
});

test('a rejected bingo leaves the next completed card eligible', () => {
  const drawn = [...all(A), ...all(B)];
  const reviews = [{ kind: 'bingos', draw: 9, held: false }];
  assert.equal(news(drawn, { reviews }).bingos, 'B');
});

test('a súper bingo needs the limit on and the bingo within it', () => {
  const nine = all(A);
  const twelve = [30, 31, 32, ...nine];
  assert.equal(news(nine, { superBingo: 0 }).isSuper, false);
  assert.equal(news(nine, { superBingo: 9 }).isSuper, true);
  assert.equal(news(twelve, { superBingo: 12 }).isSuper, true);
  assert.equal(news(twelve, { superBingo: 11 }).isSuper, false);
});

test('a line within the limit is not a súper bingo', () => {
  assert.equal(news([1, 2, 3], { superBingo: 40 }).isSuper, false);
});

test('isSuperBingo is for a tap on «¡Bingo!» too: balls out against the limit', () => {
  assert.equal(isSuperBingo(40, 40), true);
  assert.equal(isSuperBingo(41, 40), false);
  assert.equal(isSuperBingo(1, 0), false);
});
