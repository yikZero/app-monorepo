#!/usr/bin/env bash
# Screenshots of the priority-support scene's five states from the simulator,
# for the HyperFrames composition (assets/*.png, not in git).
#
# Same app, fixture and viewport as `demo.mjs record priority-support`, with
# the send and reply delays stretched so the "sending" and "sent" states hold
# still long enough to be shot. Taps go by testID through agent-device.
#
#   PRIME_DEMO_UDID=<udid> PRIME_DEMO_METRO_PORT=42651 PRIME_DEMO_FIXTURE_PORT=42652 \
#     development/prime-demo/hyperframes/priority-support/capture-stills.sh
set -euo pipefail

HERE="$(cd "$(dirname "$0")" && pwd)"
REPO="$(cd "$HERE/../../../.." && pwd)"
FEATURE="$REPO/development/prime-demo/features/priority-support"
UDID="${PRIME_DEMO_UDID:?set PRIME_DEMO_UDID to the Prime demo simulator}"
METRO_PORT="${PRIME_DEMO_METRO_PORT:?set PRIME_DEMO_METRO_PORT}"
FIXTURE_PORT="${PRIME_DEMO_FIXTURE_PORT:?set PRIME_DEMO_FIXTURE_PORT}"
OUT="$HERE/assets"
WORK="$(mktemp -d)"
SESSION="prime-hyperframes-stills"
DELAY_MS=60000

mkdir -p "$OUT"
pids=()
cleanup() {
  agent-device close --session "$SESSION" >/dev/null 2>&1 || true
  for pid in "${pids[@]}"; do kill "$pid" 2>/dev/null || true; done
  rm -rf "$WORK"
}
trap cleanup EXIT

for port in "$METRO_PORT" "$FIXTURE_PORT"; do
  if lsof -iTCP:"$port" -sTCP:LISTEN >/dev/null 2>&1; then
    echo "port $port is in use; stop it first" >&2
    exit 1
  fi
done

node -e '
  const fs = require("fs");
  const [src, dst, delay] = process.argv.slice(1);
  const fixture = JSON.parse(fs.readFileSync(src, "utf8"));
  fixture.sendDelayMs = Number(delay);
  fixture.replyDelayMs = Number(delay);
  fs.writeFileSync(dst, JSON.stringify(fixture));
' "$FEATURE/fixture.json" "$WORK/fixture.json" "$DELAY_MS"

PRIME_DEMO_FIXTURE_PORT="$FIXTURE_PORT" PRIME_DEMO_FIXTURE_PATH="$WORK/fixture.json" \
  node "$REPO/development/prime-demo/scripts/fixture-server.js" >"$WORK/fixture.log" 2>&1 &
pids+=($!)
(cd "$REPO/apps/mobile" && exec yarn react-native start \
  --config prime-demo/metro.config.js --port "$METRO_PORT") >"$WORK/metro.log" 2>&1 &
pids+=($!)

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

launch_args=()
for arg in -detoxDisableTouchIndicators YES \
  -RCT_jsLocation "localhost:$METRO_PORT" \
  -primeDemoFixtureOrigin "http://localhost:$FIXTURE_PORT" \
  -primeDemoViewport top; do
  launch_args+=(--launch-args "$arg")
done
agent-device open so.onekey.wallet --platform ios --udid "$UDID" \
  --session "$SESSION" --relaunch --metro-port "$METRO_PORT" \
  "${launch_args[@]}" >/dev/null
agent-device wait 'id=prime-demo-start' 180000 --session "$SESSION" >/dev/null
curl -sf -X POST -d '{"action":"start"}' \
  "http://localhost:$FIXTURE_PORT/command" >/dev/null

# Through the session at the simulator's 3x density. agent-device returns
# the capture only after a ~20 s status-bar wait (and a bare `simctl io
# screenshot` hangs while the session holds the simulator), so the delays
# above keep each state on screen well past that.
screenshot() {
  timeout 90 agent-device screenshot "$1" --pixel-density 3 --no-stabilize \
    --session "$SESSION" >/dev/null
}
shot() {
  timeout 15 xcrun simctl io "$UDID" screenshot "$1" >/dev/null 2>&1 ||
    timeout 60 agent-device screenshot "$1" --pixel-density 3 --no-stabilize \
      --session "$SESSION" >/dev/null
}
shot() {
  # --no-stabilize: the spinner never lets the UI go quiet, and the
  # stabilizing wait would outlast the "sending" state.
  timeout 60 agent-device screenshot "$1" --pixel-density 3 --no-stabilize \
    --session "$SESSION" >/dev/null
}
shot() {
  for _ in 1 2 3; do
    timeout 20 xcrun simctl io "$UDID" screenshot "$1" >/dev/null 2>&1 && return 0
  done
  echo "screenshot failed: $1" >&2
  return 1
}
shot() {
  screenshot "$OUT/$1.png"
  # Where each support-* testID sits (pt), for the composition's layers.
  agent-device snapshot --session "$SESSION" --json >"$WORK/$1.json"
  echo "$OUT/$1.png"
}
# Center of a testID in state $1's snapshot. agent-device refuses selector
# presses here (the viewport wrapper reads as a covering toolbar), so taps go
# by point.
center() {
  node -e '
    const [file, id] = process.argv.slice(1);
    let hit;
    const walk = (n) => {
      if (hit || !n || typeof n !== "object") return;
      if (Array.isArray(n)) return n.forEach(walk);
      const r = n.rect ?? n.frame;
      if (n.identifier === id && r) hit = r;
      Object.values(n).forEach(walk);
    };
    walk(JSON.parse(require("fs").readFileSync(file, "utf8")));
    if (!hit) process.exit(1);
    console.log(Math.round(hit.x + hit.width / 2), Math.round(hit.y + hit.height / 2));
  ' "$WORK/$1.json" "$2"
}
tap() {
  local point
  point=$(center "$1" "$2")
  # shellcheck disable=SC2086
  agent-device press $point --session "$SESSION" >/dev/null
}

agent-device wait 'id=support-home-prime-note' 60000 --session "$SESSION" >/dev/null
sleep 2 # avatars and logo load over HTTP
shot 1-home
tap 1-home support-new-conversation
agent-device wait 'id=support-chat-prime-note' 20000 --session "$SESSION" >/dev/null
sleep 1.5
shot 2-new-conversation
tap 2-new-conversation support-suggestion-transaction
agent-device wait 'id=support-pending-message' 20000 --session "$SESSION" >/dev/null
sleep 0.5
shot 3-sending
agent-device wait absent 'id=support-pending-message' 120000 --session "$SESSION" >/dev/null
sleep 1
shot 4-sent
agent-device wait 'id=support-demo-reply' 120000 --session "$SESSION" >/dev/null
sleep 1
shot 5-reply

node "$HERE/write-layout.mjs" "$WORK" "$OUT/layout.js"
