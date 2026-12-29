import { build } from 'esbuild';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const common = { bundle: true, minify: true, logLevel: 'info', metafile: true, legalComments: 'none' };
const results = await Promise.all([
  build({ ...common, entryPoints: ['src/extension.ts'], outfile: 'dist/extension.js', platform: 'node', format: 'cjs', target: 'node20', external: ['vscode'] }),
  build({ ...common, entryPoints: ['src/webview/main.ts'], outfile: 'dist/webview.js', platform: 'browser', format: 'iife', target: 'chrome128' }),
]);

// The licenses of everything bundled have to travel with the package.
const packages = new Set();
for (const input of results.flatMap(r => Object.keys(r.metafile.inputs))) {
  const dir = input.match(/^(.*node_modules\/(?:@[^/]+\/)?[^/]+)\//)?.[1];
  if (dir) packages.add(dir);
}
const notices = [...packages].sort().map(dir => {
  const { name, version, license } = JSON.parse(readFileSync(path.join(dir, 'package.json'), 'utf8'));
  const files = existsSync(dir) ? readdirSync(dir).filter(f => /^(licen[sc]e|notice)/i.test(f)) : [];
  if (!files.length) throw new Error(`No license file in ${dir}`);
  return `${name} ${version} (${license})\n\n${files.map(f => readFileSync(path.join(dir, f), 'utf8').trim()).join('\n\n')}`;
});
writeFileSync('dist/THIRD_PARTY_NOTICES.txt', `Markdown Highlighter includes the following software.\n\n${notices.join(`\n\n${'-'.repeat(72)}\n\n`)}\n`);
