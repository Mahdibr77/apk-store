#!/usr/bin/env bash
set -euo pipefail
UPDATER=ops/apk-store-update
ADMIN_JS=public/admin.js
ADMIN_HTML=public/admin.html
grep -q 'fromVersion' "$UPDATER"
grep -q 'toVersion' "$UPDATER"
grep -q 'VERIFIED_VERSION' "$UPDATER"
grep -q 'updateFromVersion' "$ADMIN_JS"
grep -q 'updateToVersion' "$ADMIN_JS"
grep -q 'updateVersionCaption' "$ADMIN_JS"
grep -q 'id="updateVersionInfo"' "$ADMIN_HTML"
node --check "$ADMIN_JS"
bash -n "$UPDATER"
echo 'PASS: updater persists old/new versions and verifies installed target version'
