#!/usr/bin/env bash

set -Eeuo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
COMMAND="${1:-deploy}"
ENV_FILE="${MAHJONG_ENV_FILE:-$PROJECT_DIR/.env.local}"

if [[ -f "$ENV_FILE" ]]; then
  set -a
  # shellcheck disable=SC1090
  source "$ENV_FILE"
  set +a
fi

RUNTIME_DIR="${MAHJONG_RUNTIME_DIR:-$PROJECT_DIR/.runtime}"
LOG_DIR="$RUNTIME_DIR/logs"
AGENT_PID_FILE="$RUNTIME_DIR/agent.pid"
ONLINE_PID_FILE="$RUNTIME_DIR/online.pid"
WEB_PID_FILE="$RUNTIME_DIR/web.pid"
AGENT_LOG="$LOG_DIR/agent.log"
ONLINE_LOG="$LOG_DIR/online.log"
WEB_LOG="$LOG_DIR/web.log"

WEB_HOST="${MAHJONG_WEB_HOST:-0.0.0.0}"
WEB_PORT="${MAHJONG_WEB_PORT:-5173}"
AGENT_HOST="${MAHJONG_AGENT_HOST:-127.0.0.1}"
AGENT_PORT="${MAHJONG_AGENT_PORT:-8787}"
AGENT_TARGET="${MAHJONG_AGENT_CLIENT_TARGET:-http://127.0.0.1:$AGENT_PORT}"
ONLINE_HOST="${MAHJONG_ONLINE_HOST:-127.0.0.1}"
ONLINE_PORT="${MAHJONG_ONLINE_PORT:-8788}"
ONLINE_TARGET="${MAHJONG_ONLINE_CLIENT_TARGET:-ws://127.0.0.1:$ONLINE_PORT}"

info() {
  printf '[麻将部署] %s\n' "$*"
}

fail() {
  printf '[麻将部署] 错误：%s\n' "$*" >&2
  exit 1
}

require_command() {
  command -v "$1" >/dev/null 2>&1 || fail "未找到 $1，请先安装。"
}

check_prerequisites() {
  require_command node
  require_command npm
  require_command curl

  local node_major
  node_major="$(node -p "Number(process.versions.node.split('.')[0])")"
  if (( node_major < 18 )); then
    fail "Node.js 版本过低（当前 $(node --version)），请安装 Node.js 18 或更高版本。"
  fi
}

validate_agent_config() {
  if [[ "${MAHJONG_AGENT_PROVIDER:-deepseek}" == "fake" ]]; then
    return
  fi

  if [[ -z "${MAHJONG_AGENT_API_KEY:-}" || "${MAHJONG_AGENT_API_KEY}" == "请填写你的_DeepSeek_API_Key" ]]; then
    fail "请先复制 .env.example 为 .env.local，并填写 MAHJONG_AGENT_API_KEY。"
  fi
}

read_pid() {
  local pid_file="$1"
  if [[ ! -f "$pid_file" ]]; then
    return 1
  fi

  local pid
  pid="$(tr -dc '0-9' < "$pid_file")"
  if [[ -z "$pid" ]]; then
    return 1
  fi
  printf '%s' "$pid"
}

is_running() {
  local pid_file="$1"
  local pid
  pid="$(read_pid "$pid_file")" || return 1
  kill -0 "$pid" >/dev/null 2>&1
}

install_dependencies() {
  info "安装引擎与 Agent 依赖…"
  (cd "$PROJECT_DIR" && npm ci --no-audit --no-fund)

  info "安装前端依赖…"
  if [[ -f "$PROJECT_DIR/Client/package-lock.json" ]]; then
    (cd "$PROJECT_DIR/Client" && npm ci --no-audit --no-fund)
  else
    (cd "$PROJECT_DIR/Client" && npm install --no-audit --no-fund)
  fi
}

build_application() {
  check_prerequisites
  info "构建引擎与 Agent…"
  (cd "$PROJECT_DIR" && npm run build)

  info "构建前端…"
  (cd "$PROJECT_DIR/Client" && npm run build)
}

