#!/usr/bin/env bash
# APK Store - one command installer (Debian / Ubuntu)
set -Eeuo pipefail
umask 022

REPO="${REPO:-Mahdibr77/apk-store}"
BRANCH="${BRANCH:-main}"
DIR="${INSTALL_DIR:-/var/www/apk-store}"
CONF="${CONF_FILE:-/etc/apk-store.conf}"
UNIT_DIR="${UNIT_DIR:-/etc/systemd/system}"
NGINX_DIR="${NGINX_DIR:-/etc/nginx}"
LOG="${LOG_FILE:-/var/log/apk-store-install.log}"
SVC=apk-store
RUN_USER=apkstore
PKG_MANIFEST="${PKG_MANIFEST:-/var/lib/apk-store-installed-packages.txt}"
TMP=""
UI="${UI_LANG:-}"
STEP=0
STEPS=6

C=$'\033[38;5;81m'; G=$'\033[38;5;84m'; Y=$'\033[38;5;221m'; R=$'\033[38;5;203m'; M=$'\033[38;5;141m'; D=$'\033[38;5;245m'; B=$'\033[1m'; N=$'\033[0m'

# t "English" "Finglish"
t()    { if [ "$UI" = fa ]; then printf '%s' "$2"; else printf '%s' "$1"; fi; }
ok()   { printf '  %s✔%s  %s\n' "$G$B" "$N" "$*"; }
warn() { printf '  %s▲%s  %s\n' "$Y$B" "$N" "$*"; }
die()  { printf '\n  %s✖  %s%s\n\n' "$R$B" "$*" "$N" >&2; exit 1; }
line() { printf '  %s%s%s\n' "$D" "────────────────────────────────────────────────────" "$N"; }
step() { STEP=$((STEP + 1)); printf '\n  %s▍ %s/%s%s  %s%s%s\n' "$M$B" "$STEP" "$STEPS" "$N" "$B" "$*" "$N"; line; }
ask()  { local __v; IFS= read -r -p "  ${C}❯${N} $2" __v </dev/tty || die "No terminal."; printf -v "$1" '%s' "$__v"; }
asks() { local __v; IFS= read -r -s -p "  ${C}❯${N} $2" __v </dev/tty || die "No terminal."; echo >/dev/tty; printf -v "$1" '%s' "$__v"; }

# run "message" command... : اجرا با انیمیشن؛ خروجی در فایل لاگ
run() {
  local msg="$1" i=0; local -a fr=(⠋ ⠙ ⠹ ⠸ ⠼ ⠴ ⠦ ⠧ ⠇ ⠏); shift
  "$@" >>"$LOG" 2>&1 </dev/null &
  local pid=$!
  while kill -0 "$pid" 2>/dev/null; do
    if [ -t 1 ]; then printf '\r  %s%s%s  %s' "$C" "${fr[i++ % 10]}" "$N" "$msg"; fi
    sleep 0.15
  done
  [ -t 1 ] && printf '\r\033[K'
  if wait "$pid"; then ok "$msg"; else
    printf '  %s✖%s  %s\n\n' "$R$B" "$N" "$msg"; tail -n 15 "$LOG" | sed 's/^/    /'
    die "$(t "Failed. Full log: $LOG" "Nasb shekast khord. Log kamel: $LOG")"
  fi
}

banner() {
  local P=$'\033[38;5;141m'
  printf '\n'
  printf '%s%s' "$P" "$B"
  cat <<'ART'
      _    ____  _  __  ____  _
     / \  |  _ \| |/ / / ___|| |_ ___  _ __ ___
    / _ \ | |_) | ' /  \___ \| __/ _ \| '__/ _ \
   / ___ \|  __/| . \   ___) | || (_) | | |  __/
  /_/   \_\_|   |_|\_\ |____/ \__\___/|_|  \___|
ART
  printf '%s' "$N"
  printf '  %s╭─%s %sOne-command installer%s  %s·%s  Ubuntu / Debian\n' "$D" "$N" "$C$B" "$N" "$D" "$N"
  printf '  %s╰────────────────────────────────────────────────────────%s\n' "$D" "$N"
}

# نقشه‌ی نصب: قبل از شروع، کاربر می‌بینه چی نصب میشه
show_plan() {
  printf '\n  %s%s%s\n' "$B" "$(t "What will be installed" "Chi nasb mishe")" "$N"
  line
  printf '   %s•%s  %s\n' "$C" "$N" "$(t "Node.js 24 (only if missing)" "Node.js 24 (faghat agar nabood)")"
  printf '   %s•%s  %s\n' "$C" "$N" "$(t "APK Store app in $DIR" "Barname-ye APK Store dar $DIR")"
  printf '   %s•%s  %s\n' "$C" "$N" "$(t "System service '$SVC' (restarts on crash)" "Service-ye system '$SVC' (dar surat-e crash dobare rooshan mishe)")"
  printf '   %s•%s  %s\n' "$C" "$N" "$(t "nginx as the web server" "nginx be onvan-e web server")"
  printf '   %s•%s  %s\n\n' "$C" "$N" "$(t "Free SSL (Let's Encrypt), only when you use a domain" "SSL-e rayegan (Let's Encrypt)، faghat vaghti domain dari")"
}

choose_language() {
  [ -n "$UI" ] && return
  printf '\n    %s1%s   English\n    %s2%s   Farsi  %s(Farsi ba horoof-e englisi)%s\n\n' "$C$B" "$N" "$C$B" "$N" "$D" "$N"
  local n; ask n "Language / Zaban [1-2]: "
  if [ "$n" = 2 ]; then UI=fa; else UI=en; fi
}

