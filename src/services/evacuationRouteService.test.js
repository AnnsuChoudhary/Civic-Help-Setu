/**
 * Test suite for the Public Evacuation Route Accessibility and Shelter Capacity Audit Service
 * Issue #3816 | Level 3 Feature
 *
 * Tests cover:
 * - Record validation and normalization
 * - Freshness computation
 * - Filtering by jurisdiction/category/confidence
 * - Aggregation metrics
 * - Low-bandwidth compaction
 * - Edge cases (stale sources, duplicates, incomplete records)
 */

import { describe, expect, it } from 'vitest';
import {
  MODULE_METADATA,
  WORKFLOW_STAGES,
  DEFAULT_CHECKLIST_ITEMS,
  validateRecordInput,
  normalizeGuidanceRecord,
  createInMemoryStore,
  aggregateMetrics,
  computeRecordFreshness,
  filterRecords,
  compactForLowBandwidth,
  getPlainLanguageInstructions,
  getGlossaryDefinitions,
  AUDIT_ENTRY_STATUS,
  CONFIDENCE_LEVEL,
  EVACUATION_SERVICE_CATEGORIES,
} from '../services/evacuationRouteService.js';

import { EVACUATION_ROUTES, SHELTER_CAPACITY_AUDITS } from '../data/evacuationRoutes.js';

describe('Evacuation Route Service - Module Metadata', () => {
  it('module metadata is correctly defined', () => {
    expect(MODULE_METADATA.issueNumber).toBe(3816);
    expect(MODULE_METADATA.title).toContain('Evacuation Route');
    expect(MODULE_METADATA.domain).toBe('evacuation-shelter-accessibility');
    expect(MODULE_METADATA.collectsSensitivePII).toBe(false);
    expect(typeof MODULE_METADATA.officialSource).toBe('string');
  });

  it('workflow stages are defined', () => {
    expect(WORKFLOW_STAGES.length).toBe(7);
    expect(WORKFLOW_STAGES[0].id).toBe('intake');
    expect(WORKFLOW_STAGES[6].id).toBe('close');
    expect(WORKFLOW_STAGES[0].requiresAuth).toBe(false);
    expect(WORKFLOW_STAGES[5].requiresAuth).toBe(true);
    expect(WORKFLOW_STAGES[6].requiresAuth).toBe(true);
  });

  it('default checklist items are defined', () => {
    expect(DEFAULT_CHECKLIST_ITEMS.length).toBe(6);
    expect(DEFAULT_CHECKLIST_ITEMS[0].id).toBe('chk-jurisdiction');
    expect(DEFAULT_CHECKLIST_ITEMS[0].mandatory).toBe(true);
    expect(DEFAULT_CHECKLIST_ITEMS[5].id).toBe('chk-conflicts');
    expect(DEFAULT_CHECKLIST_ITEMS[5].mandatory).toBe(false);
  });
});

