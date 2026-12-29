# L2-001 · Highlighter PRD

---
| Field | Value |
|---|---|
| Document ID | L2-001-highlighter-prd-v1 |
| Layer | L2 — Product |
| Status | Final |
| Version | v3 |
| Created | 2026-12-29 |
| Last Updated | 2026-12-29 |
| Owner | Soupler |
| Reviewers | Soupler |
| Copyright | © 2026 Soupler |
| License | Apache-2.0 |
---

## Purpose

What Markdown Highlighter 0.1 does, as numbered requirements. How it behaves on screen is in `L2.5-001`, and how it is built is in `L3-001`.

## 1 · The user stories

> Sam reads a plan, selects "The budget is not approved yet" and picks pink. Next week Sam opens the plan again and the sentence is still pink. Git shows no change.

> An agent rewrites half the plan. Most of Sam's highlights moved along with their sentences. One is listed as lost, with its old text, and Sam attaches it to the paragraph that replaced it.

## 2 · Highlighting (HL)

| ID | Requirement | Priority |
|---|---|---|
| HL-01 | Any selected text in the preview can be highlighted: part of a line, several paragraphs, list items, table cells, code | Must |
| HL-02 | Four colours: yellow, green, blue, pink | Must |
| HL-03 | A highlight can be recoloured and removed | Must |
| HL-04 | It can be done with the mouse, with the keyboard once text is selected, and from the right-click menu | Must |
| HL-05 | Highlights may overlap | Should |

## 3 · Following the text (FOL)

| ID | Requirement | Priority |
|---|---|---|
| FOL-01 | A highlight is found again after text is added, removed or re-wrapped elsewhere in the document | Must |
| FOL-02 | It follows small edits to its own text, and a passage that moved | Must |
| FOL-03 | Of several identical passages, the one that was highlighted is chosen | Must |
| FOL-04 | Text that can't be found is listed as lost, with its old wording. It can be attached to a new selection or deleted | Must |
| FOL-05 | A lost highlight comes back by itself if its text does | Must |
| FOL-06 | New wording is remembered only once the document is saved | Must |

## 4 · Keeping them (STO)

| ID | Requirement | Priority |
|---|---|---|
| STO-01 | The `.md` file is never written to | Must |
| STO-02 | Where highlights are kept depends only on the document's path, not on which folder is open | Must |
| STO-03 | Two windows changing the same document's highlights lose nothing | Must |
| STO-04 | A crash while saving leaves the old or the new version, never half of one | Must |
| STO-05 | A highlights file that can't be read is reported and left as it is | Must |
| STO-06 | Other users of the computer can't read them | Must |

## 5 · Moving documents (MOV)

| ID | Requirement | Priority |
|---|---|---|
| MOV-01 | Highlights follow a file or folder renamed in VS Code, once the extension has been used in that window | Should |
| MOV-02 | After a move made elsewhere, they can be relinked by choosing the old location | Must |
| MOV-03 | If a whole folder moved, the other documents in it can be relinked in one step | Should |

## 6 · The preview (VIEW)

| ID | Requirement | Priority |
|---|---|---|
| VIEW-01 | It updates while the document is edited, and when another program changes the file | Must |
| VIEW-02 | It is restored, with its scroll position, after VS Code restarts | Should |
| VIEW-03 | Text appears before highlights are looked for, and looking never blocks the page | Must |
| VIEW-04 | Nothing in a document can run a script | Must |
| VIEW-05 | Closing it leaves no extra process, and memory levels off over repeated use | Must |
| VIEW-06 | It can be opened from the Explorer, a Markdown editor, and VS Code's own preview by button, right-click menu and shortcut | Must |

## 7 · Not in 0.1

- Highlights in VS Code's built-in preview (`L3-002` ADR-003).
- Drawn Mermaid diagrams and maths, and colours in code.
- Comments, sharing, syncing, export, or a list of all highlights.

## Related documents

| Document | Relationship |
|---|---|
| `L1-001-product-brief-v1` | Why |
| `L2.5-001-preview-interaction-patterns-v1` | How it behaves on screen |
| `L5-001-feature-test-playbook-v1` | How each requirement is checked |

## Version history

| Version | Date | Author | Summary of changes |
|---|---|---|---|
| v3 | 2026-12-29 | Soupler | Added VIEW-06: readers looked for highlighting in VS Code's own preview. |
| v2 | 2026-12-29 | Soupler | The Marketplace is no longer out of scope: 0.1.0 is published there. |
| v1 | 2026-12-29 | Soupler | First version, written with release 0.1.0. |
