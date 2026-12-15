#!/usr/bin/env node
// cspell:words hyperframes HYPERFRAMES GSAP GOOKO
// The HyperFrames side of the Prime benefit videos: each video is a folder
// hyperframes/<feature-id>/ with its capture steps (capture.sh) and its
// timeline (index.html); this file runs everything around them.
//
//   node development/prime-demo/hyperframes/_shared/hf.mjs <command> <feature-id> [options]
//   (also: node development/prime-demo/demo.mjs hf <command> <feature-id> ...)
//
// Commands:
//   new <id>                      a video folder from _shared/template
//   capture <id>                  stills + assets/layout.js from the simulator
//   sync <id>                     lib/ (this folder's runtime + GSAP) into it
//   check <id>                    hyperframes check
//   snapshot <id> --at 1,2.5      stills of the composition at those seconds
//   render <id> [--out <mp4>]     master.mp4 under $PRIME_DEMO_HOME/output/hyperframes/<id>/<time>/
//   export <id> [--master <mp4>]  upload version (demo.mjs export, CRF 23) of the latest master
//   final <id> --date YYYYMMDD --poster-frame N [--delivery <dir>]
//                                 final/: video and poster named as the app names them, and a zip of
//                                 the video alone for the CDN (the poster ships in the app)
import { execFileSync, spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SHARED = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.dirname(SHARED);
const PRIME_DEMO = path.dirname(ROOT);
const REPO = path.resolve(PRIME_DEMO, '../..');
const HOME =
  process.env.PRIME_DEMO_HOME ??
  path.join(process.env.HOME ?? '', '.prime-demo');
const INTRO_UTILS = path.join(
  REPO,
  'packages/kit/src/views/Prime/pages/PrimeFeatures/primeFeatureIntroUtils.ts',
);
// What each video loads from lib/ (see _shared/template/index.html).
const RUNTIME = ['stage.css', 'stage.js', 'motion.js', 'taps.js', 'beam.js'];
const GSAP = path.join(ROOT, 'node_modules/gsap/dist/gsap.min.js');
const HYPERFRAMES = path.join(ROOT, 'node_modules/.bin/hyperframes');
const HF_ENV = {
  ...process.env,
  HYPERFRAMES_NO_TELEMETRY: '1',
  DO_NOT_TRACK: '1',
  HYPERFRAMES_SKIP_SKILLS: '1',
  HYPERFRAMES_NO_UPDATE_CHECK: '1',
};

const fail = (message) => {
  console.error(`hf.mjs: ${message}`);
  process.exit(1);
};

function parse(argv) {
  const [command, id, ...rest] = argv;
  const options = {};
  for (let i = 0; i < rest.length; i += 1) {
    if (!rest[i].startsWith('--')) fail(`unexpected argument ${rest[i]}`);
    options[rest[i].slice(2)] = rest[i + 1];
    i += 1;
  }
  return { command, id, options };
}

function videoDir(id, { mustExist = true } = {}) {
  if (!id || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id)) {
    fail(`feature id must be kebab-case, got ${JSON.stringify(id)}`);
  }
  const dir = path.join(ROOT, id);
  if (mustExist && !fs.existsSync(path.join(dir, 'index.html'))) {
    fail(`${dir} has no index.html (hf.mjs new ${id})`);
  }
  return dir;
}

const run = (bin, args, cwd, env = HF_ENV) => {
  const result = spawnSync(bin, args, { cwd, env, stdio: 'inherit' });
  if (result.status !== 0)
    fail(`${path.basename(bin)} exited ${result.status}`);
};
const stamp = () => new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
const latestDir = (dir) => {
  const names = fs.existsSync(dir)
    ? fs
        .readdirSync(dir)
        .filter((n) => /^\d{4}-/.test(n))
        .toSorted()
    : [];
  return names.length ? path.join(dir, names.at(-1)) : undefined;
};
const sha256 = (file) =>
  crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');

// lib/ is generated (git-ignored): the shared runtime and GSAP inside the
// video's own folder, because HyperFrames leaves out scripts from outside the
// project it renders. One install, in hyperframes/node_modules.
function sync(id) {
  const dir = videoDir(id);
  if (!fs.existsSync(GSAP)) {
    fail(`no ${GSAP}; run: cd ${ROOT} && npm ci --ignore-scripts`);
  }
  const lib = path.join(dir, 'lib');
  fs.mkdirSync(lib, { recursive: true });
  for (const name of RUNTIME) {
    fs.copyFileSync(path.join(SHARED, name), path.join(lib, name));
  }
  fs.copyFileSync(GSAP, path.join(lib, 'gsap.min.js'));
  fs.copyFileSync(
    path.join(SHARED, 'hyperframes.json'),
    path.join(dir, 'hyperframes.json'),
  );
  return dir;
}

function scaffold(id) {
  const dir = videoDir(id, { mustExist: false });
  if (fs.existsSync(dir)) fail(`${dir} exists`);
  fs.mkdirSync(dir);
  for (const name of ['capture.sh', 'index.html']) {
    const text = fs
      .readFileSync(path.join(SHARED, 'template', name), 'utf8')
      .replaceAll('__FEATURE_ID__', id);
    fs.writeFileSync(path.join(dir, name), text, {
      mode: name.endsWith('.sh') ? 0o755 : 0o644,
    });
  }
  console.log(`${dir}
Next (development/prime-demo/HYPERFRAMES.md):
  1. scene: apps/mobile/prime-demo/scenes/<scene>/ with testIDs, added to scenes/registry.ts
  2. fixture: development/prime-demo/features/${id}/fixture.json (real API replies, dated)
  3. capture.sh steps, then: hf.mjs capture ${id}
  4. index.html beats, then: hf.mjs snapshot ${id} --at ... / hf.mjs render ${id}`);
}

