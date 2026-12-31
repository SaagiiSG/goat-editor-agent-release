# Stage 00: setup

Install the tools the editor needs, once per computer. Everything lands in `~/.goat-editor/` (or the folder in the
`GOAT_HOME` environment variable), except git and Homebrew (on a Mac), ffmpeg, Node and uv, which the system installs.

## Inputs

- The output of `node <skill>/00-setup/doctor.mjs`.
- `_shared/talk.md`
- Nothing else: not the library, not the editing rules.

## Process

0. If `node --version` fails (no Node, so the doctor cannot run): if `brew --version` works, run `brew install node`;
   otherwise give the buyer the installer link https://nodejs.org/en/download (the macOS or Linux installer, then
   restart Claude Code). Then go on.
1. If `goat-editor/business.md` is missing, ask one question first: "Will your reels be in English or Mongolian?" Keep the
   answer: stage 01 uses it for the reel-language field and does not ask again. Then run
   `node <skill>/00-setup/doctor.mjs`, with `--lang mn` if the language is Mongolian (from the answer, or from
   `business.md` if it exists): it also checks the Mongolian speech model. If it exits 0, setup is done; say so in one
   line and stop. Warnings do not block.
2. If a line starts with `MISS`, tell the buyer in plain words what is missing and ask once for their OK before
   installing anything, because the installs go on their own computer. Say what gets installed and about how big:
   Python tools about 1 GB, hyperframes (renders the text and captions) plus its Chromium a few hundred MB, the
   speech model (whisper large-v3) about 3 GB, downloaded the first time a video is edited, not now. With `--lang mn`
   the Mongolian speech model: about 6 GB to download, about 15 minutes in all, about 1.5 GB kept (in the
   buyer's ~/.cache/ct2-whisper-mn), plus about 750 MB of Python tools (torch, transformers) in the same venv.
   Say that part of it lands in the buyer's ~/.cache/, outside the tools folder: hyperframes' Chromium
   (~/.cache/hyperframes), the whisper model (~/.cache/huggingface), rea-video's models (~/.cache/rea-video), the
   Mongolian model (~/.cache/ct2-whisper-mn) and uv's download cache (~/.cache/uv): about 5 GB there in all.
3. After the OK, run each `fix:` command the doctor printed, in the order printed. A fix that needs `sudo` or an
   admin prompt: show the buyer the command and let them run it. If a fix fails, show the buyer the exact error;
   do not work around it with a system-wide install.
4. Run the doctor again. Repeat step 3 once for what is still `MISS`. If anything is still `MISS` after that, stop
   and tell the buyer in plain words what is still missing and the exact error, and do not loop again.
5. For each `warn` line, tell the buyer in one sentence what it means (for example: "iPhone HDR clips will look
   a little flat"). The SSL warning is fixed by setting `SSL_CERT_FILE` as its line says, before running rea-video.
6. Tell the buyer what got installed, where, and the size (`du -sh ~/.goat-editor/*`).
7. Only if the buyer asks how to remove it all later: `rm -rf ~/.goat-editor ~/.cache/hyperframes ~/.cache/rea-video
   ~/.cache/ct2-whisper-mn ~/.cache/huggingface/hub/models--Systran--faster-whisper-large-v3` (with `GOAT_HOME` set,
   that folder instead of ~/.goat-editor), then `uv cache clean` (it also clears uv's cache for their other
   projects). On a Mac, `brew uninstall ffmpeg node uv` removes the system tools if nothing else uses them.

## Outputs

- The tools in `~/.goat-editor/` (the folders venv, kit, uv-tools and bin inside it).

## Check

- `node <skill>/00-setup/doctor.mjs` exits 0.
- The buyer was asked before anything was installed.
