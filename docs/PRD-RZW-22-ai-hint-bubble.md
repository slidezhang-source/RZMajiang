# PRD · REQ-RZW-22：AI 决策建议改为「提示」按钮上方的可关闭气泡

- 需求来源：老板 2026-11-26 口述（RZW-32）
- 版本：v2（2026-11-26 修订：补全规格全文入仓方式；拆分 TC-22-02 以消除「中心对齐」与「无横向滚动」的几何冲突；补测试前提）
- 承载 issue：RZW-32（父）／RZW-33（开发 D1）／RZW-34（测试 T1）
- 目标分支：`feat/rzw-22-ai-hint-bubble`，从 `dev` 切出 → 验收通过后 squash 合入 `dev`

---

## 0. 工程摘要

### 0.1 REQ 清单

| REQ-ID | 一句话 | 优先级 | 依赖 |
|---|---|---|---|
| REQ-RZW-22-1 | 建议气泡悬浮在「提示」按钮正上方，取代 `ActionBar` 内平铺文本 | P0 | — |
| REQ-RZW-22-2 | 内容契约：结论行 `actionLabel(action)` + 理由行 `rationale`，全站仅此一处渲染 | P0 | -1 |
| REQ-RZW-22-3 | 可点击关闭（`aria-label="关闭决策建议"`）；同一 `decisionId` 内关闭后不自动重开；再点「提示」可重开 | P0 | -1 |
| REQ-RZW-22-4 | 生命周期：`loading`/`ready`/`error` 三态可见，`idle` 不可见；决策变化、玩家行动、开托管、结算出现、换局即隐藏 | P0 | -1 |
| REQ-RZW-22-5 | 不遮挡手牌与操作按钮、不产生横向溢出；1440×900 与 390×844 双端成立；保留 `recommended` 金框 | P0 | -1,-3 |

### 0.2 数据契约（只读，不新增字段）

```ts
// Client/src/agent/agentHint.ts —— 本需求不改此类型
interface AIHintState {
  status: 'idle' | 'loading' | 'ready' | 'error';
  decisionId: number | null;
  thinkingSeconds: number;
  action: Action | null;
  rationale: string;
  source: AgentDecisionSource | null;
  confidence: number | null;
}
```

气泡组件入参（新增组件内 props，最小集）：

| 字段 | 类型 | 来源 | 说明 |
|---|---|---|---|
| `hint` | `AIHintState` | `GameTable.tsx` 的 `aiHint` | 唯一状态来源 |
| `anchorRef` | `RefObject<HTMLElement>` | 「提示」按钮 DOM | 几何锚点（按钮，不是整条 dock） |
| `dismissedDecisionId` | `number \| null` | 组件内部 state | 已关闭的决策号 |
| `onDismiss` | `() => void` | 组件内部 | 写入 `dismissedDecisionId` |

可见性判定（纯函数，可单测）：

```
visible(hint, dismissed) =
  hint.status !== 'idle'
  && hint.decisionId !== null
  && hint.decisionId !== dismissed
  && !settlementVisible
  && !trusteeshipEnabled
```

### 0.3 气泡状态机

| 当前态 | 事件 | 次态 | 副作用 |
|---|---|---|---|
| hidden | 点「提示」/请求发起 | loading 或 ready | 清空 `dismissedDecisionId` |
| loading | 计算成功 | ready | 文案切换为结论 + 理由 |
| loading | 计算失败 | error | 文案切换为 `决策提示暂不可用：<原因>` |
| 任意可见态 | 点关闭 | hidden | `dismissedDecisionId = hint.decisionId` |
| hidden（已关闭） | 同一 `decisionId` 内计算完成 | hidden | 不得自动重现 |
| hidden（已关闭） | 点「提示」 | loading/ready | 清空 `dismissedDecisionId`，重现 |
| 任意可见态 | `decisionId` 变化 | 按新 hint 状态 | 清空 `dismissedDecisionId` |
| 任意可见态 | 玩家行动（出牌/碰/杠/胡/过） | hidden | `aiHint` 回落 `INITIAL_AI_HINT` |
| 任意可见态 | 开启托管 | hidden | `aiHint` 回落 `INITIAL_AI_HINT` |
| 任意可见态 | 结算面板出现 | hidden | 强制隐藏，不受 `dismissed` 影响 |
| 任意可见态 | 视口尺寸变化 | 同态 | 仅重算几何，不改可见性 |

