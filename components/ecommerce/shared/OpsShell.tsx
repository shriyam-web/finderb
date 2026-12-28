'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import {
  Boxes,
  ClipboardCheck,
  LayoutDashboard,
  Menu,
  Package,
  Plus,
  Settings,
  ShoppingBag,
  Tags,
  Users,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import { StoreLogo } from '@/components/ecommerce/shared/StoreLogo';
import { ecomPath } from '@/lib/ecommerce/paths';

const icons = {
  dashboard: LayoutDashboard,
  orders: ShoppingBag,
  products: Package,
  inventory: Boxes,
  add: Plus,
  earnings: Wallet,
  approvals: ClipboardCheck,
  categories: Tags,
  sellers: Users,
  settlements: Wallet,
  settings: Settings,
} as const;

export type OpsNavItem = {
  href: string;
  label: string;
  icon: keyof typeof icons;
  group: string;
};

export function OpsShell({
  title,
  role,
  items,
  children,
}: {
  title: string;
  role: string;
  items: OpsNavItem[];
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const groups = Array.from(new Set(items.map((item) => item.group)));
  const activeHref = items
    .filter((item) => pathname === item.href || pathname.startsWith(`${item.href}/`))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;

  return (
    <div className="fb-ops">
      <aside className={`fb-ops-side ${open ? 'block' : 'hidden'} md:block`}>
        <Link href={ecomPath()} className="fb-ops-brand" aria-label="Store home">
          <StoreLogo size={32} />
          <strong className="fb-display text-lg">Store</strong>
        </Link>
        <div className="fb-ops-role">{role}</div>
        <nav className="grid gap-1">
          {groups.map((group) => (
            <div key={group}>
              <div className="fb-ops-group">{group}</div>
              {items
                .filter((item) => item.group === group)
                .map((item) => {
                  const Icon: LucideIcon = icons[item.icon];
                  return (
                    <Link key={item.href} href={item.href} aria-current={activeHref === item.href ? 'page' : undefined} onClick={() => setOpen(false)}>
                      <Icon size={16} />
                      {item.label}
                    </Link>
                  );
                })}
            </div>
          ))}
        </nav>
        <div className="mt-6 grid gap-1 text-xs">
          <Link href={ecomPath()}>Customer store</Link>
          <Link href="/">FinderB home</Link>
        </div>
      </aside>
      <div className="fb-ops-main">
        <div className="fb-ops-top">
          <div>
            <strong>{title}</strong>
            <p className="m-0 text-xs text-[#6d675f]">Preview controls stay in this browser. No live catalogue writes.</p>
          </div>
          <div className="flex items-center gap-2">
            <span className="fb-ops-live">Preview live</span>
            <Link href={ecomPath()} className="fb-btn fb-btn-ghost">
              Open storefront
            </Link>
          </div>
        </div>
        <div className="flex items-center justify-between border-b border-[#e6e0d4] bg-white px-4 py-3 md:hidden">
          <Link href={ecomPath()} className="fb-ops-mobile-brand" aria-label="Store home">
            <StoreLogo size={28} />
            <strong>{title}</strong>
          </Link>
          <button type="button" onClick={() => setOpen((value) => !value)} aria-label="Open menu">
            <Menu size={18} />
          </button>
        </div>
        <div className="fb-ops-body">{children}</div>
      </div>
    </div>
  );
}
