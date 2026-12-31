// Stage 04's check: the reel is 1080x1920, 60 s or less, and its audio is not silent.
// CLI: node <skill>/04-edit/check-reel.mjs <reel.mp4> [--ref <ref.mp4>]
//      (exit 1 on a problem; --ref also writes side-by-side.mp4 next to the reel: reel left, reference right, the reel's sound)
import { realpathSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const MAX_S = 60;
const SILENT_DB = -60;

// probe = { info: ffprobe's JSON, volume: ffmpeg volumedetect's log }
export function checkReel({ info, volume }) {
  const problems = [];
  const v = info.streams?.find((s) => s.codec_type === 'video');
  if (!v) problems.push('no video stream');
  else if (v.width !== 1080 || v.height !== 1920) problems.push(`size is ${v.width}x${v.height}, needs 1080x1920`);
  const dur = Number(info.format?.duration);
  if (!(dur > 0)) problems.push('cannot read the length');
  else if (dur > MAX_S) problems.push(`${dur.toFixed(1)} s long, needs ${MAX_S} s or less`);
  if (!info.streams?.some((s) => s.codec_type === 'audio')) problems.push('no audio');
  else {
    const m = /mean_volume:\s*(-inf|-?[\d.]+) dB/.exec(volume);
    if (!m) problems.push('cannot read the audio level');
    else if (m[1] === '-inf' || Number(m[1]) <= SILENT_DB) problems.push(`audio is silent (mean ${m[1]} dB)`);
  }
  return { ok: problems.length === 0, problems };
}

// run(cmd, args) -> { status, stdout, stderr }, as spawnSync gives it
export function probe(file, run) {
  const p = run('ffprobe', ['-v', 'error', '-show_streams', '-show_format', '-of', 'json', file]);
  if (p.status !== 0) throw new Error(`ffprobe could not read ${file}: ${p.stderr.trim()}`);
  const vol = run('ffmpeg', ['-hide_banner', '-nostats', '-i', file, '-vn', '-af', 'volumedetect', '-f', 'null', '-']);
  return { info: JSON.parse(p.stdout), volume: `${vol.stdout}${vol.stderr}` };
}

export function sideBySideArgs(reel, ref, seconds) {
  const fit = 'scale=540:960:force_original_aspect_ratio=decrease,pad=540:960:(ow-iw)/2:(oh-ih)/2,setsar=1';
  return ['-v', 'error', '-y', '-i', reel, '-i', ref, '-filter_complex', `[0:v]${fit}[a];[1:v]${fit}[b];[a][b]hstack=inputs=2[v]`,
    '-map', '[v]', '-map', '0:a?', '-t', String(seconds), '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '23', '-pix_fmt', 'yuv420p',
    '-c:a', 'aac', join(dirname(reel), 'side-by-side.mp4')];
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const i = args.indexOf('--ref');
  const ref = i >= 0 ? args.splice(i, 2)[1] : undefined;
  const reel = args[0];
  if (!reel || (i >= 0 && !ref)) { console.error('usage: check-reel.mjs <reel.mp4> [--ref <ref.mp4>]'); process.exit(1); }
  const run = (cmd, a) => spawnSync(cmd, a, { encoding: 'utf8', maxBuffer: 64 << 20 });
  try {
    const p = probe(reel, run);
    const { ok, problems } = checkReel(p);
    console.log(ok ? 'reel ok' : problems.join('\n'));
    if (ref) {
      const r = run('ffmpeg', sideBySideArgs(reel, ref, Number(p.info.format.duration)));
      if (r.status !== 0) throw new Error(`side by side failed: ${r.stderr.trim().slice(-300)}`);
      console.log(`side by side: ${join(dirname(reel), 'side-by-side.mp4')}`);
    }
    process.exit(ok ? 0 : 1);
  } catch (err) { console.error(err.message); process.exit(1); }
}
