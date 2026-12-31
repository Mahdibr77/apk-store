#!/usr/bin/env bash
set -Eeuo pipefail
ROOT="$(pwd)"
TMP="$(mktemp -d)"
PORT=""
PID=""
COOKIE="$TMP/manager.cookie"
BASE=""

cleanup() {
  if [ -n "$PID" ]; then kill "$PID" 2>/dev/null || true; wait "$PID" 2>/dev/null || true; fi
  rm -rf "$TMP"
}
trap cleanup EXIT
trap 'echo "FAILED at smoke.sh line $LINENO" >&2; cat "$TMP/server.log" >&2 2>/dev/null || true' ERR

cp "$ROOT/server.js" "$ROOT/icon-extract.js" "$ROOT/backup-automation.js" "$ROOT/github-app-updater.js" "$ROOT/github-app-auto-updater.js" "$ROOT/external-file-downloader.js" "$ROOT/ai-devops.js" "$ROOT/package.json" "$ROOT/package-lock.json" "$TMP/"
cp -a "$ROOT/public" "$ROOT/node_modules" "$TMP/"
mkdir -p "$TMP/data" "$TMP/uploads"
# A persisted report exercises the exact rendered content that can widen a phone screen.
node - "$TMP/data" <<'NODE'
const fs = require('node:fs'), data = process.argv[2];
const sha256 = 'abc123ef'.repeat(8);
const results = [
  {name:'A'.repeat(80), status:'ok', sha256, size:77594624, message:'فایل، مسیر، اندازه، نوع محتوا و SHA-256 تأیید شدند.'},
  {name:'Android Universal', status:'warning', sha256, size:98304, message:'فایل و نوع آن سالم است؛ هش SHA-256 قبلی در اطلاعات برنامه ثبت نشده بود.'},
  {name:'Windows', status:'error', message:'مغایرت SHA-256: محتوای فایل با هش ثبت‌شده متفاوت است.'}
];
fs.writeFileSync(data+'/ops-scan-state.json', JSON.stringify([{id:'fixture', state:'completed', progress:100, scanned:3, total:3, results, message:'اسکن کامل شد.'}]));
fs.writeFileSync(data+'/ops-events.json', JSON.stringify([{at:Date.now(), title:'بررسی سلامت فایل‌ها انجام شد', detail:'1 سالم، 1 هشدار، 1 خطا'}]));
NODE

PORT="$(node -e 'const s=require("net").createServer();s.listen(0,"127.0.0.1",()=>{console.log(s.address().port);s.close()})')"
SECRET="$(node -e 'process.stdout.write(require("crypto").randomBytes(32).toString("hex"))')"

(
  cd "$TMP"
  printf 'HOST=127.0.0.1\nPORT=%s\nSESSION_SECRET=%s\nCOOKIE_SECURE=false\nTRUST_PROXY=false\n' "$PORT" "$SECRET" > .env
)

start_server() {
  pushd "$TMP" >/dev/null
  HOST=0.0.0.0 PORT="$PORT" SESSION_SECRET="$SECRET" COOKIE_SECURE=false TRUST_PROXY=false BACKUP_TEST_MODE=1 node server.js >"$TMP/server.log" 2>&1 &
  PID=$!
  popd >/dev/null
  BASE="http://127.0.0.1:$PORT"
  for _ in $(seq 1 40); do
    if curl -fsS "$BASE/api/apps" >/dev/null 2>&1; then return 0; fi
    sleep 0.25
  done
  cat "$TMP/server.log"
  echo "Server failed to start" >&2
  return 1
}

stop_server() {
  kill "$PID" 2>/dev/null || true
  wait "$PID" 2>/dev/null || true
  PID=""
}

status_code() {
  curl -sS -o "$TMP/response" -w '%{http_code}' "$@"
}

start_server
curl -fsS "$BASE/" >/dev/null
curl -fsS "$BASE/admin.html" >/dev/null
curl -fsS "$BASE/api/apps" | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{if(!Array.isArray(JSON.parse(s)))process.exit(1)})'

