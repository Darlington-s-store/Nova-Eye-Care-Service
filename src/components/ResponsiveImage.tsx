import type { ImgHTMLAttributes } from "react";

export interface ResponsiveSource {
  type: string;
  srcSet: string;
}

interface ResponsiveImageProps
  extends Omit<ImgHTMLAttributes<HTMLImageElement>, "src" | "srcSet" | "width" | "height"> {
  /** Modern-format candidates (e.g. image/avif, image/webp) tried in order. */
  sources?: ResponsiveSource[];
  /** Fallback image URL (used by browsers that ignore <source>). */
  src: string;
  srcSet?: string;
  sizes?: string;
  alt: string;
  width?: number;
  height?: number;
}

/**
 * P-05 — renders a <picture> with AVIF/WebP candidates and a raster fallback, so
 * the browser downloads the smallest modern format it supports at the right
 * resolution. `width`/`height` reserve layout space to avoid CLS, and all
 * loading/decoding hints are forwarded to the inner <img>.
 */
export const ResponsiveImage = ({
  sources = [],
  src,
  srcSet,
  sizes,
  alt,
  width,
  height,
  ...imgProps
}: ResponsiveImageProps) => (
  <picture className="contents">
    {sources.map((s) => (
      <source key={s.type} type={s.type} srcSet={s.srcSet} sizes={sizes} />
    ))}
    <img
      src={src}
      srcSet={srcSet}
      sizes={sizes}
      alt={alt}
      width={width}
      height={height}
      {...imgProps}
    />
  </picture>
);
