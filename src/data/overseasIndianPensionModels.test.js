import { describe, it, expect } from 'vitest';
import {
  RESIDENCY_STATUS,
  RESIDENCY_STATUS_LABELS,
  PENSION_CATEGORY,
  PENSION_CATEGORY_LABELS,
  AUTHORITY_TYPE,
  AUTHORITY_TYPE_LABELS,
  WORKFLOW_STATE,
  WORKFLOW_STATE_LABELS,
  COUNTRY_AGREEMENT_STATUS,
  DEFAULT_STALENESS_THRESHOLD_DAYS,
  createEvidenceDocumentModel,
  createSourceProvenanceModel,
  createCountryIdentifierModel,
  createAgreementProvenanceModel,
  createWorkflowStepModel,
  NON_INFERENCE_POLICY,
  hasCompleteDatedSource,
  listUnavailableContractFields,
} from './overseasIndianPensionModels.js';

describe('Overseas Indian Pension Models (#3950)', () => {
  describe('Residency Status', () => {
    it('RESIDENCY_STATUS values are valid', () => {
      expect(RESIDENCY_STATUS.INDIA_BASED).toBe('india_based');
      expect(RESIDENCY_STATUS.NRI).toBe('nri');
      expect(RESIDENCY_STATUS.DUAL_RESIDENT).toBe('dual_resident');
      expect(RESIDENCY_STATUS.UNKNOWN).toBe('unknown');
    });

    it('RESIDENCY_STATUS_LABELS have correct structure', () => {
      expect(RESIDENCY_STATUS_LABELS[RESIDENCY_STATUS.INDIA_BASED].label).toBe('Based in India');
      // NRI description contains 'Indian citizen residing outside India'
      expect(RESIDENCY_STATUS_LABELS[RESIDENCY_STATUS.NRI].description).toContain('outside India');
    });
  });

  describe('Pension Category', () => {
    it('PENSION_CATEGORY values are valid', () => {
      expect(PENSION_CATEGORY.EPF).toBe('epf');
      expect(PENSION_CATEGORY.EPS).toBe('eps');
      expect(PENSION_CATEGORY.OVERSEAS_COORDINATION).toBe('overseas_coordination');
    });

    it('PENSION_CATEGORY_LABELS have correct structure', () => {
      expect(PENSION_CATEGORY_LABELS[PENSION_CATEGORY.EPF].description).toContain('retirement');
      // EPS description contains 'Pension component'
      expect(PENSION_CATEGORY_LABELS[PENSION_CATEGORY.EPS].description).toContain('Pension component');
    });
  });

  describe('Authority Type', () => {
    it('AUTHORITY_TYPE values are valid', () => {
      expect(AUTHORITY_TYPE.EPFO).toBe('epfo');
      expect(AUTHORITY_TYPE.FOREIGN_SSA).toBe('foreign_ssa');
      expect(AUTHORITY_TYPE.RBI).toBe('rbi');
      expect(AUTHORITY_TYPE.FEMA).toBe('fema');
      expect(AUTHORITY_TYPE.UNKNOWN).toBe('unknown');
    });

    it('AUTHORITY_TYPE_LABELS have correct structure', () => {
      expect(AUTHORITY_TYPE_LABELS[AUTHORITY_TYPE.EPFO].jurisdiction).toBe('India');
      expect(AUTHORITY_TYPE_LABELS[AUTHORITY_TYPE.FOREIGN_SSA].jurisdiction).toBe('Foreign Country');
    });
  });

  describe('Workflow State', () => {
    it('WORKFLOW_STATE values are valid', () => {
      expect(WORKFLOW_STATE.IDLE).toBe('idle');
      expect(WORKFLOW_STATE.ERROR).toBe('error');
      expect(WORKFLOW_STATE.OFFLINE).toBe('offline');
    });

    it('WORKFLOW_STATE_LABELS have correct structure', () => {
      expect(WORKFLOW_STATE_LABELS[WORKFLOW_STATE.SELECTING_RESIDENCY].label).toBe('Select Residency Status');
    });
  });

  describe('Country Agreement Status', () => {
    it('COUNTRY_AGREEMENT_STATUS values are valid', () => {
      expect(COUNTRY_AGREEMENT_STATUS.WITH_AGREEMENT).toBe('with_agreement');
      expect(COUNTRY_AGREEMENT_STATUS.WITHOUT_AGREEMENT).toBe('without_agreement');
      expect(COUNTRY_AGREEMENT_STATUS.UNKNOWN).toBe('unknown');
    });
  });

  describe('Source Provenance Model', () => {
    it('createSourceProvenanceModel creates valid source', () => {
      // Using a recent verification date (within 180 days from 2026-12-21)
      const source = createSourceProvenanceModel({
        title: 'EPF Scheme 1952',
        publisher: 'Ministry of Labour',
        url: 'https://www.epfindia.gov.in',
        documentRef: 'G.S.R. 579(E)',
        publishedAt: '2026-06-01', // Recent publication
        verifiedAt: '2026-12-20', // Recently verified (within staleness threshold)
      });

      expect(source.title).toBe('EPF Scheme 1952');
      expect(source.publisher).toBe('Ministry of Labour');
      expect(source.url).toBe('https://www.epfindia.gov.in');
      expect(source.documentRef).toBe('G.S.R. 579(E)');
      expect(source.publishedAt).toBe('2026-06-01');
      expect(source.verifiedAt).toBe('2026-12-20');

      // Test isStale method - should be false since verified within 180 days of 2026-12-21
      expect(source.isStale()).toBe(false);
    });

    it('createSourceProvenanceModel with stale verifiedAt is stale', () => {
      const source = createSourceProvenanceModel({
        title: 'EPF Scheme 1952',
        publisher: 'Ministry of Labour',
        url: 'https://www.epfindia.gov.in',
        verifiedAt: '2023-01-01', // Old verification date
      });

      expect(source.isStale()).toBe(true);
    });

    it('hasCompleteDatedSource returns false without URL', () => {
      const source = createSourceProvenanceModel({
        title: 'EPF Scheme 1952',
        publisher: 'Ministry of Labour',
        url: null,
        verifiedAt: '2026-12-20',
      });

      expect(hasCompleteDatedSource(source)).toBe(false);
    });

    it('hasCompleteDatedSource returns false without verifiedAt', () => {
      const source = createSourceProvenanceModel({
        title: 'EPF Scheme 1952',
        publisher: 'Ministry of Labour',
        url: 'https://www.epfindia.gov.in',
        verifiedAt: null,
      });

      expect(hasCompleteDatedSource(source)).toBe(false);
    });

    it('hasCompleteDatedSource returns true with complete source', () => {
      const source = createSourceProvenanceModel({
        title: 'EPF Scheme 1952',
        publisher: 'Ministry of Labour',
        url: 'https://www.epfindia.gov.in',
        publishedAt: '2026-06-01',
        verifiedAt: '2026-12-20',
      });

      expect(hasCompleteDatedSource(source)).toBe(true);
    });
  });

  describe('Evidence Document Model', () => {
    it('createEvidenceDocumentModel creates valid evidence', () => {
      const evidence = createEvidenceDocumentModel({
        type: 'proof_of_uaan',
        title: 'UAN Proof',
        description: 'Document proving Universal Account Number',
        issuingAuthority: AUTHORITY_TYPE.EPFO,
        sourceUrl: 'https://unifiedportal-mem.epfindia.gov.in',
        lastVerifiedAt: '2026-12-20', // Recently verified
      });

      expect(evidence.type).toBe('proof_of_uaan');
      expect(evidence.title).toBe('UAN Proof');
      expect(evidence.issuingAuthority).toBe(AUTHORITY_TYPE.EPFO);
      expect(evidence.sourceUrl).toBe('https://unifiedportal-mem.epfindia.gov.in');
      expect(evidence.lastVerifiedAt).toBe('2026-12-20');

      // Test staleness - should be false since verified recently
      expect(evidence.isStale()).toBe(false);
    });

    it('createEvidenceDocumentModel with stale date is stale', () => {
      const evidence = createEvidenceDocumentModel({
        type: 'proof_of_uaan',
        title: 'UAN Proof',
        lastVerifiedAt: '2023-01-01', // More than 180 days ago
      });

      expect(evidence.isStale()).toBe(true);
    });
  });

  describe('Country Identifier Model', () => {
    it('createCountryIdentifierModel creates valid country identifier', () => {
      const country = createCountryIdentifierModel({
        id: 'country_belgium',
        name: 'Belgium',
        officialName: 'Kingdom of Belgium',
        agreementStatus: 'with_agreement',
        canonicalUrl: 'https://www.mea.gov.in/',
        lastAgreementVerified: '2026-12-20', // Recent verification
      });

      expect(country.name).toBe('Belgium');
      expect(country.officialName).toBe('Kingdom of Belgium');
      expect(country.agreementStatus).toBe('with_agreement');
      expect(country.canonicalUrl).toBe('https://www.mea.gov.in/');
      expect(country.isAgreementStale()).toBe(false); // Within 180 days of 2026-12-21
    });

    it('createCountryIdentifierModel with missing lastAgreementVerified is stale', () => {
      const country = createCountryIdentifierModel({
        name: 'Unknown',
        agreementStatus: 'with_agreement',
      });

      expect(country.isAgreementStale()).toBe(true);
    });
  });

  describe('Agreement Provenance Model', () => {
    it('createAgreementProvenanceModel creates valid agreement model', () => {
      const agreement = createAgreementProvenanceModel({
        agreementId: 'ssa_india_belgium',
        countryId: 'country_belgium',
        countryName: 'Belgium',
        agreementType: 'Bilateral Social Security Agreement',
        effectiveDate: '2009-01-01',
        lastVerified: '2026-12-20', // Recent verification
        issuingAuthorities: [
          { name: 'Ministry of External Affairs (India)', role: 'India' },
          { name: 'Belgian Federal Public Service Employment', role: 'Belgium' },
        ],
        canonicalUrls: ['https://www.mea.gov.in/', 'https://www.employment.belgium.be'],
        keyProvisions: ['Totalization', 'Portability'],
        contributionCoordination: {
          epfContributions: 'Coordinated per agreement terms',
          epsPension: 'Eligibility per agreement terms',
        },
        pensionPortability: 'Portable per agreement',
      });

      expect(agreement.agreementId).toBe('ssa_india_belgium');
      expect(agreement.countryName).toBe('Belgium');
      expect(agreement.effectiveDate).toBe('2009-01-01');
      expect(agreement.isAgreementFresh()).toBe(true); // Within 180 days
      expect(agreement.getStaleWarning()).toBe(null); // Fresh
    });

    it('createAgreementProvenanceModel with stale lastVerified', () => {
      const agreement = createAgreementProvenanceModel({
        agreementId: 'ssa_india_old',
        countryName: 'Some Country',
        lastVerified: '2020-01-01', // More than 180 days ago
      });

      expect(agreement.isAgreementFresh()).toBe(false);
      expect(agreement.getStaleWarning()).toContain('may be stale');
    });

    it('createAgreementProvenanceModel without lastVerified is stale', () => {
      const agreement = createAgreementProvenanceModel({
        agreementId: 'ssa_no_date',
        countryName: 'Some Country',
      });

      expect(agreement.isAgreementFresh()).toBe(false);
      expect(agreement.getStaleWarning()).toContain('verification date not available');
    });
  });

  describe('Non-Inference Policy', () => {
    it('NON_INFERENCE_POLICY statement is preserved', () => {
      expect(NON_INFERENCE_POLICY.statement).toContain('This portal separates');
      expect(NON_INFERENCE_POLICY.noBenefitEligibility).toContain('Guidance summaries');
      expect(NON_INFERENCE_POLICY.noFinancialGuarantees).toContain('No fees');
      expect(NON_INFERENCE_POLICY.scopeSeparation).toContain('RBI/FEMA requirements');
    });
  });

  describe('hasCompleteDatedSource utility', () => {
    it('returns true for complete https source', () => {
      expect(hasCompleteDatedSource({
        url: 'https://example.com/doc',
        publishedAt: '2026-06-01',
        verifiedAt: '2026-12-20',
      })).toBe(true);
    });

    it('returns true for http source (protocol accepted)', () => {
      expect(hasCompleteDatedSource({
        url: 'http://example.com/doc',
        publishedAt: '2026-06-01',
        verifiedAt: '2026-12-20',
      })).toBe(true);
    });

    it('returns false for missing URL', () => {
      expect(hasCompleteDatedSource({
        url: null,
        publishedAt: '2026-06-01',
        verifiedAt: '2026-12-20',
      })).toBe(false);
    });

    it('returns false for missing verifiedAt', () => {
      expect(hasCompleteDatedSource({
        url: 'https://example.com/doc',
        publishedAt: '2026-06-01',
        verifiedAt: null,
      })).toBe(false);
    });
  });

  describe('listUnavailableContractFields utility', () => {
    it('lists unavailable fields for null record', () => {
      const fields = listUnavailableContractFields(null);
      expect(fields).toContain('publishedHeadwayPeakMins');
      expect(fields).toContain('firstTripTime');
    });

    it('lists unavailable fields for record with null values', () => {
      const fields = listUnavailableContractFields({
        publishedHeadwayPeakMins: null,
        firstTripTime: '',
        lastTripTime: '10:00',
        slaBenchmarkNote: null,
        penaltyOrFeeClause: null,
        passengerRedressDeadline: null,
        passengerEntitlementNote: null,
      });

      expect(fields).toContain('publishedHeadwayPeakMins');
      expect(fields).toContain('firstTripTime');
      expect(fields).toContain('slaBenchmarkNote');
      expect(fields).toContain('penaltyOrFeeClause');
      expect(fields).toContain('passengerRedressDeadline');
      expect(fields).toContain('passengerEntitlementNote');
    });
  });
});