#!/bin/sh
# Downloads the SAAo/SAA10 letter pages (Akkadian lines with their English translation) from
# ORACC into raw/ (git-ignored). Then: python3 -I scripts/build.py raw
# The letter list comes from the project's JSON export; each page is fetched politely (0.3 s apart).
set -eu
cd "$(dirname "$0")/.."
mkdir -p raw
zip=$(mktemp "${TMPDIR:-/tmp}/saa10.XXXXXX")
trap 'rm -f "$zip"' EXIT
curl -fsSL -m 300 -o "$zip" https://oracc.museum.upenn.edu/json/saao-saa10.zip
ids=$(unzip -Z1 "$zip" | sed -n 's|.*corpusjson/\(P[0-9]*\)\.json$|\1|p')
n=0
for id in $ids; do
  [ -s "raw/$id.html" ] || { curl -fsSL -m 60 "https://oracc.museum.upenn.edu/saao/saa10/$id/html" -o "raw/$id.html" || echo "failed $id" >&2; sleep 0.3; }
  n=$((n+1))
done
echo "$n letters in raw/"