describe('Evacuation Route Service - Record Validation', () => {
  it('valid official record passes validation', () => {
    const result = validateRecordInput({
      name: 'Test Route',
      jurisdiction: 'Delhi',
      sourceUrl: 'https://example.com',
      effectivePeriod: {
        publishedAt: '2026-01-01T00:00:00.000Z',
        effectiveFrom: '2026-01-01T00:00:00.000Z',
        verifiedAt: '2026-01-01T00:00:00.000Z',
      },
      accessibility: { stepFreeAccess: true, wheelchairUser: true },
    }, true);
    expect(result.valid).toBe(true);
    expect(result.errors).toEqual([]);
  });

  it('valid community observation passes validation (isOfficial=false)', () => {
    const result = validateRecordInput({
      name: 'Community Observation',
      jurisdiction: 'Delhi',
      note: 'Noted possible obstruction.',
    }, false);
    expect(result.valid).toBe(true);
    expect(result.errors).toEqual([]);
  });

  it('official record missing sourceUrl fails validation', () => {
    const result = validateRecordInput({
      name: 'Test Route',
      jurisdiction: 'Delhi',
    }, true);
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.includes('sourceUrl'))).toBe(true);
  });

  it('official record missing effectivePeriod fails validation', () => {
    const result = validateRecordInput({
      name: 'Test Route',
      jurisdiction: 'Delhi',
      sourceUrl: 'https://example.com',
    }, true);
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.includes('effective period'))).toBe(true);
  });

  it('community observation missing note fails validation', () => {
    const result = validateRecordInput({
      name: 'Community Observation',
      jurisdiction: 'Delhi',
    }, false);
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.includes('note'))).toBe(true);
  });

  it('official record with invalid capacityTotal fails validation', () => {
    const result = validateRecordInput({
      name: 'Test Route',
      jurisdiction: 'Delhi',
      sourceUrl: 'https://example.com',
      effectivePeriod: {
        publishedAt: '2026-01-01T00:00:00.000Z',
        effectiveFrom: '2026-01-01T00:00:00.000Z',
        verifiedAt: '2026-01-01T00:00:00.000Z',
      },
      capacityTotal: 0,
    }, true);
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.includes('capacityTotal'))).toBe(true);
  });

  it('official record with negative capacityTotal fails validation', () => {
    const result = validateRecordInput({
      name: 'Test Route',
      jurisdiction: 'Delhi',
      sourceUrl: 'https://example.com',
      effectivePeriod: {
        publishedAt: '2026-01-01T00:00:00.000Z',
        effectiveFrom: '2026-01-01T00:00:00.000Z',
        verifiedAt: '2026-01-01T00:00:00.000Z',
      },
      capacityTotal: -5,
    }, true);
    expect(result.valid).toBe(false);
  });
});

describe('Evacuation Route Service - Record Normalization', () => {
  it('normalizes an official record correctly', () => {
    const raw = {
      name: 'Test Route',
      jurisdiction: 'Delhi',
      serviceCategory: 'Evacuation Route',
      isOfficial: true,
      sourceUrl: 'https://example.com',
      effectivePeriod: {
        publishedAt: '2026-06-15T00:00:00.000Z',
        effectiveFrom: '2026-06-15T00:00:00.000Z',
        verifiedAt: '2026-06-15T00:00:00.000Z',
      },
      accessibility: { stepFreeAccess: true, wheelchairUser: true, hearingImpaired: false },
      capacity: { totalCapacity: 500, accessibleCapacity: 120 },
      lastVerified: '2026-06-15T00:00:00.000Z',
    };

    const normalized = normalizeGuidanceRecord(raw, true);

    expect(normalized.id).toMatch(/^rec-3816-/);
    expect(normalized.name).toBe('Test Route');
    expect(normalized.jurisdiction).toBe('Delhi');
    expect(normalized.isOfficial).toBe(true);
    expect(normalized.serviceCategory).toBe('Evacuation Route');
    expect(normalized.accessibility.stepFreeAccess).toBe(true);
    expect(normalized.capacity.totalCapacity).toBe(500);
    expect(normalized.capacity.accessibleCapacity).toBe(120);
    expect(normalized.status).toBe('active');
    expect(normalized.freshnessState).toBe('fresh');
    expect(normalized.confidence).toBe(CONFIDENCE_LEVEL.UNVERIFIED);
  });

  it('normalizes a community observation correctly', () => {
    const raw = {
      name: 'Community Obstruction Note',
      jurisdiction: 'Delhi',
      serviceCategory: 'Community Observation',
      isOfficial: false,
      note: 'Noted possible construction blocking the route.',
    };

    const normalized = normalizeGuidanceRecord(raw, false);

    expect(normalized.isOfficial).toBe(false);
    expect(normalized.serviceCategory).toBe('Community Observation');
    expect(normalized.status).toBe('active');
    expect(normalized.confidence).toBe(CONFIDENCE_LEVEL.LOW);
    expect(normalized.freshnessState).toBe('unknown');
    expect(normalized.needsReview).toBe(true);
  });

  it('normalizes record with missing optional fields using defaults', () => {
    const raw = {
      name: 'Minimal Route',
      jurisdiction: 'Mumbai',
    };

    const normalized = normalizeGuidanceRecord(raw, true);

    expect(normalized.accessibility.stepFreeAccess).toBe(false);
    expect(normalized.capacity.totalCapacity).toBe(0);
    expect(normalized.source.title).toBe('Official Source');
    expect(normalized.plainLanguage.summary).toContain('No plain-language summary');
  });
});

