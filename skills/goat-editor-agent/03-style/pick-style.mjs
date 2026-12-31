// Prints edit-style references from the style library, best fit first.
// Usage: node <skill>/03-style/pick-style.mjs [--like a,b] [--limit n] [--without a,b]
//        node <skill>/03-style/pick-style.mjs --check <ideas.md>
import { readFileSync, realpathSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const RANK = { yes: 0, partial: 1, no: 2 };

export function pickStyles(styles, tags, { like = [], limit = 8, without = [] }) {
  // --without: ids the buyer's footage can't carry count as engine no for this run
  const by = new Map(tags.styles.map((t) => [t.id, without.includes(t.id) ? { ...t, engine: 'no' } : t]));
  const rows = styles.map((e, i) => ({
    e, i, liked: e.styles.some((s) => like.includes(s)),
    worst: Math.max(...e.styles.map((s) => RANK[by.get(s)?.engine] ?? 2)),
  }));
  rows.sort((a, b) => (b.liked - a.liked) || (a.worst - b.worst) || (a.i - b.i));
  return rows.slice(0, limit).map(({ e, worst }) => ({
    id: e.id, url: e.url, creator: e.creator, styles: e.styles.map((s) => by.get(s)?.label ?? s),
    engine: Object.keys(RANK)[worst], leftOut: e.styles.filter((s) => by.get(s)?.engine !== 'yes').map((s) => by.get(s)?.label ?? s), views: e.counts.views, ratio: e.outlier_ratio, why: e.why,
  }));
}

// Stage 03 step 0's check: ideas.md has a "- Style: <id>, <url>" line with a real style id.
export function checkStyle(text, styleIds) {
  const m = /^- Style:\s*([^,\s]+)/m.exec(text);
  if (!m) return ['no "- Style: <id>, <url>" line in ideas.md'];
  return styleIds.includes(m[1]) ? [] : [`not in the style library: ${m[1]}`];
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const lib = join(dirname(fileURLToPath(import.meta.url)), '..', 'library');
  const args = process.argv.slice(2);
  const opt = (name) => { const i = args.indexOf(name); if (i < 0) return undefined; const v = args.splice(i, 2)[1]; return v?.startsWith('--') ? (args.splice(i, 0, v), undefined) : v; };
  const checkFile = opt('--check');
  const like = opt('--like')?.split(',').filter(Boolean);
  const limit = opt('--limit');
  const without = opt('--without')?.split(',').filter(Boolean);
  try {
    const styles = JSON.parse(readFileSync(join(lib, 'styles.json'), 'utf8'));
    if (checkFile) {
      const problems = checkStyle(readFileSync(checkFile, 'utf8'), styles.map((e) => e.id));
      if (problems.length) { console.error(problems.join('\n')); process.exit(1); }
      console.log('style ok');
    } else {
      const tags = JSON.parse(readFileSync(join(lib, 'tags.json'), 'utf8'));
      console.log(JSON.stringify(pickStyles(styles, tags, { like, limit: limit ? Number(limit) : undefined, without }), null, 1));
    }
  } catch (err) { console.error(err.message); process.exit(1); }
}
