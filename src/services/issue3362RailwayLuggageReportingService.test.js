import { describe, expect, it } from 'vitest';
import {
  CHECKLIST_DOMAINS,
  INCIDENT_CATEGORIES,
  INCIDENT_CATEGORY_DISTINCTIONS,
  ISSUE_3362_METADATA,
  JOURNEY_AND_PROPERTY_CHECKLIST_ITEMS,
  NO_GUARANTEE_DISCLAIMER,
  OFFICIAL_RAIL_LUGGAGE_CHANNELS,
  ONBOARD_AND_STATION_CHANNELS,
  PRIVACY_NON_PUBLICATION_NOTICE,
  REPORTING_CHANNEL_STAGES,
  STEP_BY_STEP_REPORTING_GUIDE,
  URGENT_SAFETY_AND_REPORTING_NOTICE,
  VERIFIED_RAIL_HELPLINES,
  buildOfflineJourneyRecordSheetHtml,
  buildPublicSafeIncidentSummary,
  classifyLuggageIncident,
  detectProhibitedPublicPii,
  escapeHtml,
  evaluateJourneyPropertyChecklist,
  evaluateSourceFreshness,
  getRailwayLuggageReportingOverview,
  redactPublicJourneyPii,
  sanitizePublicSafeReport,
} from './issue3362RailwayLuggageReportingService.js';