code="$(status_code "$BASE/api/admin/me")"
[ "$code" = 401 ] || { echo "Unauthenticated admin API expected 401, got $code" >&2; exit 1; }
code="$(status_code "$BASE/api/admin/devops/status")"
[ "$code" = 401 ] || { echo "Unauthenticated AI DevOps API expected 401, got $code" >&2; exit 1; }
code="$(status_code "$BASE/api/admin/devops/settings")"
[ "$code" = 401 ] || { echo "Unauthenticated AI settings expected 401, got $code" >&2; exit 1; }
code="$(status_code -X PUT -H 'Content-Type: application/json' -d '{"enabled":true,"model":"gpt-6.2"}' "$BASE/api/admin/devops/settings")"
[ "$code" = 401 ] || { echo "Unauthenticated AI settings write expected 401, got $code" >&2; exit 1; }
curl -fsS "$BASE/api/admin/setup-status" | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{if(JSON.parse(s).setupRequired!==true)process.exit(1)})'
code="$(status_code -H 'Content-Type: application/json' -d '{"username":"x","password":"short"}' "$BASE/api/admin/setup-manager")"
[ "$code" = 400 ] || { echo "Invalid manager setup expected 400, got $code" >&2; exit 1; }
curl -fsS -c "$COOKIE" -H 'Content-Type: application/json' -d '{"username":"manager","password":"manager-pass-123"}' "$BASE/api/admin/setup-manager" >/dev/null
curl -fsS "$BASE/api/admin/setup-status" | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{if(JSON.parse(s).setupRequired!==false)process.exit(1)})'
code="$(status_code -H 'Content-Type: application/json' -d '{"username":"manager2","password":"manager-pass-456"}' "$BASE/api/admin/setup-manager")"
[ "$code" = 409 ] || { echo "Second manager setup expected 409, got $code" >&2; exit 1; }

code="$(status_code -H 'Content-Type: application/json' -d '{"username":"manager","password":"wrong-password"}' "$BASE/api/admin/login")"
[ "$code" = 401 ] || { echo "Wrong login expected 401, got $code" >&2; exit 1; }

curl -fsS -c "$COOKIE" -H 'Content-Type: application/json' \
  -d '{"username":"manager","password":"manager-pass-123"}' "$BASE/api/admin/login" >/dev/null
curl -fsS -b "$COOKIE" "$BASE/api/admin/update/status" | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{if(JSON.parse(s).state!=="idle")process.exit(1)})'
curl -fsS -b "$COOKIE" "$BASE/api/admin/me" | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{const u=JSON.parse(s);if(u.role!=="manager")process.exit(1)})'
curl -fsS -b "$COOKIE" "$BASE/api/admin/devops/status" | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{const d=JSON.parse(s);if(d.status!=="idle"||d.releasePolicy!=="approval-required")process.exit(1)})'
curl -fsS -b "$COOKIE" "$BASE/api/admin/devops/settings" | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{const d=JSON.parse(s);if(d.enabled!==false||d.configured!==false||d.keyConfigured!==false)process.exit(1)})'
curl --max-time 1 -sN -b "$COOKIE" "$BASE/api/admin/devops/events" > "$TMP/devops.events" || [ "$?" = 28 ]
grep -q 'event: update' "$TMP/devops.events"
grep -q '"type":"snapshot"' "$TMP/devops.events"
# Direct external import rejects insecure and private-network targets before any network request.
code="$(status_code -b "$COOKIE" -H 'Content-Type: application/json' -d '{"name":"Unsafe URL","version":"1.0","extension":"apk","url":"http://example.com/app.apk"}' "$BASE/api/admin/apps/from-url")"
[ "$code" = 400 ] || { echo "Insecure direct URL expected 400, got $code" >&2; exit 1; }
code="$(status_code -b "$COOKIE" -H 'Content-Type: application/json' -d '{"name":"Unsafe URL","version":"1.0","extension":"apk","url":"https://127.0.0.1/app.apk"}' "$BASE/api/admin/apps/from-url")"
[ "$code" = 400 ] || { echo "Private direct URL expected 400, got $code" >&2; exit 1; }


