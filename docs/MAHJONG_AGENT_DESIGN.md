# 麻将决策 Agent 设计

## 1. 目标与边界

本组件在引擎产生决策快照时，为指定玩家选择一个合法动作并交回客户端执行。它可以控制玩家 0 的托管模式，也可以替换玩家 B、C、D 当前使用的 `RandomAI`。

“最优”定义为：在当前玩家可见信息、贵州捉鸡麻将规则和所选策略偏好下，选择估计期望收益最高的合法动作。由于对手暗牌和牌墙顺序不可见，Agent 不能保证全知意义上的最优解。

核心边界：

- 引擎负责规则判定和产生 `availableActions`。
- 客户端负责确认当前决策仍有效、校验 Agent 返回值并执行动作。
- Agent 只负责评估候选动作，不拥有牌局状态，也不能绕过客户端调用引擎。
- DeepSeek API Key 只存在于独立 Agent 服务端，禁止进入浏览器代码、请求或本地存储。

## 2. 推荐架构

```mermaid
flowchart LR
    E["游戏引擎"] -->|"action:request + DecisionSnapshot"| O["客户端 AgentOrchestrator"]
    O -->|"快照 + actionId 候选 + 策略"| S["Mahjong Agent Service"]
    S --> F["规则与局面特征提取器"]
    F --> P["AnthropicCompatibleProvider"]
    P -->|"Anthropic Messages API"| D["DeepSeek"]
    D -->|"submit_decision(action_id)"| P
    P --> S
    S -->|"AgentDecision"| O
    O -->|"关联性 + 白名单 + 引擎合法性校验"| V{"合法且未过期？"}
    V -->|"是"| E
    V -->|"否，未超重试次数"| S
    V -->|"超时或重试耗尽"| B["确定性兜底策略"]
    B --> E
```

建议新增三个独立模块：

1. `Agent/`：独立 Node.js 服务，封装模型调用、提示词、策略和重试上下文。
2. `Client/src/agent/AgentOrchestrator.ts`：管理请求、取消、校验、重试和兜底。
3. `Engine/agent/`：不依赖网络的候选特征计算与确定性基线策略，可同时供 Agent 服务和测试使用。

不建议让浏览器直接请求 DeepSeek：这会暴露 API Key，也难以统一限流、审计和模型切换。

## 3. 对现有引擎的接入方式

当前 `AIController.onActionRequest()` 是同步接口，而远程模型调用是异步操作。推荐让引擎继续使用已有的等待机制，不在引擎内部等待网络：

1. Agent 控制的座位不注册同步 `RandomAI`。
2. 引擎为该座位发出 `action:request` 后保持当前决策状态。
3. `AgentOrchestrator` 异步请求 Agent。
4. 客户端校验成功后调用 `engine.play(playerId, action)`。

客户端必须处理所有配置为 Agent 的玩家，而不只是当前写死的玩家 0。人的手动操作和 Agent 托管使用同一条 `resolveLegalAction()` 校验路径。

响应阶段可能同时等待多名玩家。每名玩家拥有独立请求；引擎仍按已有规则收齐响应，并按 `胡 > 杠 > 碰` 处理优先级。

## 4. 在线交互协议

实时交互使用 JSON；YAML 继续用于人工导出，不用于在线请求。

### 4.1 候选动作包装

客户端不让模型重新构造完整动作，而是给每个 `availableActions` 候选分配本次请求内唯一的 `actionId`：

```json
[
  {
    "actionId": "a0",
    "action": { "type": "discard", "card": { "suit": "wan", "rank": 4 } }
  },
  {
    "actionId": "a1",
    "action": { "type": "hu", "card": { "suit": "wan", "rank": 4 }, "source": "self_draw" }
  }
]
```

模型只返回 `actionId`。客户端再从原始候选表取回动作，避免模型幻觉出错误牌张、来源玩家或动作参数。

### 4.2 决策请求

`POST /v1/mahjong/decisions`

