// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { seedProfile } from './UniversalEligibilityWizard';

describe('eligibility wizard reset defaults', () => {
  it('restores the complete default answer set when no applicant is active', () => {
    expect(seedProfile(null)).toEqual({
      age: 26,
      annualIncome: 180000,
      employment: 'salaried',
      category: 'OBC',
      state: 'Maharashtra',
      isStudent: false,
      ownsAgriculturalLand: false,
      hasAadhaar: true,
      hasPan: true,
      hasLearnerLicense: false,
      hasIncomeCertificate: false,
    });
  });

  it('uses the active applicant answers over generic defaults', () => {
    const applicant = {
      age: 40,
      annualIncome: 250000,
      employment: 'self-employed',
      category: 'General',
      state: 'Delhi',
      isStudent: true,
      ownsAgriculturalLand: false,
      hasAadhaar: true,
      hasPan: false,
      hasLearnerLicense: false,
      hasIncomeCertificate: true,
    };
    const result = seedProfile(applicant);
    expect(result.age).toBe(40);
    expect(result.state).toBe('Delhi');
    expect(result.category).toBe('General');
    expect(result.isStudent).toBe(true);
    expect(result.hasPan).toBe(false);
  });

  it('returns a fresh object so reset state cannot mutate the shared defaults', () => {
    const first = seedProfile(null);
    const second = seedProfile(null);
    first.age = 99;
    expect(second.age).toBe(26);
    expect(first).not.toBe(second);
  });

  it('fills omitted applicant fields with documented defaults', () => {
    const result = seedProfile({ age: 31, state: 'Delhi' });
    expect(result.age).toBe(31);
    expect(result.state).toBe('Delhi');
    expect(result.annualIncome).toBe(180000);
    expect(result.hasAadhaar).toBe(true);
  });
});
