/**
 * src/features/4346-public-park-asset-maintenance-safety-defect-reporting/models/parkAssetModel.js
 * 
 * Data model for public park assets and defect reports.
 * 
 * Invariants:
 * - Every asset has a source provenance trail
 * - Version dates and change history are preserved
 * - Reviewer decisions are auditable
 * - Stale records are flagged with warnings
 * - Duplicate reports are prevented via stable identifiers
 */

// ---------------------------------------------------------------------------
// PARK ASSET CATEGORY ENUM
// ---------------------------------------------------------------------------

/**
 * Categories of park assets that can be tracked.
 */
export const AssetCategory = {
  PLAY_EQUIPMENT: 'play_equipment',
  PATHWAY: 'pathway',
  IRRIGATION: 'irrigation',
  LIGHTING: 'lighting',
  SIGNAGE: 'signage',
  AMENITY: 'amenity',
  OTHER: 'other',
};

// ---------------------------------------------------------------------------
// PARK ASSET STATUS ENUM
// ---------------------------------------------------------------------------

/**
 * Status of a park asset.
 */
export const AssetStatus = {
  ACTIVE: 'active',
  REPORTED: 'reported',
  UNDER_REVIEW: 'under_review',
  RESOLVED: 'resolved',
  CLOSED: 'closed',
  ARCHIVED: 'archived',
};

// ---------------------------------------------------------------------------
// PARK ASSET SEVERITY ENUM
// ---------------------------------------------------------------------------

/**
 * Severity level of a defect in a park asset.
 */
export const AssetSeverity = {
  LOW: 'low',
  MEDIUM: 'medium',
  HIGH: 'high',
  CRITICAL: 'critical',
};

// ---------------------------------------------------------------------------
// PARK ASSET DATA MODEL
// ---------------------------------------------------------------------------

/**
 * Represents a park asset with full provenance tracking.
 * 
 * @property {string} assetId - Unique asset identifier (e.g., PA-2026-DL-001)
 * @property {string} name - Name/description of the asset
 * @property {AssetCategory} category - Type of asset
 * @property {string} location - Geographic location (e.g., 'Delhi Ward 5', 'Municipal Park XYZ')
 * @property {string} jurisdiction - Administrative jurisdiction
 * @property {string} installedBy - Installing authority or organization
 @property {Date} installedAt - Installation timestamp
 * @property {Date} lastInspectedAt - Last inspection timestamp
 * @property {AssetStatus} status - Current status of the asset
 * @property {AssetSeverity} severity - Current severity of any reported defect
 * @property {string} conditionDescription - Description of current condition
 * @property {Object} sourceProvenance - Source tracking metadata
 * @property {Date} versionLastVerified - When the record was last verified
 * @property {Array<Object>} changeHistory - Audit trail of modifications
 * @property {boolean} isActive - Whether the asset record is active
 */
export class ParkAsset {
  constructor(data = {}) {
    this.assetId = data.assetId || `PA-${new Date().getFullYear()}-${Math.floor(10000 + Math.random() * 90000)}`;
    this.name = data.name || '';
    this.category = data.category || AssetCategory.OTHER;
    this.location = data.location || '';
    this.jurisdiction = data.jurisdiction || '';
    this.installedBy = data.installedBy || '';
    this.installedAt = data.installedAt ? new Date(data.installedAt) : null;
    this.lastInspectedAt = data.lastInspectedAt ? new Date(data.lastInspectedAt) : null;
    this.status = data.status || AssetStatus.ACTIVE;
    this.severity = data.severity || AssetSeverity.LOW;
    this.conditionDescription = data.conditionDescription || '';
    
    // Source provenance tracking
    this.sourceProvenance = data.sourceProvenance || {
      type: 'citizen_submission',
      originalSource: 'user_input',
      capturedAt: new Date().toISOString(),
      verifiedBy: null,
      verificationStatus: 'pending',
      lastVerifiedAt: null,
    };
    
    // Version tracking
    this.versionLastVerified = data.versionLastVerified || new Date();
    
    // Change history for audit trail
    this.changeHistory = data.changeHistory || [];
    
    // Status
    this.isActive = data.isActive !== false; // default to true
    
    // Validate no forbidden PII
    if (hasForbiddenPII(this)) {
      throw new Error('Park asset must not contain Aadhaar, PAN, or personal phone numbers.');
    }
  }
  
  /**
   * Creates a shallow copy with updated fields
   */
  update(fields) {
    const newObj = { ...this, ...fields };
    // Add to change history
    newObj.changeHistory = [...this.changeHistory, {
      timestamp: new Date().toISOString(),
      changedBy: fields.changedBy || 'system',
      changes: Object.keys(fields).filter(k => this[k] !== fields[k]),
    }];
    return new ParkAsset(newObj);
  }
  