ask_domain() {
  if [ -z "${DOMAIN+x}" ]; then
    echo
    ask DOMAIN "$(t "Domain (press Enter to use the server IP): " "Domain (agar nadari Enter bezan ta ba IP-ye server bashe): ")"
  fi
  DOMAIN="$(printf '%s' "$DOMAIN" | tr 'A-Z' 'a-z' | sed -E 's#^https?://##; s#/.*$##; s/[[:space:]]//g')"
  if [ -n "$DOMAIN" ]; then
    [[ "$DOMAIN" =~ ^([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$ ]] || die "$(t "Invalid domain: $DOMAIN" "Domain eshtebahe: $DOMAIN")"
    if [ -z "${EMAIL+x}" ]; then ask EMAIL "$(t "Email for SSL notices (optional): " "Email baraye SSL (ekhtiari): ")"; fi
  fi
}

# بدون دامنه، رمز مدیر و کوکی ورود روی HTTP ارسال می‌شوند؛ قبل از ادامه باید تأیید کنند
confirm_http() {
  [ -n "${ALLOW_HTTP:-}" ] && return 0
  warn "$(t "No domain: the admin password and login cookie would travel without encryption." "Bedoon-e domain: ramz-e modir va kookie-ye vorood ramznegari nemishan.")"
  local a; ask a "$(t "Continue without HTTPS? [y/N]: " "Bedoon-e HTTPS edame bedam? [y/N]: ")"
  case "$a" in
    y|Y|yes|YES|bale|Bale) ;;
    *) die "$(t "Stopped. Set a domain (DOMAIN=example.com) and run again, or set ALLOW_HTTP=1 to skip this." "Mota'lagh shod. Domain bezan (DOMAIN=example.com) va dobare ejra kon, ya ALLOW_HTTP=1 bezan.")" ;;
  esac
}

record_packages() {
  mkdir -p "$(dirname "$PKG_MANIFEST")"
  touch "$PKG_MANIFEST"
  local p
  for p in "$@"; do grep -Fxq "$p" "$PKG_MANIFEST" || printf '%s\n' "$p" >>"$PKG_MANIFEST"; done
}

# Record every package newly installed by this installer, including dependencies.
install_tracked_packages() {
  local before after
  before="$(dpkg-query -W -f='${binary:Package}\n' 2>/dev/null | sort -u || true)"
  apt-get install -y -qq "$@"
  after="$(dpkg-query -W -f='${binary:Package}\n' 2>/dev/null | sort -u || true)"
  while IFS= read -r p; do
    [ -n "$p" ] && record_packages "$p"
  done < <(comm -13 <(printf '%s\n' "$before") <(printf '%s\n' "$after"))
}

install_node() {
  curl -fsSL https://deb.nodesource.com/setup_24.x | bash -
  install_tracked_packages nodejs
}

# بسته‌ای که از قبل نصب باشد رد می‌شود؛ فقط بسته‌های ناقص نصب می‌شوند
pkg_missing() {
  local p status
  for p in "$@"; do
    status="$(dpkg-query -W -f='${db:Status-Status}' "$p" 2>/dev/null || true)"
    [ "$status" = installed ] || printf '%s\n' "$p"
  done
}

install_packages() {
  export DEBIAN_FRONTEND=noninteractive
  # Update/upgrade once per 24 hours. Interrupted runs do not write the timestamp.
  local apt_stamp="/var/lib/apk-store-apt-upgrade.timestamp" now last
  now="$(date +%s)"
  last="$(cat "$apt_stamp" 2>/dev/null || echo 0)"
  if ! [[ "$last" =~ ^[0-9]+$ ]] || [ "$((now - last))" -ge 86400 ] || [ "$last" -gt "$now" ]; then
    run "$(t "Updating package lists" "Be-rooz kardan-e list-e package-ha")" apt-get update
    run "$(t "Upgrading installed packages" "Ertegha-ye package-haye nasb-shode")" apt-get upgrade -y
    printf '%s\n' "$now" >"$apt_stamp"
  else
    ok "$(t "APT update/upgrade completed within the last 24 hours; skipped" "APT dar ۲۴ saat gozashte anjam shode; rad shod")"
  fi
  local missing; missing="$(pkg_missing curl ca-certificates tar openssl nginx)"
  if [ -n "$missing" ]; then
    run "$(t "Updating package list" "Be-rooz kardan-e list-e package-ha")" apt-get update -qq
    # shellcheck disable=SC2086
    readarray -t to_install <<<"$missing"
    run "$(t "Installing nginx and tools" "Nasb-e nginx va abzar-ha")" install_tracked_packages "${to_install[@]}"
  else
    ok "$(t "nginx and tools already installed" "nginx va abzar-ha ghablan nasb shode")"
  fi
  local major=0
  if command -v node >/dev/null 2>&1; then
    major="$(node -p 'Number(process.versions.node.split(".")[0])' 2>/dev/null || echo 0)"
  fi
  if [ "$major" -lt 24 ] || ! command -v npm >/dev/null 2>&1; then
    run "$(t "Installing Node.js 24" "Nasb-e Node.js 24")" install_node
  else
    ok "$(t "Node.js is already installed" "Node.js ghablan nasb shode")"
  fi
}

# REF مثلاً refs/tags/v2.0.0 یا یک commit ثابت؛ پیش‌فرض آخرین نسخه‌ی شاخه‌ی BRANCH
download() { curl -fsSL "https://github.com/$REPO/archive/${REF:-refs/heads/$BRANCH}.tar.gz" | tar -xz -C "$TMP" --strip-components=1; }

get_source() {
  local self="${BASH_SOURCE[0]:-}"
  if [ -n "$self" ] && [ -f "$(dirname "$self")/server.js" ]; then
    SRC="$(cd "$(dirname "$self")" && pwd)"
  else
    TMP="$(mktemp -d)"
    run "$(t "Downloading from GitHub" "Download az GitHub")" download
    SRC="$TMP"
  fi
  [ -f "$SRC/server.js" ] || die "server.js not found."
}

