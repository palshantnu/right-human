import type { Metadata } from 'next';
import { AppBanner } from '@/components/home/AppBanner';
import { BusinessTiles } from '@/components/home/BusinessTiles';
import { FindBusinessCta } from '@/components/home/FindBusinessCta';
import { GuidesPromo } from '@/components/home/GuidesPromo';
import { HeroCarousel } from '@/components/home/HeroCarousel';
import { HowItWorks } from '@/components/home/HowItWorks';
import { ProductRail } from '@/components/home/ProductRail';
import { StarterKitBlock } from '@/components/home/StarterKitBlock';
import { SuccessStories } from '@/components/home/SuccessStories';
import { TrustBadges } from '@/components/home/TrustBadges';
import { WhyAndFaq } from '@/components/home/WhyAndFaq';
import { JsonLd } from '@/components/seo/JsonLd';
import { faqs } from '@/data/faqs';
import { businessTiles, guidesPromo, heroSlides, howItWorks, starterKit, trustBadges, whyRightHuman } from '@/data/home';
import { brand } from '@/data/site';
import { testimonials } from '@/data/testimonials';
import { getCategories, getCategoryStartingPrice, getProduct, getProductsByTag } from '@/lib/catalog';
import { buildMetadata } from '@/lib/seo';
import { faqJsonLd, organizationJsonLd, websiteJsonLd } from '@/lib/structured-data';

export async function generateMetadata(): Promise<Metadata> {
  return buildMetadata({
    title: `${brand.name} | Start Your Own Business With Small Investment`,
    absoluteTitle: true,
    description: brand.description,
    path: '/',
  });
}

export default async function HomePage() {
  const [categories, newArrivals, deals, bestSellers, guideProduct] = await Promise.all([
    getCategories(),
    getProductsByTag('new'),
    getProductsByTag('deal'),
    getProductsByTag('bestseller'),
    getProduct(guidesPromo.productSlug),
  ]);
  const categoryNames = Object.fromEntries(categories.map((c) => [c.slug, c.shortName]));
  const tiles = await Promise.all(
    businessTiles.map(async (tile) => {
      const category = categories.find((c) => c.slug === tile.category);
      return {
        slug: tile.category,
        title: tile.title,
        tagline: tile.tagline,
        image: category?.image ?? '',
        startingPrice: await getCategoryStartingPrice(tile.category),
      };
    }),
  );
  const homeFaqs = faqs.slice(0, 5);

  return (
    <>
      <JsonLd data={[organizationJsonLd(), websiteJsonLd(), faqJsonLd(homeFaqs)]} />
      <HeroCarousel slides={heroSlides} />
      <HowItWorks steps={howItWorks} title="Start your business in 4 steps" />
      <BusinessTiles tiles={tiles} />
      <FindBusinessCta />
      <ProductRail id="new-heading" eyebrow="Just launched" title="New Arrivals" products={newArrivals} categoryNames={categoryNames} action={{ label: 'View all', href: '/products' }} />
      <ProductRail id="deals-heading" eyebrow="Limited-time prices" title="Today’s Deals" products={deals} categoryNames={categoryNames} action={{ label: 'View all', href: '/products?sort=discount' }} tinted />
      <ProductRail id="best-heading" eyebrow="Most loved" title="Best Sellers" products={bestSellers} categoryNames={categoryNames} action={{ label: 'View all', href: '/products' }} />
      <StarterKitBlock kit={starterKit} />
      <TrustBadges badges={trustBadges} />
      <SuccessStories stories={testimonials} />
      <GuidesPromo promo={guidesPromo} product={guideProduct} />
      <WhyAndFaq reasons={whyRightHuman} faqs={homeFaqs} />
      <AppBanner />
    </>
  );
}
