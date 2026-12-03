#!/usr/bin/env bash
# 并行运行决策算法评测（不改算法逻辑，仅并行化运行 + 汇总）
#
# 用法: ./run-evaluation-parallel.sh [fixed|gzh] [seed-count] [jobs] [workers-per-process]
#   fixed  固定确定性参考对手（7 个变体）
#   gzh    贵州高方差强对手（3 个变体）
#   seed-count  每个变体的种子数（默认 50，即 200 局/变体）
#   jobs        并行进程数（默认 4）
#   workers-per-process  每个评测进程的工作线程数（默认 1，避免与 jobs 叠加造成过载）
set -euo pipefail

OPPONENTS="${1:-fixed}"
SEED_COUNT="${2:-50}"
JOBS="${3:-4}"
WORKERS_PER_PROCESS="${4:-1}"

BUNDLE=/private/tmp/rz-decision-algorithm-evaluation.mjs
LOG_DIR=/private/tmp/rz-parallel-logs

case "$OPPONENTS" in
  fixed)
    VARIANTS=(random fallback-conservative fallback-aggressive fallback-high_variance \
              guizhou-conservative guizhou-aggressive guizhou-high_variance)
    PREFIX=rz-eval
    OPP_FLAG=fixed-seeded-reference-v1
    ;;
  gzh)
    VARIANTS=(guizhou-conservative guizhou-aggressive guizhou-high_variance)
    PREFIX=rz-gzh-opponents
    OPP_FLAG=guizhou-high_variance
    ;;
  *)
    echo "用法: $0 [fixed|gzh] [seed-count] [jobs] [workers-per-process]" >&2
    exit 1
    ;;
esac

echo "==> 打包评测工具 ..."
node artifacts/build-decision-algorithm-evaluation.mjs

mkdir -p "$LOG_DIR"
echo "==> 并行运行 ${#VARIANTS[@]} 个变体（seed-count=${SEED_COUNT}，jobs=${JOBS}，workers/process=${WORKERS_PER_PROCESS}）..."

# 滑动窗口并发：最多同时 JOBS 个进程
pids=()
for v in "${VARIANTS[@]}"; do
  node "$BUNDLE" --variant "$v" --seed-count "$SEED_COUNT" --opponents "$OPP_FLAG" \
    --workers "$WORKERS_PER_PROCESS" \
    --output "/private/tmp/${PREFIX}-${v}.json" \
    > "$LOG_DIR/${PREFIX}-${v}.log" 2> >(tee "$LOG_DIR/${PREFIX}-${v}.err" >&2) &
  pids+=("$!")
  if [ "${#pids[@]}" -ge "$JOBS" ]; then
    wait "${pids[0]}"
    pids=("${pids[@]:1}")
  fi
done
wait

echo "==> 完成，逐变体 summary（按变体名排序）:"
for v in $(printf '%s\n' "${VARIANTS[@]}" | sort); do
  if [ -s "$LOG_DIR/${PREFIX}-${v}.log" ]; then
    printf '%-26s %s\n' "$v" "$(cat "$LOG_DIR/${PREFIX}-${v}.log")"
  else
    printf '%-26s 失败: %s\n' "$v" "$(tail -n 1 "$LOG_DIR/${PREFIX}-${v}.err" 2>/dev/null || echo '无输出')"
  fi
done

echo ""
echo "结果已写入 /private/tmp/${PREFIX}-<variant>.json"
echo "如需汇总成 results.json，请运行对应 collect 脚本。"
