/**
 * Test suite for the Community Disaster Volunteer Credential and Training Verification Directory Service
 * Issue #3815 | Level 3 Feature
 *
 * Tests cover:
 * - Record validation and normalization
 * - Freshness computation
 * - Filtering by jurisdiction/category/status
 * - Aggregation metrics
 * - Low-bandwidth compaction
 * - Edge cases (stale sources, duplicates, incomplete records)
 * - Community observations and user milestones
 * - Human review queue workflow
 */

import { describe, expect, it } from 'vitest';
import {
  SERVICE_MODULE_METADATA,
  SERVICE_WORKFLOW_STAGES,
  SERVICE_DEFAULT_CHECKLIST_ITEMS,
  SERVICE_validateRecordInputFn,
  SERVICE_computeFreshness,
  SERVICE_compactForLowBandwidth,
  SERVICE_getInstructions,
  SERVICE_getCredentialGlossary,
  SERVICE_addObservation,
  SERVICE_addMilestone,
  SERVICE_flagForReview,
  SERVICE_getWorkflowStages,
  SERVICE_getDefaultChecklistItems,
  SERVICE_getModuleMetadata,
  SERVICE_getActiveCredentials,
  SERVICE_getStaleCredentials,
  SERVICE_getExpiredCredentials,
  SERVICE_getCredentialsByCategoryAndJurisdiction,
  SERVICE_getRecordsByJurisdiction,
  SERVICE_getSummaryMetrics,
  SERVICE_getAllServiceCategories,
  SERVICE_getAllStatusLabels,
  SERVICE_getAllConfidenceLevels,
  SERVICE_getGlossary,
  SERVICE_SENSITIVE_FIELD_PATTERNS,
} from '../services/volunteerCredentialService.js';

import {
  VOLUNTEER_CREDENTIALS,
} from '../data/volunteerCredential.js';

describe('Volunteer Credential Service - Module Metadata', () => {
  it('service module metadata is correctly defined', () => {
    expect(SERVICE_MODULE_METADATA.issueNumber).toBe(3815);
    expect(SERVICE_MODULE_METADATA.title).toContain('Volunteer Credential');
    expect(SERVICE_MODULE_METADATA.domain).toBe('volunteer-credential-directory');
    expect(SERVICE_MODULE_METADATA.collectsSensitivePII).toBe(false);
    expect(typeof SERVICE_MODULE_METADATA.officialSource).toBe('string');
  });
});

describe('Volunteer Credential Service - Workflow Stages', () => {
  it('workflow stages are defined', () => {
    expect(SERVICE_WORKFLOW_STAGES.length).toBe(8);
    expect(SERVICE_WORKFLOW_STAGES[0].id).toBe('intake');
    expect(SERVICE_WORKFLOW_STAGES[7].id).toBe('close');
    expect(SERVICE_WORKFLOW_STAGES[0].requiresAuth).toBe(false);
    expect(SERVICE_WORKFLOW_STAGES[7].requiresAuth).toBe(true);
    // Review and resolve require auth
    expect(SERVICE_WORKFLOW_STAGES[5].requiresAuth).toBe(true);
    expect(SERVICE_WORKFLOW_STAGES[6].requiresAuth).toBe(true);
  });

  it('default checklist items are defined', () => {
    expect(SERVICE_DEFAULT_CHECKLIST_ITEMS.length).toBe(6);
    expect(SERVICE_DEFAULT_CHECKLIST_ITEMS[0].id).toBe('chk-jurisdiction');
    expect(SERVICE_DEFAULT_CHECKLIST_ITEMS[0].mandatory).toBe(true);
    expect(SERVICE_DEFAULT_CHECKLIST_ITEMS[5].id).toBe('chk-conflicts');
    expect(SERVICE_DEFAULT_CHECKLIST_ITEMS[5].mandatory).toBe(false);
  });
});

describe('Volunteer Credential Service - Sensitive Field Patterns', () => {
  it('sensitive field patterns are defined for privacy', () => {
    expect(SERVICE_SENSITIVE_FIELD_PATTERNS.length).toBeGreaterThan(0);
    const hasAadhaar = SERVICE_SENSITIVE_FIELD_PATTERNS.some((p) => p.name === 'aadhaar');
    expect(hasAadhaar).toBe(true);
  });
});

describe('Volunteer Credential Service - Service Categories', () => {
  it('service categories are defined', () => {
    const categories = SERVICE_getAllServiceCategories();
    expect(categories.length).toBeGreaterThan(0);
    expect(categories).toContain('Search and Rescue');
    expect(categories).toContain('First Aid and Medical');
    expect(categories).toContain('Disaster Preparedness Education');
  });
});

