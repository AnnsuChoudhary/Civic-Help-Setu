import { Search, X, Filter } from 'lucide-react';

const CATEGORY_LABELS = {
  all: 'All Categories',
  schedule: 'Published Schedule',
  tariff: 'Tariff / Fee Rules',
  free_quota: 'Free Quota',
  paid_booking: 'Paid Booking',
  emergency: 'Emergency Supply',
  grievance: 'Grievance / Escalation',
};

const FRESHNESS_LABELS = {
  all: 'All Freshness States',
  current: 'Current (Within Interval)',
  stale: 'Stale (Needs Re-verification)',
  unverified: 'Unverified / Pending',
  invalid_date: 'Invalid Date',
};

export default function WaterTankerFilters({
  states = ['All'],
  cities = ['All'],
  wards = ['All'],
  categories = ['all'],
  selectedState = 'All',
  onStateChange,
  selectedCity = 'All',
  onCityChange,
  selectedWard = 'All',
  onWardChange,
  selectedSupplyType = 'all',
  onSupplyTypeChange,
  selectedCategory = 'all',
  onCategoryChange,
  selectedFreshness = 'all',
  onFreshnessChange,
  sortBy = 'relevance',
  onSortChange,
  searchQuery = '',
  onSearchChange,
  onResetFilters,
  resultCount = 0,
}) {
  const activeChips = [];
  if (searchQuery.trim()) {
    activeChips.push({ key: 'search', label: `Search: "${searchQuery.trim()}"`, clear: () => onSearchChange?.('') });
  }
  if (selectedState !== 'All') {
    activeChips.push({ key: 'state', label: `State: ${selectedState}`, clear: () => onStateChange?.('All') });
  }
  if (selectedCity !== 'All') {
    activeChips.push({ key: 'city', label: `City: ${selectedCity}`, clear: () => onCityChange?.('All') });
  }
  if (selectedWard !== 'All') {
    activeChips.push({ key: 'ward', label: `Ward: ${selectedWard}`, clear: () => onWardChange?.('All') });
  }
  if (selectedSupplyType !== 'all') {
    activeChips.push({
      key: 'supplyType',
      label: selectedSupplyType === 'free' ? 'Quota: Free / Rationed' : 'Quota: Paid Tariff',
      clear: () => onSupplyTypeChange?.('all'),
    });
  }
  if (selectedCategory !== 'all') {
    activeChips.push({
      key: 'category',
      label: `Category: ${CATEGORY_LABELS[selectedCategory] || selectedCategory}`,
      clear: () => onCategoryChange?.('all'),
    });
  }
  if (selectedFreshness !== 'all') {
    activeChips.push({
      key: 'freshness',
      label: `Freshness: ${FRESHNESS_LABELS[selectedFreshness] || selectedFreshness}`,
      clear: () => onFreshnessChange?.('all'),
    });
  }

  const isFiltered = activeChips.length > 0;

  return (
    <section
      aria-label="Search and filter municipal water authorities"
      style={{
        borderRadius: '1rem',
        border: '1px solid var(--border-color, #e2e8f0)',
        backgroundColor: 'var(--surface, #ffffff)',
        padding: '1.25rem',
        marginBottom: '1.5rem',
        display: 'flex',
        flexDirection: 'column',
        gap: '1rem',
        boxSizing: 'border-box',
        maxWidth: '100%',
      }}
    >
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: '0.75rem',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
          <Filter size={18} style={{ color: 'var(--primary, #2563eb)' }} aria-hidden="true" />
          <span style={{ fontWeight: 600, fontSize: '0.95rem', color: 'var(--text, #0f172a)' }}>
            Search &amp; Filter Municipal Water Authorities
          </span>
          <span
            role="status"
            aria-live="polite"
            style={{
              fontSize: '0.8rem',
              backgroundColor: 'var(--surface-raised, #f1f5f9)',
              color: 'var(--text-secondary, #475569)',
              padding: '0.15rem 0.55rem',
              borderRadius: '999px',
              fontWeight: 500,
            }}
          >
            {resultCount} {resultCount === 1 ? 'Authority' : 'Authorities'} Found
          </span>
        </div>

        {isFiltered && (
          <button
            type="button"
            onClick={onResetFilters}
            style={{
              background: 'none',
              border: '1px solid var(--border-color, #cbd5e1)',
              borderRadius: '0.375rem',
              color: 'var(--primary, #2563eb)',
              fontSize: '0.85rem',
              fontWeight: 500,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.25rem',
              padding: '0.3rem 0.65rem',
            }}
          >
            <X size={14} aria-hidden="true" />
            <span>Reset All Filters</span>
          </button>
        )}
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))',
          gap: '0.875rem',
        }}
      >
        {/* Search Input */}
        <div>
          <label
            htmlFor="tanker-search"
            style={{ display: 'block', fontSize: '0.8rem', fontWeight: 500, color: 'var(--text-secondary, #475569)', marginBottom: '0.35rem' }}
          >
            Phrase, Authority, Location, or Record ID
          </label>
          <div style={{ position: 'relative' }}>
            <Search
              size={16}
              style={{
                position: 'absolute',
                left: '0.75rem',
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--text-tertiary, #64748b)',
              }}
              aria-hidden="true"
            />
            <input
              id="tanker-search"
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange?.(e.target.value)}
              placeholder="e.g. DJB, Karol Bagh, delhi-djb-central"
              style={{
                width: '100%',
                boxSizing: 'border-box',
                padding: '0.55rem 0.75rem 0.55rem 2.25rem',
                borderRadius: '0.5rem',
                border: '1px solid var(--border-color, #cbd5e1)',
                backgroundColor: 'var(--surface, #ffffff)',
                color: 'var(--text, #0f172a)',
                fontSize: '0.875rem',
              }}
            />
          </div>
        </div>

        {/* State Selector */}
        {onStateChange && (
          <div>
            <label
              htmlFor="tanker-state-select"
              style={{ display: 'block', fontSize: '0.8rem', fontWeight: 500, color: 'var(--text-secondary, #475569)', marginBottom: '0.35rem' }}
            >
              State / Union Territory
            </label>
            <select
              id="tanker-state-select"
              value={selectedState}
              onChange={(e) => onStateChange(e.target.value)}
              style={{
                width: '100%',
                boxSizing: 'border-box',
                padding: '0.55rem 0.75rem',
                borderRadius: '0.5rem',
                border: '1px solid var(--border-color, #cbd5e1)',
                backgroundColor: 'var(--surface, #ffffff)',
                color: 'var(--text, #0f172a)',
                fontSize: '0.875rem',
              }}
            >
              {states.map((st) => (
                <option key={st} value={st}>
                  {st === 'All' ? 'All States / UTs' : st}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* City Selector */}
        <div>
          <label
            htmlFor="tanker-city-select"
            style={{ display: 'block', fontSize: '0.8rem', fontWeight: 500, color: 'var(--text-secondary, #475569)', marginBottom: '0.35rem' }}
          >
            City / Metropolitan Area
          </label>
          <select
            id="tanker-city-select"
            value={selectedCity}
            onChange={(e) => onCityChange?.(e.target.value)}
            style={{
              width: '100%',
              boxSizing: 'border-box',
              padding: '0.55rem 0.75rem',
              borderRadius: '0.5rem',
              border: '1px solid var(--border-color, #cbd5e1)',
              backgroundColor: 'var(--surface, #ffffff)',
              color: 'var(--text, #0f172a)',
              fontSize: '0.875rem',
            }}
          >
            {cities.map((city) => (
              <option key={city} value={city}>
                {city === 'All' ? 'All Metropolitan Cities' : city}
              </option>
            ))}
          </select>
        </div>

        {/* Ward Selector */}
        <div>
          <label
            htmlFor="tanker-ward-select"
            style={{ display: 'block', fontSize: '0.8rem', fontWeight: 500, color: 'var(--text-secondary, #475569)', marginBottom: '0.35rem' }}
          >
            Ward / Supply Locality
          </label>
          <select
            id="tanker-ward-select"
            value={selectedWard}
            onChange={(e) => onWardChange?.(e.target.value)}
            style={{
              width: '100%',
              boxSizing: 'border-box',
              padding: '0.55rem 0.75rem',
              borderRadius: '0.5rem',
              border: '1px solid var(--border-color, #cbd5e1)',
              backgroundColor: 'var(--surface, #ffffff)',
              color: 'var(--text, #0f172a)',
              fontSize: '0.875rem',
            }}
          >
            {wards.map((ward) => (
              <option key={ward} value={ward}>
                {ward === 'All' ? 'All Wards / Localities' : ward}
              </option>
            ))}
          </select>
        </div>

        {/* Supply Type */}
        <div>
          <label
            htmlFor="tanker-supply-type"
            style={{ display: 'block', fontSize: '0.8rem', fontWeight: 500, color: 'var(--text-secondary, #475569)', marginBottom: '0.35rem' }}
          >
            Supply Quota Type
          </label>
          <select
            id="tanker-supply-type"
            value={selectedSupplyType}
            onChange={(e) => onSupplyTypeChange?.(e.target.value)}
            style={{
              width: '100%',
              boxSizing: 'border-box',
              padding: '0.55rem 0.75rem',
              borderRadius: '0.5rem',
              border: '1px solid var(--border-color, #cbd5e1)',
              backgroundColor: 'var(--surface, #ffffff)',
              color: 'var(--text, #0f172a)',
              fontSize: '0.875rem',
            }}
          >
            <option value="all">All Quotas (Free &amp; Paid)</option>
            <option value="free">Free Emergency / Rationed Quota</option>
            <option value="paid">Statutory Tariff Paid Booking</option>
          </select>
        </div>

        {/* Category */}
        {onCategoryChange && (
          <div>
            <label
              htmlFor="tanker-category-select"
              style={{ display: 'block', fontSize: '0.8rem', fontWeight: 500, color: 'var(--text-secondary, #475569)', marginBottom: '0.35rem' }}
            >
              Information Category
            </label>
            <select
              id="tanker-category-select"
              value={selectedCategory}
              onChange={(e) => onCategoryChange(e.target.value)}
              style={{
                width: '100%',
                boxSizing: 'border-box',
                padding: '0.55rem 0.75rem',
                borderRadius: '0.5rem',
                border: '1px solid var(--border-color, #cbd5e1)',
                backgroundColor: 'var(--surface, #ffffff)',
                color: 'var(--text, #0f172a)',
                fontSize: '0.875rem',
              }}
            >
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {CATEGORY_LABELS[cat] || cat.replace(/_/g, ' ')}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Freshness */}
        {onFreshnessChange && (
          <div>
            <label
              htmlFor="tanker-freshness-select"
              style={{ display: 'block', fontSize: '0.8rem', fontWeight: 500, color: 'var(--text-secondary, #475569)', marginBottom: '0.35rem' }}
            >
              Source Freshness
            </label>
            <select
              id="tanker-freshness-select"
              value={selectedFreshness}
              onChange={(e) => onFreshnessChange(e.target.value)}
              style={{
                width: '100%',
                boxSizing: 'border-box',
                padding: '0.55rem 0.75rem',
                borderRadius: '0.5rem',
                border: '1px solid var(--border-color, #cbd5e1)',
                backgroundColor: 'var(--surface, #ffffff)',
                color: 'var(--text, #0f172a)',
                fontSize: '0.875rem',
              }}
            >
              {Object.entries(FRESHNESS_LABELS).map(([k, label]) => (
                <option key={k} value={k}>
                  {label}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Sort */}
        {onSortChange && (
          <div>
            <label
              htmlFor="tanker-sort-select"
              style={{ display: 'block', fontSize: '0.8rem', fontWeight: 500, color: 'var(--text-secondary, #475569)', marginBottom: '0.35rem' }}
            >
              Order Results By
            </label>
            <select
              id="tanker-sort-select"
              value={sortBy}
              onChange={(e) => onSortChange(e.target.value)}
              style={{
                width: '100%',
                boxSizing: 'border-box',
                padding: '0.55rem 0.75rem',
                borderRadius: '0.5rem',
                border: '1px solid var(--border-color, #cbd5e1)',
                backgroundColor: 'var(--surface, #ffffff)',
                color: 'var(--text, #0f172a)',
                fontSize: '0.875rem',
              }}
            >
              <option value="relevance">Relevance (Match Score &amp; ID)</option>
              <option value="freshness">Freshest Verified First</option>
              <option value="authority_az">Authority Name (A–Z)</option>
              <option value="tariff_low_high">Lowest Published Tariff</option>
            </select>
          </div>
        )}
      </div>

      {/* Active filter chips */}
      {isFiltered && (
        <div
          aria-label="Active filters"
          style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', alignItems: 'center' }}
        >
          <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary, #475569)' }}>
            Active filters:
          </span>
          {activeChips.map((chip) => (
            <button
              key={chip.key}
              type="button"
              onClick={chip.clear}
              aria-label={`Remove filter ${chip.label}`}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.3rem',
                padding: '0.2rem 0.55rem',
                borderRadius: '999px',
                border: '1px solid rgba(37, 99, 235, 0.35)',
                backgroundColor: 'rgba(37, 99, 235, 0.08)',
                color: 'var(--primary, #1d4ed8)',
                fontSize: '0.75rem',
                fontWeight: 500,
                cursor: 'pointer',
              }}
            >
              <span>{chip.label}</span>
              <X size={12} aria-hidden="true" />
            </button>
          ))}
        </div>
      )}

      {/* Search disclaimer */}
      <p style={{ margin: 0, fontSize: '0.78rem', color: 'var(--text-secondary, #475569)' }}>
        Results are matched on record ID, authority name, short code, state, city, zone, ward, category, and supply criteria.{' '}
        <strong>A match does not imply eligibility</strong> for free or subsidised water supply.
      </p>
    </section>
  );
}

