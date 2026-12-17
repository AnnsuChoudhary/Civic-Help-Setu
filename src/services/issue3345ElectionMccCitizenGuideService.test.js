import { describe, expect, it } from 'vitest';
import {
  ELECTION_TYPES,
  ENFORCEMENT_CATEGORIES,
  ISSUE_3345_METADATA,
  MCC_PROHIBITED_CONDUCT_CATEGORIES,
  MCC_STATUSES,
  MCC_VS_STATUTORY_COMPARISON,
  NON_ACCUSATION_AND_PRIVACY_NOTICE,
  OFFICIAL_MCC_REPORTING_CHANNELS,
  SAFE_EVIDENCE_GUIDANCE,
  SAMPLE_ELECTION_SPECIFIC_NOTICES,
  buildCitizenMccReferenceGuide,
  buildPrintableMccReferenceHtml,
  enforceAntiAccusationAndComplainantPrivacy,
  evaluateMccApplicability,
  evaluateSourceFreshness,
  exportMccReferenceGuideJson,
  getActiveElectionNotices,
  getMccVsStatutoryComparison,
  getOfficialReportingChannels,
  getProhibitedConductGuide,
  getSafeEvidenceAndReportingPlan,
  isValidIsoDate,
  validateElectionSpecificNotice,
  validateOfficialSourceUrl,
} from './issue3345ElectionMccCitizenGuideService.js';

