import { describe, expect, it } from 'vitest';
import {
  JURISDICTIONS,
  OFFICIAL_SOURCES,
  SOURCE_STATUS,
  evaluateSourceFreshness,
  resolveRouting,
} from './complaintEvidenceVaultCatalog.js';
import {
  addComplaintCase,
  addEvidenceItem,
  addFollowUp,
  buildSafeExport,
  cancelEvidenceDeletion,
  createEmptyVaultState,
  createReviewGrant,
  deleteComplaintCase,
  deleteFollowUp,
  detectSensitiveData,
  fingerprintFileBytes,
  grantConsent,
  purgeEvidenceNow,
  readEvidenceWithGrant,
  requestEvidenceDeletion,
  revokeReviewGrant,
  runRetentionSweep,
  scrubSensitiveText,
  toggleChecklistItem,
  toggleLegalHold,
  verifyVaultAuditLog,
  withdrawConsent,
} from './complaintEvidenceVaultEngine.js';
import {
  VAULT_STORAGE_KEY,
  clearVaultScope,
  loadVaultState,
  saveVaultState,
} from './complaintEvidenceVaultStorage.js';

function createMemoryStorage({ throwOnSet = false, throwOnGet = false } = {}) {
  const map = new Map();
  return {
    getItem(key) {
      if (throwOnGet) throw new Error('storage read blocked');
      return map.has(key) ? map.get(key) : null;
    },
    setItem(key, value) {
      if (throwOnSet) throw new Error('quota exceeded');
      map.set(key, String(value));
    },
    removeItem(key) {
      map.delete(key);
    },
    _dump: () => Object.fromEntries(map.entries()),
  };
}

const BASE_NOW = Date.parse('2026-12-28T10:00:00.000Z');
const HOUR = 3600000;
const DAY = 86400000;

function consentedState(nowMs = BASE_NOW, piiAutoRedact = false) {
  const res = grantConsent(
    createEmptyVaultState(nowMs),
    { localStorage: true, piiAutoRedact, retentionEnforcement: true },
    nowMs
  );
  expect(res.ok).toBe(true);
  return res.state;
}

