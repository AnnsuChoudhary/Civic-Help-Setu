import { describe, it, expect } from 'vitest';
import {
  ISSUE_3277_METADATA,
  NO_NOMINATION_INDEMNITY_THRESHOLD_INR,
  NO_LEGAL_EVIDENCE_WAITING_MONTHS,
  LOCAL_NOTES_STORAGE_KEY,
  HOLDING_MODES,
  CLAIM_PATHS,
  POSTAL_TOPIC_CATEGORIES,
  INSTRUMENT_CODES,
  POSTAL_SAVINGS_INSTRUMENTS,
  containsSensitivePII,
  redactSensitiveText,
  assertNoProhibitedPiiKeys,
  evaluateSourceFreshness,
  classifyPostalQuery,
  resolveClaimPath,
  getOfficialFormsForPath,
  getDocumentRequirements,
  discoverPostOfficeContacts,
  buildPrintableVisitChecklist,
  readSavedClaimNotes,
  saveClaimNotes,
  clearSavedClaimNotes,
  prepareDeceasedSavingsClaimPacket,
} from './issue3277PostOfficeSavingsDeceasedClaimService.js';

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem(key) {
      return store.has(key) ? store.get(key) : null;
    },
    setItem(key, value) {
      store.set(key, String(value));
    },
    removeItem(key) {
      store.delete(key);
    },
  };
}

