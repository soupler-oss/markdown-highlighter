import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createAnchor, normalize, resolve } from '../src/anchor';

const doc = `Introduction to the plan
Our launch date is March 5. Budget is not final. The team meets every Tuesday to review progress.
Risks
We may slip if the vendor is late. Budget is not final. Finance will confirm the numbers in April.
Closing notes and thanks to everyone involved in this project.`;

const mark = (d: string, s: string, nth = 0) => {
  let at = -1;
  for (let i = 0; i <= nth; i++) at = d.indexOf(s, at + 1);
  assert.ok(at >= 0);
  return createAnchor(d, at, at + s.length);
};
const find = (d: string, a: ReturnType<typeof mark>) => {
  const m = resolve(normalize(d), a);
  return m && d.slice(m.start, m.end);
};

test('finds unchanged text', () => {
  assert.equal(find(doc, mark(doc, 'The team meets every Tuesday')), 'The team meets every Tuesday');
});
test('picks the right copy of a repeated sentence, even after text is added above', () => {
  const a = mark(doc, 'Budget is not final.', 1);
  const edited = 'New opening paragraph. '.repeat(40) + doc;
  assert.equal(resolve(normalize(edited), a)!.start, edited.lastIndexOf('Budget is not final.'));
});
test('prefers the edited original over an untouched copy elsewhere', () => {
  const a = mark(doc, 'Budget is not final.', 1);
  const edited = doc.replace('late. Budget is not final.', 'late. Budget is not yet final.');
  assert.equal(find(edited, a), 'Budget is not yet final.');
});
test('follows small edits', () => {
  const a = mark(doc, 'The team meets every Tuesday to review progress.');
  assert.equal(find(doc.replace('every Tuesday', 'every Wednesday'), a), 'The team meets every Wednesday to review progress.');
});
test('ignores line re-wrapping', () => {
  const a = mark(doc, 'Finance will confirm the numbers');
  assert.equal(find(doc.replace('will confirm', 'will\nconfirm'), a), 'Finance will\nconfirm the numbers');
});
test('finds a sentence moved to another place', () => {
  const s = 'The team meets every Tuesday to review progress.';
  assert.equal(find(doc.replace(s, '') + ' ' + s, mark(doc, s)), s);
});
test('reports deleted or fully rewritten text as lost', () => {
  const s = 'The team meets every Tuesday to review progress.';
  assert.equal(find(doc.replace(s, ''), mark(doc, s)), undefined);
  assert.equal(find(doc.replace(s, 'Nobody has agreed how often we should talk.'), mark(doc, s)), undefined);
});
test('does not move a deleted single word to an unrelated place', () => {
  const a = mark(doc, 'final', 0);
  const edited = doc.replace('Our launch date is March 5. Budget is not final. The team meets every Tuesday to review progress.', '')
    .replace('Budget is not final. Finance', 'Finance') + ' This is final for now.';
  assert.equal(find(edited, a), undefined);
});
test('follows edits inside a long passage', () => {
  const long = Array.from({ length: 60 }, (_, i) => `Point ${i} covers topic number ${i * 7}.`).join(' ');
  const a = mark(`Before it.\n${long}\nAfter it.`, long);
  const edited = `Before it.\n${long.replace('Point 30 covers', 'Point 30 now fully covers')}\nAfter it.`;
  assert.equal(find(edited, a), edited.slice(11, -10));
});
test('stays fast when nothing matches in a 1 MB document', () => {
  const big = normalize(Array.from({ length: 16000 }, (_, i) => `Paragraph ${i} has ordinary words about subject ${i % 97}, repeated.`).join('\n'));
  const a = { text: 'Ordinary words about a different subject that was removed long ago', before: 'x'.repeat(48), after: 'y'.repeat(48), start: 500000 };
  const t = performance.now();
  for (let i = 0; i < 100; i++) resolve(big, a);
  const each = (performance.now() - t) / 100;
  console.log(`near match in ${(big.length / 1e6).toFixed(2)} MB: ${each.toFixed(1)} ms each`);
  assert.ok(each < 20);
});
