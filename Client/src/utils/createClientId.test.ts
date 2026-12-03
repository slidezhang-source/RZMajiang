import { describe, expect, it } from 'vitest';
import { createClientId } from './createClientId';

describe('createClientId', () => {
  it('优先使用浏览器原生 randomUUID', () => {
    const expected = '12345678-1234-4123-8123-123456789abc';
    expect(createClientId({ randomUUID: () => expected })).toBe(expected);
  });

  it('公网 HTTP 缺少 randomUUID 时使用 getRandomValues', () => {
    const id = createClientId({
      getRandomValues: array => {
        array.forEach((_, index) => { array[index] = index; });
        return array;
      },
    });

    expect(id).toBe('00010203-0405-4607-8809-0a0b0c0d0e0f');
  });

  it('加密 API 完全不可用时仍可生成不同的 ID', () => {
    const first = createClientId(null);
    const second = createClientId(null);

    expect(first).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    expect(second).not.toBe(first);
  });
});
