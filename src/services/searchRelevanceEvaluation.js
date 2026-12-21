import { rankAndFilterServices } from './searchRankingEngine.js';

export const SEARCH_RELEVANCE_CASES = [
  { query: 'birth certificate', relevantIds: ['birth-certificate'], description: 'Exact service title.' },
  { query: 'income certificate', relevantIds: ['income-certificate'], description: 'Certificate discovery.' },
  { query: 'ration card', relevantIds: ['ration-card'], description: 'Public distribution service.' },
  { query: 'disability certificate', relevantIds: ['disability-certificate'], description: 'Disability documentation.' },
  { query: 'driving licence', relevantIds: ['driving-licence'], description: 'Transport service.' },
  { query: 'pension', relevantIds: ['old-age-pension'], description: 'Welfare benefit discovery.' },
  { query: 'scholarship', relevantIds: ['scholarship'], description: 'Education support.' },
  { query: 'trade licence', relevantIds: ['municipal-trade-licence'], description: 'Business permission.' },
];

const safeIds = (values) => [...new Set((Array.isArray(values) ? values : [])
  .filter((value) => typeof value === 'string' && value.trim()))];

function discountedGain(rankedIds, relevantIds) {
  const relevant = new Set(relevantIds);
  return rankedIds.reduce((sum, id, index) => sum + (relevant.has(id) ? 1 / Math.log2(index + 2) : 0), 0);
}

function idealDiscountedGain(relevantCount, k) {
  return Array.from({ length: Math.min(relevantCount, k) }, (_, index) => 1 / Math.log2(index + 2))
    .reduce((sum, value) => sum + value, 0);
}

function evaluateCase(testCase, services, k, search) {
  const query = String(testCase?.query ?? '').trim();
  const relevantIds = safeIds(testCase?.relevantIds);
  if (!query || !relevantIds.length) {
    return { skipped: true, query, reason: 'A non-empty query and at least one relevant service ID are required.' };
  }

  // rankAndFilterServices takes a filter object, not a positional query string.
  const results = search(services, { searchQuery: query });
  const returned = safeIds((Array.isArray(results) ? results : []).map((item) => item?.id)).slice(0, k);
  const relevant = new Set(relevantIds);
  const hits = returned.filter((id) => relevant.has(id)).length;
  const firstRelevant = returned.findIndex((id) => relevant.has(id));
  const denominator = Math.max(1, k);
  const ideal = idealDiscountedGain(relevantIds.length, k);
  const ndcg = ideal ? discountedGain(returned, relevantIds) / ideal : 0;

  return {
    query,
    description: String(testCase.description ?? ''),
    expected: relevantIds,
    returned,
    hits,
    precisionAtK: Number((hits / denominator).toFixed(3)),
    recallAtK: Number((hits / relevantIds.length).toFixed(3)),
    reciprocalRank: firstRelevant < 0 ? 0 : Number((1 / (firstRelevant + 1)).toFixed(3)),
    ndcgAtK: Number(ndcg.toFixed(3)),
    hit: hits > 0,
    skipped: false,
  };
}

const mean = (rows, field) => rows.length
  ? Number((rows.reduce((sum, row) => sum + row[field], 0) / rows.length).toFixed(3))
  : 0;

/**
 * Evaluate the production ranking function with a deterministic query set.
 * A custom search callback may be injected for isolated metric tests.
 */
export function evaluateSearchRelevance(
  services = [],
  cases = SEARCH_RELEVANCE_CASES,
  { k = 5, search = rankAndFilterServices } = {},
) {
  const cutoff = Number.isInteger(k) && k > 0 ? Math.min(k, 100) : 5;
  const inputCases = Array.isArray(cases) ? cases : [];
  const evaluated = inputCases.map((testCase) => evaluateCase(testCase, services, cutoff, search));
  const rows = evaluated.filter((row) => !row.skipped);
  const skippedCases = evaluated.filter((row) => row.skipped);

  return {
    totalCases: inputCases.length,
    evaluatedCases: rows.length,
    skippedCases,
    k: cutoff,
    meanPrecisionAtK: mean(rows, 'precisionAtK'),
    meanRecallAtK: mean(rows, 'recallAtK'),
    meanReciprocalRank: mean(rows, 'reciprocalRank'),
    meanNdcgAtK: mean(rows, 'ndcgAtK'),
    hitRate: mean(rows, 'hit'),
    rows,
  };
}

export function formatEvaluationReport(report) {
  const lines = [
    'Service search relevance evaluation',
    `Cases: ${report.evaluatedCases}/${report.totalCases} | P@${report.k}: ${report.meanPrecisionAtK} | Recall@${report.k}: ${report.meanRecallAtK}`,
    `MRR: ${report.meanReciprocalRank} | nDCG@${report.k}: ${report.meanNdcgAtK} | Hit rate: ${report.hitRate}`,
    '',
  ];

  for (const row of report.rows) {
    lines.push(`- "${row.query}": ${row.hit ? 'HIT' : 'MISS'}; P@${report.k}=${row.precisionAtK}, RR=${row.reciprocalRank}, nDCG=${row.ndcgAtK}`);
    lines.push(`  expected [${row.expected.join(', ')}], returned [${row.returned.join(', ')}]`);
  }
  for (const skipped of report.skippedCases) {
    lines.push(`- SKIPPED "${skipped.query}": ${skipped.reason}`);
  }
  return lines.join('\n');
}
