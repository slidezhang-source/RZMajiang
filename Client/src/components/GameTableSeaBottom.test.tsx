import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { validateGameRules } from '@engine/config/game';
import { INITIAL_AI_HINT } from '../agent/agentHint';
import { useGameEngine } from '../hooks/useGameEngine';
import { useOnlineGame } from '../hooks/useOnlineGame';
import { createInitialState } from '../state/gameReducer';
import { EMPTY_LOCAL_SCORE_LEDGER } from '../state/localScoreLedger';
import GameTable from './GameTable';

vi.mock('../hooks/useGameEngine');
vi.mock('../hooks/useOnlineGame');

afterEach(() => vi.unstubAllGlobals());

describe('牌桌海底提示', () => {
  it.each([[3, true], [4, false]] as const)('牌墙剩 %i 张时，海底标签可见=%s', (wallRemaining, seaActive) => {
    vi.stubGlobal('window', { location: { protocol: 'http:' } });
    const state = { ...createInitialState(), phase: 'playing' as const, wallRemaining, gameRules: validateGameRules() };
    vi.mocked(useGameEngine).mockReturnValue({
      state, aiHint: INITIAL_AI_HINT, scoreLedger: EMPTY_LOCAL_SCORE_LEDGER,
    } as ReturnType<typeof useGameEngine>);
    vi.mocked(useOnlineGame).mockReturnValue({
      state: createInitialState(), lobby: { room: null },
    } as ReturnType<typeof useOnlineGame>);

    const html = renderToStaticMarkup(<GameTable />);
    const renderedCount = html.match(/aria-live="polite">([^<]*剩<strong>\d+<\/strong>张)<\/span>/)?.[1];
    expect(renderedCount).toBe(`${seaActive ? '海底 · ' : ''}剩<strong>${wallRemaining}</strong>张`);
  });
});
