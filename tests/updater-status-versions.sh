#!/usr/bin/env bash
set -euo pipefail
UPDATER=ops/apk-store-update
ADMIN_JS=public/admin.js
ADMIN_HTML=public/admin.html
SERVER=server.js
grep -q 'fromVersion' "$UPDATER"
grep -q 'toVersion' "$UPDATER"
grep -q 'VERIFIED_VERSION' "$UPDATER"
grep -q 'SHA_API_URL=' "$UPDATER"
grep -q 'releases/assets/' "$UPDATER"
grep -q 'retry-all-errors' "$UPDATER"
grep -q 'Accept: application/octet-stream' "$UPDATER"
grep -q 'write_status queued' "$UPDATER"
grep -Fq 'UNIT="apk-store-updater-$(date +%s)-$$"' "$UPDATER"
grep -q 'installed manifest/package mismatch' "$UPDATER"
grep -q 'id="updateCurrentVersion"' "$ADMIN_HTML"
grep -q 'id="updateCheck"' "$ADMIN_HTML"
grep -q 'id="updateRefresh"' "$ADMIN_HTML"
grep -q "api('GET', '/api/admin/update/check')" "$ADMIN_JS"
grep -q "api('POST', '/api/admin/update', {})" "$ADMIN_JS"
grep -q "app.post('/api/admin/update'," "$SERVER"
grep -q 'function showUpdaterResult' "$ADMIN_JS"
grep -q 'var actualVersion = st.currentVersion' "$ADMIN_JS"
grep -q 'var verified = !!targetVersion && !!actualVersion && actualVersion === targetVersion' "$ADMIN_JS"
grep -q 'نتیجه قبلی اطلاعات نسخه مقصد را ندارد و قابل تأیید نیست' "$ADMIN_JS"
grep -q 'Ignore terminal responses fetched before the latest user-triggered run' "$ADMIN_JS"
grep -q 'نسخه واقعی سرور با نسخه مقصد مطابقت ندارد' "$ADMIN_JS"
grep -q 'بکاپ خودکار' "$ADMIN_HTML"
grep -q 'بکاپ دستی' "$ADMIN_HTML"
! grep -qi 'backup' "$UPDATER"
! grep -q 'updateBackupChoices\|updateBackupSave\|updateBackupSelection' "$ADMIN_HTML"
! grep -q 'updateBackupSelection\|updateBackupSaveUi\|updateBackupKeys' "$ADMIN_JS"
! grep -q 'update-backup-selection\|UPDATE_BACKUP_SELECTION' "$SERVER"
! grep -q 'بکاپ تهیه و سپس نصب' "$ADMIN_JS"
node --check "$SERVER"
node --check "$ADMIN_JS"
bash -n "$UPDATER"
echo 'PASS: updater has no automatic backup dependency; manual backup remains available; installed version is verified.'
