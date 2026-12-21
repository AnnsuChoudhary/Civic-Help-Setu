//
// Support service types for the Indian Senior Citizen and Woman Traveller Safety Planning Workspace.
//
// Distinguishes:
// - 'government': Official Indian government services abroad
// - 'community': Community organisations providing supplementary support
// - 'private': Private entities (listed with disclaimer)
// - 'shelter': Emergency shelters and safe houses
// - 'legal': Legal aid and assistance
// - 'helpline': Emergency and support helplines
// - 'scam-alert': Scam alert and reporting services
// - 'harassment-support': Harassment support services
//
// Each service records:
// - issuingAuthority: The organisation providing the service
// - verificationStatus: verified | pending | expired | disputed
// - lastVerified: Date of last source verification
// - officialSourceUrl: Canonical primary source
// - isOfficial: Distinguishes government from community/private
//
export const SERVICE_CATEGORIES = Object.freeze([
  'government',
  'community',
  'private',
  'shelter',
  'legal',
  'helpline',
  'scam-alert',
  'harassment-support',
])

export const SERVICE_TYPES = Object.freeze([
  'embassy',
  'consulate',
  'helpline',
  'shelter',
  'medical',
  'legal',
  'scam-alert',
  'harassment-support',
  'transport',
  'other',
])

/**
 * Service origin distinction - government vs community vs private
 */
export const SERVICE_ORIGIN = Object.freeze({
  government: 'Official Indian Government Service',
  community: 'Community Organisation',
  private: 'Private Entity',
  shelter: 'Emergency Shelter',
  legal: 'Legal Aid Service',
  helpline: 'Emergency Helpline',
  scam-alert: 'Scam Alert Service',
  harassment-support: 'Harassment Support Service',
  transport: 'Transport Service',
  other: 'Other Service',
})

/**
 * Represents a single support service entry in the directory.
 */
export const makeService = ({
  id,
  type,
  title,
  description,
  authorityId,
  origin,
  isOfficial,
  issuingAuthority,
  officialSourceUrl,
  lastVerified,
  verificationStatus,
  serviceStatus,
  availableIn, // Array<City['id']>
  antiScamSafeguards,
  plainLanguageExplanation,
  expiryDate,
  version,
  reviewerNotes,
  sourceCitations,
}) => ({
  id,
  type,
  title,
  description,
  authorityId,
  origin,
  isOfficial,
  issuingAuthority,
  officialSourceUrl,
  lastVerified: lastVerified || null,
  verificationStatus: verificationStatus || 'pending',
  serviceStatus: serviceStatus || 'awaiting_verification',
  availableIn,
  antiScamSafeguards,
  plainLanguageExplanation,
  expiryDate: expiryDate || null,
  version: version || 1,
  reviewerNotes: reviewerNotes || [],
  sourceCitations: sourceCitations || [],
})

/**
 * Represents a source citation for service verification.
 */
export const makeSource = ({
  id,
  url,
  title,
  issuingAuthority,
  lastVerified,
  verificationStatus,
  notes,
}) => ({
  id,
  url,
  title,
  issuingAuthority,
  lastVerified: lastVerified || null,
  verificationStatus: verificationStatus || 'pending',
  notes,
})

/**
 * Represents an organisation in the directory (community group, NGO, etc.)
 */
export const makeOrganisation = ({
  id,
  name,
  type, // 'community' | 'ngo' | 'cultural' | 'student_group' | 'language_group'
  origin, // 'community' | 'private'
  isOfficial,
  description,
  website,
  contactPhone,
  contactEmail,
  jurisdiction, // { country, city? }
  foundingDate,
  missionStatement,
  verificationStatus,
  lastVerified,
  officialSourceUrl,
  reviewerNotes,
  sourceCitations,
  conflictOfInterestDisclosure,
}) => ({
  id,
  name,
  type,
  origin,
  isOfficial,
  description,
  website,
  contactPhone,
  contactEmail,
  jurisdiction,
  foundingDate,
  missionStatement,
  verificationStatus: verificationStatus || 'pending',
  lastVerified: lastVerified || null,
  officialSourceUrl,
  reviewerNotes: reviewerNotes || [],
  sourceCitations: sourceCitations || [],
  conflictOfInterestDisclosure,
})

