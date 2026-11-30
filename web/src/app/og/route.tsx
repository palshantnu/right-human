import { ImageResponse } from 'next/og';
import { siteConfig } from '@/config/site';

/** Default Open Graph / Twitter image: /og?title=Some%20Title (1200×630 PNG). */
export async function GET(request: Request) {
  const title = new URL(request.url).searchParams.get('title')?.slice(0, 120) || siteConfig.description;

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: 72,
          background: 'linear-gradient(135deg, #0a3b2f 0%, #156f55 100%)',
          color: 'white',
        }}
      >
        <div style={{ fontSize: 36, fontWeight: 700, letterSpacing: -0.5 }}>{siteConfig.name}</div>
        <div style={{ fontSize: 64, fontWeight: 700, lineHeight: 1.15, maxWidth: 1000 }}>{title}</div>
        <div style={{ fontSize: 28, opacity: 0.85 }}>{siteConfig.url.replace(/^https?:\/\//, '')}</div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
      headers: { 'Cache-Control': 'public, max-age=86400, s-maxage=604800' },
    },
  );
}
