#!/bin/sh
# Chromium on a dev machine. With CI set (pull requests and the release run), every browser.
if [ -n "${CI:-}" ]; then exec playwright test "$@"; fi
exec playwright test --project=chromium "$@"