backup() {
  local bk stamp; stamp="$(date +%Y%m%d-%H%M%S)"; bk="/root/apk-store-backup-$stamp.tar.gz"
  [ -n "${BACKUP_DIR:-}" ] && bk="$BACKUP_DIR/backup.tar.gz"
  local -a items=()
  [ -d "$DIR/data" ] && items+=(data)
  [ -f "$DIR/.env" ] && items+=(.env)
  [ "${#items[@]}" -gt 0 ] || die "$(t "No data or .env found to back up." "Data ya .env baraye backup peyda nashod.")"
  mkdir -p "$(dirname "$bk")"
  (umask 077; tar -C "$DIR" -czf "$bk" "${items[@]}")
  ok "$(t "Backup saved: $bk" "Backup zakhire shod: $bk")"
}

copy_files() {
  mkdir -p "$DIR"
  if [ "$SRC" != "$DIR" ]; then
    # --no-overwrite-dir: مجوز پوشه‌ی موقت روی پوشه‌ی نصب نمی‌نشیند
    tar -C "$SRC" --exclude=./data --exclude=./uploads --exclude=./.env --exclude=./node_modules --exclude=./.git -cf - . | tar -C "$DIR" --no-same-owner --no-overwrite-dir -xf -
  fi
  ok "$(t "Files copied to $DIR" "File-ha copy shodan be $DIR")"
  run "$(t "Installing Node packages" "Nasb-e package-haye Node")" npm ci --prefix "$DIR" --omit=dev --no-audit --no-fund
  mkdir -p "$DIR/data" "$DIR/uploads"
}

pick_port() {
  PORT=3000
  while (exec 3<>"/dev/tcp/127.0.0.1/$PORT") 2>/dev/null; do PORT=$((PORT + 1)); done
}

set_env() {
  if grep -q "^$1=" "$DIR/.env"; then sed -i "s|^$1=.*|$1=$2|" "$DIR/.env"; else echo "$1=$2" >>"$DIR/.env"; fi
}

write_env() {
  if [ ! -f "$DIR/.env" ]; then
    pick_port
    ( umask 077; cat >"$DIR/.env" <<EOF
PORT=$PORT
SESSION_SECRET=$(openssl rand -hex 32)
COOKIE_SECURE=false
TRUST_PROXY=1
MAX_FILE_MB=1024
EOF
    )
  else
    local ports
    ports="$(sed -n 's/^PORT=//p' "$DIR/.env" | tail -n1)"
    if [ -z "$ports" ]; then
      PORT=3000
    elif [[ "$ports" =~ ^[0-9]{1,5}$ ]] && [ "$ports" -ge 1 ] && [ "$ports" -le 65535 ]; then
      PORT="$ports"
    else
      die "$(t "Invalid PORT in $DIR/.env (expected 1-65535)." "PORT dar .env eshtebahe; bayad 1 ta 65535 bashe.")"
    fi
    # Remove obsolete HOST overrides; server.js always binds to 127.0.0.1.
    sed -i '/^HOST=/d' "$DIR/.env"
    grep -Eq '^SESSION_SECRET=.{24,} "$(t "SESSION_SECRET is missing or too short in .env." "SESSION_SECRET dar .env vojood nadarad ya kootah ast.")"
  fi
}

# کد برای همه خواندنی و فقط برای root نوشتنی؛ data و uploads فقط برای سرویس
fix_permissions() {
  id "$RUN_USER" >/dev/null 2>&1 || useradd --system --no-create-home --shell /usr/sbin/nologin "$RUN_USER"
  chown -R root:root "$DIR"
  chmod -R u=rwX,go=rX "$DIR"
  chmod 755 "$DIR"
  chown -R "$RUN_USER:$RUN_USER" "$DIR/data" "$DIR/uploads"
  chmod -R u=rwX,g=rX,o= "$DIR/data" "$DIR/uploads"
  chown "root:$RUN_USER" "$DIR/.env"; chmod 640 "$DIR/.env"
  local p="$DIR"
  while [ "$p" != / ]; do p="$(dirname "$p")"; [ "$p" = / ] || chmod o+x "$p"; done
  runuser -u "$RUN_USER" -- sh -c 'cd "$1" && test -r server.js && test -r .env && test -r node_modules && test -w data' sh "$DIR" \
    || die "$(t "The service user cannot access $DIR" "Karbar-e service be $DIR dastresi nadare")"
  ok "$(t "Permissions set and verified" "Mojavez-ha tanzim va barresi shodan")"
}

setup_service() {
  cat >"$UNIT_DIR/$SVC.service" <<EOF
[Unit]
Description=APK Store
After=network.target

[Service]
User=$RUN_USER
Group=$RUN_USER
WorkingDirectory=$DIR
ExecStart=$(command -v node) server.js
Restart=always
RestartSec=3
NoNewPrivileges=true
PrivateTmp=true
ProtectSystem=full
ProtectHome=true

[Install]
WantedBy=multi-user.target
EOF
  run "$(t "Starting the service" "Roshan kardan-e service")" sh -c "systemctl daemon-reload && systemctl enable $SVC && systemctl restart $SVC"
}

