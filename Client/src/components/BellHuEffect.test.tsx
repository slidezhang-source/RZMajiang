import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import BellHuEffect from './BellHuEffect';

describe('选定玉铃特效', () => {
  it('报听胡只展示玉铃鸣瑞，不出现碎片或夺铃轨迹', () => {
    const html = renderToStaticMarkup(<BellHuEffect />);
    expect(html).toContain('data-bell-design="jade-chime"');
    expect(html).toContain('bell-chime-v1.png');
    expect(html).toContain('报听胡</strong>');
    expect(html).not.toContain('<clipPath');
  });
  it('杀报胡两端共享凝玉素材，碎片裁剪引用不会在双方间冲突', () => {
    const html = renderToStaticMarkup(<><BellHuEffect steal source direction={[0, 1]}/><BellHuEffect steal direction={[0, 1]}/></>);
    expect(html).toContain('data-bell-role="shatter"');
    expect(html).toContain('data-bell-role="capture"');
    const ids = [...html.matchAll(/<clipPath id="([^"]+)"/g)].map(match => match[1]);
    expect(ids).toHaveLength(18);
    expect(new Set(ids).size).toBe(18);
    const refs = [...html.matchAll(/clip-path="url\(#([^)]+)\)"/g)].map(match => match[1]);
    expect(refs.sort()).toEqual(ids.sort());
    expect(html.match(/杀报胡<\/strong>/g)).toHaveLength(1);
    expect(html).toContain('--dx:0px;--dy:95px');
  });
  it('横向座位转换保留从来源到赢家的方向', () => {
    expect(renderToStaticMarkup(<BellHuEffect steal direction={[-1, 0]}/>)).toContain('--dx:-135px;--dy:0px');
  });
});
