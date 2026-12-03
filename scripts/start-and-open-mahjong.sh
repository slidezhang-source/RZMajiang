#!/usr/bin/env bash
# 启动贵州捉鸡麻将项目，并用谷歌浏览器打开前端。
# 用法：bash scripts/start-and-open-mahjong.sh
set -euo pipefail

PROJECT_DIR="/Users/zhangshilai/Desktop/DEMO/RZMaJiang"
FRONTEND_URL="http://127.0.0.1:5173/"
CHROME_APP="Google Chrome"
LOG_FILE="$PROJECT_DIR/.runtime/mahjong-start.log"

# 若前端已在运行，直接打开浏览器，避免重复启动导致端口冲突。
if curl -sf -o /dev/null "$FRONTEND_URL"; then
  echo "✅ 前端已在运行，直接打开谷歌浏览器。"
  open -a "$CHROME_APP" "$FRONTEND_URL"
  exit 0
fi

# 后台启动项目（npm start 为前台长驻进程，需后台化）。
echo "🚀 正在后台启动麻将项目（构建 + Agent + 联机服务 + 前端）…"
cd "$PROJECT_DIR"
mkdir -p "$PROJECT_DIR/.runtime"
nohup npm start > "$LOG_FILE" 2>&1 &
echo "   日志输出：$LOG_FILE"

# 等待前端就绪（构建需数秒，最长等 90 秒）。
echo "⏳ 等待前端就绪…"
ready=0
for _ in $(seq 1 90); do
  if curl -sf -o /dev/null "$FRONTEND_URL"; then
    ready=1
    break
  fi
  sleep 1
done

if [ "$ready" -ne 1 ]; then
  echo "❌ 前端启动超时，请查看日志：$LOG_FILE"
  exit 1
fi

echo "✅ 前端已就绪，打开谷歌浏览器。"
open -a "$CHROME_APP" "$FRONTEND_URL"
echo "🎉 麻将已启动，浏览器地址：$FRONTEND_URL"
