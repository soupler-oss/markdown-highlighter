import { promises as fs } from 'fs';
import * as os from 'os';
import * as path from 'path';
import type { Change, Highlight } from './types';

interface StoreFile { version: 1; source: string; highlights: Highlight[] }

const OUTSIDE_HOME = '_outside-home';

/** Resolves links, and still works when the end of the path no longer exists. */
async function canonical(p: string): Promise<string> {
  try {
    return (await fs.realpath(p)).normalize('NFC');
  } catch {
    const parent = path.dirname(p);
    return parent === p ? p : path.join(await canonical(parent), path.basename(p)).normalize('NFC');
  }
}

export const isInside = (child: string, parent: string) => child === parent || child.startsWith(parent + path.sep);

export class HighlightStore {
  private queue: Promise<unknown> = Promise.resolve();
  constructor(readonly root = path.join(os.homedir(), '.highlights'), private readonly home = os.homedir()) {}

  async load(doc: string): Promise<Highlight[]> {
    return (await this.read(await this.fileFor(doc)))?.highlights ?? [];
  }

  /** Re-reads the file under a lock before saving, so two windows don't overwrite each other. */
  change(doc: string, changes: Change[]): Promise<Highlight[]> {
    return this.enqueue(async () => {
      const file = await this.fileFor(doc);
      const source = await canonical(doc);
      const saved = await this.locked(file, async () => {
        let list = (await this.read(file))?.highlights ?? [];
        for (const c of changes) {
          if (c.op === 'add') list = [...list.filter(h => h.id !== c.highlight.id), c.highlight];
          else if (c.op === 'remove') list = list.filter(h => h.id !== c.id);
          else if (c.op === 'color') list = list.map(h => (h.id === c.id ? { ...h, color: c.color } : h));
          else list = list.map(h => (h.id === c.id ? { ...h, ...c.anchor } : h));
        }
        await this.write(file, source, list);
        return list;
      });
      if (!saved.length) await this.prune(path.dirname(file));
      return saved;
    });
  }

  /** Moves highlights to a new document path, merging with any already there. */
  move(from: string, to: string): Promise<void> {
    return this.enqueue(async () => {
      const oldFile = await this.fileFor(from);
      const newFile = await this.fileFor(to);
      if (oldFile === newFile) return;
      const source = await canonical(to);
      // Always lock in the same order, so two windows can't wait on each other.
      const [first, second] = [oldFile, newFile].sort();
      await this.locked(first, () => this.locked(second, async () => {
        const moving = await this.read(oldFile);
        if (!moving) return;
        const existing = (await this.read(newFile))?.highlights ?? [];
        const ids = new Set(existing.map(h => h.id));
        await this.write(newFile, source, [...existing, ...moving.highlights.filter(h => !ids.has(h.id))]);
        await fs.rm(oldFile, { force: true });
      }));
      await this.prune(path.dirname(oldFile));
    });
  }

  /** Follows a file or folder rename. */
  async renamed(from: string, to: string): Promise<void> {
    const [oldPath, newPath] = [await canonical(from), await canonical(to)];
    const folder = await this.locationFor(oldPath);
    for (const { source } of [...(await this.list(folder)), ...(await this.list(folder + '.json'))]) {
      if (isInside(source, oldPath)) await this.move(source, newPath + source.slice(oldPath.length));
    }
  }

  /** Every document that has highlights, optionally only below one stored file or folder. */
  async list(at = this.root): Promise<{ source: string; count: number }[]> {
    const out: { source: string; count: number }[] = [];
    const visit = async (p: string): Promise<void> => {
      const stat = await fs.lstat(p).catch(() => undefined);
      if (stat?.isDirectory()) {
        for (const name of await fs.readdir(p)) await visit(path.join(p, name));
      } else if (stat?.isFile() && p.endsWith('.json')) {
        const data = await this.read(p).catch(() => undefined);
        if (data) out.push({ source: data.source, count: data.highlights.length });
      }
    };
    await visit(at);
    return out;
  }

  async fileFor(doc: string): Promise<string> {
    return (await this.locationFor(await canonical(doc))) + '.json';
  }

  private async locationFor(canonicalPath: string): Promise<string> {
    const home = await canonical(this.home);
    if (isInside(canonicalPath, home)) return path.join(this.root, path.relative(home, canonicalPath));
    const { root } = path.parse(canonicalPath);
    return path.join(this.root, OUTSIDE_HOME, root.replace(/[^A-Za-z0-9]/g, ''), canonicalPath.slice(root.length));
  }

  private async read(file: string): Promise<StoreFile | undefined> {
    let raw: string;
    try {
      raw = await fs.readFile(file, 'utf8');
    } catch (e) {
      if (['ENOENT', 'ENOTDIR'].includes((e as NodeJS.ErrnoException).code ?? '')) return;
      throw e;
    }
    let data: StoreFile | undefined;
    try { data = JSON.parse(raw); } catch { /* reported below */ }
    // Never treat a damaged file as empty: the next save would erase it.
    if (data?.version !== 1 || typeof data.source !== 'string' || !Array.isArray(data.highlights)) {
      throw new Error(`The highlights file is damaged or from a newer version, so it was left untouched: ${file}`);
    }
    return data;
  }

  /** Writes a temporary file and swaps it in, so a crash can't leave half a file. */
  private async write(file: string, source: string, highlights: Highlight[]): Promise<void> {
    if (!highlights.length) return fs.rm(file, { force: true });
    const data: StoreFile = { version: 1, source, highlights };
    const tmp = `${file}.${process.pid}.tmp`;
    try {
      const handle = await fs.open(tmp, 'w', 0o600);
      try {
        await handle.writeFile(JSON.stringify(data, null, 2));
        await handle.sync();
      } finally {
        await handle.close();
      }
      await fs.rename(tmp, file);
    } catch (e) {
      await fs.rm(tmp, { force: true });
      throw e;
    }
  }

  private async locked<T>(file: string, work: () => Promise<T>): Promise<T> {
    await fs.mkdir(path.dirname(file), { recursive: true, mode: 0o700 });
    const lock = `${file}.lock`;
    for (let tries = 0; ; tries++) {
      try {
        await (await fs.open(lock, 'wx', 0o600)).close();
        break;
      } catch (e) {
        if ((e as NodeJS.ErrnoException).code !== 'EEXIST') throw e;
        const stat = await fs.stat(lock).catch(() => undefined);
        // Left behind by a crash: a save takes milliseconds.
        if (stat && Date.now() - stat.mtimeMs > 5000) await fs.rm(lock, { force: true });
        else if (tries > 400) throw new Error(`Another window is still saving: ${file}`);
        else await new Promise(r => setTimeout(r, 20));
      }
    }
    try {
      return await work();
    } finally {
      await fs.rm(lock, { force: true });
    }
  }

  private async prune(dir: string): Promise<void> {
    while (dir !== this.root && isInside(dir, this.root)) {
      try { await fs.rmdir(dir); } catch { return; }
      dir = path.dirname(dir);
    }
  }

  private enqueue<T>(work: () => Promise<T>): Promise<T> {
    const next = this.queue.then(work, work);
    this.queue = next.catch(() => undefined);
    return next;
  }
}
