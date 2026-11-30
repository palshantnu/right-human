import Image, { type ImageProps } from 'next/image';
import { storageUrl } from '@/lib/api';

/**
 * next/image wrapper. `alt` is REQUIRED (use alt="" only for purely decorative images).
 * `src` may be a /storage relative path from the API ("blogs/a.jpg") or a full URL.
 */
type AppImageProps = Omit<ImageProps, 'src' | 'alt'> & {
  src: string | ImageProps['src'];
  alt: string;
};

export function AppImage({ src, alt, ...props }: AppImageProps) {
  const resolved = typeof src === 'string' && !src.startsWith('/') ? (storageUrl(src) ?? src) : src;
  return <Image src={resolved} alt={alt} {...props} />;
}
