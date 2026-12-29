import { randomBytes } from 'crypto';
import { promises as fs, unwatchFile, watchFile } from 'fs';
import * as path from 'path';
import * as vscode from 'vscode';
import { render } from './render';
import { HighlightStore, isInside } from './store';
import type { Change, ToExtension, ToWebview } from './types';

const VIEW = 'markdownHighlighter.preview';
const previews = new Map<string, Preview>();
let store: HighlightStore;
let extensionUri: vscode.Uri;

export function activate(context: vscode.ExtensionContext) {
  extensionUri = context.extensionUri;
  store = new HighlightStore();
  const active = () => [...previews.values()].find(p => p.panel.active);
  context.subscriptions.push(
    vscode.commands.registerCommand('markdownHighlighter.open', (from?: unknown) => attempt(() => openFrom(from))),
    vscode.commands.registerCommand('markdownHighlighter.relink', () => relink(active()?.uri)),
    vscode.commands.registerCommand('markdownHighlighter.highlightSelection', () => active()?.send({ type: 'command', name: 'highlight' })),
    vscode.commands.registerCommand('markdownHighlighter.removeHighlight', () => active()?.send({ type: 'command', name: 'remove' })),
    vscode.window.registerWebviewPanelSerializer(VIEW, {
      async deserializeWebviewPanel(panel: vscode.WebviewPanel, state?: { path?: string }) {
        if (!state?.path || previews.has(state.path)) return panel.dispose();
        new Preview(vscode.Uri.file(state.path), panel);
      },
    }),
    vscode.workspace.onDidRenameFiles(async ({ files }) => {
      for (const { oldUri, newUri } of files) {
        if (oldUri.scheme !== 'file' || newUri.scheme !== 'file') continue;
        await attempt(() => store.renamed(oldUri.fsPath, newUri.fsPath));
        for (const p of [...previews.values()]) {
          if (isInside(p.uri.fsPath, oldUri.fsPath)) p.setUri(vscode.Uri.file(newUri.fsPath + p.uri.fsPath.slice(oldUri.fsPath.length)));
        }
      }
    }),
  );
}

async function attempt(work: () => Promise<unknown>) {
  try {
    await work();
  } catch (e) {
    void vscode.window.showErrorMessage(`Markdown Highlighter: ${e instanceof Error ? e.message : e}`);
  }
}

/** Menus pass the file, a description of the page that was clicked, or nothing. */
async function openFrom(from?: unknown) {
  if (from instanceof vscode.Uri && from.scheme === 'file') return open(from);
  const input = vscode.window.tabGroups.activeTabGroup.activeTab?.input;
  if (input instanceof vscode.TabInputText || input instanceof vscode.TabInputCustom) return open(input.uri);
  if (input instanceof vscode.TabInputWebview && input.viewType.endsWith('markdown.preview')) {
    // VS Code's own preview doesn't say which file it shows, but it can open that file.
    await vscode.commands.executeCommand('markdown.showSource');
  }
  open(vscode.window.activeTextEditor?.document.uri);
}

function open(uri?: vscode.Uri) {
  if (!uri || uri.scheme !== 'file') {
    void vscode.window.showInformationMessage('Open a saved Markdown file first, then choose "Open with Highlighter".');
    return;
  }
  const existing = previews.get(uri.fsPath);
  if (existing) return existing.panel.reveal();
  new Preview(uri, vscode.window.createWebviewPanel(VIEW, '', vscode.ViewColumn.Active, { enableFindWidget: true }));
}

class Preview {
  private readonly disposables: vscode.Disposable[] = [];
  private watcher?: vscode.Disposable;
  private savedWatcher?: vscode.Disposable;
  private disposed = false;
  private timer?: NodeJS.Timeout;
  private lastHtml?: string;
  private renderMs = 0;
  private run = 0;

  constructor(public uri: vscode.Uri, readonly panel: vscode.WebviewPanel) {
    let wasVisible = panel.visible;
    this.disposables.push(
      panel.onDidDispose(() => this.dispose()),
      panel.webview.onDidReceiveMessage((m: ToExtension) => void attempt(() => this.receive(m))),
      // A second chance to pick up changes the watcher missed. A newly shown page asks for everything itself.
      panel.onDidChangeViewState(() => {
        if (wasVisible && panel.active) void attempt(() => this.refreshHighlights());
        wasVisible = panel.visible;
      }),
      vscode.workspace.onDidChangeTextDocument(e => {
        if (e.document.uri.fsPath === this.uri.fsPath && e.contentChanges.length) this.schedule();
      }),
      vscode.workspace.onDidSaveTextDocument(d => {
        if (d.uri.fsPath === this.uri.fsPath) this.schedule();
      }),
    );
    this.setUri(uri);
  }

