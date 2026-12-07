import { Redirect, useLocalSearchParams, type Href } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { BrandedSplash } from '../components/BrandedSplash';
import { BusinessSplash } from '../components/console/BusinessSplash';
import { hideNativeSplash } from '../lib/nativeSplash';
import { warmupHomeSession } from '../lib/homeBootstrap';
import { getStoredToken, getStoredUser } from '../lib/session';
import { getPreferredShell } from '../lib/preferredShell';

const SPLASH_BUDGET_MS = 3200;

/**
 * Signed-in user and business accounts go straight to their home.
 * Everyone else chooses User or Business, then sees that login.
 * Skip lasts only until the app is opened again.
 *
 * Business accounts that prefer the merchant shell skip the consumer splash
 * and home warmup, and open the console immediately.
 */
export default function Index() {
  const { hold } = useLocalSearchParams<{ hold?: string | string[] }>();
  const pinned = hold === '1' || (Array.isArray(hold) && hold.includes('1'));
  const [ready, setReady] = useState(false);
  const [target, setTarget] = useState<Href>('/choose-role');
  const [businessFirst, setBusinessFirst] = useState(false);
  const signedInRef = useRef(false);

  useEffect(() => {
    if (pinned) {
      hideNativeSplash();
      return;
    }
    let alive = true;
    const reveal = requestAnimationFrame(() => hideNativeSplash());
    const failsafe = setTimeout(() => {
      if (!alive || signedInRef.current) return;
      hideNativeSplash();
      setTarget('/choose-role');
      setReady(true);
    }, SPLASH_BUDGET_MS + 400);

    void (async () => {
      const user = await getStoredUser().catch(() => null);
      const token = user ? null : await getStoredToken().catch(() => null);
      const signedIn = Boolean(user || token);
      const shell = await getPreferredShell(Boolean(user?.isBusinessAccount));
      const goBusiness = Boolean(user?.isBusinessAccount && shell === 'business');
      if (!alive) return;

      if (signedIn) signedInRef.current = true;

      if (goBusiness) {
        setBusinessFirst(true);
        setTarget('/business-console' as Href);
        clearTimeout(failsafe);
        hideNativeSplash();
        setReady(true);
        return;
      }

      if (!signedIn) {
        setTarget('/choose-role');
        clearTimeout(failsafe);
        hideNativeSplash();
        setReady(true);
        return;
      }

      setTarget('/(tabs)/home');
      await Promise.race([
        warmupHomeSession().catch(() => undefined),
        new Promise((resolve) => setTimeout(resolve, SPLASH_BUDGET_MS)),
      ]);
      if (!alive) return;
      clearTimeout(failsafe);
      hideNativeSplash();
      setReady(true);
    })();

    return () => {
      alive = false;
      cancelAnimationFrame(reveal);
      clearTimeout(failsafe);
    };
  }, [pinned]);

  if (pinned) return <BrandedSplash />;

  if (!ready) {
    return businessFirst ? <BusinessSplash /> : <BrandedSplash message="Finding places near you" />;
  }

  return <Redirect href={target} />;
}
