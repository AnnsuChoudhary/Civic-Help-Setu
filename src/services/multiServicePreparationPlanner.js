const list = (value) => Array.isArray(value) ? value : [];
const clean = (value) => String(value ?? '').trim();
const safeHttpUrl = (value) => {
  try { const url = new URL(value); return ['http:', 'https:'].includes(url.protocol) ? url.toString() : ''; }
  catch { return ''; }
};
export function buildMultiServicePreparationPlan(services = []) {
  const selected = list(services).filter((service) => service && typeof service.id === 'string' && service.id.trim());
  const seen = new Set(); const unique = selected.filter((service) => !seen.has(service.id) && seen.add(service.id));
  const documentIndex = new Map();
  const servicePlans = unique.map((service) => {
    const documents = list(service.documents).map((entry) => typeof entry === 'string' ? entry : entry?.name).filter(Boolean).map(clean);
    const steps = list(service.steps).map((step) => typeof step === 'string' ? step : [step?.title, step?.description].filter(Boolean).join(': ')).filter(Boolean);
    for (const document of documents) {
      const key = document.toLocaleLowerCase();
      if (!documentIndex.has(key)) documentIndex.set(key, []);
      documentIndex.get(key).push(service.id);
    }
    const sources = list(service.officialSources).map((source) => ({ ...source, url: safeHttpUrl(source?.url) })).filter((source) => source.url);
    return { id: service.id, name: service.name || service.id, documents: [...new Set(documents)],
      steps, officialPortal: clean(service.applicationUrl) || clean(service.officialPortal) || null,
      sources: sources.map((source) => ({ name: source.name || source.url, url: source.url })) };
  });
  const sharedDocuments = [...documentIndex.entries()].filter(([, ids]) => ids.length > 1)
    .map(([document, serviceIds]) => ({ document, serviceIds, note: 'Same wording appears in multiple checklists; acceptance or reuse is not guaranteed.' }));
  return { services: servicePlans, sharedDocuments, totalDocuments: [...documentIndex.keys()].length,
    totalSteps: servicePlans.reduce((sum, plan) => sum + plan.steps.length, 0),
    progress: servicePlans.map((plan) => ({ serviceId: plan.id, completed: [], total: plan.documents.length + plan.steps.length })),
    disclaimer: 'Preparation aid only. Confirm current requirements with each linked authority; no application is submitted.' };
}
export function togglePlannerProgress(plan, serviceId, itemKey) {
  if (!plan || !Array.isArray(plan.progress)) return plan;
  return { ...plan, progress: plan.progress.map((entry) => {
    if (entry.serviceId !== serviceId) return entry;
    const completed = new Set(entry.completed || []);
    if (completed.has(itemKey)) completed.delete(itemKey); else completed.add(itemKey);
    return { ...entry, completed: [...completed] };
  }) };
}
export function removePlannerService(plan, serviceId, services = []) {
  const remaining = list(services).filter((service) => service.id !== serviceId);
  return buildMultiServicePreparationPlan(remaining);
}
export function getPlannerCompletion(plan) {
  const items = list(plan?.progress); const total = items.reduce((sum, item) => sum + (item.total || 0), 0);
  const done = items.reduce((sum, item) => sum + list(item.completed).length, 0);
  return { completed: done, total, percent: total ? Math.round(done / total * 100) : 0 };
}