```json
{
  "protocolVersion": 2,
  "requestId": "uuid",
  "sessionId": "current-session-id",
  "decisionId": 46,
  "playerId": 0,
  "strategy": {
    "profile": "conservative"
  },
  "snapshot": {},
  "candidates": [],
  "attempt": 1,
  "previousRejection": null
}
```

约束：

- `snapshot` 必须是引擎事件携带的原始公平视角快照，禁止拼入 UI 中其他玩家的暗牌。
- `decisionId`、`playerId` 必须与快照一致。
- `candidates` 必须与快照的 `availableActions` 一一对应，顺序和内容不可改变。
- `requestId + attempt` 用作幂等键；重复请求返回相同结果。

### 4.3 决策响应

```json
{
  "protocolVersion": 2,
  "requestId": "uuid",
  "sessionId": "current-session-id",
  "decisionId": 46,
  "playerId": 0,
  "actionId": "a1",
  "confidence": 0.93,
  "reasonCode": "WIN_AVAILABLE",
  "rationale": "当前可直接自摸，收益确定且无需承担后续风险。",
  "model": "deepseek-v4-flash",
  "latencyMs": 742
}
```

`rationale` 只保留一两句可审计结论，不请求或保存模型的完整思维链。

### 4.4 非法动作反馈与重新决策

客户端拒绝响应后，使用相同端点发送 `attempt + 1`，附带固定枚举错误：

```json
{
  "attempt": 2,
  "previousRejection": {
    "actionId": "a9",
    "code": "ACTION_ID_NOT_FOUND",
    "message": "返回的 actionId 不在本次候选动作中",
    "legalActionIds": ["a0", "a1"]
  }
}
```

错误码建议：

- `MALFORMED_RESPONSE`：无法解析响应或缺少字段。
- `CORRELATION_MISMATCH`：会话、玩家或决策编号不匹配。
- `ACTION_ID_NOT_FOUND`：动作引用不在候选集合。
- `ACTION_TYPE_MISMATCH`：诊断字段与候选动作不一致。
- `ACTION_NO_LONGER_CURRENT`：响应到达时牌局已进入新决策。
- `ENGINE_REJECTED_ACTION`：映射后的动作仍未通过引擎合法性校验。

只允许最多 2 次模型纠错。超过次数、请求超时或服务不可用时，执行确定性兜底策略，不让牌局永久卡住。

## 5. 客户端校验顺序

客户端是最终执行权限边界，必须依次检查：

1. 当前仍是同一个 `sessionId + decisionId + playerId`。
2. `requestId` 与当前待处理请求一致。
3. `actionId` 存在于客户端保存的候选映射。
4. 候选动作的指纹与请求发送时一致。
5. 使用 `resolveLegalAction(currentAvailableActions, selectedAction)` 再次校验。
6. 校验成功后清除待处理请求，再调用 `engine.play()`。

新局开始、玩家手动接管、结算发生或出现更新的 `decisionId` 时，客户端使用 `AbortController` 取消旧请求，并丢弃任何迟到响应。

## 6. 游戏规则如何“记忆”

不依赖模型训练记忆，也不建议把整局对话历史作为规则记忆。推荐三层结构：

### 6.1 固定规则记忆

- 唯一来源是项目内 `docs/GAME_RULES.md`。
- Agent 服务启动时读取并编译为紧凑 system prompt。
- 计算 `ruleVersion` 和内容哈希，写入每条决策日志。
- 规则更新后必须提升版本并重跑离线快照测试。
- 规则文本不做按需 RAG；麻将全局规则较短，每次完整提供更可靠。

DeepSeek 的 Anthropic 兼容接口目前会忽略 `cache_control`，因此设计不能依赖 Anthropic Prompt Caching 才能工作。

### 6.2 局面记忆

每次决策以完整快照为准，Agent 默认无会话状态。弃牌历史、碰杠、剩余牌墙和报听状态已经包含在快照中；无状态方式可以避免跨局污染和模型遗忘。

如需对手建模，应由确定性特征提取器从当前快照生成，例如“某玩家连续打万”“某玩家已报听”，而不是依赖不可审计的聊天记忆。

### 6.3 经验记忆

