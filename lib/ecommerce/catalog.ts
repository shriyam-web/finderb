import { ecommerceCategories } from '@/data/ecommerce/categories';
import { ecommerceProducts } from '@/data/ecommerce/products';
import { ecommerceSellers } from '@/data/ecommerce/sellers';
import { pincodeDirectory } from '@/data/ecommerce/account';
import type { EcommerceProduct, ProductVariant, StockStatus } from '@/lib/ecommerce/types';

export function getCategories() {
  return ecommerceCategories.filter((category) => category.enabled);
}

export function getCategory(slug: string) {
  return ecommerceCategories.find((category) => category.slug === slug) ?? null;
}

export function getSellers() {
  return ecommerceSellers;
}

export function getSeller(id: string) {
  return ecommerceSellers.find((seller) => seller.id === id || seller.slug === id) ?? null;
}

export function getStoreProducts() {
  return ecommerceProducts.filter((product) => product.status === 'active');
}

export function getAllProducts() {
  return ecommerceProducts;
}

export function getProductBySlug(slug: string) {
  return ecommerceProducts.find((product) => product.slug === slug) ?? null;
}

export function getProductById(id: string) {
  return ecommerceProducts.find((product) => product.id === id) ?? null;
}

export function getDefaultVariant(product: EcommerceProduct): ProductVariant {
  return product.variants.find((variant) => variant.stock > 0) ?? product.variants[0];
}

export function getVariant(product: EcommerceProduct, variantId: string) {
  return product.variants.find((variant) => variant.id === variantId) ?? getDefaultVariant(product);
}

export function productStock(product: EcommerceProduct): StockStatus {
  const stock = product.variants.reduce((sum, variant) => sum + variant.stock, 0);
  if (stock <= 0) return 'out_of_stock';
  if (stock <= 8) return 'low_stock';
  return 'in_stock';
}

export function productsByTag(tag: string) {
  return getStoreProducts().filter((product) => product.tags.includes(tag));
}

export function productsByCategory(slug: string) {
  return getStoreProducts().filter((product) => product.categorySlug === slug);
}

export function relatedProducts(product: EcommerceProduct, limit = 8) {
  return getStoreProducts()
    .filter((item) => item.id !== product.id && item.categorySlug === product.categorySlug)
    .slice(0, limit);
}

export function searchProducts(query: string) {
  const q = query.trim().toLowerCase();
  if (!q) return getStoreProducts();
  return getStoreProducts().filter((product) => {
    const seller = getSeller(product.sellerId);
    return [product.name, product.brand, product.shortDescription, seller?.name, product.categorySlug]
      .filter(Boolean)
      .some((value) => String(value).toLowerCase().includes(q));
  });
}

export function lookupPincode(pincode: string) {
  const clean = pincode.replace(/\D/g, '').slice(0, 6);
  if (clean.length !== 6) return null;
  return (
    pincodeDirectory[clean] ?? {
      city: 'India',
      eta: '3–5 days',
      cod: true,
    }
  );
}

export function brandsForCategory(slug?: string) {
  const list = slug ? productsByCategory(slug) : getStoreProducts();
  return Array.from(new Set(list.map((product) => product.brand))).sort();
}