curl -fsS -b "$COOKIE" -X PUT -H 'Content-Type: application/json' \
  -d '{"siteName":"CI Smoke Test","panelTemplate":"material","panelStyle":{"primary":"#ff7800","secondary":"#16a085"}}' "$BASE/api/admin/settings" >/dev/null
curl -fsS "$BASE/api/site-settings" | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{if(JSON.parse(s).siteName!=="CI Smoke Test")process.exit(1)})'

curl -fsS -b "$COOKIE" -H 'Content-Type: application/json' \
  -d '{"username":"deputy","password":"deputy-pass-123","perms":{}}' "$BASE/api/admin/users" >/dev/null
DEPUTY_COOKIE="$TMP/deputy.cookie"
curl -fsS -c "$DEPUTY_COOKIE" -H 'Content-Type: application/json' \
  -d '{"username":"deputy","password":"deputy-pass-123"}' "$BASE/api/admin/login" >/dev/null
code="$(status_code -b "$DEPUTY_COOKIE" "$BASE/api/admin/users")"
[ "$code" = 403 ] || { echo "Deputy without users permission expected 403, got $code" >&2; exit 1; }
code="$(status_code -b "$DEPUTY_COOKIE" "$BASE/api/admin/backup/automation")"
[ "$code" = 403 ] || { echo "Deputy backup automation expected 403, got $code" >&2; exit 1; }
curl -fsS -b "$COOKIE" "$BASE/api/admin/backup/automation" | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{const c=JSON.parse(s);if(c.enabled!==false||c.intervalSeconds!==86400)process.exit(1)})'
curl -fsS -b "$COOKIE" -X PUT -H "Content-Type: application/json" -d '{"enabled":false,"intervalSeconds":31,"includeSite":true,"includeUploads":false,"telegramEnabled":false,"remoteEnabled":false}' "$BASE/api/admin/backup/automation" >/dev/null
curl -fsS -b "$COOKIE" "$BASE/api/admin/backup/automation" | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{const c=JSON.parse(s);if(c.intervalSeconds!==31||c.includeUploads!==false)process.exit(1)})'
code="$(status_code -b "$COOKIE" -X PUT -H "Content-Type: application/json" -d '{"telegramEnabled":true}' "$BASE/api/admin/backup/automation")"
[ "$code" = 400 ] || { echo "Invalid Telegram config expected 400, got $code" >&2; exit 1; }
RECEIVE_TOKEN="smoke-receiver-token-0123456789abcdef"
curl -fsS -b "$COOKIE" -X PUT -H "Content-Type: application/json" -d "{\"remoteToken\":\"$RECEIVE_TOKEN\"}" "$BASE/api/admin/backup/automation" >/dev/null
curl -fsS -b "$COOKIE" "$BASE/api/admin/backup/automation" | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{const c=JSON.parse(s);if(!c.remoteConfigured||Object.prototype.hasOwnProperty.call(c,"remoteToken"))process.exit(1)})'
mkdir -p "$TMP/receiver-test/uploads"
printf "receiver test" > "$TMP/receiver-test/uploads/receiver.txt"
tar -czf "$TMP/receiver-test.tar.gz" -C "$TMP/receiver-test" uploads
code="$(status_code -H "Authorization: Bearer $RECEIVE_TOKEN" -H "Content-Type: application/gzip" --data-binary @"$TMP/receiver-test.tar.gz" "$BASE/api/backup/receive")"
[ "$code" = 201 ] || { echo "Authenticated backup receive expected 201, got $code" >&2; exit 1; }
printf "not an archive" > "$TMP/invalid-receiver.tar.gz"
code="$(status_code -H "Authorization: Bearer $RECEIVE_TOKEN" -H "Content-Type: application/gzip" --data-binary @"$TMP/invalid-receiver.tar.gz" "$BASE/api/backup/receive")"
[ "$code" = 400 ] || { echo "Invalid received archive expected 400, got $code" >&2; exit 1; }
code="$(status_code -b "$DEPUTY_COOKIE" "$BASE/api/admin/update/status")"
[ "$code" = 403 ] || { echo "Deputy updater status expected 403, got $code" >&2; exit 1; }
code="$(status_code -b "$DEPUTY_COOKIE" -X POST "$BASE/api/admin/update")"
[ "$code" = 403 ] || { echo "Deputy updater start expected 403, got $code" >&2; exit 1; }
code="$(status_code -b "$DEPUTY_COOKIE" "$BASE/api/admin/backup")"
[ "$code" = 403 ] || { echo "Deputy backup access expected 403, got $code" >&2; exit 1; }

