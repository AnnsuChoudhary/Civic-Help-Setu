import { describe, expect, it } from 'vitest';
import {
  minimizeSlipText,
  redactLibraryText,
  safeExternalLink,
  safeShareableUrl,
  sanitizeFeedbackDraft,
} from './privacy.js';

describe('districtPublicLibraryDirectory privacy helpers', () => {
  it('redacts Aadhaar, PAN, phone, email, library card numbers, and OTPs', () => {
    const sample =
      'Call 9876543210 or mail reader@example.org Aadhaar 4321 8765 1098 PAN ABCDE1234F library card: LIB-2026-9981 OTP 445566';
    const result = redactLibraryText(sample);

    expect(result.text).not.toContain('9876543210');
    expect(result.text).not.toContain('reader@example.org');
    expect(result.text).not.toContain('4321 8765 1098');
    expect(result.text).not.toContain('ABCDE1234F');
    expect(result.text).not.toContain('LIB-2026-9981');
    expect(result.text).not.toContain('445566');
    expect(result.redactions).toContain('personal_identifier');
    expect(result.redactions).toContain('library_card_id');
    expect(result.redactions).toContain('otp_or_pin');
  });

  it('flags borrowing and reading history phrases without leaking them silently', () => {
    const result = redactLibraryText('My borrowing history includes ISBN 978-0-13-110362-7.');
    expect(result.readingHistoryDetected).toBe(true);
  });

  it('strips dangerous HTML/scripts and unsafe URLs', () => {
    const { draft } = sanitizeFeedbackDraft({
      libraryId: 'delhi-public-library-central',
      category: 'ramp_or_wheelchair_access',
      severity: 'high',
      locationZone: '<script>alert(1)</script>North Ramp',
      description: 'Entrance ramp blocked by railing near <img src=x onerror=alert(1)> gate.',
      evidenceUrl: 'javascript:alert(1)',
    });

    expect(draft.locationZone).toBe('North Ramp');
    expect(draft.description).not.toContain('<img');
    expect(draft.evidenceUrl).toBe('');
  });

  it('validates external URLs and strips query/fragment when sharing', () => {
    expect(safeExternalLink('https://dpl.gov.in/membership-rules')).toBe(
      'https://dpl.gov.in/membership-rules',
    );
    expect(safeExternalLink('javascript:void(0)')).toBe('');
    expect(safeExternalLink('https://user:pass@example.gov.in')).toBe('');
    expect(safeShareableUrl('https://dpl.gov.in/notice?token=abc123#section')).toBe(
      'https://dpl.gov.in/notice',
    );
  });

  it('runs a final minimization pass for copied slips', () => {
    const out = minimizeSlipText('Contact officer@example.org bearer eyJhbGciOiJIUzI1NiJ9.abcdef.xyz');
    expect(out).not.toContain('officer@example.org');
    expect(out).not.toContain('eyJhbGciOiJIUzI1NiJ9');
  });
});
