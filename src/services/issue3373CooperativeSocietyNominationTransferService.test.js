import { describe, expect, it } from 'vitest';
import {
  ISSUE_3373_METADATA,
  MAX_SOURCE_AGE_DAYS,
  MAX_STATUS_NOTES,
  TITLE_AND_INHERITANCE_DISCLAIMER,
  PRIVACY_NOTICE,
  SCOPE_BOUNDARY_NOTICE,
  JURISDICTIONS,
  TRANSMISSION_SCENARIOS,
  TRACKER_STATUSES,
  OFFICIAL_SOURCES,
  STATE_LEGAL_PROFILES,
  NOMINEE_VS_LEGAL_HEIR_MATRIX,
  OFFICIAL_FORM_LINKS,
  DISPUTE_RESOLUTION_ROUTES,
  SOCIETY_DOCUMENT_CHECKLIST,
  REGISTRAR_ESCALATION_CHECKLIST,
  containsSensitivePII,
  redactSensitiveText,
  assertNoProhibitedPiiKeys,
  evaluateSourceFreshness,
  resolveJurisdiction,
  getNomineeVsLegalHeirExplainer,
  getDocumentChecklists,
  evaluateNominationTransferScenario,
  createLocalTransferTracker,
  readSavedTransferTracker,
  toggleTransferChecklistItem,
  addTransferStatusNote,
  clearSavedTransferTracker,
  buildPrintableTransferSummaryHtml,
  getNominationTransferGuideOverview,
} from './issue3373CooperativeSocietyNominationTransferService.js';

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, val) => store.set(key, String(val)),
    removeItem: (key) => store.delete(key),
  };
}

