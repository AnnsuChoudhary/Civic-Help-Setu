# Feature #3856: Civic Data Correction Request and Public Dataset Version History Portal

## Overview
This feature implements a structured workflow for dataset owners, custodians, and users to submit, review, and publish correction requests for civic datasets. It also provides a public version history changelog for transparency and auditability.

## Key Components

### 1. Data Models (`src/features/3856-correction-portal/models.ts`)
Defines the core data types used across the feature:

- **CorrectionRequest** - User-submitted structured correction requests
- **DatasetMetadata** - Dataset catalogue metadata with provenance and versioning
- **DatasetVersion** - Specific version of a dataset with change tracking
- **VersionChangelogEntry** - Public changelog entries for version history
- **CustodianDecision** - Reviewer/custodian decisions on correction requests
- **SourceProvenance** - Source tracking with verification metadata
- **CorrectionRequestType** - Enum of correction types (data-error, metadata-error, etc.)
- **CorrectionSeverity** - Enum of severity levels (low, medium, high, critical)
- **CorrectionStatus** - Lifecycle status (submitted, under-review, published, etc.)

### 2. Services (`src/features/3856-correction-portal/services/`)

#### `correctionService.ts`
Core service for managing correction requests:
- `submitCorrectionRequest()` - Submit a new correction request
- `updateCorrectionRequestStatus()` - Update request status (reviewer actions)
- `recordCustodianDecision()` - Record custodian reviewer decision
- `createNewDatasetVersion()` - Create new dataset version from approved correction
- `validateCorrectionRequest()` - Validate request payload (rejects sensitive PII)
- `getEmptyState()` - Empty state handling

#### `versionHistoryService.ts`
Version history management:
- `recordVersion()` - Record a new dataset version
- `getVersionHistory()` - Get full version history
- `getPublicChangelog()` - Get public version changelog
- `getCurrentVersion()` - Get current active version
- `compareVersions()` - Compare two versions and highlight differences
- `getVersionStatistics()` - Version change statistics

### 3. UI Components (`src/features/3856-correction-portal/components/`)

#### `CorrectionRequestForm.tsx`
Accessible, mobile-first form for submitting correction requests:
- WCAG 2.1 AA compliant
- Keyboard navigable
- Screen-reader semantics
- Real-time validation
- Privacy safeguards (rejects Aadhaar, PAN, email, phone in proposed values)
- Empty/error states
- Mobile-responsive design

#### `VersionChangelog.tsx`
Public version history display:
- Chronological version list
- Custodian approval status
- Related correction request links
- Total version count

#### `VersionComparator.tsx`
Side-by-side version comparison:
- Two versions displayed side-by-side
- Changes summary
- Data summary comparison
- Detailed comparison toggle

### 4. Fixtures (`src/features/3856-correction-portal/fixtures/`)
Synthetic data for development and testing:
- `dataset-fixtures.ts` - Sample dataset metadata, correction requests, custodian decisions
- Contains 4 sample correction requests of different types
- 3 sample version history entries
- Statistics breakdown

### 5. Developer Documentation (`src/features/3856-correction-portal/docs/`)
- `DEVELOPMENT_GUIDE.md` - This file
- Contains integration patterns, API references, and usage examples

## Data Integrity & Provenance

### Source Provenance Preservation
Every correction request and dataset version preserves source provenance:
- Source URL
- Issuing authority
- Publication date
- Last verification date
- Verification status
- Official flag

### Version History
Each dataset maintains an ordered version history:
- `v1` - Initial release
- `v2` - First correction/ update
- `v3` - Subsequent updates
- Each version links to its predecessor (`previousVersion`)
- Each version may be triggered by a correction request (`relatedCorrectionRequestId`)

### Custodian Decision Workflow
1. User submits correction request (`status: 'submitted'`)
2. Request moves to `under-review` for custodian assignment
3. Custodian makes decision: `approve`, `reject`, or `request-changes`
4. If `approve`: New dataset version is created, request status becomes `published`
5. If `reject`: Request status becomes `rejected`, no version change
6. If `request-changes`: Request status stays `under-review`, user may revise

## API Usage Examples

### Submitting a Correction Request
```typescript
import { submitCorrectionRequest, validateCorrectionRequest } from './services/correctionService'

// Validate first
const errors = validateCorrectionRequest(userSubmittedFormData)
if (errors.length > 0) {
  // Show validation errors to user
  console.error(errors)
  return
}

// Submit the request
const request = submitCorrectionRequest({
  requestType: 'data-error',
  severity: 'high',
  description: 'The listed helpline number is incorrect',
  targetDatasetId: 'ds-001',
  targetField: 'helpline_number',
  currentValue: '1800-123-4567',
  proposedValue: '1800-987-6543',
  proposedSource: {
    sourceUrl: 'https://mha.gov.in',
    issuingAuthority: 'Ministry of Home Affairs',
    publishedAt: '2024-01-15T00:00:00.000Z',
    lastVerified: '2024-12-01T00:00:00.000Z',
    verificationStatus: 'verified',
    isOfficial: true,
    dataVersion: 'v1',
  },
  userContext: 'Verified with local authorities; number has changed'
})
```

