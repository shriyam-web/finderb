'use client';

import { useState } from 'react';
import { ecommerceCategories } from '@/data/ecommerce/categories';
import { getAllProducts } from '@/lib/ecommerce/catalog';

export default function AdminCategoriesPage() {
  const [rows, setRows] = useState(ecommerceCategories);
  const [name, setName] = useState('');
  const products = getAllProducts();

  return (
    <div>
      <div className="fb-ops-head">
        <div>
          <h1 className="fb-display">Category control</h1>
          <p>Departments, aisles and variant attributes used by owned brands and partner sellers.</p>
        </div>
      </div>
      <div className="fb-ops-kpis">
        <div className="fb-metric">
          <span>Departments</span>
          <strong>{rows.length}</strong>
        </div>
        <div className="fb-metric">
          <span>Live on store</span>
          <strong>{rows.filter((row) => row.enabled).length}</strong>
        </div>
        <div className="fb-metric">
          <span>Aisles</span>
          <strong>{rows.reduce((sum, row) => sum + row.subcategories.length, 0)}</strong>
        </div>
        <div className="fb-metric">
          <span>Catalogue items</span>
          <strong>{products.length}</strong>
        </div>
      </div>
      <form
        className="flex flex-wrap gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          if (!name.trim()) return;
          setRows((current) => [
            ...current,
            {
              slug: name.toLowerCase().replace(/\s+/g, '-'),
              name,
              description: 'Added in the admin preview.',
              image: current[0].image,
              accent: '#215481',
              enabled: true,
              subcategories: [],
              attributes: [],
            },
          ]);
          setName('');
        }}
      >
        <input className="fb-search min-w-[220px]" value={name} onChange={(e) => setName(e.target.value)} placeholder="New category name" />
        <button className="fb-btn fb-btn-primary" type="submit">
          Add category
        </button>
      </form>
      <div className="mt-4 grid gap-3">
        {rows.map((category) => {
          const count = products.filter((product) => product.categorySlug === category.slug).length;
          const owned = products.filter((product) => product.categorySlug === category.slug && product.ownedByFinderB).length;
          return (
            <article key={category.slug} className="fb-panel">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="font-semibold text-[#153551]">{category.name}</h2>
                  <p className="text-sm text-[#6d675f]">{category.description}</p>
                  <p className="mt-2 text-sm">
                    {count} listings · {owned} owned · {count - owned} partner
                  </p>
                </div>
                <button
                  type="button"
                  className="fb-btn fb-btn-ghost"
                  onClick={() => setRows((current) => current.map((row) => (row.slug === category.slug ? { ...row, enabled: !row.enabled } : row)))}
                >
                  {category.enabled ? 'Disable' : 'Enable'}
                </button>
              </div>
              <p className="mt-3 text-xs font-semibold text-[#6d675f]">Subcategories</p>
              <p className="text-sm">{category.subcategories.map((item) => item.name).join(', ') || 'None yet'}</p>
              <p className="mt-3 text-xs font-semibold text-[#6d675f]">Attributes</p>
              <p className="text-sm">{category.attributes.map((item) => `${item.name}${item.variant ? ' (variant)' : ''}`).join(', ') || 'None yet'}</p>
            </article>
          );
        })}
      </div>
    </div>
  );
}
