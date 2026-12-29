// The L5-001 walk-through, done with real mouse and keyboard input on the packaged extension.
// Uses a throwaway home folder and profile. The groups don't depend on each other,
// so run them at the same time. Usage: node scripts/walkthrough.mjs <empty work folder> edit|move|windows|previews
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { _electron } from 'playwright-core';

const work = path.resolve(process.argv[2]);
const group = process.argv[3];
assert.ok(['edit', 'move', 'windows', 'previews'].includes(group), 'Choose edit, move, windows or previews');
const home = path.join(work, 'h');
const ws = path.join(home, 'ht');
const store = path.join(home, '.highlights/ht');
const contents = '/Applications/Visual Studio Code.app/Contents';
const executablePath = path.join(contents, 'MacOS', (await fs.readdir(path.join(contents, 'MacOS')))[0]);
const env = { ...process.env, HOME: home };
const dirs = [`--user-data-dir=${work}/u`, `--extensions-dir=${work}/x`];
await fs.mkdir(path.join(work, 'u/User'), { recursive: true });
await fs.mkdir(path.join(ws, 'docs'), { recursive: true });
await fs.writeFile(path.join(work, 'u/User/settings.json'), JSON.stringify({
  'telemetry.telemetryLevel': 'off', 'update.mode': 'none', 'workbench.startupEditor': 'none', 'chat.disableAIFeatures': true,
  'files.simpleDialog.enable': true, 'explorer.confirmDragAndDrop': false,
  // Menus drawn by VS Code can be clicked by a script. Native macOS ones can't.
  'window.menuStyle': 'custom',
}));
const PLAN = '# Plan\n\nThe launch is on March 5. The budget is not final.\n\nThe team meets every Tuesday to review progress.\n\nSupport will answer questions by email.\n';
await fs.writeFile(path.join(ws, 'docs/plan.md'), PLAN);
await fs.writeFile(path.join(ws, 'docs/notes.md'), '# Notes\n\nRemember to call the printer on Monday.\n\nThe new logo is ready for review.\n');
await fs.writeFile(path.join(ws, 'docs/mixed.md'), '# Mixed\n\n- First item\n- Second item\n\n| A | B |\n|---|---|\n| left cell | right cell |\n\n```js\nconst answer = 42;\n```\n');
execFileSync(path.join(contents, 'Resources/app/bin/code'), [...dirs, '--install-extension', path.resolve('markdown-highlighter.vsix')], { env, stdio: 'ignore' });

