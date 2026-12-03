# Tasks 3–4 Report — Hook 时序与阶段明确交互

## TDD

- RED：新增的暗杠测试证明 `resolveLegalAction` 只比较第一张牌；最后一张牌面不同的请求仍错误解析为合法动作。
- GREEN：暗杠现在逐张比较四张牌，并返回合法动作集合中的原始动作对象。
- 已自然 GREEN：响应集合解析 `discard` 与出牌集合解析 `pass` 均因动作类型不同而被拒绝；补杠牌面不一致也已被拒绝。测试保留这些约束，防止回归。

## 时序与闭包

- 人类 `action:request` 与 draw/discard/peng/gang 等视觉事件共用 60ms 队列；仅单一 `pass` 直接将原始 `{ type: 'pass' }` 交给引擎，不展示等待 UI。
- 队列派发 `ACTION_REQUEST` 时同步更新 `availableActionsRef`。`performAction` 从该 ref 解析当前合法原动作，避免 React render 闭包读取过期动作集合；非法请求不清理 UI、不调用引擎。
- 合法请求先派发 `ACTION_DONE`，再调用 `engine.play`。新局和 Hook 卸载都会取消 timer、清空队列与合法动作 ref，避免旧局视觉事件残留。

## 验证

- `npm test -- Client/src/state/interaction.test.ts Client/src/state/gameReducer.test.ts`：13/13 通过。
- `npm test`：5 个测试文件、42/42 通过。
- `npm run build --prefix Client`：TypeScript 与 Vite 生产构建通过。
- `git diff --check`：通过。

## 提交

本报告随本次最终产品提交提交；提交 SHA 以该提交的 `HEAD` 为准。

## 疑虑

- `selectedCardIndex` 和 `SELECT_CARD` 仍在 reducer 中，因本任务的文件所有权未包含 reducer；Hook 和组件已不再暴露、派发或消费选择状态。后续若清理该遗留状态，应作为单独 reducer 任务并补回归测试。
- 未做任务 5 的浏览器布局改动，也未在本任务范围内执行浏览器完整对局验收。
