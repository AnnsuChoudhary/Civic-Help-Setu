import { describe, expect, it } from 'vitest';
import {
  createCommentDraft, isPublicNoticeUrl, passageLink, referenceLabel,
  validateEvidence, validateHearingRecord, validatePassage, validDocumentReference,
} from './environmentalCommentWorkspace';

const passage = {
  title: 'Draft EIA', kind: 'eia', url: 'https://parivesh.nic.in/report.pdf',
  page: '123456', section: 'Annexure 12.3', pdfPage: '123456', quote: 'The report describes the proposed route.',
};

describe('source comment workspace', () => {
  it('preserves long document references and adds a PDF page anchor', () => {
    const long = { ...passage, quote: 'x'.repeat(18000) };
    expect(validatePassage(long).value.quote).toHaveLength(18000);
    expect(referenceLabel(long)).toBe('p. 123456, section Annexure 12.3');
    expect(passageLink(long)).toBe('https://parivesh.nic.in/report.pdf#page=123456');
    expect(validDocumentReference('', 'Annexure 12.3')).toBe(true);
    expect(validDocumentReference('0', '')).toBe(false);
    expect(validatePassage({ ...long, quote: 'x'.repeat(20001) }).ok).toBe(false);
  });

  it('requires a source and separates private evidence from user-authored concerns', () => {
    expect(isPublicNoticeUrl('https://example.com/report')).toBe(false);
    expect(validatePassage({ ...passage, page: '', section: '' }).ok).toBe(false);
    expect(validateEvidence({ label: 'Field notes', page: '3', section: '' }).ok).toBe(true);
    expect(createCommentDraft({ passage, topic: 'traffic', concern: 'Road access', question: 'Which route?' }).text)
      .toContain('My question: Which route?');
    expect(createCommentDraft({ passage: null, topic: 'health', concern: 'x', question: 'y' }).ok).toBe(false);
  });

  it('keeps missing hearing details unknown and rejects invalid dates', () => {
    const notice = { kind: 'notice', url: 'https://parivesh.nic.in/notice', date: '', channel: '', acknowledgement: '' };
    expect(validateHearingRecord(notice).value.date).toBe('');
    expect(validateHearingRecord({ ...notice, date: '2026-02-30' }).ok).toBe(false);
    expect(validateHearingRecord({ ...notice, url: '' }).ok).toBe(false);
    expect(validateHearingRecord({ ...notice, kind: 'summary' }).ok).toBe(false);
  });
});
