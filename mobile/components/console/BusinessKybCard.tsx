import { useEffect, useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { fonts } from '../../constants/typography';
import { useConsoleColors } from '../../constants/consoleColors';
import { useMerchantConsole } from '../../context/MerchantConsoleContext';
import { isFailure, type ConsoleOverview } from '../../lib/merchantConsoleApi';
import { Btn, Field, Panel, Tag, createConsoleStyles } from './kit';

type CheckKind = 'pan' | 'udyam' | 'gstin';
type Step = 1 | 2 | 3;

const CHECKS: { id: CheckKind; label: string; hint: string; placeholder: string; title: string }[] = [
  {
    id: 'pan',
    label: 'PAN',
    title: 'Enter PAN',
    hint: 'Owner or company PAN — must match listing legal name.',
    placeholder: 'ABCDE1234F',
  },
  {
    id: 'udyam',
    label: 'Udyam',
    title: 'Enter Udyam number',
    hint: 'MSME registration for the business.',
    placeholder: 'UDYAM-UP-43-1234567',
  },
  {
    id: 'gstin',
    label: 'GSTIN',
    title: 'Enter GSTIN',
    hint: 'Optional. You can add this now or later.',
    placeholder: '22AAAAA0000A1Z5',
  },
];

function verified(status?: string | null) {
  return /^(verified|approved)$/i.test(status || '');
}

type KybOk = {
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

type KybMismatch = {
  success: false;
  code: 'NAME_MISMATCH';
  error: string;
  registeredName: string;
  applyField: 'owner_name' | 'businessName';
  applyLabel: string;
};

export function BusinessKybCard({ o }: { o: ConsoleOverview }) {
  const styles = useStyles();
  const c = useConsoleColors();
  const { run, notify, refresh } = useMerchantConsole();
  const isOwner = o.actor?.isOwner !== false;
  const [step, setStep] = useState<Step>(1);
  const [method, setMethod] = useState<CheckKind | null>(null);
  const [value, setValue] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(o.kycMessage || '');
  const [error, setError] = useState('');
  const [mismatch, setMismatch] = useState<KybMismatch | null>(null);
  const [resultOk, setResultOk] = useState(false);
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
    () => CHECKS.find((check) => check.id === method) || null,
    [method],
  );
  const isVerified = verified(record.kycStatus);

  const clearOutcome = () => {
    setError('');
    setMessage('');
    setMismatch(null);
    setResultOk(false);
  };

  const handleResult = (result: KybOk | KybMismatch | { success: false; error: string; code?: string }) => {
    if (isFailure(result) || result.success === false) {
      if ((result as KybMismatch).code === 'NAME_MISMATCH') {
        const mismatchResult = result as KybMismatch;
        setMismatch(mismatchResult);
        setError(mismatchResult.error);
        setResultOk(false);
        setStep(3);
        notify(mismatchResult.error, 'bad');
        return;
      }
      setMismatch(null);
      setError(result.error);
      setResultOk(false);
      setStep(3);
      notify(result.error, 'bad');
      return;
    }
    setMismatch(null);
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
    setResultOk(true);
    setStep(3);
    notify(result.message, 'good');
  };

  const submit = async () => {
    if (!isOwner || busy || !method || !value.trim()) return;
    setBusy(true);
    clearOutcome();
    const result = await run<KybOk>('verifyKyb', { method, value: value.trim() });
    setBusy(false);
    handleResult(result as KybOk | KybMismatch | { success: false; error: string });
    if (!isFailure(result) && (result as KybOk).success) await refresh();
  };

  const applyName = async () => {
    if (!isOwner || busy || !mismatch || !method || !value.trim()) return;
    setBusy(true);
    const result = await run<KybOk>('applyKybName', {
      method,
      value: value.trim(),
      registeredName: mismatch.registeredName,
      applyField: mismatch.applyField,
    });
    setBusy(false);
    handleResult(result as KybOk | KybMismatch | { success: false; error: string });
    if (!isFailure(result) && (result as KybOk).success) await refresh();
  };

  return (
    <Panel style={styles.kyc}>
      <View style={styles.kycHead}>
        <Ionicons name="shield-checkmark-outline" size={20} color={isVerified ? c.success : c.accent} />
        <Text style={styles.kycTitle}>FinderB Business Verification</Text>
        <Tag
          label={isVerified ? 'Verified' : `Step ${step} of 3`}
          tone={isVerified ? 'success' : 'neutral'}
        />
      </View>
      <Text style={styles.kycBody}>
        Confirm the business with PAN or Udyam. GSTIN is optional and can wait.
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
          {step === 1 ? (
            <View style={styles.stepBlock}>
              <Text style={styles.stepTitle}>How do you want to verify?</Text>
              <Text style={styles.kycBody}>Choose one method to continue.</Text>
              <View style={styles.methodList}>
                {CHECKS.map((check) => (
                  <Pressable
                    key={check.id}
                    onPress={() => {
                      setMethod(check.id);
                      setValue('');
                      clearOutcome();
                      setStep(2);
                    }}
                    style={styles.methodRow}
                  >
                    <Text style={styles.methodLabel}>{check.label}</Text>
                    <Text style={styles.methodArrow}>→</Text>
                  </Pressable>
                ))}
              </View>
            </View>
          ) : null}

          {step === 2 && selected ? (
            <View style={styles.stepBlock}>
              <Pressable
                onPress={() => {
                  setStep(1);
                  clearOutcome();
                }}
                hitSlop={8}
              >
                <Text style={styles.backLink}>← Back</Text>
              </Pressable>
              <Text style={styles.stepTitle}>{selected.title}</Text>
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
              <Btn
                label={busy ? 'Verifying…' : method === 'gstin' ? 'Save GSTIN' : 'Verify my business'}
                onPress={() => void submit()}
                disabled={busy || !value.trim()}
              />
            </View>
          ) : null}

          {step === 3 ? (
            <View style={styles.stepBlock}>
              <Text style={styles.stepTitle}>
                {resultOk ? 'Done' : mismatch ? 'Name mismatch' : 'Could not verify'}
              </Text>
              {error ? <Text style={styles.error}>{error}</Text> : null}
              {message ? <Text style={styles.ok}>{message}</Text> : null}
              {mismatch ? (
                <View style={styles.mismatchBox}>
                  <Text style={styles.mismatchLabel}>Name on document</Text>
                  <Text style={styles.mismatchName}>{mismatch.registeredName}</Text>
                </View>
              ) : null}
              {mismatch ? (
                <View style={styles.mismatchActions}>
                  <Btn
                    label={busy ? 'Applying…' : mismatch.applyLabel}
                    onPress={() => void applyName()}
                    disabled={busy}
                  />
                  <Btn
                    label="Cancel"
                    tone="outline"
                    onPress={() => {
                      setStep(2);
                      clearOutcome();
                    }}
                    disabled={busy}
                  />
                </View>
              ) : (
                <View style={styles.mismatchActions}>
                  {!resultOk ? (
                    <Btn
                      label="Try again"
                      onPress={() => {
                        setStep(2);
                        clearOutcome();
                      }}
                    />
                  ) : null}
                  <Btn
                    label="Verify another way"
                    tone="outline"
                    onPress={() => {
                      setStep(1);
                      setMethod(null);
                      setValue('');
                      clearOutcome();
                    }}
                  />
                </View>
              )}
            </View>
          ) : null}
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
  stepBlock: { gap: 10 },
  stepTitle: { fontFamily: fonts.semiBold, fontSize: 15, color: c.ink },
  backLink: { fontFamily: fonts.regular, fontSize: 13, color: c.muted },
  methodList: { gap: 8 },
  methodRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: c.line,
    backgroundColor: c.card,
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  methodLabel: { fontFamily: fonts.semiBold, fontSize: 15, color: c.ink },
  methodArrow: { fontFamily: fonts.regular, fontSize: 16, color: c.muted },
  error: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 18, color: c.danger },
  ok: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 18, color: c.success },
  mismatchBox: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#f0d5c8',
    backgroundColor: '#fff8f5',
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 4,
  },
  mismatchLabel: { fontFamily: fonts.regular, fontSize: 12, color: c.muted },
  mismatchName: { fontFamily: fonts.semiBold, fontSize: 14, color: c.ink },
  mismatchActions: { gap: 8 },
}));
