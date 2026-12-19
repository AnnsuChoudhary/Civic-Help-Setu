import { describe, it, expect } from 'vitest';
import {
  NIRAMAYA_SCHEME_RULES,
  NIRAMAYA_SUPPORT_RECORDS,
  NON_GUARANTEE_DISCLAIMER,
} from '../data/niramayaGuideData';
import {
  buildSafeNiramayaAnalyticsEvent,
  buildSafeNiramayaShareUrl,
  evaluateNiramayaEligibility,
  filterNiramayaRules,
  filterSupportRecords,
  getEffectiveRuleState,
  getLocalizedRuleContent,
  hasSensitivePersonalData,
  isSourceStale,
  validateRuleProvenance,
} from './niramayaGuideService';

describe('niramayaGuideService', () => {
  it('validates provenance for every Niramaya rule and support record', () => {
    for (const rule of NIRAMAYA_SCHEME_RULES) {
      const res = validateRuleProvenance(rule);
      expect(res.valid, `${rule.id}: ${res.errors.join('; ')}`).toBe(true);
    }
    for (const rec of NIRAMAYA_SUPPORT_RECORDS) {
      const res = validateRuleProvenance(rec);
      expect(res.valid, `${rec.id}: ${res.errors.join('; ')}`).toBe(true);
    }
  });

  it('evaluates eligibility accurately without promising reimbursement', () => {
    const empty = evaluateNiramayaEligibility({});
    expect(empty.status).toBe('incomplete');
    expect(empty.validationError).toBeTruthy();

    const nonNationalTrust = evaluateNiramayaEligibility({
      disabilityCategory: 'other_rpwd',
      hasUdidOrCertificate: 'yes',
    });
    expect(nonNationalTrust.eligible).toBe(false);
    expect(nonNationalTrust.disclaimer).toBe(NON_GUARANTEE_DISCLAIMER);

    const needsUdid = evaluateNiramayaEligibility({
      disabilityCategory: 'autism',
      hasUdidOrCertificate: 'no',
      incomeTier: 'bpl',
    });
    expect(needsUdid.status).toBe('prerequisite_needed');
    expect(needsUdid.annualContribution).toContain('₹250');

    const eligibleApl = evaluateNiramayaEligibility({
      disabilityCategory: 'cerebral_palsy',
      hasUdidOrCertificate: 'yes',
      incomeTier: 'apl',
    });
    expect(eligibleApl.eligible).toBe(true);
    expect(eligibleApl.annualContribution).toContain('₹500');
    expect(eligibleApl.disclaimer).toBe(NON_GUARANTEE_DISCLAIMER);
  });

  it('detects stale sources and non-active statuses transparently', () => {
    expect(isSourceStale('2026-12-19', '2026-12-19')).toBe(false);
    expect(isSourceStale('2025-01-01', '2026-12-19')).toBe(true);

    const staleState = getEffectiveRuleState(
      { status: 'active', lastVerifiedAt: '2025-01-01' },
      '2026-12-19'
    );
    expect(staleState.isStale).toBe(true);
    expect(staleState.effectiveLabel).toBe('awaiting_reverification');
    expect(staleState.canShowVerifiedDetails).toBe(false);

    const awaitingState = getEffectiveRuleState(
      { status: 'awaiting_verification', lastVerifiedAt: '2026-12-19' },
      '2026-12-19'
    );
    expect(awaitingState.canShowVerifiedDetails).toBe(false);
    expect(awaitingState.transparencyNotice).toContain('Awaiting verification');
  });

  it('filters rules and support records by jurisdiction', () => {
    const keralaRules = filterNiramayaRules({ state: 'Kerala', referenceDate: '2026-12-19' });
    expect(keralaRules.length).toBeGreaterThan(0);

    const keralaSupport = filterSupportRecords({ state: 'Kerala', referenceDate: '2026-12-19' });
    expect(keralaSupport.some((r) => r.id === 'national-tpa-medi-assist')).toBe(true);
    expect(keralaSupport.some((r) => r.id === 'state-kerala-niramaya-facilitation')).toBe(true);
    expect(keralaSupport.some((r) => r.id === 'state-delhi-llc-ro-facilitation')).toBe(false);
  });

  it('provides localized content with clean English fallback', () => {
    const rule = NIRAMAYA_SCHEME_RULES[0];
    const hi = getLocalizedRuleContent(rule, 'hi');
    expect(hi.isFallback).toBe(false);
    expect(hi.title).not.toBe(rule.title);

    const mr = getLocalizedRuleContent(rule, 'mr');
    expect(mr.isFallback).toBe(true);
    expect(mr.title).toBe(rule.title);
    expect(mr.fallbackNotice).toContain('English');
  });

  it('enforces privacy boundaries in share URLs and analytics', () => {
    expect(hasSensitivePersonalData('9876543210')).toBe(true);
    expect(hasSensitivePersonalData('UDID: DL0123456789012345')).toBe(true);
    expect(hasSensitivePersonalData('renewal checklist')).toBe(false);

    const share = buildSafeNiramayaShareUrl('/niramaya-guide', {
      category: 'renewal',
      state: 'Kerala',
      q: '9876543210',
      note: 'private note',
      incomeTier: 'bpl',
    });
    expect(share.path).toBe('/niramaya-guide?category=renewal&state=Kerala');
    expect(share.omitted).toEqual(expect.arrayContaining(['q', 'note', 'incomeTier']));

    const analytics = buildSafeNiramayaAnalyticsEvent('niramaya_filter', {
      category: 'renewal',
      note: 'secret',
      incomeTier: 'bpl',
    });
    expect(analytics).toEqual({ event: 'niramaya_filter', category: 'renewal' });
  });
});
