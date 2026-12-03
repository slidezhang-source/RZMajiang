import type { ChickenRulesOverrides } from '@engine/config/chicken';
import type { ScoringRulesOverrides } from '@engine/config/scoring';
import type { GameStartOptions } from '@engine/types/game';

export interface LocalGameStartOptions extends Omit<GameStartOptions, 'wall' | 'dealer'> {
  ruleProfileName?: string;
  gameRules?: import('@engine/config/game').GameRules;
  openingExchange?: import('@engine/config/exchange').OpeningExchangeRules | null;
  scoringRules: ScoringRulesOverrides;
  chickenRules: ChickenRulesOverrides;
  noShuffle?: boolean;
}
