'civicbridge_pollution_evidence_quest_v1': {
    owner: 'Learn/PollutionEvidenceQuest',
    storageType: 'localStorage',
    classification: STORAGE_DATA_CLASSIFICATIONS.OFFLINE_DRAFT,
    retention: 'Until user resets progress or withdraws storage consent',
    consentRequired: true,
    description: 'Fictional Citizen Science Pollution Evidence Quest progress snapshots (no personal data)'
  },
  'civicbridge_ward_boundary_sim_v1': {
    owner: 'Learn/WardBoundarySimulator',
    storageType: 'localStorage',
    classification: STORAGE_DATA_CLASSIFICATIONS.OFFLINE_DRAFT,
    retention: 'Until user resets progress or withdraws storage consent',
    consentRequired: true,
    description: 'Fictional Municipal Boundary Change Impact Simulator progress snapshots (no personal data)'
  },
  'civicbridge_kiosk_usability_v1': {
    owner: 'Learn/KioskUsabilityChallenge',
    storageType: 'localStorage',
    classification: STORAGE_DATA_CLASSIFICATIONS.OFFLINE_DRAFT,
    retention: 'Until user resets progress or withdraws storage consent',
    consentRequired: true,
    description: 'Fictional Public Digital Kiosk Usability Challenge progress snapshots (no personal data)'
  },
  'civicbridge_volunteer_dispatch_v1': {
    owner: 'Learn/VolunteerDispatchSimulation',
    storageType: 'localStorage',
    classification: STORAGE_DATA_CLASSIFICATIONS.OFFLINE_DRAFT,
    retention: 'Until user resets progress or withdraws storage consent',
    consentRequired: true,
    description: 'Fictional Community Volunteer Dispatch Simulation progress snapshots (no personal data)'
  },
  'civicbridge_bias_investigation_v1': {
    owner: 'Learn/CivicDataBiasInvestigationGame',
    storageType: 'localStorage',
    classification: STORAGE_DATA_CLASSIFICATIONS.OFFLINE_DRAFT,
    retention: 'Until user resets progress or withdraws storage consent',
    consentRequired: true,
    description: 'Fictional Civic Data Bias Investigation Game progress snapshots (no personal data)'
  },
  'chs_notice_deadline_planner_progress': {
    owner: 'Learn/NoticeDeadlinePlanner',
    storageType: 'localStorage',
    classification: STORAGE_DATA_CLASSIFICATIONS.OFFLINE_DRAFT,
    retention: 'Only stored with explicit player consent; cleared on reset or consent withdrawal',
    consentRequired: true,
    description: 'Synthetic notice deadline planner challenge progress (scenario slug, stage, choices, checklist ticks)'
  },
  'civicbridge_forensics_lab_v1': {
    owner: 'Learn/CivicDataForensicsLab',
    storageType: 'localStorage',
    classification: STORAGE_DATA_CLASSIFICATIONS.OFFLINE_DRAFT,
    retention: 'Until user resets progress or withdraws storage consent',
    consentRequired: true,
    description: 'Fictional Civic Data Forensics Lab progress snapshots (no personal data)'
  },
  'civicbridge_public_asset_mystery_v1': {
    owner: 'Learn/PublicAssetMystery',
    storageType: 'localStorage',
    classification: STORAGE_DATA_CLASSIFICATIONS.OFFLINE_DRAFT,
    retention: 'Until user resets progress or withdraws storage consent',
    consentRequired: true,
    description: 'Fictional Public Asset Ownership Mystery progress snapshots (no personal data)'
  }
};

