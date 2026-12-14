import { useEffect, useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { fonts } from '../../constants/typography';
import { useConsoleColors } from '../../constants/consoleColors';
import { useMerchantConsole } from '../../context/MerchantConsoleContext';
import { isFailure, type ConsoleOverview } from '../../lib/merchantConsoleApi';
import { Btn, Field, Panel, Tag, createConsoleStyles } from './kit';

type CheckKind = 'pan' | 'udyam' | 'gstin';

const CHECKS: { id: CheckKind; label: string; hint: string; placeholder: string }[] = [
  { id: 'pan', label: 'PAN', hint: 'Owner or business PAN. A match turns on the tick.', placeholder: 'ABCDE1234F' },
  { id: 'udyam', label: 'Udyam', hint: 'MSME registration. A match turns on the tick.', placeholder: 'UDYAM-UP-43-1234567' },
  { id: 'gstin', label: 'GSTIN', hint: 'Optional. Saving GST does not replace PAN or Udyam.', placeholder: '22AAAAA0000A1Z5' },
];

function verified(status?: string | null) {
  return /^(verified|approved)$/i.test(status || '');
}

type KybResult = {
  success: true;
  kycStatus: string;
  kycMethod: string | null;
  kycLegalName: string | null;
  panMasked: string | null;
  udyamNumber: string | null;
  gstin: string | null;
  gstStatus: string | null;
  message: string;
};

export function BusinessKybCard({ o }: { o: ConsoleOverview }) {
  const styles = useStyles();
  const c = useConsoleColors();
  const { run, notify, refresh } = useMerchantConsole();
  const isOwner = o.actor?.isOwner !== false;
  const [method, setMethod] = useState<CheckKind>('pan');
  const [value, setValue] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(o.kycMessage || '');
  const [error, setError] = useState('');
  const [record, setRecord] = useState({
    kycStatus: o.business.kycStatus,
    kycMethod: o.business.kycMethod || null,
    kycLegalName: o.business.kycLegalName || null,
    panMasked: o.business.panMasked || null,
    udyamNumber: o.business.udyamNumber || null,
    gstin: o.business.gstin || null,
    gstStatus: o.business.gstStatus || null,
  });

  useEffect(() => {
    setRecord({
      kycStatus: o.business.kycStatus,
      kycMethod: o.business.kycMethod || null,
      kycLegalName: o.business.kycLegalName || null,
      panMasked: o.business.panMasked || null,
      udyamNumber: o.business.udyamNumber || null,
      gstin: o.business.gstin || null,
      gstStatus: o.business.gstStatus || null,
    });
    if (o.kycMessage) setMessage(o.kycMessage);
  }, [
    o.business.kycStatus,
    o.business.kycMethod,
    o.business.kycLegalName,
    o.business.panMasked,
    o.business.udyamNumber,
    o.business.gstin,
    o.business.gstStatus,
    o.kycMessage,
  ]);

  const selected = useMemo(
    () => CHECKS.find((check) => check.id === method) || CHECKS[0],
    [method],
  );
  const isVerified = verified(record.kycStatus);

  const submit = async () => {
    if (!isOwner || busy || !value.trim()) return;
    setBusy(true);
    setError('');
    setMessage('');
    const result = await run<KybResult>('verifyKyb', { method, value: value.trim() });
    setBusy(false);
    if (isFailure(result)) {
      setError(result.error);
      notify(result.error, 'bad');
      return;
    }
    setRecord({
      kycStatus: result.kycStatus,
      kycMethod: result.kycMethod,
      kycLegalName: result.kycLegalName,
      panMasked: result.panMasked,
      udyamNumber: result.udyamNumber,
      gstin: result.gstin,
      gstStatus: result.gstStatus,
    });
    setValue('');
    setMessage(result.message);
    notify(result.message, 'good');
    await refresh();
  };

  return (
    <Panel style={styles.kyc}>
      <View style={styles.kycHead}>
        <Ionicons name="shield-checkmark-outline" size={20} color={isVerified ? c.success : c.accent} />
        <Text style={styles.kycTitle}>Business verification</Text>
        <Tag
          label={isVerified ? 'Verified' : 'Cashfree Secure ID'}
          tone={isVerified ? 'success' : 'neutral'}
        />
      </View>
      <Text style={styles.kycBody}>
        A matching PAN or Udyam registration turns on the FinderB tick. GSTIN can be added now or later.
      </Text>

      <View style={styles.meta}>
        <MetaRow label="Status" value={isVerified ? 'Verified' : record.kycStatus || 'Not started'} />
        {record.kycLegalName ? <MetaRow label="Registered name" value={record.kycLegalName} /> : null}
        {record.panMasked ? <MetaRow label="PAN" value={record.panMasked} mono /> : null}
        {record.udyamNumber ? <MetaRow label="Udyam" value={record.udyamNumber} mono /> : null}
        {record.gstin ? (
          <MetaRow
            label="GSTIN"
            value={`${record.gstin}${record.gstStatus ? ` · ${record.gstStatus}` : ''}`}
            mono
          />
        ) : null}
      </View>

      {!isOwner ? (
        <Text style={styles.kycBody}>Only the business owner can verify this listing.</Text>
      ) : (
        <>
          <View style={styles.tabs}>
            {CHECKS.map((check) => {
              const on = method === check.id;
              return (
                <Pressable
                  key={check.id}
                  onPress={() => {
                    setMethod(check.id);
                    setError('');
                  }}
                  style={[styles.tab, on && styles.tabOn]}
                >
                  <Text style={[styles.tabText, on && styles.tabTextOn]}>{check.label}</Text>
                </Pressable>
              );
            })}
          </View>
          <Field
            label={selected.label}
            hint={selected.hint}
            value={value}
            onChangeText={(text) => setValue(text.toUpperCase())}
            placeholder={selected.placeholder}
            autoCapitalize="characters"
            autoCorrect={false}
            editable={!busy}
          />
          {error ? <Text style={styles.error}>{error}</Text> : null}
          {message ? <Text style={styles.ok}>{message}</Text> : null}
          <Btn
            label={busy ? 'Checking…' : method === 'gstin' ? 'Save GSTIN' : 'Verify and turn on the tick'}
            onPress={() => void submit()}
            disabled={busy || !value.trim()}
          />
        </>
      )}
    </Panel>
  );
}

function MetaRow({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  const styles = useStyles();
  return (
    <View style={styles.metaRow}>
      <Text style={styles.metaLabel}>{label}</Text>
      <Text style={[styles.metaValue, mono && styles.mono]}>{value}</Text>
    </View>
  );
}

const useStyles = createConsoleStyles((c) => ({
  kyc: { gap: 12 },
  kycHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  kycTitle: { flex: 1, fontFamily: fonts.semiBold, fontSize: 15, color: c.ink },
  kycBody: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 19, color: c.muted },
  meta: {
    gap: 8,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: c.line,
    backgroundColor: c.sunken,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  metaRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  metaLabel: { fontFamily: fonts.regular, fontSize: 12, color: c.muted },
  metaValue: { flex: 1, textAlign: 'right', fontFamily: fonts.semiBold, fontSize: 12, color: c.ink },
  mono: { fontFamily: fonts.regular },
  tabs: { flexDirection: 'row', gap: 8 },
  tab: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: c.line,
    backgroundColor: c.card,
    paddingVertical: 10,
    alignItems: 'center',
  },
  tabOn: { borderColor: c.primary, backgroundColor: c.primary },
  tabText: { fontFamily: fonts.semiBold, fontSize: 13, color: c.ink },
  tabTextOn: { color: c.primaryInk },
  error: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 18, color: c.danger },
  ok: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 18, color: c.success },
}));
