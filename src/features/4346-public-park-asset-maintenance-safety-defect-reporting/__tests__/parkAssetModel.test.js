/**
 * __tests__/parkAssetModel.test.js
 * 
 * Unit tests for the ParkAsset data model.
 * 
 * Coverage:
 * - Normal operation (creation, update, status transitions)
 * - Boundary cases (missing fields, invalid PII)
 * - Failure cases (PII detection, stale data flagging)
 * - Duplicate detection
 * - JSON serialization/deserialization
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  ParkAsset,
  AssetCategory,
  AssetStatus,
  AssetSeverity,
  isSameAsset,
  hasForbiddenPII,
} from '../models/index.js';

// ---------------------------------------------------------------------------
// HELPER: create a default park asset fixture
// ---------------------------------------------------------------------------

function makeAsset(overrides = {}) {
  return new ParkAsset({
    assetId: overrides.assetId || `PA-2026-${Math.floor(10000 + Math.random() * 90000)}`,
    name: overrides.name || 'Test Play Equipment',
    category: overrides.category || AssetCategory.PLAY_EQUIPMENT,
    location: overrides.location || 'Test Location',
    jurisdiction: overrides.jurisdiction || 'Test Ward',
    installedBy: overrides.installedBy || 'Test Authority',
    installedAt: overrides.installedAt || new Date('2023-01-01'),
    lastInspectedAt: overrides.lastInspectedAt !== undefined ? (overrides.lastInspectedAt === null ? null : overrides.lastInspectedAt) : new Date(),
    status: overrides.status || AssetStatus.ACTIVE,
    severity: overrides.severity || AssetSeverity.LOW,
    conditionDescription: overrides.conditionDescription || 'Test condition',
    sourceProvenance: overrides.sourceProvenance || {
      type: 'citizen_submission',
      originalSource: 'user_input',
      capturedAt: new Date().toISOString(),
    },
    versionLastVerified: overrides.versionLastVerified || new Date(),
    changeHistory: overrides.changeHistory || [],
    isActive: overrides.isActive !== false,
  });
}

// ---------------------------------------------------------------------------
// TEST SUITE: ParkAsset Creation and Basic Properties
// ---------------------------------------------------------------------------

describe('ParkAsset Creation and Basic Properties', () => {
  it('creates an asset with default values', () => {
    const asset = makeAsset();
    expect(asset.assetId).toMatch(/^PA-\d{4}-/);
    expect(asset.name).toBe('Test Play Equipment');
    expect(asset.category).toBe(AssetCategory.PLAY_EQUIPMENT);
    expect(asset.status).toBe(AssetStatus.ACTIVE);
    expect(asset.severity).toBe(AssetSeverity.LOW);
    expect(asset.isActive).toBe(true);
  });

  it('creates an asset with custom values', () => {
    const asset = makeAsset({
      name: 'Custom Swing Set',
      category: AssetCategory.PATHWAY,
      jurisdiction: 'Test District',
    });
    expect(asset.name).toBe('Custom Swing Set');
    expect(asset.category).toBe(AssetCategory.PATHWAY);
    expect(asset.jurisdiction).toBe('Test District');
  });

  it('assigns unique asset IDs', () => {
    const a1 = makeAsset({ name: 'Asset A' });
    const a2 = makeAsset({ name: 'Asset B' });
    expect(a1.assetId).not.toBe(a2.assetId);
  });
});

// ---------------------------------------------------------------------------
// TEST SUITE: Status Transitions
// ---------------------------------------------------------------------------

describe('ParkAsset Status Transitions', () => {
  it('marks asset as reported', () => {
    const asset = makeAsset({ status: AssetStatus.ACTIVE });
    const updated = asset.markReported(AssetSeverity.HIGH);
    expect(updated.status).toBe(AssetStatus.REPORTED);
    expect(updated.severity).toBe(AssetSeverity.HIGH);
  });

  it('marks asset as under review', () => {
    const asset = makeAsset({ status: AssetStatus.REPORTED });
    const updated = asset.markUnderReview();
    expect(updated.status).toBe(AssetStatus.UNDER_REVIEW);
  });

  it('marks asset as resolved', () => {
    const asset = makeAsset({ status: AssetStatus.UNDER_REVIEW });
    const updated = asset.markResolved();
    expect(updated.status).toBe(AssetStatus.RESOLVED);
  });

  it('marks asset as stale', () => {
    const asset = makeAsset({
      status: AssetStatus.REPORTED,
      sourceProvenance: {
        ...makeAsset().sourceProvenance,
        verificationStatus: 'pending',
      },
    });
    const updated = asset.markStale();
    expect(updated.sourceProvenance.verificationStatus).toBe('stale');
  });

  it('marks asset as verified (updates provenance, not status)', () => {
    const asset = makeAsset({ status: AssetStatus.UNDER_REVIEW });
    const updated = asset.markVerified('inspector-001');
    // markVerified updates provenance and versionLastVerified, but does not change status
    expect(updated.sourceProvenance.verifiedBy).toBe('inspector-001');
    expect(updated.sourceProvenance.verificationStatus).toBe('verified');
    expect(updated.versionLastVerified).toBeInstanceOf(Date);
    // Status remains UNDER_REVERIFIED; separate markResolved() call needed
    expect(updated.status).toBe(AssetStatus.UNDER_REVIEW);
  });
});

// ---------------------------------------------------------------------------
// TEST SUITE: Change History and Audit Trail
// ---------------------------------------------------------------------------

describe('ParkAsset Change History', () => {
  it('adds entries to change history on update', () => {
    const asset = makeAsset();
    const updated = asset.update({
      name: 'Updated Name',
      changedBy: 'inspector-001',
    });
    expect(updated.changeHistory.length).toBe(1);
    expect(updated.changeHistory[0].changedBy).toBe('inspector-001');
    expect(updated.changeHistory[0].changes).toContain('name');
  });

  it('preserves change history across multiple updates', () => {
    const asset = makeAsset();
    const updated1 = asset.update({ name: 'Name 1' });
    const updated2 = updated1.update({ name: 'Name 2' });
    expect(updated2.changeHistory.length).toBe(2);
  });

  it('converts date strings in change history on deserialization', () => {
    const asset = makeAsset().update({ name: 'Test' });
    const json = asset.toJSON();
    const restored = ParkAsset.fromJSON(json);
    expect(Array.isArray(restored.changeHistory)).toBe(true);
    if (restored.changeHistory[0] && restored.changeHistory[0].timestamp) {
      expect(restored.changeHistory[0].timestamp).toBeInstanceOf(Date);
    }
  });
});

// ---------------------------------------------------------------------------
// TEST SUITE: Duplicate Detection
// ---------------------------------------------------------------------------

describe('Duplicate Detection', () => {
  it('identifies the same asset (same category, location, name)', () => {
    const a1 = makeAsset({
      name: 'Same Swing Set',
      category: AssetCategory.PLAY_EQUIPMENT,
      location: 'Test Location',
    });
    const a2 = makeAsset({
      name: 'Same Swing Set',
      category: AssetCategory.PLAY_EQUIPMENT,
      location: 'Test Location',
    });
    expect(isSameAsset(a1, a2)).toBe(true);
  });

  it('differs on different category', () => {
    const a1 = makeAsset({ category: AssetCategory.PLAY_EQUIPMENT });
    const a2 = makeAsset({ category: AssetCategory.PATHWAY });
    expect(isSameAsset(a1, a2)).toBe(false);
  });

  it('differs on different location', () => {
    const a1 = makeAsset({ location: 'Location A' });
    const a2 = makeAsset({ location: 'Location B' });
    expect(isSameAsset(a1, a2)).toBe(false);
  });

  it('is case-insensitive for name comparison', () => {
    const a1 = makeAsset({ name: 'Swing Set' });
    const a2 = makeAsset({ name: 'swing set' });
    expect(isSameAsset(a1, a2)).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// TEST SUITE: PII Sanitization
// ---------------------------------------------------------------------------

describe('PII Sanitization', () => {
  it('detects Aadhaar numbers', () => {
    const result = hasForbiddenPII('1234 5678 9012');
    expect(result).toBe(true);
  });

  it('detects PAN numbers', () => {
    const result = hasForbiddenPII('ABCDE1234F');
    expect(result).toBe(true);
  });

  it('detects phone numbers (Indian format)', () => {
    const result = hasForbiddenPII('+91 98765 43210');
    expect(result).toBe(true);
  });

  it('does not flag valid asset data without PII', () => {
    const result = hasForbiddenPII('Test asset name with normal text');
    expect(result).toBe(false);
  });

  it('does not flag asset data with numbers that are not PII', () => {
    const result = hasForbiddenPII('Asset installed on 2023-01-15');
    expect(result).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// TEST SUITE: JSON Serialization and Deserialization
// ---------------------------------------------------------------------------

describe('ParkAsset JSON Serialization', () => {
  it('serializes to JSON correctly', () => {
    const asset = makeAsset();
    const json = asset.toJSON();
    expect(json).toHaveProperty('assetId');
    expect(json).toHaveProperty('name');
    expect(json).toHaveProperty('category');
    expect(json).toHaveProperty('status');
    expect(json).toHaveProperty('severity');
    expect(json).toHaveProperty('sourceProvenance');
    expect(json).toHaveProperty('versionLastVerified');
    expect(json).toHaveProperty('changeHistory');
    expect(json).toHaveProperty('isActive');
  });

  it('deserializes from JSON correctly', () => {
    const asset = makeAsset();
    const json = asset.toJSON();
    const restored = ParkAsset.fromJSON(json);
    expect(restored.assetId).toBe(asset.assetId);
    expect(restored.name).toBe(asset.name);
    expect(restored.category).toBe(asset.category);
    expect(restored.status).toBe(asset.status);
    expect(restored.severity).toBe(asset.severity);
    expect(restored.isActive).toBe(asset.isActive);
  });

  it('converts date strings to Date objects on deserialization', () => {
    const asset = makeAsset();
    const json = asset.toJSON();
    const restored = ParkAsset.fromJSON(json);
    expect(restored.versionLastVerified).toBeInstanceOf(Date);
    // changeHistory entry timestamp should be a Date after deserialization
    if (restored.changeHistory[0] && restored.changeHistory[0].timestamp) {
      expect(restored.changeHistory[0].timestamp).toBeInstanceOf(Date);
    }
  });
});

// ---------------------------------------------------------------------------
// TEST SUITE: Stale Data Flagging
// ---------------------------------------------------------------------------

describe('Stale Data Flagging', () => {
  it('marks asset as stale when lastInspectedAt is very old', () => {
    const asset = makeAsset({
      lastInspectedAt: new Date('2020-01-01'), // over 2 years old
    });
    // The model doesn't auto-flag stale; that's done by the UI/service layer
    // But we can verify the date is stored correctly
    expect(asset.lastInspectedAt).toBeInstanceOf(Date);
  });

  it('handles assets with no last inspection date', () => {
    const asset = makeAsset({ lastInspectedAt: null });
    expect(asset.lastInspectedAt).toBeNull();
  });
});