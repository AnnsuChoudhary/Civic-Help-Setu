import { describe, expect, it } from 'vitest';
import { depositLetter, TENANT_GUIDANCE_SOURCES, tenantRouteGuide } from './tenantDepositGuidance';
import { classifyDispute, evaluateRuleAuthoritativeStatus } from './tenantDepositDisputeService';
import { RULE_FIXTURES } from '../data/tenantDepositDisputeData';

describe('tenant deposit route guidance', () => {
  it('provides separate state starting points and flags unsupported locations', () => {
    expect(tenantRouteGuide({ state: 'Tamil Nadu', agreement: true, arrangement: 'tenancy' }).start.source).toBe('tn');
    expect(tenantRouteGuide({ state: 'Tamil Nadu', district: ' chennai ' }).directoryDistrict).toBe('Chennai');
    expect(tenantRouteGuide({ state: 'Maharashtra', district: 'Chennai' }).directoryDistrict).toBeNull();
    expect(tenantRouteGuide({ state: 'Maharashtra' }).start.source).toBe('mh');
    expect(tenantRouteGuide({ state: 'Uttar Pradesh' }).start.source).toBe('up');
    expect(tenantRouteGuide({ state: 'Assam' }).start).toBeNull();
    expect(tenantRouteGuide({ state: 'unknown' }).questions.join(' ')).toContain('Select the state');
    expect(tenantRouteGuide({ state: 'Assam', agreement: false, arrangement: 'licence' }).questions.join(' ')).toContain('does not determine');
    expect(TENANT_GUIDANCE_SOURCES.consumer.url).toMatch(/^https:\/\//);
  });

  it('does not infer a forum from absent agreement or state-law details', () => {
    expect(classifyDispute().classificationId).toBe('NEEDS_CONFIRMATION');
    expect(classifyDispute({ hasWrittenRegisteredAgreement: false, stateClassificationHint: 'STATUTORY_RENT_AUTHORITY' }).classificationId).toBe('NEEDS_CONFIRMATION');
    expect(classifyDispute({ hasWrittenRegisteredAgreement: true }).classificationId).toBe('NEEDS_CONFIRMATION');
    expect(classifyDispute({ hasWrittenRegisteredAgreement: true, arrangement: 'licence', stateClassificationHint: 'STATUTORY_RENT_AUTHORITY' }).classificationId).toBe('NEEDS_CONFIRMATION');
    expect(classifyDispute({ isOutsideRentActThreshold: true }).classificationId).toBe('NEEDS_CONFIRMATION');
  });

  it('keeps letters neutral and rejects future verification dates', () => {
    expect(depositLetter('statement')).toContain('itemised statement');
    expect(depositLetter('return')).toContain('confirm the status');
    expect(depositLetter('unknown')).toBe('');
    const result = evaluateRuleAuthoritativeStatus(RULE_FIXTURES[0], { referenceDate: '2026-01-01' });
    expect(result.canExposeMetrics).toBe(false);
    expect(result.warningReasons.join(' ')).toContain('in the future');
  });
});
