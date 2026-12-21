import { rankAndFilterServices } from './searchRankingEngine.js';
export const SEARCH_RELEVANCE_CASES = [
  { query: 'birth certificate', relevantIds: ['birth-certificate'], description: 'Exact service title.' },
  { query: 'income certificate', relevantIds: ['income-certificate'], description: 'Certificate discovery.' },
  { query: 'ration card', relevantIds: ['ration-card'], description: 'Public distribution service.' },
  { query: 'disability certificate', relevantIds: ['disability-certificate'], description: 'Disability documentation.' },
  { query: 'driving licence', relevantIds: ['driving-licence'], description: 'Transport identity service.' },
  { query: 'pension', relevantIds: ['old-age-pension'], description: 'Welfare benefit discovery.' },
  { query: 'scholarship', relevantIds: ['scholarship'], description: 'Education support.' },
  { query: 'trade licence', relevantIds: ['municipal-trade-licence'], description: 'Business permission.' },
];
export function evaluateSearchRelevance(services, cases = SEARCH_RELEVANCE_CASES, { k = 5, search = rankAndFilterServices } = {}) {
  const rows = cases.map((testCase) => {
    const ranked = search(services, testCase.query) || [];
    const ids = ranked.slice(0, k).map((item) => item.id);
    const relevant = new Set(testCase.relevantIds);
    const hits = ids.filter((id) => relevant.has(id)).length;
    const firstRelevant = ids.findIndex((id) => relevant.has(id));
    return { query: testCase.query, expected: [...relevant], returned: ids, hits,
      precisionAtK: Number((hits / Math.max(1, Math.min(k, ids.length))).toFixed(3)),
      reciprocalRank: firstRelevant < 0 ? 0 : Number((1 / (firstRelevant + 1)).toFixed(3)) };
  });
  const mean = (field) => rows.length ? Number((rows.reduce((sum, row) => sum + row[field], 0) / rows.length).toFixed(3)) : 0;
  return { totalCases: rows.length, k, meanPrecisionAtK: mean('precisionAtK'), meanReciprocalRank: mean('reciprocalRank'), rows };
}
export function formatEvaluationReport(report) {
  const lines = ['Service search relevance evaluation', `Cases: ${report.totalCases} | P@${report.k}: ${report.meanPrecisionAtK} | MRR: ${report.meanReciprocalRank}`, ''];
  for (const row of report.rows) lines.push(`- "${row.query}": ${row.hits ? 'HIT' : 'MISS'}; expected [${row.expected.join(', ')}], returned [${row.returned.join(', ')}]`);
  return lines.join('\n');
}
