# L1-001 · Product Brief

---
| Field | Value |
|---|---|
| Document ID | L1-001-product-brief-v1 |
| Layer | L1 — Vision & Strategy |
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

Why Markdown Highlighter exists, who it is for, and how we know it works. Every `L2` requirement traces back to a line here.

## 1 · Problem

People read long Markdown documents in VS Code: designs, plans, notes, and more and more text written by coding agents. Its preview has no way to mark what matters. The workaround is to put `<mark>` tags in the source, which changes the document, shows up in Git, and puts one person's reading notes in everyone's copy.

## 2 · Product

A VS Code extension with its own Markdown preview. Select text, pick a colour, and the highlight is there the next time the document is opened. The document itself is never changed.

## 3 · Who it is for

| Reader | Need |
|---|---|
| Someone reviewing a design or a plan | Mark the few sentences to come back to |
| Someone working with coding agents | Keep their marks when the agent rewrites the document |
| Someone studying from Markdown notes | Colour passages by meaning, over many sessions |

## 4 · Principles

1. **The document is never written to.**
2. **A highlight is never lost silently.** If its text is gone, the reader is told.
3. **It costs nothing when it isn't used.** No background program, no slower start.
4. **It is private.** No telemetry, no account, no server.

## 5 · What it is not

- Not a review tool: no comments, replies or sharing. ⚠️ GAP: whether highlights should be shareable is undecided.
- Not a replacement for VS Code's preview in every respect (`L2-001` §7).

## 6 · Success measures

| Measure | Target | Now |
|---|---|---|
| The `.md` file after highlighting | Identical | Met (`L5-002`) |
| Opening 1 MB with 500 highlights | Under 1 s | 0.3–0.4 s (`L5-003`) |
| Memory over repeated opens and closes | Levels off | Met (`L5-003`) |

⚠️ GAP: no adoption target is set, and without telemetry only downloads, stars and issues can be counted.

## 7 · Alternatives looked at

Two extensions came close in December 2026, judged from their documentation and not by using them: [erayalan/comment](https://github.com/erayalan/comment) attaches comments in a preview and keeps a hidden file beside each document, and [kaicrit](https://kaijen.github.io/kaicrit/latest/preview/) shows highlights written into the source as CriticMarkup. Neither offered plain highlighting that leaves both the document and its folder untouched.

## Related documents

| Document | Relationship |
|---|---|
| `L2-001-highlighter-prd-v1` | What has to be built for this |

## Version history

| Version | Date | Author | Summary of changes |
|---|---|---|---|
| v1 | 2026-12-29 | Soupler | First version, written with release 0.1.0. |
