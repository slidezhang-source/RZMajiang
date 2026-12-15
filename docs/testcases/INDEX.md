# 测试用例集索引（docs/testcases/INDEX.md）

Owner：测试 Agent。下表登记 TC-ID 与 REQ-ID 的对应关系。层级：单元 / 集成 / UI / 手工；套件：smoke / regression / full。

## 验收用例：REQ-2026-1204-02（听牌提示绿色化 + 唯一金色最优张，RZW-134）

验证对象：`feat/req-2026-1204-02-ting-hint-ev` @ `6bb10b62d8e9dd97d9516eefa8c5ded33e1ffbcf`（目标 `dev`，PR #3，未合入）；本地端口 15173 / 18787 / 18788（`deploy.sh` 环境变量覆盖，Agent 为 fake 模式），联机 `/health` 的 `buildCommit` = `6bb10b62d8e9dd97d9516eefa8c5ded33e1ffbcf`。UI 脚本在仓库根目录以 `node Client/e2e/rzw-134-tingev-acceptance.mjs http://127.0.0.1:15173` 运行（依赖仓库本地可解析的 playwright 包和 Chromium，截图输出到 `EVIDENCE_DIR`，默认 `./evidence`）。

| TC-ID | 标题 | 层级 | 对应 REQ / 依据 | 套件 | 自动化状态与位置 | 最近执行结果 |
|---|---|---|---|---|---|---|
| TC-TINGEV-01 | 3 候选固定快照：avgScore/totalRemaining/danger/ev 与写死期望误差 ≤1e-6，bestKey 一致 | 单元 | REQ-2026-1204-02-1；PRD 4.1/6 | smoke, regression | `Client/src/components/discardTingValue.test.ts`（固定风险注入，不调用被测函数生成期望） | 通过 2026-12-04 `6bb10b6`：期望 [[5,4,0.1,0.55],[3,2,0.5,0.05],[7,0,0.9,0.3]]，bestKey=w5 |
| TC-TINGEV-02 | 单候选 bestKey=该张且 ev=0.3 | 单元 | -1 | smoke | 同上 | 通过：bestKey=T2，ev=0.3 |
| TC-TINGEV-03 | 两候选 ev 并列取手牌索引较小者 | 单元 | -1 | regression | 同上 | 通过：并列 ev=0.3，bestKey=w8（插入顺序第一） |
| TC-TINGEV-04 | 同分同张数时 danger 小者胜 | 单元 | -1 | regression | 同上 | 通过：danger 0.5 vs 0.8，bestKey=w5 |
| TC-TINGEV-05 | 空候选集 bestKey=null | 单元 | -1 | regression | 同上 | 通过：`{values:[],bestKey:null}` |
| TC-TINGEV-06 | 14 个候选 100 次中位数 ≤50ms | 单元 | -1 | regression | 同上 | 通过：14 候选（allCards 每 rank 取一）100 次计时，中位数远小于 50ms |
| TC-TINGEV-07 | 正常出牌阶段 3 个角标 data-best true=1/false=2，金色唯一 | UI | -2；PRD 4.2 | smoke | `Client/e2e/rzw-134-tingev-acceptance.mjs` 场景 A（seed 13175，1440×900） | 通过 2026-12-04：w5/w8 绿、T2 金；bestTrue=1，bestFalse=2 |
| TC-TINGEV-08 | 普通角标命中 --ting-green-*，最优命中 --ting-gold-*，光晕对应令牌 | UI | -2 | smoke | 同上（计算样式 + SVG stop 解析） | 通过：绿 stop = #e6fff0/#8ff0b4/#2f9e63/#b8f5cf、光晕 rgba(92,255,137,.95)；金 stop = #fff1cd/#e6c887/#b58b49/#e9cc91、光晕 rgba(244,205,116,.95) |
| TC-TINGEV-09 | 金色尺寸 ≥ 绿色 1.1 倍且存在 data-best-ring | UI | -2 | smoke | 同上；场景 D（390×844） | 通过：1440 下 36.8/32=1.15；390 下 23.16/20.14=1.15；ring 仅金色存在；金色张 bestTile 描边 #e9cc91 |
| TC-TINGEV-10 | 报听选择模式候选全绿、无金色、无外环 | UI | -2；PRD 4.2 | smoke | 同上场景 B（seed 13175 点「报听」） | 通过：3 角标 data-best 全 false、无 ring、绿色令牌 |
| TC-TINGEV-11 | 打出金色张后角标消失、新候选集 bestKey 唯一 | UI | -2；PRD 5 | regression | 同上场景 A（点击 T2 出牌后等待下一轮） | 通过：T2 角标消失；新候选集 w5/w8/t2，bestTrue=1 且为 t2 |
| TC-TINGEV-12 | 听牌面板 .waitNumber/.tags/.total 绿色、无金色 | UI | -3；PRD 4.3 | smoke | 同上场景 A（悬停候选牌，计算样式 + CSSOM 规则） | 通过：waitNumber/total = rgb(169,240,196)；tags 规则 color rgb(169,232,194)/border rgba(127,216,164,.19)；面板边框 rgba(127,216,164,.376)=#7fd8a460；无金色值 |
| TC-TINGEV-13 | AI 推荐张不在候选集时无金色 | UI | -4；PRD 4.4 | regression | 同上场景 E（seed 1 无候选局，点「提示」） | 通过：推荐张 T1 无 bestTile 类、border transparent、无金色光晕；全屏无金色 |
| TC-TINGEV-14 | AI 推荐张 = bestKey 时金色唯一且无叠加类名 | 单元（UI 等价渲染） | -4；PRD 4.4 | regression | `Client/src/components/PlayerHand.tingev.test.tsx` | 通过：同张同时 data-recommended=true 与 data-best=true，class 仅 bestTile，ring 唯一 |
| 补充：托管 | 托管开启后手牌提示与金色不显示 | UI | PRD 5（托管） | smoke | `Client/e2e/rzw-134-tingev-acceptance.mjs` 场景 C | 通过：托管前 3 角标，开启后 marker=0、data-best=true=0 |
| 补充：全量回归 | 根目录 `npm test` 全绿 | 集成 | 回归基线 | smoke, regression | 命令：根目录 `npm test`（vitest run） | 通过 2026-12-04 `6bb10b6` + 本轮测试资产：103 套 / 678 项（删临时扫描文件后 102 套 / 677 项）0 失败 |

