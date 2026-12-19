/**
 * Reusable test & evaluation fixtures for School Transfer Certificate and
 * Inter-State Admission Equivalence Guide (#3831).
 *
 * Covers:
 * - Boundary cases (exact 180-day freshness vs 181-day expiry, Class VIII vs IX transition)
 * - Expired sources & stale links
 * - Duplicate records (rules, authorities, and user reports)
 * - Conflicting rules & changed notices
 * - Unavailable services / missing coverage
 */

import { RECORD_STATUSES } from './schoolTransferEquivalenceData.js';

export const FIXTURE_REFERENCE_DATE = '2026-12-19';

export const BOUNDARY_FRESHNESS_FIXTURES = Object.freeze([
  {
    id: 'fixture-exact-180-days',
    title: 'Exact 180-Day Boundary Rule (Still Active)',
    jurisdiction: { level: 'state', state: 'Karnataka', district: null },
    schemeOrExamYear: '2026–27 Cycle',
    authorityId: 'karnataka-kseab',
    issuingAuthority: 'KSEAB Karnataka',
    officialSourceUrl: 'https://kseab.karnataka.gov.in',
    effectiveDate: '2026-06-22',
    lastVerifiedDate: '2026-06-22', // exactly 180 days before 2026-12-19
    status: RECORD_STATUSES.ACTIVE,
    applicableGradeBands: ['secondary_9_10'],
    transferTimings: ['start_of_year'],
    recordScenarios: ['complete_records'],
    feeInfo: { amountText: '₹0 verified', feeSourceUrl: 'https://kseab.karnataka.gov.in', feeVerifiedDate: '2026-06-22', status: RECORD_STATUSES.ACTIVE },
    procedureSteps: [],
    requiredDocuments: [],
    unavailableFields: [],
    nonGuaranteeNote: 'Guidance only.',
  },
  {
    id: 'fixture-181-days-expired',
    title: '181-Day Boundary Rule (Expired)',
    jurisdiction: { level: 'state', state: 'Karnataka', district: null },
    schemeOrExamYear: '2026–27 Cycle',
    authorityId: 'karnataka-kseab',
    issuingAuthority: 'KSEAB Karnataka',
    officialSourceUrl: 'https://kseab.karnataka.gov.in',
    effectiveDate: '2026-06-21',
    lastVerifiedDate: '2026-06-21', // 181 days before 2026-12-19
    status: RECORD_STATUSES.ACTIVE,
    applicableGradeBands: ['secondary_9_10'],
    transferTimings: ['start_of_year'],
    recordScenarios: ['complete_records'],
    feeInfo: { amountText: '₹0 verified', feeSourceUrl: 'https://kseab.karnataka.gov.in', feeVerifiedDate: '2026-06-21', status: RECORD_STATUSES.ACTIVE },
    procedureSteps: [],
    requiredDocuments: [],
    unavailableFields: [],
    nonGuaranteeNote: 'Guidance only.',
  },
  {
    id: 'fixture-stale-link',
    title: 'Broken / Stale Official Link Fixture',
    jurisdiction: { level: 'state', state: 'Goa', district: null },
    schemeOrExamYear: '2026–27 Cycle',
    authorityId: 'goa-gbshse',
    issuingAuthority: 'Goa Board of Secondary & Higher Secondary Education',
    officialSourceUrl: 'https://gbshse.in/stale-notice.pdf',
    effectiveDate: '2026-10-01',
    lastVerifiedDate: '2026-12-01',
    linkHealth: 'unreachable_404',
    status: RECORD_STATUSES.STALE_LINK,
    applicableGradeBands: ['secondary_9_10'],
    transferTimings: ['mid_year'],
    recordScenarios: ['complete_records'],
    feeInfo: { amountText: 'Unavailable', feeSourceUrl: 'https://gbshse.in', feeVerifiedDate: null, status: RECORD_STATUSES.UNAVAILABLE },
    procedureSteps: [],
    requiredDocuments: [],
    unavailableFields: ['Original circular PDF returned 404 during link check'],
    nonGuaranteeNote: 'Guidance only.',
  },
]);

export const DUPLICATE_RECORD_FIXTURES = Object.freeze([
  {
    id: 'dup-rule-a',
    title: 'RTE Section 5 TC Issuance Rule',
    jurisdiction: { level: 'national', state: 'All India', district: null },
    schemeOrExamYear: '2026–27',
    officialSourceUrl: 'https://dsel.education.gov.in/rte',
    lastVerifiedDate: '2026-12-10',
  },
  {
    id: 'dup-rule-a',
    title: 'RTE Section 5 TC Issuance Rule (Duplicate ID)',
    jurisdiction: { level: 'national', state: 'All India', district: null },
    schemeOrExamYear: '2026–27',
    officialSourceUrl: 'https://dsel.education.gov.in/rte',
    lastVerifiedDate: '2026-12-10',
  },
  {
    id: 'dup-rule-b',
    title: 'RTE Section 5 TC Issuance Rule',
    jurisdiction: { level: 'national', state: 'All India', district: null },
    schemeOrExamYear: '2026–27',
    officialSourceUrl: 'https://dsel.education.gov.in/rte/',
    lastVerifiedDate: '2026-12-10',
  },
]);

export const UNAVAILABLE_SERVICE_FIXTURE = Object.freeze({
  id: 'fixture-unavailable-state',
  title: 'Sikkim State Transfer Circular (Unavailable)',
  jurisdiction: { level: 'state', state: 'Sikkim', district: null },
  schemeOrExamYear: '2026–27',
  authorityId: 'sikkim-ed',
  issuingAuthority: 'Education Department, Government of Sikkim',
  officialSourceUrl: 'https://sikkim.gov.in',
  effectiveDate: null,
  lastVerifiedDate: null,
  status: RECORD_STATUSES.UNAVAILABLE,
  applicableGradeBands: ['elementary_1_8'],
  transferTimings: ['mid_year'],
  recordScenarios: ['missing_tc'],
  feeInfo: { amountText: 'Unavailable', feeSourceUrl: 'https://sikkim.gov.in', feeVerifiedDate: null, status: RECORD_STATUSES.UNAVAILABLE },
  procedureSteps: [],
  requiredDocuments: [],
  unavailableFields: ['State-specific mid-year countersignature portal unavailable'],
  nonGuaranteeNote: 'Guidance only.',
});
