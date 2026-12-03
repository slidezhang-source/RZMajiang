import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import ActionBar from './ActionBar';

describe('ActionBar AI 提示控件', () => {
  it('同时可以胡和报听时优先显示胡和过', () => {
    const html = renderToStaticMarkup(
      <ActionBar
        availableActions={[
          { type: 'discard', card: { suit: 'wan', rank: 1 } },
          { type: 'bao_ting', card: { suit: 'wan', rank: 1 } },
          { type: 'hu' },
        ]}
        waitingForHuman
        promptMode="discard"
        baoTingDecision="hu_offered"
        aiHint={{ status: 'idle', decisionId: null, thinkingSeconds: 0, action: null, rationale: '', source: null, confidence: null }}
        onAction={() => {}}
        onBaoTingDecision={() => {}}
      />,
    );

    expect(html).toContain('aria-label="胡牌决策"');
    expect(html).toContain('data-action="hu"');
    expect(html).toContain('>胡</button>');
    expect(html).toContain('>过</button>');
    expect(html).not.toContain('>报听</button>');
  });

  it('有报听机会时只显示报听和过，不直接列出报听牌', () => {
    const html = renderToStaticMarkup(
      <ActionBar
        availableActions={[
          { type: 'discard', card: { suit: 'wan', rank: 1 } },
          { type: 'bao_ting', card: { suit: 'wan', rank: 1 } },
          { type: 'hu' },
        ]}
        waitingForHuman
        promptMode="discard"
        baoTingDecision="offered"
        aiHint={{
          status: 'idle',
          decisionId: null,
          thinkingSeconds: 0,
          action: null,
          rationale: '',
          source: null,
          confidence: null,
        }}
        onAction={() => {}}
        onBaoTingDecision={() => {}}
      />,
    );

    expect(html).toContain('aria-label="报听决策"');
    expect(html).toContain('data-action="bao_ting"');
    expect(html).toContain('>报听</button>');
    expect(html).toContain('>过</button>');
    expect(html).not.toContain('报听 打');
    expect(html).not.toContain('>胡</button>');
    expect(html).not.toContain('决策提示');
  });

  it('依次放弃胡和报听后恢复出牌，但不再次显示已经放弃的胡', () => {
    const html = renderToStaticMarkup(
      <ActionBar
        availableActions={[
          { type: 'discard', card: { suit: 'wan', rank: 1 } },
          { type: 'bao_ting', card: { suit: 'wan', rank: 1 } },
          { type: 'hu' },
        ]}
        waitingForHuman
        promptMode="discard"
        baoTingDecision="declined"
        aiHint={{ status: 'idle', decisionId: null, thinkingSeconds: 0, action: null, rationale: '', source: null, confidence: null }}
        onAction={() => {}}
      />,
    );

    expect(html).not.toContain('>胡</button>');
    expect(html).not.toContain('>报听</button>');
  });

  it('碰杠响应阶段保留建议动作高亮，气泡文案不重复', () => {
    const discard = { suit: 'wan', rank: 3 } as const;
    const html = renderToStaticMarkup(
      <ActionBar
        availableActions={[
          { type: 'peng', discard },
          { type: 'ming_gang', discard },
          { type: 'pass' },
        ]}
        waitingForHuman
        promptMode="response"
        aiHint={{
          status: 'ready',
          decisionId: 8,
          thinkingSeconds: 2,
          action: { type: 'peng', discard },
          rationale: '碰后加速听牌。',
          source: 'model',
          confidence: 0.8,
        }}
        onAction={() => {}}
      />,
    );

    expect(html).not.toContain('建议碰 三万');
    expect(html).not.toContain('碰后加速听牌。');
    expect(html).toContain('data-action="peng"');
    expect(html).toContain('data-action="ming_gang"');
    expect(html).toMatch(/data-action="peng"[^>]+recommended/);
    expect(html).not.toMatch(/data-action="ming_gang"[^>]+recommended/);
    expect(html).not.toContain('Agent · 激进');
    expect(html).not.toContain('思考 2 秒');
    expect(html).not.toContain('确定性逻辑算法');
  });
});
