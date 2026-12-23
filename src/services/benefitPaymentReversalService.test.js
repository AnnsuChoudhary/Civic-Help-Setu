import { describe, it, expect } from 'vitest';
import {
  AUTHORITY_LEVELS,
  BINDING_NATURE,
  OFFICIAL_SOURCES,
  RESPONSIBLE_AUTHORITIES,
  SCHEMA_VERSION,
  SOURCE_REVIEW_STATES,
  buildStructuredSummaryDraft,
  createDefaultFilters,
  createSourceGovernanceEngine,
  evaluateSourceFreshness,
  exportChecklistBundle,
  hasForbiddenReversalPII,
  isValidIsoDate,
  migrateBenefitReversalState,
  prepareSummarySharePayload,
  projectPublicSources,
  rollbackBenefitReversalState,
  searchAndFilterReversalItems,
  validateAndPrepareEvidenceFile,
  validateAuthorityMapping,
  validateOfficialUrl,
  validateReversalIntake,
  validateSourceRecord,
} from './benefitPaymentReversalService.js';
import {
  CONFLICTING_RECORDS_FIXTURE,
  INCOMPLETE_DATA_FIXTURES,
  INVALID_UPLOAD_FIXTURES,
  SAMPLE_MIGRATION_V0_STATE,
  STALE_SOURCE_FIXTURE,
  UNVERIFIED_SUBMISSION_FIXTURE,
} from '../features/4352-benefit-payment-reversal/__fixtures__/benefitReversalFixtures.js';

