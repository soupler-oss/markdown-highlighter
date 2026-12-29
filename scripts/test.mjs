import { build } from 'esbuild';
import { spawnSync } from 'node:child_process';
await build({ entryPoints: ['test/anchor.test.ts', 'test/store.test.ts'], outdir: '.test', bundle: true, platform: 'node', format: 'cjs', outExtension: { '.js': '.cjs' } });
process.exit(spawnSync(process.execPath, ['--test', '.test/anchor.test.cjs', '.test/store.test.cjs'], { stdio: 'inherit' }).status ?? 1);
