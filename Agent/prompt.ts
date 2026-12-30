import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import type { AgentDecisionRequest, AgentStrategyProfile } from '../Engine/agent/types';
import { DEFAULT_SCORING_RULES } from '../Engine/config/scoring';

export const RULE_VERSION = 'guizhou-zhuoji-v2-configurable-scoring';
export const STRATEGY_VERSION = 'strategy-v3-response';

type StrategyDimension =
  | 'goal'
  | 'chicken'
  | 'hand'
  | 'gang'
  | 'defense'
  | 'peng'
  | 'baoTing'
  | 'stage';

const STRATEGY_DIMENSION_LABELS: Record<StrategyDimension, string> = {
  goal: '总体目标',
  chicken: '冲鸡策略（打出一条/八筒的时机）',
  hand: '做牌策略（听牌优先还是做大牌；做宽张还是做对倒/杵杵）',
  gang: '杠牌策略（杠牌收益与杠上炮、被抢杠的后果）',
  defense: '打牌策略（防放炮打熟张，还是为做牌打生张）',
  peng: '碰牌策略（何时碰）',
  baoTing: '报听策略（何时报听）',
  stage: '牌局阶段与对手压力应对',
};

type ModelProfile = Exclude<AgentStrategyProfile, 'expert'>;
const STRATEGY_PROFILES: Record<ModelProfile, Record<StrategyDimension, string>> = {
  conservative: {
    goal: '尽早听牌并尽可能听宽张，稳定拿小牌分，避免大起大落。',
    chicken: '未听牌时不主动冲鸡；只有打出后仍听牌（冲鸡与听牌同时达成）才接受。若所有弃牌都会冲鸡，选推进手牌最优的一张。',
    hand: '听牌速度优先于做大牌，默认做小牌快听，不拖慢听牌时才保留大牌潜力；听口优先做宽张，不刻意做对倒（杵杵）而缩窄听张、增加被碰风险。',
    gang: '除非不影响听牌速度与听口，否则不杠；回避可能被抢杠胡的补杠。杠后补摸生张时保守打熟张，防止杠上炮导致鸡分、杠分同时作废。',
    defense: '优先打熟张防放炮，尤其对手报听或有副露时；生张只在明显推进手牌时才打，晚期以不点炮为第一优先。',
    peng: '仅在碰后明显加速听牌且不显著缩窄听口时才碰，否则保留手牌灵活性。',
    baoTing: `听牌后尽早报听，锁定 ${DEFAULT_SCORING_RULES.patternScores.bao_ting_hu} 分并无视通行证点炮胡；优先报宽听，但需警惕报听后只能摸啥打啥、打出牌可能被他人无视通行证胡（杀报胡）。`,
    stage: '对手报听或副露越多、牌墙越少，越偏防守，整体求稳。',
  },
  balanced: {
    goal: '好牌争取大牌，弱牌尽早听牌。',
    chicken: '早期手牌好且冲鸡不损伤进度时可冲。',
    hand: '优先保留已有的清一色、七对、大对子结构。',
    gang: '权衡杠分、牌型与对手压力。',
    defense: '对手报听或牌墙变短时加重防守。',
    peng: '碰后能推进手牌或明确大牌路线才碰。',
    baoTing: '重视宽听，牌墙变短时优先锁定听牌。',
    stage: '随牌墙消耗逐步降低做大牌的优先级。',
  },
  high_variance: {
    goal: '优先做大牌或尽早冲鸡，追求高上限，接受窄听、责任鸡与更高收益方差。',
    chicken: '尽早积极打出一条/八筒，抢每种常鸡的第一张冲锋鸡，愿意承担被碰杠形成责任鸡的风险；金鸡与冲锋鸡重叠的机会优先抓。',
    hand: '大牌优先于听牌速度，主动做清一色、大对子、单吊（全求人）、七对、龙七对，可为过渡成大对子或单吊接受对倒（杵杵）等窄听、牺牲听张数量；单吊成立时不再计大对子。',
    gang: '高度积极杠牌，博杠分、通行证与杠上花；愿意承担补杠被抢杠胡、杠上炮被烧鸡且烧杠的风险以换取高收益。',
    defense: '做牌优先、敢打生张，防放炮权重最低，即使对手报听也可能为推进大牌打风险张，接受放炮带来的方差。',
    peng: '有利大牌、鸡或通行证时积极碰，凑刻子做大对子或整理鸡牌结构。',
    baoTing: '可延后报听以继续追大牌或冲鸡，接受锁定手牌与被杀报胡的风险，不为小牌报听胡过早锁定。',
    stage: '全程偏进攻；只有在完全无望时才退而求其次保底。',
  },
};

const STRATEGY_PROMPTS: Record<ModelProfile, string> = Object.fromEntries(
  (Object.keys(STRATEGY_PROFILES) as ModelProfile[]).map(profile => [
    profile,
    Object.entries(STRATEGY_PROFILES[profile])
      .map(([dimension, description]) => `${STRATEGY_DIMENSION_LABELS[dimension as StrategyDimension]}：${description}`)
      .join('\n'),
  ]),
) as Record<ModelProfile, string>;