assert_build_freshness() {
  local stale_source

  stale_source="$(find \
    "$PROJECT_DIR/Agent" \
    "$PROJECT_DIR/Engine" \
    "$PROJECT_DIR/Server" \
    -type f \( -name '*.ts' -o -name '*.json' -o -name '*.json5' \) \
    -newer "$PROJECT_DIR/dist/server.js" -print -quit)"
  if [[ -n "$stale_source" ]]; then
    fail "联机服务构建产物已过期（源码：${stale_source#$PROJECT_DIR/}），请先运行 ./deploy.sh build 或 ./deploy.sh restart。"
  fi

  stale_source="$(find \
    "$PROJECT_DIR/Client/src" \
    "$PROJECT_DIR/Client/public" \
    -type f -newer "$PROJECT_DIR/Client/dist/index.html" -print -quit)"
  if [[ -n "$stale_source" || "$PROJECT_DIR/Server/protocol.ts" -nt "$PROJECT_DIR/Client/dist/index.html" ]]; then
    fail "前端构建产物已过期，请先运行 ./deploy.sh build 或 ./deploy.sh restart。"
  fi

  local build_input
  for build_input in \
    "$PROJECT_DIR/package.json" \
    "$PROJECT_DIR/tsconfig.json" \
    "$PROJECT_DIR/tsup.config.ts"; do
    if [[ "$build_input" -nt "$PROJECT_DIR/dist/server.js" ]]; then
      fail "联机服务构建配置已更新，请先运行 ./deploy.sh build 或 ./deploy.sh restart。"
    fi
  done

  for build_input in \
    "$PROJECT_DIR/Client/package.json" \
    "$PROJECT_DIR/Client/tsconfig.json" \
    "$PROJECT_DIR/Client/vite.config.ts"; do
    if [[ -f "$build_input" && "$build_input" -nt "$PROJECT_DIR/Client/dist/index.html" ]]; then
      fail "前端构建配置已更新，请先运行 ./deploy.sh build 或 ./deploy.sh restart。"
    fi
  done
}

wait_for_http() {
  local name="$1"
  local url="$2"
  local pid_file="$3"
  local log_file="$4"
  local attempts=30

  while (( attempts > 0 )); do
    if ! is_running "$pid_file"; then
      info "$name 启动失败，最近日志如下："
      tail -n 40 "$log_file" 2>/dev/null || true
      return 1
    fi
    if curl --silent --fail --max-time 2 "$url" >/dev/null 2>&1; then
      return 0
    fi
    attempts=$((attempts - 1))
    sleep 1
  done

  info "$name 健康检查超时，最近日志如下："
  tail -n 40 "$log_file" 2>/dev/null || true
  return 1
}

get_build_commit() {
  git -C "$PROJECT_DIR" rev-parse HEAD 2>/dev/null || printf 'unknown'
}

show_port_owner() {
  local port="$1"
  if command -v lsof >/dev/null 2>&1; then
    lsof -nP -iTCP:"$port" -sTCP:LISTEN 2>/dev/null || true
  elif command -v ss >/dev/null 2>&1; then
    ss -ltnp "sport = :$port" 2>/dev/null || true
  elif command -v fuser >/dev/null 2>&1; then
    fuser -v "$port/tcp" 2>/dev/null || true
  fi
}

assert_port_available() {
  local name="$1"
  local host="$2"
  local port="$3"

  if node -e '
    const net = require("node:net");
    const host = process.argv[1];
    const port = Number(process.argv[2]);
    const server = net.createServer();
    server.once("error", error => {
      console.error(error.code === "EADDRINUSE" ? "端口已被占用" : error.message);
      process.exit(1);
    });
    server.listen({ host, port, exclusive: true }, () => server.close());
  ' "$host" "$port"; then
    return 0
  fi

  info "$name 无法启动：${host}:${port} 已被其他进程占用。"
  show_port_owner "$port"
  info "请停止上面显示的旧进程；Linux 可执行：sudo fuser -k ${port}/tcp"
  return 1
}

assert_online_runtime() {
  local name="$1"
  local url="$2"
  local expected_commit="$3"
  local expected_pid="$4"
  local health

  if ! health="$(curl --silent --fail --max-time 5 "$url")"; then
    info "$name 无法读取联机服务身份：$url"
    return 1
  fi

  if ! node -e '
    try {
      const health = JSON.parse(process.argv[1]);
      const expectedCommit = process.argv[2];
      const expectedPid = Number(process.argv[3]);
      if (health.service !== "rzmajiang-online") {
        throw new Error(`目标不是本项目联机服务（service=${health.service ?? "缺失"}）`);
      }
      if (!Array.isArray(health.supportedCommands) || !health.supportedCommands.includes("add_bot")) {
        throw new Error("运行实例不支持 add_bot，仍是旧版联机服务");
      }
      if (health.protocolVersion !== 2 || !health.supportedCommands.includes("set_exchange_rules")) {
        throw new Error("运行实例不支持开局换牌协议，请同步更新联机服务");
      }
      if (expectedCommit !== "unknown" && health.buildCommit !== expectedCommit) {
        throw new Error(`运行 commit ${health.buildCommit ?? "unknown"}，预期 ${expectedCommit}`);
      }
      if (health.pid !== expectedPid) {
        throw new Error(`响应进程 PID ${health.pid ?? "unknown"}，刚启动的进程 PID ${expectedPid}`);
      }
    } catch (error) {
      console.error(error instanceof Error ? error.message : String(error));
      process.exit(1);
    }
  ' "$health" "$expected_commit" "$expected_pid"; then
    info "$name 校验失败。"
    return 1
  fi
}

