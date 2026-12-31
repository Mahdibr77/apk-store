#!/usr/bin/env bash
set -Eeuo pipefail
umask 077
DIR="${INSTALL_DIR:-/var/www/apk-store}"
CONF="${CONF_FILE:-/etc/apk-store.conf}"
UNIT_DIR="${UNIT_DIR:-/etc/systemd/system}"
NGINX_DIR="${NGINX_DIR:-/etc/nginx}"
LOG="${LOG_FILE:-/var/log/apk-store-install.log}"
STATE="${STATE_DIR:-/var/lib/apk-store-install}"
PKG_MANIFEST="${PKG_MANIFEST:-/var/lib/apk-store-installed-packages.txt}"
APT_STAMP="${APT_STAMP:-/var/lib/apk-store-apt-upgrade.timestamp}"
SVC=apk-store
RUN_USER=apkstore
MODE="${1:-}"
say() { printf '  %s\n' "$*"; }
die() { say "ERROR: $*" >&2; exit 1; }
[ "$(id -u)" -eq 0 ] || [ "${TEST_MODE:-0}" = 1 ] || die "Run as root."
case "$DIR" in /|/var|/var/www|/usr|/etc|/root|/home|"") die "Unsafe INSTALL_DIR: $DIR" ;; esac
if [ -z "$MODE" ]; then
  printf '\n  APK Store removal\n\n  1) Remove application only (keep Node.js, nginx and prerequisites)\n  2) Full removal (also purge prerequisites installed by this installer)\n  0) Cancel\n\n'
  IFS= read -r -p "  Choose [0-2]: " MODE </dev/tty || die "No terminal."
  case "$MODE" in 1) MODE=app-only ;; 2) MODE=full ;; 0) say "Cancelled."; exit 0 ;; *) die "Invalid choice." ;; esac
fi
case "$MODE" in app-only|full) ;; *) die "Usage: uninstall.sh [app-only|full]" ;; esac
if [ "${CONFIRM:-0}" != 1 ]; then
  say ""
  if [ "$MODE" = full ]; then
    say "FULL removal deletes APK Store data and may purge packages originally added by this installer."
    say "Other enabled nginx sites are protected."
  else
    say "Application-only removal deletes APK Store files, data and service; prerequisites remain."
  fi
  IFS= read -r -p "  Type REMOVE to continue: " answer </dev/tty || die "No terminal."
  [ "$answer" = REMOVE ] || { say "Cancelled."; exit 0; }
fi
say "Stopping and removing APK Store service..."
systemctl disable --now "$SVC" >/dev/null 2>&1 || true
rm -f "$UNIT_DIR/$SVC.service"
systemctl daemon-reload >/dev/null 2>&1 || true
say "Removing only the APK Store nginx site..."
rm -f "$NGINX_DIR/sites-enabled/$SVC" "$NGINX_DIR/sites-available/$SVC"
if command -v nginx >/dev/null 2>&1; then nginx -t >/dev/null 2>&1 && systemctl reload nginx >/dev/null 2>&1 || true; fi
say "Removing application files, account data and configuration..."
rm -rf -- "$DIR"
rm -f -- "$CONF" "$LOG" "$APT_STAMP"
rm -rf -- "$STATE"
if [ "${TEST_MODE:-0}" != 1 ]; then
  rm -f /usr/local/sbin/apk-store-update /etc/sudoers.d/apk-store-updater /etc/apk-store-updater.conf
  rm -rf /var/lib/apk-store-updater
fi
if [ "${TEST_MODE:-0}" != 1 ] && id "$RUN_USER" >/dev/null 2>&1; then userdel "$RUN_USER" >/dev/null 2>&1 || true; fi
if [ "$MODE" = full ]; then
  packages=()
  if [ -f "$PKG_MANIFEST" ]; then
    while IFS= read -r pkg; do
      [[ "$pkg" =~ ^[a-z0-9][a-z0-9+.-]*(:[a-z0-9]+)?$ ]] || continue
      if dpkg-query -W -f='${db:Status-Status}' "$pkg" 2>/dev/null | grep -qx installed; then packages+=("$pkg"); fi
    done < <(sort -u "$PKG_MANIFEST")
  fi
  other_sites=0
  if [ -d "$NGINX_DIR/sites-enabled" ]; then
    while IFS= read -r -d '' entry; do
      [ "$(basename "$entry")" = "$SVC" ] || other_sites=1
    done < <(find "$NGINX_DIR/sites-enabled" -mindepth 1 -maxdepth 1 \( -type f -o -type l \) -print0)
  fi
  if [ "$other_sites" -eq 1 ]; then
    say "Keeping nginx packages because other enabled nginx sites exist."
    filtered=()
    for pkg in "${packages[@]}"; do
      case "$pkg" in nginx*|libnginx*) ;; *) filtered+=("$pkg") ;; esac
    done
    packages=("${filtered[@]}")
  fi
  if [ "${#packages[@]}" -gt 0 ]; then
    say "Purging installer-recorded packages: ${packages[*]}"
    export DEBIAN_FRONTEND=noninteractive
    apt-get purge -y --no-remove -- "${packages[@]}"
  else
    say "No installer-owned prerequisite packages need purging."
  fi
  rm -f -- "$PKG_MANIFEST"
  say "No apt autoremove was run; unrelated packages are left untouched."
else
  say "Keeping prerequisite ownership list for a possible later full removal."
fi
say "APK Store $MODE removal completed."
