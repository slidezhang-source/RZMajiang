import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

it('海底捞月的规则文档说明默认状态、倍率及独立的必胡开关', () => {
  for (const path of ['../../docs/GAME_RULES.md', '../../RULES.md']) {
    const rules = readFileSync(new URL(path, import.meta.url), 'utf8');
    expect(rules).toContain('海底捞月默认开启（倍率 2，海底必胡默认关闭）');
  }
});