在线 Agent 第一版不应自行修改策略。训练和调优数据单独记录：快照哈希、候选动作、模型选择、实际执行动作、结算结果。离线评估后再发布新的 `strategyVersion`，避免在线自学习造成策略漂移。

## 7. 决策方法

推荐使用“确定性特征计算 + LLM 候选排序”的混合 Agent，而不是把原始快照直接交给模型猜测。当前也支持完全不调用模型的贵州确定性算法后端，详见 [逻辑麻将决策系统设计](./MAHJONG_LOGIC_ALGORITHM_DESIGN.md)。

每个候选动作至少计算以下指标：

- `winNow`：是否立即胡牌。
- `shantenAfter`：动作后距离听牌/胡牌的步数。
- `ukeire`：未听牌时，可改善手牌的牌种及按可见牌推算的剩余张数。
- `waitWidthAfter`：听牌后，所听牌的种类数及按可见牌推算的剩余张数。
- `handValuePotential`：大对子、单吊（全求人）、清一色、七对、报听、鸡牌、杠和通行证潜力；单吊成立时不重复计入大对子价值。
- `wouldChargeChicken`：本次弃牌是否会成为该种常鸡（一条或八筒）全场第一次打出，即形成冲鸡机会。
- `earlyChargeChickenValue`：结合牌墙阶段、被碰杠概率和当前是否听牌，估算尽早冲鸡的收益与责任鸡风险。
- `tileRisk`：弃牌被碰、杠或胡的估计风险。
- `opponentPressure`：报听玩家数量、对手副露和牌墙阶段。
- `commitmentCost`：碰杠后手牌结构锁定和信息暴露成本。
- `variance`：收益方差；杠牌、追大牌、危险弃牌通常提高方差。

LLM 的职责是结合这些指标、完整规则和策略权重进行最终排序。后续若追求真正高水平，可以把特征层替换为蒙特卡洛模拟或搜索器，交互协议无需改变。

## 8. 三种策略配置

策略只改变合法候选的排序，不改变规则和校验。

| 维度 | 保守型 `conservative` | 激进型 `aggressive` | 赌狗型 `high_variance` |
| --- | --- | --- | --- |
| 核心目标 | 尽早听牌，并尽可能形成宽听 | 在快速听牌、牌型价值和冲鸡机会之间折中 | 尽可能做大牌，或尽早冲鸡，追求高上限 |
| 手牌推进 | 最高优先级 | 高 | 可为大牌或冲鸡让步 |
| 听口宽度 | 高；相同推进程度下优先剩余张数更多的听口 | 中高 | 低至中；允许高价值窄听 |
| 牌型价值 | 中 | 中高 | 很高 |
| 冲鸡倾向 | 未听牌时强烈避免；听牌后正常评估 | 依据收益、听牌进度和牌墙阶段折中 | 尽早且积极，接受被碰杠形成责任鸡的风险 |
| 碰牌倾向 | 仅在明显加速听牌且不显著缩窄听口时碰 | 提速或增值明显时碰 | 有利大牌、鸡或通行证时积极碰 |
| 杠牌倾向 | 以不破坏听牌速度和听口为前提 | 正期望时积极 | 高度积极，接受抢杠和补牌波动 |
| 报听倾向 | 尽早报听，宽听优先 | 通常尽早报听，也可短暂保留增值空间 | 可延后报听以追求大牌或冲鸡机会 |
| 收益方差 | 低 | 中 | 高 |

这里的“尽早听牌”由 `shantenAfter` 和 `ukeire` 衡量；已经听牌后，“听得宽”由 `waitWidthAfter` 衡量。不能只按经过回合数或听牌种类数判断，还必须扣除所有玩家手牌之外已经可见的同牌，估算真正剩余的可胡张数。

“未听牌时避免冲鸡”按动作后的状态判断：如果打出一条或八筒后仍未听牌，则施加强惩罚；如果该次出牌能够直接进入听牌，则不触发这项惩罚，但仍计算被碰杠转为责任鸡的风险。若所有合法弃牌都会冲鸡，则从中选择手牌推进最优的动作，不能因此拒绝出牌。

