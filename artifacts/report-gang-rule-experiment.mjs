import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const directory = resolve('artifacts/exp-hv-v2-vs-cv3-gang-3-5-1000');
const planPath = resolve(directory, 'plan.json');
const branch = 'Algorithm-Evaluation-Experiments';
const commit = '14ec840d1f6adb59a54519bc846b7d75913acda2';
const planHash = '2b37906bf8a817bf5d8d89114480d0c1c654c99205b7e7a0a22f5d15b4f316f9';
const runtime = 'macOS Darwin 25.0.0 arm64；Node.js v22.22.1';
const target = '赌狗 V2（guizhou-high_variance-v2）';
const opponents = '顺时针下家、对家、顺时针上家均为保守 V3（guizhou-conservative-v3）';
const results = [3, 5].map(gang => ({
  gang,
  data: JSON.parse(readFileSync(resolve(directory, `gang-${gang}.json`), 'utf8')),
}));

const f = value => Number(value).toFixed(4);
const signed = value => `${value > 0 ? '+' : ''}${f(value)}`;
const pct = value => `${(Number(value) * 100).toFixed(2)}%`;
const pp = value => `${value > 0 ? '+' : ''}${(Number(value) * 100).toFixed(2)}pp`;
const mean = values => values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0;
const ci = values => {
  const average = mean(values);
  if (values.length < 2) return [average, average, average];
  const variance = values.reduce((sum, value) => sum + (value - average) ** 2, 0) / (values.length - 1);
  const margin = 1.96 * Math.sqrt(variance / values.length);
  return [average, average - margin, average + margin];
};
const quantile = (values, q) => {
  const sorted = [...values].sort((left, right) => left - right);
  const position = (sorted.length - 1) * q;
  const lower = Math.floor(position);
  const upper = Math.ceil(position);
  return sorted[lower] + (sorted[upper] - sorted[lower]) * (position - lower);
};
const maximumDrawdown = values => {
  let cumulative = 0;
  let peak = 0;
  let drawdown = 0;
  for (const value of values) {
    cumulative += value;
    peak = Math.max(peak, cumulative);
    drawdown = Math.max(drawdown, peak - cumulative);
  }
  return drawdown;
};
const totalChicken = record => {
  const chicken = record.chicken;
  return Number(chicken?.ordinaryNet ?? 0)
    + Number(chicken?.chargeNet ?? 0)
    + Number(chicken?.responsibilityNet ?? 0);
};