setup_nginx() {
  local name="${DOMAIN:-_}" def=""
  mkdir -p "$NGINX_DIR/sites-available" "$NGINX_DIR/sites-enabled"
  if [ -z "$DOMAIN" ]; then def=" default_server"; rm -f "$NGINX_DIR/sites-enabled/default"; fi
  cat >"$NGINX_DIR/sites-available/$SVC" <<EOF
server {
    listen 80$def;
    listen [::]:80$def;
    server_name $name;
    client_max_body_size 20m;

    # Full backup uploads are streamed directly to the app; the app enforces its own size limit.
    location = /api/admin/backup/restore {
        client_max_body_size 20g;
        proxy_pass http://127.0.0.1:$PORT;
        proxy_http_version 1.1;
        proxy_set_header Host \$http_host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_request_buffering off;
        proxy_buffering off;
        proxy_read_timeout 1800s;
        proxy_send_timeout 1800s;
    }

    location / {
        proxy_pass http://127.0.0.1:$PORT;
        proxy_http_version 1.1;
        proxy_set_header Host \$http_host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_request_buffering off;
        proxy_buffering off;
        proxy_read_timeout 600s;
        proxy_send_timeout 600s;
    }
}
EOF
  ln -sfn "$NGINX_DIR/sites-available/$SVC" "$NGINX_DIR/sites-enabled/$SVC"
  run "$(t "Configuring nginx" "Tanzim-e nginx")" sh -c 'nginx -t && systemctl enable nginx && systemctl restart nginx'
  if command -v ufw >/dev/null && [[ "$(ufw status 2>/dev/null)" == *"Status: active"* ]]; then
    ufw allow 80/tcp >/dev/null; ufw allow 443/tcp >/dev/null
  fi
}

setup_ssl() {
  SCHEME=http
  set_env COOKIE_SECURE false
  if [ -n "$DOMAIN" ]; then
    local cb; cb="$(pkg_missing certbot python3-certbot-nginx)"
    if [ -n "$cb" ]; then
      run "$(t "Refreshing package list for Certbot" "Be-rooz kardan-e list baraye Certbot")" apt-get update
      cb="$(pkg_missing certbot python3-certbot-nginx)"
    fi
    if [ -n "$cb" ]; then
      # shellcheck disable=SC2086
      readarray -t certbot_packages <<<"$cb"
      run "$(t "Installing certbot" "Nasb-e certbot")" install_tracked_packages "${certbot_packages[@]}"
    else
      ok "$(t "certbot already installed" "certbot ghablan nasb shode")"
    fi
    local mail=(--register-unsafely-without-email)
    [ -n "${EMAIL:-}" ] && mail=(-m "$EMAIL")
    if certbot --nginx -n --agree-tos --redirect --keep-until-expiring "${mail[@]}" -d "$DOMAIN" >>"$LOG" 2>&1; then
      SCHEME=https; set_env COOKIE_SECURE true
      ok "$(t "SSL certificate installed" "Govahi-ye SSL nasb shod")"
    else
      warn "$(t "SSL failed. Check the domain DNS and ports 80/443, then run again." "SSL anjam nashod. DNS-e domain va port 80/443 ro check kon va dobare ejra kon.")"
      warn "$(t "The site works over HTTP (not encrypted)." "Felan site ba HTTP kar mikone (ramznegari nadare).")"
    fi
  else
    warn "$(t "No domain: the connection is not encrypted." "Bedoon-e domain: ertebat ramznegari nemishe.")"
  fi
  systemctl restart "$SVC"
}

health_check() {
  local i
  for i in $(seq 1 20); do
    if curl -fs -o /dev/null "http://127.0.0.1:$PORT/" &&
       curl -fs -o /dev/null "http://127.0.0.1:$PORT/admin.html" &&
       curl -fs -o /dev/null "http://127.0.0.1:$PORT/api/apps"; then
      ok "$(t "Site, admin panel and public API are responding" "Site, panel va API javab midan")"
      return
    fi
    sleep 1
  done
  journalctl -u "$SVC" -n 15 --no-pager 2>/dev/null | sed 's/^/    /' || true
  die "$(t "The service did not start. See the messages above." "Service roshan nashod. Payam-haye bala ro bebin.")"
}

finish() {
  local host="${DOMAIN:-$(hostname -I | awk '{print $1}')}"
  printf '\n  %s╭─ %s✔  %s%s\n' "$G" "$B" "$(t "Installation complete" "Nasb ba movafaghiat tamam shod")" "$N"
  printf '  %s│%s\n' "$G" "$N"
  printf '  %s│%s  %-9s %s%s://%s/%s\n' "$G" "$N" "$(t "Site" "Site")" "$C" "$SCHEME" "$host" "$N"
  printf '  %s│%s  %-9s %s%s://%s/admin.html%s\n' "$G" "$N" "$(t "Panel" "Panel")" "$C" "$SCHEME" "$host" "$N"
  printf '  %s│%s\n' "$G" "$N"
  printf '  %s│%s  %s%-9s%s systemctl restart %s\n' "$G" "$N" "$D" "$(t "Restart" "Restart")" "$N" "$SVC"
  printf '  %s│%s  %s%-9s%s journalctl -u %s -n 50\n' "$G" "$N" "$D" "$(t "Logs" "Log-ha")" "$N" "$SVC"
  printf '  %s╰────────────────────────────────────────────────%s\n\n' "$G" "$N"
}

# ── جریان اصلی نصب ──────────────────────────────────────────
# ۱) تنظیمات  ۲) پیش‌نیازها  ۳) برنامه  ۴) سرویس و دسترسی  ۵) وب‌سرور و SSL  ۶) بررسی نهایی
# ── ادامه‌ی نصب بعد از قطع SSH ───────────────────────────────
# هر مرحله بعد از موفقیت یک نشانه می‌گذارد؛ اجرای دوباره از همان‌جا ادامه می‌دهد.
STATE="${STATE_DIR:-/var/lib/apk-store-install}"
PIDFILE="$STATE/install.pid"

TAILPID=""
cleanup() {
  [ -z "$TAILPID" ] || { kill "$TAILPID" 2>/dev/null || true; wait "$TAILPID" 2>/dev/null || true; }
  [ -z "$TMP" ] || rm -rf "$TMP"
  rm -f "$PIDFILE"
}

