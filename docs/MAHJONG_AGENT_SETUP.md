# 麻将 Agent 运行说明

麻将决策服务是独立服务。浏览器只通过 `/agent-api` 与它通信，可按次选择 DeepSeek Agent 或贵州逻辑算法；DeepSeek API Key 不会进入客户端代码。

## 1. 一键启动

```bash
npm start
```

这个命令会自动完成构建，同时启动 Agent 和客户端。页面地址为 `http://127.0.0.1:5173/`，按 `Ctrl+C` 可以同时停止两个服务。

## 2. 配置 DeepSeek API Key

在项目根目录执行一次：

```bash
cp .env.example .env.local
```

然后打开 `.env.local`，填写：

```text
MAHJONG_AGENT_API_KEY=你的真实DeepSeek密钥
```

`.env.local` 已加入 `.gitignore`，不会被 Git 提交。密钥使用不带 `VITE_` 前缀的变量，因此不会被 Vite 暴露给浏览器。

## 3. 无密钥本地体验

Fake Provider 不访问网络，使用项目内确定性策略：

```bash
npm run start:fake
```

服务启动后，也可以直接在牌桌下拉菜单选择“贵州算法”。该算法完全在 `Agent/algorithm/` 内运行，不调用 DeepSeek；合法动作仍由引擎和客户端双重校验。

## 4. 可选配置

所有配置都可以放在根目录 `.env.local`：

```text
MAHJONG_AGENT_MODEL=deepseek-v4-flash
VITE_MAHJONG_AGENT_PLAYERS=1,2,3
VITE_MAHJONG_AGENT_STRATEGY=balanced
VITE_MAHJONG_AGENT_STRATEGIES=1:conservative,2:aggressive,3:high_variance
VITE_MAHJONG_DECISION_MODE=algorithm
VITE_MAHJONG_ALGORITHM_RULESET=guizhou
```

`VITE_MAHJONG_DECISION_MODE` 可选 `agent` / `algorithm`，逻辑算法规则仅支持 `guizhou`。这些变量固定电脑对手的决策配置，同时作为页面初始值；页面切换只影响自己的托管和决策提示。模型名称可以按 DeepSeek 当前可用模型调整，不需要修改客户端。

## 5. 分别启动服务

只有调试时才需要分别启动：

```bash
npm run build
npm run agent:start
```

另一个终端：

```bash
cd Client
npm run dev
```

## 6. 健康检查

```bash
curl http://127.0.0.1:8787/health
```

Agent 决策当前不设置超时时间，会持续等待模型返回；玩家主动操作、新局开始或决策过期时会取消旧请求。模型返回非法动作时，客户端最多要求纠正两次，然后执行确定性兜底动作。逻辑算法不使用随机数，相同快照、规则和策略必须返回相同动作。
