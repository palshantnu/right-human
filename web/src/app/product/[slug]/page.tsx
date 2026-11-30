import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ProductRail } from '@/components/home/ProductRail';
import { Icon } from '@/components/icons/Icon';
import { ProductActions, StickyCtaBar } from '@/components/product/ProductActions';
import { ProductGallery } from '@/components/product/ProductGallery';
import { ServiceBadges } from '@/components/product/ServiceBadges';
import { SpecsTable } from '@/components/product/SpecsTable';
import { Breadcrumbs } from '@/components/seo/Breadcrumbs';
import { JsonLd } from '@/components/seo/JsonLd';
import { Accordion } from '@/components/ui/Accordion';
import { Badge } from '@/components/ui/Badge';
import { Container } from '@/components/ui/Container';
import { PriceTag } from '@/components/ui/PriceTag';
import { Rating } from '@/components/ui/Rating';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { Tabs } from '@/components/ui/Tabs';
import { productFaqs } from '@/data/faqs';
import { whatsappLink } from '@/data/site';
import { discountPercent, getCategories, getCategory, getProduct, getProducts, getRelatedProducts } from '@/lib/catalog';
import { formatINR } from '@/lib/format';
import { absoluteUrl, buildMetadata } from '@/lib/seo';
import { faqJsonLd, productJsonLd } from '@/lib/structured-data';

type Props = { params: Promise<{ slug: string }> };

// Every product is pre-rendered at build time; unknown slugs are a real 404.
export const dynamicParams = false;

export async function generateStaticParams() {
  return (await getProducts()).map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProduct(slug);
  if (!product) return {};
  const off = discountPercent(product);
  return buildMetadata({
    title: product.name,
    description: `${product.name} at ${formatINR(product.price)}${off ? ` (${off}% off MRP)` : ''}. ${product.shortDescription} Setup training and WhatsApp support from Right Human.`,
    path: `/product/${product.slug}`,
    images: [{ url: absoluteUrl(product.images[0].src), alt: product.images[0].alt }],
  });
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const product = await getProduct(slug);
  if (!product) notFound();

  const [category, related, categories] = await Promise.all([
    getCategory(product.category),
    getRelatedProducts(product),
    getCategories(),
  ]);
  const categoryNames = Object.fromEntries(categories.map((c) => [c.slug, c.shortName]));
  const off = discountPercent(product);
  const enquiry = whatsappLink(`Hi Right Human, I want details about "${product.name}" (${formatINR(product.price)}). ${absoluteUrl(`/product/${product.slug}`)}`);

  return (
    <>
      <JsonLd data={[productJsonLd(product, category), faqJsonLd(productFaqs)]} />

      <Container className="pt-4 md:pt-6">
        <Breadcrumbs
          items={[
            { name: 'Home', path: '/' },
            ...(category ? [{ name: category.name, path: `/category/${category.slug}` }] : []),
            { name: product.name, path: `/product/${product.slug}` },
          ]}
        />
      </Container>

      <Container className="grid gap-8 pt-4 pb-10 lg:grid-cols-2 lg:gap-12">
        <div className="lg:sticky lg:top-24 lg:self-start">
          <ProductGallery images={product.images} badge={off >= 5 ? <Badge tone="discount">{off}% OFF</Badge> : null} />
        </div>

        <div>
          <div className="flex flex-wrap gap-2">
            {category ? <Badge tone="success">{category.name}</Badge> : null}
            {product.tags.includes('patented') ? <Badge tone="patented">Patented</Badge> : null}
            {product.tags.includes('bestseller') ? <Badge tone="bestseller">Bestseller</Badge> : null}
            {product.tags.includes('new') ? <Badge tone="new">New</Badge> : null}
          </div>
          <h1 className="mt-3 text-h2 font-bold md:text-h1">{product.name}</h1>
          <p className="mt-2 text-small text-slate-600 md:text-body">{product.shortDescription}</p>
          <Rating value={product.rating} count={product.reviewCount} variant="full" className="mt-3" />

          <div className="mt-5 rounded-2xl border border-slate-200 p-4 md:p-5">
            <PriceTag price={product.price} mrp={product.mrp} size="lg" showTaxNote />
            <p className="mt-3 flex items-center gap-2 text-small font-semibold text-primary-700">
              <Icon name="check" size={18} strokeWidth={2.2} /> {product.inStock ? 'In stock, ready to ship' : 'Currently out of stock'}
            </p>
          </div>

          <h2 className="mt-6 text-h3 font-bold">Highlights</h2>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {product.highlights.map((h) => (
              <li key={h} className="flex items-start gap-2 rounded-xl bg-surface px-3 py-2.5 text-small text-slate-700">
                <Icon name="check" size={18} className="mt-0.5 shrink-0 text-primary-600" strokeWidth={2.2} />
                {h}
              </li>
            ))}
          </ul>

          <div className="mt-6">
            <ProductActions name={product.name} price={product.price} mrp={product.mrp} whatsappHref={enquiry} />
          </div>

          <div className="mt-6">
            <ServiceBadges />
          </div>

          <Tabs
            className="mt-8"
            items={[
              {
                id: 'details',
                label: 'Description',
                content: <p className="text-small leading-relaxed text-slate-700 md:text-body">{product.description}</p>,
              },
              {
                id: 'specs',
                label: 'Specifications',
                content: <SpecsTable specs={product.specs} caption={`${product.name} specifications`} />,
              },
              {
                id: 'box',
                label: 'What’s in the box',
                content: (
                  <ul className="space-y-2">
                    {product.inTheBox.map((item) => (
                      <li key={item} className="flex items-center gap-2 text-small text-slate-700">
                        <Icon name="package" size={18} className="text-primary-600" /> {item}
                      </li>
                    ))}
                  </ul>
                ),
              },
            ]}
          />
        </div>
      </Container>

      <section aria-labelledby="pdp-faq-heading" className="bg-surface py-10 md:py-14">
        <Container className="max-w-3xl">
          <SectionHeader id="pdp-faq-heading" eyebrow="Got questions?" title="Frequently asked questions" align="center" />
          <Accordion items={productFaqs.map((f) => ({ title: f.question, content: <p>{f.answer}</p> }))} />
        </Container>
      </section>

      <ProductRail id="related-heading" title="You may also like" products={related} categoryNames={categoryNames} />

      <StickyCtaBar name={product.name} price={product.price} mrp={product.mrp} whatsappHref={enquiry} />
    </>
  );
}
