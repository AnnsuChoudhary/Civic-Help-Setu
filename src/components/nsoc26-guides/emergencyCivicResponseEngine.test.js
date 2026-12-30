import { describe, expect, it } from 'vitest';
import {
  buildLocalIncidentPacket,
  classifyRoadworkNoticeStatus,
  classifySourceFreshness,
  classifyRoadworkUrgency,
  cleanIncidentFieldValue,
  detectIncidentSensitiveData,
  findPossibleIncidentDuplicate,
  findRoadworkIncidentDuplicate,
  getWorkspaceAvailability,
  isIncidentDate,
  isIncidentHttpsUrl,
  makeLocalIncidentReference,
  resolveRoadworkAuthority,
  validateIncidentFields,
  validateNoticeRecord,
  validateRoadworkEvidenceMetadata,
} from './emergencyCivicResponseEngine';

const fields = [
  { name: 'area', label: 'Approximate area', required: true, maxLength: 120 },
  { name: 'observedDate', label: 'Observed date', required: true, type: 'date' },
  { name: 'hazardType', label: 'Hazard type', required: true, type: 'select', options: ['Unmarked excavation', 'Blocked pedestrian route'] },
  { name: 'description', label: 'Description', required: true, type: 'textarea', maxLength: 240 },
];
const valid = { area: 'Ward 4', observedDate: '2026-12-29', hazardType: 'Unmarked excavation', description: 'An open trench is visible from the public footpath.' };
const noticeFields = [
  { name: 'title', label: 'Title', required: true, maxLength: 100 },
  { name: 'sourceUrl', label: 'Source', required: true, type: 'url', maxLength: 500 },
  { name: 'verifiedAt', label: 'Verified', required: true, type: 'date' },
];

describe('emergency civic response engine: privacy and input validation', () => {
  it('detects Aadhaar-like numbers, OTPs, passwords and bank credentials', () => {
    expect(detectIncidentSensitiveData('Aadhaar 123456789012')).toBe(true);
    expect(detectIncidentSensitiveData('my OTP is 654321')).toBe(true);
    expect(detectIncidentSensitiveData('password: hello')).toBe(true);
    expect(detectIncidentSensitiveData('bank account number 1234')).toBe(true);
  });
  it('normalises unicode and whitespace for matching', () => {
    expect(cleanIncidentFieldValue('  Ward  ４  ')).toContain('Ward');
  });
  it('removes markup and control characters from exported note fields', () => {
    expect(cleanIncidentFieldValue('<script>bad</script>\u0000 safe')).not.toContain('<script>');
  });
  it('rejects an overlong field and missing required values', () => {
    const errors = validateIncidentFields(fields, { ...valid, description: 'x'.repeat(241) });
    expect(errors.description).toMatch(/240/);
    expect(validateIncidentFields(fields, {}).area).toBeTruthy();
  });
  it('rejects invalid select values not present in the configured options', () => {
    expect(validateIncidentFields(fields, { ...valid, hazardType: 'Other' }).hazardType).toBeTruthy();
  });
  it('rejects invalid calendar dates and future observations', () => {
    expect(isIncidentDate('2026-02-31')).toBe(false);
    expect(isIncidentDate('2999-01-01', false, '2026-12-30')).toBe(false);
    expect(validateIncidentFields(fields, { ...valid, observedDate: '2999-01-01' }, { asOf: '2026-12-30' }).observedDate).toBeTruthy();
  });
  it('accepts a valid minimum report', () => {
    expect(validateIncidentFields(fields, valid)).toEqual({});
  });
  it('accepts only HTTPS URLs without embedded credentials', () => {
    expect(isIncidentHttpsUrl('https://roads.example.gov.in/notices')).toBe(true);
    expect(isIncidentHttpsUrl('http://roads.example.gov.in/notices')).toBe(false);
    expect(isIncidentHttpsUrl('https://user:pass@roads.example.gov.in')).toBe(false);
  });
  it('validates official notice fields and source URL', () => {
    expect(validateNoticeRecord(noticeFields, {})).toHaveProperty('title');
    expect(validateNoticeRecord(noticeFields, { title: 'Notice', sourceUrl: 'http://invalid.test', verifiedAt: '2026-12-01' })).toHaveProperty('sourceUrl');
  });
});

