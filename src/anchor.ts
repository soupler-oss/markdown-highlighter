import type { Anchor } from './types';

const CONTEXT = 48;
const MAX_ERROR = 0.35;
const GOOD_CONTEXT = 0.5;
const LONG = 400;

export interface Match { start: number; end: number; exact: boolean }

/** Makes line re-wrapping irrelevant. One-for-one, so offsets are unchanged. */
export const normalize = (s: string) => s.replace(/\s/g, ' ');

export function createAnchor(doc: string, start: number, end: number): Anchor {
  return {
    text: doc.slice(start, end),
    before: doc.slice(Math.max(0, start - CONTEXT), start),
    after: doc.slice(end, end + CONTEXT),
    start,
  };
}

/** Exact lookup: cheap enough to run for every highlight. `doc` must be normalized. */
export function findExact(doc: string, a: Anchor): (Match & { confident: boolean }) | undefined {
  const text = normalize(a.text);
  if (!text) return;
  let best: { start: number; score: number } | undefined;
  for (const at of occurrences(doc, text, a.start, 200)) {
    const score = contextScore(doc, a, at, at + text.length);
    // Occurrences arrive nearest-first, so a tie keeps the nearest.
    if (!best || score > best.score) best = { start: at, score };
  }
  if (!best) return;
  return { start: best.start, end: best.start + text.length, exact: true, confident: best.score >= GOOD_CONTEXT };
}

/** Exact match first, then a near match. `doc` must be normalized. */
export function resolve(doc: string, a: Anchor): Match | undefined {
  const exact = findExact(doc, a);
  if (exact?.confident) return exact;
  // The same words exist, but in different surroundings. Prefer an edited version
  // that is still in the original surroundings, if there is one.
  const near = findNear(doc, a);
  if (near && (!exact || contextScore(doc, a, near.start, near.end) >= GOOD_CONTEXT)) return near;
  // Very short text in unfamiliar surroundings is probably a different passage.
  return exact && a.text.length >= 12 ? exact : undefined;
}

function findNear(doc: string, a: Anchor): Match | undefined {
  const text = normalize(a.text);
  if (text.length > LONG) {
    const head = nearShort(doc, text.slice(0, 150), normalize(a.before), '', a.start);
    if (!head) return;
    const tail = nearShort(doc, text.slice(-150), '', normalize(a.after), head.start + text.length - 150);
    if (!tail) return;
    const ratio = (tail.end - head.start) / text.length;
    return ratio > 0.5 && ratio < 1.6 ? { start: head.start, end: tail.end, exact: false } : undefined;
  }
  return nearShort(doc, text, normalize(a.before), normalize(a.after), a.start);
}

function nearShort(doc: string, text: string, before: string, after: string, hint: number): Match | undefined {
  const m = text.length;
  if (m < 4) return;

  // Pieces of the passage and its surroundings usually survive an edit. Each one
  // found votes for a position, so only a few places need a full comparison.
  const seeds: { s: string; offset: number }[] = [];
  const size = Math.min(12, Math.max(4, Math.floor(m / 3)));
  const step = Math.max(size, Math.floor(m / 12));
  for (let i = 0; i + size <= m; i += step) seeds.push({ s: text.slice(i, i + size), offset: i });
  if (before.length >= 12) seeds.push({ s: before.slice(-16), offset: -Math.min(16, before.length) });
  if (after.length >= 12) seeds.push({ s: after.slice(0, 16), offset: m });

  const slack = Math.ceil(m * 0.4) + 16;
  const votes = new Map<number, number>();
  for (const { s, offset } of seeds) {
    if (!s.trim()) continue;
    for (const at of occurrences(doc, s, hint + offset, 12)) {
      const bucket = Math.round((at - offset) / slack);
      votes.set(bucket, (votes.get(bucket) ?? 0) + 1);
    }
  }
  const places = [...votes]
    .sort((x, y) => y[1] - x[1] || Math.abs(x[0] * slack - hint) - Math.abs(y[0] * slack - hint))
    .slice(0, 6);

  let best: { start: number; end: number; score: number } | undefined;
  for (const [bucket] of places) {
    const from = Math.max(0, bucket * slack - 2 * slack);
    const to = Math.min(doc.length, bucket * slack + m + 2 * slack);
    const hit = closestSubstring(doc.slice(from, to), text);
    if (!hit || hit.errors / m > MAX_ERROR) continue;
    const start = from + hit.start;
    const end = from + hit.end;
    const context = contextScore(doc, { text, before, after, start: hint }, start, end);
    // A loose match must also be in familiar surroundings.
    if (hit.errors / m > 0.2 && context < 0.3) continue;
    const score = 1 - hit.errors / m + context;
    if (!best || score > best.score) best = { start, end, score };
  }
  if (!best) return;
  let { start, end } = best;
  while (start < end && doc[start] === ' ') start++;
  while (end > start && doc[end - 1] === ' ') end--;
  return end > start ? { start, end, exact: false } : undefined;
}

