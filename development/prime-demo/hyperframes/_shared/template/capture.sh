#!/usr/bin/env bash
# Stills for the __FEATURE_ID__ video. One shot per state the timeline shows;
# stretch a fixture delay (the patch below) when an in-between state has to
# hold still long enough to be shot.
#
#   node development/prime-demo/hyperframes/_shared/hf.mjs capture __FEATURE_ID__
source "$(dirname "$0")/../_shared/capture.sh"
capture_start __FEATURE_ID__ ''

wait_for 'id=prime-demo-start-of-scene' 60000
sleep 1
shot 1-start
# press "$(center 1-start id=some-button)"
# wait_for 'id=next-state'
# shot 2-next

# Rects of the testIDs the timeline cuts layers from (or measure signguard).
measure ids "$WORK" "$OUT" __FEATURE_ID__
