import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { pickStyles, checkStyle } from './pick-style.mjs';

const tags = { styles: [
  { id: 'a', label: 'A', what: 'w', engine: 'yes' }, { id: 'b', label: 'B', what: 'w', engine: 'partial' },
  { id: 'c', label: 'C', what: 'w', engine: 'no' },
] };
const s = (n, styles, over = {}) => ({
  id: `tiktok:${n}`, url: `https://www.tiktok.com/@x/video/${n}`, creator: 'x', styles, counts: { views: n * 1000 },
  outlier_ratio: 5, why: `why ${n}`, ...over,
});
const lib = [s(1, ['c']), s(2, ['a']), s(3, ['a', 'c']), s(4, ['b']), s(5, ['a', 'b']), s(6, ['b'])];

test('engine order: the entry\'s worst style decides; yes, then partial, then no; file order inside', () => {
  assert.deepEqual(pickStyles(lib, tags, {}).map((x) => x.id), ['tiktok:2', 'tiktok:4', 'tiktok:5', 'tiktok:6', 'tiktok:1', 'tiktok:3']);
});

test('liked styles come first, then engine order', () => {
  assert.deepEqual(pickStyles(lib, tags, { like: ['c'] }).map((x) => x.id).slice(0, 3), ['tiktok:1', 'tiktok:3', 'tiktok:2']);
});

test('result shape, labels, worst engine; limit caps', () => {
  const [r] = pickStyles(lib, tags, { limit: 2 });
  assert.deepEqual(r, { id: 'tiktok:2', url: 'https://www.tiktok.com/@x/video/2', creator: 'x', styles: ['A'], engine: 'yes', leftOut: [], views: 2000, ratio: 5, why: 'why 2' });
  assert.equal(pickStyles(lib, tags, { limit: 2 }).length, 2);
  const five = pickStyles(lib, tags, {}).find((x) => x.id === 'tiktok:5');
  assert.deepEqual([five.engine, five.leftOut], ['partial', ['B']]);
  assert.deepEqual(pickStyles(lib, tags, {}).find((x) => x.id === 'tiktok:3').leftOut, ['C']);
});

test('checkStyle: needs a Style line naming a real id', () => {
  assert.deepEqual(checkStyle('# x\n- Style: tiktok:2, https://u\n', ['tiktok:2']), []);
  assert.match(checkStyle('# x\n', ['tiktok:2']).join(), /no "- Style: <id>/);
  assert.match(checkStyle('- Style: tiktok:9, u\n', ['tiktok:2']).join(), /not in the style library: tiktok:9/);
});

test('CLI acts through a symlink and exits 1 on a missing ideas file', () => {
  const tmp = mkdtempSync(join(tmpdir(), 'ps-'));
  symlinkSync(dirname(fileURLToPath(import.meta.url)), join(tmp, 'st'));
  const r = spawnSync(process.execPath, [join(tmp, 'st', 'pick-style.mjs'), '--check', join(tmp, 'none.md')], { encoding: 'utf8' });
  assert.equal(r.status, 1);
  assert.ok((r.stdout + r.stderr).trim().length > 0);
});

test('CLI: --like with no value does not eat the next flag', () => {
  const r = spawnSync(process.execPath, [fileURLToPath(new URL('./pick-style.mjs', import.meta.url)), '--like', '--limit', '2'], { encoding: 'utf8' });
  assert.equal(r.status, 0);
  assert.equal(JSON.parse(r.stdout).length, 2);
});

test('without: those ids count as engine no for this run', () => {
  const t = { styles: [...tags.styles, { id: 'broll-cutaways', label: 'B-roll cutaways', what: 'w', engine: 'yes' }] };
  const l = [s(7, ['a', 'broll-cutaways'])];
  assert.deepEqual([pickStyles(l, t, {})[0].engine, pickStyles(l, t, {})[0].leftOut], ['yes', []]);
  const r = pickStyles(l, t, { without: ['broll-cutaways'] })[0];
  assert.deepEqual([r.engine, r.leftOut], ['no', ['B-roll cutaways']]);
});

test('CLI: --without broll-cutaways lists it in leftOut and drops those entries to engine no', () => {
  const r = spawnSync(process.execPath, [fileURLToPath(new URL('./pick-style.mjs', import.meta.url)), '--without', 'broll-cutaways', '--limit', '66'], { encoding: 'utf8' });
  assert.equal(r.status, 0);
  const out = JSON.parse(r.stdout);
  const hit = out.filter((x) => x.leftOut.includes('B-roll cutaways'));
  assert.ok(hit.length > 0);
  assert.ok(hit.every((x) => x.engine === 'no'));
});
