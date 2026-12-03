#!/usr/bin/env bash
# 对手=三个 guizhou-high_variance；三个变体 × 50000 种子；结果写死到 /Users/zhangshilai/Desktop/DEMO/RZMaJiang/artifacts/rz-hv50000
# 用法: bash run-hv50000-evaluation.sh [seed-count] [workers]
set -euo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")/.."

SEED_COUNT="${1:-50000}"
WORKERS="${2:-16}"

mkdir -p /Users/zhangshilai/Desktop/DEMO/RZMaJiang/artifacts/rz-hv50000
node artifacts/build-decision-algorithm-evaluation.mjs

for v in guizhou-conservative-v2 guizhou-high_variance guizhou-aggressive; do
  node /tmp/rz-decision-algorithm-evaluation.mjs \
    --variant "$v" \
    --opponents guizhou-high_variance \
    --seed-start 20261001 \
    --seed-count "$SEED_COUNT" \
    --workers "$WORKERS" \
    --progress-every 10 \
    --output "/Users/zhangshilai/Desktop/DEMO/RZMaJiang/artifacts/rz-hv50000/rz-hv50000-${v}.json"
done
