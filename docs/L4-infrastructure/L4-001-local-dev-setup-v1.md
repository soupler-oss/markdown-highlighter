# L4-001 · Local Development Setup & Smoke Runbook

---
| Field | Value |
|---|---|
| Document ID | L4-001-local-dev-setup-v1 |
| Layer | L4 — Infrastructure & Deployment |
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

How to build Markdown Highlighter, run it from source and prove it works.

## 1 · Prerequisites

- Node 22 and pnpm 9.15.9
- VS Code 1.100 or newer
- `gitleaks`, for the secret check before each commit
- Google Chrome, only for the timing script

There are no services, environment files or secrets.

## 2 · Bootstrap

```bash
pnpm install --frozen-lockfile
bash bin/install-hooks.sh        # once per clone
```

## 3 · Smoke

```bash
pnpm test                        # type check and unit tests
pnpm run package                 # builds dist/ and markdown-highlighter.vsix
bash bin/statutory-integrity.sh  # the documentation gate
```

## 4 · Run it from source

```bash
pnpm build
code --extensionDevelopmentPath="$PWD"
```

Build again and reload the window to see a change.

## 5 · Known local limitations

- The end-to-end script is for macOS (`L5-002`).
- Windows is untested. The storage tests check Unix permissions and make a link, so some are expected to fail there.

## Related documents

| Document | Relationship |
|---|---|
| `L4-002-release-runbook-v1` | Publishing a version |
| `L5-002-test-strategy-v1` | Every test, and what it covers |

## Version history

| Version | Date | Author | Summary of changes |
|---|---|---|---|
| v1 | 2026-12-29 | Soupler | First version, written with release 0.1.0. Replaces the generated skeleton. |
