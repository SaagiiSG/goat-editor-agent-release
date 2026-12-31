# Stage 03: style

Read the editing style of the chosen reference and write it down as numbers plus a few plain words.

## Inputs

- `goat-editor/runs/<run>/ideas.md`: the idea marked `[picked]`, and its `- Style:` line once step 0 is done. Or the buyer's own reference video file.
- `goat-editor/business.md` (its "editing they like" line)
- `_shared/talk.md`
- `04-edit/CONTEXT.md` steps 1 and 3, only for a clip they already filmed (before 0a)
- The tool `~/.goat-editor/bin/rea-video` (or the same under `$GOAT_HOME` if set). Nothing else: the style library only through step 0's script, and no editing rules.

## Process

Run these from the buyer's working directory, with `<run>` = the run folder `goat-editor/runs/<YYYY-MM-DD>-<idea-slug>`.

0. Before 0a, ask whether they already filmed the clip for this idea. If yes, get the file now, copy it to
   `<run>/edit/raw/`, and do stage 04 steps 1 and 3 (language, then master and first read) in the background (one job at a time on
   small Macs). If they film it later, go on: stage 04 checks it.
   Pick the edit style. The idea gave the hook and what to film; the edit comes from the style library.
   a. Map only the editing effects the buyer wants to style ids. Plain or clean captions, calm cuts and "no music"
      are not styles (we always make plain captions), and neither are fast or jump cuts (pace comes from the edit spec): do not pass them as `--like`. Captions that pop or bounce
      word by word are `animated-captions`. Ids: animated-captions, kinetic-type, cards-callouts,
      icons-draw-on, motion-shapes, split-screen, zoom-punch, broll-cutaways, fast-montage, transitions,
      sound-design, screen-ui, cutout-collage, text-behind-subject, 3d-tracking, film-look, green-screen.
   b. Run `node <skill>/03-style/pick-style.mjs --like <ids> --limit 3`. If no style ids map from what they like, run it without `--like`.
      Add `--without broll-cutaways` when their footage is only them talking (`business.md` "Footage they have", or the
      clip), and `--without screen-ui` when they have no screen recordings.
   c. Show the 3 in plain words: what the edit does (`why`, `styles`), and whether we can make it today, only
      part of it, or not yet (`engine` yes, partial, no). If not yes, name exactly the styles in `leftOut`
      as parts we will leave out; never guess. Where we make a plain version anyway (animated captions: the
      reel still gets plain captions, only the pop or bounce is left out), say so. Never say "engine" or an id.
   d. Offer the picked idea's own video as a 4th option.
   e. Write `- Style: <id>, <url>` under the picked idea in `ideas.md` (the 4th option: its own `Reference` link).
   `node <skill>/03-style/pick-style.mjs --check <ideas.md>` passes when the id is real (skip it for the 4th option).
1. `node <skill>/03-style/fetch-ref.mjs <url on the `- Style:` line (4th option: the idea's `Reference` link), or the buyer's file> <run>` puts the video at `<run>/style/ref.mp4` (a rerun with
   the same link or file reuses it). A new pick is a new run folder: a different reference in the same run folder
   stops with exit 1 ("this run already has a different reference"). It runs yt-dlp once, never in a loop. If the
   download fails, say plainly that the link would not download and ask the buyer to save the video and send the
   file. Do not try another downloader. It prints the reference's length. Exit code 2 means it is over 90 seconds,
   longer than a reel: tell the buyer plainly that it is long (reading it takes many minutes and teaches little about
   pacing) and offer the next idea in `ideas.md`. If they insist on going on, skip to step 2: the video is in place.
1b. If they sent a clip: if its first read is running, wait for it to end; never run it at the same time as the decompose.
   Tell the buyer in one sentence what the clip is about. If it does not fit the idea or the business, ask whether
   to go on or send another clip. Do this before step 2, even if step 1 skipped to it.
2. `~/.goat-editor/bin/rea-video decompose <run>/style/ref.mp4 -o <run>/style/rea --no-vlm --lang en`
   (about 20 seconds for a 15 s reel, several minutes for a 3 minute one; it needs no key).
3. `node <skill>/03-style/edit-spec.mjs <run>/style/rea/breakdown.json > <run>/style/edit-spec.md`. It prints the spec and, if
   the shot times do not add up to the video's length, also an error and exit code 1: stop and tell the buyer.
4. Open 3 frames from `<run>/style/rea/shots/`: the first frame of shot 1, of a middle shot and the last frame
   of the last shot (`shot_001_first.jpg`, `shot_NNN_first.jpg`, `shot_NNN_last.jpg`), or open `<run>/style/rea/storyboard.jpg` when those frames show no text. Add a short
   `## Looks like` section to `edit-spec.md`, in plain words: the caption font look (bold sans, rounded, serif),
   the framing, live or AI footage, and anything the numbers miss. Also `Style parts: <the picked option's style labels from step 0>` (not for the 4th option or the buyer's own reference).
5. Never write the reference's words or handle into the spec or say them to the buyer as something to copy.

## Outputs

- `goat-editor/runs/<run>/style/edit-spec.md` (header, shot table, text timeline, sound hits, voice or music, can't-copy list, Looks like).
- `goat-editor/runs/<run>/style/ref.mp4`, kept for stage 04's side-by-side.

## Check

- Step 0: the buyer saw 3 styles with what we can and cannot make, and `ideas.md` has the `- Style:` line (skipped when the buyer gave their own reference).
- The script's shot-sum check passed (exit 0).
- The 3 frames agree with the spec: the caption look, the framing and the cut pace match what you see.
- `edit-spec.md` has no words or handle from the reference.
