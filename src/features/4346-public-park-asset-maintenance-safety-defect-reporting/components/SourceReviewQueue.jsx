/**
 * src/features/4346-public-park-asset-maintenance-safety-defect-reporting/components/SourceReviewQueue.jsx
 * 
 * Source review queue interface for moderating park asset sources and reports.
 * Features approval, correction, rejection, and retirement actions with audit logging.
 * Accessible, keyboard-operable.
 */

import { useId, useState } from 'react';
import {
  SourceReviewStatus,
  ModerationAction,
  ModerationReason,
  JURISDICTION,
} from '../models/index.js';

/**
 * SourceReviewQueue - moderation interface for source and report review
 */
function SourceReviewQueue({ sources = [], onAction }) {
  const id = useId();
  const [filterStatus, setFilterStatus] = useState('');
  const [searchTerm, setSearchTerm] = useState('');

  // Filter sources based on status and search
  const filteredSources = sources.filter(source => {
    // Status filter
    if (filterStatus && source.currentStatus !== filterStatus) {
      return false;
    }
    // Search term filter
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      if (
        !source.sourceTitle.toLowerCase().includes(term) &&
        !source.sourceId.toLowerCase().includes(term)
      ) {
        return false;
      }
    }
    return true;
  });

  const [selectedSource, setSelectedSource] = useState(null);

  const handleAction = async (action, source) => {
    if (!source.canApprove() && action === ModerationAction.APPROVE) {
      // Show notification - can't approve from current status
      return;
    }
    if (!source.canReject() && action === ModerationAction.REJECT) {
      // Show notification - can't reject from current status
      return;
    }
    if (!source.canRetire() && action === ModerationAction.RETIRE) {
      // Show notification - can't retire from current status
      return;
    }
    if (!source.canCorrect() && action === ModerationAction.CORRECT) {
      // Show notification - can't correct from current status
      return;
    }

    setSelectedSource(null);
    await onAction(action, source);
  };

  const resetFilters = () => {
    setFilterStatus('');
    setSearchTerm('');
  };

  return (
    <div className="space-y-4">
      <header className="border-bottom pb-4 mb-4">
        <h2 className="text-xl font-semibold">
          Source Review Queue ({filteredSources.length})
        </h2>
      </header>

      {/* Filter controls */}
      <div className="border rounded p-4 mb-4">
        <form onSubmit={(e) => e.preventDefault()}>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {/* Status filter */}
            <div>
              <label className="text-sm font-medium">Status</label>
              <select
                onChange={(e) => setFilterStatus(e.target.value)}
                className="mt-1 block w-full rounded border"
                aria-label="Filter sources by status"
              >
                <option value="">All Statuses</option>
                <option value={SourceReviewStatus.PENDING}>Pending</option>
                <option value={SourceReviewStatus.APPROVED}>Approved</option>
                <option value={SourceReviewStatus.CORRECTED}>Corrected</option>
                <option value={SourceReviewStatus.REJECTED}>Rejected</option>
                <option value={SourceReviewStatus.RETIRED}>Retired</option>
                <option value={SourceReviewStatus.UNDER_REVIEW}>Under Review</option>
              </select>
            </div>

            {/* Search */}
            <div>
              <label className="text-sm font-medium">Search</label>
              <input
                type="text"
                onChange={(e) => setSearchTerm(e.target.value)}
                value={searchTerm}
                placeholder="Search source ID or title..."
                className="mt-1 block w-full rounded border"
                aria-label="Search sources in review queue"
              />
            </div>

            {/* Reset filters */}
            {filteredSources.length < sources.length && (
              <div>
                <button
                  type="button"
                  onClick={resetFilters}
                  className="mt-1 text-sm text-link hover:underline"
                  aria-label="Reset all filters"
                >
                  Reset
                </button>
              </div>
            )}

            {/* Action buttons for selected source */}
            {selectedSource && (
              <div className="justify-self-end">
                <button
                  onClick={() =>
                    handleAction(ModerationAction.APPROVE, selectedSource)
                  }
                  className="mt-1 text-sm text-green-600 hover:underline"
                  disabled={!selectedSource.canApprove()}
                  aria-label="Approve source"
                >
                  Approve
                </button>
                <button
                  onClick={() => handleAction(ModerationAction.CORRECT, selectedSource)}
                  className="mt-1 text-sm text-yellow-600 hover:underline"
                  disabled={!selectedSource.canCorrect()}
                  aria-label="Correct source"
                >
                  Correct
                </button>
                <button
                  onClick={() => handleAction(ModerationAction.REJECT, selectedSource)}
                  className="mt-1 text-sm text-red-600 hover:underline"
                  disabled={!selectedSource.canReject()}
                  aria-label="Reject source"
                >
                  Reject
                </button>
                <button
                  onClick={() => handleAction(ModerationAction.RETIRE, selectedSource)}
                  className="mt-1 text-sm text-gray-600 hover:underline"
                  disabled={!selectedSource.canRetire()}
                  aria-label="Retire source"
                >
                  Retire
                </button>
              </div>
            )}
          </div>
        </form>
      </div>

      {/* Empty state */}
      {filteredSources.length === 0 && (
        <div
          role="region"
          aria-live="polite"
          className "text-center py-8 text-muted-foreground"
        >
          {searchTerm
            ? 'No sources match the search criteria.'
            : 'No sources in the review queue match the applied filters.'}
        </div>
      )}

      {/* Source list */}
      <div className="space-y-3 max-h-[calc(100vh-320px)] overflow-y-auto">
        {filteredSources.map((source) => (
          <div
            key={source.recordId}
            role="button"
            tabIndex={0}
            onClick={() => setSelectedSource(source)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setSelectedSource(source);
              }
            }}
            className "border rounded p-3 hover:cursor-pointer transition-colors${
              selectedSource?.recordId === source.recordId
                ? 'bg-accent/20'
                : 'border-transparent'
            }"
            style={{
              borderColor:
                selectedSource?.recordId === source.recordId
                  ? 'var(--border-accent)'
                  : 'var(--border-input)',
            }}
          >
            <div className="flex items-start justify-between">
              <div className="flex-1 min-w-0">
                <h3 className="font-medium truncate line-clamp-1">
                  {source.sourceTitle}
                </h3>
                <p className="text-xs text-muted-foreground line-clamp-1">
                  {source.sourceId}
                </p>
                <p className="text-caption text-muted-foreground mt-1">
                  {source.jurisdiction || 'Jurisdiction not specified'}
                </p>
              </div>

              <div className="text-right text-xs">
                <span
                  className={
                    source.currentStatus === SourceReviewStatus.PENDING
                      ? 'badge-pending'
                      : source.currentStatus === SourceReviewStatus.APPROVED
                      ? 'badge-approved'
                      : source.currentStatus === SourceReviewStatus.CORRECTED
                      ? 'badge-corrected'
                      : source.currentStatus === SourceReviewStatus.REJECTED
                      ? 'badge-rejected'
                      : source.currentStatus === SourceReviewStatus.RETIRED
                      ? 'badge-retired'
                      : 'badge-under-review'
                  }
                >
                  {source.currentStatus}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * Export component
 */
export { SourceReviewQueue };