/**
 * Phase 1 preview mount. When Store moves into production routes,
 * change this constant and the app folder together.
 */
export const ECOM_BASE = '/test/ecommerce';

export function ecomPath(path = ''): string {
  if (!path || path === '/') return ECOM_BASE;
  return `${ECOM_BASE}${path.startsWith('/') ? path : `/${path}`}`;
}

export function isEcommercePath(pathname: string | null | undefined): boolean {
  if (!pathname) return false;
  return pathname === ECOM_BASE || pathname.startsWith(`${ECOM_BASE}/`);
}
