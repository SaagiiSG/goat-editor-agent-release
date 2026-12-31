# The neutral GOAT look

What a reel looks like when the reference says nothing about a knob. The values live in one file,
`_shared/editing/motion-graphic-libraries/styles/defaults.json`; this page says what each one is and when to change
it. Change a value only in the run's `spec.json`, under `style` (every key is optional), never in that file.

## Captions: `style.caption`

| Key | Neutral look | Change it when the reference... |
|---|---|---|
| `font` | Inter, bundled, has Ө ө Ү ү | clearly uses another kind of face: rounded → Nunito, condensed → Oswald, wide geometric → Montserrat, serif → Roboto Serif, handwritten → Caveat. Only Inter and the families in `mgl/fonts.py` load. DM Sans, Fraunces and Instrument Serif have no Cyrillic: never for Mongolian |
| `weight` | bold | is clearly thinner or heavier (400 to 900) |
| `size_px` | the engine's usual size | words are clearly bigger or smaller. A bigger size gets fewer characters per caption by itself |
| `fill` | white | text colour (edit spec `colour`) is not white: its hex |
| `highlight` | none | has a `highlight` colour: its hex. It colours the words you list in `captions.accent` (pick one key word in a caption at most) |
| `stroke` | none | the words have an outline: its colour; the width follows the size |
| `shadow` | soft dark glow | has a box (`"none"`), or a hard shadow (a CSS `text-shadow` value) |
| `box`, `box_color` | no box; dark if on | `box` is yes: `true`, and the box colour from the frames |
| `y` | just under the chin, following the face | text sits in one band: `"top"`, `"middle"` or `"bottom"` (the edit spec's `band`), or a px centre of 1920 |

Whatever `y` says, the engine keeps every caption inside the text safe zone, y 270 to 1248. Captions are centred,
and a bigger font gets fewer characters, so a line fits x 120 to 960. With no face in the clip (hands only), set a
band: there is no chin to follow.

## Words per caption: `captions`

Neutral: 1 to 4 words a caption. Set `max_words` to the edit spec's usual word count per text cue (1 or 2 means
fast single-word captions); leave `max_chars` alone.

## Title: `style.title`, and `spec.title`

The title is the first text cue when it starts in the first 3 s: `title.small` (a short line) over `title.big`
(1 or 2 words in caps), held `title.hold` seconds. Neutral: Inter extra bold caps, white. Change `font`, `weight`,
`fill` like the captions; `size_px` is the big words' size (lower it for a long word: keep it inside x 120 to 960,
check with `peek`). For a title in the top band, set `title.top` to 270 (the top of the safe zone); without it, it
sits under the chin.

## Accent: `style.accent`

White. It colours line graphics and a second caption row. Set it to the business's brand colour from
`business.md` if they gave one; otherwise leave it.
