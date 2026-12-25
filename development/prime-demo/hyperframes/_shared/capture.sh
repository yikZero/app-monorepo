# Shared part of every video's capture.sh (sourced, not run): the demo app on
# the dedicated simulator with the video's fixture, and the helpers its steps
# use. A video's capture.sh is only its steps:
#
#   source "$(dirname "$0")/../_shared/capture.sh"
#   capture_start <feature-id> '<JS that edits `fixture`>' [launch args...]
#   shot 1-home
#   press "$(center 1-home id=some-test-id)"
#   ...
#   measure ids "$WORK" "$OUT" some-prefix
#
# Needs PRIME_DEMO_UDID, PRIME_DEMO_METRO_PORT and PRIME_DEMO_FIXTURE_PORT
# (hf.mjs capture fills them from the environment and the setup file). Both
# ports must be free: only one capture or recording can use the simulator.
set -euo pipefail

SHARED="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO="$(cd "$SHARED/../../../.." && pwd)"
UDID="${PRIME_DEMO_UDID:?set PRIME_DEMO_UDID to the Prime demo simulator}"
METRO_PORT="${PRIME_DEMO_METRO_PORT:?set PRIME_DEMO_METRO_PORT}"
FIXTURE_PORT="${PRIME_DEMO_FIXTURE_PORT:?set PRIME_DEMO_FIXTURE_PORT}"
WORK="$(mktemp -d)"
SESSION="prime-hyperframes-stills"
_capture_pids=()

_capture_cleanup() {
  agent-device close --session "$SESSION" >/dev/null 2>&1 || true
  for pid in "${_capture_pids[@]}"; do kill "$pid" 2>/dev/null || true; done
  # yarn leaves Metro's node behind; both ports were free when this started.
  for port in "$METRO_PORT" "$FIXTURE_PORT"; do
    lsof -tiTCP:"$port" -sTCP:LISTEN | xargs kill 2>/dev/null || true
  done
  rm -rf "$WORK"
}
trap _capture_cleanup EXIT

# capture_start <feature-id> <fixture patch> [launch args...]
# Writes assets to the calling video's assets/ ($OUT). The patch is a JS
# statement run with `fixture` bound to features/<feature-id>/fixture.json,
# e.g. stretching a delay so an in-between state can be shot. Set
# CAPTURE_VIEWPORT=full before it for a scene in UIKit's own sheets: the video
# still shows only their top 497 pt.
capture_start() {
  local feature="$1" patch="$2"
  shift 2
  OUT="$(cd "$(dirname "$0")" && pwd)/assets"
  FIXTURE="$REPO/development/prime-demo/features/$feature/fixture.json"
  mkdir -p "$OUT"
  for port in "$METRO_PORT" "$FIXTURE_PORT"; do
    if lsof -iTCP:"$port" -sTCP:LISTEN >/dev/null 2>&1; then
      echo "port $port is in use; stop it first" >&2
      exit 1
    fi
  done
  node -e '
    const fs = require("fs");
    const [src, dst, patch] = process.argv.slice(1);
    const fixture = JSON.parse(fs.readFileSync(src, "utf8"));
    new Function("fixture", patch)(fixture);
    fs.writeFileSync(dst, JSON.stringify(fixture));
  ' "$FIXTURE" "$WORK/fixture.json" "$patch"
  HOST=$(node -e '
    const { origin } = require(process.argv[1]);
    console.log(origin ? new URL(origin).hostname : "");
  ' "$FIXTURE")

  PRIME_DEMO_FIXTURE_PORT="$FIXTURE_PORT" PRIME_DEMO_FIXTURE_PATH="$WORK/fixture.json" \
    node "$REPO/development/prime-demo/scripts/fixture-server.js" >"$WORK/fixture.log" 2>&1 &
  _capture_pids+=($!)
  (cd "$REPO/apps/mobile" && exec yarn react-native start \
    --config prime-demo/metro.config.js --port "$METRO_PORT") >"$WORK/metro.log" 2>&1 &
  _capture_pids+=($!)

  # Recorded look (run.mjs bootSimulator): light, 09:41 status bar.
  xcrun simctl boot "$UDID" 2>/dev/null || true
  xcrun simctl bootstatus "$UDID" -b >/dev/null
  xcrun simctl status_bar "$UDID" override --time 09:41 --dataNetwork wifi \
    --wifiMode active --wifiBars 3 --cellularMode active --cellularBars 4 \
    --batteryState discharging --batteryLevel 100
  xcrun simctl ui "$UDID" appearance light

  for _ in $(seq 1 90); do
    curl -sf "http://localhost:$METRO_PORT/status" >/dev/null && break
    sleep 2
  done

  local launch_args=()
  for arg in -detoxDisableTouchIndicators YES \
    -RCT_jsLocation "localhost:$METRO_PORT" \
    -primeDemoFixtureOrigin "http://localhost:$FIXTURE_PORT" \
    -primeDemoViewport "${CAPTURE_VIEWPORT:-top}" "$@"; do
    launch_args+=(--launch-args "$arg")
  done
  agent-device open so.onekey.wallet --platform ios --udid "$UDID" \
    --session "$SESSION" --relaunch --metro-port "$METRO_PORT" \
    "${launch_args[@]}" >/dev/null
  agent-device wait 'id=prime-demo-start' 180000 --session "$SESSION" >/dev/null
  curl -sf -X POST -d '{"action":"start"}' \
    "http://localhost:$FIXTURE_PORT/command" >/dev/null
}

# shot <state>: assets/<state>.png at 3x, and its accessibility snapshot in
# $WORK/<state>.json for measure.mjs. The capture is immediate while no other
# session holds the simulator's status bar; if one does, agent-device waits.
shot() {
  timeout 90 agent-device screenshot "$OUT/$1.png" --pixel-density 3 \
    --no-stabilize --session "$SESSION" >/dev/null
  agent-device snapshot --session "$SESSION" --raw --json >"$WORK/$1.json"
  echo "$OUT/$1.png"
}

# press "x y" (pt). agent-device refuses selector presses here (the viewport
# wrapper reads as a covering toolbar), so taps go by point.
press() {
  # shellcheck disable=SC2086
  agent-device press $1 --session "$SESSION" >/dev/null
}

# wait_for id=<testID> [ms] / wait_gone id=<testID> [ms]
wait_for() {
  agent-device wait "$1" "${2:-20000}" --session "$SESSION" >/dev/null
}
wait_gone() {
  agent-device wait absent "$1" "${2:-20000}" --session "$SESSION" >/dev/null
}

# center <state> id=<testID>|label=<label>: "x y" of it in that state's still.
center() {
  node "$SHARED/measure.mjs" center "$WORK/$1.json" "$2"
}

measure() {
  node "$SHARED/measure.mjs" "$@"
}