describe('issue3373CooperativeSocietyNominationTransferService', () => {
  it('explicitly states that membership transfer does not automatically settle title or inheritance disputes', () => {
    expect(ISSUE_3373_METADATA.issueNumber).toBe(3373);
    expect(ISSUE_3373_METADATA.membershipTransferSettlesTitleOrInheritance).toBe(false);
    expect(ISSUE_3373_METADATA.nomineeBecomesAbsoluteOwnerByNominationAlone).toBe(false);
    expect(ISSUE_3373_METADATA.collectsSensitivePII).toBe(false);
    expect(ISSUE_3373_METADATA.localOnlyStorage).toBe(true);
    expect(ISSUE_3373_METADATA.remoteUploadEnabled).toBe(false);

    expect(TITLE_AND_INHERITANCE_DISCLAIMER).toMatch(/does NOT automatically settle/i);
    expect(TITLE_AND_INHERITANCE_DISCLAIMER).toMatch(/title or inheritance disputes/i);
    expect(PRIVACY_NOTICE).toMatch(/\[FILL OFFLINE\]/);
    expect(SCOPE_BOUNDARY_NOTICE).toMatch(/Apartment Ownership Associations/i);
  });

  it('provides verified official .gov.in/.nic.in sources and evaluates source freshness', () => {
    expect(OFFICIAL_SOURCES.length).toBeGreaterThanOrEqual(10);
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

    const invalid = evaluateSourceFreshness('not-a-date');
    expect(invalid.valid).toBe(false);
    expect(invalid.stale).toBe(true);
  });

  it('explains nominee vs legal-heir distinction using state-specific law and separates AOAs', () => {
    expect(resolveJurisdiction('MH')).toBe(JURISDICTIONS.MAHARASHTRA);
    expect(resolveJurisdiction('Delhi')).toBe(JURISDICTIONS.DELHI);
    expect(resolveJurisdiction('West Bengal')).toBe(JURISDICTIONS.WEST_BENGAL);
    expect(resolveJurisdiction('Karnataka')).toBe(JURISDICTIONS.KARNATAKA);
    expect(resolveJurisdiction('Multi-State')).toBe(JURISDICTIONS.MULTI_STATE);
    expect(resolveJurisdiction('AOA Condominium')).toBe(JURISDICTIONS.APARTMENT_OWNERSHIP_AOA);
    expect(resolveJurisdiction('Gujarat')).toBe(JURISDICTIONS.OTHER_STATE);

    const mh = getNomineeVsLegalHeirExplainer('Maharashtra');
    expect(mh.profile.statute).toMatch(/154B-13/);
    expect(mh.profile.provisionalMembershipApplicable).toBe(true);
    expect(mh.membershipTransferSettlesTitleOrInheritance).toBe(false);
    expect(mh.comparisonMatrix).toEqual(NOMINEE_VS_LEGAL_HEIR_MATRIX);
    expect(mh.officialForms.some((f) => f.officialUrl === 'https://mahasahakar.maharashtra.gov.in')).toBe(true);

    const wb = getNomineeVsLegalHeirExplainer('West Bengal');
    expect(wb.profile.statute).toMatch(/2006/);
    expect(wb.profile.nomineeVsHeirRule).toMatch(/Indrani Wahi/i);
    expect(wb.profile.nomineeVsHeirRule).toMatch(/Civil Court/i);

    const dl = getNomineeVsLegalHeirExplainer('Delhi');
    expect(dl.profile.statute).toMatch(/Delhi Co-operative Societies Act, 2003/i);

    const ka = getNomineeVsLegalHeirExplainer('Karnataka');
    expect(ka.profile.statute).toMatch(/Karnataka Co-operative Societies Act, 1959/i);

    const mscs = getNomineeVsLegalHeirExplainer('Multi-State');
    expect(mscs.profile.competentRegistrar).toMatch(/Central Registrar/i);
    expect(mscs.profile.officialPortalUrl).toBe('https://crcs.gov.in');

    const aoa = getNomineeVsLegalHeirExplainer('Apartment Ownership Association');
    expect(aoa.profile.competentRegistrar).toMatch(/NOT Cooperative RCS/i);
  });

  it('builds Society-level and Registrar-level document checklists tailored to scenario', () => {
    const validNom = getDocumentChecklists({
      jurisdiction: 'Maharashtra',
      scenario: TRANSMISSION_SCENARIOS.VALID_NOMINATION,
    });
    expect(validNom.societyChecklist.some((item) => item.id === 'soc-nomination-register-verify')).toBe(true);
    expect(validNom.societyChecklist.some((item) => item.id === 'soc-succession-or-coheir-noc')).toBe(false);
    expect(validNom.registrarChecklist).toEqual(REGISTRAR_ESCALATION_CHECKLIST);
    expect(validNom.titleAndInheritanceDisclaimer).toBe(TITLE_AND_INHERITANCE_DISCLAIMER);

    const intestate = getDocumentChecklists({
      jurisdiction: 'Delhi',
      scenario: TRANSMISSION_SCENARIOS.NO_NOMINATION_INTESTATE,
    });
    expect(intestate.societyChecklist.some((item) => item.id === 'soc-succession-or-coheir-noc')).toBe(true);
    expect(intestate.societyChecklist.some((item) => item.id === 'soc-nomination-register-verify')).toBe(false);
    expect(intestate.applicableForms.some((f) => f.officialUrl === 'https://rcs.delhi.gov.in')).toBe(true);

    expect(SOCIETY_DOCUMENT_CHECKLIST.length).toBeGreaterThanOrEqual(7);
    expect(REGISTRAR_ESCALATION_CHECKLIST.length).toBeGreaterThanOrEqual(5);
    expect(OFFICIAL_FORM_LINKS.every((f) => /^https:\/\/[a-z0-9.-]+\.(gov|nic)\.in/i.test(f.officialUrl))).toBe(true);
  });

  it('evaluates family scenarios and routes disputes to RCS/Cooperative Court vs Civil/Probate Court', () => {
    const contested = evaluateNominationTransferScenario({
      jurisdiction: 'Maharashtra',
      hasValidNomination: true,
      coHeirsDisputeInheritance: true,
      societyRefusingOrDelaying: true,
      societyDemandingIllegalPremium: true,
    });

    expect(contested.scenario).toBe(TRANSMISSION_SCENARIOS.CONTESTED_HEIR_DISPUTE);
    expect(contested.provisionalMembershipApplicable).toBe(true);
    expect(contested.membershipTransferSettlesTitleOrInheritance).toBe(false);
    expect(contested.nomineeIsAbsoluteOwner).toBe(false);
    expect(contested.recommendedRoutes.some((r) => r.id === 'route-society-delay-or-refusal')).toBe(true);
    expect(contested.recommendedRoutes.some((r) => r.id === 'route-civil-succession-title')).toBe(true);
    expect(contested.guidanceNotes.some((n) => /154B-13/i.test(n) || /Civil\/Probate Court/i.test(n))).toBe(true);
    expect(contested.guidanceNotes.some((n) => /illegal|nominal charges/i.test(n))).toBe(true);

    const aoaScenario = evaluateNominationTransferScenario({
      jurisdiction: 'aoa',
      hasValidNomination: false,
    });
    expect(aoaScenario.recommendedRoutes[0].routeId).toBe('aoa-non-cooperative-boundary');

    expect(DISPUTE_RESOLUTION_ROUTES.find((r) => r.id === 'route-civil-succession-title')?.settlesTitleOrInheritance).toBe(
      true
    );
    expect(DISPUTE_RESOLUTION_ROUTES.find((r) => r.id === 'route-society-delay-or-refusal')?.settlesTitleOrInheritance).toBe(
      false
    );
  });

  it('enforces PII protection, local-only checklist storage, and XSS-safe printable HTML', () => {
    expect(containsSensitivePII('Aadhaar 1234 5678 9012')).toBe(true);
    expect(containsSensitivePII('PAN ABCDE1234F')).toBe(true);
    expect(containsSensitivePII('IFSC HDFC0001234')).toBe(true);
    expect(containsSensitivePII('Call 9876543210')).toBe(true);
    expect(containsSensitivePII('user@example.com')).toBe(true);
    expect(containsSensitivePII('Submitted Appendix-15 with inward receipt')).toBe(false);

    expect(redactSensitiveText('PAN ABCDE1234F and 9876543210')).toBe('PAN [REDACTED-PAN] and [REDACTED-PHONE]');
    expect(() => assertNoProhibitedPiiKeys({ aadhaarNumber: '1234' })).toThrow(/Prohibited PII/);
    expect(() => evaluateNominationTransferScenario({ pan: 'ABCDE1234F' })).toThrow(/Prohibited PII/);

    const storage = createMemoryStorage();
    let tracker = createLocalTransferTracker(
      {
        jurisdiction: 'Delhi',
        scenario: TRANSMISSION_SCENARIOS.VALID_NOMINATION,
        societyLabel: 'Sunrise CGHS Ltd. <script>alert(1)</script>',
      },
      storage
    );

    expect(tracker.localOnly).toBe(true);
    expect(tracker.remoteUploadEnabled).toBe(false);
    expect(readSavedTransferTracker(storage)?.societyLabel).toContain('Sunrise CGHS Ltd.');

    tracker = toggleTransferChecklistItem(tracker, 'soc-death-certificate', true, storage);
    expect(tracker.itemStates['soc-death-certificate']).toBe(true);
    expect(() => toggleTransferChecklistItem(tracker, 'non-existent-item', true, storage)).toThrow(
      /Unknown checklist item/
    );

    tracker = addTransferStatusNote(
      tracker,
      {
        status: TRACKER_STATUSES.SUBMITTED_TO_SOCIETY,
        noteText: 'Submitted packet to Secretary with inward receipt #12.',
      },
      storage
    );
    expect(tracker.notes.length).toBe(1);
    expect(() =>
      addTransferStatusNote(tracker, { noteText: 'Contact 9876543210 for update' }, storage)
    ).toThrow(/sensitive PII/i);

    const html = buildPrintableTransferSummaryHtml(tracker);
    expect(html).not.toContain('<script>alert(1)</script>');
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(html).toContain('[FILL OFFLINE]');
    expect(html).toContain('does NOT automatically settle');
    expect(html).toContain('[DONE]');

    clearSavedTransferTracker(storage);
    expect(readSavedTransferTracker(storage)).toBeNull();
  });

  it('caps status notes at MAX_STATUS_NOTES and returns a complete guide overview', () => {
    const storage = createMemoryStorage();
    let tracker = createLocalTransferTracker({ jurisdiction: 'Karnataka' }, storage);
    for (let i = 0; i < MAX_STATUS_NOTES; i += 1) {
      tracker = addTransferStatusNote(tracker, { noteText: `Follow-up log ${i + 1}` }, storage);
    }
    expect(tracker.notes.length).toBe(MAX_STATUS_NOTES);
    expect(() => addTransferStatusNote(tracker, { noteText: 'One too many' }, storage)).toThrow(
      /Maximum limit/
    );

    const overview = getNominationTransferGuideOverview('West Bengal');
    expect(overview.metadata.issueNumber).toBe(3373);
    expect(overview.explainer.jurisdiction).toBe(JURISDICTIONS.WEST_BENGAL);
    expect(Object.keys(overview.stateProfiles)).toHaveLength(Object.keys(STATE_LEGAL_PROFILES).length);
    expect(overview.disputeResolutionRoutes).toEqual(DISPUTE_RESOLUTION_ROUTES);
  });
});
