import { describe, expect, it } from 'vitest';
import {
  ACCESSIBILITY_AND_ASSISTANCE_RULES,
  ACCESSIBILITY_NEED_TYPES,
  IDENTIFICATION_ALTERNATIVES,
  ISSUE_3346_METADATA,
  LIVE_QUEUE_UNAVAILABLE_LABEL,
  NON_PARTISAN_AND_BALLOT_SECRECY_NOTICE,
  OFFICIAL_ECI_GUIDANCE_LINKS,
  OFFICIAL_ELECTION_HELPLINES,
  OFFICIAL_QUEUE_STATUS,
  QUEUE_ARRANGEMENT_RULES,
  SAMPLE_VERIFIED_POLLING_STATIONS,
  STATION_VERIFICATION_STATUSES,
  buildPollingDayReadinessPlan,
  buildPrintablePollingDayGuideHtml,
  enforceBallotSecrecyAndPrivacy,
  evaluateLiveQueueStatus,
  evaluateSourceFreshness,
  exportPollingDayGuideJson,
  getIdentificationAlternatives,
  getOfficialVoterGuidanceAndHelplines,
  getPollingDayVoterAssistanceOverview,
  getVerifiedPollingStations,
  getVoterAssistanceAndQueueRules,
  isValidIsoDate,
  validateOfficialSourceUrl,
  validatePollingStationRecord,
} from './issue3346PollingDayVoterAssistanceService.js';