describe('complaintEvidenceVaultCatalog — jurisdiction routing & uncertainty', () => {
  it('links every official source to an https URL, jurisdiction, and lastVerifiedDate', () => {
    for (const source of OFFICIAL_SOURCES) {
      expect(source.officialUrl).toMatch(/^https:\/\//);
      expect(source.jurisdiction).toBeTruthy();
      expect(source.lastVerifiedDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(source.authorityName).toBeTruthy();
      expect(source.feeDisplay).toBeTruthy();
      expect(source.deadlineDisplay).toBeTruthy();
    }
  });

  it('returns state-specific sources ahead of central sources for Maharashtra and Karnataka', () => {
    const mh = resolveRouting({ jurisdiction: 'maharashtra', category: 'municipal_service' });
    expect(mh.stateSourceCount).toBeGreaterThan(0);
    expect(mh.sources[0].jurisdiction).toBe('maharashtra');
    expect(mh.sources[0].officialUrl).toContain('maharashtra.gov.in');
    expect(mh.liveStatusAvailable).toBe(false);

    const ka = resolveRouting({ jurisdiction: 'karnataka', category: 'benefit_delay' });
    expect(ka.stateSourceCount).toBeGreaterThan(0);
    expect(ka.sources[0].jurisdiction).toBe('karnataka');
    expect(ka.sources[0].officialUrl).toContain('karnataka.gov.in');
  });

  it('flags conflicting CPGRAMS guidance and unavailable DPDP/e-Jagriti details transparently', () => {
    const central = resolveRouting({ jurisdiction: 'central', category: 'municipal_service' });
    expect(central.warnings.some((w) => w.status === SOURCE_STATUS.CONFLICTING)).toBe(true);
    expect(central.warnings.some((w) => w.status === SOURCE_STATUS.UNAVAILABLE)).toBe(true);

    const consumer = resolveRouting({ jurisdiction: 'central', category: 'consumer_dispute' });
    const ejagriti = consumer.sources.find((s) => s.id === 'e_jagriti');
    expect(ejagriti?.effectiveStatus).toBe(SOURCE_STATUS.UNAVAILABLE);
    expect(ejagriti?.feeDisplay.toLowerCase()).toContain('unavailable');
  });

  it('flags expired Delhi historical circular and marks unlisted jurisdictions as missing', () => {
    const delhi = resolveRouting({ jurisdiction: 'delhi', category: 'municipal_service' });
    expect(delhi.warnings.some((w) => w.status === SOURCE_STATUS.EXPIRED)).toBe(true);

    const other = resolveRouting({ jurisdiction: 'other', category: 'utility_billing' });
    expect(other.warnings.some((w) => w.code === 'JURISDICTION_UNMAPPED')).toBe(true);
    expect(other.sources.some((s) => s.effectiveStatus === SOURCE_STATUS.MISSING)).toBe(true);
  });

  it('expires previously verified sources once reviewDueDays is exceeded', () => {
    const rti = OFFICIAL_SOURCES.find((s) => s.id === 'rti_online');
    expect(evaluateSourceFreshness(rti, '2026-12-28')).toBe(SOURCE_STATUS.VERIFIED);
    expect(evaluateSourceFreshness(rti, '2027-08-01')).toBe(SOURCE_STATUS.EXPIRED);
  });

  it('falls back safely on unknown jurisdiction or category identifiers', () => {
    const res = resolveRouting({ jurisdiction: 'atlantis', category: 'unknown_cat' });
    expect(res.jurisdiction.id).toBe(JURISDICTIONS[0].id);
    expect(res.checklist.length).toBeGreaterThan(0);
    expect(res.followUpSteps.length).toBeGreaterThan(0);
  });
});

describe('complaintEvidenceVaultEngine — consent, minimisation, validation', () => {
  it('blocks writes before opt-in consent is granted and rejects missing storage purpose', () => {
    const empty = createEmptyVaultState(BASE_NOW);
    expect(empty.consent.granted).toBe(false);

    const deniedConsent = grantConsent(empty, { localStorage: false }, BASE_NOW);
    expect(deniedConsent.ok).toBe(false);
    expect(deniedConsent.error).toBe('storage_purpose_required');

    const deniedCase = addComplaintCase(empty, {
      title: 'Streetlight outage ward 4',
      jurisdiction: 'central',
      category: 'municipal_service',
    }, BASE_NOW);
    expect(deniedCase.ok).toBe(false);
    expect(deniedCase.error).toBe('consent_required');
  });

  it('detects and blocks sensitive PII when auto-redaction is off, and masks when on', () => {
    const sStrict = consentedState(BASE_NOW, false);
    const piiSample = 'Aadhaar 1234 5678 9012 PAN ABCDE1234F phone 9876543210 test@example.com IFSC SBIN0001234 otp=654321';
    const hits = detectSensitiveData(piiSample);
    expect(hits.map((h) => h.code)).toEqual(
      expect.arrayContaining(['AADHAAR_LIKE', 'PAN_LIKE', 'PHONE_LIKE', 'EMAIL_LIKE', 'IFSC_LIKE', 'CREDENTIAL_HINT'])
    );

    const blocked = addComplaintCase(sStrict, {
      title: 'Pension delay',
      summary: 'Ref 1234 5678 9012 call 9876543210',
      jurisdiction: 'central',
      category: 'benefit_delay',
      autoRedact: false,
    }, BASE_NOW);
    expect(blocked.ok).toBe(false);
    expect(blocked.error).toBe('sensitive_data_detected');

    const masked = addComplaintCase(sStrict, {
      title: 'Pension delay',
      summary: piiSample,
      jurisdiction: 'central',
      category: 'benefit_delay',
      autoRedact: true,
    }, BASE_NOW);
    expect(masked.ok).toBe(true);
    expect(masked.caseRecord.summary).not.toContain('1234 5678 9012');
    expect(masked.caseRecord.summary).not.toContain('ABCDE1234F');
    expect(masked.caseRecord.summary).not.toContain('9876543210');
    expect(masked.caseRecord.summary).not.toContain('test@example.com');
    expect(masked.caseRecord.summary).not.toContain('SBIN0001234');
    expect(masked.caseRecord.summary).not.toContain('654321');
    expect(scrubSensitiveText(piiSample)).not.toContain('ABCDE1234F');
  });

  it('rejects invalid case fields and tracks manual-only non-live status', () => {
    const s = consentedState();
    expect(addComplaintCase(s, { title: 'Hi', jurisdiction: 'central', category: 'municipal_service' }).error).toBe('invalid_title');
    expect(addComplaintCase(s, { title: 'Valid title', jurisdiction: 'bad', category: 'municipal_service' }).error).toBe('invalid_jurisdiction');
    expect(addComplaintCase(s, { title: 'Valid title', jurisdiction: 'central', category: 'bad' }).error).toBe('invalid_category');
    expect(addComplaintCase(s, { title: 'Valid title', jurisdiction: 'central', category: 'municipal_service', filedDate: '28-12-2026' }).error).toBe('invalid_date');

    const ok = addComplaintCase(s, {
      title: 'Water leakage follow-up',
      referenceSuffix: 'XXXX-42',
      jurisdiction: 'maharashtra',
      category: 'municipal_service',
      filedDate: '2026-12-20',
      retentionDays: 30,
    }, BASE_NOW);
    expect(ok.ok).toBe(true);
    expect(ok.caseRecord.trackingMode).toBe('manual_local_only');
    expect(ok.caseRecord.statusLabel.toLowerCase()).toContain('not synced');
  });

  it('fingerprints valid files metadata-only and rejects extension/type mismatches or empty files', () => {
    const pngBytes = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x01]);
    const ok = fingerprintFileBytes(pngBytes, '../secret/photo.png');
    expect(ok.ok).toBe(true);
    expect(ok.metadata.fileName).toBe('photo.png');
    expect(ok.metadata.mimeType).toBe('image/png');
    expect(ok.metadata.sha256).toMatch(/^[a-f0-9]{64}$/);
    expect(ok.metadata.bytes).toBeUndefined();

    expect(fingerprintFileBytes(new Uint8Array(0), 'empty.txt').error).toBe('empty_file');
    expect(fingerprintFileBytes(pngBytes, 'spoof.pdf').error).toBe('extension_mismatch');
    const binaryJunk = new Uint8Array([0x00, 0x01, 0x02, 0x03]);
    expect(fingerprintFileBytes(binaryJunk, 'bad.bin').error).toBe('unsupported_file_type');
  });

  it('handles checklist toggling, follow-ups, case deletion cascade, and consent withdrawal purge', () => {
    let s = consentedState();
    const added = addComplaintCase(s, {
      title: 'Bill overcharge check',
      jurisdiction: 'karnataka',
      category: 'utility_billing',
    }, BASE_NOW);
    s = added.state;
    const caseId = added.caseRecord.id;

    const ck = toggleChecklistItem(s, 'karnataka:utility_billing', 'util_masked_ref', BASE_NOW);
    expect(ck.ok).toBe(true);
    expect(ck.checked).toBe(true);
    s = ck.state;

    const badFu = addFollowUp(s, { caseId, eventType: 'submitted', eventDate: 'bad', note: 'Submitted note' }, BASE_NOW);
    expect(badFu.error).toBe('invalid_date');

    const fu = addFollowUp(s, {
      caseId,
      eventType: 'submitted',
      eventDate: '2026-12-28',
      nextDueDate: '2027-01-12',
      note: 'Filed complaint manually on official portal.',
    }, BASE_NOW);
    expect(fu.ok).toBe(true);
    s = fu.state;

    const delFu = deleteFollowUp(s, fu.entry.id, BASE_NOW);
    expect(delFu.ok).toBe(true);
    s = delFu.state;
    expect(s.followUps).toHaveLength(0);

    const delCase = deleteComplaintCase(s, caseId, BASE_NOW);
    expect(delCase.ok).toBe(true);
    expect(delCase.state.cases).toHaveLength(0);

    const withdrawn = withdrawConsent(BASE_NOW + 1000);
    expect(withdrawn.ok).toBe(true);
    expect(withdrawn.purged).toBe(true);
    expect(withdrawn.state.consent.granted).toBe(false);
    expect(withdrawn.state.cases).toHaveLength(0);
  });
});

