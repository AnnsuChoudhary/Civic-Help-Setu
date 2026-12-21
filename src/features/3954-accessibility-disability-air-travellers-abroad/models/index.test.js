/**
 * Unit tests for the typed models of the Accessibility and Disability Assistance
 * Rights for Indian Air Travellers Abroad feature (NSOC26 #3954).
 *
 * Tests cover:
 * - Typed model definitions (Destination, JourneySegment, TravellerNeed, etc.)
 * - SourceRecord validation patterns
 * - Rule origin enumeration
 * - Verification state enumeration
 * - Workflow and stage type safety
 */

import {
  JURISDICTION,
  RULE_ORIGIN,
  VERIFICATION_STATE,
  MODE,
  STATUS,
  DESTINATION_SOURCES,
  INDIAN_RULES,
  TRANSIT_RULES,
  AIRLINE_POLICIES,
  SOURCES,
  computeFreshnessWarnings,
  getRouteConfig,
  mergeApplicableRules,
} from './index.js';

describe('NSOC26 #3954: Typed Models', () => {
  describe('JURISDICTION enum', () => {
    it('should have the expected jurisdiction values', () => {
      expect(JURISDICTION).toEqual({
        INDIA: 'India',
        DESTINATION: 'destination',
        TRANSIT: 'transit',
        AIRLINE: 'airline',
      });
    });
  });

  describe('RULE_ORIGIN enum', () => {
    it('should have the expected rule origin values', () => {
      expect(RULE_ORIGIN).toEqual({
        INDIAN_RULES: 'indian_rules',
        DESTINATION_COUNTRY: 'destination_country',
        TRANSIT_REGULATIONS: 'transit_regulations',
        AIRLINE_POLICY: 'airline_policy',
      });
    });
  });

  describe('VERIFICATION_STATE enum', () => {
    it('should have the expected verification states', () => {
      expect(VERIFICATION_STATE).toEqual({
        VERIFIED: 'verified',
        UNVERIFIED: 'unverified',
        CONFLICTING: 'conflicting',
        UNKNOWN: 'unknown',
      });
    });
  });

  describe('MODE enum', () => {
    it('should have the expected mode values', () => {
      expect(MODE).toEqual({
        GUIDANCE: 'guidance',
        CHECKLIST: 'checklist',
        ITINERARY: 'itinerary',
      });
    });
  });

  describe('STATUS enum', () => {
    it('should have the expected status values', () => {
      expect(STATUS).toEqual({
        ACTIVE: 'active',
        SAVED: 'saved',
        ARCHIVED: 'archived',
        OFFLINE: 'offline',
      });
    });
  });

  describe('SOURCE_TYPES import', () => {
    it('should re-export SOURCE_TYPES from the disability schema', () => {
      expect(SOURCE_TYPES).toBeDefined();
      expect(typeof SOURCE_TYPES.VERIFIED_REQUIREMENT).toBe('string');
      expect(typeof SOURCE_TYPES.USER_REPORTED_EXPERIENCE).toBe('string');
    });
  });

  describe('getRouteConfig', () => {
    it('should return the US config for United States', () => {
      const config = getRouteConfig('United States');
      expect(config).not.toBeNull();
      if (config) {
        expect(config.stateCode).toBe('US-destination');
        expect(config.stateName).toBe('United States (Arrival)');
      }
    });

    it('should return null for unsupported country', () => {
      const config = getRouteConfig('Antarctica');
      expect(config).toBeNull();
    });

    it('should return null for custom destination', () => {
      const config = getRouteConfig('custom');
      expect(config).toBeNull();
    });
  });

  describe('mergeApplicableRules', () => {
    it('should merge Indian rules for mobility need', () => {
      const rules = mergeApplicableRules(['mobility'], 'United States', RULE_ORIGIN.INDIAN_RULES);
      expect(rules.length).toBeGreaterThan(0);
      // Should include Indian wheelchair-handling rule
      const hasWheelchairRule = rules.some((r) => r.id === 'indian-wheelchair-handling');
      expect(hasWheelchairRule).toBe(true);
    });

    it('should include destination-country rules when destination is provided', () => {
      const rules = mergeApplicableRules(['mobility'], 'United States', RULE_ORIGIN.INDIAN_RULES);
      // Should also include ACAA rules from destination
      const hasAcaaRule = rules.some((r) => r.id === 'us-acaa-wheelchair');
      expect(hasAcaaRule).toBe(true);
    });

    it('should return empty array for custom destination with no verified rules', () => {
      const rules = mergeApplicableRules(['mobility'], 'custom', RULE_ORIGIN.INDIAN_RULES);
      expect(rules.length).toBe(0);
    });
  });

  describe('computeFreshnessWarnings', () => {
    it('should return warnings for stale sources', () => {
      const warnings = computeFreshnessWarnings(SOURCES);
      // At minimum, the conflicting Gulf carrier source should be flagged
      expect(Array.isArray(warnings)).toBe(true);
      // Check that at least one warning exists (the gulf carrier one is conflicting)
      const gulfWarning = warnings.find(
        (w) => w.sourceId === 'middle-east-carrier-guidance-2021'
      );
      expect(gulfWarning).toBeDefined();
      if (gulfWarning) {
        expect(gulfWarning.daysSinceLastVerified).toBeDefined();
        expect(gulfWarning.message).toBeDefined();
      }
    });
  });

  describe('SourceRecord structure', () => {
    it('should have all required SourceRecord fields', () => {
      const sampleSource = SOURCES['rpwd-act-2016'];
      expect(sampleSource).toBeDefined();
      expect(typeof sampleSource.id).toBe('string');
      expect(typeof sampleSource.title).toBe('string');
      expect(sampleSource.authority).toBeDefined();
      expect(typeof sampleSource.effectiveDate).toBe('string');
      expect(typeof sampleSource.lastVerified).toBe('string');
      expect(typeof sampleSource.url).toBe('string');
      expect(sampleSource.official).toBeDefined();
      expect(sampleSource.verificationStatus).toBeDefined();
      expect(sampleSource.jurisdiction).toBeDefined();
      expect(typeof sampleSource.summary).toBe('string');
      expect(sampleSource.staleAfterDays).toBeDefined();
    });

    it('should verify US DOT source has correct structure', () => {
      const usSource = SOURCES['us-dot-2020'];
      expect(usSource.authority.jurisdiction).toBe('United States');
      expect(usSource.verificationStatus).toBe(VERIFICATION_STATE.VERIFIED);
      expect(usSource.url).toMatch(/^https?:\/\//);
    });
  });

  describe('Indian Rules structure', () => {
    it('should have all required Indian rule fields', () => {
      const sampleRule = INDIAN_RULES['indian-wheelchair-handling'];
      expect(sampleRule).toBeDefined();
      expect(typeof sampleRule.id).toBe('string');
      expect(typeof sampleRule.title).toBe('string');
      expect(sampleRule.origin).toBe(RULE_ORIGIN.INDIAN_RULES);
      expect(sampleRule.plainLanguage).toBeDefined();
      expect(Array.isArray(sampleRule.applicableNeeds)).toBe(true);
      expect(sampleRule.verificationStatus).toBeDefined();
    });

    it('should cover all needed rule categories', () => {
      const ruleKeys = Object.keys(INDIAN_RULES);
      const expectedCategories = [
        'indian-wheelchair-handling',
        'indian-accessible-seating',
        'indian-service-animal',
        'indian-hidden-disability',
        'indian-medication-devices',
        'rpwd-section-44',
      ];
      expectedCategories.forEach((key) => {
        expect(ruleKeys).toContain(key);
      });
    });
  });

  describe('Destination Rules structure', () => {
    it('should have US ACAA rules with correct jurisdiction', () => {
      const usRule = DESTINATION_RULES['us-acaa-wheelchair'];
      expect(usRule).toBeDefined();
      expect(usRule.jurisdiction).toBe('United States');
      expect(usRule.verificationStatus).toBe(VERIFICATION_STATE.VERIFIED);
      expect(usRule.source.authority.jurisdiction).toBe('United States');
    });

    it('should have EU regulation rules', () => {
      const euRule = DESTINATION_RULES['eu-1107-assistance'];
      expect(euRule).toBeDefined();
      expect(euRule.jurisdiction).toBe('European Union');
    });

    it('should have NZ CASA rules', () => {
      const nzRule = DESTINATION_RULES['nz-casa-wheelchair'];
      expect(nzRule).toBeDefined();
      expect(nzRule.jurisdiction).toBe('New Zealand');
    });

    it('should have AU CASR rules', () => {
      const auRule = DESTINATION_RULES['au-casar-wheelchair'];
      expect(auRule).toBeDefined();
      expect(auRule.jurisdiction).toBe('Australia');
    });
  });

  describe('Transit Rules structure', () => {
    it('should have Schengen transit rule', () => {
      const transitRule = TRANSIT_RULES['schengen-layover'];
      expect(transitRule).toBeDefined();
      expect(transitRule.origin).toBe(RULE_ORIGIN.TRANSIT_REGULATIONS);
      expect(transitRule.verificationStatus).toBeDefined();
    });

    it('should have Gulf carrier conflicting rule', () => {
      const transitRule = TRANSIT_RULES['gulf-connecting'];
      expect(transitRule).toBeDefined();
      expect(transitRule.verificationStatus).toBe(VERIFICATION_STATE.CONFLICTING);
      // Should have a note about it being conflicting
      expect(transitRule.plainLanguage).toContain('conflicting');
    });
  });

  describe('Airline Policies structure', () => {
    it('should have Air India policy', () => {
      const airlineRule = AIRLINE_POLICIES['airindia-wheelchair'];
      expect(airlineRule).toBeDefined();
      expect(airlineRule.origin).toBe(RULE_ORIGIN.AIRLINE_POLICY);
      expect(airlineRule.verificationStatus).toBeDefined();
    });

    it('should have British Airways hidden-disability policy', () => {
      const airlineRule = AIRLINE_POLICIES['british-airways-hidden'];
      expect(airlineRule).toBeDefined();
      expect(airlineRule.origin).toBe(RULE_ORIGIN.AIRLINE_POLICY);
    });
  });
});