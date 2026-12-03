#!/usr/bin/env bash

set -euo pipefail

repo_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
script="$repo_root/scripts/crop-mahjong-tiles.sh"
fixture="$repo_root/Client/public/tiles/mahjong_tiles/1tiao.png"
temp_root="$(mktemp -d)"
trap 'rm -rf "$temp_root"' EXIT

input_dir="$temp_root/input"
output_dir="$temp_root/output"
mkdir -p "$input_dir"
cp "$fixture" "$input_dir/1tiao.png"
printf 'not an image\n' > "$input_dir/ignore.txt"

"$script" "$input_dir" "$output_dir"

test -f "$output_dir/1tiao.png"
test ! -e "$output_dir/ignore.txt"

width="$(sips -g pixelWidth "$output_dir/1tiao.png" | awk '/pixelWidth/ {print $2}')"
height="$(sips -g pixelHeight "$output_dir/1tiao.png" | awk '/pixelHeight/ {print $2}')"
source_width="$(sips -g pixelWidth "$input_dir/1tiao.png" | awk '/pixelWidth/ {print $2}')"
source_height="$(sips -g pixelHeight "$input_dir/1tiao.png" | awk '/pixelHeight/ {print $2}')"

test "$width" = "152"
test "$height" = "218"
test "$source_width" = "192"
test "$source_height" = "256"

echo "crop-mahjong-tiles: test passed"
