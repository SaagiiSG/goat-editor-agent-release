// Checks every tool the editor needs and prints the command that installs each missing one.
// CLI: node <skill>/00-setup/doctor.mjs [--lang mn]   (exit 1 if a required tool is missing; warnings never fail it)
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, realpathSync } from 'node:fs';
import { homedir } from 'node:os';
import { delimiter, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HF_VERSION = '0.7.109';
const REA_SPEC = 'rea-video[ocr] @ git+https://github.com/JuneYaooo/rea-video@86486c6';
// faster-whisper 1.2.1 crashes on PyAV 19 (av.open() lost metadata_errors); 16.1.0 works and has a py3.12 wheel
const AV_PIN = '"av<17"';
// OpenCV 5 dropped CascadeClassifier, which tools/track_face.py uses
const CV_PIN = '"opencv-python-headless<5"';
const PY_PKGS = `--only-binary av numpy pillow ${CV_PIN} faster-whisper certifi ${AV_PIN}`;
const MODULES = [['numpy', 'numpy'], ['PIL', 'pillow'], ['cv2', CV_PIN, 'cv2.CascadeClassifier'], ['faster_whisper', 'faster-whisper']];
const SSL_PROBE = "import urllib.request;urllib.request.urlopen('https://huggingface.co',timeout=8)";

// Pure: all probing goes through env (platform, home, userHome, nodeVersion, env, run, exists, ls, lang, skillDir).
export function checks(env) {
  const { platform: p, home, userHome } = env;
  const win = p === 'win32';
  const pick = (m) => m[p] ?? m.linux;
  const q = (s) => `"${s}"`;
  const venvPy = join(home, 'venv', win ? 'Scripts/python.exe' : 'bin/python');
  const hf = join(home, 'kit', 'node_modules', '.bin', win ? 'hyperframes.cmd' : 'hyperframes');
  const rea = join(home, 'bin', win ? 'rea-video.exe' : 'rea-video');
  const out = [];
  const add = (name, ok, o = {}) => out.push({ name, ok, required: o.required ?? true, have: ok ? (o.okHave ?? 'yes') : o.have ?? 'none', need: o.need ?? 'installed', fix: ok ? '' : o.fix ?? '' });
  const run = (...a) => env.run(a[0], a.slice(1));

  // git first: on a clean Mac /usr/bin/git is a stub until the command line tools exist, and Homebrew's installer needs a real git.
  // Without the tools, /usr/bin/git opens Apple's install window when run, so ask xcode-select first and never spawn it.
  const stub = p === 'darwin' && env.which?.('git') === '/usr/bin/git' && !run('xcode-select', '-p').ok;
  const git = stub ? { ok: false, out: '' } : run('git', '--version');
  add('git', git.ok && /git version \d/.test(git.out), { okHave: /git version (\S+)/.exec(git.out)?.[1],
    fix: pick({ darwin: 'xcode-select --install (a window opens: the buyer clicks Install and waits until it says done)', linux: 'sudo apt install git', win32: 'winget install Git.Git' }) });
  if (p === 'darwin') {
    const brew = run('brew', '--version');
    add('brew', brew.ok, { okHave: /Homebrew (\S+)/.exec(brew.out)?.[1],
      fix: 'the buyer runs this in Terminal themselves, because it asks for their Mac password: /bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)" then the "Next steps" lines it prints, then restart Claude Code' });
  }

  const ff = run('ffmpeg', '-version');
  add('ffmpeg', ff.ok, { okHave: /version (\S+)/.exec(ff.out)?.[1],
    fix: pick({ darwin: 'brew install ffmpeg', linux: 'sudo apt install ffmpeg', win32: 'winget install Gyan.FFmpeg' }) });
  add('ffprobe', run('ffprobe', '-version').ok, { fix: 'ffprobe comes with ffmpeg: install ffmpeg (see above)' });

  const major = Number(env.nodeVersion.split('.')[0]);
  add('node', major >= 22, { have: env.nodeVersion, okHave: env.nodeVersion, need: '22',
    fix: pick({ darwin: 'brew install node', linux: 'install Node 22 from https://nodejs.org (or: nvm install 22)', win32: 'winget install OpenJS.NodeJS.LTS' }) });

  const uv = run('uv', '--version');
  add('uv', uv.ok, { okHave: /uv (\S+)/.exec(uv.out)?.[1],
    fix: pick({ darwin: 'brew install uv', linux: 'curl -LsSf https://astral.sh/uv/install.sh | sh', win32: 'powershell -c "irm https://astral.sh/uv/install.ps1 | iex"' }) });

  // 3.12 has wheels for every dependency; uv fetches its own Python, so the buyer needs none installed.
  const venvFix = `uv venv --python 3.12 ${q(join(home, 'venv'))} && uv pip install --python ${q(venvPy)} ${PY_PKGS}`;
  const hasVenv = env.exists(venvPy);
  const pv = hasVenv ? run(venvPy, '--version') : { ok: false, out: '' };
  const pyVer = /(\d+)\.(\d+)/.exec(pv.out);
  const pyOk = pv.ok && pyVer && (Number(pyVer[1]) > 3 || Number(pyVer[2]) >= 10);
  add('python venv', !!pyOk, { okHave: pyOk ? `Python ${pyVer[0]}` : '', need: 'Python 3.10+ in ' + join(home, 'venv'), fix: venvFix });
  for (const [mod, pkg, also] of MODULES) {
    const ok = hasVenv && run(venvPy, '-c', `import ${mod}${also ? ';' + also : ''}`).ok;
    add(`python module ${mod}`, ok, { fix: `uv pip install --python ${q(venvPy)} ${pkg}` });
  }
  const av = hasVenv ? run(venvPy, '-c', 'import av;print(av.__version__)') : { ok: false, out: '' };
  const avHave = /\d+\.\d+(\.\d+)?/.exec(av.out)?.[0];
  add('pyav', av.ok && Number(avHave?.split('.')[0]) < 17, { have: avHave ?? 'none', okHave: avHave, need: 'PyAV below 17',
    fix: `uv pip install --python ${q(venvPy)} --only-binary av ${AV_PIN}` });

  const hv = env.exists(hf) ? run(hf, '--version') : { ok: false, out: '' };
  const hfHave = /\d+\.\d+\.\d+/.exec(hv.out)?.[0];
  add('hyperframes', hfHave === HF_VERSION, { have: hfHave ?? 'none', okHave: hfHave, need: HF_VERSION,
    fix: `npm i --prefix ${q(join(home, 'kit'))} hyperframes@${HF_VERSION}` });

  const bp = env.env.HYPERFRAMES_BROWSER_PATH;
  const cacheDir = join(userHome, '.cache', 'hyperframes', 'chrome');
  const chromium = (bp && env.exists(bp)) || (env.exists(cacheDir) && env.ls(cacheDir).length > 0);
  add('chromium for hyperframes', !!chromium, { need: 'HYPERFRAMES_BROWSER_PATH or ~/.cache/hyperframes/chrome',
    fix: `${q(hf)} browser ensure` });

  // shortcut: rea-video can't print its commit, so presence of the binary is the check; upgrade if a bad build ever shows up.
  const reaInstall = win
    ? `$env:UV_TOOL_DIR=${q(join(home, 'uv-tools'))}; $env:UV_TOOL_BIN_DIR=${q(join(home, 'bin'))}; uv tool install ${q(REA_SPEC)}`
    : `UV_TOOL_DIR=${q(join(home, 'uv-tools'))} UV_TOOL_BIN_DIR=${q(join(home, 'bin'))} uv tool install ${q(REA_SPEC)}`;
  add('rea-video', env.exists(rea), { need: 'commit 86486c6', fix: reaInstall });

  // Only for Mongolian reels: the fine-tuned speech model, built once into the GOAT venv's own packages.
  // shortcut: the setup script is bash with the POSIX venv layout, so Windows needs WSL; upgrade when a Windows buyer edits in Mongolian
  if (env.lang === 'mn') {
    add('mongolian speech model', env.exists(join(userHome, '.cache', 'ct2-whisper-mn', 'model.bin')),
      { need: '~/.cache/ct2-whisper-mn (about 6 GB download, 1.5 GB kept)',
        fix: `GOAT_HOME=${q(home)} bash ${q(join(env.skillDir, '_shared', 'editing', 'tools', 'setup_mn_asr.sh'))}` });
  }

  // Warnings: the run works without these, but looks or fails worse.
  const z = ff.ok ? run('ffmpeg', '-filters') : { ok: false, out: '' };
  add('ffmpeg zscale', /\bzscale\b/.test(z.out), { required: false, have: 'missing', need: 'zscale filter',
    fix: 'iPhone HDR clips will look flat; only an ffmpeg build that includes zscale (libzimg) fixes it' });
  if (hasVenv) {
    const ssl = run(venvPy, '-c', SSL_PROBE);
    const set = win ? `$env:SSL_CERT_FILE = (& ${q(venvPy)} -m certifi)` : `export SSL_CERT_FILE="$(${q(venvPy)} -m certifi)"`;
    add('python ssl', ssl.ok, { required: false, have: 'cannot verify certificates', need: 'verified HTTPS', fix: `rea-video's model downloads would fail. Set it before running rea-video: ${set}` });
  }
  // @latest: plain uvx keeps the first version it cached forever, and old yt-dlp breaks as the sites change
  const yt = run('uvx', 'yt-dlp@latest', '--version');
  add('yt-dlp', yt.ok, { required: false, have: 'cannot run', okHave: yt.out.trim(), need: 'uvx yt-dlp@latest', fix: 'reference downloads will fail; check that uv works and you are online: uvx yt-dlp@latest --version' });
  return out;
}

export function render(list) {
  return list.map((c) => {
    if (c.ok) return `ok    ${c.name}${c.have && c.have !== 'yes' ? ' ' + c.have : ''}`;
    if (!c.required) return `warn  ${c.name === 'ffmpeg zscale' ? 'ffmpeg has no zscale' : c.name}: ${c.fix}`;
    return `MISS  ${c.name} (need ${c.need}, have ${c.have})\n  fix: ${c.fix}`;
  }).join('\n');
}

export function realEnv() {
  const userHome = homedir();
  return {
    platform: process.platform, userHome, nodeVersion: process.versions.node, env: process.env,
    home: process.env.GOAT_HOME || join(userHome, '.goat-editor'),
    skillDir: dirname(dirname(fileURLToPath(import.meta.url))),
    run: (cmd, args) => { const r = spawnSync(cmd, args, { encoding: 'utf8', timeout: 20000, shell: process.platform === 'win32' && /\.cmd$/.test(cmd) }); return { ok: r.status === 0, out: `${r.stdout ?? ''}${r.stderr ?? ''}` }; },
    exists: existsSync,
    which: (cmd) => (process.env.PATH || '').split(delimiter).map((d) => join(d, cmd)).find((f) => existsSync(f)) ?? null,
    ls: (d) => { try { return readdirSync(d); } catch { return []; } },
  };
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const i = process.argv.indexOf('--lang');
  const list = checks({ ...realEnv(), lang: i > 0 ? process.argv[i + 1] : 'en' });
  console.log(render(list));
  process.exit(list.some((c) => c.required && !c.ok) ? 1 : 0);
}
