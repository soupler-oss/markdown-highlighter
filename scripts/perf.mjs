// Runs the real preview page in headless Chrome with a 1 MB document and 500 highlights.
import { build } from 'esbuild';
import { chromium } from 'playwright-core';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
await build({ entryPoints: ['src/render.ts'], outfile: '.test/render.cjs', bundle: true, platform: 'node', format: 'cjs' });
const { render } = createRequire(import.meta.url)('../.test/render.cjs');

let md = '# Big document\n\n';
const quotes = [];
for (let i = 0; md.length < 1_000_000; i++) {
  if (i % 12 === 0) md += `## Section ${i}\n\n`;
  const q = `Statement ${i} explains how item ${(i * 7919) % 1000} behaves under load`;
  quotes.push(q);
  md += `Some *opening* words with \`code\` and a [link](x.md). ${q}. More **ordinary** text follows here to fill out the paragraph nicely.\n\n`;
  if (i % 40 === 0) md += '```js\nconst a = 1;\n```\n\n| A | B |\n|---|---|\n| 1 | 2 |\n\n- one\n- two\n\n';
}
const t = performance.now();
const html = render(md);
const renderMs = performance.now() - t;
// Where each sentence really is, as a saved highlight would record it.
const plain = html.replace(/<[^>]+>/g, '');
const step = Math.floor(quotes.length / 500);
const make = edited => Array.from({ length: 500 }, (_, i) => {
  const text = quotes[i * step];
  return { id: `${i}`, text: edited && i % 10 === 0 ? text.replace('explains how', 'describes the way') : text, before: 'with code and a link. ', after: '. More ordinary text follows', start: plain.indexOf(quotes[i * step]), color: 'yellow', createdAt: '' };
});

const browser = await chromium.launch({ channel: 'chrome', headless: true });
for (const [name, highlights] of [['all exact', make(false)], ['50 of 500 edited', make(true)]]) {
  const page = await browser.newPage();
  await page.setContent(`<style>${readFileSync('media/style.css', 'utf8')}</style><details id="lost" hidden><summary></summary><ul></ul></details><main id="content"></main><div id="toolbar" hidden></div><div id="error" hidden></div>`);
  await page.evaluate(() => { window.sent = []; window.acquireVsCodeApi = () => ({ postMessage: m => sent.push(m), getState() {}, setState() {} }); });
  await page.addScriptTag({ path: 'dist/webview.js' });
  const r = await page.evaluate(async ({ html, highlights }) => {
    const start = performance.now();
    let longest = 0;
    new PerformanceObserver(l => l.getEntries().forEach(e => longest = Math.max(longest, e.duration))).observe({ entryTypes: ['longtask'] });
    window.postMessage({ type: 'document', path: '/x.md', html, baseUri: 'https://x/', clean: true, highlights });
    while (!document.querySelector('#content').firstChild) await new Promise(r => setTimeout(r));
    await new Promise(r => requestAnimationFrame(() => setTimeout(r)));
    const shown = performance.now() - start;
    while (!document.body.dataset.ready) await new Promise(r => setTimeout(r, 1));
    await new Promise(r => requestAnimationFrame(() => setTimeout(r)));
    const total = performance.now() - start;
    await new Promise(r => setTimeout(r, 200));
    return { textShownMs: Math.round(shown), highlightsDoneMs: Math.round(total), longestBlockMs: Math.round(longest), painted: [...CSS.highlights.values()].reduce((n, h) => n + h.size, 0), lost: document.querySelectorAll('#lost li').length };
  }, { html, highlights });
  console.log(name, { mb: +(md.length / 1e6).toFixed(2), markdownMs: Math.round(renderMs), ...r });
  await page.close();
}
await browser.close();
