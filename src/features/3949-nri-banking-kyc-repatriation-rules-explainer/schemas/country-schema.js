/**
 * Country Schema v1.0.0
 * Defines the structure of country records for NRI banking routing.
 * 
 * Each country entry represents a nation where an NRI might need banking
 * guidance. Includes jurisdiction information and relevant RBI/financial
 * regulatory channel mappings.
 */

export const CountrySchema = {
  /** ISO 3166-1 alpha-2 country code */
  code: {
    type: 'string',
    minLength: 2,
    maxLength: 2,
    pattern: '^[A-Z]{2}$',
    description: 'ISO 3166-1 alpha-2 country code (e.g., "US", "CA", "AE")',
  },

  /** Official country name */
  name: {
    type: 'string',
    minLength: 1,
    description: 'Official country name in English',
  },

  /** Primary official language */
  primaryLanguage: {
    type: 'string',
    minLength: 1,
    description: 'Primary official language of the country',
  },

  /** Secondary official languages */
  secondaryLanguages: {
    type: 'array',
    of: { type: 'string' },
    default: [],
    description: 'Secondary or official languages',
  },

  /** Indian diplomatic presence in this country */
  indianMissionPresence: {
    type: 'object',
    properties: {
      embassy: {
        type: 'string',
        format: 'uri',
        description: 'Embassy website URL',
      },
      consulate: {
        type: 'array',
        items: { type: 'string', format: 'uri' },
        description: 'Consulate website URLs',
      },
    },
    description: 'Indian diplomatic mission websites in this country',
  },

  /** RBI (Reserve Bank of India) channel reference for NRI banking */
  rbiChannel: {
    type: 'string',
    format: 'uri',
    description: 'RBI official channel for NRI banking guidelines for this country',
  },

  /** Whether RBI has primary jurisdiction for NBI matters in this country */
  rbiPrimaryJurisdiction: {
    type: 'boolean',
    default: false,
    description: 'Whether RBI is the primary regulatory channel for NRI banking from this country',
  },

  /** Customs/immigration specific channels */
  localAuthorities: {
    type: 'array',
    items: {
      type: 'object',
      properties: {
        name: { type: 'string', description: 'Local authority name' },
        jurisdiction: { type: 'string', description: 'Type of jurisdiction (banking/financial/immigration)' },
        contactUrl: { type: 'string', format: 'uri', description: 'Official contact website' },
      },
      required: ['name', 'jurisdiction'],
    },
    default: [],
    description: 'Local authorities in the destination country relevant to banking',
  },

  /** Created/last updated timestamps */
  metadata: {
    createdAt: {
      type: 'string',
      format: 'date-time',
      description: 'When this country record was created',
    },
    lastVerified: {
      type: 'string',
      format: 'date-time',
      description: 'When country data was last verified',
    },
    verifiedBy: {
      type: 'string',
      description: 'Who/what verified this data',
    },
  },
};

/**
 * Validate a country record against the schema.
 * @param {unknown} data - Data to validate
 * @returns {Array} List of validation errors (empty if valid)
 */
export function validateCountry(data) {
  const errors = [];

  if (!data || typeof data !== 'object') {
    return ['Country data must be an object'];
  }

  if (!data.code || typeof data.code !== 'string' || !/^[A-Z]{2}$/.test(data.code)) {
    errors.push('code is required and must be a valid ISO 3166-1 alpha-2 code');
  }

  if (!data.name || typeof data.name !== 'string' || data.name.length === 0) {
    errors.push('name is required and must be a non-empty string');
  }

  return errors;
}

/**
 * Create a new country record with defaults.
 * @param {Object} options - Options for country creation
 * @returns {Object} Valid country record
 */
export function createCountry(options = {}) {
  const country = {
    code: options.code || 'UN',
    name: options.name || 'Unknown',
    primaryLanguage: options.primaryLanguage || 'English',
    secondaryLanguages: options.secondaryLanguages || [],
    indianMissionPresence: options.indianMissionPresence || {},
    rbiChannel: options.rbiChannel || null,
    rbiPrimaryJurisdiction: options.rbiPrimaryJurisdiction !== undefined ? options.rbiPrimaryJurisdiction : false,
    localAuthorities: options.localAuthorities || [],
    metadata: {
      createdAt: new Date().toISOString(),
      lastVerified: new Date().toISOString(),
      verifiedBy: 'system',
    },

  };

  const validationErrors = validateCountry(country);
  if (validationErrors.length > 0) {
    console.error('Failed to create country:', validationErrors);
    return { ...country, metadata: { ...country.metadata, lastVerified: new Date().toISOString() } };
  }

  return country;
}