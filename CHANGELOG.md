# Changelog

All notable changes to Markdown Highlighter are recorded here.

## [Unreleased]

### Changed
- For contributors: Dependabot no longer suggests new major versions of `@types/node` and `@vscode/test-electron` while the project uses Node 22, and the release runbook records that automatic publishing works.

## [0.1.1]

### Added
- **Open with Highlighter** in VS Code's own Markdown preview: in the right-click menu, as a button, and with `Cmd+K`, then `H`.

### Changed
- The README explains every feature, command and shortcut in simple words, how to tell the two previews apart, and how to install from the VS Code Marketplace.
- New releases are published to the Marketplace automatically.

## [0.1.0]

The first version.

### Added
- A Markdown preview where selected text can be highlighted in yellow, green, blue or pink, recoloured and removed.
- Highlights saved in `~/.highlights/`, without changing the document.
- Highlights that follow edited, re-wrapped and moved text, and a **Lost highlights** list for text that is gone.
- Highlights made in one window appear in other windows showing the same document.
- **Relink Highlights**, for documents moved or renamed outside VS Code.
