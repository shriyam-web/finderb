import { StoreFooter } from '@/components/ecommerce/customer/StoreFooter';
import { StoreHeader } from '@/components/ecommerce/customer/StoreHeader';
import { StoreMobileBar } from '@/components/ecommerce/customer/StoreMobileBar';

export default function StoreLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <div className="fb-demo-bar">
        <strong>Store preview.</strong> Cart, checkout, Razorpay and orders on this site are demonstrations. No real payment is taken.
      </div>
      <StoreHeader />
      <div className="min-h-[70vh]">{children}</div>
      <StoreFooter />
      <StoreMobileBar />
    </>
  );
}
