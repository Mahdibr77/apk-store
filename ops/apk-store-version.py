#!/usr/bin/env python3
"""Compare two APK Store semantic versions: -1 current<latest, 0 equal, 1 current>latest."""
import re
import sys

_PATTERN = re.compile(r"^(?:v)?(0|[1-9][0-9]*)\\.(0|[1-9][0-9]*)\\.(0|[1-9][0-9]*)(?:-([0-9A-Za-z.-]+))?(?:\\+[0-9A-Za-z.-]+)?$")


def parse(value):
    match = _PATTERN.fullmatch(value)
    if not match:
        raise ValueError("invalid semantic version")
    major, minor, patch = (int(match.group(i)) for i in (1, 2, 3))
    prerelease = match.group(4)
    return (major, minor, patch), prerelease


def compare(current, latest):
    current_core, current_pre = parse(current)
    latest_core, latest_pre = parse(latest)
    if current_core != latest_core:
        return (current_core > latest_core) - (current_core < latest_core)
    if current_pre == latest_pre:
        return 0
    if current_pre is None:
        return 1
    if latest_pre is None:
        return -1
    return (current_pre > latest_pre) - (current_pre < latest_pre)


if __name__ == "__main__":
    if len(sys.argv) != 3:
        raise SystemExit("usage: apk-store-version.py CURRENT LATEST")
    try:
        print(compare(sys.argv[1], sys.argv[2]))
    except ValueError as exc:
        print(str(exc), file=sys.stderr)
        raise SystemExit(2)
