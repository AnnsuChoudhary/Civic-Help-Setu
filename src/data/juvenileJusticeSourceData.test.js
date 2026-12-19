import { describe, it, expect } from 'vitest';
import {
  NATIONAL_SOURCES,
  STATE_SOURCES,
  getSourceById,
  getSourcesByJurisdiction,
  checkSupersession,
  getFreshnessStatus,
} from '../data/juvenileJusticeSourceData.js';

describe('juvenileJusticeSourceData', () => {
  describe('SOURCE record structure', () => {
    it('JJ_SOURCE_RECORD has expected fields', () => {
      const sample = NATIONAL_SOURCES.JJ_ACT_2015;
      expect(sample.id).toBeDefined();
      expect(sample.issuer).toBeDefined();
      expect(sample.title).toBeDefined();
      expect(sample.url).toMatch(/^https?:\/\//);
      expect(sample.publicationDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(sample.verifiedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(sample.supersededBy).toBeNullOrString;
      expect(sample.version).toBeDefined();
      expect(sample.description).toBeDefined();
      expect(sample.applicableJurisdiction).toBeDefined();
      expect(typeof sample.isPublished).toBe('boolean');
      expect(sample.conflictNotes).toBeNullOrString;
    });
  });

  describe('NATIONAL_SOURCES', () => {
    it('has JJ_ACT_2015 source', () => {
      const act = NATIONAL_SOURCES.JJ_ACT_2015;
      expect(act.id).toBe('jj-act-2015');
      expect(act.issuer).toContain('Ministry of Women and Child Development');
      expect(act.publicationDate).toBe('2015-12-22');
      expect(act.url).toContain('wcd.nic.in');
      expect(act.isPublished).toBe(true);
    });

    it('has JJ_RULES_2016 source', () => {
      const rules = NATIONAL_SOURCES.JJ_RULES_2016;
      expect(rules.id).toBe('jj-rules-2016');
      expect(rules.publicationDate).toBe('2016-03-21');
      expect(rules.isPublished).toBe(true);
    });

    it('has JJ_AMENDMENT_NOTICE_2021 source', () => {
      const amendment = NATIONAL_SOURCES.JJ_AMENDMENT_NOTICE_2021;
      expect(amendment.id).toBe('jj-amendment-2021');
      expect(amendment.publicationDate).toBe('2021-03-23');
    });

    it('has NCPCR_GUIDELINES_2024 source', () => {
      const guidelines = NATIONAL_SOURCES.NCPCR_GUIDELINES_2024;
      expect(guidelines.id).toBe('ncpcr-guidelines-2024');
      expect(guidelines.publicationDate).toBe('2024-01-15');
    });

    it('has CHILDLINE_1098_INTEGRATION source', () => {
      const childline = NATIONAL_SOURCES.CHILDLINE_1098_INTEGRATION;
      expect(childline.id).toBe('childline-1098');
      expect(childline.publicationDate).toBe('2023-11-01');
    });
  });

  describe('STATE_SOURCES', () => {
    it('has Delhi source', () => {
      const delhi = STATE_SOURCES.DELHI_JJ_GAZETTE_2024;
      expect(delhi).toBeDefined();
      expect(delhi.applicableJurisdiction).toContain('delhi');
    });

    it('has Maharashtra source', () => {
      const maha = STATE_SOURCES.MAHARASHTRA_JJ_CIRCULAR_2023;
      expect(maha).toBeDefined();
      expect(maha.applicableJurisdiction).toContain('maharashtra');
    });

    it('has Karnataka source', () => {
      const ka = STATE_SOURCES.KARNATAKA_JJ_GO_2022;
      expect(ka).toBeDefined();
      expect(ka.applicableJurisdiction).toContain('karnataka');
    });

    it('has Tamil Nadu source', () => {
      const tn = STATE_SOURCES.TAMIL_NADU_JJ_ORD_2023;
      expect(tn).toBeDefined();
      expect(tn.applicableJurisdiction).toContain('tamil-nadu');
    });
  });

  describe('getSourceById', () => {
    it('finds source by ID (case-insensitive)', () => {
      const source = getSourceById('jj-act-2015');
      expect(source).not.toBeNull();
      expect(source.id).toBe('jj-act-2015');
    });

    it('finds source by ID with different case', () => {
      const source = getSourceById('JJ_ACT_2015');
      expect(source).not.toBeNull();
      expect(source.id).toBe('jj-act-2015');
    });

    it('returns null for truly unknown ID', () => {
      const source = getSourceById('non-existent-source');
      expect(source).toBeNull();
    });
  });

  describe('getSourcesByJurisdiction', () => {
    it('gets all sources for "all" jurisdiction', () => {
      const allSources = getSourcesByJurisdiction('all');
      expect(allSources).toBeInstanceOf(Array);
      expect(allSources.length).toBeGreaterThan(0);
    });

    it('gets Delhi-specific sources', () => {
      const delhiSources = getSourcesByJurisdiction('delhi');
      expect(delhiSources).toBeInstanceOf(Array);
      expect(delhiSources.length).toBeGreaterThan(0);
      delhiSources.forEach((s) => {
        expect(s.applicableJurisdiction).toContain('delhi');
      });
    });

    it('gets Maharashtra-specific sources', () => {
      const mahaSources = getSourcesByJurisdiction('maharashtra');
      expect(mahaSources).toBeInstanceOf(Array);
      expect(mahaSources.length).toBeGreaterThan(0);
    });
  });

  describe('checkSupersession', () => {
    it('returns supersession info for JJ_RULES_2016', () => {
      const supersession = checkSupersession('jj-rules-2016');
      expect(supersession).toBeDefined();
      expect(supersession.supersessionDate).toBeDefined();
    });

    it('returns supersession info for JJ_ACT_2015 interaction', () => {
      const supersession = checkSupersession('jj-act-2015');
      expect(supersession).toBeDefined();
      expect(supersession.interactionDate).toBeDefined();
    });

    it('returns null for truly unknown source ID', () => {
      const supersession = checkSupersession('non-existent-source');
      expect(supersession).toBeNull();
    });
  });

  describe('getFreshnessStatus', () => {
    it('returns verified status for source with verifiedAt', () => {
      const status = getFreshnessStatus('jj-act-2015');
      expect(status.status).toBe('verified');
      expect(status.verifiedAt).toBeDefined();
    });

    it('returns stale status for stale source', () => {
      const status = getFreshnessStatus('jj-rules-2016');
      expect(status.status).toBe('stale');
    });

    it('returns unknown for source not found', () => {
      const status = getFreshnessStatus('non-existent');
      expect(status.status).toBe('unknown');
    });
  });
});

// Extend expect with custom matchers
expect.extend({
  toBeNullOrString(received) {
    const pass = received === null || typeof received === 'string';
    if (pass) {
      return { pass: true, message: () => 'Expected to be null or string but got ' + typeof received };
    } else {
      return {
        pass: false,
        message: () => `Expected null or string, received ${typeof received}: ${received}`,
      };
    }
  },
});