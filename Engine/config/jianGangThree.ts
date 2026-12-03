import source from './jian-gang-three.json5';
import { parseScoringRulesJson5 } from './scoring';

export const JIAN_GANG_THREE_SCORING = parseScoringRulesJson5(source);