describe('issue3277PostOfficeSavingsDeceasedClaimService', () => {
  it('exposes accurate metadata and covers all 10 major Post Office savings instruments', () => {
    expect(ISSUE_3277_METADATA.issueNumber).toBe(3277);
    expect(ISSUE_3277_METADATA.localOnlyStorage).toBe(true);
    expect(ISSUE_3277_METADATA.remoteUploadEnabled).toBe(false);
    expect(ISSUE_3277_METADATA.coversDeliveryCompensationClaims).toBe(false);
    expect(NO_NOMINATION_INDEMNITY_THRESHOLD_INR).toBe(500000);
    expect(NO_LEGAL_EVIDENCE_WAITING_MONTHS).toBe(6);

    for (const code of Object.values(INSTRUMENT_CODES)) {
      expect(POSTAL_SAVINGS_INSTRUMENTS[code]).toBeDefined();
      expect(POSTAL_SAVINGS_INSTRUMENTS[code].code).toBe(code);
    }
  });

  it('resolves nominee pathway for matured NSC without requiring a succession certificate', () => {
    const result = resolveClaimPath({
      instrumentCode: INSTRUMENT_CODES.NSC,
      holdingMode: HOLDING_MODES.SINGLE,
      hasRegisteredNominee: true,
      nomineeAlive: true,
      isMatured: true,
      estimatedTotalClaimInr: 750000,
    });

    expect(result.claimPath).toBe(CLAIM_PATHS.NOMINEE);
    expect(result.legalEvidenceRequired).toBe(false);
    expect(result.sixMonthWaitingRuleApplies).toBe(false);
    expect(result.noOfficialProcessingFee).toBe(true);
  });

  it('resolves legal-heir indemnity pathway (Form-11/13/14/15) up to Rs. 5,00,000 when no nominee exists', () => {
    const result = resolveClaimPath({
      instrumentCode: INSTRUMENT_CODES.TD,
      holdingMode: HOLDING_MODES.SINGLE,
      hasRegisteredNominee: false,
      isMatured: true,
      estimatedTotalClaimInr: 500000,
    });

    expect(result.claimPath).toBe(CLAIM_PATHS.LEGAL_HEIR_INDEMNITY);
    expect(result.legalEvidenceRequired).toBe(false);
    expect(result.sixMonthWaitingRuleApplies).toBe(true);
    expect(result.waitingMonthsIfNoLegalEvidence).toBe(6);

    const forms = getOfficialFormsForPath(result.claimPath, INSTRUMENT_CODES.TD);
    const codes = forms.forms.map((f) => f.formCode);
    expect(codes).toContain('Form-11');
    expect(codes).toContain('Form-13');
    expect(codes).toContain('Form-14');
    expect(codes).toContain('Form-15');
  });

  it('requires court Succession Certificate / Probate / Letter of Administration above Rs. 5,00,000 without living nominee', () => {
    const result = resolveClaimPath({
      instrumentCode: INSTRUMENT_CODES.KVP,
      holdingMode: HOLDING_MODES.SINGLE,
      hasRegisteredNominee: false,
      isMatured: true,
      estimatedTotalClaimInr: 500001,
    });

    expect(result.claimPath).toBe(CLAIM_PATHS.LEGAL_HEIR_SUCCESSION_REQUIRED);
    expect(result.legalEvidenceRequired).toBe(true);

    const docs = getDocumentRequirements({
      claimPath: result.claimPath,
      instrumentCode: INSTRUMENT_CODES.KVP,
      isMatured: true,
    });
    expect(docs.pathSpecific.some((d) => d.includes('Succession Certificate'))).toBe(true);
  });

  it('handles predeceased nominee and instrument-specific Joint B, SCSS spouse, PPF, and SSA guardian rules', () => {
    const predeceased = resolveClaimPath({
      instrumentCode: INSTRUMENT_CODES.POSA,
      hasRegisteredNominee: true,
      nomineeAlive: false,
      estimatedTotalClaimInr: 180000,
    });
    expect(predeceased.claimPath).toBe(CLAIM_PATHS.NOMINEE_PREDECEASED);
    expect(predeceased.nextSteps.some((s) => s.includes('predeceased nominee'))).toBe(true);

    const jointB = resolveClaimPath({
      instrumentCode: INSTRUMENT_CODES.MIS,
      holdingMode: HOLDING_MODES.JOINT_B_EITHER_OR_SURVIVOR,
      hasLivingJointHolder: true,
      isMatured: true,
    });
    expect(jointB.claimPath).toBe(CLAIM_PATHS.SURVIVING_JOINT_HOLDER);

    const scssSpouse = resolveClaimPath({
      instrumentCode: INSTRUMENT_CODES.SCSS,
      holdingMode: HOLDING_MODES.SINGLE,
      hasRegisteredNominee: true,
      nomineeAlive: true,
      survivingSpouseEligibleForScss: true,
    });
    expect(scssSpouse.claimPath).toBe(CLAIM_PATHS.SURVIVING_SPOUSE_SCSS_CONTINUATION);

    const ssaGuardianDeath = resolveClaimPath({
      instrumentCode: INSTRUMENT_CODES.SSA,
      guardianDeceasedOnlyForSsa: true,
    });
    expect(ssaGuardianDeath.claimPath).toBe(CLAIM_PATHS.GUARDIAN_SUBSTITUTION_SSA);

    const ppfForms = getOfficialFormsForPath(CLAIM_PATHS.NOMINEE, INSTRUMENT_CODES.PPF);
    expect(ppfForms.forms.some((f) => f.formCode.startsWith('Form G'))).toBe(true);

    const nscForms = getOfficialFormsForPath(CLAIM_PATHS.NOMINEE, INSTRUMENT_CODES.NSC);
    expect(nscForms.forms.some((f) => f.formCode.startsWith('Form G'))).toBe(false);
  });

  it('discovers official India Post & NSI contacts, validates 6-digit PIN codes, and checks source freshness', () => {
    const validContacts = discoverPostOfficeContacts({
      pinCode: '226001',
      claimAmountInr: 650000,
      hasNominee: false,
      referenceDate: '2026-12-16',
    });

    expect(validContacts.pinCodeFormatValid).toBe(true);
    expect(validContacts.sanctioningAuthorityHint).toContain('Divisional Superintendent');
    expect(validContacts.verifiedSources.some((s) => s.url === 'https://www.indiapost.gov.in')).toBe(true);
    expect(validContacts.verifiedSources.some((s) => s.url === 'https://www.nsiindia.gov.in')).toBe(true);
    expect(validContacts.verifiedSources.every((s) => s.freshness.isFresh)).toBe(true);

    const invalidPin = discoverPostOfficeContacts({ pinCode: '01234' });
    expect(invalidPin.pinCodeFormatValid).toBe(false);

    expect(evaluateSourceFreshness('2026-01-01', '2026-12-16').isFresh).toBe(false);
  });

  it('builds a printable visit checklist with escaped HTML and plain-text output', () => {
    const checklist = buildPrintableVisitChecklist({
      instrumentCode: INSTRUMENT_CODES.MSSC,
      hasRegisteredNominee: false,
      estimatedTotalClaimInr: 200000,
      isMatured: true,
      checkedItemIds: ['verify-home-branch', 'pack-death-certificate'],
      customItems: ['Bring <script>alert(1)</script> death certificate copy'],
      visitNotes: 'Ask counter clerk about SB-7A pairing. Call 9876543210.',
      homeBranchLabel: 'GPO Lucknow <SO>',
    });

    expect(checklist.completedCount).toBe(2);
    expect(checklist.items.some((i) => i.id === 'prepare-stamp-paper-indemnity')).toBe(true);
    expect(checklist.sanitizedVisitNotes).toContain('[REDACTED-PHONE]');
    expect(checklist.printableText).toContain('INDIA POST SAVINGS DECEASED-CLAIM & MATURITY VISIT CHECKLIST');
    expect(checklist.printableText).toContain('[FILL OFFLINE ON PAPER - DO NOT ENTER ONLINE]');
    expect(checklist.printableHtml).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(checklist.printableHtml).not.toContain('<script>alert(1)</script>');
  });

  it('persists locally saved notes safely with optimistic concurrency and PII protections', () => {
    const storage = createMemoryStorage();
    const initial = readSavedClaimNotes('case-nsc', storage);
    expect(initial.rev).toBe(0);
    expect(initial.localOnly).toBe(true);

    expect(() =>
      saveClaimNotes('case-nsc', { aadhaarNumber: '123456789012' }, 0, storage),
    ).toThrow(/Prohibited sensitive PII/);

    const saved = saveClaimNotes(
      'case-nsc',
      {
        instrumentCode: INSTRUMENT_CODES.NSC,
        checkedItemIds: ['verify-home-branch'],
        visitNotes: 'Need stamp paper; ignore old account 123456789012 and ABCDE1234F',
        homeBranchLabel: 'Aliganj SO',
      },
      0,
      storage,
    );

    expect(saved.ok).toBe(true);
    expect(saved.redactedAnySensitiveInput).toBe(true);
    expect(saved.state.rev).toBe(1);
    expect(saved.state.visitNotes).toContain('[REDACTED-ACCOUNT-NO]');
    expect(saved.state.visitNotes).toContain('[REDACTED-PAN]');
    expect(storage.getItem(LOCAL_NOTES_STORAGE_KEY)).toBeTruthy();

    const conflict = saveClaimNotes('case-nsc', { visitNotes: 'stale edit' }, 0, storage);
    expect(conflict.ok).toBe(false);
    expect(conflict.reason).toBe('conflict');

    const cleared = clearSavedClaimNotes('case-nsc', storage);
    expect(cleared.ok).toBe(true);
    expect(readSavedClaimNotes('case-nsc', storage).rev).toBe(0);
  });

  it('detects and redacts sensitive PII helpers reliably', () => {
    expect(containsSensitivePII('PAN ABCDE1234F')).toBe(true);
    expect(containsSensitivePII('Verify Form-11 at GPO')).toBe(false);
    expect(redactSensitiveText('Email test@example.com').redactedText).toBe('Email [REDACTED-EMAIL]');
    expect(() => assertNoProhibitedPiiKeys({ pan: 'ABCDE1234F' })).toThrow();
    expect(assertNoProhibitedPiiKeys({ visitNotes: 'Carry passbook' }).safe).toBe(true);
  });

  it('strictly separates Post Office savings deceased claims from India Post delivery compensation', () => {
    const savings = classifyPostalQuery('How to claim matured NSC after father death using Form 11?');
    expect(savings.category).toBe(POSTAL_TOPIC_CATEGORIES.POSTAL_SAVINGS_DECEASED_CLAIM);
    expect(savings.isPostalSavingsClaim).toBe(true);
    expect(savings.isDeliveryCompensationTopic).toBe(false);

    const delivery = classifyPostalQuery('Speed post parcel lost in transit, how to claim delivery compensation?');
    expect(delivery.category).toBe(POSTAL_TOPIC_CATEGORIES.INDIA_POST_DELIVERY_COMPENSATION);
    expect(delivery.isDeliveryCompensationTopic).toBe(true);
    expect(delivery.recommendedAction).toContain('Do NOT use GSPR Form-11');

    const mixed = classifyPostalQuery('Need compensation for lost speed post parcel and deceased MIS passbook claim');
    expect(mixed.category).toBe(POSTAL_TOPIC_CATEGORIES.MIXED_SAVINGS_AND_DELIVERY);
  });

  it('builds a full end-to-end preparation packet via prepareDeceasedSavingsClaimPacket', () => {
    const packet = prepareDeceasedSavingsClaimPacket({
      instrumentCode: INSTRUMENT_CODES.PPF,
      holdingMode: HOLDING_MODES.SINGLE,
      hasRegisteredNominee: false,
      isMatured: true,
      estimatedTotalClaimInr: 450000,
      pinCode: '110001',
      visitNotes: 'Visited counter 2 for Form-11 verification',
    });

    expect(packet.metadata.issueNumber).toBe(3277);
    expect(packet.pathResolution.claimPath).toBe(CLAIM_PATHS.LEGAL_HEIR_INDEMNITY);
    expect(packet.officialForms.forms.some((f) => f.formCode === 'Form-15')).toBe(true);
    expect(packet.contacts.pinCodeFormatValid).toBe(true);
    expect(packet.visitChecklist.printableText).toContain('Public Provident Fund');
    expect(packet.boundaryComparison.indiaPostDeliveryCompensation.category).toBe(
      POSTAL_TOPIC_CATEGORIES.INDIA_POST_DELIVERY_COMPENSATION,
    );
  });
});
