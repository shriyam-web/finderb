'use client';

import Image from 'next/image';
import { FormEvent, Suspense, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { getCategories, getProductById } from '@/lib/ecommerce/catalog';

function ProductForm() {
  const params = useSearchParams();
  const editing = getProductById(params.get('edit') || '');
  const categories = getCategories();
  const [preview, setPreview] = useState<string | null>(editing?.images[0] ?? null);
  const [saved, setSaved] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [variants, setVariants] = useState(
    editing?.variants.map((variant) => ({ label: variant.label, sku: variant.sku, mrp: variant.mrp, price: variant.price, stock: variant.stock })) ?? [
      { label: 'Default', sku: '', mrp: 0, price: 0, stock: 0 },
    ]
  );

  const title = editing ? 'Edit product' : 'Add product';
  const categoryOptions = useMemo(() => categories, [categories]);

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const nextErrors: string[] = [];
    if (!String(data.get('name') || '').trim()) nextErrors.push('Product name is required.');
    if (!String(data.get('brand') || '').trim()) nextErrors.push('Brand is required.');
    if (!variants[0]?.sku) nextErrors.push('At least one SKU is required.');
    if (variants.some((variant) => Number(variant.price) <= 0)) nextErrors.push('Each variant needs a selling price.');
    setErrors(nextErrors);
    setSaved(nextErrors.length === 0);
  };

  return (
    <form className="grid gap-4 fb-ops-form" onSubmit={onSubmit}>
      <div className="fb-ops-head">
        <div>
          <h1 className="fb-display">{title}</h1>
          <p>New listings stay in pending until commerce admin approves them.</p>
        </div>
      </div>
      {saved ? <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800">Demo save complete. Nothing was written to a database.</p> : null}
      {errors.length ? (
        <ul className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-800">
          {errors.map((error) => (
            <li key={error}>{error}</li>
          ))}
        </ul>
      ) : null}

      <div className="grid gap-4 xl:grid-cols-[1.3fr_0.7fr]">
        <section className="fb-panel grid gap-3">
          <h2 className="text-sm font-semibold">Basic information</h2>
          <label>
            Product name
            <input name="name" defaultValue={editing?.name} placeholder="Product name" className="fb-search" />
          </label>
          <label>
            Brand
            <input name="brand" defaultValue={editing?.brand} placeholder="Brand" className="fb-search" />
          </label>
          <label>
            Category
            <select name="category" defaultValue={editing?.categorySlug} className="rounded-lg border border-[#ddd6c8] bg-white p-2 text-sm">
              {categoryOptions.map((category) => (
                <option key={category.slug} value={category.slug}>
                  {category.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Description
            <textarea name="description" defaultValue={editing?.description} placeholder="Description" className="min-h-28 rounded-lg border border-[#ddd6c8] p-3 text-sm" />
          </label>
        </section>

        <section className="fb-panel">
          <h2 className="text-sm font-semibold">Product images</h2>
          <p className="mt-1 text-xs text-[#6d675f]">Local preview only. Files are not uploaded.</p>
          <input
            className="mt-3 text-sm"
            type="file"
            accept="image/*"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) setPreview(URL.createObjectURL(file));
            }}
          />
          {preview ? <Image src={preview} alt="Preview" width={160} height={160} unoptimized className="mt-3 h-40 w-40 rounded-lg object-cover" /> : null}
          <ul className="mt-4 grid gap-2 text-sm text-[#6d675f]">
            <li>Admin reviews title, images and price before the listing goes live.</li>
            <li>Food items need FSSAI and batch details.</li>
            <li>Each variant needs its own SKU and stock.</li>
          </ul>
        </section>
      </div>

      <section className="fb-panel grid gap-3">
        <h2 className="text-sm font-semibold">Variants, pricing and inventory</h2>
        {variants.map((variant, index) => (
          <div key={index} className="grid gap-2 md:grid-cols-5">
            <input className="fb-search" value={variant.label} onChange={(e) => setVariants((rows) => rows.map((row, i) => (i === index ? { ...row, label: e.target.value } : row)))} placeholder="Variant" />
            <input className="fb-search" value={variant.sku} onChange={(e) => setVariants((rows) => rows.map((row, i) => (i === index ? { ...row, sku: e.target.value } : row)))} placeholder="SKU" />
            <input className="fb-search" type="number" value={variant.mrp} onChange={(e) => setVariants((rows) => rows.map((row, i) => (i === index ? { ...row, mrp: Number(e.target.value) } : row)))} placeholder="MRP" />
            <input className="fb-search" type="number" value={variant.price} onChange={(e) => setVariants((rows) => rows.map((row, i) => (i === index ? { ...row, price: Number(e.target.value) } : row)))} placeholder="Price" />
            <input className="fb-search" type="number" value={variant.stock} onChange={(e) => setVariants((rows) => rows.map((row, i) => (i === index ? { ...row, stock: Number(e.target.value) } : row)))} placeholder="Stock" />
          </div>
        ))}
        <button type="button" className="fb-btn fb-btn-ghost w-fit" onClick={() => setVariants((rows) => [...rows, { label: '', sku: '', mrp: 0, price: 0, stock: 0 }])}>
          Add variant
        </button>
      </section>

      <section className="fb-panel grid gap-3 md:grid-cols-3">
        <h2 className="text-sm font-semibold md:col-span-3">Shipping and food compliance</h2>
        <label>
          Packed weight
          <input name="weight" placeholder="Packed weight" className="fb-search" />
        </label>
        <label>
          FSSAI, if food
          <input name="fssai" placeholder="FSSAI number" className="fb-search" />
        </label>
        <label>
          Batch code, if food
          <input name="batch" placeholder="Batch code" className="fb-search" />
        </label>
      </section>

      <button className="fb-btn fb-btn-primary w-fit" type="submit">
        Save demo product
      </button>
    </form>
  );
}

export default function AddProductPage() {
  return (
    <Suspense fallback={<p>Loading form…</p>}>
      <ProductForm />
    </Suspense>
  );
}
