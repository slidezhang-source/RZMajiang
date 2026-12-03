import type { Action } from '../types/action';

export const DEFAULT_AI_ACTION_INTERVAL_MS = 500;

export function normalizeAIActionInterval(value: number): number {
  return Number.isFinite(value)
    ? Math.max(0, Math.min(5000, Math.round(value)))
    : DEFAULT_AI_ACTION_INTERVAL_MS;
}

/** 为同时返回的多个响应排队，保证相邻人机动作至少间隔指定时间。 */
export function nextAIActionTime(now: number, previous: number, interval: number): number {
  return Math.max(now, previous) + normalizeAIActionInterval(interval);
}

export function isInstantAIPacing(action: Pick<Action, 'type'>): boolean {
  return action.type === 'pass';
}

export interface AIPacingPlan {
  executeAt: number;
  nextPrevious: number;
}

export function planAIPacing(
  now: number, previous: number, intervalMs: number, action: Pick<Action, 'type'>,
): AIPacingPlan {
  if (isInstantAIPacing(action)) return { executeAt: now, nextPrevious: previous };
  const executeAt = nextAIActionTime(now, previous, intervalMs);
  return { executeAt, nextPrevious: executeAt };
}
