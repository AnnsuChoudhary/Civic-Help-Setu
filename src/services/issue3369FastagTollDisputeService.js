/**
 * issue3369FastagTollDisputeService.js
 *
 * Issue #3369: National Highway Toll Exemption and FASTag Blacklist Dispute Guide.
 *
 * Helps road users understand notified toll exemptions, separate exemption
 * categories from technical tag issues and disputed deductions, and prepare
 * a complaint with transaction/vehicle-document checklists without requesting
 * banking or portal credentials.
 */

export const OFFICIAL_FASTAG_SOURCES = Object.freeze({
  nhaiUrl: 'https://nhai.gov.in',
  ihmclUrl: 'https://ihmcl.co.in',
  helpline: '1033 (National Highway Helpline)',
  lastVerified: '2026-03-01',
});

export const POLICY_VS_DISCRETION_NOTE =
  'A policy exemption is strictly governed by notified National Highways Fee Rules (e.g., exempted categories or local-pass notifications). A toll-plaza operator’s on-the-spot concession or discretionary decision is not a statutory policy exemption.';

export const PRIVACY_NOTICE =
  'Never share FASTag wallet passwords, bank PINs, OTPs, or full card/account numbers when preparing a toll dispute.';

export const DISPUTE_CATEGORIES = Object.freeze({
  EXEMPTION_CATEGORY: 'exemption_category',
  TECHNICAL_TAG_ISSUE: 'technical_tag_issue',
  DISPUTED_DEDUCTION: 'disputed_deduction',
});

export const FASTAG_DISPUTE_ROUTES = Object.freeze([
  {
    category: DISPUTE_CATEGORIES.EXEMPTION_CATEGORY,
    title: 'Notified Toll Exemption / Exemption Denial',
    summary:
      'Applies to categories explicitly exempted under National Highways Fee (Determination of Rates and Collection) Rules or notified local-resident passes.',
    primaryRoute: 'NHAI / IHMCL & Toll Plaza Project Director (and 1033 Helpline)',
    policyDistinction: POLICY_VS_DISCRETION_NOTE,
  },
  {
    category: DISPUTE_CATEGORIES.TECHNICAL_TAG_ISSUE,
    title: 'FASTag Blacklist, Low-Balance Sync, or Technical Tag Issue',
    summary:
      'Tag flagged as blacklisted/hotlisted due to KYC pending, insufficient balance, or issuer-bank sync delay.',
    primaryRoute: 'FASTag Issuer Bank Customer Care / Official Issuer Bank Portal',
    policyDistinction: 'Resolved through issuer-bank KYC/wallet status verification, not plaza discretion.',
  },
  {
    category: DISPUTE_CATEGORIES.DISPUTED_DEDUCTION,
    title: 'Incorrect or Duplicate FASTag Toll Deduction',
    summary:
      'Double deduction, wrong vehicle-class charge, or deduction without crossing the plaza.',
    primaryRoute: 'FASTag Issuer Bank Chargeback / Dispute Desk & 1033 Helpline',
    policyDistinction: 'Requires transaction ID, plaza name, timestamp, and vehicle RC copy for bank/IHMCL reconciliation.',
  },
]);

export const DISPUTE_CHECKLIST = Object.freeze([
  'FASTag Transaction ID / Reference Number and date-time of crossing',
  'Toll Plaza name and direction of travel',
  'Vehicle Registration Certificate (RC) copy showing vehicle class',
  'Screenshot/SMS alert of the deduction or blacklist status (with sensitive account/OTP details masked)',
  'Copy of exemption/local-pass document (only if claiming a notified policy exemption)',
]);

/**
 * Returns FASTag/toll dispute guidance, optionally filtered by category.
 */
export function getFastagDisputeGuidance(category = null) {
  const routes = category
    ? FASTAG_DISPUTE_ROUTES.filter((r) => r.category === category)
    : FASTAG_DISPUTE_ROUTES;

  return {
    officialSources: OFFICIAL_FASTAG_SOURCES,
    policyVsDiscretionNote: POLICY_VS_DISCRETION_NOTE,
    privacyNotice: PRIVACY_NOTICE,
    routes,
    checklist: DISPUTE_CHECKLIST,
  };
}
