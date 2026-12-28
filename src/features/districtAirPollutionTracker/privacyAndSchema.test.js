import { describe, expect, it } from 'vitest';
import {
  DEMO_DISCLOSURE_RECORDS,
  OFFICIAL_SOURCES,
  STATE_AUTHORITY_DIRECTORY,
} from './catalog.js';
import {
  redactComplaintDraft,
  redactPollutionText,
  safeHttpUrl,
} from './privacy.js';
import {
  isValidIsoDate,
  validateComplaintDraft,
  validateDisclosureRecord,
  validateOfficialSource,
} from './schema.js';

describe('districtAirPollutionTracker privacy & URL safety', () => {
  it('redacts PII, secrets, coordinates, vehicle plates, house numbers, and complaint IDs', () => {
    const sample =
      'Reach test@example.com or +91 9876543210, Aadhaar 1234 5678 9012, PAN ABCDE1234F, OTP: 482910, ' +
      'IFSC SBIN0001234, UPI user@okaxis, vehicle MH 12 AB 3456, ref SPCB-2026-4455, ' +
      'SAMEER-98765, coords 18.5204N, 73.8567E, Flat 4B, <script>alert(1)</script> dark smoke.';

    const { text, wasRedacted } = redactPollutionText(sample);
    expect(wasRedacted).toBe(true);
    expect(text).not.toContain('test@example.com');
    expect(text).not.toContain('9876543210');
    expect(text).not.toContain('1234 5678 9012');
    expect(text).not.toContain('ABCDE1234F');
    expect(text).not.toContain('482910');
    expect(text).not.toContain('SBIN0001234');
    expect(text).not.toContain('user@okaxis');
    expect(text).not.toContain('MH 12 AB 3456');
    expect(text).not.toContain('SPCB-2026-4455');
    expect(text).not.toContain('SAMEER-98765');
    expect(text).not.toContain('18.5204N');
    expect(text).not.toContain('<script>');
    expect(text).toContain('dark smoke.');
  });

  it('rejects unsafe URL schemes and credential-bearing URLs', () => {
    expect(safeHttpUrl('javascript:alert(1)')).toBe('');
    expect(safeHttpUrl('data:text/html,<script>alert(1)</script>')).toBe('');
    expect(safeHttpUrl('https://user:pass@cpcb.gov.in/')).toBe('');
    expect(safeHttpUrl('https://cpcb.gov.in/')).toBe('https://cpcb.gov.in/');
  });

  it('enforces anonymity and always forces local_draft_unverified status', () => {
    const result = redactComplaintDraft({
      complainantLabel: 'Private Person',
      keepAnonymous: true,
      maskExactLocation: true,
      landmarkNote: 'Near park gate',
      priorComplaintRef: 'CPCB-2026-7711',
      officialStatus: 'submitted_verified',
    });
    expect(result.draft.officialStatus).toBe('local_draft_unverified');
    expect(result.draft.complainantLabel).toBe('Anonymous / Withheld locally');
    expect(result.draft.landmarkNote).toBe('[AREA ONLY] Near park gate');
    expect(result.draft.priorComplaintRef).toBe('[REDACTED_COMPLAINT_REF]');
    expect(result.redactedFields).toContain('complainantLabel');
    expect(result.redactedFields).toContain('priorComplaintRef');
  });
});

describe('districtAirPollutionTracker schema validation', () => {
  it('validates ISO dates strictly', () => {
    expect(isValidIsoDate('2026-12-27')).toBe(true);
    expect(isValidIsoDate('2026-02-30')).toBe(false);
    expect(isValidIsoDate('27-12-2026')).toBe(false);
    expect(isValidIsoDate('')).toBe(false);
  });

  it('validates every official source and state authority directory entry', () => {
    for (const source of OFFICIAL_SOURCES) {
      const check = validateOfficialSource(source);
      expect(check.valid, `${source.id}: ${check.errors.join('; ')}`).toBe(true);
    }
    for (const state of STATE_AUTHORITY_DIRECTORY) {
      expect(safeHttpUrl(state.url)).toBeTruthy();
      expect(isValidIsoDate(state.lastVerifiedAt)).toBe(true);
    }
  });

  it('validates every demo disclosure record', () => {
    for (const record of DEMO_DISCLOSURE_RECORDS) {
      const check = validateDisclosureRecord(record);
      expect(check.valid, `${record.id}: ${check.errors.join('; ')}`).toBe(true);
      expect(record.dataKind).toBe('illustrative_demo');
    }
  });

  it('rejects incomplete or future-dated complaint drafts', () => {
    const invalid = validateComplaintDraft(
      {
        state: '',
        district: '',
        category: 'invalid_cat',
        observedDate: '2027-05-01',
        observationSummary: 'short',
        evidenceSafetyConfirmed: false,
      },
      '2026-12-28',
    );
    expect(invalid.valid).toBe(false);
    expect(invalid.errors.state).toBeTruthy();
    expect(invalid.errors.district).toBeTruthy();
    expect(invalid.errors.category).toBeTruthy();
    expect(invalid.errors.observedDate).toBeTruthy();
    expect(invalid.errors.observationSummary).toBeTruthy();
    expect(invalid.errors.evidenceSafetyConfirmed).toBeTruthy();

    const valid = validateComplaintDraft(
      {
        state: 'Maharashtra',
        district: 'Pune',
        category: 'stack_smoke',
        observedDate: '2026-12-26',
        observationSummary: 'Thick black smoke observed for 40 minutes from public road.',
        evidenceSafetyConfirmed: true,
      },
      '2026-12-28',
    );
    expect(valid.valid).toBe(true);
  });
});
