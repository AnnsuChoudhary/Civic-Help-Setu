const DAY_MS = 24 * 60 * 60 * 1000;

export function normalize(value) {
  return String(value ?? '').normalize('NFKC').trim().toLocaleLowerCase();
}

export function filterTasks(tasks, query = '', group = 'all') {
  const term = normalize(query);
  return tasks.filter((task) => {
    const matchesText = !term
      || normalize(task.label).includes(term)
      || normalize(task.group).includes(term);
    const matchesGroup = group === 'all' || task.group === group;
    return matchesText && matchesGroup;
  });
}

export function getProgress(tasks, checkedIds = []) {
  const checked = new Set(checkedIds);
  const complete = tasks.filter((task) => checked.has(task.id)).length;
  const requiredTasks = tasks.filter((task) => task.required);
  const requiredComplete = requiredTasks.filter((task) => checked.has(task.id)).length;

  return {
    total: tasks.length,
    complete,
    percent: tasks.length ? Math.round((complete / tasks.length) * 100) : 0,
    required: requiredTasks.length,
    requiredComplete,
  };
}

export function validateSource(source) {
  const errors = [];
  if (!source || typeof source !== 'object' || Array.isArray(source)) {
    return { valid: false, errors: ['Enter a source record.'] };
  }

  for (const field of ['authority', 'jurisdiction', 'title']) {
    if (typeof source[field] !== 'string' || !source[field].trim() || source[field].length > 180) {
      errors.push(field + ' is required and must be 180 characters or fewer.');
    }
  }

  try {
    const url = new URL(source.url);
    const officialHost = url.hostname.endsWith('.gov.in') || url.hostname.endsWith('.nic.in');
    if (url.protocol !== 'https:' || url.username || url.password || url.port || !officialHost) {
      errors.push('Use an official HTTPS .gov.in or .nic.in URL without embedded credentials.');
    }
  } catch {
    errors.push('Enter a valid official HTTPS source URL.');
  }

  for (const field of ['publishedAt', 'verifiedAt']) {
    if (source[field] && !validIsoDate(source[field])) {
      errors.push(field + ' must be a valid calendar date.');
    }
  }

  if (source.verifiedAt && Date.parse(source.verifiedAt + 'T00:00:00Z') > Date.now()) {
    errors.push('Verification date cannot be in the future.');
  }
  if (source.publishedAt && source.verifiedAt && source.publishedAt > source.verifiedAt) {
    errors.push('Publication date cannot be after the verification date.');
  }
  for (const field of ['section']) {
    if (source[field] && (typeof source[field] !== 'string' || source[field].length > 180)) {
      errors.push(field + ' must be 180 characters or fewer.');
    }
  }

  return { valid: errors.length === 0, errors };
}

function validIsoDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(value + 'T00:00:00Z');
  return Number.isFinite(+parsed) && parsed.toISOString().slice(0, 10) === value;
}

export function sourceFreshness(source, now = Date.now(), maxAgeDays = 180) {
  if (!source?.url || source.status === 'unverified') return 'unverified';
  if (source.status === 'superseded') return 'superseded';

  const verifiedAt = Date.parse(source.verifiedAt || '');
  if (!Number.isFinite(verifiedAt) || verifiedAt > now) return 'unverified';

  return now - verifiedAt > maxAgeDays * DAY_MS ? 'stale' : 'current';
}

export function summarizeSources(sources, now = Date.now()) {
  return sources.reduce((summary, source) => {
    summary[sourceFreshness(source, now)] += 1;
    return summary;
  }, { current: 0, stale: 0, unverified: 0, superseded: 0 });
}

export function readDraft(storage, key) {
  const fallback = { checked: [], sources: [], notes: '', comparisons: [] };

  try {
    const saved = JSON.parse(storage?.getItem(key) || '{}');
    return {
      checked: Array.isArray(saved.checked) ? saved.checked : [],
      sources: Array.isArray(saved.sources) ? saved.sources : [],
      notes: typeof saved.notes === 'string' ? saved.notes : '',
      comparisons: Array.isArray(saved.comparisons)
        ? saved.comparisons.filter((recordId) => typeof recordId === 'string')
        : [],
    };
  } catch {
    return fallback;
  }
}

export function csvCell(value) {
  let text = String(value ?? '');
  if (/^[=+\-@\t\r]/.test(text)) text = "'" + text;
  return '"' + text.replace(/"/g, '""') + '"';
}

export function sourcesToCsv(sources) {
  const fields = [
    'authority',
    'jurisdiction',
    'title',
    'url',
    'publishedAt',
    'verifiedAt',
    'section',
    'status',
  ];
  const rows = sources.map((source) => fields.map((field) => csvCell(source[field])).join(','));
  return [fields.join(','), ...rows].join('\n');
}

export function buildPreparationSummary(feature, draft, comparisons = []) {
  const progress = getProgress(feature.tasks, draft.checked);
  const sources = summarizeSources(draft.sources);
  const completed = feature.tasks
    .filter((task) => draft.checked.includes(task.id))
    .map((task) => '- ' + task.label);

  return [
    feature.title,
    '='.repeat(feature.title.length),
    '',
    'Checklist: ' + progress.complete + '/' + progress.total,
    'Required: ' + progress.requiredComplete + '/' + progress.required,
    'Sources: ' + draft.sources.length
      + ' (current ' + sources.current
      + ', stale ' + sources.stale
      + ', unverified ' + sources.unverified
      + ', superseded ' + sources.superseded + ')',
    '',
    'Completed items:',
    ...(completed.length ? completed : ['- None recorded.']),
    '',
    'Notes:',
    draft.notes || 'None recorded.',
    '',
    'Selected public diagnostic listings:',
    ...(comparisons.length ? comparisons.map((record) => [
      '- ' + record.testLabel + ' · ' + record.facility,
      '  Facility-listed wording: ' + record.sourceTestName,
      '  Published price: ₹' + record.publishedPrice.amount + ' (' + record.publishedPrice.basis + ')',
      '  Published: ' + record.source.publicationDate + ' · checked: ' + record.source.lastVerifiedDate,
      '  Status: ' + record.freshnessLabel,
      '  Eligibility: ' + record.eligibility,
      '  Authority: ' + record.source.authority,
      '  Jurisdiction: ' + record.source.jurisdiction,
      '  Source: ' + record.source.title + ' · ' + record.source.url,
    ].join('\n')) : ['- No comparison records selected.']),
    '',
    feature.warning,
    'Personal preparation record only; not an official confirmation.',
  ].join('\n');
}
