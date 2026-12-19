#!/usr/bin/env python3
"""Replaces the maintainer's home directory inside the vendored Inkvec WASM with a neutral prefix of
the same length. The strings are build-time panic locations and an env! value of the command line
crate; the module imports nothing that can open a file, so none of them is read as a path.
Each replacement keeps its length, so no offset, section size or length prefix changes.

usage: strip-wasm-paths.py <in.wasm> <out.wasm>
"""
import re
import sys

SRC, DST = sys.argv[1], sys.argv[2]
data = open(SRC, "rb").read()

# /home/<user>/ is the only part that names a person. The rest of each path stays readable.
HOME = re.compile(rb"/home/[A-Za-z0-9._-]+/")


def neutral(match: re.Match) -> bytes:
    size = len(match.group(0))
    return b"/build/".ljust(size, b"/")[:size] if size >= 7 else match.group(0)


out, count = HOME.subn(neutral, data)
if len(out) != len(data):
    raise SystemExit(f"length changed: {len(data)} -> {len(out)}")

left = re.findall(rb"/home/[A-Za-z0-9._-]+", out)
if left:
    raise SystemExit(f"{len(left)} home paths remain, first: {left[0]!r}")

open(DST, "wb").write(out)
print(f"replaced {count} home prefixes; size {len(out)} bytes (unchanged)")
