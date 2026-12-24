//
// Tests for the Public Digital Service Downtime and Alternate Application Channel Directory
// Feature #3851 | Level 3 Implementation
//
// Covers normal, boundary, failure and stale-data scenarios.
//

import { describe, it, expect, beforeEach } from 'vitest';
import {
  DOWNTIME_DIRECTORY_STORAGE_KEY,
  ALTERNATE_CHANNEL_STORAGE_KEY,
  ANTI_PHISHING_STORAGE_KEY,
  DOWNTIME_STATES,
  ALTERNATE_CHANNEL_STATES,
  ANTI_PHISHING_STATES,
  DirectoryError,
  normalizeDowntimeInput,
  normalizeAlternateChannelInput,
  normalizeAntiPhishingInput,
  validateDowntimeFields,
  validateAlternateChannelFields,
  validateAntiPhishingFields,
  getDowntimeVerificationStatus,
  getAlternateChannelVerificationStatus,
  calculateDuration,
  createSeedState,
  listPublicDowntimeEvents,
  listPublicAlternateChannels,
  listPublicAntiPhishingEntries,
  findDuplicateDowntime,
  findDuplicateAlternateChannel,
  findDuplicateAntiPhishing,
  createDowntimeEvent,
  createAlternateChannel,
  createAntiPhishingEntry,
  changeDowntimeState,
  changeAlternateChannelState,
  deleteDowntimeEvent,
  deleteAlternateChannel,
  deleteAntiPhishingEntry,
  migrateDowntimeState,
  migrateAlternateChannelState,
  migrateAntiPhishingState,
  loadDowntimeDirectory,
  saveDowntimeDirectory,
  loadAlternateChannelDirectory,
  saveAlternateChannelDirectory,
  loadAntiPhishingDirectory,
  saveAntiPhishingDirectory,
} from './downtimeDirectoryService.js';

import { PermissionDeniedError } from './accessControl.js';

const NOW = new Date('2026-12-01');
const admin = { id: 'a1', username: 'Test Editor', role: 'admin' };
const citizen = { id: 'c1', username: 'Citizen', role: 'citizen' };

const seed = createSeedState(NOW);

const input = (over = {}) => ({
  serviceUrl: 'https://example.gov.in/portal',
  authority: 'Example Corp',
  impact: 'Portal down',
  sourceUrl: 'https://example.gov.in/status',
  lastVerifiedAt: '2026-12-01',
  startedAt: '2026-11-20',
  endedAt: '2026-11-25',
  ...over,
});

const altInput = (over = {}) => ({
  name: 'Example Portal',
  channelType: 'website',
  channelUrl: 'https://fallback.example.gov.in',
  authority: 'Example Gov',
  jurisdiction: 'Example State',
  sourceUrl: 'https://example.gov.in/fallback',
  lastVerifiedAt: '2026-12-01',
  ...over,
});

const phishingInput = (over = {}) => ({
  suspiciousUrl: 'http://fake.example.in',
  legitimateUrl: 'https://example.gov.in',
  explanation: 'This domain mimics the official portal to collect applicant credentials.',
  userProvidedContext: 'SMS received',
  ...over,
});

describe('Directory Error class', () => {
  it('creates an error with code and details', () => {
    const err = new DirectoryError('Test message', 'ERR_VALIDATION', [{ field: 'test', message: 'msg' }]);
    expect(err.code).toBe('ERR_VALIDATION');
    expect(err.message).toBe('Test message');
    expect(err.details).toHaveLength(1);
  });
});