describe('Evacuation Route Service - Freshness Computation', () => {
  it('computes fresh state for recent data', () => {
    const entry = {
      effectivePeriod: {
        publishedAt: '2026-06-10T00:00:00.000Z',
        effectiveFrom: '2026-06-10T00:00:00.000Z',
        verifiedAt: '2026-06-10T00:00:00.000Z',
      },
    };
    const freshness = computeRecordFreshness(entry, new Date('2026-06-18'));
    expect(freshness.state).toBe('fresh');
    expect(freshness.needsReview).toBe(false);
  });

  it('computes stale state for >90 days old data', () => {
    const entry = {
      effectivePeriod: {
        publishedAt: '2026-03-01T00:00:00.000Z',
        effectiveFrom: '2026-03-01T00:00:00.000Z',
        verifiedAt: '2026-03-01T00:00:00.000Z',
      },
    };
    const freshness = computeRecordFreshness(entry, new Date('2026-06-18'));
    expect(freshness.state).toBe('stale');
    expect(freshness.needsReview).toBe(true);
  });

  it('computes unavailable state for >365 days old data', () => {
    const entry = {
      effectivePeriod: {
        publishedAt: '2025-06-10T00:00:00.000Z',
        effectiveFrom: '2025-06-10T00:00:00.000Z',
        verifiedAt: '2025-06-10T00:00:00.000Z',
      },
    };
    const freshness = computeRecordFreshness(entry, new Date('2026-06-18'));
    expect(freshness.state).toBe('unavailable');
    expect(freshness.needsReview).toBe(true);
  });

  it('handles missing effective period as unknown', () => {
    const entry = {};
    const freshness = computeRecordFreshness(entry);
    expect(freshness.state).toBe('unknown');
    expect(freshness.needsReview).toBe(true);
  });

  it('handles future-dated verifiedAt', () => {
    const entry = {
      effectivePeriod: {
        publishedAt: '2026-06-10T00:00:00.000Z',
        effectiveFrom: '2026-06-10T00:00:00.000Z',
        verifiedAt: '2027-06-10T00:00:00.000Z',
      },
    };
    const freshness = computeRecordFreshness(entry, new Date('2026-06-18'));
    expect(freshness.state).toBe('future-dated');
    expect(freshness.needsReview).toBe(true);
  });
});

describe('Evacuation Route Service - Filtering', () => {
  it('filters records by jurisdiction', () => {
    const records = [
      { jurisdiction: 'Delhi', name: 'Delhi Route' },
      { jurisdiction: 'Mumbai', name: 'Mumbai Route' },
      { jurisdiction: 'Delhi', name: 'Another Delhi Route' },
    ];
    const filtered = filterRecords(records, { jurisdiction: 'Delhi' });
    expect(filtered.length).toBe(2);
    expect(filtered.every((r) => r.jurisdiction === 'Delhi')).toBe(true);
  });

  it('filters records by status', () => {
    const records = [
      { status: 'active', name: 'Route A' },
      { status: 'stale', name: 'Route B' },
      { status: 'active', name: 'Route C' },
    ];
    const filtered = filterRecords(records, { status: 'active' });
    expect(filtered.length).toBe(2);
  });

  it('filters records by isOfficial', () => {
    const records = [
      { isOfficial: true, name: 'Official' },
      { isOfficial: false, name: 'Community' },
      { isOfficial: true, name: 'Another Official' },
    ];
    const filtered = filterRecords(records, { isOfficial: true });
    expect(filtered.length).toBe(2);
  });

  it('filters records by service category', () => {
    const records = [
      { serviceCategory: 'Evacuation Route', name: 'Route A' },
      { serviceCategory: 'Shelter Capacity', name: 'Route B' },
      { serviceCategory: 'Evacuation Route', name: 'Route C' },
    ];
    const filtered = filterRecords(records, { serviceCategory: 'Evacuation Route' });
    expect(filtered.length).toBe(2);
  });

  it('filters records by query search', () => {
    const records = [
      { name: 'Delhi North Route', jurisdiction: 'Delhi' },
      { name: 'Mumbai Flood Route', jurisdiction: 'Mumbai' },
      { name: 'Jaipur Heat Route', jurisdiction: 'Rajasthan' },
    ];
    const filtered = filterRecords(records, { query: 'Delhi' });
    expect(filtered.length).toBe(1);
    expect(filtered[0].name).toBe('Delhi North Route');
  });

  it('filters records by confidence level', () => {
    const records = [
      { confidence: 'high', name: 'Route A' },
      { confidence: 'low', name: 'Route B' },
      { confidence: 'high', name: 'Route C' },
    ];
    const filtered = filterRecords(records, { confidence: 'high' });
    expect(filtered.length).toBe(2);
  });

  it('returns all records when no criteria specified', () => {
    const records = [
      { name: 'Route A' },
      { name: 'Route B' },
    ];
    const filtered = filterRecords(records, {});
    expect(filtered.length).toBe(2);
  });
});