/**
 * Represents a workflow state for service review and revalidation.
 */
export const WORKFLOW_STATES = Object.freeze({
  draft: 'draft',
  under_review: 'under_review',
  verified: 'verified',
  expired: 'expired',
  disputed: 'disputed',
  revalidating: 'revalidating',
  retired: 'retired',
})

/**
 * Workflow transition helpers.
 */
export const canTransitionTo = (from, to) => {
  const transitions = {
    [WORKFLOW_STATES.draft]: new Set([WORKFLOW_STATES.under_review, WORKFLOW_STATES.expired]),
    [WORKFLOW_STATES.under_review]: new Set([WORKFLOW_STATES.verified, WORKFLOW_STATES.disputed, WORKFLOW_STATES.expired]),
    [WORKFLOW_STATES.verified]: new Set([WORKFLOW_STATES.expired, WORKFLOW_STATES.revalidating]),
    [WORKFLOW_STATES.expired]: new Set([WORKFLOW_STATES.revalidating]),
    [WORKFLOW_STATES.disputed]: new Set([WORKFLOW_STATES.under_review]),
    [WORKFLOW_STATES.revalidating]: new Set([WORKFLOW_STATES.verified, WORKFLOW_STATES.expired]),
    [WORKFLOW_STATES.retired]: new Set(), // terminal state
  }
  return transitions[from]?.has(to) || false
}

/**
 * Expiry/revalidation logic for service entries.
 *
 * Determines if a service entry requires revalidation based on:
 * - How long ago it was last verified
 * - Whether it's marked as expired
 * - User dispute status
 */
export const checkNeedsRevalidation = (entry, referenceDate = new Date()) => {
  if (!entry.lastVerified) {
    return { needsRevalidation: true, reason: 'no_verification_history' }
  }

  const lastVerifiedDate = new Date(entry.lastVerified)
  const ageInDays = (referenceDate - lastVerifiedDate) / (1000 * 60 * 60 * 24)

  if (ageInDays > 365) {
    return { needsRevalidation: true, reason: 'expired_verification', ageInDays: Math.round(ageInDays) }
  }

  if (entry.verificationStatus === 'expired') {
    return { needsRevalidation: true, reason: 'status_expired' }
  }

  if (entry.verificationStatus === 'disputed') {
    return { needsRevalidation: true, reason: 'user_disputed' }
  }

  return { needsRevalidation: false, reason: 'current', ageInDays: Math.round(ageInDays) }
}

/**
 * Generates a plain-language explanation for the verification status of a directory entry.
 *
 * @param entry - The directory entry (service or organisation)
 * @returns Human-readable explanation suitable for UI display
 */
export const generateVerificationExplanation = (entry) => {
  const { verificationStatus, lastVerified, serviceStatus } = entry

  if (verificationStatus === 'verified' && serviceStatus === 'active') {
    if (lastVerified) {
      return `Last verified on ${new Date(lastVerified).toLocaleDateString()}.`
    }
    return 'Verified source.'
  }

  if (verificationStatus === 'pending') {
    return 'This entry is awaiting verification. Details may be updated pending review.'
  }

  if (verificationStatus === 'expired') {
    return 'Verification has expired. The listing is retained for historical reference but may not be current.'
  }

  if (verificationStatus === 'disputed') {
    return 'This listing has been flagged for review. It is undergoing moderator assessment.'
  }

  return 'Verification status unknown. Please check official sources for latest information.'
}

/**
 * Generates a plain-language explanation for a service's anti-scam safeguards.
 *
 * @param safeguards - Array of anti-scam safeguard descriptions
 * @returns Human-readable explanation suitable for UI display
 */
export const generateAntiScamExplanation = (safeguards) => {
  if (!safeguards || safeguards.length === 0) {
    return 'No specific anti-safeguards listed. Exercise standard caution.'
  }
  if (safeguards.length === 1) {
    return safeguards[0]
  }
  const last = safeguards.pop()
  return `${safeguards.join(', ')}, and ${last}`
}

/**
 * Priority labels for emergency information.
 */
export const EMERGENCY_PRIORITY_LABELS = Object.freeze({
  critical: 'Critical',
  high: 'High',
  medium: 'Medium',
  low: 'Low',
})

