import { describe, it, expect } from 'vitest';
import {
  clearScopedAuditDraft,
  getDraftStorageKey,
  loadScopedAuditDraft,
  saveScopedAuditDraft,
  validateAndSanitizeAuditEvidence,
} from './toiletAuditEvidenceService.js';
import { STORAGE_INVENTORY_ALLOWLIST } from './sensitiveStorageGuardService.js';
import { METADATA_REMOVAL_STATUS } from '../utils/imageMetadataStripper.js';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

describe('toiletAuditEvidenceService (#4297 / #4317)', () => {
  it('rejects unsupported extensions, MIME mismatches, oversized files, executables, bad magic bytes, and invalid PDF headers', async () => {
    const txt = await validateAndSanitizeAuditEvidence({
      name: 'notes.txt',
      type: 'text/plain',
      size: 100,
    });
    expect(txt.ok).toBe(false);

    const mismatch = await validateAndSanitizeAuditEvidence({
      name: 'fake.png',
      type: 'image/jpeg',
      size: 100,
    });
    expect(mismatch.ok).toBe(false);

    const huge = await validateAndSanitizeAuditEvidence({
      name: 'big.jpg',
      type: 'image/jpeg',
      size: 6 * 1024 * 1024,
    });
    expect(huge.ok).toBe(false);

    const empty = await validateAndSanitizeAuditEvidence({
      name: 'empty.jpg',
      type: 'image/jpeg',
      size: 0,
    });
    expect(empty.ok).toBe(false);

    const exe = await validateAndSanitizeAuditEvidence({
      name: 'disguised.jpg',
      type: 'image/jpeg',
      size: 32,
      bytes: new Uint8Array([0x4d, 0x5a, 0x90, 0x00, 0x03]), // MZ header
    });
    expect(exe.ok).toBe(false);
    expect(exe.reason).toContain('Executable');

    const badJpeg = await validateAndSanitizeAuditEvidence({
      name: 'html-as-jpg.jpg',
      type: 'image/jpeg',
      size: 20,
      bytes: new TextEncoder().encode('<svg onload=alert(1)>'),
    });
    expect(badJpeg.ok).toBe(false);

    const fakePdf = await validateAndSanitizeAuditEvidence({
      name: 'receipt.pdf',
      type: 'application/pdf',
      size: 20,
      bytes: new TextEncoder().encode('<html>not pdf</html>'),
    });
    expect(fakePdf.ok).toBe(false);
    expect(fakePdf.reason).toContain('%PDF-');
  });

  it('accepts valid PDF with honest manual metadata check warning (never claims PDF metadata was stripped)', async () => {
    const pdfBytes = new TextEncoder().encode('%PDF-1.4\n%fake-minimal-header');
    const result = await validateAndSanitizeAuditEvidence({
      name: 'notice.pdf',
      type: 'application/pdf',
      size: pdfBytes.length,
      bytes: pdfBytes,
    });
    expect(result.ok).toBe(true);
    expect(result.item.metadataStripped).toBe(false);
    expect(result.item.metadataStatus).toBe('pdf_manual_check_required');
    expect(result.item.metadataNotice).toContain('cannot be stripped safely');
  });

  it('sanitizes valid JPEG images via stripper and discloses visible-pixel exposure', async () => {
    const okRes = await validateAndSanitizeAuditEvidence(
      {
        name: 'IMG_20261224_112233.jpg',
        type: 'image/jpeg',
        size: 1200,
        bytes: new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]),
      },
      {
        stripper: async () => ({
          ok: true,
          status: METADATA_REMOVAL_STATUS.STRIPPED_VIA_BINARY,
          removedSegments: ['APP1(EXIF/XMP)'],
          byteLength: 900,
          mimeType: 'image/jpeg',
          width: 800,
          height: 600,
          sanitizedFilename: 'sanitized-evidence.jpg',
          notice: 'EXIF removed.',
        }),
      },
    );
    expect(okRes.ok).toBe(true);
    expect(okRes.item.metadataStripped).toBe(true);
    expect(okRes.item.sanitizedName).toBe('sanitized-evidence.jpg');
    expect(okRes.item.metadataNotice).toContain('visible content inside pixels');
  });

  it('rejects images exceeding max dimensions or when metadata stripping fails', async () => {
    const tooLarge = await validateAndSanitizeAuditEvidence(
      { name: 'huge-dims.jpg', type: 'image/jpeg', size: 1000 },
      {
        stripper: async () => ({
          ok: true,
          status: METADATA_REMOVAL_STATUS.STRIPPED_VIA_CANVAS,
          width: 5000,
          height: 4000,
          byteLength: 900,
          mimeType: 'image/jpeg',
          sanitizedFilename: 'sanitized-evidence.jpg',
        }),
      },
    );
    expect(tooLarge.ok).toBe(false);
    expect(tooLarge.reason).toContain('4096');

    const failed = await validateAndSanitizeAuditEvidence(
      { name: 'bad.webp', type: 'image/webp', size: 1000 },
      {
        stripper: async () => ({
          ok: false,
          status: METADATA_REMOVAL_STATUS.NOT_FEASIBLE,
          reason: 'Cannot strip WebP here.',
        }),
      },
    );
    expect(failed.ok).toBe(false);
  });

  it('registers key in STORAGE_INVENTORY_ALLOWLIST, blocks PII in drafts, and isolates cross-user reads', () => {
    const key = getDraftStorageKey();
    expect(STORAGE_INVENTORY_ALLOWLIST[key]).toBeDefined();
    expect(STORAGE_INVENTORY_ALLOWLIST[key].consentRequired).toBe(true);

    const storage = createMemoryStorage();
    const piiBlocked = saveScopedAuditDraft('user_alice', {
      observationNotes: 'Aadhaar 2345 6789 0123 should be blocked',
    }, { storage });
    expect(piiBlocked.ok).toBe(false);

    const savedA = saveScopedAuditDraft('user_alice', {
      selectedRecordId: 'PTA-KA-BBMP-001',
      observationNotes: 'Private note for Alice only',
      checkedItems: ['chk-water-running'],
      evidenceInventory: [{
        id: 'ev-1',
        sanitizedName: 'sanitized-evidence.jpg',
        mimeType: 'image/jpeg',
        byteLength: 500,
        rawBytes: new Uint8Array([1, 2, 3]),
      }],
    }, { storage });
    expect(savedA.ok).toBe(true);
    expect(savedA.draft.evidenceInventory[0].rawBytes).toBeUndefined();

    // Guest can also save without login
    const guestSave = saveScopedAuditDraft(null, {
      selectedRecordId: 'PTA-IN-MOHUA-001',
      observationNotes: 'Guest local checklist note',
    }, { storage });
    expect(guestSave.ok).toBe(true);

    // User Bob sees nothing
    const bobRead = loadScopedAuditDraft('user_bob', { storage });
    expect(bobRead.ok).toBe(true);
    expect(bobRead.draft).toBeNull();

    // Alice still reads only Alice's draft
    const aliceRead = loadScopedAuditDraft('user_alice', { storage });
    expect(aliceRead.ok).toBe(true);
    expect(aliceRead.draft.observationNotes).toBe('Private note for Alice only');

    // Tampered ownerScope inside Alice's slot is rejected
    const root = JSON.parse(storage.getItem(key));
    root.scopes.user_alice.ownerScope = 'user_bob';
    storage.setItem(key, JSON.stringify(root));
    const tampered = loadScopedAuditDraft('user_alice', { storage });
    expect(tampered.ok).toBe(false);

    clearScopedAuditDraft('user_alice', { storage });
    expect(loadScopedAuditDraft('user_alice', { storage }).draft).toBeNull();
    expect(loadScopedAuditDraft(null, { storage }).draft.observationNotes).toBe('Guest local checklist note');
  });
});