/** Sellers' algorithm: the part of `hay` with the fewest edits to `needle`. */
function closestSubstring(hay: string, needle: string) {
  const m = needle.length;
  let cost = new Int32Array(m + 1);
  let from = new Int32Array(m + 1);
  let nextCost = new Int32Array(m + 1);
  let nextFrom = new Int32Array(m + 1);
  for (let i = 0; i <= m; i++) cost[i] = i;
  let best = { errors: m, start: 0, end: 0 };
  for (let j = 1; j <= hay.length; j++) {
    nextCost[0] = 0;
    nextFrom[0] = j;
    const c = hay.charCodeAt(j - 1);
    for (let i = 1; i <= m; i++) {
      let v = cost[i - 1] + (needle.charCodeAt(i - 1) === c ? 0 : 1);
      let f = i === 1 ? j - 1 : from[i - 1];
      if (cost[i] + 1 < v) { v = cost[i] + 1; f = from[i]; }
      if (nextCost[i - 1] + 1 < v) { v = nextCost[i - 1] + 1; f = nextFrom[i - 1]; }
      nextCost[i] = v;
      nextFrom[i] = f;
    }
    if (nextCost[m] < best.errors) best = { errors: nextCost[m], start: nextFrom[m], end: j };
    [cost, nextCost] = [nextCost, cost];
    [from, nextFrom] = [nextFrom, from];
  }
  return best.end > best.start ? best : undefined;
}

/** 0..1: how much of the saved surrounding text is still next to start/end. */
function contextScore(doc: string, a: Anchor, start: number, end: number): number {
  const before = normalize(a.before);
  const after = normalize(a.after);
  // Nothing around it when saved, for example when the whole document was selected.
  if (!before && !after) return 1;
  let b = 0;
  while (b < before.length && start - 1 - b >= 0 && before[before.length - 1 - b] === doc[start - 1 - b]) b++;
  let f = 0;
  while (f < after.length && end + f < doc.length && after[f] === doc[end + f]) f++;
  const beforeScore = before ? b / before.length : 0;
  const afterScore = after ? f / after.length : 0;
  // One intact side is enough: the other neighbour may have been edited.
  return Math.max(beforeScore, afterScore) * 0.75 + Math.min(beforeScore, afterScore) * 0.25;
}

/** Positions of `s`, nearest to `hint` first, at most `limit`. */
function occurrences(doc: string, s: string, hint: number, limit: number): number[] {
  const out: number[] = [];
  let right = doc.indexOf(s, Math.max(0, hint));
  let left = hint > 0 ? doc.lastIndexOf(s, hint - 1) : -1;
  while (out.length < limit && (right >= 0 || left >= 0)) {
    if (left < 0 || (right >= 0 && right - hint <= hint - left)) {
      out.push(right);
      right = doc.indexOf(s, right + 1);
    } else {
      out.push(left);
      left = left > 0 ? doc.lastIndexOf(s, left - 1) : -1;
    }
  }
  return out;
}
