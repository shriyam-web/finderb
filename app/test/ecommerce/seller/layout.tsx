import { OpsShell } from '@/components/ecommerce/shared/OpsShell';
import { ecomPath } from '@/lib/ecommerce/paths';

const items = [
  { href: ecomPath('/seller'), label: 'Dashboard', icon: 'dashboard' as const, group: 'Operate' },
  { href: ecomPath('/seller/orders'), label: 'Orders', icon: 'orders' as const, group: 'Operate' },
  { href: ecomPath('/seller/products'), label: 'Products', icon: 'products' as const, group: 'Catalogue' },
  { href: ecomPath('/seller/inventory'), label: 'Inventory', icon: 'inventory' as const, group: 'Catalogue' },
  { href: ecomPath('/seller/products/add'), label: 'Add product', icon: 'add' as const, group: 'Catalogue' },
  { href: ecomPath('/seller/earnings'), label: 'Earnings', icon: 'earnings' as const, group: 'Money' },
];

export default function SellerLayout({ children }: { children: React.ReactNode }) {
  return (
    <OpsShell title="Seller Portal" role="Malabar Spice Co." items={items}>
      <div className="fb-demo-bar mb-4 rounded-lg">Seller preview · figures and actions are demo only.</div>
      {children}
    </OpsShell>
  );
}
