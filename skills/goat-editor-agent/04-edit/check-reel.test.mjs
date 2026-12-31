import test from 'node:test';
import assert from 'node:assert/strict';
import { checkReel, probe, sideBySideArgs } from './check-reel.mjs';

// What ffprobe -show_streams -show_format -of json and ffmpeg -af volumedetect print for a reel.
const info = ({ w = 1080, h = 1920, dur = '45.000000', audio = true } = {}) => JSON.stringify({
  streams: [{ index: 0, codec_type: 'video', codec_name: 'h264', width: w, height: h },
    ...(audio ? [{ index: 1, codec_type: 'audio', codec_name: 'aac', sample_rate: '48000' }] : [])],
  format: { filename: 'reel.mp4', duration: dur },
});
const vol = (mean) => `[Parsed_volumedetect_0 @ 0x1] n_samples: 4320000\n[Parsed_volumedetect_0 @ 0x1] mean_volume: ${mean} dB\n[Parsed_volumedetect_0 @ 0x1] max_volume: -1.6 dB\n`;
const fake = (infoOut, volOut) => (cmd) => (cmd === 'ffprobe' ? { status: 0, stdout: infoOut, stderr: '' } : { status: 0, stdout: '', stderr: volOut });
const check = (o = {}, mean = '-21.3') => checkReel(probe('reel.mp4', fake(info(o), vol(mean))));

test('1080x1920, 45 s, audible: ok', () => {
  assert.deepEqual(check(), { ok: true, problems: [] });
});
test('70 s is too long', () => {
  const r = check({ dur: '70.000000' });
  assert.equal(r.ok, false);
  assert.match(r.problems.join(), /70\.0 s long, needs 60 s or less/);
});
test('mean_volume -91 dB: audio is silent', () => {
  const r = check({}, '-91.0');
  assert.equal(r.ok, false);
  assert.match(r.problems.join(), /audio is silent/);
  assert.match(check({}, '-inf').problems.join(), /audio is silent/);
});
test('1920x1080 is the wrong size; no audio stream is a problem', () => {
  assert.match(check({ w: 1920, h: 1080 }).problems.join(), /size is 1920x1080, needs 1080x1920/);
  assert.match(check({ audio: false }).problems.join(), /no audio/);
});
test('probe asks ffprobe for json streams + format and ffmpeg for volumedetect', () => {
  const calls = [];
  probe('r.mp4', (cmd, args) => { calls.push([cmd, ...args].join(' ')); return cmd === 'ffprobe' ? { status: 0, stdout: info(), stderr: '' } : { status: 0, stdout: '', stderr: vol('-20') }; });
  assert.match(calls[0], /^ffprobe .*-show_streams -show_format -of json r\.mp4$/);
  assert.match(calls[1], /^ffmpeg .*-i r\.mp4 .*-af volumedetect/);
  assert.throws(() => probe('gone.mp4', () => ({ status: 1, stdout: '', stderr: 'No such file' })), /ffprobe could not read gone\.mp4/);
});
test('side by side: both at 540x960, hstack, the reel audio, next to the reel', () => {
  const a = sideBySideArgs('/w/runs/x/reel.mp4', '/w/runs/x/style/ref.mp4', 31.5).join(' ');
  assert.match(a, /-i \/w\/runs\/x\/reel\.mp4 -i \/w\/runs\/x\/style\/ref\.mp4/);
  assert.match(a, /\[0:v\]scale=540:960[^;]*\[a\];\[1:v\]scale=540:960[^;]*\[b\];\[a\]\[b\]hstack/);
  assert.match(a, /-map 0:a/);
  assert.match(a, /-t 31\.5 /);
  assert.match(a, /\/w\/runs\/x\/side-by-side\.mp4$/);
});
