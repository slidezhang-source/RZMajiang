import { describe, expect, it } from 'vitest';
import { parseRandomSeed } from './randomSeed';

describe('parseRandomSeed', () => {
  it('接受完整的 uint32 范围', () => {
    expect(parseRandomSeed('0')).toBe(0);
    expect(parseRandomSeed('4294967295')).toBe(4294967295);
  });

  it('拒绝小数、负数和越界值', () => {
    expect(parseRandomSeed('1.5')).toBeNull();
    expect(parseRandomSeed('-1')).toBeNull();
    expect(parseRandomSeed('4294967296')).toBeNull();
    expect(parseRandomSeed('seed')).toBeNull();
  });
});
