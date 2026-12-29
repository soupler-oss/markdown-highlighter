import DOMPurify from 'dompurify';
import { createAnchor, findExact, normalize, resolve } from '../anchor';
import { COLORS, type Anchor, type Change, type Color, type ToExtension, type ToWebview } from '../types';
import { TextIndex } from './textIndex';

interface State { path: string; scroll: number }
declare function acquireVsCodeApi(): { postMessage(m: ToExtension): void; getState(): State | undefined; setState(s: State): void };

const vscode = acquireVsCodeApi();
const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const content = $('content');
const toolbar = $('toolbar');
const lostBox = $<HTMLDetailsElement>('lost');
const errorBox = $('error');

// The browser paints these over the text, so the page itself never changes.
const painted = Object.fromEntries(COLORS.map(c => {
  const h = new Highlight();
  CSS.highlights.set(`mh-${c}`, h);
  return [c, h];
})) as Record<Color, Highlight>;

type Saved = import('../types').Highlight;
interface Placed { start: number; end: number; color: Color; range: Range }

let index = new TextIndex(content);
let text = '';
let docPath = '';
let clean = true;
let saved = new Map<string, Saved>();
const placed = new Map<string, Placed>();
const lost = new Set<string>();
let pending: string[] = [];
let reanchor: Change[] = [];
let slice = 0;
let menuTarget: string | undefined;

window.addEventListener('message', ({ data }: MessageEvent<ToWebview>) => {
  if (data.type === 'document') showDocument(data);
  // Before the document arrives there is nothing to match, and it brings its own list.
  else if (data.type === 'highlights') { if (docPath) sync(data.highlights); }
  else if (data.type === 'saved') { clean = true; flushReanchor(); }
  else if (data.type === 'error') showError(data.message);
  else if (data.name === 'highlight') highlightSelection('yellow');
  else if (menuTarget) change({ op: 'remove', id: menuTarget });
});