---

## 1. 背景与目标

现状（代码事实，`dev@d35bd43`）：

- 结论渲染在操作条内：`Client/src/components/ActionBar.tsx:35-52` 生成 `hintFeedback`，`:84`、`:163` 渲染 `styles.hintFeedback`。
- 桌面端 `ActionBar.module.css:27-36` 为 `position: absolute; right: 260px; bottom: 2px`。
- `≤900px` 断点 `ActionBar.module.css:164-169` 退化为 `position: static; grid-row: 1`，并让操作按钮组下移一行（`:171-173`），即手机端操作区被占用一行高度。
- 结论与操作按钮在同一视觉层，玩家需要从按钮堆里读出结论，且无法主动收起。

目标（可判定）：

1. 结论与理由以气泡形式悬浮在「提示」按钮上方，与按钮中心对齐、间距 6–10px（手机端以不越界优先，见 6.1）。
2. 气泡出现/消失不改变手牌区与操作按钮组的 `getBoundingClientRect().top`（差值为 0）。
3. 玩家可一次点击关闭气泡，关闭粒度 = 一次决策（`decisionId`）。
4. 双端（1440×900 / 390×844）`document.documentElement.scrollWidth ≤ window.innerWidth`。
5. 不新增测试失败、无 console error。

---

## 2. 用户与场景

- 场景 A（新手，手机）：轮到自己出牌，不确定打哪张 → 点「提示」→ 按钮上方浮出气泡「建议打出 九万」+ 理由 → 按建议点选高亮牌，气泡随出牌消失。
- 场景 B（熟练，手机）：点「提示」看了一眼就点关闭，想自己算 → 气泡收起，操作区原样；同一轮不再自动弹回，下一次需要时再点「提示」。
- 场景 C（等待）：点「提示」后气泡显示「正在分析当前牌局，已思考 2 秒…」→ 结果返回后同一位置换成结论。
- 场景 D（托管中）：开启托管后气泡必须消失，避免与自动决策争抢注意力。
- 场景 E（桌面对局）：1440×900 下气泡不遮挡底牌与操作按钮，横向不溢出。

---

## 3. 范围

**In Scope**

- 新增气泡组件与样式（结论行、理由行、关闭按钮、向下尖角、最大宽度/行数约束）。
- `AIDecisionDock` 内为「提示」按钮建立几何锚点。
- 移除 `ActionBar` 内 `hintFeedback` 渲染与其对操作区 grid 行的影响。
- 关闭交互与 `decisionId` 粒度记忆。
- 端到端回归：出牌/碰/杠/胡流程、`recommended` 金框。
- 组件测试（几何断言用 `getBoundingClientRect` 数值）。

**Out of Scope（非目标）**

- 不改 `Client/src/agent/agentHint.ts` 的 `actionLabel()` 文案规则与 `AIHintState` 字段。
- 不改 AI 算法、DeepSeek 调用、决策时机。
- 不改托管行为与开关语义。
- 不改联机协议、`Server/**`、`Engine/**`。
- 不做拖拽、多气泡、气泡内直接出牌、气泡内切换理由、历史建议回看。
- 不处理 `dev` 既有基线红灯（归 RZW-18）。
- 不动 `main`。

---

## 4. 详细需求

### REQ-RZW-22-1：气泡几何（P0）

- 用户故事：作为玩家，我在点「提示」后，希望在按钮正上方直接看到建议，而不是在按钮堆里找文字。
- 输入：
  - 锚点 = 「提示」按钮元素（`AIDecisionDock.tsx` 内 hint `<button>`，空闲态 `aria-label="获取决策提示"`）。
  - 气泡容器 `[data-testid="ai-hint-bubble"]`。
