# L4-002 · CI & Release Runbook

---
| Field | Value |
|---|---|
| Document ID | L4-002-release-runbook-v1 |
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

What runs on GitHub, and how a version is published.

## 1 · Checks on every pull request

| Check | Does |
|---|---|
| `Tests` | Type check, unit tests and packaging, on Linux |
| `Statutory Integrity` | Every document is registered and its header is complete |
| `PR Metadata` | The title is a Conventional Commit and the docs block is filled in |
| `Secret Scan` | gitleaks over the history |
| `Branch Policy` | Only on pull requests to `main`: they must come from `develop` |

Only an organization admin can merge, and only through a pull request (`.github/PROTECTION_GUIDE.md`). The admin's bypass also skips failing checks, so check them before merging.

## 2 · Publish a version

1. On a branch from `develop`, set `version` in `package.json` and move the `Unreleased` entries in `CHANGELOG.md` under it.
2. Run the playbook (`L5-001`) and the end-to-end checks (`L5-002`).
3. Merge to `develop`, then open the `develop` → `main` pull request titled `release: vX.Y.Z` and merge it.
4. Publish a GitHub release on `main` with the tag `vX.Y.Z`.
5. The `Release` workflow checks that the tag matches `package.json`, tests, builds, and attaches `markdown-highlighter.vsix`.
6. Download the attached file, install it and open a document.

## 3 · If a release is bad

Publish a new patch version. Never move a published tag. Readers can go back by installing an older `.vsix`: it leaves highlights files with a newer `version` alone.

⚠️ GAP: publishing to the VS Code Marketplace isn't set up. It needs a publisher account named `soupler-oss`, or another name in `package.json`.

## Related documents

| Document | Relationship |
|---|---|
| `L4-001-local-dev-setup-v1` | Building it locally |
| `L0-005-github-governance-standard-v1` | The branch and review rules |

## Version history

| Version | Date | Author | Summary of changes |
|---|---|---|---|
| v1 | 2026-12-29 | Soupler | First version, written with release 0.1.0. |
