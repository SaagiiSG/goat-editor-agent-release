# Editing engine (maintainers)

The editing engine behind the goat-editor-agent skill: it turns a raw talking-head recording into a one-idea 9:16
captioned reel, rendered with HyperFrames (HTML + GSAP). It is a fork of GOAT Academy's earlier editing skill at commit
`ed908ac`, with the original's name, carousel library, iPad-board format, hooks and its own caption look taken out.
The agent reads `GUIDE.md` and `references/`; this file is for the person who maintains the engine.

Run: `python3 motion-graphic-libraries/run.py <proj> <stage...>` (stages and `spec.json` are described in `GUIDE.md` and
`motion-graphic-libraries/README.md`). Nothing is written inside this folder at run time.

## Environment

| Variable | Default | Meaning |
| --- | --- | --- |
| `GOAT_HOME` | `~/.goat-editor` | root of the user-level tools |
| `GOAT_KIT` | `$GOAT_HOME/kit` | npm folder holding `node_modules/.bin/hyperframes` (`.cmd` on Windows) |
| `GOAT_FONTS` | `$GOAT_HOME/fonts` | Google Fonts cache |
| `ASR_LANG` | `en` | `mn` switches to the Mongolian model built by `tools/setup_mn_asr.sh` (`~/.cache/ct2-whisper-mn`) and `mgl/lexicon.json` |
| `HYPERFRAMES_BROWSER_PATH` | hyperframes' own | Chromium for rendering |

## Known limits

- Windows is untested (`shortcut: untested on Windows, test on a Windows buyer's first run`): `sha256sum` and `encode_share.sh`
  were replaced by `hashlib` and a Python function, the hyperframes shim is picked by `os.name`. `setup_mn_asr.sh` is still bash.
- Without `zscale` in ffmpeg, HDR (HLG) footage is converted without tone-mapping and may look flat (one warning is printed).
- The emoji images are not fetched by code: the agent lists `emoji-datasource-google` URLs in `photos.json` (Noto artwork).

## Licences of what this bundles or downloads

Bundled in `motion-graphic-libraries/assets/`:

- **Inter** (3 woff2 files): SIL Open Font License 1.1. Free to use and ship, including commercially; may not be sold on its own. The licence text ships next to them in `fonts/OFL.txt`.
- **gsap.min.js** (GSAP 3.14.2): the header in the file (left untouched) says "Copyright 2025, GreenSock. All rights reserved.
  Subject to the terms at https://gsap.com/standard-license". Read on gsap.com on 28 Dec 2026: the standard license (effective
  30 Apr 2025, last modified 30 May 2025, copyright Webflow) covers commercial use at no charge. It has no clause about end users
  being charged a fee. It prohibits only (a) use in tools that let users build visual animations without code, in competition with
  Webflow's visual animation building, (b) reverse engineering to create competitive products, and (c) removing or altering proprietary
  notices. A reel-editing agent that renders the buyer's own video is not a no-code visual animation builder, so it fits the standard license.

Downloaded on the buyer's machine:

- **hyperframes** (npm, pinned 0.7.109 by stage 00): Apache-2.0 (its `package.json`). Downloaded by `npm`, not redistributed here.
- **Google Fonts**: each family is under the SIL OFL or Apache 2.0, free for commercial use; fetched from fonts.googleapis.com on demand.
- **Whisper model** (large-v3 via faster-whisper, from Hugging Face): MIT (OpenAI Whisper weights). The optional Mongolian model
  `bayartsogt/whisper-large-v2-mn-13` is a community fine-tune under Apache-2.0 (its Hugging Face model card, read 30 Dec 2026).
- **Emoji images**: `emoji-datasource-google` (jsDelivr): the package is MIT, the artwork is Google Noto Emoji (Apache 2.0).
  The earlier engine fetched Apple's artwork, which is not licensed for redistribution; that was swapped out.
