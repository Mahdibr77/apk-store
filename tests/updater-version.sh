#!/usr/bin/env bash
set -euo pipefail
compare() { python3 ops/apk-store-version.py "$1" "$2"; }
[[ "$(compare 2.1.4 2.1.4)" == "0" ]]
[[ "$(compare 2.1.3 2.1.4)" == "-1" ]]
[[ "$(compare 2.2.0 2.1.4)" == "1" ]]
[[ "$(compare 2.1.4-rc.1 2.1.4)" == "-1" ]]
[[ "$(compare 2.1.4 2.1.5-rc.1)" == "-1" ]]
if python3 ops/apk-store-version.py invalid 2.1.4 >/dev/null 2>&1; then
  echo "Invalid versions must be rejected" >&2
  exit 1
fi
echo "PASS: updater version comparison"