let vs, win;
const until = async (what, fn, ms = 8000) => {
  const end = Date.now() + ms;
  for (;;) {
    const v = await fn().catch(() => undefined);
    if (v) return v;
    if (Date.now() > end) throw new Error(`Timed out: ${what}`);
    await new Promise(r => setTimeout(r, 50));
  }
};
const launch = async () => {
  vs = await _electron.launch({ executablePath, args: [...dirs, '--disable-workspace-trust', '--skip-welcome', '--skip-release-notes', '--use-inmemory-secretstorage', ws], env, timeout: 60000 });
  vs.context().setDefaultTimeout(8000);
  win = await vs.firstWindow();
  await win.waitForSelector('.monaco-workbench');
  await win.waitForTimeout(2000);
};
const quickInput = async (w, key, text) => {
  await w.keyboard.press(key);
  await w.waitForSelector('.quick-input-widget input', { state: 'visible' });
  await w.waitForTimeout(300);
  await w.keyboard.type(text);
  await w.waitForTimeout(900);
  await w.keyboard.press('Enter');
};
const frame = (w = win, needle = '') => until('preview ready', async () => {
  for (const f of w.frames()) if (await f.evaluate(n => document.body?.dataset.ready === 'true' && document.visibilityState === 'visible' && document.querySelector('#content').textContent.includes(n), needle).catch(() => false)) return f;
});
const row = (w, name) => w.locator('.explorer-folders-view .monaco-list-row', { hasText: name });
const openPreview = async (w, name, needle, folder = 'docs') => {
  await row(w, folder).waitFor();
  if (!(await row(w, name).count())) await row(w, folder).click();
  await row(w, name).dblclick();
  await w.waitForSelector(`.tab.active[data-resource-name="${name}"]`);
  await w.click('.editor-group-container.active .monaco-editor .view-lines');
  await w.keyboard.press('Meta+K');
  await w.keyboard.press('h');
  return frame(w, needle);
};
const rect = (f, s, end) => f.evaluate(([s, end]) => {
  const t = document.createTreeWalker(document.querySelector('#content'), NodeFilter.SHOW_TEXT);
  while (t.nextNode()) {
    const i = t.currentNode.data.indexOf(s);
    if (i < 0) continue;
    const r = document.createRange();
    r.setStart(t.currentNode, end ? i + s.length - 1 : i);
    r.setEnd(t.currentNode, end ? i + s.length : i + 1);
    const b = r.getBoundingClientRect();
    return { x: end ? b.right : b.left, y: b.top + b.height / 2 };
  }
}, [s, end]);
// Page position of a point inside the preview.
const at = async (f, p) => {
  let x = p.x, y = p.y;
  for (let g = f; g.parentFrame(); g = g.parentFrame()) { const b = await (await g.frameElement()).boundingBox(); if (b) return { x: x + b.x, y: y + b.y }; }
  return { x, y };
};
const drag = async (w, f, from, to = from) => {
  const a = await at(f, await rect(f, from, false));
  const b = await at(f, await rect(f, to, true));
  await w.mouse.move(a.x + 0.5, a.y);
  await w.mouse.down();
  await w.mouse.move((a.x + b.x) / 2, (a.y + b.y) / 2, { steps: 4 });
  await w.mouse.move(b.x, b.y, { steps: 4 });
  await w.mouse.up();
  await until('text selected', () => f.evaluate(() => !document.querySelector('#toolbar').hidden && getSelection().toString().length > 0));
};
const rightClick = async (w, f, s, item) => {
  const a = await at(f, await rect(f, s, false));
  await w.mouse.click(a.x + 20, a.y, { button: 'right' });
  const entry = w.locator('.monaco-menu .action-label', { hasText: item }).first();
  await entry.waitFor({ state: 'visible', timeout: 5000 });
  const all = await w.locator('.monaco-menu .action-label').allTextContents();
  await entry.click();
  return all.filter(Boolean);
};
const painted = f => f.evaluate(() => [...CSS.highlights].flatMap(([k, h]) => [...h].map(r => `${k.slice(3)}:${r.toString().replace(/\s+/g, ' ').trim()}`)).sort());
const shows = async (f, want) => {
  try { await until('highlights', async () => (await painted(f)).join('|') === [...want].sort().join('|')); }
  catch { assert.deepEqual(await painted(f), [...want].sort()); }
};
const saved = async name => JSON.parse(await fs.readFile(path.join(store, name), 'utf8')).highlights;
const gone = p => fs.access(p).then(() => false, () => true);

let failed = 0, n = 0;
const test = async (name, run) => {
  n++;
  try { await run(); console.log(`PASS ${name}`); }
  catch (e) { failed++; console.log(`FAIL ${name}\n     ${e.message}`); }
  let i = 0;
  for (const w of vs.windows()) await w.screenshot({ path: path.join(work, `test${n}-${++i}.png`) }).catch(() => {});
};