describe('emergency civic response engine: source lifecycle', () => {
  it('distinguishes unknown, stale, invalid and recent source dates', () => {
    expect(classifySourceFreshness('').state).toBe('unknown');
    expect(classifySourceFreshness('2026-01-01', '2026-12-30').state).toBe('stale');
    expect(classifySourceFreshness('2027-01-01', '2026-12-30').state).toBe('invalid');
    expect(classifySourceFreshness('2026-12-29', '2026-12-30').state).toBe('recent');
  });
  it('does not call a withdrawn notice current even with a recent date', () => {
    expect(classifyRoadworkNoticeStatus({ status: 'withdrawn', verifiedAt: '2026-12-29' }, '2026-12-30').state).toBe('withdrawn');
  });
  it('marks stale roadwork notices for re-check', () => {
    expect(classifyRoadworkNoticeStatus({ status: 'active', verifiedAt: '2026-01-01' }, '2026-12-30').state).toBe('stale');
  });
  it('keeps reopened notices distinct from active notices', () => {
    expect(classifyRoadworkNoticeStatus({ status: 'reopened', verifiedAt: '2026-12-29' }, '2026-12-30').state).toBe('reopened');
  });
  it('reports unavailable feeds instead of inferring current worksite status', () => {
    expect(getWorkspaceAvailability({ liveFeedConnected: false }).state).toBe('unavailable');
    expect(getWorkspaceAvailability({ feedError: true }).state).toBe('error');
    expect(getWorkspaceAvailability({ liveFeedConnected: true, notices: [] }).state).toBe('empty');
  });
});

describe('emergency civic response engine: duplicate and authority decisions', () => {
  it('creates a local-only reference with stable formatting', () => {
    expect(makeLocalIncidentReference('8139', 123)).toBe('LOCAL-8139-3F');
  });
  it('detects likely duplicates by hazard type, area and date', () => {
    expect(findRoadworkIncidentDuplicate(valid, [{ ...valid, area: ' ward 4 ' }])).toBeTruthy();
    expect(findRoadworkIncidentDuplicate(valid, [])).toBeNull();
  });
  it('does not merge reports with a different issue type or observation date', () => {
    expect(findRoadworkIncidentDuplicate(valid, [{ ...valid, hazardType: 'Blocked pedestrian route' }])).toBeNull();
    expect(findRoadworkIncidentDuplicate(valid, [{ ...valid, observedDate: '2026-12-28' }])).toBeNull();
  });
  it('keeps generic duplicate matching deterministic', () => {
    expect(findPossibleIncidentDuplicate(valid, [{ ...valid }])).toBeTruthy();
    expect(findPossibleIncidentDuplicate(valid, [])).toBeNull();
  });
  it('does not invent an authority when road ownership is unknown', () => {
    const decision = resolveRoadworkAuthority({ roadOwner: 'Not known yet', workType: 'Utility trench' });
    expect(decision.state).toBe('needs-official-confirmation');
    expect(decision.authority).toBe('');
    expect(decision.automaticSubmission).toBe(false);
  });
  it('records an authority as user-confirmed only when explicitly provided', () => {
    expect(resolveRoadworkAuthority({ confirmedAuthority: 'Municipal engineering office' }).state).toBe('confirmed-by-user');
  });
  it('directs immediate danger away from the form workflow', () => {
    expect(classifyRoadworkUrgency({ immediateThreat: true }).state).toBe('leave-and-contact-emergency-service');
  });
  it('does not require evidence and blocks unsafe evidence capture', () => {
    expect(validateRoadworkEvidenceMetadata({ provided: false }).allowed).toBe(true);
    expect(validateRoadworkEvidenceMetadata({ provided: true, safeToCapture: false, redacted: true }).allowed).toBe(false);
  });
  it('requires redaction confirmation for optional evidence', () => {
    expect(validateRoadworkEvidenceMetadata({ provided: true, safeToCapture: true, redacted: false }).allowed).toBe(false);
    expect(validateRoadworkEvidenceMetadata({ provided: true, safeToCapture: true, redacted: true }).allowed).toBe(true);
  });
});

describe('emergency civic response engine: local packet and availability', () => {
  it('builds a packet that explicitly disclaims submission and acknowledgement', () => {
    const config = { title: 'Roadwork report', reportFields: fields, checklistGroups: [{ id: 'safe', title: 'Safety', items: ['Stay away from the worksite'] }] };
    const packet = buildLocalIncidentPacket(config, valid, ['safe:0'], 'LOCAL-8139-X');
    expect(packet).toContain('has not been transmitted');
    expect(packet).toContain('[x] Stay away from the worksite');
  });
  it('records a duplicate warning in the local preparation packet', () => {
    const config = { title: 'Roadwork report', reportFields: fields, checklistGroups: [] };
    expect(buildLocalIncidentPacket(config, valid, [], 'LOCAL-8139-X', true)).toContain('Possible duplicate');
  });
});
