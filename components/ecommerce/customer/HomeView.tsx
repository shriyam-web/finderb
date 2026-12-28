'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ProductCard } from '@/components/ecommerce/customer/ProductCard';
import { Price } from '@/components/ecommerce/shared/Price';
import {
  getCategories,
  getDefaultVariant,
  getProductById,
  getProductBySlug,
  getStoreProducts,
  productsByTag,
  searchProducts,
} from '@/lib/ecommerce/catalog';
import { formatInr } from '@/lib/ecommerce/format';
import { ecomPath } from '@/lib/ecommerce/paths';
import { useEcommerce } from '@/lib/ecommerce/store';

function Rail({ title, subtitle, products, href }: { title: string; subtitle: string; products: ReturnType<typeof getStoreProducts>; href?: string }) {
  if (!products.length) return null;
  return (
    <section className="fb-section">
      <div className="fb-wrap">
        <div className="fb-section-head">
          <div>
            <h2>{title}</h2>
            <p>{subtitle}</p>
          </div>
          {href ? (
            <Link className="fb-link" href={href}>
              See all
            </Link>
          ) : null}
        </div>
        <div className="fb-rail">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </div>
    </section>
  );
}

function GridSection({ title, subtitle, products, href }: { title: string; subtitle: string; products: ReturnType<typeof getStoreProducts>; href?: string }) {
  if (!products.length) return null;
  return (
    <section className="fb-section">
      <div className="fb-wrap">
        <div className="fb-section-head">
          <div>
            <h2>{title}</h2>
            <p>{subtitle}</p>
          </div>
          {href ? (
            <Link className="fb-link" href={href}>
              See all
            </Link>
          ) : null}
        </div>
        <div className="fb-grid">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </div>
    </section>
  );
}