- 行为规则：
  1. 气泡为绝对定位浮层，插入 `TableBottomTools`（`GameTable.module.css:388`，`z-index: 55`）子树内，不参与 grid 流。
  2. 垂直：`bubble.bottom − hintButton.top ∈ [6, 10] px`，默认实现 `bottom: calc(100% + 8px)`（相对按钮锚点容器）。
  3. 水平：中心对齐「提示」按钮中心；若中心对齐会导致气泡横向越出视口 `[8, innerWidth-8]`，允许整体横向平移，平移后必须完整落在该区间内。**对齐与不越界的优先级：不越界 > 中心对齐。**
  4. 气泡底边中央有向下尖角（CSS 三角或 `clip-path`），尖角水平中心与按钮中心对齐（若已平移，尖角中心仍指向按钮中心，可在气泡内偏移，不要求尖角居中于气泡）；尖角宽度 10–14 px，高度 6–10 px，颜色与气泡背景一致。
  5. `resize` 事件后 100 ms 内完成重算；用 `ResizeObserver` 或 `window.resize` 监听均可。
- 状态迁移：见 0.3；几何变化不改可见性。
- 输出/副作用：仅新增浮层 DOM，不改任何布局相关类名（除移除 `withFeedback`）。
- 依赖：无。

### REQ-RZW-22-2：内容契约（P0）

- 用户故事：作为玩家，我希望气泡里第一行是「该打什么」，第二行是为什么。
- 输入：`AIHintState`。
- 行为规则：
  1. `status='ready'` 且 `action !== null`：
     - 结论行 = `actionLabel(action)` 原文（如 `建议打出 九万`），加粗/高亮；
     - 理由行 = `rationale` 原文，不做截断改写（超长由 CSS 行数省略，原文必须在 DOM 文本中）。
  2. `status='ready'` 且 `action === null`：不渲染结论行，仅理由行；若 `rationale === ''` 则整条不显示。
  3. `status='loading'`：文案 = `正在分析当前牌局，已思考 {thinkingSeconds} 秒…`（与 `ActionBar.tsx:39` 现状同字同标点）。
  4. `status='error'`：文案 = `决策提示暂不可用：{rationale}`（与 `ActionBar.tsx:50` 现状同字同标点）。
  5. 全站唯一：`ActionBar` 内不再渲染任何 `hintFeedback`/`hintResult` 节点；`showHintFeedback` 逻辑删除。
  6. `data-testid="ai-hint-conclusion"` / `data-testid="ai-hint-rationale"` 供断言。
- 状态迁移：见 0.3。
- 输出/副作用：无网络请求，无状态写入。
- 依赖：REQ-1。

### REQ-RZW-22-3：可关闭（P0）

- 用户故事：作为玩家，看完建议后我想一键收起，不要它一直挡着。
- 输入：关闭按钮 `<button aria-label="关闭决策建议">`，可点区域 ≥ 24×24 px（`min-width/min-height: 24px` 或 padding 撑开），位于气泡右上角，与结论行同排。
- 行为规则：
  1. 点击 → 气泡在下一帧（≤16 ms）不可见（`display:none` 或卸载），`dismissedDecisionId = hint.decisionId`。
  2. 同一 `decisionId` 内：`status` 由 `loading` → `ready`/`error` 不得自动重现（TC-22-08）。
  3. `decisionId` 变化 → 清空 `dismissedDecisionId`（换到我的下一手，气泡可再次出现）。
  4. 已关闭时点「提示」按钮 → 清空 `dismissedDecisionId`，气泡在 200 ms 内重新可见（loading/ready 均可）。
  5. 关闭按钮可键盘触达（`Tab` 可达、`Enter`/`Space` 可触发）；关闭后焦点回落到「提示」按钮。
- 状态迁移：见 0.3。
- 输出/副作用：仅前端本地 state，不入库、不上报服务端。
- 依赖：REQ-1。

### REQ-RZW-22-4：生命周期（P0）

