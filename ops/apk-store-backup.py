#!/usr/bin/env python3
"""Create a gzip tar backup and atomically publish real byte-based progress."""
import datetime
import json
import os
import pathlib
import sys
import tarfile
import tempfile
import time

CHUNK = 1024 * 1024
EXCLUDED_DIRS = {"node_modules"}
EXCLUDED_UPLOAD_DIRS = {"partial", "media-tmp"}


def excluded(rel: pathlib.PurePath) -> bool:
    parts = rel.parts
    if not parts:
        return False
    if parts[0] in EXCLUDED_DIRS:
        return True
    return len(parts) >= 2 and parts[0] == "uploads" and parts[1] in EXCLUDED_UPLOAD_DIRS


def iter_paths(root: pathlib.Path):
    yield root
    for current, dirs, files in os.walk(root, topdown=True, followlinks=False):
        base = pathlib.Path(current)
        dirs[:] = sorted(d for d in dirs if not excluded((base / d).relative_to(root)))
        for name in sorted(dirs + files):
            path = base / name
            rel = path.relative_to(root)
            if excluded(rel):
                continue
            yield path


def atomic_status(path: pathlib.Path, original: dict, done: int, total: int, force=False):
    pct = 100 if total == 0 else min(100, int(done * 100 / total))
    now = time.monotonic()
    if not force and pct == getattr(atomic_status, "last_pct", -1) and now - getattr(atomic_status, "last_time", 0) < 0.5:
        return
    atomic_status.last_pct = pct
    atomic_status.last_time = now
    total_progress = 35 + round(pct * 0.25)
    data = dict(original)
    data.update({
        "state": "running",
        "phase": "backup",
        "progress": total_progress,
        "backupPercent": pct,
        "backupBytes": min(done, total),
        "backupTotalBytes": total,
        "message": f"در حال تهیه بکاپ؛ {pct}٪ تکمیل شده است.",
        "updatedAt": datetime.datetime.now(datetime.timezone.utc).isoformat(),
    })
    path.parent.mkdir(parents=True, exist_ok=True)
    fd, temp = tempfile.mkstemp(prefix=".backup-status-", dir=str(path.parent))
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as stream:
            json.dump(data, stream, ensure_ascii=False)
            stream.flush()
            os.fsync(stream.fileno())
        os.chmod(temp, 0o644)
        os.replace(temp, path)
    finally:
        if os.path.exists(temp):
            os.unlink(temp)


class ProgressReader:
    def __init__(self, stream, update):
        self.stream = stream
        self.update = update

    def read(self, size=-1):
        data = self.stream.read(size)
        if data:
            self.update(len(data))
        return data


def main():
    if len(sys.argv) != 4:
        raise SystemExit("usage: apk-store-backup.py ROOT ARCHIVE STATUS")
    root = pathlib.Path(sys.argv[1]).resolve()
    archive = pathlib.Path(sys.argv[2])
    status_path = pathlib.Path(sys.argv[3])
    if not root.is_dir():
        raise SystemExit("backup root is not a directory")
    paths = list(iter_paths(root))
    total = sum(p.stat().st_size for p in paths if p.is_file() and not p.is_symlink())
    original = {}
    try:
        original = json.loads(status_path.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        pass
    done = 0
    atomic_status(status_path, original, 0, total, force=True)

    def advanced(count):
        nonlocal done
        done += count
        atomic_status(status_path, original, done, total)

    with tarfile.open(archive, mode="w:gz", compresslevel=6, format=tarfile.PAX_FORMAT) as tar:
        for path in paths:
            rel = path.relative_to(root)
            arcname = "." if not rel.parts else "./" + rel.as_posix()
            info = tar.gettarinfo(str(path), arcname=arcname)
            if info.isreg():
                with path.open("rb") as source:
                    tar.addfile(info, ProgressReader(source, advanced))
            else:
                tar.addfile(info)
    atomic_status(status_path, original, total, total, force=True)


if __name__ == "__main__":
    main()
