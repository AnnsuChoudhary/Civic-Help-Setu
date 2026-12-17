import { describe, it, expect } from 'vitest';
import {
  ISSUE_3367_METADATA,
  ADDRESS_CHANGE_INTIMATION_DEADLINE_DAYS,
  EXISTING_DL_SCOPE_NOTICE,
  PRIVACY_AND_ANALYTICS_NOTICE,
  DL_WORKFLOW_TYPES,
  DOCUMENT_CATEGORIES,
  STATE_RTO_MODES,
  STATE_CODES,
  OFFICIAL_SOURCES,
  STATE_RTO_PROFILES,
  EXISTING_DL_VS_NEW_LICENCE_DISTINCTIONS,
  DOCUMENT_CATEGORY_GUIDES,
  WORKFLOW_DEFINITIONS,
  APPOINTMENT_AND_SUBMISSION_STEPS,
  DOCUMENT_CHECKLIST_ITEMS,
  ALLOWLISTED_ANALYTICS_EVENTS,
  PROHIBITED_ANALYTICS_FIELDS,
  LOCAL_READINESS_STORAGE_KEY,
  LOCAL_ANALYTICS_STORAGE_KEY,
  redactSensitiveDlAndIdentityText,
  hasProhibitedDlOrIdentityData,
  isOfficialTransportUrl,
  checkOfficialSourceFreshness,
  validateExistingDlScope,
  getStateRtoRequirements,
  getWorkflowGuide,
  compareDlWorkflows,
  evaluateDocumentReadiness,
  buildPrivacySafeAnalyticsEvent,
  recordReadinessAnalyticsEvent,
  getAnalyticsPrivacyPolicy,
  saveLocalReadinessProgress,
  loadLocalReadinessProgress,
  buildPrintableReadinessChecklistHtml,
} from './issue3367DrivingLicenceChangeReadinessService.js';

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
  };
}

