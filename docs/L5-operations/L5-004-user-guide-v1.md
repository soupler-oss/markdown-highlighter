# L5-004 · User Guide

---
| Field | Value |
|---|---|
| Document ID | L5-004-user-guide-v1 |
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

How to use Markdown Highlighter, start to finish. The `README.md` is the short version. Where this guide and the extension disagree, this guide has a bug.

## 1 · Open a document

Any of these opens the highlighter preview:

- Right-click a `.md` file in the Explorer and choose **Open with Highlighter**.
- In a Markdown editor, click the paint can at the top right, or press `Cmd+K`, then `H` (`Ctrl+K`, then `H` on Windows and Linux).
- In VS Code's own Markdown preview, right-click and choose **Open with Highlighter**, click the paint can, or use the same shortcut.

**Check the tab title.** `plan.md (Highlighter)` is the highlighter. `Preview plan.md` is VS Code's own preview, where text can't be highlighted.

The preview updates while you edit the document, and reopens by itself if it was open when you quit VS Code.

## 2 · Highlight

Select text, then click a colour or press a key:

| Key | Does |
|---|---|
| `H` or `1` | Yellow |
| `2` | Green |
| `3` | Blue |
| `4` | Pink |
| `Esc` | Closes the colour picker |

You can also right-click a selection and choose **Highlight Selection**, which uses yellow.

To recolour or remove a highlight, click it. Where highlights overlap, the shortest one is shown on top, and a click picks it.

## 3 · When the document is edited

Highlights follow small edits, re-wrapped lines and moved paragraphs. The new wording is remembered once the document is saved.

If the text can't be found, **Lost highlights** appears at the top of the preview. Open it to see what each one said, then:

- **Attach to selection**: select the new text in the document first, then click this.
- **Delete**: removes it for good.
- Or leave it. If the text returns, for example when you switch Git branches, the highlight does too.

## 4 · When a document is moved or renamed

- **Inside VS Code**, highlights move along, as long as you have used the highlighter in that window since opening it. The extension isn't loaded before that.
- **Anywhere else** (Finder, the terminal, `git mv`), relink them:
  1. Open the document in its new place.
  2. Run **Markdown Highlighter: Relink Highlights** from the Command Palette.
  3. Choose its old location. Only documents that are no longer where they were are listed.
  4. If a whole folder moved, accept the offer to relink the others too.

Relinking adds to highlights that already exist at the new location, and replaces none.

## 5 · Back up, move or delete your highlights

Everything is in `~/.highlights/`. Copy that folder to back it up or to take it to another computer, where the documents need to be at the same paths inside your home folder.

Highlights for documents outside your home folder are in `~/.highlights/_outside-home/`.

## 6 · Troubleshooting

| What you see | What to do |
|---|---|
| **No way to highlight selected text** | The tab is VS Code's own preview. Right-click in it and choose **Open with Highlighter**. |
| **"Open a saved Markdown file first"** | Save the file on your computer, then open it again. |
| **"The highlights file is damaged or from a newer version"** | The file was left untouched. Update the extension if you use a newer one elsewhere. Otherwise fix the JSON file named in the message, or move it away to start again for that document. |
| **"Another window is still saving"** | Try again. If it stays, delete the `.lock` file next to the highlights file named in the message. |
| **Highlights missing after moving a project** | [Relink them](#4--when-a-document-is-moved-or-renamed). |
| **Highlights missing in one of two windows** | They normally appear within a few seconds. If not, switch to another tab in that window and back: the preview reloads them. |
| **An image doesn't load** | Only `https` images, and local images in the document's folder or the open workspace, are allowed. |

## Related documents

| Document | Relationship |
|---|---|
| `L2.5-001-preview-interaction-patterns-v1` | The same behaviour, as a specification |
| `L3-003-highlights-data-model-v1` | What is inside the highlights files |

## Version history

| Version | Date | Author | Summary of changes |
|---|---|---|---|
| v2 | 2026-12-29 | Soupler | How to tell the two previews apart, and opening the highlighter from VS Code's own preview. |
| v1 | 2026-12-29 | Soupler | First version, written with release 0.1.0. |