## 验收用例：REQ-RZW-18（dev 基线测试红灯修复，RZW-25）

| TC-ID | 标题 | 层级 | 对应 REQ / 依据 | 套件 | 自动化状态与位置 | 最近执行结果 |
|---|---|---|---|---|---|---|
| TC-01 | 根目录 npm test 全绿（0 失败、0 跳过） | 集成 | REQ-RZW-18 | smoke, regression | 命令：根目录 `npm test`（vitest run） | 通过 2026-11-26（RZW-25 验收 `92fb499`：90 套 / 560 项，RZW-30 归档分支：90 套 / 564 项） |
| TC-02 | 父提交 8c261dd 红灯复现与口径核对 | 集成 | REQ-RZW-18 | regression | 命令：`git worktree` 基线 + `npm test`（见 RZW-25 回执） | 通过 2026-11-26：500 通过/1 断言失败/5 套加载失败，exit 1 |
| TC-03 | 无 skip/only/todo/删用例/放宽断言的豁免式通过 | 手工 | REQ-RZW-18 | regression | 命令：`git diff 8c261dd..92fb499` + 全仓 grep（见 RZW-25 回执） | 通过 2026-11-26 |
| TC-04 | effectImage Node 守卫与五套特效测试加载 | 单元 | REQ-RZW-18；`Client/src/components/effectImage.ts` | regression | 命令：`npx vitest run Client/src/components/{CinematicEffect,GameEffectLayer,KongDuelArt,SpecialHuEffect,settlementEffects}.test.tsx` | 通过 2026-11-26（5 套 59/59） |
| TC-05 | 特效预览浏览器表现（单吊/清单吊/天胡/地胡 × 候选页/桌效预览页） | UI | REQ-RZW-18 | smoke | 自动化：`Client/e2e/tc05-effects-preview.mjs`（Playwright Chromium，传入服务器测试端口 5990 的 baseURL，通过 5992 的 `/health` 核验版本） | **服务器测试端口通过**（RZW-25，2026-11-26，`buildCommit` 与 `92fb499` 一致，8 面 canvas 非空，0 图片加载失败，0 控制台 error/warning） |
| TC-06 | mobileLayout 29%/14% 断言与现网 CSS 一致 | 单元 | REQ-RZW-18；fbbc279 引入值 | regression | 文件：`Client/src/components/mobileLayout.test.ts` | 通过 2026-11-26 |
| TC-07 | 改写断言与实现一致（含 data-pattern 三牌型分支） | 单元 | REQ-RZW-18；497206f、4173079 | full | 文件：`Client/src/components/SpecialHuEffect.test.tsx`、`settlementEffects.test.tsx`；依据：`BigHandEffect.tsx:93` `pattern in SELECTED_EFFECTS` 补集 = di_long/bao_ting_hu/sha_bao_hu | 通过 2026-11-26 |
| TC-08 | 分支卫生：diff --check / 单提交 / 隔离 rzw-14 | 手工 | REQ-RZW-18 | regression | 命令：`git diff --check`、`git log 8c261dd..92fb499`、`git branch --contains`（见 RZW-25 回执） | 通过 2026-11-26 |

