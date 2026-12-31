import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { pick, checkIdeas } from './pick.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const PICK = join(HERE, 'pick.mjs');
const tags = {
  niches: [{ id: 'a', label: 'A', group: 'g' }, { id: 'b', label: 'B', group: 'g' }, { id: 'c', label: 'C', group: 'g' }],
  formats: [],
};
const e = (n, niche, formats = [], over = {}) => ({
  id: `tiktok:${n}`, platform: 'tiktok', url: `https://www.tiktok.com/@creator/video/${n}`, creator: 'creator', niche, formats,
  language: 'en', counts: { views: n * 1000, likes: 5 }, outlier_ratio: 20 - n, why: `why ${n}`, posted: '2025-01-01', ...over,
});
const lib = [e(1, 'a', ['x']), e(2, 'b', ['x']), e(3, 'a', ['y']), e(4, 'a'), e(5, 'b', ['y']), e(6, 'c', ['z'])];

test('keeps file order and only the asked niche', () => {
  const r = pick(lib, tags, { niche: 'a' });
  assert.deepEqual(r.entries.map((x) => x.id), ['tiktok:1', 'tiktok:3', 'tiktok:4']);
  assert.deepEqual(r.others, []);
  assert.equal(r.niche, 'a');
});

test('output carries only the fields the agent needs', () => {
  const [first] = pick(lib, tags, { niche: 'a' }).entries;
  assert.deepEqual(Object.keys(first).sort(), ['creator', 'formats', 'id', 'language', 'platform', 'ratio', 'url', 'views', 'why']);
  assert.equal(first.views, 1000);
  assert.equal(first.ratio, 19);
});

test('limit caps the entries', () => {
  assert.equal(pick(lib, tags, { niche: 'a', limit: 2 }).entries.length, 2);
});

test('unknown niche throws and lists the valid ids', () => {
  assert.throws(() => pick(lib, tags, { niche: 'zzz' }), /unknown niche.*a, b, c/i);
});

test('others: a thin niche borrows entries sharing a format with --formats', () => {
  const r = pick(lib, tags, { niche: 'c', formats: ['x'] });
  assert.deepEqual(r.others.map((x) => x.id), ['tiktok:1', 'tiktok:2']);
});

test('others: without formats, the first 6 from other niches in file order, capped at 6', () => {
  const big = [...lib, ...[7, 8, 9, 10].map((n) => e(n, 'b'))];
  const r = pick(big, tags, { niche: 'c' });
  assert.equal(r.others.length, 6);
  assert.deepEqual(r.others.map((x) => x.id), ['tiktok:1', 'tiktok:2', 'tiktok:3', 'tiktok:4', 'tiktok:5', 'tiktok:7']);
});

test('others stays empty when the niche has 3 or more', () => {
  assert.deepEqual(pick(lib, tags, { niche: 'a' }).others, []);
});

test('CLI: biggest pilot niche from the released library is under 8,000 bytes', () => {
  const out = execFileSync('node', [PICK, 'nails-lashes'], { encoding: 'utf8' });
  assert.ok(Buffer.byteLength(out) < 8000, `${Buffer.byteLength(out)} bytes`);
  assert.equal(JSON.parse(out).niche, 'nails-lashes');
});

test('CLI: unknown niche exits 1 and names the valid ids', () => {
  const r = spawnSync('node', [PICK, 'nope'], { encoding: 'utf8' });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /nails-lashes/);
});

const ids = ['tiktok:1', 'tiktok:2', 'tiktok:3', 'tiktok:4', 'tiktok:5', 'tiktok:6'];
test('checkIdeas: passes with 3 to 5 distinct known ids', () => {
  assert.deepEqual(checkIdeas('a tiktok:1 b tiktok:2 tiktok:2 c tiktok:3', ids), []);
});
test('checkIdeas: too few, too many, unknown', () => {
  assert.match(checkIdeas('tiktok:1 tiktok:2', ids).join(), /3 to 5/);
  assert.match(checkIdeas(ids.join(' '), ids).join(), /3 to 5/);
  assert.match(checkIdeas('tiktok:1 tiktok:2 tiktok:99', ids).join(), /tiktok:99/);
});
test('checkIdeas: ignores a "- Style:" line', () => {
  assert.deepEqual(checkIdeas('tiktok:1 tiktok:2 tiktok:3 tiktok:4 tiktok:5\n- Style: tiktok:6, https://x', ids), []);
});
test('CLI --check: exit codes', () => {
  const dir = mkdtempSync(join(tmpdir(), 'ideas-'));
  const good = join(dir, 'good.md'), bad = join(dir, 'bad.md');
  const real = JSON.parse(execFileSync('node', [PICK, 'nails-lashes'], { encoding: 'utf8' })).entries.map((x) => x.id);
  writeFileSync(good, real.slice(0, 3).join('\n'));
  writeFileSync(bad, 'tiktok:1');
  assert.equal(spawnSync('node', [PICK, '--check', good]).status, 0);
  assert.equal(spawnSync('node', [PICK, '--check', bad]).status, 1);
});
