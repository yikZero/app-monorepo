#!/bin/sh
# Build and ad-hoc sign the Prime demo iOS Simulator Debug .app.
#
# Uses the repository's own Podfile.lock through the app's pod wrapper
# (apps/mobile/scripts/build-mobile-dev-shell.js install-pods, which restores
# equivalent project.pbxproj rewrites), then a plain Debug simulator build
# (no ONEKEY_DEV_SHELL, no embedded dev vendor). The .app loads JS from the
# demo Metro whose address is passed at launch (-RCT_jsLocation).
#
# Output: $PRIME_DEMO_HOME/native/OneKeyWallet.app plus build.json receipt.
# DerivedData: $PRIME_DEMO_DERIVED_DATA (default ~/Library/Caches/onekey-prime-demo/native-build).
# Does not boot a simulator or run doctor/setup.
set -eu

SCRIPT_DIR=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
REPO_ROOT=$(CDPATH= cd -- "$SCRIPT_DIR/../.." && pwd)
HOME_DIR=${PRIME_DEMO_HOME:-$SCRIPT_DIR}
IOS_DIR="$REPO_ROOT/apps/mobile/ios"
WORKSPACE="$IOS_DIR/OneKeyWallet.xcworkspace"
IOS_LOCK="$IOS_DIR/Podfile.lock"
DERIVED=${PRIME_DEMO_DERIVED_DATA:-$HOME/Library/Caches/onekey-prime-demo/native-build}
case "$HOME_DIR" in /*) ;; *) HOME_DIR="$PWD/$HOME_DIR" ;; esac
case "$DERIVED" in /*) ;; *) DERIVED="$PWD/$DERIVED" ;; esac
APP_SRC="$DERIVED/Build/Products/Debug-iphonesimulator/OneKeyWallet.app"
APP_DEST="$HOME_DIR/native/OneKeyWallet.app"
SKIP_PODS=0

usage() {
  echo "Usage: sh development/prime-demo/build-ios.sh [--skip-pods]" >&2
  echo "Env: PRIME_DEMO_HOME (output root), PRIME_DEMO_DERIVED_DATA (Xcode DerivedData)" >&2
}

while [ "$#" -gt 0 ]; do
  case "$1" in
    --skip-pods)
      SKIP_PODS=1
      shift
      ;;
    --install-pods)
      # Compatibility alias; pods are installed unless --skip-pods.
      shift
      ;;
    --udid)
      # Compatibility: the build targets generic iOS Simulator, no UDID needed.
      if [ "$#" -lt 2 ]; then
        usage
        exit 2
      fi
      shift 2
      ;;
    --help|-h)
      usage
      exit 0
      ;;
    *)
      echo "Unknown argument: $1" >&2
      usage
      exit 2
      ;;
  esac
done

if [ ! -f "$IOS_LOCK" ]; then
  echo "Tracked Podfile.lock missing: $IOS_LOCK" >&2
  exit 1
fi

if [ "$SKIP_PODS" = 0 ]; then
  (
    CDPATH= cd -- "$REPO_ROOT/apps/mobile"
    LANG=${LANG:-en_US.UTF-8} node scripts/build-mobile-dev-shell.js install-pods
  )
fi

if [ ! -d "$WORKSPACE" ]; then
  echo "Xcode workspace not found: $WORKSPACE (run without --skip-pods)" >&2
  exit 1
fi

mkdir -p "$DERIVED"

(
  CDPATH= cd -- "$IOS_DIR"
  # ENABLE_NATIVE_BACKGROUND_THREAD must be a build setting (below): the
  # project sets it to true, which overrides the environment.
  SENTRY_DISABLE_AUTO_UPLOAD=true ONEKEY_DEV_VENDOR=false ONEKEY_DEV_SHELL=false \
    xcodebuild \
    -workspace OneKeyWallet.xcworkspace \
    -scheme OneKeyWallet \
    -configuration Debug \
    -sdk iphonesimulator \
    -destination 'generic/platform=iOS Simulator' \
    -derivedDataPath "$DERIVED" \
    ENABLE_NATIVE_BACKGROUND_THREAD=false \
    ARCHS=arm64 \
    ONLY_ACTIVE_ARCH=YES \
    CODE_SIGNING_ALLOWED=YES \
    CODE_SIGN_IDENTITY=-
)

if [ ! -d "$APP_SRC" ]; then
  echo "Build did not produce $APP_SRC" >&2
  exit 1
fi

# Same repair the dev shell uses: deep signing can skip unsigned vendor
# frameworks (GPChannelSDKCore), which then fail to load on launch.
node -e '
  const { signAndVerifyIosSimulatorApp } = require(process.argv[1]);
  const r = signAndVerifyIosSimulatorApp(process.argv[2]);
  console.log(`codesign verified (resigned=${r.resigned})`);
' "$REPO_ROOT/apps/mobile/scripts/ios-simulator-signing.js" "$APP_SRC"

PARTIAL="$APP_DEST.partial"
rm -rf "$PARTIAL"
mkdir -p "$(dirname "$APP_DEST")"
cp -R "$APP_SRC" "$PARTIAL"
rm -rf "$APP_DEST"
mv "$PARTIAL" "$APP_DEST"

node -e '
  const fs = require("fs");
  const crypto = require("crypto");
  const { execFileSync } = require("child_process");
  const [repo, lock, app, out] = process.argv.slice(1);
  const sh = (c, a, o) => { try { return execFileSync(c, a, { encoding: "utf8", ...o }).trim(); } catch { return null; } };
  const receipt = {
    builtAt: new Date().toISOString(),
    appPath: app,
    gitHead: sh("git", ["rev-parse", "HEAD"], { cwd: repo }),
    podfileLockSha256: crypto.createHash("sha256").update(fs.readFileSync(lock)).digest("hex"),
    xcode: sh("xcodebuild", ["-version"]),
    configuration: "Debug-iphonesimulator arm64, ENABLE_NATIVE_BACKGROUND_THREAD=false, no ONEKEY_DEV_SHELL",
  };
  fs.writeFileSync(out, JSON.stringify(receipt, null, 2) + "\n");
' "$REPO_ROOT" "$IOS_LOCK" "$APP_DEST" "$(dirname "$APP_DEST")/build.json"

echo "built $APP_DEST"