### TC-05 复测

在仓库根目录安装脚本依赖及 Chromium。

```bash
npm install --prefix Client --no-save --package-lock=false playwright@1.65.1
npm exec --prefix Client -- playwright install chromium
```

先检查服务器联机服务的 `/health`，确认 `buildCommit` 与本轮待验提交的完整 SHA 完全一致。再将服务器 Web 测试地址传给脚本。

```bash
node Client/e2e/tc05-effects-preview.mjs http://120.26.66.19:5990
```

检查脚本退出码、当前目录下的 8 张截图和 `tc05-console.log`（包括 warning）。

## 验收用例：REQ-RZW-24（海底捞月默认开启，RZW-42）

| TC-ID | 标题 | 层级 | 对应 REQ / 依据 | 套件 | 自动化状态与位置 | 最近执行结果 |
|---|---|---|---|---|---|---|
| TC-24-01 | 默认规则 seaBottom={multiplier:2,mustWin:false} 且冻结 | 单元 | REQ-RZW-24；AC-24-01 | regression | 断言在 `RZW-41-verify-sea-bottom.mjs`（开发附件）+ `Engine/tests/sea-bottom.test.ts` | 通过 2026-11-27 `fdd02dd`（本地自测+引擎层） |
| TC-24-02 | seaBottomActive 边界（剩 3/2/1/0 真、剩 4 假） | 单元 | AC-24-02 | regression | 文件：`Engine/tests/sea-bottom.test.ts` | 通过 2026-11-27 |
| TC-24-03 | 海底自摸牌型分 ×2、杠分鸡分不变 | 集成 | AC-24-03 | smoke, regression | 命令：`node RZW-41-verify-sea-bottom.mjs`（种子 58 fixture 回放） | 通过 2026-11-27：10→20，鸡分 [0,0,5,9]、杠分 [10,0,0,0] |
| TC-24-04 | 海底点炮同 TC-24-03 | 单元 | AC-24-04 | regression | 文件：`Engine/tests/sea-bottom.test.ts` | 通过 2026-11-27 |
| TC-24-05 | 海底流局乘数不生效 | 单元 | AC-24-05 | regression | 文件：`Engine/tests/sea-bottom.test.ts` | 通过 2026-11-27 |
| TC-24-06 | mustWin 开/关的动作集合差异 | 单元 | AC-24-06 | regression | 文件：`Engine/tests/sea-bottom.test.ts` | 通过 2026-11-27 |
| TC-24-07 | 规则编辑器默认勾选、倍率 2、必胡未勾 | UI | AC-24-07 | smoke, regression | 脚本：`RZW-41-verify-sea-bottom.mjs` 浏览器段（传 5990 地址） | **服务器测试端口通过** 2026-11-27 `5990@fdd02ddd1cb0` |
| TC-24-08 | 自定义方案保存关闭后新局仍关闭 | UI | AC-24-08 | regression | 同上（脚本含保存-重载-开局链路） | **服务器测试端口通过** 2026-11-27 |
| TC-24-09 | 见杠三 / 疯狂捉鸡预制仍关闭海底 | UI | AC-24-09 | regression | 同上 | **服务器测试端口通过** 2026-11-27 |
| TC-24-10 | 牌桌剩 3 张显示「海底 · 剩3张」 | UI | AC-24-10 | regression | 同上 + 截图 `evidence-rzw24-sea-table.png`（RZW-50 回执附件） | **服务器测试端口通过** 2026-11-27 |
| TC-24-11 | GAME_RULES / RULES 仅海底默认值表述改动 | 手工 | AC-24-11 | regression | 命令：`git diff origin/dev HEAD -- docs/GAME_RULES.md RULES.md` | 通过 2026-11-27：各 1 行 |
| TC-24-12 | `npm test` 全绿、skip 不增长 | 集成 | AC-24-12 | smoke, regression | 命令：分支根目录 `npm test` | 通过 2026-11-27：92 套 / 584 项，0 失败 0 跳过 |

