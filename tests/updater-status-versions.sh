#!/usr/bin/env bash
set -euo pipefail
UPDATER=ops/apk-store-update
ADMIN_JS=public/admin.js
ADMIN_HTML=public/admin.html
SERVER=server.js
grep -q 'fromVersion' "$UPDATER"
grep -q 'toVersion' "$UPDATER"
grep -q 'VERIFIED_VERSION' "$UPDATER"
grep -q 'id="updateCurrentVersion"' "$ADMIN_HTML"
grep -q 'id="updateCheck"' "$ADMIN_HTML"
grep -q 'id="updateRefresh"' "$ADMIN_HTML"
grep -q "\$('updateRefresh').onclick" "$ADMIN_JS"
grep -q "\$('updateCheck').click()" "$ADMIN_JS"
grep -q 'id="updateInstall"' "$ADMIN_HTML"
grep -q 'id="updateLatestVersion"' "$ADMIN_HTML"
grep -q "app.get('/api/admin/update/check'" "$SERVER"
grep -q "api('GET', '/api/admin/update/check')" "$ADMIN_JS"
grep -q "api('POST', '/api/admin/update')" "$ADMIN_JS"
grep -q 'function setCurrentAppVersion' "$ADMIN_JS"
grep -q 'function showUpdaterResult' "$ADMIN_JS"
node --check "$SERVER"
node --check "$ADMIN_JS"
bash -n "$UPDATER"
echo 'PASS: always-visible installed version, separate latest-release check/install flow, and verified updater target'