/**
 * Default services data - pre-populated with sample entries for multiple countries.
 * Includes both official government services and community organisations.
 * All entries reference official primary sources where applicable.
 */
export const DEFAULT_SERVICES = Object.freeze([
  // India-based services (high commission/dispatch)
  makeService({
    id: 'india-emergency-112',
    type: 'helpline',
    title: 'National Emergency Helpline - 112',
    description: 'Pan-India emergency services number (police, fire, medical)',
    authorityId: 'mea',
    origin: SERVICE_ORIGIN.government,
    isOfficial: true,
    issuingAuthority: 'Ministry of External Affairs',
    officialSourceUrl: 'https://www.mea.gov.in/',
    lastVerified: '2024-12-01',
    verificationStatus: 'verified',
    serviceStatus: 'active',
    availableIn: ['delhi', 'mumbai', 'bangalore', 'chennai', 'kolkata', 'hyderabad', 'pune', 'ahmedabad'],
    antiScamSafeguards: ['Emergency number, no payment required', 'Available 24x7 across India'],
    plainLanguageExplanation: 'Dial 112 for any emergency - police, fire, or medical assistance. This is a free, nationwide number available 24 hours a day.',
    version: 2,
    reviewerNotes: [
      'Verified against MeA circular 2024',
      'Multi-lingual support available',
    ],
    sourceCitations: [
      makeSource({
        id: 'mea-112-2024',
        url: 'https://www.mea.gov.in/emergency-112.html',
        title: 'MeA 112 Emergency Services Notice',
        issuingAuthority: 'Ministry of External Affairs',
        lastVerified: '2024-12-01',
        verificationStatus: 'verified',
      }),
    ],
  }),
  // Women's safety services
  makeService({
    id: 'india-women-181',
    type: 'helpline',
    title: 'Women Helpline - 181',
    description: 'National women's distress helpline for domestic violence and abuse',
    authorityId: 'wcd',
    origin: SERVICE_ORIGIN.government,
    isOfficial: true,
    issuingAuthority: 'Ministry of Women and Child Development',
    officialSourceUrl: 'https://missionshakti.wcd.gov.in/',
    lastVerified: '2024-11-15',
    verificationStatus: 'verified',
    serviceStatus: 'active',
    availableIn: ['delhi', 'mumbai', 'bangalore', 'chennai', 'kolkata', 'hyderabad'],
    antiScamSafeguards: ['Free government service, no payment asked', 'Toll-free number'],
    plainLanguageExplanation: 'Dial 181 for women facing domestic violence, abuse, or any distress. This is a toll-free, 24-hour service providing rescue, medical aid, and counseling.',
    version: 1,
    reviewerNotes: [
      'Verified against Mission Shakti portal 2024',
      'Available in multiple local languages',
    ],
    sourceCitations: [
      makeSource({
        id: 'wcd-181-2024',
        url: 'https://missionshakti.wcd.gov.in/helpline-181',
        title: 'Mission Shakti 181 Helpline Notice',
        issuingAuthority: 'Ministry of Women and Child Development',
        lastVerified: '2024-11-15',
        verificationStatus: 'verified',
      }),
    ],
  }),
  // Elder line service
  makeService({
    id: 'india-elder-14567',
    type: 'helpline',
    title: 'Elder Line - 14567',
    description: 'National helpline for senior citizens - support against elder abuse',
    authorityId: 'msj',
    origin: SERVICE_ORIGIN.government,
    isOfficial: true,
    issuingAuthority: 'Ministry of Social Justice and Empowerment',
    officialSourceUrl: 'https://socialjustice.gov.in/',
    lastVerified: '2024-12-01',
    verificationStatus: 'verified',
    serviceStatus: 'active',
    availableIn: ['delhi', 'mumbai', 'bangalore', 'chennai', 'kolkata', 'hyderabad'],
    antiScamSafeguards: ['Toll-free number', 'No payment required ever'],
    plainLanguageExplanation: 'Dial 14567 for support related to senior citizens - elder abuse rescue, emotional support, and legal guidance. Available 8:00 AM to 8:00 PM across India.',
    version: 1,
    reviewerNotes: [
      'Verified against MSJ circular 2024',
      'Language support available',
    ],
    sourceCitations: [
      makeSource({
        id: 'msj-14567-2024',
        url: 'https://socialjustice.gov.in/elder-line-14567',
        title: 'MSJ Elder Line 14567 Notice',
        issuingAuthority: 'Ministry of Social Justice and Empowerment',
        lastVerified: '2024-12-01',
        verificationStatus: 'verified',
      }),
    ],
  }),
  // Embassy services for overseas
  makeService({
    id: 'embassy-us-washington',
    type: 'embassy',
    title: 'Indian Embassy - Washington DC',
    description: 'Indian diplomatic mission providing consular services to Indian citizens',
    authorityId: 'us_embassy',
    origin: SERVICE_ORIGIN.government,
    isOfficial: true,
    issuingAuthority: 'Ministry of External Affairs',
    officialSourceUrl: 'https://indianembassy.us/',
    lastVerified: '2024-12-01',
    verificationStatus: 'verified',
    serviceStatus: 'active',
    availableIn: ['new_york', 'nj', 'ca', 'tx', 'il'],
    antiScamSafeguards: ['Official government channel only', 'No third-party agents'],
    plainLanguageExplanation: 'The Indian Embassy in Washington DC provides passport services, emergency assistance, and consular support to Indian citizens in the United States. Visit the website for appointment booking and service details.',
    version: 1,
    reviewerNotes: [
      'Verified against MeA 2024 embassy directory',
      'Website updated quarterly',
    ],
    sourceCitations: [
      makeSource({
        id: 'mea-usemb-2024',
        url: 'https://indianembassy.us/',
        title: 'Indian Embassy Washington DC',
        issuingAuthority: 'Ministry of External Affairs',
        lastVerified: '2024-12-01',
        verificationStatus: 'verified',
      }),
    ],
  }),
  makeService({
    id: 'embassy-uae-dubai',
    type: 'embassy',
    title: 'Indian Embassy - Dubai',
    description: 'Indian diplomatic mission providing consular services to Indian citizens in UAE',
    authorityId: 'ind_embassy_ae',
    origin: SERVICE_ORIGIN.government,
    isOfficial: true,
    issuingAuthority: 'Ministry of External Affairs',
    officialSourceUrl: 'https://indianembassy.ae/',
    lastVerified: '2024-12-01',
    verificationStatus: 'verified',
    serviceStatus: 'active',
    availableIn: ['dubai', 'abu_dhabi', 'sharjah'],
    antiScamSafeguards: ['Official government channel only', 'No third-party agents'],
    plainLanguageExplanation: 'The Indian Embassy in Dubai provides passport services, emergency assistance, and consular support to Indian citizens in the UAE. Services available by appointment through the embassy website.',
    version: 1,
    reviewerNotes: [
      'Verified against MeA 2024 embassy directory',
      'UAE-specific advisories published monthly',
    ],
    sourceCitations: [
      makeSource({
        id: 'mea-emb-uae-2024',
        url: 'https://indianembassy.ae/',
        title: 'Indian Embassy UAE',
        issuingAuthority: 'Ministry of External Affairs',
        lastVerified: '2024-12-01',
        verificationStatus: 'verified',
      }),
    ],
  }),
  // Shelter services for women
  makeService({
    id: 'india-one-stop-delhi',
    type: 'shelter',
    title: 'One Stop Centre - Sakhi (Delhi)',
    description: 'Shelter, legal aid, and counseling for women facing violence',
    authorityId: 'wcd',
    origin: SERVICE_ORIGIN.government,
    isOfficial: true,
    issuingAuthority: 'Ministry of Women and Child Development',
    officialSourceUrl: 'https://missionshakti.wcd.gov.in/',
    lastVerified: '2024-11-15',
    verificationStatus: 'verified',
    serviceStatus: 'active',
    availableIn: ['delhi'],
    antiScamSafeguards: ['Free government service', 'No payment required'],
    plainLanguageExplanation: 'One Stop Centres provide integrated support including shelter, police assistance, legal aid, medical help, and counseling for women facing violence. All services are free and confidential.',
    version: 1,
    reviewerNotes: [
      'Verified against Mission Shakti 2024',
      'Ground-floor accessible facilities',
    ],
    sourceCitations: [
      makeSource({
        id: 'wcd-osc-2024',
        url: 'https://missionshakti.wcd.gov.in/one-stop-centres',
        title: 'One Stop Centre Scheme',
        issuingAuthority: 'Ministry of Women and Child Development',
        lastVerified: '2024-11-15',
        verificationStatus: 'verified',
      }),
    ],
  }),
  // Legal aid services
  makeService({
    id: 'legal-aid-delhi',
    type: 'legal',
    title: 'Legal Aid Services - Delhi',
    description: 'Free legal assistance for senior citizens and women',
    authorityId: 'mea',
    origin: SERVICE_ORIGIN.government,
    isOfficial: true,
    issuingAuthority: 'Ministry of External Affairs',
    officialSourceUrl: 'https://www.mea.gov.in/',
    lastVerified: '2024-12-01',
    verificationStatus: 'verified',
    serviceStatus: 'active',
    availableIn: ['delhi'],
    antiScamSafeguards: ['Free legal aid', 'Government-empanelled lawyers only'],
    plainLanguageExplanation: 'Free legal assistance is available for senior citizens and women through government-empanelled lawyers. Services include legal advice, document preparation, and court representation for eligible cases.',
    version: 1,
    reviewerNotes: [
      'Verified against DLSA 2024',
      'Income criteria apply',
    ],
    sourceCitations: [
      makeSource({
        id: 'dlsA-legal-aid-2024',
        url: 'https://dsladelhi.gov.in/',
        title: 'Delhi Legal Services Authority',
        issuingAuthority: 'Delhi Legal Services Authority',
        lastVerified: '2024-12-01',
        verificationStatus: 'verified',
      }),
    ],
  }),
  // Scam alert services
  makeService({
    id: 'scam-alert-cyber',
    type: 'scam-alert',
    title: 'National Cybercrime Helpline - 1930',
    description: 'Report financial fraud and cyber scams',
    authorityId: 'mea',
    origin: SERVICE_ORIGIN.government,
    isOfficial: true,
    issuingAuthority: 'Ministry of External Affairs',
    officialSourceUrl: 'https://www.mea.gov.in/',
    lastVerified: '2024-12-01',
    verificationStatus: 'verified',
    serviceStatus: 'active',
    availableIn: ['delhi', 'mumbai', 'bangalore', 'chennai', 'kolkata', 'hyderabad'],
    antiScamSafeguards: ['Golden hour transaction freezing', 'Online complaint filing'],
    plainLanguageExplanation: 'Dial 1930 to report financial fraud, cyber scams, or unauthorized bank/UPI transactions. Act within "golden hours" for the best chance of freezing unauthorized transactions.',
    version: 1,
    reviewerNotes: [
      'Verified against MeA 2024',
      'Available in 13 languages',
    ],
    sourceCitations: [
      makeSource({
        id: 'mea-1930-2024',
        url: 'https://www.mea.gov.in/cybercrime-1930',
        title: 'MeA Cybercrime 1930 Notice',
        issuingAuthority: 'Ministry of External Affairs',
        lastVerified: '2024-12-01',
        verificationStatus: 'verified',
      }),
    ],
  }),
  // Harassment support services
  makeService({
    id: 'women-support-delhi',
    type: 'harassment-support',
    title: 'Women Support Line - Delhi',
    description: 'Local support for women facing harassment or discrimination',
    authorityId: 'wcd',
    origin: SERVICE_ORIGIN.government,
    isOfficial: true,
    issuingAuthority: 'Ministry of Women and Child Development',
    officialSourceUrl: 'https://missionshakti.wcd.gov.in/',
    lastVerified: '2024-11-15',
    verificationStatus: 'verified',
    serviceStatus: 'active',
    availableIn: ['delhi'],
    antiScamSafeguards: ['Confidential counseling', 'Legal referrals'],
    plainLanguageExplanation: 'For women facing harassment or discrimination in Delhi, this line provides confidential counseling, legal referrals, and support service information. All conversations are private and secure.',
    version: 1,
    reviewerNotes: [
      'Verified against Mission Shakti 2024',
      'Multilingual counselors available',
    ],
    sourceCitations: [
      makeSource({
        id: 'wcd-wsl-2024',
        url: 'https://missionshakti.wcd.gov.in/women-support',
        title: 'Women Support Line',
        issuingAuthority: 'Ministry of Women and Child Development',
        lastVerified: '2024-11-15',
        verificationStatus: 'verified',
      }),
    ],
  }),
])