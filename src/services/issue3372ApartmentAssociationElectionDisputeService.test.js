import { describe, expect, it } from 'vitest';
import {
  ISSUE_3372_METADATA,
  MAX_SOURCE_AGE_DAYS,
  MAX_STATUS_NOTES,
  NON_INVALIDATION_DISCLAIMER,
  JURISDICTION_STRUCTURE_GATE_NOTICE,
  PRIVACY_NOTICE,
  NEUTRALITY_NOTICE,
  JURISDICTIONS,
  LEGAL_STRUCTURES,
  ELECTION_STAGE_KEYS,
  ELECTION_VALIDITY_STATUSES,
  COMPETENT_DECISION_AUTHORITIES,
  TRACKER_STATUSES,
  OFFICIAL_SOURCES,
  LEGAL_STRUCTURE_DESCRIPTIONS,
  NEUTRAL_RECORD_CHECKLIST,
  containsSensitivePII,
  redactSensitiveText,
  assertNoProhibitedPiiKeys,
  evaluateSourceFreshness,
  resolveJurisdiction,
  resolveLegalStructure,
  identifyGovernanceFramework,
  getCompetentAuthorityLinks,
  getElectionProcedureGuide,
  evaluateElectionDisputeScenario,
  createLocalElectionDisputeTracker,
  readSavedElectionDisputeTracker,
  toggleElectionChecklistItem,
  addElectionDisputeNote,
  clearSavedElectionDisputeTracker,
  buildPrintableElectionDisputeSummaryHtml,
  getApartmentElectionGuideOverview,
} from './issue3372ApartmentAssociationElectionDisputeService.js';

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, val) => store.set(key, String(val)),
    removeItem: (key) => store.delete(key),
  };
}

