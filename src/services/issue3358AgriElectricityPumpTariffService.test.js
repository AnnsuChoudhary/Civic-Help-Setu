import { describe, expect, it } from 'vitest';
import {
  AGRI_METER_ISSUES,
  APPLICANT_DOCUMENT_PROFILES,
  CONNECTION_APPLICATION_STAGES,
  CONNECTION_STATUS_CODES,
  DISCONNECTION_AND_COMPLAINT_SAFEGUARDS,
  GRIEVANCE_ESCALATION_LADDER,
  ISSUE_3358_METADATA,
  OFFICIAL_NATIONAL_AGRI_POWER_SOURCES,
  PUMP_TARIFF_CATEGORIES,
  SCOPE_BOUNDARY_NOTE,
  STATE_DISCOM_AGRICULTURAL_ROUTES,
  buildAgriElectricityPrepSheetHtml,
  diagnoseAgriMeterIssue,
  evaluateFarmerSafeguards,
  evaluateTariffOrderValidity,
  explainConnectionStatus,
  getAgriElectricityPumpTariffExplainer,
  getCategoryDocumentsAndReadiness,
  routeByStateDiscomAndTariffOrder,
  sanitizeFarmerInput,
} from './issue3358AgriElectricityPumpTariffService.js';

describe('issue3358AgriElectricityPumpTariffService', () => {
  it('declares explicit non-duplication and zero-credential metadata', () => {
    expect(ISSUE_3358_METADATA.issueNumber).toBe(3358);
    expect(ISSUE_3358_METADATA.doesNotDuplicateBillAnomalyDetection).toBe(true);
    expect(ISSUE_3358_METADATA.doesNotDuplicateGeneralConsumerRights).toBe(true);
    expect(ISSUE_3358_METADATA.requestsLoginCredentials).toBe(false);
    expect(ISSUE_3358_METADATA.asksForAadhaarOrPan).toBe(false);
    expect(ISSUE_3358_METADATA.asksForBankCredentials).toBe(false);
    expect(ISSUE_3358_METADATA.storesCredentials).toBe(false);
    expect(SCOPE_BOUNDARY_NOTE.excludedWithoutDuplication.length).toBeGreaterThanOrEqual(3);
  });

  it('routes by state DISCOM and tariff order with effective dates, regulator, and CGRF/Ombudsman links', () => {
    const mh = routeByStateDiscomAndTariffOrder({
      stateCodeOrName: 'MH',
      discomId: 'MSEDCL',
      asOfDate: new Date('2024-11-15'),
    });

    expect(mh.matched).toBe(true);
    expect(mh.stateName).toBe('Maharashtra');
    expect(mh.selectedDiscom.id).toBe('MSEDCL');
    expect(mh.regulator.shortName).toBe('MERC');
    expect(mh.regulator.url).toMatch(/^https:\/\//);
    expect(mh.cgrfAndOmbudsman.portalUrl).toMatch(/^https:\/\//);
    expect(mh.tariffOrder.effectiveFrom).toBe('2024-04-01');
    expect(mh.tariffOrder.effectiveTo).toBe('2025-03-31');
    expect(mh.tariffOrder.validity.effectiveStatus).toBe('ACTIVE');
    expect(mh.tariffOrder.validity.needsLatestSercCheck).toBe(false);

    const upByDiscom = routeByStateDiscomAndTariffOrder({
      discomId: 'PVVNL',
      asOfDate: new Date('2026-12-17'),
    });
    expect(upByDiscom.matched).toBe(true);
    expect(upByDiscom.stateCode).toBe('UP');
    expect(upByDiscom.selectedDiscom.id).toBe('PVVNL');
    expect(upByDiscom.regulator.shortName).toBe('UPERC');
    expect(upByDiscom.tariffOrder.validity.effectiveStatus).toBe('EXPIRED_CHECK_LATEST_SERC_ORDER');
    expect(upByDiscom.tariffOrder.validity.needsLatestSercCheck).toBe(true);
  });

  it('handles upcoming tariff orders and unindexed states with Forum of Regulators fallback', () => {
    const upcoming = evaluateTariffOrderValidity(
      {
        effectiveFrom: '2027-04-01',
        effectiveTo: '2028-03-31',
        lastVerified: '2026-12-17',
      },
      new Date('2026-12-17')
    );
    expect(upcoming.effectiveStatus).toBe('UPCOMING');
    expect(upcoming.needsLatestSercCheck).toBe(true);

    const fallback = routeByStateDiscomAndTariffOrder({ stateCodeOrName: 'UnknownState' });
    expect(fallback.matched).toBe(false);
    expect(fallback.availableStates.length).toBe(STATE_DISCOM_AGRICULTURAL_ROUTES.length);
    expect(fallback.nationalSources).toEqual(OFFICIAL_NATIONAL_AGRI_POWER_SOURCES);
  });

  it('explains all 7 connection stages and evaluates delayed status timelines', () => {
    expect(CONNECTION_APPLICATION_STAGES.length).toBe(7);

    const onTime = explainConnectionStatus({
      statusCode: 'PENDING_TECHNICAL_FEASIBILITY',
      daysInCurrentStage: 10,
      requiresLineOrDtExtension: false,
    });
    expect(onTime.isDelayed).toBe(false);
    expect(onTime.overdueDays).toBe(0);
    expect(onTime.currentStage.stageId).toBe('TECHNICAL_FEASIBILITY_SURVEY');

    const delayed = explainConnectionStatus({
      statusCode: 'PAID_PENDING_WORK_EXECUTION',
      daysInCurrentStage: 75,
      requiresLineOrDtExtension: true,
    });
    expect(delayed.expectedStageWindowDays).toBe(60);
    expect(delayed.isDelayed).toBe(true);
    expect(delayed.overdueDays).toBe(15);
    expect(delayed.escalationAdvice).toMatch(/CGRF/i);

    expect(() => explainConnectionStatus({ statusCode: 'INVALID_STATUS' })).toThrow(
      /Unknown connection statusCode/
    );
  });

  it('returns category-specific documents for tenant, joint owners, cooperative, and dark-zone borewells', () => {
    expect(PUMP_TARIFF_CATEGORIES.length).toBeGreaterThanOrEqual(6);
    expect(Object.keys(APPLICANT_DOCUMENT_PROFILES)).toContain('tenant_sharecropper');

    const darkZoneBorewell = getCategoryDocumentsAndReadiness({
      applicantProfile: 'tenant_sharecropper',
      tariffCategoryId: 'METERED_AGRICULTURE_LT',
      waterSource: 'borewell_tubewell',
      groundwaterZone: 'over_exploited_dark_zone',
      submittedDocuments: ['Registered Land Lease', 'Written No Objection Certificate'],
    });

    expect(darkZoneBorewell.isReadyToApply).toBe(false);
    expect(
      darkZoneBorewell.requiredDocuments.some((d) => d.includes('State Groundwater Authority / CGWA'))
    ).toBe(true);
    expect(darkZoneBorewell.matchedCount).toBe(2);
    expect(darkZoneBorewell.missingDocuments.length).toBe(
      darkZoneBorewell.totalRequired - darkZoneBorewell.matchedCount
    );

    const canalLift = getCategoryDocumentsAndReadiness({
      applicantProfile: 'cooperative_lift_society',
      tariffCategoryId: 'LIFT_IRRIGATION_COOPERATIVE_HT',
      waterSource: 'canal_river_lift',
      groundwaterZone: 'safe_semi_critical',
    });
    expect(
      canalLift.requiredDocuments.some((d) => d.includes('Water Resources Department'))
    ).toBe(true);
  });

  it('explains agricultural meter issues without duplicating generic bill spike detection', () => {
    const burnt = diagnoseAgriMeterIssue('BURNT_OR_WEATHER_DAMAGED_METER');
    expect(burnt.issueId).toBe('BURNT_OR_WEATHER_DAMAGED_METER');
    expect(burnt.farmerRights.some((r) => r.includes('Section 135'))).toBe(true);
    expect(burnt.scopeNote).toMatch(/generic household kWh bill spike/i);
    expect(burnt.grievanceLadder).toEqual(GRIEVANCE_ESCALATION_LADDER);

    const stolen = diagnoseAgriMeterIssue('STOLEN_OR_MISSING_METER');
    expect(stolen.farmerRights.some((r) => r.includes('e-FIR'))).toBe(true);
    expect(Object.keys(AGRI_METER_ISSUES).length).toBe(5);
  });

  it('evaluates disconnection, subsidy-delay, Section 126/135 inspection, and DT safeguards while redacting PII', () => {
    const evaluation = evaluateFarmerSafeguards({
      stateCodeOrName: 'Punjab',
      discomId: 'PSPCL',
      asOfDate: new Date('2024-10-01'),
      written15DayNoticeServed: false,
      disconnectedForStateSubsidyDelay: true,
      requestedSeasonalOrPermanentDisconnection: true,
      chargedFixedAfterSurrender: true,
      section126Or135NoticeIssued: true,
      inspectionMahazarProvided: false,
      isBurntOrStoppedMeterTreatedAsTheft: true,
      failedAgriTransformerPendingDays: 6,
      illegalMoneyDemandedForTransformer: true,
      rawApplicantNotes: {
        district: 'Ludhiana',
        aadhaar: '1234-5678-9012',
        otp: '998877',
        bankAccount: '0011223344',
        pumpHp: 7.5,
      },
    });

    expect(evaluation.hasActionableSafeguardViolation).toBe(true);
    expect(evaluation.triggeredSafeguards.length).toBe(5);
    expect(evaluation.stateRoute.regulator.shortName).toBe('PSERC');
    expect(evaluation.stateRoute.cgrfAndOmbudsman.ombudsmanName).toMatch(/Punjab/i);
    expect(evaluation.sanitization.redactedCount).toBe(3);
    expect(evaluation.sanitization.redactedFields).toEqual(['aadhaar', 'otp', 'bankAccount']);
    expect(evaluation.sanitization.sanitized).toEqual({ district: 'Ludhiana', pumpHp: 7.5 });
    expect(Object.keys(DISCONNECTION_AND_COMPLAINT_SAFEGUARDS).length).toBe(5);
  });

  it('sanitizes payloads and rejects non-object inputs', () => {
    expect(() => sanitizeFarmerInput(null)).toThrow(/non-null object/);
    expect(() => sanitizeFarmerInput([])).toThrow(/non-null object/);
  });

  it('builds an XSS-safe HTML prep sheet and full explainer bundle', () => {
    const html = buildAgriElectricityPrepSheetHtml({
      stateCodeOrName: 'TN',
      discomId: 'TNPDCL',
      statusCode: 'WAITING_LIST_INFRASTRUCTURE_SHORTAGE',
      applicantProfile: 'owner_individual',
      tariffCategoryId: 'SOLAR_PM_KUSUM_FEEDER',
      waterSource: 'open_well',
      meterIssueId: 'STOPPED_OR_UNREADABLE_DISPLAY',
    });

    expect(html).toContain('TNERC');
    expect(html).toContain('https://www.tnerc.gov.in');
    expect(html).toContain('Stopped, Stuck, or Blank LCD Display Meter');
    expect(html).not.toContain('<script>');

    const bundle = getAgriElectricityPumpTariffExplainer({
      stateCodeOrName: 'GJ',
      discomId: 'PGVCL',
      asOfDate: new Date('2024-09-01'),
      statusCode: 'DEMAND_NOTE_ISSUED_UNPAID',
      daysInCurrentStage: 12,
      applicantProfile: 'solar_pm_kusum',
      tariffCategoryId: 'SOLAR_PM_KUSUM_FEEDER',
      waterSource: 'borewell_tubewell',
      groundwaterZone: 'safe_semi_critical',
    });

    expect(bundle.routing.matched).toBe(true);
    expect(bundle.routing.regulator.shortName).toBe('GERC');
    expect(bundle.connectionStatus.statusCode).toBe('DEMAND_NOTE_ISSUED_UNPAID');
    expect(bundle.documentsAndCategory.applicantProfile).toBe('solar_pm_kusum');
    expect(bundle.grievanceEscalationLadder.length).toBe(5);
  });

  it('ensures every routed state DISCOM entry includes valid https regulator and CGRF links and effective dates', () => {
    for (const entry of STATE_DISCOM_AGRICULTURAL_ROUTES) {
      expect(entry.regulator.url).toMatch(/^https:\/\//);
      expect(entry.cgrfAndOmbudsman.portalUrl).toMatch(/^https:\/\//);
      expect(Date.parse(entry.tariffOrder.effectiveFrom)).not.toBeNaN();
      expect(Date.parse(entry.tariffOrder.effectiveTo)).not.toBeNaN();
      expect(entry.discoms.length).toBeGreaterThanOrEqual(1);
      for (const discom of entry.discoms) {
        expect(discom.portalUrl).toMatch(/^https:\/\//);
      }
    }
    expect(Object.keys(CONNECTION_STATUS_CODES).length).toBe(8);
  });
});