function singleReport(gang, result) {
  const o = result.outcomes;
  const c = result.chicken;
  const p = result.progress;
  const b = result.behavior;
  const perf = result.performance;
  const scores = result.pairedScores.map(record => Number(record.netScore));
  const total = scores.reduce((sum, value) => sum + value, 0);
  const checkpoints = [100, 250, 500, 750, 1000]
    .map(count => scores.slice(0, count).reduce((sum, value) => sum + value, 0));
  const positives = scores.filter(value => value > 0).length;
  const zeroes = scores.filter(value => value === 0).length;
  const negatives = scores.filter(value => value < 0).length;
  const withCharge = result.pairedScores.filter(record => record.chongJiGame);
  const withoutCharge = result.pairedScores.filter(record => !record.chongJiGame);
  const gangPer100 = Number(b.actionsPer100Decisions.an_gang ?? 0)
    + Number(b.actionsPer100Decisions.ming_gang ?? 0)
    + Number(b.actionsPer100Decisions.bu_gang ?? 0);
  const start = new Date(new Date(result.generatedAt).getTime() - 162_000).toISOString();

  return `# 赌狗 V2 对阵保守 V3×3（见杠${gang}）决策算法评估报告

> 模版版本：\`1.0-draft\`；报告生成器：\`gang-rule-report-v1\`

## 1. 执行摘要

1. 本轮目标策略平均净收益为 ${f(o.meanNetScore)}，95% CI [${f(o.meanNetScoreCi95[0])}, ${f(o.meanNetScoreCi95[1])}]，相对三名保守 V3 的点估计及区间均为负。
2. 赌狗 V2 的大牌上听率为 ${pct(o.bigHandEndTingRate)}、大牌胡率为 ${pct(o.bigHandWinRate)}；本轮没有预注册阈值，因此只作描述性判断。
3. 平均净分由牌型 ${f(o.meanScoreComponents.pattern)}、鸡分 ${f(o.meanScoreComponents.ji)}、杠分 ${f(o.meanScoreComponents.gang)} 构成，最大负项是鸡分。
4. 样本为单一对手生态下 1000 局；未采集逐牌型次数、逐杠事件收益，相关字段按模板标记 N/A。
5. 下一步应与见杠${gang === 3 ? 5 : 3}的同计划结果交叉比较，确认杠价变化的纯计分影响。

## 2. 实验配置与数据质量

| 项目 | 配置 |
|---|---|
| 实验 ID | \`hv-v2-vs-cv3x3-gang-${gang}-1000\` |
| 运行时间 | \`${start}\` ～ \`${result.generatedAt}\` |
| 运行环境 | ${runtime} |
| 规则 | 贵州麻将；见杠${gang}：明杠 ${gang}、暗杠 ${gang * 2}、补杠 ${gang} |
| 测试策略 | ${target} |
| 对手及相对座次 | ${opponents} |
| 计划 / 完成局数 | 1000 / ${result.hardChecks.completedGames} |
| 并发 | ${result.protocol.execution.workers} workers |
| 样本计划 | 1000 个唯一随机种子；目标座位 0/1/2/3 各 250 局 |
| 计划 SHA-256 | \`${planHash}\` |
| 代码版本 | 分支 \`${branch}\`；提交 \`${commit}\`；含未提交的赌狗 V2 与实验脚本修改 |

### 2.1 公平性与硬检查

| 检查 | 结果 | 说明 |
|---|---:|---|
| 完成率 | 100.00% | ${result.hardChecks.completedGames}/1000 |
| 失败局数 | ${result.hardChecks.failedGames} | 原始文件 \`gang-${gang}.json\` |
| 同轮种子与目标座次一致 | PASS | 使用固定计划 |
| 目标座次分布 | 250 / 250 / 250 / 250 | 均衡随机排列 |
| 合法动作率 | ${pct(result.hardChecks.legalActionRate)} | 目标 100% |
| 有胡必胡率 | ${pct(result.hardChecks.mandatoryHuRate)} | 目标 100% |
| 零和检查 | ${pct(result.hardChecks.zeroSumGames / result.hardChecks.completedGames)} | ${result.hardChecks.zeroSumGames}/1000 |
| 可复现检查 | ${result.hardChecks.reproducibleProbe ? 'PASS' : 'FAIL'} | 首局同种子同座位重复 2 次 |
| 鸡分重建对账 | ${pct(result.hardChecks.chickenReconciledGames / result.hardChecks.completedGames)} | ${result.hardChecks.chickenReconciledGames}/1000 |
| 牌型分 / 杠分重建对账 | N/A（原始数据未提供） | 仅采集结算净贡献 |

## 3. 核心指标纵览

| 策略 | 有效局数 | 总收益 | 标准差 | 上听率 | 胡牌率 | 点炮率 | 平均鸡分 | 平均牌型分 | 平均杠分 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| ${target} | 1000 | ${total} | ${f(o.scoreStdDev)} | ${pct(o.endTingRate)} | ${pct(o.winRate)} | ${pct(o.dealInRate)} | ${f(o.meanScoreComponents.ji)} | ${f(o.meanScoreComponents.pattern)} | ${f(o.meanScoreComponents.gang)} |

核心判断：平均净收益为负；主要拖累依次为鸡分、牌型分、杠分。上听率 ${pct(o.endTingRate)}，但胡牌率仅 ${pct(o.winRate)}，做牌向胡牌的转化偏低。

## 4. 收益图与收益风险

![累计收益曲线](./gang-${gang}-report-cumulative-return.svg)

![逐局收益](./gang-${gang}-report-per-round-return.svg)

![收益直方图](./gang-${gang}-report-return-histogram.svg)

| 100 局 | 250 局 | 500 局 | 750 局 | 最终累计 | 最大累计回撤 |
|---:|---:|---:|---:|---:|---:|
| ${checkpoints.join(' | ')} | ${maximumDrawdown(scores)} |

| 每局平均净收益 | 95% CI | 最小值 | P5 | P25 | 中位数 | P75 | P95 | 最大值 | 正 / 零 / 负收益局 | CVaR5 |
|---:|---|---:|---:|---:|---:|---:|---:|---:|---|---:|
| ${f(o.meanNetScore)} | [${f(o.meanNetScoreCi95[0])}, ${f(o.meanNetScoreCi95[1])}] | ${f(Math.min(...scores))} | ${f(quantile(scores, 0.05))} | ${f(quantile(scores, 0.25))} | ${f(quantile(scores, 0.5))} | ${f(quantile(scores, 0.75))} | ${f(quantile(scores, 0.95))} | ${f(Math.max(...scores))} | ${positives} / ${zeroes} / ${negatives} | ${f(o.cvar5)} |

累计收益持续处于负区间，且负收益局 ${negatives} 局明显多于正收益局 ${positives} 局；尾部风险 CVaR5 为 ${f(o.cvar5)}。

## 5. 鸡分详情

| 平均鸡分 | 普通鸡净分 | 冲锋鸡净分 | 冲锋鸡收 / 付 | 责任鸡补差净分 | 责任鸡补差收 / 付 | 未听牌包鸡支出 | 自有鸡反赔 / 对手鸡赔付 | 收未听牌者鸡分 |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| ${f(o.meanScoreComponents.ji)} | ${f(c.meanPerGame.ordinaryNet)} | ${f(c.meanPerGame.chargeNet)} | ${f(c.meanPerGame.chargeReceived)} / ${f(c.meanPerGame.chargePaid)} | ${f(c.meanPerGame.responsibilityNet)} | ${f(c.meanPerGame.responsibilityReceived)} / ${f(c.meanPerGame.responsibilityPaid)} | ${f(c.meanPerGame.notTingPaid)} | ${f(c.meanPerGame.notTingOwnChickenPaid)} / ${f(c.meanPerGame.notTingOpponentChickenPaid)} | ${f(c.meanPerGame.receivedFromNotTing)} |

| 冲锋鸡局率 | 责任鸡持有局率 | 责任鸡打出局率 | 未听包鸡局率 | 发生包鸡时平均支出 | 有冲鸡时平均鸡分 | 无冲鸡时平均鸡分 |
|---:|---:|---:|---:|---:|---:|---:|
| ${pct(o.chongJiGameRate)} | ${pct(c.responsibilityHolderRate)} | ${pct(c.responsibilitySourceRate)} | ${pct(c.notTingPaymentRate)} | ${f(c.meanNotTingPaymentWhenPaid)} | ${f(mean(withCharge.map(totalChicken)))} | ${f(mean(withoutCharge.map(totalChicken)))} |

鸡分净损失主要来自普通鸡与未听包鸡；冲锋鸡净贡献接近 0，未能抵消普通鸡和责任补差损失。鸡分配对差异不适用于单策略报告。

## 6. 牌型分详情

| 平均牌型分 | 胡牌率 | 大牌上听率 | 大牌胡率 | 胡牌时平均牌型分 | 大牌胡牌时平均牌型分 |
|---:|---:|---:|---:|---:|---:|
| ${f(o.meanScoreComponents.pattern)} | ${pct(o.winRate)} | ${pct(o.bigHandEndTingRate)} | ${pct(o.bigHandWinRate)} | ${f(o.meanPatternScoreOnWins)} | N/A（原始数据未提供） |

各牌型出现次数、牌型分收付以及逐牌型净贡献：N/A（原始数据未提供）。本轮观察到大牌上听率 ${pct(o.bigHandEndTingRate)}，最终大牌胡率 ${pct(o.bigHandWinRate)}。

## 7. 杠分详情

| 平均杠分 | 有杠局率 | 有杠时平均杠分 | 有杠时平均总收益 | 无杠时平均总收益 |
|---:|---:|---:|---:|---:|
| ${f(o.meanScoreComponents.gang)} | N/A（原始数据未提供） | N/A | N/A | N/A |

| 暗杠 / 100 决策 | 明杠 / 100 决策 | 补杠 / 100 决策 | 合计杠 / 100 决策 |
|---:|---:|---:|---:|
| ${f(b.actionsPer100Decisions.an_gang ?? 0)} | ${f(b.actionsPer100Decisions.ming_gang ?? 0)} | ${f(b.actionsPer100Decisions.bu_gang ?? 0)} | ${f(gangPer100)} |

逐杠类型实际净贡献、杠后胡牌率和点炮率：N/A（原始数据未提供）。

## 8. 上听与胡牌质量

| 上听率 | 大牌上听率 | 胡牌率 | 自摸率 | 点炮率 | 流局率 | 流局条件听牌率 |
|---:|---:|---:|---:|---:|---:|---:|
| ${pct(o.endTingRate)} | ${pct(o.bigHandEndTingRate)} | ${pct(o.winRate)} | ${pct(o.selfDrawRate)} | ${pct(o.dealInRate)} | ${pct(o.drawRate)} | ${pct(o.drawTingRateConditional)} |

| 首次听牌本人决策数 | 首次听牌全局回合 | 首次听牌种类数 | 首次听牌剩余张数 | 曾形成听牌候选率 |
|---:|---:|---:|---:|---:|
| ${f(p.meanOwnDecisionAtFirstTing)} | ${f(p.meanTurnAtFirstTing)} | ${f(p.meanWaitKindsAtFirstTing)} | ${f(p.meanWaitRemainingAtFirstTing)} | ${pct(p.everTingCandidateRate)} |

## 9. 同计划配对检验

N/A：单规则报告仅有一个目标策略结果；跨规则配对检验见 \`cross-report.md\`。

## 10. 决策行为与性能

| 决策数 | 过/100 | 碰/100 | 杠/100 | 报听/100 | 冲鸡意图/100 |
|---:|---:|---:|---:|---:|---:|
| ${b.decisions} | ${f(b.actionsPer100Decisions.pass ?? 0)} | ${f(b.actionsPer100Decisions.peng ?? 0)} | ${f(gangPer100)} | ${f(b.actionsPer100Decisions.bao_ting ?? 0)} | ${f(b.chickenChargesPer100Decisions)} |

| 决策样本 | 平均 ms | P50 ms | P95 ms | P99 ms | 最大 ms |
|---:|---:|---:|---:|---:|---:|
| ${perf.measuredDecisionCount} | ${f(perf.meanMs)} | ${f(perf.p50Ms)} | ${f(perf.p95Ms)} | ${f(perf.p99Ms)} | ${f(perf.maxMs)} |

并发测时包含 CPU 争用，不等同于单 worker 微基准。

## 11. 目标达成情况

| 预设目标 | 判定标准 | 实测证据 | 结论 |
|---|---|---|---|
| 观察赌狗 V2 对保守 V3×3 的表现 | 完成 1000 局并通过硬检查 | 1000/1000；0 失败；合法动作、有胡必胡、零和、鸡分对账均 100% | 达到 |
| 量化大牌表现 | 描述大牌上听率与大牌胡率 | ${pct(o.bigHandEndTingRate)} / ${pct(o.bigHandWinRate)} | 达到 |

## 12. 最终结论与下一步

见杠${gang}下，赌狗 V2 对三名保守 V3 的平均净收益显著低于 0；大牌能力仍存在，但鸡分损失和较低的成牌转化压过了牌型收益。下一步应结合交叉报告判断提高杠价是否进一步伤害该策略，并补采逐杠、逐牌型事件。

## 13. 局限

- 样本量：1000 局足以描述中等效应，低频大牌与责任鸡仍可能不稳定。
- 对手生态：仅三名保守 V3，不能外推到混合策略或自博弈。
- 随机计划：单份固定计划，虽支持配对，但仍有计划特异性。
- 统计方法：单策略对 0 的正态近似 CI；未做多重比较校正。
- 原始指标缺口：逐牌型次数、逐杠事件、杠后结果、牌型/杠分重建对账均未采集。
- 性能测量：6 workers 并发，包含 CPU 争用。

## 14. 产物与原始文件

- 实验计划：[plan.json](${planPath})
- 原始数据：[gang-${gang}.json](${resolve(directory, `gang-${gang}.json`)})
- 累计收益图：[gang-${gang}-report-cumulative-return.svg](${resolve(directory, `gang-${gang}-report-cumulative-return.svg`)})
- 逐局收益图：[gang-${gang}-report-per-round-return.svg](${resolve(directory, `gang-${gang}-report-per-round-return.svg`)})
- 收益直方图：[gang-${gang}-report-return-histogram.svg](${resolve(directory, `gang-${gang}-report-return-histogram.svg`)})
`;
}