describe('issue3372ApartmentAssociationElectionDisputeService', () => {
  it('enforces metadata guardrails and non-invalidation, privacy, and neutrality notices', () => {
    expect(ISSUE_3372_METADATA.issueNumber).toBe(3372);
    expect(ISSUE_3372_METADATA.requiresJurisdictionAndLegalStructureFirst).toBe(true);
    expect(ISSUE_3372_METADATA.canDeclareElectionInvalidWithoutOfficialOrder).toBe(false);
    expect(ISSUE_3372_METADATA.collectsSensitivePII).toBe(false);
    expect(ISSUE_3372_METADATA.localOnlyStorage).toBe(true);
    expect(ISSUE_3372_METADATA.remoteUploadEnabled).toBe(false);

    expect(NON_INVALIDATION_DISCLAIMER).toMatch(/official written order/i);
    expect(JURISDICTION_STRUCTURE_GATE_NOTICE).toMatch(/legal structure/i);
    expect(PRIVACY_NOTICE).toMatch(/\[FILL OFFLINE\]/);
    expect(NEUTRALITY_NOTICE).toMatch(/objecting members.*Returning Officers/i);
  });

  it('provides verified official .gov.in/.nic.in links and evaluates source freshness', () => {
    expect(OFFICIAL_SOURCES.length).toBeGreaterThanOrEqual(12);
    for (const src of OFFICIAL_SOURCES) {
      expect(src.officialUrl).toMatch(/^https:\/\/[a-z0-9.-]+\.(gov|nic)\.in/i);
      expect(src.lastVerified).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }

    const fresh = evaluateSourceFreshness('2026-12-17', new Date('2026-12-20'));
    expect(fresh.valid).toBe(true);
    expect(fresh.stale).toBe(false);
    expect(fresh.maxAgeDays).toBe(MAX_SOURCE_AGE_DAYS);

    const stale = evaluateSourceFreshness('2026-01-01', new Date('2026-12-17'));
    expect(stale.valid).toBe(true);
    expect(stale.stale).toBe(true);

    const invalid = evaluateSourceFreshness('bad-date');
    expect(invalid.valid).toBe(false);
    expect(invalid.stale).toBe(true);
  });

  it('identifies jurisdiction and legal structure BEFORE unlocking election procedure', () => {
    expect(resolveJurisdiction('MH')).toBe(JURISDICTIONS.MAHARASHTRA);
    expect(resolveJurisdiction('Noida')).toBe(JURISDICTIONS.UTTAR_PRADESH);
    expect(resolveJurisdiction('Gurugram')).toBe(JURISDICTIONS.HARYANA);
    expect(resolveJurisdiction('Bengaluru')).toBe(JURISDICTIONS.KARNATAKA);
    expect(resolveJurisdiction('Delhi')).toBe(JURISDICTIONS.DELHI);

    expect(resolveLegalStructure('AOA Condominium')).toBe(LEGAL_STRUCTURES.APARTMENT_OWNERSHIP_AOA);
    expect(resolveLegalStructure('RWA 1860')).toBe(LEGAL_STRUCTURES.SOCIETIES_REGISTRATION_RWA);
    expect(resolveLegalStructure('CHS')).toBe(LEGAL_STRUCTURES.COOPERATIVE_HOUSING_SOCIETY);
    expect(resolveLegalStructure('RERA Allottee')).toBe(LEGAL_STRUCTURES.RERA_ALLOTTEE_ASSOCIATION);
    expect(resolveLegalStructure('unknown')).toBe(LEGAL_STRUCTURES.UNREGISTERED_OR_UNKNOWN);

    const missingBoth = getElectionProcedureGuide();
    expect(missingBoth.procedureUnlocked).toBe(false);
    expect(missingBoth.requiresIdentificationFirst).toBe(true);
    expect(missingBoth.electionStages).toEqual([]);
    expect(missingBoth.neutralRecordChecklist).toEqual([]);

    const missingStructure = getElectionProcedureGuide({ jurisdiction: 'Maharashtra' });
    expect(missingStructure.procedureUnlocked).toBe(false);
    expect(missingStructure.identification.missingFields).toContain('legalStructure');

    const unverified = getElectionProcedureGuide({
      jurisdiction: 'Uttar Pradesh',
      legalStructure: LEGAL_STRUCTURES.UNREGISTERED_OR_UNKNOWN,
    });
    expect(unverified.procedureUnlocked).toBe(false);
    expect(unverified.identification.legalStructureInfo.verificationDocuments.length).toBeGreaterThan(0);
  });

  it('explains notice, voter list, quorum, and objection stages tailored by state and legal structure', () => {
    const mhChs = getElectionProcedureGuide({
      jurisdiction: 'Maharashtra',
      legalStructure: LEGAL_STRUCTURES.COOPERATIVE_HOUSING_SOCIETY,
    });
    expect(mhChs.procedureUnlocked).toBe(true);
    expect(mhChs.electionStages).toHaveLength(4);
    expect(mhChs.electionStages.map((s) => s.stageKey)).toEqual([
      ELECTION_STAGE_KEYS.NOTICE,
      ELECTION_STAGE_KEYS.VOTER_LIST,
      ELECTION_STAGE_KEYS.QUORUM_AND_POLLING,
      ELECTION_STAGE_KEYS.OBJECTION_AND_DISPUTE,
    ]);
    expect(mhChs.disputeRoute.statute).toMatch(/1960/);
    expect(mhChs.disputeRoute.competentForum).toMatch(/Co-operative Court/i);
    expect(mhChs.competentAuthorityLinks.some((s) => s.officialUrl === 'https://mahasahakar.maharashtra.gov.in')).toBe(true);

    const upAoa = getElectionProcedureGuide({
      jurisdiction: 'Uttar Pradesh',
      legalStructure: LEGAL_STRUCTURES.APARTMENT_OWNERSHIP_AOA,
    });
    expect(upAoa.procedureUnlocked).toBe(true);
    expect(upAoa.disputeRoute.statute).toMatch(/Uttar Pradesh Apartment.*2010/i);
    expect(upAoa.disputeRoute.competentForum).toMatch(/Competent Authority/i);
    expect(upAoa.competentAuthorityLinks.some((s) => s.officialUrl === 'https://jansunwai.up.gov.in')).toBe(true);

    const hrRwa = getElectionProcedureGuide({
      jurisdiction: 'Haryana',
      legalStructure: LEGAL_STRUCTURES.SOCIETIES_REGISTRATION_RWA,
    });
    expect(hrRwa.procedureUnlocked).toBe(true);
    expect(hrRwa.disputeRoute.statute).toMatch(
      /Haryana Registration and Regulation of Societies Act, 2012/i
    );
    expect(hrRwa.disputeRoute.competentForum).toMatch(/District Registrar/i);

    const kaAoa = getElectionProcedureGuide({
      jurisdiction: 'Karnataka',
      legalStructure: LEGAL_STRUCTURES.APARTMENT_OWNERSHIP_AOA,
    });
    expect(kaAoa.procedureUnlocked).toBe(true);
    expect(kaAoa.disputeRoute.statute).toMatch(/Karnataka Apartment Ownership Act, 1972/i);
    expect(kaAoa.disputeRoute.competentForum).toMatch(/Civil Court/i);

    const dlChs = getElectionProcedureGuide({
      jurisdiction: 'Delhi',
      legalStructure: LEGAL_STRUCTURES.COOPERATIVE_HOUSING_SOCIETY,
    });
    expect(dlChs.procedureUnlocked).toBe(true);
    expect(dlChs.disputeRoute.statute).toMatch(/Delhi Co-operative Societies Act, 2003/i);
    expect(dlChs.disputeRoute.competentForum).toMatch(/Sec\. 70/i);

    const reraHandover = getElectionProcedureGuide({
      jurisdiction: 'Tamil Nadu',
      legalStructure: LEGAL_STRUCTURES.RERA_ALLOTTEE_ASSOCIATION,
    });
    expect(reraHandover.procedureUnlocked).toBe(true);
    expect(reraHandover.disputeRoute.statute).toMatch(/Real Estate \(Regulation and Development\) Act, 2016/i);
    expect(reraHandover.competentAuthorityLinks.some((s) => s.officialUrl === 'https://www.rera.tn.gov.in')).toBe(true);
  });

  it('provides a neutral record checklist useful for both contesting members and managing committees', () => {
    expect(NEUTRAL_RECORD_CHECKLIST.length).toBeGreaterThanOrEqual(10);
    for (const item of NEUTRAL_RECORD_CHECKLIST) {
      expect(item.id).toBeTruthy();
      expect(item.category).toBeTruthy();
      expect(item.label).toBeTruthy();
      expect(item.usefulForBothSides).toBeTruthy();
    }
    expect(Object.keys(LEGAL_STRUCTURE_DESCRIPTIONS)).toHaveLength(5);

    const filteredLinks = getCompetentAuthorityLinks('Delhi', LEGAL_STRUCTURES.COOPERATIVE_HOUSING_SOCIETY);
    expect(filteredLinks.some((l) => l.officialUrl === 'https://rcs.delhi.gov.in')).toBe(true);
    expect(filteredLinks.some((l) => l.officialUrl === 'https://ecourts.gov.in')).toBe(true);
  });

  it('refuses to declare an election invalid without an official written decision', () => {
    const contestedWithoutOrder = evaluateElectionDisputeScenario({
      jurisdiction: 'Maharashtra',
      legalStructure: LEGAL_STRUCTURES.COOPERATIVE_HOUSING_SOCIETY,
      flaggedStages: [
        ELECTION_STAGE_KEYS.NOTICE,
        ELECTION_STAGE_KEYS.VOTER_LIST,
        ELECTION_STAGE_KEYS.QUORUM_AND_POLLING,
      ],
      hasWrittenObjection: true,
      hasOfficialDecision: false,
    });
    expect(contestedWithoutOrder.declaredInvalid).toBe(false);
    expect(contestedWithoutOrder.validityStatus).toBe(
      ELECTION_VALIDITY_STATUSES.CONTESTED_PENDING_OFFICIAL_REVIEW
    );

    const claimedInvalidWithoutAuthority = evaluateElectionDisputeScenario({
      jurisdiction: 'Uttar Pradesh',
      legalStructure: LEGAL_STRUCTURES.APARTMENT_OWNERSHIP_AOA,
      flaggedStages: [ELECTION_STAGE_KEYS.QUORUM_AND_POLLING],
      hasOfficialDecision: true,
      decisionAuthorityType: null,
      officialOrderReference: '',
    });
    expect(claimedInvalidWithoutAuthority.declaredInvalid).toBe(false);
    expect(claimedInvalidWithoutAuthority.validityStatus).toBe(
      ELECTION_VALIDITY_STATUSES.CONTESTED_PENDING_OFFICIAL_REVIEW
    );

    const underStay = evaluateElectionDisputeScenario({
      jurisdiction: 'Haryana',
      legalStructure: LEGAL_STRUCTURES.SOCIETIES_REGISTRATION_RWA,
      flaggedStages: [ELECTION_STAGE_KEYS.VOTER_LIST],
      hasOfficialStay: true,
      decisionAuthorityType: COMPETENT_DECISION_AUTHORITIES.PRESCRIBED_AUTHORITY_OR_ROS,
      officialOrderReference: 'DRFS-GGM-2026-ORDER-14',
    });
    expect(underStay.declaredInvalid).toBe(false);
    expect(underStay.validityStatus).toBe(ELECTION_VALIDITY_STATUSES.UNDER_OFFICIAL_STAY_OR_INQUIRY);

    const officiallySetAside = evaluateElectionDisputeScenario({
      jurisdiction: 'Maharashtra',
      legalStructure: LEGAL_STRUCTURES.COOPERATIVE_HOUSING_SOCIETY,
      flaggedStages: [ELECTION_STAGE_KEYS.VOTER_LIST],
      hasWrittenObjection: true,
      hasOfficialDecision: true,
      decisionAuthorityType: COMPETENT_DECISION_AUTHORITIES.COOPERATIVE_COURT_OR_ARBITRATOR,
      officialOrderReference: 'CC-MUM-DISP-2026-88',
    });
    expect(officiallySetAside.declaredInvalid).toBe(true);
    expect(officiallySetAside.validityStatus).toBe(
      ELECTION_VALIDITY_STATUSES.SET_ASIDE_BY_COMPETENT_AUTHORITY
    );
  });

  it('blocks prohibited PII fields, redacts sensitive strings, persists local tracker, and builds XSS-safe HTML', () => {
    expect(containsSensitivePII('Call 9876543210 or email user@example.com')).toBe(true);
    expect(containsSensitivePII('PAN ABCDE1234F')).toBe(true);
    expect(containsSensitivePII('Notice issued on 01 Dec 2026 for AGM')).toBe(false);

    const redacted = redactSensitiveText('Member 9876543210 Aadhaar 1234 5678 9012');
    expect(redacted).toContain('[REDACTED-PHONE]');
    expect(redacted).toContain('[REDACTED-AADHAAR]');

    expect(() =>
      assertNoProhibitedPiiKeys({ jurisdiction: 'Delhi', aadhaarNumber: '123456789012' })
    ).toThrow(/Prohibited PII field/);

    const storage = createMemoryStorage();
    const tracker = createLocalElectionDisputeTracker(
      {
        jurisdiction: 'Delhi',
        legalStructure: LEGAL_STRUCTURES.COOPERATIVE_HOUSING_SOCIETY,
        associationLabel: '<script>alert(1)</script> Sector 10 CGHS',
      },
      storage
    );
    expect(readSavedElectionDisputeTracker(storage).jurisdiction).toBe(JURISDICTIONS.DELHI);

    const toggled = toggleElectionChecklistItem(tracker, 'rec_certified_byelaws', true, storage);
    expect(toggled.itemStates.rec_certified_byelaws).toBe(true);

    let updated = toggled;
    for (let i = 0; i < MAX_STATUS_NOTES + 5; i += 1) {
      updated = addElectionDisputeNote(
        updated,
        `Note ${i} contact 9876543210`,
        TRACKER_STATUSES.GATHERING_ELECTION_RECORDS,
        storage
      );
    }
    expect(updated.notes).toHaveLength(MAX_STATUS_NOTES);
    expect(updated.notes[updated.notes.length - 1].text).toContain('[REDACTED-PHONE]');

    const html = buildPrintableElectionDisputeSummaryHtml(updated);
    expect(html).not.toContain('<script>');
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(html).toContain('[FILL OFFLINE]');
    expect(html).toContain('[COLLECTED]');

    clearSavedElectionDisputeTracker(storage);
    expect(readSavedElectionDisputeTracker(storage)).toBeNull();

    const overview = getApartmentElectionGuideOverview({
      jurisdiction: 'Maharashtra',
      legalStructure: LEGAL_STRUCTURES.APARTMENT_OWNERSHIP_AOA,
    });
    expect(overview.guide.procedureUnlocked).toBe(true);
    expect(identifyGovernanceFramework().ready).toBe(false);
  });
});
