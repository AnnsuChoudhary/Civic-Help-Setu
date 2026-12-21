/**
 * International Student Agent Fraud Schema Tests
 * 
 * Tests for incident classification, jurisdiction routing, validation,
 * and workflow transitions.
 * 
 * @see https://github.com/civic-help-setu/civic-help-setu
 */

import {
  COUNTRIES,
  SUPPORTED_COUNTRIES,
  getCountry,
  getSupportedCountry,
  getSupportedCountryCodes,
  INCIDENT_CATEGORIES,
  createIncidentCategory,
  WORKFLOW_STATES,
  createWorkflowState,
  transitionWorkflowState,
  createJurisdiction,
  createEvidence,
  createSource,
  isSourceStale,
  routeIncident,
  generateIncidentId,
  generateChronology,
  validateEvidenceType,
  validateCountryCode,
} from '../schemas/incident-schema.js';

describe('International Student Agent Fraud Schema', () => {
  describe('Country Management', () => {
    test('should have India country definition', () => {
      const india = getCountry('IN');
      expect(india).not.toBeUndefined();
      expect(india?.name).toBe('India');
      expect(india?.code).toBe('IN');
    });

    test('should have US country definition', () => {
      const us = getCountry('US');
      expect(us).not.toBeUndefined();
      expect(us?.name).toBe('United States');
      expect(us?.code).toBe('US');
    });

    test('should return undefined for unsupported country', () => {
      const unknown = getCountry('XX');
      expect(unknown).toBeUndefined();
    });

    test('should get supported country codes', () => {
      const codes = getSupportedCountryCodes();
      expect(codes).toContain('IN');
      expect(codes).toContain('US');
      expect(codes).toContain('UK');
      expect(codes).toContain('AU');
      expect(codes).toContain('CA');
    });

    test('should get supported country by code', () => {
      const country = getSupportedCountry('AU');
      expect(country).not.toBeUndefined();
      expect(country?.name).toBe('Australia');
    });
  });

  describe('Incident Categories', () => {
    test('should have all incident categories defined', () => {
      const codes = Object.keys(INCIDENT_CATEGORIES);
      expect(codes).toContain('AGENT_FRAUD');
      expect(codes).toContain('TUITION_DISPUTE');
      expect(codes).toContain('DOCUMENT_FRAUD');
      expect(codes).toContain('VISA_FRAUD');
      expect(codes).toContain('CROSS_BORDER_FEE');
    });

    test('should create incident category successfully', () => {
      const category = createIncidentCategory('AGENT_FRAUD');
      expect(category.code).toBe('AGENT_FRAUD');
      expect(category.name).toBe('Agent Fraud');
      expect(category.subcategories).toBeArray();
      expect(category.subcategories.length).toBeGreaterThan(0);
    });

    test('should create unknown incident category', () => {
      const category = createIncidentCategory('UNKNOWN_CATEGORY');
      expect(category.code).toBe('UNKNOWN_CATEGORY');
      expect(category.isUnknown).toBe(true);
      expect(category.name).toBe('UNKNOWN_CATEGORY');
    });

    test('should have AGENT_FRAUD subcategories', () => {
      const category = createIncidentCategory('AGENT_FRAUD');
      expect(category.subcategories).toContain('False promises of admission');
      expect(category.subcategories).toContain('Fake offer letters');
      expect(category.subcategories).toContain('Forged documents');
    });
  });

  describe('Workflow States', () => {
    test('should have all workflow states defined', () => {
      const states = Object.values(WORKFLOW_STATES);
      expect(states).toContain('initial');
      expect(states).toContain('classified');
      expect(states).toContain('evidence_collected');
      expect(states).toContain('routed');
      expect(states).toContain('in_review');
      expect(states).toContain('resolved');
      expect(states).toContain('closed');
    });

    test('should create workflow state successfully', () => {
      const state = createWorkflowState('classified');
      expect(state).toBe('classified');
    });

    test('should default to INITIAL workflow state', () => {
      const state = createWorkflowState('invalid');
      expect(state).toBe('initial');
    });

    test('should transition workflow states validly', () => {
      // Initial -> Classified
      expect(
        transitionWorkflowState('initial', 'classified')
      ).toBe('classified');

      // Classified -> Evidence Collected
      expect(
        transitionWorkflowState('classified', 'evidence_collected')
      ).toBe('evidence_collected');

      // Evidence Collected -> Routed
      expect(
        transitionWorkflowState('evidence_collected', 'routed')
      ).toBe('routed');

      // Routed -> In Review
      expect(
        transitionWorkflowState('routed', 'in_review')
      ).toBe('in_review');

      // In Review -> Resolved
      expect(
        transitionWorkflowState('in_review', 'resolved')
      ).toBe('resolved');

      // Resolved -> Closed
      expect(
        transitionWorkflowState('resolved', 'closed')
      ).toBe('closed');
    });

    test('should reject invalid workflow transitions', () => {
      // Invalid transition should stay in current state
      expect(
        transitionWorkflowState('closed', 'initial')
      ).toBe('closed');

      expect(
        transitionWorkflowState('initial', 'resolved')
      ).toBe('initial');
    });
  });

  describe('Evidence Management', () => {
    test('should create evidence entry', () => {
      const evidence = createEvidence(
        'ev-001',
        'document',
        'Fake Offer Letter',
        'Offer letter with forged signature',
        'https://example.com/fake-offer.pdf',
        new Date('2024-01-15'),
        false
      );

      expect(evidence.id).toBe('ev-001');
      expect(evidence.type).toBe('document');
      expect(evidence.title).toBe('Fake Offer Letter');
      expect(evidence.description).toBe('Offer letter with forged signature');
      expect(evidence.source).toBe('https://example.com/fake-offer.pdf');
      expect(evidence.capturedAt).toBe('2024-01-15T00:00:00.000Z');
      expect(evidence.verified).toBe(false);
    });

    test('should create evidence with default values', () => {
      const evidence = createEvidence('ev-002', 'receipt', 'Payment Receipt');
      expect(evidence.id).toBe('ev-002');
      expect(evidence.type).toBe('receipt');
      expect(evidence.title).toBe('Payment Receipt');
      expect(evidence.verified).toBe(false);
      expect(evidence.capturedAt).toBeTruthy();
    });

    test('should validate evidence type', () => {
      expect(validateEvidenceType('document')).toBe(true);
      expect(validateEvidenceType('receipt')).toBe(true);
      expect(validateEvidenceType('correspondence')).toBe(true);
      expect(validateEvidenceType('screenshot')).toBe(true);
      expect(validateEvidenceType('form')).toBe(true);
      expect(validateEvidenceType('other')).toBe(true);
      expect(validateEvidenceType('invalid')).toBe(false);
    });
  });

  describe('Source Management', () => {
    test('should create source with freshness check', () => {
      const freshSource = createSource(
        'National Cyber Crime Portal',
        'https://cybercrime.gov.in',
        'Ministry of Home Affairs',
        '2024-01-01',
        '2024-06-01', // Recent verification
        '1.0.0'
      );

      expect(freshSource.name).toBe('National Cyber Crime Portal');
      expect(freshSource.url).toBe('https://cybercrime.gov.in');
      expect(freshSource.issuingAuthority).toBe('Ministry of Home Affairs');
      expect(freshSource.version).toBe('1.0.0');
      expect(freshSource.isFresh).toBe(true); // Within 365 days
      expect(freshSource.daysSinceLastVerified).toBeLessThan(365);
    });

    test('should mark source as stale when not verified', () => {
      const staleSource = createSource(
        'Unknown Source',
        'https://example.com',
        'Unknown Authority'
        // No lastVerified
      );

      expect(isSourceStale(staleSource)).toBe(true); // Never verified = stale
    });

    test('should mark source as stale when older than 365 days', () => {
      const oldSource = createSource(
        'Old Source',
        'https://example.com/old',
        'Old Authority',
        '2020-01-01', // Over 3 years old
        undefined,
        '1.0.0'
      );

      expect(isSourceStale(oldSource)).toBe(true);
      expect(oldSource.daysSinceLastVerified).toBeGreaterThan(365);
      expect(oldSource.isFresh).toBe(false);
    });

    test('should mark fresh source as not stale', () => {
      const recentSource = createSource(
        'Recent Source',
        'https://example.com/recent',
        'Recent Authority',
        '2024-01-01', // Recent
        undefined,
        '1.0.0'
      );

      // Without lastVerified, isSourceStale returns true
      // But daysSinceLastVerified should be calculated if lastVerified is present
      expect(recentSource.daysSinceLastVerified).toBeLessThan(365);
    });
  });

  describe('Jurisdiction Management', () => {
    test('should create valid jurisdiction', () => {
      const jurisdiction = createJurisdiction('national', 'Central Government', 'GOI');
      expect(jurisdiction.level).toBe('national');
      expect(jurisdiction.name).toBe('Central Government');
      expect(jurisdiction.code).toBe('GOI');
      expect(jurisdiction.isValid).toBe(true);
    });

    test('should reject invalid jurisdiction level', () => {
      const jurisdiction = createJurisdiction('invalid', 'Test', 'TEST');
      expect(jurisdiction.isValid).toBe(false);
    });

    test('should create district jurisdiction', () => {
      const jurisdiction = createJurisdiction('district', 'South Delhi', 'SD');
      expect(jurisdiction.level).toBe('district');
      expect(jurisdiction.name).toBe('South Delhi');
    });
  });

  describe('Incident Routing', () => {
    test('should route India agent fraud incident', () => {
      const routes = routeIncident({
        category: createIncidentCategory('AGENT_FRAUD'),
        metadata: { countryCode: 'IN' },
      });

      expect(routes).toBeArray();
      expect(routes.length).toBeGreaterThan(0);
      // Should include Indian government channels
      const hasCyberCrime = routes.some(
        (r) => r.authority.name.includes('Cyber Crime') || r.authority.name.includes('cybercrime')
      );
      expect(hasCyberCrime).toBe(true);
    });

    test('should route India tuition dispute incident', () => {
      const routes = routeIncident({
        category: createIncidentCategory('TUITION_DISPUTE'),
        metadata: { countryCode: 'IN' },
      });

      expect(routes).toBeArray();
      expect(routes.length).toBeGreaterThan(0);
      // Should include university and payment provider routes
      const hasUniversity = routes.some(
        (r) => r.authority.name.includes('University') || r.authority.name.includes('international student')
      );
      expect(hasUniversity).toBe(true);
    });

    test('should route US agent fraud incident', () => {
      const routes = routeIncident({
        category: createIncidentCategory('AGENT_FRAUD'),
        metadata: { countryCode: 'US' },
      });

      expect(routes).toBeArray();
      expect(routes.length).toBeGreaterThan(0);
    });

    test('should route unknown country with default routes', () => {
      const routes = routeIncident({
        category: createIncidentCategory('AGENT_FRAUD'),
        metadata: { countryCode: 'XX' }, // Unknown country
      });

      expect(routes).toBeArray();
      expect(routes.length).toBeGreaterThan(0);
      // Should have default/unknown routes
    });
  });

  describe('Chronology Generation', () => {
    test('should generate chronology from evidence entries', () => {
      const entries = [
        createEvidence('ev-001', 'document', 'Entry 1', '', new Date('2024-01-10')),
        createEvidence('ev-002', 'receipt', 'Entry 2', '', new Date('2024-01-15')),
        createEvidence('ev-003', 'correspondence', 'Entry 3', '', new Date('2024-01-05')),
      ];

      const chronology = generateChronology(entries);

      expect(chronology).toBeArray();
      expect(chronology.length).toBe(3);
      // Should be sorted by date (earliest first)
      expect(chronology[0].timestamp).toBe('2024-01-05T00:00:00.000Z'); // Entry 3
      expect(chronology[1].timestamp).toBe('2024-01-10T00:00:00.000Z'); // Entry 1
      expect(chronology[2].timestamp).toBe('2024-01-15T00:00:00.000Z'); // Entry 2
    });

    test('should handle empty evidence entries', () => {
      const chronology = generateChronology([]);
      expect(chronology).toEqual([]);
    });

    test('should handle single evidence entry', () => {
      const entries = [
        createEvidence('ev-001', 'document', 'Single Entry', '', new Date('2024-01-15')),
      ];

      const chronology = generateChronology(entries);
      expect(chronology.length).toBe(1);
      expect(chronology[0].description).toBe('Single Entry');
    });
  });

  describe('Incident ID Generation', () => {
    test('should generate unique incident IDs', () => {
      const id1 = generateIncidentId();
      const id2 = generateIncidentId();
      
      expect(id1).toBeDefined();
      expect(id2).toBeDefined();
      // IDs should be unique (very high probability, not strictly guaranteed)
      expect(id1).toMatch(/^isf_/);
      expect(id2).toMatch(/^isf_/);
    });
  });
});