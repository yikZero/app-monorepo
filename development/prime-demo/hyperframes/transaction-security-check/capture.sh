#!/usr/bin/env bash
# Stills for the transaction security check video: the SignGuard confirm flow
# on the new confirm page, five states.
#
# - `-primeDemoStills YES` leaves the checking button's light off; the
#   composition draws it frame by frame (lib/beam.js).
# - The scan takes 9 s so the checking button can be shot. The product gives
#   up on the check at 10 s (useTransactionSecurityCheck), so no longer.
#
#   node development/prime-demo/hyperframes/_shared/hf.mjs capture transaction-security-check
source "$(dirname "$0")/../_shared/capture.sh"
SCAN_MS=9000
capture_start transaction-security-check "fixture.scanDelayMs = $SCAN_MS;" \
  -primeDemoStills YES

wait_for 'id=prime-demo-dapp-webview' 60000
sleep 3 # the page's token logo loads over HTTP
shot 1-dapp
claimed_at=$(date +%s)
press "$(center 1-dapp label=Claim)"
sleep 1.5 # the sheet comes up in 420 ms
shot 2-checking
if (($(date +%s) - claimed_at >= SCAN_MS / 1000)); then
  echo "the checking state was gone before it was shot" >&2
  exit 1
fi
sleep $((SCAN_MS / 1000 + 2))
shot 3-result
press "$(measure signguard-line "$OUT")"
wait_for 'id=nav-header-back'
sleep 1.5
shot 4-details
press "$(center 4-details id=nav-header-back)"
wait_gone 'id=nav-header-back'
sleep 1.5
shot 5-back

measure signguard "$WORK" "$OUT" "$HOST"
