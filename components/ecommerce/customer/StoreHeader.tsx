'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { FormEvent, useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  CookingPot,
  Cpu,
  Heart,
  HeartPulse,
  MapPin,
  Search,
  Shirt,
  ShoppingBag,
  ShoppingBasket,
  Sparkles,
  User,
  type LucideIcon,
} from 'lucide-react';
import { StoreLogo } from '@/components/ecommerce/shared/StoreLogo';
import { getCategories, lookupPincode } from '@/lib/ecommerce/catalog';
import { ecomPath } from '@/lib/ecommerce/paths';
import { useEcommerce } from '@/lib/ecommerce/store';

export function StoreHeader() {
  const router = useRouter();
  const pathname = usePathname();
  const { cartCount, wishlist, pincode, setPincode } = useEcommerce();
  const [query, setQuery] = useState('');
  const [pinOpen, setPinOpen] = useState(false);
  const [pinDraft, setPinDraft] = useState(pincode);
  const [openSlug, setOpenSlug] = useState<string | null>(null);
  const navRef = useRef<HTMLElement>(null);
  const closeTimer = useRef<number | null>(null);
  const estimate = lookupPincode(pincode);
  const categories = getCategories();
  const openCategory = categories.find((category) => category.slug === openSlug) || null;
  const categoryIcons: Record<string, LucideIcon> = {
    'grocery-food': ShoppingBasket,
    'personal-care': Sparkles,
    'home-kitchen': CookingPot,
    electronics: Cpu,
    'fashion-lifestyle': Shirt,
    'health-wellness': HeartPulse,
  };

  const clearCloseTimer = () => {
    if (closeTimer.current) {
      window.clearTimeout(closeTimer.current);
      closeTimer.current = null;
    }
  };

  const canHover = () => window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  const openMenu = (slug: string) => {
    if (!canHover()) return;
    clearCloseTimer();
    setOpenSlug(slug);
  };

  const scheduleClose = () => {
    if (!canHover()) return;
    clearCloseTimer();
    closeTimer.current = window.setTimeout(() => setOpenSlug(null), 140);
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpenSlug(null);
    };
    const onPointer = (event: MouseEvent) => {
      if (!navRef.current?.contains(event.target as Node)) setOpenSlug(null);
    };
    window.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onPointer);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onPointer);
      clearCloseTimer();
    };
  }, []);

  const onSearch = (event: FormEvent) => {
    event.preventDefault();
    const q = query.trim();
    router.push(q ? `${ecomPath()}?q=${encodeURIComponent(q)}` : ecomPath());
  };

  return (
    <header className="fb-header">
      <div className="fb-offer-strip">
        <span>Free delivery above ₹499</span>
        <span>Lab-tested food packs</span>
        <span>Easy 7-day returns</span>
        <span>COD on eligible pincodes</span>
        <span>Use FBSTORE100 at checkout</span>
      </div>
      <div className="fb-wrap">
        <div className="fb-header-main">
          <Link href={ecomPath()} className="fb-brand" aria-label="Store home">
            <StoreLogo size={46} />
            <span className="fb-brand-name">Store</span>
          </Link>

          <button type="button" className="fb-pin" onClick={() => setPinOpen((open) => !open)}>
            <MapPin size={15} />
            <span>
              Deliver to
              <strong className="block text-[12px]">{estimate ? `${estimate.city} ${pincode}` : pincode}</strong>
            </span>
          </button>

          <form className="fb-search" onSubmit={onSearch}>
            <Search size={16} className="text-[#6d675f]" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search atta, earbuds, kurtas, ghee…"
              aria-label="Search products"
            />
            <button type="submit" className="fb-search-go">
              Search
            </button>
          </form>

          <div className="fb-header-actions">
            <Link href={ecomPath('/account')} className="fb-head-link" aria-label="Account">
              <User size={18} />
              <span>Account</span>
            </Link>
            <Link href={ecomPath('/wishlist')} className="fb-head-link" aria-label="Wishlist">
              <Heart size={18} />
              {wishlist.length ? <span className="fb-count">{wishlist.length}</span> : null}
              <span>Wishlist</span>
            </Link>
            <Link href={ecomPath('/cart')} className="fb-head-link fb-head-cart" aria-label="Cart">
              <ShoppingBag size={18} />
              {cartCount ? <span className="fb-count">{cartCount}</span> : null}
              <span>Cart</span>
            </Link>
          </div>
        </div>

        {pinOpen ? (
          <form
            className="mb-3 flex gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              setPincode(pinDraft.replace(/\D/g, '').slice(0, 6));
              setPinOpen(false);
            }}
          >
            <input
              className="fb-search flex-1"
              value={pinDraft}
              onChange={(event) => setPinDraft(event.target.value)}
              placeholder="Enter 6-digit pincode"
              inputMode="numeric"
            />
            <button className="fb-btn fb-btn-primary" type="submit">
              Update
            </button>
          </form>
        ) : null}
      </div>

      <div className="fb-cats-bar">
        <div className="fb-wrap">
          <nav aria-label="Store categories" ref={navRef}>
            <div className="fb-cats">
            {categories.map((category) => {
              const Icon = categoryIcons[category.slug] || ShoppingBag;
              const href = ecomPath(`/category/${category.slug}`);
              const active = pathname === href || pathname.startsWith(`${href}/`);
              const open = openSlug === category.slug;
              return (
                <div
                  key={category.slug}
                  className={`fb-cat-item${open ? ' is-open' : ''}${active ? ' is-active' : ''}`}
                  data-cat={category.slug}
                  onMouseEnter={() => openMenu(category.slug)}
                  onMouseLeave={scheduleClose}
                >
                  <Link href={href} aria-current={active ? 'page' : undefined} onClick={() => setOpenSlug(null)}>
                    <span className="fb-cat-ico" aria-hidden="true">
                      <Icon size={14} strokeWidth={2.2} />
                    </span>
                    {category.name}
                  </Link>
                  <button
                    type="button"
                    className="fb-cat-caret"
                    aria-expanded={open}
                    aria-haspopup="true"
                    aria-controls={`fb-cat-menu-${category.slug}`}
                    aria-label={`${category.name} aisles`}
                    onClick={() => {
                      clearCloseTimer();
                      setOpenSlug((current) => (current === category.slug ? null : category.slug));
                    }}
                  >
                    <ChevronDown size={14} />
                  </button>
                  <div className="fb-cat-menu" id={`fb-cat-menu-${category.slug}`} role="menu">
                    <Link href={href} role="menuitem" onClick={() => setOpenSlug(null)}>
                      All {category.name}
                    </Link>
                    {category.subcategories.map((item) => (
                      <Link key={item.slug} href={`${href}?aisle=${item.slug}`} role="menuitem" onClick={() => setOpenSlug(null)}>
                        {item.name}
                      </Link>
                    ))}
                  </div>
                </div>
              );
            })}
            </div>
            {openCategory ? (
              <div className="fb-cat-sheet" role="menu" aria-label={`${openCategory.name} aisles`}>
                <Link href={ecomPath(`/category/${openCategory.slug}`)} role="menuitem" onClick={() => setOpenSlug(null)}>
                  All {openCategory.name}
                </Link>
                {openCategory.subcategories.map((item) => (
                  <Link
                    key={item.slug}
                    href={`${ecomPath(`/category/${openCategory.slug}`)}?aisle=${item.slug}`}
                    role="menuitem"
                    onClick={() => setOpenSlug(null)}
                  >
                    {item.name}
                  </Link>
                ))}
              </div>
            ) : null}
          </nav>
        </div>
      </div>
    </header>
  );
}
