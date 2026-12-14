import type { Metadata } from 'next';
import { AllProducts } from '@/components/home/AllProducts';
import { AppBanner } from '@/components/home/AppBanner';
import { BusinessTiles } from '@/components/home/BusinessTiles';
import { FindBusinessCta } from '@/components/home/FindBusinessCta';
import { GuidesPromo } from '@/components/home/GuidesPromo';
import { HeroCarousel } from '@/components/home/HeroCarousel';
import { HowItWorks } from '@/components/home/HowItWorks';
import { ProductRail } from '@/components/home/ProductRail';
import { SliderBanners } from '@/components/home/SliderBanners';
import { StarterKitBlock } from '@/components/home/StarterKitBlock';
import { TrustBadges } from '@/components/home/TrustBadges';
import { VideoRail } from '@/components/home/VideoRail';
import { WhyAndFaq } from '@/components/home/WhyAndFaq';
import { JsonLd } from '@/components/seo/JsonLd';
import { guidesPromo, heroSlides, howItWorks, starterKit, trustBadges, whyRightHuman } from '@/data/home';
import { brand } from '@/data/site';
import { getHome, getMenu, getPages, getProduct, getProductList } from '@/lib/catalog';
import { buildMetadata } from '@/lib/seo';
import { faqJsonLd, organizationJsonLd, websiteJsonLd } from '@/lib/structured-data';

export async function generateMetadata(): Promise<Metadata> {
  const pages = await getPages();
  return buildMetadata({
    title: pages.meta.title || `${brand.name} | Build your own business with small investment`,
    absoluteTitle: true,
    description: pages.meta.description || brand.description,
    path: '/',
  });
}

export default async function HomePage() {
  const [home, menu, pages, guide, all] = await Promise.all([getHome(), getMenu(), getPages(), getProduct(guidesPromo.variantId).catch(() => null), getProductList('new-arrival')]);
  const sections = home.top_categories.length ? home.top_categories : menu.flatMap((c) => c.sections).slice(0, 12);
  const faqs = pages.faqs.slice(0, 5);

  return (
    <>
      <JsonLd data={[organizationJsonLd(), websiteJsonLd(), ...(faqs.length ? [faqJsonLd(faqs)] : [])]} />
      {home.sliders.length ? <SliderBanners sliders={home.sliders} /> : <HeroCarousel slides={heroSlides} />}
      <HowItWorks steps={howItWorks} title="Start your business in 4 steps" />
      <BusinessTiles sections={sections} />
      <ProductRail id="new-heading" eyebrow="Just launched" title="New Arrivals" products={home.new_arrival} action={{ label: 'View all', href: '/products/new-arrival' }} />
      <FindBusinessCta />
      <ProductRail id="deals-heading" eyebrow="Limited-time prices" title="Today’s Deals" products={home.today_deal} action={{ label: 'View all', href: '/products/today-deal' }} tinted />
      <ProductRail id="best-heading" eyebrow="Most loved" title="Best Sellers" products={home.best} action={{ label: 'View all', href: '/products/best' }} />
      <ProductRail id="featured-heading" eyebrow="Handpicked" title="Featured Products" products={home.featured} action={{ label: 'View all', href: '/products/featured' }} tinted />
      <StarterKitBlock kit={starterKit} />
      <TrustBadges badges={trustBadges} />
      <VideoRail videos={home.videos} />
      <GuidesPromo promo={guidesPromo} product={guide} />
      <WhyAndFaq reasons={whyRightHuman} faqs={faqs} />
      <AllProducts products={all?.items ?? []} />
      <AppBanner />
    </>
  );
}