start_application() {
  check_prerequisites
  validate_agent_config

  [[ -f "$PROJECT_DIR/dist/agent-server.js" ]] || fail "Agent 尚未构建，请先运行 ./deploy.sh build。"
  [[ -f "$PROJECT_DIR/dist/server.js" ]] || fail "联机服务尚未构建，请先运行 ./deploy.sh build。"
  [[ -f "$PROJECT_DIR/Client/dist/index.html" ]] || fail "前端尚未构建，请先运行 ./deploy.sh build。"
  [[ -f "$PROJECT_DIR/Client/dist/tiles/mahjong_tiles/back.png" ]] || fail "前端牌图资源缺失，请先运行 ./deploy.sh build。"
  [[ -x "$PROJECT_DIR/Client/node_modules/.bin/vite" ]] || fail "前端依赖未安装，请先运行 ./deploy.sh deploy。"
  assert_build_freshness

  local build_commit
  build_commit="$(get_build_commit)"

  mkdir -p "$LOG_DIR"
  touch "$AGENT_LOG" "$ONLINE_LOG" "$WEB_LOG"

  if is_running "$AGENT_PID_FILE" || is_running "$ONLINE_PID_FILE" || is_running "$WEB_PID_FILE"; then
    fail "服务已经在运行，请使用 ./deploy.sh restart。"
  fi

  assert_port_available "Agent 服务" "$AGENT_HOST" "$AGENT_PORT" || \
    fail "部署端口被未纳入当前 PID 文件的残留进程占用。"
  assert_port_available "联机服务" "$ONLINE_HOST" "$ONLINE_PORT" || \
    fail "部署端口被未纳入当前 PID 文件的残留进程占用。"
  assert_port_available "Web 服务" "$WEB_HOST" "$WEB_PORT" || \
    fail "部署端口被未纳入当前 PID 文件的残留进程占用。"

  info "启动 Agent 服务（${AGENT_HOST}:${AGENT_PORT}）…"
  (
    cd "$PROJECT_DIR"
    nohup node dist/agent-server.js >>"$AGENT_LOG" 2>&1 </dev/null &
    printf '%s\n' "$!" >"$AGENT_PID_FILE"
  )

  if ! wait_for_http "Agent 服务" "http://127.0.0.1:$AGENT_PORT/health" "$AGENT_PID_FILE" "$AGENT_LOG"; then
    stop_application
    fail "Agent 服务未能正常启动。"
  fi

  info "启动联机服务（${ONLINE_HOST}:${ONLINE_PORT}）…"
  (
    cd "$PROJECT_DIR"
    MAHJONG_ONLINE_HOST="$ONLINE_HOST" \
    MAHJONG_ONLINE_PORT="$ONLINE_PORT" \
    MAHJONG_BUILD_COMMIT="$build_commit" \
    nohup node dist/server.js >>"$ONLINE_LOG" 2>&1 </dev/null &
    printf '%s\n' "$!" >"$ONLINE_PID_FILE"
  )

  if ! wait_for_http "联机服务" "http://127.0.0.1:$ONLINE_PORT/health" "$ONLINE_PID_FILE" "$ONLINE_LOG"; then
    stop_application
    fail "联机服务未能正常启动。"
  fi
  local online_pid
  online_pid="$(read_pid "$ONLINE_PID_FILE")" || fail "无法读取联机服务 PID。"
  if ! assert_online_runtime \
    "联机服务" \
    "http://127.0.0.1:$ONLINE_PORT/health" \
    "$build_commit" \
    "$online_pid"; then
    stop_application
    fail "运行中的联机服务与当前构建不一致，请检查端口占用和部署目录。"
  fi

  info "启动 Web 服务（${WEB_HOST}:${WEB_PORT}）…"
  (
    cd "$PROJECT_DIR/Client"
    MAHJONG_AGENT_CLIENT_TARGET="$AGENT_TARGET" \
    MAHJONG_ONLINE_CLIENT_TARGET="$ONLINE_TARGET" \
    nohup ./node_modules/.bin/vite preview \
      --host "$WEB_HOST" \
      --port "$WEB_PORT" \
      --strictPort >>"$WEB_LOG" 2>&1 </dev/null &
    printf '%s\n' "$!" >"$WEB_PID_FILE"
  )

  if ! wait_for_http "Web 服务" "http://127.0.0.1:$WEB_PORT/" "$WEB_PID_FILE" "$WEB_LOG"; then
    stop_application
    fail "Web 服务未能正常启动。"
  fi

  # 从浏览器实际使用的反向代理入口校验，避免 .env.local 指向另一台旧服务。
  if ! assert_online_runtime \
    "Web /game-ws 代理" \
    "http://127.0.0.1:$WEB_PORT/game-ws" \
    "$build_commit" \
    "$online_pid"; then
    stop_application
    fail "浏览器代理未连接当前联机服务，请检查 MAHJONG_ONLINE_CLIENT_TARGET。"
  fi

  if ! curl --silent --fail --max-time 2 \
    "http://127.0.0.1:$WEB_PORT/tiles/mahjong_tiles/back.png" >/dev/null; then
    stop_application
    fail "Web 服务已启动，但牌图静态资源不可访问。"
  fi

  info "部署成功（commit ${build_commit}，add_bot 已验证）。访问地址：http://服务器IP:$WEB_PORT"
  info "状态：./deploy.sh status    日志：./deploy.sh logs"
}

