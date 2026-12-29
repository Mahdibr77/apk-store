#!/usr/bin/env bash
set -euo pipefail
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
mkdir -p "$tmp/root/uploads/partial" "$tmp/root/uploads/media-tmp" "$tmp/root/uploads/customer-files" "$tmp/root/node_modules" "$tmp/root/.git/objects" "$tmp/root/data/backups" "$tmp/root/backup-store"
python3 - "$tmp/root" <<'PY'
import pathlib, sys
root=pathlib.Path(sys.argv[1])
(root/"sample.bin").write_bytes(b"x" * (3 * 1024 * 1024 + 17))
(root/"uploads"/"keep.txt").write_text("must-not-be-backed-up")
(root/"uploads"/"partial"/"temp.part").write_text("skip")
(root/"uploads"/"media-tmp"/"temp.tmp").write_text("skip")
(root/"uploads"/"customer-files"/"customer.apk").write_text("skip")
(root/"node_modules"/"ignored.js").write_text("skip")
(root/".env").write_text("SECRET=must-not-be-backed-up")
(root/".env.production").write_text("SECRET=must-not-be-backed-up")
(root/".git"/"objects"/"private").write_text("git internals")
(root/"data"/"backups"/"old.tar.gz").write_text("old backup")
(root/"data"/"sessions.json").write_text("[]")
(root/"backup-store"/"pre-restore.tar.gz").write_text("snapshot")
PY
printf '{"state":"running","phase":"backup","version":"test","progress":50}' > "$tmp/status.json"
python3 ops/apk-store-backup.py "$tmp/root" "$tmp/backup.tar.gz" "$tmp/status.json"
python3 - "$tmp" <<'PY'
import gzip, json, pathlib, sys, tarfile
root=pathlib.Path(sys.argv[1])
status=json.loads((root/"status.json").read_text())
assert status["backupPercent"] == 100, status
assert status["backupBytes"] == status["backupTotalBytes"], status
assert status["backupTotalBytes"] == (3 * 1024 * 1024 + 17), status
with gzip.open(root/"backup.tar.gz","rb") as stream:
    while stream.read(1024 * 1024):
        pass
with tarfile.open(root/"backup.tar.gz","r:gz") as archive:
    names=archive.getnames()
assert "sample.bin" in names, names
assert not any(name == "uploads" or name.startswith("uploads/") for name in names), names
assert not any(name == "node_modules" or name.startswith("node_modules/") for name in names), names
for forbidden in (".env", ".env.production", ".git", "data/backups", "data/sessions.json", "backup-store"):
    assert not any(name == forbidden or name.startswith(forbidden + "/") for name in names), (forbidden, names)
assert all(not name.startswith("./") for name in names), names
assert not list(root.parent.glob(".backup.tar.gz.*.tmp")), list(root.parent.iterdir())
print("PASS: atomic backup, full uploads/node_modules exclusion, gzip integrity, and progress")
PY
