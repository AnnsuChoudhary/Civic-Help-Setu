import { CheckCircle2, Clock, ShieldCheck, AlertTriangle, Users } from 'lucide-react';

/**
 * Displays the fictional volunteer roster, consent scopes, safeguarding status,
 * and live-projected shift hours & workload fairness.
 */
export default function DispatchRosterPanel({
  volunteers = [],
  workloads = [],
  fairness = null,
  isPlainLanguage = false,
}) {
  const workloadById = new Map((workloads || []).map((w) => [w.volunteerId, w]));

  return (
    <section
      className="vd-panel"
      aria-labelledby="vd-roster-heading"
    >
      <div className="vd-panel__header">
        <div>
          <h2 id="vd-roster-heading" className="vd-panel__title">
            <Users size={18} aria-hidden="true" />{' '}
            {isPlainLanguage
              ? 'Fictional Volunteer Roster & Consent Limits'
              : 'Fictional Volunteer Roster, Consent & Shift Capacity'}
          </h2>
          <p className="vd-panel__subtitle">
            {isPlainLanguage
              ? 'Check what each volunteer agreed to do, whether their safety briefing is done, and their hours today.'
              : 'Inspect opt-in consent scopes, safeguarding orientation status, skills, and shift-hour caps before dispatching.'}
          </p>
        </div>

        {fairness && (
          <div className="vd-fairness-pill" role="status" aria-live="polite">
            <Clock size={15} aria-hidden="true" />
            <span>
              {isPlainLanguage ? 'Fairness:' : 'Workload Fairness:'}{' '}
              <strong>{fairness.fairnessScore}/100</strong>{' '}
              ({fairness.minHours}h–{fairness.maxHours}h spread)
            </span>
          </div>
        )}
      </div>

      <div className="vd-table-wrap">
        <table className="vd-table">
          <thead>
            <tr>
              <th scope="col">{isPlainLanguage ? 'Volunteer (Fictional)' : 'Volunteer (Synthetic)'}</th>
              <th scope="col">{isPlainLanguage ? 'Skills & Languages' : 'Skills & Languages'}</th>
              <th scope="col">{isPlainLanguage ? 'Agreed Tasks (Consent)' : 'Opt-In Consent Scopes'}</th>
              <th scope="col">{isPlainLanguage ? 'Safety Check' : 'Safeguarding Status'}</th>
              <th scope="col">{isPlainLanguage ? 'Shift Hours' : 'Projected Shift Load'}</th>
            </tr>
          </thead>
          <tbody>
            {volunteers.map((vol) => {
              const wl = workloadById.get(vol.id);
              const totalHours = wl ? wl.totalHours : Number(vol.assignedHoursBeforeDrive || 0);
              const maxHours = Number(vol.maxShiftHours || 4);
              const overloaded = wl ? wl.overloaded : totalHours > maxHours;

              return (
                <tr key={vol.id} className={overloaded ? 'vd-row--warn' : ''}>
                  <th scope="row" className="vd-cell-volunteer">
                    <div className="vd-vol-name">{vol.name}</div>
                    <div className="vd-vol-note">
                      {isPlainLanguage ? vol.plainLanguageBio : vol.accessibilityNotes}
                    </div>
                  </th>
                  <td>
                    <div className="vd-chip-list">
                      {(vol.skills || []).map((skill) => (
                        <span key={skill} className="vd-chip">
                          {skill}
                        </span>
                      ))}
                    </div>
                    <div className="vd-meta-line">
                      {isPlainLanguage ? 'Languages:' : 'Languages:'}{' '}
                      {(vol.languages || []).join(', ')}
                    </div>
                  </td>
                  <td>
                    <div className="vd-chip-list">
                      {(vol.consentScopes || []).map((scope) => (
                        <span key={scope} className="vd-chip vd-chip--consent">
                          <CheckCircle2 size={12} aria-hidden="true" /> {scope}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td>
                    <span
                      className={`vd-status-badge ${
                        vol.safeguardingStatus === 'verified-orientation'
                          ? 'vd-status-badge--ok'
                          : 'vd-status-badge--warn'
                      }`}
                    >
                      {vol.safeguardingStatus === 'verified-orientation' ? (
                        <ShieldCheck size={13} aria-hidden="true" />
                      ) : (
                        <AlertTriangle size={13} aria-hidden="true" />
                      )}{' '}
                      {vol.safeguardingStatus}
                    </span>
                    {vol.ageBand === 'youth-16-17' && (
                      <div className="vd-meta-line">Youth (16–17 · supervised zones only)</div>
                    )}
                  </td>
                  <td>
                    <div className={overloaded ? 'vd-hours vd-hours--over' : 'vd-hours'}>
                      <strong>{totalHours}h</strong> / {maxHours}h max
                    </div>
                    {overloaded && (
                      <div className="vd-inline-alert" role="note">
                        Exceeds shift cap
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
