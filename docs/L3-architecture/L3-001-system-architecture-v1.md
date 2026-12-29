# L3-001 · System Architecture

---
| Field | Value |
|---|---|
| Document ID | L3-001-system-architecture-v1 |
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

The parts of Markdown Highlighter, what each one owns and may touch, and how a highlight is found again. Decisions are in `L3-002`, the saved format in `L3-003` and safety in `L3-004`.

## 1 · Components and boundaries

```mermaid
flowchart LR
    MD[".md file"] -->|read only| EXT
    subgraph EXT["VS Code's extension process"]
        E["extension.ts"] --> R["render.ts"]
        E --> ST["store.ts"]
    end
    subgraph WEB["Preview tab"]
        M["webview/main.ts"] --> A["anchor.ts"]
        M --> I["webview/textIndex.ts"]
    end
    EXT <-->|messages| WEB
    ST <--> H["~/.highlights/"]
```

| Component | Owns | Calls | Must not touch |
|---|---|---|---|
| `src/extension.ts` | Commands, one preview per document, watching the document, checking its highlights file each second, renames, relinking | `render`, `store`, VS Code | The page's content |
| `src/render.ts` | Markdown to HTML, heading ids, hiding front matter | markdown-it | Files, VS Code |
| `src/store.ts` | Everything under `~/.highlights/` | Node's file functions | VS Code, the `.md` file's content |
| `src/anchor.ts` | Finding a passage in text | nothing | The page, files, VS Code |
| `src/webview/main.ts` | The page: selection, picker, painting, lost list | `anchor`, `textIndex`, DOMPurify | Files |
| `src/webview/textIndex.ts` | Translating between positions on the page and in its text | the page | anything else |
| `src/types.ts` | The highlight, and the messages between the two sides | nothing | anything else |

## 2 · Data ownership

`store.ts` is the only code that reads or writes highlights. The preview asks for changes and shows what comes back, so what is on screen is what was saved.

## 3 · Opening a document

1. The extension reads the text, from the editor if the document is open there, and converts it.
2. The preview cleans the HTML and shows it.
3. Once the page is visible, highlights are looked for and painted.

Work that grows with the document, apart from the conversion, happens in the preview tab, so closing the tab frees it. VS Code discards a hidden tab, and the page is rebuilt when it is shown again.

## 4 · Finding a passage again

1. **Exact match.** Every copy is scored by how much of the saved surroundings is still next to it. The best wins, and a tie goes to the nearest. All whitespace counts as a space, so re-wrapping changes nothing.
2. **Near match**, only when the exact text is missing or in unfamiliar surroundings. Pieces of the passage vote for likely places, and the best six are compared in full. Up to 35% of the characters may differ. Beyond 20%, the surroundings must match too. Passages over 400 characters are found by their two ends.
3. **Lost**, if neither works. Passages under 12 characters are given up sooner, because a word like "final" is easily found in the wrong place.

Near matching runs in bursts of about 8 ms.

## 5 · What stays in memory

The extension loads on first use. After the last preview closes, its code stays loaded and idle until the window closes, because VS Code documents no way to unload it. It starts no process of its own.

## Related documents

| Document | Relationship |
|---|---|
| `L3-002-architecture-decision-records-v1` | Why it is built this way |
| `L3-003-highlights-data-model-v1` | The saved format |
| `L3-004-security-architecture-v1` | Untrusted documents and private data |
| `L2-001-highlighter-prd-v1` | The requirements |

## Version history

| Version | Date | Author | Summary of changes |
|---|---|---|---|
| v1 | 2026-12-29 | Soupler | First version, written with release 0.1.0. Replaces the generated skeleton. |