describe('benefitPaymentReversalService (#4352)', () => {
  it('covers all 5 authority levels across Central, State, District, Municipal, and Institutional bodies', () => {
    const levels = new Set(RESPONSIBLE_AUTHORITIES.map((a) => a.level));
    for (const lvl of AUTHORITY_LEVELS) {
      expect(levels.has(lvl.id)).toBe(true);
    }
    expect(validateAuthorityMapping('central', 'auth-central-pfms').valid).toBe(true);
    expect(validateAuthorityMapping('central', 'auth-state-mh-dbt').valid).toBe(false);
    expect(validateAuthorityMapping('unknown_level').valid).toBe(false);
  });

  it('validates ISO dates, official HTTPS URLs, and rejects shorteners/HTTP/unofficial domains', () => {
    expect(isValidIsoDate('2026-02-29')).toBe(false);
    expect(isValidIsoDate('2026-12-23')).toBe(true);

    expect(validateOfficialUrl('https://pfms.nic.in/path').valid).toBe(true);
    expect(validateOfficialUrl('https://www.npci.org.in').valid).toBe(true);
    expect(validateOfficialUrl('http://pfms.nic.in').valid).toBe(false);
    expect(validateOfficialUrl('https://bit.ly/fake').valid).toBe(false);
    expect(validateOfficialUrl('https://127.0.0.1/test').valid).toBe(false);
    expect(validateOfficialUrl('https://example.com/dbt').valid).toBe(false);
  });

  it('flags stale sources, conflicting records, and incomplete source fields explicitly', () => {
    const staleEval = evaluateSourceFreshness(STALE_SOURCE_FIXTURE, '2026-12-23');
    expect(staleEval.isStale).toBe(true);
    expect(staleEval.needsCautionBanner).toBe(true);

    const conflictEval = evaluateSourceFreshness(CONFLICTING_RECORDS_FIXTURE[1], '2026-12-23');
    expect(conflictEval.hasConflicts).toBe(true);
    expect(conflictEval.hasMissingFields).toBe(true);

    const incompleteValidation = validateSourceRecord(INCOMPLETE_DATA_FIXTURES.incompleteSource);
    expect(incompleteValidation.valid).toBe(false);
    expect(incompleteValidation.missingFields).toEqual(
      expect.arrayContaining(['authority', 'jurisdiction', 'url', 'issueDate'])
    );
  });

  it('rejects forbidden PII and banking secrets in intake and text checks', () => {
    expect(hasForbiddenReversalPII({ aadhaar: '1234 5678 9012' })).toBe(true);
    expect(hasForbiddenReversalPII('Call 9876543210 or OTP: 445566')).toBe(true);
    expect(hasForbiddenReversalPII('PAN ABCDE1234F')).toBe(true);
    expect(hasForbiddenReversalPII('Account 123456789012')).toBe(true);

    const badIntake = validateReversalIntake({
      schemeCategory: 'all_dbt',
      failureMode: 'aadhaar_mapper_inactive',
      maskedAccountSuffix: '123456789012',
    });
    expect(badIntake.ok).toBe(false);

    const goodIntake = validateReversalIntake({
      schemeCategory: 'social_pension_nsap',
      failureMode: 'aadhaar_mapper_inactive',
      jurisdiction: 'Maharashtra',
      failureDate: '2026-11-15',
      maskedAccountSuffix: '1234',
      maskedReference: 'PFMS-2026-XXXX-108',
    });
    expect(goodIntake.ok).toBe(true);
    expect(goodIntake.normalized.maskedAccountSuffix).toBe('••••1234');
  });

  it('searches, filters across dimensions, explains ordering transparently, and resets cleanly', () => {
    const res = searchAndFilterReversalItems({
      failureMode: 'aadhaar_mapper_inactive',
      jurisdiction: 'Maharashtra',
      sortBy: 'binding_first',
    });
    expect(res.totalCount).toBeGreaterThan(0);
    expect(res.results[0].orderingReason).toContain('binding');
    expect(res.results[0].item.bindingNature).toBe(BINDING_NATURE.BINDING_REQUIREMENT);

    const empty = searchAndFilterReversalItems({ query: 'nonexistent_xyz_token_999' });
    expect(empty.totalCount).toBe(0);

    const defaults = createDefaultFilters();
    expect(defaults.query).toBe('');
    expect(defaults.onlyFresh).toBe(false);
  });

  it('enforces pre-upload disclosure and rejects unsafe, corrupt, encrypted, or duplicate files', async () => {
    const noDisclosure = await validateAndPrepareEvidenceFile({
      name: 'ok.png',
      type: 'image/png',
      bytes: new Uint8Array([0x89, 0x50, 0x4e, 0x47]),
      disclosureAccepted: false,
    });
    expect(noDisclosure.ok).toBe(false);
    expect(noDisclosure.error.code).toBe('disclosure_required');

    for (const bad of Object.values(INVALID_UPLOAD_FIXTURES)) {
      const res = await validateAndPrepareEvidenceFile({
        ...bad,
        disclosureAccepted: true,
      });
      expect(res.ok).toBe(false);
    }

    // Valid minimal PDF with /Info dictionary and without active scripts or encryption
    const cleanPdf = new TextEncoder().encode(
      '%PDF-1.4\n1 0 obj << /Title (Secret Title) >> endobj\ntrailer << /Info 1 0 R >>\n%%EOF'
    );
    const validRes = await validateAndPrepareEvidenceFile({
      name: 'pfms-status.pdf',
      type: 'application/pdf',
      bytes: cleanPdf,
      disclosureAccepted: true,
    });
    expect(validRes.ok).toBe(true);
    expect(validRes.attachment.metadata.removed).toContain('document_info');
  });

  it('runs source-review queue transitions, duplicate prevention, appeals, public sanitization, and audit log', () => {
    const engine = createSourceGovernanceEngine({
      initialSources: OFFICIAL_SOURCES,
      now: () => '2026-12-23T09:00:00.000Z',
    });

    // Duplicate source ingestion blocked
    expect(() =>
      engine.ingestSource({ id: 'admin-1', role: 'admin' }, OFFICIAL_SOURCES[0])
    ).toThrow(/Duplicate source/i);

    // Citizen submission tagged unverified + duplicate blocked
    const subRes = engine.submitFlagOrCorrection(UNVERIFIED_SUBMISSION_FIXTURE, { id: 'cit-1', role: 'citizen' });
    expect(subRes.submission.bindingNature).toBe(BINDING_NATURE.UNVERIFIED_SUBMISSION);
    expect(subRes.submission.reviewStatus).toBe(SOURCE_REVIEW_STATES.AWAITING_VERIFICATION);

    expect(() =>
      engine.submitFlagOrCorrection(UNVERIFIED_SUBMISSION_FIXTURE, { id: 'cit-1', role: 'citizen' })
    ).toThrow(/already been recorded/i);

    // Non-reviewer cannot moderate
    expect(() =>
      engine.moderateItem(
        { id: 'cit-1', role: 'citizen' },
        { targetKind: 'submission', targetId: subRes.submission.id, decision: SOURCE_REVIEW_STATES.REJECTED, reason: 'No basis' }
      )
    ).toThrow(/authorization is required/i);

    // Reviewer rejects, then citizen appeals back to awaiting_verification, then reviewer approves
    const rej = engine.moderateItem(
      { id: 'rev-1', role: 'reviewer' },
      { targetKind: 'submission', targetId: subRes.submission.id, decision: SOURCE_REVIEW_STATES.REJECTED, reason: 'Missing official circular URL' }
    );
    expect(rej.item.reviewStatus).toBe(SOURCE_REVIEW_STATES.REJECTED);

    const appeal = engine.appealModeration(
      { id: 'cit-1', role: 'citizen' },
      { targetKind: 'submission', targetId: subRes.submission.id, reason: 'Attached valid Maharashtra DBT circular reference' }
    );
    expect(appeal.item.reviewStatus).toBe(SOURCE_REVIEW_STATES.AWAITING_VERIFICATION);

    const app = engine.moderateItem(
      { id: 'rev-1', role: 'admin' },
      { targetKind: 'submission', targetId: subRes.submission.id, decision: SOURCE_REVIEW_STATES.APPROVED, reason: 'Verified against official MahaDBT FAQ' }
    );
    expect(app.item.reviewStatus).toBe(SOURCE_REVIEW_STATES.APPROVED);

    const audit = engine.getAuditLog({ id: 'rev-1', role: 'admin' });
    expect(audit.length).toBe(4);
    expect(audit[1].prevHash).toBe(audit[0].entryHash);

    // Rejected sources excluded from public projection
    engine.moderateItem(
      { id: 'rev-1', role: 'admin' },
      { targetKind: 'source', targetId: 'src-ulb-dbt-unverified-note', decision: SOURCE_REVIEW_STATES.REJECTED, reason: 'Unverified note retired/rejected' }
    );
    const pub = projectPublicSources(engine.listQueue({ id: 'rev-1', role: 'admin' }).sources);
    expect(pub.some((s) => s.id === 'src-ulb-dbt-unverified-note')).toBe(false);
  });

  it('requires user review before copy/share and preserves citations in registration-free exports', () => {
    const draft = buildStructuredSummaryDraft({
      intake: {
        schemeCategory: 'agriculture_pmkisan',
        failureMode: 'aadhaar_mapper_inactive',
        jurisdiction: 'Maharashtra',
        failureDate: '2026-12-01',
        maskedAccountSuffix: '••••4321',
        maskedReference: 'PFMS-2026-XXXX-4321',
      },
      checkedItemIds: ['chk-portal-payment-extract', 'chk-npci-mapper-consent'],
    });

    const blocked = prepareSummarySharePayload({
      summaryText: draft.text,
      reviewedByUser: false,
      citedSources: draft.citedSources,
    });
    expect(blocked.ok).toBe(false);
    expect(blocked.code).toBe('REVIEW_REQUIRED');

    const allowed = prepareSummarySharePayload({
      summaryText: draft.text,
      reviewedByUser: true,
      citedSources: draft.citedSources,
    });
    expect(allowed.ok).toBe(true);
    expect(allowed.text).toContain('Official Sources & Verification Dates:');

    const mdExport = exportChecklistBundle({
      format: 'markdown',
      intake: { schemeCategory: 'all_dbt', failureMode: 'aadhaar_mapper_inactive', jurisdiction: 'All India' },
      checkedItemIds: ['chk-portal-payment-extract'],
    });
    expect(mdExport.content).toContain('Last Checked:');
    expect(mdExport.content).toContain('https://pfms.nic.in');

    const jsonExport = JSON.parse(
      exportChecklistBundle({
        format: 'json',
        intake: { schemeCategory: 'all_dbt', failureMode: 'aadhaar_mapper_inactive', jurisdiction: 'All India' },
        checkedItemIds: ['chk-portal-payment-extract'],
      }).content
    );
    expect(jsonExport.schemaVersion).toBe(SCHEMA_VERSION);
    expect(jsonExport.officialSources.length).toBeGreaterThan(0);
  });

  it('migrates legacy v0 state to v1 and safely rolls back to v0 snapshot', () => {
    const v1 = migrateBenefitReversalState(SAMPLE_MIGRATION_V0_STATE);
    expect(v1.schemaVersion).toBe(SCHEMA_VERSION);
    expect(v1.migratedFrom).toBe('benefit-payment-reversal/v0');
    expect(v1.intake.jurisdiction).toBe('Maharashtra');
    expect(v1.checkedItemIds).toEqual(['chk-portal-payment-extract', 'chk-npci-mapper-consent']);

    const rolledBack = rollbackBenefitReversalState(v1);
    expect(rolledBack.schemaVersion).toBe('benefit-payment-reversal/v0');
    expect(rolledBack.checkedIds).toEqual(['chk-portal-payment-extract', 'chk-npci-mapper-consent']);
    expect(rolledBack.maskedRef).toBe('PFMS-2026-XXXX-108');
  });
});
