#!/usr/bin/env bash

set -euo pipefail

left=20
right=20
top=19
bottom=19

repo_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
input_dir="${1:-$repo_root/Client/public/tiles/mahjong_tiles}"
output_dir="${2:-$repo_root/Client/public/tiles/mahjong_tiles_cropped}"

if ! command -v sips >/dev/null 2>&1; then
  echo "错误：未找到 macOS 的 sips 命令。" >&2
  exit 1
fi

if [[ ! -d "$input_dir" ]]; then
  echo "错误：输入目录不存在：$input_dir" >&2
  exit 1
fi

mkdir -p "$output_dir"
input_dir="$(cd "$input_dir" && pwd)"
output_dir="$(cd "$output_dir" && pwd)"

if [[ "$input_dir" == "$output_dir" ]]; then
  echo "错误：输出目录不能与输入目录相同，以免覆盖源图。" >&2
  exit 1
fi

count=0
while IFS= read -r -d '' source; do
  filename="$(basename "$source")"
  width="$(sips -g pixelWidth "$source" | awk '/pixelWidth/ {print $2}')"
  height="$(sips -g pixelHeight "$source" | awk '/pixelHeight/ {print $2}')"
  target_width=$((width - left - right))
  target_height=$((height - top - bottom))

  if ((target_width <= 0 || target_height <= 0)); then
    echo "错误：图片尺寸不足以裁剪：$source (${width}x${height})" >&2
    exit 1
  fi

  sips --cropToHeightWidth "$target_height" "$target_width" \
    "$source" --out "$output_dir/$filename" >/dev/null
  count=$((count + 1))
done < <(find "$input_dir" -maxdepth 1 -type f -iname '*.png' -print0)

if ((count == 0)); then
  echo "错误：输入目录中没有 PNG 图片：$input_dir" >&2
  exit 1
fi

echo "完成：已裁剪 $count 张图片（左 ${left}、右 ${right}、上 ${top}、下 ${bottom} px）。"
echo "输出目录：$output_dir"
