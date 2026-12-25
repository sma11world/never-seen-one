#!/bin/bash
# ./horse.sh 97            makes pictures/97.png
# ./horse.sh 97 1200 48    bigger and cleaner (size, samples)
# ./horse.sh 97 600 24 fur none storm    pick the skin, whats in the air and the place yourself. - means he picks
set -e
cd "$(dirname "$0")"
n=${1:-$RANDOM}; size=${2:-600}; samples=${3:-24}
blender=${BLENDER:-/Applications/Blender.app/Contents/MacOS/Blender}
command -v "$blender" >/dev/null || { echo "cant find blender. set BLENDER=/path/to/blender"; exit 1; }
[ -f "shapes/$n.json" ] || node shape.js "$n"
[ -f "shapes/$n.json" ] || { echo "no shape came out. is chrome installed? set CHROME=/path/to/chrome"; exit 1; }
mkdir -p pictures; log=$(mktemp)
for try in 1 2; do # blender sometimes crashes when it starts, so he tries twice
  "$blender" --factory-startup -b -P studio.py -- "$n" "$PWD/pictures/$n.png" "$size" "$samples" "${4:--}" "${5:--}" "${6:-any}" >"$log" 2>&1 || true
  if grep -q RENDERED "$log"; then grep -E "SAID|PLACE" "$log"; echo "pictures/$n.png"; rm "$log"; exit 0; fi
done
echo "it broke. the end of the log:"; tail -15 "$log"; exit 1