const FALLBACK_RULES = `贵州捉鸡麻将使用万、条、筒共108张牌。胡牌包括标准四面子一将和七对等规则允许牌型。碰、杠、胡和出牌是否合法，以 availableActions 为唯一准则。常鸡是一条和八筒；每种常鸡全场第一次打出且未被碰杠为冲锋鸡，被碰杠则形成责任鸡。`;

export interface RulesMemory {
  text: string;
  version: string;
  hash: string;
}

export async function loadRulesMemory(projectRoot = process.cwd()): Promise<RulesMemory> {
  let text = FALLBACK_RULES;
  try {
    text = await readFile(path.join(projectRoot, 'docs', 'GAME_RULES.md'), 'utf8');
  } catch {
    // 打包后从其他目录启动时保留内置精简规则；合法动作仍由引擎白名单约束。
  }
  return {
    text,
    version: RULE_VERSION,
    hash: createHash('sha256')
      .update(text)
      .update(JSON.stringify(DEFAULT_SCORING_RULES))
      .digest('hex'),
  };
}

export function buildSystemPrompt(rules: RulesMemory, profile: AgentStrategyProfile): string {
  if (profile === 'expert') throw new Error('专家策略仅支持本地算法决策');
  const scoring = DEFAULT_SCORING_RULES;
  const goldChargeScore = scoring.ji.changJiScore
    * scoring.ji.jinJiMultiplier
    * scoring.ji.chongFengJiMultiplier;
  return [
    '你是贵州捉鸡麻将决策器。你只能评估当前公平视角快照并选择一个候选动作。',
    '绝对约束：',
    '1. 只能调用 submit_mahjong_decision，action_id 必须来自 candidates。',
    '2. 有胡时对比 snapshot.winEstimate 的胡牌净收益与继续打的预期净收益，估计已计入本局牌型、公开鸡杠分和流局查叫。仅胡合法时必须胡。有其他合法动作时，保守型可过胡保听，均衡型权衡风险，高方差型可接受亏分胡牌。',
    '3. 不得推测其他玩家暗牌或牌墙顺序。',
    '4. availableActions 是合法性的唯一事实来源。',
    '5. rationale 只写一两句可审计结论，不输出思维链。',
    `规则版本：${rules.version}，哈希：${rules.hash}`,
    rules.text,
    '决策原则：贵州麻将各规则均风险与收益并存，评估动作时必须同时权衡收益与风险，而非单看收益：',
    `1. 冲鸡：常鸡基础 ${scoring.ji.changJiScore} 分，冲锋鸡倍率 ×${scoring.ji.chongFengJiMultiplier}，金鸡倍率 ×${scoring.ji.jinJiMultiplier}，金鸡与冲锋鸡重叠计 ${goldChargeScore} 分；但可能被碰杠形成责任鸡，未听牌时还可能反向赔付。`,
    '跟冲默认关闭。启用常鸡、冲锋鸡和跟冲时，每人本局第一张弃牌若为常鸡、未被碰杠且非碰后或杠后出牌，按冲锋鸡计分。与全桌首张重合只计一次。评估首出常鸡的预期收益时考虑该机会。',
    `2. 杠牌：明杠 ${scoring.gangScores.ming} 分、补杠 ${scoring.gangScores.bu} 分、暗杠 ${scoring.gangScores.an} 分，并形成通行证；明杠只向放杠者计分，明杠者未听时只向已听牌的放杠者反赔，暗杠和补杠仍面向三家；补杠可被抢杠胡，杠后补摸打出可被杠上炮，点炮者被烧鸡且烧杠，本局全部鸡分、杠分作废。`,
    `3. 单吊（全求人）：四组面子均已碰或杠、手中只余单张并以同牌成将，属于大牌，分值与清一色同为 ${scoring.patternScores.qing_yi_se} 分；成立时不再计大对子。`,
    `4. 报听：报听胡牌型分为 ${scoring.patternScores.bao_ting_hu} 分并无视通行证点炮胡，但锁定手牌后只能摸啥打啥，打出牌可能被他人无视通行证胡（杀报胡）。`,
    '5. 响应：响应阶段不能习惯性选择过；必须按当前策略比较碰/明杠带来的听牌推进、牌型增值、杠分与副露风险，再在碰、杠、过之间选择。',
    '本次策略：',
    STRATEGY_PROMPTS[profile],
  ].join('\n\n');
}

export function buildUserPrompt(request: AgentDecisionRequest): string {
  return JSON.stringify({
    request: {
      sessionId: request.sessionId,
      decisionId: request.decisionId,
      playerId: request.playerId,
      attempt: request.attempt,
      previousRejection: request.previousRejection,
    },
    snapshot: request.snapshot,
    candidates: request.candidates,
  });
}