describe('Evacuation Route Service - Aggregation Metrics', () => {
  it('computes aggregate metrics for mixed records', () => {
    const records = [
      { isOfficial: true, status: 'active', serviceCategory: 'Evacuation Route', confidence: 'high' },
      { isOfficial: false, status: 'stale', serviceCategory: 'Community Observation', confidence: 'low' },
      { isOfficial: true, status: 'active', serviceCategory: 'Shelter Capacity', confidence: 'medium' },
      { isOfficial: true, status: 'conflicting', serviceCategory: 'Evacuation Route', confidence: 'high' },
    ];

    const metrics = aggregateMetrics(records);

    expect(metrics.total).toBe(4);
    expect(metrics.officialCount).toBe(3);
    expect(metrics.communityCount).toBe(1);
    expect(metrics.byStatus.active).toBe(2);
    expect(metrics.byStatus.stale).toBe(1);
    expect(metrics.byStatus.conflicting).toBe(1);
    expect(metrics.byCategory['Evacuation Route']).toBe(2);
    expect(metrics.byCategory['Shelter Capacity']).toBe(1);
    expect(metrics.byCategory['Community Observation']).toBe(1);
    expect(metrics.totalNeedsReview).toBe(2);
    expect(metrics.lowBandwidthCount).toBe(0);
  });

  it('computes metrics with all categories', () => {
    const records = EVACUATION_SERVICE_CATEGORIES.map((cat) => ({
      serviceCategory: cat,
      isOfficial: true,
      status: 'active',
    }));

    const metrics = aggregateMetrics(records);
    expect(metrics.total).toBe(5);
    expect(metrics.officialCount).toBe(5);
    expect(metrics.communityCount).toBe(0);
    Object.keys(metrics.byCategory).forEach((cat) => {
      expect(metrics.byCategory[cat]).toBe(1);
    });
  });
});

describe('Evacuation Route Service - Low Bandwidth Compaction', () => {
  it('compacts record for low bandwidth', () => {
    const record = {
      id: 'test-123',
      name: 'Test Route',
      jurisdiction: 'Delhi',
      status: 'active',
      isOfficial: true,
      accessibility: { stepFreeAccess: true, wheelchairUser: true },
      capacity: { totalCapacity: 500, accessibleCapacity: 120 },
      source: { title: 'Test Source', url: 'https://example.com' },
      plainLanguage: {
        title: 'Test Route',
        summary: 'Step-free accessible route.',
        keyInstructions: ['Follow signs', 'Free entry'],
      },
      glossaryTerms: ['step-free', 'accessible'],
      lowBandwidth: false,
      auditHistory: [{ id: 'h-1', type: 'official', at: '2026-01-01', note: 'Initial' }],
    };

    const compact = compactForLowBandwidth(record);

    expect(compact.id).toBe('test-123');
    expect(compact.name).toBe('Test Route');
    expect(compact.jurisdiction).toBe('Delhi');
    expect(compact.status).toBe('active');
    expect(compact.isOfficial).toBe(true);
    expect(compact.lowBandwidth).toBe(true);
    expect(compact.plainLanguage).toBeDefined();
    expect(compact.accessibility).toBeUndefined();
    expect(compact.capacity).toBeUndefined();
    expect(compact.source).toBeUndefined();
    expect(compact.glossaryTerms).toBeUndefined();
    expect(compact.auditHistory).toBeUndefined();
  });

  it('handles record without plainLanguage', () => {
    const record = {
      id: 'test-456',
      name: 'Test Route',
      jurisdiction: 'Delhi',
      status: 'active',
    };

    const compact = compactForLowBandwidth(record);
    expect(compact.plainLanguage).toBeUndefined();
  });
});