## 验收用例：REQ-RZW-22（AI 建议气泡，RZW-34）

自动化统一入口：`Client/e2e/test-ai-hint-bubble.mjs`（PRD v2 第 6 章，fixtures `ai-hint-bubble.json`，几何用 `getBoundingClientRect` 数值断言）。2026-11-27 全组在 `5990@f47a18384aae` 复跑通过；注意 goto 默认超时 6s 对公网牌面图加载偏紧，测试副本放宽到 20s（仅超时参数，阈值不变）。

| TC-ID | 标题 | 层级 | 套件 | 最近执行结果 |
|---|---|---|---|---|
| TC-22-01 | 桌面 gap∈[6,10]px | UI | regression | **服务器端口通过** 2026-11-27（gap=8） |
| TC-22-02a/b | 中心对齐 ≤2px / 手机不越界优先 | UI | regression | **通过**（desktop delta=0；mobile delta=61 但 left=62≥8、right=382≤382） |
| TC-22-03 | 尖角宽 10–14px、指向按钮 | UI | regression | **通过**（宽 12、arrowDelta=0） |
| TC-22-04 | 视口 1440→390 切换后仍成立 | UI | regression | **通过**（切换后 assertGeometry 复测） |
| TC-22-05 | 结论+理由唯一、ActionBar 无重复 | UI | smoke, regression | **通过**（建议打出 九万，出现 1 次，反馈节点 0） |
| TC-22-06 | 点关闭消失、同 decisionId 不重现 | UI | regression | **通过** |
| TC-22-07 | 关闭后再点提示重开 | UI | regression | **通过**（200ms 内重开，同 decisionId） |
| TC-22-08 | loading 中关闭不弹回 | UI | regression | **通过** |
| TC-22-09 | loading 文案含「正在分析当前牌局，已思考」（本地对局） | UI | regression | **通过**（delayMs=1600 路由桩，本地对局） |
| TC-22-10 | error 文案「决策提示暂不可用：网络超时」 | 单元 | regression | 通过 2026-11-27（`Client/src/components/AIDecisionDock.test.tsx`，5/5） |
| TC-22-11 | 出牌下一帧气泡消失 | UI | regression | **通过** |
| TC-22-12 | 开托管气泡消失 | UI | regression | **通过** |
| TC-22-13 | 结算面板弹出后命中结算层 | UI | regression | **通过**（elementFromPoint 命中，换局无气泡） |
| TC-22-14 | 双端无横向滚动 | UI | regression | **通过**（scrollWidth=innerWidth） |
| TC-22-15 | 出现前后手牌区/按钮组 top 差 0px | UI | regression | **通过** |
| TC-22-16 | 300 字理由高度 ≤96px 有省略 | UI | regression | **通过**（94px，4 行 clamp） |
| TC-22-17 | 无气泡时出牌/碰杠胡过流程一致、无 console error | UI | smoke, regression | **通过**（5 场景，errors/warnings 0） |
| TC-22-18 | 推荐动作金框保留（仅碰） | UI | regression | **通过** |

> 注（2026-11-30，RZW-70）：REQ-RZW-57 更新了气泡定位口径及 `test-ai-hint-bubble.mjs` 断言（`48f6d6e`）。TC-22-02a/b 已 retire（产品经理 2026-11-30 确认），由 TC-57-01/03 取代。

## 验收用例：REQ-RZW-57（AI 提示气泡右边缘对齐，RZW-66/RZW-70）

自动化统一入口：`Client/e2e/test-ai-hint-bubble.mjs`（assertResponsiveAlignment 5 视口 + assertGeometry，360×640 走 clamped 分支；fixtures `ai-hint-bubble.json`，出牌场景 seed 8 / decision 1，期望「建议打出 九万」）。360×640 口径按产品经理 2026-11-30 裁决：钳制 left=8、宽保持 320px、右差 7px 属预期，不适用 ≤1px。

