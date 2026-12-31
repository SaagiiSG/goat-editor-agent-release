// Prints the library entries for one niche, trimmed to what the agent needs.
// Usage: node <skill>/02-ideas/pick.mjs <niche> [--formats a,b] [--limit n]
//        node <skill>/02-ideas/pick.mjs --check <ideas.md>
import { readFileSync, realpathSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const MAX_OTHERS = 6;
const ID_RE = /\b(?:tiktok|instagram|facebook):[\w-]+/g;

const slim = (e) => ({
  id: e.id, url: e.url, platform: e.platform, creator: e.creator, formats: e.formats,
  why: e.why, language: e.language, views: e.counts.views, ratio: e.outlier_ratio,
});

export function pick(library, tags, { niche, formats = [], limit = 12 }) {
  const valid = tags.niches.map((n) => n.id);
  if (!valid.includes(niche)) throw new Error(`unknown niche "${niche}". Valid niches: ${valid.join(', ')}`);
  const entries = library.filter((e) => e.niche === niche).slice(0, limit).map(slim);
  let others = [];
  if (library.filter((e) => e.niche === niche).length < 3) {
    const rest = library.filter((e) => e.niche !== niche);
    const shared = formats.length ? rest.filter((e) => e.formats?.some((f) => formats.includes(f))) : rest;
    others = shared.slice(0, MAX_OTHERS).map(slim);
  }
  return { niche, entries, others };
}

// Stage 02's check: 3 to 5 distinct library ids in the ideas file, every one real.
export function checkIdeas(text, libraryIds) {
  const found = [...new Set(text.replace(/^- Style:.*$/gm, '').match(ID_RE) ?? [])];
  const problems = [];
  if (found.length < 3 || found.length > 5) problems.push(`found ${found.length} distinct library ids, need 3 to 5`);
  for (const id of found) if (!libraryIds.includes(id)) problems.push(`not in the library: ${id}`);
  return problems;
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const lib = join(dirname(fileURLToPath(import.meta.url)), '..', 'library');
  const library = JSON.parse(readFileSync(join(lib, 'library.json'), 'utf8'));
  const tags = JSON.parse(readFileSync(join(lib, 'tags.json'), 'utf8'));
  const args = process.argv.slice(2);
  const opt = (name) => { const i = args.indexOf(name); return i < 0 ? undefined : args.splice(i, 2)[1]; };
  const checkFile = opt('--check');
  const formats = opt('--formats')?.split(',').filter(Boolean);
  const limit = opt('--limit');
  try {
    if (checkFile) {
      const problems = checkIdeas(readFileSync(checkFile, 'utf8'), library.map((e) => e.id));
      if (problems.length) { console.error(problems.join('\n')); process.exit(1); }
      console.log('ideas ok');
    } else {
      console.log(JSON.stringify(pick(library, tags, { niche: args[0], formats, limit: limit ? Number(limit) : undefined }), null, 1));
    }
  } catch (err) { console.error(err.message); process.exit(1); }
}
