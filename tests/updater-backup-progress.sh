#!/usr/bin/env bash
set -euo pipefail
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
mkdir -p "$tmp/root/uploads/partial" "$tmp/root/uploads/media-tmp" "$tmp/root/node_modules"
python3 - "$tmp/root" <<'PY'
import pathlib, sys
root=pathlib.Path(sys.argv[1])
(root/"sample.bin").write_bytes(b"x" * (3 * 1024 * 1024 + 17))
(root/"uploads"/"keep.txt").write_text("keep")
(root/"uploads"/"partial"/"temp.part").write_text("skip")
(root/"uploads"/"media-tmp"/"temp.tmp").write_text("skip")
(root/"node_modules"/"ignored.js").write_text("skip")
PY
printf '{"state":"running","phase":"backup","version":"test","progress":50}' > "$tmp/status.json"
python3 ops/apk-store-backup.py "$tmp/root" "$tmp/backup.tar.gz" "$tmp/status.json"
python3 - "$tmp" <<'PY'
import json, pathlib, sys, tarfile
root=pathlib.Path(sys.argv[1])
status=json.loads((root/"status.json").read_text())
assert status["backupPercent"] == 100, status
assert status["backupBytes"] == status["backupTotalBytes"], status
with tarfile.open(root/"backup.tar.gz","r:gz") as archive:
    names=archive.getnames()
assert "./sample.bin" in names, names
assert "./uploads/keep.txt" in names, names
assert not any("partial" in n or "media-tmp" in n or "node_modules" in n for n in names), names
print("PASS: live backup progress and exclusions")
PY
