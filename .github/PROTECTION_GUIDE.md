# Branch Protection Guide

Soupler uses **GitHub Flow with a promotion branch**: feature → `develop` → `main`. GitHub's default branch is
`main`; pull requests target `develop` (the `Branch Policy` check rejects anything else into `main`). Protection is enforced by **repository rulesets**, not classic branch protection — `gh api repos/.../branches/<branch>/protection` returns 404 by design.

## Rulesets (source of truth: `.github/governance/rulesets/*.json`)

| Ruleset | Target | What it enforces |
|---|---|---|
| `main-develop-protection` | `develop` | PR required · only organization admins can merge · squash/rebase only · linear history · no force-push · required checks |
| `main-protection` | `main` | PR required · only organization admins can merge · merge commits only · no force-push · required checks incl. `Branch Policy` |
| `main-develop-undeletable` | `main`, `develop` | deletion blocked, no bypass actors |
| `release-tags` | `v*` tags | only organization admins can create, move or delete them |

Required checks: `Statutory Integrity` · `PR Metadata` · `Secret Scan` · `Tests` · `Branch Policy` (main only).

## Who can merge

Only an organization admin, and only through a pull request: the `update` rule blocks everyone else, even with write access and an approval. Admins can't push directly either.

An admin merges with GitHub's "bypass rules" option, because nobody can approve their own pull request. That option also skips failing checks, so look at them first.

## What a ruleset cannot do

A ruleset has no concept of a PR's head branch, so "only `develop` may PR into `main`" is enforced by `.github/workflows/branch-policy.yml`.

## Applying and changing

```bash
gov github .                                   # from repo-governance: create/update all four
gh api repos/soupler-oss/markdown-highlighter/rulesets      # inspect
```

When a required job is renamed in a workflow, update the matching ruleset JSON in the same PR — a renamed job that is not in the ruleset silently stops being enforced.

## Release

`develop` → `main` PR titled `release: vX.Y.Z …`, merge commit, then tag `main`. Every `v*` tag needs a `CHANGELOG.md` entry.
