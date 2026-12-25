#!/usr/bin/env bash
# Stills for the notification limit video: the notification list, the settings
# over it (20/100), Manage before and after a wallet's switch, the settings
# with the new count, and the list once the settings close.
#
# UIKit draws the sheets, so the scene runs at full height.
#
#   node development/prime-demo/hyperframes/_shared/hf.mjs capture notifications-settings-page
source "$(dirname "$0")/../_shared/capture.sh"
CAPTURE_VIEWPORT=full
capture_start notifications ''

# iOS 26 bar buttons are not in the accessibility tree by testID; UIKit puts
# them here, 10 pt lower on a sheet over another one.
GEAR="354 97"
CLOSE_OR_BACK="40 107"

wait_for 'id=notifications-notification-item-0' 90000
sleep 2
shot 1-list
press "$GEAR"
wait_for 'id=notifications-manage-accounts'
sleep 2
shot 2-settings
press "$(center 2-settings id=notifications-manage-accounts)"
wait_for 'id=notifications-wallet-row-hd-2'
sleep 2
shot 3-manage
# The switch: 63 x 28 at the row's right (20 pt in), 8 pt under its top.
read -r _ row_y <<<"$(center 3-manage id=notifications-wallet-row-hd-2)"
press "342 $((row_y - 6))"
wait_for 'id=notifications-account-row-hd-2--0'
sleep 2
shot 4-manage-on
press "$CLOSE_OR_BACK"
wait_gone 'id=notifications-account-row-hd-2--0'
sleep 2
shot 5-settings-on
press "$CLOSE_OR_BACK"
wait_gone 'id=notifications-manage-accounts'
sleep 2
shot 6-list-on

measure ids "$WORK" "$OUT" notifications
