# RZMaJiang · 贵州捉鸡麻将

四人贵州捉鸡麻将的完整实现，四层结构：纯逻辑规则引擎 `Engine` → AI 决策 `Agent` → 权威联机服务 `Server` → React 前端 `Client`。单人可玩，也能开房联机。

默认本地算法为「专家」，用于单机提示、电脑席位、托管和联机机器人。详见[见杠五决策思路、实测数据与复验方法](docs/expert.md)。

## 怎么运行

前置：Node.js 18+。

```bash
npm install && npm --prefix Client install
npm run start:fake      # 不需要 API Key，一套命令起全栈，打开 http://127.0.0.1:5173/
```

接真实 DeepSeek：`cp .env.example .env.local`，填 `MAHJONG_AGENT_API_KEY`，再 `npm start`。其余环境变量见 `.env.example`。

三个进程：Web `5173`（对外）、Agent `8787`（仅本机）、联机服务 `8788`（仅本机，浏览器走同源 `/game-ws`）。

```bash
./deploy.sh restart     # 改完代码必跑：重建联机服务与前端后重启
./deploy.sh status      # stop / logs / deploy 同理
npm test               # vitest，用例索引见 docs/testcases/INDEX.md
```

## 功能模块

1. **规则引擎（Engine）**：108 张牌、发牌与摸打、碰/明杠/暗杠/补杠、报听（报听胡、杀报胡）、牌型与胡牌判定、开局换牌、流局查叫、庄家轮转。纯逻辑、无 IO，可单测。
2. **计分与鸡牌**：番型分值、翻牌鸡/常鸡/金鸡、素瓜豆、杠分、海底捞月、封顶。全部规则在 `Engine/config/scoring-rules.json5`，界面可编辑，字段说明见 `docs/SCORING_RULES_CONFIG.md`。
3. **AI 决策（Agent + Engine/agent）**：DeepSeek Agent 与贵州确定性算法双通道，覆盖出牌、碰杠胡响应、开局换牌；牌桌内提供「提示」与「托管」，决策记录与牌局快照可导出 YAML（`docs/AGENT_DECISION_RECORD.md`）。
4. **联机对战（Server）**：房间码建房、四座位与 AI 补位、服务端独占权威引擎、暗牌隔离、决策超时、断线重连凭证与自动托管、记分账本。
5. **牌桌与交互（Client）**：四家牌面渲染（牌背按座位朝向）、听牌提示、结算面板逐项算分、胡/杠/鸡/天胡地胡特效层、牌局快照与操作记录、规则编辑器（牌型 / 换牌 / 鸡 / 分值）。
6. **交付与验证**：`deploy.sh` 一键部署与本地重启、`/health` 用 `buildCommit` 校验版本、`docs/testcases` 用例索引 + Playwright UI 冒烟。

## 目录

```text
Engine/   规则、结算、配置（纯逻辑）     Agent/    DeepSeek 与算法决策
Server/   权威联机服务与房间管理         Client/   React 前端
docs/     规则·计分·AI·部署·用例文档     scripts/  启动与工具脚本
```

## 文档

| 主题 | 文件 |
|---|---|
| 游戏规则 | `docs/GAME_RULES.md` |
| 计分与鸡牌配置 | `docs/SCORING_RULES_CONFIG.md` |
| AI 设计 | `docs/MAHJONG_AGENT_DESIGN.md`、`docs/MAHJONG_LOGIC_ALGORITHM_DESIGN.md` |
| 服务器部署 | `docs/SERVER_DEPLOYMENT.md` |
| 测试用例 | `docs/testcases/INDEX.md` |
