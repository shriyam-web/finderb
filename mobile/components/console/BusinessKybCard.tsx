import { useEffect, useMemo, useRef, useState } from 'react';
import { AppState, Linking, Pressable, Text, View } from 'react-native';
import { fonts } from '../../constants/typography';
import { useConsoleColors } from '../../constants/consoleColors';
import { useMerchantConsole } from '../../context/MerchantConsoleContext';
import { isFailure, type ConsoleOverview } from '../../lib/merchantConsoleApi';
import {
  BUSINESS_ENTITY_TYPES,
  businessEntityTypeLabel,
  businessVerifyPath,
  businessVerifyPathHint,
  normalizeBusinessEntityType,
  type BusinessEntityTypeId,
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
    hint: 'Enter the PAN linked to this business owner.',
    placeholder: 'ABCDE1234F',
  },
  udyam: {
    label: 'Udyam',
    title: 'Enter Udyam number',
    hint: 'Enter the Udyam registration for this business.',
    placeholder: 'UDYAM-UP-43-1234567',
  },
  gstin: {
    label: 'GSTIN',
    title: 'Enter GSTIN',
    hint: 'Optional. You can add this for the listing.',
    placeholder: '22AAAAA0000A1Z5',
  },
  cin: {
    label: 'CIN',
    title: 'Enter company CIN',
    hint: 'Enter the company CIN registered with MCA.',
    placeholder: 'U72900KA2015PTC082988',
  },
};

function verified(status?: string | null) {
  return /^(verified|approved)$/i.test(status || '');
}

function ownerOk(status?: string | null) {
  return /^(verified)$/i.test(status || '');
}

