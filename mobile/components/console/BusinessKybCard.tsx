import { useEffect, useMemo, useRef, useState } from 'react';
import { AppState, Linking, Pressable, Text, View } from 'react-native';
import { fonts } from '../../constants/typography';
import { useConsoleColors } from '../../constants/consoleColors';
import { useMerchantConsole } from '../../context/MerchantConsoleContext';
import { isFailure, type ConsoleOverview } from '../../lib/merchantConsoleApi';
import {
  businessVerifyPath,
  businessVerifyPathHint,
  type BusinessVerifyPath,
} from '../../lib/businessEntityType';
import { Btn, Field, Panel, Tag, createConsoleStyles } from './kit';

type CheckKind = 'pan' | 'udyam' | 'gstin' | 'cin';
type Step = 1 | 2 | 3;

const CHECK_META: Record<
  CheckKind,
  { label: string; hint: string; placeholder: string; title: string }
> = {
  pan: {
    label: 'PAN',
    title: 'Enter PAN',
    hint: 'Owner PAN — must match DigiLocker-verified owner.',
    placeholder: 'ABCDE1234F',
  },
  udyam: {
    label: 'Udyam',
    title: 'Enter Udyam number',
    hint: 'MSME registration for the business.',
    placeholder: 'UDYAM-UP-43-1234567',
  },
  gstin: {
    label: 'GSTIN',
    title: 'Enter GSTIN',
    hint: 'Optional. Never grants the public tick alone.',
    placeholder: '22AAAAA0000A1Z5',
  },
  cin: {
    label: 'CIN',
    title: 'Enter company CIN',
    hint: 'MCA CIN. DigiLocker name + DOB must match a director — name alone is not enough.',
    placeholder: 'U72900KA2015PTC082988',
  },
};

function verified(status?: string | null) {
  return /^(verified|approved)$/i.test(status || '');
}

function ownerOk(status?: string | null) {
  return /^(verified)$/i.test(status || '');
}

