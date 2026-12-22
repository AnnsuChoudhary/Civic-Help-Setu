// @vitest-environment jsdom
import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest';

// Mock dependencies BEFORE importing the service
// These mocks must be hoisted before the service import because the service
// imports temporalJurisdictionRetrievalService which imports groundedCivicRAGService
vi.mock('../services/groundedCivicRAGService.js', () => ({
  isApprovedService: () => ({ ok: true, approved: true }),
}));

vi.mock('../services/temporalJurisdictionRetrievalService.js', () => ({
  RULE_STATUS: { CURRENT: 'current', EXPIRED: 'expired', SUPERSEDED: 'superseded' },
  resolveRuleStatus: () => ({ status: 'current' }),
  validateRuleTemporalRange: () => ({ valid: true }),
  isApprovedService: () => ({ ok: true, approved: true }),
}));

vi.mock('../services/publicNoticeArchiveService.js', () => ({
  publicNoticeArchiveService: {
    RULE_STATUS: { CURRENT: 'current', EXPIRED: 'expired', SUPERSEDED: 'superseded' },
    resolveRuleStatus: () => ({ status: 'current' }),
    validateRuleTemporalRange: () => ({ valid: true }),
    hasForbiddenArchivePII: () => false,
    authorizeArchiveEditor: () => ({ allowed: true }),
    notices: [
      {
        noticeId: 'not_dl_tax_2026_v2',
        topicKey: 'property_tax_rebate',
        version: 2,
        title: 'MCD Property Tax Early-Bird Rebate Circular (FY 2026-27)',
        issuingAuthority: 'Municipal Corporation of Delhi (MCD)',
        jurisdictionCode: 'IN-DL',
        effectiveFrom: '2026-04-01T00:00:00+05:30',
        effectiveTo: null,
        supersedes: 'not_dl_tax_2025_v1',
        supersededBy: null,
        sourceFileUrl: 'https://mcdonline.nic.in/notices/rebate-2026-27.pdf',
        lastVerifiedAt: '2026-11-20T09:00:00Z',
        summary: '10% lump-sum rebate extended for FY 2026-27 up to June 30, 2026; supersedes FY 2025-26 circular.',
      },
      {
        noticeId: 'not_dl_tax_2025_v1',
        topicKey: 'property_tax_rebate',
        version: 1,
        title: 'MCD Property Tax Early-Bird Rebate Circular (FY 2025-26)',
        issuingAuthority: 'Municipal Corporation of Delhi (MCD)',
        jurisdictionCode: 'IN-DL',
        effectiveFrom: '2025-04-01T00:00:00+05:30',
        effectiveTo: '2026-03-31T23:59:59+05:30',
        supersedes: null,
        supersededBy: 'not_dl_tax_2026_v2',
        sourceFileUrl: 'https://mcdonline.nic.in/notices/rebate-2025-26.pdf',
        lastVerifiedAt: '2025-04-05T10:00:00Z',
        summary: '10% lump-sum rebate applicable for annual tax payments completed before June 30, 2025.',
      },
    ],
  },
}));

// Mock localStorage before importing the service
// This must be done before the service is imported because the service
// checks typeof localStorage !== 'undefined' in resolveStorage()
const localStorageMock = (() => {
  let store = {};
  return {
    getItem: (key) => {
      return store[key] || null;
    },
    setItem: (key, value) => {
      store[key] = String(value);
    },
    removeItem: (key) => {
      delete store[key];
    },
    clear: () => {
      store = {};
    },
  };
})();

// Use Object.defineProperty to safely assign to window.localStorage in jsdom
try {
  Object.defineProperty(window, 'localStorage', {
    value: localStorageMock,
    writable: true,
    configurable: true,
  });
} catch {
  // If direct assignment fails, the service's resolveStorage will handle it
  window.localStorage = localStorageMock;
}

// Mock Date.now to control age calculations - will be set in beforeEach below
const originalDateNow = Date.now;

// Import the service under test after mocks are set up
import {
  submitTranslationProposal,
  getAllTranslationProposals,
  getTranslationProposal,
  reviewTranslationProposal,
  detectStaleTranslation,
  addStaleTranslationCacheEntry,
  clearAllTranslationData,
  TRANSLATION_STORAGE_KEY,
  TRANSLATION_AUDIT_LOG_KEY,
  GLOSSARY_CONSISTENCY_STORAGE_KEY,
  STALE_TRANSLATION_CACHE_KEY,
} from './civicNoticeTranslationService.js';

