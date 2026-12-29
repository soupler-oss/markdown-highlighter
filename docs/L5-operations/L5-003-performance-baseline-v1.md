# L5-003 · Performance Baseline

---
| Field | Value |
|---|---|
| Document ID | L5-003-performance-baseline-v1 |
| Layer | L5 — Operations & GTM |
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

The measured speed and memory use, to compare later versions with. How to run the measurements is in `L5-002`.

Measured on 2026-12-29 with 0.1.0, on one Mac, with VS Code 1.149.

## 1 · Speed

A 1 MB document with 500 highlights, preview page in headless Chrome:

| Step | All unedited | 50 of 500 edited |
|---|---|---|
| Text visible | 0.32 s | 0.32 s |
| All highlights painted | 0.32 s | 0.41 s |

Converting the Markdown took another 0.05 s. The target is under 1 s (`L1-001` §6).

## 2 · Memory

All of VS Code, opening and closing the preview of a document without highlights:

| Opens | This preview | VS Code's own preview |
|---|---|---|
| 0 | 1,835 MB | 1,843 MB |
| 16 | 2,193 MB | 2,379 MB |
| 32 | 2,222 MB | 2,497 MB |
| 48 | 2,270 MB | 2,321 MB |
| 64 | 2,201 MB | 2,345 MB |
| 80 | 2,194 MB | 2,283 MB |

Both rise at first and then level off. The number of page objects left in VS Code's window grew by the same small amount with either preview, about 23 per open, so that isn't ours.

## 3 · Limits of these numbers

One run of each, side by side, on one computer. ⚠️ GAP: long editing sessions, and memory with many highlights, haven't been measured.

## Related documents

| Document | Relationship |
|---|---|
| `L5-002-test-strategy-v1` | How to measure again |

## Version history

| Version | Date | Author | Summary of changes |
|---|---|---|---|
| v1 | 2026-12-29 | Soupler | First version, written with release 0.1.0. |