function methodsForPath(path: BusinessVerifyPath, entityType?: string | null): CheckKind[] {
  if (path === 'company_cin') return ['cin', 'gstin'];
  if (path === 'entity_id') {
    const id = normalizeBusinessEntityType(entityType);
    if (id === 'partnership') return ['pan', 'udyam', 'gstin'];
    return ['pan', 'gstin'];
  }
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
  const [resultOk, setResultOk] = useState(false);
  const [ownerPhase, setOwnerPhase] = useState(false);
  const waitingDigilocker = useRef(false);
  const [awaitingDigilockerReturn, setAwaitingDigilockerReturn] = useState(false);
  const [confirmingOwner, setConfirmingOwner] = useState(false);
  const [pickedEntityType, setPickedEntityType] = useState<BusinessEntityTypeId | null>(
    normalizeBusinessEntityType(o.business.entityType),
  );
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
  const checks = useMemo(
    () => methodsForPath(path, record.entityType),
    [path, record.entityType],
  );
  const selected = method ? CHECK_META[method] : null;
  const isVerified = verified(record.kycStatus);
  const isInReview = /^(pending_review|submitted|owner_verified)$/i.test(record.kycStatus || '');
  const isOwnerVerified = ownerOk(record.ownerKycStatus);
  const hasEntityType = Boolean(normalizeBusinessEntityType(record.entityType));

  useEffect(() => {
    const next = {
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
    };
    setRecord(next);
    if (o.kycMessage) setMessage(o.kycMessage);
    setPickedEntityType(normalizeBusinessEntityType(o.business.entityType));

    // Restore terminal states from the server so reopening never looks incomplete.
    if (verified(next.kycStatus) || /^(pending_review|submitted)$/i.test(next.kycStatus || '')) {
      setStep(3);
      setResultOk(true);
      setMethod(null);
      setValue('');
      setError('');
      if (!o.kycMessage) {
        setMessage(
          verified(next.kycStatus)
            ? next.kycLegalName
              ? `Business verified as ${next.kycLegalName}.`
              : 'This business is verified.'
            : 'Verification is under review.',
        );
      }
    }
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
    result: KybOk | { success: false; error: string; code?: string },
    fromOwner = false,
  ) => {
    setOwnerPhase(fromOwner);
    if (isFailure(result) || result.success === false) {
      setError((result as { error: string }).error || 'Verification failed.');
      setResultOk(false);
      setStep(3);
      return;
    }
    const ok = result as KybOk;
    setRecord({
      kycStatus: ok.kycStatus,
      kycMethod: ok.kycMethod,
      kycLegalName: ok.kycLegalName,
      panMasked: ok.panMasked,
      udyamNumber: ok.udyamNumber,
      gstin: ok.gstin,
      gstStatus: ok.gstStatus,
      cinNumber: ok.cinNumber || null,
      entityType: ok.entityType ?? record.entityType,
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
    let result: KybOk | { success: false; error: string; code?: string } = {
      success: false,
      error: 'DigiLocker is still pending.',
    };
    for (let attempt = 0; attempt < 3; attempt++) {
      result = (await run<KybOk>('completeOwnerDigilocker', {})) as
        | KybOk
        | { success: false; error: string; code?: string };
      if (!isFailure(result) && (result as KybOk).success) break;
      const pending = /pending|still preparing|wait a few seconds/i.test(
        (result as { error?: string }).error || '',
      );
      if (!pending || attempt === 2) break;
      await new Promise((resolve) => setTimeout(resolve, 1500 * (attempt + 1)));
    }
    waitingDigilocker.current = false;
    setAwaitingDigilockerReturn(false);
    setConfirmingOwner(false);
    setBusy(false);
    handleResult(result as KybOk | { success: false; error: string }, true);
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
    if (!isOwner || busy || !hasEntityType) return;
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
    setAwaitingDigilockerReturn(true);
    const opened = await Linking.openURL(result.url);
    if (!opened) {
      waitingDigilocker.current = false;
      setAwaitingDigilockerReturn(false);
      notify('Could not open DigiLocker. Try again.');
    }
  };

  const saveEntityType = async () => {
    if (!isOwner || busy || !pickedEntityType) return;
    setBusy(true);
    setError('');
    const result = await run<KybOk>('setEntityTypeForKyc', { entityType: pickedEntityType });
    setBusy(false);
    if (isFailure(result) || !result.success) {
      setError((result as { error?: string }).error || 'Could not save business type.');
      return;
    }
    const ok = result as KybOk;
    setRecord((prev) => ({
      ...prev,
      entityType: ok.entityType || pickedEntityType,
      kycStatus: ok.kycStatus || prev.kycStatus,
      ownerKycStatus: ok.ownerKycStatus || prev.ownerKycStatus,
      ownerKycName: ok.ownerKycName || prev.ownerKycName,
    }));
    await refresh();
  };

  const submit = async () => {
    if (!isOwner || !method || busy || !value.trim()) return;
    setBusy(true);
    setError('');
    const result = await run<KybOk>('verifyKyb', { method, value: value.trim() });
    setBusy(false);
    handleResult(result as KybOk | { success: false; error: string }, false);
    if (!isFailure(result) && (result as KybOk).success) await refresh();
  };

  return (
    <Panel style={styles.panel}>
      <View style={styles.rowBetween}>
        <Text style={styles.stepTitle}>Business verification</Text>
        <Tag
          label={
            isVerified
              ? 'Verified'
              : !hasEntityType
                ? 'Business type'
                : !isOwnerVerified
                  ? 'Step 1'
                  : step === 1
                    ? 'Continue'
                    : `Step ${step}`
          }
          tone={isVerified ? 'success' : 'warning'}
        />
      </View>

      {!isOwner ? (
        <Text style={styles.hint}>Only the business owner can run verification.</Text>
      ) : null}

      {step === 1 ? (
        <View style={styles.stepBlock}>
          {isVerified || isInReview ? (
            <>
              <Text style={styles.stepTitle}>{isVerified ? 'Verified' : 'Under review'}</Text>
              <Text style={styles.hint}>
                {message ||
                  (isVerified
                    ? 'This business is already verified on FinderB.'
                    : 'Verification is under review. You do not need to submit again.')}
              </Text>
              <View style={styles.statusBox}>
                <Text style={styles.meta}>
                  Owner:{' '}
                  {ownerOk(record.ownerKycStatus)
                    ? record.ownerKycName || 'Verified'
                    : 'Not verified'}
                </Text>
                <Text style={styles.meta}>
                  Business: {isVerified ? 'Verified' : isInReview ? 'Under review' : 'Not verified'}
                </Text>
                {record.entityType ? (
                  <Text style={styles.meta}>Type: {businessEntityTypeLabel(record.entityType)}</Text>
                ) : null}
                {record.kycLegalName ? (
                  <Text style={styles.meta}>Registered name: {record.kycLegalName}</Text>
                ) : null}
                {record.panMasked ? <Text style={styles.meta}>PAN: {record.panMasked}</Text> : null}
                {record.udyamNumber ? (
                  <Text style={styles.meta}>Udyam: {record.udyamNumber}</Text>
                ) : null}
                {record.gstin ? (
                  <Text style={styles.meta}>
                    GSTIN: {record.gstin}
                    {record.gstStatus ? ` · ${record.gstStatus}` : ''}
                  </Text>
                ) : null}
                {record.cinNumber ? <Text style={styles.meta}>CIN: {record.cinNumber}</Text> : null}
              </View>
            </>
          ) : !hasEntityType ? (
            <>
              <Text style={styles.stepTitle}>Select business type</Text>
              <Text style={styles.hint}>
                Choose how this business is registered. This decides the next verification steps. You
                cannot change this later from here — pick carefully.
              </Text>
              <View style={styles.gap}>
                {BUSINESS_ENTITY_TYPES.map((type) => {
                  const selectedType = pickedEntityType === type.id;
                  return (
                    <Pressable
                      key={type.id}
                      onPress={() => setPickedEntityType(type.id)}
                      style={[styles.methodRow, selectedType ? styles.entitySelected : null]}
                    >
                      <View style={{ flex: 1 }}>
                        <Text style={styles.methodLabel}>{type.label}</Text>
                        <Text style={styles.meta}>{type.hint}</Text>
                      </View>
                    </Pressable>
                  );
                })}
                <Btn
                  label={busy ? 'Saving…' : 'Continue'}
                  onPress={() => void saveEntityType()}
                  disabled={!isOwner || busy || !pickedEntityType}
                />
              </View>
            </>
          ) : !isOwnerVerified ? (
            <>
              <Text style={styles.stepTitle}>Step 1 — Verify the owner</Text>
              <Text style={styles.hint}>
                Confirm the owner’s identity with DigiLocker to continue. Business type:{' '}
                {businessEntityTypeLabel(record.entityType)}.
              </Text>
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
                {awaitingDigilockerReturn || confirmingOwner ? (
                  <Btn
                    label={confirmingOwner ? 'Checking DigiLocker…' : 'I finished DigiLocker — continue'}
                    tone="outline"
                    onPress={() => void finishOwner()}
                    disabled={!isOwner || busy || confirmingOwner}
                  />
                ) : null}
              </View>
            </>
          ) : (
            <>
              <Text style={styles.stepTitle}>Continue verification</Text>
              <Text style={styles.hint}>
                Business type: {businessEntityTypeLabel(record.entityType)}.{' '}
                {businessVerifyPathHint(record.entityType)}
              </Text>
              <View style={styles.gap}>
                {path === 'manual_only' ? (
                  <Text style={styles.warn}>
                    This business type needs a FinderB review for the public tick. Contact support,
                    or an admin can mark verified after a check. You can still save a GSTIN.
                  </Text>
                ) : null}
                {path === 'proprietor_id' ? (
                  <View style={styles.infoBox}>
                    <Text style={styles.infoText}>
                      For sole proprietorship, verify with PAN or Udyam. GSTIN is optional.
                    </Text>
                  </View>
                ) : null}
                {path === 'entity_id' ? (
                  <View style={styles.infoBox}>
                    <Text style={styles.infoText}>
                      Use the entity PAN (not a personal PAN) or an active GSTIN whose registered
                      name matches this listing.
                    </Text>
                  </View>
                ) : null}
                {path === 'company_cin' ? (
                  <View style={styles.infoBox}>
                    <Text style={styles.infoText}>
                      Enter the company CIN. DigiLocker date of birth must match an MCA director.
                      GSTIN is optional.
                    </Text>
                  </View>
                ) : null}
                {checks.map((id) => (
                  <Pressable
                    key={id}
                    onPress={() => {
                      setMethod(id);
                      setValue('');
                      setError('');
                      setStep(2);
                    }}
                    style={styles.methodRow}
                  >
                    <Text style={styles.methodLabel}>{CHECK_META[id].label}</Text>
                    <Text style={styles.chevron}>→</Text>
                  </Pressable>
                ))}
              </View>
            </>
          )}
        </View>
      ) : null}

      {step === 2 && selected && method ? (
        <View style={styles.stepBlock}>
          <Pressable
            onPress={() => {
              setStep(1);
              setMethod(null);
              setValue('');
              setError('');
            }}
            hitSlop={8}
          >
            <Text style={styles.backLink}>← Back</Text>
          </Pressable>
          <Text style={styles.stepTitle}>
            {method === 'pan' && path === 'entity_id' ? 'Enter entity PAN' : selected.title}
          </Text>
          <Text style={styles.hint}>
            {method === 'pan' && path === 'entity_id'
              ? 'Enter the firm / LLP / trust PAN for this business (not the owner’s personal PAN).'
              : method === 'gstin' && path === 'entity_id'
                ? 'Active GSTIN whose registered name matches this listing. The PAN inside GSTIN must match this business type.'
                : selected.hint}
          </Text>
          <Field
            label={selected.label}
            value={value}
            onChangeText={(text) => setValue(text.toUpperCase())}
            autoCapitalize="characters"
            placeholder={selected.placeholder}
          />
          <Btn
            label={
              busy
                ? 'Verifying…'
                : method === 'gstin' && path !== 'entity_id'
                  ? 'Save GSTIN'
                  : 'Verify my business'
            }
            onPress={() => void submit()}
            disabled={!isOwner || busy || !value.trim()}
          />
        </View>
      ) : null}

      {step === 3 ? (
        <View style={styles.stepBlock}>
          <Text style={styles.stepTitle}>
            {resultOk && verified(record.kycStatus)
              ? 'Verified'
              : resultOk &&
                  /^(pending_review|owner_verified|submitted)$/i.test(record.kycStatus || '')
                ? 'Under review'
                : resultOk
                  ? 'Saved'
                  : 'Could not verify'}
          </Text>
          <Text style={[styles.hint, !resultOk ? { color: c.danger } : null]}>
            {resultOk ? message || 'Saved.' : error || 'Please try again.'}
          </Text>
          {resultOk ? (
            <View style={styles.statusBox}>
              <Text style={styles.meta}>
                Owner:{' '}
                {ownerOk(record.ownerKycStatus)
                  ? record.ownerKycName || 'Verified'
                  : 'Not verified'}
              </Text>
              <Text style={styles.meta}>
                Business: {verified(record.kycStatus) ? 'Verified' : 'Not verified'}
              </Text>
              {record.entityType ? (
                <Text style={styles.meta}>
                  Type: {businessEntityTypeLabel(record.entityType)}
                </Text>
              ) : null}
              {record.kycLegalName ? (
                <Text style={styles.meta}>Registered name: {record.kycLegalName}</Text>
              ) : null}
              {record.cinNumber ? <Text style={styles.meta}>CIN: {record.cinNumber}</Text> : null}
              {record.panMasked ? <Text style={styles.meta}>PAN: {record.panMasked}</Text> : null}
              {record.udyamNumber ? (
                <Text style={styles.meta}>Udyam: {record.udyamNumber}</Text>
              ) : null}
              {record.gstin ? (
                <Text style={styles.meta}>
                  GSTIN: {record.gstin}
                  {record.gstStatus ? ` · ${record.gstStatus}` : ''}
                </Text>
              ) : null}
            </View>
          ) : null}
          <View style={styles.gap}>
            {!resultOk ? (
              <Btn
                label="Try again"
                onPress={() => {
                  setStep(ownerPhase || !method ? 1 : 2);
                  setError('');
                  setResultOk(false);
                }}
              />
            ) : null}
            {resultOk && ownerOk(record.ownerKycStatus) && !verified(record.kycStatus) ? (
              <Btn
                label="Proceed"
                onPress={() => {
                  setStep(1);
                  setMethod(null);
                  setValue('');
                  setError('');
                  setMessage('');
                  setResultOk(false);
                  setOwnerPhase(false);
                }}
              />
            ) : null}
            {!resultOk ? (
              <Btn
                label="Back to verification"
                tone="outline"
                onPress={() => {
                  setStep(1);
                  setMethod(null);
                  setValue('');
                  setError('');
                  setMessage('');
                  setResultOk(false);
                  setOwnerPhase(false);
                }}
              />
            ) : null}
          </View>
        </View>
      ) : null}

      <Text style={styles.powered}>Powered by Cashfree Secure ID</Text>
    </Panel>
  );
}

const useStyles = createConsoleStyles((c) => ({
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
    borderColor: c.line,
    backgroundColor: c.sunken,
  },
  meta: { fontFamily: fonts.regular, fontSize: 13, color: c.ink, lineHeight: 18 },
  backLink: { fontFamily: fonts.regular, fontSize: 13, color: c.muted, marginBottom: 4 },
  infoBox: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: c.line,
    backgroundColor: c.sunken,
  },
  infoText: { fontFamily: fonts.regular, fontSize: 13, color: c.ink, lineHeight: 18 },
  powered: {
    marginTop: 4,
    fontFamily: fonts.regular,
    fontSize: 11,
    color: c.muted,
    textAlign: 'center',
  },
  gap: { gap: 8 },
  methodRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: c.line,
    backgroundColor: c.card,
  },
  entitySelected: {
    borderColor: c.primary,
    backgroundColor: c.primarySoft,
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
    borderColor: c.warningSoft,
    backgroundColor: c.warningSoft,
  },
}));