const BOTH = 'pink:The budget is not final. The team meets every Tuesday to review progress.';
// The smaller highlight is drawn over the larger one, which splits it in two.
const SPLIT = ['pink:The budget is not final. The team meets', 'pink:to review progress.'];
const TUE = 'yellow:every Tuesday';
await launch();
try {
  let f;
  if (group === 'edit') {
  await test('1 right-click menu, several paragraphs', async () => {
    f = await openPreview(win, 'plan.md', 'launch');
    await drag(win, f, 'The budget is not final.');
    console.log('     menu on a selection:', (await rightClick(win, f, 'The budget', 'Highlight Selection')).join(' | '));
    await shows(f, ['yellow:The budget is not final.']);
    console.log('     menu on a highlight:', (await rightClick(win, f, 'The budget', 'Remove Highlight')).join(' | '));
    await shows(f, []);
    await drag(win, f, 'The budget', 'to review progress.');
    await win.keyboard.press('4');
    await shows(f, [BOTH]);
    await until('saved', async () => (await saved('docs/plan.md.json')).length === 1);
  });

  await test('lists, tables and code', async () => {
    const g = await openPreview(win, 'mixed.md', 'First item');
    for (const [from, to, key] of [['First item', 'Second item', '1'], ['left cell', 'left cell', '2'], ['const answer', 'const answer', '3']]) {
      await drag(win, g, from, to);
      await win.keyboard.press(key);
    }
    await shows(g, ['yellow:First item Second item', 'green:left cell', 'blue:const answer']);
    await until('saved', async () => (await saved('docs/mixed.md.json')).length === 3);
    await win.locator('.tab', { hasText: 'mixed.md (Highlighter)' }).locator('.action-label').click();
    await win.locator('.tab', { hasText: 'mixed.md' }).locator('.action-label').click();
    await win.locator('.tab', { hasText: 'plan.md (Highlighter)' }).click();
    f = await frame(win, 'launch');
  });

  await test('2 lost highlights, attach to selection', async () => {
    await drag(win, f, 'Support will answer questions by email.');
    await win.keyboard.press('1');
    await until('two saved', async () => (await saved('docs/plan.md.json')).length === 2);
    await win.locator('.tab').first().click();
    await win.click('.editor-group-container.active .monaco-editor .view-lines');
    await win.keyboard.press('Meta+ArrowDown');
    await win.keyboard.press('ArrowUp');
    await win.keyboard.press('Meta+ArrowLeft');
    await win.keyboard.press('Meta+Shift+ArrowRight');
    await win.keyboard.press('Backspace');
    await win.keyboard.press('Meta+S');
    await until('sentence deleted from the file', async () => (await fs.readFile(path.join(ws, 'docs/plan.md'), 'utf8')).trimEnd() === PLAN.replace('Support will answer questions by email.', '').trimEnd());
    await win.locator('.tab', { hasText: '(Highlighter)' }).click();
    f = await frame(win, 'launch');
    await until('Lost highlights (1)', () => f.evaluate(() => document.querySelector('#lost summary').textContent === 'Lost highlights (1)' && !document.querySelector('#lost').hidden));
    await f.locator('#lost summary').click();
    await drag(win, f, 'every Tuesday');
    await f.locator('#lost button', { hasText: 'Attach to selection' }).click();
    await shows(f, [...SPLIT, TUE]);
    await until('box gone', () => f.evaluate(() => document.querySelector('#lost').hidden));
  });

  await test('3 rename in the Explorer', async () => {
    await win.keyboard.press('Meta+Shift+E');
    await row(win, 'plan.md').click();
    await win.keyboard.press('Enter');
    const input = win.locator('.explorer-folders-view input');
    await input.waitFor({ state: 'visible', timeout: 5000 });
    await input.fill('plan2.md');
    await win.keyboard.press('Enter');
    await until('renamed on disk', async () => !(await gone(path.join(ws, 'docs/plan2.md'))));
    await until('preview title', async () => (await win.locator('.tab', { hasText: 'plan2.md (Highlighter)' }).count()) === 1);
    await win.locator('.tab', { hasText: '(Highlighter)' }).click();
    f = await frame(win, 'launch');
    await shows(f, [...SPLIT, TUE]);
    assert.equal((await saved('docs/plan2.md.json')).length, 2);
    assert.ok(await gone(path.join(store, 'docs/plan.md.json')), 'old saved file is still there');
  });

  }

  if (group === 'move') await test('4 relink after moving a folder', async () => {
    f = await openPreview(win, 'plan.md', 'launch');
    await drag(win, f, 'every Tuesday');
    await win.keyboard.press('1');
    await until('saved', async () => (await saved('docs/plan.md.json')).length === 1);
    f = await openPreview(win, 'notes.md', 'printer');
    await drag(win, f, 'The new logo is ready for review.');
    await win.keyboard.press('2');
    await until('saved', async () => (await saved('docs/notes.md.json')).length === 1);
    await vs.close();
    await fs.rename(path.join(ws, 'docs'), path.join(ws, 'moved'));
    await launch();
    await win.keyboard.press('Meta+K');
    await win.keyboard.press('Meta+W');
    await until('old tabs closed', async () => (await win.locator('.tab').count()) === 0);
    f = await openPreview(win, 'plan.md', 'launch', 'moved');
    await shows(f, []);
    await quickInput(win, 'Meta+Shift+P', 'Relink Highlights');
    const pick = win.locator('.quick-input-list .monaco-list-row', { hasText: 'docs/plan.md' });
    await pick.waitFor({ state: 'visible', timeout: 5000 });
    console.log('     choices:', (await win.locator('.quick-input-list .monaco-list-row').allTextContents()).join(' | '));
    await pick.click();
    const all = win.locator('.notifications-toasts .monaco-button', { hasText: 'Relink All' });
    await all.waitFor({ state: 'visible', timeout: 5000 });
    console.log('     offer:', await win.locator('.notification-list-item-message').first().textContent());
    // The guide says the highlights return and then the offer appears.
    const early = await painted(f);
    console.log('     shown while the offer is open:', JSON.stringify(early));
    await win.screenshot({ path: path.join(work, 'offer.png') });
    await all.click();
    await shows(f, [TUE]);
    f = await openPreview(win, 'notes.md', 'printer', 'moved');
    await shows(f, ['green:The new logo is ready for review.']);
    assert.equal(early.length, 1, 'highlights did not return until the offer was answered');
  });

  // From each kind of VS Code's own preview: the button, the right-click menu and the shortcut.
  if (group === 'previews') for (const [kind, command] of [['in a tab', 'Markdown: Open Preview'], ['to the side', 'Markdown: Open Preview to the Side'], ['instead of the text', 'View: Reopen Editor With...']]) {
    for (const way of ['button', 'menu', 'shortcut']) await test(`${kind}: ${way}`, async () => {
      await win.keyboard.press('Meta+K');
      await win.keyboard.press('Meta+W');
      await until('tabs closed', async () => (await win.locator('.tab').count()) === 0);
      await row(win, 'docs').waitFor();
      if (!(await row(win, 'plan.md').count())) await row(win, 'docs').click();
      await row(win, 'plan.md').dblclick();
      await win.waitForSelector('.tab.active[data-resource-name="plan.md"]');
      await win.click('.monaco-editor .view-lines');
      await quickInput(win, 'Meta+Shift+P', command);
      if (kind === 'instead of the text') {
        const choice = win.locator('.quick-input-list .monaco-list-row', { hasText: 'Markdown Preview' }).first();
        await choice.click();
      }
      const g = await until('VS Code preview', async () => {
        for (const x of win.frames()) if (await x.evaluate(() => !document.querySelector('#content') && [...document.querySelectorAll('p')].some(p => p.textContent.includes('The launch'))).catch(() => false)) return x;
      });
      await win.waitForTimeout(500);
      const where = await at(g, await g.evaluate(() => { const b = [...document.querySelectorAll('p')].find(p => p.textContent.includes('The launch')).getBoundingClientRect(); return { x: b.left + 20, y: b.top + b.height / 2 }; }));
      await win.mouse.click(where.x, where.y, way === 'menu' ? { button: 'right' } : {});
      if (way === 'menu') await win.locator('.monaco-menu .action-label', { hasText: 'Open with Highlighter' }).click();
      else if (way === 'button') await win.locator('.editor-group-container.active .editor-actions .action-label[aria-label*="Open with Highlighter"]').click();
      else { await win.keyboard.press('Meta+K'); await win.keyboard.press('h'); }
      await until('our tab', async () => (await win.locator('.tab.active', { hasText: 'plan.md (Highlighter)' }).count()) === 1);
      f = await frame(win, 'launch');
      await drag(win, f, 'The launch');
      await win.keyboard.press('Escape');
    });
  }

  if (group === 'windows') await test('5 two windows', async () => {
    const one = win;
    const f1 = await openPreview(one, 'plan.md', 'launch');
    const opening = vs.waitForEvent('window');
    await one.keyboard.press('Meta+Shift+N');
    const two = await opening;
    await two.waitForSelector('.monaco-workbench');
    await two.waitForTimeout(2000);
    await two.keyboard.press('Meta+O');
    const box = two.locator('.quick-input-widget input:visible').first();
    await box.waitFor();
    await two.waitForTimeout(500);
    await box.fill(path.join(ws, 'docs/plan.md'));
    await two.waitForTimeout(900);
    await two.keyboard.press('Enter');
    await two.waitForSelector('.monaco-editor .view-lines');
    await two.click('.monaco-editor .view-lines');
    await two.keyboard.press('Meta+K');
    await two.keyboard.press('h');
    const f2 = await frame(two, 'launch');
    await drag(one, f1, 'The launch');
    await one.keyboard.press('2');
    await drag(two, f2, 'March 5');
    await two.keyboard.press('3');
    const want = ['green:The launch', 'blue:March 5'];
    await until('both saved', async () => (await saved('docs/plan.md.json')).length === 2);
    // Neither tab is clicked: each window should update by itself.
    const start = Date.now();
    await shows(f1, want);
    await shows(f2, want);
    console.log(`     both windows up to date after ${Date.now() - start} ms`);
    // Removing the last highlight deletes the saved file, and the other window must notice that too.
    await rightClick(one, f1, 'The launch', 'Remove Highlight');
    await shows(f2, ['blue:March 5']);
    await rightClick(two, f2, 'March 5', 'Remove Highlight');
    await shows(f1, []);
  });
} finally {
  await vs.close().catch(() => {});
}
console.log(failed ? `${failed} of ${n} failed` : `All ${n} passed`);
process.exit(failed ? 1 : 0);
