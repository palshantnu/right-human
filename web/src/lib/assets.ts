/**
 * URLs for files from the old Laravel public/ folder (served by the API at /public/*,
 * and on the live domain by nginx). Same paths the old site and the mobile app use.
 */
const ASSET_BASE = (process.env.NEXT_PUBLIC_ASSET_URL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000').replace(/\/+$/, '');

export type AssetFolder =
  | 'product/images1' | 'product/images2' | 'product/images3' | 'product/images4' | 'product/images5'
  | 'product/pdf' | 'images/sliders' | 'images/sections/category' | 'images/website' | 'images/banners';

export function asset(folder: AssetFolder | string, file?: string | null): string | null {
  if (!file) return null;
  if (/^https?:\/\//.test(file)) return file;
  return `${ASSET_BASE}/public/${folder}/${encodeURIComponent(file)}`;
}

export const productImage = (file?: string | null, folder = 'product/images1') => asset(folder, file) ?? '/images/products/detail.svg';

/** Old slider links are absolute righthuman.in URLs; keep them on the current site. */
export function siteLink(link?: string | null): string | null {
  if (!link) return null;
  const m = /^https?:\/\/(www\.)?righthuman\.in(\/.*)?$/i.exec(link.trim());
  if (m) return m[2] || '/';
  return link;
}

/** YouTube watch/shorts/youtu.be → embed URL (null for anything else) */
export function youtubeEmbed(url?: string | null): string | null {
  if (!url) return null;
  const m = /(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/.exec(url);
  return m ? `https://www.youtube-nocookie.com/embed/${m[1]}` : null;
}

/** Product video: YouTube link (embed) or an uploaded file in public/product/videos (old site). */
export function productVideo(value?: string | null): { type: 'youtube' | 'file'; src: string } | null {
  if (!value) return null;
  const yt = youtubeEmbed(value);
  if (yt) return { type: 'youtube', src: yt };
  if (/\.(mp4|webm|mov)$/i.test(value)) return { type: 'file', src: asset('product/videos', value)! };
  return null;
}