# اجرای یک مرحله؛ اگر قبلاً انجام شده باشد رد می‌شود
stage() {
  local key="$1" label="$2"; shift 2
  step "$label"
  if [ -f "$STATE/$key.done" ]; then
    ok "$(t "Already done earlier, skipped" "Ghablan anjam shode, rad shod")"
    return 0
  fi
  "$@"
  : >"$STATE/$key.done"
}

application_stage() {
  get_source
  [ "$fresh" -eq 0 ] && backup
  copy_files
  write_env
  return 0
}

service_stage() { fix_permissions; setup_service; }
web_stage()     { setup_nginx; setup_ssl; }

# اگر نصب از قبل در پس‌زمینه در حال اجراست، فقط لاگ آن را نشان می‌دهیم
follow_running() {
  local pid; pid="$(cat "$PIDFILE" 2>/dev/null || echo 0)"
  printf '\n  %s↻%s  %s\n\n' "$C$B" "$N" "$(t "Installation is still running in the background (pid $pid). Showing its log..." "Nasb dar pas-zamine hanooz dar hal-e ejra ast (pid $pid). Log neshon dade mishe...")"
  tail -n 40 -f "$LOG" &
  local tp=$!
  while kill -0 "$pid" 2>/dev/null; do sleep 2; done
  sleep 1; kill "$tp" 2>/dev/null || true; wait "$tp" 2>/dev/null || true
  printf '\n  %s%s%s\n\n' "$D" "$(t "The background installation has finished." "Nasb-e pas-zamine tamam shod.")" "$N"
}

choose_action() {
  local choice source_ref tmp rc
  printf '\n  %sAPK Store%s\n\n  1) Install / update\n  2) Remove application only (keep prerequisites)\n  3) Full removal (application + installer-added prerequisites)\n  0) Exit\n\n' "$B" "$N"
  ask choice "Choose [0-3]: "
  case "$choice" in
    1) return 0 ;;
    2|3)
      source_ref="${REF:-$BRANCH}"
      tmp="$(mktemp)"
      curl -fsSL "https://raw.githubusercontent.com/$REPO/$source_ref/uninstall.sh" -o "$tmp" || die "Could not download uninstall.sh. No changes were made."
      if [ "$choice" = 2 ]; then bash "$tmp" app-only; rc=$?; else bash "$tmp" full; rc=$?; fi
      rm -f "$tmp"
      [ "$rc" -eq 0 ] && return 42
      return "$rc"
      ;;
    0) exit 0 ;;
    *) die "Invalid choice." ;;
  esac
}

main() {
  [ "$(id -u)" -eq 0 ] || die "Run as root (use sudo)."
  command -v apt-get >/dev/null || die "Only Debian / Ubuntu are supported."
  if choose_action; then :; else
    local action_rc=$?
    [ "$action_rc" -eq 42 ] && return 0
    return "$action_rc"
  fi
  # قطع SSH نباید نصب را متوقف کند؛ پس از سؤال‌ها، خروجی به لاگ می‌رود
  trap '' HUP
  mkdir -p "$STATE"
  # اگر نصب دیگری در حال اجراست، فقط لاگش را نشان بده (و pid آن را پاک نکن)
  exec 9>"$STATE/install.lock"
  if ! flock -n 9; then
    if [ -f "$PIDFILE" ] && kill -0 "$(cat "$PIDFILE" 2>/dev/null)" 2>/dev/null; then
      follow_running
      return 0
    fi
    die "$(t "Another installer process holds the lock. Check $LOG." "Yek nasb-konande dige dar hale ejrast. Log ro check kon: $LOG")"
  fi
  trap cleanup EXIT
  local resuming=0; [ -n "$(ls -A "$STATE" 2>/dev/null)" ] && resuming=1
  if [ "$resuming" -eq 1 ]; then printf '\n--- resumed %s ---\n' "$(date)" >>"$LOG"; else : >"$LOG"; fi
  echo $$ >"$PIDFILE"
  local fresh=1
  if [ -e "$DIR/data/users.json" ]; then
    [ -s "$DIR/data/users.json" ] || die "$(t "Existing users.json is empty; refusing to overwrite account data." "users.json khali ast; baraye hefz-e etelaat edame nemidaham.")"
    command -v python3 >/dev/null 2>&1 || die "$(t "Python 3 is required to validate the existing users file safely." "Baraye barresi-e amn-e users.json, Python 3 lazem ast.")"
    python3 - "$DIR/data/users.json" <<'PY' || die "$(t "Existing users.json is invalid or has no manager account. Restore a backup before updating." "users.json mojood eshtebahe ya hesab-e modir nadarad; ghabl az update backup ra bargardaan.")"
import json, sys
with open(sys.argv[1], encoding="utf-8") as f:
    users = json.load(f)
if not isinstance(users, list) or not any(
    isinstance(u, dict) and u.get("role") == "manager" and u.get("id") and u.get("hash")
    for u in users
):
    raise SystemExit(1)
PY
    fresh=0
  fi

  banner
  if [ -f "$CONF" ]; then
    [ -n "$UI" ] || UI="$(sed -n 's/^UI=//p' "$CONF")"
    if [ -z "${DOMAIN+x}" ]; then DOMAIN="$(sed -n 's/^DOMAIN=//p' "$CONF")"; EMAIL="$(sed -n 's/^EMAIL=//p' "$CONF")"; fi
  fi
  choose_language
  show_plan

  step "$(t "Settings" "Tanzimat")"
  ask_domain
  if [ "$fresh" -eq 1 ] && [ -z "$DOMAIN" ]; then confirm_http; fi
  if [ "$fresh" -eq 0 ]; then ok "$(t "Existing install: updating, your data is kept" "Nasb-e ghabli peyda shod: update mishe va etelaat mimoone")"; fi

  # جواب‌ها ذخیره می‌شوند تا در ادامه دوباره پرسیده نشوند
  printf 'UI=%s\nDOMAIN=%s\nEMAIL=%s\n' "$UI" "$DOMAIN" "${EMAIL:-}" >"$CONF"

  # از اینجا به بعد خروجی در لاگ است؛ اگر ترمینال وصل باشد، همان‌جا دنبال می‌شود
  exec >>"$LOG" 2>&1
  tail -n 0 -f "$LOG" >/dev/tty 2>/dev/null &
  TAILPID=$!

  stage prereq "$(t "Prerequisites" "Pish-niaz-ha")" install_packages
  stage app    "$(t "Application" "Barname")"       application_stage
  # A resumed run may skip the app stage; restore PORT from the preserved .env.
  write_env
  stage svc    "$(t "Service and permissions" "Service va mojavez-ha")" service_stage
  stage web    "$(t "Web server and SSL" "Web server va SSL")" web_stage
  stage check  "$(t "Final check" "Barresi-ye akhar")" health_check

  finish
  sleep 1
  [ -z "$TAILPID" ] || { kill "$TAILPID" 2>/dev/null || true; wait "$TAILPID" 2>/dev/null || true; TAILPID=""; }
  rm -rf "$STATE"   # نصب کامل شد؛ دفعه‌ی بعد به‌عنوان به‌روزرسانی اجرا می‌شود
}

