import { describe, expect, it } from 'vitest';
import {
  buildGrievanceWorksheetDraft,
  detectWorksheetPersonalData,
  validateGrievanceWorksheet,
} from './grievancePreparationWorksheetService';

const validInput = {
  issueType: 'service_delay',
  authority: 'District Public Service Office',
  eventDate: '2026-12-01',
  summary: 'The public service request has not received an update within the published timeline.',
};

describe('grievance preparation worksheet', () => {
  it('validates a privacy-safe issue summary and builds a non-submitting preparation draft', () => {
    const result = validateGrievanceWorksheet(validInput);
    expect(result.isValid).toBe(true);
    const draft = buildGrievanceWorksheetDraft(validInput);
    expect(draft).toContain('PUBLIC-SERVICE GRIEVANCE PREPARATION NOTES');
    expect(draft).toContain('District Public Service Office');
    expect(draft).toContain('does not submit a complaint');
  });

  it('rejects personal contact and identity data in the summary', () => {
    expect(detectWorksheetPersonalData('Call me at 9876543210')).toContain('phone number');
    expect(validateGrievanceWorksheet({ ...validInput, summary: 'My email is citizen@example.com and the service is delayed.' }).isValid).toBe(false);
    expect(validateGrievanceWorksheet({ ...validInput, summary: 'My Aadhaar is 1234 5678 9012 and the service is delayed.' }).isValid).toBe(false);
  });

  it('rejects missing categories, short summaries, overlong authority names, and invalid calendar dates', () => {
    const result = validateGrievanceWorksheet({
      issueType: 'unknown',
      authority: 'A'.repeat(161),
      eventDate: '2026-02-30',
      summary: 'Too short',
    });
    expect(result.isValid).toBe(false);
    expect(result.errors).toHaveLength(4);
  });

  it('does not silently build a draft from invalid input', () => {
    expect(() => buildGrievanceWorksheetDraft({ ...validInput, summary: '' })).toThrow();
  });
});
