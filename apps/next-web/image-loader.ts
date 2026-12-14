import type { ImageLoaderProps } from "next/image";

// Unsplash serves the full-resolution original (≈2.9 MB) unless asked, so
// remote unsplash sources get width/format/quality params; every other host
// (Frappe files on pf.digigalaxy.cloud, local /public assets) is served
// straight through because Frappe v15 has no on-the-fly resize.
export default function imageLoader({ src, width, quality }: ImageLoaderProps): string {
  if (!src.startsWith("http")) return src;
  try {
    const url = new URL(src);
    if (url.hostname === "images.unsplash.com") {
      url.searchParams.set("auto", "format");
      url.searchParams.set("fit", "max");
      url.searchParams.set("w", String(width));
      url.searchParams.set("q", String(quality ?? 75));
      return url.toString();
    }
    return src;
  } catch {
    return src;
  }
}
