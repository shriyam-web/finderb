import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  consoleCall,
  isFailure,
  type ConsoleOverview,
  type ConsoleResult,
} from '../lib/merchantConsoleApi';

export type ToastTone = 'good' | 'bad' | 'info';
export type ToastAction = { label: string; onPress: () => void };
export type Toast = { id: number; message: string; tone: ToastTone; action?: ToastAction };

type ConsoleContextValue = {
  overview: ConsoleOverview | null;
  loading: boolean;
  error: string;
  errorCode: string;
  refreshing: boolean;
  refresh: () => Promise<void>;
  run: <T>(action: string, payload?: Record<string, unknown>) => Promise<ConsoleResult<T>>;
  toast: Toast | null;
  notify: (message: string, tone?: ToastTone, action?: ToastAction) => void;
};

const ConsoleContext = createContext<ConsoleContextValue | null>(null);

/** Kept for this app session so returning from the user side does not open on an empty page. */
let rememberedOverview: ConsoleOverview | null = null;

function isOverview(value: unknown): value is ConsoleOverview {
  const body = value as Partial<ConsoleOverview> | null;
  return Boolean(body && body.success === true && body.business && body.profile && body.stats);
}

const FREE_PLAN: ConsoleOverview['subscription'] = {
  isActive: false,
  planName: 'Starter',
  lastPlanName: null,
  planId: 'free',
  billingCycle: null,
  startedAt: null,
  expiresAt: null,
  daysRemaining: null,
  alertLevel: 'none',
  canRenew: false,
  isExpired: false,
  isPendingPayment: false,
  autoRenewEnabled: false,
  mandateStatus: 'none',
  canCancelAutoRenew: false,
  mandateRevokePending: false,
  isMonthlyMandate: false,
};

/** Fill fields the dashboard reads immediately, so a short reply cannot crash the screen. */
function completeOverview(result: ConsoleOverview): ConsoleOverview {
  const stats = result.stats;
  const profile = result.profile;
  return {
    ...result,
    business: {
      ...result.business,
      ownerName: result.business.ownerName || '',
      name: result.business.name || 'Your business',
    },
    profile: {
      ...profile,
      publicPhone: String(profile?.publicPhone || ''),
      timings: profile?.timings && typeof profile.timings === 'object' ? profile.timings : {},
    },
    photos: {
      images: Array.isArray(result.photos?.images) ? result.photos.images : [],
      cover: result.photos?.cover ?? null,
    },
    hasPublicPhoto: Boolean(result.hasPublicPhoto),
    completion: result.completion ?? { percent: 0, missing: [] },
    health: result.health?.items
      ? result.health
      : { score: 0, items: [], openCount: 0, headline: '' },
    subscription: result.subscription?.planName ? result.subscription : FREE_PLAN,
    stats: {
      ...stats,
      viewsDaily: Array.isArray(stats?.viewsDaily) ? stats.viewsDaily : [],
    },
    leads: Array.isArray(result.leads) ? result.leads : [],
    reviews: Array.isArray(result.reviews) ? result.reviews : [],
    notifications: result.notifications ?? { items: [], unread: 0 },
  };
}

export function MerchantConsoleProvider({ children }: { children: ReactNode }) {
  const [overview, setOverview] = useState<ConsoleOverview | null>(rememberedOverview);
  const [loading, setLoading] = useState(rememberedOverview == null);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [errorCode, setErrorCode] = useState('');
  const [toast, setToast] = useState<Toast | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const notify = useCallback((message: string, tone: ToastTone = 'good', action?: ToastAction) => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast({ id: Date.now(), message, tone, action });
    const hold = action ? 6000 : tone === 'bad' ? 4200 : 2600;
    toastTimer.current = setTimeout(() => setToast(null), hold);
  }, []);

  useEffect(
    () => () => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
    },
    [],
  );

  const apply = useCallback((result: ConsoleResult<ConsoleOverview>) => {
    if (isFailure(result)) {
      setError(result.error);
      setErrorCode(result.code || '');
      return;
    }
    setError('');
    setErrorCode('');
    const next = completeOverview(result);
    rememberedOverview = next;
    setOverview(next);
  }, []);

  const load = useCallback(async () => apply(await consoleCall<ConsoleOverview>('overview')), [apply]);

  useEffect(() => {
    let alive = true;
    void consoleCall<ConsoleOverview>('overview').then((result) => {
      if (!alive) return;
      apply(result);
      setLoading(false);
    });
    return () => {
      alive = false;
    };
  }, [apply]);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load]);

  const run = useCallback(
    async <T,>(action: string, payload: Record<string, unknown> = {}): Promise<ConsoleResult<T>> => {
      const result = await consoleCall<T>(action, payload);
      if (isOverview(result)) setOverview(result);
      return result;
    },
    [],
  );

  const value = useMemo<ConsoleContextValue>(
    () => ({ overview, loading, error, errorCode, refreshing, refresh, run, toast, notify }),
    [overview, loading, error, errorCode, refreshing, refresh, run, toast, notify],
  );

  return <ConsoleContext.Provider value={value}>{children}</ConsoleContext.Provider>;
}

export function useMerchantConsole() {
  const ctx = useContext(ConsoleContext);
  if (!ctx) throw new Error('useMerchantConsole must be used within MerchantConsoleProvider');
  return ctx;
}