describe('issue3346PollingDayVoterAssistanceService', () => {
  describe('Metadata & Non-Partisan / Ballot Secrecy Guarantees', () => {
    it('exposes accurate non-partisan and zero-ballot-storage metadata', () => {
      expect(ISSUE_3346_METADATA.issueNumber).toBe(3346);
      expect(ISSUE_3346_METADATA.nonPartisan).toBe(true);
      expect(ISSUE_3346_METADATA.requestsVoteChoice).toBe(false);
      expect(ISSUE_3346_METADATA.storesBallotInformation).toBe(false);
      expect(ISSUE_3346_METADATA.collectsSensitivePII).toBe(false);
      expect(NON_PARTISAN_AND_BALLOT_SECRECY_NOTICE).toContain('Section 128');
    });

    it('rejects or blocks vote choice and ballot fields while redacting sensitive PII', () => {
      const check = enforceBallotSecrecyAndPrivacy({
        stateCode: 'DL',
        voteChoice: 'Candidate A',
        partyPreference: 'Party X',
        vvpatSlip: 'Serial-99',
        aadhaar: '123456789012',
        phone: '9876543210',
        note: 'I voted for Candidate B',
      });

      expect(check.hasVoteChoiceViolation).toBe(true);
      expect(check.secrecyCompliant).toBe(false);
      expect(check.blockedVoteFields).toEqual(
        expect.arrayContaining(['voteChoice', 'partyPreference', 'vvpatSlip', 'note']),
      );
      expect(check.redactedPiiFields).toEqual(expect.arrayContaining(['aadhaar', 'phone']));
      expect(check.sanitized).toEqual({ stateCode: 'DL' });
    });

    it('throws when buildPollingDayReadinessPlan receives vote choice or ballot fields', () => {
      expect(() =>
        buildPollingDayReadinessPlan({
          hasEpic: true,
          selectedCandidate: 'Test Candidate',
        }),
      ).toThrow(/Ballot secrecy violation/);

      expect(() =>
        buildPollingDayReadinessPlan({
          hasEpic: true,
          accessibilityNeeds: ['evm selection: button 3'],
        }),
      ).toThrow(/Ballot secrecy violation/);
    });

    it('strips sensitive PII from readiness plans without blocking normal guidance', () => {
      const plan = buildPollingDayReadinessPlan({
        hasEpic: false,
        availableDocumentId: 'udid_card',
        aadhaar: '999988887777',
        otp: '123456',
      });

      expect(plan.redactedPiiFields).toEqual(expect.arrayContaining(['aadhaar', 'otp']));
      expect(plan.ballotSecrecyGuarantee.requestsVoteChoice).toBe(false);
      expect(plan.ballotSecrecyGuarantee.storesBallotInformation).toBe(false);
      expect(plan.identification.readinessStatus).toBe('READY_WITH_APPROVED_ALTERNATIVE');
    });
  });

  describe('Official ECI Voter Guidance Links & Helplines', () => {
    it('validates only HTTPS .gov.in and .nic.in URLs', () => {
      expect(validateOfficialSourceUrl('https://voters.eci.gov.in')).toBe(true);
      expect(validateOfficialSourceUrl('https://electoralsearch.eci.gov.in')).toBe(true);
      expect(validateOfficialSourceUrl('https://ceodelhi.gov.in')).toBe(true);
      expect(validateOfficialSourceUrl('https://example.nic.in/poll')).toBe(true);

      expect(validateOfficialSourceUrl('http://voters.eci.gov.in')).toBe(false);
      expect(validateOfficialSourceUrl('https://eci-unofficial.com')).toBe(false);
      expect(validateOfficialSourceUrl('javascript:alert(1)')).toBe(false);
      expect(validateOfficialSourceUrl('')).toBe(false);
    });

    it('links strictly to verified ECI portals and includes 1950, Saksham-ECI, cVIGIL, VHA, and 112', () => {
      const guidance = getOfficialVoterGuidanceAndHelplines();

      expect(guidance.totalLinks).toBe(OFFICIAL_ECI_GUIDANCE_LINKS.length);
      expect(guidance.links.every((l) => l.url.startsWith('https://'))).toBe(true);
      expect(guidance.links.every((l) => l.isFresh)).toBe(true);

      const urls = guidance.links.map((l) => l.url);
      expect(urls).toContain('https://voters.eci.gov.in');
      expect(urls).toContain('https://electoralsearch.eci.gov.in');
      expect(urls).toContain('https://www.eci.gov.in');

      const helplineNumbers = guidance.helplines.map((h) => h.contactNumber);
      expect(helplineNumbers).toContain('1950');
      expect(helplineNumbers).toContain('112');
      expect(guidance.totalHelplines).toBe(OFFICIAL_ELECTION_HELPLINES.length);
      expect(guidance.helplines.every((h) => h.isOfficialUrlValid)).toBe(true);
    });

    it('filters guidance links by category cleanly', () => {
      const accessibilityLinks = getOfficialVoterGuidanceAndHelplines({
        category: 'accessibility',
      });
      expect(accessibilityLinks.links.length).toBeGreaterThanOrEqual(1);
      expect(accessibilityLinks.links[0].url).toContain('persons-with-disabilities');
    });

    it('validates calendar dates and evaluates 90-day freshness accurately', () => {
      expect(isValidIsoDate('2026-12-17')).toBe(true);
      expect(isValidIsoDate('2026-02-30')).toBe(false);
      expect(isValidIsoDate('invalid')).toBe(false);

      expect(evaluateSourceFreshness('2026-12-01', '2026-12-17').status).toBe('FRESH');
      expect(evaluateSourceFreshness('2026-01-01', '2026-12-17').status).toBe('STALE');
      expect(evaluateSourceFreshness('not-a-date', '2026-12-17').status).toBe('INVALID');
    });
  });

  describe('Queue Arrangements, Accessibility Assistance Rules & Identification Alternatives', () => {
    it('explains queue arrangements, closing-hour queue protection, and Rule 49N companion rules', () => {
      const rules = getVoterAssistanceAndQueueRules();

      expect(rules.queueRules.length).toBe(QUEUE_ARRANGEMENT_RULES.length);
      expect(rules.assistanceRules.length).toBe(ACCESSIBILITY_AND_ASSISTANCE_RULES.length);

      expect(rules.rule49NSummary.companionMinimumAge).toBe(18);
      expect(rules.rule49NSummary.maxVotersPerCompanionPerDay).toBe(1);
      expect(rules.rule49NSummary.requiresSignedSecrecyDeclaration).toBe(true);

      const queueIds = rules.queueRules.map((q) => q.id);
      expect(queueIds).toContain('priority-entry-no-wait');
      expect(queueIds).toContain('closing-hour-queue-protection');
      expect(queueIds).toContain('live-queue-transparency');
    });

    it('filters assistance rules for specific accessibility needs while preserving statutory remedies', () => {
      const result = getVoterAssistanceAndQueueRules({
        needTypes: [
          ACCESSIBILITY_NEED_TYPES.COMPANION_RULE_49N,
          ACCESSIBILITY_NEED_TYPES.WHEELCHAIR_RAMP,
        ],
      });

      const ids = result.assistanceRules.map((r) => r.id);
      expect(ids).toContain(ACCESSIBILITY_NEED_TYPES.COMPANION_RULE_49N);
      expect(ids).toContain(ACCESSIBILITY_NEED_TYPES.WHEELCHAIR_RAMP);
      expect(ids).toContain('special-polling-day-remedies');
      expect(ids).not.toContain(ACCESSIBILITY_NEED_TYPES.PREGNANT_OR_INFANT_PRIORITY);
    });

    it('lists EPIC plus all 12 ECI-approved alternative photo ID documents', () => {
      expect(IDENTIFICATION_ALTERNATIVES.length).toBe(13);

      const withEpic = getIdentificationAlternatives({ hasEpic: true });
      expect(withEpic.readinessStatus).toBe('READY_WITH_EPIC');
      expect(withEpic.voterSlipAloneSufficient).toBe(false);
      expect(withEpic.electoralRollListingMandatory).toBe(true);
      expect(withEpic.alternativeDocuments.length).toBe(12);

      const withPassport = getIdentificationAlternatives({
        hasEpic: false,
        availableDocumentId: 'indian_passport',
      });
      expect(withPassport.readinessStatus).toBe('READY_WITH_APPROVED_ALTERNATIVE');
      expect(withPassport.matchedDocument?.label).toBe('Indian Passport');

      const withInvalid = getIdentificationAlternatives({
        hasEpic: false,
        availableDocumentId: 'gym_membership',
      });
      expect(withInvalid.readinessStatus).toBe('UNRECOGNIZED_DOCUMENT');
    });
  });

  describe('Verified Polling-Station Filtering & Live Queue Feed Labelling', () => {
    it('labels live queue data unavailable whenever no official live feed exists', () => {
      expect(evaluateLiveQueueStatus(null).queueStatus).toBe(OFFICIAL_QUEUE_STATUS.UNAVAILABLE);
      expect(evaluateLiveQueueStatus(null).isLiveQueueAvailable).toBe(false);
      expect(evaluateLiveQueueStatus(null).label).toBe(LIVE_QUEUE_UNAVAILABLE_LABEL);

      // Unofficial / non-.gov.in feed must be rejected and labeled unavailable
      const unofficial = evaluateLiveQueueStatus({
        hasOfficialLiveFeed: true,
        feedStatus: 'LIVE',
        officialQueueFeedUrl: 'https://crowd-queue.example.com/feed',
        feedLastUpdatedAt: '2026-12-17T10:00:00Z',
        votersInQueue: 12,
      });
      expect(unofficial.queueStatus).toBe(OFFICIAL_QUEUE_STATUS.UNAVAILABLE);
      expect(unofficial.isLiveQueueAvailable).toBe(false);
      expect(unofficial.votersInQueue).toBeNull();
      expect(unofficial.label).toBe(LIVE_QUEUE_UNAVAILABLE_LABEL);
    });

    it('labels stale official queue feeds unavailable and accepts fresh official live feeds', () => {
      const stale = evaluateLiveQueueStatus(
        {
          hasOfficialLiveFeed: true,
          feedStatus: 'LIVE',
          officialQueueFeedUrl: 'https://ceodelhi.gov.in/api/queue/part14',
          feedLastUpdatedAt: '2026-12-17T08:00:00Z',
          votersInQueue: 25,
        },
        '2026-12-17T10:00:00Z',
      );
      expect(stale.queueStatus).toBe(OFFICIAL_QUEUE_STATUS.UNAVAILABLE);
      expect(stale.reason).toBe('official_feed_stale');
      expect(stale.label).toBe(LIVE_QUEUE_UNAVAILABLE_LABEL);

      const live = evaluateLiveQueueStatus(
        {
          hasOfficialLiveFeed: true,
          feedStatus: 'LIVE',
          officialQueueFeedUrl: 'https://ceodelhi.gov.in/api/queue/part14',
          feedLastUpdatedAt: '2026-12-17T09:50:00Z',
          votersInQueue: 18,
          estimatedWaitMinutes: 12,
        },
        '2026-12-17T10:00:00Z',
      );
      expect(live.queueStatus).toBe(OFFICIAL_QUEUE_STATUS.LIVE);
      expect(live.isLiveQueueAvailable).toBe(true);
      expect(live.votersInQueue).toBe(18);
      expect(live.estimatedWaitMinutes).toBe(12);
    });

    it('shows ONLY verified official polling-station records and excludes unverified/crowd-sourced/stale stations', () => {
      const customStations = [
        ...SAMPLE_VERIFIED_POLLING_STATIONS,
        {
          stationId: 'UNVERIFIED-1',
          stateCode: 'DL',
          stationName: 'Crowd-reported Booth',
          address: 'Somewhere in Delhi',
          verificationStatus: STATION_VERIFICATION_STATUSES.CROWD_SOURCED,
          officialSourceUrl: 'https://electoralsearch.eci.gov.in',
          lastVerifiedAt: '2026-12-17',
        },
        {
          stationId: 'UNOFFICIAL-URL-1',
          stateCode: 'DL',
          stationName: 'Blog Listed Booth',
          address: 'Connaught Place, New Delhi',
          verificationStatus: STATION_VERIFICATION_STATUSES.VERIFIED,
          officialSourceUrl: 'https://unofficial-elections.org/booth',
          lastVerifiedAt: '2026-12-17',
        },
        {
          stationId: 'STALE-1',
          stateCode: 'DL',
          stationName: 'Old 2024 Record',
          address: 'Karol Bagh, New Delhi',
          verificationStatus: STATION_VERIFICATION_STATUSES.VERIFIED,
          officialSourceUrl: 'https://electoralsearch.eci.gov.in',
          lastVerifiedAt: '2025-01-01',
        },
      ];

      const result = getVerifiedPollingStations({
        stations: customStations,
        referenceDate: '2026-12-17',
      });

      expect(result.showsVerifiedStationsOnly).toBe(true);
      expect(result.verifiedCount).toBe(2);
      expect(result.excludedUnverifiedCount).toBe(3);
      expect(result.verifiedStations.every((s) => s.liveQueue.queueStatus === OFFICIAL_QUEUE_STATUS.UNAVAILABLE)).toBe(true);
      expect(result.verifiedStations.every((s) => s.liveQueue.label === LIVE_QUEUE_UNAVAILABLE_LABEL)).toBe(true);
    });

    it('rejects polling station records that embed vote choice fields during validation', () => {
      const validation = validatePollingStationRecord({
        stationId: 'DL-1',
        stationName: 'Govt School',
        address: 'Sector 1, Delhi',
        verificationStatus: STATION_VERIFICATION_STATUSES.VERIFIED,
        officialSourceUrl: 'https://electoralsearch.eci.gov.in',
        lastVerifiedAt: '2026-12-17',
        voteChoice: 'Forbidden',
      });

      expect(validation.isVerified).toBe(false);
      expect(validation.errors[0]).toContain('vote choice');
    });
  });

  describe('Overview & Safe JSON / Printable HTML Exports', () => {
    it('builds complete overview, JSON export, and XSS-escaped printable HTML', () => {
      const overview = getPollingDayVoterAssistanceOverview({
        hasEpic: true,
        stateCode: 'DL',
        accessibilityNeeds: [ACCESSIBILITY_NEED_TYPES.SENIOR_CITIZEN_PRIORITY],
      });

      expect(overview.metadata.issueNumber).toBe(3346);
      expect(overview.verifiedStations.length).toBe(1);
      expect(overview.verifiedStations[0].liveQueue.label).toBe(LIVE_QUEUE_UNAVAILABLE_LABEL);

      const jsonText = exportPollingDayGuideJson(overview);
      const parsed = JSON.parse(jsonText);
      expect(parsed.metadata.requestsVoteChoice).toBe(false);
      expect(parsed.metadata.storesBallotInformation).toBe(false);

      const html = buildPrintablePollingDayGuideHtml({
        hasEpic: true,
        stations: [
          {
            stationId: 'DL-XSS-TEST',
            stateCode: 'DL',
            stationName: '<script>alert("xss")</script>Booth 10',
            address: 'Ward 5 <img src=x onerror=alert(1)> Delhi',
            verificationStatus: STATION_VERIFICATION_STATUSES.VERIFIED,
            officialSourceUrl: 'https://electoralsearch.eci.gov.in',
            lastVerifiedAt: '2026-12-17',
          },
        ],
      });

      expect(html).not.toContain('<script>');
      expect(html).not.toContain('<img src=x');
      expect(html).toContain('&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;');
      expect(html).toContain(LIVE_QUEUE_UNAVAILABLE_LABEL);
    });
  });
});
