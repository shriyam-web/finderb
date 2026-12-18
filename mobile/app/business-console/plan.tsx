import { useCallback, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { fonts } from '../../constants/typography';
import { useConsoleColors } from '../../constants/consoleColors';
import { useMerchantConsole } from '../../context/MerchantConsoleContext';
import {
  isFailure,
  type SubscriptionDetails,
  type SubscriptionStatus,
} from '../../lib/merchantConsoleApi';
import { ViewsChart } from '../../components/console/ViewsChart';
import {
  Btn,
  ConsoleHeaderActions,
  ConsolePage,
  Empty,
  HeaderIcon,
  Panel,
  Section,
  Tag,
  createConsoleStyles,
  shortDate,
} from '../../components/console/kit';

function CurrentPlan({ sub }: { sub: SubscriptionStatus }) {
  const styles = useStyles();
  const c = useConsoleColors();
  const total = sub.billingCycle === 'monthly' ? 30 : 365;
  const left = Math.max(0, sub.daysRemaining ?? 0);
  const ratio = sub.isActive ? Math.min(1, left / total) : 0;
  const headline = sub.isActive ? sub.planName : sub.isExpired && sub.lastPlanName ? `${sub.lastPlanName} (expired)` : 'Free plan';
  const line = sub.isPendingPayment
    ? 'Payment received by the bank. Waiting for confirmation.'
    : sub.isActive
      ? `${sub.billingCycle === 'monthly' ? 'Monthly, auto-debit' : 'Yearly, paid once'}${sub.expiresAtDisplay ? ` · valid till ${sub.expiresAtDisplay}` : ''}`
      : 'Free shop. Lead phone numbers and emails stay hidden.';

  return (
    <Panel>
      <View style={styles.currentTop}>
        <Text style={styles.currentLabel}>Current plan</Text>
        {sub.isActive ? (
          <Tag label="Active" tone="success" icon="checkmark-circle" />
        ) : sub.isPendingPayment ? (
          <Tag label="Confirming" tone="info" icon="time-outline" />
        ) : (
          <Tag label={sub.isExpired ? 'Expired' : 'Free'} tone={sub.isExpired ? 'danger' : 'neutral'} />
        )}
      </View>
      <Text style={styles.currentName}>{headline}</Text>
      <Text style={styles.currentLine}>{line}</Text>
      {sub.isActive && sub.daysRemaining !== null ? (
        <>
          <View style={styles.meter}>
            <View style={[styles.meterFill, { width: `${Math.max(3, ratio * 100)}%` }]} />
          </View>
          <Text style={styles.meterText}>
            {left} day{left === 1 ? '' : 's'} left
            {sub.isMonthlyMandate
              ? sub.autoRenewEnabled
                ? ' · renews automatically'
                : sub.mandateRevokePending
                  ? ' · auto-renew being cancelled'
                  : ' · auto-renew off'
              : ''}
          </Text>
        </>
      ) : null}
      {sub.alertLevel === 'urgent' || sub.alertLevel === 'expired' ? (
        <View style={styles.alert}>
          <Ionicons name="alert-circle-outline" size={16} color={c.danger} />
          <Text style={styles.alertText}>
            {sub.alertLevel === 'expired'
              ? 'This plan has ended. Lead phone numbers and emails stay hidden.'
              : 'This plan ends soon.'}
          </Text>
        </View>
      ) : null}
    </Panel>
  );
}

export function PlanBody({ docked = false }: { docked?: boolean }) {
  const styles = useStyles();
  const c = useConsoleColors();
  const router = useRouter();
  const { run, overview } = useMerchantConsole();
  const [details, setDetails] = useState<SubscriptionDetails | null>(null);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [historyCount, setHistoryCount] = useState(10);

  const load = useCallback(async () => {
    const result = await run<SubscriptionDetails>('subscription');
    if (isFailure(result)) {
      setError(result.error);
      return;
    }
    setError('');
    setDetails(result);
  }, [run]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const sub = details?.subscription;

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  return (
    <ConsolePage
      title="Plan & billing"
      subtitle={sub ? (sub.isActive ? `${sub.planName} plan` : 'Free plan') : undefined}
      docked={docked}
      right={
        docked ? (
          <ConsoleHeaderActions>
            <HeaderIcon
              icon="notifications-outline"
              label="Notifications"
              badge={overview?.notifications?.unread || 0}
              onPress={() => router.push('/business-console/alerts')}
            />
          </ConsoleHeaderActions>
        ) : undefined
      }
      refreshing={refreshing}
      onRefresh={() => void onRefresh()}
    >
      {error && !details ? (
        <Empty icon="cloud-offline-outline" title="Couldn’t load your plan" body={error} />
      ) : !details || !sub ? (
        <ActivityIndicator style={styles.loading} color={c.primary} />
      ) : (
        <>
          <CurrentPlan sub={sub} />
          {details.pricing?.plans?.length ? (
            <Section title="Available plans">
              <Panel flush>
                {details.pricing.plans.map((plan, index) => (
                  <View
                    key={plan.id}
                    style={[styles.bill, index > 0 && styles.billLine]}
                  >
                    <View style={styles.flex}>
                      <Text style={styles.billName}>
                        {plan.name}
                        {plan.badge ? ` · ${plan.badge}` : ''}
                      </Text>
                      <Text style={styles.billMeta}>
                        ₹{plan.monthly.price.toLocaleString('en-IN')}/mo · ₹
                        {plan.annual.perMonth.toLocaleString('en-IN')}/mo billed yearly
                      </Text>
                    </View>
                  </View>
                ))}
              </Panel>
              <Text style={[styles.muted, { marginTop: 8 }]}>
                To upgrade or renew, open Pricing on the FinderB website from your dashboard.
              </Text>
            </Section>
          ) : null}
          {overview ? (
            <Section title="Listing performance">
              <Panel>
                <Text style={styles.currentLabel}>Profile views · 30 days</Text>
                <Text style={styles.currentName}>{overview.stats.views30d.toLocaleString('en-IN')}</Text>
                <View style={styles.chart}>
                  <ViewsChart days={overview.stats.viewsDaily} />
                </View>
                <View style={styles.statRow}>
                  <View style={styles.statCell}>
                    <Text style={styles.statValue}>{overview.stats.leadsTotal}</Text>
                    <Text style={styles.statLabel}>Leads</Text>
                  </View>
                  <View style={styles.statCell}>
                    <Text style={styles.statValue}>{overview.stats.leadsConverted}</Text>
                    <Text style={styles.statLabel}>Conversion</Text>
                  </View>
                  <View style={styles.statCell}>
                    <Text style={styles.statValue}>{overview.stats.reviewCount}</Text>
                    <Text style={styles.statLabel}>Reviews</Text>
                  </View>
                </View>
              </Panel>
            </Section>
          ) : null}
          <Section title="Payment history">
            {details.history.length ? (
              <Panel flush>
                {details.history.slice(0, historyCount).map((item, index) => (
                  <View key={item.id} style={[styles.bill, index > 0 && styles.billLine]}>
                    <View style={styles.flex}>
                      <Text style={styles.billName}>
                        {item.planName} · {item.billingCycle === 'monthly' ? 'Monthly' : 'Yearly'}
                      </Text>
                      <Text style={styles.billMeta}>
                        {shortDate(item.createdAt)}
                        {item.paymentId ? ` · ${item.paymentId}` : ''}
                      </Text>
                    </View>
                    <View style={styles.billRight}>
                      <Text style={styles.billAmount}>{item.amountDisplay}</Text>
                      <Tag
                        label={
                          item.status === 'completed'
                            ? 'Paid'
                            : item.status === 'pending'
                              ? 'Pending'
                              : item.status === 'cancelled'
                                ? 'Cancelled'
                                : item.status === 'failed'
                                  ? 'Failed'
                                  : item.status
                        }
                        tone={
                          /paid|captured|completed|success|active/i.test(item.status)
                            ? 'success'
                            : /fail/i.test(item.status)
                              ? 'danger'
                              : 'neutral'
                        }
                      />
                    </View>
                  </View>
                ))}
                {historyCount < details.history.length ? (
                  <Btn
                    small
                    tone="text"
                    label={`Load more (${details.history.length - historyCount} left)`}
                    onPress={() => setHistoryCount((count) => count + 10)}
                  />
                ) : null}
              </Panel>
            ) : (
              <Text style={styles.muted}>No payments yet.</Text>
            )}
          </Section>
        </>
      )}
    </ConsolePage>
  );
}

export default function PlanScreen() {
  return <PlanBody docked />;
}

const useStyles = createConsoleStyles((c) => ({
  flex: { flex: 1, minWidth: 0 },
  loading: { marginTop: 50 },
  muted: { fontFamily: fonts.regular, fontSize: 13.5, color: c.muted },
  currentTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  currentLabel: { fontFamily: fonts.regular, fontSize: 13, color: c.muted },
  currentName: { marginTop: 6, fontFamily: fonts.semiBold, fontSize: 24, color: c.ink },
  currentLine: { marginTop: 2, fontFamily: fonts.regular, fontSize: 13, lineHeight: 19, color: c.body },
  chart: { marginTop: 12 },
  statRow: { marginTop: 14, flexDirection: 'row' },
  statCell: { flex: 1, alignItems: 'center' },
  statValue: { fontFamily: fonts.semiBold, fontSize: 18, color: c.ink },
  statLabel: { marginTop: 2, fontFamily: fonts.regular, fontSize: 12, color: c.muted },
  meter: { marginTop: 14, height: 6, borderRadius: 3, backgroundColor: c.sunken, overflow: 'hidden' },
  meterFill: { height: 6, borderRadius: 3, backgroundColor: c.primary },
  meterText: { marginTop: 6, fontFamily: fonts.regular, fontSize: 12.5, color: c.muted },
  alert: {
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderRadius: 10,
    backgroundColor: c.dangerSoft,
  },
  alertText: { flex: 1, fontFamily: fonts.regular, fontSize: 13, color: c.danger },
  verifying: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  verifyingText: { flex: 1, fontFamily: fonts.semiBold, fontSize: 14, color: c.ink },
  offer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: c.successSoft,
  },
  offerText: { flex: 1, fontFamily: fonts.semiBold, fontSize: 13, color: c.success },
  option: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 14,
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: c.line,
    backgroundColor: c.card,
  },
  optionOn: {
    borderColor: c.isDark ? '#60A5FA' : '#2563EB',
    borderWidth: 2,
    padding: 15,
    backgroundColor: c.isDark ? 'rgba(37,99,235,0.16)' : '#EFF6FF',
  },
  radio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: c.lineStrong,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  radioOn: { borderColor: c.isDark ? '#60A5FA' : '#2563EB' },
  radioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: c.isDark ? '#60A5FA' : '#2563EB' },
  optionHead: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  optionName: { fontFamily: fonts.semiBold, fontSize: 17, color: c.ink },
  priceRow: { flexDirection: 'row', alignItems: 'baseline', gap: 4, marginTop: 6 },
  price: { fontFamily: fonts.semiBold, fontSize: 24, color: c.ink },
  per: { fontFamily: fonts.regular, fontSize: 13, color: c.muted },
  retail: { marginLeft: 6, fontFamily: fonts.regular, fontSize: 13, color: c.faint, textDecorationLine: 'line-through' },
  optionNote: { marginTop: 4, fontFamily: fonts.regular, fontSize: 12.5, lineHeight: 18, color: c.muted },
  features: { gap: 12 },
  feature: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  featureText: { flex: 1, fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: c.body },
  compareRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderTopWidth: 0.5,
    borderTopColor: c.line,
  },
  compareHead: { borderTopWidth: 0, backgroundColor: c.sunken },
  compareHeadText: { fontFamily: fonts.semiBold, fontSize: 12, color: c.muted, textAlign: 'center' },
  compareLabel: { flex: 1.6, fontFamily: fonts.regular, fontSize: 13, color: c.body, textAlign: 'left' },
  compareCol: { flex: 1, alignItems: 'center' },
  compareText: { fontFamily: fonts.regular, fontSize: 12, color: c.body, textAlign: 'center' },
  bill: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingVertical: 13 },
  billLine: { borderTopWidth: 0.5, borderTopColor: c.line },
  billName: { fontFamily: fonts.semiBold, fontSize: 14, color: c.ink },
  billMeta: { marginTop: 2, fontFamily: fonts.regular, fontSize: 12, color: c.muted },
  billRight: { alignItems: 'flex-end', gap: 4 },
  billAmount: { fontFamily: fonts.semiBold, fontSize: 15, color: c.ink },
  secure: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 2 },
  fine: { flex: 1, fontFamily: fonts.regular, fontSize: 12, lineHeight: 17, color: c.faint },
  success: { alignItems: 'center', paddingVertical: 24, gap: 10 },
  successMark: {
    width: 68,
    height: 68,
    borderRadius: 34,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#12B76A',
  },
  successTitle: { fontFamily: fonts.semiBold, fontSize: 21, color: c.ink },
  successBody: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 21, color: c.muted, textAlign: 'center' },
}));