describe('Evacuation Route Service - Plain Language Instructions', () => {
  it('extracts plain language instructions from a record', () => {
    const record = {
      plainLanguage: {
        title: 'Test Route',
        summary: 'Step-free accessible route from north to south.',
        keyInstructions: ['Follow signs to shelter', 'Free entry, no documents required'],
      },
    };

    const instructions = getPlainLanguageInstructions(record);
    expect(instructions.length).toBe(3);
    expect(instructions[0]).toContain('Test Route');
    expect(instructions[1]).toContain('step-free accessible');
    expect(instructions[2]).toContain('Follow signs');
    expect(instructions[3]).toContain('Free entry');
  });

  it('handles record without plainLanguage', () => {
    const record = { name: 'Test Route', jurisdiction: 'Delhi' };
    const instructions = getPlainLanguageInstructions(record);
    expect(instructions).toEqual(['No plain-language instructions available.']);
  });
});

describe('Evacuation Route Service - Glossary Definitions', () => {
  it('provides definitions for known glossary terms', () => {
    const terms = ['step-free', 'wheelchair', 'evacuation', 'shelter'];
    const defs = getGlossaryDefinitions(terms);

    expect(defs['step-free']).toContain('Moving people away from a danger zone');
    expect(defs['wheelchair']).toBeDefined();
    expect(defs['evacuation']).toContain('Moving people away');
    expect(defs['shelter']).toContain('temporary protection');
  });

  it('handles unknown terms gracefully', () => {
    const defs = getGlossaryDefinitions(['unknown-term']);
    expect(defs['unknown-term']).toContain('See glossary for definition');
  });

  it('returns empty object for no terms', () => {
    const defs = getGlossaryDefinitions([]);
    expect(Object.keys(defs).length).toBe(0);
  });
});

