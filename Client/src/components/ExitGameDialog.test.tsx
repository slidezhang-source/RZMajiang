import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import ExitGameDialog from './ExitGameDialog';

describe('退出牌局确认框', () => {
  it('明确未结算牌局与历史积分的处理方式，并提供取消和确认操作', () => {
    const html = renderToStaticMarkup(<ExitGameDialog onCancel={() => {}} onConfirm={() => {}} />);
    expect(html).toContain('role="alertdialog"');
    expect(html).toContain('当前尚未结算的牌局不会计入总得分');
    expect(html).toContain('已经完成的历史记录会继续保留');
    expect(html).toContain('>继续牌局<');
    expect(html).toContain('>确认退出<');
  });
});