stop_process() {
  local name="$1"
  local pid_file="$2"
  local pid

  pid="$(read_pid "$pid_file")" || {
    rm -f "$pid_file"
    return
  }

  if ! kill -0 "$pid" >/dev/null 2>&1; then
    rm -f "$pid_file"
    return
  fi

  info "停止 ${name}（PID ${pid}）…"
  kill "$pid" >/dev/null 2>&1 || true

  local attempts=10
  while kill -0 "$pid" >/dev/null 2>&1 && (( attempts > 0 )); do
    attempts=$((attempts - 1))
    sleep 1
  done

  if kill -0 "$pid" >/dev/null 2>&1; then
    kill -9 "$pid" >/dev/null 2>&1 || true
  fi
  rm -f "$pid_file"
}

stop_application() {
  stop_process "Web 服务" "$WEB_PID_FILE"
  stop_process "联机服务" "$ONLINE_PID_FILE"
  stop_process "Agent 服务" "$AGENT_PID_FILE"
  info "服务已停止。"
}

print_status() {
  local failed=0
  if is_running "$AGENT_PID_FILE"; then
    info "Agent：运行中（PID $(read_pid "$AGENT_PID_FILE")，端口 ${AGENT_PORT}）"
  else
    info "Agent：未运行"
    failed=1
  fi

  if is_running "$WEB_PID_FILE"; then
    info "Web：运行中（PID $(read_pid "$WEB_PID_FILE")，端口 ${WEB_PORT}）"
  else
    info "Web：未运行"
    failed=1
  fi

  if is_running "$ONLINE_PID_FILE"; then
    info "联机服务：运行中（PID $(read_pid "$ONLINE_PID_FILE")，端口 ${ONLINE_PORT}）"
  else
    info "联机服务：未运行"
    failed=1
  fi
  return "$failed"
}

show_logs() {
  mkdir -p "$LOG_DIR"
  touch "$AGENT_LOG" "$ONLINE_LOG" "$WEB_LOG"
  info "持续查看日志，按 Ctrl+C 退出。"
  tail -n 100 -f "$AGENT_LOG" "$ONLINE_LOG" "$WEB_LOG"
}

show_help() {
  cat <<'EOF'
用法：./deploy.sh [命令]

  deploy   安装依赖、构建并重启全部服务（默认，一键部署）
  build    仅构建引擎、Agent 和前端
  start    启动已构建的服务
  stop     停止服务
  restart  重新构建并重启全部服务
  status   查看服务状态
  logs     持续查看 Agent 和 Web 日志
  help     显示帮助
EOF
}

case "$COMMAND" in
  deploy)
    check_prerequisites
    validate_agent_config
    install_dependencies
    build_application
    stop_application
    start_application
    ;;
  build)
    build_application
    ;;
  start)
    start_application
    ;;
  stop)
    stop_application
    ;;
  restart)
    validate_agent_config
    build_application
    stop_application
    start_application
    ;;
  status)
    print_status
    ;;
  logs)
    show_logs
    ;;
  help|-h|--help)
    show_help
    ;;
  *)
    show_help
    fail "不支持的命令：$COMMAND"
    ;;
esac
