#!/bin/sh
# Shallow, sparse clones of two SuttaCentral repos into raw/ (git-ignored). Then: python3 -I scripts/build.py
#   bilara-data  root/pli/ms        Pali root text, Mahasangiti edition (CC0)
#   sc-data      relationship/      parallels (new_parallels.json); no licence file of its own, see the README
# Pass a directory as the first argument to keep the downloads elsewhere (default: raw/ here).
set -eu
cd "$(dirname "$0")/.."
RAW="${1:-raw}"
mkdir -p "$RAW" && cd "$RAW"
if [ ! -d bilara-data ]; then
  git clone --depth 1 --filter=blob:none --sparse https://github.com/suttacentral/bilara-data.git
  git -C bilara-data sparse-checkout set root/pli/ms
fi
if [ ! -d sc-data ]; then
  git clone --depth 1 --filter=blob:none --sparse https://github.com/suttacentral/sc-data.git
  git -C sc-data sparse-checkout set relationship
fi
git -C bilara-data log -1 --format='bilara-data %H %cs'
git -C sc-data log -1 --format='sc-data %H %cs'
