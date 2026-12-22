/**
 * @file SchoolDirectoryTable.jsx
 * @description Displays a table of government schools available for
 * safety audit, with UDISE codes, names, locations, and action buttons
 * to initiate an audit. Follows existing Civic Help Setu design patterns.
 */

import { FileText, Plus, Search, X } from 'lucide-react';

export default function SchoolDirectoryTable({
  schools = [],
  onConductAudit,
  onExportChecklist,
  onSearchChange,
  loading = false,
  error = null,
  noResults = false,
}) {
  const classes = {
    table: 'w-full rounded-lg overflow-hidden',
    thead: 'bg-white border-b',
    th: 'px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider',
    tbody: 'bg-muted',
    tr: 'hover:bg-border border-b last:border-0',
    td: 'px-6 py-4 whitespace-nowrap',
    cell: 'text-sm font-medium text-gray-900',
    secondary: 'text-xs text-gray-500',
    actions: 'flex items-center space-x-2',
    btn: 'rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2',
    secondaryBtn: 'btn-secondary',
    primaryBtn: 'btn-primary',
  };

  return (
    <div style={{ marginBottom: '1rem' }}>
      {/* Table header */}
      {loading ? (
        <p style={{ textAlign: 'center', padding: '1rem', color: 'var(--text-secondary)' }}>
          Loading schools...
        </p>
      ) : noResults ? (
        <p style={{ textAlign: 'center', padding: '1rem', color: 'var(--text-secondary)' }}>
          No schools found. Try adjusting the search filters.
        </p>
      ) : (
        <table>
          <thead>
            <tr className={classes.thead}>
              <th className={classes.th}>UDISE Code & School Name</th>
              <th className={classes.th}>Location</th>
              <th className={classes.th}>Category</th>
              <th className={classes.th}>Audit Readiness</th>
              <th className={classes.th} style={{ width: '120px' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {schools.map((school) => {
              const readiness = school.auditReadiness
                ? `${school.auditReadiness}/100`
                : '—';
              const category = school.category || '—';
              const location = school.location || '—';

              return (
                <tr key={school.id} className={classes.tr}>
                  <td className={classes.td}>
                    <div className={classes.cell}>
                      <span className={classes.secondary}>{school.udiseCode}</span>
                    </div>
                    <div className={classes.cell} style={{ fontWeight: 600, marginTop: '0.2rem' }}>
                      {school.name}
                    </div>
                    <div className={classes.secondary} style={{ marginTop: '0.2rem' }}>
                      {school.level || ''}
                    </div>
                  </td>

                  <td className={classes.td}>
                    <div className={classes.cell}>
                      {school.district || ''}
                    </div>
                    <div className={classes.secondary}>
                      {school.blockOrWard || ''}
                    </div>
                  </td>

                  <td className={classes.td}>
                    <div className={classes.cell}>{category}</div>
                  </td>

                  <td className={classes.td}>
                    <div className={classes.cell}>{readiness}</div>
                  </td>

                  <td className={classes.actions}>
                    <button
                      type="button"
                      className={`${classes.btn} ${classes.secondaryBtn}`}
                      onClick={() => onExportChecklist(school.id)}
                      title="Export checklist"
                      style={{
                        padding: '0.35rem 0.6rem',
                        fontSize: '0.78rem',
                        background: 'rgba(15, 23, 42, 0.05)',
                        color: 'var(--text-secondary)',
                      }}
                    >
                      <FileText size={12} /> List
                    </button>
                    <button
                      type="button"
                      className={`${classes.btn} ${classes.primaryBtn}`}
                      onClick={() => onConductAudit(school.id)}
                      style={{
                        padding: '0.35rem 0.75rem',
                        fontSize: '0.78rem',
                        fontWeight: 600,
                        background: 'var(--primary, #2563eb)',
                        color: '#ffffff',
                      }}
                      title="Conduct safety audit"
                    >
                      <Plus size={12} /> Audit
                    </button>
                  </td>
                </tr>
              );
            })}

            {schools.length === 0 && !loading && (
              <tr>
                <td colSpan={5} className={`${classes.td} ${classes.secondary}`}>
                  {noResults ? 'No schools match your criteria.' : 'Add schools to begin audits.'}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      )}
    </div>
  );
}