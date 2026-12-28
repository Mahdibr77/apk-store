#!/usr/bin/env python3
"""Compare SemVer versions: -1 current<latest, 0 equal, 1 current>latest."""
import re
import sys

_PATTERN = re.compile(
    r"^(?:v)?(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)"
    r"(?:-([0-9A-Za-z.-]+))?(?:\+[0-9A-Za-z.-]+)?$"
)


def parse(value):
    match = _PATTERN.fullmatch(value)
    if not match:
        raise ValueError("invalid semantic version")
    core = tuple(int(match.group(i)) for i in (1, 2, 3))
    raw_pre = match.group(4)
    if raw_pre is None:
        return core, None
    identifiers = raw_pre.split(".")
    if any(not item for item in identifiers):
        raise ValueError("invalid prerelease identifier")
    for item in identifiers:
        if item.isdigit() and len(item) > 1 and item.startswith("0"):
            raise ValueError("numeric prerelease identifiers cannot contain leading zeroes")
    return core, tuple(identifiers)


def compare(current, latest):
    current_core, current_pre = parse(current)
    latest_core, latest_pre = parse(latest)
    if current_core != latest_core:
        return (current_core > latest_core) - (current_core < latest_core)
    if current_pre is None and latest_pre is None:
        return 0
    if current_pre is None:
        return 1
    if latest_pre is None:
        return -1
    for left, right in zip(current_pre, latest_pre):
        if left == right:
            continue
        left_num, right_num = left.isdigit(), right.isdigit()
        if left_num and right_num:
            return (int(left) > int(right)) - (int(left) < int(right))
        if left_num != right_num:
            return -1 if left_num else 1
        return (left > right) - (left < right)
    return (len(current_pre) > len(latest_pre)) - (len(current_pre) < len(latest_pre))


if __name__ == "__main__":
    if len(sys.argv) != 3:
        raise SystemExit("usage: apk-store-version.py CURRENT LATEST")
    try:
        print(compare(sys.argv[1], sys.argv[2]))
    except ValueError as exc:
        print(str(exc), file=sys.stderr)
        raise SystemExit(2)
