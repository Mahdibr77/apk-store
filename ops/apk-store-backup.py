#!/usr/bin/env python3
"""Create a gzip tar backup and atomically publish real byte-based progress."""
import datetime
import gzip
import json
import os
import pathlib
import sys
import tarfile
import tempfile
import time

CHUNK = 1024 * 1024
EXCLUDED_DIRS = {"node_modules", ".git", "backup-store"}
EXCLUDED_RELATIVE_PATHS = {"data/backups", "data/sessions.json", "uploads/partial", "uploads/media-tmp"}


def excluded(rel: pathlib.PurePath, selection: dict) -> bool:
    parts = rel.parts
    if not parts:
        return False
    if any(part in EXCLUDED_DIRS for part in parts):
        return True
    if any(part == ".env" or part.startswith(".env.") for part in parts):
        return not selection.get("env", True)
    if parts[0] == "uploads" and not selection.get("uploads", True):
        return True
    if parts[0] == "data" and not selection.get("data", True):
        return True
    if parts[0] not in {"data", "uploads"} and parts[0] != ".env" and not selection.get("code", True):
        return True
    normalized = pathlib.PurePosixPath(*parts).as_posix()
    if any(normalized == item or normalized.startswith(item + "/") for item in EXCLUDED_RELATIVE_PATHS):
        return True
    if len(parts) > 2 and pathlib.PurePosixPath(*parts[:2]).as_posix() == "data/backups":
        return True
    return False


def iter_paths(root: pathlib.Path, selection: dict):
    yield root
    for current, dirs, files in os.walk(root, topdown=True, followlinks=False):
        base = pathlib.Path(current)
        dirs[:] = sorted(d for d in dirs if not excluded((base / d).relative_to(root), selection))
        for name in sorted(dirs + files):
            path = base / name
            rel = path.relative_to(root)
            if excluded(rel, selection):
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
    if len(sys.argv) not in (4, 5):
        raise SystemExit("usage: apk-store-backup.py ROOT ARCHIVE STATUS [SELECTION_JSON]")
    root = pathlib.Path(sys.argv[1]).resolve()
    archive = pathlib.Path(sys.argv[2])
    status_path = pathlib.Path(sys.argv[3])
    selection = {"code": True, "data": True, "uploads": False, "env": False}
    if len(sys.argv) == 5:
        try:
            requested = json.loads(pathlib.Path(sys.argv[4]).read_text(encoding="utf-8"))
            if not isinstance(requested, dict) or set(requested) != set(selection) or any(type(v) is not bool for v in requested.values()):
                raise ValueError("invalid backup selection")
            if not any(requested.values()):
                raise ValueError("at least one backup category must be selected")
            selection.update(requested)
        except (OSError, ValueError, TypeError) as error:
            raise SystemExit("invalid backup selection: " + str(error))
    if not root.is_dir():
        raise SystemExit("backup root is not a directory")
    paths = list(iter_paths(root, selection))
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

    archive.parent.mkdir(parents=True, exist_ok=True)
    if archive.exists():
        raise SystemExit("backup destination already exists")

    fd, temp_name = tempfile.mkstemp(
        prefix="." + archive.name + ".", suffix=".tmp", dir=str(archive.parent)
    )
    os.close(fd)
    try:
        with tarfile.open(temp_name, mode="w:gz", compresslevel=6, format=tarfile.PAX_FORMAT) as tar:
            for path in paths:
                rel = path.relative_to(root)
                arcname = "." if not rel.parts else "./" + rel.as_posix()
                info = tar.gettarinfo(str(path), arcname=arcname)
                if info.isreg():
                    with path.open("rb") as source:
                        tar.addfile(info, ProgressReader(source, advanced))
                else:
                    tar.addfile(info)

        # Drain gzip to EOF so the CRC and trailer are checked before publication.
        with gzip.open(temp_name, "rb") as stream:
            while stream.read(CHUNK):
                pass

        # Parse the TAR and read every regular member before publishing the archive.
        with tarfile.open(temp_name, mode="r:gz") as check:
            for member in check.getmembers():
                normalized = pathlib.PurePosixPath(member.name.lstrip("./"))
                if normalized.parts and normalized.parts[0] in EXCLUDED_DIRS:
                    raise RuntimeError("archive unexpectedly contains an excluded directory")
                if member.isfile():
                    source = check.extractfile(member)
                    if source is None:
                        raise RuntimeError("could not read archived file")
                    with source:
                        while source.read(CHUNK):
                            pass

        os.chmod(temp_name, 0o600)
        with open(temp_name, "rb") as stream:
            os.fsync(stream.fileno())
        os.replace(temp_name, archive)
        dir_fd = os.open(archive.parent, os.O_RDONLY | getattr(os, "O_DIRECTORY", 0))
        try:
            os.fsync(dir_fd)
        finally:
            os.close(dir_fd)
    except Exception:
        try:
            os.unlink(temp_name)
        except FileNotFoundError:
            pass
        raise

    atomic_status(status_path, original, total, total, force=True)


if __name__ == "__main__":
    main()
