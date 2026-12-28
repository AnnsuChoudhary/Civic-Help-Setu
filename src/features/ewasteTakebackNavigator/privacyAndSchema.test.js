import { describe, expect, it } from 'vitest';
import { DEMO_COLLECTION_ROUTES, OFFICIAL_SOURCE_REFERENCES } from './catalog.js';
import {
  findSensitiveDataIssues,
  hasDisallowedUpload,
  redactDraftObject,
  redactText,
  safeHttpUrl,
} from './privacy.js';
import {
  isOfficialGovtUrl,
  isValidIsoDate,
  validateMisleadingClaimDraft,
  validateSourceRecord,
} from './schema.js';
import { clearLocalDraft, loadLocalDraft, saveLocalDraft } from './storage.js';

describe('ewasteTakebackNavigator privacy & schema', () => {
  it('validates every official source and demo route record against schema', () => {
    for (const source of OFFICIAL_SOURCE_REFERENCES) {
      expect(validateSourceRecord(source)).toEqual({ valid: true, errors: [] });
      expect(isOfficialGovtUrl(source.url)).toBe(true);
    }
    for (const route of DEMO_COLLECTION_ROUTES) {
      expect(validateSourceRecord(route)).toEqual({ valid: true, errors: [] });
    }
  });

  it('rejects unsafe URLs and invalid calendar dates', () => {
    expect(safeHttpUrl('javascript:alert(1)')).toBe('');
    expect(safeHttpUrl('data:text/html,hi')).toBe('');
    expect(isOfficialGovtUrl('http://cpcb.nic.in/e-waste/')).toBe(false);
    expect(isOfficialGovtUrl('https://evil.example.com/cpcb.nic.in')).toBe(false);
    expect(isValidIsoDate('2026-02-30')).toBe(false);
    expect(isValidIsoDate('2026-12-28')).toBe(true);
  });

  it('detects and redacts OTPs, Aadhaar/PAN, phone, email, IFSC, UPI, cards, and ref tokens', () => {
    const raw =
      'OTP: 889911, Aadhaar 1234 5678 9012, PAN ABCDE1234F, email user@example.com, IFSC SBIN0001234, UPI test@okaxis, Ref EPR-2026-9988, phone 9876543210';
    const issues = findSensitiveDataIssues(raw);
    expect(issues.length).toBeGreaterThanOrEqual(3);

    const redacted = redactText(raw);
    expect(redacted).not.toContain('889911');
    expect(redacted).not.toContain('1234 5678 9012');
    expect(redacted).not.toContain('ABCDE1234F');
    expect(redacted).not.toContain('user@example.com');
    expect(redacted).not.toContain('SBIN0001234');
    expect(redacted).not.toContain('test@okaxis');
    expect(redacted).not.toContain('EPR-2026-9988');
    expect(redacted).not.toContain('9876543210');
  });

  it('blocks disallowed file uploads and validates report draft fields', () => {
    expect(hasDisallowedUpload({ attachments: ['id.pdf'] })).toBe(true);

    const invalid = validateMisleadingClaimDraft({
      category: '',
      state: 'All India',
      district: 'P',
      observedDate: 'bad-date',
      claimedEntity: 'AB',
      claimUrl: 'javascript:alert(1)',
      summary: 'Too short',
      files: ['photo.jpg'],
    });
    expect(invalid.valid).toBe(false);
    expect(invalid.fieldErrors.attachments).toBeTruthy();
    expect(invalid.fieldErrors.category).toBeTruthy();
    expect(invalid.fieldErrors.state).toBeTruthy();
    expect(invalid.fieldErrors.district).toBeTruthy();
    expect(invalid.fieldErrors.observedDate).toBeTruthy();
    expect(invalid.fieldErrors.claimedEntity).toBeTruthy();
    expect(invalid.fieldErrors.claimUrl).toBeTruthy();
    expect(invalid.fieldErrors.summary).toBeTruthy();
  });

  it('redacts fields automatically before persisting local drafts', () => {
    const scope = 'test_privacy_scope';
    clearLocalDraft(scope);
    const saved = saveLocalDraft(
      {
        claimedEntity: 'Sample Entity',
        summary: 'Asked for password: secret999 and phone 9876543210',
        attachments: ['unsafe.pdf'],
      },
      scope,
    );
    expect(saved.saved).toBe(true);
    expect(saved.redactedFields).toContain('summary');
    expect(saved.redactedFields).toContain('attachments');

    const loaded = loadLocalDraft(scope);
    expect(loaded.officialStatus).toBe('local_draft_not_submitted');
    expect(loaded.draft.summary).not.toContain('secret999');
    expect(loaded.draft.summary).not.toContain('9876543210');
    expect(loaded.draft.attachments).toBeUndefined();

    const { draft } = redactDraftObject({ referenceNote: 'Normal note' });
    expect(draft.referenceNote).toBe('Normal note');
    clearLocalDraft(scope);
  });
});
