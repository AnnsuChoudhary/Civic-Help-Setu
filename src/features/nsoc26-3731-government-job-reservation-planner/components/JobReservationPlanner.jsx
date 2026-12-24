/**
 * src/features/nsoc26-3731-government-job-reservation-planner/components/JobReservationPlanner.jsx
 * 
 * Main planner component for Government Job Reservation and Recruitment Accommodation.
 * 
 * Features:
 * - Display recruitment notification details with PwD accommodation information
 * - Show benchmark disability requirements, relaxations, assistive arrangements
 * - Display document requirements with source provenance
 * - Support comparison mode between notifications
 * - Keyboard navigable, screen reader compatible
 * - High contrast aware, scalable text support
 */

import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  DISABILITY_TYPE,
  RESERVATION_POST,
  RESERVATION_CATEGORY,
  RELAXATION_TYPE,
  ASSISTIVE_ARRANGEMENT,
  DOCUMENT_TYPE,
  RULE_STATUS,
  createBenchmarkDisabilityRequirement,
  createRelaxationModel,
  createAssistiveArrangementModel,
  createDocumentRequirementModel,
  createSourceProvenanceModel,
  hasForbiddenPII,
  JobReservationRule,
  DEFAULT_STALENESS_THRESHOLD_DAYS,
} from '../models/jobReservationModel.js';

// Utility functions for formatting
function formatDateISO(dateString) {
  if (!dateString) return 'Not specified';
  try {
    const date = new Date(dateString);
    return date.toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return 'Invalid date';
  }
}

function formatDisabilityType(disabilityType) {
  const labels = {
    [DISABILITY_TYPE.VISUAL_IMPAIRMENT]: 'Visual Impairment',
    [DISABILITY_TYPE.HEARING_IMPAIRMENT]: 'Hearing Impairment',
    [DISABILITY_TYPE.LOCOMOTOR_DISABILITY]: 'Locomotor Disability',
    [DISABILITY_TYPE.INTELLECTUAL_DISABILITY]: 'Intellectual Disability',
    [DISABILITY_TYPE.MENTAL_ILLNESS]: 'Mental Illness',
    [DISABILITY_TYPE.MULTIPLE_DISABILITY]: 'Multiple Disability',
    [DISABILITY_TYPE.SPECIFIED_OTHER]: 'Specified Other',
  };
  return labels[disabilityType] || disabilityType;
}

function formatReservationCategory(category) {
  const labels = {
    [RESERVATION_CATEGORY.OPEN]: 'Open Competition',
    [RESERVATION_CATEGORY.ONE_PER_CENT]: '1% Reservation',
    [RESERVATION_CATEGORY.FOUR_PER_CENT]: '4% Reservation',
    [RESERVATION_CATEGORY.THREE_PER_CENT]: '3% Reservation',
  };
  return labels[category] || category;
}

function formatPostType(postType) {
  const labels = {
    [RESERVATION_POST.GROUP_A]: 'Group A',
    [RESERVATION_POST.GROUP_B]: 'Group B',
    [RESERVATION_POST.GROUP_C]: 'Group C',
    [RESERVATION_POST.GROUP_D]: 'Group D',
    [RESERVATION_POST.SPECIAL_CATEGORY]: 'Special Category',
  };
  return labels[postType] || postType;
}

function formatRelaxationType(type) {
  const labels = {
    [RELAXATION_TYPE.AGE_RELAXATION]: 'Age Relaxation',
    [RELAXATION_TYPE.FEE_RELAXATION]: 'Fee Relaxation',
    [RELAXATION_TYPE.BOTH]: 'Age and Fee Relaxation',
  };
  return labels[type] || type;
}

function formatArrangement(arrangement) {
  const labels = {
    [ASSISTIVE_ARRANGEMENT.SCRIBE]: 'Scribe',
    [ASSISTIVE_ARRANGEMENT.READER]: 'Reader',
    [ASSISTIVE_ARRANGEMENT.SIGN_LANGUAGE_INTERPRETER]: 'Sign Language Interpreter',
    [ASSISTIVE_ARRANGEMENT.AUGMENTATIVE_COMMUNICATION_DEVICE]: 'Augmentative Communication Device',
    [ASSISTIVE_ARRANGEMENT.ACCESSIBLE_EXAM_FORMAT]: 'Accessible Exam Format',
    [ASSISTIVE_ARRANGEMENT.BRAILLE_DISPLAY]: 'Braille Display',
    [ASSISTIVE_ARRANGEMENT.SCREEN_READER_COMPATIBLE]: 'Screen Reader Compatible',
    [ASSISTIVE_ARRANGEMENT.EXTRA_TIME]: 'Extra Time',
    [ASSISTIVE_ARRANGEMENT.SEPARATE_ROOM]: 'Separate Room',
  };
  return labels[arrangement] || arrangement;
}

