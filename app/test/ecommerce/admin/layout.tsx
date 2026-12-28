import { OpsShell } from '@/components/ecommerce/shared/OpsShell';
import { ecomPath } from '@/lib/ecommerce/paths';

const items = [
  { href: ecomPath('/admin'), label: 'Control tower', icon: 'dashboard' as const, group: 'Control' },
  { href: ecomPath('/admin/approvals'), label: 'Approvals', icon: 'approvals' as const, group: 'Control' },
  { href: ecomPath('/admin/products'), label: 'Catalogue', icon: 'products' as const, group: 'Catalogue' },
  { href: ecomPath('/admin/categories'), label: 'Categories', icon: 'categories' as const, group: 'Catalogue' },
  { href: ecomPath('/admin/sellers'), label: 'Sellers', icon: 'sellers' as const, group: 'Marketplace' },
  { href: ecomPath('/admin/orders'), label: 'Orders', icon: 'orders' as const, group: 'Marketplace' },
  { href: ecomPath('/admin/settlements'), label: 'Settlements', icon: 'settlements' as const, group: 'Money' },
  { href: ecomPath('/admin/settings'), label: 'Settings', icon: 'settings' as const, group: 'Control' },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <OpsShell title="Commerce Admin" role="Marketplace control" items={items}>
      <div className="fb-demo-bar mb-4 rounded-lg">Admin preview · approvals and settings stay in this browser only.</div>
      {children}
    </OpsShell>
  );
}