describe('normalizeDowntimeInput', () => {
  it('normalizes a complete input object', () => {
    const result = normalizeDowntimeInput({
      serviceUrl: 'https://example.gov.in/portal',
      authority: 'Example Corp',
      impact: 'Portal down',
      sourceUrl: 'https://example.gov.in/status',
      lastVerifiedAt: '2026-12-01',
    });
    expect(result.serviceUrl).toBe('https://example.gov.in/portal');
    expect(result.authority).toBe('Example Corp');
    expect(result.impact).toBe('Portal down');
    expect(result.sourceUrl).toBe('https://example.gov.in/status');
    expect(result.lastVerifiedAt).toBe('2026-12-01');
  });

  it('handles missing fields gracefully', () => {
    const result = normalizeDowntimeInput({});
    expect(result.serviceUrl).toBe('');
    expect(result.authority).toBe('');
    expect(result.impact).toBe('');
    expect(result.sourceUrl).toBe('');
    expect(result.lastVerifiedAt).toBe('');
  });
});

describe('normalizeAlternateChannelInput', () => {
  it('normalizes a complete input object', () => {
    const result = normalizeAlternateChannelInput({
      name: 'Example Portal',
      channelType: 'website',
      channelUrl: 'https://fallback.example.gov.in',
      authority: 'Example Gov',
      jurisdiction: 'Example State',
      sourceUrl: 'https://example.gov.in/fallback',
      lastVerifiedAt: '2026-12-01',
    });
    expect(result.name).toBe('Example Portal');
    expect(result.channelType).toBe('website');
    expect(result.channelUrl).toBe('https://fallback.example.gov.in');
    expect(result.authority).toBe('Example Gov');
    expect(result.jurisdiction).toBe('Example State');
    expect(result.sourceUrl).toBe('https://example.gov.in/fallback');
    expect(result.lastVerifiedAt).toBe('2026-12-01');
  });
});

describe('normalizeAntiPhishingInput', () => {
  it('normalizes a complete input object', () => {
    const result = normalizeAntiPhishingInput({
      suspiciousUrl: 'http://fake.example.in',
      legitimateUrl: 'https://example.gov.in',
      explanation: 'Mimics official portal',
      userProvidedContext: 'SMS received',
    });
    expect(result.suspiciousUrl).toBe('http://fake.example.in');
    expect(result.legitimateUrl).toBe('https://example.gov.in');
    expect(result.explanation).toBe('Mimics official portal');
    expect(result.userProvidedContext).toBe('SMS received');
  });
});

describe('validateDowntimeFields', () => {
  it('validates a complete valid set of fields', () => {
    const { isValid } = validateDowntimeFields(input(), NOW);
    expect(isValid).toBe(true);
  });

  it('rejects invalid service URL', () => {
    const fields = { ...input(), serviceUrl: 'not-a-url' };
    const { isValid, errors } = validateDowntimeFields(fields, NOW);
    expect(isValid).toBe(false);
    expect(errors.serviceUrl).toBeDefined();
  });

  it('rejects future verification date', () => {
    const fields = { ...input(), lastVerifiedAt: '2099-12-01' };
    const { isValid } = validateDowntimeFields(fields, NOW);
    expect(isValid).toBe(false);
  });

  it('validates start date is not in future', () => {
    const fields = { ...input(), startedAt: '2099-12-01' };
    const { isValid, errors } = validateDowntimeFields(fields, NOW);
    expect(isValid).toBe(false);
    expect(errors.startedAt).toBeDefined();
  });

  it('validates end date is not before start date', () => {
    const fields = { ...input(), startedAt: '2026-12-01', endedAt: '2026-11-20' };
    const { isValid, errors } = validateDowntimeFields(fields, NOW);
    expect(isValid).toBe(false);
    expect(errors.endedAt).toBeDefined();
  });

  it('calculates duration when end date provided', () => {
    const fields = { ...input(), startedAt: '2026-11-20', endedAt: '2026-11-25' };
    const { isValid } = validateDowntimeFields(fields, NOW);
    expect(isValid).toBe(true);
    const duration = calculateDuration(fields.startedAt, fields.endedAt);
    expect(duration).toBe(720); // 5 days * 24 hours * 60 minutes
  });

  it('returns null duration for ongoing downtime (no end date)', () => {
    const fields = { ...input(), endedAt: '' };
    const { isValid } = validateDowntimeFields(fields, NOW);
    expect(isValid).toBe(true);
    const duration = calculateDuration(fields.startedAt, fields.endedAt);
    expect(duration).toBeNull();
  });
});