function methodsForPath(path: BusinessVerifyPath): CheckKind[] {
  if (path === 'company_cin') return ['cin', 'gstin'];
  if (path === 'manual_only') return ['gstin'];
  return ['pan', 'udyam', 'gstin'];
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
  cinNumber?: string | null;
  entityType?: string | null;
  ownerKycStatus?: string | null;
  ownerKycName?: string | null;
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
  const [ownerPhase, setOwnerPhase] = useState(false);
  const waitingDigilocker = useRef(false);
  const [confirmingOwner, setConfirmingOwner] = useState(false);
  const [record, setRecord] = useState({
    kycStatus: o.business.kycStatus,
    kycMethod: o.business.kycMethod || null,
    kycLegalName: o.business.kycLegalName || null,
    panMasked: o.business.panMasked || null,
    udyamNumber: o.business.udyamNumber || null,
    gstin: o.business.gstin || null,
    gstStatus: o.business.gstStatus || null,
    cinNumber: o.business.cinNumber || null,
    entityType: o.business.entityType || null,
    ownerKycStatus: o.business.ownerKycStatus || null,
    ownerKycName: o.business.ownerKycName || null,
  });

  const path = businessVerifyPath(record.entityType);
  const checks = useMemo(() => methodsForPath(path), [path]);
  const selected = method ? CHECK_META[method] : null;
  const isVerified = verified(record.kycStatus);
  const isOwnerVerified = ownerOk(record.ownerKycStatus);

  useEffect(() => {
    setRecord({
      kycStatus: o.business.kycStatus,
      kycMethod: o.business.kycMethod || null,
      kycLegalName: o.business.kycLegalName || null,
      panMasked: o.business.panMasked || null,
      udyamNumber: o.business.udyamNumber || null,
      gstin: o.business.gstin || null,
      gstStatus: o.business.gstStatus || null,
      cinNumber: o.business.cinNumber || null,
      entityType: o.business.entityType || null,
      ownerKycStatus: o.business.ownerKycStatus || null,
      ownerKycName: o.business.ownerKycName || null,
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
    o.business.cinNumber,
    o.business.entityType,
    o.business.ownerKycStatus,
    o.business.ownerKycName,
    o.kycMessage,
  ]);

  const handleResult = (
    result: KybOk | KybMismatch | { success: false; error: string; code?: string },
    fromOwner = false,
  ) => {
    setOwnerPhase(fromOwner);
    if (isFailure(result) || result.success === false) {
      if ((result as KybMismatch).code === 'NAME_MISMATCH') {
        setMismatch(result as KybMismatch);
        setError((result as KybMismatch).error);
      } else {
        setMismatch(null);
        setError((result as { error: string }).error || 'Verification failed.');
      }
      setResultOk(false);
      setStep(3);
      return;
    }
    const ok = result as KybOk;
    setMismatch(null);
    setRecord({
      kycStatus: ok.kycStatus,
      kycMethod: ok.kycMethod,
      kycLegalName: ok.kycLegalName,
      panMasked: ok.panMasked,
      udyamNumber: ok.udyamNumber,
      gstin: ok.gstin,
      gstStatus: ok.gstStatus,
      cinNumber: ok.cinNumber || null,
      entityType: ok.entityType || record.entityType,
      ownerKycStatus: ok.ownerKycStatus || null,
      ownerKycName: ok.ownerKycName || null,
    });
    setValue('');
    setMessage(ok.message);
    setError('');
    setResultOk(true);
    setStep(3);
  };

  const finishOwner = async () => {
    if (!isOwner || busy) return;
    setBusy(true);
    setConfirmingOwner(true);
    setError('');
    let result: KybOk | KybMismatch | { success: false; error: string; code?: string } = {
      success: false,
      error: 'DigiLocker is still pending.',
    };
    for (let attempt = 0; attempt < 5; attempt++) {
      result = (await run<KybOk>('completeOwnerDigilocker', {})) as
        | KybOk
        | KybMismatch
        | { success: false; error: string; code?: string };
      if (!isFailure(result) && (result as KybOk).success) break;
      if ((result as KybMismatch).code === 'NAME_MISMATCH') break;
      const pending = /pending|still preparing|wait a few seconds/i.test(
        (result as { error?: string }).error || '',
      );
      if (!pending || attempt === 4) break;
      await new Promise((resolve) => setTimeout(resolve, 1500 * (attempt + 1)));
    }
    waitingDigilocker.current = false;
    setConfirmingOwner(false);
    setBusy(false);
    handleResult(result as KybOk | KybMismatch | { success: false; error: string }, true);
    if (!isFailure(result) && (result as KybOk).success) await refresh();
  };

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active' && waitingDigilocker.current && !busy) {
        void finishOwner();
      }
    });
    return () => sub.remove();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [busy, isOwner]);

  const startOwner = async () => {
    if (!isOwner || busy) return;
    setBusy(true);
    setError('');
    const result = await run<{ success: true; url: string; message: string }>('startOwnerDigilocker', {});
    setBusy(false);
    if (isFailure(result) || !result.success) {
      setOwnerPhase(true);
      setError((result as { error?: string }).error || 'Could not start DigiLocker.');
      setResultOk(false);
      setStep(3);
      return;
    }
    waitingDigilocker.current = true;
    const opened = await Linking.openURL(result.url);
    if (!opened) {
      waitingDigilocker.current = false;
      notify('Could not open DigiLocker. Try again.');
    }
  };

  const submit = async () => {
    if (!isOwner || !method || busy || !value.trim()) return;
    setBusy(true);
    setError('');
    const result = await run<KybOk>('verifyKyb', { method, value: value.trim() });
    setBusy(false);
    handleResult(result as KybOk | KybMismatch | { success: false; error: string }, false);
    if (!isFailure(result) && (result as KybOk).success) await refresh();
  };

  const applyName = async () => {
    if (!mismatch || busy) return;
    setBusy(true);
    const result = await run<KybOk>('applyKybName', {
      method: ownerPhase ? 'owner' : method,
      value: value.trim(),
      registeredName: mismatch.registeredName,
      applyField: mismatch.applyField,
    });
    setBusy(false);
    handleResult(result as KybOk | KybMismatch | { success: false; error: string }, ownerPhase);
    if (!isFailure(result) && (result as KybOk).success) await refresh();
  };

  return (
    <Panel title="Business verification" style={styles.panel}>
      <View style={styles.rowBetween}>
        <Text style={styles.hint}>{businessVerifyPathHint(record.entityType)}</Text>
        <Tag
          label={
            isVerified
              ? 'Verified'
              : isOwnerVerified
                ? 'Owner OK'
                : step === 1
                  ? 'Step 1 of 3'
                  : `Step ${step} of 3`
          }
          tone={isVerified ? 'good' : 'warn'}
        />
      </View>

      {!isOwner ? (
        <Text style={styles.hint}>Only the business owner can run verification.</Text>
      ) : null}

      {step === 1 ? (
        <View style={styles.stepBlock}>
          <Text style={styles.stepTitle}>
            {isOwnerVerified ? 'Verify the business' : 'Step 1 — Verify the owner'}
          </Text>
          <View style={styles.statusBox}>
            <Text style={styles.meta}>
              Owner DigiLocker:{' '}
              {isOwnerVerified
                ? `Verified${record.ownerKycName ? ` · ${record.ownerKycName}` : ''}`
                : 'Not done'}
            </Text>
            <Text style={styles.meta}>
              Business tick:{' '}
              {isVerified
                ? `Verified${record.kycLegalName ? ` · ${record.kycLegalName}` : ''}`
                : record.kycStatus === 'pending_review' || record.kycStatus === 'owner_verified'
                  ? 'Awaiting FinderB review'
                  : 'Not verified'}
            </Text>
          </View>

          {!isOwnerVerified ? (
            <View style={styles.gap}>
              <Btn
                label={
                  confirmingOwner
                    ? 'Confirming DigiLocker…'
                    : busy
                      ? 'Opening DigiLocker…'
                      : 'Continue with DigiLocker'
                }
                onPress={() => void startOwner()}
                disabled={!isOwner || busy}
              />
            </View>
          ) : (
            <View style={styles.gap}>
              {path === 'manual_only' ? (
                <Text style={styles.warn}>
                  Partnerships and LLPs cannot get an automatic public tick. Contact support, or an
                  admin can mark verified after a check. You can still save a GSTIN.
                </Text>
              ) : null}
              {checks.map((id) => (
                <Pressable
                  key={id}
                  onPress={() => {
                    setMethod(id);
                    setValue('');
                    setError('');
                    setMismatch(null);
                    setStep(2);
                  }}
                  style={styles.methodRow}
                >
                  <Text style={styles.methodLabel}>{CHECK_META[id].label}</Text>
                  <Text style={styles.chevron}>→</Text>
                </Pressable>
              ))}
            </View>
          )}
        </View>
      ) : null}

      {step === 2 && selected && method ? (
        <View style={styles.stepBlock}>
          <Text style={styles.stepTitle}>{selected.title}</Text>
          <Text style={styles.hint}>{selected.hint}</Text>
          <Field
            label={selected.label}
            value={value}
            onChangeText={(text) => setValue(text.toUpperCase())}
            autoCapitalize="characters"
            placeholder={selected.placeholder}
          />
          <Btn
            label={busy ? 'Verifying…' : method === 'gstin' ? 'Save GSTIN' : 'Verify my business'}
            onPress={() => void submit()}
            disabled={!isOwner || busy || !value.trim()}
          />
        </View>
      ) : null}

      {step === 3 ? (
        <View style={styles.stepBlock}>
          <Text style={styles.stepTitle}>
            {resultOk ? 'Done' : mismatch ? 'Name mismatch' : 'Could not verify'}
          </Text>
          <Text style={[styles.hint, !resultOk ? { color: c.danger } : null]}>
            {resultOk ? message || 'Saved.' : error || 'Please try again.'}
          </Text>
          {mismatch ? (
            <View style={styles.mismatchBox}>
              <Text style={styles.meta}>Name on record</Text>
              <Text style={styles.methodLabel}>{mismatch.registeredName}</Text>
            </View>
          ) : null}
          {resultOk ? (
            <View style={styles.gap}>
              <Text style={styles.meta}>Owner: {record.ownerKycName || record.ownerKycStatus || '—'}</Text>
              <Text style={styles.meta}>
                Business: {verified(record.kycStatus) ? 'Verified' : record.kycStatus}
              </Text>
              {record.cinNumber ? <Text style={styles.meta}>CIN: {record.cinNumber}</Text> : null}
              {record.panMasked ? <Text style={styles.meta}>PAN: {record.panMasked}</Text> : null}
              {record.udyamNumber ? <Text style={styles.meta}>Udyam: {record.udyamNumber}</Text> : null}
              {record.gstin ? <Text style={styles.meta}>GSTIN: {record.gstin}</Text> : null}
            </View>
          ) : null}
          <View style={styles.gap}>
            {mismatch ? (
              <>
                <Btn
                  label={busy ? 'Applying…' : mismatch.applyLabel}
                  onPress={() => void applyName()}
                  disabled={busy}
                />
                <Btn
                  label="Cancel"
                  tone="outline"
                  onPress={() => {
                    setStep(ownerPhase ? 1 : 2);
                    setMismatch(null);
                    setError('');
                  }}
                />
              </>
            ) : (
              <Btn
                label="Back to verification"
                tone="outline"
                onPress={() => {
                  setStep(1);
                  setMethod(null);
                  setValue('');
                  setMismatch(null);
                  setError('');
                  setResultOk(false);
                }}
              />
            )}
          </View>
        </View>
      ) : null}
    </Panel>
  );
}

function useStyles() {
  const c = useConsoleColors();
  return createConsoleStyles({
    panel: { gap: 12 },
    rowBetween: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 },
    hint: { flex: 1, fontFamily: fonts.regular, fontSize: 13, color: c.muted, lineHeight: 18 },
    stepBlock: { gap: 10 },
    stepTitle: { fontFamily: fonts.semiBold, fontSize: 15, color: c.ink },
    statusBox: {
      gap: 4,
      padding: 12,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.surface,
    },
    meta: { fontFamily: fonts.regular, fontSize: 13, color: c.ink },
    gap: { gap: 8 },
    methodRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingVertical: 14,
      paddingHorizontal: 14,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.card,
    },
    methodLabel: { fontFamily: fonts.semiBold, fontSize: 15, color: c.ink },
    chevron: { fontFamily: fonts.regular, fontSize: 16, color: c.muted },
    warn: {
      fontFamily: fonts.regular,
      fontSize: 13,
      lineHeight: 18,
      color: c.ink,
      padding: 12,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: '#f0d5c8',
      backgroundColor: '#fff8f5',
    },
    mismatchBox: {
      gap: 4,
      padding: 12,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: '#f0d5c8',
      backgroundColor: '#fff8f5',
    },
  });
}
