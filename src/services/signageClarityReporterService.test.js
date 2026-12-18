import { describe, expect, it } from 'vitest';
import {
  CHECK_STATUS,
  NON_FABRICATION_NOTICE,
  SignageReporterError,
  buildBuildingDirectory,
  computeContrastRatio,
  computeSignageSeverity,
  correctSignageReport,
  createDefaultChecks,
  createSignageReport,
  detectPersonalOrCaseDetails,
  evaluateWcagContrast,
  formatAdminRoutingSummaryText,
  isVerificationStale,
  routeSignageReportToAdmin,
  transitionCorrectionStatus,
  validateSignageReport,
} from './signageClarityReporterService.js';

const SAMPLE_OFFICES = [
  {
    id: 'verified-office',
    name: 'District Facilitation Center',
    type: 'Collectorate',
    state: 'Delhi',
    district: 'South Delhi',
    city: 'New Delhi',
    address: '10 Civic Road, New Delhi',
    officerInCharge: 'Shri A. Kumar (SDM)',
    contact: {
      phone: '+91 11 2345 6789',
      email: 'admin.office@nic.in',
      portalUrl: 'https://edistrict.delhigovt.nic.in',
    },
    accessibility: { brailleSignage: false, tactilePaving: true },
    languageCoverage: { supportedLanguages: ['Hindi', 'English'] },
    auditMetadata: {
      verifiedBy: 'District Accessibility Cell',
      reviewDate: '2026-10-15',
      sourceUrl: 'https://edistrict.delhigovt.nic.in/audit',
    },
  },
  {
    id: 'unverified-office',
    name: 'Regional Sub-Office',
    type: 'Sub-Office',
    state: 'Uttar Pradesh',
    district: 'Lucknow',
    city: 'Lucknow',
    address: 'Station Road, Lucknow',
    contact: {},
  },
];