main "$@"
 "$DIR/.env" || die "$(t "SESSION_SECRET is missing or too short in .env." "SESSION_SECRET dar .env vojood nadarad ya kootah ast.")"
  fi
}

# کد برای همه خواندنی و فقط برای root نوشتنی؛ data و uploads فقط برای سرویس
fix_permissions() {
  id "$RUN_USER" >/dev/null 2>&1 || useradd --system --no-create-home --shell /usr/sbin/nologin "$RUN_USER"
  chown -R root:root "$DIR"
  chmod -R u=rwX,go=rX "$DIR"
  chmod 755 "$DIR"
  chown -R "$RUN_USER:$RUN_USER" "$DIR/data" "$DIR/uploads"
  chmod -R u=rwX,g=rX,o= "$DIR/data" "$DIR/uploads"
  chown "root:$RUN_USER" "$DIR/.env"; chmod 640 "$DIR/.env"
  local p="$DIR"
  while [ "$p" != / ]; do p="$(dirname "$p")"; [ "$p" = / ] || chmod o+x "$p"; done
  runuser -u "$RUN_USER" -- sh -c 'cd "$1" && test -r server.js && test -r .env && test -r node_modules && test -w data' sh "$DIR" \
    || die "$(t "The service user cannot access $DIR" "Karbar-e service be $DIR dastresi nadare")"
  ok "$(t "Permissions set and verified" "Mojavez-ha tanzim va barresi shodan")"
}

setup_service() {
  cat >"$UNIT_DIR/$SVC.service" <<EOF
[Unit]
Description=APK Store
After=network.target

[Service]
User=$RUN_USER
Group=$RUN_USER
WorkingDirectory=$DIR
ExecStart=$(command -v node) server.js
Restart=always
RestartSec=3
NoNewPrivileges=true
PrivateTmp=true
ProtectSystem=full
ProtectHome=true

[Install]
WantedBy=multi-user.target
EOF
  run "$(t "Starting the service" "Roshan kardan-e service")" sh -c "systemctl daemon-reload && systemctl enable $SVC && systemctl restart $SVC"
}

setup_nginx() {
  local name="${DOMAIN:-_}" def=""
  mkdir -p "$NGINX_DIR/sites-available" "$NGINX_DIR/sites-enabled"
  if [ -z "$DOMAIN" ]; then def=" default_server"; rm -f "$NGINX_DIR/sites-enabled/default"; fi
  cat >"$NGINX_DIR/sites-available/$SVC" <<EOF
server {
    listen 80$def;
    listen [::]:80$def;
    server_name $name;
    client_max_body_size 20m;

    # Full backup uploads are streamed directly to the app; the app enforces its own size limit.
    location = /api/admin/backup/restore {
        client_max_body_size 20g;
        proxy_pass http://127.0.0.1:$PORT;
        proxy_http_version 1.1;
        proxy_set_header Host \$http_host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_request_buffering off;
        proxy_buffering off;
        proxy_read_timeout 1800s;
        proxy_send_timeout 1800s;
    }

    location / {
        proxy_pass http://127.0.0.1:$PORT;
        proxy_http_version 1.1;
        proxy_set_header Host \$http_host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_request_buffering off;
        proxy_buffering off;
        proxy_read_timeout 600s;
        proxy_send_timeout 600s;
    }
}
EOF
  ln -sfn "$NGINX_DIR/sites-available/$SVC" "$NGINX_DIR/sites-enabled/$SVC"
  run "$(t "Configuring nginx" "Tanzim-e nginx")" sh -c 'nginx -t && systemctl enable nginx && systemctl restart nginx'
  if command -v ufw >/dev/null && [[ "$(ufw status 2>/dev/null)" == *"Status: active"* ]]; then
    ufw allow 80/tcp >/dev/null; ufw allow 443/tcp >/dev/null
  fi
}