describe('Volunteer Credential Service - Status Labels', () => {
  it('status labels are defined', () => {
    const statuses = SERVICE_getAllStatusLabels();
    // CREDENTIAL_ENTRY_STATUS uses uppercase keys: ACTIVE, STALE, etc.
    expect(statuses.ACTIVE).toBe('active');
    expect(statuses.STALE).toBe('stale');
    expect(statuses.EXPIRED).toBe('expired');
    expect(statuses.CONFLICTING).toBe('conflicting');
    expect(statuses.UNKNOWN).toBe('unknown');
    expect(statuses.UNAVAILABLE).toBe('unavailable');
    expect(statuses.AWAITING_VERIFICATION).toBe('awaiting_verification');
  });
});

describe('Volunteer Credential Service - Confidence Levels', () => {
  it('confidence levels are defined', () => {
    const levels = SERVICE_getAllConfidenceLevels();
    // CONFIDENCE_LEVEL uses uppercase keys: HIGH, MEDIUM, etc.
    expect(levels.HIGH).toBe('high');
    expect(levels.MEDIUM).toBe('medium');
    expect(levels.LOW).toBe('low');
    expect(levels.UNVERIFIED).toBe('unverified');
  });
});

describe('Volunteer Credential Service - Record Validation', () => {
  it('valid official record passes validation', () => {
    const result = SERVICE_validateRecordInputFn({
      name: 'Test Credential',
      jurisdiction: 'Delhi',
      serviceCategory: 'Search and Rescue',
      effectivePeriod: {
        publishedAt: '2026-01-01T00:00:00.000Z',
        effectiveFrom: '2026-01-01T00:00:00.000Z',
        verifiedAt: '2026-01-15T00:00:00.000Z',
      },
      source: {
        title: 'Test Source',
        url: 'https://example.com',
      },
      issuer: {
        name: 'Test Issuer',
        url: 'https://example.com',
        authorityType: 'Government',
      },
    }, true);
    expect(result.valid).toBe(true);
    expect(result.errors).toEqual([]);
  });

  it('official record missing name fails validation', () => {
    const result = SERVICE_validateRecordInputFn({
      jurisdiction: 'Delhi',
      serviceCategory: 'Search and Rescue',
    }, true);
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.includes('name'))).toBe(true);
  });

  it('official record missing jurisdiction fails validation', () => {
    const result = SERVICE_validateRecordInputFn({
      name: 'Test Credential',
      serviceCategory: 'Search and Rescue',
    }, true);
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.includes('jurisdiction'))).toBe(true);
  });

  it('official record missing serviceCategory fails validation', () => {
    const result = SERVICE_validateRecordInputFn({
      name: 'Test Credential',
      jurisdiction: 'Delhi',
    }, true);
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.includes('serviceCategory'))).toBe(true);
  });

  it('official record missing effectivePeriod fails validation', () => {
    const result = SERVICE_validateRecordInputFn({
      name: 'Test Credential',
      jurisdiction: 'Delhi',
      serviceCategory: 'Search and Rescue',
    }, true);
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.includes('effectivePeriod'))).toBe(true);
  });

  it('official record missing sourceUrl fails validation', () => {
    const result = SERVICE_validateRecordInputFn({
      name: 'Test Credential',
      jurisdiction: 'Delhi',
      serviceCategory: 'Search and Rescue',
      effectivePeriod: {
        publishedAt: '2026-01-01T00:00:00.000Z',
        effectiveFrom: '2026-01-01T00:00:00.000Z',
        verifiedAt: '2026-01-15T00:00:00.000Z',
      },
      issuer: {
        name: 'Test Issuer',
        url: 'https://example.com',
        authorityType: 'Government',
      },
    }, true);
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.includes('sourceUrl'))).toBe(true);
  });

  it('community observation passes validation with isOfficial=false', () => {
    const result = SERVICE_validateRecordInputFn({
      name: 'Community Observation',
      jurisdiction: 'Delhi',
      note: 'Noted possible training gap.',
    }, false);
    expect(result.valid).toBe(true);
    expect(result.errors).toEqual([]);
  });

  it('community observation with isOfficial=true fails validation', () => {
    const result = SERVICE_validateRecordInputFn({
      name: 'Community Observation',
      jurisdiction: 'Delhi',
      isOfficial: true,
    }, false);
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.includes('isOfficial'))).toBe(true);
  });

  it('official record missing verifiedAt fails validation', () => {
    const result = SERVICE_validateRecordInputFn({
      name: 'Test Credential',
      jurisdiction: 'Delhi',
      serviceCategory: 'Search and Rescue',
      effectivePeriod: {
        publishedAt: '2026-01-01T00:00:00.000Z',
        effectiveFrom: '2026-01-01T00:00:00.000Z',
        // verifiedAt intentionally missing
      },
      source: {
        title: 'Test Source',
        url: 'https://example.com',
      },
      issuer: {
        name: 'Test Issuer',
        url: 'https://example.com',
        authorityType: 'Government',
      },
    }, true);
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.includes('verification date'))).toBe(true);
  });
});