function showDocument(d: Extract<ToWebview, { type: 'document' }>) {
  const scroll = docPath === d.path ? window.scrollY : vscode.getState()?.path === d.path ? vscode.getState()!.scroll : 0;
  docPath = d.path;
  clean = d.clean;
  errorBox.hidden = true;
  hideToolbar();
  clearPlaced();

  const page = DOMPurify.sanitize(d.html, {
    RETURN_DOM_FRAGMENT: true,
    FORBID_TAGS: ['style', 'form', 'input', 'button', 'textarea', 'select', 'video', 'audio'],
    FORBID_ATTR: ['srcset'],
  }) as DocumentFragment;
  for (const img of page.querySelectorAll('img')) {
    const src = img.getAttribute('src');
    if (src && !/^[a-z][a-z0-9+.-]*:|^\/\//i.test(src)) img.src = new URL(src, d.baseUri).href;
  }
  content.replaceChildren(page);
  index = new TextIndex(content);
  text = normalize(index.text);
  window.scrollTo(0, scroll);
  remember();
  // Let the text appear before looking for highlights.
  requestAnimationFrame(() => setTimeout(() => sync(d.highlights)));
}

/** Applies the saved list, touching only what differs from what is on screen. */
function sync(list: Saved[]) {
  const next = new Map(list.map(h => [h.id, h]));
  for (const id of [...placed.keys()]) if (!next.has(id)) placed.delete(id);
  for (const id of [...lost]) if (!next.has(id)) lost.delete(id);
  pending = [];
  for (const h of list) {
    const p = placed.get(h.id);
    const same = saved.get(h.id);
    if (p && same && same.text === h.text && same.start === h.start) {
      if (p.color !== h.color) place(h, p.start, p.end);
      continue;
    }
    lost.delete(h.id);
    const m = findExact(text, h);
    if (m?.confident) place(h, m.start, m.end);
    else pending.push(h.id);
  }
  saved = next;
  clearTimeout(slice);
  if (!pending.length) return done();
  paint();
  showLost();
  slice = window.setTimeout(searchPending);
}

/** Near matching is slower, so it runs in short bursts that never block the page. */
function searchPending() {
  const until = performance.now() + 8;
  while (pending.length && performance.now() < until) {
    const h = saved.get(pending.shift()!);
    if (!h) continue;
    const m = resolve(text, h);
    if (!m) { lost.add(h.id); continue; }
    place(h, m.start, m.end);
    if (!m.exact) reanchor.push({ op: 'anchor', id: h.id, anchor: createAnchor(index.text, m.start, m.end) });
  }
  if (pending.length) slice = window.setTimeout(searchPending);
  else done();
}

function done() {
  paint();
  showLost();
  if (clean) flushReanchor();
  document.body.dataset.ready = 'true';
}

/** Remembers the new wording, but only once the edit is saved, not while typing. */
function flushReanchor() {
  if (reanchor.length) change(...reanchor);
  reanchor = [];
}

function place(h: Saved, start: number, end: number) {
  placed.set(h.id, { start, end, color: h.color, range: index.range(start, end) });
}

/** Where highlights overlap, the smallest is drawn on top, so none is hidden inside a larger one. */
function paint() {
  for (const c of COLORS) painted[c].clear();
  const all = [...placed.values()].map((p, order) => ({ ...p, order, above: [] as Placed[] })).sort((a, b) => a.start - b.start);
  all.forEach((a, i) => {
    for (let j = i + 1; j < all.length && all[j].start < a.end; j++) {
      const b = all[j];
      const smaller = (a.end - a.start) - (b.end - b.start) || b.order - a.order;
      if (smaller > 0) a.above.push(b);
      else b.above.push(a);
    }
  });
  for (const p of all) {
    if (!p.above.length) { painted[p.color].add(p.range); continue; }
    let from = p.start;
    for (const q of p.above.sort((a, b) => a.start - b.start)) {
      if (q.start > from) painted[p.color].add(index.range(from, q.start));
      from = Math.max(from, q.end);
    }
    if (from < p.end) painted[p.color].add(index.range(from, p.end));
  }
}

function clearPlaced() {
  clearTimeout(slice);
  for (const c of COLORS) painted[c].clear();
  placed.clear();
  lost.clear();
  pending = [];
  reanchor = [];
  delete document.body.dataset.ready;
}

function change(...changes: Change[]) {
  vscode.postMessage({ type: 'change', changes });
}

function selectionAnchor(): { anchor: Anchor; start: number; end: number } | undefined {
  const s = getSelection();
  if (!s?.rangeCount || s.isCollapsed || !content.contains(s.anchorNode) && !content.contains(s.focusNode)) return;
  const r = s.getRangeAt(0);
  let start = index.offset(r.startContainer, r.startOffset);
  let end = index.offset(r.endContainer, r.endOffset);
  while (start < end && text[start] === ' ') start++;
  while (end > start && text[end - 1] === ' ') end--;
  return end > start ? { anchor: createAnchor(index.text, start, end), start, end } : undefined;
}

function highlightSelection(color: Color) {
  const s = selectionAnchor();
  if (!s) return;
  const h: Saved = { id: crypto.randomUUID(), color, createdAt: new Date().toISOString(), ...s.anchor };
  saved.set(h.id, h);
  place(h, s.start, s.end);
  paint();
  getSelection()?.removeAllRanges();
  hideToolbar();
  change({ op: 'add', highlight: h });
}

function highlightAt(x: number, y: number): string | undefined {
  const at = document.caretPositionFromPoint?.(x, y) ?? legacyCaret(x, y);
  if (!at || !content.contains(at.offsetNode)) return;
  const offset = index.offset(at.offsetNode, at.offset);
  // The smallest one wins where highlights overlap.
  const hits = [...placed].reverse().filter(([, p]) => offset >= p.start && offset <= p.end).sort((a, b) => a[1].end - a[1].start - (b[1].end - b[1].start));
  // The nearest letter can be far from an empty part of the page.
  return hits.find(([, p]) => [...p.range.getClientRects()].some(r => x >= r.left - 1 && x <= r.right + 1 && y >= r.top - 3 && y <= r.bottom + 3))?.[0];
}

function legacyCaret(x: number, y: number) {
  const r = document.caretRangeFromPoint(x, y);
  return r && { offsetNode: r.startContainer, offset: r.startOffset };
}

function button(label: string, run: () => void, className = '') {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = className;
  b.title = label;
  b.setAttribute('aria-label', label);
  // Keep the text selected while clicking.
  b.addEventListener('mousedown', e => e.preventDefault());
  b.addEventListener('click', run);
  return b;
}

function showToolbar(rect: DOMRect, id?: string) {
  toolbar.replaceChildren(...COLORS.map((c, i) => button(
    id ? `Change to ${c}` : `Highlight ${c} (${i + 1})`,
    () => { if (id) { change({ op: 'color', id, color: c }); hideToolbar(); } else highlightSelection(c); },
    `swatch ${c}`,
  )));
  if (id) {
    const remove = button('Remove highlight', () => { change({ op: 'remove', id }); hideToolbar(); });
    remove.textContent = 'Remove';
    toolbar.append(remove);
  }
  toolbar.hidden = false;
  const box = toolbar.getBoundingClientRect();
  const above = rect.top - box.height - 8;
  toolbar.style.left = `${Math.max(8, Math.min(innerWidth - box.width - 8, rect.left + rect.width / 2 - box.width / 2))}px`;
  toolbar.style.top = `${above > 8 ? above : Math.min(innerHeight - box.height - 8, rect.bottom + 8)}px`;
}

function hideToolbar() { toolbar.hidden = true; }

function showLost() {
  lostBox.hidden = !lost.size;
  lostBox.querySelector('summary')!.textContent = `Lost highlights (${lost.size})`;
  lostBox.querySelector('ul')!.replaceChildren(...[...lost].map(id => {
    const h = saved.get(id)!;
    const li = document.createElement('li');
    const quote = document.createElement('q');
    quote.textContent = h.text.length > 300 ? `${h.text.slice(0, 300)}…` : h.text;
    const attach = button('Select the new text in the document, then click to attach this highlight to it', () => {
      const s = selectionAnchor();
      if (!s) return showError('Select the new text in the document first, then click "Attach to selection".');
      errorBox.hidden = true;
      getSelection()?.removeAllRanges();
      hideToolbar();
      change({ op: 'anchor', id, anchor: s.anchor });
    });
    attach.textContent = 'Attach to selection';
    const remove = button('Delete this lost highlight', () => change({ op: 'remove', id }));
    remove.textContent = 'Delete';
    li.append(quote, attach, remove);
    return li;
  }));
}

function showError(message: string) {
  errorBox.textContent = message;
  errorBox.hidden = false;
}

function remember() { vscode.setState({ path: docPath, scroll: window.scrollY }); }

let scrollTimer = 0;
window.addEventListener('scroll', () => {
  hideToolbar();
  clearTimeout(scrollTimer);
  scrollTimer = window.setTimeout(remember, 150);
}, { passive: true });

document.addEventListener('mouseup', e => {
  if (toolbar.contains(e.target as Node) || e.button !== 0) return;
  // The selection is only final after this event.
  setTimeout(() => {
    if (selectionAnchor()) return showToolbar(getSelection()!.getRangeAt(0).getBoundingClientRect());
    const id = (e.target as Element).closest('a') ? undefined : highlightAt(e.clientX, e.clientY);
    if (id) showToolbar(new DOMRect(e.clientX, e.clientY - 8, 0, 16), id);
    else hideToolbar();
  });
});

document.addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.key === 'Escape') return hideToolbar();
  const color = e.key.toLowerCase() === 'h' ? 'yellow' : COLORS[Number(e.key) - 1];
  if (color && selectionAnchor()) { e.preventDefault(); highlightSelection(color); }
});

// VS Code reads this attribute to decide which menu items to show.
window.addEventListener('contextmenu', e => {
  menuTarget = highlightAt(e.clientX, e.clientY);
  document.body.dataset.vscodeContext = JSON.stringify({ mhSelection: !!selectionAnchor(), mhHighlight: !!menuTarget });
}, true);

document.addEventListener('click', e => {
  const href = (e.target as Element).closest?.('a')?.getAttribute('href');
  if (!href) return;
  if (href.startsWith('#')) {
    e.preventDefault();
    let id = href.slice(1);
    try { id = decodeURIComponent(id); } catch { /* use it as written */ }
    document.getElementById(id)?.scrollIntoView();
  } else if (!/^[a-z][a-z0-9+.-]*:|^\/\//i.test(href)) {
    e.preventDefault();
    vscode.postMessage({ type: 'openLink', href });
  }
});

vscode.postMessage({ type: 'ready' });
