import type { GameEffectKind } from '../state/gameReducer';

export const GAME_EFFECT_PLAYBACK_RATE = 2;
export const CATCH_JI_ANIMATION_MS = 3000;
export const SCORE_STAGE_DURATION_MS = 1500;

export const GAME_EFFECT_CONFIG: Record<GameEffectKind, { title: string; duration: number }> = {
  sea_draw: { title: '海底捞月', duration: 4200 },
  sea_discard: { title: '海底捞月', duration: 4200 },
  score_pattern_pair: { title: '收取牌型分', duration: 6000 },
  score_pattern: { title: '牌分结算', duration: SCORE_STAGE_DURATION_MS * GAME_EFFECT_PLAYBACK_RATE },
  score_ji: { title: '鸡分结算', duration: SCORE_STAGE_DURATION_MS * GAME_EFFECT_PLAYBACK_RATE },
  score_gang: { title: '杠分结算', duration: SCORE_STAGE_DURATION_MS * GAME_EFFECT_PLAYBACK_RATE },
  score_pair: { title: '两两结算', duration: SCORE_STAGE_DURATION_MS * GAME_EFFECT_PLAYBACK_RATE },
  bao_ting: { title: '报听', duration: 2800 },
  su_gua_dou: { title: '素瓜豆', duration: 3600 },
  big_hand: { title: '大牌', duration: 2800 },
  peng: { title: '碰', duration: 1900 },
  gang: { title: '杠', duration: 2100 },
  hu: { title: '胡', duration: 3200 },
  gang_shang_hua: { title: '杠上花', duration: 3800 },
  gang_shang_pao: { title: '杠上炮', duration: 3800 },
  qiang_gang: { title: '抢杠胡', duration: 3800 },
  chong_feng_ji: { title: '冲锋鸡', duration: 3000 },
  responsibility_ji: { title: '责任鸡', duration: 3000 },
  fan_ji: { title: '翻鸡', duration: 2600 },
  catch_ji: {
    title: '捉鸡',
    duration: CATCH_JI_ANIMATION_MS * GAME_EFFECT_PLAYBACK_RATE,
  },
};
