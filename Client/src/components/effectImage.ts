export function loadEffectImage(url: string): HTMLImageElement | null {
  if (typeof Image === 'undefined') return null;

  const image = new Image();
  image.src = url;
  return image;
}
