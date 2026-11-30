import { useEffect } from 'react';
import { useRouter, type Href } from 'expo-router';
import { BusinessSplash } from '../components/console/BusinessSplash';
import { beginConsoleSplash } from '../components/console/consoleSplash';

/** Older links and login flows land here; the business console is the merchant home now. */
export default function MerchantWelcomeScreen() {
  const router = useRouter();

  useEffect(() => {
    beginConsoleSplash();
    router.replace('/business-console' as Href);
  }, [router]);

  return <BusinessSplash />;
}