- 用户故事：作为玩家，我不希望看到过期建议。
- 输入：`GameTable.tsx` 的 `aiHint`（在线态 `onlineHint` + `snapshot` 相等性；本地态 `local.aiHint`）、`trusteeshipEnabled`、`settlementReady`（`shouldShowSettlement(...)`）。
- 行为规则：
  1. 可见条件：`status ∈ {loading, ready, error}` 且 `decisionId` 未关闭 且 无结算 且 未托管。
  2. `idle`（`INITIAL_AI_HINT`）不可见，且不渲染空壳节点（无 `data-testid="ai-hint-bubble"`）。
  3. 玩家行动（`performAction` 被调用）→ `aiHint` 回落 `idle` → 气泡在下一帧消失。
  4. 开启托管 → 在线态 `aiHint` 强制 `INITIAL_AI_HINT`、本地态 `useGameEngine` 重置 → 气泡消失。
  5. 结算面板出现（`settlementReady === true`）→ 气泡隐藏，且不得出现在结算层之上。
  6. 换局（`startNewGame`/`rematchLocalGame`/`returnToStart`）→ 气泡消失。
  7. 断线重连后 `snapshot` 不等 → `onlineHint` 判定为 `INITIAL_AI_HINT` → 气泡消失（沿用现状机制，不新增逻辑）。
  8. 气泡容器 `z-index: 60`（高于牌桌中部信息 18/20，低于结算弹窗 100/120）。
- 状态迁移：见 0.3。
- 输出/副作用：无。
- 依赖：REQ-1。

### REQ-RZW-22-5：布局不遮挡与回归（P0）

- 用户故事：作为手机玩家，气泡不能把我的牌和按钮挤走。
- 行为规则：
  1. 气泡出现前后：手牌区容器与操作按钮组（`ActionBar` 根节点）的 `getBoundingClientRect().top` 差值均为 0 px。
  2. 移除 `ActionBar` 的 `withFeedback` 类使用；`ActionBar.module.css` 中 `.hintFeedback`/`.hintResult`/`.thinking`/`withFeedback` 相关规则若已无引用，一并删除（不留死代码）。
  3. `max-width: min(320px, calc(100vw - 32px))`；理由行最多 4 行，`-webkit-line-clamp: 4` 或 `max-height` 等效手段，气泡总高 ≤ 96 px（含 padding，不含尖角）。
  4. 双端 `document.documentElement.scrollWidth ≤ window.innerWidth`。
  5. 点「提示」后推荐动作按钮仍带 `recommended` 金框（`ActionBar` 现有 `actionsMatch` 标记，不改）。
  6. 无气泡时出牌/碰/杠/胡/过流程与改动前一致，无 console error、无 React key/warning。
- 依赖：REQ-1、REQ-3。

---

## 5. 异常与边界

| 场景 | 判定 | 本需求处理 |
|---|---|---|
| 荒庄/流局 | 引擎侧已结算出 `settlement` | 不改引擎；结算出现即隐藏气泡（REQ-4.5） |
| 抢杠 | 引擎侧动作流 | 不改；抢杠后 `decisionId` 变化 → 旧气泡失效 |
| 捉鸡 | 结算面板展示 | 不改；结算层 z 100/120 > 气泡 z 60，且气泡强制隐藏 |
| 断线重连 | 在线态 `snapshot` 不等 | 沿用 `onlineHint` 相等性判定，气泡消失；重连后需重新点「提示」 |
| 并发出牌/连点「提示」 | 连续两次点击 | 第二次点击时按钮 `disabled`（`hintLoading`），不产生第二个气泡；任一时刻最多 1 个气泡节点 |
| 非法操作 | 非我方决策期/不可提示 | `hintDisabled` 已覆盖（换三张、报听、非 `waitingForHuman`）；气泡不可见、按钮不可点 |
| 关闭后仍在计算 | loading 关闭 | 计算完成不弹回（TC-22-08） |
| 理由为空 | `rationale === ''` | ready 只渲染结论行；error 渲染 `决策提示暂不可用：` + 空 → 需回退为 `决策提示暂不可用：未知错误`（`GameTable.tsx:108` 已有兜底 `无法计算当前建议`，沿用即可） |
| 极长理由 | 300 字 | 4 行省略，高度 ≤ 96 px；`title` 属性可选，不强制 |
| 视口变化 | resize / 横竖屏切换 | 100 ms 内重算几何，可见性不变 |
| 移动端越界 | 390×844 | 平移优先（见 4.1.3） |
| 键盘导航 | 关闭按钮 | `Tab` 可达，`Esc` 不要求 |