describe('complaintEvidenceVaultEngine — access grants, retention, holds & audit chain', () => {
  function setupWithEvidence() {
    let s = consentedState(BASE_NOW);
    const c = addComplaintCase(s, {
      title: 'Delayed RTI reply',
      jurisdiction: 'central',
      category: 'rti_access',
      retentionDays: 7,
    }, BASE_NOW);
    s = c.state;
    const ev = addEvidenceItem(s, {
      caseId: c.caseRecord.id,
      label: 'RTI filing acknowledgement',
      note: 'Kept in offline folder',
      retentionDays: 7,
    }, BASE_NOW);
    s = ev.state;
    return { state: s, caseId: c.caseRecord.id, evidenceId: ev.item.id };
  }

  it('enforces expiring, read-budgeted, and revocable review grants', () => {
    let { state: s, evidenceId } = setupWithEvidence();

    expect(createReviewGrant(s, { evidenceId, reviewerLabel: 'a@b.com', purpose: 'case_review', ttlHours: 10, maxReads: 2 }).error).toBe('sensitive_data_detected');
    expect(createReviewGrant(s, { evidenceId, reviewerLabel: 'Legal Aid', purpose: 'case_review', ttlHours: 99, maxReads: 2 }).error).toBe('invalid_ttl');
    expect(createReviewGrant(s, { evidenceId, reviewerLabel: 'Legal Aid', purpose: 'case_review', ttlHours: 24, maxReads: 20 }).error).toBe('invalid_max_reads');

    const g = createReviewGrant(s, {
      evidenceId,
      reviewerLabel: 'Legal Aid Desk',
      purpose: 'appeal',
      ttlHours: 2,
      maxReads: 2,
    }, BASE_NOW);
    expect(g.ok).toBe(true);
    s = g.state;

    const r1 = readEvidenceWithGrant(s, g.grant.id, BASE_NOW + 1000);
    expect(r1.ok).toBe(true);
    expect(r1.view.readsLeftAfter).toBe(1);
    s = r1.state;

    const r2 = readEvidenceWithGrant(s, g.grant.id, BASE_NOW + 2000);
    expect(r2.ok).toBe(true);
    expect(r2.view.readsLeftAfter).toBe(0);
    s = r2.state;

    const exhausted = readEvidenceWithGrant(s, g.grant.id, BASE_NOW + 3000);
    expect(exhausted.ok).toBe(false);
    expect(exhausted.error).toBe('grant_exhausted');
    s = exhausted.state;

    const g2 = createReviewGrant(s, {
      evidenceId,
      reviewerLabel: 'Volunteer',
      purpose: 'case_review',
      ttlHours: 1,
      maxReads: 3,
    }, BASE_NOW);
    s = g2.state;
    const expired = readEvidenceWithGrant(s, g2.grant.id, BASE_NOW + 2 * HOUR);
    expect(expired.error).toBe('grant_expired');
    s = expired.state;

    const rev = revokeReviewGrant(s, g2.grant.id, BASE_NOW + 1000);
    expect(rev.ok).toBe(true);
    const afterRev = readEvidenceWithGrant(rev.state, g2.grant.id, BASE_NOW + 1500);
    expect(afterRev.error).toBe('grant_revoked');
  });

  it('respects legal holds, grace-period cancellation, retention sweeps, and manual purge', () => {
    let { state: s, evidenceId } = setupWithEvidence();
    const g = createReviewGrant(s, {
      evidenceId,
      reviewerLabel: 'Aid Desk',
      purpose: 'case_review',
      ttlHours: 12,
      maxReads: 2,
    }, BASE_NOW);
    s = g.state;

    // Request deletion revokes active grant and starts 7-day grace window
    const reqDel = requestEvidenceDeletion(s, evidenceId, BASE_NOW);
    expect(reqDel.ok).toBe(true);
    expect(reqDel.state.grants[0].revoked).toBe(true);
    s = reqDel.state;

    // Cancel deletion restores item
    const cancel = cancelEvidenceDeletion(s, evidenceId, BASE_NOW + DAY);
    expect(cancel.ok).toBe(true);
    s = cancel.state;

    // Place hold requires >= 5 char reason
    expect(toggleLegalHold(s, evidenceId, true, 'no', BASE_NOW).error).toBe('reason_required');
    const held = toggleLegalHold(s, evidenceId, true, 'Appeal hearing pending', BASE_NOW);
    expect(held.ok).toBe(true);
    s = held.state;

    // Manual purge blocked by hold
    expect(purgeEvidenceNow(s, evidenceId, BASE_NOW).error).toBe('legal_hold_active');

    // Sweep after retention skips held item
    const heldSweep = runRetentionSweep(s, BASE_NOW + 30 * DAY);
    expect(heldSweep.ok).toBe(true);
    expect(heldSweep.heldCount).toBe(1);
    expect(heldSweep.removedCount).toBe(0);

    // Lift hold and sweep removes expired item
    const lifted = toggleLegalHold(heldSweep.state, evidenceId, false, 'Appeal concluded', BASE_NOW + 31 * DAY);
    const swept = runRetentionSweep(lifted.state, BASE_NOW + 31 * DAY);
    expect(swept.ok).toBe(true);
    expect(swept.removedCount).toBe(1);
    expect(swept.expiredCount).toBe(1);
    expect(swept.state.evidence).toHaveLength(0);
  });

  it('maintains a tamper-evident hash chain and detects edits in the audit log', () => {
    const { state: s } = setupWithEvidence();
    const ok = verifyVaultAuditLog(s);
    expect(ok.ok).toBe(true);
    expect(ok.count).toBeGreaterThan(0);

    const tampered = {
      ...s,
      auditLog: s.auditLog.map((e, idx) => (idx === 0 ? { ...e, type: 'tampered_event' } : e)),
    };
    const check = verifyVaultAuditLog(tampered);
    expect(check.ok).toBe(false);
    expect(check.brokenAt).toBe(1);

    const exported = buildSafeExport(s, BASE_NOW);
    expect(exported.liveStatusIncluded).toBe(false);
    expect(exported.auditChainIntegrity.ok).toBe(true);
    expect(exported.disclaimer).toContain('independent informational platform');
  });
});

