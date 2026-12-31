// Puts the reference video at <run-dir>/style/ref.mp4: downloads a link, or copies a local file.
// Usage: node <skill>/03-style/fetch-ref.mjs <url-or-file> <run-dir>
import { existsSync, mkdirSync, copyFileSync, readFileSync, writeFileSync, realpathSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const FAIL = 'I could not download that link (some sites ask for a login). Please save the video and give me the file.';
const OTHER = 'this run already has a different reference; start a new run folder';

export function fetchRef(src, runDir, run = (cmd, args) => spawnSync(cmd, args, { stdio: 'inherit' })) {
  const dir = join(runDir, 'style');
  const ref = join(dir, 'ref.mp4');
  const saved = join(dir, 'ref.source'); // the link or file ref.mp4 came from
  const isLink = /^https?:\/\//.test(src);
  const key = isLink ? src.trim() : existsSync(src) ? realpathSync(src) : resolve(src); // realpath: the same file by any path
  if (existsSync(ref)) { // reruns resume, but only for the same reference
    if (!existsSync(saved) || readFileSync(saved, 'utf8') !== key) throw new Error(OTHER);
    return ref;
  }
  mkdirSync(dir, { recursive: true });
  writeFileSync(saved, key); // before the fetch, so a ref.mp4 never exists without its source
  if (isLink) {
    // @latest: plain uvx keeps the first version it cached forever, and old yt-dlp breaks as the sites change
    const r = run('uvx', ['yt-dlp@latest', '-f', 'mp4/best', '--remux-video', 'mp4', '-o', join(dir, 'ref.%(ext)s'), src]);
    if (r.status !== 0 || !existsSync(ref)) throw new Error(FAIL);
  } else {
    if (!existsSync(src)) throw new Error(`no file at ${src}`);
    copyFileSync(src, ref); // shortcut: not re-encoded; rea-video reads any format ffmpeg reads
  }
  return ref;
}

// shortcut: the library has no durations yet, so the length is checked after the download; Phase 1 collector change later (then 02-ideas can skip long ones).
const LONG_S = 90;
export const isLong = (s) => s > LONG_S;
export function refLength(ref, probe = (cmd, args) => spawnSync(cmd, args, { encoding: 'utf8' })) {
  const r = probe('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', ref]);
  const n = r.status === 0 ? parseFloat(r.stdout) : NaN;
  return Number.isFinite(n) ? n : null;
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [src, runDir] = process.argv.slice(2);
  if (!src || !runDir) { console.error('usage: fetch-ref.mjs <url-or-file> <run-dir>'); process.exit(1); }
  try {
    const ref = fetchRef(src, runDir);
    console.log(ref);
    const len = refLength(ref);
    if (len !== null) console.log(`length: ${Math.round(len)} s`);
    if (len !== null && isLong(len)) {
      console.error(`This reference is ${Math.round(len)} seconds long, longer than a reel (over ${LONG_S} s). Reading its style would take many minutes and teach little about pacing.`);
      process.exit(2);
    }
  } catch (err) { console.error(err.message); process.exit(1); }
}
