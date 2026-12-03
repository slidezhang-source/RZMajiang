#!/usr/bin/env bash

set -Eeuo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
TEST_DIR="$(mktemp -d)"
AGENT_PORT=$((18000 + $$ % 1000))
WEB_PORT=$((19000 + $$ % 1000))

cleanup() {
  MAHJONG_ENV_FILE="$TEST_DIR/missing.env" \
  MAHJONG_RUNTIME_DIR="$TEST_DIR/runtime" \
  MAHJONG_AGENT_PROVIDER=fake \
  MAHJONG_AGENT_HOST=127.0.0.1 \
  MAHJONG_AGENT_PORT="$AGENT_PORT" \
  MAHJONG_WEB_HOST=127.0.0.1 \
  MAHJONG_WEB_PORT="$WEB_PORT" \
    "$PROJECT_DIR/deploy.sh" stop >/dev/null 2>&1 || true
  rm -rf "$TEST_DIR"
}
trap cleanup EXIT

bash -n "$PROJECT_DIR/deploy.sh"

MAHJONG_ENV_FILE="$TEST_DIR/missing.env" \
MAHJONG_RUNTIME_DIR="$TEST_DIR/runtime" \
MAHJONG_AGENT_PROVIDER=fake \
MAHJONG_AGENT_HOST=127.0.0.1 \
MAHJONG_AGENT_PORT="$AGENT_PORT" \
MAHJONG_WEB_HOST=127.0.0.1 \
MAHJONG_WEB_PORT="$WEB_PORT" \
  "$PROJECT_DIR/deploy.sh" start

curl --silent --fail "http://127.0.0.1:$AGENT_PORT/health" >/dev/null
curl --silent --fail "http://127.0.0.1:$WEB_PORT/" >/dev/null
curl --silent --fail "http://127.0.0.1:$WEB_PORT/agent-api/health" >/dev/null

MAHJONG_ENV_FILE="$TEST_DIR/missing.env" \
MAHJONG_RUNTIME_DIR="$TEST_DIR/runtime" \
MAHJONG_AGENT_PROVIDER=fake \
MAHJONG_AGENT_HOST=127.0.0.1 \
MAHJONG_AGENT_PORT="$AGENT_PORT" \
MAHJONG_WEB_HOST=127.0.0.1 \
MAHJONG_WEB_PORT="$WEB_PORT" \
  "$PROJECT_DIR/deploy.sh" status

printf '服务器部署脚本冒烟测试通过。\n'