describe('signageClarityReporterService (#3621)', () => {
  it('builds building directory with jurisdiction, official sources, verification dates, and explicit unknown labels', () => {
    const directory = buildBuildingDirectory(SAMPLE_OFFICES, new Date('2026-12-18T00:00:00Z'));
    expect(directory).toHaveLength(2);

    const verified = directory[0];
    expect(verified.jurisdiction).toBe('New Delhi, South Delhi, Delhi');
    expect(verified.officialSource.verificationDate).toBe('2026-10-15');
    expect(verified.officialSource.sourceUrl).toBe('https://edistrict.delhigovt.nic.in/audit');
    expect(verified.officialSource.isStale).toBe(false);
    expect(verified.signageBaseline.brailleSignage).toBe('absent');

    const unverified = directory[1];
    expect(unverified.adminOffice.email).toBeNull();
    expect(unverified.adminOffice.phone).toBeNull();
    expect(unverified.adminOffice.portalUrl).toBeNull();
    expect(unverified.adminOffice.routingMethod).toBe('manual_facility_desk');
    expect(unverified.officialSource.verificationDate).toBeNull();
    expect(unverified.officialSource.isStale).toBe(true);
    expect(unverified.signageBaseline.brailleSignage).toBe('unknown');
  });

  it('flags verification dates older than 180 days as stale', () => {
    expect(isVerificationStale('2026-01-01', new Date('2026-12-18T00:00:00Z'))).toBe(true);
    expect(isVerificationStale('2026-11-01', new Date('2026-12-18T00:00:00Z'))).toBe(false);
    expect(isVerificationStale(null, new Date('2026-12-18T00:00:00Z'))).toBe(true);
  });

  it('calculates WCAG 2.1 contrast ratios accurately without false positives', () => {
    expect(computeContrastRatio('#000000', '#FFFFFF')).toBe(21);
    expect(evaluateWcagContrast('#111827', '#FFFFFF').status).toBe('pass');
    expect(evaluateWcagContrast('#94A3B8', '#FFFFFF').status).toBe('fail');
    expect(evaluateWcagContrast('bad', '#FFFFFF').status).toBe('unknown');
  });

  it('rejects personal data and visitor case details in all text fields', () => {
    expect(detectPersonalOrCaseDetails('My email is user@example.com')).toContain('email address');
    expect(detectPersonalOrCaseDetails('Call 9876543210 about token')).toContain('phone number');
    expect(detectPersonalOrCaseDetails('Aadhaar 1234 5678 9012')).toContain('12-digit ID / Aadhaar-like number');
    expect(detectPersonalOrCaseDetails('Tracking Case #SRV-982341')).toContain(
      'visitor case, token, or application number',
    );
    expect(detectPersonalOrCaseDetails('My ration application is pending')).toContain(
      'personal identity or case narrative',
    );

    const validation = validateSignageReport({
      buildingId: 'verified-office',
      floor: 'Ground Floor',
      counterOrZone: 'Counter 4',
      issueType: 'missing',
      description: 'My application SRV-123456 is stuck at Counter 4 and call 9876543210',
    });
    expect(validation.valid).toBe(false);
    expect(validation.fieldErrors.description).toMatch(/personal or visitor case details/i);
  });

  it('strips HTML tags and enforces required fields during validation', () => {
    const emptyCheck = validateSignageReport({});
    expect(emptyCheck.valid).toBe(false);
    expect(emptyCheck.fieldErrors.buildingId).toBeTruthy();
    expect(emptyCheck.fieldErrors.floor).toBeTruthy();
    expect(emptyCheck.fieldErrors.counterOrZone).toBeTruthy();
    expect(emptyCheck.fieldErrors.issueType).toBeTruthy();
    expect(emptyCheck.fieldErrors.description).toBeTruthy();

    const sanitizedCheck = validateSignageReport({
      buildingId: 'verified-office',
      floor: '1st Floor',
      counterOrZone: '<script>alert(1)</script>Counter 2 Lobby',
      issueType: 'unreadable',
      description: '<b>Faded</b> directional board near lift lobby cannot be read from hallway.',
      foregroundHex: '#64748B',
      backgroundHex: '#F1F5F9',
    });
    expect(sanitizedCheck.valid).toBe(true);
    expect(sanitizedCheck.sanitized.counterOrZone).toBe('Counter 2 Lobby');
    expect(sanitizedCheck.sanitized.description).toBe('Faded directional board near lift lobby cannot be read from hallway.');
    expect(sanitizedCheck.sanitized.contrastSample.status).toBe('fail');
  });

  it('creates, routes, and prioritizes signage reports without collecting visitor case details', () => {
    const directory = buildBuildingDirectory(SAMPLE_OFFICES, new Date('2026-12-18T00:00:00Z'));
    const checks = createDefaultChecks();
    checks.multilingual.secondaryScript = CHECK_STATUS.FAIL;
    checks.accessible.brailleOrTactile = CHECK_STATUS.FAIL;

    const report = createSignageReport(
      {
        buildingId: 'verified-office',
        floor: 'Ground Floor',
        counterOrZone: 'Main Entrance & Counter 1',
        issueType: 'inaccessible',
        description: 'No tactile map or step-free directional arrow from main entrance to accessible counter.',
        checks,
      },
      { building: directory[0], now: '2026-12-18T09:00:00.000Z', idGenerator: () => 'SGN-TEST01' },
    );

    expect(report.trackingCode).toBe('SGN-TEST01');
    expect(report.status).toBe('routed_to_admin');
    expect(report.severity.priority).toBe('high');
    expect(report.routing.visitorDataIncluded).toBe(false);
    expect(report.routing.targetUnit).toContain('Building Administration');
    expect(report.routing.disclaimer).toBe(NON_FABRICATION_NOTICE);

    // Unlisted building labels contacts/jurisdiction unknown without fabricating
    const customRouting = routeSignageReportToAdmin(
      { buildingId: 'custom', customBuildingName: 'Town Panchayat Hall', customJurisdiction: '' },
      null,
    );
    expect(customRouting.routingMode).toBe('manual_desk_routing');
    expect(customRouting.contactEmail).toBeNull();
    expect(customRouting.contactPhone).toBeNull();
    expect(customRouting.jurisdiction).toBe('Unknown jurisdiction');
  });

  it('supports visitor record correction and full correction-status tracking lifecycle', () => {
    const directory = buildBuildingDirectory(SAMPLE_OFFICES, new Date('2026-12-18T00:00:00Z'));
    const report = createSignageReport(
      {
        buildingId: 'verified-office',
        floor: '1st Floor',
        counterOrZone: 'Counter 5',
        issueType: 'contradictory',
        description: 'Lift sign states Counter 5 is left, corridor board points right.',
      },
      { building: directory[0], now: '2026-12-18T09:00:00.000Z', idGenerator: () => 'SGN-EDIT01' },
    );

    const corrected = correctSignageReport(
      report,
      {
        floor: '2nd Floor',
        counterOrZone: 'Counter 5B',
        description: 'Updated location: 2nd floor lift sign points left while Counter 5B is right.',
      },
      { building: directory[0], now: '2026-12-18T09:30:00.000Z' },
    );
    expect(corrected.floor).toBe('2nd Floor');
    expect(corrected.counterOrZone).toBe('Counter 5B');
    expect(corrected.history[0].note).toContain('corrected');

    const acked = transitionCorrectionStatus(corrected, 'acknowledged', {
      note: 'Facility supervisor logged sign replacement request.',
      now: '2026-12-18T10:00:00.000Z',
    });
    expect(acked.status).toBe('acknowledged');

    expect(() =>
      transitionCorrectionStatus(acked, 'resolved', { note: 'ok' }),
    ).toThrow(SignageReporterError);

    const resolved = transitionCorrectionStatus(acked, 'resolved', {
      note: 'Replaced 2nd floor directional board with accurate bilingual arrow.',
      verificationDate: '2026-12-18',
      now: '2026-12-18T14:00:00.000Z',
    });
    expect(resolved.status).toBe('resolved');
    expect(resolved.correctionVerificationDate).toBe('2026-12-18');

    const slip = formatAdminRoutingSummaryText(resolved);
    expect(slip).toContain('SGN-EDIT01');
    expect(slip).toContain('Visitor Case Details Collected: None');
    expect(computeSignageSeverity(resolved).priority).toBe('medium');
  });
});
