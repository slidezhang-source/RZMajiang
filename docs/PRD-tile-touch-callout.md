# PRD：牌面禁用浏览器图片长按菜单

- 需求 ID：REQ-2026-1204-01
- 类型：缺陷修复（bugfix）
- 分支：`bugfix/REQ-2026-1204-01-tile-no-image-callout`，从 `dev` 切出，合入 `dev`
- 提出人：老板（2026-12-04）
- 优先级：P1

## 0. 工程摘要

| REQ-ID | 一句话 | 优先级 | 依赖 |
|---|---|---|---|
| REQ-2026-1204-01 | 所有麻将牌面/牌背改为非 `<img>` 渲染，移动端长按不再弹「存储图像/下载图片」 | P1 | 无 |

状态机：不涉及游戏状态迁移，仅渲染层改动。

数据契约：无新增字段，无接口变更。

## 1. 背景与目标

- 现状：牌面由 `<img src="/tiles/.../*.png">` 承载，`Client/src/utils/tileMap.ts:6` 生成图片 URL；除 `tileMap.ts` 自身外共 25 个组件引用 `tileImage` / `tileBack`（`grep -rl "tileImage\|tileBack" Client/src` 共 26 个文件）。
- 问题：iOS Safari / Android Chrome 长按 `<img>` 会弹出系统图片菜单（存储图像 / 下载图片），玩家误触即中断牌局操作。
- 目标：浏览器不再把牌面识别为可下载图片；长按牌面 1.5 秒无系统菜单、无文字选中；牌面点击、拖动、出牌行为不变。

## 2. 用户与场景

玩家在手机上出牌，手指按住手牌超过 1 秒准备拖动或确认，系统弹出「存储图像」菜单挡住牌桌；关掉菜单后本次操作丢失，需要重新点牌。

## 3. 范围

In Scope：

- 所有麻将牌面与牌背的渲染：手牌、对家手牌背面、弃牌池、副露区、听牌提示、结算弹窗、捉鸡/杠/胡等特效与动画中的牌、调试选牌器、规则编辑器中的牌。
- 牌面容器的长按/选中行为。

Out of Scope：

- 非牌面图片（Logo、按钮图标、背景装饰图）。
- 游戏规则、计分、AI 决策、服务端协议。
- 桌面端右键菜单以外的其它交互。

## 4. 详细需求

### REQ-2026-1204-01 牌面不得由 `<img>` 元素承载

用户故事：作为手机玩家，我长按手牌时只应看到牌被选中/抬起，不应看到浏览器图片菜单。

行为规则：

1. 所有牌面/牌背渲染节点不得是 `<img>`，不得出现 `src` 指向 `/tiles/` 下 `.png` 的图片元素。改用容器元素（`div`/`span`）+ CSS `background-image`，或等价的 SVG/canvas 方案。
2. 使用 `background-image` 时：`background-size: 100% 100%`、`background-repeat: no-repeat`、`background-position: center`，保证与改动前牌面尺寸、比例、圆角、阴影一致。
3. 牌面容器统一加 `-webkit-touch-callout: none; -webkit-user-select: none; user-select: none;`。
4. 交互不变：手牌点击选中 → 再点出牌；按住拖动到弃牌区提交；桌面 hover 高亮；键盘 Enter/空格出牌；交换模式选中；报听提示；暗杠只显示牌背。
5. 原绑定在 `<img>` 上的 `onPointerDown`（拖动起点）、`onPointerEnter/Leave`、`onFocus/Blur`、`onKeyDown`、`draggable={false}` 语义迁移到新容器，事件目标与 `closest('[data-game-table]')` 查找保持可用。
6. 允许抽出共用牌面组件统一渲染，但不得改变各调用点的尺寸类名、动画类名与 `data-*` 钩子。

输入契约：无。

输出与副作用：DOM 中不再存在牌面 `<img>`；长按行为见验收。

依赖：无。

## 5. 异常与边界

- 特效层 `pointer-events: none` 的牌图：改为背景图后仍不得拦截点击。
- 拖动中 `event.currentTarget` 变化：拖动起点从 `img` 迁到容器后，`startHandDrag` 的坐标计算与拖影尺寸必须与改动前一致。
- 暗杠牌背、对家手牌背面旋转（`data-back-rotation`）：背景图渲染不得丢失旋转。
- 结算弹窗/特效中的小尺寸牌：`background-size` 拉伸后不得出现模糊或错位。
- jsdom 测试环境不加载图片资源：断言以 DOM 结构为准，不依赖图片加载完成。

## 6. 验收标准

| 编号 | Given | When | Then（判定阈值） |
|---|---|---|---|
| AC-1 | 渲染牌桌（含手牌、对家、弃牌池） | 查询 DOM | `document.querySelectorAll('img[src*="/tiles/"]').length === 0`，且牌面节点存在（数量与手牌数一致） |
| AC-2 | 打开结算弹窗 | 查询 DOM | 结算弹窗内 `img[src*="/tiles/"]` 数量为 0，牌面可见 |
| AC-3 | 触发出牌特效（如捉鸡/杠/胡） | 查询 DOM | 特效层内牌面不为 `img` |
| AC-4 | 手牌可出牌状态 | 点击一张牌再点一次 | 第一次选中（`data-touch-selected="true"`），第二次提交出牌；与改动前一致 |
| AC-5 | 手牌可拖动状态 | 按住拖动到弃牌区释放 | 提交出牌；拖动阈值与改动前一致（沿用现有测试） |
| AC-6 | 本地部署 | `bash ./deploy.sh restart` 后访问本地页面 | 页面 200 可访问，牌面视觉与改动前一致（附截图对比） |
| AC-7 | iOS Safari / Android Chrome 真机 | 长按任意牌面 1.5 秒 | 不出现「存储图像/下载图片」菜单，无文字选中；附录屏或截图。无真机时由测试 Agent / 老板补验，标注「待真机确认」 |

## 7. 优先级

P1：影响所有手机玩家的核心操作（出牌），不阻塞牌局但每次长按都触发系统菜单，需尽快随下一个发版窗口上线。

## 8. 待确认项

| 项 | 负责人 | 默认处理 | 截止 |
|---|---|---|---|
| 真机验证由谁执行 | 测试 Agent / 老板 | 开发先交 DOM 证据，真机由测试 Agent 执行，仍无法覆盖时请老板在手机上确认 | 开发回执当天 |

## 9. 追溯矩阵

| REQ-ID | 验收项 | 测试用例 | 文档来源 |
|---|---|---|---|
| REQ-2026-1204-01 | AC-1 ~ AC-3 | 新增渲染断言测试（组件级） | `Client/src/utils/tileMap.ts`、`Client/src/components/PlayerHand.tsx:142` |
| REQ-2026-1204-01 | AC-4 ~ AC-5 | `Client/src/components/PlayerHand.test.tsx` 现有用例 | 同上 |
| REQ-2026-1204-01 | AC-6 | 本地部署检查 | 项目根 `AGENTS.md` |
| REQ-2026-1204-01 | AC-7 | 真机手测 | 本 PRD 第 6 节 |
