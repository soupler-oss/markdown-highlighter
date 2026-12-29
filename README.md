<div align="center">

<img src="media/icon.png" alt="Markdown Highlighter" width="72" height="72" />

# Markdown Highlighter

### Highlight Markdown while you read it. It's still there tomorrow.

**A VS Code extension that remembers what you highlighted, follows it when the document is edited, and never changes your `.md` files.**

[![License: Apache-2.0](https://img.shields.io/badge/license-Apache--2.0-2C4BFF)](LICENSE)
[![VS Code ≥ 1.100](https://img.shields.io/badge/VS%20Code-%E2%89%A5%201.100-007ACC)](package.json)
[![Telemetry: none](https://img.shields.io/badge/telemetry-none-555)](#faq)

**[Usage guide](docs/L5-operations/L5-004-user-guide-v1.md)** · **[Architecture](docs/L3-architecture/L3-001-system-architecture-v1.md)** · **[Changelog](CHANGELOG.md)**

[Quick start](#quick-start) · [What you get](#what-you-get) · [Where highlights live](#where-highlights-live) · [How it works](#how-it-works) · [Status](#status) · [FAQ](#faq) · [Documentation](#documentation)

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

1. Install [Markdown Highlighter from the VS Code Marketplace](https://marketplace.visualstudio.com/items?itemName=soupler-oss.markdown-highlighter), or search for `soupler-oss.markdown-highlighter` in VS Code's Extensions view.
2. Open a `.md` file and press `Cmd+K`, then `H` (`Ctrl+K`, then `H` on Windows and Linux).
3. Select some text and click a colour.

Without the Marketplace: download `markdown-highlighter.vsix` from [Releases](https://github.com/soupler-oss/markdown-highlighter/releases/latest), then run **Extensions: Install from VSIX…** from the Command Palette.

### Or build it from source

With Node 22 and pnpm:

```bash
git clone https://github.com/soupler-oss/markdown-highlighter.git && cd markdown-highlighter
pnpm install
pnpm run package     # creates markdown-highlighter.vsix; install it with "Install from VSIX…"
```

## What you get

| | |
|---|---|
| **Four colours** | Yellow, green, blue and pink. Click a highlight to recolour or remove it. |
| **Any passage** | A word, a sentence, several paragraphs, list items, table cells or code. |
| **Highlights that follow edits** | Small rewrites, re-wrapped lines and moved paragraphs are found again. |
| **The right copy** | If a sentence appears twice, the text around it decides which one you meant. |
| **Lost highlights** | Text that can't be found is listed at the top, to attach to new text or delete. |
| **Relinking** | Moved a project in Finder or the terminal? One command reconnects its highlights. |
| **Live preview** | Updates as you type, and when another program changes the file. |
| **Safe with untrusted files** | Scripts inside a document never run. |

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

- Highlights show only in this preview, not in VS Code's built-in one.
- Mermaid diagrams and maths appear as source text, and code has no syntax colours.

Every change arrives by pull request: a feature branch into `develop`, then a release pull request from `develop` into `main`. Only the maintainer can merge. See [Contributing](CONTRIBUTING.md).

## FAQ

<details>
<summary><strong>Does it change my Markdown files?</strong></summary>

No. It only reads them.
</details>

<details>
<summary><strong>Why a separate preview, and not VS Code's own?</strong></summary>

VS Code documents no way for its built-in preview to tell an extension what you selected.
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