function capture(id) {
  const dir = videoDir(id);
  const env = { ...process.env };
  env.PRIME_DEMO_METRO_PORT ??= String(
    Number(process.env.GOOKO_PORT ?? 8080) + 1,
  );
  env.PRIME_DEMO_FIXTURE_PORT ??= String(
    Number(process.env.GOOKO_PORT ?? 4735) + 2,
  );
  if (!env.PRIME_DEMO_UDID) {
    const saved = path.join(HOME, 'output/.environment.json');
    env.PRIME_DEMO_UDID = fs.existsSync(saved)
      ? JSON.parse(fs.readFileSync(saved, 'utf8')).udid
      : undefined;
    if (!env.PRIME_DEMO_UDID)
      fail('set PRIME_DEMO_UDID (or run demo.mjs setup)');
  }
  run('bash', [path.join(dir, 'capture.sh')], dir, env);
}

function render(id, options) {
  const dir = sync(id);
  const out =
    options.out ??
    path.join(HOME, 'output/hyperframes', id, stamp(), 'master.mp4');
  fs.mkdirSync(path.dirname(out), { recursive: true });
  run(
    HYPERFRAMES,
    ['render', '--fps', '30', '--quality', 'delivery', '-o', out],
    dir,
  );
  console.log(out);
}

function exportLatest(id, options) {
  const master =
    options.master ??
    path.join(
      latestDir(path.join(HOME, 'output/hyperframes', id)) ?? '',
      'master.mp4',
    );
  if (!fs.existsSync(master))
    fail(`no master at ${master} (hf.mjs render ${id})`);
  run(
    'node',
    [path.join(PRIME_DEMO, 'demo.mjs'), 'export', master, '--crf', '23'],
    REPO,
    process.env,
  );
}

function final(id, options) {
  const date = options.date;
  const frame = Number(options['poster-frame']);
  if (!/^\d{8}$/.test(date ?? ''))
    fail("--date YYYYMMDD (the master's render date)");
  if (!Number.isInteger(frame) || frame < 0) {
    fail(
      '--poster-frame N: a frame where the result is complete, away from cross-fades',
    );
  }
  const outDir = path.join(HOME, 'output/hyperframes', id);
  const delivery =
    options.delivery ??
    latestDir(path.join(latestDir(outDir) ?? '', 'deliveries'));
  const source = path.join(delivery ?? '', 'video.mp4');
  if (!fs.existsSync(source))
    fail(`no upload version at ${source} (hf.mjs export ${id})`);
  // The names the app builds (primeFeatureIntroUtils.ts).
  const video = `prime-feature-${id}-${date}.mp4`;
  const poster = `${id.replaceAll('-', '_')}_poster.png`;
  const utils = fs.readFileSync(INTRO_UTILS, 'utf8');
  for (const name of [`prime-feature-${id}-`, poster]) {
    if (!utils.includes(name)) {
      console.warn(
        `warning: primeFeatureIntroUtils.ts has no "${name}"; check the name the app uses`,
      );
    }
  }
  const finalDir = path.join(outDir, 'final');
  fs.mkdirSync(finalDir, { recursive: true });
  fs.copyFileSync(source, path.join(finalDir, video));
  run(
    'ffmpeg',
    [
      '-v',
      'error',
      '-y',
      '-i',
      source,
      '-an',
      '-vf',
      `select=eq(n\\,${frame})`,
      '-frames:v',
      '1',
      '-fps_mode',
      'passthrough',
      path.join(finalDir, poster),
    ],
    finalDir,
    process.env,
  );
  const zip = `prime-${id}-${date}.zip`;
  fs.rmSync(path.join(finalDir, zip), { force: true });
  // Only the video goes to the CDN; the poster ships in the app's assets.
  run('zip', ['-X', '-j', '-q', zip, video], finalDir, process.env);
  for (const name of [video, poster, zip]) {
    const file = path.join(finalDir, name);
    console.log(
      `${file}\n  ${fs.statSync(file).size} bytes  sha256 ${sha256(file)}`,
    );
  }
  console.log(
    execFileSync(
      'ffprobe',
      [
        '-v',
        'error',
        '-show_entries',
        'stream=codec_name,profile,level,width,height,pix_fmt,color_range,color_space,color_transfer,color_primaries,r_frame_rate,nb_frames:format=duration,size,bit_rate',
        '-of',
        'compact=p=0',
        path.join(finalDir, video),
      ],
      { encoding: 'utf8' },
    ),
  );
}

const { command, id, options } = parse(process.argv.slice(2));
const passthrough = Object.entries(options).flatMap(([k, v]) => [`--${k}`, v]);
switch (command) {
  case 'new':
    scaffold(id);
    break;
  case 'capture':
    capture(id);
    break;
  case 'sync':
    console.log(sync(id));
    break;
  case 'check':
    run(
      HYPERFRAMES,
      [
        'check',
        '--no-contrast',
        '--no-craft',
        '--samples',
        '4',
        '--budget',
        '240s',
      ],
      sync(id),
    );
    break;
  case 'snapshot':
    run(HYPERFRAMES, ['snapshot', '--no-end', ...passthrough], sync(id));
    break;
  case 'render':
    render(id, options);
    break;
  case 'export':
    exportLatest(id, options);
    break;
  case 'final':
    final(id, options);
    break;
  default:
    fail(
      'usage: hf.mjs new|capture|sync|check|snapshot|render|export|final <feature-id> [options]',
    );
}
