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
fresh_env = write_env.split('cat >"$DIR/.env" <<EOF', 1)[1].split("\\nEOF", 1)[0]
assert not any(line.startswith("HOST=") for line in fresh_env.splitlines()), "fresh .env must not write HOST"
assert "PORT=$PORT" in write_env, "PORT must remain configured"
assert "SESSION_SECRET=" in write_env, "SESSION_SECRET must remain configured"
print("PASS: installer removes legacy HOST and does not create HOST in new .env files.")
PY
