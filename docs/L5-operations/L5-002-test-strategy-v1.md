# L5-002 · Test Strategy

---
| Field | Value |
|---|---|
| Document ID | L5-002-test-strategy-v1 |
| Layer | L5 — Operations & GTM |
| Status | Final |
| Version | v2 |
| Created | 2026-12-29 |
| Last Updated | 2026-12-29 |
| Owner | Soupler |
| Reviewers | Soupler |
| Copyright | © 2026 Soupler |
| License | Apache-2.0 |
---

## Purpose

What is tested automatically, how to run it, and what is not covered.

## 1 · Levels

| Level | Run it with | Covers | Runs in CI |
|---|---|---|---|
| Types | `pnpm typecheck` | Both sides and their messages | Yes |
| Unit | `pnpm test` | Matching (10 tests) and storage (9 tests) | Yes |
| End to end | `node scripts/e2e.mjs <empty folder> features` | The extension in the installed VS Code (9 checks) | No |
| Walk-through | `node scripts/walkthrough.mjs <empty folder> edit`, `move`, `windows` or `previews` | The packaged extension, with real mouse and keyboard input: right-click menus, several paragraphs, lists, tables and code, **Attach to selection**, renaming, relinking, two windows, opening from VS Code's own preview | No |
| Speed | `node scripts/perf.mjs` | A 1 MB document with 500 highlights | No |
| Memory | `node scripts/e2e.mjs <empty folder> memory 80 ours` | Opening and closing 80 times. `builtin` does the same with VS Code's own preview | No |

Run `pnpm build` before the end-to-end, speed and memory scripts, and `pnpm run package` before the walk-through. The end-to-end and walk-through scripts are for macOS and open a VS Code window. They use a temporary home folder and profile, so real settings and highlights aren't touched.

## 2 · What must have a test

- Every change to matching: an example that failed before.
- Every change to saving: with two writers, and with a damaged file.
- Anything that lets more of a document's HTML through.

## 3 · Not covered

- The native macOS right-click menu. The walk-through uses the menus VS Code draws itself, which show the same items.
- Windows, and the extension running on Linux: only the unit tests run there.
- A preview left open for hours while editing.

## Related documents

| Document | Relationship |
|---|---|
| `L5-001-feature-test-playbook-v1` | The steps and expected results |
| `L5-003-performance-baseline-v1` | The numbers |

## Version history

| Version | Date | Author | Summary of changes |
|---|---|---|---|
| v2 | 2026-12-29 | Soupler | Added the `previews` walk-through. |
| v1 | 2026-12-29 | Soupler | First version, written with release 0.1.0. |
