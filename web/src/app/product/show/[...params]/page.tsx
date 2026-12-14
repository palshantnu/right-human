import type { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';
import { ProductRail } from '@/components/home/ProductRail';
import { Icon } from '@/components/icons/Icon';
import { WishlistButton } from '@/components/product/CardActions';
import { ProductActions, StaffRef, StickyCtaBar } from '@/components/product/ProductActions';
import { ShareButton } from '@/components/product/ShareButton';
import { ProductGallery } from '@/components/product/ProductGallery';
import { ServiceBadges } from '@/components/product/ServiceBadges';
import { Breadcrumbs } from '@/components/seo/Breadcrumbs';
import { JsonLd } from '@/components/seo/JsonLd';
import { Badge } from '@/components/ui/Badge';
import { Container } from '@/components/ui/Container';
import { PriceTag } from '@/components/ui/PriceTag';
import { Tabs } from '@/components/ui/Tabs';
import { whatsappLink } from '@/data/site';
import { asset, productImage, productVideo } from '@/lib/assets';
import { getProduct, getProductReviews, getSitemapEntries, getWhatsAppNumber, productHref } from '@/lib/catalog';
import { ProductReviews } from '@/components/product/ProductReviews';
import { formatINR } from '@/lib/format';
import { cleanHtml, textOnly } from '@/lib/html';
import { absoluteUrl, buildMetadata } from '@/lib/seo';
import { productJsonLd } from '@/lib/structured-data';
import Link from 'next/link';
import type { ReactNode } from 'react';

type Props = { params: Promise<{ params: string[] }> };

/**
 * Old URLs, unchanged:
 *   /product/show/{variantId}
 *   /product/show/{variantId}/{staffId}          (staff referral link)
 *   /product/show/color/{id}/{color}/{attr}      → 301 /product/show/{id}
 *   /product/show/attribute/{id}/{attr}/{color}  → 301 /product/show/{id}
 */
function parse(parts: string[]) {
  if ((parts[0] === 'color' || parts[0] === 'attribute') && /^\d+$/.test(parts[1] ?? '')) return { redirectTo: parts[1] };
  if (!/^\d+$/.test(parts[0] ?? '') || parts.length > 2) return null;
  return { id: parts[0], staff: parts[1] && /^\d{1,11}$/.test(parts[1]) ? parts[1] : null };
}

export async function generateStaticParams() {
  const { products } = await getSitemapEntries();
  return products.map((p) => ({ params: [String(p.id)] }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const parsed = parse((await params).params);
  if (!parsed?.id) return {};
  const p = await getProduct(parsed.id);
  if (!p) return {};
  return buildMetadata({
    title: p.product.meta_title || p.product.name,
    description: p.product.meta_description || textOnly(p.product.description) || `${p.product.name} at ${formatINR(p.variant.price)} from Right Human.`,
    path: `/product/show/${p.variant.id}`,
    images: p.variant.image ? [{ url: productImage(p.variant.image, 'product/images1'), alt: p.product.name }] : undefined,
  });
}

export default async function ProductPage({ params }: Props) {
  const parsed = parse((await params).params);
  if (!parsed) notFound();
  if (parsed.redirectTo) permanentRedirect(productHref(parsed.redirectTo));
  const p = await getProduct(parsed.id!);
  if (!p) notFound();

  const { product, variant } = p;
  const reviews = await getProductReviews(product.id);
  const images = p.gallery.map((g, i) => ({ src: productImage(g.file, `product/${g.folder}`), alt: i === 0 ? product.name : `${product.name} – image ${i + 1}` }));
  if (!images.length) images.push({ src: productImage(null), alt: product.name });
  // Same as the old site: WhatsApp opens with the product link (without the staff id) as the message.
  const enquiry = whatsappLink(absoluteUrl(productHref(variant.id)), await getWhatsAppNumber());
  const video = productVideo(variant.video) ?? productVideo(variant.video_link);
  const actionProps = { productId: product.id, variantId: variant.id, name: product.name, price: variant.price, mrp: variant.mrp, inStock: variant.in_stock, whatsappHref: enquiry };

  const tabs = [
    product.description ? { id: 'details', label: 'Description', content: <div className="prose-content max-w-none" dangerouslySetInnerHTML={{ __html: cleanHtml(product.description) }} /> } : null,
    variant.specifications ? { id: 'specs', label: 'Specifications', content: <div className="prose-content max-w-none" dangerouslySetInnerHTML={{ __html: cleanHtml(variant.specifications) }} /> } : null,
    variant.descriptions ? { id: 'more', label: 'More details', content: <div className="prose-content max-w-none" dangerouslySetInnerHTML={{ __html: cleanHtml(variant.descriptions) }} /> } : null,
  ].filter(Boolean) as { id: string; label: string; content: ReactNode }[];

  return (
    <>
      <JsonLd data={productJsonLd(p, reviews)} />
      <StaffRef staffId={parsed.staff} />

      <Container className="pt-4 md:pt-6">
        <Breadcrumbs items={[{ name: 'Home', path: '/' }, { name: 'Products', path: '/products' }, { name: product.name, path: productHref(variant.id) }]} />
      </Container>

      <Container className="grid gap-8 pt-4 pb-10 lg:grid-cols-2 lg:gap-12">
        <div className="lg:sticky lg:top-24 lg:z-20 lg:self-start">
          <ProductGallery images={images} badge={variant.discount >= 5 ? <Badge tone="discount">{variant.discount}% OFF</Badge> : null} />
        </div>

        <div>
          <div className="flex items-start justify-between gap-3">
            <h1 className="text-h3 font-bold leading-snug md:text-h2">{product.name}</h1>
            <div className="flex shrink-0 gap-2">
              <ShareButton name={product.name} price={formatINR(variant.price)} image={images[0]?.src} className="border border-slate-200" />
              <WishlistButton variantId={variant.id} name={product.name} className="shrink-0 border border-slate-200" />
            </div>
          </div>
          {variant.name && variant.name !== product.name ? <p className="mt-2 text-small text-slate-600">{variant.name}</p> : null}

          <div className="mt-5 rounded-2xl border border-slate-200 p-4 md:p-5">
            <PriceTag price={variant.price} mrp={variant.mrp} size="lg" showTaxNote />
            {product.advance_amount > 0 ? (
              <p className="mt-3 rounded-xl bg-primary-50 px-3 py-2 text-small text-primary-800">
                Book now by paying only <strong>{formatINR(product.advance_amount)}</strong> advance, rest on delivery.
              </p>
            ) : null}
            <p className="mt-3 text-small text-slate-600">
              {product.shipping_amt > 0 ? `Delivery charges: ${formatINR(product.shipping_amt)}` : 'Free delivery'}
              {product.shipping_duration ? ` · Delivered in about ${product.shipping_duration} days` : ''}
            </p>
            <p className={`mt-2 flex items-center gap-2 text-small font-semibold ${variant.in_stock ? 'text-emerald-700' : 'text-red-600'}`}>
              <Icon name={variant.in_stock ? 'check' : 'close'} size={18} strokeWidth={2.2} /> {variant.in_stock ? 'In stock, ready to ship' : 'Currently out of stock'}
            </p>
          </div>

          {p.variants.length > 1 ? (
            <div className="mt-5">
              <h2 className="text-small font-bold">Choose option</h2>
              <ul className="mt-2 flex flex-wrap gap-2">
                {p.variants.map((v) => (
                  <li key={v.id}>
                    <Link
                      href={productHref(v.id)}
                      aria-current={v.id === variant.id ? 'true' : undefined}
                      className={`block rounded-xl border px-3 py-2 text-small ${v.id === variant.id ? 'border-primary-700 bg-primary-50 font-semibold text-primary-800' : 'border-slate-300 hover:border-primary-600'}`}
                    >
                      {v.name} · {formatINR(v.price)}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {p.coupons.length ? (
            <div className="mt-5 rounded-2xl border border-dashed border-accent-400 bg-accent-50 p-4">
              <h2 className="text-small font-bold text-accent-800">Offers</h2>
              <ul className="mt-2 space-y-1 text-small text-slate-700">
                {p.coupons.slice(0, 3).map((c) => (
                  <li key={c.id}>
                    Use <strong>{c.coupan_code}</strong>: {c.coupan_type === 'fixed' ? formatINR(c.coupan_value) : `${c.coupan_value}%`} off on orders above {formatINR(c.minimum_amt)}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          <div className="mt-6">
            <ProductActions {...actionProps} />
          </div>
          {variant.pdf ? (
            <a href={asset('product/pdf', variant.pdf) ?? '#'} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex items-center gap-2 text-small font-semibold text-primary-700 hover:underline">
              <Icon name="file" size={18} /> Download product brochure (PDF)
            </a>
          ) : null}
          <div className="mt-6">
            <ServiceBadges />
          </div>
          {tabs.length > 1 ? <Tabs className="mt-8" items={tabs} /> : null}
          {tabs.length === 1 ? (
            <section aria-labelledby="details-heading" className="mt-8">
              <h2 id="details-heading" className="border-b border-slate-200 pb-3 text-h3 font-bold">{tabs[0].label}</h2>
              <div className="pt-5">{tabs[0].content}</div>
            </section>
          ) : null}
        </div>
      </Container>

      {video ? (
        <section aria-labelledby="watch-heading" className="bg-surface py-10 md:py-14">
          <Container className="max-w-4xl">
            {/* Same section as the old product page ("Know It All - Watch Know") */}
            <h2 id="watch-heading" className="text-center text-h2 font-bold md:text-h1">Know It All – Watch Now</h2>
            <div className="relative mt-6 aspect-video overflow-hidden rounded-2xl bg-ink shadow-card-hover md:mt-8">
              {video.type === 'youtube' ? (
                <iframe
                  src={video.src}
                  title={`${product.name} – video`}
                  loading="lazy"
                  allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; web-share"
                  allowFullScreen
                  className="absolute inset-0 h-full w-full"
                />
              ) : (
                <video src={video.src} controls preload="metadata" playsInline className="absolute inset-0 h-full w-full">
                  <track kind="captions" />
                </video>
              )}
            </div>
          </Container>
        </section>
      ) : null}

      <Container className="pb-10">
        <ProductReviews productId={product.id} productName={product.name} summary={reviews} />
      </Container>

      <ProductRail id="related-heading" title="You may also like" products={p.similar} />
      <StickyCtaBar {...actionProps} />
    </>
  );
}