describe('issue3345ElectionMccCitizenGuideService', () => {
  describe('Metadata, Non-Accusation & Complainant Identity Protection', () => {
    it('exposes accurate non-partisan, non-accusation, and complainant-privacy metadata', () => {
      expect(ISSUE_3345_METADATA.issueNumber).toBe(3345);
      expect(ISSUE_3345_METADATA.nonPartisan).toBe(true);
      expect(ISSUE_3345_METADATA.hostsUnmoderatedAccusations).toBe(false);
      expect(ISSUE_3345_METADATA.exposesComplainantIdentities).toBe(false);
      expect(ISSUE_3345_METADATA.submitsOfficialComplaints).toBe(false);
      expect(ISSUE_3345_METADATA.collectsSensitivePII).toBe(false);
      expect(NON_ACCUSATION_AND_PRIVACY_NOTICE).toContain('never hosts unmoderated accusations');
      expect(NON_ACCUSATION_AND_PRIVACY_NOTICE).toContain('exposes complainant identities');
    });

    it('blocks unmoderated accusation fields and complainant identity/PII fields', () => {
      const check = enforceAntiAccusationAndComplainantPrivacy({
        electionType: ELECTION_TYPES.LOK_SABHA_GENERAL,
        complainantName: 'Ramesh Kumar',
        phone: '9876543210',
        aadhaar: '123456789012',
        accusedCandidate: 'Candidate X',
        publicAccusation: 'Took bribes in Ward 4',
        note: 'Contact me at citizen@example.com or 9811122233',
        comment: 'Please expose candidate publicly',
      });

      expect(check.hasViolation).toBe(true);
      expect(check.compliant).toBe(false);
      expect(check.hostsUnmoderatedAccusations).toBe(false);
      expect(check.exposesComplainantIdentities).toBe(false);
      expect(check.blockedIdentityFields).toEqual(
        expect.arrayContaining(['complainantName', 'phone', 'aadhaar', 'note']),
      );
      expect(check.blockedAccusationFields).toEqual(
        expect.arrayContaining(['accusedCandidate', 'publicAccusation', 'comment']),
      );
      expect(check.sanitized).toEqual({
        electionType: ELECTION_TYPES.LOK_SABHA_GENERAL,
      });
    });

    it('throws explicit guardrail errors when rejectOnViolation is enabled', () => {
      expect(() =>
        getSafeEvidenceAndReportingPlan({
          electionType: ELECTION_TYPES.STATE_ASSEMBLY_GENERAL,
          publicFeedPost: 'Name and shame post',
        }),
      ).toThrow(/Moderation guardrail violation/);

      expect(() =>
        getSafeEvidenceAndReportingPlan({
          electionType: ELECTION_TYPES.STATE_ASSEMBLY_GENERAL,
          complainantName: 'Ananya',
        }),
      ).toThrow(/Privacy guardrail violation/);

      expect(() =>
        buildCitizenMccReferenceGuide({
          witnessDetails: ['9876543210'],
        }),
      ).toThrow(/Privacy guardrail violation/);
    });
  });

  describe('Current ECI Instructions, Election-Specific Notices & Applicability Period', () => {
    it('validates only HTTPS .gov.in and .nic.in URLs and real ISO calendar dates', () => {
      expect(validateOfficialSourceUrl('https://cvigil.eci.gov.in')).toBe(true);
      expect(validateOfficialSourceUrl('https://voters.eci.gov.in')).toBe(true);
      expect(validateOfficialSourceUrl('https://www.eci.gov.in')).toBe(true);
      expect(validateOfficialSourceUrl('https://example.nic.in/mcc')).toBe(true);

      expect(validateOfficialSourceUrl('http://cvigil.eci.gov.in')).toBe(false);
      expect(validateOfficialSourceUrl('https://fake-eci.org')).toBe(false);
      expect(validateOfficialSourceUrl('javascript:alert(1)')).toBe(false);

      expect(isValidIsoDate('2026-12-17')).toBe(true);
      expect(isValidIsoDate('2026-02-30')).toBe(false);
      expect(evaluateSourceFreshness('2026-12-01', '2026-12-17').isFresh).toBe(true);
      expect(evaluateSourceFreshness('2026-01-01', '2026-12-17').status).toBe('STALE');
    });

    it('filters out invalid, stale, unofficial, or accusation-laden election notices', () => {
      const result = getActiveElectionNotices({
        notices: [
          ...SAMPLE_ELECTION_SPECIFIC_NOTICES,
          {
            noticeId: 'UNOFFICIAL-1',
            title: 'Blog Rumour Notice',
            effectiveFrom: '2026-12-01',
            officialSourceUrl: 'https://unofficial-news.com/mcc',
            lastVerifiedAt: '2026-12-17',
          },
          {
            noticeId: 'STALE-2',
            title: 'Old Circular',
            effectiveFrom: '2025-01-01',
            officialSourceUrl: 'https://www.eci.gov.in',
            lastVerifiedAt: '2025-01-10',
          },
          {
            noticeId: 'BAD-DATE-3',
            title: 'Impossible Date Notice',
            effectiveFrom: '2026-12-15',
            effectiveUntil: '2026-12-01',
            officialSourceUrl: 'https://www.eci.gov.in',
            lastVerifiedAt: '2026-12-17',
          },
        ],
      });

      expect(result.totalValidNotices).toBe(SAMPLE_ELECTION_SPECIFIC_NOTICES.length);
      expect(result.excludedInvalidCount).toBe(3);
      expect(result.notices.every((n) => n.isFresh)).toBe(true);
    });

    it('rejects election notices containing complainant identities during validation', () => {
      const validation = validateElectionSpecificNotice({
        noticeId: 'ECI-TEST-PRIVACY',
        title: 'Valid Looking Notice',
        effectiveFrom: '2026-12-01',
        officialSourceUrl: 'https://www.eci.gov.in',
        lastVerifiedAt: '2026-12-17',
        complainantName: 'Exposed Citizen',
      });
      expect(validation.isValid).toBe(false);
      expect(validation.errors[0]).toContain('complainant identities');
    });

    it('evaluates MCC applicability period, 48-hour silence window, bye-election scope, and SEC vs ECI split', () => {
      const lokSabha = evaluateMccApplicability({
        electionType: ELECTION_TYPES.LOK_SABHA_GENERAL,
        electionScheduleAnnounced: true,
        hoursToPollClose: 24,
      });
      expect(lokSabha.isMccActive).toBe(true);
      expect(lokSabha.mccStatus).toBe(MCC_STATUSES.SILENCE_PERIOD_48H);
      expect(lokSabha.inSilencePeriod48h).toBe(true);
      expect(lokSabha.cvigilAvailable).toBe(true);
      expect(lokSabha.geographicalScope).toContain('Entire territory of India');

      const byeMetro = evaluateMccApplicability({
        electionType: ELECTION_TYPES.BYE_ELECTION,
        isMetropolitanOrCapitalOrMunicipalCorp: true,
      });
      expect(byeMetro.geographicalScope).toContain('constituency only');

      const byeDistrict = evaluateMccApplicability({
        electionType: ELECTION_TYPES.BYE_ELECTION,
        isMetropolitanOrCapitalOrMunicipalCorp: false,
      });
      expect(byeDistrict.geographicalScope).toContain('Entire district(s)');

      const localBody = evaluateMccApplicability({
        electionType: ELECTION_TYPES.LOCAL_BODY_PANCHAYAT_MUNICIPAL,
      });
      expect(localBody.authority).toContain('State Election Commission');
      expect(localBody.cvigilAvailable).toBe(false);

      const concluded = evaluateMccApplicability({
        electionType: ELECTION_TYPES.STATE_ASSEMBLY_GENERAL,
        electionScheduleAnnounced: true,
        electionProcessCompleted: true,
      });
      expect(concluded.isMccActive).toBe(false);
      expect(concluded.mccStatus).toBe(MCC_STATUSES.CONCLUDED);
    });
  });

  describe('Prohibited Conduct & Difference Between MCC and Statutory Offences', () => {
    it('covers common prohibited conduct categories across ECI MCC chapters', () => {
      const all = getProhibitedConductGuide();
      expect(all.categories.length).toBe(MCC_PROHIBITED_CONDUCT_CATEGORIES.length);
      expect(all.categories.length).toBeGreaterThanOrEqual(6);

      const ids = all.categories.map((c) => c.id);
      expect(ids).toContain('general-conduct-communal-and-personal-attacks');
      expect(ids).toContain('meetings-processions-loudspeakers-defacement');
      expect(ids).toContain('polling-day-and-booth-perimeter');
      expect(ids).toContain('party-in-power-official-machinery');
      expect(ids).toContain('silence-period-paid-news-and-digital-media');

      const adminOnly = getProhibitedConductGuide({
        enforcementCategory: ENFORCEMENT_CATEGORIES.MCC_ADMINISTRATIVE_ONLY,
      });
      expect(adminOnly.categories.length).toBeGreaterThanOrEqual(1);
    });

    it('clearly distinguishes MCC guidelines from RP Act 1951 & BNS 2023 statutory offences', () => {
      const comparison = getMccVsStatutoryComparison();
      expect(comparison.summary).toContain('Representation of the People Act, 1951');
      expect(comparison.summary).toContain('Bharatiya Nyaya Sanhita');
      expect(comparison.dimensions.length).toBe(MCC_VS_STATUTORY_COMPARISON.dimensions.length);

      const serialized = JSON.stringify(comparison);
      expect(serialized).toContain('Section 126');
      expect(serialized).toContain('Sections 170 & 173');
      expect(serialized).toContain('Section 223');
      expect(serialized).toContain('Section 135A');

      const briberyScenario = getMccVsStatutoryComparison({
        scenarioId: 'cash-liquor-gift-distribution',
      });
      expect(briberyScenario.totalExamples).toBe(1);
      expect(briberyScenario.conductOverlapExamples[0].classification).toBe(
        ENFORCEMENT_CATEGORIES.BOTH_MCC_AND_STATUTORY,
      );
    });
  });

  describe('Official cVIGIL / Reporting Links & Safe Evidence Guidance', () => {
    it('provides verified official cVIGIL, NGSP, ECI, SEC, 1950, 112, and 1930 channels', () => {
      const channels = getOfficialReportingChannels();
      expect(channels.totalChannels).toBe(OFFICIAL_MCC_REPORTING_CHANNELS.length);
      expect(channels.channels.every((c) => c.url.startsWith('https://'))).toBe(true);
      expect(channels.channels.every((c) => c.isFresh)).toBe(true);

      const urls = channels.channels.map((c) => c.url);
      expect(urls).toContain('https://cvigil.eci.gov.in');
      expect(urls).toContain('https://voters.eci.gov.in');
      expect(urls).toContain('https://www.eci.gov.in');
      expect(urls).toContain('https://112.gov.in');
      expect(urls).toContain('https://cybercrime.gov.in');

      const cvigil = channels.channels.find((c) => c.id === 'eci-cvigil-portal');
      expect(cvigil.supportsAnonymousReporting).toBe(true);
      expect(cvigil.responseWindow).toContain('100-minute');
    });

    it('routes scenarios appropriately to cVIGIL, 112 emergency, cybercrime 1930, or SEC', () => {
      const normalMccPlan = getSafeEvidenceAndReportingPlan({
        electionType: ELECTION_TYPES.LOK_SABHA_GENERAL,
      });
      expect(normalMccPlan.primaryChannel.id).toBe('eci-cvigil-portal');
      expect(normalMccPlan.safeEvidenceGuidance.corePrinciples.length).toBe(
        SAFE_EVIDENCE_GUIDANCE.corePrinciples.length,
      );

      const violencePlan = getSafeEvidenceAndReportingPlan({
        electionType: ELECTION_TYPES.LOK_SABHA_GENERAL,
        involvesViolenceOrIntimidation: true,
      });
      expect(violencePlan.primaryChannel.id).toBe('emergency-112-erss');

      const deepfakePlan = getSafeEvidenceAndReportingPlan({
        electionType: ELECTION_TYPES.STATE_ASSEMBLY_GENERAL,
        involvesDeepfakeOrCyberImpersonation: true,
      });
      expect(deepfakePlan.primaryChannel.id).toBe('national-cybercrime-1930');

      const localBodyPlan = getSafeEvidenceAndReportingPlan({
        electionType: ELECTION_TYPES.LOCAL_BODY_PANCHAYAT_MUNICIPAL,
      });
      expect(localBodyPlan.primaryChannel.id).toBe('state-sec-local-body-reference');
    });
  });

  describe('Unified Reference Guide, JSON Export & XSS-Safe Printable HTML', () => {
    it('builds complete reference guide, JSON export, and XSS-escaped HTML', () => {
      const guide = buildCitizenMccReferenceGuide({
        electionType: ELECTION_TYPES.STATE_ASSEMBLY_GENERAL,
      });
      expect(guide.metadata.issueNumber).toBe(3345);
      expect(guide.electionNotices.length).toBeGreaterThanOrEqual(1);
      expect(guide.prohibitedConductCategories.length).toBeGreaterThanOrEqual(6);

      const jsonText = exportMccReferenceGuideJson(guide);
      const parsed = JSON.parse(jsonText);
      expect(parsed.metadata.issueNumber).toBe(3345);
      expect(parsed.metadata.hostsUnmoderatedAccusations).toBe(false);
      expect(parsed.metadata.exposesComplainantIdentities).toBe(false);

      const html = buildPrintableMccReferenceHtml(guide);
      expect(html).toContain('<!DOCTYPE html>');
      expect(html).toContain('https://cvigil.eci.gov.in');
      expect(html).toContain('MCC Guidelines vs. Statutory Offences');
      expect(html).not.toContain('<script>');
    });
  });
});
