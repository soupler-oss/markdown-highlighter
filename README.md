<div align="center">

<img src="media/icon.png" alt="Markdown Highlighter" width="72" height="72" />

# Markdown Highlighter

### Highlight Markdown while you read it. It's still there tomorrow.

**A VS Code extension that remembers what you highlighted, follows it when the document is edited, and never changes your `.md` files.**

[![License: Apache-2.0](https://img.shields.io/badge/license-Apache--2.0-2C4BFF)](LICENSE)
[![VS Code ≥ 1.100](https://img.shields.io/badge/VS%20Code-%E2%89%A5%201.100-007ACC)](package.json)
[![Telemetry: none](https://img.shields.io/badge/telemetry-none-555)](#faq)

**[Usage guide](docs/L5-operations/L5-004-user-guide-v1.md)** · **[Architecture](docs/L3-architecture/L3-001-system-architecture-v1.md)** · **[Changelog](CHANGELOG.md)**

[Quick start](#quick-start) · [How to use it](#how-to-use-it) · [Commands and shortcuts](#commands-and-shortcuts) · [Good to know](#good-to-know) · [Where highlights live](#where-highlights-live) · [How it works](#how-it-works) · [Status](#status) · [FAQ](#faq) · [Documentation](#documentation)

</div>

<br />

<div align="center">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset=".github/assets/preview-dark.png" />
  <img src=".github/assets/preview-light.png" alt="A Markdown document in the highlighter preview, with passages in four colours and the colour picker open above a selection" width="1000" />
</picture>
</div>

---

You read a long design doc in VS Code's Markdown preview and want to mark the three sentences that matter. You can't. You could add `<mark>` tags to the source, but then your reading notes are in everyone's diff.

Markdown Highlighter opens the document in its own preview, where you select text and pick a colour:
- the highlight is there when you reopen the file, or restart VS Code;
- it is saved in your home folder, so the `.md` file and your Git history stay untouched;
- when the text is edited, by you, a teammate or a coding agent, the highlight follows it;
- when the text is gone, you're told, and nothing is silently deleted.

## Quick start

**You need** VS Code 1.100 or newer.

1. **Install it** from the [VS Code Marketplace](https://marketplace.visualstudio.com/items?itemName=soupler-oss.markdown-highlighter), or search for `soupler-oss.markdown-highlighter` in VS Code's Extensions view.
2. **Open your document in the highlighter.** Right-click a `.md` file in the Explorer and choose **Open with Highlighter**. The tab title now ends in **(Highlighter)**.
3. **Highlight.** Select some text and click a colour. It is saved straight away.

> **Can't see a highlight option?** You're probably in VS Code's own Markdown preview, where highlighting isn't possible. Look at the tab title:
> - `Preview plan.md` is VS Code's preview. Right-click in it and choose **Open with Highlighter**.
> - `plan.md (Highlighter)` is this extension. Select text here.

### Or build it from source

With Node 22 and pnpm:

```bash
git clone https://github.com/soupler-oss/markdown-highlighter.git && cd markdown-highlighter
pnpm install
pnpm run package     # creates markdown-highlighter.vsix
```

Then run **Extensions: Install from VSIX…** from the Command Palette and choose the file. Ready-made files are under [Releases](https://github.com/soupler-oss/markdown-highlighter/releases/latest).

## How to use it

### Open a document

Use whichever is handy. They all open the same highlighter tab:

| From | Do this |
|---|---|
| The Explorer | Right-click the file → **Open with Highlighter** |
| The Markdown text | Click the paint can at the top right, or press `Cmd+K`, then `H` |
| VS Code's own preview | Right-click → **Open with Highlighter**, click the paint can, or press `Cmd+K`, then `H` |

On Windows and Linux, use `Ctrl` instead of `Cmd`. `Cmd+K`, then `H` means: press `Cmd+K`, let go, then press `H`.

### Highlight, recolour, remove

- **Highlight:** select text, then click a colour or press its key. A word, a sentence, several paragraphs, list items, table cells and code all work.
- **Change the colour:** click the highlight and pick another one.
- **Remove it:** click the highlight and choose **Remove**, or right-click it and choose **Remove Highlight**.
- **Overlap them:** a small highlight inside a bigger one is drawn on top.

### When the document changes

You can keep editing the document, and so can other people and programs. The preview updates by itself.

- **Small changes:** the highlight stays on the text, even if a few words changed or the paragraph moved.
- **Text deleted or completely rewritten:** the highlight goes to a **Lost highlights** box at the top. There you can:
  - select new text and click **Attach to selection** to move the highlight there;
  - click **Delete** to remove it for good;
  - or leave it. If the text comes back, so does the highlight.

### When you move or rename a file

- **In VS Code:** highlights move along with the file, if you have used the highlighter since opening that window.
- **In Finder, the terminal or Git:** open the file in its new place, press `Cmd+Shift+P`, run **Relink Highlights** and choose the old location. If a whole folder moved, it offers to reconnect the other files too.

### In two windows

Open the same document in two VS Code windows and highlights made in one appear in the other within a few seconds.

## Commands and shortcuts

| Shortcut | What it does | Where it works |
|---|---|---|
| `Cmd+K`, then `H` | Opens the document in the highlighter | Markdown text, VS Code's own preview |
| `H` or `1` | Highlights the selected text in yellow | Highlighter |
| `2` | Green | Highlighter |
| `3` | Blue | Highlighter |
| `4` | Pink | Highlighter |
| `Esc` | Closes the colour picker | Highlighter |

These are in the Command Palette (`Cmd+Shift+P`):

| Command | What it does |
|---|---|
| **Open with Highlighter** | Opens the current Markdown file in the highlighter |
| **Highlight Selection** | Highlights the selected text in yellow. Listed only while a highlighter tab is active |
| **Relink Highlights** | Reconnects highlights after a file was moved or renamed outside VS Code |

To change a shortcut, open **Preferences: Open Keyboard Shortcuts** and search for "Markdown Highlighter". The keys `H`, `1` to `4` and `Esc` are fixed.

## Good to know

- Highlights show only in the highlighter, not in VS Code's own preview or in the Markdown text.
- The file must be saved on your computer. A new, unsaved file can't be highlighted.
- There is no undo for removing a highlight.
- Mermaid diagrams, maths and task-list boxes appear as plain text, and code has no syntax colours.
- Highlights are personal. They aren't shared, synced or backed up.
- Scripts inside a document never run.

## Where highlights live

In `~/.highlights/`, at the same path the document has in your home folder:

```
~/.highlights/
└── code/
    └── shop/
        └── docs/plan.md.json      ← highlights for ~/code/shop/docs/plan.md
```

It doesn't matter whether you open the file, its project or a parent folder: the location is always the same. Documents without highlights have no file.

The files are readable only by your user account, but they aren't encrypted, and they contain the text you highlighted. They aren't synced or backed up for you.

## How it works

```mermaid
flowchart LR
    A[".md file"] --> B["Extension<br/>Markdown to HTML"]
    B --> C["Preview tab<br/>finds and paints highlights"]
    D["~/.highlights/"] <--> B
    C -->|"you highlight"| B
```

A highlight is saved as the text itself, a little of what surrounds it, and roughly where it was. On opening, the preview looks for an exact match first and a near match second. The browser paints the colours over the page, so nothing is inserted into it. The details are in [the architecture](docs/L3-architecture/L3-001-system-architecture-v1.md#4--finding-a-passage-again).

It runs no background program. Closing the preview frees it, and only the extension's small, idle code stays loaded until you close the window.

| Measured on one Mac | |
|---|---|
| Open a 1 MB document with 500 highlights | 0.3–0.4 s in Chrome |
| Memory after 80 opens and closes | level from the 16th, like VS Code's own preview |

[How these were measured](docs/L5-operations/L5-003-performance-baseline-v1.md).

## Status

**Live**, version 0.1. Built and tested on macOS with VS Code 1.149. The unit tests also run on Linux in CI. Windows is untested.

Every change arrives by pull request: a feature branch into `develop`, then a release pull request from `develop` into `main`. Only the maintainer can merge. See [Contributing](CONTRIBUTING.md).

## FAQ

<details>
<summary><strong>Does it change my Markdown files?</strong></summary>

No. It only reads them.
</details>

<details>
<summary><strong>Why a separate preview, and not VS Code's own?</strong></summary>

VS Code gives extensions no documented way to see what you selected in its own preview. So this extension has its own, and adds **Open with Highlighter** to VS Code's.
</details>

<details>
<summary><strong>What happens when highlighted text changes?</strong></summary>

If enough of it is left, the highlight moves to the new wording. If not, it goes to **Lost highlights** at the top of the preview, and comes back by itself if the text does. A sentence that is completely rewritten counts as lost.
</details>

<details>
<summary><strong>Can I share highlights with my team?</strong></summary>

Not in this version. They are personal and stay on your computer.
</details>

<details>
<summary><strong>Does it send anything anywhere?</strong></summary>

It has no telemetry and makes no requests of its own. If a document contains images from `https` addresses, the preview loads them, as VS Code's own does by default.
</details>

<details>
<summary><strong>How do I remove everything?</strong></summary>

Uninstall the extension and delete `~/.highlights/`. Your documents need no clean-up.
</details>

## Documentation

The documents follow the layers of [repo-governance](https://github.com/soupler-oss/repo-governance), from standards (`L0`) to the audit trail (`L7`). Start here:

- **Using it, start to finish**: [the user guide, `L5-004`](docs/L5-operations/L5-004-user-guide-v1.md)
- **Why it exists**: [`L1-001`](docs/L1-strategy/L1-001-product-brief-v1.md), and **what it does**: [`L2-001`](docs/L2-product/L2-001-highlighter-prd-v1.md)
- **Architecture**: [`L3-001`](docs/L3-architecture/L3-001-system-architecture-v1.md), and the [decisions behind it, `L3-002`](docs/L3-architecture/L3-002-architecture-decision-records-v1.md)
- **The highlights files**: [`L3-003`](docs/L3-architecture/L3-003-highlights-data-model-v1.md)
- **Security**: [`L3-004`](docs/L3-architecture/L3-004-security-architecture-v1.md)
- **Building it**: [`L4-001`](docs/L4-infrastructure/L4-001-local-dev-setup-v1.md), and **testing it**: [`L5-002`](docs/L5-operations/L5-002-test-strategy-v1.md)
- **Changes**: [`CHANGELOG.md`](CHANGELOG.md)

## Contributing

Issues and pull requests are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) first. This repository follows [repo-governance](https://github.com/soupler-oss/repo-governance), like Soupler's other projects. Security problems go to [SECURITY.md](SECURITY.md), never to a public issue, and everyone follows the [Code of Conduct](CODE_OF_CONDUCT.md).

## License

Copyright 2026 Soupler. [Apache License 2.0](LICENSE); see also [`NOTICE`](NOTICE).
