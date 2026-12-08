#!/usr/bin/env bash
# Generates web-sized copies of project photos for the Projects page.
# Originals: public/assets/images/projects/PSFxxx.jpg
# Output:    public/assets/images/projects/web/PSFxxx-{64,800,1600}.jpg (64 = blurred backdrop)
# Usage: ./scripts/resize-project-images.sh   (macOS, uses sips)
# Re-run after adding new photos; existing outputs are skipped unless --force is passed.
set -euo pipefail

cd "$(dirname "$0")/../public/assets/images/projects"
mkdir -p web

for src in *.jpg; do
  name="${src%.jpg}"
  for w in 64 800 1600; do
    out="web/${name}-${w}.jpg"
    if [[ -f "$out" && "${1:-}" != "--force" ]]; then continue; fi
    # Never upscale: use the original width if it is smaller than the target.
    orig_w=$(sips -g pixelWidth "$src" | awk '/pixelWidth/{print $2}')
    target=$(( orig_w < w ? orig_w : w ))
    sips -s format jpeg -s formatOptions 80 --resampleWidth "$target" "$src" --out "$out" >/dev/null
  done
  echo "resized $src"
done
