'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { ProductCard } from '@/components/ecommerce/customer/ProductCard';
import { brandsForCategory, getCategory, productsByCategory, searchProducts } from '@/lib/ecommerce/catalog';
import { ecomPath } from '@/lib/ecommerce/paths';
import { getDefaultVariant, productStock } from '@/lib/ecommerce/catalog';

export function CategoryView({ slug }: { slug: string }) {
  const category = getCategory(slug);
  const params = useSearchParams();
  const router = useRouter();
  const query = params.get('q') || '';
  const aisleParam = params.get('aisle') || 'all';
  const validAisle =
    aisleParam !== 'all' && category?.subcategories.some((item) => item.slug === aisleParam) ? aisleParam : 'all';
  const [sort, setSort] = useState('relevance');
  const [maxPrice, setMaxPrice] = useState(5000);
  const [brand, setBrand] = useState('all');
  const [stockOnly, setStockOnly] = useState(false);
  const [minRating, setMinRating] = useState(0);
  const sub = validAisle;
  const [view, setView] = useState<'grid' | 'list'>('grid');

  const setSub = (next: string) => {
    const nextParams = new URLSearchParams(params.toString());
    if (next === 'all') nextParams.delete('aisle');
    else nextParams.set('aisle', next);
    const qs = nextParams.toString();
    router.replace(qs ? `${ecomPath(`/category/${slug}`)}?${qs}` : ecomPath(`/category/${slug}`), { scroll: false });
  };

  const products = useMemo(() => {
    let list = query ? searchProducts(query) : productsByCategory(slug);
    if (sub !== 'all') list = list.filter((product) => product.subcategorySlug === sub);
    if (brand !== 'all') list = list.filter((product) => product.brand === brand);
    if (stockOnly) list = list.filter((product) => productStock(product) !== 'out_of_stock');
    if (minRating) list = list.filter((product) => product.rating >= minRating);
    list = list.filter((product) => getDefaultVariant(product).price <= maxPrice);
    if (sort === 'price-asc') list = [...list].sort((a, b) => getDefaultVariant(a).price - getDefaultVariant(b).price);
    if (sort === 'price-desc') list = [...list].sort((a, b) => getDefaultVariant(b).price - getDefaultVariant(a).price);
    if (sort === 'rating') list = [...list].sort((a, b) => b.rating - a.rating);
    return list;
  }, [brand, maxPrice, minRating, query, slug, sort, stockOnly, sub]);

  if (!category && !query) {
    return (
      <div className="fb-wrap py-16">
        <h1 className="fb-display text-2xl">Category not found</h1>
        <Link href={ecomPath()} className="fb-link mt-3 inline-block">
          Back to Store
        </Link>
      </div>
    );
  }

  const brands = brandsForCategory(category?.slug);

  return (
    <div className="fb-wrap py-6">
      <div className="mb-4 text-[12px] text-[#6d675f]">
        <Link href={ecomPath()}>Store</Link> / {category?.name || 'Search'}
      </div>
      {category ? (
        <>
          <div className="fb-cat-banner">
            <Image src={category.image} alt={category.name} fill sizes="100vw" />
            <div>
              <h1 className="fb-display text-[36px] text-white">{category.name}</h1>
              <p className="mt-2 max-w-2xl text-sm text-white/80">{category.description}</p>
              <p className="mt-2 text-sm text-white/70">{products.length} products</p>
            </div>
          </div>
          <div className="fb-aisle-row">
            <button type="button" className="fb-chip" aria-pressed={sub === 'all'} onClick={() => setSub('all')}>
              All aisles
            </button>
            {category.subcategories.map((item) => (
              <button key={item.slug} type="button" className="fb-chip" aria-pressed={sub === item.slug} onClick={() => setSub(item.slug)}>
                {item.name}
              </button>
            ))}
          </div>
        </>
      ) : (
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="fb-display text-[28px] text-[#153551]">Search results</h1>
          </div>
          <div className="text-sm text-[#6d675f]">{products.length} products</div>
        </div>
      )}

      <div className="fb-listing">
        <aside className="fb-filters fb-panel h-fit">
          <h2 className="mb-3 text-sm font-semibold">Filters</h2>
          <label className="mb-3 block text-xs font-semibold text-[#6d675f]">
            Price up to ₹{maxPrice}
            <input className="mt-2 w-full" type="range" min={100} max={5000} step={50} value={maxPrice} onChange={(e) => setMaxPrice(Number(e.target.value))} />
          </label>
          <label className="mb-3 block text-xs font-semibold text-[#6d675f]">
            Brand
            <select className="mt-1 w-full rounded-lg border border-[#ddd6c8] bg-white p-2 text-sm" value={brand} onChange={(e) => setBrand(e.target.value)}>
              <option value="all">All brands</option>
              {brands.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
          </label>
          {category ? (
            <label className="mb-3 block text-xs font-semibold text-[#6d675f]">
              Aisle
              <select className="mt-1 w-full rounded-lg border border-[#ddd6c8] bg-white p-2 text-sm" value={sub} onChange={(e) => setSub(e.target.value)}>
                <option value="all">All</option>
                {category.subcategories.map((item) => (
                  <option key={item.slug} value={item.slug}>
                    {item.name}
                  </option>
                ))}
              </select>
            </label>
          ) : null}
          <label className="mb-3 flex items-center gap-2 text-sm">
            <input type="checkbox" checked={stockOnly} onChange={(e) => setStockOnly(e.target.checked)} />
            In stock only
          </label>
          <label className="block text-xs font-semibold text-[#6d675f]">
            Minimum rating
            <select className="mt-1 w-full rounded-lg border border-[#ddd6c8] bg-white p-2 text-sm" value={minRating} onChange={(e) => setMinRating(Number(e.target.value))}>
              <option value={0}>Any</option>
              <option value={4}>4+</option>
              <option value={4.5}>4.5+</option>
            </select>
          </label>
        </aside>

        <div>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <select className="rounded-lg border border-[#ddd6c8] bg-white px-3 py-2 text-sm" value={sort} onChange={(e) => setSort(e.target.value)}>
              <option value="relevance">Relevance</option>
              <option value="price-asc">Price: low to high</option>
              <option value="price-desc">Price: high to low</option>
              <option value="rating">Rating</option>
            </select>
            <div className="flex gap-2">
              <button type="button" className="fb-btn fb-btn-ghost" onClick={() => setView('grid')}>
                Grid
              </button>
              <button type="button" className="fb-btn fb-btn-ghost" onClick={() => setView('list')}>
                List
              </button>
            </div>
          </div>
          <div className={view === 'grid' ? 'fb-grid' : 'grid gap-3'}>
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
