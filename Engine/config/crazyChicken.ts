import { createChickenRules } from './chicken';
import { createScoringRules } from './scoring';

export const CRAZY_CHICKEN = {
  id: 'crazy-chicken',
  name: '疯狂捉鸡',
  scoringRules: createScoringRules({
    scoringMode: 'detailed',
    patternScores: {
      normal: 10, da_dui_zi: 20, qing_yi_se: 30, qi_dui: 30,
      bao_ting_hu: 30, long_qi_dui: 60, tian_di_hu: 60,
    },
    enabledPatterns: { diLong: true },
    gangScores: { ming: 10, an: 20, bu: 10 },
    specialHuMultipliers: { gang_shang_hua: 2, gang_shang_pao: 2, qiang_gang: 2 },
    suGuaDouMultiplier: 4,
    ji: { changJiScore: 1, fanPaiJiScore: 1, jinJiMultiplier: 3, chongFengJiMultiplier: 2 },
  }),
  chickenRules: createChickenRules({
    changJiCards: Array.from({ length: 9 }, (_, i) => ({ suit: 'tiao', rank: i + 1 })),
    fanPai: { benJi: true, shangXiaJi: true },
  }),
} as const;
