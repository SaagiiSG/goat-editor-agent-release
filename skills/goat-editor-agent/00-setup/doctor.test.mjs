import test from 'node:test';
import assert from 'node:assert/strict';
import { checks, render } from './doctor.mjs';

const HOME = '/h/.goat-editor';
const VENV_PY = `${HOME}/venv/bin/python`;
const HF = `${HOME}/kit/node_modules/.bin/hyperframes`;
const REA = `${HOME}/bin/rea-video`;

// A machine where everything is fine; each test breaks one thing.
function good(over = {}) {
  const outs = {
    'git --version': 'git version 2.39.5 (Apple Git-154)',
    'brew --version': 'Homebrew 4.6.0',
    'ffmpeg -version': 'ffmpeg version 7.1 Copyright',
    'ffmpeg -filters': ' ... zscale V->V scale\n',
    'ffprobe -version': 'ffprobe version 7.1',
    'uv --version': 'uv 0.11.19',
    [`${VENV_PY} --version`]: 'Python 3.12.8',
    [`${VENV_PY} -c import numpy`]: '',
    [`${VENV_PY} -c import PIL`]: '',
    [`${VENV_PY} -c import cv2;cv2.CascadeClassifier`]: '',
    [`${VENV_PY} -c import faster_whisper`]: '',
    [`${VENV_PY} -c import av;print(av.__version__)`]: '16.1.0',
    [`${VENV_PY} -c import certifi`]: '',
    [`${VENV_PY} -c import urllib.request;urllib.request.urlopen('https://huggingface.co',timeout=8)`]: '',
    [`${HF} --version`]: '0.7.109',
    [`${REA} --help`]: 'usage',
    'uvx yt-dlp@latest --version': '2026.12.12',
    ...(over.outs || {}),
  };
  const files = new Set([VENV_PY, HF, REA, '/h/.cache/hyperframes/chrome', ...(over.files || [])]);
  for (const f of over.noFiles || []) files.delete(f);
  return {
    platform: over.platform || 'darwin', home: HOME, userHome: '/h', nodeVersion: over.node || '23.5.0', env: over.env || {},
    lang: over.lang, skillDir: '/s',
    run: (cmd, args) => { const k = [cmd, ...args].join(' '); return k in outs ? { ok: outs[k] !== null, out: outs[k] ?? '' } : { ok: false, out: '' }; },
    exists: (p) => files.has(p),
    ls: (p) => (p === '/h/.cache/hyperframes/chrome' ? ['chrome-headless-shell'] : []),
  };
}
const by = (list, name) => list.find((c) => c.name === name);