describe('issue3362RailwayLuggageReportingService', () => {
  it('exposes official .gov.in/.nic.in channels, verified helplines, and non-publication metadata', () => {
    expect(ISSUE_3362_METADATA.issueNumber).toBe(3362);
    expect(ISSUE_3362_METADATA.publishesPassengerNames).toBe(false);
    expect(ISSUE_3362_METADATA.publishesPnrDetails).toBe(false);
    expect(ISSUE_3362_METADATA.publishesContactDetails).toBe(false);
    expect(ISSUE_3362_METADATA.guaranteesRecoveryOrCompensation).toBe(false);

    const urls = OFFICIAL_RAIL_LUGGAGE_CHANNELS.map((c) => c.url);
    expect(urls).toContain('https://railmadad.indianrailways.gov.in');
    expect(urls).toContain('https://indianrailways.gov.in');
    expect(urls).toContain('https://112.gov.in');
    expect(urls).toContain('https://digitalpolice.gov.in');
    expect(urls).toContain('https://indiacode.nic.in');
    expect(urls).toContain('https://erct.gov.in');
    expect(urls).toContain('https://pgportal.gov.in');

    for (const channel of OFFICIAL_RAIL_LUGGAGE_CHANNELS) {
      expect(channel.isOfficial).toBe(true);
      expect(channel.url).toMatch(/^https:\/\/[a-z0-9.-]+\.(gov|nic)\.in/i);
      expect(channel.lastVerified).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }

    expect(VERIFIED_RAIL_HELPLINES.map((h) => h.number)).toEqual(['139', '112', '1930']);
    for (const helpline of VERIFIED_RAIL_HELPLINES) {
      expect(helpline.isOfficial).toBe(true);
      expect(helpline.officialUrl).toMatch(/^https:\/\/[a-z0-9.-]+\.(gov|nic)\.in/i);
    }
  });

  it('covers onboard reporting, station reporting, official escalation, and step-by-step guidance', () => {
    const onboard = ONBOARD_AND_STATION_CHANNELS.filter(
      (c) => c.stage === REPORTING_CHANNEL_STAGES.ONBOARD
    );
    const station = ONBOARD_AND_STATION_CHANNELS.filter(
      (c) => c.stage === REPORTING_CHANNEL_STAGES.STATION
    );
    const escalation = ONBOARD_AND_STATION_CHANNELS.filter(
      (c) => c.stage === REPORTING_CHANNEL_STAGES.OFFICIAL_ESCALATION
    );

    expect(onboard.length).toBeGreaterThanOrEqual(3);
    expect(station.length).toBeGreaterThanOrEqual(4);
    expect(escalation.length).toBeGreaterThanOrEqual(1);

    expect(onboard.some((c) => c.title.includes('TTE') && c.whatToRequest.includes('GRP Complaint Form'))).toBe(true);
    expect(station.some((c) => c.title.includes('Station Master'))).toBe(true);
    expect(station.some((c) => c.title.includes('GRP') && c.title.includes('Zero FIR'))).toBe(true);
    expect(station.some((c) => c.title.includes('Operation Amanat') && c.title.includes('Lost Property Office'))).toBe(true);
    expect(station.some((c) => c.title.includes('Open Delivery'))).toBe(true);

    expect(STEP_BY_STEP_REPORTING_GUIDE).toHaveLength(7);
    expect(STEP_BY_STEP_REPORTING_GUIDE.map((s) => s.stepNumber)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });

  it('distinguishes lost property from theft (urgent police reporting) and damaged luggage', () => {
    expect(INCIDENT_CATEGORY_DISTINCTIONS).toHaveLength(3);

    const theftResult = classifyLuggageIncident({
      tamperingOrCutLock: true,
      trainStillInTransit: true,
    });
    expect(theftResult.category).toBe(INCIDENT_CATEGORIES.THEFT_OR_SNATCHING);
    expect(theftResult.urgencyLevel).toBe('URGENT_IMMEDIATE');
    expect(theftResult.requiresUrgentPoliceReporting).toBe(true);
    expect(theftResult.recommendedActions.some((a) => a.includes('112') && a.includes('139'))).toBe(true);
    expect(theftResult.recommendedActions.some((a) => a.includes('GRP Complaint Form'))).toBe(true);
    expect(theftResult.publishesPassengerNames).toBe(false);

    const offTrainTheftResult = classifyLuggageIncident({
      suspectedFoulPlayOrSnatching: true,
      trainStillInTransit: false,
    });
    expect(offTrainTheftResult.requiresUrgentPoliceReporting).toBe(true);
    expect(offTrainTheftResult.recommendedActions.some((a) => a.includes('Zero FIR'))).toBe(true);

    const lostResult = classifyLuggageIncident({
      trainStillInTransit: true,
    });
    expect(lostResult.category).toBe(INCIDENT_CATEGORIES.LOST_PROPERTY);
    expect(lostResult.urgencyLevel).toBe('HIGH_TIME_SENSITIVE');
    expect(lostResult.requiresUrgentPoliceReporting).toBe(false);
    expect(lostResult.recommendedActions.some((a) => a.includes('Operation Amanat'))).toBe(true);
    expect(lostResult.policeDistinction).toContain('Lost Property / Missing Article Report');

    const bookedDamage = classifyLuggageIncident({
      physicalOrWaterDamage: true,
      isBookedLuggageOrCloakroom: true,
    });
    expect(bookedDamage.category).toBe(INCIDENT_CATEGORIES.DAMAGED_LUGGAGE);
    expect(bookedDamage.requiresUrgentPoliceReporting).toBe(false);
    expect(bookedDamage.recommendedActions.some((a) => a.includes('Open Delivery'))).toBe(true);
    expect(bookedDamage.recommendedActions.some((a) => a.includes('Section 106'))).toBe(true);

    const unbookedDamage = classifyLuggageIncident({
      physicalOrWaterDamage: true,
      isBookedLuggageOrCloakroom: false,
    });
    expect(unbookedDamage.recommendedActions.some((a) => a.includes('Section 100'))).toBe(true);

    expect(() => classifyLuggageIncident(null)).toThrow('Incident signals must be a non-null object.');
  });

  it('provides a complete checklist for train, coach, berth, journey, property, and record details', () => {
    const domainsPresent = new Set(JOURNEY_AND_PROPERTY_CHECKLIST_ITEMS.map((item) => item.domain));
    expect(domainsPresent.has(CHECKLIST_DOMAINS.TRAIN)).toBe(true);
    expect(domainsPresent.has(CHECKLIST_DOMAINS.COACH)).toBe(true);
    expect(domainsPresent.has(CHECKLIST_DOMAINS.BERTH)).toBe(true);
    expect(domainsPresent.has(CHECKLIST_DOMAINS.JOURNEY)).toBe(true);
    expect(domainsPresent.has(CHECKLIST_DOMAINS.PROPERTY)).toBe(true);
    expect(domainsPresent.has(CHECKLIST_DOMAINS.RECORDS)).toBe(true);

    const partial = evaluateJourneyPropertyChecklist({
      checkedItemIds: ['train-number-and-name', 'berth-luggage-securing-method'],
      publicNotes: 'Blue hard-shell trolley near coach vestibule.',
    });
    expect(partial.completedCount).toBe(2);
    expect(partial.allMandatoryCompleted).toBe(false);
    expect(partial.domainSummary.train.complete).toBe(false);
    expect(partial.safePublicNote).toBe('Blue hard-shell trolley near coach vestibule.');

    const allIds = JOURNEY_AND_PROPERTY_CHECKLIST_ITEMS.map((item) => item.id);
    const complete = evaluateJourneyPropertyChecklist({ checkedItemIds: allIds });
    expect(complete.readinessPercentage).toBe(100);
    expect(complete.allMandatoryCompleted).toBe(true);
    expect(complete.domainSummary.train.complete).toBe(true);
    expect(complete.domainSummary.coach.complete).toBe(true);
    expect(complete.domainSummary.berth.complete).toBe(true);
    expect(complete.domainSummary.journey.complete).toBe(true);
    expect(complete.domainSummary.property.complete).toBe(true);
    expect(complete.domainSummary.records.complete).toBe(true);
  });

  it('never publishes passenger names, PNRs, or contact details in sanitized reports or checklists', () => {
    const sensitiveNote =
      'Passenger: Sample Traveler, PNR: 4512987654, contact 9876543210 or traveler@example.com';

    const findings = detectProhibitedPublicPii(sensitiveNote);
    expect(findings).toContain('passenger_name');
    expect(findings).toContain('pnr_number');
    expect(findings).toContain('phone_number');
    expect(findings).toContain('email_address');

    const redacted = redactPublicJourneyPii(sensitiveNote);
    expect(redacted).not.toContain('Sample Traveler');
    expect(redacted).not.toContain('4512987654');
    expect(redacted).not.toContain('9876543210');
    expect(redacted).not.toContain('traveler@example.com');
    expect(redacted).toContain('[REDACTED-PASSENGER-NAME]');
    expect(redacted).toContain('[REDACTED-PNR]');
    expect(redacted).toContain('[REDACTED-PHONE]');
    expect(redacted).toContain('[REDACTED-EMAIL]');

    const sanitized = sanitizePublicSafeReport({
      passengerName: 'Test Passenger',
      pnr: '4512987654',
      phone: '9876543210',
      email: 'test@example.com',
      trainNumber: '12951',
      coachClass: '3A',
      publicNote: 'Lost bag in 3A, PNR 4512987654, call 9876543210',
    });

    expect(sanitized.blockedFields).toEqual(
      expect.arrayContaining(['passengerName', 'pnr', 'phone', 'email'])
    );
    expect(sanitized.sanitized.passengerName).toBeUndefined();
    expect(sanitized.sanitized.pnr).toBeUndefined();
    expect(sanitized.sanitized.phone).toBeUndefined();
    expect(sanitized.sanitized.email).toBeUndefined();
    expect(sanitized.sanitized.trainNumber).toBe('12951');
    expect(sanitized.sanitized.publicNote).not.toContain('4512987654');
    expect(sanitized.sanitized.publicNote).not.toContain('9876543210');
    expect(sanitized.publishesPassengerNames).toBe(false);
    expect(sanitized.publishesPnrDetails).toBe(false);
    expect(sanitized.publishesContactDetails).toBe(false);

    const publicSummary = buildPublicSafeIncidentSummary({
      passengerName: 'Test Passenger',
      pnrNumber: '4512987654',
      mobileNumber: '9876543210',
      trainNumber: '12951',
      coachClass: '3A',
      boardingStation: 'MMCT',
      destinationStation: 'NDLS',
      bagDescription: 'Navy blue polycarbonate suitcase with yellow ribbon',
      publicNotes: 'Passenger: Test Passenger, PNR: 4512987654',
      signals: { tamperingOrCutLock: true, trainStillInTransit: true },
    });

    const serialized = JSON.stringify(publicSummary);
    expect(serialized).not.toContain('Test Passenger');
    expect(serialized).not.toContain('4512987654');
    expect(serialized).not.toContain('9876543210');
    expect(publicSummary.publishesPassengerNames).toBe(false);
    expect(publicSummary.publishesPnrDetails).toBe(false);
    expect(publicSummary.publishesContactDetails).toBe(false);
    expect(publicSummary.requiresUrgentPoliceReporting).toBe(true);
    expect(publicSummary.blockedPiiFields).toEqual(
      expect.arrayContaining(['passengerName', 'pnrNumber', 'mobileNumber'])
    );

    expect(() => sanitizePublicSafeReport(null)).toThrow('Report payload must be a non-null object.');
  });

  it('builds an XSS-safe offline record sheet with [FILL OFFLINE — DO NOT PUBLISH] placeholders', () => {
    expect(escapeHtml('<script>alert("xss")</script>')).toBe(
      '&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;'
    );

    const html = buildOfflineJourneyRecordSheetHtml({
      checkedItemIds: ['train-number-and-name'],
      publicNotes: '<img src=x onerror=alert(1)> Passenger: Hidden Name, PNR: 4512987654',
      signals: { physicalOrWaterDamage: true, isBookedLuggageOrCloakroom: true },
    });

    expect(html).toContain('[FILL OFFLINE — DO NOT PUBLISH]');
    expect(html).toContain('&lt;img src=x onerror=alert(1)&gt;');
    expect(html).not.toContain('<script>');
    expect(html).not.toContain('<img ');
    expect(html).not.toContain('Hidden Name');
    expect(html).not.toContain('4512987654');
    expect(html).toContain(escapeHtml(PRIVACY_NON_PUBLICATION_NOTICE));
    expect(html).toContain(escapeHtml(URGENT_SAFETY_AND_REPORTING_NOTICE));
  });

  it('evaluates source freshness and compiles complete reporting guide overview', () => {
    expect(evaluateSourceFreshness('2026-12-01', '2026-12-17')).toEqual({
      fresh: true,
      ageDays: 16,
      status: 'FRESH',
    });
    expect(evaluateSourceFreshness('2026-01-01', '2026-12-17').status).toBe('STALE');
    expect(evaluateSourceFreshness('invalid-date', '2026-12-17').status).toBe('UNKNOWN');

    const overview = getRailwayLuggageReportingOverview({ referenceDate: '2026-12-17' });
    expect(overview.metadata.issueNumber).toBe(3362);
    expect(overview.disclaimer).toBe(NO_GUARANTEE_DISCLAIMER);
    expect(overview.reportingSteps).toHaveLength(7);
    expect(overview.officialChannels.every((c) => c.freshness.fresh)).toBe(true);
    expect(overview.verifiedHelplines.every((h) => h.freshness.fresh)).toBe(true);
  });
});
