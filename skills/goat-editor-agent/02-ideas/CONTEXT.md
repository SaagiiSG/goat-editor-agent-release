# Stage 02: ideas

Suggest 3 to 5 reel ideas for this business, each taken from a video that did well in the same niche. The idea gives the hook and what to film; the edit style comes next, in stage 03.

## Inputs

- `goat-editor/business.md`
- `_shared/talk.md`
- The output of `node <skill>/02-ideas/pick.mjs <niche id from business.md>`. `--formats a,b` (the formats the buyer likes) shapes only the stand-ins from other niches (`others`), never the niche's own list. Never open `library/library.json` whole.

## Process

1. Run `pick.mjs` for the niche. If `others` has entries, the niche has fewer than 3 videos: tell the buyer in plain
   words that the library does not cover their niche well yet, and that these examples come from nearby niches.
2. Choose 3 to 5 entries that fit the business type. Drop or adapt any idea
   whose hook needs something on the buyer's "never show or say" list (for example a price), and tell the buyer you did.
3. For each, write one idea for their business in 3 lines: the hook in their words, what they film, and why the
   reference worked, in plain words with its numbers (for example "got 34.2M views, about 20 times this creator's
   usual"). Use `views` and `ratio`; never say "outlier ratio". Name the creator and give the link.
4. Show the ideas. The buyer picks one, or gives their own reference video (then skip to stage 03, step 1).
5. Make `goat-editor/runs/<YYYY-MM-DD>-ideas/` and write `ideas.md` there. Once the buyer picks, rename the folder
   to `<YYYY-MM-DD>-<idea-slug>` (one folder per run; a second pick starts a new run folder).

Template for `ideas.md`:

```
# Ideas for <business name>
## 1. <idea title> [picked]
- Reference: <library id>, <url>, by <creator>
- Hook: <their words>
- Film: <what they film>
- Why it worked: <plain words and numbers>
```

## Outputs

- `goat-editor/runs/<YYYY-MM-DD>-<idea-slug>/ideas.md` with the picked idea marked `[picked]`.

## Check

- Run `node <skill>/02-ideas/pick.mjs --check <path to ideas.md>`: it passes with 3 to 5 distinct library ids, all in the library.
- Each idea fits the business type, and each link opens.
- The buyer picked one idea, or gave their own reference.