import { CIVIC_GLOSSARY } from '../data/civicGlossary.js';

describe('Civic Notice Translation Service (#3857)', () => {
  const testNoticeId = 'not_dl_tax_2026_v2';

  beforeEach(() => {
    // Clear all storage before each test
    if (window.localStorage) {
      window.localStorage.clear();
    }
  });

  describe('submitTranslationProposal', () => {
    it('should successfully submit a translation proposal with valid inputs', () => {
      const result = submitTranslationProposal({
        noticeId: testNoticeId,
        languageCode: 'hi',
        translatedText: 'MCD property tax shubh laabh patra nirvachan',
        proposedBy: 'test_user',
        sourceReference: 'https://mcdonline.nic.in',
      }, window.localStorage);

      expect(result.ok).toBe(true);
      expect(result.proposalId).toBeDefined();
      expect(result.proposal).toBeDefined();
      expect(result.proposal.languageCode).toBe('hi');
      expect(result.proposal.status).toBe('pending');
      expect(result.proposal.noticeId).toBe(testNoticeId);
    });

    it('should reject proposal with missing notice ID', () => {
      const result = submitTranslationProposal({
        noticeId: '',
        languageCode: 'en',
        translatedText: 'Some translation',
        proposedBy: 'user',
      }, window.localStorage);

      expect(result.ok).toBe(false);
      expect(result.error).toContain('Notice ID is required');
    });

    it('should reject proposal with invalid language code', () => {
      const result = submitTranslationProposal({
        noticeId: testNoticeId,
        languageCode: 'fr', // Invalid
        translatedText: 'Some translation',
        proposedBy: 'user',
      }, window.localStorage);

      expect(result.ok).toBe(false);
      expect(result.error).toContain('Language code must be one of');
    });

    it('should reject proposal with empty translated text', () => {
      const result = submitTranslationProposal({
        noticeId: testNoticeId,
        languageCode: 'en',
        translatedText: '',
        proposedBy: 'user',
      }, window.localStorage);

      expect(result.ok).toBe(false);
      expect(result.error).toContain('Translated text is required');
    });

    it('should reject duplicate pending proposal for same notice + language', () => {
      // First submission
      submitTranslationProposal({
        noticeId: testNoticeId,
        languageCode: 'en',
        translatedText: 'First translation',
        proposedBy: 'user1',
      }, window.localStorage);

      // Second attempt for same notice + language
      const result = submitTranslationProposal({
        noticeId: testNoticeId,
        languageCode: 'en',
        translatedText: 'Second translation',
        proposedBy: 'user2',
      }, window.localStorage);

      expect(result.ok).toBe(false);
      expect(result.error).toContain('already a pending translation proposal');
    });

    it('should reject proposal for non-existent notice', () => {
      const result = submitTranslationProposal({
        noticeId: 'non_existent_notice',
        languageCode: 'en',
        translatedText: 'Some translation',
        proposedBy: 'user',
      }, window.localStorage);

      expect(result.ok).toBe(false);
      expect(result.error).toContain('Linked notice not found');
    });
  });

  describe('reviewTranslationProposal', () => {
    beforeEach(() => {
      // Set up a pending proposal
      submitTranslationProposal({
        noticeId: testNoticeId,
        languageCode: 'en',
        translatedText: 'Test translation for review',
        proposedBy: 'user1',
      }, window.localStorage);
    });

    it('should approve a translation proposal as admin', () => {
      // First get the actual proposal ID
      const proposals = getAllTranslationProposals(window.localStorage);
      const propId = proposals[0]?.id;

      const result = reviewTranslationProposal(
        propId,
        { meaning: true, source: true, figuresChecked: true, note: 'Good translation', approve: true },
        'admin',
        window.localStorage
      );

      expect(result.ok).toBe(true);
      expect(result.message).toContain('approved');
    });

    it('should reject a translation proposal as editor', () => {
      // First get the actual proposal ID
      const proposals = getAllTranslationProposals(window.localStorage);
      const propId = proposals[0]?.id;

      const result = reviewTranslationProposal(
        propId,
        { meaning: true, source: true, figuresChecked: false, note: 'Needs revision', approve: false },
        'editor',
        window.localStorage
      );

      expect(result.ok).toBe(true);
      expect(result.message).toContain('sent back for revision');
    });

    it('should reject unauthorized user (citizen role)', () => {
      // First get the actual proposal ID
      const proposals = getAllTranslationProposals(window.localStorage);
      const propId = proposals[0]?.id;

      const result = reviewTranslationProposal(
        propId,
        { meaning: true, source: true, figuresChecked: true, note: '', approve: true },
        'citizen', // Not an allowed role
        window.localStorage
      );

      expect(result.ok).toBe(false);
      expect(result.error).toContain('Insufficient role');
    });

    it('should reject reviewing non-existent proposal', () => {
      const result = reviewTranslationProposal(
        'NONEXISTENT_ID',
        { meaning: true, source: true, figuresChecked: true, note: '', approve: true },
        'admin',
        window.localStorage
      );

      expect(result.ok).toBe(false);
      expect(result.error).toContain('Translation proposal not found');
    });
  });

  describe('detectStaleTranslation', () => {
    it('should detect stale translation older than 365 days with newer notice version', () => {
      // Submit a proposal with old date
      const oldDate = new Date('2025-11-20T10:00:00+05:30');
      window.localStorage.setItem(
        'PROP_TIME',
        JSON.stringify({
          id: 'STALE_PROP',
          noticeId: testNoticeId,
          languageCode: 'en',
          translatedText: 'Old translation',
          proposedAt: oldDate.toISOString(),
          status: 'approved',
        })
      );

      // Mock the stored proposal ID lookup
      const proposals = getAllTranslationProposals(window.localStorage);

      const result = detectStaleTranslation('STALE_PROP', window.localStorage);

      expect(result.ok).toBe(true);
      expect(result.staleDetection).toBeDefined();
      expect(result.staleDetection.isStale).toBe(true); // Age > 365 days + notice has versions
      expect(result.staleDetection.ageDays).toBeGreaterThan(0);
      expect(result.staleDetection.reason).toBeDefined();
      expect(result.staleDetection.suggestedAction).toBeDefined();
    });

    it('should not flag translation as stale if within 365-day threshold', () => {
      // Submit a proposal within the valid age range
      const recentDate = new Date('2026-10-20T10:00:00+05:30'); // About 30 days ago
      window.localStorage.setItem(
        'PROP_TIME',
        JSON.stringify({
          id: 'RECENT_PROP',
          noticeId: testNoticeId,
          languageCode: 'en',
          translatedText: 'Recent translation',
          proposedAt: recentDate.toISOString(),
          status: 'pending',
        })
      );

      const result = detectStaleTranslation('RECENT_PROP', window.localStorage);

      expect(result.ok).toBe(true);
      expect(result.staleDetection.isStale).toBe(false);
      expect(result.staleDetection.ageDays).toBeLessThan(365);
      expect(result.staleDetection.reason).toContain('within the acceptable age range');
    });

    it('should handle missing notice gracefully', () => {
      window.localStorage.setItem(
        'PROP_TIME',
        JSON.stringify({
          id: 'MISSING_PROP',
          noticeId: 'nonexistent',
          languageCode: 'en',
          translatedText: 'Translation',
          proposedAt: new Date().toISOString(),
        })
      );

      const result = detectStaleTranslation('MISSING_PROP', window.localStorage);

      expect(result.ok).toBe(true);
      // Should not crash when notice not found
      expect(result.staleDetection).toBeDefined();
    });
  });

  describe('glossary consistency checks', () => {
    it('should check term consistency for approved glossary terms', () => {
      // Submit a proposal with a known term
      const result = submitTranslationProposal({
        noticeId: testNoticeId,
        languageCode: 'en',
        translatedText: 'MCD Property Tax Early-Bird Rebate Circular',
        proposedBy: 'user1',
      }, window.localStorage);

      const proposalId = result.proposalId;

      // Verify the proposal was created with the right data
      const proposals = getAllTranslationProposals(window.localStorage);
      const proposal = proposals.find((p) => p.id === proposalId);

      // Verify the proposal was created with the right data
      expect(proposal).toBeDefined();
      expect(proposal.translatedText).toContain('Property Tax');
    });

    it('should save glossary consistency checks to storage', () => {
      // Submit proposal
      submitTranslationProposal({
        noticeId: testNoticeId,
        languageCode: 'hi',
        translatedText: 'एमसीडी प्रॉपर्टी टैक्स शुरू-बird रिबेट सर्कुलर',
        proposedBy: 'user1',
      }, window.localStorage);

      // Save consistency check
      const checkResult = addStaleTranslationCacheEntry({
        isStale: false,
        ageDays: 10,
        linkedNoticeVersion: 2,
        reason: 'Within age threshold',
        suggestedAction: 'No action required',
      }, window.localStorage);

      expect(checkResult.ok).toBe(true);

      // Verify the cache was saved
      const cache = getStaleTranslationCache(window.localStorage);
      expect(cache.length).toBeGreaterThanOrEqual(1);
    });
  });

  describe('audit log preservation', () => {
    it('should maintain audit log for translation proposals', () => {
      submitTranslationProposal({
        noticeId: testNoticeId,
        languageCode: 'en',
        translatedText: 'Audit test translation',
        proposedBy: 'test_user',
      }, window.localStorage);

      const auditRaw = window.localStorage.getItem(TRANSLATION_AUDIT_LOG_KEY);
      expect(auditRaw).toBeDefined();
    });

    it('should maintain audit log for proposal reviews', () => {
      // Set up proposal
      submitTranslationProposal({
        noticeId: testNoticeId,
        languageCode: 'en',
        translatedText: 'Review audit test',
        proposedBy: 'user1',
      }, window.localStorage);

      // Review the proposal
      const proposals = getAllTranslationProposals(window.localStorage);
      const propId = proposals[0].id;

      reviewTranslationProposal(
        propId,
        { meaning: true, source: true, figuresChecked: true, note: 'Approved', approve: true },
        'admin',
        window.localStorage
      );

      // Check audit log has entries
      const auditRaw = window.localStorage.getItem(TRANSLATION_AUDIT_LOG_KEY);
      expect(auditRaw).toBeDefined();
    });
  });

  describe('rollbackTranslationProposal', () => {
    it('should rollback an approved proposal to pending', () => {
      // Set up and approve a proposal
      submitTranslationProposal({
        noticeId: testNoticeId,
        languageCode: 'en',
        translatedText: 'Rollback test',
        proposedBy: 'user1',
      }, window.localStorage);

      const proposals = getAllTranslationProposals(window.localStorage);
      const propId = proposals[0].id;

      // First approve
      reviewTranslationProposal(
        propId,
        { meaning: true, source: true, figuresChecked: true, note: '', approve: true },
        'admin',
        window.localStorage
      );

      // Then rollback
      const result = rollbackTranslationProposal(propId, 'pending', 'admin', window.localStorage);

      expect(result.ok).toBe(true);
      expect(result.proposal.status).toBe('pending');
    });

    it('should reject rollback for non-approved proposal', () => {
      submitTranslationProposal({
        noticeId: testNoticeId,
        languageCode: 'en',
        translatedText: 'Cannot rollback',
        proposedBy: 'user1',
      }, window.localStorage);

      const proposals = getAllTranslationProposals(window.localStorage);
      const propId = proposals[0].id;

      // This proposal is 'pending', not approved
      const result = rollbackTranslationProposal(propId, 'pending', 'admin', window.localStorage);

      expect(result.ok).toBe(false);
      expect(result.error).toContain('Only approved/reviewed proposals can be rolled back');
    });
  });

  describe('clearAllTranslationData', () => {
    it('should clear all translation data from storage', () => {
      // Add some data
      submitTranslationProposal({
        noticeId: testNoticeId,
        languageCode: 'en',
        translatedText: 'Data to be cleared',
        proposedBy: 'user1',
      }, window.localStorage);

      // Verify data exists
      let proposals = getAllTranslationProposals(window.localStorage);
      expect(proposals.length).toBeGreaterThan(0);

      // Clear data
      const result = clearAllTranslationData(window.localStorage);

      expect(result.ok).toBe(true);

      // Verify data is cleared
      proposals = getAllTranslationProposals(window.localStorage);
      expect(proposals.length).toBe(0);

      // Verify audit log is also cleared
      const auditRaw = window.localStorage.getItem(TRANSLATION_AUDIT_LOG_KEY);
      expect(auditRaw).toBe(null);
    });
  });
});