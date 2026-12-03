export const HU_VARIANTS = [
  { variant: 'plum', name: '一枝梅' },
  { variant: 'orchid', name: '幽兰' },
  { variant: 'lotus', name: '荷塘' },
] as const;

export type HuVariant = typeof HU_VARIANTS[number]['variant'];

export function pickHuVariant(random = Math.random): HuVariant {
  return HU_VARIANTS[Math.floor(random() * HU_VARIANTS.length)].variant;
}