| TC-ID | 标题 | 层级 | 对应 REQ/依据 | 套件 | 最近执行结果 |
|---|---|---|---|---|---|
| TC-57-01 | AC1 四视口（1440×900/1024×768/844×390/390×844）\|气泡.right−胶囊.right\|≤1px | UI | REQ-RZW-57 | regression | 通过 2026-11-30 `48f6d6e`（RZW-70 实测 diff=0×4） |
| TC-57-02 | AC4 360×640 溢出钳制（left=8±1、宽=320±1、right≤innerWidth−7、与胶囊不相交、右差∈[0,8]） | UI | AC4 + 产品裁决 | regression | 通过 2026-11-30（实测 8/320/328≤353/gap=7/差 7） |
| TC-57-03 | AC2 五视口箭头中心与提示按钮差 ≤2px、两端距气泡边框 ≥6px | UI | AC2 | regression | 通过 2026-11-30（arrowDelta=0×5、edgeGap≥62） |
| TC-57-04 | AC3 五视口气泡底边 ≤ 胶囊顶边−7px、不与胶囊/按钮矩形相交 | UI | AC3 | regression | 通过 2026-11-30（gap=7×5、overlap=false） |
| TC-57-05 | AC5 五视口无横向滚动（scrollWidth ≤ innerWidth） | UI | AC5 | regression | 通过 2026-11-30（scrollWidth=innerWidth×5） |
| TC-57-06 | AC6 关闭/重开、loading/ready/error 三态文案、4 行截断、内容不横向溢出无回退 | UI+单元 | AC6 | regression | 通过 2026-11-30（e2e TC-22-06/07/08/09/16 复用全绿；error 文案断言在 `AIDecisionDock.test.tsx:30-31`；300 字理由 4 行、overflow=0） |

## 验收用例：REQ-RZW-25（落牌接管动画，RZW-45）

自动化入口：`Client/e2e/rzw-25-discard-handoff.mjs`（rAF 逐帧采样 ≤16.8ms；联机矩阵用内置可复现 WS 消息序列，单机用种子 25+托管）。2026-11-27 在 `5990@a117720e2f07293d58947e7cfad54134d0df054f`复跑 36 项全 PASS；目视复核用录像 `RZW-25-mobile.webm` 抽帧（含手机左/右侧家）。

| TC-ID | 标题 | 层级 | 套件 | 最近执行结果 |
|---|---|---|---|---|
| TC-25-01 | 四座位 × 双端可见实例最大值 = 1 | UI | smoke, regression | **服务器端口通过** 2026-11-27（联机/单机 × desktop/mobile 全 1） |
| TC-25-02 | 放大件终点与池槽位中心/尺寸偏差 ≤2px | UI | regression | **通过**（0.0/0.0px） |
| TC-25-03 | 交接时长 ∈[220,380]ms | UI | regression | **通过**（319.6–336.8ms） |
| TC-25-04 | 飞行朝向正确无翻面（top180/left+90/right−90/bottom0） | UI | regression | **通过** |
| TC-25-05 | waiting 池内不可见且停留 ≥1000ms | UI | regression | **通过**（1000.7–1003.9ms） |
| TC-25-06 | 碰/明杠/胡吃走仍播上浮、无双影残留 | UI | regression | **通过**（peng/ming_gang/hu；本游戏不吃牌，RULES.md:14；暗杠/抢杠变体未单测） |
| TC-25-07 | reduced-motion 可见实例 ≤1 | UI | regression | **通过**（交接 1.6–2.2ms 直落） |
| TC-25-08 | 快速连打 10 张逐帧 ≤1 无错位 | UI | regression | **通过**（WS 矩阵 10 张，并行飞行=4 无叠加） |
| TC-25-09 | 根目录 `npm test` 全绿无新增 skip | 集成 | smoke, regression | 通过 2026-11-27：91 套 / 571 项，0 失败 0 跳过 |

> 注：`5990` 服务器端口结果为验收证据；单机/引擎层结果按 RZW-16 PORT-2 标「本地自测」。

