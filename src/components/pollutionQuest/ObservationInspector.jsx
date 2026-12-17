import { AlertTriangle, CheckCircle2, ClipboardList, Gauge } from 'lucide-react';
import { computeObservationDiagnostics } from '../../services/pollutionEvidenceQuestService.js';

export default function ObservationInspector({ scenario, isPlainLanguage = false }) {
  const obs = scenario?.observations;
  if (!obs) return null;

  const diag = computeObservationDiagnostics(obs);
  const title = isPlainLanguage ? obs.plainLanguageTitle || obs.title : obs.title;

  return (
    <section className="peq-card peq-inspector" aria-labelledby="peq-inspector-heading">
      <div className="peq-inspector-header">
        <div>
          <span className="peq-pill peq-pill--synthetic">SYNTHETIC PRACTICE LOG</span>
          <h2 id="peq-inspector-heading" className="peq-section-title">
            {title}
          </h2>
        </div>
        <div className="peq-meta-strip">
          <span>
            <strong>Dataset:</strong> {obs.datasetId}
          </span>
          <span>
            <strong>Window:</strong> {obs.samplingWindow}
          </span>
        </div>
      </div>

      <div className="peq-device-grid">
        <div className="peq-device-box">
          <div className="peq-device-label">Citizen Sensor / Method</div>
          <div className="peq-device-value">{obs.sensorType}</div>
        </div>
        <div className="peq-device-box">
          <div className="peq-device-label">Reference Benchmark Method</div>
          <div className="peq-device-value">{obs.referenceMethod}</div>
        </div>
        <div className={`peq-device-box ${diag.hasCalibrationGap ? 'peq-device-box--warn' : ''}`}>
          <div className="peq-device-label">Calibration Log Status</div>
          <div className="peq-device-value">
            {diag.hasCalibrationGap && <AlertTriangle size={15} aria-hidden="true" className="peq-inline-icon" />}
            {obs.calibrationLogStatus}
          </div>
        </div>
      </div>

      <div className="peq-kpi-row" aria-label="Deterministic observation diagnostics">
        <div className="peq-kpi-card">
          <Gauge size={16} aria-hidden="true" />
          <div>
            <div className="peq-kpi-label">Sensor / Ref Mean Ratio</div>
            <div className="peq-kpi-val">{diag.meanRatio}x</div>
          </div>
        </div>
        <div className="peq-kpi-card">
          <ClipboardList size={16} aria-hidden="true" />
          <div>
            <div className="peq-kpi-label">Window Coverage vs. Standard</div>
            <div className="peq-kpi-val">
              {diag.windowCoveragePct}% ({diag.totalSampleMinutes} / {diag.targetStandardMinutes} min)
            </div>
          </div>
        </div>
        <div className="peq-kpi-card">
          <AlertTriangle size={16} aria-hidden="true" />
          <div>
            <div className="peq-kpi-label">Metadata Completeness</div>
            <div className="peq-kpi-val">
              {diag.metadataCompletenessPct}% ({diag.metadataPresentCount}/{diag.metadataTotalCount} present)
            </div>
          </div>
        </div>
      </div>

      <div
        className="peq-table-scroll"
        role="region"
        aria-label={`${title} observations table`}
        tabIndex={0}
      >
        <table className="peq-table">
          <caption>
            Fictional {scenario.domain} observations ({obs.unit}) compared against reference method.
          </caption>
          <thead>
            <tr>
              {obs.columns.map((col) => (
                <th key={col.key} scope="col">
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {obs.rows.map((row) => (
              <tr key={row.id}>
                {obs.columns.map((col, idx) => (
                  <td key={col.key} data-label={col.label}>
                    {idx === 0 ? <strong>{row[col.key]}</strong> : String(row[col.key] ?? '—')}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="peq-metadata-status-block">
        <h3 className="peq-subsection-title">Observation Metadata Inventory</h3>
        <ul className="peq-metadata-list">
          {obs.requiredMetadataFields.map((field) => (
            <li
              key={field.id}
              className={`peq-metadata-item ${field.present ? 'is-present' : 'is-missing'}`}
            >
              {field.present ? (
                <CheckCircle2 size={15} aria-hidden="true" />
              ) : (
                <AlertTriangle size={15} aria-hidden="true" />
              )}
              <span>{field.label}</span>
              <span className={`peq-badge ${field.present ? 'peq-badge--ok' : 'peq-badge--warn'}`}>
                {field.present ? 'Present' : 'Missing'}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
