#!/usr/bin/env bash
# Stills for the priority support video: the support home, a new
# conversation, the question sending, sent, and the fixed reply.
#
# The send and reply delays are stretched to 60 s so the "sending" and "sent"
# states hold still long enough to be shot.
#
#   node development/prime-demo/hyperframes/_shared/hf.mjs capture priority-support
source "$(dirname "$0")/../_shared/capture.sh"
capture_start priority-support \
  'fixture.sendDelayMs = 60000; fixture.replyDelayMs = 60000;'

wait_for 'id=support-home-prime-note' 60000
sleep 2 # avatars and logo load over HTTP
shot 1-home
press "$(center 1-home id=support-new-conversation)"
wait_for 'id=support-chat-prime-note'
sleep 1.5
shot 2-new-conversation
press "$(center 2-new-conversation id=support-suggestion-transaction)"
wait_for 'id=support-pending-message'
sleep 0.5
shot 3-sending
wait_gone 'id=support-pending-message' 120000
sleep 1
shot 4-sent
wait_for 'id=support-demo-reply' 120000
sleep 1
shot 5-reply

measure ids "$WORK" "$OUT" support
