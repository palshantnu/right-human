/** Image / file URLs, same folders the old app used (src/API/index.js in righthumanapp). */
import { config } from './config';

function file(folder: string, name?: string | null): string | null {
  if (!name) return null;
  if (/^https?:\/\//.test(name)) return name;
  return `${config.publicUrl}/${folder}/${encodeURIComponent(name)}`;
}

/** product_img and gallery_img1..4 live in product/images1..5 (image1 → images1, …) */
export const productImage = (name?: string | null, slot = 1) => file(`product/images${slot}`, name);
export const categoryImage = (name?: string | null) => file('images/sections/category', name);
export const bannerImage = (name?: string | null) => file('images/sliders', name);
export const productPdf = (name?: string | null) => file('product/pdf', name);
export const videoFile = (name?: string | null) => file('product/videos', name);

export function youtubeId(url?: string | null): string | null {
  if (!url) return null;
  const m = /(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/.exec(url);
  return m ? m[1] : null;
}
export const youtubeThumb = (url?: string | null) => {
  const id = youtubeId(url);
  return id ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : null;
};

/** Product / gallery video: YouTube link, uploaded file name, or a full URL */
export function videoUrl(value?: string | null): string | null {
  if (!value) return null;
  const id = youtubeId(value);
  if (id) return `https://www.youtube.com/watch?v=${id}`;
  if (/^https?:\/\//.test(value)) return value;
  if (/\.(mp4|webm|mov)$/i.test(value)) return videoFile(value);
  return null;
}

/**
 * Banner links are righthuman.in website URLs. Map the ones the app has screens for to app routes.
 */
export function appRouteFor(link?: string | null): string | null {
  if (!link) return null;
  const m = /^(?:https?:\/\/(?:www\.)?righthuman\.in)?(\/[^?#]*)?/i.exec(link.trim());
  const path = m?.[1] ?? '';
  let x = /^\/product\/show\/(\d+)/.exec(path);
  if (x) return `/product/${x[1]}`;
  x = /^\/products\/([^/]+)/.exec(path);
  if (x) return `/section/${x[1]}`;
  return null;
}