三种策略采用分层决策，不能仅依靠一组权重相加：

1. 先应用共同硬约束，例如可以胡时必须胡、动作必须来自候选集合。
2. 再应用策略门槛，例如保守型过滤“未听牌且冲鸡”的非必要动作。
3. 最后对剩余候选做加权评分和稳定排序。

推荐评分形式：

```text
score = progressWeight * handProgress
      + waitWidthWeight * waitWidthAfter
      + valueWeight * handValuePotential
      + chickenWeight * earlyChargeChickenValue
      + safetyWeight * safety
      + optionWeight * futureFlexibility
      + varianceWeight * variance
```

初始相对权重可配置为：

| 策略 | 手牌推进 | 听口宽度 | 大牌价值 | 冲鸡收益 | 安全 | 灵活性 | 方差 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 保守型 | 0.45 | 0.30 | 0.10 | 0.00 | 0.10 | 0.15 | -0.10 |
| 激进型 | 0.30 | 0.20 | 0.25 | 0.10 | 0.10 | 0.10 | 0.05 |
| 赌狗型 | 0.15 | 0.05 | 0.40 | 0.30 | 0.00 | 0.05 | 0.30 |

保守型的“未听牌冲鸡惩罚”属于评分前的策略门槛，不体现在表中的 `冲鸡收益 = 0`。激进型不是单纯更快，而是保守型与赌狗型之间的中间策略：不会像保守型那样强制回避未听牌冲鸡，也不会像赌狗型那样为大牌或冲鸡大幅牺牲听牌效率。

权重必须经过离线对局评估校准，不能直接宣称是最终最优参数。

## 9. 所有策略共享的硬约束

- `hu` 与其他动作并存时，比较立即胡牌与保听继续的估计净收益；只有一个合法胡动作时必须胡。
- 只能返回候选集合中的 `actionId`。
- 不得推测或请求对手暗牌、牌墙顺序等不可见信息。
- 不得把 `drawnCard` 重复加入 `self.hand`。
- 不得把弃牌历史和副露区中的同一实体牌重复统计为多张可见牌。
- 不得自行解释规则来扩大合法动作；动作合法性始终以客户端和引擎为准。
- 单次决策总时限建议 8 秒，最多重试 2 次。
- 同一决策最多执行一次，所有响应必须支持幂等和过期丢弃。
- 模型不可用时必须使用兜底策略，不能阻塞牌局。

## 10. 确定性兜底策略

兜底顺序建议：

1. 有 `hu` 时选择 `hu`。
2. 只有一个合法动作时选择该动作。
3. 响应阶段默认选择 `pass`，避免网络故障导致不可逆副露。
4. 自己出牌阶段使用本地基线评估器：优先最小向听数，其次最大有效进张，再其次最低放铳风险。
5. 基线特征计算异常时，优先打出刚摸牌；没有刚摸牌时使用固定排序选择，确保结果可复现。

不建议用随机动作兜底，否则难以复盘和测试。

## 11. DeepSeek Anthropic 兼容接入

Agent 服务实现统一 Provider 接口，首个实现为 `AnthropicCompatibleProvider`：

```ts
interface ModelProvider {
  decide(input: ModelDecisionInput, signal: AbortSignal): Promise<ModelDecision>;
}
```

推荐服务端配置：

```text
MAHJONG_AGENT_PROVIDER=anthropic-compatible
MAHJONG_AGENT_BASE_URL=https://api.deepseek.com/anthropic
MAHJONG_AGENT_MODEL=deepseek-v4-flash
MAHJONG_AGENT_API_KEY=***
MAHJONG_AGENT_TIMEOUT_MS=8000
MAHJONG_AGENT_MAX_RETRIES=2
```

实时打牌默认使用低延迟模型；复杂策略评估或离线复盘可切换高能力模型。模型名称属于部署配置，不写死在客户端。

使用 Anthropic `tools` 定义一个强制调用工具：

