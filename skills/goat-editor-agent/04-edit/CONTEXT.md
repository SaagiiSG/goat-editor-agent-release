# Stage 04: edit

Edit the buyer's own clip so it moves and looks like the reference: its pace, caption look, title and sound hits.

## Inputs

- The buyer's clip (a file they give you; never go looking in their folders).
- `goat-editor/runs/<run>/style/edit-spec.md` and `goat-editor/business.md`
- `_shared/talk.md`
- `_shared/editing/GUIDE.md` and `_shared/editing/references/quickstart-walk.md` (commands, `spec.json` keys)
- `_shared/defaults.md` (the neutral look, and when the reference changes it)
- `_shared/editing/references/lessons.md` § Mongolian speech, fonts and environment (Mongolian reels only; that section alone)

## Process

Run everything from the buyer's working directory. `<run>` = `goat-editor/runs/<YYYY-MM-DD>-<idea-slug>`, the
engine project `<proj>` = `<run>/edit/`, and `run.py` = `~/.goat-editor/venv/bin/python -B <skill>/_shared/editing/motion-graphic-libraries/run.py` (or the same under `$GOAT_HOME` if set).

1. **Language.** The reel language in `business.md` sets `ASR_LANG` (`mn` for Mongolian, else `en`) on every
   `run.py` and tool command, and `"lang"` in `spec.json`. Another language: tell the buyer this version edits
   English and Mongolian only. For Mongolian, `node <skill>/00-setup/doctor.mjs --lang mn` must exit 0 (if not,
   do stage 00 with `--lang mn` first), and read the Mongolian section of `lessons.md` named in Inputs (to the next `## `).
2. **Say what gets copied.** From `edit-spec.md`, tell the buyer in 2 or 3 plain lines what you copy (pace, caption
   look, title, sound hits) and what you can't: each line of its "Can't copy" list, in plain words (for example "the
   reference uses AI-made shots; I can't make those, so your clip carries the whole video", "no music in this
   version"). Never the reference's footage, music, words or handle.
2b. **Who wins.** The buyer's stated likes (`business.md`: "editing they like", brand colours) win for colours, fonts and
   music. The reference wins for structure: pacing, text placement and timing, the title, sound hits.
3. **Master and first read.** Copy the clip to `<proj>/raw/`, then `run.py <proj> master --takes <proj>/raw/<file>`
   and the first read (quickstart step 3). If stage 03 already made the master and the first read, reuse them. Speech recognition runs about 6 to 7 minutes per minute of Mongolian, so read 60 s at most
   at first and run it in the background. Then tell the buyer in one plain sentence what the clip is about (skip if stage 03 did this). If it does
   not fit the idea or the business, ask whether to go on or send another clip. Never invent words the clip does not
   say. Pick the part that says one complete idea. Length: at most 60 s, cut to
   the idea, never longer than the reference plus 20 %. Tell the buyer in 2 lines what you keep and what you cut;
   wait for their OK.
4. **Cut to the reference's pace.** Write `<proj>/edl-plan.json` (segments in the raw clip's seconds) with the
   pacing from the table below, then `run.py <proj> prep`. Read the first and last words of the cut in the ASR.
5. **Script and spec.** Write `<proj>/script.txt` (quickstart step 6) and `<proj>/spec.json` (`"mode": "walk"`),
   mapping each part of the edit spec as below. From the quickstart skeleton keep `mode`, `lang`, `style`,
   `captions`, `anchors` and `title`; leave out `photos`, `emoji` and `cta` unless the buyer asks, and `gfx` too unless they ask or the `Style parts` line in `edit-spec.md` has
   "Cards and callouts" (then labels only). Read `_shared/editing/references/extras.md` only for an extra you use.
6. **Look before rendering.** `run.py <proj> align face build lint peek --at <title, two captions, the end>`; read
   `<proj>/snapshots/contact-sheet.jpg`: the captions look like the spec's "Looks like", and no text leaves
   x 120 to 960, y 270 to 1248. Fix the spec and repeat.
7. **Render.** `run.py <proj> make ship` (under a minute for a 17 s reel; run it in the background as the
   quickstart shows). Copy the file it ships from `<proj>/exports/` to `<run>/reel.mp4`.
8. **Post caption.** Write `<run>/caption.txt` in the reel's language: a first line that hooks, one or two lines on
   what the video says, the offer from `business.md`, and at most 5 hashtags that fit the niche. Never the
   reference's words.
9. **Check.** `node <skill>/04-edit/check-reel.mjs <run>/reel.mp4 --ref <run>/style/ref.mp4`. It also writes
   `<run>/side-by-side.mp4` (the reel left, the reference right). It holds the reference creator's footage: it is for
   checking only, never post it, and tell the buyer so. Ask the buyer to watch it and say yes or name what to change; make the change with the cheapest row of the quickstart's "What a tweak costs" table.

### Edit spec to engine

| `edit-spec.md` | Engine (`spec.json` unless named) |
|---|---|
| Cuts per minute, shot length | `edl-plan.json` `params`. Over 20 a minute: `min_pause` 0.2, `keep_short` 0.12, `keep_long` 0.18, and `"punch": {"scale": 1.1}` so each cut reads as a jump. 6 to 20: the engine's pause defaults and `punch`. Under 6 (one long take): `min_pause` 0.5, `keep_short` 0.3, `keep_long` 0.4, no `punch` |
| Text on screen: band, colour, highlight, box (the most common row) | `style.caption` `y` (the band name), `fill`, `highlight` (+ the words in `captions.accent`), `box`, `box_color` |
| Text on screen: words per cue | `captions.max_words` |
| The first text cue, if it starts in the first 3 s (on a coloured box: also `style.title.box` true and `box_color`) | `title`: `small` and `big` in the buyer's own words (1 or 2 big words), `hold` = that cue's length, `title.top` 270 for the top band; its look in `style.title` |
| Title card and pop-up labels (the `Style parts` line has "Cards and callouts") | The title card: `title` with `style.title.box` + `box_color`. Pop-up labels: `gfx` `scene` items with `draw: "label"` on anchors, and a `pop` in `sfx` on the same anchors (`extras.md` § Labels) |
| Sound hits | `sfx`: the engine's own `pop`, `tick`, `key`, `tap` or `ding` (no whoosh), `"at": "cuts"` for a hit on every cut or an anchor for a word |
| Voice and music | Voice only. No music in this version, even if the reference has it |
| Looks like (font kind, framing) | `style.caption.font` (see `_shared/defaults.md`); the framing comes from their clip |
| Brand colours in `business.md` | `style.accent`, or `style.caption.highlight` when the reference has no highlight colour of its own |

## Outputs

- `goat-editor/runs/<run>/reel.mp4`, `caption.txt` and `side-by-side.mp4` (for checking only: never post it)
- The engine project in `goat-editor/runs/<run>/edit/` (a later fix reuses it)

## Check

- `check-reel.mjs` exits 0: 1080x1920, 60 s or less, audio not silent.
- In the `peek` frames all text sits inside x 120 to 960, y 270 to 1248.
- The buyer watched `side-by-side.mp4` and said yes, or named a fix that you made.
