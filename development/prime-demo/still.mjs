#!/usr/bin/env node
// Compose a simulator screenshot into the 1920x1200 frame as a still, through
// the same compose.mjs pipeline (gradient, device frame, camera crop) as the
// videos. For design reviews before anything is recorded.
//
//   node development/prime-demo/still.mjs --input shot.png --output still.png [--y 230] [--layout preset.json]

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const FFMPEG = process.env.FFMPEG || 'ffmpeg';

function usage(code) {
  console.log(`Compose a simulator screenshot into the Prime 1920x1200 frame.

Usage:
  node development/prime-demo/still.mjs --input <shot.png> --output <still.png> [--y <designPx>] [--layout <preset.json>]

  --input   Simulator screenshot (native portrait, e.g. 1179x2556)
  --output  Composed PNG (1920x1200)
  --y       Camera offset in design px, as in camera.json (default 0)
  --layout  Compose preset (default presets/prime-393x852.json)`);
  process.exit(code);
}

function parseArgs(argv) {
  const options = { y: 0 };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    const next = () => {
      const value = argv[i + 1];
      if (value === undefined) {
        throw new Error(`${arg} needs a value`);
      }
      i += 1;
      return value;
    };
    if (arg === '--help' || arg === '-h') usage(0);
    else if (arg === '--input') options.input = next();
    else if (arg === '--output') options.output = next();
    else if (arg === '--layout') options.layout = next();
    else if (arg === '--y') options.y = Number(next());
    else throw new Error(`Unknown argument: ${arg}`);
  }
  if (!options.input || !options.output) usage(1);
  if (!Number.isFinite(options.y) || options.y < 0) {
    throw new Error('--y must be a number >= 0');
  }
  return options;
}

function run(command, args) {
  const result = spawnSync(command, args, {
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  if (result.status !== 0) {
    throw new Error(
      `${path.basename(command)} failed (${result.status}): ${String(
        result.stderr || result.stdout,
      ).slice(-2000)}`,
    );
  }
}

function main() {
  const options = parseArgs(process.argv.slice(2));
  const input = path.resolve(options.input);
  const output = path.resolve(options.output);
  if (!fs.existsSync(input)) {
    throw new Error(`Input not found: ${input}`);
  }
  const work = fs.mkdtempSync(path.join(os.tmpdir(), 'prime-still-'));
  try {
    const clip = path.join(work, 'still.mp4');
    run(FFMPEG, [
      '-v',
      'error',
      '-loop',
      '1',
      '-i',
      input,
      '-t',
      '1',
      '-r',
      '30',
      // simctl recordVideo writes 1178x2556 for a 1179x2556 screen.
      '-vf',
      'crop=trunc(iw/2)*2:trunc(ih/2)*2:0:0',
      '-c:v',
      'libx264',
      '-crf',
      '8',
      '-pix_fmt',
      'yuv420p',
      clip,
    ]);
    const camera = path.join(work, 'camera.json');
    fs.writeFileSync(camera, JSON.stringify([{ at: 0, y: options.y }]));
    const args = [
      path.join(SCRIPT_DIR, 'compose.mjs'),
      '--input',
      clip,
      '--output',
      path.join(work, 'composed.mp4'),
      '--start',
      '0',
      '--end',
      '0.9',
      '--hold',
      '0',
      '--camera',
      camera,
      '--poster',
      output,
    ];
    if (options.layout) {
      args.push('--layout', path.resolve(options.layout));
    }
    fs.mkdirSync(path.dirname(output), { recursive: true });
    run(process.execPath, args);
    console.log(output);
  } finally {
    fs.rmSync(work, { recursive: true, force: true });
  }
}

try {
  main();
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
}