## 套件盘点（90 套 / 564 项，RZW-30 归档分支）
| 测试文件 | 用例数 | 层级 | 自动化 | 套件 |
|---|---|---|---|---|
| Client/src/state/gameReducer.test.ts | 27 | 单元 | vitest | regression |
| Engine/tests/rules.test.ts | 43 | 单元 | vitest | regression |
| Engine/tests/settlement.test.ts | 18 | 单元 | vitest | regression |
| Engine/tests/scoring-config.test.ts | 16 | 单元 | vitest | regression |
| Client/src/components/SettlementModal.test.tsx | 12 | 单元（组件） | vitest | regression |
| Engine/tests/engine.test.ts | 22 | 单元 | vitest | regression |
| Engine/tests/integration.test.ts | 9 | 单元 | vitest | regression |
| Agent/algorithm/algorithm.test.ts | 15 | 集成 | vitest | regression |
| Engine/tests/snapshot.test.ts | 8 | 单元 | vitest | regression |
| Client/src/components/SettlementScoreEffect.test.tsx | 13 | 单元（组件） | vitest | regression |
| Client/src/agent/AgentOrchestrator.test.ts | 7 | 单元 | vitest | regression |
| Client/src/components/tingHints.test.ts | 12 | 单元 | vitest | regression |
| Server/GameRoom.test.ts | 9 | 集成 | vitest | regression |
| Engine/tests/game-modes.test.ts | 25 | 单元 | vitest | regression |
| Engine/tests/chicken-config.test.ts | 10 | 单元 | vitest | regression |
| Engine/tests/no-shuffle.test.ts | 5 | 单元 | vitest | regression |
| Engine/tests/sea-bottom.test.ts | 6 | 单元 | vitest | regression |
| Client/src/components/settlementEffects.test.tsx | 11 | 单元（组件） | vitest | regression |
| Client/src/components/GameEffectLayer.test.tsx | 32 | 单元（组件） | vitest | regression |
| Client/src/components/mobileLayout.test.ts | 9 | 单元 | vitest | regression |
| Client/src/components/PlayerHand.test.tsx | 7 | 单元（组件） | vitest | regression |
| Agent/algorithm/missing-suit.test.ts | 7 | 集成 | vitest | regression |
| Engine/tests/agent.test.ts | 5 | 单元 | vitest | regression |
| Agent/decisionService.test.ts | 4 | 集成 | vitest | regression |
| Client/src/state/onlineSync.test.ts | 5 | 单元 | vitest | regression |
| Client/src/rules/ruleProfiles.test.ts | 7 | 单元 | vitest | regression |
| Client/src/agent/decisionRecord.test.ts | 4 | 单元 | vitest | regression |
| Client/src/components/SpecialHuEffect.test.tsx | 11 | 单元（组件） | vitest | regression |
| Engine/tests/exchange.test.ts | 7 | 单元 | vitest | regression |
| Client/src/components/ActionBar.test.tsx | 4 | 单元（组件） | vitest | regression |
| Client/src/components/chickenHighlightState.test.ts | 7 | 单元 | vitest | regression |
| Engine/tests/seeded-game.test.ts | 5 | 单元 | vitest | regression |
| Client/src/components/gameModes.test.tsx | 6 | 单元（组件） | vitest | regression |
| Client/vite/snapshotStorage.test.ts | 4 | 单元 | vitest | regression |
| Client/src/components/OpponentArea.test.tsx | 8 | 单元（组件） | vitest | regression |
| Client/src/state/interaction.test.ts | 8 | 单元 | vitest | regression |
| Client/src/utils/snapshotYaml.test.ts | 4 | 单元 | vitest | regression |
| Client/src/state/localRoundSnapshot.test.ts | 2 | 单元 | vitest | regression |
| Client/src/components/settlementExplanation.test.ts | 4 | 单元 | vitest | regression |
| Server/exchange.test.ts | 2 | 集成 | vitest | regression |
| Engine/tests/ming-gang-settlement.test.ts | 9 | 单元 | vitest | regression |
| Client/src/components/settlementScoreSummary.test.ts | 4 | 单元 | vitest | regression |
| Client/src/components/TingWaitPanel.test.tsx | 4 | 单元（组件） | vitest | regression |
| Client/src/agent/config.test.ts | 6 | 单元 | vitest | regression |
| Server/game-modes.test.ts | 4 | 集成 | vitest | regression |
| Client/src/components/ExchangePanel.test.tsx | 5 | 单元（组件） | vitest | regression |
| Engine/tests/evaluation-chicken.test.ts | 3 | 单元 | vitest | regression |
| Server/server.test.ts | 2 | 集成 | vitest | regression |
| Engine/tests/evaluation-report.test.ts | 1 | 单元 | vitest | regression |
| Client/src/components/RulesEditorScreen.test.tsx | 3 | 单元（组件） | vitest | regression |
| Client/src/components/AIDecisionDock.test.tsx | 2 | 单元（组件） | vitest | regression |
| Client/src/components/PendingDiscardTile.test.tsx | 4 | 单元（组件） | vitest | regression |
| Engine/tests/features-optimization.test.ts | 1 | 单元 | vitest | regression |
| Client/src/state/actionRequestRouting.test.ts | 6 | 单元 | vitest | regression |
| Client/src/components/ScoringRulesEditor.test.tsx | 3 | 单元（组件） | vitest | regression |
| Server/playerView.test.ts | 2 | 集成 | vitest | regression |
| Client/src/state/localScoreLedger.test.ts | 3 | 单元 | vitest | regression |
| Agent/provider.test.ts | 2 | 集成 | vitest | regression |
| Client/src/components/ChickenTableHighlights.test.ts | 5 | 单元 | vitest | regression |
| Client/src/agent/localAlgorithmDecision.test.ts | 1 | 单元 | vitest | regression |
| Client/src/components/settlementVisibility.test.ts | 5 | 单元 | vitest | regression |
| Client/src/agent/agentHint.test.ts | 4 | 单元 | vitest | regression |
| Client/src/utils/snapshotPersistence.test.ts | 2 | 单元 | vitest | regression |
| Client/src/components/exposedCardHighlight.test.tsx | 3 | 单元（组件） | vitest | regression |
| Client/src/components/fanJiReveal.test.ts | 4 | 单元 | vitest | regression |
| Client/src/components/ChickenRulesEditor.test.tsx | 2 | 单元（组件） | vitest | regression |
| Client/src/components/OnlineLobbyPanel.test.tsx | 2 | 单元（组件） | vitest | regression |
| Client/src/rules/ruleProfileStorage.test.ts | 4 | 单元 | vitest | regression |
| Client/src/components/BellHuEffect.test.tsx | 3 | 单元（组件） | vitest | regression |
| Client/src/components/GameTableFeedback.test.tsx | 3 | 单元（组件） | vitest | regression |
| Client/src/components/ScoreLedgerModal.test.tsx | 2 | 单元（组件） | vitest | regression |
| Client/src/components/playerHandRecommendation.test.ts | 4 | 单元 | vitest | regression |
| Client/src/components/CinematicEffect.test.tsx | 1 | 单元（组件） | vitest | regression |
| Client/src/components/PlayerMeldArea.test.tsx | 5 | 单元（组件） | vitest | regression |
| Client/src/utils/agentDecisionYaml.test.ts | 1 | 单元 | vitest | regression |
| Client/src/components/AIStrategyControl.test.tsx | 1 | 单元（组件） | vitest | regression |
| Client/src/components/responsePrompt.test.ts | 2 | 单元 | vitest | regression |
| Client/src/components/discardPoolLayout.test.ts | 4 | 单元 | vitest | regression |
| Client/src/utils/createClientId.test.ts | 3 | 单元 | vitest | regression |
| Client/src/components/GameStartPanel.test.tsx | 2 | 单元（组件） | vitest | regression |
| Client/src/components/playerMeldGroups.test.ts | 2 | 单元 | vitest | regression |
| Client/src/state/localRematch.test.ts | 1 | 单元 | vitest | regression |
| Client/src/components/exchangeMotion.test.ts | 1 | 单元 | vitest | regression |
| Client/src/components/KongDuelArt.test.tsx | 4 | 单元（组件） | vitest | regression |
| Client/src/components/DebugTilePicker.test.tsx | 1 | 单元（组件） | vitest | regression |
| Client/src/agent/aiActionPacing.test.ts | 2 | 单元 | vitest | regression |
| Agent/prompt.test.ts | 1 | 集成 | vitest | regression |
| Client/src/components/ExitGameDialog.test.tsx | 1 | 单元（组件） | vitest | regression |
| Client/src/components/snapshotPanelState.test.ts | 2 | 单元 | vitest | regression |
| Client/src/utils/randomSeed.test.ts | 2 | 单元 | vitest | regression |

- 盘点来源：RZW-30 归档分支 2026-11-26 从根目录执行 `npm test`（Vitest）。RZW-25 在 `92fb499` 验收的 560 项全部保留，另含 RZW-14（`8ec545c`）在 `OpponentArea.test.tsx` 增加的 3 项和 `PlayerMeldArea.test.tsx` 增加的 1 项。
- Playwright/UI 脚本约定目录：`Client/e2e/`（本轮首次创建）。