describe('Volunteer Credential Service - Record Freshness', () => {
  it('stale credential (>180 days) returns stale status', () => {
    const staleRecord = {
      id: 'test-rec-stale',
      name: 'Test Stale',
      jurisdiction: 'Mumbai',
      serviceCategory: 'Logistics',
      effectivePeriod: {
        publishedAt: '2025-10-01T00:00:00.000Z',
        effectiveFrom: '2025-10-01T00:00:00.000Z',
        verifiedAt: '2025-10-15T00:00:00.000Z', // >180 days ago
      },
      source: { url: 'https://example.com' },
      issuer: { name: 'Test', url: 'https://example.com', authorityType: 'Gov' },
    };
    const freshness = SERVICE_computeFreshness(staleRecord);
    expect(freshness.status).toBe('stale');
    expect(freshness.note).toContain('>180 days');
  });

  it('unavailable credential (no verification date) returns unavailable', () => {
    const unavailableRecord = {
      id: 'test-rec-unavail',
      name: 'Test Unavail',
      jurisdiction: 'Delhi',
      serviceCategory: 'SAR',
      effectivePeriod: {
        publishedAt: '2026-01-01T00:00:00.000Z',
        effectiveFrom: '2026-01-01T00:00:00.000Z',
        // verifiedAt missing
      },
      source: { url: 'https://example.com' },
      issuer: { name: 'Test', url: 'https://example.com', authorityType: 'Gov' },
    };
    const freshness = SERVICE_computeFreshness(unavailableRecord);
    expect(freshness.status).toBe('unavailable');
  });

  it('fresh credential (within 90 days) returns fresh status', () => {
    const recentRecord = {
      id: 'test-rec-recent',
      name: 'Test Recent',
      jurisdiction: 'Delhi',
      serviceCategory: 'SAR',
      effectivePeriod: {
        publishedAt: '2026-09-01T00:00:00.000Z',
        effectiveFrom: '2026-09-01T00:00:00.000Z',
        verifiedAt: '2026-11-01T00:00:00.000Z', // ~60 days ago
      },
      source: { url: 'https://example.com' },
      issuer: { name: 'Test', url: 'https://example.com', authorityType: 'Gov' },
    };
    const freshness = SERVICE_computeFreshness(recentRecord);
    expect(freshness.status).toBe('fresh');
  });
});

describe('Volunteer Credential Service - Jurisdiction Filtering', () => {
  it('gets active credentials for Delhi', () => {
    const active = SERVICE_getActiveCredentials('Delhi');
    expect(active.length).toBeGreaterThan(0);
    // Should only have active status credentials
    active.forEach((record) => {
      expect(record.jurisdiction).toBe('Delhi');
      expect(record.status).toBe('active');
    });
  });

  it('gets stale credentials for Mumbai', () => {
    const stale = SERVICE_getStaleCredentials('Mumbai');
    expect(stale.length).toBeGreaterThan(0);
    stale.forEach((record) => {
      expect(record.jurisdiction).toBe('Mumbai');
      expect(record.status).toBe('stale');
    });
  });

  it('gets expired credentials', () => {
    const expired = SERVICE_getExpiredCredentials('Delhi');
    expired.forEach((record) => {
      expect(record.status).toBe('expired');
    });
  });

  it('gets credentials by category and jurisdiction', () => {
    const creds = SERVICE_getCredentialsByCategoryAndJurisdiction(
      'Search and Rescue',
      'Delhi'
    );
    creds.forEach((record) => {
      expect(record.serviceCategory).toBe('Search and Rescue');
      expect(record.jurisdiction).toBe('Delhi');
    });
  });
});

describe('Volunteer Credential Service - Low-Bandwidth Compaction', () => {
  it('compacts a record for low-bandwidth mode', () => {
    const record = VOLUNTEER_CREDENTIALS[0];
    const compact = SERVICE_compactForLowBandwidth(record);
    expect(compact).not.toBeNull();
    expect(compact.id).toBe(record.id);
    expect(compact.name).toBe(record.name);
    expect(compact.jurisdiction).toBe(record.jurisdiction);
    expect(compact.serviceCategory).toBe(record.serviceCategory);
    expect(compact.status).toBe(record.status);
    // Should not include full content/glossary in compact form
    expect(compact).not.toHaveProperty('content');
    expect(compact).not.toHaveProperty('communityObservations');
  });

  it('returns null for null input', () => {
    expect(SERVICE_compactForLowBandwidth(null)).toBeNull();
  });
});