export function HomeView() {
  const params = useSearchParams();
  const query = params.get('q') || '';
  const { recentlyViewed } = useEcommerce();
  const categories = getCategories();
  const results = query ? searchProducts(query) : [];
  const recent = recentlyViewed.map(getProductById).filter(Boolean);
  const spotlight = getProductBySlug('finderb-pure-a2-bilona-ghee-500ml');
  const deals = productsByTag('deal');
  const dealLead = deals[0];
  const dealSides = deals.slice(1, 3);

  if (query) {
    return (
      <section className="fb-section">
        <div className="fb-wrap">
          <div className="fb-section-head">
            <div>
              <h2>Results for “{query}”</h2>
              <p>{results.length} products across FinderB brands and verified sellers</p>
            </div>
          </div>
          <div className="fb-grid">
            {results.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      </section>
    );
  }

  return (
    <>
      <section className="fb-hero-bleed">
        <div className="fb-wrap">
          <div className="fb-hero">
            <div className="fb-hero-main">
              <Image
                src="https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=1800&q=80"
                alt="Fresh produce and pantry staples"
                fill
                sizes="(min-width: 768px) 70vw, 100vw"
                priority
              />
              <div className="fb-hero-copy">
                <div className="fb-kicker">Batch tested · Indian sellers</div>
                <h1>Everyday goods, from brands you can trace.</h1>
                <p>
                  Shop owned labels and verified Indian sellers in one cart. Lab reports, seller identity and delivery estimates stay visible before you pay.
                </p>
                <div className="mt-6 flex flex-wrap gap-2">
                  <Link href={ecomPath('/category/grocery-food')} className="fb-btn fb-btn-amber">
                    Shop grocery
                  </Link>
                  <Link href={ecomPath('/product/finderb-pure-a2-bilona-ghee-500ml')} className="fb-btn fb-btn-ghost">
                    View lab-tested ghee
                  </Link>
                </div>
              </div>
            </div>
            <div className="fb-hero-side">
              <Link href={ecomPath('/category/home-kitchen')} className="fb-hero-tile">
                <Image src="https://images.unsplash.com/photo-1556911220-e15b29be8c8f?auto=format&fit=crop&w=900&q=80" alt="Home and kitchen" fill sizes="30vw" />
                <span>
                  <strong className="fb-display block text-xl">Home & Kitchen</strong>
                  Cast iron, steel and daily cookware
                </span>
              </Link>
              <Link href={ecomPath('/category/fashion-lifestyle')} className="fb-hero-tile">
                <Image src="https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=900&q=80" alt="Fashion and lifestyle" fill sizes="30vw" />
                <span>
                  <strong className="fb-display block text-xl">Handloom edit</strong>
                  Kurtas, sarees and daily bags
                </span>
              </Link>
            </div>
          </div>

          {spotlight ? (
            <div className="fb-spotlight">
              <Image src={spotlight.images[0]} alt={spotlight.name} width={184} height={184} />
              <div>
                <div className="fb-brand-line">Today’s batch · {spotlight.brand}</div>
                <strong className="fb-display mt-1 block text-lg text-[#153551]">{spotlight.name}</strong>
                <Price mrp={getDefaultVariant(spotlight).mrp} price={getDefaultVariant(spotlight).price} />
              </div>
              <Link href={ecomPath(`/product/${spotlight.slug}`)} className="fb-btn fb-btn-primary">
                Open product
              </Link>
            </div>
          ) : null}
        </div>
      </section>

      <section className="fb-section">
        <div className="fb-wrap">
          <div className="fb-section-head">
            <div>
              <h2>Shop by category</h2>
              <p>Six departments, each with its own filters and sellers.</p>
            </div>
          </div>
          <div className="fb-cat-grid">
            {categories.map((category) => (
              <Link key={category.slug} href={ecomPath(`/category/${category.slug}`)} className="fb-cat-card">
                <Image src={category.image} alt={category.name} width={480} height={420} />
                <div>
                  <strong>{category.name}</strong>
                  <span>{category.subcategories.length} aisles</span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {dealLead ? (
        <section className="fb-section">
          <div className="fb-wrap">
            <div className="fb-section-head">
              <div>
                <h2>Deals that move today</h2>
                <p>Current markdowns. Prices are demo catalogue values.</p>
              </div>
            </div>
            <div className="fb-deal-mosaic">
              <Link href={ecomPath(`/product/${dealLead.slug}`)} className="fb-deal-hero">
                <Image src={dealLead.images[0]} alt={dealLead.name} fill sizes="(min-width: 768px) 55vw, 100vw" />
                <span>
                  <em className="fb-kicker not-italic">Deal of the day</em>
                  <strong className="fb-display mt-3 block text-3xl">{dealLead.name}</strong>
                  <span className="mt-2 text-sm text-white/80">{dealLead.shortDescription}</span>
                  <strong className="mt-3 block text-xl">{formatInr(getDefaultVariant(dealLead).price)}</strong>
                </span>
              </Link>
              <div className="fb-deal-side">
                {dealSides.map((product) => (
                  <Link key={product.id} href={ecomPath(`/product/${product.slug}`)}>
                    <Image src={product.images[0]} alt={product.name} fill sizes="(min-width: 768px) 30vw, 100vw" />
                    <span>
                      <strong className="fb-display block text-xl">{product.name}</strong>
                      <span className="mt-1 text-sm text-white/80">{product.shortDescription}</span>
                      <strong className="mt-2 block">{formatInr(getDefaultVariant(product).price)}</strong>
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </section>
      ) : null}

      <GridSection title="Best sellers" subtitle="Repeat purchases across owned labels and partner sellers." products={productsByTag('bestseller')} href={ecomPath('/category/grocery-food')} />
      <Rail title="Trending now" subtitle="What shoppers are opening this week." products={productsByTag('trending')} />
      <GridSection
        title="Owned brands"
        subtitle="Pure, Home and Care — packed and listed in-house."
        products={productsByTag('finderb')}
        href={ecomPath('/category/grocery-food')}
      />
      <GridSection
        title="From verified sellers"
        subtitle="Independent manufacturers with KYC complete."
        products={getStoreProducts().filter((product) => !product.ownedByFinderB)}
      />
      <Rail title="Recommended for you" subtitle="A quieter edit based on pantry, care and home." products={productsByTag('recommended')} />
      {recent.length ? (
        <Rail title="Recently viewed" subtitle="Pick up where you left off." products={recent as ReturnType<typeof getStoreProducts>} />
      ) : null}

      <section className="fb-section">
        <div className="fb-wrap fb-trust">
          <div>
            <strong className="fb-display block text-lg">One cart, many sellers</strong>
            <p className="mt-1 text-sm text-white/75">A parent order splits into seller-wise suborders after checkout.</p>
          </div>
          <div>
            <strong className="fb-display block text-lg">Lab reports on food packs</strong>
            <p className="mt-1 text-sm text-white/75">Batch codes open sample test results in this preview.</p>
          </div>
          <div>
            <strong className="fb-display block text-lg">Clear seller identity</strong>
            <p className="mt-1 text-sm text-white/75">Every card shows whether the item is owned or third-party.</p>
          </div>
        </div>
      </section>
    </>
  );
}