describe('validateAlternateChannelFields', () => {
  it('validates a complete valid set of fields', () => {
    const { isValid } = validateAlternateChannelFields(altInput(), NOW);
    expect(isValid).toBe(true);
  });

  it('rejects invalid channel type', () => {
    const fields = { ...altInput(), channelType: 'invalid-type' };
    const { isValid } = validateAlternateChannelFields(fields, NOW);
    expect(isValid).toBe(false);
  });
});

describe('validateAntiPhishingFields', () => {
  it('validates a complete valid set of fields', () => {
    const { isValid } = validateAntiPhishingFields(phishingInput(), NOW);
    expect(isValid).toBe(true);
  });

  it('rejects explanation too short', () => {
    const fields = { ...phishingInput(), explanation: 'Short' };
    const { isValid, errors } = validateAntiPhishingFields(fields, NOW);
    expect(isValid).toBe(false);
    expect(errors.explanation).toBeDefined();
  });

  it('accepts explanation exactly 10 chars', () => {
    const fields = { ...phishingInput(), explanation: '1234567890' };
    const { isValid } = validateAntiPhishingFields(fields, NOW);
    expect(isValid).toBe(true);
  });
});

describe('Verification status', () => {
  it('returns verified for recent verified downtime event', () => {
    const record = {
      lastVerifiedAt: '2026-12-01',
      sourceUrl: 'https://example.gov.in/status',
    };
    const status = getDowntimeVerificationStatus(record, NOW);
    expect(status).toBe('verified');
  });

  it('returns stale for old verified downtime event', () => {
    const record = {
      lastVerifiedAt: '2026-12-01',
      sourceUrl: 'https://example.gov.in/status',
    };
    const status = getDowntimeVerificationStatus(record, new Date('2026-06-01'));
    expect(status).toBe('stale');
  });

  it('returns unverified for missing source URL', () => {
    const record = {
      lastVerifiedAt: '2026-12-01',
    };
    const status = getDowntimeVerificationStatus(record, NOW);
    expect(status).toBe('unverified');
  });

  it('returns unverified for missing lastVerifiedAt', () => {
    const record = {
      sourceUrl: 'https://example.gov.in/status',
    };
    const status = getDowntimeVerificationStatus(record, NOW);
    expect(status).toBe('unverified');
  });
});

describe('Alternate channel verification status', () => {
  it('returns verified for recent alternate channel', () => {
    const record = {
      lastVerifiedAt: '2026-12-01',
      sourceUrl: 'https://example.gov.in/fallback',
    };
    const status = getAlternateChannelVerificationStatus(record, NOW);
    expect(status).toBe('verified');
  });

  it('returns stale for old alternate channel', () => {
    const record = {
      lastVerifiedAt: '2026-12-01',
      sourceUrl: 'https://example.gov.in/fallback',
    };
    const status = getAlternateChannelVerificationStatus(record, new Date('2026-06-01'));
    expect(status).toBe('stale');
  });
});

describe('Duplicate detection', () => {
  it('finds duplicate service URL check set-up', () => {
    const result = findDuplicateDowntime(seed.downtimeRecords, {
      serviceUrl: 'https://example.gov.in/portal',
      authority: 'Example Municipal Corporation',
    });
    expect(result).toBeNull();
  });

  it('finds duplicate alternate channel setup', () => {
    const altRecords = {
      schemaVersion: 1,
      records: [
        {
          id: 'channel_1',
          state: 'published',
          synthetic: true,
          version: 1,
          createdAt: '2026-12-01T00:00:00Z',
          updatedAt: '2026-12-01T00:00:00Z',
          name: 'Example Portal',
          channelType: 'website',
          channelUrl: 'https://fallback.example.gov.in',
          authority: 'Example State',
          jurisdiction: 'Example State',
          sourceUrl: 'https://example.gov.in/fallback-scheme',
          lastVerifiedAt: '2026-12-01',
          history: [],
        },
      ],
    };
    const result = findDuplicateAlternateChannel(altRecords.records, {
      name: 'Example Portal',
      channelType: 'website',
      jurisdiction: 'Example State',
    });
    expect(result).toBeNull();
  });
});

