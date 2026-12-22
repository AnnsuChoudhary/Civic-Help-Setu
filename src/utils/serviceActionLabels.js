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
});
