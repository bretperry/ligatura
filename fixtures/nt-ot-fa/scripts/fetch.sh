#!/bin/sh
# Fetches the Persian Bible and the KJV into raw/ (git-ignored). Then: python3 -I scripts/build.py
# eBible.org regenerates its zips, so a later download may differ from the hash below; the script says so.
set -eu
cd "$(dirname "$0")/.."
mkdir -p raw/opv
zip=raw/pesOPV_usfx.zip
[ -f "$zip" ] || curl -fsSL -o "$zip" https://ebible.org/Scriptures/pesOPV_usfx.zip
echo "0eb8a4a10d23e992bf973609e4b6f8b9cbbae0754b337cc11c9cd934c63de8d8  $zip" | shasum -a 256 -c - || echo "warning: $zip differs from the build's copy (downloaded 2026-11-15)" >&2
unzip -o -q "$zip" pesOPV_usfx.xml copr.htm -d raw/opv
# KJV from seven1m/open-bibles, only to compare verse numbering.
[ -f raw/eng-kjv.osis.xml ] || curl -fsSL -o raw/eng-kjv.osis.xml \
  https://raw.githubusercontent.com/seven1m/open-bibles/f257a3559025c3f873b48a75019f53a9354ed7de/eng-kjv.osis.xml