printf 'PK\003\004' > "$TMP/sample.zip"
UPLOAD="$(curl -fsS -b "$COOKIE" -H 'Content-Type: application/json' \
  -d '{"name":"Smoke ZIP","version":"1.0","filename":"sample.zip","total":4}' "$BASE/api/admin/uploads")"
UPLOAD_ID="$(printf '%s' "$UPLOAD" | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>process.stdout.write(JSON.parse(s).id))')"
curl -fsS -b "$COOKIE" -X PUT -H 'Content-Type: application/octet-stream' \
  --data-binary @"$TMP/sample.zip" "$BASE/api/admin/uploads/$UPLOAD_ID/chunk?offset=0" >/dev/null
curl -fsS -b "$COOKIE" -X POST "$BASE/api/admin/uploads/$UPLOAD_ID/finish" >/dev/null

APP_ID="$(curl -fsS "$BASE/api/apps" | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{const a=JSON.parse(s).find(x=>x.name==="Smoke ZIP");if(!a)process.exit(1);process.stdout.write(a.id)})')"
curl -fsS "$BASE/download/$APP_ID" -o "$TMP/downloaded.zip"
cmp "$TMP/sample.zip" "$TMP/downloaded.zip"

# Exercise the real CSS and rendering engine on the Ubuntu Actions runner.
CHROME="$(command -v google-chrome || command -v chromium || true)"
if [[ -n "$CHROME" ]] && "$CHROME" --version >/dev/null 2>&1; then
  cp "$ROOT/tests/ops-layout.js" "$TMP/public/ops-layout.js"
  echo '<!doctype html><meta charset="utf-8"><body><script src="/ops-layout.js"></script></body>' > "$TMP/public/ops-layout.html"
  # The worker runs in a separate process. Use wall time in both processes so
  # browser timers cannot race ahead of server I/O during the live scan.
  timeout 45 "$CHROME" --headless --disable-gpu --disable-dev-shm-usage --no-first-run \
    --user-data-dir="$TMP/chrome" --enable-logging=stderr "$BASE/ops-layout.html" \
    > "$TMP/chrome.log" 2>&1 &
  chrome_pid=$!
  for _ in $(seq 1 400); do
    if grep -Fq 'SCAN_LAYOUT_RESULT' "$TMP/chrome.log" || ! kill -0 "$chrome_pid" 2>/dev/null; then break; fi
    sleep 0.1
  done
  kill "$chrome_pid" 2>/dev/null || true
  wait "$chrome_pid" 2>/dev/null || true
  grep -F 'SCAN_LAYOUT_RESULT PASS:' "$TMP/chrome.log" || { tail -20 "$TMP/chrome.log"; exit 1; }
  rm "$TMP/public/ops-layout.js" "$TMP/public/ops-layout.html"
elif [[ "${GITHUB_ACTIONS:-}" == true ]]; then
  echo 'Missing Chrome on GitHub Actions' >&2
  exit 1
else
  echo 'Skipping browser layout checks: Chrome unavailable'
fi

# A failed state write must not leave the worker busy or crash the server.
code="$(status_code -b "$DEPUTY_COOKIE" -X POST "$BASE/api/admin/ops/scan")"
[[ "$code" == 403 ]] || { echo "Deputy scan access expected 403, got $code" >&2; exit 1; }
mv "$TMP/data/ops-scan-state.json" "$TMP/previous-scan.json"
mkdir "$TMP/data/ops-scan-state.json"
code="$(status_code -b "$COOKIE" -X POST "$BASE/api/admin/ops/scan")"
[[ "$code" == 500 ]] || { echo "Scan storage failure expected 500, got $code" >&2; exit 1; }
rmdir "$TMP/data/ops-scan-state.json"
curl -fsS -b "$COOKIE" -X POST "$BASE/api/admin/ops/scan" >/dev/null
for _ in $(seq 1 50); do
  curl -fsS -b "$COOKIE" "$BASE/api/admin/ops/scan" > "$TMP/latest-scan.json"
  if grep -Fq '"state":"completed"' "$TMP/latest-scan.json"; then break; fi
  sleep 0.1
