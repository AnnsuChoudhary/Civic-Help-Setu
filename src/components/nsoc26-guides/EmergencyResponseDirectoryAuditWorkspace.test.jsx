import { describe, expect, it } from 'vitest';
import { auditEmergencyDirectory } from './EmergencyResponseDirectoryAuditWorkspace.jsx';
const valid = { id: 'a', service: 'Control room', category: 'Control room', jurisdiction: 'District A', owner: 'District office', source: 'https://district.gov.in/help', verifiedAt: '2026-12-01', expiresAt: '2027-01-01', status: 'published' };
describe('emergency response directory audit rules', () => {
  it('flags missing ownership, insecure sources and absent dates', () => {
    const [item] = auditEmergencyDirectory([{ ...valid, owner: '', source: 'http://unsafe.test', verifiedAt: '', expiresAt: '' }], '2026-12-30');
    expect(item.findings).toEqual(expect.arrayContaining(['Missing source owner', 'Source URL is not a verified HTTPS address', 'Missing or invalid verification date', 'Missing or invalid review expiry']));
  });
  it('flags future verification and expired review windows', () => {
    const [item] = auditEmergencyDirectory([{ ...valid, verifiedAt: '2027-01-02', expiresAt: '2026-12-01' }], '2026-12-30');
    expect(item.findings).toEqual(expect.arrayContaining(['Verification date is in the future', 'Review period has expired']));
  });
  it('detects duplicate service, jurisdiction and source combinations', () => {
    const items = auditEmergencyDirectory([valid, { ...valid, id: 'b' }], '2026-12-30');
    expect(items[0].findings).not.toContain('Possible duplicate record');
    expect(items[1].findings).toContain('Possible duplicate record');
  });
  it('accepts a complete record without automated findings', () => {
    const [item] = auditEmergencyDirectory([valid], '2026-12-30');
    expect(item.quality).toBe('reviewed');
    expect(item.findings).toEqual([]);
  });
  it('rejects URLs with embedded credentials', () => {
    const [item] = auditEmergencyDirectory([{ ...valid, source: 'https://user:pass@district.gov.in/help' }], '2026-12-30');
    expect(item.findings).toContain('Source URL is not a verified HTTPS address');
  });
});
