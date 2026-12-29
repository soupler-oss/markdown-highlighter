# L3-004 · Security Architecture

---
| Field | Value |
|---|---|
| Document ID | L3-004-security-architecture-v1 |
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

What Markdown Highlighter protects against and how. Reporting a problem is described in `SECURITY.md`.

## 1 · What is at stake

| Asset | Risk |
|---|---|
| The reader's VS Code and files | A document from elsewhere tries to run something |
| The text of private documents | Highlights contain excerpts of it |

## 2 · Untrusted documents

Markdown can contain HTML. Two independent layers deal with it:

1. **DOMPurify** removes scripts, event handlers, forms and embedded styles before the page is shown.
2. **The content security policy** allows only the extension's own script, by a one-time code. It blocks frames, form submissions and a changed base address.

Local images load only from the document's folder, the open workspace folders and the extension itself.

## 3 · Links

A web link is opened by VS Code. A link to a local file opens in VS Code, and only after a click. Links that run VS Code commands stay switched off.

## 4 · Private data

- Folders are created with mode `0700` and files with `0600`, on macOS and Linux.
- ⚠️ GAP: highlights aren't encrypted.
- ⚠️ GAP: on Windows, access depends on the permissions of the home folder. Untested.
- No telemetry, and no requests of our own. Images from `https` addresses in a document are loaded, which tells that server the document was opened. VS Code's own preview does the same by default.

## 5 · What is shipped

Seven libraries are bundled, and their licenses ship with them. Dependabot proposes updates, and every pull request is scanned for secrets.

## Related documents

| Document | Relationship |
|---|---|
| `L3-003-highlights-data-model-v1` | What is saved |
| `L5-002-test-strategy-v1` | How this is tested |

## Version history

| Version | Date | Author | Summary of changes |
|---|---|---|---|
| v1 | 2026-12-29 | Soupler | First version, written with release 0.1.0. |
