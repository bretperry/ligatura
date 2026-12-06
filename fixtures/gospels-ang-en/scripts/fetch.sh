#!/bin/sh
# Clones the ISWOC treebank (CC BY-NC-SA 3.0) into raw/ (git-ignored). Then: python3 -I scripts/build.py
# The English target is read from ../augustine-drc/target.jsonl, so nothing else is fetched.
set -eu
cd "$(dirname "$0")/.."
mkdir -p raw && cd raw
[ -d iswoc-treebank ] || git clone --depth 1 https://github.com/iswoc/iswoc-treebank
