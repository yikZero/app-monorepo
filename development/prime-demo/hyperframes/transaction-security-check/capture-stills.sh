#!/usr/bin/env bash
# Screenshots of the transaction-security-check scene's five states from the
# simulator, for the HyperFrames composition (assets/*.png, not in git), and
# where things sit in them (assets/layout.js, by measure.mjs).
#
# Same app, fixture and viewport as `demo.mjs record transaction-security-check`,
# with two changes for still shots:
# - `-primeDemoStills YES` leaves the checking button's light off; the
#   composition draws it frame by frame with the product's web beam.
# - The scan takes 9 s so the checking button can be shot. The product gives
#   up on the check at 10 s (useTransactionSecurityCheck), so no longer.
#
#   PRIME_DEMO_UDID=<udid> PRIME_DEMO_METRO_PORT=42651 PRIME_DEMO_FIXTURE_PORT=42652 \
#     development/prime-demo/hyperframes/transaction-security-check/capture-stills.sh
set -euo pipefail

HERE="$(cd "$(dirname "$0")" && pwd)"
REPO="$(cd "$HERE/../../../.." && pwd)"
FEATURE="$REPO/development/prime-demo/features/transaction-security-check"
UDID="${PRIME_DEMO_UDID:?set PRIME_DEMO_UDID to the Prime demo simulator}"
METRO_PORT="${PRIME_DEMO_METRO_PORT:?set PRIME_DEMO_METRO_PORT}"
FIXTURE_PORT="${PRIME_DEMO_FIXTURE_PORT:?set PRIME_DEMO_FIXTURE_PORT}"
OUT="$HERE/assets"
WORK="$(mktemp -d)"
SESSION="prime-hyperframes-stills"
SCAN_MS=9000

mkdir -p "$OUT"
pids=()
cleanup() {
  agent-device close --session "$SESSION" >/dev/null 2>&1 || true
  for pid in "${pids[@]}"; do kill "$pid" 2>/dev/null || true; done
  # yarn leaves Metro's node behind; both ports were free when this started.
  for port in "$METRO_PORT" "$FIXTURE_PORT"; do
    lsof -tiTCP:"$port" -sTCP:LISTEN | xargs kill 2>/dev/null || true
  done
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
  const [src, dst, scan] = process.argv.slice(1);
  const fixture = JSON.parse(fs.readFileSync(src, "utf8"));
  fixture.scanDelayMs = Number(scan);
  fs.writeFileSync(dst, JSON.stringify(fixture));
' "$FEATURE/fixture.json" "$WORK/fixture.json" "$SCAN_MS"
HOST=$(node -e 'console.log(new URL(require(process.argv[1]).origin).hostname)' \
  "$FEATURE/fixture.json")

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
  -primeDemoViewport top -primeDemoStills YES; do
  launch_args+=(--launch-args "$arg")
done
agent-device open so.onekey.wallet --platform ios --udid "$UDID" \
  --session "$SESSION" --relaunch --metro-port "$METRO_PORT" \
  "${launch_args[@]}" >/dev/null
agent-device wait 'id=prime-demo-start' 180000 --session "$SESSION" >/dev/null
curl -sf -X POST -d '{"action":"start"}' \
  "http://localhost:$FIXTURE_PORT/command" >/dev/null

# Each still with its accessibility snapshot (for measure.mjs). The capture is
# immediate while no other session holds the simulator's status bar; if one
# does, agent-device waits for it, and the checking state may be gone.
shot() {
  timeout 60 agent-device screenshot "$OUT/$1.png" --pixel-density 3 \
    --no-stabilize --session "$SESSION" >/dev/null
  agent-device snapshot --session "$SESSION" --raw --json >"$WORK/$1.json"
  echo "$OUT/$1.png"
}
# agent-device refuses selector presses here (the viewport wrapper reads as a
# covering toolbar), so taps go by point.
press() {
  # shellcheck disable=SC2086
  agent-device press $1 --session "$SESSION" >/dev/null
}
measure() {
  node "$HERE/measure.mjs" "$@"
}

agent-device wait 'id=prime-demo-dapp-webview' 60000 --session "$SESSION" >/dev/null
sleep 3 # the page's token logo loads over HTTP
shot 1-dapp
claimed_at=$(date +%s)
press "$(measure center "$WORK/1-dapp.json" label=Claim)"
sleep 1.5 # the sheet comes up in 420 ms
shot 2-checking
if (($(date +%s) - claimed_at >= SCAN_MS / 1000)); then
  echo "the checking state was gone before it was shot" >&2
  exit 1
fi
sleep $((SCAN_MS / 1000 + 2))
shot 3-result
press "$(measure prime-line "$OUT")"
agent-device wait 'id=nav-header-back' 20000 --session "$SESSION" >/dev/null
sleep 1.5
shot 4-details
press "$(measure center "$WORK/4-details.json" id=nav-header-back)"
agent-device wait absent 'id=nav-header-back' 20000 --session "$SESSION" >/dev/null
sleep 1.5
shot 5-back

measure layout "$WORK" "$OUT" "$HOST"
