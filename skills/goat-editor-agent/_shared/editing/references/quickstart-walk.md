# Quickstart: a walking-and-talking reel (walk mode)

Read this INSTEAD of `motion-graphic-libraries/README.md` (15 KB) and instead of re-deriving the flow. Start from the
`spec.json` skeleton below. Captioned walk-and-talk reels tend to beat card-heavy motion-graphic reels, so walk mode is
the default look.

## Steps (each is one command; times are for a 70 s reel on 4 CPU cores)

0. Env (all optional, defaults shown): `GOAT_HOME` (`~/.goat-editor`), `GOAT_KIT` (`$GOAT_HOME/kit`, holds `node_modules/.bin/hyperframes`), `GOAT_FONTS` (`$GOAT_HOME/fonts`), `ASR_LANG` (`en`), `HYPERFRAMES_BROWSER_PATH`. `python3` below = the venv with `-B` (`~/.goat-editor/venv/bin/python -B`, no bytecode inside the skill).
   Mongolian ASR once per machine/container: `bash <skill>/_shared/editing/tools/setup_mn_asr.sh` (about 15 min: a 6 GB download, 1.5 GB kept).
   After a container wipe the git-ignored assets are gone: put the raw back (step 1) and run
   `python3 <skill>/_shared/editing/tools/fetch_photos.py <proj>` (screenshots, emoji); fonts and gsap come back on `build`.
1. Raw: the user's file in `<proj>/raw/<name>.mp4`.
2. `run.py <proj> master --takes <proj>/raw/<file>` (30 fps CFR, SDR tone-map). `run.py` = `python3 <skill>/_shared/editing/motion-graphic-libraries/run.py` (venv python).
3. First read for the idea map: 16 kHz mono wav of the raw, `python3 <skill>/_shared/editing/tools/window_asr.py w.wav out.json 14 10` (English about 1x real time; Mongolian about 6 to 7 min per minute of audio; two heavy jobs at once slow each other 2x). Windows can hallucinate loops ("г н д г н д…") and silences give no words: find the pauses with silencedetect (GUIDE.md). Idea map -> the user's "go".
4. `edl-plan.json` (segments + removed + params), then `run.py <proj> edl`. **Outdoors on a quiet day `edl` trims almost nothing (room tone -31 to -41 dB): run `python3 <skill>/_shared/editing/tools/dead_air.py <proj> -31 0.9 0.18 0.22 <start> <end>` first, put its segments into `edl-plan.json`, and look for restarts by hand (repeated word with a pause between).** Outdoors `noise_db -30` (wind floor is -20 to -30 dB); indoors about -34. Choose boundaries in loudness dips with `python3 <skill>/_shared/editing/tools/envelope.py <file> t0 t1`, never at ASR word gaps.
   Edited <-> raw time: `assets/edit-decisions.json` `keeps[]` (edited = raw - sourceStart + start).
5. `run.py <proj> asr` and `run.py <proj> face` (parallel is fine; English ASR ~1x real time, Mongolian about 6 to 7 min per minute). **Read the first and last words of the cut in that ASR before trusting the boundaries** (a first cut can clip the first word and drop the last words).
6. Write `script.txt` (reviewed words, one sentence per line, English words in Latin; a word you cannot read: leave it out, or pin it `word@start-end` in edited-timeline seconds taken from the envelope) and `spec.json`.
   What the speaker says they said beats the ASR: it cannot hear English words ("AI" came out as "эй ай").
7. `run.py <proj> align face build lint`, then **`run.py <proj> peek --at t1,t2,...`** at every title / graphic / join / CTA time and Read `snapshots/contact-sheet.jpg` (layout bugs show up here, before a render).
8. Render in the background: `(nohup python3 -u <skill>/_shared/editing/motion-graphic-libraries/run.py <proj> render encode qa --sync 12 --asr --version N > <proj>/work/render.log 2>&1 &)`, then wait with
   `until ! pgrep -f "run.py <proj>" >/dev/null; do sleep 10; done` (in Claude Code a foreground wait over 590 s is moved to the background; `sleep` alone is blocked). A 17 s reel renders in about 36 s; a minute takes a few minutes. `--sync` in walk mode runs `tools/qa_walk_sync.py` (picture offsets + audio lag, 22 s).
