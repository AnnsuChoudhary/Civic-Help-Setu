import { describe, it, expect } from 'vitest';
import {
  AUTHORITY_IDS,
  COMPETENT_AUTHORITIES,
  DISCLOSURE_SCOPE_EXPLAINER,
  ISSUE_3348_METADATA,
  NON_PARTISAN_DISCLAIMER,
  RECORD_TYPES,
  SAMPLE_OFFICIAL_REFERENCE_DOCUMENTS,
  buildPrintablePartyDisclosureReferenceHtml,
  createDocumentReferenceRecord,
  distinguishDisclosureRecordTypes,
  enforceNeutralityAndPrivacy,
  evaluateSourceFreshness,
  exportDocumentReferencesCsv,
  exportDocumentReferencesJson,
  getCompetentAuthorityRecords,
  getDisclosureScopeExplanation,
  getPoliticalPartyDisclosureOverview,
  isValidCalendarDate,
  listDocumentReferences,
  validateFinancialYear,
  validateOfficialSourceUrl,
} from './issue3348PoliticalPartyDisclosureService.js';

describe('Political Party Registration and Public Financial Disclosure Reference (#3348)', () => {
  describe('Official ECI and competent authority records', () => {
    it('links strictly to official HTTPS .gov.in or .nic.in portals across ECI and other competent authorities', () => {
      expect(COMPETENT_AUTHORITIES.length).toBeGreaterThanOrEqual(6);
      const authorityIds = new Set(COMPETENT_AUTHORITIES.map((a) => a.authorityId));
      expect(authorityIds.has(AUTHORITY_IDS.ECI)).toBe(true);
      expect(authorityIds.has(AUTHORITY_IDS.ECI_IEMS)).toBe(true);
      expect(authorityIds.has(AUTHORITY_IDS.CEO_STATE)).toBe(true);
      expect(authorityIds.has(AUTHORITY_IDS.SEC_LOCAL_BODIES)).toBe(true);
      expect(authorityIds.has(AUTHORITY_IDS.INCOME_TAX_CBDT)).toBe(true);
      expect(authorityIds.has(AUTHORITY_IDS.MCA)).toBe(true);
      expect(authorityIds.has(AUTHORITY_IDS.RTI_PORTAL)).toBe(true);

      for (const auth of COMPETENT_AUTHORITIES) {
        const check = validateOfficialSourceUrl(auth.url);
        expect(check.valid).toBe(true);
        expect(auth.isOfficial).toBe(true);
      }
    });

    it('rejects non-HTTPS, unofficial, and malformed URLs', () => {
      expect(validateOfficialSourceUrl('http://www.eci.gov.in').valid).toBe(false);
      expect(validateOfficialSourceUrl('https://unofficial-party-tracker.org').valid).toBe(false);
      expect(validateOfficialSourceUrl('not-a-url').valid).toBe(false);
      expect(validateOfficialSourceUrl('').valid).toBe(false);
    });

    it('filters competent authority portals by recordType and tracks freshness within 90 days', () => {
      const refDate = new Date('2026-12-17T00:00:00Z');
      const contributionAuthorities = getCompetentAuthorityRecords({
        recordType: RECORD_TYPES.CONTRIBUTION_REPORT,
        referenceDate: refDate,
      });
      expect(contributionAuthorities.some((a) => a.authorityId === AUTHORITY_IDS.ECI)).toBe(true);
      expect(contributionAuthorities.some((a) => a.authorityId === AUTHORITY_IDS.MCA)).toBe(true);
      expect(contributionAuthorities.every((a) => a.freshness.status === 'FRESH')).toBe(true);

      expect(evaluateSourceFreshness('2025-01-01', refDate).status).toBe('STALE');
      expect(evaluateSourceFreshness('2026-02-30', refDate).status).toBe('UNKNOWN');
    });
  });

  describe('Distinguishing registration, recognition, audited accounts, and contribution reports', () => {
    it('distinguishes all core statutory record types with legal basis and non-conclusions', () => {
      const result = distinguishDisclosureRecordTypes();
      const ids = result.recordTypes.map((r) => r.id);
      expect(ids).toContain(RECORD_TYPES.REGISTRATION);
      expect(ids).toContain(RECORD_TYPES.RECOGNITION);
      expect(ids).toContain(RECORD_TYPES.AUDITED_ACCOUNTS);
      expect(ids).toContain(RECORD_TYPES.CONTRIBUTION_REPORT);
      expect(ids).toContain(RECORD_TYPES.ELECTION_EXPENDITURE);
      expect(result.keyDistinctions.length).toBeGreaterThanOrEqual(3);

      const reg = distinguishDisclosureRecordTypes(RECORD_TYPES.REGISTRATION);
      expect(reg.legalBasis).toContain('Section 29A');
      expect(reg.requiresFinancialYear).toBe(false);

      const recog = distinguishDisclosureRecordTypes(RECORD_TYPES.RECOGNITION);
      expect(recog.legalBasis).toContain('1968');

      const accounts = distinguishDisclosureRecordTypes(RECORD_TYPES.AUDITED_ACCOUNTS);
      expect(accounts.requiresFinancialYear).toBe(true);

      const contrib = distinguishDisclosureRecordTypes(RECORD_TYPES.CONTRIBUTION_REPORT);
      expect(contrib.title).toContain('Form 24A');
      expect(contrib.legalBasis).toContain('Section 29C');
      expect(contrib.legalBasis).toContain('Rule 85B');
      expect(contrib.requiresFinancialYear).toBe(true);
    });

    it('throws for unsupported recordType', () => {
      expect(() => distinguishDisclosureRecordTypes('partisan_scorecard')).toThrow(/Unsupported recordType/);
    });

    it('clearly explains what is and is not publicly disclosed', () => {
      const scope = getDisclosureScopeExplanation();
      expect(scope.publiclyDisclosed).toEqual(DISCLOSURE_SCOPE_EXPLAINER.publiclyDisclosed);
      expect(scope.notPubliclyDisclosed).toEqual(DISCLOSURE_SCOPE_EXPLAINER.notPubliclyDisclosed);
      expect(
        scope.notPubliclyDisclosed.some((x) => x.item.includes('₹20,000'))
      ).toBe(true);
      expect(
        scope.notPubliclyDisclosed.some((x) => x.item.includes('Income Tax Returns'))
      ).toBe(true);
    });
  });

  describe('Financial year and publication date validation and display', () => {
    it('validates Indian Financial Year YYYY-YY format and real calendar dates', () => {
      expect(validateFinancialYear('2024-25')).toEqual({
        valid: true,
        normalized: '2024-25',
        isStanding: false,
      });
      expect(validateFinancialYear('2024-26').valid).toBe(false);
      expect(validateFinancialYear('2024').valid).toBe(false);
      expect(validateFinancialYear('N/A', { allowStandingNA: false }).valid).toBe(false);
      expect(validateFinancialYear('N/A', { allowStandingNA: true }).valid).toBe(true);

      expect(isValidCalendarDate('2025-11-18')).toBe(true);
      expect(isValidCalendarDate('2026-02-30')).toBe(false);
      expect(isValidCalendarDate('2026-13-01')).toBe(false);
    });

    it('requires valid financialYear and publicationDate for published financial documents', () => {
      const invalid = createDocumentReferenceRecord({
        title: 'Form 24A Report',
        recordType: RECORD_TYPES.CONTRIBUTION_REPORT,
        officialSourceUrl: 'https://iems.eci.gov.in',
        financialYear: 'N/A',
        publicationDate: '2026-02-30',
      });
      expect(invalid.valid).toBe(false);
      expect(invalid.errors.length).toBe(2);

      const valid = createDocumentReferenceRecord({
        id: 'doc-24a-2425',
        title: 'Form 24A Contribution Report FY 2024-25',
        partyLabel: 'Illustrative Party A',
        recordType: RECORD_TYPES.CONTRIBUTION_REPORT,
        authorityId: AUTHORITY_IDS.ECI_IEMS,
        authorityName: 'ECI IEMS',
        officialSourceUrl: 'https://iems.eci.gov.in',
        financialYear: '2024-25',
        publicationDate: '2025-11-24',
        filingDate: '2025-10-29',
      });
      expect(valid.valid).toBe(true);
      expect(valid.record.financialYear).toBe('2024-25');
      expect(valid.record.publicationDate).toBe('2025-11-24');
    });

    it('displays financialYear and publicationDate for every listed and exported document', () => {
      const listing = listDocumentReferences(SAMPLE_OFFICIAL_REFERENCE_DOCUMENTS);
      expect(listing.totalCount).toBe(SAMPLE_OFFICIAL_REFERENCE_DOCUMENTS.length);
      for (const doc of listing.documents) {
        expect(typeof doc.financialYear).toBe('string');
        expect(doc.financialYear.length).toBeGreaterThan(0);
        expect(isValidCalendarDate(doc.publicationDate)).toBe(true);
      }

      const jsonParsed = JSON.parse(exportDocumentReferencesJson());
      expect(jsonParsed.createsPoliticalPreferenceProfiles).toBe(false);
      expect(jsonParsed.createsPartisanRankings).toBe(false);
      expect(jsonParsed.documents[0].financialYear).toBeDefined();
      expect(jsonParsed.documents[0].publicationDate).toBeDefined();

      const csv = exportDocumentReferencesCsv();
      expect(csv).toContain('"Financial Year","Publication Date"');
      expect(csv).toContain('2024-25');
      expect(csv).toContain('2025-11-24');
    });
  });

  describe('Strict neutrality, non-profiling, PII minimization, and XSS/CSV safety', () => {
    it('blocks political preference profiles and partisan ranking fields and redacts PII', () => {
      expect(ISSUE_3348_METADATA.createsPoliticalPreferenceProfiles).toBe(false);
      expect(ISSUE_3348_METADATA.createsPartisanRankings).toBe(false);

      const check = enforceNeutralityAndPrivacy({
        title: '  Audit Report  ',
        politicalPreference: 'Party X',
        partisanScore: 95,
        aadhaarNumber: '123456789012',
        panCard: 'ABCDE1234F',
      });
      expect(check.neutralityViolationAttempted).toBe(true);
      expect(check.blockedProfilingFields).toEqual(['politicalPreference', 'partisanScore']);
      expect(check.redactedPiiFields).toEqual(['aadhaarNumber', 'panCard']);
      expect(check.sanitized.title).toBe('Audit Report');
      expect(check.sanitized.politicalPreference).toBeUndefined();
      expect(check.sanitized.aadhaarNumber).toBeUndefined();

      expect(() =>
        createDocumentReferenceRecord({
          title: 'Ranked Party Report',
          recordType: RECORD_TYPES.AUDITED_ACCOUNTS,
          officialSourceUrl: 'https://www.eci.gov.in',
          financialYear: '2024-25',
          publicationDate: '2025-11-18',
          transparencyRank: 1,
        })
      ).toThrow(/Prohibited political profiling or partisan ranking fields/);
    });

    it('escapes HTML in printable reference packets and neutralizes CSV formula injection', () => {
      const injectedDoc = {
        id: 'doc-xss',
        partyLabel: '=HYPERLINK("http://evil.example","Click")',
        recordType: RECORD_TYPES.AUDITED_ACCOUNTS,
        recordTypeLabel: 'Annual Audited Accounts',
        title: '<script>alert(1)</script>Audit Report',
        authorityName: 'ECI',
        officialSourceUrl: 'https://www.eci.gov.in',
        financialYear: '2024-25',
        publicationDate: '2025-11-18',
      };

      const csv = exportDocumentReferencesCsv([injectedDoc]);
      expect(csv).toContain('"\'=HYPERLINK(""http://evil.example"",""Click"")"');

      const html = buildPrintablePartyDisclosureReferenceHtml([injectedDoc]);
      expect(html).not.toContain('<script>alert(1)</script>');
      expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
      expect(html).toContain('2024-25');
      expect(html).toContain('2025-11-18');
      expect(html).toContain(NON_PARTISAN_DISCLAIMER);
    });

    it('returns filtered overview payload without creating profiles or rankings', () => {
      const overview = getPoliticalPartyDisclosureOverview({
        recordType: RECORD_TYPES.CONTRIBUTION_REPORT,
        financialYear: '2024-25',
      });
      expect(overview.metadata.issueNumber).toBe(3348);
      expect(overview.nonPartisanDisclaimer).toBe(NON_PARTISAN_DISCLAIMER);
      expect(overview.documents.totalCount).toBe(1);
      expect(overview.documents.documents[0].financialYear).toBe('2024-25');
      expect(overview.documents.documents[0].publicationDate).toBe('2025-11-24');
    });
  });
});
