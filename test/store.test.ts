import assert from 'node:assert/strict';
import { promises as fs } from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { test } from 'node:test';
import { HighlightStore } from '../src/store';
import type { Highlight } from '../src/types';

const h = (id: string): Highlight => ({ id, text: id, before: '', after: '', start: 0, color: 'yellow', createdAt: '' });
const ids = async (s: HighlightStore, p: string) => (await s.load(p)).map(x => x.id).sort();

async function setup() {
  const home = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), 'mh-')));
  const file = async (rel: string) => {
    const p = path.join(home, rel);
    await fs.mkdir(path.dirname(p), { recursive: true });
    await fs.writeFile(p, '# Hi');
    return p;
  };
  const make = () => new HighlightStore(path.join(home, '.highlights'), home);
  return { home, file, make, store: make() };
}

test('mirrors the document path, and only this user can read it', async () => {
  const { home, file, store } = await setup();
  const doc = await file('work/opsmira/docs/plan.md');
  await store.change(doc, [{ op: 'add', highlight: h('a') }]);
  const saved = path.join(home, '.highlights/work/opsmira/docs/plan.md.json');
  assert.equal((await fs.stat(saved)).mode & 0o777, 0o600);
  assert.equal((await fs.stat(path.join(home, '.highlights'))).mode & 0o777, 0o700);
  assert.equal(await fs.readFile(doc, 'utf8'), '# Hi');
});
test('adds, recolours and removes, and leaves nothing behind', async () => {
  const { home, file, store } = await setup();
  const doc = await file('a/x.md');
  await store.change(doc, [{ op: 'add', highlight: h('a') }]);
  await store.change(doc, [{ op: 'color', id: 'a', color: 'pink' }]);
  assert.equal((await store.load(doc))[0].color, 'pink');
  await store.change(doc, [{ op: 'remove', id: 'a' }]);
  assert.deepEqual(await fs.readdir(path.join(home, '.highlights')), []);
});
test('two windows saving at once lose nothing', async () => {
  const { file, make } = await setup();
  const doc = await file('x.md');
  const [one, two] = [make(), make()];
  await Promise.all(Array.from({ length: 40 }, (_, i) => (i % 2 ? one : two).change(doc, [{ op: 'add', highlight: h(`${i}`) }])));
  assert.equal((await one.load(doc)).length, 40);
});
test('recovers from a lock left by a crash', async () => {
  const { file, store } = await setup();
  const doc = await file('x.md');
  await store.change(doc, [{ op: 'add', highlight: h('a') }]);
  const lock = (await store.fileFor(doc)) + '.lock';
  await fs.writeFile(lock, '');
  await fs.utimes(lock, new Date(0), new Date(0));
  await store.change(doc, [{ op: 'add', highlight: h('b') }]);
  assert.deepEqual(await ids(store, doc), ['a', 'b']);
});
test('never overwrites a damaged file', async () => {
  const { file, store } = await setup();
  const doc = await file('x.md');
  await store.change(doc, [{ op: 'add', highlight: h('a') }]);
  const saved = await store.fileFor(doc);
  await fs.writeFile(saved, '{"version":1,"highl');
  await assert.rejects(store.change(doc, [{ op: 'add', highlight: h('b') }]), /left untouched/);
  assert.equal(await fs.readFile(saved, 'utf8'), '{"version":1,"highl');
});
test('follows a renamed file and a renamed folder', async () => {
  const { home, file, store } = await setup();
  const doc = await file('proj/docs/x.md');
  await store.change(doc, [{ op: 'add', highlight: h('a') }]);
  await fs.rename(doc, path.join(home, 'proj/docs/y.md'));
  await store.renamed(doc, path.join(home, 'proj/docs/y.md'));
  assert.deepEqual(await ids(store, path.join(home, 'proj/docs/y.md')), ['a']);
  await fs.rename(path.join(home, 'proj'), path.join(home, 'new'));
  await store.renamed(path.join(home, 'proj'), path.join(home, 'new'));
  assert.deepEqual(await ids(store, path.join(home, 'new/docs/y.md')), ['a']);
  assert.equal((await store.list())[0].source, path.join(home, 'new/docs/y.md'));
});
test('relinking merges with highlights already at the new path', async () => {
  const { file, store } = await setup();
  const [from, to] = [await file('old/x.md'), await file('new/x.md')];
  await store.change(from, [{ op: 'add', highlight: h('a') }]);
  await store.change(to, [{ op: 'add', highlight: h('b') }]);
  await fs.rm(from);
  await store.move(from, to);
  assert.deepEqual(await ids(store, to), ['a', 'b']);
  assert.equal((await store.list()).length, 1);
});
test('a document reached through a link shares its highlights', async () => {
  const { home, file, store } = await setup();
  const doc = await file('real/x.md');
  await fs.symlink(path.join(home, 'real'), path.join(home, 'link'));
  await store.change(path.join(home, 'link/x.md'), [{ op: 'add', highlight: h('a') }]);
  assert.deepEqual(await ids(store, doc), ['a']);
});
test('handles documents outside the home folder', async () => {
  const { home, store } = await setup();
  assert.equal(await store.fileFor('/Volumes/usb-none/x.md'), path.join(home, '.highlights/_outside-home/Volumes/usb-none/x.md.json'));
});