setup_ssl() {
  SCHEME=http
  set_env COOKIE_SECURE false
  if [ -n "$DOMAIN" ]; then
    local cb; cb="$(pkg_missing certbot python3-certbot-nginx)"
    if [ -n "$cb" ]; then
      run "$(t "Refreshing package list for Certbot" "Be-rooz kardan-e list baraye Certbot")" apt-get update
      cb="$(pkg_missing certbot python3-certbot-nginx)"
    fi
    if [ -n "$cb" ]; then
      # shellcheck disable=SC2086
      readarray -t certbot_packages <<<"$cb"
      run "$(t "Installing certbot" "Nasb-e certbot")" install_tracked_packages "${certbot_packages[@]}"
    else
      ok "$(t "certbot already installed" "certbot ghablan nasb shode")"
    fi
    local mail=(--register-unsafely-without-email)
    [ -n "${EMAIL:-}" ] && mail=(-m "$EMAIL")
    if certbot --nginx -n --agree-tos --redirect --keep-until-expiring "${mail[@]}" -d "$DOMAIN" >>"$LOG" 2>&1; then
      SCHEME=https; set_env COOKIE_SECURE true
      ok "$(t "SSL certificate installed" "Govahi-ye SSL nasb shod")"
    else
      warn "$(t "SSL failed. Check the domain DNS and ports 80/443, then run again." "SSL anjam nashod. DNS-e domain va port 80/443 ro check kon va dobare ejra kon.")"
      warn "$(t "The site works over HTTP (not encrypted)." "Felan site ba HTTP kar mikone (ramznegari nadare).")"
    fi
  else
    warn "$(t "No domain: the connection is not encrypted." "Bedoon-e domain: ertebat ramznegari nemishe.")"
  fi
  systemctl restart "$SVC"
}

health_check() {
  local i
  for i in $(seq 1 20); do
    if curl -fs -o /dev/null "http://127.0.0.1:$PORT/" &&
       curl -fs -o /dev/null "http://127.0.0.1:$PORT/admin.html" &&
       curl -fs -o /dev/null "http://127.0.0.1:$PORT/api/apps"; then
      ok "$(t "Site, admin panel and public API are responding" "Site, panel va API javab midan")"
      return
    fi
    sleep 1
  done
  journalctl -u "$SVC" -n 15 --no-pager 2>/dev/null | sed 's/^/    /' || true
  die "$(t "The service did not start. See the messages above." "Service roshan nashod. Payam-haye bala ro bebin.")"
}

finish() {
  local host="${DOMAIN:-$(hostname -I | awk '{print $1}')}"
  printf '\n  %s╭─ %s✔  %s%s\n' "$G" "$B" "$(t "Installation complete" "Nasb ba movafaghiat tamam shod")" "$N"
  printf '  %s│%s\n' "$G" "$N"
  printf '  %s│%s  %-9s %s%s://%s/%s\n' "$G" "$N" "$(t "Site" "Site")" "$C" "$SCHEME" "$host" "$N"
  printf '  %s│%s  %-9s %s%s://%s/admin.html%s\n' "$G" "$N" "$(t "Panel" "Panel")" "$C" "$SCHEME" "$host" "$N"
  printf '  %s│%s\n' "$G" "$N"
  printf '  %s│%s  %s%-9s%s systemctl restart %s\n' "$G" "$N" "$D" "$(t "Restart" "Restart")" "$N" "$SVC"
  printf '  %s│%s  %s%-9s%s journalctl -u %s -n 50\n' "$G" "$N" "$D" "$(t "Logs" "Log-ha")" "$N" "$SVC"
  printf '  %s╰────────────────────────────────────────────────%s\n\n' "$G" "$N"
}

# ── جریان اصلی نصب ──────────────────────────────────────────
# ۱) تنظیمات  ۲) پیش‌نیازها  ۳) برنامه  ۴) سرویس و دسترسی  ۵) وب‌سرور و SSL  ۶) بررسی نهایی
# ── ادامه‌ی نصب بعد از قطع SSH ───────────────────────────────
# هر مرحله بعد از موفقیت یک نشانه می‌گذارد؛ اجرای دوباره از همان‌جا ادامه می‌دهد.
STATE="${STATE_DIR:-/var/lib/apk-store-install}"
PIDFILE="$STATE/install.pid"

TAILPID=""
cleanup() {
  [ -z "$TAILPID" ] || { kill "$TAILPID" 2>/dev/null || true; wait "$TAILPID" 2>/dev/null || true; }
  [ -z "$TMP" ] || rm -rf "$TMP"
  rm -f "$PIDFILE"
}

# اجرای یک مرحله؛ اگر قبلاً انجام شده باشد رد می‌شود
stage() {
  local key="$1" label="$2"; shift 2
  step "$label"
  if [ -f "$STATE/$key.done" ]; then
    ok "$(t "Already done earlier, skipped" "Ghablan anjam shode, rad shod")"
    return 0
  fi
  "$@"
  : >"$STATE/$key.done"
}

application_stage() {
  get_source
  [ "$fresh" -eq 0 ] && backup
  copy_files
  write_env
  return 0
}

service_stage() { fix_permissions; setup_service; }
web_stage()     { setup_nginx; setup_ssl; }

# اگر نصب از قبل در پس‌زمینه در حال اجراست، فقط لاگ آن را نشان می‌دهیم
follow_running() {
  local pid; pid="$(cat "$PIDFILE" 2>/dev/null || echo 0)"
  printf '\n  %s↻%s  %s\n\n' "$C$B" "$N" "$(t "Installation is still running in the background (pid $pid). Showing its log..." "Nasb dar pas-zamine hanooz dar hal-e ejra ast (pid $pid). Log neshon dade mishe...")"
  tail -n 40 -f "$LOG" &
  local tp=$!
  while kill -0 "$pid" 2>/dev/null; do sleep 2; done
  sleep 1; kill "$tp" 2>/dev/null || true; wait "$tp" 2>/dev/null || true
  printf '\n  %s%s%s\n\n' "$D" "$(t "The background installation has finished." "Nasb-e pas-zamine tamam shod.")" "$N"
}