```json
{
  "name": "submit_mahjong_decision",
  "description": "提交本次麻将决策，只能选择给定候选动作",
  "input_schema": {
    "type": "object",
    "properties": {
      "action_id": { "type": "string" },
      "confidence": { "type": "number", "minimum": 0, "maximum": 1 },
      "reason_code": { "type": "string" },
      "rationale": { "type": "string" }
    },
    "required": ["action_id", "confidence", "reason_code", "rationale"],
    "additionalProperties": false
  }
}
```

请求使用 `tool_choice: { "type": "any" }` 强制模型提交工具调用。即便 Provider 声明支持工具 schema，服务和客户端仍必须自行校验输出。

截至本文设计时，DeepSeek 官方文档给出的 Anthropic 基地址为 `https://api.deepseek.com/anthropic`，并声明支持 `tools`、`input_schema` 和 `tool_choice`。参考：

- <https://api-docs.deepseek.com/guides/anthropic_api>
- <https://api-docs.deepseek.com/guides/tool_calls>

## 12. System Prompt 结构

System prompt 固定分为五段：

1. 角色：贵州捉鸡麻将决策器，只负责选择动作。
2. 完整精简规则：由 `GAME_RULES.md` 编译生成。
3. 决策原则：先硬约束，再策略评分，再风险比较。
4. 策略配置：本次使用的 profile、权重和行为边界。
5. 输出契约：必须调用 `submit_mahjong_decision`，只能提交候选 `actionId`。

User message 只包含本次快照、候选动作及特征表、重试错误。不能把模型上次的自由文本直接拼进 system prompt，防止提示词漂移。

## 13. 安全、稳定性和可观测性

- Agent 服务默认只监听 `127.0.0.1`；远程部署时由同源网关代理并增加服务认证。
- 客户端访问 `/agent-api`，不允许客户端指定任意 `baseUrl`、模型或 API Key。
- 对请求体做 JSON Schema 校验和大小限制。
- 对 DeepSeek 做并发限制、超时、指数退避和熔断。
- 日志记录 `sessionId`、`decisionId`、规则版本、策略版本、模型、延迟、动作、校验结果和最终结算；禁止记录密钥和请求头。
- 日志中的完整快照可以沿用现有 `~/.majiang/session`，Agent 日志只保存文件引用和哈希，避免重复存储。
- UI 显示“Agent 决策中 / 重试中 / 已使用兜底”，并提供人工接管按钮。

## 14. 验收标准

### 协议与合法性

- 10,000 个离线快照中，最终应用动作合法率必须为 100%。
- 非法 `actionId`、错误 `decisionId`、迟到响应和重复响应均不能改变牌局。
- 模型连续返回非法结果时，最多两次重试后稳定进入兜底。

### 可靠性

- Agent 服务不可用、超时、空响应、无工具调用时牌局仍能继续。
- 新局、结算和人工接管能取消未完成请求。
- 同一 `requestId + attempt` 重放不会重复执行动作。

### 策略

- 三种策略在相同快照集上应表现出可测差异：保守型平均听牌回合更早、平均有效听张更多，且未听牌冲鸡率最低；激进型的推进、牌型价值和冲鸡率应大体位于另外两者之间；赌狗型平均牌型分、早期冲鸡率和收益方差更高。
- 所有策略在存在 `hu` 时均选择 `hu`。
- 策略比较采用固定随机种子和足够多的整局对战，记录平均净分、胡牌率、放铳率、首次听牌回合、听牌时有效剩余张数、未听牌冲鸡率、前半程冲鸡率、平均牌型分、杠率和收益方差。

## 15. 建议实施顺序

1. 定义请求/响应 TypeScript 类型和 JSON Schema。
2. 实现 `AgentOrchestrator`、过期取消、动作映射和兜底策略，先接一个 Fake Provider。
3. 将玩家 B、C、D 从同步 `RandomAI` 迁移到异步请求路径。
4. 实现独立 Agent 服务及 Anthropic 兼容 Provider。
5. 加入规则 prompt、三种策略和候选特征计算。
6. 建立快照回放测试、故障注入和整局基准评估。
7. 最后开放玩家 0 的“人工 / Agent 托管”切换。
