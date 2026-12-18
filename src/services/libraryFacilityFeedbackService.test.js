import { describe, expect, it } from 'vitest';
import {
  CUSTOM_LIBRARY_ID,
  FACILITY_CATEGORIES,
  LibraryFeedbackError,
  UNKNOWN_LABEL,
  buildLibraryDirectory,
  correctFacilityFeedbackReport,
  createFacilityFeedbackReport,
  detectProhibitedPrivacyData,
  filterLibraryDirectory,
  formatAuthorityFeedbackSlip,
  transitionFeedbackStatus,
  validateFeedbackInput,
} from './libraryFacilityFeedbackService.js';

describe('libraryFacilityFeedbackService (#3615)', () => {
  const directory = buildLibraryDirectory();

  it('covers all seven required public library facility and accessible-service categories', () => {
    const ids = FACILITY_CATEGORIES.map((c) => c.id);
    expect(ids).toEqual([
      'lighting',
      'drinking_water',
      'toilets',
      'ramps',
      'lifts',
      'seating',
      'reading_room_access',
    ]);
  });

  it('normalizes verified library directory with jurisdiction, official sources, verification dates, and explicit Unknowns', () => {
    expect(directory.length).toBeGreaterThanOrEqual(5);
    const dpl = directory.find((item) => item.id === 'delhi-public-library-central');
    expect(dpl).toBeTruthy();
    expect(dpl.jurisdictionLabel).toContain('Central Delhi');
    expect(dpl.authorityChannels.channelStatus).toBe('verified_channel');
    expect(dpl.authorityChannels.portalUrl).toBe('https://dpl.gov.in/');
    expect(dpl.officialSource.sourceUrl).toBe('https://dpl.gov.in/membership-rules');
    expect(dpl.officialSource.lastVerified).toBe('2026-10-15');
    // Unrecorded SLAs, fees, and per-floor statuses must remain null / unknown (never fabricated)
    expect(dpl.repairTurnaroundSla).toBeNull();
    expect(dpl.feedbackFee).toBeNull();
    expect(dpl.accessibilityBaseline.drinkingWaterStatus).toBe('unknown');
    expect(dpl.accessibilityBaseline.liftStatus).toBe('unknown');
  });

  it('filters directory by state and search query', () => {
    const tnOnly = filterLibraryDirectory(directory, { state: 'Tamil Nadu' });
    expect(tnOnly.length).toBe(1);
    expect(tnOnly[0].id).toBe('anna-centenary-library-chennai');

    const empty = filterLibraryDirectory(directory, { state: 'Tamil Nadu', query: 'Cubbon' });
    expect(empty).toEqual([]);
  });

  it('detects and blocks personal identifiers, library card IDs, borrowing history, and reading preferences', () => {
    expect(detectProhibitedPrivacyData('Call me at 9876543210')).toContain('phone number');
    expect(detectProhibitedPrivacyData('Email citizen@example.org')).toContain('email address');
    expect(detectProhibitedPrivacyData('My library card number is 1234')).toContain('library card or member ID');
    expect(detectProhibitedPrivacyData('My borrowing history shows overdue book')).toContain('borrowing history');
    expect(detectProhibitedPrivacyData('I prefer mystery books and my reading preferences are sci-fi')).toContain(
      'reading preferences or book titles',
    );
    expect(
      detectProhibitedPrivacyData('Reading-room ceiling lights flicker near desk row B on 1st floor.'),
    ).toEqual([]);
  });

  it('validates required fields and rejects HTML injection and privacy leaks', () => {
    const bad = validateFeedbackInput(
      {
        libraryId: 'delhi-public-library-central',
        facilityCategory: 'lighting',
        locationZone: 'A',
        description: '<script>alert(1)</script> too short',
      },
      directory,
    );
    expect(bad.valid).toBe(false);
    expect(bad.errors.locationZone).toBeTruthy();

    const privacyBad = validateFeedbackInput(
      {
        libraryId: 'delhi-public-library-central',
        facilityCategory: 'reading_room_access',
        locationZone: '1st Floor Hall',
        description: 'My borrowing history is missing and my email is user@test.org',
      },
      directory,
    );
    expect(privacyBad.valid).toBe(false);
    expect(privacyBad.errors.description).toContain('protect privacy');
  });

  it('creates anonymous reports linked to verified authority channels without borrowing history', () => {
    const report = createFacilityFeedbackReport(
      {
        libraryId: 'delhi-public-library-central',
        facilityCategory: 'ramps',
        locationZone: 'Main Entrance Step',
        severity: 'high',
        description: '<b>Entrance ramp</b> handrail is loose and partially blocked by planters.',
      },
      directory,
      '2026-12-18T10:00:00.000Z',
    );

    expect(report.trackingCode).toMatch(/^LIB-[A-Z0-9]{6}$/);
    expect(report.isAnonymous).toBe(true);
    expect(report.status).toBe('channel_linked');
    expect(report.description).toBe('Entrance ramp handrail is loose and partially blocked by planters.');
    expect(report.authorityRouting.channelStatus).toBe('verified_channel');
    expect(report.authorityRouting.borrowingHistoryCollected).toBe(false);
    expect(report.authorityRouting.personalDataShared).toBe(false);
    expect(report.authorityRouting.repairTurnaroundSla).toBeNull();
  });

  it('labels unlisted library authority channels and dates as Unknown rather than fabricating', () => {
    const report = createFacilityFeedbackReport(
      {
        libraryId: CUSTOM_LIBRARY_ID,
        customLibraryName: 'Ward 8 Municipal Reading Room',
        customJurisdiction: 'Nagpur, Maharashtra',
        facilityCategory: 'drinking_water',
        locationZone: 'Ground Floor Courtyard',
        description: 'Water cooler tap is leaking and has no potable water supply.',
      },
      directory,
      '2026-12-18T10:00:00.000Z',
    );

    expect(report.status).toBe('submitted');
    expect(report.authorityRouting.channelStatus).toBe('unknown_channel');
    expect(report.authorityRouting.portalUrl).toBeNull();

    const slip = formatAuthorityFeedbackSlip(report);
    expect(slip).toContain(UNKNOWN_LABEL);
    expect(slip).toContain('No personal contact details, borrowing history, or reading preferences were collected.');
  });

  it('supports correcting stored reports and tracking acknowledgement and repair lifecycle', () => {
    const created = createFacilityFeedbackReport(
      {
        libraryId: 'anna-centenary-library-chennai',
        facilityCategory: 'lifts',
        locationZone: 'East Wing Lift 2',
        description: 'Lift floor announcement audio is muted and Braille call button is stuck.',
      },
      directory,
      '2026-12-18T09:00:00.000Z',
    );

    const corrected = correctFacilityFeedbackReport(
      created,
      {
        locationZone: 'West Wing Lift 1',
        description: 'West Wing Lift 1 audio announcement is muted and Braille button is jammed.',
      },
      directory,
      '2026-12-18T09:30:00.000Z',
    );
    expect(corrected.locationZone).toBe('West Wing Lift 1');
    expect(corrected.history).toHaveLength(2);

    const acknowledged = transitionFeedbackStatus(
      corrected,
      'acknowledged',
      { ackRef: 'ACL-2026-44', note: 'Logged at circulation maintenance desk.' },
      '2026-12-18T11:00:00.000Z',
    );
    expect(acknowledged.status).toBe('acknowledged');
    expect(acknowledged.acknowledgement.ackRef).toBe('ACL-2026-44');
    expect(acknowledged.acknowledgement.acknowledgedAt).toBe('2026-12-18');

    const scheduled = transitionFeedbackStatus(
      acknowledged,
      'repair_scheduled',
      { scheduledDate: '2026-12-22', note: 'PWD lift technician scheduled.' },
      '2026-12-18T12:00:00.000Z',
    );
    expect(scheduled.status).toBe('repair_scheduled');
    expect(scheduled.repairTracking.scheduledDate).toBe('2026-12-22');

    const repaired = transitionFeedbackStatus(
      scheduled,
      'repaired_verified',
      { note: 'Braille button and audio chime tested working.' },
      '2026-12-22T15:00:00.000Z',
    );
    expect(repaired.status).toBe('repaired_verified');
    expect(repaired.repairTracking.verifiedAt).toBe('2026-12-22');

    expect(() =>
      transitionFeedbackStatus(repaired, 'acknowledged', {}, '2026-12-23T09:00:00.000Z'),
    ).toThrow(LibraryFeedbackError);
  });
});
