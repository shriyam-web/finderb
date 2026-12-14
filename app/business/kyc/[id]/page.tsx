'use client';

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { getOwnedBusiness } from '@/app/actions/business';
import {
  applyKybNameAndSubmit,
  completeBusinessOwnerDigilocker,
  startBusinessOwnerDigilocker,
  submitBusinessKyb,
} from '@/app/actions/businessKyb';
import {
  BusinessKycWizard,
  type KybView,
} from '@/components/business/BusinessKycWizard';

function mapKybResult(result: Awaited<ReturnType<typeof submitBusinessKyb>>) {
  if (!result.success) {
    if (result.code === 'NAME_MISMATCH') {
      return {
        success: false as const,
        code: 'NAME_MISMATCH' as const,
        error: result.error,
        registeredName: result.registeredName,
        applyField: result.applyField,
        applyLabel: result.applyLabel,
      };
    }
    return { success: false as const, error: result.error };
  }
  return {
    success: true as const,
    message: result.message,
    kycStatus: result.kycStatus,
    kycMethod: result.kycMethod,
    kycLegalName: result.kycLegalName,
    panMasked: result.panMasked,
    udyamNumber: result.udyamNumber,
    gstin: result.gstin,
    gstStatus: result.gstStatus,
    cinNumber: result.cinNumber,
    entityType: result.entityType,
    ownerKycStatus: result.ownerKycStatus,
    ownerKycName: result.ownerKycName,
  };
}

function mapOwnedToView(business: Record<string, unknown>): KybView {
  return {
    kycStatus: String(business.kycStatus || 'pending'),
    kycMethod: (business.kycMethod as string) || null,
    kycLegalName: (business.kycLegalName as string) || null,
    panMasked: (business.panMasked as string) || null,
    udyamNumber: (business.udyamNumber as string) || null,
    gstin: (business.gstin as string) || null,
    gstStatus: (business.gstStatus as string) || null,
    cinNumber: (business.cinNumber as string) || null,
    entityType: (business.entityType as string) || null,
    ownerKycStatus: (business.ownerKycStatus as string) || null,
    ownerKycName: (business.ownerKycName as string) || null,
  };
}

function KYCPageInner({ businessIdParam }: { businessIdParam: Promise<{ id: string }> }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [businessId, setBusinessId] = useState<string | null>(null);
  const [businessName, setBusinessName] = useState('');
  const [record, setRecord] = useState<KybView | null>(null);
  const [ready, setReady] = useState(false);
  const autoCompleteOwner = searchParams.get('ownerKyc') === 'return';

  useEffect(() => {
    businessIdParam.then(async ({ id }) => {
      setBusinessId(id);
      const result = await getOwnedBusiness(id);
      if (result.success && result.business) {
        const business = result.business as Record<string, unknown>;
        setBusinessName(String(business.businessName || business.name || 'Your business'));
        setRecord(mapOwnedToView(business));
      }
      setReady(true);
    });
  }, [businessIdParam]);

  if (!ready) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center font-sans text-sm text-[#666]">
        Loading…
      </div>
    );
  }

  return (
    <BusinessKycWizard
      businessName={businessName}
      initialRecord={record}
      canSubmit={Boolean(businessId)}
      autoCompleteOwner={autoCompleteOwner}
      onExit={() => router.push('/business/dashboard')}
      onStartOwnerDigilocker={async () => {
        if (!businessId) return { success: false, error: 'Business not loaded.' };
        return startBusinessOwnerDigilocker(businessId);
      }}
      onCompleteOwnerDigilocker={async () => {
        if (!businessId) return { success: false, error: 'Business not loaded.' };
        const result = mapKybResult(await completeBusinessOwnerDigilocker(businessId));
        if (result.success && autoCompleteOwner) {
          router.replace(`/business/kyc/${businessId}`);
        }
        return result;
      }}
      onSubmitCheck={async (method, value) => {
        if (!businessId) return { success: false, error: 'Business not loaded.' };
        return mapKybResult(await submitBusinessKyb(businessId, method, value));
      }}
      onApplyName={async (method, value, registeredName, applyField) => {
        if (!businessId) return { success: false, error: 'Business not loaded.' };
        return mapKybResult(
          await applyKybNameAndSubmit(businessId, method, value, registeredName, applyField),
        );
      }}
    />
  );
}

export default function KYCPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[50vh] items-center justify-center font-sans text-sm text-[#666]">
          Loading…
        </div>
      }
    >
      <KYCPageInner businessIdParam={params} />
    </Suspense>
  );
}
