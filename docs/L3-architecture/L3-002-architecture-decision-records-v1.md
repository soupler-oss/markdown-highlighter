# L3-002 · Architecture Decision Records

---
| Field | Value |
|---|---|
| Document ID | L3-002-architecture-decision-records-v1 |
| Layer | L3 — Architecture |
| Status | Final |
| Version | v1 |
| Created | 2026-12-29 |
| Last Updated | 2026-12-29 |
| Owner | Soupler |
| Reviewers | Soupler |
| Copyright | © 2026 Soupler |
| License | Apache-2.0 |
---

## Purpose

The decisions that shape how Markdown Highlighter works. Never renumber; supersede instead.

## ADR-001 — Highlights are kept outside the document
- **Status**: Accepted
- **Context**: Tags in the source would travel with the file and survive edits, but would change it for everyone and can break formatting across paragraphs, lists and code.
- **Decision**: Save highlights in separate files. The `.md` file is only read.
- **Consequences**: Git stays clean. Highlights don't travel with the document, and have to be found again after edits (`L3-001` §4).

## ADR-002 — One folder in the home directory
- **Status**: Accepted
- **Context**: A folder in each project depends on which folder was open first, can end up in several places, and needs an entry in every `.gitignore`.
- **Decision**: `~/.highlights/`, following the document's path.
- **Consequences**: The location never depends on what is open. A moved project needs relinking, and highlights stay on one computer.

## ADR-003 — Our own preview
- **Status**: Accepted
- **Context**: VS Code's [extension guide](https://code.visualstudio.com/api/extension-guides/markdown-extension) describes no way for scripts in the built-in preview to report a selection to an extension.
- **Decision**: A separate webview preview.
- **Consequences**: Full control over selection and painting. It looks slightly different, and features such as diagrams have to be added by us.

## ADR-004 — Colours are painted, not inserted
- **Status**: Accepted
- **Context**: Wrapping text in elements changes the page, splits text at every boundary, and gets harder where highlights overlap.
- **Decision**: The [CSS Custom Highlight API](https://developer.mozilla.org/en-US/docs/Web/API/CSS_Custom_Highlight_API).
- **Consequences**: Adding a highlight touches nothing else, and positions stay valid. Screen readers don't announce highlights.

## ADR-005 — Load on first use
- **Status**: Accepted
- **Context**: Following every rename would mean loading in every window from the start.
- **Decision**: Load when a command is used or a preview is restored.
- **Consequences**: VS Code starts no slower. Renames before first use are missed, and relinking covers them.

## ADR-006 — TypeScript, with everything bundled
- **Status**: Accepted
- **Context**: VS Code runs extensions as JavaScript. Another language would need a second program running.
- **Decision**: TypeScript, bundled by esbuild into one file for each side.
- **Consequences**: Fast to load, with nothing to install. The licenses of bundled libraries have to be shipped, which the build does and fails without.

## ADR-007 — Hidden previews are discarded
- **Status**: Accepted
- **Context**: VS Code can keep hidden tabs alive, and its documentation warns that this uses a lot of memory.
- **Decision**: Don't. Rebuild the page when it is shown, and restore the scroll position.
- **Consequences**: Hidden previews cost little. Returning to a very large document takes a moment.

## Related documents

| Document | Relationship |
|---|---|
| `L3-001-system-architecture-v1` | What these decisions produced |

## Version history

| Version | Date | Author | Summary of changes |
|---|---|---|---|
| v1 | 2026-12-29 | Soupler | First version, written with release 0.1.0. |
