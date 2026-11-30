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
list=$(mktemp "${TMPDIR:-/tmp}/saa10-ids.XXXXXX")
trap 'rm -f "$zip" "$list"' EXIT
unzip -Z1 "$zip" | sed -n 's|.*corpusjson/\(P[0-9]*\)\.json$|\1|p' > "$list"
[ -s "$list" ] || { echo "fetch.sh: no letter ids in the ORACC zip (is unzip installed, and did the download finish?)" >&2; exit 1; }
n=0; failed=0
while read -r id; do
  if [ ! -s "raw/$id.html" ]; then
    if curl -fsSL -m 60 "https://oracc.museum.upenn.edu/saao/saa10/$id/html" -o "raw/$id.html.part"; then
      mv "raw/$id.html.part" "raw/$id.html"
    else
      rm -f "raw/$id.html.part"; echo "failed $id" >&2; failed=$((failed+1))
    fi
    sleep 0.3
  fi
  [ -s "raw/$id.html" ] && n=$((n+1))
done < "$list"
echo "$n letters in raw/ ($failed failed)"
[ "$failed" -eq 0 ]
