// Turns rea-video's breakdown.json into a plain-words edit spec (timing and look, never the reference's words).
// Usage: node <skill>/03-style/edit-spec.mjs <breakdown.json> > edit-spec.md   (exit 1 if shot lengths miss the duration)
import { readFileSync, realpathSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const TOLERANCE = 0.1;
const NOT_FOUND = 'not found';
const r = (n, d = 2) => Number(n).toFixed(d).replace(/\.?0+$/, '');
const row = (...c) => `| ${c.join(' | ')} |`;
const words = (t) => t.trim().split(/\s+/).filter(Boolean).length;
// AI and 3D shots only: template / code-rendered title cards are things the engine can make
const isGenerated = (s) => /AI-generated|3D/i.test(s.verdict ?? '');

export function shotSumProblem(b) {
  const sum = b.shots.reduce((a, s) => a + (s.end - s.start), 0);
  return Math.abs(sum - b.source.duration) > TOLERANCE
    ? `shot lengths add up to ${r(sum, 3)} s but the video is ${r(b.source.duration, 3)} s`
    : null;
}

export function specFromBreakdown(b) {
  const { duration, width, height, fps } = b.source;
  const n = b.shots.length;
  const out = ['# Edit spec', '', '## Header',
    `- Length: ${r(duration, 1)} s`, `- Size: ${width}x${height} at ${fps} fps`, `- Shots: ${n}`,
    `- Cuts per minute: ${r(((n - 1) / duration) * 60, 1)}`, `- Average shot length: ${r(duration / n)} s`,
    '', '## Shots', row('n', 'start', 'end', 'length'), row('---', '---', '---', '---'),
    ...b.shots.map((s, i) => row(i + 1, r(s.start, 3), r(s.end, 3), r(s.end - s.start, 3)))];

  out.push('', '## Text on screen');
  const cues = b.packaging?.text_cues;
  if (!cues) out.push(NOT_FOUND);
  else {
    out.push(row('t0', 't1', 'kind', 'band', 'colour', 'highlight', 'box', 'entrance', 'text'), row(...Array(9).fill('---')));
    for (const c of cues) {
      const s = c.style ?? {};
      out.push(row(r(c.t0), r(c.t1), c.kind, c.band, s.fill_name ?? '-', s.highlight_name ?? '-',
        s.box ? 'yes' : 'no', c.anim_in?.kind ?? '-', `<text: ${words(c.text ?? '')} word${words(c.text ?? '') === 1 ? '' : 's'}>`));
    }
  }

  out.push('', '## Sound hits');
  const events = b.audio?.sfx?.events;
  if (!events) out.push(NOT_FOUND);
  else out.push('Candidates only; detection confidence is low.', ...events.map((e) => `- ${r(e.t)} s ${e.type} (${e.confidence ?? 'unknown'})`));

  out.push('', '## Voice and music');
  if (!b.audio) out.push(NOT_FOUND);
  else out.push(`- Voice: ${b.audio.voice?.present ? 'yes' : 'no'}`, `- Music: ${b.audio.music?.present ? 'yes' : 'no'}`);

  const gen = b.shots.map((s, i) => [s, i + 1]).filter(([s]) => isGenerated(s)).map(([, i]) => i);
  out.push('', "## Can't copy",
    `- AI-generated or 3D shots: ${gen.length ? gen.join(', ') : 'none found'}. Film or find your own.`,
    '- Music: no music in v1.', "- The reference's footage, words and handle.");
  return out.join('\n') + '\n';
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const file = process.argv[2];
  if (!file) { console.error('usage: edit-spec.mjs <breakdown.json>'); process.exit(1); }
  try {
    const b = JSON.parse(readFileSync(file, 'utf8'));
    process.stdout.write(specFromBreakdown(b));
    const problem = shotSumProblem(b);
    if (problem) { console.error(problem); process.exit(1); }
  } catch (err) { console.error(err.message); process.exit(1); }
}
