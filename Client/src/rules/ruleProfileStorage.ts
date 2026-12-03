import { cloneRuleProfile, parseRuleProfile, serializeRuleProfile, type RuleProfile } from './ruleProfiles';

export const RULE_PROFILE_STORAGE_KEY = 'rzmajiang:rule-profile:v1';

type RuleStorage = Pick<Storage, 'getItem' | 'setItem'>;

function browserStorage(): RuleStorage | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/** 读取并重新校验规则，旧页面状态或损坏数据不会进入游戏引擎。 */
export function loadRuleProfile(storage: RuleStorage | null = browserStorage()): RuleProfile | null {
  if (!storage) return null;
  try {
    const source = storage.getItem(RULE_PROFILE_STORAGE_KEY);
    return source ? parseRuleProfile(source) : null;
  } catch {
    return null;
  }
}

/** 保存一份无共享引用的规则快照，供后续浏览器会话继续使用。 */
export function saveRuleProfile(
  value: RuleProfile,
  storage: RuleStorage | null = browserStorage(),
): boolean {
  if (!storage) return false;
  try {
    storage.setItem(RULE_PROFILE_STORAGE_KEY, serializeRuleProfile(cloneRuleProfile(value)));
    return true;
  } catch {
    return false;
  }
}
