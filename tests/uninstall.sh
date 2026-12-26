#!/usr/bin/env bash
set -Eeuo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
mkdir -p "$TMP/bin"
cat >"$TMP/bin/systemctl" <<'SH'
#!/usr/bin/env bash
exit 0
SH
cat >"$TMP/bin/nginx" <<'SH'
#!/usr/bin/env bash
exit 0
SH
cat >"$TMP/bin/dpkg-query" <<'SH'
#!/usr/bin/env bash
printf 'installed\n'
SH
cat >"$TMP/bin/apt-get" <<'SH'
#!/usr/bin/env bash
printf '%s\n' "$*" >>"$APT_LOG"
SH
chmod +x "$TMP/bin/"*

make_case() {
  local base="$1"
  mkdir -p "$base/app/data" "$base/etc/systemd" "$base/nginx/sites-enabled" "$base/nginx/sites-available" "$base/state"
  touch "$base/app/data/users.json" "$base/etc/systemd/apk-store.service"
  touch "$base/nginx/sites-available/apk-store"
  ln -s "$base/nginx/sites-available/apk-store" "$base/nginx/sites-enabled/apk-store"
  printf 'nodejs\nnginx\ncurl\n' >"$base/packages.txt"
  touch "$base/conf" "$base/install.log" "$base/apt-stamp"
}
run_uninstall() {
  local base="$1" mode="$2"
  PATH="$TMP/bin:$PATH" TEST_MODE=1 CONFIRM=1 APT_LOG="$TMP/apt.log" \
    INSTALL_DIR="$base/app" CONF_FILE="$base/conf" UNIT_DIR="$base/etc/systemd" \
    NGINX_DIR="$base/nginx" LOG_FILE="$base/install.log" STATE_DIR="$base/state" \
    PKG_MANIFEST="$base/packages.txt" APT_STAMP="$base/apt-stamp" \
    bash "$ROOT/uninstall.sh" "$mode"
}

# Application-only must remove app-owned files but preserve the package ownership manifest.
A="$TMP/app-only"
make_case "$A"
run_uninstall "$A" app-only
[ ! -e "$A/app" ]
[ ! -e "$A/etc/systemd/apk-store.service" ]
[ ! -e "$A/nginx/sites-available/apk-store" ]
[ -f "$A/packages.txt" ]
[ ! -s "$TMP/apt.log" ] 2>/dev/null || [ ! -e "$TMP/apt.log" ]

# Full removal purges recorded packages, but protects nginx when another site is enabled.
B="$TMP/full-shared-nginx"
make_case "$B"
touch "$B/nginx/sites-available/other"
ln -s "$B/nginx/sites-available/other" "$B/nginx/sites-enabled/other"
: >"$TMP/apt.log"
run_uninstall "$B" full
grep -q 'nodejs' "$TMP/apt.log"
grep -q 'curl' "$TMP/apt.log"
! grep -q 'nginx' "$TMP/apt.log"
[ ! -e "$B/packages.txt" ]
[ -e "$B/nginx/sites-enabled/other" ]

# Full removal can purge nginx when no unrelated nginx site is enabled.
C="$TMP/full"
make_case "$C"
: >"$TMP/apt.log"
run_uninstall "$C" full
grep -q 'nginx' "$TMP/apt.log"
grep -q 'nodejs' "$TMP/apt.log"
[ ! -e "$C/packages.txt" ]

echo "PASS: app-only removal, full package removal and protection of unrelated nginx sites."