---

## 6. 验收标准（逐条可勾选）

**测试前提（避免误判）**

- P1：`loading` 态只在**本地对局**产生（`useGameEngine.requestAIHint` 走 HTTP + 计时器）；在线态 `GameTable.onlineHint` 为同步本地算法，只出 `ready`/`error`。TC-22-09 必须在本地对局执行。
- P2：`error` 态难以在真实对局注入，TC-22-10 用组件测试注入 `AIHintState{status:'error'}` 判定，并额外给一张真实失败截图（可选）。
- P3：几何断言统一用 `getBoundingClientRect()` 数值，不用截图目测；截图仅作辅助证据。
- P4：`dev@d35bd43` 基线红灯归 RZW-18，不计入本需求。

### 6.1 几何（REQ-1）

- [ ] **TC-22-01** Given 1440×900、本地对局轮到我出牌 When 点「提示」且气泡可见 Then `bubble.bottom − hintButton.top ∈ [6, 10]` px
- [ ] **TC-22-02a** Given 1440×900 When 气泡可见 Then `|bubble.centerX − hintButton.centerX| ≤ 2` px
- [ ] **TC-22-02b** Given 390×844 When 气泡可见 Then 若 `|centerX 差| > 2`，必须同时满足 `bubble.left ≥ 8` 且 `bubble.right ≤ window.innerWidth − 8`；若 `|centerX 差| ≤ 2` 则本条自动通过
- [ ] **TC-22-03** Given 气泡可见 Then 存在向下尖角元素，`10 ≤ 尖角宽度 ≤ 14` px，尖角中心 x 与按钮中心 x 差 ≤ 2 px（若已平移，则与「指向按钮」的期望偏移一致，允许尖角在气泡内偏移）
- [ ] **TC-22-04** Given 同一页面 When 视口由 1440×900 改为 390×844 并触发 resize Then 100 ms 后 TC-22-01、02a/02b、03 仍成立

### 6.2 内容（REQ-2）

- [ ] **TC-22-05** Given `status='ready'`、`action={type:'discard', card:九万}`、`rationale='手牌搭子已成型…'` When 气泡渲染 Then `[data-testid="ai-hint-conclusion"]` 文本 === `建议打出 九万`，`[data-testid="ai-hint-rationale"]` 文本 === rationale 原文；且 `ActionBar` 子树内 `[class*="hintFeedback"]`、`[class*="hintResult"]` 数量为 0，页面中 `建议打出 九万` 出现次数为 1

### 6.3 关闭（REQ-3）

- [ ] **TC-22-06** Given 气泡可见 When 点击 `[aria-label="关闭决策建议"]` Then 下一帧 `[data-testid="ai-hint-bubble"]` 不存在；同 `decisionId` 内重复渲染不重现
- [ ] **TC-22-07** Given 已关闭且 `status='ready'` When 点击 `[aria-label="获取决策提示"]` Then 200 ms 内气泡重新可见
- [ ] **TC-22-08** Given `status='loading'` When 点关闭，随后计算完成（`status='ready'`）Then 气泡仍不可见

### 6.4 生命周期（REQ-4）

- [ ] **TC-22-09** Given 本地对局、点「提示」后第 N 秒 When 气泡为 loading Then 文案含子串 `正在分析当前牌局，已思考` 且数字 === `thinkingSeconds`（±1 秒）
- [ ] **TC-22-10** Given 组件注入 `{status:'error', rationale:'网络超时'}` When 渲染 Then 文本含 `决策提示暂不可用：网络超时`
- [ ] **TC-22-11** Given 气泡可见 When 玩家打出任意一张牌 Then 下一帧气泡消失
- [ ] **TC-22-12** Given 气泡可见 When 点击「开启托管」Then 气泡消失
- [ ] **TC-22-13** Given 气泡可见 When 结算面板出现 Then `document.elementFromPoint(bubbleCenter)` 命中结算面板或其后代，气泡不在其上

