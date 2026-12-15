'use client';

import { BusinessKycWizard } from '@/components/business/BusinessKycWizard';

/** Local UI preview — no login. Do not use for real verification. */
export default function KycPreviewPage() {
  return (
    <BusinessKycWizard
      businessName="VLP Technologies"
      dashboardHref="/"
      canSubmit
      initialRecord={{
        kycStatus: 'pending',
        kycMethod: null,
        kycLegalName: null,
        panMasked: null,
        udyamNumber: null,
        gstin: null,
        gstStatus: null,
        entityType: null,
        ownerKycStatus: null,
        ownerKycName: null,
      }}
      onStartOwnerDigilocker={async () => {
        await new Promise((resolve) => setTimeout(resolve, 400));
        return {
          success: true,
          url: '/business/kyc-preview?ownerKyc=return',
          verificationId: 'preview',
          message: 'Preview only',
        };
      }}
      onCompleteOwnerDigilocker={async () => {
        await new Promise((resolve) => setTimeout(resolve, 400));
        return {
          success: true,
          message:
            'Name from Aadhaar: SATYAM KUMAR. This matches the owner details on this account. Continue with the next step on screen.',
          kycStatus: 'pending',
          kycMethod: null,
          kycLegalName: null,
          panMasked: null,
          udyamNumber: null,
          gstin: null,
          gstStatus: null,
          entityType: 'proprietorship',
          ownerKycStatus: 'verified',
          ownerKycName: 'SATYAM KUMAR',
        };
      }}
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
            entityType: 'proprietorship',
            ownerKycStatus: 'verified',
            ownerKycName: 'SATYAM KUMAR',
          };
        }
        return {
          success: true,
          message: 'Business verified as SATYAM KUMAR.',
          kycStatus: 'verified',
          kycMethod: method,
          kycLegalName: 'SATYAM KUMAR',
          panMasked: method === 'pan' ? `XXXXX${value.trim().toUpperCase().slice(5, 9)}X` : null,
          udyamNumber: method === 'udyam' ? value.trim().toUpperCase() : null,
          gstin: null,
          gstStatus: null,
          cinNumber: method === 'cin' ? value.trim().toUpperCase() : null,
          entityType: 'proprietorship',
          ownerKycStatus: 'verified',
          ownerKycName: 'SATYAM KUMAR',
        };
      }}
      onSetEntityType={async (entityType) => {
        await new Promise((resolve) => setTimeout(resolve, 300));
        return {
          success: true,
          message: 'Business type saved. Continue verification.',
          kycStatus: 'pending',
          kycMethod: null,
          kycLegalName: null,
          panMasked: null,
          udyamNumber: null,
          gstin: null,
          gstStatus: null,
          entityType,
          ownerKycStatus: null,
          ownerKycName: null,
        };
      }}
    />
  );
}
