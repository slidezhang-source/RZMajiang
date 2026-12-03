# 计分规则配置

开局页的“高级设置”只保留“规则编辑”入口。独立规则界面可编辑计分、常鸡牌与翻牌模式，并支持预制方案、JSON 导入和导出。

“捉鸡规则”中的常鸡、翻牌鸡、金鸡、冲锋鸡/责任鸡都有独立启用开关。未勾选的规则不会参与结算；关闭冲锋鸡/责任鸡后也不会触发对应牌桌特效。常鸡牌面和翻牌模式默认折叠在对应分数项下。

引擎计分配置使用 `schemaVersion: 3`，牌型分支持 `detailed`（详细模式）和 `simple`（简要模式）：

```json5
{
  schemaVersion: 3,
  scoringMode: 'detailed',
  tierScores: [5, 15, 25, 40, 60, 100, 150, 200, 300],
  patternScores: {
    normal: 5,
    da_dui_zi: 10,
    qing_yi_se: 20,
    qi_dui: 20,
    long_qi_dui: 40,
    tian_di_hu: 40,
    bao_ting_hu: 20,
  },
  specialHuMultipliers: {
    qiang_gang: 2,
    gang_shang_hua: 2,
    gang_shang_pao: 2,
    tong_xing_zheng: 1,
  },
  suGuaDouMultiplier: 2,
  enabledPatterns: {
    diLong: true,
  },
  ji: {
    changJiScore: 2,
    fanPaiJiScore: 1,
    jinJiMultiplier: 3,
    chongFengJiMultiplier: 2,
  },
  gangScores: { ming: 5, an: 10, bu: 5 },
}
```

详细模式沿用逐牌型分值、特殊胡倍率和素瓜豆倍率。简要模式不读取这些字段计算牌型分，只累计阶数并查询 `tierScores`；这些详细字段仍保留在文件中，以便来回切换模式时不丢失配置。鸡分和杠分在两种模式下完全一致。

简要模式阶数如下：

| 条件 | 阶数 |
|---|---:|
| 小胡 | 0 |
| 素瓜豆、大对子、杠上花、杠上炮、抢杠胡 | 1 |
| 清一色、七对、单吊、报听胡、杀报胡 | 2 |
| 龙七对、地龙、天胡、地胡 | 3 |

- 同时成立的独立牌型与胡法直接加阶，最高按8阶封顶。
- 龙七对不再计七对；单吊不再计大对子；地龙不属于单吊。
- 清龙七和清地龙均为 `2 + 3 = 5` 阶。
- 素瓜豆沿用原触发条件，在简要模式中由倍率改为增加1阶。
- 流局查叫按每名听牌者所有听张中的最高阶赔付；已报听者继续叠加报听胡2阶。
- `tierScores` 必须恰好包含0至8阶九个非负整数，并严格递增。

- `tian_di_hu` 同时控制天胡和地胡。
- `bao_ting_hu` 同时控制报听胡和杀报胡。
- `enabledPatterns.diLong` 控制地龙是否参与听牌、胡牌和流局查叫；地龙始终复用 `long_qi_dui` 的分值。见杠三预设默认关闭，见杠五预设默认开启。
- 单吊（`dan_diao`）始终复用 `qing_yi_se` 的分值，因此规则编辑器将两者显示为同一项，不另设可能漂移的独立配置。
- `changJiScore` 与 `fanPaiJiScore` 可分别配置。
- 跟冲默认关闭。启用常鸡、冲锋鸡和跟冲时，每人本局第一张弃牌若为常鸡、未被碰杠且非碰后或杠后出牌，按冲锋鸡计分。与全桌首张重合只计一次。 配置字段为 `chickenRules.enabled.followChong`。
- `chongFengJiMultiplier` 同时控制冲锋鸡和责任鸡。
- 常鸡与翻牌鸡重合时只计一次金鸡，以常鸡分乘金鸡倍率；再与冲锋鸡或责任鸡重合时继续乘统一倍率。

导出的规则文件还会包含鸡牌选择和翻牌模式。旧版 `schemaVersion: 1` 计分规则会在三个合并项数值一致时自动迁移；不一致时会给出明确错误，避免静默丢失配置。旧版 v2 配置会自动迁移为详细模式并补入默认阶分；缺少 `enabledPatterns` 时默认关闭地龙，避免导入后改变原有规则。