### 6.5 布局与回归（REQ-5）

- [ ] **TC-22-14** Given 1440×900 与 390×844 When 气泡可见 Then `document.documentElement.scrollWidth ≤ window.innerWidth`（双端各一条）
- [ ] **TC-22-15** Given 记录气泡出现前手牌区与 `ActionBar` 根部 `top` When 气泡出现 Then 两个 `top` 差值均为 0 px
- [ ] **TC-22-16** Given `rationale` 为 300 个汉字 When 气泡渲染 Then 气泡高度（不含尖角）≤ 96 px，且理由行 `scrollHeight > clientHeight`（确有省略）
- [ ] **TC-22-17** Given 无气泡 When 依次执行出牌、碰、杠、胡、过 各一次 Then 行为与 `dev@d35bd43` 一致，console 无 error
- [ ] **TC-22-18** Given 点「提示」后结果 `action` 属于可用动作 When 渲染 Then 对应操作按钮带 `recommended` 类（金框）

---

## 7. 优先级

全部 P0。理由：五项同属一个用户可见功能面（气泡出现→读到→收起→不挡操作），任一项缺失都会让老板看到的仍是「旧的平铺文字」或「被挡住的操作区」，无法拆分交付；且同属 11-27 20:00 发版窗口范围。

---

## 8. 待确认项

| # | 事项 | 负责人 | 截止 | 默认处理 |
|---|---|---|---|---|
| 1 | 视觉细节（气泡底色/描边/阴影/圆角）是否沿用牌桌深绿金边风格 | 老板（可不答） | 11-27 12:00 | 按默认：`rgba(15,48,43,0.96)` 底 + `rgba(214,186,126,0.3)` 边 + 9 px 圆角，与 `AIDecisionDock.module.css` 一致 |
| 2 | 气泡是否需要在鼠标悬停时保持（不自动消失） | 老板（可不答） | 11-27 12:00 | 按默认：不自动消失，仅由关闭按钮/生命周期事件隐藏 |
| 3 | `docs/PRD-RZW-22-ai-hint-bubble.md` 入仓 | 开发 Agent | 11-27 14:00 | 由 RZW-33 首个提交带入 `docs/`（内容取自 RZW-32 附件） |

---

## 9. 追溯矩阵

| REQ-ID | 验收项 | 测试用例 | 文档来源 / 代码锚点 |
|---|---|---|---|
| REQ-RZW-22-1 | 4.1，6.1 | TC-22-01/02a/02b/03/04 | `AIDecisionDock.tsx:23-32`、`GameTable.module.css:388`（`.tableBottomTools` z 55） |
| REQ-RZW-22-2 | 4.2，6.2 | TC-22-05 | `ActionBar.tsx:35-52,84,163`、`agentHint.ts:93-105` |
| REQ-RZW-22-3 | 4.3，6.3 | TC-22-06/07/08 | 现状无关闭按钮，新增 |
| REQ-RZW-22-4 | 4.4，6.4 | TC-22-09/10/11/12/13 | `GameTable.tsx:96-110`、`useGameEngine.ts:204-215,887-930`、`SettlementModal.module.css:18,244` |
| REQ-RZW-22-5 | 4.5，6.5 | TC-22-14/15/16/17/18 | `ActionBar.module.css:27-36,164-173`、`ActionBar.tsx:84,163` |

---

## 附：修订记录

- **v2（2026-11-26）**
  1. 原 TC-22-02（双端中心对齐 ≤2 px）与 TC-22-14（无横向滚动）在 390×844 冲突：按钮中心偏右，320 px 气泡按中心对齐必然右侧越界。拆为 TC-22-02a（1440×900，≤2 px）与 TC-22-02b（390×844，不越界优先，允许平移）；优先级写入 4.1.3。
  2. 补「测试前提」：`loading` 仅本地对局产生，`error` 用组件注入。
  3. 补数据契约、可见性纯函数、状态机表、异常边界表。