choose_action() {
  local choice source_ref tmp rc
  printf '\n  %sAPK Store%s\n\n  1) Install / update\n  2) Remove application only (keep prerequisites)\n  3) Full removal (application + installer-added prerequisites)\n  0) Exit\n\n' "$B" "$N"
  ask choice "Choose [0-3]: "
  case "$choice" in
    1) return 0 ;;
    2|3)
      source_ref="${REF:-$BRANCH}"
      tmp="$(mktemp)"
      curl -fsSL "https://raw.githubusercontent.com/$REPO/$source_ref/uninstall.sh" -o "$tmp" || die "Could not download uninstall.sh. No changes were made."
      if [ "$choice" = 2 ]; then bash "$tmp" app-only; rc=$?; else bash "$tmp" full; rc=$?; fi
      rm -f "$tmp"
      [ "$rc" -eq 0 ] && return 42
      return "$rc"
      ;;
    0) exit 0 ;;
    *) die "Invalid choice." ;;
  esac
}

main() {
  [ "$(id -u)" -eq 0 ] || die "Run as root (use sudo)."
  command -v apt-get >/dev/null || die "Only Debian / Ubuntu are supported."
  if choose_action; then :; else
    local action_rc=$?
    [ "$action_rc" -eq 42 ] && return 0
    return "$action_rc"
  fi
  # قطع SSH نباید نصب را متوقف کند؛ پس از سؤال‌ها، خروجی به لاگ می‌رود
  trap '' HUP
  mkdir -p "$STATE"
  # اگر نصب دیگری در حال اجراست، فقط لاگش را نشان بده (و pid آن را پاک نکن)
  exec 9>"$STATE/install.lock"
  if ! flock -n 9; then
    if [ -f "$PIDFILE" ] && kill -0 "$(cat "$PIDFILE" 2>/dev/null)" 2>/dev/null; then
      follow_running
      return 0
    fi
    die "$(t "Another installer process holds the lock. Check $LOG." "Yek nasb-konande dige dar hale ejrast. Log ro check kon: $LOG")"
  fi
  trap cleanup EXIT
  local resuming=0; [ -n "$(ls -A "$STATE" 2>/dev/null)" ] && resuming=1
  if [ "$resuming" -eq 1 ]; then printf '\n--- resumed %s ---\n' "$(date)" >>"$LOG"; else : >"$LOG"; fi
  echo $$ >"$PIDFILE"
  local fresh=1
  if [ -e "$DIR/data/users.json" ]; then
    [ -s "$DIR/data/users.json" ] || die "$(t "Existing users.json is empty; refusing to overwrite account data." "users.json khali ast; baraye hefz-e etelaat edame nemidaham.")"
    command -v python3 >/dev/null 2>&1 || die "$(t "Python 3 is required to validate the existing users file safely." "Baraye barresi-e amn-e users.json, Python 3 lazem ast.")"
    python3 - "$DIR/data/users.json" <<'PY' || die "$(t "Existing users.json is invalid or has no manager account. Restore a backup before updating." "users.json mojood eshtebahe ya hesab-e modir nadarad; ghabl az update backup ra bargardaan.")"
import json, sys
with open(sys.argv[1], encoding="utf-8") as f:
    users = json.load(f)
if not isinstance(users, list) or not any(
    isinstance(u, dict) and u.get("role") == "manager" and u.get("id") and u.get("hash")
    for u in users
):
    raise SystemExit(1)
PY
    fresh=0
  fi

  banner
  if [ -f "$CONF" ]; then
    [ -n "$UI" ] || UI="$(sed -n 's/^UI=//p' "$CONF")"
    if [ -z "${DOMAIN+x}" ]; then DOMAIN="$(sed -n 's/^DOMAIN=//p' "$CONF")"; EMAIL="$(sed -n 's/^EMAIL=//p' "$CONF")"; fi
  fi
  choose_language
  show_plan

  step "$(t "Settings" "Tanzimat")"
  ask_domain
  if [ "$fresh" -eq 1 ] && [ -z "$DOMAIN" ]; then confirm_http; fi
  if [ "$fresh" -eq 0 ]; then ok "$(t "Existing install: updating, your data is kept" "Nasb-e ghabli peyda shod: update mishe va etelaat mimoone")"; fi

  # جواب‌ها ذخیره می‌شوند تا در ادامه دوباره پرسیده نشوند
  printf 'UI=%s\nDOMAIN=%s\nEMAIL=%s\n' "$UI" "$DOMAIN" "${EMAIL:-}" >"$CONF"

  # از اینجا به بعد خروجی در لاگ است؛ اگر ترمینال وصل باشد، همان‌جا دنبال می‌شود
  exec >>"$LOG" 2>&1
  tail -n 0 -f "$LOG" >/dev/tty 2>/dev/null &
  TAILPID=$!

  stage prereq "$(t "Prerequisites" "Pish-niaz-ha")" install_packages
  stage app    "$(t "Application" "Barname")"       application_stage
  # A resumed run may skip the app stage; restore PORT from the preserved .env.
  write_env
  stage svc    "$(t "Service and permissions" "Service va mojavez-ha")" service_stage
  stage web    "$(t "Web server and SSL" "Web server va SSL")" web_stage
  stage check  "$(t "Final check" "Barresi-ye akhar")" health_check

  finish
  sleep 1
  [ -z "$TAILPID" ] || { kill "$TAILPID" 2>/dev/null || true; wait "$TAILPID" 2>/dev/null || true; TAILPID=""; }
  rm -rf "$STATE"   # نصب کامل شد؛ دفعه‌ی بعد به‌عنوان به‌روزرسانی اجرا می‌شود
}

main "$@"