  setUri(uri: vscode.Uri) {
    if (previews.get(this.uri.fsPath) === this) previews.delete(this.uri.fsPath);
    this.uri = uri;
    previews.set(uri.fsPath, this);
    this.panel.title = `${path.basename(uri.fsPath)} (Highlighter)`;

    const { webview } = this.panel;
    const dir = vscode.Uri.file(path.dirname(uri.fsPath));
    webview.options = {
      enableScripts: true,
      localResourceRoots: [extensionUri, dir, ...(vscode.workspace.workspaceFolders ?? []).map(f => f.uri)],
    };

    // The editor reports its own edits. This catches changes made by other programs.
    this.watcher?.dispose();
    const pattern = path.basename(uri.fsPath).replace(/[[\]{}*?]/g, '?');
    const watcher = vscode.workspace.createFileSystemWatcher(new vscode.RelativePattern(dir, pattern));
    const changed = (u: vscode.Uri) => { if (u.fsPath === this.uri.fsPath) this.schedule(); };
    watcher.onDidChange(changed);
    watcher.onDidCreate(changed);
    this.watcher = watcher;
    void attempt(() => this.watchSaved());

    const nonce = randomBytes(16).toString('hex');
    const file = (...p: string[]) => webview.asWebviewUri(vscode.Uri.joinPath(extensionUri, ...p));
    this.lastHtml = undefined;
    webview.html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; base-uri 'none'; form-action 'none'; img-src ${webview.cspSource} https: data:; style-src ${webview.cspSource} 'unsafe-inline'; script-src 'nonce-${nonce}';">
<link rel="stylesheet" href="${file('media', 'style.css')}">
</head>
<body>
<details id="lost" hidden><summary></summary><ul></ul></details>
<main id="content"></main>
<div id="toolbar" role="toolbar" aria-label="Highlight" hidden></div>
<div id="error" role="alert" hidden></div>
<script nonce="${nonce}" src="${file('dist', 'webview.js')}"></script>
</body>
</html>`;
  }

  /** Shows highlights made in another window as soon as they are saved. */
  private async watchSaved() {
    this.savedWatcher?.dispose();
    this.savedWatcher = undefined;
    const { fsPath } = this.uri;
    const file = await store.fileFor(fsPath);
    if (this.disposed || fsPath !== this.uri.fsPath) return;
    const changed = () => { if (this.panel.visible) void attempt(() => this.refreshHighlights()); };
    // Checks this one file each second. VS Code's watcher misses a file whose folder doesn't exist yet.
    watchFile(file, { interval: 1000, persistent: false }, changed);
    this.savedWatcher = new vscode.Disposable(() => unwatchFile(file, changed));
  }

  send(message: ToWebview) {
    // Hidden pages don't exist, and ask for the document again when shown.
    if (this.panel.visible) void this.panel.webview.postMessage(message);
  }

  private async receive(m: ToExtension) {
    if (m.type === 'ready') {
      this.lastHtml = undefined;
      await this.update();
    } else if (m.type === 'change') {
      await this.change(m.changes);
    } else {
      await this.openLink(m.href);
    }
  }

  private async change(changes: Change[]) {
    const { fsPath } = this.uri;
    try {
      const highlights = await store.change(fsPath, changes);
      if (fsPath === this.uri.fsPath) this.send({ type: 'highlights', highlights });
    } catch (e) {
      // Show what is really saved, not what we hoped to save.
      await this.refreshHighlights().catch(() => undefined);
      throw e;
    }
  }

  async refreshHighlights() {
    this.send({ type: 'highlights', highlights: await store.load(this.uri.fsPath) });
  }

  private schedule() {
    clearTimeout(this.timer);
    this.timer = setTimeout(() => void attempt(() => this.update()), Math.max(300, this.renderMs * 4));
  }

  private async update() {
    if (!this.panel.visible) return;
    const run = ++this.run;
    const { fsPath } = this.uri;
    const doc = vscode.workspace.textDocuments.find(d => d.uri.fsPath === fsPath && d.uri.scheme === 'file');
    let text: string;
    try {
      text = doc?.getText() ?? (await fs.readFile(fsPath, 'utf8'));
    } catch {
      return this.send({ type: 'error', message: `This file can't be read. It may have been moved or deleted: ${fsPath}` });
    }
    const started = Date.now();
    const html = render(text);
    this.renderMs = Date.now() - started;
    const clean = !doc?.isDirty;
    if (html === this.lastHtml) {
      if (clean) this.send({ type: 'saved' });
      return;
    }
    let highlights: Awaited<ReturnType<HighlightStore['load']>> = [];
    await attempt(async () => { highlights = await store.load(fsPath); });
    if (run !== this.run || fsPath !== this.uri.fsPath) return;
    this.lastHtml = html;
    const baseUri = this.panel.webview.asWebviewUri(vscode.Uri.file(path.dirname(fsPath))).toString() + '/';
    this.send({ type: 'document', path: fsPath, html, baseUri, clean, highlights });
  }

  private async openLink(href: string) {
    const [file, fragment] = href.split('#', 2);
    let decoded = file;
    try { decoded = decodeURIComponent(file); } catch { /* use it as written */ }
    const folder = vscode.workspace.getWorkspaceFolder(this.uri);
    const target = vscode.Uri.file(decoded.startsWith('/') && folder
      ? path.join(folder.uri.fsPath, decoded)
      : path.resolve(path.dirname(this.uri.fsPath), decoded));
    if (/\.(md|markdown)$/i.test(decoded)) open(target);
    else await vscode.commands.executeCommand('vscode.open', fragment ? target.with({ fragment }) : target);
  }

  private dispose() {
    clearTimeout(this.timer);
    this.run++;
    this.lastHtml = undefined;
    this.disposed = true;
    this.watcher?.dispose();
    this.savedWatcher?.dispose();
    this.disposables.forEach(d => d.dispose());
    if (previews.get(this.uri.fsPath) === this) previews.delete(this.uri.fsPath);
  }
}