describe('issue3367DrivingLicenceChangeReadinessService', () => {
  it('exposes accurate issue #3367 metadata distinct from new licence guidance', () => {
    expect(ISSUE_3367_METADATA.issueNumber).toBe(3367);
    expect(ISSUE_3367_METADATA.distinctFromNewLicenceGuidance).toBe(true);
    expect(ISSUE_3367_METADATA.collectsLicenceNumbersInAnalytics).toBe(false);
    expect(ISSUE_3367_METADATA.collectsIdentityDocumentsInAnalytics).toBe(false);
    expect(EXISTING_DL_SCOPE_NOTICE).toContain('Services on DL');
    expect(EXISTING_DL_SCOPE_NOTICE).toContain('NOT for new Learner');
    expect(EXISTING_DL_VS_NEW_LICENCE_DISTINCTIONS.length).toBeGreaterThanOrEqual(4);
  });

  it('validates existing-DL scope vs new LL/DL application guidance', () => {
    const newApplicant = validateExistingDlScope({ hasExistingDl: false });
    expect(newApplicant.belongsInExistingDlAssistant).toBe(false);
    expect(newApplicant.recommendedFlow).toBe('NEW_LEARNER_AND_DRIVING_LICENCE');

    const existingHolder = validateExistingDlScope({
      hasExistingDl: true,
      isExpiredOverOneYear: true,
      seekingNewVehicleClass: true,
    });
    expect(existingHolder.belongsInExistingDlAssistant).toBe(true);
    expect(existingHolder.recommendedFlow).toBe('SERVICES_ON_EXISTING_DL');
    expect(existingHolder.additionalNotes).toHaveLength(2);
  });

  it('links strictly to official Sarathi, MoRTH, and state RTO portals with fresh verification', () => {
    expect(OFFICIAL_SOURCES.length).toBeGreaterThanOrEqual(5);
    const sarathi = OFFICIAL_SOURCES.find((s) => s.id === 'sarathi-parivahan');
    expect(sarathi?.officialUrl).toBe('https://sarathi.parivahan.gov.in');

    for (const src of OFFICIAL_SOURCES) {
      expect(isOfficialTransportUrl(src.officialUrl)).toBe(true);
    }
    for (const profile of Object.values(STATE_RTO_PROFILES)) {
      expect(isOfficialTransportUrl(profile.portalUrl)).toBe(true);
      expect(isOfficialTransportUrl(profile.sarathiUrl)).toBe(true);
    }

    expect(isOfficialTransportUrl('http://sarathi.parivahan.gov.in')).toBe(false);
    expect(isOfficialTransportUrl('https://unofficial-rto-help.com')).toBe(false);

    const freshness = checkOfficialSourceFreshness(new Date('2026-12-17T00:00:00Z'));
    expect(freshness.every((entry) => entry.status === 'FRESH' && entry.validOfficialUrl)).toBe(true);
  });

  it('returns state-specific RTO requirements and falls back cleanly for unknown states', () => {
    const delhi = getStateRtoRequirements(STATE_CODES.DELHI);
    expect(delhi.stateProfile.addressUpdateMode).toBe(STATE_RTO_MODES.FACELESS_AADHAAR_ELIGIBLE);
    expect(delhi.stateProfile.nameCorrectionMode).toBe(STATE_RTO_MODES.HYBRID_SCRUTINY_OR_BIOMETRIC);
    expect(delhi.stateProfile.portalUrl).toBe('https://transport.delhi.gov.in');

    const karnataka = getStateRtoRequirements(STATE_CODES.KARNATAKA);
    expect(karnataka.stateProfile.nameCorrectionMode).toBe(STATE_RTO_MODES.COUNTER_VERIFICATION_REQUIRED);

    const fallback = getStateRtoRequirements('unknown_state');
    expect(fallback.stateProfile.stateCode).toBe(STATE_CODES.OTHER_STATE_UT);
  });

  it('separates address update, name correction, and duplicate licence workflows cleanly', () => {
    expect(Object.keys(WORKFLOW_DEFINITIONS)).toHaveLength(3);
    const workflows = compareDlWorkflows();
    expect(workflows).toHaveLength(3);
    expect(workflows.map((w) => w.workflowType)).toEqual([
      DL_WORKFLOW_TYPES.ADDRESS_UPDATE,
      DL_WORKFLOW_TYPES.NAME_CORRECTION,
      DL_WORKFLOW_TYPES.DUPLICATE_LICENCE,
    ]);

    const addressGuide = getWorkflowGuide(DL_WORKFLOW_TYPES.ADDRESS_UPDATE);
    expect(addressGuide.workflow.sarathiServiceLabel).toBe('Change of Address in DL');
    expect(addressGuide.workflow.statutoryBasis).toContain(`${ADDRESS_CHANGE_INTIMATION_DEADLINE_DAYS} days`);
    expect(addressGuide.documentCategories.map((c) => c.category)).toContain(DOCUMENT_CATEGORIES.ADDRESS_PROOF);
    expect(addressGuide.documentCategories.map((c) => c.category)).not.toContain(
      DOCUMENT_CATEGORIES.NAME_CHANGE_LEGAL_PROOF
    );
    expect(addressGuide.documentCategories.map((c) => c.category)).not.toContain(
      DOCUMENT_CATEGORIES.LOSS_OR_DAMAGE_PROOF
    );

    const nameGuide = getWorkflowGuide(DL_WORKFLOW_TYPES.NAME_CORRECTION);
    expect(nameGuide.workflow.sarathiServiceLabel).toBe('Change of Name in DL');
    expect(nameGuide.documentCategories.map((c) => c.category)).toContain(
      DOCUMENT_CATEGORIES.NAME_CHANGE_LEGAL_PROOF
    );
    expect(nameGuide.documentCategories.map((c) => c.category)).not.toContain(DOCUMENT_CATEGORIES.ADDRESS_PROOF);

    const duplicateGuide = getWorkflowGuide(DL_WORKFLOW_TYPES.DUPLICATE_LICENCE);
    expect(duplicateGuide.workflow.sarathiServiceLabel).toBe('Issue of Duplicate DL');
    expect(duplicateGuide.workflow.statutoryBasis).toContain('Rule 26');
    expect(duplicateGuide.documentCategories.map((c) => c.category)).toContain(
      DOCUMENT_CATEGORIES.LOSS_OR_DAMAGE_PROOF
    );
    expect(duplicateGuide.documentCategories.map((c) => c.category)).not.toContain(
      DOCUMENT_CATEGORIES.NAME_CHANGE_LEGAL_PROOF
    );
  });

  it('explains supporting document categories and Sarathi/RTO appointment steps', () => {
    expect(DOCUMENT_CATEGORY_GUIDES).toHaveLength(5);
    expect(APPOINTMENT_AND_SUBMISSION_STEPS).toHaveLength(6);
    expect(APPOINTMENT_AND_SUBMISSION_STEPS[0].action).toContain('sarathi.parivahan.gov.in');
    expect(APPOINTMENT_AND_SUBMISSION_STEPS[4].rtoVisitNeeded).toBe(true);
    expect(APPOINTMENT_AND_SUBMISSION_STEPS[4].action).toContain('Slot Booking');
    expect(APPOINTMENT_AND_SUBMISSION_STEPS[5].action).toContain('DigiLocker');
  });

  it('evaluates document readiness and faceless vs RTO appointment requirement', () => {
    const partialAddress = evaluateDocumentReadiness({
      workflowType: DL_WORKFLOW_TYPES.ADDRESS_UPDATE,
      stateCode: STATE_CODES.MAHARASHTRA,
      checkedItemIds: ['existing_dl_confirmed', 'new_address_proof_ready'],
      hasExistingDl: true,
      aadhaarLinkedToMobile: true,
    });
    expect(partialAddress.facelessLikely).toBe(true);
    expect(partialAddress.rtoAppointmentLikelyRequired).toBe(false);
    expect(partialAddress.readinessBand).toBe('partial');
    expect(partialAddress.readyForPortalOrRto).toBe(false);

    const requiredNameIds = DOCUMENT_CHECKLIST_ITEMS.filter(
      (item) => item.required && item.workflows.includes(DL_WORKFLOW_TYPES.NAME_CORRECTION)
    ).map((item) => item.id);

    const readyName = evaluateDocumentReadiness({
      workflowType: DL_WORKFLOW_TYPES.NAME_CORRECTION,
      stateCode: STATE_CODES.KARNATAKA,
      checkedItemIds: requiredNameIds,
      hasExistingDl: true,
      aadhaarLinkedToMobile: true,
    });
    expect(readyName.facelessLikely).toBe(false);
    expect(readyName.rtoAppointmentLikelyRequired).toBe(true);
    expect(readyName.readinessPercentage).toBe(100);
    expect(readyName.readinessBand).toBe('ready');
    expect(readyName.readyForPortalOrRto).toBe(true);
  });

  it('strictly blocks licence numbers and identity documents in analytics events', () => {
    const policy = getAnalyticsPrivacyPolicy();
    expect(policy.collectsLicenceNumbers).toBe(false);
    expect(policy.collectsIdentityDocuments).toBe(false);
    expect(policy.notice).toBe(PRIVACY_AND_ANALYTICS_NOTICE);
    expect(PROHIBITED_ANALYTICS_FIELDS).toContain('dlNumber');
    expect(PROHIBITED_ANALYTICS_FIELDS).toContain('identityDocument');

    // Detection tests across DL numbers, Aadhaar, PAN, Passport, document payloads, and keys
    expect(hasProhibitedDlOrIdentityData({ dlNumber: 'MH1220190012345' })).toBe(true);
    expect(hasProhibitedDlOrIdentityData({ extra: 'DL-0420110149646' })).toBe(true);
    expect(hasProhibitedDlOrIdentityData({ extra: 'RJ14/2018/0012345' })).toBe(true);
    expect(hasProhibitedDlOrIdentityData({ aadhaarNumber: '1234 5678 9012' })).toBe(true);
    expect(hasProhibitedDlOrIdentityData({ pan: 'ABCDE1234F' })).toBe(true);
    expect(hasProhibitedDlOrIdentityData({ passport: 'A1234567' })).toBe(true);
    expect(hasProhibitedDlOrIdentityData({ documentBase64: 'data:application/pdf;base64,JVBERi0x' })).toBe(true);
    expect(hasProhibitedDlOrIdentityData({ uploadedDocument: 'scan.jpg' })).toBe(true);

    // Blocked analytics calls
    const blockedDl = buildPrivacySafeAnalyticsEvent({
      eventType: ALLOWLISTED_ANALYTICS_EVENTS[1],
      workflowType: DL_WORKFLOW_TYPES.ADDRESS_UPDATE,
      stateCode: STATE_CODES.DELHI,
      extra: { dlNumber: 'DL0420110149646' },
    });
    expect(blockedDl.ok).toBe(false);
    expect(blockedDl.blocked).toBe(true);

    const blockedDoc = recordReadinessAnalyticsEvent({
      eventType: 'checklist_evaluated',
      workflowType: DL_WORKFLOW_TYPES.NAME_CORRECTION,
      stateCode: STATE_CODES.TAMIL_NADU,
      extra: { identityDocument: 'aadhaar_front.pdf' },
    });
    expect(blockedDoc.ok).toBe(false);
    expect(blockedDoc.blocked).toBe(true);

    const blockedUnknownEvent = buildPrivacySafeAnalyticsEvent({
      eventType: 'upload_identity_doc',
    });
    expect(blockedUnknownEvent.ok).toBe(false);
    expect(blockedUnknownEvent.blocked).toBe(true);

    // Allowed coarse analytics event
    const storage = createMemoryStorage();
    const recorded = recordReadinessAnalyticsEvent(
      {
        eventType: 'checklist_evaluated',
        workflowType: DL_WORKFLOW_TYPES.DUPLICATE_LICENCE,
        stateCode: STATE_CODES.UTTAR_PRADESH,
        readinessBand: 'partial',
        facelessLikely: false,
        extra: { checkedCount: 3 },
      },
      storage
    );
    expect(recorded.ok).toBe(true);
    expect(recorded.recorded).toBe(true);
    expect(recorded.count).toBe(1);

    const storedAnalytics = JSON.parse(storage.getItem(LOCAL_ANALYTICS_STORAGE_KEY));
    expect(Object.keys(storedAnalytics.counts)).toHaveLength(1);
    expect(JSON.stringify(storedAnalytics)).not.toContain('DL');
  });

  it('redacts sensitive numbers in notes, validates local storage saves, and escapes printable HTML', () => {
    const redacted = redactSensitiveDlAndIdentityText(
      'Old DL MH12 20190012345 Aadhaar 1234-5678-9012 PAN ABCDE1234F phone 9876543210 email citizen@example.com'
    );
    expect(redacted).not.toContain('MH12 20190012345');
    expect(redacted).not.toContain('1234-5678-9012');
    expect(redacted).not.toContain('ABCDE1234F');
    expect(redacted).not.toContain('9876543210');
    expect(redacted).not.toContain('citizen@example.com');

    const storage = createMemoryStorage();
    expect(() =>
      saveLocalReadinessProgress(
        {
          workflowType: DL_WORKFLOW_TYPES.ADDRESS_UPDATE,
          dlNumber: 'MH1220190012345',
        },
        storage
      )
    ).toThrow(/Driving Licence number or identity document/);

    const saved = saveLocalReadinessProgress(
      {
        workflowType: DL_WORKFLOW_TYPES.NAME_CORRECTION,
        stateCode: STATE_CODES.MAHARASHTRA,
        aadhaarLinkedToMobile: true,
        checkedItemIds: ['existing_dl_confirmed', 'name_change_legal_chain_ready', 'invalid_id'],
        note: 'Need Gazette copy; ignore old number <script>alert(1)</script>',
      },
      storage
    );
    expect(saved.saved).toBe(true);
    expect(saved.progress.checkedItemIds).toEqual([
      'existing_dl_confirmed',
      'name_change_legal_chain_ready',
    ]);
    expect(storage.getItem(LOCAL_READINESS_STORAGE_KEY)).toBeTruthy();

    const loaded = loadLocalReadinessProgress(storage);
    expect(loaded.workflowType).toBe(DL_WORKFLOW_TYPES.NAME_CORRECTION);
    expect(loaded.stateCode).toBe(STATE_CODES.MAHARASHTRA);

    const html = buildPrintableReadinessChecklistHtml({
      workflowType: DL_WORKFLOW_TYPES.NAME_CORRECTION,
      stateCode: STATE_CODES.MAHARASHTRA,
      checkedItemIds: loaded.checkedItemIds,
      aadhaarLinkedToMobile: true,
      note: loaded.note,
    });
    expect(html).toContain('[FILL OFFLINE]');
    expect(html).toContain('sarathi.parivahan.gov.in');
    expect(html).toContain('transport.maharashtra.gov.in');
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(html).not.toContain('<script>alert(1)</script>');
  });
});