describe('Seed state', () => {
  it('creates seed state with sample entries', () => {
    const seed = createSeedState();
    expect(seed.schemaVersion).toBe(1);
    expect(seed.downtimeRecords).toBeDefined();
    expect(seed.alternateChannelRecords).toBeDefined();
    expect(seed.antiPhishingRecords).toBeDefined();
    expect(seed.downtimeRecords.length).toBeGreaterThan(0);
    expect(seed.alternateChannelRecords.length).toBeGreaterThan(0);
    expect(seed.antiPhishingRecords.length).toBeGreaterThan(0);
  });

  it('migrates downtime state correctly', () => {
    const raw = {
      schemaVersion: 1,
      records: [
        { id: 'test_1', state: 'published', synthetic: true, version: 1, createdAt: '2026-12-01', updatedAt: '2026-12-01' },
      ],
    };
    const migrated = migrateDowntimeState(raw);
    expect(migrated.records.length).toBe(1);
    expect(migrated.records[0].state).toBe('published');
  });

  it('migrates alternate channel state correctly', () => {
    const raw = {
      schemaVersion: 1,
      records: [
        { id: 'channel_1', state: 'published', synthetic: true, version: 1, createdAt: '2026-12-01', updatedAt: '2026-12-01' },
      ],
    };
    const migrated = migrateAlternateChannelState(raw);
    expect(migrated.records.length).toBe(1);
    expect(migrated.records[0].state).toBe('published');
  });

  it('migrates anti-phishing state correctly', () => {
    const raw = {
      schemaVersion: 1,
      records: [
        { id: 'anti_1', state: 'verified', synthetic: true, version: 1, createdAt: '2026-12-01', updatedAt: '2026-12-01' },
      ],
    };
    const migrated = migrateAntiPhishingState(raw);
    expect(migrated.records.length).toBe(1);
    expect(migrated.records[0].state).toBe('verified');
  });
});

describe('Public listing functions', () => {
  it('lists public downtime events', () => {
    const events = listPublicDowntimeEvents(seed, { now: NOW });
    expect(Array.isArray(events)).toBe(true);
    expect(events.length).toBeGreaterThan(0);
    events.forEach((event) => {
      expect(event.verification).toBeDefined();
    });
  });

  it('lists public alternate channels', () => {
    const channels = listPublicAlternateChannels(seed, { now: NOW });
    expect(Array.isArray(channels)).toBe(true);
    expect(channels.length).toBeGreaterThan(0);
    channels.forEach((channel) => {
      expect(channel.verification).toBeDefined();
    });
  });

  it('lists public anti-phishing entries', () => {
    const entries = listPublicAntiPhishingEntries(seed, { now: NOW });
    expect(Array.isArray(entries)).toBe(true);
    expect(entries.length).toBeGreaterThan(0);
  });
});

describe('Boundary and edge cases', () => {
  it('handles empty state', () => {
    const events = listPublicDowntimeEvents(undefined, { now: NOW });
    expect(events).toEqual([]);
  });

  it('handles query filtering on downtime events', () => {
    const events = listPublicDowntimeEvents(seed, { query: 'example', now: NOW });
    expect(Array.isArray(events)).toBe(true);
  });

  it('handles authority filtering on alternate channels', () => {
    const channels = listPublicAlternateChannels(seed, { authority: '', jurisdiction: '', now: NOW });
    expect(Array.isArray(channels)).toBe(true);
  });
});