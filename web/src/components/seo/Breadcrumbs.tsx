import Link from 'next/link';
import { Icon } from '@/components/icons/Icon';
import { JsonLd } from '@/components/seo/JsonLd';
import { breadcrumbJsonLd, type BreadcrumbItem } from '@/lib/structured-data';

/** Visible breadcrumb trail + matching BreadcrumbList JSON-LD. The last item is the current page. */
export function Breadcrumbs({ items }: { items: BreadcrumbItem[] }) {
  return (
    <>
      <nav aria-label="Breadcrumb" className="text-caption text-slate-500 md:text-small">
        <ol className="flex flex-wrap items-center gap-1">
          {items.map((item, index) => {
            const isLast = index === items.length - 1;
            return (
              <li key={item.path} className="flex min-w-0 items-center gap-1">
                {isLast ? (
                  <span aria-current="page" className="truncate font-medium text-slate-700">
                    {item.name}
                  </span>
                ) : (
                  <>
                    <Link href={item.path} className="hover:text-primary-700 hover:underline">
                      {item.name}
                    </Link>
                    <Icon name="chevron-right" size={14} className="text-slate-400" />
                  </>
                )}
              </li>
            );
          })}
        </ol>
      </nav>
      <JsonLd data={breadcrumbJsonLd(items)} />
    </>
  );
}
