import type { ImgHTMLAttributes } from "react";
import manifest from "../data/image-variants.json";

type Variant = { src: string; w: number; type: string };
type Entry = { w: number; h: number; variants: Variant[] };

const MAP = manifest as Record<string, Entry>;

const srcSetOf = (list: Variant[]) => list.map((v) => `${v.src} ${v.w}w`).join(", ");

/**
 * تصویر با نسخه‌های WebP/AVIF و srcset. برای تصاویری که نسخهٔ بهینه ندارند
 * (مثل لینک بیرونی یا آپلود قدیمی) همان <img> ساده رندر می‌شود.
 * picture با display:contents است تا چیدمان CSS تغییری نکند.
 */
export function SmartImage({
  src,
  alt,
  sizes,
  width,
  height,
  ...rest
}: ImgHTMLAttributes<HTMLImageElement> & { src: string; alt: string; sizes?: string }) {
  const entry = src ? MAP[src] : undefined;
  if (!entry || entry.variants.length === 0) {
    return <img src={src} alt={alt} width={width} height={height} {...rest} />;
  }

  const avif = entry.variants.filter((v) => v.type === "image/avif");
  const webp = entry.variants.filter((v) => v.type === "image/webp");

  return (
    <picture style={{ display: "contents" }}>
      {avif.length > 0 && <source type="image/avif" srcSet={srcSetOf(avif)} sizes={sizes} />}
      {webp.length > 0 && <source type="image/webp" srcSet={srcSetOf(webp)} sizes={sizes} />}
      <img src={src} alt={alt} width={width ?? entry.w} height={height ?? entry.h} sizes={sizes} {...rest} />
    </picture>
  );
}