function formatStatus(status) {
  const labels = {
    [RULE_STATUS.ACTIVE]: { label: 'Active', class: 'status-active' },
    [RULE_STATUS.EXPIRED]: { label: 'Expired', class: 'status-expired' },
    [RULE_STATUS.PAUSED]: { label: 'Paused', class: 'status-paused' },
    [RULE_STATUS.UNAVAILABLE]: { label: 'Unavailable', class: 'status-unavailable' },
    [RULE_STATUS.UNVERIFIED]: { label: 'Unverified', class: 'status-unverified' },
  };
  return labels[status] || { label: status, class: '' };
}

function getArrangementLabels(arrangements) {
  if (!Array.isArray(arrangements)) return [];
  return arrangements.map(formatArrangement);
}

// JobReservationPlanner component
const JobReservationPlanner = ({ rule }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [showDetails, setShowDetails] = useState(false);

  if (!rule) {
    return (
      <div
        role="region"
        aria-label="Job reservation planner - no rule data"
        className="empty-state"
      >
        <p>No recruitment notification data available.</p>
        <Link to="/">Return to home</Link>
      </div>
    );
  }

  // Check for stale source
  const isStale = rule.sourceProvenance.isStale();
  const staleWarning = rule.sourceProvenance.getStaleWarning();

  return (
    <div
      role="region"
      aria-label={`Job reservation planner for ${rule.title}`}
      className="job-reservation-planner"
    >
      <header className="planner-header">
        <h1>{rule.title}</h1>
        <p className="planner-description">{rule.description || ''}</p>
      </header>

      <section className="notification-details">
        <div className="detail-row">
          <span className="detail-label">Issuing Authority:</span>
          <span className="detail-value">{rule.issuingAuthority}</span>
        </div>
        <div className="detail-row">
          <span className="detail-label">Jurisdiction:</span>
          <span className="detail-value">{rule.jurisdiction}</span>
        </div>
        <div className="detail-row">
          <span className="detail-label">Post:</span>
          <span className="detail-value">
            {rule.postName || 'Not specified'} ({rule.postId || 'N/A'})
          </span>
        </div>
        <div className="detail-row">
          <span className="detail-label">Type:</span>
          <span className="detail-value">{rule.type}</span>
        </div>
        <div className="detail-row">
          <span className="detail-label">Status:</span>
          <span className={formatStatus(rule.status).class}>
            {formatStatus(rule.status).label}
          </span>
        </div>
        {rule.effectiveFrom && (
          <div className="detail-row">
            <span className="detail-label">Effective From:</span>
            <span className="detail-value">{formatDateISO(rule.effectiveFrom)}</span>
          </div>
        )}
        {rule.effectiveTo && (
          <div className="detail-row">
            <span className="detail-label">Effective To:</span>
            <span className="detail-value">{formatDateISO(rule.effectiveTo)}</span>
          </div>
        )}
      </section>

      {/* Benchmark Disability Requirements */}
      <section className="benchmark-requirements">
        <h2>Benchmark Disability Requirements</h2>
        <BenchmarkDisabilityInfo
          benchmark={rule.benchmarkDisability}
          isStale={isStale}
          staleWarning={staleWarning}
        />
      </section>

      {/* Relaxations */}
      <section className="relaxations">
        <h2>Relaxations</h2>
        <RelaxationInfo relaxation={rule.relaxation} isStale={isStale} staleWarning={staleWarning} />
      </section>

      {/* Assistive Arrangements */}
      <section className="assistive-arrangements">
        <h2>Assistive Arrangements & Scribe Provisions</h2>
        <AssistiveArrangementsInfo
          arrangements={rule.assistiveArrangements}
          isStale={isStale}
          staleWarning={staleWarning}
        />
      </section>

      {/* Document Requirements */}
      <section className="document-requirements">
        <h2>Required Documents</h2>
        <DocumentRequirementsInfo
          documentRequirements={rule.documentRequirements}
          isStale={isStale}
          staleWarning={staleWarning}
        />
      </section>

      {/* Source Provenance */}
      {rule.officialUrl && (
        <section className="source-provenance">
          <h2>Official Source</h2>
          <p>
            <a
              href={rule.officialUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="source-link"
            >
              {rule.officialUrl}
            </a>{' '}
            {rule.sourceProvenance.title && (
              <span className="source-title">({rule.sourceProvenance.title})</span>
            )}
          </p>
          {staleWarning && (
            <p className="stale-warning">
              {staleWarning}
            </p>
          )}
        </section>
      )}

      {/* Actions */}
      <footer className="planner-actions">
        <button
          onClick={() => setIsEditing(!isEditing)}
          className={isEditing ? 'btn-edit-saving' : 'btn-edit'}
        >
          {isEditing ? 'Saving...' : 'Edit Rule'}
        </button>
        {isEditing ? (
          <button onClick={() => setIsEditing(false)} className="btn-cancel">Cancel</button>
        ) : null}
        <button
          onClick={() => setShowDetails(!showDetails)}
          className="btn-details"
        >
          {showDetails ? 'Hide Details' : 'Show Details'}
        </button>
      </footer>
    </div>
  );
};

// Benchmark Disability Info sub-component
const BenchmarkDisabilityInfo = ({ benchmark, isStale, staleWarning }) => {
  return (
    <div className="benchmark-info">
      <div className="disability-type">
        <span className="label">Disability Type:</span>
        <span className="value">{formatDisabilityType(benchmark.disabilityType)}</span>
      </div>
      <div className="reservation-category">
        <span className="label">Reservation Category:</span>
        <span className="value">{formatReservationCategory(benchmark.category)}</span>
      </div>
      <div className="post-type">
        <span className="label">Post Type:</span>
        <span className="value">{formatPostType(benchmark.postType)}</span>
      </div>
      {benchmark.minimumDegree !== null && (
        <div className="minimum-degree">
          <span className="label">Minimum Disability Degree:</span>
          <span className="value">{benchmark.minimumDegree}%</span>
        </div>
      )}
      {isStale && (
        <p className="stale-warning small-text">
          {staleWarning || 'Source data may be stale'}
        </p>
      )}
    </div>
  );
};

// Relaxation Info sub-component
const RelaxationInfo = ({ relaxation, isStale, staleWarning }) => {
  return (
    <div className="relaxation-info">
      <div className="relaxation-type">
        <span className="label">Relaxation Type:</span>
        <span className="value">{formatRelaxationType(relaxation.type)}</span>
      </div>
      {relaxation.ageYears !== null && (
        <div className="age-relaxation">
          <span className="label">Age Relaxation:</span>
          <span className="value">{relaxation.ageYears} years</span>
        </div>
      )}
      {relaxation.feeAmount !== null && (
        <div className="fee-relaxation">
          <span className="label">Fee Relaxation:</span>
          <span className="value">
            {relaxation.feeAmount !== undefined ? `₹${relaxation.feeAmount}` : 'Amount not specified'}
          </span>
        </div>
      )}
      {relaxation.feePercentage !== null && (
        <div className="fee-percentage">
          <span className="label">Fee Percentage Relaxation:</span>
          <span className="value">{relaxation.feePercentage}%</span>
        </div>
      )}
      {isStale && (
        <p className="stale-warning small-text">
          {staleWarning || 'Source data may be stale'}
        </p>
      )}
    </div>
  );
};

// Assistive Arrangements Info sub-component
const AssistiveArrangementsInfo = ({ arrangements, isStale, staleWarning }) => {
  const arrangementsList = arrangements.arrangements
    ? arrangements.arrangements.map(formatArrangement)
    : [formatArrangement(ASSISTIVE_ARRANGEMENT.SCRIBE)];

  return (
    <div className="assistive-arrangements-info">
      <div className="arrangements">
        <span className="label">Required Arrangements:</span>
        <span className="value arrangements-value">
          {arrangementsList.join(', ')}
        </span>
      </div>
      {arrangements.disabilityType && (
        <div className="disability-type-for-arrangement">
          <span className="label">For Disability Type:</span>
          <span className="value">{formatDisabilityType(arrangements.disabilityType)}</span>
        </div>
      )}
      {isStale && (
        <p className="stale-warning small-text">
          {staleWarning || 'Source data may be stale'}
        </p>
      )}
    </div>
  );
};

// Document Requirements Info sub-component
const DocumentRequirementsInfo = ({ documentRequirements, isStale, staleWarning }) => {
  const docItems = documentRequirements.map((req) => {
    const typeLabel = req.documentType
      ? req.documentType.replace(/_/g, ' ')
          .split(' ')
          .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
          .join(' ')
      : 'Document';

    return (
      <div className="document-requirement" key={req.documentType}>
        <span className="document-type">{typeLabel}</span>
        {req.description && (
          <span className="document-description">{req.description}</span>
        )}
      </div>
    );
  });

  return (
    <div className="document-requirements-list">
      {docItems}
      {isStale && (
        <p className="stale-warning small-text">
          {staleWarning || 'Source data may be stale'}
        </p>
      )}
    </div>
  );
};

export default JobReservationPlanner;