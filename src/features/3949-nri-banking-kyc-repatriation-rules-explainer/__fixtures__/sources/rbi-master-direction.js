/**
 * RBI Master Direction on NRI Sources Fixture
 * 
 * Official RBI master direction governing NRE, NRO, and FCNR accounts.
 * Primary regulatory source distinguishing RBI regulations from bank-specific policies.
 */

import { createSource, validateSource, checkSourceFreshness, getStaleWarning } from '../../schemas/source-schema.js';

const rbiMasterDirection = createSource({
  id: 'src_rbi_001',
  title: 'RBI Master Direction - NRI Accounts',
  issuingAuthority: 'Reserve Bank of India',
  canonicalUrl: 'https://www.rbi.org.in/Scripts/NotificationUser.aspx?Id=2092',
  effectiveDate: '2023-07-01',
  lastVerified: '2025-12-20T00:00:00Z',
  verifiedBy: 'nsoc26-team',
  verificationStatus: 'fresh',
  sourceType: 'regulation',
  summary: 'Master Direction on NRE/FCNR(B)/NRO Accounts (July 2023). Governs account conversions, KYC, and repatriation rules for NRIs.',
  applicableTo: [
    { countryCode: 'IN', accountType: 'NRE' },
    { countryCode: 'IN', accountType: 'NRO' },
    { countryCode: 'IN', accountType: 'FCNR' },
  ],
  version: '2023-07-01',
  reviewerNotes: 'Last verified December 2025. Next verification due July 2026 (365-day TTL).',
  createdAt: '2023-07-01T00:00:00Z',
  freshnessTtlDays: 365,
  regulationType: 'rbi',
});

const validationErrors = validateSource(rbiMasterDirection);
console.log('RBI Master Direction validation errors:', validationErrors);
const freshness = checkSourceFreshness(rbiMasterDirection.lastVerified, rbiMasterDirection.freshnessTtlDays);
console.log('RBI Master Direction freshness:', freshness);
const staleWarning = getStaleWarning(rbiMasterDirection.lastVerified, rbiMasterDirection.freshnessTtlDays);
console.log('Stale warning:', staleWarning);

export default rbiMasterDirection;
export { validationErrors as rbiMasterDirectionValidationErrors, freshness as rbiMasterDirectionFreshness, staleWarning as rbiMasterDirectionStaleWarning };