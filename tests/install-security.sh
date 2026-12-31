#!/usr/bin/env bash
set -Eeuo pipefail

INSTALLER="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)/install.sh"
bash -n "$INSTALLER"

python3 - "$INSTALLER" <<'PY'
from pathlib import Path
import sys

source = Path(sys.argv[1]).read_text()
start = source.index("write_env() {")
end = source.index("\n}\n", start) + 3
write_env = source[start:end]

assert "sed -i '/^HOST=/d' \"$DIR/.env\"" in write_env, "write_env must remove legacy HOST entries"
fresh_env = write_env.split('cat >"$DIR/.env" <<EOF', 1)[1].split("\nEOF", 1)[0]
assert not any(line.startswith("HOST=") for line in fresh_env.splitlines()), "fresh .env must not write HOST"
assert "PORT=$PORT" in write_env, "PORT must remain configured"
assert "SESSION_SECRET=" in write_env, "SESSION_SECRET must remain configured"
# Nginx setup must not remove or take over the distro default virtual host.
nginx_start = source.index("setup_nginx() {")
nginx_end = source.index("\n}\n", nginx_start) + 3
nginx_setup = source[nginx_start:nginx_end]
assert 'rm -f "$NGINX_DIR/sites-enabled/default"' not in nginx_setup, "installer must preserve the existing nginx default site"
assert "default_server" not in nginx_setup, "installer must not claim the global default listener"
assert "listen 80;" in nginx_setup and "listen [::]:80;" in nginx_setup, "installer must use non-default HTTP listeners"
assert 'hostname -I' in nginx_setup, "IP-based installs must use the server IP as an explicit server_name"
assert 'location = /api/backup/receive' in nginx_setup, "large remote backup receiver must have a dedicated nginx location"
assert 'client_max_body_size 20g;' in nginx_setup, "remote backup receiver must not be capped by the 20m default"
assert 'proxy_request_buffering off;' in nginx_setup, "remote backup receiver must stream large archives"

# Complete ZIP packages should use their bundled uninstall.sh before attempting a network fetch.
action_start = source.index("choose_action() {")
action_end = source.index("\n}\n", action_start) + 3
choose_action = source[action_start:action_end]
assert 'local_uninstall="$(dirname "${BASH_SOURCE[0]}")/uninstall.sh"' in choose_action
assert choose_action.index('if [ -f "$local_uninstall" ]') < choose_action.index('curl -fsSL'), "local ZIP uninstall script must be preferred"

print("PASS: installer env validation, nginx site preservation, and ZIP-local uninstall selection.")
PY

python3 - "$INSTALLER" <<'PY'
from pathlib import Path
import sys
s=Path(sys.argv[1]).read_text()
assert 'install -o root -g root -m 0755 "$DIR/ops/apk-store-update" /usr/local/sbin/apk-store-update' in s
assert 'apkstore ALL=(root) NOPASSWD: /usr/local/sbin/apk-store-update --start' in s
assert 'visudo -cf /etc/sudoers.d/apk-store-updater' in s
print("PASS: updater worker is installed with a single-command sudoers grant.")
PY

python3 - "$INSTALLER" <<'PY'
from pathlib import Path
import sys
s=Path(sys.argv[1]).read_text()
assert 'install -o root -g root -m 0755 "$DIR/ops/apk-store-ai-deploy" /usr/local/sbin/apk-store-ai-deploy' in s
assert "'apkstore ALL=(root) NOPASSWD: /usr/local/sbin/apk-store-ai-deploy --start'" in s
assert 'APK_STORE_DIR=%q\\n' in s
assert 'visudo -cf /etc/sudoers.d/apk-store-updater' in s
print("PASS: AI deploy worker is installed with a single-command sudoers grant.")
PY
