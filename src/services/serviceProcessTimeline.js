const list = (value) => Array.isArray(value) ? value : [];
const text = (value) => String(value ?? '').trim();
const stages = [
  { id: 'prepare', label: 'Prepare', description: 'Review the source-backed requirements and gather the documents listed by the service.' },
  { id: 'submit', label: 'Submit', description: 'Follow the submission method recorded in the service guide.' },
  { id: 'follow-up', label: 'Follow up', description: 'Use only a reference number or follow-up channel supplied by the authority.' },
  { id: 'outcome', label: 'Outcome', description: 'Check the result or certificate through the official channel when one is documented.' },
];
export function buildServiceProcessTimeline(service) {
  if (!service || typeof service !== 'object') return { serviceId: null, serviceName: '', stages: [], notices: ['Service information is unavailable.'] };
  const sourceSteps = list(service.steps);
  const mapped = sourceSteps.map((step, index) => {
    const title = text(typeof step === 'string' ? step : step?.title);
    const description = text(typeof step === 'string' ? '' : step?.description);
    const content = `${title} ${description}`.toLowerCase();
    let stage = 'other';
    if (/prepare|document|eligib|gather|checklist/.test(content)) stage = 'prepare';
    else if (/submit|apply|application|visit|register|file/.test(content)) stage = 'submit';
    else if (/track|follow|status|acknowledg|contact|query/.test(content)) stage = 'follow-up';
    else if (/download|collect|certificate|receive|approval|decision|outcome/.test(content)) stage = 'outcome';
    return { id: `step-${index + 1}`, order: index + 1, title: title || `Recorded step ${index + 1}`,
      description, stage, sourceBacked: Boolean(title || description), original: step };
  });
  const populated = new Set(mapped.map((step) => step.stage));
  const timeline = stages.map((stage) => ({ ...stage, items: mapped.filter((step) => step.stage === stage.id),
    status: populated.has(stage.id) ? 'documented' : 'not-recorded' }));
  const other = mapped.filter((step) => step.stage === 'other');
  if (other.length) timeline.push({ id: 'other', label: 'Other recorded steps', description: 'These steps could not be safely assigned to a standard stage.', items: other, status: 'documented' });
  return { serviceId: service.id || null, serviceName: service.name || 'Service', stages: timeline,
    notices: timeline.filter((stage) => stage.status === 'not-recorded').map((stage) => `${stage.label} stage is not specified in the available service content; no step has been inferred.`),
    sources: list(service.officialSources).filter((source) => source?.url).map((source) => ({ name: source.name || source.url, url: source.url })) };
}
export function getTimelineProgress(timeline) {
  const documented = list(timeline?.stages).filter((stage) => stage.status === 'documented').length;
  const total = list(timeline?.stages).length;
  return { documented, total, percent: total ? Math.round(documented / total * 100) : 0 };
}