9. Check the DELIVERED file: frames `ffmpeg -ss t -i renders/<slug>-draft-vN.mp4 -frames:v 1`, `qa.json`, audio hash vs the previous draft when only graphics changed (`ffmpeg -i x -vn -f md5 -`). Write `VERIFY.md` / `DESIGN.md`.
10. `run.py <proj> ship` (copies the share copy to `<proj>/exports/<slug>/`), then hand it over. Post caption if asked: `<proj>/post-caption.md` (from `script.txt`, flag every assumption, keyword line, credit for any screenshot).
    When the user picks a final draft, keep that one in `exports/` and remove the rest.

## What a tweak costs (do the cheapest row that fits)

| Change | Commands |
| --- | --- |
| title / CTA text, sizes, colour, emoji, gfx / B-roll timing or look | `build --force`, `peek`, then `render encode qa --version N` (no asr, no align, no face; the render takes about 36 s per 17 s of reel) |
| a word or pin in `script.txt` | `align --force build --force lint peek`, then render |
| cut points | `edl --force`, then `asr --force` + `face --force`, `align --force` (pins shift by the cut length; gfx seconds too), then as above; check each join with `tools/join_check.py` (the slow part is the two ASR passes, `asr` and `qa --asr`: Mongolian about 6 to 7 min per minute of audio each) |
| only a caption/post text | edit the md, no render |

## spec.json skeleton (all keys optional except `mode`)

```json
{ "mode": "walk", "lang": "en", "title_text": "...", "style": {"caption": {"fill": "#FFE600", "y": "top"}},
  "captions": {"max_words": 4, "max_chars": 22, "pause": 0.22, "min_on": 0.4},
  "anchors": [["file", "file"], ["folder", "folders"], ["ai", "AI"]],
  "title": {"small": "Instead of an AI OS", "big": "FOLDERS", "hold": 3.0} }
```

- `sfx`: sound hits from the engine's own sounds, `[{"at": anchor | seconds | "cuts", "sound": "pop|tick|key|tap|ding", "db": -30}]`; `"cuts"` = one on every cut.
- Anchors are script words matched in order (`mgl/anchors.py`); every `in`/`out` is an anchor plus seconds. Captions under the title and under the CTA lockup are dropped (the lockup is the caption: it shows the keyword, so no word timing needed).
- `title` is optional (without it the opening words are captioned from t=0). Several CTA lockups in a row work: `cta` list, first item has `small`/`small_at`, every item `big`/`big_px`/`big_at`.
- The look is `style` over `motion-graphic-libraries/styles/defaults.json` (see `_shared/defaults.md`); there are no font sets (`"fonts"` stops the build). `title`: `{"small": "...", "big": "FOLDER"}` (`big_px` defaults to `style.title.size_px`; optional `top`, kept at or below y 270).
- Mongolian: `"lang": "mn"`, anchors in the words as said (`["folder", "фолдер"]`), and `"glue": ["л"]` in `captions` keeps that particle on the word before it.
- A display rule in the spec beats the shared lexicon: `"display": [[["бизнес"], "бизнес"]]` keeps it Cyrillic.
- Optional extras (emoji, photos, `gfx` graphics, B-roll, `bar`, `icons`, `pages`, `cta` lockups, two-row captions, `stack`, the voice chain): read `extras.md` (same folder) only when the buyer asks for one.
- Big lockup words are NOT auto-fitted: measure them (Playwright, `.bg` width in `index.html`; `NODE_PATH=$(npm root -g) node ...`) and keep the text at or under 831 px.

## After touching `mgl/walk.py`, `lines.py` or `fonts.py`

Rebuild one finished walk-mode project with `build --force` and diff its `index.html` and `assets/plan.json` against the
previous build: an opt-in feature must leave older specs byte-identical.

## Gotchas that already cost a render

- Walk mode has no z-index of its own: stacking is DOM order; `data-track-index` does not stack. `GFX_CSS` sets explicit z-index (dim 1, graphics 2, photos 4, captions and lockups 6).
- Stroke draws use `stroke-dasharray:1 2` (a `1` leaves a round-cap dot at every undrawn line end).
- English-language Whisper on Mongolian audio invents a sentence ("I'm not sure if I can do it on YouTube"): never use it to find words.
- Container restarts kill background jobs and the notification "completed" only means the wrapper shell exited: check `pgrep` and the log. `python3 -u` or the log stays empty until the end.
- No scipy needed (numpy is). Things that enter the frame (a bottle touching a lockup letter) are footage, not graphics: note them in VERIFY.md, do not hunt for a bug.
- The user may redirect copy at any point ("replace AI with folders", "just this time"): do it, record it in VERIFY.md, do not argue; say plainly what you changed and what you did not hear.
