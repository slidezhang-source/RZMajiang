import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { resolveAgentStrategyConfig } from '@engine/agent/protocol';
import { INITIAL_AI_HINT, type AIHintState } from '../agent/agentHint';
import AIDecisionDock from './AIDecisionDock';
import TableSettingsDialog from './TableSettingsDialog';

describe('牌桌决策辅助', () => {
  it('工具条只显示提示和托管', () => {
    const html = renderToStaticMarkup(
      <AIDecisionDock
        hint={INITIAL_AI_HINT}
        hintDisabled={false}
        onRequestHint={() => {}}
        trusteeshipEnabled={false}
        trusteeshipThinking={false}
        onToggleTrusteeship={() => {}}
      />,
    );

    expect(html).toContain('role="group" aria-label="决策辅助"');
    expect(html).toContain('>提示</button>');
    expect(html).toContain('>托管</button>');
    expect(html).not.toContain('ai-hint-bubble');
    expect(html).not.toContain('<details');
    expect(html).not.toContain('<select');
  });

  it.each([
    ['error', '网络超时', '决策提示暂不可用：网络超时'],
    ['error', '', '决策提示暂不可用：未知错误'],
    ['ready', '牌面搭子已成型。', '牌面搭子已成型。'],
  ] as const)('展示 %s 状态的理由（%s）', (status, rationale, message) => {
    const hint: AIHintState = { ...INITIAL_AI_HINT, status, decisionId: 1, rationale };
    const html = renderToStaticMarkup(
      <AIDecisionDock
        hint={hint}
        hintDisabled={false}
        onRequestHint={() => {}}
        trusteeshipEnabled={false}
        trusteeshipThinking={false}
        onToggleTrusteeship={() => {}}
      />,
    );

    expect(html).toContain('data-testid="ai-hint-bubble"');
    expect(html).toContain(message);
    expect(html).not.toContain('ai-hint-conclusion');
  });

  it('在同一个设置弹窗中显示人机间隔、不洗牌和各家的策略', () => {
    const conservative = resolveAgentStrategyConfig({
      profile: 'conservative',
      decisionMode: 'algorithm',
      algorithmRuleSet: 'guizhou',
    });
    const html = renderToStaticMarkup(
      <TableSettingsDialog onClose={() => {}} settings={{
        mode: 'local',
        intervalMs: 500,
        noShuffle: true,
        onIntervalChange: () => {},
        onNoShuffleChange: () => {},
        onStrategyChange: () => {},
        strategies: [
          { playerId: 0, label: '我的提示 / 托管', config: conservative },
          { playerId: 1, label: '玩家B', config: conservative },
          { playerId: 2, label: '玩家C', config: resolveAgentStrategyConfig({ profile: 'balanced', decisionMode: 'agent' }) },
          { playerId: 3, label: '玩家D', config: resolveAgentStrategyConfig({ profile: 'high_variance', decisionMode: 'algorithm' }) },
        ],
      }} />,
    );

    expect(html).toContain('<dialog');
    expect(html).toContain('aria-label="人机响应间隔（秒）" value="0.5"');
    expect(html).toContain('不洗牌模式');
    expect(html).toContain('role="switch" checked=""');
    expect(html.match(/<select/g)).toHaveLength(4);
    expect(html).toContain('aria-label="玩家B决策方式与策略"');
    expect(html).toContain('value="algorithm:guizhou:conservative:guizhou-conservative-v3" selected=""');
    expect(html).toContain('value="agent:guizhou:balanced" selected=""');
    expect(html).toContain('value="algorithm:guizhou:high_variance:guizhou-high-variance-v2" selected="">贵州算法 · 赌狗 V2</option>');
  });
});
