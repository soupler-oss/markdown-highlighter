# L5-001 · Feature Test Playbook

---
| Field | Value |
|---|---|
| Document ID | L5-001-feature-test-playbook-v1 |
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

The walk-through done before a release, by hand or with `scripts/walkthrough.mjs`. How to run the scripts is in `L5-002`.

Use a document you can edit, with a few paragraphs, a list and a table.

### Feature: Highlight, recolour, remove — `L2-001` HL-01 – HL-05
- **Steps and expected results**:
  1. Press `Cmd+K`, then `H` → the preview opens.
  2. Select part of a sentence and pick green → it turns green and the selection is cleared.
  3. Select across two paragraphs and press `4` → both parts turn pink.
  4. Click the green text and pick blue → it turns blue. Click it again and choose **Remove** → the colour is gone.
  5. Right-click a selection → **Highlight Selection**. Right-click a highlight → **Remove Highlight**. Each does what it says.
  6. `git status` → the document is unchanged.
- **Automated checks**: `scripts/e2e.mjs`, and `scripts/walkthrough.mjs` for several paragraphs and choosing a menu item.

### Feature: Following edits — FOL-01 – FOL-06
- **Steps and expected results**:
  1. Change one word inside a highlight and save → the highlight stays, over the new wording.
  2. Delete a highlighted sentence → it appears under **Lost highlights**. Undo → it returns.
  3. Delete it again, select other text and choose **Attach to selection** → the highlight moves there and the list disappears.
- **Automated checks**: `test/anchor.test.ts`, `scripts/e2e.mjs`, and `scripts/walkthrough.mjs` for **Attach to selection**.

### Feature: Moved documents — MOV-01 – MOV-03
- **Prerequisites**: two highlighted documents in one folder.
- **Steps and expected results**:
  1. With a preview open, rename the document in the Explorer → the preview's title changes and the highlights stay.
  2. Close VS Code, rename the folder in the terminal, and open one of the documents → no highlights.
  3. Run **Relink Highlights** and choose the old location → they return, and relinking the other document is offered.
- **Automated checks**: `scripts/walkthrough.mjs`, and `test/store.test.ts` for the storage side.

### Feature: Two windows — STO-03
- **Steps and expected results**: open the same document in two windows, and highlight something different in each → within a few seconds both show both, without clicking anything.
- **Automated checks**: `scripts/walkthrough.mjs`, and `test/store.test.ts` for simultaneous saves.

### Feature: Opening from VS Code's own preview — VIEW-06
- **Steps and expected results**: open VS Code's preview of a document, in a tab, to the side, and with **Reopen Editor With…**. In each, use the paint can, then right-click → **Open with Highlighter**, then `Cmd+K`, `H` → the same document opens in the highlighter every time.
- **Automated checks**: `scripts/walkthrough.mjs`.

### Feature: Untrusted documents — VIEW-04
- **Steps and expected results**: open a document containing `<script>` and `<img src=x onerror=…>` → nothing runs.
- **Automated checks**: `scripts/e2e.mjs`.

## Status

2026-12-29, version 0.1.0, macOS: every step covered by `scripts/walkthrough.mjs` and `scripts/e2e.mjs` passed on the final build. The first run found three problems, all fixed: a highlight inside a larger one could be hidden, relinked highlights didn't show until the **Relink All** question was answered, and a second window didn't update.

⚠️ GAP: the scripts use the menus VS Code draws itself, so the native macOS right-click menu is unproven. Windows hasn't been checked either.

## Related documents

| Document | Relationship |
|---|---|
| `L5-002-test-strategy-v1` | What is automated |
| `L2-001-highlighter-prd-v1` | The requirements |

## Version history

| Version | Date | Author | Summary of changes |
|---|---|---|---|
| v2 | 2026-12-29 | Soupler | Added opening from VS Code's own preview. |
| v1 | 2026-12-29 | Soupler | First version, written with release 0.1.0. Replaces the generated skeleton. |
