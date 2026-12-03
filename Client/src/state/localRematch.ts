import type { LocalGameStartOptions } from '../types/localGame';

/** 再来一局沿用整套规则，只替换随机种子并复制配置，避免返回开局页。 */
export function localRematchOptions(
  previous: LocalGameStartOptions,
  seed: number,
): LocalGameStartOptions {
  return {
    ...previous,
    ...(previous.openingExchange ? {openingExchange:structuredClone(previous.openingExchange)} : {}),
    seed,
    scoringRules: structuredClone(previous.scoringRules),
    chickenRules: structuredClone(previous.chickenRules),
  };
}
