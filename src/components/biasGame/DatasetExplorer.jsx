import { computeSubgroupDisparities } from '../../services/civicBiasInvestigationService';

const PROVENANCE_LABELS = {
  synthetic_primary: 'Synthetic Primary Dataset',
  synthetic_comparison: 'Synthetic Comparison Audit',
  synthetic_context: 'Synthetic Context Table',
};

export default function DatasetExplorer({
  datasets = [],
  inspectableDatasetIds = [],
  isPlainLanguage = false,
  reducedMotion = false,
}) {
  const visible = inspectableDatasetIds.length
    ? datasets.filter((d) => inspectableDatasetIds.includes(d.id))
    : datasets;

  if (visible.length === 0) {
    return (
      <section className="bias-game__card" aria-label="Synthetic datasets">
        <p className="bias-game__muted">No synthetic datasets are attached to this step.</p>
      </section>
    );
  }

  return (
    <section className="bias-game__datasets" aria-labelledby="bias-datasets-heading">
      <h3 id="bias-datasets-heading" className="bias-game__section-title">
        Synthetic Service Usage Evidence ({visible.length})
      </h3>

      {visible.map((ds) => {
        const stats = computeSubgroupDisparities(ds);
        const title = isPlainLanguage ? ds.plainLanguageTitle || ds.title : ds.title;
        const description = isPlainLanguage
          ? ds.plainLanguageDescription || ds.description
          : ds.description;

        return (
          <article key={ds.id} className="bias-game__card" aria-labelledby={`ds-title-${ds.id}`}>
            <div className="bias-game__header-row">
              <div>
                <h4 id={`ds-title-${ds.id}`} className="bias-game__card-title">
                  {title}
                </h4>
                <p className="bias-game__muted">{description}</p>
              </div>
              <span className="bias-game__badge">
                {PROVENANCE_LABELS[ds.provenanceStatus] || 'Synthetic Dataset'}
              </span>
            </div>

            <dl className="bias-game__meta-grid">
              <div>
                <dt>Collection channel</dt>
                <dd>{ds.collectionChannel}</dd>
              </div>
              <div>
                <dt>Observed records</dt>
                <dd>{ds.sampleSize?.toLocaleString?.() ?? ds.sampleSize}</dd>
              </div>
              <div>
                <dt>Full service denominator</dt>
                <dd>{ds.populationDenominator?.toLocaleString?.() ?? ds.populationDenominator}</dd>
              </div>
              <div>
                <dt>Frame / sample coverage</dt>
                <dd>{stats.coverageRatePct !== null ? `${stats.coverageRatePct}%` : 'N/A'}</dd>
              </div>
            </dl>

            <div
              className="bias-game__table-scroll"
              tabIndex={0}
              role="region"
              aria-label={`${title} subgroup comparison table`}
            >
              <table className="bias-game__table">
                <caption className="sr-only">
                  {title}: Observed share compared with service population share
                </caption>
                <thead>
                  <tr>
                    <th scope="col">Subgroup</th>
                    <th scope="col">Observed %</th>
                    <th scope="col">Population %</th>
                    <th scope="col">Gap (pts)</th>
                    <th scope="col">Representation</th>
                    <th scope="col">Channel / Access Context</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.rows.map((row) => {
                    const groupLabel = isPlainLanguage
                      ? row.plainLanguageGroupLabel || row.groupLabel
                      : row.groupLabel;
                    const gapPrefix = row.gapPct > 0 ? '+' : '';
                    const statusClass = row.isUnderrepresented
                      ? 'bias-game__pill--under'
                      : row.isOverrepresented
                        ? 'bias-game__pill--over'
                        : 'bias-game__pill--balanced';
                    const statusLabel = row.isUnderrepresented
                      ? 'Underrepresented'
                      : row.isOverrepresented
                        ? 'Overrepresented'
                        : 'Near Parity';

                    return (
                      <tr key={row.id}>
                        <th scope="row">{groupLabel}</th>
                        <td>
                          <span>{row.observedSharePct.toFixed(1)}%</span>
                          <span className="bias-game__bar-track" aria-hidden="true">
                            <span
                              className={`bias-game__bar-fill ${reducedMotion ? 'bias-game__bar-fill--static' : ''}`}
                              style={{ width: `${Math.min(100, Math.max(2, row.observedSharePct))}%` }}
                            />
                          </span>
                        </td>
                        <td>{row.populationSharePct.toFixed(1)}%</td>
                        <td>
                          {gapPrefix}
                          {row.gapPct.toFixed(1)}
                        </td>
                        <td>
                          <span className={`bias-game__pill ${statusClass}`}>{statusLabel}</span>
                        </td>
                        <td>{row.accessChannelNote}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </article>
        );
      })}
    </section>
  );
}
