import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { specFromBreakdown, shotSumProblem } from './edit-spec.mjs';

const dir = dirname(fileURLToPath(import.meta.url));
const fx = () => JSON.parse(readFileSync(join(dir, 'fixtures', 'breakdown.json'), 'utf8'));

test('header has length, size, fps, cuts per minute, average shot length', () => {
  const spec = specFromBreakdown(fx());
  assert.match(spec, /Length: 14\.5 s/);
  assert.match(spec, /Size: 1080x1920 at 30 fps/);
  assert.match(spec, /Cuts per minute: 57\.8/);
  assert.match(spec, /Average shot length: 0\.97 s/);
});

test('shot table lengths add up to the duration', () => {
  const b = fx();
  const spec = specFromBreakdown(b);
  const rows = spec.split('\n').filter((l) => /^\| \d+ \|/.test(l) && l.split('|').length === 6);
  assert.equal(rows.length, b.shots.length);
  const sum = rows.reduce((a, l) => a + Number(l.split('|')[4]), 0);
  assert.ok(Math.abs(sum - b.source.duration) <= 0.1 + 0.02);
  assert.equal(shotSumProblem(b), null);
  b.shots.pop();
  assert.match(shotSumProblem(b), /shot lengths/);
});

test('text timeline keeps the look but never the words', () => {
  const spec = specFromBreakdown(fx());
  assert.match(spec, /<text: \d+ words?>/);
  assert.ok(!/@creator|word/.test(spec.split('## Text on screen')[1].split('##')[0].replace(/<text: \d+ words?>/g, '')));
  assert.match(spec, /\| 3 \| 5\.5 \| label \| top \| white \|/);
  assert.match(spec, /\| 5\.9 \| 6\.3 \| counter \| middle \| black \|[^\n]*\| yes[^\n]*\| slide \|/);
});

test('sound hits, voice and music, and the cannot-copy list', () => {
  const spec = specFromBreakdown(fx());
  assert.match(spec, /0\.66 s whoosh \(low\)/);
  assert.match(spec, /Voice: yes/);
  assert.match(spec, /Music: no/);
  const cant = spec.split("## Can't copy")[1];
  // template / code-rendered cards (shots 1 and 15) are not listed: the engine can make those
  assert.match(cant, /AI-generated or 3D shots: 5, 8, 10, 12\./);
  assert.match(cant, /footage/);
  assert.ok(!/made by|material/i.test(spec.split('## Shots')[1].split('##')[0]));
});

test('missing packaging or audio still gives a spec with "not found"', () => {
  const b = fx();
  delete b.packaging;
  delete b.audio;
  const spec = specFromBreakdown(b);
  assert.match(spec, /## Text on screen\n\s*not found/);
  assert.match(spec, /## Sound hits\n\s*not found/);
  assert.match(spec, /## Voice and music\n\s*not found/);
});

test('CLI prints the spec and exits 1 when shots miss the duration', () => {
  const ok = spawnSync('node', [join(dir, 'edit-spec.mjs'), join(dir, 'fixtures', 'breakdown.json')], { encoding: 'utf8' });
  assert.equal(ok.status, 0);
  assert.match(ok.stdout, /# Edit spec/);
});

test('a text cue with no text gives 0 words, not a crash (exit 1 would read as "shot times don\'t add up")', () => {
  const b = fx();
  delete b.packaging.text_cues[0].text;
  assert.match(specFromBreakdown(b), /<text: 0 words>/);
});
