/**
 * src/features/4346-public-park-asset-maintenance-safety-defect-reporting/components/ParkAssetList.jsx
 * 
 * Displays a list of park assets with filtering, sorting, and status indicators.
 * Accessible, keyboard-operable, mobile-responsive.
 */

import { useId } from 'react';
import {
  AssetCategory,
  AssetStatus,
  AssetSeverity,
  JURISDICTION,
} from '../models/index.js';

/**
 * Filter options for the asset list
 */
const FILTER_OPTIONS = {
  categories: [
    { value: AssetCategory.PLAY_EQUIPMENT, label: 'Play Equipment' },
    { value: AssetCategory.PATHWAY, label: 'Pathway' },
    { value: AssetCategory.IRRIGATION, label: 'Irrigation' },
    { value: AssetCategory.LIGHTING, label: 'Lighting' },
    { value: AssetCategory.SIGNAGE, label: 'Signage' },
    { value: AssetCategory.AMENITY, label: 'Amenity' },
    { value: AssetCategory.OTHER, label: 'Other' },
  ],
  statuses: [
    { value: AssetStatus.ACTIVE, label: 'Active' },
    { value: AssetStatus.REPORTED, label: 'Reported' },
    { value: AssetStatus.UNDER_REVIEW, label: 'Under Review' },
    { value: AssetStatus.RESOLVED, label: 'Resolved' },
    { value: AssetStatus.CLOSED, label: 'Closed' },
  ],
  severities: [
    { value: AssetSeverity.LOW, label: 'Low' },
    { value: AssetSeverity.MEDIUM, label: 'Medium' },
    { value: AssetSeverity.HIGH, label: 'High' },
    { value: AssetSeverity.CRITICAL, label: 'Critical' },
  ],
  jurisdictions: [
    { value: JURISDICTION.CENTRAL, label: 'Central' },
    { value: JURISDICTION.STATE, label: 'State' },
    { value: JURISDICTION.DISTRICT, label: 'District' },
    { value: JURISDICTION.MUNICIPAL, label: 'Municipal' },
    { value: JURISDICTION.INSTITUTIONAL, label: 'Institutional' },
  ],
};

/**
 * ParkAssetList - displays a list of park assets with filtering capabilities
 */
