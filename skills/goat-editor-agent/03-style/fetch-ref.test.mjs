import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, existsSync, readFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { fetchRef, refLength, isLong } from './fetch-ref.mjs';

const tmp = () => mkdtempSync(join(tmpdir(), 'fetch-ref-'));

test('a link runs yt-dlp once into style/ref.mp4', () => {
  const run = tmp();
  const calls = [];
  const runner = (cmd, args) => { calls.push([cmd, args]); writeFileSync(join(run, 'style', 'ref.mp4'), 'v'); return { status: 0 }; };
  const out = fetchRef('https://example.com/v/1', run, runner);
  assert.equal(out, join(run, 'style', 'ref.mp4'));
  assert.equal(calls.length, 1);
  assert.equal(calls[0][0], 'uvx');
  assert.deepEqual(calls[0][1].slice(0, 5), ['yt-dlp@latest', '-f', 'mp4/best', '--remux-video', 'mp4']);
  assert.ok(calls[0][1].includes(join(run, 'style', 'ref.%(ext)s')));
});

test('a failed link throws the plain message', () => {
  assert.throws(() => fetchRef('https://example.com/v/1', tmp(), () => ({ status: 1 })), /save the video and give me the file/);
});

test('a local file is copied', () => {
  const run = tmp(), src = join(tmp(), 'mine.mov');
  writeFileSync(src, 'clip');
  const out = fetchRef(src, run, () => assert.fail('no runner for files'));
  assert.equal(readFileSync(out, 'utf8'), 'clip');
});

test('the same link again reuses ref.mp4, nothing runs; the source is saved in style/ref.source', () => {
  const run = tmp();
  fetchRef('https://example.com/v/1', run, () => { writeFileSync(join(run, 'style', 'ref.mp4'), 'old'); return { status: 0 }; });
  assert.equal(readFileSync(join(run, 'style', 'ref.source'), 'utf8'), 'https://example.com/v/1');
  const out = fetchRef('https://example.com/v/1', run, () => assert.fail('must skip'));
  assert.ok(existsSync(out));
  assert.equal(readFileSync(out, 'utf8'), 'old');
});

test('a different reference in the same run folder stops: start a new run folder', () => {
  const run = tmp();
  fetchRef('https://example.com/v/1', run, () => { writeFileSync(join(run, 'style', 'ref.mp4'), 'old'); return { status: 0 }; });
  assert.throws(() => fetchRef('https://example.com/v/2', run, () => assert.fail('must not download')), /this run already has a different reference; start a new run folder/);
  const src = join(tmp(), 'mine.mov');
  writeFileSync(src, 'clip');
  assert.throws(() => fetchRef(src, run, () => assert.fail('no runner')), /different reference/);
  assert.equal(readFileSync(join(run, 'style', 'ref.mp4'), 'utf8'), 'old');
  // a ref.mp4 with no saved source (made by hand) is not trusted either
  const bare = tmp();
  mkdirSync(join(bare, 'style'));
  writeFileSync(join(bare, 'style', 'ref.mp4'), 'x');
  assert.throws(() => fetchRef('https://example.com/v/1', bare, () => assert.fail('no runner')), /different reference/);
});

test('the same local file again (relative or absolute) reuses ref.mp4', () => {
  const run = tmp(), dir = tmp(), src = join(dir, 'mine.mov');
  writeFileSync(src, 'clip');
  fetchRef(src, run);
  const cwd = process.cwd();
  try { process.chdir(dir); assert.equal(readFileSync(fetchRef('mine.mov', run), 'utf8'), 'clip'); } finally { process.chdir(cwd); }
});

test('refLength reads the seconds from ffprobe; over 90 s is long', () => {
  const calls = [];
  const probe = (cmd, args) => { calls.push([cmd, args]); return { status: 0, stdout: '180.5\n' }; };
  assert.equal(refLength('/x/ref.mp4', probe), 180.5);
  assert.equal(calls[0][0], 'ffprobe');
  assert.ok(calls[0][1].includes('/x/ref.mp4'));
  assert.equal(isLong(180.5), true);
  assert.equal(isLong(15), false);
  assert.equal(isLong(90), false);
});

test('a probe that fails gives no length, not a crash', () => {
  assert.equal(refLength('/x/ref.mp4', () => ({ status: 1, stdout: '' })), null);
});

test('the command prints the length and exits 2 on a long reference', () => {
  const run = tmp();
  mkdirSync(join(run, 'style'));
  writeFileSync(join(run, 'style', 'ref.mp4'), 'old');
  writeFileSync(join(run, 'style', 'ref.source'), 'https://example.com/v/1');
  const fake = join(tmp(), 'bin'); mkdirSync(fake);
  writeFileSync(join(fake, 'ffprobe'), '#!/bin/sh\necho 180.5\n', { mode: 0o755 });
  const r = spawnSync(process.execPath, [fileURLToPath(new URL('./fetch-ref.mjs', import.meta.url)), 'https://example.com/v/1', run],
    { encoding: 'utf8', env: { ...process.env, PATH: `${fake}:${process.env.PATH}` } });
  assert.equal(r.status, 2);
  assert.match(r.stdout, /ref\.mp4/);
  assert.match(r.stdout + r.stderr, /181 seconds/);
});

test('the command exits 1 with the plain message on a different reference', () => {
  const run = tmp();
  mkdirSync(join(run, 'style'));
  writeFileSync(join(run, 'style', 'ref.mp4'), 'old');
  writeFileSync(join(run, 'style', 'ref.source'), 'https://example.com/v/1');
  const r = spawnSync(process.execPath, [fileURLToPath(new URL('./fetch-ref.mjs', import.meta.url)), 'https://example.com/v/2', run], { encoding: 'utf8' });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /start a new run folder/);
});