describe('complaintEvidenceVaultStorage — consent gate, scope isolation & failure recovery', () => {
  it('refuses to persist unconsented state and isolates scopes under the allowlisted key', () => {
    const storage = createMemoryStorage();
    const empty = createEmptyVaultState(BASE_NOW);
    expect(saveVaultState(empty, 'user_a', { storage }).error).toBe('consent_required');

    const aState = consentedState(BASE_NOW);
    expect(saveVaultState(aState, 'user_a', { storage }).ok).toBe(true);
    expect(Object.keys(storage._dump())).toEqual([VAULT_STORAGE_KEY]);

    const loadA = loadVaultState('user_a', { storage, now: () => BASE_NOW });
    const loadB = loadVaultState('user_b', { storage, now: () => BASE_NOW });
    expect(loadA.state.consent.granted).toBe(true);
    expect(loadB.state.consent.granted).toBe(false);

    clearVaultScope('user_a', { storage });
    expect(loadVaultState('user_a', { storage }).state.consent.granted).toBe(false);
  });

  it('recovers gracefully from corrupted JSON and reports storage read/write failures', () => {
    const corrupt = createMemoryStorage();
    corrupt.setItem(VAULT_STORAGE_KEY, '{not-valid-json');
    const loadedCorrupt = loadVaultState('guest', { storage: corrupt, now: () => BASE_NOW });
    expect(loadedCorrupt.ok).toBe(false);
    expect(loadedCorrupt.corrupted).toBe(true);
    expect(clearVaultScope('guest', { storage: corrupt }).recoveredFromCorruption).toBe(true);

    const readFail = createMemoryStorage({ throwOnGet: true });
    expect(loadVaultState('guest', { storage: readFail }).error).toBe('storage_read_failed');

    const writeFail = createMemoryStorage({ throwOnSet: true });
    const s = consentedState(BASE_NOW);
    expect(saveVaultState(s, 'guest', { storage: writeFail }).error).toBe('storage_write_failed');
  });
});
