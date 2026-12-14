'use client';

import { BusinessKycWizard } from '@/components/business/BusinessKycWizard';

/** Local UI preview — no login. Do not use for real verification. */
export default function KycPreviewPage() {
  return (
    <BusinessKycWizard
      businessName="VLP Technologies"
      dashboardHref="/"
      canSubmit
      onSubmitCheck={async (method, value) => {
        await new Promise((resolve) => setTimeout(resolve, 600));
        if (method === 'gstin') {
          return {
            success: true,
            message: 'GSTIN saved.',
            kycStatus: 'pending',
            kycMethod: null,
            kycLegalName: null,
            panMasked: null,
            udyamNumber: null,
            gstin: value.trim().toUpperCase(),
            gstStatus: 'Active',
          };
        }
        return {
          success: true,
          message: 'Verified as SATYAM KUMAR.',
          kycStatus: 'verified',
          kycMethod: method,
          kycLegalName: 'SATYAM KUMAR',
          panMasked: method === 'pan' ? `XXXXX${value.trim().toUpperCase().slice(5, 9)}X` : null,
          udyamNumber: method === 'udyam' ? value.trim().toUpperCase() : null,
          gstin: null,
          gstStatus: null,
        };
      }}
    />
  );
}