test('everything fine: all ok, nothing required fails', () => {
  assert.deepEqual(checks(good()).filter((c) => !c.ok).map((c) => c.name), []);
});
test('node 21 fails, 22 passes', () => {
  assert.equal(by(checks(good({ node: '21.7.1' })), 'node').ok, false);
  assert.equal(by(checks(good({ node: '22.0.0' })), 'node').ok, true);
});
test('no zscale is a warning, not a failure', () => {
  const c = by(checks(good({ outs: { 'ffmpeg -filters': ' scale V->V\n' } })), 'ffmpeg zscale');
  assert.equal(c.ok, false);
  assert.equal(c.required, false);
});
test('hyperframes 0.10.80 fails and says need 0.7.109', () => {
  const c = by(checks(good({ outs: { [`${HF} --version`]: '0.10.80' } })), 'hyperframes');
  assert.equal(c.ok, false);
  assert.equal(c.need, '0.7.109');
  assert.equal(c.have, '0.10.80');
});
test('missing python module names the uv pip install command', () => {
  const c = by(checks(good({ outs: { [`${VENV_PY} -c import cv2;cv2.CascadeClassifier`]: null } })), 'python module cv2');
  assert.equal(c.ok, false);
  assert.match(c.fix, /uv pip install --python .*venv.*opencv-python-headless/);
});
test('failing SSL probe is a warning with the certifi fix', () => {
  const c = by(checks(good({ outs: { [`${VENV_PY} -c import urllib.request;urllib.request.urlopen('https://huggingface.co',timeout=8)`]: null } })), 'python ssl');
  assert.equal(c.required, false);
  assert.match(c.fix, /SSL_CERT_FILE/);
});
test('every failing required check has a fix on every platform', () => {
  for (const platform of ['darwin', 'linux', 'win32']) {
    const bad = good({ platform, node: '18.0.0', outs: { 'git --version': null, 'brew --version': null, 'ffmpeg -version': null, 'ffprobe -version': null, 'uv --version': null, [`${HF} --version`]: null }, noFiles: [VENV_PY, HF, REA, '/h/.cache/hyperframes/chrome'] });
    const failed = checks(bad).filter((c) => !c.ok);
    assert.ok(failed.length >= 8);
    for (const c of failed) assert.ok(c.fix && c.fix.length > 5, `${platform} ${c.name}`);
  }
});
test('render: ok line, MISS + fix line, warn line', () => {
  const text = render(checks(good({ node: '18.0.0', outs: { 'ffmpeg -filters': '' } })));
  assert.match(text, /^ok {4}ffmpeg 7\.1/m);
  assert.match(text, /^MISS {2}node \(need 22, have 18\.0\.0\)\n {2}fix: /m);
  assert.match(text, /^warn {2}ffmpeg has no zscale/m);
});
test('venv install pins PyAV below 17 (faster-whisper 1.2.1 crashes on PyAV 19)', () => {
  const c = by(checks(good({ noFiles: [VENV_PY] })), 'python venv');
  assert.match(c.fix, /--only-binary av .*"av<17"/);
});
test('PyAV 19 fails with the av<17 fix, 16.1.0 passes', () => {
  const bad = by(checks(good({ outs: { [`${VENV_PY} -c import av;print(av.__version__)`]: '19.1.0' } })), 'pyav');
  assert.equal(bad.ok, false);
  assert.equal(bad.have, '19.1.0');
  assert.match(bad.need, /below 17/);
  assert.match(bad.fix, /uv pip install --python .*venv.* --only-binary av "av<17"/);
  assert.equal(by(checks(good()), 'pyav').ok, true);
});
test('Mongolian speech model is checked only with --lang mn; its fix runs setup_mn_asr.sh', () => {
  assert.equal(by(checks(good()), 'mongolian speech model'), undefined);
  const miss = by(checks(good({ lang: 'mn' })), 'mongolian speech model');
  assert.equal(miss.ok, false);
  assert.equal(miss.required, true);
  assert.match(miss.fix, /GOAT_HOME="\/h\/\.goat-editor" bash "\/s\/_shared\/editing\/tools\/setup_mn_asr\.sh"/);
  assert.equal(by(checks(good({ lang: 'mn', files: ['/h/.cache/ct2-whisper-mn/model.bin'] })), 'mongolian speech model').ok, true);
});
test('OpenCV 5 (no CascadeClassifier, the face tracker needs it) fails with the <5 pin', () => {
  const c = by(checks(good({ outs: { [`${VENV_PY} -c import cv2;cv2.CascadeClassifier`]: null } })), 'python module cv2');
  assert.equal(c.ok, false);
  assert.match(c.fix, /"opencv-python-headless<5"/);
  assert.match(by(checks(good({ noFiles: [VENV_PY] })), 'python venv').fix, /"opencv-python-headless<5"/);
});
test('a clean Mac: git and brew come first; no brew is a MISS with the official install line', () => {
  const list = checks(good({ outs: { 'brew --version': null } }));
  assert.deepEqual(list.slice(0, 2).map((c) => c.name), ['git', 'brew']);
  const c = by(list, 'brew');
  assert.equal(c.ok, false);
  assert.equal(c.required, true);
  assert.ok(c.fix.includes('/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"'), c.fix);
  assert.match(c.fix, /password/);
  assert.match(render(list), /^MISS {2}brew /m);
});
test('the macOS git stub (no command line tools) is a MISS with xcode-select --install', () => {
  const c = by(checks(good({ outs: { 'git --version': null } })), 'git');
  assert.equal(c.ok, false);
  assert.equal(c.required, true);
  assert.match(c.fix, /xcode-select --install/);
  // a stub that exits 0 but prints no git version is not a real git either
  assert.equal(by(checks(good({ outs: { 'git --version': 'xcode-select: note: No developer tools were found' } })), 'git').ok, false);
});
test('linux and windows never require brew', () => {
  for (const platform of ['linux', 'win32']) {
    const list = checks(good({ platform, outs: { 'brew --version': null } }));
    assert.equal(by(list, 'brew'), undefined, platform);
  }
  // the fake machine has POSIX paths, so only linux can come out all ok
  assert.deepEqual(checks(good({ platform: 'linux', outs: { 'brew --version': null } })).filter((c) => c.required && !c.ok), []);
});
test('node on a Mac installs with brew install node (node@22 is not linked onto PATH)', () => {
  assert.equal(by(checks(good({ node: '18.0.0' })), 'node').fix, 'brew install node');
});
test('yt-dlp is checked as uvx yt-dlp@latest (uvx keeps the first cached version otherwise)', () => {
  assert.equal(by(checks(good({ outs: { 'uvx yt-dlp@latest --version': null } })), 'yt-dlp').ok, false);
  assert.equal(by(checks(good()), 'yt-dlp').ok, true);
});

// A probe log shows whether git was ever spawned: on a clean Mac /usr/bin/git opens Apple's install dialog.
function gitRun(over) {
  const env = good(over);
  const seen = [];
  const inner = env.run;
  env.run = (cmd, args) => { seen.push(cmd); return inner(cmd, args); };
  return { env, seen };
}

test('darwin + /usr/bin/git + xcode-select failing: MISS git with the install fix, git never spawned', () => {
  const { env, seen } = gitRun({ outs: { 'xcode-select -p': null } });
  env.which = (c) => (c === 'git' ? '/usr/bin/git' : null);
  const c = by(checks(env), 'git');
  assert.equal(c.ok, false);
  assert.ok(c.fix.includes('xcode-select --install'));
  assert.ok(!seen.includes('git'));
});

test('darwin + /usr/bin/git + xcode-select ok: git is probed', () => {
  const { env, seen } = gitRun({ outs: { 'xcode-select -p': '/Library/Developer/CommandLineTools' } });
  env.which = (c) => (c === 'git' ? '/usr/bin/git' : null);
  assert.equal(by(checks(env), 'git').ok, true);
  assert.ok(seen.includes('git'));
});

test('darwin + Homebrew git: probed without asking xcode-select', () => {
  const { env, seen } = gitRun({});
  env.which = (c) => (c === 'git' ? '/opt/homebrew/bin/git' : null);
  assert.equal(by(checks(env), 'git').ok, true);
  assert.ok(seen.includes('git') && !seen.includes('xcode-select'));
});

test('linux with /usr/bin/git: probed as before, xcode-select never asked', () => {
  const { env, seen } = gitRun({ platform: 'linux' });
  env.which = (c) => (c === 'git' ? '/usr/bin/git' : null);
  assert.equal(by(checks(env), 'git').ok, true);
  assert.ok(seen.includes('git') && !seen.includes('xcode-select'));
});