  /**
   * Mark as reported with a severity level
   */
  markReported(severity) {
    return this.update({
      status: AssetStatus.REPORTED,
      severity: severity || AssetSeverity.MEDIUM,
    });
  }
  
  /**
   * Mark as under review
   */
  markUnderReview() {
    return this.update({ status: AssetStatus.UNDER_REVIEW });
  }
  
  /**
   * Mark as resolved
   */
  markResolved() {
    return this.update({ status: AssetStatus.RESOLVED });
  }
  
  /**
   * Mark as stale (awaiting verification)
   */
  markStale() {
    return this.update({
      sourceProvenance: {
        ...this.sourceProvenance,
        verificationStatus: 'stale',
      },
    });
  }
  
  /**
   * Mark as verified
   */
  markVerified(verifierId) {
    return this.update({
      versionLastVerified: new Date(),
      sourceProvenance: {
        ...this.sourceProvenance,
        verifiedBy: verifierId,
        verificationStatus: 'verified',
        lastVerifiedAt: new Date(),
      },
    });
  }
  
  /**
   * To JSON for serialization (strips methods, keeps data)
   */
  toJSON() {
    return {
      assetId: this.assetId,
      name: this.name,
      category: this.category,
      location: this.location,
      jurisdiction: this.jurisdiction,
      installedBy: this.installedBy,
      installedAt: this.installedAt ? this.installedAt.toISOString() : null,
      lastInspectedAt: this.lastInspectedAt ? this.lastInspectedAt.toISOString() : null,
      status: this.status,
      severity: this.severity,
      conditionDescription: this.conditionDescription,
      sourceProvenance: this.sourceProvenance,
      versionLastVerified: this.versionLastVerified.toISOString(),
      changeHistory: this.changeHistory,
      isActive: this.isActive,
    };
  }
  
  static fromJSON(json) {
    // Convert date strings to Date objects before construction
    const converted = { ...json };
    if (typeof converted.installedAt === 'string') {
      converted.installedAt = new Date(converted.installedAt);
    }
    if (typeof converted.lastInspectedAt === 'string') {
      converted.lastInspectedAt = new Date(converted.lastInspectedAt);
    }
    if (typeof converted.versionLastVerified === 'string') {
      converted.versionLastVerified = new Date(converted.versionLastVerified);
    }
    // Ensure changeHistory entries have date objects
    if (converted.changeHistory) {
      converted.changeHistory = converted.changeHistory.map(entry => {
        if (entry.timestamp && typeof entry.timestamp === 'string') {
          return { ...entry, timestamp: new Date(entry.timestamp) };
        }
        return entry;
      });
    }
    
    const asset = new ParkAsset(converted);
    // Ensure changeHistory is an array (in case it was undefined)
    if (!Array.isArray(asset.changeHistory)) {
      asset.changeHistory = [];
    }
    return asset;
  }
}

// ---------------------------------------------------------------------------
// DUPLICATE DETECTION HELPER
// ---------------------------------------------------------------------------

/**
 * Checks if two park assets represent the same physical asset based on
 * category, location, and name similarity.
 */
export function isSameAsset(asset1, asset2) {
  if (asset1.category !== asset2.category) return false;
  if (asset1.location !== asset2.location) return false;
  // Case-insensitive name comparison
  const name1 = asset1.name.toLowerCase().trim();
  const name2 = asset2.name.toLowerCase().trim();
  if (name1 !== name2) return false;
  return true;
}

// ---------------------------------------------------------------------------
// PII SANITIZATION
// ---------------------------------------------------------------------------

/**
 * Checks if input contains forbidden PII patterns.
 */
const AADHAAR_RE = /\b\d{4}\s?\d{4}\s?\d{4}\b/;
const PAN_RE = /\b[A-Z]{5}[0-9]{4}[A-Z]\b/i;
const PHONE_RE = /(?<!\d)(?:\+?91[\s-]?|0)?[6-9]\d{4}[\s-]?\d{5}(?!\d)/;

export function hasForbiddenPII(input) {
  const s = typeof input === 'string' ? input : JSON.stringify(input || {});
  return AADHAAR_RE.test(s) || PAN_RE.test(s) || PHONE_RE.test(s);
}

// Individual classes are exported at their definition point above.
// This section is intentionally left blank to avoid duplicate exports.

export const ASSET_CATEGORY = Object.freeze(AssetCategory);
export const ASSET_STATUS = Object.freeze(AssetStatus);
export const ASSET_SEVERITY = Object.freeze(AssetSeverity);