### Reviewing and Publishing a Correction
```typescript
import { 
  updateCorrectionRequestStatus, 
  recordCustodianDecision, 
  createNewDatasetVersion 
} from './services/correctionService'
import { recordVersion } from './services/versionHistoryService'

// 1. Update status to under-review
const updatedRequest = updateCorrectionRequestStatus(
  'cr-2024-017',
  'under-review',
  'custodian-1'
)

// 2. Record custodian decision
const decision = recordCustodianDecision(
  'cr-2024-017',
  'approve',
  'Correction verified against official records'
)

// 3. Create new dataset version
const { newVersion, updatedMetadata } = createNewDatasetVersion(
  'ds-001',
  'cr-2024-017',
  'approve'
)

// 4. Record the version in version history
const recordedVersion = recordVersion('ds-001', newVersion)
```

### Retrieving Version Changelog (Public)
```typescript
import { getPublicChangelog, getVersionHistory } from './services/versionHistoryService'

// Public-facing changelog
const changelog = getPublicChangelog('ds-001')

// Full version history (may include internal metadata)
const versionHistory = getVersionHistory('ds-001')
```

### Getting Statistics
```typescript
import { getCorrectionRequestsByStatus, getVersionStatistics } from './services/'

const pendingRequests = getCorrectionRequestsByStatus('submitted')
const versionStats = getVersionStatistics('ds-001')
```

## Privacy & Data Minimisation

### Privacy Controls
- **Sensitive information redaction**: The service automatically rejects Aadhaar numbers, PAN cards, email addresses, and phone numbers in proposed values
- **Data minimisation by default**: Only publicly necessary information is displayed in public views
- **Role-based access**: Dataset owners, custodians, and regular users have different access levels
- **User privacy**: Correction request submitters are not exposed in public views without consent

### Role-Based Access
- **Regular users**: Can submit correction requests, view public changelog
- **Dataset owners**: Can view all requests for their datasets, manage dataset metadata
- **Custodians**: Can review, decide on correction requests, create new versions
- **Admins**: Full access to all datasets and requests

## Accessibility

### WCAG 2.1 AA Compliance
- **Keyboard navigation**: All interactive elements reachable via Tab/Shape
- **Screen reader semantics**: Proper ARIA labels, roles, and descriptive text
- **Color contrast**: Minimum 4.5:1 contrast ratio for normal text
- **Focus management**: Clear focus indicators
- **Touch targets**: Minimum 44x44px touch targets

### Mobile-First Design
- Responsive layout that adapts from 320px to 1200px+
- Touch-friendly form controls
- Offline fallback data available
- Network error handling with graceful degradation

### Localization
- All user-facing text uses externalizable string patterns
- Date formatting uses locale-aware Intl API
- Direction supports LTR and RTL script languages
- Number formatting follows locale conventions

## Testing

### Test Coverage Requirements
Normal, boundary, failure, and stale-data scenarios must be covered:

1. **Normal scenarios**: Valid submissions, successful reviews, version creation
2. **Boundary scenarios**: Empty fields, boundary severity levels, edge date values
3. **Failure scenarios**: Network offline, validation errors, missing datasets, conflicting sources
4. **Stale-data scenarios**: Expired verification, outdated versions, stale correction requests

### Running Tests
```bash
# Run all tests
npm test

# Run tests related to this feature
vitest run src/features/3856-correction-portal

# Run with coverage
npm test -- --coverage src/features/3856-correction-portal
```

### Sample Test Structure
```typescript
import { describe, it, expect, beforeEach } from 'vitest'
import {
  submitCorrectionRequest,
  validateCorrectionRequest,
  updateCorrectionRequestStatus,
  recordCustodianDecision,
  createNewDatasetVersion,
  getPublicChangelog,
  getVersionHistory,
} from '../services'

describe('correctionService (#3856)', () => {
  beforeEach(() => {
    // Reset in-memory storage before each test
    // ...
  })

  it('validates and submits a data error correction request', () => { ... })
  it('rejects sensitive personal information in proposed value', () => { ... })
  it('creates a new dataset version when correction is approved', () => { ... })
  it('handles rejection without creating a new version', () => { ... })
  it('returns empty state when no requests found', () => { ... })
  it('handles offline fallback data', () => { ... })
  it('validates version IDs correctly', () => { ... })
})
```

## Integration with Existing Patterns

### Navigation
The feature integrates with existing Civic Help Setu navigation:
- Added to the main navigation sidebar under "Data Quality" or "Dataset Catalogue"
- Consistent with existing feature routing patterns (`/features/3856/*`)
- Uses existing design tokens, colors, and component patterns

### Design System
- Follows existing component patterns from feature #3956 and others
- Uses the same color typography, and spacing scales
- Leverages existing localization infrastructure
- Reuses existing accessibility utilities and hooks

### State Management
- Services use in-memory storage (replaceable with real database persistence)
- Follows the existing service pattern (see `src/services/` for reference)
- Emits events that could integrate with existing event bus systems
- Compatible with existing tenant isolation and authorization patterns

## Change Log

### v0.1.0 (Initial Implementation)
- Core data models defined
- Correction request submission API
- Version history tracking
- Public changelog generation
- Custodian decision workflow
- Privacy safeguards (PII redaction)
- Accessible UI components
- Synthetic fixtures and documentation
- Test coverage guidelines

## Additional Resources

- **Related feature**: #3956 Indian Traveller Evacuation Hub (models and patterns reference)
- **Design system**: Check `src/components/` for shared UI components
- **Service patterns**: Review `src/services/` for existing service implementations
- **Accessibility**: Refer to `src/utils/accessibility/` for utility functions
- **Localization**: Check `src/locales/` for translation keys and patterns