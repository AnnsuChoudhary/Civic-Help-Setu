import { describe, expect, it } from 'vitest';
import {
  GOVERNANCE_DISTINCTION,
  STATE_COOPERATIVE_PROFILES,
  REGISTRAR_DIRECTORY,
  WRITTEN_REQUEST_CHECKLIST,
  PRIVACY_NOTICE,
  getCooperativeRecordGuidance,
} from './issue3370CooperativeSocietyRecordsService';

describe('issue3370CooperativeSocietyRecordsService', () => {
  it('separates state cooperative-society law from apartment ownership association rules', () => {
    const guidance = getCooperativeRecordGuidance();
    expect(guidance.exposesOtherMemberPii).toBe(false);
    expect(guidance.governanceDistinction).toEqual(GOVERNANCE_DISTINCTION);
    expect(guidance.privacyNotice).toBe(PRIVACY_NOTICE);
  });

  it('filters state cooperative profiles and includes official registrar directory and checklist', () => {
    const mh = getCooperativeRecordGuidance('Maharashtra');
    expect(mh.profiles).toHaveLength(1);
    expect(mh.profiles[0].id).toBe('maharashtra-mcs');
    expect(mh.profiles[0].officialPortalUrl).toBe('https://sahakarayukta.maharashtra.gov.in');

    expect(STATE_COOPERATIVE_PROFILES.every((p) => p.lastVerified.match(/^\d{4}-\d{2}-\d{2}$/))).toBe(true);
    expect(REGISTRAR_DIRECTORY.length).toBeGreaterThanOrEqual(2);
    expect(WRITTEN_REQUEST_CHECKLIST.length).toBeGreaterThanOrEqual(4);
  });
});
