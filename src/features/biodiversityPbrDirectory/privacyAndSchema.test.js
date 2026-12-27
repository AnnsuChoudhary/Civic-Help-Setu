import { describe, expect, it } from 'vitest';
import {
  DEMO_DIRECTORY_RECORDS,
  OFFICIAL_SOURCE_REFERENCES,
} from './catalog.js';
import {
  redactBiodiversityText,
  redactDraftObject,
  safeHttpUrl,
} from './privacy.js';
import {
  isValidIsoDate,
  validateDirectoryRecord,
  validateRequestDraft,
  validateSourceReference,
} from './schema.js';
import { clearLocalDraft, loadLocalDraft, saveLocalDraft } from './storage.js';

describe('biodiversityPbrDirectory privacy, schema & storage', () => {
  it('validates all official sources and demo records strictly', () => {
    for (const src of OFFICIAL_SOURCE_REFERENCES) {
      const result = validateSourceReference(src);
      expect(result.valid, `Source ${src.id}: ${result.errors.join('; ')}`).toBe(true);
    }

    for (const rec of DEMO_DIRECTORY_RECORDS) {
      const result = validateDirectoryRecord(rec);
      expect(result.valid, `Record ${rec.id}: ${result.errors.join('; ')}`).toBe(true);
      expect(rec.dataKind).toBe('illustrative_demo');
    }
  });

  it('ensures sample fixtures contain no raw email addresses, phones, or Aadhaar numbers', () => {
    const serialized = JSON.stringify(DEMO_DIRECTORY_RECORDS);
    expect(serialized).not.toMatch(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/);
    expect(serialized).not.toMatch(/\b[6-9]\d{9}\b/);
    expect(serialized).not.toMatch(/\b\d{4}[\s-]\d{4}[\s-]\d{4}\b/);
  });

  it('redacts sensitive personal, financial, secret, and habitat GPS data', () => {
    const sample =
      'Call +91 9876543210, mail citizen@example.org, Aadhaar 1234 5678 9012, PAN ABCDE1234F, IFSC SBIN0001234, UPI testuser@okaxis, OTP 482910, coords 11.2456 N, 75.7804 E, ref PBR-2026-1001, plate KL01AB1234';
    const { text, wasRedacted } = redactBiodiversityText(sample);
    expect(wasRedacted).toBe(true);
    expect(text).not.toContain('9876543210');
    expect(text).not.toContain('citizen@example.org');
    expect(text).not.toContain('1234 5678 9012');
    expect(text).not.toContain('ABCDE1234F');
    expect(text).not.toContain('SBIN0001234');
    expect(text).not.toContain('testuser@okaxis');
    expect(text).not.toContain('482910');
    expect(text).not.toContain('11.2456 N');
    expect(text).not.toContain('PBR-2026-1001');
    expect(text).not.toContain('KL01AB1234');
  });

  it('rejects unsafe URL schemes and embedded credentials', () => {
    expect(safeHttpUrl('javascript:alert(1)')).toBe('');
    expect(safeHttpUrl('data:text/html,<script>alert(1)</script>')).toBe('');
    expect(safeHttpUrl('https://user:pass@example.gov.in/')).toBe('');
    expect(safeHttpUrl('https://www.nbaindia.nic.in/')).toBe('https://www.nbaindia.nic.in/');
  });

  it('validates ISO dates and draft forms including community PIC consent gate', () => {
    expect(isValidIsoDate('2026-12-27')).toBe(true);
    expect(isValidIsoDate('2026-13-01')).toBe(false);

    const invalid = validateRequestDraft({
      requestType: 'correct_pbr',
      state: '',
      committeeRef: 'x',
      observedDate: 'bad-date',
      requestSummary: 'short',
      externalUrl: 'javascript:alert(1)',
      involvesCommunityKnowledge: true,
      communityConsentConfirmed: false,
    });
    expect(invalid.valid).toBe(false);
    expect(invalid.errors.state).toBeTruthy();
    expect(invalid.errors.committeeRef).toBeTruthy();
    expect(invalid.errors.observedDate).toBeTruthy();
    expect(invalid.errors.requestSummary).toBeTruthy();
    expect(invalid.errors.externalUrl).toBeTruthy();
    expect(invalid.errors.communityConsentConfirmed).toBeTruthy();

    const valid = validateRequestDraft({
      requestType: 'correct_pbr',
      state: 'Kerala',
      committeeRef: 'Sample Gram Panchayat BMC',
      observedDate: '2026-12-27',
      requestSummary: 'Requesting update to missing local tree species list.',
      externalUrl: 'https://www.keralabiodiversity.org/',
      involvesCommunityKnowledge: true,
      communityConsentConfirmed: true,
    });
    expect(valid.valid).toBe(true);
  });

  it('redacts draft objects and persists safely via fallback memory storage in node', () => {
    clearLocalDraft('test-scope');
    const { draft, redactedFields } = redactDraftObject({
      committeeRef: 'Test BMC',
      requestSummary: 'Reach me at 9876543210 regarding missing pond record.',
      userRefNote: 'GRV-2026-5555',
    });
    expect(draft.officialStatus).toBe('local_draft_unverified');
    expect(redactedFields).toContain('requestSummary');
    expect(redactedFields).toContain('userRefNote');

    const saved = saveLocalDraft(draft, 'test-scope');
    expect(saved.saved).toBe(true);
    const loaded = loadLocalDraft('test-scope');
    expect(loaded.officialStatus).toBe('local_draft_unverified');
    expect(loaded.draft.requestSummary).toContain('[REDACTED_PHONE]');
    clearLocalDraft('test-scope');
    expect(loadLocalDraft('test-scope')).toBeNull();
  });
});
