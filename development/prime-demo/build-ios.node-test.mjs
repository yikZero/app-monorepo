/* cspell:ignore xcodebuild iphonesimulator codesign */
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const SCRIPT_SOURCE = fileURLToPath(new URL('./build-ios.sh', import.meta.url));

function writeExecutable(filePath, script) {
  fs.writeFileSync(filePath, script);
  fs.chmodSync(filePath, 0o755);
}

// A throwaway repo with the files build-ios.sh touches. The pod wrapper and
// the signing helper are JS stand-ins; xcodebuild is a PATH stand-in that
// creates the .app. No CocoaPods, Xcode or codesign runs.
function seedRepo(t, { podsFail = false, xcodeFail = false } = {}) {
  const repo = fs.mkdtempSync(path.join(os.tmpdir(), 'prime-build-ios-'));
  t.after(() => fs.rmSync(repo, { recursive: true, force: true }));
  const mobile = path.join(repo, 'apps/mobile');
  const ios = path.join(mobile, 'ios');
  const demoDir = path.join(repo, 'development/prime-demo');
  const binDir = path.join(repo, '.stub-bin');
  const logDir = path.join(repo, '.stub-logs');
  for (const dir of [
    path.join(mobile, 'scripts'),
    ios,
    demoDir,
    binDir,
    logDir,
  ]) {
    fs.mkdirSync(dir, { recursive: true });
  }
  fs.copyFileSync(SCRIPT_SOURCE, path.join(demoDir, 'build-ios.sh'));
  fs.writeFileSync(path.join(ios, 'Podfile.lock'), 'PODS: []\n');

  fs.writeFileSync(
    path.join(mobile, 'scripts/build-mobile-dev-shell.js'),
    `const fs = require('fs');
const path = require('path');
fs.appendFileSync(${JSON.stringify(path.join(logDir, 'pods.log'))}, process.argv.slice(2).join(' ') + '\\n');
if (${podsFail}) process.exit(7);
fs.mkdirSync(path.join(__dirname, '../ios/OneKeyWallet.xcworkspace'), { recursive: true });
`,
  );
  fs.writeFileSync(
    path.join(mobile, 'scripts/ios-simulator-signing.js'),
    `module.exports = {
  signAndVerifyIosSimulatorApp(dir) {
    require('fs').appendFileSync(${JSON.stringify(path.join(logDir, 'sign.log'))}, dir + '\\n');
    return { resigned: false };
  },
};
`,
  );
  writeExecutable(
    path.join(binDir, 'xcodebuild'),
    `#!/bin/sh
if [ "$1" = "-version" ]; then echo "Xcode stub"; exit 0; fi
echo "$@" >> ${JSON.stringify(path.join(logDir, 'xcodebuild.log'))}
echo "ENABLE_NATIVE_BACKGROUND_THREAD=$ENABLE_NATIVE_BACKGROUND_THREAD" >> ${JSON.stringify(path.join(logDir, 'xcodebuild.log'))}
${xcodeFail ? 'exit 9' : ''}
derived=""
while [ "$#" -gt 0 ]; do
  if [ "$1" = "-derivedDataPath" ]; then derived=$2; fi
  shift
done
mkdir -p "$derived/Build/Products/Debug-iphonesimulator/OneKeyWallet.app"
echo binary > "$derived/Build/Products/Debug-iphonesimulator/OneKeyWallet.app/OneKeyWallet"
`,
  );
  return {
    repo,
    script: path.join(demoDir, 'build-ios.sh'),
    home: path.join(repo, 'home'),
    derived: path.join(repo, 'derived'),
    logDir,
    env: {
      ...process.env,
      PATH: `${binDir}:${process.env.PATH}`,
      PRIME_DEMO_HOME: path.join(repo, 'home'),
      PRIME_DEMO_DERIVED_DATA: path.join(repo, 'derived'),
    },
  };
}

function run(ctx, args = []) {
  return spawnSync('sh', [ctx.script, ...args], {
    cwd: ctx.repo,
    env: ctx.env,
    encoding: 'utf8',
  });
}

function readLog(ctx, name) {
  const file = path.join(ctx.logDir, name);
  return fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
}

test('usage lists --skip-pods and the data env vars', (t) => {
  const ctx = seedRepo(t);
  const result = run(ctx, ['--help']);
  assert.equal(result.status, 0);
  assert.match(result.stderr, /--skip-pods/);
  assert.match(result.stderr, /PRIME_DEMO_HOME/);
});

test('installs pods with the repo wrapper, builds plain Debug, signs and writes a receipt', (t) => {
  const ctx = seedRepo(t);
  const result = run(ctx);
  assert.equal(result.status, 0, result.stderr + result.stdout);
  assert.equal(readLog(ctx, 'pods.log').trim(), 'install-pods');
  const xcode = readLog(ctx, 'xcodebuild.log');
  assert.match(xcode, /-configuration Debug/);
  assert.match(xcode, /generic\/platform=iOS Simulator/);
  assert.match(xcode, /ENABLE_NATIVE_BACKGROUND_THREAD=false/);
  assert.doesNotMatch(xcode, /ONEKEY_DEV_SHELL/);
  assert.match(readLog(ctx, 'sign.log'), /OneKeyWallet\.app/);
  const app = path.join(ctx.home, 'native/OneKeyWallet.app');
  assert.ok(fs.existsSync(path.join(app, 'OneKeyWallet')));
  const receipt = JSON.parse(
    fs.readFileSync(path.join(ctx.home, 'native/build.json'), 'utf8'),
  );
  assert.equal(receipt.appPath, app);
  assert.match(receipt.podfileLockSha256, /^[0-9a-f]{64}$/);
});

test('--skip-pods does not run the pod wrapper', (t) => {
  const ctx = seedRepo(t);
  fs.mkdirSync(
    path.join(ctx.repo, 'apps/mobile/ios/OneKeyWallet.xcworkspace'),
    { recursive: true },
  );
  const result = run(ctx, ['--skip-pods']);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(readLog(ctx, 'pods.log'), '');
  assert.match(readLog(ctx, 'xcodebuild.log'), /-scheme OneKeyWallet/);
});

test('failed pod install stops before xcodebuild', (t) => {
  const ctx = seedRepo(t, { podsFail: true });
  const result = run(ctx);
  assert.notEqual(result.status, 0);
  assert.equal(readLog(ctx, 'xcodebuild.log'), '');
  assert.ok(!fs.existsSync(path.join(ctx.home, 'native/OneKeyWallet.app')));
});

test('failed build keeps the previous app in place', (t) => {
  const ctx = seedRepo(t, { xcodeFail: true });
  const previous = path.join(ctx.home, 'native/OneKeyWallet.app');
  fs.mkdirSync(previous, { recursive: true });
  fs.writeFileSync(path.join(previous, 'marker'), 'old');
  const result = run(ctx);
  assert.notEqual(result.status, 0);
  assert.equal(fs.readFileSync(path.join(previous, 'marker'), 'utf8'), 'old');
});

test('unknown argument exits 2 without building', (t) => {
  const ctx = seedRepo(t);
  const result = run(ctx, ['--bogus']);
  assert.equal(result.status, 2);
  assert.equal(readLog(ctx, 'pods.log'), '');
});
