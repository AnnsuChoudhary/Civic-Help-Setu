import { describe, it, expect } from 'vitest';
import {
  ISSUE_3343_METADATA,
  ELECTION_NOTIFICATION_DEPENDENCY_NOTICE,
  NO_DEPLOYMENT_COLLECTION_NOTICE,
  VOTER_CATEGORY_GROUPS,
  OFFICIAL_AUTHORITY_LINKS,
  STATUTORY_FORMS_CATALOG,
  POSTAL_BALLOT_RETURN_RULES,
  validateOfficialSourceUrl,
  isValidIsoDate,
  evaluateSourceFreshness,
  enforceNoServiceOrDeploymentDetails,
  getSeparatedVoterCategories,
  getCategoryFormsAndDeadlines,
  getOfficialAuthorityLinks,
  evaluateElectionNotificationContext,
  generateProcedureChecklist,
  buildServiceAndPostalBallotExplainer,
  exportServicePostalBallotGuideJson,
  buildPrintableServicePostalBallotHtml,
} from './issue3343ServiceVoterPostalBallotService';

describe('Service Voter and Postal Ballot Eligibility Procedure Explainer (#3343)', () => {
  describe('Metadata and Mandatory Notices', () => {
    it('enforces zero service/deployment collection and non-partisan defaults', () => {
      expect(ISSUE_3343_METADATA.issueNumber).toBe(3343);
      expect(ISSUE_3343_METADATA.collectsServiceOrDeploymentDetails).toBe(false);
      expect(ISSUE_3343_METADATA.collectsSensitivePII).toBe(false);
      expect(ISSUE_3343_METADATA.storesVoteChoice).toBe(false);
      expect(ISSUE_3343_METADATA.nonPartisan).toBe(true);
      expect(ELECTION_NOTIFICATION_DEPENDENCY_NOTICE).toMatch(/applicable election notification/i);
      expect(NO_DEPLOYMENT_COLLECTION_NOTICE).toMatch(/service|deployment/i);
    });
  });

  describe('URL, Calendar Date, and Freshness Validators', () => {
    it('accepts strictly HTTPS .gov.in and .nic.in URLs', () => {
      expect(validateOfficialSourceUrl('https://servicevoter.eci.gov.in')).toBe(true);
      expect(validateOfficialSourceUrl('https://etpbms.eci.gov.in/')).toBe(true);
      expect(validateOfficialSourceUrl('https://www.indiacode.nic.in')).toBe(true);
      expect(validateOfficialSourceUrl('http://servicevoter.eci.gov.in')).toBe(false);
      expect(validateOfficialSourceUrl('https://unofficial-voter-help.com')).toBe(false);
      expect(validateOfficialSourceUrl('')).toBe(false);
    });

    it('rejects impossible calendar dates and accepts real ISO dates', () => {
      expect(isValidIsoDate('2026-12-17')).toBe(true);
      expect(isValidIsoDate('2026-02-29')).toBe(false);
      expect(isValidIsoDate('2026-13-01')).toBe(false);
      expect(isValidIsoDate('17-12-2026')).toBe(false);
    });

    it('evaluates 90-day freshness window accurately', () => {
      expect(evaluateSourceFreshness('2026-12-01', '2026-12-17')).toEqual({
        status: 'FRESH',
        isFresh: true,
        ageDays: 16,
      });
      expect(evaluateSourceFreshness('2026-01-01', '2026-12-17').status).toBe('STALE');
      expect(evaluateSourceFreshness('invalid', '2026-12-17').status).toBe('INVALID');
    });
  });

  describe('Zero Service / Deployment Detail Collection Guardrail', () => {
    it('strips prohibited service, unit, deployment, and PII fields in sanitize mode', () => {
      const result = enforceNoServiceOrDeploymentDetails({
        categoryId: 'armed_forces',
        serviceNumber: 'JC-123456',
        rank: 'Subedar',
        unitName: '14 Infantry Battalion',
        deploymentLocation: 'Forward Border Sector',
        embassyPost: 'High Commission London',
        etpbmsPin: '998877',
        aadhaar: '1234 5678 9012',
        epicNumber: 'ABC1234567',
        notes: 'Check Form 2 deadline',
      });

      expect(result.hasViolation).toBe(true);
      expect(result.collectsServiceOrDeploymentDetails).toBe(false);
      expect(result.blockedServiceDeploymentFields).toEqual([
        'serviceNumber',
        'rank',
        'unitName',
        'deploymentLocation',
        'embassyPost',
        'etpbmsPin',
      ]);
      expect(result.blockedPiiFields).toEqual(['aadhaar', 'epicNumber']);
      expect(result.sanitized).toEqual({
        categoryId: 'armed_forces',
        notes: 'Check Form 2 deadline',
      });
    });

    it('detects service/deployment and PII patterns inside free-text fields', () => {
      const result = enforceNoServiceOrDeploymentDetails({
        categoryId: 'state_armed_police_outside_state',
        comment: 'Deployed at: Border Outpost 4',
        contactNote: 'Call 9876543210 or email user@example.com',
        arrayNotes: ['Unit: 7th Battalion', 'Safe note'],
      });

      expect(result.hasViolation).toBe(true);
      expect(result.blockedServiceDeploymentFields).toContain('comment');
      expect(result.blockedServiceDeploymentFields).toContain('arrayNotes');
      expect(result.blockedPiiFields).toContain('contactNote');
      expect(result.sanitized.arrayNotes).toEqual(['Safe note']);
    });

    it('throws in strict mode when service/deployment details or PII are provided', () => {
      expect(() =>
        enforceNoServiceOrDeploymentDetails(
          { unitCode: 'UNIT-99' },
          { rejectOnViolation: true },
        ),
      ).toThrow(/service or deployment details/i);

      expect(() =>
        enforceNoServiceOrDeploymentDetails(
          { voteChoice: 'Candidate X' },
          { rejectOnViolation: true },
        ),
      ).toThrow(/sensitive PII or vote choices/i);

      expect(() => enforceNoServiceOrDeploymentDetails([])).toThrow(/non-null plain object/);
    });
  });

  describe('Category Separation (Service vs Absentee vs Other Special Categories)', () => {
    it('separates Service Voters, Eligible Absentee Voters, and Other Special Categories cleanly', () => {
      const separated = getSeparatedVoterCategories();

      expect(separated.electionNotificationDependencyNotice).toBe(
        ELECTION_NOTIFICATION_DEPENDENCY_NOTICE,
      );
      expect(separated.serviceVoters.map((c) => c.id)).toEqual([
        'armed_forces',
        'state_armed_police_outside_state',
        'govt_employees_posted_abroad',
      ]);
      expect(separated.absenteeVoters.map((c) => c.id)).toEqual([
        'absentee_senior_citizen_85_plus',
        'absentee_pwd',
        'absentee_essential_services',
        'absentee_covid_notified',
      ]);
      expect(separated.otherSpecialCategories.map((c) => c.id)).toEqual([
        'voters_on_election_duty',
        'special_voters_declared_office',
        'preventive_detention_electors',
        'notified_electors_migrants',
      ]);
      expect(separated.nonEligibleClarifications.map((c) => c.id)).toContain(
        'overseas_nri_electors',
      );
    });

    it('supports filtering by group and reflects current 85+ senior citizen rule', () => {
      const absenteeOnly = getSeparatedVoterCategories({
        group: VOTER_CATEGORY_GROUPS.ABSENTEE_VOTERS,
      });
      expect(absenteeOnly.serviceVoters).toEqual([]);
      expect(absenteeOnly.otherSpecialCategories).toEqual([]);
      expect(absenteeOnly.absenteeVoters.length).toBe(4);
      const senior = absenteeOnly.absenteeVoters.find(
        (c) => c.id === 'absentee_senior_citizen_85_plus',
      );
      expect(senior.title).toContain('85 Years and Above');
      expect(senior.ballotApplicationForm).toBe('Form 12D');
    });
  });

  describe('Category-Specific Forms, Deadlines, and Official Authority Links', () => {
    it('maps every category to its specific statutory forms and deadlines', () => {
      const data = getCategoryFormsAndDeadlines();
      const byId = Object.fromEntries(data.categories.map((c) => [c.categoryId, c]));

      expect(byId.armed_forces.registrationForm).toBe('Form 2');
      expect(byId.armed_forces.ballotApplicationForm).toContain('Form 13F');
      expect(byId.state_armed_police_outside_state.registrationForm).toBe('Form 2A');
      expect(byId.govt_employees_posted_abroad.registrationForm).toBe('Form 3');
      expect(byId.absentee_senior_citizen_85_plus.postalOrProxyDeadline).toMatch(/5 days/i);
      expect(byId.absentee_essential_services.ballotApplicationForm).toContain('Form 12D');
      expect(byId.voters_on_election_duty.ballotApplicationForm).toContain('Form 12');
      expect(byId.voters_on_election_duty.ballotApplicationForm).toContain('Form 12A');
      expect(byId.special_voters_declared_office.registrationForm).toBe('Form 1');
      expect(byId.special_voters_declared_office.ballotApplicationForm).toBe('Form 12');
      expect(byId.preventive_detention_electors.postalOrProxyDeadline).toMatch(/15 days/i);
      expect(byId.notified_electors_migrants.ballotApplicationForm).toContain('Form 12C');

      expect(STATUTORY_FORMS_CATALOG.FORM_13_RETURN_PACKET.formCode).toContain('13A');
      expect(POSTAL_BALLOT_RETURN_RULES.steps.length).toBeGreaterThanOrEqual(6);
    });

    it('returns only verified HTTPS .gov.in/.nic.in official links', () => {
      const all = getOfficialAuthorityLinks();
      expect(all.excludedInvalidCount).toBe(0);
      expect(all.links.length).toBe(OFFICIAL_AUTHORITY_LINKS.length);
      expect(all.nationalVoterHelpline).toBe('1950');
      for (const link of all.links) {
        expect(validateOfficialSourceUrl(link.url)).toBe(true);
        expect(link.freshness.isFresh).toBe(true);
      }

      const serviceLinks = getOfficialAuthorityLinks({
        group: VOTER_CATEGORY_GROUPS.SERVICE_VOTERS,
      });
      expect(serviceLinks.links.map((l) => l.id)).toContain('eci-service-voter-portal');
      expect(serviceLinks.links.map((l) => l.id)).toContain('eci-etpbms-portal');
    });
  });

  describe('Election Notification Dependency Evaluation', () => {
    it('warns explicitly when no verified election notification is supplied', () => {
      const res = evaluateElectionNotificationContext(null);
      expect(res.hasVerifiedNotification).toBe(false);
      expect(res.status).toBe('UNSPECIFIED_CHECK_OFFICIAL_NOTIFICATION');
      expect(res.notice).toBe(ELECTION_NOTIFICATION_DEPENDENCY_NOTICE);
    });

    it('validates official notification metadata and computes 5-day Form 12D window', () => {
      const res = evaluateElectionNotificationContext({
        electionName: 'Lok Sabha General Election 2026',
        electionType: 'lok_sabha_general',
        notificationDate: '2026-12-10',
        officialNotificationUrl: 'https://www.eci.gov.in/notifications/ls-2026',
        lastVerifiedAt: '2026-12-15',
      });

      expect(res.hasVerifiedNotification).toBe(true);
      expect(res.status).toBe('VERIFIED_ELECTION_NOTIFICATION');
      expect(res.computedForm12DDeadline).toBe('2026-12-15');
      expect(res.notice).toBe(ELECTION_NOTIFICATION_DEPENDENCY_NOTICE);
    });

    it('rejects unofficial notification URLs, stale dates, or embedded deployment fields', () => {
      const res = evaluateElectionNotificationContext({
        electionName: 'Test Election',
        notificationDate: '2026-02-30',
        officialNotificationUrl: 'http://fake-election-blog.com',
        lastVerifiedAt: '2025-01-01',
        deploymentLocation: 'Sensitive Sector',
      });

      expect(res.hasVerifiedNotification).toBe(false);
      expect(res.status).toBe('INVALID_OR_UNVERIFIED_NOTIFICATION');
      expect(res.errors.length).toBeGreaterThanOrEqual(4);
    });
  });

  describe('Checklist Generation, Unified Explainer, JSON & Printable HTML', () => {
    it('builds a category checklist without collecting service/deployment details', () => {
      const checklist = generateProcedureChecklist({
        categoryId: 'absentee_pwd',
        serviceNumber: 'SHOULD-BE-STRIPPED',
        battalion: 'SHOULD-BE-STRIPPED',
      });

      expect(checklist.collectsServiceOrDeploymentDetails).toBe(false);
      expect(checklist.blockedServiceDeploymentFields).toEqual([
        'serviceNumber',
        'battalion',
      ]);
      expect(checklist.ballotApplicationForm).toBe('Form 12D');
      expect(checklist.checklistSteps.length).toBeGreaterThanOrEqual(5);
      expect(checklist.electionNotificationDependencyNotice).toBe(
        ELECTION_NOTIFICATION_DEPENDENCY_NOTICE,
      );
    });

    it('supports election-duty EDC checklist guidance and rejects unsupported categories', () => {
      const edc = generateProcedureChecklist({ categoryId: 'voters_on_election_duty' });
      expect(edc.checklistSteps.join(' ')).toMatch(/Form 12B Election Duty Certificate/i);

      expect(() =>
        generateProcedureChecklist({ categoryId: 'unknown_category' }),
      ).toThrow(/Unsupported voter categoryId/);
    });

    it('builds complete explainer, exports clean JSON, and renders XSS-escaped HTML', () => {
      const explainer = buildServiceAndPostalBallotExplainer({
        categoryId: 'armed_forces',
        unitName: 'Redacted Unit',
        electionNotification: {
          electionName: 'Assembly Bye-Election <script>alert(1)</script>',
          notificationDate: '2026-12-10',
          officialNotificationUrl: 'https://www.eci.gov.in/bye-election-notice',
          lastVerifiedAt: '2026-12-16',
        },
      });

      expect(explainer.blockedServiceDeploymentFields).toEqual(['unitName']);
      expect(explainer.separatedCategories.serviceVoters.length).toBe(3);
      expect(explainer.separatedCategories.absenteeVoters.length).toBe(4);
      expect(explainer.separatedCategories.otherSpecialCategories.length).toBe(4);

      const jsonText = exportServicePostalBallotGuideJson(explainer);
      const parsed = JSON.parse(jsonText);
      expect(parsed.metadata.issueNumber).toBe(3343);
      expect(jsonText).not.toContain('Redacted Unit');

      const html = buildPrintableServicePostalBallotHtml(explainer);
      expect(html).toContain('<!DOCTYPE html>');
      expect(html).toContain('Service Voters');
      expect(html).toContain('Eligible Absentee Voters');
      expect(html).toContain('Other Special Categories');
      expect(html).toContain(ELECTION_NOTIFICATION_DEPENDENCY_NOTICE);
      expect(html).not.toContain('<script>alert(1)</script>');
    });
  });
});
