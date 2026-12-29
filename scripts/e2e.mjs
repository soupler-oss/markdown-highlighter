// Drives the installed VS Code with a throwaway home folder and profile.
// Usage: node scripts/e2e.mjs <empty work folder> features|memory [cycles] [ours|builtin]
import assert from 'node:assert/strict';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { _electron } from 'playwright-core';

const work = path.resolve(process.argv[2]);
const mode = process.argv[3] ?? 'features';
const cycles = Number(process.argv[4] ?? 50);
const kind = process.argv[5] ?? 'ours';
const home = path.join(work, 'h');
const ws = path.join(home, 'proj');
const doc = path.join(ws, 'plan.md');
const saved = path.join(home, '.highlights/proj/plan.md.json');
const app = '/Applications/Visual Studio Code.app/Contents/MacOS';
const executablePath = path.join(app, (await fs.readdir(app))[0]);
await fs.mkdir(path.join(work, 'u/User'), { recursive: true });
await fs.mkdir(ws, { recursive: true });
await fs.writeFile(path.join(work, 'u/User/settings.json'), JSON.stringify({ 'telemetry.telemetryLevel': 'off', 'update.mode': 'none', 'workbench.startupEditor': 'none', 'chat.disableAIFeatures': true, 'window.restoreWindows': 'all', 'files.simpleDialog.enable': true }));
const original = `---\ntitle: hidden\n---\n# Plan\n\nOur launch date is March 5. Budget is not final.\n\nThe team meets every Tuesday to review progress.\n\n![pic](pic.png)\n\n<script>document.title='bad'</script><img src=x onerror="document.body.dataset.bad=1">\n\n${'Filler text with *some* words.\n\n'.repeat(mode === 'memory' ? 6000 : 5)}\n`;
await fs.writeFile(doc, original);
await fs.writeFile(path.join(ws, 'pic.png'), Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64'));

const launch = () => _electron.launch({
  executablePath,
  args: [`--extensionDevelopmentPath=${process.cwd()}`, `--user-data-dir=${work}/u`, `--extensions-dir=${work}/x`, '--disable-workspace-trust', '--skip-welcome', '--skip-release-notes', '--use-inmemory-secretstorage', ws],
  env: { ...process.env, HOME: home },
  timeout: 60000,
});
const until = async (what, fn, ms = 15000) => {
  const end = Date.now() + ms;
  for (;;) {
    const v = await fn().catch(() => undefined);
    if (v) return v;
    if (Date.now() > end) { await win?.screenshot({ path: path.join(work, 'fail.png') }).catch(() => {}); throw new Error(`Timed out: ${what}`); }
    await new Promise(r => setTimeout(r, 50));
  }
};
const readSaved = async () => JSON.parse(await fs.readFile(saved, 'utf8')).highlights;
const preview = () => until('preview ready', async () => {
  for (const f of win.frames()) if (await f.evaluate(() => document.body?.dataset.ready === 'true' && document.visibilityState === 'visible').catch(() => false)) return f;
});
const openDoc = async () => {
  await win.keyboard.press('Meta+P');
  await win.waitForSelector('.quick-input-widget input', { state: 'visible' });
  await win.keyboard.type('plan.md');
  await win.waitForTimeout(700);
  await win.keyboard.press('Enter');
  await win.waitForSelector('.monaco-editor .view-lines');
};
const select = (f, s) => f.evaluate(s => {
  const w = document.createTreeWalker(document.querySelector('#content'), NodeFilter.SHOW_TEXT);
  while (w.nextNode()) {
    const i = w.currentNode.data.indexOf(s);
    if (i >= 0) { getSelection().setBaseAndExtent(w.currentNode, i, w.currentNode, i + s.length); document.dispatchEvent(new MouseEvent('mouseup', { bubbles: true })); return true; }
  }
}, s);
const painted = f => f.evaluate(() => [...CSS.highlights].flatMap(([k, h]) => [...h].map(r => `${k}:${r}`)).sort());
const ok = m => console.log('ok  ', m);

let win;
let vs = await launch();
win = await vs.firstWindow();
await win.waitForSelector('.monaco-workbench');
await win.waitForTimeout(2000);
await openDoc();
await win.click('.monaco-editor .view-lines');
await win.keyboard.press('Meta+K');
await win.keyboard.press('h');
let f = await preview();
ok('Cmd+K H opens the preview');

if (mode === 'features') {
assert.deepEqual(await f.evaluate(() => [document.body.dataset.bad, document.querySelectorAll('#content script').length, document.querySelector('#content').textContent.includes('hidden')]), [undefined, 0, false]);
ok('scripts are blocked and front matter is hidden');
await until('image', () => f.evaluate(() => document.querySelector('img[alt=pic]').naturalWidth === 1));
ok('local images load');

await select(f, 'Budget is not final.');
await f.click('#toolbar .yellow');
await select(f, 'every Tuesday');
await f.click('#toolbar .blue');
await until('two saved', async () => (await readSaved()).length === 2);
assert.equal(await fs.readFile(doc, 'utf8'), original);
ok('highlights are saved, and the .md file is unchanged');
await win.screenshot({ path: path.join(work, 'preview.png') });

const box = await f.evaluate(() => { const r = [...CSS.highlights.get('mh-blue')][0].getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
await f.locator('html').click({ position: box });
await f.click('#toolbar .pink');
await until('recoloured', async () => (await readSaved()).some(h => h.color === 'pink'));
ok('clicking a highlight changes its colour');

await f.locator('html').click({ position: box, button: 'right' });
await win.waitForTimeout(500);
const ctx = await f.evaluate(() => document.body.dataset.vscodeContext);
assert.ok(JSON.parse(ctx).mhHighlight);
await win.keyboard.press('Escape');
ok('right-click recognises a highlight');

await fs.writeFile(doc, original.replace('every Tuesday', 'every Wednesday').replace('Budget is not final', 'Budget is not yet final'));
await until('near match', async () => (await painted(f)).join() === 'mh-pink:every Wednesday,mh-yellow:Budget is not yet final.', 8000).catch(async e => { console.log(await painted(f)); throw e; });
await until('new wording saved', async () => (await readSaved()).some(h => h.text === 'Budget is not yet final.'));
ok('highlights follow an edit made outside VS Code');

await fs.writeFile(doc, original.replace('The team meets every Tuesday to review progress.', 'Nothing here now.'));
await until('lost', () => f.evaluate(() => document.querySelectorAll('#lost li').length === 1));
assert.equal((await readSaved()).length, 2);
await fs.writeFile(doc, original);
await until('found again', async () => (await painted(f)).length === 2 && f.evaluate(() => document.querySelector('#lost').hidden));
ok('deleted text is listed as lost, and comes back if the text does');

await vs.close();
vs = await launch();
win = await vs.firstWindow();
await win.waitForSelector('.monaco-workbench');
f = await preview();
assert.equal((await painted(f)).length, 2);
ok('highlights are still there after restarting VS Code');
await vs.close();
process.exit(0);
}

const cdp = await vs.context().newCDPSession(win);
// Collects garbage first, so what remains is really still in use.
const memory = async () => {
  for (let i = 0; i < 3; i++) { await cdp.send('HeapProfiler.collectGarbage'); await win.waitForTimeout(300); }
  const { documents, nodes, jsEventListeners } = await cdp.send('Memory.getDOMCounters');
  const { usedSize } = await cdp.send('Runtime.getHeapUsage');
  const m = await vs.evaluate(({ app }) => app.getAppMetrics().map(p => ({ name: p.name ?? p.type, mb: Math.round(p.memory.workingSetSize / 1024) })));
  return JSON.stringify({ total: m.reduce((n, p) => n + p.mb, 0), windowHeapMb: +(usedSize / 1048576).toFixed(1), documents, nodes, listeners: jsEventListeners, each: m.map(p => `${p.name}:${p.mb}`).join(' ') });
};
const tabs = n => until(`${n} tabs`, async () => (await win.$$('.tab')).length === n);
const closePreview = async () => {
  await tabs(2);
  const tab = win.locator('.tab').last();
  await tab.hover();
  await tab.locator('.tab-actions .action-label').click();
  await tabs(1);
};
await closePreview();
try {
  // The first opens load code that stays; steady growth after that would be a leak.
  for (let i = 0; i <= cycles; i++) {
    if (i % Math.ceil(cycles / 5) === 0) { await win.waitForTimeout(2000); console.log(kind, i, await memory()); }
    if (i === cycles) break;
    await win.click('.monaco-editor .view-lines');
    if (kind === 'ours') {
      await win.keyboard.press('Meta+K');
      await win.keyboard.press('h');
      await preview();
    } else {
      await win.keyboard.press('Meta+K');
      await win.keyboard.press('v');
      await until('built-in preview', async () => {
        for (const f of win.frames()) if (await f.evaluate(() => document.querySelectorAll('p').length > 5000).catch(() => false)) return true;
      });
    }
    await closePreview();
  }
} finally {
  await vs.close();
}
