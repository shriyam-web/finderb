'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { getOwnedBusiness } from '@/app/actions/business';
import { applyKybNameAndSubmit, submitBusinessKyb } from '@/app/actions/businessKyb';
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
  };
}

export default function KYCPage({ params }: { params: Promise<{ id: string }> }) {
  const router = useRouter();
  const [businessId, setBusinessId] = useState<string | null>(null);
  const [businessName, setBusinessName] = useState('');
  const [record, setRecord] = useState<KybView | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    params.then(async ({ id }) => {
      setBusinessId(id);
      const result = await getOwnedBusiness(id);
      if (result.success && result.business) {
        const business = result.business;
        setBusinessName(business.businessName || business.name || 'Your business');
        setRecord({
          kycStatus: business.kycStatus || 'pending',
          kycMethod: business.kycMethod || null,
          kycLegalName: business.kycLegalName || null,
          panMasked: business.panMasked || null,
          udyamNumber: business.udyamNumber || null,
          gstin: business.gstin || null,
          gstStatus: business.gstStatus || null,
        });
      }
      setReady(true);
    });
  }, [params]);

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
      onExit={() => router.push('/business/dashboard')}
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
