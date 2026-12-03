#!/usr/bin/env bash
set -euo pipefail

RZ_PLAN_PATH="${1:?用法: bash artifacts/run-v3-evaluation.sh PLAN_JSON OUTPUT_DIR}"
RZ_OUTPUT_DIR="${2:?用法: bash artifacts/run-v3-evaluation.sh PLAN_JSON OUTPUT_DIR}"
RZ_BUNDLE_PATH="/tmp/rz-decision-algorithm-evaluation.mjs"

if [[ ! -f "$RZ_PLAN_PATH" ]]; then
  echo "找不到实验计划: $RZ_PLAN_PATH" >&2
  exit 1
fi

mkdir -p "$RZ_OUTPUT_DIR"
EVAL_BUNDLE_PATH="$RZ_BUNDLE_PATH" node artifacts/build-decision-algorithm-evaluation.mjs

RZ_VARIANTS=(
  guizhou-conservative-v2
  guizhou-conservative-v3
  guizhou-high_variance
)

for RZ_VARIANT in "${RZ_VARIANTS[@]}"; do
  node "$RZ_BUNDLE_PATH" \
    --variant "$RZ_VARIANT" \
    --plan "$RZ_PLAN_PATH" \
    --opponents guizhou-mixed-v2-high_variance-high_variance \
    --workers 8 \
    --progress-every 10 \
    --output "$RZ_OUTPUT_DIR/$RZ_VARIANT.json"
done

echo "三组原始实验数据已输出到: $RZ_OUTPUT_DIR"