async function relink(from?: vscode.Uri) {
  const uri = from ?? vscode.window.activeTextEditor?.document.uri;
  if (!uri || uri.scheme !== 'file' || !/\.(md|markdown)$/i.test(uri.fsPath)) {
    void vscode.window.showInformationMessage('Open the document in its new location first, then run "Relink Highlights".');
    return;
  }
  await attempt(async () => {
    const target = uri.fsPath;
    const missing: { source: string; count: number }[] = [];
    for (const item of await store.list()) {
      if (!(await exists(item.source))) missing.push(item);
    }
    if (!missing.length) {
      void vscode.window.showInformationMessage('No highlights need relinking: every highlighted document is still where it was.');
      return;
    }
    const name = path.basename(target);
    missing.sort((a, b) => Number(path.basename(b.source) === name) - Number(path.basename(a.source) === name));
    const picked = await vscode.window.showQuickPick(
      missing.map(m => ({ label: path.basename(m.source), description: `${m.count} highlight${m.count === 1 ? '' : 's'}`, detail: m.source, m })),
      { title: `Which old location is now ${name}?`, placeHolder: 'These documents have highlights but are no longer at their old path', matchOnDetail: true },
    );
    if (!picked) return;
    await store.move(picked.m.source, target);
    // Show them now: the question below may go unanswered.
    for (const p of previews.values()) await p.refreshHighlights();

    // If the whole folder moved, offer to bring the other documents along.
    const moved = movedFolder(picked.m.source, target);
    const others: { from: string; to: string }[] = [];
    if (moved) {
      for (const m of missing) {
        if (m === picked.m || !isInside(m.source, moved.from)) continue;
        const to = moved.to + m.source.slice(moved.from.length);
        if (await exists(to)) others.push({ from: m.source, to });
      }
    }
    if (others.length) {
      const yes = 'Relink All';
      const answer = await vscode.window.showInformationMessage(
        `${others.length} more highlighted document${others.length === 1 ? '' : 's'} moved from ${moved!.from} to ${moved!.to}. Relink too?`, yes);
      if (answer === yes) {
        for (const o of others) await store.move(o.from, o.to);
        for (const p of previews.values()) await p.refreshHighlights();
      }
    }
    void vscode.window.showInformationMessage('Highlights relinked.');
  });
}

const exists = (p: string) => fs.access(p).then(() => true, () => false);

/** /a/old/docs/x.md and /b/new/docs/x.md give /a/old and /b/new. */
function movedFolder(from: string, to: string) {
  const a = from.split(path.sep);
  const b = to.split(path.sep);
  if (a.at(-1) !== b.at(-1)) return;
  while (a.length > 2 && b.length > 2 && a.at(-1) === b.at(-1)) { a.pop(); b.pop(); }
  return { from: a.join(path.sep), to: b.join(path.sep) };
}
