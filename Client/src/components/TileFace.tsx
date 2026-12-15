import { forwardRef, type CSSProperties, type HTMLAttributes } from 'react';

type Props = HTMLAttributes<HTMLSpanElement> & { src: string; alt: string };

export default forwardRef<HTMLSpanElement, Props>(function TileFace(
  { src, alt, style, role, 'aria-label': label, ...props }, ref,
) {
  // CSS resolves relative URLs against the bundled stylesheet inside assets/.
  const artwork = typeof document === 'undefined' ? src : new URL(src, document.baseURI).href;
  return <span data-tile-src={src} ref={ref} {...props}
    role={role ?? (alt ? 'img' : undefined)}
    aria-label={label ?? (alt || undefined)}
    style={{ ...style, '--tile-art': `url("${artwork}")` } as CSSProperties} />;
});
