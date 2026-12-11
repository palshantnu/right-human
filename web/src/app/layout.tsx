import type { Metadata, Viewport } from 'next';
import { Plus_Jakarta_Sans } from 'next/font/google';
import type { ReactNode } from 'react';
import { AiAssistant } from '@/components/ai/AiAssistant';
import { AnnouncementBar } from '@/components/layout/AnnouncementBar';
import { BottomNav } from '@/components/layout/BottomNav';
import { FloatingWhatsApp } from '@/components/layout/FloatingWhatsApp';
import { Footer } from '@/components/layout/Footer';
import { Header } from '@/components/layout/Header';
import { PageTranslator } from '@/components/providers/PageTranslator';
import { StoreProvider } from '@/components/providers/StoreProvider';
import { LoginGate } from '@/components/shop/LoginGate';
import { siteConfig } from '@/config/site';
import { announcements } from '@/data/home';
import { brand, normalizeWhatsApp, whatsappLink } from '@/data/site';
import { getWhatsAppNumber } from '@/lib/catalog';
import { absoluteUrl, defaultOgImage, robotsFor } from '@/lib/seo';
import './globals.css';

const brandFont = Plus_Jakarta_Sans({ subsets: ['latin'], display: 'swap', variable: '--font-brand' });

/** Root metadata: defaults every page inherits (pages override via buildMetadata). */
export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: {
    default: `${brand.name} | Start Your Own Business With Small Investment`,
    template: `%s | ${brand.name}`,
  },
  description: brand.description,
  applicationName: brand.name,
  alternates: { canonical: absoluteUrl('/') },
  robots: robotsFor(false),
  openGraph: {
    type: 'website',
    siteName: brand.name,
    locale: siteConfig.locale,
    url: absoluteUrl('/'),
    title: brand.name,
    description: brand.description,
    images: [{ url: defaultOgImage(), width: 1200, height: 630, alt: brand.name }],
  },
  twitter: {
    card: 'summary_large_image',
    title: brand.name,
    description: brand.description,
    images: [defaultOgImage()],
    ...(siteConfig.twitterHandle ? { site: siteConfig.twitterHandle } : {}),
  },
  other: { 'google-play-app': `app-id=${brand.androidPackage}` },
  formatDetection: { telephone: false },
  ...(siteConfig.googleSiteVerification ? { verification: { google: siteConfig.googleSiteVerification } } : {}),
};

export const viewport: Viewport = {
  themeColor: '#b5300a',
  width: 'device-width',
  initialScale: 1,
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const whatsappNumber = await getWhatsAppNumber();
  return (
    <html lang={siteConfig.language} className={brandFont.variable}>
      <body className="flex min-h-screen flex-col">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-[80] focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:font-semibold focus:shadow-card"
        >
          Skip to content
        </a>
        <StoreProvider>
          <AnnouncementBar messages={announcements} />
          <Header />
          <main id="main" className="flex-1 pb-20 lg:pb-0">
            {children}
          </main>
          <Footer />
          <BottomNav />
          <FloatingWhatsApp href={whatsappLink(undefined, whatsappNumber)} number={normalizeWhatsApp(whatsappNumber)} siteUrl={siteConfig.url} />
          <AiAssistant />
          <LoginGate />
          <PageTranslator />
        </StoreProvider>
      </body>
    </html>
  );
}
