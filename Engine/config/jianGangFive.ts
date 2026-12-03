import { createChickenRules } from './chicken';
import { createScoringRules } from './scoring';

export const JIAN_GANG_FIVE = {
  id: 'jian-gang-five',
  name: '见杠五',
  scoringRules: createScoringRules(),
  chickenRules: createChickenRules(),
} as const;
