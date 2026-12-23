export const services = {
  jobs: {
    goal: 'Find work',
    name: 'National Career Service',
    url: 'https://ncs.gov.in/',
    process: 'Choose Jobseekers and check your profile before searching for roles.',
    evidence: 'Use the confirmed role and dates to describe your internship accurately in your work history.',
    extra: 'Compare tasks in your supervisor letter with the job description.'
  },
  skills: {
    goal: 'Explore skill certification',
    name: 'Skill India Digital Hub enrolment guide',
    url: 'https://support.nsdcindia.org/portal/en/kb/articles/candidate-registration-enrollment-process-on-skill-india-digital-portal-sid',
    process: 'Look up the job role and scheme. Check assessment and certificate conditions with the training provider.',
    evidence: 'Compare the confirmed internship role with the skill course. Ask whether the provider accepts prior evidence.',
    extra: 'Ask the assessor which tasks in your supervisor letter demonstrate the skills being assessed.'
  },
  study: {
    goal: 'Continue training',
    name: 'SWAYAM course catalogue',
    url: 'https://swayam.gov.in/courses',
    process: 'Compare course prerequisites, dates and enrolment instructions.',
    evidence: 'Use your confirmed experience to choose a suitable course level. Ask the coordinator about prerequisites.',
    extra: 'Compare your supervisor’s task list with the syllabus to identify learning gaps.'
  }
};

export const issuance = { missing: 'Not requested', waiting: 'Requested', incomplete: 'Incomplete or incorrect', issued: 'Issued and complete' };
export const verification = { unchecked: 'Not checked', pending: 'Awaiting issuer', mismatch: 'Details do not match', confirmed: 'Confirmed by issuer' };
export const accounts = { unknown: 'Unsure', existing: 'Existing profile', changed: 'Contact details changed', new: 'Checked and found no profile' };
export const referrals = { planned: 'Planned', visited: 'Reviewed official process', referred: 'Referral made externally', followup: 'Follow-up needed' };

export const empty = { certificate: 'missing', check: 'unchecked', letter: false, routes: {} };
export const initialRoute = { account: 'unknown', referral: 'planned', unavailable: false };

export function certificateAdvice(plan) {
  switch (plan.certificate) {
    case 'missing': return 'Ask the host for a completion certificate.';
    case 'waiting': return 'Follow up with the host and keep the request acknowledgement.';
    case 'incomplete': return 'Ask the host to correct missing or incorrect details before using the certificate.';
    case 'issued':
      if (plan.check === 'confirmed') return 'You recorded issuer confirmation. Share only evidence the receiving service requests.';
      if (plan.check === 'mismatch') return 'Resolve the mismatch with the issuer before relying on this certificate.';
      return 'Check the role and dates with the issuing host or its official verification service.';
    default: return 'Check the certificate with the host.';
  }
}

const access = {
  unknown: 'Check for an existing account using the official sign-in or help option before registering.',
  existing: 'Sign in to your existing profile. Avoid creating a second account.',
  changed: 'Pause registration. Ask official support to recover or update your existing profile before continuing.',
  new: 'Use the official registration process only if a profile is needed and you have checked for an existing one.'
};

export function steps(plan, key) {
  const route = plan.routes[key];
  const service = services[key];
  return [
    route.unavailable && 'Portal unavailable. Retry the official link later. Check for a receipt before resubmitting.',
    access[route.account],
    service.process,
    plan.certificate === 'issued' && plan.check === 'confirmed'
      ? service.evidence : 'Explore options without claiming a verified certificate.',
    plan.letter && service.extra
  ].filter(Boolean);
}

export const disclaimer = 'Self-reported plan only. Internship completion guarantees neither employment nor certification. Receiving services decide what they accept.';

export function summary(plan) {
  const lines = ['Internship handoff plan', disclaimer, '',
    'Certificate — ' + issuance[plan.certificate], 'Verification — ' + verification[plan.check],
    certificateAdvice(plan), 'Issuer-confirmed supervisor letter — ' + (plan.letter ? 'Yes' : 'Not recorded')];
  for (const [key, service] of Object.entries(services)) {
    const route = plan.routes[key];
    if (!route) continue;
    lines.push('', service.goal + ' · ' + service.name, service.url,
      'Profile — ' + accounts[route.account], 'Referral — ' + referrals[route.referral], ...steps(plan, key));
  }
  return lines.join('\n');
}