function ParkAssetList({ assets = [], onAssetClick, filters = {} }) {
  const id = useId();

  // Compute filtered assets based on applied filters
  const filteredAssets = assets.filter(asset => {
    // Category filter
    if (filters.category && asset.category !== filters.category) {
      return false;
    }
    // Status filter
    if (filters.status && asset.status !== filters.status) {
      return false;
    }
    // Severity filter
    if (filters.severity && asset.severity !== filters.severity) {
      return false;
    }
    // Jurisdiction filter
    if (filters.jurisdiction && asset.jurisdiction !== filters.jurisdiction) {
      return false;
    }
    // Search term filter (match against name and description)
    if (filters.searchTerm) {
      const term = filters.searchTerm.toLowerCase();
      if (
        !asset.name.toLowerCase().includes(term) &&
        !asset.conditionDescription.toLowerCase().includes(term)
      ) {
        return false;
      }
    }
    return true;
  });

  // Sort assets: resolved/closed last, then by lastInspectedAt descending
  const sortedAssets = [...filteredAssets].sort((a, b) => {
    // Priority: ACTIVE/REPORTED first, then under_review, then RESOLVED/CLOSED
    const statusPriority = {
      [AssetStatus.ACTIVE]: 0,
      [AssetStatus.REPORTED]: 1,
      [AssetStatus.UNDER_REVIEW]: 2,
      [AssetStatus.RESOLVED]: 3,
      [AssetStatus.CLOSED]: 4,
    };
    const aPriority = statusPriority[a.status] || 5;
    const bPriority = statusPriority[b.status] || 5;
    if (aPriority !== bPriority) return aPriority - bPriority;

    // Then by last inspected date (newest first), nulls last
    const aDate = a.lastInspectedAt || new Date(0);
    const bDate = b.lastInspectedAt || new Date(0);
    return bDate - aDate;
  });

  return (
    <div
      role="region"
      aria-labelledby={`${id}-title`}
      className "space-y-4"
    >
      <h2 id={`${id}-title`} className="text-xl font-semibold">
        Park Assets ({sortedAssets.length})
      </h2>

      {/* Filter form */}
      <div className="border rounded p-4 mb-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            // Filters are managed by parent state; this form just resets
          }}
        >
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3 sm:grid-cols-2 lg:grid-cols-4">
            {/* Category filter */}
            <div>
              <label htmlFor={`${id}-category`} className="text-sm font-medium">
                Category
              </label>
              <select
                id={`${id}-category`}
                onChange={(e) => onAssetClick?.({ type: 'filter', field: 'category', value: e.target.value })}
                className="mt-1 block w-full rounded border"
              >
                <option value="">All Categories</option>
                {FILTER_OPTIONS.categories.map(opt => (
                  <option
                    key={opt.value}
                    value={opt.value}
                    selected={filters.category === opt.value}
                  >
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Status filter */}
            <div>
              <label htmlFor={`${id}-status`} className="text-sm font-medium">
                Status
              </label>
              <select
                id={`${id}-status`}
                onChange={(e) => onAssetClick?.({ type: 'filter', field: 'status', value: e.target.value })}
                className="mt-1 block w-full rounded border"
              >
                <option value="">All Statuses</option>
                {FILTER_OPTIONS.statuses.map(opt => (
                  <option
                    key={opt.value}
                    value={opt.value}
                    selected={filters.status === opt.value}
                  >
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Severity filter */}
            <div>
              <label htmlFor={`${id}-severity`} className="text-sm font-medium">
                Severity
              </label>
              <select
                id={`${id}-severity`}
                onChange={(e) => onAssetClick?.({ type: 'filter', field: 'severity', value: e.target.value })}
                className="mt-1 block w-full rounded border"
              >
                <option value="">All Severities</option>
                {FILTER_OPTIONS.severities.map(opt => (
                  <option
                    key={opt.value}
                    value={opt.value}
                    selected={filters.severity === opt.value}
                  >
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Jurisdiction filter */}
            <div>
              <label htmlFor={`${id}-jurisdiction`} className="text-sm font-medium">
                Jurisdiction
              </label>
              <select
                id={`${id}-jurisdiction`}
                onChange={(e) => onAssetClick?.({ type: 'filter', field: 'jurisdiction', value: e.target.value })}
                className="mt-1 block w-full rounded border"
              >
                <option value="">All Jurisdictions</option>
                {FILTER_OPTIONS.jurisdictions.map(opt => (
                  <option
                    key={opt.value}
                    value={opt.value}
                    selected={filters.jurisdiction === opt.value}
                  >
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Search term */}
            <div>
              <label htmlFor={`${id}-search`} className="text-sm font-medium">
                Search
              </label>
              <input
                type="text"
                id={`${id}-search`}
                placeholder="Search assets..."
                value={filters.searchTerm || ''}
                onChange={(e) =>
                  onAssetClick?.({
                    type: 'filter',
                    field: 'searchTerm',
                    value: e.target.value,
                  })
                }
                className="mt-1 block w-full rounded border"
                aria-label="Search park assets"
              />
            </div>

            {/* Reset filters button - only show when filters are active */}
            {Object.keys(filters).length > 0 && (
              <div>
                <button
                  type="button"
                  onClick={() => onAssetClick?.({ type: 'resetFilters' })}
                  className="mt-1 text-sm text-link capitalize hover:underline"
                  aria-label="Reset all filters"
                >
                  Reset
                </button>
              </div>
            )}
          </div>
        </form>
      </div>

      {/* Empty state */}
      {sortedAssets.length === 0 && (
        <div
          role="region"
          aria-live="polite"
          className "text-center py-8 text-muted-foreground"
        >
          {filters.searchTerm
            ? 'No assets match the search term.'
            : 'No assets found with the applied filters.'}
        </div>
      )}

      {/* Asset list */}
      <div className "space-y-3 max-h-[calc(100vh-280px)] overflow-y-auto" >
        {sortedAssets.map((asset) => (
          <div
            key={asset.assetId}
            role="article"
            tabIndex={0}
            onClick={() => onAssetClick?.(asset)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onAssetClick?.(asset);
              }
            }}
            className "border rounded p-4 hover:cursor-pointer transition-colors"
            style={{
              borderColor:
                asset.status === AssetStatus.RESOLVED ||
                asset.status === AssetStatus.CLOSED
                  ? 'var(--border-muted)'
                  : 'var(--border-input)',
            }}
          >
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <h3 className="font-medium truncate">{asset.name}</h3>
                <p className="text-xs text-muted-foreground line-clamp-2">
                  {asset.conditionDescription || 'No condition description'}
                </p>
                <div className="text-xs mt-1">
                  <span className="me-2">
                    {asset.category && (
                      <span
                        className={
                          asset.category === AssetCategory.PLAY_EQUIPMENT
                            ? 'badge-play-equipment'
                            : asset.category === AssetCategory.PATHWAY
                            ? 'badge-pathway'
                            : 'badge-other'
                        }
                      >
                        {asset.category}
                      </span>
                    )}
                  </span>
                  <span className="me-2">
                    {asset.jurisdiction && (
                      <span
                        className={
                          asset.jurisdiction === JURISDICTION.CENTRAL
                            ? 'badge-central'
                            : asset.jurisdiction === JURISDICTION.STATE
                            ? 'badge-state'
                            : 'badge-other'
                        }
                      >
                        {asset.jurisdiction}
                      </span>
                    )}
                  </span>
                  <span>
                    {asset.installedAt && (
                      <span className="text-caption">
                        Installed: {new Date(asset.installedAt).toLocaleDateString()}
                      </span>
                    )}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 text-xs">
                <span
                  className={
                    asset.status === AssetStatus.ACTIVE
                      ? 'badge-active'
                      : asset.status === AssetStatus.REPORTED
                      ? 'badge-reported'
                      : asset.status === AssetStatus.UNDER_REVIEW
                      ? 'badge-under-review'
                      : asset.status === AssetStatus.RESOLVED
                      ? 'badge-resolved'
                      : 'badge-closed'
                  }
                >
                  {asset.status}
                </span>
                {asset.severity && (
                  <span className="bg-muted/20 text-muted rounded px-2 py-0.5">
                    {asset.severity}
                  </span>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * NoAssetsState - empty state component
 */
function NoAssetsState({ hasSearched, filters }) {
  return (
    <div className="text-center py-8">
      {hasSearched ? (
        <p className="text-muted-foreground">No assets match the search criteria.</p>
      ) : (
        <p className="text-muted-foreground">
          No park assets are currently recorded. Add your first asset using the
          <a href="#report-defect" className="text-link">defect report form</a>.
        </p>
      )}
    </div>
  );
}

/**
 * Error state when asset loading fails
 */
function AssetListError({ error, onRetry }) {
  return (
    <div className="text-center py-8">
      <p className="text-error mb-2">Unable to load park assets at this time</p>
      <p className="text-sm text-muted-foreground">{error || 'Please try again later'}</p>
      {onRetry ? (
        <button
          onClick={onRetry}
          className="btn btn-sm secondary"
          aria-label="Retry loading park assets"
        >
          Retry
        </button>
      ) : null}
    </div>
  );
}

/**
 * Export component
 */
export { ParkAssetList, NoAssetsState, AssetListError };