export const PROHIBITED_STORAGE_PATTERNS = [
  { name: 'JWT_BEARER_TOKEN', regex: /eyJ[A-Za-z0-9-_=]+\.[A-Za-z0-9-_=]+\.?[A-Za-z0-9-_.+/=]*/i },
  { name: 'AADHAAR_NUMBER', regex: /\b\d{4}\s?\d{4}\s?\d{4}\b/ },
  { name: 'PASSWORD_FIELD', regex: /"?(?:password|passcode|secretKey|auth_token)"?\s*[:=]\s*["']?[^"',\s}]+/i },
  { name: 'PRIVATE_KEY_PEM', regex: /-----BEGIN\s+(?:RSA\s+)?PRIVATE\s+KEY-----/i },
  { name: 'RAW_DOCUMENT_BASE64', regex: /data:application\/(?:pdf|octet-stream);base64,[A-Za-z0-9+/=]{100,}/i }
];

/**
 * Validates a storage write attempt against allowlist and sensitive leak patterns.
 * @param {string} key 
 * @param {any} value 
 * @param {'localStorage'|'sessionStorage'} [targetStorage='localStorage']
 * @returns {Object} validation result
 */
export function inspectStorageWrite(key, value, targetStorage = 'localStorage') {
  const itemDef = STORAGE_INVENTORY_ALLOWLIST[key];

  if (!itemDef) {
    return {
      allowed: false,
      reason: `Unapproved storage key '${key}'. All browser storage keys must be registered in the storage inventory allowlist.`,
      violationType: 'UNAPPROVED_KEY'
    };
  }

  if (itemDef.storageType !== targetStorage) {
    return {
      allowed: false,
      reason: `Storage type mismatch for key '${key}'. Expected ${itemDef.storageType}, but attempted ${targetStorage}.`,
      violationType: 'STORAGE_TYPE_MISMATCH'
    };
  }

  const stringified = typeof value === 'string' ? value : JSON.stringify(value);

  for (const pattern of PROHIBITED_STORAGE_PATTERNS) {
    if (pattern.regex.test(stringified)) {
      return {
        allowed: false,
        reason: `Sensitive data leak detected in payload for key '${key}': Matched prohibited pattern ${pattern.name}.`,
        violationType: 'PROHIBITED_SENSITIVE_DATA',
        patternMatched: pattern.name
      };
    }
  }

  return {
    allowed: true,
    classification: itemDef.classification,
    owner: itemDef.owner
  };
}

/**
 * Executes safe storage write guarded against sensitive leaks and unapproved keys.
 * @param {string} key 
 * @param {any} value 
 * @param {Storage} [storage=localStorage]
 * @returns {boolean} success
 */
export function safeStorageWrite(key, value, storage = typeof localStorage !== 'undefined' ? localStorage : null) {
  if (!storage) return false;
  const storageType = storage === (typeof sessionStorage !== 'undefined' ? sessionStorage : null)
    ? 'sessionStorage'
    : 'localStorage';

  const check = inspectStorageWrite(key, value, storageType);
  if (!check.allowed) {
    console.warn(`[LeakGuard Blocked Write]: ${check.reason}`);
    return false;
  }

  try {
    const serialized = typeof value === 'string' ? value : JSON.stringify(value);
    storage.setItem(key, serialized);
    return true;
  } catch {
    return false;
  }
}

/**
 * Purges all citizen draft and state keys when consent is withdrawn.
 * @param {Storage} [storage=localStorage]
 * @returns {Array<string>} list of purged keys
 */
export function purgeCitizenStorageOnConsentWithdrawal(storage = typeof localStorage !== 'undefined' ? localStorage : null) {
  if (!storage) return [];
  const purged = [];

  for (const [key, itemDef] of Object.entries(STORAGE_INVENTORY_ALLOWLIST)) {
    if (itemDef.consentRequired) {
      try {
        storage.removeItem(key);
        purged.push(key);
      } catch {
        // Continue
      }
    }
  }

  return purged;
}

export const STORAGE_EXPORT_POLICY = {
  ALLOW_EXPORT: true,
  EXCLUDED_KEY_PATTERNS: ['token', 'secret', 'password', 'key'],
  MAX_EXPORT_PAYLOAD_BYTES: 1048576 // 1MB
};

/**
 * Exports citizen stored preferences and local drafts into a sanitized JSON package.
 * @param {Storage} [storage=localStorage]
 * @returns {string} JSON export payload
 */
export function exportSanitizedCitizenStorage(storage = typeof localStorage !== 'undefined' ? localStorage : null) {
  if (!storage) return JSON.stringify({ exportedAt: new Date().toISOString(), entries: {} });

  const exportPackage = {
    exportedAt: new Date().toISOString(),
    schemaVersion: '1.0.0',
    entries: {}
  };

  for (const [key, itemDef] of Object.entries(STORAGE_INVENTORY_ALLOWLIST)) {
    try {
      const val = storage.getItem(key);
      if (val !== null) {
        // Double check against prohibited patterns before export
        const check = inspectStorageWrite(key, val, itemDef.storageType);
        if (check.allowed) {
          exportPackage.entries[key] = {
            classification: itemDef.classification,
            owner: itemDef.owner,
            data: val
          };
        }
      }
    } catch {
      // Ignore read errors
    }
  }

  return JSON.stringify(exportPackage, null, 2);
}