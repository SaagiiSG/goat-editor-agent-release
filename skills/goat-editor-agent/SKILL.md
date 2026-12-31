---
name: goat-editor-agent
description: Use when a business owner wants to make a reel, YouTube Short or TikTok for their business, wants reel ideas based on videos that did well in their niche, or wants to copy the editing style of a reference video. Takes them from a few questions to a finished 9:16 video with a caption.
---

# GOAT editor agent

This skill makes short vertical videos for a small business. It learns the business, suggests ideas taken from
videos that did well in the same niche, reads the editing style of the reference the buyer picks, and edits the
buyer's own clip to match that style. It copies the editing, never the reference's footage, music or words.

Read `_shared/talk.md` before you say anything to the buyer.

## Where things live

The buyer's folder is `goat-editor/` in the working directory. If `goat-editor/business.md` exists, read it first.
Everything a run makes goes in that folder, never inside this skill.

`<skill>` is the folder this SKILL.md is in. Run every command from the buyer's working directory: scripts as
`node <skill>/…`, the engine as `~/.goat-editor/venv/bin/python -B <skill>/_shared/editing/…` (or `$GOAT_HOME` if set). A file a stage reads,
such as `_shared/talk.md`, is inside `<skill>`; a path that starts with `goat-editor/` is in the buyer's folder.

## Which stage runs next

Take the first row that fits and open only that `CONTEXT.md`. Each stage names exactly what it reads.

| Situation | Open |
|---|---|
| No `goat-editor/` folder yet, or a tool error | Run `node <skill>/00-setup/doctor.mjs`; exit 1 → `00-setup/CONTEXT.md` (it asks the language first) |
| No `goat-editor/business.md` yet | `01-onboard/CONTEXT.md` |
| Business known, no idea picked | `02-ideas/CONTEXT.md` |
| An idea, or their own reference video, is picked | `03-style/CONTEXT.md` |
| The style spec exists and the buyer's clip is in | `04-edit/CONTEXT.md` |

## Rules for every stage

- Do not load the whole reference library. Stage 02 reads only the entries for the buyer's niche.
- Never promise views or sales, and do not talk about price.
- Text on screen stays inside x 120 to 960, y 270 to 1248 of a 1080 by 1920 frame.
