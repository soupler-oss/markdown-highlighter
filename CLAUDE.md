# Soupler `markdown-highlighter` — Project Instructions

This is `markdown-highlighter` (`soupler-oss/markdown-highlighter`): a VS Code extension that highlights text in its own Markdown preview and remembers it in `~/.highlights/`.

**Governance applies to all work here.** Read `.claude/skills/doc-governance/SKILL.md` first. Docs live in the layers under `docs/`, each with a registry.

<!-- gov:begin siblings -->
## Consumers and siblings

No sibling repositories are registered.
<!-- gov:end siblings -->

## Map

| Path | What it is |
|---|---|
| `src/extension.ts` | Commands, preview panels, file watching, renames, relinking |
| `src/store.ts` | Saved highlights: paths, locking, atomic writes. No VS Code imports |
| `src/anchor.ts` | Finding a passage again. Pure functions, no page or VS Code access |
| `src/render.ts` | Markdown to HTML |
| `src/webview/` | The preview page |
| `scripts/` | Build, tests, timing and the end-to-end run |

Read `L3-001` and `L3-002` before changing how anything works, `L3-003` before changing storage, and `L3-004` before changing what a document may contain.

## Rules that must stay true

- Never write to the user's `.md` file.
- Never drop a highlight silently, and never overwrite a highlights file that can't be read.
- No background process, no telemetry, no requests of our own.
- Document content is untrusted: keep both DOMPurify and the content security policy.
- `@types/vscode` matches `engines.vscode`, the oldest supported version.

## Commands

- `pnpm test`: type check and unit tests. `pnpm build`, then `node scripts/e2e.mjs <empty folder> features` for anything in `extension.ts` or `src/webview/` (macOS, opens a VS Code window).
- Releases are described in `L4-002`, and every test in `L5-002`.

## Git workflow

Branch from `develop`, PR to `develop`, only `develop` → `main`; Conventional Commits; commit/push only when asked.
No AI attribution in commits or PR descriptions — the `commit-msg` hook blocks it.
Install hooks once per clone: `bash bin/install-hooks.sh`. Always update `CHANGELOG.md`; run `bash bin/statutory-integrity.sh` before declaring done.