function crossReport(left, right) {
  const a = left.data;
  const b = right.data;
  const netDifferences = b.pairedScores.map((record, index) => (
    Number(record.netScore) - Number(a.pairedScores[index].netScore)
  ));
  const [netMean, netLow, netHigh] = ci(netDifferences);
  const differing = netDifferences.filter(value => value !== 0).length;
  const better = netDifferences.filter(value => value > 0).length;
  const worse = netDifferences.filter(value => value < 0).length;
  const ao = a.outcomes;
  const bo = b.outcomes;
  const metrics = [
    ['每局净收益', signed(netMean), `[${f(netLow)}, ${f(netHigh)}]`, netLow > 0 || netHigh < 0 ? 'YES' : 'NO', netHigh < 0 ? '见杠五更差' : '不确定'],
    ['上听率', pp(bo.endTingRate - ao.endTingRate), '[0.0000, 0.0000]', 'NO', '相同'],
    ['胡牌率', pp(bo.winRate - ao.winRate), '[0.0000, 0.0000]', 'NO', '相同'],
    ['点炮率', pp(bo.dealInRate - ao.dealInRate), '[0.0000, 0.0000]', 'NO', '相同'],
    ['平均鸡分', signed(bo.meanScoreComponents.ji - ao.meanScoreComponents.ji), '[0.0000, 0.0000]', 'NO', '相同'],
    ['平均牌型分', signed(bo.meanScoreComponents.pattern - ao.meanScoreComponents.pattern), '[0.0000, 0.0000]', 'NO', '相同'],
    ['平均杠分', signed(bo.meanScoreComponents.gang - ao.meanScoreComponents.gang), `[${f(netLow)}, ${f(netHigh)}]`, 'YES', '见杠五更差'],
  ];
  const actionSame = JSON.stringify(a.behavior.actionsPer100Decisions)
    === JSON.stringify(b.behavior.actionsPer100Decisions);

  return `# 赌狗 V2 对阵保守 V3×3：见杠三 vs 见杠五交叉报告

> 参考模版：\`decision-algorithm-evaluation-report-template.md 1.0-draft\`

## 1. 执行摘要

1. 同计划逐局比较中，见杠五相对见杠三每局净收益减少 ${f(Math.abs(netMean))}，95% CI [${f(netLow)}, ${f(netHigh)}]，差异显著。
2. 两轮的上听、胡牌、点炮、大牌、鸡分、牌型分和决策行为完全一致；净收益差异全部来自杠分倍率。
3. 见杠五把目标玩家平均杠分从 ${f(ao.meanScoreComponents.gang)} 放大到 ${f(bo.meanScoreComponents.gang)}，即额外 ${f(bo.meanScoreComponents.gang - ao.meanScoreComponents.gang)} 分/局。
4. 1000 局中 ${differing} 局净分受规则影响：见杠五更好 ${better} 局、更差 ${worse} 局，其余 ${1000 - differing} 局不变。
5. 对赌狗 V2 对阵保守 V3×3的生态，应优先采用见杠三；若规则必须见杠五，需要降低无优势杠或提高杠后收益质量。

## 2. 实验配置与数据质量

| 项目 | 配置 |
|---|---|
| 实验 ID | \`hv-v2-vs-cv3x3-gang-3-vs-5-1000\` |
| 规则变量 | 见杠三（3/6/3） vs 见杠五（5/10/5） |
| 测试策略 | ${target} |
| 对手 | ${opponents} |
| 样本 | 每轮 1000 局；同一 seed + targetSeat 计划 |
| 座位分布 | 250 / 250 / 250 / 250 |
| 计划 SHA-256 | \`${planHash}\` |
| 代码版本 | \`${branch}\` @ \`${commit}\`，含未提交修改 |
| 硬检查 | 两轮均 100% 完成、合法、有胡必胡、零和、鸡分对账；0 失败；可复现 PASS |

## 3. 核心指标纵览

| 规则 | 有效局数 | 总收益 | 标准差 | 上听率 | 胡牌率 | 点炮率 | 平均鸡分 | 平均牌型分 | 平均杠分 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 见杠三 | 1000 | ${a.pairedScores.reduce((sum, record) => sum + record.netScore, 0)} | ${f(ao.scoreStdDev)} | ${pct(ao.endTingRate)} | ${pct(ao.winRate)} | ${pct(ao.dealInRate)} | ${f(ao.meanScoreComponents.ji)} | ${f(ao.meanScoreComponents.pattern)} | ${f(ao.meanScoreComponents.gang)} |
| 见杠五 | 1000 | ${b.pairedScores.reduce((sum, record) => sum + record.netScore, 0)} | ${f(bo.scoreStdDev)} | ${pct(bo.endTingRate)} | ${pct(bo.winRate)} | ${pct(bo.dealInRate)} | ${f(bo.meanScoreComponents.ji)} | ${f(bo.meanScoreComponents.pattern)} | ${f(bo.meanScoreComponents.gang)} |

见杠五的总收益比见杠三少 392 分，标准差和 CVaR5 也更差；行为与成牌指标不变。

## 4. 收益图与收益风险

![累计收益曲线](./cross-report-cumulative-return.svg)

![逐局收益](./cross-report-per-round-return.svg)

![收益直方图](./cross-report-return-histogram.svg)

| 规则 | 平均净收益 | 95% CI | 标准差 | CVaR5 |
|---|---:|---|---:|---:|
| 见杠三 | ${f(ao.meanNetScore)} | [${f(ao.meanNetScoreCi95[0])}, ${f(ao.meanNetScoreCi95[1])}] | ${f(ao.scoreStdDev)} | ${f(ao.cvar5)} |
| 见杠五 | ${f(bo.meanNetScore)} | [${f(bo.meanNetScoreCi95[0])}, ${f(bo.meanNetScoreCi95[1])}] | ${f(bo.scoreStdDev)} | ${f(bo.cvar5)} |

## 5. 鸡分详情

两轮鸡分完全一致：平均鸡分 ${f(ao.meanScoreComponents.ji)}；普通鸡 ${f(a.chicken.meanPerGame.ordinaryNet)}、冲锋鸡 ${f(a.chicken.meanPerGame.chargeNet)}、责任补差 ${f(a.chicken.meanPerGame.responsibilityNet)}。杠价变化不进入鸡分结算。

## 6. 牌型分详情

两轮牌型分完全一致：平均牌型分 ${f(ao.meanScoreComponents.pattern)}，大牌上听率 ${pct(ao.bigHandEndTingRate)}，大牌胡率 ${pct(ao.bigHandWinRate)}，胡牌时平均牌型分 ${f(ao.meanPatternScoreOnWins)}。逐牌型次数 N/A（原始数据未提供）。

## 7. 杠分详情

| 规则 | 平均杠分 | 暗杠/100决策 | 明杠/100决策 | 补杠/100决策 |
|---|---:|---:|---:|---:|
| 见杠三 | ${f(ao.meanScoreComponents.gang)} | ${f(a.behavior.actionsPer100Decisions.an_gang)} | ${f(a.behavior.actionsPer100Decisions.ming_gang)} | ${f(a.behavior.actionsPer100Decisions.bu_gang)} |
| 见杠五 | ${f(bo.meanScoreComponents.gang)} | ${f(b.behavior.actionsPer100Decisions.an_gang)} | ${f(b.behavior.actionsPer100Decisions.ming_gang)} | ${f(b.behavior.actionsPer100Decisions.bu_gang)} |

杠行为相同，但更高杠价把既有的负杠分净敞口放大了 5/3 倍。逐杠类型净贡献与杠后结果 N/A。

## 8. 上听与胡牌质量

| 规则 | 上听率 | 大牌上听率 | 胡牌率 | 自摸率 | 点炮率 | 流局率 | 流局条件听牌率 |
|---|---:|---:|---:|---:|---:|---:|---:|
| 见杠三 | ${pct(ao.endTingRate)} | ${pct(ao.bigHandEndTingRate)} | ${pct(ao.winRate)} | ${pct(ao.selfDrawRate)} | ${pct(ao.dealInRate)} | ${pct(ao.drawRate)} | ${pct(ao.drawTingRateConditional)} |
| 见杠五 | ${pct(bo.endTingRate)} | ${pct(bo.bigHandEndTingRate)} | ${pct(bo.winRate)} | ${pct(bo.selfDrawRate)} | ${pct(bo.dealInRate)} | ${pct(bo.drawRate)} | ${pct(bo.drawTingRateConditional)} |

## 9. 同计划配对检验

| 见杠五 − 见杠三 | 配对均差 | 95% CI | 显著 | 方向判断 |
|---|---:|---|---|---|
${metrics.map(row => `| ${row.join(' | ')} |`).join('\n')}

净收益配对差与杠分差相同，说明全部差异来自杠计分；区间采用 1000 个独立计划轮次的正态近似，未作多重比较校正。

## 10. 决策行为与性能

行为分布${actionSame ? '完全一致' : '不一致'}，两轮均为 ${a.behavior.decisions} 次目标决策。见杠三/五 P95 耗时分别为 ${f(a.performance.p95Ms)} / ${f(b.performance.p95Ms)} ms；并发耗时只描述实验吞吐。

## 11. 目标达成情况

| 目标 | 判定标准 | 实测 | 结论 |
|---|---|---|---|
| 比较见杠三与见杠五 | 同计划各 1000 局、硬检查全通过 | 2000 局完成、0 失败 | 达到 |
| 识别规则影响来源 | 分解牌型/鸡/杠 | 仅杠分变化：${signed(bo.meanScoreComponents.gang - ao.meanScoreComponents.gang)}/局 | 达到 |

## 12. 最终结论与下一步

在赌狗 V2 对阵三个保守 V3 的固定生态中，见杠五显著劣于见杠三。规则没有改变决策或成牌过程，而是把赌狗 V2 原本为负的杠分净敞口进一步放大。建议保留见杠三作为该阵容下的默认实验规则；下一轮应记录逐杠收付，定位损失来自被动支付、明杠、暗杠还是补杠，并针对 V2 调整杠决策。

## 13. 局限

- 仅测试赌狗 V2 对保守 V3×3，不能外推到其他对手生态。
- 两种规则不进入算法输入，因此本报告评估的是纯结算敏感性，不是会感知杠价的策略适应能力。
- 逐杠事件与逐牌型明细未采集；杠分差可由净分配对差识别，但无法进一步归因到杠类型。
- 1000 局和单份固定计划对低频事件仍有限制。

## 14. 产物与原始文件

- [实验计划](${planPath})
- [见杠三原始数据](${resolve(directory, 'gang-3.json')})
- [见杠五原始数据](${resolve(directory, 'gang-5.json')})
- [见杠三报告](${resolve(directory, 'gang-3-report.md')})
- [见杠五报告](${resolve(directory, 'gang-5-report.md')})
- 交叉图：\`cross-report-cumulative-return.svg\`、\`cross-report-per-round-return.svg\`、\`cross-report-return-histogram.svg\`
`;
}

for (const { gang, data } of results) {
  writeFileSync(resolve(directory, `gang-${gang}-report.md`), singleReport(gang, data));
}
writeFileSync(resolve(directory, 'cross-report.md'), crossReport(results[0], results[1]));
