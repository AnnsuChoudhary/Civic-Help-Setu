import { MOCK_SERVICES } from '../src/data/services.js';
import { evaluateSearchRelevance, formatEvaluationReport } from '../src/services/searchRelevanceEvaluation.js';

const services = Array.isArray(MOCK_SERVICES) ? MOCK_SERVICES : [];
const cases = services
  .filter((service) => typeof service?.id === 'string' && service.id && typeof service?.name === 'string' && service.name.trim())
  .slice(0, 30)
  .map((service) => ({
    query: service.name,
    relevantIds: [service.id],
    description: `Catalogue smoke case for ${service.id}`,
  }));

if (!cases.length) {
  process.stderr.write('No usable service records were found for search evaluation.\n');
  process.exitCode = 2;
} else {
  const report = evaluateSearchRelevance(services, cases, { k: 5 });
  process.stdout.write(`${formatEvaluationReport(report)}\n`);
  if (report.evaluatedCases !== cases.length) process.exitCode = 2;
  else if (report.hitRate < 0.8) process.exitCode = 1;
}
