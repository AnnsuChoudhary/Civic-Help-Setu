import { describe, expect, it } from 'vitest';
import {
  buildPrivacySafeCsv,
  buildRedactedCorrectionDraft,
  isOfficialUrlAllowed,
  neutralizeCsvCell,
  redactSensitiveText,
  validateMaskedCaseRef,
} from './privacy.js';
import {
  isIsoDate,
  validateReconciliationEntry,
  validateSourceMetadata,
} from './schema.js';
import { ILLUSTRATIVE_SAMPLE_ENTRIES, OFFICIAL_SOURCES } from './catalog.js';
import {
  clearReconciliationState,
  loadReconciliationState,
  resetMemoryFallbackForTests,
  saveReconciliationState,
} from './storage.js';

describe('privacy, schema, and storage safeguards (#6938)', () => {
  it('validates every catalog source metadata record and official HTTPS URL allowlist', () => {
    for (const src of OFFICIAL_SOURCES) {
      expect(validateSourceMetadata(src).valid).toBe(true);
      expect(isOfficialUrlAllowed(src.url).allowed).toBe(true);
    }
    expect(isOfficialUrlAllowed('http://pfms.nic.in/').allowed).toBe(false);
    expect(isOfficialUrlAllowed('https://user:pass@pfms.nic.in/').allowed).toBe(false);
    expect(isOfficialUrlAllowed('https://localhost/pfms').allowed).toBe(false);
    expect(isOfficialUrlAllowed('https://127.0.0.1/pfms').allowed).toBe(false);
    expect(isOfficialUrlAllowed('https://bit.ly/fake-gov').allowed).toBe(false);
    expect(isOfficialUrlAllowed('https://evil.example.com/scholarship').allowed).toBe(false);
  });

  it('validates ISO dates and sample reconciliation entries', () => {
    expect(isIsoDate('2026-12-30')).toBe(true);
    expect(isIsoDate('2026-02-30')).toBe(false);
    for (const entry of ILLUSTRATIVE_SAMPLE_ENTRIES) {
      expect(validateReconciliationEntry(entry).valid).toBe(true);
    }
    expect(validateReconciliationEntry({ maskedCaseRef: 'X' }).valid).toBe(false);
  });

  it('redacts Aadhaar, PAN, IFSC, bank account, OTP, email, UPI, phone, GPS, UTR, and labeled names', () => {
    const sample =
      'Student: Aarav Sharma Aadhaar 1234 5678 9012 PAN ABCDE1234F IFSC SBIN0001234 Account: 12345678901234 OTP: 445566 phone 9876543210 email aarav@example.org upi aarav@okaxis coords 18.52043, 73.85674 UTR: SBIN1234567890';
    const result = redactSensitiveText(sample, 600);
    expect(result.redactedCount).toBeGreaterThanOrEqual(8);
    expect(result.text).not.toContain('Aarav Sharma');
    expect(result.text).not.toContain('1234 5678 9012');
    expect(result.text).not.toContain('ABCDE1234F');
    expect(result.text).not.toContain('SBIN0001234');
    expect(result.text).not.toContain('12345678901234');
    expect(result.text).not.toContain('445566');
    expect(result.text).not.toContain('9876543210');
    expect(result.text).not.toContain('aarav@example.org');
    expect(result.text).not.toContain('aarav@okaxis');
    expect(result.text).not.toContain('18.52043');
  });

  it('rejects raw Aadhaar/mobile/PAN/IFSC in masked case references', () => {
    expect(validateMaskedCaseRef('SCH-MH-2026-XX41').valid).toBe(true);
    expect(validateMaskedCaseRef('9876543210').valid).toBe(false);
    expect(validateMaskedCaseRef('123456789012').valid).toBe(false);
    expect(validateMaskedCaseRef('ABCDE1234F').valid).toBe(false);
    expect(validateMaskedCaseRef('SBIN0001234').valid).toBe(false);
    expect(validateMaskedCaseRef('ab').valid).toBe(false);
  });

  it('neutralizes CSV formulas (CWE-1236) and redacts exported notes', () => {
    expect(neutralizeCsvCell('=CMD("calc")')).toBe('"\'=CMD(""calc"")"');
    const csv = buildPrivacySafeCsv([
      {
        maskedCaseRef: '=SCH-XX01',
        stateCode: 'MH',
        channelId: 'nsp_pfms',
        discrepancyType: 'pending_at_pfms',
        status: 'draft_check',
        provenance: 'user_entered',
        notes: 'Contact 9876543210',
        updatedAt: '2026-12-30',
      },
    ]);
    expect(csv).toContain('"\'=SCH-XX01"');
    expect(csv).toContain('[REDACTED-PHONE]');
    expect(csv).not.toContain('9876543210');
  });

  it('marks correction drafts as non-transmitted and strips unapproved URLs', () => {
    const draft = buildRedactedCorrectionDraft({
      sourceId: 'src-pfms',
      issueType: 'outdated_url',
      stateCode: 'UP',
      summary: 'Updated link shared by officer: test@example.org',
      proposedOfficialUrl: 'https://malicious.example.com/pfms',
      referenceDate: '2026-12-30',
    });
    expect(draft.transmitted).toBe(false);
    expect(draft.proposedOfficialUrl).toBe('');
    expect(draft.urlWarning.length).toBeGreaterThan(0);
    expect(draft.summary).toContain('[REDACTED-EMAIL]');
  });

  it('persists safely in memory fallback when window.localStorage is unavailable', () => {
    resetMemoryFallbackForTests();
    const saved = saveReconciliationState({
      checkedDocs: ['doc-ack'],
      entries: [
        {
          id: 'e1',
          maskedCaseRef: 'SCH-TN-XX09',
          notes: 'phone 9876543210',
        },
      ],
    });
    expect(saved.mode).toBe('memory');
    const loaded = loadReconciliationState();
    expect(loaded.checkedDocs).toEqual(['doc-ack']);
    expect(loaded.entries[0].notes).not.toContain('9876543210');
    clearReconciliationState();
    expect(loadReconciliationState().entries).toEqual([]);
  });
});
