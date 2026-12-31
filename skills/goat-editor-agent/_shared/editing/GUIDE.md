# The editing engine: guide

End to end: raw recording -> transcript -> idea map (checkpoint) -> cut -> HyperFrames composition -> verified
draft -> `<proj>/exports/<slug>/`.

Conventions in this file:

- `<skill>` = the folder of this skill (the one with `SKILL.md`).
- `<proj>` = the engine project folder. Stage 04 sets it to `goat-editor/runs/<run>/edit/` (see `04-edit/CONTEXT.md`).
  Exports land in `<proj>/exports/`.
- Run every Python command with the venv and `-B` (no bytecode inside the skill): `~/.goat-editor/venv/bin/python -B`. Written below as `python3` for short.
- `run.py` = `python3 <skill>/_shared/editing/motion-graphic-libraries/run.py`, so `run.py <proj> <stage>`.
- Tools are installed once (stage 00): `~/.goat-editor/kit/node_modules/.bin/hyperframes` (env `GOAT_KIT`), the venv, a font
  cache in `~/.goat-editor/fonts` (env `GOAT_FONTS`). Env `GOAT_HOME` moves all three. `ASR_LANG` is `en` unless you set `mn`.

- **Walking-and-talking / captioned reel (the default look):** read `references/quickstart-walk.md` first: it has the exact
  commands, a spec template and what each kind of tweak costs; the sections below are the long background.

Only the `hyperframes` binary comes from outside; the rules are in this folder. Check a composition with `hyperframes lint`
(`run.py <proj> lint`).

`<proj>` layout: `raw/ work/ renders/ assets/` (media), plus the text files `README.md edl-plan.json script.txt spec.json DESIGN.md
VERIFY.md index.html qa.json assets/*.json`. Nothing is ever written inside `<skill>`.

**Use the library, not a hand-written build script:** `motion-graphic-libraries/` (read its README if the quickstart
sends you there). One command per phase: `run.py <proj> prep` (cut + ASR), then you write `script.txt` and `spec.json`,
then `run.py <proj> make` (align, face, build, lint, render, encode, QA table). A new kind of card is a new component file,
built once and reused. This is what keeps an edit cheap in tokens.

## 0. Inputs

1. Ask the user for the raw recording. They put it in `<proj>/raw/` (or give you a path or a link they own).
   Never guess at private files or folders.
2. If they have a reference reel whose look they want, look at it (`ffmpeg ... fps=1/2.5,scale=360:-1,tile=4x4`
   contact sheet, then a denser pass on the opening). Write down what the look is made of (background, cards, captions,
   how the face is framed, how things animate). Read it, don't copy it. You can't hear it; say so.

## 1. Inspect and master

- `ffprobe` the raw: duration, fps, rotation, color_transfer (iPhone HLG HDR needs tone-mapping; without `zscale` in
  `ffmpeg -filters` the master is converted without tone-mapping and prints a warning).
- Contact sheet of the raw. `run.py <proj> master --takes <proj>/raw/<file>`.

## 2. Transcribe

- Detect the language first (faster-whisper `detect_language` on 30 s windows).
- English (the default): `python3 <skill>/_shared/editing/tools/transcribe.py <wav> <out.json> <secs>`.
- Mongolian: `bash <skill>/_shared/editing/tools/setup_mn_asr.sh` once, then `ASR_LANG=mn` on every ASR command.
  Expect errors. Read it as a Mongolian reader would; restore English words in Latin script.
- Find real pauses with silencedetect (-38 dB, >= 0.35 s), not word gaps.

## 3. Idea map (checkpoint: do not skip)

Write `<proj>/README.md`: numbered threads in order with times (what the speaker actually said), the ONE idea
you would build (the thread that makes a complete arc, ideally in the speaker's own order), what you would cut, the
persistent visual object, and the questions where the ASR is unclear. Show it to the user and wait for "go" or
corrections. Leave out any claim you could not read (numbers, money) until they confirm it.

## 4. Cut, then re-verify the cut

- `edl-plan.json` (see the `tools/build_edl.py` docstring), render with `run.py <proj> edl`, then
  re-transcribe the cut and write `script.txt` from the reviewed words. Captions come from the reviewed script, never
  raw ASR. `run.py <proj> align` for timings.

## 5. Design and build

(`spec.json` + `run.py ... build` replace a hand-written build script; the steps below are what the spec must respect.)

- `DESIGN.md`: brief, the reference look and how it is reproduced (not copied), palette/type, caption rules, layouts,
  the persistent object and open loop, sound, what NOT to do. Graphics are generated; real footage only if the user
  supplies it.
- Fonts: for Mongolian load `cyrillic` + `cyrillic-ext` + `latin` woff2 (three `@font-face` rules with unicode-range).
  Space Grotesk has no Cyrillic.
- The build copies `motion-graphic-libraries/assets/gsap.min.js` into the project. Check it with `run.py <proj> lint`.

## 6. Render, QA, deliver

```bash
run.py <proj> peek --at 1,10,30,50,70      # look at the contact sheet first
run.py <proj> render encode qa [--sync 6] [--asr]
run.py <proj> ship                         # <proj>/exports/<slug>/
```

- Snapshot the graphics first (`peek`), then render. Look at a frame per scene and the first 2.5 s frame by frame.
  Re-transcribe the delivered audio.
- `qa --sync N` works in walk mode too (`tools/qa_walk_sync.py`: picture offsets vs the raw cut, audio lag).
- `VERIFY.md`: hash, measurements, checks, revisions and limits (you can't listen or watch in real time).
- Deliver the file in `<proj>/exports/<slug>/`. Tell the user what's in it, what was cut, and what's unverified.