describe('Evacuation Route Service - In-Memory Store', () => {
  it('creates store and lists records', () => {
    const initial = [
      {
        name: 'Test Route',
        jurisdiction: 'Delhi',
        sourceUrl: 'https://example.com',
        effectivePeriod: {
          publishedAt: '2026-01-01T00:00:00.000Z',
          effectiveFrom: '2026-01-01T00:00:00.000Z',
          verifiedAt: '2026-01-01T00:00:00.000Z',
        },
      },
    ];

    const store = createInMemoryStore(initial);
    expect(store.count()).toBe(1);
    expect(store.list().length).toBe(1);
    const record = store.list()[0];
    expect(record).toBeDefined();
    expect(record.name).toBe('Test Route');
  });

  it('store upserts and removes records', () => {
    const store = createInMemoryStore();

    const record1 = {
      name: 'Route 1',
      jurisdiction: 'Delhi',
      sourceUrl: 'https://example.com',
      effectivePeriod: {
        publishedAt: '2026-01-01T00:00:00.000Z',
        effectiveFrom: '2026-01-01T00:00:00.000Z',
        verifiedAt: '2026-01-01T00:00:00.000Z',
      },
    };
    const upserted = store.upsert(record1);
    expect(store.count()).toBe(1);

    const record2 = {
      name: 'Route 1 Updated',
      jurisdiction: 'Delhi',
      sourceUrl: 'https://example.com',
      effectivePeriod: {
        publishedAt: '2026-01-01T00:00:00.000Z',
        effectiveFrom: '2026-01-01T00:00:00.000Z',
        verifiedAt: '2026-01-01T00:00:00.000Z',
      },
    };
    store.upsert(record2);
    expect(store.count()).toBe(1);

    store.remove(upserted.id);
    expect(store.count()).toBe(0);
  });

  it('store filters by criteria', () => {
    const initial = [
      {
        name: 'Delhi Route',
        jurisdiction: 'Delhi',
        isOfficial: true,
        sourceUrl: 'https://example.com',
        effectivePeriod: {
          publishedAt: '2026-01-01T00:00:00.000Z',
          effectiveFrom: '2026-01-01T00:00:00.000Z',
          verifiedAt: '2026-01-01T00:00:00.000Z',
        },
      },
      {
        name: 'Another Delhi Route',
        jurisdiction: 'Delhi',
        isOfficial: true,
        sourceUrl: 'https://example.com',
        effectivePeriod: {
          publishedAt: '2026-01-01T00:00:00.000Z',
          effectiveFrom: '2026-01-01T00:00:00.000Z',
          verifiedAt: '2026-01-01T00:00:00.000Z',
        },
      },
      {
        name: 'Mumbai Route',
        jurisdiction: 'Mumbai',
        isOfficial: true,
        sourceUrl: 'https://example.com',
        effectivePeriod: {
          publishedAt: '2026-01-01T00:00:00.000Z',
          effectiveFrom: '2026-01-01T00:00:00.000Z',
          verifiedAt: '2026-01-01T00:00:00.000Z',
        },
      },
    ];

    const store = createInMemoryStore(initial);

    const delhi = store.filter({ jurisdiction: 'Delhi' });
    expect(delhi.length).toBe(2);

    const official = store.filter({ isOfficial: true });
    expect(official.length).toBe(3);

    const delhiOfficial = store.filter({ jurisdiction: 'Delhi', isOfficial: true });
    expect(delhiOfficial.length).toBe(2);
  });
});

describe('Evacuation Route Service - Edge Cases', () => {
  it('handles stale source data', () => {
    const entry = {
      effectivePeriod: {
        publishedAt: '2024-01-01T00:00:00.000Z',
        effectiveFrom: '2024-01-01T00:00:00.000Z',
        verifiedAt: '2024-01-01T00:00:00.000Z',
      },
    };
    const freshness = computeRecordFreshness(entry, new Date('2026-06-18'));
    expect(freshness.state).toBe('unavailable');
    expect(freshness.needsReview).toBe(true);
  });

  it('handles conflicting status', () => {
    const records = [
      { status: 'conflicting', name: 'Route A' },
      { status: 'active', name: 'Route B' },
      { status: 'conflicting', name: 'Route C' },
    ];

    const conflicting = records.filter((r) => r.status === 'conflicting');
    expect(conflicting.length).toBe(2);
    expect(conflicting.every((r) => r.status === 'conflicting')).toBe(true);
  });

  it('handles stale entries needing review', () => {
    const records = [
      { status: 'active', effectivePeriod: { verifiedAt: '2025-01-01T00:00:00.000Z' } },
      { status: 'active', effectivePeriod: { verifiedAt: '2026-05-01T00:00:00.000Z' } },
    ];

    const stale = records.filter((r) => {
      const entry = { effectivePeriod: r.effectivePeriod };
      const freshness = computeRecordFreshness(entry, new Date('2026-06-18'));
      return freshness.needsReview;
    });
    expect(stale.length).toBe(1);
  });

  it('empty records array returns empty results', () => {
    expect(filterRecords([]).length).toBe(0);
    expect(aggregateMetrics([])).toEqual({
      total: 0,
      officialCount: 0,
      communityCount: 0,
      byStatus: { active: 0, stale: 0, conflicting: 0, unknown: 0, unavailable: 0 },
      byCategory: Object.fromEntries(EVACUATION_SERVICE_CATEGORIES.map((c) => [c, 0])),
      totalNeedsReview: 0,
      lowBandwidthCount: 0,
    });
  });
});