describe('Volunteer Credential Service - Community Observations and Milestones', () => {
  it('adds a community observation to an official credential', () => {
    const initialCount = VOLUNTEER_CREDENTIALS[0].communityObservations.length;
    const result = SERVICE_addObservation(VOLUNTEER_CREDENTIALS[0].id, {
      author: 'test-user',
      text: 'Community note about this credential.',
      submittedAt: new Date().toISOString(),
      jurisdiction: 'Delhi',
    });
    expect(result).toBe(true);
    expect(VOLUNTEER_CREDENTIALS[0].communityObservations.length).toBe(
      initialCount + 1
    );
  });

  it('adds a user milestone to a credential', () => {
    const initialCount = VOLUNTEER_CREDENTIALS[0].userMilestones.length;
    const result = SERVICE_addMilestone(VOLUNTEER_CREDENTIALS[0].id, {
      type: 'training_completed',
      date: new Date().toISOString(),
      description: 'Completed search and rescue training',
    });
    expect(result).toBe(true);
    expect(VOLUNTEER_CREDENTIALS[0].userMilestones.length).toBe(
      initialCount + 1
    );
  });

  it('flags a credential for review', () => {
    const initialStatus = VOLUNTEER_CREDENTIALS[0].status;
    const result = SERVICE_flagForReview(VOLUNTEER_CREDENTIALS[0].id, 'conflicting_sources');
    expect(result).toBe(true);
    expect(VOLUNTEER_CREDENTIALS[0].status).toBe('conflicting');
    expect(VOLUNTEER_CREDENTIALS[0].auditNote).toContain('conflicting_sources');
  });
});

describe('Volunteer Credential Service - Records Needing Review', () => {
  it('gets records needing review', () => {
    const needingReview = SERVICE_getRecordsNeedingReview();
    // Should include at least the stale and conflicting records
    expect(needingReview.length).toBeGreaterThan(0);
    needingReview.forEach((record) => {
      const needsReview =
        record.status === 'conflicting' ||
        record.status === 'stale' ||
        (record.communityObservations &&
          record.communityObservations.length > 0);
      expect(needsReview).toBe(true);
    });
  });
});

describe('Volunteer Credential Service - Summary Metrics', () => {
  it('gets summary metrics for a jurisdiction', () => {
    const metrics = SERVICE_getSummaryMetrics('Delhi');
    expect(metrics).toHaveProperty('total');
    expect(metrics).toHaveProperty('active');
    expect(metrics).toHaveProperty('fresh');
    expect(typeof metrics.total).toBe('number');
    expect(typeof metrics.active).toBe('number');
  });

  it('gets summary metrics for Mumbai', () => {
    const metrics = SERVICE_getSummaryMetrics('Mumbai');
    expect(metrics.total).toBeGreaterThanOrEqual(0);
  });
});

describe('Volunteer Credential Service - Glossary', () => {
  it('getCredentialGlossary returns glossary definitions', () => {
    const credential = VOLUNTEER_CREDENTIALS[0];
    const glossary = SERVICE_getCredentialGlossary(credential);
    expect(glossary).toHaveProperty('credential');
    expect(glossary).toHaveProperty('issuer');
    expect(glossary).toHaveProperty('jurisdiction');
    expect(glossary).toHaveProperty('effectivePeriod');
  });

  it('getGlossary returns the full glossary', () => {
    const glossary = SERVICE_getGlossary();
    expect(glossary).toHaveProperty('credential');
    expect(glossary).toHaveProperty('issuer');
    expect(glossary).toHaveProperty('jurisdiction');
    expect(glossary).toHaveProperty('renewal');
    expect(glossary).toHaveProperty('communityObservation');
  });
});

describe('Volunteer Credential Service - All Service Categories', () => {
  it('returns all service categories', () => {
    const categories = SERVICE_getAllServiceCategories();
    expect(categories.length).toBe(10); // 10 categories defined
    expect(categories).toContain('Search and Rescue');
    expect(categories).toContain('Emergency Shelter Management');
  });
});

describe('Volunteer Credential Service - All Status Labels', () => {
  it('returns all status labels', () => {
    const statuses = SERVICE_getAllStatusLabels();
    expect(typeof statuses).toBe('object');
    expect(Object.keys(statuses).length).toBeGreaterThan(0);
  });
});

describe('Volunteer Credential Service - All Confidence Levels', () => {
  it('returns all confidence levels', () => {
    const levels = SERVICE_getAllConfidenceLevels();
    expect(typeof levels).toBe('object');
    expect(Object.keys(levels).length).toBeGreaterThan(0);
  });
});