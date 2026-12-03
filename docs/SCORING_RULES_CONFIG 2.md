# 计分规则配置

牌局结算的所有固定分值统一由
[`Engine/config/scoring-rules.json5`](../Engine/config/scoring-rules.json5) 提供。仓库中的文件内容就是带中文注释的当前规则默认模板；支持 JSON5 注释、未加引号的键和尾逗号，修改后重新构建或重新启动牌局即可生效。

## 配置结构

```json5
{
  // 配置结构版本，不要随意修改。
  schemaVersion: 1,
  patternScores: {
    normal: 3,
    da_dui_zi: 8,
    qing_yi_se: 13,
    qi_dui: 13,
    long_qi_dui: 26,
    tian_hu: 26,
    di_hu: 26,
    bao_ting_hu: 13,
    sha_bao_hu: 13,
  },
  specialHuMultipliers: {
    qiang_gang: 2,
    gang_shang_hua: 2,
    gang_shang_pao: 2,
    tong_xing_zheng: 1,
  },
  suGuaDouMultiplier: 2,
  ji: {
    baseScore: 1,
    jinJiMultiplier: 3,
    chongFengJiMultiplier: 3,
    responsibilityJiMultiplier: 3,
  },
  gangScores: {
    ming: 3,
    an: 6,
    bu: 3,
  },
}
```

字段含义：

- `patternScores`：所有牌型的基础分；胡牌结算和流局查叫共用。
- `specialHuMultipliers`：抢杠胡、杠上花、杠上炮、通行证的牌型分倍率。
- `suGuaDouMultiplier`：自摸素瓜豆倍率；点炮胡仍不会触发素瓜豆。
- `ji.baseScore`：普通常鸡和普通翻牌鸡的单张基础分。
- `ji.jinJiMultiplier`：金鸡相对基础鸡分的倍率。
- `ji.chongFengJiMultiplier`：冲锋鸡相对当前鸡分的倍率，可与金鸡倍率相乘。
- `ji.responsibilityJiMultiplier`：责任鸡持有人与责任人之间使用的倍率。
- `gangScores`：明杠、暗杠和补杠每组计入的杠分。

所有数值必须是大于或等于 `0` 的有限数字。配置缺项、拼写错误、未知字段或不支持的 `schemaVersion` 会在引擎加载时直接报错，避免牌局进行到结算时才出现静默误算。

## 结算公式

牌型最终分：

```text
所有成立牌型基础分之和
× 每个成立特殊胡的配置倍率
× 素瓜豆倍率（仅满足素瓜豆条件的自摸）
```

鸡分和杠分仍遵循原有听牌、未听牌、烧鸡、烧杠和两两结算规则；配置只改变分值和倍率，不改变胡牌资格及支付关系。

## 按实例局部覆盖

除了修改全局 JSON5，也可以为单个引擎实例提供局部覆盖。未填写的字段自动沿用默认模板：

```ts
import { GameEngine } from './Engine';

const engine = new GameEngine({
  scoringRules: {
    patternScores: { normal: 5, qing_yi_se: 20 },
    ji: { baseScore: 2 },
    gangScores: { an: 10 },
  },
});
```

也可以使用导出的 `createScoringRules`、`parseScoringRulesJson5`、`validateScoringRules` 和 `DEFAULT_SCORING_RULES` 构造、解析或检查配置。
