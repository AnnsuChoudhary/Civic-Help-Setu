import { describe, it, expect } from 'vitest';
import {
  JJ_TERMS,
  JJ_SERVICE_TERMS,
  UNCERTAINTY_LABELS,
} from '../data/juvenileJusticeGlossary.js';

describe('juvenileJusticeGlossary', () => {
  describe('JJ_TERMS', () => {
    it('has all key statutory terms', () => {
      const expectedTerms = [
        'CHILD',
        'CHILD_IN_NEED_OF_CARE_AND_PROTECTION',
        'CHILD_IN_CONFLICT_WITH_LAW',
        'JUVENILE_JUSTICE_BOARD',
        'CHILD_WELFARE_COMMITTEE',
        'REHABILITATION',
        'AFTERCARE',
        'SPECIAL_HOME',
        'CHILDREN_HOME',
        'PRELIMINARY_ASSESSMENT',
        'MEDIATION',
        'REintegrATION',
      ];

      expectedTerms.forEach((termKey) => {
        expect(JJ_TERMS[termKey]).toBeDefined();
        expect(JJ_TERMS[termKey].officialDefinition).toBeDefined();
        expect(JJ_TERMS[termKey].plainLanguage).toBeDefined();
        expect(JJ_TERMS[termKey].section).toBeDefined();
        expect(JJ_TERMS[termKey].source).toBeDefined();
      });
    });

    it('each term has plainLanguage that is non-empty', () => {
      Object.values(JJ_TERMS).forEach((term) => {
        expect(term.plainLanguage.trim().length).toBeGreaterThan(0);
      });
    });

    it('each term has a valid section reference', () => {
      Object.values(JJ_TERMS).forEach((term) => {
        expect(term.section.startsWith('Section')).toBe(true);
      });
    });
  });

  describe('JJ_SERVICE_TERMS', () => {
    it('has service-related terms', () => {
      const expectedTerms = [
        'COUNSELLING',
        'VOCATIONAL_TRAINING',
        'BRIDGE_COURSE',
        'INCOME_CERTIFICATE',
        'AADHAAR',
        'BIRTH_CERTIFICATE',
      ];

      expectedTerms.forEach((termKey) => {
        expect(JJ_SERVICE_TERMS[termKey]).toBeDefined();
        expect(typeof JJ_SERVICE_TERMS[termKey].plainLanguage).toBe('string');
      });
    });

    it('each service term has non-empty plainLanguage', () => {
      Object.values(JJ_SERVICE_TERMS).forEach((term) => {
        expect(term.plainLanguage.trim().length).toBeGreaterThan(0);
      });
    });
  });

  describe('UNCERTAINTY_LABELS', () => {
    it('has all expected uncertainty labels', () => {
      expect(UNCERTAINTY_LABELS.VERIFIED).toBe('verified');
      expect(UNCERTAINTY_LABELS.UNVERIFIED).toBe('unverified');
      expect(UNCERTAINTY_LABELS.STATE_VARIANT).toBe('stateVariant');
      expect(UNCERTAINTY_LABELS.PENDING).toBe('pending');
      expect(UNCERTAINTY_LABELS.USER_OBSERVATION).toBe('userObservation');
    });
  });
});