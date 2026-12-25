/**
 * Canonical labels for the primary actions used throughout the service journey.
 *
 * Keep these short and verb-led so the same action is predictable on cards,
 * eligibility entry points, and official-source links. Labels describe the
 * immediate action only; they do not imply approval or application submission.
 */
export const SERVICE_ACTION_LABELS = Object.freeze({
  openGuide: 'View service guide',
  checkEligibility: 'Check eligibility',
  viewDocuments: 'View required documents',
  visitOfficialPortal: 'Visit official portal',
  viewApplicationSteps: 'Review application steps',
  checkRequiredDocuments: 'Review required documents',
  findServiceCentre: 'Find a service centre',
  trackRequest: 'Check application status',
  prepareGrievance: 'Prepare a grievance',
  downloadChecklist: 'Download preparation checklist',
  giveFeedback: 'Share feedback about this guide',
  compareOptions: 'Compare available service options',
  saveGuide: 'Save this service guide',
  reportOutdatedInfo: 'Report outdated information',
});

export const getServiceActionLabel = (action) => {
  return SERVICE_ACTION_LABELS[action] || '';
};

export const isKnownServiceAction = (action) => {
  return Object.prototype.hasOwnProperty.call(SERVICE_ACTION_LABELS, action);
};

export const SERVICE_ACTION_GUIDANCE = Object.freeze({
  openGuide: 'Opens the service information and step-by-step guide.',
  checkEligibility: 'Opens the eligibility checker; results are guidance, not an official decision.',
  viewDocuments: 'Takes the visitor to the service document requirements.',
  visitOfficialPortal: 'Opens the external official or authorised service destination.',
  viewApplicationSteps: 'Shows preparation steps; it does not submit an application.',
  checkRequiredDocuments: 'Reviews documents listed by the guide before you contact the authority.',
  findServiceCentre: 'Opens nearby service-centre information; location permission is optional.',
  trackRequest: 'Opens available tracking guidance; a status is not guaranteed to be live.',
  prepareGrievance: 'Opens a preparation worksheet; it does not file a complaint.',
  downloadChecklist: 'Downloads or opens a checklist for offline preparation.',
  giveFeedback: 'Opens the feedback form without requesting identity documents.',
  compareOptions: 'Shows a side-by-side comparison of listed service routes.',
  saveGuide: 'Adds the guide to the visitor saved-items area when available.',
  reportOutdatedInfo: 'Opens the feedback route for reporting a stale source or instruction.'
});

/**
 * Resolve a label and its accessible description together so controls expose
 * the same intent to sighted users and assistive technology.
 */
export const getServiceActionPresentation = (action, fallback = 'Open service information') => {
  const knownAction = isKnownServiceAction(action);
  const label = knownAction ? getServiceActionLabel(action) : fallback;
  const description = knownAction
    ? SERVICE_ACTION_GUIDANCE[action]
    : 'Opens the relevant civic service information.';

  return Object.freeze({
    label,
    ariaLabel: label,
    title: description,
    description,
    isKnownAction: knownAction,
    action
  });
};

/** Keep labels imperative and specific; avoid ambiguous one-word controls. */
export const validateServiceActionLabels = () => {
  const entries = Object.entries(SERVICE_ACTION_LABELS);
  const normalized = entries.map(([, label]) => label.trim().toLowerCase());
  const duplicateLabels = normalized.filter((label, index) => normalized.indexOf(label) !== index);
  const incompleteGuidance = entries
    .filter(([key]) => !SERVICE_ACTION_GUIDANCE[key])
    .map(([key]) => key);

  return {
    isValid: duplicateLabels.length === 0 && incompleteGuidance.length === 0,
    duplicateLabels: [...new Set(duplicateLabels)],
    incompleteGuidance
  };
};

/**
 * Provide a stable label for components that render actions from dynamic data.
 * Unknown keys receive a safe generic label rather than an empty button.
 */
export const getSafeServiceActionLabel = (action, fallback = 'Open service information') => {
  const presentation = getServiceActionPresentation(action, fallback);
  return presentation.label || fallback;
};

/**
 * Return guidance for a rendered action without exposing internal action keys.
 * Consumers can attach this string to title, aria-description or helper text.
 */
export const getServiceActionDescription = (action) => {
  if (!isKnownServiceAction(action)) {
    return 'Opens the relevant civic service information.';
  }
  return SERVICE_ACTION_GUIDANCE[action];
};

/**
 * Identify controls that navigate to an external authority so callers can
 * apply the appropriate external-link treatment and warning copy.
 */
export const isExternalServiceAction = (action) => (
  action === 'visitOfficialPortal'
);

/**
 * Identify preparation-only controls that must not be presented as submissions.
 */
export const isPreparationOnlyServiceAction = (action) => (
  ['viewApplicationSteps', 'checkRequiredDocuments', 'prepareGrievance', 'downloadChecklist'].includes(action)
);
