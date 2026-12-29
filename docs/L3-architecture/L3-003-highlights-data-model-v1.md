# L3-003 · Highlights Data Model

---
| Field | Value |
|---|---|
| Document ID | L3-003-highlights-data-model-v1 |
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

Where highlights are saved, in what format, and how saving stays safe. `src/store.ts` implements it.

## 1 · Location

| Document | Highlights file |
|---|---|
| In the home folder: `~/code/shop/plan.md` | `~/.highlights/code/shop/plan.md.json` |
| Elsewhere: `/Volumes/usb/plan.md` | `~/.highlights/_outside-home/Volumes/usb/plan.md.json` |

Links are resolved first, so a document has one file however it is reached. The file is removed with its last highlight, and folders left empty are removed too.

## 2 · Format

One JSON file per document that has highlights:

```json
{
  "version": 1,
  "source": "/Users/sam/code/shop/docs/plan.md",
  "highlights": [
    {
      "id": "5b0c…",
      "color": "yellow",
      "createdAt": "2026-12-29T09:30:00.000Z",
      "text": "Budget is not final.",
      "before": "Our launch date is March 5. ",
      "after": "\nThe team meets every Tuesday",
      "start": 34
    }
  ]
}
```

`before` and `after` hold up to 48 characters each. `start` is a position in the page's text, not in the Markdown source, and is only a hint.

`color` is `yellow`, `green`, `blue` or `pink`. `source` is what relinking uses to find documents that are no longer there.

## 3 · Saving

1. Take a lock: a `.lock` file next to the highlights file. One older than 5 seconds was left by a crash and is removed.
2. Read the file again and apply only the change.
3. Write a complete temporary file, then rename it over the old one.

A file with another `version`, or one that isn't valid, is never overwritten: saving stops with a message that names it.

## 4 · Changing the format

A change that an older version can't read raises `version`. Older versions then refuse the file and leave it alone. ⚠️ GAP: there is no migration code yet, because there is only one version.

## Related documents

| Document | Relationship |
|---|---|
| `L3-001-system-architecture-v1` | Who uses it |
| `L3-004-security-architecture-v1` | Who can read it |

## Version history

| Version | Date | Author | Summary of changes |
|---|---|---|---|
| v1 | 2026-12-29 | Soupler | First version, written with release 0.1.0. |
