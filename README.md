# GOAT editor agent

A Claude Code plugin. It gives a business owner reel ideas taken from videos that did well in their niche, then edits
their own clip in the style of the reference they pick.

## Install

In Claude Code:

    /plugin marketplace add <the GitHub repo you were given, as owner/name, or the path to this folder>
    /plugin install goat-editor-agent@goat-editor-agent

Then ask Claude to make a reel for your business. The first run checks your computer and asks before it installs anything.

## What it needs

- macOS or Linux (Windows is untested).
- About 6 to 8 GB of free disk for the tools and the speech models.
- An internet connection for the first setup and to download reference videos.
- If you install from a private GitHub repo: access to it, and git signed in to GitHub (`gh auth login`, then
  `gh auth setup-git`).