done
node -e 'const scan = require(process.argv[1]); if (scan.state !== "completed" || scan.summary.ok !== 1 || scan.progress !== 100) process.exit(1)' "$TMP/latest-scan.json"
echo "PASS: scan permission checks and recovery after storage failure."

# Full backup contains application code, settings, accounts and uploaded software, but never secrets or dependencies.
curl -fsS -b "$COOKIE" "$BASE/api/admin/backup" -o "$TMP/apk-store-backup.tar.gz"
tar -tzf "$TMP/apk-store-backup.tar.gz" >"$TMP/backup-list.txt"
! grep -qx '.env' "$TMP/backup-list.txt"
grep -qx 'server.js' "$TMP/backup-list.txt"
grep -qx 'external-file-downloader.js' "$TMP/backup-list.txt"
grep -qx 'ai-devops.js' "$TMP/backup-list.txt"
grep -qx 'public/admin.html' "$TMP/backup-list.txt"
grep -qx 'package.json' "$TMP/backup-list.txt"
! grep -q 'node_modules' "$TMP/backup-list.txt"
grep -qx 'data/apps.json' "$TMP/backup-list.txt"
grep -qx 'data/settings.json' "$TMP/backup-list.txt"
grep -q "^uploads/apk/$APP_ID.zip$" "$TMP/backup-list.txt"
! grep -q 'sessions.json\|uploads/partial\|uploads/media-tmp' "$TMP/backup-list.txt"
ENV_BEFORE="$(sha256sum "$TMP/.env" | cut -d" " -f1)"

# A malformed archive must not change current state.
printf 'not a tar archive' >"$TMP/invalid-backup.tar.gz"
code="$(status_code -b "$COOKIE" -H 'Content-Type: application/gzip' --data-binary @"$TMP/invalid-backup.tar.gz" "$BASE/api/admin/backup/restore")"
[ "$code" = 400 ] || { echo "Invalid backup expected 400, got $code" >&2; exit 1; }

# Change current data, remove the uploaded APK, then restore the saved archive.
curl -fsS -b "$COOKIE" -X PUT -H 'Content-Type: application/json' -d '{"siteName":"Changed After Backup"}' "$BASE/api/admin/settings" >/dev/null
rm "$TMP/uploads/apk/$APP_ID.zip"
curl -fsS -b "$COOKIE" -H 'Content-Type: application/gzip' --data-binary @"$TMP/apk-store-backup.tar.gz" "$BASE/api/admin/backup/restore" >"$TMP/restore-response.json"
node -e 'const j=JSON.parse(require("fs").readFileSync(0,"utf8"));if(!j.ok||!j.restarting)process.exit(1)' <"$TMP/restore-response.json"

stop_server
start_server
ENV_AFTER="$(sha256sum "$TMP/.env" | cut -d" " -f1)"
[ "$ENV_BEFORE" = "$ENV_AFTER" ] || { echo ".env changed during restore" >&2; exit 1; }
[ -s "$TMP/data/backups/latest-backup.tar.gz" ] || { echo "pre-restore snapshot missing" >&2; exit 1; }
curl -fsS "$BASE/api/site-settings" | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{if(JSON.parse(s).siteName!=="CI Smoke Test")process.exit(1)})'
curl -fsS "$BASE/download/$APP_ID" -o "$TMP/restored.zip"
cmp "$TMP/sample.zip" "$TMP/restored.zip"

echo "PASS: authentication, deputy isolation, secret-free full backup contents, invalid archive rejection, env preservation, pre-restore snapshot and uploaded app restore."
